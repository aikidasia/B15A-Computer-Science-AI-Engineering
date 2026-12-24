import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { TelemetrySnapshot } from '../types';

export class LabAudio {
  private audio: AudioManager;
  private bgmStarted = false;
  private noiseBuffer: AudioBuffer | null = null;

  // Continuous engine burn synth nodes
  private burnActive = false;
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;
  private subOsc: OscillatorNode | null = null;
  private subGain: GainNode | null = null;
  private stutterTimer = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: 'supersonic_nozzle_lab_mute',
    });
  }

  async unlockAndStartBgm(): Promise<void> {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      try {
        await this.audio.load({ bgm: 'assets/audio/bgm_lab.mp3' });
        this.audio.playBgm('bgm', { loop: true, volume: 0.26, fadeMs: 600 });
      } catch {
        // Ignore if BGM fails to decode in headless env
      }
    }
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  toggleMute(): boolean {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    return next;
  }

  private getCtx(): { ctx: AudioContext; out: GainNode } | null {
    this.audio.unlock();
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return { ctx, out };
  }

  private ensureNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = Math.max(-1, Math.min(1, last * 3.2 + white * 0.25));
    }
    this.noiseBuffer = buf;
    return buf;
  }

  playClick(): void {
    const a = this.getCtx();
    if (!a) return;
    const { ctx, out } = a;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.045);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playSnap(): void {
    const a = this.getCtx();
    if (!a) return;
    const { ctx, out } = a;
    const now = ctx.currentTime;
    // Metallic pneumatic lock sound
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(220, now);
    osc1.frequency.exponentialRampToValueAtTime(92, now + 0.11);
    g1.gain.setValueAtTime(0.22, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc1.connect(g1).connect(out);
    osc1.start(now);
    osc1.stop(now + 0.13);

    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(980, now + 0.03);
    osc2.frequency.exponentialRampToValueAtTime(1420, now + 0.09);
    g2.gain.setValueAtTime(0.12, now + 0.03);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc2.connect(g2).connect(out);
    osc2.start(now + 0.03);
    osc2.stop(now + 0.11);
  }

  playIgnite(): void {
    const a = this.getCtx();
    if (!a) return;
    const { ctx, out } = a;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.ensureNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(1200, now + 0.35);
    filter.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.42, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    src.connect(filter).connect(g).connect(out);
    src.start(now);
    src.stop(now + 0.48);
  }

  playBackpressurePop(intensity = 0.8): void {
    const a = this.getCtx();
    if (!a) return;
    const { ctx, out } = a;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140 + Math.random() * 60, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.14);
    g.gain.setValueAtTime(0.32 * intensity, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playTriviaSuccess(): void {
    const a = this.getCtx();
    if (!a) return;
    const { ctx, out } = a;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      g.gain.setValueAtTime(0.18, now + i * 0.075);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.24);
      osc.connect(g).connect(out);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.25);
    });
  }

  playTriviaWrong(): void {
    const a = this.getCtx();
    if (!a) return;
    const { ctx, out } = a;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.linearRampToValueAtTime(175, now + 0.22);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playCertify(isGood: boolean): void {
    if (isGood) {
      this.playTriviaSuccess();
    } else {
      this.playTriviaWrong();
    }
  }

  startBurn(telemetry: TelemetrySnapshot): void {
    this.stopBurn();
    if (telemetry.plumeMode === 'flameout') {
      this.playBackpressurePop(0.7);
      return;
    }
    const a = this.getCtx();
    if (!a) return;
    const { ctx, out } = a;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.ensureNoiseBuffer(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.Q.value = 0.85;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.01, now);
    nGain.gain.linearRampToValueAtTime(0.32, now + 0.25);

    const sub = ctx.createOscillator();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(telemetry.coreId === 'rocket' ? 68 : 95, now);

    const subFilter = ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(180, now);

    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.01, now);
    sGain.gain.linearRampToValueAtTime(0.16, now + 0.25);

    src.connect(filter).connect(nGain).connect(out);
    sub.connect(subFilter).connect(sGain).connect(out);
    src.start(now);
    sub.start(now);

    this.noiseSource = src;
    this.noiseFilter = filter;
    this.noiseGain = nGain;
    this.subOsc = sub;
    this.subGain = sGain;
    this.burnActive = true;
    this.stutterTimer = 0.15;
    this.playIgnite();
  }

  updateBurn(dt: number, telemetry: TelemetrySnapshot): void {
    if (!this.burnActive || !this.audio.context) return;
    const now = this.audio.context.currentTime;

    if (telemetry.plumeMode === 'flameout') {
      this.stopBurn();
      return;
    }

    const targetFreq =
      telemetry.plumeMode === 'matched'
        ? telemetry.coreId === 'rocket'
          ? 760
          : 540
        : telemetry.plumeMode === 'under_expanded'
        ? 980
        : 320;

    if (this.noiseFilter) {
      this.noiseFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);
    }

    if (this.subOsc) {
      const pitch = telemetry.coreId === 'rocket' ? 62 : telemetry.coreId === 'afterburner' ? 88 : 112;
      this.subOsc.frequency.setTargetAtTime(pitch, now, 0.08);
    }

    // Backpressure stutter chop & dramatic pops
    if (telemetry.stutterIntensity > 0.25) {
      this.stutterTimer -= dt;
      if (this.stutterTimer <= 0) {
        this.stutterTimer = 0.14 + Math.random() * 0.22 * (1.2 - telemetry.stutterIntensity);
        this.playBackpressurePop(telemetry.stutterIntensity);
        if (this.noiseGain) {
          this.noiseGain.gain.setValueAtTime(0.09, now);
          this.noiseGain.gain.linearRampToValueAtTime(0.32, now + 0.08);
        }
      }
    }
  }

  stopBurn(): void {
    this.burnActive = false;
    try {
      this.noiseSource?.stop();
      this.subOsc?.stop();
    } catch {
      // already stopped
    }
    this.noiseSource?.disconnect();
    this.noiseFilter?.disconnect();
    this.noiseGain?.disconnect();
    this.subOsc?.disconnect();
    this.subGain?.disconnect();
    this.noiseSource = null;
    this.noiseFilter = null;
    this.noiseGain = null;
    this.subOsc = null;
    this.subGain = null;
  }
}
