import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio';
import {
  assignPointsToCentroids,
  computeCentroidTargets,
  computeInertia,
  createInitialCentroids,
  detectOutlierPull,
  runDBSCAN,
} from './clustering';
import { RadarRenderer } from './renderer';
import { CLUSTER_PALETTE, CORE_SCENARIO_IDS, getScenario } from './scenarios';
import type {
  AlgorithmMode,
  Centroid,
  ClusterPhase,
  ConceptId,
  DataPoint,
  GameStateSnapshot,
  OutlierInfo,
  SavedProgress,
  ScenarioConfig,
  ScenarioId,
  Sparkle,
} from './types';
import { LabUI } from './ui';

const SAVE_KEY = 'cluster_quest_progress_v1';

const DEFAULT_SAVE: SavedProgress = {
  schemaVersion: 1,
  completedScenarios: [],
  seenConcepts: [],
  score: 0,
  certificateUnlocked: false,
  totalDotsDropped: 0,
};

class ClusterQuestApp {
  private renderer: RadarRenderer;
  private audio: LabAudio;
  private ui: LabUI;
  private canvas: HTMLCanvasElement;
  private canvasWrap: HTMLElement;

  // Game state
  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private scenario: ScenarioConfig = getScenario('tutorial');
  private mode: AlgorithmMode = 'kmeans';
  private phase: ClusterPhase = 'uninitialized';
  private k = 2;
  private iteration = 0;
  private points: DataPoint[] = [];
  private centroids: Centroid[] = [];
  private sparkles: Sparkle[] = [];
  private outlierInfo: OutlierInfo | null = null;
  private inertia = 0;

  // Animation & timing
  private time = 0;
  private glideProgress = 1;
  private glideDuration = 0.45;
  private autoRunning = false;
  private autoTimer = 0;
  private paused = false;
  private rafId = 0;
  private lastTimestamp = 0;

  // Interactive controls & tutorial
  private dropMode: 'dot' | 'outlier' = 'dot';
  private showVoronoi = true;
  private hoverPos: { x: number; y: number } | null = null;
  private nextPointId = 1000;
  private centroidSeed = 17;
  private tutorialDotsDropped = 0;
  private tutorialStep = 0;
  private ringsTriedKMeans = false;
  private activeConcept: ConceptId | null = null;
  private outlierPopupShownThisRun = false;

  // Persistent progress
  private progress: SavedProgress = { ...DEFAULT_SAVE };

  constructor() {
    this.canvas = document.getElementById('radar-canvas') as HTMLCanvasElement;
    this.canvasWrap = document.getElementById('canvas-wrap') as HTMLElement;
    this.renderer = new RadarRenderer(this.canvas);
    this.audio = new LabAudio();

    this.ui = new LabUI({
      onStartGame: () => this.startGame(),
      onSelectScenario: (id) => this.selectScenario(id),
      onChangeK: (delta) => this.setK(this.k + delta),
      onSetKDirect: (k) => this.setK(k),
      onInitCentroids: () => this.initCentroids(),
      onStep: () => this.stepKMeans(),
      onToggleAuto: () => this.toggleAutoRun(),
      onRunDensity: () => this.toggleDensityMode(),
      onReset: () => this.resetScenario(),
      onSetTool: (tool) => {
        this.audio.playClick();
        this.dropMode = tool;
        this.syncUI();
      },
      onToggleVoronoi: () => {
        this.audio.playClick();
        this.showVoronoi = !this.showVoronoi;
        this.syncUI();
      },
      onToggleMute: () => {
        this.audio.toggleMute();
        this.syncUI();
      },
      onOpenElbow: () => this.openElbowModal(),
      onOpenCertificate: () => this.openCertificate(),
      onDismissConcept: () => {
        this.activeConcept = null;
        this.audio.playClick();
      },
    });

    this.bindCanvasInput();
    this.bindKeyboard();
    this.bindResize();
    this.registerWindowHandle();

    this.loadScenarioData('tutorial', false);
    this.handleResize();
    this.syncUI();
    void this.hydrateProgress();
    this.startLoop();
  }

