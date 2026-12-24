import { sound } from '../audio';
import { GLOSSARY, STAGES } from '../data/curriculum';
import { CpuSimulation } from '../engine/simulation';
import { ConceptCard, GameStateSnapshot, StageConfig } from '../types';

export class OverlayController {
  private selectedStage: 1 | 2 | 3 = 1;
  private toastTimeout: number | null = null;
  private glossaryWasPaused = false;

  // DOM references
  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private hudStageLabel = document.getElementById('hud-stage-label')!;
  private hudStageName = document.getElementById('hud-stage-name')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudGhz = document.getElementById('hud-ghz')!;
  private hudStreak = document.getElementById('hud-streak')!;
  private hudStreakPill = document.getElementById('hud-streak-pill')!;
  private hudClockPill = document.getElementById('hud-clock-pill')!;
  private hudProgress = document.getElementById('hud-progress')!;

  private directivePhase = document.getElementById('directive-phase')!;
  private directiveText = document.getElementById('directive-text')!;
  private pipelineSlots = document.getElementById('pipeline-slots')!;
  private specialActions = document.getElementById('special-actions')!;
  private toastBanner = document.getElementById('toast-banner')!;

  private titleOverlay = document.getElementById('title-overlay')!;
  private titleHighscore = document.getElementById('title-highscore')!;
  private titleStageSelect = document.getElementById('title-stage-select')!;

  private conceptModal = document.getElementById('concept-modal')!;
  private conceptTag = document.getElementById('concept-tag')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptRealworld = document.getElementById('concept-realworld')!;

  private summaryModal = document.getElementById('summary-modal')!;
  private summaryTag = document.getElementById('summary-tag')!;
  private summaryTitle = document.getElementById('summary-title')!;
  private summaryBody = document.getElementById('summary-body')!;
  private summaryScore = document.getElementById('summary-score')!;
  private summaryGhz = document.getElementById('summary-ghz')!;
  private summaryStalls = document.getElementById('summary-stalls')!;
  private summaryOverclocks = document.getElementById('summary-overclocks')!;
  private summaryRealworld = document.getElementById('summary-realworld')!;
  private btnSummaryNext = document.getElementById('btn-summary-next') as HTMLButtonElement;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  constructor(private sim: CpuSimulation, private onProgressSave: () => void) {
    this.populateGlossary();
    this.bindDomEvents();
    this.bindSimEvents();
    this.updateMuteLabel();
  }

  setHighScoreDisplay(highScore: number, bestGhz: number): void {
    this.titleHighscore.textContent = `Best Score: ${highScore} • Peak Speed: ${bestGhz.toFixed(1)} GHz`;
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = GLOSSARY.map(
      (entry) => `
      <div class="glossary-item">
        <div class="glossary-term">${entry.term}</div>
        <div class="glossary-def">${entry.definition}</div>
      </div>`
    ).join('');
  }

  private bindDomEvents(): void {
    // Stage select pills on title screen
    this.titleStageSelect.querySelectorAll<HTMLButtonElement>('.stage-pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.play('click');
        const num = Number(btn.dataset.stage || '1') as 1 | 2 | 3;
        this.selectedStage = num;
        this.titleStageSelect
          .querySelectorAll('.stage-pill-btn')
          .forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });

    // Primary Start button
    document.getElementById('btn-start')?.addEventListener('click', () => {
      sound.unlockAndStartBgm();
      sound.play('click');
      this.titleOverlay.classList.add('hidden');
      this.sim.startStage(this.selectedStage, this.selectedStage === 1);
    });

    // Concept OK button
    document.getElementById('btn-concept-ok')?.addEventListener('click', () => {
      sound.unlockAndStartBgm();
      sound.play('click');
      this.sim.dismissConcept();
    });

    // Summary Next / Play Again
    this.btnSummaryNext.addEventListener('click', () => {
      sound.play('click');
      this.summaryModal.classList.add('hidden');
      const snap = this.sim.getSnapshot();
      if (snap.stage < 3) {
        this.sim.startStage((snap.stage + 1) as 1 | 2 | 3, false);
      } else {
        this.sim.startStage(1, true);
      }
    });

