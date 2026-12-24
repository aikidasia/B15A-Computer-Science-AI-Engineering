import { CONTRACTS } from '../data/contracts';
import { CONCEPTS, GLOSSARY_LIST, STRATA_INFO } from '../data/geology';
import { sound } from '../audio';
import {
  FoundationPlacement,
  GameStateSnapshot,
  TbmState,
  TooltipData,
} from '../types';
import { GeologyScene } from '../scene/GeologyScene';

export class HudController {
  private scene: GeologyScene;
  private seenConcepts: Set<string>;
  private onSaveTrigger: () => void;
  private toastTimer = 0;

  // Cached elements
  private topHud = document.getElementById('top-hud')!;
  private bottomDock = document.getElementById('bottom-dock')!;
  private coachBanner = document.getElementById('coach-banner')!;
  private coachText = document.getElementById('coach-text')!;

  private phasePill = document.getElementById('hud-phase-pill')!;
  private contractName = document.getElementById('hud-contract-name')!;
  private objectiveText = document.getElementById('hud-objective')!;
  private budgetEl = document.getElementById('hud-budget')!;
  private integrityEl = document.getElementById('hud-integrity')!;
  private scoreEl = document.getElementById('hud-score')!;

  private dockInvestigate = document.getElementById('dock-investigate')!;
  private invStatus = document.getElementById('inv-status')!;
  private btnNextPhase = document.getElementById('btn-next-phase') as HTMLButtonElement;

  private dockFoundation = document.getElementById('dock-foundation')!;
  private foundSlotLabel = document.getElementById('found-slot-label')!;
  private btnFShallow = document.getElementById('btn-f-shallow') as HTMLButtonElement;
  private btnFPiles = document.getElementById('btn-f-piles') as HTMLButtonElement;
  private btnFDrain = document.getElementById('btn-f-drain') as HTMLButtonElement;
  private foundDepthVal = document.getElementById('found-depth-val')!;
  private btnRunQuake = document.getElementById('btn-run-quake') as HTMLButtonElement;

  private dockTbm = document.getElementById('dock-tbm')!;
  private btnTbmGo = document.getElementById('btn-tbm-go') as HTMLButtonElement;
  private btnSonar = document.getElementById('btn-sonar') as HTMLButtonElement;
  private btnBulkhead = document.getElementById('btn-bulkhead') as HTMLButtonElement;
  private btnPump = document.getElementById('btn-pump') as HTMLButtonElement;
  private gaugeSafe = document.getElementById('gauge-safe')!;
  private gaugeNeedle = document.getElementById('gauge-needle')!;
  private gaugeCurr = document.getElementById('gauge-curr')!;
  private gaugeTarget = document.getElementById('gauge-target')!;
  private floodPct = document.getElementById('flood-pct')!;
  private floodFill = document.getElementById('flood-fill')!;

  private soilTooltip = document.getElementById('soil-tooltip')!;
  private tipSwatch = document.getElementById('tip-swatch')!;
  private tipName = document.getElementById('tip-name')!;
  private tipDepth = document.getElementById('tip-depth')!;
  private tipDesc = document.getElementById('tip-desc')!;
  private tipBearing = document.getElementById('tip-bearing')!;
  private tipPerm = document.getElementById('tip-perm')!;
  private tipLiq = document.getElementById('tip-liq')!;
  private tipEng = document.getElementById('tip-eng')!;

  private modalTitle = document.getElementById('modal-title')!;
  private modalConcept = document.getElementById('modal-concept')!;
  private conceptTag = document.getElementById('concept-tag')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptRealWorld = document.getElementById('concept-realworld')!;

  private modalGuide = document.getElementById('modal-guide')!;
  private guideContent = document.getElementById('guide-content')!;

  private modalResult = document.getElementById('modal-result')!;
  private resTag = document.getElementById('res-tag')!;
  private resTitle = document.getElementById('res-title')!;
  private resBody = document.getElementById('res-body')!;
  private resContracts = document.getElementById('res-contracts')!;
  private resSummary = document.getElementById('res-summary')!;
  private btnResRetry = document.getElementById('btn-res-retry') as HTMLButtonElement;
  private btnResNext = document.getElementById('btn-res-next') as HTMLButtonElement;

