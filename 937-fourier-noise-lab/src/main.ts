import {
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import { evaluateSignalMetrics, SignalEngine } from './audio/SignalEngine';
import { INTRO_TUTORIAL_STEPS } from './data/concepts';
import { createDefaultFilters, MISSIONS } from './data/missions';
import { OscilloscopeRenderer } from './render/OscilloscopeRenderer';
import type {
  FilterState,
  GameHandle,
  MissionConfig,
  SaveData,
  ScreenMode,
  SignalMetrics,
  ViewMode,
} from './types';
import { ModalManager } from './ui/Modals';
import { RotaryKnob } from './ui/RotaryKnob';

const SAVE_KEY = 'fourier_noise_lab_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  currentMissionIndex: 0,
  completedTutorial: false,
  seenConcepts: [],
  missions: {},
  totalScore: 0,
};

function sanitizeSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SAVE);
  const obj = raw as Partial<SaveData>;
  const idx =
    typeof obj.currentMissionIndex === 'number' &&
    Number.isFinite(obj.currentMissionIndex)
      ? Math.max(0, Math.min(MISSIONS.length - 1, Math.floor(obj.currentMissionIndex)))
      : 0;
  return {
    schemaVersion: 1,
    currentMissionIndex: idx,
    completedTutorial: Boolean(obj.completedTutorial),
    seenConcepts: Array.isArray(obj.seenConcepts) ? obj.seenConcepts.filter((s) => typeof s === 'string') : [],
    missions: obj.missions && typeof obj.missions === 'object' ? { ...obj.missions } : {},
    totalScore:
      typeof obj.totalScore === 'number' && Number.isFinite(obj.totalScore)
        ? Math.max(0, Math.floor(obj.totalScore))
        : 0,
  };
}

class FourierNoiseLabApp {
  private screen: ScreenMode = 'title';
  private saveData: SaveData = structuredClone(DEFAULT_SAVE);
  private missionIndex = 0;
  private viewMode: ViewMode = 'dual';
  private filters: FilterState = createDefaultFilters();
  private metrics: SignalMetrics;

  private engine: SignalEngine;
  private renderer: OscilloscopeRenderer;
  private modals: ModalManager;

  private paused = false;
  private rafId = 0;
  private lastFrameMs = 0;
  private missionAwardedThisRun = false;
  private tutorialActive = false;
  private tutorialStepIndex = 0;
  private overCutConceptTriggered = false;

  // UI elements
  private titleOverlay!: HTMLElement;
  private labShell!: HTMLElement;
  private missionStrip!: HTMLElement;
  private briefingTitle!: HTMLElement;
  private briefingText!: HTMLElement;
  private briefingContext!: HTMLElement;
  private tutorialBar!: HTMLElement;
  private warningBanner!: HTMLElement;
  private clarityValueEl!: HTMLElement;
  private clarityBarEl!: HTMLElement;
  private integrityValueEl!: HTMLElement;
  private integrityBarEl!: HTMLElement;
  private noiseCutValueEl!: HTMLElement;
  private lockProgressEl!: HTMLElement;
  private lockLabelEl!: HTMLElement;
  private monitorBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private viewButtons: Record<ViewMode, HTMLButtonElement> = {} as Record<ViewMode, HTMLButtonElement>;

  // Filter modules & knobs
  private moduleEls: Record<'notch' | 'lowPass' | 'highPass' | 'anc', HTMLElement> = {} as Record<
    'notch' | 'lowPass' | 'highPass' | 'anc',
    HTMLElement
  >;
  private toggleBtns: Record<'notch' | 'lowPass' | 'highPass' | 'anc', HTMLButtonElement> = {} as Record<
    'notch' | 'lowPass' | 'highPass' | 'anc',
    HTMLButtonElement
  >;
  private knobs!: {
    notchFreq: RotaryKnob;
    notchQ: RotaryKnob;
    lowPassFreq: RotaryKnob;
    highPassFreq: RotaryKnob;
    ancPhase: RotaryKnob;
    ancGain: RotaryKnob;
  };

