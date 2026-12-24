export type MotorDir = 1 | -1; // +1 = CW, -1 = CCW

export type GearId = 'pid_stabilizer' | 'eco_props' | 'wind_comp';

export interface GearDef {
  id: GearId;
  name: string;
  starsRequired: number;
  tagline: string;
  description: string;
  realWorldNote: string;
}

export interface LessonDef {
  id: string;
  kicker: string;
  title: string;
  summary: string;
  whyItWorks: string;
  realWorld: string;
  ctaLabel: string;
}

export interface ObstacleRect {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

export interface WindZone {
  x: number;
  y: number;
  w: number;
  h: number;
  forceX: number; // px/s^2 wind push horizontally
  forceY: number; // px/s^2 wind push vertically
  label: string;
}

export interface PadDef {
  x: number;
  y: number;
  width: number;
  label: string;
}

export interface CargoDef {
  x: number;
  y: number;
}

export interface MissionDef {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  worldWidth: number;
  worldHeight: number;
  startX: number;
  startY: number;
  initialMotorDirs: [MotorDir, MotorDir, MotorDir, MotorDir];
  startPad: PadDef;
  deliveryPad: PadDef;
  cargo?: CargoDef;
  obstacles: ObstacleRect[];
  windZones: WindZone[];
  introLessonId: string;
  batteryDrainScale: number;
  star2Battery: number;
  star3Battery: number;
  parTimeSec: number;
  isTutorial?: boolean;
}

export interface FlightInput {
  throttleUp: boolean;
  throttleDown: boolean;
  pitchLeft: boolean;
  pitchRight: boolean;
  hoverAssist: boolean;
  rewind: boolean;
  analogThrottle?: number; // -1..+1 optional gamepad
  analogPitch?: number;    // -1..+1 optional gamepad
}

export interface DroneState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  pitch: number;         // radians (-0.75..+0.75)
  pitchRate: number;     // rad/s
  yawAngle: number;      // radians (visual 2.5D spin from unbalanced torque)
  yawRate: number;       // rad/s
  netTorque: number;     // -1..+1 normalized N*m
  torqueBalanced: boolean;
  motorDirs: [MotorDir, MotorDir, MotorDir, MotorDir];
  motorThrottles: [number, number, number, number]; // 0..1
  collective: number;    // 0..1 base throttle
  battery: number;       // 0..100
  powerDrawKw: number;   // live power draw telemetry
  windX: number;         // current wind force felt
  windY: number;
  hasCargo: boolean;
  cargoDelivered: boolean;
  cargoX: number;
  cargoY: number;
  landedTimer: number;
  crashed: boolean;
  crashReason: string;
  crashCount: number;
  elapsedSec: number;
  altitudeM: number;
  speedMs: number;
  rewinding: boolean;
  rewindAvailableSec: number;
}

export interface HistoryFrame {
  x: number;
  y: number;
  vx: number;
  vy: number;
  pitch: number;
  pitchRate: number;
  yawAngle: number;
  yawRate: number;
  collective: number;
  battery: number;
  hasCargo: boolean;
  cargoX: number;
  cargoY: number;
  elapsedSec: number;
  motorThrottles: [number, number, number, number];
}

export interface MissionResult {
  missionId: number;
  stars: number;
  batteryLeft: number;
  elapsedSec: number;
  crashCount: number;
  newlyUnlockedGear: GearDef[];
}

export interface SaveData {
  schemaVersion: number;
  missionStars: Record<number, number>;
  equippedGear: GearId[];
  seenLessons: string[];
  muted: boolean;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover' | 'complete';
    score: number;
    lives: number;
    missionId: number;
    battery: number;
    torqueBalanced: boolean;
    netTorque: number;
    hasCargo: boolean;
    player: { x: number; y: number; vx: number; vy: number; pitch: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMission(missionId: number): void;
  toggleMotor(index: number): void;
  rewindStep(seconds?: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
