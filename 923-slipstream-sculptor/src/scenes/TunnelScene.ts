import Phaser from 'phaser';
import { CHALLENGES, getChallengeById } from '../data/challenges';
import {
  clampControlPoint,
  evaluateAerodynamics,
  inverseRotatePointAoA,
  rotatePointAoA,
  sampleClosedSpline,
} from '../sim/aerodynamics';
import { SmokeBounds, SmokeSystem } from '../sim/smokeSystem';
import { AeroMetrics, ChallengeConfig, ControlPoint, FlowState, Point2D, ScreenMode, StageId } from '../types';

export interface TunnelAudioHooks {
  onFirstGesture: () => void;
  onLaminarChime: () => void;
  onStallWhoosh: () => void;
  onGustWarning: () => void;
  onStageClear: () => void;
  onUiClick: () => void;
}

export interface TunnelUiHooks {
  onSceneReady: () => void;
  onTelemetry: (
    challenge: ChallengeConfig,
    metrics: AeroMetrics,
    timeRemaining: number,
    aoaDeg: number,
    gustDeg: number,
    speedMs: number,
    holdProgress: number
  ) => void;
  onTutorialStep: (stepIndex: number | null) => void;
  onStageEnd: (won: boolean, challenge: ChallengeConfig, metrics: AeroMetrics, timeRemaining: number, scoreEarned: number) => void;
}

function lerpColor(hexA: number, hexB: number, t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const rA = (hexA >> 16) & 0xff;
  const gA = (hexA >> 8) & 0xff;
  const bA = hexA & 0xff;
  const rB = (hexB >> 16) & 0xff;
  const gB = (hexB >> 8) & 0xff;
  const bB = hexB & 0xff;
  const r = Math.round(rA + (rB - rA) * c);
  const g = Math.round(gA + (gB - gA) * c);
  const b = Math.round(bA + (bB - bA) * c);
  return (r << 16) | (g << 8) | b;
}

export class TunnelScene extends Phaser.Scene {
  public screenMode: ScreenMode = 'title';
  public challenge: ChallengeConfig = CHALLENGES[0];
  public controlPoints: ControlPoint[] = [];
  public aoaDeg = 0;
  public airspeedMs = 28;
  public gustDeg = 0;
  public timeRemaining = 75;
  public holdProgress = 0;
  public score = 0;
  public lives = 3;
  public metrics: AeroMetrics;

  private audioHooks!: TunnelAudioHooks;
  private uiHooks!: TunnelUiHooks;

  private bgImage?: Phaser.GameObjects.Image;
  private nozzleSprite?: Phaser.GameObjects.Image;
  private exhaustSprite?: Phaser.GameObjects.Image;
  private gridGraphics?: Phaser.GameObjects.Graphics;
  private smokeGraphics?: Phaser.GameObjects.Graphics;
  private bodyGraphics?: Phaser.GameObjects.Graphics;
  private handleGraphics?: Phaser.GameObjects.Graphics;
  private vectorLabels: { lift?: Phaser.GameObjects.Text; drag?: Phaser.GameObjects.Text; keepOut?: Phaser.GameObjects.Text } = {};

  private smokeSystem = new SmokeSystem();
  private bounds: SmokeBounds = {
    leftX: 80,
    rightX: 1200,
    centerX: 640,
    centerY: 360,
    halfHeight: 220,
    bodyScale: 170,
  };

  private draggingIndex = -1;
  private selectedHandleIndex = 0;
  private simPaused = false;
  private modalPaused = false;

  private prevFlowState: FlowState = 'turbulent';
  private chimeCooldown = 0;
  private stallCooldown = 0;
  private gustTimer = 0;
  private gustActiveTime = 0;
  private gustTargetDeg = 0;
  private gustSign = 1;

  // Interactive tutorial state (Stage 1)
  private tutorialActive = false;
  private tutorialStep = 0;
  private hasDraggedHandle = false;

