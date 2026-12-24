import Phaser from 'phaser';
import { AudioController } from './audio';
import { STAGES } from './data/levels';
import { ConstellationScene } from './scenes/ConstellationScene';
import { attachAutoSave, DEFAULT_SAVE, hydrateSave, persistSave } from './storage';
import { SaveData, StageConfig } from './types';
import { UIManager } from './ui/UIManager';

async function bootstrap(): Promise<void> {
  // Ensure offline OFL fonts are ready before Phaser renders text
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed if fonts API rejects
    }
  }

  const audio = new AudioController();
  void audio.preload();

  const ui = new UIManager();
  ui.setMutedIcon(audio.isMuted());

  let save: SaveData = { ...DEFAULT_SAVE, completedStages: [], seenConcepts: [] };
  hydrateSave().then((loaded) => {
    save = loaded;
    if (scene && scene.getGameStateSnapshot().screen === 'title') {
      ui.showTitle(save);
    }
  });

  const scene = new ConstellationScene();

  const beginStage = (stageIndex: number, resetScore = false): void => {
    audio.unlockAndStartBgm();
    const clamped = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
    const stage = STAGES[clamped];
    scene.startStage(clamped, resetScore);
    const total = stage.mode === 'vector' ? (stage.draggables?.length ?? 0) : (stage.minRequiredLinks ?? 2);
    ui.showGameplayHud(stage, scene.getScore(), 0, total);

    // Interactive Introductory Tutorial on first play of Stage 0
    if (clamped === 0 && !save.tutorialSeen) {
      save.tutorialSeen = true;
      void persistSave(save);
      scene.setModalOpen(true);
      ui.showTutorial(0);
      return;
    }

    // Automatic New-Concept Explanation Pop-up when a new mechanic appears
    if (stage.conceptPopup && !save.seenConcepts.includes(stage.conceptPopup.id)) {
      save.seenConcepts.push(stage.conceptPopup.id);
      void persistSave(save);
      scene.setModalOpen(true);
      ui.showConceptPopup(stage.conceptPopup);
    }
  };

  scene.configure(audio, {
    onHudUpdate: (score, completed, total) => {
      ui.updateScoreAndProgress(score, completed, total);
      if (score > save.bestScore) {
        save.bestScore = score;
      }
    },
    onMeterUpdate: (payload) => {
      ui.updateMeter(payload);
    },
    onToast: (message) => {
      ui.showToast(message);
    },
    onStageComplete: (stage: StageConfig, score: number) => {
      if (!save.completedStages.includes(stage.id)) {
        save.completedStages.push(stage.id);
      }
      const nextIdx = Math.min(STAGES.length - 1, scene.getCurrentStageIndex() + 1);
      save.unlockedStageIndex = Math.max(save.unlockedStageIndex, nextIdx);
      save.bestScore = Math.max(save.bestScore, score);
      void persistSave(save);

      const isFinal = scene.getCurrentStageIndex() >= STAGES.length - 1;
      scene.setModalOpen(true);
      ui.showStageComplete(stage, score, isFinal);
    },
  });

  ui.on('uiClick', () => {
    audio.unlockAndStartBgm();
    audio.playClick();
  });

  ui.on('toggleMute', () => {
    const muted = audio.toggleMute();
    ui.setMutedIcon(muted);
  });

  ui.on('startMission', () => {
    beginStage(0, true);
  });

  ui.on('selectStage', (idx) => {
    beginStage(idx, idx === 0);
  });

  ui.on('goHome', () => {
    scene.setPaused(false);
    scene.setModalOpen(false);
    scene.showTitleScreen();
    ui.showTitle(save);
  });

  ui.on('tutorialClosed', () => {
    scene.setModalOpen(false);
  });

  ui.on('conceptClosed', () => {
    scene.setModalOpen(false);
  });

  ui.on('nextStage', () => {
    const nextIdx = scene.getCurrentStageIndex() + 1;
    if (nextIdx < STAGES.length) {
      beginStage(nextIdx, false);
    } else {
      scene.showTitleScreen();
      ui.showTitle(save);
    }
  });

  ui.on('replayAll', () => {
    beginStage(0, true);
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0d0821',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  });

  // WebGL context loss resilience
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
    ui.showTitle(save);
  });

  attachAutoSave(() => save);

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return scene.getGameStateSnapshot();
    },
    sim(seconds: number) {
      scene.stepDeterministic(seconds);
    },
    pause() {
      scene.setPaused(true);
    },
    resume() {
      scene.setPaused(false);
    },
    startStage(index: number) {
      ui.closeModal();
      beginStage(index, index === 0);
    },
    solveCurrentStage() {
      scene.solveCurrentStage();
    },
  };
}

void bootstrap();
