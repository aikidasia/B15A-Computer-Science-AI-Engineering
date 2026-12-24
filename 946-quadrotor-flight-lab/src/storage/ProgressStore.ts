import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { GearId, SaveData } from '../types';

const SAVE_KEY = 'quadrotor_flight_lab_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  missionStars: {},
  equippedGear: [],
  seenLessons: [],
  muted: false,
};

export class ProgressStore {
  public data: SaveData = structuredClone(DEFAULT_SAVE);
  private unsubscribeAutoSave: (() => void) | null = null;

  public async hydrate(): Promise<SaveData> {
    const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    if (raw && typeof raw === 'object') {
      this.data = {
        schemaVersion: 1,
        missionStars:
          raw.missionStars && typeof raw.missionStars === 'object'
            ? { ...raw.missionStars }
            : {},
        equippedGear: Array.isArray(raw.equippedGear)
          ? (raw.equippedGear as GearId[])
          : [],
        seenLessons: Array.isArray(raw.seenLessons) ? [...raw.seenLessons] : [],
        muted: Boolean(raw.muted),
      };
    }

    this.unsubscribeAutoSave = registerAutoSave(() => this.data, {
      intervalMs: 12000,
      key: SAVE_KEY,
    });
    return this.data;
  }

  public getTotalStars(): number {
    return Object.values(this.data.missionStars).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
  }

  public getMissionStars(missionId: number): number {
    return this.data.missionStars[missionId] ?? 0;
  }

  public recordMissionStars(missionId: number, stars: number): void {
    const prev = this.data.missionStars[missionId] ?? 0;
    if (stars > prev) {
      this.data.missionStars[missionId] = stars;
      void saveState(SAVE_KEY, this.data);
    }
  }

  public toggleGear(gearId: GearId): boolean {
    const idx = this.data.equippedGear.indexOf(gearId);
    if (idx >= 0) {
      this.data.equippedGear.splice(idx, 1);
      void saveState(SAVE_KEY, this.data);
      return false;
    }
    this.data.equippedGear.push(gearId);
    void saveState(SAVE_KEY, this.data);
    return true;
  }

  public markLessonSeen(lessonId: string): void {
    if (!this.data.seenLessons.includes(lessonId)) {
      this.data.seenLessons.push(lessonId);
      void saveState(SAVE_KEY, this.data);
    }
  }

  public hasSeenLesson(lessonId: string): boolean {
    return this.data.seenLessons.includes(lessonId);
  }

  public dispose(): void {
    this.unsubscribeAutoSave?.();
    this.unsubscribeAutoSave = null;
  }
}
