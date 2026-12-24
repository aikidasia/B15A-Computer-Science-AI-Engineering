import { GLOSSARY, SCENARIOS } from './scenarios';
import { computeStructuralEfficiency } from './simulation';
import { DamControls, SaveData, SimState } from './types';

export interface UICallbacks {
  onStartScenario(index: number): void;
  onControlChange<K extends keyof DamControls>(key: K, value: DamControls[K]): void;
  onTogglePause(): void;
  onToggleMute(): void;
  onRestart(): void;
  onNextScenario(): void;
  onReturnTitle(): void;
  onDismissTutorial(): void;
}

export class HydraulicsUI {
  private callbacks: UICallbacks;

  // Root overlays
  private titleOverlay: HTMLElement;
  private hudLayer: HTMLElement;
  private tutorialModal: HTMLElement;
  private glossaryModal: HTMLElement;
  private summaryModal: HTMLElement;
  private gameoverModal: HTMLElement;

  // Title controls
  private scenarioListEl: HTMLElement;
  private startPrimaryBtn: HTMLButtonElement;

  // Top HUD telemetry
  private scenarioTitleEl: HTMLElement;
  private powerValEl: HTMLElement;
  private energyValEl: HTMLElement;
  private integrityBarEl: HTMLElement;
  private integrityValEl: HTMLElement;
  private safetyBarEl: HTMLElement;
  private safetyValEl: HTMLElement;
  private pauseBtn: HTMLButtonElement;
  private speedBtn: HTMLButtonElement;
  private muteBtn: HTMLButtonElement;
  private glossaryBtn: HTMLButtonElement;

  // Control deck sliders & toggles
  private topThickSlider: HTMLInputElement;
  private topThickVal: HTMLElement;
  private baseThickSlider: HTMLInputElement;
  private baseThickVal: HTMLElement;
  private archSlider: HTMLInputElement;
  private archVal: HTMLElement;
  private gateSlider: HTMLInputElement;
  private gateVal: HTMLElement;
  private turbineSlider: HTMLInputElement;
  private turbineVal: HTMLElement;
  private heatmapBtn: HTMLButtonElement;
  private arrowsBtn: HTMLButtonElement;
  private hydrographCanvas: HTMLCanvasElement;

  // Tutorial modal elements
  private tutTitleEl: HTMLElement;
  private tutTermBoxEl: HTMLElement;
  private tutTermEl: HTMLElement;
  private tutDefEl: HTMLElement;
  private tutBodyEl: HTMLElement;
  private tutTipEl: HTMLElement;
  private tutContinueBtn: HTMLButtonElement;

  // Summary modal elements
  private sumGradeBadgeEl: HTMLElement;
  private sumTitleEl: HTMLElement;
  private sumScoreEl: HTMLElement;
  private sumBreakdownEl: HTMLElement;
  private sumFeedbackEl: HTMLElement;
  private sumNextBtn: HTMLButtonElement;
  private sumReplayBtn: HTMLButtonElement;

  // Game Over modal elements
  private goReasonEl: HTMLElement;
  private goMessageEl: HTMLElement;
  private goRetryBtn: HTMLButtonElement;
  private goMenuBtn: HTMLButtonElement;

  // Mobile tab toggle (for portrait phones so controls don't crowd the canyon)
  private deckTabDesignBtn: HTMLButtonElement;
  private deckTabOpsBtn: HTMLButtonElement;
  private designGroupEl: HTMLElement;
  private opsGroupEl: HTMLElement;

  private lastTutorialId: string | null = null;
  private lastScreen: string = '';

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;

    this.titleOverlay = this.el('title-overlay');
    this.hudLayer = this.el('hud-layer');
    this.tutorialModal = this.el('tutorial-modal');
    this.glossaryModal = this.el('glossary-modal');
    this.summaryModal = this.el('summary-modal');
    this.gameoverModal = this.el('gameover-modal');

    this.scenarioListEl = this.el('scenario-list');
    this.startPrimaryBtn = this.el('btn-start-primary') as HTMLButtonElement;

    this.scenarioTitleEl = this.el('hud-scenario-name');
    this.powerValEl = this.el('hud-power-val');
    this.energyValEl = this.el('hud-energy-val');
    this.integrityBarEl = this.el('hud-integrity-bar');
    this.integrityValEl = this.el('hud-integrity-val');
    this.safetyBarEl = this.el('hud-safety-bar');
    this.safetyValEl = this.el('hud-safety-val');
    this.pauseBtn = this.el('btn-pause') as HTMLButtonElement;
    this.speedBtn = this.el('btn-speed') as HTMLButtonElement;
    this.muteBtn = this.el('btn-mute') as HTMLButtonElement;
    this.glossaryBtn = this.el('btn-glossary') as HTMLButtonElement;

