import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { LEVELS, TOOL_COSTS } from '../data/levels';
import { StructuralSimulation } from '../simulation';
import { IsolatorStiffness, RebarSlot, TestResult, ToolType } from '../types';
import { SoundController } from '../audio';

export interface SceneSlotHitbox {
  type: 'rebar' | 'isolator' | 'tmd';
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export class CutawayScene extends Phaser.Scene {
  bus!: EventEmitter;
  soundCtrl!: SoundController;
  sim!: StructuralSimulation;

  activeTool: ToolType = 'rebar';
  budget = 360;
  levelIndex = 0;
  isTitleMode = true;
  lastResult: TestResult | null = null;
  totalScore = 0;

  // Visual objects
  private bgImage!: Phaser.GameObjects.Image;
  private waveGfx!: Phaser.GameObjects.Graphics;
  private shakeTableImg!: Phaser.GameObjects.Image;
  private buildingGfx!: Phaser.GameObjects.Graphics;
  private stressGfx!: Phaser.GameObjects.Graphics;
  private slotGfx!: Phaser.GameObjects.Graphics;
  private classroomSprites: Phaser.GameObjects.Image[] = [];
  private rebarSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private isolatorSprites: Phaser.GameObjects.Image[] = [];
  private tmdSprite!: Phaser.GameObjects.Image;
  private dustParticles: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    size: number;
    color: number;
  }> = [];
  private particleGfx!: Phaser.GameObjects.Graphics;
  private titleSwayTime = 0;

