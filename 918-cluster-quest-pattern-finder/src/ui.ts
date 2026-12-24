import { computeElbowCurve, estimateElbowK } from './clustering';
import { CONCEPTS, CORE_SCENARIO_IDS, SCENARIOS } from './scenarios';
import type {
  AlgorithmMode,
  ClusterPhase,
  ConceptId,
  DataPoint,
  ElbowEntry,
  ScenarioConfig,
  ScenarioId,
} from './types';

export interface UICallbacks {
  onStartGame: () => void;
  onSelectScenario: (id: ScenarioId) => void;
  onChangeK: (delta: number) => void;
  onSetKDirect: (k: number) => void;
  onInitCentroids: () => void;
  onStep: () => void;
  onToggleAuto: () => void;
  onRunDensity: () => void;
  onReset: () => void;
  onSetTool: (tool: 'dot' | 'outlier') => void;
  onToggleVoronoi: () => void;
  onToggleMute: () => void;
  onOpenElbow: () => void;
  onOpenCertificate: () => void;
  onDismissConcept: () => void;
}

export class LabUI {
  private cb: UICallbacks;

  // DOM references
  private appEl = document.getElementById('app') as HTMLElement;
  private titleOverlay = document.getElementById('title-overlay') as HTMLElement;
  private startBtn = document.getElementById('btn-start-game') as HTMLButtonElement;
  private tabsEl = document.getElementById('scenario-tabs') as HTMLElement;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnCert = document.getElementById('btn-cert') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private missionTitle = document.getElementById('mission-title') as HTMLElement;
  private missionGoal = document.getElementById('mission-goal') as HTMLElement;
  private missionStatus = document.getElementById('mission-status') as HTMLElement;

  private kDisplay = document.getElementById('k-display') as HTMLElement;
  private optimalHint = document.getElementById('optimal-hint') as HTMLElement;
  private modePill = document.getElementById('mode-pill') as HTMLElement;
  private voronoiLabel = document.getElementById('voronoi-label') as HTMLElement;

  private btnKMinus = document.getElementById('btn-k-minus') as HTMLButtonElement;
  private btnKPlus = document.getElementById('btn-k-plus') as HTMLButtonElement;
  private btnElbow = document.getElementById('btn-elbow') as HTMLButtonElement;
  private btnInit = document.getElementById('btn-init') as HTMLButtonElement;
  private btnStep = document.getElementById('btn-step') as HTMLButtonElement;
  private btnAuto = document.getElementById('btn-auto') as HTMLButtonElement;
  private btnDensity = document.getElementById('btn-density') as HTMLButtonElement;
  private btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
  private btnToolDot = document.getElementById('btn-tool-dot') as HTMLButtonElement;
  private btnToolOutlier = document.getElementById('btn-tool-outlier') as HTMLButtonElement;
  private btnToggleVoronoi = document.getElementById('btn-toggle-voronoi') as HTMLButtonElement;

  private statDots = document.getElementById('stat-dots') as HTMLElement;
  private statIter = document.getElementById('stat-iter') as HTMLElement;
  private statInertia = document.getElementById('stat-inertia') as HTMLElement;
  private statScore = document.getElementById('stat-score') as HTMLElement;

  // Modals
  private wizardModal = document.getElementById('wizard-modal') as HTMLElement;
  private wizardBadge = document.getElementById('wizard-badge') as HTMLElement;
  private wizardTitle = document.getElementById('wizard-title') as HTMLElement;
  private wizardSummary = document.getElementById('wizard-summary') as HTMLElement;
  private wizardDetails = document.getElementById('wizard-details') as HTMLElement;
  private wizardRealworld = document.getElementById('wizard-realworld') as HTMLElement;
  private btnWizardOk = document.getElementById('btn-wizard-ok') as HTMLButtonElement;

  private elbowModal = document.getElementById('elbow-modal') as HTMLElement;
  private elbowCanvas = document.getElementById('elbow-chart-canvas') as HTMLCanvasElement;
  private elbowKRow = document.getElementById('elbow-k-row') as HTMLElement;
  private btnElbowClose = document.getElementById('btn-elbow-close') as HTMLButtonElement;

