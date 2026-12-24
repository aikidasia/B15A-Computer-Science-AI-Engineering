import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { ForgeScene } from './scenes/ForgeScene';
import { UiController } from './uiController';
import { gameAudio } from './audioManager';
import type { SaveData } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highestStage: 1,
  highScore: 0,
  unlockedConcepts: []
};

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (n: string) => Record<string, unknown> } })
    ?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite') as
    | { _renderOptions?: { wrapFrame?: boolean } }
    | undefined;
  const texturer = nodes?.getNode?.('TexturerTileSprite') as
    | {
        _hwRepeatPatched?: boolean;
        run?: (ctx: unknown, go: { isCropped?: boolean }, el: unknown) => void;
        frame?: { source?: { glTexture?: { wrapS: number; wrapT: number } }; u0: number; v0: number; u1: number; v1: number };
        uvMatrix?: { quad: number[] };
      }
    | undefined;
  if (!submitter || !texturer || texturer._hwRepeatPatched || !texturer.run) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (ctx: unknown, go: { isCropped?: boolean }, el: unknown) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f &&
      f.u0 === 0 &&
      f.v0 === 1 &&
      f.u1 === 1 &&
      f.v1 === 0;
    if (submitter._renderOptions) {
      submitter._renderOptions.wrapFrame = !hwRepeat;
    }
    if (hwRepeat && this.uvMatrix?.quad) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  const loaded = await loadState<SaveData>('alu_forge_save', DEFAULT_SAVE).catch(() => DEFAULT_SAVE);
  const saveData: SaveData = {
    ...DEFAULT_SAVE,
    ...(loaded && typeof loaded === 'object' ? loaded : {}),
    highestStage: Number.isFinite(loaded?.highestStage) ? loaded.highestStage : 1,
    highScore: Number.isFinite(loaded?.highScore) ? loaded.highScore : 0,
    unlockedConcepts: Array.isArray(loaded?.unlockedConcepts) ? loaded.unlockedConcepts : []
  };

  let sceneRef: ForgeScene | null = null;

  const ui = new UiController({
    onStart: () => {
      void gameAudio.initAndUnlock();
      ui.hideTitle();
      sceneRef?.startCampaign();
    },
    onResetBoard: () => {
      void gameAudio.initAndUnlock();
      sceneRef?.resetCurrentBoard(false);
    },
    onToggleMute: () => {
      void gameAudio.initAndUnlock();
      return gameAudio.toggleMute();
    },
    onConceptDismiss: () => {
      void gameAudio.initAndUnlock();
      sceneRef?.onConceptClosed();
    },
    onCatchOverflow: () => {
      void gameAudio.initAndUnlock();
      sceneRef?.triggerCatchOverflow();
    },
    onSubmitTelemetry: () => {
      void gameAudio.initAndUnlock();
      sceneRef?.triggerSubmitTelemetry();
    },
    onReplayAll: () => {
      void gameAudio.initAndUnlock();
      sceneRef?.startCampaign();
    }
  });

  ui.setSaveNote(saveData.highestStage, saveData.highScore);
  ui.setMuteLabel(gameAudio.isMuted());

  const persistProgress = (stageIndex: number, score: number) => {
    saveData.highestStage = Math.max(saveData.highestStage, stageIndex);
    saveData.highScore = Math.max(saveData.highScore, score);
    void saveState('alu_forge_save', saveData);
  };

  const forgeScene = new ForgeScene(ui, saveData, persistProgress);
  sceneRef = forgeScene;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#0b111a',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    },
    callbacks: {
      postBoot: enableTileSpriteHardwareRepeat
    },
    scene: [forgeScene]
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  registerAutoSave(
    () => ({
      alu_forge_save: {
        ...saveData,
        highestStage: Math.max(saveData.highestStage, forgeScene.getStageIndex()),
        highScore: Math.max(saveData.highScore, forgeScene.getScore())
      }
    }),
    { intervalMs: 12000, key: 'alu_forge_save' }
  );

  // Expose deterministic window.game handle
  window.game = {
    get state() {
      return forgeScene.getPublicState();
    },
    sim(seconds: number) {
      forgeScene.stepSim(seconds);
    },
    pause() {
      forgeScene.setPaused(true);
    },
    resume() {
      forgeScene.setPaused(false);
    },
    startGame() {
      ui.hideTitle();
      forgeScene.startCampaign();
    },
    jumpToStage(stageIndex: number) {
      ui.hideTitle();
      ui.hideConcept();
      forgeScene.loadStage(stageIndex, false);
    }
  };
}

void boot();
