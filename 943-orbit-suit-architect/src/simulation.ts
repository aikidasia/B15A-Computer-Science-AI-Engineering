import {
  getMission,
  MAX_SUIT_LAYERS,
  SAFE_MAX_C,
  SAFE_MIN_C,
  TARGET_MAX_C,
  TARGET_MIN_C,
  TARGET_TEMP_C,
} from './data';
import { DebrisEvent, LayerId, MissionConfig, SimState } from './types';

export interface SimCallbacks {
  onDebrisImpact?: (blocked: boolean, damage: number) => void;
  onConceptTrigger?: (conceptId: string) => void;
  onThermalWarn?: () => void;
  onMissionEnd?: (victory: boolean) => void;
}

export class ThermalSim {
  state: SimState;
  mission: MissionConfig;
  private callbacks: SimCallbacks;
  private prevExternalTempC = 100;
  private triggeredEclipseTip = false;
  private triggeredExpansionTip = false;

  constructor(callbacks: SimCallbacks = {}) {
    this.callbacks = callbacks;
    this.mission = getMission(1);
    this.state = this.createInitialState(this.mission, 'title');
  }

  private createInitialState(mission: MissionConfig, screen: SimState['screen']): SimState {
    const totalDurationSec = mission.timeline.reduce((acc, seg) => acc + seg.durationSec, 0);
    const debrisQueue = this.buildDebrisQueue(mission);
    const firstSeg = mission.timeline[0];
    this.prevExternalTempC = firstSeg.externalTempC;
    this.triggeredEclipseTip = false;
    this.triggeredExpansionTip = false;

    return {
      screen,
      missionId: mission.id,
      elapsedSec: 0,
      totalDurationSec,
      progress: 0,
      internalTempC: TARGET_TEMP_C,
      externalTempC: firstSeg.externalTempC,
      sunIntensity: firstSeg.sunIntensity,
      phaseKind: firstSeg.kind,
      phaseLabel: firstSeg.label,
      layers: [],
      maxLayers: MAX_SUIT_LAYERS,
      bodyHeatW: 120,
      solarHeatW: 0,
      radiativeLossW: 0,
      coolingW: 0,
      netHeatW: 0,
      thermalStability: 100,
      suitIntegrity: 100,
      targetHoldSec: 0,
      score: 0,
      timeScale: 1,
      tutorialStep: mission.isTutorial ? 0 : -1,
      debrisQueue,
      lastImpactAt: -10,
      lastImpactBlocked: true,
      expansionStressActive: false,
      failReason: '',
    };
  }

  private buildDebrisQueue(mission: MissionConfig): DebrisEvent[] {
    const events: DebrisEvent[] = [];
    let tCursor = 0;
    let id = 1;
    for (const seg of mission.timeline) {
      const count = seg.debrisCount ?? 0;
      for (let i = 0; i < count; i++) {
        const frac = (i + 1) / (count + 1);
        events.push({
          id: id++,
          timeSec: tCursor + seg.durationSec * frac,
          resolved: false,
          blocked: false,
        });
      }
      tCursor += seg.durationSec;
    }
    return events;
  }

  loadMission(missionId: number, startImmediately = true): void {
    this.mission = getMission(missionId);
    this.state = this.createInitialState(this.mission, startImmediately ? 'playing' : 'title');
    this.recomputeHeatFlux();
  }

  addLayer(layerId: LayerId): boolean {
    if (!this.mission.unlockedLayers.includes(layerId)) return false;
    if (this.state.layers.length >= this.state.maxLayers) return false;
    this.state.layers.push(layerId);
    this.updateTutorialProgress();
    this.recomputeHeatFlux();
    return true;
  }

  removeLayer(index: number): boolean {
    if (index < 0 || index >= this.state.layers.length) return false;
    this.state.layers.splice(index, 1);
    this.updateTutorialProgress();
    this.recomputeHeatFlux();
    return true;
  }

  setTimeScale(scale: number): void {
    this.state.timeScale = scale === 2 ? 2 : 1;
  }

  pause(): void {
    if (this.state.screen === 'playing') {
      this.state.screen = 'paused';
    }
  }

