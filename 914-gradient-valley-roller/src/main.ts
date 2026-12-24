import Phaser from 'phaser';
import { GameAudio } from './audio';
import { HudController } from './hud';
import { LEVELS } from './levels';
import { LandscapeScene } from './scenes/LandscapeScene';
import { OptimizerSimulation } from './simulation';
import { bindAutoSave, DEFAULT_SAVE, loadGameSave, persistGameSave } from './storage';
import { ConceptKey, OptimizerParams, RunSummary, SaveData } from './types';

async function bootstrap(): Promise<void> {
  // Wait briefly for offline fonts so Canvas & Phaser text render with Chakra Petch / Space Mono
  if (document.fonts?.ready) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]);
  }

  const sim = new OptimizerSimulation();
  const audio = new GameAudio();
  void audio.preload();

  let saveData: SaveData = structuredClone(DEFAULT_SAVE);
  try {
    saveData = await loadGameSave();
  } catch {
    saveData = structuredClone(DEFAULT_SAVE);
  }

  const markConceptSeen = (key: ConceptKey) => {
    if (!saveData.seenConcepts.includes(key)) {
      saveData.seenConcepts.push(key);
      void persistGameSave(saveData);
    }
  };

  let hud: HudController;

  const startLevel = (levelId: number) => {
    audio.unlockAndStartBgm();
    sim.startLevel(levelId);
    hud.showGameplay();

    const lvl = LEVELS.find((l) => l.id === levelId);
    if (lvl?.introConcept && !saveData.seenConcepts.includes(lvl.introConcept)) {
      markConceptSeen(lvl.introConcept);
      hud.openConceptModal(lvl.introConcept);
    }
  };

  hud = new HudController(sim, saveData, {
    onStartGame: (levelId) => startLevel(levelId),
    onResetRun: () => {
      audio.unlockAndStartBgm();
      sim.startLevel(sim.level.id);
      hud.showGameplay();
    },
    onHaltTraining: () => {
      audio.unlockAndStartBgm();
      audio.playHalt();
      sim.haltTraining();
    },
    onToggleMute: () => {
      audio.unlockAndStartBgm();
      return audio.toggleMute();
    },
    onParamChange: (key, value) => {
      audio.unlockAndStartBgm();
      sim.setParams({ [key]: value });
    },
    onClickSound: () => {
      audio.unlockAndStartBgm();
      audio.playClick();
    },
    onModalToggle: (open) => {
      sim.modalOpen = open;
    },
  });

  hud.setMutedLabel(audio.isMuted());

  // Wire simulation events to audio & HUD
  sim.on('bounce', (_x, _y, intensity) => audio.playBounce(intensity));
  sim.on('roll', (speed) => audio.playRoll(speed));
  sim.on('overfitStart', () => {
    audio.playFog();
    audio.playAlert();
  });
  sim.on('checkpointAlert', (active) => {
    if (active) audio.playAlert();
  });
  sim.on('tutorialStageChange', (stage) => {
    hud.syncSlidersFromSim();
    hud.updateTutorialBanner(stage);
  });
  sim.on('conceptTrigger', (key) => {
    markConceptSeen(key);
    hud.openConceptModal(key);
  });
  sim.on('stateUpdate', () => {
    hud.updateLiveHud();
  });
  sim.on('runComplete', (summary: RunSummary) => {
    if (summary.passed) {
      audio.playComplete();
      if (summary.levelId === 0) {
        saveData.tutorialCompleted = true;
      }
      const prev = saveData.records[summary.levelId];
      if (!prev || summary.stars > prev.stars || summary.finalValLoss < prev.bestValLoss) {
        saveData.records[summary.levelId] = {
          stars: Math.max(prev?.stars ?? 0, summary.stars),
          bestValLoss: Math.min(prev?.bestValLoss ?? 1.0, summary.finalValLoss),
        };
      }
      saveData.unlockedLevel = Math.max(saveData.unlockedLevel, Math.min(LEVELS.length - 1, summary.levelId + 1));
      hud.updateSaveData(saveData);
      void persistGameSave(saveData);
    }
    hud.openRunSummaryModal(summary);
  });

  bindAutoSave(() => saveData);

  // Keyboard shortcuts for desktop players (WASD/Arrows tune sliders, Space halts after epoch 8)
  window.addEventListener('keydown', (e) => {
    if (sim.screen === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      startLevel(saveData.tutorialCompleted ? 1 : 0);
      return;
    }
    if (sim.screen === 'playing' && !sim.modalOpen) {
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        sim.setParams({ learningRate: sim.params.learningRate + 0.05 });
        hud.syncSlidersFromSim();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        sim.setParams({ learningRate: sim.params.learningRate - 0.05 });
        hud.syncSlidersFromSim();
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        sim.setParams({ momentum: sim.params.momentum + 0.05 });
        hud.syncSlidersFromSim();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        sim.setParams({ momentum: sim.params.momentum - 0.05 });
        hud.syncSlidersFromSim();
      } else if ((e.code === 'Space' || e.code === 'Enter') && sim.epoch >= 8) {
        e.preventDefault();
        audio.playHalt();
        sim.haltTraining();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        sim.startLevel(sim.level.id);
        hud.showGameplay();
      } else if (e.code === 'KeyM') {
        const muted = audio.toggleMute();
        hud.setMutedLabel(muted);
      }
    } else if (sim.modalOpen && (e.code === 'Escape' || e.code === 'Enter')) {
      e.preventDefault();
      hud.closeModal();
    }
  });

  // Boot Phaser 4 with responsive RESIZE mode
  const scene = new LandscapeScene();
  scene.setSimulation(sim);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#070c18',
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

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    sim.paused = true;
  });
  game.canvas?.addEventListener('webglcontextrestored', () => {
    sim.paused = false;
  });

  // Expose deterministic window.game handle for testing & inspection
  window.game = {
    get state() {
      return {
        screen: sim.screen,
        score: sim.score,
        lives: 1,
        levelId: sim.level.id,
        epoch: sim.epoch,
        trainLoss: Number(sim.trainLoss.toFixed(4)),
        valLoss: Number(sim.valLoss.toFixed(4)),
        bestValLoss: Number(sim.bestValLoss.toFixed(4)),
        overfitLevel: Number(sim.overfitLevel.toFixed(3)),
        checkpointAlert: sim.checkpointAlert,
        tutorialStage: sim.tutorialStage,
        modalOpen: sim.modalOpen,
        paused: sim.paused,
        params: { ...sim.params },
        player: {
          x: Number(sim.x.toFixed(4)),
          y: Number(sim.y.toFixed(4)),
          vx: Number(sim.vx.toFixed(4)),
          vy: Number(sim.vy.toFixed(4)),
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.016));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      hud.updateLiveHud();
    },
    pause() {
      sim.paused = true;
    },
    resume() {
      sim.paused = false;
    },
    startLevel(levelId: number) {
      startLevel(levelId);
    },
    setParams(partial: Partial<OptimizerParams>) {
      sim.setParams(partial);
      hud.syncSlidersFromSim();
    },
    haltTraining() {
      sim.haltTraining();
    },
    dismissModal() {
      hud.closeModal();
    },
  };
}

void bootstrap();
