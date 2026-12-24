import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_TRACKS = {
  bgm: 'assets/audio/bgm_factory.mp3',
  click: 'assets/audio/sfx_click.wav',
  shift: 'assets/audio/sfx_shift_task.wav',
  kanban: 'assets/audio/sfx_kanban_snap.wav',
  warn: 'assets/audio/sfx_bottleneck_warn.wav',
  ripple: 'assets/audio/sfx_flow_ripple.wav',
  part: 'assets/audio/sfx_part_done.wav',
  jam: 'assets/audio/sfx_jam.wav',
  clear: 'assets/audio/sfx_level_clear.wav',
} as const;

export type SfxKey = Exclude<keyof typeof SFX_TRACKS, 'bgm'>;

export class GameAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor(initialMuted = false) {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muted: initialMuted,
      muteStorageKey: 'flow_state_factory_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async unlockAndStart(): Promise<void> {
    await this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load(SFX_TRACKS);
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    }
  }

  public play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loaded) return;
    this.manager.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    this.manager.toggleMute();
    return this.manager.isMuted();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public setMuted(muted: boolean): void {
    this.manager.setMuted(muted);
  }
}
