import {
  IsolatorSlot,
  IsolatorStiffness,
  LevelConfig,
  RebarSlot,
  TestResult,
  TmdState,
} from './types';

export interface SimCallbacks {
  onConcreteCrack?: (slot: RebarSlot) => void;
  onDriftWarning?: (story: number, driftPct: number) => void;
  onTestFinished?: (result: TestResult) => void;
}

export class StructuralSimulation {
  level: LevelConfig;
  rebarSlots: RebarSlot[] = [];
  isolatorSlots: IsolatorSlot[] = [];
  tmd: TmdState = {
    installed: false,
    tunedFreqHz: 1.8,
    displacement: 0,
    velocity: 0,
  };
  isolatorStiffness: IsolatorStiffness = 'balanced';

  // State arrays (story 0..stories-1)
  storyDisp: number[] = [];
  storyVel: number[] = [];
  storyDriftPct: number[] = [];
  storyPeakDriftPct: number[] = [];

  // Base isolation shear displacement (relative to shake table)
  baseDisp = 0;
  baseVel = 0;

  // Shake table ground state
  groundDisp = 0;
  groundAccel = 0;
  seismicWavePhase = 0;
  isResonantPulseActive = false;
  seismoHistory: number[] = [];

  // Run status
  running = false;
  elapsedSec = 0;
  peakDriftPct = 0;
  integrityPct = 100;
  private warningCooldown = 0;
  private previewTime = 0;
  private callbacks: SimCallbacks;

  constructor(level: LevelConfig, callbacks: SimCallbacks = {}) {
    this.level = level;
    this.callbacks = callbacks;
    this.loadLevel(level);
  }

  loadLevel(level: LevelConfig): void {
    this.level = level;
    this.running = false;
    this.elapsedSec = 0;
    this.peakDriftPct = 0;
    this.integrityPct = 100;
    this.warningCooldown = 0;
    this.groundDisp = 0;
    this.groundAccel = 0;
    this.baseDisp = 0;
    this.baseVel = 0;
    this.isResonantPulseActive = false;
    this.seismoHistory = new Array(70).fill(0);

    this.storyDisp = new Array(level.stories).fill(0);
    this.storyVel = new Array(level.stories).fill(0);
    this.storyDriftPct = new Array(level.stories).fill(0);
    this.storyPeakDriftPct = new Array(level.stories).fill(0);

    this.rebarSlots = [];
    for (let s = 0; s < level.stories; s++) {
      this.rebarSlots.push(
        {
          id: `s${s}_col_left`,
          story: s,
          kind: 'col_left',
          hasRebar: false,
          tensionStress: 0,
          compressionStress: 0,
          cracked: false,
        },
        {
          id: `s${s}_beam_center`,
          story: s,
          kind: 'beam_center',
          hasRebar: false,
          tensionStress: 0,
          compressionStress: 0,
          cracked: false,
        },
        {
          id: `s${s}_col_right`,
          story: s,
          kind: 'col_right',
          hasRebar: false,
          tensionStress: 0,
          compressionStress: 0,
          cracked: false,
        }
      );
    }

    this.isolatorSlots = [
      { id: 'iso_0', index: 0, installed: false },
      { id: 'iso_1', index: 1, installed: false },
      { id: 'iso_2', index: 2, installed: false },
    ];

    this.tmd = {
      installed: false,
      tunedFreqHz: Math.round((level.buildingNaturalFreqHz + 0.4) * 10) / 10,
      displacement: 0,
      velocity: 0,
    };
    this.isolatorStiffness = 'balanced';
    this.updatePreviewStress(0);
  }

  get isolatorCount(): number {
    return this.isolatorSlots.filter((s) => s.installed).length;
  }

  get rebarCount(): number {
    return this.rebarSlots.filter((s) => s.hasRebar).length;
  }

  get effectiveNaturalFreqHz(): number {
    // Base isolators lengthen period (lower natural frequency slightly), rebar stiffens slightly
    const isoFactor = this.isolatorCount === 3
      ? this.isolatorStiffness === 'soft'
        ? 0.86
        : this.isolatorStiffness === 'balanced'
        ? 0.92
        : 0.96
      : 1.0;
    const rebarRatio = this.rebarCount / Math.max(1, this.rebarSlots.length);
    const f = this.level.buildingNaturalFreqHz * isoFactor * (0.97 + rebarRatio * 0.06);
    return Math.round(f * 10) / 10;
  }

