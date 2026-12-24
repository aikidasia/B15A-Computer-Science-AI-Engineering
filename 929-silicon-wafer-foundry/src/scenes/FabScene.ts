import Phaser from 'phaser';
import { FabHud } from '../hud';
import { FabAudio } from '../sound';
import { WaferSimulation } from '../wafer';
import { ORDERS } from '../data';

interface SparkParticle {
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

export class FabScene extends Phaser.Scene {
  public sim!: WaferSimulation;
  public fabAudio!: FabAudio;
  public hud!: FabHud;

  private bgImage!: Phaser.GameObjects.Image;
  private chuckImage!: Phaser.GameObjects.Image;
  private waferGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;

  private waferCx = 640;
  private waferCy = 360;
  private waferRadius = 190;

  private draggingMask = false;
  private paintingIon = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private sparks: SparkParticle[] = [];
  private hepaSweepProgress = -1;

  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyW?: Phaser.Input.Keyboard.Key;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyS?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;

  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;
  private onKeyDownBound?: (ev: KeyboardEvent) => void;

  constructor() {
    super({ key: 'FabScene' });
  }

  public preload(): void {
    this.load.image('cleanroom_bench', 'assets/backgrounds/cleanroom_bench.png');
    this.load.image('wafer_chuck', 'assets/sprites/wafer_chuck.png');
  }

  public create(): void {
    this.sparks = [];
    this.hepaSweepProgress = -1;
    this.draggingMask = false;
    this.paintingIon = false;

    // Background optical bench
    this.bgImage = this.add.image(0, 0, 'cleanroom_bench').setOrigin(0.5, 0.5).setDepth(0);

    // Precision vacuum wafer chuck
    this.chuckImage = this.add.image(0, 0, 'wafer_chuck').setOrigin(0.5, 0.5).setDepth(2);

    // Dynamic iridescent silicon wafer & die grid
    this.waferGfx = this.add.graphics().setDepth(4);
    this.overlayGfx = this.add.graphics().setDepth(6);

    // Responsive layout
    this.layoutScene(this.scale.width, this.scale.height);
    this.onResizeBound = (size: Phaser.Structs.Size) => {
      this.layoutScene(size.width, size.height);
    };
    this.scale.on('resize', this.onResizeBound);

    // Direct pointer/touch interactions on the wafer
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.fabAudio.unlockAndStartBgm();
      if (this.sim.screen !== 'playing' || this.sim.isModalOpen()) return;

      const { nx, ny } = this.screenToNorm(pointer.x, pointer.y);

      // 1. Always allow tapping/clicking dust particles to zap them
      if (this.sim.tryZapDustAt(nx, ny)) {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(12);
        }
        return;
      }

      const insideWafer = Math.hypot(nx, ny) <= 1.1;
      if (!insideWafer) return;

      if (this.sim.stage === 'COAT') {
        this.sim.setSpinHolding(true);
        this.sim.tapSpinBoost();
      } else if (this.sim.stage === 'EUV' && !this.sim.euvFiring) {
        this.draggingMask = true;
        this.lastPointerX = pointer.x;
        this.lastPointerY = pointer.y;
      } else if (this.sim.stage === 'ETCH') {
        this.sim.toggleEtchOrNeutralize();
      } else if (this.sim.stage === 'DOPING') {
        this.paintingIon = true;
        this.sim.tryImplantAt(nx, ny);
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.sim.screen !== 'playing' || this.sim.isModalOpen()) return;

