import { CONCEPTS, ORDERS } from './data';
import { GameStateSnapshot, IonType, LithoStage, SaveData } from './types';

export interface HudActions {
  onStartGame: () => void;
  onSpinHoldChange: (holding: boolean) => void;
  onSpinTap: () => void;
  onNudgeMask: (dx: number, dy: number) => void;
  onFireEuv: () => void;
  onEtchAction: () => void;
  onSelectIon: (ion: IonType) => void;
  onHepa: () => void;
  onStabilizeThermal: () => void;
  onSealPressure: () => void;
  onDismissConcept: () => void;
  onRetryOrder: () => void;
  onNextOrder: () => void;
  onToggleMute: () => boolean;
}

export class FabHud {
  private actions: HudActions;
  private titleOverlay: HTMLElement;
  private startBtn: HTMLButtonElement;
  private titleRecord: HTMLElement;
  private uiLayer: HTMLElement;

  private hudOrderName: HTMLElement;
  private hudLayer: HTMLElement;
  private hudYield: HTMLElement;
  private hudScore: HTMLElement;
  private hudDust: HTMLElement;
  private pillDust: HTMLElement;
  private pillThermal: HTMLElement;
  private hudThermal: HTMLElement;
  private pillPressure: HTMLElement;
  private hudPressure: HTMLElement;
  private mentorTipText: HTMLElement;
  private actionConsole: HTMLElement;
  private stageChips: HTMLElement[];

  private conceptModal: HTMLElement;
  private conceptTag: HTMLElement;
  private conceptTitle: HTMLElement;
  private conceptBody: HTMLElement;
  private conceptFact: HTMLElement;

  private summaryModal: HTMLElement;
  private summaryTag: HTMLElement;
  private summaryTitle: HTMLElement;
  private sumYield: HTMLElement;
  private sumDies: HTMLElement;
  private sumGrade: HTMLElement;
  private summaryFeedback: HTMLElement;
  private summaryUnlock: HTMLElement;
  private btnSummaryNext: HTMLButtonElement;

  private glossaryModal: HTMLElement;
  private glossaryList: HTMLElement;
  private btnMute: HTMLButtonElement;

  private lastRenderedStage: LithoStage | null = null;
  private lastOrderId = -1;
  private lastConceptId: string | null = null;
  private lastSummaryKey = '';

  constructor(actions: HudActions) {
    this.actions = actions;

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.startBtn = document.getElementById('start-btn') as HTMLButtonElement;
    this.titleRecord = document.getElementById('title-record')!;
    this.uiLayer = document.getElementById('ui-layer')!;

    this.hudOrderName = document.getElementById('hud-order-name')!;
    this.hudLayer = document.getElementById('hud-layer')!;
    this.hudYield = document.getElementById('hud-yield')!;
    this.hudScore = document.getElementById('hud-score')!;
    this.hudDust = document.getElementById('hud-dust')!;
    this.pillDust = document.getElementById('pill-dust')!;
    this.pillThermal = document.getElementById('pill-thermal')!;
    this.hudThermal = document.getElementById('hud-thermal')!;
    this.pillPressure = document.getElementById('pill-pressure')!;
    this.hudPressure = document.getElementById('hud-pressure')!;
    this.mentorTipText = document.getElementById('mentor-tip-text')!;
    this.actionConsole = document.getElementById('action-console')!;
    this.stageChips = Array.from(document.querySelectorAll('.stage-chip'));

    this.conceptModal = document.getElementById('concept-modal')!;
    this.conceptTag = document.getElementById('concept-tag')!;
    this.conceptTitle = document.getElementById('concept-title')!;
    this.conceptBody = document.getElementById('concept-body')!;
    this.conceptFact = document.getElementById('concept-fact')!;

    this.summaryModal = document.getElementById('summary-modal')!;
    this.summaryTag = document.getElementById('summary-tag')!;
    this.summaryTitle = document.getElementById('summary-title')!;
    this.sumYield = document.getElementById('sum-yield')!;
    this.sumDies = document.getElementById('sum-dies')!;
    this.sumGrade = document.getElementById('sum-grade')!;
    this.summaryFeedback = document.getElementById('summary-feedback')!;
    this.summaryUnlock = document.getElementById('summary-unlock')!;
    this.btnSummaryNext = document.getElementById('btn-summary-next') as HTMLButtonElement;

    this.glossaryModal = document.getElementById('glossary-modal')!;
    this.glossaryList = document.getElementById('glossary-list')!;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

    this.bindStaticEvents();
  }

