import { CONCEPTS, CONCEPT_ORDER, TUTORIAL_STEPS } from './concepts';
import { SHIFTS } from './shifts';
import type { FactorySimulation } from './simulation';
import type { ConceptId, ScreenMode, SimMetrics } from './types';

export interface UIActions {
  onStartGame: () => void;
  onSelectShift: (shiftIndex: number) => void;
  onShiftTask: (stationIndex: number, dir: -1 | 1) => void;
  onToggleKanban: (stationIndex: number) => void;
  onSetAllKanban: (mode: 'push' | 'pull') => void;
  onBoostSpeed: (stationIndex: number) => void;
  onTuneQuality: (stationIndex: number) => void;
  onToggleMute: () => void;
  onDismissConcept: () => void;
  onNextShift: () => void;
  onReplayShift: () => void;
  onOpenGlossary: () => void;
  onCloseGlossary: () => void;
}

export class FactoryUI {
  private root: HTMLElement;
  private actions: UIActions;
  private screen: ScreenMode = 'title';
  private activeConcept: ConceptId | null = null;
  private glossaryOpen = false;
  private muted = false;
  private highestShiftUnlocked = 0;
  private tempCoachHint: { text: string; tone: 'info' | 'warning' | 'success'; until: number } | null = null;
  private lastCompleteMetrics: SimMetrics | null = null;

  // Persistent HUD DOM elements
  private hudTopEl!: HTMLElement;
  private midBannersEl!: HTMLElement;
  private hudBottomEl!: HTMLElement;
  private modalLayerEl!: HTMLElement;

  // Dynamic text refs for fast 10Hz updates without recreating DOM buttons
  private shiftTagEl!: HTMLElement;
  private shiftNameEl!: HTMLElement;
  private kpiThroughputEl!: HTMLElement;
  private kpiWipEl!: HTMLElement;
  private kpiLeadTimeEl!: HTMLElement;
  private kpiDefectsEl!: HTMLElement;
  private kpiProfitEl!: HTMLElement;
  private muteBtnEl!: HTMLButtonElement;

  private flowGoalBarEl!: HTMLElement;
  private flowGoalLabelEl!: HTMLElement;
  private flowGoalFillEl!: HTMLElement;
  private coachBannerEl!: HTMLElement;
  private coachBadgeEl!: HTMLElement;
  private coachTextEl!: HTMLElement;

  private dockEl!: HTMLElement;
  private dockTitleEl!: HTMLElement;
  private dockBadgesEl!: HTMLElement;
  private dockStatsEl!: HTMLElement;
  private btnShiftLeft!: HTMLButtonElement;
  private btnShiftRight!: HTMLButtonElement;
  private btnKanban!: HTMLButtonElement;
  private btnPullAll!: HTMLButtonElement;
  private btnSpeed!: HTMLButtonElement;
  private btnQuality!: HTMLButtonElement;

  private lastSim: FactorySimulation | null = null;

  constructor(root: HTMLElement, actions: UIActions) {
    this.root = root;
    this.actions = actions;
    this.buildShell();
  }

