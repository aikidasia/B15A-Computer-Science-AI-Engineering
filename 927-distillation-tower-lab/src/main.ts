import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { MISSIONS, getMissionById } from './data/missions';
import { DistillationSim } from './sim/distillation';
import { LabScene } from './scenes/LabScene';
import { HudController } from './ui/HudController';
import { LabAudio } from './audio';
import { SaveData, SimParams } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  completedMissions: {},
  bestEnergyKwh: {},
  seenConcepts: [],
  tutorialCompleted: false,
  lastMissionId: 'bio_ethanol',
};

async function hydrateSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData>>('distillation_lab_save_v1', DEFAULT_SAVE);
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SAVE);
  return {
    ...structuredClone(DEFAULT_SAVE),
    ...raw,
    completedMissions:
      raw.completedMissions && typeof raw.completedMissions === 'object'
        ? { ...raw.completedMissions }
        : {},
    bestEnergyKwh:
      raw.bestEnergyKwh && typeof raw.bestEnergyKwh === 'object' ? { ...raw.bestEnergyKwh } : {},
    seenConcepts: Array.isArray(raw.seenConcepts) ? [...raw.seenConcepts] : [],
    tutorialCompleted: Boolean(raw.tutorialCompleted),
    lastMissionId:
      typeof raw.lastMissionId === 'string' && MISSIONS.some((m) => m.id === raw.lastMissionId)
        ? raw.lastMissionId
        : 'bio_ethanol',
  };
}

