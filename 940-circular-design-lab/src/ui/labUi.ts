import { GLOSSARY_ENTRIES } from '../data/glossary';
import { AUDIT_ORDER, BADGES, PRODUCT_AUDITS, TUTORIAL_STEPS } from '../data/products';
import { getEngineerRank } from '../sim/lcaEngine';
import type {
  AuditControlsState,
  AuditId,
  AuditResult,
  ConceptPopup,
  EnergySource,
  EolMode,
  SavedLabProgress,
  ShippingMode,
  StageId,
} from '../types';

export interface LabUICallbacks {
  onStartLab: () => void;
  onSelectAudit: (id: AuditId) => void;
  onSelectStage: (stage: StageId) => void;
  onUpdateControls: (patch: Partial<AuditControlsState>, source?: 'slider' | 'dial' | 'choice') => void;
  onToggleCompare: () => void;
  onToggleMute: () => void;
  onTutorialNext: () => void;
  onTutorialPrev: () => void;
  onTutorialSkip: () => void;
  onRestartTutorial: () => void;
  onDismissPopup: () => void;
}

const STAGE_LIST: Array<{ id: StageId; num: string; label: string }> = [
  { id: 'extraction', num: '1', label: 'Extract' },
  { id: 'manufacturing', num: '2', label: 'Factory' },
  { id: 'shipping', num: '3', label: 'Ship' },
  { id: 'use', num: '4', label: 'Reuse' },
  { id: 'eol', num: '5', label: 'Cycle' },
];

export class LabUI {
  private cb: LabUICallbacks;
  private toastTimer: number | null = null;
  private lastRenderedStage: StageId | null = null;
  private lastRenderedAudit: AuditId | null = null;

  // Cached DOM references
  private titleOverlay: HTMLElement;
  private rankText: HTMLElement;
  private auditTabsEl: HTMLElement;
  private badgesBtnCount: HTMLElement;
  private muteBtn: HTMLButtonElement;
  private questionRibbon: HTMLElement;
  private depletionBanner: HTMLElement;
  private footprintStrip: HTMLElement;
  private stageTabsEl: HTMLElement;
  private inspectorBody: HTMLElement;
  private compareBtn: HTMLButtonElement;
  private nextStageBtn: HTMLButtonElement;

  private tutorialDock: HTMLElement;
  private tutorialStepLabel: HTMLElement;
  private tutorialTitle: HTMLElement;
  private tutorialBody: HTMLElement;
  private tutorialHint: HTMLElement;
  private tutorialPrevBtn: HTMLButtonElement;
  private tutorialNextBtn: HTMLButtonElement;

  private conceptModal: HTMLElement;
  private conceptBadge: HTMLElement;
  private conceptTitle: HTMLElement;
  private conceptBody: HTMLElement;
  private conceptTakeaway: HTMLElement;

  private glossaryModal: HTMLElement;
  private badgesModal: HTMLElement;
  private badgesGrid: HTMLElement;
  private badgeToast: HTMLElement;

  constructor(callbacks: LabUICallbacks) {
    this.cb = callbacks;

    this.titleOverlay = this.must('#title-overlay');
    this.rankText = this.must('#rank-text');
    this.auditTabsEl = this.must('#audit-tabs');
    this.badgesBtnCount = this.must('#badges-count');
    this.muteBtn = this.must('#mute-btn') as HTMLButtonElement;
    this.questionRibbon = this.must('#question-ribbon');
    this.depletionBanner = this.must('#depletion-banner');
    this.footprintStrip = this.must('#footprint-strip');
    this.stageTabsEl = this.must('#stage-tabs');
    this.inspectorBody = this.must('#inspector-body');
    this.compareBtn = this.must('#compare-btn') as HTMLButtonElement;
    this.nextStageBtn = this.must('#next-stage-btn') as HTMLButtonElement;

    this.tutorialDock = this.must('#tutorial-dock');
    this.tutorialStepLabel = this.must('#tutorial-step-label');
    this.tutorialTitle = this.must('#tutorial-title');
    this.tutorialBody = this.must('#tutorial-body');
    this.tutorialHint = this.must('#tutorial-hint');
    this.tutorialPrevBtn = this.must('#tutorial-prev-btn') as HTMLButtonElement;
    this.tutorialNextBtn = this.must('#tutorial-next-btn') as HTMLButtonElement;

    this.conceptModal = this.must('#concept-modal');
    this.conceptBadge = this.must('#concept-badge');
    this.conceptTitle = this.must('#concept-title');
    this.conceptBody = this.must('#concept-body');
    this.conceptTakeaway = this.must('#concept-takeaway');

    this.glossaryModal = this.must('#glossary-modal');
    this.badgesModal = this.must('#badges-modal');
    this.badgesGrid = this.must('#badges-grid');
    this.badgeToast = this.must('#badge-toast');

    this.bindStaticEvents();
    this.renderGlossaryOnce();
  }

