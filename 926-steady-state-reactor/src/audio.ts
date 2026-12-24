import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'valve'
  | 'lever'
  | 'steam'
  | 'clog'
  | 'alarm'
  | 'chime'
  | 'surge'
  | 'ui'
  | 'gameover';

export class ReactorAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'steady_state_reactor_muted',
      defaultSfxMinGapMs: 75
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/bgm_control_room.mp3',
      valve: 'assets/audio/sfx_valve.wav',
      lever: 'assets/audio/sfx_lever.wav',
      steam: 'assets/audio/sfx_steam.wav',
      clog: 'assets/audio/sfx_clog.wav',
      alarm: 'assets/audio/sfx_alarm.wav',
      chime: 'assets/audio/sfx_chime.wav',
      surge: 'assets/audio/sfx_surge.wav',
      ui: 'assets/audio/sfx_ui.wav',
      gameover: 'assets/audio/sfx_gameover.wav'
    });
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted && !this.mgr.isMuted()) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, opts);
  }

  toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 400 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
