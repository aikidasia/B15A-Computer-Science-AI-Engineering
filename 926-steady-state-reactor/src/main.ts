import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { ReactorAudio } from './audio';
import { PIDRenderer } from './renderer';
import { ReactorSimulation } from './simulation';
import type { ConceptId, ControlSettings, SaveData } from './types';
import { ReactorUI } from './ui';

const SAVE_KEY = 'steady_state_reactor_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestYieldKg: 0,
  seenConcepts: [],
  completedTutorial: false
};

async function boot(): Promise<void> {
  // Wait briefly for offline OFL fonts before first canvas text draw
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 600))
    ]);
  } catch {
    // Fallback font works cleanly
  }

  const canvas = document.getElementById('pid-canvas') as HTMLCanvasElement;
  const renderer = new PIDRenderer(canvas);
  renderer.resize();

  const audio = new ReactorAudio();
  void audio.init();

  let saved = DEFAULT_SAVE;
  try {
    const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    saved = {
      ...DEFAULT_SAVE,
      ...raw,
      highScore: Number.isFinite(raw?.highScore) ? Number(raw.highScore) : 0,
      bestYieldKg: Number.isFinite(raw?.bestYieldKg) ? Number(raw.bestYieldKg) : 0,
      seenConcepts: Array.isArray(raw?.seenConcepts) ? (raw.seenConcepts as ConceptId[]) : [],
      completedTutorial: Boolean(raw?.completedTutorial)
    };
  } catch {
    saved = { ...DEFAULT_SAVE };
  }

  let conceptOpen = false;
  let guideOpen = false;

  const sim = new ReactorSimulation(
    {
      onConceptTrigger: (id) => {
        conceptOpen = true;
        sim.state.paused = true;
        ui.showConcept(id);
        audio.play('ui');
      },
      onClogStart: () => {
        audio.play('clog');
        navigator.vibrate?.([40, 30, 40]);
      },
      onClogCleared: () => {
        audio.play('chime');
        navigator.vibrate?.(20);
      },
      onPurityTargetHit: () => {
        audio.play('chime', { volume: 0.5 });
      },
      onSurgeTriggered: () => {
        audio.play('surge');
        navigator.vibrate?.([20, 20, 35]);
      },
      onAlarmTick: () => {
        audio.play('alarm', { volume: 0.42, minGapMs: 750 });
      },
      onGameOver: (st) => {
        audio.play('gameover');
        persistSave(st.highScore, st.yieldKg, sim.getSeenConcepts(), !st.tutorialActive);
      },
      onTutorialAdvance: (_step, completedAll) => {
        audio.play(completedAll ? 'surge' : 'chime');
        if (completedAll) {
          persistSave(sim.state.highScore, sim.state.yieldKg, sim.getSeenConcepts(), true);
        }
      }
    },
    saved.highScore
  );

  // Let players see concept popups naturally on their first live run
  sim.setSeenConcepts(saved.seenConcepts);

  function persistSave(highScore: number, yieldKg: number, seenConcepts: ConceptId[], completedTutorial: boolean): void {
    saved = {
      schemaVersion: 1,
      highScore: Math.max(saved.highScore, Math.round(highScore)),
      bestYieldKg: Math.max(saved.bestYieldKg, Math.round(yieldKg)),
      seenConcepts,
      completedTutorial: saved.completedTutorial || completedTutorial
    };
    void saveState(SAVE_KEY, saved);
  }

  registerAutoSave(
    () => ({
      [SAVE_KEY]: {
        ...saved,
        highScore: Math.max(saved.highScore, Math.round(sim.state.highScore)),
        bestYieldKg: Math.max(saved.bestYieldKg, Math.round(sim.state.yieldKg)),
        seenConcepts: sim.getSeenConcepts()
      }
    }),
    { intervalMs: 12000 }
  );

  const ui = new ReactorUI({
    onStartShift: (withTutorial) => {
      audio.unlockAndStartBgm();
      audio.play('ui');
      conceptOpen = false;
      guideOpen = false;
      ui.hideConcept();
      ui.setGuideVisible(false);
      sim.reset(withTutorial, saved.highScore);
      ui.syncSlidersFromState(sim.state.controls);
      ui.render(sim.state);
    },
    onControlChange: (partial) => {
      audio.unlockAndStartBgm();
      Object.assign(sim.state.controls, partial);
      audio.play('valve', { volume: 0.35, jitter: 0.08, minGapMs: 85 });
    },
    onToggleVent: () => {
      audio.unlockAndStartBgm();
      sim.state.controls.ventOpen = !sim.state.controls.ventOpen;
      audio.play('lever');
      if (sim.state.controls.ventOpen) {
        audio.play('steam', { volume: 0.6 });
      }
      navigator.vibrate?.(18);
    },
    onFlushPump: () => {
      audio.unlockAndStartBgm();
      if (sim.state.clogActive) {
        audio.play('lever');
        sim.pulseFlushPump(0.45);
        navigator.vibrate?.(15);
      } else {
        audio.play('ui', { volume: 0.35 });
      }
    },
    onToggleMute: () => {
      const muted = audio.toggleMute();
      ui.updateMuteLabel(muted);
    },
    onTogglePause: () => {
      if (sim.state.screen !== 'playing' || conceptOpen || guideOpen) return;
      sim.state.paused = !sim.state.paused;
      audio.play('ui');
    },
    onTutorialSkip: () => {
      audio.play('ui');
      sim.skipTutorial();
    },
    onTutorialNext: () => {
      audio.play('ui');
      sim.advanceTutorialManual();
    },
    onConceptDismiss: () => {
      audio.play('ui');
      conceptOpen = false;
      ui.hideConcept();
      if (!guideOpen) sim.state.paused = false;
    },
    onOpenGuide: () => {
      audio.unlockAndStartBgm();
      audio.play('ui');
      guideOpen = true;
      if (sim.state.screen === 'playing') sim.state.paused = true;
      ui.setGuideVisible(true);
    },
    onCloseGuide: () => {
      audio.play('ui');
      guideOpen = false;
      ui.setGuideVisible(false);
      if (sim.state.screen === 'playing' && !conceptOpen) {
        sim.state.paused = false;
      }
    }
  });

  ui.updateMuteLabel(audio.isMuted());
  ui.syncSlidersFromState(sim.state.controls);

  // Interactive P&ID Canvas clicking/tapping (Pump & PRV valve)
  canvas.addEventListener('pointerdown', (e) => {
    if (sim.state.screen !== 'playing') return;
    audio.unlockAndStartBgm();
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const pump = renderer.hitboxes.pump;
    if (Math.hypot(px - pump.x, py - pump.y) <= Math.max(36, pump.r + 12)) {
      if (sim.state.clogActive) {
        audio.play('lever');
        sim.pulseFlushPump(0.45);
        navigator.vibrate?.(18);
      }
      return;
    }

    const vent = renderer.hitboxes.vent;
    if (Math.hypot(px - vent.x, py - vent.y) <= Math.max(34, vent.r + 10)) {
      sim.state.controls.ventOpen = !sim.state.controls.ventOpen;
      audio.play('lever');
      if (sim.state.controls.ventOpen) audio.play('steam', { volume: 0.6 });
      navigator.vibrate?.(15);
    }
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (sim.state.screen === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        audio.unlockAndStartBgm();
        audio.play('ui');
        sim.reset(true, saved.highScore);
        ui.syncSlidersFromState(sim.state.controls);
        ui.render(sim.state);
      }
      return;
    }
    if (sim.state.screen !== 'playing') return;
    if (e.code === 'KeyV') {
      sim.state.controls.ventOpen = !sim.state.controls.ventOpen;
      audio.play('lever');
      if (sim.state.controls.ventOpen) audio.play('steam', { volume: 0.6 });
    } else if (e.code === 'KeyF') {
      if (sim.state.clogActive) {
        audio.play('lever');
        sim.pulseFlushPump(0.45);
      }
    } else if (e.code === 'KeyM') {
      const muted = audio.toggleMute();
      ui.updateMuteLabel(muted);
    } else if (e.code === 'Space' && !conceptOpen && !guideOpen) {
      e.preventDefault();
      sim.state.paused = !sim.state.paused;
    }
  });

  // Resize handling
  window.addEventListener('resize', () => renderer.resize());

  // Hardware gamepad polling (optional extra support)
  let prevGpA = false;
  let prevGpB = false;
  function pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const gp = pads[0];
    if (!gp || sim.state.screen !== 'playing') return;
    const btnA = Boolean(gp.buttons[0]?.pressed);
    const btnB = Boolean(gp.buttons[1]?.pressed);
    if (btnA && !prevGpA) {
      sim.state.controls.ventOpen = !sim.state.controls.ventOpen;
      audio.play('lever');
    }
    if (btnB && !prevGpB && sim.state.clogActive) {
      sim.pulseFlushPump(0.45);
      audio.play('lever');
    }
    prevGpA = btnA;
    prevGpB = btnB;
  }

  // Deterministic window.game handle for pf-inspect & pf-playtest
  const gameHandle = {
    get state() {
      const s = sim.state;
      return {
        screen: s.screen,
        score: Math.round(s.score),
        lives: Math.ceil(s.integrity / 34),
        player: {
          purity: Number(s.purity.toFixed(2)),
          coreTemp: Number(s.coreTemp.toFixed(1)),
          pressure: Number(s.pressure.toFixed(2)),
          volume: Math.round(s.volume),
          clogActive: s.clogActive,
          surgeTimer: Number(s.surgeTimer.toFixed(1)),
          tutorialActive: s.tutorialActive,
          tutorialStep: s.tutorialStep
        }
      };
    },
    sim(seconds: number) {
      const stepDt = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / stepDt));
      for (let i = 0; i < steps; i++) {
        sim.step(stepDt);
        renderer.update(stepDt, sim.state);
      }
      renderer.render(sim.state);
      ui.render(sim.state);
    },
    pause() {
      sim.state.paused = true;
    },
    resume() {
      sim.state.paused = false;
    },
    startShift(withTutorial = true) {
      conceptOpen = false;
      guideOpen = false;
      ui.hideConcept();
      ui.setGuideVisible(false);
      sim.reset(withTutorial, saved.highScore);
      ui.syncSlidersFromState(sim.state.controls);
      ui.render(sim.state);
    },
    triggerClog() {
      sim.triggerClogNow();
      ui.render(sim.state);
    },
    setControls(partial: Partial<ControlSettings>) {
      Object.assign(sim.state.controls, partial);
      ui.syncSlidersFromState(sim.state.controls);
    }
  };
  window.game = gameHandle;

  // Main 60 FPS loop
  let lastTime = performance.now();
  function frame(now: number): void {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    pollGamepad();
    sim.step(dt);
    renderer.update(dt, sim.state);
    renderer.render(sim.state);
    ui.render(sim.state);

    requestAnimationFrame(frame);
  }

  renderer.render(sim.state);
  ui.render(sim.state);
  requestAnimationFrame(frame);
}

void boot();
