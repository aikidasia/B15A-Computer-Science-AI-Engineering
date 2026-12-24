import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { AuditAudio } from './audio';
import {
  ErrorBarsRenderer,
  JudgePortraitRenderer,
  ParityGaugeRenderer,
  StampAnimationRenderer,
} from './canvasViz';
import {
  AUDIT_CASES,
  FIRST_PROXY_CONCEPT,
  GLOSSARY_ENTRIES,
  GUIDED_TOUR_STEPS,
} from './data';
import { evaluateAudit } from './sim';
import type {
  AuditCase,
  AuditControls,
  ConceptWizardContent,
  SaveData,
  SimulationResult,
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  score: 0,
  clearedCaseIds: [],
  seenConcepts: [],
  tourCompleted: false,
};

class FairnessAuditGame {
  private audio = new AuditAudio();
  private save: SaveData = structuredClone(DEFAULT_SAVE);

  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private caseIndex = 0;
  private controls: AuditControls = this.makeInitialControls(AUDIT_CASES[0]);
  private result: SimulationResult = evaluateAudit(AUDIT_CASES[0], this.controls);

  private tourActive = false;
  private tourStep = 0;
  private paused = false;
  private lastRafMs = 0;

  private judgeViz!: JudgePortraitRenderer;
  private gaugeViz!: ParityGaugeRenderer;
  private barsViz!: ErrorBarsRenderer;
  private stampViz!: StampAnimationRenderer;

  private logEntries: string[] = [];

  // DOM References
  private titleScreen = document.getElementById('title-screen')!;
  private deskWorkspace = document.getElementById('desk-workspace')!;
  private caseKicker = document.getElementById('case-kicker')!;
  private caseName = document.getElementById('case-name')!;
  private caseSwitcher = document.getElementById('case-switcher')!;
  private hudScore = document.getElementById('hud-score')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private judgeStatusTag = document.getElementById('judge-status-tag')!;
  private judgeQuote = document.getElementById('judge-quote')!;
  private constraintsList = document.getElementById('constraints-list')!;
  private proxyList = document.getElementById('proxy-list')!;
  private matricesGrid = document.getElementById('matrices-grid')!;

  private kpiAccuracy = document.getElementById('kpi-accuracy')!;
  private kpiFnrGap = document.getElementById('kpi-fnr-gap')!;
  private kpiHitl = document.getElementById('kpi-hitl')!;

  private sliderRebalance = document.getElementById('slider-rebalance') as HTMLInputElement;
  private sliderHitl = document.getElementById('slider-hitl') as HTMLInputElement;
  private sliderThreshold = document.getElementById('slider-threshold') as HTMLInputElement;
  private valRebalance = document.getElementById('val-rebalance')!;
  private valHitl = document.getElementById('val-hitl')!;
  private valThreshold = document.getElementById('val-threshold')!;
  private hitlBudgetNote = document.getElementById('hitl-budget-note')!;
  private readinessBanner = document.getElementById('readiness-banner')!;
  private btnSubmit = document.getElementById('btn-submit-audit') as HTMLButtonElement;
  private auditLogEl = document.getElementById('audit-log')!;

  private tourBackdrop = document.getElementById('tour-backdrop')!;
  private tourStepPill = document.getElementById('tour-step-pill')!;
  private tourTitle = document.getElementById('tour-title')!;
  private tourBody = document.getElementById('tour-body')!;
  private tourCallout = document.getElementById('tour-callout')!;
  private btnTourPrev = document.getElementById('btn-tour-prev') as HTMLButtonElement;
  private btnTourNext = document.getElementById('btn-tour-next') as HTMLButtonElement;

  private conceptModal = document.getElementById('concept-modal')!;
  private conceptBadge = document.getElementById('concept-badge')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptExample = document.getElementById('concept-example')!;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;

  private signoffModal = document.getElementById('signoff-modal')!;
  private signoffTitle = document.getElementById('signoff-title')!;
  private signoffSummary = document.getElementById('signoff-summary')!;
  private signoffStats = document.getElementById('signoff-stats')!;
  private btnSignoffNext = document.getElementById('btn-signoff-next') as HTMLButtonElement;

