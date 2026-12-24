import EventEmitter from 'eventemitter3';
import { evaluateGradient, evaluateLoss, getGlobalValley } from './landscape';
import { LEVELS } from './levels';
import {
  ConceptKey,
  GameScreen,
  LevelConfig,
  LossSample,
  OptimizerParams,
  RunSummary,
  TutorialStage,
} from './types';

export interface TrailPoint {
  x: number;
  y: number;
  speed: number;
  bounced: boolean;
}

export interface SimEvents {
  bounce: (x: number, y: number, intensity: number) => void;
  roll: (speed: number) => void;
  overfitStart: () => void;
  checkpointAlert: (active: boolean) => void;
  conceptTrigger: (key: ConceptKey, detail?: string) => void;
  tutorialStageChange: (stage: TutorialStage) => void;
  runComplete: (summary: RunSummary) => void;
  landscapeDirty: () => void;
  stateUpdate: () => void;
}

export class OptimizerSimulation extends EventEmitter<SimEvents> {
  screen: GameScreen = 'title';
  level: LevelConfig = LEVELS[0];
  params: OptimizerParams = { ...LEVELS[0].defaultParams };

  // Normalized coordinates [-1, 1]
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  gx = 0;
  gy = 0;

  epoch = 0;
  elapsed = 0;
  trainLoss = 0.85;
  valLoss = 0.88;
  bestValLoss = 0.88;
  bestValEpoch = 0;

  /** 0 = clear, 0.25+ = fog rolling in + alert, 1.0 = severe overfit */
  overfitLevel = 0;
  overfitExposure = 0;
  checkpointAlert = false;
  paused = false;
  modalOpen = false;
  score = 0;

  trail: TrailPoint[] = [];
  history: LossSample[] = [];

  tutorialStage: TutorialStage = 'none';
  private tutorialTimer = 0;
  private bounceCount = 0;
  private localTrapTimer = 0;
  private localTrapNotified = false;
  private sampleAccum = 0;
  private alertCooldown = 0;
  private rollSoundAccum = 0;

  // Title background auto-orbit timer
  private titleAngle = 0;

  constructor() {
    super();
    this.setupTitleDemo();
  }

  setupTitleDemo(): void {
    this.screen = 'title';
    this.level = LEVELS[1];
    this.params = { learningRate: 0.28, momentum: 0.55, regularization: 0.20 };
    this.x = -0.62;
    this.y = -0.45;
    this.vx = 0.35;
    this.vy = -0.15;
    this.overfitLevel = 0;
    this.checkpointAlert = false;
    this.trail = [{ x: this.x, y: this.y, speed: 0.3, bounced: false }];
    this.history = [];
    this.tutorialStage = 'none';
    this.emit('landscapeDirty');
  }

  startLevel(levelId: number): void {
    const found = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
    this.level = found;
    this.screen = 'playing';
    this.params = { ...found.defaultParams };
    this.x = found.startPos.x;
    this.y = found.startPos.y;
    this.vx = 0;
    this.vy = 0;
    this.epoch = 0;
    this.elapsed = 0;
    this.overfitLevel = 0;
    this.overfitExposure = 0;
    this.checkpointAlert = false;
    this.bounceCount = 0;
    this.localTrapTimer = 0;
    this.localTrapNotified = false;
    this.sampleAccum = 0;
    this.alertCooldown = 0;
    this.rollSoundAccum = 0;
    this.paused = false;

    const initialLoss = evaluateLoss(this.level, this.x, this.y, this.params.regularization);
    this.trainLoss = initialLoss;
    this.valLoss = Math.min(1.0, initialLoss + 0.03);
    this.bestValLoss = this.valLoss;
    this.bestValEpoch = 0;

    this.trail = [{ x: this.x, y: this.y, speed: 0, bounced: false }];
    this.history = [{ epoch: 0, train: this.trainLoss, val: this.valLoss }];

    if (found.isTutorial) {
      this.tutorialStage = 'bounce_watch';
      this.tutorialTimer = 0;
      this.emit('tutorialStageChange', this.tutorialStage);
    } else {
      this.tutorialStage = 'none';
      this.emit('tutorialStageChange', 'none');
    }

    this.emit('landscapeDirty');
    this.emit('checkpointAlert', false);
    this.emit('stateUpdate');
  }

