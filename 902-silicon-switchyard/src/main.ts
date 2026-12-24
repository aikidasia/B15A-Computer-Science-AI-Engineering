import Phaser from 'phaser';
import { SwitchyardScene } from './scenes/SwitchyardScene';
import { SwitchyardAudio } from './systems/audio';
import { attachAutoSave, hydrateSave } from './systems/storage';
import { HudController } from './ui/HudController';
import type { SaveData } from './types';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (k: string) => any } })?.renderNodes;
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
  // Wait for bundled offline fonts before rendering Canvas/Phaser text
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font API rejects
    }
  }

  const audio = new SwitchyardAudio();
  void audio.initAssets();

  const save: SaveData = await hydrateSave();
  attachAutoSave(() => save);

  const scene = new SwitchyardScene();
  scene.audio = audio;

  const parent = document.getElementById('game-container')!;
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#070d19',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: '100%',
      height: '100%',
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: enableTileSpriteHardwareRepeat,
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  const hud = new HudController(scene, audio, save);

  // Enable Start button once Phaser scene is ready
  const startBtn = document.getElementById('btn-start-game') as HTMLButtonElement | null;
  if (startBtn) {
    startBtn.disabled = false;
  }

  // Expose deterministic window.game debug & playtest handle
  window.game = {
    get state() {
      return {
        screen: hud.screen,
        score: save.totalScore,
        lives: 3,
        levelId: scene.currentLevel.id,
        era: scene.currentLevel.era,
        simRunning: scene.simRunning,
        overclocked: scene.overclocked,
        placedCount: scene.components.filter((c) => !c.locked).length,
        wireCount: scene.wires.length,
        metrics: scene.lastMetrics,
        player: { x: 0, y: 0 },
      };
    },
    sim(seconds: number) {
      scene.advanceSimBySeconds(seconds);
    },
    pause() {
      game.scene.pause('SwitchyardScene');
    },
    resume() {
      game.scene.resume('SwitchyardScene');
    },
    startGame() {
      hud.startGame();
    },
    loadLevel(levelId: number) {
      if (hud.screen === 'title') hud.startGame();
      scene.loadLevel(levelId, false);
    },
    runTest() {
      scene.startTruthTableRun();
    },
    stepTest() {
      scene.stepTruthTable();
    },
    resetBoard() {
      scene.resetBoard();
    },
    dismissModal() {
      hud.dismissModal();
    },
  };
}

void boot();
