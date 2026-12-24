import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export class FabAudio {
  private audio: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private lastSpinBeep = 0;
  private lastEtchFizz = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'swf_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  public async preload(): Promise<void> {
    try {
      const res = await this.audio.load({
        cleanroom_bgm: 'assets/audio/cleanroom_bgm.mp3',
      });
      this.bgmLoaded = res.loaded.includes('cleanroom_bgm');
    } catch {
      this.bgmLoaded = false;
    }
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('cleanroom_bgm', { loop: true, volume: 0.35, fadeMs: 600 });
    }
  }

  public toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  private getCtx(): { ctx: AudioContext; out: GainNode } | null {
    if (this.audio.isMuted()) return null;
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || ctx.state !== 'running') return null;
    return { ctx, out };
  }

  public playClick(): void {
    const g = this.getCtx();
    if (!g) return;
    const now = g.ctx.currentTime;
    const osc = g.ctx.createOscillator();
    const gain = g.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.045);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(g.out);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playSpinTick(progress: number): void {
    const g = this.getCtx();
    if (!g) return;
    const now = g.ctx.currentTime;
    if (now - this.lastSpinBeep < 0.09) return;
    this.lastSpinBeep = now;
    const osc = g.ctx.createOscillator();
    const gain = g.ctx.createGain();
    osc.type = 'sine';
    const baseFreq = 240 + progress * 460;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.12, now + 0.08);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(g.out);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playAlignLock(): void {
    const g = this.getCtx();
    if (!g) return;
    const now = g.ctx.currentTime;
    [660, 990].forEach((freq, idx) => {
      const osc = g.ctx.createOscillator();
      const gain = g.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      gain.gain.setValueAtTime(0.16, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.14);
      osc.connect(gain);
      gain.connect(g.out);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.15);
    });
  }

  public playEuvFire(): void {
    const g = this.getCtx();
    if (!g) return;
    const now = g.ctx.currentTime;
    const osc1 = g.ctx.createOscillator();
    const osc2 = g.ctx.createOscillator();
    const gain = g.ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(220, now);
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.55);
    osc2.frequency.setValueAtTime(440, now);
    osc2.frequency.exponentialRampToValueAtTime(1760, now + 0.55);

    const filter = g.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 0.55);
    filter.Q.value = 3.0;

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(g.out);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.75);
    osc2.stop(now + 0.75);
  }

  public playEtchFizz(): void {
    const g = this.getCtx();
    if (!g) return;
    const now = g.ctx.currentTime;
    if (now - this.lastEtchFizz < 0.12) return;
    this.lastEtchFizz = now;

    const bufferSize = Math.floor(g.ctx.sampleRate * 0.1);
    const buffer = g.ctx.createBuffer(1, bufferSize, g.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.5;
    }
    const noise = g.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = g.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2600 + Math.random() * 1200;

    const gain = g.ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(g.out);
    noise.start(now);
  }

  public playNeutralize(perfect: boolean): void {
    const g = this.getCtx();
    if (!g) return;
    const now = g.ctx.currentTime;
    const notes = perfect ? [523.25, 659.25, 783.99, 1046.5] : [310, 230];
    notes.forEach((freq, i) => {
      const osc = g.ctx.createOscillator();
      const gain = g.ctx.createGain();
      osc.type = perfect ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(perfect ? 0.16 : 0.14, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.22);
      osc.connect(gain);
      gain.connect(g.out);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.24);
    });
  }

  public playIonZap(type: 'N' | 'P', correct: boolean): void {
    const g = this.getCtx();
    if (!g) return;
    const now = g.ctx.currentTime;
    const osc = g.ctx.createOscillator();
    const gain = g.ctx.createGain();
    if (!correct) {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.linearRampToValueAtTime(115, now + 0.18);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(g.out);
      osc.start(now);
      osc.stop(now + 0.21);
      return;
    }
    osc.type = 'sine';
    const startFreq = type === 'N' ? 880 : 620;
    const endFreq = type === 'N' ? 1320 : 930;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.09);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(g.out);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playDustZap(): void {
    const g = this.getCtx();
    if (!g) return;
    const now = g.ctx.currentTime;
    const osc = g.ctx.createOscillator();
    const gain = g.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.08);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(g.out);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playHepaSweep(): void {
    const g = this.getCtx();
    if (!g) return;
    const now = g.ctx.currentTime;
    const bufferSize = Math.floor(g.ctx.sampleRate * 0.45);
    const buffer = g.ctx.createBuffer(1, bufferSize, g.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = g.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = g.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(600, now + 0.45);
    filter.Q.value = 1.6;

    const gain = g.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(g.out);
    noise.start(now);
  }

  public playAlert(): void {
    const g = this.getCtx();
    if (!g) return;
    const now = g.ctx.currentTime;
    [520, 420].forEach((freq, idx) => {
      const osc = g.ctx.createOscillator();
      const gain = g.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.15, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.1);
      osc.connect(gain);
      gain.connect(g.out);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.11);
    });
  }

  public playYieldChime(passed: boolean): void {
    const g = this.getCtx();
    if (!g) return;
    const now = g.ctx.currentTime;
    const chord = passed ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [392, 349.23, 293.66];
    chord.forEach((freq, i) => {
      const osc = g.ctx.createOscillator();
      const gain = g.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.17, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.42);
      osc.connect(gain);
      gain.connect(g.out);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.45);
    });
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
