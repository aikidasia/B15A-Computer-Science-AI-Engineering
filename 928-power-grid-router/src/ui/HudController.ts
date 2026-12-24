import { CONCEPT_ORDER, CONCEPTS } from '../data/concepts';
import { CABLE_TIERS, LEVELS, RATIO_PRESETS, TRANSFORMER_TIERS } from '../data/levels';
import type { GridAudio } from '../audio/GridAudio';
import type { GridSim } from '../sim/GridSim';
import type { GridNodeState, PhaseId, SaveData } from '../types';

export interface HudActions {
  onStartGame: (levelId: number) => void;
  onSelectLevel: (levelId: number) => void;
  onRestartLevel: () => void;
  onClearCables: () => void;
  onBuyCableUpgrade: (tier: number) => void;
  onBuyTransformerUpgrade: (tier: number) => void;
  onConceptDismissed: (conceptId: string) => void;
  onModalStateChanged: (open: boolean) => void;
}

const TUTORIAL_STEPS: Array<{ tag: string; text: string }> = [
  {
    tag: 'TUTORIAL 1 / 3 — THE 200 KM DC PROBLEM',
    text: 'Tap DC Dynamo (120V) then tap Oakridge Homes (or drag between them) to route a 200 km wire. Watch the current & red I²R heat loss!',
  },
  {
    tag: 'TUTORIAL 2 / 3 — BOOST AC WITH A TRANSFORMER',
    text: 'Tap the red DC wire to remove it! Now connect AC Turbine → Step-Up Sub, tap Step-Up Sub, and wind coils to 1:10 (1,200V) to slash heat loss 100×!',
  },
  {
    tag: 'TUTORIAL 3 / 3 — STEP DOWN SAFELY FOR HOMES',
    text: 'Route Step-Up Sub → Step-Down Sub → Oakridge Homes, then tap Step-Down Sub and wind it to 10:1 (120V) so Oakridge Homes get safe power!',
  },
];

export class HudController {
  private sim: GridSim;
  private audio: GridAudio;
  private save: SaveData;
  private actions: HudActions;

  private selectedTxId: string | null = null;
  private activeConceptId: string | null = null;
  private conceptQueue: string[] = [];
  private scopeTime = 0;
  private scopeRafId = 0;
  private tutorialSkipped = false;

  // Cached DOM refs
  private elTopHud = document.getElementById('top-hud')!;
  private elBottomHud = document.getElementById('bottom-hud')!;
  private elTitleScreen = document.getElementById('title-screen')!;
  private elSurgeBanner = document.getElementById('surge-banner')!;
  private elTutBar = document.getElementById('tutorial-bar')!;
  private elTutTag = document.getElementById('tut-step-tag')!;
  private elTutText = document.getElementById('tut-text')!;

  private elContractNum = document.getElementById('hud-contract-num')!;
  private elContractName = document.getElementById('hud-contract-name')!;
  private elEfficiency = document.getElementById('hud-efficiency')!;
  private elLoss = document.getElementById('hud-loss')!;
  private elFunding = document.getElementById('hud-funding')!;
  private elGoalLabel = document.getElementById('hud-goal-label')!;
  private elStabilityFill = document.getElementById('hud-stability-fill')!;
  private elStatusHint = document.getElementById('status-hint')!;

  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnContinue = document.getElementById('btn-continue') as HTMLButtonElement;
  private btnPhase = document.getElementById('btn-phase') as HTMLButtonElement;
  private btnUpgrades = document.getElementById('btn-upgrades') as HTMLButtonElement;
  private btnGuide = document.getElementById('btn-guide') as HTMLButtonElement;
  private btnLevels = document.getElementById('btn-levels') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnClearCables = document.getElementById('btn-clear-cables') as HTMLButtonElement;
  private btnTutSkip = document.getElementById('btn-tut-skip') as HTMLButtonElement;

  private elTxDrawer = document.getElementById('transformer-drawer')!;
  private elTxName = document.getElementById('tx-name')!;
  private elTxVin = document.getElementById('tx-vin')!;
  private elTxVout = document.getElementById('tx-vout')!;
  private elTxN1 = document.getElementById('tx-n1')!;
  private elTxN2 = document.getElementById('tx-n2')!;
  private elTxRatioBadge = document.getElementById('tx-ratio-badge')!;
  private elTxRatioButtons = document.getElementById('tx-ratio-buttons')!;
  private elTxCurrent = document.getElementById('tx-current')!;
  private elTxLoad = document.getElementById('tx-load')!;
  private elTxTemp = document.getElementById('tx-temp')!;
  private elTxFormula = document.getElementById('tx-formula')!;

