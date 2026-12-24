import { LabAudio } from './audio';
import {
  CHALLENGE_MISSIONS,
  GLOSSARY_ENTRIES,
  PHASE_INFO,
  TUTORIAL_COMPLETE_CARD,
  TUTORIAL_STEPS,
} from './content';
import { CarnotEngineSim } from './physics';
import { LabRenderer } from './renderer';
import type {
  CarnotPhaseIndex,
  CycleMetrics,
  DialogueCard,
  GameMode,
  GameScreen,
  SimStateSnapshot,
} from './types';

class CarnotEngineLabApp {
  private canvas: HTMLCanvasElement;
  private renderer: LabRenderer;
  private sim: CarnotEngineSim;
  private audio: LabAudio;

  private screen: GameScreen = 'title';
  private mode: GameMode = 'tutorial';
  private paused = false;
  private rafId = 0;
  private lastTimestamp = 0;

  // Progression
  private tutorialStep = 0;
  private missionIndex = 0;
  private dialogueOpen = false;
  private glossaryOpen = false;

  // Input state
  private isHoldingDrive = false;
  private isDraggingPiston = false;
  private isDraggingPV = false;
  private isCoarsePointer = false;
  private keysDown = new Set<string>();
  private lastWhooshTime = 0;
  private toastTimer = 0;

  // DOM references
  private topHud!: HTMLElement;
  private bottomDeck!: HTMLElement;
  private titleOverlay!: HTMLElement;
  private dialogueModal!: HTMLElement;
  private glossaryModal!: HTMLElement;
  private toastEl!: HTMLElement;

  // HUD readouts
  private phasePill!: HTMLElement;
  private goalBanner!: HTMLElement;
  private effEngineVal!: HTMLElement;
  private effCarnotVal!: HTMLElement;
  private effPlantVal!: HTMLElement;
  private cyclesVal!: HTMLElement;
  private tHotSlider!: HTMLInputElement;
  private tColdSlider!: HTMLInputElement;
  private tHotVal!: HTMLElement;
  private tColdVal!: HTMLElement;
  private driveBtn!: HTMLButtonElement;
  private autoBtn!: HTMLButtonElement;
  private sealBtn!: HTMLButtonElement;
  private cogenBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private glossaryBtn!: HTMLButtonElement;
  private modeBadge!: HTMLElement;

  // Dialogue DOM
  private dlgTitle!: HTMLElement;
  private dlgBody!: HTMLElement;
  private dlgTermBox!: HTMLElement;
  private dlgTermWord!: HTMLElement;
  private dlgTermDef!: HTMLElement;
  private dlgTip!: HTMLElement;
  private dlgBtn!: HTMLButtonElement;

