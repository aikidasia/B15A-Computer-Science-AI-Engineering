import Phaser from 'phaser';
import { SimSnapshot } from '../types';

interface VaporBubble {
  x: number;
  y: number;
  vy: number;
  vx: number;
  radius: number;
  color: number;
  targetHeightRatio: number; // 0..1 where it condenses
  alpha: number;
  wobblePhase: number;
}

interface LiquidDrop {
  x: number;
  y: number;
  vy: number;
  color: number;
  radius: number;
  alpha: number;
}

interface PipeFlowDot {
  t: number; // 0..1
  speed: number;
  color: number;
}

interface TowerLayout {
  colX: number; // center X of distillation column
  colTop: number;
  colBottom: number;
  colW: number;
  colH: number;
  reboilerTop: number;
  reboilerH: number;
  condenserX: number;
  condenserY: number;
  flaskBaseX: number;
  feedTankX: number;
  feedTankY: number;
  feedTankScale: number;
  compact: boolean;
}

export class LabScene extends Phaser.Scene {
  private bgImage?: Phaser.GameObjects.Image;
  private feedTank?: Phaser.GameObjects.Image;
  private towerGfx?: Phaser.GameObjects.Graphics;
  private particleGfx?: Phaser.GameObjects.Graphics;
  private labelGroup: Phaser.GameObjects.Text[] = [];

  private bubbles: VaporBubble[] = [];
  private drops: LiquidDrop[] = [];
  private feedDots: PipeFlowDot[] = [];
  private refluxDots: PipeFlowDot[] = [];

  private latestSnapshot?: SimSnapshot;
  private layout: TowerLayout = {
    colX: 640,
    colTop: 110,
    colBottom: 560,
    colW: 136,
    colH: 450,
    reboilerTop: 500,
    reboilerH: 60,
    condenserX: 740,
    condenserY: 110,
    flaskBaseX: 830,
    feedTankX: 430,
    feedTankY: 460,
    feedTankScale: 0.55,
    compact: false,
  };

  private animTime = 0;
  private bubbleSpawnAcc = 0;
  private dropSpawnAcc = 0;
  private onReadyCallback?: () => void;
  private onBubbleSfx?: () => void;
  private bubbleSfxCooldown = 0;

  constructor() {
    super({ key: 'LabScene' });
  }

  public setCallbacks(onReady: () => void, onBubbleSfx: () => void): void {
    this.onReadyCallback = onReady;
    this.onBubbleSfx = onBubbleSfx;
  }

  public setSnapshot(snapshot: SimSnapshot): void {
    this.latestSnapshot = snapshot;
  }

  public preload(): void {
    this.load.image('lab_bg', 'assets/backgrounds/lab_bg.png');
    this.load.image('feed_tank', 'assets/sprites/feed_tank.png');
  }

