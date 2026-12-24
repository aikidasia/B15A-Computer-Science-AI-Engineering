import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { sound } from './audio';
import { CpuSimulation } from './engine/simulation';
import { CpuScene } from './scenes/CpuScene';
import { SaveData } from './types';
import { OverlayController } from './ui/overlay';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestGhz: 1.0,
  unlockedStage: 1,
};

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (k: string) => any } })
    ?.renderNodes;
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

async function bootstrap(): Promise<void> {
  // Wait for local OFL fonts so Canvas/Phaser typography renders crisply
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed with fallback if fonts API fails
    }
  }

  // Start preloading audio in background
  void sound.preload();

  // Hydrate persistent save data safely
  const rawSave = await loadState<Partial<SaveData>>('ccc_save_v1', DEFAULT_SAVE);
  const saveData: SaveData = {
    schemaVersion: 1,
    highScore: Number.isFinite(rawSave?.highScore) ? Number(rawSave.highScore) : 0,
    bestGhz: Number.isFinite(rawSave?.bestGhz) ? Number(rawSave.bestGhz) : 1.0,
    unlockedStage: Number.isFinite(rawSave?.unlockedStage) ? Number(rawSave.unlockedStage) : 1,
  };

  const sim = new CpuSimulation();

  const persistProgress = () => {
    const snap = sim.getSnapshot();
    saveData.highScore = Math.max(saveData.highScore, snap.score);
    saveData.bestGhz = Math.max(saveData.bestGhz, snap.peakGhz);
    saveData.unlockedStage = Math.max(saveData.unlockedStage, Math.min(3, snap.stage + 1));
    overlay.setHighScoreDisplay(saveData.highScore, saveData.bestGhz);
    void saveState('ccc_save_v1', saveData);
  };

  const overlay = new OverlayController(sim, persistProgress);
  overlay.setHighScoreDisplay(saveData.highScore, saveData.bestGhz);

  registerAutoSave(
    () => {
      const snap = sim.getSnapshot();
      saveData.highScore = Math.max(saveData.highScore, snap.score);
      saveData.bestGhz = Math.max(saveData.bestGhz, snap.peakGhz);
      return { ccc_save_v1: saveData };
    },
    { intervalMs: 12000 }
  );

  // Boot Phaser 4 with responsive Scale.RESIZE and mipmap filtering
  const cpuScene = new CpuScene(sim);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#070d1a',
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
      postBoot: (g) => {
        enableTileSpriteHardwareRepeat(g);
      },
    },
    scene: [cpuScene],
  });

  // WebGL context loss resilience
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    sim.setPaused(true);
  });
  game.canvas?.addEventListener('webglcontextrestored', () => {
    sim.setPaused(false);
  });

  // Expose typed window.game handle for deterministic testing & debugging
  window.game = {
    get state() {
      return sim.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.update(dt);
      }
    },
    pause() {
      sim.setPaused(true);
    },
    resume() {
      sim.setPaused(false);
    },
    startStage(stageNum: 1 | 2 | 3) {
      sim.startStage(stageNum, stageNum === 1);
    },
    routeBus(busId) {
      return sim.routeBus(busId);
    },
  };
}

void bootstrap();