    this.topThickSlider = this.el('slider-top') as HTMLInputElement;
    this.topThickVal = this.el('val-top');
    this.baseThickSlider = this.el('slider-base') as HTMLInputElement;
    this.baseThickVal = this.el('val-base');
    this.archSlider = this.el('slider-arch') as HTMLInputElement;
    this.archVal = this.el('val-arch');
    this.gateSlider = this.el('slider-gate') as HTMLInputElement;
    this.gateVal = this.el('val-gate');
    this.turbineSlider = this.el('slider-turbine') as HTMLInputElement;
    this.turbineVal = this.el('val-turbine');
    this.heatmapBtn = this.el('btn-heatmap') as HTMLButtonElement;
    this.arrowsBtn = this.el('btn-arrows') as HTMLButtonElement;
    this.hydrographCanvas = this.el('hydrograph-canvas') as HTMLCanvasElement;

    this.tutTitleEl = this.el('tut-title');
    this.tutTermBoxEl = this.el('tut-term-box');
    this.tutTermEl = this.el('tut-term');
    this.tutDefEl = this.el('tut-def');
    this.tutBodyEl = this.el('tut-body');
    this.tutTipEl = this.el('tut-tip');
    this.tutContinueBtn = this.el('btn-tut-continue') as HTMLButtonElement;

    this.sumGradeBadgeEl = this.el('sum-grade-badge');
    this.sumTitleEl = this.el('sum-title');
    this.sumScoreEl = this.el('sum-score');
    this.sumBreakdownEl = this.el('sum-breakdown');
    this.sumFeedbackEl = this.el('sum-feedback');
    this.sumNextBtn = this.el('btn-sum-next') as HTMLButtonElement;
    this.sumReplayBtn = this.el('btn-sum-replay') as HTMLButtonElement;

    this.goReasonEl = this.el('go-reason');
    this.goMessageEl = this.el('go-message');
    this.goRetryBtn = this.el('btn-go-retry') as HTMLButtonElement;
    this.goMenuBtn = this.el('btn-go-menu') as HTMLButtonElement;

    this.deckTabDesignBtn = this.el('tab-design') as HTMLButtonElement;
    this.deckTabOpsBtn = this.el('tab-ops') as HTMLButtonElement;
    this.designGroupEl = this.el('group-design');
    this.opsGroupEl = this.el('group-ops');

