import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import {
  CONCEPT_CARDS,
  NOZZLE_SPECS,
  REGIME_ORDER,
  REGIME_SPECS,
  TRIVIA_QUESTIONS,
} from './data/propulsionData';
import { computeTelemetry } from './simulation/propulsionPhysics';
import { LabAudio } from './audio/labAudio';
import { TestBayScene } from './scenes/TestBayScene';
import { HudController } from './ui/HudController';
import {
  CoreId,
  GameHandle,
  GameStateSnapshot,
  NozzleId,
  RegimeId,
  TestResult,
} from './types';

interface SavedProgress {
  unlockedRegimes: RegimeId[];
  bestScores: Record<RegimeId, number>;
  seenConcepts: string[];
  tutorialDone: boolean;
}

const SAVE_KEY = 'supersonic_nozzle_lab_v1';
const BURN_DURATION_SEC = 4.2;

class SupersonicNozzleLabApp {
  private game!: Phaser.Game;
  private scene!: TestBayScene;
  private audio: LabAudio;
  private hud: HudController;

  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private regime: RegimeId = 'sea_level';
  private coreId: CoreId | null = null;
  private nozzleId: NozzleId | null = null;
  private expansionRatio = 4.5;
  private isFiring = false;
  private burnElapsed = 0;
  private ispBoostActive = false;
  private tutorialStep = 0;
  private paused = false;

  private unlockedRegimes: RegimeId[] = ['sea_level'];
  private bestScores: Record<RegimeId, number> = {
    sea_level: 0,
    high_altitude: 0,
    vacuum: 0,
  };
  private seenConcepts = new Set<string>();
  private triviaIndex = 0;

  private lastFrameTs = 0;
  private rafId = 0;

  constructor() {
    this.audio = new LabAudio();
    this.hud = new HudController({
      onStartLab: () => this.startLab(),
      onSelectRegime: (id) => this.selectRegime(id),
      onMountCore: (id) => this.mountCore(id),
      onMountNozzle: (id) => this.mountNozzle(id),
      onSetRatio: (ratio) => this.setExpansionRatio(ratio),
      onIgniteToggle: () => {
        if (this.isFiring) this.abortTestFire();
        else this.startTestFire();
      },
      onSkipTutorial: () => this.skipTutorial(),
      onToggleMute: () => this.audio.toggleMute(),
      onOpenTrivia: () => this.openTrivia(),
      onTriviaAnswered: (correct) => this.handleTriviaAnswered(correct),
      onDragState: (kind) => this.scene?.setDragHighlight(kind),
      getRigDropBounds: () => this.scene?.getRigDropBounds() ?? null,
      playClick: () => this.audio.playClick(),
    });
  }

  public async init(): Promise<void> {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }

    const saved = await loadState<SavedProgress>(SAVE_KEY, {
      unlockedRegimes: ['sea_level'],
      bestScores: { sea_level: 0, high_altitude: 0, vacuum: 0 },
      seenConcepts: [],
      tutorialDone: false,
    });
    if (Array.isArray(saved.unlockedRegimes) && saved.unlockedRegimes.length > 0) {
      this.unlockedRegimes = saved.unlockedRegimes;
    }
    if (saved.bestScores) {
      this.bestScores = { ...this.bestScores, ...saved.bestScores };
    }
    if (Array.isArray(saved.seenConcepts)) {
      saved.seenConcepts.forEach((c) => this.seenConcepts.add(c));
    }

