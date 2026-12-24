export type ScreenState = 'title' | 'playing' | 'gameover';

export type WeatherKind = 'mild' | 'sunny' | 'heatwave' | 'chilly' | 'frost' | 'storm';

export interface WeatherWaveDef {
  id: number;
  name: string;
  kind: WeatherKind;
  outdoorTempC: number;
  outdoorSwingC: number;
  targetIndoorC: number;
  durationSec: number;
  hint: string;
}

export interface UpgradeDef {
  id: string;
  name: string;
  cost: number;
  shortEffect: string;
  realWorldNote: string;
}

export interface ConceptDef {
  id: string;
  title: string;
  body: string;
  realWorld: string;
}

export interface TutorialStepDef {
  id: number;
  title: string;
  text: string;
  highlight?: 'evaporator' | 'compressor' | 'condenser' | 'valve' | 'defrost' | 'all';
}

export interface ControlInputs {
  compressorPressure: number; // 15..100
  valveOpening: number;       // 15..100
  evapFan: number;            // 15..100
  condFan: number;            // 15..100
}

export interface ThermoState {
  controls: ControlInputs;
  outdoorTempC: number;
  indoorTempC: number;
  targetIndoorC: number;
  evapTempC: number;
  condTempC: number;
  highPressureBar: number;
  lowPressureBar: number;
  flowRate: number;
  coolingPowerKw: number;
  electricalPowerKw: number;
  cop: number;
  frostSegments: [number, number, number, number]; // 0..1 each
  frostLevel: number;         // 0..100
  overheatLevel: number;      // 0..100
  systemStress: number;       // 0..100
  waveIndex: number;
  waveNumber: number;
  waveTimeLeft: number;
  waveName: string;
  weatherKind: WeatherKind;
  greenPoints: number;
  score: number;
  highScore: number;
  ownedUpgrades: string[];
  isDefrosting: boolean;
  failureReason: string;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    player: {
      cop: number;
      greenPoints: number;
      frostLevel: number;
      systemStress: number;
      waveNumber: number;
    };
    thermo: ThermoState;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  setControls(partial: Partial<ControlInputs>): void;
  triggerFrostTest?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
