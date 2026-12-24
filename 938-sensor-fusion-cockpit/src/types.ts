export type WeatherType = 'sunny' | 'rain' | 'fog' | 'blizzard';

export type GameScreen = 'title' | 'briefing' | 'playing' | 'debrief';

export type ActorKind = 'pedestrian' | 'cyclist' | 'car';

export interface SensorWeights {
  camera: number;  // 0..100
  radar: number;   // 0..100
  lidar: number;   // 0..100
  kalman: number;  // 0..100 (smoothing / prediction stability)
}

export interface SensorWeatherProfile {
  /** 0..1 effective visibility / signal clarity in this weather */
  clarity: number;
  /** 0..1 false-positive ghost noise rate in this weather */
  ghostNoise: number;
  /** Short plain-English status label for HUD */
  statusLabel: string;
  /** 'good' | 'warn' | 'bad' */
  health: 'good' | 'warn' | 'bad';
}

export interface ScenarioConfig {
  id: WeatherType;
  index: number;
  title: string;
  shortTitle: string;
  weatherLabel: string;
  durationSec: number;
  isTutorial: boolean;
  /** Plain-English briefing for K-12 students & parents */
  briefingHeadline: string;
  briefingBody: string;
  realWorldNote: string;
  recommendedHint: string;
  /** Initial slider positions when scenario begins */
  initialWeights: SensorWeights;
  /** Target optimal ranges (for helpful HUD feedback & scoring balance) */
  sensors: {
    camera: SensorWeatherProfile;
    radar: SensorWeatherProfile;
    lidar: SensorWeatherProfile;
  };
  /** Ideal kalman smoothing sweet spot (0..100) */
  idealKalman: number;
  spawnIntervalSec: number;
  maxActors: number;
  takeaway: string;
}

export interface TutorialStep {
  id: string;
  stepNumber: number;
  title: string;
  instruction: string;
  conceptTermId: string;
  highlightSlider: 'camera' | 'radar' | 'lidar' | 'kalman';
  checkComplete: (w: SensorWeights) => boolean;
  successText: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  badgeColor: string;
  plainDefinition: string;
  analogy: string;
  inGameTip: string;
}

export interface TelemetrySnapshot {
  screen: GameScreen;
  scenarioId: WeatherType;
  scenarioIndex: number;
  elapsedSec: number;
  durationSec: number;
  safetyScore: number;      // 0..100
  efficiencyScore: number;  // 0..100
  avgUncertaintyPx: number; // lower is tighter lock
  phantomBrakes: number;
  nearMisses: number;
  cleanTracks: number;
  egoSpeedKmh: number;
  egoStatus: 'CRUISING' | 'YIELDING' | 'PHANTOM BRAKE' | 'NEAR MISS';
  trafficLight: 'GREEN' | 'YELLOW' | 'RED';
  tutorialStepIndex: number;
  tutorialComplete: boolean;
  weights: SensorWeights;
  activeActors: number;
  activeGhosts: number;
}

export interface AlertEvent {
  kind: 'phantom' | 'nearmiss' | 'lock' | 'info';
  title: string;
  detail: string;
}

export interface GameHandle {
  state: {
    screen: string;
    score: number;
    safetyScore: number;
    efficiencyScore: number;
    scenario: WeatherType;
    tutorialStep: number;
    phantomBrakes: number;
    nearMisses: number;
    lives: number;
    player: { x: number; y: number; speedKmh: number; status: string };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startScenario(id?: WeatherType): void;
  setWeights(partial: Partial<SensorWeights>): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
