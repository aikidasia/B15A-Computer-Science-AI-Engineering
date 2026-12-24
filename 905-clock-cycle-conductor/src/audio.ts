import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName =
  | 'tick'
  | 'route'
  | 'complete'
  | 'stall'
  | 'overclock'
  | 'branch'
  | 'click';

class SoundController {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'ccc_audio_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_clockwork.mp3',
      tick: 'assets/audio/sfx_tick.wav',
      route: 'assets/audio/sfx_route.wav',
      complete: 'assets/audio/sfx_complete.wav',
      stall: 'assets/audio/sfx_stall_glitch.wav',
      overclock: 'assets/audio/sfx_overclock.wav',
      branch: 'assets/audio/sfx_branch_hit.wav',
      click: 'assets/audio/sfx_ui_click.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.3, fadeMs: 600 });
    }
  }

  play(name: SfxName, rate = 1): void {
    this.manager.unlock();
    this.manager.playSfx(name, { rate, jitter: name === 'tick' ? 0.02 : 0.04 });
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}

export const sound = new SoundController();
