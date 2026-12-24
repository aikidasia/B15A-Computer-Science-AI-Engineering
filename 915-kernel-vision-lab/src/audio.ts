import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey = 'slide' | 'match' | 'pool' | 'storm' | 'sweep' | 'unlock' | 'click';

export class LabAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'kvl_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_lab.mp3',
      slide: 'assets/audio/sfx_slide.wav',
      match: 'assets/audio/sfx_match.wav',
      pool: 'assets/audio/sfx_pool.wav',
      storm: 'assets/audio/sfx_storm.wav',
      sweep: 'assets/audio/sfx_sweep.wav',
      unlock: 'assets/audio/sfx_unlock.wav',
      click: 'assets/audio/sfx_click.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, fadeMs: 600 });
    }
  }

  play(key: SfxKey, rate = 1.0): void {
    this.manager.playSfx(key, { rate, jitter: key === 'slide' ? 0.04 : 0.02 });
  }

  toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
