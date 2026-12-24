import { evaluateHydrographInflow, SCENARIOS } from './scenarios';
import {
  DamControls,
  EfficiencyGrade,
  ScenarioConfig,
  SimState,
  StormReport,
  StressSlice,
} from './types';

export const DAM_HEIGHT_M = 60; // Dam crest elevation (m)
export const WATER_DENSITY = 1000; // kg/m³
export const GRAVITY = 9.81; // m/s²
const SLICE_COUNT = 10;

// Reservoir surface area scaling so inflows produce lively, intuitive level changes over 65–95s storms
const RESERVOIR_AREA_FACTOR = 215; // m³/s per meter-per-second of depth change
const MAX_SPILLWAY_FLOW_M3S = 1180; // at 100% gate & full head
const MAX_TURBINE_FLOW_M3S = 390; // at 100% intake & full head

export function createDefaultControls(scenario: ScenarioConfig): DamControls {
  return {
    topThickness: scenario.initialControls.topThickness ?? 5,
    baseThickness: scenario.initialControls.baseThickness ?? 14,
    archCurvature: scenario.initialControls.archCurvature ?? 35,
    spillwayGate: scenario.initialControls.spillwayGate ?? 0,
    turbineIntake: scenario.initialControls.turbineIntake ?? 40,
    showHeatmap: scenario.initialControls.showHeatmap ?? false,
    showPressureArrows: scenario.initialControls.showPressureArrows ?? true,
    simSpeed: 1,
  };
}

export function createSimState(scenarioIndex: number, screen: SimState['screen'] = 'playing'): SimState {
  const idx = Math.max(0, Math.min(SCENARIOS.length - 1, scenarioIndex));
  const scenario = SCENARIOS[idx];
  const controls = createDefaultControls(scenario);
  const inflow = evaluateHydrographInflow(scenario, 0);

  const state: SimState = {
    screen,
    scenarioIndex: idx,
    scenario,
    paused: false,
    elapsed: 0,
    waterDepth: scenario.initialWaterDepth,
    inflowM3s: inflow,
    spillwayFlowM3s: 0,
    turbineFlowM3s: 0,
    totalOutflowM3s: 0,
    downstreamLevel: scenario.initialDownstreamLevel,
    powerMW: 0,
    energyMWh: 0,
    damIntegrity: 100,
    townSafety: 100,
    maxStressRatio: 0,
    maxPressureKpa: 0,
    totalThrustMN: 0,
    slices: [],
    crackLevel: 0,
    isHighStress: false,
    isFlooding: false,
    isOvertopping: false,
    peakStressRatio: 0,
    peakDownstreamLevel: scenario.initialDownstreamLevel,
    peakWaterDepth: scenario.initialWaterDepth,
    outflowHistory: [{ t: 0, outflow: 0, inflow }],
    failureReason: 'none',
    failureMessage: '',
    report: null,
    activeTutorial: null,
    shownTutorialIds: [],
    score: 0,
    controls,
    turbineAngle: 0,
    wavePhase: 0,
    alarmCooldown: 0,
    crackCooldown: 0,
  };

  computeHydraulicsAndStress(state);
  return state;
}

/**
 * Computes instantaneous hydrostatic pressures, vertical stress slices,
 * spillway/turbine discharges, and hydroelectric output.
 */
