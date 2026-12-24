import EventEmitter from 'eventemitter3';
import { STAGES, TUTORIAL_STEPS, EXPLANATION_POPUPS } from './content';
import type {
  ActiveEvent,
  EventType,
  OperatingMode,
  Particle,
  SaveData,
  SimulationState,
  StageConfig,
} from './types';

export interface SimEvents {
  sfx: (key: 'optimal' | 'valve' | 'toggle' | 'backwash' | 'alert' | 'ui' | 'complete') => void;
  stageComplete: (stageIndex: number) => void;
  stateChanged: () => void;
  saveNeeded: () => void;
  floatingText: (x: number, y: number, text: string, color: string) => void;
}

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestScore: 0,
  unlockedStage: 0,
  bestEnergyByStage: {},
  seenPopups: [],
  tutorialCompleted: false,
};

// Schematic logical coordinates (1000 x 540)
export const SCHEMATIC_W = 1000;
export const SCHEMATIC_H = 540;

export class DesalinationSimulation {
  public readonly events = new EventEmitter<SimEvents>();
  public state: SimulationState;
  public particles: Particle[] = [];
  public pumpAngle = 0;
  public erxAngle = 0;
  public valveAngle = 0;
  public time = 0;
  public tutorialCompleted = false;

  private rngState = 1337;
  private wasOptimal = false;
  private firstFoulingShown = false;

  constructor() {
    this.state = this.createInitialState(0, DEFAULT_SAVE);
    this.initParticles();
  }

  private rand(): number {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 0xffffffff;
  }

  private createInitialState(stageIndex: number, save: SaveData): SimulationState {
    const stage = STAGES[stageIndex] ?? STAGES[0];
    const baseOsmotic = this.calcBaseOsmotic(stage.baseSalinity);
    return {
      screen: 'title',
      stageIndex: stage.id,
      paused: false,

      feedValve: 65,
      pumpPressure: 22,
      erxEnabled: true,
      backwashActive: false,
      backwashTimer: 0,

      feedSalinity: stage.baseSalinity,
      osmoticThreshold: baseOsmotic,
      effectiveThreshold: baseOsmotic,
      netDrivingPressure: 22 - baseOsmotic,
      membraneFouling: 4,
      pureWaterFlow: 0,
      totalYield: 0,
      targetYield: stage.targetYield,
      energyPerM3: 2.5,
      avgEnergyPerM3: 2.5,
      totalEnergyKwh: 0,
      operatingMode: 'optimal',
      optimalStreakSec: 0,
      optimalTimeSec: 0,
      shiftTimeSec: 0,

      score: 0,
      eventsResolved: 0,
      activeEvent: null,
      nextEventTimer: stage.eventIntervalSec,

      tutorialActive: false,
      tutorialStepIndex: 0,
      tutorialStepTimer: 0,
      activePopup: null,
      seenPopups: [...save.seenPopups],
      glossaryOpen: false,

      optimalFlashTimer: 0,
      eventFlashTimer: 0,
      statusBanner: '',
      statusBannerTone: 'neutral',
      statusBannerTimer: 0,

      bestScore: save.bestScore,
      unlockedStage: save.unlockedStage,
      bestEnergyByStage: { ...save.bestEnergyByStage },
    };
  }

  public hydrateSave(raw: Partial<SaveData> | null | undefined): void {
    if (!raw || typeof raw !== 'object') return;
    this.state.bestScore = Number.isFinite(raw.bestScore) ? Math.max(0, raw.bestScore!) : 0;
    this.state.unlockedStage = Number.isFinite(raw.unlockedStage)
      ? Math.max(0, Math.min(STAGES.length - 1, Math.floor(raw.unlockedStage!)))
      : 0;
    if (raw.bestEnergyByStage && typeof raw.bestEnergyByStage === 'object') {
      const cleaned: Record<number, number> = {};
      for (const [k, v] of Object.entries(raw.bestEnergyByStage)) {
        const idx = Number(k);
        if (Number.isInteger(idx) && Number.isFinite(v) && v > 0) {
          cleaned[idx] = v;
        }
      }
      this.state.bestEnergyByStage = cleaned;
    }
    if (Array.isArray(raw.seenPopups)) {
      this.state.seenPopups = raw.seenPopups.filter((x): x is string => typeof x === 'string');
    }
    this.tutorialCompleted = Boolean(raw.tutorialCompleted);
    this.events.emit('stateChanged');
  }

