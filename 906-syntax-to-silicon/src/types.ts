export type Opcode =
  | 'LOAD_A'
  | 'LOAD_B'
  | 'ADD'
  | 'SUB'
  | 'STORE'
  | 'JUMP'
  | 'JUMP_NEG'
  | 'JUMP_ZERO'
  | 'HALT';

export type InstructionFamily = 'mem' | 'alu' | 'branch' | 'ctrl';

export interface Instruction {
  id: string;
  op: Opcode;
  arg?: string; // e.g. "[points]", "#10", "@06"
  hlLine?: number; // linked high-level code line index
  locked?: boolean;
  isSlot?: boolean; // player can place a block here
  slotId?: string;
  expectedOp?: Opcode;
  expectedArg?: string;
  /** If true, this slot is initially hidden until the player catches the uninitialized bug on `bugOwnerId`. */
  hiddenUntilBugCaught?: boolean;
  bugId?: string;
  /** If set, this instruction has an uninitialized register bug that the player can flag. */
  uninitBug?: {
    id: string;
    register: 'A' | 'B';
    tooltipTitle: string;
    tooltipBody: string;
    memorySavedNote: string;
  };
  /** If set, this instruction is a redundant memory fetch that Compiler Optimization eliminates. */
  redundant?: {
    reason: string;
    cyclesSavedPerExec: number;
    fetchesSavedPerExec: number;
  };
}

export interface TrayBlock {
  id: string;
  op: Opcode;
  arg?: string;
  label: string;
  hint: string;
}

export interface HighLevelLine {
  lineNum: number;
  text: string;
  indent: number;
  kind: 'comment' | 'stmt' | 'if' | 'for' | 'close';
  plainEnglish: string;
}

export interface TestCase {
  name: string;
  initialMemory: Record<string, number>;
  expectedMemory: Record<string, number>;
}

export interface WizardSlide {
  title: string;
  badge: string;
  body: string;
  analogy: string;
  vocabTerm?: string;
}

export interface TutorialStep {
  targetSelector: string;
  title: string;
  body: string;
  /** Condition key checked by the controller to auto-advance when completed */
  advanceOn?: 'place_slot_0' | 'place_slot_1' | 'run_success';
}

export interface LevelDef {
  id: number;
  title: string;
  subtitle: string;
  realWorldContext: string;
  objective: string;
  hlCode: HighLevelLine[];
  instructions: Instruction[];
  tray: TrayBlock[];
  tests: TestCase[];
  wizard: WizardSlide[];
  tutorial?: TutorialStep[];
  hasOptimization: boolean;
  hasBugHunt: boolean;
  maxSteps: number;
}

export interface GlossaryEntry {
  term: string;
  category: 'Hardware' | 'Assembly' | 'Compiler' | 'Debugging';
  shortDef: string;
  analogy: string;
}

export interface CpuState {
  regA: number | null;
  regB: number | null;
  pc: number;
  flagZero: boolean;
  flagNeg: boolean;
  memory: Record<string, number>;
  cycles: number;
  fetches: number;
  steps: number;
  status: 'idle' | 'running' | 'halted' | 'error' | 'timeout';
  errorMessage?: string;
  errorLine?: number;
  lastTouchedReg?: 'A' | 'B' | 'PC' | null;
  lastTouchedMem?: string | null;
  loopLines?: number[];
}

export interface SaveData {
  schemaVersion: number;
  unlockedLevel: number;
  completedLevels: number[];
  optimizedLevels: number[];
  score: number;
  bugsCaught: number;
  fetchesSaved: number;
  seenWizards: number[];
}

export type ScreenState = 'title' | 'playing' | 'gameover';

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    level: number;
    lives: number;
    cycles: number;
    fetches: number;
    bugsCaught: number;
    optimized: boolean;
    cpuStatus: CpuState['status'];
    player: { level: number; score: number; bugsCaught: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLevel(levelId: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
