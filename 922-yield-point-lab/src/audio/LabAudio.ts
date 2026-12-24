import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'clamp'
  | 'hydraulic'
  | 'yield'
  | 'snap_brittle'
  | 'snap_ductile'
  | 'snap_rubber'
  | 'release'
  | 'success'
  | 'warning';

const AUDIO_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/lab_ambient.mp3',
  click: 'assets/audio/sfx_click.wav',
  clamp: 'assets/audio/sfx_clamp.wav',
  hydraulic: 'assets/audio/sfx_hydraulic.wav',
  yield: 'assets/audio/sfx_yield.wav',
  snap_brittle: 'assets/audio/sfx_snap_brittle.wav',
  snap_ductile: 'assets/audio/sfx_snap_ductile.wav',
  snap_rubber: 'assets/audio/sfx_snap_rubber.wav',
  release: 'assets/audio/sfx_release.wav',
  success: 'assets/audio/sfx_success.wav',
  warning: 'assets/audio/sfx_warning.wav',
};

export class LabAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private loadingPromise: Promise<void> | null = null;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.65,
      muteStorageKey: 'yield_point_lab_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public unlockAndStart(): void {
    this.audio.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.audio
        .load(AUDIO_TRACKS)
        .then(() => {
          this.loaded = true;
          this.ensureBgm();
        })
        .catch(() => {
          // Ignore audio load failures in headless/offline environments
        });
    } else if (this.loaded) {
      this.ensureBgm();
    }
  }

  private ensureBgm(): void {
    if (this.bgmStarted || !this.loaded) return;
    this.bgmStarted = true;
    this.audio.playBgm('bgm', { loop: true, volume: 0.24, fadeMs: 600 });
  }

  public play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }): void {
    if (!this.loaded) return;
    this.audio.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
