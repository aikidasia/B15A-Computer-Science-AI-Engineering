import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/workshop_bgm.mp3',
  servo_tick: 'assets/audio/servo_tick.wav',
  ui_click: 'assets/audio/ui_click.wav',
  target_lock: 'assets/audio/target_lock.wav',
  waypoint_clear: 'assets/audio/waypoint_clear.wav',
  warning_buzz: 'assets/audio/warning_buzz.wav',
  collision_hit: 'assets/audio/collision_hit.wav',
  ik_snap: 'assets/audio/ik_snap.wav',
  medal_fanfare: 'assets/audio/medal_fanfare.wav',
};

export class StudioAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private loadingPromise: Promise<void> | null = null;

  constructor(initialMuted = false) {
    this.mgr = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muted: initialMuted,
      muteStorageKey: 'servo_reach_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async unlockAndStart(): Promise<void> {
    this.mgr.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.mgr.load(TRACKS).then(() => {
        this.loaded = true;
      }).catch(() => {
        this.loaded = true;
      });
    }
    await this.loadingPromise;
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  public play(
    key:
      | 'servo_tick'
      | 'ui_click'
      | 'target_lock'
      | 'waypoint_clear'
      | 'warning_buzz'
      | 'collision_hit'
      | 'ik_snap'
      | 'medal_fanfare',
    opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number },
  ): void {
    if (!this.loaded) return;
    this.mgr.playSfx(key, opts);
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public setMuted(muted: boolean): void {
    this.mgr.setMuted(muted);
  }

  public toggleMute(): boolean {
    const next = !this.mgr.isMuted();
    this.mgr.setMuted(next);
    return next;
  }

  public dispose(): void {
    this.mgr.dispose();
  }
}
