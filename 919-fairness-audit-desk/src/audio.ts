import { createAudio } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_courtroom.mp3',
  click: 'assets/audio/sfx_click.wav',
  slider: 'assets/audio/sfx_slider.wav',
  discover: 'assets/audio/sfx_discover.wav',
  mitigate: 'assets/audio/sfx_mitigate.wav',
  warn: 'assets/audio/sfx_warn.wav',
  stamp: 'assets/audio/sfx_stamp.wav',
  victory: 'assets/audio/sfx_victory.wav',
};

export class AuditAudio {
  private mgr = createAudio({
    bgmVolume: 0.28,
    sfxVolume: 0.72,
    muteStorageKey: 'fairness_audit_desk_muted',
    defaultSfxMinGapMs: 45,
  });
  private loaded = false;
  private bgmStarted = false;

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load(TRACKS);
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.init().then(() => {
        this.mgr.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
      });
    }
  }

  play(key: keyof typeof TRACKS, opts?: { rate?: number; jitter?: number; minGapMs?: number }): void {
    this.mgr.unlock();
    if (key === 'bgm') return;
    this.mgr.playSfx(key, opts);
  }

  toggleMute(): boolean {
    this.mgr.unlock();
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
