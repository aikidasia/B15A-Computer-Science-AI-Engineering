export type ScreenMode = 'title' | 'playing' | 'concept' | 'result' | 'gameover';

export type FlowState = 'laminar' | 'transitional' | 'turbulent' | 'stalled';

export type StageId = 'teardrop' | 'helmet' | 'wing' | 'sandbox';

export interface ControlPoint {
  id: string;
  label: string;
  /** Normalized profile coordinates: x in [-1.15, 1.15], y in [-0.75, 0.75] (negative y is UP in screen space) */
  x: number;
  y: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface ConceptCard {
  id: string;
  kicker: string;
  title: string;
  body: string;
  tip: string;
  realWorld: string;
  buttonLabel?: string;
}

export interface TutorialStep {
  tag: string;
  text: string;
}

export interface KeepOutZone {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  label: string;
}

export interface ChallengeConfig {
  id: StageId;
  index: number;
  kicker: string;
  title: string;
  shortName: string;
  objectiveSummary: string;
  timeLimitSec: number; // 0 for sandbox
  targetCd: number;
  targetLift?: number;
  targetLD?: number;
  requireNoStall?: boolean;
  allowAoA: boolean;
  initialAoA: number;
  airspeedMs: number;
  allowSpeedControl?: boolean;
  enableGusts: boolean;
  gustMaxDeg: number;
  gustIntervalSec: number;
  showGuideCurve?: boolean;
  guidePoints?: Point2D[];
  keepOutZone?: KeepOutZone;
  initialPoints: ControlPoint[];
  optimalPoints: Point2D[];
  optimalAoA: number;
  introConceptIds: string[];
  takeaway: string;
}

export interface AeroMetrics {
  cd: number;
  cl: number;
  liftToDrag: number;
  reynoldsNumber: number;
  effectiveAoA: number;
  stallAngle: number;
  isStalled: boolean;
  separationX: number; // 0..1 along chord from leading edge to trailing edge
  turbulenceLevel: number; // 0..1
  flowState: FlowState;
  thicknessRatio: number;
  camber: number;
  noseRoundness: number;
  tailTaper: number;
  meetsGoal: boolean;
}

export interface SaveData {
  schemaVersion: number;
  clearedStages: StageId[];
  bestCdByStage: Partial<Record<StageId, number>>;
  seenConcepts: string[];
  totalScore: number;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  stageId: StageId;
  score: number;
  lives: number;
  timeRemaining: number;
  aoaDeg: number;
  gustDeg: number;
  holdProgress: number;
  metrics: AeroMetrics;
  player: {
    x: number;
    y: number;
    controlPointsCount: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startStage(stageId: StageId): void;
  applyOptimalShape(): void;
  setAoA(deg: number): void;
  dismissModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
