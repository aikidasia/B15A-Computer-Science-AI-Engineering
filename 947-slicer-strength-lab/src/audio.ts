import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName =
  | 'click'
  | 'rotate'
  | 'slice'
  | 'test_start'
  | 'pass'
  | 'fail'
  | 'thermal';

export class LabAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.55,
      muteStorageKey: 'slicer_strength_lab_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_lab.mp3',
      click: 'assets/audio/sfx_click.wav',
      rotate: 'assets/audio/sfx_rotate.wav',
      slice: 'assets/audio/sfx_slice.wav',
      test_start: 'assets/audio/sfx_test_start.wav',
      pass: 'assets/audio/sfx_pass.wav',
      fail: 'assets/audio/sfx_fail.wav',
      thermal: 'assets/audio/sfx_thermal.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, fadeMs: 700 });
    }
  }

  play(sfx: SfxName, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.manager.unlock();
    this.manager.playSfx(sfx, {
      volume: opts?.volume ?? 0.6,
      rate: opts?.rate ?? 1,
      jitter: opts?.jitter ?? 0.04,
    });
  }

  toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, fadeMs: 500 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}
