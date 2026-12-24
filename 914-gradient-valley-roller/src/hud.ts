import { CONCEPT_ORDER, CONCEPTS } from './concepts';
import { LEVELS } from './levels';
import { OptimizerSimulation } from './simulation';
import { ConceptKey, RunSummary, SaveData, TutorialStage } from './types';

export interface HudCallbacks {
  onStartGame: (levelId: number) => void;
  onResetRun: () => void;
  onHaltTraining: () => void;
  onToggleMute: () => boolean;
  onParamChange: (key: 'learningRate' | 'momentum' | 'regularization', value: number) => void;
  onClickSound: () => void;
  onModalToggle: (open: boolean) => void;
}

export class HudController {
  private sim: OptimizerSimulation;
  private cb: HudCallbacks;
  private saveData: SaveData;

  private titleOverlay: HTMLElement;
  private titleLevels: HTMLElement;
  private uiRoot: HTMLElement;
  private hudLevelName: HTMLElement;
  private hudScenario: HTMLElement;
  private hudTarget: HTMLElement;
  private hudEpoch: HTMLElement;
  private checkpointBanner: HTMLElement;
  private tutorialPill: HTMLElement;
  private tutorialStepBadge: HTMLElement;
  private tutorialPillText: HTMLElement;

  private chartCanvas: HTMLCanvasElement;
  private chartCtx: CanvasRenderingContext2D | null;
  private valTrainLoss: HTMLElement;
  private valValLoss: HTMLElement;
  private readoutValWrap: HTMLElement;

  private sliderLr: HTMLInputElement;
  private sliderMom: HTMLInputElement;
  private sliderReg: HTMLInputElement;
  private readoutLr: HTMLElement;
  private readoutMom: HTMLElement;
  private readoutReg: HTMLElement;
  private groupLr: HTMLElement;
  private groupMom: HTMLElement;
  private groupReg: HTMLElement;

  private btnHalt: HTMLButtonElement;
  private btnReset: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private modalBackdrop: HTMLElement;
  private modalCard: HTMLElement;

  constructor(sim: OptimizerSimulation, saveData: SaveData, cb: HudCallbacks) {
    this.sim = sim;
    this.saveData = saveData;
    this.cb = cb;

    this.titleOverlay = this.el('title-overlay');
    this.titleLevels = this.el('title-levels');
    this.uiRoot = this.el('ui-root');
    this.hudLevelName = this.el('hud-level-name');
    this.hudScenario = this.el('hud-scenario');
    this.hudTarget = this.el('hud-target');
    this.hudEpoch = this.el('hud-epoch');
    this.checkpointBanner = this.el('checkpoint-banner');
    this.tutorialPill = this.el('tutorial-pill');
    this.tutorialStepBadge = this.el('tutorial-step-badge');
    this.tutorialPillText = this.el('tutorial-pill-text');

    this.chartCanvas = this.el('loss-chart-canvas') as HTMLCanvasElement;
    this.chartCtx = this.chartCanvas.getContext('2d');
    this.valTrainLoss = this.el('val-train-loss');
    this.valValLoss = this.el('val-val-loss');
    this.readoutValWrap = this.el('readout-val-wrap');

    this.sliderLr = this.el('slider-lr') as HTMLInputElement;
    this.sliderMom = this.el('slider-mom') as HTMLInputElement;
    this.sliderReg = this.el('slider-reg') as HTMLInputElement;
    this.readoutLr = this.el('readout-lr');
    this.readoutMom = this.el('readout-mom');
    this.readoutReg = this.el('readout-reg');
    this.groupLr = this.el('group-lr');
    this.groupMom = this.el('group-mom');
    this.groupReg = this.el('group-reg');

    this.btnHalt = this.el('btn-halt') as HTMLButtonElement;
    this.btnReset = this.el('btn-reset') as HTMLButtonElement;
    this.btnMute = this.el('btn-mute') as HTMLButtonElement;
    this.modalBackdrop = this.el('modal-backdrop');
    this.modalCard = this.el('modal-card');

    this.bindEvents();
    this.renderTitleLevels();
  }

  private el(id: string): HTMLElement {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing HUD element #${id}`);
    return node;
  }