  private elPhaseDrawer = document.getElementById('phase-drawer')!;
  private elScopeCanvas = document.getElementById('scope-canvas') as HTMLCanvasElement;
  private elPhaseBal = document.getElementById('phase-balance-val')!;
  private elPhaseNeutral = document.getElementById('phase-neutral-val')!;
  private elPhaseLoadsList = document.getElementById('phase-loads-list')!;

  private elUpgradesDrawer = document.getElementById('upgrades-drawer')!;
  private elUpgradesList = document.getElementById('upgrades-list')!;

  private elConceptModal = document.getElementById('concept-modal')!;
  private elConceptTag = document.getElementById('concept-tag')!;
  private elConceptTitle = document.getElementById('concept-title')!;
  private elConceptBody = document.getElementById('concept-body')!;
  private elConceptAnalogy = document.getElementById('concept-analogy')!;
  private elConceptFormula = document.getElementById('concept-formula')!;

  private elResultModal = document.getElementById('result-modal')!;
  private elResultTag = document.getElementById('result-tag')!;
  private elResultTitle = document.getElementById('result-title')!;
  private elResultBody = document.getElementById('result-body')!;
  private elResultStats = document.getElementById('result-stats')!;
  private btnResultReplay = document.getElementById('btn-result-replay') as HTMLButtonElement;
  private btnResultNext = document.getElementById('btn-result-next') as HTMLButtonElement;

  private elLevelsModal = document.getElementById('levels-modal')!;
  private elLevelsTitle = document.getElementById('levels-modal-title')!;
  private elLevelsList = document.getElementById('levels-list')!;

  constructor(sim: GridSim, audio: GridAudio, save: SaveData, actions: HudActions) {
    this.sim = sim;
    this.audio = audio;
    this.save = save;
    this.actions = actions;

    this.bindEvents();
    this.buildRatioButtons();
    this.updateDeviceTip();
    this.refreshMuteLabel();
    this.updateTitleButtons();
    this.startScopeLoop();
  }

  public syncSave(save: SaveData): void {
    this.save = save;
    this.updateTitleButtons();
    this.refreshUpgradesDrawer();
    this.updateHud();
  }

  private updateTitleButtons(): void {
    if (this.save.unlockedLevel > 1) {
      this.btnContinue.classList.remove('hidden');
      this.btnContinue.textContent = `CONTINUE (CONTRACT ${this.save.unlockedLevel})`;
    } else {
      this.btnContinue.classList.add('hidden');
    }
  }