  private buildShell(): void {
    this.root.innerHTML = '';

    // 1. TOP HUD BAR
    this.hudTopEl = document.createElement('div');
    this.hudTopEl.className = 'hud-top';
    this.hudTopEl.innerHTML = `
      <div class="hud-left-group pointer-auto">
        <div class="shift-pill">
          <span class="shift-tag" data-ref="shiftTag">SHIFT 1</span>
          <span class="shift-name" data-ref="shiftName">Bottleneck Basics</span>
        </div>
        <div class="kpi-strip">
          <div class="kpi-item">
            <span class="kpi-label">Throughput</span>
            <span class="kpi-val" data-ref="kpiThroughput">10/m</span>
          </div>
          <div class="kpi-item">
            <span class="kpi-label">WIP</span>
            <span class="kpi-val" data-ref="kpiWip">0</span>
          </div>
          <div class="kpi-item">
            <span class="kpi-label">Lead Time</span>
            <span class="kpi-val" data-ref="kpiLead">12s</span>
          </div>
          <div class="kpi-item">
            <span class="kpi-label">Defects</span>
            <span class="kpi-val" data-ref="kpiDefects">0%</span>
          </div>
          <div class="kpi-item">
            <span class="kpi-label">Daily Profit</span>
            <span class="kpi-val good" data-ref="kpiProfit">$1,200</span>
          </div>
        </div>
      </div>
      <div class="hud-actions pointer-auto">
        <button class="icon-btn" type="button" data-ref="glossaryBtn" title="Lean Glossary">? Terms</button>
        <button class="icon-btn" type="button" data-ref="muteBtn" title="Toggle Sound">SFX ON</button>
      </div>
    `;

    // 2. MID BANNERS (Flow Goal + Coach Walkthrough)
    this.midBannersEl = document.createElement('div');
    this.midBannersEl.className = 'mid-banners';
    this.midBannersEl.innerHTML = `
      <div class="flow-goal-bar" data-ref="flowGoalBar">
        <span data-ref="flowGoalLabel">Takt Goal: ≤3.6s | WIP ≤6</span>
        <div class="goal-track"><div class="goal-fill" data-ref="flowGoalFill"></div></div>
      </div>
      <div class="coach-banner" data-ref="coachBanner">
        <span class="coach-badge" data-ref="coachBadge">STEP 1 / 4</span>
        <span data-ref="coachText">Tap the pulsing red bottleneck station to inspect it.</span>
      </div>
    `;

    const topWrapper = document.createElement('div');
    topWrapper.style.width = '100%';
    topWrapper.appendChild(this.hudTopEl);
    topWrapper.appendChild(this.midBannersEl);

    // 3. BOTTOM STATION CONTROL DOCK
    this.hudBottomEl = document.createElement('div');
    this.hudBottomEl.className = 'hud-bottom';
    this.hudBottomEl.innerHTML = `
      <div class="station-dock pointer-auto" data-ref="dock">
        <div class="station-info">
          <div class="station-title-row">
            <span class="station-title" data-ref="dockTitle">Cutting</span>
            <span data-ref="dockBadges"></span>
          </div>
          <div class="station-stats" data-ref="dockStats">Cycle: 2.0s | Tasks: 2 | WIP: 0</div>
        </div>
        <div class="dock-controls">
          <button class="ctrl-btn primary" type="button" data-ref="btnShiftLeft">← Shift Task</button>
          <button class="ctrl-btn primary" type="button" data-ref="btnShiftRight">Shift Task →</button>
          <button class="ctrl-btn" type="button" data-ref="btnKanban">Kanban: PUSH</button>
          <button class="ctrl-btn" type="button" data-ref="btnPullAll">Pull All</button>
          <button class="ctrl-btn amber" type="button" data-ref="btnSpeed">Speed +</button>
          <button class="ctrl-btn" type="button" data-ref="btnQuality">Tune Quality</button>
        </div>
      </div>
    `;

    // 4. MODAL / TITLE OVERLAY LAYER
    this.modalLayerEl = document.createElement('div');
    this.modalLayerEl.className = 'hidden';

    this.root.appendChild(topWrapper);
    this.root.appendChild(this.hudBottomEl);
    this.root.appendChild(this.modalLayerEl);

    // Cache refs
    const q = <T extends HTMLElement>(ref: string) =>
      this.root.querySelector(`[data-ref="${ref}"]`) as T;

    this.shiftTagEl = q('shiftTag');
    this.shiftNameEl = q('shiftName');
    this.kpiThroughputEl = q('kpiThroughput');
    this.kpiWipEl = q('kpiWip');
    this.kpiLeadTimeEl = q('kpiLead');
    this.kpiDefectsEl = q('kpiDefects');
    this.kpiProfitEl = q('kpiProfit');
    this.muteBtnEl = q<HTMLButtonElement>('muteBtn');

    this.flowGoalBarEl = q('flowGoalBar');
    this.flowGoalLabelEl = q('flowGoalLabel');
    this.flowGoalFillEl = q('flowGoalFill');
    this.coachBannerEl = q('coachBanner');
    this.coachBadgeEl = q('coachBadge');
    this.coachTextEl = q('coachText');

    this.dockEl = q('dock');
    this.dockTitleEl = q('dockTitle');
    this.dockBadgesEl = q('dockBadges');
    this.dockStatsEl = q('dockStats');
    this.btnShiftLeft = q<HTMLButtonElement>('btnShiftLeft');
    this.btnShiftRight = q<HTMLButtonElement>('btnShiftRight');
    this.btnKanban = q<HTMLButtonElement>('btnKanban');
    this.btnPullAll = q<HTMLButtonElement>('btnPullAll');
    this.btnSpeed = q<HTMLButtonElement>('btnSpeed');
    this.btnQuality = q<HTMLButtonElement>('btnQuality');

    // Bind button events
    q<HTMLButtonElement>('glossaryBtn').addEventListener('click', () => {
      this.actions.onOpenGlossary();
    });
    this.muteBtnEl.addEventListener('click', () => {
      this.actions.onToggleMute();
    });
    this.btnShiftLeft.addEventListener('click', () => {
      if (this.lastSim) this.actions.onShiftTask(this.lastSim.selectedStationIndex, -1);
    });
    this.btnShiftRight.addEventListener('click', () => {
      if (this.lastSim) this.actions.onShiftTask(this.lastSim.selectedStationIndex, 1);
    });
    this.btnKanban.addEventListener('click', () => {
      if (this.lastSim) this.actions.onToggleKanban(this.lastSim.selectedStationIndex);
    });
    this.btnPullAll.addEventListener('click', () => {
      if (!this.lastSim) return;
      const allPull = this.lastSim.stations.every((s) => s.mode === 'pull');
      this.actions.onSetAllKanban(allPull ? 'push' : 'pull');
    });
    this.btnSpeed.addEventListener('click', () => {
      if (this.lastSim) this.actions.onBoostSpeed(this.lastSim.selectedStationIndex);
    });
    this.btnQuality.addEventListener('click', () => {
      if (this.lastSim) this.actions.onTuneQuality(this.lastSim.selectedStationIndex);
    });
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.muteBtnEl.textContent = muted ? 'SFX OFF' : 'SFX ON';
  }

