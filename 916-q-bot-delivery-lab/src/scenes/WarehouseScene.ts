import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { QAgent } from '../qlearning';
import { LabAudio } from '../audio';
import { Action, StepResult, ToolType } from '../types';

export interface SceneEvents {
  stepCompleted: (res: StepResult) => void;
  tileEdited: (info: { row: number; col: number; placed: string }) => void;
  ready: () => void;
}

const ACTION_ANGLES: Record<Action, number> = {
  0: -Math.PI / 2, // UP
  1: 0,            // RIGHT
  2: Math.PI / 2,  // DOWN
  3: Math.PI,      // LEFT
};

export class WarehouseScene extends Phaser.Scene {
  public eventsBus = new EventEmitter<SceneEvents>();

  private agent!: QAgent;
  private labAudio!: LabAudio;
  private activeTool: ToolType = 'breadcrumb';
  private isDemoMode = true;
  private isRunning = false;
  private speed = 1;

  private floorTile!: Phaser.GameObjects.TileSprite;
  private boardFrame!: Phaser.GameObjects.Graphics;
  private heatmapGfx!: Phaser.GameObjects.Graphics;
  private arrowGfx!: Phaser.GameObjects.Graphics;
  private hoverGfx!: Phaser.GameObjects.Graphics;
  private flashOverlay!: Phaser.GameObjects.Rectangle;

  private staticSprites: Phaser.GameObjects.Image[] = [];
  private shapingSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private qbotSprite!: Phaser.GameObjects.Image;
  private forkliftSprite: Phaser.GameObjects.Image | null = null;
  private goalSprite: Phaser.GameObjects.Image | null = null;
  private confettiEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;

  // Grid geometry
  private originX = 0;
  private originY = 0;
  private tileSize = 64;
  private hoverTile: { row: number; col: number } | null = null;

  // Step timing & interpolation
  private stepAccum = 0;
  private botVisualX = 0;
  private botVisualY = 0;
  private botTargetX = 0;
  private botTargetY = 0;
  private botTargetAngle = 0;

  private flVisualX = 0;
  private flVisualY = 0;
  private flTargetX = 0;
  private flTargetY = 0;
  private flTargetAngle = 0;

