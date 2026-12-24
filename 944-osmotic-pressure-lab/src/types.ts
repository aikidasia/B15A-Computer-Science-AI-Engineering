export type ScreenState = 'title' | 'playing' | 'stage_complete' | 'gameover';

export type OperatingMode =
  | 'idle'
  | 'natural_osmosis'
  | 'sub_optimal'
  | 'optimal'
  | 'over_pressure'
  | 'backwash'
  | 'fouled';

export type EventType =
  | 'valve_drop'
  | 'salinity_spike'
  | 'fouling_surge'
  | 'erx_trip';

export interface ActiveEvent {
  type: EventType;
  title: string;
  shortHint: string;
  timeRemaining: number;
  duration: number;
  salinityDelta: number;
  resolved: boolean;
}

export interface StageConfig {
  id: number;
  code: string;
  name: string;
  subtitle: string;
  baseSalinity: number; // g/L
  targetYield: number; // m³ clean drinking water
  foulingRate: number; // base % per second at full flow
  eventIntervalSec: number;
  allowedEvents: EventType[];
  targetEnergyKwh: number; // benchmark kWh/m³ for Grade A
  introPopupId: string;
}

export interface TutorialStep {
  id: string;
  stepNumber: number;
  title: string;
  body: string;
  highlightTarget: 'membrane' | 'valve' | 'pump' | 'erx' | 'backwash' | 'none';
  actionHint: string;
  autoAdvanceText?: string;
}

export interface ExplanationPopup {
  id: string;
  badge: string;
  title: string;
  summary: string;
  scienceFact: string;
  tip: string;
}

export interface GlossaryEntry {
  term: string;
  plainDefinition: string;
  realWorldNote: string;
}

export interface Particle {
  x: number; // normalized schematic coordinates (0..1000)
  y: number; // normalized schematic coordinates (0..540)
  vx: number;
  vy: number;
  kind: 'water' | 'salt';
  region: 'intake' | 'feed_chamber' | 'permeate_chamber' | 'brine_loop' | 'clean_pipe';
  phase: number;
  radius: number;
}

export interface SimulationState {
  screen: ScreenState;
  stageIndex: number;
  paused: boolean;

  // Player controls
  feedValve: number; // 0..100 %
  pumpPressure: number; // 0..80 bar
  erxEnabled: boolean; // Energy Recovery Pressure Exchanger toggle
  backwashActive: boolean;
  backwashTimer: number; // seconds remaining

  // Process variables
  feedSalinity: number; // g/L
  osmoticThreshold: number; // bar (base osmotic pressure)
  effectiveThreshold: number; // bar (including fouling resistance)
  netDrivingPressure: number; // bar (pumpPressure - effectiveThreshold)
  membraneFouling: number; // 0..100 %
  pureWaterFlow: number; // m³/h instantaneous yield rate
  totalYield: number; // m³ produced this shift
  targetYield: number; // m³ needed to complete shift
  energyPerM3: number; // kWh/m³ instantaneous
  avgEnergyPerM3: number; // kWh/m³ shift average
  totalEnergyKwh: number; // kWh spent this shift
  operatingMode: OperatingMode;
  optimalStreakSec: number;
  optimalTimeSec: number;
  shiftTimeSec: number;

  // Score & progression
  score: number;
  eventsResolved: number;
  activeEvent: ActiveEvent | null;
  nextEventTimer: number;

  // Tutorial & popups
  tutorialActive: boolean;
  tutorialStepIndex: number;
  tutorialStepTimer: number;
  activePopup: ExplanationPopup | null;
  seenPopups: string[];
  glossaryOpen: boolean;

  // Visual feedback
  optimalFlashTimer: number;
  eventFlashTimer: number;
  statusBanner: string;
  statusBannerTone: 'neutral' | 'optimal' | 'warn' | 'alert';
  statusBannerTimer: number;

  // Saved lifetime records
  bestScore: number;
  unlockedStage: number; // 0-indexed max unlocked stage
  bestEnergyByStage: Record<number, number>;
}

export interface SaveData {
  schemaVersion: number;
  bestScore: number;
  unlockedStage: number;
  bestEnergyByStage: Record<number, number>;
  seenPopups: string[];
  tutorialCompleted: boolean;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    stage: number;
    player: {
      feedValve: number;
      pumpPressure: number;
      erxEnabled: boolean;
      backwashActive: boolean;
    };
    metrics: {
      feedSalinity: number;
      osmoticThreshold: number;
      effectiveThreshold: number;
      membraneFouling: number;
      pureWaterFlow: number;
      totalYield: number;
      targetYield: number;
      energyPerM3: number;
      operatingMode: OperatingMode;
    };
    tutorialActive: boolean;
    tutorialStep: number;
    activeEvent: string | null;
    activePopup: string | null;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setControls(partial: {
    feedValve?: number;
    pumpPressure?: number;
    erxEnabled?: boolean;
  }): void;
  triggerBackwash(): void;
  dismissPopup(): void;
  skipTutorial(): void;
  triggerEvent(type: EventType): void;
  startStage(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
