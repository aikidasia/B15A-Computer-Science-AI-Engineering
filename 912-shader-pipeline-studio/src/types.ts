export type StageId = 'projection' | 'zbuffer' | 'normals' | 'raytracing';

export interface DiagnosticCheck {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
}

export interface Stage1Params {
  fov: number;        // degrees (target 44..56)
  skew: number;       // -0.5..0.5 (target -0.04..0.04)
  nearClip: number;   // 0.1..4.2 (target <= 0.65)
}

export interface Stage2Params {
  backZ: number;      // -0.30..0.30
  midZ: number;       // -0.30..0.30
  frontZ: number;     // -0.30..0.30
  precisionBits: 8 | 16 | 24;
}

export interface Stage3Params {
  // 6 faces of the crystal sculpture; true = flipped/inverted, false = clean outward
  inverted: boolean[];
  showArrows: boolean;
}

export interface Stage4Params {
  emitterAngle: number; // degrees -60..60
  mirrorAAngle: number; // degrees -60..60
  mirrorBAngle: number; // degrees -60..60
  shadowSoftness: number; // 0..100 (target >= 55)
  rayHitsTarget: boolean;
}

export interface SaveProgress {
  schemaVersion: number;
  clearedStages: StageId[];
  currentStage: StageId;
  score: number;
  tutorialDone: boolean;
}

export interface StudioGameState {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  stage: StageId;
  stageIndex: number;
  wireframe: boolean;
  splitView: boolean;
  clearedStages: StageId[];
  allDiagnosticsClean: boolean;
  fps: number;
  frameMs: number;
  player: {
    stage: StageId;
    wireframe: boolean;
    stageClean: boolean;
  };
}

export interface GameHandle {
  state: StudioGameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectStage(id: StageId): void;
  solveCurrentStage(): void;
  verifyCurrentStage(): boolean;
  toggleWireframe(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
