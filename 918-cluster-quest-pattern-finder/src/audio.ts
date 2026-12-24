import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class LabAudio {
  private audio: AudioManager;
  private bgmStarted = false;
  private bgmLoaded = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'cluster_quest_muted',
    });
  }

  async initAndUnlock(): Promise<void> {
    try {
      await this.audio.unlock();
      if (!this.bgmLoaded) {
        this.bgmLoaded = true;
        const res = await this.audio.load({
          bgm: 'assets/audio/bgm_lab.mp3',
        });
        if (res.loaded.includes('bgm') && !this.bgmStarted) {
          this.bgmStarted = true;
          this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
        }
      } else if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 400 });
      }
    } catch {
      // Ignore audio unlock errors in headless environments
    }
  }

  toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.22,
    delay = 0,
  ): void {
    const ctx = this.audio.context;
    const bus = this.audio.sfxGain;
    if (!ctx || !bus || this.audio.isMuted()) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Safe fallback
    }
  }

  playDotDrop(pitchIndex = 0): void {
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const base = pentatonic[Math.abs(pitchIndex) % pentatonic.length];
    this.playTone(base * 0.85, base, 0.12, 'triangle', 0.2);
  }

  playPlaceCentroids(): void {
    this.playTone(392.0, 523.25, 0.14, 'triangle', 0.22, 0);
    this.playTone(523.25, 659.25, 0.16, 'sine', 0.18, 0.06);
  }

  playStepGlide(): void {
    this.playTone(440.0, 587.33, 0.22, 'sine', 0.18, 0);
    this.playTone(659.25, 783.99, 0.18, 'triangle', 0.12, 0.05);
  }

  playStabilized(): void {
    // Cheerful major-7th sparkle arpeggio
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.26, 'triangle', 0.2, i * 0.065);
    });
  }

  playPopup(): void {
    this.playTone(480, 640, 0.11, 'sine', 0.15, 0);
  }

  playOutlierAlert(): void {
    this.playTone(330, 293.66, 0.16, 'triangle', 0.22, 0);
    this.playTone(293.66, 261.63, 0.22, 'triangle', 0.2, 0.12);
  }

  playDensitySuccess(): void {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.3, 'sine', 0.2, i * 0.07);
    });
  }

  playClick(): void {
    this.playTone(620, 520, 0.06, 'sine', 0.12, 0);
  }

  dispose(): void {
    this.audio.dispose();
  }
}
