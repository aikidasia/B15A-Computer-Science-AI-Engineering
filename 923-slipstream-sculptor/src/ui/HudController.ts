import { CHALLENGES, CONCEPT_CARDS, GLOSSARY_ENTRIES, TUTORIAL_STEPS } from '../data/challenges';
import { AeroMetrics, ChallengeConfig, ConceptCard, SaveData, StageId } from '../types';

export interface HudCallbacks {
  onStartGame: (stageId: StageId) => void;
  onResetShape: () => void;
  onToggleMute: () => boolean;
  onAoAChange: (deg: number) => void;
  onSpeedChange: (speedMs: number) => void;
  onConceptClosed: () => void;
  onGlossaryToggle: (open: boolean) => void;
  onShowTitle: () => void;
  onNextStage: () => void;
  onRetryStage: () => void;
  onTutorialSkip: () => void;
  onUiClick: () => void;
}

export class HudController {
  private cb: HudCallbacks;
  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private titleStageSelect = document.getElementById('title-stage-select')!;

  private hudOverlay = document.getElementById('hud-overlay')!;
  private hudStageKicker = document.getElementById('hud-stage-kicker')!;
  private hudStageTitle = document.getElementById('hud-stage-title')!;
  private hudObjective = document.getElementById('hud-objective')!;
  private hudTimer = document.getElementById('hud-timer')!;

  private stallBanner = document.getElementById('stall-banner')!;
  private gustBanner = document.getElementById('gust-banner')!;
  private tutorialBanner = document.getElementById('tutorial-banner')!;
  private tutStepTag = document.getElementById('tut-step-tag')!;
  private tutText = document.getElementById('tut-text')!;

  private hudCdTarget = document.getElementById('hud-cd-target')!;
  private hudCdVal = document.getElementById('hud-cd-val')!;
  private hudCdBar = document.getElementById('hud-cd-bar')!;
  private hudCdTick = document.getElementById('hud-cd-tick')!;

  private metricLiftBox = document.getElementById('metric-lift-box')!;
  private hudLdTarget = document.getElementById('hud-ld-target')!;
  private hudLdVal = document.getElementById('hud-ld-val')!;
  private hudLdBar = document.getElementById('hud-ld-bar')!;
  private hudLdTick = document.getElementById('hud-ld-tick')!;

  private hudReVal = document.getElementById('hud-re-val')!;
  private hudFlowPill = document.getElementById('hud-flow-pill')!;

  private controlAoaBox = document.getElementById('control-aoa-box')!;
  private hudAoaVal = document.getElementById('hud-aoa-val')!;
  private inputAoa = document.getElementById('input-aoa') as HTMLInputElement;

  private controlSpeedBox = document.getElementById('control-speed-box')!;
  private hudSpeedVal = document.getElementById('hud-speed-val')!;
  private inputSpeed = document.getElementById('input-speed') as HTMLInputElement;

  private holdProgressBox = document.getElementById('hold-progress-box')!;
  private holdBarFill = document.getElementById('hold-bar-fill')!;

  private conceptModal = document.getElementById('concept-modal')!;
  private conceptKicker = document.getElementById('concept-kicker')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptTip = document.getElementById('concept-tip')!;
  private conceptRealWorld = document.getElementById('concept-realworld')!;
  private btnConceptOk = document.getElementById('btn-concept-ok') as HTMLButtonElement;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;

  private resultModal = document.getElementById('result-modal')!;
  private resultKicker = document.getElementById('result-kicker')!;
  private resultTitle = document.getElementById('result-title')!;
  private resultBody = document.getElementById('result-body')!;
  private resultStats = document.getElementById('result-stats')!;
  private resultTakeaway = document.getElementById('result-takeaway')!;
  private btnResultNext = document.getElementById('btn-result-next') as HTMLButtonElement;

  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private selectedTitleStage: StageId = 'teardrop';
  private conceptQueue: ConceptCard[] = [];

