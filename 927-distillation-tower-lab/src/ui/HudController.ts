import { GLOSSARY_TERMS, getGlossaryTerm } from '../data/glossary';
import { MISSIONS } from '../data/missions';
import { MissionDef, SaveData, SimParams, SimSnapshot } from '../types';

interface TutorialStep {
  text: string;
  expr: 0 | 1 | 2 | 3;
  checkDone?: (params: SimParams, snap: SimSnapshot) => boolean;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    text: 'Welcome to the pilot lab! Bio-Ethanol boils at 78°C and Water at 100°C. Click Next or turn up Reboiler Heat to start vapor rising!',
    expr: 0,
    checkDone: (p) => p.reboilerHeat >= 45,
  },
  {
    text: 'Step 2: Slide Reboiler Heat to 50–65% so vapor climbs steadily through the trays. Stay below the red Flood line!',
    expr: 1,
    checkDone: (p) => p.reboilerHeat >= 48 && p.reboilerHeat <= 78,
  },
  {
    text: 'Step 3: Try tapping "+" on Separation Trays (6+ trays). Each tray acts like a mini-still that sharpens separation!',
    expr: 1,
    checkDone: (p) => p.trayCount >= 6,
  },
  {
    text: 'Step 4: Raise Top Reflux Ratio to ~2.2 : 1 or higher. Returning cool liquid down the tower washes away heavy water for 90%+ purity!',
    expr: 1,
    checkDone: (p) => p.refluxRatio >= 2.2,
  },
  {
    text: 'Awesome tuning! Watch both flasks reach 90%+ purity and 10 L. If early liquid lowered your purity, tap "Flush Flasks" to collect a fresh pure batch!',
    expr: 3,
  },
];

export interface HudCallbacks {
  onStartGame: () => void;
  onParamsChange: (partial: Partial<SimParams>, source: 'heat' | 'tray' | 'reflux') => void;
  onFlushFlasks: () => void;
  onResetBatch: () => void;
  onTogglePause: () => boolean;
  onToggleMute: () => boolean;
  onSelectMission: (missionId: string) => void;
  onConceptShown: (conceptId: string) => void;
  onTutorialComplete: () => void;
  onUiClick: () => void;
}

export class HudController {
  private cb: HudCallbacks;
  private saveData: SaveData;

  private titleOverlay: HTMLElement;
  private btnStart: HTMLButtonElement;
  private hudRoot: HTMLElement;

  private missionTitleEl: HTMLElement;
  private missionSubEl: HTMLElement;
  private energyEl: HTMLElement;
  private energyTargetEl: HTMLElement;
  private statusEl: HTMLElement;

  private sliderHeat: HTMLInputElement;
  private valHeat: HTMLElement;
  private valReboilerTemp: HTMLElement;
  private valFloodLimit: HTMLElement;
  private heatFloodMarker: HTMLElement;

  private btnTrayMinus: HTMLButtonElement;
  private btnTrayPlus: HTMLButtonElement;
  private valTrays: HTMLElement;

  private sliderReflux: HTMLInputElement;
  private valReflux: HTMLElement;

  private btnPause: HTMLButtonElement;
  private btnMute: HTMLButtonElement;

  private floodBanner: HTMLElement;
  private floodBannerText: HTMLElement;

  private portCardsContainer: HTMLElement;

  private mentorBar: HTMLElement;
  private mentorBarAvatar: HTMLElement;
  private tutorialStepTag: HTMLElement;
  private mentorBarText: HTMLElement;
  private btnTutorialNext: HTMLButtonElement;

  private conceptModal: HTMLElement;
  private conceptTitle: HTMLElement;
  private conceptBody: HTMLElement;
  private conceptAnalogy: HTMLElement;
  private conceptAvatar: HTMLElement;

  private glossaryModal: HTMLElement;
  private glossaryList: HTMLElement;

  private missionsModal: HTMLElement;
  private missionCardList: HTMLElement;

  private summaryModal: HTMLElement;
  private summaryTitle: HTMLElement;
  private summaryStars: HTMLElement;
  private summaryMessage: HTMLElement;
  private summaryStats: HTMLElement;
  private summaryTakeaway: HTMLElement;
  private btnSummaryNext: HTMLButtonElement;

  private tutorialActive = true;
  private tutorialStepIdx = 0;
  private lastMissionId = '';
  private currentPortCount = 0;
  private summaryShownForBatch = false;

