import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio';
import { GLOSSARY_ENTRIES, STAGES, TUTORIAL_STEPS } from './content';
import { SchematicRenderer } from './renderer';
import { DEFAULT_SAVE, DesalinationSimulation } from './simulation';
import type { EventType, GameHandle } from './types';

const SAVE_KEY = 'osmotic_pressure_lab_save_v1';

class OsmoticLabApp {
  private sim: DesalinationSimulation;
  private renderer: SchematicRenderer;
  private audio: LabAudio;
  private rafId = 0;
  private lastTime = 0;
  private uiAccum = 0;
  private gamepadCooldown = 0;

  // DOM references
  private canvas: HTMLCanvasElement;
  private titleOverlay: HTMLElement;
  private stageButtonsWrap: HTMLElement;
  private startBtn: HTMLButtonElement;
  private hudBar: HTMLElement;
  private controlDeck: HTMLElement;
  private tutorialBar: HTMLElement;
  private eventBanner: HTMLElement;
  private popupModal: HTMLElement;
  private glossaryModal: HTMLElement;
  private completeModal: HTMLElement;

  // Controls
  private valveSlider: HTMLInputElement;
  private valveValueEl: HTMLElement;
  private pumpSlider: HTMLInputElement;
  private pumpValueEl: HTMLElement;
  private pumpThreshMarker: HTMLElement;
  private erxBtn: HTMLButtonElement;
  private backwashBtn: HTMLButtonElement;
  private backwashFillEl: HTMLElement;
  private muteBtn: HTMLButtonElement;
  private glossaryBtn: HTMLButtonElement;

  // HUD readouts
  private hudStageName: HTMLElement;
  private hudStatusPill: HTMLElement;
  private hudEnergyVal: HTMLElement;
  private hudSalinityVal: HTMLElement;
  private hudScoreVal: HTMLElement;
  private hudYieldVal: HTMLElement;

  constructor() {
    this.canvas = this.el('schematic-canvas') as HTMLCanvasElement;
    this.titleOverlay = this.el('title-overlay');
    this.stageButtonsWrap = this.el('title-stage-list');
    this.startBtn = this.el('start-btn') as HTMLButtonElement;
    this.hudBar = this.el('hud-bar');
    this.controlDeck = this.el('control-deck');
    this.tutorialBar = this.el('tutorial-bar');
    this.eventBanner = this.el('event-banner');
    this.popupModal = this.el('popup-modal');
    this.glossaryModal = this.el('glossary-modal');
    this.completeModal = this.el('complete-modal');

    this.valveSlider = this.el('valve-slider') as HTMLInputElement;
    this.valveValueEl = this.el('valve-value');
    this.pumpSlider = this.el('pump-slider') as HTMLInputElement;
    this.pumpValueEl = this.el('pump-value');
    this.pumpThreshMarker = this.el('pump-threshold-marker');
    this.erxBtn = this.el('erx-btn') as HTMLButtonElement;
    this.backwashBtn = this.el('backwash-btn') as HTMLButtonElement;
    this.backwashFillEl = this.el('backwash-fill');
    this.muteBtn = this.el('mute-btn') as HTMLButtonElement;
    this.glossaryBtn = this.el('glossary-btn') as HTMLButtonElement;

    this.hudStageName = this.el('hud-stage-name');
    this.hudStatusPill = this.el('hud-status-pill');
    this.hudEnergyVal = this.el('hud-energy-val');
    this.hudSalinityVal = this.el('hud-salinity-val');
    this.hudScoreVal = this.el('hud-score-val');
    this.hudYieldVal = this.el('hud-yield-val');

    this.sim = new DesalinationSimulation();
    this.renderer = new SchematicRenderer(this.canvas, this.sim);
    this.audio = new LabAudio();

    this.populateGlossary();
    this.bindEvents();
    this.registerWindowHandle();
  }

  private el(id: string): HTMLElement {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing DOM element #${id}`);
    return node;
  }

