export type StratumType =
  | 'topsoil'
  | 'clay'
  | 'loose_wet_sand'
  | 'dense_sand'
  | 'granite'
  | 'water_pocket'
  | 'river';

export type GameScreen = 'title' | 'playing' | 'gameover';
export type ContractPhase = 'investigate' | 'foundation' | 'tbm' | 'complete';

export type FoundationKind = 'shallow' | 'piles';

export interface StratumInfo {
  id: StratumType;
  name: string;
  color: string;
  colorNum: number;
  accentNum: number;
  bearingCapacity: 'Very Low' | 'Low' | 'Medium' | 'High' | 'Very High';
  permeability: 'Low' | 'Medium' | 'High' | 'Fluid';
  liquefactionRisk: 'None' | 'Low' | 'High';
  plainDesc: string;
  engineeringTip: string;
}

export interface ConceptEntry {
  id: string;
  tag: string;
  title: string;
  body: string;
  realWorld: string;
}

export interface StrataBand {
  type: StratumType;
  /** Depth in meters (0 = ground surface, 40 = bottom) at normalized x control points */
  topProfile: number[];
  bottomProfile: number[];
}

export interface WaterPocketDef {
  id: string;
  xNorm: number; // 0..1 across cross-section
  depthM: number; // meters below surface
  radiusXNorm: number;
  radiusM: number;
  pressureBar: number;
}

export interface FoundationSlotDef {
  id: string;
  label: string;
  xNorm: number;
  structure: 'bridge_pier' | 'subway_station';
}

export interface ContractDef {
  id: number;
  name: string;
  subtitle: string;
  budget: number;
  requiredBorings: number;
  hasFoundationPhase: boolean;
  hasTbmPhase: boolean;
  quakeMagnitude: number;
  riverRange?: [number, number]; // normalized x range [start, end]
  riverDepthM?: number;
  strata: StrataBand[];
  waterPockets: WaterPocketDef[];
  foundationSlots: FoundationSlotDef[];
  tbmStartDepthM?: number;
  tbmTargetDepthM?: number;
  tbmTargetXNorm?: number;
}

export interface FoundationPlacement {
  slotId: string;
  kind: FoundationKind;
  depthM: number;
  hasDrainage: boolean;
  tiltDeg: number;
  sinkM: number;
  passed: boolean | null;
}

export interface CoreBoring {
  id: string;
  xNorm: number;
  currentDepthM: number;
  maxDepthM: number;
  complete: boolean;
}

export interface WaterPocketRuntime extends WaterPocketDef {
  revealed: boolean;
  breached: boolean;
  drained: number; // 0..1
}

export interface TbmState {
  active: boolean;
  moving: boolean;
  xNorm: number;
  depthM: number;
  pitchDeg: number;
  chamberPressure: number; // bar (0.5..6.0)
  targetPressure: number;
  flooding: number; // 0..100
  blowoutActive: boolean;
  bulkheadSealed: boolean;
  pumpActive: boolean;
  sonarCooldown: number;
  sinkholeDamage: number; // 0..100
  reachedGoal: boolean;
}

export interface TooltipData {
  visible: boolean;
  screenX: number;
  screenY: number;
  stratum: StratumInfo;
  depthM: number;
}

export interface SaveData {
  schemaVersion: number;
  completedContracts: number[];
  highScore: number;
  seenConcepts: string[];
  muted: boolean;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  contractId: number;
  contractName: string;
  phase: ContractPhase;
  budget: number;
  integrity: number;
  boringsCompleted: number;
  boringsRequired: number;
  tbmProgress: number;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectContract(id: number): void;
  openGuide(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
