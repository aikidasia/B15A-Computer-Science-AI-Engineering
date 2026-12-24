import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.68,
      muteStorageKey: 'gvr_muted',
      defaultSfxMinGapMs: 70,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/bgm_ambient.mp3',
      bounce: 'assets/audio/sfx_bounce.wav',
      roll: 'assets/audio/sfx_roll.wav',
      alert: 'assets/audio/sfx_alert.wav',
      complete: 'assets/audio/sfx_complete.wav',
      click: 'assets/audio/sfx_click.wav',
      halt: 'assets/audio/sfx_halt.wav',
      fog: 'assets/audio/sfx_fog.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    }
  }

  playBounce(intensity = 1): void {
    const rate = 0.88 + Math.min(0.35, intensity * 0.25);
    this.mgr.playSfx('bounce', { volume: Math.min(0.85, 0.45 + intensity * 0.35), rate, jitter: 0.05, minGapMs: 110 });
  }

  playRoll(speed = 0.5): void {
    const rate = 0.8 + Math.min(0.6, speed * 0.5);
    this.mgr.playSfx('roll', { volume: 0.22, rate, jitter: 0.04, minGapMs: 180 });
  }

  playAlert(): void {
    this.mgr.playSfx('alert', { volume: 0.58, minGapMs: 900 });
  }

  playFog(): void {
    this.mgr.playSfx('fog', { volume: 0.52, minGapMs: 2000 });
  }

  playHalt(): void {
    this.mgr.playSfx('halt', { volume: 0.72, minGapMs: 100 });
  }

  playComplete(): void {
    this.mgr.playSfx('complete', { volume: 0.75, minGapMs: 250 });
  }

  playClick(): void {
    this.mgr.playSfx('click', { volume: 0.42, jitter: 0.03, minGapMs: 45 });
  }

  toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
