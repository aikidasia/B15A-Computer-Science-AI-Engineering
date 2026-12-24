import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'tick'
  | 'warn'
  | 'valve_lock'
  | 'valve_miss'
  | 'calibrate_ok'
  | 'false_alarm'
  | 'scrap'
  | 'shift_clear'
  | 'ui_click';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_control_room.mp3',
  tick: 'assets/audio/sfx_tick.wav',
  warn: 'assets/audio/sfx_warn.wav',
  valve_lock: 'assets/audio/sfx_valve_lock.wav',
  valve_miss: 'assets/audio/sfx_valve_miss.wav',
  calibrate_ok: 'assets/audio/sfx_calibrate_ok.wav',
  false_alarm: 'assets/audio/sfx_false_alarm.wav',
  scrap: 'assets/audio/sfx_scrap.wav',
  shift_clear: 'assets/audio/sfx_shift_clear.wav',
  ui_click: 'assets/audio/sfx_ui_click.wav',
};

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'clw_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load(TRACKS);
    } catch {
      // Audio decode can gracefully degrade in headless/muted environments
    }
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.audio.playSfx(key, opts);
  }

  toggleMute(): boolean {
    const next = this.audio.toggleMute();
    return next;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
