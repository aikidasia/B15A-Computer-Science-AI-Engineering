import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/clinical_studio_bgm.mp3',
  click: 'assets/audio/sfx_click.wav',
  scan: 'assets/audio/sfx_scan.wav',
  chime: 'assets/audio/sfx_chime.wav',
  success: 'assets/audio/sfx_success.wav',
  warn: 'assets/audio/sfx_warn.wav',
  grip: 'assets/audio/sfx_grip.wav',
  crack: 'assets/audio/sfx_crack.wav',
  whoosh: 'assets/audio/sfx_whoosh.wav',
  thump: 'assets/audio/sfx_thump.wav',
};

class LabAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.55,
      muteStorageKey: 'lifeline_lab_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load(SFX_TRACKS);
    } catch {
      // Audio decode can fail in headless environments; continue silently
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 900 });
    }
  }

  toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  playClick(): void {
    this.manager.playSfx('click', { volume: 0.5, jitter: 0.05 });
  }

  playScan(): void {
    this.manager.playSfx('scan', { volume: 0.45 });
  }

  playChime(pitchRate = 1): void {
    this.manager.playSfx('chime', { volume: 0.55, rate: pitchRate });
  }

  playSuccess(): void {
    this.manager.playSfx('success', { volume: 0.6 });
  }

  playWarn(): void {
    this.manager.playSfx('warn', { volume: 0.5 });
  }

  playGrip(): void {
    this.manager.playSfx('grip', { volume: 0.42 });
  }

  playCrack(): void {
    this.manager.playSfx('crack', { volume: 0.65 });
  }

  playWhoosh(): void {
    this.manager.playSfx('whoosh', { volume: 0.48 });
  }

  playThump(): void {
    this.manager.playSfx('thump', { volume: 0.55 });
  }
}

export const labAudio = new LabAudio();
