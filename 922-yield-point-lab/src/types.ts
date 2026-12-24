export type MaterialId = 'steel' | 'aluminum' | 'glass' | 'rubber';

export type GameMode = 'free' | 'challenge';

export type ScreenState = 'title' | 'playing' | 'gameover';

export type SamplePhase = 'elastic' | 'yielding' | 'necking' | 'critical' | 'fractured';

export type HazardType = 'none' | 'overload' | 'fatigue' | 'thermal_pulse';

export interface MaterialSpec {
  id: MaterialId;
  name: string;
  shortName: string;
  subtitle: string;
  /** Young's modulus in GPa (stiffness) */
  youngsModulusGPa: number;
  /** Yield strength in MPa (null for brittle materials with no plastic yield) */
  yieldStrengthMPa: number | null;
  /** Ultimate tensile strength in MPa */
  utsMPa: number;
  /** Strain (%) at yield point (or fracture for brittle) */
  yieldStrainPct: number;
  /** Strain (%) at UTS */
  utsStrainPct: number;
  /** Strain (%) at fracture */
  fractureStrainPct: number;
  /** Density in g/cm^3 */
  densityGCm3: number;
  /** Max operating temperature in °C */
  maxTempC: number;
  /** Ductile vs Brittle vs Elastomer classification */
  ductilityClass: 'Ductile' | 'Brittle' | 'Elastomer';
  /** Graph axis max MPa for legible scaling */
  graphMaxMPa: number;
  /** Graph axis max Strain % for legible scaling */
  graphMaxStrainPct: number;
  /** Visual max stretch factor on the rig (0..1 of available piston travel) */
  visualMaxTravel: number;
  /** Max necking pinch ratio (0 = none, 0.45 = strong necking) */
  maxNecking: number;
  /** Visual colors */
  baseColor: number;
  highlightColor: number;
  edgeColor: number;
  accentCss: string;
  /** Plain-English summary for K-12 students */
  summary: string;
}

export interface StressStrainPoint {
  strainPct: number;
  stressMPa: number;
  phase: SamplePhase;
  unloading?: boolean;
}

export interface ChallengeSpec {
  id: string;
  title: string;
  shortTitle: string;
  application: string;
  brief: string;
  /** Required operating load in MPa */
  operatingLoadMPa: number;
  /** Required safety factor (yield or UTS / operatingLoad) */
  requiredSafetyFactor: number;
  /** Peak load reached during hazard test in MPa */
  peakHazardLoadMPa: number;
  /** Max allowed density in g/cm^3 (null if unrestricted) */
  maxDensityGCm3: number | null;
  /** Min required temperature rating in °C (null if unrestricted) */
  minTempC: number | null;
  /** Must warn visually by bending/yielding before breaking? */
  requiresDuctileWarning: boolean;
  /** Max allowed elastic/total strain % under operating load (null if unrestricted) */
  maxOperatingStrainPct: number | null;
  /** Active testing hazard */
  hazard: HazardType;
  hazardLabel: string;
  hazardDescription: string;
  idealMaterial: MaterialId;
  successNote: string;
}

export interface ChallengeEvalResult {
  challengeId: string;
  materialId: MaterialId;
  passed: boolean;
  headline: string;
  reasons: string[];
  safetyFactorAchieved: number;
  scoreAwarded: number;
}

export interface VocabEntry {
  id: string;
  term: string;
  tagline: string;
  plainDefinition: string;
  realWorldExample: string;
  color: string;
}

export interface TutorialStep {
  id: string;
  title: string;
  instruction: string;
  targetHint: string;
}

export interface SimSnapshot {
  screen: ScreenState;
  mode: GameMode;
  materialId: MaterialId;
  strainPct: number;
  stressMPa: number;
  peakStrainPct: number;
  peakStressMPa: number;
  plasticStrainPct: number;
  phase: SamplePhase;
  yieldCrossed: boolean;
  fractured: boolean;
  dangerRatio: number; // 0..1 as sample nears breaking point
  neckingRatio: number; // 0..1 visual narrowing in center
  fatigueCycles: number;
  fatigueDamage: number; // 0..1
  activeHazard: HazardType;
  hazardTimer: number;
  isPulling: boolean;
  isReleasing: boolean;
  isAutoTesting: boolean;
  activeChallengeId: string;
  completedChallenges: string[];
  lastChallengeResult: ChallengeEvalResult | null;
  unlockedVocab: string[];
  score: number;
  tutorialActive: boolean;
  tutorialStepIndex: number;
  muted: boolean;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    player: {
      material: MaterialId;
      stressMPa: number;
      strainPct: number;
      phase: SamplePhase;
      fractured: boolean;
      mode: GameMode;
    };
    completedChallenges: number;
    tutorialActive: boolean;
    tutorialStep: number;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLab(): void;
  selectMaterial(id: MaterialId): void;
  setPulling(pulling: boolean): void;
  releaseLoad(): void;
  resetSample(): void;
  startChallenge(id: string): void;
  runCertification(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