  public create(): void {
    this.bubbles = [];
    this.drops = [];
    this.feedDots = [];
    this.refluxDots = [];
    this.labelGroup = [];
    this.animTime = 0;

    for (let i = 0; i < 6; i++) {
      this.feedDots.push({ t: i / 6, speed: 0.45, color: 0x38e8ff });
      this.refluxDots.push({ t: i / 6, speed: 0.55, color: 0x38e8ff });
    }

    this.bgImage = this.add.image(0, 0, 'lab_bg').setOrigin(0.5, 0.5).setDepth(0);
    this.feedTank = this.add.image(0, 0, 'feed_tank').setOrigin(0.5, 1).setDepth(2);

    this.towerGfx = this.add.graphics().setDepth(3);
    this.particleGfx = this.add.graphics().setDepth(4);

    // Pre-create reusable crisp canvas labels for temperatures & flasks
    for (let i = 0; i < 16; i++) {
      const txt = this.add
        .text(0, 0, '', {
          fontFamily: 'ChakraPetch, system-ui, sans-serif',
          fontSize: '13px',
          color: '#e8f6ff',
          stroke: '#071320',
          strokeThickness: 3,
        })
        .setDepth(6)
        .setVisible(false);
      this.labelGroup.push(txt);
    }

    this.handleResize(this.scale.width, this.scale.height);
    const resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.handleResize(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', resizeHandler);
    this.events.once('shutdown', () => {
      this.scale.off('resize', resizeHandler);
    });

    if (this.onReadyCallback) {
      this.onReadyCallback();
    }
  }

  private handleResize(w: number, h: number): void {
    if (!this.bgImage || !this.feedTank) return;

    // Cover background seamlessly
    const bgScale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
    this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);

    const isPortrait = h > w && w < 720;
    const isShortLandscape = h < 460;

    if (isPortrait) {
      // Portrait phone: place tower in upper half above the HUD controls
      const topSafe = 66;
      const bottomSafe = Math.max(h * 0.46, 320);
      const availH = Math.max(190, h - topSafe - bottomSafe);
      const colW = Math.min(96, w * 0.25);
      const colX = w * 0.45;
      const colTop = topSafe + 28;
      const colBottom = colTop + availH - 20;

      this.layout = {
        colX,
        colTop,
        colBottom,
        colW,
        colH: colBottom - colTop,
        reboilerTop: colBottom - Math.max(36, (colBottom - colTop) * 0.16),
        reboilerH: Math.max(36, (colBottom - colTop) * 0.16),
        condenserX: colX + colW * 0.95,
        condenserY: colTop + 8,
        flaskBaseX: colX + colW * 1.45,
        feedTankX: colX - colW * 1.15,
        feedTankY: colBottom + 4,
        feedTankScale: Math.min(0.42, (availH * 0.35) / 256),
        compact: true,
      };
    } else {
      // Desktop / Editor / Landscape Phone: open center stage between left control panel & right output panel
      const leftMargin = w < 960 ? 236 : 284;
      const rightMargin = w < 960 ? 218 : 264;
      const stageLeft = leftMargin;
      const stageRight = Math.max(stageLeft + 260, w - rightMargin);
      const stageW = stageRight - stageLeft;
      const stageCenterX = stageLeft + stageW * 0.45;

      const topSafe = isShortLandscape ? 54 : 84;
      const bottomSafe = isShortLandscape ? 78 : 122;
      const availH = Math.max(180, h - topSafe - bottomSafe);
      const colW = Phaser.Math.Clamp(stageW * 0.25, 84, 146);
      const colTop = topSafe + 22;
      const colBottom = colTop + availH - 12;
      const reboilerH = Math.max(40, (colBottom - colTop) * 0.15);

      this.layout = {
        colX: stageCenterX,
        colTop,
        colBottom,
        colW,
        colH: colBottom - colTop,
        reboilerTop: colBottom - reboilerH,
        reboilerH,
        condenserX: stageCenterX + colW * 0.95,
        condenserY: colTop + 10,
        flaskBaseX: Math.min(stageRight - 46, stageCenterX + colW * 1.45),
        feedTankX: Math.max(stageLeft + 44, stageCenterX - colW * 1.18),
        feedTankY: colBottom + 4,
        feedTankScale: Phaser.Math.Clamp((availH * 0.34) / 256, 0.32, 0.62),
        compact: isShortLandscape || stageW < 340,
      };
    }

    this.feedTank.setPosition(this.layout.feedTankX, this.layout.feedTankY).setScale(this.layout.feedTankScale);
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.animTime += dt;
    this.bubbleSfxCooldown = Math.max(0, this.bubbleSfxCooldown - dt);

    if (!this.latestSnapshot || !this.towerGfx || !this.particleGfx) return;

    this.updateParticles(dt, this.latestSnapshot);
    this.drawTower(this.latestSnapshot);
    this.drawParticles(this.latestSnapshot);
  }

