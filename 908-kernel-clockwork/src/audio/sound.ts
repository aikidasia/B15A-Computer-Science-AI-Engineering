import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'switch'
  | 'swap'
  | 'deadlock_warn'
  | 'deadlock_break'
  | 'warn'
  | 'task_done'
  | 'victory'
  | 'panic'
  | 'ui';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_clockwork.mp3',
  switch: 'assets/audio/sfx_switch.wav',
  swap: 'assets/audio/sfx_swap.wav',
  deadlock_warn: 'assets/audio/sfx_deadlock_warn.wav',
  deadlock_break: 'assets/audio/sfx_deadlock_break.wav',
  warn: 'assets/audio/sfx_warn.wav',
  task_done: 'assets/audio/sfx_task_done.wav',
  victory: 'assets/audio/sfx_victory.wav',
  panic: 'assets/audio/sfx_panic.wav',
  ui: 'assets/audio/sfx_ui.wav',
};

export class SoundManager {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'kernel_clockwork_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load(TRACKS);
    } catch {
      // Ignore audio load failures in headless/offline environments
    }
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 450 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }): void {
    this.audio.unlock();
    this.audio.playSfx(key, opts);
  }

  toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    this.audio.dispose();
  }
}
