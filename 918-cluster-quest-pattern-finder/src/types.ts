export type ScenarioId =
  | 'tutorial'
  | 'customers'
  | 'galaxies'
  | 'music'
  | 'rings'
  | 'sandbox';

export type ConceptId =
  | 'unlabelled_data'
  | 'centroids'
  | 'voronoi'
  | 'elbow_method'
  | 'outliers'
  | 'density_vs_kmeans';

export type AlgorithmMode = 'kmeans' | 'dbscan';

export type ClusterPhase =
  | 'uninitialized'
  | 'assigned'
  | 'gliding'
  | 'converged';

export interface Vec2 {
  x: number; // Normalized [0, 1] in radar space
  y: number; // Normalized [0, 1] in radar space (0 = bottom, 1 = top)
}

export interface DataPoint {
  id: number;
  x: number; // [0, 1]
  y: number; // [0, 1]
  cluster: number; // -1 = unlabelled / noise
  isOutlier?: boolean;
  isUserDropped?: boolean;
  spawnAnim: number; // 0 -> 1 pop-in animation
  pulsePhase: number;
}

export interface Centroid {
  id: number;
  x: number; // Current rendered x [0, 1]
  y: number; // Current rendered y [0, 1]
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  color: string;
  pastel: string;
  trail: Vec2[];
  assignedCount: number;
  stabilized: boolean;
  checkAnim: number; // 0 -> 1 checkmark pop animation
}

export interface Sparkle {
  x: number; // normalized [0, 1]
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
}

export interface ElbowEntry {
  k: number;
  inertia: number;
}

export interface OutlierInfo {
  pointId: number;
  centroidId: number;
  pullDistance: number;
}

export interface ConceptCard {
  id: ConceptId;
  title: string;
  badge: string;
  summary: string;
  details: string;
  realWorld: string;
}

export interface ScenarioConfig {
  id: ScenarioId;
  shortName: string;
  title: string;
  subtitle: string;
  xAxisLabel: string;
  yAxisLabel: string;
  xRange: [string, string];
  yRange: [string, string];
  defaultK: number;
  optimalK: number; // -1 for sandbox / density-only
  goalText: string;
  requiresDensity?: boolean;
  allowDropDots: boolean;
  introConcept?: ConceptId;
  generatePoints: () => DataPoint[];
}

export interface SavedProgress {
  schemaVersion: number;
  completedScenarios: ScenarioId[];
  seenConcepts: ConceptId[];
  score: number;
  certificateUnlocked: boolean;
  totalDotsDropped: number;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  scenarioId: ScenarioId;
  mode: AlgorithmMode;
  phase: ClusterPhase;
  k: number;
  iteration: number;
  dotCount: number;
  inertia: number;
  score: number;
  lives: number;
  completedCount: number;
  certificateUnlocked: boolean;
  tutorialStep: number;
  activeConcept: ConceptId | null;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectScenario(id: ScenarioId): void;
  setK(k: number): void;
  initCentroids(): void;
  stepKMeans(): void;
  toggleAutoRun(): void;
  runDensityMode(): void;
  openElbowModal(): void;
  openCertificate(): void;
  dismissModal(): void;
  dropDotAt(nx: number, ny: number, asOutlier?: boolean): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
