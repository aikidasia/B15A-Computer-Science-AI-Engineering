import { createAudio } from '@pillowfort/web-kit/audio';

export class LabAudio {
  private audio = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.72,
    muteStorageKey: 'bridge_resonance_lab_muted',
    defaultSfxMinGapMs: 45,
  });

  private loaded = false;
  private unlocked = false;
  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private windBuffer: AudioBuffer | null = null;
  private lastAlarmMs = 0;

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_lab.mp3',
      click: 'assets/audio/sfx_click.wav',
      slider: 'assets/audio/sfx_slider.wav',
      vent: 'assets/audio/sfx_vent.wav',
      damper: 'assets/audio/sfx_damper.wav',
      alarm: 'assets/audio/sfx_alarm.wav',
      success: 'assets/audio/sfx_success.wav',
      fail: 'assets/audio/sfx_fail.wav',
    });
  }

  public unlockAndStart(): void {
    this.audio.unlock();
    if (!this.unlocked) {
      this.unlocked = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
      void this.startWindAmbience();
    }
  }

  private async startWindAmbience(): Promise<void> {
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain || this.windSource) return;

    try {
      if (!this.windBuffer) {
        const resp = await fetch('assets/audio/sfx_wind_loop.wav');
        const arr = await resp.arrayBuffer();
        this.windBuffer = await ctx.decodeAudioData(arr);
      }
      const src = ctx.createBufferSource();
      src.buffer = this.windBuffer;
      src.loop = true;

      const gain = ctx.createGain();
      gain.gain.value = 0.08;

      src.connect(gain);
      gain.connect(sfxGain);
      src.start();

      this.windSource = src;
      this.windGain = gain;
    } catch {
      // Ignore if audio decoding fails in headless mode
    }
  }

  public updateWind(windMph: number, active: boolean): void {
    if (!this.windGain || !this.windSource || !this.audio.context) return;
    const targetGain = active ? Math.min(0.28, 0.05 + (windMph / 95) * 0.22) : 0.04;
    const targetRate = 0.78 + (windMph / 95) * 0.55;
    const now = this.audio.context.currentTime;
    this.windGain.gain.setTargetAtTime(targetGain, now, 0.15);
    this.windSource.playbackRate.setTargetAtTime(targetRate, now, 0.15);
  }

  public playClick(): void {
    this.audio.playSfx('click', { volume: 0.55, jitter: 0.04 });
  }

  public playSlider(): void {
    this.audio.playSfx('slider', { volume: 0.32, jitter: 0.06, minGapMs: 65 });
  }

  public playVent(): void {
    this.audio.playSfx('vent', { volume: 0.5, jitter: 0.05, minGapMs: 160 });
  }

  public playDamper(): void {
    this.audio.playSfx('damper', { volume: 0.52, jitter: 0.05, minGapMs: 160 });
  }

  public playAlarmPulse(): void {
    const now = performance.now();
    if (now - this.lastAlarmMs < 1350) return;
    this.lastAlarmMs = now;
    this.audio.playSfx('alarm', { volume: 0.42 });
  }

  public playSuccess(): void {
    this.audio.playSfx('success', { volume: 0.75 });
  }

  public playFail(): void {
    this.audio.playSfx('fail', { volume: 0.8 });
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
