export type GameScreen = 'title' | 'playing' | 'gameover';

export type GameMode = 'tutorial' | 'challenge' | 'sandbox';

/**
 * The 4 thermodynamic phases of the Carnot Cycle:
 * 0: Isothermal Expansion (Hot Reservoir, Q_in > 0, V increases)
 * 1: Adiabatic Expansion (Insulated, Q = 0, T drops to T_cold, V increases)
 * 2: Isothermal Compression (Cold Sink, Q_out > 0, V decreases)
 * 3: Adiabatic Compression (Insulated, Q = 0, T rises to T_hot, V decreases)
 */
export type CarnotPhaseIndex = 0 | 1 | 2 | 3;

export interface PVPoint {
  v: number; // Volume in Liters
  p: number; // Pressure in kPa
  t: number; // Temperature in Kelvin
  phase: CarnotPhaseIndex;
}

export interface GasParticle {
  x: number; // Normalized [0, 1] inside cylinder width
  y: number; // Normalized [0, 1] inside gas chamber height
  vx: number;
  vy: number;
  radius: number;
}

export interface SteamPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface ValveLeakState {
  active: boolean;
  valve: 'intake' | 'exhaust';
  severity: number; // 0..1 pressure bleed intensity
  cooldown: number; // seconds until next possible leak
  tightenFlash: number; // visual confirmation timer
  leaksFixedTotal: number;
}

export interface CycleMetrics {
  qIn: number; // Heat absorbed from hot reservoir (J)
  qOut: number; // Heat rejected to cold sink (J)
  qRecovered: number; // Waste heat captured by cogeneration (J)
  netWork: number; // Net mechanical work = integral(P dV) (J)
  engineEfficiency: number; // W / Q_in (0..1)
  carnotLimit: number; // 1 - T_cold / T_hot (0..1)
  plantEfficiency: number; // (W + Q_recovered) / Q_in (0..1)
  hadLeakThisCycle: boolean;
}

export interface DialogueCard {
  id: string;
  speaker: string;
  title: string;
  body: string;
  term?: {
    word: string;
    definition: string;
  };
  tip?: string;
  buttonLabel?: string;
}

export interface GlossaryEntry {
  term: string;
  formula?: string;
  plainDefinition: string;
  realWorldExample: string;
}

export interface ChallengeMission {
  id: string;
  number: number;
  title: string;
  context: string;
  objectiveText: string;
  check: (state: SimStateSnapshot) => boolean;
  rewardText: string;
}

export interface SimStateSnapshot {
  tHot: number;
  tCold: number;
  cogeneration: boolean;
  lastCycle: CycleMetrics | null;
  cyclesCompleted: number;
  totalNetWork: number;
  cleanCyclesStreak: number;
  leaksFixedTotal: number;
}

export interface LayoutRects {
  isPortrait: boolean;
  width: number;
  height: number;
  pistonPane: { x: number; y: number; w: number; h: number };
  pvPane: { x: number; y: number; w: number; h: number };
  // Interactive hitboxes in canvas CSS coordinates
  pistonHandle: { x: number; y: number; w: number; h: number; minY: number; maxY: number };
  pvDot: { x: number; y: number; r: number };
  pvPlot: { x: number; y: number; w: number; h: number };
  intakeValve: { x: number; y: number; r: number };
  exhaustValve: { x: number; y: number; r: number };
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    mode: GameMode;
    score: number;
    lives: number;
    phase: CarnotPhaseIndex;
    phaseProgress: number;
    tHot: number;
    tCold: number;
    pressure: number;
    volume: number;
    temperature: number;
    carnotLimit: number;
    engineEfficiency: number;
    plantEfficiency: number;
    cogeneration: boolean;
    leakActive: boolean;
    cyclesCompleted: number;
    tutorialStep: number;
    missionIndex: number;
    dialogueOpen: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLab(mode?: GameMode): void;
  dismissDialogue(): void;
  advancePhase(amount?: number): void;
  tightenSeal(): void;
  setTemperatures(tHot: number, tCold: number): void;
  setCogeneration(enabled: boolean): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
