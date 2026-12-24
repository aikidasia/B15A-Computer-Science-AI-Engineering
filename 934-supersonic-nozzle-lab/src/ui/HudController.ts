import {
  CORE_ORDER,
  CORE_SPECS,
  GLOSSARY_ITEMS,
  NOZZLE_ORDER,
  NOZZLE_SPECS,
  REGIME_ORDER,
  REGIME_SPECS,
  TUTORIAL_STEPS,
} from '../data/propulsionData';
import {
  ConceptCard,
  CoreId,
  GameStateSnapshot,
  NozzleId,
  RegimeId,
  TestResult,
  TriviaQuestion,
} from '../types';

export interface HudCallbacks {
  onStartLab(): void;
  onSelectRegime(id: RegimeId): void;
  onMountCore(id: CoreId): void;
  onMountNozzle(id: NozzleId): void;
  onSetRatio(ratio: number): void;
  onIgniteToggle(): void;
  onSkipTutorial(): void;
  onToggleMute(): boolean;
  onOpenTrivia(): void;
  onTriviaAnswered(correct: boolean): void;
  onDragState(kind: 'core' | 'nozzle' | null): void;
  getRigDropBounds(): { x: number; y: number; w: number; h: number } | null;
  playClick(): void;
}

export class HudController {
  private cb: HudCallbacks;

  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStartLab = document.getElementById('btn-start-lab') as HTMLButtonElement;
  private uiRoot = document.getElementById('ui-root')!;
  private regimeTabsEl = document.getElementById('regime-tabs')!;
  private coreCardsEl = document.getElementById('core-cards')!;
  private nozzleCardsEl = document.getElementById('nozzle-cards')!;

  private valPressure = document.getElementById('val-pressure')!;
  private valIsp = document.getElementById('val-isp')!;
  private valTwr = document.getElementById('val-twr')!;
  private valEff = document.getElementById('val-eff')!;
  private valScore = document.getElementById('val-score')!;
  private boostBadge = document.getElementById('boost-badge')!;

  private plumeStatusPill = document.getElementById('plume-status-pill')!;
  private tutorialBanner = document.getElementById('tutorial-banner')!;
  private tutStepTag = document.getElementById('tut-step-tag')!;
  private tutTitle = document.getElementById('tut-title')!;
  private tutBody = document.getElementById('tut-body')!;
  private btnSkipTutorial = document.getElementById('btn-skip-tutorial') as HTMLButtonElement;

  private expansionSlider = document.getElementById('expansion-slider') as HTMLInputElement;
  private valRatio = document.getElementById('val-ratio')!;
  private sliderTargetHint = document.getElementById('slider-target-hint')!;
  private btnIgnite = document.getElementById('btn-ignite') as HTMLButtonElement;
  private btnTrivia = document.getElementById('btn-trivia') as HTMLButtonElement;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private dragGhost = document.getElementById('drag-ghost')!;
  private dragGhostImg = document.getElementById('drag-ghost-img') as HTMLImageElement;
  private dragGhostLabel = document.getElementById('drag-ghost-label')!;

  private modalBackdrop = document.getElementById('modal-backdrop')!;
  private modalContent = document.getElementById('modal-content')!;

  private activeDrag: {
    kind: 'core' | 'nozzle';
    id: CoreId | NozzleId;
    startX: number;
    startY: number;
    moved: boolean;
  } | null = null;

  private modalOpen = false;
  private isTouch = false;

  constructor(callbacks: HudCallbacks) {
    this.cb = callbacks;
    this.isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.buildStaticCards();
    this.bindEvents();
  }

  public isModalOpen(): boolean {
    return this.modalOpen;
  }

