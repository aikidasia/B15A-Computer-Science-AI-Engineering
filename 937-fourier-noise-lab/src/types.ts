export type ViewMode = 'dual' | 'time' | 'freq';

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface FilterState {
  notchEnabled: boolean;
  notchFreq: number; // Hz (20 - 500)
  notchQ: number; // Quality factor (0.5 - 20)

  lowPassEnabled: boolean;
  lowPassFreq: number; // Hz (300 - 12000)

  highPassEnabled: boolean;
  highPassFreq: number; // Hz (20 - 1500)

  ancEnabled: boolean;
  ancPhaseDeg: number; // 0 - 360 (180 = exact phase inversion)
  ancGain: number; // 0 - 1.5 (1.0 = exact amplitude match)

  signalMonitorOn: boolean; // Listen to live audio feed
}

export interface InterferenceProfile {
  hum60Hz: number; // 0..1 amplitude of 60Hz power grid hum
  highFreqHiss: number; // 0..1 amplitude of >2800Hz static hiss
  cabinRoar: number; // 0..1 amplitude of low-freq cabin engine roar (ANC target)
  humFreq?: number; // default 60Hz
}

export interface MissionConfig {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  realWorldContext: string;
  briefing: string;
  objectiveSummary: string;
  signalType: 'studio_melody' | 'sensor_chime' | 'acoustic_pad' | 'space_beacon' | 'master_studio';
  signalBandHz: [number, number]; // Useful clean signal frequency range
  interference: InterferenceProfile;
  availableTools: {
    notch: boolean;
    lowPass: boolean;
    highPass: boolean;
    anc: boolean;
  };
  /** Concept IDs to auto-popup when entering this mission for the first time */
  introConceptIds: string[];
  /** Target thresholds for passing */
  passCriteria: {
    minClarity: number; // 0..100
    minIntegrity: number; // 0..100
    maxNoiseRemaining: number; // 0..100
  };
  crestTitle: string;
  crestSkill: string;
  crestBadgeColor: string;
  hint: string;
}

export interface SignalMetrics {
  clarity: number; // 0..100 overall clean signal score
  signalIntegrity: number; // 0..100 how much of the desired acoustic signal is preserved
  noiseReductionDb: number; // 0..36 dB of interference removed
  noiseRemaining: number; // 0..100 % of original interference still audible
  humLevel: number; // 0..1 remaining 60Hz hum
  hissLevel: number; // 0..1 remaining high-freq hiss
  roarLevel: number; // 0..1 remaining cabin roar
  overCutWarning: boolean; // True when player is destroying too much desired signal
  missionPassed: boolean;
  holdProgress: number; // 0..1 stability lock progress (holds clean signal for ~1.5s)
}

export interface ConceptCard {
  id: string;
  title: string;
  subtitle: string;
  plainDefinition: string;
  howItWorks: string;
  realWorldExample: string;
  diagramType: 'time_vs_freq' | 'notch_60hz' | 'low_high_pass' | 'anc_phase' | 'overcut';
  keyTerm: string;
}

export interface TutorialStep {
  id: string;
  title: string;
  instruction: string;
  targetSelector?: string;
  checkComplete?: (state: {
    viewMode: ViewMode;
    filters: FilterState;
    metrics: SignalMetrics;
  }) => boolean;
}

export interface MissionRecord {
  completed: boolean;
  bestClarity: number;
  bestIntegrity: number;
  earnedAt: string;
}

export interface SaveData {
  schemaVersion: number;
  currentMissionIndex: number;
  completedTutorial: boolean;
  seenConcepts: string[];
  missions: Record<string, MissionRecord>;
  totalScore: number;
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    score: number;
    missionIndex: number;
    missionId: string;
    viewMode: ViewMode;
    clarity: number;
    integrity: number;
    noiseRemaining: number;
    overCutWarning: boolean;
    tutorialActive: boolean;
    conceptModalOpen: boolean;
    certificateOpen: boolean;
    filters: FilterState;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setFilter(patch: Partial<FilterState>): void;
  selectMission(index: number): void;
  setViewMode(mode: ViewMode): void;
  startLab(): void;
  dismissModals(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
