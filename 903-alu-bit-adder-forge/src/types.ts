export type ScreenState = 'title' | 'playing' | 'gameover';

export type StageMode =
  | 'half-adder'
  | 'full-adder'
  | 'ripple-8bit'
  | 'twos-complement'
  | 'overflow-hazard'
  | 'orbital-finale';

export type PinDirection = 'out' | 'in' | 'power-out' | 'power-in';

export interface PinDef {
  id: string;
  label: string;
  /** Normalized board coordinates [0..1] */
  nx: number;
  ny: number;
  dir: PinDirection;
  color?: number;
  lane?: number;
}

export interface WireSpec {
  from: string;
  to: string;
  hint: string;
  isPower?: boolean;
}

export interface PlacedWire {
  from: string;
  to: string;
  isPower?: boolean;
}

export interface ConceptCard {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  exampleHtml: string;
  ctaLabel?: string;
}

export interface TelemetryFlags {
  zero: boolean;
  negative: boolean;
  carry: boolean;
  overflow: boolean;
}

export interface StageConfig {
  index: number; // 1..6
  mode: StageMode;
  name: string;
  rocketStageLabel: string;
  orbitPercent: number;
  timeLimitSec: number; // 0 = untimed
  concept: ConceptCard;
  goalSummary: string;
}

export interface SaveData {
  schemaVersion: number;
  highestStage: number;
  highScore: number;
  unlockedConcepts: string[];
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    stage: number;
    stageName: string;
    phase: 'wiring' | 'testing' | 'complete';
    wiresPlaced: number;
    wiresRequired: number;
    powerOutageActive: boolean;
    flags: TelemetryFlags;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  jumpToStage(stageIndex: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
