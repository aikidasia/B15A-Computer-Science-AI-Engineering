import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export class LabAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'distillation_lab_muted',
      defaultSfxMinGapMs: 70,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    try {
      await this.manager.load({
        bgm: 'assets/audio/lab_bgm.mp3',
        bubble: 'assets/audio/bubble.wav',
        valve: 'assets/audio/valve_click.wav',
        tray: 'assets/audio/tray_step.wav',
        flood: 'assets/audio/warning_flood.wav',
        success: 'assets/audio/batch_success.wav',
        chime: 'assets/audio/tutorial_chime.wav',
      });
      this.loaded = true;
    } catch {
      // Non-fatal in headless environments without audio codec
    }
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, fadeMs: 600 });
    }
  }

  public playSfx(
    key: 'bubble' | 'valve' | 'tray' | 'flood' | 'success' | 'chime',
    opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }
  ): void {
    if (!this.loaded) return;
    this.manager.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    const next = !this.manager.isMuted();
    this.manager.setMuted(next);
    return next;
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
