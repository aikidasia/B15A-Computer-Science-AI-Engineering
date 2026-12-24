import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { LEVELS } from './levels';
import { QAgent } from './qlearning';
import { LabAudio } from './audio';
import { WarehouseScene } from './scenes/WarehouseScene';
import { HudController } from './ui/HudController';
import { ConceptId, GameStateSnapshot, ToolType } from './types';

interface SavedProgress {
  completedLevels: number[];
  seenConcepts: ConceptId[];
  tutorialDone: boolean;
}

const DEFAULT_SAVE: SavedProgress = {
  completedLevels: [],
  seenConcepts: [],
  tutorialDone: false,
};

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as any)?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite');
  const texturer = nodes?.getNode?.('TexturerTileSprite');
  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (this: any, ctx: any, go: any, el: any) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f.u0 === 0 &&
      f.v0 === 1 &&
      f.u1 === 1 &&
      f.v1 === 0;
    submitter._renderOptions.wrapFrame = !hwRepeat;
    if (hwRepeat) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

class QBotDeliveryLab {
  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private levelIndex = 0;
  private running = false;
  private wasRunningBeforeModal = false;
  private speed = 1;
  private activeTool: ToolType = 'breadcrumb';
  private levelWinShown = false;

  private agent: QAgent;
  private audio: LabAudio;
  private scene: WarehouseScene;
  private hud: HudController;
  private game!: Phaser.Game;

  private completedLevels: Set<number> = new Set();
  private seenConcepts: Set<ConceptId> = new Set();
  private tutorialDone = false;

  constructor() {
    this.agent = new QAgent(LEVELS[0]);
    this.audio = new LabAudio();
    this.scene = new WarehouseScene();
    this.scene.bindSystems(this.agent, this.audio);

    this.hud = new HudController({
      onStartGame: () => this.startGame(),
      onSelectLevel: (idx) => this.selectLevel(idx),
      onTogglePlay: () => this.togglePlay(),
      onStepOnce: () => this.stepOnce(),
      onResetQ: () => this.resetQ(),
      onSetSpeed: (sp) => this.setSpeed(sp),
      onSetEpsilon: (eps) => this.setEpsilon(eps),
      onSetGamma: (g) => this.setGamma(g),
      onSelectTool: (t) => this.setTool(t),
      onToggleMute: () => {
        this.audio.toggleMute();
        this.syncAll();
      },
      onTutorialStartSim: () => {
        if (!this.running) this.togglePlay();
      },
      onModalPause: (paused) => {
        if (paused) {
          this.wasRunningBeforeModal = this.running;
          this.running = false;
          this.scene.setRunning(false);
        } else {
          if (this.wasRunningBeforeModal) {
            this.running = true;
            this.scene.setRunning(true);
          }
        }
        this.syncAll();
      },
    });

    this.init();
  }

