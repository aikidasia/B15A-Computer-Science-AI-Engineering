import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class OpsAudio {
  private audio: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'cipher_shield_fortress_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async initAndUnlock(): Promise<void> {
    await this.audio.unlock();
    if (!this.bgmLoaded) {
      this.bgmLoaded = true;
      await this.audio.load({
        bgm: 'assets/audio/bgm_cyber_ops.mp3',
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  toggleMute(): boolean {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    return next;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  private synth(fn: (ctx: AudioContext, dest: GainNode, now: number) => void): void {
    if (this.audio.isMuted()) return;
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || ctx.state !== 'running') return;
    try {
      fn(ctx, dest, ctx.currentTime);
    } catch {
      // Ignore WebAudio scheduling edge errors
    }
  }

  playClick(): void {
    this.synth((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(gain).connect(dest);
      osc.start(now);
      osc.stop(now + 0.07);
    });
  }

  playAlert(): void {
    this.synth((ctx, dest, now) => {
      for (let i = 0; i < 2; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.13;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520, t);
        osc.frequency.linearRampToValueAtTime(760, t + 0.09);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        osc.connect(gain).connect(dest);
        osc.start(t);
        osc.stop(t + 0.12);
      }
    });
  }

  playShieldSuccess(): void {
    this.synth((ctx, dest, now) => {
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.055;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.16, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain).connect(dest);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    });
  }

  playBanhammer(): void {
    this.synth((ctx, dest, now) => {
      // Heavy low impact thud
      const bass = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(175, now);
      bass.frequency.exponentialRampToValueAtTime(42, now + 0.24);
      bassGain.gain.setValueAtTime(0.42, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      bass.connect(bassGain).connect(dest);
      bass.start(now);
      bass.stop(now + 0.3);

      // Metallic clang overtone
      const clang = ctx.createOscillator();
      const clangGain = ctx.createGain();
      clang.type = 'square';
      clang.frequency.setValueAtTime(420, now);
      clang.frequency.exponentialRampToValueAtTime(210, now + 0.14);
      clangGain.gain.setValueAtTime(0.14, now);
      clangGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      clang.connect(clangGain).connect(dest);
      clang.start(now);
      clang.stop(now + 0.17);
    });
  }

  playTlsWarning(): void {
    this.synth((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(330, now + 0.11);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain).connect(dest);
      osc.start(now);
      osc.stop(now + 0.28);
    });
  }

  playBadgeUnlock(): void {
    this.synth((ctx, dest, now) => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.085;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(gain).connect(dest);
        osc.start(t);
        osc.stop(t + 0.34);
      });
    });
  }

  playBreach(): void {
    this.synth((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.32);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain).connect(dest);
      osc.start(now);
      osc.stop(now + 0.36);
    });
  }
}