  constructor(callbacks: HudCallbacks) {
    this.cb = callbacks;
    this.populateGlossary();
    this.bindEvents();
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = GLOSSARY_ENTRIES.map(
      (entry) => `
        <div class="glossary-item">
          <div class="glossary-term">${entry.term}</div>
          <div class="glossary-desc">${entry.desc}</div>
        </div>
      `
    ).join('');
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onStartGame(this.selectedTitleStage);
    });

    document.getElementById('btn-reset')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onResetShape();
    });

    document.getElementById('btn-stages')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onShowTitle();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.setMuteVisual(muted);
    });

    document.getElementById('btn-guide')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.hudOverlay.classList.add('hidden');
      this.glossaryModal.classList.remove('hidden');
      this.cb.onGlossaryToggle(true);
    });

    document.getElementById('btn-glossary-close')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.glossaryModal.classList.add('hidden');
      this.hudOverlay.classList.remove('hidden');
      this.cb.onGlossaryToggle(false);
    });

    this.btnConceptOk.addEventListener('click', () => {
      this.cb.onUiClick();
      this.advanceConceptModal();
    });

    document.getElementById('btn-tut-skip')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onTutorialSkip();
    });

    document.getElementById('btn-result-retry')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.resultModal.classList.add('hidden');
      this.cb.onRetryStage();
    });

    this.btnResultNext.addEventListener('click', () => {
      this.cb.onUiClick();
      this.resultModal.classList.add('hidden');
      this.cb.onNextStage();
    });

    this.inputAoa.addEventListener('input', () => {
      const v = parseFloat(this.inputAoa.value);
      this.cb.onAoAChange(v);
    });

    document.getElementById('btn-aoa-down')!.addEventListener('click', () => {
      this.cb.onUiClick();
      const v = Math.max(-4, parseFloat(this.inputAoa.value) - 1.5);
      this.inputAoa.value = String(v);
      this.cb.onAoAChange(v);
    });

    document.getElementById('btn-aoa-up')!.addEventListener('click', () => {
      this.cb.onUiClick();
      const v = Math.min(22, parseFloat(this.inputAoa.value) + 1.5);
      this.inputAoa.value = String(v);
      this.cb.onAoAChange(v);
    });

    this.inputSpeed.addEventListener('input', () => {
      const v = parseFloat(this.inputSpeed.value);
      this.cb.onSpeedChange(v);
    });
  }

  public setReady(saveData: SaveData): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Enter Wind Tunnel';
    this.renderStagePills(saveData);
  }

  public renderStagePills(saveData: SaveData): void {
    this.titleStageSelect.innerHTML = '';
    for (const ch of CHALLENGES) {
      const btn = document.createElement('button');
      btn.className = 'stage-pill';
      if (ch.id === this.selectedTitleStage) btn.classList.add('active');
      if (saveData.clearedStages.includes(ch.id)) btn.classList.add('cleared');
      btn.textContent = saveData.clearedStages.includes(ch.id) ? `✓ ${ch.shortName}` : ch.shortName;
      btn.addEventListener('click', () => {
        this.cb.onUiClick();
        this.selectedTitleStage = ch.id;
        this.renderStagePills(saveData);
      });
      this.titleStageSelect.appendChild(btn);
    }
  }

  public setMuteVisual(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Muted' : 'Sound';
  }

  public showTitle(saveData: SaveData): void {
    this.titleOverlay.classList.remove('hidden');
    this.hudOverlay.classList.add('hidden');
    this.conceptModal.classList.add('hidden');
    this.resultModal.classList.add('hidden');
    this.glossaryModal.classList.add('hidden');
    this.renderStagePills(saveData);
  }

  public showPlaying(challenge: ChallengeConfig, aoaDeg: number, speedMs: number): void {
    this.titleOverlay.classList.add('hidden');
    this.resultModal.classList.add('hidden');
    this.hudOverlay.classList.remove('hidden');

    this.hudStageKicker.textContent = challenge.kicker;
    this.hudStageTitle.textContent = challenge.title;
    this.hudObjective.textContent = challenge.objectiveSummary;
    this.hudCdTarget.textContent = `Goal ≤ ${challenge.targetCd.toFixed(2)}`;

    const cdTickPct = Math.min(95, Math.max(6, (challenge.targetCd / 0.65) * 100));
    this.hudCdTick.style.left = `${cdTickPct}%`;

    if (challenge.targetLD !== undefined || challenge.id === 'sandbox') {
      this.metricLiftBox.classList.remove('hidden');
      this.hudLdTarget.textContent = challenge.targetLD ? `L/D ≥ ${challenge.targetLD.toFixed(0)}` : 'Bernoulli L/D';
      const ldTickPct = Math.min(92, Math.max(10, ((challenge.targetLD ?? 11) / 20) * 100));
      this.hudLdTick.style.left = `${ldTickPct}%`;
    } else {
      this.metricLiftBox.classList.add('hidden');
    }

    if (challenge.allowAoA) {
      this.controlAoaBox.classList.remove('hidden');
      this.inputAoa.value = String(aoaDeg);
      this.hudAoaVal.textContent = `${aoaDeg >= 0 ? '+' : ''}${aoaDeg.toFixed(1)}°`;
    } else {
      this.controlAoaBox.classList.add('hidden');
    }

    if (challenge.allowSpeedControl) {
      this.controlSpeedBox.classList.remove('hidden');
      this.inputSpeed.value = String(speedMs);
      this.hudSpeedVal.textContent = `${Math.round(speedMs)} m/s`;
    } else {
      this.controlSpeedBox.classList.add('hidden');
    }

    this.hudTimer.textContent = challenge.timeLimitSec > 0 ? `${challenge.timeLimitSec.toFixed(1)}s` : 'FREE';
    this.hudTimer.classList.remove('urgent');
    this.holdProgressBox.classList.add('hidden');
    this.stallBanner.classList.add('hidden');
    this.gustBanner.classList.add('hidden');
  }

  public showConcepts(conceptIds: string[]): boolean {
    this.conceptQueue = conceptIds
      .map((id) => CONCEPT_CARDS[id])
      .filter((c): c is ConceptCard => Boolean(c));
    if (this.conceptQueue.length === 0) return false;
    this.displayCurrentConcept();
    return true;
  }

  private displayCurrentConcept(): void {
    const card = this.conceptQueue[0];
    if (!card) {
      this.conceptModal.classList.add('hidden');
      this.hudOverlay.classList.remove('hidden');
      this.cb.onConceptClosed();
      return;
    }
    this.hudOverlay.classList.add('hidden');
    this.conceptKicker.textContent = card.kicker;
    this.conceptTitle.textContent = card.title;
    this.conceptBody.textContent = card.body;
    this.conceptTip.textContent = card.tip;
    this.conceptRealWorld.textContent = card.realWorld;
    this.btnConceptOk.textContent = card.buttonLabel ?? 'Got It';
    this.conceptModal.classList.remove('hidden');
  }

  public advanceConceptModal(): void {
    this.conceptQueue.shift();
    this.displayCurrentConcept();
  }

  public dismissAnyModal(): void {
    if (!this.conceptModal.classList.contains('hidden')) {
      this.conceptQueue = [];
      this.conceptModal.classList.add('hidden');
      this.hudOverlay.classList.remove('hidden');
      this.cb.onConceptClosed();
    }
    if (!this.glossaryModal.classList.contains('hidden')) {
      this.glossaryModal.classList.add('hidden');
      this.hudOverlay.classList.remove('hidden');
      this.cb.onGlossaryToggle(false);
    }
  }

  public updateTutorial(stepIndex: number | null): void {
    if (stepIndex === null || stepIndex < 0 || stepIndex >= TUTORIAL_STEPS.length) {
      this.tutorialBanner.classList.add('hidden');
      return;
    }
    const step = TUTORIAL_STEPS[stepIndex];
    this.tutStepTag.textContent = step.tag;
    this.tutText.textContent = step.text;
    this.tutorialBanner.classList.remove('hidden');
  }

  public updateTelemetry(
    challenge: ChallengeConfig,
    metrics: AeroMetrics,
    timeRemaining: number,
    aoaDeg: number,
    gustDeg: number,
    speedMs: number,
    holdProgress: number
  ): void {
    // Timer
    if (challenge.timeLimitSec > 0) {
      this.hudTimer.textContent = `${Math.max(0, timeRemaining).toFixed(1)}s`;
      this.hudTimer.classList.toggle('urgent', timeRemaining <= 12);
    }

    // Drag Cd
    this.hudCdVal.textContent = metrics.cd.toFixed(2);
    this.hudCdVal.className =
      'metric-val ' + (metrics.cd <= challenge.targetCd ? 'good' : metrics.cd <= challenge.targetCd * 1.4 ? 'warn' : 'bad');
    const cdPct = Math.min(100, Math.max(4, (metrics.cd / 0.65) * 100));
    this.hudCdBar.style.width = `${cdPct}%`;

    // Lift & L/D
    if (challenge.targetLD !== undefined || challenge.id === 'sandbox') {
      this.hudLdVal.textContent = `${metrics.cl.toFixed(2)} / ${metrics.liftToDrag.toFixed(1)}`;
      const ldGood = metrics.liftToDrag >= (challenge.targetLD ?? 10) && metrics.cl >= (challenge.targetLift ?? 0.7) && !metrics.isStalled;
      this.hudLdVal.className = 'metric-val ' + (metrics.isStalled ? 'bad' : ldGood ? 'good' : 'warn');
      const ldPct = Math.min(100, Math.max(2, (Math.max(0, metrics.liftToDrag) / 20) * 100));
      this.hudLdBar.style.width = `${ldPct}%`;
    }

    // Reynolds Number & Flow state
    const reExp = Math.floor(Math.log10(metrics.reynoldsNumber));
    const reMant = metrics.reynoldsNumber / Math.pow(10, reExp);
    this.hudReVal.textContent = `Re ${reMant.toFixed(1)}e${reExp}`;

    this.hudFlowPill.textContent = metrics.flowState.toUpperCase();
    this.hudFlowPill.className = `flow-pill ${metrics.flowState}`;

    // AoA & Speed readout sync
    if (challenge.allowAoA) {
      this.hudAoaVal.textContent = `${aoaDeg >= 0 ? '+' : ''}${aoaDeg.toFixed(1)}°`;
      if (document.activeElement !== this.inputAoa) {
        this.inputAoa.value = String(aoaDeg);
      }
    }
    if (challenge.allowSpeedControl) {
      this.hudSpeedVal.textContent = `${Math.round(speedMs)} m/s`;
    }

    // Stall & Gust banners
    this.stallBanner.classList.toggle('hidden', !metrics.isStalled);
    if (Math.abs(gustDeg) > 0.45) {
      const dir = gustDeg > 0 ? 'UPWARD' : 'DOWNWARD';
      this.gustBanner.textContent = `CROSS-WIND GUST: ${gustDeg > 0 ? '+' : ''}${gustDeg.toFixed(1)}° (${dir})`;
      this.gustBanner.classList.remove('hidden');
    } else {
      this.gustBanner.classList.add('hidden');
    }

    // Laminar lock-in progress bar
    if (challenge.timeLimitSec > 0 && holdProgress > 0.01) {
      this.holdProgressBox.classList.remove('hidden');
      this.holdBarFill.style.width = `${Math.min(100, holdProgress * 100)}%`;
    } else {
      this.holdProgressBox.classList.add('hidden');
    }
  }

  public showResult(
    won: boolean,
    challenge: ChallengeConfig,
    metrics: AeroMetrics,
    timeRemaining: number,
    scoreEarned: number
  ): void {
    this.resultKicker.textContent = won ? 'WIND TUNNEL TEST PASSED' : 'TEST TIMER EXPIRED';
    this.resultTitle.textContent = won ? `${challenge.title} Mastered!` : 'Turbulence Held On!';
    this.resultBody.textContent = won
      ? `Smooth cyan laminar flow locked in with ${timeRemaining.toFixed(1)}s to spare! Your sculpted profile slashed drag and stabilized the wake.`
      : `Your shape still had too much drag or stall when the tunnel timer ran out. Try rounding the nose and tapering the tail more smoothly!`;

    const stats: Array<{ label: string; val: string }> = [
      { label: 'Final Drag Cd', val: metrics.cd.toFixed(2) },
      { label: 'Flow State', val: metrics.flowState.toUpperCase() },
    ];
    if (challenge.targetLD !== undefined) {
      stats.push({ label: 'Lift / Drag', val: `${metrics.liftToDrag.toFixed(1)}` });
    } else {
      stats.push({ label: 'Time Left', val: `${Math.max(0, timeRemaining).toFixed(1)}s` });
    }
    if (won) {
      stats.push({ label: 'Lab Score', val: `+${scoreEarned}` });
    }

    this.resultStats.innerHTML = stats
      .map(
        (s) => `
          <div class="result-stat">
            <div class="result-stat-label">${s.label}</div>
            <div class="result-stat-val">${s.val}</div>
          </div>
        `
      )
      .join('');

    this.resultTakeaway.textContent = challenge.takeaway;

    const isLastChallenge = challenge.index >= CHALLENGES.length - 1;
    this.btnResultNext.textContent = won
      ? isLastChallenge
        ? 'Back to Menu'
        : challenge.index === 2
          ? 'Open Free Lab'
          : 'Next Challenge'
      : 'Try Again';

    this.resultModal.classList.remove('hidden');
  }
}
