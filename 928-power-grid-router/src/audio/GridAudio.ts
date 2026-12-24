import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class GridAudio {
  public readonly manager: AudioManager;
  private humOsc1: OscillatorNode | null = null;
  private humOsc2: OscillatorNode | null = null;
  private humFilter: BiquadFilterNode | null = null;
  private humGain: GainNode | null = null;
  private bgmStarted = false;
  private loaded = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'pgr_muted_v1',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load({
        bgm: 'assets/audio/bgm_grid.mp3',
        connect: 'assets/audio/sfx_connect.wav',
        disconnect: 'assets/audio/sfx_disconnect.wav',
        coil: 'assets/audio/sfx_coil_tick.wav',
        phase: 'assets/audio/sfx_phase_click.wav',
        surge: 'assets/audio/sfx_surge_alarm.wav',
        win: 'assets/audio/sfx_contract_win.wav',
        upgrade: 'assets/audio/sfx_upgrade.wav',
        overload: 'assets/audio/sfx_overload.wav',
      });
    } catch {
      // Non-fatal in headless environments
    }
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
      this.ensureTransformerHum();
    }
  }

  private ensureTransformerHum(): void {
    if (this.humOsc1 || !this.manager.context || !this.manager.sfxGain) return;
    try {
      const ctx = this.manager.context;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc1.frequency.value = 60;
      osc2.type = 'triangle';
      osc2.frequency.value = 120;

      filter.type = 'lowpass';
      filter.frequency.value = 220;
      filter.Q.value = 2.4;

      gain.gain.value = 0.0001;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.manager.sfxGain);

      osc1.start();
      osc2.start();

      this.humOsc1 = osc1;
      this.humOsc2 = osc2;
      this.humFilter = filter;
      this.humGain = gain;
    } catch {
      // Ignore if AudioContext unavailable
    }
  }

  /** Modulate dynamic transformer hum based on peak temperature (0..100) and grid load */
  public updateTransformerHum(maxTemp: number, energized: boolean): void {
    if (!this.humGain || !this.humOsc1 || !this.humOsc2 || !this.humFilter || !this.manager.context) {
      return;
    }
    const now = this.manager.context.currentTime;
    const t = Math.max(0, Math.min(1, maxTemp / 100));
    const targetGain = energized ? 0.018 + t * t * 0.16 : 0.0001;
    const baseFreq = 60 + t * 48; // 60 Hz normal -> up to 108 Hz strained hum
    this.humGain.gain.setTargetAtTime(targetGain, now, 0.12);
    this.humOsc1.frequency.setTargetAtTime(baseFreq, now, 0.12);
    this.humOsc2.frequency.setTargetAtTime(baseFreq * 2, now, 0.12);
    this.humFilter.frequency.setTargetAtTime(200 + t * 900, now, 0.12);
  }

  public play(key: 'connect' | 'disconnect' | 'coil' | 'phase' | 'surge' | 'win' | 'upgrade' | 'overload'): void {
    this.manager.unlock();
    this.manager.playSfx(key, { jitter: 0.04 });
  }

  public toggleMute(): boolean {
    this.manager.toggleMute();
    return this.manager.isMuted();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
