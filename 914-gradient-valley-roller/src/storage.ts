import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { ConceptKey, SaveData } from './types';

const SAVE_KEY = 'gvr_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  tutorialCompleted: false,
  unlockedLevel: 1,
  records: {},
  seenConcepts: ['gradient_descent'],
};

export async function loadGameSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const unlocked = Number.isFinite(raw.unlockedLevel)
    ? Math.max(1, Math.min(4, Number(raw.unlockedLevel)))
    : DEFAULT_SAVE.unlockedLevel;

  return {
    schemaVersion: 1,
    tutorialCompleted: Boolean(raw.tutorialCompleted),
    unlockedLevel: unlocked,
    records: raw.records && typeof raw.records === 'object' ? { ...raw.records } : {},
    seenConcepts: Array.isArray(raw.seenConcepts)
      ? (raw.seenConcepts as ConceptKey[])
      : [...DEFAULT_SAVE.seenConcepts],
  };
}

export async function persistGameSave(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}

export function bindAutoSave(getData: () => SaveData): () => void {
  return registerAutoSave(() => ({ [SAVE_KEY]: getData() }), { intervalMs: 12000 });
}
