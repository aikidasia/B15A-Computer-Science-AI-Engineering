import { GLOSSARY_TERMS, SCENARIOS, SCENARIO_BY_ID, TUTORIAL_STEPS } from './data';
import { CockpitAudio } from './audio';
import { CockpitScene } from './scenes/CockpitScene';
import { AlertEvent, TelemetrySnapshot, WeatherType } from './types';

export class CockpitUI {
  private scene: CockpitScene;
  private audio: CockpitAudio;

  // Root overlays
  private titleOverlay: HTMLElement;
  private hudRoot: HTMLElement;
  private briefingModal: HTMLElement;
  private glossaryModal: HTMLElement;
  private debriefModal: HTMLElement;
  private tutorialBanner: HTMLElement;
  private alertToast: HTMLElement;

  // HUD readouts
  private weatherBadge: HTMLElement;
  private safetyVal: HTMLElement;
  private safetyFill: HTMLElement;
  private effVal: HTMLElement;
  private effFill: HTMLElement;
  private progressVal: HTMLElement;
  private egoStatusBadge: HTMLElement;
  private muteBtn: HTMLButtonElement;
  private scenarioTabs: HTMLElement;

  // Sliders & labels
  private slCamera: HTMLInputElement;
  private slRadar: HTMLInputElement;
  private slLidar: HTMLInputElement;
  private slKalman: HTMLInputElement;
  private valCamera: HTMLElement;
  private valRadar: HTMLElement;
  private valLidar: HTMLElement;
  private valKalman: HTMLElement;
  private healthCamera: HTMLElement;
  private healthRadar: HTMLElement;
  private healthLidar: HTMLElement;
  private healthKalman: HTMLElement;
  private cardCamera: HTMLElement;
  private cardRadar: HTMLElement;
  private cardLidar: HTMLElement;
  private cardKalman: HTMLElement;

  private alertHideTimeout: number | null = null;
  private wasPausedBeforeGlossary = false;
  private lastScreen = 'title';

  constructor(scene: CockpitScene, audio: CockpitAudio) {
    this.scene = scene;
    this.audio = audio;

    this.titleOverlay = this.el('title-overlay');
    this.hudRoot = this.el('hud-root');
    this.briefingModal = this.el('briefing-modal');
    this.glossaryModal = this.el('glossary-modal');
    this.debriefModal = this.el('debrief-modal');
    this.tutorialBanner = this.el('tutorial-banner');
    this.alertToast = this.el('alert-toast');

    this.weatherBadge = this.el('hud-weather');
    this.safetyVal = this.el('hud-safety-val');
    this.safetyFill = this.el('hud-safety-fill');
    this.effVal = this.el('hud-eff-val');
    this.effFill = this.el('hud-eff-fill');
    this.progressVal = this.el('hud-progress-val');
    this.egoStatusBadge = this.el('hud-ego-status');
    this.muteBtn = this.el('btn-mute') as HTMLButtonElement;
    this.scenarioTabs = this.el('scenario-tabs');

    this.slCamera = this.el('sl-camera') as HTMLInputElement;
    this.slRadar = this.el('sl-radar') as HTMLInputElement;
    this.slLidar = this.el('sl-lidar') as HTMLInputElement;
    this.slKalman = this.el('sl-kalman') as HTMLInputElement;

    this.valCamera = this.el('val-camera');
    this.valRadar = this.el('val-radar');
    this.valLidar = this.el('val-lidar');
    this.valKalman = this.el('val-kalman');

    this.healthCamera = this.el('health-camera');
    this.healthRadar = this.el('health-radar');
    this.healthLidar = this.el('health-lidar');
    this.healthKalman = this.el('health-kalman');

    this.cardCamera = this.el('card-camera');
    this.cardRadar = this.el('card-radar');
    this.cardLidar = this.el('card-lidar');
    this.cardKalman = this.el('card-kalman');

    this.buildScenarioTabs();
    this.buildGlossaryCards();
    this.bindControls();
    this.bindSceneEvents();
  }

  private el(id: string): HTMLElement {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing HUD element #${id}`);
    return node;
  }

