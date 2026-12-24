import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { AUDIT_ORDER, createDefaultControls } from '../data/products';
import type { AuditControlsState, AuditId, SavedLabProgress } from '../types';

const STORAGE_KEY = 'circular_design_lab_v1';

export function createDefaultProgress(): SavedLabProgress {
  return {
    schemaVersion: 1,
    completedAudits: [],
    bestScores: { bags: 0, bottles: 0, cups: 0 },
    unlockedBadges: [],
    seenPopups: [],
    tutorialCompleted: false,
    controlsByAudit: {
      bags: createDefaultControls('bags'),
      bottles: createDefaultControls('bottles'),
      cups: createDefaultControls('cups'),
    },
  };
}

function sanitizeControls(auditId: AuditId, raw: unknown): AuditControlsState {
  const def = createDefaultControls(auditId);
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Record<string, unknown>;
  const energySource =
    obj.energySource === 'coal' || obj.energySource === 'gas' || obj.energySource === 'renewable'
      ? obj.energySource
      : def.energySource;
  const shippingMode =
    obj.shippingMode === 'global' || obj.shippingMode === 'rail' || obj.shippingMode === 'local_ev'
      ? obj.shippingMode
      : def.shippingMode;
  const eolMode =
    obj.eolMode === 'landfill' ||
    obj.eolMode === 'incineration' ||
    obj.eolMode === 'downcycling' ||
    obj.eolMode === 'modular'
      ? obj.eolMode
      : def.eolMode;
  return {
    recycledPct: Number.isFinite(obj.recycledPct) ? Math.max(0, Math.min(100, Number(obj.recycledPct))) : def.recycledPct,
    waterEfficiency: Number.isFinite(obj.waterEfficiency)
      ? Math.max(0, Math.min(100, Number(obj.waterEfficiency)))
      : def.waterEfficiency,
    energySource,
    shippingMode,
    reuses: Number.isFinite(obj.reuses) ? Math.max(1, Math.min(150, Math.round(Number(obj.reuses)))) : def.reuses,
    eolMode,
    compareIndex: obj.compareIndex === 0 ? 0 : 1,
  };
}

export async function loadLabProgress(): Promise<SavedLabProgress> {
  const defaults = createDefaultProgress();
  const raw = await loadState<Partial<SavedLabProgress> | null>(STORAGE_KEY, null);
  if (!raw || typeof raw !== 'object') return defaults;

  const bestScores = { ...defaults.bestScores };
  if (raw.bestScores && typeof raw.bestScores === 'object') {
    for (const id of AUDIT_ORDER) {
      const val = (raw.bestScores as Record<string, unknown>)[id];
      if (Number.isFinite(val)) bestScores[id] = Math.max(0, Math.min(100, Number(val)));
    }
  }

  const controlsByAudit = { ...defaults.controlsByAudit };
  if (raw.controlsByAudit && typeof raw.controlsByAudit === 'object') {
    for (const id of AUDIT_ORDER) {
      controlsByAudit[id] = sanitizeControls(id, (raw.controlsByAudit as Record<string, unknown>)[id]);
    }
  }

  return {
    schemaVersion: 1,
    completedAudits: Array.isArray(raw.completedAudits)
      ? raw.completedAudits.filter((x): x is AuditId => AUDIT_ORDER.includes(x as AuditId))
      : [],
    bestScores,
    unlockedBadges: Array.isArray(raw.unlockedBadges)
      ? raw.unlockedBadges.filter((x): x is string => typeof x === 'string')
      : [],
    seenPopups: Array.isArray(raw.seenPopups)
      ? raw.seenPopups.filter((x): x is string => typeof x === 'string')
      : [],
    tutorialCompleted: Boolean(raw.tutorialCompleted),
    controlsByAudit,
  };
}

export async function persistLabProgress(progress: SavedLabProgress): Promise<void> {
  await saveState(STORAGE_KEY, progress);
}

export function bindLabAutoSave(getSnapshot: () => SavedLabProgress): () => void {
  return registerAutoSave(() => getSnapshot(), { key: STORAGE_KEY, intervalMs: 12000 });
}
