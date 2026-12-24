import { AIR_DENSITY, BETZ_LIMIT, SITES, YEAR_DURATION_SECONDS } from './config';
import type { FlowState, SeasonName, SimState, SiteConfig } from './types';

export function getSeasonFromDay(dayOfYear: number): { season: SeasonName; seasonIdx: number; dayInSeason: number } {
  const wrapped = ((dayOfYear % 365) + 365) % 365;
  const seasonIdx = Math.min(3, Math.floor(wrapped / 91.25));
  const names: SeasonName[] = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const dayInSeason = Math.floor(wrapped - seasonIdx * 91.25) + 1;
  return { season: names[seasonIdx], seasonIdx, dayInSeason };
}

/**
 * Deterministic seasonal wind speed waveform (m/s) with periodic gale fronts
 * so players can anticipate and prepare for storms.
 */
export function computeWindAtDay(site: SiteConfig, dayOfYear: number, stormOverrideTimer: number): {
  windSpeed: number;
  isStorm: boolean;
  forecastText: string;
} {
  if (stormOverrideTimer > 0) {
    return {
      windSpeed: site.peakGustWind,
      isStorm: true,
      forecastText: 'GALE WARNING · Peak Storm Front!',
    };
  }

  const d = ((dayOfYear % 365) + 365) % 365;
  const t = d / 365;

  // Smooth interpolation between 4 seasonal base wind speeds
  const sPos = t * 4;
  const idx0 = Math.floor(sPos) % 4;
  const idx1 = (idx0 + 1) % 4;
  const frac = sPos - Math.floor(sPos);
  const smooth = frac * frac * (3 - 2 * frac);
  const baseWind = site.seasonBaseWind[idx0] * (1 - smooth) + site.seasonBaseWind[idx1] * smooth;

  // Natural weather wave
  const weatherWave =
    Math.sin(d * 0.145) * 1.9 +
    Math.sin(d * 0.062 + 1.4) * 1.4 +
    Math.cos(d * 0.31) * 0.65;

  // Scheduled storm fronts in late Autumn (~day 248) and mid Winter (~day 318),
  // plus an early mild gust in Site 2/3 Spring (~day 72)
  const stormCenters = site.id === 0 ? [252, 322] : [76, 245, 316];
  let stormBoost = 0;
  let upcomingStorm = false;

  for (const center of stormCenters) {
    const dist = Math.abs(d - center);
    if (dist < 14) {
      const bell = Math.cos((dist / 14) * (Math.PI / 2));
      stormBoost = Math.max(stormBoost, bell * bell * (site.peakGustWind - baseWind));
    } else if (center - d > 0 && center - d < 28) {
      upcomingStorm = true;
    }
  }

  const windSpeed = Math.max(3.0, baseWind + weatherWave + stormBoost);
  const isStorm = windSpeed >= site.safeGaleLimit - 0.5;

  let forecastText = 'Steady Coastal Breeze';
  if (isStorm) {
    forecastText = 'GALE ACTIVE · Check Cut-Out!';
  } else if (upcomingStorm) {
    forecastText = 'Storm Front Approaching!';
  } else if (windSpeed < 7.5) {
    forecastText = 'Light Summer Breeze';
  } else if (windSpeed > 14.5) {
    forecastText = 'Strong Offshore Wind';
  }

  return { windSpeed, isStorm, forecastText };
}

/**
 * Optimal pitch angle shifts gently with wind speed:
 * ~8° in gentle winds, rising to ~17° in strong winds before cut-out.
 */
export function computeOptimalPitch(windSpeed: number): number {
  const clamped = Math.max(4, Math.min(26, windSpeed));
  return Math.round(7 + ((clamped - 4) / 22) * 11);
}

export function createInitialSimState(siteIndex: number, tutorialCompleted: boolean): SimState {
  const site = SITES[siteIndex] ?? SITES[0];
  const initialDay = 12;
  const { season } = getSeasonFromDay(initialDay);
  const { windSpeed, isStorm, forecastText } = computeWindAtDay(site, initialDay, 0);
  const optimalPitchDeg = computeOptimalPitch(windSpeed);

  // Start Site 1 clearly off-optimal (~34% Cp) so tuning pitch gives a dramatic Betz efficiency boost
  const startPitch = siteIndex === 0 && !tutorialCompleted ? 38 : optimalPitchDeg;
  const startDia = Math.min(site.maxDiameter, Math.max(site.minDiameter, site.minDiameter + 20));
  const startCutOut = Math.round(site.safeGaleLimit + 1);

  const state: SimState = {
    screen: 'title',
    paused: false,
    simSpeed: 1,
    siteIndex: site.id,
    dayOfYear: initialDay,
    yearNumber: 1,
    season,
    windSpeed,
    forecastText,
    isStorm,
    isFeathered: false,
    effectivePitchDeg: startPitch,
    optimalPitchDeg,
    inductionFactor: 0.22,
    cp: 0.42,
    flowState: 'spilling',
    powerMW: 0,
    sweptAreaM2: Math.PI * (startDia / 2) ** 2,
    rpm: 8,
    rotorAngleRad: 0,
    annualMWh: 0,
    totalMWh: 0,
    gearboxHealth: 100,
    gearboxStress: 0,
    repairTimer: 0,
    tutorialStep: siteIndex === 0 && !tutorialCompleted ? 0 : -1,
    controls: {
      pitchDeg: startPitch,
      diameterM: startDia,
      cutOutSpeed: startCutOut,
      manualFeather: false,
    },
  };

  evaluateAerodynamics(state, site, 0);
  return state;
}

