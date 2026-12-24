export type TileType = 'empty' | 'wall' | 'start' | 'goal' | 'hazard';

export type ShapingType = 'none' | 'breadcrumb' | 'caution';

export type ToolType = 'breadcrumb' | 'caution' | 'erase';

export type Action = 0 | 1 | 2 | 3; // 0: UP, 1: RIGHT, 2: DOWN, 3: LEFT

export interface GridPos {
  row: number;
  col: number;
}

export interface ForkliftConfig {
  path: GridPos[];
}

export interface ForkliftRuntime {
  path: GridPos[];
  index: number;
  dir: 1 | -1;
  row: number;
  col: number;
  prevRow: number;
  prevCol: number;
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  objectiveText: string;
  rows: number;
  cols: number;
  /** ASCII map: '.' empty, '#' wall, 'S' start, 'G' goal, 'X' hazard, 'B' pre-placed breadcrumb */
  layout: string[];
  forklift?: ForkliftConfig;
  breadcrumbBudget: number;
  cautionBudget: number;
  targetSteps: number;
  requiredStreak: number;
  defaultEpsilon: number;
  defaultGamma: number;
  introConcept?: ConceptId;
}

export type ConceptId =
  | 'exploration'
  | 'qtable'
  | 'reward_hacking'
  | 'dynamic_obstacles'
  | 'real_world';

export interface ConceptEntry {
  id: ConceptId;
  tag: string;
  title: string;
  body: string;
  realWorld: string;
}

export interface TutorialStep {
  title: string;
  body: string;
  actionHint?: string;
}

export interface StepResult {
  prevRow: number;
  prevCol: number;
  row: number;
  col: number;
  action: Action;
  reward: number;
  event: 'move' | 'wall' | 'breadcrumb' | 'caution' | 'hazard' | 'forklift' | 'goal' | 'timeout';
  episodeEnded: boolean;
  rewardHackDetected: boolean;
  wasExploring: boolean;
}

export interface EpisodeRecord {
  delivered: boolean;
  steps: number;
  totalReward: number;
  efficient: boolean;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  levelIndex: number;
  levelName: string;
  episode: number;
  deliveries: number;
  avgSteps: number | null;
  masteryCount: number;
  requiredMastery: number;
  running: boolean;
  speed: number;
  epsilon: number;
  gamma: number;
  activeTool: ToolType;
  breadcrumbsLeft: number;
  cautionsLeft: number;
  player: { row: number; col: number };
  unlockedLevels: number;
  completedLevels: number[];
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLevel(index: number): void;
  setParams(params: { epsilon?: number; gamma?: number; speed?: number }): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
