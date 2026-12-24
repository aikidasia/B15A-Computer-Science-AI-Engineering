import type {
  CarnotPhaseIndex,
  CycleMetrics,
  GasParticle,
  PVPoint,
  SteamPuff,
  ValveLeakState,
} from './types';

// Ideal monatomic gas constants (scaled for clean K-12 readable kPa, L, and Joules)
export const GAMMA = 5 / 3; // 1.6667 — steep, visually distinct adiabats vs isotherms
export const NR_SCALE = 1.0; // P (kPa) * V (L) = nR * T (K), so 1 kPa*L = 1 Joule!
export const V_MIN_BASE = 1.0; // Starting compressed volume V1 (Liters)
export const EXPANSION_RATIO = 2.15; // V2 / V1 isothermal expansion ratio
export const COGEN_RECOVERY_FRACTION = 0.62; // Fraction of Q_out recovered as useful thermal heating

export interface CarnotCorners {
  v1: number;
  p1: number;
  v2: number;
  p2: number;
  v3: number;
  p3: number;
  v4: number;
  p4: number;
  vAxisMax: number;
  pAxisMax: number;
}

export class CarnotEngineSim {
  tHot = 600; // Kelvin [450..900]
  tCold = 300; // Kelvin [250..400]

  // Cycle progression
  phase: CarnotPhaseIndex = 0;
  phaseProgress = 0; // 0..1 within current phase
  flywheelAngle = 0;
  flywheelAngularVel = 0;

  // Live physical state
  volume = V_MIN_BASE;
  pressure = 600;
  idealPressure = 600;
  temperature = 600;
  pressureBleed = 0; // 0..0.38 fractional drop caused by valve leak

  // Active cycle integration
  tracedLoop: PVPoint[] = [];
  lastCompletedLoop: PVPoint[] = [];
  currentCycleWork = 0;
  currentCycleQIn = 0;
  currentCycleQOut = 0;
  hadLeakThisCycle = false;

  // Results & stats
  lastCycle: CycleMetrics | null = null;
  cyclesCompleted = 0;
  totalNetWork = 0;
  cleanCyclesStreak = 0;
  score = 0;

  // Features
  cogeneration = false;
  autoCycle = false;
  leaksEnabled = false;
  leak: ValveLeakState = {
    active: false,
    valve: 'exhaust',
    severity: 0,
    cooldown: 8,
    tightenFlash: 0,
    leaksFixedTotal: 0,
  };

  // Visual particles
  particles: GasParticle[] = [];
  steamPuffs: SteamPuff[] = [];
  heatFlowPhase = 0;
  cogenFlowPhase = 0;
  cycleCelebrateTimer = 0;

  // Callback hooks
  onPhaseChange?: (newPhase: CarnotPhaseIndex) => void;
  onCycleComplete?: (metrics: CycleMetrics) => void;
  onLeakTriggered?: (valve: 'intake' | 'exhaust') => void;

  constructor() {
    this.initParticles(38);
    this.syncStateFromPhase();
    this.tracedLoop = [
      { v: this.volume, p: this.pressure, t: this.temperature, phase: 0 },
    ];
  }

  private initParticles(count: number): void {
    this.particles = [];
    for (let i = 0; i < count; i++) {
      const angle = (i * 2.39996) % (Math.PI * 2);
      const speed = 0.35 + (i % 7) * 0.08;
      this.particles.push({
        x: 0.1 + ((i * 0.618033) % 0.8),
        y: 0.1 + ((i * 0.381966) % 0.8),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 3.2 + (i % 3) * 0.7,
      });
    }
  }

  getCarnotLimit(): number {
    return Math.max(0, 1 - this.tCold / this.tHot);
  }