export interface StepEvents {
  yearCompleted: boolean;
  completedYearMWh: number;
  siteTargetHit: boolean;
  featherToggledOn: boolean;
  stormStarted: boolean;
  gearboxTripped: boolean;
  hitAirBlockage: boolean;
  hitOptimalLock: boolean;
}

export function evaluateAerodynamics(state: SimState, site: SiteConfig, dt: number): void {
  const radius = state.controls.diameterM / 2;
  state.sweptAreaM2 = Math.PI * radius * radius;
  state.optimalPitchDeg = computeOptimalPitch(state.windSpeed);

  // Storm auto-feathering check
  const autoFeather = state.windSpeed > state.controls.cutOutSpeed;
  const repairFeather = state.repairTimer > 0;
  state.isFeathered = state.controls.manualFeather || autoFeather || repairFeather;

  const targetPitch = state.isFeathered ? 88 : state.controls.pitchDeg;
  if (dt > 0) {
    const slewRate = 55; // degrees per second
    const diff = targetPitch - state.effectivePitchDeg;
    const maxStep = slewRate * dt;
    if (Math.abs(diff) <= maxStep) {
      state.effectivePitchDeg = targetPitch;
    } else {
      state.effectivePitchDeg += Math.sign(diff) * maxStep;
    }
  } else {
    state.effectivePitchDeg = targetPitch;
  }

  // Map effective pitch relative to optimal pitch into axial induction factor a.
  // At pitch === optimalPitchDeg => a = 1/3 => Cp peaks at Betz limit (~58.2% practical in studio)
  // Pitch < optimalPitchDeg => higher solidity/drag => a > 1/3 (air blockage, Betz drop-off!)
  // Pitch > optimalPitchDeg => lower drag => a < 1/3 (spilling wind)
  const pitchDiff = state.effectivePitchDeg - state.optimalPitchDeg;
  let a: number;
  if (state.effectivePitchDeg >= 78) {
    a = 0.01;
  } else if (pitchDiff <= 0) {
    // Moving toward 0° increases blockage sharply toward a = 0.78 (dramatic Betz drop-off!)
    const ratio = Math.min(1, Math.abs(pitchDiff) / Math.max(7, state.optimalPitchDeg));
    a = 1 / 3 + Math.pow(ratio, 0.85) * 0.48;
  } else {
    // Moving toward 88° reduces induction more briskly so 38° sits around ~32% Cp
    const ratio = Math.min(1, pitchDiff / (88 - state.optimalPitchDeg));
    a = (1 / 3) * Math.pow(1 - ratio, 2.35);
  }
  a = Math.max(0.01, Math.min(0.84, a));
  state.inductionFactor = a;

  // Betz's Law: Cp = 4 * a * (1 - a)^2 (peaks at 16/27 = 59.26% when a = 1/3)
  // Apply a realistic 0.985 blade-tip aerodynamic factor so players can reach 58.4% right beneath the 59.3% Betz ceiling
  const rawBetzCp = 4 * a * (1 - a) * (1 - a);
  const cp = state.effectivePitchDeg >= 80 ? 0 : Math.min(BETZ_LIMIT * 0.988, rawBetzCp * 0.988);
  state.cp = Math.max(0, cp);

  // Flow state classification for visual streamlines & HUD badge
  let flowState: FlowState = 'optimal';
  if (state.isFeathered || state.effectivePitchDeg >= 75) {
    flowState = 'feathered';
  } else if (a > 0.42) {
    flowState = 'blocking';
  } else if (a < 0.24) {
    flowState = 'spilling';
  } else {
    flowState = 'optimal';
  }
  state.flowState = flowState;

  // Wind power formula: P = Cp * 0.5 * rho * A * v^3 (Watts -> MW)
  const windPowerWatts = 0.5 * AIR_DENSITY * state.sweptAreaM2 * Math.pow(state.windSpeed, 3);
  const rawMW = (state.cp * windPowerWatts) / 1_000_000;
  // Soft generator ceiling scaled to rotor diameter so huge turbines can hit 10-15 MW cleanly
  const ratedCapMW = 0.0014 * state.controls.diameterM * state.controls.diameterM;
  state.powerMW = state.repairTimer > 0 ? 0 : Math.min(ratedCapMW, rawMW);

  // Target visual RPM (larger rotors turn more majestically at lower RPM, feathered coasts near 0)
  const sizeFactor = 70 / Math.max(40, state.controls.diameterM);
  const targetRpm = state.isFeathered
    ? 0.4
    : Math.max(2, Math.min(28, state.windSpeed * 1.15 * sizeFactor * (0.45 + state.cp * 1.2)));

  if (dt > 0) {
    state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 3.5);
    state.rotorAngleRad = (state.rotorAngleRad + (state.rpm * 2 * Math.PI / 60) * dt) % (Math.PI * 2);
  } else {
    state.rpm = targetRpm;
  }
}

