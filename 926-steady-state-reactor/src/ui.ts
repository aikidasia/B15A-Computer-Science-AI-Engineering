import { CONCEPTS, TUTORIAL_STEPS } from './concepts';
import type { ConceptId, ControlSettings, ReactorState } from './types';

export interface UIActions {
  onStartShift: (withTutorial: boolean) => void;
  onControlChange: (partial: Partial<ControlSettings>) => void;
  onToggleVent: () => void;
  onFlushPump: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onTutorialSkip: () => void;
  onTutorialNext: () => void;
  onConceptDismiss: () => void;
  onOpenGuide: () => void;
  onCloseGuide: () => void;
}

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing DOM element #${id}`);
  return node as T;
}

export class ReactorUI {
  private actions: UIActions;

  private hudPurity = el<HTMLElement>('hud-purity');
  private hudPurityBar = el<HTMLElement>('hud-purity-bar');
  private hudTemp = el<HTMLElement>('hud-temp');
  private hudPressure = el<HTMLElement>('hud-pressure');
  private hudYield = el<HTMLElement>('hud-yield');
  private hudScore = el<HTMLElement>('hud-score');
  private shiftBadge = el<HTMLElement>('shift-badge');

  private sliderInflow = el<HTMLInputElement>('slider-inflow');
  private sliderOutflow = el<HTMLInputElement>('slider-outflow');
  private sliderCatalyst = el<HTMLInputElement>('slider-catalyst');
  private sliderCoolant = el<HTMLInputElement>('slider-coolant');

  private valInflow = el<HTMLElement>('val-inflow');
  private valOutflow = el<HTMLElement>('val-outflow');
  private valCatalyst = el<HTMLElement>('val-catalyst');
  private valCoolant = el<HTMLElement>('val-coolant');
  private subResidence = el<HTMLElement>('sub-residence');

  private rowInflow = el<HTMLElement>('ctrl-row-inflow');
  private rowOutflow = el<HTMLElement>('ctrl-row-outflow');
  private rowCatalyst = el<HTMLElement>('ctrl-row-catalyst');
  private rowCoolant = el<HTMLElement>('ctrl-row-coolant');

  private btnVent = el<HTMLButtonElement>('btn-vent');
  private ventLabel = el<HTMLElement>('vent-label');
  private btnFlush = el<HTMLButtonElement>('btn-flush');
  private flushLabel = el<HTMLElement>('flush-label');

  private btnMute = el<HTMLButtonElement>('btn-mute');
  private btnPause = el<HTMLButtonElement>('btn-pause');
  private btnGuide = el<HTMLButtonElement>('btn-guide');

  private titleOverlay = el<HTMLElement>('title-overlay');
  private titleHighScore = el<HTMLElement>('title-highscore');

  private tutBanner = el<HTMLElement>('tutorial-banner');
  private tutStepBadge = el<HTMLElement>('tut-step-badge');
  private tutTitle = el<HTMLElement>('tut-title');
  private tutBody = el<HTMLElement>('tut-body');
  private tutGoal = el<HTMLElement>('tut-goal');
  private btnTutNext = el<HTMLButtonElement>('btn-tut-next');

  private statusBanner = el<HTMLElement>('status-banner');

  private conceptModal = el<HTMLElement>('concept-modal');
  private conceptTag = el<HTMLElement>('concept-tag');
  private conceptTitle = el<HTMLElement>('concept-title');
  private conceptBody = el<HTMLElement>('concept-body');
  private conceptRealWorld = el<HTMLElement>('concept-realworld');

  private guideModal = el<HTMLElement>('guide-modal');
  private glossaryList = el<HTMLElement>('glossary-list');

  private gameoverModal = el<HTMLElement>('gameover-modal');
  private gameoverTitle = el<HTMLElement>('gameover-title');
  private gameoverReason = el<HTMLElement>('gameover-reason');
  private gameoverTip = el<HTMLElement>('gameover-tip');
  private debriefScore = el<HTMLElement>('debrief-score');
  private debriefBest = el<HTMLElement>('debrief-best');
  private debriefYield = el<HTMLElement>('debrief-yield');
  private debriefClogs = el<HTMLElement>('debrief-clogs');

  constructor(actions: UIActions) {
    this.actions = actions;
    this.bindEvents();
    this.populateGlossary();
  }

