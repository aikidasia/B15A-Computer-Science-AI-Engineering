export type ScreenState = 'title' | 'playing' | 'gameover';
export type LabStage = 'convolve' | 'pool' | 'test';
export type KernelId = 'corner' | 'horizontal' | 'vertical';
export type TransformMode = 'original' | 'shiftRight' | 'shiftDown' | 'rotate90';
export type WizardConceptId =
  | 'welcome'
  | 'feature_map'
  | 'glasses'
  | 'pooling'
  | 'storm'
  | 'generalize';

export interface KernelDef {
  id: KernelId;
  name: string;
  shortName: string;
  subtitle: string;
  weights: number[][]; // 3x3
  threshold: number;
  description: string;
}

export interface MissionDef {
  id: string;
  index: number;
  title: string;
  targetKernel: KernelId;
  unlockedPart: string;
  realWorldContext: string;
  grid: number[][]; // 8x8 values 0..1
  hasStorm: boolean;
  stormTriggerCount: number;
}

export interface WizardContent {
  id: WizardConceptId;
  kicker: string;
  title: string;
  paragraphs: string[];
  realWorld?: string;
  buttonLabel: string;
}

export interface DotProductResult {
  sum: number;
  normalized: number; // 0..1 clamped activation strength
  isMatch: boolean;
  formulaText: string;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  missionIndex: number;
  unlockedParts: string[];
  seenWizards: WizardConceptId[];
  stormsCleared: number;
}

export interface GamePublicState {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  missionIndex: number;
  missionId: string;
  stage: LabStage;
  activeKernel: KernelId;
  cursorRow: number;
  cursorCol: number;
  scannedCount: number;
  totalCells: number;
  pooledCount: number;
  totalPoolCells: number;
  glassesOn: boolean;
  stormActive: boolean;
  cleanSweepTaps: number;
  autoScanning: boolean;
  transformMode: TransformMode;
  templateScore: number;
  cnnScore: number;
  wizardOpen: WizardConceptId | null;
  player: { row: number; col: number };
}

export interface GameHandle {
  state: GamePublicState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLab(): void;
  dismissWizard(): void;
  triggerStorm(): void;
  cleanSweepTap(): void;
  selectKernel(id: KernelId): void;
  toggleGlasses(): void;
  toggleAutoScan(): void;
  setTransform(mode: TransformMode): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
