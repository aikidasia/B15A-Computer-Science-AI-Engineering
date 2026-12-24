import Phaser from 'phaser';
import { FlightScene } from './scenes/FlightScene';
import { FlightAudio } from './audio/FlightAudio';
import { ProgressStore } from './storage/ProgressStore';
import { FlightHUD } from './ui/FlightHUD';

// Phaser 4 WebGL1 TileSprite hardware repeat patch to avoid mipmap seams
function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (k: string) => Record<string, unknown> } })
    ?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite') as
    | { _renderOptions: { wrapFrame: boolean } }
    | undefined;
  const texturer = nodes?.getNode?.('TexturerTileSprite') as
    | {
        _hwRepeatPatched?: boolean;
        run: (ctx: unknown, go: { isCropped?: boolean }, el: unknown) => void;
        frame?: {
          u0: number;
          v0: number;
          u1: number;
          v1: number;
          source?: { glTexture?: { wrapS: number; wrapT: number } };
        };
        uvMatrix?: { quad: number[] };
      }
    | undefined;

  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (ctx, go, el) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f?.u0 === 0 &&
      f?.v0 === 1 &&
      f?.u1 === 1 &&
      f?.v1 === 0;
    submitter._renderOptions.wrapFrame = !hwRepeat;
    if (hwRepeat && this.uvMatrix?.quad) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed if fonts API rejects
    }
  }

  const store = new ProgressStore();
  await store.hydrate();

  const audio = new FlightAudio();
  void audio.preload();

  const flightScene = new FlightScene();
  flightScene.initServices(audio, store);

  const container = document.getElementById('game-root')!;
  const uiRoot = document.getElementById('ui-overlay')!;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#070d16',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: (g) => {
        enableTileSpriteHardwareRepeat(g);
        const canvas = g.canvas;
        if (canvas) {
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
          });
        }
      },
    },
    scene: [flightScene],
  });

  const hud = new FlightHUD(uiRoot, flightScene, audio, store);

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      const s = flightScene.sim?.state;
      return {
        screen: flightScene.screenMode,
        score: store.getTotalStars() * 100 + Math.round(s?.battery ?? 0),
        lives: s?.crashed ? 0 : 1,
        missionId: flightScene.currentMission.id,
        battery: Math.round(s?.battery ?? 100),
        torqueBalanced: Boolean(s?.torqueBalanced),
        netTorque: Number((s?.netTorque ?? 0).toFixed(2)),
        hasCargo: Boolean(s?.hasCargo),
        player: {
          x: Math.round(s?.x ?? 0),
          y: Math.round(s?.y ?? 0),
          vx: Math.round(s?.vx ?? 0),
          vy: Math.round(s?.vy ?? 0),
          pitch: Number((s?.pitch ?? 0).toFixed(3)),
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      for (let i = 0; i < steps; i++) {
        flightScene.stepSimulation(1 / 60);
      }
    },
    pause() {
      flightScene.paused = true;
    },
    resume() {
      flightScene.paused = false;
    },
    startMission(missionId: number) {
      hud.closeModal();
      flightScene.loadMission(missionId, false);
    },
    toggleMotor(index: number) {
      flightScene.toggleMotor(index);
    },
    rewindStep(seconds = 2.0) {
      flightScene.triggerRewindPulse(seconds);
    },
  };

  void game;
}

void bootstrap();
