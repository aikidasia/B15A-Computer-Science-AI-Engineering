import Phaser from 'phaser';
import { CockpitAudio } from './audio';
import { CockpitScene } from './scenes/CockpitScene';
import { CockpitUI } from './ui';
import { SensorWeights, WeatherType } from './types';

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

async function boot(): Promise<void> {
  // Ensure offline @font-face fonts are ready before Phaser renders text
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const audio = new CockpitAudio();
  void audio.preload();

  const scene = new CockpitScene();
  const ui = new CockpitUI(scene, audio);

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#090f1c',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: enableTileSpriteHardwareRepeat,
    },
    scene: [scene],
  };

  const game = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Expose deterministic window.game handle for automated playtests & inspection
  window.game = {
    get state() {
      const snap = scene.getTelemetrySnapshot();
      const normalizedScreen =
        snap.screen === 'title' ? 'title' : snap.screen === 'debrief' ? 'gameover' : 'playing';
      return {
        screen: normalizedScreen,
        rawScreen: snap.screen,
        score: Math.round((snap.safetyScore + snap.efficiencyScore) * 0.5),
        safetyScore: snap.safetyScore,
        efficiencyScore: snap.efficiencyScore,
        scenario: snap.scenarioId,
        tutorialStep: snap.tutorialStepIndex,
        phantomBrakes: snap.phantomBrakes,
        nearMisses: snap.nearMisses,
        lives: Math.max(0, 3 - snap.nearMisses),
        player: {
          x: 48,
          y: 0,
          speedKmh: snap.egoSpeedKmh,
          status: snap.egoStatus,
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSimulation(dt);
      }
    },
    pause() {
      scene.setPaused(true);
    },
    resume() {
      scene.setPaused(false);
    },
    startScenario(id: WeatherType = 'sunny') {
      scene.loadScenario(id, true);
    },
    setWeights(partial: Partial<SensorWeights>) {
      scene.setWeights(partial);
    },
  };

  // Prevent unused warning on ui reference
  void ui;
}

void boot();
