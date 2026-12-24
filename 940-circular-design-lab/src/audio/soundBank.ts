import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class LabSoundBank {
  private audio: AudioManager;
  private loadedKeys = new Set<string>();
  private bgmStarted = false;
  private lastTickTime = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.58,
      muteStorageKey: 'circular_lab_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async init(): Promise<void> {
    const res = await this.audio.load({
      bgm: 'assets/audio/lab_bgm.mp3',
      click: 'assets/audio/sfx_click.wav',
      dial: 'assets/audio/sfx_dial.wav',
      warning: 'assets/audio/sfx_warning.wav',
      fanfare: 'assets/audio/sfx_fanfare.wav',
    });
    res.loaded.forEach((k) => this.loadedKeys.add(k));
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (this.loadedKeys.has('bgm') && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted && this.loadedKeys.has('bgm') && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 400 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.16,
    delaySec = 0,
  ): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.015, durationSec * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playClick(): void {
    this.audio.unlock();
    if (this.loadedKeys.has('click')) {
      this.audio.playSfx('click', { volume: 0.55, jitter: 0.05 });
    } else {
      this.playTone(540, 680, 0.065, 'triangle', 0.14);
    }
  }

  playSliderTick(normalized01: number): void {
    const now = performance.now();
    if (now - this.lastTickTime < 45) return;
    this.lastTickTime = now;
    this.audio.unlock();
    const base = 360 + normalized01 * 320;
    this.playTone(base, base * 1.04, 0.035, 'sine', 0.08);
  }

  playDialClick(stepIndex: number): void {
    this.audio.unlock();
    if (this.loadedKeys.has('dial')) {
      this.audio.playSfx('dial', { volume: 0.65, rate: 0.9 + stepIndex * 0.15 });
    } else {
      const freqs = [290, 410, 560];
      const f = freqs[stepIndex] ?? 420;
      this.playTone(f * 0.85, f, 0.09, 'triangle', 0.16);
    }
  }

  playStageSelect(stageIndex: number): void {
    this.audio.unlock();
    if (this.loadedKeys.has('click')) {
      this.audio.playSfx('click', { volume: 0.5, rate: 0.88 + stageIndex * 0.07 });
    } else {
      const notes = [392, 440, 493.88, 523.25, 587.33];
      const f = notes[stageIndex % notes.length];
      this.playTone(f, f * 1.02, 0.12, 'sine', 0.13);
    }
  }

  playWarning(): void {
    this.audio.unlock();
    if (this.loadedKeys.has('warning')) {
      this.audio.playSfx('warning', { volume: 0.6 });
    } else {
      this.playTone(340, 240, 0.16, 'sawtooth', 0.11, 0);
    }
  }

  playBreakEven(): void {
    this.audio.unlock();
    if (this.loadedKeys.has('fanfare')) {
      this.audio.playSfx('fanfare', { volume: 0.65, rate: 0.95 });
    } else {
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((f, idx) => this.playTone(f, f * 1.01, 0.26, 'triangle', 0.14, idx * 0.065));
    }
  }

  playBadgeFanfare(): void {
    this.audio.unlock();
    if (this.loadedKeys.has('fanfare')) {
      this.audio.playSfx('fanfare', { volume: 0.78, rate: 1.05 });
    } else {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((f, idx) => this.playTone(f, f, 0.28, 'sine', 0.15, idx * 0.075));
    }
  }

  dispose(): void {
    this.audio.dispose();
  }
}
