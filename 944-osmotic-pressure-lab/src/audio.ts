import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'optimal'
  | 'valve'
  | 'toggle'
  | 'backwash'
  | 'alert'
  | 'ui'
  | 'complete';

export class LabAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private humFilter: BiquadFilterNode | null = null;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.65,
      muteStorageKey: 'osmotic_lab_muted',
      defaultSfxMinGapMs: 70,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load({
        bgm: 'assets/audio/lab_ambient.mp3',
        optimal: 'assets/audio/sfx_optimal.wav',
        valve: 'assets/audio/sfx_valve.wav',
        toggle: 'assets/audio/sfx_toggle.wav',
        backwash: 'assets/audio/sfx_backwash.wav',
        alert: 'assets/audio/sfx_alert.wav',
        ui: 'assets/audio/sfx_ui.wav',
        complete: 'assets/audio/sfx_complete.wav',
      });
    } catch {
      // Non-fatal in headless environments
    }
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
    this.ensurePumpHum();
  }

  private ensurePumpHum(): void {
    if (this.humOsc || !this.audio.context || !this.audio.sfxGain) return;
    try {
      const ctx = this.audio.context;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 65;
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      gain.gain.value = 0.0;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.audio.sfxGain);
      osc.start();
      this.humOsc = osc;
      this.humFilter = filter;
      this.humGain = gain;
    } catch {
      // Ignore if audio context is unavailable
    }
  }

  public updatePumpHum(pressureBar: number, valvePct: number, active: boolean): void {
    if (!this.humOsc || !this.humGain || !this.audio.context) return;
    const now = this.audio.context.currentTime;
    const intensity = active && valvePct > 2 ? Math.min(1, pressureBar / 70) : 0;
    const targetGain = intensity > 0.02 ? 0.015 + intensity * 0.045 : 0;
    const targetFreq = 58 + intensity * 72;
    this.humGain.gain.setTargetAtTime(targetGain, now, 0.12);
    this.humOsc.frequency.setTargetAtTime(targetFreq, now, 0.12);
    if (this.humFilter) {
      this.humFilter.frequency.setTargetAtTime(140 + intensity * 220, now, 0.12);
    }
  }

  public playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; minGapMs?: number }): void {
    this.audio.unlock();
    this.audio.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public dispose(): void {
    try {
      this.humOsc?.stop();
      this.humOsc?.disconnect();
    } catch {
      // Ignore
    }
    this.humOsc = null;
    this.humGain = null;
    this.humFilter = null;
    this.audio.dispose();
  }
}
