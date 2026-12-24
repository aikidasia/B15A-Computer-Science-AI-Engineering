export type NodeKind =
  | 'plant_dc'
  | 'plant_ac'
  | 'transformer'
  | 'pylon'
  | 'home'
  | 'business'
  | 'industrial';

export type PowerType = 'NONE' | 'DC' | 'AC';
export type PhaseId = 'A' | 'B' | 'C';

export interface GridNodeConfig {
  id: string;
  kind: NodeKind;
  label: string;
  /** Normalized board coordinates in [0..1] for responsive layout */
  nx: number;
  ny: number;
  /** Source output voltage in Volts (for plants) */
  sourceVoltage?: number;
  /** Initial transformer coil ratio (secondary / primary) */
  primaryTurns?: number;
  secondaryTurns?: number;
  /** Rated thermal power capacity in kW for transformers */
  ratedKw?: number;
  /** Base load demand in kW (for home/business/industrial) */
  demandKw?: number;
  /** Safe voltage range at load (e.g. 100-140V for homes, 200-260V for business) */
  safeMinV?: number;
  safeMaxV?: number;
  /** Default assigned phase in 3-phase levels */
  phase?: PhaseId;
  /** Whether industrial node produces periodic demand surges */
  canSurge?: boolean;
  surgeMultiplier?: number;
  surgeIntervalSec?: number;
  surgeDurationSec?: number;
}

export interface GridNodeState extends GridNodeConfig {
  // Runtime computed electrical state
  powerType: PowerType;
  voltageIn: number;
  voltageOut: number;
  currentA: number;
  deliveredKw: number;
  demandNowKw: number;
  status: 'idle' | 'ok' | 'undervolt' | 'overvolt' | 'dc_blocked' | 'overheat';
  statusMsg: string;
  /** 0..100 thermal stress for transformers */
  temperature: number;
  /** Industrial surge runtime state */
  surgeTimer: number;
  surgeWarning: boolean;
  surgeActive: boolean;
}

export interface CableEdge {
  id: string;
  from: string;
  to: string;
  distanceKm: number;
  // Runtime computed metrics
  powerType: PowerType;
  voltageV: number;
  currentA: number;
  resistanceOhm: number;
  powerThroughKw: number;
  heatLossKw: number;
  /** 0..1+ heat ratio for glowing red visualization */
  heatRatio: number;
  phase: PhaseId | 'ALL';
}

export interface UpgradeState {
  cableTier: number;       // 0 = Copper (0.05 Ω/km), 1 = ACSR Aluminum-Steel (0.025 Ω/km), 2 = Super-Alloy (0.01 Ω/km)
  transformerTier: number; // 0 = Standard (1.0x), 1 = Oil-Cooled (1.6x), 2 = Cryo-Stabilized (2.3x)
}

export interface LevelConfig {
  id: number;
  code: string;
  name: string;
  subtitle: string;
  rewardFunding: number;
  /** Distance scale: km across full board width */
  boardSpanKm: number;
  targetEfficiency: number;     // e.g. 85%
  targetPhaseBalance: number;   // 0 if 3-phase not enabled, else e.g. 85%
  holdSeconds: number;          // Seconds of stable compliant grid to win
  threePhaseEnabled: boolean;
  surgesEnabled: boolean;
  isTutorial?: boolean;
  introConceptIds: string[];
  nodes: GridNodeConfig[];
  initialCables?: Array<[string, string]>;
}

export interface ConceptCard {
  id: string;
  tag: string;
  title: string;
  body: string;
  analogy: string;
  formula: string;
}

export interface SimulationMetrics {
  totalGeneratedKw: number;
  totalDeliveredKw: number;
  totalDemandKw: number;
  totalHeatLossKw: number;
  efficiencyPct: number;
  phaseKw: Record<PhaseId, number>;
  phaseCurrentA: Record<PhaseId, number>;
  neutralCurrentA: number;
  phaseBalancePct: number;
  maxTransformerTemp: number;
  allLoadsSafe: boolean;
  anySurgeWarning: boolean;
  anySurgeActive: boolean;
  surgeCountdownSec: number;
  thermalTripped: boolean;
  trippedNodeName: string;
  holdProgressSec: number;
  contractComplete: boolean;
  tutorialStep: number; // 0, 1, 2, 3 (done)
}

export interface SaveData {
  schemaVersion: number;
  unlockedLevel: number;
  completedLevels: number[];
  funding: number;
  upgrades: UpgradeState;
  seenConcepts: string[];
  bestEfficiency: Record<number, number>;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover' | 'victory';
    score: number;
    lives: number;
    levelId: number;
    efficiencyPct: number;
    heatLossKw: number;
    funding: number;
    cableCount: number;
    tutorialStep: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLevel(levelId: number): void;
  connectNodes(fromId: string, toId: string): boolean;
  setTransformerRatio(nodeId: string, primaryTurns: number, secondaryTurns: number): void;
  setLoadPhase(nodeId: string, phase: PhaseId): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
