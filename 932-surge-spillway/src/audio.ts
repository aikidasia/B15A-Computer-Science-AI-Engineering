import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export class HydraulicsAudio {
  private audio: AudioManager;
  private loaded = false;
  private unlocked = false;
  private bgmStarted = false;

  // Continuous procedural synth nodes attached to audio.sfxGain
  private waterGain: GainNode | null = null;
  private waterFilter: BiquadFilterNode | null = null;
  private turbineOsc: OscillatorNode | null = null;
  private turbineGain: GainNode | null = null;
  private ambientStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'surge_spillway_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_hydraulics.mp3',
      click: 'assets/audio/sfx_click.wav',
      gate: 'assets/audio/sfx_gate_slide.wav',
      alarm: 'assets/audio/sfx_alarm.wav',
      crack: 'assets/audio/sfx_crack.wav',
      fanfare: 'assets/audio/sfx_fanfare.wav',
    });
  }

  unlock(): void {
    if (!this.unlocked) {
      this.unlocked = true;
      void this.audio.unlock();
      this.initContinuousLoops();
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    }
  }

  private initContinuousLoops(): void {
    if (this.ambientStarted) return;
    const ctx = this.audio.context;
    const bus = this.audio.sfxGain;
    if (!ctx || !bus) return;
    this.ambientStarted = true;

    // 1. Rushing spillway water: looped filtered pink-ish noise
    const bufLen = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.06 * white) / 1.06;
      data[i] = last * 3.2;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;
    noiseSrc.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.7;

    const waterGain = ctx.createGain();
    waterGain.gain.value = 0.0;

    noiseSrc.connect(filter);
    filter.connect(waterGain);
    waterGain.connect(bus);
    noiseSrc.start();

    this.waterFilter = filter;
    this.waterGain = waterGain;

    // 2. Hydroelectric turbine hum: gentle warm triangle/sine hum
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 72;

    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 220;

    const turbineGain = ctx.createGain();
    turbineGain.gain.value = 0.0;

    osc.connect(humFilter);
    humFilter.connect(turbineGain);
    turbineGain.connect(bus);
    osc.start();

    this.turbineOsc = osc;
    this.turbineGain = turbineGain;
  }

  /** Modulates continuous water rush & turbine hum smoothly based on simulation flow. */
  updateAmbient(spillwayFlowM3s: number, powerMW: number, active: boolean): void {
    if (!this.ambientStarted || !this.audio.context) return;
    const now = this.audio.context.currentTime;

    const waterNorm = active ? Math.min(1, spillwayFlowM3s / 950) : 0;
    const targetWaterGain = waterNorm > 0.02 ? 0.03 + waterNorm * 0.24 : 0;
    const targetWaterFreq = 340 + waterNorm * 820;

    if (this.waterGain && this.waterFilter) {
      this.waterGain.gain.setTargetAtTime(targetWaterGain, now, 0.12);
      this.waterFilter.frequency.setTargetAtTime(targetWaterFreq, now, 0.12);
    }

    const powerNorm = active ? Math.min(1, powerMW / 160) : 0;
    const targetTurbineGain = powerNorm > 0.04 ? 0.015 + powerNorm * 0.08 : 0;
    const targetTurbineFreq = 64 + powerNorm * 52;

    if (this.turbineGain && this.turbineOsc) {
      this.turbineGain.gain.setTargetAtTime(targetTurbineGain, now, 0.15);
      this.turbineOsc.frequency.setTargetAtTime(targetTurbineFreq, now, 0.15);
    }
  }

  playClick(): void {
    this.audio.playSfx('click', { volume: 0.55, jitter: 0.04, minGapMs: 40 });
  }

  playGateSlide(): void {
    this.audio.playSfx('gate', { volume: 0.42, jitter: 0.06, minGapMs: 180 });
  }

  playAlarm(): void {
    this.audio.playSfx('alarm', { volume: 0.5, minGapMs: 1200 });
  }

  playCrack(): void {
    this.audio.playSfx('crack', { volume: 0.72, jitter: 0.08, minGapMs: 900 });
  }

  playFanfare(): void {
    this.audio.playSfx('fanfare', { volume: 0.78, minGapMs: 500 });
  }

  toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
