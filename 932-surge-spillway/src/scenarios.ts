import { ScenarioConfig, TutorialStep } from './types';

export interface GlossaryEntry {
  term: string;
  plainDefinition: string;
  formula?: string;
}

export const GLOSSARY: GlossaryEntry[] = [
  {
    term: 'Hydrostatic Pressure',
    plainDefinition:
      'The push of still water against a wall. It grows steadily with depth — deep water pushes much harder than shallow water, no matter how wide the lake is!',
    formula: 'P = ρ · g · h  (Water Density × Gravity × Depth)',
  },
  {
    term: 'Arch Dam',
    plainDefinition:
      'A dam curved upstream toward the lake. Instead of holding back water by sheer weight alone, the curve channels water force sideways into the solid canyon rock walls.',
  },
  {
    term: 'Spillway Gate',
    plainDefinition:
      'A controllable floodgate near the top of a dam. Opening it releases excess lake water safely downstream before the reservoir overflows.',
  },
  {
    term: 'Hydrograph',
    plainDefinition:
      'A storm forecast chart showing how fast rainwater will rush into the reservoir over time. Engineers watch it to lower the lake before big surges hit.',
  },
  {
    term: 'Flood Stage',
    plainDefinition:
      'The maximum safe height of the downstream river. Releasing too much water at once pushes the river past its levee and floods the riverside town.',
  },
  {
    term: 'Hydroelectric Turbine',
    plainDefinition:
      'A giant spinning waterwheel inside the dam. Flowing lake water spins the turbine to generate clean electricity (measured in megawatts, MW) for the town.',
  },
];

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'tut_welcome',
    title: 'Welcome, Water-Resources Engineer!',
    term: 'Hydrostatic Pressure (P = ρgh)',
    definition:
      'Water pressure increases linearly with depth — the deeper the water, the harder it pushes on the dam wall, regardless of how wide the reservoir is.',
    body: 'Look at the glowing arrows pressing against the left side of the dam. Short cyan arrows near the top mean light pressure; long amber and red arrows near the bottom mean massive force!',
    tip: 'That is why real dams are thicker at the bottom than at the top. Try thickening the Base Wall or adding Arch Curvature to keep stress green.',
    highlightControl: 'baseThickness',
    triggerTime: 0.4,
    pauseSim: true,
  },
  {
    id: 'tut_arch_heatmap',
    title: 'Curved Arch Dams & Stress Heat Map',
    term: 'Arch Thrust Transfer',
    definition:
      'Curving a dam into the lake turns water pressure into compression that flows sideways into the solid canyon bedrock — letting a sleek wall hold back a huge lake!',
    body: 'Check the Arch Plan diagram in the upper-right of the canyon view, and toggle the Stress Heat Map button to inspect your wall colors: Green = Safe, Yellow = Caution, Red = Cracking.',
    tip: 'Use the Arch Curvature slider to brace your dam against the canyon walls without wasting concrete.',
    highlightControl: 'archCurvature',
    triggerTime: 10,
    pauseSim: true,
  },
  {
    id: 'tut_hydrograph_gate',
    title: 'Read the Storm Hydrograph',
    term: 'Storm Hydrograph & Spillway',
    definition:
      'A hydrograph forecasts incoming river surge over time. Opening the Spillway Gate ahead of a storm peak makes room in the reservoir!',
    body: 'A gentle spring rain surge is approaching on the Storm Hydrograph chart. Open the Spillway Gate slightly (20–45%) to release water smoothly — without pushing the downstream river over its red Flood Stage line!',
    tip: 'Open gates gently before the peak arrives, then close them afterward to save water.',
    highlightControl: 'spillwayGate',
    triggerTime: 22,
    pauseSim: true,
  },
  {
    id: 'tut_turbines',
    title: 'Balance Power & Downstream Safety',
    term: 'Hydroelectric Power (MW)',
    definition:
      'Water routed through the Turbine Intake spins generators to power the valley town — and also helps lower the reservoir safely!',
    body: 'Raise the Turbine Intake slider to generate clean electricity and light up the town downstream. Remember: both Spillway + Turbine flows enter the downstream river, so watch the Flood Stage gauge!',
    tip: 'Generate your target MWh, keep the town dry, and finish with a healthy reservoir level for an S Grade!',
    highlightControl: 'turbineIntake',
    triggerTime: 36,
    pauseSim: true,
  },
];

