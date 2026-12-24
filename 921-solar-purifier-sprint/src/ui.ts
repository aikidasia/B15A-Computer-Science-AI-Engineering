import {
  CONCEPTS,
  getComponentById,
  getComponentsForSubsystem,
  getSubsystemMeta,
  SUBSYSTEMS,
  TUTORIAL_STEPS,
} from './data';
import type {
  ConceptId,
  EvaluationResult,
  InspectorTab,
  PrototypeLoadout,
  SimulationRunState,
  SprintConfig,
  SubsystemId,
} from './types';

export interface UICallbacks {
  onStartNew: () => void;
  onContinueSaved: () => void;
  onSelectSlot: (slot: SubsystemId) => void;
  onSelectPart: (slot: SubsystemId, partId: string) => void;
  onSelectTab: (tab: InspectorTab) => void;
  onRunTest: () => void;
  onAdvanceSprint: () => void;
  onDismissResult: () => void;
  onDismissConcept: () => void;
  onSkipTutorial: () => void;
  onNextTutorial: () => void;
  onToggleAudio: () => void;
  onReplay: () => void;
}

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing DOM element #${id}`);
  return node as T;
}

export class GameUI {
  private cb: UICallbacks;

  // Overlays
  private titleOverlay = el<HTMLDivElement>('title-overlay');
  private hudRoot = el<HTMLDivElement>('hud-root');
  private conceptModal = el<HTMLDivElement>('concept-modal');
  private resultModal = el<HTMLDivElement>('result-modal');
  private glossaryModal = el<HTMLDivElement>('glossary-modal');
  private signoffOverlay = el<HTMLDivElement>('signoff-overlay');

  // Title controls
  private btnStart = el<HTMLButtonElement>('btn-start');
  private btnContinue = el<HTMLButtonElement>('btn-continue');
  private titleHint = el<HTMLParagraphElement>('title-input-hint');

  // Top bar & constraints
  private sprintBadge = el<HTMLSpanElement>('sprint-badge');
  private sprintTitle = el<HTMLHeadingElement>('sprint-title');
  private sprintBrief = el<HTMLSpanElement>('sprint-brief');
  private iterCounter = el<HTMLSpanElement>('iter-counter');
  private audioIcon = el<HTMLSpanElement>('audio-icon');
  private audioLabel = el<HTMLSpanElement>('audio-label');

  private pillCost = el<HTMLDivElement>('pill-cost');
  private pillWeight = el<HTMLDivElement>('pill-weight');
  private pillOutput = el<HTMLDivElement>('pill-output');
  private pillSafety = el<HTMLDivElement>('pill-safety');
  private valCost = el<HTMLSpanElement>('val-cost');
  private valWeight = el<HTMLSpanElement>('val-weight');
  private valOutput = el<HTMLSpanElement>('val-output');
  private valSafety = el<HTMLSpanElement>('val-safety');
  private valMatrix = el<HTMLSpanElement>('val-matrix');

  // Tutorial
  private tutorialBanner = el<HTMLDivElement>('tutorial-banner');
  private tutStepTag = el<HTMLSpanElement>('tut-step-tag');
  private tutTitle = el<HTMLElement>('tut-title');
  private tutBody = el<HTMLParagraphElement>('tut-body');
  private btnTutNext = el<HTMLButtonElement>('btn-tut-next');

  // Telemetry strip
  private telemetryStrip = el<HTMLDivElement>('telemetry-strip');
  private telePhase = el<HTMLSpanElement>('tele-phase');
  private teleTemp = el<HTMLSpanElement>('tele-temp');
  private teleProgress = el<HTMLDivElement>('tele-progress');
  private telePeak = el<HTMLElement>('tele-peak');
  private teleMargin = el<HTMLElement>('tele-margin');
  private teleFlow = el<HTMLElement>('tele-flow');

  // Action bar
  private btnRunTest = el<HTMLButtonElement>('btn-run-test');
  private slotButtons: HTMLButtonElement[];

  // Inspector tabs & panes
  private tabButtons: HTMLButtonElement[];
  private paneParts = el<HTMLDivElement>('pane-parts');
  private paneMatrix = el<HTMLDivElement>('pane-matrix');
  private paneReport = el<HTMLDivElement>('pane-report');
  private paneSlotTitle = el<HTMLDivElement>('pane-slot-title');
  private paneSlotDesc = el<HTMLParagraphElement>('pane-slot-desc');
  private partsList = el<HTMLDivElement>('parts-list');
  private balanceSummary = el<HTMLDivElement>('balance-summary');
  private matrixRows = el<HTMLDivElement>('matrix-rows');
  private reportContent = el<HTMLDivElement>('report-content');

