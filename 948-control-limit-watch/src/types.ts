export type GameScreen = 'title' | 'playing' | 'calibrating' | 'concept' | 'summary';

export type AnomalyType = 'none' | 'drift_up' | 'drift_down' | 'variance' | 'step_shift';

export type RootCauseId = 'bearing' | 'fixture' | 'thermal';

export interface DataPoint {
  index: number;
  sigma: number;        // Normalized sigma value: 0 = target, +-3 = UCL/LCL
  actualValue: number;  // Engineering measurement in mm
  breach: boolean;
  warning: boolean;
  anomaly: AnomalyType;
}

export interface ConveyorPart {
  x: number;            // 0..1 along conveyor
  status: 'pending' | 'good' | 'warn' | 'scrap';
  scrapDrop: number;    // 0..1 downward offset when rejected
}

export interface ProductionLineConfig {
  id: number;
  code: string;         // "LINE A"
  name: string;         // "GEAR MILL"
  metricLabel: string;  // "Diameter Tolerance"
  targetMm: number;     // 50.00
  sigmaMm: number;      // 0.05 (so +-3 sigma = +-0.15 mm)
  partShape: 'gear' | 'shaft';
}

export interface ProductionLineState {
  config: ProductionLineConfig;
  points: DataPoint[];
  parts: ConveyorPart[];
  sampleTimer: number;
  sampleCounter: number;
  beltOffset: number;
  // Anomaly state
  anomaly: AnomalyType;
  anomalyAge: number;         // Samples since anomaly began
  anomalyMeanOffset: number;  // Current shift in sigma units
  anomalyStdMult: number;     // 1.0 normal, up to 2.25 for widening variance
  cooldownSamples: number;    // Calm samples before next anomaly can trigger
  consecutiveBreaches: number;
  totalBreaches: number;
  status: 'nominal' | 'warning' | 'breach';
  justCalibratedFlash: number;
}

export interface ShiftConfig {
  index: number;
  badge: string;
  name: string;
  durationSec: number;
  sampleIntervalSec: number;
  lineCount: 1 | 2;
  allowedAnomalies: AnomalyType[];
  enableRootCause: boolean;
  valvesPerCalibration: number;
  valveSpeedBase: number;
  introConceptId?: string;
  takeaway: string;
}

export interface CalibrationState {
  active: boolean;
  lineIndex: number;
  isEmergency: boolean;
  anomalyType: AnomalyType;
  expectedRootCause: RootCauseId;
  rootCausePending: boolean;
  rootCauseBonus: boolean;
  totalValves: number;
  lockedValves: number;
  needleAngle: number;      // radians 0..2PI
  needleSpeed: number;      // rad/sec (signed for direction)
  targetCenter: number;     // radians
  targetHalfWidth: number;  // radians
  timeRemaining: number;
  maxTime: number;
  misses: number;
  maxMisses: number;
  shakeTimer: number;
  lockFlashTimer: number;
  feedbackText: string;
  feedbackTone: 'neutral' | 'good' | 'bad';
}

export interface ConceptEntry {
  id: string;
  badge: string;
  title: string;
  paragraphs: string[];
  tip: string;
}

export interface TutorialStep {
  id: string;
  pill: string;
  title: string;
  body: string;
  actionHint: string;
  waitForAction: 'next' | 'calibrate' | 'none';
}

export interface SaveData {
  schemaVersion: number;
  bestEfficiency: number;
  shiftsCleared: number;
  tutorialCompleted: boolean;
  seenConcepts: string[];
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  shiftIndex: number;
  shiftTimeRemaining: number;
  efficiency: number;
  batchesSaved: number;
  scrapRejected: number;
  falseAlarms: number;
  preventiveCatches: number;
  tutorialActive: boolean;
  tutorialStepIndex: number;
  player: {
    activeLines: number;
    calibrating: boolean;
    lineStatuses: string[];
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(shiftIndex?: number, skipTutorial?: boolean): void;
  triggerCalibrate(lineIndex?: number): void;
  attemptValveLock(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
