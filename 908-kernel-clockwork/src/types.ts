export type ScreenMode = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type ProcessKind = 'music' | 'video' | 'download' | 'render';

export type PriorityLevel = 'HIGH' | 'MED' | 'LOW';

export type ConceptId = 'time_slicing' | 'priority' | 'virtual_memory' | 'deadlock';

export interface ProcessTemplate {
  kind: ProcessKind;
  name: string;
  shortName: string;
  iconFrame: number;
  color: number;
  hex: string;
  drainRate: number;        // Buffer drain per second when NOT running
  fillRate: number;         // Buffer recovery per second when running
  progressRate: number;     // Progress % per second when running
  ramPagesNeeded: number;   // Typical RAM blocks allocated
  okStatus: string;
  warnStatus: string;
  starvedStatus: string;
  realWorldHint: string;
}

export interface ProcessLaneState {
  id: number;
  kind: ProcessKind;
  name: string;
  shortName: string;
  iconFrame: number;
  color: number;
  hex: string;
  buffer: number;           // 0..100
  progress: number;         // 0..100
  priority: PriorityLevel;
  tasksCompleted: number;
  isStarved: boolean;
  isDeadlocked: boolean;
  heldResource: string | null;
  wantedResource: string | null;
  // Rolling history of recent time slices (1 = had CPU, 0 = waiting, 2 = deadlocked)
  timeline: number[];
  ramAllocTimer: number;
  lastActiveAge: number;
}

export interface MemoryPage {
  id: number;
  slotIndex: number;
  ownerLaneId: number;
  ownerColor: number;
  ownerLabel: string;
  state: 'active' | 'idle';
  idleAge: number;
}

export interface DeadlockState {
  laneA: number;
  laneB: number;
  resourceA: string;
  resourceB: string;
  timer: number;
  maxTimer: number;
}

export interface ConceptTooltip {
  id: ConceptId | 'tour';
  title: string;
  body: string;
  target: 'cpu' | 'lane0' | 'lane1' | 'ram' | 'deadlock';
  actionHint?: string;
  stepIndex?: number;
  totalSteps?: number;
}

export interface ShiftConfig {
  id: number;
  code: string;
  title: string;
  tag: string;
  description: string;
  durationSec: number;      // 0 = endless
  lanes: ProcessKind[];
  enableRam: boolean;
  ramSlotCount: number;
  ramAllocInterval: number;
  enableDeadlocks: boolean;
  deadlockInterval: number;
  deadlockDuration: number;
  drainMultiplier: number;
  hasGuidedTour: boolean;
  realWorldFact: string;
}

export interface SimEvent {
  type:
    | 'context_switch'
    | 'task_complete'
    | 'page_allocated'
    | 'page_swapped'
    | 'ram_overflow'
    | 'deadlock_start'
    | 'deadlock_broken'
    | 'starve_tick'
    | 'tooltip'
    | 'victory'
    | 'panic';
  laneId?: number;
  slotIndex?: number;
  color?: number;
  label?: string;
  reason?: string;
  tooltip?: ConceptTooltip;
}

export interface SaveProgress {
  unlockedShift: number;
  bestScore: number;
  completedShifts: number[];
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    shiftId: number;
    score: number;
    stability: number;
    lives: number;
    cpuUtilization: number;
    ramUsed: number;
    ramTotal: number;
    activeLane: number;
    deadlockActive: boolean;
    timeRemaining: number;
    tasksCompleted: number;
    tooltipActive: boolean;
    player: { activeLane: number; switches: number; swaps: number; deadlocksBroken: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(shiftId?: number): void;
  dismissTooltip(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
