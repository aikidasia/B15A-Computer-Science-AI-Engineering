export type CoreId = 'turbofan' | 'afterburner' | 'rocket';
export type NozzleId = 'narrow' | 'medium' | 'vacuum';
export type RegimeId = 'sea_level' | 'high_altitude' | 'vacuum';

export type PlumeMode =
  | 'idle'
  | 'matched'
  | 'over_expanded'
  | 'severe_over_expanded'
  | 'under_expanded'
  | 'flameout';

export interface CoreSpec {
  id: CoreId;
  name: string;
  shortName: string;
  categoryLabel: string;
  bypassRatio: string;
  needsAir: boolean;
  chamberPressureAtm: number;
  baseIsp: number;
  baseThrustKn: number;
  massTons: number;
  plumeColor: number;
  coreColor: number;
  spriteKey: string;
  spriteUrl: string;
  flipX: boolean;
  /** Vertical center of opaque body in texture UV [0..1] */
  centerYNorm: number;
  /** Rightmost attach X of opaque body in texture UV [0..1] (after flipX) */
  attachRightNorm: number;
  summary: string;
}

export interface NozzleSpec {
  id: NozzleId;
  name: string;
  shortName: string;
  defaultRatio: number;
  minRatio: number;
  maxRatio: number;
  massTons: number;
  spriteKey: string;
  spriteUrl: string;
  /** Vertical center of opaque body in texture UV [0..1] */
  centerYNorm: number;
  /** Left flange X in texture UV [0..1] */
  attachLeftNorm: number;
  /** Right exit lip X in texture UV [0..1] */
  exitRightNorm: number;
  summary: string;
}

export interface RegimeSpec {
  id: RegimeId;
  name: string;
  shortName: string;
  altitudeLabel: string;
  ambientPressureAtm: number;
  idealRatioMin: number;
  idealRatioMax: number;
  idealRatioCenter: number;
  recommendedCore: CoreId;
  recommendedNozzle: NozzleId;
  skyTint: number;
  description: string;
  plainTip: string;
}

export interface TelemetrySnapshot {
  regime: RegimeId;
  coreId: CoreId | null;
  nozzleId: NozzleId | null;
  expansionRatio: number;
  ambientPressureAtm: number;
  exitPressureAtm: number;
  pressureRatio: number; // Pe / Pa (or large value in vacuum)
  plumeMode: PlumeMode;
  isp: number;
  thrustKn: number;
  twr: number;
  efficiencyPct: number;
  stutterIntensity: number; // 0..1
  diamondCount: number;
  flareFactor: number; // <1 pinched, 1 collimated, >1 flared
  scoreEstimate: number;
  statusHeadline: string;
  statusExplanation: string;
}

export interface ConceptCard {
  id: string;
  kicker: string;
  title: string;
  body: string;
  plainExample: string;
}

export interface TriviaQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TutorialStep {
  id: string;
  stepNumber: number;
  title: string;
  body: string;
  highlightTarget: 'core' | 'nozzle' | 'slider' | 'ignite';
}

export interface TestResult {
  regimeId: RegimeId;
  score: number;
  grade: 'GOLD' | 'SILVER' | 'BRONZE' | 'RETRY';
  isp: number;
  twr: number;
  efficiencyPct: number;
  plumeMode: PlumeMode;
  unlockedNextRegime: RegimeId | null;
  feedback: string;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  regime: RegimeId;
  coreId: CoreId | null;
  nozzleId: NozzleId | null;
  expansionRatio: number;
  isFiring: boolean;
  burnProgress: number;
  ispBoostActive: boolean;
  tutorialStep: number; // 0..3 active, -1 complete/skipped
  unlockedRegimes: RegimeId[];
  bestScores: Record<RegimeId, number>;
  telemetry: TelemetrySnapshot;
  player: {
    core: CoreId | null;
    nozzle: NozzleId | null;
    ratio: number;
    regime: RegimeId;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLab(): void;
  selectRegime(id: RegimeId): void;
  mountCore(id: CoreId): void;
  mountNozzle(id: NozzleId): void;
  setExpansionRatio(ratio: number): void;
  startTestFire(): void;
  abortTestFire(): void;
  openTrivia(): void;
  skipTutorial(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