export const SCENARIOS: ScenarioConfig[] = [
  {
    id: 'dry_run',
    index: 0,
    name: 'Dry-Run Tutorial',
    subtitle: 'Gentle Spring Shower — Learn Hydrostatics & Gates',
    difficulty: 'Guided',
    durationSeconds: 65,
    baseInflow: 180,
    peaks: [
      { time: 30, amplitude: 340, spread: 8.5 },
      { time: 50, amplitude: 240, spread: 7.0 },
    ],
    initialWaterDepth: 40,
    initialDownstreamLevel: 4.0,
    floodStage: 10.0,
    targetEnergyMWh: 2.2,
    targetRetainedDepth: 42,
    initialControls: {
      topThickness: 6,
      baseThickness: 16,
      archCurvature: 40,
      spillwayGate: 0,
      turbineIntake: 35,
      showHeatmap: false,
      showPressureArrows: true,
    },
    tutorialSteps: TUTORIAL_STEPS,
  },
  {
    id: 'seasonal_rain',
    index: 1,
    name: 'Seasonal Rain',
    subtitle: 'Double-Peak Storm — Proactive Drawdown',
    difficulty: 'Moderate',
    durationSeconds: 75,
    baseInflow: 220,
    peaks: [
      { time: 24, amplitude: 580, spread: 7.5 },
      { time: 52, amplitude: 660, spread: 8.5 },
    ],
    initialWaterDepth: 44,
    initialDownstreamLevel: 4.5,
    floodStage: 10.0,
    targetEnergyMWh: 3.1,
    targetRetainedDepth: 44,
    initialControls: {
      topThickness: 5,
      baseThickness: 14,
      archCurvature: 35,
      spillwayGate: 10,
      turbineIntake: 45,
    },
  },
  {
    id: 'monsoon_50',
    index: 2,
    name: '50-Year Monsoon',
    subtitle: 'Heavy Mountain Surge — Arch & Levee Mastery',
    difficulty: 'Severe',
    durationSeconds: 85,
    baseInflow: 280,
    peaks: [
      { time: 22, amplitude: 740, spread: 7.0 },
      { time: 48, amplitude: 960, spread: 9.0 },
      { time: 70, amplitude: 520, spread: 6.5 },
    ],
    initialWaterDepth: 47,
    initialDownstreamLevel: 5.0,
    floodStage: 10.0,
    targetEnergyMWh: 3.9,
    targetRetainedDepth: 45,
    initialControls: {
      topThickness: 6,
      baseThickness: 15,
      archCurvature: 40,
      spillwayGate: 15,
      turbineIntake: 50,
    },
  },
  {
    id: 'monsoon_100',
    index: 3,
    name: '100-Year Super Monsoon',
    subtitle: 'Extreme Flood Event — Full Basin Control',
    difficulty: 'Extreme',
    durationSeconds: 95,
    baseInflow: 340,
    peaks: [
      { time: 20, amplitude: 920, spread: 7.5 },
      { time: 46, amplitude: 1260, spread: 9.5 },
      { time: 74, amplitude: 1050, spread: 8.0 },
    ],
    initialWaterDepth: 50,
    initialDownstreamLevel: 5.2,
    floodStage: 10.0,
    targetEnergyMWh: 4.8,
    targetRetainedDepth: 46,
    initialControls: {
      topThickness: 6,
      baseThickness: 16,
      archCurvature: 45,
      spillwayGate: 20,
      turbineIntake: 55,
    },
  },
];

/** Evaluates incoming storm discharge (m³/s) at scenario time t (seconds). */
export function evaluateHydrographInflow(scenario: ScenarioConfig, t: number): number {
  let inflow = scenario.baseInflow;
  for (const peak of scenario.peaks) {
    const dt = t - peak.time;
    const gauss = Math.exp(-0.5 * (dt * dt) / (peak.spread * peak.spread));
    inflow += peak.amplitude * gauss;
  }
  return inflow;
}
