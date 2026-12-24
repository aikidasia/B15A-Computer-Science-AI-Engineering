import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { HydraulicsAudio } from './audio';
import { CanyonRenderer, drawHydrograph } from './renderer';
import { SCENARIOS } from './scenarios';
import { createSimState, stepSimulation } from './simulation';
import { DamControls, EfficiencyGrade, GameHandle, SaveData, SimState } from './types';
import { HydraulicsUI } from './ui';

const SAVE_KEY = 'surge_spillway_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  tutorialCompleted: false,
  unlockedScenarioIndex: 0,
  bestGrades: {},
  bestScores: {},
  highScore: 0,
};

const GRADE_RANK: Record<EfficiencyGrade, number> = { C: 1, B: 2, A: 3, S: 4 };

function hydrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SAVE);
  const obj = raw as Partial<SaveData>;
  return {
    schemaVersion: 1,
    tutorialCompleted: Boolean(obj.tutorialCompleted),
    unlockedScenarioIndex: Number.isFinite(obj.unlockedScenarioIndex)
      ? Math.max(0, Math.min(SCENARIOS.length - 1, Number(obj.unlockedScenarioIndex)))
      : 0,
    bestGrades: obj.bestGrades && typeof obj.bestGrades === 'object' ? { ...obj.bestGrades } : {},
    bestScores: obj.bestScores && typeof obj.bestScores === 'object' ? { ...obj.bestScores } : {},
    highScore: Number.isFinite(obj.highScore) ? Number(obj.highScore) : 0,
  };
}

