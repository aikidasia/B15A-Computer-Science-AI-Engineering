export type InfillPattern = 'honeycomb' | 'gyroid' | 'grid';

export type GameScreen = 'title' | 'playing' | 'gameover';

export type LabMode = 'orient' | 'slice' | 'testing' | 'result';

export type TestType = 'tensile' | 'multiaxis' | 'thermal';

export interface OrientationState {
  pitch: number; // X rotation in degrees (-180..180)
  roll: number;  // Z rotation in degrees (-180..180)
  yaw: number;   // Y rotation in degrees (-180..180)
}

export interface PrintSettings {
  orientation: OrientationState;
  infillPattern: InfillPattern;
  infillDensity: number; // 10..100
  autoSupports: boolean;
  brimEnabled: boolean;
}

export interface LiveMetrics {
  printTimeMin: number;
  filamentMassG: number;
  maxOverhangDeg: number;
  overhangAreaRatio: number;
  layerAlignmentScore: number; // 0..100
  infillStrengthScore: number; // 0..100
  estimatedStrength: number;   // 0..100
  thermalResistance: number;   // 0..100
  supportMassG: number;
  brimMassG: number;
}

export interface TestOutcome {
  passed: boolean;
  stars: number; // 0..3
  scoreGained: number;
  headline: string;
  summary: string;
  reasons: Array<{ label: string; ok: boolean; detail: string }>;
  failureMode: 'none' | 'delamination' | 'overhang' | 'infill' | 'budget' | 'warping';
  metricsSnapshot: LiveMetrics;
}

export interface ConceptCard {
  id: string;
  title: string;
  tag: string;
  kidSummary: string;
  realWorldTip: string;
  accent: 'cyan' | 'amber' | 'emerald' | 'rose';
}

export interface TutorialStep {
  id: string;
  title: string;
  instruction: string;
  mobileInstruction: string;
  hint: string;
}

export interface ChallengeSpec {
  id: string;
  index: number;
  title: string;
  shortTitle: string;
  modelUrl: string;
  partName: string;
  testType: TestType;
  testButtonLabel: string;
  briefing: string;
  objectiveSummary: string;
  /** Local-space primary load/tensile direction vector on the unrotated part */
  loadAxisLocal: [number, number, number];
  /** Base volume/mass scale of the solid shell */
  baseShellMassG: number;
  basePrintTimeMin: number;
  /** Budget limits */
  maxMassBudgetG: number;
  maxTimeBudgetMin: number;
  minStrengthRequired: number;
  minThermalRequired: number;
  maxOverhangWithoutSupports: number;
  /** Default starting orientation (deliberately suboptimal to teach the lesson) */
  initialSettings: PrintSettings;
  /** Recommended hint orientation for quick-reference */
  idealPitchDeg: number;
  /** Concept IDs to auto-pop when entering this challenge for the first time */
  introConceptId: string;
  /** Whether brim control is highlighted/unlocked */
  showBrimControl: boolean;
}

export interface PersistedProgress {
  completedIds: string[];
  bestScores: Record<string, number>;
  bestStars: Record<string, number>;
  seenConcepts: string[];
  tutorialDone: boolean;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    mode: LabMode;
    score: number;
    lives: number;
    challengeIndex: number;
    challengeId: string;
    tutorialStep: number;
    tutorialActive: boolean;
    sliceProgress: number;
    settings: PrintSettings;
    metrics: LiveMetrics;
    lastOutcome: TestOutcome | null;
    player: {
      x: number;
      y: number;
      z: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLab(): void;
  selectChallenge(index: number): void;
  applySettings(partial: Partial<PrintSettings>): void;
  toggleSliceMode(active?: boolean): void;
  runTest(): void;
  skipTutorial(): void;
  dismissModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
