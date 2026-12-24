import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_orbit.mp3',
  snap: 'assets/audio/sfx_snap.wav',
  remove: 'assets/audio/sfx_remove.wav',
  click: 'assets/audio/sfx_click.wav',
  warn: 'assets/audio/sfx_warn.wav',
  impact: 'assets/audio/sfx_impact.wav',
  success: 'assets/audio/sfx_success.wav',
  fail: 'assets/audio/sfx_fail.wav',
  popup: 'assets/audio/sfx_popup.wav',
};

export class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'orbit_suit_architect_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  async initAndUnlock(): Promise<void> {
    this.mgr.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.mgr.load(TRACKS);
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playSnap(): void {
    this.mgr.playSfx('snap', { volume: 0.75, jitter: 0.05 });
  }

  playRemove(): void {
    this.mgr.playSfx('remove', { volume: 0.65, jitter: 0.04 });
  }

  playClick(): void {
    this.mgr.playSfx('click', { volume: 0.55 });
  }

  playWarn(): void {
    this.mgr.playSfx('warn', { volume: 0.52, minGapMs: 1400 });
  }

  playImpact(): void {
    this.mgr.playSfx('impact', { volume: 0.8, jitter: 0.06 });
  }

  playSuccess(): void {
    this.mgr.playSfx('success', { volume: 0.82 });
  }

  playFail(): void {
    this.mgr.playSfx('fail', { volume: 0.78 });
  }

  playPopup(): void {
    this.mgr.playSfx('popup', { volume: 0.62 });
  }

  toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