  private async hydrateProgress(): Promise<void> {
    try {
      const loaded = await loadState<SavedProgress>(SAVE_KEY, DEFAULT_SAVE);
      if (loaded && typeof loaded === 'object') {
        this.progress = {
          ...DEFAULT_SAVE,
          ...loaded,
          completedScenarios: Array.isArray(loaded.completedScenarios)
            ? loaded.completedScenarios
            : [],
          seenConcepts: Array.isArray(loaded.seenConcepts) ? loaded.seenConcepts : [],
          score: Number.isFinite(loaded.score) ? loaded.score : 0,
          totalDotsDropped: Number.isFinite(loaded.totalDotsDropped)
            ? loaded.totalDotsDropped
            : 0,
          certificateUnlocked: Boolean(loaded.certificateUnlocked),
        };
      }
    } catch {
      this.progress = { ...DEFAULT_SAVE };
    }
    registerAutoSave(() => ({ [SAVE_KEY]: this.progress }), {
      intervalMs: 12000,
    });
    this.syncUI();
  }

  private persistProgress(): void {
    void saveState(SAVE_KEY, this.progress);
  }

  private bindResize(): void {
    const onResize = () => this.handleResize();
    window.addEventListener('resize', onResize);
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => this.handleResize());
      ro.observe(this.canvasWrap);
    }
  }

  private handleResize(): void {
    if (this.screen === 'title') {
      this.renderer.resize(window.innerWidth, window.innerHeight);
    } else {
      const rect = this.canvasWrap.getBoundingClientRect();
      this.renderer.resize(
        Math.max(200, rect.width || window.innerWidth),
        Math.max(200, rect.height || window.innerHeight - 120),
      );
    }
  }

  private bindCanvasInput(): void {
    const getLocalPos = (ev: PointerEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      return this.renderer.fromPx(ev.clientX - rect.left, ev.clientY - rect.top);
    };

    this.canvas.addEventListener('pointermove', (ev) => {
      if (this.screen !== 'playing') return;
      this.hoverPos = getLocalPos(ev);
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hoverPos = null;
    });

    this.canvas.addEventListener('pointerdown', (ev) => {
      if (this.screen !== 'playing') return;
      void this.audio.initAndUnlock();
      const pos = getLocalPos(ev);
      if (!pos) return;
      if (!this.scenario.allowDropDots) {
        this.ui.showToast('This challenge uses fixed ring data—try K-Means then Density Mode!');
        return;
      }
      this.dropDotAt(pos.x, pos.y, this.dropMode === 'outlier');
    });
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (ev) => {
      if (this.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        this.startGame();
        return;
      }
      if (this.screen !== 'playing') return;
      if (ev.key === ' ') {
        ev.preventDefault();
        if (this.phase === 'uninitialized') this.initCentroids();
        else this.stepKMeans();
      } else if (ev.key === 'r' || ev.key === 'R') {
        this.resetScenario();
      } else if (ev.key === 'a' || ev.key === 'A') {
        this.toggleAutoRun();
      } else if (ev.key >= '1' && ev.key <= '6') {
        this.setK(Number(ev.key));
      } else if (ev.key === 'Escape') {
        this.dismissModal();
      }
    });
  }

  startGame(): void {
    void this.audio.initAndUnlock();
    this.audio.playClick();
    this.screen = 'playing';
    this.ui.hideTitle();
    this.handleResize();
    this.loadScenarioData('tutorial', false);
    this.syncUI();
  }

  selectScenario(id: ScenarioId): void {
    void this.audio.initAndUnlock();
    this.audio.playClick();
    this.loadScenarioData(id, true);
    this.syncUI();
  }

  private loadScenarioData(id: ScenarioId, triggerConcept: boolean): void {
    this.scenario = getScenario(id);
    this.mode = 'kmeans';
    this.phase = 'uninitialized';
    this.k = this.scenario.defaultK;
    this.iteration = 0;
    this.autoRunning = false;
    this.autoTimer = 0;
    this.centroids = [];
    this.sparkles = [];
    this.outlierInfo = null;
    this.inertia = 0;
    this.dropMode = 'dot';
    this.tutorialDotsDropped = 0;
    this.tutorialStep = 0;
    this.ringsTriedKMeans = false;
    this.outlierPopupShownThisRun = false;
    this.points = this.scenario.generatePoints();
    this.nextPointId = this.points.length + 100;

    if (triggerConcept && this.scenario.introConcept) {
      this.triggerConceptIfUnseen(this.scenario.introConcept);
    }
  }

  resetScenario(): void {
    this.audio.playClick();
    this.loadScenarioData(this.scenario.id, false);
    this.syncUI();
  }

  setK(newK: number): void {
    const clamped = Math.max(1, Math.min(6, Math.round(newK)));
    if (clamped === this.k) return;
    this.audio.playClick();
    this.k = clamped;
    this.mode = 'kmeans';
    this.autoRunning = false;
    this.centroids = [];
    this.phase = 'uninitialized';
    this.iteration = 0;
    this.outlierInfo = null;
    for (const p of this.points) p.cluster = -1;
    this.syncUI();
  }

  dropDotAt(nx: number, ny: number, asOutlier = false): void {
    if (this.points.length >= 160) {
      this.ui.showToast('Radar is full (160 dots max). Reset to clear!');
      return;
    }
    const pt: DataPoint = {
      id: this.nextPointId++,
      x: Math.min(0.96, Math.max(0.04, nx)),
      y: Math.min(0.96, Math.max(0.04, ny)),
      cluster: -1,
      isOutlier: asOutlier,
      isUserDropped: true,
      spawnAnim: 0,
      pulsePhase: Math.random() * Math.PI * 2,
    };
    this.points.push(pt);
    this.progress.totalDotsDropped++;
    this.audio.playDotDrop(this.points.length);

    if (this.scenario.id === 'tutorial' && this.tutorialStep === 0) {
      this.tutorialDotsDropped++;
      if (this.tutorialDotsDropped === 1) {
        this.triggerConceptIfUnseen('unlabelled_data');
      } else if (this.tutorialDotsDropped >= 3) {
        this.tutorialStep = 1;
        this.ui.showToast('Nice! Now click "Place Centroids" to start K-Means!');
      }
    }

    // If centroids already exist, immediately re-assign so user sees live Voronoi effect
    if (this.mode === 'kmeans' && this.centroids.length > 0) {
      assignPointsToCentroids(this.points, this.centroids);
      this.inertia = computeInertia(this.points, this.centroids);
      if (this.phase === 'converged') {
        this.phase = 'assigned';
        for (const c of this.centroids) c.stabilized = false;
      }
      this.checkOutliers();
    }

    this.syncUI();
  }

  initCentroids(): void {
    void this.audio.initAndUnlock();
    if (this.points.length === 0) {
      this.ui.showToast('Drop a few dots onto the radar grid first!');
      return;
    }
    this.mode = 'kmeans';
    this.autoRunning = false;
    this.iteration = 0;
    this.centroidSeed += 13;
    this.centroids = createInitialCentroids(this.points, this.k, this.centroidSeed);
    assignPointsToCentroids(this.points, this.centroids);
    this.inertia = computeInertia(this.points, this.centroids);
    this.phase = 'assigned';
    this.glideProgress = 1;
    this.audio.playPlaceCentroids();

    if (this.scenario.id === 'tutorial' && this.tutorialStep <= 1) {
      this.tutorialStep = 2;
    }

    this.triggerConceptIfUnseen('centroids');
    this.checkOutliers();
    this.syncUI();
  }

  stepKMeans(): void {
    void this.audio.initAndUnlock();
    if (this.mode !== 'kmeans') return;
    if (this.phase === 'uninitialized' || this.centroids.length === 0) {
      this.initCentroids();
      return;
    }
    if (this.phase === 'converged') return;

    // Finish any in-flight glide immediately before computing the next step
    if (this.phase === 'gliding') {
      if (this.finishGlide()) return;
    }

    assignPointsToCentroids(this.points, this.centroids);
    const maxShift = computeCentroidTargets(this.points, this.centroids);
    this.iteration++;

    if (this.scenario.id === 'tutorial' && this.tutorialStep === 2) {
      this.tutorialStep = 3;
    }

    if (maxShift < 0.004) {
      this.handleConvergence();
    } else {
      for (const c of this.centroids) {
        c.trail.push({ x: c.x, y: c.y });
        if (c.trail.length > 10) c.trail.shift();
      }
      this.phase = 'gliding';
      this.glideProgress = 0;
      this.audio.playStepGlide();
      if (this.iteration === 1) {
        this.triggerConceptIfUnseen('voronoi');
      }
    }
    this.syncUI();
  }

  private finishGlide(): boolean {
    for (const c of this.centroids) {
      c.x = c.targetX;
      c.y = c.targetY;
    }
    const changed = assignPointsToCentroids(this.points, this.centroids);
    this.inertia = computeInertia(this.points, this.centroids);
    this.checkOutliers();

    if (changed === 0 && this.iteration >= 2) {
      // Check if targets also stopped moving
      const nextShift = computeCentroidTargets(this.points, this.centroids);
      if (nextShift < 0.004) {
        this.handleConvergence();
        return true;
      }
    }
    this.phase = 'assigned';
    this.syncUI();
    return false;
  }

  private handleConvergence(): void {
    this.phase = 'converged';
    this.autoRunning = false;
    this.inertia = computeInertia(this.points, this.centroids);
    for (const c of this.centroids) {
      c.stabilized = true;
      c.checkAnim = 0.02;
      this.spawnSparkles(c.x, c.y, c.color, 14);
    }
    this.audio.playStabilized();
    this.checkOutliers();

    // Check scenario completion rules
    if (this.scenario.id === 'rings') {
      this.ringsTriedKMeans = true;
      this.ui.showToast('K-Means sliced the rings! Now try Density Mode (DBSCAN).');
      this.triggerConceptIfUnseen('density_vs_kmeans');
    } else if (this.scenario.optimalK > 0) {
      if (this.k === this.scenario.optimalK) {
        this.markScenarioComplete(this.scenario.id);
      } else {
        this.ui.showToast(
          `Stabilized with K=${this.k}! Try the Elbow Method to find the optimal K.`,
        );
      }
    } else {
      this.ui.showToast('Clusters stabilized with green checkmarks!');
    }

    this.syncUI();
  }

  toggleAutoRun(): void {
    void this.audio.initAndUnlock();
    if (this.mode !== 'kmeans') return;
    if (this.phase === 'uninitialized') {
      this.initCentroids();
    }
    if (this.phase === 'converged') return;
    this.autoRunning = !this.autoRunning;
    this.autoTimer = 0.1;
    this.audio.playClick();
    this.syncUI();
  }

  toggleDensityMode(): void {
    void this.audio.initAndUnlock();
    if (this.mode === 'dbscan') {
      this.mode = 'kmeans';
      this.phase = 'uninitialized';
      this.centroids = [];
      for (const p of this.points) p.cluster = -1;
      this.audio.playClick();
      this.syncUI();
      return;
    }
    this.runDensityMode();
  }

  runDensityMode(): void {
    this.mode = 'dbscan';
    this.autoRunning = false;
    this.centroids = [];
    this.outlierInfo = null;
    this.phase = 'converged';
    const found = runDBSCAN(this.points, 0.098, 3);
    this.audio.playDensitySuccess();

    // Celebratory sparkles around the discovered clusters
    for (let c = 0; c < Math.min(found, 4); c++) {
      const members = this.points.filter((p) => p.cluster === c);
      if (members.length > 0) {
        const sample = members[Math.floor(members.length / 2)];
        const col = CLUSTER_PALETTE[c % CLUSTER_PALETTE.length].main;
        this.spawnSparkles(sample.x, sample.y, col, 14);
      }
    }

    if (this.scenario.id === 'rings' && found >= 2) {
      this.markScenarioComplete('rings');
      this.ui.showToast('Awesome! Density Clustering cleanly separated both rings!');
    } else {
      this.ui.showToast(`Density Mode found ${found} natural neighborhood(s)!`);
    }
    this.syncUI();
  }

  private markScenarioComplete(id: ScenarioId): void {
    if (!this.progress.completedScenarios.includes(id)) {
      this.progress.completedScenarios.push(id);
      this.progress.score += 100;
      this.ui.showToast(`Challenge Complete: ${this.scenario.shortName}! (+100 pts)`);

      const allDone = CORE_SCENARIO_IDS.every((cid) =>
        this.progress.completedScenarios.includes(cid),
      );
      if (allDone && !this.progress.certificateUnlocked) {
        this.progress.certificateUnlocked = true;
        this.progress.score += 250;
        this.ui.showToast('All Challenges Mastered! Certificate Unlocked!');
        window.setTimeout(() => this.openCertificate(), 900);
      }
      this.persistProgress();
    } else {
      this.ui.showToast(`Stabilized at optimal K=${this.k}!`);
    }
  }

  private checkOutliers(): void {
    if (this.mode !== 'kmeans' || this.centroids.length === 0) {
      this.outlierInfo = null;
      return;
    }
    const info = detectOutlierPull(this.points, this.centroids);
    this.outlierInfo = info;
    if (info && !this.outlierPopupShownThisRun) {
      this.outlierPopupShownThisRun = true;
      this.audio.playOutlierAlert();
      this.ui.showToast('Outlier Alert! See how that lone dot tugs the centroid?');
      this.triggerConceptIfUnseen('outliers');
    }
  }

  private triggerConceptIfUnseen(id: ConceptId): void {
    if (this.progress.seenConcepts.includes(id)) return;
    this.progress.seenConcepts.push(id);
    this.activeConcept = id;
    this.audio.playPopup();
    this.ui.showConcept(id);
    this.persistProgress();
  }

  openElbowModal(): void {
    void this.audio.initAndUnlock();
    this.audio.playPopup();
    this.ui.openElbowChart(this.points, this.k, this.scenario.optimalK);
  }

  openCertificate(): void {
    void this.audio.initAndUnlock();
    this.audio.playPopup();
    this.ui.openCertificate(
      this.progress.completedScenarios,
      this.progress.score,
      this.progress.certificateUnlocked,
    );
  }

  dismissModal(): void {
    this.activeConcept = null;
    this.ui.dismissAllModals();
  }

  private spawnSparkles(nx: number, ny: number, color: string, count: number): void {
    const palette = [color, '#FFD166', '#2FA880', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const speed = 0.08 + Math.random() * 0.14;
      this.sparkles.push({
        x: nx,
        y: ny,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        size: 5 + Math.random() * 6,
        color: palette[i % palette.length],
        life: 0,
        maxLife: 0.65 + Math.random() * 0.45,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 6,
      });
    }
  }

  private syncUI(): void {
    this.ui.syncState({
      scenario: this.scenario,
      completedScenarios: this.progress.completedScenarios,
      k: this.k,
      mode: this.mode,
      phase: this.phase,
      autoRunning: this.autoRunning,
      iteration: this.iteration,
      dotCount: this.points.length,
      inertia: this.inertia,
      score: this.progress.score,
      dropMode: this.dropMode,
      showVoronoi: this.showVoronoi,
      muted: this.audio.isMuted(),
      tutorialStep: this.tutorialStep,
      tutorialDotsDropped: this.tutorialDotsDropped,
      ringsTriedKMeans: this.ringsTriedKMeans,
      certificateUnlocked: this.progress.certificateUnlocked,
    });
  }

  private stepSimulation(dt: number): void {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.time += clampedDt;

    // Dot pop-in animations
    for (const p of this.points) {
      if (p.spawnAnim < 1) {
        p.spawnAnim = Math.min(1, p.spawnAnim + clampedDt * 4.5);
      }
    }

    // Smooth centroid gliding animation
    if (this.phase === 'gliding') {
      this.glideProgress = Math.min(1, this.glideProgress + clampedDt / this.glideDuration);
      const t = 1 - Math.pow(1 - this.glideProgress, 3); // Ease-out cubic
      for (const c of this.centroids) {
        c.x = c.startX + (c.targetX - c.startX) * t;
        c.y = c.startY + (c.targetY - c.startY) * t;
      }
      if (this.glideProgress >= 1) {
        this.finishGlide();
      }
    }

    // Checkmark pop-in on stabilized centroids
    for (const c of this.centroids) {
      if (c.stabilized && c.checkAnim < 1) {
        c.checkAnim = Math.min(1, c.checkAnim + clampedDt * 3.5);
      }
    }

    // Auto-run timer
    if (this.autoRunning && this.phase === 'assigned') {
      this.autoTimer -= clampedDt;
      if (this.autoTimer <= 0) {
        this.autoTimer = 0.55;
        this.stepKMeans();
      }
    }

    // Sparkles update
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.life += clampedDt;
      s.x += s.vx * clampedDt;
      s.y += s.vy * clampedDt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      s.rotation += s.vRot * clampedDt;
      if (s.life >= s.maxLife) {
        this.sparkles.splice(i, 1);
      }
    }
  }

  private renderFrame(): void {
    this.renderer.render({
      screen: this.screen,
      scenario: this.scenario,
      mode: this.mode,
      phase: this.phase,
      points: this.points,
      centroids: this.centroids,
      sparkles: this.sparkles,
      outlierInfo: this.outlierInfo,
      showVoronoi: this.showVoronoi,
      time: this.time,
      hoverPos: this.hoverPos,
      dropMode: this.dropMode,
      canDropDots: this.scenario.allowDropDots,
    });
  }

  private startLoop(): void {
    const tick = (ts: number) => {
      this.rafId = window.requestAnimationFrame(tick);
      if (this.lastTimestamp === 0) this.lastTimestamp = ts;
      const dt = (ts - this.lastTimestamp) / 1000;
      this.lastTimestamp = ts;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.renderFrame();
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private getSnapshot(): GameStateSnapshot {
    const firstC = this.centroids[0];
    return {
      screen: this.screen,
      scenarioId: this.scenario.id,
      mode: this.mode,
      phase: this.phase,
      k: this.k,
      iteration: this.iteration,
      dotCount: this.points.length,
      inertia: this.inertia,
      score: this.progress.score,
      lives: 3,
      completedCount: this.progress.completedScenarios.length,
      certificateUnlocked: this.progress.certificateUnlocked,
      tutorialStep: this.tutorialStep,
      activeConcept: this.activeConcept,
      player: firstC ? { x: firstC.x, y: firstC.y } : { x: 0.5, y: 0.5 },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state(): GameStateSnapshot {
        return self.getSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.renderFrame();
      },
      pause(): void {
        self.paused = true;
      },
      resume(): void {
        self.paused = false;
      },
      startGame: () => self.startGame(),
      selectScenario: (id: ScenarioId) => self.selectScenario(id),
      setK: (k: number) => self.setK(k),
      initCentroids: () => self.initCentroids(),
      stepKMeans: () => self.stepKMeans(),
      toggleAutoRun: () => self.toggleAutoRun(),
      runDensityMode: () => self.runDensityMode(),
      openElbowModal: () => self.openElbowModal(),
      openCertificate: () => self.openCertificate(),
      dismissModal: () => self.dismissModal(),
      dropDotAt: (nx: number, ny: number, asOutlier = false) =>
        self.dropDotAt(nx, ny, asOutlier),
    };
  }

  dispose(): void {
    window.cancelAnimationFrame(this.rafId);
    this.audio.dispose();
  }
}

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if font loading fails
    }
  }
  new ClusterQuestApp();
}

void boot();
