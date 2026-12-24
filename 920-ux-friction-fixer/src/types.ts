export type ToolId =
  | 'move'
  | 'resize'
  | 'contrast'
  | 'declutter'
  | 'feedback'
  | 'affordance'
  | 'tab';

export type WidgetType =
  | 'header'
  | 'summary'
  | 'input'
  | 'primary_btn'
  | 'secondary_btn'
  | 'clutter'
  | 'door_panel'
  | 'route_card';

export type WidgetRole = 'primary' | 'secondary' | 'field' | 'distraction' | 'info' | 'door';

export interface Widget {
  id: string;
  type: WidgetType;
  role: WidgetRole;
  label: string;
  sublabel?: string;
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
  minColSpan?: number;
  maxColSpan?: number;
  maxRowSpan?: number;
  movable: boolean;
  resizable: boolean;
  contrastMode: 'low' | 'confusing_rg' | 'high';
  feedbackEnabled: boolean;
  affordanceFixed: boolean;
  tabOrder: number | null;
  expectedTabOrder?: number;
  removed: boolean;
  errorText?: string;
  // Transient animation states
  errorPulseTimer?: number;
  rippleTimer?: number;
  focusGlowTimer?: number;
  successFlashTimer?: number;
}

export interface ConceptDef {
  id: string;
  title: string;
  tagline: string;
  plainDefinition: string;
  realWorldExample: string;
  studioTip: string;
}

export interface TutorialStep {
  id: string;
  tag: string;
  message: string;
  touchMessage?: string;
  highlightTool?: ToolId | 'run_test';
  highlightWidgetId?: string;
  conceptPopup?: string;
}

export interface LevelDef {
  id: number;
  title: string;
  deviceTitle: string;
  scenario: string;
  taskDescription: string;
  baselineTime: number;
  targetReductionPct: number; // 70
  gridCols: number;
  gridRows: number;
  tools: ToolId[];
  supportsColorblindLens?: boolean;
  introConcept: string;
  extraConcepts: string[];
  widgets: Widget[];
  tutorialSteps?: TutorialStep[];
  idealPrimaryMinRow: number;
  idealPrimaryMaxRow: number;
  idealPrimaryMinArea: number;
  winTakeaway: string;
}

export interface SimEvent {
  time: number;
  x: number; // grid col float
  y: number; // grid row float
  action: 'move' | 'hesitate' | 'misclick' | 'distract' | 'error_stall' | 'inline_error' | 'tab_jump' | 'click_success';
  widgetId?: string;
  thought?: string;
  heatIntensity: number; // 0..1
}

export interface SimPlan {
  totalTime: number;
  reductionPct: number;
  passed: boolean;
  events: SimEvent[];
  diagnostics: string[];
  scoreBreakdown: {
    clutter: number;
    fitts: number;
    contrast: number;
    hierarchy: number;
    feedback: number;
    affordance: number;
    tabNav: number;
  };
}

export interface HeatmapPoint {
  x: number; // grid col
  y: number; // grid row
  radius: number; // grid units
  intensity: number; // 0..1
  age: number;
}

export interface RippleEffect {
  x: number; // grid col
  y: number; // grid row
  progress: number; // 0..1
  color: string;
}

export interface Particle {
  x: number; // canvas px
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface SaveData {
  schemaVersion: number;
  highestLevelUnlocked: number;
  completedLevels: number[];
  bestReductions: Record<number, number>;
  seenConcepts: string[];
  totalScore: number;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    lives: number;
    level: number;
    baselineTime: number;
    currentTime: number;
    reductionPct: number;
    simRunning: boolean;
    activeTool: ToolId;
    tutorialStep: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  runTest(): void;
  selectTool(tool: ToolId): void;
  loadLevel(levelId: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
