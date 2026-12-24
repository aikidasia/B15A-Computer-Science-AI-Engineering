import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'syntax_to_silicon_mute',
      defaultSfxMinGapMs: 40,
    });
  }

  public async initAndUnlock(): Promise<void> {
    this.audio.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.audio.load({
        bgm: 'assets/audio/bgm_silicon.mp3',
        snap: 'assets/audio/snap.wav',
        coin: 'assets/audio/coin_chime.wav',
        optimize: 'assets/audio/optimize_whoosh.wav',
        timeout: 'assets/audio/timeout_buzz.wav',
        tick: 'assets/audio/step_tick.wav',
        click: 'assets/audio/click.wav',
        victory: 'assets/audio/victory.wav',
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.26, fadeMs: 600 });
    }
  }

  public playSnap(): void {
    this.audio.playSfx('snap', { volume: 0.7, jitter: 0.05 });
  }

  public playCoin(): void {
    this.audio.playSfx('coin', { volume: 0.8 });
  }

  public playOptimize(): void {
    this.audio.playSfx('optimize', { volume: 0.85 });
  }

  public playTimeout(): void {
    this.audio.playSfx('timeout', { volume: 0.75 });
  }

  public playTick(): void {
    this.audio.playSfx('tick', { volume: 0.45, jitter: 0.04 });
  }

  public playClick(): void {
    this.audio.playSfx('click', { volume: 0.45 });
  }

  public playVictory(): void {
    this.audio.playSfx('victory', { volume: 0.8 });
  }

  public toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
