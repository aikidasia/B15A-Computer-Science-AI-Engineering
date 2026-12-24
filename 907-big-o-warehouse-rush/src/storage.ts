import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { SaveData } from './types';

export const SAVE_KEY = 'bigo_warehouse_save_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  ep: 0,
  highestShiftCompleted: 0,
  currentShift: 1,
  upgrades: {
    belts: 0,
    capacitor: 0,
    drone: 0,
    endlessUnlocked: false,
  },
  bestEndlessScore: 0,
  seenGuides: [],
  tutorialCompleted: false,
  shiftRanks: {},
};

export function hydrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const obj = raw as Record<string, unknown>;
  const up = (obj.upgrades && typeof obj.upgrades === 'object' ? obj.upgrades : {}) as Record<string, unknown>;

  return {
    schemaVersion: 1,
    ep: typeof obj.ep === 'number' && Number.isFinite(obj.ep) ? Math.max(0, Math.floor(obj.ep)) : 0,
    highestShiftCompleted:
      typeof obj.highestShiftCompleted === 'number' && Number.isFinite(obj.highestShiftCompleted)
        ? Math.max(0, Math.min(5, Math.floor(obj.highestShiftCompleted)))
        : 0,
    currentShift:
      typeof obj.currentShift === 'number' && Number.isFinite(obj.currentShift)
        ? Math.max(1, Math.min(5, Math.floor(obj.currentShift)))
        : 1,
    upgrades: {
      belts: typeof up.belts === 'number' && Number.isFinite(up.belts) ? Math.max(0, Math.min(3, Math.floor(up.belts))) : 0,
      capacitor:
        typeof up.capacitor === 'number' && Number.isFinite(up.capacitor)
          ? Math.max(0, Math.min(3, Math.floor(up.capacitor)))
          : 0,
      drone: typeof up.drone === 'number' && Number.isFinite(up.drone) ? Math.max(0, Math.min(2, Math.floor(up.drone))) : 0,
      endlessUnlocked: Boolean(up.endlessUnlocked),
    },
    bestEndlessScore:
      typeof obj.bestEndlessScore === 'number' && Number.isFinite(obj.bestEndlessScore)
        ? Math.max(0, Math.floor(obj.bestEndlessScore))
        : 0,
    seenGuides: Array.isArray(obj.seenGuides) ? obj.seenGuides.filter((x): x is string => typeof x === 'string') : [],
    tutorialCompleted: Boolean(obj.tutorialCompleted),
    shiftRanks:
      obj.shiftRanks && typeof obj.shiftRanks === 'object'
        ? { ...(obj.shiftRanks as Record<string, SaveData['shiftRanks'][string]>) }
        : {},
  };
}

export async function loadWarehouseSave(): Promise<SaveData> {
  const raw = await loadState<unknown>(SAVE_KEY, null);
  return hydrateSave(raw);
}

export async function persistWarehouseSave(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}

export function bindAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), { intervalMs: 12000 });
}
