import { LINE_CONFIGS, SHIFTS, anomalyToRootCause } from './shifts';
import type {
  AnomalyType,
  CalibrationState,
  DataPoint,
  GameScreen,
  GameStateSnapshot,
  ProductionLineState,
  RootCauseId,
  ShiftConfig,
} from './types';

export interface SimEvent {
  type:
    | 'tick'
    | 'warn'
    | 'breach'
    | 'false_alarm'
    | 'cal_open'
    | 'cal_valve_lock'
    | 'cal_valve_miss'
    | 'cal_success'
    | 'cal_fail'
    | 'shift_complete'
    | 'game_over'
    | 'tutorial_step';
  lineIndex?: number;
  message?: string;
  tone?: 'good' | 'warn' | 'bad';
  bullseye?: boolean;
}

const MAX_POINTS = 28;
const BREACH_SIGMA = 3.0;

function normalRand(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function normalizeAngle(a: number): number {
  const twoPi = Math.PI * 2;
  return ((a % twoPi) + twoPi) % twoPi;
}

function angleDiff(a: number, b: number): number {
  const twoPi = Math.PI * 2;
  let d = ((a - b + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
  return Math.abs(d);
}

export class SimulationEngine {
  public screen: GameScreen = 'title';
  public shiftIndex = 0;
  public shiftTimeElapsed = 0;
  public efficiency = 100;
  public score = 0;
  public batchesSaved = 0;
  public scrapRejected = 0;
  public falseAlarms = 0;
  public preventiveCatches = 0;
  public paused = false;

  public tutorialActive = false;
  public tutorialStepIndex = 0;

  public lines: ProductionLineState[] = [];
  public calibration: CalibrationState;

  private events: SimEvent[] = [];

  constructor() {
    this.calibration = this.createEmptyCalibration();
    this.initTitleDemo();
  }

  public get currentShift(): ShiftConfig {
    return SHIFTS[this.shiftIndex] ?? SHIFTS[0];
  }

  public drainEvents(): SimEvent[] {
    if (this.events.length === 0) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  private emit(ev: SimEvent): void {
    this.events.push(ev);
  }

  private createEmptyCalibration(): CalibrationState {
    return {
      active: false,
      lineIndex: 0,
      isEmergency: false,
      anomalyType: 'drift_up',
      expectedRootCause: 'bearing',
      rootCausePending: false,
      rootCauseBonus: false,
      totalValves: 3,
      lockedValves: 0,
      needleAngle: 0,
      needleSpeed: 2.5,
      targetCenter: Math.PI * 0.5,
      targetHalfWidth: 0.42,
      timeRemaining: 12,
      maxTime: 12,
      misses: 0,
      maxMisses: 3,
      shakeTimer: 0,
      lockFlashTimer: 0,
      feedbackText: 'Lock the rotating needle inside the glowing green zone!',
      feedbackTone: 'neutral',
    };
  }

  private createLine(lineId: number): ProductionLineState {
    const config = LINE_CONFIGS[lineId] ?? LINE_CONFIGS[0];
    const line: ProductionLineState = {
      config,
      points: [],
      parts: [
        { x: 0.14, status: 'pending', scrapDrop: 0 },
        { x: 0.42, status: 'pending', scrapDrop: 0 },
        { x: 0.72, status: 'good', scrapDrop: 0 },
      ],
      sampleTimer: 0,
      sampleCounter: 0,
      beltOffset: 0,
      anomaly: 'none',
      anomalyAge: 0,
      anomalyMeanOffset: 0,
      anomalyStdMult: 1.0,
      cooldownSamples: 5 + lineId * 4,
      consecutiveBreaches: 0,
      totalBreaches: 0,
      status: 'nominal',
      justCalibratedFlash: 0,
    };

    // Pre-populate 14 calm baseline points so chart is immediately rich and legible
    for (let i = 0; i < 14; i++) {
      const sigma = clamp(normalRand() * 0.65, -1.6, 1.6);
      line.points.push({
        index: ++line.sampleCounter,
        sigma,
        actualValue: config.targetMm + sigma * config.sigmaMm,
        breach: false,
        warning: false,
        anomaly: 'none',
      });
    }
    return line;
  }

  public initTitleDemo(): void {
    this.screen = 'title';
    this.shiftIndex = 0;
    this.lines = [this.createLine(0)];
    this.lines[0].cooldownSamples = 3;
    this.calibration = this.createEmptyCalibration();
  }

  public startShift(shiftIndex: number, runTutorial: boolean): void {
    this.shiftIndex = clamp(shiftIndex, 0, SHIFTS.length - 1);
    this.shiftTimeElapsed = 0;
    this.efficiency = 100;
    this.score = 0;
    this.batchesSaved = 0;
    this.scrapRejected = 0;
    this.falseAlarms = 0;
    this.preventiveCatches = 0;
    this.paused = false;
    this.calibration = this.createEmptyCalibration();

    const shift = this.currentShift;
    this.lines = [];
    for (let i = 0; i < shift.lineCount; i++) {
      this.lines.push(this.createLine(i));
    }

    this.tutorialActive = runTutorial && this.shiftIndex === 0;
    this.tutorialStepIndex = 0;
    this.screen = 'playing';

    if (this.tutorialActive) {
      // Keep Line A calm until Step 2 ("spot_drift")
      this.lines[0].cooldownSamples = 999;
      this.emit({ type: 'tutorial_step' });
    }
  }

  public advanceTutorial(): void {
    if (!this.tutorialActive) return;
    if (this.tutorialStepIndex === 0) {
      this.tutorialStepIndex = 1;
      this.emit({ type: 'tutorial_step' });
    } else if (this.tutorialStepIndex === 1) {
      this.tutorialStepIndex = 2;
      // Start a clean guided upward drift on Line A
      const line = this.lines[0];
      line.anomaly = 'drift_up';
      line.anomalyAge = 1;
      line.anomalyMeanOffset = 1.05;
      line.anomalyStdMult = 0.45;
      line.status = 'warning';
      this.emit({ type: 'warn', lineIndex: 0 });
      this.emit({ type: 'tutorial_step' });
    } else if (this.tutorialStepIndex === 3) {
      // Finish tutorial and begin real Shift 1 timer
      this.tutorialActive = false;
      this.shiftTimeElapsed = 0;
      this.lines[0].cooldownSamples = 5;
      this.emit({ type: 'tutorial_step' });
    }
  }

  public skipTutorial(): void {
    if (!this.tutorialActive) return;
    this.tutorialActive = false;
    this.shiftTimeElapsed = 0;
    const line = this.lines[0];
    line.anomaly = 'none';
    line.anomalyAge = 0;
    line.anomalyMeanOffset = 0;
    line.anomalyStdMult = 1.0;
    line.status = 'nominal';
    line.cooldownSamples = 4;
    this.emit({ type: 'tutorial_step' });
  }

  public triggerCalibrate(lineIndex: number, isEmergency = false): void {
    if (this.screen !== 'playing') return;
    const line = this.lines[lineIndex];
    if (!line) return;

    // During tutorial steps 0 & 1, ignore early clicks with a gentle hint
    if (this.tutorialActive && this.tutorialStepIndex < 2) {
      this.emit({
        type: 'false_alarm',
        lineIndex,
        message: 'Line A is healthy right now! Click NEXT to continue the tutorial.',
        tone: 'warn',
      });
      return;
    }

    // Check if this is a False Alarm (no anomaly active!)
    if (!isEmergency && line.anomaly === 'none') {
      this.falseAlarms++;
      this.efficiency = Math.max(0, this.efficiency - 4);
      this.emit({
        type: 'false_alarm',
        lineIndex,
        message: `${line.config.code} was healthy! Normal random noise (-4% Efficiency).`,
        tone: 'warn',
      });
      this.checkFailureCondition();
      return;
    }

    // Open timed Valve Calibration minigame
    const shift = this.currentShift;
    const isTutorialCal = this.tutorialActive && this.tutorialStepIndex === 2;
    const totalValves = isTutorialCal ? 2 : shift.valvesPerCalibration;
    const enableRootCause = shift.enableRootCause && !isTutorialCal;

    this.calibration = {
      active: true,
      lineIndex,
      isEmergency,
      anomalyType: line.anomaly,
      expectedRootCause: anomalyToRootCause(line.anomaly),
      rootCausePending: enableRootCause,
      rootCauseBonus: false,
      totalValves,
      lockedValves: 0,
      needleAngle: Math.random() * Math.PI * 2,
      needleSpeed: isTutorialCal ? 1.85 : shift.valveSpeedBase,
      targetCenter: normalizeAngle(Math.PI * 1.5 + (Math.random() - 0.5) * 1.4),
      targetHalfWidth: isTutorialCal ? 0.52 : 0.40,
      timeRemaining: isTutorialCal ? 18 : 11.5,
      maxTime: isTutorialCal ? 18 : 11.5,
      misses: 0,
      maxMisses: 3,
      shakeTimer: 0,
      lockFlashTimer: 0,
      feedbackText: 'Lock the rotating needle inside the glowing green zone!',
      feedbackTone: 'neutral',
    };

    this.screen = 'calibrating';
    this.emit({ type: 'cal_open', lineIndex });
  }

  public selectRootCause(cause: RootCauseId): boolean {
    if (this.screen !== 'calibrating' || !this.calibration.rootCausePending) return false;
    const correct = cause === this.calibration.expectedRootCause;
    this.calibration.rootCausePending = false;
    this.calibration.rootCauseBonus = correct;
    if (correct) {
      this.calibration.targetHalfWidth = Math.min(0.62, this.calibration.targetHalfWidth * 1.38);
      this.calibration.feedbackText = 'Root cause confirmed! Target zone widened (+2% bonus).';
      this.calibration.feedbackTone = 'good';
      this.efficiency = Math.min(100, this.efficiency + 2);
      this.score += 60;
      this.emit({ type: 'cal_valve_lock', lineIndex: this.calibration.lineIndex });
    } else {
      this.calibration.feedbackText = 'Not quite—check the chart pattern! Proceed with valve lock.';
      this.calibration.feedbackTone = 'bad';
      this.emit({ type: 'cal_valve_miss', lineIndex: this.calibration.lineIndex });
    }
    return correct;
  }

  public attemptValveLock(): void {
    if (this.screen !== 'calibrating' || !this.calibration.active || this.calibration.rootCausePending) {
      return;
    }

    const cal = this.calibration;
    const diff = angleDiff(cal.needleAngle, cal.targetCenter);
    const hit = diff <= cal.targetHalfWidth;
    const bullseye = diff <= cal.targetHalfWidth * 0.36;

    if (hit) {
      cal.lockedValves++;
      cal.lockFlashTimer = 0.32;
      if (bullseye) {
        this.score += 50;
        cal.feedbackText = 'PRECISION BULLSEYE LOCK! (+50 pts)';
      } else {
        cal.feedbackText = `Valve ${cal.lockedValves}/${cal.totalValves} locked!`;
      }
      cal.feedbackTone = 'good';
      this.emit({ type: 'cal_valve_lock', lineIndex: cal.lineIndex, bullseye });

      if (cal.lockedValves >= cal.totalValves) {
        this.completeCalibration(true);
      } else {
        // Set up next valve: reverse direction, slightly faster, new target arc
        const dir = cal.needleSpeed >= 0 ? -1 : 1;
        cal.needleSpeed = dir * (Math.abs(cal.needleSpeed) + 0.32);
        cal.targetCenter = normalizeAngle(cal.needleAngle + Math.PI * (0.75 + Math.random() * 0.5));
      }
    } else {
      cal.misses++;
      cal.shakeTimer = 0.28;
      cal.timeRemaining = Math.max(0.5, cal.timeRemaining - 1.2);
      cal.feedbackText = `Missed zone! (${cal.maxMisses - cal.misses} tries left)`;
      cal.feedbackTone = 'bad';
      this.emit({ type: 'cal_valve_miss', lineIndex: cal.lineIndex });

      if (cal.misses >= cal.maxMisses) {
        this.completeCalibration(false);
      }
    }
  }

  private completeCalibration(success: boolean): void {
    const cal = this.calibration;
    const line = this.lines[cal.lineIndex];
    cal.active = false;
    this.screen = 'playing';

    if (!line) return;

    const wasPreventive = !cal.isEmergency && line.totalBreaches === 0;

    // Reset line to nominal state
    line.anomaly = 'none';
    line.anomalyAge = 0;
    line.anomalyMeanOffset = 0;
    line.anomalyStdMult = 1.0;
    line.consecutiveBreaches = 0;
    line.totalBreaches = 0;
    line.status = 'nominal';
    line.cooldownSamples = 6 + Math.floor(Math.random() * 4);
    line.justCalibratedFlash = 1.0;

    // Add a crisp re-centered data point immediately so the player sees the fix
    const centeredSigma = clamp(normalRand() * 0.35, -0.7, 0.7);
    line.points.push({
      index: ++line.sampleCounter,
      sigma: centeredSigma,
      actualValue: line.config.targetMm + centeredSigma * line.config.sigmaMm,
      breach: false,
      warning: false,
      anomaly: 'none',
    });
    if (line.points.length > MAX_POINTS) line.points.shift();

    if (success) {
      this.batchesSaved++;
      if (wasPreventive) {
        this.preventiveCatches++;
        this.efficiency = Math.min(100, this.efficiency + 3);
        this.score += 150;
      } else {
        this.efficiency = Math.min(100, this.efficiency + 1);
        this.score += 80;
      }
      this.emit({
        type: 'cal_success',
        lineIndex: cal.lineIndex,
        message: wasPreventive
          ? `${line.config.code} calibrated preventively! (+3% Efficiency)`
          : `${line.config.code} emergency sensor reset complete.`,
        tone: 'good',
      });

      if (this.tutorialActive && this.tutorialStepIndex === 2) {
        this.tutorialStepIndex = 3;
        line.cooldownSamples = 999;
        this.emit({ type: 'tutorial_step' });
      }
    } else {
      this.scrapRejected++;
      this.efficiency = Math.max(0, this.efficiency - 8);
      this.emit({
        type: 'cal_fail',
        lineIndex: cal.lineIndex,
        message: `Calibration failed on ${line.config.code}! Batch scrapped (-8% Efficiency).`,
        tone: 'bad',
      });
      this.checkFailureCondition();
    }
  }

  private checkFailureCondition(): void {
    if (this.tutorialActive) {
      this.efficiency = Math.max(70, this.efficiency);
      return;
    }
    if (this.efficiency <= 35 && this.screen === 'playing') {
      this.screen = 'summary';
      this.emit({ type: 'game_over' });
    }
  }

  public step(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(dt, 0.1);

    if (this.screen === 'title') {
      this.stepTitleDemo(clampedDt);
      return;
    }

    if (this.screen === 'calibrating') {
      this.stepCalibration(clampedDt);
      return;
    }

    if (this.screen !== 'playing') return;

    const shift = this.currentShift;

    // Advance shift clock only when tutorial is not active
    if (!this.tutorialActive) {
      this.shiftTimeElapsed += clampedDt;
      if (this.shiftTimeElapsed >= shift.durationSec) {
        this.shiftTimeElapsed = shift.durationSec;
        this.screen = 'summary';
        this.emit({ type: 'shift_complete' });
        return;
      }
    }

    // Update each active production line
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i];
      line.beltOffset = (line.beltOffset + clampedDt * 0.34) % 1;
      if (line.justCalibratedFlash > 0) {
        line.justCalibratedFlash = Math.max(0, line.justCalibratedFlash - clampedDt * 1.4);
      }

      // Advance conveyor parts
      for (const part of line.parts) {
        part.x += clampedDt * 0.24;
        if (part.status === 'scrap' && part.x > 0.56) {
          part.scrapDrop = Math.min(1, part.scrapDrop + clampedDt * 2.8);
        }
        if (part.x >= 1.08) {
          part.x -= 1.12;
          part.status = 'pending';
          part.scrapDrop = 0;
        }
        // Inspect part as it passes the laser gate at x = 0.50
        if (part.status === 'pending' && part.x >= 0.48) {
          part.status =
            line.status === 'breach'
              ? 'scrap'
              : line.status === 'warning'
                ? 'warn'
                : 'good';
        }
      }

      line.sampleTimer += clampedDt;
      if (line.sampleTimer >= shift.sampleIntervalSec) {
        line.sampleTimer -= shift.sampleIntervalSec;
        this.sampleLine(i);
      }
    }
  }

  private stepTitleDemo(dt: number): void {
    const line = this.lines[0];
    if (!line) return;
    line.beltOffset = (line.beltOffset + dt * 0.28) % 1;
    for (const part of line.parts) {
      part.x += dt * 0.2;
      if (part.x >= 1.08) {
        part.x -= 1.12;
        part.status = 'pending';
        part.scrapDrop = 0;
      }
      if (part.status === 'pending' && part.x >= 0.48) {
        part.status = line.status === 'warning' ? 'warn' : 'good';
      }
    }
    line.sampleTimer += dt;
    if (line.sampleTimer >= 0.85) {
      line.sampleTimer -= 0.85;
      // Gentle living wave for title backdrop
      const wave = Math.sin(line.sampleCounter * 0.22) * 0.85 + normalRand() * 0.55;
      const sigma = clamp(wave, -2.4, 2.4);
      line.points.push({
        index: ++line.sampleCounter,
        sigma,
        actualValue: line.config.targetMm + sigma * line.config.sigmaMm,
        breach: false,
        warning: Math.abs(sigma) >= 1.75,
        anomaly: 'none',
      });
      if (line.points.length > MAX_POINTS) line.points.shift();
      line.status = Math.abs(sigma) >= 1.75 ? 'warning' : 'nominal';
    }
  }

  private stepCalibration(dt: number): void {
    const cal = this.calibration;
    if (!cal.active) return;

    if (cal.shakeTimer > 0) cal.shakeTimer = Math.max(0, cal.shakeTimer - dt);
    if (cal.lockFlashTimer > 0) cal.lockFlashTimer = Math.max(0, cal.lockFlashTimer - dt);

    if (cal.rootCausePending) {
      // Slow gentle idle spin while choosing root cause
      cal.needleAngle = normalizeAngle(cal.needleAngle + cal.needleSpeed * 0.25 * dt);
      return;
    }

    cal.needleAngle = normalizeAngle(cal.needleAngle + cal.needleSpeed * dt);
    cal.timeRemaining -= dt;
    if (cal.timeRemaining <= 0) {
      cal.timeRemaining = 0;
      if (this.tutorialActive) {
        // Give extra time in tutorial so players can never get stuck
        cal.timeRemaining = 12;
        cal.feedbackText = 'Take your time—lock the needle inside the green arc!';
      } else {
        this.completeCalibration(false);
      }
    }
  }

  private sampleLine(lineIndex: number): void {
    const line = this.lines[lineIndex];
    if (!line) return;
    const shift = this.currentShift;

    // Trigger a new anomaly when cooldown expires
    if (line.anomaly === 'none') {
      line.cooldownSamples--;
      if (line.cooldownSamples <= 0 && !this.tutorialActive) {
        // Avoid starting two simultaneous anomalies on the exact same tick
        const otherDrifting = this.lines.some((l, idx) => idx !== lineIndex && l.anomaly !== 'none');
        if (otherDrifting && Math.random() < 0.55) {
          line.cooldownSamples = 3;
        } else {
          const choices = shift.allowedAnomalies;
          const picked = choices[Math.floor(Math.random() * choices.length)] ?? 'drift_up';
          line.anomaly = picked;
          line.anomalyAge = 0;
          line.anomalyMeanOffset = picked === 'step_shift' ? (Math.random() < 0.5 ? 1.55 : -1.55) : 0;
          line.anomalyStdMult = 1.0;
        }
      }
    }

    // Evolve active anomaly
    let sigma = 0;
    if (line.anomaly === 'none') {
      sigma = clamp(normalRand() * 0.72, -2.05, 2.05);
    } else {
      line.anomalyAge++;
      if (line.anomaly === 'drift_up') {
        line.anomalyMeanOffset += 0.26;
        sigma = line.anomalyMeanOffset + normalRand() * 0.42;
      } else if (line.anomaly === 'drift_down') {
        line.anomalyMeanOffset -= 0.26;
        sigma = line.anomalyMeanOffset + normalRand() * 0.42;
      } else if (line.anomaly === 'variance') {
        line.anomalyStdMult = Math.min(2.55, 1.0 + line.anomalyAge * 0.22);
        // Alternate signs slightly so widening spread is visually unmistakable
        const sign = line.anomalyAge % 2 === 0 ? 1 : -1;
        const mag = Math.abs(normalRand()) * 0.75 * line.anomalyStdMult + 0.55 * line.anomalyStdMult;
        sigma = sign * mag;
      } else if (line.anomaly === 'step_shift') {
        const dir = line.anomalyMeanOffset >= 0 ? 1 : -1;
        line.anomalyMeanOffset += dir * 0.16;
        sigma = line.anomalyMeanOffset + normalRand() * 0.4;
      }

      // During tutorial step 2, cap drift safely below breach so player learns stress-free
      if (this.tutorialActive && this.tutorialStepIndex === 2) {
        sigma = clamp(sigma, 1.2, 2.75);
        line.anomalyMeanOffset = Math.min(line.anomalyMeanOffset, 2.45);
      }
    }

    sigma = clamp(sigma, -4.1, 4.1);
    const breach = Math.abs(sigma) >= BREACH_SIGMA;
    const warning = !breach && (Math.abs(sigma) >= 1.65 || (line.anomaly !== 'none' && line.anomalyAge >= 3));

    const pt: DataPoint = {
      index: ++line.sampleCounter,
      sigma,
      actualValue: line.config.targetMm + sigma * line.config.sigmaMm,
      breach,
      warning,
      anomaly: line.anomaly,
    };

    line.points.push(pt);
    if (line.points.length > MAX_POINTS) line.points.shift();

    const prevStatus = line.status;
    if (breach) {
      line.status = 'breach';
      line.consecutiveBreaches++;
      line.totalBreaches++;
      this.scrapRejected++;
      this.efficiency = Math.max(0, this.efficiency - 5);
      this.emit({
        type: 'breach',
        lineIndex,
        message: `${line.config.code} breached Control Limit! Part scrapped (-5% Efficiency).`,
        tone: 'bad',
      });
      this.checkFailureCondition();

      if (this.screen === 'playing' && line.consecutiveBreaches >= 3) {
        this.triggerCalibrate(lineIndex, true);
      }
    } else if (warning) {
      line.status = 'warning';
      if (prevStatus === 'nominal') {
        this.emit({ type: 'warn', lineIndex });
      } else {
        this.emit({ type: 'tick', lineIndex });
      }
    } else {
      line.status = 'nominal';
      this.emit({ type: 'tick', lineIndex });
    }
  }

  public getSnapshot(): GameStateSnapshot {
    const shift = this.currentShift;
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.max(0, Math.ceil((this.efficiency - 35) / 20)),
      shiftIndex: this.shiftIndex,
      shiftTimeRemaining: Math.max(0, shift.durationSec - this.shiftTimeElapsed),
      efficiency: Math.round(this.efficiency),
      batchesSaved: this.batchesSaved,
      scrapRejected: this.scrapRejected,
      falseAlarms: this.falseAlarms,
      preventiveCatches: this.preventiveCatches,
      tutorialActive: this.tutorialActive,
      tutorialStepIndex: this.tutorialStepIndex,
      player: {
        activeLines: this.lines.length,
        calibrating: this.screen === 'calibrating',
        lineStatuses: this.lines.map((l) => l.status),
      },
    };
  }
}
