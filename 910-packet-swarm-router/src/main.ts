import Phaser from 'phaser';
import { MeshScene } from './MeshScene';
import { UIController } from './ui';
import { LEVELS } from './levels';
import { loadProgress, saveProgress } from './storage';
import { GameHandle, SavedProgress } from './types';

async function bootstrap(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Fallback if fonts API unavailable
  }

  const progress: SavedProgress = await loadProgress();
  const meshScene = new MeshScene();

  let ui!: UIController;

  const startMission = (levelIndex: number) => {
    const idx = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
    const level = LEVELS[idx];
    const shouldShowTutorial = idx === 0 && !progress.tutorialCompleted;
    const initialPhase = shouldShowTutorial ? 'tutorial' : 'dns';

    meshScene.loadMission(idx, initialPhase);
    ui.prepareMissionUI(level);

    if (shouldShowTutorial) {
      meshScene.setPaused(true);
      ui.startOnboardingTutorial();
    } else if (level.introConcept) {
      meshScene.setPaused(true);
      ui.showConcept(level.introConcept, false);
    } else {
      ui.openDnsPuzzle(level);
    }
  };

  ui = new UIController({
    onStartMission: (levelIndex) => startMission(levelIndex),
    onReturnToTitle: () => {
      meshScene.showTitleDemo();
      ui.showTitle(progress);
    },
    onOpenDns: () => {
      const state = meshScene.getRuntimeState();
      if (!state.dnsResolved) {
        ui.openDnsPuzzle(LEVELS[state.levelIndex]);
      }
    },
    onDnsSolved: () => {
      meshScene.setPaused(false);
      meshScene.markDnsResolved();
      const lvl = LEVELS[meshScene.getRuntimeState().levelIndex];
      const isTouch = window.matchMedia('(pointer: coarse)').matches;
      const verb = isTouch ? 'Tap' : 'Click';
      ui.setBanner(
        `${verb} glowing fiber cables or routers to steer ${lvl.domain} packets!`,
        false,
      );
    },
    onTcpWindowChange: (size) => {
      meshScene.setTcpWindow(size);
    },
    onResendDropped: () => {
      meshScene.manualResendDropped();
    },
    onTutorialComplete: (_skipped) => {
      progress.tutorialCompleted = true;
      void saveProgress(progress);
      meshScene.setPaused(false);
      meshScene.setPhase('dns');
      const lvl = LEVELS[meshScene.getRuntimeState().levelIndex];
      ui.openDnsPuzzle(lvl);
    },
    onConceptClosed: () => {
      meshScene.setPaused(false);
      const state = meshScene.getRuntimeState();
      if (!state.dnsResolved) {
        ui.openDnsPuzzle(LEVELS[state.levelIndex]);
      }
    },
  });

  meshScene.setCallbacks({
    onStateChange: (state, tiles, congestion) => {
      if (state.screen === 'playing') {
        ui.updateHud(state, tiles, congestion);
      }
    },
    onCableCut: (headline, description, showConceptPopup) => {
      ui.setBanner(`${headline} ${description}`, true);
      if (showConceptPopup) {
        meshScene.setPaused(true);
        ui.showConcept('cable_cut', false);
      }
    },
    onMissionComplete: (level, score, droppedCount) => {
      progress.unlockedLevel = Math.max(progress.unlockedLevel, Math.min(LEVELS.length, level.id + 1));
      progress.highScore = Math.max(progress.highScore, score);
      progress.bestScores[level.id] = Math.max(progress.bestScores[level.id] || 0, score);
      void saveProgress(progress);
      ui.setBanner(`Transfer Complete! ${level.photoTitle} reassembled cleanly.`, false);
      ui.showMissionComplete(level, score, droppedCount);
    },
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    backgroundColor: '#060e1f',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [meshScene],
  });

  // Guard WebGL context loss cleanly
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        meshScene.setPaused(true);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        meshScene.setPaused(false);
      });
    }
    ui.showTitle(progress);
  });

  // Keyboard shortcuts for desktop convenience (Space/Enter advances tutorial, 1-8 sets TCP window, R resends dropped)
  window.addEventListener('keydown', (e) => {
    const conceptModal = document.getElementById('concept-modal');
    if (conceptModal && !conceptModal.classList.contains('hidden')) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        (document.getElementById('btn-concept-next') as HTMLButtonElement | null)?.click();
      }
      return;
    }
    const state = meshScene.getRuntimeState();
    if (state.screen !== 'playing' || state.phase !== 'routing') return;
    if (e.key >= '1' && e.key <= '8') {
      meshScene.setTcpWindow(Number(e.key));
    } else if (e.key === 'r' || e.key === 'R') {
      meshScene.manualResendDropped();
    }
  });

  // Expose deterministic window.game handle for pf-playtest & automated inspection
  const handle: GameHandle = {
    get state() {
      return meshScene.getRuntimeState();
    },
    sim(seconds: number) {
      meshScene.sim(seconds);
    },
    pause() {
      meshScene.setPaused(true);
    },
    resume() {
      meshScene.setPaused(false);
    },
    startLevel(levelIndex: number) {
      progress.tutorialCompleted = true;
      startMission(levelIndex);
    },
    solveDns() {
      ui.closeAllModals();
      meshScene.setPaused(false);
      meshScene.markDnsResolved();
      const lvl = LEVELS[meshScene.getRuntimeState().levelIndex];
      ui.setBanner(`Routing ${lvl.domain} (${lvl.ip}) packets across the global mesh!`, false);
    },
    setTcpWindow(size: number) {
      meshScene.setTcpWindow(size);
    },
    skipTutorial() {
      progress.tutorialCompleted = true;
      ui.closeAllModals();
      meshScene.setPaused(false);
      meshScene.setPhase('dns');
      ui.openDnsPuzzle(LEVELS[meshScene.getRuntimeState().levelIndex]);
    },
    triggerCableCutNow() {
      meshScene.triggerNextCableCutNow();
    },
  };

  window.game = handle;
}

void bootstrap();
