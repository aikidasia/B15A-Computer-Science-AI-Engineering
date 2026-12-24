export type Bit = 0 | 1;
export type ScreenMode = 'title' | 'playing' | 'gameover';
export type PlayPhase = 'tutorial' | 'mission' | 'freelab';

export interface RamCell {
  row: number;
  col: number;
  bit: Bit;
  /** Bright cyan neon pulse timer (1 -> 0) on successful read or write */
  flashTimer: number;
  /** Type of last operation on this cell for subtle visual feedback */
  lastOp: 'none' | 'write' | 'overwrite' | 'read';
  /** Phase offset for the feedback-loop electron orbit animation */
  orbitPhase: number;
}

export interface SignalPacket {
  id: number;
  kind: 'row' | 'col' | 'bus';
  row: number;
  col: number;
  progress: number; // 0..1
  color: string;
  bit: Bit;
}

export interface ConceptDef {
  id: string;
  kicker: string;
  title: string;
  body: string;
  realWorld: string;
}

export interface TutorialStepDef {
  id: string;
  title: string;
  body: string;
  tip: string;
  highlightTarget: 'grid' | 'dataIn' | 'writeEnable' | 'pulse' | 'dataBus';
  targetCell?: { row: number; col: number };
}

export interface MissionDef {
  id: string;
  index: number;
  title: string;
  shortDesc: string;
  conceptId?: string;
  /** Optional initial preset cells to seed before mission starts */
  seedCells?: Array<{ row: number; col: number; bit: Bit }>;
  /** Target bit writes required */
  targetRow?: number;
  targetBits?: Bit[]; // length 8 for byte missions
  targetLabel?: string; // e.g. "ASCII 'A' (65)" or "RGB Cyan 214"
  swatchColor?: string;
  /** Specific verification read required after writes */
  verifyRead?: { row: number; col: number; expectedBit: Bit };
  /** Special step-by-step sequence for Mission 1 (write 1 -> overwrite 0 -> read 0) */
  sequence?: Array<{
    op: 'write' | 'overwrite' | 'read';
    row: number;
    col: number;
    bit: Bit;
    hint: string;
  }>;
  completionTitle: string;
  completionBody: string;
  completionRealWorld: string;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  phase: PlayPhase;
  score: number;
  lives: number;
  player: { row: number; col: number };
  row: number;
  col: number;
  dataIn: Bit;
  writeEnable: boolean;
  dataBusOut: Bit | null;
  nanoseconds: number;
  operations: number;
  accuracy: number;
  tutorialStep: number;
  missionIndex: number;
  missionsCompleted: number;
  modalOpen: boolean;
  muted: boolean;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(skipTutorial?: boolean): void;
  setAddress(row: number, col: number): void;
  setDataIn(bit: Bit): void;
  setWriteEnable(on: boolean): void;
  pulse(): { ok: boolean; op: 'read' | 'write' | 'overwrite'; bit: Bit };
  dismissModal(): void;
  getCellBit(row: number, col: number): Bit;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