  constructor(callbacks: HudCallbacks, saveData: SaveData) {
    this.cb = callbacks;
    this.saveData = saveData;

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.btnStart = document.getElementById('btn-start-game') as HTMLButtonElement;
    this.hudRoot = document.getElementById('hud-root')!;

    this.missionTitleEl = document.getElementById('hud-mission-title')!;
    this.missionSubEl = document.getElementById('hud-mission-sub')!;
    this.energyEl = document.getElementById('hud-energy')!;
    this.energyTargetEl = document.getElementById('hud-energy-target')!;
    this.statusEl = document.getElementById('hud-column-status')!;

    this.sliderHeat = document.getElementById('slider-heat') as HTMLInputElement;
    this.valHeat = document.getElementById('val-heat')!;
    this.valReboilerTemp = document.getElementById('val-reboiler-temp')!;
    this.valFloodLimit = document.getElementById('val-flood-limit')!;
    this.heatFloodMarker = document.getElementById('heat-flood-marker')!;

    this.btnTrayMinus = document.getElementById('btn-tray-minus') as HTMLButtonElement;
    this.btnTrayPlus = document.getElementById('btn-tray-plus') as HTMLButtonElement;
    this.valTrays = document.getElementById('val-trays')!;

    this.sliderReflux = document.getElementById('slider-reflux') as HTMLInputElement;
    this.valReflux = document.getElementById('val-reflux')!;

    this.btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

    this.floodBanner = document.getElementById('flood-banner')!;
    this.floodBannerText = document.getElementById('flood-banner-text')!;

    this.portCardsContainer = document.getElementById('port-cards-container')!;

    this.mentorBar = document.getElementById('mentor-bar')!;
    this.mentorBarAvatar = document.getElementById('mentor-bar-avatar')!;
    this.tutorialStepTag = document.getElementById('tutorial-step-tag')!;
    this.mentorBarText = document.getElementById('mentor-bar-text')!;
    this.btnTutorialNext = document.getElementById('btn-tutorial-next') as HTMLButtonElement;

    this.conceptModal = document.getElementById('concept-modal')!;
    this.conceptTitle = document.getElementById('concept-title')!;
    this.conceptBody = document.getElementById('concept-body')!;
    this.conceptAnalogy = document.getElementById('concept-analogy')!;
    this.conceptAvatar = document.getElementById('concept-avatar')!;

    this.glossaryModal = document.getElementById('glossary-modal')!;
    this.glossaryList = document.getElementById('glossary-list')!;

    this.missionsModal = document.getElementById('missions-modal')!;
    this.missionCardList = document.getElementById('mission-card-list')!;

    this.summaryModal = document.getElementById('summary-modal')!;
    this.summaryTitle = document.getElementById('summary-title')!;
    this.summaryStars = document.getElementById('summary-stars')!;
    this.summaryMessage = document.getElementById('summary-message')!;
    this.summaryStats = document.getElementById('summary-stats')!;
    this.summaryTakeaway = document.getElementById('summary-takeaway')!;
    this.btnSummaryNext = document.getElementById('btn-summary-next') as HTMLButtonElement;

    this.bindEvents();
    this.populateGlossary();
  }