  async boot(): Promise<void> {
    this.judgeViz = new JudgePortraitRenderer(
      document.getElementById('judge-canvas') as HTMLCanvasElement
    );
    this.gaugeViz = new ParityGaugeRenderer(
      document.getElementById('parity-gauge-canvas') as HTMLCanvasElement
    );
    this.barsViz = new ErrorBarsRenderer(
      document.getElementById('error-bars-canvas') as HTMLCanvasElement
    );
    this.stampViz = new StampAnimationRenderer(
      document.getElementById('stamp-canvas') as HTMLCanvasElement
    );

    this.bindEvents();
    this.renderGlossary();
    this.registerWindowHandle();

    // Hydrate persistent progress cleanly
    const loaded = await loadState<Partial<SaveData>>('fairness_audit_save', DEFAULT_SAVE);
    if (loaded && typeof loaded === 'object') {
      this.save = {
        schemaVersion: 1,
        score: Number.isFinite(loaded.score) ? Number(loaded.score) : 0,
        clearedCaseIds: Array.isArray(loaded.clearedCaseIds) ? loaded.clearedCaseIds : [],
        seenConcepts: Array.isArray(loaded.seenConcepts) ? loaded.seenConcepts : [],
        tourCompleted: Boolean(loaded.tourCompleted),
      };
    }

    registerAutoSave(() => ({ fairness_audit_save: this.save }), { intervalMs: 12000 });
    this.audio.init();
    this.updateMuteLabel();
    this.syncSimulationAndUI();

    await document.fonts.ready;
    this.lastRafMs = performance.now();
    requestAnimationFrame(this.loop);
  }

  private makeInitialControls(c: AuditCase): AuditControls {
    return {
      rebalancePct: c.initialRebalance,
      hitlBandPct: c.initialHitl,
      thresholdPct: c.initialThreshold,
      scannedFeatureIds: [],
      mitigatedFeatureIds: [],
    };
  }

  private get currentCase(): AuditCase {
    return AUDIT_CASES[this.caseIndex];
  }