  getCorners(): CarnotCorners {
    const v1 = V_MIN_BASE;
    const v2 = v1 * EXPANSION_RATIO;
    const tempRatio = this.tHot / this.tCold;
    // Adiabatic relation: T * V^(gamma - 1) = const => V3 / V2 = (Th / Tc)^(1/(gamma - 1))
    // Cap volume ratio gracefully so extreme temps still look legible on the PV graph
    const adiabaticVolRatio = Math.min(Math.pow(tempRatio, 1 / (GAMMA - 1)), 4.2);
    const v3 = v2 * adiabaticVolRatio;
    const v4 = v1 * adiabaticVolRatio;

    const p1 = (NR_SCALE * this.tHot) / v1;
    const p2 = (NR_SCALE * this.tHot) / v2;
    const p3 = (NR_SCALE * this.tCold) / v3;
    const p4 = (NR_SCALE * this.tCold) / v4;

    const vAxisMax = Math.ceil((v3 * 1.18) / 2) * 2;
    const pAxisMax = Math.ceil((p1 * 1.16) / 100) * 100;

    return { v1, p1, v2, p2, v3, p3, v4, p4, vAxisMax, pAxisMax };
  }

  setTemperatures(tHot: number, tCold: number): void {
    const clampedHot = Math.max(450, Math.min(900, Math.round(tHot)));
    const clampedCold = Math.max(250, Math.min(400, Math.round(tCold)));
    if (clampedHot - clampedCold < 100) {
      return;
    }
    this.tHot = clampedHot;
    this.tCold = clampedCold;
    this.syncStateFromPhase();
  }

  /**
   * Compute ideal (V, P, T) at a given (phase, u in [0..1])
   */
  sampleIdealState(phase: CarnotPhaseIndex, u: number): { v: number; p: number; t: number } {
    const c = this.getCorners();
    const t = Math.max(0, Math.min(1, u));

    if (phase === 0) {
      // Isothermal expansion: V1 -> V2 at T_hot
      const v = c.v1 + (c.v2 - c.v1) * t;
      const temp = this.tHot;
      const p = (NR_SCALE * temp) / v;
      return { v, p, t: temp };
    } else if (phase === 1) {
      // Adiabatic expansion: V2 -> V3, P = P2 * (V2/V)^gamma
      const v = c.v2 + (c.v3 - c.v2) * t;
      // Blend exponent slightly if adiabaticVolRatio was capped so curve meets (v3, p3) cleanly
      const effGamma = Math.log(c.p2 / c.p3) / Math.log(c.v3 / c.v2);
      const p = c.p2 * Math.pow(c.v2 / v, effGamma);
      const temp = (p * v) / NR_SCALE;
      return { v, p, t: temp };
    } else if (phase === 2) {
      // Isothermal compression: V3 -> V4 at T_cold
      const v = c.v3 + (c.v4 - c.v3) * t;
      const temp = this.tCold;
      const p = (NR_SCALE * temp) / v;
      return { v, p, t: temp };
    } else {
      // Adiabatic compression: V4 -> V1
      const v = c.v4 + (c.v1 - c.v4) * t;
      const effGamma = Math.log(c.p1 / c.p4) / Math.log(c.v4 / c.v1);
      const p = c.p4 * Math.pow(c.v4 / v, effGamma);
      const temp = (p * v) / NR_SCALE;
      return { v, p, t: temp };
    }
  }

  private syncStateFromPhase(): void {
    const ideal = this.sampleIdealState(this.phase, this.phaseProgress);
    this.volume = ideal.v;
    this.idealPressure = ideal.p;
    // Valve leak reduces actual pressure below ideal curve during expansion/high-pressure phases
    this.pressure = Math.max(20, ideal.p * (1 - this.pressureBleed));
    this.temperature = ideal.t;
  }

  /**
   * Normalized piston height 0 (most compressed, V1) to 1 (most expanded, V3)
   */
  getNormalizedVolume(): number {
    const c = this.getCorners();
    return Math.max(0, Math.min(1, (this.volume - c.v1) / (c.v3 - c.v1)));
  }

