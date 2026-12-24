import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class CockpitAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.65,
      muteStorageKey: 'sensor_fusion_cockpit_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/bgm_cockpit.mp3',
      tick: 'assets/audio/sfx_slider_tick.wav',
      click: 'assets/audio/sfx_ui_click.wav',
      lock: 'assets/audio/sfx_lock_on.wav',
      phantom: 'assets/audio/sfx_phantom_brake.wav',
      nearmiss: 'assets/audio/sfx_near_miss.wav',
      step: 'assets/audio/sfx_step_complete.wav',
      complete: 'assets/audio/sfx_level_complete.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    }
  }

  public playTick(): void {
    this.mgr.playSfx('tick', { volume: 0.35, jitter: 0.08, minGapMs: 55 });
  }

  public playClick(): void {
    this.mgr.playSfx('click', { volume: 0.55, jitter: 0.04, minGapMs: 50 });
  }

  public playLockOn(): void {
    this.mgr.playSfx('lock', { volume: 0.48, jitter: 0.03, minGapMs: 400 });
  }

  public playPhantomBrake(): void {
    this.mgr.playSfx('phantom', { volume: 0.65, minGapMs: 900 });
  }

  public playNearMiss(): void {
    this.mgr.playSfx('nearmiss', { volume: 0.72, minGapMs: 900 });
  }

  public playStepComplete(): void {
    this.mgr.playSfx('step', { volume: 0.65, minGapMs: 250 });
  }

  public playLevelComplete(): void {
    this.mgr.playSfx('complete', { volume: 0.72, minGapMs: 500 });
  }

  public toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    return muted;
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
