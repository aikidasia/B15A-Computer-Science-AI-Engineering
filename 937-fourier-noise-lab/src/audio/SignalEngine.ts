import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import type { FilterState, MissionConfig, SignalMetrics } from '../types';

/**
 * Evaluates the frequency-domain magnitude response (0..1) of a Biquad Notch filter
 * at frequency f (Hz) given center frequency f0 and quality factor Q.
 */
export function notchMagnitudeAt(f: number, f0: number, Q: number): number {
  if (f <= 0 || f0 <= 0) return 1;
  const ratio = f / f0;
  const num = Math.abs(ratio - 1 / ratio);
  const den = Math.sqrt(num * num + 1 / (Q * Q));
  return den > 0 ? num / den : 1;
}

/**
 * Evaluates a 2nd-order Butterworth Low-Pass magnitude response (0..1) at frequency f.
 */
export function lowPassMagnitudeAt(f: number, fc: number): number {
  if (fc <= 0) return 0;
  const r = f / fc;
  return 1 / Math.sqrt(1 + Math.pow(r, 4));
}

/**
 * Evaluates a 2nd-order Butterworth High-Pass magnitude response (0..1) at frequency f.
 */
export function highPassMagnitudeAt(f: number, fc: number): number {
  if (f <= 0) return 0;
  const r = fc / f;
  return 1 / Math.sqrt(1 + Math.pow(r, 4));
}

/**
 * Computes combined filter magnitude response at frequency f (Hz) for the player's current settings.
 */
export function combinedFilterGainAt(f: number, filters: FilterState): number {
  let g = 1.0;
  if (filters.notchEnabled) {
    g *= notchMagnitudeAt(f, filters.notchFreq, filters.notchQ);
  }
  if (filters.lowPassEnabled) {
    g *= lowPassMagnitudeAt(f, filters.lowPassFreq);
  }
  if (filters.highPassEnabled) {
    g *= highPassMagnitudeAt(f, filters.highPassFreq);
  }
  return g;
}

/**
 * Residual factor (0..1.8) of the cabin roar after Active Noise Cancellation (ANC) phase superposition.
 * At ancPhaseDeg = 180 and ancGain = 1.0, residual = 0 (exact destructive interference!).
 */
export function ancResidualFactor(filters: FilterState): number {
  if (!filters.ancEnabled) return 1.0;
  const rad = (filters.ancPhaseDeg * Math.PI) / 180;
  // Vector sum of (1, 0) + (ancGain * cos(rad), ancGain * sin(rad))
  const re = 1 + filters.ancGain * Math.cos(rad);
  const im = filters.ancGain * Math.sin(rad);
  return Math.sqrt(re * re + im * im);
}

/**
 * Computes analytical signal metrics (clarity, integrity, noise reduction dB, over-cut warning)
 * for the current mission and filter settings. Deterministic and fast at 60Hz.
 */
