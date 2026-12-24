import Phaser from 'phaser';
import { CONTAINERS, ENDLESS_SHIFT, GUIDES, SHIFTS, WORKLOADS } from '../data';
import { WarehouseAudio } from '../audio';
import {
  ContainerId,
  GameSnapshot,
  GuideModalContent,
  RankGrade,
  SaveData,
  ScreenState,
  ShiftConfig,
  ShiftResult,
  ToolId,
  WorkloadDef,
} from '../types';
import { HudUpdateData } from '../ui';

interface ContainerStation {
  id: ContainerId;
  root: Phaser.GameObjects.Container;
  shadow: Phaser.GameObjects.Ellipse;
  ring: Phaser.GameObjects.Arc;
  sprite: Phaser.GameObjects.Image;
  freezeOverlay: Phaser.GameObjects.Graphics;
  freezeTag: Phaser.GameObjects.Text;
  badgeBg: Phaser.GameObjects.Graphics;
  nameText: Phaser.GameObjects.Text;
  bigOText: Phaser.GameObjects.Text;
  frozen: boolean;
  baseScale: number;
  x: number;
  y: number;
  hitRadius: number;
}

interface CrateEntity {
  id: string;
  isCorrupted: boolean;
  workload: WorkloadDef | null;
  root: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  selectRing: Phaser.GameObjects.Arc;
  cardBg: Phaser.GameObjects.Graphics;
  titleText: Phaser.GameObjects.Text;
  hintText: Phaser.GameObjects.Text;
  urgencyBar: Phaser.GameObjects.Graphics;
  beltProgress: number; // 0..1 along belt
  dragging: boolean;
  flying: boolean;
  ageSec: number;
}

export interface SceneHooks {
  audio: WarehouseAudio;
  getSave: () => SaveData;
  onSaveChanged: () => void;
  onHudUpdate: (data: HudUpdateData) => void;
  onTutorialBanner: (badge: string | null, text: string | null) => void;
  onShowGuide: (guide: GuideModalContent) => void;
  onShiftComplete: (result: ShiftResult) => void;
  onGameOver: (isEndless: boolean, sortedCount: number, bestEndless: number) => void;
}

export class WarehouseScene extends Phaser.Scene {
  private hooks!: SceneHooks;
  private screenState: ScreenState = 'title';
  private paused = false;
  private guideQueue: GuideModalContent[] = [];

  // Visual layers
  private floorTile!: Phaser.GameObjects.TileSprite;
  private beltGfx!: Phaser.GameObjects.Graphics;
  private beltRollersGfx!: Phaser.GameObjects.Graphics;
  private tetherGfx!: Phaser.GameObjects.Graphics;
  private tutorialArrowGfx!: Phaser.GameObjects.Graphics;
  private droneSprite!: Phaser.GameObjects.Image;
  private droneBeamGfx!: Phaser.GameObjects.Graphics;

  // Layout geometry
  private viewW = 1280;
  private viewH = 720;
  private isPortrait = false;
  private beltLeftX = 80;
  private beltRightX = 1200;
  private beltY = 230;
  private beltHeight = 84;
  private beltScrollOffset = 0;

  // Entities
  private stations: Map<ContainerId, ContainerStation> = new Map();
  private crates: CrateEntity[] = [];
  private crateCounter = 0;
  private selectedCrateId: string | null = null;
  private draggingCrate: CrateEntity | null = null;
  private dragStartPos = { x: 0, y: 0 };
  private dragMoved = false;
  private hoveredStationId: ContainerId | null = null;

  // Shift simulation state
  private currentShiftCfg: ShiftConfig = SHIFTS[0];
  private latency = 12;
  private latencySum = 0;
  private latencySamples = 0;
  private sortedCount = 0;
  private optimalCount = 0;
  private suboptimalCount = 0;
  private streak = 0;
  private shiftEpEarned = 0;
  private spawnTimer = 0;
  private elapsedShiftSec = 0;
  private spikeActive = false;
  private spikeTimer = 0;
  private triggeredSpikes: Set<number> = new Set();

  // Tools
  private toolCharges: Record<ToolId, number> = { sweep: 0, overclock: 0, drone: 0 };
  private toolTimers: Record<ToolId, number> = { sweep: 0, overclock: 0, drone: 0 };
  private droneActionCooldown = 0;

  // Interactive tutorial (Shift 1)
  private tutorialStep = -1; // -1 = inactive, 0 = undo->stack, 1 = printer->queue, 2 = done banner
  private tutorialBannerTimer = 0;

  // Bound resize handler reference for clean shutdown
  private boundOnResize?: (gameSize: Phaser.Structs.Size) => void;
  private hudSyncAccum = 0;

  constructor() {
    super('WarehouseScene');
  }

  public bindHooks(hooks: SceneHooks): void {
    this.hooks = hooks;
  }

  public preload(): void {
    this.load.image('warehouse_floor', 'assets/backgrounds/warehouse_floor.png');
    Object.values(CONTAINERS).forEach((c) => {
      this.load.image(c.spriteKey, c.spritePath);
    });
    this.load.image('crate_workload', 'assets/sprites/crate_workload.png');
    this.load.image('crate_corrupted', 'assets/sprites/crate_corrupted.png');
    this.load.image('drone_router', 'assets/sprites/drone_router.png');
  }

