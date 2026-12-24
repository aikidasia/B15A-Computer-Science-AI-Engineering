import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { GridAudio } from './audio/GridAudio';
import { CABLE_TIERS, LEVELS, TRANSFORMER_TIERS } from './data/levels';
import { GridScene } from './scenes/GridScene';
import { GridSim } from './sim/GridSim';
import type { PhaseId, SaveData } from './types';
import { HudController } from './ui/HudController';

const SAVE_KEY = 'power_grid_router_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedLevel: 1,
  completedLevels: [],
  funding: 0,
  upgrades: { cableTier: 0, transformerTier: 0 },
  seenConcepts: [],
  bestEfficiency: {},
};

function hydrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SAVE);
  const r = raw as Partial<SaveData>;
  return {
    schemaVersion: 1,
    unlockedLevel:
      Number.isFinite(r.unlockedLevel) && (r.unlockedLevel as number) >= 1
        ? Math.min(LEVELS.length, Math.floor(r.unlockedLevel as number))
        : 1,
    completedLevels: Array.isArray(r.completedLevels) ? r.completedLevels : [],
    funding: Number.isFinite(r.funding) && (r.funding as number) >= 0 ? Math.floor(r.funding as number) : 0,
    upgrades: {
      cableTier:
        Number.isFinite(r.upgrades?.cableTier)
          ? Math.max(0, Math.min(CABLE_TIERS.length - 1, r.upgrades!.cableTier))
          : 0,
      transformerTier:
        Number.isFinite(r.upgrades?.transformerTier)
          ? Math.max(0, Math.min(TRANSFORMER_TIERS.length - 1, r.upgrades!.transformerTier))
          : 0,
    },
    seenConcepts: Array.isArray(r.seenConcepts) ? r.seenConcepts : [],
    bestEfficiency: r.bestEfficiency && typeof r.bestEfficiency === 'object' ? { ...r.bestEfficiency } : {},
  };
}

