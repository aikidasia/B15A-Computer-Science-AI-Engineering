import { GLOSSARY_TERMS } from './curriculum';
import type { ConceptCard, TelemetryFlags } from './types';

export interface UiCallbacks {
  onStart: () => void;
  onResetBoard: () => void;
  onToggleMute: () => boolean;
  onConceptDismiss: () => void;
  onCatchOverflow: () => void;
  onSubmitTelemetry: () => void;
  onReplayAll: () => void;
}

export class UiController {
  private callbacks: UiCallbacks;
  private toastTimer: number | null = null;
  private conceptOpen = false;

  // Cached DOM refs
  private uiLayer = document.getElementById('ui-layer')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private titleSaveNote = document.getElementById('title-save-note')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private hudStage = document.getElementById('hud-stage')!;
  private hudStageName = document.getElementById('hud-stage-name')!;
  private hudScore = document.getElementById('hud-score')!;
  private timerPill = document.getElementById('timer-pill')!;
  private hudTimer = document.getElementById('hud-timer')!;

  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private telemetryOrbitPct = document.getElementById('telemetry-orbit-pct')!;
  private rocketAltFill = document.getElementById('rocket-alt-fill')!;
  private rocketStageTag = document.getElementById('rocket-stage-tag')!;
  private rocketImg = document.getElementById('rocket-sprite-img') as HTMLImageElement;

  private telGoal = document.getElementById('tel-goal')!;
  private telA = document.getElementById('tel-a')!;
  private telB = document.getElementById('tel-b')!;
  private telOut = document.getElementById('tel-out')!;

  private flagZ = document.getElementById('flag-z')!;
  private flagN = document.getElementById('flag-n')!;
  private flagC = document.getElementById('flag-c')!;
  private flagV = document.getElementById('flag-v')!;

  private tooltipStep = document.getElementById('tooltip-step')!;
  private tooltipText = document.getElementById('tooltip-text')!;
  private btnCatchOvf = document.getElementById('btn-catch-ovf') as HTMLButtonElement;
  private btnSubmitCalc = document.getElementById('btn-submit-calc') as HTMLButtonElement;

  private conceptModal = document.getElementById('concept-modal')!;
  private conceptEyebrow = document.getElementById('concept-eyebrow')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptBox = document.getElementById('concept-box')!;
  private btnConceptOk = document.getElementById('btn-concept-ok') as HTMLButtonElement;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;
  private btnGlossaryClose = document.getElementById('btn-glossary-close') as HTMLButtonElement;

  private victoryModal = document.getElementById('victory-modal')!;
  private victoryEyebrow = document.getElementById('victory-eyebrow')!;
  private victoryTitle = document.getElementById('victory-title')!;
  private victoryBody = document.getElementById('victory-body')!;
  private victoryStats = document.getElementById('victory-stats')!;
  private btnVictoryNext = document.getElementById('btn-victory-next') as HTMLButtonElement;

  private toastBanner = document.getElementById('toast-banner')!;

