import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class OpticsAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.62,
      muteStorageKey: 'prism_pulse_muted',
      defaultSfxMinGapMs: 70,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/bgm_prism.mp3',
      bounce: 'assets/audio/laser_bounce.wav',
      prism: 'assets/audio/prism_tune.wav',
      burst: 'assets/audio/data_burst.wav',
      city: 'assets/audio/city_lightup.wav',
      leak: 'assets/audio/leak_warn.wav',
      click: 'assets/audio/ui_click.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playClick(): void {
    this.mgr.playSfx('click', { volume: 0.45, jitter: 0.05 });
  }

  playBounce(): void {
    this.mgr.playSfx('bounce', { volume: 0.4, jitter: 0.08, minGapMs: 140 });
  }

  playPrismTune(): void {
    this.mgr.playSfx('prism', { volume: 0.65, jitter: 0.03, minGapMs: 220 });
  }

  playDataBurst(): void {
    this.mgr.playSfx('burst', { volume: 0.72, jitter: 0.04, minGapMs: 240 });
  }

  playCityLightup(): void {
    this.mgr.playSfx('city', { volume: 0.78, minGapMs: 300 });
  }

  playLeakWarn(): void {
    this.mgr.playSfx('leak', { volume: 0.48, minGapMs: 420 });
  }

  toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
