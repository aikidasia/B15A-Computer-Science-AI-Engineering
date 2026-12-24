import { StudioAudio } from './audio';
import { CONCEPT_ORDER, CONCEPTS } from './concepts';
import {
  angleDiff,
  checkArmCollisions,
  clamp,
  computeFK,
  computeSingularity,
  DEG2RAD,
  dist,
  RAD2DEG,
  solveIK3Link,
  wrapAngle,
} from './kinematics';
import { LEVELS } from './levels';
import { CadRenderer, type SparkParticle, type TrailPoint } from './renderer';
import { bindStudioAutoSave, DEFAULT_SAVE, loadStudioSave, persistStudioSave } from './storage';
import type {
  ControlMode,
  GameHandle,
  GameScreen,
  GameStateSnapshot,
  JointAngles,
  LevelDef,
  SaveData,
  Vec2,
} from './types';

class ServoReachStudio {
  private canvas: HTMLCanvasElement;
  private renderer: CadRenderer;
  private audio: StudioAudio;
  private save: SaveData = structuredClone(DEFAULT_SAVE);

  private screen: GameScreen = 'title';
  private paused = false;
  private levelIndex = 0;
  private level: LevelDef = LEVELS[0];

  // Kinematics state
  private angles: JointAngles = { t1: 0.3, t2: 0.5, t3: -0.25 };
  private targetAngles: JointAngles = { t1: 0.3, t2: 0.5, t3: -0.25 };
  private lastSafeAngles: JointAngles = { t1: 0.3, t2: 0.5, t3: -0.25 };
  private prevVel: JointAngles = { t1: 0, t2: 0, t3: 0 };

  private mode: ControlMode = 'fk';
  private elbowUp = true;
  private ikTarget: Vec2 | null = null;
  private ikReachable = true;
  private showEnvelope = false;

  // Progression & gameplay metrics
  private clearedIds = new Set<string>();
  private lockProgress = 0;
  private battery = 100;
  private timeSec = 0;
  private collisions = 0;
  private singularitySec = 0;
  private score = 0;
  private collisionFlash = 0;
  private collisionSourceId: string | null = null;
  private collisionCooldown = 0;
  private warningSoundCooldown = 0;

  // Visual effects
  private trail: TrailPoint[] = [];
  private particles: SparkParticle[] = [];
  private animTime = 0;
  private lastFrameMs = 0;
  private rafId = 0;

  // Pointer interaction
  private draggingJoint = -1; // 1=elbow, 2=wrist, 3=tip, 10=ikTarget
  private hoveredJoint = -1;

  // Tutorial & Concept pop-ups
  private tutorialStep = 0;
  private tutorialMovedJoint = false;
  private activeConceptId: string | null = null;
  private conceptQueue: string[] = [];
  private isGlossaryMode = false;

  // DOM references
  private elHud = document.getElementById('hud-layer')!;
  private elTitle = document.getElementById('title-overlay')!;
  private elTitleLevels = document.getElementById('title-level-strip')!;
  private elHudLevel = document.getElementById('hud-level')!;
  private elHudSub = document.getElementById('hud-sub')!;
  private elHudTargets = document.getElementById('hud-targets')!;
  private elHudBatFill = document.getElementById('hud-bat-fill')!;
  private elHudBatPct = document.getElementById('hud-bat-pct')!;
  private elHudTime = document.getElementById('hud-time')!;
  private elBtnEnvelope = document.getElementById('btn-envelope') as HTMLButtonElement;
  private elBtnConcepts = document.getElementById('btn-concepts') as HTMLButtonElement;
  private elBtnReset = document.getElementById('btn-reset') as HTMLButtonElement;
  private elBtnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private elBtnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private elBtnModeFK = document.getElementById('btn-mode-fk') as HTMLButtonElement;
  private elBtnModeIK = document.getElementById('btn-mode-ik') as HTMLButtonElement;
  private elIKLockNote = document.getElementById('ik-lock-note')!;
  private elFKPanel = document.getElementById('fk-panel')!;
  private elIKPanel = document.getElementById('ik-panel')!;
  private elBtnElbow = document.getElementById('btn-elbow-toggle') as HTMLButtonElement;
  private elIKHint = document.getElementById('ik-hint-copy')!;
  private elIKSolvedAngles = document.getElementById('ik-solved-angles')!;

  private elSliderT1 = document.getElementById('slider-t1') as HTMLInputElement;
  private elSliderT2 = document.getElementById('slider-t2') as HTMLInputElement;
  private elSliderT3 = document.getElementById('slider-t3') as HTMLInputElement;
  private elValT1 = document.getElementById('val-t1')!;
  private elValT2 = document.getElementById('val-t2')!;
  private elValT3 = document.getElementById('val-t3')!;

  private elTeleTip = document.getElementById('tele-tip')!;
  private elTeleTarget = document.getElementById('tele-target')!;
  private elStatusStrip = document.getElementById('status-strip')!;

  private elTutBanner = document.getElementById('tutorial-banner')!;
  private elTutTag = document.getElementById('tut-step-tag')!;
  private elTutText = document.getElementById('tut-step-text')!;

  private elConceptModal = document.getElementById('concept-modal')!;
  private elConceptTabs = document.getElementById('concept-tabs')!;
  private elConceptBadge = document.getElementById('concept-badge')!;
  private elConceptTitle = document.getElementById('concept-title')!;
  private elConceptSummary = document.getElementById('concept-summary')!;
  private elConceptPlain = document.getElementById('concept-plain')!;
  private elConceptFormula = document.getElementById('concept-formula')!;
  private elConceptReal = document.getElementById('concept-realworld')!;
  private elConceptTip = document.getElementById('concept-tip')!;
  private elBtnConceptClose = document.getElementById('btn-concept-close') as HTMLButtonElement;

