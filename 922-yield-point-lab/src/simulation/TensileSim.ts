import EventEmitter from 'eventemitter3';
import {
  classifyPhase,
  evaluateEnvelopeStress,
  getEffectiveFractureStrain,
  getElasticSlopeMPaPerPct,
  MATERIALS,
} from '../data/materials';
import { CHALLENGES, TUTORIAL_STEPS } from '../data/education';
import type {
  ChallengeEvalResult,
  ChallengeSpec,
  GameMode,
  HazardType,
  MaterialId,
  SamplePhase,
  ScreenState,
  SimSnapshot,
  StressStrainPoint,
} from '../types';
import type { SfxKey } from '../audio/LabAudio';

export interface SimEvents {
  state: (snap: SimSnapshot) => void;
  sfx: (key: SfxKey, opts?: { rate?: number; volume?: number; minGapMs?: number }) => void;
  snap: (materialId: MaterialId, stressMPa: number, strainPct: number) => void;
  vocab: (vocabId: string) => void;
  challenge_result: (res: ChallengeEvalResult) => void;
}

export class TensileSim extends EventEmitter<SimEvents> {
  public screen: ScreenState = 'title';
  public mode: GameMode = 'free';
  public materialId: MaterialId = 'steel';

  public strainPct = 0;
  public stressMPa = 0;
  public peakStrainPct = 0;
  public peakStressMPa = 0;
  public plasticStrainPct = 0;
  public phase: SamplePhase = 'elastic';
  public yieldCrossed = false;
  public fractured = false;
  public dangerRatio = 0;
  public neckingRatio = 0;

  public fatigueCycles = 0;
  public fatigueDamage = 0;
  public activeHazard: HazardType = 'none';
  public hazardTimer = 0;

  public isPulling = false;
  public isReleasing = false;
  public isAutoTesting = false;
  public paused = false;

  public activeChallengeId: string = CHALLENGES[0].id;
  public completedChallenges: Set<string> = new Set();
  public lastChallengeResult: ChallengeEvalResult | null = null;
  public unlockedVocab: Set<string> = new Set();
  public score = 0;

  public tutorialActive = true;
  public tutorialStepIndex = 0;
  public muted = false;

  public tracePoints: StressStrainPoint[] = [{ strainPct: 0, stressMPa: 0, phase: 'elastic' }];
  public materialsTested: Set<MaterialId> = new Set(['steel']);

  private hydraulicSfxCooldown = 0;
  private autoTestElapsed = 0;
  private autoTestDuration = 3.2;
  private fatigueBaseStrain = 0;
  private fatigueWavePhase = 0;
  private fatigueCyclesRemaining = 0;
  private overloadTargetStrain = 0;

  public startLab(skipTutorial = false): void {
    this.screen = 'playing';
    this.tutorialActive = !skipTutorial;
    this.tutorialStepIndex = 0;
    this.mode = 'free';
    this.selectMaterial('steel', true);
    this.emit('sfx', 'clamp');
    this.emitState();
  }

  public setMode(mode: GameMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.isAutoTesting = false;
    this.activeHazard = 'none';
    this.lastChallengeResult = null;
    if (mode === 'challenge') {
      this.tutorialActive = false;
      this.triggerVocab('safety_factor');
    }
    this.resetSample(true);
    this.emit('sfx', 'click');
    this.emitState();
  }

  public selectChallenge(challengeId: string): void {
    const exists = CHALLENGES.find((c) => c.id === challengeId);
    if (!exists) return;
    this.activeChallengeId = challengeId;
    this.mode = 'challenge';
    this.tutorialActive = false;
    this.lastChallengeResult = null;
    this.resetSample(true);
    this.emit('sfx', 'click');
    this.emitState();
  }

  public getActiveChallenge(): ChallengeSpec {
    return CHALLENGES.find((c) => c.id === this.activeChallengeId) ?? CHALLENGES[0];
  }

