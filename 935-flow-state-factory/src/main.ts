import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { GameAudio } from './audio';
import { FactoryScene } from './scenes/FactoryScene';
import { FactorySimulation } from './simulation';
import { FactoryUI } from './ui';
import type { ConceptId, SaveData, ScreenMode } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highestShiftUnlocked: 0,
  bestProfitByShift: {},
  seenConcepts: [],
  muted: false,
};

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (k: string) => unknown } })?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite') as { _renderOptions?: { wrapFrame: boolean } } | undefined;
  const texturer = nodes?.getNode?.('TexturerTileSprite') as {
    _hwRepeatPatched?: boolean;
    run?: (ctx: unknown, go: { isCropped?: boolean }, el: unknown) => void;
    frame?: { source?: { glTexture?: { wrapS: number; wrapT: number } }; u0: number; v0: number; u1: number; v1: number };
    uvMatrix?: { quad: number[] };
  } | undefined;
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
  // Wait for local offline fonts before initializing canvas text
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const rawSave = await loadState<Partial<SaveData>>('flow_state_factory_v1', DEFAULT_SAVE);
  const saveData: SaveData = {
    ...DEFAULT_SAVE,
    ...rawSave,
    seenConcepts: Array.isArray(rawSave?.seenConcepts) ? [...rawSave.seenConcepts] : [],
    bestProfitByShift:
      rawSave?.bestProfitByShift && typeof rawSave.bestProfitByShift === 'object'
        ? { ...rawSave.bestProfitByShift }
        : {},
  };

  const sim = new FactorySimulation(0);
  const audio = new GameAudio(saveData.muted);
  const scene = new FactoryScene();

  let screen: ScreenMode = 'title';
  let chosenShiftOnTitle = 0;
  let activeConcept: ConceptId | null = null;
  let glossaryOpen = false;
  const seenSet = new Set<ConceptId>(saveData.seenConcepts);

  const uiRoot = document.getElementById('ui-root')!;

  const syncWindowHandle = (): void => {
    const bnIdx = sim.metrics.bottleneckIndex;
    window.game = {
      state: {
        screen: screen === 'shift_complete' ? 'gameover' : screen,
        score: sim.metrics.dailyProfit,
        lives: Math.max(0, 3 - Math.floor(sim.metrics.defectRatePct / 12)),
        player: { selectedStation: sim.selectedStationIndex },
        shiftIndex: sim.shift.index,
        throughput: sim.metrics.throughputPerMin,
        wip: sim.metrics.totalWip,
        leadTime: sim.metrics.leadTimeSec,
        defectRate: sim.metrics.defectRatePct,
        dailyProfit: sim.metrics.dailyProfit,
        flowState: sim.metrics.inFlowState,
        bottleneckId: bnIdx >= 0 ? sim.stations[bnIdx]?.id ?? null : null,
        tutorialStep: sim.tutorialStep,
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        const prevPaused = sim.paused;
        sim.paused = false;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        sim.paused = prevPaused;
        ui.sync(sim);
        syncWindowHandle();
      },
      pause() {
        sim.paused = true;
      },
      resume() {
        sim.paused = false;
      },
    };
  };

  const triggerConceptIfNew = (conceptId: ConceptId): void => {
    if (screen !== 'playing' || seenSet.has(conceptId) || activeConcept !== null) return;
    seenSet.add(conceptId);
    saveData.seenConcepts = Array.from(seenSet);
    activeConcept = conceptId;
    sim.paused = true;
    ui.showConcept(conceptId);
    void saveState('flow_state_factory_v1', saveData);
  };

  const startShift = (shiftIndex: number): void => {
    sim.loadShift(shiftIndex);
    screen = 'playing';
    activeConcept = null;
    glossaryOpen = false;
    sim.paused = false;
    scene.rebuildStations();
    ui.setScreen('playing');
    ui.showConcept(null);
    ui.sync(sim);
    if (sim.shift.introConcept && !seenSet.has(sim.shift.introConcept)) {
      triggerConceptIfNew(sim.shift.introConcept);
    }
    syncWindowHandle();
  };

  const ui = new FactoryUI(uiRoot, {
    onStartGame: () => {
      void audio.unlockAndStart();
      audio.play('click');
      startShift(chosenShiftOnTitle);
    },
    onSelectShift: (shiftIndex) => {
      void audio.unlockAndStart();
      audio.play('click');
      chosenShiftOnTitle = shiftIndex;
      sim.loadShift(shiftIndex);
      scene.rebuildStations();
      syncWindowHandle();
    },
    onShiftTask: (stationIndex, dir) => {
      void audio.unlockAndStart();
      if (sim.shiftTask(stationIndex, dir)) {
        audio.play('shift');
        navigator.vibrate?.(12);
      }
      ui.sync(sim);
      syncWindowHandle();
    },
    onToggleKanban: (stationIndex) => {
      void audio.unlockAndStart();
      if (sim.toggleKanban(stationIndex)) {
        audio.play('kanban');
        navigator.vibrate?.(15);
      }
      ui.sync(sim);
      syncWindowHandle();
    },
    onSetAllKanban: (mode) => {
      void audio.unlockAndStart();
      if (sim.setAllKanban(mode)) {
        audio.play('kanban');
        navigator.vibrate?.(15);
      }
      ui.sync(sim);
      syncWindowHandle();
    },
    onBoostSpeed: (stationIndex) => {
      void audio.unlockAndStart();
      if (sim.boostStationSpeed(stationIndex)) {
        audio.play('click');
      }
      ui.sync(sim);
      syncWindowHandle();
    },
    onTuneQuality: (stationIndex) => {
      void audio.unlockAndStart();
      if (sim.tuneQuality(stationIndex)) {
        audio.play('kanban');
      }
      ui.sync(sim);
      syncWindowHandle();
    },
    onToggleMute: () => {
      void audio.unlockAndStart();
      const muted = audio.toggleMute();
      saveData.muted = muted;
      ui.setMuted(muted);
      void saveState('flow_state_factory_v1', saveData);
    },
    onDismissConcept: () => {
      audio.play('click');
      activeConcept = null;
      sim.paused = false;
      ui.showConcept(null);
      ui.sync(sim);
    },
    onNextShift: () => {
      audio.play('click');
      startShift(sim.shift.index + 1);
    },
    onReplayShift: () => {
      audio.play('click');
      startShift(sim.shift.index);
    },
    onOpenGlossary: () => {
      void audio.unlockAndStart();
      audio.play('click');
      glossaryOpen = true;
      sim.paused = true;
      ui.setGlossaryOpen(true);
    },
    onCloseGlossary: () => {
      audio.play('click');
      glossaryOpen = false;
      sim.paused = activeConcept !== null;
      ui.setGlossaryOpen(false);
    },
  });

  ui.setMuted(saveData.muted);
  ui.setHighestShiftUnlocked(saveData.highestShiftUnlocked);

  // Wire simulation events to scene, audio, and educational pop-ups
  sim.on('flowRipple', () => {
    scene.triggerFlowRipple();
    audio.play('ripple');
    navigator.vibrate?.([15, 30, 20]);
  });

  sim.on('bottleneckWarn', () => {
    if (screen === 'playing') audio.play('warn');
  });

  sim.on('partShipped', (defective) => {
    if (screen === 'playing' && !defective) {
      audio.play('part', { volume: 0.28, jitter: 0.08 });
    }
  });

  sim.on('stationJam', () => {
    if (screen === 'playing') audio.play('jam');
  });

  sim.on('conceptTrigger', (conceptId) => {
    triggerConceptIfNew(conceptId);
  });

  sim.on('coachHint', (message, tone) => {
    ui.showCoachHint(message, tone);
  });

  sim.on('shiftComplete', (shiftIndex, metrics) => {
    screen = 'shift_complete';
    sim.paused = true;
    audio.play('clear');
    saveData.highestShiftUnlocked = Math.max(saveData.highestShiftUnlocked, shiftIndex + 1);
    saveData.bestProfitByShift[shiftIndex] = Math.max(
      saveData.bestProfitByShift[shiftIndex] || 0,
      metrics.dailyProfit
    );
    ui.setHighestShiftUnlocked(saveData.highestShiftUnlocked);
    ui.setScreen('shift_complete', metrics);
    void saveState('flow_state_factory_v1', saveData);
    syncWindowHandle();
  });

  scene.bindSimulation(sim, (stationIndex) => {
    if (screen !== 'playing') return;
    void audio.unlockAndStart();
    audio.play('click');
    sim.selectStation(stationIndex);
    ui.sync(sim);
    syncWindowHandle();
  });

  // Boot Phaser 4 with responsive RESIZE scale and trilinear mipmaps
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#cbd5e1',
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
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    sim.paused = true;
  });
  game.canvas?.addEventListener('webglcontextrestored', () => {
    if (screen === 'playing' && !activeConcept && !glossaryOpen) {
      sim.paused = false;
    }
  });

  // Fixed-timestep simulation loop hooked into Phaser's step
  let uiAccum = 0;
  game.events.on(Phaser.Core.Events.STEP, (_time: number, delta: number) => {
    const dt = Math.min(delta / 1000, 0.05);
    // Keep the live factory animating behind the title screen!
    if (screen === 'title') {
      sim.paused = false;
      sim.step(dt);
    } else if (screen === 'playing' && !sim.paused) {
      sim.step(dt);
    }

    uiAccum += dt;
    if (uiAccum >= 0.1) {
      uiAccum = 0;
      ui.sync(sim);
      syncWindowHandle();
    }
  });

  // Keyboard shortcuts for desktop convenience (1-5 select station, ArrowLeft/Right shift task, K toggle Kanban, M mute)
  window.addEventListener('keydown', (e) => {
    if (screen !== 'playing' || activeConcept || glossaryOpen) return;
    if (e.key >= '1' && e.key <= '5') {
      const idx = Number(e.key) - 1;
      if (idx < sim.stations.length) {
        sim.selectStation(idx);
        audio.play('click');
        ui.sync(sim);
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      if (sim.shiftTask(sim.selectedStationIndex, -1)) {
        audio.play('shift');
        ui.sync(sim);
      }
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      if (sim.shiftTask(sim.selectedStationIndex, 1)) {
        audio.play('shift');
        ui.sync(sim);
      }
    } else if (e.key === 'k' || e.key === 'K' || e.key === ' ') {
      if (sim.toggleKanban(sim.selectedStationIndex)) {
        audio.play('kanban');
        ui.sync(sim);
      }
    } else if (e.key === 'm' || e.key === 'M') {
      const muted = audio.toggleMute();
      saveData.muted = muted;
      ui.setMuted(muted);
    }
  });

  registerAutoSave(() => ({ flow_state_factory_v1: saveData }), { intervalMs: 15000 });

  // Initial UI & window.game sync
  ui.setScreen('title');
  ui.sync(sim);
  syncWindowHandle();
}

void boot();
