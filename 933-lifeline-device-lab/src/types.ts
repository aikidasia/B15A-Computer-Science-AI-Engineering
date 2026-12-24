export type ScreenMode = 'title' | 'playing' | 'report';

export type StationId = 'biomaterials' | 'prosthetic' | 'stent';

export type BiomaterialsSubTab = 'match' | 'thickness' | 'assay';

export interface VocabTerm {
  id: string;
  term: string;
  pronunciation: string;
  station: StationId | 'intro';
  simpleDefinition: string;
  realWorldExample: string;
  keyTakeaway: string;
}

export interface MentorDialogData {
  title: string;
  badge: string;
  body: string;
  calloutTitle?: string;
  calloutBody?: string;
  buttonLabel?: string;
  stepIndicator?: string;
  onConfirm?: () => void;
}

export interface BiomaterialOption {
  id: 'titanium' | 'silicone' | 'stainless' | 'plastic';
  name: string;
  shortName: string;
  corrosionResistance: number; // 0-100
  flexibility: number; // 0-100
  strength: number; // 0-100
  biocompatible: boolean;
  summary: string;
  color: string;
}

export interface StressScenario {
  id: string;
  title: string;
  bodySite: string;
  stressDescription: string;
  idealMaterialId: BiomaterialOption['id'];
  successNote: string;
  failureHints: Record<BiomaterialOption['id'], string>;
}

export interface MilestoneProgress {
  biomaterialsMatch: boolean;
  tibiaThickness: boolean;
  cellAdhesionAndShock: boolean;
  prostheticEggGrip: boolean;
  vascularStent: boolean;
}

export interface SaveData {
  schemaVersion: number;
  tutorialDone: boolean;
  score: number;
  milestones: MilestoneProgress;
  unlockedTerms: string[];
  activeStation: StationId;
}

export interface SimCanvasContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  dt: number;
  sprites: {
    bg: HTMLImageElement | null;
    tibia: HTMLImageElement | null;
    prosthetic: HTMLImageElement | null;
    stent: HTMLImageElement | null;
  };
}

export interface StationController {
  id: StationId;
  enter(): void;
  update(dt: number, time: number): void;
  render(renderCtx: SimCanvasContext): void;
  renderControls(container: HTMLElement): void;
  handleCanvasPointerDown?(x: number, y: number, width: number, height: number): void;
  handleCanvasPointerMove?(x: number, y: number, width: number, height: number, isDown: boolean): void;
  handleCanvasPointerUp?(): void;
  getStatusSummary(): { label: string; ready: boolean };
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    station: StationId;
    score: number;
    lives: number;
    milestonesCompleted: number;
    totalMilestones: number;
    tutorialDone: boolean;
    player: { x: number; y: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectStation(station: StationId): void;
  openReport(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
