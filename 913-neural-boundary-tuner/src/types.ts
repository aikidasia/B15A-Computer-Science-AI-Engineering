export type ActivationType = 'sigmoid' | 'tanh' | 'relu';

export interface DataPoint {
  x1: number;
  x2: number;
  label: 0 | 1; // 1 = Cyan Circle, 0 = Coral Diamond
  name?: string;
}

export interface SingleNeuronParams {
  w1: number;
  w2: number;
  b: number;
}

export interface HiddenLayerParams {
  // Hidden neuron 1
  h1w1: number;
  h1w2: number;
  h1b: number;
  // Hidden neuron 2
  h2w1: number;
  h2w2: number;
  h2b: number;
  // Output neuron
  ow1: number;
  ow2: number;
  ob: number;
  activation: ActivationType;
}

export interface LevelDef {
  id: number;
  shortTitle: string;
  title: string;
  subtitle: string;
  realWorldContext: string;
  x1Label: string;
  x2Label: string;
  class1Label: string;
  class0Label: string;
  mode: 'single' | 'hidden';
  points: DataPoint[];
  initialSingle: SingleNeuronParams;
  initialHidden?: HiddenLayerParams;
  conceptPopup?: {
    term: string;
    headline: string;
    body: string;
    tip: string;
  };
  parSeconds: number;
}

export interface GlossaryEntry {
  term: string;
  symbol: string;
  simpleDef: string;
  realWorld: string;
}

export interface ErrorRipple {
  x1: number;
  x2: number;
  age: number;
  maxAge: number;
}

export interface DataWave {
  age: number;
  maxAge: number;
  color: string;
}

export interface EvaluationResult {
  correct: number;
  total: number;
  accuracy: number;
  predictions: number[];
  isCorrect: boolean[];
  minMargin: number;
  loss: number;
}

export interface SavedProgress {
  schemaVersion: number;
  highScore: number;
  completedLevels: number[];
  masterBadgeEarned: boolean;
  muted: boolean;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  highScore: number;
  level: number;
  mode: 'single' | 'hidden';
  accuracy: number;
  correct: number;
  total: number;
  tutorialStep: number;
  xorHintVisible: boolean;
  masterBadgeEarned: boolean;
  lives: number;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setLevel(levelId: number): void;
  setSingleParams(p: Partial<SingleNeuronParams>): void;
  setHiddenParams(p: Partial<HiddenLayerParams>): void;
  testNetwork(): EvaluationResult;
  unlockHiddenLayer(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
