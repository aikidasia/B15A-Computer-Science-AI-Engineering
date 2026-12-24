import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { SaveData } from '../types';

const SAVE_KEY = 'silicon_switchyard_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedLevel: 1,
  levelStars: {},
  levelBestScore: {},
  seenConcepts: [],
  tutorialCompleted: false,
  totalScore: 0,
};

export async function hydrateSave(): Promise<SaveData> {
  try {
    const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== 'object') {
      return structuredClone(DEFAULT_SAVE);
    }
    return {
      schemaVersion: 1,
      unlockedLevel:
        typeof raw.unlockedLevel === 'number' && Number.isFinite(raw.unlockedLevel) && raw.unlockedLevel >= 1
          ? Math.min(8, Math.floor(raw.unlockedLevel))
          : 1,
      levelStars: raw.levelStars && typeof raw.levelStars === 'object' ? { ...raw.levelStars } : {},
      levelBestScore: raw.levelBestScore && typeof raw.levelBestScore === 'object' ? { ...raw.levelBestScore } : {},
      seenConcepts: Array.isArray(raw.seenConcepts) ? [...raw.seenConcepts] : [],
      tutorialCompleted: Boolean(raw.tutorialCompleted),
      totalScore: typeof raw.totalScore === 'number' && Number.isFinite(raw.totalScore) ? raw.totalScore : 0,
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export async function persistSave(data: SaveData): Promise<void> {
  try {
    await saveState(SAVE_KEY, data);
  } catch {
    // Non-fatal fallback
  }
}

export function attachAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(() => getSnapshot(), { key: SAVE_KEY, intervalMs: 15000 });
}