  constructor(callbacks: UiCallbacks) {
    this.callbacks = callbacks;
    this.populateGlossary();
    this.bindEvents();
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = GLOSSARY_TERMS.map(
      (item) => `
        <div class="glossary-item">
          <div class="glossary-term">${item.term}</div>
          <div class="glossary-def">${item.definition}</div>
        </div>
      `
    ).join('');
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.callbacks.onStart();
    });

    this.btnReset.addEventListener('click', () => {
      this.callbacks.onResetBoard();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.setMuteLabel(muted);
    });

    this.btnGlossary.addEventListener('click', () => {
      this.glossaryModal.classList.remove('hidden');
    });

    this.btnGlossaryClose.addEventListener('click', () => {
      this.glossaryModal.classList.add('hidden');
    });

    this.btnConceptOk.addEventListener('click', () => {
      this.hideConcept();
      this.callbacks.onConceptDismiss();
    });

    this.btnCatchOvf.addEventListener('click', () => {
      this.callbacks.onCatchOverflow();
    });

    this.btnSubmitCalc.addEventListener('click', () => {
      this.callbacks.onSubmitTelemetry();
    });

    this.btnVictoryNext.addEventListener('click', () => {
      this.victoryModal.classList.add('hidden');
      this.callbacks.onReplayAll();
    });

    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        if (!this.titleOverlay.classList.contains('hidden')) {
          ev.preventDefault();
          this.callbacks.onStart();
        } else if (this.conceptOpen) {
          ev.preventDefault();
          this.hideConcept();
          this.callbacks.onConceptDismiss();
        }
      } else if (ev.key === 'Escape') {
        this.glossaryModal.classList.add('hidden');
      }
    });
  }

  setSaveNote(highestStage: number, highScore: number): void {
    if (highestStage > 1 || highScore > 0) {
      this.titleSaveNote.textContent = `BEST RECORD: STAGE ${highestStage}/6 • HIGH SCORE ${highScore}`;
      this.titleSaveNote.style.display = 'block';
    }
  }

  setMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Muted' : 'SFX On';
  }

  hideTitle(): void {
    this.titleOverlay.classList.add('hidden');
  }

  showTitle(): void {
    this.titleOverlay.classList.remove('hidden');
  }

  showConcept(card: ConceptCard): void {
    this.conceptOpen = true;
    this.conceptEyebrow.textContent = card.eyebrow;
    this.conceptTitle.textContent = card.title;
    this.conceptBody.textContent = card.body;
    this.conceptBox.innerHTML = card.exampleHtml;
    this.btnConceptOk.textContent = card.ctaLabel ?? 'GOT IT — WIRE IT UP';
    this.conceptModal.classList.remove('hidden');
  }

  hideConcept(): void {
    this.conceptOpen = false;
    this.conceptModal.classList.add('hidden');
  }

  isModalBlocking(): boolean {
    return (
      !this.titleOverlay.classList.contains('hidden') ||
      this.conceptOpen ||
      !this.glossaryModal.classList.contains('hidden') ||
      !this.victoryModal.classList.contains('hidden')
    );
  }

  updateTopHud(stage: number, totalStages: number, stageName: string, score: number): void {
    this.hudStage.textContent = `${stage}/${totalStages}`;
    this.hudStageName.textContent = stageName;
    this.hudScore.textContent = String(score);
  }

  updateTimer(secondsLeft: number, visible: boolean): void {
    this.timerPill.style.display = visible ? 'flex' : 'none';
    if (!visible) return;
    const s = Math.max(0, Math.ceil(secondsLeft));
    this.hudTimer.textContent = `${s}s`;
    this.hudTimer.className = 'hud-val ' + (s <= 15 ? 'danger' : s <= 35 ? 'amber' : 'emerald');
  }

  updateTelemetry(opts: {
    orbitPercent: number;
    rocketStageLabel: string;
    goalText: string;
    aText: string;
    bText: string;
    outText: string;
    flags: TelemetryFlags;
  }): void {
    this.telemetryOrbitPct.textContent = `${opts.orbitPercent}%`;
    this.rocketAltFill.style.height = `${Math.max(8, Math.min(100, opts.orbitPercent))}%`;
    this.rocketStageTag.textContent = opts.rocketStageLabel;

    // Move rocket vertically along the track
    const liftPx = Math.round((opts.orbitPercent / 100) * 42);
    this.rocketImg.style.transform = `translateY(-${liftPx}px)`;

    this.telGoal.textContent = opts.goalText;
    this.telA.textContent = opts.aText;
    this.telB.textContent = opts.bText;
    this.telOut.textContent = opts.outText;

    this.flagZ.className = 'flag-led' + (opts.flags.zero ? ' active' : '');
    this.flagN.className = 'flag-led' + (opts.flags.negative ? ' active amber' : '');
    this.flagC.className = 'flag-led' + (opts.flags.carry ? ' active amber' : '');
    this.flagV.className = 'flag-led' + (opts.flags.overflow ? ' active warn' : '');
  }

  setTooltip(badge: string, text: string): void {
    this.tooltipStep.textContent = badge;
    this.tooltipText.textContent = text;
  }

  setActionButtons(showCatchOverflow: boolean, showSubmit: boolean, submitLabel = 'TRANSMIT TELEMETRY'): void {
    this.btnCatchOvf.style.display = showCatchOverflow ? 'inline-flex' : 'none';
    this.btnSubmitCalc.style.display = showSubmit ? 'inline-flex' : 'none';
    this.btnSubmitCalc.textContent = submitLabel;
  }

  showToast(message: string, kind: 'error' | 'success' | 'warn' = 'error', durationMs = 2400): void {
    this.toastBanner.textContent = message;
    this.toastBanner.className = 'show ' + (kind === 'error' ? '' : kind);
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastBanner.className = '';
      this.toastTimer = null;
    }, durationMs);
  }

  showVictory(score: number, highScore: number, completedAll: boolean): void {
    this.victoryEyebrow.textContent = completedAll ? 'ALL 6 ALU STAGES COMPLETE' : 'TELEMETRY TIMEOUT';
    this.victoryTitle.textContent = completedAll ? 'ORBITAL INSERTION ACHIEVED!' : 'LAUNCH ABORTED — RETRY';
    this.victoryBody.textContent = completedAll
      ? 'Outstanding engineering! You built a Half-Adder, Full-Adder, and 8-Bit Ripple-Carry ALU from raw logic gates, mastered Two\'s-Complement flags, rerouted backup power, and caught 8-bit overflow bugs in flight.'
      : 'The rocket telemetry countdown expired before the ALU calculation stabilized. Your hardware is intact — reset and launch again!';
    this.victoryStats.innerHTML =
      `<strong>MISSION SCORE:</strong> ${score}<br/>` +
      `<strong>BEST HIGH SCORE:</strong> ${Math.max(score, highScore)}<br/>` +
      `<strong>ALU STATUS:</strong> ${completedAll ? '8-BIT ORBITAL GRADE' : 'STANDBY FOR RETRY'}`;
    this.btnVictoryNext.textContent = completedAll ? 'FORGE AGAIN' : 'RETRY MISSION';
    this.victoryModal.classList.remove('hidden');
  }
}
