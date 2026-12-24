import {
  deleteState,
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import { labAudio } from './audio';
import {
  REAL_WORLD_CONNECTIONS,
  TUTORIAL_STEPS,
  VOCAB_BY_ID,
  VOCAB_TERMS,
} from './content';
import { BiomaterialsStation } from './stations/biomaterialsStation';
import { ProstheticStation } from './stations/prostheticStation';
import { StentStation } from './stations/stentStation';
import {
  MentorDialogData,
  MilestoneProgress,
  SaveData,
  ScreenMode,
  StationController,
  StationId,
} from './types';

const SAVE_KEY = 'lifeline_device_lab_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  tutorialDone: false,
  score: 0,
  milestones: {
    biomaterialsMatch: false,
    tibiaThickness: false,
    cellAdhesionAndShock: false,
    prostheticEggGrip: false,
    vascularStent: false,
  },
  unlockedTerms: [],
  activeStation: 'biomaterials',
};

function hydrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const r = raw as Partial<SaveData>;
  const m = r.milestones && typeof r.milestones === 'object' ? r.milestones : {};
  const validStations: StationId[] = ['biomaterials', 'prosthetic', 'stent'];
  const activeStation = validStations.includes(r.activeStation as StationId)
    ? (r.activeStation as StationId)
    : 'biomaterials';

  return {
    schemaVersion: 1,
    tutorialDone: Boolean(r.tutorialDone),
    score: Number.isFinite(r.score) ? Math.max(0, Math.min(1000, Number(r.score))) : 0,
    milestones: {
      biomaterialsMatch: Boolean((m as Partial<MilestoneProgress>).biomaterialsMatch),
      tibiaThickness: Boolean((m as Partial<MilestoneProgress>).tibiaThickness),
      cellAdhesionAndShock: Boolean((m as Partial<MilestoneProgress>).cellAdhesionAndShock),
      prostheticEggGrip: Boolean((m as Partial<MilestoneProgress>).prostheticEggGrip),
      vascularStent: Boolean((m as Partial<MilestoneProgress>).vascularStent),
    },
    unlockedTerms: Array.isArray(r.unlockedTerms)
      ? r.unlockedTerms.filter((id): id is string => typeof id === 'string' && id in VOCAB_BY_ID)
      : [],
    activeStation,
  };
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

class LifelineDeviceLabApp {
  private save: SaveData = structuredClone(DEFAULT_SAVE);
  private screen: ScreenMode = 'title';
  private paused = false;
  private simTime = 0;
  private lastRaf = 0;

  private bgCanvas!: HTMLCanvasElement;
  private bgCtx!: CanvasRenderingContext2D;
  private simCanvas!: HTMLCanvasElement;
  private simCtx!: CanvasRenderingContext2D;

  private sprites = {
    bg: null as HTMLImageElement | null,
    tibia: null as HTMLImageElement | null,
    prosthetic: null as HTMLImageElement | null,
    stent: null as HTMLImageElement | null,
  };

  private stations!: Record<StationId, StationController>;
  private biomaterialsStation!: BiomaterialsStation;
  private prostheticStation!: ProstheticStation;
  private stentStation!: StentStation;

  private dialogQueue: MentorDialogData[] = [];
  private activeDialog: MentorDialogData | null = null;
  private pointerDownOnCanvas = false;
  private controlsDirty = true;

