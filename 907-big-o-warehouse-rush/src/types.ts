export type ContainerId = 'stack' | 'queue' | 'array' | 'linkedlist' | 'bst';

export type ToolId = 'sweep' | 'overclock' | 'drone';

export type ScreenState = 'title' | 'playing' | 'shop' | 'gameover';

export type RankGrade = 'S' | 'A' | 'B' | 'C';

export interface ContainerDef {
  id: ContainerId;
  name: string;
  shortName: string;
  bigO: string;
  colorHex: string;
  colorNum: number;
  tagline: string;
  plainExplanation: string;
  realWorldExample: string;
  spriteKey: string;
  spritePath: string;
  /** Tight opaque body dimensions from asset generation metadata */
  bodyWidth: number;
  bodyHeight: number;
}

export interface WorkloadDef {
  id: string;
  title: string;
  hint: string;
  optimal: ContainerId;
  fastLabel: string;
  slowLabel: string;
}

export interface ShiftConfig {
  shiftNumber: number; // 1..5, or 0 for Endless
  title: string;
  subtitle: string;
  targetWorkloads: number; // 0 for endless
  containers: ContainerId[];
  toolsUnlocked: ToolId[];
  baseSpawnIntervalSec: number;
  beltSpeedPxPerSec: number;
  corruptedChance: number;
  spikeAtProgress: number[]; // e.g. [0.55]
  isEndless?: boolean;
}

export interface GuideModalContent {
  id: string;
  kicker: string;
  title: string;
  body: string;
  example: string;
}

export interface UpgradeDef {
  id: 'belts' | 'capacitor' | 'drone' | 'endless';
  title: string;
  description: string;
  maxLevel: number;
  costs: number[];
}

export interface UpgradeLevels {
  belts: number;
  capacitor: number;
  drone: number;
  endlessUnlocked: boolean;
}

export interface SaveData {
  schemaVersion: number;
  ep: number;
  highestShiftCompleted: number;
  currentShift: number;
  upgrades: UpgradeLevels;
  bestEndlessScore: number;
  seenGuides: string[];
  tutorialCompleted: boolean;
  shiftRanks: Record<string, RankGrade>;
}

export interface ShiftResult {
  shiftNumber: number;
  isEndless: boolean;
  sortedCount: number;
  optimalCount: number;
  suboptimalCount: number;
  avgLatency: number;
  accuracy: number;
  rank: RankGrade;
  epEarned: number;
  totalEp: number;
}

export interface GameSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  shift: number;
  isEndless: boolean;
  latency: number;
  ep: number;
  streak: number;
  sortedCount: number;
  targetCount: number;
  paused: boolean;
  frozenContainers: ContainerId[];
  activeCrates: number;
  tutorialStep: number;
  player: {
    x: number;
    y: number;
    selectedCrateId: string | null;
  };
}

export interface GameHandle {
  state: GameSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(shiftNum?: number): void;
  triggerTool(tool: ToolId): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