  // Concept modal
  private conceptKicker = el<HTMLDivElement>('concept-kicker');
  private conceptTitle = el<HTMLHeadingElement>('concept-title');
  private conceptBody = el<HTMLParagraphElement>('concept-body');
  private conceptRealWorld = el<HTMLParagraphElement>('concept-realworld');

  // Result modal
  private resultStamp = el<HTMLDivElement>('result-stamp');
  private resultTitle = el<HTMLHeadingElement>('result-title');
  private resultSummary = el<HTMLParagraphElement>('result-summary');
  private resultFindings = el<HTMLDivElement>('result-findings');
  private btnResultAction = el<HTMLButtonElement>('btn-result-action');
  private lastResultPassed = false;

  // Glossary & Signoff
  private glossaryList = el<HTMLDivElement>('glossary-list');
  private signoffStats = el<HTMLDivElement>('signoff-stats');
  private signoffParts = el<HTMLDivElement>('signoff-parts');

  constructor(callbacks: UICallbacks) {
    this.cb = callbacks;
    this.slotButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.slot-pill'));
    this.tabButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.panel-tab'));

    this.bindEvents();
    this.updateDeviceCopy();
  }

  private updateDeviceCopy(): void {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    this.titleHint.textContent = coarse
      ? 'Tap components on the blueprint bench to build & test your purifier'
      : 'Click components on the blueprint bench (or press 1–4) to build & test your purifier';
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.cb.onStartNew());
    this.btnContinue.addEventListener('click', () => this.cb.onContinueSaved());
    el<HTMLButtonElement>('btn-replay').addEventListener('click', () => this.cb.onReplay());

    el<HTMLButtonElement>('btn-audio').addEventListener('click', () => this.cb.onToggleAudio());
    el<HTMLButtonElement>('btn-glossary').addEventListener('click', () => this.openGlossary());
    el<HTMLButtonElement>('btn-glossary-close').addEventListener('click', () => this.closeGlossary());

    this.btnRunTest.addEventListener('click', () => this.cb.onRunTest());

    el<HTMLButtonElement>('btn-tut-skip').addEventListener('click', () => this.cb.onSkipTutorial());
    this.btnTutNext.addEventListener('click', () => this.cb.onNextTutorial());

    el<HTMLButtonElement>('btn-concept-ok').addEventListener('click', () => this.cb.onDismissConcept());

    this.btnResultAction.addEventListener('click', () => {
      if (this.lastResultPassed) {
        this.cb.onAdvanceSprint();
      } else {
        this.cb.onDismissResult();
      }
    });

