import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio/LabAudio';
import { SCENARIOS, TUTORIAL_STEPS } from './data/scenarios';
import { LabScene } from './scenes/LabScene';
import { BridgePhysics } from './sim/BridgePhysics';
import {
  BridgeControlState,
  ConceptId,
  GameScreen,
  SimulationTelemetry,
} from './types';
import { HudController } from './ui/HudController';

interface SavedProgress {
  completedIds: string[];
  seenConcepts: ConceptId[];
  bestScore: number;
}

class BridgeResonanceGame {
  private physics = new BridgePhysics();
  private audio = new LabAudio();
  private hud!: HudController;
  private scene!: LabScene;
  private phaserGame!: Phaser.Game;

  private screen: GameScreen = 'title';
  private paused = false;
  private scenarioIndex = 0;
  private score = 0;
  private lives = 3;
  private tutorialStepIndex = 0;
  private tutorialCompleted = false;
  private resultShown = false;

  private completedIds = new Set<string>();
  private seenConcepts = new Set<ConceptId>();

  private controls: BridgeControlState = {
    stiffness: 40,
    vents: 0,
    dampers: 10,
    sandboxWindMph: 42,
  };

  private telemetry: SimulationTelemetry;

  constructor() {
    this.telemetry = this.physics.step(0, this.controls, SCENARIOS[0], {
      isTitleDemo: true,
    });
  }

  public boot(): void {
    void this.audio.preload();
    void this.hydrateProgress();

    this.hud = new HudController({
      onStartGame: () => this.startGame(),
      onControlChange: (key, val) => this.handleControlInput(key, val),
      onConceptDismiss: () => this.handleConceptDismiss(),
      onSelectScenario: (idx) => this.loadScenario(idx, true),
      onRetryScenario: () => this.loadScenario(this.scenarioIndex, true),
      onNextScenario: () => {
        const nextIdx = Math.min(SCENARIOS.length - 1, this.scenarioIndex + 1);
        this.loadScenario(nextIdx, true);
      },
      onToggleMute: () => {
        this.audio.unlockAndStart();
        return this.audio.toggleMute();
      },
      onModalPauseChange: (isPaused) => {
        this.paused = isPaused;
      },
      onUiClick: () => {
        this.audio.unlockAndStart();
        this.audio.playClick();
      },
    });
    this.hud.setMuteLabel(this.audio.isMuted());

    this.scene = new LabScene();
    this.scene.bindEngine({
      getRenderData: () => ({
        controls: this.controls,
        telemetry: this.telemetry,
        vortexPhase: this.physics.vortexPhase,
        naturalPhase: this.physics.naturalPhase,
        isTitle: this.screen === 'title',
      }),
      onStep: (dt) => this.stepSimulation(dt),
      onReady: () => {
        if (this.screen === 'title') {
          this.hud.showTitle();
        }
      },
    });

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#06101c',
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

    this.bindKeyboardShortcuts();
    this.registerWindowHandle();
  }

  private async hydrateProgress(): Promise<void> {
    try {
      const saved = await loadState<SavedProgress>('bridge_resonance_progress_v1', {
        completedIds: [],
        seenConcepts: [],
        bestScore: 0,
      });
      for (const id of saved.completedIds || []) this.completedIds.add(id);
      for (const c of saved.seenConcepts || []) this.seenConcepts.add(c);
      this.score = Math.max(this.score, saved.bestScore || 0);
    } catch {
      // Fallback cleanly if storage is unavailable
    }
  }