  private updateParticles(dt: number, snap: SimSnapshot): void {
    const L = this.layout;
    const vaporRate = snap.vaporVelocity;
    const comps = snap.ports;
    if (comps.length === 0) return;

    // Spawn rising vapor bubbles
    const spawnPerSec = 10 + vaporRate * 42 + snap.floodLevel * 28;
    this.bubbleSpawnAcc += spawnPerSec * dt;
    while (this.bubbleSpawnAcc >= 1 && this.bubbles.length < 150) {
      this.bubbleSpawnAcc -= 1;
      const comp = comps[Math.floor(Math.random() * comps.length)];
      // Light components rise high, heavier components condense lower
      const targetHeight = Phaser.Math.Clamp(
        comp.drawHeightRatio + (Math.random() - 0.5) * 0.16 + (snap.isFlooding ? 0.25 : 0),
        0.08,
        1.02
      );
      this.bubbles.push({
        x: L.colX + (Math.random() - 0.5) * (L.colW - 22),
        y: L.colBottom - 10 - Math.random() * 14,
        vy: -(55 + vaporRate * 120 + Math.random() * 40),
        vx: (Math.random() - 0.5) * (snap.isFlooding ? 55 : 14),
        radius: 2.2 + Math.random() * 3.4,
        color: comp.colorInt,
        targetHeightRatio: targetHeight,
        alpha: 0.85,
        wobblePhase: Math.random() * Math.PI * 2,
      });

      if (vaporRate > 0.35 && this.bubbleSfxCooldown <= 0 && Math.random() < 0.18) {
        this.bubbleSfxCooldown = 0.45 + Math.random() * 0.45;
        this.onBubbleSfx?.();
      }
    }

    // Update bubbles
    const usableH = L.reboilerTop - (L.colTop + 18);
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.wobblePhase += dt * (snap.isFlooding ? 12 : 5);
      b.y += b.vy * dt;
      b.x += (b.vx + Math.sin(b.wobblePhase) * 14) * dt;
      // Keep inside column glass
      const halfW = L.colW * 0.5 - 9;
      b.x = Phaser.Math.Clamp(b.x, L.colX - halfW, L.colX + halfW);

      const currentRatio = 1 - (b.y - (L.colTop + 18)) / Math.max(1, usableH);
      if (currentRatio >= b.targetHeightRatio || b.y < L.colTop + 12) {
        b.alpha -= dt * 4.5;
        if (b.alpha <= 0) {
          this.bubbles.splice(i, 1);
        }
      }
    }