      if (this.draggingMask && pointer.isDown && this.sim.stage === 'EUV') {
        const dx = (pointer.x - this.lastPointerX) / this.waferRadius;
        const dy = (pointer.y - this.lastPointerY) / this.waferRadius;
        this.lastPointerX = pointer.x;
        this.lastPointerY = pointer.y;
        this.sim.nudgeMask(dx, dy);
      } else if (this.paintingIon && pointer.isDown && this.sim.stage === 'DOPING') {
        const { nx, ny } = this.screenToNorm(pointer.x, pointer.y);
        this.sim.tryImplantAt(nx, ny);
      }
    });

    this.input.on('pointerup', () => {
      this.draggingMask = false;
      this.paintingIon = false;
      this.sim.setSpinHolding(false);
    });

    // Keyboard controls
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    }

    this.onKeyDownBound = (ev: KeyboardEvent) => {
      this.fabAudio.unlockAndStartBgm();

      if (this.sim.screen === 'title' && (ev.code === 'Space' || ev.code === 'Enter')) {
        ev.preventDefault();
        this.sim.startNewSession(0);
        return;
      }

      if (this.sim.activeConcept && (ev.code === 'Space' || ev.code === 'Enter' || ev.code === 'Escape')) {
        ev.preventDefault();
        this.sim.dismissConcept();
        return;
      }

      if (this.sim.screen !== 'playing' || this.sim.isModalOpen()) return;

      if (ev.code === 'Space' || ev.code === 'Enter') {
        ev.preventDefault();
        if (this.sim.stage === 'COAT') this.sim.tapSpinBoost();
        else if (this.sim.stage === 'EUV') this.sim.fireEuvLaser();
        else if (this.sim.stage === 'ETCH') this.sim.toggleEtchOrNeutralize();
      } else if (ev.code === 'KeyH') {
        this.sim.activateHepa();
      } else if (ev.code === 'Digit1') {
        this.sim.selectIon('N');
      } else if (ev.code === 'Digit2') {
        this.sim.selectIon('P');
      }
    };
    window.addEventListener('keydown', this.onKeyDownBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) this.scale.off('resize', this.onResizeBound);
      if (this.onKeyDownBound) window.removeEventListener('keydown', this.onKeyDownBound);
    });

    // Notify HUD that Phaser scene is live and ready
    this.hud.setReady(this.sim.save, this.fabAudio.isMuted());
  }

  public spawnSparks(nx: number, ny: number, color: number): void {
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + Math.random() * 0.4;
      const spd = 0.25 + Math.random() * 0.45;
      this.sparks.push({
        nx,
        ny,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.2,
        color,
        size: 2.5 + Math.random() * 2.5,
      });
    }
  }

  public triggerHepaSweep(): void {
    this.hepaSweepProgress = 0;
  }

  private layoutScene(w: number, h: number): void {
    // Cover background proportionally
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);

    // Reserve cleanroom HUD safe zones top & bottom
    const isShortLandscape = h < 460;
    const topReserve = isShortLandscape ? 58 : w < 640 ? 112 : 108;
    const bottomReserve = isShortLandscape ? 72 : w < 640 ? 152 : 140;
    const availH = Math.max(150, h - topReserve - bottomReserve);
    const availW = Math.max(150, w - 32);

    this.waferCx = w / 2;
    this.waferCy = topReserve + availH / 2;

    const chuckDiameter = Math.min(availW, availH) * 0.96;
    const chuckScale = chuckDiameter / 512;
    this.chuckImage.setPosition(this.waferCx, this.waferCy).setScale(chuckScale);

    // Inner platter radius from asset metadata: 338/512 = 0.660 of chuck diameter
    this.waferRadius = (chuckDiameter * (338 / 512)) * 0.5 * 0.96;
  }

  private screenToNorm(x: number, y: number): { nx: number; ny: number } {
    return {
      nx: (x - this.waferCx) / this.waferRadius,
      ny: (y - this.waferCy) / this.waferRadius,
    };
  }

  private normToScreen(nx: number, ny: number): { x: number; y: number } {
    return {
      x: this.waferCx + nx * this.waferRadius,
      y: this.waferCy + ny * this.waferRadius,
    };
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);

    // Continuous keyboard & hardware gamepad mask alignment
    if (this.sim.screen === 'playing' && !this.sim.isModalOpen() && this.sim.stage === 'EUV' && !this.sim.euvFiring) {
      let mx = 0;
      let my = 0;
      if (this.cursors?.left.isDown || this.keyA?.isDown) mx -= 1;
      if (this.cursors?.right.isDown || this.keyD?.isDown) mx += 1;
      if (this.cursors?.up.isDown || this.keyW?.isDown) my -= 1;
      if (this.cursors?.down.isDown || this.keyS?.isDown) my += 1;

      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[0];
      if (pad) {
        if (Math.abs(pad.axes[0]) > 0.2) mx += pad.axes[0];
        if (Math.abs(pad.axes[1]) > 0.2) my += pad.axes[1];
        if (pad.buttons[0]?.pressed) this.sim.fireEuvLaser();
      }

      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my) || 1;
        this.sim.nudgeMask((mx / len) * dt * 0.42, (my / len) * dt * 0.42);
      }
    }

    this.sim.step(dt);

    // Update sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      s.nx += s.vx * dt;
      s.ny += s.vy * dt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
      }
    }

    // Update HEPA air curtain visual
    if (this.hepaSweepProgress >= 0) {
      this.hepaSweepProgress += dt * 2.1;
      if (this.hepaSweepProgress >= 1.2) {
        this.hepaSweepProgress = -1;
      }
    }

    this.renderWafer();
    this.hud.sync(this.sim.getSnapshot());
  }

  private renderWafer(): void {
    const g = this.waferGfx;
    const ov = this.overlayGfx;
    g.clear();
    ov.clear();

    const shakePx =
      this.sim.seismicShake > 0
        ? Math.sin(this.sim.elapsed * 48) * 3.5 * this.sim.seismicShake
        : 0;
    const cx = this.waferCx + shakePx;
    const cy = this.waferCy + shakePx * 0.5;
    const r = this.waferRadius;

    // 1. Base iridescent circular silicon wafer
    g.fillStyle(0x132238, 1);
    g.fillCircle(cx, cy, r);

    // Iridescent thin-film shimmer arcs (cyan / teal / violet sheen)
    const shimmerPhase = this.sim.elapsed * 0.9 + this.sim.waferSpinAngle * 0.3;
    const bandColors = [0x00f0ff, 0x38bdf8, 0xa855f7, 0x2dd4bf];
    for (let i = 0; i < bandColors.length; i++) {
      const a0 = shimmerPhase + i * 1.45;
      g.lineStyle(r * 0.14, bandColors[i], 0.11);
      g.beginPath();
      g.arc(cx, cy, r * (0.48 + i * 0.11), a0, a0 + 1.15);
      g.strokePath();
    }

    // Wafer chamfer rim & flat orientation notch at bottom
    g.lineStyle(2.5, 0x5eead4, 0.75);
    g.strokeCircle(cx, cy, r);
    g.fillStyle(0x0b111c, 1);
    g.fillTriangle(cx - 10, cy + r + 2, cx + 10, cy + r + 2, cx, cy + r - 9);

    // 2. Photoresist spin-coat radial glow during COAT
    if (this.sim.stage === 'COAT' && this.sim.coatProgress > 0) {
      const cr = r * Math.min(1, this.sim.coatProgress * 1.05);
      g.fillStyle(0xffb000, 0.24);
      g.fillCircle(cx, cy, cr);
      g.lineStyle(2, 0xffd166, 0.75);
      g.beginPath();
      g.arc(cx, cy, cr * 0.7, this.sim.waferSpinAngle, this.sim.waferSpinAngle + 2.4);
      g.strokePath();
    }

    // 3. Individual Square Die Cells
    const cellPx = this.sim.cellSizeNorm * r;
    const halfCell = cellPx * 0.5;

    for (const die of this.sim.dies) {
      const dx = cx + die.nx * r;
      const dy = cy + die.ny * r;

      let fillCol = 0x1a2e4a;
      let fillAlpha = 0.88;
      let borderCol = 0x38bdf8;
      let borderAlpha = 0.45;

      if (die.defective) {
        fillCol = 0x3a141c;
        borderCol = 0xff4d4f;
        borderAlpha = 0.9;
      } else if (die.implantedIon === 'N') {
        fillCol = 0x0b4b66;
        borderCol = 0x00f0ff;
        borderAlpha = 0.95;
      } else if (die.implantedIon === 'P') {
        fillCol = 0x3b1b5e;
        borderCol = 0xc084fc;
        borderAlpha = 0.95;
      } else if (die.etched) {
        fillCol = 0x11424a;
        borderCol = 0x2dd4bf;
        borderAlpha = 0.85;
      } else if (die.exposed) {
        fillCol = 0x1e3a5f;
        borderCol = 0x00f0ff;
        borderAlpha = 0.8;
      } else if (die.coated > 0.15) {
        fillCol = 0x5c3c09;
        fillAlpha = 0.55 + die.coated * 0.35;
        borderCol = 0xffb000;
        borderAlpha = 0.75;
      } else if (die.layersCompleted > 0) {
        fillCol = 0x16384d;
        borderCol = 0x5eead4;
        borderAlpha = 0.7;
      }

      g.fillStyle(fillCol, fillAlpha);
      g.fillRoundedRect(dx - halfCell, dy - halfCell, cellPx, cellPx, 3);
      g.lineStyle(1.4, borderCol, borderAlpha);
      g.strokeRoundedRect(dx - halfCell, dy - halfCell, cellPx, cellPx, 3);

      // Nanoscale circuit micro-traces inside healthy processed dies
      if (!die.defective && (die.exposed || die.etched || die.layersCompleted > 0)) {
        const traceCol =
          die.implantedIon === 'N'
            ? 0x00f0ff
            : die.implantedIon === 'P'
            ? 0xc084fc
            : 0x38bdf8;
        g.lineStyle(1, traceCol, 0.55);
        g.beginPath();
        g.moveTo(dx - halfCell * 0.65, dy - halfCell * 0.25);
        g.lineTo(dx + halfCell * 0.2, dy - halfCell * 0.25);
        g.lineTo(dx + halfCell * 0.2, dy + halfCell * 0.35);
        g.moveTo(dx - halfCell * 0.3, dy + halfCell * 0.45);
        g.lineTo(dx + halfCell * 0.65, dy + halfCell * 0.45);
        g.strokePath();
      }

      // Defect crack X
      if (die.defective) {
        g.lineStyle(2, 0xff4d4f, 0.9);
        g.beginPath();
        g.moveTo(dx - halfCell * 0.45, dy - halfCell * 0.45);
        g.lineTo(dx + halfCell * 0.45, dy + halfCell * 0.45);
        g.moveTo(dx + halfCell * 0.45, dy - halfCell * 0.45);
        g.lineTo(dx - halfCell * 0.45, dy + halfCell * 0.45);
        g.strokePath();
      }

      // Doping stage glowing target outlines
      if (this.sim.stage === 'DOPING' && !die.defective && die.requiredIon && !die.implantedIon) {
        const pulse = 0.55 + Math.sin(this.sim.elapsed * 6 + die.id) * 0.35;
        const targetCol = die.requiredIon === 'N' ? 0x00f0ff : 0xc084fc;
        ov.lineStyle(2.4, targetCol, pulse);
        ov.strokeRoundedRect(dx - halfCell - 1.5, dy - halfCell - 1.5, cellPx + 3, cellPx + 3, 4);

        // Small center indicator dot
        ov.fillStyle(targetCol, pulse);
        ov.fillCircle(dx, dy, Math.max(3, cellPx * 0.14));
      }
    }

    // 4. Stage-specific overlays
    if (this.sim.stage === 'EUV') {
      // Stationary wafer fiducial target crosshair at center
      const tolPx = this.sim.currentOrder.euvTolerance * r;
      ov.lineStyle(1.8, 0xffb000, 0.75);
      ov.strokeCircle(cx, cy, tolPx);
      ov.beginPath();
      ov.moveTo(cx - 16, cy);
      ov.lineTo(cx + 16, cy);
      ov.moveTo(cx, cy - 16);
      ov.lineTo(cx, cy + 16);
      ov.strokePath();

      // Movable holographic photomask reticle
      const mx = cx + this.sim.maskOffsetX * r;
      const my = cy + this.sim.maskOffsetY * r;
      const maskCol = this.sim.maskAligned ? 0x34d399 : 0x00f0ff;

      ov.lineStyle(2.2, maskCol, 0.85);
      ov.strokeCircle(mx, my, r * 0.88);
      ov.lineStyle(1.2, maskCol, 0.32);
      // Holographic reticle stencil grid lines
      for (let i = -2; i <= 2; i++) {
        const off = i * r * 0.28;
        ov.beginPath();
        ov.moveTo(mx - r * 0.72, my + off);
        ov.lineTo(mx + r * 0.72, my + off);
        ov.moveTo(mx + off, my - r * 0.72);
        ov.lineTo(mx + off, my + r * 0.72);
        ov.strokePath();
      }
      // Reticle center crosshair
      ov.lineStyle(2.5, maskCol, 0.95);
      ov.beginPath();
      ov.moveTo(mx - 14, my - 14);
      ov.lineTo(mx + 14, my + 14);
      ov.moveTo(mx + 14, my - 14);
      ov.lineTo(mx - 14, my + 14);
      ov.strokePath();

      // Active EUV Laser sweep beam
      if (this.sim.euvFiring) {
        const sy = cy - r + this.sim.euvSweep * r * 2;
        ov.fillStyle(0x00f0ff, 0.22);
        ov.fillRect(cx - r, sy - 16, r * 2, 32);
        ov.lineStyle(3.5, 0xc084fc, 0.95);
        ov.beginPath();
        ov.moveTo(cx - r, sy);
        ov.lineTo(cx + r, sy);
        ov.strokePath();
      }
    } else if (this.sim.stage === 'ETCH' && this.sim.etchActive) {
      // Bubbling chemical etchant wash
      const danger = this.sim.etchDepth > 0.96;
      const bathCol = danger ? 0xff4d4f : 0x2dd4bf;
      ov.fillStyle(bathCol, 0.18 + Math.min(0.2, this.sim.etchDepth * 0.16));
      ov.fillCircle(cx, cy, r * 0.98);
      for (let i = 0; i < 14; i++) {
        const a = i * 1.7 + this.sim.elapsed * 1.3;
        const rad = ((i * 37 + this.sim.elapsed * 45) % 85) / 100 * r;
        const bx = cx + Math.cos(a) * rad;
        const by = cy + Math.sin(a) * rad;
        ov.lineStyle(1.4, bathCol, 0.65);
        ov.strokeCircle(bx, by, 3 + (i % 4));
      }
    } else if (this.sim.stage === 'INSPECT') {
      const sx = cx - r + this.sim.inspectProgress * r * 2;
      ov.fillStyle(0x34d399, 0.2);
      ov.fillRect(sx - 12, cy - r, 24, r * 2);
      ov.lineStyle(3, 0x34d399, 0.95);
      ov.beginPath();
      ov.moveTo(sx, cy - r);
      ov.lineTo(sx, cy + r);
      ov.strokePath();
    }

    // 5. Cleanroom Dust Motes (clickable/tappable!)
    for (const p of this.sim.dust) {
      const pos = this.normToScreen(p.nx, p.ny);
      const pr = Math.max(7, p.radius * r * 0.9);
      const pulse = 0.65 + Math.sin(this.sim.elapsed * 8 + p.id) * 0.3;
      ov.lineStyle(1.8, 0xff4d4f, pulse);
      ov.strokeCircle(pos.x, pos.y, pr + 4);
      ov.fillStyle(0xffb000, 0.92);
      ov.fillCircle(pos.x, pos.y, pr * 0.55);
      ov.fillStyle(0xffffff, 0.9);
      ov.fillCircle(pos.x - 1.5, pos.y - 1.5, pr * 0.22);
    }

    // 6. HEPA Air Shower Laminar Curtain Visual
    if (this.hepaSweepProgress >= 0) {
      const hx = cx - r * 1.2 + this.hepaSweepProgress * r * 2.4;
      ov.fillStyle(0x00f0ff, 0.16);
      ov.fillRect(hx - 24, cy - r * 1.15, 48, r * 2.3);
      ov.lineStyle(3, 0x00f0ff, 0.85);
      ov.beginPath();
      ov.moveTo(hx, cy - r * 1.15);
      ov.lineTo(hx, cy + r * 1.15);
      ov.strokePath();
    }

    // 7. Micro-laser / Ion Spark Particles
    for (const s of this.sparks) {
      const pos = this.normToScreen(s.nx, s.ny);
      const alpha = 1 - s.life / s.maxLife;
      ov.fillStyle(s.color, alpha);
      ov.fillCircle(pos.x, pos.y, s.size * alpha);
    }
  }

  public advanceOrderFromSummary(): void {
    const nextIdx = (this.sim.orderIndex + 1) % ORDERS.length;
    this.sim.startOrder(nextIdx);
  }
}