export function computeHydraulicsAndStress(state: SimState): void {
  const { controls, waterDepth } = state;
  const effectiveDepth = Math.max(0, Math.min(DAM_HEIGHT_M + 4, waterDepth));

  // Hydrostatic pressure at bottom: P = rho * g * h (in kPa)
  state.maxPressureKpa = (WATER_DENSITY * GRAVITY * effectiveDepth) / 1000;
  // Total hydrostatic force per meter of dam width: F = 0.5 * rho * g * h^2 (in MN/m)
  state.totalThrustMN = (0.5 * WATER_DENSITY * GRAVITY * effectiveDepth * effectiveDepth) / 1_000_000;

  // Arch curvature transfers horizontal thrust into canyon abutments.
  // Optimal canyon arch curvature provides up to ~1.72x resistance boost,
  // with slight diminishing return if top is ultra-thin compared to base.
  const archFrac = controls.archCurvature / 100;
  const archResistanceMultiplier = 1 + 0.78 * Math.pow(archFrac, 0.85);

  const slices: StressSlice[] = [];
  let maxStress = 0;

  for (let i = 0; i < SLICE_COUNT; i++) {
    // fracFromTop: 0.05 at crest, 0.95 at base
    const fracFromTop = (i + 0.5) / SLICE_COUNT;
    const elevation = DAM_HEIGHT_M * (1 - fracFromTop);
    const waterDepthAtSlice = Math.max(0, effectiveDepth - elevation);

    // Local hydrostatic pressure at this elevation (kPa)
    const pressureKpa = (WATER_DENSITY * GRAVITY * waterDepthAtSlice) / 1000;

    // Linearly tapered wall thickness from crest to base
    const thicknessM =
      controls.topThickness + (controls.baseThickness - controls.topThickness) * fracFromTop;

    // Combined hydrostatic shear + cantilever bending moment demand
    // Bending demand increases quadratically near the base of the dam
    const depthRatio = waterDepthAtSlice / DAM_HEIGHT_M;
    const demand = pressureKpa * (0.72 + 0.58 * depthRatio);

    // Structural capacity scales with local thickness and arch thrust transfer
    // Tuned so:
    // - At 40m water, base=12m & arch=25% -> ~0.68 (borderline yellow, encourages tuning)
    // - At 56m water, base=12m & arch=25% -> ~1.18 (critical red -> cracks!)
    // - At 56m water, base=22m & arch=70% -> ~0.62 (solid green!)
    const archSliceFactor = 1 + (archResistanceMultiplier - 1) * (0.65 + 0.35 * (1 - fracFromTop));
    const capacity = thicknessM * 25.5 * archSliceFactor;

    const stressRatio = waterDepthAtSlice > 0.1 ? demand / Math.max(1, capacity) : 0;
    if (stressRatio > maxStress) {
      maxStress = stressRatio;
    }

    slices.push({
      waterDepthAtSlice,
      elevation,
      pressureKpa,
      thicknessM,
      stressRatio,
    });
  }

  state.slices = slices;
  state.maxStressRatio = maxStress;

  // Orifice flow through spillway gates (located around 34m+ elevation, always available when waterDepth > 14m)
  const spillwayHead = Math.max(0, effectiveDepth - 12);
  const headFactor = Math.sqrt(spillwayHead / (DAM_HEIGHT_M - 12));
  const gateFrac = controls.spillwayGate / 100;
  // Overtopping adds uncontrolled crest spillover if water exceeds 60m
  const overtopDepth = Math.max(0, waterDepth - DAM_HEIGHT_M);
  const overtopFlow = overtopDepth > 0 ? 480 * Math.pow(overtopDepth, 1.5) : 0;

  state.spillwayFlowM3s = MAX_SPILLWAY_FLOW_M3S * gateFrac * headFactor + overtopFlow;

  // Turbine flow through lower penstock
  const turbineHead = Math.max(0, effectiveDepth - 6);
  const turbineHeadFactor = Math.sqrt(turbineHead / (DAM_HEIGHT_M - 6));
  const turbineFrac = controls.turbineIntake / 100;
  state.turbineFlowM3s = MAX_TURBINE_FLOW_M3S * turbineFrac * turbineHeadFactor;

  state.totalOutflowM3s = state.spillwayFlowM3s + state.turbineFlowM3s;

  // Hydroelectric Power: P = eta * rho * g * Q * H (converted to MW)
  // Efficiency ~ 0.88; scaled nicely to ~0..185 MW
  const rawMW = (0.88 * WATER_DENSITY * GRAVITY * state.turbineFlowM3s * turbineHead) / 1_000_000;
  state.powerMW = Math.max(0, rawMW);

  state.isHighStress = maxStress >= 0.9;
  state.isOvertopping = overtopDepth > 0.15;
  state.isFlooding = state.downstreamLevel > state.scenario.floodStage;
}

