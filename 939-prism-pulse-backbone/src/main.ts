import { OpticsAudio } from './audio';
import { CONCEPTS, CONCEPT_ORDER, MISSIONS, RAINBOW_SPECTRUM } from './concepts';
import { evaluateOpticsPhysics } from './physics';
import { loadRenderAssets, OpticsRenderer } from './renderer';
import {
  CityFirework,
  CityNode,
  ConceptId,
  DataPulse,
  FiberControlPoint,
  FloatingCallout,
  GameHandle,
  GameStateSnapshot,
  LeakParticle,
  PhysicsSnapshot,
  PrismState,
  RepeaterState,
} from './types';

class PrismPulseGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer: OpticsRenderer;
  private audio: OpticsAudio;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;
  private paused = false;
  private rafId = 0;
  private lastTs = 0;

  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private missionIndex = 0;
  private nCore = 1.54;
  private nCladding = 1.44;
  private channels = 8;

  private controlPoints: FiberControlPoint[] = [];
  private prism: PrismState = {
    nx: 0.25,
    ny: 0.48,
    targetNx: 0.25,
    targetNy: 0.48,
    aligned: true,
    couplingEfficiency: 1,
  };
  private repeater: RepeaterState = {
    nx: 0.52,
    ny: 0.48,
    active: true,
    boostAmount: 1,
    pulseGlow: 0,
  };
  private cities: CityNode[] = [];

  private physics!: PhysicsSnapshot;
  private pulses: DataPulse[] = [];
  private nextPulseId = 1;
  private leakParticles: LeakParticle[] = [];
  private fireworks: CityFirework[] = [];
  private callouts: FloatingCallout[] = [];

  private draggingId: string | null = null;
  private hoveredId: string | null = null;

  private score = 0;
  private burstsDelivered = 0;
  private missionCompleted = false;
  private tutorialActive = true;
  private tutorialStep = 0; // 0: TIR, 1: Bend, 2: Prism, 3: Burst, 4: Done
  private seenConcepts = new Set<ConceptId>();
  private leakSoundCooldown = 0;
  private demoPulseTimer = 0;

  // Cached DOM references
  private titleOverlay!: HTMLElement;
  private topHud!: HTMLElement;
  private bottomDock!: HTMLElement;
  private tutorialBanner!: HTMLElement;
  private tutStepTag!: HTMLElement;
  private tutText!: HTMLElement;
  private missionSelect!: HTMLSelectElement;
  private hudThroughput!: HTMLElement;
  private hudSignal!: HTMLElement;
  private hudCities!: HTMLElement;
  private sliderNCore!: HTMLInputElement;
  private sliderNClad!: HTMLInputElement;
  private valNCore!: HTMLElement;
  private valNClad!: HTMLElement;
  private valCritical!: HTMLElement;
  private valTirStatus!: HTMLElement;
  private valChannels!: HTMLElement;
  private chButtons!: NodeListOf<HTMLButtonElement>;
  private btnMute!: HTMLButtonElement;
  private conceptModal!: HTMLElement;
  private guideTabs!: HTMLElement;
  private modalBadge!: HTMLElement;
  private modalTitle!: HTMLElement;
  private modalLead!: HTMLElement;
  private modalHow!: HTMLElement;
  private modalFormula!: HTMLElement;
  private modalRealworld!: HTMLElement;
  private missionToast!: HTMLElement;
  private toastTitle!: HTMLElement;
  private toastDesc!: HTMLElement;
  private btnNextMission!: HTMLButtonElement;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;

    this.renderer = new OpticsRenderer(loadRenderAssets());
    this.audio = new OpticsAudio();

    this.bindDom();
    this.initCities();
    this.loadMission(0, false);
    this.resize();
    this.bindEvents();
    this.registerWindowHandle();

    // Load audio asynchronously
    void this.audio.init();

    // Start live animated loop (also animates behind title screen)
    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  private bindDom(): void {
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.topHud = document.getElementById('top-hud')!;
    this.bottomDock = document.getElementById('bottom-dock')!;
    this.tutorialBanner = document.getElementById('tutorial-banner')!;
    this.tutStepTag = document.getElementById('tut-step-tag')!;
    this.tutText = document.getElementById('tut-text')!;
    this.missionSelect = document.getElementById('mission-select') as HTMLSelectElement;
    this.hudThroughput = document.getElementById('hud-throughput')!;
    this.hudSignal = document.getElementById('hud-signal')!;
    this.hudCities = document.getElementById('hud-cities')!;
    this.sliderNCore = document.getElementById('slider-ncore') as HTMLInputElement;
    this.sliderNClad = document.getElementById('slider-nclad') as HTMLInputElement;
    this.valNCore = document.getElementById('val-ncore')!;
    this.valNClad = document.getElementById('val-nclad')!;
    this.valCritical = document.getElementById('val-critical')!;
    this.valTirStatus = document.getElementById('val-tir-status')!;
    this.valChannels = document.getElementById('val-channels')!;
    this.chButtons = document.querySelectorAll('.ch-btn');
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.conceptModal = document.getElementById('concept-modal')!;
    this.guideTabs = document.getElementById('guide-tabs')!;
    this.modalBadge = document.getElementById('modal-badge')!;
    this.modalTitle = document.getElementById('modal-title')!;
    this.modalLead = document.getElementById('modal-lead')!;
    this.modalHow = document.getElementById('modal-how')!;
    this.modalFormula = document.getElementById('modal-formula')!;
    this.modalRealworld = document.getElementById('modal-realworld')!;
    this.missionToast = document.getElementById('mission-toast')!;
    this.toastTitle = document.getElementById('toast-title')!;
    this.toastDesc = document.getElementById('toast-desc')!;
    this.btnNextMission = document.getElementById('btn-next-mission') as HTMLButtonElement;
  }

  private initCities(): void {
    this.cities = [
      {
        id: 'london',
        name: 'London',
        region: 'UK',
        nx: 0.89,
        ny: 0.33,
        litAmount: 0,
        receivedTbps: 0,
        pulseFlash: 0,
        channelColor: '#38e8ff',
      },
      {
        id: 'lisbon',
        name: 'Lisbon',
        region: 'Portugal',
        nx: 0.90,
        ny: 0.51,
        litAmount: 0,
        receivedTbps: 0,
        pulseFlash: 0,
        channelColor: '#34f5a8',
      },
      {
        id: 'casablanca',
        name: 'Casablanca',
        region: 'Morocco',
        nx: 0.88,
        ny: 0.68,
        litAmount: 0,
        receivedTbps: 0,
        pulseFlash: 0,
        channelColor: '#ff9f1c',
      },
    ];
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.resize());

    // Title screen buttons
    document.getElementById('btn-start-mission')!.addEventListener('click', () => {
      this.startPlaying(0, true);
    });
    document.getElementById('btn-start-sandbox')!.addEventListener('click', () => {
      this.startPlaying(4, false);
    });

    // Mission switcher
    this.missionSelect.addEventListener('change', () => {
      this.audio.playClick();
      const idx = parseInt(this.missionSelect.value, 10);
      this.loadMission(idx, true);
    });

    // Refractive index sliders
    this.sliderNCore.addEventListener('input', () => {
      const prevTir = this.physics.tirActive;
      this.nCore = parseFloat(this.sliderNCore.value);
      this.recomputePhysics();
      if (!prevTir && this.physics.tirActive) {
        this.audio.playBounce();
        this.maybeShowConcept('critical_angle');
      } else if (prevTir && !this.physics.tirActive) {
        this.audio.playLeakWarn();
      }
      this.syncHud();
    });

    this.sliderNClad.addEventListener('input', () => {
      const prevTir = this.physics.tirActive;
      this.nCladding = parseFloat(this.sliderNClad.value);
      this.recomputePhysics();
      if (!prevTir && this.physics.tirActive) {
        this.audio.playBounce();
        this.maybeShowConcept('critical_angle');
      } else if (prevTir && !this.physics.tirActive) {
        this.audio.playLeakWarn();
      }
      this.syncHud();
    });

    // WDM channel toggles
    this.chButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playPrismTune();
        this.channels = parseInt(btn.dataset.ch || '8', 10);
        this.recomputePhysics();
        this.syncHud();
        if (this.channels >= 16) {
          this.maybeShowConcept('wdm');
        }
      });
    });

    // Send Data Burst CTA
    document.getElementById('btn-send-burst')!.addEventListener('click', () => {
      this.sendDataBurst();
    });

    // Top HUD utilities
    document.getElementById('btn-guide')!.addEventListener('click', () => {
      this.audio.playClick();
      this.openConceptModal('tir', true);
    });
    document.getElementById('btn-reset')!.addEventListener('click', () => {
      this.audio.playClick();
      this.loadMission(this.missionIndex, false);
    });
    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
    });

    // Tutorial skip
    document.getElementById('btn-tut-skip')!.addEventListener('click', () => {
      this.audio.playClick();
      this.tutorialActive = false;
      this.tutorialBanner.classList.add('hidden');
    });

    // Modal dismiss
    document.getElementById('btn-modal-close')!.addEventListener('click', () => {
      this.audio.playClick();
      this.conceptModal.classList.add('hidden');
    });

    // Next mission button
    this.btnNextMission.addEventListener('click', () => {
      this.audio.playClick();
      const next = (this.missionIndex + 1) % MISSIONS.length;
      this.loadMission(next, true);
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing') {
        if (e.code === 'Space' || e.code === 'Enter') {
          this.startPlaying(0, true);
        }
        return;
      }
      if (!this.conceptModal.classList.contains('hidden')) {
        if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.conceptModal.classList.add('hidden');
        }
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        this.sendDataBurst();
      } else if (e.key.toLowerCase() === 'm') {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
      } else if (e.key.toLowerCase() === 'g') {
        this.openConceptModal('tir', true);
      }
    });

    // Pointer / touch dragging on canvas
    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', () => this.onPointerUp());
    window.addEventListener('pointercancel', () => this.onPointerUp());
  }

  private startPlaying(missionIdx: number, enableTutorial: boolean): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.screen = 'playing';
    this.tutorialActive = enableTutorial && missionIdx === 0;
    this.titleOverlay.classList.add('hidden');
    this.topHud.classList.remove('hidden');
    this.bottomDock.classList.remove('hidden');
    this.loadMission(missionIdx, true);
  }

  loadMission(index: number, triggerConceptPopup: boolean): void {
    const safeIdx = Math.max(0, Math.min(MISSIONS.length - 1, index));
    this.missionIndex = safeIdx;
    const cfg = MISSIONS[safeIdx];

    this.nCore = cfg.initialNCore;
    this.nCladding = cfg.initialNCladding;
    this.channels = cfg.initialChannels;
    this.controlPoints = cfg.controlPoints.map((cp) => ({ ...cp }));
    this.prism = {
      nx: cfg.prismStart.x,
      ny: cfg.prismStart.y,
      targetNx: cfg.prismTarget.x,
      targetNy: cfg.prismTarget.y,
      aligned: false,
      couplingEfficiency: 1,
    };
    this.repeater = {
      nx: cfg.repeaterPos.x,
      ny: cfg.repeaterPos.y,
      active: false,
      boostAmount: 0,
      pulseGlow: 0,
    };

    this.pulses = [];
    this.missionCompleted = false;
    this.missionToast.classList.add('hidden');
    this.missionSelect.value = String(safeIdx);

    for (const c of this.cities) {
      c.litAmount = 0;
      c.receivedTbps = 0;
      c.pulseFlash = 0;
    }

    // On title screen, start with a pretty locked TIR demo fiber
    if (this.screen === 'title') {
      this.nCore = 1.56;
      this.nCladding = 1.43;
      this.channels = 64;
    }

    this.recomputePhysics();
    this.syncHud();

    if (this.screen === 'playing' && triggerConceptPopup) {
      this.maybeShowConcept(cfg.introConcept);
    }
  }

  private maybeShowConcept(id: ConceptId): void {
    if (this.seenConcepts.has(id)) return;
    this.seenConcepts.add(id);
    this.openConceptModal(id, false);
  }

  private openConceptModal(id: ConceptId, showAllTabs: boolean): void {
    const entry = CONCEPTS[id];
    this.modalBadge.textContent = showAllTabs ? 'Optics Field Guide' : 'New Concept Unlocked';
    this.modalTitle.textContent = entry.title;
    this.modalLead.textContent = entry.lead;
    this.modalHow.textContent = entry.howItWorks;
    this.modalFormula.textContent = entry.formula;
    this.modalRealworld.textContent = entry.realWorld;

    if (showAllTabs) {
      this.guideTabs.classList.remove('hidden');
      this.guideTabs.innerHTML = '';
      for (const cid of CONCEPT_ORDER) {
        const btn = document.createElement('button');
        btn.className = `guide-tab${cid === id ? ' active' : ''}`;
        btn.textContent = CONCEPTS[cid].shortLabel;
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.openConceptModal(cid, true);
        });
        this.guideTabs.appendChild(btn);
      }
    } else {
      this.guideTabs.classList.add('hidden');
    }

    this.conceptModal.classList.remove('hidden');
  }

  private getCanvasPoint(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private hitTestDraggable(x: number, y: number): string | null {
    // Check Wavelength Filter Prism first
    const px = this.prism.nx * this.width;
    const py = this.prism.ny * this.height;
    if (Math.hypot(x - px, y - py) <= 40) {
      return 'prism';
    }

    // Check draggable Cable Buoys
    for (const cp of this.controlPoints) {
      if (!cp.draggable) continue;
      const cx = cp.nx * this.width;
      const cy = cp.ny * this.height;
      if (Math.hypot(x - cx, y - cy) <= 32) {
        return cp.id;
      }
    }
    return null;
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();
    const { x, y } = this.getCanvasPoint(e);
    const hit = this.hitTestDraggable(x, y);
    if (hit) {
      this.draggingId = hit;
      this.canvas.style.cursor = 'grabbing';
      this.audio.playClick();
    }
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.screen !== 'playing') return;
    const { x, y } = this.getCanvasPoint(e);

    if (!this.draggingId) {
      const hit = this.hitTestDraggable(x, y);
      this.hoveredId = hit;
      this.canvas.style.cursor = hit ? 'grab' : 'default';
      return;
    }

    const nx = Math.max(0.18, Math.min(0.75, x / this.width));
    const ny = Math.max(0.16, Math.min(0.82, y / this.height));

    if (this.draggingId === 'prism') {
      const wasAligned = this.prism.aligned;
      this.prism.nx = nx;
      this.prism.ny = ny;
      // Soft magnetic snap to MUX target
      const dist = Math.hypot(
        (this.prism.nx - this.prism.targetNx) * this.width,
        (this.prism.ny - this.prism.targetNy) * this.height
      );
      if (dist < 34) {
        this.prism.nx = this.prism.targetNx;
        this.prism.ny = this.prism.targetNy;
      }
      this.recomputePhysics();
      if (!wasAligned && this.prism.aligned) {
        this.audio.playPrismTune();
        this.spawnCallout(
          this.prism.nx * this.width,
          this.prism.ny * this.height - 44,
          'PRISM ALIGNED!',
          '#34f5a8'
        );
      }
      this.syncHud();
      return;
    }

    const cp = this.controlPoints.find((p) => p.id === this.draggingId);
    if (cp) {
      const prevBoost = this.repeater.active;
      cp.nx = Math.max(0.30, Math.min(0.73, nx));
      cp.ny = ny;
      this.recomputePhysics();
      if (!prevBoost && this.repeater.active) {
        this.audio.playPrismTune();
        this.maybeShowConcept('repeater');
        this.spawnCallout(
          this.repeater.nx * this.width,
          this.repeater.ny * this.height - 36,
          'REPEATER BOOST!',
          '#34f5a8'
        );
      } else if (this.physics.bendLossRatio > 0.35 && this.leakSoundCooldown <= 0) {
        this.audio.playLeakWarn();
        this.leakSoundCooldown = 1.1;
        this.maybeShowConcept('bend_loss');
      }
      this.syncHud();
    }
  }

  private onPointerUp(): void {
    if (this.draggingId) {
      this.draggingId = null;
      this.canvas.style.cursor = 'default';
    }
  }

  sendDataBurst(): void {
    if (this.screen === 'playing') {
      this.audio.unlockAndStartBgm();
    }
    this.recomputePhysics();

    const colors =
      this.channels === 1
        ? ['#38e8ff']
        : RAINBOW_SPECTRUM.slice(0, this.channels >= 16 ? 7 : 5);

    const pulse: DataPulse = {
      id: this.nextPulseId++,
      t: 0,
      speed: 0.72,
      channels: this.channels,
      strength: this.physics.tirActive ? Math.max(0.2, this.physics.prismEfficiency) : 0.12,
      colors,
      boosted: false,
      completed: false,
      failedAtT: this.physics.tirActive ? null : 0.14,
    };

    this.pulses.push(pulse);

    if (this.screen === 'playing') {
      if (this.physics.tirActive) {
        this.audio.playDataBurst();
      } else {
        this.audio.playLeakWarn();
        this.spawnCallout(
          this.width * 0.35,
          this.height * 0.42,
          'LIGHT LEAKED! RAISE n₁ > n₂',
          '#ff5d73'
        );
      }
    }
  }

  private recomputePhysics(): void {
    this.physics = evaluateOpticsPhysics(
      this.nCore,
      this.nCladding,
      this.channels,
      this.controlPoints,
      this.prism,
      this.repeater,
      this.width,
      this.height
    );
  }

  private syncHud(): void {
    this.sliderNCore.value = this.nCore.toFixed(2);
    this.sliderNClad.value = this.nCladding.toFixed(2);
    this.valNCore.textContent = this.nCore.toFixed(2);
    this.valNClad.textContent = this.nCladding.toFixed(2);

    if (this.physics.criticalAngleDeg !== null) {
      this.valCritical.textContent = `${this.physics.criticalAngleDeg.toFixed(1)}°`;
    } else {
      this.valCritical.textContent = 'None';
    }

    if (this.physics.tirActive) {
      this.valCritical.style.color = '#34f5a8';
      this.valTirStatus.textContent =
        this.physics.bendLossRatio > 0.18 ? 'Bend Leak!' : 'TIR Locked';
      this.valTirStatus.style.color =
        this.physics.bendLossRatio > 0.18 ? '#ffd166' : '#34f5a8';
    } else {
      this.valCritical.style.color = '#ff5d73';
      this.valTirStatus.textContent = 'Refraction Leak';
      this.valTirStatus.style.color = '#ff5d73';
    }

    this.valChannels.textContent =
      this.channels === 1 ? '1 Color' : `${this.channels} Colors`;
    this.chButtons.forEach((btn) => {
      const ch = parseInt(btn.dataset.ch || '1', 10);
      btn.classList.toggle('active', ch === this.channels);
    });

    const sigPct = Math.round(this.physics.signalStrength * 100);
    this.hudThroughput.textContent = `${this.physics.throughputTbps.toFixed(1)} Tbps`;
    this.hudSignal.textContent = `${sigPct}%`;
    this.hudSignal.className = `stat-value ${sigPct >= 75 ? 'good' : sigPct >= 40 ? 'warn' : 'bad'}`;

    const litCount = this.cities.filter((c) => c.litAmount > 0.25).length;
    this.hudCities.textContent = `${litCount} / ${this.cities.length}`;

    this.updateTutorialBanner();
  }

  private updateTutorialBanner(): void {
    if (!this.tutorialActive || this.screen !== 'playing') {
      this.tutorialBanner.classList.add('hidden');
      return;
    }

    this.tutorialBanner.classList.remove('hidden');
    if (!this.physics.tirActive) {
      this.tutorialStep = 0;
      this.tutStepTag.textContent = 'Step 1 of 4 • Total Internal Reflection';
      this.tutText.textContent =
        'Drag the Core Glass (n₁) slider higher than Cladding (n₂) so laser rays bounce cleanly inside the glass!';
    } else if (this.physics.bendLossRatio > 0.18) {
      this.tutorialStep = 1;
      this.tutStepTag.textContent = 'Step 2 of 4 • Avoid Cable Bend Loss';
      this.tutText.textContent =
        'Drag the glowing Cable Buoys on the ocean map to smooth out sharp kinks so light stops leaking!';
    } else if (!this.prism.aligned) {
      this.tutorialStep = 2;
      this.tutStepTag.textContent = 'Step 3 of 4 • Multiplex Rainbow Channels';
      this.tutText.textContent =
        'Drag the Wavelength Filter Prism onto the dashed golden MUX ring to merge all rainbow lasers into one fiber!';
    } else if (this.burstsDelivered === 0) {
      this.tutorialStep = 3;
      this.tutStepTag.textContent = 'Step 4 of 4 • Light Up Distant Cities';
      this.tutText.textContent =
        'Press "Send Data Burst" (or Spacebar) to shoot rainbow light pulses across the Atlantic!';
    } else {
      this.tutorialStep = 4;
      this.tutorialBanner.classList.add('hidden');
    }
  }

  private spawnCallout(x: number, y: number, text: string, color: string): void {
    this.callouts.push({ x, y, text, color, life: 1.5, maxLife: 1.5 });
  }

  private spawnCityFireworks(x: number, y: number, color: string): void {
    for (let i = 0; i < 18; i++) {
      const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.2;
      const spd = 45 + Math.random() * 85;
      this.fireworks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 0.75 + Math.random() * 0.35,
        maxLife: 1.1,
      });
    }
  }

  step(dt: number): void {
    this.time += dt;
    if (this.leakSoundCooldown > 0) this.leakSoundCooldown -= dt;
    if (this.repeater.pulseGlow > 0) this.repeater.pulseGlow = Math.max(0, this.repeater.pulseGlow - dt * 1.8);

    // Subtle ambient demo pulse on title screen
    if (this.screen === 'title') {
      this.demoPulseTimer += dt;
      if (this.demoPulseTimer >= 1.65) {
        this.demoPulseTimer = 0;
        this.sendDataBurst();
      }
    }

    // Spawn ambient leakage sparks at sharp bends or broken TIR
    if (this.physics.leakPoints.length > 0 && Math.random() < 0.6) {
      const lp = this.physics.leakPoints[Math.floor(Math.random() * this.physics.leakPoints.length)];
      this.leakParticles.push({
        x: lp.x,
        y: lp.y,
        vx: lp.dirX * (70 + Math.random() * 60),
        vy: lp.dirY * (70 + Math.random() * 60),
        color: RAINBOW_SPECTRUM[Math.floor(Math.random() * RAINBOW_SPECTRUM.length)],
        life: 0.6,
        maxLife: 0.6,
        size: 2.5 + Math.random() * 2,
      });
    } else if (!this.physics.tirActive && this.physics.spline.length > 10 && Math.random() < 0.55) {
      const s = this.physics.spline[4 + Math.floor(Math.random() * 10)];
      const side = Math.random() < 0.5 ? 1 : -1;
      this.leakParticles.push({
        x: s.x,
        y: s.y,
        vx: (s.nx * side * 0.8 + s.tx * 0.5) * (65 + Math.random() * 45),
        vy: (s.ny * side * 0.8 + s.ty * 0.5) * (65 + Math.random() * 45),
        color: '#ff5d73',
        life: 0.55,
        maxLife: 0.55,
        size: 2.4,
      });
    }

    // Update Data Pulses along the spline
    for (const p of this.pulses) {
      p.t += p.speed * dt;

      // Mid-ocean repeater boost check
      if (!p.boosted && p.t >= 0.48 && this.repeater.active && this.physics.tirActive) {
        p.boosted = true;
        p.strength = Math.min(1, p.strength + 0.35);
        this.repeater.pulseGlow = 1;
        if (this.screen === 'playing') {
          this.audio.playBounce();
        }
      }

      // Leak failure early if TIR is broken
      if (p.failedAtT !== null && p.t >= p.failedAtT) {
        p.completed = true;
        continue;
      }

      // Arrived at East Coast Demux -> light up coastal cities!
      if (p.t >= 1) {
        p.completed = true;
        this.onPulseArrived(p);
      }
    }
    this.pulses = this.pulses.filter((p) => !p.completed);

    // Update city glow decay & flash
    for (const c of this.cities) {
      if (c.pulseFlash > 0) c.pulseFlash = Math.max(0, c.pulseFlash - dt * 1.4);
    }

    // Update particles
    for (const pt of this.leakParticles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
    }
    this.leakParticles = this.leakParticles.filter((pt) => pt.life > 0);

    for (const fw of this.fireworks) {
      fw.x += fw.vx * dt;
      fw.y += fw.vy * dt;
      fw.vx *= 0.96;
      fw.vy *= 0.96;
      fw.life -= dt;
    }
    this.fireworks = this.fireworks.filter((fw) => fw.life > 0);

    for (const c of this.callouts) {
      c.y -= 26 * dt;
      c.life -= dt;
    }
    this.callouts = this.callouts.filter((c) => c.life > 0);
  }

  private onPulseArrived(_pulse: DataPulse): void {
    const deliveredTbps = this.physics.throughputTbps;
    const perCity = deliveredTbps / this.cities.length;
    const litGain = Math.min(1, 0.45 + this.physics.signalStrength * 0.55);

    for (const city of this.cities) {
      city.litAmount = Math.max(city.litAmount, litGain);
      city.receivedTbps = perCity;
      city.pulseFlash = 1;
      this.spawnCityFireworks(city.nx * this.width, city.ny * this.height, city.channelColor);
    }

    if (this.screen !== 'playing') return;

    this.burstsDelivered += 1;
    this.score += Math.round(deliveredTbps * 10);
    this.audio.playCityLightup();

    this.spawnCallout(
      this.width * 0.86,
      this.height * 0.40,
      `+${deliveredTbps.toFixed(1)} Tbps DELIVERED!`,
      '#34f5a8'
    );

    const cfg = MISSIONS[this.missionIndex];
    if (
      !this.missionCompleted &&
      cfg.targetTbps > 0 &&
      deliveredTbps >= cfg.targetTbps &&
      this.physics.bendLossRatio <= 0.25 &&
      (!cfg.requirePrism || this.prism.aligned) &&
      (!cfg.requireRepeater || this.repeater.active)
    ) {
      this.missionCompleted = true;
      this.toastTitle.textContent = `${cfg.name} Complete!`;
      this.toastDesc.textContent = `Delivered ${deliveredTbps.toFixed(1)} Tbps cleanly across the ocean!`;
      this.btnNextMission.textContent =
        this.missionIndex < MISSIONS.length - 1 ? 'Next Mission' : 'Replay Mission 1';
      this.missionToast.classList.remove('hidden');
    }

    this.syncHud();
  }

  private resize(): void {
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(320, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.recomputePhysics();
    this.syncHud();
  }

  private loop = (ts: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    if (!this.paused) {
      this.step(dt);
    }

    this.renderer.render(this.ctx, {
      time: this.time,
      width: this.width,
      height: this.height,
      physics: this.physics,
      controlPoints: this.controlPoints,
      cities: this.cities,
      prism: this.prism,
      repeater: this.repeater,
      channels: this.channels,
      pulses: this.pulses,
      leakParticles: this.leakParticles,
      fireworks: this.fireworks,
      callouts: this.callouts,
      draggingId: this.draggingId,
      hoveredId: this.hoveredId,
      isPlaying: this.screen === 'playing',
    });

    this.rafId = requestAnimationFrame(this.loop);
  };

  private getStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      missionIndex: this.missionIndex,
      throughputTbps: this.physics.throughputTbps,
      signalPercent: Math.round(this.physics.signalStrength * 100),
      tirActive: this.physics.tirActive,
      bendLossPercent: Math.round(this.physics.bendLossRatio * 100),
      prismAligned: this.prism.aligned,
      repeaterBoosted: this.repeater.active,
      citiesLit: this.cities.filter((c) => c.litAmount > 0.25).length,
      burstsDelivered: this.burstsDelivered,
      tutorialStep: this.tutorialStep,
      player: {
        nCore: this.nCore,
        nCladding: this.nCladding,
        channels: this.channels,
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state() {
        return self.getStateSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      sendBurst() {
        self.sendDataBurst();
      },
      setOptics(nCore: number, nCladding: number) {
        self.nCore = nCore;
        self.nCladding = nCladding;
        self.recomputePhysics();
        self.syncHud();
      },
      setMission(index: number) {
        self.loadMission(index, false);
      },
    };
    window.game = handle;
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
  }
}

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }
  new PrismPulseGame();
}

void boot();