  private bindEvents(): void {
    const startBtn = this.el('btn-start');
    startBtn.addEventListener('click', () => {
      this.cb.onClickSound();
      const firstLevel = this.saveData.tutorialCompleted ? 1 : 0;
      this.cb.onStartGame(firstLevel);
    });

    this.sliderLr.addEventListener('input', () => {
      const val = parseFloat(this.sliderLr.value);
      this.readoutLr.textContent = val.toFixed(2);
      this.cb.onParamChange('learningRate', val);
    });

    this.sliderMom.addEventListener('input', () => {
      const val = parseFloat(this.sliderMom.value);
      this.readoutMom.textContent = val.toFixed(2);
      this.cb.onParamChange('momentum', val);
    });

    this.sliderReg.addEventListener('input', () => {
      const val = parseFloat(this.sliderReg.value);
      this.readoutReg.textContent = val.toFixed(2);
      this.cb.onParamChange('regularization', val);
    });

    this.btnHalt.addEventListener('click', () => {
      this.cb.onHaltTraining();
    });

    this.btnReset.addEventListener('click', () => {
      this.cb.onClickSound();
      this.cb.onResetRun();
    });

    this.el('btn-glossary').addEventListener('click', () => {
      this.cb.onClickSound();
      this.openGlossaryModal();
    });

    this.el('btn-levels').addEventListener('click', () => {
      this.cb.onClickSound();
      this.openLevelSelectModal();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.btnMute.textContent = muted ? 'MUTE' : 'SFX';
    });
  }

  updateSaveData(saveData: SaveData): void {
    this.saveData = saveData;
    this.renderTitleLevels();
  }

  setMutedLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'MUTE' : 'SFX';
  }

  renderTitleLevels(): void {
    this.titleLevels.innerHTML = '';
    for (const lvl of LEVELS) {
      const rec = this.saveData.records[lvl.id];
      const starsStr = rec ? '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) : '';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-pill';
      btn.innerHTML = `<span>${lvl.shortName}</span>${starsStr ? `<span class="stars">${starsStr}</span>` : ''}`;
      btn.addEventListener('click', () => {
        this.cb.onClickSound();
        this.cb.onStartGame(lvl.id);
      });
      this.titleLevels.appendChild(btn);
    }
  }

  showTitle(): void {
    this.closeModal();
    this.titleOverlay.classList.remove('hidden');
    this.uiRoot.classList.add('hidden');
    this.renderTitleLevels();
  }

  showGameplay(): void {
    this.titleOverlay.classList.add('hidden');
    this.uiRoot.classList.remove('hidden');
    this.syncLevelHeader();
    this.syncSlidersFromSim();
    this.updateLiveHud();
  }

  syncLevelHeader(): void {
    const lvl = this.sim.level;
    this.hudLevelName.textContent = lvl.name;
    this.hudScenario.textContent = lvl.scenario;
    this.hudTarget.textContent = `<= ${lvl.targetLoss.toFixed(2)}`;
  }

  syncSlidersFromSim(): void {
    const p = this.sim.params;
    this.sliderLr.value = p.learningRate.toFixed(2);
    this.sliderMom.value = p.momentum.toFixed(2);
    this.sliderReg.value = p.regularization.toFixed(2);
    this.readoutLr.textContent = p.learningRate.toFixed(2);
    this.readoutMom.textContent = p.momentum.toFixed(2);
    this.readoutReg.textContent = p.regularization.toFixed(2);
  }

  updateTutorialBanner(stage: TutorialStage): void {
    this.groupLr.classList.remove('highlight');
    this.groupMom.classList.remove('highlight');
    this.groupReg.classList.remove('highlight');

    if (stage === 'none' || stage === 'done') {
      this.tutorialPill.classList.add('hidden');
      return;
    }

    this.tutorialPill.classList.remove('hidden');
    if (stage === 'bounce_watch') {
      this.tutorialStepBadge.textContent = 'STEP 1/3';
      this.tutorialPillText.textContent = 'Watch how a huge Learning Rate (0.88) bounces wildly off the walls!';
    } else if (stage === 'bounce_fix') {
      this.tutorialStepBadge.textContent = 'STEP 1/3';
      this.tutorialPillText.textContent = 'Slide Learning Rate down below 0.40 to stop the wild bouncing.';
      this.groupLr.classList.add('highlight');
    } else if (stage === 'momentum_watch') {
      this.tutorialStepBadge.textContent = 'STEP 2/3';
      this.tutorialPillText.textContent = 'Watch high Momentum (0.92) carry the orb past the valley up the far slope!';
    } else if (stage === 'momentum_fix') {
      this.tutorialStepBadge.textContent = 'STEP 2/3';
      this.tutorialPillText.textContent = 'Lower Momentum below 0.65 so the orb settles into the emerald valley.';
      this.groupMom.classList.add('highlight');
    } else if (stage === 'overfit_watch') {
      this.tutorialStepBadge.textContent = 'STEP 3/3';
      this.tutorialPillText.textContent = 'Watch the Loss Chart! When Validation Loss rises & fog rolls in, hit HALT TRAINING!';
    }
  }

  updateLiveHud(): void {
    this.hudEpoch.textContent = String(this.sim.epoch);
    this.valTrainLoss.textContent = this.sim.trainLoss.toFixed(2);
    this.valValLoss.textContent = this.sim.valLoss.toFixed(2);

    if (this.sim.checkpointAlert) {
      this.checkpointBanner.classList.remove('hidden');
      this.btnHalt.classList.add('urgent');
      this.btnHalt.textContent = 'HALT NOW!';
      this.readoutValWrap.classList.add('danger');
    } else {
      this.checkpointBanner.classList.add('hidden');
      this.btnHalt.classList.remove('urgent');
      this.btnHalt.textContent = 'Halt Training';
      this.readoutValWrap.classList.remove('danger');
    }

    this.drawLossChart();
  }

  private drawLossChart(): void {
    const ctx = this.chartCtx;
    if (!ctx) return;
    const w = this.chartCanvas.width;
    const h = this.chartCanvas.height;

    ctx.clearRect(0, 0, w, h);

    const padL = 26;
    const padR = 8;
    const padT = 10;
    const padB = 14;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    // Subtle horizontal grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (const yFrac of [0.25, 0.5, 0.75]) {
      const y = padT + plotH * yFrac;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
    }

    // Target loss line (emerald dashed)
    const targetY = padT + plotH * (1 - Math.min(1, this.sim.level.targetLoss));
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, targetY);
    ctx.lineTo(w - padR, targetY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Y-axis mini labels
    ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
    ctx.font = 'bold 9px "Space Mono", monospace';
    ctx.fillText('1.0', 2, padT + 6);
    ctx.fillText('0.0', 2, padT + plotH + 3);

    const hist = this.sim.history;
    if (hist.length < 2) return;

    const toX = (i: number) => padL + (i / Math.max(1, hist.length - 1)) * plotW;
    const toY = (val: number) => padT + plotH * (1 - Math.max(0, Math.min(1, val)));

    // Shade overfitting gap if val > train + 0.06
    ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
    ctx.beginPath();
    for (let i = 0; i < hist.length; i++) {
      const x = toX(i);
      const y = toY(hist[i].val);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let i = hist.length - 1; i >= 0; i--) {
      ctx.lineTo(toX(i), toY(hist[i].train));
    }
    ctx.closePath();
    ctx.fill();

    // Training loss curve (cyan solid)
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < hist.length; i++) {
      const x = toX(i);
      const y = toY(hist[i].train);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Validation loss curve (amber, turning coral when overfitting)
    ctx.strokeStyle = this.sim.checkpointAlert ? '#fb7185' : '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < hist.length; i++) {
      const x = toX(i);
      const y = toY(hist[i].val);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Mark Sweet Spot (minimum validation loss point)
    let bestIdx = 0;
    for (let i = 1; i < hist.length; i++) {
      if (hist[i].val < hist[bestIdx].val) bestIdx = i;
    }
    const bx = toX(bestIdx);
    const by = toY(hist[bestIdx].val);
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  openConceptModal(key: ConceptKey, onClose?: () => void): void {
    const c = CONCEPTS[key];
    if (!c) return;

    this.modalCard.innerHTML = `
      <div class="modal-tag">${c.tag}</div>
      <h2 class="modal-title">${c.title}</h2>
      <p class="modal-body">${c.body}</p>
      <div class="modal-tip"><strong>Lab Tip:</strong> ${c.tip}</div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="btn-primary" type="button">GOT IT</button>
      </div>
    `;
    this.openModal();
    this.el('modal-ok-btn').addEventListener('click', () => {
      this.cb.onClickSound();
      this.closeModal();
      onClose?.();
    });
  }

  openRunSummaryModal(summary: RunSummary): void {
    const lvl = LEVELS.find((l) => l.id === summary.levelId) ?? LEVELS[0];
    const nextLvl = LEVELS.find((l) => l.id === summary.levelId + 1);
    const starsText = '★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars);
    const tagText = summary.passed ? 'MODEL SAVED' : 'TRY AGAIN';
    const heading = summary.passed ? `${lvl.name} Complete!` : 'Training Needs Tuning';

    this.modalCard.innerHTML = `
      <div class="modal-tag">${tagText}</div>
      <h2 class="modal-title">${heading}</h2>
      <div class="modal-stars">${starsText}</div>
      <div class="summary-stats">
        <div class="summary-box">
          <div class="k">Validation Loss</div>
          <div class="v">${summary.finalValLoss.toFixed(2)}</div>
        </div>
        <div class="summary-box">
          <div class="k">Real-World Accuracy</div>
          <div class="v">${summary.accuracyPct}%</div>
        </div>
      </div>
      <p class="modal-body">${summary.feedback}</p>
      <div class="modal-actions">
        <button id="summary-retry" class="btn-secondary" type="button">Retry Level</button>
        ${nextLvl && summary.passed ? `<button id="summary-next" class="btn-primary" type="button">Next: ${nextLvl.shortName}</button>` : ''}
        ${!nextLvl && summary.passed ? `<button id="summary-home" class="btn-primary" type="button">All Levels</button>` : ''}
      </div>
    `;
    this.openModal();

    this.el('summary-retry').addEventListener('click', () => {
      this.cb.onClickSound();
      this.closeModal();
      this.cb.onResetRun();
    });

    const nextBtn = document.getElementById('summary-next');
    if (nextBtn && nextLvl) {
      nextBtn.addEventListener('click', () => {
        this.cb.onClickSound();
        this.closeModal();
        this.cb.onStartGame(nextLvl.id);
      });
    }

    const homeBtn = document.getElementById('summary-home');
    if (homeBtn) {
      homeBtn.addEventListener('click', () => {
        this.cb.onClickSound();
        this.closeModal();
        this.openLevelSelectModal();
      });
    }
  }

  openGlossaryModal(): void {
    const itemsHtml = CONCEPT_ORDER.map((key) => {
      const c = CONCEPTS[key];
      return `
        <div class="glossary-item">
          <div class="glossary-term">${c.title}</div>
          <div class="glossary-def">${c.body}</div>
        </div>
      `;
    }).join('');

    this.modalCard.innerHTML = `
      <div class="modal-tag">K-12 AI VOCABULARY</div>
      <h2 class="modal-title">Optimizer Field Guide</h2>
      <div>${itemsHtml}</div>
      <div class="modal-actions" style="margin-top: 14px;">
        <button id="modal-close-glossary" class="btn-primary" type="button">RESUME</button>
      </div>
    `;
    this.openModal();
    this.el('modal-close-glossary').addEventListener('click', () => {
      this.cb.onClickSound();
      this.closeModal();
    });
  }

  openLevelSelectModal(): void {
    const listHtml = LEVELS.map((lvl) => {
      const rec = this.saveData.records[lvl.id];
      const stars = rec ? '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) : '☆☆☆';
      return `
        <button type="button" class="btn-secondary" data-lvl-id="${lvl.id}" style="width:100%; justify-content:space-between; margin-bottom:8px;">
          <span>${lvl.shortName} — ${lvl.name}</span>
          <span style="color:#fbbf24;">${stars}</span>
        </button>
      `;
    }).join('');

    this.modalCard.innerHTML = `
      <div class="modal-tag">LOSS LANDSCAPES</div>
      <h2 class="modal-title">Select Training Map</h2>
      <div>${listHtml}</div>
      <div class="modal-actions" style="margin-top: 10px;">
        <button id="modal-close-levels" class="btn-secondary" type="button">Close</button>
      </div>
    `;
    this.openModal();

    this.modalCard.querySelectorAll<HTMLButtonElement>('[data-lvl-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onClickSound();
        const id = Number(btn.dataset.lvlId);
        this.closeModal();
        this.cb.onStartGame(id);
      });
    });

    this.el('modal-close-levels').addEventListener('click', () => {
      this.cb.onClickSound();
      this.closeModal();
    });
  }

  private openModal(): void {
    this.modalBackdrop.classList.remove('hidden');
    this.uiRoot.classList.add('hidden');
    this.cb.onModalToggle(true);
  }

  closeModal(): void {
    if (!this.modalBackdrop.classList.contains('hidden')) {
      this.modalBackdrop.classList.add('hidden');
      if (this.sim.screen !== 'title') {
        this.uiRoot.classList.remove('hidden');
      }
      this.cb.onModalToggle(false);
    }
  }
}