  private buildScenarioTabs(): void {
    this.scenarioTabs.innerHTML = '';
    for (const sc of SCENARIOS) {
      const btn = document.createElement('button');
      btn.className = 'scenario-tab';
      btn.dataset.scenario = sc.id;
      btn.textContent = sc.shortTitle;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.scene.loadScenario(sc.id, false);
        this.populateBriefing(sc.id);
      });
      this.scenarioTabs.appendChild(btn);
    }
  }

  private buildGlossaryCards(): void {
    const grid = this.el('glossary-grid');
    grid.innerHTML = '';
    for (const item of GLOSSARY_TERMS) {
      const card = document.createElement('div');
      card.className = 'glossary-card';
      card.dataset.termId = item.id;
      card.innerHTML = `
        <div class="glossary-head">
          <span class="glossary-dot" style="background:${item.badgeColor}"></span>
          <h3>${item.term}</h3>
        </div>
        <p class="glossary-def">${item.plainDefinition}</p>
        <p class="glossary-analogy"><strong>Real-World Analogy:</strong> ${item.analogy}</p>
        <p class="glossary-tip"><strong>Cockpit Tip:</strong> ${item.inGameTip}</p>
      `;
      grid.appendChild(card);
    }
  }

  private bindControls(): void {
    // Launch from title screen
    const startBtn = this.el('btn-launch');
    const launchGame = () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.scene.loadScenario('sunny', true);
    };
    startBtn.addEventListener('click', launchGame);

    // Start from scenario briefing
    this.el('btn-briefing-start').addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.scene.beginActiveScenario();
    });

    // Skip tutorial
    this.el('btn-skip-tutorial').addEventListener('click', () => {
      this.audio.playClick();
      this.scene.skipTutorial();
    });

    // Tutorial term chip
    this.el('btn-tutorial-term').addEventListener('click', () => {
      this.audio.playClick();
      const snap = this.scene.getTelemetrySnapshot();
      const step = TUTORIAL_STEPS[snap.tutorialStepIndex];
      this.openGlossary(step?.conceptTermId ?? 'sensor_fusion');
    });

    // Glossary open/close
    this.el('btn-glossary').addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.openGlossary();
    });
    this.el('btn-glossary-close').addEventListener('click', () => {
      this.audio.playClick();
      this.closeGlossary();
    });

    // Sensor card term buttons
    document.querySelectorAll<HTMLElement>('[data-open-term]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        const termId = btn.dataset.openTerm;
        this.openGlossary(termId);
      });
    });

    // Mute button
    this.muteBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      const muted = this.audio.toggleMute();
      this.muteBtn.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
      this.muteBtn.classList.toggle('is-muted', muted);
    });

    // Weather badge cycles scenarios cleanly on mobile/narrow viewports
    this.weatherBadge.style.cursor = 'pointer';
    this.weatherBadge.title = 'Click to switch weather scenario';
    this.weatherBadge.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      const cur = this.scene.getScenario();
      const next = SCENARIOS[(cur.index + 1) % SCENARIOS.length];
      this.scene.loadScenario(next.id, false);
      this.populateBriefing(next.id);
    });

    // Debrief buttons
    this.el('btn-debrief-replay').addEventListener('click', () => {
      this.audio.playClick();
      const sc = this.scene.getScenario();
      this.scene.loadScenario(sc.id, true);
    });
    this.el('btn-debrief-next').addEventListener('click', () => {
      this.audio.playClick();
      const cur = this.scene.getScenario();
      const next = SCENARIOS[(cur.index + 1) % SCENARIOS.length];
      this.scene.loadScenario(next.id, false);
      this.populateBriefing(next.id);
    });

    // Sensor weight sliders
    const bindSlider = (input: HTMLInputElement, key: 'camera' | 'radar' | 'lidar' | 'kalman') => {
      input.addEventListener('input', () => {
        this.audio.unlockAndStartBgm();
        this.audio.playTick();
        this.scene.setWeights({ [key]: Number(input.value) });
      });
    };
    bindSlider(this.slCamera, 'camera');
    bindSlider(this.slRadar, 'radar');
    bindSlider(this.slLidar, 'lidar');
    bindSlider(this.slKalman, 'kalman');

    // Keyboard shortcuts (Space/Enter to start, G for glossary, M for mute, Escape to close modal)
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && !this.glossaryModal.classList.contains('hidden')) {
        this.closeGlossary();
        return;
      }
      if (e.code === 'KeyG' && this.scene.getScreen() === 'playing') {
        if (this.glossaryModal.classList.contains('hidden')) {
          this.openGlossary();
        } else {
          this.closeGlossary();
        }
      }
      if (e.code === 'KeyM') {
        this.muteBtn.click();
      }
      if ((e.code === 'Space' || e.code === 'Enter') && this.scene.getScreen() === 'title') {
        e.preventDefault();
        launchGame();
      }
    });
  }

  private bindSceneEvents(): void {
    this.scene.eventsBus.on('telemetry', (snap: TelemetrySnapshot) => {
      this.renderTelemetry(snap);
    });
    this.scene.eventsBus.on('alert', (alert: AlertEvent) => {
      this.showAlert(alert);
    });
    this.scene.eventsBus.on('phantom_brake', () => {
      this.audio.playPhantomBrake();
    });
    this.scene.eventsBus.on('near_miss', () => {
      this.audio.playNearMiss();
    });
    this.scene.eventsBus.on('lock', () => {
      this.audio.playLockOn();
    });
    this.scene.eventsBus.on('tutorial_step', (step: { successText: string }) => {
      this.audio.playStepComplete();
      this.showAlert({
        kind: 'lock',
        title: 'CALIBRATION STEP COMPLETE',
        detail: step.successText,
      });
    });
    this.scene.eventsBus.on('scenario_complete', (snap: TelemetrySnapshot) => {
      this.audio.playLevelComplete();
      this.populateDebrief(snap);
    });
  }

  public openGlossary(focusTermId?: string): void {
    this.wasPausedBeforeGlossary = this.scene.getScreen() === 'playing';
    if (this.wasPausedBeforeGlossary) {
      this.scene.setPaused(true);
    }
    this.glossaryModal.classList.remove('hidden');

    document.querySelectorAll<HTMLElement>('.glossary-card').forEach((card) => {
      const match = focusTermId && card.dataset.termId === focusTermId;
      card.classList.toggle('is-highlighted', Boolean(match));
      if (match) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  public closeGlossary(): void {
    this.glossaryModal.classList.add('hidden');
    if (this.wasPausedBeforeGlossary) {
      this.scene.setPaused(false);
    }
  }

  private populateBriefing(id: WeatherType): void {
    const sc = SCENARIO_BY_ID[id];
    this.el('briefing-tag').textContent = `SCENARIO ${sc.index + 1} OF ${SCENARIOS.length} • ${sc.weatherLabel}`;
    this.el('briefing-title').textContent = sc.briefingHeadline;
    this.el('briefing-body').textContent = sc.briefingBody;
    this.el('briefing-realworld').textContent = sc.realWorldNote;
    this.el('briefing-hint').textContent = sc.recommendedHint;
  }

  private populateDebrief(snap: TelemetrySnapshot): void {
    const sc = SCENARIO_BY_ID[snap.scenarioId];
    const combined = Math.round((snap.safetyScore + snap.efficiencyScore) * 0.5);
    const stars = combined >= 88 ? '★★★' : combined >= 72 ? '★★☆' : '★☆☆';

    this.el('debrief-title').textContent = `${sc.title} Complete!`;
    this.el('debrief-stars').textContent = stars;
    this.el('debrief-safety').textContent = `${snap.safetyScore}%`;
    this.el('debrief-efficiency').textContent = `${snap.efficiencyScore}%`;
    this.el('debrief-phantom').textContent = `${snap.phantomBrakes}`;
    this.el('debrief-nearmiss').textContent = `${snap.nearMisses}`;
    this.el('debrief-takeaway').textContent = sc.takeaway;

    const nextBtn = this.el('btn-debrief-next');
    const isLast = sc.index === SCENARIOS.length - 1;
    nextBtn.textContent = isLast ? 'PLAY AGAIN (SUNNY)' : `NEXT: ${SCENARIOS[sc.index + 1].shortTitle.toUpperCase()}`;
  }

  private showAlert(alert: AlertEvent): void {
    this.alertToast.className = `alert-toast alert-${alert.kind}`;
    this.el('alert-title').textContent = alert.title;
    this.el('alert-detail').textContent = alert.detail;
    this.alertToast.classList.remove('hidden');

    if (this.alertHideTimeout !== null) {
      window.clearTimeout(this.alertHideTimeout);
    }
    this.alertHideTimeout = window.setTimeout(() => {
      this.alertToast.classList.add('hidden');
    }, 3200);
  }

  private renderTelemetry(snap: TelemetrySnapshot): void {
    // Screen visibility transitions
    const isTitle = snap.screen === 'title';
    const isBriefing = snap.screen === 'briefing';
    const isDebrief = snap.screen === 'debrief';

    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.hudRoot.classList.toggle('hidden', isTitle);
    this.briefingModal.classList.toggle('hidden', !isBriefing);
    this.debriefModal.classList.toggle('hidden', !isDebrief);

    if (isBriefing && this.lastScreen !== 'briefing') {
      this.populateBriefing(snap.scenarioId);
    }
    this.lastScreen = snap.screen;

    const sc = SCENARIO_BY_ID[snap.scenarioId];

    // Active scenario tab highlight
    this.scenarioTabs.querySelectorAll<HTMLElement>('.scenario-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.scenario === snap.scenarioId);
    });

    // Top bar telemetry
    this.weatherBadge.textContent = sc.weatherLabel;
    this.weatherBadge.dataset.weather = snap.scenarioId;

    this.safetyVal.textContent = `${snap.safetyScore}%`;
    this.safetyFill.style.width = `${snap.safetyScore}%`;
    this.safetyFill.style.background =
      snap.safetyScore >= 75 ? '#34d399' : snap.safetyScore >= 50 ? '#fbbf24' : '#f87171';

    this.effVal.textContent = `${snap.efficiencyScore}%`;
    this.effFill.style.width = `${snap.efficiencyScore}%`;
    this.effFill.style.background =
      snap.efficiencyScore >= 75 ? '#38bdf8' : snap.efficiencyScore >= 50 ? '#fbbf24' : '#f87171';

    const rem = Math.max(0, Math.ceil(snap.durationSec - snap.elapsedSec));
    this.progressVal.textContent =
      sc.isTutorial && !snap.tutorialComplete ? 'TUTORIAL' : `${rem}s LEFT`;

    this.egoStatusBadge.textContent = `${snap.egoStatus} • ${snap.egoSpeedKmh} km/h`;
    this.egoStatusBadge.dataset.status = snap.egoStatus.toLowerCase().replace(/\s+/g, '-');

    // Sync sliders (avoid fighting user if same value)
    if (Number(this.slCamera.value) !== Math.round(snap.weights.camera)) {
      this.slCamera.value = String(Math.round(snap.weights.camera));
    }
    if (Number(this.slRadar.value) !== Math.round(snap.weights.radar)) {
      this.slRadar.value = String(Math.round(snap.weights.radar));
    }
    if (Number(this.slLidar.value) !== Math.round(snap.weights.lidar)) {
      this.slLidar.value = String(Math.round(snap.weights.lidar));
    }
    if (Number(this.slKalman.value) !== Math.round(snap.weights.kalman)) {
      this.slKalman.value = String(Math.round(snap.weights.kalman));
    }

    this.valCamera.textContent = `${Math.round(snap.weights.camera)}%`;
    this.valRadar.textContent = `${Math.round(snap.weights.radar)}%`;
    this.valLidar.textContent = `${Math.round(snap.weights.lidar)}%`;
    this.valKalman.textContent = `${Math.round(snap.weights.kalman)}%`;

    // Health badges
    this.setHealthBadge(this.healthCamera, sc.sensors.camera.statusLabel, sc.sensors.camera.health);
    this.setHealthBadge(this.healthRadar, sc.sensors.radar.statusLabel, sc.sensors.radar.health);
    this.setHealthBadge(this.healthLidar, sc.sensors.lidar.statusLabel, sc.sensors.lidar.health);

    const uncHealth = snap.avgUncertaintyPx <= 26 ? 'good' : snap.avgUncertaintyPx <= 44 ? 'warn' : 'bad';
    const uncLabel =
      snap.avgUncertaintyPx <= 26
        ? `TIGHT ±${snap.avgUncertaintyPx}px`
        : snap.avgUncertaintyPx <= 44
          ? `DRIFT ±${snap.avgUncertaintyPx}px`
          : `NOISY ±${snap.avgUncertaintyPx}px`;
    this.setHealthBadge(this.healthKalman, uncLabel, uncHealth);

    // Tutorial wizard banner & pulsing slider highlight
    const showTutorial = snap.screen === 'playing' && sc.isTutorial && !snap.tutorialComplete;
    this.tutorialBanner.classList.toggle('hidden', !showTutorial);

    this.cardCamera.classList.remove('is-tutorial-focus');
    this.cardRadar.classList.remove('is-tutorial-focus');
    this.cardLidar.classList.remove('is-tutorial-focus');
    this.cardKalman.classList.remove('is-tutorial-focus');

    if (showTutorial) {
      const step = TUTORIAL_STEPS[snap.tutorialStepIndex];
      if (step) {
        this.el('tutorial-step-title').textContent = step.title;
        this.el('tutorial-step-body').textContent = step.instruction;
        const focusCard =
          step.highlightSlider === 'camera'
            ? this.cardCamera
            : step.highlightSlider === 'radar'
              ? this.cardRadar
              : step.highlightSlider === 'lidar'
                ? this.cardLidar
                : this.cardKalman;
        focusCard.classList.add('is-tutorial-focus');
      }
    }
  }

  private setHealthBadge(el: HTMLElement, text: string, health: 'good' | 'warn' | 'bad'): void {
    el.textContent = text;
    el.dataset.health = health;
  }
}