  startTest(): void {
    this.running = true;
    this.elapsedSec = 0;
    this.peakDriftPct = 0;
    this.integrityPct = 100;
    this.warningCooldown = 0;
    this.groundDisp = 0;
    this.groundAccel = 0;
    this.baseDisp = 0;
    this.baseVel = 0;
    this.tmd.displacement = 0;
    this.tmd.velocity = 0;
    this.isResonantPulseActive = false;
    this.seismoHistory = new Array(70).fill(0);

    for (let i = 0; i < this.level.stories; i++) {
      this.storyDisp[i] = 0;
      this.storyVel[i] = 0;
      this.storyDriftPct[i] = 0;
      this.storyPeakDriftPct[i] = 0;
    }
    for (const slot of this.rebarSlots) {
      slot.cracked = false;
      slot.tensionStress = 0;
      slot.compressionStress = 0;
    }
  }

  stopTest(): void {
    this.running = false;
    this.groundDisp = 0;
    this.groundAccel = 0;
    this.baseDisp = 0;
    this.baseVel = 0;
    this.tmd.displacement = 0;
    this.tmd.velocity = 0;
    this.isResonantPulseActive = false;
    for (let i = 0; i < this.level.stories; i++) {
      this.storyDisp[i] = 0;
      this.storyVel[i] = 0;
      this.storyDriftPct[i] = 0;
    }
    for (const slot of this.rebarSlots) {
      slot.cracked = false;
    }
    this.updatePreviewStress(0);
  }

  updatePreviewStress(dt: number): void {
    this.previewTime += dt;
    this.seismicWavePhase += dt * 1.4;
    const pulse = 0.55 + 0.45 * Math.sin(this.previewTime * 2.4);
    const n = this.level.stories;
    for (const slot of this.rebarSlots) {
      const heightFactor = (n - slot.story) / n; // bottom stories carry higher shear/tension
      const baseTension = (0.35 + heightFactor * 0.62) * pulse;
      const baseComp = (0.32 + heightFactor * 0.5) * (1.1 - pulse * 0.3);
      if (slot.kind === 'beam_center') {
        slot.tensionStress = slot.hasRebar ? baseTension * 0.32 : baseTension * 0.85;
        slot.compressionStress = baseComp * 0.7;
      } else {
        slot.tensionStress = slot.hasRebar ? baseTension * 0.3 : baseTension;
        slot.compressionStress = baseComp;
      }
    }
  }

  step(dtSec: number, budgetLeft: number): void {
    if (!this.running) {
      this.updatePreviewStress(dtSec);
      return;
    }

    // Sub-step physics at <= 1/120s for rock-solid numerical stability
    const subSteps = Math.max(1, Math.ceil(dtSec / (1 / 120)));
    const h = dtSec / subSteps;

    for (let step = 0; step < subSteps; step++) {
      this.integrateStep(h);
    }

    // Push seismograph sample
    this.seismoHistory.push(this.groundAccel);
    if (this.seismoHistory.length > 70) {
      this.seismoHistory.shift();
    }

    if (this.warningCooldown > 0) {
      this.warningCooldown -= dtSec;
    }

    if (this.elapsedSec >= this.level.quakeDurationSec) {
      this.running = false;
      const result = this.evaluateResult(budgetLeft);
      this.callbacks.onTestFinished?.(result);
    }
  }

