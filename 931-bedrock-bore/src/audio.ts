import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'sample'
  | 'drill'
  | 'sonar'
  | 'tbm'
  | 'water'
  | 'bulkhead'
  | 'pump'
  | 'quake'
  | 'place'
  | 'alarm'
  | 'success';

class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private masterVolume = 0.75;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'bedrock_bore_muted',
      defaultSfxMinGapMs: 70,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_geotech.mp3',
      click: 'assets/audio/sfx_click.wav',
      sample: 'assets/audio/sfx_sample.wav',
      drill: 'assets/audio/sfx_drill.wav',
      sonar: 'assets/audio/sfx_sonar.wav',
      tbm: 'assets/audio/sfx_tbm.wav',
      water: 'assets/audio/sfx_water.wav',
      bulkhead: 'assets/audio/sfx_bulkhead.wav',
      pump: 'assets/audio/sfx_pump.wav',
      quake: 'assets/audio/sfx_quake.wav',
      place: 'assets/audio/sfx_place.wav',
      alarm: 'assets/audio/sfx_alarm.wav',
      success: 'assets/audio/sfx_success.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34 * this.masterVolume, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }): void {
    this.audio.unlock();
    this.audio.playSfx(key, {
      volume: (opts?.volume ?? 0.75) * this.masterVolume,
      rate: opts?.rate ?? 1,
      jitter: opts?.jitter ?? 0.04,
      minGapMs: opts?.minGapMs ?? 70,
    });
  }

  toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  setVolume(norm: number): void {
    this.masterVolume = Math.max(0, Math.min(1, norm));
    this.audio.setBgmVolume(0.38 * this.masterVolume);
    this.audio.setSfxVolume(0.8 * this.masterVolume);
  }
}

export const sound = new SoundController();
