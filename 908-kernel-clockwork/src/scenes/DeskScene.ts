import Phaser from 'phaser';
import { PROCESS_TEMPLATES, SHIFTS } from '../config/shifts';
import { SoundManager } from '../audio/sound';
import { SchedulerSim } from '../sim/SchedulerSim';
import { ScreenMode, SimEvent } from '../types';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface DeskLayout {
  w: number;
  h: number;
  isPortrait: boolean;
  isCompact: boolean;
  hudRect: Rect;
  cpuRect: Rect;
  lanesArea: Rect;
  laneRects: Rect[];
  ramArea: Rect | null;
  ramSlotRects: Rect[];
  cratePos: { x: number; y: number; size: number };
  swapBtnRect: Rect;
}

interface FlyingSuitcase {
  sprite: Phaser.GameObjects.Image;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  t: number;
  duration: number;
}

interface FloatingText {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  size: number;
  life: number;
  maxLife: number;
}

export interface DeskSceneHooks {
  sound: SoundManager;
  onShiftVictory: (sim: SchedulerSim) => void;
  onShiftPanic: (sim: SchedulerSim) => void;
  onRequestPause: () => void;
  onScreenChange: (mode: ScreenMode) => void;
}

export class DeskScene extends Phaser.Scene {
  public sim!: SchedulerSim;
  public screenMode: ScreenMode = 'title';

  private hooks!: DeskSceneHooks;
  private layout!: DeskLayout;

  // Background & static/dynamic graphics
  private bgImage!: Phaser.GameObjects.Image;
  private panelGfx!: Phaser.GameObjects.Graphics;
  private dynamicGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  // CPU Hub
  private cpuSprite!: Phaser.GameObjects.Image;
  private cpuLabel!: Phaser.GameObjects.Text;
  private cpuSubLabel!: Phaser.GameObjects.Text;
  private beamCurrentY = 0;

  // HUD text elements
  private hudShiftText!: Phaser.GameObjects.Text;
  private hudTimerText!: Phaser.GameObjects.Text;
  private hudCpuText!: Phaser.GameObjects.Text;
  private hudRamText!: Phaser.GameObjects.Text;
  private hudStabText!: Phaser.GameObjects.Text;
  private hudScoreText!: Phaser.GameObjects.Text;
  private muteBtnRect: Rect = { x: 0, y: 0, w: 44, h: 36 };
  private pauseBtnRect: Rect = { x: 0, y: 0, w: 44, h: 36 };
  private muteBtnText!: Phaser.GameObjects.Text;
  private pauseBtnText!: Phaser.GameObjects.Text;

  // Lane UI objects (up to 4 lanes)
  private laneIcons: Phaser.GameObjects.Image[] = [];
  private laneNameTexts: Phaser.GameObjects.Text[] = [];
  private laneStatusTexts: Phaser.GameObjects.Text[] = [];
  private laneMetaTexts: Phaser.GameObjects.Text[] = [];
  private lanePriorityTexts: Phaser.GameObjects.Text[] = [];
  private lanePriorityRects: Rect[] = [];
  private laneKeyTexts: Phaser.GameObjects.Text[] = [];

  // Virtual Memory UI objects
  private ramHeaderText!: Phaser.GameObjects.Text;
  private ramSlotTexts: Phaser.GameObjects.Text[] = [];
  private crateSprite!: Phaser.GameObjects.Image;
  private crateCountText!: Phaser.GameObjects.Text;
  private swapBtnText!: Phaser.GameObjects.Text;
  private crateBounce = 0;

  // Deadlock gears (2 pairs = 4 gears)
  private deadlockGears: Phaser.GameObjects.Image[] = [];
  private deadlockBadgeText!: Phaser.GameObjects.Text;
  private deadlockBtnRect: Rect = { x: 0, y: 0, w: 0, h: 0 };

  // In-world friendly tooltip bubble
  private tooltipGfx!: Phaser.GameObjects.Graphics;
  private tooltipTitle!: Phaser.GameObjects.Text;
  private tooltipBody!: Phaser.GameObjects.Text;
  private tooltipActionText!: Phaser.GameObjects.Text;
  private tooltipBtnText!: Phaser.GameObjects.Text;
  private tooltipBtnRect: Rect = { x: 0, y: 0, w: 0, h: 0 };

