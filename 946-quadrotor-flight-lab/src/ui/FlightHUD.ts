import { FlightScene } from '../scenes/FlightScene';
import { FlightAudio } from '../audio/FlightAudio';
import { ProgressStore } from '../storage/ProgressStore';
import { MISSIONS } from '../data/missions';
import { GEAR_LIST } from '../data/gear';
import { LESSONS } from '../data/lessons';
import { DroneState, GearId, MissionDef, MissionResult } from '../types';

export class FlightHUD {
  private root: HTMLElement;
  private scene: FlightScene;
  private audio: FlightAudio;
  private store: ProgressStore;

  private titleEl!: HTMLElement;
  private hudTopEl!: HTMLElement;
  private stepBannerEl!: HTMLElement;
  private hudBottomEl!: HTMLElement;
  private modalHostEl!: HTMLElement;

  // Dynamic Telemetry Refs
  private missionTitleEl!: HTMLElement;
  private missionObjEl!: HTMLElement;
  private battValEl!: HTMLElement;
  private battFillEl!: HTMLElement;
  private altValEl!: HTMLElement;
  private tiltValEl!: HTMLElement;
  private windValEl!: HTMLElement;
  private muteBtnEl!: HTMLButtonElement;

  // Wiring Deck Refs
  private wiringDeckEl!: HTMLElement;
  private torquePillEl!: HTMLElement;
  private motorBtns: HTMLButtonElement[] = [];
  private motorDirEls: HTMLElement[] = [];
  private motorRpmEls: HTMLElement[] = [];

  private isCoarsePointer = false;
  private sceneReady = false;
  private activeLessonId: string | null = null;

  constructor(
    root: HTMLElement,
    scene: FlightScene,
    audio: FlightAudio,
    store: ProgressStore
  ) {
    this.root = root;
    this.scene = scene;
    this.audio = audio;
    this.store = store;
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(pointer: coarse)').matches);

    this.buildDOM();
    this.bindSceneEvents();
  }

