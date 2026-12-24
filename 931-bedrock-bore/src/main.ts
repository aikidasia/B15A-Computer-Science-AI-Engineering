import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { sound } from './audio';
import { GeologyScene } from './scene/GeologyScene';
import { HudController } from './ui/HudController';
import { SaveData } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  completedContracts: [],
  highScore: 0,
  seenConcepts: [],
  muted: false,
};

async function boot(): Promise<void> {
  // Wait for curated offline OFL fonts so Canvas & DOM typography render crisply
  try {
    await document.fonts.ready;
  } catch {
    // Fallback if fonts API unavailable
  }

  // Kick off audio preloading in parallel
  void sound.preload();

  const savedRaw = await loadState<Partial<SaveData>>('bedrock_bore_save', DEFAULT_SAVE);
  const saveData: SaveData = {
    ...DEFAULT_SAVE,
    ...(savedRaw && typeof savedRaw === 'object' ? savedRaw : {}),
    completedContracts: Array.isArray(savedRaw?.completedContracts) ? savedRaw.completedContracts : [],
    seenConcepts: Array.isArray(savedRaw?.seenConcepts) ? savedRaw.seenConcepts : [],
    highScore: Number.isFinite(savedRaw?.highScore) ? Number(savedRaw.highScore) : 0,
  };

  const scene = new GeologyScene();
  let hud!: HudController;

  const persistSave = (): void => {
    const snap = scene.getSnapshot();
    saveData.highScore = Math.max(saveData.highScore, snap.score);
    saveData.seenConcepts = hud.getSeenConcepts();
    saveData.muted = sound.isMuted();
    void saveState('bedrock_bore_save', saveData);
  };

  hud = new HudController(scene, saveData.seenConcepts, persistSave);

  scene.bindCallbacks({
    onStateChange: (snapshot) => {
      hud.updateState(snapshot);
      if (snapshot.phase === 'complete' && !saveData.completedContracts.includes(snapshot.contractId)) {
        saveData.completedContracts.push(snapshot.contractId);
        persistSave();
      }
    },
    onTooltipChange: (tip) => hud.updateTooltip(tip),
    onConceptTrigger: (id) => hud.showConceptOnce(id),
    onTutorialUpdate: (txt) => hud.updateTutorial(txt),
    onToast: (msg) => hud.showToast(msg),
    onContractResult: (passed, title, body, summary) => {
      hud.showContractResult(passed, title, body, summary);
      persistSave();
    },
    onFoundationUiSync: (slots, selectedId, quakeRunning) =>
      hud.syncFoundationUi(slots, selectedId, quakeRunning),
    onTbmUiSync: (tbm) => hud.syncTbmUi(tbm),
  });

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

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#13202d',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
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
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Register periodic / tab-close auto-save
  registerAutoSave(
    () => {
      const snap = scene.getSnapshot();
      saveData.highScore = Math.max(saveData.highScore, snap.score);
      saveData.seenConcepts = hud.getSeenConcepts();
      return { bedrock_bore_save: saveData };
    },
    { intervalMs: 12000 },
  );

  // Expose typed window.game handle for deterministic testing & debugging
  window.game = {
    get state() {
      return scene.getSnapshot();
    },
    sim(seconds: number) {
      scene.simStep(seconds);
    },
    pause() {
      scene.setPaused(true);
    },
    resume() {
      scene.setPaused(false);
    },
    startGame() {
      document.getElementById('modal-title')?.classList.add('hidden');
      scene.startGame();
    },
    selectContract(id: number) {
      document.getElementById('modal-title')?.classList.add('hidden');
      scene.selectContract(id);
    },
    openGuide() {
      hud.openGuide();
    },
  };
}

void boot();