  public setHighestShiftUnlocked(idx: number): void {
    this.highestShiftUnlocked = idx;
  }

  public showCoachHint(text: string, tone: 'info' | 'warning' | 'success', durationMs = 5500): void {
    this.tempCoachHint = { text, tone, until: performance.now() + durationMs };
  }

  public setScreen(screen: ScreenMode, completeMetrics?: SimMetrics): void {
    this.screen = screen;
    if (completeMetrics) this.lastCompleteMetrics = completeMetrics;
    this.renderOverlay();
  }

  public showConcept(conceptId: ConceptId | null): void {
    this.activeConcept = conceptId;
    this.updateHudVisibility();
    this.renderOverlay();
  }

  public setGlossaryOpen(open: boolean): void {
    this.glossaryOpen = open;
    this.updateHudVisibility();
    this.renderOverlay();
  }

  private updateHudVisibility(): void {
    const showHud =
      this.screen === 'playing' && !this.activeConcept && !this.glossaryOpen;
    this.hudTopEl.classList.toggle('hidden', !showHud);
    this.midBannersEl.classList.toggle('hidden', !showHud);
    this.hudBottomEl.classList.toggle('hidden', !showHud);
  }

  public sync(sim: FactorySimulation): void {
    this.lastSim = sim;

    this.updateHudVisibility();
    const showHud =
      this.screen === 'playing' && !this.activeConcept && !this.glossaryOpen;

    if (!showHud) return;

    const { metrics, shift } = sim;
    this.shiftTagEl.textContent = shift.code;
    this.shiftNameEl.textContent = shift.name;

    this.kpiThroughputEl.textContent = `${metrics.throughputPerMin.toFixed(1)}/m`;
    this.kpiThroughputEl.className = `kpi-val ${metrics.inFlowState ? 'good' : ''}`;

    this.kpiWipEl.textContent = `${metrics.totalWip}`;
    this.kpiWipEl.className = `kpi-val ${
      metrics.totalWip <= shift.maxWipTarget
        ? 'good'
        : metrics.totalWip >= shift.maxWipTarget + 4
        ? 'bad'
        : 'warn'
    }`;

    this.kpiLeadTimeEl.textContent = `${metrics.leadTimeSec.toFixed(1)}s`;
    this.kpiLeadTimeEl.className = `kpi-val ${
      metrics.leadTimeSec <= shift.taktTimeTarget * sim.stations.length * 1.4
        ? 'good'
        : 'warn'
    }`;

    this.kpiDefectsEl.textContent = `${metrics.defectRatePct.toFixed(1)}%`;
    this.kpiDefectsEl.className = `kpi-val ${
      metrics.defectRatePct <= shift.maxDefectPctTarget ? 'good' : 'bad'
    }`;

    this.kpiProfitEl.textContent = `$${metrics.dailyProfit.toLocaleString()}`;
    this.kpiProfitEl.className = `kpi-val ${metrics.inFlowState ? 'good' : ''}`;

    // Flow goal bar
    this.flowGoalBarEl.classList.toggle('active-flow', metrics.inFlowState);
    if (shift.flowHoldSeconds >= 9999) {
      this.flowGoalLabelEl.textContent = metrics.inFlowState
        ? 'FLOW STATE ACTIVE — Peak Factory Efficiency!'
        : `Goal: Cycle ≤${shift.taktTimeTarget}s · WIP ≤${shift.maxWipTarget} · Defects ≤${shift.maxDefectPctTarget}%`;
      this.flowGoalFillEl.style.width = metrics.inFlowState ? '100%' : '20%';
    } else {
      const pct = Math.round(metrics.flowProgress * 100);
      this.flowGoalLabelEl.textContent = metrics.inFlowState
        ? `FLOW STATE! Holding ${pct}%`
        : `Target: Cycle ≤${shift.taktTimeTarget}s · WIP ≤${shift.maxWipTarget} · Defects ≤${shift.maxDefectPctTarget}%`;
      this.flowGoalFillEl.style.width = `${pct}%`;
    }

    // Coach banner
    const now = performance.now();
    if (this.tempCoachHint && now < this.tempCoachHint.until) {
      this.coachBannerEl.classList.remove('hidden');
      this.coachBannerEl.className = `coach-banner ${this.tempCoachHint.tone}`;
      this.coachBadgeEl.textContent = this.tempCoachHint.tone === 'warning' ? 'ALERT' : 'TIP';
      this.coachTextEl.textContent = this.tempCoachHint.text;
    } else if (shift.guidedTutorial && sim.tutorialStep < TUTORIAL_STEPS.length) {
      const stepInfo = TUTORIAL_STEPS[sim.tutorialStep];
      this.coachBannerEl.classList.remove('hidden');
      this.coachBannerEl.className = `coach-banner ${stepInfo.tone}`;
      this.coachBadgeEl.textContent = stepInfo.badge;
      this.coachTextEl.textContent = stepInfo.text;
    } else if (metrics.inFlowState) {
      this.coachBannerEl.classList.remove('hidden');
      this.coachBannerEl.className = 'coach-banner success';
      this.coachBadgeEl.textContent = 'FLOW STATE';
      this.coachTextEl.textContent =
        'Smooth emerald flow achieved! Every station is paced to Takt Time with low WIP.';
    } else if (metrics.bottleneckIndex !== -1) {
      const bn = sim.stations[metrics.bottleneckIndex];
      this.coachBannerEl.classList.remove('hidden');
      this.coachBannerEl.className = 'coach-banner warning';
      this.coachBadgeEl.textContent = 'BOTTLENECK';
      this.coachTextEl.textContent = `${bn.name} (${bn.cycleTime.toFixed(1)}s) is slowing the line. Tap it to shift tasks to faster neighbors!`;
    } else {
      this.coachBannerEl.classList.remove('hidden');
      this.coachBannerEl.className = 'coach-banner';
      this.coachBadgeEl.textContent = 'ENGINEER';
      this.coachTextEl.textContent =
        metrics.totalWip > shift.maxWipTarget
          ? 'Cycle times are balanced! Switch stations to Kanban PULL to drain excess WIP.'
          : shift.qualityTuneUnlocked && metrics.defectRatePct > shift.maxDefectPctTarget
          ? 'Use "Tune Quality" on high-defect stations to hit Six Sigma quality targets!'
          : shift.subtitle;
    }

    // Bottom Station Dock
    const idx = sim.selectedStationIndex;
    const st = sim.stations[idx];
    if (!st) return;

    const isBn = idx === metrics.bottleneckIndex;
    this.dockEl.classList.toggle('is-bottleneck', isBn);
    this.dockTitleEl.textContent = `${idx + 1}. ${st.name}`;

    const modeBadge =
      st.mode === 'pull'
        ? '<span class="tag-pill tag-pull">KANBAN PULL</span>'
        : '<span class="tag-pill tag-push">PUSH</span>';
    const statusBadge = isBn
      ? '<span class="tag-pill tag-bottleneck">BOTTLENECK</span>'
      : st.cycleTime <= shift.taktTimeTarget
      ? '<span class="tag-pill tag-balanced">ON TAKT</span>'
      : '';
    this.dockBadgesEl.innerHTML = `${statusBadge} ${modeBadge}`;

    this.dockStatsEl.textContent = `Cycle: ${st.cycleTime.toFixed(1)}s | Tasks: ${st.tasks} | Buffer WIP: ${st.buffer}${
      st.mode === 'pull' ? `/${st.kanbanLimit}` : ''
    }${st.qualityTuned ? ' | Six Sigma ✓' : ''}`;

    this.btnShiftLeft.disabled = idx === 0 || st.tasks <= 1 || sim.stations[idx - 1].tasks >= 9;
    this.btnShiftRight.disabled =
      idx === sim.stations.length - 1 || st.tasks <= 1 || sim.stations[idx + 1].tasks >= 9;

    const hlShift = shift.guidedTutorial && sim.tutorialStep === 1 && isBn;
    this.btnShiftLeft.classList.toggle('highlight-pulse', hlShift && !this.btnShiftLeft.disabled);
    this.btnShiftRight.classList.toggle('highlight-pulse', hlShift && !this.btnShiftRight.disabled);

    this.btnKanban.classList.toggle('hidden', !shift.kanbanUnlocked);
    this.btnKanban.textContent = st.mode === 'pull' ? 'Kanban: PULL ✓' : 'Switch to PULL';
    this.btnKanban.classList.toggle('kanban-on', st.mode === 'pull');
    const hlKanban = shift.guidedTutorial && sim.tutorialStep === 2 && st.mode === 'push';
    this.btnKanban.classList.toggle('highlight-pulse', hlKanban);

    this.btnPullAll.classList.toggle('hidden', !shift.kanbanUnlocked);
    const allPull = sim.stations.every((s) => s.mode === 'pull');
    this.btnPullAll.textContent = allPull ? 'All: PULL ✓' : 'Pull All';
    this.btnPullAll.classList.toggle('kanban-on', allPull);

    this.btnSpeed.textContent =
      st.speedBoost === 0 ? 'Speed +1' : st.speedBoost === 1 ? 'Speed +2' : 'Reset Speed';

    this.btnQuality.classList.toggle('hidden', !shift.qualityTuneUnlocked && !st.jammed);
    this.btnQuality.textContent = st.jammed
      ? 'Clear Jam!'
      : st.qualityTuned
      ? 'Quality Tuned ✓'
      : 'Tune Quality';
    this.btnQuality.disabled = !st.jammed && st.qualityTuned;
    this.btnQuality.classList.toggle('kanban-on', st.qualityTuned && !st.jammed);
  }