  private pulseTime = 0;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'WarehouseScene' });
  }

  public bindSystems(agent: QAgent, audio: LabAudio): void {
    this.agent = agent;
    this.labAudio = audio;
  }

  public setDemoMode(demo: boolean): void {
    this.isDemoMode = demo;
  }

  public setRunning(running: boolean): void {
    this.isRunning = running;
  }

  public setSpeed(speed: number): void {
    this.speed = speed;
  }

  public setTool(tool: ToolType): void {
    this.activeTool = tool;
  }

  public preload(): void {
    this.load.image('warehouse_floor', 'assets/backgrounds/warehouse_floor.png');
    this.load.image('qbot', 'assets/sprites/qbot.png');
    this.load.image('forklift', 'assets/sprites/forklift.png');
    this.load.image('goal_dock', 'assets/sprites/goal_dock.png');
    this.load.image('crate_wall', 'assets/sprites/crate_wall.png');
    this.load.image('hazard_spill', 'assets/sprites/hazard_spill.png');
    this.load.image('breadcrumb_token', 'assets/sprites/breadcrumb_token.png');
    this.load.image('caution_cone', 'assets/sprites/caution_cone.png');
  }

  public create(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // Create tiny particle texture once
    if (!this.textures.exists('fx_confetti')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xffffff, 1);
      g.fillRoundedRect(0, 0, 10, 10, 2);
      g.generateTexture('fx_confetti', 10, 10);
      g.destroy();
    }

    // Seamless warehouse metallic floor backdrop
    this.floorTile = this.add.tileSprite(w / 2, h / 2, w, h, 'warehouse_floor');
    this.floorTile.setTint(0x64748b);
    this.floorTile.setDepth(0);

    this.boardFrame = this.add.graphics().setDepth(2);
    this.heatmapGfx = this.add.graphics().setDepth(3);
    this.arrowGfx = this.add.graphics().setDepth(5);
    this.hoverGfx = this.add.graphics().setDepth(9);

    // Particle emitters
    this.confettiEmitter = this.add.particles(0, 0, 'fx_confetti', {
      speed: { min: 90, max: 260 },
      angle: { min: 0, max: 360 },
      scale: { start: 1.0, end: 0.1 },
      alpha: { start: 1, end: 0 },
      lifespan: 750,
      gravityY: 160,
      tint: [0x38bdf8, 0x34d399, 0xfbbf24, 0xf472b6, 0xa78bfa],
      emitting: false,
    });
    this.confettiEmitter.setDepth(20);

    this.sparkEmitter = this.add.particles(0, 0, 'fx_confetti', {
      speed: { min: 70, max: 190 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.9, end: 0.1 },
      alpha: { start: 1, end: 0 },
      lifespan: 420,
      tint: [0xf87171, 0xfb923c, 0xfef08a],
      emitting: false,
    });
    this.sparkEmitter.setDepth(20);

    // Screen red flash overlay for penalties
    this.flashOverlay = this.add.rectangle(w / 2, h / 2, w, h, 0xef4444, 0).setDepth(25);

    // Q-Bot sprite
    this.qbotSprite = this.add.image(0, 0, 'qbot').setDepth(14);

    // Input for placing/removing shaping tiles
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isDemoMode) return;
      this.hoverTile = this.screenToTile(pointer.x, pointer.y);
      this.drawHover();
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isDemoMode) return;
      const cell = this.screenToTile(pointer.x, pointer.y);
      if (!cell) return;
      this.labAudio.unlockAndStartBgm();
      const result = this.agent.applyTool(cell.row, cell.col, this.activeTool);
      if (result.changed) {
        this.rebuildShapingSprites();
        if (result.placed === 'breadcrumb') this.labAudio.playBreadcrumb();
        else if (result.placed === 'caution') this.labAudio.playCaution();
        else this.labAudio.playClick();
        this.eventsBus.emit('tileEdited', {
          row: cell.row,
          col: cell.col,
          placed: result.placed,
        });
      }
    });

    this.rebuildBoard();

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.handleResize(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    this.eventsBus.emit('ready');
  }

  private handleResize(w: number, h: number): void {
    if (!this.floorTile || !this.flashOverlay) return;
    this.floorTile.setPosition(w / 2, h / 2).setSize(w, h);
    this.flashOverlay.setPosition(w / 2, h / 2).setSize(w, h);
    this.computeLayout();
    this.positionAllSprites(true);
    this.drawBoardFrame();
    this.drawHeatmapAndArrows();
    this.drawHover();
  }

  private computeLayout(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const isPortraitPhone = w <= 680 && h > w;
    const isCompactLandscape = h <= 440 && w > h;

    let padTop = 70;
    let padBottom = 56;
    let padLeft = 20;
    let padRight = 324;

    if (this.isDemoMode) {
      padTop = 24;
      padBottom = 24;
      padLeft = 24;
      padRight = 24;
    } else {
      const topHudEl = document.getElementById('top-hud');
      const dockEl = document.getElementById('control-dock');
      const topHudBottom = topHudEl ? topHudEl.getBoundingClientRect().bottom : 64;
      const dockRect = dockEl ? dockEl.getBoundingClientRect() : null;

      if (isPortraitPhone) {
        padTop = Math.max(110, Math.ceil(topHudBottom) + 38);
        padBottom = dockRect && dockRect.height > 0 ? Math.ceil(h - dockRect.top) + 12 : Math.round(h * 0.45);
        padLeft = 10;
        padRight = 10;
      } else {
        padTop = Math.max(54, Math.ceil(topHudBottom) + 14);
        padBottom = isCompactLandscape ? 40 : 56;
        padLeft = isCompactLandscape ? 12 : 20;
        padRight = dockRect && dockRect.width > 0 ? Math.ceil(w - dockRect.left) + 16 : 324;
      }
    }

    const availW = Math.max(160, w - padLeft - padRight);
    const availH = Math.max(140, h - padTop - padBottom);

    this.tileSize = Math.floor(Math.min(availW / this.agent.cols, availH / this.agent.rows, 96));
    const gridW = this.tileSize * this.agent.cols;
    const gridH = this.tileSize * this.agent.rows;

    this.originX = Math.round(padLeft + (availW - gridW) / 2);
    this.originY = Math.round(padTop + (availH - gridH) / 2);
  }

  private tileCenter(r: number, c: number): { x: number; y: number } {
    return {
      x: this.originX + (c + 0.5) * this.tileSize,
      y: this.originY + (r + 0.5) * this.tileSize,
    };
  }

  private screenToTile(x: number, y: number): { row: number; col: number } | null {
    const col = Math.floor((x - this.originX) / this.tileSize);
    const row = Math.floor((y - this.originY) / this.tileSize);
    if (row < 0 || row >= this.agent.rows || col < 0 || col >= this.agent.cols) return null;
    return { row, col };
  }

  public rebuildBoard(): void {
    // Clear old static sprites
    for (const s of this.staticSprites) s.destroy();
    this.staticSprites = [];
    this.goalSprite = null;

    if (this.forkliftSprite) {
      this.forkliftSprite.destroy();
      this.forkliftSprite = null;
    }

    this.computeLayout();

    for (let r = 0; r < this.agent.rows; r++) {
      for (let c = 0; c < this.agent.cols; c++) {
        const t = this.agent.tiles[r][c];
        const pos = this.tileCenter(r, c);
        if (t === 'wall') {
          const s = this.add.image(pos.x, pos.y, 'crate_wall').setDepth(6);
          s.setData('gridPos', { r, c, scaleFactor: 0.94 });
          this.staticSprites.push(s);
        } else if (t === 'goal') {
          const s = this.add.image(pos.x, pos.y, 'goal_dock').setDepth(6);
          s.setData('gridPos', { r, c, scaleFactor: 0.95 });
          this.staticSprites.push(s);
          this.goalSprite = s;
        } else if (t === 'hazard') {
          const s = this.add.image(pos.x, pos.y, 'hazard_spill').setDepth(6);
          s.setData('gridPos', { r, c, scaleFactor: 0.88 });
          this.staticSprites.push(s);
        }
      }
    }

    if (this.agent.forklift) {
      const fl = this.agent.forklift;
      const pos = this.tileCenter(fl.row, fl.col);
      this.forkliftSprite = this.add.image(pos.x, pos.y, 'forklift').setDepth(12);
    }

    this.rebuildShapingSprites();
    this.positionAllSprites(true);
    this.drawBoardFrame();
    this.drawHeatmapAndArrows();
  }

  public rebuildShapingSprites(): void {
    for (const s of this.shapingSprites.values()) s.destroy();
    this.shapingSprites.clear();

    for (let r = 0; r < this.agent.rows; r++) {
      for (let c = 0; c < this.agent.cols; c++) {
        const sh = this.agent.shaping[r][c];
        if (sh === 'none') continue;
        const pos = this.tileCenter(r, c);
        const key = sh === 'breadcrumb' ? 'breadcrumb_token' : 'caution_cone';
        const s = this.add.image(pos.x, pos.y, key).setDepth(7);
        s.setDisplaySize(this.tileSize * 0.68, this.tileSize * 0.68);
        this.shapingSprites.set(`${r},${c}`, s);
      }
    }
  }

  private positionAllSprites(snap: boolean): void {
    for (const s of this.staticSprites) {
      const info = s.getData('gridPos') as { r: number; c: number; scaleFactor: number };
      const pos = this.tileCenter(info.r, info.c);
      s.setPosition(pos.x, pos.y);
      s.setDisplaySize(this.tileSize * info.scaleFactor, this.tileSize * info.scaleFactor);
    }

    for (const [key, s] of this.shapingSprites.entries()) {
      const [r, c] = key.split(',').map(Number);
      const pos = this.tileCenter(r, c);
      s.setPosition(pos.x, pos.y);
      s.setDisplaySize(this.tileSize * 0.68, this.tileSize * 0.68);
    }

    const botPos = this.tileCenter(this.agent.botRow, this.agent.botCol);
    this.botTargetX = botPos.x;
    this.botTargetY = botPos.y;
    this.botTargetAngle = ACTION_ANGLES[this.agent.botFacing];
    this.qbotSprite.setDisplaySize(this.tileSize * 0.78, this.tileSize * 0.78);
    if (snap) {
      this.botVisualX = botPos.x;
      this.botVisualY = botPos.y;
      this.qbotSprite.setPosition(botPos.x, botPos.y);
      this.qbotSprite.setRotation(this.botTargetAngle);
    }

    if (this.forkliftSprite && this.agent.forklift) {
      const fl = this.agent.forklift;
      const flPos = this.tileCenter(fl.row, fl.col);
      this.flTargetX = flPos.x;
      this.flTargetY = flPos.y;
      // Compute orientation from path movement
      const nextIdx = Phaser.Math.Clamp(fl.index + fl.dir, 0, fl.path.length - 1);
      const dr = fl.path[nextIdx].row - fl.row;
      const dc = fl.path[nextIdx].col - fl.col;
      if (dr !== 0 || dc !== 0) {
        this.flTargetAngle = Math.atan2(dr, dc);
      }
      // Forklift texture is 256x128 (2:1 aspect), preserve aspect ratio
      const flW = this.tileSize * 0.92;
      this.forkliftSprite.setDisplaySize(flW, flW * 0.5);
      if (snap) {
        this.flVisualX = flPos.x;
        this.flVisualY = flPos.y;
        this.forkliftSprite.setPosition(flPos.x, flPos.y);
        this.forkliftSprite.setRotation(this.flTargetAngle);
      }
    }
  }

  private drawBoardFrame(): void {
    const g = this.boardFrame;
    g.clear();
    const gridW = this.tileSize * this.agent.cols;
    const gridH = this.tileSize * this.agent.rows;

    // Dark recessed board backing
    g.fillStyle(0x0b1324, 0.86);
    g.fillRoundedRect(this.originX - 8, this.originY - 8, gridW + 16, gridH + 16, 14);
    g.lineStyle(2, 0x38bdf8, 0.55);
    g.strokeRoundedRect(this.originX - 8, this.originY - 8, gridW + 16, gridH + 16, 14);

    // Draw forklift patrol track lane indicator if present
    if (this.agent.level.forklift && this.agent.level.forklift.path.length > 1) {
      const path = this.agent.level.forklift.path;
      for (const cell of path) {
        const tx = this.originX + cell.col * this.tileSize;
        const ty = this.originY + cell.row * this.tileSize;
        g.fillStyle(0xfbbf24, 0.1);
        g.fillRect(tx + 2, ty + 2, this.tileSize - 4, this.tileSize - 4);
        g.lineStyle(1.5, 0xfbbf24, 0.35);
        g.strokeRect(tx + 3, ty + 3, this.tileSize - 6, this.tileSize - 6);
      }
    }

    // Start pad subtle cyan ring
    const sp = this.tileCenter(this.agent.startPos.row, this.agent.startPos.col);
    g.lineStyle(2, 0x38bdf8, 0.55);
    g.strokeCircle(sp.x, sp.y, this.tileSize * 0.36);
  }

  public drawHeatmapAndArrows(): void {
    const hg = this.heatmapGfx;
    const ag = this.arrowGfx;
    hg.clear();
    ag.clear();

    const ts = this.tileSize;
    for (let r = 0; r < this.agent.rows; r++) {
      for (let c = 0; c < this.agent.cols; c++) {
        const tile = this.agent.tiles[r][c];
        const x = this.originX + c * ts;
        const y = this.originY + r * ts;

        // Crisp subtle grid lines
        hg.lineStyle(1, 0x334155, 0.45);
        hg.strokeRect(x, y, ts, ts);

        if (tile === 'wall' || tile === 'goal' || tile === 'hazard') continue;
        if (!this.agent.hasVisited(r, c)) continue;

        const maxQ = this.agent.getMaxQ(r, c);
        if (Math.abs(maxQ) > 0.04) {
          let color = 0x38bdf8;
          let alpha = 0.22;
          if (maxQ > 0) {
            const norm = Phaser.Math.Clamp(maxQ / 24, 0, 1);
            // Blend neon cyan -> glowing emerald
            color = norm > 0.45 ? 0x34d399 : 0x38bdf8;
            alpha = 0.18 + norm * 0.48;
          } else {
            const norm = Phaser.Math.Clamp(Math.abs(maxQ) / 12, 0, 1);
            color = 0xf87171;
            alpha = 0.16 + norm * 0.42;
          }
          hg.fillStyle(color, alpha);
          hg.fillRoundedRect(x + 3, y + 3, ts - 6, ts - 6, 7);
          hg.lineStyle(1.5, color, Math.min(0.85, alpha + 0.25));
          hg.strokeRoundedRect(x + 3, y + 3, ts - 6, ts - 6, 7);
        }

        // Draw glowing directional policy arrow
        const bestA = this.agent.getBestAction(r, c);
        const bestVal = this.agent.getQ(r, c, bestA);
        if (Math.abs(bestVal) > 0.06) {
          const cx = x + ts * 0.5;
          const cy = y + ts * 0.5;
          const ang = ACTION_ANGLES[bestA];
          const len = ts * 0.25;
          const arrowColor = bestVal >= 0 ? (bestVal > 10 ? 0x6ee7b7 : 0x7dd3fc) : 0xfca5a5;
          const alpha = Phaser.Math.Clamp(0.55 + Math.abs(bestVal) / 22, 0.55, 0.98);

          const tipX = cx + Math.cos(ang) * len;
          const tipY = cy + Math.sin(ang) * len;
          const tailX = cx - Math.cos(ang) * (len * 0.68);
          const tailY = cy - Math.sin(ang) * (len * 0.68);

          // Soft neon outer halo
          ag.lineStyle(Math.max(6, ts * 0.11), arrowColor, alpha * 0.28);
          ag.beginPath();
          ag.moveTo(tailX, tailY);
          ag.lineTo(tipX, tipY);
          ag.strokePath();

          // Crisp inner core
          ag.lineStyle(Math.max(2.8, ts * 0.055), arrowColor, alpha);
          ag.beginPath();
          ag.moveTo(tailX, tailY);
          ag.lineTo(tipX, tipY);
          ag.strokePath();

          // Arrowhead
          const headLen = ts * 0.15;
          const leftAng = ang + Math.PI * 0.78;
          const rightAng = ang - Math.PI * 0.78;
          ag.fillStyle(arrowColor, alpha);
          ag.fillTriangle(
            tipX,
            tipY,
            tipX + Math.cos(leftAng) * headLen,
            tipY + Math.sin(leftAng) * headLen,
            tipX + Math.cos(rightAng) * headLen,
            tipY + Math.sin(rightAng) * headLen
          );
        }
      }
    }
  }

  private drawHover(): void {
    const g = this.hoverGfx;
    g.clear();
    if (!this.hoverTile || this.isDemoMode) return;
    if (!this.agent.canEditTile(this.hoverTile.row, this.hoverTile.col)) return;

    const x = this.originX + this.hoverTile.col * this.tileSize;
    const y = this.originY + this.hoverTile.row * this.tileSize;
    const color =
      this.activeTool === 'breadcrumb'
        ? 0xfbbf24
        : this.activeTool === 'caution'
          ? 0xf87171
          : 0x38bdf8;
    g.lineStyle(2.5, color, 0.9);
    g.strokeRoundedRect(x + 2, y + 2, this.tileSize - 4, this.tileSize - 4, 7);
  }

  public performSingleStep(): StepResult {
    const res = this.agent.step();
    this.handleStepVisuals(res);
    this.eventsBus.emit('stepCompleted', res);
    return res;
  }

  private handleStepVisuals(res: StepResult): void {
    this.drawHeatmapAndArrows();

    const destPos = this.tileCenter(res.row, res.col);
    if (res.episodeEnded) {
      // Snap back to start after triggering FX at the event tile
      const startPos = this.tileCenter(this.agent.botRow, this.agent.botCol);
      this.botVisualX = startPos.x;
      this.botVisualY = startPos.y;
      this.botTargetX = startPos.x;
      this.botTargetY = startPos.y;
      this.botTargetAngle = ACTION_ANGLES[this.agent.botFacing];
    } else {
      this.botTargetX = destPos.x;
      this.botTargetY = destPos.y;
      this.botTargetAngle = ACTION_ANGLES[this.agent.botFacing];
    }

    if (this.forkliftSprite && this.agent.forklift) {
      const fl = this.agent.forklift;
      const flPos = this.tileCenter(fl.row, fl.col);
      this.flTargetX = flPos.x;
      this.flTargetY = flPos.y;
      if (res.episodeEnded) {
        this.flVisualX = flPos.x;
        this.flVisualY = flPos.y;
      }
      const nextIdx = Phaser.Math.Clamp(fl.index + fl.dir, 0, fl.path.length - 1);
      const dr = fl.path[nextIdx].row - fl.row;
      const dc = fl.path[nextIdx].col - fl.col;
      if (dr !== 0 || dc !== 0) {
        this.flTargetAngle = Math.atan2(dr, dc);
      }
    }

    if (this.isDemoMode) return;

    if (res.event === 'goal') {
      this.labAudio.playDeliver();
      this.confettiEmitter.explode(26, destPos.x, destPos.y);
      this.spawnFloatingText(destPos.x, destPos.y - 10, '+30 DELIVERED!', '#34d399');
    } else if (res.event === 'hazard' || res.event === 'forklift') {
      this.labAudio.playPenalty();
      this.triggerRedFlash();
      this.sparkEmitter.explode(14, destPos.x, destPos.y);
      const label = res.event === 'forklift' ? '-15 FORKLIFT!' : '-15 SPILL!';
      this.spawnFloatingText(destPos.x, destPos.y - 10, label, '#f87171');
    } else if (res.event === 'caution') {
      this.labAudio.playCaution();
      this.triggerRedFlash(0.14);
      if (this.speed <= 2) {
        this.spawnFloatingText(destPos.x, destPos.y - 8, '-6', '#fca5a5');
      }
    } else if (res.event === 'breadcrumb') {
      if (this.speed <= 2) {
        this.labAudio.playBreadcrumb();
        this.spawnFloatingText(destPos.x, destPos.y - 8, '+2.5', '#fbbf24');
      }
    } else if (res.event === 'move' && this.speed <= 2) {
      this.labAudio.playStep();
    }
  }

  private triggerRedFlash(peakAlpha = 0.28): void {
    this.flashOverlay.setAlpha(peakAlpha);
    this.tweens.killTweensOf(this.flashOverlay);
    this.tweens.add({
      targets: this.flashOverlay,
      alpha: 0,
      duration: 240,
      ease: 'Quad.easeOut',
    });
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const txt = this.add
      .text(x, y, text, {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        stroke: '#06131f',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(22);

    this.tweens.add({
      targets: txt,
      y: y - 34,
      alpha: 0,
      duration: 680,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  public advanceSimulation(dtSeconds: number): void {
    const active = this.isDemoMode || this.isRunning;
    if (!active) return;

    const stepsPerSec = this.isDemoMode ? 5 : 4 * this.speed;
    this.stepAccum += dtSeconds * stepsPerSec;

    // Cap steps per tick so frame stays smooth at 60fps
    const maxBatch = Math.min(Math.floor(this.stepAccum), 12);
    if (maxBatch > 0) {
      this.stepAccum -= maxBatch;
      for (let i = 0; i < maxBatch; i++) {
        this.performSingleStep();
      }
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.pulseTime += dt;

    this.advanceSimulation(dt);

    // Smoothly interpolate Q-Bot position & facing
    const lerpRate = Math.min(1, dt * (this.speed >= 5 ? 28 : 16));
    this.botVisualX = Phaser.Math.Linear(this.botVisualX, this.botTargetX, lerpRate);
    this.botVisualY = Phaser.Math.Linear(this.botVisualY, this.botTargetY, lerpRate);
    this.qbotSprite.setPosition(this.botVisualX, this.botVisualY);

    const angleDiff = Phaser.Math.Angle.Wrap(this.botTargetAngle - this.qbotSprite.rotation);
    this.qbotSprite.setRotation(this.qbotSprite.rotation + angleDiff * Math.min(1, dt * 18));

    // Subtle breathing pulse on goal dock
    if (this.goalSprite) {
      const pulse = 0.95 + Math.sin(this.pulseTime * 3.2) * 0.035;
      this.goalSprite.setDisplaySize(this.tileSize * pulse, this.tileSize * pulse);
    }

    // Smooth forklift interpolation
    if (this.forkliftSprite && this.agent.forklift) {
      this.flVisualX = Phaser.Math.Linear(this.flVisualX, this.flTargetX, lerpRate);
      this.flVisualY = Phaser.Math.Linear(this.flVisualY, this.flTargetY, lerpRate);
      this.forkliftSprite.setPosition(this.flVisualX, this.flVisualY);
      const flDiff = Phaser.Math.Angle.Wrap(this.flTargetAngle - this.forkliftSprite.rotation);
      this.forkliftSprite.setRotation(this.forkliftSprite.rotation + flDiff * Math.min(1, dt * 16));
    }
  }
}
