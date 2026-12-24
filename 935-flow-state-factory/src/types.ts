export type StationKey = 'cutting' | 'drilling' | 'assembly' | 'qc' | 'packaging';

export type FlowMode = 'push' | 'pull';

export type ConceptId =
  | 'bottleneck'
  | 'wip'
  | 'non_bottleneck_trap'
  | 'kanban_pull'
  | 'takt_time'
  | 'lead_time_defects';

export interface ConceptDefinition {
  id: ConceptId;
  term: string;
  eyebrow: string;
  plainDefinition: string;
  realWorldExample: string;
}

export interface StationConfig {
  id: StationKey;
  name: string;
  spriteKey: string;
  accentColor: number;
  initialTasks: number;
  baseTaskTime: number; // seconds per task unit
  initialMode: FlowMode;
  kanbanLimit: number;
  initialSpeedBoost: number; // 0 = normal, 1 = +30%, 2 = +60%
  baseDefectRate: number; // 0..1 base chance
}

export interface StationState {
  id: StationKey;
  name: string;
  spriteKey: string;
  accentColor: number;
  tasks: number; // integer 1..9
  baseTaskTime: number;
  speedBoost: number; // 0..2
  qualityTuned: boolean;
  mode: FlowMode;
  kanbanLimit: number;
  buffer: number; // parts waiting at this station's input
  processing: boolean;
  progress: number; // 0..1
  blockedByKanban: boolean; // true when downstream Kanban limit stops this station
  jammed: boolean;
  jamTimer: number;
  baseDefectRate: number;
  defectsProduced: number;
  partsCompleted: number;
  cycleTime: number; // computed effective cycle time in seconds
}

export interface TransitPart {
  id: number;
  fromIndex: number; // -1 for raw intake
  toIndex: number; // stations.length for shipping dock
  t: number; // 0..1 along conveyor segment
  stage: 0 | 1 | 2; // 0=raw, 1=assembled, 2=boxed
  defective: boolean;
}

export interface ShiftConfig {
  index: number;
  code: string;
  name: string;
  subtitle: string;
  taktTimeTarget: number; // max cycle time allowed for Flow State (sec)
  maxWipTarget: number; // max total WIP allowed for Flow State
  maxDefectPctTarget: number; // max defect % allowed for Flow State
  flowHoldSeconds: number; // seconds of Flow State to complete shift
  kanbanUnlocked: boolean;
  qualityTuneUnlocked: boolean;
  guidedTutorial: boolean;
  stations: StationConfig[];
  introConcept?: ConceptId;
}

export interface SimMetrics {
  throughputPerMin: number;
  totalWip: number;
  leadTimeSec: number;
  defectRatePct: number;
  dailyProfit: number;
  bottleneckIndex: number; // -1 if balanced
  maxCycleTime: number;
  minCycleTime: number;
  inFlowState: boolean;
  flowProgress: number; // 0..1 toward completing shift
  partsShipped: number;
  defectsTotal: number;
}

export interface SaveData {
  schemaVersion: number;
  highestShiftUnlocked: number;
  bestProfitByShift: Record<number, number>;
  seenConcepts: ConceptId[];
  muted: boolean;
}

export type ScreenMode = 'title' | 'playing' | 'shift_complete' | 'gameover';

export interface GameHandle {
  state: {
    screen: string;
    score: number;
    lives: number;
    player: { selectedStation: number };
    shiftIndex: number;
    throughput: number;
    wip: number;
    leadTime: number;
    defectRate: number;
    dailyProfit: number;
    flowState: boolean;
    bottleneckId: string | null;
    tutorialStep: number;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
