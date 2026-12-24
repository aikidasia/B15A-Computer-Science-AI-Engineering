export interface ComponentDef {
  id: string;
  name: string;
  shortName: string;
  boilingPointC: number;
  colorHex: string;
  colorInt: number;
  feedFraction: number;
  /** Target port index (0 = top condenser, last = bottoms reboiler) */
  portIndex: number;
  /** Relative vertical position on column (1.0 = top, 0.0 = bottom) */
  drawHeightRatio: number;
  targetPurity: number;
  targetVolumeL: number;
}

export interface MissionDef {
  id: string;
  index: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  realWorldContext: string;
  realWorldTakeaway: string;
  components: ComponentDef[];
  defaultHeat: number;
  defaultTrays: number;
  defaultReflux: number;
  /** Ideal tray count for sharp separation */
  recommendedTrays: number;
  /** Ideal reflux ratio */
  recommendedReflux: number;
  /** Energy thresholds in kWh */
  threeStarKwh: number;
  twoStarKwh: number;
  /** Concept ID shown when entering this mission */
  introConceptId?: string;
}

export interface GlossaryTerm {
  id: string;
  title: string;
  definition: string;
  analogy: string;
}

export interface SimParams {
  reboilerHeat: number; // 0..100
  trayCount: number; // 4..12
  refluxRatio: number; // 0.5..6.0
}

export interface PortOutput {
  componentId: string;
  name: string;
  shortName: string;
  boilingPointC: number;
  colorHex: string;
  colorInt: number;
  drawHeightRatio: number;
  targetPurity: number;
  targetVolumeL: number;
  collectedLiters: number;
  instantPurity: number; // 0..100
  avgPurity: number; // 0..100
  flowRateLps: number;
  targetMet: boolean;
}

export interface TrayState {
  index: number; // 0 = bottom tray, trayCount-1 = top tray
  tempC: number;
  liquidLevel: number; // 0..1 normal, >1 flooding
  dominantColorInt: number;
}

export interface SimSnapshot {
  missionId: string;
  elapsedSeconds: number;
  energyKwh: number;
  powerKw: number;
  reboilerTempC: number;
  topTempC: number;
  floodThreshold: number;
  floodLevel: number; // 0..1
  isFlooding: boolean;
  isUnderheated: boolean;
  vaporVelocity: number; // 0..1.5
  trays: TrayState[];
  ports: PortOutput[];
  batchComplete: boolean;
  batchNeedsFlush: boolean;
  starsEarned: number;
}

export interface SaveData {
  schemaVersion: number;
  completedMissions: Record<string, number>; // missionId -> best stars (1..3)
  bestEnergyKwh: Record<string, number>; // missionId -> lowest kWh
  seenConcepts: string[];
  tutorialCompleted: boolean;
  lastMissionId: string;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    missionId: string;
    energyKwh: number;
    isFlooding: boolean;
    batchComplete: boolean;
    params: SimParams;
    ports: Array<{ name: string; avgPurity: number; collectedLiters: number; targetMet: boolean }>;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  setParams(partial: Partial<SimParams>): void;
  loadMission(missionId: string): void;
  flushFlasks(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
