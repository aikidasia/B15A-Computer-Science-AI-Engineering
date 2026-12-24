import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { initAudio, playSfx, unlockAndStartBgm } from './audio';
import { CommitGraphSim } from './simulation';
import { GraphRenderer } from './graphRenderer';
import { WorkspaceUI } from './ui';
import { ConceptId, SaveData } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highestSprint: 1,
  highScore: 0,
  seenConcepts: [],
  completedTutorial: false,
};

function hydrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SAVE);
  const obj = raw as Partial<SaveData>;
  return {
    schemaVersion: 1,
    highestSprint: Number.isFinite(obj.highestSprint) && (obj.highestSprint ?? 1) >= 1 ? Math.floor(obj.highestSprint!) : 1,
    highScore: Number.isFinite(obj.highScore) && (obj.highScore ?? 0) >= 0 ? Math.floor(obj.highScore!) : 0,
    seenConcepts: Array.isArray(obj.seenConcepts) ? (obj.seenConcepts as ConceptId[]) : [],
    completedTutorial: Boolean(obj.completedTutorial),
  };
}

async function boot(): Promise<void> {
  // Wait for local OFL fonts so Canvas text uses Chakra Petch & Space Mono cleanly
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if needed
    }
  }

  const rawSave = await loadState<SaveData>('commit_graph_save_v1', DEFAULT_SAVE);
  const save = hydrateSave(rawSave);

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const uiRoot = document.getElementById('ui-root') as HTMLElement;

  const sim = new CommitGraphSim();
  const renderer = new GraphRenderer(canvas, sim);

  sim.on('sfx', (key) => playSfx(key));

  const persist = () => {
    void saveState('commit_graph_save_v1', save);
  };

  const ui = new WorkspaceUI(uiRoot, sim, renderer, save, persist);

  registerAutoSave(
    () => ({
      commit_graph_save_v1: {
        ...save,
        highScore: Math.max(save.highScore, sim.score),
      },
    }),
    { intervalMs: 12000 },
  );

  // Load audio assets in background
  void initAudio();

  // First gesture unlocks audio cleanly on iOS/Chrome
  const onFirstGesture = () => {
    unlockAndStartBgm();
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
  };
  window.addEventListener('pointerdown', onFirstGesture);
  window.addEventListener('keydown', onFirstGesture);

  // Optional desktop keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (sim.screen === 'title') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        unlockAndStartBgm();
        sim.startSprint(1, save.seenConcepts);
        renderer.centerOnLatest();
      }
      return;
    }
    if (sim.screen !== 'playing') return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') renderer.panBy(-80, 0);
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') renderer.panBy(80, 0);
    else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') renderer.panBy(0, -80);
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') renderer.panBy(0, 80);
    else if (e.key === 'r' || e.key === 'R') renderer.centerOnLatest();
  });

  // Register deterministic window.game handle for playtesting
  const syncHandle = () => {
    window.game = {
      state: {
        screen: sim.screen,
        score: sim.score,
        morale: sim.morale,
        sprint: sim.sprintNumber,
        mergesDone: sim.mergesDone,
        targetMerges: sim.sprintConfig.targetMerges,
        hotfixesDone: sim.hotfixesDone,
        targetHotfixes: sim.sprintConfig.targetHotfixes,
        canShip: sim.canShipRelease(),
        tutorialStep: sim.tutorialStep,
        activeModal: ui.activeModal,
        player: { selectedCommitId: sim.selectedCommitId },
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        renderer.render(0.016);
        syncHandle();
      },
      pause() {
        sim.paused = true;
      },
      resume() {
        sim.paused = false;
      },
      startSprint(sprintNumber: number) {
        sim.startSprint(sprintNumber, save.seenConcepts);
        renderer.centerOnLatest();
        syncHandle();
      },
    };
  };

  sim.on('change', syncHandle);
  syncHandle();

  let lastTime = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    sim.step(dt);
    renderer.render(dt);
    syncHandle();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

void boot();