  private elResultModal = document.getElementById('result-modal')!;
  private elResBadge = document.getElementById('res-badge')!;
  private elResTitle = document.getElementById('res-title')!;
  private elResStars = document.getElementById('res-stars')!;
  private elResContext = document.getElementById('res-context')!;
  private elResBat = document.getElementById('res-bat')!;
  private elResTime = document.getElementById('res-time')!;
  private elResScore = document.getElementById('res-score')!;
  private elResTip = document.getElementById('res-tip')!;
  private elBtnResReplay = document.getElementById('btn-res-replay') as HTMLButtonElement;
  private elBtnResNext = document.getElementById('btn-res-next') as HTMLButtonElement;

  private elDock = document.getElementById('control-dock')!;

  constructor() {
    this.canvas = document.getElementById('cad-canvas') as HTMLCanvasElement;
    this.renderer = new CadRenderer(this.canvas);
    this.audio = new StudioAudio(false);

    this.bindUI();
    this.bindCanvasPointer();
    this.bindKeyboard();
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());

    this.registerWindowHandle();
    this.bootstrap();
  }

  private async bootstrap(): Promise<void> {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => {});
    }
    this.save = await loadStudioSave();
    this.audio.setMuted(this.save.muted);
    this.updateMuteButton();
    this.renderTitleLevelStrip();

    bindStudioAutoSave(() => ({ ...this.save }));

    // Adjust touch-friendly copy on coarse pointers
    if (window.matchMedia?.('(pointer: coarse)').matches) {
      this.elIKHint.textContent =
        'Tap or drag anywhere on the grid to guide the probe to exact (x, y) coordinates.';
    }

    this.lastFrameMs = performance.now();
    this.loop(this.lastFrameMs);
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isPortraitPhone = w <= 680 && h > w;
    const isShortLandscape = h <= 450 && w > h;

    let insets = { left: 16, top: 64, right: 16, bottom: 16 };
    if (this.screen !== 'title') {
      if (isPortraitPhone) {
        insets = { left: 10, top: 116, right: 10, bottom: Math.round(h * 0.36) };
      } else if (isShortLandscape) {
        insets = { left: 12, top: 46, right: 244, bottom: 10 };
      } else {
        const dockW = this.elDock.offsetWidth || (w <= 920 ? 234 : 268);
        insets = { left: 18, top: 68, right: dockW + 24, bottom: 18 };
      }
    }

    this.renderer.resize(w, h, insets);
  }

  private bindUI(): void {
    const unlock = () => {
      void this.audio.unlockAndStart();
    };

    this.elBtnStart.addEventListener('click', () => {
      unlock();
      this.audio.play('ui_click');
      this.startLevel(Math.min(this.save.unlockedLevel, LEVELS.length));
    });

    this.elBtnEnvelope.addEventListener('click', () => {
      unlock();
      this.audio.play('ui_click');
      this.showEnvelope = !this.showEnvelope;
      this.save.showEnvelope = this.showEnvelope;
      this.elBtnEnvelope.classList.toggle('active', this.showEnvelope);
    });

    this.elBtnConcepts.addEventListener('click', () => {
      unlock();
      this.audio.play('ui_click');
      this.openGlossary();
    });

    this.elBtnReset.addEventListener('click', () => {
      unlock();
      this.audio.play('ui_click');
      this.startLevel(this.level.id, true);
    });

    this.elBtnMute.addEventListener('click', () => {
      unlock();
      const muted = this.audio.toggleMute();
      this.save.muted = muted;
      this.updateMuteButton();
      void persistStudioSave(this.save);
    });

    this.elBtnModeFK.addEventListener('click', () => {
      unlock();
      this.audio.play('ui_click');
      this.setMode('fk');
    });

    this.elBtnModeIK.addEventListener('click', () => {
      unlock();
      if (!this.level.allowIK) return;
      this.audio.play('ik_snap');
      this.setMode('ik');
    });

    this.elBtnElbow.addEventListener('click', () => {
      unlock();
      this.toggleElbow();
    });

    const onSlider = (joint: 't1' | 't2' | 't3', input: HTMLInputElement) => {
      unlock();
      if (this.mode !== 'fk') this.setMode('fk');
      const deg = Number(input.value);
      this.targetAngles[joint] = deg * DEG2RAD;
      this.onManualJointInput();
      this.audio.play('servo_tick', { volume: 0.25, jitter: 0.08, minGapMs: 75 });
    };

    this.elSliderT1.addEventListener('input', () => onSlider('t1', this.elSliderT1));
    this.elSliderT2.addEventListener('input', () => onSlider('t2', this.elSliderT2));
    this.elSliderT3.addEventListener('input', () => onSlider('t3', this.elSliderT3));

    document.querySelectorAll<HTMLButtonElement>('.nudge-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        unlock();
        if (this.mode !== 'fk') this.setMode('fk');
        const joint = btn.dataset.joint as 't1' | 't2' | 't3';
        const delta = Number(btn.dataset.delta || 0);
        const curDeg = Math.round(this.targetAngles[joint] * RAD2DEG);
        const limit = joint === 't1' ? 180 : 165;
        const nextDeg = clamp(curDeg + delta, -limit, limit);
        this.targetAngles[joint] = nextDeg * DEG2RAD;
        this.syncSlidersFromTargets();
        this.onManualJointInput();
        this.audio.play('servo_tick', { volume: 0.32 });
      });
    });

    this.elBtnConceptClose.addEventListener('click', () => {
      unlock();
      this.audio.play('ui_click');
      this.dismissConcept();
    });

    this.elBtnResReplay.addEventListener('click', () => {
      unlock();
      this.audio.play('ui_click');
      this.elResultModal.classList.add('hidden');
      this.startLevel(this.level.id, true);
    });

    this.elBtnResNext.addEventListener('click', () => {
      unlock();
      this.audio.play('ui_click');
      this.elResultModal.classList.add('hidden');
      if (this.screen === 'gameover') {
        this.startLevel(this.level.id, true);
      } else {
        const nextId = this.level.id < LEVELS.length ? this.level.id + 1 : 1;
        this.startLevel(nextId);
      }
    });
  }

  private bindCanvasPointer(): void {
    const getLocalPos = (e: PointerEvent): Vec2 => {
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const hitTestJoint = (sp: Vec2): number => {
      const pose = computeFK(this.level.arm, this.angles);
      const hitRadius = 26;
      // Check tip, wrist, elbow in reverse order (outermost first)
      for (let j = 3; j >= 1; j--) {
        const jp = this.renderer.worldToScreen(pose.joints[j]);
        if (Math.hypot(sp.x - jp.x, sp.y - jp.y) <= hitRadius) {
          return j;
        }
      }
      return -1;
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      void this.audio.unlockAndStart();
      if (this.screen !== 'playing' || this.activeConceptId) return;

      const sp = getLocalPos(e);
      const wp = this.renderer.screenToWorld(sp.x, sp.y);

      if (this.mode === 'ik') {
        this.draggingJoint = 10;
        this.canvas.setPointerCapture(e.pointerId);
        this.setIKTarget(wp.x, wp.y);
        this.audio.play('ik_snap', { volume: 0.35, minGapMs: 120 });
      } else {
        const j = hitTestJoint(sp);
        if (j >= 1) {
          this.draggingJoint = j;
          this.canvas.setPointerCapture(e.pointerId);
          this.audio.play('servo_tick', { volume: 0.3 });
        }
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.screen !== 'playing' || this.activeConceptId) return;
      const sp = getLocalPos(e);
      const wp = this.renderer.screenToWorld(sp.x, sp.y);

      if (this.draggingJoint === -1) {
        this.hoveredJoint = this.mode === 'fk' ? hitTestJoint(sp) : -1;
        this.canvas.style.cursor =
          this.mode === 'ik'
            ? 'crosshair'
            : this.hoveredJoint >= 1
              ? 'grab'
              : 'default';
        return;
      }

      if (this.draggingJoint === 10 && this.mode === 'ik') {
        this.setIKTarget(wp.x, wp.y);
      } else if (this.draggingJoint >= 1 && this.draggingJoint <= 3) {
        this.canvas.style.cursor = 'grabbing';
        const pose = computeFK(this.level.arm, this.targetAngles);
        const parentIdx = this.draggingJoint - 1;
        const parent = pose.joints[parentIdx];
        const desiredWorldAngle = Math.atan2(wp.y - parent.y, wp.x - parent.x);

        if (this.draggingJoint === 1) {
          this.targetAngles.t1 = wrapAngle(desiredWorldAngle);
        } else if (this.draggingJoint === 2) {
          const rel = wrapAngle(desiredWorldAngle - this.targetAngles.t1);
          this.targetAngles.t2 = clamp(rel, -165 * DEG2RAD, 165 * DEG2RAD);
        } else if (this.draggingJoint === 3) {
          const rel = wrapAngle(
            desiredWorldAngle - (this.targetAngles.t1 + this.targetAngles.t2),
          );
          this.targetAngles.t3 = clamp(rel, -165 * DEG2RAD, 165 * DEG2RAD);
        }

        this.syncSlidersFromTargets();
        this.onManualJointInput();
        this.audio.play('servo_tick', { volume: 0.2, jitter: 0.08, minGapMs: 80 });
      }
    });

    const endDrag = () => {
      this.draggingJoint = -1;
      this.canvas.style.cursor = this.mode === 'ik' ? 'crosshair' : 'default';
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        void this.audio.unlockAndStart();
        this.startLevel(Math.min(this.save.unlockedLevel, LEVELS.length));
        return;
      }

      if (this.activeConceptId && (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ')) {
        e.preventDefault();
        this.dismissConcept();
        return;
      }

      if (this.screen !== 'playing') return;

      const stepRad = 4 * DEG2RAD;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (this.mode === 'fk') {
          this.targetAngles.t1 = wrapAngle(this.targetAngles.t1 + stepRad);
          this.syncSlidersFromTargets();
          this.onManualJointInput();
        } else if (this.ikTarget) {
          this.setIKTarget(this.ikTarget.x - 0.35, this.ikTarget.y);
        }
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (this.mode === 'fk') {
          this.targetAngles.t1 = wrapAngle(this.targetAngles.t1 - stepRad);
          this.syncSlidersFromTargets();
          this.onManualJointInput();
        } else if (this.ikTarget) {
          this.setIKTarget(this.ikTarget.x + 0.35, this.ikTarget.y);
        }
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (this.mode === 'fk') {
          this.targetAngles.t2 = clamp(this.targetAngles.t2 + stepRad, -165 * DEG2RAD, 165 * DEG2RAD);
          this.syncSlidersFromTargets();
          this.onManualJointInput();
        } else if (this.ikTarget) {
          this.setIKTarget(this.ikTarget.x, this.ikTarget.y + 0.35);
        }
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        if (this.mode === 'fk') {
          this.targetAngles.t2 = clamp(this.targetAngles.t2 - stepRad, -165 * DEG2RAD, 165 * DEG2RAD);
          this.syncSlidersFromTargets();
          this.onManualJointInput();
        } else if (this.ikTarget) {
          this.setIKTarget(this.ikTarget.x, this.ikTarget.y - 0.35);
        }
      } else if (e.key === 'q' || e.key === 'Q') {
        if (this.mode === 'fk') {
          this.targetAngles.t3 = clamp(this.targetAngles.t3 + stepRad, -165 * DEG2RAD, 165 * DEG2RAD);
          this.syncSlidersFromTargets();
          this.onManualJointInput();
        }
      } else if (e.key === 'e' || e.key === 'E') {
        if (this.mode === 'ik') {
          this.toggleElbow();
        } else {
          this.targetAngles.t3 = clamp(this.targetAngles.t3 - stepRad, -165 * DEG2RAD, 165 * DEG2RAD);
          this.syncSlidersFromTargets();
          this.onManualJointInput();
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        this.showEnvelope = !this.showEnvelope;
        this.elBtnEnvelope.classList.toggle('active', this.showEnvelope);
      } else if (e.key === 'r' || e.key === 'R') {
        this.startLevel(this.level.id, true);
      } else if (e.key === 'm' || e.key === 'M') {
        this.save.muted = this.audio.toggleMute();
        this.updateMuteButton();
      }
    });
  }

  private pollGamepad(dt: number): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad || this.screen !== 'playing' || this.activeConceptId) return;

    const dead = 0.2;
    const lx = Math.abs(pad.axes[0] || 0) > dead ? pad.axes[0] : 0;
    const ly = Math.abs(pad.axes[1] || 0) > dead ? pad.axes[1] : 0;
    const rx = Math.abs(pad.axes[2] || 0) > dead ? pad.axes[2] : 0;

    if (this.mode === 'fk') {
      if (lx || ly || rx) {
        this.targetAngles.t1 = wrapAngle(this.targetAngles.t1 - lx * 1.4 * dt);
        this.targetAngles.t2 = clamp(
          this.targetAngles.t2 - ly * 1.6 * dt,
          -165 * DEG2RAD,
          165 * DEG2RAD,
        );
        this.targetAngles.t3 = clamp(
          this.targetAngles.t3 - rx * 1.8 * dt,
          -165 * DEG2RAD,
          165 * DEG2RAD,
        );
        this.syncSlidersFromTargets();
        this.onManualJointInput();
      }
    } else if (this.ikTarget && (lx || ly)) {
      this.setIKTarget(this.ikTarget.x + lx * 4.5 * dt, this.ikTarget.y - ly * 4.5 * dt);
    }
  }

  private renderTitleLevelStrip(): void {
    this.elTitleLevels.innerHTML = '';
    for (const lvl of LEVELS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lvl-chip';
      const unlocked = lvl.id <= this.save.unlockedLevel;
      btn.disabled = !unlocked;
      const stars = this.save.starsByLevel[lvl.id] || 0;
      const starStr = unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒';
      btn.innerHTML = `<span>L${lvl.id}</span><span class="lvl-stars">${starStr}</span>`;
      btn.title = `${lvl.title}: ${lvl.subtitle}`;
      btn.addEventListener('click', () => {
        void this.audio.unlockAndStart();
        this.audio.play('ui_click');
        this.startLevel(lvl.id);
      });
      this.elTitleLevels.appendChild(btn);
    }
  }

  public startLevel(levelId: number, skipConceptPopups = false): void {
    const idx = clamp(levelId - 1, 0, LEVELS.length - 1);
    this.levelIndex = idx;
    this.level = LEVELS[idx];
    this.screen = 'playing';
    this.paused = false;

    const [d1, d2, d3] = this.level.initialAnglesDeg;
    this.angles = { t1: d1 * DEG2RAD, t2: d2 * DEG2RAD, t3: d3 * DEG2RAD };
    this.targetAngles = { ...this.angles };
    this.lastSafeAngles = { ...this.angles };
    this.prevVel = { t1: 0, t2: 0, t3: 0 };

    this.clearedIds.clear();
    this.lockProgress = 0;
    this.battery = 100;
    this.timeSec = 0;
    this.collisions = 0;
    this.singularitySec = 0;
    this.collisionFlash = 0;
    this.collisionSourceId = null;
    this.collisionCooldown = 0;
    this.trail = [];
    this.particles = [];
    this.elbowUp = true;

    this.showEnvelope = this.level.defaultShowEnvelope || this.save.showEnvelope;
    this.elBtnEnvelope.classList.toggle('active', this.showEnvelope);

    this.elBtnModeIK.disabled = !this.level.allowIK;
    this.elIKLockNote.textContent = this.level.allowIK ? 'Unlocked' : 'IK Lv.4+';
    this.elIKLockNote.style.color = this.level.allowIK ? '#2dd4bf' : '#64748b';

    this.setMode(this.level.defaultMode);
    this.syncSlidersFromTargets();

    // UI visibility
    this.elTitle.classList.add('hidden');
    this.elResultModal.classList.add('hidden');
    this.elHud.classList.remove('hidden');

    // Tutorial setup for Level 1
    this.tutorialStep = 0;
    this.tutorialMovedJoint = false;
    this.updateTutorialBanner();

    // Auto-trigger unseen concepts on Levels 2+ (Level 1 lets the interactive tutorial lead first)
    this.conceptQueue = [];
    if (!skipConceptPopups && !this.level.hasTutorial) {
      for (const cid of this.level.introConcepts) {
        if (!this.save.seenConcepts.includes(cid)) {
          this.conceptQueue.push(cid);
        }
      }
      if (this.conceptQueue.length > 0) {
        this.showNextQueuedConcept();
      }
    }

    this.handleResize();
    this.updateHUD();
  }

  public setMode(mode: ControlMode): void {
    if (mode === 'ik' && !this.level.allowIK) return;
    this.mode = mode;
    this.elBtnModeFK.classList.toggle('active', mode === 'fk');
    this.elBtnModeIK.classList.toggle('active', mode === 'ik');
    this.elFKPanel.classList.toggle('hidden', mode === 'ik');
    this.elIKPanel.classList.toggle('hidden', mode !== 'ik');

    if (mode === 'ik') {
      const pose = computeFK(this.level.arm, this.angles);
      this.ikTarget = { ...pose.endEffector };
      this.ikReachable = true;
      this.elBtnElbow.textContent = this.elbowUp
        ? 'Posture: Elbow-Up (E)'
        : 'Posture: Elbow-Down (E)';
    }
  }

  private toggleElbow(): void {
    this.elbowUp = !this.elbowUp;
    this.audio.play('ik_snap', { volume: 0.45 });
    this.elBtnElbow.textContent = this.elbowUp
      ? 'Posture: Elbow-Up (E)'
      : 'Posture: Elbow-Down (E)';
    if (this.mode === 'ik' && this.ikTarget) {
      this.setIKTarget(this.ikTarget.x, this.ikTarget.y);
    }
  }

  public setIKTarget(x: number, y: number): void {
    this.ikTarget = { x, y };
    const sol = solveIK3Link(this.level.arm, this.ikTarget, this.elbowUp);
    this.ikReachable = sol.reachable;
    this.targetAngles = { ...sol.angles };
    this.syncSlidersFromTargets();
  }

  private onManualJointInput(): void {
    if (this.level.hasTutorial && this.tutorialStep === 0 && !this.tutorialMovedJoint) {
      const [d1, d2, d3] = this.level.initialAnglesDeg;
      const moved =
        Math.abs(this.targetAngles.t1 * RAD2DEG - d1) >= 6 ||
        Math.abs(this.targetAngles.t2 * RAD2DEG - d2) >= 6 ||
        Math.abs(this.targetAngles.t3 * RAD2DEG - d3) >= 6;
      if (moved) {
        this.tutorialMovedJoint = true;
        this.tutorialStep = 1;
        this.updateTutorialBanner();
      }
    }
  }

  private updateTutorialBanner(): void {
    if (!this.level.hasTutorial || this.screen !== 'playing') {
      this.elTutBanner.classList.add('hidden');
      return;
    }

    this.elTutBanner.classList.remove('hidden');
    if (this.tutorialStep === 0) {
      this.elTutTag.textContent = 'GUIDED TUTORIAL · STEP 1 OF 3';
      this.elTutText.textContent =
        'Move θ1, θ2, or θ3 sliders — or drag any glowing joint hub on the grid — to steer your 3-DOF robotic arm.';
    } else if (this.tutorialStep === 1) {
      this.elTutTag.textContent = 'GUIDED TUTORIAL · STEP 2 OF 3';
      this.elTutText.textContent =
        'Guide the gripper tip onto glowing target PT-A (5.5, 4.5) and hold steady to lock on!';
    } else {
      this.elTutTag.textContent = 'GUIDED TUTORIAL · STEP 3 OF 3';
      this.elTutText.textContent =
        'Target PT-A locked! Now smoothly reach PT-B (-3.5, 5.5) while keeping your battery meter green.';
    }
  }

  private showNextQueuedConcept(): void {
    const next = this.conceptQueue.shift();
    if (!next) {
      this.activeConceptId = null;
      this.elConceptModal.classList.add('hidden');
      return;
    }
    this.isGlossaryMode = false;
    this.showConcept(next, false);
  }

  private openGlossary(): void {
    this.isGlossaryMode = true;
    const defaultId = this.level.introConcepts[0] || 'dof';
    this.showConcept(defaultId, true);
  }

  private showConcept(id: string, showTabs: boolean): void {
    const card = CONCEPTS[id];
    if (!card) return;
    this.activeConceptId = id;
    if (!this.save.seenConcepts.includes(id)) {
      this.save.seenConcepts.push(id);
      void persistStudioSave(this.save);
    }

    this.elConceptTabs.classList.toggle('hidden', !showTabs);
    if (showTabs) {
      this.elConceptTabs.innerHTML = '';
      for (const cid of CONCEPT_ORDER) {
        const c = CONCEPTS[cid];
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = `concept-tab${cid === id ? ' active' : ''}`;
        tab.textContent = c.badge;
        tab.addEventListener('click', () => {
          this.audio.play('ui_click');
          this.showConcept(cid, true);
        });
        this.elConceptTabs.appendChild(tab);
      }
    }

    this.elConceptBadge.textContent = card.badge;
    this.elConceptTitle.textContent = card.title;
    this.elConceptSummary.textContent = card.summary;
    this.elConceptPlain.textContent = card.plainLanguage;
    this.elConceptFormula.textContent = card.formulaHint;
    this.elConceptReal.innerHTML = `<strong>Real-World Engineering:</strong> ${card.realWorld}`;
    this.elConceptTip.innerHTML = `<strong>Try This:</strong> ${card.tryTip}`;
    this.elBtnConceptClose.textContent = showTabs
      ? 'BACK TO STUDIO'
      : this.conceptQueue.length > 0
        ? 'NEXT CONCEPT'
        : 'GOT IT';

    this.elConceptModal.classList.remove('hidden');
  }

  public dismissConcept(): void {
    if (!this.activeConceptId) return;
    if (this.isGlossaryMode) {
      this.activeConceptId = null;
      this.elConceptModal.classList.add('hidden');
      return;
    }
    this.showNextQueuedConcept();
  }

  private syncSlidersFromTargets(): void {
    const d1 = Math.round(this.targetAngles.t1 * RAD2DEG);
    const d2 = Math.round(this.targetAngles.t2 * RAD2DEG);
    const d3 = Math.round(this.targetAngles.t3 * RAD2DEG);
    this.elSliderT1.value = String(d1);
    this.elSliderT2.value = String(d2);
    this.elSliderT3.value = String(d3);
    this.elValT1.textContent = `${d1}°`;
    this.elValT2.textContent = `${d2}°`;
    this.elValT3.textContent = `${d3}°`;
    this.elIKSolvedAngles.textContent = `θ1 ${d1}° · θ2 ${d2}° · θ3 ${d3}°`;
  }

  private updateMuteButton(): void {
    const m = this.audio.isMuted();
    this.elBtnMute.textContent = m ? 'Audio: OFF' : 'Audio: ON';
    this.elBtnMute.classList.toggle('active', !m);
  }

  private spawnParticles(worldPos: Vec2, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 1.2 + Math.random() * 2.6;
      this.particles.push({
        x: worldPos.x,
        y: worldPos.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        color,
        size: 2.2 + Math.random() * 2.2,
      });
    }
  }

  private getActiveWaypointIndex(): number {
    for (let i = 0; i < this.level.waypoints.length; i++) {
      if (!this.clearedIds.has(this.level.waypoints[i].id)) return i;
    }
    return -1;
  }

  public step(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    this.animTime += clampedDt;

    // Title screen live CAD animation
    if (this.screen === 'title') {
      const t = this.animTime;
      const target: Vec2 = {
        x: Math.cos(t * 0.55) * 5.6 + Math.sin(t * 1.1) * 1.4,
        y: Math.sin(t * 0.72) * 5.2,
      };
      const sol = solveIK3Link(LEVELS[0].arm, target, true);
      this.angles.t1 = wrapAngle(this.angles.t1 + angleDiff(sol.angles.t1, this.angles.t1) * clampedDt * 3.5);
      this.angles.t2 = wrapAngle(this.angles.t2 + angleDiff(sol.angles.t2, this.angles.t2) * clampedDt * 3.5);
      this.angles.t3 = wrapAngle(this.angles.t3 + angleDiff(sol.angles.t3, this.angles.t3) * clampedDt * 3.5);
      const pose = computeFK(LEVELS[0].arm, this.angles);
      this.trail.push({ x: pose.endEffector.x, y: pose.endEffector.y, age: 0, stress: 0 });
      this.updateEffects(clampedDt);
      return;
    }

    if (this.screen !== 'playing' || this.activeConceptId) {
      this.updateEffects(clampedDt);
      return;
    }

    this.pollGamepad(clampedDt);
    this.timeSec += clampedDt;
    if (this.collisionCooldown > 0) this.collisionCooldown -= clampedDt;
    if (this.warningSoundCooldown > 0) this.warningSoundCooldown -= clampedDt;

    // Smooth servo tracking toward targetAngles
    const maxSpeed = this.mode === 'ik' ? 3.2 : 4.2; // rad/s
    const d1 = angleDiff(this.targetAngles.t1, this.angles.t1);
    const d2 = angleDiff(this.targetAngles.t2, this.angles.t2);
    const d3 = angleDiff(this.targetAngles.t3, this.angles.t3);

    const k = 10.5;
    const v1 = clamp(d1 * k, -maxSpeed, maxSpeed);
    const v2 = clamp(d2 * k, -maxSpeed, maxSpeed);
    const v3 = clamp(d3 * k, -maxSpeed, maxSpeed);

    const nextAngles: JointAngles = {
      t1: wrapAngle(this.angles.t1 + v1 * clampedDt),
      t2: clamp(this.angles.t2 + v2 * clampedDt, -165 * DEG2RAD, 165 * DEG2RAD),
      t3: clamp(this.angles.t3 + v3 * clampedDt, -165 * DEG2RAD, 165 * DEG2RAD),
    };

    // Compute energy drain: smooth travel is cheap; jerky acceleration costs more
    const totalSpeed = Math.abs(v1) + Math.abs(v2) + Math.abs(v3);
    const jerk =
      Math.abs(v1 - this.prevVel.t1) +
      Math.abs(v2 - this.prevVel.t2) +
      Math.abs(v3 - this.prevVel.t3);
    this.prevVel = { t1: v1, t2: v2, t3: v3 };

    const travelDrain = totalSpeed * clampedDt * 0.42;
    const jerkDrain = Math.max(0, jerk - 0.35) * 0.28;
    const motionStress = clamp(jerk / 3.2, 0, 1);

    // Check collisions before committing angles
    const nextPose = computeFK(this.level.arm, nextAngles);
    const hit = checkArmCollisions(
      nextPose,
      this.level.obstacles,
      this.level.lasers,
      this.timeSec,
    );

    if (hit.hit) {
      // Bounce/hold at safe pose & apply penalty with cooldown
      this.collisionFlash = 1.0;
      this.collisionSourceId = hit.sourceId;
      if (this.collisionCooldown <= 0) {
        this.collisions += 1;
        this.battery = Math.max(0, this.battery - 12);
        this.collisionCooldown = 0.85;
        this.audio.play('collision_hit', { volume: 0.7 });
        navigator.vibrate?.(30);
        if (hit.point) {
          this.spawnParticles(hit.point, '#fb7185', 14);
        }
        // Revert target slightly back to safe pose so arm doesn't keep grinding
        this.angles = { ...this.lastSafeAngles };
        this.targetAngles = { ...this.lastSafeAngles };
        if (this.mode === 'ik') {
          const safePose = computeFK(this.level.arm, this.lastSafeAngles);
          this.ikTarget = { ...safePose.endEffector };
        }
        this.syncSlidersFromTargets();
      }
    } else {
      this.angles = nextAngles;
      this.lastSafeAngles = { ...nextAngles };
      this.battery = Math.max(0, this.battery - travelDrain - jerkDrain);
    }

    const pose = computeFK(this.level.arm, this.angles);
    const sing = computeSingularity(this.level.arm, this.angles, pose);

    // Singularity penalty & audio cue
    if (sing.isWarning) {
      this.singularitySec += clampedDt;
      const singDrain = (sing.isCritical ? 3.8 : 1.6) * clampedDt;
      this.battery = Math.max(0, this.battery - singDrain);
      if (this.warningSoundCooldown <= 0) {
        this.audio.play('warning_buzz', { volume: 0.4 });
        this.warningSoundCooldown = 1.6;
      }
    }

    // Add motion trail sample when tip moves
    const lastTrail = this.trail[this.trail.length - 1];
    if (
      !lastTrail ||
      Math.hypot(pose.endEffector.x - lastTrail.x, pose.endEffector.y - lastTrail.y) > 0.08
    ) {
      this.trail.push({
        x: pose.endEffector.x,
        y: pose.endEffector.y,
        age: 0,
        stress: Math.max(motionStress, sing.isWarning ? 0.8 : 0),
      });
      if (this.trail.length > 90) this.trail.shift();
    }

    // Waypoint lock-on check
    const activeIdx = this.getActiveWaypointIndex();
    if (activeIdx >= 0) {
      const wp = this.level.waypoints[activeIdx];
      const d = dist(pose.endEffector, wp);
      if (d <= wp.radius) {
        if (this.lockProgress === 0) {
          this.audio.play('target_lock', { volume: 0.45 });
        }
        this.lockProgress = Math.min(1, this.lockProgress + clampedDt / 0.42);
        if (this.lockProgress >= 1) {
          this.clearedIds.add(wp.id);
          this.lockProgress = 0;
          this.score += 250;
          this.audio.play('waypoint_clear', { volume: 0.72 });
          navigator.vibrate?.(18);
          this.spawnParticles({ x: wp.x, y: wp.y }, '#34d399', 18);

          // Advance Level 1 tutorial & show Forward Kinematics concept after PT-A!
          if (this.level.hasTutorial && this.clearedIds.size === 1) {
            this.tutorialStep = 2;
            this.updateTutorialBanner();
            if (!this.save.seenConcepts.includes('fk')) {
              this.conceptQueue.push('dof', 'fk');
              this.showNextQueuedConcept();
            }
          }

          if (this.clearedIds.size >= this.level.waypoints.length) {
            this.finishLevel();
          }
        }
      } else {
        this.lockProgress = Math.max(0, this.lockProgress - clampedDt * 2.4);
      }
    }

    // Battery depletion -> Game Over
    if (this.battery <= 0 && this.screen === 'playing') {
      this.triggerGameOver();
    }

    this.updateEffects(clampedDt);
    this.updateHUD(pose, sing);
  }

  private updateEffects(dt: number): void {
    if (this.collisionFlash > 0) {
      this.collisionFlash = Math.max(0, this.collisionFlash - dt * 2.8);
    }
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].age += dt;
      if (this.trail[i].age > 2.2) this.trail.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  private finishLevel(): void {
    this.screen = 'level_complete';
    this.audio.play('medal_fanfare', { volume: 0.8 });

    // Calculate 1-3 precision stars:
    // Star 1: Mission completed
    // Star 2: Energy efficiency & clean path (battery >= threshold & collisions <= max)
    // Star 3: Fast & smooth (time <= parTime & zero collisions & battery >= threshold)
    let stars = 1;
    if (
      this.battery >= this.level.minBatteryForStar &&
      this.collisions <= this.level.maxCollisionsForStar
    ) {
      stars = 2;
      if (this.timeSec <= this.level.parTimeSec) {
        stars = 3;
      }
    }

    const levelScore = Math.round(
      this.clearedIds.size * 250 +
        this.battery * 8 +
        Math.max(0, this.level.parTimeSec - this.timeSec) * 12 -
        this.collisions * 120,
    );
    this.score = Math.max(100, levelScore);

    // Persist progress
    const prevStars = this.save.starsByLevel[this.level.id] || 0;
    this.save.starsByLevel[this.level.id] = Math.max(prevStars, stars);
    const prevBest = this.save.bestScoreByLevel[this.level.id] || 0;
    this.save.bestScoreByLevel[this.level.id] = Math.max(prevBest, this.score);
    if (this.level.id >= this.save.unlockedLevel && this.level.id < LEVELS.length) {
      this.save.unlockedLevel = this.level.id + 1;
    }
    void persistStudioSave(this.save);
    this.renderTitleLevelStrip();

    // Populate result modal
    this.elResBadge.textContent =
      this.level.id === LEVELS.length ? 'STUDIO MASTERED' : `MISSION ${this.level.id} COMPLETE`;
    this.elResTitle.textContent = this.level.title;
    this.elResStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    this.elResContext.textContent = this.level.realWorldContext;
    this.elResBat.textContent = `${Math.round(this.battery)}%`;
    this.elResTime.textContent = `${this.timeSec.toFixed(1)}s`;
    this.elResScore.textContent = String(this.score);

    const tip =
      stars === 3
        ? 'Outstanding precision! Smooth, collision-free motion kept servo power consumption minimal.'
        : this.collisions > 0
          ? 'Tip for 3 Stars: Avoid fixtures and active laser sweeps to prevent collision battery penalties.'
          : this.battery < this.level.minBatteryForStar
            ? 'Tip for 3 Stars: Glide in calm, direct arcs and keep a slight bend in θ2 to avoid singularity drain.'
            : `Tip for 3 Stars: Finish under ${this.level.parTimeSec}s while keeping battery above ${this.level.minBatteryForStar}%.`;
    this.elResTip.textContent = tip;

    this.elBtnResNext.textContent =
      this.level.id < LEVELS.length ? 'NEXT MISSION' : 'REPLAY FROM LVL 1';
    this.elTutBanner.classList.add('hidden');
    this.elResultModal.classList.remove('hidden');
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    this.audio.play('warning_buzz', { volume: 0.7 });
    this.elResBadge.textContent = 'BATTERY DEPLETED';
    this.elResTitle.textContent = `${this.level.title} — Power Exhausted`;
    this.elResStars.textContent = '☆☆☆';
    this.elResContext.textContent =
      'Jerky reversals, collisions, and holding inside singularity zones drain servo batteries quickly.';
    this.elResBat.textContent = '0%';
    this.elResTime.textContent = `${this.timeSec.toFixed(1)}s`;
    this.elResScore.textContent = String(this.score);
    this.elResTip.textContent =
      'Engineering Tip: Plan a smooth route around obstacles and keep the elbow slightly bent to conserve power.';
    this.elBtnResNext.textContent = 'RETRY MISSION';
    this.elTutBanner.classList.add('hidden');
    this.elResultModal.classList.remove('hidden');
  }

  private updateHUD(
    pose = computeFK(this.level.arm, this.angles),
    sing = computeSingularity(this.level.arm, this.angles, pose),
  ): void {
    this.elHudLevel.textContent = `LVL ${this.level.id}/${LEVELS.length} · ${this.level.title}`;
    this.elHudSub.textContent = this.level.subtitle;
    this.elHudTargets.textContent = `${this.clearedIds.size}/${this.level.waypoints.length}`;

    const bat = Math.round(this.battery);
    this.elHudBatPct.textContent = `${bat}%`;
    this.elHudBatFill.style.width = `${bat}%`;
    this.elHudBatFill.classList.toggle('warn', bat < 55 && bat >= 25);
    this.elHudBatFill.classList.toggle('crit', bat < 25);

    this.elHudTime.textContent = `${this.timeSec.toFixed(1)}s`;
    this.elTeleTip.textContent = `(${pose.endEffector.x.toFixed(1)}, ${pose.endEffector.y.toFixed(1)})`;

    const activeIdx = this.getActiveWaypointIndex();
    if (activeIdx >= 0) {
      const wp = this.level.waypoints[activeIdx];
      this.elTeleTarget.textContent = `(${wp.x.toFixed(1)}, ${wp.y.toFixed(1)})`;
    } else {
      this.elTeleTarget.textContent = 'ALL LOCKED';
    }

    if (this.collisionFlash > 0.15) {
      this.elStatusStrip.textContent = 'COLLISION DETECTED · -12% BAT';
      this.elStatusStrip.className = 'status-strip danger';
    } else if (sing.isCritical) {
      this.elStatusStrip.textContent = 'SINGULARITY LOCK · Bend Elbow';
      this.elStatusStrip.className = 'status-strip danger';
    } else if (sing.isWarning) {
      this.elStatusStrip.textContent = 'Singularity Warning · Extra Drain';
      this.elStatusStrip.className = 'status-strip warn';
    } else if (this.lockProgress > 0.05) {
      this.elStatusStrip.textContent = `Locking Target… ${Math.round(this.lockProgress * 100)}%`;
      this.elStatusStrip.className = 'status-strip';
    } else {
      this.elStatusStrip.textContent = 'Nominal · Smooth Control';
      this.elStatusStrip.className = 'status-strip';
    }
  }

  private draw(): void {
    const activeLevel = this.screen === 'title' ? LEVELS[0] : this.level;
    const pose = computeFK(activeLevel.arm, this.angles);
    const sing = computeSingularity(activeLevel.arm, this.angles, pose);

    this.renderer.render({
      arm: activeLevel.arm,
      angles: this.angles,
      pose,
      singularity: sing,
      mode: this.mode,
      elbowUp: this.elbowUp,
      showEnvelope: this.screen === 'title' ? true : this.showEnvelope,
      waypoints: this.screen === 'title' ? [] : activeLevel.waypoints,
      clearedIds: this.clearedIds,
      activeWaypointIndex: this.screen === 'title' ? -1 : this.getActiveWaypointIndex(),
      lockProgress: this.lockProgress,
      obstacles: this.screen === 'title' ? [] : activeLevel.obstacles,
      lasers: this.screen === 'title' ? [] : activeLevel.lasers,
      ikTarget: this.ikTarget,
      ikReachable: this.ikReachable,
      trail: this.trail,
      particles: this.particles,
      hoveredJoint: this.hoveredJoint,
      draggingJoint: this.draggingJoint,
      collisionFlash: this.collisionFlash,
      collisionSourceId: this.collisionSourceId,
      timeSec: this.screen === 'title' ? this.animTime : this.timeSec,
      isTitleDemo: this.screen === 'title',
    });
  }

  private loop = (nowMs: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;
    this.step(dt);
    this.draw();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private getSnapshot(): GameStateSnapshot {
    const pose = computeFK(this.level.arm, this.angles);
    const sing = computeSingularity(this.level.arm, this.angles, pose);
    return {
      screen: this.screen,
      levelId: this.level.id,
      levelTitle: this.level.title,
      mode: this.mode,
      elbowUp: this.elbowUp,
      score: this.score,
      lives: Math.max(0, Math.ceil(this.battery / 20)),
      battery: Math.round(this.battery * 10) / 10,
      timeSec: Math.round(this.timeSec * 100) / 100,
      waypointsCleared: this.clearedIds.size,
      waypointsTotal: this.level.waypoints.length,
      collisions: this.collisions,
      singularitySeverity: Math.round(sing.severity * 100) / 100,
      showEnvelope: this.showEnvelope,
      tutorialStep: this.tutorialStep,
      activeConceptId: this.activeConceptId,
      player: {
        x: Math.round(pose.endEffector.x * 100) / 100,
        y: Math.round(pose.endEffector.y * 100) / 100,
        t1Deg: Math.round(this.angles.t1 * RAD2DEG),
        t2Deg: Math.round(this.angles.t2 * RAD2DEG),
        t3Deg: Math.round(this.angles.t3 * RAD2DEG),
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state() {
        return self.getSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
        self.draw();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      startLevel(levelId: number) {
        self.startLevel(levelId);
        self.draw();
      },
      setAnglesDeg(t1: number, t2: number, t3: number) {
        self.targetAngles = {
          t1: t1 * DEG2RAD,
          t2: t2 * DEG2RAD,
          t3: t3 * DEG2RAD,
        };
        self.syncSlidersFromTargets();
        self.onManualJointInput();
      },
      setMode(mode: ControlMode) {
        self.setMode(mode);
      },
      setIKTarget(x: number, y: number) {
        self.setIKTarget(x, y);
      },
      dismissConcept() {
        self.dismissConcept();
      },
    };
    window.game = handle;
  }
}

new ServoReachStudio();
