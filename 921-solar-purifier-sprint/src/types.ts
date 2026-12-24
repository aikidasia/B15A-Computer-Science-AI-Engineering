export type SubsystemId = 'collector' | 'chamber' | 'condenser' | 'frame';

export type GameScreen = 'title' | 'playing' | 'testing' | 'gameover';

export type InspectorTab = 'parts' | 'matrix' | 'report';

export interface ComponentOption {
  id: string;
  subsystem: SubsystemId;
  name: string;
  shortName: string;
  materialTag: string;
  cost: number;          // USD
  weight: number;        // kg
  maxTemp: number;       // °C safe operating limit
  durability: number;    // 0-100 structural/thermal resilience
  output: number;        // L/hr contribution
  thermalLoad?: number;  // °C heat generated (only for collector)
  tradeoff: string;      // Plain-language K-12 trade-off explanation
  accentColor: string;
}

export interface SubsystemMeta {
  id: SubsystemId;
  index: number;
  label: string;
  shortLabel: string;
  description: string;
}

export interface StakeholderWeights {
  cost: number;    // percentage 0-100, sum = 100
  weight: number;
  safety: number;
  output: number;
}

export interface SprintConstraints {
  maxCost: number;
  maxWeight: number;
  minOutput: number;
  minSafetyFactor: number;
}

export interface SprintConfig {
  id: number;
  badge: string;
  title: string;
  brief: string;
  stakeholderNote: string;
  ambientBoostC: number;
  constraints: SprintConstraints;
  weights: StakeholderWeights;
  introConceptId?: ConceptId;
}

export type PrototypeLoadout = Record<SubsystemId, string>;

export interface FailureDiagnostic {
  severity: 'critical' | 'warning';
  category: 'thermal' | 'weight' | 'cost' | 'output' | 'safety';
  partId?: string;
  subsystem?: SubsystemId;
  what: string;
  why: string;
  howToIterate: string;
}

export interface MatrixRowScore {
  key: 'cost' | 'weight' | 'safety' | 'output';
  label: string;
  weightPct: number;
  rawScore: number;      // 0-100
  weightedScore: number; // contribution to 0-100 total
  passing: boolean;
  displayValue: string;
  targetValue: string;
}

export interface EvaluationResult {
  totalCost: number;
  totalWeight: number;
  totalOutput: number;
  peakTemp: number;
  minMaxTemp: number;
  thermalMargin: number;
  safetyFactor: number;
  matrixScore: number;         // 0-100
  balanceTilt: number;         // -1 (heavy/costly) to +1 (light/fragile), 0 = balanced
  costPass: boolean;
  weightPass: boolean;
  outputPass: boolean;
  safetyPass: boolean;
  thermalPass: boolean;
  allPassed: boolean;
  failingSubsystems: SubsystemId[];
  diagnostics: FailureDiagnostic[];
  matrixRows: MatrixRowScore[];
}

export interface SimulationRunState {
  active: boolean;
  elapsed: number;
  duration: number;
  progress: number;      // 0..1
  currentMonth: number;  // 1..6
  currentTemp: number;
  completed: boolean;
}

export type ConceptId =
  | 'safety_factor'
  | 'thermal_stress'
  | 'decision_matrix'
  | 'weight_crunch'
  | 'iteration';

export interface ConceptDef {
  id: ConceptId;
  kicker: string;
  title: string;
  plainDefinition: string;
  realWorldConnection: string;
}

export interface TutorialStep {
  id: number;
  title: string;
  body: string;
  targetSlot?: SubsystemId;
  requireAction: 'select_part' | 'check_constraints' | 'view_matrix' | 'run_test';
}

export interface SavedProgress {
  schemaVersion: number;
  sprintIndex: number;
  loadout: PrototypeLoadout;
  seenConcepts: ConceptId[];
  tutorialDone: boolean;
  totalIterations: number;
  sprintIterations: number[];
  bestMatrixScore: number;
  completedRuns: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    sprintIndex: number;
    sprintNumber: number;
    iterations: number;
    testing: boolean;
    allPassed: boolean;
    player: {
      loadout: PrototypeLoadout;
      selectedSlot: SubsystemId;
      totalCost: number;
      totalWeight: number;
      totalOutput: number;
      safetyFactor: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectPart(subsystem: SubsystemId, partId: string): void;
  runTest(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
