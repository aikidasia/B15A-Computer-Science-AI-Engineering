import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { DEFAULT_SAVE } from './data';
import { FabHud } from './hud';
import { FabScene } from './scenes/FabScene';
import { FabAudio } from './sound';
import { SaveData } from './types';
import { WaferSimulation } from './wafer';

async function boot(): Promise<void> {
  // Wait for offline ChakraPetch font before booting scene
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue even if font promise rejects
    }
  }

  const fabAudio = new FabAudio();
  void fabAudio.preload();

  const saved = await loadState<SaveData>('swf_save_v1', structuredClone(DEFAULT_SAVE));

  let sceneRef: FabScene | null = null;

  const sim = new WaferSimulation({
    onSound: (kind, val) => {
      switch (kind) {
        case 'click':
          fabAudio.playClick();
          break;
        case 'spin':
          fabAudio.playSpinTick(val ?? 0);
          break;
        case 'alignLock':
          fabAudio.playAlignLock();
          break;
        case 'euvFire':
          fabAudio.playEuvFire();
          break;
        case 'etchFizz':
          fabAudio.playEtchFizz();
          break;
        case 'neutralizeGood':
          fabAudio.playNeutralize(true);
          break;
        case 'neutralizeBad':
          fabAudio.playNeutralize(false);
          break;
        case 'ionN':
          fabAudio.playIonZap('N', true);
          break;
        case 'ionP':
          fabAudio.playIonZap('P', true);
          break;
        case 'ionBad':
          fabAudio.playIonZap('N', false);
          break;
        case 'dustZap':
          fabAudio.playDustZap();
          break;
        case 'hepa':
          fabAudio.playHepaSweep();
          break;
        case 'alert':
          fabAudio.playAlert();
          break;
        case 'yieldPass':
          fabAudio.playYieldChime(true);
          break;
        case 'yieldFail':
          fabAudio.playYieldChime(false);
          break;
      }
    },
    onSpark: (nx, ny, color) => {
      sceneRef?.spawnSparks(nx, ny, color);
    },
    onHepaEffect: () => {
      sceneRef?.triggerHepaSweep();
    },
    onSaveChanged: (updated) => {
      void saveState('swf_save_v1', updated);
    },
  });

  sim.hydrateSave(saved);

  const hud = new FabHud({
    onStartGame: () => {
      fabAudio.unlockAndStartBgm();
      fabAudio.playClick();
      sim.startNewSession(0);
    },
    onSpinHoldChange: (holding) => {
      fabAudio.unlockAndStartBgm();
      sim.setSpinHolding(holding);
    },
    onSpinTap: () => {
      fabAudio.unlockAndStartBgm();
      sim.tapSpinBoost();
    },
    onNudgeMask: (dx, dy) => {
      fabAudio.unlockAndStartBgm();
      sim.nudgeMask(dx, dy);
    },
    onFireEuv: () => {
      fabAudio.unlockAndStartBgm();
      sim.fireEuvLaser();
    },
    onEtchAction: () => {
      fabAudio.unlockAndStartBgm();
      sim.toggleEtchOrNeutralize();
    },
    onSelectIon: (ion) => {
      fabAudio.unlockAndStartBgm();
      sim.selectIon(ion);
    },
    onHepa: () => {
      fabAudio.unlockAndStartBgm();
      sim.activateHepa();
    },
    onStabilizeThermal: () => {
      fabAudio.unlockAndStartBgm();
      sim.stabilizeThermal();
    },
    onSealPressure: () => {
      fabAudio.unlockAndStartBgm();
      sim.sealChamberPressure();
    },
    onDismissConcept: () => {
      fabAudio.unlockAndStartBgm();
      sim.dismissConcept();
    },
    onRetryOrder: () => {
      fabAudio.unlockAndStartBgm();
      sim.startOrder(sim.orderIndex);
    },
    onNextOrder: () => {
      fabAudio.unlockAndStartBgm();
      sceneRef?.advanceOrderFromSummary();
    },
    onToggleMute: () => {
      fabAudio.unlockAndStartBgm();
      return fabAudio.toggleMute();
    },
  });

  const fabScene = new FabScene();
  fabScene.sim = sim;
  fabScene.fabAudio = fabAudio;
  fabScene.hud = hud;
  sceneRef = fabScene;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#070b12',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [fabScene],
  });

  // Handle WebGL context loss cleanly
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        sim.paused = true;
      });
      canvas.addEventListener('webglcontextrestored', () => {
        sim.paused = false;
      });
    }
  });

  registerAutoSave(() => ({ swf_save_v1: sim.save }), { intervalMs: 12000 });

  // Expose typed window.game handle for deterministic testing & inspection
  window.game = {
    get state() {
      return sim.getSnapshot();
    },
    sim(seconds: number) {
      const stepDt = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / stepDt));
      for (let i = 0; i < steps; i++) {
        sim.step(stepDt);
      }
      hud.sync(sim.getSnapshot());
    },
    pause() {
      sim.paused = true;
    },
    resume() {
      sim.paused = false;
    },
    startOrder(orderIndex: number) {
      sim.startOrder(orderIndex);
      hud.sync(sim.getSnapshot());
    },
    dismissConcept() {
      sim.dismissConcept();
      hud.sync(sim.getSnapshot());
    },
  };
}

void boot();