  private bindKeyboardShortcuts(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        this.audio.unlockAndStart();
        this.hud.setMuteLabel(this.audio.toggleMute());
        return;
      }
      if (this.screen !== 'playing' || this.paused) return;

      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.handleControlInput('stiffness', Math.min(100, this.controls.stiffness + 4));
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.handleControlInput('stiffness', Math.max(0, this.controls.stiffness - 4));
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        this.handleControlInput('vents', Math.min(100, this.controls.vents + 5));
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        this.handleControlInput('vents', Math.max(0, this.controls.vents - 5));
      } else if (e.key === 'e' || e.key === 'E') {
        this.handleControlInput('dampers', Math.min(100, this.controls.dampers + 5));
      } else if (e.key === 'q' || e.key === 'Q') {
        this.handleControlInput('dampers', Math.max(0, this.controls.dampers - 5));
      }
    });
  }

  public startGame(): void {
    this.audio.unlockAndStart();
    this.audio.playClick();
    this.screen = 'playing';
    this.lives = 3;
    this.hud.showGameplay();
    this.loadScenario(0, true);
  }

  public loadScenario(index: number, triggerIntroConcept = false): void {
    this.scenarioIndex = Math.max(0, Math.min(SCENARIOS.length - 1, index));
    const sc = SCENARIOS[this.scenarioIndex];

    this.physics.reset();
    this.scene?.resetCollapse();
    this.resultShown = false;
    this.paused = false;
    this.screen = 'playing';

    this.controls = {
      stiffness: sc.initialControls.stiffness,
      vents: sc.initialControls.vents,
      dampers: sc.initialControls.dampers,
      sandboxWindMph: 42,
    };

    this.tutorialStepIndex = 0;
    this.tutorialCompleted = !sc.isTutorial;

    this.telemetry = this.physics.step(0, this.controls, sc, {
      protectTutorial: sc.isTutorial && !this.tutorialCompleted,
    });

    this.hud.hideAllModals();
    this.hud.syncScenario(sc, this.controls, this.completedIds);
    this.hud.syncTelemetry(this.telemetry, sc);
    this.updateMentorGuidance();

    if (
      triggerIntroConcept &&
      !sc.isTutorial &&
      sc.introConcept &&
      !this.seenConcepts.has(sc.introConcept)
    ) {
      this.seenConcepts.add(sc.introConcept);
      this.saveProgress();
      this.hud.showConceptModal(sc.introConcept);
    }
  }

  private handleControlInput(key: keyof BridgeControlState, value: number): void {
    this.audio.unlockAndStart();
    const prev = this.controls[key];
    if (prev === value) return;
    this.controls[key] = value;

    if (key === 'vents') {
      this.audio.playVent();
    } else if (key === 'dampers') {
      this.audio.playDamper();
    } else {
      this.audio.playSlider();
    }

    this.hud.syncControls(this.controls);
  }

  private handleConceptDismiss(): void {
    this.paused = this.hud.hasAnyModalOpen();
    this.updateMentorGuidance();
  }

  private updateMentorGuidance(): void {
    const sc = SCENARIOS[this.scenarioIndex];
    if (sc.isTutorial && !this.tutorialCompleted) {
      const step = TUTORIAL_STEPS[this.tutorialStepIndex];
      if (step) {
        this.hud.setMentorGuidance(step.mentorTitle, step.mentorPrompt, step.highlightControl);
        return;
      }
    }
    this.hud.setMentorGuidance(
      'DR. ELENA VANCE • STRUCTURAL MENTOR',
      sc.mentorTip,
      null
    );
  }

  public stepSimulation(dt: number): void {
    const sc = SCENARIOS[this.scenarioIndex];

    if (this.screen === 'title') {
      // Live dramatic bridge resonance demo behind title screen
      this.controls.stiffness = 40;
      this.controls.vents = 0;
      this.controls.dampers = 8;
      this.telemetry = this.physics.step(dt, this.controls, SCENARIOS[0], {
        isTitleDemo: true,
      });
      this.audio.updateWind(this.telemetry.windMph, false);
      return;
    }

    if (this.paused || this.resultShown) {
      this.audio.updateWind(this.telemetry.windMph, false);
      return;
    }

    const protectTutorial = Boolean(sc.isTutorial && !this.tutorialCompleted);
    this.telemetry = this.physics.step(dt, this.controls, sc, {
      protectTutorial,
    });

    this.hud.syncTelemetry(this.telemetry, sc);
    this.audio.updateWind(this.telemetry.windMph, true);

    if (this.telemetry.isDanger && !this.telemetry.failed) {
      this.audio.playAlarmPulse();
    }

    // Advance guided interactive tutorial steps
    if (sc.isTutorial && !this.tutorialCompleted) {
      const currentStep = TUTORIAL_STEPS[this.tutorialStepIndex];
      if (currentStep && currentStep.checkComplete(this.controls, this.telemetry)) {
        this.audio.playClick();
        this.tutorialStepIndex += 1;

        if (this.tutorialStepIndex < TUTORIAL_STEPS.length) {
          const nextStep = TUTORIAL_STEPS[this.tutorialStepIndex];
          this.updateMentorGuidance();
          if (nextStep.conceptToTrigger && !this.seenConcepts.has(nextStep.conceptToTrigger)) {
            this.seenConcepts.add(nextStep.conceptToTrigger);
            this.saveProgress();
            this.hud.showConceptModal(nextStep.conceptToTrigger);
          }
        } else {
          this.tutorialCompleted = true;
          this.updateMentorGuidance();
        }
      }
    }

    // Check pass / fail outcomes
    if (this.telemetry.failed) {
      this.resultShown = true;
      this.screen = 'gameover';
      this.lives = Math.max(0, this.lives - 1);
      this.audio.playFail();
      this.hud.showResultModal({
        passed: false,
        scenario: sc,
        hasNext: false,
        score: this.score,
      });
    } else if (sc.targetSeconds > 0 && this.telemetry.stableSeconds >= sc.targetSeconds) {
      this.resultShown = true;
      this.completedIds.add(sc.id);
      this.score += 250 + Math.round((100 - this.telemetry.stress) * 2);
      this.saveProgress();
      this.audio.playSuccess();
      this.hud.showResultModal({
        passed: true,
        scenario: sc,
        hasNext: this.scenarioIndex < SCENARIOS.length - 1,
        score: this.score,
      });
    }
  }

  private saveProgress(): void {
    void saveState<SavedProgress>('bridge_resonance_progress_v1', {
      completedIds: Array.from(this.completedIds),
      seenConcepts: Array.from(this.seenConcepts),
      bestScore: this.score,
    });
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return {
          screen: self.screen,
          score: self.score,
          lives: self.lives,
          scenarioId: SCENARIOS[self.scenarioIndex].id,
          scenarioIndex: self.scenarioIndex,
          completedScenarios: self.completedIds.size,
          paused: self.paused,
          controls: { ...self.controls },
          telemetry: { ...self.telemetry },
          player: { x: 0, y: Math.round(self.telemetry.displacement * 100) },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      startGame() {
        self.startGame();
      },
      loadScenario(index: number) {
        self.loadScenario(index, false);
      },
      setControls(partial: Partial<BridgeControlState>) {
        Object.assign(self.controls, partial);
        self.hud.syncControls(self.controls);
      },
    };
  }
}

const app = new BridgeResonanceGame();
void app.boot();
