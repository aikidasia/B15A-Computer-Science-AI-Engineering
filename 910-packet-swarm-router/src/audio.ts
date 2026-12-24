import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'hop'
  | 'dns_ok'
  | 'dns_err'
  | 'cable_cut'
  | 'drop'
  | 'resend'
  | 'ack'
  | 'win'
  | 'click';

class GameAudio {
  private manager: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'packet_swarm_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public unlockAndStart(): void {
    this.manager.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.manager
        .load({
          bgm: 'assets/audio/bgm_mesh.mp3',
          hop: 'assets/audio/sfx_hop.wav',
          dns_ok: 'assets/audio/sfx_dns_ok.wav',
          dns_err: 'assets/audio/sfx_dns_err.wav',
          cable_cut: 'assets/audio/sfx_cable_cut.wav',
          drop: 'assets/audio/sfx_drop.wav',
          resend: 'assets/audio/sfx_resend.wav',
          ack: 'assets/audio/sfx_ack.wav',
          win: 'assets/audio/sfx_win.wav',
          click: 'assets/audio/sfx_click.wav',
        })
        .then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
          }
        })
        .catch(() => {
          // Audio load failure should never crash gameplay
        });
    } else if (this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 400 });
    }
  }

  public playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loaded) return;
    this.manager.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 300 });
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const gameAudio = new GameAudio();