  // Layout coordinates (recomputed on resize)
  private worldCx = 640;
  private bedrockY = 620;
  private buildingW = 360;
  private storyH = 88;
  private baseGapH = 44;
  private hitboxes: SceneSlotHitbox[] = [];
  private hoveredSlotId: string | null = null;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super('CutawayScene');
  }

  init(data: { bus: EventEmitter; soundCtrl: SoundController }): void {
    this.bus = data.bus;
    this.soundCtrl = data.soundCtrl;
  }

  preload(): void {
    this.load.image('bg_skyline', 'assets/backgrounds/lab_skyline.png');
    this.load.image('shake_table', 'assets/sprites/shake_table_platform.png');
    this.load.image('base_isolator', 'assets/sprites/base_isolator.png');
    this.load.image('rebar_grid', 'assets/sprites/rebar_grid.png');
    this.load.image('tmd_unit', 'assets/sprites/tmd_unit.png');
    this.load.image('classroom', 'assets/sprites/classroom_cutaway.png');
  }

  create(): void {
    this.rebarSprites.clear();
    this.classroomSprites = [];
    this.isolatorSprites = [];
    this.dustParticles = [];

    this.sim = new StructuralSimulation(LEVELS[this.levelIndex], {
      onConcreteCrack: (slot) => this.handleConcreteCrack(slot),
      onDriftWarning: () => {
        this.soundCtrl.playSfx('warning_chime', { volume: 0.65 });
      },
      onTestFinished: (res) => this.handleTestFinished(res),
    });
    this.budget = LEVELS[this.levelIndex].budget;

    // 1. Background image
    this.bgImage = this.add.image(0, 0, 'bg_skyline').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Shake table + bedrock platform sprite
    this.shakeTableImg = this.add.image(0, 0, 'shake_table').setOrigin(0.5, 0.5).setDepth(2);

    // 3. Seismic wave glow layer across the shake table & bedrock seam
    this.waveGfx = this.add.graphics().setDepth(3);

    // 4. Cutaway building structure & concrete frame graphics
    this.buildingGfx = this.add.graphics().setDepth(4);

    // 5. Classroom interiors (created dynamically per level)
    // 6. Live Tension/Compression stress overlay graphics
    this.stressGfx = this.add.graphics().setDepth(6);

    // 7. TMD sprite (depth 7)
    this.tmdSprite = this.add.image(0, 0, 'tmd_unit').setOrigin(0.5, 1).setDepth(7).setVisible(false);

    // 8. Interactive slot highlight graphics
    this.slotGfx = this.add.graphics().setDepth(9);

    // 9. Concrete dust / spark particles
    this.particleGfx = this.add.graphics().setDepth(10);

    this.rebuildLevelSprites();
    this.recomputeLayout(this.scale.width, this.scale.height);

    // Responsive resize handler
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.recomputeLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    // Pointer interactions for direct click/tap placement
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isTitleMode || this.sim.running) {
        this.hoveredSlotId = null;
        return;
      }
      const hit = this.findHitbox(pointer.x, pointer.y);
      this.hoveredSlotId = hit ? hit.id : null;
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.soundCtrl.unlockAndPlayBgm();
      if (this.isTitleMode || this.sim.running) return;
      const hit = this.findHitbox(pointer.x, pointer.y);
      if (hit) {
        this.handleSlotInteract(hit);
      }
    });

    // Clean up resize listener on shutdown
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      this.soundCtrl.stopQuakeRumble();
    });

    this.bus.emit('scene:ready');
  }

  private rebuildLevelSprites(): void {
    // Destroy old dynamic sprites
    for (const spr of this.classroomSprites) spr.destroy();
    this.classroomSprites = [];

    for (const spr of this.rebarSprites.values()) spr.destroy();
    this.rebarSprites.clear();

    for (const spr of this.isolatorSprites) spr.destroy();
    this.isolatorSprites = [];

    const stories = this.sim.level.stories;
    for (let s = 0; s < stories; s++) {
      const cls = this.add.image(0, 0, 'classroom').setOrigin(0.5, 1).setDepth(5).setAlpha(0.92);
      this.classroomSprites.push(cls);
    }

    for (const slot of this.sim.rebarSlots) {
      const spr = this.add.image(0, 0, 'rebar_grid').setOrigin(0.5, 0.5).setDepth(7).setVisible(false);
      this.rebarSprites.set(slot.id, spr);
    }

    for (let i = 0; i < 3; i++) {
      const iso = this.add.image(0, 0, 'base_isolator').setOrigin(0.5, 0.5).setDepth(5).setVisible(false);
      this.isolatorSprites.push(iso);
    }

    this.tmdSprite.setVisible(this.sim.tmd.installed);
  }

  loadLevel(index: number): void {
    const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.levelIndex = clamped;
    this.lastResult = null;
    this.soundCtrl.stopQuakeRumble();
    this.sim.loadLevel(LEVELS[clamped]);
    this.budget = LEVELS[clamped].budget;
    this.activeTool = 'rebar';
    this.rebuildLevelSprites();
    this.recomputeLayout(this.scale.width, this.scale.height);
    this.emitHudSync();
  }

  setTool(tool: ToolType): void {
    if (!this.sim.level.unlockedTools.includes(tool)) return;
    this.activeTool = tool;
    this.soundCtrl.playSfx('ui_click', { volume: 0.45 });
    this.emitHudSync();
  }

  setIsolatorStiffness(stiffness: IsolatorStiffness): void {
    this.sim.isolatorStiffness = stiffness;
    this.soundCtrl.playSfx('ui_click', { volume: 0.45 });
    this.emitHudSync();
  }

  setTmdFreq(hz: number): void {
    this.sim.tmd.tunedFreqHz = Math.round(Math.max(1.0, Math.min(2.8, hz)) * 10) / 10;
    this.emitHudSync();
  }

  toggleQuakeTest(): void {
    this.soundCtrl.unlockAndPlayBgm();
    if (this.sim.running) {
      this.sim.stopTest();
      this.soundCtrl.stopQuakeRumble();
      this.soundCtrl.playSfx('ui_click', { volume: 0.5 });
      this.emitHudSync();
    } else {
      this.lastResult = null;
      this.sim.startTest();
      this.soundCtrl.startQuakeRumble();
      this.emitHudSync();
    }
  }

  private handleConcreteCrack(slot: RebarSlot): void {
    this.soundCtrl.playSfx('crack_snap', { volume: 0.78, jitter: 0.12 });
    const hb = this.hitboxes.find((b) => b.id === slot.id);
    if (hb) {
      for (let k = 0; k < 14; k++) {
        this.dustParticles.push({
          x: hb.x + (Math.random() - 0.5) * 24,
          y: hb.y + (Math.random() - 0.5) * 24,
          vx: (Math.random() - 0.5) * 140,
          vy: -40 - Math.random() * 110,
          life: 0.55 + Math.random() * 0.45,
          size: 3 + Math.random() * 4,
          color: k % 3 === 0 ? 0xf97316 : 0xcbd5e1,
        });
      }
    }
  }

  private handleTestFinished(result: TestResult): void {
    this.soundCtrl.stopQuakeRumble();
    this.lastResult = result;
    if (result.passed) {
      this.soundCtrl.playSfx('success_chime', { volume: 0.8 });
      this.totalScore += result.stars * 250 + result.budgetLeft;
    } else {
      this.soundCtrl.playSfx('warning_chime', { volume: 0.8 });
    }
    this.bus.emit('test:finished', result);
    this.emitHudSync();
  }

  private findHitbox(px: number, py: number): SceneSlotHitbox | null {
    for (const hb of this.hitboxes) {
      if (
        px >= hb.x - hb.w / 2 &&
        px <= hb.x + hb.w / 2 &&
        py >= hb.y - hb.h / 2 &&
        py <= hb.y + hb.h / 2
      ) {
        return hb;
      }
    }
    return null;
  }

  private handleSlotInteract(hb: SceneSlotHitbox): void {
    if (hb.type === 'rebar') {
      const slot = this.sim.rebarSlots.find((s) => s.id === hb.id);
      if (!slot) return;

      if (this.activeTool === 'remove' || (this.activeTool === 'rebar' && slot.hasRebar)) {
        if (slot.hasRebar) {
          slot.hasRebar = false;
          this.budget += TOOL_COSTS.rebar;
          this.soundCtrl.playSfx('remove', { volume: 0.6 });
          this.emitHudSync();
        }
      } else if (this.activeTool === 'rebar') {
        if (this.budget >= TOOL_COSTS.rebar) {
          slot.hasRebar = true;
          this.budget -= TOOL_COSTS.rebar;
          this.soundCtrl.playSfx('place_rebar', { volume: 0.72, jitter: 0.08 });
          this.spawnPlacementSparks(hb.x, hb.y, 0x38bdf8);
          this.bus.emit('action:placed', { tool: 'rebar', slotId: slot.id });
          this.emitHudSync();
        } else {
          this.soundCtrl.playSfx('warning_chime', { volume: 0.45 });
        }
      }
    } else if (hb.type === 'isolator') {
      const iso = this.sim.isolatorSlots.find((s) => s.id === hb.id);
      if (!iso) return;

      if (this.activeTool === 'remove' || (this.activeTool === 'isolator' && iso.installed)) {
        if (iso.installed) {
          iso.installed = false;
          this.budget += TOOL_COSTS.isolator;
          this.soundCtrl.playSfx('remove', { volume: 0.6 });
          this.emitHudSync();
        }
      } else if (this.activeTool === 'isolator') {
        if (this.budget >= TOOL_COSTS.isolator) {
          iso.installed = true;
          this.budget -= TOOL_COSTS.isolator;
          this.soundCtrl.playSfx('place_isolator', { volume: 0.75, jitter: 0.06 });
          this.spawnPlacementSparks(hb.x, hb.y, 0x22c55e);
          this.bus.emit('action:placed', { tool: 'isolator', slotId: iso.id });
          this.emitHudSync();
        } else {
          this.soundCtrl.playSfx('warning_chime', { volume: 0.45 });
        }
      }
    } else if (hb.type === 'tmd') {
      if (this.activeTool === 'remove' || (this.activeTool === 'tmd' && this.sim.tmd.installed)) {
        if (this.sim.tmd.installed) {
          this.sim.tmd.installed = false;
          this.budget += TOOL_COSTS.tmd;
          this.soundCtrl.playSfx('remove', { volume: 0.6 });
          this.emitHudSync();
        }
      } else if (this.activeTool === 'tmd') {
        if (this.budget >= TOOL_COSTS.tmd) {
          this.sim.tmd.installed = true;
          this.budget -= TOOL_COSTS.tmd;
          this.soundCtrl.playSfx('place_tmd', { volume: 0.75 });
          this.spawnPlacementSparks(hb.x, hb.y, 0xf59e0b);
          this.bus.emit('action:placed', { tool: 'tmd', slotId: 'tmd_roof' });
          this.emitHudSync();
        } else {
          this.soundCtrl.playSfx('warning_chime', { volume: 0.45 });
        }
      }
    }
  }

  private spawnPlacementSparks(x: number, y: number, color: number): void {
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10 + Math.random() * 0.3;
      const spd = 50 + Math.random() * 75;
      this.dustParticles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.32 + Math.random() * 0.2,
        size: 3 + Math.random() * 2.5,
        color,
      });
    }
  }

  private recomputeLayout(w: number, h: number): void {
    if (!this.bgImage) return;

    // Cover background proportionally
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    const isPortrait = h > w * 1.1;
    const isShort = h < 460;

    // Reserve top HUD & bottom toolbar space
    const topSafe = isShort ? 62 : isPortrait ? 130 : 76;
    const bottomSafe = isShort ? 78 : isPortrait ? 148 : 112;
    const availH = Math.max(220, h - topSafe - bottomSafe);

    // Center slightly left on wide screens to give breathing room to the right drift panel
    this.worldCx = w > 820 ? w * 0.47 : w * 0.44;
    if (isPortrait) this.worldCx = w * 0.5;

    const stories = this.sim.level.stories;
    // Total stack: shakeTable (~76px) + baseGap + stories*storyH + roofTmd (~70px)
    const maxStackH = availH * 0.90;
    const rawStoryH = Math.floor((maxStackH - 130) / Math.max(2, stories));
    this.storyH = Math.max(46, Math.min(86, rawStoryH));
    this.baseGapH = Math.max(28, Math.min(44, Math.round(this.storyH * 0.52)));
    this.buildingW = Math.max(
      200,
      Math.min(370, Math.round(Math.min(w * (isPortrait ? 0.72 : 0.42), this.storyH * 4.5)))
    );

    const tableH = Math.max(58, Math.min(92, Math.round(this.buildingW * 0.24)));
    this.bedrockY = h - bottomSafe - Math.round(tableH * 0.48);

    const tableScale = (this.buildingW * 1.72) / 767;
    this.shakeTableImg.setScale(tableScale);
  }

  stepDeterministic(dtSec: number): void {
    this.sim.step(dtSec, this.budget);
    this.updateParticles(dtSec);
    this.renderWorld();
    this.emitHudSync();
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    if (this.isTitleMode) {
      this.titleSwayTime += dt;
      this.sim.updatePreviewStress(dt);
    } else {
      this.sim.step(dt, this.budget);
      if (this.sim.running) {
        const intensity = Math.min(1, Math.abs(this.sim.groundAccel) / Math.max(0.3, this.sim.level.peakGroundAccel));
        this.soundCtrl.setRumbleIntensity(intensity);
      }
    }

    this.updateParticles(dt);
    this.renderWorld();
    this.emitHudSync();
  }

  private updateParticles(dt: number): void {
    for (let i = this.dustParticles.length - 1; i >= 0; i--) {
      const p = this.dustParticles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.dustParticles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
      }
    }
  }

  private renderWorld(): void {
    const cx = this.worldCx;
    const by = this.bedrockY;
    const bw = this.buildingW;
    const sh = this.storyH;
    const stories = this.sim.level.stories;

    // Ground motion (gentle demo wave on Title Screen, real quake in sim)
    const groundX = this.isTitleMode
      ? Math.sin(this.titleSwayTime * 2.1) * 10
      : this.sim.groundDisp;

    // Position shake table
    const tableCenterY = by;
    this.shakeTableImg.setPosition(cx + groundX * 0.55, tableCenterY);

    // Top of steel shake-table deck (flush with upper steel deck surface)
    const deckY = tableCenterY - this.shakeTableImg.displayHeight * 0.11;

    // 1. Glowing Seismic Wave Shake-Table Energy Ribbons & Bedrock Pulse
    this.waveGfx.clear();
    const waveAmp = this.sim.running
      ? 9 + Math.min(18, Math.abs(this.sim.groundAccel) * 20)
      : this.isTitleMode
      ? 7
      : 4;
    const waveColor = this.sim.isResonantPulseActive ? 0xf59e0b : 0x38bdf8;
    const waveW = bw * 1.46;
    const waveY = tableCenterY + this.shakeTableImg.displayHeight * 0.22;

    // Outer glowing aura wave across bedrock
    this.waveGfx.lineStyle(10, waveColor, this.sim.running ? 0.34 : 0.18);
    this.waveGfx.beginPath();
    for (let x = -waveW / 2; x <= waveW / 2; x += 10) {
      const phase = (x / 32) - this.sim.seismicWavePhase * 2.4;
      const wy = waveY + Math.sin(phase) * waveAmp * Math.cos((x / (waveW / 2)) * (Math.PI / 2));
      if (x === -waveW / 2) this.waveGfx.moveTo(cx + x, wy);
      else this.waveGfx.lineTo(cx + x, wy);
    }
    this.waveGfx.strokePath();

    // Crisp bright inner seismic wave ribbon
    this.waveGfx.lineStyle(3, 0xe0f2fe, this.sim.running ? 0.95 : 0.7);
    this.waveGfx.beginPath();
    for (let x = -waveW / 2; x <= waveW / 2; x += 8) {
      const phase = (x / 32) - this.sim.seismicWavePhase * 2.4;
      const wy = waveY + Math.sin(phase) * waveAmp * Math.cos((x / (waveW / 2)) * (Math.PI / 2));
      if (x === -waveW / 2) this.waveGfx.moveTo(cx + x, wy);
      else this.waveGfx.lineTo(cx + x, wy);
    }
    this.waveGfx.strokePath();

    // Glowing hydraulic deck edge strip
    this.waveGfx.lineStyle(4, waveColor, this.sim.running ? 0.85 : 0.45);
    this.waveGfx.lineBetween(
      cx + groundX * 0.55 - bw * 0.54,
      deckY + 2,
      cx + groundX * 0.55 + bw * 0.54,
      deckY + 2
    );

    // Base isolator horizontal decoupling offset
    const baseShearX = this.isTitleMode ? -groundX * 0.25 : this.sim.baseDisp;
    const foundationX = cx + groundX + baseShearX;
    const foundationY = deckY - this.baseGapH;

    // 2. Draw building concrete frame + base isolators
    this.buildingGfx.clear();
    this.stressGfx.clear();
    this.slotGfx.clear();
    this.hitboxes = [];

    // Draw 3 foundation pedestal pads (either concrete pedestals or installed Rubber-Lead Isolators)
    const isoOffsets = [-bw * 0.36, 0, bw * 0.36];
    const isoScale = Math.min(0.24, (this.baseGapH * 1.15) / 180);

    for (let i = 0; i < 3; i++) {
      const padBottomX = cx + groundX + isoOffsets[i];
      const padTopX = foundationX + isoOffsets[i];
      const isoSlot = this.sim.isolatorSlots[i];
      const spr = this.isolatorSprites[i];

      if (isoSlot.installed) {
        spr.setVisible(true);
        spr.setPosition((padBottomX + padTopX) * 0.5, (deckY + foundationY) * 0.5);
        spr.setScale(isoScale);
        // Subtle shear tilt when flexing under seismic motion
        spr.setRotation(Phaser.Math.Clamp((padTopX - padBottomX) * 0.012, -0.25, 0.25));
      } else {
        spr.setVisible(false);
        // Rigid concrete pier bolted directly to shake table
        this.buildingGfx.fillStyle(0x64748b, 1);
        this.buildingGfx.lineStyle(2, 0x1e293b, 1);
        this.buildingGfx.beginPath();
        this.buildingGfx.moveTo(padBottomX - 18, deckY);
        this.buildingGfx.lineTo(padBottomX + 18, deckY);
        this.buildingGfx.lineTo(padTopX + 16, foundationY);
        this.buildingGfx.lineTo(padTopX - 16, foundationY);
        this.buildingGfx.closePath();
        this.buildingGfx.fillPath();
        this.buildingGfx.strokePath();
      }

      // Register isolator hitbox if unlocked
      if (this.sim.level.unlockedTools.includes('isolator')) {
        this.hitboxes.push({
          type: 'isolator',
          id: isoSlot.id,
          x: (padBottomX + padTopX) * 0.5,
          y: (deckY + foundationY) * 0.5,
          w: 58,
          h: Math.max(44, this.baseGapH + 10),
        });
      }
    }

    // Foundation slab beam
    this.buildingGfx.fillStyle(0x94a3b8, 1);
    this.buildingGfx.lineStyle(2.5, 0x1e293b, 1);
    this.buildingGfx.fillRoundedRect(foundationX - bw / 2 - 12, foundationY - 12, bw + 24, 14, 3);
    this.buildingGfx.strokeRoundedRect(foundationX - bw / 2 - 12, foundationY - 12, bw + 24, 14, 3);

    // 3. Draw each school story (bottom to top)
    const colW = Math.max(18, Math.round(bw * 0.08));
    const slabH = 12;

    let prevFloorX = foundationX;
    let prevFloorY = foundationY - 12;

    for (let s = 0; s < stories; s++) {
      const demoDisp = this.isTitleMode
        ? Math.sin(this.titleSwayTime * 2.1 - s * 0.35) * (6 + s * 4)
        : this.sim.storyDisp[s];

      const topFloorX = foundationX + demoDisp;
      const topFloorY = prevFloorY - sh;

      // Classroom back wall (warm cream architectural cutaway interior)
      this.buildingGfx.fillStyle(0xf8f4e8, 0.94);
      this.buildingGfx.beginPath();
      this.buildingGfx.moveTo(prevFloorX - bw / 2 + colW, prevFloorY);
      this.buildingGfx.lineTo(prevFloorX + bw / 2 - colW, prevFloorY);
      this.buildingGfx.lineTo(topFloorX + bw / 2 - colW, topFloorY + slabH);
      this.buildingGfx.lineTo(topFloorX - bw / 2 + colW, topFloorY + slabH);
      this.buildingGfx.closePath();
      this.buildingGfx.fillPath();

      // Subtle architectural interior window grid on back wall
      this.buildingGfx.lineStyle(1, 0xcbd5e1, 0.7);
      const midX = (prevFloorX + topFloorX) * 0.5;
      this.buildingGfx.strokeRect(midX - bw * 0.34, topFloorY + slabH + 6, bw * 0.68, sh - slabH - 14);

      // Position classroom interior furniture sprite
      const clsSpr = this.classroomSprites[s];
      if (clsSpr) {
        const clsScale = Math.min((bw - colW * 2.4) / 504, (sh - slabH - 6) / 195);
        clsSpr.setPosition((prevFloorX + topFloorX) * 0.5, prevFloorY - 2);
        clsSpr.setScale(clsScale);
        clsSpr.setRotation(Phaser.Math.Clamp((topFloorX - prevFloorX) * 0.004, -0.09, 0.09));
      }

      // Left & Right Concrete Columns (shearing parallelogram)
      this.drawConcreteColumn(
        prevFloorX - bw / 2 + colW / 2,
        prevFloorY,
        topFloorX - bw / 2 + colW / 2,
        topFloorY + slabH,
        colW
      );
      this.drawConcreteColumn(
        prevFloorX + bw / 2 - colW / 2,
        prevFloorY,
        topFloorX + bw / 2 - colW / 2,
        topFloorY + slabH,
        colW
      );

      // Ceiling / Floor Concrete Beam Slab
      this.buildingGfx.fillStyle(0xb6c2cf, 1);
      this.buildingGfx.lineStyle(2, 0x1e293b, 1);
      this.buildingGfx.fillRect(topFloorX - bw / 2 - 4, topFloorY, bw + 8, slabH);
      this.buildingGfx.strokeRect(topFloorX - bw / 2 - 4, topFloorY, bw + 8, slabH);

      // Story Slots: col_left, beam_center, col_right
      const storySlots = this.sim.rebarSlots.filter((sl) => sl.story === s);
      for (const slot of storySlots) {
        let sx = 0;
        let sy = 0;
        let sw = 0;
        let shBox = 0;

        if (slot.kind === 'col_left') {
          sx = (prevFloorX + topFloorX) * 0.5 - bw / 2 + colW / 2;
          sy = (prevFloorY + topFloorY + slabH) * 0.5;
          sw = Math.max(44, colW + 22);
          shBox = Math.max(44, sh - slabH - 4);
        } else if (slot.kind === 'col_right') {
          sx = (prevFloorX + topFloorX) * 0.5 + bw / 2 - colW / 2;
          sy = (prevFloorY + topFloorY + slabH) * 0.5;
          sw = Math.max(44, colW + 22);
          shBox = Math.max(44, sh - slabH - 4);
        } else {
          sx = topFloorX;
          sy = topFloorY + slabH * 0.5;
          sw = Math.max(72, bw * 0.48);
          shBox = Math.max(38, slabH + 22);
        }

        this.hitboxes.push({
          type: 'rebar',
          id: slot.id,
          x: sx,
          y: sy,
          w: sw,
          h: shBox,
        });

        // Draw Live Compression (Blue) & Tension (Orange/Red) Stress Glow
        this.drawStressOverlay(slot, sx, sy, colW, sh - slabH, bw * 0.56, slabH);

        // Position Steel Rebar Grid Sprite if placed
        const rebarSpr = this.rebarSprites.get(slot.id);
        if (rebarSpr) {
          if (slot.hasRebar) {
            rebarSpr.setVisible(true);
            rebarSpr.setPosition(sx, sy);
            if (slot.kind === 'beam_center') {
              rebarSpr.setDisplaySize(bw * 0.52, Math.max(18, slabH + 8));
              rebarSpr.setRotation(0);
            } else {
              rebarSpr.setDisplaySize(Math.max(24, colW + 6), sh - slabH - 6);
              rebarSpr.setRotation(Phaser.Math.Clamp((topFloorX - prevFloorX) * 0.008, -0.18, 0.18));
            }
          } else {
            rebarSpr.setVisible(false);
          }
        }
      }

      prevFloorX = topFloorX;
      prevFloorY = topFloorY;
    }

    // 4. Rooftop parapet & Tuned Mass Damper (TMD) slot
    const roofX = prevFloorX;
    const roofY = prevFloorY;

    // School roof parapet trim
    this.buildingGfx.fillStyle(0x334155, 1);
    this.buildingGfx.fillRect(roofX - bw / 2 - 6, roofY - 8, bw + 12, 8);

    // TMD Housing & animated counter-swaying mass
    const tmdW = Math.min(132, bw * 0.44);
    const tmdH = Math.round(tmdW * 0.65);
    if (this.sim.tmd.installed) {
      this.tmdSprite.setVisible(true);
      const tmdScale = tmdW / 340;
      this.tmdSprite.setScale(tmdScale);
      const counterShift = this.sim.tmd.displacement * 0.42;
      this.tmdSprite.setPosition(roofX + counterShift, roofY - 6);

      // Subtle glowing counter-sway arrow when active
      if (this.sim.running && Math.abs(counterShift) > 2) {
        this.stressGfx.lineStyle(3, 0xf59e0b, 0.9);
        this.stressGfx.lineBetween(
          roofX,
          roofY - tmdH - 12,
          roofX + counterShift * 1.4,
          roofY - tmdH - 12
        );
      }
    } else {
      this.tmdSprite.setVisible(false);
    }

    if (this.sim.level.unlockedTools.includes('tmd')) {
      this.hitboxes.push({
        type: 'tmd',
        id: 'tmd_roof',
        x: roofX,
        y: roofY - tmdH * 0.5 - 6,
        w: Math.max(96, tmdW + 16),
        h: Math.max(58, tmdH + 10),
      });
    }

    // 5. Interactive slot outlines in build mode
    if (!this.isTitleMode && !this.sim.running) {
      this.drawInteractiveSlots();
    }

    // 6. Particles
    this.particleGfx.clear();
    for (const p of this.dustParticles) {
      this.particleGfx.fillStyle(p.color, Math.min(1, p.life * 2));
      this.particleGfx.fillCircle(p.x, p.y, p.size);
    }
  }

  private drawConcreteColumn(x1: number, y1: number, x2: number, y2: number, w: number): void {
    const hw = w / 2;
    this.buildingGfx.fillStyle(0xcbd5e1, 1);
    this.buildingGfx.lineStyle(2, 0x1e293b, 1);
    this.buildingGfx.beginPath();
    this.buildingGfx.moveTo(x1 - hw, y1);
    this.buildingGfx.lineTo(x1 + hw, y1);
    this.buildingGfx.lineTo(x2 + hw, y2);
    this.buildingGfx.lineTo(x2 - hw, y2);
    this.buildingGfx.closePath();
    this.buildingGfx.fillPath();
    this.buildingGfx.strokePath();
  }

  private drawStressOverlay(
    slot: RebarSlot,
    sx: number,
    sy: number,
    colW: number,
    colH: number,
    beamW: number,
    slabH: number
  ): void {
    const tAlpha = Phaser.Math.Clamp(slot.tensionStress * 0.72, 0, 0.85);
    const cAlpha = Phaser.Math.Clamp(slot.compressionStress * 0.52, 0, 0.65);

    if (slot.kind === 'beam_center') {
      // Top edge = Compression (cool blue), Bottom edge = Tension (warm orange/red)
      if (cAlpha > 0.08) {
        this.stressGfx.fillStyle(0x3b82f6, cAlpha);
        this.stressGfx.fillRect(sx - beamW / 2, sy - slabH / 2, beamW, slabH * 0.48);
      }
      if (tAlpha > 0.08) {
        const tCol = slot.hasRebar ? 0x22c55e : slot.tensionStress > 0.65 ? 0xef4444 : 0xf97316;
        this.stressGfx.fillStyle(tCol, tAlpha);
        this.stressGfx.fillRect(sx - beamW / 2, sy, beamW, slabH * 0.56);
      }
    } else {
      // Side column: inner edge compression (blue), outer edge tension (orange/red or green if reinforced)
      const isLeft = slot.kind === 'col_left';
      if (cAlpha > 0.08) {
        this.stressGfx.fillStyle(0x3b82f6, cAlpha);
        this.stressGfx.fillRect(isLeft ? sx : sx - colW * 0.45, sy - colH / 2 + 4, colW * 0.45, colH - 8);
      }
      if (tAlpha > 0.08) {
        const tCol = slot.hasRebar ? 0x22c55e : slot.tensionStress > 0.65 ? 0xef4444 : 0xf97316;
        this.stressGfx.fillStyle(tCol, tAlpha);
        this.stressGfx.fillRect(isLeft ? sx - colW * 0.5 : sx, sy - colH / 2 + 4, colW * 0.5, colH - 8);
      }
    }

    // Jagged fracture crack if snapped!
    if (slot.cracked) {
      this.stressGfx.lineStyle(3, 0xef4444, 1);
      this.stressGfx.beginPath();
      this.stressGfx.moveTo(sx - 10, sy - 10);
      this.stressGfx.lineTo(sx + 4, sy - 2);
      this.stressGfx.lineTo(sx - 5, sy + 6);
      this.stressGfx.lineTo(sx + 10, sy + 12);
      this.stressGfx.strokePath();
    }
  }

  private drawInteractiveSlots(): void {
    const pulse = 0.55 + 0.45 * Math.sin(this.time.now * 0.005);

    for (const hb of this.hitboxes) {
      const isHovered = this.hoveredSlotId === hb.id;
      const matchesTool =
        (this.activeTool === 'rebar' && hb.type === 'rebar') ||
        (this.activeTool === 'isolator' && hb.type === 'isolator') ||
        (this.activeTool === 'tmd' && hb.type === 'tmd') ||
        this.activeTool === 'remove';

      if (!matchesTool && !isHovered) continue;

      let installed = false;
      if (hb.type === 'rebar') {
        installed = Boolean(this.sim.rebarSlots.find((s) => s.id === hb.id)?.hasRebar);
      } else if (hb.type === 'isolator') {
        installed = Boolean(this.sim.isolatorSlots.find((s) => s.id === hb.id)?.installed);
      } else if (hb.type === 'tmd') {
        installed = this.sim.tmd.installed;
      }

      if (this.activeTool === 'remove' && !installed) continue;

      const color =
        this.activeTool === 'remove'
          ? 0xef4444
          : installed
          ? 0x22c55e
          : hb.type === 'tmd'
          ? 0xf59e0b
          : 0x38bdf8;

      const alpha = isHovered ? 0.95 : installed ? 0.45 : 0.4 + pulse * 0.35;
      const drawW = Math.min(hb.w, hb.type === 'rebar' ? 42 : hb.w - 4);
      const drawH = Math.min(hb.h, hb.type === 'rebar' ? 42 : hb.h - 4);

      this.slotGfx.lineStyle(isHovered ? 3 : 2, color, alpha);
      this.slotGfx.strokeRoundedRect(hb.x - drawW / 2, hb.y - drawH / 2, drawW, drawH, 6);

      if (isHovered) {
        this.slotGfx.fillStyle(color, 0.22);
        this.slotGfx.fillRoundedRect(hb.x - drawW / 2, hb.y - drawH / 2, drawW, drawH, 6);
      }
    }
  }

  emitHudSync(): void {
    this.bus.emit('hud:sync', {
      levelIndex: this.levelIndex,
      level: this.sim.level,
      budget: this.budget,
      activeTool: this.activeTool,
      running: this.sim.running,
      elapsedSec: this.sim.elapsedSec,
      storyDriftPct: [...this.sim.storyDriftPct],
      storyPeakDriftPct: [...this.sim.storyPeakDriftPct],
      peakDriftPct: this.sim.peakDriftPct,
      integrityPct: this.sim.integrityPct,
      effectiveNaturalFreqHz: this.sim.effectiveNaturalFreqHz,
      isResonantPulseActive: this.sim.isResonantPulseActive,
      seismoHistory: this.sim.seismoHistory,
      rebarCount: this.sim.rebarCount,
      isolatorCount: this.sim.isolatorCount,
      isolatorStiffness: this.sim.isolatorStiffness,
      tmdInstalled: this.sim.tmd.installed,
      tmdFreqHz: this.sim.tmd.tunedFreqHz,
      isTitleMode: this.isTitleMode,
    });
  }
}