  constructor() {
    this.canvas = document.getElementById('lab-canvas') as HTMLCanvasElement;
    this.renderer = new LabRenderer(this.canvas);
    this.sim = new CarnotEngineSim();
    this.audio = new LabAudio();
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.bindDOM();
    this.bindSimulationHooks();
    this.bindEvents();
    this.populateGlossary();
    this.registerGlobalHandle();

    // Preload audio asset in background (starts on first user gesture)
    void this.audio.init();

    // Handle initial layout once fonts are ready
    const doResize = () => this.handleResize();
    doResize();
    document.fonts?.ready.then(doResize);

    // Start live animation loop (background title animation runs smoothly!)
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private bindDOM(): void {
    this.topHud = document.getElementById('top-hud')!;
    this.bottomDeck = document.getElementById('bottom-deck')!;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.dialogueModal = document.getElementById('dialogue-modal')!;
    this.glossaryModal = document.getElementById('glossary-modal')!;
    this.toastEl = document.getElementById('lab-toast')!;

    this.phasePill = document.getElementById('phase-pill')!;
    this.goalBanner = document.getElementById('goal-banner')!;
    this.effEngineVal = document.getElementById('eff-engine-val')!;
    this.effCarnotVal = document.getElementById('eff-carnot-val')!;
    this.effPlantVal = document.getElementById('eff-plant-val')!;
    this.cyclesVal = document.getElementById('cycles-val')!;
    this.modeBadge = document.getElementById('mode-badge')!;

    this.tHotSlider = document.getElementById('t-hot-slider') as HTMLInputElement;
    this.tColdSlider = document.getElementById('t-cold-slider') as HTMLInputElement;
    this.tHotVal = document.getElementById('t-hot-val')!;
    this.tColdVal = document.getElementById('t-cold-val')!;

    this.driveBtn = document.getElementById('btn-drive') as HTMLButtonElement;
    this.autoBtn = document.getElementById('btn-auto') as HTMLButtonElement;
    this.sealBtn = document.getElementById('btn-seal') as HTMLButtonElement;
    this.cogenBtn = document.getElementById('btn-cogen') as HTMLButtonElement;
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
    this.glossaryBtn = document.getElementById('btn-glossary') as HTMLButtonElement;

    this.dlgTitle = document.getElementById('dlg-title')!;
    this.dlgBody = document.getElementById('dlg-body')!;
    this.dlgTermBox = document.getElementById('dlg-term-box')!;
    this.dlgTermWord = document.getElementById('dlg-term-word')!;
    this.dlgTermDef = document.getElementById('dlg-term-def')!;
    this.dlgTip = document.getElementById('dlg-tip')!;
    this.dlgBtn = document.getElementById('dlg-btn') as HTMLButtonElement;
  }

  private bindSimulationHooks(): void {
    this.sim.onPhaseChange = (newPhase: CarnotPhaseIndex) => {
      if (this.screen === 'playing') {
        this.audio.playPhaseChime(newPhase);
      }
    };

    this.sim.onLeakTriggered = () => {
      if (this.screen === 'playing') {
        this.audio.playLeakWarning();
        this.showToast('Valve seal loosened! Tap "Tighten Seal" to stop pressure bleed-off.');
      }
    };

    this.sim.onCycleComplete = (metrics: CycleMetrics) => {
      if (this.screen !== 'playing') return;
      this.audio.playCycleComplete();
      this.evaluateProgression(metrics);
    };
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.handleResize());

    // Title buttons
    document.getElementById('btn-start-tutorial')?.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.startLab('tutorial');
    });
    document.getElementById('btn-start-sandbox')?.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.startLab('sandbox');
    });

    // Dialogue & Glossary modals
    this.dlgBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.dismissDialogue();
    });
    this.glossaryBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.toggleGlossary(true);
    });
    document.getElementById('btn-close-glossary')?.addEventListener('click', () => {
      this.audio.playClick();
      this.toggleGlossary(false);
    });

    // Mute toggle
    this.muteBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      const muted = this.audio.toggleMute();
      this.muteBtn.textContent = muted ? 'Muted' : 'Audio';
      this.muteBtn.classList.toggle('is-muted', muted);
    });

    // Temperature sliders
    this.tHotSlider.addEventListener('input', () => {
      this.audio.unlockAndStartBgm();
      const hot = Number(this.tHotSlider.value);
      const cold = Math.min(this.sim.tCold, hot - 100);
      this.sim.setTemperatures(hot, cold);
      this.tColdSlider.value = String(this.sim.tCold);
      this.syncHud();
    });

    this.tColdSlider.addEventListener('input', () => {
      this.audio.unlockAndStartBgm();
      const cold = Number(this.tColdSlider.value);
      const hot = Math.max(this.sim.tHot, cold + 100);
      this.sim.setTemperatures(hot, cold);
      this.tHotSlider.value = String(this.sim.tHot);
      this.syncHud();
    });

    // Hold-to-drive button (works with mouse and touch)
    const startDrive = (e: Event) => {
      e.preventDefault();
      this.audio.unlockAndStartBgm();
      this.isHoldingDrive = true;
      this.driveBtn.classList.add('is-active');
      this.triggerWhooshIfReady();
    };
    const stopDrive = () => {
      this.isHoldingDrive = false;
      this.driveBtn.classList.remove('is-active');
    };
    this.driveBtn.addEventListener('pointerdown', startDrive);
    window.addEventListener('pointerup', stopDrive);
    window.addEventListener('pointercancel', stopDrive);

    // Auto-cycle toggle
    this.autoBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.sim.autoCycle = !this.sim.autoCycle;
      this.syncHud();
    });

    // Tighten Seal button
    this.sealBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.tightenSeal();
    });

    // Cogeneration toggle
    this.cogenBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.sim.cogeneration = !this.sim.cogeneration;
      this.showToast(
        this.sim.cogeneration
          ? 'Cogeneration ON: Exhaust heat now warms the district loop!'
          : 'Cogeneration OFF: Exhaust heat rejected directly to cold sink.'
      );
      this.syncHud();
    });

    // Canvas direct interaction (drag piston handle, drag PV dot, or tap leaking valve)
    this.canvas.addEventListener('pointerdown', (e) => this.onCanvasPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onCanvasPointerMove(e));
    window.addEventListener('pointerup', () => {
      this.isDraggingPiston = false;
      this.isDraggingPV = false;
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowRight') {
        if (this.screen === 'title') {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.startLab('tutorial');
          return;
        }
        if (this.dialogueOpen) {
          e.preventDefault();
          this.dismissDialogue();
          return;
        }
        if (this.glossaryOpen) {
          e.preventDefault();
          this.toggleGlossary(false);
          return;
        }
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.keysDown.add(e.code);
        this.triggerWhooshIfReady();
      } else if (e.code === 'KeyF' && this.screen === 'playing' && !this.dialogueOpen) {
        this.audio.unlockAndStartBgm();
        this.tightenSeal();
      } else if (e.code === 'KeyC' && this.screen === 'playing' && !this.dialogueOpen) {
        this.audio.unlockAndStartBgm();
        this.sim.cogeneration = !this.sim.cogeneration;
        this.audio.playClick();
        this.syncHud();
      } else if (e.code === 'Escape' && this.glossaryOpen) {
        this.toggleGlossary(false);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.code);
    });
  }

  private onCanvasPointerDown(e: PointerEvent): void {
    if (this.screen !== 'playing' || this.dialogueOpen || this.glossaryOpen) return;
    this.audio.unlockAndStartBgm();
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const L = this.renderer.layout;

    // 1. Check leaking valve tap first
    if (this.sim.leak.active) {
      const vHit = this.sim.leak.valve === 'intake' ? L.intakeValve : L.exhaustValve;
      if (Math.hypot(x - vHit.x, y - vHit.y) <= vHit.r + 16) {
        this.tightenSeal();
        return;
      }
    }

    // 2. Check piston handle drag
    const ph = L.pistonHandle;
    if (x >= ph.x - 24 && x <= ph.x + ph.w + 24 && y >= ph.y - 24 && y <= ph.y + ph.h + 24) {
      this.isDraggingPiston = true;
      this.triggerWhooshIfReady();
      return;
    }

    // 3. Check PV dot drag
    if (Math.hypot(x - L.pvDot.x, y - L.pvDot.y) <= L.pvDot.r + 22) {
      this.isDraggingPV = true;
      this.triggerWhooshIfReady();
      return;
    }
  }

  private onCanvasPointerMove(e: PointerEvent): void {
    if (!this.isDraggingPiston && !this.isDraggingPV) return;
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const L = this.renderer.layout;

    if (this.isDraggingPiston) {
      const ph = L.pistonHandle;
      // Higher Y on screen = compressed (normV = 0); lower Y on screen = expanded (normV = 1)
      const normV = 1 - (y - ph.minY) / Math.max(1, ph.maxY - ph.minY);
      this.sim.dragTowardNormalizedVolume(Math.max(0, Math.min(1, normV)));
    } else if (this.isDraggingPV) {
      const plot = L.pvPlot;
      const corners = this.sim.getCorners();
      const targetV = ((x - plot.x) / Math.max(1, plot.w)) * corners.vAxisMax;
      const normV = (targetV - corners.v1) / Math.max(0.01, corners.v3 - corners.v1);
      this.sim.dragTowardNormalizedVolume(Math.max(0, Math.min(1, normV)));
    }
  }

  private triggerWhooshIfReady(): void {
    const now = performance.now();
    if (now - this.lastWhooshTime > 260) {
      this.lastWhooshTime = now;
      this.audio.playPistonWhoosh(this.sim.phase === 0 || this.sim.phase === 1);
    }
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const topH = this.screen === 'playing' ? this.topHud.offsetHeight : 0;
    const botH = this.screen === 'playing' ? this.bottomDeck.offsetHeight : 0;
    this.renderer.resize(w, h, topH, botH);
  }

  startLab(mode: GameMode = 'tutorial'): void {
    this.screen = 'playing';
    this.mode = mode;
    this.titleOverlay.classList.add('is-hidden');
    this.topHud.classList.remove('is-hidden');
    this.bottomDeck.classList.remove('is-hidden');

    // Reset simulation cleanly
    this.sim = new CarnotEngineSim();
    this.bindSimulationHooks();
    this.tutorialStep = 0;
    this.missionIndex = 0;
    this.tHotSlider.value = String(this.sim.tHot);
    this.tColdSlider.value = String(this.sim.tCold);

    if (mode === 'tutorial') {
      this.sim.leaksEnabled = false;
      this.sim.cogeneration = false;
      this.showDialogue(TUTORIAL_STEPS[0].introCard);
    } else {
      this.sim.leaksEnabled = true;
      this.sim.leak.cooldown = 10;
      this.showToast('Sandbox Mode active! Experiment freely with Carnot limits, seals & cogeneration.');
    }

    this.syncHud();
    // Re-measure HUD heights now that they are visible
    requestAnimationFrame(() => this.handleResize());
  }

  private showDialogue(card: DialogueCard): void {
    this.dialogueOpen = true;
    this.dlgTitle.textContent = card.title;
    this.dlgBody.textContent = card.body;
    if (card.term) {
      this.dlgTermBox.classList.remove('is-hidden');
      this.dlgTermWord.textContent = card.term.word;
      this.dlgTermDef.textContent = card.term.definition;
    } else {
      this.dlgTermBox.classList.add('is-hidden');
    }
    if (card.tip) {
      this.dlgTip.classList.remove('is-hidden');
      this.dlgTip.textContent = card.tip;
    } else {
      this.dlgTip.classList.add('is-hidden');
    }
    this.dlgBtn.textContent = card.buttonLabel ?? 'Got It!';
    this.dialogueModal.classList.remove('is-hidden');
  }

  dismissDialogue(): void {
    if (!this.dialogueOpen) return;
    this.dialogueOpen = false;
    this.dialogueModal.classList.add('is-hidden');

    // Trigger scripted leak right when Step 3 begins
    if (this.mode === 'tutorial' && this.tutorialStep === 2 && !this.sim.leak.active) {
      this.sim.triggerLeak('exhaust');
    }
    this.syncHud();
  }

  private toggleGlossary(open: boolean): void {
    this.glossaryOpen = open;
    this.glossaryModal.classList.toggle('is-hidden', !open);
  }

  private populateGlossary(): void {
    const list = document.getElementById('glossary-list');
    if (!list) return;
    list.innerHTML = '';
    for (const entry of GLOSSARY_ENTRIES) {
      const card = document.createElement('div');
      card.className = 'glossary-item';
      card.innerHTML = `
        <div class="glossary-item-head">
          <strong>${entry.term}</strong>
          ${entry.formula ? `<span class="glossary-formula">${entry.formula}</span>` : ''}
        </div>
        <p>${entry.plainDefinition}</p>
        <p class="glossary-ex"><em>Real-world:</em> ${entry.realWorldExample}</p>
      `;
      list.appendChild(card);
    }
  }

  tightenSeal(): void {
    const fixed = this.sim.tightenSeal();
    this.audio.playSealTighten();
    if (fixed) {
      this.showToast('Seal tightened! Cylinder pressure restored to the ideal Carnot curve.');
      navigator.vibrate?.(15);
    } else {
      this.showToast('All valve seals are already tight!');
    }
    this.syncHud();
  }

  private evaluateProgression(metrics: CycleMetrics): void {
    if (this.mode === 'tutorial') {
      if (this.tutorialStep === 0) {
        this.tutorialStep = 1;
        this.showDialogue(TUTORIAL_STEPS[1].introCard);
      } else if (this.tutorialStep === 1) {
        if (metrics.carnotLimit >= 0.6) {
          this.tutorialStep = 2;
          this.sim.leaksEnabled = true;
          this.showDialogue(TUTORIAL_STEPS[2].introCard);
        } else {
          this.showToast(
            `Carnot Limit is ${Math.round(metrics.carnotLimit * 100)}%. Raise T_hot or lower T_cold to hit 60%!`
          );
        }
      } else if (this.tutorialStep === 2) {
        if (!this.sim.leak.active && this.sim.leak.leaksFixedTotal > 0) {
          this.tutorialStep = 3;
          this.showDialogue(TUTORIAL_STEPS[3].introCard);
        } else {
          this.showToast('Fix the valve leak with "Tighten Seal" first, then complete a cycle!');
        }
      } else if (this.tutorialStep === 3) {
        if (this.sim.cogeneration && metrics.plantEfficiency >= 0.75) {
          this.mode = 'challenge';
          this.missionIndex = 0;
          this.showDialogue(TUTORIAL_COMPLETE_CARD);
        } else {
          this.showToast('Toggle Cogeneration ON to boost Plant Efficiency >= 75%!');
        }
      }
    } else if (this.mode === 'challenge' && this.missionIndex < CHALLENGE_MISSIONS.length) {
      const mission = CHALLENGE_MISSIONS[this.missionIndex];
      const snap: SimStateSnapshot = {
        tHot: this.sim.tHot,
        tCold: this.sim.tCold,
        cogeneration: this.sim.cogeneration,
        lastCycle: metrics,
        cyclesCompleted: this.sim.cyclesCompleted,
        totalNetWork: this.sim.totalNetWork,
        cleanCyclesStreak: this.sim.cleanCyclesStreak,
        leaksFixedTotal: this.sim.leak.leaksFixedTotal,
      };
      if (mission.check(snap)) {
        this.sim.score += 250;
        this.missionIndex += 1;
        const nextMission = CHALLENGE_MISSIONS[this.missionIndex];
        this.showDialogue({
          id: `mission_done_${mission.id}`,
          speaker: 'Chief Engineer Maya',
          title: `Mission ${mission.number} Complete!`,
          body: mission.rewardText,
          tip: nextMission
            ? `Next up — Mission ${nextMission.number}: ${nextMission.objectiveText}`
            : 'All missions complete! You unlocked open Sandbox Lab mode.',
          buttonLabel: nextMission ? 'Next Mission' : 'Enter Sandbox',
        });
        if (!nextMission) {
          this.mode = 'sandbox';
        }
      }
    }
    this.syncHud();
  }

  private showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('is-hidden');
    this.toastTimer = 3.6;
  }

  private pollGamepad(): boolean {
    const pads = navigator.getGamepads?.();
    if (!pads) return false;
    for (const gp of pads) {
      if (!gp) continue;
      if (gp.buttons[0]?.pressed || gp.buttons[7]?.pressed) return true;
      if (gp.buttons[2]?.pressed && this.sim.leak.active) {
        this.tightenSeal();
      }
    }
    return false;
  }

  private syncHud(): void {
    const pInfo = PHASE_INFO[this.sim.phase];
    this.phasePill.textContent = pInfo.shortName;
    this.phasePill.style.borderColor = pInfo.color;
    this.phasePill.style.color = pInfo.color;

    const carnotPct = Math.round(this.sim.getCarnotLimit() * 100);
    const engPct = this.sim.lastCycle
      ? Math.round(this.sim.lastCycle.engineEfficiency * 100)
      : Math.round(this.sim.getCarnotLimit() * (1 - this.sim.pressureBleed) * 100);
    const plantPct = this.sim.lastCycle
      ? Math.round(this.sim.lastCycle.plantEfficiency * 100)
      : this.sim.cogeneration
        ? Math.min(94, Math.round(engPct + (100 - engPct) * 0.62))
        : engPct;

    this.effEngineVal.textContent = `${engPct}%`;
    this.effCarnotVal.textContent = `${carnotPct}%`;
    this.effPlantVal.textContent = `${plantPct}%`;
    this.cyclesVal.textContent = String(this.sim.cyclesCompleted);

    this.tHotVal.textContent = `${this.sim.tHot} K`;
    this.tColdVal.textContent = `${this.sim.tCold} K`;

    this.autoBtn.classList.toggle('is-on', this.sim.autoCycle);
    this.autoBtn.textContent = this.sim.autoCycle ? 'Auto: ON' : 'Auto: OFF';

    this.cogenBtn.classList.toggle('is-on', this.sim.cogeneration);
    this.cogenBtn.textContent = this.sim.cogeneration ? 'Cogen: ON' : 'Cogen: OFF';

    this.sealBtn.classList.toggle('is-alert', this.sim.leak.active);
    this.sealBtn.textContent = this.sim.leak.active ? 'Tighten Seal!' : 'Seal Tight';

    // Mode & goal banner copy
    if (this.mode === 'tutorial') {
      const stepData = TUTORIAL_STEPS[Math.min(this.tutorialStep, TUTORIAL_STEPS.length - 1)];
      this.modeBadge.textContent = `TUTORIAL ${this.tutorialStep + 1}/4`;
      this.goalBanner.textContent = stepData.goalText;
    } else if (this.mode === 'challenge' && this.missionIndex < CHALLENGE_MISSIONS.length) {
      const m = CHALLENGE_MISSIONS[this.missionIndex];
      this.modeBadge.textContent = `MISSION ${m.number}/${CHALLENGE_MISSIONS.length}`;
      this.goalBanner.textContent = `${m.title}: ${m.objectiveText}`;
    } else {
      this.modeBadge.textContent = 'SANDBOX LAB';
      this.goalBanner.textContent = 'Experiment freely! Drag the piston or tune T_hot, T_cold & Cogeneration.';
    }
  }

  private stepSimulation(dt: number): void {
    if (this.paused) return;

    if (this.screen === 'title') {
      // Gentle living background showcase on the title screen
      this.sim.advanceCycle(dt * 0.34);
      this.sim.update(dt, false);
      return;
    }

    if (this.dialogueOpen || this.glossaryOpen) {
      // Still gently animate gas molecules so the lab feels alive behind modals
      this.sim.update(dt * 0.35, false);
      return;
    }

    const gpDrive = this.pollGamepad();
    const keyDrive = this.keysDown.has('Space') || this.keysDown.has('ArrowRight');
    const isDriving = this.isHoldingDrive || keyDrive || gpDrive;

    this.sim.update(dt, isDriving);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.add('is-hidden');
      }
    }

    this.syncHud();
  }

  private loop(ts: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTimestamp) / 1000));
    this.lastTimestamp = ts;

    this.stepSimulation(dt);
    this.renderer.render(this.sim, this.isDraggingPiston, this.isCoarsePointer);

    this.rafId = requestAnimationFrame((nextTs) => this.loop(nextTs));
  }

  private registerGlobalHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return {
          screen: self.screen,
          mode: self.mode,
          score: self.sim.score,
          lives: 3,
          phase: self.sim.phase,
          phaseProgress: Number(self.sim.phaseProgress.toFixed(3)),
          tHot: self.sim.tHot,
          tCold: self.sim.tCold,
          pressure: Math.round(self.sim.pressure),
          volume: Number(self.sim.volume.toFixed(2)),
          temperature: Math.round(self.sim.temperature),
          carnotLimit: Number(self.sim.getCarnotLimit().toFixed(3)),
          engineEfficiency: Number(
            (self.sim.lastCycle?.engineEfficiency ?? self.sim.getCarnotLimit()).toFixed(3)
          ),
          plantEfficiency: Number(
            (self.sim.lastCycle?.plantEfficiency ?? self.sim.getCarnotLimit()).toFixed(3)
          ),
          cogeneration: self.sim.cogeneration,
          leakActive: self.sim.leak.active,
          cyclesCompleted: self.sim.cyclesCompleted,
          tutorialStep: self.tutorialStep,
          missionIndex: self.missionIndex,
          dialogueOpen: self.dialogueOpen,
          player: {
            x: Math.round(self.renderer.layout.pvDot.x),
            y: Math.round(self.renderer.layout.pvDot.y),
          },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / 0.016));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.renderer.render(self.sim, self.isDraggingPiston, self.isCoarsePointer);
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      startLab(mode?: GameMode) {
        self.startLab(mode ?? 'tutorial');
      },
      dismissDialogue() {
        self.dismissDialogue();
      },
      advancePhase(amount = 1.0) {
        self.sim.advanceCycle(amount);
        self.syncHud();
        self.renderer.render(self.sim, false, self.isCoarsePointer);
      },
      tightenSeal() {
        self.tightenSeal();
      },
      setTemperatures(tHot: number, tCold: number) {
        self.sim.setTemperatures(tHot, tCold);
        self.tHotSlider.value = String(self.sim.tHot);
        self.tColdSlider.value = String(self.sim.tCold);
        self.syncHud();
      },
      setCogeneration(enabled: boolean) {
        self.sim.cogeneration = enabled;
        self.syncHud();
      },
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new CarnotEngineLabApp();
});