  public async init(): Promise<void> {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    this.audio.preload();

    const saved = await loadState(SAVE_KEY, DEFAULT_SAVE);
    this.sim.hydrateSave(saved);

    registerAutoSave(() => ({ [SAVE_KEY]: this.sim.buildSaveSnapshot() }), {
      intervalMs: 12000,
    });

    this.sim.startTitleDemo();
    this.renderStageSelector();
    this.renderer.resize();
    this.syncUI();

    window.addEventListener('resize', () => this.renderer.resize());
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private bindEvents(): void {
    this.sim.events.on('sfx', (key) => {
      this.audio.playSfx(key);
    });
    this.sim.events.on('stateChanged', () => this.syncUI());
    this.sim.events.on('saveNeeded', () => {
      void saveState(SAVE_KEY, this.sim.buildSaveSnapshot());
    });

    // Start button on Title Overlay
    this.startBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('ui');
      this.sim.startStage(0);
    });

    // Sliders & Controls
    this.valveSlider.addEventListener('input', () => {
      this.audio.unlockAndStartBgm();
      this.sim.setFeedValve(Number(this.valveSlider.value));
    });

    this.pumpSlider.addEventListener('input', () => {
      this.audio.unlockAndStartBgm();
      this.sim.setPumpPressure(Number(this.pumpSlider.value));
    });