  // Gamepad polling state
  private gpPrevLB = false;
  private gpPrevRB = false;

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'TunnelScene' });
    this.controlPoints = CHALLENGES[0].initialPoints.map((p) => ({ ...p }));
    this.metrics = evaluateAerodynamics(this.controlPoints, 0, 0, 28, CHALLENGES[0]);
  }

  public setHooks(audioHooks: TunnelAudioHooks, uiHooks: TunnelUiHooks): void {
    this.audioHooks = audioHooks;
    this.uiHooks = uiHooks;
  }

  public preload(): void {
    this.load.image('wind_tunnel_bg', 'assets/backgrounds/wind_tunnel_bg.png');
    this.load.image('smoke_nozzle', 'assets/sprites/smoke_nozzle_array.png');
    this.load.image('exhaust_turbine', 'assets/sprites/exhaust_turbine.png');
  }

  public create(): void {
    // Reset per-run flags cleanly
    this.draggingIndex = -1;
    this.simPaused = false;
    this.modalPaused = false;

    this.bgImage = this.add.image(0, 0, 'wind_tunnel_bg').setOrigin(0.5, 0.5).setDepth(0);
    this.gridGraphics = this.add.graphics().setDepth(1);
    this.nozzleSprite = this.add.image(0, 0, 'smoke_nozzle').setOrigin(0.5, 0.5).setDepth(2);
    this.exhaustSprite = this.add.image(0, 0, 'exhaust_turbine').setOrigin(0.5, 0.5).setDepth(2);

    this.smokeGraphics = this.add.graphics().setDepth(3);
    this.bodyGraphics = this.add.graphics().setDepth(4);
    this.handleGraphics = this.add.graphics().setDepth(5);

    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: "'Space Mono', monospace",
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#00F0FF',
      stroke: '#040B1A',
      strokeThickness: 3,
    };
    this.vectorLabels.lift = this.add.text(0, 0, 'LIFT', labelStyle).setOrigin(0.5).setDepth(6).setVisible(false);
    this.vectorLabels.drag = this.add
      .text(0, 0, 'DRAG', { ...labelStyle, color: '#FF4B72' })
      .setOrigin(0.5)
      .setDepth(6)
      .setVisible(false);
    this.vectorLabels.keepOut = this.add
      .text(0, 0, 'RIDER HEAD', {
        fontFamily: "'Space Mono', monospace",
        fontSize: '10px',
        color: '#9AB8DB',
      })
      .setOrigin(0.5)
      .setDepth(6)
      .setVisible(false);

    // Load animated title demo shape (sleek teardrop gently breathing in wind tunnel)
    this.loadStageConfig('teardrop', true);
    this.screenMode = 'title';

    this.layoutViewport(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutViewport(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    // Pointer / Touch drag on spline control handles
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.audioHooks?.onFirstGesture();
      if (this.screenMode !== 'playing' || this.modalPaused) return;
      const idx = this.findNearestHandle(pointer.x, pointer.y);
      if (idx !== -1) {
        this.draggingIndex = idx;
        this.selectedHandleIndex = idx;
        this.audioHooks?.onUiClick();
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.draggingIndex === -1 || this.screenMode !== 'playing' || this.modalPaused) return;
      this.moveHandleToWorld(this.draggingIndex, pointer.x, pointer.y);
    });

    this.input.on('pointerup', () => {
      this.draggingIndex = -1;
    });

    this.input.on('pointerupoutside', () => {
      this.draggingIndex = -1;
    });

    // Keyboard controls (WASD / Arrows sculpt selected handle, Tab cycles handle, Q/E adjusts AoA, R resets)
    this.input.keyboard?.on('keydown-R', () => {
      if (this.screenMode === 'playing' && !this.modalPaused) {
        this.resetCurrentShape();
      }
    });
    this.input.keyboard?.on('keydown-TAB', (ev: KeyboardEvent) => {
      if (this.screenMode !== 'playing' || this.modalPaused) return;
      ev.preventDefault();
      this.selectedHandleIndex = (this.selectedHandleIndex + 1) % this.controlPoints.length;
      this.audioHooks?.onUiClick();
    });
    const nudgeHandle = (dx: number, dy: number) => {
      if (this.screenMode !== 'playing' || this.modalPaused) return;
      const pt = this.controlPoints[this.selectedHandleIndex];
      if (!pt) return;
      clampControlPoint(pt, pt.x + dx, pt.y + dy, this.challenge.keepOutZone);
      this.hasDraggedHandle = true;
      this.recomputeMetrics();
    };
    this.input.keyboard?.on('keydown-LEFT', () => nudgeHandle(-0.07, 0));
    this.input.keyboard?.on('keydown-RIGHT', () => nudgeHandle(0.07, 0));
    this.input.keyboard?.on('keydown-UP', () => nudgeHandle(0, -0.07));
    this.input.keyboard?.on('keydown-DOWN', () => nudgeHandle(0, 0.07));
    this.input.keyboard?.on('keydown-A', () => nudgeHandle(-0.07, 0));
    this.input.keyboard?.on('keydown-D', () => nudgeHandle(0.07, 0));
    this.input.keyboard?.on('keydown-W', () => nudgeHandle(0, -0.07));
    this.input.keyboard?.on('keydown-S', () => nudgeHandle(0, 0.07));
    this.input.keyboard?.on('keydown-E', () => this.nudgeAoA(1.0));
    this.input.keyboard?.on('keydown-Q', () => this.nudgeAoA(-1.0));

    this.uiHooks?.onSceneReady();
  }

  private layoutViewport(w: number, h: number): void {
    const safeW = Math.max(320, w);
    const safeH = Math.max(240, h);

    if (this.bgImage) {
      const scaleX = safeW / this.bgImage.width;
      const scaleY = safeH / this.bgImage.height;
      const coverScale = Math.max(scaleX, scaleY);
      this.bgImage.setPosition(safeW * 0.5, safeH * 0.5).setScale(coverScale).setTint(0xcde2ff);
    }

    const isPortrait = safeH > safeW * 1.05;
    const isShort = safeH < 460;

    // Chamber center & body scale sized cleanly inside the HUD safe margins
    const centerY = isShort ? safeH * 0.5 : safeH * 0.49;
    const centerX = safeW * 0.48;
    const bodyScale = isPortrait
      ? Math.min(safeW * 0.34, safeH * 0.2)
      : Math.min(safeW * 0.165, safeH * 0.27, 195);

    const nozzleMargin = isPortrait ? 20 : Math.min(54, safeW * 0.045);
    const nozzleHeight = Math.min(safeH * (isShort ? 0.54 : 0.62), 410);

    if (this.nozzleSprite) {
      const s = nozzleHeight / 512;
      this.nozzleSprite.setPosition(nozzleMargin, centerY).setScale(s);
    }
    if (this.exhaustSprite) {
      const s = nozzleHeight / 512;
      this.exhaustSprite.setPosition(safeW - nozzleMargin, centerY).setScale(s);
    }

    this.bounds = {
      leftX: nozzleMargin + (isPortrait ? 14 : 28),
      rightX: safeW - nozzleMargin - (isPortrait ? 14 : 24),
      centerX,
      centerY,
      halfHeight: Math.min(safeH * (isShort ? 0.26 : 0.3), bodyScale * 1.38),
      bodyScale,
    };

    this.drawChamberGrid(safeW, safeH);
  }

  private drawChamberGrid(w: number, h: number): void {
    if (!this.gridGraphics) return;
    const g = this.gridGraphics;
    g.clear();

    // Subtle dark cobalt glass overlay so glowing cyan & crimson streamlines always pop cleanly
    g.fillStyle(0x061024, 0.44);
    g.fillRect(0, 0, w, h);

    // Subtle measurement blueprint grid inside the test chamber
    const step = Math.max(44, Math.round(this.bounds.bodyScale * 0.35));
    g.lineStyle(1, 0x265ca8, 0.16);
    for (let x = this.bounds.centerX % step; x < w; x += step) {
      g.beginPath();
      g.moveTo(x, this.bounds.centerY - this.bounds.halfHeight - 24);
      g.lineTo(x, this.bounds.centerY + this.bounds.halfHeight + 24);
      g.strokePath();
    }
    for (let y = this.bounds.centerY % step; y < h; y += step) {
      if (y < this.bounds.centerY - this.bounds.halfHeight - 28 || y > this.bounds.centerY + this.bounds.halfHeight + 28) {
        continue;
      }
      g.beginPath();
      g.moveTo(this.bounds.leftX, y);
      g.lineTo(this.bounds.rightX, y);
      g.strokePath();
    }

    // Centerline axis tick
    g.lineStyle(1, 0x00f0ff, 0.16);
    g.beginPath();
    g.moveTo(this.bounds.leftX, this.bounds.centerY);
    g.lineTo(this.bounds.rightX, this.bounds.centerY);
    g.strokePath();
  }

  public loadStageConfig(stageId: StageId, demoOptimal = false): void {
    this.challenge = getChallengeById(stageId);
    this.controlPoints = this.challenge.initialPoints.map((p, idx) => {
      if (demoOptimal && this.challenge.optimalPoints[idx]) {
        return { ...p, x: this.challenge.optimalPoints[idx].x, y: this.challenge.optimalPoints[idx].y };
      }
      return { ...p };
    });
    this.aoaDeg = demoOptimal ? this.challenge.optimalAoA : this.challenge.initialAoA;
    this.airspeedMs = this.challenge.airspeedMs;
    this.gustDeg = 0;
    this.gustTimer = this.challenge.enableGusts ? 4.5 : 0;
    this.gustActiveTime = 0;
    this.gustTargetDeg = 0;
    this.timeRemaining = this.challenge.timeLimitSec;
    this.holdProgress = 0;
    this.draggingIndex = -1;
    this.selectedHandleIndex = 0;
    this.smokeSystem.reset();

    this.metrics = evaluateAerodynamics(this.controlPoints, this.aoaDeg, this.gustDeg, this.airspeedMs, this.challenge);
    this.prevFlowState = this.metrics.flowState;

    // Interactive tutorial on Stage 1
    this.tutorialActive = !demoOptimal && stageId === 'teardrop';
    this.tutorialStep = 0;
    this.hasDraggedHandle = false;
    this.uiHooks?.onTutorialStep(this.tutorialActive ? 0 : null);
  }

  public startStage(stageId: StageId, pauseForConcept: boolean): void {
    this.loadStageConfig(stageId, false);
    this.screenMode = pauseForConcept ? 'concept' : 'playing';
    this.modalPaused = pauseForConcept;
  }

  public resetCurrentShape(): void {
    this.controlPoints = this.challenge.initialPoints.map((p) => ({ ...p }));
    this.aoaDeg = this.challenge.initialAoA;
    this.holdProgress = 0;
    this.recomputeMetrics();
  }

  public applyOptimalShape(): void {
    this.controlPoints.forEach((p, idx) => {
      const opt = this.challenge.optimalPoints[idx];
      if (opt) {
        p.x = opt.x;
        p.y = opt.y;
      }
    });
    this.aoaDeg = this.challenge.optimalAoA;
    this.hasDraggedHandle = true;
    this.recomputeMetrics();
  }

  public setAoA(deg: number): void {
    if (!this.challenge.allowAoA) return;
    this.aoaDeg = Math.max(-4, Math.min(22, deg));
    this.recomputeMetrics();
  }

  public nudgeAoA(delta: number): void {
    if (this.screenMode !== 'playing' || this.modalPaused || !this.challenge.allowAoA) return;
    this.setAoA(this.aoaDeg + delta);
  }

  public setAirspeed(speedMs: number): void {
    this.airspeedMs = Math.max(12, Math.min(65, speedMs));
    this.recomputeMetrics();
  }

  public setModalPaused(paused: boolean): void {
    this.modalPaused = paused;
    if (!paused && this.screenMode === 'concept') {
      this.screenMode = 'playing';
    }
  }

  public skipTutorial(): void {
    this.tutorialActive = false;
    this.uiHooks?.onTutorialStep(null);
  }

  public setSimPaused(paused: boolean): void {
    this.simPaused = paused;
  }

  private profileToWorld(pt: Point2D): Point2D {
    const rot = rotatePointAoA(pt, this.aoaDeg);
    return {
      x: this.bounds.centerX + rot.x * this.bounds.bodyScale,
      y: this.bounds.centerY + rot.y * this.bounds.bodyScale,
    };
  }

  private worldToProfile(wx: number, wy: number): Point2D {
    const rel = {
      x: (wx - this.bounds.centerX) / this.bounds.bodyScale,
      y: (wy - this.bounds.centerY) / this.bounds.bodyScale,
    };
    return inverseRotatePointAoA(rel, this.aoaDeg);
  }

  private findNearestHandle(wx: number, wy: number): number {
    let bestIdx = -1;
    let bestDist = 46; // comfortable 44px+ touch radius
    for (let i = 0; i < this.controlPoints.length; i++) {
      const wp = this.profileToWorld(this.controlPoints[i]);
      const d = Math.hypot(wx - wp.x, wy - wp.y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  private moveHandleToWorld(idx: number, wx: number, wy: number): void {
    const pt = this.controlPoints[idx];
    if (!pt) return;
    const local = this.worldToProfile(wx, wy);
    clampControlPoint(pt, local.x, local.y, this.challenge.keepOutZone);
    this.hasDraggedHandle = true;
    this.recomputeMetrics();
  }

  private recomputeMetrics(): void {
    this.metrics = evaluateAerodynamics(
      this.controlPoints,
      this.aoaDeg,
      this.gustDeg,
      this.airspeedMs,
      this.challenge
    );
  }

  private pollGamepad(dt: number): void {
    if (this.screenMode !== 'playing' || this.modalPaused) return;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && pads[0];
    if (!pad) return;

    const lb = Boolean(pad.buttons[4]?.pressed);
    const rb = Boolean(pad.buttons[5]?.pressed);
    if (lb && !this.gpPrevLB) {
      this.selectedHandleIndex = (this.selectedHandleIndex - 1 + this.controlPoints.length) % this.controlPoints.length;
      this.audioHooks?.onUiClick();
    }
    if (rb && !this.gpPrevRB) {
      this.selectedHandleIndex = (this.selectedHandleIndex + 1) % this.controlPoints.length;
      this.audioHooks?.onUiClick();
    }
    this.gpPrevLB = lb;
    this.gpPrevRB = rb;

    const ax = pad.axes[0] ?? 0;
    const ay = pad.axes[1] ?? 0;
    if (Math.hypot(ax, ay) > 0.18) {
      const pt = this.controlPoints[this.selectedHandleIndex];
      if (pt) {
        clampControlPoint(pt, pt.x + ax * dt * 0.9, pt.y + ay * dt * 0.9, this.challenge.keepOutZone);
        this.hasDraggedHandle = true;
      }
    }

    const ry = pad.axes[3] ?? 0;
    if (this.challenge.allowAoA && Math.abs(ry) > 0.22) {
      this.setAoA(this.aoaDeg - ry * dt * 12);
    }
  }

  public update(_time: number, deltaMs: number): void {
    if (this.simPaused) return;
    const dt = Math.min(0.05, deltaMs / 1000);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.pollGamepad(dt);

    if (this.chimeCooldown > 0) this.chimeCooldown -= dt;
    if (this.stallCooldown > 0) this.stallCooldown -= dt;

    // Gentle title screen ambient animation
    if (this.screenMode === 'title') {
      this.aoaDeg = Math.sin(this.smokeSystem.flowPhase * 0.28) * 3.5;
    }

    // Active gameplay timer, gusts, laminar lock-in & audio feedback
    if (this.screenMode === 'playing' && !this.modalPaused) {
      // Cross-wind gusts
      if (this.challenge.enableGusts) {
        if (this.gustActiveTime > 0) {
          this.gustActiveTime -= dt;
          const ramp = this.gustActiveTime < 0.7 ? this.gustActiveTime / 0.7 : 1;
          this.gustDeg += (this.gustTargetDeg * ramp - this.gustDeg) * Math.min(1, dt * 4.5);
          if (this.gustActiveTime <= 0) {
            this.gustTimer = this.challenge.gustIntervalSec;
          }
        } else {
          this.gustDeg += (0 - this.gustDeg) * Math.min(1, dt * 5.0);
          this.gustTimer -= dt;
          if (this.gustTimer <= 0) {
            this.gustActiveTime = 3.4;
            this.gustSign = -this.gustSign;
            this.gustTargetDeg = this.gustSign * this.challenge.gustMaxDeg;
            this.audioHooks?.onGustWarning();
          }
        }
      }

      this.recomputeMetrics();

      // Gentle laminar chime when transitioning from turbulent/transitional/stalled back into smooth cyan laminar flow
      if (
        this.metrics.flowState === 'laminar' &&
        this.prevFlowState !== 'laminar' &&
        this.chimeCooldown <= 0
      ) {
        this.audioHooks?.onLaminarChime();
        this.chimeCooldown = 2.0;
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(14);
        }
      }

      // Gentle stall/turbulence warning whoosh when entering stall
      if (this.metrics.isStalled && this.prevFlowState !== 'stalled' && this.stallCooldown <= 0) {
        this.audioHooks?.onStallWhoosh();
        this.stallCooldown = 2.2;
      }
      this.prevFlowState = this.metrics.flowState;

      // Update interactive Stage 1 tutorial steps
      if (this.tutorialActive) {
        let nextStep = this.tutorialStep;
        if (this.tutorialStep === 0 && this.hasDraggedHandle) {
          nextStep = 1;
        }
        if (this.metrics.meetsGoal) {
          nextStep = 2;
        }
        if (nextStep !== this.tutorialStep) {
          this.tutorialStep = nextStep;
          this.uiHooks?.onTutorialStep(this.tutorialStep);
        }
      }

      // Challenge timer & Laminar Lock-In progress
      if (this.challenge.timeLimitSec > 0) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        if (this.metrics.meetsGoal) {
          this.holdProgress = Math.min(1, this.holdProgress + dt / 2.2);
          if (this.holdProgress >= 1) {
            this.finishStage(true);
          }
        } else {
          this.holdProgress = Math.max(0, this.holdProgress - dt * 0.55);
        }

        if (this.timeRemaining <= 0 && this.screenMode === 'playing') {
          this.finishStage(false);
        }
      }

      this.uiHooks?.onTelemetry(
        this.challenge,
        this.metrics,
        this.timeRemaining,
        this.aoaDeg,
        this.gustDeg,
        this.airspeedMs,
        this.holdProgress
      );
    } else {
      this.recomputeMetrics();
    }

    // Build smooth spline polygon in world coordinates
    const sampledLocal = sampleClosedSpline(this.controlPoints, 16);
    const worldPoly = sampledLocal.map((pt) => this.profileToWorld(pt));

    // Step smoke streamlines & vortex eddies
    this.smokeSystem.update(dt, this.bounds, worldPoly, this.metrics, this.gustDeg, this.airspeedMs);

    // Render live wind tunnel layers
    this.renderSmoke();
    this.renderBody(worldPoly);
    this.renderHandles();
  }

  private finishStage(won: boolean): void {
    this.screenMode = won ? 'result' : 'gameover';
    this.draggingIndex = -1;
    let earned = 0;
    if (won) {
      this.audioHooks?.onStageClear();
      earned = Math.round(500 + this.timeRemaining * 12 + Math.max(0, (this.challenge.targetCd - this.metrics.cd) * 2000));
      this.score += earned;
    } else {
      this.audioHooks?.onStallWhoosh();
      this.lives = Math.max(0, this.lives - 1);
    }
    this.uiHooks?.onTutorialStep(null);
    this.uiHooks?.onStageEnd(won, this.challenge, this.metrics, this.timeRemaining, earned);
  }

  private renderSmoke(): void {
    if (!this.smokeGraphics) return;
    const g = this.smokeGraphics;
    g.clear();

    const cyanHex = 0x00f0ff;
    const crimsonHex = 0xff2a55;

    // Draw cross-wind gust streaks subtly when gust is active
    if (Math.abs(this.gustDeg) > 0.5) {
      const gustAlpha = Math.min(0.32, Math.abs(this.gustDeg) * 0.05);
      g.lineStyle(1.5, 0xffb830, gustAlpha);
      const tan = Math.tan((this.gustDeg * Math.PI) / 180);
      for (let i = 0; i < 6; i++) {
        const x0 = this.bounds.leftX + ((i * 210 + this.smokeSystem.flowPhase * 70) % (this.bounds.rightX - this.bounds.leftX));
        const y0 = this.bounds.centerY + (i - 2.5) * 65;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x0 + 52, y0 + 52 * tan);
        g.strokePath();
      }
    }

    // Draw glowing smoke streamlines (outer soft halo + crisp luminous core)
    for (const line of this.smokeSystem.streamlines) {
      const nodes = line.nodes;
      for (let s = 0; s < nodes.length - 1; s++) {
        const a = nodes[s];
        const b = nodes[s + 1];
        const turb = (a.turbulence + b.turbulence) * 0.5;
        const color = lerpColor(cyanHex, crimsonHex, turb);

        // Animated flow dash shimmer along the streamline (speeds up over upper wing per Bernoulli!)
        const pulse = 0.72 + 0.28 * Math.sin(s * 0.52 - this.smokeSystem.flowPhase * (2.2 * a.speedFactor));
        const glowAlpha = (0.14 + turb * 0.14) * pulse;
        const coreAlpha = (0.58 + turb * 0.32) * pulse;

        g.lineStyle(5.5 + turb * 2.5, color, glowAlpha);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();

        g.lineStyle(1.8 + turb * 0.6, color, coreAlpha);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();
      }
    }

    // Draw swirling crimson vortex eddies in turbulent wake
    for (const eddy of this.smokeSystem.eddies) {
      const lifeT = eddy.life / eddy.maxLife;
      const alpha = Math.sin(lifeT * Math.PI) * 0.65 * eddy.intensity;
      if (alpha <= 0.02) continue;

      g.lineStyle(2.2, crimsonHex, alpha);
      g.beginPath();
      const segs = 12;
      for (let k = 0; k <= segs; k++) {
        const frac = k / segs;
        const ang = eddy.angle + frac * Math.PI * 1.85;
        const r = eddy.radius * (0.25 + 0.75 * frac);
        const px = eddy.x + Math.cos(ang) * r;
        const py = eddy.y + Math.sin(ang) * r;
        if (k === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.strokePath();
    }
  }

  private renderBody(worldPoly: Point2D[]): void {
    if (!this.bodyGraphics) return;
    const g = this.bodyGraphics;
    g.clear();

    // Optional Stage 1 optimal teardrop guide curve
    if (this.challenge.showGuideCurve && this.challenge.guidePoints && this.screenMode === 'playing') {
      const guideSampled = sampleClosedSpline(this.challenge.guidePoints, 10).map((p) => this.profileToWorld(p));
      g.lineStyle(2, 0x00f0ff, 0.34);
      for (let i = 0; i < guideSampled.length; i += 2) {
        const a = guideSampled[i];
        const b = guideSampled[(i + 1) % guideSampled.length];
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();
      }
    }

    // Sculpted profile outer aura (cyan when laminar, crimson when turbulent/stalled)
    const rimColor =
      this.metrics.flowState === 'laminar'
        ? 0x00f0ff
        : this.metrics.flowState === 'transitional'
          ? 0xffb830
          : 0xff2a55;

    // Bernoulli low-pressure lift glow above upper surface on lifting wings
    if (this.challenge.allowAoA && this.metrics.cl > 0.25 && !this.metrics.isStalled) {
      const liftGlow = Math.min(0.32, this.metrics.cl * 0.22);
      g.fillStyle(0x00f0ff, liftGlow);
      g.fillEllipse(this.bounds.centerX, this.bounds.centerY - this.bounds.bodyScale * 0.34, this.bounds.bodyScale * 1.45, this.bounds.bodyScale * 0.36);
    }

    // Body solid cobalt-titanium fill
    g.fillStyle(0x132b57, 0.94);
    g.beginPath();
    worldPoly.forEach((pt, i) => {
      if (i === 0) g.moveTo(pt.x, pt.y);
      else g.lineTo(pt.x, pt.y);
    });
    g.closePath();
    g.fillPath();

    // Inner metallic highlight band
    g.lineStyle(6, rimColor, 0.22);
    g.strokePath();
    g.lineStyle(2.5, rimColor, 0.95);
    g.strokePath();

    // Subtle internal chord centerline
    const leWorld = this.profileToWorld(this.controlPoints[0]);
    const teWorld = this.profileToWorld(this.controlPoints[3]);
    g.lineStyle(1, 0x78f7ff, 0.28);
    g.beginPath();
    g.moveTo(leWorld.x, leWorld.y);
    g.lineTo(teWorld.x, teWorld.y);
    g.strokePath();

    // Keep-out zone silhouette (Stage 2: Rider Head clearance inside Bike Helmet)
    if (this.challenge.keepOutZone) {
      const kz = this.challenge.keepOutZone;
      const kc = this.profileToWorld({ x: kz.cx, y: kz.cy });
      const rx = kz.rx * this.bounds.bodyScale;
      const ry = kz.ry * this.bounds.bodyScale;
      g.fillStyle(0x0a1733, 0.72);
      g.fillEllipse(kc.x, kc.y, rx * 2, ry * 2);
      g.lineStyle(1.5, 0x78b4ff, 0.55);
      g.strokeEllipse(kc.x, kc.y, rx * 2, ry * 2);
      this.vectorLabels.keepOut?.setPosition(kc.x, kc.y).setVisible(true);
    } else {
      this.vectorLabels.keepOut?.setVisible(false);
    }

    // Force vectors (Drag arrow & Lift arrow) during active gameplay
    if (this.screenMode === 'playing') {
      const cx = this.bounds.centerX;
      const cy = this.bounds.centerY;

      // Drag vector pointing right (downstream)
      const dragLen = Math.min(130, Math.max(24, this.metrics.cd * 210));
      this.drawArrow(g, cx, cy, cx + dragLen, cy, 0xff2a55, 0.9);
      this.vectorLabels.drag?.setPosition(cx + dragLen + 22, cy).setVisible(true);

      // Lift vector pointing up (if wing or sandbox or significant lift)
      if (this.challenge.allowAoA && Math.abs(this.metrics.cl) > 0.12) {
        const liftLen = Math.min(130, Math.max(22, Math.abs(this.metrics.cl) * 78));
        const dir = this.metrics.cl >= 0 ? -1 : 1;
        this.drawArrow(g, cx, cy, cx, cy + dir * liftLen, 0x00f0ff, 0.95);
        this.vectorLabels.lift?.setPosition(cx, cy + dir * (liftLen + 14)).setVisible(true);
      } else {
        this.vectorLabels.lift?.setVisible(false);
      }
    } else {
      this.vectorLabels.drag?.setVisible(false);
      this.vectorLabels.lift?.setVisible(false);
    }
  }

  private drawArrow(
    g: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: number,
    alpha: number
  ): void {
    g.lineStyle(3, color, alpha);
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.strokePath();

    const angle = Math.atan2(y2 - y1, x2 - x1);
    const headLen = 10;
    g.fillStyle(color, alpha);
    g.beginPath();
    g.moveTo(x2, y2);
    g.lineTo(x2 - headLen * Math.cos(angle - 0.45), y2 - headLen * Math.sin(angle - 0.45));
    g.lineTo(x2 - headLen * Math.cos(angle + 0.45), y2 - headLen * Math.sin(angle + 0.45));
    g.closePath();
    g.fillPath();
  }

  private renderHandles(): void {
    if (!this.handleGraphics) return;
    const g = this.handleGraphics;
    g.clear();

    if (this.screenMode !== 'playing') return;

    const pulse = 1 + 0.14 * Math.sin(this.smokeSystem.flowPhase * 1.4);

    for (let i = 0; i < this.controlPoints.length; i++) {
      const wp = this.profileToWorld(this.controlPoints[i]);
      const isDragging = i === this.draggingIndex;
      const isSelected = i === this.selectedHandleIndex;

      // Outer touch ring halo
      g.lineStyle(2, 0x00f0ff, isDragging ? 0.95 : 0.45);
      g.strokeCircle(wp.x, wp.y, (isDragging ? 18 : 13) * (isSelected ? pulse : 1));

      // Solid tactile handle core
      g.fillStyle(isDragging ? 0xffffff : 0x071530, 0.95);
      g.fillCircle(wp.x, wp.y, isDragging ? 9 : 7.5);
      g.lineStyle(2.5, isDragging ? 0x22f59a : 0x00f0ff, 1);
      g.strokeCircle(wp.x, wp.y, isDragging ? 9 : 7.5);
    }
  }
}
