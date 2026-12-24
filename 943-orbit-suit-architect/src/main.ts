import Phaser from 'phaser';
import { GameAudio } from './audio';
import { OrbitScene } from './scenes/OrbitScene';
import { ThermalSim } from './simulation';
import { GameStorage } from './storage';
import { HudController } from './ui/HudController';
import { LayerId } from './types';

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const audio = new GameAudio();
  const storage = new GameStorage();
  await storage.hydrate();

  const uiRoot = document.getElementById('ui-root');
  if (!uiRoot) throw new Error('Missing #ui-root');

  let hud: HudController | null = null;
  const orbitScene = new OrbitScene();

  const sim = new ThermalSim({
    onDebrisImpact: (blocked) => {
      audio.playImpact();
      orbitScene.triggerImpactEffect(blocked);
    },
    onConceptTrigger: (conceptId) => {
      hud?.triggerConcept(conceptId, false);
    },
    onThermalWarn: () => {
      audio.playWarn();
    },
    onMissionEnd: (victory) => {
      hud?.showMissionResult(victory);
    },
  });

  hud = new HudController(uiRoot, sim, orbitScene, audio, storage);

  orbitScene.configure(sim, () => {
    hud?.renderAll();
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#0b1026',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      antialias: true,
    },
    scene: [orbitScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    sim.pause();
  });

  // Sync HUD telemetry smoothly at ~15Hz while playing
  window.setInterval(() => {
    if (sim.state.screen === 'playing' || sim.state.screen === 'paused') {
      hud?.syncLiveTelemetry();
    }
  }, 66);

  // Keyboard shortcuts for desktop accessibility (1-4 add layers, Space pause, Escape close modal)
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      hud?.dismissModal();
      return;
    }
    if (sim.state.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) {
      void audio.initAndUnlock();
      hud?.startMission(1);
      return;
    }
    if (sim.state.screen !== 'playing' && sim.state.screen !== 'paused') return;
    if (ev.key === ' ') {
      ev.preventDefault();
      if (sim.state.screen === 'playing') sim.pause();
      else sim.resume();
      hud?.renderAll();
    } else if (ev.key === '1') {
      hud?.tryAddLayer('mylar');
    } else if (ev.key === '2') {
      hud?.tryAddLayer('sublimator');
    } else if (ev.key === '3') {
      hud?.tryAddLayer('kevlar');
    } else if (ev.key === '4') {
      hud?.tryAddLayer('aerogel');
    }
  });

  // Expose deterministic window.game handle for testing & inspection
  window.game = {
    get state() {
      const s = sim.state;
      const dz = orbitScene.getSuitDropZone();
      return {
        screen: s.screen === 'victory' ? 'gameover' : s.screen,
        rawScreen: s.screen,
        score: Math.round(s.score),
        lives: Math.ceil(s.suitIntegrity / 25),
        missionId: s.missionId,
        internalTempC: Number(s.internalTempC.toFixed(2)),
        externalTempC: Math.round(s.externalTempC),
        layers: [...s.layers],
        suitIntegrity: Math.round(s.suitIntegrity),
        thermalStability: Math.round(s.thermalStability),
        progress: Number(s.progress.toFixed(3)),
        player: { x: Math.round(dz.cx), y: Math.round(dz.cy) },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const stepDt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(stepDt);
      }
      hud?.syncLiveTelemetry();
    },
    pause() {
      sim.pause();
      hud?.renderAll();
    },
    resume() {
      sim.resume();
      hud?.renderAll();
    },
    startMission(missionId: number) {
      hud?.startMission(missionId);
    },
    addLayer(layerId: LayerId) {
      return hud ? hud.tryAddLayer(layerId) : false;
    },
    removeLayer(index: number) {
      return hud ? hud.tryRemoveLayer(index) : false;
    },
    dismissModal() {
      hud?.dismissModal();
    },
  };
}

void boot();
