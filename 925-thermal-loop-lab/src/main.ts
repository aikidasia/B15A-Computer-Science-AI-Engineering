import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio/labAudio';
import { LabScene } from './scenes/LabScene';
import { ThermoSim } from './sim/thermoSim';
import { ControlInputs, ScreenState } from './types';
import { HudController } from './ui/HudController';

async function boot(): Promise<void> {
  // Wait for bundled OFL fonts before rendering canvas labels
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // non-fatal
    }
  }

  const savedHigh = await loadState<number>('high_score', 0);
  const highScore = Number.isFinite(savedHigh) ? savedHigh : 0;

  const sim = new ThermoSim(highScore);
  const audio = new LabAudio();
  void audio.preload();

  const hud = new HudController(sim, audio);
  hud.setHighScoreDisplay(highScore);

  const labScene = new LabScene();
  labScene.bindSystems(sim, audio);

  let screen: ScreenState = 'title';
  let paused = false;
  let hasCompletedTutorialOnce = false;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0b1627',
    render: {
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      antialias: true,
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    scene: [labScene],
  });

  // Wire WebGL context loss safely
  game.events.once(Phaser.Core.Events.READY, () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        paused = true;
      });
      canvas.addEventListener('webglcontextrestored', () => {
        paused = false;
      });
    }
  });

  const startSession = (runTutorial: boolean) => {
    screen = 'playing';
    paused = false;
    sim.reset(true);
    labScene.setPlaying(true);
    labScene.setPaused(false);
    hud.showPlaying(runTutorial);
    syncWindowGame();
  };

  hud.on('startGame', () => {
    startSession(!hasCompletedTutorialOnce);
  });

  hud.on('restartGame', () => {
    startSession(false);
  });

  hud.on('tutorialHighlight', (target: string | null) => {
    labScene.setHighlight(target);
  });

  hud.on('tutorialDone', () => {
    hasCompletedTutorialOnce = true;
    labScene.setHighlight(null);
    // Show first core concept pop-up gently after finishing tutorial
    sim.markConceptSeen('latent_heat');
  });

  hud.on('modalChanged', (isOpen: boolean) => {
    paused = isOpen;
    labScene.setPaused(isOpen);
  });

  hud.on('defrostToggle', (active: boolean) => {
    labScene.setDefrostArmed(active);
  });

  sim.on('conceptTrigger', (conceptId: string) => {
    if (screen === 'playing' && !hud.isTutorialActive()) {
      hud.showConcept(conceptId);
    }
  });

  sim.on('gameOver', (reason: string) => {
    if (screen !== 'playing') return;
    screen = 'gameover';
    paused = true;
    labScene.setPlaying(false);
    labScene.setPaused(true);
    audio.playSfx('alert');
    void saveState('high_score', Math.floor(sim.state.highScore));
    hud.setHighScoreDisplay(sim.state.highScore);
    hud.showGameOver(reason, sim.state.score, sim.state.waveNumber - 1);
    syncWindowGame();
  });

  sim.on('waveChanged', () => {
    void saveState('high_score', Math.floor(sim.state.highScore));
  });

  // Periodic & tab-close autosave of lifetime high score
  registerAutoSave(
    () => ({
      high_score: Math.floor(sim.state.highScore),
    }),
    { intervalMs: 12000 }
  );

  // Main simulation tick driven by Phaser step so paused clock & window.game.sim work cleanly
  const stepSimulation = (dtSec: number) => {
    if (screen === 'playing' && !paused) {
      sim.step(dtSec, hud.isTutorialActive());
      hud.update(sim.state);
    }
    const avgFan = (sim.state.controls.evapFan + sim.state.controls.condFan) * 0.5;
    audio.updateMachineAmbience(
      sim.state.controls.compressorPressure,
      avgFan,
      screen === 'playing' && !paused
    );
    syncWindowGame();
  };

  game.events.on(Phaser.Core.Events.STEP, (_time: number, deltaMs: number) => {
    stepSimulation(Math.min(deltaMs / 1000, 0.05));
  });

  // Hardware Gamepad support (adjust Compressor / Valve with sticks, triggers for fans)
  const pollGamepad = () => {
    if (screen === 'playing' && !paused && navigator.getGamepads) {
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (pad) {
        const lx = Math.abs(pad.axes[0] ?? 0) > 0.2 ? pad.axes[0] : 0;
        const ly = Math.abs(pad.axes[1] ?? 0) > 0.2 ? pad.axes[1] : 0;
        const rx = Math.abs(pad.axes[2] ?? 0) > 0.2 ? pad.axes[2] : 0;
        const ry = Math.abs(pad.axes[3] ?? 0) > 0.2 ? pad.axes[3] : 0;
        if (lx || ly || rx || ry) {
          const c = sim.state.controls;
          sim.setControls({
            compressorPressure: c.compressorPressure - ly * 0.8,
            valveOpening: c.valveOpening + lx * 0.8,
            evapFan: c.evapFan - ry * 0.8,
            condFan: c.condFan + rx * 0.8,
          });
          hud.syncSlidersFromSim();
        }
      }
    }
    requestAnimationFrame(pollGamepad);
  };
  requestAnimationFrame(pollGamepad);

  const syncWindowGame = () => {
    if (!window.game) return;
    window.game.state.screen = screen;
    window.game.state.score = Math.floor(sim.state.score);
    window.game.state.lives = Math.max(0, Math.round(100 - sim.state.systemStress));
    window.game.state.player = {
      cop: Number(sim.state.cop.toFixed(2)),
      greenPoints: sim.state.greenPoints,
      frostLevel: Math.round(sim.state.frostLevel),
      systemStress: Math.round(sim.state.systemStress),
      waveNumber: sim.state.waveNumber,
    };
    window.game.state.thermo = sim.state;
  };

  window.game = {
    state: {
      screen: 'title',
      score: 0,
      lives: 100,
      player: {
        cop: sim.state.cop,
        greenPoints: 0,
        frostLevel: 0,
        systemStress: 0,
        waveNumber: 1,
      },
      thermo: sim.state,
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const stepDt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        stepSimulation(stepDt);
      }
    },
    pause() {
      paused = true;
      labScene.setPaused(true);
    },
    resume() {
      paused = false;
      labScene.setPaused(false);
    },
    start() {
      startSession(false);
    },
    setControls(partial: Partial<ControlInputs>) {
      sim.setControls(partial);
      hud.syncSlidersFromSim();
    },
    triggerFrostTest() {
      sim.triggerFrostForDemo();
      hud.update(sim.state);
    },
  };

  hud.showTitle();
  syncWindowGame();
}

void boot();
