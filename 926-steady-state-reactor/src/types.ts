export type ScreenMode = 'title' | 'playing' | 'gameover';

export type ConceptId =
  | 'scale_up'
  | 'mass_balance'
  | 'residence_time'
  | 'catalyst'
  | 'exothermic_runaway'
  | 'coolant_clog'
  | 'purity_surge';

export interface ConceptEntry {
  id: ConceptId;
  tag: string;
  title: string;
  body: string;
  realWorld: string;
  shortDef: string;
}

export interface ControlSettings {
  inflow: number;        // 60 - 500 L/min
  outflow: number;       // 60 - 500 L/min
  catalystTemp: number;  // 90 - 240 °C setpoint
  coolantFlow: number;   // 0 - 100 %
  ventOpen: boolean;     // Manual pressure release valve lever
  flushingPump: boolean; // Active pump backflush
}

export interface ReactorState {
  screen: ScreenMode;
  paused: boolean;
  tutorialActive: boolean;
  tutorialStep: number;
  // Core process variables
  volume: number;             // 0 - 10000 L
  coreTemp: number;           // °C (safe < 210, danger 210-250, runaway >= 285)
  pressure: number;           // bar (safe < 7.5, danger 7.5-10, burst >= 12.0)
  purity: number;             // 0 - 100 % (target >= 98.0%)
  residenceTime: number;      // minutes (volume / outflow)
  massBalanceDelta: number;   // inflow - outflow (L/min)
  heatGenerated: number;      // kW
  coolingRemoved: number;     // kW
  integrity: number;          // 0 - 100 %
  // Dynamic events
  clogActive: boolean;
  clogSeverity: number;       // 0 - 1 (reduces coolant flow)
  clogFlushProgress: number;  // 0 - 1
  nextClogTimer: number;      // seconds until next clog
  wasOverheating: boolean;    // tracks if player entered danger to award stabilization bonus
  surgeTimer: number;         // seconds remaining of high-grade yield surge
  // Progression & score
  score: number;
  highScore: number;
  yieldKg: number;
  steadyStateSeconds: number;
  totalSeconds: number;
  clogsStabilized: number;
  shiftStage: 1 | 2 | 3;
  // Debrief
  shutdownCause: string;
  shutdownTip: string;
  // Controls snapshot
  controls: ControlSettings;
}

export interface TutorialStepDef {
  id: string;
  title: string;
  body: string;
  goalText: string;
  highlightControl?: 'inflow' | 'outflow' | 'catalyst' | 'coolant' | 'vent' | 'flush';
  checkComplete: (state: ReactorState) => boolean;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestYieldKg: number;
  seenConcepts: ConceptId[];
  completedTutorial: boolean;
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    score: number;
    lives: number;
    player: {
      purity: number;
      coreTemp: number;
      pressure: number;
      volume: number;
      clogActive: boolean;
      surgeTimer: number;
      tutorialActive: boolean;
      tutorialStep: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(withTutorial?: boolean): void;
  triggerClog(): void;
  setControls(partial: Partial<ControlSettings>): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