  resume(): void {
    if (this.state.screen === 'paused') {
      this.state.screen = 'playing';
    }
  }

  private updateTutorialProgress(): void {
    if (!this.mission.isTutorial || this.state.tutorialStep < 0) return;
    const hasMylar = this.state.layers.includes('mylar');
    const hasSub = this.state.layers.includes('sublimator');
    if (this.state.tutorialStep === 0 && hasMylar) {
      this.state.tutorialStep = 1;
    }
    if (this.state.tutorialStep === 1 && hasMylar && hasSub) {
      this.state.tutorialStep = 2;
    }
  }

  private sampleEnvironment(elapsed: number): {
    externalTempC: number;
    sunIntensity: number;
    kind: SimState['phaseKind'];
    label: string;
  } {
    let cursor = 0;
    const segs = this.mission.timeline;
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      const segEnd = cursor + seg.durationSec;
      if (elapsed <= segEnd || i === segs.length - 1) {
        const localT = Math.max(0, elapsed - cursor);
        // Smooth 3-second ramp at segment start from previous segment
        if (i > 0 && localT < 3.0) {
          const prev = segs[i - 1];
          const alpha = localT / 3.0;
          const ease = alpha * alpha * (3 - 2 * alpha);
          return {
            externalTempC: prev.externalTempC + (seg.externalTempC - prev.externalTempC) * ease,
            sunIntensity: prev.sunIntensity + (seg.sunIntensity - prev.sunIntensity) * ease,
            kind: seg.kind,
            label: seg.label,
          };
        }
        return {
          externalTempC: seg.externalTempC,
          sunIntensity: seg.sunIntensity,
          kind: seg.kind,
          label: seg.label,
        };
      }
      cursor = segEnd;
    }
    const last = segs[segs.length - 1];
    return {
      externalTempC: last.externalTempC,
      sunIntensity: last.sunIntensity,
      kind: last.kind,
      label: last.label,
    };
  }

  recomputeHeatFlux(): void {
    const s = this.state;
    const mylarCount = s.layers.filter((l) => l === 'mylar').length;
    const kevlarCount = s.layers.filter((l) => l === 'kevlar').length;
    const subCount = s.layers.filter((l) => l === 'sublimator').length;
    const aeroCount = s.layers.filter((l) => l === 'aerogel').length;

    const bodyHeatW = 120;
    const solarHeatW =
      240 * s.sunIntensity * Math.pow(0.34, mylarCount) * Math.pow(0.84, kevlarCount);

    const tempDiff = Math.max(0, s.internalTempC - s.externalTempC);
    const radiativeLossW =
      (tempDiff / 160) *
      260 *
      Math.pow(0.45, mylarCount) *
      Math.pow(0.82, kevlarCount) *
      Math.pow(0.72, aeroCount);

    const coolingW = subCount * 135;

    s.bodyHeatW = bodyHeatW;
    s.solarHeatW = Math.round(solarHeatW);
    s.radiativeLossW = Math.round(radiativeLossW);
    s.coolingW = Math.round(coolingW);
    s.netHeatW = Math.round(bodyHeatW + solarHeatW - radiativeLossW - coolingW);
  }

  step(rawDt: number): void {
    const s = this.state;
    if (s.screen !== 'playing') return;

    const dt = Math.min(rawDt, 0.1) * s.timeScale;
    s.elapsedSec = Math.min(s.totalDurationSec, s.elapsedSec + dt);
    s.progress = s.totalDurationSec > 0 ? s.elapsedSec / s.totalDurationSec : 1;

    const env = this.sampleEnvironment(s.elapsedSec);
    const tempRate = Math.abs(env.externalTempC - this.prevExternalTempC) / Math.max(dt, 0.001);
    this.prevExternalTempC = env.externalTempC;

    s.externalTempC = env.externalTempC;
    s.sunIntensity = env.sunIntensity;
    s.phaseKind = env.kind;
    s.phaseLabel = env.label;

    // Contextual eclipse tip on first eclipse entry
    if (s.phaseKind === 'eclipse' && !this.triggeredEclipseTip) {
      this.triggeredEclipseTip = true;
      if (this.mission.isTutorial && s.tutorialStep >= 0) {
        s.tutorialStep = 3;
      }
      this.callbacks.onConceptTrigger?.('eclipse_balance');
    }

    this.recomputeHeatFlux();

    // Update internal suit temperature
    const thermalMass = 68;
    s.internalTempC = Math.max(-40, Math.min(75, s.internalTempC + (s.netHeatW / thermalMass) * dt));

    // Check target zone & thermal stability
    const inTarget = s.internalTempC >= TARGET_MIN_C && s.internalTempC <= TARGET_MAX_C;
    const outOfSafe = s.internalTempC < SAFE_MIN_C || s.internalTempC > SAFE_MAX_C;

    if (inTarget) {
      s.targetHoldSec += dt;
      s.thermalStability = Math.min(100, s.thermalStability + 4.5 * dt);
      s.score += Math.round(28 * dt * 10) / 10;
    } else if (outOfSafe) {
      const severity =
        s.internalTempC > SAFE_MAX_C
          ? s.internalTempC - SAFE_MAX_C
          : SAFE_MIN_C - s.internalTempC;
      s.thermalStability = Math.max(0, s.thermalStability - (6.5 + severity * 0.75) * dt);
      this.callbacks.onThermalWarn?.();
    } else {
      // Mild drift outside 18-24°C but still inside 10-34°C safe envelope
      s.score += Math.round(8 * dt * 10) / 10;
    }

    // Thermal expansion joint stress on extreme rapid swings (Mission 4)
    const aeroCount = s.layers.filter((l) => l === 'aerogel').length;
    if (this.mission.hasThermalExpansion && tempRate > 28 && aeroCount === 0) {
      s.expansionStressActive = true;
      s.suitIntegrity = Math.max(0, s.suitIntegrity - 5.2 * dt);
      if (!this.triggeredExpansionTip) {
        this.triggeredExpansionTip = true;
        this.callbacks.onConceptTrigger?.('thermal_expansion');
      }
    } else {
      s.expansionStressActive = false;
    }

    // Resolve scheduled micrometeoroid impacts
    const kevlarCount = s.layers.filter((l) => l === 'kevlar').length;
    for (const ev of s.debrisQueue) {
      if (!ev.resolved && s.elapsedSec >= ev.timeSec) {
        ev.resolved = true;
        const damage = kevlarCount >= 2 ? 0 : kevlarCount === 1 ? 5 : 26;
        ev.blocked = kevlarCount >= 1;
        s.suitIntegrity = Math.max(0, s.suitIntegrity - damage);
        s.lastImpactAt = s.elapsedSec;
        s.lastImpactBlocked = ev.blocked;
        if (ev.blocked) {
          s.score += 65;
        }
        this.callbacks.onDebrisImpact?.(ev.blocked, damage);
      }
    }

    // Check failure
    if (s.thermalStability <= 0) {
      s.screen = 'gameover';
      s.failReason =
        s.internalTempC > TARGET_TEMP_C
          ? 'Suit Overheated! Stack Reflective Mylar and Water-Sublimators to dump excess heat.'
          : 'Suit Froze! Remove extra Cooling Loops in Eclipse and add Mylar to trap body heat.';
      this.callbacks.onMissionEnd?.(false);
      return;
    }
    if (s.suitIntegrity <= 0) {
      s.screen = 'gameover';
      s.failReason = this.mission.hasThermalExpansion
        ? 'Suit Pressure Seal Breached! Use Kevlar for debris and Aerogel for joint thermal expansion.'
        : 'Suit Punctured by Micrometeoroids! Keep at least one Kevlar layer installed during debris waves.';
      this.callbacks.onMissionEnd?.(false);
      return;
    }

    // Check mission completion
    if (s.elapsedSec >= s.totalDurationSec) {
      s.screen = 'victory';
      const bonus = Math.round(s.suitIntegrity * 2 + s.thermalStability * 2);
      s.score = Math.round(s.score + bonus);
      this.callbacks.onMissionEnd?.(true);
    }
  }
}
