import Phaser from 'phaser';
import { UPGRADES } from './data';
import { WarehouseAudio } from './audio';
import { bindAutoSave, DEFAULT_SAVE, loadWarehouseSave, persistWarehouseSave } from './storage';
import { WarehouseScene } from './scenes/WarehouseScene';
import { SaveData, ToolId } from './types';
import { WarehouseUI } from './ui';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (k: string) => unknown } })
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
        uvMatrix: { quad: number[] };
      }
    | undefined;

  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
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
      f?.u0 === 0 &&
      f?.v0 === 1 &&
      f?.u1 === 1 &&
      f?.v1 === 0;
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
  // Ensure offline @font-face fonts are ready before canvas text draws
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  let save: SaveData = structuredClone(DEFAULT_SAVE);
  try {
    save = await loadWarehouseSave();
  } catch {
    save = structuredClone(DEFAULT_SAVE);
  }

  const audio = new WarehouseAudio();
  void audio.preload();

  const scene = new WarehouseScene();
  let lastStartedShift = save.currentShift;
  let lastStartedEndless = false;

  const ui = new WarehouseUI({
    onStartShift: (shiftNum, isEndless = false) => {
      lastStartedShift = shiftNum;
      lastStartedEndless = isEndless;
      ui.showPlaying();
      scene.startShift(shiftNum, isEndless);
    },
    onTriggerTool: (tool: ToolId) => {
      scene.triggerTool(tool);
    },
    onToggleMute: () => audio.toggleMute(),
    onPauseToggle: (paused) => {
      scene.setPaused(paused);
    },
    onGuideDismiss: () => {
      scene.dismissCurrentGuide();
    },
    onBuyUpgrade: (upgradeId) => {
      const def = UPGRADES.find((u) => u.id === upgradeId);
      if (!def) return;
      const lvl = upgradeId === 'endless' ? (save.upgrades.endlessUnlocked ? 1 : 0) : save.upgrades[upgradeId];
      if (lvl >= def.maxLevel) return;
      const cost = def.costs[lvl];
      if (save.ep < cost) return;

      save.ep -= cost;
      if (upgradeId === 'endless') {
        save.upgrades.endlessUnlocked = true;
      } else {
        save.upgrades[upgradeId] += 1;
      }
      audio.playSfx('upgrade', { volume: 0.72 });
      void persistWarehouseSave(save);
      ui.renderShopCards(save);
    },
    onRestartShift: () => {
      ui.showPlaying();
      scene.startShift(lastStartedShift, lastStartedEndless);
    },
    onReturnTitle: () => {
      scene.returnToTitle();
      ui.showTitle(save);
    },
    onButtonClickSfx: () => {
      audio.playSfx('click', { volume: 0.55 });
    },
  });

  ui.updateMuteLabel(audio.isMuted());

  scene.bindHooks({
    audio,
    getSave: () => save,
    onSaveChanged: () => {
      void persistWarehouseSave(save);
    },
    onHudUpdate: (data) => ui.updateHud(data),
    onTutorialBanner: (badge, text) => ui.showTutorialBanner(badge, text),
    onShowGuide: (guide) => ui.showGuideModal(guide),
    onShiftComplete: (result) => ui.showShiftComplete(result, save),
    onGameOver: (isEndless, sortedCount, bestEndless) =>
      ui.showGameOver(isEndless, sortedCount, bestEndless),
  });

  bindAutoSave(() => save);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth || 1280,
    height: window.innerHeight || 720,
    backgroundColor: '#dce8f2',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      antialias: true,
    },
    callbacks: {
      postBoot: (bootedGame) => {
        enableTileSpriteHardwareRepeat(bootedGame);
      },
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    scene.setPaused(true);
  });

  // Keyboard pause toggle
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      if (scene.getSnapshot().screen === 'playing') {
        ui.openCheatSheetInGame();
      }
    } else if (e.key === 'm' || e.key === 'M') {
      ui.updateMuteLabel(audio.toggleMute());
    }
  });

  ui.showTitle(save);

  // Expose deterministic debug/playtest handle
  window.game = {
    get state() {
      return scene.getSnapshot();
    },
    sim(seconds: number) {
      scene.sim(seconds);
    },
    pause() {
      scene.setPaused(true);
    },
    resume() {
      scene.setPaused(false);
    },
    startShift(shiftNum = 1) {
      ui.showPlaying();
      scene.startShift(shiftNum, shiftNum === 0);
    },
    triggerTool(tool: ToolId) {
      return scene.triggerTool(tool);
    },
  };
}

void bootstrap();
