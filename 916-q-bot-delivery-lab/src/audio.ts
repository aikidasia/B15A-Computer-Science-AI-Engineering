import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class LabAudio {
  private audio: AudioManager;
  private bgmStarted = false;
  private lastStepTime = 0;
  private loaded = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'qbot_delivery_lab_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_lab.mp3',
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, fadeMs: 600 });
    }
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    this.audio.toggleMute();
    if (!this.audio.isMuted() && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, fadeMs: 400 });
    }
    return this.audio.isMuted();
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ): void {
    if (this.audio.isMuted()) return;
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.playTone(620, 880, 0.055, 'triangle', 0.16);
  }

  public playStep(): void {
    const now = performance.now();
    if (now - this.lastStepTime < 95) return;
    this.lastStepTime = now;
    this.playTone(260, 320, 0.035, 'sine', 0.06);
  }

  public playBreadcrumb(): void {
    this.playTone(740, 987, 0.09, 'triangle', 0.18, 0);
    this.playTone(987, 1318, 0.11, 'sine', 0.16, 0.05);
  }

  public playCaution(): void {
    this.playTone(240, 150, 0.14, 'sawtooth', 0.14, 0);
  }

  public playPenalty(): void {
    this.playTone(220, 95, 0.22, 'sawtooth', 0.22, 0);
    this.playTone(155, 78, 0.24, 'square', 0.14, 0.04);
  }

  public playDeliver(): void {
    // Cheerful celebration chime (C5 -> E5 -> G5 -> C6)
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, freq * 1.01, 0.18, 'triangle', 0.22, i * 0.065);
    });
  }

  public playLevelComplete(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, freq, 0.28, 'triangle', 0.24, i * 0.085);
      this.playTone(freq * 0.5, freq * 0.5, 0.28, 'sine', 0.14, i * 0.085);
    });
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