async function boot(): Promise<void> {
  // Wait for local OFL fonts so Canvas text renders crisply
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly
    }
  }

  const saveData = await hydrateSave();
  const audio = new LabAudio();
  void audio.preload();

  const initialMission = getMissionById(saveData.lastMissionId);
  const sim = new DistillationSim(initialMission);
  const labScene = new LabScene();

  let screen: 'title' | 'playing' | 'gameover' = 'title';
  let paused = false;
  let wasFlooding = false;
  let wasBatchComplete = false;
  let totalScore = Object.values(saveData.completedMissions).reduce((a, b) => a + b * 100, 0);

  const hud = new HudController(
    {
      onStartGame: () => {
        startGame();
      },
      onParamsChange: (partial, source) => {
        audio.unlockAndStartBgm();
        sim.setParams(partial);
        hud.syncControlInputs(sim.params);
        if (source === 'tray') {
          audio.playSfx('tray', { volume: 0.65 });
        } else {
          audio.playSfx('valve', { volume: 0.4, minGapMs: 90 });
        }
      },
      onFlushFlasks: () => {
        sim.flushFlasks();
        wasBatchComplete = false;
      },
      onResetBatch: () => {
        sim.resetBatch(true);
        wasBatchComplete = false;
        wasFlooding = false;
      },
      onTogglePause: () => {
        paused = !paused;
        return paused;
      },
      onToggleMute: () => {
        return audio.toggleMute();
      },
      onSelectMission: (missionId) => {
        loadMission(missionId);
      },
      onConceptShown: (conceptId) => {
        if (!saveData.seenConcepts.includes(conceptId)) {
          saveData.seenConcepts.push(conceptId);
          void saveState('distillation_lab_save_v1', saveData);
          audio.playSfx('chime', { volume: 0.5 });
        }
      },
      onTutorialComplete: () => {
        saveData.tutorialCompleted = true;
        void saveState('distillation_lab_save_v1', saveData);
      },
      onUiClick: () => {
        audio.unlockAndStartBgm();
        audio.playSfx('valve', { volume: 0.35 });
      },
    },
    saveData
  );

  function startGame(): void {
    if (screen === 'playing') return;
    audio.unlockAndStartBgm();
    audio.playSfx('chime', { volume: 0.55 });
    screen = 'playing';
    paused = false;
    sim.resetBatch(true);
    hud.showGameplay(sim.getMission(), sim.params, audio.isMuted());
  }

  function loadMission(missionId: string): void {
    const m = getMissionById(missionId);
    sim.loadMission(m);
    saveData.lastMissionId = m.id;
    wasFlooding = false;
    wasBatchComplete = false;
    paused = false;
    hud.syncMissionHeader(m, sim.params);
    void saveState('distillation_lab_save_v1', saveData);
  }

  function stepSimulation(dt: number): void {
    const snap =
      screen === 'playing' && !paused
        ? sim.step(dt)
        : sim.getSnapshot();

    labScene.setSnapshot(snap);

    if (screen === 'playing') {
      // Trigger Vapor Flood audio + first-time concept explanation
      if (snap.isFlooding && !wasFlooding) {
        audio.playSfx('flood', { volume: 0.75 });
        if (!saveData.seenConcepts.includes('vapor_flood')) {
          hud.openConceptModal('vapor_flood', 2);
        }
      }
      wasFlooding = snap.isFlooding;

      // Trigger Batch Complete celebration & persistence
      if (snap.batchComplete && !wasBatchComplete) {
        wasBatchComplete = true;
        audio.playSfx('success', { volume: 0.8 });
        const mId = sim.getMission().id;
        const prevStars = saveData.completedMissions[mId] ?? 0;
        saveData.completedMissions[mId] = Math.max(prevStars, snap.starsEarned);
        const prevBest = saveData.bestEnergyKwh[mId];
        if (prevBest === undefined || snap.energyKwh < prevBest) {
          saveData.bestEnergyKwh[mId] = snap.energyKwh;
        }
        totalScore = Object.values(saveData.completedMissions).reduce((a, b) => a + b * 100, 0);
        void saveState('distillation_lab_save_v1', saveData);
      }

      hud.updateFromSnapshot(sim.getMission(), sim.params, snap);
    }

    // Sync window.game.state for deterministic inspection
    syncDebugHandle(snap);
  }

  function syncDebugHandle(snap = sim.getSnapshot()): void {
    if (!window.game) return;
    window.game.state = {
      screen,
      score: totalScore,
      missionId: snap.missionId,
      energyKwh: snap.energyKwh,
      isFlooding: snap.isFlooding,
      batchComplete: snap.batchComplete,
      params: { ...sim.params },
      ports: snap.ports.map((p) => ({
        name: p.name,
        avgPurity: p.avgPurity,
        collectedLiters: p.collectedLiters,
        targetMet: p.targetMet,
      })),
    };
  }

  labScene.setCallbacks(
    () => {
      // Push an active preview snapshot on title screen so tower bubbles gently behind overlay
      labScene.setSnapshot(sim.getSnapshot());
      hud.setSceneReady();
    },
    () => {
      if (screen === 'playing' && !paused) {
        audio.playSfx('bubble', { volume: 0.16, jitter: 0.25, minGapMs: 320 });
      }
    }
  );

  // Phaser 4 game instance with responsive RESIZE scaling and mipmap filtering
  const phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0a1420',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [labScene],
  });

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
  });

  // Drive simulation from requestAnimationFrame synced cleanly at 60Hz max dt
  let lastTs = performance.now();
  function frameLoop(now: number): void {
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    stepSimulation(dt);
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);

  // Register tab-close & periodic auto-save
  registerAutoSave(() => ({ distillation_lab_save_v1: saveData }), { intervalMs: 15000 });

  // Expose typed window.game debug & test handle
  window.game = {
    state: {
      screen,
      score: totalScore,
      missionId: sim.getMission().id,
      energyKwh: 0,
      isFlooding: false,
      batchComplete: false,
      params: { ...sim.params },
      ports: [],
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        stepSimulation(dt);
      }
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    startGame() {
      startGame();
    },
    setParams(partial: Partial<SimParams>) {
      sim.setParams(partial);
      hud.syncControlInputs(sim.params);
      stepSimulation(0.016);
    },
    loadMission(missionId: string) {
      loadMission(missionId);
      stepSimulation(0.016);
    },
    flushFlasks() {
      sim.flushFlasks();
      stepSimulation(0.016);
    },
  };
  syncDebugHandle();
}

void boot();