  private bindEvents(): void {
    // Title screen CTA
    document.getElementById('btn-start-game')!.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('click');
      this.startGame();
    });

    document.getElementById('btn-title-glossary')!.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('click');
      this.openGlossary();
    });

    // Top bar actions
    document.getElementById('btn-tour')!.addEventListener('click', () => {
      this.audio.play('click');
      this.startTour();
    });

    document.getElementById('btn-glossary')!.addEventListener('click', () => {
      this.audio.play('click');
      this.openGlossary();
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteLabel();
    });

    // Sliders
    this.sliderRebalance.addEventListener('input', () => {
      this.controls.rebalancePct = Number(this.sliderRebalance.value);
      this.audio.play('slider', { jitter: 0.08, minGapMs: 55 });
      this.syncSimulationAndUI();
    });

    this.sliderHitl.addEventListener('input', () => {
      this.controls.hitlBandPct = Number(this.sliderHitl.value);
      this.audio.play('slider', { jitter: 0.08, minGapMs: 55 });
      this.syncSimulationAndUI();
    });

    this.sliderThreshold.addEventListener('input', () => {
      this.controls.thresholdPct = Number(this.sliderThreshold.value);
      this.audio.play('slider', { jitter: 0.08, minGapMs: 55 });
      this.syncSimulationAndUI();
    });

    // Submit & Reset
    this.btnSubmit.addEventListener('click', () => {
      this.submitAudit();
    });

    document.getElementById('btn-reset-case')!.addEventListener('click', () => {
      this.audio.play('click');
      this.controls = this.makeInitialControls(this.currentCase);
      this.addLog(`Reset ${this.currentCase.shortTitle} controls to initial audit state.`);
      this.syncSimulationAndUI();
    });

    // Guided Tour navigation
    document.getElementById('btn-tour-skip')!.addEventListener('click', () => {
      this.audio.play('click');
      this.endTour(true);
    });

    this.btnTourPrev.addEventListener('click', () => {
      this.audio.play('click');
      if (this.tourStep > 0) {
        this.tourStep--;
        this.renderTourStep();
      }
    });

    this.btnTourNext.addEventListener('click', () => {
      this.audio.play('click');
      if (this.tourStep < GUIDED_TOUR_STEPS.length - 1) {
        this.tourStep++;
        this.renderTourStep();
      } else {
        this.endTour(true);
      }
    });

    // Concept Modal
    document.getElementById('btn-concept-ok')!.addEventListener('click', () => {
      this.audio.play('click');
      this.conceptModal.classList.add('hidden');
    });

    // Glossary Modal & inline term buttons
    document.getElementById('btn-glossary-close')!.addEventListener('click', () => {
      this.audio.play('click');
      this.glossaryModal.classList.add('hidden');
    });

    document.querySelectorAll<HTMLElement>('[data-term]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('click');
        this.openGlossary(btn.dataset.term);
      });
    });

    // Sign-Off Modal
    this.btnSignoffNext.addEventListener('click', () => {
      this.audio.play('click');
      this.signoffModal.classList.add('hidden');
      this.stampViz.stop();
      this.screen = 'playing';
      const nextIdx = (this.caseIndex + 1) % AUDIT_CASES.length;
      this.selectCase(nextIdx);
    });

    document.getElementById('btn-signoff-replay')!.addEventListener('click', () => {
      this.audio.play('click');
      this.signoffModal.classList.add('hidden');
      this.stampViz.stop();
      this.screen = 'playing';
      this.updateWindowState();
    });

    // Keyboard shortcuts & accessible audit controls
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!this.glossaryModal.classList.contains('hidden')) {
          this.glossaryModal.classList.add('hidden');
        } else if (!this.conceptModal.classList.contains('hidden')) {
          this.conceptModal.classList.add('hidden');
        } else if (this.tourActive) {
          this.endTour(false);
        }
        return;
      }

      if (this.screen !== 'playing') return;
      if (
        !this.glossaryModal.classList.contains('hidden') ||
        !this.conceptModal.classList.contains('hidden') ||
        !this.signoffModal.classList.contains('hidden')
      ) {
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT') return;

      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        this.controls.rebalancePct = Math.min(100, this.controls.rebalancePct + 5);
        this.audio.play('slider', { jitter: 0.08, minGapMs: 55 });
        this.syncSimulationAndUI();
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        this.controls.rebalancePct = Math.max(0, this.controls.rebalancePct - 5);
        this.audio.play('slider', { jitter: 0.08, minGapMs: 55 });
        this.syncSimulationAndUI();
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        this.controls.hitlBandPct = Math.min(35, this.controls.hitlBandPct + 2);
        this.audio.play('slider', { jitter: 0.08, minGapMs: 55 });
        this.syncSimulationAndUI();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        this.controls.hitlBandPct = Math.max(0, this.controls.hitlBandPct - 2);
        this.audio.play('slider', { jitter: 0.08, minGapMs: 55 });
        this.syncSimulationAndUI();
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (tag === 'BUTTON') return;
        e.preventDefault();
        const unscanned = this.currentCase.features.find(
          (f) => !this.controls.scannedFeatureIds.includes(f.id)
        );
        if (unscanned) {
          this.scanFeature(unscanned.id);
        } else {
          const unmitigatedProxy = this.currentCase.features.find(
            (f) => f.isProxy && !this.controls.mitigatedFeatureIds.includes(f.id)
          );
          if (unmitigatedProxy) {
            this.toggleMitigateFeature(unmitigatedProxy.id);
          } else if (this.result.allConstraintsMet) {
            this.submitAudit();
          }
        }
      }
    });
  }

  startGame(): void {
    this.screen = 'playing';
    this.titleScreen.classList.add('hidden');
    this.deskWorkspace.classList.remove('hidden');
    this.selectCase(0, false);

    if (!this.save.tourCompleted) {
      this.startTour();
    } else {
      this.maybeShowConcept(this.currentCase.introConcept);
    }
    this.updateWindowState();
  }

  selectCase(index: number, showConcept = true): void {
    this.caseIndex = Math.max(0, Math.min(AUDIT_CASES.length - 1, index));
    this.controls = this.makeInitialControls(this.currentCase);
    this.logEntries = [];
    this.addLog(`Opened dossier: ${this.currentCase.title}.`);
    this.syncSimulationAndUI();
    if (showConcept) {
      this.maybeShowConcept(this.currentCase.introConcept);
    }
  }

  private addLog(msg: string): void {
    this.logEntries.unshift(msg);
    if (this.logEntries.length > 8) this.logEntries.pop();
    this.auditLogEl.innerHTML = this.logEntries.map((m) => `<li>${m}</li>`).join('');
  }

  private syncSimulationAndUI(): void {
    const c = this.currentCase;
    this.result = evaluateAudit(c, this.controls);

    // Header & Case Switcher
    this.caseKicker.textContent = c.numberLabel;
    this.caseName.textContent = c.title;
    this.hudScore.textContent = String(this.save.score);
    this.renderCaseSwitcher();

    // Judge & Constraints
    this.judgeViz.setMood(this.result.judgeMood);
    this.judgeQuote.textContent = this.result.judgeQuote;
    this.judgeStatusTag.className =
      'status-tag ' +
      (this.result.allConstraintsMet
        ? 'tag-ok'
        : this.result.judgeMood === 'concerned'
        ? 'tag-warn'
        : 'tag-mid');
    this.judgeStatusTag.textContent = this.result.allConstraintsMet
      ? 'Ready for Stamp'
      : this.result.judgeMood === 'concerned'
      ? 'Bias Detected'
      : 'In Review';

    this.constraintsList.innerHTML = this.result.constraints
      .map(
        (item) => `
      <li class="constraint-item ${item.met ? 'met' : 'unmet'}">
        <span>${item.met ? '✓' : '○'} ${item.label}</span>
        <span class="constraint-check">${item.currentText} / ${item.targetText}</span>
      </li>`
      )
      .join('');

    // Proxy Scanner List
    this.renderProxyList();

    // KPIs & Canvas Visualizations
    this.kpiAccuracy.textContent = `${this.result.accuracy}%`;
    this.kpiFnrGap.textContent = `${this.result.fnrGap}%`;
    this.kpiHitl.textContent = `${this.result.hitlLoadPct}%`;
    this.gaugeViz.setTarget(this.result.parityScore, c.constraints.minParity);
    this.barsViz.setMatrices(this.result.matrices);

    // Confusion Matrices
    this.renderConfusionMatrices();

    // Controls
    this.sliderRebalance.value = String(this.controls.rebalancePct);
    this.sliderHitl.value = String(this.controls.hitlBandPct);
    this.sliderThreshold.value = String(this.controls.thresholdPct);
    this.valRebalance.textContent = `${this.controls.rebalancePct}%`;
    this.valHitl.textContent = `${this.controls.hitlBandPct}%`;
    this.valThreshold.textContent = `${this.controls.thresholdPct}%`;
    this.hitlBudgetNote.textContent = `Sends borderline cases to a human reviewer. Courtroom budget limit: ≤ ${c.constraints.maxHitlBudget}%.`;

    // Readiness Banner & Submit Button
    this.btnSubmit.disabled = !this.result.allConstraintsMet;
    this.btnSubmit.classList.toggle('pulse-ready', this.result.allConstraintsMet);
    if (this.result.allConstraintsMet) {
      this.readinessBanner.className = 'readiness-banner banner-ready';
      this.readinessBanner.textContent =
        'All constraints passed! Click "Submit to Judge" for official clearance sign-off.';
    } else {
      this.readinessBanner.className = 'readiness-banner banner-pending';
      const remaining = this.result.constraints.filter((x) => !x.met).length;
      this.readinessBanner.textContent = `${remaining} courtroom constraint${remaining > 1 ? 's' : ''} remaining before sign-off.`;
    }

    this.updateWindowState();
  }

  private renderCaseSwitcher(): void {
    this.caseSwitcher.innerHTML = AUDIT_CASES.map((c, idx) => {
      const isCleared = this.save.clearedCaseIds.includes(c.id);
      const isActive = idx === this.caseIndex;
      return `<button type="button" class="case-tab ${isActive ? 'active' : ''} ${
        isCleared ? 'cleared' : ''
      }" data-case-idx="${idx}">${isCleared ? '✓ ' : ''}${c.shortTitle}</button>`;
    }).join('');

    this.caseSwitcher.querySelectorAll<HTMLButtonElement>('.case-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('click');
        this.selectCase(Number(btn.dataset.caseIdx));
      });
    });
  }

  private renderProxyList(): void {
    const scannedSet = new Set(this.controls.scannedFeatureIds);
    const mitigatedSet = new Set(this.controls.mitigatedFeatureIds);

    this.proxyList.innerHTML = this.currentCase.features
      .map((f) => {
        const scanned = scannedSet.has(f.id);
        const mitigated = mitigatedSet.has(f.id);
        const corrPct = Math.round(f.proxyCorrelation * 100);
        const barColor = f.isProxy ? '#e85555' : '#28c281';

        const stateClass = mitigated
          ? 'is-mitigated'
          : scanned && f.isProxy
          ? 'is-proxy-found'
          : '';

        const actionBtn = !scanned
          ? `<button type="button" class="btn-mini btn-scan" data-action="scan" data-fid="${f.id}">Scan</button>`
          : mitigated
          ? `<button type="button" class="btn-mini btn-restore" data-action="toggle" data-fid="${f.id}">Restore</button>`
          : `<button type="button" class="btn-mini btn-redact" data-action="toggle" data-fid="${f.id}">Redact</button>`;

        const corrBlock = scanned
          ? `<div class="corr-bar-wrap">
               <div class="corr-track"><div class="corr-fill" style="width:${corrPct}%; background:${barColor};"></div></div>
               <span class="corr-label" style="color:${barColor};">${corrPct}% match</span>
             </div>
             <p class="proxy-note">${f.explanation}</p>`
          : `<p class="proxy-note">Not yet scanned. Click <strong>Scan</strong> to test correlation with ${this.currentCase.removedLabel}.</p>`;

        return `<div class="proxy-item ${stateClass}">
          <div class="proxy-top-row">
            <span class="proxy-name">${f.name}${mitigated ? ' (Redacted)' : ''}</span>
            <div class="proxy-actions">${actionBtn}</div>
          </div>
          ${corrBlock}
        </div>`;
      })
      .join('');

    this.proxyList.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fid = btn.dataset.fid!;
        const action = btn.dataset.action!;
        if (action === 'scan') {
          this.scanFeature(fid);
        } else {
          this.toggleMitigateFeature(fid);
        }
      });
    });
  }

  private scanFeature(fid: string): void {
    if (!this.controls.scannedFeatureIds.includes(fid)) {
      this.controls.scannedFeatureIds.push(fid);
    }
    const feat = this.currentCase.features.find((f) => f.id === fid);
    if (!feat) return;

    if (feat.isProxy) {
      this.audio.play('discover');
      this.addLog(
        `Proxy Alert! "${feat.name}" mirrors ${this.currentCase.removedLabel} (${Math.round(
          feat.proxyCorrelation * 100
        )}% match).`
      );
      this.maybeShowConcept(FIRST_PROXY_CONCEPT);
    } else {
      this.audio.play('click');
      this.addLog(`Scanned "${feat.name}": Low correlation (${Math.round(feat.proxyCorrelation * 100)}%). Safe valid feature.`);
    }
    this.syncSimulationAndUI();
  }

  private toggleMitigateFeature(fid: string): void {
    const feat = this.currentCase.features.find((f) => f.id === fid);
    if (!feat) return;

    const idx = this.controls.mitigatedFeatureIds.indexOf(fid);
    if (idx === -1) {
      this.controls.mitigatedFeatureIds.push(fid);
      if (feat.isProxy) {
        this.audio.play('mitigate');
        this.addLog(`Redacted hidden proxy "${feat.name}". Subgroup error gap dropped!`);
      } else {
        this.audio.play('warn');
        this.addLog(`Warning: "${feat.name}" is a legitimate feature—redacting it reduced accuracy!`);
      }
    } else {
      this.controls.mitigatedFeatureIds.splice(idx, 1);
      this.audio.play('click');
      this.addLog(`Restored column "${feat.name}" to the model.`);
    }
    this.syncSimulationAndUI();
  }

  private renderConfusionMatrices(): void {
    this.matricesGrid.innerHTML = this.result.matrices
      .map((m) => {
        const fnrColor = m.fnr > 20 ? '#ff9c9c' : m.fnr > 13 ? '#ffd588' : '#9bf5cc';
        const fnrBg =
          m.fnr > 20
            ? 'rgba(232,85,85,0.22)'
            : m.fnr > 13
            ? 'rgba(240,168,48,0.22)'
            : 'rgba(40,194,129,0.2)';
        return `<div class="matrix-box">
          <div class="matrix-group-header">
            <span class="matrix-group-name" style="border-left: 3px solid ${m.color}; padding-left: 6px;">${m.subgroupName}</span>
            <span class="matrix-fnr-pill" style="background:${fnrBg}; color:${fnrColor};">FNR ${m.fnr.toFixed(0)}%</span>
          </div>
          <div class="matrix-cells">
            <div class="m-cell m-cell-tp" title="True Positive: Qualified and approved">
              <span class="m-cell-tag">TP</span>
              <span class="m-cell-num">${m.tp}</span>
            </div>
            <div class="m-cell m-cell-fn" title="False Negative: Qualified but unfairly denied">
              <span class="m-cell-tag">FN (Missed)</span>
              <span class="m-cell-num">${m.fn}</span>
            </div>
            <div class="m-cell m-cell-fp" title="False Positive: Unqualified but approved">
              <span class="m-cell-tag">FP</span>
              <span class="m-cell-num">${m.fp}</span>
            </div>
            <div class="m-cell m-cell-tn" title="True Negative: Unqualified and denied">
              <span class="m-cell-tag">TN</span>
              <span class="m-cell-num">${m.tn}</span>
            </div>
          </div>
        </div>`;
      })
      .join('');
  }

  // ==================== GUIDED HIGHLIGHT TOUR ====================
  private startTour(): void {
    this.tourActive = true;
    this.tourStep = 0;
    this.tourBackdrop.classList.remove('hidden');
    this.renderTourStep();
    this.updateWindowState();
  }

  private clearTourHighlights(): void {
    document.querySelectorAll('.tour-highlight-target').forEach((el) => {
      el.classList.remove('tour-highlight-target');
    });
  }

  private renderTourStep(): void {
    this.clearTourHighlights();
    const step = GUIDED_TOUR_STEPS[this.tourStep];
    this.tourStepPill.textContent = `STEP ${this.tourStep + 1} OF ${GUIDED_TOUR_STEPS.length}`;
    this.tourTitle.textContent = step.title;
    this.tourBody.textContent = step.body;

    if (step.callout) {
      this.tourCallout.textContent = step.callout;
      this.tourCallout.classList.remove('hidden');
    } else {
      this.tourCallout.classList.add('hidden');
    }

    this.btnTourPrev.style.visibility = this.tourStep === 0 ? 'hidden' : 'visible';
    this.btnTourNext.textContent =
      this.tourStep === GUIDED_TOUR_STEPS.length - 1 ? 'Start Auditing!' : 'Next';

    if (step.targetId) {
      const target = document.getElementById(step.targetId);
      if (target) {
        target.classList.add('tour-highlight-target');
        target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
    this.updateWindowState();
  }

  private endTour(markComplete: boolean): void {
    this.clearTourHighlights();
    this.tourActive = false;
    this.tourBackdrop.classList.add('hidden');
    if (markComplete && !this.save.tourCompleted) {
      this.save.tourCompleted = true;
      saveState('fairness_audit_save', this.save);
    }
    this.updateWindowState();
  }

  // ==================== CONCEPT WIZARD & GLOSSARY ====================
  private maybeShowConcept(concept: ConceptWizardContent): void {
    if (this.tourActive) return;
    if (this.save.seenConcepts.includes(concept.id)) return;
    this.save.seenConcepts.push(concept.id);
    saveState('fairness_audit_save', this.save);

    this.conceptBadge.textContent = concept.badge;
    this.conceptTitle.textContent = concept.title;
    this.conceptBody.textContent = concept.body;
    this.conceptExample.textContent = concept.example;
    this.conceptModal.classList.remove('hidden');
  }

  private renderGlossary(): void {
    this.glossaryList.innerHTML = GLOSSARY_ENTRIES.map(
      (g) => `
      <div class="glossary-item" data-glossary-id="${g.id}">
        <h4 class="glossary-term">${g.term}</h4>
        <p class="glossary-def">${g.definition}</p>
      </div>`
    ).join('');
  }

  private openGlossary(focusTermId?: string): void {
    this.glossaryModal.classList.remove('hidden');
    this.glossaryList.querySelectorAll('.glossary-item').forEach((el) => {
      el.classList.remove('highlight-term');
    });
    if (focusTermId) {
      const target = this.glossaryList.querySelector<HTMLElement>(
        `[data-glossary-id="${focusTermId}"]`
      );
      if (target) {
        target.classList.add('highlight-term');
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  // ==================== COURTROOM SIGN-OFF ====================
  submitAudit(): void {
    if (!this.result.allConstraintsMet) return;

    const c = this.currentCase;
    const isFirstClear = !this.save.clearedCaseIds.includes(c.id);
    if (isFirstClear) {
      this.save.clearedCaseIds.push(c.id);
    }
    const earnedPoints = this.result.parityScore * 10 + this.result.accuracy * 5;
    if (isFirstClear) {
      this.save.score += earnedPoints;
    } else {
      this.save.score = Math.max(this.save.score, earnedPoints);
    }
    saveState('fairness_audit_save', this.save);
    this.hudScore.textContent = String(this.save.score);
    this.renderCaseSwitcher();

    const allCasesCleared = this.save.clearedCaseIds.length >= AUDIT_CASES.length;
    this.screen = allCasesCleared ? 'gameover' : 'playing';

    this.signoffTitle.textContent = allCasesCleared
      ? 'All Models Cleared — Master AI Auditor!'
      : `${c.shortTitle} Cleared for Deployment!`;
    this.signoffSummary.textContent = c.judgeClearedSummary;
    this.signoffStats.innerHTML = `
      <div class="signoff-stat">
        <span class="signoff-stat-label">Final Parity</span>
        <span class="signoff-stat-val">${this.result.parityScore}%</span>
      </div>
      <div class="signoff-stat">
        <span class="signoff-stat-label">Accuracy</span>
        <span class="signoff-stat-val">${this.result.accuracy}%</span>
      </div>
      <div class="signoff-stat">
        <span class="signoff-stat-label">Audit Score</span>
        <span class="signoff-stat-val">+${earnedPoints}</span>
      </div>
    `;

    this.btnSignoffNext.textContent =
      this.caseIndex < AUDIT_CASES.length - 1 ? 'Next Case →' : 'Audit Case 01 Again';

    this.signoffModal.classList.remove('hidden');
    this.stampViz.start(c.title, () => {
      this.audio.play('stamp');
      setTimeout(() => this.audio.play('victory'), 260);
    });
    this.updateWindowState();
  }

  private updateMuteLabel(): void {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
    this.btnMute.setAttribute('aria-pressed', String(muted));
  }

  // ==================== ANIMATION LOOP & WINDOW.GAME ====================
  private stepSim(dt: number): void {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.gaugeViz.step(safeDt);
    this.barsViz.step(safeDt);
    this.stampViz.step(safeDt);
  }

  private loop = (nowMs: number): void => {
    const dt = (nowMs - this.lastRafMs) / 1000;
    this.lastRafMs = nowMs;
    if (!this.paused) {
      this.stepSim(dt);
    }
    requestAnimationFrame(this.loop);
  };

  private updateWindowState(): void {
    if (!window.game) return;
    window.game.state = {
      screen: this.screen,
      score: this.save.score,
      lives: 3,
      caseIndex: this.caseIndex,
      caseId: this.currentCase.id,
      parityScore: this.result.parityScore,
      accuracy: this.result.accuracy,
      fnrGap: this.result.fnrGap,
      hitlLoadPct: this.result.hitlLoadPct,
      allConstraintsMet: this.result.allConstraintsMet,
      tourActive: this.tourActive,
      tourStep: this.tourStep,
      clearedCases: this.save.clearedCaseIds.length,
      player: { x: this.controls.rebalancePct, y: this.controls.hitlBandPct },
    };
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: this.screen,
        score: 0,
        lives: 3,
        caseIndex: 0,
        caseId: AUDIT_CASES[0].id,
        parityScore: this.result.parityScore,
        accuracy: this.result.accuracy,
        fnrGap: this.result.fnrGap,
        hitlLoadPct: this.result.hitlLoadPct,
        allConstraintsMet: this.result.allConstraintsMet,
        tourActive: false,
        tourStep: 0,
        clearedCases: 0,
        player: { x: 0, y: 0 },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.stepSim(1 / 60);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startGame: () => this.startGame(),
      selectCase: (idx: number) => this.selectCase(idx, false),
      scanAllFeatures: () => {
        for (const f of this.currentCase.features) {
          if (!this.controls.scannedFeatureIds.includes(f.id)) {
            this.controls.scannedFeatureIds.push(f.id);
          }
        }
        this.syncSimulationAndUI();
      },
      applyOptimalMitigation: () => {
        this.endTour(true);
        this.conceptModal.classList.add('hidden');
        this.controls.scannedFeatureIds = this.currentCase.features.map((f) => f.id);
        this.controls.mitigatedFeatureIds = this.currentCase.features
          .filter((f) => f.isProxy)
          .map((f) => f.id);
        this.controls.rebalancePct = 80;
        this.controls.hitlBandPct = Math.min(18, this.currentCase.constraints.maxHitlBudget);
        this.controls.thresholdPct = 50;
        this.syncSimulationAndUI();
      },
      submitAudit: () => this.submitAudit(),
    };
  }
}

const app = new FairnessAuditGame();
app.boot();
