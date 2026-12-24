export type ScreenMode = 'title' | 'playing' | 'gameover';

export type SeasonName = 'Spring' | 'Summer' | 'Autumn' | 'Winter';

export type FlowState = 'optimal' | 'blocking' | 'spilling' | 'feathered';

export type ConceptId =
  | 'welcome_betz'
  | 'air_blockage'
  | 'r2_v3_scaling'
  | 'storm_feathering';

export interface SiteConfig {
  id: number;
  name: string;
  subtitle: string;
  bgKey: string;
  bgPath: string;
  isOffshore: boolean;
  /** Target Annual MWh needed to unlock the next coastal site */
  targetMWh: number;
  /** Min and max rotor diameter allowed at this site (meters) */
  minDiameter: number;
  maxDiameter: number;
  /** Structural gale speed above which unfeathered operation stresses the gearbox */
  safeGaleLimit: number;
  /** Base seasonal wind speeds [Spring, Summer, Autumn, Winter] in m/s */
  seasonBaseWind: [number, number, number, number];
  /** Peak storm gust speed in m/s */
  peakGustWind: number;
  /** Whether glowing optimal pitch guide arrows are shown */
  showPitchGuides: boolean;
  /** Real-world engineering note */
  engineeringNote: string;
}

export interface TurbineControls {
  /** User-selected blade pitch angle in degrees (0 = flat blockage, 90 = fully feathered) */
  pitchDeg: number;
  /** Rotor diameter in meters (2 * R) */
  diameterM: number;
  /** Wind speed (m/s) above which storm auto-feathering engages */
  cutOutSpeed: number;
  /** Manual feather override toggle */
  manualFeather: boolean;
}

export interface SimState {
  screen: ScreenMode;
  paused: boolean;
  simSpeed: 1 | 2;
  siteIndex: number;
  /** Day of year from 0 to 365 */
  dayOfYear: number;
  yearNumber: number;
  season: SeasonName;
  /** Current wind speed in m/s */
  windSpeed: number;
  /** Upcoming wind trend text */
  forecastText: string;
  /** Whether a gale is currently active */
  isStorm: boolean;
  /** Whether blades are currently feathered (auto or manual) */
  isFeathered: boolean;
  /** Actual animated blade pitch in degrees (smoothly slews to 88° when feathered) */
  effectivePitchDeg: number;
  /** Optimal pitch angle for the current wind speed */
  optimalPitchDeg: number;
  /** Axial induction factor a in [0, 0.7] */
  inductionFactor: number;
  /** Power coefficient Cp in [0, 0.593] */
  cp: number;
  /** Aerodynamic flow classification */
  flowState: FlowState;
  /** Current electrical power output in MW */
  powerMW: number;
  /** Swept area in m^2 */
  sweptAreaM2: number;
  /** Rotor angular speed in RPM */
  rpm: number;
  /** Rotor visual rotation angle in radians */
  rotorAngleRad: number;
  /** Accumulated annual energy in MWh for current year */
  annualMWh: number;
  /** Cumulative score (total MWh generated across session) */
  totalMWh: number;
  /** Gearbox structural health (0..100) */
  gearboxHealth: number;
  /** Instantaneous gearbox stress (0..100) */
  gearboxStress: number;
  /** Remaining repair downtime seconds if gearbox tripped */
  repairTimer: number;
  /** Active tutorial step index (0..3, or -1 if complete) */
  tutorialStep: number;
  /** Controls */
  controls: TurbineControls;
}

export interface SaveData {
  schemaVersion: number;
  unlockedSites: number[];
  bestMWhBySite: Record<number, number>;
  seenConcepts: ConceptId[];
  tutorialCompleted: boolean;
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    score: number;
    lives: number;
    player: {
      pitchDeg: number;
      diameterM: number;
      cutOutSpeed: number;
      powerMW: number;
      cpPercent: number;
      annualMWh: number;
      gearboxHealth: number;
      siteIndex: number;
      isFeathered: boolean;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setControls(partial: Partial<TurbineControls>): void;
  setSite(siteIndex: number): void;
  triggerStormTest?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
