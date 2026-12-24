import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'optimal'
  | 'feather'
  | 'storm'
  | 'alarm'
  | 'unlock';

export class WindAudio {
  private audio: AudioManager;
  private loaded = false;
  private windNodeStarted = false;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private whooshGain: GainNode | null = null;
  private whooshFilter: BiquadFilterNode | null = null;
  private lastBladePassSector = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'windblade_muted',
      defaultSfxMinGapMs: 70,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/coastal_bgm.mp3',
      click: 'assets/audio/ui_click.wav',
      optimal: 'assets/audio/optimal_chime.wav',
      feather: 'assets/audio/feather_engage.wav',
      storm: 'assets/audio/storm_warn.wav',
      alarm: 'assets/audio/gearbox_alarm.wav',
      unlock: 'assets/audio/site_unlock.wav',
    });
  }

  unlockAndStart(): void {
    this.audio.unlock();
    this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    this.initAmbientWindSynth();
  }

  private initAmbientWindSynth(): void {
    if (this.windNodeStarted) return;
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain) return;

    this.windNodeStarted = true;

    // Generate 2-second loopable pink-ish noise buffer for coastal wind & blade whoosh
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.03) * 0.9;
    }

    // Coastal breeze layer
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.4;

    const windGain = ctx.createGain();
    windGain.gain.value = 0.04;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(sfxGain);
    windSrc.start();

    // Blade whoosh layer (modulated as each of the 3 blades passes the tower)
    const whooshSrc = ctx.createBufferSource();
    whooshSrc.buffer = noiseBuffer;
    whooshSrc.loop = true;

    const whooshFilter = ctx.createBiquadFilter();
    whooshFilter.type = 'lowpass';
    whooshFilter.frequency.value = 260;

    const whooshGain = ctx.createGain();
    whooshGain.gain.value = 0.0;

    whooshSrc.connect(whooshFilter);
    whooshFilter.connect(whooshGain);
    whooshGain.connect(sfxGain);
    whooshSrc.start();

    this.windFilter = windFilter;
    this.windGain = windGain;
    this.whooshFilter = whooshFilter;
    this.whooshGain = whooshGain;
  }

  updateAmbience(windSpeed: number, rpm: number, rotorAngleRad: number, isPlaying: boolean): void {
    const ctx = this.audio.context;
    if (!ctx || !this.windGain || !this.windFilter || !this.whooshGain || !this.whooshFilter) return;

    const now = ctx.currentTime;
    const windNorm = Math.max(0, Math.min(1, (windSpeed - 3) / 26));
    const targetWindVol = isPlaying ? 0.03 + windNorm * 0.16 : 0.025;
    const targetWindFreq = 260 + windNorm * 950;

    this.windGain.gain.setTargetAtTime(targetWindVol, now, 0.15);
    this.windFilter.frequency.setTargetAtTime(targetWindFreq, now, 0.15);

    // Trigger soft blade-passing whoosh pulse 3 times per revolution
    const sector = Math.floor(((rotorAngleRad % (Math.PI * 2)) / (Math.PI * 2)) * 3);
    if (isPlaying && rpm > 2.5 && sector !== this.lastBladePassSector) {
      this.lastBladePassSector = sector;
      const rpmNorm = Math.max(0, Math.min(1, rpm / 24));
      const peak = 0.03 + rpmNorm * 0.13;
      this.whooshFilter.frequency.setTargetAtTime(190 + rpmNorm * 320, now, 0.04);
      this.whooshGain.gain.cancelScheduledValues(now);
      this.whooshGain.gain.setValueAtTime(0.005, now);
      this.whooshGain.gain.linearRampToValueAtTime(peak, now + 0.06);
      this.whooshGain.gain.exponentialRampToValueAtTime(0.004, now + 0.28);
    } else if (!isPlaying || rpm <= 2.5) {
      this.whooshGain.gain.setTargetAtTime(0.0, now, 0.1);
    }
  }

  playSfx(key: SfxKey, volume = 0.8): void {
    this.audio.playSfx(key, { volume, jitter: 0.04 });
  }

  toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
