export type EraId = 'relay' | 'tube' | 'transistor';

export type ComponentKind =
  | 'input'
  | 'vcc'
  | 'output'
  | 'relay'
  | 'relay_nc'
  | 'tube'
  | 'tube_nc'
  | 'transistor'
  | 'transistor_nc'
  | 'logic_and'
  | 'logic_or'
  | 'logic_mux'
  | 'logic_dff'
  | 'radiator'
  | 'noise_filter';

export type PinDirection = 'in' | 'out';

export interface PinSpec {
  id: string;
  label: string;
  dir: PinDirection;
  /** Normalized offset relative to component bounding box (0..1) */
  rx: number;
  ry: number;
  tooltip: string;
}

export interface ComponentSpec {
  kind: ComponentKind;
  name: string;
  shortName: string;
  era: EraId | 'all';
  width: number; // in grid tiles
  height: number; // in grid tiles
  powerW: number;
  heatC: number;
  coolingC?: number; // negative heat effect in radius
  coolingRadius?: number;
  speedHz: number;
  spriteKey: string;
  accentColor: number;
  accentHex: string;
  summary: string;
  vocabKey: string;
  pins: PinSpec[];
}

export interface PlacedComponent {
  id: string;
  kind: ComponentKind;
  gx: number; // top-left grid x
  gy: number; // top-left grid y
  locked?: boolean;
  label?: string; // e.g., "IN A", "VCC", "OUT Y"
  noisy?: boolean; // for noisy input sources
  /** Runtime evaluated state */
  inputValues?: Record<string, boolean>;
  outputValues?: Record<string, boolean>;
  outputNoisy?: Record<string, boolean>;
  active?: boolean;
  localHeatC?: number;
  overheated?: boolean;
  /** For D Flip-Flop stored latch bit */
  latchState?: boolean;
  lastClk?: boolean;
}

export interface Wire {
  id: string;
  fromCompId: string;
  fromPinId: string;
  toCompId: string;
  toPinId: string;
  /** Runtime evaluated signal */
  energized?: boolean;
  noisy?: boolean;
}

export interface TruthRow {
  inputs: Record<string, boolean>;
  expected: Record<string, boolean>;
  /** Optional clock pulse indicator for sequential flip-flop levels */
  note?: string;
}

export interface FixedTerminalSpec {
  id: string;
  kind: 'input' | 'vcc' | 'output';
  label: string;
  gx: number;
  gy: number;
  noisy?: boolean;
}

export interface TutorialStep {
  id: string;
  title: string;
  instruction: string;
  highlightTool?: ComponentKind | 'wire' | 'run';
  highlightTile?: { gx: number; gy: number; w?: number; h?: number };
  highlightWire?: { fromId: string; fromPin: string; toId: string; toPin: string };
}

export interface LevelSpec {
  id: number;
  title: string;
  era: EraId;
  yearLabel: string;
  subtitle: string;
  objective: string;
  realWorldNote: string;
  gridCols: number;
  gridRows: number;
  maxArea: number;
  maxPowerW: number;
  maxHeatC: number;
  allowOverclock?: boolean;
  requireOverclock?: boolean;
  allowedComponents: ComponentKind[];
  fixedTerminals: FixedTerminalSpec[];
  truthTable: TruthRow[];
  conceptIds: string[]; // Concept popups to trigger on first entry
  tutorialSteps?: TutorialStep[];
  parArea: number;
}

export interface ConceptPopup {
  id: string;
  era: EraId | 'all';
  badge: string;
  title: string;
  body: string;
  realWorld: string;
  keyTerms: string[];
}

export interface VocabEntry {
  key: string;
  term: string;
  era: string;
  simpleDef: string;
  example: string;
}

export interface SimulationMetrics {
  areaUsed: number;
  powerW: number;
  peakHeatC: number;
  totalHeatC: number;
  speedHz: number;
  speedFormatted: string;
  areaOk: boolean;
  powerOk: boolean;
  heatOk: boolean;
  hasNoiseGlitch: boolean;
  overclocked: boolean;
  passedRows: number;
  totalRows: number;
  allPassed: boolean;
  stars: number;
  failReason: string | null;
}

export interface SaveData {
  schemaVersion: number;
  unlockedLevel: number;
  levelStars: Record<number, number>;
  levelBestScore: Record<number, number>;
  seenConcepts: string[];
  tutorialCompleted: boolean;
  totalScore: number;
}

export type ToolMode = 'wire' | 'erase' | ComponentKind;

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    lives: number;
    levelId: number;
    era: EraId;
    simRunning: boolean;
    overclocked: boolean;
    placedCount: number;
    wireCount: number;
    metrics: SimulationMetrics;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  loadLevel(levelId: number): void;
  runTest(): void;
  stepTest(): void;
  resetBoard(): void;
  dismissModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
