export type ScreenMode = 'title' | 'playing' | 'summary' | 'gameover';

export type EfficiencyGrade = 'S' | 'A' | 'B' | 'C';

export type FailureReason = 'none' | 'dam_collapse' | 'overtopping' | 'downstream_flood';

export interface DamControls {
  /** Top (crest) wall thickness in meters (2..14) */
  topThickness: number;
  /** Base wall thickness in meters (6..32) */
  baseThickness: number;
  /** Arch curvature 0..100% (0 = flat gravity dam, 100 = deep canyon arch) */
  archCurvature: number;
  /** Spillway gate opening 0..100% */
  spillwayGate: number;
  /** Hydroelectric turbine intake 0..100% */
  turbineIntake: number;
  /** Toggle stress heat map overlay */
  showHeatmap: boolean;
  /** Toggle hydrostatic depth-pressure arrows */
  showPressureArrows: boolean;
  /** Simulation speed multiplier (1 or 2) */
  simSpeed: 1 | 2;
}

export interface HydrographPeak {
  /** Peak time in scenario seconds */
  time: number;
  /** Peak added inflow in m³/s */
  amplitude: number;
  /** Standard deviation (width) in seconds */
  spread: number;
}

export interface TutorialStep {
  id: string;
  title: string;
  term?: string;
  definition?: string;
  body: string;
  tip: string;
  highlightControl?: 'baseThickness' | 'archCurvature' | 'spillwayGate' | 'turbineIntake' | 'heatmap' | 'hydrograph';
  /** Trigger when scenario elapsed time >= triggerTime (seconds) */
  triggerTime: number;
  /** Pause sim while this tutorial popup is open */
  pauseSim: boolean;
}

export interface ScenarioConfig {
  id: string;
  index: number;
  name: string;
  subtitle: string;
  difficulty: 'Guided' | 'Moderate' | 'Severe' | 'Extreme';
  durationSeconds: number;
  baseInflow: number;
  peaks: HydrographPeak[];
  initialWaterDepth: number;
  initialDownstreamLevel: number;
  floodStage: number;
  targetEnergyMWh: number;
  /** Recommended safe water depth at end of storm for water conservation bonus */
  targetRetainedDepth: number;
  /** Initial slider presets for this scenario */
  initialControls: Partial<DamControls>;
  tutorialSteps?: TutorialStep[];
}

export interface StressSlice {
  /** Depth from water surface (m), 0 if above water */
  waterDepthAtSlice: number;
  /** Elevation from riverbed (m), 0 = base, 60 = crest */
  elevation: number;
  /** Local hydrostatic pressure in kPa (P = rho * g * h / 1000) */
  pressureKpa: number;
  /** Local wall thickness at this elevation in meters */
  thicknessM: number;
  /** Stress-to-strength ratio (0..1.5+, >=0.90 is critical) */
  stressRatio: number;
}

export interface StormReport {
  scenarioId: string;
  scenarioName: string;
  grade: EfficiencyGrade;
  totalScore: number;
  energyGeneratedMWh: number;
  targetEnergyMWh: number;
  energyScore: number;
  waterSavedPct: number;
  waterScore: number;
  structuralEfficiencyPct: number;
  designScore: number;
  safetyScore: number;
  maxStressPct: number;
  peakDownstreamM: number;
  floodStageM: number;
  feedback: string;
}

export interface SaveData {
  schemaVersion: number;
  tutorialCompleted: boolean;
  unlockedScenarioIndex: number;
  bestGrades: Record<string, EfficiencyGrade>;
  bestScores: Record<string, number>;
  highScore: number;
}

export interface SimState {
  screen: ScreenMode;
  scenarioIndex: number;
  scenario: ScenarioConfig;
  paused: boolean;
  elapsed: number;
  /** Reservoir water depth in meters (0..64, dam crest is 60m) */
  waterDepth: number;
  /** Current storm inflow in m³/s */
  inflowM3s: number;
  /** Current spillway discharge in m³/s */
  spillwayFlowM3s: number;
  /** Current turbine discharge in m³/s */
  turbineFlowM3s: number;
  /** Total outflow in m³/s */
  totalOutflowM3s: number;
  /** Downstream river depth in meters */
  downstreamLevel: number;
  /** Instantaneous hydroelectric power output in MW */
  powerMW: number;
  /** Cumulative energy generated in MWh */
  energyMWh: number;
  /** Dam structural integrity 0..100% */
  damIntegrity: number;
  /** Downstream town/levee safety 0..100% */
  townSafety: number;
  /** Peak stress ratio across all dam slices (0..1.5+) */
  maxStressRatio: number;
  /** Bottom hydrostatic pressure in kPa */
  maxPressureKpa: number;
  /** Total hydrostatic thrust in MN per meter width */
  totalThrustMN: number;
  /** 10 vertical stress slices from crest (0) to base (9) */
  slices: StressSlice[];
  /** Accumulated crack severity 0..1 for visual rendering */
  crackLevel: number;
  /** Warning flags */
  isHighStress: boolean;
  isFlooding: boolean;
  isOvertopping: boolean;
  /** Peak telemetry tracked across the storm */
  peakStressRatio: number;
  peakDownstreamLevel: number;
  peakWaterDepth: number;
  /** History for live hydrograph outflow trace */
  outflowHistory: Array<{ t: number; outflow: number; inflow: number }>;
  /** Current failure reason if screen === 'gameover' */
  failureReason: FailureReason;
  failureMessage: string;
  /** Completed report if screen === 'summary' */
  report: StormReport | null;
  /** Active tutorial popup step, if any */
  activeTutorial: TutorialStep | null;
  shownTutorialIds: string[];
  /** Current score estimate */
  score: number;
  /** Player controls */
  controls: DamControls;
  /** Animation phase timers */
  turbineAngle: number;
  wavePhase: number;
  alarmCooldown: number;
  crackCooldown: number;
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    score: number;
    lives: number;
    player: {
      scenarioIndex: number;
      waterDepth: number;
      downstreamLevel: number;
      damIntegrity: number;
      townSafety: number;
      powerMW: number;
      energyMWh: number;
      maxStressRatio: number;
      elapsed: number;
      duration: number;
      paused: boolean;
      activeTutorialId: string | null;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startScenario(index?: number): void;
  setControl<K extends keyof DamControls>(key: K, value: DamControls[K]): void;
  dismissTutorial(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
