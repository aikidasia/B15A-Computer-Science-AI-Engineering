import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_constellation.mp3',
  chime: 'assets/audio/sfx_chime.wav',
  chord: 'assets/audio/sfx_chime_chord.wav',
  drag: 'assets/audio/sfx_drag_start.wav',
  whoosh: 'assets/audio/sfx_link_whoosh.wav',
  alert: 'assets/audio/sfx_alert_red.wav',
  click: 'assets/audio/sfx_click.wav',
  complete: 'assets/audio/sfx_level_complete.wav',
};

export class AudioController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'aww_muted',
      defaultSfxMinGapMs: 70,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load(TRACKS);
    } catch {
      // Ignore preload errors in restricted headless environments
    }
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.loaded) {
      void this.preload().then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
        }
      });
      return;
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    }
  }

  toggleMute(): boolean {
    this.audio.unlock();
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  playChime(pitchRate = 1.0): void {
    this.audio.playSfx('chime', { volume: 0.72, rate: pitchRate, jitter: 0.04, minGapMs: 80 });
  }

  playChord(): void {
    this.audio.playSfx('chord', { volume: 0.78, minGapMs: 180 });
  }

  playDragStart(): void {
    this.audio.playSfx('drag', { volume: 0.52, jitter: 0.06, minGapMs: 90 });
  }

  playLinkWhoosh(): void {
    this.audio.playSfx('whoosh', { volume: 0.60, jitter: 0.05, minGapMs: 100 });
  }

  playAlertRed(): void {
    this.audio.playSfx('alert', { volume: 0.65, minGapMs: 750 });
  }

  playClick(): void {
    this.audio.playSfx('click', { volume: 0.48, jitter: 0.04, minGapMs: 60 });
  }

  playLevelComplete(): void {
    this.audio.playSfx('complete', { volume: 0.80, minGapMs: 400 });
  }

  dispose(): void {
    this.audio.dispose();
  }
}
