import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { SaveData } from './types';

const SAVE_KEY = 'aww_progress_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  tutorialSeen: false,
  unlockedStageIndex: 0,
  completedStages: [],
  bestScore: 0,
  seenConcepts: [],
};

export async function hydrateSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE, completedStages: [], seenConcepts: [] };
  }
  return {
    schemaVersion: 1,
    tutorialSeen: Boolean(raw.tutorialSeen),
    unlockedStageIndex: Number.isFinite(raw.unlockedStageIndex)
      ? Math.max(0, Math.min(5, Math.floor(raw.unlockedStageIndex as number)))
      : 0,
    completedStages: Array.isArray(raw.completedStages)
      ? raw.completedStages.filter((x): x is string => typeof x === 'string')
      : [],
    bestScore: Number.isFinite(raw.bestScore) ? Math.max(0, raw.bestScore as number) : 0,
    seenConcepts: Array.isArray(raw.seenConcepts)
      ? raw.seenConcepts.filter((x): x is string => typeof x === 'string')
      : [],
  };
}

export async function persistSave(data: SaveData): Promise<void> {
  try {
    await saveState(SAVE_KEY, data);
  } catch {
    // Non-fatal in sandboxed contexts
  }
}

export function attachAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(() => getSnapshot(), {
    intervalMs: 12000,
    key: SAVE_KEY,
  });
}
