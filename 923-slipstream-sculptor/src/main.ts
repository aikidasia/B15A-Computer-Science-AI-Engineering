import Phaser from 'phaser';
import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { CHALLENGES } from './data/challenges';
import { TunnelScene } from './scenes/TunnelScene';
import { GameHandle, SaveData, StageId } from './types';
import { HudController } from './ui/HudController';

const SAVE_KEY = 'slipstream_sculptor_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  clearedStages: [],
  bestCdByStage: {},
  seenConcepts: [],
  totalScore: 0,
};

async function hydrateSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_SAVE,
      clearedStages: [],
      bestCdByStage: {},
      seenConcepts: [],
    };
  }
  return {
    schemaVersion: 1,
    clearedStages: Array.isArray(raw.clearedStages) ? (raw.clearedStages as StageId[]) : [],
    bestCdByStage: raw.bestCdByStage && typeof raw.bestCdByStage === 'object' ? { ...raw.bestCdByStage } : {},
    seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [],
    totalScore: Number.isFinite(raw.totalScore) ? (raw.totalScore as number) : 0,
  };
}

async function boot(): Promise<void> {
  // Ensure offline OFL fonts are loaded before drawing canvas text
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const saveData = await hydrateSave();

  // Audio manager via @pillowfort/web-kit/audio (unlocks on first user gesture)
  const audio = createAudio({
    bgmVolume: 0.36,
    sfxVolume: 0.68,
    muteStorageKey: 'slipstream_muted',
    defaultSfxMinGapMs: 70,
  });

  let audioLoaded = false;
  let audioStarted = false;

  const ensureAudioReady = () => {
    audio.unlock();
    if (!audioLoaded) {
      audioLoaded = true;
      void audio
        .load({
          bgm: 'assets/audio/wind_tunnel_bgm.mp3',
          laminar: 'assets/audio/laminar_chime.wav',
          click: 'assets/audio/ui_click.wav',
          stall: 'assets/audio/stall_whoosh.wav',
          gust: 'assets/audio/gust_warning.wav',
          clear: 'assets/audio/stage_clear.wav',
        })
        .then(() => {
          if (!audioStarted) {
            audioStarted = true;
            audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
          }
        });
    } else if (!audioStarted) {
      audioStarted = true;
      audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  };

  const scene = new TunnelScene();
  let hud!: HudController;

  const startStageFlow = (stageId: StageId) => {
    ensureAudioReady();
    const ch = CHALLENGES.find((c) => c.id === stageId) ?? CHALLENGES[0];
    const unseenConcepts = ch.introConceptIds.filter((id) => !saveData.seenConcepts.includes(id));

    scene.startStage(stageId, unseenConcepts.length > 0);
    hud.showPlaying(ch, scene.aoaDeg, scene.airspeedMs);

    if (unseenConcepts.length > 0) {
      hud.showConcepts(unseenConcepts);
      for (const cid of unseenConcepts) {
        if (!saveData.seenConcepts.includes(cid)) {
          saveData.seenConcepts.push(cid);
        }
      }
      void saveState(SAVE_KEY, saveData);
    }
  };

  hud = new HudController({
    onStartGame: (stageId) => {
      startStageFlow(stageId);
    },
    onResetShape: () => {
      scene.resetCurrentShape();
    },
    onToggleMute: () => {
      ensureAudioReady();
      return audio.toggleMute();
    },
    onAoAChange: (deg) => {
      ensureAudioReady();
      scene.setAoA(deg);
    },
    onSpeedChange: (speedMs) => {
      ensureAudioReady();
      scene.setAirspeed(speedMs);
    },
    onConceptClosed: () => {
      scene.setModalPaused(false);
    },
    onGlossaryToggle: (open) => {
      scene.setModalPaused(open);
    },
    onShowTitle: () => {
      scene.screenMode = 'title';
      scene.loadStageConfig('teardrop', true);
      hud.showTitle(saveData);
    },
    onNextStage: () => {
      if (scene.screenMode === 'gameover') {
        startStageFlow(scene.challenge.id);
        return;
      }
      const nextIdx = scene.challenge.index + 1;
      if (nextIdx < CHALLENGES.length) {
        startStageFlow(CHALLENGES[nextIdx].id);
      } else {
        scene.screenMode = 'title';
        scene.loadStageConfig('teardrop', true);
        hud.showTitle(saveData);
      }
    },
    onRetryStage: () => {
      startStageFlow(scene.challenge.id);
    },
    onTutorialSkip: () => {
      scene.skipTutorial();
    },
    onUiClick: () => {
      ensureAudioReady();
      audio.playSfx('click', { volume: 0.55 });
    },
  });

  hud.setMuteVisual(audio.isMuted());

  scene.setHooks(
    {
      onFirstGesture: ensureAudioReady,
      onLaminarChime: () => audio.playSfx('laminar', { volume: 0.72 }),
      onStallWhoosh: () => audio.playSfx('stall', { volume: 0.65 }),
      onGustWarning: () => audio.playSfx('gust', { volume: 0.55 }),
      onStageClear: () => audio.playSfx('clear', { volume: 0.78 }),
      onUiClick: () => audio.playSfx('click', { volume: 0.5 }),
    },
    {
      onSceneReady: () => {
        hud.setReady(saveData);
      },
      onTelemetry: (challenge, metrics, timeRemaining, aoaDeg, gustDeg, speedMs, holdProgress) => {
        hud.updateTelemetry(challenge, metrics, timeRemaining, aoaDeg, gustDeg, speedMs, holdProgress);
      },
      onTutorialStep: (stepIndex) => {
        hud.updateTutorial(stepIndex);
      },
      onStageEnd: (won, challenge, metrics, timeRemaining, scoreEarned) => {
        if (won) {
          if (!saveData.clearedStages.includes(challenge.id)) {
            saveData.clearedStages.push(challenge.id);
          }
          const prevBest = saveData.bestCdByStage[challenge.id];
          if (prevBest === undefined || metrics.cd < prevBest) {
            saveData.bestCdByStage[challenge.id] = Number(metrics.cd.toFixed(3));
          }
          saveData.totalScore = Math.max(saveData.totalScore, scene.score);
          void saveState(SAVE_KEY, saveData);
        }
        hud.showResult(won, challenge, metrics, timeRemaining, scoreEarned);
      },
    }
  );

  const phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#071024',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  registerAutoSave(
    () => ({
      [SAVE_KEY]: {
        ...saveData,
        totalScore: Math.max(saveData.totalScore, scene.score),
      },
    }),
    { intervalMs: 15000 }
  );

  // Register deterministic window.game handle for playtesting & debugging
  const handle: GameHandle = {
    get state() {
      return {
        screen: scene.screenMode,
        stageId: scene.challenge.id,
        score: scene.score,
        lives: scene.lives,
        timeRemaining: Number(scene.timeRemaining.toFixed(2)),
        aoaDeg: Number(scene.aoaDeg.toFixed(2)),
        gustDeg: Number(scene.gustDeg.toFixed(2)),
        holdProgress: Number(scene.holdProgress.toFixed(3)),
        metrics: { ...scene.metrics },
        player: {
          x: scene.controlPoints[0]?.x ?? 0,
          y: scene.controlPoints[0]?.y ?? 0,
          controlPointsCount: scene.controlPoints.length,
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
      scene.setSimPaused(true);
    },
    resume() {
      scene.setSimPaused(false);
    },
    startStage(stageId: StageId) {
      startStageFlow(stageId);
    },
    applyOptimalShape() {
      scene.applyOptimalShape();
    },
    setAoA(deg: number) {
      scene.setAoA(deg);
    },
    dismissModal() {
      hud.dismissAnyModal();
    },
  };

  window.game = handle;
}

void boot();