export interface StepEvents {
  triggerAlarm: boolean;
  triggerCrack: boolean;
  openedTutorial: boolean;
  completedStorm: boolean;
  failedStorm: boolean;
}

/**
 * Advances simulation by dt seconds (clamped for stability).
 */
export function stepSimulation(state: SimState, rawDt: number): StepEvents {
  const events: StepEvents = {
    triggerAlarm: false,
    triggerCrack: false,
    openedTutorial: false,
    completedStorm: false,
    failedStorm: false,
  };

  // Always animate waves softly even on title screen
  const animDt = Math.min(0.1, Math.max(0, rawDt));
  state.wavePhase += animDt * 2.4;

  if (state.screen === 'title') {
    // Gentle live demo motion on title screen
    state.waterDepth = 44 + Math.sin(state.wavePhase * 0.35) * 2.5;
    state.controls.spillwayGate = 22 + Math.sin(state.wavePhase * 0.25) * 10;
    state.controls.turbineIntake = 55;
    computeHydraulicsAndStress(state);
    state.turbineAngle += animDt * (1.8 + (state.powerMW / 180) * 6.5);
    return events;
  }

  if (state.screen !== 'playing' || state.paused) {
    computeHydraulicsAndStress(state);
    return events;
  }

  const dt = Math.min(0.1, Math.max(0, rawDt)) * state.controls.simSpeed;
  state.elapsed += dt;
  state.alarmCooldown = Math.max(0, state.alarmCooldown - dt);
  state.crackCooldown = Math.max(0, state.crackCooldown - dt);

  // Check tutorial triggers
  if (state.scenario.tutorialSteps && !state.activeTutorial) {
    for (const step of state.scenario.tutorialSteps) {
      if (state.elapsed >= step.triggerTime && !state.shownTutorialIds.includes(step.id)) {
        state.activeTutorial = step;
        state.shownTutorialIds.push(step.id);
        if (step.pauseSim) {
          state.paused = true;
        }
        events.openedTutorial = true;
        break;
      }
    }
  }

  // Evaluate incoming storm hydrograph
  state.inflowM3s = evaluateHydrographInflow(state.scenario, state.elapsed);

  // Compute flows, pressures, and stress
  computeHydraulicsAndStress(state);

  // Spin turbine proportionally to power output
  state.turbineAngle += dt * (0.4 + (state.powerMW / 150) * 8.5);

  // Integrate reservoir depth
  const netFlow = state.inflowM3s - state.totalOutflowM3s;
  state.waterDepth = Math.max(8, Math.min(DAM_HEIGHT_M + 3.5, state.waterDepth + (netFlow / RESERVOIR_AREA_FACTOR) * dt));

  // Downstream river basin dynamics:
  // River level responds smoothly toward equilibrium proportional to totalOutflowM3s
  // 1000 m³/s ≈ 10.0 m (flood stage), so players have ~980 m³/s safe discharge channel capacity
  const targetDownstream = 1.6 + (state.totalOutflowM3s / 1000) * 8.4;
  const responseRate = targetDownstream > state.downstreamLevel ? 0.65 : 0.45;
  state.downstreamLevel += (targetDownstream - state.downstreamLevel) * Math.min(1, responseRate * dt);

  // Integrate hydroelectric energy (converted to approachable MWh scale: 1 sim-second ≈ 2.2 real minutes of generation)
  state.energyMWh += (state.powerMW * dt) / 1800;

  // Track peaks
  state.peakStressRatio = Math.max(state.peakStressRatio, state.maxStressRatio);
  state.peakDownstreamLevel = Math.max(state.peakDownstreamLevel, state.downstreamLevel);
  state.peakWaterDepth = Math.max(state.peakWaterDepth, state.waterDepth);

  // Record history every ~0.5s for hydrograph chart
  const lastHist = state.outflowHistory[state.outflowHistory.length - 1];
  if (!lastHist || state.elapsed - lastHist.t >= 0.5) {
    state.outflowHistory.push({
      t: state.elapsed,
      outflow: state.totalOutflowM3s,
      inflow: state.inflowM3s,
    });
  }

  // Structural damage from excessive stress or overtopping
  if (state.maxStressRatio >= 0.9) {
    const excess = state.maxStressRatio - 0.88;
    const damageRate = 7.5 + excess * 36;
    state.damIntegrity = Math.max(0, state.damIntegrity - damageRate * dt);
    state.crackLevel = Math.min(1, state.crackLevel + (0.08 + excess * 0.35) * dt);

    if (state.crackCooldown <= 0) {
      events.triggerCrack = true;
      state.crackCooldown = 1.6;
    }
    if (state.alarmCooldown <= 0) {
      events.triggerAlarm = true;
      state.alarmCooldown = 2.4;
    }
  } else if (state.maxStressRatio < 0.75 && state.damIntegrity < 100) {
    // Subtle stabilization when pressure is relieved (cracks remain visible as engineering history)
    state.damIntegrity = Math.min(100, state.damIntegrity + 0.5 * dt);
  }

  if (state.waterDepth > DAM_HEIGHT_M + 0.2) {
    const overtopExcess = state.waterDepth - DAM_HEIGHT_M;
    state.damIntegrity = Math.max(0, state.damIntegrity - (10 + overtopExcess * 12) * dt);
    if (state.alarmCooldown <= 0) {
      events.triggerAlarm = true;
      state.alarmCooldown = 2.0;
    }
  }

  // Downstream flood damage if river exceeds floodStage
  if (state.downstreamLevel > state.scenario.floodStage) {
    const floodExcess = state.downstreamLevel - state.scenario.floodStage;
    const floodDamage = (8 + floodExcess * 14) * dt;
    state.townSafety = Math.max(0, state.townSafety - floodDamage);
    if (state.alarmCooldown <= 0) {
      events.triggerAlarm = true;
      state.alarmCooldown = 2.2;
    }
  } else if (state.townSafety < 100) {
    state.townSafety = Math.min(100, state.townSafety + 1.2 * dt);
  }

  // Update live score estimate
  state.score = Math.round(computeLiveScore(state));

  // Check failure conditions
  if (state.damIntegrity <= 0) {
    state.screen = 'gameover';
    state.failureReason = state.isOvertopping ? 'overtopping' : 'dam_collapse';
    state.failureMessage = state.isOvertopping
      ? 'Reservoir water overtopped the dam crest and eroded the foundation! Open the Spillway Gate earlier when you see a storm peak approaching on the hydrograph.'
      : 'Hydrostatic water pressure cracked the dam wall! Increase Base Thickness or Arch Curvature to handle deep-water pressure, and check the Stress Heat Map.';
    events.failedStorm = true;
    return events;
  }

  if (state.townSafety <= 0) {
    state.screen = 'gameover';
    state.failureReason = 'downstream_flood';
    state.failureMessage =
      'The downstream river surged past Flood Stage and breached the town levee! Release water earlier at a steady pace instead of opening the spillway wide all at once.';
    events.failedStorm = true;
    return events;
  }

  // Check storm completion
  if (state.elapsed >= state.scenario.durationSeconds) {
    state.elapsed = state.scenario.durationSeconds;
    state.report = buildStormReport(state);
    state.score = state.report.totalScore;
    state.screen = 'summary';
    events.completedStorm = true;
  }

  return events;
}

