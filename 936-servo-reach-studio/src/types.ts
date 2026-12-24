export interface Vec2 {
  x: number;
  y: number;
}

export interface ArmConfig {
  l1: number;
  l2: number;
  l3: number;
}

export interface JointAngles {
  /** Base servo angle in radians (relative to +X axis) */
  t1: number;
  /** Elbow servo angle in radians (relative to Link 1) */
  t2: number;
  /** Wrist servo angle in radians (relative to Link 2) */
  t3: number;
}

export interface ArmPose {
  /** [base (0,0), joint1, joint2, endEffector] */
  joints: [Vec2, Vec2, Vec2, Vec2];
  /** World-space angle of each link */
  worldAngles: [number, number, number];
  endEffector: Vec2;
}

export interface WorkspaceEnvelope {
  rMax: number;
  rMin: number;
}

export interface SingularityInfo {
  /** 0 = well-conditioned, 1 = full singularity */
  severity: number;
  isWarning: boolean;
  isCritical: boolean;
  reason: string | null;
  /** Indices of joints involved in singularity (1 = elbow, 2 = wrist, 3 = tip) */
  hotJoints: number[];
}

export interface ObstacleRect {
  kind: 'rect';
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

export interface ObstacleCircle {
  kind: 'circle';
  id: string;
  x: number;
  y: number;
  r: number;
  label?: string;
}

export type Obstacle = ObstacleRect | ObstacleCircle;

export interface LaserBarrier {
  id: string;
  /** Emitter origin in world coordinates */
  origin: Vec2;
  /** Beam length in world units */
  length: number;
  /** Center sweep angle in radians */
  baseAngle: number;
  /** Half sweep amplitude in radians */
  sweepAmp: number;
  /** Oscillation speed in rad/s */
  speed: number;
  /** Initial phase offset in radians */
  phase: number;
  /** Optional duty cycle: if > 0, laser cycles on/off with period dutyPeriod */
  dutyPeriod?: number;
  dutyOnRatio?: number;
}

export interface Waypoint {
  id: string;
  x: number;
  y: number;
  radius: number;
  label: string;
}

export type ControlMode = 'fk' | 'ik';

export interface LevelDef {
  id: number;
  title: string;
  subtitle: string;
  realWorldContext: string;
  arm: ArmConfig;
  initialAnglesDeg: [number, number, number];
  allowIK: boolean;
  defaultMode: ControlMode;
  defaultShowEnvelope: boolean;
  waypoints: Waypoint[];
  obstacles: Obstacle[];
  lasers: LaserBarrier[];
  /** Concept IDs to auto-introduce when starting this level */
  introConcepts: string[];
  /** Star thresholds */
  parTimeSec: number;
  minBatteryForStar: number;
  maxCollisionsForStar: number;
  hasTutorial?: boolean;
}

export interface ConceptCard {
  id: string;
  title: string;
  badge: string;
  summary: string;
  plainLanguage: string;
  formulaHint: string;
  realWorld: string;
  tryTip: string;
}

export interface LevelResult {
  levelId: number;
  stars: number;
  timeSec: number;
  batteryPct: number;
  collisions: number;
  singularitySec: number;
  score: number;
}

export interface SaveData {
  schemaVersion: number;
  unlockedLevel: number;
  starsByLevel: Record<number, number>;
  bestScoreByLevel: Record<number, number>;
  seenConcepts: string[];
  showEnvelope: boolean;
  muted: boolean;
}

export type GameScreen = 'title' | 'playing' | 'level_complete' | 'gameover';

export interface GameStateSnapshot {
  screen: GameScreen;
  levelId: number;
  levelTitle: string;
  mode: ControlMode;
  elbowUp: boolean;
  score: number;
  lives: number;
  battery: number;
  timeSec: number;
  waypointsCleared: number;
  waypointsTotal: number;
  collisions: number;
  singularitySeverity: number;
  showEnvelope: boolean;
  tutorialStep: number;
  activeConceptId: string | null;
  player: {
    x: number;
    y: number;
    t1Deg: number;
    t2Deg: number;
    t3Deg: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLevel(levelId: number): void;
  setAnglesDeg(t1: number, t2: number, t3: number): void;
  setMode(mode: ControlMode): void;
  setIKTarget(x: number, y: number): void;
  dismissConcept(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