    // Spawn condensing liquid droplets flowing down
    const refluxRate = 4 + (snap.vaporVelocity > 0.1 ? 14 : 0) + snap.trays.length * 1.4;
    this.dropSpawnAcc += refluxRate * dt;
    while (this.dropSpawnAcc >= 1 && this.drops.length < 75) {
      this.dropSpawnAcc -= 1;
      const trayIdx = Math.floor(Math.random() * snap.trays.length);
      const tray = snap.trays[trayIdx];
      const frac = snap.trays.length > 1 ? trayIdx / (snap.trays.length - 1) : 0.5;
      const trayY = Phaser.Math.Linear(L.reboilerTop - 16, L.colTop + 26, frac);
      // Alternating downcomer side
      const side = trayIdx % 2 === 0 ? -1 : 1;
      this.drops.push({
        x: L.colX + side * (L.colW * 0.34) + (Math.random() - 0.5) * 8,
        y: trayY + 2,
        vy: 50 + Math.random() * 45 - snap.floodLevel * 40,
        color: tray ? tray.dominantColorInt : 0x38e8ff,
        radius: 2.2 + Math.random() * 1.5,
        alpha: 0.85,
      });
    }

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.y += d.vy * dt;
      d.alpha -= dt * 0.8;
      if (d.y > L.reboilerTop || d.alpha <= 0) {
        this.drops.splice(i, 1);
      }
    }

    // Animate feed & reflux pipe flow dots
    const feedSpeed = 0.22 + vaporRate * 0.45;
    for (const dot of this.feedDots) {
      dot.t = (dot.t + feedSpeed * dt) % 1;
      dot.color = comps[Math.floor(comps.length / 2)].colorInt;
    }
    const refluxSpeed = 0.18 + vaporRate * 0.55;
    for (const dot of this.refluxDots) {
      dot.t = (dot.t + refluxSpeed * dt) % 1;
      dot.color = comps[0].colorInt;
    }
  }

  private drawTower(snap: SimSnapshot): void {
    const g = this.towerGfx!;
    g.clear();
    for (const lbl of this.labelGroup) lbl.setVisible(false);
    let labelIdx = 0;

    const placeLabel = (
      x: number,
      y: number,
      text: string,
      color = '#e8f6ff',
      originX = 0.5,
      originY = 0.5,
      fontSize = '12px'
    ) => {
      if (labelIdx >= this.labelGroup.length) return;
      const lbl = this.labelGroup[labelIdx++];
      lbl.setText(text).setPosition(x, y).setOrigin(originX, originY).setColor(color).setFontSize(fontSize).setVisible(true);
    };

    const L = this.layout;
    const colLeft = L.colX - L.colW / 2;
    const colRight = L.colX + L.colW / 2;

    // 1. Feed pipe from feed tank into middle of column
    const feedY = L.colTop + L.colH * 0.52;
    const tankPipeX = L.feedTankX + 20 * L.feedTankScale;
    const tankPipeY = L.feedTankY - 82 * L.feedTankScale;
    g.lineStyle(8, 0x334e68, 1);
    g.beginPath();
    g.moveTo(tankPipeX, tankPipeY);
    g.lineTo(colLeft - 18, tankPipeY);
    g.lineTo(colLeft - 18, feedY);
    g.lineTo(colLeft, feedY);
    g.strokePath();
    g.lineStyle(3, 0x627d98, 0.9);
    g.strokePath();

    // Animated feed flow dots
    for (const dot of this.feedDots) {
      const p = this.samplePolyline(
        [
          { x: tankPipeX, y: tankPipeY },
          { x: colLeft - 18, y: tankPipeY },
          { x: colLeft - 18, y: feedY },
          { x: colLeft, y: feedY },
        ],
        dot.t
      );
      g.fillStyle(dot.color, 0.9);
      g.fillCircle(p.x, p.y, 3);
    }

    // 2. Column outer stainless steel shell & borosilicate glass interior
    // Drop shadow
    g.fillStyle(0x040b14, 0.5);
    g.fillRoundedRect(colLeft - 5, L.colTop - 4, L.colW + 14, L.colH + 12, 18);

    // Steel rim
    g.fillStyle(0x3a526a, 1);
    g.fillRoundedRect(colLeft - 6, L.colTop - 6, L.colW + 12, L.colH + 12, 16);

    // Interior glass cutaway dark backdrop
    g.fillStyle(0x0a1929, 0.94);
    g.fillRoundedRect(colLeft, L.colTop, L.colW, L.colH, 12);

    // Subtle vertical temperature gradient glow inside column
    const heatIntensity = Phaser.Math.Clamp((snap.reboilerTempC - 30) / 280, 0.08, 0.9);
    g.fillStyle(0xff6b2b, 0.14 + heatIntensity * 0.18);
    g.fillRect(colLeft + 2, L.reboilerTop - 20, L.colW - 4, L.reboilerH + 18);

    // Red flood warning tint inside column if flooding
    if (snap.floodLevel > 0.05) {
      const pulse = 0.16 + Math.sin(this.animTime * 9) * 0.08;
      g.fillStyle(0xef4444, snap.floodLevel * (0.28 + pulse));
      g.fillRoundedRect(colLeft + 2, L.colTop + 2, L.colW - 4, L.colH - 4, 10);
    }

    // 3. Bottom Reboiler Liquid Pool & Glowing Heating Coils
    const bottomComp = snap.ports[snap.ports.length - 1];
    g.fillStyle(bottomComp ? bottomComp.colorInt : 0x3b82f6, 0.55);
    g.fillRoundedRect(colLeft + 3, L.reboilerTop + 6, L.colW - 6, L.reboilerH - 9, {
      tl: 0,
      tr: 0,
      bl: 10,
      br: 10,
    });

    // Heating coil zig-zag
    const coilGlow = Phaser.Math.Clamp(snap.vaporVelocity * 0.85, 0.08, 1);
    const coilColor = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(0x52606d),
      Phaser.Display.Color.ValueToColor(0xff5722),
      100,
      Math.round(coilGlow * 100)
    );
    const coilHex = Phaser.Display.Color.GetColor(coilColor.r, coilColor.g, coilColor.b);
    if (coilGlow > 0.25) {
      g.lineStyle(9, 0xff7b29, coilGlow * 0.35);
      this.drawCoilPath(g, colLeft + 14, L.reboilerTop + L.reboilerH * 0.55, L.colW - 28, 14);
    }
    g.lineStyle(4, coilHex, 1);
    this.drawCoilPath(g, colLeft + 14, L.reboilerTop + L.reboilerH * 0.55, L.colW - 28, 14);

    // 4. Separation Trays (4 to 12)
    const trayCount = snap.trays.length;
    const trayAreaTop = L.colTop + 24;
    const trayAreaBottom = L.reboilerTop - 16;
    for (let i = 0; i < trayCount; i++) {
      const tray = snap.trays[i];
      const frac = trayCount > 1 ? i / (trayCount - 1) : 0.5;
      const y = Phaser.Math.Linear(trayAreaBottom, trayAreaTop, frac);
      const downcomerLeft = i % 2 === 0;
      const plateStart = downcomerLeft ? colLeft + 18 : colLeft + 4;
      const plateEnd = downcomerLeft ? colRight - 4 : colRight - 18;
      const plateW = plateEnd - plateStart;

      // Liquid layer sitting on tray (thickens & foams when flooding!)
      const liqH = Phaser.Math.Clamp(3 + tray.liquidLevel * 7, 3, 18);
      g.fillStyle(tray.dominantColorInt, 0.45 + Math.min(0.4, snap.floodLevel * 0.4));
      g.fillRect(plateStart, y - liqH, plateW, liqH);

      // Agitated foam bubbles on top of tray liquid during flood
      if (snap.floodLevel > 0.12) {
        g.fillStyle(0xfef3c7, snap.floodLevel * 0.72);
        const foamStep = 10;
        for (let fx = plateStart + 4; fx < plateEnd - 4; fx += foamStep) {
          const jitter = Math.sin(this.animTime * 12 + fx + i) * 2.5;
          g.fillCircle(fx, y - liqH + jitter, 2.5 + snap.floodLevel * 2);
        }
      }

      // Stainless steel sieve/bubble-cap plate
      g.fillStyle(0x9fb3c8, 0.95);
      g.fillRect(plateStart, y, plateW, 3);

      // Bubble caps along plate
      const capCount = Math.max(3, Math.floor(plateW / 20));
      g.fillStyle(0xd9e2ec, 0.9);
      for (let c = 0; c < capCount; c++) {
        const cx = plateStart + ((c + 0.5) / capCount) * plateW;
        g.fillRect(cx - 4, y - 3, 8, 3);
      }

      // Downcomer weir
      const weirX = downcomerLeft ? plateStart : plateEnd - 3;
      g.fillStyle(0x7b8794, 0.95);
      g.fillRect(weirX, y - 5, 3, 12);

      // Show temperature ticks on top, middle, bottom trays
      if (!L.compact && (i === 0 || i === trayCount - 1 || i === Math.floor(trayCount / 2))) {
        placeLabel(colLeft - 10, y, `${tray.tempC}°C`, '#9ec0d9', 1, 0.5, '11px');
      }
    }

    // 5. Top Condenser & Reflux Divider
    const topPipeY = L.colTop - 16;
    const condX = L.condenserX;
    const condY = L.colTop + 14;
    const topColor = snap.ports[0]?.colorInt ?? 0x38e8ff;

    // Overhead vapor pipe from column top to condenser
    g.lineStyle(7, 0x3a526a, 1);
    g.beginPath();
    g.moveTo(L.colX, L.colTop);
    g.lineTo(L.colX, topPipeY);
    g.lineTo(condX, topPipeY);
    g.lineTo(condX, condY);
    g.strokePath();

    // Condenser cooling coil housing
    g.fillStyle(0x1b344d, 0.95);
    g.lineStyle(2, 0x38e8ff, 0.85);
    g.fillRoundedRect(condX - 20, condY, 40, 34, 8);
    g.strokeRoundedRect(condX - 20, condY, 40, 34, 8);
    // Blue cooling coil inside
    g.lineStyle(2.5, 0x7dd3fc, 0.95);
    this.drawCoilPath(g, condX - 13, condY + 17, 26, 12);

    // Reflux return line back into top tray (thickness scales with reflux!)
    const refluxY = condY + 46;
    g.lineStyle(6, 0x334e68, 1);
    g.beginPath();
    g.moveTo(condX, condY + 34);
    g.lineTo(condX, refluxY);
    g.lineTo(colRight, refluxY);
    g.strokePath();

    // Animated reflux return dots
    for (const dot of this.refluxDots) {
      const p = this.samplePolyline(
        [
          { x: condX, y: condY + 34 },
          { x: condX, y: refluxY },
          { x: colRight, y: refluxY },
        ],
        dot.t
      );
      g.fillStyle(topColor, 0.95);
      g.fillCircle(p.x, p.y, 2.8);
    }

    if (!L.compact) {
      placeLabel(condX, topPipeY - 12, 'CONDENSER', '#7dd3fc', 0.5, 0.5, '11px');
      placeLabel(L.colX, L.colBottom + 16, `REBOILER ${snap.reboilerTempC}°C`, '#fbbf24', 0.5, 0.5, '12px');
    }

    // 6. Side-Draw Ports & Glass Collection Flasks (Right Side)
    const ports = snap.ports;
    const flaskW = L.compact ? 30 : 38;
    const flaskH = L.compact ? 42 : 52;
    const flaskX = L.flaskBaseX;

    for (let i = 0; i < ports.length; i++) {
      const port = ports[i];
      const portY =
        port.drawHeightRatio >= 0.95
          ? refluxY
          : port.drawHeightRatio <= 0.05
            ? L.reboilerTop + L.reboilerH * 0.5
            : Phaser.Math.Linear(trayAreaBottom, trayAreaTop, port.drawHeightRatio);

      // Evenly space flasks vertically alongside the right of the tower
      const flaskSlotY =
        ports.length === 1
          ? L.colTop + L.colH * 0.5
          : Phaser.Math.Linear(L.colTop + 56, L.colBottom - 26, i / (ports.length - 1));

      // Draw pipe from port to flask
      const startX = port.drawHeightRatio >= 0.95 ? condX : colRight;
      const midX = (startX + flaskX) * 0.5;
      g.lineStyle(5, 0x3a526a, 1);
      g.beginPath();
      g.moveTo(startX, portY);
      g.lineTo(midX, portY);
      g.lineTo(midX, flaskSlotY - flaskH * 0.45);
      g.lineTo(flaskX, flaskSlotY - flaskH * 0.45);
      g.strokePath();

      // Active flowing stream color inside pipe
      if (port.flowRateLps > 0.01) {
        g.lineStyle(2, port.colorInt, 0.85);
        g.strokePath();
      }

      // Glass collection flask body
      const fx = flaskX - flaskW / 2;
      const fy = flaskSlotY - flaskH / 2;
      g.fillStyle(0x0b1d30, 0.86);
      g.fillRoundedRect(fx, fy, flaskW, flaskH, 7);

      // Liquid fill level inside flask
      const fillRatio = Phaser.Math.Clamp(port.collectedLiters / port.targetVolumeL, 0, 1);
      if (fillRatio > 0.01) {
        const liqH = (flaskH - 6) * fillRatio;
        g.fillStyle(port.colorInt, 0.82);
        g.fillRoundedRect(fx + 3, fy + flaskH - 3 - liqH, flaskW - 6, liqH, {
          tl: 2,
          tr: 2,
          bl: 5,
          br: 5,
        });
      }

      // Flask glass outline + specular highlight
      const borderColor = port.targetMet ? 0x4ade80 : 0x7dd3fc;
      g.lineStyle(2, borderColor, 0.9);
      g.strokeRoundedRect(fx, fy, flaskW, flaskH, 7);
      g.lineStyle(1.5, 0xffffff, 0.35);
      g.lineBetween(fx + 5, fy + 6, fx + 5, fy + flaskH - 8);

      // Purity badge over flask
      const purityStr = `${Math.round(port.avgPurity)}%`;
      const purityColor = port.avgPurity >= port.targetPurity ? '#4ade80' : '#fbbf24';
      placeLabel(flaskX, fy - 10, purityStr, purityColor, 0.5, 0.5, '12px');
      if (!L.compact) {
        placeLabel(flaskX, fy + flaskH + 10, port.shortName, '#d6ecff', 0.5, 0.5, '11px');
      }
    }

    // 7. Glass specular highlight on front of distillation column
    g.lineStyle(3, 0xffffff, 0.14);
    g.lineBetween(colLeft + 9, L.colTop + 14, colLeft + 9, L.colBottom - 14);
    g.lineStyle(1.5, 0x38e8ff, 0.45);
    g.strokeRoundedRect(colLeft, L.colTop, L.colW, L.colH, 12);
  }

  private drawParticles(_snap: SimSnapshot): void {
    const g = this.particleGfx!;
    g.clear();

    // Rising vapor bubbles
    for (const b of this.bubbles) {
      g.fillStyle(b.color, b.alpha * 0.45);
      g.fillCircle(b.x, b.y, b.radius + 1.2);
      g.fillStyle(0xffffff, b.alpha * 0.85);
      g.fillCircle(b.x - b.radius * 0.25, b.y - b.radius * 0.25, b.radius * 0.55);
    }

    // Falling liquid drips
    for (const d of this.drops) {
      g.fillStyle(d.color, d.alpha);
      g.fillCircle(d.x, d.y, d.radius);
    }
  }

  private drawCoilPath(
    g: Phaser.GameObjects.Graphics,
    startX: number,
    centerY: number,
    width: number,
    amp: number
  ): void {
    const segs = 6;
    g.beginPath();
    g.moveTo(startX, centerY);
    for (let i = 1; i <= segs; i++) {
      const x = startX + (width * i) / segs;
      const y = i === segs ? centerY : centerY + (i % 2 === 1 ? -amp : amp);
      g.lineTo(x, y);
    }
    g.strokePath();
  }

  private samplePolyline(pts: Array<{ x: number; y: number }>, t: number): { x: number; y: number } {
    let total = 0;
    const segLens: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      segLens.push(len);
      total += len;
    }
    let dist = t * total;
    for (let i = 0; i < segLens.length; i++) {
      if (dist <= segLens[i] || i === segLens.length - 1) {
        const localT = segLens[i] > 0 ? dist / segLens[i] : 0;
        return {
          x: Phaser.Math.Linear(pts[i].x, pts[i + 1].x, localT),
          y: Phaser.Math.Linear(pts[i].y, pts[i + 1].y, localT),
        };
      }
      dist -= segLens[i];
    }
    return pts[0];
  }
}
