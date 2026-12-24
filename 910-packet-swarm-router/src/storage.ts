import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { SavedProgress } from './types';

const SAVE_KEY = 'packet_swarm_progress_v1';

const DEFAULT_PROGRESS: SavedProgress = {
  schemaVersion: 1,
  unlockedLevel: 1,
  highScore: 0,
  bestScores: {},
  tutorialCompleted: false,
};

export async function loadProgress(): Promise<SavedProgress> {
  try {
    const raw = await loadState<Partial<SavedProgress>>(SAVE_KEY, DEFAULT_PROGRESS);
    if (!raw || typeof raw !== 'object') {
      return { ...DEFAULT_PROGRESS, bestScores: {} };
    }
    return {
      schemaVersion: 1,
      unlockedLevel:
        typeof raw.unlockedLevel === 'number' && Number.isFinite(raw.unlockedLevel)
          ? Math.max(1, Math.min(3, Math.floor(raw.unlockedLevel)))
          : 1,
      highScore:
        typeof raw.highScore === 'number' && Number.isFinite(raw.highScore)
          ? Math.max(0, Math.floor(raw.highScore))
          : 0,
      bestScores:
        raw.bestScores && typeof raw.bestScores === 'object' ? { ...raw.bestScores } : {},
      tutorialCompleted: Boolean(raw.tutorialCompleted),
    };
  } catch {
    return { ...DEFAULT_PROGRESS, bestScores: {} };
  }
}

export async function saveProgress(progress: SavedProgress): Promise<void> {
  try {
    await saveState(SAVE_KEY, progress);
  } catch {
    // Ignore storage failures gracefully
  }
}
