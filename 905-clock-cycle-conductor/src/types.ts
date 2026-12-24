export type NodeId = 'PC' | 'RAM' | 'CU' | 'REG' | 'ALU' | 'BP';

export type BusId =
  | 'PC_RAM'
  | 'RAM_CU'
  | 'CU_REG'
  | 'REG_ALU'
  | 'ALU_REG'
  | 'ALU_FWD'
  | 'BP_PC';

export type CyclePhase = 'FETCH' | 'DECODE' | 'EXECUTE' | 'WRITEBACK' | 'HAZARD' | 'BRANCH';

export type ScreenState = 'title' | 'playing' | 'stage_clear' | 'victory' | 'gameover';

export interface ConceptCard {
  id: string;
  tag: string;
  title: string;
  body: string;
  realWorld: string;
}

export interface GlossaryEntry {
  term: string;
  definition: string;
}

export interface RouteStep {
  id: string;
  phase: CyclePhase;
  instructionLabel: string;
  source: NodeId;
  target: NodeId;
  busId: BusId;
  packetLabel: string;
  prompt: string;
  conceptId?: string;
  isTutorialStep?: boolean;
  /** Pipeline slots to show in bottom bar */
  pipeline?: {
    ifSlot: string;
    idSlot: string;
    exSlot: string;
  };
  /** Optional register updates applied on completion */
  registerEffect?: Partial<Record<'R0' | 'R1' | 'R2', number>>;
  pcAfter?: string;
  /** Data hazard metadata */
  isHazard?: boolean;
  hazardDetail?: string;
  /** Branch prediction metadata */
  isBranch?: boolean;
  branchHint?: string;
  correctBranch?: 'TAKEN' | 'NOT_TAKEN';
}

export interface StageConfig {
  stageNumber: 1 | 2 | 3;
  name: string;
  shortName: string;
  realWorldContext: string;
  realWorldSummary: string;
  baseTickSeconds: number;
  baseGhz: number;
  introConceptId: string;
  initialRegisters: { R0: number; R1: number; R2: number };
  initialPc: string;
  steps: RouteStep[];
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestGhz: number;
  unlockedStage: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  stage: number;
  stageName: string;
  stepIndex: number;
  totalSteps: number;
  throughputGhz: number;
  peakGhz: number;
  clockProgress: number;
  clockTicks: number;
  stalls: number;
  streak: number;
  overclockActive: boolean;
  overclockCount: number;
  paused: boolean;
  tutorialMode: boolean;
  activeConceptId: string | null;
  activeStep: RouteStep | null;
  registers: { R0: number; R1: number; R2: number };
  pcValue: string;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startStage(stageNum: 1 | 2 | 3): void;
  routeBus(busId: BusId): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
