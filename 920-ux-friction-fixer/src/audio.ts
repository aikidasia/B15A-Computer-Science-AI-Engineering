import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/studio_bgm.mp3',
  click: 'assets/audio/sfx_click.wav',
  snap: 'assets/audio/sfx_snap.wav',
  declutter: 'assets/audio/sfx_declutter.wav',
  upgrade: 'assets/audio/sfx_upgrade.wav',
  tick: 'assets/audio/sfx_tick.wav',
  error: 'assets/audio/sfx_error.wav',
  ripple: 'assets/audio/sfx_ripple.wav',
  victory: 'assets/audio/sfx_victory.wav',
};

export class StudioAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.65,
      muteStorageKey: 'ux_friction_fixer_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  public async unlockAndStart(): Promise<void> {
    this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load(SFX_TRACKS);
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.24, fadeMs: 600 });
    }
  }

  public play(name: keyof typeof SFX_TRACKS, rate = 1.0): void {
    if (!this.loaded) return;
    this.manager.playSfx(name, { rate, jitter: 0.04 });
  }

  public toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