  private bindStaticEvents(): void {
    this.startBtn.addEventListener('click', () => {
      if (this.startBtn.disabled) return;
      this.actions.onStartGame();
    });

    document.getElementById('btn-concept-ok')!.addEventListener('click', () => {
      this.actions.onDismissConcept();
    });

    document.getElementById('btn-summary-retry')!.addEventListener('click', () => {
      this.actions.onRetryOrder();
    });

    this.btnSummaryNext.addEventListener('click', () => {
      this.actions.onNextOrder();
    });

    this.pillThermal.addEventListener('click', () => {
      this.actions.onStabilizeThermal();
    });

    this.pillPressure.addEventListener('click', () => {
      this.actions.onSealPressure();
    });

    this.pillDust.addEventListener('click', () => {
      this.actions.onHepa();
    });

    document.getElementById('btn-guide')!.addEventListener('click', () => {
      this.openGlossary();
    });

    document.getElementById('btn-glossary-close')!.addEventListener('click', () => {
      this.glossaryModal.classList.add('hidden');
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.actions.onToggleMute();
      this.btnMute.textContent = muted ? '🔇' : '🔊';
    });
  }

  public setReady(save: SaveData, muted: boolean): void {
    this.startBtn.disabled = false;
    this.startBtn.textContent = 'ENTER CLEANROOM';
    this.btnMute.textContent = muted ? '🔇' : '🔊';
    const bestStr = save.bestYieldPct > 0 ? `${save.bestYieldPct}%` : '--%';
    this.titleRecord.textContent = `Best Yield: ${bestStr} | Orders Cleared: ${save.ordersCleared} / ${ORDERS.length}`;
  }

