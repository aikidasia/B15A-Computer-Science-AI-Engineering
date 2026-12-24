import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { SoundEngine } from './audio';
import { GLOSSARY, LEVELS, TUTORIAL_STEPS } from './levels';
import { backpropNudgeHidden, evaluateNetwork } from './math';
import { NetworkRenderer } from './renderNetwork';
import { ScatterRenderer } from './renderScatter';
import type {
  ActivationType,
  DataWave,
  ErrorRipple,
  EvaluationResult,
  GameStateSnapshot,
  HiddenLayerParams,
  LevelDef,
  SavedProgress,
  SingleNeuronParams,
} from './types';

const DEFAULT_SAVE: SavedProgress = {
  schemaVersion: 1,
  highScore: 0,
  completedLevels: [],
  masterBadgeEarned: false,
  muted: false,
};

const STORAGE_KEY = 'nbt_progress_v1';

interface SliderDef {
  key: string;
  label: string;
  hint: string;
  min: number;
  max: number;
  step: number;
  value: number;
  highlightKey?: 'w1' | 'w2' | 'b';
  onChange: (val: number) => void;
}

class NeuralBoundaryTunerApp {
  private scatterCanvas: HTMLCanvasElement;
  private scatterCtx: CanvasRenderingContext2D;
  private networkCanvas: HTMLCanvasElement;
  private networkCtx: CanvasRenderingContext2D;
  private scatterRenderer = new ScatterRenderer();
  private networkRenderer = new NetworkRenderer();
  private sound = new SoundEngine(false);

  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private paused = false;
  private time = 0;
  private lastRafMs = 0;

  private currentLevelIdx = 0;
  private mode: 'single' | 'hidden' = 'single';
  private singleParams: SingleNeuronParams = { ...LEVELS[0].initialSingle };
  private hiddenParams: HiddenLayerParams = {
    h1w1: 2.6,
    h1w2: 2.6,
    h1b: 1.5,
    h2w1: -2.2,
    h2w2: -1.0,
    h2b: 0.4,
    ow1: 2.8,
    ow2: 2.2,
    ob: -1.8,
    activation: 'sigmoid',
  };

  private activeHiddenTab: 'h1' | 'h2' | 'out' = 'h1';
  private hoveredPointIdx: number | null = null;
  private evalResult: EvaluationResult;

  private score = 0;
  private highScore = 0;
  private completedLevels = new Set<number>();
  private levelScored = new Set<number>();
  private masterBadgeEarned = false;

  private levelElapsed = 0;
  private tutorialStep = 0;
  private xorAdjustCount = 0;
  private xorHintVisible = false;
  private shownConceptLevels = new Set<number>();

  private errorRipples: ErrorRipple[] = [];
  private dataWaves: DataWave[] = [];

  // DOM refs
  private levelPillsEl: HTMLElement;
  private accChipEl: HTMLElement;
  private accValueEl: HTMLElement;
  private scoreValueEl: HTMLElement;
  private levelTitleEl: HTMLElement;
  private levelSubEl: HTMLElement;
  private legendC1El: HTMLElement;
  private legendC0El: HTMLElement;
  private coachTextEl: HTMLElement;
  private netTitleEl: HTMLElement;
  private xorHintBannerEl: HTMLElement;
  private hiddenTabsRowEl: HTMLElement;
  private activationSelectEl: HTMLSelectElement;
  private slidersContainerEl: HTMLElement;
  private btnTestEl: HTMLButtonElement;
  private btnAiStepEl: HTMLButtonElement;
  private btnNextLevelEl: HTMLButtonElement;
  private btnMuteEl: HTMLButtonElement;
  private titleOverlayEl: HTMLElement;
  private titleBadgePreviewEl: HTMLElement;
  private conceptOverlayEl: HTMLElement;
  private glossaryOverlayEl: HTMLElement;
  private victoryOverlayEl: HTMLElement;