    this.erxBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.sim.toggleErx();
    });

    this.backwashBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.sim.triggerBackwash();
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.muteBtn.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
      this.muteBtn.classList.toggle('is-muted', muted);
    });

    this.glossaryBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.sim.toggleGlossary();
    });

    // Tutorial buttons
    this.el('tut-next-btn').addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.sim.advanceTutorialStep();
    });
    this.el('tut-skip-btn').addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.sim.skipTutorial();
    });

    // Popup dismiss
    this.el('popup-ok-btn').addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.sim.dismissPopup();
    });

    // Glossary close
    this.el('glossary-close-btn').addEventListener('click', () => {
      this.sim.toggleGlossary(false);
    });

    // Stage Complete actions
    this.el('complete-next-btn').addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      const nextIdx = (this.sim.state.stageIndex + 1) % STAGES.length;
      this.sim.startStage(nextIdx);
    });
    this.el('complete-replay-btn').addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.sim.startStage(this.sim.state.stageIndex);
    });
    this.el('complete-menu-btn').addEventListener('click', () => {
      this.sim.startTitleDemo();
      this.renderStageSelector();
    });

    // Direct schematic canvas click/tap interaction
    this.canvas.addEventListener('pointerdown', (ev) => {
      if (this.sim.state.screen !== 'playing') return;
      this.audio.unlockAndStartBgm();
      const hit = this.renderer.hitTest(ev.clientX, ev.clientY);
      if (hit === 'erx') {
        this.sim.toggleErx();
      } else if (hit === 'membrane') {
        if (this.sim.state.membraneFouling >= 20 || this.sim.state.tutorialStepIndex === 4) {
          this.sim.triggerBackwash();
        } else {
          this.sim.setBanner('MEMBRANE IS CLEAN — ADJUST PUMP PRESSURE TO TUNE FLOW', 'neutral', 2.4);
          this.syncUI();
        }
      } else if (hit === 'valve') {
        this.valveSlider.focus();
      } else if (hit === 'pump') {
        this.pumpSlider.focus();
      }
    });

    // Keyboard controls
    window.addEventListener('keydown', (ev) => {
      const s = this.sim.state;
      if (s.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        this.audio.unlockAndStartBgm();
        this.sim.startStage(0);
        return;
      }
      if (s.screen !== 'playing') return;

      if (s.activePopup && (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Escape')) {
        ev.preventDefault();
        this.sim.dismissPopup();
        return;
      }
      if (s.glossaryOpen && ev.key === 'Escape') {
        this.sim.toggleGlossary(false);
        return;
      }

      if (ev.key === 'ArrowUp' || ev.key === 'w' || ev.key === 'W') {
        ev.preventDefault();
        this.sim.setPumpPressure(s.pumpPressure + 2);
      } else if (ev.key === 'ArrowDown' || ev.key === 's' || ev.key === 'S') {
        ev.preventDefault();
        this.sim.setPumpPressure(s.pumpPressure - 2);
      } else if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') {
        ev.preventDefault();
        this.sim.setFeedValve(s.feedValve + 5);
      } else if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') {
        ev.preventDefault();
        this.sim.setFeedValve(s.feedValve - 5);
      } else if (ev.key === 'e' || ev.key === 'E') {
        this.sim.toggleErx();
      } else if (ev.key === 'b' || ev.key === 'B' || ev.key === ' ') {
        ev.preventDefault();
        this.sim.triggerBackwash();
      } else if (ev.key === 'g' || ev.key === 'G') {
        this.sim.toggleGlossary();
      } else if (ev.key === 'm' || ev.key === 'M') {
        this.muteBtn.click();
      }
    });
  }

  private pollGamepad(dt: number): void {
    if (this.sim.state.screen !== 'playing' || !navigator.getGamepads) return;
    this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
    const pads = navigator.getGamepads();
    const pad = pads?.[0];
    if (!pad) return;

    const s = this.sim.state;
    const lx = pad.axes[0] ?? 0;
    const ly = pad.axes[1] ?? 0;
    if (Math.abs(ly) > 0.35 && this.gamepadCooldown <= 0) {
      this.sim.setPumpPressure(s.pumpPressure + (ly < 0 ? 2 : -2));
      this.gamepadCooldown = 0.08;
    }
    if (Math.abs(lx) > 0.35 && this.gamepadCooldown <= 0) {
      this.sim.setFeedValve(s.feedValve + (lx > 0 ? 4 : -4));
      this.gamepadCooldown = 0.08;
    }
    if (pad.buttons[0]?.pressed && this.gamepadCooldown <= 0) {
      this.sim.triggerBackwash();
      this.gamepadCooldown = 0.35;
    }
    if (pad.buttons[1]?.pressed && this.gamepadCooldown <= 0) {
      this.sim.toggleErx();
      this.gamepadCooldown = 0.35;
    }
  }

  private renderStageSelector(): void {
    this.stageButtonsWrap.innerHTML = '';
    const unlocked = this.sim.state.unlockedStage;
    for (const stage of STAGES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-card';
      const isLocked = stage.id > unlocked;
      const bestKwh = this.sim.state.bestEnergyByStage[stage.id];
      btn.innerHTML = `
        <span class="stage-code">${stage.code}${isLocked ? ' · LOCKED' : ''}</span>
        <span class="stage-title">${stage.name}</span>
        <span class="stage-meta">${stage.baseSalinity} g/L · ${stage.targetYield} m³${bestKwh ? ` · Best ${bestKwh.toFixed(2)} kWh/m³` : ''}</span>
      `;
      btn.disabled = isLocked;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSfx('ui');
        this.sim.startStage(stage.id);
      });
      this.stageButtonsWrap.appendChild(btn);
    }
  }

  private populateGlossary(): void {
    const list = this.el('glossary-list');
    list.innerHTML = '';
    for (const item of GLOSSARY_ENTRIES) {
      const card = document.createElement('div');
      card.className = 'glossary-item';
      card.innerHTML = `
        <div class="glossary-term">${item.term}</div>
        <p class="glossary-def">${item.plainDefinition}</p>
        <div class="glossary-note">Real World: ${item.realWorldNote}</div>
      `;
      list.appendChild(card);
    }
  }

  private syncUI(): void {
    const s = this.sim.state;
    const stage = this.sim.getStage();

    // Screen overlays visibility
    const wasHudHidden = this.hudBar.classList.contains('hidden');
    this.titleOverlay.classList.toggle('hidden', s.screen !== 'title');
    this.hudBar.classList.toggle('hidden', s.screen === 'title');
    this.controlDeck.classList.toggle('hidden', s.screen !== 'playing');
    this.completeModal.classList.toggle('hidden', s.screen !== 'stage_complete');
    if (wasHudHidden !== (s.screen === 'title')) {
      requestAnimationFrame(() => this.renderer.resize());
    }

    // HUD telemetry
    this.hudStageName.textContent = `${stage.code}: ${stage.name}`;
    this.hudSalinityVal.textContent = `${s.feedSalinity.toFixed(1)} g/L`;
    this.hudEnergyVal.textContent = s.energyPerM3 > 0 ? `${s.energyPerM3.toFixed(2)}` : '—';
    this.hudYieldVal.textContent = `${s.totalYield.toFixed(0)}/${s.targetYield} m³`;
    this.hudScoreVal.textContent = `${Math.round(s.score)}`;

    // Status pill
    let statusText = 'STANDBY';
    let statusClass = 'status-neutral';
    if (s.operatingMode === 'optimal') {
      statusText = 'OPTIMAL ZONE';
      statusClass = 'status-optimal';
    } else if (s.operatingMode === 'natural_osmosis') {
      statusText = 'NATURAL OSMOSIS';
      statusClass = 'status-warn';
    } else if (s.operatingMode === 'over_pressure') {
      statusText = 'OVER-PRESSURE';
      statusClass = 'status-warn';
    } else if (s.operatingMode === 'fouled') {
      statusText = 'MEMBRANE FOULED';
      statusClass = 'status-alert';
    } else if (s.operatingMode === 'backwash') {
      statusText = 'BACKWASHING';
      statusClass = 'status-cyan';
    } else if (s.operatingMode === 'sub_optimal') {
      statusText = 'LOW PRESSURE';
      statusClass = 'status-neutral';
    }
    this.hudStatusPill.textContent = statusText;
    this.hudStatusPill.className = `hud-status-pill ${statusClass}`;

    // Controls sync
    if (Number(this.valveSlider.value) !== s.feedValve) {
      this.valveSlider.value = String(s.feedValve);
    }
    this.valveValueEl.textContent = `${s.feedValve}%`;

    if (Number(this.pumpSlider.value) !== s.pumpPressure) {
      this.pumpSlider.value = String(s.pumpPressure);
    }
    this.pumpValueEl.textContent = `${s.pumpPressure} bar`;
    this.pumpValueEl.className = `ctrl-val ${s.operatingMode === 'optimal' ? 'val-optimal' : s.operatingMode === 'natural_osmosis' ? 'val-warn' : ''}`;

    // Position the osmotic threshold tick marker on the 0..80 bar pump slider
    const threshPct = Math.max(0, Math.min(100, (s.effectiveThreshold / 80) * 100));
    this.pumpThreshMarker.style.left = `${threshPct}%`;

    // ERX Button
    this.erxBtn.textContent = s.erxEnabled ? 'ERX LOOP: ON' : 'ERX LOOP: OFF';
    this.erxBtn.classList.toggle('is-active', s.erxEnabled);

    // Backwash button & fouling progress
    this.backwashBtn.disabled = s.backwashActive;
    this.backwashBtn.classList.toggle('needs-action', !s.backwashActive && s.membraneFouling >= 45);
    this.backwashBtn.querySelector('.bw-label')!.textContent = s.backwashActive
      ? `FLUSHING (${s.backwashTimer.toFixed(1)}s)`
      : `BACKWASH (${Math.round(s.membraneFouling)}%)`;
    this.backwashFillEl.style.width = `${Math.min(100, s.membraneFouling)}%`;

    // Tutorial bar & control highlights
    const tutStep = s.tutorialActive && s.screen === 'playing' ? TUTORIAL_STEPS[s.tutorialStepIndex] : null;
    const wasTutHidden = this.tutorialBar.classList.contains('hidden');
    this.tutorialBar.classList.toggle('hidden', !tutStep);
    if (wasTutHidden !== !tutStep) {
      requestAnimationFrame(() => this.renderer.resize());
    }
    this.el('ctrl-valve-group').classList.toggle('tut-pulse', tutStep?.highlightTarget === 'valve');
    this.el('ctrl-pump-group').classList.toggle('tut-pulse', tutStep?.highlightTarget === 'pump');
    this.el('ctrl-erx-group').classList.toggle('tut-pulse', tutStep?.highlightTarget === 'erx');
    this.el('ctrl-bw-group').classList.toggle('tut-pulse', tutStep?.highlightTarget === 'backwash');

    if (tutStep) {
      this.el('tut-step-badge').textContent = `GUIDED DRY-RUN ${tutStep.stepNumber}/${TUTORIAL_STEPS.length}`;
      this.el('tut-title').textContent = tutStep.title;
      this.el('tut-body').textContent = tutStep.body;
      this.el('tut-hint').textContent = tutStep.actionHint;
      this.el('tut-next-btn').classList.toggle('hidden', tutStep.id !== 'tut_osmosis');
    }

    // Maintenance Event or Status Banner
    if (s.screen === 'playing' && s.activeEvent) {
      this.eventBanner.classList.remove('hidden');
      this.eventBanner.className = 'event-banner tone-alert';
      this.eventBanner.textContent = `⚠ ${s.activeEvent.title} — ${s.activeEvent.shortHint} (${Math.ceil(s.activeEvent.timeRemaining)}s)`;
    } else if (s.screen === 'playing' && s.statusBanner) {
      this.eventBanner.classList.remove('hidden');
      this.eventBanner.className = `event-banner tone-${s.statusBannerTone}`;
      this.eventBanner.textContent = s.statusBanner;
    } else {
      this.eventBanner.classList.add('hidden');
    }

    // Contextual Explanation Popup
    this.popupModal.classList.toggle('hidden', !s.activePopup);
    if (s.activePopup) {
      this.el('popup-badge').textContent = s.activePopup.badge;
      this.el('popup-title').textContent = s.activePopup.title;
      this.el('popup-summary').textContent = s.activePopup.summary;
      this.el('popup-science').textContent = s.activePopup.scienceFact;
      this.el('popup-tip').textContent = s.activePopup.tip;
    }

    // Glossary Modal
    this.glossaryModal.classList.toggle('hidden', !s.glossaryOpen);

    // Stage Complete Modal
    if (s.screen === 'stage_complete') {
      const grade = this.sim.getGrade();
      this.el('complete-stage-title').textContent = `${stage.code}: ${stage.name} Complete!`;
      const gradeEl = this.el('complete-grade');
      gradeEl.textContent = grade.letter;
      gradeEl.style.color = grade.color;
      this.el('complete-grade-label').textContent = grade.label;
      this.el('complete-yield').textContent = `${s.totalYield.toFixed(0)} m³`;
      this.el('complete-energy').textContent = `${s.avgEnergyPerM3.toFixed(2)} kWh/m³`;
      this.el('complete-uptime').textContent = `${Math.round((s.optimalTimeSec / Math.max(1, s.shiftTimeSec)) * 100)}%`;
      this.el('complete-score').textContent = `${Math.round(s.score)}`;
      const nextBtn = this.el('complete-next-btn');
      nextBtn.textContent = s.stageIndex + 1 < STAGES.length ? 'NEXT SHIFT ▶' : 'REPLAY LAB';
    }
  }

  private loop(now: number): void {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.pollGamepad(dt);
    this.sim.step(dt);
    this.renderer.render(dt);

    // Dynamic pump hum
    const s = this.sim.state;
    this.audio.updatePumpHum(
      s.pumpPressure,
      s.feedValve,
      s.screen === 'playing' && !s.paused && !s.activePopup && !s.glossaryOpen,
    );

    // Refresh DOM numbers at ~10 Hz to stay crisp and lightweight
    this.uiAccum += dt;
    if (this.uiAccum >= 0.1) {
      this.uiAccum = 0;
      this.syncUI();
    }

    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state() {
        const s = self.sim.state;
        return {
          screen: s.screen,
          score: Math.round(s.score),
          lives: 3,
          stage: s.stageIndex,
          player: {
            feedValve: s.feedValve,
            pumpPressure: s.pumpPressure,
            erxEnabled: s.erxEnabled,
            backwashActive: s.backwashActive,
          },
          metrics: {
            feedSalinity: s.feedSalinity,
            osmoticThreshold: s.osmoticThreshold,
            effectiveThreshold: s.effectiveThreshold,
            membraneFouling: Math.round(s.membraneFouling * 10) / 10,
            pureWaterFlow: s.pureWaterFlow,
            totalYield: Math.round(s.totalYield * 10) / 10,
            targetYield: s.targetYield,
            energyPerM3: s.energyPerM3,
            operatingMode: s.operatingMode,
          },
          tutorialActive: s.tutorialActive,
          tutorialStep: s.tutorialStepIndex,
          activeEvent: s.activeEvent?.type ?? null,
          activePopup: s.activePopup?.id ?? null,
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds / (1 / 60)));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.sim.step(stepDt);
        }
        self.renderer.render(0.016);
        self.syncUI();
      },
      pause() {
        self.sim.state.paused = true;
      },
      resume() {
        self.sim.state.paused = false;
      },
      setControls(partial) {
        if (typeof partial.feedValve === 'number') self.sim.setFeedValve(partial.feedValve);
        if (typeof partial.pumpPressure === 'number') self.sim.setPumpPressure(partial.pumpPressure);
        if (typeof partial.erxEnabled === 'boolean') self.sim.toggleErx(partial.erxEnabled);
      },
      triggerBackwash() {
        self.sim.triggerBackwash();
      },
      dismissPopup() {
        self.sim.dismissPopup();
      },
      skipTutorial() {
        self.sim.skipTutorial();
      },
      triggerEvent(type: EventType) {
        self.sim.triggerMaintenanceEvent(type);
      },
      startStage(index: number) {
        self.sim.startStage(index);
      },
    };
    window.game = handle;
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    this.audio.dispose();
  }
}

const app = new OsmoticLabApp();
void app.init();
