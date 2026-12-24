import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export class FlightAudio {
  private audio: AudioManager;
  private loaded = false;
  private synthStarted = false;
  private rotorOsc1: OscillatorNode | null = null;
  private rotorOsc2: OscillatorNode | null = null;
  private rotorGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'quadrotor_flight_lab_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_flight_lab.mp3',
      click: 'assets/audio/sfx_click.wav',
      wire: 'assets/audio/sfx_wire.wav',
      balanced: 'assets/audio/sfx_balanced.wav',
      collision: 'assets/audio/sfx_collision.wav',
      rewind: 'assets/audio/sfx_rewind.wav',
      pickup: 'assets/audio/sfx_pickup.wav',
      success: 'assets/audio/sfx_success.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    this.ensureContinuousSynths();
  }

  private ensureContinuousSynths(): void {
    if (this.synthStarted) return;
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain) return;
    this.synthStarted = true;

    try {
      // Rotor whirring twin sawtooth/triangle through lowpass filter
      const rFilter = ctx.createBiquadFilter();
      rFilter.type = 'lowpass';
      rFilter.frequency.value = 360;

      const rGain = ctx.createGain();
      rGain.gain.value = 0.0001;

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = 88;

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 176;

      osc1.connect(rFilter);
      osc2.connect(rFilter);
      rFilter.connect(rGain);
      rGain.connect(sfxGain);

      osc1.start();
      osc2.start();

      this.rotorOsc1 = osc1;
      this.rotorOsc2 = osc2;
      this.rotorGain = rGain;

      // Wind whoosh filtered noise
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;

      const wFilter = ctx.createBiquadFilter();
      wFilter.type = 'bandpass';
      wFilter.frequency.value = 320;
      wFilter.Q.value = 1.6;

      const wGain = ctx.createGain();
      wGain.gain.value = 0.0001;

      noise.connect(wFilter);
      wFilter.connect(wGain);
      wGain.connect(sfxGain);
      noise.start();

      this.windFilter = wFilter;
      this.windGain = wGain;
    } catch {
      // Ignore Web Audio graph errors in restricted headless environments
    }
  }

  public updateTelemetrySound(avgThrottle: number, windMag: number, active: boolean): void {
    const ctx = this.audio.context;
    if (!ctx || !this.rotorGain || !this.rotorOsc1 || !this.rotorOsc2) return;

    const now = ctx.currentTime;
    const targetRotorGain = active ? Math.min(0.11, 0.012 + avgThrottle * 0.095) : 0.0001;
    const baseFreq = 68 + avgThrottle * 145;

    this.rotorGain.gain.setTargetAtTime(targetRotorGain, now, 0.06);
    this.rotorOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.rotorOsc2.frequency.setTargetAtTime(baseFreq * 2.02, now, 0.05);

    if (this.windGain && this.windFilter) {
      const windNorm = Math.min(1, windMag / 160);
      const targetWindGain = active && windNorm > 0.05 ? windNorm * 0.14 : 0.0001;
      this.windGain.gain.setTargetAtTime(targetWindGain, now, 0.08);
      this.windFilter.frequency.setTargetAtTime(240 + windNorm * 480, now, 0.08);
    }
  }

  public playClick(): void {
    this.audio.playSfx('click', { volume: 0.55 });
  }

  public playWireToggle(): void {
    this.audio.playSfx('wire', { volume: 0.7, jitter: 0.05 });
  }

  public playBalanced(): void {
    this.audio.playSfx('balanced', { volume: 0.75 });
  }

  public playCollision(hard: boolean): void {
    this.audio.playSfx('collision', { volume: hard ? 0.85 : 0.4, rate: hard ? 0.92 : 1.15 });
  }

  public playRewind(): void {
    this.audio.playSfx('rewind', { volume: 0.65, minGapMs: 260 });
  }

  public playPickup(): void {
    this.audio.playSfx('pickup', { volume: 0.75 });
  }

  public playSuccess(): void {
    this.audio.playSfx('success', { volume: 0.85 });
  }

  public toggleMute(): boolean {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    return next;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
