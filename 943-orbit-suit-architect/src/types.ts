export type LayerId = 'mylar' | 'kevlar' | 'sublimator' | 'aerogel';

export type OrbitPhaseKind = 'sun' | 'flare' | 'eclipse';

export type ScreenState = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export interface LayerSpec {
  id: LayerId;
  name: string;
  shortName: string;
  icon: string;
  colorHex: string;
  colorNum: number;
  effectLabel: string;
  description: string;
  conceptId: string;
}

export interface ConceptCard {
  id: string;
  tag: string;
  title: string;
  body: string;
  realWorldFact: string;
}

export interface TimelineSegment {
  kind: OrbitPhaseKind;
  durationSec: number;
  externalTempC: number;
  sunIntensity: number;
  debrisCount?: number;
  label: string;
}

export interface MissionConfig {
  id: number;
  code: string;
  name: string;
  subtitle: string;
  patchName: string;
  unlockedLayers: LayerId[];
  timeline: TimelineSegment[];
  introConceptId: string;
  hasThermalExpansion?: boolean;
  isTutorial?: boolean;
}

export interface DebrisEvent {
  id: number;
  timeSec: number;
  resolved: boolean;
  blocked: boolean;
}

export interface SimState {
  screen: ScreenState;
  missionId: number;
  elapsedSec: number;
  totalDurationSec: number;
  progress: number; // 0..1
  internalTempC: number;
  externalTempC: number;
  sunIntensity: number;
  phaseKind: OrbitPhaseKind;
  phaseLabel: string;
  layers: LayerId[];
  maxLayers: number;
  bodyHeatW: number;
  solarHeatW: number;
  radiativeLossW: number;
  coolingW: number;
  netHeatW: number;
  thermalStability: number; // 0..100
  suitIntegrity: number; // 0..100
  targetHoldSec: number;
  score: number;
  timeScale: number;
  tutorialStep: number;
  debrisQueue: DebrisEvent[];
  lastImpactAt: number;
  lastImpactBlocked: boolean;
  expansionStressActive: boolean;
  failReason: string;
}

export interface SaveData {
  schemaVersion: number;
  unlockedMissionIds: number[];
  earnedPatchIds: number[];
  bestScores: Record<number, number>;
  seenConcepts: string[];
  tutorialDone: boolean;
}

export interface GameHandle {
  state: {
    screen: string;
    score: number;
    lives: number;
    missionId: number;
    internalTempC: number;
    externalTempC: number;
    layers: LayerId[];
    suitIntegrity: number;
    thermalStability: number;
    progress: number;
    player: { x: number; y: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMission(missionId: number): void;
  addLayer(layerId: LayerId): boolean;
  removeLayer(index: number): boolean;
  dismissModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