  public create(): void {
    this.viewW = this.scale.width || window.innerWidth || 1280;
    this.viewH = this.scale.height || window.innerHeight || 720;

    // Seamless bright warehouse floor
    this.floorTile = this.add.tileSprite(0, 0, this.viewW, this.viewH, 'warehouse_floor');
    this.floorTile.setOrigin(0, 0);
    this.floorTile.setTileScale(0.32, 0.32);
    this.floorTile.setDepth(0);

    this.beltGfx = this.add.graphics().setDepth(5);
    this.beltRollersGfx = this.add.graphics().setDepth(6);
    this.tetherGfx = this.add.graphics().setDepth(45);
    this.tutorialArrowGfx = this.add.graphics().setDepth(18);
    this.droneBeamGfx = this.add.graphics().setDepth(48);

    this.droneSprite = this.add.image(-200, -200, 'drone_router').setDepth(49).setVisible(false);

    // Build initial preview stations (all 5 visible behind title screen!)
    this.rebuildStations(['array', 'linkedlist', 'stack', 'queue', 'bst']);
    this.applyLayout(this.viewW, this.viewH);

    // Global pointer handlers for drag & click-to-place
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.handlePointerMove(pointer);
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      this.handlePointerUp(pointer);
    });

    // Keyboard shortcuts
    this.input.keyboard?.on('keydown-ONE', () => this.triggerTool('sweep'));
    this.input.keyboard?.on('keydown-TWO', () => this.triggerTool('overclock'));
    this.input.keyboard?.on('keydown-THREE', () => this.triggerTool('drone'));

    this.boundOnResize = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.boundOnResize);

    this.events.once('shutdown', () => {
      if (this.boundOnResize) {
        this.scale.off('resize', this.boundOnResize);
      }
      this.clearAllCrates();
      this.clearStations();
    });
  }

  public startShift(shiftNumber: number, isEndless = false): void {
    this.hooks.audio.unlockAndStartBgm();
    this.clearAllCrates();
    this.guideQueue = [];
    this.paused = false;
    this.screenState = 'playing';

    this.currentShiftCfg = isEndless
      ? ENDLESS_SHIFT
      : SHIFTS[Math.max(0, Math.min(SHIFTS.length - 1, shiftNumber - 1))];

    const save = this.hooks.getSave();
    const extraCap = save.upgrades.capacitor;

    this.latency = 12;
    this.latencySum = 0;
    this.latencySamples = 0;
    this.sortedCount = 0;
    this.optimalCount = 0;
    this.suboptimalCount = 0;
    this.streak = 0;
    this.shiftEpEarned = 0;
    this.elapsedShiftSec = 0;
    this.spawnTimer = 0.7;
    this.spikeActive = false;
    this.spikeTimer = 0;
    this.triggeredSpikes.clear();
    this.selectedCrateId = null;
    this.draggingCrate = null;
    this.hoveredStationId = null;

    this.toolCharges = {
      sweep: this.currentShiftCfg.toolsUnlocked.includes('sweep') ? 2 + extraCap : 0,
      overclock: this.currentShiftCfg.toolsUnlocked.includes('overclock') ? 1 + extraCap : 0,
      drone: this.currentShiftCfg.toolsUnlocked.includes('drone') ? 1 + extraCap : 0,
    };
    this.toolTimers = { sweep: 0, overclock: 0, drone: 0 };
    this.droneSprite.setVisible(false);
    this.droneBeamGfx.clear();

    this.rebuildStations(this.currentShiftCfg.containers);
    this.applyLayout(this.viewW, this.viewH);

    // Interactive tutorial on Shift 1 if not yet completed
    if (this.currentShiftCfg.shiftNumber === 1 && !save.tutorialCompleted) {
      this.tutorialStep = 0;
      this.tutorialBannerTimer = 0;
      this.spawnSpecificWorkload('browser_undo');
      this.hooks.onTutorialBanner(
        'TUTORIAL 1/2',
        'Drag "Browser Undo" (or tap it, then tap) to the amber LIFO STACK! Newest action comes off first.'
      );
    } else {
      this.tutorialStep = -1;
      this.hooks.onTutorialBanner(null, null);
    }

    // Queue pop-up explanations for newly introduced containers/tools in this shift
    this.queueShiftGuides(save);
    this.emitHud();
  }

  public returnToTitle(): void {
    this.screenState = 'title';
    this.paused = false;
    this.clearAllCrates();
    this.droneSprite.setVisible(false);
    this.droneBeamGfx.clear();
    this.tetherGfx.clear();
    this.tutorialArrowGfx.clear();
    this.rebuildStations(['array', 'linkedlist', 'stack', 'queue', 'bst']);
    this.applyLayout(this.viewW, this.viewH);
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public dismissCurrentGuide(): void {
    if (this.guideQueue.length > 0) {
      const next = this.guideQueue.shift()!;
      this.hooks.onShowGuide(next);
    } else {
      this.paused = false;
    }
  }

  private queueShiftGuides(save: SaveData): void {
    const candidates: string[] = [];
    if (this.currentShiftCfg.containers.includes('array')) candidates.push('array');
    if (this.currentShiftCfg.toolsUnlocked.includes('overclock')) candidates.push('overclock');
    if (this.currentShiftCfg.containers.includes('linkedlist')) candidates.push('linkedlist');
    if (this.currentShiftCfg.containers.includes('bst')) candidates.push('bst');

    for (const key of candidates) {
      if (!save.seenGuides.includes(key) && GUIDES[key]) {
        save.seenGuides.push(key);
        this.guideQueue.push(GUIDES[key]);
      }
    }
    if (this.guideQueue.length > 0) {
      this.hooks.onSaveChanged();
      this.paused = true;
      const first = this.guideQueue.shift()!;
      this.hooks.onShowGuide(first);
    }
  }

  private maybeTriggerGuide(key: string): void {
    const save = this.hooks.getSave();
    if (!save.seenGuides.includes(key) && GUIDES[key]) {
      save.seenGuides.push(key);
      this.hooks.onSaveChanged();
      this.paused = true;
      this.hooks.onShowGuide(GUIDES[key]);
    }
  }

  public triggerTool(tool: ToolId): boolean {
    if (this.screenState !== 'playing' || this.paused) return false;
    if (!this.currentShiftCfg.toolsUnlocked.includes(tool)) return false;
    if (this.toolCharges[tool] <= 0 || this.toolTimers[tool] > 0) return false;

    const save = this.hooks.getSave();
    const bonusDur = save.upgrades.drone * 3;

    if (tool === 'sweep') {
      this.toolCharges.sweep -= 1;
      this.hooks.audio.playSfx('sweep', { volume: 0.75 });
      let cleared = 0;

      // Unfreeze all frozen containers
      this.stations.forEach((st) => {
        if (st.frozen) {
          st.frozen = false;
          st.freezeOverlay.setVisible(false);
          st.freezeTag.setVisible(false);
          this.spawnBurst(st.x, st.y, 0x38bdf8);
          cleared++;
        }
      });

      // Zap any corrupted packets on the belt
      for (let i = this.crates.length - 1; i >= 0; i--) {
        const c = this.crates[i];
        if (c.isCorrupted) {
          this.spawnBurst(c.root.x, c.root.y, 0xf43f5e);
          this.spawnFloatingText(c.root.x, c.root.y - 30, 'SWEPT!', '#38bdf8');
          this.destroyCrate(c);
          cleared++;
        }
      }

      if (cleared === 0) {
        this.latency = Math.max(0, this.latency - 6);
        this.spawnFloatingText(this.viewW * 0.5, this.beltY - 55, 'MEMORY CLEANED! -6% LATENCY', '#38bdf8');
      } else {
        this.latency = Math.max(0, this.latency - 10);
        this.spawnFloatingText(this.viewW * 0.5, this.beltY - 55, `MEMORY SWEEP! ${cleared} CLEARED`, '#38bdf8');
      }
      this.emitHud();
      return true;
    }

    if (tool === 'overclock') {
      this.toolCharges.overclock -= 1;
      this.toolTimers.overclock = 8 + bonusDur;
      this.latency = Math.max(0, this.latency - 12);
      this.hooks.audio.playSfx('overclock', { volume: 0.7 });
      this.spawnFloatingText(this.viewW * 0.5, this.beltY - 55, 'OVERCLOCK BOOST! 2x EP & COOLING', '#facc15');
      this.emitHud();
      return true;
    }

    if (tool === 'drone') {
      this.toolCharges.drone -= 1;
      this.toolTimers.drone = 9 + bonusDur;
      this.droneActionCooldown = 0.25;
      this.hooks.audio.playSfx('drone', { volume: 0.72 });
      this.droneSprite.setVisible(true);
      this.droneSprite.setPosition(this.viewW * 0.5, this.beltY - 90);
      this.spawnFloatingText(this.viewW * 0.5, this.beltY - 55, 'AUTO-ROUTER DRONE DEPLOYED!', '#22d3ee');
      this.emitHud();
      return true;
    }

    return false;
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.stepSimulation(dt);
  }

  public sim(seconds: number): void {
    const steps = Math.max(1, Math.ceil(seconds / 0.016));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      this.stepSimulation(dt);
    }
  }

  private stepSimulation(dt: number): void {
    // Animate floor shimmer & belt rollers even on title screen for a live world!
    const beltSpeed =
      this.screenState === 'playing' && !this.paused
        ? this.getEffectiveBeltSpeed()
        : 34;

    this.beltScrollOffset = (this.beltScrollOffset + beltSpeed * dt) % 44;
    this.drawBeltRollers();

    if (this.screenState !== 'playing' || this.paused) {
      this.drawTutorialArrow(dt);
      return;
    }

    this.elapsedShiftSec += dt;
    this.latencySum += this.latency * dt;
    this.latencySamples += dt;

    // Tutorial completion banner timeout
    if (this.tutorialStep === 2 && this.tutorialBannerTimer > 0) {
      this.tutorialBannerTimer -= dt;
      if (this.tutorialBannerTimer <= 0) {
        this.tutorialStep = -1;
        this.hooks.onTutorialBanner(null, null);
      }
    }

    // Tool timers
    if (this.toolTimers.overclock > 0) {
      this.toolTimers.overclock = Math.max(0, this.toolTimers.overclock - dt);
      this.latency = Math.max(0, this.latency - 2.6 * dt);
    }

    if (this.toolTimers.drone > 0) {
      this.toolTimers.drone = Math.max(0, this.toolTimers.drone - dt);
      this.updateDrone(dt);
      if (this.toolTimers.drone <= 0) {
        this.droneSprite.setVisible(false);
        this.droneBeamGfx.clear();
      }
    }

    // Traffic spikes
    if (this.spikeActive) {
      this.spikeTimer -= dt;
      if (this.spikeTimer <= 0) {
        this.spikeActive = false;
      }
    } else if (!this.currentShiftCfg.isEndless && this.currentShiftCfg.targetWorkloads > 0) {
      const progress = this.sortedCount / this.currentShiftCfg.targetWorkloads;
      this.currentShiftCfg.spikeAtProgress.forEach((threshold, idx) => {
        if (!this.triggeredSpikes.has(idx) && progress >= threshold) {
          this.triggeredSpikes.add(idx);
          this.startTrafficSpike();
        }
      });
    } else if (this.currentShiftCfg.isEndless) {
      // Trigger periodic traffic spikes every ~32 seconds in Endless
      const waveIdx = Math.floor(this.elapsedShiftSec / 32);
      if (waveIdx > 0 && !this.triggeredSpikes.has(waveIdx)) {
        this.triggeredSpikes.add(waveIdx);
        this.startTrafficSpike();
      }
    }

    // Spawning crates (paused during interactive tutorial steps 0 & 1)
    if (this.tutorialStep !== 0 && this.tutorialStep !== 1) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.crates.length < 7) {
        this.spawnNextCrate();
        this.spawnTimer = this.getEffectiveSpawnInterval();
      }
    }

    // Move crates on belt & accumulate wait-time latency
    const beltSpan = Math.max(200, this.beltRightX - this.beltLeftX);
    const save = this.hooks.getSave();
    const beltUpgradeCooling = 1 - save.upgrades.belts * 0.14;

    for (let i = this.crates.length - 1; i >= 0; i--) {
      const crate = this.crates[i];
      if (crate.flying) continue;
      crate.ageSec += dt;

      if (!crate.dragging) {
        // In tutorial steps 0 & 1, gently hold crate near center so kid/parent never loses it!
        const tutorialHold =
          (this.tutorialStep === 0 || this.tutorialStep === 1) && crate.beltProgress >= 0.45;
        if (!tutorialHold) {
          crate.beltProgress += (beltSpeed * dt) / beltSpan;
        }
        const targetX = this.beltLeftX + crate.beltProgress * beltSpan;
        crate.root.x = targetX;
        crate.root.y = this.beltY - 12 + Math.sin(crate.ageSec * 4) * 2;
      }

      // Draw urgency bar if crate is past 55% of belt
      this.drawCrateUrgency(crate);

      // Waiting too long past 70% gently raises latency
      if (!crate.isCorrupted && crate.beltProgress > 0.7 && this.tutorialStep < 0) {
        this.latency = Math.min(100, this.latency + 2.4 * beltUpgradeCooling * dt);
      }

      // Reached end of conveyor belt!
      if (crate.beltProgress >= 1.0 && !crate.dragging) {
        this.handleBeltOverflow(crate);
      }
    }

    // Passive gentle latency recovery when belt is clear and no containers frozen
    const anyFrozen = this.getFrozenContainers().length > 0;
    if (anyFrozen) {
      this.latency = Math.min(100, this.latency + 1.8 * dt);
    } else if (this.crates.length === 0 && this.latency > 10) {
      this.latency = Math.max(10, this.latency - 2.5 * dt);
    }

    // Draw tether if dragging or selected
    this.drawTether();
    this.drawTutorialArrow(dt);

    // Check latency overload
    if (this.latency >= 100 && this.tutorialStep < 0) {
      this.triggerGameOver();
      return;
    }

    // Periodic HUD sync
    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.08) {
      this.hudSyncAccum = 0;
      this.emitHud();
    }
  }

  private getEffectiveBeltSpeed(): number {
    let speed = this.currentShiftCfg.beltSpeedPxPerSec;
    if (this.currentShiftCfg.isEndless) {
      speed += Math.min(60, this.sortedCount * 1.1);
    }
    if (this.spikeActive) speed *= 1.32;
    if (this.isPortrait) speed *= 0.72;
    return speed;
  }

  private getEffectiveSpawnInterval(): number {
    let interval = this.currentShiftCfg.baseSpawnIntervalSec;
    if (this.currentShiftCfg.isEndless) {
      interval = Math.max(1.25, interval - this.sortedCount * 0.025);
    }
    if (this.spikeActive) interval *= 0.55;
    return interval;
  }

  private startTrafficSpike(): void {
    this.spikeActive = true;
    this.spikeTimer = 10;
    this.hooks.audio.playSfx('spike', { volume: 0.6 });
    this.maybeTriggerGuide('spike');
    this.emitHud();
  }

  private updateDrone(dt: number): void {
    // Gentle hover above belt
    const hoverX = this.viewW * 0.5 + Math.sin(this.elapsedShiftSec * 2.4) * Math.min(220, this.viewW * 0.25);
    const hoverY = this.beltY - (this.isPortrait ? 78 : 88) + Math.cos(this.elapsedShiftSec * 4) * 5;
    this.droneSprite.x = Phaser.Math.Linear(this.droneSprite.x, hoverX, Math.min(1, dt * 5));
    this.droneSprite.y = Phaser.Math.Linear(this.droneSprite.y, hoverY, Math.min(1, dt * 5));

    this.droneBeamGfx.clear();
    this.droneActionCooldown -= dt;
    if (this.droneActionCooldown > 0) return;

    // Find rightmost normal crate not currently dragging/flying
    const targetCrate = this.crates
      .filter((c) => !c.isCorrupted && !c.dragging && !c.flying && c.workload)
      .sort((a, b) => b.beltProgress - a.beltProgress)[0];

    if (!targetCrate || !targetCrate.workload) return;
    const destStation = this.stations.get(targetCrate.workload.optimal);
    if (!destStation || destStation.frozen) return;

    // Draw tractor beam & zip crate into optimal container!
    this.droneBeamGfx.lineStyle(4, 0x22d3ee, 0.85);
    this.droneBeamGfx.lineBetween(this.droneSprite.x, this.droneSprite.y + 18, targetCrate.root.x, targetCrate.root.y);
    this.droneActionCooldown = 0.72;
    this.deliverCrateToStation(targetCrate, destStation, true);
  }

  private spawnNextCrate(): void {
    // Chance to spawn corrupted memory packet on shifts 3+
    if (
      this.currentShiftCfg.corruptedChance > 0 &&
      Math.random() < this.currentShiftCfg.corruptedChance &&
      !this.crates.some((c) => c.isCorrupted)
    ) {
      this.spawnCorruptedPacket();
      this.maybeTriggerGuide('corrupted');
      return;
    }

    const allowed = this.currentShiftCfg.containers;
    const pool = WORKLOADS.filter((w) => allowed.includes(w.optimal));
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    this.createCrateEntity(chosen, false);
  }

  private spawnSpecificWorkload(workloadId: string): void {
    const def = WORKLOADS.find((w) => w.id === workloadId) || WORKLOADS[0];
    this.createCrateEntity(def, false);
  }

  private spawnCorruptedPacket(): void {
    this.createCrateEntity(null, true);
  }

  private createCrateEntity(workload: WorkloadDef | null, isCorrupted: boolean): void {
    const id = `crate_${++this.crateCounter}`;
    const root = this.add.container(this.beltLeftX, this.beltY - 12).setDepth(30);

    const selectRing = this.add.circle(0, 6, 42, 0x22d3ee, 0.16);
    selectRing.setStrokeStyle(3, 0x22d3ee, 0.95);
    selectRing.setVisible(false);

    const spriteScale = this.isPortrait ? 0.25 : 0.28;
    const sprite = this.add.image(0, 4, isCorrupted ? 'crate_corrupted' : 'crate_workload');
    sprite.setScale(spriteScale);

    // Crisp readable floating card above the crate
    const cardW = this.isPortrait ? 136 : 156;
    const cardH = 44;
    const cardBg = this.add.graphics();
    cardBg.fillStyle(isCorrupted ? 0x881337 : 0x0f172a, 0.94);
    cardBg.fillRoundedRect(-cardW / 2, -68, cardW, cardH, 10);
    cardBg.lineStyle(2, isCorrupted ? 0xf43f5e : 0x38bdf8, 0.9);
    cardBg.strokeRoundedRect(-cardW / 2, -68, cardW, cardH, 10);

    const titleText = this.add
      .text(0, -56, isCorrupted ? 'CORRUPTED PACKET' : workload!.title, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: this.isPortrait ? '12px' : '13px',
        color: isCorrupted ? '#fda4af' : '#ffffff',
        align: 'center',
      })
      .setOrigin(0.5);

    const hintText = this.add
      .text(0, -37, isCorrupted ? 'Freezes container!' : workload!.hint, {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: this.isPortrait ? '10px' : '11px',
        color: isCorrupted ? '#fecdd3' : '#93c5fd',
        align: 'center',
      })
      .setOrigin(0.5);

    const urgencyBar = this.add.graphics();

    root.add([selectRing, sprite, cardBg, titleText, hintText, urgencyBar]);

    // Generous interactive hit area covering crate + label card
    const hitArea = new Phaser.Geom.Rectangle(-cardW / 2, -68, cardW, 114);
    root.setInteractive(hitArea, Phaser.Geom.Rectangle.Contains);
    root.input!.cursor = 'grab';

    const entity: CrateEntity = {
      id,
      isCorrupted,
      workload,
      root,
      sprite,
      selectRing,
      cardBg,
      titleText,
      hintText,
      urgencyBar,
      beltProgress: 0.02,
      dragging: false,
      flying: false,
      ageSec: 0,
    };

    root.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screenState !== 'playing' || this.paused || entity.flying) return;

      if (entity.isCorrupted) {
        // Clicking/tapping a corrupted packet triggers Memory Sweep if available!
        if (!this.triggerTool('sweep')) {
          this.hooks.audio.playSfx('suboptimal', { volume: 0.5 });
          this.spawnFloatingText(entity.root.x, entity.root.y - 50, 'No Memory Sweep charges!', '#fb7185');
        }
        return;
      }

      this.hooks.audio.playSfx('pickup', { volume: 0.55 });
      this.selectCrate(entity.id);
      this.draggingCrate = entity;
      this.dragStartPos = { x: pointer.x, y: pointer.y };
      this.dragMoved = false;
      entity.root.setDepth(55);
    });

    this.crates.push(entity);
  }

  private selectCrate(id: string | null): void {
    this.selectedCrateId = id;
    this.crates.forEach((c) => {
      c.selectRing.setVisible(c.id === id);
    });
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.draggingCrate || this.paused) return;
    const dist = Phaser.Math.Distance.Between(
      this.dragStartPos.x,
      this.dragStartPos.y,
      pointer.x,
      pointer.y
    );
    if (dist > 7) {
      this.dragMoved = true;
      this.draggingCrate.dragging = true;
    }
    if (this.draggingCrate.dragging) {
      this.draggingCrate.root.x = pointer.x;
      this.draggingCrate.root.y = pointer.y;
      this.draggingCrate.root.setScale(1.08);
      this.hoveredStationId = this.findStationAt(pointer.x, pointer.y);
      this.updateStationHoverHighlights();
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (!this.draggingCrate) return;
    const crate = this.draggingCrate;
    this.draggingCrate = null;
    crate.root.setScale(1);
    crate.root.setDepth(30);

    if (this.dragMoved && crate.dragging) {
      crate.dragging = false;
      const stationId = this.findStationAt(pointer.x, pointer.y);
      this.hoveredStationId = null;
      this.updateStationHoverHighlights();

      if (stationId) {
        const station = this.stations.get(stationId)!;
        this.deliverCrateToStation(crate, station, false);
      } else {
        // Snap back to conveyor belt
        const beltSpan = Math.max(200, this.beltRightX - this.beltLeftX);
        crate.root.x = this.beltLeftX + crate.beltProgress * beltSpan;
        crate.root.y = this.beltY - 12;
      }
    } else {
      // Quick tap/click keeps crate selected for accessible click-to-container placement
      crate.dragging = false;
    }
  }

  private findStationAt(x: number, y: number): ContainerId | null {
    let closest: ContainerId | null = null;
    let bestDist = Infinity;
    this.stations.forEach((st) => {
      const d = Phaser.Math.Distance.Between(x, y, st.x, st.y);
      if (d <= st.hitRadius && d < bestDist) {
        bestDist = d;
        closest = st.id;
      }
    });
    return closest;
  }

  private updateStationHoverHighlights(): void {
    this.stations.forEach((st) => {
      const hovered = st.id === this.hoveredStationId && !st.frozen;
      st.ring.setVisible(hovered);
      const targetScale = hovered ? st.baseScale * 1.09 : st.baseScale;
      st.sprite.setScale(targetScale);
    });
  }

  private deliverCrateToStation(
    crate: CrateEntity,
    station: ContainerStation,
    byDrone: boolean
  ): void {
    if (station.frozen) {
      this.hooks.audio.playSfx('freeze', { volume: 0.6 });
      this.spawnFloatingText(station.x, station.y - 50, 'FROZEN! Use Memory Sweep (1)', '#38bdf8');
      const beltSpan = Math.max(200, this.beltRightX - this.beltLeftX);
      crate.root.x = this.beltLeftX + crate.beltProgress * beltSpan;
      crate.root.y = this.beltY - 12;
      return;
    }

    if (!crate.workload) return;

    // Tutorial gate: during Shift 1 guided steps, gently guide player if they pick wrong container
    if (this.tutorialStep === 0 && station.id !== 'stack') {
      this.hooks.audio.playSfx('suboptimal', { volume: 0.5 });
      this.spawnFloatingText(station.x, station.y - 55, 'Try the amber LIFO STACK!', '#f59e0b');
      const beltSpan = Math.max(200, this.beltRightX - this.beltLeftX);
      crate.root.x = this.beltLeftX + crate.beltProgress * beltSpan;
      crate.root.y = this.beltY - 12;
      return;
    }
    if (this.tutorialStep === 1 && station.id !== 'queue') {
      this.hooks.audio.playSfx('suboptimal', { volume: 0.5 });
      this.spawnFloatingText(station.x, station.y - 55, 'Try the coral FIFO QUEUE!', '#f97316');
      const beltSpan = Math.max(200, this.beltRightX - this.beltLeftX);
      crate.root.x = this.beltLeftX + crate.beltProgress * beltSpan;
      crate.root.y = this.beltY - 12;
      return;
    }

    crate.flying = true;
    crate.dragging = false;
    if (this.selectedCrateId === crate.id) {
      this.selectCrate(null);
    }

    const workload = crate.workload;
    const isOptimal = workload.optimal === station.id;

    // Zip animation into container
    this.tweens.add({
      targets: crate.root,
      x: station.x,
      y: station.y - 10,
      scaleX: 0.25,
      scaleY: 0.25,
      alpha: 0.2,
      duration: byDrone ? 240 : 170,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.destroyCrate(crate);
        this.resolveDelivery(workload, station, isOptimal);
      },
    });
  }

  private resolveDelivery(
    workload: WorkloadDef,
    station: ContainerStation,
    isOptimal: boolean
  ): void {
    if (this.screenState !== 'playing') return;

    const save = this.hooks.getSave();
    this.sortedCount += 1;

    // Bounce station sprite
    this.tweens.add({
      targets: station.sprite,
      scaleX: station.baseScale * 1.14,
      scaleY: station.baseScale * 0.9,
      duration: 90,
      yoyo: true,
      ease: 'Quad.easeOut',
    });

    if (isOptimal) {
      this.optimalCount += 1;
      this.streak += 1;
      const coolAmount = 7 + save.upgrades.belts * 2;
      this.latency = Math.max(0, this.latency - coolAmount);

      const mult = this.toolTimers.overclock > 0 ? 2 : 1;
      const epGain = (15 + Math.min(20, this.streak * 2)) * mult;
      this.shiftEpEarned += epGain;
      save.ep += epGain;

      this.hooks.audio.playOptimal(this.streak);
      this.spawnBurst(station.x, station.y - 10, CONTAINERS[station.id].colorNum);
      this.spawnFloatingText(
        station.x,
        station.y - 54,
        `${workload.fastLabel} +${epGain} EP`,
        '#16a34a'
      );
      navigator.vibrate?.(12);
    } else {
      this.suboptimalCount += 1;
      this.streak = 0;
      const penalty = Math.max(10, 17 - save.upgrades.belts * 2);
      this.latency = Math.min(100, this.latency + penalty);

      this.hooks.audio.playSfx('suboptimal', { volume: 0.65 });
      station.sprite.setTint(0xf43f5e).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(150, () => {
        station.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      });
      this.spawnFloatingText(
        station.x,
        station.y - 54,
        `${workload.slowLabel}`,
        '#e11d48'
      );
      navigator.vibrate?.(25);
    }

    // Advance interactive tutorial
    if (this.tutorialStep === 0 && isOptimal) {
      this.tutorialStep = 1;
      this.spawnSpecificWorkload('printer_spool');
      this.hooks.onTutorialBanner(
        'TUTORIAL 2/2',
        'Awesome! Now route "Printer Spool" to the coral FIFO QUEUE (First-In, First-Out)!'
      );
    } else if (this.tutorialStep === 1 && isOptimal) {
      this.tutorialStep = 2;
      this.tutorialBannerTimer = 4.5;
      save.tutorialCompleted = true;
      this.hooks.onSaveChanged();
      this.hooks.onTutorialBanner(
        'READY TO RUSH!',
        'Great job! Keep the Big-O Latency Meter GREEN to earn an S-Rank Medal & upgrade points!'
      );
      this.spawnTimer = 1.0;
    }

    this.emitHud();

    // Check shift completion
    if (
      !this.currentShiftCfg.isEndless &&
      this.currentShiftCfg.targetWorkloads > 0 &&
      this.sortedCount >= this.currentShiftCfg.targetWorkloads
    ) {
      this.completeShift();
    }
  }

  private handleBeltOverflow(crate: CrateEntity): void {
    const x = crate.root.x;
    const y = crate.root.y;

    if (crate.isCorrupted) {
      this.destroyCrate(crate);
      this.freezeRandomContainer();
      return;
    }

    this.destroyCrate(crate);
    this.streak = 0;
    this.suboptimalCount += 1;
    this.latency = Math.min(100, this.latency + 14);
    this.hooks.audio.playSfx('suboptimal', { volume: 0.65 });
    this.spawnFloatingText(x - 40, y - 40, 'DROPPED! +14% LATENCY', '#e11d48');
    this.emitHud();
  }

  private freezeRandomContainer(): void {
    const candidates = Array.from(this.stations.values()).filter((s) => !s.frozen);
    if (candidates.length === 0) return;
    const target = candidates[Math.floor(Math.random() * candidates.length)];
    target.frozen = true;
    target.freezeOverlay.setVisible(true);
    target.freezeTag.setVisible(true);
    this.hooks.audio.playSfx('freeze', { volume: 0.72 });
    this.spawnBurst(target.x, target.y, 0x38bdf8);
    this.spawnFloatingText(target.x, target.y - 60, 'CONTAINER FROZEN!', '#0284c7');
    this.emitHud();
  }

  private completeShift(): void {
    this.screenState = 'shop';
    this.paused = true;
    this.clearAllCrates();
    this.droneSprite.setVisible(false);
    this.droneBeamGfx.clear();
    this.tetherGfx.clear();
    this.tutorialArrowGfx.clear();

    const totalAttempts = Math.max(1, this.optimalCount + this.suboptimalCount);
    const accuracy = (this.optimalCount / totalAttempts) * 100;
    const avgLatency = this.latencySamples > 0 ? this.latencySum / this.latencySamples : this.latency;

    let rank: RankGrade = 'C';
    let rankBonus = 25;
    if (avgLatency < 28 && accuracy >= 90) {
      rank = 'S';
      rankBonus = 90;
    } else if (avgLatency < 45 && accuracy >= 78) {
      rank = 'A';
      rankBonus = 65;
    } else if (avgLatency < 65 && accuracy >= 62) {
      rank = 'B';
      rankBonus = 40;
    }

    const save = this.hooks.getSave();
    this.shiftEpEarned += rankBonus;
    save.ep += rankBonus;
    save.highestShiftCompleted = Math.max(save.highestShiftCompleted, this.currentShiftCfg.shiftNumber);
    save.currentShift = Math.min(5, this.currentShiftCfg.shiftNumber + 1);
    if (save.highestShiftCompleted >= 5) {
      save.upgrades.endlessUnlocked = true;
    }
    save.shiftRanks[String(this.currentShiftCfg.shiftNumber)] = rank;
    this.hooks.onSaveChanged();

    this.hooks.audio.playSfx('shift_complete', { volume: 0.75 });

    this.hooks.onShiftComplete({
      shiftNumber: this.currentShiftCfg.shiftNumber,
      isEndless: false,
      sortedCount: this.sortedCount,
      optimalCount: this.optimalCount,
      suboptimalCount: this.suboptimalCount,
      avgLatency,
      accuracy,
      rank,
      epEarned: this.shiftEpEarned,
      totalEp: save.ep,
    });
  }

  private triggerGameOver(): void {
    this.screenState = 'gameover';
    this.paused = true;
    this.clearAllCrates();
    this.droneSprite.setVisible(false);
    this.droneBeamGfx.clear();
    this.tetherGfx.clear();

    const save = this.hooks.getSave();
    if (this.currentShiftCfg.isEndless) {
      save.bestEndlessScore = Math.max(save.bestEndlessScore, this.sortedCount);
      this.hooks.onSaveChanged();
    }
    this.hooks.audio.playSfx('freeze', { volume: 0.7 });
    this.hooks.onGameOver(Boolean(this.currentShiftCfg.isEndless), this.sortedCount, save.bestEndlessScore);
  }

  private rebuildStations(containerIds: ContainerId[]): void {
    this.clearStations();

    containerIds.forEach((id) => {
      const def = CONTAINERS[id];
      const root = this.add.container(0, 0).setDepth(20);

      const shadow = this.add.ellipse(0, 42, 130, 44, 0x0f172a, 0.16);
      const ring = this.add.circle(0, 8, 72, def.colorNum, 0.16);
      ring.setStrokeStyle(4, def.colorNum, 0.95);
      ring.setVisible(false);

      const sprite = this.add.image(0, 0, def.spriteKey);

      const freezeOverlay = this.add.graphics();
      freezeOverlay.fillStyle(0x38bdf8, 0.36);
      freezeOverlay.fillRoundedRect(-64, -64, 128, 122, 18);
      freezeOverlay.lineStyle(3, 0xe0f2fe, 0.95);
      freezeOverlay.strokeRoundedRect(-64, -64, 128, 122, 18);
      freezeOverlay.setVisible(false);

      const freezeTag = this.add
        .text(0, -10, 'FROZEN!\nSWEEP (1)', {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '14px',
          color: '#ffffff',
          backgroundColor: '#0284c7',
          padding: { x: 8, y: 4 },
          align: 'center',
        })
        .setOrigin(0.5)
        .setVisible(false);

      const badgeBg = this.add.graphics();
      const nameText = this.add
        .text(0, 62, def.shortName, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '14px',
          color: '#ffffff',
        })
        .setOrigin(0.5);

      const bigOText = this.add
        .text(0, 79, `${def.bigO} · ${def.tagline}`, {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '11px',
          color: '#e2e8f0',
        })
        .setOrigin(0.5);

      root.add([shadow, ring, sprite, freezeOverlay, freezeTag, badgeBg, nameText, bigOText]);

      // Click/tap container to deliver selected crate or sweep if frozen
      const hitArea = new Phaser.Geom.Circle(0, 6, 78);
      root.setInteractive(hitArea, Phaser.Geom.Circle.Contains);
      root.input!.cursor = 'pointer';

      const station: ContainerStation = {
        id,
        root,
        shadow,
        ring,
        sprite,
        freezeOverlay,
        freezeTag,
        badgeBg,
        nameText,
        bigOText,
        frozen: false,
        baseScale: 0.32,
        x: 0,
        y: 0,
        hitRadius: 86,
      };

      root.on('pointerdown', () => {
        if (this.screenState !== 'playing' || this.paused) return;
        if (station.frozen) {
          this.triggerTool('sweep');
          return;
        }
        if (this.selectedCrateId) {
          const crate = this.crates.find((c) => c.id === this.selectedCrateId && !c.flying);
          if (crate) {
            this.deliverCrateToStation(crate, station, false);
          }
        }
      });

      this.stations.set(id, station);
    });
  }

  private applyLayout(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(320, height);
    this.isPortrait = this.viewH > this.viewW * 1.05;

    if (this.floorTile) {
      this.floorTile.setSize(this.viewW, this.viewH);
    }

    const topSafe = this.isPortrait ? 132 : 94;
    const bottomSafe = this.isPortrait ? 92 : 84;
    const usableH = Math.max(220, this.viewH - topSafe - bottomSafe);

    this.beltLeftX = Math.max(20, this.viewW * 0.05);
    this.beltRightX = this.viewW - this.beltLeftX;
    this.beltHeight = this.isPortrait ? 64 : 78;
    this.beltY = topSafe + (this.isPortrait ? usableH * 0.24 : usableH * 0.28);

    this.drawBeltBase();
    this.drawBeltRollers();

    // Position container stations cleanly below the conveyor belt
    const list = Array.from(this.stations.values());
    const count = list.length;
    if (count === 0) return;

    const stationZoneTop = this.beltY + this.beltHeight * 0.5 + (this.isPortrait ? 66 : 74);
    const stationZoneBottom = this.viewH - bottomSafe - 52;
    const zoneH = Math.max(120, stationZoneBottom - stationZoneTop);

    list.forEach((st, index) => {
      const def = CONTAINERS[st.id];
      let x = this.viewW * 0.5;
      let y = stationZoneTop + zoneH * 0.5;
      let rowSlotWidth = this.viewW / Math.max(1, count);

      if (this.isPortrait && count >= 3) {
        const topRowCount = Math.ceil(count / 2);
        const isTopRow = index < topRowCount;
        const rowCount = isTopRow ? topRowCount : count - topRowCount;
        const col = isTopRow ? index : index - topRowCount;
        const marginX = 16;
        const spanX = Math.max(160, this.viewW - marginX * 2);
        rowSlotWidth = spanX / rowCount;
        x = marginX + (spanX * (col + 0.5)) / rowCount;
        y = stationZoneTop + (isTopRow ? zoneH * 0.22 : zoneH * 0.76);
      } else {
        const marginX = this.isPortrait ? 18 : Math.max(64, this.viewW * 0.07);
        const spanX = Math.max(220, this.viewW - marginX * 2);
        rowSlotWidth = spanX / count;
        x = marginX + (spanX * (index + 0.5)) / count;
        // Gentle staggered arc for 4-5 stations in landscape so badges never collide
        const arcOffset = count >= 4 && index % 2 === 1 ? Math.min(26, zoneH * 0.14) : 0;
        y = stationZoneTop + zoneH * 0.44 + arcOffset;
      }

      // Normalize sprite scale using opaque body dimensions so all 5 stations feel balanced
      const targetVisualH = this.isPortrait ? (count >= 4 ? 86 : 104) : Math.min(132, Math.max(96, zoneH * 0.55));
      const targetVisualW = this.isPortrait
        ? Math.min(126, rowSlotWidth - 20)
        : Math.min(168, rowSlotWidth - 24);
      const scale = Math.min(targetVisualH / def.bodyHeight, targetVisualW / def.bodyWidth);

      st.x = x;
      st.y = y;
      st.baseScale = scale;
      st.hitRadius = this.isPortrait ? 68 : 88;
      st.root.setPosition(x, y);
      st.sprite.setScale(scale);
      st.shadow.setPosition(0, targetVisualH * 0.42);
      st.shadow.setSize(targetVisualW * 0.84, 34);
      st.ring.setRadius(Math.max(50, targetVisualW * 0.46));

      const badgeW = Math.max(106, Math.min(166, rowSlotWidth - 12));
      const badgeY = targetVisualH * 0.46;
      st.badgeBg.clear();
      st.badgeBg.fillStyle(0x0f172a, 0.92);
      st.badgeBg.fillRoundedRect(-badgeW / 2, badgeY, badgeW, 38, 10);
      st.badgeBg.lineStyle(2, def.colorNum, 0.95);
      st.badgeBg.strokeRoundedRect(-badgeW / 2, badgeY, badgeW, 38, 10);

      st.nameText.setPosition(0, badgeY + 12);
      st.nameText.setFontSize(this.isPortrait ? '12px' : '13px');
      st.bigOText.setPosition(0, badgeY + 27);
      st.bigOText.setFontSize('10px');
      st.bigOText.setText(`${def.bigO} · ${this.isPortrait ? def.tagline.split(' ')[0] : def.tagline}`);
    });
  }

  private drawBeltBase(): void {
    this.beltGfx.clear();
    const x = this.beltLeftX - 10;
    const y = this.beltY - this.beltHeight / 2;
    const w = this.beltRightX - this.beltLeftX + 20;
    const h = this.beltHeight;

    // Soft drop shadow
    this.beltGfx.fillStyle(0x0f172a, 0.16);
    this.beltGfx.fillRoundedRect(x, y + 10, w, h, 18);

    // Metallic rails
    this.beltGfx.fillStyle(0x334155, 1);
    this.beltGfx.fillRoundedRect(x, y, w, h, 16);
    this.beltGfx.lineStyle(3, 0x0ea5e9, 0.85);
    this.beltGfx.strokeRoundedRect(x, y, w, h, 16);

    // Inner track
    this.beltGfx.fillStyle(0x1e293b, 1);
    this.beltGfx.fillRoundedRect(x + 8, y + 8, w - 16, h - 16, 10);

    // Overflow danger sensor at right end
    this.beltGfx.fillStyle(0xf43f5e, 0.28);
    this.beltGfx.fillRoundedRect(this.beltRightX - 36, y + 8, 36, h - 16, 8);
    this.beltGfx.lineStyle(2, 0xf43f5e, 0.8);
    this.beltGfx.strokeLineShape(new Phaser.Geom.Line(this.beltRightX - 36, y + 8, this.beltRightX - 36, y + h - 8));
  }

  private drawBeltRollers(): void {
    this.beltRollersGfx.clear();
    const y = this.beltY;
    const halfH = this.beltHeight * 0.25;
    const color = this.spikeActive ? 0xfb7185 : this.toolTimers.overclock > 0 ? 0xfde047 : 0x38bdf8;
    this.beltRollersGfx.lineStyle(3, color, 0.42);

    for (let x = this.beltLeftX + this.beltScrollOffset; x < this.beltRightX - 24; x += 44) {
      this.beltRollersGfx.beginPath();
      this.beltRollersGfx.moveTo(x - 10, y - halfH);
      this.beltRollersGfx.lineTo(x + 4, y);
      this.beltRollersGfx.lineTo(x - 10, y + halfH);
      this.beltRollersGfx.strokePath();
    }
  }

  private drawCrateUrgency(crate: CrateEntity): void {
    crate.urgencyBar.clear();
    if (crate.isCorrupted || crate.dragging || crate.beltProgress < 0.55) return;
    const pct = Phaser.Math.Clamp((crate.beltProgress - 0.55) / 0.45, 0, 1);
    const barW = 90;
    const color = pct > 0.65 ? 0xf43f5e : 0xfacc15;
    crate.urgencyBar.fillStyle(0x0f172a, 0.85);
    crate.urgencyBar.fillRoundedRect(-barW / 2, 34, barW, 7, 3);
    crate.urgencyBar.fillStyle(color, 1);
    crate.urgencyBar.fillRoundedRect(-barW / 2, 34, barW * pct, 7, 3);
  }

  private drawTether(): void {
    this.tetherGfx.clear();
    if (!this.draggingCrate || !this.hoveredStationId) return;
    const st = this.stations.get(this.hoveredStationId);
    if (!st || st.frozen) return;
    this.tetherGfx.lineStyle(4, CONTAINERS[st.id].colorNum, 0.85);
    this.tetherGfx.lineBetween(this.draggingCrate.root.x, this.draggingCrate.root.y, st.x, st.y);
  }

  private drawTutorialArrow(_dt: number): void {
    this.tutorialArrowGfx.clear();
    if (this.screenState !== 'playing' || (this.tutorialStep !== 0 && this.tutorialStep !== 1)) return;
    const targetId: ContainerId = this.tutorialStep === 0 ? 'stack' : 'queue';
    const st = this.stations.get(targetId);
    const crate = this.crates[0];
    if (!st || !crate) return;

    const pulse = 0.65 + 0.35 * Math.sin(this.time.now * 0.008);
    this.tutorialArrowGfx.lineStyle(5, CONTAINERS[targetId].colorNum, pulse);
    this.tutorialArrowGfx.strokeCircle(st.x, st.y, st.ring.radius + 8 + pulse * 6);
    this.tutorialArrowGfx.lineStyle(3, 0x0ea5e9, pulse);
    this.tutorialArrowGfx.lineBetween(crate.root.x, crate.root.y + 18, st.x, st.y - 34);
  }

  private spawnBurst(x: number, y: number, color: number): void {
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
      const dot = this.add.circle(x, y, 5, color, 0.95).setDepth(60);
      const dist = 36 + Math.random() * 28;
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.2,
        duration: 380,
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, colorHex: string): void {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '16px',
        color: '#ffffff',
        backgroundColor: colorHex,
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(65);

    this.tweens.add({
      targets: label,
      y: y - 44,
      alpha: 0,
      duration: 1050,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private destroyCrate(crate: CrateEntity): void {
    const idx = this.crates.indexOf(crate);
    if (idx !== -1) this.crates.splice(idx, 1);
    if (this.selectedCrateId === crate.id) this.selectedCrateId = null;
    if (this.draggingCrate === crate) this.draggingCrate = null;
    crate.root.destroy();
  }

  private clearAllCrates(): void {
    while (this.crates.length > 0) {
      const c = this.crates.pop()!;
      c.root.destroy();
    }
    this.selectedCrateId = null;
    this.draggingCrate = null;
  }

  private clearStations(): void {
    this.stations.forEach((st) => st.root.destroy());
    this.stations.clear();
  }

  private getFrozenContainers(): ContainerId[] {
    const list: ContainerId[] = [];
    this.stations.forEach((st) => {
      if (st.frozen) list.push(st.id);
    });
    return list;
  }

  private emitHud(): void {
    if (!this.hooks) return;
    const save = this.hooks.getSave();
    this.hooks.onHudUpdate({
      shiftNumber: this.currentShiftCfg.shiftNumber,
      isEndless: Boolean(this.currentShiftCfg.isEndless),
      sortedCount: this.sortedCount,
      targetCount: this.currentShiftCfg.targetWorkloads,
      ep: save.ep,
      streak: this.streak,
      latency: this.latency,
      spikeActive: this.spikeActive,
      toolsUnlocked: this.currentShiftCfg.toolsUnlocked,
      toolCharges: { ...this.toolCharges },
      toolActiveTimers: { ...this.toolTimers },
      anyFrozen: this.getFrozenContainers().length > 0,
    });
  }

  public getSnapshot(): GameSnapshot {
    const save = this.hooks ? this.hooks.getSave() : { ep: 0 };
    return {
      screen: this.screenState,
      score: this.sortedCount * 100 + this.shiftEpEarned,
      lives: Math.max(0, Math.round(100 - this.latency)),
      shift: this.currentShiftCfg.shiftNumber,
      isEndless: Boolean(this.currentShiftCfg.isEndless),
      latency: Math.round(this.latency),
      ep: save.ep,
      streak: this.streak,
      sortedCount: this.sortedCount,
      targetCount: this.currentShiftCfg.targetWorkloads,
      paused: this.paused,
      frozenContainers: this.getFrozenContainers(),
      activeCrates: this.crates.length,
      tutorialStep: this.tutorialStep,
      player: {
        x: Math.round(this.viewW * 0.5),
        y: Math.round(this.beltY),
        selectedCrateId: this.selectedCrateId,
      },
    };
  }
}
