import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { SaveData } from './types';

const SAVE_KEY = 'servo_reach_studio_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedLevel: 1,
  starsByLevel: {},
  bestScoreByLevel: {},
  seenConcepts: [],
  showEnvelope: false,
  muted: false,
};

export async function loadStudioSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }

  const starsByLevel: Record<number, number> = {};
  if (raw.starsByLevel && typeof raw.starsByLevel === 'object') {
    for (const [k, v] of Object.entries(raw.starsByLevel)) {
      const id = Number(k);
      if (Number.isFinite(id) && Number.isFinite(v)) {
        starsByLevel[id] = Math.max(0, Math.min(3, Math.round(Number(v))));
      }
    }
  }

  const bestScoreByLevel: Record<number, number> = {};
  if (raw.bestScoreByLevel && typeof raw.bestScoreByLevel === 'object') {
    for (const [k, v] of Object.entries(raw.bestScoreByLevel)) {
      const id = Number(k);
      if (Number.isFinite(id) && Number.isFinite(v)) {
        bestScoreByLevel[id] = Math.max(0, Math.round(Number(v)));
      }
    }
  }

  return {
    schemaVersion: 1,
    unlockedLevel:
      Number.isFinite(raw.unlockedLevel) && (raw.unlockedLevel as number) >= 1
        ? Math.min(6, Math.round(raw.unlockedLevel as number))
        : 1,
    starsByLevel,
    bestScoreByLevel,
    seenConcepts: Array.isArray(raw.seenConcepts)
      ? raw.seenConcepts.filter((s): s is string => typeof s === 'string')
      : [],
    showEnvelope: typeof raw.showEnvelope === 'boolean' ? raw.showEnvelope : false,
    muted: typeof raw.muted === 'boolean' ? raw.muted : false,
  };
}

export async function persistStudioSave(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}

export function bindStudioAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(() => getSnapshot(), {
    intervalMs: 12000,
    key: SAVE_KEY,
  });
}
