import EventEmitter from 'eventemitter3';
import { GLOSSARY, GLOSSARY_LIST } from '../data/glossary';
import { STAGES, TUTORIAL_STEPS } from '../data/levels';
import { ConceptPopupData, MeterUpdatePayload, SaveData, StageConfig } from '../types';

export interface UIEvents {
  startMission: () => void;
  selectStage: (stageIndex: number) => void;
  goHome: () => void;
  toggleMute: () => void;
  tutorialClosed: () => void;
  conceptClosed: () => void;
  nextStage: () => void;
  replayAll: () => void;
  uiClick: () => void;
}

export class UIManager extends EventEmitter<UIEvents> {
  private titleScreen = document.getElementById('title-screen') as HTMLDivElement;
  private titleLevelPills = document.getElementById('title-level-pills') as HTMLDivElement;
  private hudTop = document.getElementById('hud-top') as HTMLDivElement;
  private hudBottom = document.getElementById('hud-bottom') as HTMLDivElement;
  private hudLevelTag = document.getElementById('hud-level-tag') as HTMLSpanElement;
  private hudStageName = document.getElementById('hud-stage-name') as HTMLSpanElement;
  private hudScore = document.getElementById('hud-score') as HTMLSpanElement;
  private hudProgress = document.getElementById('hud-progress') as HTMLSpanElement;
  private hudObjectiveText = document.getElementById('hud-objective-text') as HTMLDivElement;
  private hudVocabRow = document.getElementById('hud-vocab-row') as HTMLDivElement;

  private meterCard = document.getElementById('meter-card') as HTMLDivElement;
  private meterLabel = document.getElementById('meter-label') as HTMLSpanElement;
  private meterValue = document.getElementById('meter-value') as HTMLSpanElement;
  private meterFill = document.getElementById('meter-fill') as HTMLDivElement;
  private meterStatus = document.getElementById('meter-status') as HTMLDivElement;

  private modalBackdrop = document.getElementById('modal-backdrop') as HTMLDivElement;
  private modalCard = document.getElementById('modal-card') as HTMLDivElement;
  private vocabPopover = document.getElementById('vocab-popover') as HTMLDivElement;
  private vocabPopTerm = document.getElementById('vocab-pop-term') as HTMLSpanElement;
  private vocabPopDef = document.getElementById('vocab-pop-def') as HTMLDivElement;
  private vocabPopEx = document.getElementById('vocab-pop-ex') as HTMLDivElement;
  private toastBanner = document.getElementById('toast-banner') as HTMLDivElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private toastTimer: number | null = null;
  private tutorialStepIndex = 0;
  private isTouch = false;
  private hudActive = false;

  constructor() {
    super();
    this.isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.bindStaticButtons();
  }

