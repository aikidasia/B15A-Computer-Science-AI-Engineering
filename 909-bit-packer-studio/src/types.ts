export type GameScreen = 'title' | 'playing' | 'gameover';

export type StageId = 1 | 2 | 3;

export type ConceptId =
  | 'huffman'
  | 'scramble'
  | 'rle'
  | 'jpeg'
  | 'mp3';

export interface ConceptCard {
  id: ConceptId;
  badge: string;
  title: string;
  subtitle: string;
  summary: string;
  realWorld: string;
  vocab: Array<{ term: string; meaning: string }>;
  ctaLabel: string;
}

export interface StudioSave {
  schemaVersion: number;
  highScore: number;
  unlockedStage: StageId;
  completedStages: StageId[];
  seenConcepts: ConceptId[];
  totalBitsSaved: number;
}

export interface StageContext {
  addScore: (points: number, bitsSaved?: number) => void;
  setDownloadProgress: (percent: number, label?: string) => void;
  showConcept: (id: ConceptId, onDismiss?: () => void) => void;
  showToast: (message: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
  onStageComplete: (stage: StageId) => void;
  onSystemCrash: (reason: string, onRetry: () => void) => void;
  isTutorialActive: () => boolean;
  setTutorialBanner: (text: string | null) => void;
}

export interface StageController {
  mount(container: HTMLElement): void;
  unmount(): void;
  update(dt: number): void;
  resize(): void;
  getStatusSummary(): Record<string, unknown>;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  stage: StageId;
  score: number;
  lives: number;
  progress: number;
  bitsSaved: number;
  modalOpen: boolean;
  player: {
    rank: string;
    unlockedStage: StageId;
    tutorialDone: boolean;
  };
  stageDetail: Record<string, unknown>;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startStage(stage: StageId): void;
  dismissModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