  public setSceneReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Start Lab';
  }

  public showGameplay(mission: MissionDef, params: SimParams, isMuted: boolean): void {
    this.titleOverlay.classList.add('hidden');
    this.hudRoot.style.display = 'flex';
    this.btnMute.textContent = isMuted ? 'Muted' : 'SFX On';
    this.syncMissionHeader(mission, params);
    if (mission.id === 'bio_ethanol' && !this.saveData.tutorialCompleted) {
      this.tutorialActive = true;
      this.tutorialStepIdx = 0;
      this.renderTutorialStep();
      this.mentorBar.classList.remove('hidden');
    } else {
      this.tutorialActive = false;
      this.showMentorTip(mission.realWorldContext, 0, mission.shortTitle);
    }
  }

  public syncMissionHeader(mission: MissionDef, params: SimParams): void {
    this.lastMissionId = mission.id;
    this.summaryShownForBatch = false;
    this.summaryModal.classList.add('hidden');

    this.missionTitleEl.textContent = mission.title;
    this.missionSubEl.textContent = `${mission.components.length} Fractions`;
    this.energyTargetEl.textContent = `3★ ≤ ${mission.threeStarKwh} kWh`;

    this.syncControlInputs(params);
    this.rebuildPortCards(mission);

    if (mission.introConceptId && !this.saveData.seenConcepts.includes(mission.introConceptId)) {
      this.openConceptModal(mission.introConceptId, 1);
    }
  }

  public syncControlInputs(params: SimParams): void {
    this.sliderHeat.value = String(params.reboilerHeat);
    this.valHeat.textContent = `${params.reboilerHeat}%`;

    this.valTrays.textContent = `${params.trayCount} Trays`;
    this.btnTrayMinus.disabled = params.trayCount <= 4;
    this.btnTrayPlus.disabled = params.trayCount >= 12;

    this.sliderReflux.value = params.refluxRatio.toFixed(1);
    this.valReflux.textContent = `${params.refluxRatio.toFixed(1)} : 1`;
  }

  public updateFromSnapshot(mission: MissionDef, params: SimParams, snap: SimSnapshot): void {
    if (mission.id !== this.lastMissionId || snap.ports.length !== this.currentPortCount) {
      this.syncMissionHeader(mission, params);
    }

    // Energy & Thermal readouts
    this.energyEl.textContent = `${snap.energyKwh.toFixed(1)} kWh`;
    this.energyEl.style.color =
      snap.energyKwh <= mission.threeStarKwh
        ? '#4ade80'
        : snap.energyKwh <= mission.twoStarKwh
          ? '#fbbf24'
          : '#f87171';

    this.valReboilerTemp.textContent = `Reboiler: ${snap.reboilerTempC}°C`;
    this.valFloodLimit.textContent = `Flood > ${snap.floodThreshold}%`;
    this.heatFloodMarker.style.left = `${snap.floodThreshold}%`;

    // Column status badge & Vapor Flood banner
    if (snap.isFlooding) {
      this.statusEl.textContent = 'FLOODING';
      this.statusEl.style.color = '#f87171';
      this.floodBanner.classList.remove('hidden');
      this.floodBannerText.textContent = `Excess reboiler heat is pushing vapor up so fast that liquid backs up on the trays! Dial Reboiler Heat below ${snap.floodThreshold}% to recover.`;
    } else if (snap.isUnderheated) {
      this.statusEl.textContent = 'LOW HEAT';
      this.statusEl.style.color = '#fbbf24';
      this.floodBanner.classList.add('hidden');
    } else if (snap.batchComplete) {
      this.statusEl.textContent = 'COMPLETE';
      this.statusEl.style.color = '#38e8ff';
      this.floodBanner.classList.add('hidden');
    } else {
      this.statusEl.textContent = 'STEADY';
      this.statusEl.style.color = '#4ade80';
      this.floodBanner.classList.add('hidden');
    }

    // Update output port cards
    for (let i = 0; i < snap.ports.length; i++) {
      const p = snap.ports[i];
      const card = document.getElementById(`port-card-${i}`);
      if (!card) continue;
      card.classList.toggle('met', p.targetMet);

      const purityEl = card.querySelector('.js-purity') as HTMLElement | null;
      const volEl = card.querySelector('.js-vol') as HTMLElement | null;
      const barEl = card.querySelector('.js-bar') as HTMLElement | null;

      if (purityEl) {
        purityEl.textContent = `${p.avgPurity.toFixed(1)}% / ${p.targetPurity}%`;
        purityEl.className =
          'js-purity ' +
          (p.avgPurity >= p.targetPurity
            ? 'purity-good'
            : p.avgPurity >= p.targetPurity - 8
              ? 'purity-warn'
              : 'purity-bad');
      }
      if (volEl) {
        volEl.textContent = `${p.collectedLiters.toFixed(1)} / ${p.targetVolumeL} L`;
      }
      if (barEl) {
        const pct = Math.min(100, (p.collectedLiters / p.targetVolumeL) * 100);
        barEl.style.width = `${pct.toFixed(1)}%`;
      }
    }

    // Advance interactive tutorial steps automatically when player performs action
    if (this.tutorialActive && mission.id === 'bio_ethanol') {
      const step = TUTORIAL_STEPS[this.tutorialStepIdx];
      if (step?.checkDone && step.checkDone(params, snap)) {
        this.tutorialStepIdx = Math.min(TUTORIAL_STEPS.length - 1, this.tutorialStepIdx + 1);
        this.renderTutorialStep();
        if (this.tutorialStepIdx === TUTORIAL_STEPS.length - 1) {
          this.cb.onTutorialComplete();
        }
      }
    }

    // Helpful hint if flasks are full but purity fell short
    if (snap.batchNeedsFlush && !snap.isFlooding) {
      this.showMentorTip(
        'Your flasks filled up before reaching target purity! Tune Trays or Reflux slightly higher, then tap "Flush Flasks" to collect a clean batch.',
        2,
        'Tip'
      );
    }

    // Batch Complete modal
    if (snap.batchComplete && !this.summaryShownForBatch) {
      this.summaryShownForBatch = true;
      this.openSummaryModal(mission, snap);
    }
  }

  public openConceptModal(termId: string, expr: 0 | 1 | 2 | 3 = 1): void {
    const term = getGlossaryTerm(termId);
    this.conceptTitle.textContent = term.title;
    this.conceptBody.textContent = term.definition;
    this.conceptAnalogy.textContent = `Real-World Analogy: ${term.analogy}`;
    this.conceptAvatar.className = `mentor-avatar expr-${expr}`;
    this.conceptModal.classList.remove('hidden');
    this.cb.onConceptShown(termId);
  }

  private showMentorTip(text: string, expr: 0 | 1 | 2 | 3, tag: string): void {
    this.mentorBar.classList.remove('hidden');
    this.mentorBarAvatar.className = `mentor-avatar mentor-bar-avatar expr-${expr}`;
    this.tutorialStepTag.textContent = tag;
    this.mentorBarText.textContent = text;
    this.btnTutorialNext.style.display = 'none';
  }

  private renderTutorialStep(): void {
    const step = TUTORIAL_STEPS[this.tutorialStepIdx];
    this.mentorBarAvatar.className = `mentor-avatar mentor-bar-avatar expr-${step.expr}`;
    this.tutorialStepTag.textContent = `Step ${this.tutorialStepIdx + 1} / ${TUTORIAL_STEPS.length}`;
    this.mentorBarText.textContent = step.text;
    this.btnTutorialNext.style.display =
      this.tutorialStepIdx < TUTORIAL_STEPS.length - 1 ? 'inline-block' : 'none';
  }

  private rebuildPortCards(mission: MissionDef): void {
    this.currentPortCount = mission.components.length;
    this.portCardsContainer.innerHTML = '';
    mission.components.forEach((c, idx) => {
      const card = document.createElement('div');
      card.id = `port-card-${idx}`;
      card.className = 'port-card';
      card.innerHTML = `
        <div class="port-head">
          <span class="port-name-wrap">
            <span class="color-dot" style="background:${c.colorHex};"></span>
            <span>${c.name}</span>
          </span>
          <span class="port-bp">BP ${c.boilingPointC}°C</span>
        </div>
        <div class="port-metrics">
          <span>Purity: <strong class="js-purity purity-warn">0% / ${c.targetPurity}%</strong></span>
          <span class="js-vol">0.0 / ${c.targetVolumeL} L</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill js-bar" style="width:0%;background:${c.colorHex};"></div>
        </div>
      `;
      this.portCardsContainer.appendChild(card);
    });
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const term of GLOSSARY_TERMS) {
      const item = document.createElement('div');
      item.className = 'glossary-item';
      item.innerHTML = `
        <div class="glossary-term-title">${term.title}</div>
        <div class="glossary-term-desc">${term.definition}</div>
        <div style="font-size:13px;color:#5eead4;margin-top:4px;">Analogy: ${term.analogy}</div>
      `;
      this.glossaryList.appendChild(item);
    }
  }

  private openMissionsModal(): void {
    this.missionCardList.innerHTML = '';
    for (const m of MISSIONS) {
      const stars = this.saveData.completedMissions[m.id] ?? 0;
      const bestKwh = this.saveData.bestEnergyKwh[m.id];
      const starsStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      const btn = document.createElement('button');
      btn.className = `mission-select-card ${m.id === this.lastMissionId ? 'active' : ''}`;
      btn.innerHTML = `
        <div class="mission-card-top">
          <span>${m.title}</span>
          <span class="stars-text">${starsStr}</span>
        </div>
        <div style="font-size:13px;color:#9ec0d9;">${m.subtitle}${bestKwh ? ` • Best: ${bestKwh.toFixed(1)} kWh` : ''}</div>
        <div style="font-size:13px;color:#dceeff;margin-top:2px;">${m.realWorldContext}</div>
      `;
      btn.addEventListener('click', () => {
        this.cb.onUiClick();
        this.missionsModal.classList.add('hidden');
        this.cb.onSelectMission(m.id);
      });
      this.missionCardList.appendChild(btn);
    }
    this.missionsModal.classList.remove('hidden');
  }

  private openSummaryModal(mission: MissionDef, snap: SimSnapshot): void {
    this.summaryTitle.textContent = `${mission.shortTitle} Separated!`;
    this.summaryStars.textContent = '★'.repeat(snap.starsEarned) + '☆'.repeat(3 - snap.starsEarned);
    this.summaryMessage.textContent =
      snap.starsEarned === 3
        ? 'Outstanding engineering! You hit every purity target with top energy efficiency!'
        : snap.starsEarned === 2
          ? 'Great separation! Try lowering excess reflux or heat slightly to earn 3 Stars for energy efficiency.'
          : 'Pure fractions collected! Next time, tune closer to the optimal reflux and heat sweet spot to save energy.';

    const avgPurityAll =
      snap.ports.reduce((acc, p) => acc + p.avgPurity, 0) / Math.max(1, snap.ports.length);
    this.summaryStats.innerHTML = `
      <div class="summary-stat">
        <div class="summary-stat-label">Average Purity</div>
        <div class="summary-stat-val" style="color:#4ade80;">${avgPurityAll.toFixed(1)}%</div>
      </div>
      <div class="summary-stat">
        <div class="summary-stat-label">Energy Used</div>
        <div class="summary-stat-val" style="color:#fbbf24;">${snap.energyKwh.toFixed(1)} kWh</div>
      </div>
    `;
    this.summaryTakeaway.textContent = `Real-World Connection: ${mission.realWorldTakeaway}`;

    const hasNext = mission.index < MISSIONS.length - 1;
    this.btnSummaryNext.textContent = hasNext ? 'Next Feedstock' : 'All Missions';
    this.summaryModal.classList.remove('hidden');
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.cb.onStartGame();
    });

    this.sliderHeat.addEventListener('input', () => {
      const val = Number(this.sliderHeat.value);
      this.valHeat.textContent = `${val}%`;
      this.cb.onParamsChange({ reboilerHeat: val }, 'heat');
    });

    this.btnTrayMinus.addEventListener('click', () => {
      const cur = parseInt(this.valTrays.textContent || '6', 10);
      this.cb.onParamsChange({ trayCount: Math.max(4, cur - 1) }, 'tray');
    });

    this.btnTrayPlus.addEventListener('click', () => {
      const cur = parseInt(this.valTrays.textContent || '6', 10);
      this.cb.onParamsChange({ trayCount: Math.min(12, cur + 1) }, 'tray');
    });

    this.sliderReflux.addEventListener('input', () => {
      const val = Number(this.sliderReflux.value);
      this.valReflux.textContent = `${val.toFixed(1)} : 1`;
      this.cb.onParamsChange({ refluxRatio: val }, 'reflux');
    });

    document.getElementById('btn-flush')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onFlushFlasks();
    });

    this.btnPause.addEventListener('click', () => {
      this.cb.onUiClick();
      const paused = this.cb.onTogglePause();
      this.btnPause.textContent = paused ? 'Resume' : 'Pause';
    });

    document.getElementById('btn-reset')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.cb.onResetBatch();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.btnMute.textContent = muted ? 'Muted' : 'SFX On';
    });

    document.getElementById('btn-glossary')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.glossaryModal.classList.remove('hidden');
    });

    document.getElementById('btn-glossary-close')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.glossaryModal.classList.add('hidden');
    });

    document.getElementById('btn-missions')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.openMissionsModal();
    });

    document.getElementById('btn-missions-close')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.missionsModal.classList.add('hidden');
    });

    document.getElementById('btn-concept-ok')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.conceptModal.classList.add('hidden');
    });

    this.btnTutorialNext.addEventListener('click', () => {
      this.cb.onUiClick();
      this.tutorialStepIdx = Math.min(TUTORIAL_STEPS.length - 1, this.tutorialStepIdx + 1);
      this.renderTutorialStep();
      if (this.tutorialStepIdx === TUTORIAL_STEPS.length - 1) {
        this.cb.onTutorialComplete();
      }
    });

    document.getElementById('btn-tutorial-skip')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.tutorialActive = false;
      this.mentorBar.classList.add('hidden');
      this.cb.onTutorialComplete();
    });

    document.getElementById('btn-summary-replay')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.summaryModal.classList.add('hidden');
      this.cb.onResetBatch();
    });

    this.btnSummaryNext.addEventListener('click', () => {
      this.cb.onUiClick();
      this.summaryModal.classList.add('hidden');
      const curIdx = MISSIONS.findIndex((m) => m.id === this.lastMissionId);
      if (curIdx >= 0 && curIdx < MISSIONS.length - 1) {
        this.cb.onSelectMission(MISSIONS[curIdx + 1].id);
      } else {
        this.openMissionsModal();
      }
    });

    // Inline "?" vocabulary term buttons
    document.querySelectorAll('.term-help').forEach((btn) => {
      btn.addEventListener('click', () => {
        const termId = (btn as HTMLElement).dataset.term;
        if (termId) {
          this.cb.onUiClick();
          this.openConceptModal(termId, 1);
        }
      });
    });
  }
}