/** Phaser 4 TileSprite hardware-repeat UV patch for clean trilinear mipmapping */
function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (n: string) => Record<string, unknown> } })
    ?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite') as { _renderOptions?: { wrapFrame: boolean } } | undefined;
  const texturer = nodes?.getNode?.('TexturerTileSprite') as
    | {
        _hwRepeatPatched?: boolean;
        run?: (ctx: unknown, go: { isCropped?: boolean }, el: unknown) => void;
        frame?: {
          source?: { glTexture?: { wrapS?: number; wrapT?: number } };
          u0: number;
          v0: number;
          u1: number;
          v1: number;
        };
        uvMatrix?: { quad: number[] };
      }
    | undefined;
  if (!submitter || !texturer || texturer._hwRepeatPatched || !texturer.run) return;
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
      f.u0 === 0 &&
      f.v0 === 1 &&
      f.u1 === 1 &&
      f.v1 === 0;
    if (submitter._renderOptions) {
      submitter._renderOptions.wrapFrame = !hwRepeat;
    }
    if (hwRepeat && this.uvMatrix) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Proceed if fonts API unavailable
  }

  const loaded = await loadState<SaveData>(SAVE_KEY, DEFAULT_SAVE);
  const save: SaveData = hydrateSave(loaded);

  const audio = new GridAudio();
  void audio.preload();

  const sim = new GridSim(LEVELS[0], save.upgrades);
  const gridScene = new GridScene();

  let screenState: 'title' | 'playing' | 'gameover' | 'victory' = 'title';
  let modalOpen = false;
  let hud!: HudController;

  const persistSave = (): void => {
    void saveState(SAVE_KEY, save);
  };

  registerAutoSave(() => ({ [SAVE_KEY]: save }), { intervalMs: 12000 });

  const startLevel = (levelId: number): void => {
    const lvl = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
    sim.loadLevel(lvl, save.upgrades);
    gridScene.rebuildBoardNodes();
    screenState = 'playing';
    modalOpen = false;
    gridScene.setPaused(false);
    hud.hideTitle();
    hud.onLevelLoaded();
    gridScene.layoutBoard();

    for (const cid of lvl.introConceptIds) {
      hud.queueConcept(cid);
    }
    syncWindowGame();
  };

  hud = new HudController(sim, audio, save, {
    onStartGame: (levelId) => startLevel(levelId),
    onSelectLevel: (levelId) => startLevel(levelId),
    onRestartLevel: () => startLevel(sim.level.id),
    onClearCables: () => {
      sim.clearAllCables();
      hud.updateHud();
    },
    onBuyCableUpgrade: (tier) => {
      const info = CABLE_TIERS[tier];
      if (!info || save.funding < info.cost || save.upgrades.cableTier >= tier) return;
      save.funding -= info.cost;
      save.upgrades.cableTier = tier;
      sim.setUpgrades(save.upgrades);
      hud.syncSave(save);
      persistSave();
    },
    onBuyTransformerUpgrade: (tier) => {
      const info = TRANSFORMER_TIERS[tier];
      if (!info || save.funding < info.cost || save.upgrades.transformerTier >= tier) return;
      save.funding -= info.cost;
      save.upgrades.transformerTier = tier;
      sim.setUpgrades(save.upgrades);
      hud.syncSave(save);
      persistSave();
    },
    onConceptDismissed: (conceptId) => {
      if (!save.seenConcepts.includes(conceptId)) {
        save.seenConcepts.push(conceptId);
        persistSave();
      }
    },
    onModalStateChanged: (open) => {
      modalOpen = open;
      gridScene.setPaused(open || screenState !== 'playing');
    },
  });

  gridScene.bindContext(sim, {
    onSelectNode: (node) => hud.onNodeSelected(node),
    onCableToggled: (result) => {
      if (result === 'added') audio.play('connect');
      else if (result === 'removed') audio.play('disconnect');
      hud.updateHud();
    },
    onFirstGesture: () => audio.unlockAndStartBgm(),
  });

  sim.on('updated', () => {
    hud.updateHud();
    audio.updateTransformerHum(
      sim.metrics.maxTransformerTemp,
      screenState === 'playing' && !modalOpen && sim.metrics.totalDeliveredKw > 0,
    );
    syncWindowGame();
  });

  sim.on('conceptTrigger', (cid) => {
    hud.queueConcept(cid);
  });

  sim.on('surgeWarning', () => {
    audio.play('surge');
  });

  sim.on('surgeStarted', () => {
    audio.play('surge');
  });

  sim.on('thermalTrip', (nodeName) => {
    audio.play('overload');
    screenState = 'gameover';
    gridScene.setPaused(true);
    hud.showThermalTrip(nodeName);
    syncWindowGame();
  });

  sim.on('contractComplete', () => {
    audio.play('win');
    screenState = 'victory';
    gridScene.setPaused(true);

    const lvlId = sim.level.id;
    const firstClear = !save.completedLevels.includes(lvlId);
    const reward = firstClear ? sim.level.rewardFunding : Math.round(sim.level.rewardFunding * 0.35);
    save.funding += reward;
    if (firstClear) {
      save.completedLevels.push(lvlId);
    }
    if (lvlId >= save.unlockedLevel && lvlId < LEVELS.length) {
      save.unlockedLevel = lvlId + 1;
    }
    save.bestEfficiency[lvlId] = Math.max(save.bestEfficiency[lvlId] ?? 0, sim.metrics.efficiencyPct);
    hud.syncSave(save);
    persistSave();
    hud.showContractComplete(reward);
    syncWindowGame();
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#070d20',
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
    scene: [gridScene],
  });

  // Keep canvas resilient against WebGL context loss
  game.events.once(Phaser.Core.Events.READY, () => {
    gridScene.setPaused(true);
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        gridScene.setPaused(true);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        if (screenState === 'playing' && !modalOpen) {
          gridScene.setPaused(false);
        }
      });
    }
  });

  const syncWindowGame = (): void => {
    if (!window.game) return;
    window.game.state.screen = screenState;
    window.game.state.score = save.funding + sim.metrics.efficiencyPct * 10;
    window.game.state.lives = sim.metrics.thermalTripped ? 0 : 1;
    window.game.state.levelId = sim.level.id;
    window.game.state.efficiencyPct = sim.metrics.efficiencyPct;
    window.game.state.heatLossKw = Math.round(sim.metrics.totalHeatLossKw * 10) / 10;
    window.game.state.funding = save.funding;
    window.game.state.cableCount = sim.cables.length;
    window.game.state.tutorialStep = sim.metrics.tutorialStep;
  };

  window.game = {
    state: {
      screen: screenState,
      score: 0,
      lives: 1,
      levelId: 1,
      efficiencyPct: 0,
      heatLossKw: 0,
      funding: save.funding,
      cableCount: 0,
      tutorialStep: 0,
      player: { x: 0, y: 0 },
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      syncWindowGame();
    },
    pause() {
      gridScene.setPaused(true);
    },
    resume() {
      if (screenState === 'playing' && !modalOpen) {
        gridScene.setPaused(false);
      }
    },
    startLevel(levelId: number) {
      startLevel(levelId);
    },
    connectNodes(fromId: string, toId: string) {
      const res = sim.toggleCable(fromId, toId);
      hud.updateHud();
      syncWindowGame();
      return res === 'added';
    },
    setTransformerRatio(nodeId: string, primaryTurns: number, secondaryTurns: number) {
      sim.setTransformerRatio(nodeId, primaryTurns, secondaryTurns);
      hud.updateHud();
      syncWindowGame();
    },
    setLoadPhase(nodeId: string, phase: PhaseId) {
      sim.setLoadPhase(nodeId, phase);
      hud.updateHud();
      syncWindowGame();
    },
  };
}

void boot();