  public buildSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      bestScore: Math.round(Math.max(this.state.bestScore, this.state.score)),
      unlockedStage: this.state.unlockedStage,
      bestEnergyByStage: { ...this.state.bestEnergyByStage },
      seenPopups: [...this.state.seenPopups],
      tutorialCompleted: this.tutorialCompleted,
    };
  }

  public getStage(): StageConfig {
    return STAGES[this.state.stageIndex] ?? STAGES[0];
  }

  private calcBaseOsmotic(salinityGPerL: number): number {
    // Realistic RO approximation: ~0.78 bar per g/L NaCl (~27.3 bar at 35 g/L seawater)
    return Math.round(salinityGPerL * 0.78 * 10) / 10;
  }

  public startStage(stageIndex: number, forceTutorial = false): void {
    const idx = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
    const stage = STAGES[idx];
    const s = this.state;
    s.screen = 'playing';
    s.stageIndex = idx;
    s.paused = false;
    s.glossaryOpen = false;
    s.activePopup = null;
    s.activeEvent = null;

    s.feedSalinity = stage.baseSalinity;
    s.osmoticThreshold = this.calcBaseOsmotic(stage.baseSalinity);
    s.membraneFouling = 0;
    s.totalYield = 0;
    s.targetYield = stage.targetYield;
    s.totalEnergyKwh = 0;
    s.avgEnergyPerM3 = stage.targetEnergyKwh;
    s.optimalStreakSec = 0;
    s.optimalTimeSec = 0;
    s.shiftTimeSec = 0;
    s.score = 0;
    s.eventsResolved = 0;
    s.backwashActive = false;
    s.backwashTimer = 0;
    s.nextEventTimer = stage.eventIntervalSec;
    s.optimalFlashTimer = 0;
    s.eventFlashTimer = 0;
    s.statusBanner = '';
    s.statusBannerTimer = 0;
    this.wasOptimal = false;
    this.firstFoulingShown = s.seenPopups.includes('first_fouling');

    // Dry-run tutorial on Stage 0 if not yet completed or explicitly requested
    const runTutorial = idx === 0 && (forceTutorial || !this.tutorialCompleted);
    s.tutorialActive = runTutorial;
    s.tutorialStepIndex = 0;
    s.tutorialStepTimer = 0;

    if (runTutorial) {
      // Start in natural osmosis demonstration state!
      s.feedValve = 25;
      s.pumpPressure = 4; // Below ~11 bar threshold -> shows natural osmosis!
      s.erxEnabled = false;
    } else {
      // Start ready to tune
      s.feedValve = 55;
      s.pumpPressure = Math.max(6, Math.round(s.osmoticThreshold - 4));
      s.erxEnabled = idx > 0;
      if (stage.introPopupId && EXPLANATION_POPUPS[stage.introPopupId]) {
        this.showPopup(stage.introPopupId, true);
      }
    }

    this.recomputeMetrics(0);
    this.initParticles();
    this.events.emit('stateChanged');
  }

  public startTitleDemo(): void {
    const s = this.state;
    s.screen = 'title';
    s.stageIndex = 0;
    s.feedSalinity = 28;
    s.osmoticThreshold = this.calcBaseOsmotic(28);
    s.feedValve = 75;
    s.pumpPressure = 34;
    s.erxEnabled = true;
    s.membraneFouling = 8;
    s.backwashActive = false;
    s.activeEvent = null;
    s.activePopup = null;
    s.tutorialActive = false;
    this.recomputeMetrics(0);
    this.initParticles();
    this.events.emit('stateChanged');
  }

  public setFeedValve(val: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(val)));
    if (clamped !== this.state.feedValve) {
      this.state.feedValve = clamped;
      this.events.emit('sfx', 'valve');
      this.recomputeMetrics(0);
      this.checkTutorialProgress();
      this.events.emit('stateChanged');
    }
  }

  public setPumpPressure(val: number): void {
    const clamped = Math.max(0, Math.min(80, Math.round(val)));
    if (clamped !== this.state.pumpPressure) {
      this.state.pumpPressure = clamped;
      this.recomputeMetrics(0);
      this.checkTutorialProgress();
      this.events.emit('stateChanged');
    }
  }

  public toggleErx(forceValue?: boolean): void {
    const next = typeof forceValue === 'boolean' ? forceValue : !this.state.erxEnabled;
    if (next !== this.state.erxEnabled) {
      this.state.erxEnabled = next;
      this.events.emit('sfx', 'toggle');
      if (this.state.activeEvent?.type === 'erx_trip' && next) {
        this.resolveActiveEvent('ERX Loop Restored! +120 pts');
      }
      this.recomputeMetrics(0);
      this.checkTutorialProgress();
      this.events.emit('stateChanged');
    }
  }

  public triggerBackwash(): void {
    const s = this.state;
    if (s.backwashActive || s.screen !== 'playing') return;
    s.backwashActive = true;
    s.backwashTimer = 3.2;
    this.events.emit('sfx', 'backwash');
    this.setBanner('BACKWASH FLUSHING MEMBRANE PORES...', 'neutral', 3.2);
    this.events.emit('floatingText', 525, 210, 'BACKWASHING!', '#38bdf8');
    if (s.activeEvent?.type === 'fouling_surge') {
      this.resolveActiveEvent('Fouling Surge Cleared! +120 pts');
    }
    this.checkTutorialProgress();
    this.events.emit('stateChanged');
  }

  public advanceTutorialStep(): void {
    const s = this.state;
    if (!s.tutorialActive) return;
    this.events.emit('sfx', 'ui');
    s.tutorialStepIndex += 1;
    s.tutorialStepTimer = 0;

    if (s.tutorialStepIndex === 4) {
      // Step 5 (index 4): Simulate fouling so the player can test Backwash
      s.membraneFouling = 46;
      this.recomputeMetrics(0);
    }

    if (s.tutorialStepIndex >= TUTORIAL_STEPS.length) {
      s.tutorialActive = false;
      this.tutorialCompleted = true;
      s.score += 150;
      this.events.emit('sfx', 'optimal');
      this.setBanner('DRY-RUN COMPLETE! LIVE SHIFT ACTIVE', 'optimal', 4.0);
      this.events.emit('floatingText', 500, 140, 'CERTIFIED OPERATOR! +150', '#4ade80');
      this.events.emit('saveNeeded');
    }
    this.events.emit('stateChanged');
  }

  public skipTutorial(): void {
    const s = this.state;
    if (!s.tutorialActive) return;
    s.tutorialActive = false;
    this.tutorialCompleted = true;
    s.feedValve = 70;
    s.pumpPressure = Math.round(s.osmoticThreshold + 12);
    s.erxEnabled = true;
    s.membraneFouling = 5;
    this.events.emit('sfx', 'ui');
    this.setBanner('TUTORIAL SKIPPED — LIVE SHIFT ACTIVE', 'neutral', 3.0);
    this.recomputeMetrics(0);
    this.events.emit('saveNeeded');
    this.events.emit('stateChanged');
  }

  private checkTutorialProgress(): void {
    const s = this.state;
    if (!s.tutorialActive) return;
    const step = TUTORIAL_STEPS[s.tutorialStepIndex];
    if (!step) return;

    if (step.id === 'tut_valve' && s.feedValve >= 60) {
      this.advanceTutorialStep();
    } else if (step.id === 'tut_pump' && s.operatingMode === 'optimal') {
      this.advanceTutorialStep();
    } else if (step.id === 'tut_erx' && s.erxEnabled) {
      this.advanceTutorialStep();
    } else if (step.id === 'tut_backwash' && s.backwashActive) {
      this.advanceTutorialStep();
    }
  }

  public showPopup(popupId: string, force = false): void {
    const popup = EXPLANATION_POPUPS[popupId];
    if (!popup) return;
    if (!force && this.state.seenPopups.includes(popupId)) return;
    if (!this.state.seenPopups.includes(popupId)) {
      this.state.seenPopups.push(popupId);
    }
    this.state.activePopup = popup;
    this.events.emit('sfx', 'ui');
    this.events.emit('stateChanged');
  }

  public dismissPopup(): void {
    if (!this.state.activePopup) return;
    this.state.activePopup = null;
    this.events.emit('sfx', 'ui');
    this.events.emit('stateChanged');
  }

  public toggleGlossary(open?: boolean): void {
    const next = typeof open === 'boolean' ? open : !this.state.glossaryOpen;
    this.state.glossaryOpen = next;
    this.events.emit('sfx', 'ui');
    this.events.emit('stateChanged');
  }

  public setBanner(
    text: string,
    tone: 'neutral' | 'optimal' | 'warn' | 'alert',
    duration = 3.5,
  ): void {
    this.state.statusBanner = text;
    this.state.statusBannerTone = tone;
    this.state.statusBannerTimer = duration;
  }

  public triggerMaintenanceEvent(forcedType?: EventType): void {
    const s = this.state;
    if (s.screen !== 'playing' || s.activeEvent) return;
    const stage = this.getStage();
    const pool = stage.allowedEvents;
    const chosen: EventType =
      forcedType ?? pool[Math.floor(this.rand() * pool.length)] ?? 'valve_drop';

    let ev: ActiveEvent;
    if (chosen === 'valve_drop') {
      s.pumpPressure = Math.max(4, Math.round(s.pumpPressure - 15));
      s.feedValve = Math.max(25, Math.round(s.feedValve - 22));
      ev = {
        type: 'valve_drop',
        title: 'FAULTY VALVE — PRESSURE DROP',
        shortHint: 'Recalibrate Feed Valve & Pump Pressure into the green zone!',
        timeRemaining: 18,
        duration: 18,
        salinityDelta: 0,
        resolved: false,
      };
      this.showPopup('event_valve_drop');
    } else if (chosen === 'salinity_spike') {
      const spike = 10 + Math.round(this.rand() * 4);
      ev = {
        type: 'salinity_spike',
        title: `TIDAL SALINITY SPIKE (+${spike} g/L)`,
        shortHint: 'Osmotic threshold jumped! Raise Pump Pressure above the amber line.',
        timeRemaining: 18,
        duration: 18,
        salinityDelta: spike,
        resolved: false,
      };
      this.showPopup('event_salinity_spike');
    } else if (chosen === 'fouling_surge') {
      s.membraneFouling = Math.min(82, s.membraneFouling + 32);
      ev = {
        type: 'fouling_surge',
        title: 'MINERAL FOULING SURGE',
        shortHint: 'Membrane clogging fast! Trigger BACKWASH to flush pores.',
        timeRemaining: 16,
        duration: 16,
        salinityDelta: 0,
        resolved: false,
      };
      this.showPopup('event_fouling_surge');
    } else {
      s.erxEnabled = false;
      ev = {
        type: 'erx_trip',
        title: 'PRESSURE EXCHANGER OFFLINE',
        shortHint: 'Re-engage Energy Recovery (ERX) to lower kWh/m³!',
        timeRemaining: 16,
        duration: 16,
        salinityDelta: 0,
        resolved: false,
      };
      this.showPopup('event_erx_trip');
    }

    s.activeEvent = ev;
    s.eventFlashTimer = 1.2;
    this.events.emit('sfx', 'alert');
    this.setBanner(`ALERT: ${ev.title}`, 'alert', 4.5);
    this.recomputeMetrics(0);
    this.events.emit('stateChanged');
  }

  private resolveActiveEvent(message: string): void {
    const s = this.state;
    if (!s.activeEvent || s.activeEvent.resolved) return;
    s.activeEvent.resolved = true;
    s.eventsResolved += 1;
    s.score += 120;
    s.optimalFlashTimer = 1.2;
    this.events.emit('sfx', 'optimal');
    this.setBanner(message, 'optimal', 3.5);
    this.events.emit('floatingText', 525, 130, '+120 RECALIBRATED!', '#4ade80');
    if (s.activeEvent.type !== 'salinity_spike') {
      s.activeEvent = null;
      s.nextEventTimer = this.getStage().eventIntervalSec;
    }
  }

  public step(dt: number): void {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.time += clampedDt;

    const s = this.state;

    // Title screen runs a live ambient demo
    if (s.screen === 'title') {
      this.updateMechanicalVisuals(clampedDt);
      this.updateParticles(clampedDt);
      return;
    }

    if (s.screen !== 'playing' || s.paused || s.activePopup || s.glossaryOpen) {
      return;
    }

    s.shiftTimeSec += clampedDt;
    if (s.optimalFlashTimer > 0) s.optimalFlashTimer = Math.max(0, s.optimalFlashTimer - clampedDt);
    if (s.eventFlashTimer > 0) s.eventFlashTimer = Math.max(0, s.eventFlashTimer - clampedDt);
    if (s.statusBannerTimer > 0) {
      s.statusBannerTimer = Math.max(0, s.statusBannerTimer - clampedDt);
      if (s.statusBannerTimer === 0) s.statusBanner = '';
    }

    // Backwash cycle
    if (s.backwashActive) {
      s.backwashTimer -= clampedDt;
      s.membraneFouling = Math.max(2, s.membraneFouling - 28 * clampedDt);
      if (s.backwashTimer <= 0) {
        s.backwashActive = false;
        s.backwashTimer = 0;
        s.membraneFouling = Math.min(s.membraneFouling, 4);
        this.setBanner('MEMBRANE CLEAN — READY FOR OPTIMAL FLOW', 'optimal', 2.8);
        this.events.emit('sfx', 'optimal');
      }
    }

    // Active maintenance event countdown & resolution check
    if (s.activeEvent) {
      s.activeEvent.timeRemaining -= clampedDt;
      if (
        !s.activeEvent.resolved &&
        (s.activeEvent.type === 'valve_drop' || s.activeEvent.type === 'salinity_spike') &&
        s.operatingMode === 'optimal'
      ) {
        this.resolveActiveEvent('OPTIMAL PRESSURE RESTORED! +120 pts');
      }
      if (s.activeEvent && s.activeEvent.timeRemaining <= 0) {
        s.activeEvent = null;
        s.nextEventTimer = this.getStage().eventIntervalSec;
        this.setBanner('CONDITIONS STABILIZED — CHECK PRESSURE', 'neutral', 3.0);
      }
    } else if (!s.tutorialActive && s.totalYield > s.targetYield * 0.14) {
      s.nextEventTimer -= clampedDt;
      if (s.nextEventTimer <= 0) {
        this.triggerMaintenanceEvent();
      }
    }

    // Compute salinity, threshold, flow, fouling, energy
    this.recomputeMetrics(clampedDt);

    // Tutorial gentle pacing & fouling notice
    if (!s.tutorialActive && !this.firstFoulingShown && s.membraneFouling >= 48) {
      this.firstFoulingShown = true;
      this.showPopup('first_fouling');
    }

    // Check optimal entry chime
    const isOptimalNow = s.operatingMode === 'optimal';
    if (isOptimalNow && !this.wasOptimal) {
      s.optimalFlashTimer = 0.9;
      this.events.emit('sfx', 'optimal');
      if (!s.statusBanner) {
        this.setBanner('OPTIMAL REVERSE OSMOSIS ZONE!', 'optimal', 2.4);
      }
    }
    this.wasOptimal = isOptimalNow;

    // Accumulate yield, energy, score (pause yield completion during tutorial)
    if (!s.backwashActive && s.pureWaterFlow > 0) {
      const producedM3 = (s.pureWaterFlow / 20) * clampedDt; // Scaled for fun 45-75s shifts
      if (!s.tutorialActive || s.totalYield < s.targetYield * 0.15) {
        s.totalYield = Math.min(s.targetYield, s.totalYield + producedM3);
      }
      const energySpent = producedM3 * s.energyPerM3;
      s.totalEnergyKwh += energySpent;
      if (s.totalYield > 0.2) {
        s.avgEnergyPerM3 = s.totalEnergyKwh / s.totalYield;
      }

      if (isOptimalNow) {
        s.optimalTimeSec += clampedDt;
        s.optimalStreakSec += clampedDt;
        const efficiencyMult = s.erxEnabled ? 1.45 : 1.0;
        s.score += producedM3 * 12 * efficiencyMult;
      } else {
        s.optimalStreakSec = 0;
        s.score += producedM3 * 5;
      }
    } else {
      s.optimalStreakSec = 0;
    }

    // Check stage completion
    if (!s.tutorialActive && s.totalYield >= s.targetYield) {
      this.completeStage();
    }

    this.updateMechanicalVisuals(clampedDt);
    this.updateParticles(clampedDt);
  }

  private recomputeMetrics(dt: number): void {
    const s = this.state;
    const stage = this.getStage();

    // Feed salinity with smooth tidal drift + any salinity spike
    const naturalDrift = Math.sin(this.time * 0.35) * 0.6;
    const spike = s.activeEvent ? s.activeEvent.salinityDelta : 0;
    s.feedSalinity = Math.max(5, Math.round((stage.baseSalinity + spike + naturalDrift) * 10) / 10);

    // Base osmotic pressure & fouling resistance
    s.osmoticThreshold = this.calcBaseOsmotic(s.feedSalinity);
    s.effectiveThreshold = Math.round((s.osmoticThreshold + s.membraneFouling * 0.16) * 10) / 10;
    s.netDrivingPressure = Math.round((s.pumpPressure - s.effectiveThreshold) * 10) / 10;

    // Fouling accumulation (not during tutorial steps 0..3 or backwash)
    if (dt > 0 && !s.backwashActive && (!s.tutorialActive || s.tutorialStepIndex >= 4)) {
      const flowFactor = s.feedValve / 100;
      const overPressPenalty = s.netDrivingPressure > 22 ? 1.85 : 1.0;
      const salinityFactor = 0.7 + s.feedSalinity / 40;
      if (s.pumpPressure > 4 && flowFactor > 0.05) {
        s.membraneFouling = Math.min(
          100,
          s.membraneFouling + stage.foulingRate * flowFactor * overPressPenalty * salinityFactor * dt,
        );
      }
    }

    // Operating mode & pure water flow
    const valveFactor = s.feedValve / 100;
    const foulingTransmission = Math.max(0.18, 1 - (s.membraneFouling / 100) * 0.72);

    if (s.backwashActive) {
      s.operatingMode = 'backwash';
      s.pureWaterFlow = 0;
      s.energyPerM3 = 0;
      return;
    }

    if (s.feedValve < 5) {
      s.operatingMode = 'idle';
      s.pureWaterFlow = 0;
      s.energyPerM3 = 0;
      return;
    }

    if (s.netDrivingPressure < -0.5) {
      s.operatingMode = 'natural_osmosis';
      s.pureWaterFlow = 0;
      s.energyPerM3 = 0;
      return;
    }

    // Reverse osmosis active!
    const driving = Math.max(0, s.netDrivingPressure);
    const rawFlow = driving * 2.4 * valveFactor * foulingTransmission;
    s.pureWaterFlow = Math.round(Math.min(72, rawFlow) * 10) / 10;

    // Specific Energy Consumption (kWh/m³)
    // Realistic RO: proportional to Pump Pressure, heavily reduced by ERX (~42% recovery),
    // worsened by fouling, low valve opening, or over-pressurizing.
    const erxFactor = s.erxEnabled ? 0.58 : 1.0;
    const foulingPenalty = 1 + (s.membraneFouling / 100) * 0.65;
    const overPressWaste = driving > 22 ? 1 + (driving - 22) * 0.032 : 1.0;
    const lowFlowOverhead = s.pureWaterFlow < 10 ? 1.35 : 1.0;
    const baseKwh = (0.95 + s.pumpPressure * 0.095) * erxFactor * foulingPenalty * overPressWaste * lowFlowOverhead;
    s.energyPerM3 = Math.round(Math.max(1.2, Math.min(14.5, baseKwh)) * 100) / 100;

    if (s.membraneFouling >= 75) {
      s.operatingMode = 'fouled';
    } else if (driving >= 7 && driving <= 22 && s.feedValve >= 45 && s.membraneFouling < 60) {
      s.operatingMode = 'optimal';
    } else if (driving > 22) {
      s.operatingMode = 'over_pressure';
    } else {
      s.operatingMode = 'sub_optimal';
    }
  }

  private completeStage(): void {
    const s = this.state;
    const stage = this.getStage();
    s.screen = 'stage_complete';
    s.activeEvent = null;

    // Efficiency bonus
    const energyBonus = Math.max(0, Math.round((stage.targetEnergyKwh + 1.8 - s.avgEnergyPerM3) * 140));
    s.score = Math.round(s.score + energyBonus + 200);
    s.bestScore = Math.max(s.bestScore, s.score);

    const prevBestEnergy = s.bestEnergyByStage[s.stageIndex];
    if (!prevBestEnergy || s.avgEnergyPerM3 < prevBestEnergy) {
      s.bestEnergyByStage[s.stageIndex] = Math.round(s.avgEnergyPerM3 * 100) / 100;
    }

    if (s.stageIndex + 1 < STAGES.length && s.unlockedStage < s.stageIndex + 1) {
      s.unlockedStage = s.stageIndex + 1;
    }

    this.events.emit('sfx', 'complete');
    this.events.emit('stageComplete', s.stageIndex);
    this.events.emit('saveNeeded');
    this.events.emit('stateChanged');
  }

  public getGrade(): { letter: string; label: string; color: string } {
    const stage = this.getStage();
    const avg = this.state.avgEnergyPerM3;
    if (avg <= stage.targetEnergyKwh + 0.35) {
      return { letter: 'A+', label: 'Eco-Master Engineer', color: '#4ade80' };
    }
    if (avg <= stage.targetEnergyKwh + 1.1) {
      return { letter: 'A', label: 'High-Efficiency Plant', color: '#38bdf8' };
    }
    if (avg <= stage.targetEnergyKwh + 2.0) {
      return { letter: 'B', label: 'Solid Operation', color: '#fbbf24' };
    }
    return { letter: 'C', label: 'Energy Heavy — Try ERX!', color: '#fb923c' };
  }

  private updateMechanicalVisuals(dt: number): void {
    const s = this.state;
    const pumpSpeed = s.feedValve > 2 ? (s.pumpPressure / 25) * 6.5 : 0.2;
    this.pumpAngle = (this.pumpAngle + pumpSpeed * dt) % (Math.PI * 2);

    const erxSpeed = s.erxEnabled && s.feedValve > 5 && s.pumpPressure > 5 ? (s.pumpPressure / 28) * 7.5 : 0;
    this.erxAngle = (this.erxAngle + erxSpeed * dt) % (Math.PI * 2);

    const targetValveAngle = (s.feedValve / 100) * Math.PI * 1.5;
    this.valveAngle += (targetValveAngle - this.valveAngle) * Math.min(1, dt * 10);
  }

  private initParticles(): void {
    this.particles = [];
    // Intake pipe particles (x: 115..390, y: 245..275)
    for (let i = 0; i < 34; i++) {
      const isSalt = i % 3 === 0;
      this.particles.push({
        x: 115 + this.rand() * 275,
        y: 252 + (this.rand() - 0.5) * 18,
        vx: 0,
        vy: 0,
        kind: isSalt ? 'salt' : 'water',
        region: 'intake',
        phase: this.rand() * Math.PI * 2,
        radius: isSalt ? 3.8 : 3.2,
      });
    }
    // Feed chamber (salty left side of membrane: x: 408..516, y: 185..335)
    for (let i = 0; i < 64; i++) {
      const isSalt = i % 2 === 0;
      this.particles.push({
        x: 412 + this.rand() * 102,
        y: 190 + this.rand() * 140,
        vx: 0,
        vy: 0,
        kind: isSalt ? 'salt' : 'water',
        region: 'feed_chamber',
        phase: this.rand() * Math.PI * 2,
        radius: isSalt ? 4.2 : 3.4,
      });
    }
    // Permeate chamber (clean right side of membrane: x: 534..642, y: 185..335)
    for (let i = 0; i < 42; i++) {
      this.particles.push({
        x: 536 + this.rand() * 104,
        y: 190 + this.rand() * 140,
        vx: 0,
        vy: 0,
        kind: 'water',
        region: 'permeate_chamber',
        phase: this.rand() * Math.PI * 2,
        radius: 3.4,
      });
    }
    // Brine loop particles (bottom path from x: 460, y: 345 -> down 435 -> left to 290 -> right to 650)
    for (let i = 0; i < 30; i++) {
      const isSalt = i % 2 === 0;
      this.particles.push({
        x: 310 + this.rand() * 320,
        y: 432 + (this.rand() - 0.5) * 12,
        vx: 0,
        vy: 0,
        kind: isSalt ? 'salt' : 'water',
        region: 'brine_loop',
        phase: this.rand() * Math.PI * 2,
        radius: isSalt ? 4.0 : 3.0,
      });
    }
    // Clean outlet pipe (x: 650..785, y: 252)
    for (let i = 0; i < 20; i++) {
      this.particles.push({
        x: 655 + this.rand() * 125,
        y: 252 + (this.rand() - 0.5) * 14,
        vx: 0,
        vy: 0,
        kind: 'water',
        region: 'clean_pipe',
        phase: this.rand() * Math.PI * 2,
        radius: 3.3,
      });
    }
  }

  private updateParticles(dt: number): void {
    const s = this.state;
    const flowSpeed = (s.feedValve / 100) * (35 + s.pumpPressure * 2.2);
    const isOsmosis = s.operatingMode === 'natural_osmosis';
    const isBackwash = s.backwashActive;
    const isProducing = s.pureWaterFlow > 0.5;

    for (const p of this.particles) {
      p.phase += dt * 4;

      if (p.region === 'intake') {
        p.x += flowSpeed * dt;
        p.y = 256 + Math.sin(p.phase + p.x * 0.04) * 7;
        if (p.x > 395) p.x = 115;
      } else if (p.region === 'feed_chamber') {
        // Salty side: x in [412, 518]
        const driftX = isBackwash
          ? -55
          : isOsmosis
            ? -20
            : isProducing
              ? 28 + s.netDrivingPressure * 1.9
              : 8;
        p.x += (driftX + Math.cos(p.phase) * 14) * dt;
        p.y += Math.sin(p.phase * 1.35 + p.x * 0.03) * 38 * dt;

        if (p.y < 194) p.y = 194;
        if (p.y > 328) p.y = 328;

        // Membrane interaction at x = 515
        if (p.x >= 515) {
          if (p.kind === 'salt') {
            // Salt ions are BLOCKED by the semi-permeable membrane and recirculate!
            if (p.y > 312) {
              // Exited down to brine; respawn fresh salt ion at feed pipe inlet
              p.x = 414;
              p.y = 220 + this.rand() * 72;
            } else {
              p.x = 508 - this.rand() * 8;
              p.y += 14 * dt;
            }
          } else if (isProducing && !isBackwash) {
            // Pure water squeezes through the membrane!
            p.x = 414 + this.rand() * 20;
            p.y = 198 + this.rand() * 124;
          } else {
            p.x = 514;
          }
        }
        if (p.x < 412) {
          p.x = isBackwash || isOsmosis ? 510 : 412;
        }
      } else if (p.region === 'permeate_chamber') {
        // Clean side: x in [532, 642]
        if (isBackwash) {
          // Strong leftward flush across membrane
          p.x -= 95 * dt;
          if (p.x < 530) p.x = 640;
        } else if (isOsmosis) {
          // Natural osmosis: fresh water drifts LEFT toward the salty side!
          p.x -= 48 * dt;
          if (p.x < 528) p.x = 640;
        } else if (isProducing) {
          // Reverse osmosis: pure water emerges from membrane and flows RIGHT to tank!
          p.x += (35 + s.pureWaterFlow * 1.8) * dt;
          if (p.x > 642) p.x = 532;
        } else {
          p.x += Math.cos(p.phase) * 8 * dt;
        }
        p.y += Math.sin(p.phase * 1.1) * 16 * dt;
        if (p.y < 188) p.y = 188;
        if (p.y > 332) p.y = 332;
      } else if (p.region === 'brine_loop') {
        // Brine flows out from bottom of feed chamber through ERX rotor
        const brineSpeed = s.feedValve > 5 ? 35 + s.pumpPressure * 1.6 : 0;
        p.x += brineSpeed * dt;
        p.y = 432 + Math.sin(p.phase + p.x * 0.05) * 5;
        if (p.x > 665) p.x = 345;
      } else if (p.region === 'clean_pipe') {
        if (isBackwash) {
          p.x -= 85 * dt;
          if (p.x < 655) p.x = 782;
        } else if (isOsmosis) {
          p.x -= 28 * dt;
          if (p.x < 655) p.x = 782;
        } else if (isProducing) {
          p.x += (45 + s.pureWaterFlow * 2.1) * dt;
          if (p.x > 782) p.x = 655;
        }
        p.y = 256 + Math.sin(p.phase + p.x * 0.06) * 5;
      }
    }
  }
}