export function evaluateSignalMetrics(
  mission: MissionConfig,
  filters: FilterState,
  prevHoldProgress: number,
  dt: number
): SignalMetrics {
  const inf = mission.interference;
  const humFreq = inf.humFreq ?? 60;

  // 1. Residual interference components
  const humGain = combinedFilterGainAt(humFreq, filters);
  const humLevel = inf.hum60Hz * humGain;

  // High-frequency hiss evaluated across 3200Hz - 7500Hz
  const hissSampleFreqs = [3200, 4200, 5400, 6800];
  let hissGainAvg = 0;
  for (const f of hissSampleFreqs) {
    hissGainAvg += combinedFilterGainAt(f, filters);
  }
  hissGainAvg /= hissSampleFreqs.length;
  const hissLevel = inf.highFreqHiss * hissGainAvg;

  // Cabin roar evaluated around 68Hz & 105Hz, affected by ANC + HPF/Notch
  const roarAnc = ancResidualFactor(filters);
  const roarFilter =
    0.6 * combinedFilterGainAt(68, filters) + 0.4 * combinedFilterGainAt(108, filters);
  const roarLevel = Math.min(1.4, inf.cabinRoar * roarAnc * roarFilter);

  const initialNoisePower =
    inf.hum60Hz * inf.hum60Hz +
    inf.highFreqHiss * inf.highFreqHiss +
    inf.cabinRoar * inf.cabinRoar;
  const remainingNoisePower =
    humLevel * humLevel + hissLevel * hissLevel + roarLevel * roarLevel;

  const noiseRatio =
    initialNoisePower > 0.0001
      ? Math.min(1.5, Math.sqrt(remainingNoisePower / initialNoisePower))
      : 0;
  const noiseRemaining = Math.round(Math.min(100, noiseRatio * 100));

  const noiseReductionDb =
    initialNoisePower > 0.0001
      ? Math.max(0, Math.min(36, -10 * Math.log10(Math.max(0.00025, remainingNoisePower / initialNoisePower))))
      : 0;

  // 2. Signal Integrity: sample 8 frequencies across the mission's useful acoustic signal band
  const [fLo, fHi] = mission.signalBandHz;
  let integritySum = 0;
  const samples = 8;
  for (let i = 0; i < samples; i++) {
    const t = i / (samples - 1);
    const freq = fLo * Math.pow(fHi / fLo, t);
    integritySum += combinedFilterGainAt(freq, filters);
  }
  let integrityFrac = integritySum / samples;

  // Penalize wide Notch Q if it's overly broad (< 2.2) while enabled
  if (filters.notchEnabled && filters.notchQ < 2.2) {
    integrityFrac *= 0.85 + 0.15 * (filters.notchQ / 2.2);
  }

  // If ANC is enabled on a mission with NO cabin roar, it injects unwanted anti-noise rumble!
  let ancSelfNoisePenalty = 0;
  if (filters.ancEnabled && inf.cabinRoar < 0.05) {
    ancSelfNoisePenalty = 0.25 * filters.ancGain;
  }

  const signalIntegrity = Math.round(Math.max(0, Math.min(100, integrityFrac * 100)));
  const overCutWarning = signalIntegrity < 68;

  // 3. Overall Clarity score (0..100)
  const cleanFactor = Math.max(0, 1 - noiseRatio - ancSelfNoisePenalty);
  const clarityRaw = 100 * (0.65 * cleanFactor + 0.35 * integrityFrac);
  // If signal is badly over-cut, cap clarity so player cannot brute-force by muting everything
  const clarity = Math.round(
    Math.max(0, Math.min(100, overCutWarning ? Math.min(clarityRaw, signalIntegrity * 0.9) : clarityRaw))
  );

  const meetsCriteria =
    clarity >= mission.passCriteria.minClarity &&
    signalIntegrity >= mission.passCriteria.minIntegrity &&
    noiseRemaining <= mission.passCriteria.maxNoiseRemaining &&
    !overCutWarning;

  let holdProgress = prevHoldProgress;
  if (meetsCriteria) {
    holdProgress = Math.min(1, holdProgress + dt / 1.4);
  } else {
    holdProgress = Math.max(0, holdProgress - dt * 1.5);
  }

  return {
    clarity,
    signalIntegrity,
    noiseReductionDb: Math.round(noiseReductionDb * 10) / 10,
    noiseRemaining,
    humLevel,
    hissLevel,
    roarLevel,
    overCutWarning,
    missionPassed: holdProgress >= 1,
    holdProgress,
  };
}

/**
 * Manages real-time Web Audio DSP synthesis, ambient background music, UI SFX,
 * and deterministic time/frequency buffers for the dual oscilloscopes.
 */
export class SignalEngine {
  public audio: AudioManager;
  private isUnlocked = false;
  private dspRunning = false;
  private monitorGain: GainNode | null = null;
  private bgmStarted = false;

  // Real-time DSP nodes
  private cleanOsc1: OscillatorNode | null = null;
  private cleanOsc2: OscillatorNode | null = null;
  private cleanGain: GainNode | null = null;

  private humOsc: OscillatorNode | null = null;
  private humHarmonicOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;

  private hissSource: AudioBufferSourceNode | null = null;
  private hissHPF: BiquadFilterNode | null = null;
  private hissGain: GainNode | null = null;

  private roarOsc1: OscillatorNode | null = null;
  private roarOsc2: OscillatorNode | null = null;
  private roarGain: GainNode | null = null;

