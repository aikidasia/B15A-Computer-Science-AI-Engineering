import { CONCEPTS, GLOSSARY_ORDER, TUTORIAL_STEPS } from '../concepts';
import { LEVELS } from '../levels';
import { ConceptId, GameStateSnapshot, ToolType } from '../types';

export interface HudCallbacks {
  onStartGame: () => void;
  onSelectLevel: (index: number) => void;
  onTogglePlay: () => void;
  onStepOnce: () => void;
  onResetQ: () => void;
  onSetSpeed: (speed: number) => void;
  onSetEpsilon: (eps: number) => void;
  onSetGamma: (gamma: number) => void;
  onSelectTool: (tool: ToolType) => void;
  onToggleMute: () => void;
  onTutorialStartSim: () => void;
  onModalPause: (paused: boolean) => void;
}

export class HudController {
  private cb: HudCallbacks;

  private titleOverlay: HTMLElement;
  private uiLayer: HTMLElement;
  private levelPills: HTMLElement;
  private statEpisode: HTMLElement;
  private statDeliveries: HTMLElement;
  private statSteps: HTMLElement;
  private statMastery: HTMLElement;
  private objectiveStrip: HTMLElement;
  private statusToast: HTMLElement;

  private btnPlayPause: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private speedLabel: HTMLElement;
  private speedButtons: NodeListOf<HTMLButtonElement>;

  private sliderEpsilon: HTMLInputElement;
  private valEpsilon: HTMLElement;
  private sliderGamma: HTMLInputElement;
  private valGamma: HTMLElement;

  private toolButtons: NodeListOf<HTMLButtonElement>;
  private budgetBreadcrumb: HTMLElement;
  private budgetCaution: HTMLElement;

  private tutorialCard: HTMLElement;
  private tutStepBadge: HTMLElement;
  private tutTitle: HTMLElement;
  private tutBody: HTMLElement;
  private tutPrev: HTMLButtonElement;
  private tutNext: HTMLButtonElement;

  private modalBackdrop: HTMLElement;
  private modalContent: HTMLElement;

  private tutorialStep = 0;
  private tutorialActive = false;
  private toastTimer: number | null = null;

  constructor(callbacks: HudCallbacks) {
    this.cb = callbacks;

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.uiLayer = document.getElementById('ui-layer')!;
    this.levelPills = document.getElementById('level-pills')!;
    this.statEpisode = document.getElementById('stat-episode')!;
    this.statDeliveries = document.getElementById('stat-deliveries')!;
    this.statSteps = document.getElementById('stat-steps')!;
    this.statMastery = document.getElementById('stat-mastery')!;
    this.objectiveStrip = document.getElementById('objective-strip')!;
    this.statusToast = document.getElementById('status-toast')!;

    this.btnPlayPause = document.getElementById('btn-play-pause') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.speedLabel = document.getElementById('speed-label')!;
    this.speedButtons = document.querySelectorAll('.btn-speed');

    this.sliderEpsilon = document.getElementById('slider-epsilon') as HTMLInputElement;
    this.valEpsilon = document.getElementById('val-epsilon')!;
    this.sliderGamma = document.getElementById('slider-gamma') as HTMLInputElement;
    this.valGamma = document.getElementById('val-gamma')!;

    this.toolButtons = document.querySelectorAll('.btn-tool');
    this.budgetBreadcrumb = document.getElementById('budget-breadcrumb')!;
    this.budgetCaution = document.getElementById('budget-caution')!;

    this.tutorialCard = document.getElementById('tutorial-card')!;
    this.tutStepBadge = document.getElementById('tut-step-badge')!;
    this.tutTitle = document.getElementById('tut-title')!;
    this.tutBody = document.getElementById('tut-body')!;
    this.tutPrev = document.getElementById('tut-prev') as HTMLButtonElement;
    this.tutNext = document.getElementById('tut-next') as HTMLButtonElement;

    this.modalBackdrop = document.getElementById('modal-backdrop')!;
    this.modalContent = document.getElementById('modal-content')!;

    this.bindEvents();
  }