  setParams(partial: Partial<OptimizerParams>): void {
    let regChanged = false;
    if (partial.learningRate !== undefined) {
      this.params.learningRate = Math.max(0.02, Math.min(1.0, partial.learningRate));
    }
    if (partial.momentum !== undefined) {
      this.params.momentum = Math.max(0.0, Math.min(0.95, partial.momentum));
    }
    if (partial.regularization !== undefined) {
      const nextReg = Math.max(0.0, Math.min(1.0, partial.regularization));
      if (Math.abs(nextReg - this.params.regularization) > 0.005) {
        this.params.regularization = nextReg;
        regChanged = true;
      }
    }

    if (regChanged) {
      this.emit('landscapeDirty');
    }

    // Check interactive tutorial transitions when player adjusts sliders
    if (this.screen === 'playing' && this.level.isTutorial) {
      if (this.tutorialStage === 'bounce_fix' && this.params.learningRate <= 0.40) {
        // Player tamed learning rate! Advance to Momentum overshoot demonstration
        this.tutorialStage = 'momentum_watch';
        this.tutorialTimer = 0;
        this.params.momentum = 0.92;
        this.params.learningRate = 0.30;
        // Place orb on slope with speed so player clearly sees momentum overshoot past the valley
        this.x = -0.58;
        this.y = -0.36;
        this.vx = 0.55;
        this.vy = 0.42;
        this.trail = [{ x: this.x, y: this.y, speed: 0.65, bounced: false }];
        this.emit('tutorialStageChange', this.tutorialStage);
      } else if (this.tutorialStage === 'momentum_fix' && this.params.momentum <= 0.65) {
        // Player tamed momentum! Advance to Overfitting Fog + Checkpoint Alert demonstration
        this.tutorialStage = 'overfit_watch';
        this.tutorialTimer = 0;
        this.emit('tutorialStageChange', this.tutorialStage);
      }
    }

    this.emit('stateUpdate');
  }

