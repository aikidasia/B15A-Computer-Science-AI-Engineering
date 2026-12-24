import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { DEFAULT_SAVE, SITES } from './config';
import type { ConceptId, SaveData } from './types';

const SAVE_KEY = 'windblade_save_v1';

const VALID_CONCEPTS = new Set<ConceptId>([
  'welcome_betz',
  'air_blockage',
  'r2_v3_scaling',
  'storm_feathering',
]);

export async function hydrateSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }

  const unlockedSites = Array.isArray(raw.unlockedSites)
    ? Array.from(
        new Set(
          raw.unlockedSites.filter(
            (id): id is number => typeof id === 'number' && Number.isInteger(id) && id >= 0 && id < SITES.length,
          ),
        ),
      )
    : [0];
  if (!unlockedSites.includes(0)) unlockedSites.unshift(0);

  const bestMWhBySite: Record<number, number> = {};
  if (raw.bestMWhBySite && typeof raw.bestMWhBySite === 'object') {
    for (const [k, v] of Object.entries(raw.bestMWhBySite)) {
      const idx = Number(k);
      if (Number.isInteger(idx) && idx >= 0 && idx < SITES.length && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        bestMWhBySite[idx] = Math.round(v);
      }
    }
  }

  const seenConcepts = Array.isArray(raw.seenConcepts)
    ? raw.seenConcepts.filter((c): c is ConceptId => typeof c === 'string' && VALID_CONCEPTS.has(c as ConceptId))
    : [];

  return {
    schemaVersion: 1,
    unlockedSites,
    bestMWhBySite,
    seenConcepts,
    tutorialCompleted: Boolean(raw.tutorialCompleted),
  };
}

export async function persistSave(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}

export function attachAutoSave(getSave: () => SaveData): () => void {
  return registerAutoSave(() => ({ [SAVE_KEY]: getSave() }), { intervalMs: 12000 });
}
