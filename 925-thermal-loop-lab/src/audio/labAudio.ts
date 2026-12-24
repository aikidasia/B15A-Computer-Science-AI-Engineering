import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class LabAudio {
  private audio: AudioManager;
  private loaded = false;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private fanNode: AudioBufferSourceNode | null = null;
  private fanFilter: BiquadFilterNode | null = null;
  private fanGain: GainNode | null = null;
  private humStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      defaultSfxMinGapMs: 70,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_lab.mp3',
      click: 'assets/audio/sfx_click.wav',
      chime: 'assets/audio/sfx_chime.wav',
      sizzle: 'assets/audio/sfx_sizzle.wav',
      valve: 'assets/audio/sfx_valve_hiss.wav',
      alert: 'assets/audio/sfx_alert.wav',
      pop: 'assets/audio/sfx_spirit_pop.wav',
      wave: 'assets/audio/sfx_wave.wav',
      upgrade: 'assets/audio/sfx_upgrade.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    this.startAmbientLoop();
  }

  private startAmbientLoop(): void {
    if (this.humStarted) return;
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain) return;
    this.humStarted = true;

    try {
      // Soft compressor low hum
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = 68;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      const gain = ctx.createGain();
      gain.gain.value = 0.02;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(sfxGain);
      osc.start();
      this.humOsc = osc;
      this.humGain = gain;

      // Soft fan air whoosh (looping filtered white noise)
      const bufSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.4;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 420;
      bp.Q.value = 0.9;
      const fGain = ctx.createGain();
      fGain.gain.value = 0.015;
      noise.connect(bp);
      bp.connect(fGain);
      fGain.connect(sfxGain);
      noise.start();
      this.fanNode = noise;
      this.fanFilter = bp;
      this.fanGain = fGain;
    } catch {
      // Non-fatal if AudioContext unavailable
    }
  }

  public updateMachineAmbience(compPct: number, avgFanPct: number, active: boolean): void {
    const ctx = this.audio.context;
    if (!ctx || !this.humOsc || !this.humGain || !this.fanGain || !this.fanFilter) return;
    const now = ctx.currentTime;
    const targetHumFreq = 52 + (compPct / 100) * 62;
    const targetHumVol = active ? 0.014 + (compPct / 100) * 0.028 : 0.004;
    const targetFanVol = active ? 0.008 + (avgFanPct / 100) * 0.028 : 0.002;
    const targetFanFreq = 280 + (avgFanPct / 100) * 520;

    this.humOsc.frequency.setTargetAtTime(targetHumFreq, now, 0.12);
    this.humGain.gain.setTargetAtTime(targetHumVol, now, 0.12);
    this.fanGain.gain.setTargetAtTime(targetFanVol, now, 0.12);
    this.fanFilter.frequency.setTargetAtTime(targetFanFreq, now, 0.12);
  }

  public playSfx(
    key: 'click' | 'chime' | 'sizzle' | 'valve' | 'alert' | 'pop' | 'wave' | 'upgrade',
    opts?: { volume?: number; rate?: number; minGapMs?: number }
  ): void {
    this.audio.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public dispose(): void {
    try {
      this.humOsc?.stop();
      this.fanNode?.stop();
    } catch {
      // ignore
    }
    this.audio.dispose();
  }
}