  step(dt: number): void {
    const clampedDt = Math.min(0.05, Math.max(0, dt));
    if (clampedDt <= 0) return;

    if (this.screen === 'title') {
      this.stepTitleDemo(clampedDt);
      return;
    }

    if (this.screen !== 'playing' || this.paused || this.modalOpen) return;

    this.elapsed += clampedDt;
    const subSteps = 3;
    const subDt = clampedDt / subSteps;

    let bouncedThisFrame = false;
    let maxBounceIntensity = 0;

    for (let i = 0; i < subSteps; i++) {
      const { gx, gy } = evaluateGradient(this.level, this.x, this.y, this.params.regularization);
      this.gx = gx;
      this.gy = gy;

      const lr = this.params.learningRate;
      const mom = this.params.momentum;

      // High learning rate creates unstable overshoot/bounce leaps across valleys and walls
      const isWildLr = lr > 0.55;
      const unstableBoost = isWildLr ? 1.0 + (lr - 0.55) * 6.5 : 1.0;
      const accelX = -gx * lr * 3.6 * unstableBoost;
      const accelY = -gy * lr * 3.6 * unstableBoost;

      // Velocity decay governed by momentum; wild LR preserves high kinetic energy so it bounces wildly off walls
      const effectiveCarry = isWildLr ? Math.max(0.84, 0.18 + mom * 0.80) : 0.18 + mom * 0.80;
      const damping = Math.pow(effectiveCarry, subDt * 3.0);
      this.vx = this.vx * damping + accelX * subDt * 3.2;
      this.vy = this.vy * damping + accelY * subDt * 3.2;

      // Discrete-step overshoot kick when learning rate is too high
      if (lr > 0.60) {
        const gMag = Math.hypot(gx, gy);
        if (gMag > 0.04) {
          const kick = (lr - 0.60) * 5.2 * subDt;
          this.vx -= gx * kick * 3.4;
          this.vy -= gy * kick * 3.4;
        }
      }

      // Clamp max velocity so orb stays readable
      const maxSpeed = lr > 0.60 ? 2.85 : 1.65;
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > maxSpeed) {
        this.vx = (this.vx / speed) * maxSpeed;
        this.vy = (this.vy / speed) * maxSpeed;
      }

      this.x += this.vx * subDt;
      this.y += this.vy * subDt;

      // Wall bounce at [-0.94, 0.94]
      const bound = 0.94;
      const restitution = lr > 0.58 ? 0.96 : 0.72;
      if (this.x < -bound) {
        this.x = -bound;
        this.vx = Math.abs(this.vx) * restitution;
        bouncedThisFrame = true;
        maxBounceIntensity = Math.max(maxBounceIntensity, Math.abs(this.vx));
      } else if (this.x > bound) {
        this.x = bound;
        this.vx = -Math.abs(this.vx) * restitution;
        bouncedThisFrame = true;
        maxBounceIntensity = Math.max(maxBounceIntensity, Math.abs(this.vx));
      }
      if (this.y < -bound) {
        this.y = -bound;
        this.vy = Math.abs(this.vy) * restitution;
        bouncedThisFrame = true;
        maxBounceIntensity = Math.max(maxBounceIntensity, Math.abs(this.vy));
      } else if (this.y > bound) {
        this.y = bound;
        this.vy = -Math.abs(this.vy) * restitution;
        bouncedThisFrame = true;
        maxBounceIntensity = Math.max(maxBounceIntensity, Math.abs(this.vy));
      }
    }

    const curSpeed = Math.hypot(this.vx, this.vy);

    if (bouncedThisFrame) {
      this.bounceCount++;
      this.emit('bounce', this.x, this.y, maxBounceIntensity);
    }

    this.rollSoundAccum += clampedDt * curSpeed;
    if (this.rollSoundAccum > 0.42 && curSpeed > 0.14) {
      this.rollSoundAccum = 0;
      this.emit('roll', curSpeed);
    }