  async boot(): Promise<void> {
    this.bgCanvas = document.getElementById('bg-canvas') as HTMLCanvasElement;
    this.bgCtx = this.bgCanvas.getContext('2d')!;
    this.simCanvas = document.getElementById('sim-canvas') as HTMLCanvasElement;
    this.simCtx = this.simCanvas.getContext('2d')!;

    this.createStations();
    this.bindGlobalUi();
    this.bindCanvasInput();
    this.exposeWindowHandle();

    // Load saved progress & assets in parallel without blocking initial render
    const [savedRaw, bg, tibia, prosthetic, stent] = await Promise.all([
      loadState<SaveData | null>(SAVE_KEY, null).catch(() => null),
      loadImage('assets/backgrounds/lab_studio_bg.png'),
      loadImage('assets/sprites/device_tibia_implant.png'),
      loadImage('assets/sprites/device_prosthetic_hand.png'),
      loadImage('assets/sprites/device_vascular_stent.png'),
    ]);

    this.sprites = { bg, tibia, prosthetic, stent };
    this.save = hydrateSave(savedRaw);
    this.syncMilestonesIntoStations();
    this.updateTitleResumeLabel();
    this.updateTopHud();

    void labAudio.init();

    registerAutoSave(() => ({ [SAVE_KEY]: this.save }), {
      intervalMs: 12000,
      key: SAVE_KEY,
    });

    this.resizeCanvases();
    window.addEventListener('resize', () => this.resizeCanvases());
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => this.resizeCanvases());
      const wrap = document.getElementById('sim-stage-wrap');
      if (wrap) ro.observe(wrap);
    }

    this.lastRaf = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  private createStations(): void {
    this.biomaterialsStation = new BiomaterialsStation({
      onUnlockTerm: (termId) => this.unlockTerm(termId),
      onCompleteMilestone: (key, pts) => this.completeMilestone(key, pts),
      onControlsChanged: () => {
        this.controlsDirty = true;
      },
    });
    this.prostheticStation = new ProstheticStation({
      onUnlockTerm: (termId) => this.unlockTerm(termId),
      onCompleteMilestone: (key, pts) => this.completeMilestone(key, pts),
      onControlsChanged: () => {
        this.controlsDirty = true;
      },
    });
    this.stentStation = new StentStation({
      onUnlockTerm: (termId) => this.unlockTerm(termId),
      onCompleteMilestone: (key, pts) => this.completeMilestone(key, pts),
      onControlsChanged: () => {
        this.controlsDirty = true;
      },
    });

    this.stations = {
      biomaterials: this.biomaterialsStation,
      prosthetic: this.prostheticStation,
      stent: this.stentStation,
    };
  }

  private syncMilestonesIntoStations(): void {
    if (this.save.milestones.tibiaThickness) {
      this.biomaterialsStation.thicknessCertified = true;
    }
    if (this.save.milestones.cellAdhesionAndShock) {
      this.biomaterialsStation.adhesionPassed = true;
      this.biomaterialsStation.shockPassed = true;
    }
    if (this.save.milestones.prostheticEggGrip) {
      this.prostheticStation.certified = true;
    }
    if (this.save.milestones.vascularStent) {
      this.stentStation.certified = true;
    }
  }

  private updateTitleResumeLabel(): void {
    const startBtn = document.getElementById('btn-start-lab');
    if (!startBtn) return;
    const count = this.getCompletedMilestoneCount();
    startBtn.textContent =
      count > 0 ? `Continue Lab (${count}/5 Certified)` : 'Start Lab Session';
  }

  private bindGlobalUi(): void {
    document.getElementById('btn-start-lab')?.addEventListener('click', () => {
      labAudio.unlockAndStartBgm();
      labAudio.playClick();
      this.startLab();
    });

    document.querySelectorAll<HTMLButtonElement>('[data-station-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        labAudio.unlockAndStartBgm();
        labAudio.playClick();
        const target = btn.dataset.stationTab as StationId | 'report';
        if (target === 'report') {
          this.openReport();
        } else {
          this.selectStation(target);
        }
      });
    });

    document.getElementById('btn-notebook')?.addEventListener('click', () => {
      labAudio.playClick();
      this.openNotebook();
    });

    document.getElementById('btn-close-notebook')?.addEventListener('click', () => {
      labAudio.playClick();
      this.closeNotebook();
    });

    document.getElementById('btn-mute')?.addEventListener('click', () => {
      const muted = labAudio.toggleMute();
      this.updateMuteButton(muted);
    });

    document.getElementById('mentor-confirm')?.addEventListener('click', () => {
      labAudio.playClick();
      const current = this.activeDialog;
      this.activeDialog = null;
      document.getElementById('mentor-modal')?.classList.add('hidden');
      this.syncModalBodyState();
      current?.onConfirm?.();
      this.showNextDialog();
    });

    document.getElementById('mentor-skip')?.addEventListener('click', () => {
      labAudio.playClick();
      this.dialogQueue = [];
      this.activeDialog = null;
      this.save.tutorialDone = true;
      void saveState(SAVE_KEY, this.save);
      document.getElementById('mentor-modal')?.classList.add('hidden');
      this.syncModalBodyState();
    });

    document.getElementById('btn-reset-progress')?.addEventListener('click', () => {
      labAudio.playClick();
      void this.resetAllProgress();
    });

    document.getElementById('btn-back-to-lab')?.addEventListener('click', () => {
      labAudio.playClick();
      this.selectStation(this.save.activeStation);
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing') return;
      if (e.key === '1') this.selectStation('biomaterials');
      else if (e.key === '2') this.selectStation('prosthetic');
      else if (e.key === '3') this.selectStation('stent');
      else if (e.key === ' ' && this.save.activeStation === 'prosthetic') {
        e.preventDefault();
        this.prostheticStation.setManualFlex(true);
      } else if (e.key === 'Escape') {
        this.closeNotebook();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.key === ' ' && this.save.activeStation === 'prosthetic') {
        this.prostheticStation.setManualFlex(false);
      }
    });
  }

  private bindCanvasInput(): void {
    const getPos = (e: PointerEvent) => {
      const rect = this.simCanvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        w: rect.width,
        h: rect.height,
      };
    };

    this.simCanvas.addEventListener('pointerdown', (e) => {
      labAudio.unlockAndStartBgm();
      this.pointerDownOnCanvas = true;
      const p = getPos(e);
      const st = this.stations[this.save.activeStation];
      st.handleCanvasPointerDown?.(p.x, p.y, p.w, p.h);
    });

    this.simCanvas.addEventListener('pointermove', (e) => {
      if (!this.pointerDownOnCanvas) return;
      const p = getPos(e);
      const st = this.stations[this.save.activeStation];
      st.handleCanvasPointerMove?.(p.x, p.y, p.w, p.h, this.pointerDownOnCanvas);
    });

    window.addEventListener('pointerup', () => {
      if (!this.pointerDownOnCanvas) return;
      this.pointerDownOnCanvas = false;
      const st = this.stations[this.save.activeStation];
      st.handleCanvasPointerUp?.();
    });
  }

  private startLab(): void {
    this.screen = 'playing';
    document.getElementById('title-overlay')?.classList.add('hidden');
    document.getElementById('app-shell')?.classList.remove('hidden');
    document.getElementById('report-view')?.classList.add('hidden');
    document.getElementById('workspace-grid')?.classList.remove('hidden');

    this.resizeCanvases();
    this.selectStation(this.save.activeStation, false);
    this.updateMuteButton(labAudio.isMuted());

    if (!this.save.tutorialDone) {
      this.enqueueTutorial();
    }
  }

  private enqueueTutorial(): void {
    TUTORIAL_STEPS.forEach((step, idx) => {
      this.enqueueDialog({
        badge: step.badge,
        title: step.title,
        body: step.body,
        calloutTitle: step.calloutTitle,
        calloutBody: step.calloutBody,
        buttonLabel: step.buttonLabel,
        stepIndicator: `Step ${idx + 1} of ${TUTORIAL_STEPS.length}`,
        onConfirm:
          idx === TUTORIAL_STEPS.length - 1
            ? () => {
                this.save.tutorialDone = true;
                void saveState(SAVE_KEY, this.save);
                this.unlockTerm('biocompatibility');
              }
            : undefined,
      });
    });
  }

  selectStation(station: StationId, triggerEnter = true): void {
    this.save.activeStation = station;
    this.screen = 'playing';
    document.getElementById('report-view')?.classList.add('hidden');
    document.getElementById('workspace-grid')?.classList.remove('hidden');

    if (triggerEnter || this.save.tutorialDone) {
      this.stations[station].enter();
    }
    this.controlsDirty = true;
    this.updateTopHud();
    this.resizeCanvases();
    void saveState(SAVE_KEY, this.save);
  }

  openReport(): void {
    this.screen = 'report';
    document.getElementById('workspace-grid')?.classList.add('hidden');
    const reportEl = document.getElementById('report-view');
    if (reportEl) {
      reportEl.classList.remove('hidden');
      this.renderReportContent();
    }
    this.updateTopHud();
  }

  private renderReportContent(): void {
    const done = this.getCompletedMilestoneCount();
    const rank =
      done === 5
        ? 'Chief Biomedical Device Engineer'
        : done >= 3
          ? 'Clinical Systems Designer'
          : 'Junior Biomedical Engineer';

    const rankEl = document.getElementById('report-rank');
    const scoreEl = document.getElementById('report-score');
    const listEl = document.getElementById('report-milestones');
    const rwEl = document.getElementById('report-realworld');

    if (rankEl) rankEl.textContent = rank;
    if (scoreEl) scoreEl.textContent = `${this.save.score} / 1000 PTS  •  ${done}/5 CERTIFIED`;

    const items: Array<{ key: keyof MilestoneProgress; title: string; station: string }> = [
      { key: 'biomaterialsMatch', title: 'Biomaterials Compatibility Match (3 Body Sites)', station: 'Station 1A' },
      { key: 'tibiaThickness', title: 'Titanium Tibia Plate Load & Fatigue Balance', station: 'Station 1B' },
      { key: 'cellAdhesionAndShock', title: 'Porous Cell Adhesion & Shock Cushion Assays', station: 'Station 1C' },
      { key: 'prostheticEggGrip', title: 'Myoelectric Prosthetic Egg-Grip Calibration', station: 'Station 2' },
      { key: 'vascularStent', title: 'Minimally Invasive Vascular Stent Deployment', station: 'Station 3' },
    ];

    if (listEl) {
      listEl.innerHTML = items
        .map((it) => {
          const ok = this.save.milestones[it.key];
          return `
            <div class="report-item ${ok ? 'done' : ''}">
              <span class="report-check">${ok ? '✓' : '○'}</span>
              <div>
                <strong>${it.title}</strong>
                <div class="report-sub">${it.station} • ${ok ? 'Certified Safe' : 'Pending Lab Test'}</div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    if (rwEl) {
      rwEl.innerHTML = REAL_WORLD_CONNECTIONS.map(
        (c) => `
          <div class="rw-card">
            <div class="rw-tag">${c.station}</div>
            <h4>${c.title}</h4>
            <p>${c.text}</p>
          </div>
        `
      ).join('');
    }
  }

  private unlockTerm(termId: string): void {
    const term = VOCAB_BY_ID[termId];
    if (!term) return;
    if (this.save.unlockedTerms.includes(termId)) return;

    this.save.unlockedTerms.push(termId);
    this.updateTopHud();
    void saveState(SAVE_KEY, this.save);

    // Pop up plain-English explanation dialogue
    this.enqueueDialog({
      badge: `Lab Notebook • New Concept`,
      title: `${term.term}`,
      body: `${term.simpleDefinition}`,
      calloutTitle: `Pronounced: ${term.pronunciation} — Real-World Connection`,
      calloutBody: `${term.realWorldExample} (${term.keyTakeaway})`,
      buttonLabel: 'Save to Lab Notebook',
    });
  }

  private completeMilestone(key: keyof MilestoneProgress, points: number): void {
    if (this.save.milestones[key]) return;
    this.save.milestones[key] = true;
    this.save.score = Math.min(1000, this.save.score + points);
    this.updateTopHud();
    void saveState(SAVE_KEY, this.save);

    const completed = this.getCompletedMilestoneCount();
    if (completed === 5) {
      this.enqueueDialog({
        badge: 'Lab Certification Complete!',
        title: 'All 5 Biomedical Challenges Certified!',
        body: 'Outstanding engineering! You balanced bone implant loads, tuned a gentle myoelectric prosthetic hand, and restored blood flow with a vascular stent.',
        calloutTitle: 'Final Score: ' + this.save.score + ' / 1000',
        calloutBody:
          'Open the Summary Report tab to review your certification and real-world biomedical engineering connections.',
        buttonLabel: 'View Summary Report',
        onConfirm: () => this.openReport(),
      });
    }
  }

  private enqueueDialog(data: MentorDialogData): void {
    this.dialogQueue.push(data);
    if (!this.activeDialog) {
      this.showNextDialog();
    }
  }

  private showNextDialog(): void {
    if (this.activeDialog || this.dialogQueue.length === 0) return;
    const next = this.dialogQueue.shift()!;
    this.activeDialog = next;

    const modal = document.getElementById('mentor-modal');
    if (!modal) return;
    const set = (id: string, text: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    set('mentor-badge', next.badge);
    set('mentor-title', next.title);
    set('mentor-body', next.body);
    set('mentor-callout-title', next.calloutTitle || '');
    set('mentor-callout-body', next.calloutBody || '');
    set('mentor-confirm', next.buttonLabel || 'Got It');

    const calloutBox = document.getElementById('mentor-callout');
    calloutBox?.classList.toggle('hidden', !next.calloutBody);

    const skipBtn = document.getElementById('mentor-skip');
    skipBtn?.classList.toggle('hidden', !next.stepIndicator);

    modal.classList.remove('hidden');
    this.syncModalBodyState();
  }

  private syncModalBodyState(): void {
    const mentorOpen = !document.getElementById('mentor-modal')?.classList.contains('hidden');
    const nbOpen = !document.getElementById('notebook-modal')?.classList.contains('hidden');
    document.body.classList.toggle('modal-open', mentorOpen || nbOpen);
    if (!mentorOpen && !nbOpen) {
      this.resizeCanvases();
    }
  }

  private openNotebook(): void {
    const drawer = document.getElementById('notebook-modal');
    const list = document.getElementById('notebook-terms');
    if (!drawer || !list) return;

    list.innerHTML = VOCAB_TERMS.map((t) => {
      const unlocked = this.save.unlockedTerms.includes(t.id);
      return `
        <div class="vocab-card ${unlocked ? 'unlocked' : 'locked'}">
          <div class="vocab-head">
            <strong>${unlocked ? t.term : 'Locked Concept'}</strong>
            <span class="vocab-tag">${unlocked ? t.pronunciation : `Explore ${t.station}`}</span>
          </div>
          ${
            unlocked
              ? `<p class="vocab-def">${t.simpleDefinition}</p>
                 <div class="vocab-rw"><strong>Real-World:</strong> ${t.realWorldExample}</div>`
              : `<p class="vocab-def muted">Visit this station and run lab tests to unlock this term in your Lab Notebook.</p>`
          }
        </div>
      `;
    }).join('');

    drawer.classList.remove('hidden');
    this.syncModalBodyState();
  }

  private closeNotebook(): void {
    document.getElementById('notebook-modal')?.classList.add('hidden');
    this.syncModalBodyState();
  }

  private async resetAllProgress(): Promise<void> {
    await deleteState(SAVE_KEY).catch(() => {});
    this.save = structuredClone(DEFAULT_SAVE);
    this.save.tutorialDone = true;
    this.createStations();
    this.selectStation('biomaterials');
    this.updateTopHud();
  }

  private getCompletedMilestoneCount(): number {
    return Object.values(this.save.milestones).filter(Boolean).length;
  }

  private updateTopHud(): void {
    document.querySelectorAll<HTMLButtonElement>('[data-station-tab]').forEach((btn) => {
      const t = btn.dataset.stationTab;
      const isActive =
        (this.screen === 'report' && t === 'report') ||
        (this.screen === 'playing' && t === this.save.activeStation);
      btn.classList.toggle('active', isActive);
    });

    const scoreEl = document.getElementById('hud-score');
    if (scoreEl) scoreEl.textContent = `${this.save.score} PTS`;

    const nbEl = document.getElementById('hud-notebook-count');
    if (nbEl) nbEl.textContent = `${this.save.unlockedTerms.length}/${VOCAB_TERMS.length}`;
  }

  private updateMuteButton(muted: boolean): void {
    const btn = document.getElementById('btn-mute');
    if (btn) {
      btn.textContent = muted ? 'Audio: Off' : 'Audio: On';
      btn.setAttribute('aria-pressed', String(muted));
    }
  }

  private resizeCanvases(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Full-viewport studio background canvas
    const bw = window.innerWidth;
    const bh = window.innerHeight;
    if (this.bgCanvas.width !== Math.round(bw * dpr) || this.bgCanvas.height !== Math.round(bh * dpr)) {
      this.bgCanvas.width = Math.round(bw * dpr);
      this.bgCanvas.height = Math.round(bh * dpr);
      this.bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Active station simulation canvas
    const wrap = document.getElementById('sim-stage-wrap');
    if (wrap && wrap.clientWidth > 0 && wrap.clientHeight > 0) {
      const sw = wrap.clientWidth;
      const sh = wrap.clientHeight;
      if (this.simCanvas.width !== Math.round(sw * dpr) || this.simCanvas.height !== Math.round(sh * dpr)) {
        this.simCanvas.width = Math.round(sw * dpr);
        this.simCanvas.height = Math.round(sh * dpr);
        this.simCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
  }

  private stepSimulation(dt: number): void {
    this.simTime += dt;
    if (this.screen === 'playing') {
      this.stations[this.save.activeStation].update(dt, this.simTime);
    }
  }

  private renderBackground(): void {
    const ctx = this.bgCtx;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    if (this.sprites.bg) {
      // Cover-fit studio blueprint background
      const img = this.sprites.bg;
      const scale = Math.max(w / img.width, h / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.globalAlpha = 0.72;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = '#0b1320';
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle animated live biomedical telemetry heartbeat wave on title screen
    if (this.screen === 'title') {
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const baseY = h * 0.78;
      for (let x = 0; x <= w; x += 6) {
        const phase = ((x * 0.015 - this.simTime * 1.4) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        let spike = 0;
        if (phase > 2.6 && phase < 3.4) {
          spike = Math.sin((phase - 2.6) * 7.8) * 34;
        }
        const y = baseY - spike;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderActiveStation(dt: number): void {
    if (this.screen !== 'playing') return;
    const wrap = document.getElementById('sim-stage-wrap');
    if (!wrap || wrap.clientWidth === 0 || wrap.clientHeight === 0) return;

    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    const ctx = this.simCtx;
    ctx.clearRect(0, 0, w, h);

    // Subtle clinical grid inside sim viewport
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const active = this.stations[this.save.activeStation];
    active.render({
      ctx,
      width: w,
      height: h,
      time: this.simTime,
      dt,
      sprites: this.sprites,
    });

    if (this.controlsDirty) {
      this.controlsDirty = false;
      const deck = document.getElementById('control-deck');
      if (deck) {
        active.renderControls(deck);
      }
    }
  }

  private loop(now: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastRaf) / 1000));
    this.lastRaf = now;

    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.renderBackground();
    this.renderActiveStation(dt);
    this.syncWindowHandleState();

    requestAnimationFrame((t) => this.loop(t));
  }

  private syncWindowHandleState(): void {
    if (!window.game) return;
    window.game.state.screen = this.screen;
    window.game.state.station = this.save.activeStation;
    window.game.state.score = this.save.score;
    window.game.state.milestonesCompleted = this.getCompletedMilestoneCount();
    window.game.state.tutorialDone = this.save.tutorialDone;
  }

  private exposeWindowHandle(): void {
    window.game = {
      state: {
        screen: this.screen,
        station: this.save.activeStation,
        score: this.save.score,
        lives: 3,
        milestonesCompleted: 0,
        totalMilestones: 5,
        tutorialDone: false,
        player: { x: 0, y: 0 },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds / (1 / 60)));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(1 / 60);
        }
        this.renderBackground();
        this.renderActiveStation(1 / 60);
        this.syncWindowHandleState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      selectStation: (station: StationId) => {
        if (this.screen === 'title') this.startLab();
        this.selectStation(station);
      },
      openReport: () => {
        if (this.screen === 'title') this.startLab();
        this.openReport();
      },
    };
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const app = new LifelineDeviceLabApp();
  void app.boot();
});