    this.populateGlossary();
    this.bindEvents();
  }

  getHydrographCanvas(): HTMLCanvasElement {
    return this.hydrographCanvas;
  }

  private el(id: string): HTMLElement {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing required UI element #${id}`);
    return node;
  }

  private populateGlossary(): void {
    const list = this.el('glossary-list');
    list.innerHTML = GLOSSARY.map(
      (g) => `
      <div class="glossary-item">
        <div class="glossary-term">${g.term}</div>
        ${g.formula ? `<div class="glossary-formula">${g.formula}</div>` : ''}
        <div class="glossary-def">${g.plainDefinition}</div>
      </div>`,
    ).join('');
  }

  renderScenarioCards(save: SaveData): void {
    this.scenarioListEl.innerHTML = SCENARIOS.map((sc) => {
      const grade = save.bestGrades[sc.id];
      const badgeHtml = grade
        ? `<span class="sc-grade grade-${grade.toLowerCase()}">${grade}</span>`
        : `<span class="sc-diff">${sc.difficulty}</span>`;
      return `
        <button class="scenario-card" data-scenario-idx="${sc.index}">
          <div class="sc-card-top">
            <span class="sc-name">${sc.index + 1}. ${sc.name}</span>
            ${badgeHtml}
          </div>
          <div class="sc-sub">${sc.subtitle}</div>
        </button>`;
    }).join('');

    this.scenarioListEl.querySelectorAll<HTMLButtonElement>('.scenario-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.scenarioIdx ?? 0);
        this.callbacks.onStartScenario(idx);
      });
    });

    const recommendedIdx = save.tutorialCompleted
      ? Math.min(SCENARIOS.length - 1, save.unlockedScenarioIndex)
      : 0;
    this.startPrimaryBtn.textContent = save.tutorialCompleted
      ? `Launch: ${SCENARIOS[recommendedIdx].name}`
      : 'Start Dry-Run Tutorial';
    this.startPrimaryBtn.dataset.recommendedIdx = String(recommendedIdx);
  }

  private bindEvents(): void {
    this.startPrimaryBtn.addEventListener('click', () => {
      const idx = Number(this.startPrimaryBtn.dataset.recommendedIdx ?? 0);
      this.callbacks.onStartScenario(idx);
    });

    this.pauseBtn.addEventListener('click', () => this.callbacks.onTogglePause());
    this.muteBtn.addEventListener('click', () => this.callbacks.onToggleMute());
    this.speedBtn.addEventListener('click', () => {
      const cur = Number(this.speedBtn.dataset.speed ?? 1);
      this.callbacks.onControlChange('simSpeed', cur === 1 ? 2 : 1);
    });

    this.el('btn-menu-home').addEventListener('click', () => this.callbacks.onReturnTitle());
    this.glossaryBtn.addEventListener('click', () => {
      this.glossaryModal.classList.remove('hidden');
    });
    this.el('btn-glossary-close').addEventListener('click', () => {
      this.glossaryModal.classList.add('hidden');
    });

    // Precision sliders
    this.topThickSlider.addEventListener('input', () => {
      this.callbacks.onControlChange('topThickness', Number(this.topThickSlider.value));
    });
    this.baseThickSlider.addEventListener('input', () => {
      this.callbacks.onControlChange('baseThickness', Number(this.baseThickSlider.value));
    });
    this.archSlider.addEventListener('input', () => {
      this.callbacks.onControlChange('archCurvature', Number(this.archSlider.value));
    });
    this.gateSlider.addEventListener('input', () => {
      this.callbacks.onControlChange('spillwayGate', Number(this.gateSlider.value));
    });
    this.turbineSlider.addEventListener('input', () => {
      this.callbacks.onControlChange('turbineIntake', Number(this.turbineSlider.value));
    });

    this.heatmapBtn.addEventListener('click', () => {
      const active = this.heatmapBtn.classList.contains('active');
      this.callbacks.onControlChange('showHeatmap', !active);
    });
    this.arrowsBtn.addEventListener('click', () => {
      const active = this.arrowsBtn.classList.contains('active');
      this.callbacks.onControlChange('showPressureArrows', !active);
    });

    this.tutContinueBtn.addEventListener('click', () => this.callbacks.onDismissTutorial());

    this.sumNextBtn.addEventListener('click', () => this.callbacks.onNextScenario());
    this.sumReplayBtn.addEventListener('click', () => this.callbacks.onRestart());
    this.el('btn-sum-menu').addEventListener('click', () => this.callbacks.onReturnTitle());

    this.goRetryBtn.addEventListener('click', () => this.callbacks.onRestart());
    this.goMenuBtn.addEventListener('click', () => this.callbacks.onReturnTitle());

    // Mobile portrait tab switcher
    this.deckTabDesignBtn.addEventListener('click', () => {
      this.deckTabDesignBtn.classList.add('active');
      this.deckTabOpsBtn.classList.remove('active');
      this.designGroupEl.classList.remove('mobile-hidden');
      this.opsGroupEl.classList.add('mobile-hidden');
    });
    this.deckTabOpsBtn.addEventListener('click', () => {
      this.deckTabOpsBtn.classList.add('active');
      this.deckTabDesignBtn.classList.remove('active');
      this.opsGroupEl.classList.remove('mobile-hidden');
      this.designGroupEl.classList.add('mobile-hidden');
    });
  }

  sync(state: SimState, muted: boolean): void {
    // Screen transitions
    if (this.lastScreen !== state.screen) {
      this.lastScreen = state.screen;
      this.titleOverlay.classList.toggle('hidden', state.screen !== 'title');
      this.hudLayer.classList.toggle('hidden', state.screen === 'title');
      this.summaryModal.classList.toggle('hidden', state.screen !== 'summary');
      this.gameoverModal.classList.toggle('hidden', state.screen !== 'gameover');

      if (state.screen === 'summary' && state.report) {
        this.renderSummary(state);
      } else if (state.screen === 'gameover') {
        this.renderGameOver(state);
      }
    }

    // Mute button state
    this.muteBtn.textContent = muted ? 'Sound Off' : 'Sound On';
    this.muteBtn.classList.toggle('muted', muted);

    if (state.screen === 'title') return;

    // Top telemetry HUD
    this.scenarioTitleEl.textContent = state.scenario.name;
    this.powerValEl.textContent = `${Math.round(state.powerMW)} MW`;
    this.energyValEl.textContent = `${state.energyMWh.toFixed(2)} / ${state.scenario.targetEnergyMWh.toFixed(1)} MWh`;

    const integrityPct = Math.round(state.damIntegrity);
    this.integrityValEl.textContent = `${integrityPct}%`;
    this.integrityBarEl.style.width = `${integrityPct}%`;
    this.integrityBarEl.className = `meter-fill ${
      integrityPct > 70 ? 'ok' : integrityPct > 35 ? 'warn' : 'crit'
    }`;

    const safetyPct = Math.round(state.townSafety);
    this.safetyValEl.textContent = `${safetyPct}%`;
    this.safetyBarEl.style.width = `${safetyPct}%`;
    this.safetyBarEl.className = `meter-fill ${
      safetyPct > 70 ? 'ok' : safetyPct > 35 ? 'warn' : 'crit'
    }`;

    this.pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
    this.speedBtn.textContent = `${state.controls.simSpeed}x`;
    this.speedBtn.dataset.speed = String(state.controls.simSpeed);

    // Sync sliders & readouts
    this.topThickSlider.value = String(state.controls.topThickness);
    this.topThickVal.textContent = `${state.controls.topThickness}m`;

    this.baseThickSlider.value = String(state.controls.baseThickness);
    this.baseThickVal.textContent = `${state.controls.baseThickness}m`;

    this.archSlider.value = String(state.controls.archCurvature);
    this.archVal.textContent = `${state.controls.archCurvature}%`;

    this.gateSlider.value = String(Math.round(state.controls.spillwayGate));
    this.gateVal.textContent = `${Math.round(state.controls.spillwayGate)}%`;

    this.turbineSlider.value = String(Math.round(state.controls.turbineIntake));
    this.turbineVal.textContent = `${Math.round(state.controls.turbineIntake)}%`;

    this.heatmapBtn.classList.toggle('active', state.controls.showHeatmap);
    this.heatmapBtn.textContent = state.controls.showHeatmap ? 'Heat Map: ON' : 'Heat Map: OFF';

    this.arrowsBtn.classList.toggle('active', state.controls.showPressureArrows);

    // Structural efficiency subtle readout
    const effEl = document.getElementById('val-efficiency');
    if (effEl) {
      effEl.textContent = `${computeStructuralEfficiency(state.controls)}%`;
    }

    // Tutorial popup sync
    const tutId = state.activeTutorial ? state.activeTutorial.id : null;
    if (tutId !== this.lastTutorialId) {
      this.lastTutorialId = tutId;
      if (state.activeTutorial) {
        const t = state.activeTutorial;
        this.tutTitleEl.textContent = t.title;
        if (t.term && t.definition) {
          this.tutTermBoxEl.classList.remove('hidden');
          this.tutTermEl.textContent = t.term;
          this.tutDefEl.textContent = t.definition;
        } else {
          this.tutTermBoxEl.classList.add('hidden');
        }
        this.tutBodyEl.textContent = t.body;
        this.tutTipEl.textContent = t.tip;
        this.tutorialModal.classList.remove('hidden');
      } else {
        this.tutorialModal.classList.add('hidden');
      }
    }
  }

  private renderSummary(state: SimState): void {
    const r = state.report;
    if (!r) return;

    this.sumGradeBadgeEl.textContent = r.grade;
    this.sumGradeBadgeEl.className = `grade-badge grade-${r.grade.toLowerCase()}`;
    this.sumTitleEl.textContent = `${r.scenarioName} — Complete!`;
    this.sumScoreEl.textContent = `${r.totalScore} / 1000 PTS`;

    this.sumBreakdownEl.innerHTML = `
      <div class="stat-row">
        <span>Hydroelectric Energy</span>
        <strong>${r.energyGeneratedMWh} / ${r.targetEnergyMWh} MWh (+${r.energyScore})</strong>
      </div>
      <div class="stat-row">
        <span>Water Conservation</span>
        <strong>${r.waterSavedPct}% Retained (+${r.waterScore})</strong>
      </div>
      <div class="stat-row">
        <span>Dam & Town Safety</span>
        <strong>Max Stress ${r.maxStressPct}% · Peak River ${r.peakDownstreamM}m (+${r.safetyScore})</strong>
      </div>
      <div class="stat-row">
        <span>Arch & Concrete Efficiency</span>
        <strong>${r.structuralEfficiencyPct}% (+${r.designScore})</strong>
      </div>
    `;
    this.sumFeedbackEl.textContent = r.feedback;

    const hasNext = state.scenarioIndex < SCENARIOS.length - 1;
    this.sumNextBtn.classList.toggle('hidden', !hasNext);
    if (hasNext) {
      this.sumNextBtn.textContent = `Next: ${SCENARIOS[state.scenarioIndex + 1].name}`;
    }
  }

  private renderGameOver(state: SimState): void {
    const titles: Record<string, string> = {
      dam_collapse: 'Structural Wall Fracture!',
      overtopping: 'Crest Overtopping Failure!',
      downstream_flood: 'Downstream Levee Breached!',
    };
    this.goReasonEl.textContent = titles[state.failureReason] ?? 'Basin Emergency!';
    this.goMessageEl.textContent = state.failureMessage;
  }
}