  public selectMaterial(id: MaterialId, silent = false): void {
    this.materialId = id;
    this.materialsTested.add(id);
    if (this.materialsTested.size >= 2) {
      this.triggerVocab('youngs_modulus');
    }
    this.resetSample(true);
    if (!silent) {
      this.emit('sfx', 'clamp');
    }
    this.emitState();
  }

  public resetSample(silent = false): void {
    this.strainPct = 0;
    this.stressMPa = 0;
    this.peakStrainPct = 0;
    this.peakStressMPa = 0;
    this.plasticStrainPct = 0;
    this.phase = 'elastic';
    this.yieldCrossed = false;
    this.fractured = false;
    this.dangerRatio = 0;
    this.neckingRatio = 0;
    this.fatigueCycles = 0;
    this.fatigueDamage = 0;
    this.activeHazard = 'none';
    this.hazardTimer = 0;
    this.isPulling = false;
    this.isReleasing = false;
    this.isAutoTesting = false;
    this.autoTestElapsed = 0;
    this.fatigueCyclesRemaining = 0;
    this.tracePoints = [{ strainPct: 0, stressMPa: 0, phase: 'elastic' }];
    if (!silent) {
      this.emit('sfx', 'clamp');
    }
    this.emitState();
  }

  public setPulling(pulling: boolean): void {
    if (this.screen !== 'playing' || this.fractured || this.isAutoTesting) {
      this.isPulling = false;
      return;
    }
    if (pulling) {
      this.isReleasing = false;
      this.activeHazard = 'none';
    }
    this.isPulling = pulling;
    this.emitState();
  }