  private integrateStep(dt: number): void {
    this.elapsedSec += dt;
    const t = this.elapsedSec;
    const dur = this.level.quakeDurationSec;
    const lvl = this.level;

    // Smooth envelope: ramp up, sustain, taper down
    const envUp = Math.min(1, t / 1.1);
    const envDown = Math.min(1, Math.max(0, (dur - t) / 1.4));
    const envelope = envUp * envDown;

    // Resonant tremor pulse centered around resonantPulseTimeSec
    const pulseDelta = t - lvl.resonantPulseTimeSec;
    const pulseEnv = Math.exp(-(pulseDelta * pulseDelta) / 2.6);
    this.isResonantPulseActive = pulseEnv > 0.38;

    const wMain = 2 * Math.PI * lvl.dominantFreqHz;
    const wRes = 2 * Math.PI * lvl.resonantPulseFreqHz;
    const wHigh = 2 * Math.PI * (lvl.dominantFreqHz * 1.95);

    const wave =
      Math.sin(wMain * t) * 0.56 +
      Math.sin(wRes * t + 0.4) * (0.45 + 0.72 * pulseEnv) +
      Math.sin(wHigh * t + 1.1) * 0.24;

    this.groundAccel = wave * lvl.peakGroundAccel * envelope;
    this.groundDisp = this.groundAccel * 38; // visual shake-table displacement in px
    this.seismicWavePhase += dt * (4.2 + pulseEnv * 3.8);

    // Base Isolator Decoupling Factor
    const isoInstalled = this.isolatorCount;
    const isoCoverage = isoInstalled / 3;
    let isoReduction = 1.0;
    let isoStiffK = 260;
    let isoDampC = 18;
    if (isoCoverage > 0) {
      const stiffnessMod =
        this.isolatorStiffness === 'soft'
          ? 0.48
          : this.isolatorStiffness === 'balanced'
          ? 0.54
          : 0.72;
      isoReduction = 1 - isoCoverage * (1 - stiffnessMod);
      isoStiffK =
        this.isolatorStiffness === 'soft'
          ? 34
          : this.isolatorStiffness === 'balanced'
          ? 52
          : 90;
      isoDampC =
        this.isolatorStiffness === 'soft'
          ? 11
          : this.isolatorStiffness === 'balanced'
          ? 14
          : 17;
    }

    // Update visual base isolator shear displacement
    const baseForce =
      -this.groundAccel * 260 * isoCoverage - isoStiffK * this.baseDisp - isoDampC * this.baseVel;
    this.baseVel += baseForce * dt;
    this.baseDisp += this.baseVel * dt;
    this.baseDisp = Math.max(-36, Math.min(36, this.baseDisp));

    const effectiveGroundAccel = this.groundAccel * isoReduction;

    // Multi-story coupled shear building
    const n = lvl.stories;
    const baseOmega = 2 * Math.PI * lvl.buildingNaturalFreqHz;
    const storyStiffnessBase = baseOmega * baseOmega * (0.65 + n * 0.14);

    // Compute TMD counter-force on top story if installed
    let tmdReactionOnRoof = 0;
    let tmdGlobalDampingBoost = 1.0;
    if (this.tmd.installed) {
      const topIdx = n - 1;
      const targetFreq = this.effectiveNaturalFreqHz;
      const freqError = Math.abs(this.tmd.tunedFreqHz - targetFreq);
      // Tuning effectiveness peaks sharply when matched within 0.25 Hz
      const tuneQuality = Math.max(0.15, Math.exp(-(freqError * freqError) / 0.14));
      tmdGlobalDampingBoost = 1.0 + 0.95 * tuneQuality;

      const wTmd = 2 * Math.PI * this.tmd.tunedFreqHz;
      const kTmd = wTmd * wTmd;
      const cTmd = 2 * 0.14 * wTmd;

      const relDisp = this.tmd.displacement;
      const relVel = this.tmd.velocity;
      const roofDrive = -this.storyVel[topIdx] * 3.2 - effectiveGroundAccel * 90;
      const tmdAcc = roofDrive - kTmd * relDisp - cTmd * relVel;
      this.tmd.velocity += tmdAcc * dt;
      this.tmd.displacement += this.tmd.velocity * dt;
      this.tmd.displacement = Math.max(-52, Math.min(52, this.tmd.displacement));

      tmdReactionOnRoof =
        (kTmd * this.tmd.displacement + cTmd * this.tmd.velocity) * 0.32 * tuneQuality -
        this.storyVel[topIdx] * (12.0 * tuneQuality);
    }

    const newAcc = new Array<number>(n).fill(0);

    for (let i = 0; i < n; i++) {
      const slots = this.rebarSlots.filter((s) => s.story === i);
      const rebarHere = slots.filter((s) => s.hasRebar).length;
      const crackedHere = slots.filter((s) => s.cracked).length;

      // Stiffness & damping per story
      const stiffMult = (1.0 + rebarHere * 0.16) * Math.max(0.36, 1.0 - crackedHere * 0.26);
      const kBelow = storyStiffnessBase * stiffMult * (1 + (n - i) * 0.14);
      const cBelow = 2 * (0.055 + rebarHere * 0.018) * tmdGlobalDampingBoost * Math.sqrt(kBelow);

      const uBelow = i === 0 ? 0 : this.storyDisp[i - 1];
      const vBelow = i === 0 ? 0 : this.storyVel[i - 1];

      let force = -kBelow * (this.storyDisp[i] - uBelow) - cBelow * (this.storyVel[i] - vBelow);

      if (i < n - 1) {
        const slotsAbove = this.rebarSlots.filter((s) => s.story === i + 1);
        const rebarAbove = slotsAbove.filter((s) => s.hasRebar).length;
        const crackedAbove = slotsAbove.filter((s) => s.cracked).length;
        const stiffAbove = (1.0 + rebarAbove * 0.16) * Math.max(0.36, 1.0 - crackedAbove * 0.26);
        const kAbove = storyStiffnessBase * stiffAbove * (1 + (n - (i + 1)) * 0.14);
        const cAbove = 2 * (0.055 + rebarAbove * 0.018) * tmdGlobalDampingBoost * Math.sqrt(kAbove);

        force +=
          kAbove * (this.storyDisp[i + 1] - this.storyDisp[i]) +
          cAbove * (this.storyVel[i + 1] - this.storyVel[i]);
      }

      // Ground inertial forcing (-m * ag), amplified during resonant pulse when TMD is absent
      const resAmp = this.isResonantPulseActive && !this.tmd.installed && lvl.id >= 3 ? 1.42 : 1.0;
      const heightBoost = 1 + (i / Math.max(1, n)) * 0.18;
      force += -effectiveGroundAccel * 3800 * heightBoost * resAmp;

      if (i === n - 1 && this.tmd.installed) {
        force += tmdReactionOnRoof;
      }

      newAcc[i] = force;
    }

    for (let i = 0; i < n; i++) {
      this.storyVel[i] += newAcc[i] * dt;
      this.storyDisp[i] += this.storyVel[i] * dt;
      this.storyDisp[i] = Math.max(-76, Math.min(76, this.storyDisp[i]));
    }

    // Compute inter-story drift % and live tension/compression stress per slot
    const storyHeightPx = 92;
    let crackedCount = 0;

    for (let i = 0; i < n; i++) {
      const prevDisp = i === 0 ? 0 : this.storyDisp[i - 1];
      const relShear = this.storyDisp[i] - prevDisp;
      // Scale to realistic engineering drift % (0% - 4.0%)
      const driftPct = Math.abs(relShear / storyHeightPx) * 10.5;
      this.storyDriftPct[i] = driftPct;
      if (driftPct > this.storyPeakDriftPct[i]) {
        this.storyPeakDriftPct[i] = driftPct;
      }
      if (driftPct > this.peakDriftPct) {
        this.peakDriftPct = driftPct;
      }

      if (driftPct > lvl.codeDriftLimitPct && this.warningCooldown <= 0) {
        this.warningCooldown = 1.1;
        this.callbacks.onDriftWarning?.(i, driftPct);
      }

      // Distribute tension & compression based on sway direction
      const slots = this.rebarSlots.filter((s) => s.story === i);
      const shearNorm = driftPct / lvl.codeDriftLimitPct; // 1.0 at code limit

      for (const slot of slots) {
        const bendingFactor = slot.kind === 'beam_center' ? 0.85 : 1.08;
        let tension = 0;
        let comp = 0;
        if (slot.kind === 'col_left') {
          tension = relShear >= 0 ? shearNorm * bendingFactor : shearNorm * 0.45;
          comp = relShear < 0 ? shearNorm * bendingFactor : shearNorm * 0.55;
        } else if (slot.kind === 'col_right') {
          tension = relShear <= 0 ? shearNorm * bendingFactor : shearNorm * 0.45;
          comp = relShear > 0 ? shearNorm * bendingFactor : shearNorm * 0.55;
        } else {
          tension = shearNorm * bendingFactor;
          comp = shearNorm * 0.65;
        }

        const capacity = slot.hasRebar ? 2.6 : 0.68;
        slot.tensionStress = tension / (slot.hasRebar ? 1.85 : 1.0);
        slot.compressionStress = comp;

        if (!slot.cracked && tension > capacity) {
          slot.cracked = true;
          this.callbacks.onConcreteCrack?.(slot);
        }
        if (slot.cracked) crackedCount++;
      }
    }

    this.integrityPct = Math.max(
      10,
      Math.round(100 - (crackedCount / Math.max(1, this.rebarSlots.length)) * 85)
    );
  }