  private renderOverlay(): void {
    // Priority: Glossary > Concept Pop-up > Title > Shift Complete
    if (this.glossaryOpen) {
      this.modalLayerEl.className = 'overlay-backdrop';
      this.modalLayerEl.innerHTML = `
        <div class="modal-card concept-card">
          <div class="modal-eyebrow">Industrial Engineering Field Guide</div>
          <h2 class="modal-title">Lean & Flow Glossary</h2>
          <div class="glossary-list">
            ${CONCEPT_ORDER.map((id) => {
              const c = CONCEPTS[id];
              return `
                <div class="glossary-entry">
                  <h4>${c.term}</h4>
                  <p>${c.plainDefinition}</p>
                </div>
              `;
            }).join('')}
          </div>
          <div class="modal-actions">
            <button class="cta-btn" type="button" data-action="closeGlossary">Back to Factory</button>
          </div>
        </div>
      `;
      this.modalLayerEl
        .querySelector('[data-action="closeGlossary"]')
        ?.addEventListener('click', () => this.actions.onCloseGlossary());
      return;
    }

    if (this.activeConcept && this.screen === 'playing') {
      const c = CONCEPTS[this.activeConcept];
      this.modalLayerEl.className = 'overlay-backdrop';
      this.modalLayerEl.innerHTML = `
        <div class="modal-card concept-card">
          <div class="modal-eyebrow">${c.eyebrow}</div>
          <h2 class="modal-title">${c.term}</h2>
          <p class="modal-body">${c.plainDefinition}</p>
          <div class="concept-realworld">${c.realWorldExample}</div>
          <div class="modal-actions">
            <button class="cta-btn" type="button" data-action="dismissConcept">Got It!</button>
          </div>
        </div>
      `;
      this.modalLayerEl
        .querySelector('[data-action="dismissConcept"]')
        ?.addEventListener('click', () => this.actions.onDismissConcept());
      return;
    }

    if (this.screen === 'title') {
      this.modalLayerEl.className = 'overlay-backdrop title-mode';
      const shiftButtons = SHIFTS.map(
        (s) => `
          <button class="shift-chip ${s.index === 0 ? 'active' : ''}" type="button" data-shift="${s.index}">
            ${s.code}: ${s.name}
          </button>
        `
      ).join('');

      this.modalLayerEl.innerHTML = `
        <div class="modal-card">
          <div class="modal-eyebrow">Lean Manufacturing & Systems Engineering</div>
          <h1 class="title-logo">FLOW STATE FACTORY</h1>
          <p class="modal-body">
            Step onto the live factory floor! Spot the slowest bottleneck machine, balance tasks across stations, and switch from Push to Kanban Pull to slash Lead Time and unlock emerald Flow State.
          </p>
          <div class="shift-select-row">
            ${shiftButtons}
          </div>
          <div class="modal-actions">
            <button class="cta-btn" type="button" data-action="startGame">START SHIFT</button>
          </div>
        </div>
      `;

      let chosenShift = 0;
      const chips = Array.from(this.modalLayerEl.querySelectorAll<HTMLButtonElement>('[data-shift]'));
      chips.forEach((chip) => {
        chip.addEventListener('click', () => {
          chosenShift = Number(chip.dataset.shift || 0);
          chips.forEach((c) => c.classList.toggle('active', c === chip));
          this.actions.onSelectShift(chosenShift);
        });
      });

      this.modalLayerEl
        .querySelector('[data-action="startGame"]')
        ?.addEventListener('click', () => this.actions.onStartGame());
      return;
    }

    if (this.screen === 'shift_complete' && this.lastCompleteMetrics && this.lastSim) {
      const m = this.lastCompleteMetrics;
      const shift = this.lastSim.shift;
      const hasNext = shift.index + 1 < SHIFTS.length;
      const nextShift = hasNext ? SHIFTS[shift.index + 1] : null;

      this.modalLayerEl.className = 'overlay-backdrop';
      this.modalLayerEl.innerHTML = `
        <div class="modal-card victory-card">
          <div class="modal-eyebrow">${shift.code} COMPLETE — FLOW STATE MASTERED</div>
          <h2 class="modal-title">${shift.name} Cleared!</h2>
          <p class="modal-body">
            Your line hit steady Takt Time with clean WIP buffers and smooth green flow. Great industrial engineering!
          </p>
          <div class="summary-grid">
            <div class="summary-cell">
              <div class="s-lbl">Throughput</div>
              <div class="s-val">${m.throughputPerMin.toFixed(1)} parts/min</div>
            </div>
            <div class="summary-cell">
              <div class="s-lbl">Lead Time</div>
              <div class="s-val">${m.leadTimeSec.toFixed(1)} sec</div>
            </div>
            <div class="summary-cell">
              <div class="s-lbl">WIP Inventory</div>
              <div class="s-val">${m.totalWip} parts</div>
            </div>
            <div class="summary-cell">
              <div class="s-lbl">Daily Profit</div>
              <div class="s-val">$${m.dailyProfit.toLocaleString()}</div>
            </div>
          </div>
          <div class="modal-actions">
            ${
              hasNext && nextShift
                ? `<button class="cta-btn" type="button" data-action="nextShift">Next: ${nextShift.code}</button>`
                : ''
            }
            <button class="cta-btn secondary" type="button" data-action="replayShift">Replay Shift</button>
          </div>
        </div>
      `;

      this.modalLayerEl
        .querySelector('[data-action="nextShift"]')
        ?.addEventListener('click', () => this.actions.onNextShift());
      this.modalLayerEl
        .querySelector('[data-action="replayShift"]')
        ?.addEventListener('click', () => this.actions.onReplayShift());
      return;
    }

    this.modalLayerEl.className = 'hidden';
    this.modalLayerEl.innerHTML = '';
  }
}
