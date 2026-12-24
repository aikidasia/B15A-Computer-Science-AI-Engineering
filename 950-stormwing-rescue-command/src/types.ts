export type GameScreen = 'title' | 'playing' | 'flying' | 'gameover';

export type StationId = 1 | 2 | 3 | 4;

export type PcbPowerMode = 'eco' | 'balanced' | 'overclock';

export interface HardwareParams {
  batteryMah: number; // 4000 - 12000 mAh (6S 22.2V LiPo)
  pcbPowerMode: PcbPowerMode; // eco (38W), balanced (55W), overclock (82W)
  payloadKg: number; // 0.8 - 2.2 kg medical supply kit
}

export interface HardwareMetrics {
  batteryWh: number;
  batteryWeightKg: number;
  totalWeightKg: number;
  maxTakeoffKg: number;
  pcbWatts: number;
  aiComputeReady: boolean;
  powerBudgetWh: number; // Verified output passed to Station 2
  maxWeightKg: number;   // Verified output passed to Station 2
  bottleneck: string | null;
  hint: string | null;
  passed: boolean;
}

export interface AeroParams {
  wingspanM: number; // 1.2 - 2.6 m
  airfoilAngleDeg: number; // 2 - 14 deg
  cruiseSpeedKts: number; // 24 - 52 kts
}

export interface AeroMetrics {
  liftToDrag: number;
  flightStability: number; // 0 - 100%
  rangeEfficiency: number; // 0 - 100%
  stallRisk: boolean;
  estimatedRangeKm: number;
  bottleneck: string | null;
  hint: string | null;
  passed: boolean;
}

export interface AiVisionParams {
  confidenceThreshold: number; // 0.35 - 0.95
  lowLightSamplePct: number; // 10 - 70%
  thermalFusion: boolean;
}

export interface AiVisionMetrics {
  daylightAccuracy: number; // 0 - 100%
  lowLightAccuracy: number; // 0 - 100%
  falseAlarmRate: number; // 0 - 100%
  detectionAccuracy: number; // 0 - 100% overall verified output
  biasGap: number; // daylight - lowLight
  bottleneck: string | null;
  hint: string | null;
  passed: boolean;
}

export interface MeshNode {
  id: string;
  label: string;
  kind: 'base' | 'relay' | 'community';
  x: number; // normalized 0..1 on tactical map
  y: number; // normalized 0..1 on tactical map
  lowLight?: boolean;
  population?: number;
}

export interface MeshLink {
  a: string;
  b: string;
}

export interface MeshMetrics {
  connectedCommunities: number;
  totalCommunities: number;
  survivesNorthDropout: boolean;
  survivesSouthDropout: boolean;
  redundantPaths: boolean;
  linkCount: number;
  maxLinks: number;
  networkResilience: number; // 0 - 100%
  bottleneck: string | null;
  hint: string | null;
  passed: boolean;
}

export interface DroneEntity {
  id: string;
  name: string;
  targetCommunityId: string;
  x: number;
  y: number;
  angle: number;
  phase: 'outbound' | 'scanning' | 'delivering' | 'returning' | 'complete';
  progress: number;
  scanTimer: number;
  detected: boolean;
  delivered: boolean;
  gustOffset: number;
}

export interface PacketPulse {
  fromId: string;
  toId: string;
  t: number; // 0..1
  color: string;
}

export interface MissionSaveRecord {
  schemaVersion: number;
  bestScore: number;
  bestBatteryRemaining: number;
  missionsCompleted: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  activeStation: StationId;
  verifiedStations: Record<StationId, boolean>;
  batteryReservePct: number;
  batteryRemainingPct: number;
  communitiesAided: number;
  tutorialStep: number;
  player: {
    role: string;
    station: StationId;
    verifiedCount: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  verifyCurrentStation(): boolean;
  launchFleet(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