  private buildDOM(): void {
    this.root.innerHTML = '';

    // 1. Title Screen Overlay (starts gated until scene_ready)
    this.titleEl = document.createElement('div');
    this.titleEl.className = 'title-screen';
    this.titleEl.innerHTML = `
      <div class="title-card">
        <div class="title-badge">AEROSPACE ENGINEERING SIM // FLIGHT LAB</div>
        <h1 class="title-heading">QUADROTOR FLIGHT LAB</h1>
        <p class="title-sub">
          Wire counter-rotating motors to cancel torque, mix four-rotor thrust vectors,
          brave crosswind canyons, and master battery-efficient drone delivery.
        </p>
        <div class="title-actions">
          <button id="btn-start-play" class="btn btn-primary" disabled>START FLIGHT ACADEMY</button>
          <button id="btn-open-academy" class="btn" disabled>MISSIONS &amp; GEAR</button>
        </div>
        <div id="title-star-summary" class="title-stats"></div>
      </div>
    `;
    this.root.appendChild(this.titleEl);

    // 2. Top HUD Bar
    this.hudTopEl = document.createElement('div');
    this.hudTopEl.className = 'hud-top hidden';
    this.hudTopEl.innerHTML = `
      <div class="hud-strip interactive">
        <div class="mission-tag">
          <div id="hud-mission-title" class="mission-title">M-01 // Torque &amp; Hover</div>
          <div id="hud-mission-obj" class="mission-obj">Balance motors &amp; land on Pad B</div>
        </div>
        <div class="gauge-group">
          <div class="gauge">
            <span class="gauge-label">BATTERY</span>
            <span id="g-batt" class="gauge-val">100%</span>
            <div class="battery-bar-wrap"><div id="g-batt-fill" class="battery-bar-fill"></div></div>
          </div>
          <div class="gauge">
            <span class="gauge-label">ALT</span>
            <span id="g-alt" class="gauge-val">0.0m</span>
          </div>
          <div class="gauge">
            <span class="gauge-label">TILT</span>
            <span id="g-tilt" class="gauge-val">0°</span>
          </div>
          <div class="gauge">
            <span class="gauge-label">WIND</span>
            <span id="g-wind" class="gauge-val">0 m/s</span>
          </div>
        </div>
      </div>
      <div class="hud-actions interactive">
        <button id="btn-hud-academy" class="btn btn-sm" title="Missions &amp; Tuning Gear">ACADEMY</button>
        <button id="btn-hud-help" class="btn btn-sm" title="Flight Concept Guide">?</button>
        <button id="btn-hud-restart" class="btn btn-sm" title="Restart Mission">RETRY</button>
        <button id="btn-hud-mute" class="btn btn-sm" title="Toggle Audio">SFX ON</button>
      </div>
    `;
    this.root.appendChild(this.hudTopEl);

    // 3. Contextual Tutorial / Status Banner
    this.stepBannerEl = document.createElement('div');
    this.stepBannerEl.className = 'step-banner hidden';
    this.root.appendChild(this.stepBannerEl);

    // 4. Bottom Flight Deck (Motor Wiring + Tactile Flight Controls)
    this.hudBottomEl = document.createElement('div');
    this.hudBottomEl.className = 'hud-bottom hidden';

    const labels = [
      { id: 0, name: 'M1 FL', key: '1' },
      { id: 1, name: 'M2 FR', key: '2' },
      { id: 2, name: 'M3 RL', key: '3' },
      { id: 3, name: 'M4 RR', key: '4' },
    ];

    this.hudBottomEl.innerHTML = `
      <div id="wiring-deck" class="wiring-deck interactive">
        <div class="wiring-header">
          <span class="wiring-title">MOTOR WIRING</span>
          <span id="torque-pill" class="torque-pill ok">0.0 N·m OK</span>
        </div>
        <div class="motor-grid">
          ${labels
            .map(
              (m) => `
            <button class="motor-btn cw" data-motor="${m.id}">
              <div class="motor-row">
                <span>${m.name}</span>
                <span class="motor-dir motor-dir-cw" data-dir="${m.id}">CW ↻</span>
              </div>
              <div class="rpm-track"><div class="rpm-fill" data-rpm="${m.id}"></div></div>
            </button>
          `
            )
            .join('')}
        </div>
        <div class="wiring-hint">
          <span>Tap motor to flip CW/CCW</span>
          <span>${this.isCoarsePointer ? '2 CW + 2 CCW' : 'Keys 1-4'}</span>
        </div>
      </div>

      <div class="flight-controls interactive">
        <div class="ctrl-cluster">
          <button class="ctrl-pad" data-hold="throttleUp">
            <span>LIFT</span>
            <span class="key-hint">${this.isCoarsePointer ? '▲' : 'W / ↑'}</span>
          </button>
          <button class="ctrl-pad" data-hold="throttleDown">
            <span>DROP</span>
            <span class="key-hint">${this.isCoarsePointer ? '▼' : 'S / ↓'}</span>
          </button>
          <button class="ctrl-pad" data-hold="hoverAssist">
            <span>HOLD</span>
            <span class="key-hint">${this.isCoarsePointer ? 'HVR' : 'SPC'}</span>
          </button>
        </div>
        <div class="ctrl-cluster">
          <button class="ctrl-pad" data-hold="pitchLeft">
            <span>◀ LEFT</span>
            <span class="key-hint">${this.isCoarsePointer ? 'TILT' : 'A / ←'}</span>
          </button>
          <button class="ctrl-pad" data-hold="pitchRight">
            <span>RIGHT ▶</span>
            <span class="key-hint">${this.isCoarsePointer ? 'TILT' : 'D / →'}</span>
          </button>
          <button class="ctrl-pad ctrl-pad-rewind" data-hold="rewind">
            <span>REWIND</span>
            <span class="key-hint">${this.isCoarsePointer ? '↺' : 'R'}</span>
          </button>
        </div>
      </div>
    `;
    this.root.appendChild(this.hudBottomEl);

    // 5. Modal Host
    this.modalHostEl = document.createElement('div');
    this.root.appendChild(this.modalHostEl);

    // Cache refs
    this.missionTitleEl = this.hudTopEl.querySelector('#hud-mission-title')!;
    this.missionObjEl = this.hudTopEl.querySelector('#hud-mission-obj')!;
    this.battValEl = this.hudTopEl.querySelector('#g-batt')!;
    this.battFillEl = this.hudTopEl.querySelector('#g-batt-fill')!;
    this.altValEl = this.hudTopEl.querySelector('#g-alt')!;
    this.tiltValEl = this.hudTopEl.querySelector('#g-tilt')!;
    this.windValEl = this.hudTopEl.querySelector('#g-wind')!;
    this.muteBtnEl = this.hudTopEl.querySelector('#btn-hud-mute')!;

    this.wiringDeckEl = this.hudBottomEl.querySelector('#wiring-deck')!;
    this.torquePillEl = this.hudBottomEl.querySelector('#torque-pill')!;

    this.motorBtns = Array.from(this.hudBottomEl.querySelectorAll('.motor-btn'));
    this.motorDirEls = Array.from(this.hudBottomEl.querySelectorAll('[data-dir]'));
    this.motorRpmEls = Array.from(this.hudBottomEl.querySelectorAll('[data-rpm]'));

    // Bind Buttons
    const startBtn = this.titleEl.querySelector('#btn-start-play') as HTMLButtonElement;
    const academyBtn = this.titleEl.querySelector('#btn-open-academy') as HTMLButtonElement;

    startBtn.addEventListener('click', () => {
      if (!this.sceneReady) return;
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.hideTitle();
      this.scene.loadMission(1, true);
    });

    academyBtn.addEventListener('click', () => {
      if (!this.sceneReady) return;
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.hideTitle();
      this.openAcademyModal();
    });

    this.hudTopEl.querySelector('#btn-hud-academy')!.addEventListener('click', () => {
      this.audio.playClick();
      this.openAcademyModal();
    });

    this.hudTopEl.querySelector('#btn-hud-help')!.addEventListener('click', () => {
      this.audio.playClick();
      this.showLessonModal(this.scene.currentMission.introLessonId);
    });

    this.hudTopEl.querySelector('#btn-hud-restart')!.addEventListener('click', () => {
      this.audio.playClick();
      this.closeModal();
      this.scene.restartMission();
    });

    this.muteBtnEl.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.muteBtnEl.textContent = muted ? 'MUTED' : 'SFX ON';
    });

    // Motor Wiring Buttons
    this.motorBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.motor);
        this.scene.toggleMotor(idx);
      });
    });

    // Tactile Hold Controls (Pointer Events work seamlessly on Touch & Mouse)
    const holdPads = Array.from(
      this.hudBottomEl.querySelectorAll<HTMLButtonElement>('[data-hold]')
    );
    holdPads.forEach((pad) => {
      const key = pad.dataset.hold as keyof typeof this.scene.touchInput;
      const setHeld = (val: boolean) => {
        if (key in this.scene.touchInput) {
          (this.scene.touchInput[key] as boolean) = val;
        }
        pad.classList.toggle('active', val);
      };

      pad.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        pad.setPointerCapture?.(e.pointerId);
        setHeld(true);
      });
      pad.addEventListener('pointerup', () => setHeld(false));
      pad.addEventListener('pointercancel', () => setHeld(false));
      pad.addEventListener('lostpointercapture', () => setHeld(false));
    });

    this.updateTitleStars();
  }

  private bindSceneEvents(): void {
    this.scene.bus.on('scene_ready', () => {
      this.sceneReady = true;
      const startBtn = this.titleEl.querySelector('#btn-start-play') as HTMLButtonElement | null;
      const academyBtn = this.titleEl.querySelector('#btn-open-academy') as HTMLButtonElement | null;
      if (startBtn) startBtn.disabled = false;
      if (academyBtn) academyBtn.disabled = false;
      this.updateTitleStars();
    });

    this.scene.bus.on('mission_loaded', (mission: MissionDef, state: DroneState) => {
      this.hudTopEl.classList.remove('hidden');
      this.hudBottomEl.classList.remove('hidden');
      this.missionTitleEl.textContent = `${mission.code} // ${mission.title}`;
      this.updateTelemetry(state, mission);
    });

    this.scene.bus.on('telemetry', (state: DroneState, mission: MissionDef) => {
      this.updateTelemetry(state, mission);
    });

    this.scene.bus.on('show_briefing', (lessonId: string) => {
      this.showBriefingBanner(lessonId);
    });

    this.scene.bus.on('show_lesson', (lessonId: string) => {
      this.showLessonModal(lessonId);
    });

    this.scene.bus.on('crashed', (reason: string) => {
      this.activeBriefingId = null;
      this.stepBannerEl.className = 'step-banner warn interactive';
      this.stepBannerEl.innerHTML = `
        <strong>${reason}</strong> — Hold <strong>REWIND (R)</strong> to reverse 3s or tap <strong>RETRY</strong>.
      `;
    });

    this.scene.bus.on('recovered_rewind', () => {
      this.stepBannerEl.className = 'step-banner hidden';
    });

    this.scene.bus.on('mission_complete', (result: MissionResult) => {
      this.showCompleteModal(result);
    });
  }

  private activeBriefingId: string | null = null;

  private showBriefingBanner(lessonId: string): void {
    const lesson = LESSONS[lessonId];
    if (!lesson) return;
    this.activeBriefingId = lessonId;
    this.store.markLessonSeen(lessonId);
    this.stepBannerEl.className = 'step-banner briefing interactive';
    this.stepBannerEl.innerHTML = `
      <div class="briefing-row">
        <div class="briefing-text">
          <span class="briefing-tag">${lesson.title}:</span> ${lesson.whyItWorks}
        </div>
        <div class="briefing-btns">
          <button id="btn-brief-more" class="btn btn-sm">WHY?</button>
          <button id="btn-brief-ok" class="btn btn-primary btn-sm">GOT IT</button>
        </div>
      </div>
    `;
    this.stepBannerEl.querySelector('#btn-brief-more')?.addEventListener('click', () => {
      this.audio.playClick();
      this.activeBriefingId = null;
      this.showLessonModal(lessonId);
    });
    this.stepBannerEl.querySelector('#btn-brief-ok')?.addEventListener('click', () => {
      this.audio.playClick();
      this.activeBriefingId = null;
      this.stepBannerEl.className = 'step-banner hidden';
    });
  }

  private setHudVisible(visible: boolean): void {
    this.hudTopEl.classList.toggle('hidden', !visible);
    this.hudBottomEl.classList.toggle('hidden', !visible);
    if (!visible) {
      this.stepBannerEl.classList.add('hidden');
    }
  }

  private hideTitle(): void {
    this.titleEl.classList.add('hidden');
    this.hudTopEl.classList.remove('hidden');
    this.hudBottomEl.classList.remove('hidden');
  }

  private updateTitleStars(): void {
    const el = this.titleEl.querySelector('#title-star-summary');
    if (!el) return;
    const total = this.store.getTotalStars();
    const maxStars = MISSIONS.length * 3;
    el.textContent =
      total > 0
        ? `★ ${total} / ${maxStars} Academy Stars Earned`
        : `4 Interactive Missions • K-12 Engineering Simulation`;
  }

  private updateTelemetry(s: DroneState, m: MissionDef): void {
    // Objective text
    if (!s.torqueBalanced) {
      this.missionObjEl.textContent = 'Fix motor wiring (need 2 CW + 2 CCW)';
    } else if (m.cargo && !s.hasCargo) {
      this.missionObjEl.textContent = 'Hover over Cargo Pod to latch';
    } else {
      this.missionObjEl.textContent = `Land gently on ${m.deliveryPad.label}`;
    }

    // Gauges
    const batt = Math.round(s.battery);
    this.battValEl.textContent = `${batt}%`;
    this.battFillEl.style.width = `${batt}%`;
    this.battFillEl.style.backgroundColor =
      batt > 45 ? '#34d399' : batt > 20 ? '#fbbf24' : '#fb7185';

    this.altValEl.textContent = `${s.altitudeM.toFixed(1)}m`;
    const deg = Math.round((s.pitch * 180) / Math.PI);
    this.tiltValEl.textContent = `${deg >= 0 ? '+' : ''}${deg}°`;

    const windMs = Math.round(Math.hypot(s.windX, s.windY) / 10);
    this.windValEl.textContent = windMs > 0 ? `${windMs} m/s` : 'CALM';
    this.windValEl.style.color = windMs > 0 ? '#7dd3fc' : '#f1f5f9';

    // Motor Wiring Deck
    this.wiringDeckEl.classList.toggle('unbalanced', !s.torqueBalanced);
    if (s.torqueBalanced) {
      this.torquePillEl.className = 'torque-pill ok';
      this.torquePillEl.textContent = '0.0 N·m OK';
    } else {
      const tVal = Math.abs(s.netTorque).toFixed(1);
      this.torquePillEl.className = 'torque-pill bad';
      this.torquePillEl.textContent = `${tVal} N·m SPIN!`;
    }

    for (let i = 0; i < 4; i++) {
      const isCw = s.motorDirs[i] === 1;
      this.motorBtns[i].classList.toggle('cw', isCw);
      this.motorBtns[i].classList.toggle('ccw', !isCw);
      this.motorDirEls[i].textContent = isCw ? 'CW ↻' : 'CCW ↺';
      this.motorDirEls[i].className = `motor-dir ${isCw ? 'motor-dir-cw' : 'motor-dir-ccw'}`;
      this.motorRpmEls[i].style.width = `${Math.round(s.motorThrottles[i] * 100)}%`;
    }

    // Contextual Step Banner (skip if crashed or user is reading active briefing card)
    if (s.crashed || this.activeBriefingId) {
      return;
    }

    if (s.rewinding) {
      this.stepBannerEl.className = 'step-banner warn';
      this.stepBannerEl.textContent = `↺ REWINDING TELEMETRY (${s.rewindAvailableSec.toFixed(1)}s buffer left)`;
      return;
    }

    if (!s.torqueBalanced) {
      this.stepBannerEl.className = 'step-banner warn';
      this.stepBannerEl.innerHTML =
        '<strong>TORQUE UNBALANCED!</strong> Tap a motor in the bottom-left deck (or press 1–4) until you have <strong>2 CW + 2 CCW</strong>.';
      return;
    }

    if (m.isTutorial) {
      this.stepBannerEl.className = 'step-banner good';
      if (s.altitudeM < 0.8 && Math.abs(s.x - m.startX) < 120) {
        this.stepBannerEl.innerHTML = this.isCoarsePointer
          ? '<strong>TORQUE BALANCED!</strong> Hold <strong>LIFT</strong> to rise, then tap <strong>RIGHT ▶</strong> to glide to Pad B.'
          : '<strong>TORQUE BALANCED!</strong> Hold <strong>W / ↑</strong> to lift off, then <strong>D / →</strong> to pitch forward to Pad B.';
      } else {
        this.stepBannerEl.innerHTML =
          'Guide the drone smoothly over the beam and touch down gently on <strong>DELIVERY PAD B</strong>.';
      }
      return;
    }

    if (m.cargo && !s.hasCargo) {
      this.stepBannerEl.className = 'step-banner';
      this.stepBannerEl.textContent = 'Objective: Hover close to the amber Cargo Pod to latch it magnetically.';
      return;
    }

    this.stepBannerEl.className = 'step-banner hidden';
  }

  public showLessonModal(lessonId: string): void {
    const lesson = LESSONS[lessonId];
    if (!lesson) return;
    this.activeLessonId = lessonId;
    this.scene.paused = true;
    this.setHudVisible(false);
    this.store.markLessonSeen(lessonId);

    this.modalHostEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-kicker">${lesson.kicker}</div>
          <h2 class="modal-title">${lesson.title}</h2>
          <p class="modal-body">${lesson.summary}</p>
          <div class="concept-box">
            <strong>How to Fly It:</strong> ${lesson.whyItWorks}
          </div>
          <div class="concept-box realworld">
            ${lesson.realWorld}
          </div>
          <div class="modal-footer">
            <button id="btn-lesson-ok" class="btn btn-primary">${lesson.ctaLabel}</button>
          </div>
        </div>
      </div>
    `;

    this.modalHostEl.querySelector('#btn-lesson-ok')!.addEventListener('click', () => {
      this.audio.playClick();
      this.activeLessonId = null;
      this.closeModal();
      this.scene.paused = false;
    });
  }

  public openAcademyModal(): void {
    this.scene.paused = true;
    this.setHudVisible(false);
    const totalStars = this.store.getTotalStars();
    const equipped = new Set<GearId>(this.store.data.equippedGear);

    const missionsHtml = MISSIONS.map((m) => {
      const stars = this.store.getMissionStars(m.id);
      const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      return `
        <div class="academy-card">
          <div>
            <div class="academy-card-title">${m.code}: ${m.title}</div>
            <div class="academy-card-desc">${m.subtitle}</div>
            <div class="star-row">${starStr}</div>
          </div>
          <button class="btn btn-primary btn-sm" data-launch-mission="${m.id}">FLY</button>
        </div>
      `;
    }).join('');

    const gearHtml = GEAR_LIST.map((g) => {
      const unlocked = totalStars >= g.starsRequired;
      const isEq = equipped.has(g.id);
      return `
        <div class="academy-card ${unlocked ? (isEq ? 'equipped' : '') : 'locked'}">
          <div>
            <div class="academy-card-title">${g.name} ${unlocked ? '' : `(Need ★${g.starsRequired})`}</div>
            <div class="academy-card-desc"><strong>${g.tagline}</strong> — ${g.description}</div>
          </div>
          ${
            unlocked
              ? `<button class="btn btn-sm ${isEq ? 'btn-emerald' : ''}" data-toggle-gear="${g.id}">${isEq ? 'EQUIPPED' : 'EQUIP'}</button>`
              : `<span class="torque-pill bad">LOCKED</span>`
          }
        </div>
      `;
    }).join('');

    this.modalHostEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-kicker">FLIGHT ACADEMY // ★ ${totalStars} / ${MISSIONS.length * 3} STARS</div>
          <h2 class="modal-title">Missions &amp; Tuning Gear</h2>
          <div class="card-grid">${missionsHtml}</div>
          <div class="modal-kicker" style="margin-top:14px;">ENGINEERING UPGRADES</div>
          <div class="card-grid">${gearHtml}</div>
          <div class="modal-footer">
            <button id="btn-academy-close" class="btn">RESUME FLIGHT</button>
          </div>
        </div>
      </div>
    `;

    this.modalHostEl.querySelectorAll<HTMLButtonElement>('[data-launch-mission]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        const id = Number(btn.dataset.launchMission);
        this.closeModal();
        this.scene.loadMission(id, true);
      });
    });

    this.modalHostEl.querySelectorAll<HTMLButtonElement>('[data-toggle-gear]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playWireToggle();
        const id = btn.dataset.toggleGear as GearId;
        this.store.toggleGear(id);
        this.scene.sim.setEquippedGear(this.store.data.equippedGear);
        this.openAcademyModal();
      });
    });

    this.modalHostEl.querySelector('#btn-academy-close')!.addEventListener('click', () => {
      this.audio.playClick();
      this.closeModal();
      if (this.scene.screenMode === 'title') {
        this.scene.loadMission(1, true);
      } else {
        this.scene.paused = false;
      }
    });
  }

  private showCompleteModal(result: MissionResult): void {
    this.setHudVisible(false);
    const starStr = '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars);
    const nextMission = MISSIONS.find((m) => m.id === result.missionId + 1);
    const unlockHtml =
      result.newlyUnlockedGear.length > 0
        ? `<div class="concept-box realworld"><strong>NEW TUNING GEAR UNLOCKED:</strong> ${result.newlyUnlockedGear
            .map((g) => g.name)
            .join(', ')}! Equip it in the Flight Academy.</div>`
        : '';

    this.modalHostEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-kicker">DELIVERY VERIFIED // MISSION COMPLETE</div>
          <h2 class="modal-title">${this.scene.currentMission.title}</h2>
          <div class="star-row" style="font-size:32px; margin-bottom:8px;">${starStr}</div>
          <div class="summary-stats">
            <div class="stat-tile">
              <div class="stat-tile-val">${result.batteryLeft}%</div>
              <div class="stat-tile-lbl">BATTERY LEFT</div>
            </div>
            <div class="stat-tile">
              <div class="stat-tile-val">${result.elapsedSec}s</div>
              <div class="stat-tile-lbl">FLIGHT TIME</div>
            </div>
            <div class="stat-tile">
              <div class="stat-tile-val">${result.crashCount}</div>
              <div class="stat-tile-lbl">IMPACTS</div>
            </div>
          </div>
          ${unlockHtml}
          <div class="modal-footer">
            <button id="btn-comp-retry" class="btn">REPLAY</button>
            <button id="btn-comp-academy" class="btn">ACADEMY &amp; GEAR</button>
            ${
              nextMission
                ? `<button id="btn-comp-next" class="btn btn-emerald">NEXT: ${nextMission.code} ▶</button>`
                : ''
            }
          </div>
        </div>
      </div>
    `;

    this.modalHostEl.querySelector('#btn-comp-retry')!.addEventListener('click', () => {
      this.audio.playClick();
      this.closeModal();
      this.scene.restartMission();
    });

    this.modalHostEl.querySelector('#btn-comp-academy')!.addEventListener('click', () => {
      this.audio.playClick();
      this.openAcademyModal();
    });

    const nextBtn = this.modalHostEl.querySelector('#btn-comp-next');
    if (nextBtn && nextMission) {
      nextBtn.addEventListener('click', () => {
        this.audio.playClick();
        this.closeModal();
        this.scene.loadMission(nextMission.id, true);
      });
    }
  }

  public closeModal(): void {
    this.modalHostEl.innerHTML = '';
    this.activeLessonId = null;
    if (this.scene.screenMode !== 'title') {
      this.setHudVisible(true);
    }
  }

  public isModalOpen(): boolean {
    return this.modalHostEl.childElementCount > 0 || this.activeLessonId !== null;
  }
}
