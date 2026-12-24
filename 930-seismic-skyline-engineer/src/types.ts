export type ToolType = 'rebar' | 'isolator' | 'tmd' | 'remove';

export type IsolatorStiffness = 'stiff' | 'balanced' | 'soft';

export type GameScreen = 'title' | 'playing' | 'testing' | 'result' | 'gameover';

export type ConceptId =
  | 'compression_tension'
  | 'steel_rebar'
  | 'story_drift'
  | 'base_isolator'
  | 'resonance_tmd'
  | 'mag8_megathrust';

export interface ConceptEntry {
  id: ConceptId;
  shortName: string;
  tag: string;
  title: string;
  body: string;
  tip: string;
  svg: string;
}

export interface LevelConfig {
  id: number;
  name: string;
  subtitle: string;
  magnitude: number;
  stories: number;
  budget: number;
  codeDriftLimitPct: number;
  quakeDurationSec: number;
  peakGroundAccel: number;
  dominantFreqHz: number;
  resonantPulseFreqHz: number;
  resonantPulseTimeSec: number;
  buildingNaturalFreqHz: number;
  unlockedTools: ToolType[];
  introConcepts: ConceptId[];
  objectiveText: string;
}

export interface RebarSlot {
  id: string;
  story: number; // 0 = ground floor, 1 = 2nd floor, ...
  kind: 'col_left' | 'col_right' | 'beam_center';
  hasRebar: boolean;
  tensionStress: number; // 0..1.5+
  compressionStress: number; // 0..1.5+
  cracked: boolean;
}

export interface IsolatorSlot {
  id: string;
  index: number; // 0, 1, 2 (left, center, right under foundation)
  installed: boolean;
}

export interface TmdState {
  installed: boolean;
  tunedFreqHz: number; // 1.0 .. 3.0 Hz
  displacement: number; // local relative displacement in world px
  velocity: number;
}

export interface TestResult {
  passed: boolean;
  stars: number;
  peakDriftPct: number;
  codeLimitPct: number;
  integrityPct: number;
  budgetLeft: number;
  crackedCount: number;
  reason: string;
  lesson: string;
}

export interface SaveProgress {
  schemaVersion: number;
  highestUnlockedLevel: number;
  starsByLevel: Record<number, number>;
  seenConcepts: ConceptId[];
  tutorialDone: boolean;
  bestScore: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    levelIndex: number;
    magnitude: number;
    budget: number;
    peakDriftPct: number;
    integrityPct: number;
    rebarCount: number;
    isolatorCount: number;
    tmdInstalled: boolean;
    tmdFreqHz: number;
    isolatorStiffness: IsolatorStiffness;
    testElapsedSec: number;
    lastResult: TestResult | null;
    player: { x: number; y: number };
    lives: number;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  runTest(): void;
  selectLevel(idx: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