  public nudgeStrain(deltaNormalized: number): void {
    if (this.screen !== 'playing' || this.fractured || this.isAutoTesting) return;
    this.isReleasing = false;
    this.activeHazard = 'none';
    const mat = MATERIALS[this.materialId];
    const effFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);
    const deltaStrain = deltaNormalized * effFrac;
    if (deltaStrain > 0) {
      this.applyStrain(this.strainPct + deltaStrain, false);
      this.emit('sfx', 'hydraulic', { rate: 0.95 + this.dangerRatio * 0.4, minGapMs: 90 });
    } else if (deltaStrain < 0) {
      const next = Math.max(this.plasticStrainPct, this.strainPct + deltaStrain);
      this.applyStrain(next, true);
      this.emit('sfx', 'release', { minGapMs: 120 });
    }
    this.emitState();
  }

  public setTargetSlider(norm01: number): void {
    if (this.screen !== 'playing' || this.fractured || this.isAutoTesting) return;
    const mat = MATERIALS[this.materialId];
    const effFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);
    const targetStrain = Math.max(this.plasticStrainPct, Math.min(effFrac * 1.01, norm01 * effFrac));
    const unloading = targetStrain < this.strainPct;
    this.isReleasing = false;
    this.applyStrain(targetStrain, unloading);
    this.emitState();
  }

  public releaseLoad(): void {
    if (this.screen !== 'playing' || this.fractured || this.isAutoTesting) return;
    if (this.strainPct <= this.plasticStrainPct + 0.001) return;
    this.isPulling = false;
    this.activeHazard = 'none';
    this.isReleasing = true;
    this.emit('sfx', 'release');

    if (!this.yieldCrossed && this.strainPct > 0.05) {
      this.triggerVocab('elastic_limit');
      if (this.tutorialActive && this.tutorialStepIndex === 1) {
        this.tutorialStepIndex = 2;
      }
    }
    this.emitState();
  }

  public triggerOverloadSpike(): void {
    if (this.screen !== 'playing' || this.fractured || this.isAutoTesting) return;
    const mat = MATERIALS[this.materialId];
    const effFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);
    this.activeHazard = 'overload';
    this.hazardTimer = 1.4;
    this.isPulling = false;
    this.isReleasing = false;
    this.overloadTargetStrain = Math.min(effFrac * 1.04, this.strainPct + effFrac * 0.42);
    this.emit('sfx', 'warning');
    this.triggerVocab('safety_factor');
    this.emitState();
  }

  public triggerFatigueCycling(): void {
    if (this.screen !== 'playing' || this.fractured || this.isAutoTesting) return;
    const mat = MATERIALS[this.materialId];
    const effFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);
    this.activeHazard = 'fatigue';
    this.isPulling = false;
    this.isReleasing = false;
    this.fatigueBaseStrain = Math.max(this.strainPct, effFrac * 0.32);
    this.fatigueWavePhase = 0;
    this.fatigueCyclesRemaining = 5;
    this.hazardTimer = 2.6;
    this.emit('sfx', 'warning');
    this.triggerVocab('fatigue_cycling');
    this.emitState();
  }

  public runChallengeCertification(): void {
    if (this.screen !== 'playing' || this.mode !== 'challenge' || this.isAutoTesting) return;
    this.resetSample(true);
    this.lastChallengeResult = null;
    this.isAutoTesting = true;
    this.autoTestElapsed = 0;
    this.autoTestDuration = 3.2;
    const ch = this.getActiveChallenge();
    this.activeHazard = ch.hazard;
    this.emit('sfx', 'clamp');
    if (ch.hazard === 'fatigue') this.triggerVocab('fatigue_cycling');
    if (ch.hazard === 'overload') this.triggerVocab('safety_factor');
    this.emitState();
  }

  public skipTutorial(): void {
    this.tutorialActive = false;
    this.emit('sfx', 'click');
    this.emitState();
  }

  public replayTutorial(): void {
    this.mode = 'free';
    this.tutorialActive = true;
    this.tutorialStepIndex = 0;
    this.selectMaterial('steel', true);
    this.emit('sfx', 'click');
    this.emitState();
  }

  private triggerVocab(vocabId: string): void {
    if (this.unlockedVocab.has(vocabId)) return;
    this.unlockedVocab.add(vocabId);
    this.emit('vocab', vocabId);
  }

  public step(dt: number): void {
    if (this.paused || this.screen !== 'playing') return;
    const clampedDt = Math.min(dt, 0.05);
    this.hydraulicSfxCooldown = Math.max(0, this.hydraulicSfxCooldown - clampedDt);

    if (this.isAutoTesting) {
      this.stepChallengeAutoTest(clampedDt);
      return;
    }

    if (this.fractured) return;

    const mat = MATERIALS[this.materialId];
    const effFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);

    // Free Lab Overload Spike hazard
    if (this.activeHazard === 'overload') {
      this.hazardTimer -= clampedDt;
      const spikeRate = effFrac * 1.15;
      const next = Math.min(this.overloadTargetStrain, this.strainPct + spikeRate * clampedDt);
      this.applyStrain(next, false);
      if (this.strainPct >= this.overloadTargetStrain - 0.001 || this.hazardTimer <= 0 || this.fractured) {
        this.activeHazard = 'none';
      }
      this.emitState();
      return;
    }

    // Free Lab Fatigue Cycling hazard
    if (this.activeHazard === 'fatigue') {
      this.fatigueWavePhase += clampedDt * Math.PI * 4.2;
      const completedWaves = Math.floor(this.fatigueWavePhase / (Math.PI * 2));
      const amp = effFrac * 0.24;
      const target = Math.max(
        this.plasticStrainPct,
        this.fatigueBaseStrain + Math.sin(this.fatigueWavePhase) * amp
      );
      const unloading = target < this.strainPct;
      this.applyStrain(target, unloading);

      if (completedWaves > 0) {
        this.fatigueWavePhase -= completedWaves * Math.PI * 2;
        this.fatigueCycles += completedWaves;
        this.fatigueCyclesRemaining -= completedWaves;
        // Accumulate micro-fracture fatigue damage
        const dmgPerCycle = mat.id === 'glass' ? 0.24 : mat.id === 'rubber' ? 0.09 : 0.11;
        this.fatigueDamage = Math.min(0.95, this.fatigueDamage + dmgPerCycle * completedWaves);
        this.emit('sfx', 'hydraulic', { rate: 1.15, minGapMs: 120 });

        // Check if fatigue lowered fracture threshold below current peak!
        const newFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);
        if (this.strainPct >= newFrac) {
          this.fractureNow();
          return;
        }
      }
      if (this.fatigueCyclesRemaining <= 0) {
        this.activeHazard = 'none';
      }
      this.emitState();
      return;
    }

    // Manual pulling
    if (this.isPulling) {
      // Smooth elastic crawl then steady plastic elongation
      const inElastic = this.strainPct < mat.yieldStrainPct;
      const rate = inElastic ? Math.max(effFrac * 0.16, mat.yieldStrainPct * 0.65) : effFrac * 0.24;
      this.applyStrain(this.strainPct + rate * clampedDt, false);

      if (this.hydraulicSfxCooldown <= 0) {
        this.hydraulicSfxCooldown = 0.16;
        this.emit('sfx', 'hydraulic', {
          rate: 0.85 + this.dangerRatio * 0.55,
          volume: 0.42,
          minGapMs: 110,
        });
      }

      // Advance tutorial step 0 -> 1 once player stretches into elastic zone
      if (
        this.tutorialActive &&
        this.tutorialStepIndex === 0 &&
        this.stressMPa >= 110 &&
        !this.yieldCrossed
      ) {
        this.tutorialStepIndex = 1;
      }

      this.emitState();
      return;
    }

    // Elastic recoil release
    if (this.isReleasing) {
      const recoilRate = Math.max(effFrac * 0.9, 1.5);
      const next = Math.max(this.plasticStrainPct, this.strainPct - recoilRate * clampedDt);
      this.applyStrain(next, true);
      if (next <= this.plasticStrainPct + 0.0005) {
        this.strainPct = this.plasticStrainPct;
        this.stressMPa = 0;
        this.isReleasing = false;
      }
      this.emitState();
    }
  }

  private stepChallengeAutoTest(dt: number): void {
    const ch = this.getActiveChallenge();
    const mat = MATERIALS[this.materialId];
    this.autoTestElapsed += dt;
    const progress = Math.min(1, this.autoTestElapsed / this.autoTestDuration);

    // Compute target stress along challenge loading profile
    let targetStress = 0;
    if (ch.hazard === 'fatigue') {
      // Ramp to operating load, then 5 rapid turbulence stress waves up to peakHazardLoadMPa
      if (progress < 0.25) {
        targetStress = ch.operatingLoadMPa * (progress / 0.25);
      } else {
        const waveT = (progress - 0.25) / 0.75;
        const wave = Math.sin(waveT * Math.PI * 10);
        targetStress = ch.operatingLoadMPa + (ch.peakHazardLoadMPa - ch.operatingLoadMPa) * Math.max(0, wave);
        const targetCycles = Math.floor(waveT * 5);
        if (targetCycles > this.fatigueCycles) {
          this.fatigueCycles = targetCycles;
          const dmgStep = mat.id === 'glass' ? 0.22 : mat.id === 'rubber' ? 0.1 : 0.06;
          this.fatigueDamage = Math.min(0.95, this.fatigueDamage + dmgStep);
          this.emit('sfx', 'hydraulic', { rate: 1.15, minGapMs: 120 });
        }
      }
    } else if (ch.hazard === 'overload') {
      // Ramp to operating load (0..0.45), hold briefly, then sudden spike to peakHazardLoadMPa (0.55..0.9)
      if (progress < 0.45) {
        targetStress = ch.operatingLoadMPa * (progress / 0.45);
      } else if (progress < 0.55) {
        targetStress = ch.operatingLoadMPa;
      } else {
        const spikeT = Math.min(1, (progress - 0.55) / 0.3);
        if (spikeT < 0.1 && this.hazardTimer <= 0) {
          this.hazardTimer = 1;
          this.emit('sfx', 'warning');
        }
        targetStress = ch.operatingLoadMPa + (ch.peakHazardLoadMPa - ch.operatingLoadMPa) * spikeT;
      }
    } else {
      // Thermal + aerodynamic pressure pulse
      targetStress = ch.peakHazardLoadMPa * Math.min(1, progress / 0.75);
    }

    // Invert envelope stress -> strain for the active material
    const effFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);
    const targetStrain = this.findStrainForTargetStress(mat, targetStress, effFrac);
    const unloading = targetStrain < this.strainPct;
    this.applyStrain(targetStrain, unloading);

    // Thermal failure check during heat shield test (metals/rubber soften & fail at 1000°C)
    if (ch.minTempC !== null && mat.maxTempC < ch.minTempC && progress > 0.65 && !this.fractured) {
      this.dangerRatio = Math.min(1, (progress - 0.45) / 0.25);
      if (progress >= 0.72) {
        this.fractureNow();
      }
    }

    if (this.fractured || progress >= 1) {
      this.isAutoTesting = false;
      this.activeHazard = 'none';
      const result = this.evaluateChallenge(ch, mat);
      this.lastChallengeResult = result;
      if (result.passed) {
        if (!this.completedChallenges.has(ch.id)) {
          this.completedChallenges.add(ch.id);
          this.score += result.scoreAwarded;
        }
        this.emit('sfx', 'success');
      } else {
        this.emit('sfx', 'warning');
      }
      this.emit('challenge_result', result);
    }
    this.emitState();
  }

  private findStrainForTargetStress(
    mat: typeof MATERIALS.steel,
    targetStressMPa: number,
    effFrac: number
  ): number {
    // If targetStress exceeds material's effective UTS, drive straight to fracture!
    const effUts = mat.utsMPa * Math.max(0.55, 1 - this.fatigueDamage * 0.42);
    if (targetStressMPa >= effUts * 0.995) {
      return effFrac * 1.02;
    }
    // Binary search on ascending portion [0, utsStrain]
    const maxAsc = Math.min(effFrac, mat.utsStrainPct * Math.max(0.65, 1 - this.fatigueDamage * 0.3));
    let lo = 0;
    let hi = maxAsc;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) * 0.5;
      const s = evaluateEnvelopeStress(mat, mid, this.fatigueDamage);
      if (s < targetStressMPa) lo = mid;
      else hi = mid;
    }
    return Math.max(this.plasticStrainPct, (lo + hi) * 0.5);
  }

  private evaluateChallenge(ch: ChallengeSpec, mat: typeof MATERIALS.steel): ChallengeEvalResult {
    const reasons: string[] = [];
    let passed = true;

    const refStrength = mat.yieldStrengthMPa ?? mat.utsMPa;
    const sf = refStrength / ch.operatingLoadMPa;

    if (this.fractured) {
      passed = false;
      if (ch.minTempC !== null && mat.maxTempC < ch.minTempC) {
        reasons.push(
          `Thermal failure: ${mat.shortName} only handles ${mat.maxTempC}°C, well below the ${ch.minTempC}°C re-entry heat.`
        );
      } else {
        reasons.push(
          `Sample fractured during the ${ch.hazardLabel}! Peak load (${ch.peakHazardLoadMPa} MPa) exceeded safe capacity.`
        );
      }
    }

    if (sf < ch.requiredSafetyFactor - 0.05) {
      passed = false;
      reasons.push(
        `Safety Factor too low: achieved ${sf.toFixed(2)}× (needs ≥ ${ch.requiredSafetyFactor.toFixed(1)}×).`
      );
    }

    if (ch.maxDensityGCm3 !== null && mat.densityGCm3 > ch.maxDensityGCm3) {
      passed = false;
      reasons.push(
        `Too heavy: ${mat.shortName} density is ${mat.densityGCm3.toFixed(2)} g/cm³ (limit ≤ ${ch.maxDensityGCm3.toFixed(1)} g/cm³).`
      );
    }

    if (ch.minTempC !== null && mat.maxTempC < ch.minTempC && !this.fractured) {
      passed = false;
      reasons.push(
        `Heat limit exceeded: ${mat.shortName} softens above ${mat.maxTempC}°C (needs ≥ ${ch.minTempC}°C).`
      );
    }

    if (ch.requiresDuctileWarning && mat.ductilityClass === 'Brittle') {
      passed = false;
      reasons.push(
        `Brittle hazard: ${mat.shortName} shatters with zero warning bend—unsafe for this structure.`
      );
    }

    if (ch.maxOperatingStrainPct !== null && this.peakStrainPct > ch.maxOperatingStrainPct) {
      passed = false;
      reasons.push(
        `Too much flex: stretched ${this.peakStrainPct.toFixed(1)}% (max allowed ${ch.maxOperatingStrainPct.toFixed(1)}%).`
      );
    }

    if (passed) {
      reasons.push(ch.successNote);
    }

    return {
      challengeId: ch.id,
      materialId: mat.id,
      passed,
      headline: passed ? 'CERTIFICATION PASSED!' : 'CERTIFICATION FAILED',
      reasons,
      safetyFactorAchieved: sf,
      scoreAwarded: passed ? 250 : 0,
    };
  }

  private applyStrain(nextStrainPct: number, unloading: boolean): void {
    const mat = MATERIALS[this.materialId];
    const effFrac = getEffectiveFractureStrain(mat, this.fatigueDamage);

    if (nextStrainPct >= effFrac) {
      this.strainPct = effFrac;
      this.stressMPa = evaluateEnvelopeStress(mat, effFrac, this.fatigueDamage);
      this.peakStrainPct = Math.max(this.peakStrainPct, effFrac);
      this.peakStressMPa = Math.max(this.peakStressMPa, this.stressMPa);
      this.fractureNow();
      return;
    }

    this.strainPct = Math.max(0, nextStrainPct);

    if (this.strainPct > this.peakStrainPct) {
      // Loading along the virgin stress-strain envelope
      this.peakStrainPct = this.strainPct;
      this.stressMPa = evaluateEnvelopeStress(mat, this.strainPct, this.fatigueDamage);
      this.peakStressMPa = Math.max(this.peakStressMPa, this.stressMPa);

      // Update permanent plastic strain if past Yield Point
      if (mat.id !== 'glass' && mat.id !== 'rubber' && this.strainPct > mat.yieldStrainPct) {
        const slope = getElasticSlopeMPaPerPct(mat);
        const elasticPart = this.stressMPa / Math.max(0.1, slope);
        this.plasticStrainPct = Math.max(0, this.strainPct - elasticPart);
        if (!this.yieldCrossed) {
          this.yieldCrossed = true;
          this.emit('sfx', 'yield');
          this.triggerVocab('yield_strength');
          if (this.tutorialActive && this.tutorialStepIndex === 2) {
            this.tutorialStepIndex = 3;
          }
        }
      }
    } else {
      // Unloading or reloading inside the elastic spring-back line
      if (mat.id === 'rubber') {
        this.stressMPa = evaluateEnvelopeStress(mat, this.strainPct, this.fatigueDamage);
      } else {
        const slope = getElasticSlopeMPaPerPct(mat);
        this.stressMPa = Math.max(0, slope * (this.strainPct - this.plasticStrainPct));
      }
    }

    this.phase = classifyPhase(mat, this.strainPct, this.peakStrainPct, false, this.fatigueDamage);

    // Danger ratio (0..1) ramps sharply as we approach ultimate breaking point
    const progressToBreak = this.strainPct / Math.max(0.01, effFrac);
    this.dangerRatio = Math.max(0, Math.min(1, (progressToBreak - 0.55) / 0.45));

    // Necking ratio (0..1) starts after yield and peaks at fracture for ductile metals
    if (mat.maxNecking > 0 && this.strainPct > mat.yieldStrainPct) {
      const neckT = (this.strainPct - mat.yieldStrainPct) / Math.max(0.01, effFrac - mat.yieldStrainPct);
      this.neckingRatio = Math.min(1, Math.pow(neckT, 1.35));
    } else {
      this.neckingRatio = 0;
    }

    this.recordTracePoint(unloading);
  }

  private fractureNow(): void {
    if (this.fractured) return;
    const mat = MATERIALS[this.materialId];
    this.fractured = true;
    this.isPulling = false;
    this.isReleasing = false;
    this.phase = 'fractured';
    this.dangerRatio = 1;
    this.recordTracePoint(false);
    // Drop stress to 0 at fracture strain on the graph
    this.tracePoints.push({
      strainPct: this.strainPct,
      stressMPa: 0,
      phase: 'fractured',
    });

    const snapSfx: SfxKey =
      mat.id === 'glass' ? 'snap_brittle' : mat.id === 'rubber' ? 'snap_rubber' : 'snap_ductile';
    this.emit('sfx', snapSfx);
    this.emit('snap', mat.id, this.peakStressMPa, this.strainPct);
    this.triggerVocab('ductile_vs_brittle');

    if (this.mode === 'free') {
      this.score += 50;
    }
    if (this.tutorialActive && this.tutorialStepIndex >= 2) {
      this.tutorialActive = false;
      this.tutorialStepIndex = TUTORIAL_STEPS.length;
    }
    this.stressMPa = 0;
    this.emitState();
  }

  private recordTracePoint(unloading: boolean): void {
    const last = this.tracePoints[this.tracePoints.length - 1];
    const mat = MATERIALS[this.materialId];
    const minDs = mat.graphMaxStrainPct * 0.006;
    const minDStress = mat.graphMaxMPa * 0.008;
    if (
      !last ||
      Math.abs(this.strainPct - last.strainPct) >= minDs ||
      Math.abs(this.stressMPa - last.stressMPa) >= minDStress ||
      last.phase !== this.phase
    ) {
      this.tracePoints.push({
        strainPct: this.strainPct,
        stressMPa: this.stressMPa,
        phase: this.phase,
        unloading,
      });
      if (this.tracePoints.length > 600) {
        this.tracePoints.splice(1, 1);
      }
    }
  }

  public getSnapshot(): SimSnapshot {
    return {
      screen: this.screen,
      mode: this.mode,
      materialId: this.materialId,
      strainPct: this.strainPct,
      stressMPa: this.stressMPa,
      peakStrainPct: this.peakStrainPct,
      peakStressMPa: this.peakStressMPa,
      plasticStrainPct: this.plasticStrainPct,
      phase: this.phase,
      yieldCrossed: this.yieldCrossed,
      fractured: this.fractured,
      dangerRatio: this.dangerRatio,
      neckingRatio: this.neckingRatio,
      fatigueCycles: this.fatigueCycles,
      fatigueDamage: this.fatigueDamage,
      activeHazard: this.activeHazard,
      hazardTimer: this.hazardTimer,
      isPulling: this.isPulling,
      isReleasing: this.isReleasing,
      isAutoTesting: this.isAutoTesting,
      activeChallengeId: this.activeChallengeId,
      completedChallenges: Array.from(this.completedChallenges),
      lastChallengeResult: this.lastChallengeResult,
      unlockedVocab: Array.from(this.unlockedVocab),
      score: this.score,
      tutorialActive: this.tutorialActive,
      tutorialStepIndex: this.tutorialStepIndex,
      muted: this.muted,
    };
  }

  public emitState(): void {
    this.emit('state', this.getSnapshot());
  }
}
