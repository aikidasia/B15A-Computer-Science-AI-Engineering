import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import type { EraId } from '../types';

export class SwitchyardAudio {
  private mgr: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.55,
      muteStorageKey: 'silicon_switchyard_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async initAssets(): Promise<void> {
    if (this.bgmLoaded) return;
    try {
      const res = await this.mgr.load({ bgm: 'assets/audio/bgm_switchyard.mp3' });
      this.bgmLoaded = res.loaded.includes('bgm');
    } catch {
      this.bgmLoaded = false;
    }
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 900 });
    }
  }

  toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    if (!muted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  /** Synthesize era-authentic SFX directly on AudioManager's context -> sfxGain */
  private getOut(): { ctx: AudioContext; gain: GainNode } | null {
    if (this.mgr.isMuted()) return null;
    const ctx = this.mgr.context;
    const gain = this.mgr.sfxGain;
    if (!ctx || !gain || ctx.state !== 'running') return null;
    return { ctx, gain };
  }

  playPlace(era: EraId): void {
    const out = this.getOut();
    if (!out) return;
    const { ctx, gain } = out;
    const now = ctx.currentTime;

    if (era === 'relay') {
      // Heavy mechanical thump + brass snap
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.08);
      env.gain.setValueAtTime(0.32, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(env).connect(gain);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (era === 'tube') {
      // Warm glass socket clink
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.09);
      env.gain.setValueAtTime(0.24, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(env).connect(gain);
      osc.start(now);
      osc.stop(now + 0.12);
    } else {
      // Crisp silicon microchip snap
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.045);
      env.gain.setValueAtTime(0.2, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(env).connect(gain);
      osc.start(now);
      osc.stop(now + 0.06);
    }
  }

  playWireSnap(): void {
    const out = this.getOut();
    if (!out) return;
    const { ctx, gain } = out;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.05);
    env.gain.setValueAtTime(0.22, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(env).connect(gain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playErase(): void {
    const out = this.getOut();
    if (!out) return;
    const { ctx, gain } = out;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.07);
    env.gain.setValueAtTime(0.14, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(env).connect(gain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playSwitchTick(era: EraId, on: boolean): void {
    const out = this.getOut();
    if (!out) return;
    const { ctx, gain } = out;
    const now = ctx.currentTime;

    if (era === 'relay') {
      // Iconic mechanical relay clack
      const bufLen = Math.floor(ctx.sampleRate * 0.035);
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        const decay = Math.exp(-i / (bufLen * 0.25));
        data[i] = (Math.random() * 2 - 1) * decay;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = on ? 1600 : 1100;
      filter.Q.value = 3.2;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.42, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      noise.connect(filter).connect(env).connect(gain);
      noise.start(now);
    } else if (era === 'tube') {
      // Warm glass tube harmonic hum pulse
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(on ? 330 : 247, now);
      env.gain.setValueAtTime(0.16, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(env).connect(gain);
      osc.start(now);
      osc.stop(now + 0.09);
    } else {
      // Ultra-crisp silicon logic chirp
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(on ? 1240 : 920, now);
      env.gain.setValueAtTime(0.13, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(env).connect(gain);
      osc.start(now);
      osc.stop(now + 0.04);
    }
  }

  playRowPass(): void {
    const out = this.getOut();
    if (!out) return;
    const { ctx, gain } = out;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880, now + 0.055);
    env.gain.setValueAtTime(0.18, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(env).connect(gain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playError(): void {
    const out = this.getOut();
    if (!out) return;
    const { ctx, gain } = out;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.linearRampToValueAtTime(145, now + 0.18);
    env.gain.setValueAtTime(0.18, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(env).connect(gain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playVictory(): void {
    const out = this.getOut();
    if (!out) return;
    const { ctx, gain } = out;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      env.gain.setValueAtTime(0.22, t);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(env).connect(gain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }
}