    this.scene = new TestBayScene();
    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#0A111F',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.scene],
    });

    this.hud.syncMuteLabel(this.audio.isMuted());
    this.registerWindowHandle();
    this.syncAll();

    // Start app tick loop for burn timer & audio modulation
    this.lastFrameTs = performance.now();
    const loop = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0, (ts - this.lastFrameTs) / 1000));
      this.lastFrameTs = ts;
      if (!this.paused) {
        this.tick(dt);
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  private getSnapshot(): GameStateSnapshot {
    const telemetry = computeTelemetry(
      this.regime,
      this.coreId,
      this.nozzleId,
      this.expansionRatio,
      this.ispBoostActive
    );
    const totalScore =
      this.bestScores.sea_level + this.bestScores.high_altitude + this.bestScores.vacuum;

    return {
      screen: this.screen,
      score: totalScore,
      lives: 3,
      regime: this.regime,
      coreId: this.coreId,
      nozzleId: this.nozzleId,
      expansionRatio: this.expansionRatio,
      isFiring: this.isFiring,
      burnProgress: this.isFiring ? Math.min(1, this.burnElapsed / BURN_DURATION_SEC) : 0,
      ispBoostActive: this.ispBoostActive,
      tutorialStep: this.tutorialStep,
      unlockedRegimes: [...this.unlockedRegimes],
      bestScores: { ...this.bestScores },
      telemetry,
      player: {
        core: this.coreId,
        nozzle: this.nozzleId,
        ratio: this.expansionRatio,
        regime: this.regime,
      },
    };
  }

  private syncAll(): void {
    const snap = this.getSnapshot();
    if (window.game) {
      window.game.state = snap;
    }
    this.hud.render(snap);
    if (this.scene && this.scene.scene?.isActive()) {
      this.scene.setTitlePreview(this.screen === 'title');
      if (this.screen === 'title') {
        this.scene.syncSimulationState({
          regime: 'sea_level',
          coreId: 'turbofan',
          nozzleId: 'medium',
          expansionRatio: 16,
          isFiring: false,
          burnProgress: 1,
          telemetry: computeTelemetry('sea_level', 'turbofan', 'medium', 16, false),
        });
      } else {
        this.scene.syncSimulationState({
          regime: snap.regime,
          coreId: snap.coreId,
          nozzleId: snap.nozzleId,
          expansionRatio: snap.expansionRatio,
          isFiring: snap.isFiring,
          burnProgress: snap.burnProgress,
          telemetry: snap.telemetry,
        });
      }
    }
  }

  private tick(dt: number): void {
    if (!this.isFiring || this.hud.isModalOpen()) return;
    this.burnElapsed += dt;
    const snap = this.getSnapshot();
    this.audio.updateBurn(dt, snap.telemetry);

    if (this.burnElapsed >= BURN_DURATION_SEC) {
      this.finishTestFire();
    } else {
      this.syncAll();
    }
  }

  public startLab(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.screen = 'playing';
    // Start with empty rig during tutorial so player experiences assembling their first engine!
    if (this.tutorialStep === 0 && !this.coreId && !this.nozzleId) {
      this.coreId = null;
      this.nozzleId = null;
    }
    this.syncAll();
  }

  public selectRegime(id: RegimeId): void {
    if (!this.unlockedRegimes.includes(id)) return;
    if (this.isFiring) this.abortTestFire();
    this.regime = id;
    this.syncAll();

    if (id === 'high_altitude') {
      this.triggerConceptOnce('high_altitude_intro');
    } else if (id === 'vacuum') {
      this.triggerConceptOnce('vacuum_intro');
    }
  }

  public mountCore(id: CoreId): void {
    this.audio.unlockAndStartBgm();
    this.audio.playSnap();
    this.coreId = id;
    if (this.tutorialStep === 0) {
      this.tutorialStep = 1;
    }
    this.syncAll();
  }

  public mountNozzle(id: NozzleId): void {
    this.audio.unlockAndStartBgm();
    this.audio.playSnap();
    this.nozzleId = id;
    // Set expansion ratio to the nozzle's default for intuitive feedback
    this.expansionRatio = NOZZLE_SPECS[id].defaultRatio;
    if (this.tutorialStep === 1) {
      this.tutorialStep = 2;
      this.triggerConceptOnce('de_laval');
    }
    this.syncAll();
  }

  public setExpansionRatio(ratio: number): void {
    this.expansionRatio = Math.max(2, Math.min(50, Math.round(ratio * 2) / 2));
    if (this.tutorialStep === 2 && Math.abs(this.expansionRatio - 4.5) <= 2.5) {
      this.tutorialStep = 3;
    }
    this.syncAll();
  }

  public startTestFire(): void {
    if (!this.coreId || !this.nozzleId) return;
    this.audio.unlockAndStartBgm();
    this.isFiring = true;
    this.burnElapsed = 0;
    if (this.tutorialStep === 3) {
      this.tutorialStep = -1;
    }
    const snap = this.getSnapshot();
    this.audio.startBurn(snap.telemetry);
    this.syncAll();

    // Auto-explain notable physical phenomena the first time player creates them
    const mode = snap.telemetry.plumeMode;
    if (mode === 'flameout') {
      this.triggerConceptOnce('flameout');
    } else if (mode === 'over_expanded' || mode === 'severe_over_expanded') {
      this.triggerConceptOnce('over_expanded');
    } else if (mode === 'under_expanded') {
      this.triggerConceptOnce('under_expanded');
    }
  }

  public abortTestFire(): void {
    this.isFiring = false;
    this.burnElapsed = 0;
    this.audio.stopBurn();
    this.syncAll();
  }

  private finishTestFire(): void {
    this.isFiring = false;
    this.burnElapsed = 0;
    this.audio.stopBurn();

    const snap = this.getSnapshot();
    const t = snap.telemetry;
    const score = t.scoreEstimate;

    // Update best score
    if (score > (this.bestScores[this.regime] || 0)) {
      this.bestScores[this.regime] = score;
    }

    // Unlock next altitude regime on >= 65 score
    let unlockedNext: RegimeId | null = null;
    const currIdx = REGIME_ORDER.indexOf(this.regime);
    if (score >= 65 && currIdx >= 0 && currIdx < REGIME_ORDER.length - 1) {
      const nextId = REGIME_ORDER[currIdx + 1];
      if (!this.unlockedRegimes.includes(nextId)) {
        this.unlockedRegimes.push(nextId);
        unlockedNext = nextId;
      } else {
        unlockedNext = nextId;
      }
    }

    // Consume one-shot Isp trivia boost after a completed test firing
    this.ispBoostActive = false;
    this.persistProgress();
    this.syncAll();

    const grade: TestResult['grade'] =
      score >= 88 ? 'GOLD' : score >= 74 ? 'SILVER' : score >= 65 ? 'BRONZE' : 'RETRY';
    this.audio.playCertify(grade !== 'RETRY');

    const result: TestResult = {
      regimeId: this.regime,
      score,
      grade,
      isp: t.isp,
      twr: t.twr,
      efficiencyPct: t.efficiencyPct,
      plumeMode: t.plumeMode,
      unlockedNextRegime: unlockedNext,
      feedback:
        grade === 'GOLD'
          ? `Outstanding propulsion tuning! ${t.statusExplanation}`
          : grade === 'RETRY'
          ? `${t.statusExplanation} Tip: ${REGIME_SPECS[this.regime].plainTip}`
          : `Solid firing! ${t.statusExplanation}`,
    };

    if (!this.hud.isModalOpen()) {
      this.hud.showResultsModal(result, (nextId) => this.selectRegime(nextId));
    }
  }

  public skipTutorial(): void {
    this.tutorialStep = -1;
    // Mount a starter Sea-Level setup if rig is empty
    if (!this.coreId) this.coreId = 'turbofan';
    if (!this.nozzleId) this.nozzleId = 'narrow';
    this.expansionRatio = 4.5;
    this.persistProgress();
    this.syncAll();
  }

  public openTrivia(): void {
    const q = TRIVIA_QUESTIONS[this.triviaIndex % TRIVIA_QUESTIONS.length];
    this.triviaIndex += 1;
    this.hud.showTriviaModal(q);
  }

  private handleTriviaAnswered(correct: boolean): void {
    if (correct) {
      this.ispBoostActive = true;
      this.audio.playTriviaSuccess();
    } else {
      this.audio.playTriviaWrong();
    }
    this.syncAll();
  }

  private triggerConceptOnce(conceptId: string): void {
    if (this.seenConcepts.has(conceptId)) return;
    const card = CONCEPT_CARDS[conceptId];
    if (!card) return;
    this.seenConcepts.add(conceptId);
    this.persistProgress();
    if (!this.hud.isModalOpen()) {
      this.hud.showConceptModal(card);
    }
  }

  private persistProgress(): void {
    saveState<SavedProgress>(SAVE_KEY, {
      unlockedRegimes: this.unlockedRegimes,
      bestScores: this.bestScores,
      seenConcepts: Array.from(this.seenConcepts),
      tutorialDone: this.tutorialStep < 0,
    }).catch(() => {});
  }

  private registerWindowHandle(): void {
    const handle: GameHandle = {
      state: this.getSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.tick(dt);
          if (this.scene && this.scene.scene?.isActive()) {
            this.scene.stepSimulation(dt);
          }
        }
        this.syncAll();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startLab: () => this.startLab(),
      selectRegime: (id) => this.selectRegime(id),
      mountCore: (id) => this.mountCore(id),
      mountNozzle: (id) => this.mountNozzle(id),
      setExpansionRatio: (ratio) => this.setExpansionRatio(ratio),
      startTestFire: () => this.startTestFire(),
      abortTestFire: () => this.abortTestFire(),
      openTrivia: () => this.openTrivia(),
      skipTutorial: () => this.skipTutorial(),
    };
    window.game = handle;
  }
}

const app = new SupersonicNozzleLabApp();
app.init().catch((err) => {
  console.error('Failed to initialize Supersonic Nozzle Lab:', err);
});
