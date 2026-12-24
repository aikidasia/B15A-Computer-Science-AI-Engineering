import * as THREE from 'three';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { CHALLENGES, CONCEPT_CARDS } from './challenges';
import { LabAudio } from './audio';
import { SlicerScene3D } from './scene3d';
import { computeMetrics, evaluateChallenge } from './simulation';
import { SlicerUI } from './ui';
import type {
  ConceptCard,
  GameHandle,
  GameScreen,
  LabMode,
  LiveMetrics,
  PersistedProgress,
  PrintSettings,
  TestOutcome,
} from './types';

const STORAGE_KEY = 'slicer_strength_lab_progress_v1';

const DEFAULT_PROGRESS: PersistedProgress = {
  completedIds: [],
  bestScores: {},
  bestStars: {},
  seenConcepts: [],
  tutorialDone: false,
};

function cloneSettings(s: PrintSettings): PrintSettings {
  return {
    orientation: { ...s.orientation },
    infillPattern: s.infillPattern,
    infillDensity: s.infillDensity,
    autoSupports: s.autoSupports,
    brimEnabled: s.brimEnabled,
  };
}

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('scene-canvas') as HTMLCanvasElement;
  const uiRoot = document.getElementById('ui-root') as HTMLElement;

  const audio = new LabAudio();
  const progress = await loadState<PersistedProgress>(STORAGE_KEY, DEFAULT_PROGRESS);

  let ready = false;
  let paused = false;
  let screen: GameScreen = 'title';
  let mode: LabMode = 'orient';
  let challengeIndex = 0;
  let settings: PrintSettings = cloneSettings(CHALLENGES[0].initialSettings);
  let activeConcept: ConceptCard | null = null;
  let glossaryOpen = false;
  let outcome: TestOutcome | null = null;
  let tutorialActive = !progress.tutorialDone;
  let tutorialStep = 0;
  let score = Object.values(progress.bestScores).reduce((sum, v) => sum + v, 0);

  const scene3d = new SlicerScene3D(canvas, () => {
    if (screen === 'playing' && tutorialActive && tutorialStep === 0) {
      tutorialStep = 1;
      renderUI();
    }
  });

  let metrics: LiveMetrics = computeMetrics(
    CHALLENGES[0],
    settings,
    scene3d.getAnalysis(),
  );

  const ui = new SlicerUI(uiRoot, {
    onStartLab: () => startLab(),
    onSelectChallenge: (idx) => {
      audio.play('click');
      void loadChallenge(idx);
    },
    onUpdateSettings: (partial) => applySettings(partial),
    onToggleSlice: () => toggleSliceMode(),
    onScrubSlice: (p) => {
      scene3d.setSliceProgress(p, settings, false);
      syncWindowGame();
      renderUI();
    },
    onToggleSlicePlay: () => {
      audio.play('click');
      scene3d.setSliceProgress(scene3d.getSliceProgress(), settings, !scene3d.isSliceAutoPlaying());
      renderUI();
    },
    onRunTest: () => runTest(),
    onRetry: () => {
      audio.play('click');
      outcome = null;
      mode = 'orient';
      scene3d.setMode('orient', settings);
      syncWindowGame();
      renderUI();
    },
    onNextChallenge: () => {
      audio.play('click');
      const next = Math.min(CHALLENGES.length - 1, challengeIndex + 1);
      void loadChallenge(next);
    },
    onSkipTutorial: () => {
      audio.play('click');
      tutorialActive = false;
      progress.tutorialDone = true;
      void saveState(STORAGE_KEY, progress);
      syncWindowGame();
      renderUI();
    },
    onRestartTutorial: () => {
      audio.play('click');
      glossaryOpen = false;
      tutorialActive = true;
      tutorialStep = 0;
      void loadChallenge(0);
    },
    onToggleMute: () => {
      audio.toggleMute();
      renderUI();
    },
    onDismissConcept: () => {
      audio.play('click');
      activeConcept = null;
      renderUI();
    },
    onOpenGlossary: () => {
      audio.play('click');
      glossaryOpen = true;
      renderUI();
    },
    onCloseGlossary: () => {
      audio.play('click');
      glossaryOpen = false;
      renderUI();
    },
  });

  function renderUI(): void {
    ui.render({
      ready,
      screen,
      mode,
      score,
      muted: audio.isMuted(),
      challenge: CHALLENGES[challengeIndex],
      settings,
      metrics,
      progress,
      tutorialActive,
      tutorialStep,
      sliceProgress: scene3d.getSliceProgress(),
      slicePlaying: scene3d.isSliceAutoPlaying(),
      activeConcept,
      glossaryOpen,
      outcome,
    });
  }

  function showConceptIfUnseen(conceptId: string): void {
    if (progress.seenConcepts.includes(conceptId)) return;
    const card = CONCEPT_CARDS[conceptId];
    if (!card) return;
    progress.seenConcepts.push(conceptId);
    void saveState(STORAGE_KEY, progress);
    activeConcept = card;
  }

  async function loadChallenge(index: number): Promise<void> {
    challengeIndex = THREE.MathUtils.clamp(index, 0, CHALLENGES.length - 1);
    const spec = CHALLENGES[challengeIndex];
    settings = cloneSettings(spec.initialSettings);
    mode = 'orient';
    outcome = null;
    const analysis = await scene3d.loadChallengeModel(spec, settings);
    scene3d.setMode('orient', settings);
    metrics = computeMetrics(spec, settings, analysis);

    if (screen === 'playing') {
      showConceptIfUnseen(spec.introConceptId);
    }
    syncWindowGame();
    renderUI();
  }

  function startLab(): void {
    if (!ready) return;
    audio.unlockAndStartBgm();
    audio.play('click');
    screen = 'playing';
    // Reset camera to crisp 3/4 view of the L-Bracket with ample headroom
    scene3d.camera.position.set(4.5, 3.4, 5.1);
    scene3d.controls.target.set(0, 1.0, 0);
    scene3d.controls.update();

    // Show Anisotropic Strength concept on first entry if tutorial isn't active
    if (!tutorialActive) {
      showConceptIfUnseen(CHALLENGES[challengeIndex].introConceptId);
    }
    syncWindowGame();
    renderUI();
  }

  function applySettings(partial: Partial<PrintSettings>): void {
    const prevPitch = settings.orientation.pitch;
    const prevSupports = settings.autoSupports;
    const prevPattern = settings.infillPattern;

    settings = {
      ...settings,
      ...partial,
      orientation: partial.orientation
        ? { ...settings.orientation, ...partial.orientation }
        : settings.orientation,
    };

    if (partial.orientation && partial.orientation.pitch !== prevPitch) {
      audio.play('rotate', { volume: 0.35 });
    } else {
      audio.play('click', { volume: 0.45 });
    }

    const spec = CHALLENGES[challengeIndex];
    const analysis = scene3d.applySettings(spec, settings);
    metrics = computeMetrics(spec, settings, analysis);

    // Tutorial progression: tilting Pitch near 45 deg advances to Slice step
    if (
      tutorialActive &&
      tutorialStep <= 1 &&
      Math.abs(settings.orientation.pitch - 45) <= 10
    ) {
      tutorialStep = 2;
    }

    // Contextual concept pop-up when first enabling Auto-Supports or changing infill
    if (screen === 'playing' && !tutorialActive) {
      if (settings.autoSupports && !prevSupports) {
        showConceptIfUnseen('overhangs');
      } else if (settings.infillPattern !== prevPattern) {
        showConceptIfUnseen('infill');
      }
    }

    syncWindowGame();
    renderUI();
  }

  function toggleSliceMode(forceActive?: boolean): void {
    const nextSlice = forceActive !== undefined ? forceActive : mode !== 'slice';
    mode = nextSlice ? 'slice' : 'orient';
    audio.play(nextSlice ? 'slice' : 'click');
    scene3d.setMode(mode, settings);

    if (nextSlice && tutorialActive && tutorialStep <= 2) {
      tutorialStep = 3;
    }

    syncWindowGame();
    renderUI();
  }

  function runTest(): void {
    const spec = CHALLENGES[challengeIndex];
    const result = evaluateChallenge(spec, settings, metrics);
    outcome = result;
    mode = 'testing';

    audio.play(spec.testType === 'thermal' ? 'thermal' : 'test_start');
    scene3d.startTestAnimation(spec.testType, result);

    if (tutorialActive) {
      tutorialActive = false;
      progress.tutorialDone = true;
      void saveState(STORAGE_KEY, progress);
    }

    syncWindowGame();
    renderUI();
  }

  function finishTest(): void {
    if (!outcome) return;
    mode = 'result';
    if (outcome.passed) {
      audio.play('pass');
      const spec = CHALLENGES[challengeIndex];
      if (!progress.completedIds.includes(spec.id)) {
        progress.completedIds.push(spec.id);
      }
      const prevBest = progress.bestScores[spec.id] ?? 0;
      if (outcome.scoreGained > prevBest) {
        progress.bestScores[spec.id] = outcome.scoreGained;
      }
      const prevStars = progress.bestStars[spec.id] ?? 0;
      if (outcome.stars > prevStars) {
        progress.bestStars[spec.id] = outcome.stars;
      }
      score = Object.values(progress.bestScores).reduce((sum, v) => sum + v, 0);
      void saveState(STORAGE_KEY, progress);
    } else {
      audio.play('fail');
      // Teach the relevant concept if they failed due to delamination or overhangs
      if (outcome.failureMode === 'delamination') {
        showConceptIfUnseen('anisotropic');
      } else if (outcome.failureMode === 'overhang') {
        showConceptIfUnseen('overhangs');
      } else if (outcome.failureMode === 'warping') {
        showConceptIfUnseen('thermal');
      }
    }
    syncWindowGame();
    renderUI();
  }

  const gameHandle: GameHandle = {
    state: {
      screen,
      mode,
      score,
      lives: 3,
      challengeIndex,
      challengeId: CHALLENGES[0].id,
      tutorialStep,
      tutorialActive,
      sliceProgress: scene3d.getSliceProgress(),
      settings,
      metrics,
      lastOutcome: outcome,
      player: { x: 0, y: 0, z: 0 },
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = 1 / 60;
      for (let i = 0; i < steps; i++) {
        const finished = scene3d.step(dt, settings, screen === 'title');
        if (finished) finishTest();
      }
      syncWindowGame();
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    startLab() {
      startLab();
    },
    selectChallenge(idx: number) {
      void loadChallenge(idx);
    },
    applySettings(partial: Partial<PrintSettings>) {
      applySettings(partial);
    },
    toggleSliceMode(active?: boolean) {
      toggleSliceMode(active);
    },
    runTest() {
      runTest();
    },
    skipTutorial() {
      tutorialActive = false;
      progress.tutorialDone = true;
      syncWindowGame();
      renderUI();
    },
    dismissModal() {
      activeConcept = null;
      glossaryOpen = false;
      if (mode === 'result') {
        outcome = null;
        mode = 'orient';
        scene3d.setMode('orient', settings);
      }
      syncWindowGame();
      renderUI();
    },
  };

  function syncWindowGame(): void {
    gameHandle.state.screen = screen;
    gameHandle.state.mode = mode;
    gameHandle.state.score = score;
    gameHandle.state.challengeIndex = challengeIndex;
    gameHandle.state.challengeId = CHALLENGES[challengeIndex].id;
    gameHandle.state.tutorialStep = tutorialStep;
    gameHandle.state.tutorialActive = tutorialActive;
    gameHandle.state.sliceProgress = scene3d.getSliceProgress();
    gameHandle.state.settings = cloneSettings(settings);
    gameHandle.state.metrics = { ...metrics };
    gameHandle.state.lastOutcome = outcome;
  }

  window.game = gameHandle;

  // Render initial loading title screen while GLB & shaders warm up
  renderUI();

  // Load initial model and audio in parallel
  await Promise.all([loadChallenge(0), audio.init()]);
  await scene3d.warmup();

  ready = true;
  renderUI();

  // Keyboard shortcuts for desktop ergonomics
  window.addEventListener('keydown', (e) => {
    if (screen !== 'playing' || paused) return;
    if (e.key === 'Escape') {
      if (activeConcept || glossaryOpen) {
        activeConcept = null;
        glossaryOpen = false;
        renderUI();
      } else if (mode === 'slice') {
        toggleSliceMode(false);
      }
    }
  });

  // Responsive viewport resize
  const onResize = () => {
    scene3d.resize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', onResize);

  // Main render loop with THREE.Timer & clamped dt <= 0.05s
  const timer = new THREE.Timer();
  let lastSliceHudUpdate = 0;

  function animate(now: number): void {
    requestAnimationFrame(animate);
    timer.update(now);
    const dt = Math.min(timer.getDelta(), 0.05);
    if (!paused) {
      const testFinished = scene3d.step(dt, settings, screen === 'title');
      if (testFinished) {
        finishTest();
      }
      // Keep slice layer counter synced smoothly during auto-play
      if (mode === 'slice' && scene3d.isSliceAutoPlaying() && now - lastSliceHudUpdate > 140) {
        lastSliceHudUpdate = now;
        const label = uiRoot.querySelector('.slice-label');
        const range = uiRoot.querySelector<HTMLInputElement>('[data-slider="slice"]');
        const p = scene3d.getSliceProgress();
        if (label) label.textContent = `L ${Math.max(1, Math.round(p * 60))}/60`;
        if (range) range.value = String(Math.round(p * 100));
        gameHandle.state.sliceProgress = p;
      }
    }
    scene3d.render();
  }

  requestAnimationFrame(animate);
}

void bootstrap();