    document.getElementById('btn-summary-replay')?.addEventListener('click', () => {
      sound.play('click');
      this.summaryModal.classList.add('hidden');
      const snap = this.sim.getSnapshot();
      this.sim.startStage(snap.stage as 1 | 2 | 3, false);
    });

    // Glossary open/close
    const openGlossary = () => {
      sound.play('click');
      this.glossaryWasPaused = this.sim.getSnapshot().paused;
      this.sim.setPaused(true);
      this.glossaryModal.classList.remove('hidden');
    };
    const closeGlossary = () => {
      sound.play('click');
      this.glossaryModal.classList.add('hidden');
      if (!this.glossaryWasPaused) {
        this.sim.setPaused(false);
      }
    };
    document.getElementById('btn-glossary')?.addEventListener('click', openGlossary);
    document.getElementById('btn-title-glossary')?.addEventListener('click', openGlossary);
    document.getElementById('btn-glossary-close')?.addEventListener('click', closeGlossary);

    // Mute toggle
    this.btnMute.addEventListener('click', () => {
      sound.unlockAndStartBgm();
      sound.toggleMute();
      this.updateMuteLabel();
    });

    // Keyboard shortcuts for desktop accessibility
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        sound.toggleMute();
        this.updateMuteLabel();
        return;
      }
      if (e.key === 'Escape' && !this.glossaryModal.classList.contains('hidden')) {
        closeGlossary();
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        if (!this.conceptModal.classList.contains('hidden')) {
          e.preventDefault();
          sound.play('click');
          this.sim.dismissConcept();
          return;
        }
        if (!this.titleOverlay.classList.contains('hidden')) {
          e.preventDefault();
          sound.unlockAndStartBgm();
          sound.play('click');
          this.titleOverlay.classList.add('hidden');
          this.sim.startStage(this.selectedStage, this.selectedStage === 1);
          return;
        }
      }
    });
  }

  private bindSimEvents(): void {
    this.sim.on('state', (snap) => this.renderState(snap));
    this.sim.on('concept', (card) => this.renderConcept(card));
    this.sim.on('toast', (t) => this.showToast(t.text, t.tone));
    this.sim.on('stage_clear', (payload) => {
      this.renderSummary(payload);
      this.onProgressSave();
    });
  }

  private updateMuteLabel(): void {
    const muted = sound.isMuted();
    this.btnMute.textContent = muted ? 'Muted' : 'SFX On';
  }

  private renderState(snap: GameStateSnapshot): void {
    const isPlaying = snap.screen === 'playing';
    this.titleOverlay.classList.toggle('hidden', snap.screen !== 'title');
    this.hudTop.classList.toggle('hidden', !isPlaying);
    this.hudBottom.classList.toggle('hidden', !isPlaying);

    if (!isPlaying) return;

    const stageCfg = STAGES[snap.stage - 1] ?? STAGES[0];
    this.hudStageLabel.textContent = `STAGE ${snap.stage}`;
    this.hudStageName.textContent = stageCfg.shortName;
    this.hudScore.textContent = String(snap.score);
    this.hudGhz.textContent = `${snap.throughputGhz.toFixed(1)} GHz`;
    this.hudStreak.textContent = snap.overclockActive ? 'OVERCLOCK!' : `${snap.streak} / 4`;
    this.hudProgress.textContent = `${snap.stepIndex} / ${snap.totalSteps}`;

    this.hudStreakPill.classList.toggle('overclock-pill', snap.overclockActive);
    this.hudClockPill.classList.toggle('overclock-pill', snap.overclockActive);

    const step = snap.activeStep;
    if (step) {
      this.directivePhase.textContent = `${step.phase} PHASE • REAL WORLD: ${stageCfg.realWorldContext.toUpperCase()}`;
      this.directiveText.textContent = step.prompt;

      if (step.pipeline) {
        this.pipelineSlots.innerHTML = `
          <span class="pipe-chip ${step.pipeline.ifSlot !== '—' ? 'active-fetch' : ''}">IF: ${step.pipeline.ifSlot}</span>
          <span class="pipe-chip ${step.pipeline.idSlot !== '—' ? 'active-decode' : ''}">ID: ${step.pipeline.idSlot}</span>
          <span class="pipe-chip ${step.pipeline.exSlot !== '—' ? 'active-execute' : ''}">EX: ${step.pipeline.exSlot}</span>
        `;
      }

      this.renderSpecialActions(step);
    }
  }

  private renderSpecialActions(step: NonNullable<GameStateSnapshot['activeStep']>): void {
    if (step.isHazard) {
      this.specialActions.classList.remove('hidden');
      this.specialActions.innerHTML = `
        <button class="action-chip-btn hazard-fwd" id="btn-fwd-bypass" type="button">⚡ Forwarding Bypass (FWD)</button>
        <button class="action-chip-btn" id="btn-hazard-nop" type="button">⏸ Wait 1 Tick (NOP)</button>
      `;
      document.getElementById('btn-fwd-bypass')?.addEventListener('click', () => {
        sound.unlockAndStartBgm();
        this.sim.routeBus('ALU_FWD');
      });
      document.getElementById('btn-hazard-nop')?.addEventListener('click', () => {
        sound.unlockAndStartBgm();
        this.sim.resolveHazardWithWait();
      });
      return;
    }

    if (step.isBranch) {
      this.specialActions.classList.remove('hidden');
      this.specialActions.innerHTML = `
        <button class="action-chip-btn branch-taken" id="btn-branch-taken" type="button">↪ Predict TAKEN (Jump)</button>
        <button class="action-chip-btn branch-not" id="btn-branch-not" type="button">➡ Predict NOT TAKEN (Exit)</button>
      `;
      document.getElementById('btn-branch-taken')?.addEventListener('click', () => {
        sound.unlockAndStartBgm();
        this.sim.chooseBranch('TAKEN');
      });
      document.getElementById('btn-branch-not')?.addEventListener('click', () => {
        sound.unlockAndStartBgm();
        this.sim.chooseBranch('NOT_TAKEN');
      });
      return;
    }

    this.specialActions.classList.add('hidden');
    this.specialActions.innerHTML = '';
  }

  private renderConcept(card: ConceptCard | null): void {
    if (!card) {
      this.conceptModal.classList.add('hidden');
      return;
    }
    this.conceptTag.textContent = card.tag;
    this.conceptTitle.textContent = card.title;
    this.conceptBody.textContent = card.body;
    this.conceptRealworld.innerHTML = `<strong>Real-World Context:</strong> ${card.realWorld.replace(/^Real-World Link:\s*/i, '')}`;
    this.conceptModal.classList.remove('hidden');
  }

  private renderSummary(payload: {
    stage: StageConfig;
    isFinalVictory: boolean;
    score: number;
    peakGhz: number;
    stalls: number;
    overclockCount: number;
  }): void {
    this.summaryTag.textContent = payload.isFinalVictory
      ? 'ALL 3 STAGES MASTERED!'
      : `STAGE ${payload.stage.stageNumber} COMPLETE`;
    this.summaryTitle.textContent = payload.isFinalVictory
      ? 'Master CPU Conductor!'
      : `${payload.stage.name} Cleared!`;
    this.summaryBody.textContent = payload.isFinalVictory
      ? 'You orchestrated Fetch-Decode-Execute, Pipelining, Data Hazard Forwarding, and Branch Prediction to triple CPU throughput!'
      : `Ready to upgrade the processor? Next up: ${STAGES[payload.stage.stageNumber]?.name ?? 'Next Stage'}!`;

    this.summaryScore.textContent = String(payload.score);
    this.summaryGhz.textContent = `${payload.peakGhz.toFixed(1)} GHz`;
    this.summaryStalls.textContent = String(payload.stalls);
    this.summaryOverclocks.textContent = String(payload.overclockCount);
    this.summaryRealworld.innerHTML = `<strong>Real-World Impact (${payload.stage.realWorldContext}):</strong> ${payload.stage.realWorldSummary}`;

    this.btnSummaryNext.textContent = payload.isFinalVictory
      ? 'Play Again from Stage 1'
      : `Unlock Stage ${payload.stage.stageNumber + 1}`;
    this.summaryModal.classList.remove('hidden');
  }

  private showToast(text: string, tone: 'info' | 'stall' | 'overclock'): void {
    this.toastBanner.textContent = text;
    this.toastBanner.className = tone === 'info' ? '' : tone;
    this.toastBanner.classList.remove('hidden');
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = window.setTimeout(() => {
      this.toastBanner.classList.add('hidden');
    }, 2600);
  }
}