  constructor() {
    this.scatterCanvas = document.getElementById('scatter-canvas') as HTMLCanvasElement;
    this.networkCanvas = document.getElementById('network-canvas') as HTMLCanvasElement;
    const sCtx = this.scatterCanvas.getContext('2d');
    const nCtx = this.networkCanvas.getContext('2d');
    if (!sCtx || !nCtx) throw new Error('Canvas 2D context unavailable');
    this.scatterCtx = sCtx;
    this.networkCtx = nCtx;

    this.levelPillsEl = document.getElementById('level-pills')!;
    this.accChipEl = document.getElementById('acc-chip')!;
    this.accValueEl = document.getElementById('acc-value')!;
    this.scoreValueEl = document.getElementById('score-value')!;
    this.levelTitleEl = document.getElementById('level-title')!;
    this.levelSubEl = document.getElementById('level-sub')!;
    this.legendC1El = document.getElementById('legend-c1')!;
    this.legendC0El = document.getElementById('legend-c0')!;
    this.coachTextEl = document.getElementById('coach-text')!;
    this.netTitleEl = document.getElementById('net-title')!;
    this.xorHintBannerEl = document.getElementById('xor-hint-banner')!;
    this.hiddenTabsRowEl = document.getElementById('hidden-tabs-row')!;
    this.activationSelectEl = document.getElementById('activation-select') as HTMLSelectElement;
    this.slidersContainerEl = document.getElementById('sliders-container')!;
    this.btnTestEl = document.getElementById('btn-test') as HTMLButtonElement;
    this.btnAiStepEl = document.getElementById('btn-ai-step') as HTMLButtonElement;
    this.btnNextLevelEl = document.getElementById('btn-next-level') as HTMLButtonElement;
    this.btnMuteEl = document.getElementById('btn-mute') as HTMLButtonElement;
    this.titleOverlayEl = document.getElementById('title-overlay')!;
    this.titleBadgePreviewEl = document.getElementById('title-badge-preview')!;
    this.conceptOverlayEl = document.getElementById('concept-overlay')!;
    this.glossaryOverlayEl = document.getElementById('glossary-overlay')!;
    this.victoryOverlayEl = document.getElementById('victory-overlay')!;

    this.evalResult = evaluateNetwork(
      LEVELS[0].points,
      this.mode,
      this.singleParams,
      this.hiddenParams
    );

    this.buildGlossary();
    this.bindEvents();
    this.registerWindowGame();
    this.loadLevel(1, false);
    this.handleResize();
    this.bootstrapAsync();

    this.lastRafMs = performance.now();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  private async bootstrapAsync(): Promise<void> {
    await Promise.all([this.sound.init(), this.hydrateProgress()]);
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    this.updateMuteButton();
    if (this.masterBadgeEarned) {
      this.titleBadgePreviewEl.style.display = 'block';
    }
    this.renderLevelPills();

    registerAutoSave(() => this.buildSaveData(), {
      intervalMs: 12000,
      key: STORAGE_KEY,
    });
  }

  private async hydrateProgress(): Promise<void> {
    try {
      const raw = await loadState<SavedProgress>(STORAGE_KEY, DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        this.highScore = Number.isFinite(raw.highScore) ? raw.highScore : 0;
        if (Array.isArray(raw.completedLevels)) {
          for (const id of raw.completedLevels) {
            if (LEVELS.some((l) => l.id === id)) this.completedLevels.add(id);
          }
        }
        this.masterBadgeEarned = Boolean(raw.masterBadgeEarned);
      }
    } catch {
      // ignore storage errors
    }
  }

  private buildSaveData(): SavedProgress {
    return {
      schemaVersion: 1,
      highScore: Math.max(this.highScore, this.score),
      completedLevels: Array.from(this.completedLevels),
      masterBadgeEarned: this.masterBadgeEarned,
      muted: this.sound.isMuted(),
    };
  }

  private persistProgress(): void {
    this.highScore = Math.max(this.highScore, this.score);
    saveState(STORAGE_KEY, this.buildSaveData()).catch(() => {});
  }

  private getCurrentLevel(): LevelDef {
    return LEVELS[this.currentLevelIdx];
  }

  private buildGlossary(): void {
    const list = document.getElementById('glossary-list')!;
    list.innerHTML = '';
    for (const item of GLOSSARY) {
      const card = document.createElement('div');
      card.className = 'glossary-item';
      card.innerHTML = `
        <div class="glossary-head">
          <span class="glossary-term">${item.term}</span>
          <span class="glossary-sym">${item.symbol}</span>
        </div>
        <p class="glossary-def">${item.simpleDef}</p>
        <p class="glossary-rw"><strong>Real-world link:</strong> ${item.realWorld}</p>
      `;
      list.appendChild(card);
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.handleResize());

    // First gesture unlocks audio cleanly
    const unlockOnce = () => {
      this.sound.unlockAndStartBgm();
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true });
    window.addEventListener('keydown', unlockOnce, { once: true });

    document.getElementById('btn-start')!.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.startPlaying();
    });

    document.getElementById('btn-glossary')!.addEventListener('click', () => {
      this.sound.playClick();
      this.glossaryOverlayEl.classList.remove('hidden');
    });

    document.getElementById('btn-glossary-close')!.addEventListener('click', () => {
      this.sound.playClick();
      this.glossaryOverlayEl.classList.add('hidden');
    });

    document.getElementById('btn-concept-ok')!.addEventListener('click', () => {
      this.sound.playClick();
      this.conceptOverlayEl.classList.add('hidden');
    });

    document.getElementById('btn-reset')!.addEventListener('click', () => {
      this.sound.playClick();
      this.resetCurrentLevelParams();
    });

    this.btnMuteEl.addEventListener('click', () => {
      this.sound.toggleMute();
      this.updateMuteButton();
      this.persistProgress();
    });

    this.btnTestEl.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.runTestNetwork();
    });

    this.btnAiStepEl.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.playUnlockSpark();
      this.hiddenParams = backpropNudgeHidden(
        this.getCurrentLevel().points,
        this.hiddenParams,
        28,
        0.32
      );
      this.rebuildSliders();
      this.reEvaluate(true);
      this.coachTextEl.innerHTML =
        '<strong>AI Backprop Step!</strong> Gradient descent nudged your weights to reduce error. Try tuning or tap again!';
    });

    this.btnNextLevelEl.addEventListener('click', () => {
      this.sound.playClick();
      const nextId = Math.min(LEVELS.length, this.getCurrentLevel().id + 1);
      this.loadLevel(nextId, true);
    });

    document.getElementById('btn-add-hidden')!.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.unlockHiddenLayer();
    });

    // Hidden neuron tabs
    this.hiddenTabsRowEl.querySelectorAll<HTMLButtonElement>('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.playClick();
        const tab = btn.dataset.tab as 'h1' | 'h2' | 'out';
        this.activeHiddenTab = tab;
        this.updateHiddenTabsUI();
        this.rebuildSliders();
      });
    });

    this.activationSelectEl.addEventListener('change', () => {
      this.sound.playClick();
      this.hiddenParams.activation = this.activationSelectEl.value as ActivationType;
      this.reEvaluate(false);
    });

    // Victory modal buttons
    document.getElementById('btn-vic-explore')!.addEventListener('click', () => {
      this.sound.playClick();
      this.victoryOverlayEl.classList.add('hidden');
      this.screen = 'playing';
    });

    document.getElementById('btn-vic-replay')!.addEventListener('click', () => {
      this.sound.playClick();
      this.victoryOverlayEl.classList.add('hidden');
      this.score = 0;
      this.levelScored.clear();
      this.tutorialStep = 0;
      this.screen = 'playing';
      this.loadLevel(1, false);
    });

    // Scatter canvas hover / tap inspection
    const updateHover = (ev: PointerEvent) => {
      const rect = this.scatterCanvas.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      this.hoveredPointIdx = this.scatterRenderer.hitTestPoint(
        x,
        y,
        rect.width,
        rect.height,
        this.getCurrentLevel().points
      );
    };
    this.scatterCanvas.addEventListener('pointermove', updateHover);
    this.scatterCanvas.addEventListener('pointerdown', updateHover);
    this.scatterCanvas.addEventListener('pointerleave', () => {
      this.hoveredPointIdx = null;
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (this.screen === 'title') {
          e.preventDefault();
          this.startPlaying();
        } else if (!this.conceptOverlayEl.classList.contains('hidden')) {
          e.preventDefault();
          this.conceptOverlayEl.classList.add('hidden');
        } else if (!this.glossaryOverlayEl.classList.contains('hidden')) {
          e.preventDefault();
          this.glossaryOverlayEl.classList.add('hidden');
        }
      } else if (e.key === 'm' || e.key === 'M') {
        this.sound.toggleMute();
        this.updateMuteButton();
      } else if (e.key === 'r' || e.key === 'R') {
        if (this.screen === 'playing') this.resetCurrentLevelParams();
      } else if (e.key === 'g' || e.key === 'G') {
        if (this.screen === 'playing') {
          this.glossaryOverlayEl.classList.toggle('hidden');
        }
      }
    });
  }

  private startPlaying(): void {
    this.screen = 'playing';
    document.body.classList.remove('on-title');
    this.titleOverlayEl.classList.add('hidden');
    this.loadLevel(1, false);
  }

  private updateMuteButton(): void {
    this.btnMuteEl.textContent = this.sound.isMuted() ? '🔇 Off' : '🔊 On';
  }

  private renderLevelPills(): void {
    this.levelPillsEl.innerHTML = '';
    for (const lvl of LEVELS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-pill';
      if (lvl.id === this.getCurrentLevel().id) btn.classList.add('active');
      if (this.completedLevels.has(lvl.id)) btn.classList.add('done');
      btn.textContent = lvl.shortTitle;
      btn.addEventListener('click', () => {
        this.sound.unlockAndStartBgm();
        this.sound.playClick();
        if (this.screen === 'title') this.startPlaying();
        this.loadLevel(lvl.id, true);
      });
      this.levelPillsEl.appendChild(btn);
    }
  }

  public loadLevel(levelId: number, showConceptPopup: boolean): void {
    const idx = LEVELS.findIndex((l) => l.id === levelId);
    if (idx === -1) return;
    this.currentLevelIdx = idx;
    const lvl = LEVELS[idx];
    this.mode = lvl.mode;
    this.singleParams = { ...lvl.initialSingle };
    if (lvl.initialHidden) {
      this.hiddenParams = { ...lvl.initialHidden };
    }
    this.activeHiddenTab = 'h1';
    this.levelElapsed = 0;
    this.xorAdjustCount = 0;
    this.xorHintVisible = false;
    this.errorRipples = [];
    this.dataWaves = [];
    this.hoveredPointIdx = null;

    this.levelTitleEl.textContent = lvl.title;
    this.levelSubEl.textContent = lvl.subtitle;
    this.legendC1El.textContent = lvl.class1Label;
    this.legendC0El.textContent = lvl.class0Label;
    this.netTitleEl.textContent =
      this.mode === 'single' ? 'Live Perceptron Graph' : '2-Layer Neural Network';

    this.xorHintBannerEl.classList.remove('visible');
    this.hiddenTabsRowEl.classList.toggle('visible', this.mode === 'hidden');
    this.btnAiStepEl.style.display = this.mode === 'hidden' ? 'inline-flex' : 'none';
    this.btnNextLevelEl.style.display = 'none';
    this.activationSelectEl.value = this.hiddenParams.activation;

    if (lvl.id === 1 && !this.completedLevels.has(1)) {
      this.tutorialStep = 0;
    }

    this.updateHiddenTabsUI();
    this.renderLevelPills();
    this.rebuildSliders();
    this.reEvaluate(false);
    this.updateCoachBar();

    if (
      showConceptPopup &&
      lvl.conceptPopup &&
      !this.shownConceptLevels.has(lvl.id) &&
      this.screen === 'playing'
    ) {
      this.shownConceptLevels.add(lvl.id);
      this.showConceptPopup(lvl.conceptPopup);
    }
  }

  private resetCurrentLevelParams(): void {
    const lvl = this.getCurrentLevel();
    this.singleParams = { ...lvl.initialSingle };
    if (lvl.initialHidden) {
      this.hiddenParams = { ...lvl.initialHidden };
      this.activationSelectEl.value = this.hiddenParams.activation;
    }
    this.errorRipples = [];
    this.rebuildSliders();
    this.reEvaluate(false);
  }

  private showConceptPopup(popup: NonNullable<LevelDef['conceptPopup']>): void {
    document.getElementById('concept-tag')!.textContent = popup.term;
    document.getElementById('concept-headline')!.textContent = popup.headline;
    document.getElementById('concept-body')!.textContent = popup.body;
    document.getElementById('concept-tip')!.textContent = `💡 ${popup.tip}`;
    this.conceptOverlayEl.classList.remove('hidden');
  }

  private updateHiddenTabsUI(): void {
    this.hiddenTabsRowEl.querySelectorAll<HTMLButtonElement>('.tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === this.activeHiddenTab);
    });
  }

  private getActiveSliderDefs(): SliderDef[] {
    if (this.mode === 'single') {
      return [
        {
          key: 'w1',
          label: 'Weight 1 (w₁)',
          hint: 'Tilts horizontally',
          min: -3.5,
          max: 3.5,
          step: 0.05,
          value: this.singleParams.w1,
          highlightKey: 'w1',
          onChange: (v) => {
            this.singleParams.w1 = v;
            this.onSliderAdjusted('w1', (v + 3.5) / 7);
          },
        },
        {
          key: 'w2',
          label: 'Weight 2 (w₂)',
          hint: 'Tilts vertically',
          min: -3.5,
          max: 3.5,
          step: 0.05,
          value: this.singleParams.w2,
          highlightKey: 'w2',
          onChange: (v) => {
            this.singleParams.w2 = v;
            this.onSliderAdjusted('w2', (v + 3.5) / 7);
          },
        },
        {
          key: 'b',
          label: 'Bias (b)',
          hint: 'Slides boundary',
          min: -2.5,
          max: 2.5,
          step: 0.05,
          value: this.singleParams.b,
          highlightKey: 'b',
          onChange: (v) => {
            this.singleParams.b = v;
            this.onSliderAdjusted('b', (v + 2.5) / 5);
          },
        },
      ];
    }

    const h = this.hiddenParams;
    if (this.activeHiddenTab === 'h1') {
      return [
        {
          key: 'h1w1',
          label: 'h₁ Weight x₁',
          hint: 'Tilts dashed cut h₁',
          min: -4.5,
          max: 4.5,
          step: 0.05,
          value: h.h1w1,
          onChange: (v) => {
            this.hiddenParams.h1w1 = v;
            this.onSliderAdjusted('h1', (v + 4.5) / 9);
          },
        },
        {
          key: 'h1w2',
          label: 'h₁ Weight x₂',
          hint: 'Angles dashed cut h₁',
          min: -4.5,
          max: 4.5,
          step: 0.05,
          value: h.h1w2,
          onChange: (v) => {
            this.hiddenParams.h1w2 = v;
            this.onSliderAdjusted('h1', (v + 4.5) / 9);
          },
        },
        {
          key: 'h1b',
          label: 'h₁ Bias',
          hint: 'Shifts cut h₁',
          min: -4,
          max: 4,
          step: 0.05,
          value: h.h1b,
          onChange: (v) => {
            this.hiddenParams.h1b = v;
            this.onSliderAdjusted('h1', (v + 4) / 8);
          },
        },
      ];
    }
    if (this.activeHiddenTab === 'h2') {
      return [
        {
          key: 'h2w1',
          label: 'h₂ Weight x₁',
          hint: 'Tilts dashed cut h₂',
          min: -4.5,
          max: 4.5,
          step: 0.05,
          value: h.h2w1,
          onChange: (v) => {
            this.hiddenParams.h2w1 = v;
            this.onSliderAdjusted('h2', (v + 4.5) / 9);
          },
        },
        {
          key: 'h2w2',
          label: 'h₂ Weight x₂',
          hint: 'Angles dashed cut h₂',
          min: -4.5,
          max: 4.5,
          step: 0.05,
          value: h.h2w2,
          onChange: (v) => {
            this.hiddenParams.h2w2 = v;
            this.onSliderAdjusted('h2', (v + 4.5) / 9);
          },
        },
        {
          key: 'h2b',
          label: 'h₂ Bias',
          hint: 'Shifts cut h₂',
          min: -4,
          max: 4,
          step: 0.05,
          value: h.h2b,
          onChange: (v) => {
            this.hiddenParams.h2b = v;
            this.onSliderAdjusted('h2', (v + 4) / 8);
          },
        },
      ];
    }
    return [
      {
        key: 'ow1',
        label: 'Output Weight (h₁ → ŷ)',
        hint: 'Mixes cut h₁',
        min: -4.5,
        max: 4.5,
        step: 0.05,
        value: h.ow1,
        onChange: (v) => {
          this.hiddenParams.ow1 = v;
          this.onSliderAdjusted('out', (v + 4.5) / 9);
        },
      },
      {
        key: 'ow2',
        label: 'Output Weight (h₂ → ŷ)',
        hint: 'Mixes cut h₂',
        min: -4.5,
        max: 4.5,
        step: 0.05,
        value: h.ow2,
        onChange: (v) => {
          this.hiddenParams.ow2 = v;
          this.onSliderAdjusted('out', (v + 4.5) / 9);
        },
      },
      {
        key: 'ob',
        label: 'Output Bias (b_out)',
        hint: 'Final threshold',
        min: -5.5,
        max: 5.5,
        step: 0.05,
        value: h.ob,
        onChange: (v) => {
          this.hiddenParams.ob = v;
          this.onSliderAdjusted('out', (v + 5.5) / 11);
        },
      },
    ];
  }

  private rebuildSliders(): void {
    const defs = this.getActiveSliderDefs();
    this.slidersContainerEl.innerHTML = '';

    const activeTutHighlight =
      this.getCurrentLevel().id === 1 && !this.completedLevels.has(1)
        ? TUTORIAL_STEPS[this.tutorialStep]?.highlightControl
        : undefined;

    for (const def of defs) {
      const card = document.createElement('div');
      card.className = 'slider-card';
      card.dataset.sliderKey = def.key;
      if (activeTutHighlight && def.highlightKey === activeTutHighlight) {
        card.classList.add('highlight');
      }

      const top = document.createElement('div');
      top.className = 'slider-top';

      const left = document.createElement('div');
      left.innerHTML = `<span class="slider-label">${def.label}</span><span class="slider-hint">${def.hint}</span>`;

      const valSpan = document.createElement('span');
      valSpan.className = `slider-val ${def.value >= 0 ? 'pos' : 'neg'}`;
      valSpan.textContent = `${def.value >= 0 ? '+' : ''}${def.value.toFixed(2)}`;

      top.appendChild(left);
      top.appendChild(valSpan);

      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(def.min);
      input.max = String(def.max);
      input.step = String(def.step);
      input.value = String(def.value);
      input.setAttribute('aria-label', def.label);

      input.addEventListener('input', () => {
        const num = parseFloat(input.value);
        valSpan.textContent = `${num >= 0 ? '+' : ''}${num.toFixed(2)}`;
        valSpan.className = `slider-val ${num >= 0 ? 'pos' : 'neg'}`;
        def.onChange(num);
      });

      card.appendChild(top);
      card.appendChild(input);
      this.slidersContainerEl.appendChild(card);
    }

    this.btnTestEl.classList.toggle('pulse-highlight', activeTutHighlight === 'test');
  }

  private onSliderAdjusted(which: string, norm: number): void {
    this.sound.unlockAndStartBgm();
    this.sound.playSliderTick(norm);
    this.reEvaluate(false);

    const lvl = this.getCurrentLevel();
    // Advance Level 1 interactive tutorial smoothly
    if (lvl.id === 1 && !this.completedLevels.has(1)) {
      if (this.tutorialStep === 0 && which === 'w1') {
        this.tutorialStep = 1;
        this.updateTutorialHighlights();
      } else if (this.tutorialStep === 1 && which === 'w2') {
        this.tutorialStep = 2;
        this.updateTutorialHighlights();
      } else if (this.tutorialStep === 2 && which === 'b') {
        this.tutorialStep = 3;
        this.updateTutorialHighlights();
      }
      this.updateCoachBar();
    }

    // Track XOR struggle on Level 3 to surface the Node Spark Hint!
    if (lvl.id === 3 && this.mode === 'single') {
      this.xorAdjustCount++;
      if (this.xorAdjustCount >= 18 && !this.xorHintVisible) {
        this.revealXorHint();
      }
    }
  }

  private updateTutorialHighlights(): void {
    const highlight = TUTORIAL_STEPS[this.tutorialStep]?.highlightControl;
    this.slidersContainerEl.querySelectorAll<HTMLElement>('.slider-card').forEach((c) => {
      c.classList.toggle('highlight', Boolean(highlight && c.dataset.sliderKey === highlight));
    });
    this.btnTestEl.classList.toggle('pulse-highlight', highlight === 'test');
  }

  private revealXorHint(): void {
    if (this.xorHintVisible) return;
    this.xorHintVisible = true;
    this.xorHintBannerEl.classList.add('visible');
    this.sound.playUnlockSpark();
    this.updateCoachBar();
  }

  public unlockHiddenLayer(): void {
    this.sound.playUnlockSpark();
    this.completedLevels.add(3);
    if (!this.levelScored.has(3)) {
      this.levelScored.add(3);
      this.score += 150;
      this.scoreValueEl.textContent = String(this.score);
      this.persistProgress();
    }
    this.loadLevel(4, true);
  }

  private reEvaluate(spawnFeedback: boolean): void {
    const lvl = this.getCurrentLevel();
    this.evalResult = evaluateNetwork(
      lvl.points,
      this.mode,
      this.singleParams,
      this.hiddenParams
    );

    const pct = Math.round(this.evalResult.accuracy * 100);
    this.accValueEl.textContent = `${this.evalResult.correct}/${this.evalResult.total} (${pct}%)`;
    this.accChipEl.classList.toggle('perfect', this.evalResult.accuracy >= 1);
    this.scoreValueEl.textContent = String(this.score);

    if (spawnFeedback && this.evalResult.accuracy < 1) {
      this.spawnErrorRipples();
    }
  }

  private spawnErrorRipples(): void {
    const pts = this.getCurrentLevel().points;
    for (let i = 0; i < pts.length; i++) {
      if (!this.evalResult.isCorrect[i]) {
        this.errorRipples.push({
          x1: pts[i].x1,
          x2: pts[i].x2,
          age: 0,
          maxAge: 0.95,
        });
      }
    }
  }

  private spawnDataWave(): void {
    this.dataWaves.push({ age: 0, maxAge: 1.15, color: '#22d3ee' });
    this.dataWaves.push({ age: -0.22, maxAge: 1.15, color: '#a855f7' });
  }

  public runTestNetwork(): EvaluationResult {
    this.reEvaluate(false);
    const lvl = this.getCurrentLevel();

    if (this.evalResult.accuracy >= 1) {
      // Clean separation!
      this.spawnDataWave();
      this.completedLevels.add(lvl.id);

      let earned = 0;
      if (!this.levelScored.has(lvl.id)) {
        this.levelScored.add(lvl.id);
        const speedBonus = Math.max(0, Math.round((lvl.parSeconds - this.levelElapsed) * 5));
        const marginBonus = Math.round(this.evalResult.minMargin * 150);
        earned = 250 + speedBonus + marginBonus;
        this.score += earned;
        this.scoreValueEl.textContent = String(this.score);
      }

      if (lvl.id === 4) {
        this.masterBadgeEarned = true;
        this.titleBadgePreviewEl.style.display = 'block';
        this.sound.playVictoryFanfare();
        this.persistProgress();
        this.renderLevelPills();
        this.showVictoryModal();
      } else {
        this.sound.playSuccessChime();
        this.persistProgress();
        this.renderLevelPills();
        this.btnNextLevelEl.style.display = 'inline-flex';
        this.coachTextEl.innerHTML =
          earned > 0
            ? `<strong>Clean Separation! +${earned} pts</strong> (Speed &amp; Margin Bonus!) Tap <strong>Next Level</strong> to continue.`
            : `<strong>100% Clean Separation!</strong> Data wave synced. Tap <strong>Next Level</strong> whenever you're ready!`;
      }
    } else {
      // Misclassified points -> error ripple warning pulses!
      this.spawnErrorRipples();
      this.sound.playErrorPulse();

      if (lvl.id === 3 && this.mode === 'single') {
        this.revealXorHint();
        this.coachTextEl.innerHTML =
          '<strong>Aha! Only 75% max!</strong> One straight line can never separate XOR. Tap <strong>Add Hidden Layer</strong> to unlock curved boundaries!';
      } else {
        const misses = this.evalResult.total - this.evalResult.correct;
        this.coachTextEl.innerHTML = `<strong>${misses} point${misses > 1 ? 's' : ''} misclassified!</strong> Watch the flashing warning ripples and adjust your weights or bias.`;
      }
    }

    return this.evalResult;
  }

  private showVictoryModal(): void {
    this.screen = 'gameover';
    document.getElementById('vic-score')!.textContent = String(this.score);
    document.getElementById('vic-high')!.textContent = String(
      Math.max(this.highScore, this.score)
    );
    this.victoryOverlayEl.classList.remove('hidden');
  }

  private updateCoachBar(): void {
    const lvl = this.getCurrentLevel();
    if (lvl.id === 1 && !this.completedLevels.has(1)) {
      const step = TUTORIAL_STEPS[Math.min(this.tutorialStep, TUTORIAL_STEPS.length - 1)];
      this.coachTextEl.innerHTML = `<strong>${step.title}:</strong> ${step.body}`;
      return;
    }
    if (lvl.id === 3 && this.xorHintVisible) {
      this.coachTextEl.innerHTML =
        '<strong>Discovery:</strong> A single Perceptron draws only one straight line. Tap <strong>Add Hidden Layer</strong> to bend space!';
      return;
    }
    this.coachTextEl.innerHTML = `<strong>Real-World Context:</strong> ${lvl.realWorldContext}`;
  }

  private handleResize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeOne = (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(100, Math.floor(rect.width));
      const h = Math.max(100, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeOne(this.scatterCanvas, this.scatterCtx);
    resizeOne(this.networkCanvas, this.networkCtx);
  }

  private stepSimulation(dt: number): void {
    this.time += dt;

    if (this.screen === 'title') {
      // Gentle living animation on the title backdrop
      this.singleParams.w1 = Math.cos(this.time * 0.65) * 1.4;
      this.singleParams.w2 = Math.sin(this.time * 0.65) * 1.4;
      this.singleParams.b = Math.sin(this.time * 0.4) * 0.25;
      this.evalResult = evaluateNetwork(
        LEVELS[0].points,
        'single',
        this.singleParams,
        this.hiddenParams
      );
    } else if (this.screen === 'playing') {
      this.levelElapsed += dt;
      if (
        this.getCurrentLevel().id === 3 &&
        this.mode === 'single' &&
        this.levelElapsed >= 11 &&
        !this.xorHintVisible
      ) {
        this.revealXorHint();
      }
    }

    // Advance error ripples
    for (let i = this.errorRipples.length - 1; i >= 0; i--) {
      this.errorRipples[i].age += dt;
      if (this.errorRipples[i].age >= this.errorRipples[i].maxAge) {
        this.errorRipples.splice(i, 1);
      }
    }

    // Advance data waves
    for (let i = this.dataWaves.length - 1; i >= 0; i--) {
      this.dataWaves[i].age += dt;
      if (this.dataWaves[i].age >= this.dataWaves[i].maxAge) {
        this.dataWaves.splice(i, 1);
      }
    }
  }

  private renderFrame(): void {
    this.handleResize();

    const sRect = this.scatterCanvas.getBoundingClientRect();
    const nRect = this.networkCanvas.getBoundingClientRect();
    const activeWaves = this.dataWaves.filter((w) => w.age >= 0);

    this.scatterRenderer.render(this.scatterCtx, sRect.width, sRect.height, {
      level: this.getCurrentLevel(),
      mode: this.mode,
      single: this.singleParams,
      hidden: this.hiddenParams,
      evalResult: this.evalResult,
      hoveredIndex: this.hoveredPointIdx,
      activeHiddenFocus: this.mode === 'hidden' ? this.activeHiddenTab : null,
      errorRipples: this.errorRipples,
      dataWaves: activeWaves,
      time: this.time,
    });

    const hoveredPoint =
      this.hoveredPointIdx !== null
        ? this.getCurrentLevel().points[this.hoveredPointIdx] ?? null
        : null;

    this.networkRenderer.render(this.networkCtx, nRect.width, nRect.height, {
      mode: this.mode,
      single: this.singleParams,
      hidden: this.hiddenParams,
      hoveredPoint,
      activeHiddenFocus: this.mode === 'hidden' ? this.activeHiddenTab : null,
      accuracy: this.evalResult.accuracy,
      xorHintVisible: this.xorHintVisible,
      dataWaves: activeWaves,
      time: this.time,
    });
  }

  private loop(nowMs: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastRafMs) / 1000));
    this.lastRafMs = nowMs;

    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.renderFrame();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  private getStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      highScore: this.highScore,
      level: this.getCurrentLevel().id,
      mode: this.mode,
      accuracy: this.evalResult.accuracy,
      correct: this.evalResult.correct,
      total: this.evalResult.total,
      tutorialStep: this.tutorialStep,
      xorHintVisible: this.xorHintVisible,
      masterBadgeEarned: this.masterBadgeEarned,
      lives: 3,
      player: {
        x: Math.round(this.singleParams.w1 * 100) / 100,
        y: Math.round(this.singleParams.w2 * 100) / 100,
      },
    };
  }

  private registerWindowGame(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getStateSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.renderFrame();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      setLevel(levelId: number) {
        if (self.screen === 'title') self.startPlaying();
        self.loadLevel(levelId, false);
      },
      setSingleParams(p: Partial<SingleNeuronParams>) {
        self.singleParams = { ...self.singleParams, ...p };
        self.rebuildSliders();
        self.reEvaluate(false);
      },
      setHiddenParams(p: Partial<HiddenLayerParams>) {
        self.hiddenParams = { ...self.hiddenParams, ...p };
        self.activationSelectEl.value = self.hiddenParams.activation;
        self.rebuildSliders();
        self.reEvaluate(false);
      },
      testNetwork() {
        return self.runTestNetwork();
      },
      unlockHiddenLayer() {
        self.unlockHiddenLayer();
      },
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new NeuralBoundaryTunerApp();
});
