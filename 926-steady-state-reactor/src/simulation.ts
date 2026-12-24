import type { ConceptId, ControlSettings, ReactorState } from './types';
import { TUTORIAL_STEPS } from './concepts';

export interface SimCallbacks {
  onConceptTrigger: (id: ConceptId) => void;
  onClogStart: () => void;
  onClogCleared: () => void;
  onPurityTargetHit: () => void;
  onSurgeTriggered: () => void;
  onAlarmTick: () => void;
  onGameOver: (state: ReactorState) => void;
  onTutorialAdvance: (step: number, completedAll: boolean) => void;
}

export function createInitialControls(tutorial: boolean): ControlSettings {
  if (tutorial) {
    return {
      inflow: 250,
      outflow: 180, // Intentional mismatch for Step 1 (Mass Balance)
      catalystTemp: 135,
      coolantFlow: 40,
      ventOpen: false,
      flushingPump: false
    };
  }
  return {
    inflow: 240,
    outflow: 240,
    catalystTemp: 165,
    coolantFlow: 58,
    ventOpen: false,
    flushingPump: false
  };
}

export function createInitialState(highScore = 0, tutorial = true): ReactorState {
  const controls = createInitialControls(tutorial);
  return {
    screen: 'title',
    paused: false,
    tutorialActive: tutorial,
    tutorialStep: 0,
    volume: 6500,
    coreTemp: 132,
    pressure: 2.6,
    purity: 88.5,
    residenceTime: 6500 / controls.outflow,
    massBalanceDelta: controls.inflow - controls.outflow,
    heatGenerated: 190,
    coolingRemoved: 185,
    integrity: 100,
    clogActive: false,
    clogSeverity: 0,
    clogFlushProgress: 0,
    nextClogTimer: 22,
    wasOverheating: false,
    surgeTimer: 0,
    score: 0,
    highScore,
    yieldKg: 0,
    steadyStateSeconds: 0,
    totalSeconds: 0,
    clogsStabilized: 0,
    shiftStage: 1,
    shutdownCause: '',
    shutdownTip: '',
    controls
  };
}

export class ReactorSimulation {
  state: ReactorState;
  private cb: SimCallbacks;
  private seenConcepts = new Set<ConceptId>();
  private purityChimeReady = true;
  private alarmCooldown = 0;
  private stepDoneDelay = 0;
  private scaleUpTimer = 0;

  constructor(cb: SimCallbacks, highScore = 0) {
    this.cb = cb;
    this.state = createInitialState(highScore, true);
  }

  setSeenConcepts(list: ConceptId[]): void {
    this.seenConcepts = new Set(list);
  }

  getSeenConcepts(): ConceptId[] {
    return Array.from(this.seenConcepts);
  }

  reset(withTutorial: boolean, highScore: number): void {
    this.state = createInitialState(highScore, withTutorial);
    this.state.screen = 'playing';
    this.purityChimeReady = true;
    this.alarmCooldown = 0;
    this.stepDoneDelay = 0;
    this.scaleUpTimer = 0;
  }

  private triggerConceptOnce(id: ConceptId): void {
    if (this.seenConcepts.has(id)) return;
    if (this.state.screen !== 'playing') return;
    this.seenConcepts.add(id);
    this.cb.onConceptTrigger(id);
  }

  triggerClogNow(): void {
    const s = this.state;
    if (s.clogActive || s.screen !== 'playing') return;
    s.clogActive = true;
    s.clogSeverity = s.shiftStage === 1 ? 0.76 : s.shiftStage === 2 ? 0.84 : 0.9;
    s.clogFlushProgress = 0;
    this.cb.onClogStart();
    this.triggerConceptOnce('coolant_clog');
  }

  pulseFlushPump(amount = 0.42): void {
    const s = this.state;
    if (!s.clogActive) return;
    s.clogFlushProgress = Math.min(1, s.clogFlushProgress + amount);
    if (s.clogFlushProgress >= 1) {
      this.finishClogClear();
    }
  }

