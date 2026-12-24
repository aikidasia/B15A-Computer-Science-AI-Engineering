import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { LEVELS } from './data/levels';
import { SoundController } from './audio';
import { CutawayScene } from './scenes/CutawayScene';
import { HudController } from './ui/HudController';
import { GameScreen, IsolatorStiffness, SaveProgress, TestResult, ToolType } from './types';

const DEFAULT_PROGRESS: SaveProgress = {
  schemaVersion: 1,
  highestUnlockedLevel: 0,
  starsByLevel: {},
  seenConcepts: [],
  tutorialDone: false,
  bestScore: 0,
};

async function bootstrap(): Promise<void> {
  // Wait briefly for offline OFL fonts before rendering
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, 400)),
      ]);
    } catch {
      // ignore
    }
  }

  const loaded = await loadState<Partial<SaveProgress>>('seismic_skyline_save', DEFAULT_PROGRESS);
  const progress: SaveProgress = {
    ...structuredClone(DEFAULT_PROGRESS),
    ...(loaded && typeof loaded === 'object' ? loaded : {}),
    starsByLevel:
      loaded && loaded.starsByLevel && typeof loaded.starsByLevel === 'object'
        ? { ...loaded.starsByLevel }
        : {},
    seenConcepts: Array.isArray(loaded?.seenConcepts) ? [...loaded.seenConcepts] : [],
    highestUnlockedLevel: Number.isFinite(loaded?.highestUnlockedLevel)
      ? Math.max(0, Math.min(LEVELS.length - 1, loaded!.highestUnlockedLevel!))
      : 0,
    bestScore: Number.isFinite(loaded?.bestScore) ? loaded!.bestScore! : 0,
  };

  const bus = new EventEmitter();
  const soundCtrl = new SoundController();
  void soundCtrl.init();

  const hud = new HudController(bus, soundCtrl, progress);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#dcebf7',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [CutawayScene],
  });

  // Pass bus & soundCtrl to CutawayScene once booted
  game.scene.start('CutawayScene', { bus, soundCtrl });

  const getScene = (): CutawayScene | null => {
    const s = game.scene.getScene('CutawayScene') as CutawayScene | undefined;
    return s && s.sys?.isActive() ? s : null;
  };

  // Wire UI -> Scene events
  bus.on('ui:startGame', () => {
    const scene = getScene();
    if (!scene) return;
    scene.isTitleMode = false;
    scene.loadLevel(0);
    bus.emit('level:entered', 0);
  });

  bus.on('ui:selectTool', (tool: ToolType) => {
    getScene()?.setTool(tool);
  });

  bus.on('ui:setIsolatorStiffness', (stiffness: IsolatorStiffness) => {
    getScene()?.setIsolatorStiffness(stiffness);
  });

  bus.on('ui:setTmdFreq', (hz: number) => {
    getScene()?.setTmdFreq(hz);
  });

  bus.on('ui:toggleQuake', () => {
    getScene()?.toggleQuakeTest();
  });

  bus.on('ui:retryLevel', () => {
    const scene = getScene();
    if (!scene) return;
    scene.sim.stopTest();
    scene.emitHudSync();
  });

  bus.on('ui:nextLevel', () => {
    const scene = getScene();
    if (!scene) return;
    const nextIdx = scene.levelIndex + 1 >= LEVELS.length ? 0 : scene.levelIndex + 1;
    scene.loadLevel(nextIdx);
    bus.emit('level:entered', nextIdx);
  });

  bus.on('test:finished', (result: TestResult) => {
    const scene = getScene();
    if (!scene) return;
    if (result.passed) {
      const prevStars = progress.starsByLevel[scene.levelIndex] ?? 0;
      progress.starsByLevel[scene.levelIndex] = Math.max(prevStars, result.stars);
      progress.highestUnlockedLevel = Math.min(
        LEVELS.length - 1,
        Math.max(progress.highestUnlockedLevel, scene.levelIndex + 1)
      );
      progress.bestScore = Math.max(progress.bestScore, scene.totalScore);
      void saveState('seismic_skyline_save', progress);
    }
  });

  bus.on('progress:save', () => {
    void saveState('seismic_skyline_save', progress);
  });

  registerAutoSave(() => ({ seismic_skyline_save: progress }), { intervalMs: 15000 });

  // Keyboard shortcuts for desktop accessibility (Space/Enter = Run Quake Test, 1-4 = tools)
  window.addEventListener('keydown', (ev) => {
    const scene = getScene();
    if (!scene || scene.isTitleMode) return;
    if (ev.code === 'Space' || ev.code === 'Enter') {
      ev.preventDefault();
      scene.toggleQuakeTest();
    } else if (ev.key === '1') {
      scene.setTool('rebar');
    } else if (ev.key === '2') {
      scene.setTool('isolator');
    } else if (ev.key === '3') {
      scene.setTool('tmd');
    } else if (ev.key === '4') {
      scene.setTool('remove');
    }
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
  });

  // Expose deterministic window.game handle for automated testing & inspection
  window.game = {
    get state() {
      const scene = getScene();
      if (!scene || !scene.sim) {
        return {
          screen: 'title' as GameScreen,
          score: 0,
          levelIndex: 0,
          magnitude: 5.5,
          budget: 360,
          peakDriftPct: 0,
          integrityPct: 100,
          rebarCount: 0,
          isolatorCount: 0,
          tmdInstalled: false,
          tmdFreqHz: 2.2,
          isolatorStiffness: 'balanced' as IsolatorStiffness,
          testElapsedSec: 0,
          lastResult: null,
          player: { x: 0, y: 0 },
          lives: 3,
        };
      }
      const screen: GameScreen = scene.isTitleMode
        ? 'title'
        : scene.sim.running
        ? 'testing'
        : scene.lastResult
        ? 'result'
        : 'playing';

      return {
        screen,
        score: scene.totalScore,
        levelIndex: scene.levelIndex,
        magnitude: scene.sim.level.magnitude,
        budget: scene.budget,
        peakDriftPct: Math.round(scene.sim.peakDriftPct * 100) / 100,
        integrityPct: scene.sim.integrityPct,
        rebarCount: scene.sim.rebarCount,
        isolatorCount: scene.sim.isolatorCount,
        tmdInstalled: scene.sim.tmd.installed,
        tmdFreqHz: scene.sim.tmd.tunedFreqHz,
        isolatorStiffness: scene.sim.isolatorStiffness,
        testElapsedSec: Math.round(scene.sim.elapsedSec * 100) / 100,
        lastResult: scene.lastResult,
        player: { x: 0, y: 0 },
        lives: scene.sim.integrityPct >= 70 ? 3 : 1,
      };
    },
    sim(seconds: number) {
      const scene = getScene();
      if (!scene) return;
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepDeterministic(dt);
      }
    },
    pause() {
      game.loop.sleep();
    },
    resume() {
      game.loop.wake();
    },
    startGame() {
      hud.startFromTitle();
    },
    runTest() {
      getScene()?.toggleQuakeTest();
    },
    selectLevel(idx: number) {
      const scene = getScene();
      if (!scene) return;
      scene.isTitleMode = false;
      hud.startFromTitle();
      scene.loadLevel(idx);
    },
  };
}

void bootstrap();