  private buildStaticCards(): void {
    // Update touch/desktop hints
    const hintText = this.isTouch ? 'Tap or drag' : 'Drag or click';
    const coreHint = document.getElementById('wb-core-hint');
    const nozzleHint = document.getElementById('wb-nozzle-hint');
    if (coreHint) coreHint.textContent = hintText;
    if (nozzleHint) nozzleHint.textContent = hintText;

    // Build Core Cards
    this.coreCardsEl.innerHTML = '';
    for (const id of CORE_ORDER) {
      const spec = CORE_SPECS[id];
      const card = document.createElement('div');
      card.className = 'part-card';
      card.dataset.partKind = 'core';
      card.dataset.partId = id;
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.innerHTML = `
        <img class="part-thumb ${spec.flipX ? 'flip-x' : ''}" src="${spec.spriteUrl}" alt="${spec.shortName}" />
        <div class="part-name">${spec.shortName}</div>
        <div class="part-meta">${spec.needsAir ? `Bypass ${spec.bypassRatio}` : 'Space • LOX'}</div>
      `;
      this.attachPartDragAndClick(card, 'core', id, spec.spriteUrl, spec.shortName, spec.flipX);
      this.coreCardsEl.appendChild(card);
    }

    // Build Nozzle Cards
    this.nozzleCardsEl.innerHTML = '';
    for (const id of NOZZLE_ORDER) {
      const spec = NOZZLE_SPECS[id];
      const card = document.createElement('div');
      card.className = 'part-card';
      card.dataset.partKind = 'nozzle';
      card.dataset.partId = id;
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.innerHTML = `
        <img class="part-thumb" src="${spec.spriteUrl}" alt="${spec.shortName}" />
        <div class="part-name">${spec.shortName}</div>
        <div class="part-meta">&epsilon; ${spec.defaultRatio}:1</div>
      `;
      this.attachPartDragAndClick(card, 'nozzle', id, spec.spriteUrl, spec.shortName, false);
      this.nozzleCardsEl.appendChild(card);
    }
  }