  private toastEl = document.getElementById('toast-banner')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private volSlider = document.getElementById('vol-slider') as HTMLInputElement;

  constructor(scene: GeologyScene, seenConcepts: string[], onSaveTrigger: () => void) {
    this.scene = scene;
    this.seenConcepts = new Set(seenConcepts);
    this.onSaveTrigger = onSaveTrigger;
    this.populateFieldGuide();
    this.bindEvents();
    this.syncMuteButton();
  }

  public getSeenConcepts(): string[] {
    return Array.from(this.seenConcepts);
  }

  private bindEvents(): void {
    // Title screen buttons
    document.getElementById('btn-start-game')!.addEventListener('click', () => {
      this.modalTitle.classList.add('hidden');
      this.topHud.classList.remove('hidden');
      this.bottomDock.classList.remove('hidden');
      sound.unlockAndStartBgm();
      sound.play('click');
      this.scene.startGame();
    });

    document.getElementById('btn-title-guide')!.addEventListener('click', () => {
      sound.unlockAndStartBgm();
      sound.play('click');
      this.openGuide();
    });

    // Top bar
    document.getElementById('btn-guide')!.addEventListener('click', () => {
      sound.play('click');
      this.openGuide();
    });

    document.getElementById('btn-guide-close')!.addEventListener('click', () => {
      sound.play('click');
      this.modalGuide.classList.add('hidden');
      this.scene.setPaused(false);
    });

    document.getElementById('btn-contracts')!.addEventListener('click', () => {
      sound.play('click');
      this.openContractSelector();
    });

    this.btnMute.addEventListener('click', () => {
      sound.toggleMute();
      this.syncMuteButton();
      this.onSaveTrigger();
    });

    this.volSlider.addEventListener('input', () => {
      const val = Number(this.volSlider.value) / 100;
      sound.setVolume(val);
    });

    // Concept modal
    document.getElementById('btn-concept-ok')!.addEventListener('click', () => {
      sound.play('click');
      this.modalConcept.classList.add('hidden');
      this.scene.setPaused(false);
    });

    // Investigation dock
    this.btnNextPhase.addEventListener('click', () => {
      this.scene.proceedFromInvestigation();
    });

    // Foundation dock
    this.btnFShallow.addEventListener('click', () => this.scene.setFoundationKind('shallow'));
    this.btnFPiles.addEventListener('click', () => this.scene.setFoundationKind('piles'));
    this.btnFDrain.addEventListener('click', () => this.scene.toggleDrainageColumns());
    document.getElementById('btn-depth-down')!.addEventListener('click', () => this.scene.adjustPileDepth(-2));
    document.getElementById('btn-depth-up')!.addEventListener('click', () => this.scene.adjustPileDepth(2));
    this.btnRunQuake.addEventListener('click', () => this.scene.runEarthquakeTest());

    // TBM Steering hold buttons (mouse + touch)
    this.bindHoldButton('btn-tbm-up', () => this.scene.setSteerInput(-1), () => this.scene.setSteerInput(0));
    this.bindHoldButton('btn-tbm-down', () => this.scene.setSteerInput(1), () => this.scene.setSteerInput(0));
    this.bindHoldButton(
      'btn-press-down',
      () => {
        this.scene.nudgePressure(-0.2);
        this.scene.setPressureInput(-1);
      },
      () => this.scene.setPressureInput(0),
    );
    this.bindHoldButton(
      'btn-press-up',
      () => {
        this.scene.nudgePressure(0.2);
        this.scene.setPressureInput(1);
      },
      () => this.scene.setPressureInput(0),
    );

    this.btnTbmGo.addEventListener('click', () => this.scene.toggleTbmMoving());
    this.btnSonar.addEventListener('click', () => this.scene.triggerSonarPing());
    this.btnBulkhead.addEventListener('click', () => this.scene.sealBulkhead());
    this.btnPump.addEventListener('click', () => this.scene.toggleDewateringPump());

    // Result modal
    this.btnResRetry.addEventListener('click', () => {
      sound.play('click');
      this.modalResult.classList.add('hidden');
      this.scene.retryContract();
    });
    this.btnResNext.addEventListener('click', () => {
      sound.play('click');
      this.modalResult.classList.add('hidden');
      this.scene.nextContract();
    });
  }

