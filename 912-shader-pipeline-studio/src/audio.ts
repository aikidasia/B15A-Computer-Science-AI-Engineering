import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class StudioAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'shader_pipeline_studio_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/studio_bgm.mp3',
      click: 'assets/audio/sfx_click.wav',
      toggle: 'assets/audio/sfx_toggle.wav',
      flip: 'assets/audio/sfx_flip.wav',
      ray: 'assets/audio/sfx_ray_ping.wav',
      error: 'assets/audio/sfx_error.wav',
      tick: 'assets/audio/sfx_tick.wav',
      fanfare: 'assets/audio/sfx_fanfare.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  play(key: 'click' | 'toggle' | 'flip' | 'ray' | 'error' | 'tick' | 'fanfare', opts?: { rate?: number; volume?: number }): void {
    this.audio.unlock();
    this.audio.playSfx(key, opts);
  }

  toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (!muted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
