export type ScreenState = 'title' | 'playing' | 'gameover';

export type LithoStage = 'COAT' | 'EUV' | 'ETCH' | 'DOPING' | 'INSPECT';

export type IonType = 'N' | 'P';

export interface DieCell {
  id: number;
  row: number;
  col: number;
  /** Normalized coordinates relative to wafer center (-1..1) */
  nx: number;
  ny: number;
  coated: number; // 0..1 photoresist coverage
  exposed: boolean;
  etched: boolean;
  requiredIon: IonType | null;
  implantedIon: IonType | null;
  layersCompleted: number;
  defective: boolean;
  defectReason: string | null;
}

export interface DustParticle {
  id: number;
  /** Normalized wafer-space coordinates (-1.35..1.35) */
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  radius: number; // normalized radius (~0.045)
  settled: boolean;
  age: number;
}

export interface OrderConfig {
  id: number;
  name: string;
  shortName: string;
  gridSize: number; // 6 or 8
  layers: number;
  layerNames: string[];
  minYieldPct: number;
  dustRate: number; // particles per second
  thermalDrift: boolean;
  seismicJitter: boolean;
  pressureHazard: boolean;
  euvTolerance: number; // normalized offset tolerance (0.045..0.065)
  unlockTool: string | null;
  unlockDescription: string | null;
}

export interface ConceptEntry {
  id: string;
  tag: string;
  title: string;
  body: string;
  fact: string;
}

export interface SaveData {
  schemaVersion: number;
  highestOrderUnlocked: number;
  ordersCleared: number;
  bestYieldPct: number;
  highScore: number;
  seenConcepts: string[];
}

export interface WaferSummary {
  orderId: number;
  orderName: string;
  goodDies: number;
  totalDies: number;
  yieldPct: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'FAIL';
  passed: boolean;
  scoreEarned: number;
  unlockTool: string | null;
  unlockDescription: string | null;
  feedback: string;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  player: {
    orderIndex: number;
    layerIndex: number;
    stage: LithoStage;
    maskOffsetX: number;
    maskOffsetY: number;
    yieldPct: number;
  };
  order: OrderConfig;
  stage: LithoStage;
  layerIndex: number;
  coatProgress: number;
  maskOffsetX: number;
  maskOffsetY: number;
  maskAligned: boolean;
  euvFiring: boolean;
  euvSweep: number;
  etchActive: boolean;
  etchDepth: number;
  etchNeutralized: boolean;
  selectedIon: IonType;
  dopingDone: number;
  dopingTotal: number;
  dustCount: number;
  hepaCooldown: number;
  hepaMaxCooldown: number;
  thermalTemp: number;
  thermalAlert: boolean;
  pressureKpa: number;
  pressureAlert: boolean;
  seismicShake: number;
  goodDies: number;
  totalDies: number;
  yieldPct: number;
  activeConcept: ConceptEntry | null;
  summary: WaferSummary | null;
  mentorTip: string;
  paused: boolean;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startOrder(orderIndex: number): void;
  dismissConcept(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
