import {
  deleteState,
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import { GameAudio } from './audio';
import { BenchCanvas } from './benchCanvas';
import { DEFAULT_LOADOUT, SPRINTS, SUBSYSTEMS } from './data';
import { evaluatePrototype } from './simulation';
import type {
  ConceptId,
  EvaluationResult,
  GameScreen,
  InspectorTab,
  PrototypeLoadout,
  SavedProgress,
  SimulationRunState,
  SubsystemId,
} from './types';
import { GameUI } from './ui';

const SAVE_KEY = 'solar_purifier_save_v1';

const DEFAULT_SAVE: SavedProgress = {
  schemaVersion: 1,
  sprintIndex: 0,
  loadout: { ...DEFAULT_LOADOUT },
  seenConcepts: [],
  tutorialDone: false,
  totalIterations: 0,
  sprintIterations: [0, 0, 0],
  bestMatrixScore: 0,
  completedRuns: 0,
};

class SolarPurifierGame {
  private audio = new GameAudio();
  private canvas: BenchCanvas;
  private ui: GameUI;

  private screen: GameScreen = 'title';
  private sprintIndex = 0;
  private loadout: PrototypeLoadout = { ...DEFAULT_LOADOUT };
  private selectedSlot: SubsystemId = 'collector';
  private activeTab: InspectorTab = 'parts';
  private seenConcepts = new Set<ConceptId>();
  private conceptQueue: ConceptId[] = [];
  private activeConcept: ConceptId | null = null;

  private tutorialStep: number | null = 0;
  private tutorialDone = false;

  private totalIterations = 0;
  private sprintIterations = [0, 0, 0];
  private bestMatrixScore = 0;
  private completedRuns = 0;

  private evaluation: EvaluationResult;
  private simRun: SimulationRunState = {
    active: false,
    elapsed: 0,
    duration: 2.6,
    progress: 0,
    currentMonth: 1,
    currentTemp: 24,
    completed: false,
  };

  private paused = false;
  private lastTs = 0;
  private humTimer = 0;
  private savedSnapshot: SavedProgress | null = null;

  constructor() {
    const canvasEl = document.getElementById('bench-canvas') as HTMLCanvasElement;
    this.canvas = new BenchCanvas(canvasEl, (slot) => this.handleSelectSlot(slot));
    this.ui = new GameUI({
      onStartNew: () => this.startNewRun(),
      onContinueSaved: () => this.continueSavedRun(),
      onSelectSlot: (slot) => this.handleSelectSlot(slot),
      onSelectPart: (slot, partId) => this.handleSelectPart(slot, partId),
      onSelectTab: (tab) => this.handleSelectTab(tab),
      onRunTest: () => this.startThermalTest(),
      onAdvanceSprint: () => this.advanceSprint(),
      onDismissResult: () => this.dismissResult(),
      onDismissConcept: () => this.dismissConcept(),
      onSkipTutorial: () => this.finishTutorial(),
      onNextTutorial: () => this.advanceTutorialStep(),
      onToggleAudio: () => this.toggleAudio(),
      onReplay: () => this.startNewRun(),
    });

    this.evaluation = evaluatePrototype(this.loadout, SPRINTS[0]);
    this.registerWindowHandle();
    this.bindGlobalEvents();
  }

  async init(): Promise<void> {
    // Wait briefly for offline fonts so canvas text draws with ChakraPetch/SpaceMono
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, 400)),
      ]);
    } catch {
      // Ignore font load rejections
    }

    this.audio.preload().catch(() => {});
    this.ui.setAudioMuted(this.audio.isMuted());

    // Hydrate saved progress
    try {
      const raw = await loadState<SavedProgress | null>(SAVE_KEY, null);
      if (raw && typeof raw === 'object' && Number.isFinite(raw.sprintIndex)) {
        const clampedIdx = Math.max(0, Math.min(SPRINTS.length - 1, raw.sprintIndex));
        this.savedSnapshot = {
          ...structuredClone(DEFAULT_SAVE),
          ...raw,
          sprintIndex: clampedIdx,
          loadout: { ...DEFAULT_LOADOUT, ...(raw.loadout ?? {}) },
          seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [],
          sprintIterations: Array.isArray(raw.sprintIterations)
            ? raw.sprintIterations
            : [0, 0, 0],
        };
        const hasProgress =
          this.savedSnapshot.sprintIndex > 0 || this.savedSnapshot.totalIterations > 0;
        this.ui.setHasSavedGame(hasProgress, this.savedSnapshot.sprintIndex + 1);
      }
    } catch {
      // Ignore storage fallback errors
    }

    registerAutoSave(() => this.buildSavePayload(), { intervalMs: 12000, key: SAVE_KEY });

    this.ui.showTitle();
    this.syncHandle();
    this.lastTs = performance.now();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  private bindGlobalEvents(): void {
    window.addEventListener('resize', () => this.canvas.resize());
    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing' || this.ui.isModalOpen()) return;
      if (e.key === '1') this.handleSelectSlot('collector');
      else if (e.key === '2') this.handleSelectSlot('chamber');
      else if (e.key === '3') this.handleSelectSlot('condenser');
      else if (e.key === '4') this.handleSelectSlot('frame');
      else if (e.key === 'm' || e.key === 'M') this.toggleAudio();
      else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.startThermalTest();
      }
    });
  }

  private buildSavePayload(): SavedProgress {
    return {
      schemaVersion: 1,
      sprintIndex: this.sprintIndex,
      loadout: { ...this.loadout },
      seenConcepts: Array.from(this.seenConcepts),
      tutorialDone: this.tutorialDone,
      totalIterations: this.totalIterations,
      sprintIterations: [...this.sprintIterations],
      bestMatrixScore: this.bestMatrixScore,
      completedRuns: this.completedRuns,
    };
  }

  private persistProgress(): void {
    saveState(SAVE_KEY, this.buildSavePayload()).catch(() => {});
  }

  private startNewRun(): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('click');

    this.sprintIndex = 0;
    this.loadout = { ...DEFAULT_LOADOUT };
    this.selectedSlot = 'collector';
    this.activeTab = 'parts';
    this.totalIterations = 0;
    this.sprintIterations = [0, 0, 0];
    this.tutorialDone = false;
    this.tutorialStep = 0;
    this.conceptQueue = [];
    this.activeConcept = null;
    this.simRun.active = false;
    this.screen = 'playing';

    deleteState(SAVE_KEY).catch(() => {});
    this.recalculate();
    this.ui.showGameplay();
    this.ui.setActiveTab('parts');
    this.ui.renderTutorial(this.tutorialStep);
    this.refreshUI();
  }

  private continueSavedRun(): void {
    if (!this.savedSnapshot) {
      this.startNewRun();
      return;
    }
    this.audio.unlockAndStartBgm();
    this.audio.play('click');

    this.sprintIndex = this.savedSnapshot.sprintIndex;
    this.loadout = { ...this.savedSnapshot.loadout };
    this.seenConcepts = new Set(this.savedSnapshot.seenConcepts);
    this.tutorialDone = this.savedSnapshot.tutorialDone;
    this.tutorialStep = this.tutorialDone ? null : 0;
    this.totalIterations = this.savedSnapshot.totalIterations;
    this.sprintIterations = [...this.savedSnapshot.sprintIterations];
    this.bestMatrixScore = this.savedSnapshot.bestMatrixScore;
    this.completedRuns = this.savedSnapshot.completedRuns;
    this.selectedSlot = 'collector';
    this.activeTab = 'parts';
    this.simRun.active = false;
    this.screen = 'playing';

    this.recalculate();
    this.ui.showGameplay();
    this.ui.setActiveTab('parts');
    this.ui.renderTutorial(this.tutorialStep);
    this.refreshUI();
  }

  private handleSelectSlot(slot: SubsystemId): void {
    if (this.screen !== 'playing' || this.simRun.active) return;
    this.audio.play('click', { volume: 0.45 });
    this.selectedSlot = slot;
    if (this.activeTab !== 'parts') {
      this.activeTab = 'parts';
      this.ui.setActiveTab('parts');
    }
    this.refreshUI();
  }

  private handleSelectPart(slot: SubsystemId, partId: string): void {
    if (this.screen !== 'playing' || this.simRun.active) return;
    if (this.loadout[slot] === partId) return;

    this.loadout = { ...this.loadout, [slot]: partId };
    this.audio.play('place');
    this.canvas.triggerSwapFlash(slot);
    this.recalculate();

    if (this.tutorialStep === 0 && slot === 'collector') {
      this.tutorialStep = 1;
      this.ui.renderTutorial(this.tutorialStep);
    }

    this.refreshUI();
    this.persistProgress();
  }

  private handleSelectTab(tab: InspectorTab): void {
    this.audio.play('click', { volume: 0.45 });
    this.activeTab = tab;
    this.ui.setActiveTab(tab);

    if (tab === 'matrix') {
      this.enqueueConcept('decision_matrix');
      if (this.tutorialStep === 2) {
        this.tutorialStep = 3;
        this.ui.renderTutorial(this.tutorialStep);
      }
    }
  }

  private advanceTutorialStep(): void {
    if (this.tutorialStep === null) return;
    this.audio.play('click', { volume: 0.5 });
    this.tutorialStep += 1;
    if (this.tutorialStep >= 4) {
      this.finishTutorial();
    } else {
      this.ui.renderTutorial(this.tutorialStep);
    }
  }

  private finishTutorial(): void {
    this.tutorialDone = true;
    this.tutorialStep = null;
    this.ui.renderTutorial(null);
    this.persistProgress();
  }

  private enqueueConcept(id: ConceptId): void {
    if (this.seenConcepts.has(id) || this.conceptQueue.includes(id) || this.activeConcept === id) {
      return;
    }
    this.conceptQueue.push(id);
    this.maybeShowNextConcept();
  }

  private maybeShowNextConcept(): void {
    if (this.activeConcept !== null || this.simRun.active) return;
    if (this.ui.isModalOpen()) return;
    const next = this.conceptQueue.shift();
    if (!next) return;
    this.activeConcept = next;
    this.seenConcepts.add(next);
    this.audio.play('popup', { volume: 0.55 });
    this.ui.showConceptModal(next);
    this.persistProgress();
  }

  private dismissConcept(): void {
    this.audio.play('click', { volume: 0.5 });
    this.activeConcept = null;
    this.ui.hideConceptModal();
    this.maybeShowNextConcept();
  }

  private startThermalTest(): void {
    if (this.screen !== 'playing' || this.simRun.active) return;
    this.audio.unlockAndStartBgm();
    this.audio.play('chamber_hum', { volume: 0.55 });

    if (this.tutorialStep === 3) {
      this.finishTutorial();
    }

    this.recalculate();
    this.totalIterations += 1;
    this.sprintIterations[this.sprintIndex] = (this.sprintIterations[this.sprintIndex] ?? 0) + 1;

    this.simRun = {
      active: true,
      elapsed: 0,
      duration: 2.5,
      progress: 0,
      currentMonth: 1,
      currentTemp: 24,
      completed: false,
    };
    this.screen = 'testing';
    this.humTimer = 0.55;
    this.refreshUI();
  }

  private completeThermalTest(): void {
    this.simRun.active = false;
    this.simRun.completed = true;
    this.simRun.progress = 1;
    this.screen = 'playing';

    const sprint = SPRINTS[this.sprintIndex];
    this.recalculate();

    if (this.evaluation.matrixScore > this.bestMatrixScore) {
      this.bestMatrixScore = this.evaluation.matrixScore;
    }

    if (this.evaluation.allPassed) {
      this.audio.play('success', { volume: 0.7 });
      if (!this.seenConcepts.has('safety_factor')) {
        this.conceptQueue.push('safety_factor');
      }
    } else {
      this.audio.play('warning', { volume: 0.65 });
      if (!this.seenConcepts.has('iteration')) {
        this.conceptQueue.push('iteration');
      }
    }

    if (!this.seenConcepts.has('thermal_stress')) {
      this.conceptQueue.unshift('thermal_stress');
    }

    this.ui.renderTelemetryStrip(this.simRun, this.evaluation);
    this.ui.showTestResult(sprint, this.evaluation, this.sprintIndex === SPRINTS.length - 1);
    this.refreshUI();
    this.persistProgress();
  }

  private dismissResult(): void {
    this.audio.play('click');
    this.ui.hideResultModal();
    this.ui.renderTutorial(this.tutorialStep);
    this.maybeShowNextConcept();
  }

  private advanceSprint(): void {
    this.audio.play('click');
    this.ui.hideResultModal();

    if (this.sprintIndex >= SPRINTS.length - 1) {
      this.completedRuns += 1;
      this.screen = 'gameover';
      this.audio.play('success', { volume: 0.75 });
      this.ui.showSignOff(this.loadout, this.evaluation, this.totalIterations);
      this.persistProgress();
      this.syncHandle();
      return;
    }

    this.sprintIndex += 1;
    const nextSprint = SPRINTS[this.sprintIndex];
    this.recalculate();
    this.refreshUI();
    this.persistProgress();

    if (nextSprint.introConceptId) {
      this.enqueueConcept(nextSprint.introConceptId);
    } else {
      this.maybeShowNextConcept();
    }
  }

  private toggleAudio(): void {
    const muted = this.audio.toggleMute();
    this.ui.setAudioMuted(muted);
  }

  private recalculate(): void {
    this.evaluation = evaluatePrototype(this.loadout, SPRINTS[this.sprintIndex]);
    this.syncHandle();
  }

  private refreshUI(): void {
    const sprint = SPRINTS[this.sprintIndex];
    this.ui.renderHUD(
      sprint,
      this.loadout,
      this.selectedSlot,
      this.evaluation,
      this.sprintIterations[this.sprintIndex] ?? 0,
      this.simRun.active
    );
    this.ui.renderTelemetryStrip(this.simRun, this.evaluation);
    this.syncHandle();
  }

  private stepSimulation(dt: number): void {
    const clampedDt = Math.min(0.1, Math.max(0, dt));

    if (this.simRun.active) {
      this.simRun.elapsed += clampedDt;
      this.simRun.progress = Math.min(1, this.simRun.elapsed / this.simRun.duration);
      this.simRun.currentMonth = Math.min(6, Math.floor(this.simRun.progress * 6) + 1);
      // Smooth ramp up to peak chamber temperature
      const ramp = Math.min(1, this.simRun.progress * 1.35);
      this.simRun.currentTemp = 24 + (this.evaluation.peakTemp - 24) * ramp;

      this.humTimer -= clampedDt;
      if (this.humTimer <= 0 && this.simRun.progress < 0.88) {
        this.audio.play('chamber_hum', { volume: 0.35, rate: 0.96 + this.simRun.progress * 0.14 });
        this.humTimer = 0.62;
      }

      this.ui.renderTelemetryStrip(this.simRun, this.evaluation);

      if (this.simRun.elapsed >= this.simRun.duration) {
        this.completeThermalTest();
      }
    }

    this.canvas.update(clampedDt, this.evaluation, this.simRun, this.screen === 'title');
    this.canvas.render(
      this.loadout,
      this.selectedSlot,
      this.evaluation,
      this.simRun,
      this.screen === 'title'
    );
  }

  private loop(ts: number): void {
    const dt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    if (!this.paused) {
      this.stepSimulation(dt);
    }
    requestAnimationFrame((nextTs) => this.loop(nextTs));
  }

  private syncHandle(): void {
    if (!window.game) return;
    window.game.state = {
      screen: this.screen === 'testing' ? 'playing' : this.screen,
      score: this.evaluation.matrixScore,
      lives: SPRINTS.length - this.sprintIndex,
      sprintIndex: this.sprintIndex,
      sprintNumber: this.sprintIndex + 1,
      iterations: this.totalIterations,
      testing: this.simRun.active,
      allPassed: this.evaluation.allPassed,
      player: {
        loadout: { ...this.loadout },
        selectedSlot: this.selectedSlot,
        totalCost: this.evaluation.totalCost,
        totalWeight: this.evaluation.totalWeight,
        totalOutput: this.evaluation.totalOutput,
        safetyFactor: this.evaluation.safetyFactor,
      },
    };
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: 'title',
        score: 0,
        lives: 3,
        sprintIndex: 0,
        sprintNumber: 1,
        iterations: 0,
        testing: false,
        allPassed: false,
        player: {
          loadout: { ...this.loadout },
          selectedSlot: this.selectedSlot,
          totalCost: 0,
          totalWeight: 0,
          totalOutput: 0,
          safetyFactor: 0,
        },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(stepDt);
        }
        this.syncHandle();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastTs = performance.now();
      },
      selectPart: (subsystem: SubsystemId, partId: string) => {
        if (SUBSYSTEMS.some((s) => s.id === subsystem)) {
          this.handleSelectPart(subsystem, partId);
        }
      },
      runTest: () => {
        this.startThermalTest();
      },
    };
  }
}

const app = new SolarPurifierGame();
app.init();
