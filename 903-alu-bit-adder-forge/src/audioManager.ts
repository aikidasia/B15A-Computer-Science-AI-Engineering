import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'wire_snap'
  | 'switch_click'
  | 'pulse_hum'
  | 'spark_error'
  | 'chime_success'
  | 'stage_launch'
  | 'power_flicker';

class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private unlocked = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'alu_forge_muted',
      defaultSfxMinGapMs: 45
    });
  }

  async initAndUnlock(): Promise<void> {
    if (!this.unlocked) {
      await this.mgr.unlock();
      this.unlocked = true;
    }
    if (!this.loaded) {
      this.loaded = true;
      await this.mgr.load({
        bgm: 'assets/audio/bgm_forge.mp3',
        wire_snap: 'assets/audio/wire_snap.wav',
        switch_click: 'assets/audio/switch_click.wav',
        pulse_hum: 'assets/audio/pulse_hum.wav',
        spark_error: 'assets/audio/spark_error.wav',
        chime_success: 'assets/audio/chime_success.wav',
        stage_launch: 'assets/audio/stage_launch.wav',
        power_flicker: 'assets/audio/power_flicker.wav'
      });
      this.mgr.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.unlocked || !this.loaded) return;
    this.mgr.playSfx(key, opts);
  }

  toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}

export const gameAudio = new GameAudio();
