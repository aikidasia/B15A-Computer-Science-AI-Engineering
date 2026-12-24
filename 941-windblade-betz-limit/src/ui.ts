import { CONCEPTS, GLOSSARY_ENTRIES, SITES, TUTORIAL_STEPS } from './config';
import { getSeasonFromDay } from './physics';
import type { ConceptId, SaveData, SimState, TurbineControls } from './types';

export interface UIActions {
  onStart: () => void;
  onControlChange: (partial: Partial<TurbineControls>) => void;
  onToggleSpeed: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onSelectSite: (siteIndex: number) => void;
  onSkipTutorial: () => void;
  onModalClosed: () => void;
  onClickSfx: () => void;
}

export class GameUI {
  private actions: UIActions;
  private modalOpen = false;
  private lastTutorialStep = -2;
  private lastSiteIndex = -1;

  // Cached DOM references
  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private uiLayer = document.getElementById('ui-layer')!;
  private modalBackdrop = document.getElementById('modal-backdrop')!;
  private modalContent = document.getElementById('modal-content')!;

  private hudWind = document.getElementById('hud-wind')!;
  private hudWindTag = document.getElementById('hud-wind-tag')!;
  private hudPower = document.getElementById('hud-power')!;
  private hudRpm = document.getElementById('hud-rpm')!;
  private hudCp = document.getElementById('hud-cp')!;
  private meterCp = document.getElementById('meter-cp')!;
  private hudMwh = document.getElementById('hud-mwh')!;
  private hudYearDay = document.getElementById('hud-year-day')!;
  private meterMwh = document.getElementById('meter-mwh')!;
  private hudHealth = document.getElementById('hud-health')!;
  private hudStressTag = document.getElementById('hud-stress-tag')!;
  private meterHealth = document.getElementById('meter-health')!;

  private bannerSiteName = document.getElementById('banner-site-name')!;
  private bannerForecast = document.getElementById('banner-forecast')!;
  private bannerFlowBadge = document.getElementById('banner-flow-badge')!;

  private tutorialBar = document.getElementById('tutorial-bar')!;
  private tutStepTag = document.getElementById('tut-step-tag')!;
  private tutStepText = document.getElementById('tut-step-text')!;
  private btnTutNext = document.getElementById('btn-tut-next') as HTMLButtonElement;

  private sliderPitch = document.getElementById('slider-pitch') as HTMLInputElement;
  private valPitch = document.getElementById('val-pitch')!;
  private optPitchHint = document.getElementById('opt-pitch-hint')!;
  private sliderDiameter = document.getElementById('slider-diameter') as HTMLInputElement;
  private valDiameter = document.getElementById('val-diameter')!;
  private hintArea = document.getElementById('hint-area')!;
  private sliderCutout = document.getElementById('slider-cutout') as HTMLInputElement;
  private valCutout = document.getElementById('val-cutout')!;
  private hintCutout = document.getElementById('hint-cutout')!;
  private btnFeather = document.getElementById('btn-feather') as HTMLButtonElement;

  private btnSpeed = document.getElementById('btn-speed') as HTMLButtonElement;
  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private btnSites = document.getElementById('btn-sites') as HTMLButtonElement;
  private btnGuide = document.getElementById('btn-guide') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  constructor(actions: UIActions) {
    this.actions = actions;
    this.bindEvents();
  }

  setReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Start Engineering Lab';
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.actions.onStart();
    });

    // Pitch slider & steppers
    this.sliderPitch.addEventListener('input', () => {
      this.actions.onControlChange({ pitchDeg: Number(this.sliderPitch.value) });
    });
    document.getElementById('pitch-minus')!.addEventListener('click', () => {
      this.actions.onClickSfx();
      this.actions.onControlChange({ pitchDeg: Math.max(0, Number(this.sliderPitch.value) - 2) });
    });
    document.getElementById('pitch-plus')!.addEventListener('click', () => {
      this.actions.onClickSfx();
      this.actions.onControlChange({ pitchDeg: Math.min(90, Number(this.sliderPitch.value) + 2) });
    });

    // Diameter slider & steppers
    this.sliderDiameter.addEventListener('input', () => {
      this.actions.onControlChange({ diameterM: Number(this.sliderDiameter.value) });
    });
    document.getElementById('dia-minus')!.addEventListener('click', () => {
      this.actions.onClickSfx();
      const min = Number(this.sliderDiameter.min);
      this.actions.onControlChange({ diameterM: Math.max(min, Number(this.sliderDiameter.value) - 4) });
    });
    document.getElementById('dia-plus')!.addEventListener('click', () => {
      this.actions.onClickSfx();
      const max = Number(this.sliderDiameter.max);
      this.actions.onControlChange({ diameterM: Math.min(max, Number(this.sliderDiameter.value) + 4) });
    });

    // Cut-Out slider & steppers
    this.sliderCutout.addEventListener('input', () => {
      this.actions.onControlChange({ cutOutSpeed: Number(this.sliderCutout.value) });
    });
    document.getElementById('cut-minus')!.addEventListener('click', () => {
      this.actions.onClickSfx();
      this.actions.onControlChange({ cutOutSpeed: Math.max(14, Number(this.sliderCutout.value) - 1) });
    });
    document.getElementById('cut-plus')!.addEventListener('click', () => {
      this.actions.onClickSfx();
      this.actions.onControlChange({ cutOutSpeed: Math.min(30, Number(this.sliderCutout.value) + 1) });
    });

    // Manual feather toggle
    this.btnFeather.addEventListener('click', () => {
      this.actions.onClickSfx();
      const active = this.btnFeather.classList.contains('active');
      this.actions.onControlChange({ manualFeather: !active });
    });

    // Top bar utility buttons
    this.btnSpeed.addEventListener('click', () => {
      this.actions.onClickSfx();
      this.actions.onToggleSpeed();
    });
    this.btnPause.addEventListener('click', () => {
      this.actions.onClickSfx();
      this.actions.onTogglePause();
    });
    this.btnMute.addEventListener('click', () => {
      this.actions.onToggleMute();
    });
    this.btnTutNext.addEventListener('click', () => {
      this.actions.onClickSfx();
      this.actions.onSkipTutorial();
    });
  }

  bindModalButtons(getState: () => SimState, getSave: () => SaveData): void {
    this.btnSites.addEventListener('click', () => {
      this.actions.onClickSfx();
      this.showSitesModal(getState(), getSave());
    });
    this.btnGuide.addEventListener('click', () => {
      this.actions.onClickSfx();
      this.showGuideModal();
    });
  }

  showGameplay(): void {
    this.titleOverlay.classList.add('hidden');
    this.uiLayer.classList.remove('hidden');
  }

  isModalOpen(): boolean {
    return this.modalOpen;
  }

  closeModal(): void {
    this.modalOpen = false;
    this.modalBackdrop.classList.add('hidden');
    this.modalContent.innerHTML = '';
    this.actions.onModalClosed();
  }

  showConceptModal(conceptId: ConceptId): void {
    const info = CONCEPTS[conceptId];
    if (!info) return;
    this.modalOpen = true;
    this.modalBackdrop.classList.remove('hidden');
    this.modalContent.innerHTML = `
      <div class="modal-head">
        <img class="modal-portrait" src="assets/sprites/engineer_portrait.png" alt="Engineer Maya" />
        <div>
          <div class="modal-eyebrow">${info.eyebrow}</div>
          <h2 class="modal-title">${info.title}</h2>
        </div>
      </div>
      <div class="modal-body">
        ${info.paragraphs.map((p) => `<p>${p}</p>`).join('')}
        <div class="formula-box">${info.formula}</div>
        <p style="color:#6ee7b7; font-weight:700;">Engineer Tip: ${info.tip}</p>
      </div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="btn-primary">Got It!</button>
      </div>
    `;
    document.getElementById('modal-ok-btn')!.addEventListener('click', () => {
      this.actions.onClickSfx();
      this.closeModal();
    });
  }

  showGuideModal(): void {
    this.modalOpen = true;
    this.modalBackdrop.classList.remove('hidden');
    const itemsHtml = GLOSSARY_ENTRIES.map(
      (g) => `<div class="glossary-item"><strong>${g.term}</strong><span>${g.plain}</span></div>`,
    ).join('');
    this.modalContent.innerHTML = `
      <div class="modal-head">
        <img class="modal-portrait" src="assets/sprites/engineer_portrait.png" alt="Engineer Maya" />
        <div>
          <div class="modal-eyebrow">K–12 Engineering Reference</div>
          <h2 class="modal-title">Windblade Field Guide</h2>
        </div>
      </div>
      <div class="modal-body">${itemsHtml}</div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="btn-primary">Back to Lab</button>
      </div>
    `;
    document.getElementById('modal-ok-btn')!.addEventListener('click', () => {
      this.actions.onClickSfx();
      this.closeModal();
    });
  }

  showSitesModal(state: SimState, save: SaveData): void {
    this.modalOpen = true;
    this.modalBackdrop.classList.remove('hidden');
    const rows = SITES.map((s) => {
      const unlocked = save.unlockedSites.includes(s.id);
      const isCurrent = state.siteIndex === s.id;
      const best = save.bestMWhBySite[s.id] ?? 0;
      return `
        <div class="site-option ${isCurrent ? 'current' : ''} ${unlocked ? '' : 'locked'}">
          <div>
            <strong style="color:#fff; font-size:15px;">${s.name}</strong>
            <div style="font-size:12px; color:#9cc2d9; margin-top:2px;">${s.subtitle}</div>
            <div style="font-size:12px; color:#6ee7b7; margin-top:4px;">
              Target: ${s.targetMWh.toLocaleString()} MWh/yr · Max Rotor: ${s.maxDiameter}m
              ${best > 0 ? ` · Best: ${best.toLocaleString()} MWh` : ''}
            </div>
          </div>
          <div>
            ${
              unlocked
                ? `<button class="btn-secondary site-pick-btn" data-site="${s.id}">${isCurrent ? 'Active' : 'Deploy'}</button>`
                : `<span class="status-badge badge-spilling">Locked</span>`
            }
          </div>
        </div>
      `;
    }).join('');

    this.modalContent.innerHTML = `
      <div class="modal-head">
        <div>
          <div class="modal-eyebrow">Coastal &amp; Offshore Wind Map</div>
          <h2 class="modal-title">Select Turbine Site</h2>
        </div>
      </div>
      <div class="modal-body">
        <p>Hit each site's Annual MWh target to unlock stronger coastal winds and larger rotor engineering tiers!</p>
        <div class="site-grid">${rows}</div>
      </div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="btn-secondary">Close</button>
      </div>
    `;

    this.modalContent.querySelectorAll<HTMLButtonElement>('.site-pick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.site);
        this.actions.onClickSfx();
        this.closeModal();
        this.actions.onSelectSite(idx);
      });
    });

    document.getElementById('modal-ok-btn')!.addEventListener('click', () => {
      this.actions.onClickSfx();
      this.closeModal();
    });
  }

  showYearSummaryModal(
    siteIndex: number,
    achievedMWh: number,
    targetHit: boolean,
    newlyUnlockedSiteIndex: number | null,
  ): void {
    const site = SITES[siteIndex] ?? SITES[0];
    const homesPowered = Math.max(1, Math.round(achievedMWh / 10));
    this.modalOpen = true;
    this.modalBackdrop.classList.remove('hidden');

    const unlockSite = newlyUnlockedSiteIndex !== null ? SITES[newlyUnlockedSiteIndex] : null;

    this.modalContent.innerHTML = `
      <div class="modal-head">
        <img class="modal-portrait" src="assets/sprites/engineer_portrait.png" alt="Engineer Maya" />
        <div>
          <div class="modal-eyebrow">${targetHit ? 'Annual Target Achieved!' : 'Annual Production Report'}</div>
          <h2 class="modal-title">${unlockSite ? `Unlocked: ${unlockSite.name}!` : `${achievedMWh.toLocaleString()} MWh Generated`}</h2>
        </div>
      </div>
      <div class="modal-body">
        <p>Your turbine at <strong>${site.name}</strong> delivered <strong>${achievedMWh.toLocaleString()} MWh</strong> this year—enough clean electricity to power roughly <strong>${homesPowered.toLocaleString()} homes</strong> for a full year!</p>
        <div class="formula-box">
          Target: ${site.targetMWh.toLocaleString()} MWh · Your Output: ${achievedMWh.toLocaleString()} MWh
        </div>
        <p>${
          unlockSite
            ? `${unlockSite.engineeringNote}`
            : targetHit
            ? 'Outstanding engineering! Keep refining pitch and cut-out speeds for an even higher annual record.'
            : 'Try widening your Rotor Diameter (R²) and tuning Blade Pitch closer to the 59.3% Betz Limit to clear the annual target!'
        }</p>
      </div>
      <div class="modal-actions">
        ${
          unlockSite
            ? `<button id="modal-next-site" class="btn-primary">Deploy to ${unlockSite.name.split(':')[1]?.trim() || 'Next Site'}</button>`
            : ''
        }
        <button id="modal-ok-btn" class="${unlockSite ? 'btn-secondary' : 'btn-primary'}">Continue Next Year</button>
      </div>
    `;

    const nextBtn = document.getElementById('modal-next-site');
    if (nextBtn && unlockSite) {
      nextBtn.addEventListener('click', () => {
        this.actions.onClickSfx();
        this.closeModal();
        this.actions.onSelectSite(unlockSite.id);
      });
    }
    document.getElementById('modal-ok-btn')!.addEventListener('click', () => {
      this.actions.onClickSfx();
      this.closeModal();
    });
  }

  showGearboxTripModal(): void {
    this.modalOpen = true;
    this.modalBackdrop.classList.remove('hidden');
    this.modalContent.innerHTML = `
      <div class="modal-head">
        <img class="modal-portrait" src="assets/sprites/engineer_portrait.png" alt="Engineer Maya" />
        <div>
          <div class="modal-eyebrow" style="color:#f87171;">Safety Trip · Gearbox Overloaded</div>
          <h2 class="modal-title">Gale Force Overheated the Gearbox!</h2>
        </div>
      </div>
      <div class="modal-body">
        <p>High storm winds pushed too much torque through the unfeathered blades, forcing an automatic emergency shutdown while crews cool and reset the gearbox.</p>
        <div class="formula-box">Fix: Lower your Storm Cut-Out Speed so blades auto-feather before peak gales arrive!</div>
      </div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="btn-primary">Repair &amp; Resume</button>
      </div>
    `;
    document.getElementById('modal-ok-btn')!.addEventListener('click', () => {
      this.actions.onClickSfx();
      this.closeModal();
    });
  }

  sync(state: SimState, isMuted: boolean): void {
    const site = SITES[state.siteIndex] ?? SITES[0];

    // Sync site-specific slider limits when site changes
    if (this.lastSiteIndex !== state.siteIndex) {
      this.lastSiteIndex = state.siteIndex;
      this.sliderDiameter.min = String(site.minDiameter);
      this.sliderDiameter.max = String(site.maxDiameter);
      this.bannerSiteName.textContent = site.name;
    }

    // Top telemetry
    this.hudWind.textContent = `${state.windSpeed.toFixed(1)} m/s`;
    this.hudWindTag.textContent = state.isStorm ? 'GALE!' : state.windSpeed > 13 ? 'Strong' : 'Breeze';
    this.hudWindTag.style.color = state.isStorm ? '#f87171' : '#38e0f5';

    this.hudPower.textContent = `${state.powerMW.toFixed(2)} MW`;
    this.hudRpm.textContent = `${state.rpm.toFixed(1)} RPM`;

    const cpPct = state.cp * 100;
    this.hudCp.textContent = `${cpPct.toFixed(1)}%`;
    this.meterCp.style.width = `${Math.min(100, cpPct)}%`;
    this.meterCp.style.background =
      state.flowState === 'blocking'
        ? '#f87171'
        : state.flowState === 'optimal'
        ? 'linear-gradient(90deg, #38e0f5, #34e89e)'
        : '#fbbf24';

    const { season, dayInSeason } = getSeasonFromDay(state.dayOfYear);
    this.hudYearDay.textContent = `${season} · D${dayInSeason}`;
    this.hudMwh.textContent = `${Math.round(state.annualMWh).toLocaleString()} / ${site.targetMWh.toLocaleString()} MWh`;
    const mwhPct = Math.min(100, (state.annualMWh / site.targetMWh) * 100);
    this.meterMwh.style.width = `${mwhPct}%`;

    const hp = Math.round(state.gearboxHealth);
    this.hudHealth.textContent = `${hp}%`;
    this.meterHealth.style.width = `${hp}%`;
    this.meterHealth.style.background = hp > 60 ? '#34e89e' : hp > 30 ? '#fbbf24' : '#f87171';
    this.hudStressTag.textContent =
      state.repairTimer > 0 ? 'Repairing' : state.gearboxStress > 40 ? 'HIGH STRESS' : state.isFeathered ? 'Protected' : 'Safe';
    this.hudStressTag.style.color = state.gearboxStress > 40 || state.repairTimer > 0 ? '#f87171' : '#34e89e';

    // Forecast & Flow badge
    this.bannerForecast.textContent = `Forecast: ${state.forecastText}`;
    this.bannerFlowBadge.className = 'status-badge';
    if (state.isStorm && !state.isFeathered) {
      this.bannerFlowBadge.classList.add('badge-storm');
      this.bannerFlowBadge.textContent = 'GALE · FEATHER NOW!';
    } else if (state.flowState === 'feathered') {
      this.bannerFlowBadge.classList.add('badge-feathered');
      this.bannerFlowBadge.textContent = 'Feathered Safe';
    } else if (state.flowState === 'blocking') {
      this.bannerFlowBadge.classList.add('badge-blocking');
      this.bannerFlowBadge.textContent = 'Blocking Wind (Betz Drop)';
    } else if (state.flowState === 'optimal') {
      this.bannerFlowBadge.classList.add('badge-optimal');
      this.bannerFlowBadge.textContent = 'Optimal Betz Flow';
    } else {
      this.bannerFlowBadge.classList.add('badge-spilling');
      this.bannerFlowBadge.textContent = 'Spilling Wind';
    }

    // Bottom sliders & readouts
    this.sliderPitch.value = String(Math.round(state.controls.pitchDeg));
    this.valPitch.textContent = state.isFeathered
      ? `88° (Feathered)`
      : `${Math.round(state.controls.pitchDeg)}°`;
    this.optPitchHint.textContent = site.showPitchGuides
      ? `Optimal: ~${state.optimalPitchDeg}°`
      : '';

    this.sliderDiameter.value = String(Math.round(state.controls.diameterM));
    this.valDiameter.textContent = `${Math.round(state.controls.diameterM)} m`;
    this.hintArea.textContent = `Swept Area: ${Math.round(state.sweptAreaM2).toLocaleString()} m² (πR²)`;

    this.sliderCutout.value = String(Math.round(state.controls.cutOutSpeed));
    this.valCutout.textContent = `${Math.round(state.controls.cutOutSpeed)} m/s`;
    this.hintCutout.textContent = `Auto-feathers > ${Math.round(state.controls.cutOutSpeed)} m/s`;

    this.btnFeather.classList.toggle('active', state.controls.manualFeather);
    this.btnFeather.textContent = state.controls.manualFeather ? 'Unfeather' : 'Feather';

    // Utility buttons
    this.btnSpeed.textContent = `${state.simSpeed}×`;
    this.btnSpeed.classList.toggle('active', state.simSpeed === 2);
    this.btnPause.textContent = state.paused ? 'Resume' : 'Pause';
    this.btnPause.classList.toggle('active', state.paused);
    this.btnMute.textContent = isMuted ? 'Muted' : 'Sound';

    // Tutorial bar
    if (this.lastTutorialStep !== state.tutorialStep) {
      this.lastTutorialStep = state.tutorialStep;
      document.querySelectorAll('.control-card').forEach((el) => el.classList.remove('highlight-guide'));

      if (state.tutorialStep >= 0 && state.tutorialStep < TUTORIAL_STEPS.length) {
        const def = TUTORIAL_STEPS[state.tutorialStep];
        this.tutorialBar.classList.remove('hidden');
        this.tutStepTag.textContent = def.tag;
        this.tutStepText.textContent = def.text;
        this.btnTutNext.textContent = state.tutorialStep === TUTORIAL_STEPS.length - 1 ? 'Got It' : 'Skip';
        if (def.highlightCard) {
          document.getElementById(def.highlightCard)?.classList.add('highlight-guide');
        }
      } else {
        this.tutorialBar.classList.add('hidden');
      }
    }
  }
}
