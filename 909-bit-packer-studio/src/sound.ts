import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SCALE_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const BGM_MELODY = [0, 2, 4, 5, 4, 2, 3, 1, 0, 4, 5, 7, 5, 4, 2, 3];
const BGM_BASS = [130.81, 130.81, 164.81, 164.81, 174.61, 174.61, 146.83, 196.0];

export class StudioSound {
  private audio: AudioManager;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmActive = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.5,
      muteStorageKey: 'bit_packer_studio_muted',
    });
  }

  public unlock(): void {
    this.audio.unlock();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted && this.bgmActive && this.bgmTimer === null) {
      this.startBgmLoop();
    }
    return muted;
  }

  public startBgm(): void {
    this.bgmActive = true;
    this.audio.unlock();
    if (this.bgmTimer === null) {
      this.startBgmLoop();
    }
  }

  public stopBgm(): void {
    this.bgmActive = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private startBgmLoop(): void {
    if (this.bgmTimer !== null) return;
    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmActive || this.audio.isMuted()) return;
      const ctx = this.audio.context;
      const bgmGain = this.audio.bgmGain;
      if (!ctx || !bgmGain || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const noteIdx = BGM_MELODY[this.bgmStep % BGM_MELODY.length];
      const freq = SCALE_NOTES[noteIdx];

      // Crisp, chill infographic pluck
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(gain);
      gain.connect(bgmGain);
      osc.start(now);
      osc.stop(now + 0.26);

      // Soft warm bass pulse every 2 steps
      if (this.bgmStep % 2 === 0) {
        const bassFreq = BGM_BASS[Math.floor(this.bgmStep / 2) % BGM_BASS.length];
        const bOsc = ctx.createOscillator();
        const bGain = ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bassFreq, now);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(0.16, now + 0.02);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);
        bOsc.connect(bGain);
        bGain.connect(bgmGain);
        bOsc.start(now);
        bOsc.stop(now + 0.46);
      }

      this.bgmStep = (this.bgmStep + 1) % 64;
    }, 280);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.25,
    delay = 0,
    endFreq?: number,
  ): void {
    if (this.audio.isMuted()) return;
    this.audio.unlock();
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  public playClick(): void {
    this.playTone(580, 0.06, 'sine', 0.18, 0, 740);
  }

  public playSelect(): void {
    this.playTone(480, 0.08, 'triangle', 0.22, 0, 620);
  }

  public playMerge(combo = 1): void {
    const base = 360 + Math.min(combo, 6) * 45;
    this.playTone(base, 0.14, 'triangle', 0.26, 0);
    this.playTone(base * 1.25, 0.16, 'triangle', 0.24, 0.06);
    this.playTone(base * 1.5, 0.2, 'sine', 0.22, 0.12);
  }

  public playError(): void {
    this.playTone(210, 0.14, 'sawtooth', 0.18, 0, 140);
    this.playTone(160, 0.16, 'sawtooth', 0.16, 0.09, 115);
  }

  public playWarning(): void {
    this.playTone(740, 0.08, 'square', 0.11, 0);
    this.playTone(580, 0.1, 'square', 0.09, 0.09);
  }

  public playSwipeTick(runLength: number): void {
    const freq = 340 + Math.min(runLength, 10) * 52;
    this.playTone(freq, 0.055, 'sine', 0.16);
  }

  public playRlePack(runLength: number): void {
    const base = 420 + Math.min(runLength, 8) * 30;
    this.playTone(base, 0.11, 'triangle', 0.24, 0);
    this.playTone(base * 1.5, 0.16, 'sine', 0.22, 0.055);
  }

  public playProgressFill(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.2, 'triangle', 0.24, i * 0.075);
    });
  }

  public playCrash(): void {
    this.playTone(300, 0.25, 'sawtooth', 0.25, 0, 80);
    this.playTone(220, 0.35, 'square', 0.18, 0.15, 55);
  }

  /**
   * Plays a live musical preview filtered according to the MP3 bitrate/quality slider
   * so students can actually hear high-frequency loss & artifacts at low bitrates.
   */
  public playMp3Preview(bitrateKbps: number): void {
    if (this.audio.isMuted()) return;
    this.audio.unlock();
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    // Map 32..320 kbps -> 900 Hz .. 14000 Hz cutoff
    const norm = Math.max(0, Math.min(1, (bitrateKbps - 32) / (320 - 32)));
    filter.frequency.value = 900 + Math.pow(norm, 1.5) * 13000;
    filter.Q.value = bitrateKbps < 96 ? 4.5 : 1.0;
    filter.connect(sfxGain);

    const chord = [261.63, 329.63, 392.0, 523.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    chord.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      // Add harsher waveform at very low bitrates to simulate audible artifacts
      osc.type = bitrateKbps < 80 ? 'sawtooth' : bitrateKbps < 128 ? 'square' : 'triangle';
      const detune = bitrateKbps < 80 ? (i % 2 === 0 ? 18 : -18) : 0;
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      osc.detune.setValueAtTime(detune, now + i * 0.05);
      g.gain.setValueAtTime(0.0001, now + i * 0.05);
      g.gain.linearRampToValueAtTime(0.11, now + i * 0.05 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 0.45);
      osc.connect(g);
      g.connect(filter);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.48);
    });
  }

  public dispose(): void {
    this.stopBgm();
    this.audio.dispose();
  }
}
