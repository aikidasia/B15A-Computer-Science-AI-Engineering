import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_warehouse.mp3',
  pickup: 'assets/audio/sfx_pickup.wav',
  optimal: 'assets/audio/sfx_optimal.wav',
  suboptimal: 'assets/audio/sfx_suboptimal.wav',
  freeze: 'assets/audio/sfx_freeze.wav',
  sweep: 'assets/audio/sfx_sweep.wav',
  overclock: 'assets/audio/sfx_overclock.wav',
  drone: 'assets/audio/sfx_drone.wav',
  spike: 'assets/audio/sfx_spike.wav',
  upgrade: 'assets/audio/sfx_upgrade.wav',
  shift_complete: 'assets/audio/sfx_shift_complete.wav',
  click: 'assets/audio/sfx_click.wav',
};

export class WarehouseAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'bigo_warehouse_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load(TRACKS);
    } catch {
      // Ignore load errors in headless environments
    }
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 500 });
    }
  }

  public playSfx(
    key: keyof typeof TRACKS,
    opts?: { volume?: number; rate?: number; jitter?: number }
  ): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, opts);
  }

  public playOptimal(streak: number): void {
    const rate = Math.min(1.45, 1.0 + Math.min(streak, 10) * 0.045);
    this.playSfx('optimal', { volume: 0.72, rate });
  }

  public toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    return muted;
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
