export type AuditId = 'bags' | 'bottles' | 'cups';
export type StageId = 'extraction' | 'manufacturing' | 'shipping' | 'use' | 'eol';
export type EnergySource = 'coal' | 'gas' | 'renewable';
export type ShippingMode = 'global' | 'rail' | 'local_ev';
export type EolMode = 'landfill' | 'incineration' | 'downcycling' | 'modular';
export type ScreenMode = 'title' | 'playing';

export interface ProductAlternative {
  id: string;
  name: string;
  shortName: string;
  spritePath: string;
  typicalUses: string;
  co2PerUseKg: number;      // kg CO2e per use
  waterPerUseL: number;     // liters per use
  energyPerUseKwh: number;  // kWh per use
  circularityPct: number;   // 0-100
  tagline: string;
}

export interface ProductHeroSpec {
  id: string;
  name: string;
  shortName: string;
  spritePath: string;
  extractionLabel: string;
  waterLabel: string;
  manufacturingLabel: string;
  usePhaseLabel: string;
  eolLabel: string;
  baseExtraction: { co2Kg: number; waterL: number; energyKwh: number };
  baseManufacturing: { co2Kg: number; waterL: number; energyKwh: number };
  baseShipping: { co2Kg: number; waterL: number; energyKwh: number };
  usePhasePerUse: { co2Kg: number; waterL: number; energyKwh: number };
  maxReuses: number;
  defaultReuses: number;
}

export interface ProductAuditSpec {
  id: AuditId;
  title: string;
  shortTitle: string;
  question: string;
  hero: ProductHeroSpec;
  alternatives: [ProductAlternative, ProductAlternative];
}

export interface AuditControlsState {
  recycledPct: number;       // 0..100
  waterEfficiency: number;   // 0..100
  energySource: EnergySource;
  shippingMode: ShippingMode;
  reuses: number;            // 1..maxReuses
  eolMode: EolMode;
  compareIndex: 0 | 1;       // which alternative is on the right pan of the scale
}

export interface StageBreakdown {
  extractionCo2: number;
  manufacturingCo2: number;
  shippingCo2: number;
  useCo2: number;
  eolCo2Delta: number; // negative when reclaiming embodied carbon
}

export interface AuditResult {
  totalUpfrontCo2Kg: number;
  netUpfrontCo2Kg: number;
  co2PerUseKg: number;
  waterPerUseL: number;
  energyPerUseKwh: number;
  circularityPct: number;
  waterDepletionWarning: boolean;
  waterStressPct: number; // 0..100
  depletionPenalty: number;
  stageShares: Record<StageId, number>; // 0..1 share for wheel wedges
  breakdown: StageBreakdown;
  breakEvenReuses: [number, number]; // reuses to beat alt 0 and alt 1 on CO2
  heroImpactIndex: number;
  altImpactIndices: [number, number];
  beatsAlt: [boolean, boolean];
  beatsBoth: boolean;
  score: number; // 0..100
  grade: 'A+' | 'A' | 'B' | 'C' | 'D';
  carbonZeroCertified: boolean;
}

export interface BadgeDef {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  icon: string;
}

export interface GlossaryEntry {
  term: string;
  category: string;
  plainDefinition: string;
  realWorldExample: string;
}

export interface ConceptPopup {
  id: string;
  title: string;
  badgeText: string;
  body: string;
  takeaway: string;
}

export interface SavedLabProgress {
  schemaVersion: number;
  completedAudits: AuditId[];
  bestScores: Record<AuditId, number>;
  unlockedBadges: string[];
  seenPopups: string[];
  tutorialCompleted: boolean;
  controlsByAudit: Record<AuditId, AuditControlsState>;
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    score: number;
    lives: number;
    activeAudit: AuditId;
    activeStage: StageId;
    tutorialStep: number;
    badgesCount: number;
    beatsBoth: boolean;
    waterWarning: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectAudit(id: AuditId): void;
  selectStage(stage: StageId): void;
  startLab(): void;
  skipTutorial(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
