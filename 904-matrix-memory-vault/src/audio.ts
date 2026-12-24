import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class VaultAudio {
  private audio: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.7,
      muteStorageKey: 'mmv_muted'
    });
  }

  async initAndUnlock(): Promise<void> {
    this.audio.unlock();
    if (!this.bgmLoaded) {
      this.bgmLoaded = true;
      try {
        await this.audio.load({ bgm: 'assets/audio/bgm_synth.mp3' });
      } catch {
        // Ignore if audio file cannot be decoded in headless mode
      }
    }
    if (!this.bgmStarted && !this.audio.isMuted()) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.9, fadeMs: 600 });
    }
  }

  toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (!muted && this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.9, fadeMs: 300 });
    }
    return muted;
  }

  isMuted(): boolean {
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
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playSelect(): void {
    this.playTone(720, 960, 0.045, 'triangle', 0.16);
  }

  playBitToggle(bit: 0 | 1): void {
    if (bit === 1) {
      this.playTone(540, 810, 0.055, 'sine', 0.18);
    } else {
      this.playTone(580, 390, 0.055, 'sine', 0.16);
    }
  }

  playWriteEnable(on: boolean): void {
    if (on) {
      this.playTone(320, 640, 0.08, 'sawtooth', 0.12);
      this.playTone(640, 960, 0.07, 'triangle', 0.14, 0.04);
    } else {
      this.playTone(620, 340, 0.08, 'triangle', 0.14);
    }
  }

  playWritePulse(isOverwrite: boolean): void {
    if (isOverwrite) {
      // Crisp dual-stage overwrite lock
      this.playTone(440, 660, 0.09, 'sawtooth', 0.12);
      this.playTone(880, 1320, 0.13, 'triangle', 0.18, 0.05);
    } else {
      this.playTone(380, 760, 0.11, 'triangle', 0.18);
      this.playTone(760, 1140, 0.12, 'sine', 0.16, 0.045);
    }
  }

  playReadPulse(bit: 0 | 1): void {
    // Glassy safe-read sonar ping onto the data bus
    const base = bit === 1 ? 880 : 587;
    this.playTone(base, base * 1.5, 0.12, 'sine', 0.2);
    this.playTone(base * 2, base * 2, 0.09, 'triangle', 0.09, 0.04);
  }

  playStepComplete(): void {
    this.playTone(659.25, 659.25, 0.09, 'triangle', 0.18, 0);
    this.playTone(880, 880, 0.14, 'triangle', 0.2, 0.07);
  }

  playMissionComplete(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, freq, 0.18, 'triangle', 0.2, i * 0.085);
      this.playTone(freq * 2, freq * 2, 0.14, 'sine', 0.07, i * 0.085);
    });
  }

  playGentleHint(): void {
    this.playTone(260, 210, 0.11, 'sine', 0.14);
  }
}
