export type JudgeMood = 'attentive' | 'concerned' | 'proud';

export interface DatasetFeature {
  id: string;
  name: string;
  /** Correlation (0..1) with the removed sensitive demographic group */
  proxyCorrelation: number;
  /** True if this feature is a hidden proxy that introduces unfair disparity */
  isProxy: boolean;
  /** How much bias gap (in FNR points) this proxy injects when unmitigated */
  biasWeight: number;
  /** Accuracy penalty if a legitimate feature is mistakenly removed */
  accuracyImpact: number;
  /** Plain-English explanation revealed once scanned */
  explanation: string;
}

export interface SubgroupBaseline {
  id: string;
  name: string;
  population: number;
  /** True qualified fraction of this subgroup */
  qualifiedRate: number;
  /** Base false negative rate before proxy/rebalance/HITL adjustments */
  baseFnr: number;
  /** Base false positive rate */
  baseFpr: number;
  /** Sensitivity to unmitigated proxy variables (0 = advantaged baseline, 1 = disadvantaged) */
  proxyVulnerability: number;
  /** Color accent for charts */
  color: string;
}

export interface CaseConstraints {
  minParity: number;
  minAccuracy: number;
  maxHitlBudget: number;
  requireProxiesMitigated: boolean;
}

export interface ConceptWizardContent {
  id: string;
  badge: string;
  title: string;
  body: string;
  example: string;
}

export interface AuditCase {
  id: string;
  numberLabel: string;
  shortTitle: string;
  title: string;
  domain: string;
  removedLabel: string;
  briefing: string;
  judgeIntroQuote: string;
  judgeClearedSummary: string;
  subgroups: SubgroupBaseline[];
  features: DatasetFeature[];
  constraints: CaseConstraints;
  introConcept: ConceptWizardContent;
  /** Starting control settings */
  initialRebalance: number;
  initialHitl: number;
  initialThreshold: number;
}

export interface ConfusionMatrix {
  subgroupId: string;
  subgroupName: string;
  color: string;
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  fnr: number; // 0..100
  fpr: number; // 0..100
  accuracy: number; // 0..100
  approvalRate: number; // 0..100
}

export interface AuditControls {
  rebalancePct: number; // 0..100
  hitlBandPct: number; // 0..35
  thresholdPct: number; // 35..65
  scannedFeatureIds: string[];
  mitigatedFeatureIds: string[];
}

export interface ConstraintStatus {
  id: string;
  label: string;
  currentText: string;
  targetText: string;
  met: boolean;
}

export interface SimulationResult {
  matrices: ConfusionMatrix[];
  parityScore: number; // 0..100
  accuracy: number; // 0..100
  fnrGap: number; // 0..100
  fprGap: number; // 0..100
  hitlLoadPct: number; // 0..100
  proxiesMitigatedCount: number;
  totalProxiesCount: number;
  wronglyRedactedCount: number;
  constraints: ConstraintStatus[];
  allConstraintsMet: boolean;
  judgeMood: JudgeMood;
  judgeQuote: string;
}

export interface GlossaryEntry {
  id: string;
  term: string;
  definition: string;
}

export interface TourStep {
  targetId: string | null;
  title: string;
  body: string;
  callout?: string;
}

export interface SaveData {
  schemaVersion: number;
  score: number;
  clearedCaseIds: string[];
  seenConcepts: string[];
  tourCompleted: boolean;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    lives: number;
    caseIndex: number;
    caseId: string;
    parityScore: number;
    accuracy: number;
    fnrGap: number;
    hitlLoadPct: number;
    allConstraintsMet: boolean;
    tourActive: boolean;
    tourStep: number;
    clearedCases: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectCase(index: number): void;
  scanAllFeatures(): void;
  applyOptimalMitigation(): void;
  submitAudit(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