  constructor() {
    this.engine = new SignalEngine();
    this.metrics = evaluateSignalMetrics(this.getMission(), this.filters, 0, 0);

    const canvas = document.getElementById('oscilloscope-canvas') as HTMLCanvasElement;
    this.renderer = new OscilloscopeRenderer(canvas, (hz) => {
      // Clicking a frequency spike on the FFT gently shows feedback and if Notch is enabled on M1/M4/M5, hints frequency
      if (this.screen === 'playing' && this.filters.notchEnabled && hz >= 20 && hz <= 500) {
        this.engine.playKnobTick(0.6);
      }
    });

    const appRoot = document.getElementById('app-root')!;
    this.modals = new ModalManager(appRoot, () => {
      const open = this.modals.isConceptOpen() || this.modals.isCertificateOpen();
      this.labShell?.classList.toggle('is-modal-open', open);
      this.syncWindowGameState();
    });

    this.buildDomRefs();
    this.buildControls();
    this.bindGlobalEvents();
    this.exposeWindowHandle();

    void this.initAsync();
  }

  private getMission(): MissionConfig {
    return MISSIONS[this.missionIndex] ?? MISSIONS[0];
  }

  private async initAsync(): Promise<void> {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const loaded = await loadState<SaveData>(SAVE_KEY, DEFAULT_SAVE);
    this.saveData = sanitizeSave(loaded);
    this.missionIndex = this.saveData.currentMissionIndex;

    registerAutoSave(() => ({ [SAVE_KEY]: this.saveData }), { intervalMs: 12000 });

    this.renderMissionStrip();
    this.applyMissionToUi(false);
    this.renderer.resize();
    this.syncWindowGameState();

    this.lastFrameMs = performance.now();
    this.loop(this.lastFrameMs);
  }

  private buildDomRefs(): void {
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.labShell = document.getElementById('lab-shell')!;
    this.missionStrip = document.getElementById('mission-strip')!;
    this.briefingTitle = document.getElementById('briefing-title')!;
    this.briefingText = document.getElementById('briefing-text')!;
    this.briefingContext = document.getElementById('briefing-context')!;
    this.tutorialBar = document.getElementById('tutorial-bar')!;
    this.warningBanner = document.getElementById('overcut-warning')!;
    this.clarityValueEl = document.getElementById('metric-clarity-val')!;
    this.clarityBarEl = document.getElementById('metric-clarity-bar')!;
    this.integrityValueEl = document.getElementById('metric-integrity-val')!;
    this.integrityBarEl = document.getElementById('metric-integrity-bar')!;
    this.noiseCutValueEl = document.getElementById('metric-noisecut-val')!;
    this.lockProgressEl = document.getElementById('lock-progress-fill')!;
    this.lockLabelEl = document.getElementById('lock-status-label')!;
    this.monitorBtn = document.getElementById('btn-monitor') as HTMLButtonElement;
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;

    this.viewButtons = {
      dual: document.getElementById('view-dual') as HTMLButtonElement,
      time: document.getElementById('view-time') as HTMLButtonElement,
      freq: document.getElementById('view-freq') as HTMLButtonElement,
    };

    this.moduleEls = {
      notch: document.getElementById('module-notch')!,
      lowPass: document.getElementById('module-lowpass')!,
      highPass: document.getElementById('module-highpass')!,
      anc: document.getElementById('module-anc')!,
    };

    this.toggleBtns = {
      notch: document.getElementById('toggle-notch') as HTMLButtonElement,
      lowPass: document.getElementById('toggle-lowpass') as HTMLButtonElement,
      highPass: document.getElementById('toggle-highpass') as HTMLButtonElement,
      anc: document.getElementById('toggle-anc') as HTMLButtonElement,
    };
  }

