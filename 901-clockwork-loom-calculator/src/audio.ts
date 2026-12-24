import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/workshop_bgm.mp3',
  punch: 'assets/audio/sfx_punch.wav',
  ratchet: 'assets/audio/sfx_ratchet.wav',
  clank: 'assets/audio/sfx_gear_clank.wav',
  carry: 'assets/audio/sfx_carry_pin.wav',
  load: 'assets/audio/sfx_card_load.wav',
  rip: 'assets/audio/sfx_rip.wav',
  stitch: 'assets/audio/sfx_stitch.wav',
  seal: 'assets/audio/sfx_seal_stamp.wav',
  error: 'assets/audio/sfx_error.wav'
};

export class WorkshopAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: 'clockwork_loom_muted',
      defaultSfxMinGapMs: 35
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load(TRACKS);
    } catch {
      // Non-fatal in headless or muted environments
    }
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  public toggleMute(): boolean {
    this.mgr.unlock();
    const muted = this.mgr.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 400 });
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public playPunch(): void {
    this.mgr.playSfx('punch', { volume: 0.7, jitter: 0.08 });
  }

  public playRatchet(): void {
    this.mgr.playSfx('ratchet', { volume: 0.6, jitter: 0.1 });
  }

  public playGearClank(): void {
    this.mgr.playSfx('clank', { volume: 0.75, jitter: 0.06 });
  }

  public playCarryPin(): void {
    this.mgr.playSfx('carry', { volume: 0.8, jitter: 0.03 });
  }

  public playCardLoad(): void {
    this.mgr.playSfx('load', { volume: 0.75 });
  }

  public playRip(): void {
    this.mgr.playSfx('rip', { volume: 0.85 });
  }

  public playStitch(): void {
    this.mgr.playSfx('stitch', { volume: 0.72, jitter: 0.08 });
  }

  public playSealStamp(): void {
    this.mgr.playSfx('seal', { volume: 0.88 });
  }

  public playError(): void {
    this.mgr.playSfx('error', { volume: 0.65 });
  }
}