  evaluateResult(budgetLeft: number): TestResult {
    const crackedCount = this.rebarSlots.filter((s) => s.cracked).length;
    const withinCode = this.peakDriftPct <= this.level.codeDriftLimitPct;
    const structurallySound = crackedCount === 0 && this.integrityPct >= 80;
    const passed = withinCode && structurallySound;

    let stars = 0;
    if (passed) {
      stars = 1;
      if (this.peakDriftPct <= this.level.codeDriftLimitPct * 0.82) stars = 2;
      if (this.peakDriftPct <= this.level.codeDriftLimitPct * 0.70 || budgetLeft >= 60) {
        stars = Math.min(3, stars + 1);
      }
    }

    let reason = '';
    let lesson = '';
    if (passed) {
      reason = `All ${this.level.stories} school stories stayed safely inside the ${this.level.codeDriftLimitPct.toFixed(1)}% building code drift limit with zero concrete fractures!`;
      if (this.level.id === 1) {
        lesson =
          'Real-World Win: Steel rebar grids carried the pulling tension forces so the concrete columns flexed safely without snapping!';
      } else if (this.level.id === 2) {
        lesson =
          'Real-World Win: Your Rubber-Lead Base Isolators decoupled the school from the shaking bedrock, slashing sideways force on every classroom!';
      } else if (this.level.id === 3) {
        lesson =
          'Real-World Win: Matching your Roof Tuned Mass Damper to the tower’s natural frequency cancelled the dangerous resonant pulse!';
      } else {
        lesson =
          'Master Seismic Engineer! Combining Rebar, Base Isolation, and a Tuned Mass Damper kept a 5-story school safe through a Magnitude 8.0 Megathrust!';
      }
    } else if (crackedCount > 0) {
      reason = `${crackedCount} unreinforced concrete section${crackedCount > 1 ? 's' : ''} snapped under tension! Peak drift reached ${this.peakDriftPct.toFixed(2)}% (limit ${this.level.codeDriftLimitPct.toFixed(1)}%).`;
      lesson =
        'Engineering Tip: Embed Steel Rebar Grids in the glowing orange tension zones (especially on the lower stories) so concrete cannot snap when bent.';
    } else {
      reason = `Building swayed past the safety code! Peak drift reached ${this.peakDriftPct.toFixed(2)}% vs. the ${this.level.codeDriftLimitPct.toFixed(1)}% code limit.`;
      if (this.level.id >= 2 && this.isolatorCount < 3) {
        lesson =
          'Engineering Tip: Install Rubber-Lead Base Isolators on all 3 foundation pads to absorb ground shock before it enters the classrooms!';
      } else if (this.level.id >= 3 && !this.tmd.installed) {
        lesson =
          'Engineering Tip: Add a Roof Tuned Mass Damper (TMD) and tune its Hz slider to match the Building Natural Frequency!';
      } else if (this.level.id >= 3 && Math.abs(this.tmd.tunedFreqHz - this.effectiveNaturalFreqHz) > 0.3) {
        lesson = `Engineering Tip: Your Roof Damper is tuned to ${this.tmd.tunedFreqHz.toFixed(1)} Hz, but the building sways at ${this.effectiveNaturalFreqHz.toFixed(1)} Hz. Match them closely to cancel resonance!`;
      } else {
        lesson =
          'Engineering Tip: Try Soft or Balanced Base Isolators and reinforce the lower columns with Steel Rebar Grids to cut inter-story drift.';
      }
    }

    return {
      passed,
      stars,
      peakDriftPct: Math.round(this.peakDriftPct * 100) / 100,
      codeLimitPct: this.level.codeDriftLimitPct,
      integrityPct: this.integrityPct,
      budgetLeft,
      crackedCount,
      reason,
      lesson,
    };
  }
}