  private buildControls(): void {
    const tick = (n: number) => {
      this.engine.unlockAndStart();
      this.engine.playKnobTick(n);
    };

    this.knobs = {
      notchFreq: new RotaryKnob({
        id: 'knob-notch-freq',
        label: 'Notch Freq',
        min: 20,
        max: 500,
        value: this.filters.notchFreq,
        step: 1,
        logarithmic: true,
        accentColor: '#facc15',
        formatValue: (v) => `${Math.round(v)} Hz`,
        onChange: (v) => {
          this.filters.notchFreq = Math.round(v);
          this.checkTutorialProgress();
        },
        onTick: tick,
      }),
      notchQ: new RotaryKnob({
        id: 'knob-notch-q',
        label: 'Q (Width)',
        min: 0.8,
        max: 18,
        value: this.filters.notchQ,
        step: 0.2,
        accentColor: '#facc15',
        formatValue: (v) => `Q ${v.toFixed(1)}`,
        onChange: (v) => {
          this.filters.notchQ = Number(v.toFixed(1));
        },
        onTick: tick,
      }),
      lowPassFreq: new RotaryKnob({
        id: 'knob-lowpass-freq',
        label: 'LP Cutoff',
        min: 350,
        max: 10000,
        value: this.filters.lowPassFreq,
        step: 25,
        logarithmic: true,
        accentColor: '#a855f7',
        formatValue: (v) => (v >= 1000 ? `${(v / 1000).toFixed(2)}k` : `${Math.round(v)} Hz`),
        onChange: (v) => {
          this.filters.lowPassFreq = Math.round(v);
        },
        onTick: tick,
      }),
      highPassFreq: new RotaryKnob({
        id: 'knob-highpass-freq',
        label: 'HP Cutoff',
        min: 20,
        max: 1400,
        value: this.filters.highPassFreq,
        step: 5,
        logarithmic: true,
        accentColor: '#38bdf8',
        formatValue: (v) => `${Math.round(v)} Hz`,
        onChange: (v) => {
          this.filters.highPassFreq = Math.round(v);
        },
        onTick: tick,
      }),
      ancPhase: new RotaryKnob({
        id: 'knob-anc-phase',
        label: 'Phase',
        min: 0,
        max: 360,
        value: this.filters.ancPhaseDeg,
        step: 2,
        accentColor: '#22d3ee',
        formatValue: (v) => `${Math.round(v)}°`,
        onChange: (v) => {
          this.filters.ancPhaseDeg = Math.round(v);
        },
        onTick: tick,
      }),
      ancGain: new RotaryKnob({
        id: 'knob-anc-gain',
        label: 'ANC Gain',
        min: 0,
        max: 1.5,
        value: this.filters.ancGain,
        step: 0.05,
        accentColor: '#22d3ee',
        formatValue: (v) => `${v.toFixed(2)}×`,
        onChange: (v) => {
          this.filters.ancGain = Number(v.toFixed(2));
        },
        onTick: tick,
      }),
    };

    document.getElementById('knobs-notch')!.append(this.knobs.notchFreq.el, this.knobs.notchQ.el);
    document.getElementById('knobs-lowpass')!.append(this.knobs.lowPassFreq.el);
    document.getElementById('knobs-highpass')!.append(this.knobs.highPassFreq.el);
    document.getElementById('knobs-anc')!.append(this.knobs.ancPhase.el, this.knobs.ancGain.el);

    // Filter power switches
    const bindSwitch = (
      key: 'notch' | 'lowPass' | 'highPass' | 'anc',
      prop: 'notchEnabled' | 'lowPassEnabled' | 'highPassEnabled' | 'ancEnabled'
    ) => {
      this.toggleBtns[key].addEventListener('click', () => {
        this.engine.unlockAndStart();
        this.filters[prop] = !this.filters[prop];
        this.engine.playSwitchClick(this.filters[prop]);
        this.syncFilterUi();
        this.checkTutorialProgress();
      });
    };
    bindSwitch('notch', 'notchEnabled');
    bindSwitch('lowPass', 'lowPassEnabled');
    bindSwitch('highPass', 'highPassEnabled');
    bindSwitch('anc', 'ancEnabled');

    // Quick-invert 180° helper button inside ANC module
    document.getElementById('btn-anc-invert')?.addEventListener('click', () => {
      this.engine.unlockAndStart();
      this.filters.ancEnabled = true;
      this.filters.ancPhaseDeg = 180;
      this.engine.playSwitchClick(true);
      this.syncFilterUi();
    });

    // View mode buttons
    (['dual', 'time', 'freq'] as ViewMode[]).forEach((mode) => {
      this.viewButtons[mode].addEventListener('click', () => {
        this.engine.unlockAndStart();
        this.setViewMode(mode);
        this.engine.playSwitchClick(true);
      });
    });

    // Top bar utility buttons
    this.monitorBtn.addEventListener('click', () => {
      this.engine.unlockAndStart();
      this.filters.signalMonitorOn = !this.filters.signalMonitorOn;
      this.engine.playSwitchClick(this.filters.signalMonitorOn);
      this.syncTopBarUi();
    });

    this.muteBtn.addEventListener('click', () => {
      this.engine.unlockAndStart();
      this.engine.toggleMute();
      this.syncTopBarUi();
    });

    document.getElementById('btn-glossary')?.addEventListener('click', () => {
      this.engine.unlockAndStart();
      this.engine.playPopupChime();
      this.modals.showGlossary();
    });

    document.getElementById('btn-hint')?.addEventListener('click', () => {
      this.engine.unlockAndStart();
      this.engine.playPopupChime();
      this.showHintToast(this.getMission().hint);
    });

    document.getElementById('btn-reset-knobs')?.addEventListener('click', () => {
      this.engine.unlockAndStart();
      this.filters = createDefaultFilters();
      this.engine.playSwitchClick(false);
      this.syncFilterUi();
    });

    // Start CTA on Title screen
    const startBtn = document.getElementById('btn-start-lab')!;
    startBtn.addEventListener('click', () => {
      this.startLab();
    });

    // Allow tapping anywhere on title card backdrop to start cleanly
    this.titleOverlay.addEventListener('click', (e) => {
      if (e.target === this.titleOverlay) {
        this.startLab();
      }
    });
  }

