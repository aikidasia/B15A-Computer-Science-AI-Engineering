import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { DEFAULT_SAVE, MISSIONS } from './data';
import { SaveData } from './types';

const SAVE_KEY = 'orbit_suit_save_v1';

export class GameStorage {
  data: SaveData = structuredClone(DEFAULT_SAVE);
  private unsubAutoSave: (() => void) | null = null;

  async hydrate(): Promise<SaveData> {
    const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    const validIds = new Set(MISSIONS.map((m) => m.id));
    const unlocked = Array.isArray(raw.unlockedMissionIds)
      ? raw.unlockedMissionIds.filter((id) => validIds.has(id))
      : [1];
    if (!unlocked.includes(1)) unlocked.unshift(1);

    const patches = Array.isArray(raw.earnedPatchIds)
      ? raw.earnedPatchIds.filter((id) => validIds.has(id))
      : [];

    const bestScores: Record<number, number> = {};
    if (raw.bestScores && typeof raw.bestScores === 'object') {
      for (const [k, v] of Object.entries(raw.bestScores)) {
        const numK = Number(k);
        if (validIds.has(numK) && Number.isFinite(v)) {
          bestScores[numK] = Math.max(0, Math.round(v as number));
        }
      }
    }

    this.data = {
      schemaVersion: 1,
      unlockedMissionIds: unlocked,
      earnedPatchIds: patches,
      bestScores,
      seenConcepts: Array.isArray(raw.seenConcepts)
        ? raw.seenConcepts.filter((c): c is string => typeof c === 'string')
        : [],
      tutorialDone: Boolean(raw.tutorialDone),
    };

    this.unsubAutoSave?.();
    this.unsubAutoSave = registerAutoSave(() => this.data, {
      key: SAVE_KEY,
      intervalMs: 12000,
    });
    return this.data;
  }

  async persist(): Promise<void> {
    await saveState(SAVE_KEY, this.data);
  }

  markConceptSeen(conceptId: string): boolean {
    if (this.data.seenConcepts.includes(conceptId)) return false;
    this.data.seenConcepts.push(conceptId);
    void this.persist();
    return true;
  }

  recordMissionWin(missionId: number, score: number): void {
    if (!this.data.earnedPatchIds.includes(missionId)) {
      this.data.earnedPatchIds.push(missionId);
    }
    const nextId = missionId + 1;
    if (MISSIONS.some((m) => m.id === nextId) && !this.data.unlockedMissionIds.includes(nextId)) {
      this.data.unlockedMissionIds.push(nextId);
    }
    if (missionId === 1) {
      this.data.tutorialDone = true;
    }
    const prev = this.data.bestScores[missionId] ?? 0;
    if (score > prev) {
      this.data.bestScores[missionId] = Math.round(score);
    }
    void this.persist();
  }

  dispose(): void {
    this.unsubAutoSave?.();
    this.unsubAutoSave = null;
  }
}
