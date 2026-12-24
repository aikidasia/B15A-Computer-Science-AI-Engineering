export type GameScreen = 'title' | 'playing' | 'gameover';

export type ConceptId =
  | 'binary_holes'
  | 'stepped_gears'
  | 'carry_pin'
  | 'loops_multiplication'
  | 'paper_mending'
  | 'finite_differences';

export interface ConceptEntry {
  id: ConceptId;
  kicker: string;
  title: string;
  body: string;
  takeaway: string;
}

export interface StageConfig {
  id: number;
  name: string;
  shortName: string;
  formula: string;
  description: string;
  useDiffRegister: boolean;
  initialY: number;
  initialD1: number;
  expectedOperand: number;
  operandLabel: string;
  addPinLabel: string;
  targets: number[];
  ripOnCycle: number | null;
  introConcept: ConceptId;
  certSummary: string;
  punchHint: string;
}

export interface PunchCardState {
  bits: [boolean, boolean, boolean, boolean]; // [1, 2, 4, 8] -> index 0 is bit 0 (value 1)
  addOp: boolean;
  loopOp: boolean;
  loaded: boolean;
}

export interface RipState {
  active: boolean;
  progress: number; // 0..1 stitched
  timeRemaining: number;
  maxTime: number;
  mendedCount: number;
}

export interface MachineState {
  stageIndex: number;
  valueY: number;
  valueD1: number;
  cycle: number;
  outputs: number[];
  carriesTriggered: number;
  tearsMended: number;
  missteps: number;
  isCranking: boolean;
  stageComplete: boolean;
  card: PunchCardState;
  rip: RipState;
}

export interface SaveData {
  highestStage: number;
  bestScore: number;
  seenConcepts: ConceptId[];
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    stageIndex: number;
    valueY: number;
    valueD1: number;
    cycle: number;
    cardLoaded: boolean;
    ripActive: boolean;
    stageComplete: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  loadRecommendedCard(): void;
  crankOnce(): void;
  mendRip(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