async function bootstrap(): Promise<void> {
  // Wait briefly for offline OFL fonts so Canvas text uses ChakraPetch & SpaceMono cleanly
  if (document.fonts && document.fonts.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => setTimeout(resolve, 600)),
    ]);
  }

  const canvas = document.getElementById('canyon-canvas') as HTMLCanvasElement | null;
  if (!canvas) throw new Error('Missing #canyon-canvas');

  const renderer = new CanyonRenderer(canvas);
  const audio = new HydraulicsAudio();
  void audio.preload();

  let saveData = hydrateSave(await loadState(SAVE_KEY, DEFAULT_SAVE));
  let state: SimState = createSimState(0, 'title');

  const persistProgress = async (): Promise<void> => {
    await saveState(SAVE_KEY, saveData);
  };

  const recordStormCompletion = (): void => {
    if (!state.report) return;
    const r = state.report;
    if (state.scenarioIndex === 0) {
      saveData.tutorialCompleted = true;
    }
    if (state.scenarioIndex + 1 > saveData.unlockedScenarioIndex) {
      saveData.unlockedScenarioIndex = Math.min(SCENARIOS.length - 1, state.scenarioIndex + 1);
    }
    const prevGrade = saveData.bestGrades[r.scenarioId];
    if (!prevGrade || GRADE_RANK[r.grade] > GRADE_RANK[prevGrade]) {
      saveData.bestGrades[r.scenarioId] = r.grade;
    }
    saveData.bestScores[r.scenarioId] = Math.max(saveData.bestScores[r.scenarioId] ?? 0, r.totalScore);
    saveData.highScore = Math.max(saveData.highScore, r.totalScore);
    ui.renderScenarioCards(saveData);
    void persistProgress();
  };

  const startScenario = (index: number): void => {
    audio.unlock();
    audio.playClick();
    state = createSimState(index, 'playing');
    ui.sync(state, audio.isMuted());
  };

  const setControl = <K extends keyof DamControls>(key: K, value: DamControls[K]): void => {
    audio.unlock();
    state.controls[key] = value;
    if (key === 'spillwayGate' || key === 'turbineIntake') {
      audio.playGateSlide();
    } else {
      audio.playClick();
    }
  };

  const ui = new HydraulicsUI({
    onStartScenario: (idx) => startScenario(idx),
    onControlChange: (k, v) => setControl(k, v),
    onTogglePause: () => {
      audio.unlock();
      audio.playClick();
      if (state.screen === 'playing' && !state.activeTutorial) {
        state.paused = !state.paused;
      }
    },
    onToggleMute: () => {
      audio.unlock();
      audio.toggleMute();
      ui.sync(state, audio.isMuted());
    },
    onRestart: () => startScenario(state.scenarioIndex),
    onNextScenario: () => startScenario(Math.min(SCENARIOS.length - 1, state.scenarioIndex + 1)),
    onReturnTitle: () => {
      audio.playClick();
      state = createSimState(0, 'title');
      ui.renderScenarioCards(saveData);
      ui.sync(state, audio.isMuted());
    },
    onDismissTutorial: () => {
      audio.unlock();
      audio.playClick();
      state.activeTutorial = null;
      state.paused = false;
      ui.sync(state, audio.isMuted());
    },
  });

  ui.renderScenarioCards(saveData);
  ui.sync(state, audio.isMuted());

  // Unlock audio on first pointer or keyboard gesture anywhere
  const unlockOnce = (): void => {
    audio.unlock();
  };
  window.addEventListener('pointerdown', unlockOnce, { once: true });
  window.addEventListener('keydown', unlockOnce, { once: true });

  // Keyboard shortcuts for desktop accessibility
  window.addEventListener('keydown', (e) => {
    if (state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      startScenario(saveData.tutorialCompleted ? saveData.unlockedScenarioIndex : 0);
      return;
    }
    if (state.screen !== 'playing') return;

    if (state.activeTutorial && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      state.activeTutorial = null;
      state.paused = false;
      return;
    }

    if (e.key === ' ') {
      e.preventDefault();
      state.paused = !state.paused;
    } else if (e.key.toLowerCase() === 'h') {
      setControl('showHeatmap', !state.controls.showHeatmap);
    } else if (e.key.toLowerCase() === 'q') {
      setControl('spillwayGate', Math.min(100, state.controls.spillwayGate + 5));
    } else if (e.key.toLowerCase() === 'a') {
      setControl('spillwayGate', Math.max(0, state.controls.spillwayGate - 5));
    } else if (e.key.toLowerCase() === 'w') {
      setControl('turbineIntake', Math.min(100, state.controls.turbineIntake + 5));
    } else if (e.key.toLowerCase() === 's') {
      setControl('turbineIntake', Math.max(0, state.controls.turbineIntake - 5));
    }
  });

  // Responsive resize
  const onResize = (): void => {
    renderer.resize();
  };
  window.addEventListener('resize', onResize);

  // Auto-save on tab close / interval
  const unsubscribeAutoSave = registerAutoSave(() => ({ [SAVE_KEY]: saveData }), {
    intervalMs: 15000,
  });
  window.addEventListener('beforeunload', () => unsubscribeAutoSave());

  const processEvents = (events: ReturnType<typeof stepSimulation>): void => {
    if (events.triggerCrack) audio.playCrack();
    else if (events.triggerAlarm) audio.playAlarm();
    if (events.completedStorm) {
      audio.playFanfare();
      recordStormCompletion();
    } else if (events.failedStorm) {
      audio.playCrack();
    }
  };

  // Expose deterministic window.game debug/playtest handle
  const gameHandle: GameHandle = {
    get state() {
      return {
        screen: state.screen,
        score: state.score,
        lives: state.damIntegrity > 0 && state.townSafety > 0 ? 1 : 0,
        player: {
          scenarioIndex: state.scenarioIndex,
          waterDepth: Number(state.waterDepth.toFixed(2)),
          downstreamLevel: Number(state.downstreamLevel.toFixed(2)),
          damIntegrity: Math.round(state.damIntegrity),
          townSafety: Math.round(state.townSafety),
          powerMW: Math.round(state.powerMW),
          energyMWh: Number(state.energyMWh.toFixed(3)),
          maxStressRatio: Number(state.maxStressRatio.toFixed(3)),
          elapsed: Number(state.elapsed.toFixed(2)),
          duration: state.scenario.durationSeconds,
          paused: state.paused,
          activeTutorialId: state.activeTutorial ? state.activeTutorial.id : null,
        },
      };
    },
    sim(seconds: number): void {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        const ev = stepSimulation(state, dt);
        if (ev.completedStorm) recordStormCompletion();
      }
      renderer.render(state, 0.016);
      drawHydrograph(ui.getHydrographCanvas(), state);
      ui.sync(state, audio.isMuted());
    },
    pause(): void {
      state.paused = true;
    },
    resume(): void {
      state.paused = false;
    },
    startScenario(index = 0): void {
      startScenario(index);
    },
    setControl<K extends keyof DamControls>(key: K, value: DamControls[K]): void {
      setControl(key, value);
      ui.sync(state, audio.isMuted());
    },
    dismissTutorial(): void {
      state.activeTutorial = null;
      state.paused = false;
      ui.sync(state, audio.isMuted());
    },
  };
  window.game = gameHandle;

  // Main 60fps animation loop
  let lastTime = performance.now();
  const frame = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const events = stepSimulation(state, dt);
    processEvents(events);

    const activeAudio = state.screen === 'playing' && !state.paused;
    audio.updateAmbient(state.spillwayFlowM3s, state.powerMW, activeAudio);

    renderer.render(state, dt);
    if (state.screen !== 'title') {
      drawHydrograph(ui.getHydrographCanvas(), state);
    }
    ui.sync(state, audio.isMuted());

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

void bootstrap();
