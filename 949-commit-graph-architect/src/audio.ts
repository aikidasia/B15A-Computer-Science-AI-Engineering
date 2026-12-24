import { createAudio } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'select'
  | 'commit'
  | 'test_run'
  | 'test_pass'
  | 'test_fail'
  | 'cherry_pick'
  | 'conflict'
  | 'merge'
  | 'release';

const audio = createAudio({
  bgmVolume: 0.28,
  sfxVolume: 0.65,
  muteStorageKey: 'cga_muted',
  defaultSfxMinGapMs: 45,
});

let loaded = false;
let bgmStarted = false;

export async function initAudio(): Promise<void> {
  if (loaded) return;
  loaded = true;
  await audio.load({
    bgm: 'assets/audio/bgm_workspace.mp3',
    select: 'assets/audio/sfx_select.wav',
    commit: 'assets/audio/sfx_commit.wav',
    test_run: 'assets/audio/sfx_test_run.wav',
    test_pass: 'assets/audio/sfx_test_pass.wav',
    test_fail: 'assets/audio/sfx_test_fail.wav',
    cherry_pick: 'assets/audio/sfx_cherry_pick.wav',
    conflict: 'assets/audio/sfx_conflict.wav',
    merge: 'assets/audio/sfx_merge.wav',
    release: 'assets/audio/sfx_release.wav',
  });
}

export function unlockAndStartBgm(): void {
  audio.unlock();
  if (!bgmStarted) {
    bgmStarted = true;
    audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
  }
}

export function playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
  audio.playSfx(key, opts);
}

export function toggleMute(): boolean {
  return audio.toggleMute();
}

export function isMuted(): boolean {
  return audio.isMuted();
}
