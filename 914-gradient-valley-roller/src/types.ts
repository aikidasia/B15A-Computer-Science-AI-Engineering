export type GameScreen = 'title' | 'playing' | 'gameover';

export type ConceptKey =
  | 'gradient_descent'
  | 'learning_rate'
  | 'momentum'
  | 'regularization'
  | 'local_minimum'
  | 'global_minimum'
  | 'overfitting';

export interface ConceptCard {
  key: ConceptKey;
  title: string;
  tag: string;
  body: string;
  tip: string;
}

export interface ValleyDef {
  x: number; // normalized [-1, 1]
  y: number; // normalized [-1, 1]
  depth: number;
  sigma: number;
  isGlobal: boolean;
  label?: string;
}

export interface LevelConfig {
  id: number;
  name: string;
  shortName: string;
  scenario: string;
  isTutorial?: boolean;
  startPos: { x: number; y: number };
  defaultParams: OptimizerParams;
  valleys: ValleyDef[];
  /** High-frequency ruggedness amplitude damped by regularization */
  ridgeAmp: number;
  ridgeFreq: number;
  /** Base bowl curvature */
  bowlCurvature: number;
  /** How fast overfitting grows once train loss is low */
  overfitRate: number;
  /** Target validation loss for 1, 2, 3 stars */
  targetLoss: number;
  starThresholds: [number, number, number]; // [1-star, 2-star, 3-star]
  introConcept?: ConceptKey;
  successMessage: string;
}

export interface OptimizerParams {
  learningRate: number;   // 0.02 .. 1.00
  momentum: number;       // 0.00 .. 0.95
  regularization: number; // 0.00 .. 1.00
}

export interface LossSample {
  epoch: number;
  train: number;
  val: number;
}

export interface RunSummary {
  levelId: number;
  passed: boolean;
  stars: number;
  finalTrainLoss: number;
  finalValLoss: number;
  bestValLoss: number;
  accuracyPct: number;
  epoch: number;
  reason: 'halted' | 'overfit_max' | 'tutorial_complete';
  feedback: string;
  overfitDetected: boolean;
  stuckInLocal: boolean;
}

export interface LevelRecord {
  stars: number;
  bestValLoss: number;
}

export interface SaveData {
  schemaVersion: number;
  tutorialCompleted: boolean;
  unlockedLevel: number;
  records: Record<number, LevelRecord>;
  seenConcepts: ConceptKey[];
}

export type TutorialStage =
  | 'none'
  | 'bounce_watch'
  | 'bounce_fix'
  | 'momentum_watch'
  | 'momentum_fix'
  | 'overfit_watch'
  | 'done';

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    levelId: number;
    epoch: number;
    trainLoss: number;
    valLoss: number;
    bestValLoss: number;
    overfitLevel: number;
    checkpointAlert: boolean;
    tutorialStage: TutorialStage;
    modalOpen: boolean;
    paused: boolean;
    params: OptimizerParams;
    player: { x: number; y: number; vx: number; vy: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLevel(levelId: number): void;
  setParams(partial: Partial<OptimizerParams>): void;
  haltTraining(): void;
  dismissModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
