export type GameScreen = 'title' | 'playing' | 'gameover';

export type StageMode = 'vector' | 'attention';

export interface GlossaryEntry {
  id: string;
  term: string;
  plainDefinition: string;
  example: string;
}

export interface ConceptPopupData {
  id: string;
  kicker: string;
  title: string;
  paragraphs: string[];
  realWorldNote: string;
  vocabIds: string[];
}

export interface VectorAnchorNode {
  id: string;
  word: string;
  /** Normalized coordinates in [-1, 1] */
  nx: number;
  ny: number;
  orbTint: 'cyan' | 'gold' | 'magenta';
  tag?: string;
}

export interface VectorDraggableNode {
  id: string;
  word: string;
  /** Starting normalized coordinates in [-1, 1] */
  startNx: number;
  startNy: number;
  /** Target normalized coordinates in [-1, 1] */
  targetNx: number;
  targetNy: number;
  /** Acceptance radius in normalized grid units */
  targetRadius: number;
  partnerId: string;
  partnerWord: string;
  oppositeId: string;
  oppositeWord: string;
  oppositeReason: string;
  successNote: string;
}

export interface VectorArrowHint {
  fromAnchorId: string;
  toAnchorId?: string;
  toTargetNodeId?: string;
  label: string;
  color: number;
}

export interface AttentionTokenDef {
  id: string;
  word: string;
  role: 'target' | 'clue' | 'trap' | 'neutral';
  /** Normalized x in [-1, 1], y in [-1, 1] */
  nx: number;
  ny: number;
  /** Feedback shown if linked to target */
  linkFeedback: string;
  /** Initial attention weight when first linked (0..1) */
  initialWeight?: number;
}

export interface StageConfig {
  id: string;
  levelNumber: number;
  badge: string;
  title: string;
  mode: StageMode;
  objectiveDesktop: string;
  objectiveTouch: string;
  vocabIds: string[];
  conceptPopup?: ConceptPopupData;
  /** Vector Map fields */
  xAxisNegative?: string;
  xAxisPositive?: string;
  yAxisNegative?: string;
  yAxisPositive?: string;
  driftAmplitude?: number;
  driftSpeed?: number;
  equationBanner?: string;
  anchors?: VectorAnchorNode[];
  draggables?: VectorDraggableNode[];
  vectorArrows?: VectorArrowHint[];
  /** Attention Web fields */
  sentenceDisplay?: string;
  targetWordId?: string;
  unresolvedLabel?: string;
  resolvedLabel?: string;
  requiredClueIds?: string[];
  minRequiredLinks?: number;
  tokens?: AttentionTokenDef[];
  completionSummary: string;
  realWorldConnection: string;
}

export interface SaveData {
  schemaVersion: number;
  tutorialSeen: boolean;
  unlockedStageIndex: number;
  completedStages: string[];
  bestScore: number;
  seenConcepts: string[];
}

export interface MeterUpdatePayload {
  label: string;
  valueText: string;
  percent: number;
  statusText: string;
  state: 'neutral' | 'aligned' | 'alert';
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    stageIndex: number;
    stageId: string;
    mode: StageMode;
    completedCount: number;
    totalTargets: number;
    alertActive: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startStage(index: number): void;
  solveCurrentStage(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