  private bindGlobalEvents(): void {
    window.addEventListener('resize', () => {
      this.renderer.resize();
    });

    // Keyboard shortcuts (1/2/3 for views, Arrow/AD for Notch Freq, Space for Notch toggle, M for mute)
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startLab();
        return;
      }
      if (this.screen !== 'playing') return;
      if (e.key === 'Escape' && (this.modals.isConceptOpen() || this.modals.isCertificateOpen())) {
        this.modals.closeAll();
      } else if (e.key === '1') {
        this.setViewMode('dual');
      } else if (e.key === '2') {
        this.setViewMode('time');
      } else if (e.key === '3') {
        this.setViewMode('freq');
      } else if (e.key === ' ') {
        e.preventDefault();
        this.engine.unlockAndStart();
        this.filters.notchEnabled = !this.filters.notchEnabled;
        this.engine.playSwitchClick(this.filters.notchEnabled);
        this.syncFilterUi();
        this.checkTutorialProgress();
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        this.engine.unlockAndStart();
        this.filters.notchEnabled = true;
        this.filters.notchFreq = Math.max(20, this.filters.notchFreq - 5);
        this.engine.playKnobTick(0.4);
        this.syncFilterUi();
        this.checkTutorialProgress();
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        this.engine.unlockAndStart();
        this.filters.notchEnabled = true;
        this.filters.notchFreq = Math.min(500, this.filters.notchFreq + 5);
        this.engine.playKnobTick(0.6);
        this.syncFilterUi();
        this.checkTutorialProgress();
      } else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        this.engine.unlockAndStart();
        this.filters.notchQ = Math.min(18, Number((this.filters.notchQ + 0.5).toFixed(1)));
        this.syncFilterUi();
      } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        this.engine.unlockAndStart();
        this.filters.notchQ = Math.max(0.8, Number((this.filters.notchQ - 0.5).toFixed(1)));
        this.syncFilterUi();
      } else if (e.key.toLowerCase() === 'm') {
        this.engine.toggleMute();
        this.syncTopBarUi();
      }
    });
  }

  public startLab(): void {
    if (this.screen === 'playing') return;
    this.engine.unlockAndStart();
    this.engine.playSwitchClick(true);
    this.screen = 'playing';
    this.titleOverlay.classList.add('hidden');
    this.labShell.classList.remove('is-behind-title');
    this.renderer.resize();

    // Launch interactive introductory tutorial on first launch of Mission 1
    if (!this.saveData.completedTutorial && this.missionIndex === 0) {
      this.tutorialActive = true;
      this.tutorialStepIndex = 0;
      this.renderTutorialBanner();
    } else {
      this.triggerMissionIntroConcepts();
    }

    this.syncTopBarUi();
    this.syncWindowGameState();
  }

  public setViewMode(mode: ViewMode): void {
    this.viewMode = mode;
    (['dual', 'time', 'freq'] as ViewMode[]).forEach((m) => {
      this.viewButtons[m].classList.toggle('is-active', m === mode);
    });
    this.checkTutorialProgress();
    this.syncWindowGameState();
  }

  public selectMission(index: number): void {
    const clamped = Math.max(0, Math.min(MISSIONS.length - 1, index));
    this.missionIndex = clamped;
    this.saveData.currentMissionIndex = clamped;
    this.filters = createDefaultFilters();
    this.missionAwardedThisRun = false;
    this.overCutConceptTriggered = false;
    this.metrics = evaluateSignalMetrics(this.getMission(), this.filters, 0, 0);

    if (clamped !== 0) {
      this.tutorialActive = false;
      this.tutorialBar.classList.add('hidden');
    }

    this.renderMissionStrip();
    this.applyMissionToUi(true);
    void saveState(SAVE_KEY, this.saveData);
    this.syncWindowGameState();
  }

  private renderMissionStrip(): void {
    this.missionStrip.innerHTML = '';
    MISSIONS.forEach((m, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const done = Boolean(this.saveData.missions[m.id]?.completed);
      btn.className = `mission-pill${idx === this.missionIndex ? ' is-current' : ''}${done ? ' is-done' : ''}`;
      btn.innerHTML = `<span class="pill-num">${done ? '★' : m.number}</span><span class="pill-label">${m.shortTitle}</span>`;
      btn.addEventListener('click', () => {
        this.engine.unlockAndStart();
        this.engine.playSwitchClick(true);
        this.selectMission(idx);
      });
      this.missionStrip.appendChild(btn);
    });
  }

  private applyMissionToUi(triggerPopups: boolean): void {
    const mission = this.getMission();
    this.briefingTitle.textContent = `Mission ${mission.number}: ${mission.title}`;
    this.briefingContext.textContent = mission.realWorldContext;
    this.briefingText.textContent = mission.objectiveSummary;

    // Show/hide or lock tools based on mission availability
    this.moduleEls.notch.classList.toggle('is-locked', !mission.availableTools.notch);
    this.moduleEls.lowPass.classList.toggle('is-locked', !mission.availableTools.lowPass);
    this.moduleEls.highPass.classList.toggle('is-locked', !mission.availableTools.highPass);
    this.moduleEls.anc.classList.toggle('is-locked', !mission.availableTools.anc);

    this.syncFilterUi();
    this.syncTopBarUi();

    if (triggerPopups && this.screen === 'playing') {
      this.triggerMissionIntroConcepts();
    }
  }

  private triggerMissionIntroConcepts(): void {
    const mission = this.getMission();
    const unseen = mission.introConceptIds.filter(
      (id) => !this.saveData.seenConcepts.includes(id)
    );
    if (unseen.length > 0) {
      unseen.forEach((id) => this.saveData.seenConcepts.push(id));
      void saveState(SAVE_KEY, this.saveData);
      this.engine.playPopupChime();
      this.modals.queueConcepts(unseen);
    }
  }

  private syncFilterUi(): void {
    this.knobs.notchFreq.setValue(this.filters.notchFreq);
    this.knobs.notchQ.setValue(this.filters.notchQ);
    this.knobs.lowPassFreq.setValue(this.filters.lowPassFreq);
    this.knobs.highPassFreq.setValue(this.filters.highPassFreq);
    this.knobs.ancPhase.setValue(this.filters.ancPhaseDeg);
    this.knobs.ancGain.setValue(this.filters.ancGain);

    const setToggle = (
      key: 'notch' | 'lowPass' | 'highPass' | 'anc',
      enabled: boolean
    ) => {
      const btn = this.toggleBtns[key];
      btn.classList.toggle('is-on', enabled);
      btn.textContent = enabled ? 'ACTIVE' : 'BYPASS';
      btn.setAttribute('aria-pressed', String(enabled));
      this.moduleEls[key].classList.toggle('is-active', enabled);
    };

    setToggle('notch', this.filters.notchEnabled);
    setToggle('lowPass', this.filters.lowPassEnabled);
    setToggle('highPass', this.filters.highPassEnabled);
    setToggle('anc', this.filters.ancEnabled);
  }

  private syncTopBarUi(): void {
    this.monitorBtn.classList.toggle('is-on', this.filters.signalMonitorOn);
    this.monitorBtn.textContent = this.filters.signalMonitorOn ? 'Audio: ON' : 'Audio: OFF';

    const muted = this.engine.isMuted();
    this.muteBtn.classList.toggle('is-muted', muted);
    this.muteBtn.textContent = muted ? 'Muted' : 'Sound';
  }

  private renderTutorialBanner(): void {
    if (!this.tutorialActive || this.tutorialStepIndex >= INTRO_TUTORIAL_STEPS.length) {
      this.tutorialBar.classList.add('hidden');
      this.clearTutorialHighlights();
      return;
    }

    const step = INTRO_TUTORIAL_STEPS[this.tutorialStepIndex];
    this.tutorialBar.classList.remove('hidden');
    this.tutorialBar.innerHTML = `
      <div class="tut-content">
        <div class="tut-title">${step.title}</div>
        <div class="tut-text">${step.instruction}</div>
      </div>
      <div class="tut-actions">
        <button type="button" class="btn-tut-skip" id="btn-tut-concept">Learn Concept</button>
        <button type="button" class="btn-tut-skip" id="btn-tut-skip">Skip Guide</button>
        <button type="button" class="btn-tut-next" id="btn-tut-next">${
          this.tutorialStepIndex === INTRO_TUTORIAL_STEPS.length - 1 ? 'Done' : 'Next →'
        }</button>
      </div>
    `;

    this.clearTutorialHighlights();
    if (step.targetSelector) {
      document.querySelector(step.targetSelector)?.classList.add('tutorial-highlight');
    }

    this.tutorialBar.querySelector('#btn-tut-concept')?.addEventListener('click', () => {
      this.engine.unlockAndStart();
      this.engine.playPopupChime();
      this.modals.queueConcepts(this.getMission().introConceptIds);
    });

    this.tutorialBar.querySelector('#btn-tut-skip')?.addEventListener('click', () => {
      this.finishTutorial();
    });
    this.tutorialBar.querySelector('#btn-tut-next')?.addEventListener('click', () => {
      this.advanceTutorial();
    });
  }

  private clearTutorialHighlights(): void {
    document.querySelectorAll('.tutorial-highlight').forEach((el) => {
      el.classList.remove('tutorial-highlight');
    });
  }

  private checkTutorialProgress(): void {
    if (!this.tutorialActive || this.tutorialStepIndex >= INTRO_TUTORIAL_STEPS.length) return;
    const step = INTRO_TUTORIAL_STEPS[this.tutorialStepIndex];
    if (
      step.checkComplete &&
      step.checkComplete({
        viewMode: this.viewMode,
        filters: this.filters,
        metrics: this.metrics,
      })
    ) {
      this.advanceTutorial();
    }
  }

  private advanceTutorial(): void {
    this.tutorialStepIndex++;
    if (this.tutorialStepIndex >= INTRO_TUTORIAL_STEPS.length) {
      this.finishTutorial();
    } else {
      this.renderTutorialBanner();
    }
  }

  private finishTutorial(): void {
    this.tutorialActive = false;
    this.saveData.completedTutorial = true;
    this.tutorialBar.classList.add('hidden');
    this.clearTutorialHighlights();
    void saveState(SAVE_KEY, this.saveData);
    this.syncWindowGameState();
  }

  private showHintToast(msg: string): void {
    const toast = document.getElementById('hint-toast')!;
    toast.textContent = `Lab Hint: ${msg}`;
    toast.classList.remove('hidden');
    window.clearTimeout(Number(toast.dataset.timerId || 0));
    const id = window.setTimeout(() => {
      toast.classList.add('hidden');
    }, 6500);
    toast.dataset.timerId = String(id);
  }

  private updateMetricsUi(): void {
    const m = this.metrics;
    const mission = this.getMission();

    this.clarityValueEl.textContent = `${m.clarity}%`;
    this.clarityBarEl.style.width = `${m.clarity}%`;
    this.clarityBarEl.dataset.state =
      m.clarity >= mission.passCriteria.minClarity ? 'good' : m.clarity >= 60 ? 'mid' : 'low';

    this.integrityValueEl.textContent = `${m.signalIntegrity}%`;
    this.integrityBarEl.style.width = `${m.signalIntegrity}%`;
    this.integrityBarEl.dataset.state = m.overCutWarning ? 'warn' : 'good';

    this.noiseCutValueEl.textContent = `-${m.noiseReductionDb.toFixed(1)} dB`;

    // Lock progress bar
    const pct = Math.round(m.holdProgress * 100);
    this.lockProgressEl.style.width = `${pct}%`;
    if (this.missionAwardedThisRun) {
      this.lockLabelEl.textContent = 'CREST EARNED ✓';
      this.lockLabelEl.dataset.state = 'locked';
    } else if (m.holdProgress > 0.02) {
      this.lockLabelEl.textContent = `LOCKING CLEAN SIGNAL… ${pct}%`;
      this.lockLabelEl.dataset.state = 'locking';
    } else {
      this.lockLabelEl.textContent = `TARGET: ≥${mission.passCriteria.minClarity}% CLARITY`;
      this.lockLabelEl.dataset.state = 'idle';
    }

    // Over-cut distortion warning banner
    this.warningBanner.classList.toggle('hidden', !m.overCutWarning);
  }

  private handleMissionComplete(): void {
    if (this.missionAwardedThisRun) return;
    this.missionAwardedThisRun = true;

    const mission = this.getMission();
    this.engine.playSuccessFanfare();

    if (this.tutorialActive) {
      this.finishTutorial();
    }

    const prev = this.saveData.missions[mission.id];
    this.saveData.missions[mission.id] = {
      completed: true,
      bestClarity: Math.max(prev?.bestClarity ?? 0, this.metrics.clarity),
      bestIntegrity: Math.max(prev?.bestIntegrity ?? 0, this.metrics.signalIntegrity),
      earnedAt: new Date().toISOString(),
    };
    this.saveData.totalScore = Object.values(this.saveData.missions).reduce(
      (sum, rec) => sum + (rec.completed ? rec.bestClarity * 10 : 0),
      0
    );
    void saveState(SAVE_KEY, this.saveData);
    this.renderMissionStrip();

    const hasNext = this.missionIndex < MISSIONS.length - 1;
    this.modals.showCertificate(mission, this.metrics, hasNext, () => {
      this.selectMission(hasNext ? this.missionIndex + 1 : 0);
    });
  }

  private stepSimulation(dt: number): void {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    const mission = this.getMission();

    // Only advance mission lock timer during active gameplay when no modal is blocking
    const canLock =
      this.screen === 'playing' &&
      !this.modals.isConceptOpen() &&
      !this.modals.isCertificateOpen();

    this.metrics = evaluateSignalMetrics(
      mission,
      this.filters,
      canLock ? this.metrics.holdProgress : 0,
      canLock ? clampedDt : 0
    );

    this.engine.update(
      clampedDt,
      mission,
      this.filters,
      this.metrics,
      this.screen === 'playing'
    );

    // Automatically explain Signal Integrity if player triggers Over-Cut for the first time
    if (
      canLock &&
      this.metrics.overCutWarning &&
      !this.overCutConceptTriggered &&
      !this.saveData.seenConcepts.includes('overcut')
    ) {
      this.overCutConceptTriggered = true;
      this.saveData.seenConcepts.push('overcut');
      void saveState(SAVE_KEY, this.saveData);
      this.engine.playPopupChime();
      this.modals.queueConcepts(['overcut']);
    }

    if (canLock && this.metrics.missionPassed && !this.missionAwardedThisRun) {
      this.handleMissionComplete();
    }

    if (this.tutorialActive) {
      this.checkTutorialProgress();
    }

    this.updateMetricsUi();
    this.renderer.render(
      this.engine.getSimTime(),
      this.viewMode,
      mission,
      this.filters,
      this.metrics
    );
    this.syncWindowGameState();
  }

  private loop = (nowMs: number): void => {
    const dt = (nowMs - this.lastFrameMs) / 1000;
    this.lastFrameMs = nowMs;
    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.rafId = requestAnimationFrame(this.loop);
  };

  private syncWindowGameState(): void {
    if (!window.game) return;
    const mission = this.getMission();
    window.game.state = {
      screen: this.screen,
      score: this.saveData.totalScore,
      missionIndex: this.missionIndex,
      missionId: mission.id,
      viewMode: this.viewMode,
      clarity: this.metrics.clarity,
      integrity: this.metrics.signalIntegrity,
      noiseRemaining: this.metrics.noiseRemaining,
      overCutWarning: this.metrics.overCutWarning,
      tutorialActive: this.tutorialActive,
      conceptModalOpen: this.modals.isConceptOpen(),
      certificateOpen: this.modals.isCertificateOpen(),
      filters: { ...this.filters },
    };
  }

  private exposeWindowHandle(): void {
    const handle: GameHandle = {
      state: {
        screen: this.screen,
        score: this.saveData.totalScore,
        missionIndex: this.missionIndex,
        missionId: this.getMission().id,
        viewMode: this.viewMode,
        clarity: this.metrics.clarity,
        integrity: this.metrics.signalIntegrity,
        noiseRemaining: this.metrics.noiseRemaining,
        overCutWarning: this.metrics.overCutWarning,
        tutorialActive: this.tutorialActive,
        conceptModalOpen: false,
        certificateOpen: false,
        filters: { ...this.filters },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastFrameMs = performance.now();
      },
      setFilter: (patch: Partial<FilterState>) => {
        Object.assign(this.filters, patch);
        this.syncFilterUi();
        this.stepSimulation(0.016);
      },
      selectMission: (index: number) => {
        this.selectMission(index);
      },
      setViewMode: (mode: ViewMode) => {
        this.setViewMode(mode);
      },
      startLab: () => {
        this.startLab();
      },
      dismissModals: () => {
        this.modals.closeAll();
      },
    };
    window.game = handle;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new FourierNoiseLabApp();
});