  private bindEvents(): void {
    const startBtn = document.getElementById('btn-start-game')!;
    startBtn.addEventListener('click', () => this.cb.onStartGame());

    this.btnPlayPause.addEventListener('click', () => this.cb.onTogglePlay());
    document.getElementById('btn-step')!.addEventListener('click', () => this.cb.onStepOnce());
    document.getElementById('btn-reset-q')!.addEventListener('click', () => this.cb.onResetQ());
    this.btnMute.addEventListener('click', () => this.cb.onToggleMute());
    document.getElementById('btn-glossary')!.addEventListener('click', () => this.openGlossary());

    this.speedButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const sp = Number(btn.dataset.speed || 1);
        this.cb.onSetSpeed(sp);
      });
    });

    this.sliderEpsilon.addEventListener('input', () => {
      const eps = Number(this.sliderEpsilon.value) / 100;
      this.cb.onSetEpsilon(eps);
    });

    this.sliderGamma.addEventListener('input', () => {
      const g = Number(this.sliderGamma.value) / 100;
      this.cb.onSetGamma(g);
    });

    this.toolButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const tool = (btn.dataset.tool || 'breadcrumb') as ToolType;
        this.cb.onSelectTool(tool);
      });
    });

    document.getElementById('tut-skip')!.addEventListener('click', () => this.closeTutorial());
    this.tutPrev.addEventListener('click', () => {
      if (this.tutorialStep > 0) {
        this.tutorialStep--;
        this.renderTutorial();
      }
    });
    this.tutNext.addEventListener('click', () => {
      if (this.tutorialStep === 1) {
        this.cb.onTutorialStartSim();
      }
      if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
        this.tutorialStep++;
        this.renderTutorial();
      } else {
        this.closeTutorial();
      }
    });

    // Update touch-friendly copy on coarse pointers
    if (window.matchMedia?.('(pointer: coarse)').matches) {
      const tip = document.getElementById('palette-tip');
      if (tip) tip.textContent = 'Tap any empty floor tile to place or remove rewards.';
    }
  }

  public showGameplay(): void {
    this.titleOverlay.classList.add('hidden');
    this.uiLayer.classList.remove('hidden');
  }

  public startTutorial(): void {
    this.tutorialStep = 0;
    this.tutorialActive = true;
    this.tutorialCard.classList.remove('hidden');
    this.objectiveStrip.classList.add('hidden');
    this.renderTutorial();
  }

  public closeTutorial(): void {
    this.tutorialActive = false;
    this.tutorialCard.classList.add('hidden');
    this.objectiveStrip.classList.remove('hidden');
  }

  private renderTutorial(): void {
    const step = TUTORIAL_STEPS[this.tutorialStep];
    this.tutStepBadge.textContent = `STEP ${this.tutorialStep + 1} OF ${TUTORIAL_STEPS.length}`;
    this.tutTitle.textContent = step.title;
    this.tutBody.textContent = step.body;
    this.tutPrev.style.visibility = this.tutorialStep === 0 ? 'hidden' : 'visible';
    this.tutNext.textContent =
      this.tutorialStep === TUTORIAL_STEPS.length - 1 ? 'Start Experimenting!' : 'Next';
  }

  public showToast(msg: string, variant: 'warn' | 'good' | 'danger' = 'warn', durationMs = 4500): void {
    this.statusToast.textContent = msg;
    this.statusToast.className = variant;
    this.statusToast.classList.remove('hidden');
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.statusToast.classList.add('hidden');
    }, durationMs);
  }

  public showConceptModal(id: ConceptId): void {
    const c = CONCEPTS[id];
    if (!c) return;
    this.cb.onModalPause(true);
    this.modalContent.innerHTML = `
      <div class="modal-tag">${c.tag}</div>
      <h2 class="modal-title">${c.title}</h2>
      <p class="modal-body">${c.body}</p>
      <div class="modal-realworld"><strong>Real-World AI:</strong> ${c.realWorld.replace(/^Real-world connection:\s*/i, '')}</div>
      <div class="modal-actions">
        <button id="btn-modal-close" class="btn-sm-primary">Got it!</button>
      </div>
    `;
    this.modalBackdrop.classList.remove('hidden');
    document.getElementById('btn-modal-close')!.addEventListener('click', () => this.closeModal());
  }

  public showLevelCompleteModal(levelIndex: number, avgSteps: number | null, hasNext: boolean, onNext: () => void): void {
    const lvl = LEVELS[levelIndex];
    this.cb.onModalPause(true);
    this.modalContent.innerHTML = `
      <div class="modal-tag" style="color: var(--emerald); border-color: rgba(52,211,153,0.45); background: rgba(52,211,153,0.14);">Warehouse Mastered!</div>
      <h2 class="modal-title">${lvl.name} Converged!</h2>
      <p class="modal-body">
        Awesome training! Q-Bot learned a reliable, safe delivery policy averaging
        <strong>${avgSteps ?? lvl.targetSteps} steps</strong> per delivery.
      </p>
      <div class="modal-realworld">
        <strong>Real-World AI Connection:</strong> Just like real fulfillment center robots, your Q-Bot turned trial-and-error experience into a fast, repeatable policy!
      </div>
      <div class="modal-actions">
        <button id="btn-stay-lab" class="btn-ghost">Keep Experimenting</button>
        ${hasNext ? '<button id="btn-next-level" class="btn-sm-primary">Next Warehouse &rarr;</button>' : '<button id="btn-next-level" class="btn-sm-primary">Play Again</button>'}
      </div>
    `;
    this.modalBackdrop.classList.remove('hidden');
    document.getElementById('btn-stay-lab')!.addEventListener('click', () => this.closeModal());
    document.getElementById('btn-next-level')!.addEventListener('click', () => {
      this.closeModal();
      onNext();
    });
  }

  public openGlossary(): void {
    this.cb.onModalPause(true);
    const itemsHtml = GLOSSARY_ORDER.map((id) => {
      const c = CONCEPTS[id];
      return `
        <div class="glossary-item">
          <h4>${c.title}</h4>
          <p>${c.body}</p>
        </div>
      `;
    }).join('');

    this.modalContent.innerHTML = `
      <div class="modal-tag">K-12 AI Trainer Guide</div>
      <h2 class="modal-title">Reinforcement Learning Glossary</h2>
      ${itemsHtml}
      <div class="modal-actions">
        <button id="btn-modal-close" class="btn-sm-primary">Back to Lab</button>
      </div>
    `;
    this.modalBackdrop.classList.remove('hidden');
    document.getElementById('btn-modal-close')!.addEventListener('click', () => this.closeModal());
  }

  public closeModal(): void {
    this.modalBackdrop.classList.add('hidden');
    this.cb.onModalPause(false);
  }

  public isModalOpen(): boolean {
    return !this.modalBackdrop.classList.contains('hidden');
  }

  public sync(state: GameStateSnapshot, isMuted: boolean): void {
    // Level pills
    if (this.levelPills.childElementCount !== LEVELS.length) {
      this.levelPills.innerHTML = '';
      LEVELS.forEach((lvl, idx) => {
        const btn = document.createElement('button');
        btn.className = 'level-pill';
        btn.dataset.idx = String(idx);
        btn.addEventListener('click', () => this.cb.onSelectLevel(idx));
        this.levelPills.appendChild(btn);
      });
    }

    Array.from(this.levelPills.children).forEach((el, idx) => {
      const btn = el as HTMLButtonElement;
      const completed = state.completedLevels.includes(idx);
      btn.textContent = completed ? `L${idx + 1} ✓` : `L${idx + 1}`;
      btn.title = LEVELS[idx].name;
      btn.classList.toggle('active', idx === state.levelIndex);
      btn.classList.toggle('completed', completed);
    });

    this.statEpisode.textContent = String(state.episode);
    this.statDeliveries.textContent = String(state.deliveries);
    this.statSteps.textContent = state.avgSteps !== null ? String(state.avgSteps) : '--';
    this.statMastery.textContent = `${state.masteryCount}/${state.requiredMastery}`;
    this.statMastery.className = `stat-val ${state.masteryCount >= state.requiredMastery ? 'good' : 'warn'}`;

    const lvl = LEVELS[state.levelIndex];
    this.objectiveStrip.innerHTML = `<strong>Level ${lvl.id}: ${lvl.name}</strong> — ${lvl.objectiveText}`;

    // Play/Pause
    this.btnPlayPause.textContent = state.running ? 'Pause' : 'Play';
    this.btnPlayPause.className = `btn-sim ${state.running ? 'play-active' : 'paused-cta'}`;

    // Speed
    this.speedLabel.textContent = `${state.speed}x`;
    this.speedButtons.forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.speed) === state.speed);
    });

    // Sliders
    const epsPct = Math.round(state.epsilon * 100);
    if (Number(this.sliderEpsilon.value) !== epsPct) {
      this.sliderEpsilon.value = String(epsPct);
    }
    this.valEpsilon.textContent = `${epsPct}%`;

    const gammaInt = Math.round(state.gamma * 100);
    if (Number(this.sliderGamma.value) !== gammaInt) {
      this.sliderGamma.value = String(gammaInt);
    }
    this.valGamma.textContent = state.gamma.toFixed(2);

    // Tools
    this.budgetBreadcrumb.textContent = `${state.breadcrumbsLeft} left`;
    this.budgetCaution.textContent = `${state.cautionsLeft} left`;
    this.toolButtons.forEach((btn) => {
      const t = btn.dataset.tool as ToolType;
      btn.classList.remove('active-breadcrumb', 'active-caution', 'active-erase');
      if (t === state.activeTool) {
        btn.classList.add(`active-${t}`);
      }
    });

    this.btnMute.textContent = isMuted ? 'Muted' : 'SFX On';

    // Hide tutorial card if modal is open so they never overlap
    if (this.tutorialActive) {
      this.tutorialCard.classList.toggle('hidden', this.isModalOpen());
    }
  }
}