  /**
   * Advance the Carnot cycle by `deltaProgress` (where 1.0 = one full phase, 4.0 = full cycle)
   */
  advanceCycle(deltaProgress: number): void {
    if (deltaProgress <= 0) return;

    const steps = Math.max(1, Math.ceil(deltaProgress / 0.04));
    const stepDelta = deltaProgress / steps;

    for (let s = 0; s < steps; s++) {
      let remaining = stepDelta;

      while (remaining > 1e-9) {
        const prevV = this.volume;
        const prevP = this.pressure;
        const activePhase = this.phase;

        const distToEnd = 1 - this.phaseProgress;
        const willComplete = remaining >= distToEnd - 1e-9;
        const chunk = willComplete ? distToEnd : remaining;

        this.phaseProgress = willComplete ? 1 : this.phaseProgress + chunk;
        this.flywheelAngularVel = Math.min(8.5, this.flywheelAngularVel + chunk * 6.5);
        remaining -= chunk;

        this.syncStateFromPhase();

        // Trapezoidal integration of P dV for net mechanical work (J)
        const dV = this.volume - prevV;
        const avgP = 0.5 * (prevP + this.pressure);
        this.currentCycleWork += avgP * dV;

        // Track heat input during Phase 0 (Isothermal Expansion) and heat rejected during Phase 2
        if (activePhase === 0 && dV > 0) {
          this.currentCycleQIn += this.idealPressure * dV;
        } else if (activePhase === 2 && dV < 0) {
          this.currentCycleQOut += Math.abs(this.idealPressure * dV);
        }

        if (this.leak.active) {
          this.hadLeakThisCycle = true;
        }

        // Record trace point at corners or when moved noticeably
        const last = this.tracedLoop[this.tracedLoop.length - 1];
        if (
          willComplete ||
          !last ||
          Math.hypot(this.volume - last.v, (this.pressure - last.p) / 140) > 0.05
        ) {
          this.tracedLoop.push({
            v: this.volume,
            p: this.pressure,
            t: this.temperature,
            phase: activePhase,
          });
        }

        if (willComplete) {
          const nextPhase = ((this.phase + 1) % 4) as CarnotPhaseIndex;
          this.phase = nextPhase;
          this.phaseProgress = 0;
          this.syncStateFromPhase();
          this.onPhaseChange?.(nextPhase);

          if (nextPhase === 0) {
            this.finishCycle();
          }
        }
      }
    }
  }

  /**
   * Drive the piston directly toward a target normalized volume (used when dragging the piston handle)
   */
  dragTowardNormalizedVolume(targetNormV: number): void {
    const currentNormV = this.getNormalizedVolume();
    const isExpanding = this.phase === 0 || this.phase === 1;
    const diff = targetNormV - currentNormV;

    // Only advance forward along the current thermodynamic direction
    if (isExpanding && diff > 0.004) {
      this.advanceCycle(Math.min(0.18, diff * 1.65));
    } else if (!isExpanding && diff < -0.004) {
      this.advanceCycle(Math.min(0.18, Math.abs(diff) * 1.65));
    }
  }

  private finishCycle(): void {
    const qIn = Math.max(1, this.currentCycleQIn);
    const carnotLimit = this.getCarnotLimit();
    // Net work is bounded strictly by Carnot limit * Q_in (numerical safety)
    const maxTheoreticalWork = qIn * carnotLimit;
    const netWork = Math.max(0, Math.min(maxTheoreticalWork, this.currentCycleWork));
    const qOut = Math.max(0, qIn - netWork);
    const qRecovered = this.cogeneration ? qOut * COGEN_RECOVERY_FRACTION : 0;

    const engineEfficiency = Math.min(carnotLimit, netWork / qIn);
    const plantEfficiency = Math.min(0.95, (netWork + qRecovered) / qIn);

    const metrics: CycleMetrics = {
      qIn,
      qOut,
      qRecovered,
      netWork,
      engineEfficiency,
      carnotLimit,
      plantEfficiency,
      hadLeakThisCycle: this.hadLeakThisCycle,
    };

    this.lastCycle = metrics;
    this.lastCompletedLoop = [...this.tracedLoop];
    this.tracedLoop = [
      { v: this.volume, p: this.pressure, t: this.temperature, phase: 0 },
    ];

    this.cyclesCompleted += 1;
    this.totalNetWork += netWork;
    if (!this.hadLeakThisCycle) {
      this.cleanCyclesStreak += 1;
    } else {
      this.cleanCyclesStreak = 0;
    }

    // Score rewards efficient work + clean cycles + cogeneration utilization
    const cyclePoints = Math.round(
      netWork * 0.5 + plantEfficiency * 120 + (this.hadLeakThisCycle ? 0 : 40)
    );
    this.score += cyclePoints;
    this.cycleCelebrateTimer = 1.6;

    // Reset accumulators
    this.currentCycleWork = 0;
    this.currentCycleQIn = 0;
    this.currentCycleQOut = 0;
    this.hadLeakThisCycle = this.leak.active;

    this.onCycleComplete?.(metrics);
  }

