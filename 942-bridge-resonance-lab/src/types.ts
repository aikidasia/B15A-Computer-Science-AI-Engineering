export type GameScreen = 'title' | 'playing' | 'gameover';

export type ConceptId =
  | 'natural-frequency'
  | 'vortex-shedding'
  | 'aeroelastic-flutter'
  | 'structural-damping'
  | 'active-tuning';

export interface ConceptEntry {
  id: ConceptId;
  kicker: string;
  title: string;
  explanation: string;
  realWorld: string;
}

export interface BridgeControlState {
  /** 0..100 slider controlling deck stiffness (maps to natural frequency Hz) */
  stiffness: number;
  /** 0..100 slider controlling truss aerodynamic wind-vent slot opening */
  vents: number;
  /** 0..100 slider controlling hydraulic damper energy absorption */
  dampers: number;
  /** Sandbox-only manual wind speed in mph (15..95) */
  sandboxWindMph: number;
}

export interface SimulationTelemetry {
  windMph: number;
  vortexFreqHz: number;
  naturalFreqHz: number;
  freqSeparationHz: number;
  /** 0 (safe separation) to 1 (exact resonant lock) */
  resonanceProximity: number;
  /** Instantaneous normalized deck displacement (-1..1+) */
  displacement: number;
  /** Smoothly tracked oscillation amplitude (0..1+) */
  amplitude: number;
  /** Torsional twist angle in radians */
  twistRad: number;
  /** 0..100 structural stress (100 = failure) */
  stress: number;
  /** Current stable seconds accumulated */
  stableSeconds: number;
  /** Target stable seconds to pass scenario (0 in sandbox) */
  targetSeconds: number;
  /** True when amplitude is below safe threshold and not in resonance danger */
  isStable: boolean;
  /** True when in active resonance warning state */
  isDanger: boolean;
  /** True when bridge has structurally failed */
  failed: boolean;
  /** Elapsed scenario time in seconds */
  elapsed: number;
  /** Damping ratio zeta */
  dampingRatio: number;
}

export interface TutorialStep {
  id: string;
  highlightControl: 'stiffness' | 'vents' | 'dampers' | null;
  conceptToTrigger?: ConceptId;
  mentorTitle: string;
  mentorPrompt: string;
  checkComplete: (controls: BridgeControlState, telemetry: SimulationTelemetry) => boolean;
}

export interface ScenarioConfig {
  id: string;
  index: number;
  kicker: string;
  name: string;
  shortDesc: string;
  targetSeconds: number;
  isTutorial?: boolean;
  isSandbox?: boolean;
  initialControls: {
    stiffness: number;
    vents: number;
    dampers: number;
  };
  /** Returns wind speed (mph) as a function of elapsed scenario time */
  windProfile: (elapsed: number, sandboxWindMph: number) => number;
  /** Concept popup shown when starting this scenario (if not yet seen) */
  introConcept?: ConceptId;
  /** Mentor tip displayed in the guidance strip */
  mentorTip: string;
  /** Success summary shown when passing */
  successSummary: string;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    scenarioId: string;
    scenarioIndex: number;
    completedScenarios: number;
    paused: boolean;
    controls: BridgeControlState;
    telemetry: SimulationTelemetry;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  loadScenario(index: number): void;
  setControls(partial: Partial<BridgeControlState>): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