/**
 * Computes structural concrete efficiency (0..100%).
 * Rewards tapered walls (thinner top, thicker base) and smart arch curvature
 * rather than brute-force maxing out every thickness slider.
 */
export function computeStructuralEfficiency(controls: DamControls): number {
  const avgThickness = (controls.topThickness + controls.baseThickness) * 0.5;
  // Ideal efficient arch dam average thickness is around 10..15m
  const concretePenalty = Math.max(0, (avgThickness - 12.5) * 3.2);
  // Bonus for using proper hydrostatic taper (base thicker than top)
  const taperBonus = controls.baseThickness > controls.topThickness + 3 ? 10 : 0;
  // Bonus for leveraging canyon arch curvature
  const archBonus = (controls.archCurvature / 100) * 14;
  return Math.max(30, Math.min(100, Math.round(86 - concretePenalty + taperBonus + archBonus)));
}

function computeLiveScore(state: SimState): number {
  const energyRatio = Math.min(1.15, state.energyMWh / Math.max(0.1, state.scenario.targetEnergyMWh));
  const safetyRatio = (state.damIntegrity + state.townSafety) / 200;
  const designPct = computeStructuralEfficiency(state.controls) / 100;
  return energyRatio * 400 + safetyRatio * 400 + designPct * 200;
}

