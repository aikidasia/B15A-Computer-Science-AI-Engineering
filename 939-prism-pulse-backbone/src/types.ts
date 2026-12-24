export interface Vec2 {
  x: number;
  y: number;
}

export type ConceptId = 'tir' | 'critical_angle' | 'bend_loss' | 'wdm' | 'repeater';

export interface ConceptEntry {
  id: ConceptId;
  shortLabel: string;
  title: string;
  lead: string;
  howItWorks: string;
  formula: string;
  realWorld: string;
}

export interface FiberControlPoint {
  id: string;
  /** Normalized world coordinates [0..1] for responsive scaling */
  nx: number;
  ny: number;
  draggable: boolean;
  label?: string;
}

export interface CityNode {
  id: string;
  name: string;
  region: string;
  nx: number;
  ny: number;
  litAmount: number; // 0..1 glow when data arrives
  receivedTbps: number;
  pulseFlash: number;
  channelColor: string;
}

export interface PrismState {
  nx: number;
  ny: number;
  targetNx: number;
  targetNy: number;
  aligned: boolean;
  couplingEfficiency: number; // 0..1
}

export interface RepeaterState {
  nx: number;
  ny: number;
  active: boolean;
  boostAmount: number; // 0..1
  pulseGlow: number;
}

export interface BendLeakPoint {
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  severity: number; // 0..1
  curveRadiusPx: number;
}

export interface SplineSample {
  x: number;
  y: number;
  tx: number; // unit tangent x
  ty: number; // unit tangent y
  nx: number; // unit normal x
  ny: number; // unit normal y
  curvature: number;
  t: number; // 0..1 parameter
}

export interface DataPulse {
  id: number;
  t: number; // 0..1 progress along main fiber
  speed: number;
  channels: number;
  strength: number; // 0..1 remaining signal
  colors: string[];
  boosted: boolean;
  completed: boolean;
  failedAtT: number | null;
}

export interface LeakParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

export interface CityFirework {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingCallout {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface PhysicsSnapshot {
  nCore: number;
  nCladding: number;
  criticalAngleDeg: number | null;
  incidenceAngleDeg: number;
  tirActive: boolean;
  numericalAperture: number;
  bendLossRatio: number; // 0..1
  maxCurvature: number;
  prismEfficiency: number; // 0..1
  repeaterBoosted: boolean;
  signalStrength: number; // 0..1
  throughputTbps: number;
  leakPoints: BendLeakPoint[];
  spline: SplineSample[];
}

export interface MissionConfig {
  id: number;
  name: string;
  objective: string;
  targetTbps: number;
  initialNCore: number;
  initialNCladding: number;
  initialChannels: number;
  controlPoints: FiberControlPoint[];
  prismStart: Vec2;
  prismTarget: Vec2;
  repeaterPos: Vec2;
  introConcept: ConceptId;
  requirePrism: boolean;
  requireRepeater: boolean;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  missionIndex: number;
  throughputTbps: number;
  signalPercent: number;
  tirActive: boolean;
  bendLossPercent: number;
  prismAligned: boolean;
  repeaterBoosted: boolean;
  citiesLit: number;
  burstsDelivered: number;
  tutorialStep: number;
  player: {
    nCore: number;
    nCladding: number;
    channels: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  sendBurst(): void;
  setOptics(nCore: number, nCladding: number): void;
  setMission(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