  private updateDeviceTip(): void {
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    this.elStatusHint.innerHTML = isTouch
      ? '<strong>Controls:</strong> Tap two nodes (or drag) to route a cable. Tap a cable to remove it. Tap a Transformer to wind coils.'
      : '<strong>Controls:</strong> Click two nodes (or drag) to route a cable. Click a cable to remove it. Click a Transformer to wind coils.';
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('connect');
      this.hideTitle();
      this.actions.onStartGame(1);
    });

    this.btnContinue.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('connect');
      this.hideTitle();
      this.actions.onStartGame(this.save.unlockedLevel);
    });

    this.btnPhase.addEventListener('click', () => {
      this.audio.play('phase');
      const willOpen = this.elPhaseDrawer.classList.contains('hidden');
      this.closeAllDrawers();
      if (willOpen) {
        this.elPhaseDrawer.classList.remove('hidden');
        this.btnPhase.classList.add('btn-active');
        this.refreshPhaseDrawer();
      }
    });

    this.btnUpgrades.addEventListener('click', () => {
      this.audio.play('coil');
      const willOpen = this.elUpgradesDrawer.classList.contains('hidden');
      this.closeAllDrawers();
      if (willOpen) {
        this.elUpgradesDrawer.classList.remove('hidden');
        this.btnUpgrades.classList.add('btn-active');
        this.refreshUpgradesDrawer();
      }
    });

    this.btnGuide.addEventListener('click', () => {
      this.audio.play('coil');
      this.openFieldGuideModal();
    });

    this.btnLevels.addEventListener('click', () => {
      this.audio.play('coil');
      this.openLevelsModal();
    });

    this.btnRestart.addEventListener('click', () => {
      this.audio.play('disconnect');
      this.closeAllDrawers();
      this.elResultModal.classList.add('hidden');
      this.actions.onRestartLevel();
    });

    this.btnClearCables.addEventListener('click', () => {
      this.audio.play('disconnect');
      this.actions.onClearCables();
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.refreshMuteLabel();
    });

    this.btnTutSkip.addEventListener('click', () => {
      this.tutorialSkipped = true;
      this.elTutBar.classList.add('hidden');
    });

    document.getElementById('btn-tx-close')!.addEventListener('click', () => {
      this.selectedTxId = null;
      this.elTxDrawer.classList.add('hidden');
    });
    document.getElementById('btn-phase-close')!.addEventListener('click', () => {
      this.elPhaseDrawer.classList.add('hidden');
      this.btnPhase.classList.remove('btn-active');
    });
    document.getElementById('btn-upgrades-close')!.addEventListener('click', () => {
      this.elUpgradesDrawer.classList.add('hidden');
      this.btnUpgrades.classList.remove('btn-active');
    });
    document.getElementById('btn-levels-close')!.addEventListener('click', () => {
      this.elLevelsModal.classList.add('hidden');
      this.actions.onModalStateChanged(false);
    });

    document.getElementById('btn-concept-ok')!.addEventListener('click', () => {
      this.audio.play('coil');
      const dismissed = this.activeConceptId;
      this.activeConceptId = null;
      this.elConceptModal.classList.add('hidden');
      if (dismissed) {
        this.actions.onConceptDismissed(dismissed);
      }
      if (this.conceptQueue.length > 0) {
        const nextId = this.conceptQueue.shift()!;
        this.showConceptNow(nextId);
      } else {
        this.actions.onModalStateChanged(false);
      }
    });

    this.btnResultReplay.addEventListener('click', () => {
      this.audio.play('connect');
      this.elResultModal.classList.add('hidden');
      this.actions.onModalStateChanged(false);
      this.actions.onRestartLevel();
    });

    this.btnResultNext.addEventListener('click', () => {
      this.audio.play('connect');
      this.elResultModal.classList.add('hidden');
      this.actions.onModalStateChanged(false);
      const nextId = Math.min(LEVELS.length, this.sim.level.id + 1);
      this.actions.onSelectLevel(nextId);
    });
  }

  private buildRatioButtons(): void {
    this.elTxRatioButtons.innerHTML = '';
    for (const preset of RATIO_PRESETS) {
      const btn = document.createElement('button');
      btn.className = 'btn btn-sm';
      btn.textContent = preset.label;
      btn.dataset.n1 = String(preset.n1);
      btn.dataset.n2 = String(preset.n2);
      btn.addEventListener('click', () => {
        if (!this.selectedTxId) return;
        this.audio.play('coil');
        this.sim.setTransformerRatio(this.selectedTxId, preset.n1, preset.n2);
        this.refreshTransformerDrawer();
      });
      this.elTxRatioButtons.appendChild(btn);
    }
  }

  public hideTitle(): void {
    this.elTitleScreen.classList.add('hidden');
    this.elTopHud.classList.remove('hidden');
    this.elBottomHud.classList.remove('hidden');
  }

  public showTitle(): void {
    this.elTitleScreen.classList.remove('hidden');
    this.elTopHud.classList.add('hidden');
    this.elBottomHud.classList.add('hidden');
    this.closeAllDrawers();
  }

  public closeAllDrawers(): void {
    this.selectedTxId = null;
    this.elTxDrawer.classList.add('hidden');
    this.elPhaseDrawer.classList.add('hidden');
    this.elUpgradesDrawer.classList.add('hidden');
    this.btnPhase.classList.remove('btn-active');
    this.btnUpgrades.classList.remove('btn-active');
  }

  public onLevelLoaded(): void {
    this.tutorialSkipped = false;
    this.closeAllDrawers();
    this.elResultModal.classList.add('hidden');
    this.elContractNum.textContent = this.sim.level.code;
    this.elContractName.textContent = this.sim.level.name;
    if (this.sim.level.threePhaseEnabled) {
      this.btnPhase.classList.remove('hidden');
    } else {
      this.btnPhase.classList.add('hidden');
    }
    this.updateHud();
  }

  public onNodeSelected(node: GridNodeState | null): void {
    if (node && node.kind === 'transformer') {
      this.closeAllDrawers();
      this.selectedTxId = node.id;
      this.elTxDrawer.classList.remove('hidden');
      this.refreshTransformerDrawer();
    } else if (!node) {
      this.selectedTxId = null;
      this.elTxDrawer.classList.add('hidden');
    }
  }

  public queueConcept(conceptId: string, force = false): void {
    if (!CONCEPTS[conceptId]) return;
    if (!force && this.save.seenConcepts.includes(conceptId)) return;
    if (this.activeConceptId === conceptId || this.conceptQueue.includes(conceptId)) return;
    if (this.activeConceptId) {
      this.conceptQueue.push(conceptId);
    } else {
      this.showConceptNow(conceptId);
    }
  }

  private showConceptNow(conceptId: string): void {
    const c = CONCEPTS[conceptId];
    if (!c) return;
    this.activeConceptId = conceptId;
    this.elConceptTag.textContent = c.tag;
    this.elConceptTitle.textContent = c.title;
    this.elConceptBody.textContent = c.body;
    this.elConceptAnalogy.textContent = c.analogy;
    this.elConceptFormula.textContent = c.formula;
    this.elConceptModal.classList.remove('hidden');
    this.actions.onModalStateChanged(true);
  }

  public showContractComplete(rewardEarned: number): void {
    this.closeAllDrawers();
    const isFinal = this.sim.level.id >= LEVELS.length;
    this.elResultTag.textContent = isFinal ? 'MASTER ENGINEER CERTIFIED' : 'CONTRACT COMPLETE';
    this.elResultTitle.textContent = isFinal
      ? 'Regional Grid Mastered!'
      : `${this.sim.level.name} Powered!`;
    this.elResultBody.textContent = isFinal
      ? 'You optimized high-voltage AC transmission, balanced three-phase sine waves, and defended the Metro Grid against industrial surges!'
      : `Clean, safe power delivered with minimal I²R heat loss. You earned $${rewardEarned} in regional funding for grid upgrades!`;

    this.elResultStats.innerHTML = `
      <div class="metric"><span class="metric-label">Efficiency</span><span class="metric-value good">${this.sim.metrics.efficiencyPct}%</span></div>
      <div class="metric"><span class="metric-label">Heat Loss</span><span class="metric-value">${this.sim.metrics.totalHeatLossKw.toFixed(1)} kW</span></div>
      <div class="metric"><span class="metric-label">Reward</span><span class="metric-value warn">+$${rewardEarned}</span></div>
    `;
    this.btnResultNext.classList.toggle('hidden', isFinal);
    this.elResultModal.classList.remove('hidden');
    this.actions.onModalStateChanged(true);
  }

  public showThermalTrip(nodeName: string): void {
    this.closeAllDrawers();
    this.elResultTag.textContent = 'THERMAL BREAKER TRIPPED';
    this.elResultTitle.textContent = `${nodeName} Overheated!`;
    this.elResultBody.textContent =
      'An industrial surge or unbalanced phase load pushed the transformer past 100% heat. Try balancing Phases A/B/C, raising line voltage, or purchasing Oil/Cryo Substation upgrades!';
    this.elResultStats.innerHTML = `
      <div class="metric"><span class="metric-label">Peak Heat</span><span class="metric-value bad">100%</span></div>
      <div class="metric"><span class="metric-label">Phase Balance</span><span class="metric-value">${this.sim.metrics.phaseBalancePct}%</span></div>
    `;
    this.btnResultNext.classList.add('hidden');
    this.elResultModal.classList.remove('hidden');
    this.actions.onModalStateChanged(true);
  }

  private openLevelsModal(): void {
    this.closeAllDrawers();
    this.elLevelsTitle.textContent = 'Regional Power Contracts';
    this.elLevelsList.innerHTML = '';
    for (const lvl of LEVELS) {
      const unlocked = lvl.id <= this.save.unlockedLevel;
      const done = this.save.completedLevels.includes(lvl.id);
      const best = this.save.bestEfficiency[lvl.id];

      const item = document.createElement('button');
      item.className = `level-item${unlocked ? '' : ' locked'}`;
      item.innerHTML = `
        <div>
          <div style="font-size:11px; color:var(--amber); font-weight:700;">${lvl.code}${done ? ' · COMPLETED' : ''}</div>
          <div style="font-size:15px; font-weight:700;">${lvl.name}</div>
          <div style="font-size:12px; color:var(--text-muted);">${lvl.subtitle}</div>
        </div>
        <div style="text-align:right; font-family:var(--font-mono); font-size:12px; color:${done ? 'var(--success)' : 'var(--cyan)'};">
          ${unlocked ? (best ? `Best ${best}%` : 'PLAY') : 'LOCKED'}
        </div>
      `;
      if (unlocked) {
        item.addEventListener('click', () => {
          this.audio.play('connect');
          this.elLevelsModal.classList.add('hidden');
          this.actions.onModalStateChanged(false);
          this.actions.onSelectLevel(lvl.id);
        });
      }
      this.elLevelsList.appendChild(item);
    }
    this.elLevelsModal.classList.remove('hidden');
    this.actions.onModalStateChanged(true);
  }

  private openFieldGuideModal(): void {
    this.closeAllDrawers();
    this.elLevelsTitle.textContent = 'Electrical Engineering Field Guide';
    this.elLevelsList.innerHTML = '';
    for (const id of CONCEPT_ORDER) {
      const c = CONCEPTS[id];
      const item = document.createElement('button');
      item.className = 'level-item';
      item.innerHTML = `
        <div>
          <div style="font-size:11px; color:var(--amber); font-weight:700;">${c.tag}</div>
          <div style="font-size:14px; font-weight:700;">${c.title}</div>
          <div style="font-size:12px; color:var(--cyan); font-family:var(--font-mono);">${c.formula}</div>
        </div>
        <div style="font-size:12px; color:var(--text-muted);">READ</div>
      `;
      item.addEventListener('click', () => {
        this.audio.play('coil');
        this.elLevelsModal.classList.add('hidden');
        this.showConceptNow(id);
      });
      this.elLevelsList.appendChild(item);
    }
    this.elLevelsModal.classList.remove('hidden');
    this.actions.onModalStateChanged(true);
  }

  public updateHud(): void {
    const m = this.sim.metrics;
    const lvl = this.sim.level;

    this.elEfficiency.textContent = `${m.efficiencyPct}%`;
    this.elEfficiency.className = `metric-value ${
      m.efficiencyPct >= lvl.targetEfficiency
        ? 'good'
        : m.efficiencyPct >= 65
          ? 'warn'
          : m.totalDeliveredKw > 0
            ? 'bad'
            : ''
    }`;

    this.elLoss.textContent = `${m.totalHeatLossKw.toFixed(1)} kW`;
    this.elLoss.className = `metric-value ${m.totalHeatLossKw > 6 ? 'bad' : m.totalHeatLossKw > 2 ? 'warn' : 'good'}`;
    this.elFunding.textContent = `$${this.save.funding}`;

    const pctHold = Math.min(100, Math.round((m.holdProgressSec / Math.max(1, lvl.holdSeconds)) * 100));
    this.elStabilityFill.style.width = `${pctHold}%`;

    const goalParts = [`Eff ≥${lvl.targetEfficiency}%`];
    if (lvl.threePhaseEnabled) {
      goalParts.push(`3Φ ${m.phaseBalancePct}/${lvl.targetPhaseBalance}%`);
    }
    this.elGoalLabel.textContent = pctHold > 0 ? `Locking Grid... ${pctHold}%` : goalParts.join(' · ');

    // Surge alert banner
    if (m.anySurgeActive) {
      this.elSurgeBanner.textContent = 'INDUSTRIAL SURGE ACTIVE — WATCH TRANSFORMER HEAT!';
      this.elSurgeBanner.classList.remove('hidden');
    } else if (m.anySurgeWarning) {
      this.elSurgeBanner.textContent = `SURGE SPIKE INCOMING IN ${m.surgeCountdownSec.toFixed(1)}s`;
      this.elSurgeBanner.classList.remove('hidden');
    } else {
      this.elSurgeBanner.classList.add('hidden');
    }

    // Tutorial bar
    if (lvl.isTutorial && !this.tutorialSkipped && m.tutorialStep < TUTORIAL_STEPS.length) {
      const t = TUTORIAL_STEPS[m.tutorialStep];
      this.elTutTag.textContent = t.tag;
      this.elTutText.textContent = t.text;
      this.elTutBar.classList.remove('hidden');
    } else {
      this.elTutBar.classList.add('hidden');
    }

    // Keep open drawers synced live
    if (this.selectedTxId && !this.elTxDrawer.classList.contains('hidden')) {
      this.refreshTransformerDrawer();
    }
    if (!this.elPhaseDrawer.classList.contains('hidden')) {
      this.elPhaseBal.textContent = `${m.phaseBalancePct}%`;
      this.elPhaseBal.className = `metric-value ${m.phaseBalancePct >= lvl.targetPhaseBalance ? 'good' : 'warn'}`;
      this.elPhaseNeutral.textContent = `${m.neutralCurrentA.toFixed(1)} A`;
      this.elPhaseNeutral.className = `metric-value ${m.neutralCurrentA < 25 ? 'good' : 'bad'}`;
      this.elPhaseLoadsList.querySelectorAll<HTMLDivElement>('.phase-row').forEach((row) => {
        const nid = row.dataset.nodeId;
        const node = nid ? this.sim.nodes.get(nid) : undefined;
        if (!node) return;
        const curPh = node.phase ?? 'A';
        row.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
          const ph = btn.dataset.ph as PhaseId;
          btn.className = `phase-pill ${curPh === ph ? `active-${ph}` : ''}`;
        });
      });
    }
  }

  private refreshTransformerDrawer(): void {
    if (!this.selectedTxId) return;
    const node = this.sim.nodes.get(this.selectedTxId);
    if (!node) return;

    const n1 = node.primaryTurns ?? 1;
    const n2 = node.secondaryTurns ?? 1;
    const txTier = TRANSFORMER_TIERS[this.save.upgrades.transformerTier] ?? TRANSFORMER_TIERS[0];
    const cap = Math.round((node.ratedKw ?? 50) * txTier.mult);

    this.elTxName.textContent = node.label;
    this.elTxVin.textContent = `${Math.round(node.voltageIn)} V`;
    this.elTxVout.textContent = `${Math.round(node.voltageOut)} V`;
    this.elTxN1.textContent = `${n1 * 10} coils`;
    this.elTxN2.textContent = `${n2 * 10} coils`;
    this.elTxRatioBadge.textContent = `${n1} : ${n2}`;
    this.elTxCurrent.textContent = `${node.currentA.toFixed(1)} A`;
    this.elTxLoad.textContent = `${Math.round(node.deliveredKw)} / ${cap} kW`;
    this.elTxTemp.textContent = `${Math.round(node.temperature)}%`;
    this.elTxTemp.className = `metric-value ${node.temperature >= 65 ? 'bad' : node.temperature >= 35 ? 'warn' : 'good'}`;

    if (node.status === 'dc_blocked') {
      this.elTxFormula.innerHTML =
        '<strong style="color:#f87171;">DC Blocked!</strong> Transformers need Alternating Current (AC) to create a changing magnetic field. Connect an AC Plant instead!';
    } else {
      this.elTxFormula.innerHTML = `V_out = ${Math.round(node.voltageIn)}V × (${n2}/${n1}) = <strong>${Math.round(node.voltageOut)}V</strong><br>Higher line voltage cuts current (I = P/V) and slashes I²R heat!`;
    }

    const btns = this.elTxRatioButtons.querySelectorAll('button');
    btns.forEach((b) => {
      const active = Number(b.dataset.n1) === n1 && Number(b.dataset.n2) === n2;
      b.classList.toggle('btn-active', active);
    });
  }

  private refreshPhaseDrawer(): void {
    this.elPhaseLoadsList.innerHTML = '';
    for (const node of this.sim.nodes.values()) {
      if (!this.sim.isLoad(node.kind)) continue;
      const row = document.createElement('div');
      row.className = 'phase-row';
      row.dataset.nodeId = node.id;
      const curPh = node.phase ?? 'A';
      row.innerHTML = `
        <div>
          <div class="phase-row-name">${node.label}</div>
          <div class="phase-row-kw">${Math.round(node.demandNowKw)} kW</div>
        </div>
        <div class="phase-pills">
          <button class="phase-pill ${curPh === 'A' ? 'active-A' : ''}" data-ph="A">A</button>
          <button class="phase-pill ${curPh === 'B' ? 'active-B' : ''}" data-ph="B">B</button>
          <button class="phase-pill ${curPh === 'C' ? 'active-C' : ''}" data-ph="C">C</button>
        </div>
      `;
      row.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ph = btn.dataset.ph as PhaseId;
          this.audio.play('phase');
          this.sim.setLoadPhase(node.id, ph);
          this.refreshPhaseDrawer();
        });
      });
      this.elPhaseLoadsList.appendChild(row);
    }
  }

  private refreshUpgradesDrawer(): void {
    this.elUpgradesList.innerHTML = '';

    // Cable upgrades
    for (const tier of CABLE_TIERS.slice(1)) {
      const owned = this.save.upgrades.cableTier >= tier.tier;
      const canBuy = !owned && this.save.upgrades.cableTier === tier.tier - 1 && this.save.funding >= tier.cost;
      const card = document.createElement('div');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div class="upgrade-top">
          <span class="upgrade-name">${tier.name}</span>
          <button class="btn btn-sm ${owned ? 'btn-active' : canBuy ? 'btn-primary' : ''}" ${owned || !canBuy ? 'disabled' : ''}>
            ${owned ? 'INSTALLED' : `$${tier.cost}`}
          </button>
        </div>
        <div class="upgrade-desc">${tier.desc}</div>
      `;
      if (canBuy) {
        card.querySelector('button')!.addEventListener('click', () => {
          this.audio.play('upgrade');
          this.actions.onBuyCableUpgrade(tier.tier);
        });
      }
      this.elUpgradesList.appendChild(card);
    }

    // Transformer upgrades
    for (const tier of TRANSFORMER_TIERS.slice(1)) {
      const owned = this.save.upgrades.transformerTier >= tier.tier;
      const canBuy = !owned && this.save.upgrades.transformerTier === tier.tier - 1 && this.save.funding >= tier.cost;
      const card = document.createElement('div');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div class="upgrade-top">
          <span class="upgrade-name">${tier.name}</span>
          <button class="btn btn-sm ${owned ? 'btn-active' : canBuy ? 'btn-primary' : ''}" ${owned || !canBuy ? 'disabled' : ''}>
            ${owned ? 'INSTALLED' : `$${tier.cost}`}
          </button>
        </div>
        <div class="upgrade-desc">${tier.desc}</div>
      `;
      if (canBuy) {
        card.querySelector('button')!.addEventListener('click', () => {
          this.audio.play('upgrade');
          this.actions.onBuyTransformerUpgrade(tier.tier);
        });
      }
      this.elUpgradesList.appendChild(card);
    }
  }

  private refreshMuteLabel(): void {
    this.btnMute.textContent = this.audio.isMuted() ? 'Sound: OFF' : 'Sound: ON';
  }

  private startScopeLoop(): void {
    const draw = () => {
      this.scopeRafId = requestAnimationFrame(draw);
      if (this.elPhaseDrawer.classList.contains('hidden')) return;
      this.scopeTime += 0.055;
      this.renderThreePhaseScope();
    };
    this.scopeRafId = requestAnimationFrame(draw);
  }

  private renderThreePhaseScope(): void {
    const ctx = this.elScopeCanvas.getContext('2d');
    if (!ctx) return;
    const w = this.elScopeCanvas.width;
    const h = this.elScopeCanvas.height;
    const cy = h * 0.5;

    ctx.fillStyle = '#060b1c';
    ctx.fillRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.stroke();

    const pKw = this.sim.metrics.phaseKw;
    const maxKw = Math.max(30, pKw.A, pKw.B, pKw.C);
    const ampScale = (h * 0.36) / maxKw;

    const waves: Array<{ kw: number; offset: number; color: string }> = [
      { kw: pKw.A, offset: 0, color: '#fbbf24' },
      { kw: pKw.B, offset: (2 * Math.PI) / 3, color: '#22d3ee' },
      { kw: pKw.C, offset: (4 * Math.PI) / 3, color: '#e879f9' },
    ];

    for (const wv of waves) {
      ctx.strokeStyle = wv.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const theta = (x / w) * Math.PI * 4 - this.scopeTime + wv.offset;
        const y = cy - Math.sin(theta) * (wv.kw * ampScale);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Neutral return current wave (vector sum of A + B + C)
    ctx.save();
    ctx.strokeStyle = this.sim.metrics.neutralCurrentA < 25 ? '#94a3b8' : '#ef4444';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const t = (x / w) * Math.PI * 4 - this.scopeTime;
      const sum =
        Math.sin(t) * pKw.A +
        Math.sin(t + (2 * Math.PI) / 3) * pKw.B +
        Math.sin(t + (4 * Math.PI) / 3) * pKw.C;
      const y = cy - sum * ampScale * 0.7;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  public dispose(): void {
    cancelAnimationFrame(this.scopeRafId);
  }
}
