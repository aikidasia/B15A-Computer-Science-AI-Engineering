export type Layer = 'top' | 'bottom';
export type TraceWidth = 'signal' | 'power';
export type NetKind = 'signal' | 'power' | 'clock' | 'analog';
export type ToolMode = 'route' | 'via' | 'erase';
export type ScreenState = 'title' | 'playing' | 'gameover';

export type ConceptId =
  | 'traces'
  | 'vias'
  | 'power'
  | 'crosstalk'
  | 'drc';

export interface GridPos {
  x: number;
  y: number;
}

export interface PadDef {
  id: string;
  x: number;
  y: number;
  netId: string;
  pinLabel: string;
}

export type ComponentType =
  | 'mcu'
  | 'vreg'
  | 'led'
  | 'sensor'
  | 'motor'
  | 'clock'
  | 'battery'
  | 'cap'
  | 'memory'
  | 'radio';

export interface ComponentDef {
  id: string;
  label: string;
  sublabel?: string;
  type: ComponentType;
  x: number;
  y: number;
  w: number;
  h: number;
  pads: PadDef[];
}

export interface NetDef {
  id: string;
  label: string;
  kind: NetKind;
  padIds: string[];
  badgeColor: string;
}

export interface LevelDef {
  id: number;
  title: string;
  subtitle: string;
  briefing: string;
  cols: number;
  rows: number;
  components: ComponentDef[];
  nets: NetDef[];
  keepouts: GridPos[];
  unlockConcept?: ConceptId;
  allowLayers: boolean;
  allowPowerWidth: boolean;
}

export interface Segment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  layer: Layer;
  netId: string;
  width: TraceWidth;
}

export interface Via {
  x: number;
  y: number;
  netId: string;
  width: TraceWidth;
}

export interface BoardState {
  segments: Segment[];
  vias: Via[];
}

export type DrcCategory = 'connectivity' | 'short' | 'thermal' | 'crosstalk';

export interface DrcIssue {
  category: DrcCategory;
  title: string;
  message: string;
  netId?: string;
  cells: GridPos[];
}

export interface DrcResult {
  passed: boolean;
  connectedNets: number;
  totalNets: number;
  issues: DrcIssue[];
  overheatedSegments: Segment[];
  crosstalkPairs: Array<{ a: GridPos; b: GridPos }>;
  unconnectedPads: GridPos[];
}

export interface SparkEffect {
  x: number;
  y: number;
  text: string;
  age: number;
  duration: number;
  seed: number;
}

export interface SaveData {
  schemaVersion: number;
  unlockedLevel: number;
  completedLevels: number[];
  seenConcepts: ConceptId[];
  score: number;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    levelIndex: number;
    levelTitle: string;
    activeLayer: Layer;
    activeWidth: TraceWidth;
    activeTool: ToolMode;
    connectedNets: number;
    totalNets: number;
    drcPassed: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectLevel(index: number): void;
  runDrc(): DrcResult;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