  private attachPartDragAndClick(
    el: HTMLElement,
    kind: 'core' | 'nozzle',
    id: CoreId | NozzleId,
    imgUrl: string,
    label: string,
    flipX: boolean
  ): void {
    el.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      ev.preventDefault();
      this.activeDrag = {
        kind,
        id,
        startX: ev.clientX,
        startY: ev.clientY,
        moved: false,
      };
      this.dragGhostImg.src = imgUrl;
      this.dragGhostImg.style.transform = flipX ? 'scaleX(-1)' : 'none';
      this.dragGhostLabel.textContent = label;
    });

    el.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        if (kind === 'core') this.cb.onMountCore(id as CoreId);
        else this.cb.onMountNozzle(id as NozzleId);
      }
    });
  }

  private bindEvents(): void {
    this.btnStartLab.addEventListener('click', () => {
      this.cb.onStartLab();
    });

    this.expansionSlider.addEventListener('input', () => {
      const val = parseFloat(this.expansionSlider.value);
      this.cb.onSetRatio(val);
    });

    this.btnIgnite.addEventListener('click', () => {
      this.cb.onIgniteToggle();
    });

    this.btnSkipTutorial.addEventListener('click', () => {
      this.cb.playClick();
      this.cb.onSkipTutorial();
    });

    this.btnTrivia.addEventListener('click', () => {
      this.cb.playClick();
      this.cb.onOpenTrivia();
    });

    this.btnGlossary.addEventListener('click', () => {
      this.cb.playClick();
      this.showGlossaryModal();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.btnMute.textContent = muted ? 'Muted' : 'SFX On';
    });

    // Global pointer move/up for smooth drag-and-drop onto test rig
    window.addEventListener('pointermove', (ev) => {
      if (!this.activeDrag) return;
      const dx = ev.clientX - this.activeDrag.startX;
      const dy = ev.clientY - this.activeDrag.startY;
      if (!this.activeDrag.moved && Math.hypot(dx, dy) > 10) {
        this.activeDrag.moved = true;
        this.dragGhost.classList.remove('hidden');
        this.cb.onDragState(this.activeDrag.kind);
      }
      if (this.activeDrag.moved) {
        this.dragGhost.style.left = `${ev.clientX}px`;
        this.dragGhost.style.top = `${ev.clientY}px`;
      }
    });

    window.addEventListener('pointerup', (ev) => {
      if (!this.activeDrag) return;
      const drag = this.activeDrag;
      this.activeDrag = null;
      this.dragGhost.classList.add('hidden');
      this.cb.onDragState(null);

      // Either a clean tap/click OR dropped over the test rig area mounts the part!
      let shouldMount = !drag.moved;
      if (drag.moved) {
        const bounds = this.cb.getRigDropBounds();
        if (
          !bounds ||
          (ev.clientX >= bounds.x &&
            ev.clientX <= bounds.x + bounds.w &&
            ev.clientY >= bounds.y &&
            ev.clientY <= bounds.y + bounds.h)
        ) {
          shouldMount = true;
        }
      }

      if (shouldMount) {
        if (drag.kind === 'core') this.cb.onMountCore(drag.id as CoreId);
        else this.cb.onMountNozzle(drag.id as NozzleId);
      }
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && this.modalOpen) {
        this.closeModal();
      }
    });
  }

  public syncMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Muted' : 'SFX On';
  }

  public render(state: GameStateSnapshot): void {
    // Title vs Playing visibility
    if (state.screen === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.uiRoot.classList.add('hidden');
      return;
    }

    this.titleOverlay.classList.add('hidden');
    this.uiRoot.classList.remove('hidden');

    // Regime Tabs
    this.regimeTabsEl.innerHTML = '';
    for (const rid of REGIME_ORDER) {
      const spec = REGIME_SPECS[rid];
      const unlocked = state.unlockedRegimes.includes(rid);
      const best = state.bestScores[rid] || 0;
      const btn = document.createElement('button');
      btn.className = `regime-tab ${state.regime === rid ? 'active' : ''} ${unlocked ? '' : 'locked'}`;
      const badge = best >= 85 ? '★' : best >= 65 ? '◆' : unlocked ? '' : '🔒';
      btn.innerHTML = `<span>${spec.shortName}</span>${badge ? `<span class="regime-star">${badge}</span>` : ''}`;
      btn.title = unlocked ? `${spec.name} (${spec.altitudeLabel})` : 'Certify previous altitude to unlock';
      btn.addEventListener('click', () => {
        if (!unlocked) return;
        this.cb.playClick();
        this.cb.onSelectRegime(rid);
      });
      this.regimeTabsEl.appendChild(btn);
    }

    // Telemetry Readouts
    const t = state.telemetry;
    this.valPressure.textContent = `${t.ambientPressureAtm.toFixed(2)} atm`;
    this.valIsp.textContent = t.isp > 0 ? `${t.isp} s` : '—';
    this.valTwr.textContent = t.twr > 0 ? `${t.twr.toFixed(1)}` : '—';
    this.valEff.textContent = t.efficiencyPct > 0 ? `${t.efficiencyPct}%` : '—';
    this.valScore.textContent = `${state.score}`;

    this.valEff.className = `gauge-value ${
      t.efficiencyPct >= 82 ? 'good' : t.efficiencyPct >= 55 ? 'warn' : t.efficiencyPct > 0 ? 'bad' : ''
    }`;
    this.valIsp.className = `gauge-value ${state.ispBoostActive ? 'good' : ''}`;

    if (state.ispBoostActive) {
      this.boostBadge.classList.remove('hidden');
    } else {
      this.boostBadge.classList.add('hidden');
    }

    // Status Banner
    if (state.isFiring) {
      const pct = Math.round(state.burnProgress * 100);
      this.plumeStatusPill.textContent = `${t.statusHeadline} • ${pct}%`;
    } else {
      this.plumeStatusPill.textContent = t.statusHeadline;
    }

    this.plumeStatusPill.className =
      t.plumeMode === 'matched'
        ? 'matched'
        : t.plumeMode === 'severe_over_expanded' || t.plumeMode === 'flameout'
        ? 'danger'
        : t.plumeMode === 'over_expanded' || t.plumeMode === 'under_expanded'
        ? 'warn'
        : '';

    // Tutorial Banner & Highlights
    const activeTut = state.tutorialStep >= 0 && state.tutorialStep < TUTORIAL_STEPS.length
      ? TUTORIAL_STEPS[state.tutorialStep]
      : null;

    if (activeTut) {
      this.tutorialBanner.classList.remove('hidden');
      this.tutStepTag.textContent = `TUTORIAL STEP ${activeTut.stepNumber} OF ${TUTORIAL_STEPS.length}`;
      this.tutTitle.textContent = activeTut.title;
      this.tutBody.textContent = activeTut.body;
    } else {
      this.tutorialBanner.classList.add('hidden');
    }

    // Update Card Selection & Tutorial Pulse
    this.coreCardsEl.querySelectorAll<HTMLElement>('.part-card').forEach((el) => {
      const id = el.dataset.partId as CoreId;
      el.classList.toggle('selected', state.coreId === id);
      el.classList.toggle('tutorial-pulse', activeTut?.highlightTarget === 'core' && id === 'turbofan');
    });
    this.nozzleCardsEl.querySelectorAll<HTMLElement>('.part-card').forEach((el) => {
      const id = el.dataset.partId as NozzleId;
      el.classList.toggle('selected', state.nozzleId === id);
      el.classList.toggle('tutorial-pulse', activeTut?.highlightTarget === 'nozzle' && id === 'narrow');
    });

    // Slider & Ignite button
    if (document.activeElement !== this.expansionSlider) {
      this.expansionSlider.value = String(state.expansionRatio);
    }
    this.valRatio.textContent = `${state.expansionRatio.toFixed(1)} : 1`;
    const regSpec = REGIME_SPECS[state.regime];
    this.sliderTargetHint.textContent = `Target: ~${regSpec.idealRatioCenter}:1`;

    const readyToFire = Boolean(state.coreId && state.nozzleId);
    this.btnIgnite.disabled = !readyToFire;
    this.btnIgnite.classList.toggle('firing', state.isFiring);
    this.btnIgnite.classList.toggle(
      'tutorial-pulse',
      activeTut?.highlightTarget === 'ignite' && readyToFire && !state.isFiring
    );
    this.btnIgnite.textContent = state.isFiring ? 'Abort Burn' : 'Ignite Test';
  }

  public showConceptModal(card: ConceptCard, onClose?: () => void): void {
    this.modalOpen = true;
    this.modalBackdrop.classList.remove('hidden');
    this.modalContent.innerHTML = `
      <div class="modal-kicker">${card.kicker}</div>
      <h2 class="modal-title">${card.title}</h2>
      <p class="modal-body">${card.body}</p>
      <div class="modal-callout"><strong>In Plain English:</strong> ${card.plainExample}</div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="btn-primary">Got It!</button>
      </div>
    `;
    document.getElementById('modal-ok-btn')?.addEventListener('click', () => {
      this.cb.playClick();
      this.closeModal();
      onClose?.();
    });
  }

  public showTriviaModal(q: TriviaQuestion): void {
    this.modalOpen = true;
    this.modalBackdrop.classList.remove('hidden');
    const optionsHtml = q.options
      .map(
        (opt, idx) =>
          `<button class="trivia-opt" data-idx="${idx}">${String.fromCharCode(65 + idx)}. ${opt}</button>`
      )
      .join('');

    this.modalContent.innerHTML = `
      <div class="modal-kicker">ENGINEERING TRIVIA • +15% ISP BOOST</div>
      <h2 class="modal-title">${q.topic}</h2>
      <p class="modal-body">${q.question}</p>
      <div class="trivia-options" id="trivia-opts">${optionsHtml}</div>
      <div id="trivia-feedback" class="modal-callout hidden"></div>
      <div class="modal-actions">
        <button id="trivia-close-btn" class="btn-secondary">Close</button>
      </div>
    `;

    const opts = this.modalContent.querySelectorAll<HTMLButtonElement>('.trivia-opt');
    const fb = document.getElementById('trivia-feedback')!;
    const closeBtn = document.getElementById('trivia-close-btn') as HTMLButtonElement;

    opts.forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = Number(btn.dataset.idx);
        const correct = chosen === q.correctIndex;
        opts.forEach((b, i) => {
          b.disabled = true;
          if (i === q.correctIndex) b.classList.add('correct');
          else if (i === chosen && !correct) b.classList.add('wrong');
        });
        fb.classList.remove('hidden');
        fb.innerHTML = correct
          ? `<strong>+15% Isp Boost Activated!</strong> ${q.explanation}`
          : `<strong>Good try!</strong> ${q.explanation}`;
        closeBtn.textContent = 'Continue to Lab';
        closeBtn.className = 'btn-primary';
        this.cb.onTriviaAnswered(correct);
      });
    });

    closeBtn.addEventListener('click', () => {
      this.cb.playClick();
      this.closeModal();
    });
  }

  public showResultsModal(result: TestResult, onNextRegime?: (id: RegimeId) => void): void {
    this.modalOpen = true;
    this.modalBackdrop.classList.remove('hidden');
    const regName = REGIME_SPECS[result.regimeId].name;
    const gradeColor =
      result.grade === 'GOLD'
        ? '#34F5A4'
        : result.grade === 'SILVER'
        ? '#38E8FF'
        : result.grade === 'BRONZE'
        ? '#FFB347'
        : '#FF5A6E';

    const nextBtnHtml = result.unlockedNextRegime
      ? `<button id="res-next-btn" class="btn-primary">Advance to ${REGIME_SPECS[result.unlockedNextRegime].shortName}</button>`
      : '';

    this.modalContent.innerHTML = `
      <div class="modal-kicker">STATIC TEST FIRING COMPLETE • ${regName}</div>
      <h2 class="modal-title" style="color:${gradeColor}">${result.grade} CERTIFICATION — ${result.score}/100</h2>
      <p class="modal-body">${result.feedback}</p>
      <div class="results-grid">
        <div class="result-stat">
          <div class="gauge-label">Specific Impulse</div>
          <div class="gauge-value">${result.isp} s</div>
        </div>
        <div class="result-stat">
          <div class="gauge-label">Thrust-to-Weight</div>
          <div class="gauge-value">${result.twr.toFixed(1)}</div>
        </div>
        <div class="result-stat">
          <div class="gauge-label">Nozzle Efficiency</div>
          <div class="gauge-value">${result.efficiencyPct}%</div>
        </div>
        <div class="result-stat">
          <div class="gauge-label">Plume Status</div>
          <div class="gauge-value" style="font-size:12px">${result.plumeMode.replace(/_/g, ' ').toUpperCase()}</div>
        </div>
      </div>
      <div class="modal-actions">
        <button id="res-trivia-btn" class="btn-secondary">Trivia Boost (+15% Isp)</button>
        <button id="res-retry-btn" class="btn-secondary">Tune &amp; Retest</button>
        ${nextBtnHtml}
      </div>
    `;

    document.getElementById('res-retry-btn')?.addEventListener('click', () => {
      this.cb.playClick();
      this.closeModal();
    });

    document.getElementById('res-trivia-btn')?.addEventListener('click', () => {
      this.cb.playClick();
      this.closeModal();
      this.cb.onOpenTrivia();
    });

    document.getElementById('res-next-btn')?.addEventListener('click', () => {
      this.cb.playClick();
      this.closeModal();
      if (result.unlockedNextRegime) {
        onNextRegime?.(result.unlockedNextRegime);
      }
    });
  }

  public showGlossaryModal(): void {
    this.modalOpen = true;
    this.modalBackdrop.classList.remove('hidden');
    const listHtml = GLOSSARY_ITEMS.map(
      (item) => `
      <div class="glossary-item">
        <div class="glossary-term">${item.term}</div>
        <div class="glossary-def">${item.def}</div>
      </div>
    `
    ).join('');

    this.modalContent.innerHTML = `
      <div class="modal-kicker">K–12 PROPULSION FIELD GUIDE</div>
      <h2 class="modal-title">Aerospace Terms in Plain English</h2>
      <div>${listHtml}</div>
      <div class="modal-actions">
        <button id="glossary-close-btn" class="btn-primary">Back to Lab</button>
      </div>
    `;
    document.getElementById('glossary-close-btn')?.addEventListener('click', () => {
      this.cb.playClick();
      this.closeModal();
    });
  }

  public closeModal(): void {
    this.modalOpen = false;
    this.modalBackdrop.classList.add('hidden');
  }
}