  // Animations & particles
  private suitcases: FlyingSuitcase[] = [];
  private floaters: FloatingText[] = [];
  private sparks: SparkParticle[] = [];
  private visualTime = 0;
  private deadlockWarnAcc = 0;
  private lastGamepadButtons: boolean[] = [];

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super('DeskScene');
  }

  public bindHooks(hooks: DeskSceneHooks): void {
    this.hooks = hooks;
  }

  public preload(): void {
    this.load.image('desk_bg', 'assets/backgrounds/desk_bg.png');
    this.load.image('cpu_core', 'assets/sprites/cpu_core.png');
    this.load.image('memory_suitcase', 'assets/sprites/memory_suitcase.png');
    this.load.image('disk_crate', 'assets/sprites/disk_crate.png');
    this.load.image('deadlock_gear', 'assets/sprites/deadlock_gear.png');
    this.load.spritesheet('process_icons', 'assets/sprites/process_icons_4x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
  }

  public create(): void {
    this.sim = new SchedulerSim();
    // Start in attract mode with Shift 2 visuals enabled so RAM + Suitcase demo is visible behind Title!
    this.sim.startShift(2, false);
    this.sim.activeTooltip = null;
    this.screenMode = 'title';

    this.suitcases = [];
    this.floaters = [];
    this.sparks = [];
    this.visualTime = 0;

    // Background
    this.bgImage = this.add.image(0, 0, 'desk_bg').setOrigin(0.5, 0.5).setDepth(0);

    // Layered graphics
    this.panelGfx = this.add.graphics().setDepth(5);
    this.dynamicGfx = this.add.graphics().setDepth(15);
    this.fxGfx = this.add.graphics().setDepth(55);

    // CPU Core sprite & labels
    this.cpuSprite = this.add.image(0, 0, 'cpu_core').setDepth(20);
    this.cpuLabel = this.add
      .text(0, 0, 'CPU CORE', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#56ccf2',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(22);
    this.cpuSubLabel = this.add
      .text(0, 0, '0 ms', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '12px',
        color: '#9eb3cc',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(22);

    // Top HUD texts
    const hudStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Chakra Petch, sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#eef5ff',
    };
    this.hudShiftText = this.add.text(0, 0, 'SHIFT 01', { ...hudStyle, color: '#56ccf2' }).setOrigin(0, 0.5).setDepth(25);
    this.hudTimerText = this.add.text(0, 0, '0:55', { ...hudStyle, color: '#ffffff' }).setOrigin(0, 0.5).setDepth(25);
    this.hudCpuText = this.add.text(0, 0, 'CPU 98%', { ...hudStyle, color: '#52e5a8' }).setOrigin(0, 0.5).setDepth(25);
    this.hudRamText = this.add.text(0, 0, 'RAM 3/8', { ...hudStyle, color: '#f7b955' }).setOrigin(0, 0.5).setDepth(25);
    this.hudStabText = this.add.text(0, 0, 'STABILITY 100%', hudStyle).setOrigin(0, 0.5).setDepth(25);
    this.hudScoreText = this.add.text(0, 0, 'SCORE 0', { ...hudStyle, color: '#d7ecff' }).setOrigin(1, 0.5).setDepth(25);

    this.muteBtnText = this.add
      .text(0, 0, 'SFX', { ...hudStyle, fontSize: '12px', color: '#eef5ff' })
      .setOrigin(0.5, 0.5)
      .setDepth(26);
    this.pauseBtnText = this.add
      .text(0, 0, 'GUIDE', { ...hudStyle, fontSize: '12px', color: '#eef5ff' })
      .setOrigin(0.5, 0.5)
      .setDepth(26);

    // Process lane display objects (pre-allocate 4)
    this.laneIcons = [];
    this.laneNameTexts = [];
    this.laneStatusTexts = [];
    this.laneMetaTexts = [];
    this.lanePriorityTexts = [];
    this.laneKeyTexts = [];
    this.lanePriorityRects = [];

    for (let i = 0; i < 4; i++) {
      this.laneIcons.push(this.add.image(0, 0, 'process_icons', i).setDepth(22));
      this.laneNameTexts.push(
        this.add
          .text(0, 0, '', {
            fontFamily: 'Chakra Petch, sans-serif',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff',
          })
          .setOrigin(0, 0.5)
          .setDepth(24)
      );
      this.laneStatusTexts.push(
        this.add
          .text(0, 0, '', {
            fontFamily: 'Chakra Petch, sans-serif',
            fontSize: '12px',
            color: '#a8bed8',
          })
          .setOrigin(0, 0.5)
          .setDepth(24)
      );
      this.laneMetaTexts.push(
        this.add
          .text(0, 0, '', {
            fontFamily: 'Chakra Petch, sans-serif',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#d8e7fa',
          })
          .setOrigin(1, 0.5)
          .setDepth(24)
      );
      this.lanePriorityTexts.push(
        this.add
          .text(0, 0, '▲ MED', {
            fontFamily: 'Chakra Petch, sans-serif',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#eef5ff',
          })
          .setOrigin(0.5, 0.5)
          .setDepth(25)
      );
      this.laneKeyTexts.push(
        this.add
          .text(0, 0, `${i + 1}`, {
            fontFamily: 'Chakra Petch, sans-serif',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#0b1422',
          })
          .setOrigin(0.5, 0.5)
          .setDepth(25)
      );
      this.lanePriorityRects.push({ x: 0, y: 0, w: 0, h: 0 });
    }

    // Virtual Memory RAM + Disk Crate objects
    this.ramHeaderText = this.add
      .text(0, 0, 'VIRTUAL MEMORY (RAM SHELF) — Tap glowing IDLE blocks to pack suitcases to Disk', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#9fd8f5',
      })
      .setOrigin(0, 0.5)
      .setDepth(24);

    this.ramSlotTexts = [];
    for (let i = 0; i < 8; i++) {
      this.ramSlotTexts.push(
        this.add
          .text(0, 0, '', {
            fontFamily: 'Chakra Petch, sans-serif',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#ffffff',
            align: 'center',
          })
          .setOrigin(0.5, 0.5)
          .setDepth(24)
      );
    }

    this.crateSprite = this.add.image(0, 0, 'disk_crate').setDepth(22);
    this.crateCountText = this.add
      .text(0, 0, 'DISK: 0', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f7b955',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(25);
    this.swapBtnText = this.add
      .text(0, 0, 'SWAP IDLE', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#091522',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(25);

    // Deadlock gear sprites (2 pairs = 4 gears)
    this.deadlockGears = [];
    for (let i = 0; i < 4; i++) {
      this.deadlockGears.push(this.add.image(0, 0, 'deadlock_gear').setDepth(45).setVisible(false));
    }
    this.deadlockBadgeText = this.add
      .text(0, 0, 'BREAK LOCK!', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffffff',
        align: 'center',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(48)
      .setVisible(false);

    // In-world Tooltip Bubble (above active lane / target)
    this.tooltipGfx = this.add.graphics().setDepth(85);
    this.tooltipTitle = this.add
      .text(0, 0, '', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#56ccf2',
      })
      .setOrigin(0, 0)
      .setDepth(88)
      .setVisible(false);
    this.tooltipBody = this.add
      .text(0, 0, '', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '13px',
        color: '#eef5ff',
        wordWrap: { width: 320 },
        lineSpacing: 3,
      })
      .setOrigin(0, 0)
      .setDepth(88)
      .setVisible(false);
    this.tooltipActionText = this.add
      .text(0, 0, '', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#52e5a8',
      })
      .setOrigin(0, 0.5)
      .setDepth(88)
      .setVisible(false);
    this.tooltipBtnText = this.add
      .text(0, 0, 'Got it!', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#07131e',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(89)
      .setVisible(false);

    // Input wiring
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.handlePointerDown(pointer.x, pointer.y);
    });

    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      this.handleKeyDown(ev);
    });

    // Responsive resize
    this.relayout(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.relayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });
  }

  public startShift(shiftId: number): void {
    this.clearTransientFx();
    const events = this.sim.startShift(shiftId, false);
    this.screenMode = 'playing';
    this.hooks?.onScreenChange('playing');
    this.hooks?.sound.unlockAndStartBgm();
    this.relayout(this.scale.width, this.scale.height);
    const lane0 = this.layout.laneRects[0];
    if (lane0) this.beamCurrentY = lane0.y + lane0.h / 2;
    this.processEvents(events);
  }

  public enterTitleMode(): void {
    this.clearTransientFx();
    this.sim.startShift(2, false);
    this.sim.activeTooltip = null;
    this.screenMode = 'title';
    this.hooks?.onScreenChange('title');
    this.relayout(this.scale.width, this.scale.height);
  }

  public setPaused(paused: boolean): void {
    if (this.screenMode !== 'playing' && this.screenMode !== 'paused') return;
    this.screenMode = paused ? 'paused' : 'playing';
    this.hooks?.onScreenChange(this.screenMode);
  }

  public stepDeterministic(seconds: number): void {
    const stepSize = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0.0001) {
      const dt = Math.min(stepSize, remaining);
      remaining -= dt;
      if (this.screenMode === 'playing') {
        const events = this.sim.step(dt);
        this.processEvents(events);
      } else if (this.screenMode === 'title') {
        const events = this.sim.stepAttract(dt);
        this.processEvents(events);
      }
      this.updateAnimations(dt);
    }
    this.renderFrame();
  }

  private clearTransientFx(): void {
    for (const s of this.suitcases) s.sprite.destroy();
    this.suitcases = [];
    for (const f of this.floaters) f.text.destroy();
    this.floaters = [];
    this.sparks = [];
  }

  private relayout(w: number, h: number): void {
    const width = Math.max(320, w);
    const height = Math.max(320, h);
    const isPortrait = height > width * 1.05;
    const isCompact = width < 720 || height < 460;

    // Cover background cleanly
    if (this.bgImage) {
      const scale = Math.max(width / 2048, height / 1024);
      this.bgImage.setPosition(width / 2, height / 2).setScale(scale);
    }

    const padX = isCompact ? 10 : 18;
    const topSafe = isCompact ? 8 : 12;
    const hudH = isPortrait ? 64 : isCompact ? 46 : 52;
    const hudRect: Rect = { x: padX, y: topSafe, w: width - padX * 2, h: hudH };

    const showRam = this.sim?.shift?.enableRam ?? false;
    const ramH = showRam ? (isPortrait ? 132 : isCompact ? 92 : 112) : 0;
    const gap = isCompact ? 8 : 12;

    const mainTop = hudRect.y + hudRect.h + gap;
    const mainBottom = height - (showRam ? ramH + gap : 0) - (isCompact ? 8 : 14);
    const mainH = Math.max(140, mainBottom - mainTop);

    let cpuRect: Rect;
    let lanesArea: Rect;

    if (isPortrait) {
      const cpuH = 74;
      cpuRect = { x: padX, y: mainTop, w: width - padX * 2, h: cpuH };
      lanesArea = { x: padX, y: mainTop + cpuH + gap, w: width - padX * 2, h: Math.max(120, mainH - cpuH - gap) };
    } else {
      const cpuW = Math.min(185, Math.max(118, Math.round(width * 0.165)));
      cpuRect = { x: padX, y: mainTop, w: cpuW, h: mainH };
      const laneLeft = cpuRect.x + cpuRect.w + (isCompact ? 18 : 30);
      lanesArea = { x: laneLeft, y: mainTop, w: width - laneLeft - padX, h: mainH };
    }

    const laneCount = this.sim?.lanes?.length || 3;
    const laneGap = isCompact ? 6 : 10;
    const laneH = (lanesArea.h - laneGap * (laneCount - 1)) / laneCount;
    const laneRects: Rect[] = [];
    for (let i = 0; i < laneCount; i++) {
      laneRects.push({
        x: lanesArea.x,
        y: lanesArea.y + i * (laneH + laneGap),
        w: lanesArea.w,
        h: laneH,
      });
    }

    // RAM area & slots
    let ramArea: Rect | null = null;
    const ramSlotRects: Rect[] = [];
    let cratePos = { x: width - 70, y: height - 60, size: 64 };
    let swapBtnRect: Rect = { x: 0, y: 0, w: 0, h: 0 };

    if (showRam) {
      ramArea = { x: padX, y: mainBottom + gap, w: width - padX * 2, h: ramH };
      const slotCount = this.sim?.ramSlots?.length || 8;
      const rightReserve = isPortrait ? 104 : isCompact ? 168 : 210;
      const innerPad = isCompact ? 8 : 12;
      const slotsTop = ramArea.y + (isCompact ? 24 : 28);
      const slotsH = ramArea.h - (isCompact ? 32 : 38);
      const slotsW = Math.max(140, ramArea.w - rightReserve - innerPad * 2);

      if (isPortrait) {
        // 2 rows of 4 slots on portrait phone
        const cols = 4;
        const rows = 2;
        const cellGap = 6;
        const cw = (slotsW - cellGap * (cols - 1)) / cols;
        const ch = (slotsH - cellGap) / rows;
        for (let i = 0; i < slotCount; i++) {
          const r = Math.floor(i / cols);
          const c = i % cols;
          ramSlotRects.push({
            x: ramArea.x + innerPad + c * (cw + cellGap),
            y: slotsTop + r * (ch + cellGap),
            w: cw,
            h: ch,
          });
        }
        const crateSize = 52;
        cratePos = {
          x: ramArea.x + ramArea.w - rightReserve / 2 - 4,
          y: ramArea.y + 42,
          size: crateSize,
        };
        swapBtnRect = {
          x: ramArea.x + ramArea.w - rightReserve + 4,
          y: ramArea.y + ramArea.h - 42,
          w: rightReserve - 12,
          h: 34,
        };
      } else {
        const cellGap = isCompact ? 5 : 8;
        const cw = (slotsW - cellGap * (slotCount - 1)) / slotCount;
        for (let i = 0; i < slotCount; i++) {
          ramSlotRects.push({
            x: ramArea.x + innerPad + i * (cw + cellGap),
            y: slotsTop,
            w: cw,
            h: slotsH,
          });
        }
        const crateSize = isCompact ? 54 : 68;
        cratePos = {
          x: ramArea.x + ramArea.w - crateSize * 0.65 - 10,
          y: ramArea.y + ramArea.h * 0.52,
          size: crateSize,
        };
        swapBtnRect = {
          x: cratePos.x - crateSize * 0.6 - (isCompact ? 86 : 106),
          y: slotsTop + (slotsH - 38) / 2,
          w: isCompact ? 80 : 98,
          h: 38,
        };
      }
    }

    this.layout = {
      w: width,
      h: height,
      isPortrait,
      isCompact,
      hudRect,
      cpuRect,
      lanesArea,
      laneRects,
      ramArea,
      ramSlotRects,
      cratePos,
      swapBtnRect,
    };

    // Position HUD buttons on right edge of HUD
    const btnH = isCompact ? 30 : 34;
    const btnW = isCompact ? 48 : 58;
    const btnY = hudRect.y + (hudRect.h - btnH) / 2;
    this.pauseBtnRect = { x: hudRect.x + hudRect.w - btnW - 8, y: btnY, w: btnW, h: btnH };
    this.muteBtnRect = { x: this.pauseBtnRect.x - btnW - 6, y: btnY, w: btnW, h: btnH };

    this.muteBtnText.setPosition(this.muteBtnRect.x + this.muteBtnRect.w / 2, this.muteBtnRect.y + this.muteBtnRect.h / 2);
    this.pauseBtnText.setPosition(this.pauseBtnRect.x + this.pauseBtnRect.w / 2, this.pauseBtnRect.y + this.pauseBtnRect.h / 2);

    // Position CPU core sprite
    const cpuSize = isPortrait ? 52 : Math.min(110, cpuRect.w * 0.66, cpuRect.h * 0.45);
    const cpuCx = isPortrait ? cpuRect.x + 42 : cpuRect.x + cpuRect.w / 2;
    const cpuCy = isPortrait ? cpuRect.y + cpuRect.h / 2 : cpuRect.y + cpuRect.h * 0.46;
    this.cpuSprite.setPosition(cpuCx, cpuCy).setScale(cpuSize / 256);

    if (isPortrait) {
      this.cpuLabel.setPosition(cpuCx + 42, cpuCy - 10).setOrigin(0, 0.5);
      this.cpuSubLabel.setPosition(cpuCx + 42, cpuCy + 11).setOrigin(0, 0.5);
    } else {
      this.cpuLabel.setPosition(cpuCx, cpuCy + cpuSize * 0.62 + 8).setOrigin(0.5, 0.5);
      this.cpuSubLabel.setPosition(cpuCx, cpuCy + cpuSize * 0.62 + 26).setOrigin(0.5, 0.5);
    }

    if (this.beamCurrentY === 0 && laneRects[0]) {
      this.beamCurrentY = laneRects[0].y + laneRects[0].h / 2;
    }

    // Position RAM crate & header
    this.ramHeaderText.setVisible(showRam);
    this.crateSprite.setVisible(showRam);
    this.crateCountText.setVisible(showRam);
    this.swapBtnText.setVisible(showRam);

    if (showRam && ramArea) {
      this.ramHeaderText
        .setPosition(ramArea.x + (isCompact ? 8 : 12), ramArea.y + 13)
        .setFontSize(isCompact ? '11px' : '13px')
        .setText(isCompact ? 'RAM SHELF — Tap IDLE to Swap to Disk' : 'VIRTUAL MEMORY (RAM SHELF) — Tap glowing IDLE blocks to pack suitcases to Disk');

      this.crateSprite
        .setPosition(cratePos.x, cratePos.y)
        .setScale(cratePos.size / 256);
      this.crateCountText.setPosition(cratePos.x, cratePos.y + cratePos.size * 0.48 + 4);
      this.swapBtnText.setPosition(swapBtnRect.x + swapBtnRect.w / 2, swapBtnRect.y + swapBtnRect.h / 2);
    }

    // Hide unused lane objects
    for (let i = 0; i < 4; i++) {
      const visible = i < laneCount;
      this.laneIcons[i].setVisible(visible);
      this.laneNameTexts[i].setVisible(visible);
      this.laneStatusTexts[i].setVisible(visible);
      this.laneMetaTexts[i].setVisible(visible);
      this.lanePriorityTexts[i].setVisible(visible);
      this.laneKeyTexts[i].setVisible(visible);
    }

    for (let i = 0; i < 8; i++) {
      this.ramSlotTexts[i].setVisible(showRam && i < ramSlotRects.length);
    }
  }

  private handleKeyDown(ev: KeyboardEvent): void {
    if (this.screenMode !== 'playing') return;

    if (ev.key === '1' || ev.key === '2' || ev.key === '3' || ev.key === '4') {
      const idx = Number(ev.key) - 1;
      if (idx < this.sim.lanes.length) {
        this.hooks?.sound.unlockAndStartBgm();
        this.processEvents(this.sim.selectLane(idx));
      }
      return;
    }
    if (ev.key === 'ArrowUp' || ev.key === 'w' || ev.key === 'W') {
      ev.preventDefault();
      this.hooks?.sound.unlockAndStartBgm();
      this.processEvents(this.sim.cycleLane(-1));
      return;
    }
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      this.hooks?.sound.unlockAndStartBgm();
      this.processEvents(this.sim.cycleLane(1));
      return;
    }
    if (ev.key === 's' || ev.key === 'S') {
      ev.preventDefault();
      this.hooks?.sound.unlockAndStartBgm();
      this.processEvents(this.sim.swapAnyIdlePage());
      return;
    }
    if (ev.key === 'b' || ev.key === 'B') {
      ev.preventDefault();
      this.hooks?.sound.unlockAndStartBgm();
      this.processEvents(this.sim.breakDeadlock());
      return;
    }
    if (ev.key === ' ' || ev.key === 'Enter') {
      if (this.sim.activeTooltip) {
        ev.preventDefault();
        this.hooks?.sound.play('ui');
        this.processEvents(this.sim.dismissTooltip());
      } else if (this.sim.deadlock) {
        ev.preventDefault();
        this.processEvents(this.sim.breakDeadlock());
      } else {
        ev.preventDefault();
        this.processEvents(this.sim.cycleLane(1));
      }
      return;
    }
    if (ev.key === 'p' || ev.key === 'P' || ev.key === 'Escape') {
      ev.preventDefault();
      this.hooks?.onRequestPause();
      return;
    }
    if (ev.key === 'm' || ev.key === 'M') {
      this.hooks?.sound.toggleMute();
      return;
    }
  }

  private hitTest(r: Rect, x: number, y: number, pad = 0): boolean {
    return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
  }

  private handlePointerDown(x: number, y: number): void {
    if (this.screenMode !== 'playing') return;
    this.hooks?.sound.unlockAndStartBgm();

    // 1. HUD Mute & Guide/Pause buttons
    if (this.hitTest(this.muteBtnRect, x, y, 6)) {
      this.hooks?.sound.toggleMute();
      return;
    }
    if (this.hitTest(this.pauseBtnRect, x, y, 6)) {
      this.hooks?.sound.play('ui');
      this.hooks?.onRequestPause();
      return;
    }

    // 2. Tooltip button
    if (this.sim.activeTooltip && this.hitTest(this.tooltipBtnRect, x, y, 8)) {
      this.hooks?.sound.play('ui');
      this.processEvents(this.sim.dismissTooltip());
      return;
    }

    // 3. Deadlock Break button or gears
    if (this.sim.deadlock) {
      if (this.hitTest(this.deadlockBtnRect, x, y, 12)) {
        this.processEvents(this.sim.breakDeadlock());
        return;
      }
      for (const g of this.deadlockGears) {
        if (g.visible && Phaser.Math.Distance.Between(x, y, g.x, g.y) <= 44) {
          this.processEvents(this.sim.breakDeadlock());
          return;
        }
      }
    }

    // 4. RAM Swap button & individual RAM blocks
    if (this.sim.shift.enableRam && this.layout.ramArea) {
      if (this.hitTest(this.layout.swapBtnRect, x, y, 8)) {
        const evs = this.sim.swapAnyIdlePage();
        if (evs.length === 0) {
          this.spawnFloater(this.layout.swapBtnRect.x + this.layout.swapBtnRect.w / 2, this.layout.swapBtnRect.y - 6, 'No idle RAM yet!', '#9eb3cc');
          this.hooks?.sound.play('ui', { rate: 0.8 });
        } else {
          this.processEvents(evs);
        }
        return;
      }
      for (let i = 0; i < this.layout.ramSlotRects.length; i++) {
        if (this.hitTest(this.layout.ramSlotRects[i], x, y, 4)) {
          const page = this.sim.ramSlots[i];
          if (page && page.state === 'idle') {
            this.processEvents(this.sim.swapRamSlot(i));
          } else if (page && page.state === 'active') {
            this.spawnFloater(
              this.layout.ramSlotRects[i].x + this.layout.ramSlotRects[i].w / 2,
              this.layout.ramSlotRects[i].y - 6,
              'In use! Wait for IDLE',
              '#f7b955'
            );
            this.hooks?.sound.play('ui', { rate: 0.78 });
          }
          return;
        }
      }
    }

    // 5. Process lanes (Priority boost button first, then lane selection)
    for (let i = 0; i < this.layout.laneRects.length; i++) {
      if (this.hitTest(this.lanePriorityRects[i], x, y, 6)) {
        this.processEvents(this.sim.boostPriority(i));
        this.spawnFloater(
          this.lanePriorityRects[i].x + this.lanePriorityRects[i].w / 2,
          this.lanePriorityRects[i].y - 6,
          'HIGH PRIORITY!',
          '#52e5a8'
        );
        return;
      }
      if (this.hitTest(this.layout.laneRects[i], x, y, 2)) {
        this.processEvents(this.sim.selectLane(i));
        return;
      }
    }
  }

  private pollGamepad(): void {
    if (this.screenMode !== 'playing' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = pads?.[0];
    if (!pad) return;
    const pressed = (idx: number): boolean => Boolean(pad.buttons[idx]?.pressed && !this.lastGamepadButtons[idx]);

    if (pressed(12)) this.processEvents(this.sim.cycleLane(-1)); // D-pad up
    if (pressed(13)) this.processEvents(this.sim.cycleLane(1));  // D-pad down
    if (pressed(0)) {
      if (this.sim.activeTooltip) this.processEvents(this.sim.dismissTooltip());
      else if (this.sim.deadlock) this.processEvents(this.sim.breakDeadlock());
      else this.processEvents(this.sim.swapAnyIdlePage());
    }
    if (pressed(1)) this.processEvents(this.sim.breakDeadlock());
    if (pressed(2)) this.processEvents(this.sim.swapAnyIdlePage());
    if (pressed(9)) this.hooks?.onRequestPause();

    this.lastGamepadButtons = pad.buttons.map((b) => b.pressed);
  }

  private processEvents(events: SimEvent[]): void {
    for (const ev of events) {
      switch (ev.type) {
        case 'context_switch': {
          this.hooks?.sound.play('switch', { jitter: 0.06 });
          const rect = this.layout.laneRects[ev.laneId ?? 0];
          if (rect) {
            const lane = this.sim.lanes[ev.laneId ?? 0];
            this.emitSparks(rect.x + 8, rect.y + rect.h / 2, lane?.color ?? 0x56ccf2, 9);
          }
          break;
        }
        case 'task_complete': {
          this.hooks?.sound.play('task_done');
          const rect = this.layout.laneRects[ev.laneId ?? 0];
          if (rect) {
            const lane = this.sim.lanes[ev.laneId ?? 0];
            this.emitSparks(rect.x + rect.w - 40, rect.y + rect.h / 2, lane?.color ?? 0x52e5a8, 14);
            this.spawnFloater(rect.x + rect.w - 60, rect.y + 12, '+50 TASK DONE!', lane?.hex ?? '#52e5a8');
          }
          break;
        }
        case 'page_swapped': {
          if (this.screenMode === 'playing') {
            this.hooks?.sound.play('swap', { jitter: 0.04 });
          }
          const slotRect = this.layout.ramSlotRects[ev.slotIndex ?? 0];
          if (slotRect) {
            this.spawnSuitcaseSwap(
              slotRect.x + slotRect.w / 2,
              slotRect.y + slotRect.h / 2,
              this.layout.cratePos.x,
              this.layout.cratePos.y - 8
            );
          }
          break;
        }
        case 'ram_overflow': {
          this.hooks?.sound.play('warn');
          if (this.layout.ramArea) {
            this.spawnFloater(
              this.layout.ramArea.x + this.layout.ramArea.w * 0.4,
              this.layout.ramArea.y - 6,
              'RAM FULL! Swap IDLE pages!',
              '#ff6b6b'
            );
          }
          break;
        }
        case 'deadlock_start': {
          this.hooks?.sound.play('deadlock_warn');
          this.deadlockWarnAcc = 0;
          break;
        }
        case 'deadlock_broken': {
          this.hooks?.sound.play('deadlock_break');
          if (this.deadlockGears[0]) {
            this.emitSparks(this.deadlockGears[0].x, this.deadlockGears[0].y, 0x52e5a8, 18);
            this.spawnFloater(this.deadlockGears[0].x, this.deadlockGears[0].y - 18, 'DEADLOCK BROKEN! +85', '#52e5a8');
          }
          break;
        }
        case 'starve_tick': {
          this.hooks?.sound.play('warn', { volume: 0.45, minGapMs: 700 });
          break;
        }
        case 'tooltip': {
          if (this.screenMode === 'playing') {
            this.hooks?.sound.play('ui');
          }
          break;
        }
        case 'victory': {
          this.screenMode = 'victory';
          this.hooks?.sound.play('victory');
          this.hooks?.onScreenChange('victory');
          this.hooks?.onShiftVictory(this.sim);
          break;
        }
        case 'panic': {
          this.screenMode = 'gameover';
          this.hooks?.sound.play('panic');
          this.hooks?.onScreenChange('gameover');
          this.hooks?.onShiftPanic(this.sim);
          break;
        }
      }
    }
  }

  private spawnSuitcaseSwap(startX: number, startY: number, endX: number, endY: number): void {
    const sprite = this.add.image(startX, startY, 'memory_suitcase').setDepth(60).setScale(0.18);
    this.suitcases.push({
      sprite,
      startX,
      startY,
      endX,
      endY,
      t: 0,
      duration: 0.56,
    });
    this.emitSparks(startX, startY, 0x52e5a8, 8);
  }

  private spawnFloater(x: number, y: number, message: string, color: string): void {
    const txt = this.add
      .text(x, y, message, {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color,
        stroke: '#08101c',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(75);
    this.floaters.push({ text: txt, vy: -34, life: 0, maxLife: 1.05 });
  }

  private emitSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = 45 + Math.random() * 115;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        size: 2.2 + Math.random() * 2.5,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
      });
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.08);
    this.pollGamepad();

    if (this.screenMode === 'playing') {
      const events = this.sim.step(dt);
      this.processEvents(events);
      if (this.sim.deadlock && this.sim.activeTooltip?.id !== 'deadlock') {
        this.deadlockWarnAcc += dt;
        if (this.deadlockWarnAcc >= 2.2) {
          this.deadlockWarnAcc = 0;
          this.hooks?.sound.play('deadlock_warn', { volume: 0.45, minGapMs: 1200 });
        }
      }
    } else if (this.screenMode === 'title') {
      const events = this.sim.stepAttract(dt);
      this.processEvents(events);
    }

    this.updateAnimations(dt);
    this.renderFrame();
  }

  private updateAnimations(dt: number): void {
    this.visualTime += dt;
    this.crateBounce = Math.max(0, this.crateBounce - dt * 4.5);

    // Smooth CPU rotor spin
    const spinSpeed = this.sim.deadlock ? 0.35 : 0.8 + (this.sim.cpuUtilization / 100) * 1.4;
    this.cpuSprite.rotation += spinSpeed * dt;

    // Smooth energy beam Y interpolation
    const activeRect = this.layout.laneRects[this.sim.activeLane];
    if (activeRect) {
      const targetY = activeRect.y + activeRect.h / 2;
      this.beamCurrentY += (targetY - this.beamCurrentY) * Math.min(1, dt * 18);
    }

    // Sliding suitcases
    for (let i = this.suitcases.length - 1; i >= 0; i--) {
      const sc = this.suitcases[i];
      sc.t += dt / sc.duration;
      if (sc.t >= 1) {
        sc.sprite.destroy();
        this.suitcases.splice(i, 1);
        this.crateBounce = 1;
        this.emitSparks(this.layout.cratePos.x, this.layout.cratePos.y - 6, 0xf7b955, 10);
        if (this.screenMode === 'playing') {
          this.spawnFloater(this.layout.cratePos.x, this.layout.cratePos.y - 30, '+1 RAM Freed!', '#52e5a8');
        }
        continue;
      }
      // Smooth ease-in-out arc from RAM slot into Disk Storage Crate
      const p = sc.t < 0.5 ? 2 * sc.t * sc.t : 1 - Math.pow(-2 * sc.t + 2, 2) / 2;
      const arc = Math.sin(sc.t * Math.PI) * 34;
      const x = Phaser.Math.Linear(sc.startX, sc.endX, p);
      const y = Phaser.Math.Linear(sc.startY, sc.endY, p) - arc;
      const scalePop = sc.t < 0.2 ? Phaser.Math.Linear(0.14, 0.24, sc.t / 0.2) : sc.t > 0.8 ? Phaser.Math.Linear(0.24, 0.12, (sc.t - 0.8) / 0.2) : 0.24;
      sc.sprite.setPosition(x, y).setScale(scalePop).setRotation(Math.sin(sc.t * Math.PI * 3) * 0.16);
    }

    // Crate bounce
    if (this.crateSprite.visible) {
      const base = this.layout.cratePos.size / 256;
      const sx = base * (1 + this.crateBounce * 0.16);
      const sy = base * (1 - this.crateBounce * 0.12);
      this.crateSprite.setScale(sx, sy);
    }

    // Floating texts
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const fl = this.floaters[i];
      fl.life += dt;
      if (fl.life >= fl.maxLife) {
        fl.text.destroy();
        this.floaters.splice(i, 1);
        continue;
      }
      fl.text.y += fl.vy * dt;
      fl.text.setAlpha(1 - fl.life / fl.maxLife);
    }

    // Spark particles
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.94;
      sp.vy *= 0.94;
    }
  }

  private renderFrame(): void {
    const g = this.panelGfx;
    const d = this.dynamicGfx;
    const fx = this.fxGfx;
    g.clear();
    d.clear();
    fx.clear();

    const { hudRect, cpuRect, laneRects, ramArea, ramSlotRects, swapBtnRect, isPortrait, isCompact } = this.layout;

    // 1. Top HUD Bar
    g.fillStyle(0x0f1828, 0.92);
    g.fillRoundedRect(hudRect.x, hudRect.y, hudRect.w, hudRect.h, 12);
    g.lineStyle(1.5, 0x3b6388, 0.7);
    g.strokeRoundedRect(hudRect.x, hudRect.y, hudRect.w, hudRect.h, 12);

    // HUD Buttons
    const muted = this.hooks?.sound.isMuted() ?? false;
    g.fillStyle(muted ? 0x3e2228 : 0x1e304a, 0.95);
    g.fillRoundedRect(this.muteBtnRect.x, this.muteBtnRect.y, this.muteBtnRect.w, this.muteBtnRect.h, 8);
    g.lineStyle(1, muted ? 0xff6b6b : 0x56ccf2, 0.65);
    g.strokeRoundedRect(this.muteBtnRect.x, this.muteBtnRect.y, this.muteBtnRect.w, this.muteBtnRect.h, 8);
    this.muteBtnText.setText(muted ? 'MUTE' : 'SFX');

    g.fillStyle(0x1e304a, 0.95);
    g.fillRoundedRect(this.pauseBtnRect.x, this.pauseBtnRect.y, this.pauseBtnRect.w, this.pauseBtnRect.h, 8);
    g.lineStyle(1, 0x56ccf2, 0.65);
    g.strokeRoundedRect(this.pauseBtnRect.x, this.pauseBtnRect.y, this.pauseBtnRect.w, this.pauseBtnRect.h, 8);

    // HUD telemetry layout
    const leftSafe = isCompact ? 12 : 16;
    const rightLimit = this.muteBtnRect.x - 10;
    const timeStr =
      this.sim.shift.durationSec > 0
        ? `${Math.floor(this.sim.timeRemaining / 60)}:${String(Math.ceil(this.sim.timeRemaining) % 60).padStart(2, '0')}`
        : `${Math.floor(this.sim.elapsed)}s`;

    const ramUsed = this.sim.getRamUsed();
    const ramTotal = this.sim.ramSlots.length;
    const stab = Math.round(this.sim.stability);
    const stabColor = stab > 60 ? 0x52e5a8 : stab > 30 ? 0xf7b955 : 0xff6b6b;
    const stabHex = stab > 60 ? '#52e5a8' : stab > 30 ? '#f7b955' : '#ff6b6b';

    if (isPortrait) {
      const row1Y = hudRect.y + 18;
      const row2Y = hudRect.y + 44;
      this.hudShiftText.setPosition(hudRect.x + leftSafe, row1Y).setFontSize('12px').setText(`${this.sim.shift.code} • ${timeStr}`);
      this.hudTimerText.setVisible(false);
      this.hudCpuText.setPosition(hudRect.x + leftSafe, row2Y).setFontSize('12px').setText(`CPU ${Math.round(this.sim.cpuUtilization)}%`);
      this.hudRamText
        .setVisible(this.sim.shift.enableRam)
        .setPosition(hudRect.x + leftSafe + 72, row2Y)
        .setFontSize('12px')
        .setText(`RAM ${ramUsed}/${ramTotal}`);
      this.hudStabText.setPosition(rightLimit, row1Y).setOrigin(1, 0.5).setFontSize('12px').setColor(stabHex).setText(`STAB ${stab}%`);
      this.hudScoreText.setPosition(rightLimit, row2Y).setOrigin(1, 0.5).setFontSize('12px').setText(`PTS ${Math.round(this.sim.score)}`);
    } else {
      const cy = hudRect.y + hudRect.h / 2;
      const fs = isCompact ? '12px' : '14px';
      this.hudShiftText.setPosition(hudRect.x + leftSafe, cy).setFontSize(fs).setText(this.sim.shift.code);
      this.hudTimerText.setVisible(true).setPosition(hudRect.x + leftSafe + (isCompact ? 68 : 88), cy).setFontSize(fs).setText(`TIME ${timeStr}`);
      this.hudCpuText.setPosition(hudRect.x + leftSafe + (isCompact ? 132 : 168), cy).setFontSize(fs).setText(`CPU ${Math.round(this.sim.cpuUtilization)}%`);
      this.hudRamText
        .setVisible(this.sim.shift.enableRam)
        .setPosition(hudRect.x + leftSafe + (isCompact ? 208 : 265), cy)
        .setFontSize(fs)
        .setColor(ramUsed >= ramTotal ? '#ff6b6b' : '#f7b955')
        .setText(`RAM ${ramUsed}/${ramTotal}`);

      // Stability bar + text
      const stabBarW = isCompact ? 76 : 112;
      const stabX = Math.min(rightLimit - 175, hudRect.x + hudRect.w * 0.55);
      this.hudStabText.setPosition(stabX, cy).setOrigin(0, 0.5).setFontSize(fs).setColor(stabHex).setText(`STAB ${stab}%`);
      const barX = stabX + (isCompact ? 72 : 88);
      if (barX + stabBarW < rightLimit - 74) {
        d.fillStyle(0x1b273b, 1);
        d.fillRoundedRect(barX, cy - 6, stabBarW, 12, 5);
        d.fillStyle(stabColor, 1);
        d.fillRoundedRect(barX, cy - 6, Math.max(2, stabBarW * (stab / 100)), 12, 5);
      }

      this.hudScoreText.setPosition(rightLimit, cy).setOrigin(1, 0.5).setFontSize(fs).setText(`SCORE ${Math.round(this.sim.score)}`);
    }

    // 2. CPU Core Panel
    g.fillStyle(0x111b2d, 0.92);
    g.fillRoundedRect(cpuRect.x, cpuRect.y, cpuRect.w, cpuRect.h, 14);
    const activeLaneObj = this.sim.lanes[this.sim.activeLane];
    const activeColor = activeLaneObj?.color ?? 0x56ccf2;
    g.lineStyle(2, activeColor, 0.55 + this.sim.contextSwitchFlash * 0.45);
    g.strokeRoundedRect(cpuRect.x, cpuRect.y, cpuRect.w, cpuRect.h, 14);

    // Subtle energy halo behind CPU Core
    d.fillStyle(activeColor, 0.14 + this.sim.contextSwitchFlash * 0.16);
    d.fillCircle(this.cpuSprite.x, this.cpuSprite.y, (isPortrait ? 30 : 54) + Math.sin(this.visualTime * 5) * 3);
    this.cpuSubLabel.setText(
      isPortrait
        ? `Running: ${activeLaneObj?.shortName ?? ''} • ${Math.floor(this.sim.msClock)} ms`
        : `${Math.floor(this.sim.msClock)} ms`
    );

    // Context-switch beam from CPU Core to Active Process Lane
    const targetLaneRect = laneRects[this.sim.activeLane];
    if (targetLaneRect) {
      const startX = isPortrait ? this.cpuSprite.x : cpuRect.x + cpuRect.w - 4;
      const startY = isPortrait ? cpuRect.y + cpuRect.h - 2 : this.cpuSprite.y;
      const endX = isPortrait ? targetLaneRect.x + 18 : targetLaneRect.x + 4;
      const endY = this.beamCurrentY;

      d.lineStyle(isCompact ? 4 : 6, activeColor, 0.25);
      d.beginPath();
      d.moveTo(startX, startY);
      d.lineTo((startX + endX) / 2, startY);
      d.lineTo((startX + endX) / 2, endY);
      d.lineTo(endX, endY);
      d.strokePath();

      d.lineStyle(2.5, activeColor, 0.95);
      d.beginPath();
      d.moveTo(startX, startY);
      d.lineTo((startX + endX) / 2, startY);
      d.lineTo((startX + endX) / 2, endY);
      d.lineTo(endX, endY);
      d.strokePath();

      // Animated data pulse traveling along the beam
      const pulseT = (this.visualTime * 2.8) % 1;
      let px = startX;
      let py = startY;
      const midX = (startX + endX) / 2;
      if (pulseT < 0.33) {
        px = Phaser.Math.Linear(startX, midX, pulseT / 0.33);
        py = startY;
      } else if (pulseT < 0.66) {
        px = midX;
        py = Phaser.Math.Linear(startY, endY, (pulseT - 0.33) / 0.33);
      } else {
        px = Phaser.Math.Linear(midX, endX, (pulseT - 0.66) / 0.34);
        py = endY;
      }
      d.fillStyle(0xffffff, 0.95);
      d.fillCircle(px, py, 4.5);
    }

    // 3. Process Lanes
    for (let i = 0; i < this.sim.lanes.length; i++) {
      const lane = this.sim.lanes[i];
      const r = laneRects[i];
      if (!r) continue;
      const tpl = PROCESS_TEMPLATES[lane.kind];
      const isActive = i === this.sim.activeLane && !lane.isDeadlocked;
      const dangerPulse = 0.5 + 0.5 * Math.sin(this.visualTime * 11);

      // Lane card background
      const bgCol = lane.isDeadlocked ? 0x2d141c : isActive ? 0x182940 : 0x121c2e;
      g.fillStyle(bgCol, 0.94);
      g.fillRoundedRect(r.x, r.y, r.w, r.h, 12);

      const borderCol = lane.isDeadlocked
        ? 0xff4d5a
        : lane.isStarved
          ? 0xff6b6b
          : isActive
            ? lane.color
            : 0x2c405c;
      const borderAlpha = lane.isDeadlocked || lane.isStarved ? 0.55 + dangerPulse * 0.45 : isActive ? 1 : 0.7;
      g.lineStyle(isActive || lane.isDeadlocked ? 2.5 : 1.5, borderCol, borderAlpha);
      g.strokeRoundedRect(r.x, r.y, r.w, r.h, 12);

      // Left socket dot
      d.fillStyle(isActive ? lane.color : 0x304561, 1);
      d.fillCircle(r.x + 2, r.y + r.h / 2, isActive ? 6 : 4);

      // Icon & key badge
      const iconSize = Math.min(r.h * 0.66, isCompact ? 38 : 54);
      const iconX = r.x + 14 + iconSize / 2;
      const iconY = r.y + r.h / 2;
      this.laneIcons[i].setPosition(iconX, iconY).setScale(iconSize / 256);

      // Key badge [1]..[4]
      d.fillStyle(isActive ? lane.color : 0x8ea8c6, 1);
      d.fillRoundedRect(r.x + 10, r.y + 7, 18, 16, 4);
      this.laneKeyTexts[i].setPosition(r.x + 19, r.y + 15);

      const infoX = iconX + iconSize / 2 + (isCompact ? 8 : 12);
      const infoW = Math.min(isCompact ? 132 : 185, r.w * 0.34);

      const ultraShortLane = r.h < 64;
      this.laneNameTexts[i]
        .setPosition(infoX, ultraShortLane ? r.y + r.h * 0.3 : r.y + r.h * 0.28)
        .setFontSize(isCompact ? '13px' : '16px')
        .setColor(isActive ? '#ffffff' : '#d2e2f5')
        .setText(isCompact ? lane.shortName : lane.name);

      const statusStr = lane.isDeadlocked
        ? `LOCKED: ${lane.heldResource}`
        : lane.buffer <= 1
          ? tpl.starvedStatus
          : lane.buffer < 35
            ? tpl.warnStatus
            : isActive
              ? `RUNNING • ${tpl.okStatus}`
              : 'Waiting for CPU slice';
      const statusColor = lane.isDeadlocked || lane.buffer <= 1 ? '#ff7b82' : lane.buffer < 35 ? '#f7b955' : isActive ? lane.hex : '#8aa2bf';
      this.laneStatusTexts[i]
        .setVisible(!ultraShortLane)
        .setPosition(infoX, r.y + r.h * 0.54)
        .setFontSize(isCompact ? '10.5px' : '12px')
        .setColor(statusColor)
        .setText(statusStr);

      // Priority button (bottom-left under status)
      const pBtnW = isCompact ? 58 : 68;
      const pBtnH = isCompact ? 19 : 22;
      const pBtnRect: Rect = {
        x: infoX,
        y: r.y + r.h - pBtnH - 6,
        w: pBtnW,
        h: pBtnH,
      };
      this.lanePriorityRects[i] = pBtnRect;
      const pCol = lane.priority === 'HIGH' ? 0x52e5a8 : lane.priority === 'MED' ? 0x56ccf2 : 0x6f85a3;
      g.fillStyle(pCol, lane.priority === 'HIGH' ? 0.25 : 0.14);
      g.fillRoundedRect(pBtnRect.x, pBtnRect.y, pBtnRect.w, pBtnRect.h, 6);
      g.lineStyle(1, pCol, 0.7);
      g.strokeRoundedRect(pBtnRect.x, pBtnRect.y, pBtnRect.w, pBtnRect.h, 6);
      this.lanePriorityTexts[i]
        .setPosition(pBtnRect.x + pBtnRect.w / 2, pBtnRect.y + pBtnRect.h / 2)
        .setFontSize(isCompact ? '10px' : '11px')
        .setColor(lane.priority === 'HIGH' ? '#52e5a8' : '#d4e5f7')
        .setText(`▲ ${lane.priority}`);

      // Right section: Scrolling Timeline + Buffer Bar + Progress Bar
      const rightX = infoX + infoW + (isCompact ? 6 : 12);
      const rightW = Math.max(80, r.x + r.w - rightX - 12);

      // 3a. Scrolling 2D Time-Slice Timeline strip
      const tlY = r.y + (isCompact ? 8 : 11);
      const tlH = Math.max(14, r.h * 0.28);
      d.fillStyle(0x0b1220, 0.9);
      d.fillRoundedRect(rightX, tlY, rightW, tlH, 5);

      const slots = lane.timeline.length;
      const cellGap = 2;
      const cellW = Math.max(2, (rightW - 6 - cellGap * (slots - 1)) / slots);
      for (let s = 0; s < slots; s++) {
        const val = lane.timeline[s];
        const cx = rightX + 3 + s * (cellW + cellGap);
        if (val === 1) {
          d.fillStyle(lane.color, 0.92);
        } else if (val === 2) {
          d.fillStyle(0xff4d5a, 0.85);
        } else {
          d.fillStyle(0x1f2d44, 0.7);
        }
        d.fillRoundedRect(cx, tlY + 3, cellW, tlH - 6, 2);
      }

      // 3b. Patience / Buffer Bar
      const bufY = tlY + tlH + (isCompact ? 7 : 10);
      const barH = isCompact ? 10 : 12;
      const bufCol = lane.buffer > 50 ? 0x52e5a8 : lane.buffer > 25 ? 0xf7b955 : 0xff5a66;
      d.fillStyle(0x0c1423, 1);
      d.fillRoundedRect(rightX, bufY, rightW, barH, 5);
      d.fillStyle(bufCol, 1);
      d.fillRoundedRect(rightX, bufY, Math.max(2, rightW * (lane.buffer / 100)), barH, 5);

      // 3c. Progress Bar
      const progY = bufY + barH + (isCompact ? 6 : 8);
      const progH = isCompact ? 7 : 8;
      d.fillStyle(0x0c1423, 1);
      d.fillRoundedRect(rightX, progY, rightW, progH, 4);
      d.fillStyle(lane.color, 0.85);
      d.fillRoundedRect(rightX, progY, Math.max(2, rightW * (lane.progress / 100)), progH, 4);

      // Meta readout on right edge
      this.laneMetaTexts[i]
        .setPosition(r.x + r.w - 12, r.y + r.h - (isCompact ? 10 : 12))
        .setFontSize(isCompact ? '10px' : '11.5px')
        .setText(`BUFFER ${Math.round(lane.buffer)}%  •  DONE ${lane.tasksCompleted}`);
    }

    // 4. Virtual Memory RAM Shelf + Disk Storage Crate
    if (this.sim.shift.enableRam && ramArea) {
      const ramFull = this.sim.getRamUsed() >= this.sim.ramSlots.length;
      const overflowAlpha = this.sim.ramOverflowFlash;
      g.fillStyle(ramFull ? 0x261522 : 0x101a2c, 0.94);
      g.fillRoundedRect(ramArea.x, ramArea.y, ramArea.w, ramArea.h, 14);
      g.lineStyle(ramFull ? 2.5 : 1.5, ramFull || overflowAlpha > 0.1 ? 0xff6b6b : 0x3b6388, 0.85);
      g.strokeRoundedRect(ramArea.x, ramArea.y, ramArea.w, ramArea.h, 14);

      const pulse = 0.5 + 0.5 * Math.sin(this.visualTime * 6.5);
      let idleCount = 0;

      for (let i = 0; i < ramSlotRects.length; i++) {
        const sr = ramSlotRects[i];
        const page = this.sim.ramSlots[i];
        if (!page) {
          g.fillStyle(0x0c1422, 0.85);
          g.fillRoundedRect(sr.x, sr.y, sr.w, sr.h, 8);
          g.lineStyle(1, 0x2a3e5c, 0.65);
          g.strokeRoundedRect(sr.x, sr.y, sr.w, sr.h, 8);
          this.ramSlotTexts[i].setPosition(sr.x + sr.w / 2, sr.y + sr.h / 2).setColor('#556b8a').setText('FREE');
        } else if (page.state === 'idle') {
          idleCount++;
          g.fillStyle(0x1b3c46, 0.95);
          g.fillRoundedRect(sr.x, sr.y, sr.w, sr.h, 8);
          g.lineStyle(2, 0x52e5a8, 0.6 + pulse * 0.4);
          g.strokeRoundedRect(sr.x, sr.y, sr.w, sr.h, 8);
          // Colored top tag bar
          d.fillStyle(page.ownerColor, 0.9);
          d.fillRoundedRect(sr.x + 4, sr.y + 4, sr.w - 8, 5, 2);
          this.ramSlotTexts[i]
            .setPosition(sr.x + sr.w / 2, sr.y + sr.h / 2 + 2)
            .setColor('#7bf7c6')
            .setText(`${page.ownerLabel}\nIDLE`);
        } else {
          g.fillStyle(0x1a2840, 0.95);
          g.fillRoundedRect(sr.x, sr.y, sr.w, sr.h, 8);
          g.lineStyle(1.5, page.ownerColor, 0.85);
          g.strokeRoundedRect(sr.x, sr.y, sr.w, sr.h, 8);
          d.fillStyle(page.ownerColor, 1);
          d.fillRoundedRect(sr.x + 4, sr.y + 4, sr.w - 8, 5, 2);
          this.ramSlotTexts[i]
            .setPosition(sr.x + sr.w / 2, sr.y + sr.h / 2 + 2)
            .setColor('#e4f0ff')
            .setText(`${page.ownerLabel}\nACT`);
        }
      }

      // Swap Idle quick button
      const canSwap = idleCount > 0;
      g.fillStyle(canSwap ? 0x52e5a8 : 0x26354d, canSwap ? 0.92 : 0.7);
      g.fillRoundedRect(swapBtnRect.x, swapBtnRect.y, swapBtnRect.w, swapBtnRect.h, 9);
      g.lineStyle(1.5, canSwap ? 0xb5ffe1 : 0x455d80, 0.9);
      g.strokeRoundedRect(swapBtnRect.x, swapBtnRect.y, swapBtnRect.w, swapBtnRect.h, 9);
      this.swapBtnText
        .setColor(canSwap ? '#07141e' : '#7f95b3')
        .setText(canSwap ? `SWAP (${idleCount})` : 'SWAP IDLE');

      this.crateCountText.setText(`DISK: ${this.sim.diskSwappedCount}`);
    }

    // 5. Flashing Red Grinding Interlocking Deadlock Gears
    const dl = this.sim.deadlock;
    if (dl && laneRects[dl.laneA] && laneRects[dl.laneB]) {
      const rA = laneRects[dl.laneA];
      const rB = laneRects[dl.laneB];
      const shakeX = Math.sin(this.visualTime * 54) * 3.2;
      const shakeY = Math.cos(this.visualTime * 47) * 2.6;
      const flash = 0.55 + 0.45 * Math.sin(this.visualTime * 14);
      const gearSize = isCompact ? 34 : 44;

      const ax = rA.x + rA.w * 0.56;
      const ay = rA.y + rA.h / 2;
      const bx = rB.x + rB.w * 0.56;
      const by = rB.y + rB.h / 2;

      // Interlocking gear pair on Lane A
      this.deadlockGears[0]
        .setVisible(true)
        .setPosition(ax - gearSize * 0.36 + shakeX, ay + shakeY)
        .setScale(gearSize / 256)
        .setRotation(this.visualTime * 3.8 + Math.sin(this.visualTime * 28) * 0.25)
        .setAlpha(0.75 + flash * 0.25);
      this.deadlockGears[1]
        .setVisible(true)
        .setPosition(ax + gearSize * 0.36 - shakeX, ay - shakeY)
        .setScale((gearSize * 0.84) / 256)
        .setRotation(-this.visualTime * 3.8 - Math.sin(this.visualTime * 28) * 0.25)
        .setAlpha(0.75 + flash * 0.25);

      // Interlocking gear pair on Lane B
      this.deadlockGears[2]
        .setVisible(true)
        .setPosition(bx - gearSize * 0.36 - shakeX, by + shakeY)
        .setScale(gearSize / 256)
        .setRotation(-this.visualTime * 3.8 + Math.sin(this.visualTime * 28) * 0.25)
        .setAlpha(0.75 + flash * 0.25);
      this.deadlockGears[3]
        .setVisible(true)
        .setPosition(bx + gearSize * 0.36 + shakeX, by - shakeY)
        .setScale((gearSize * 0.84) / 256)
        .setRotation(this.visualTime * 3.8 - Math.sin(this.visualTime * 28) * 0.25)
        .setAlpha(0.75 + flash * 0.25);

      // Circular wait red link between both deadlocked lanes
      fx.lineStyle(3.5, 0xff3b4e, 0.55 + flash * 0.45);
      fx.beginPath();
      fx.moveTo(ax, ay);
      fx.lineTo(ax + 44, (ay + by) / 2);
      fx.lineTo(bx, by);
      fx.strokePath();

      // Break Lock button centered between the two lanes
      const btnW = isCompact ? 142 : 168;
      const btnH = 44;
      const midX = Math.min(this.layout.w - btnW / 2 - 14, ax + 52);
      const midY = (ay + by) / 2;
      this.deadlockBtnRect = { x: midX - btnW / 2, y: midY - btnH / 2, w: btnW, h: btnH };

      fx.fillStyle(0xd92638, 0.96);
      fx.fillRoundedRect(this.deadlockBtnRect.x, this.deadlockBtnRect.y, btnW, btnH, 10);
      fx.lineStyle(2.5, 0xffc2c7, 0.65 + flash * 0.35);
      fx.strokeRoundedRect(this.deadlockBtnRect.x, this.deadlockBtnRect.y, btnW, btnH, 10);

      this.deadlockBadgeText
        .setVisible(true)
        .setPosition(midX, midY)
        .setText(`BREAK LOCK! (${Math.ceil(dl.timer)}s)`);
    } else {
      for (const gear of this.deadlockGears) gear.setVisible(false);
      this.deadlockBadgeText.setVisible(false);
      this.deadlockBtnRect = { x: 0, y: 0, w: 0, h: 0 };
    }

    // 6. Spark particles
    for (const sp of this.sparks) {
      const alpha = 1 - sp.life / sp.maxLife;
      fx.fillStyle(sp.color, alpha);
      fx.fillCircle(sp.x, sp.y, sp.size * alpha);
    }

    // 7. In-world Friendly Educational Tooltip Bubble right above active lane / target
    this.renderTooltipBubble();
  }

  private renderTooltipBubble(): void {
    const tip = this.screenMode === 'playing' ? this.sim.activeTooltip : null;
    this.tooltipGfx.clear();

    if (!tip) {
      this.tooltipTitle.setVisible(false);
      this.tooltipBody.setVisible(false);
      this.tooltipActionText.setVisible(false);
      this.tooltipBtnText.setVisible(false);
      this.tooltipBtnRect = { x: 0, y: 0, w: 0, h: 0 };
      return;
    }

    const { w, h, hudRect, cpuRect, laneRects, ramArea, isCompact } = this.layout;
    const bubbleW = Math.min(isCompact ? 310 : 390, w - 24);

    this.tooltipTitle.setVisible(true).setFontSize(isCompact ? '13.5px' : '15px').setText(
      tip.stepIndex ? `${tip.title} (${tip.stepIndex}/${tip.totalSteps})` : tip.title
    );
    this.tooltipBody
      .setVisible(true)
      .setFontSize(isCompact ? '12px' : '13px')
      .setWordWrapWidth(bubbleW - 28)
      .setText(tip.body);
    this.tooltipActionText
      .setVisible(Boolean(tip.actionHint))
      .setFontSize(isCompact ? '11.5px' : '12px')
      .setText(tip.actionHint ?? '');

    const bodyH = this.tooltipBody.height;
    const bubbleH = 14 + 22 + bodyH + 10 + 36 + 10;

    // Determine anchor point (directly above the active lane / panel)
    let targetX = w / 2;
    let targetY = hudRect.y + hudRect.h + 90;
    if (tip.target === 'cpu') {
      if (this.layout.isPortrait) {
        targetX = cpuRect.x + cpuRect.w * 0.5;
        targetY = cpuRect.y + cpuRect.h + 4;
      } else {
        targetX = cpuRect.x + cpuRect.w + bubbleW * 0.5 + 18;
        targetY = cpuRect.y + cpuRect.h * 0.5;
      }
    } else if (tip.target === 'lane0' && laneRects[0]) {
      targetX = laneRects[0].x + laneRects[0].w * 0.52;
      targetY = laneRects[0].y;
    } else if (tip.target === 'lane1' && laneRects[1]) {
      targetX = laneRects[1].x + laneRects[1].w * 0.52;
      targetY = laneRects[1].y;
    } else if (tip.target === 'ram' && ramArea) {
      targetX = ramArea.x + ramArea.w * 0.4;
      targetY = ramArea.y;
    } else if (tip.target === 'deadlock' && this.sim.deadlock) {
      const rA = laneRects[this.sim.deadlock.laneA] ?? laneRects[0];
      targetX = Math.max(bubbleW * 0.5 + 16, (this.deadlockBtnRect.x || w * 0.5) - bubbleW * 0.5 - 16);
      targetY = rA ? rA.y + rA.h + 8 : h * 0.45;
    }

    // Place bubble right above target, clamping inside safe viewport bounds
    let bx = Phaser.Math.Clamp(targetX - bubbleW / 2, 12, w - bubbleW - 12);
    let by = targetY - bubbleH - 14;
    let pointerDown = true;

    if (by < hudRect.y + hudRect.h + 6) {
      // If not enough room above, place just below the target's top edge safely
      by = Math.min(h - bubbleH - 12, Math.max(hudRect.y + hudRect.h + 8, targetY + 14));
      pointerDown = false;
    }

    // Draw bubble
    this.tooltipGfx.fillStyle(0x0b1628, 0.97);
    this.tooltipGfx.fillRoundedRect(bx, by, bubbleW, bubbleH, 12);
    this.tooltipGfx.lineStyle(2, 0x56ccf2, 0.95);
    this.tooltipGfx.strokeRoundedRect(bx, by, bubbleW, bubbleH, 12);

    // Speech pointer triangle
    const tipPx = Phaser.Math.Clamp(targetX, bx + 24, bx + bubbleW - 24);
    if (pointerDown) {
      this.tooltipGfx.fillStyle(0x0b1628, 1);
      this.tooltipGfx.fillTriangle(tipPx - 10, by + bubbleH - 1, tipPx + 10, by + bubbleH - 1, tipPx, by + bubbleH + 11);
      this.tooltipGfx.lineStyle(2, 0x56ccf2, 0.95);
      this.tooltipGfx.lineBetween(tipPx - 10, by + bubbleH, tipPx, by + bubbleH + 11);
      this.tooltipGfx.lineBetween(tipPx + 10, by + bubbleH, tipPx, by + bubbleH + 11);
    }

    this.tooltipTitle.setPosition(bx + 14, by + 12);
    this.tooltipBody.setPosition(bx + 14, by + 35);

    const footerY = by + bubbleH - 24;
    const btnW = 86;
    const btnH = 30;
    this.tooltipBtnRect = { x: bx + bubbleW - btnW - 12, y: footerY - btnH / 2, w: btnW, h: btnH };

    this.tooltipActionText
      .setPosition(bx + 14, footerY)
      .setWordWrapWidth(bubbleW - btnW - 34);

    this.tooltipGfx.fillStyle(0x52e5a8, 1);
    this.tooltipGfx.fillRoundedRect(this.tooltipBtnRect.x, this.tooltipBtnRect.y, btnW, btnH, 8);
    this.tooltipBtnText
      .setVisible(true)
      .setPosition(this.tooltipBtnRect.x + btnW / 2, this.tooltipBtnRect.y + btnH / 2)
      .setText(tip.stepIndex && tip.stepIndex < (tip.totalSteps ?? 3) ? 'Next →' : 'Got it!');
  }

  public getShiftById(id: number) {
    return SHIFTS.find((s) => s.id === id) ?? SHIFTS[0];
  }
}