  private must(selector: string): HTMLElement {
    const el = document.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`Missing required DOM element: ${selector}`);
    return el;
  }

  private bindStaticEvents(): void {
    this.must('#start-lab-btn').addEventListener('click', () => this.cb.onStartLab());
    this.muteBtn.addEventListener('click', () => this.cb.onToggleMute());
    this.compareBtn.addEventListener('click', () => this.cb.onToggleCompare());

    this.nextStageBtn.addEventListener('click', () => {
      const current = this.lastRenderedStage ?? 'extraction';
      const idx = STAGE_LIST.findIndex((s) => s.id === current);
      const next = STAGE_LIST[(idx + 1) % STAGE_LIST.length].id;
      this.cb.onSelectStage(next);
    });

    this.must('#help-tutorial-btn').addEventListener('click', () => this.cb.onRestartTutorial());
    this.must('#glossary-btn').addEventListener('click', () => this.glossaryModal.classList.remove('hidden'));
    this.must('#close-glossary-btn').addEventListener('click', () => this.glossaryModal.classList.add('hidden'));
    this.must('#badges-btn').addEventListener('click', () => this.badgesModal.classList.remove('hidden'));
    this.must('#close-badges-btn').addEventListener('click', () => this.badgesModal.classList.add('hidden'));

    this.tutorialPrevBtn.addEventListener('click', () => this.cb.onTutorialPrev());
    this.tutorialNextBtn.addEventListener('click', () => this.cb.onTutorialNext());
    this.must('#tutorial-skip-btn').addEventListener('click', () => this.cb.onTutorialSkip());
    this.must('#concept-ok-btn').addEventListener('click', () => this.cb.onDismissPopup());

    // Close modals when clicking backdrop
    this.glossaryModal.addEventListener('click', (e) => {
      if (e.target === this.glossaryModal) this.glossaryModal.classList.add('hidden');
    });
    this.badgesModal.addEventListener('click', (e) => {
      if (e.target === this.badgesModal) this.badgesModal.classList.add('hidden');
    });
  }

  private renderGlossaryOnce(): void {
    const list = this.must('#glossary-list');
    list.innerHTML = GLOSSARY_ENTRIES.map(
      (entry) => `
      <div class="glossary-item">
        <div class="glossary-term">
          <span>${entry.term}</span>
          <span class="glossary-cat">${entry.category}</span>
        </div>
        <p class="glossary-def">${entry.plainDefinition}</p>
        <p class="glossary-ex">Example: ${entry.realWorldExample}</p>
      </div>`,
    ).join('');
  }

  setTitleVisible(visible: boolean): void {
    this.titleOverlay.classList.toggle('hidden', !visible);
    document.querySelector('.app-shell')?.classList.toggle('title-mode', visible);
  }

  setMuted(muted: boolean): void {
    this.muteBtn.textContent = muted ? '🔇 Muted' : '🔊 Audio';
    this.muteBtn.setAttribute('aria-pressed', String(muted));
  }

  showConceptPopup(popup: ConceptPopup | null): void {
    if (!popup) {
      this.conceptModal.classList.add('hidden');
      return;
    }
    this.conceptBadge.textContent = popup.badgeText;
    this.conceptTitle.textContent = popup.title;
    this.conceptBody.textContent = popup.body;
    this.conceptTakeaway.textContent = popup.takeaway;
    this.conceptModal.classList.remove('hidden');
  }

  showToast(message: string): void {
    this.badgeToast.textContent = message;
    this.badgeToast.classList.add('visible');
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.badgeToast.classList.remove('visible');
    }, 3400);
  }

  renderTutorial(stepIndex: number): void {
    if (stepIndex < 0 || stepIndex >= TUTORIAL_STEPS.length) {
      this.tutorialDock.classList.add('hidden');
      return;
    }
    const step = TUTORIAL_STEPS[stepIndex];
    this.tutorialStepLabel.textContent = `Lab Guide · Step ${stepIndex + 1} of ${TUTORIAL_STEPS.length}`;
    this.tutorialTitle.textContent = step.title;
    this.tutorialBody.textContent = step.body;
    this.tutorialHint.textContent = step.hint;
    this.tutorialPrevBtn.style.display = stepIndex === 0 ? 'none' : 'inline-flex';
    this.tutorialNextBtn.textContent = stepIndex === TUTORIAL_STEPS.length - 1 ? 'Start Auditing!' : 'Next →';
    this.tutorialDock.classList.remove('hidden');
  }

  renderAll(
    auditId: AuditId,
    activeStage: StageId,
    controls: AuditControlsState,
    result: AuditResult,
    progress: SavedLabProgress,
  ): void {
    const spec = PRODUCT_AUDITS[auditId];
    const totalScore = progress.bestScores.bags + progress.bestScores.bottles + progress.bestScores.cups;
    const rank = getEngineerRank(totalScore, progress.unlockedBadges.length);
    this.rankText.textContent = `${rank} · ${totalScore} pts`;
    this.badgesBtnCount.textContent = `${progress.unlockedBadges.length}/${BADGES.length}`;

    // Audit Switcher Tabs
    this.auditTabsEl.innerHTML = AUDIT_ORDER.map((id) => {
      const a = PRODUCT_AUDITS[id];
      const done = progress.completedAudits.includes(id);
      const isActive = id === auditId;
      return `<button class="audit-tab ${isActive ? 'active' : ''}" data-audit="${id}">
        <span>${a.shortTitle}</span>
        ${done ? '<span class="check-dot">★</span>' : ''}
      </button>`;
    }).join('');
    this.auditTabsEl.querySelectorAll<HTMLButtonElement>('[data-audit]').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onSelectAudit(btn.dataset.audit as AuditId));
    });

    this.questionRibbon.textContent = spec.question;

    // Depletion warning banner
    this.depletionBanner.classList.toggle('visible', result.waterDepletionWarning);

    // Live Footprint Bars
    this.renderFootprintBars(auditId, controls, result);

    // Stage Tabs
    this.stageTabsEl.innerHTML = STAGE_LIST.map(
      (s) => `<button class="stage-tab ${s.id === activeStage ? 'active' : ''}" data-stage="${s.id}">
        <span>${s.num}</span>
        <span>${s.label}</span>
      </button>`,
    ).join('');
    this.stageTabsEl.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onSelectStage(btn.dataset.stage as StageId));
    });

    // Compare footer button
    const alt = spec.alternatives[controls.compareIndex];
    const otherAlt = spec.alternatives[controls.compareIndex === 0 ? 1 : 0];
    this.compareBtn.textContent = `Compare: vs ${alt.shortName} (Swap to ${otherAlt.shortName})`;

    // Rebuild Inspector Body if stage/audit changed, or update live values cleanly
    const needsRebuild = this.lastRenderedStage !== activeStage || this.lastRenderedAudit !== auditId;
    this.lastRenderedStage = activeStage;
    this.lastRenderedAudit = auditId;

    if (needsRebuild) {
      this.buildStageInspector(auditId, activeStage, controls, result);
    } else {
      this.patchStageInspector(auditId, activeStage, controls, result);
    }

    // Update Badges Modal Grid
    this.badgesGrid.innerHTML = BADGES.map((b) => {
      const unlocked = progress.unlockedBadges.includes(b.id);
      return `<div class="badge-card ${unlocked ? 'unlocked' : ''}">
        <div class="badge-head"><span>${b.icon}</span><span>${b.title}</span></div>
        <div class="badge-desc">${b.description}</div>
      </div>`;
    }).join('');
  }

  private renderFootprintBars(auditId: AuditId, controls: AuditControlsState, result: AuditResult): void {
    const alt = PRODUCT_AUDITS[auditId].alternatives[controls.compareIndex];

    const co2G = Math.round(result.co2PerUseKg * 1000);
    const altCo2G = Math.round(alt.co2PerUseKg * 1000);
    const co2Max = Math.max(120, altCo2G * 2.2, co2G * 1.1);
    const co2Pct = Math.min(100, (co2G / co2Max) * 100);
    const altCo2Pct = Math.min(98, (altCo2G / co2Max) * 100);

    const waterVal = result.waterPerUseL;
    const waterMax = Math.max(12, alt.waterPerUseL * 2.4, waterVal * 1.1);
    const waterPct = Math.min(100, (waterVal / waterMax) * 100);
    const altWaterPct = Math.min(98, (alt.waterPerUseL / waterMax) * 100);

    const energyWh = Math.round(result.energyPerUseKwh * 1000);
    const altEnergyWh = Math.round(alt.energyPerUseKwh * 1000);
    const energyMax = Math.max(400, altEnergyWh * 2.2, energyWh * 1.1);
    const energyPct = Math.min(100, (energyWh / energyMax) * 100);
    const altEnergyPct = Math.min(98, (altEnergyWh / energyMax) * 100);

    const circPct = result.circularityPct;

    this.footprintStrip.innerHTML = `
      <div class="metric-box">
        <div class="metric-head"><span>Carbon / use</span><span class="metric-val">${co2G}g CO₂e</span></div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${co2Pct.toFixed(1)}%;background:${co2G <= altCo2G ? '#4EA178' : '#E0795E'}"></div>
          <div class="bar-marker" style="left:${altCo2Pct.toFixed(1)}%" title="${alt.shortName}: ${altCo2G}g"></div>
        </div>
        <div class="metric-sub">${alt.shortName}: ${altCo2G}g</div>
      </div>
      <div class="metric-box">
        <div class="metric-head"><span>Water / use</span><span class="metric-val">${waterVal.toFixed(1)} L</span></div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${waterPct.toFixed(1)}%;background:${result.waterDepletionWarning ? '#D95B52' : '#5B9FD4'}"></div>
          <div class="bar-marker" style="left:${altWaterPct.toFixed(1)}%" title="${alt.shortName}: ${alt.waterPerUseL}L"></div>
        </div>
        <div class="metric-sub">${alt.shortName}: ${alt.waterPerUseL.toFixed(1)} L</div>
      </div>
      <div class="metric-box">
        <div class="metric-head"><span>Energy / use</span><span class="metric-val">${energyWh} Wh</span></div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${energyPct.toFixed(1)}%;background:${energyWh <= altEnergyWh ? '#4EA178' : '#E2A83B'}"></div>
          <div class="bar-marker" style="left:${altEnergyPct.toFixed(1)}%" title="${alt.shortName}: ${altEnergyWh}Wh"></div>
        </div>
        <div class="metric-sub">${alt.shortName}: ${altEnergyWh} Wh</div>
      </div>
      <div class="metric-box">
        <div class="metric-head"><span>Circularity</span><span class="metric-val">${circPct}%</span></div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${circPct}%;background:${circPct >= 75 ? '#3FA89A' : '#8E73CC'}"></div>
          <div class="bar-marker" style="left:${alt.circularityPct}%" title="${alt.shortName}: ${alt.circularityPct}%"></div>
        </div>
        <div class="metric-sub">${alt.shortName}: ${alt.circularityPct}%</div>
      </div>
    `;
  }

  private buildStageInspector(
    auditId: AuditId,
    stage: StageId,
    controls: AuditControlsState,
    result: AuditResult,
  ): void {
    const spec = PRODUCT_AUDITS[auditId];
    const hero = spec.hero;

    if (stage === 'extraction') {
      this.inspectorBody.innerHTML = `
        <div class="stage-title-row">
          <h2 class="stage-heading">1. Raw Material Extraction</h2>
          <span class="stage-tag">Resource Sliders</span>
        </div>
        <p class="stage-desc">Adjust farming & mining inputs for your <strong>${hero.shortName}</strong>. Heavy virgin extraction drains fresh water!</p>

        <div class="control-group">
          <div class="control-label-row">
            <span>${hero.extractionLabel}</span>
            <span class="control-value-pill" id="val-recycled">${controls.recycledPct}%</span>
          </div>
          <input id="slider-recycled" class="lab-slider" type="range" min="0" max="100" step="5" value="${controls.recycledPct}">
          <div class="slider-scale-hints"><span>0% Virgin Raw</span><span>100% Recycled</span></div>
        </div>

        <div class="control-group">
          <div class="control-label-row">
            <span>${hero.waterLabel}</span>
            <span class="control-value-pill" id="val-water-eff">${controls.waterEfficiency}%</span>
          </div>
          <input id="slider-water-eff" class="lab-slider" type="range" min="0" max="100" step="5" value="${controls.waterEfficiency}">
          <div class="slider-scale-hints"><span>Flood / High-Water</span><span>Drip / Closed-Loop</span></div>
        </div>

        <div class="breakeven-box" id="extraction-status"></div>
      `;

      const recycledInput = this.must('#slider-recycled') as HTMLInputElement;
      const waterInput = this.must('#slider-water-eff') as HTMLInputElement;
      recycledInput.addEventListener('input', () => {
        this.cb.onUpdateControls({ recycledPct: Number(recycledInput.value) }, 'slider');
      });
      waterInput.addEventListener('input', () => {
        this.cb.onUpdateControls({ waterEfficiency: Number(waterInput.value) }, 'slider');
      });
    } else if (stage === 'manufacturing') {
      this.inspectorBody.innerHTML = `
        <div class="stage-title-row">
          <h2 class="stage-heading">2. Factory Floor Energy</h2>
          <span class="stage-tag">Energy Dial</span>
        </div>
        <p class="stage-desc">Turn the <strong>${hero.manufacturingLabel}</strong> dial to switch power sources and cut embodied carbon in real time.</p>

        <div class="dial-container">
          <div class="dial-visual" id="energy-dial-svg" title="Tap dial to cycle power source"></div>
          <div class="dial-options">
            <button class="choice-btn" data-energy="coal">
              <span>🏭 Coal / Fossil Grid<span class="choice-sub">Highest factory CO₂</span></span>
              <span class="choice-badge" style="background:#FCE0DC;color:#A83A31">100% CO₂</span>
            </button>
            <button class="choice-btn" data-energy="gas">
              <span>🔥 Natural Gas Grid<span class="choice-sub">Medium embodied carbon</span></span>
              <span class="choice-badge" style="background:#FDF0D5;color:#8F5C14">56% CO₂</span>
            </button>
            <button class="choice-btn" data-energy="renewable">
              <span>☀️ Solar & Wind Grid<span class="choice-sub">Clean renewable factory</span></span>
              <span class="choice-badge" style="background:#D9F2E4;color:#256B49">14% CO₂</span>
            </button>
          </div>
        </div>

        <div class="breakeven-box" id="mfg-status"></div>
      `;

      const cycleEnergy = () => {
        const order: EnergySource[] = ['coal', 'gas', 'renewable'];
        const cur = this.inspectorBody.querySelector<HTMLButtonElement>('[data-energy].active')?.dataset
          .energy as EnergySource | undefined;
        const next = order[(order.indexOf(cur ?? 'coal') + 1) % order.length];
        this.cb.onUpdateControls({ energySource: next }, 'dial');
      };
      this.must('#energy-dial-svg').addEventListener('click', cycleEnergy);

      this.inspectorBody.querySelectorAll<HTMLButtonElement>('[data-energy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.cb.onUpdateControls({ energySource: btn.dataset.energy as EnergySource }, 'dial');
        });
      });
    } else if (stage === 'shipping') {
      this.inspectorBody.innerHTML = `
        <div class="stage-title-row">
          <h2 class="stage-heading">3. Shipping & Freight</h2>
          <span class="stage-tag">Logistics</span>
        </div>
        <p class="stage-desc">Compare global supply chains vs. regional rail and local electric delivery trucks.</p>

        <div class="dial-options">
          <button class="choice-btn" data-ship="global">
            <span>🚢 Global Air & Sea Freight<span class="choice-sub">Long-distance overseas transport</span></span>
            <span class="choice-badge" style="background:#FCE0DC;color:#A83A31">High</span>
          </button>
          <button class="choice-btn" data-ship="rail">
            <span>🚆 Regional Electric Rail<span class="choice-sub">Efficient bulk regional freight</span></span>
            <span class="choice-badge" style="background:#FDF0D5;color:#8F5C14">-64% CO₂</span>
          </button>
          <button class="choice-btn" data-ship="local_ev">
            <span>⚡ Local Electric Truck<span class="choice-sub">Short-haul renewable delivery</span></span>
            <span class="choice-badge" style="background:#D9F2E4;color:#256B49">-88% CO₂</span>
          </button>
        </div>

        <div class="breakeven-box" id="ship-status"></div>
      `;

      this.inspectorBody.querySelectorAll<HTMLButtonElement>('[data-ship]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.cb.onUpdateControls({ shippingMode: btn.dataset.ship as ShippingMode }, 'choice');
        });
      });
    } else if (stage === 'use') {
      this.inspectorBody.innerHTML = `
        <div class="stage-title-row">
          <h2 class="stage-heading">4. Use & Reuse Counter</h2>
          <span class="stage-tag">Break-Even Lab</span>
        </div>
        <p class="stage-desc">Divide the upfront footprint across real-life reuses to find the exact <strong>Break-Even Point</strong>!</p>

        <div class="control-group">
          <div class="control-label-row">
            <span>${hero.usePhaseLabel}</span>
            <span class="control-value-pill" id="val-reuses">${controls.reuses} uses</span>
          </div>
          <input id="slider-reuses" class="lab-slider" type="range" min="1" max="${hero.maxReuses}" step="1" value="${controls.reuses}">
          <div class="slider-scale-hints"><span>1 use</span><span>75 uses</span><span>${hero.maxReuses} uses</span></div>
          <div class="stepper-row">
            <button class="step-btn" data-delta="-10">−10</button>
            <button class="step-btn" data-delta="-1">−1</button>
            <button class="step-btn" data-delta="1">+1</button>
            <button class="step-btn" data-delta="10">+10</button>
          </div>
        </div>

        <div class="breakeven-box" id="reuse-status"></div>
      `;

      const reuseInput = this.must('#slider-reuses') as HTMLInputElement;
      reuseInput.addEventListener('input', () => {
        this.cb.onUpdateControls({ reuses: Number(reuseInput.value) }, 'slider');
      });
      this.inspectorBody.querySelectorAll<HTMLButtonElement>('[data-delta]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const delta = Number(btn.dataset.delta);
          const cur = Number(reuseInput.value);
          const next = Math.max(1, Math.min(hero.maxReuses, cur + delta));
          reuseInput.value = String(next);
          this.cb.onUpdateControls({ reuses: next }, 'choice');
        });
      });
    } else {
      this.inspectorBody.innerHTML = `
        <div class="stage-title-row">
          <h2 class="stage-heading">5. End-of-Life Pathway</h2>
          <span class="stage-tag">Cradle-to-Cradle</span>
        </div>
        <p class="stage-desc">Decide what happens when your <strong>${hero.shortName}</strong> wears out—landfill waste or modular circularity?</p>

        <div class="dial-options">
          <button class="choice-btn" data-eol="landfill">
            <span>🗑️ Landfill (Cradle-to-Grave)<span class="choice-sub">0% reclaimed · methane waste</span></span>
            <span class="choice-badge" style="background:#FCE0DC;color:#A83A31">Linear</span>
          </button>
          <button class="choice-btn" data-eol="incineration">
            <span>🔥 Incineration<span class="choice-sub">Small heat recovery · high smoke CO₂</span></span>
            <span class="choice-badge" style="background:#FDF0D5;color:#8F5C14">10% Recov</span>
          </button>
          <button class="choice-btn" data-eol="downcycling">
            <span>🔄 Downcycling<span class="choice-sub">Shredded into lower-grade filler</span></span>
            <span class="choice-badge" style="background:#DFF0FB;color:#2C6D99">36% Recov</span>
          </button>
          <button class="choice-btn" data-eol="modular">
            <span>♻️ Cradle-to-Cradle Modular Repair<span class="choice-sub">Reclaims 72% embodied value!</span></span>
            <span class="choice-badge" style="background:#D9F2E4;color:#256B49">Circular!</span>
          </button>
        </div>

        <div class="breakeven-box" id="eol-status"></div>
      `;

      this.inspectorBody.querySelectorAll<HTMLButtonElement>('[data-eol]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.cb.onUpdateControls({ eolMode: btn.dataset.eol as EolMode }, 'choice');
        });
      });
    }

    this.patchStageInspector(auditId, stage, controls, result);
  }

  private patchStageInspector(
    auditId: AuditId,
    stage: StageId,
    controls: AuditControlsState,
    result: AuditResult,
  ): void {
    const spec = PRODUCT_AUDITS[auditId];

    if (stage === 'extraction') {
      const rEl = document.querySelector<HTMLInputElement>('#slider-recycled');
      const wEl = document.querySelector<HTMLInputElement>('#slider-water-eff');
      if (rEl && Number(rEl.value) !== controls.recycledPct) rEl.value = String(controls.recycledPct);
      if (wEl && Number(wEl.value) !== controls.waterEfficiency) wEl.value = String(controls.waterEfficiency);

      const valR = document.querySelector('#val-recycled');
      const valW = document.querySelector('#val-water-eff');
      if (valR) valR.textContent = `${controls.recycledPct}%`;
      if (valW) valW.textContent = `${controls.waterEfficiency}%`;

      const status = document.querySelector('#extraction-status');
      if (status) {
        status.classList.toggle('won', !result.waterDepletionWarning && result.waterStressPct <= 30);
        status.innerHTML = result.waterDepletionWarning
          ? `<strong>⚠️ Water Depletion Risk (${result.waterStressPct}% stress):</strong> −15 pts penalty active! Increase recycled fiber or water efficiency.`
          : `<strong>Extraction Water Stress: ${result.waterStressPct}%</strong> · Extraction CO₂: ${(result.breakdown.extractionCo2 * 1000).toFixed(0)}g upfront.`;
      }
    } else if (stage === 'manufacturing') {
      this.inspectorBody.querySelectorAll<HTMLButtonElement>('[data-energy]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.energy === controls.energySource);
      });
      const dialEl = document.querySelector('#energy-dial-svg');
      if (dialEl) {
        const angle = controls.energySource === 'coal' ? -55 : controls.energySource === 'gas' ? 0 : 55;
        const color =
          controls.energySource === 'coal' ? '#D95B52' : controls.energySource === 'gas' ? '#E2A83B' : '#3FA89A';
        dialEl.innerHTML = `
          <svg viewBox="0 0 110 110" width="108" height="108">
            <circle cx="55" cy="55" r="46" fill="#FFFFFF" stroke="#D5E2DA" stroke-width="4"/>
            <path d="M 22 72 A 38 38 0 0 1 88 72" fill="none" stroke="#E8EFEA" stroke-width="9" stroke-linecap="round"/>
            <path d="M 22 72 A 38 38 0 0 1 55 17" fill="none" stroke="#F0A39A" stroke-width="9" stroke-linecap="round"/>
            <path d="M 55 17 A 38 38 0 0 1 88 72" fill="none" stroke="#78C9A2" stroke-width="9" stroke-linecap="round"/>
            <g transform="translate(55,55) rotate(${angle})">
              <line x1="0" y1="6" x2="0" y2="-30" stroke="${color}" stroke-width="5" stroke-linecap="round"/>
              <circle cx="0" cy="0" r="9" fill="${color}" stroke="#FFFFFF" stroke-width="3"/>
            </g>
            <text x="55" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#4A5D54">TAP DIAL</text>
          </svg>
        `;
      }
      const status = document.querySelector('#mfg-status');
      if (status) {
        status.classList.toggle('won', controls.energySource === 'renewable');
        status.innerHTML = `<strong>Factory Embodied Carbon:</strong> ${(result.breakdown.manufacturingCo2 * 1000).toFixed(0)}g CO₂e upfront (${controls.energySource === 'renewable' ? 'Clean Solar/Wind!' : 'Try Solar & Wind to slash CO₂!'}).`;
      }
    } else if (stage === 'shipping') {
      this.inspectorBody.querySelectorAll<HTMLButtonElement>('[data-ship]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.ship === controls.shippingMode);
      });
      const status = document.querySelector('#ship-status');
      if (status) {
        status.classList.toggle('won', controls.shippingMode === 'local_ev');
        status.innerHTML = `<strong>Shipping Footprint:</strong> ${(result.breakdown.shippingCo2 * 1000).toFixed(0)}g CO₂e upfront.`;
      }
    } else if (stage === 'use') {
      const rEl = document.querySelector<HTMLInputElement>('#slider-reuses');
      if (rEl && Number(rEl.value) !== controls.reuses) rEl.value = String(controls.reuses);
      const valR = document.querySelector('#val-reuses');
      if (valR) valR.textContent = `${controls.reuses} uses`;

      const status = document.querySelector('#reuse-status');
      if (status) {
        const [alt0, alt1] = spec.alternatives;
        const [be0, be1] = result.breakEvenReuses;
        status.classList.toggle('won', result.beatsBoth);
        status.innerHTML = `
          <div><strong>Break-Even vs ${alt0.shortName}:</strong> ${be0} uses ${result.beatsAlt[0] ? '✓ Beaten!' : `(need +${Math.max(0, be0 - controls.reuses)})`}</div>
          <div><strong>Break-Even vs ${alt1.shortName}:</strong> ${be1} uses ${result.beatsAlt[1] ? '✓ Beaten!' : `(need +${Math.max(0, be1 - controls.reuses)})`}</div>
        `;
      }
    } else {
      this.inspectorBody.querySelectorAll<HTMLButtonElement>('[data-eol]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.eol === controls.eolMode);
      });
      const status = document.querySelector('#eol-status');
      if (status) {
        status.classList.toggle('won', controls.eolMode === 'modular');
        const savedG = Math.round(Math.max(0, -result.breakdown.eolCo2Delta * 1000));
        status.innerHTML =
          controls.eolMode === 'modular'
            ? `<strong>Cradle-to-Cradle Active!</strong> Reclaimed ${savedG}g embodied CO₂e · Circularity: ${result.circularityPct}%`
            : `<strong>Linear / Partial Loop:</strong> Circularity is ${result.circularityPct}%. Switch to Modular Repair to close the loop!`;
      }
    }
  }
}