  private finishClogClear(): void {
    const s = this.state;
    s.clogActive = false;
    s.clogSeverity = 0;
    s.clogFlushProgress = 0;
    s.controls.flushingPump = false;
    s.nextClogTimer = Math.max(24, 38 - s.shiftStage * 4);
    this.cb.onClogCleared();
  }

  skipTutorial(): void {
    const s = this.state;
    if (!s.tutorialActive) return;
    s.tutorialActive = false;
    s.tutorialStep = TUTORIAL_STEPS.length;
    s.controls.ventOpen = false;
    s.nextClogTimer = 18;
    this.cb.onTutorialAdvance(s.tutorialStep, true);
  }

  advanceTutorialManual(): void {
    const s = this.state;
    if (!s.tutorialActive) return;
    s.tutorialStep += 1;
    this.stepDoneDelay = 0;
    if (s.tutorialStep >= TUTORIAL_STEPS.length) {
      s.tutorialActive = false;
      s.controls.ventOpen = false;
      s.nextClogTimer = 16;
      this.cb.onTutorialAdvance(s.tutorialStep, true);
    } else {
      this.cb.onTutorialAdvance(s.tutorialStep, false);
    }
  }

  step(dt: number): void {
    const s = this.state;
    if (dt <= 0) return;

    // Gentle idle demo animation on Title screen
    if (s.screen === 'title') {
      s.totalSeconds += dt;
      s.coreTemp = 178 + Math.sin(s.totalSeconds * 0.7) * 3.5;
      s.pressure = 4.6 + Math.sin(s.totalSeconds * 0.9) * 0.25;
      s.purity = 98.4 + Math.sin(s.totalSeconds * 0.5) * 0.3;
      s.volume = 6800 + Math.sin(s.totalSeconds * 0.4) * 180;
      s.residenceTime = s.volume / 240;
      s.heatGenerated = 345 + Math.sin(s.totalSeconds * 0.7) * 12;
      s.coolingRemoved = 345 - Math.sin(s.totalSeconds * 0.7) * 10;
      return;
    }

    if (s.screen !== 'playing' || s.paused) return;

    const c = s.controls;
    s.totalSeconds += dt;

    // Shift progression (real-world continuous plant scaling)
    if (!s.tutorialActive) {
      if (s.steadyStateSeconds >= 55) s.shiftStage = 3;
      else if (s.steadyStateSeconds >= 25) s.shiftStage = 2;
      else s.shiftStage = 1;
    }

    // 1. Mass Balance (dV/dt = inflow - outflow)
    s.massBalanceDelta = c.inflow - c.outflow;
    // Scale time so level visibly moves within seconds
    const levelRate = s.massBalanceDelta * 2.2;
    s.volume = Math.max(400, Math.min(10000, s.volume + levelRate * dt));

    // Residence time tau = Volume / Outflow (minutes)
    const effectiveOutflow = Math.max(40, c.outflow);
    s.residenceTime = s.volume / effectiveOutflow;

    // Trigger educational concepts gently at meaningful moments (outside tutorial)
    if (!s.tutorialActive) {
      this.scaleUpTimer += dt;
      if (this.scaleUpTimer > 6 && !this.seenConcepts.has('scale_up')) {
        this.triggerConceptOnce('scale_up');
      }
      if ((s.volume > 8800 || s.volume < 3400) && Math.abs(s.massBalanceDelta) > 35) {
        this.triggerConceptOnce('mass_balance');
      }
      if (s.residenceTime < 15 && s.purity < 96.5) {
        this.triggerConceptOnce('residence_time');
      }
    }

    // 2. Reaction Kinetics & Conversion (Classic CSTR: X = k*tau / (1 + k*tau))
    const tEff = 0.55 * s.coreTemp + 0.45 * c.catalystTemp;
    const k = 0.225 * Math.exp((tEff - 120) / 25.0);
    const kTau = k * s.residenceTime;
    let targetPurity = (kTau / (1 + kTau)) * 100;

    // Thermal degradation if reactor overheats (>218°C)
    if (s.coreTemp > 218) {
      targetPurity -= (s.coreTemp - 218) * 0.14;
    }
    // Slight temporary dip while steam vent is wide open
    if (c.ventOpen) {
      targetPurity -= 1.4;
    }
    // Level extremes hurt mixing quality
    if (s.volume < 2200 || s.volume > 9400) {
      targetPurity -= 3.5;
    }
    // Stabilization Purity Bonus Surge!
    if (s.surgeTimer > 0) {
      s.surgeTimer = Math.max(0, s.surgeTimer - dt);
      targetPurity += 1.8;
    }

    targetPurity = Math.max(40, Math.min(99.9, targetPurity));
    // Smooth first-order lag for realistic reactor response
    s.purity += (targetPurity - s.purity) * Math.min(1, dt * 1.6);

    // 3. Energy Balance (Exothermic Heat Gen vs. Cooling Jacket + Vent)
    const conversionFrac = Math.min(0.995, Math.max(0.2, s.purity / 100));
    const shiftHeatMult = s.shiftStage === 1 ? 1.0 : s.shiftStage === 2 ? 1.06 : 1.12;
    // Positive feedback runaway curve above 175°C
    const exoFeedback = Math.exp((s.coreTemp - 175) / 50);
    s.heatGenerated =
      (120 + (c.inflow / 240) * 185 * conversionFrac * exoFeedback + Math.max(0, c.catalystTemp - 80) * 1.45) *
      shiftHeatMult;

    // Effective coolant flow reduced by clog
    const effectiveCoolant = (c.coolantFlow / 100) * (1 - s.clogSeverity);
    // Surface-area-to-volume factor: larger volume slightly reduces wall cooling efficiency per liter
    const saVolFactor = 1.08 - (s.volume / 10000) * 0.16;
    const jacketCooling = 30 + effectiveCoolant * 3.85 * Math.max(12, s.coreTemp - 25) * saVolFactor;
    const ventCooling = c.ventOpen ? 290 : 0;
    s.coolingRemoved = jacketCooling + ventCooling;

    // Net thermal inertia (10,000L vat)
    const netKw = s.heatGenerated - s.coolingRemoved;
    // During tutorial, clamp runaway so students can learn safely without dying on step 2
    const tempRate = netKw * 0.048;
    s.coreTemp = Math.max(55, s.coreTemp + tempRate * dt);
    if (s.tutorialActive && s.coreTemp > 228) {
      s.coreTemp = 228;
    }

    // 4. Pressure Dynamics (driven by vapor pressure of hot core, relieved by PRV vent)
    const targetPressure = 1.4 + Math.max(0, s.coreTemp - 95) * 0.044 + (s.volume > 9000 ? (s.volume - 9000) * 0.002 : 0);
    if (c.ventOpen) {
      s.pressure = Math.max(1.2, s.pressure - 2.1 * dt);
    } else {
      const pRate = targetPressure > s.pressure ? 1.35 : 0.75;
      s.pressure += (targetPressure - s.pressure) * Math.min(1, dt * pRate);
    }
    if (s.tutorialActive && s.pressure > 8.6) {
      s.pressure = 8.6;
    }

    // 5. Coolant Pump Clog Events & Flushing
    if (!s.tutorialActive) {
      if (!s.clogActive) {
        s.nextClogTimer -= dt;
        if (s.nextClogTimer <= 0) {
          this.triggerClogNow();
        }
      } else if (c.flushingPump) {
        s.clogFlushProgress = Math.min(1, s.clogFlushProgress + dt * 0.65);
        if (s.clogFlushProgress >= 1) {
          this.finishClogClear();
        }
      }
    }

    // 6. Overheating Detection & Stabilization Purity Bonus Reward
    if (s.coreTemp >= 210 || s.pressure >= 7.6) {
      if (!s.tutorialActive) {
        s.wasOverheating = true;
        this.triggerConceptOnce('exothermic_runaway');
      }
    }

    if (s.wasOverheating && !s.clogActive && s.coreTemp <= 198 && s.pressure <= 6.8) {
      s.wasOverheating = false;
      s.clogsStabilized += 1;
      s.surgeTimer = 14;
      s.score += 250;
      this.cb.onSurgeTriggered();
      this.triggerConceptOnce('purity_surge');
    }

    // 7. Integrity & Alarms
    const dangerTemp = s.coreTemp > 225;
    const dangerPress = s.pressure > 8.8;
    const dangerLevel = s.volume > 9700 || s.volume < 1100;

    if (dangerTemp || dangerPress || dangerLevel || s.clogActive) {
      this.alarmCooldown -= dt;
      if (this.alarmCooldown <= 0) {
        this.alarmCooldown = dangerTemp || dangerPress ? 0.9 : 1.8;
        this.cb.onAlarmTick();
      }
    }

    if (!s.tutorialActive) {
      if (dangerTemp) s.integrity -= (s.coreTemp - 225) * 0.16 * dt;
      if (dangerPress) s.integrity -= (s.pressure - 8.8) * 3.8 * dt;
      if (dangerLevel) s.integrity -= 6.5 * dt;
      if (!dangerTemp && !dangerPress && !dangerLevel && s.integrity < 100) {
        s.integrity = Math.min(100, s.integrity + 2.2 * dt);
      }
      s.integrity = Math.max(0, s.integrity);
    }

    // 8. Production Yield & Score (when hitting >= 98% purity safely!)
    const isSteadyPure = s.purity >= 98.0 && s.coreTemp < 215 && s.pressure < 8.5 && s.volume >= 1800 && s.volume <= 9500;
    if (isSteadyPure) {
      if (this.purityChimeReady) {
        this.purityChimeReady = false;
        this.cb.onPurityTargetHit();
      }
      if (!s.tutorialActive) {
        s.steadyStateSeconds += dt;
        const surgeMult = s.surgeTimer > 0 ? 2.0 : 1.0;
        const kgRate = (c.outflow / 60) * 1.25 * surgeMult;
        s.yieldKg += kgRate * dt;
        s.score += Math.round(kgRate * 14 * dt + (s.purity - 97.5) * 8 * dt);
        if (s.score > s.highScore) {
          s.highScore = s.score;
        }
      }
    } else if (s.purity < 97.2) {
      this.purityChimeReady = true;
    }

    // 9. Interactive Tutorial Step Completion
    if (s.tutorialActive && s.tutorialStep < TUTORIAL_STEPS.length) {
      const stepDef = TUTORIAL_STEPS[s.tutorialStep];
      if (stepDef.checkComplete(s)) {
        this.stepDoneDelay += dt;
        if (this.stepDoneDelay >= 0.9) {
          this.stepDoneDelay = 0;
          s.tutorialStep += 1;
          if (s.tutorialStep >= TUTORIAL_STEPS.length) {
            s.tutorialActive = false;
            s.controls.ventOpen = false;
            s.nextClogTimer = 18;
            this.cb.onTutorialAdvance(s.tutorialStep, true);
          } else {
            this.cb.onTutorialAdvance(s.tutorialStep, false);
          }
        }
      } else {
        this.stepDoneDelay = 0;
      }
    }

    // 10. Safety Shutdown / Game Over Check
    if (!s.tutorialActive) {
      if (s.coreTemp >= 285) {
        this.triggerGameOver(
          'Exothermic Thermal Runaway (>285°C)',
          'Heat generated by the reaction outpaced the cooling jacket. Next time, increase Cooling Jacket flow early, pull the Vent Lever during clogs, or dial back Catalyst Temp.'
        );
      } else if (s.pressure >= 12.0) {
        this.triggerGameOver(
          'Overpressure Vessel Rupture (>12 bar)',
          'Internal vapor pressure exceeded the safety limit. Pull the Manual Vent Lever (PRV) whenever pressure rises past 8 bar to release steam safely!'
        );
      } else if (s.integrity <= 0) {
        this.triggerGameOver(
          'Reactor Vessel Integrity Compromised',
          'Sustained overheating, overpressure, or extreme tank levels damaged the reactor. Keep tank level between 2,000–9,000 L and temperature in the green zone.'
        );
      }
    }
  }

  private triggerGameOver(cause: string, tip: string): void {
    const s = this.state;
    s.screen = 'gameover';
    s.shutdownCause = cause;
    s.shutdownTip = tip;
    if (s.score > s.highScore) s.highScore = s.score;
    this.cb.onGameOver(s);
  }
}