  private glossaryModal = document.getElementById('glossary-modal') as HTMLElement;
  private glossaryGrid = document.getElementById('glossary-grid') as HTMLElement;
  private btnGlossaryClose = document.getElementById('btn-glossary-close') as HTMLButtonElement;

  private certModal = document.getElementById('cert-modal') as HTMLElement;
  private certStatusText = document.getElementById('cert-status-text') as HTMLElement;
  private certSkills = document.getElementById('cert-skills') as HTMLElement;
  private certMeta = document.getElementById('cert-meta') as HTMLElement;
  private btnCertPrint = document.getElementById('btn-cert-print') as HTMLButtonElement;
  private btnCertClose = document.getElementById('btn-cert-close') as HTMLButtonElement;

  private toastEl = document.getElementById('toast') as HTMLElement;
  private toastTimer = 0;

  private elbowEntries: ElbowEntry[] = [];
  private elbowOptimalK = 2;

  constructor(callbacks: UICallbacks) {
    this.cb = callbacks;
    this.buildScenarioTabs();
    this.buildGlossary();
    this.bindEvents();
  }

  private buildScenarioTabs(): void {
    this.tabsEl.innerHTML = '';
    for (const s of SCENARIOS) {
      const btn = document.createElement('button');
      btn.className = 'tab-btn';
      btn.dataset.scenario = s.id;
      btn.textContent = s.shortName;
      btn.addEventListener('click', () => this.cb.onSelectScenario(s.id));
      this.tabsEl.appendChild(btn);
    }
  }

  private buildGlossary(): void {
    this.glossaryGrid.innerHTML = '';
    for (const card of Object.values(CONCEPTS)) {
      const btn = document.createElement('button');
      btn.className = 'glossary-card';
      btn.innerHTML = `<strong>${card.title}</strong><span>${card.badge}</span>`;
      btn.addEventListener('click', () => {
        this.glossaryModal.classList.add('hidden');
        this.showConcept(card.id);
      });
      this.glossaryGrid.appendChild(btn);
    }
  }

  private bindEvents(): void {
    this.startBtn.addEventListener('click', () => this.cb.onStartGame());
    this.titleOverlay.addEventListener('click', (e) => {
      if (e.target === this.titleOverlay) this.cb.onStartGame();
    });

    this.btnKMinus.addEventListener('click', () => this.cb.onChangeK(-1));
    this.btnKPlus.addEventListener('click', () => this.cb.onChangeK(1));
    this.btnElbow.addEventListener('click', () => this.cb.onOpenElbow());
    this.btnInit.addEventListener('click', () => this.cb.onInitCentroids());
    this.btnStep.addEventListener('click', () => this.cb.onStep());
    this.btnAuto.addEventListener('click', () => this.cb.onToggleAuto());
    this.btnDensity.addEventListener('click', () => this.cb.onRunDensity());
    this.btnReset.addEventListener('click', () => this.cb.onReset());

    this.btnToolDot.addEventListener('click', () => this.cb.onSetTool('dot'));
    this.btnToolOutlier.addEventListener('click', () => this.cb.onSetTool('outlier'));
    this.btnToggleVoronoi.addEventListener('click', () => this.cb.onToggleVoronoi());

    this.btnMute.addEventListener('click', () => this.cb.onToggleMute());
    this.btnGlossary.addEventListener('click', () => {
      this.glossaryModal.classList.remove('hidden');
      this.updateModalState();
    });
    this.btnGlossaryClose.addEventListener('click', () => {
      this.glossaryModal.classList.add('hidden');
      this.updateModalState();
    });

    this.btnCert.addEventListener('click', () => this.cb.onOpenCertificate());
    this.btnCertClose.addEventListener('click', () => {
      this.certModal.classList.add('hidden');
      this.updateModalState();
    });
    this.btnCertPrint.addEventListener('click', () => {
      window.print();
    });

    this.btnWizardOk.addEventListener('click', () => {
      this.wizardModal.classList.add('hidden');
      this.updateModalState();
      this.cb.onDismissConcept();
    });
    this.btnElbowClose.addEventListener('click', () => {
      this.elbowModal.classList.add('hidden');
      this.updateModalState();
    });
  }

