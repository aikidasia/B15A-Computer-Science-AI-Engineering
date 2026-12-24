import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private unlocked = false;
  private rumbleNode: AudioBufferSourceNode | null = null;
  private rumbleGain: GainNode | null = null;
  private rumbleBuffer: AudioBuffer | null = null;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.68,
      muteStorageKey: 'seismic_skyline_mute',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_blueprint.mp3',
      place_rebar: 'assets/audio/place_rebar.wav',
      place_isolator: 'assets/audio/place_isolator.wav',
      place_tmd: 'assets/audio/place_tmd.wav',
      remove: 'assets/audio/remove.wav',
      ui_click: 'assets/audio/ui_click.wav',
      quake_rumble: 'assets/audio/quake_rumble.wav',
      warning_chime: 'assets/audio/warning_chime.wav',
      crack_snap: 'assets/audio/crack_snap.wav',
      success_chime: 'assets/audio/success_chime.wav',
    });
  }

  unlockAndPlayBgm(): void {
    this.audio.unlock();
    if (!this.unlocked) {
      this.unlocked = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playSfx(
    key:
      | 'place_rebar'
      | 'place_isolator'
      | 'place_tmd'
      | 'remove'
      | 'ui_click'
      | 'warning_chime'
      | 'crack_snap'
      | 'success_chime',
    opts?: { volume?: number; rate?: number; jitter?: number }
  ): void {
    this.audio.unlock();
    this.audio.playSfx(key, opts);
  }

  async startQuakeRumble(): Promise<void> {
    this.audio.unlock();
    this.stopQuakeRumble();
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain) return;

    try {
      if (!this.rumbleBuffer) {
        const res = await fetch('assets/audio/quake_rumble.wav');
        const arr = await res.arrayBuffer();
        this.rumbleBuffer = await ctx.decodeAudioData(arr);
      }
      const src = ctx.createBufferSource();
      src.buffer = this.rumbleBuffer;
      src.loop = true;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 0.4);
      src.connect(gain);
      gain.connect(sfxGain);
      src.start();
      this.rumbleNode = src;
      this.rumbleGain = gain;
    } catch {
      // Fallback to one-shot sfx if decode fails
      this.audio.playSfx('quake_rumble', { volume: 0.5 });
    }
  }

  setRumbleIntensity(level01: number): void {
    const ctx = this.audio.context;
    if (!ctx || !this.rumbleGain) return;
    const target = 0.08 + Math.max(0, Math.min(1, level01)) * 0.65;
    this.rumbleGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  }

  stopQuakeRumble(): void {
    if (this.rumbleNode) {
      try {
        this.rumbleNode.stop();
        this.rumbleNode.disconnect();
      } catch {
        // ignore
      }
      this.rumbleNode = null;
    }
    if (this.rumbleGain) {
      try {
        this.rumbleGain.disconnect();
      } catch {
        // ignore
      }
      this.rumbleGain = null;
    }
  }

  toggleMute(): boolean {
    this.audio.unlock();
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