  private bindStaticButtons(): void {
    document.getElementById('btn-start')?.addEventListener('click', () => {
      this.emit('uiClick');
      this.emit('startMission');
    });

    document.getElementById('btn-title-glossary')?.addEventListener('click', () => {
      this.emit('uiClick');
      this.showGlossaryModal();
    });

    document.getElementById('btn-home')?.addEventListener('click', () => {
      this.emit('uiClick');
      this.hideVocabPopover();
      this.closeModal();
      this.emit('goHome');
    });

    document.getElementById('btn-glossary')?.addEventListener('click', () => {
      this.emit('uiClick');
      this.showGlossaryModal();
    });

    document.getElementById('btn-help')?.addEventListener('click', () => {
      this.emit('uiClick');
      this.showTutorial(0);
    });

    this.btnMute?.addEventListener('click', () => {
      this.emit('toggleMute');
    });

    document.getElementById('btn-close-vocab-pop')?.addEventListener('click', () => {
      this.emit('uiClick');
      this.hideVocabPopover();
    });

    this.modalBackdrop?.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop) {
        if (this.modalCard.dataset.kind === 'glossary') {
          this.closeModal();
        }
      }
    });

    window.addEventListener('keydown', (e) => {
      if (!this.isModalOpen()) return;
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        const kind = this.modalCard.dataset.kind;
        if (kind === 'tutorial') {
          e.preventDefault();
          this.closeModal();
          this.emit('tutorialClosed');
        } else if (kind === 'concept') {
          e.preventDefault();
          this.closeModal();
          this.emit('conceptClosed');
        } else if (kind === 'glossary') {
          e.preventDefault();
          this.closeModal();
        }
      }
    });
  }

  setMutedIcon(muted: boolean): void {
    if (this.btnMute) {
      this.btnMute.textContent = muted ? '🔇' : '🔊';
    }
  }

  showTitle(save: SaveData): void {
    this.hudActive = false;
    this.titleScreen.classList.remove('hidden');
    this.hudTop.classList.add('hidden');
    this.hudBottom.classList.add('hidden');
    this.hideVocabPopover();
    this.closeModal();
    this.renderLevelPills(save);
  }

  private renderLevelPills(save: SaveData): void {
    this.titleLevelPills.innerHTML = '';
    const groups = [
      { label: '1. Vector Map', stageIndex: 0 },
      { label: '2. Vector Math', stageIndex: 1 },
      { label: '3. Polysemy ("Bank")', stageIndex: 2 },
      { label: '4. Pronouns ("It")', stageIndex: 4 },
    ];
    for (const g of groups) {
      const btn = document.createElement('button');
      btn.className = 'level-pill';
      const done = save.completedStages.includes(STAGES[g.stageIndex].id);
      btn.textContent = `${done ? '★ ' : ''}${g.label}`;
      btn.addEventListener('click', () => {
        this.emit('uiClick');
        this.emit('selectStage', g.stageIndex);
      });
      this.titleLevelPills.appendChild(btn);
    }
  }

  showGameplayHud(stage: StageConfig, score: number, completed: number, total: number): void {
    this.hudActive = true;
    this.titleScreen.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    this.hudBottom.classList.remove('hidden');

    this.hudLevelTag.textContent = stage.badge;
    this.hudStageName.textContent = stage.title;
    this.hudScore.textContent = String(score);
    this.hudProgress.textContent = `${completed} / ${total}`;
    this.hudObjectiveText.textContent = this.isTouch
      ? stage.objectiveTouch
      : stage.objectiveDesktop;

    this.hudVocabRow.innerHTML = '';
    for (const vid of stage.vocabIds) {
      const entry = GLOSSARY[vid];
      if (!entry) continue;
      const chip = document.createElement('button');
      chip.className = 'vocab-chip';
      chip.textContent = `✦ ${entry.term}`;
      chip.title = `Learn what "${entry.term}" means`;
      chip.addEventListener('click', () => {
        this.emit('uiClick');
        this.showVocabPopover(vid);
      });
      this.hudVocabRow.appendChild(chip);
    }
  }

  updateScoreAndProgress(score: number, completed: number, total: number): void {
    this.hudScore.textContent = String(score);
    this.hudProgress.textContent = `${completed} / ${total}`;
  }

  updateMeter(payload: MeterUpdatePayload): void {
    this.meterLabel.textContent = payload.label;
    this.meterValue.textContent = payload.valueText;
    this.meterFill.style.width = `${Math.max(0, Math.min(100, payload.percent))}%`;
    this.meterStatus.textContent = payload.statusText;

    this.meterCard.classList.remove('alert-red', 'aligned-green');
    if (payload.state === 'alert') {
      this.meterCard.classList.add('alert-red');
      this.meterValue.style.color = '#ff7b96';
    } else if (payload.state === 'aligned') {
      this.meterCard.classList.add('aligned-green');
      this.meterValue.style.color = '#5cf2a8';
    } else {
      this.meterValue.style.color = '#5eeaff';
    }
  }

  showToast(message: string, durationMs = 2600): void {
    this.toastBanner.textContent = message;
    this.toastBanner.classList.remove('hidden');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastBanner.classList.add('hidden');
      this.toastTimer = null;
    }, durationMs);
  }

  showVocabPopover(vocabId: string): void {
    const entry = GLOSSARY[vocabId];
    if (!entry) return;
    this.vocabPopTerm.textContent = `✦ ${entry.term}`;
    this.vocabPopDef.textContent = entry.plainDefinition;
    this.vocabPopEx.textContent = entry.example;
    this.vocabPopover.classList.remove('hidden');
  }

  hideVocabPopover(): void {
    this.vocabPopover.classList.add('hidden');
  }

  showTutorial(stepIndex = 0): void {
    this.tutorialStepIndex = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, stepIndex));
    const step = TUTORIAL_STEPS[this.tutorialStepIndex];
    const isLast = this.tutorialStepIndex === TUTORIAL_STEPS.length - 1;

    this.modalCard.dataset.kind = 'tutorial';
    this.modalCard.innerHTML = `
      <div class="modal-header-row">
        <img class="guide-avatar" src="assets/sprites/linguist_guide.png" alt="NLP Linguist Guide" />
        <div>
          <div class="modal-kicker">${step.kicker}</div>
          <h2 class="modal-title">${step.title}</h2>
        </div>
      </div>
      <div class="modal-body">
        <p>${step.body}</p>
        <div class="real-world-box">💡 ${step.tip}</div>
        <div class="vocab-row" id="modal-vocab-row"></div>
      </div>
      <div class="modal-footer">
        <button id="tut-skip" class="btn btn-ghost">Skip Tutorial</button>
        <div class="step-dots">
          ${TUTORIAL_STEPS.map(
            (_, idx) => `<span class="step-dot ${idx === this.tutorialStepIndex ? 'active' : ''}"></span>`
          ).join('')}
        </div>
        <div style="display:flex;gap:8px;">
          ${this.tutorialStepIndex > 0 ? '<button id="tut-prev" class="btn btn-ghost">Back</button>' : ''}
          <button id="tut-next" class="btn btn-primary">${isLast ? 'Start Playing ✦' : 'Next →'}</button>
        </div>
      </div>
    `;

    this.mountModalVocabChips(step.vocabIds);
    this.openModalBackdrop();

    document.getElementById('tut-skip')?.addEventListener('click', () => {
      this.emit('uiClick');
      this.closeModal();
      this.emit('tutorialClosed');
    });
    document.getElementById('tut-prev')?.addEventListener('click', () => {
      this.emit('uiClick');
      this.showTutorial(this.tutorialStepIndex - 1);
    });
    document.getElementById('tut-next')?.addEventListener('click', () => {
      this.emit('uiClick');
      if (isLast) {
        this.closeModal();
        this.emit('tutorialClosed');
      } else {
        this.showTutorial(this.tutorialStepIndex + 1);
      }
    });
  }

  showConceptPopup(concept: ConceptPopupData): void {
    this.modalCard.dataset.kind = 'concept';
    this.modalCard.innerHTML = `
      <div class="modal-header-row">
        <img class="guide-avatar" src="assets/sprites/linguist_guide.png" alt="NLP Linguist Guide" />
        <div>
          <div class="modal-kicker">${concept.kicker}</div>
          <h2 class="modal-title">${concept.title}</h2>
        </div>
      </div>
      <div class="modal-body">
        ${concept.paragraphs.map((p) => `<p>${p}</p>`).join('')}
        <div class="real-world-box">🌐 ${concept.realWorldNote}</div>
        <div class="vocab-row" id="modal-vocab-row"></div>
      </div>
      <div class="modal-footer" style="justify-content:flex-end;">
        <button id="concept-continue" class="btn btn-primary">Got It! Let's Weave ✦</button>
      </div>
    `;

    this.mountModalVocabChips(concept.vocabIds);
    this.openModalBackdrop();

    document.getElementById('concept-continue')?.addEventListener('click', () => {
      this.emit('uiClick');
      this.closeModal();
      this.emit('conceptClosed');
    });
  }

  showStageComplete(stage: StageConfig, score: number, isFinalStage: boolean): void {
    this.modalCard.dataset.kind = 'complete';
    this.modalCard.innerHTML = `
      <div class="modal-header-row">
        <img class="guide-avatar" src="assets/sprites/linguist_guide.png" alt="NLP Linguist Guide" />
        <div>
          <div class="modal-kicker">${isFinalStage ? '✦ NLP LINGUIST-ENGINEER GRADUATION' : `${stage.badge} COMPLETE`}</div>
          <h2 class="modal-title">${isFinalStage ? 'All Attention Webs Illuminated!' : `${stage.title} Solved!`}</h2>
        </div>
      </div>
      <div class="modal-body">
        <p>${stage.completionSummary}</p>
        <div class="real-world-box">🌍 <strong>Real-World AI Connection:</strong> ${stage.realWorldConnection}</div>
        <p style="margin-top:12px;font-family:var(--font-display);font-size:17px;color:var(--gold);">
          Total Score: <strong>${score}</strong> ★★★
        </p>
      </div>
      <div class="modal-footer" style="justify-content:flex-end;">
        ${
          isFinalStage
            ? '<button id="btn-play-again" class="btn btn-gold">Play Again ✦</button><button id="btn-finish-home" class="btn">Main Menu</button>'
            : '<button id="btn-next-stage" class="btn btn-primary">Next Challenge →</button>'
        }
      </div>
    `;

    this.openModalBackdrop();

    document.getElementById('btn-next-stage')?.addEventListener('click', () => {
      this.emit('uiClick');
      this.closeModal();
      this.emit('nextStage');
    });
    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      this.emit('uiClick');
      this.closeModal();
      this.emit('replayAll');
    });
    document.getElementById('btn-finish-home')?.addEventListener('click', () => {
      this.emit('uiClick');
      this.closeModal();
      this.emit('goHome');
    });
  }

  showGlossaryModal(): void {
    this.modalCard.dataset.kind = 'glossary';
    this.modalCard.innerHTML = `
      <div class="modal-header-row" style="justify-content:space-between;">
        <div>
          <div class="modal-kicker">K-12 &amp; Parent Reference</div>
          <h2 class="modal-title">📖 AI &amp; NLP Vocabulary</h2>
        </div>
        <button id="glossary-close" class="btn btn-ghost">✕ Close</button>
      </div>
      <div class="glossary-list">
        ${GLOSSARY_LIST.map(
          (item) => `
          <div class="glossary-item">
            <div class="glossary-item-title">✦ ${item.term}</div>
            <div class="glossary-item-def">${item.plainDefinition}</div>
            <div class="glossary-item-ex">${item.example}</div>
          </div>
        `
        ).join('')}
      </div>
    `;

    this.openModalBackdrop();
    document.getElementById('glossary-close')?.addEventListener('click', () => {
      this.emit('uiClick');
      this.closeModal();
    });
  }

  private mountModalVocabChips(vocabIds: string[]): void {
    const row = document.getElementById('modal-vocab-row');
    if (!row) return;
    row.innerHTML = '';
    for (const vid of vocabIds) {
      const entry = GLOSSARY[vid];
      if (!entry) continue;
      const chip = document.createElement('button');
      chip.className = 'vocab-chip';
      chip.textContent = `✦ ${entry.term}`;
      chip.addEventListener('click', () => {
        this.emit('uiClick');
        this.showVocabPopover(vid);
      });
      row.appendChild(chip);
    }
  }

  private openModalBackdrop(): void {
    this.hudTop.classList.add('hidden');
    this.hudBottom.classList.add('hidden');
    this.modalBackdrop.classList.remove('hidden');
  }

  closeModal(): void {
    this.modalBackdrop.classList.add('hidden');
    this.modalCard.dataset.kind = '';
    if (this.hudActive) {
      this.hudTop.classList.remove('hidden');
      this.hudBottom.classList.remove('hidden');
    }
  }

  isModalOpen(): boolean {
    return !this.modalBackdrop.classList.contains('hidden');
  }
}