  private updateModalState(): void {
    const anyOpen =
      !this.wizardModal.classList.contains('hidden') ||
      !this.elbowModal.classList.contains('hidden') ||
      !this.glossaryModal.classList.contains('hidden') ||
      !this.certModal.classList.contains('hidden');
    this.appEl.classList.toggle('modal-open', anyOpen);
  }

  hideTitle(): void {
    this.titleOverlay.classList.add('hidden');
    this.appEl.classList.remove('title-mode');
  }

  showTitle(): void {
    this.titleOverlay.classList.remove('hidden');
    this.appEl.classList.add('title-mode');
  }

  dismissAllModals(): void {
    this.wizardModal.classList.add('hidden');
    this.elbowModal.classList.add('hidden');
    this.glossaryModal.classList.add('hidden');
    this.certModal.classList.add('hidden');
    this.updateModalState();
  }

  showConcept(id: ConceptId): void {
    const card = CONCEPTS[id];
    this.wizardBadge.textContent = card.badge;
    this.wizardTitle.textContent = card.title;
    this.wizardSummary.textContent = card.summary;
    this.wizardDetails.textContent = card.details;
    this.wizardRealworld.textContent = card.realWorld;
    this.wizardModal.classList.remove('hidden');
    this.updateModalState();
  }

  openElbowChart(points: DataPoint[], currentK: number, scenarioOptimalK: number): void {
    this.elbowEntries = computeElbowCurve(points, 6);
    this.elbowOptimalK =
      scenarioOptimalK > 0 ? scenarioOptimalK : estimateElbowK(this.elbowEntries);
    this.renderElbowChart(currentK);
    this.renderElbowChips(currentK);
    this.elbowModal.classList.remove('hidden');
    this.updateModalState();
  }

  private renderElbowChips(selectedK: number): void {
    this.elbowKRow.innerHTML = '';
    for (const entry of this.elbowEntries) {
      const chip = document.createElement('button');
      chip.className = 'elbow-k-chip';
      if (entry.k === this.elbowOptimalK) chip.classList.add('optimal');
      if (entry.k === selectedK) chip.classList.add('selected');
      chip.textContent =
        entry.k === this.elbowOptimalK ? `K=${entry.k} ★` : `K=${entry.k}`;
      chip.addEventListener('click', () => {
        this.cb.onSetKDirect(entry.k);
        this.renderElbowChart(entry.k);
        this.renderElbowChips(entry.k);
      });
      this.elbowKRow.appendChild(chip);
    }
  }

  private renderElbowChart(selectedK: number): void {
    const canvas = this.elbowCanvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const padL = 50;
    const padR = 24;
    const padT = 26;
    const padB = 42;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    // Axes
    ctx.strokeStyle = '#C9C1B0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, h - padB);
    ctx.lineTo(w - padR, h - padB);
    ctx.stroke();

    ctx.fillStyle = '#5B6B80';
    ctx.font = 'bold 11px "VarelaRound", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Number of Clusters (K)', padL + plotW * 0.5, h - 8);

    ctx.save();
    ctx.translate(15, padT + plotH * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Inertia (WCSS)', 0, 0);
    ctx.restore();

    if (this.elbowEntries.length === 0) return;

    const maxInertia = Math.max(1, ...this.elbowEntries.map((e) => e.inertia));
    const maxK = Math.max(2, this.elbowEntries[this.elbowEntries.length - 1].k);

    const getPt = (e: ElbowEntry) => ({
      x: padL + ((e.k - 1) / (maxK - 1)) * plotW,
      y: padT + (1 - e.inertia / (maxInertia * 1.1)) * plotH,
    });

    // Horizontal grid lines
    ctx.strokeStyle = 'rgba(91, 107, 128, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      const gy = padT + (plotH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(w - padR, gy);
      ctx.stroke();
    }