  private bindEvents(): void {
    el('btn-start-tutorial').addEventListener('click', () => this.actions.onStartShift(true));
    el('btn-start-free').addEventListener('click', () => this.actions.onStartShift(false));

    this.sliderInflow.addEventListener('input', () => {
      this.actions.onControlChange({ inflow: Number(this.sliderInflow.value) });
    });
    this.sliderOutflow.addEventListener('input', () => {
      this.actions.onControlChange({ outflow: Number(this.sliderOutflow.value) });
    });
    this.sliderCatalyst.addEventListener('input', () => {
      this.actions.onControlChange({ catalystTemp: Number(this.sliderCatalyst.value) });
    });
    this.sliderCoolant.addEventListener('input', () => {
      this.actions.onControlChange({ coolantFlow: Number(this.sliderCoolant.value) });
    });

    this.btnVent.addEventListener('click', () => this.actions.onToggleVent());
    this.btnFlush.addEventListener('click', () => this.actions.onFlushPump());

    this.btnMute.addEventListener('click', () => this.actions.onToggleMute());
    this.btnPause.addEventListener('click', () => this.actions.onTogglePause());
    this.btnGuide.addEventListener('click', () => this.actions.onOpenGuide());

    el('btn-tut-skip').addEventListener('click', () => this.actions.onTutorialSkip());
    this.btnTutNext.addEventListener('click', () => this.actions.onTutorialNext());

    el('btn-concept-ok').addEventListener('click', () => this.actions.onConceptDismiss());
    el('btn-guide-close').addEventListener('click', () => this.actions.onCloseGuide());

    el('btn-gameover-restart').addEventListener('click', () => this.actions.onStartShift(false));
    el('btn-gameover-tutorial').addEventListener('click', () => this.actions.onStartShift(true));
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = '';
    (Object.keys(CONCEPTS) as ConceptId[]).forEach((id) => {
      const c = CONCEPTS[id];
      const item = document.createElement('div');
      item.className = 'glossary-item';
      item.innerHTML = `<h4>${c.title}</h4><p>${c.shortDef}</p>`;
      this.glossaryList.appendChild(item);
    });
  }

  syncSlidersFromState(controls: ControlSettings): void {
    this.sliderInflow.value = String(Math.round(controls.inflow));
    this.sliderOutflow.value = String(Math.round(controls.outflow));
    this.sliderCatalyst.value = String(Math.round(controls.catalystTemp));
    this.sliderCoolant.value = String(Math.round(controls.coolantFlow));
  }

  showConcept(id: ConceptId): void {
    const c = CONCEPTS[id];
    this.conceptTag.textContent = c.tag;
    this.conceptTitle.textContent = c.title;
    this.conceptBody.textContent = c.body;
    this.conceptRealWorld.textContent = c.realWorld;
    this.conceptModal.classList.add('visible');
  }

  hideConcept(): void {
    this.conceptModal.classList.remove('visible');
  }

  setGuideVisible(visible: boolean): void {
    this.guideModal.classList.toggle('visible', visible);
  }

  updateMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Muted' : 'SFX On';
    this.btnMute.classList.toggle('active', !muted);
  }

  render(state: ReactorState): void {
    // Title & Game Over overlays
    const hudLayer = document.getElementById('hud-layer');
    if (hudLayer) hudLayer.classList.toggle('hud-hidden', state.screen === 'title');
    this.titleOverlay.classList.toggle('visible', state.screen === 'title');
    this.titleHighScore.textContent = `Best Score: ${state.highScore.toLocaleString()}`;

    const isGameOver = state.screen === 'gameover';
    this.gameoverModal.classList.toggle('visible', isGameOver);
    if (isGameOver) {
      this.gameoverTitle.textContent = state.shutdownCause || 'Emergency SCRAM Shutdown';
      this.gameoverReason.textContent = `Reactor shut down at ${Math.round(state.coreTemp)}°C and ${state.pressure.toFixed(1)} bar to protect the facility.`;
      this.gameoverTip.textContent = state.shutdownTip;
      this.debriefScore.textContent = state.score.toLocaleString();
      this.debriefBest.textContent = state.highScore.toLocaleString();
      this.debriefYield.textContent = `${Math.round(state.yieldKg)} kg`;
      this.debriefClogs.textContent = String(state.clogsStabilized);
    }

    // Top Telemetry HUD
    this.hudPurity.textContent = `${state.purity.toFixed(1)}%`;
    this.hudPurity.className = `stat-value ${state.purity >= 98 ? 'good' : state.purity >= 94 ? 'warn' : ''}`;
    this.hudPurityBar.style.width = `${Math.min(100, Math.max(0, state.purity))}%`;

    this.hudTemp.textContent = `${Math.round(state.coreTemp)}°C`;
    this.hudTemp.className = `stat-value ${state.coreTemp >= 225 ? 'danger' : state.coreTemp >= 205 ? 'warn' : 'good'}`;

    this.hudPressure.textContent = `${state.pressure.toFixed(1)} bar`;
    this.hudPressure.className = `stat-value ${state.pressure >= 8.8 ? 'danger' : state.pressure >= 7.2 ? 'warn' : ''}`;

    this.hudYield.textContent = `${Math.round(state.yieldKg)} kg`;
    this.hudScore.textContent = state.score.toLocaleString();
    this.shiftBadge.textContent = state.tutorialActive ? 'TUTORIAL' : `SHIFT ${state.shiftStage}`;
    this.btnPause.textContent = state.paused ? 'Resume' : 'Pause';

    // Control Readouts
    this.valInflow.textContent = `${Math.round(state.controls.inflow)} L/min`;
    this.valOutflow.textContent = `${Math.round(state.controls.outflow)} L/min`;
    this.valCatalyst.textContent = `${Math.round(state.controls.catalystTemp)} °C`;
    this.valCoolant.textContent = `${Math.round(state.controls.coolantFlow)}%`;
    this.subResidence.textContent = `Residence Time: ${state.residenceTime.toFixed(1)} min`;

    // Lever States
    this.btnVent.classList.toggle('vent-active', state.controls.ventOpen);
    this.ventLabel.textContent = state.controls.ventOpen ? 'CLOSE VENT' : 'PULL VENT LEVER';

    this.btnFlush.classList.toggle('urgent', state.clogActive);
    if (state.clogActive) {
      const pct = Math.round(state.clogFlushProgress * 100);
      this.flushLabel.textContent = pct > 0 ? `FLUSHING ${pct}%` : 'FLUSH CLOG NOW!';
    } else {
      this.flushLabel.textContent = 'PUMP CLEAR';
    }

    // Tutorial Banner & Control Highlights
    const showTut = state.screen === 'playing' && state.tutorialActive && state.tutorialStep < TUTORIAL_STEPS.length;
    this.tutBanner.classList.toggle('visible', showTut);

    this.rowInflow.classList.remove('highlight');
    this.rowOutflow.classList.remove('highlight');
    this.rowCatalyst.classList.remove('highlight');
    this.rowCoolant.classList.remove('highlight');

    if (showTut) {
      const step = TUTORIAL_STEPS[state.tutorialStep];
      this.tutStepBadge.textContent = `STEP ${state.tutorialStep + 1} / ${TUTORIAL_STEPS.length}`;
      this.tutTitle.textContent = step.title;
      this.tutBody.textContent = step.body;
      const done = step.checkComplete(state);
      this.tutGoal.textContent = done ? `✓ Completed! Advancing...` : step.goalText;
      this.tutGoal.classList.toggle('done', done);

      if (step.highlightControl === 'inflow') this.rowInflow.classList.add('highlight');
      if (step.highlightControl === 'outflow') this.rowOutflow.classList.add('highlight');
      if (step.highlightControl === 'catalyst') this.rowCatalyst.classList.add('highlight');
      if (step.highlightControl === 'coolant') this.rowCoolant.classList.add('highlight');
    }

    // Status Banner (Clog Alert or Purity Surge)
    if (state.screen === 'playing' && state.clogActive) {
      this.statusBanner.textContent = '⚠ COOLANT PUMP CLOGGED — PULL VENT LEVER & FLUSH PUMP!';
      this.statusBanner.className = 'visible alert';
    } else if (state.screen === 'playing' && state.coreTemp >= 220) {
      this.statusBanner.textContent = '⚠ EXOTHERMIC OVERHEAT — BOOST COOLING OR VENT STEAM!';
      this.statusBanner.className = 'visible alert';
    } else if (state.screen === 'playing' && state.surgeTimer > 0) {
      this.statusBanner.textContent = `★ STABILIZATION SURGE! +1.8% PURITY & 2× GRADE-A YIELD (${Math.ceil(state.surgeTimer)}s)`;
      this.statusBanner.className = 'visible surge';
    } else {
      this.statusBanner.className = '';
    }
  }
}