export function stepSimulation(
  state: SimState,
  dtRaw: number,
  stormOverrideTimer: number,
): StepEvents {
  const events: StepEvents = {
    yearCompleted: false,
    completedYearMWh: 0,
    siteTargetHit: false,
    featherToggledOn: false,
    stormStarted: false,
    gearboxTripped: false,
    hitAirBlockage: false,
    hitOptimalLock: false,
  };

  const site = SITES[state.siteIndex] ?? SITES[0];
  const prevFeathered = state.isFeathered;
  const prevStorm = state.isStorm;
  const prevFlow = state.flowState;

  // Even on title screen, animate gentle ambient rotation & breeze without advancing annual score
  if (state.screen !== 'playing' || state.paused) {
    evaluateAerodynamics(state, site, Math.min(0.05, dtRaw));
    return events;
  }

  const dt = Math.min(0.1, dtRaw) * state.simSpeed;

  if (state.repairTimer > 0) {
    state.repairTimer = Math.max(0, state.repairTimer - dt);
    if (state.repairTimer === 0) {
      state.gearboxHealth = 100;
      state.gearboxStress = 0;
    }
  }

  // Advance calendar
  const daysPerSecond = 365 / YEAR_DURATION_SECONDS;
  const prevDay = state.dayOfYear;
  state.dayOfYear += daysPerSecond * dt;

  const { season } = getSeasonFromDay(state.dayOfYear);
  state.season = season;

  const windInfo = computeWindAtDay(site, state.dayOfYear, stormOverrideTimer);
  state.windSpeed = windInfo.windSpeed;
  state.isStorm = windInfo.isStorm;
  state.forecastText = windInfo.forecastText;

  evaluateAerodynamics(state, site, dt);

  // Accumulate Annual MWh: 1 simulated day = 24 hours of production
  const simulatedHours = daysPerSecond * dt * 24;
  const deltaMWh = state.powerMW * simulatedHours;
  state.annualMWh += deltaMWh;
  state.totalMWh += deltaMWh;

  // Gearbox stress & health during unfeathered gales
  // Larger rotors experience slightly higher structural torque in high winds
  const sizeStressBias = (state.controls.diameterM - site.minDiameter) * 0.025;
  const safeThreshold = site.safeGaleLimit - sizeStressBias;

  if (!state.isFeathered && state.windSpeed > safeThreshold) {
    const excess = state.windSpeed - safeThreshold;
    const blockageMultiplier = state.flowState === 'blocking' ? 1.45 : 1.0;
    const targetStress = Math.min(100, (25 + excess * 14) * blockageMultiplier);
    state.gearboxStress += (targetStress - state.gearboxStress) * Math.min(1, dt * 4);
    const damageRate = (2.8 + excess * 2.1) * blockageMultiplier;
    state.gearboxHealth = Math.max(0, state.gearboxHealth - damageRate * dt);

    if (state.gearboxHealth <= 0 && state.repairTimer <= 0) {
      state.repairTimer = 4.5;
      events.gearboxTripped = true;
    }
  } else {
    state.gearboxStress = Math.max(0, state.gearboxStress - 32 * dt);
    // Gentle maintenance recovery when running safely
    if (state.repairTimer <= 0 && state.gearboxHealth < 100) {
      state.gearboxHealth = Math.min(100, state.gearboxHealth + 1.8 * dt);
    }
  }

  // Check discrete events
  if (!prevFeathered && state.isFeathered && state.windSpeed > state.controls.cutOutSpeed) {
    events.featherToggledOn = true;
  }
  if (!prevStorm && state.isStorm) {
    events.stormStarted = true;
  }
  if (prevFlow !== 'blocking' && state.flowState === 'blocking' && state.windSpeed >= 6.5) {
    events.hitAirBlockage = true;
  }
  if (prevFlow !== 'optimal' && state.flowState === 'optimal' && state.cp >= 0.52) {
    events.hitOptimalLock = true;
  }

  // Year rollover
  if (state.dayOfYear >= 365 && prevDay < 365) {
    events.yearCompleted = true;
    events.completedYearMWh = Math.round(state.annualMWh);
    events.siteTargetHit = state.annualMWh >= site.targetMWh;
    state.dayOfYear -= 365;
    state.yearNumber += 1;
    state.annualMWh = 0;
  }

  return events;
}