  private async init(): Promise<void> {
    // Load offline fonts & saved progress
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
    const saved = await loadState<SavedProgress>('qbot_progress_v1', DEFAULT_SAVE);
    saved.completedLevels.forEach((i) => this.completedLevels.add(i));
    saved.seenConcepts.forEach((c) => this.seenConcepts.add(c));
    this.tutorialDone = Boolean(saved.tutorialDone);

    this.audio.preload();

    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#0b1120',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat,
      },
      scene: [this.scene],
    });

    // WebGL context loss safeguard
    this.game.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.running = false;
      this.scene.setRunning(false);
    });

    this.scene.eventsBus.on('stepCompleted', (res) => {
      if (this.screen !== 'playing') return;

      // Just-in-time educational pop-ups
      if (res.event === 'goal' && this.agent.totalDeliveries === 1) {
        this.triggerConceptOnce('qtable');
      } else if (res.rewardHackDetected) {
        this.hud.showToast(
          'Reward-Hacking Loop detected! Q-Bot is farming breadcrumbs instead of delivering. Try Erasing adjacent +Rewards!',
          'danger',
          6000
        );
        this.triggerConceptOnce('reward_hacking');
      } else if (res.episodeEnded && this.agent.episode === 4) {
        this.triggerConceptOnce('exploration');
      }

      // Check level mastery convergence
      if (this.agent.levelMastered && !this.levelWinShown) {
        this.levelWinShown = true;
        this.completedLevels.add(this.levelIndex);
        this.persistProgress();
        this.audio.playLevelComplete();
        const hasNext = this.levelIndex < LEVELS.length - 1;
        this.hud.showLevelCompleteModal(
          this.levelIndex,
          this.agent.getAverageDeliverySteps(),
          hasNext,
          () => {
            if (hasNext) this.selectLevel(this.levelIndex + 1);
            else this.selectLevel(0);
          }
        );
      }

      this.syncAll();
    });

    this.scene.eventsBus.on('tileEdited', () => {
      this.syncAll();
    });

    this.exposeWindowHandle();
    this.syncAll();
  }

  private persistProgress(): void {
    saveState<SavedProgress>('qbot_progress_v1', {
      completedLevels: Array.from(this.completedLevels),
      seenConcepts: Array.from(this.seenConcepts),
      tutorialDone: this.tutorialDone,
    });
  }

  private triggerConceptOnce(id: ConceptId): void {
    if (this.seenConcepts.has(id) || this.hud.isModalOpen()) return;
    this.seenConcepts.add(id);
    this.persistProgress();
    this.hud.showConceptModal(id);
  }

  public startGame(): void {
    if (this.screen === 'playing') return;
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.screen = 'playing';
    this.scene.setDemoMode(false);
    this.hud.showGameplay();

    // Load fresh Level 1 so demo Q-table doesn't spoil learning
    this.selectLevel(0, false);

    if (!this.tutorialDone) {
      this.tutorialDone = true;
      this.persistProgress();
      this.hud.startTutorial();
    } else {
      this.running = true;
      this.scene.setRunning(true);
    }
    this.syncAll();
  }

  public selectLevel(index: number, playSfx = true): void {
    const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.levelIndex = clamped;
    this.levelWinShown = false;
    this.running = false;
    this.scene.setRunning(false);
    this.agent.loadLevel(LEVELS[clamped]);
    this.scene.rebuildBoard();

    if (playSfx) this.audio.playClick();

    const introConcept = LEVELS[clamped].introConcept;
    if (introConcept && this.screen === 'playing') {
      this.triggerConceptOnce(introConcept);
    }

    this.syncAll();
  }

  private togglePlay(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.running = !this.running;
    this.scene.setRunning(this.running);
    this.syncAll();
  }

  private stepOnce(): void {
    this.audio.unlockAndStartBgm();
    this.running = false;
    this.scene.setRunning(false);
    this.scene.performSingleStep();
    this.syncAll();
  }

  private resetQ(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.levelWinShown = false;
    this.agent.resetQTable();
    this.scene.rebuildBoard();
    this.hud.showToast('Q-Table erased! Q-Bot starts learning with a fresh brain.', 'warn', 3000);
    this.syncAll();
  }

  private setSpeed(sp: number): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.speed = sp;
    this.scene.setSpeed(sp);
    this.syncAll();
  }

  private setEpsilon(eps: number): void {
    this.agent.epsilon = Math.max(0, Math.min(1, eps));
    this.syncAll();
  }

  private setGamma(gamma: number): void {
    this.agent.gamma = Math.max(0.1, Math.min(0.99, gamma));
    this.syncAll();
  }

  private setTool(tool: ToolType): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.activeTool = tool;
    this.scene.setTool(tool);
    this.syncAll();
  }

  public getStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.agent.score,
      lives: 3,
      levelIndex: this.levelIndex,
      levelName: LEVELS[this.levelIndex].name,
      episode: this.agent.episode,
      deliveries: this.agent.totalDeliveries,
      avgSteps: this.agent.getAverageDeliverySteps(),
      masteryCount: this.agent.getMasteryCount(),
      requiredMastery: LEVELS[this.levelIndex].requiredStreak,
      running: this.running,
      speed: this.speed,
      epsilon: this.agent.epsilon,
      gamma: this.agent.gamma,
      activeTool: this.activeTool,
      breadcrumbsLeft: this.agent.breadcrumbsLeft,
      cautionsLeft: this.agent.cautionsLeft,
      player: { row: this.agent.botRow, col: this.agent.botCol },
      unlockedLevels: LEVELS.length,
      completedLevels: Array.from(this.completedLevels),
    };
  }

  private syncAll(): void {
    const snap = this.getStateSnapshot();
    this.hud.sync(snap, this.audio.isMuted());
    if (window.game) {
      window.game.state = snap;
    }
  }

  private exposeWindowHandle(): void {
    window.game = {
      state: this.getStateSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 15));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.scene.advanceSimulation(dt);
        }
        this.syncAll();
      },
      pause: () => {
        this.running = false;
        this.scene.setRunning(false);
        this.syncAll();
      },
      resume: () => {
        this.running = true;
        this.scene.setRunning(true);
        this.syncAll();
      },
      startLevel: (index: number) => {
        if (this.screen === 'title') this.startGame();
        this.selectLevel(index, false);
      },
      setParams: ({ epsilon, gamma, speed }) => {
        if (epsilon !== undefined) this.setEpsilon(epsilon);
        if (gamma !== undefined) this.setGamma(gamma);
        if (speed !== undefined) this.setSpeed(speed);
      },
    };
  }
}

new QBotDeliveryLab();
