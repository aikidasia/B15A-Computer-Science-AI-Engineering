import EventEmitter from 'eventemitter3';
import { UPGRADES, WEATHER_WAVES } from '../data/content';
import { ControlInputs, ThermoState } from '../types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export class ThermoSim extends EventEmitter {
  public state: ThermoState;
  private waveElapsed = 0;
  private gpAccum = 0;
  private scoreAccum = 0;
  private seenConcepts = new Set<string>();
  private copHighTimer = 0;
  private frostAlertCooldown = 0;
  private overheatAlertCooldown = 0;

  constructor(highScore = 0) {
    super();
    this.state = this.createInitialState(highScore);
  }

  private createInitialState(highScore: number): ThermoState {
    const firstWave = WEATHER_WAVES[0];
    return {
      controls: {
        compressorPressure: 55,
        valveOpening: 58,
        evapFan: 62,
        condFan: 62,
      },
      outdoorTempC: firstWave.outdoorTempC,
      indoorTempC: 22.0,
      targetIndoorC: firstWave.targetIndoorC,
      evapTempC: 5.5,
      condTempC: 41.0,
      highPressureBar: 16.5,
      lowPressureBar: 4.8,
      flowRate: 1.0,
      coolingPowerKw: 4.2,
      electricalPowerKw: 1.15,
      cop: 3.65,
      frostSegments: [0, 0, 0, 0],
      frostLevel: 0,
      overheatLevel: 0,
      systemStress: 0,
      waveIndex: 0,
      waveNumber: 1,
      waveTimeLeft: firstWave.durationSec,
      waveName: firstWave.name,
      weatherKind: firstWave.kind,
      greenPoints: 0,
      score: 0,
      highScore,
      ownedUpgrades: [],
      isDefrosting: false,
      failureReason: '',
    };
  }

  public reset(preserveHighScore = true): void {
    const hs = preserveHighScore ? Math.max(this.state.highScore, Math.floor(this.state.score)) : 0;
    this.state = this.createInitialState(hs);
    this.waveElapsed = 0;
    this.gpAccum = 0;
    this.scoreAccum = 0;
    this.copHighTimer = 0;
    this.frostAlertCooldown = 0;
    this.overheatAlertCooldown = 0;
    this.emit('stateUpdated', this.state);
  }

  public hasUpgrade(id: string): boolean {
    return this.state.ownedUpgrades.includes(id);
  }

  public setControls(partial: Partial<ControlInputs>): void {
    const c = this.state.controls;
    if (typeof partial.compressorPressure === 'number') {
      c.compressorPressure = clamp(partial.compressorPressure, 15, 100);
    }
    if (typeof partial.valveOpening === 'number') {
      c.valveOpening = clamp(partial.valveOpening, 15, 100);
    }
    if (typeof partial.evapFan === 'number') {
      c.evapFan = clamp(partial.evapFan, 15, 100);
    }
    if (typeof partial.condFan === 'number') {
      c.condFan = clamp(partial.condFan, 15, 100);
    }
  }

  public buyUpgrade(id: string): boolean {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return false;
    if (this.hasUpgrade(id)) return false;
    if (this.state.greenPoints < def.cost) return false;

    this.state.greenPoints -= def.cost;
    this.state.ownedUpgrades.push(id);
    this.emit('upgradeBought', def);
    return true;
  }

  public applyDefrost(segmentIndex: number, dt: number): number {
    if (segmentIndex < 0 || segmentIndex > 3) return 0;
    const before = this.state.frostSegments[segmentIndex];
    if (before <= 0.001) return 0;
    const rate = this.hasUpgrade('turbo_defrost') ? 0.95 : 0.52;
    const melted = Math.min(before, rate * dt);
    this.state.frostSegments[segmentIndex] = Math.max(0, before - melted);
    this.state.isDefrosting = true;

    const avgAfter =
      (this.state.frostSegments[0] +
        this.state.frostSegments[1] +
        this.state.frostSegments[2] +
        this.state.frostSegments[3]) /
      4;
    if (before > 0.25 && avgAfter < 0.08) {
      this.emit('defrostComplete');
    }
    return melted;
  }

  public triggerFrostForDemo(): void {
    this.state.frostSegments = [0.65, 0.72, 0.58, 0.62];
    this.state.frostLevel = 64;
  }

  public markConceptSeen(id: string): void {
    this.seenConcepts.add(id);
  }

  private maybeTriggerConcept(id: string): void {
    if (!this.seenConcepts.has(id)) {
      this.seenConcepts.add(id);
      this.emit('conceptTrigger', id);
    }
  }

  public step(dt: number, isTutorialActive = false): void {
    const s = this.state;
    const clampedDt = clamp(dt, 0, 0.1);
    if (clampedDt <= 0) return;

    const waveDef = WEATHER_WAVES[s.waveIndex % WEATHER_WAVES.length];
    const cycleNum = Math.floor(s.waveIndex / WEATHER_WAVES.length);

    // Advance wave timer (paused during tutorial so student isn't rushed)
    if (!isTutorialActive) {
      this.waveElapsed += clampedDt;
      s.waveTimeLeft = Math.max(0, waveDef.durationSec - this.waveElapsed);
      if (s.waveTimeLeft <= 0) {
        s.waveIndex += 1;
        s.waveNumber = s.waveIndex + 1;
        this.waveElapsed = 0;
        const nextWave = WEATHER_WAVES[s.waveIndex % WEATHER_WAVES.length];
        s.waveName = nextWave.name;
        s.weatherKind = nextWave.kind;
        s.targetIndoorC = nextWave.targetIndoorC;
        s.waveTimeLeft = nextWave.durationSec;

        // Wave completion rewards
        s.greenPoints += 15;
        s.score += 250;
        s.highScore = Math.max(s.highScore, Math.floor(s.score));
        this.emit('waveChanged', nextWave, s.waveNumber);
        if (s.waveNumber === 2) {
          this.maybeTriggerConcept('weather_wave');
        }
      }
    }

    // Dynamic outdoor temperature with gentle wave swing
    const currentWave = WEATHER_WAVES[s.waveIndex % WEATHER_WAVES.length];
    const swing =
      Math.sin((this.waveElapsed / Math.max(10, currentWave.durationSec)) * Math.PI * 2) *
      currentWave.outdoorSwingC;
    const targetOut = currentWave.outdoorTempC + swing + cycleNum * 1.5;
    s.outdoorTempC += (targetOut - s.outdoorTempC) * clamp(clampedDt * 1.5, 0, 1);

    // Upgrade modifiers
    const fanBonus = this.hasUpgrade('var_fans') ? 1.25 : 1.0;
    const fanPowerMult = this.hasUpgrade('var_fans') ? 0.78 : 1.0;
    const coilBonus = this.hasUpgrade('finned_coils') ? 1.22 : 1.0;
    const eevBonus = this.hasUpgrade('smart_eev') ? 1.0 : 0.0;
    const frostSlow = this.hasUpgrade('anti_frost') ? 0.6 : 1.0;
    const invPowerMult = this.hasUpgrade('inverter_comp') ? 0.78 : 1.0;
    const invOverheatBonus = this.hasUpgrade('inverter_comp') ? 7.0 : 0.0;

    // Normalized controls 0.15 .. 1.0
    const comp = s.controls.compressorPressure / 100;
    const valve = s.controls.valveOpening / 100;
    const evapF = (s.controls.evapFan / 100) * fanBonus;
    const condF = (s.controls.condFan / 100) * fanBonus;

    // Pressures (bar)
    const targetHighBar = 9.0 + comp * 19.5 - (valve - 0.5) * 3.0;
    const targetLowBar = 1.6 + valve * 6.2 - comp * 1.6 + eevBonus * 0.45;
    s.highPressureBar += (clamp(targetHighBar, 7, 30) - s.highPressureBar) * clamp(clampedDt * 3, 0, 1);
    s.lowPressureBar += (clamp(targetLowBar, 1.0, 9.5) - s.lowPressureBar) * clamp(clampedDt * 3, 0, 1);

    // Refrigerant mass flow rate
    const pressureDiff = Math.max(1.5, s.highPressureBar - s.lowPressureBar);
    const targetFlow = clamp(0.25 + (comp * 0.85 + valve * 0.7) * Math.sqrt(pressureDiff / 12), 0.2, 2.2);
    s.flowRate += (targetFlow - s.flowRate) * clamp(clampedDt * 3.5, 0, 1);

    // Average frost
    const avgFrost =
      (s.frostSegments[0] + s.frostSegments[1] + s.frostSegments[2] + s.frostSegments[3]) / 4;
    s.frostLevel = clamp(avgFrost * 100, 0, 100);

    // Evaporator Coil Temperature (°C)
    // Lower valve opening or higher compressor suction drops evap temp; higher indoor fan & warmer room raise it
    const outdoorColdFactor = clamp((20 - s.outdoorTempC) * 0.22, -2.5, 6.5);
    const targetEvapTemp =
      -10.5 +
      valve * 19.0 -
      comp * 9.0 +
      evapF * 9.5 +
      (s.indoorTempC - 21) * 0.45 -
      outdoorColdFactor +
      eevBonus * 2.4;
    s.evapTempC += (clamp(targetEvapTemp, -18, 22) - s.evapTempC) * clamp(clampedDt * 2.2, 0, 1);

    // Condenser Coil Temperature (°C)
    // Outdoor temp + compressor heat minus condenser fan rejection
    const targetCondTemp =
      s.outdoorTempC + 10.0 + comp * 31.0 - condF * 19.5 - (coilBonus - 1) * 14.0;
    s.condTempC += (clamp(targetCondTemp, s.outdoorTempC + 2, 82) - s.condTempC) * clamp(clampedDt * 2.2, 0, 1);

    // Frost accumulation / natural thaw on the 4 evaporator segments
    if (s.evapTempC < 0.0) {
      const freezeRate = clamp((-s.evapTempC) * 0.015 * frostSlow, 0.005, 0.14);
      for (let i = 0; i < 4; i++) {
        // Slightly uneven frost across coil bends for realism
        const segFactor = 0.85 + (i % 2) * 0.3;
        s.frostSegments[i] = clamp(s.frostSegments[i] + freezeRate * segFactor * clampedDt, 0, 1);
      }
    } else if (s.evapTempC > 1.5) {
      const thawRate = clamp((s.evapTempC - 1.5) * 0.018 * evapF, 0.01, 0.16);
      for (let i = 0; i < 4; i++) {
        s.frostSegments[i] = clamp(s.frostSegments[i] - thawRate * clampedDt, 0, 1);
      }
    }

    // Recompute frost level after update
    const updatedFrost =
      (s.frostSegments[0] + s.frostSegments[1] + s.frostSegments[2] + s.frostSegments[3]) / 4;
    s.frostLevel = clamp(updatedFrost * 100, 0, 100);

    // Phase-change latent heat transfer effectiveness
    // Sweet spot: valve around 0.42..0.74 (wider with Smart EEV) and pressureDiff around 9..19 bar
    const valveCenter = 0.56;
    const valveSpread = eevBonus > 0 ? 0.36 : 0.27;
    const valveQuality = Math.exp(-Math.pow((valve - valveCenter) / valveSpread, 2));

    const frostPenalty = 1.0 - updatedFrost * 0.72;
    const heatRejectEff = clamp(1.0 - Math.max(0, s.condTempC - 50) * 0.022, 0.35, 1.05);

    const rawCoolingKw =
      (1.8 + s.flowRate * 2.4 * (0.45 + 0.65 * valveQuality)) *
      (0.6 + 0.45 * clamp(evapF, 0.2, 1.3)) *
      coilBonus *
      frostPenalty *
      heatRejectEff;
    s.coolingPowerKw = clamp(rawCoolingKw, 0.3, 9.5);

    // Electrical Power (kW)
    const compPower = (0.35 + Math.pow(comp, 1.45) * 1.18 + Math.max(0, s.condTempC - 48) * 0.018) * invPowerMult;
    const fanPower = (0.08 + (s.controls.evapFan / 100) * 0.14 + (s.controls.condFan / 100) * 0.14) * fanPowerMult;
    s.electricalPowerKw = clamp(compPower + fanPower, 0.35, 3.2);

    // Real-time COP (Coefficient of Performance)
    const targetCop = clamp(s.coolingPowerKw / s.electricalPowerKw, 0.5, 5.2);
    s.cop += (targetCop - s.cop) * clamp(clampedDt * 4, 0, 1);

    // Indoor temperature dynamics
    const buildingHeatLeak = (s.outdoorTempC - s.indoorTempC) * 0.045;
    // In warm weather, cooling removes heat; in cold weather (heat-pump mode), balanced loop stabilizes near target
    const desiredDelta = s.targetIndoorC - s.indoorTempC;
    const thermalControl =
      s.outdoorTempC >= s.targetIndoorC
        ? -(s.coolingPowerKw - 2.6) * 0.12
        : Math.sign(desiredDelta) * Math.min(Math.abs(desiredDelta) * 0.25, s.coolingPowerKw * 0.08);
    s.indoorTempC = clamp(s.indoorTempC + (buildingHeatLeak + thermalControl) * clampedDt, 12, 34);

    // Overheat level (0..100)
    const overheatThresh = 54 + invOverheatBonus;
    const targetOverheat = clamp(((s.condTempC - overheatThresh) / 18) * 100, 0, 100);
    s.overheatLevel += (targetOverheat - s.overheatLevel) * clamp(clampedDt * 2.5, 0, 1);

    // System Stress (0..100)
    let stressDelta = -3.8; // recovers smoothly when healthy
    if (s.overheatLevel > 35) {
      stressDelta = (s.overheatLevel - 30) * 0.16;
    }
    if (s.frostLevel > 55) {
      stressDelta = Math.max(stressDelta, (s.frostLevel - 50) * 0.14);
    }
    if (isTutorialActive) {
      stressDelta = Math.min(stressDelta, 0); // never fail during tutorial
    }
    s.systemStress = clamp(s.systemStress + stressDelta * clampedDt, 0, 100);

    // Alert & educational concept triggers
    this.frostAlertCooldown = Math.max(0, this.frostAlertCooldown - clampedDt);
    this.overheatAlertCooldown = Math.max(0, this.overheatAlertCooldown - clampedDt);

    if (s.frostLevel >= 22 && this.frostAlertCooldown <= 0) {
      this.frostAlertCooldown = 6;
      this.emit('frostWarning', s.frostLevel);
      if (!isTutorialActive) {
        this.maybeTriggerConcept('coil_frost');
      }
    }

    if (s.overheatLevel >= 35 && this.overheatAlertCooldown <= 0) {
      this.overheatAlertCooldown = 6;
      this.emit('overheatWarning', s.overheatLevel);
      if (!isTutorialActive) {
        this.maybeTriggerConcept('overheat');
      }
    }

    // Green Energy Points & Score rewards
    if (!isTutorialActive) {
      if (s.cop >= 2.9 && s.frostLevel < 35 && s.overheatLevel < 35) {
        this.copHighTimer += clampedDt;
        const rate = s.cop >= 3.6 ? 2.4 : 1.4;
        this.gpAccum += rate * clampedDt;
        this.scoreAccum += s.cop * 16 * clampedDt;

        if (this.gpAccum >= 1) {
          const gained = Math.floor(this.gpAccum);
          this.gpAccum -= gained;
          s.greenPoints += gained;
          if (s.greenPoints >= 25) {
            this.maybeTriggerConcept('upgrades');
          }
        }
        if (this.scoreAccum >= 1) {
          const pts = Math.floor(this.scoreAccum);
          this.scoreAccum -= pts;
          s.score += pts;
          if (s.score > s.highScore) {
            s.highScore = Math.floor(s.score);
          }
        }
        if (this.copHighTimer > 6) {
          this.maybeTriggerConcept('cop');
        }
      } else {
        this.scoreAccum += Math.max(0, s.cop * 3 * clampedDt);
        if (this.scoreAccum >= 1) {
          const pts = Math.floor(this.scoreAccum);
          this.scoreAccum -= pts;
          s.score += pts;
        }
      }
    }

    // Failure check
    if (s.systemStress >= 100 && !isTutorialActive) {
      s.failureReason =
        s.overheatLevel >= s.frostLevel
          ? 'High-pressure overheat tripped the compressor safety switch! Next time, boost the Outdoor Condenser Fan or ease Compressor Pressure.'
          : 'Severe evaporator coil freezing blocked refrigerant flow! Next time, sweep the Defrost Heater over the ice and raise the Expansion Valve or Indoor Fan.';
      this.emit('gameOver', s.failureReason);
    }

    s.isDefrosting = false;
  }
}
