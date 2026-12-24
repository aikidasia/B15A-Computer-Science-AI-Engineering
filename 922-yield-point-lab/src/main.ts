import Phaser from 'phaser';
import { TensileSim } from './simulation/TensileSim';
import { LabAudio } from './audio/LabAudio';
import { RigScene } from './scenes/RigScene';
import { StressStrainPlotter } from './render/StressStrainPlotter';
import { LabUI } from './ui/LabUI';
import type { GameHandle, MaterialId } from './types';

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Proceed even if font readiness rejects
  }

  const sim = new TensileSim();
  const audio = new LabAudio();
  const rigScene = new RigScene();
  rigScene.bindSim(sim);

  const unlockAudio = () => {
    audio.unlockAndStart();
  };

  sim.on('sfx', (key, opts) => {
    audio.play(key, opts);
  });

  const graphCanvas = document.getElementById('stress-strain-canvas') as HTMLCanvasElement;
  const plotter = new StressStrainPlotter(graphCanvas, sim);
  new LabUI(sim, audio, unlockAudio);

  const container = document.getElementById('phaser-root');
  if (!container) throw new Error('Missing #phaser-root');

  const phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0b1220',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [rigScene],
  });

  // Handle WebGL context loss safely
  phaserGame.events.once('ready', () => {
    const canvas = phaserGame.canvas;
    if (canvas) {
      canvas.style.touchAction = 'none';
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        sim.paused = true;
      });
      canvas.addEventListener('webglcontextrestored', () => {
        sim.paused = false;
      });
    }
  });

  // Hardware gamepad polling state
  let prevGpA = false;
  let prevGpB = false;
  let prevGpX = false;

  const pollGamepad = () => {
    if (sim.screen !== 'playing' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const gp = pads?.[0];
    if (!gp) return;
    const aPressed = gp.buttons[0]?.pressed || (gp.buttons[7]?.value ?? 0) > 0.35;
    const bPressed = gp.buttons[1]?.pressed ?? false;
    const xPressed = gp.buttons[2]?.pressed ?? false;

    if (aPressed && !prevGpA) {
      unlockAudio();
      sim.setPulling(true);
    } else if (!aPressed && prevGpA) {
      sim.setPulling(false);
    }
    if (bPressed && !prevGpB) {
      unlockAudio();
      sim.releaseLoad();
    }
    if (xPressed && !prevGpX) {
      unlockAudio();
      sim.resetSample();
    }
    prevGpA = aPressed;
    prevGpB = bPressed;
    prevGpX = xPressed;
  };

  // Main fixed-step simulation & plotter loop
  let lastTime = performance.now();
  const tick = (now: number) => {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    pollGamepad();
    sim.step(dt);
    plotter.render(dt);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  // Typed window.game debug & playtest handle
  const handle: GameHandle = {
    get state() {
      return {
        screen: sim.screen,
        score: sim.score,
        lives: sim.fractured ? 0 : 1,
        player: {
          material: sim.materialId,
          stressMPa: Number(sim.stressMPa.toFixed(2)),
          strainPct: Number(sim.strainPct.toFixed(3)),
          phase: sim.phase,
          fractured: sim.fractured,
          mode: sim.mode,
        },
        completedChallenges: sim.completedChallenges.size,
        tutorialActive: sim.tutorialActive,
        tutorialStep: sim.tutorialStepIndex,
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      plotter.render(dt);
    },
    pause() {
      sim.paused = true;
    },
    resume() {
      sim.paused = false;
    },
    startLab() {
      sim.startLab(false);
    },
    selectMaterial(id: MaterialId) {
      sim.selectMaterial(id);
    },
    setPulling(pulling: boolean) {
      sim.setPulling(pulling);
    },
    releaseLoad() {
      sim.releaseLoad();
    },
    resetSample() {
      sim.resetSample();
    },
    startChallenge(id: string) {
      sim.selectChallenge(id);
    },
    runCertification() {
      sim.runChallengeCertification();
    },
  };

  window.game = handle;
}

boot();
