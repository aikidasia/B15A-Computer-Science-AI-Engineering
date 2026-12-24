import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey = 'place' | 'click' | 'chamber_hum' | 'warning' | 'success' | 'popup';

export class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.58,
      muteStorageKey: 'solar_purifier_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/workshop_bgm.mp3',
      place: 'assets/audio/place.wav',
      click: 'assets/audio/click.wav',
      chamber_hum: 'assets/audio/chamber_hum.wav',
      warning: 'assets/audio/warning.wav',
      success: 'assets/audio/success.wav',
      popup: 'assets/audio/popup.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.26, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, {
      volume: opts?.volume ?? 0.65,
      rate: opts?.rate ?? 1,
      jitter: opts?.jitter ?? 0.03,
    });
  }

  toggleMute(): boolean {
    this.mgr.unlock();
    const muted = this.mgr.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
