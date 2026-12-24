import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { SoundManager } from './audio/sound';
import { SHIFTS } from './config/shifts';
import { DeskScene } from './scenes/DeskScene';
import { SaveProgress, ScreenMode } from './types';
import { OverlayUI } from './ui/OverlayUI';

const SAVE_KEY = 'kernel_clockwork_progress_v1';
const DEFAULT_PROGRESS: SaveProgress = {
  unlockedShift: 1,
  bestScore: 0,
  completedShifts: [],
};

async function bootstrap(): Promise<void> {
  // Wait for local @font-face fonts so canvas text renders crisply offline
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const sound = new SoundManager();
  void sound.preload();

  let progress: SaveProgress = await loadState<SaveProgress>(SAVE_KEY, DEFAULT_PROGRESS);
  if (!progress || !Array.isArray(progress.completedShifts)) {
    progress = { ...DEFAULT_PROGRESS };
  }

  const overlayRoot = document.getElementById('ui-overlay') as HTMLElement;
  const deskScene = new DeskScene();
  let currentShiftId = 1;

  const overlay = new OverlayUI(overlayRoot, {
    onStartShift: (shiftId) => {
      currentShiftId = shiftId;
      overlay.hideAll();
      deskScene.startShift(shiftId);
    },
    onResume: () => {
      overlay.hideAll();
      deskScene.setPaused(false);
    },
    onRetry: () => {
      overlay.hideAll();
      deskScene.startShift(currentShiftId);
    },
    onNextShift: () => {
      const nextId = Math.min(SHIFTS.length, currentShiftId + 1);
      currentShiftId = nextId;
      overlay.hideAll();
      deskScene.startShift(nextId);
    },
    onShowTitle: () => {
      deskScene.enterTitleMode();
      overlay.setProgress(progress);
      overlay.showTitle(currentShiftId);
    },
    onClickSfx: () => {
      sound.play('ui');
    },
  });

  overlay.setProgress(progress);

  deskScene.bindHooks({
    sound,
    onScreenChange: (_mode: ScreenMode) => {
      // State sync handled by window.game.state getter
    },
    onRequestPause: () => {
      if (deskScene.screenMode === 'playing') {
        deskScene.setPaused(true);
        overlay.showPause();
      } else if (deskScene.screenMode === 'paused') {
        overlay.hideAll();
        deskScene.setPaused(false);
      }
    },
    onShiftVictory: (sim) => {
      const finalScore = Math.round(sim.score);
      if (!progress.completedShifts.includes(sim.shift.id)) {
        progress.completedShifts.push(sim.shift.id);
      }
      progress.unlockedShift = Math.max(progress.unlockedShift, Math.min(SHIFTS.length, sim.shift.id + 1));
      progress.bestScore = Math.max(progress.bestScore, finalScore);
      void saveState(SAVE_KEY, progress);
      overlay.setProgress(progress);

      overlay.showVictory({
        shift: sim.shift,
        score: finalScore,
        bestScore: progress.bestScore,
        switches: sim.totalSwitches,
        swaps: sim.totalSwaps,
        deadlocksBroken: sim.deadlocksBroken,
        stability: sim.stability,
        hasNextShift: sim.shift.id < SHIFTS.length,
      });
    },
    onShiftPanic: (sim) => {
      const finalScore = Math.round(sim.score);
      progress.bestScore = Math.max(progress.bestScore, finalScore);
      void saveState(SAVE_KEY, progress);
      overlay.setProgress(progress);

      overlay.showPanic({
        shift: sim.shift,
        reason: sim.panicReason,
        score: finalScore,
        switches: sim.totalSwitches,
        swaps: sim.totalSwaps,
        deadlocksBroken: sim.deadlocksBroken,
      });
    },
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0c121e',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [deskScene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
    // Show title overlay only once scene has booted
    overlay.showTitle(1);
  });

  // Expose typed window.game handle for deterministic testing & debugging
  window.game = {
    get state() {
      const sim = deskScene.sim;
      return {
        screen: deskScene.screenMode,
        shiftId: sim?.shift?.id ?? 1,
        score: Math.round(sim?.score ?? 0),
        stability: Math.round(sim?.stability ?? 100),
        lives: sim && sim.stability > 0 ? 1 : 0,
        cpuUtilization: Math.round(sim?.cpuUtilization ?? 0),
        ramUsed: sim ? sim.getRamUsed() : 0,
        ramTotal: sim ? sim.ramSlots.length : 0,
        activeLane: sim?.activeLane ?? 0,
        deadlockActive: Boolean(sim?.deadlock),
        timeRemaining: Math.round(sim?.timeRemaining ?? 0),
        tasksCompleted: sim?.totalTasksCompleted ?? 0,
        tooltipActive: Boolean(sim?.activeTooltip),
        player: {
          activeLane: sim?.activeLane ?? 0,
          switches: sim?.totalSwitches ?? 0,
          swaps: sim?.totalSwaps ?? 0,
          deadlocksBroken: sim?.deadlocksBroken ?? 0,
        },
      };
    },
    sim(seconds: number) {
      deskScene.stepDeterministic(seconds);
    },
    pause() {
      if (deskScene.screenMode === 'playing') {
        deskScene.setPaused(true);
        overlay.showPause();
      }
    },
    resume() {
      if (deskScene.screenMode === 'paused') {
        overlay.hideAll();
        deskScene.setPaused(false);
      }
    },
    startShift(shiftId = 1) {
      currentShiftId = shiftId;
      overlay.hideAll();
      deskScene.startShift(shiftId);
    },
    dismissTooltip() {
      if (deskScene.sim?.activeTooltip) {
        deskScene.sim.dismissTooltip();
      }
    },
  };
}

void bootstrap();