  triggerLeak(valve?: 'intake' | 'exhaust'): void {
    if (this.leak.active) return;
    this.leak.active = true;
    this.leak.valve = valve ?? (Math.random() < 0.5 ? 'intake' : 'exhaust');
    this.leak.severity = 0.15;
    this.hadLeakThisCycle = true;
    this.onLeakTriggered?.(this.leak.valve);
  }

  tightenSeal(): boolean {
    if (!this.leak.active) {
      // Still give subtle visual feedback even if already tight
      this.leak.tightenFlash = 0.35;
      return false;
    }
    this.leak.active = false;
    this.leak.severity = 0;
    this.leak.cooldown = 11 + Math.random() * 6;
    this.leak.tightenFlash = 0.75;
    this.leak.leaksFixedTotal += 1;
    this.score += 35;
    return true;
  }

  update(dt: number, isDriving: boolean): void {
    const safeDt = Math.min(dt, 0.05);

    // Advance cycle if holding drive button or auto-cycle is active
    if (isDriving) {
      this.advanceCycle(safeDt * 0.78);
    } else if (this.autoCycle) {
      this.advanceCycle(safeDt * 0.42);
    }

    // Flywheel inertia & decay
    this.flywheelAngle = (this.flywheelAngle + this.flywheelAngularVel * safeDt) % (Math.PI * 2);
    this.flywheelAngularVel *= Math.pow(0.18, safeDt);
    if (this.flywheelAngularVel < 0.05) this.flywheelAngularVel = 0;

    // Thermal arrow animation timers
    this.heatFlowPhase = (this.heatFlowPhase + safeDt * 1.8) % 1;
    this.cogenFlowPhase = (this.cogenFlowPhase + safeDt * 1.4) % 1;
    if (this.cycleCelebrateTimer > 0) {
      this.cycleCelebrateTimer = Math.max(0, this.cycleCelebrateTimer - safeDt);
    }
    if (this.leak.tightenFlash > 0) {
      this.leak.tightenFlash = Math.max(0, this.leak.tightenFlash - safeDt);
    }

    // Leak lifecycle & slow pressure bleed-off
    if (this.leaksEnabled && !this.leak.active) {
      this.leak.cooldown -= safeDt;
      if (this.leak.cooldown <= 0) {
        this.triggerLeak();
      }
    }

    if (this.leak.active) {
      this.leak.severity = Math.min(1, this.leak.severity + safeDt * 0.14);
      // Bleed pressure slowly up to 34% drop
      this.pressureBleed = Math.min(0.34, this.pressureBleed + safeDt * 0.055);
      // Spawn steam puffs from leaking valve
      if (Math.random() < safeDt * 14) {
        this.steamPuffs.push({
          x: 0,
          y: 0,
          vx: (this.leak.valve === 'intake' ? -1 : 1) * (24 + Math.random() * 28),
          vy: -18 - Math.random() * 22,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.4,
          size: 5 + Math.random() * 7,
        });
      }
    } else {
      // Recover pressure smoothly once seal is tightened
      this.pressureBleed = Math.max(0, this.pressureBleed - safeDt * 0.45);
    }
    this.syncStateFromPhase();

    // Update steam puffs
    for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
      const p = this.steamPuffs[i];
      p.life += safeDt;
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      if (p.life >= p.maxLife) {
        this.steamPuffs.splice(i, 1);
      }
    }

    // Update animated gas molecules (speed scales with sqrt(Temperature)!)
    const tempSpeedScale = Math.sqrt(this.temperature / 300) * 0.85;
    for (const pt of this.particles) {
      pt.x += pt.vx * tempSpeedScale * safeDt;
      pt.y += pt.vy * tempSpeedScale * safeDt;
      if (pt.x < 0.06) {
        pt.x = 0.06;
        pt.vx = Math.abs(pt.vx);
      } else if (pt.x > 0.94) {
        pt.x = 0.94;
        pt.vx = -Math.abs(pt.vx);
      }
      if (pt.y < 0.08) {
        pt.y = 0.08;
        pt.vy = Math.abs(pt.vy);
      } else if (pt.y > 0.92) {
        pt.y = 0.92;
        pt.vy = -Math.abs(pt.vy);
      }
    }
  }
}