  private ancOsc1: OscillatorNode | null = null;
  private ancOsc2: OscillatorNode | null = null;
  private ancGainNode: GainNode | null = null;
  private ancDelayNode: DelayNode | null = null;

  // Player filters
  private notchNode: BiquadFilterNode | null = null;
  private lowPassNode: BiquadFilterNode | null = null;
  private highPassNode: BiquadFilterNode | null = null;

  // Over-cut warning crackle/distortion node
  private crackleSource: AudioBufferSourceNode | null = null;
  private crackleGain: GainNode | null = null;

  // Melody scheduler clock
  private simTime = 0;
  private lastNoteStep = -1;
  private currentMission: MissionConfig | null = null;
  private currentFilters: FilterState | null = null;
  private currentMetrics: SignalMetrics | null = null;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.16,
      sfxVolume: 0.5,
      muteStorageKey: 'fourier_noise_lab_muted',
    });
    void this.audio.load({
      bgm: 'assets/audio/lab_ambience.mp3',
    });
  }

  public unlockAndStart(): void {
    if (this.isUnlocked) {
      if (this.audio.context && this.audio.context.state === 'suspended') {
        void this.audio.context.resume();
      }
      return;
    }
    this.audio.unlock();
    this.isUnlocked = true;

    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.14, fadeMs: 1200 });
    }

    if (this.audio.context && this.audio.sfxGain && !this.dspRunning) {
      this.initDspGraph(this.audio.context, this.audio.sfxGain);
    }
  }

  private initDspGraph(ctx: AudioContext, destination: AudioNode): void {
    this.dspRunning = true;

    // Master monitor gain (toggled by signalMonitorOn)
    this.monitorGain = ctx.createGain();
    this.monitorGain.gain.value = 0.24;
    this.monitorGain.connect(destination);

    // Filter chain: [signalSum] -> notch -> lowPass -> highPass -> monitorGain
    this.notchNode = ctx.createBiquadFilter();
    this.notchNode.type = 'allpass';
    this.notchNode.frequency.value = 60;
    this.notchNode.Q.value = 6;

    this.lowPassNode = ctx.createBiquadFilter();
    this.lowPassNode.type = 'allpass';
    this.lowPassNode.frequency.value = 8500;
    this.lowPassNode.Q.value = 0.707;

    this.highPassNode = ctx.createBiquadFilter();
    this.highPassNode.type = 'allpass';
    this.highPassNode.frequency.value = 25;
    this.highPassNode.Q.value = 0.707;

    this.notchNode.connect(this.lowPassNode);
    this.lowPassNode.connect(this.highPassNode);
    this.highPassNode.connect(this.monitorGain);

    // 1. Clean acoustic signal oscillators (warm dual-osc synth)
    this.cleanGain = ctx.createGain();
    this.cleanGain.gain.value = 0.14;
    this.cleanOsc1 = ctx.createOscillator();
    this.cleanOsc1.type = 'triangle';
    this.cleanOsc1.frequency.value = 261.63;
    this.cleanOsc2 = ctx.createOscillator();
    this.cleanOsc2.type = 'sine';
    this.cleanOsc2.frequency.value = 523.25;
    const osc2SubGain = ctx.createGain();
    osc2SubGain.gain.value = 0.35;
    this.cleanOsc1.connect(this.cleanGain);
    this.cleanOsc2.connect(osc2SubGain);
    osc2SubGain.connect(this.cleanGain);
    this.cleanGain.connect(this.notchNode);
    this.cleanOsc1.start();
    this.cleanOsc2.start();

    // 2. 60Hz Power Grid Hum
    this.humGain = ctx.createGain();
    this.humGain.gain.value = 0;
    this.humOsc = ctx.createOscillator();
    this.humOsc.type = 'sine';
    this.humOsc.frequency.value = 60;
    this.humHarmonicOsc = ctx.createOscillator();
    this.humHarmonicOsc.type = 'sine';
    this.humHarmonicOsc.frequency.value = 120;
    const humHarmGain = ctx.createGain();
    humHarmGain.gain.value = 0.18;
    this.humOsc.connect(this.humGain);
    this.humHarmonicOsc.connect(humHarmGain);
    humHarmGain.connect(this.humGain);
    this.humGain.connect(this.notchNode);
    this.humOsc.start();
    this.humHarmonicOsc.start();

    // 3. High-Frequency Static Hiss (white noise buffer -> highpass > 2800Hz)
    const noiseLen = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.hissSource = ctx.createBufferSource();
    this.hissSource.buffer = noiseBuffer;
    this.hissSource.loop = true;
    this.hissHPF = ctx.createBiquadFilter();
    this.hissHPF.type = 'highpass';
    this.hissHPF.frequency.value = 2800;
    this.hissGain = ctx.createGain();
    this.hissGain.gain.value = 0;
    this.hissSource.connect(this.hissHPF);
    this.hissHPF.connect(this.hissGain);
    this.hissGain.connect(this.notchNode);
    this.hissSource.start();

    // 4. Cabin Roar (low engine drone 68Hz + 108Hz) + ANC Anti-Noise twin
    this.roarGain = ctx.createGain();
    this.roarGain.gain.value = 0;
    this.roarOsc1 = ctx.createOscillator();
    this.roarOsc1.type = 'sawtooth';
    this.roarOsc1.frequency.value = 68;
    this.roarOsc2 = ctx.createOscillator();
    this.roarOsc2.type = 'sine';
    this.roarOsc2.frequency.value = 108;
    const roarLPF = ctx.createBiquadFilter();
    roarLPF.type = 'lowpass';
    roarLPF.frequency.value = 210;
    this.roarOsc1.connect(roarLPF);
    this.roarOsc2.connect(roarLPF);
    roarLPF.connect(this.roarGain);
    this.roarGain.connect(this.notchNode);
    this.roarOsc1.start();
    this.roarOsc2.start();

    // ANC Anti-Noise path (adds directly to roar before filter chain with controlled phase via amplitude/delay)
    this.ancGainNode = ctx.createGain();
    this.ancGainNode.gain.value = 0;
    this.ancDelayNode = ctx.createDelay(0.05);
    this.ancDelayNode.delayTime.value = 0;
    this.ancOsc1 = ctx.createOscillator();
    this.ancOsc1.type = 'sine';
    this.ancOsc1.frequency.value = 68;
    this.ancOsc2 = ctx.createOscillator();
    this.ancOsc2.type = 'sine';
    this.ancOsc2.frequency.value = 108;
    this.ancOsc1.connect(this.ancDelayNode);
    this.ancOsc2.connect(this.ancDelayNode);
    this.ancDelayNode.connect(this.ancGainNode);
    this.ancGainNode.connect(this.notchNode);
    this.ancOsc1.start();
    this.ancOsc2.start();

    // 5. Over-cut warning crackle static fuzz (plays when signal integrity is badly over-cut)
    const crackleBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const cData = crackleBuffer.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      // Sparse crackle impulses + gritty fuzz
      const r = Math.random();
      cData[i] = r > 0.985 ? (Math.random() * 2 - 1) * 0.95 : (Math.random() * 2 - 1) * 0.12;
    }
    this.crackleSource = ctx.createBufferSource();
    this.crackleSource.buffer = crackleBuffer;
    this.crackleSource.loop = true;
    const crackleBPF = ctx.createBiquadFilter();
    crackleBPF.type = 'bandpass';
    crackleBPF.frequency.value = 1400;
    crackleBPF.Q.value = 1.2;
    this.crackleGain = ctx.createGain();
    this.crackleGain.gain.value = 0;
    this.crackleSource.connect(crackleBPF);
    crackleBPF.connect(this.crackleGain);
    this.crackleGain.connect(this.monitorGain);
    this.crackleSource.start();
  }

  public update(
    dt: number,
    mission: MissionConfig,
    filters: FilterState,
    metrics: SignalMetrics,
    isPlayingScreen: boolean
  ): void {
    this.simTime += dt;
    this.currentMission = mission;
    this.currentFilters = filters;
    this.currentMetrics = metrics;

    if (!this.dspRunning || !this.audio.context) return;

    const ctx = this.audio.context;
    const now = ctx.currentTime;
    const smooth = 0.04;

    // Monitor volume (quiet on title screen, active during gameplay if monitor is on)
    const targetMonitor = isPlayingScreen && filters.signalMonitorOn ? 0.25 : 0.0;
    this.monitorGain?.gain.setTargetAtTime(targetMonitor, now, smooth);

    // Update clean target melody notes
    const noteStep = Math.floor(this.simTime * 2.2);
    if (noteStep !== this.lastNoteStep && this.cleanOsc1 && this.cleanOsc2) {
      this.lastNoteStep = noteStep;
      const scales: Record<MissionConfig['signalType'], number[]> = {
        studio_melody: [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66],
        sensor_chime: [440.0, 554.37, 659.25, 880.0, 659.25, 554.37],
        acoustic_pad: [220.0, 261.63, 329.63, 293.66, 246.94, 293.66],
        space_beacon: [329.63, 493.88, 659.25, 493.88, 392.0, 587.33],
        master_studio: [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66],
      };
      const notes = scales[mission.signalType];
      const f1 = notes[noteStep % notes.length];
      this.cleanOsc1.frequency.setTargetAtTime(f1, now, 0.03);
      this.cleanOsc2.frequency.setTargetAtTime(f1 * 1.5, now, 0.03);
    }

    // Update interference levels
    const inf = mission.interference;
    this.humGain?.gain.setTargetAtTime(inf.hum60Hz * 0.24, now, smooth);
    if (this.humOsc && inf.humFreq) {
      this.humOsc.frequency.setTargetAtTime(inf.humFreq, now, smooth);
    }
    this.hissGain?.gain.setTargetAtTime(inf.highFreqHiss * 0.16, now, smooth);

    // For cabin roar, we directly modulate the audible roar level by ancResidualFactor
    // so the player hears true smooth cancellation to silence at 180° / Gain 1.00!
    const residualRoar = inf.cabinRoar * ancResidualFactor(filters);
    this.roarGain?.gain.setTargetAtTime(Math.min(0.32, residualRoar * 0.24), now, smooth);
    // Keep auxiliary ANC osc quiet unless ANC is misused on a non-roar mission
    const ancMisuse = filters.ancEnabled && inf.cabinRoar < 0.05 ? filters.ancGain * 0.12 : 0;
    this.ancGainNode?.gain.setTargetAtTime(ancMisuse, now, smooth);

    // Update Biquad filters
    if (this.notchNode) {
      this.notchNode.type = filters.notchEnabled ? 'notch' : 'allpass';
      this.notchNode.frequency.setTargetAtTime(filters.notchFreq, now, smooth);
      this.notchNode.Q.setTargetAtTime(filters.notchQ, now, smooth);
    }
    if (this.lowPassNode) {
      this.lowPassNode.type = filters.lowPassEnabled ? 'lowpass' : 'allpass';
      this.lowPassNode.frequency.setTargetAtTime(filters.lowPassFreq, now, smooth);
    }
    if (this.highPassNode) {
      this.highPassNode.type = filters.highPassEnabled ? 'highpass' : 'allpass';
      this.highPassNode.frequency.setTargetAtTime(filters.highPassFreq, now, smooth);
    }

    // Over-cut distortion crackle warning!
    const crackleLevel =
      isPlayingScreen && metrics.overCutWarning
        ? Math.min(0.28, ((68 - metrics.signalIntegrity) / 68) * 0.32 + 0.06)
        : 0;
    this.crackleGain?.gain.setTargetAtTime(crackleLevel, now, 0.05);
  }

  public getSimTime(): number {
    return this.simTime;
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  // --- Procedural UI & Feedback SFX routed through audio.sfxGain ---

  public playKnobTick(pitchRatio = 0.5): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520 + pitchRatio * 340, now);
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  public playSwitchClick(enabled: boolean): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(enabled ? 420 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(enabled ? 780 : 190, now + 0.065);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playSuccessFanfare(): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.16, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.42);
      osc.connect(g);
      g.connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.45);
    });
  }

  public playPopupChime(): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    [440, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.09, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
      osc.connect(g);
      g.connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.22);
    });
  }
}