  private openGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const c of Object.values(CONCEPTS)) {
      const item = document.createElement('div');
      item.className = 'glossary-item';
      item.innerHTML = `<h4>${c.title}</h4><p>${c.body}</p>`;
      this.glossaryList.appendChild(item);
    }
    this.glossaryModal.classList.remove('hidden');
  }

  public sync(snap: GameStateSnapshot): void {
    const isTitle = snap.screen === 'title';
    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.uiLayer.classList.toggle('hidden', isTitle);

    if (isTitle) return;

    // Top telemetry
    this.hudOrderName.textContent = snap.order.shortName;
    this.hudLayer.textContent = `${Math.min(snap.layerIndex + 1, snap.order.layers)} / ${snap.order.layers}`;
    this.hudYield.textContent = `${snap.yieldPct}%`;
    this.hudYield.className =
      'pill-val ' + (snap.yieldPct >= 85 ? 'good' : snap.yieldPct >= snap.order.minYieldPct ? '' : 'danger');
    this.hudScore.textContent = String(snap.score);

    this.hudDust.textContent = String(snap.dustCount);
    this.hudDust.className = 'pill-val ' + (snap.dustCount === 0 ? 'good' : 'danger');
    this.pillDust.classList.toggle('alert', snap.dustCount > 0 && snap.stage === 'EUV');

    // Thermal telemetry
    this.pillThermal.classList.toggle('hidden', !snap.order.thermalDrift);
    if (snap.order.thermalDrift) {
      this.hudThermal.textContent = `${snap.thermalTemp.toFixed(1)}°C`;
      this.hudThermal.className = 'pill-val ' + (snap.thermalAlert ? 'danger' : 'good');
      this.pillThermal.classList.toggle('alert', snap.thermalAlert);
    }

    // Pressure telemetry
    this.pillPressure.classList.toggle('hidden', !snap.order.pressureHazard);
    if (snap.order.pressureHazard) {
      this.hudPressure.textContent = `${snap.pressureKpa.toFixed(0)} kPa`;
      this.hudPressure.className = 'pill-val ' + (snap.pressureAlert ? 'danger' : 'cyan');
      this.pillPressure.classList.toggle('alert', snap.pressureAlert);
    }

    // Pipeline stage chips
    const orderIdxMap: Record<LithoStage, number> = {
      COAT: 0,
      EUV: 1,
      ETCH: 2,
      DOPING: 3,
      INSPECT: 4,
    };
    const activeNum = orderIdxMap[snap.stage];
    this.stageChips.forEach((chip, i) => {
      chip.classList.toggle('active', i === activeNum);
      chip.classList.toggle('done', i < activeNum);
    });

    // Live mentor tip
    this.mentorTipText.innerHTML = snap.mentorTip;

    // Rebuild action console DOM only when stage or order changes
    if (this.lastRenderedStage !== snap.stage || this.lastOrderId !== snap.order.id) {
      this.lastRenderedStage = snap.stage;
      this.lastOrderId = snap.order.id;
      this.buildActionConsole(snap);
    }
    this.updateActionConsoleLive(snap);

    // Concept Modal
    const conceptId = snap.activeConcept?.id ?? null;
    if (conceptId !== this.lastConceptId) {
      this.lastConceptId = conceptId;
      if (snap.activeConcept) {
        this.conceptTag.textContent = snap.activeConcept.tag;
        this.conceptTitle.textContent = snap.activeConcept.title;
        this.conceptBody.textContent = snap.activeConcept.body;
        this.conceptFact.textContent = snap.activeConcept.fact;
        this.conceptModal.classList.remove('hidden');
      } else {
        this.conceptModal.classList.add('hidden');
      }
    }

    // Summary Modal
    const sumKey = snap.summary
      ? `${snap.summary.orderId}_${snap.summary.yieldPct}_${snap.summary.passed}`
      : '';
    if (sumKey !== this.lastSummaryKey) {
      this.lastSummaryKey = sumKey;
      if (snap.summary) {
        const s = snap.summary;
        this.summaryTag.textContent = s.passed ? 'WAFER QC PASSED' : 'WAFER QC REJECTED';
        this.summaryTitle.textContent = s.orderName;
        this.sumYield.textContent = `${s.yieldPct}%`;
        this.sumDies.textContent = `${s.goodDies} / ${s.totalDies}`;
        this.sumGrade.textContent = s.grade;
        this.sumGrade.className =
          'yield-stat-val ' +
          (s.grade === 'S'
            ? 'grade-s'
            : s.grade === 'A'
            ? 'grade-a'
            : s.grade === 'B' || s.grade === 'C'
            ? 'grade-b'
            : 'grade-fail');
        this.summaryFeedback.textContent = s.feedback;
        if (s.unlockTool && s.unlockDescription) {
          this.summaryUnlock.innerHTML = `<strong>Unlocked: ${s.unlockTool}</strong> — ${s.unlockDescription}`;
          this.summaryUnlock.classList.remove('hidden');
        } else {
          this.summaryUnlock.classList.add('hidden');
        }
        const hasNext = snap.player.orderIndex < ORDERS.length - 1;
        this.btnSummaryNext.classList.toggle('hidden', !s.passed);
        this.btnSummaryNext.textContent = hasNext ? 'NEXT ORDER' : 'PLAY AGAIN (ORDER 1)';
        this.summaryModal.classList.remove('hidden');
      } else {
        this.summaryModal.classList.add('hidden');
      }
    }
  }

  private buildActionConsole(snap: GameStateSnapshot): void {
    this.actionConsole.innerHTML = '';

    if (snap.stage === 'COAT') {
      const meter = document.createElement('div');
      meter.className = 'meter-wrap';
      meter.innerHTML = `
        <div class="meter-label-row"><span>Photoresist Film</span><span id="live-coat-pct">0%</span></div>
        <div class="meter-track"><div class="meter-fill" id="live-coat-fill"></div></div>
      `;
      const spinBtn = document.createElement('button');
      spinBtn.id = 'btn-spin-coat';
      spinBtn.className = 'action-btn primary';
      spinBtn.textContent = 'HOLD: SPIN COAT';
      spinBtn.addEventListener('pointerdown', () => this.actions.onSpinHoldChange(true));
      spinBtn.addEventListener('pointerup', () => this.actions.onSpinHoldChange(false));
      spinBtn.addEventListener('pointerleave', () => this.actions.onSpinHoldChange(false));
      spinBtn.addEventListener('pointercancel', () => this.actions.onSpinHoldChange(false));
      spinBtn.addEventListener('click', () => this.actions.onSpinTap());
      this.actionConsole.appendChild(meter);
      this.actionConsole.appendChild(spinBtn);
    } else if (snap.stage === 'EUV') {
      const nudgePad = document.createElement('div');
      nudgePad.className = 'nudge-pad';
      const dirs: Array<[string, number, number]> = [
        ['◀', -0.025, 0],
        ['▲', 0, -0.025],
        ['▼', 0, 0.025],
        ['▶', 0.025, 0],
      ];
      for (const [label, dx, dy] of dirs) {
        const b = document.createElement('button');
        b.className = 'nudge-btn';
        b.textContent = label;
        b.addEventListener('click', () => this.actions.onNudgeMask(dx, dy));
        nudgePad.appendChild(b);
      }

      const fireBtn = document.createElement('button');
      fireBtn.id = 'btn-fire-euv';
      fireBtn.className = 'action-btn primary';
      fireBtn.textContent = 'FIRE EUV LASER';
      fireBtn.addEventListener('click', () => this.actions.onFireEuv());

      this.actionConsole.appendChild(nudgePad);
      this.actionConsole.appendChild(fireBtn);
    } else if (snap.stage === 'ETCH') {
      const meter = document.createElement('div');
      meter.className = 'meter-wrap';
      meter.innerHTML = `
        <div class="meter-label-row"><span>Etch Depth</span><span id="live-etch-pct">0%</span></div>
        <div class="meter-track">
          <div class="meter-target"></div>
          <div class="meter-fill" id="live-etch-fill"></div>
        </div>
      `;
      const etchBtn = document.createElement('button');
      etchBtn.id = 'btn-etch-action';
      etchBtn.className = 'action-btn primary';
      etchBtn.textContent = 'START ETCH BATH';
      etchBtn.addEventListener('click', () => this.actions.onEtchAction());
      this.actionConsole.appendChild(meter);
      this.actionConsole.appendChild(etchBtn);
    } else if (snap.stage === 'DOPING') {
      const nBtn = document.createElement('button');
      nBtn.id = 'btn-ion-n';
      nBtn.className = 'action-btn cyan selected';
      nBtn.textContent = 'N-ION (CYAN)';
      nBtn.addEventListener('click', () => this.actions.onSelectIon('N'));

      const pBtn = document.createElement('button');
      pBtn.id = 'btn-ion-p';
      pBtn.className = 'action-btn violet';
      pBtn.textContent = 'P-ION (VIOLET)';
      pBtn.addEventListener('click', () => this.actions.onSelectIon('P'));

      const countSpan = document.createElement('div');
      countSpan.id = 'live-dope-count';
      countSpan.style.fontSize = '14px';
      countSpan.style.fontWeight = '700';
      countSpan.style.color = '#00f0ff';
      countSpan.textContent = '0 / 8';

      this.actionConsole.appendChild(nBtn);
      this.actionConsole.appendChild(pBtn);
      this.actionConsole.appendChild(countSpan);
    } else {
      const scanLabel = document.createElement('div');
      scanLabel.style.fontSize = '15px';
      scanLabel.style.fontWeight = '700';
      scanLabel.style.color = '#34d399';
      scanLabel.textContent = 'SCANNING WAFER DIE YIELD...';
      this.actionConsole.appendChild(scanLabel);
    }

    // Always append HEPA Air Shower button on active fabrication stages
    if (snap.stage !== 'INSPECT') {
      const hepaBtn = document.createElement('button');
      hepaBtn.id = 'btn-hepa';
      hepaBtn.className = 'action-btn cyan';
      hepaBtn.textContent = 'HEPA SHOWER';
      hepaBtn.addEventListener('click', () => this.actions.onHepa());
      this.actionConsole.appendChild(hepaBtn);
    }
  }

  private updateActionConsoleLive(snap: GameStateSnapshot): void {
    if (snap.stage === 'COAT') {
      const pct = Math.round(snap.coatProgress * 100);
      const el = document.getElementById('live-coat-pct');
      const fill = document.getElementById('live-coat-fill');
      if (el) el.textContent = `${pct}%`;
      if (fill) fill.style.width = `${pct}%`;
    } else if (snap.stage === 'EUV') {
      const btn = document.getElementById('btn-fire-euv') as HTMLButtonElement | null;
      if (btn) {
        btn.disabled = snap.euvFiring;
        if (snap.euvFiring) {
          btn.textContent = 'EXPOSING EUV...';
          btn.className = 'action-btn cyan';
        } else if (snap.maskAligned) {
          btn.textContent = 'FIRE EUV LASER (LOCKED)';
          btn.className = 'action-btn good';
        } else {
          btn.textContent = 'FIRE EUV LASER';
          btn.className = 'action-btn primary';
        }
      }
    } else if (snap.stage === 'ETCH') {
      const pct = Math.min(100, Math.round(snap.etchDepth * 100));
      const el = document.getElementById('live-etch-pct');
      const fill = document.getElementById('live-etch-fill');
      const btn = document.getElementById('btn-etch-action');
      if (el) el.textContent = `${pct}%`;
      if (fill) {
        fill.style.width = `${pct}%`;
        fill.style.background =
          snap.etchDepth >= 0.72 && snap.etchDepth <= 0.96
            ? 'linear-gradient(90deg, #34d399, #00f0ff)'
            : snap.etchDepth > 0.96
            ? '#ff4d4f'
            : 'linear-gradient(90deg, #ffb000, #22d3ee)';
      }
      if (btn) {
        if (snap.etchActive) {
          btn.textContent = 'NEUTRALIZE ACID!';
          btn.className =
            snap.etchDepth >= 0.72 && snap.etchDepth <= 0.96
              ? 'action-btn good'
              : snap.etchDepth > 0.96
              ? 'action-btn danger'
              : 'action-btn primary';
        } else {
          btn.textContent = 'START ETCH BATH';
          btn.className = 'action-btn primary';
        }
      }
    } else if (snap.stage === 'DOPING') {
      const nBtn = document.getElementById('btn-ion-n');
      const pBtn = document.getElementById('btn-ion-p');
      const count = document.getElementById('live-dope-count');
      if (nBtn) nBtn.classList.toggle('selected', snap.selectedIon === 'N');
      if (pBtn) pBtn.classList.toggle('selected', snap.selectedIon === 'P');
      if (count) count.textContent = `${snap.dopingDone} / ${snap.dopingTotal} Dies`;
    }

    const hepaBtn = document.getElementById('btn-hepa') as HTMLButtonElement | null;
    if (hepaBtn) {
      if (snap.hepaCooldown > 0.05) {
        hepaBtn.disabled = true;
        hepaBtn.textContent = `HEPA (${Math.ceil(snap.hepaCooldown)}s)`;
      } else {
        hepaBtn.disabled = false;
        hepaBtn.textContent = snap.dustCount > 0 ? `HEPA (${snap.dustCount})` : 'HEPA SHOWER';
      }
    }
  }
}