    // Curve line
    ctx.beginPath();
    this.elbowEntries.forEach((e, idx) => {
      const p = getPt(e);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = '#3E92D6';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Points & Elbow Callout
    for (const e of this.elbowEntries) {
      const p = getPt(e);
      const isOptimal = e.k === this.elbowOptimalK;
      const isSelected = e.k === selectedK;

      if (isOptimal) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(47, 168, 128, 0.22)';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, isSelected ? 7.5 : 6, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#3E92D6' : isOptimal ? '#2FA880' : '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#253347' : isOptimal ? '#1C7859' : '#3E92D6';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // K tick label
      ctx.fillStyle = '#253347';
      ctx.font = 'bold 11px "SpaceMono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`K=${e.k}`, p.x, h - padB + 15);

      if (isOptimal) {
        ctx.fillStyle = '#1E8562';
        ctx.font = 'bold 11px "VarelaRound", sans-serif';
        ctx.fillText('Elbow ★', p.x, p.y - 16);
      }
    }
  }

  openCertificate(
    completedScenarios: ScenarioId[],
    score: number,
    unlocked: boolean,
  ): void {
    const totalCore = CORE_SCENARIO_IDS.length;
    const doneCore = CORE_SCENARIO_IDS.filter((id) =>
      completedScenarios.includes(id),
    ).length;

    if (unlocked) {
      this.certStatusText.textContent =
        'Official Recognition: You mastered Unsupervised Clustering, the Elbow Method, Outlier Detection, and Density Clustering!';
      this.btnCertPrint.disabled = false;
    } else {
      this.certStatusText.textContent = `Complete all ${totalCore} core challenges (${doneCore}/${totalCore} done) to unlock your printable certificate!`;
      this.btnCertPrint.disabled = true;
    }

    const skills: Array<{ id: ScenarioId; label: string }> = [
      { id: 'tutorial', label: 'K-Means Basics' },
      { id: 'customers', label: 'Customer Segmentation' },
      { id: 'galaxies', label: 'Elbow Method (Optimal K)' },
      { id: 'music', label: 'Audio Feature Clustering' },
      { id: 'rings', label: 'Density vs. K-Means' },
    ];

    this.certSkills.innerHTML = '';
    for (const sk of skills) {
      const pill = document.createElement('span');
      pill.className = 'cert-skill-pill';
      const isDone = completedScenarios.includes(sk.id);
      pill.textContent = isDone ? `✓ ${sk.label}` : `○ ${sk.label}`;
      if (!isDone) {
        pill.style.background = '#F3EFE6';
        pill.style.borderColor = '#DFD8C8';
        pill.style.color = '#7A8696';
      }
      this.certSkills.appendChild(pill);
    }

    const today = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    this.certMeta.textContent = `Lab Score: ${score} pts  •  Issued: ${today}`;
    this.certModal.classList.remove('hidden');
    this.updateModalState();
  }

  showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('visible');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
    }, 3000);
  }

  syncState(params: {
    scenario: ScenarioConfig;
    completedScenarios: ScenarioId[];
    k: number;
    mode: AlgorithmMode;
    phase: ClusterPhase;
    autoRunning: boolean;
    iteration: number;
    dotCount: number;
    inertia: number;
    score: number;
    dropMode: 'dot' | 'outlier';
    showVoronoi: boolean;
    muted: boolean;
    tutorialStep: number;
    tutorialDotsDropped: number;
    ringsTriedKMeans: boolean;
    certificateUnlocked: boolean;
  }): void {
    const { scenario, completedScenarios } = params;

    // Update scenario tabs
    const buttons = this.tabsEl.querySelectorAll<HTMLButtonElement>('.tab-btn');
    buttons.forEach((btn) => {
      const sid = btn.dataset.scenario as ScenarioId;
      btn.classList.toggle('active', sid === scenario.id);
      btn.classList.toggle('completed', completedScenarios.includes(sid));
    });

    // Top Award button
    const doneCore = CORE_SCENARIO_IDS.filter((id) =>
      completedScenarios.includes(id),
    ).length;
    this.btnCert.textContent = params.certificateUnlocked
      ? 'Certificate ★'
      : `Award ${doneCore}/${CORE_SCENARIO_IDS.length}`;
    this.btnCert.classList.toggle('cert-ready', params.certificateUnlocked);
    this.btnMute.textContent = params.muted ? 'SFX Off' : 'SFX On';

    // Mission banner
    this.missionTitle.textContent = scenario.title;
    if (scenario.id === 'tutorial' && !completedScenarios.includes('tutorial')) {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      const tapVerb = coarse ? 'Tap' : 'Click';
      if (params.tutorialStep === 0) {
        this.missionGoal.textContent = `Step 1/4: ${tapVerb} the radar grid to drop 3 unlabelled dots (${params.tutorialDotsDropped}/3).`;
      } else if (params.tutorialStep === 1) {
        this.missionGoal.textContent = `Step 2/4: Press "Place Centroids" to drop K=2 star markers.`;
      } else if (params.tutorialStep === 2) {
        this.missionGoal.textContent = `Step 3/4: Press "Next Step" (or Auto-Run) to watch centroids glide!`;
      } else {
        this.missionGoal.textContent = `Step 4/4: Keep stepping until centroids stabilize with green checkmarks!`;
      }
    } else if (scenario.id === 'rings') {
      if (params.mode === 'dbscan') {
        this.missionGoal.textContent =
          'Density Mode (DBSCAN) cleanly traced both concentric rings!';
      } else if (params.ringsTriedKMeans) {
        this.missionGoal.textContent =
          'See how straight Voronoi lines sliced the rings? Click "Switch to Density Mode"!';
      } else {
        this.missionGoal.textContent = scenario.goalText;
      }
    } else {
      this.missionGoal.textContent = scenario.goalText;
    }

    // Status pill
    let statusText = 'Unlabelled';
    let isDone = false;
    if (params.mode === 'dbscan') {
      statusText = 'Density Found ✓';
      isDone = true;
    } else if (params.phase === 'converged') {
      statusText = 'Stabilized ✓';
      isDone = true;
    } else if (params.phase === 'gliding') {
      statusText = 'Gliding...';
    } else if (params.phase === 'assigned') {
      statusText = 'Ready to Step';
    }
    this.missionStatus.textContent = statusText;
    this.missionStatus.classList.toggle('done', isDone);

    // K Picker & Controls
    this.kDisplay.textContent = `K = ${params.k}`;
    this.btnKMinus.disabled = params.k <= 1;
    this.btnKPlus.disabled = params.k >= 6;
    this.modePill.textContent = params.mode === 'dbscan' ? 'DBSCAN' : 'K-Means';
    this.voronoiLabel.textContent = params.showVoronoi ? 'Voronoi On' : 'Voronoi Off';

    if (scenario.optimalK > 0 && completedScenarios.includes(scenario.id)) {
      this.optimalHint.textContent = `Optimal K = ${scenario.optimalK}`;
    } else {
      this.optimalHint.textContent = '';
    }

    this.btnStep.disabled =
      params.mode === 'dbscan' ||
      params.phase === 'uninitialized' ||
      params.phase === 'converged';
    this.btnAuto.textContent = params.autoRunning ? 'Pause Auto' : 'Auto-Run';
    this.btnAuto.disabled =
      params.mode === 'dbscan' || params.dotCount === 0 || params.phase === 'converged';

    // Show Density Mode button on Rings scenario and Sandbox
    const showDensity = scenario.id === 'rings' || scenario.id === 'sandbox';
    this.btnDensity.style.display = showDensity ? 'inline-flex' : 'none';
    this.btnDensity.textContent =
      params.mode === 'dbscan' ? 'Back to K-Means' : 'Switch to Density Mode';

    // Tool buttons
    this.btnToolDot.disabled = !scenario.allowDropDots;
    this.btnToolOutlier.disabled = !scenario.allowDropDots;
    this.btnToolDot.classList.toggle(
      'active',
      scenario.allowDropDots && params.dropMode === 'dot',
    );
    this.btnToolOutlier.classList.toggle(
      'outlier-active',
      scenario.allowDropDots && params.dropMode === 'outlier',
    );

    // Live stats
    this.statDots.textContent = String(params.dotCount);
    this.statIter.textContent = String(params.iteration);
    this.statInertia.textContent =
      params.mode === 'kmeans' && params.phase !== 'uninitialized'
        ? params.inertia.toFixed(1)
        : '--';
    this.statScore.textContent = String(params.score);
  }
}