    for (const btn of this.slotButtons) {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.slot as SubsystemId;
        if (slot) this.cb.onSelectSlot(slot);
      });
    }

    for (const btn of this.tabButtons) {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab as InspectorTab;
        if (tab) this.cb.onSelectTab(tab);
      });
    }
  }

  setHasSavedGame(hasSave: boolean, sprintNumber: number): void {
    if (hasSave) {
      this.btnContinue.classList.remove('hidden');
      this.btnContinue.textContent = `Resume Sprint ${sprintNumber}`;
    } else {
      this.btnContinue.classList.add('hidden');
    }
  }

  showTitle(): void {
    this.titleOverlay.classList.remove('hidden');
    this.hudRoot.classList.add('hidden');
    this.signoffOverlay.classList.add('hidden');
    this.conceptModal.classList.add('hidden');
    this.resultModal.classList.add('hidden');
  }

  showGameplay(): void {
    this.titleOverlay.classList.add('hidden');
    this.hudRoot.classList.remove('hidden');
    this.signoffOverlay.classList.add('hidden');
  }

  setAudioMuted(muted: boolean): void {
    this.audioIcon.textContent = muted ? '✕' : '♪';
    this.audioLabel.textContent = muted ? 'Muted' : 'Sound On';
  }

  setActiveTab(tab: InspectorTab): void {
    for (const btn of this.tabButtons) {
      const active = btn.dataset.tab === tab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    }
    this.paneParts.classList.toggle('active', tab === 'parts');
    this.paneMatrix.classList.toggle('active', tab === 'matrix');
    this.paneReport.classList.toggle('active', tab === 'report');
  }

  renderHUD(
    sprint: SprintConfig,
    loadout: PrototypeLoadout,
    selectedSlot: SubsystemId,
    evaluation: EvaluationResult,
    sprintIterations: number,
    isTesting: boolean
  ): void {
    this.sprintBadge.textContent = sprint.badge;
    this.sprintTitle.textContent = sprint.title;
    this.sprintBrief.textContent = sprint.brief;
    this.iterCounter.textContent = `Tests: ${sprintIterations}`;

    // Constraints pills
    this.valCost.textContent = `$${evaluation.totalCost} / $${sprint.constraints.maxCost}`;
    this.pillCost.className = `constraint-pill ${evaluation.costPass ? 'pass' : 'fail'}`;

    this.valWeight.textContent = `${evaluation.totalWeight.toFixed(1)} / ${sprint.constraints.maxWeight.toFixed(1)} kg`;
    this.pillWeight.className = `constraint-pill ${evaluation.weightPass ? 'pass' : 'fail'}`;

    this.valOutput.textContent = `${evaluation.totalOutput.toFixed(1)} / ${sprint.constraints.minOutput.toFixed(1)} L/hr`;
    this.pillOutput.className = `constraint-pill ${evaluation.outputPass ? 'pass' : 'fail'}`;

    const sfPass = evaluation.safetyPass && evaluation.thermalPass;
    this.valSafety.textContent = `${evaluation.safetyFactor.toFixed(2)} / ${sprint.constraints.minSafetyFactor.toFixed(2)}×`;
    this.pillSafety.className = `constraint-pill ${sfPass ? 'pass' : 'fail'}`;

    this.valMatrix.textContent = `${evaluation.matrixScore} / 100`;

    // Slot quick-select pills
    for (const btn of this.slotButtons) {
      const slot = btn.dataset.slot as SubsystemId;
      btn.classList.toggle('active', slot === selectedSlot);
      btn.classList.toggle('warn', evaluation.failingSubsystems.includes(slot));
    }

    // Run button state
    this.btnRunTest.disabled = isTesting;
    this.btnRunTest.textContent = isTesting ? 'Testing Chamber...' : '▶ Run Thermal Test';

    // Parts Bench list
    this.renderPartsPane(selectedSlot, loadout, evaluation);

    // Weighted Decision Matrix
    this.renderMatrixPane(sprint, evaluation);
  }

  private renderPartsPane(
    selectedSlot: SubsystemId,
    loadout: PrototypeLoadout,
    evaluation: EvaluationResult
  ): void {
    const meta = getSubsystemMeta(selectedSlot);
    this.paneSlotTitle.textContent = meta.label;
    this.paneSlotDesc.textContent = meta.description;

    const options = getComponentsForSubsystem(selectedSlot);
    const currentId = loadout[selectedSlot];

    this.partsList.innerHTML = '';
    for (const opt of options) {
      const isSelected = opt.id === currentId;
      const thermalRisk = opt.maxTemp < evaluation.peakTemp;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `part-card${isSelected ? ' selected' : ''}${thermalRisk ? ' thermal-risk' : ''}`;
      card.innerHTML = `
        <div class="part-card-head">
          <span class="part-name">${opt.name}</span>
          <span class="part-tag">${isSelected ? 'INSTALLED' : opt.materialTag}</span>
        </div>
        <div class="part-stats">
          <div class="p-stat">
            <span class="p-stat-k">Cost</span>
            <span class="p-stat-v">$${opt.cost}</span>
          </div>
          <div class="p-stat">
            <span class="p-stat-k">Weight</span>
            <span class="p-stat-v">${opt.weight.toFixed(1)}kg</span>
          </div>
          <div class="p-stat">
            <span class="p-stat-k">Max °C</span>
            <span class="p-stat-v${thermalRisk ? ' danger' : ''}">${opt.maxTemp}°C</span>
          </div>
          <div class="p-stat">
            <span class="p-stat-k">Output</span>
            <span class="p-stat-v">+${opt.output.toFixed(1)}L</span>
          </div>
        </div>
        <p class="part-tradeoff">${opt.tradeoff}</p>
      `;
      card.addEventListener('click', () => this.cb.onSelectPart(selectedSlot, opt.id));
      this.partsList.appendChild(card);
    }
  }

  private renderMatrixPane(sprint: SprintConfig, evaluation: EvaluationResult): void {
    const tiltWord =
      Math.abs(evaluation.balanceTilt) < 0.22
        ? 'Balanced Fulcrum'
        : evaluation.balanceTilt < 0
          ? 'Leaning Heavy / Overbuilt'
          : 'Leaning Light / Low Safety Margin';

    this.balanceSummary.innerHTML = `
      <strong>Fulcrum Status:</strong> ${tiltWord} •
      <strong>Weighted Total:</strong> ${evaluation.matrixScore}/100<br>
      <span style="font-size:12px;color:#475569;">${sprint.stakeholderNote}</span>
    `;

    this.matrixRows.innerHTML = '';
    for (const row of evaluation.matrixRows) {
      const barColor = row.passing ? '#16a34a' : '#dc2626';
      const div = document.createElement('div');
      div.className = 'matrix-row';
      div.innerHTML = `
        <div class="matrix-row-top">
          <span>${row.label}</span>
          <span class="matrix-weight">Weight ${row.weightPct}% • +${row.weightedScore} pts</span>
        </div>
        <div class="matrix-bar-bg">
          <div class="matrix-bar-fg" style="width:${row.rawScore}%;background:${barColor};"></div>
        </div>
        <div class="matrix-row-sub">
          <span>Current: ${row.displayValue}</span>
          <span>Target: ${row.targetValue}</span>
        </div>
      `;
      this.matrixRows.appendChild(div);
    }
  }

  renderTelemetryStrip(simRun: SimulationRunState, evaluation: EvaluationResult): void {
    if (!simRun.active) {
      this.telemetryStrip.classList.add('hidden');
      return;
    }
    this.tutorialBanner.classList.add('hidden');
    this.telemetryStrip.classList.remove('hidden');
    this.telePhase.textContent = `THERMAL STRESS CHAMBER — MONTH ${simRun.currentMonth} / 6`;
    this.teleTemp.textContent = `${Math.round(simRun.currentTemp)}°C`;
    this.teleProgress.style.width = `${Math.round(simRun.progress * 100)}%`;
    this.telePeak.textContent = `${evaluation.peakTemp}°C`;
    this.teleMargin.textContent =
      evaluation.thermalMargin >= 0
        ? `+${evaluation.thermalMargin}°C OK`
        : `${evaluation.thermalMargin}°C WARP!`;
    this.teleFlow.textContent = `${evaluation.totalOutput.toFixed(1)} L/hr`;
  }

  renderTutorial(stepIndex: number | null): void {
    if (stepIndex === null || stepIndex >= TUTORIAL_STEPS.length) {
      this.tutorialBanner.classList.add('hidden');
      return;
    }
    const step = TUTORIAL_STEPS[stepIndex];
    this.tutorialBanner.classList.remove('hidden');
    this.tutStepTag.textContent = `GUIDE ${stepIndex + 1}/${TUTORIAL_STEPS.length}`;
    this.tutTitle.textContent = step.title;
    this.tutBody.textContent = step.body;
    this.btnTutNext.classList.toggle('hidden', step.requireAction !== 'check_constraints');
  }

  showConceptModal(conceptId: ConceptId): void {
    const def = CONCEPTS[conceptId];
    this.conceptKicker.textContent = def.kicker;
    this.conceptTitle.textContent = def.title;
    this.conceptBody.textContent = def.plainDefinition;
    this.conceptRealWorld.textContent = def.realWorldConnection;
    this.conceptModal.classList.remove('hidden');
  }

  hideConceptModal(): void {
    this.conceptModal.classList.add('hidden');
  }

  showTestResult(sprint: SprintConfig, evaluation: EvaluationResult, isFinalSprint: boolean): void {
    this.lastResultPassed = evaluation.allPassed;
    this.resultStamp.textContent = evaluation.allPassed
      ? `SPRINT ${sprint.id} PASSED!`
      : 'FAILURE TELEMETRY REPORT';
    this.resultStamp.className = `result-stamp${evaluation.allPassed ? ' passed' : ''}`;

    if (evaluation.allPassed) {
      this.resultTitle.textContent = isFinalSprint
        ? 'All Stakeholder Requirements Satisfied!'
        : `Sprint ${sprint.id} Prototype Verified!`;
      this.resultSummary.textContent = `Your purifier survived 6 months of simulated solar heat (${evaluation.peakTemp}°C peak) with a ${evaluation.safetyFactor.toFixed(2)}× Safety Factor and ${evaluation.matrixScore}/100 Decision Matrix score.`;
      this.btnResultAction.textContent = isFinalSprint
        ? 'View Stakeholder Sign-Off'
        : `Advance to Sprint ${sprint.id + 1} →`;
    } else {
      const count = evaluation.diagnostics.length;
      this.resultTitle.textContent =
        count === 1 ? '1 Engineering Issue Found' : `${count} Engineering Issues Found`;
      this.resultSummary.textContent =
        'Great data! Review the telemetry below to see what failed, why it happened, and which part swap will fix it.';
      this.btnResultAction.textContent = 'Refine Prototype';
    }

    const html = this.buildFindingsHtml(evaluation);
    this.resultFindings.innerHTML = html;
    this.reportContent.innerHTML = html;
    this.resultModal.classList.remove('hidden');
  }

  hideResultModal(): void {
    this.resultModal.classList.add('hidden');
  }

  private buildFindingsHtml(evaluation: EvaluationResult): string {
    if (evaluation.allPassed) {
      return `
        <div class="finding-card pass-card">
          <div class="finding-what">✓ Zero Thermal Failures • All Constraints Met</div>
          <div class="finding-why">
            Cost: $${evaluation.totalCost} | Weight: ${evaluation.totalWeight.toFixed(1)} kg |
            Output: ${evaluation.totalOutput.toFixed(1)} L/hr | Safety Factor: ${evaluation.safetyFactor.toFixed(2)}×
          </div>
          <div class="finding-tip">
            Peak chamber temperature (${evaluation.peakTemp}°C) stayed safely below your lowest-rated part (${evaluation.minMaxTemp}°C).
          </div>
        </div>
      `;
    }

    return evaluation.diagnostics
      .map(
        (d) => `
        <div class="finding-card">
          <div class="finding-what">⚠ ${d.what}</div>
          <div class="finding-why"><strong>Why:</strong> ${d.why}</div>
          <div class="finding-tip"><strong>How to Iterate:</strong> ${d.howToIterate}</div>
        </div>
      `
      )
      .join('');
  }

  openGlossary(): void {
    this.glossaryList.innerHTML = Object.values(CONCEPTS)
      .map(
        (c) => `
        <div class="glossary-item">
          <h4>${c.title}</h4>
          <p>${c.plainDefinition}</p>
        </div>
      `
      )
      .join('');
    this.glossaryModal.classList.remove('hidden');
  }

  closeGlossary(): void {
    this.glossaryModal.classList.add('hidden');
  }

  showSignOff(
    loadout: PrototypeLoadout,
    evaluation: EvaluationResult,
    totalIterations: number
  ): void {
    this.hudRoot.classList.add('hidden');
    this.resultModal.classList.add('hidden');
    this.conceptModal.classList.add('hidden');

    this.signoffStats.innerHTML = `
      <div class="so-stat"><span>Final Unit Cost</span><strong>$${evaluation.totalCost}</strong></div>
      <div class="so-stat"><span>Carry Weight</span><strong>${evaluation.totalWeight.toFixed(1)} kg</strong></div>
      <div class="so-stat"><span>Clean Water Output</span><strong>${evaluation.totalOutput.toFixed(1)} L/hr</strong></div>
      <div class="so-stat"><span>Safety Factor / Score</span><strong>${evaluation.safetyFactor.toFixed(2)}× (${evaluation.matrixScore}/100)</strong></div>
    `;

    const partLines = SUBSYSTEMS.map((s) => {
      const part = getComponentById(loadout[s.id]);
      return `<div><strong>${s.label}:</strong> ${part.name} ($${part.cost}, ${part.weight.toFixed(1)} kg)</div>`;
    }).join('');

    this.signoffParts.innerHTML = `
      <div style="margin-bottom:6px;font-family:'ChakraPetch',sans-serif;color:#15803d;">
        Certified Production Bill of Materials (${totalIterations} total test iterations)
      </div>
      ${partLines}
    `;

    this.signoffOverlay.classList.remove('hidden');
  }

  isModalOpen(): boolean {
    return (
      !this.conceptModal.classList.contains('hidden') ||
      !this.resultModal.classList.contains('hidden') ||
      !this.glossaryModal.classList.contains('hidden')
    );
  }
}
