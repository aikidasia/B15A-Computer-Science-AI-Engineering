import { MissionDef, PortOutput, SimParams, SimSnapshot, TrayState } from '../types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export class DistillationSim {
  private mission: MissionDef;
  public params: SimParams;
  public elapsedSeconds = 0;
  public energyKwh = 0;
  public floodLevel = 0;
  public batchComplete = false;
  public batchNeedsFlush = false;
  public starsEarned = 0;

  private portCollected: number[] = [];
  private portPureMass: number[] = [];
  private portInstantPurity: number[] = [];
  private portFlowRate: number[] = [];

  constructor(mission: MissionDef) {
    this.mission = mission;
    this.params = {
      reboilerHeat: mission.defaultHeat,
      trayCount: mission.defaultTrays,
      refluxRatio: mission.defaultReflux,
    };
    this.resetBatch(true);
  }

  public getMission(): MissionDef {
    return this.mission;
  }

  public loadMission(mission: MissionDef): void {
    this.mission = mission;
    this.params = {
      reboilerHeat: mission.defaultHeat,
      trayCount: mission.defaultTrays,
      refluxRatio: mission.defaultReflux,
    };
    this.resetBatch(true);
  }

  public setParams(partial: Partial<SimParams>): void {
    if (partial.reboilerHeat !== undefined) {
      this.params.reboilerHeat = clamp(Math.round(partial.reboilerHeat), 0, 100);
    }
    if (partial.trayCount !== undefined) {
      this.params.trayCount = clamp(Math.round(partial.trayCount), 4, 12);
    }
    if (partial.refluxRatio !== undefined) {
      this.params.refluxRatio = clamp(Math.round(partial.refluxRatio * 10) / 10, 0.5, 6.0);
    }
  }

  public resetBatch(resetEnergy = true): void {
    if (resetEnergy) {
      this.elapsedSeconds = 0;
      this.energyKwh = 0;
      this.floodLevel = 0;
    }
    this.batchComplete = false;
    this.batchNeedsFlush = false;
    this.starsEarned = 0;
    const count = this.mission.components.length;
    this.portCollected = new Array(count).fill(0);
    this.portPureMass = new Array(count).fill(0);
    this.portInstantPurity = new Array(count).fill(0);
    this.portFlowRate = new Array(count).fill(0);
  }

  public flushFlasks(): void {
    // Empties collected flasks while keeping column hot and energy cumulative
    this.resetBatch(false);
  }

  public getFloodThreshold(): number {
    return Math.round(86 - (this.params.trayCount - 4) * 1.15);
  }

  public step(dt: number): SimSnapshot {
    if (dt <= 0) return this.getSnapshot();
    const safeDt = Math.min(dt, 0.1);

    if (!this.batchComplete) {
      this.elapsedSeconds += safeDt;

      const floodThreshold = this.getFloodThreshold();
      const heat = this.params.reboilerHeat;
      const trays = this.params.trayCount;
      const reflux = this.params.refluxRatio;

      // Update flood hydraulics
      if (heat > floodThreshold) {
        const excess = (heat - floodThreshold) / (100 - floodThreshold + 1);
        this.floodLevel = clamp(this.floodLevel + (0.38 + excess * 0.65) * safeDt, 0, 1);
      } else {
        this.floodLevel = clamp(this.floodLevel - 0.68 * safeDt, 0, 1);
      }

      // Compute electrical power and cumulative energy
      const powerKw = this.computePowerKw();
      // Scale real-time seconds into lab batch kWh
      this.energyKwh += powerKw * safeDt * 0.45;

      // Separation quality calculation
      const trayRatio = clamp(trays / this.mission.recommendedTrays, 0.35, 1.22);
      const refluxRatioNorm = clamp(reflux / this.mission.recommendedReflux, 0.35, 1.25);

      // Diminishing returns curve past recommended settings
      const trayTerm = trayRatio <= 1 ? trayRatio : 1 + (trayRatio - 1) * 0.28;
      const refluxTerm = refluxRatioNorm <= 1 ? refluxRatioNorm : 1 + (refluxRatioNorm - 1) * 0.25;
      const sepScore = 0.52 * trayTerm + 0.48 * refluxTerm;

      // Thermal boil-up effectiveness
      const heatDrive = clamp((heat - 20) / 56, 0, 1.25);
      const underheatPenalty = heat < 40 ? (40 - heat) * 0.7 : 0;
      const floodPenalty = this.floodLevel * 42;

      const comps = this.mission.components;
      let allVolumesFilled = true;
      let allPuritiesMet = true;

      for (let i = 0; i < comps.length; i++) {
        const c = comps[i];
        const isMiddleCut = c.drawHeightRatio > 0.05 && c.drawHeightRatio < 0.95;
        const cutDifficulty = isMiddleCut ? 3.5 : 0;

        // Instantaneous purity (0..99.2%)
        const rawPurity =
          56 +
          sepScore * 38.5 -
          cutDifficulty -
          underheatPenalty -
          floodPenalty;
        const instPurity = clamp(rawPurity, 22, 99.2);
        this.portInstantPurity[i] = instPurity;

        // Product draw flow rate (L/s)
        // Higher reflux slows draw rate; flooding chokes clean draw
        const refluxThrottle = 1 / (1 + reflux * 0.27);
        const floodChoke = 1 - this.floodLevel * 0.55;
        const baseSpeed = comps.length === 2 ? 1.15 : comps.length === 3 ? 0.96 : 0.86;
        const flowRate =
          heat > 22 && this.portCollected[i] < c.targetVolumeL
            ? baseSpeed * heatDrive * refluxThrottle * floodChoke
            : 0;
        this.portFlowRate[i] = flowRate;

        if (flowRate > 0) {
          const added = Math.min(flowRate * safeDt, c.targetVolumeL - this.portCollected[i]);
          this.portCollected[i] += added;
          this.portPureMass[i] += added * (instPurity / 100);
        }

        const avgPurity =
          this.portCollected[i] > 0.01
            ? (this.portPureMass[i] / this.portCollected[i]) * 100
            : instPurity;

        if (this.portCollected[i] < c.targetVolumeL - 0.01) {
          allVolumesFilled = false;
        }
        if (avgPurity < c.targetPurity) {
          allPuritiesMet = false;
        }
      }

      if (allVolumesFilled && allPuritiesMet) {
        this.batchComplete = true;
        this.batchNeedsFlush = false;
        if (this.energyKwh <= this.mission.threeStarKwh) {
          this.starsEarned = 3;
        } else if (this.energyKwh <= this.mission.twoStarKwh) {
          this.starsEarned = 2;
        } else {
          this.starsEarned = 1;
        }
      } else if (allVolumesFilled && !allPuritiesMet) {
        this.batchNeedsFlush = true;
      } else {
        this.batchNeedsFlush = false;
      }
    }

    return this.getSnapshot();
  }

  private computePowerKw(): number {
    const heat = this.params.reboilerHeat;
    const trays = this.params.trayCount;
    const reflux = this.params.refluxRatio;
    return (
      0.28 +
      (heat / 100) * 2.15 * (1 + (trays - 4) * 0.025) * (1 + reflux * 0.055) +
      this.floodLevel * 0.9
    );
  }

  public getSnapshot(): SimSnapshot {
    const comps = this.mission.components;
    const minBp = comps[0].boilingPointC;
    const maxBp = comps[comps.length - 1].boilingPointC;
    const heatNorm = this.params.reboilerHeat / 100;

    // Temperature gradient along column
    const reboilerTempC = Math.round(lerp(24, maxBp + 32, clamp(heatNorm * 1.22, 0, 1.05)));
    const topTempC = Math.round(
      lerp(22, minBp + 14 - Math.min(8, this.params.refluxRatio * 1.4), clamp(heatNorm * 1.15, 0, 1))
    );

    const trays: TrayState[] = [];
    const n = this.params.trayCount;
    for (let i = 0; i < n; i++) {
      const frac = n > 1 ? i / (n - 1) : 0.5; // 0 = bottom, 1 = top
      const tempC = Math.round(lerp(reboilerTempC - 6, topTempC + 4, frac));
      // Pick closest component color by vertical position
      let bestComp = comps[0];
      let bestDist = Infinity;
      for (const c of comps) {
        const d = Math.abs(c.drawHeightRatio - frac);
        if (d < bestDist) {
          bestDist = d;
          bestComp = c;
        }
      }
      const baseLiquid = clamp(0.28 + heatNorm * 0.22 + this.params.refluxRatio * 0.04, 0.15, 0.72);
      trays.push({
        index: i,
        tempC,
        liquidLevel: baseLiquid + this.floodLevel * 0.85,
        dominantColorInt: bestComp.colorInt,
      });
    }

    const ports: PortOutput[] = comps.map((c, idx) => {
      const collected = this.portCollected[idx] ?? 0;
      const inst = this.portInstantPurity[idx] ?? 0;
      const avg = collected > 0.01 ? (this.portPureMass[idx] / collected) * 100 : inst;
      const targetMet = collected >= c.targetVolumeL - 0.01 && avg >= c.targetPurity;
      return {
        componentId: c.id,
        name: c.name,
        shortName: c.shortName,
        boilingPointC: c.boilingPointC,
        colorHex: c.colorHex,
        colorInt: c.colorInt,
        drawHeightRatio: c.drawHeightRatio,
        targetPurity: c.targetPurity,
        targetVolumeL: c.targetVolumeL,
        collectedLiters: Math.round(collected * 100) / 100,
        instantPurity: Math.round(inst * 10) / 10,
        avgPurity: Math.round(avg * 10) / 10,
        flowRateLps: this.portFlowRate[idx] ?? 0,
        targetMet,
      };
    });

    const floodThreshold = this.getFloodThreshold();
    const isFlooding = this.floodLevel > 0.15 || this.params.reboilerHeat > floodThreshold;

    return {
      missionId: this.mission.id,
      elapsedSeconds: this.elapsedSeconds,
      energyKwh: Math.round(this.energyKwh * 10) / 10,
      powerKw: Math.round(this.computePowerKw() * 100) / 100,
      reboilerTempC,
      topTempC,
      floodThreshold,
      floodLevel: this.floodLevel,
      isFlooding,
      isUnderheated: this.params.reboilerHeat < 25,
      vaporVelocity: clamp((this.params.reboilerHeat - 15) / 65, 0, 1.45),
      trays,
      ports,
      batchComplete: this.batchComplete,
      batchNeedsFlush: this.batchNeedsFlush,
      starsEarned: this.starsEarned,
    };
  }
}