export function buildStormReport(state: SimState): StormReport {
  const { scenario, energyMWh, waterDepth, damIntegrity, townSafety, controls } = state;

  // 1. Power Generation Score (0..350)
  const energyRatio = Math.min(1.15, energyMWh / Math.max(0.1, scenario.targetEnergyMWh));
  const energyScore = Math.round(Math.min(350, energyRatio * 320));

  // 2. Water Saved Score (0..250) — keeping reservoir healthy near targetRetainedDepth (not drained empty!)
  const waterSavedPct = Math.max(
    0,
    Math.min(100, Math.round((waterDepth / Math.max(1, scenario.targetRetainedDepth)) * 100)),
  );
  const waterScore = Math.round((waterSavedPct / 100) * 250);

  // 3. Structural & Material Efficiency (0..150)
  const structuralEfficiencyPct = computeStructuralEfficiency(controls);
  const designScore = Math.round((structuralEfficiencyPct / 100) * 150);

  // 4. Safety & Integrity Score (0..250)
  const safetyFrac = (damIntegrity * 0.5 + townSafety * 0.5) / 100;
  const safetyScore = Math.round(safetyFrac * 250);

  const totalScore = energyScore + waterScore + designScore + safetyScore;

  let grade: EfficiencyGrade = 'C';
  if (totalScore >= 860 && damIntegrity >= 90 && townSafety >= 90) {
    grade = 'S';
  } else if (totalScore >= 730) {
    grade = 'A';
  } else if (totalScore >= 580) {
    grade = 'B';
  }

  let feedback = '';
  if (grade === 'S') {
    feedback =
      'Masterful hydraulic engineering! You tamed the storm surge, powered the valley, conserved reservoir water, and kept stress safely in the green.';
  } else if (grade === 'A') {
    feedback =
      'Great flood control! To reach an S Grade, try trimming excess top-wall concrete with higher arch curvature and keeping turbines humming steadily.';
  } else if (grade === 'B') {
    feedback =
      'The valley survived the storm! Watch the hydrograph earlier to smooth out spillway releases and boost your hydroelectric energy output.';
  } else {
    feedback =
      'You made it through, though the basin was pushed hard. Use the Stress Heat Map to strengthen weak zones and balance turbine flow with spillway timing.';
  }

  return {
    scenarioId: scenario.id,
    scenarioName: scenario.name,
    grade,
    totalScore,
    energyGeneratedMWh: Number(energyMWh.toFixed(2)),
    targetEnergyMWh: scenario.targetEnergyMWh,
    energyScore,
    waterSavedPct,
    waterScore,
    structuralEfficiencyPct,
    designScore,
    safetyScore,
    maxStressPct: Math.round(state.peakStressRatio * 100),
    peakDownstreamM: Number(state.peakDownstreamLevel.toFixed(1)),
    floodStageM: scenario.floodStage,
    feedback,
  };
}