    // Record neon trail point
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(this.x - last.x, this.y - last.y) > 0.014 || bouncedThisFrame) {
      this.trail.push({ x: this.x, y: this.y, speed: curSpeed, bounced: bouncedThisFrame });
      if (this.trail.length > 160) {
        this.trail.shift();
      }
    }

    // Epoch & Loss curve update
    const epochRate = 8.0; // 8 epochs per second
    this.epoch = Math.floor(this.elapsed * epochRate);

    const landscapeLoss = evaluateLoss(this.level, this.x, this.y, this.params.regularization);

    // Overfitting mechanics:
    // Begins when the model gets deep into a valley (or during tutorial stage 3)
    const allowOverfit = !this.level.isTutorial || this.tutorialStage === 'overfit_watch';
    const regProtection = 1.0 - this.params.regularization * 0.72; // high reg strongly slows overfit

    if (allowOverfit) {
      const inDeepZone = landscapeLoss < 0.24 || (this.level.isTutorial && this.tutorialStage === 'overfit_watch' && landscapeLoss < 0.34);
      if (inDeepZone) {
        const rateBoost = this.level.isTutorial ? 1.55 : 1.0;
        this.overfitExposure += clampedDt * this.level.overfitRate * regProtection * rateBoost;
      } else if (this.overfitExposure > 0) {
        // Slowly recover if moving out of memorized spot
        this.overfitExposure = Math.max(0, this.overfitExposure - clampedDt * 0.05);
      }
    }

    // Slight memorization drop in trainLoss while valLoss diverges upward!
    const memorizationDrop = Math.min(0.05, this.overfitExposure * 0.045);
    this.trainLoss = Math.max(0.02, landscapeLoss - memorizationDrop);

    // Overfitting penalty on validation loss starts after a brief sweet-spot grace period
    const grace = 0.28 + this.params.regularization * 0.25;
    const rawExcess = Math.max(0, this.overfitExposure - grace);
    const overfitPenalty = rawExcess * rawExcess * 0.55 + rawExcess * 0.22;

    // Excessive regularization (> 0.80) slightly underfits (adds small bias floor)
    const underfitBias = this.params.regularization > 0.78 ? (this.params.regularization - 0.78) * 0.28 : 0;

    this.valLoss = Math.min(1.0, landscapeLoss + 0.02 + overfitPenalty + underfitBias);

    if (this.valLoss < this.bestValLoss) {
      this.bestValLoss = this.valLoss;
      this.bestValEpoch = this.epoch;
    }

    // Overfit fog level [0..1] driven strictly by genuine overfitting divergence (not uphill bounces)
    const prevOverfit = this.overfitLevel;
    this.overfitLevel = allowOverfit ? Math.max(0, Math.min(1, overfitPenalty * 4.2)) : 0;

    const shouldAlert = this.overfitLevel >= 0.24;
    if (shouldAlert && !this.checkpointAlert) {
      this.checkpointAlert = true;
      this.emit('overfitStart');
      this.emit('checkpointAlert', true);
      if (this.level.isTutorial && this.tutorialStage === 'overfit_watch') {
        this.emit('conceptTrigger', 'overfitting');
      }
    } else if (!shouldAlert && this.checkpointAlert && prevOverfit > 0.24) {
      this.checkpointAlert = false;
      this.emit('checkpointAlert', false);
    }

    if (this.checkpointAlert) {
      this.alertCooldown -= clampedDt;
      if (this.alertCooldown <= 0) {
        this.alertCooldown = 1.6;
        this.emit('checkpointAlert', true);
      }
    }

    // Detect if stuck in a Local Minimum (non-tutorial levels)
    if (!this.level.isTutorial && !this.localTrapNotified) {
      const localTrap = this.findNearbyLocalMinimum();
      if (localTrap && curSpeed < 0.09) {
        this.localTrapTimer += clampedDt;
        if (this.localTrapTimer > 2.4) {
          this.localTrapNotified = true;
          this.emit('conceptTrigger', 'local_minimum');
        }
      } else {
        this.localTrapTimer = Math.max(0, this.localTrapTimer - clampedDt);
      }
    }

    // Sample loss history for the live chart
    this.sampleAccum += clampedDt;
    if (this.sampleAccum >= 0.12) {
      this.sampleAccum = 0;
      this.history.push({ epoch: this.epoch, train: this.trainLoss, val: this.valLoss });
      if (this.history.length > 140) {
        this.history.shift();
      }
    }

    // Update interactive tutorial stages
    if (this.level.isTutorial) {
      this.updateTutorial(clampedDt);
    }

    // Auto-halt if severe overfitting hits 1.0 (except during early tutorial stages)
    if (this.overfitLevel >= 1.0 && (!this.level.isTutorial || this.tutorialStage === 'overfit_watch')) {
      this.finishRun('overfit_max');
      return;
    }

    this.emit('stateUpdate');
  }

  private updateTutorial(dt: number): void {
    this.tutorialTimer += dt;
    if (this.tutorialStage === 'bounce_watch') {
      // Wait for at least 2 wall bounces or 3.5 seconds of wild bouncing
      if (this.bounceCount >= 2 || this.tutorialTimer >= 3.5) {
        this.tutorialStage = 'bounce_fix';
        this.tutorialTimer = 0;
        this.emit('tutorialStageChange', this.tutorialStage);
        this.emit('conceptTrigger', 'learning_rate');
      }
    } else if (this.tutorialStage === 'momentum_watch') {
      // Let player watch the orb shoot past the global valley up the opposite slope!
      const globalV = getGlobalValley(this.level);
      const passedValley = this.x > globalV.x + 0.14 || this.tutorialTimer >= 2.8;
      if (passedValley) {
        this.tutorialStage = 'momentum_fix';
        this.tutorialTimer = 0;
        this.emit('tutorialStageChange', this.tutorialStage);
        this.emit('conceptTrigger', 'momentum');
      }
    }
  }

  private stepTitleDemo(dt: number): void {
    this.titleAngle += dt * 0.65;
    const globalV = getGlobalValley(this.level);
    const radius = 0.25 + 0.32 * Math.sin(this.titleAngle * 0.45) ** 2;
    const targetX = globalV.x + Math.cos(this.titleAngle) * radius;
    const targetY = globalV.y + Math.sin(this.titleAngle * 1.15) * radius;
    this.vx = (targetX - this.x) * 4;
    this.vy = (targetY - this.y) * 4;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(this.x - last.x, this.y - last.y) > 0.018) {
      this.trail.push({ x: this.x, y: this.y, speed: Math.hypot(this.vx, this.vy), bounced: false });
      if (this.trail.length > 90) this.trail.shift();
    }
  }

  findNearbyLocalMinimum(): boolean {
    for (const v of this.level.valleys) {
      if (v.isGlobal) continue;
      if (Math.hypot(this.x - v.x, this.y - v.y) < v.sigma * 0.85) {
        return true;
      }
    }
    return false;
  }

  haltTraining(): void {
    if (this.screen !== 'playing') return;
    this.finishRun(this.level.isTutorial ? 'tutorial_complete' : 'halted');
  }

  private finishRun(reason: 'halted' | 'overfit_max' | 'tutorial_complete'): void {
    this.screen = 'gameover';
    this.checkpointAlert = false;
    this.emit('checkpointAlert', false);

    const finalVal = this.valLoss;
    const [t1, t2, t3] = this.level.starThresholds;
    const stuckInLocal = this.findNearbyLocalMinimum();
    const overfitDetected = this.overfitLevel >= 0.35 || reason === 'overfit_max';

    let stars = 0;
    if (reason === 'tutorial_complete') {
      stars = finalVal <= t3 ? 3 : finalVal <= t2 ? 2 : 1;
    } else if (reason !== 'overfit_max') {
      if (finalVal <= t3) stars = 3;
      else if (finalVal <= t2) stars = 2;
      else if (finalVal <= t1) stars = 1;
    } else if (finalVal <= t1) {
      stars = 1;
    }

    const passed = stars >= 1;
    const accuracyPct = Math.round(Math.max(40, Math.min(99, (1 - finalVal) * 104)));
    this.score = Math.round(accuracyPct * 10 + stars * 250);

    let feedback = this.level.successMessage;
    if (reason === 'overfit_max') {
      feedback = 'Overfitting fog took over! Your AI memorized noise instead of patterns. Try raising Regularization or hitting Halt Training as soon as Validation Loss rises.';
    } else if (!passed && stuckInLocal) {
      feedback = 'Trapped in a shallow Local Minimum! Try increasing Learning Rate or Momentum to roll over the ridge into the emerald Global Minimum.';
    } else if (!passed) {
      feedback = `Validation Loss (${finalVal.toFixed(2)}) is still above the target (<= ${t1.toFixed(2)}). Roll closer to the glowing emerald Global Minimum before halting!`;
    } else if (overfitDetected && stars < 3) {
      feedback = `Model saved! You waited slightly into the overfitting fog—halt right when Validation Loss bottoms out for 3 stars.`;
    }

    const summary: RunSummary = {
      levelId: this.level.id,
      passed,
      stars,
      finalTrainLoss: this.trainLoss,
      finalValLoss: finalVal,
      bestValLoss: this.bestValLoss,
      accuracyPct,
      epoch: this.epoch,
      reason,
      feedback,
      overfitDetected,
      stuckInLocal,
    };

    this.emit('runComplete', summary);
    this.emit('stateUpdate');
  }
}