  private bindHoldButton(id: string, onDown: () => void, onUp: () => void): void {
    const el = document.getElementById(id)!;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onDown();
    });
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointerleave', onUp);
    el.addEventListener('pointercancel', onUp);
  }

  private syncMuteButton(): void {
    const muted = sound.isMuted();
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX';
    this.btnMute.style.opacity = muted ? '0.6' : '1';
  }

  public openGuide(): void {
    this.modalGuide.classList.remove('hidden');
    if (this.scene.getSnapshot().screen === 'playing') {
      this.scene.setPaused(true);
    }
  }

  private openContractSelector(): void {
    this.resTag.textContent = 'Engineering Contracts';
    this.resTitle.textContent = 'Select a Geotechnical Site';
    this.resBody.textContent =
      'Choose any contract to practice Core Sampling, Earthquake Foundation Engineering, or Sub-River TBM Steering.';
    this.resContracts.classList.remove('hidden');
    this.resContracts.innerHTML = '';

    for (const c of CONTRACTS) {
      const btn = document.createElement('button');
      btn.className = 'btn btn-cyan';
      btn.textContent = `${c.id}. ${c.name}`;
      btn.addEventListener('click', () => {
        sound.play('click');
        this.modalResult.classList.add('hidden');
        this.modalTitle.classList.add('hidden');
        this.topHud.classList.remove('hidden');
        this.bottomDock.classList.remove('hidden');
        this.scene.selectContract(c.id);
      });
      this.resContracts.appendChild(btn);
    }

    this.resSummary.textContent =
      'Progress builds from riverfront bridge foundations to pressurized subway tunnel shields beneath riverbeds.';
    this.btnResRetry.textContent = 'Resume Current';
    this.btnResRetry.onclick = () => {
      sound.play('click');
      this.modalResult.classList.add('hidden');
      this.scene.setPaused(false);
    };
    this.btnResNext.classList.add('hidden');
    this.modalResult.classList.remove('hidden');
    this.scene.setPaused(true);
  }

  public updateState(s: GameStateSnapshot): void {
    if (s.screen === 'title') {
      this.modalTitle.classList.remove('hidden');
      this.topHud.classList.add('hidden');
      this.bottomDock.classList.add('hidden');
      return;
    }

    this.modalTitle.classList.add('hidden');
    this.topHud.classList.remove('hidden');
    this.bottomDock.classList.remove('hidden');

    this.contractName.textContent = `${s.contractId}. ${s.contractName}`;
    this.budgetEl.textContent = `$${s.budget}k`;
    this.budgetEl.className = `stat-val ${s.budget >= 30 ? 'good' : s.budget >= 10 ? 'warn' : 'bad'}`;
    this.integrityEl.textContent = `${s.integrity}%`;
    this.integrityEl.className = `stat-val ${s.integrity >= 75 ? 'good' : s.integrity >= 40 ? 'warn' : 'bad'}`;
    this.scoreEl.textContent = String(s.score);

    // Phase pill & objective
    if (s.phase === 'investigate') {
      this.phasePill.textContent = 'Phase 1 · Core Survey';
      this.objectiveText.textContent = `Drill ${s.boringsRequired} core-sample borings (${s.boringsCompleted}/${s.boringsRequired}) to map underground strata.`;
      this.dockInvestigate.classList.remove('hidden');
      this.dockFoundation.classList.add('hidden');
      this.dockTbm.classList.add('hidden');

      this.invStatus.textContent =
        s.boringsCompleted >= s.boringsRequired
          ? `Survey complete (${s.boringsCompleted}/${s.boringsRequired})! Ready to engineer.`
          : `Tap ground surface to drill core sample (${s.boringsCompleted}/${s.boringsRequired})`;
      this.btnNextPhase.classList.toggle('hidden', s.boringsCompleted < s.boringsRequired);
    } else if (s.phase === 'foundation') {
      this.phasePill.textContent = 'Phase 2 · Foundations';
      this.objectiveText.textContent = 'Anchor structures against earthquake liquefaction, then run the Earthquake Test.';
      this.dockInvestigate.classList.add('hidden');
      this.dockFoundation.classList.remove('hidden');
      this.dockTbm.classList.add('hidden');
    } else if (s.phase === 'tbm') {
      this.phasePill.textContent = `Phase 3 · TBM (${s.tbmProgress}%)`;
      this.objectiveText.textContent = 'Steer the pressurized TBM beneath the riverbed to the Target Station.';
      this.dockInvestigate.classList.add('hidden');
      this.dockFoundation.classList.add('hidden');
      this.dockTbm.classList.remove('hidden');
    } else {
      this.phasePill.textContent = 'Certified Safe';
      this.objectiveText.textContent = 'Contract completed!';
    }
  }

  public syncFoundationUi(
    slots: { id: string; label: string; placement: FoundationPlacement; bedrockDepthM: number }[],
    selectedSlotId: string,
    quakeRunning: boolean,
  ): void {
    const cur = slots.find((s) => s.id === selectedSlotId) ?? slots[0];
    if (!cur) return;
    const idx = slots.indexOf(cur) + 1;
    this.foundSlotLabel.textContent = `${cur.label} (${idx}/${slots.length}) · Bedrock @ ${cur.bedrockDepthM}m`;
    this.btnFShallow.classList.toggle('btn-selected', cur.placement.kind === 'shallow');
    this.btnFPiles.classList.toggle('btn-selected', cur.placement.kind === 'piles');
    this.btnFDrain.classList.toggle('btn-selected', cur.placement.hasDrainage);
    this.btnFDrain.textContent = cur.placement.hasDrainage ? 'Drainage: ON' : 'Drainage Columns (+$16k)';
    this.foundDepthVal.textContent = `${cur.placement.depthM}m`;
    this.btnRunQuake.disabled = quakeRunning;
    this.btnRunQuake.textContent = quakeRunning ? 'Quake Active...' : 'Run Earthquake Test';
  }

  public syncTbmUi(tbm: TbmState): void {
    this.btnTbmGo.textContent = tbm.moving ? 'Pause ❚❚' : 'Bore ▶';
    this.btnTbmGo.className = tbm.moving ? 'btn btn-primary' : 'btn btn-green';

    this.btnSonar.disabled = tbm.sonarCooldown > 0;
    this.btnSonar.textContent = tbm.sonarCooldown > 0 ? `Sonar (${tbm.sonarCooldown.toFixed(1)}s)` : 'Sonar Ping';

    this.btnBulkhead.disabled = !tbm.blowoutActive || tbm.bulkheadSealed;
    this.btnBulkhead.textContent = tbm.bulkheadSealed ? 'Bulkhead Sealed' : 'Seal Bulkhead';

    this.btnPump.disabled = tbm.flooding <= 0 || (tbm.blowoutActive && !tbm.bulkheadSealed);
    this.btnPump.textContent = tbm.pumpActive ? 'Pumping...' : 'Pump Water';

    // Pressure gauge (0.5 to 6.0 bar mapped to 0..100%)
    const toPct = (bar: number) => Math.max(0, Math.min(100, ((bar - 0.5) / 5.5) * 100));
    const safeMin = toPct(tbm.targetPressure - 0.65);
    const safeMax = toPct(tbm.targetPressure + 0.65);
    this.gaugeSafe.style.left = `${safeMin}%`;
    this.gaugeSafe.style.width = `${Math.max(8, safeMax - safeMin)}%`;
    this.gaugeNeedle.style.left = `${toPct(tbm.chamberPressure)}%`;
    this.gaugeCurr.textContent = `${tbm.chamberPressure.toFixed(1)} bar`;
    this.gaugeTarget.textContent = `Target: ${tbm.targetPressure.toFixed(1)}`;

    const flood = Math.round(tbm.flooding);
    this.floodPct.textContent = `${flood}%`;
    this.floodFill.style.width = `${flood}%`;
  }

  public updateTooltip(tip: TooltipData | null): void {
    if (!tip || !tip.visible) {
      this.soilTooltip.classList.add('hidden');
      return;
    }
    this.soilTooltip.classList.remove('hidden');
    this.tipSwatch.style.background = tip.stratum.color;
    this.tipName.textContent = tip.stratum.name;
    this.tipDepth.textContent = `${tip.depthM}m deep`;
    this.tipDesc.textContent = tip.stratum.plainDesc;
    this.tipBearing.textContent = tip.stratum.bearingCapacity;
    this.tipBearing.className = `soil-metric-v ${
      tip.stratum.bearingCapacity === 'Very High' || tip.stratum.bearingCapacity === 'High'
        ? 'risk-low'
        : tip.stratum.bearingCapacity === 'Medium'
          ? 'risk-med'
          : 'risk-high'
    }`;
    this.tipPerm.textContent = tip.stratum.permeability;
    this.tipLiq.textContent = tip.stratum.liquefactionRisk;
    this.tipLiq.className = `soil-metric-v ${
      tip.stratum.liquefactionRisk === 'High'
        ? 'risk-high'
        : tip.stratum.liquefactionRisk === 'Low'
          ? 'risk-med'
          : 'risk-low'
    }`;
    this.tipEng.textContent = tip.stratum.engineeringTip;

    // Position tooltip cleanly inside viewport
    const tw = 260;
    const th = 165;
    let x = tip.screenX + 16;
    let y = tip.screenY - th - 12;
    if (x + tw > window.innerWidth - 10) x = tip.screenX - tw - 16;
    if (x < 10) x = 10;
    if (y < 76) y = tip.screenY + 18;
    if (y + th > window.innerHeight - 10) y = window.innerHeight - th - 10;
    this.soilTooltip.style.left = `${x}px`;
    this.soilTooltip.style.top = `${y}px`;
  }

  public showConceptOnce(conceptId: string): void {
    if (this.seenConcepts.has(conceptId)) return;
    const entry = CONCEPTS[conceptId];
    if (!entry) return;
    this.seenConcepts.add(conceptId);
    this.onSaveTrigger();

    this.conceptTag.textContent = entry.tag;
    this.conceptTitle.textContent = entry.title;
    this.conceptBody.textContent = entry.body;
    this.conceptRealWorld.textContent = entry.realWorld;
    this.modalConcept.classList.remove('hidden');
    this.scene.setPaused(true);
  }

  public updateTutorial(text: string | null): void {
    if (!text) {
      this.coachBanner.classList.add('hidden');
      return;
    }
    this.coachText.textContent = text;
    this.coachBanner.classList.remove('hidden');
  }

  public showToast(msg: string): void {
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove('hidden');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, 3000);
  }

  public showContractResult(passed: boolean, title: string, body: string, summary: string): void {
    this.resTag.textContent = passed ? 'Contract Certified' : 'Engineering Review';
    this.resTitle.textContent = title;
    this.resBody.textContent = body;
    this.resSummary.textContent = summary;
    this.resContracts.classList.add('hidden');

    this.btnResRetry.textContent = 'Retry Contract';
    this.btnResRetry.onclick = () => {
      sound.play('click');
      this.modalResult.classList.add('hidden');
      this.scene.retryContract();
    };
    this.btnResNext.classList.toggle('hidden', !passed);
    this.btnResNext.textContent =
      this.scene.getSnapshot().contractId < CONTRACTS.length ? 'Next Contract →' : 'Replay Contract 1';
    this.modalResult.classList.remove('hidden');
  }

  private populateFieldGuide(): void {
    const strataHtml = Object.values(STRATA_INFO)
      .map(
        (s) => `
      <div class="guide-item">
        <strong><span class="soil-swatch" style="background:${s.color};display:inline-block;"></span>${s.name}</strong>
        <div>${s.plainDesc}</div>
        <div style="margin-top:4px;font-size:12px;color:#205072;">
          <b>Strength:</b> ${s.bearingCapacity} · <b>Liquefaction:</b> ${s.liquefactionRisk}
        </div>
      </div>`,
      )
      .join('');

    const conceptsHtml = GLOSSARY_LIST.map(
      (c) => `
      <div class="guide-item">
        <strong>${c.title}</strong>
        <div>${c.body}</div>
      </div>`,
    ).join('');

    this.guideContent.innerHTML = `
      <div>
        <h3 class="guide-section-title">Underground Soil &amp; Rock Strata</h3>
        <div class="guide-grid">${strataHtml}</div>
      </div>
      <div>
        <h3 class="guide-section-title">Geotechnical Engineering Concepts</h3>
        <div class="guide-grid">${conceptsHtml}</div>
      </div>
    `;
  }
}
