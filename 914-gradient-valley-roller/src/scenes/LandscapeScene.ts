import Phaser from 'phaser';
import { getGlobalValley, renderTopographicCanvas } from '../landscape';
import { OptimizerSimulation } from '../simulation';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
}

export class LandscapeScene extends Phaser.Scene {
  private sim!: OptimizerSimulation;
  private topoCanvasTex?: Phaser.Textures.CanvasTexture;
  private topoImage?: Phaser.GameObjects.Image;
  private beaconSprite?: Phaser.GameObjects.Image;
  private orbSprite?: Phaser.GameObjects.Image;
  private trailGfx?: Phaser.GameObjects.Graphics;
  private overlayGfx?: Phaser.GameObjects.Graphics;
  private localLabels: Phaser.GameObjects.Text[] = [];
  private fogSprites: Phaser.GameObjects.Image[] = [];
  private sparks: Spark[] = [];

  private mapCenterX = 640;
  private mapCenterY = 360;
  private mapSize = 520;
  private landscapeDirty = true;
  private regRedrawTimer = 0;
  private pulseTime = 0;
  private orbBounceScale = 0;

  private boundResize?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'LandscapeScene' });
  }

  setSimulation(sim: OptimizerSimulation): void {
    this.sim = sim;
  }

  preload(): void {
    this.load.image('optimizer_orb', 'assets/sprites/optimizer_orb.png');
    this.load.image('global_beacon', 'assets/sprites/global_beacon.png');
    this.load.image('fog_wisp', 'assets/sprites/fog_wisp.png');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#070c18');

    // Create or reuse 512x512 topographic CanvasTexture
    const texKey = 'topo_map';
    if (this.textures.exists(texKey)) {
      this.topoCanvasTex = this.textures.get(texKey) as Phaser.Textures.CanvasTexture;
    } else {
      this.topoCanvasTex = this.textures.createCanvas(texKey, 512, 512) ?? undefined;
    }

    this.topoImage = this.add.image(this.mapCenterX, this.mapCenterY, texKey).setDepth(1);

    // Trail & vector overlay graphics
    this.trailGfx = this.add.graphics().setDepth(4);
    this.overlayGfx = this.add.graphics().setDepth(5);

    // Global Minimum Beacon sprite
    this.beaconSprite = this.add
      .image(this.mapCenterX, this.mapCenterY, 'global_beacon')
      .setDepth(3)
      .setOrigin(0.5);

    // Optimizer Orb sprite
    this.orbSprite = this.add
      .image(this.mapCenterX, this.mapCenterY, 'optimizer_orb')
      .setDepth(6)
      .setOrigin(0.5);

    // Overfitting fog cloud sprites positioned around the playfield perimeter
    this.fogSprites = [];
    const fogCount = 8;
    for (let i = 0; i < fogCount; i++) {
      const sp = this.add
        .image(this.mapCenterX, this.mapCenterY, 'fog_wisp')
        .setDepth(8)
        .setAlpha(0)
        .setBlendMode(Phaser.BlendModes.SCREEN);
      this.fogSprites.push(sp);
    }

    // Listen to simulation events
    if (this.sim) {
      this.sim.on('landscapeDirty', this.onLandscapeDirty, this);
      this.sim.on('bounce', this.onBounce, this);
    }

    this.boundResize = () => this.layoutScene();
    this.scale.on('resize', this.boundResize);

    this.events.once('shutdown', () => {
      if (this.boundResize) {
        this.scale.off('resize', this.boundResize);
      }
      if (this.sim) {
        this.sim.off('landscapeDirty', this.onLandscapeDirty, this);
        this.sim.off('bounce', this.onBounce, this);
      }
      this.clearLocalLabels();
    });

    this.layoutScene();
    this.rebuildTopographicTexture();
  }

  private onLandscapeDirty(): void {
    this.landscapeDirty = true;
    this.regRedrawTimer = 0;
  }

  private onBounce(nx: number, ny: number, intensity: number): void {
    const pt = this.normToScreen(nx, ny);
    const count = Math.min(18, 8 + Math.floor(intensity * 6));
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 180 * Math.min(1.5, intensity);
      this.sparks.push({
        x: pt.x,
        y: pt.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.55,
        color: i % 2 === 0 ? 0xf43f5e : 0x67e8f9,
      });
    }
    this.orbBounceScale = Math.min(0.45, 0.2 + intensity * 0.15);
    this.cameras.main.shake(110, Math.min(0.008, 0.002 + intensity * 0.003));
  }

  private layoutScene(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    const isPortrait = h > w && w <= 560;
    const isShortLandscape = h <= 460;

    if (isPortrait) {
      // Reserve bottom space for chart + sliders, top space for HUD bar
      const topPad = 76;
      const bottomPad = 325;
      const availH = Math.max(210, h - topPad - bottomPad);
      const availW = w - 24;
      this.mapSize = Math.min(availW, availH);
      this.mapCenterX = w / 2;
      this.mapCenterY = topPad + availH / 2;
    } else if (isShortLandscape) {
      // Mobile landscape: HUD panels on left/right bottom corners, keep map centered nicely
      const availH = Math.max(200, h - 66);
      const availW = Math.max(220, w - 450);
      this.mapSize = Math.min(availH, Math.max(availW, h * 0.72));
      this.mapCenterX = w / 2;
      this.mapCenterY = h / 2 + 12;
    } else {
      // Desktop / Editor pane: generous centered radar map
      const topPad = 78;
      const bottomPad = 24;
      const sidePad = w >= 1120 ? 310 : w >= 900 ? 255 : 210;
      const availH = Math.max(280, h - topPad - bottomPad);
      const availW = Math.max(280, w - sidePad * 1.45);
      this.mapSize = Math.min(availH, availW, 640);
      this.mapCenterX = w / 2;
      this.mapCenterY = topPad + (h - topPad - bottomPad) / 2;
    }

    if (this.topoImage) {
      this.topoImage.setPosition(this.mapCenterX, this.mapCenterY);
      this.topoImage.setDisplaySize(this.mapSize, this.mapSize);
    }

    this.rebuildLocalLabels();
  }

  private clearLocalLabels(): void {
    for (const lbl of this.localLabels) {
      lbl.destroy();
    }
    this.localLabels = [];
  }

  private rebuildLocalLabels(): void {
    this.clearLocalLabels();
    if (!this.sim) return;

    for (const v of this.sim.level.valleys) {
      const pt = this.normToScreen(v.x, v.y);
      const text = v.isGlobal ? 'GLOBAL MIN' : (v.label?.toUpperCase() ?? 'LOCAL MIN');
      const color = v.isGlobal ? '#34d399' : '#fbbf24';
      const lbl = this.add
        .text(pt.x, pt.y + (v.isGlobal ? 28 : 22), text, {
          fontFamily: '"Space Mono", monospace',
          fontSize: this.mapSize < 340 ? '10px' : '11px',
          fontStyle: 'bold',
          color,
          backgroundColor: 'rgba(7, 12, 24, 0.76)',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(5);
      this.localLabels.push(lbl);
    }
  }

  private rebuildTopographicTexture(): void {
    if (!this.topoCanvasTex || !this.sim) return;
    const canvas = this.topoCanvasTex.getCanvas();
    renderTopographicCanvas(canvas, this.sim.level, this.sim.params.regularization);
    this.topoCanvasTex.refresh();
    this.rebuildLocalLabels();
    this.landscapeDirty = false;
  }

  private normToScreen(nx: number, ny: number): { x: number; y: number } {
    const half = this.mapSize / 2;
    return {
      x: this.mapCenterX + nx * half,
      y: this.mapCenterY + ny * half,
    };
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.pulseTime += dt;

    if (!this.sim) return;
    this.sim.step(dt);

    // Debounced terrain re-bake when Regularization slider drags
    if (this.landscapeDirty) {
      this.regRedrawTimer -= dt;
      if (this.regRedrawTimer <= 0) {
        this.rebuildTopographicTexture();
        this.regRedrawTimer = 0.06;
      }
    }

    this.renderPlayfield(dt);
  }

  private renderPlayfield(dt: number): void {
    const trailGfx = this.trailGfx;
    const overlayGfx = this.overlayGfx;
    if (!trailGfx || !overlayGfx) return;

    trailGfx.clear();
    overlayGfx.clear();

    const scaleFactor = this.mapSize / 520;

    // 1. Global minimum beacon & local minimum trap rings
    const globalV = getGlobalValley(this.sim.level);
    const gPt = this.normToScreen(globalV.x, globalV.y);
    if (this.beaconSprite) {
      const pulse = 1 + Math.sin(this.pulseTime * 3.5) * 0.08;
      this.beaconSprite.setPosition(gPt.x, gPt.y);
      this.beaconSprite.setDisplaySize(44 * scaleFactor * pulse, 44 * scaleFactor * pulse);
      this.beaconSprite.setRotation(this.pulseTime * 0.55);
    }

    // Pulsing target rings for global & local minima
    for (const v of this.sim.level.valleys) {
      const pt = this.normToScreen(v.x, v.y);
      if (v.isGlobal) {
        const ringR = (24 + ((this.pulseTime * 22) % 28)) * scaleFactor;
        const alpha = Math.max(0, 0.55 - ((this.pulseTime * 22) % 28) / 50);
        overlayGfx.lineStyle(2, 0x34d399, alpha);
        overlayGfx.strokeCircle(pt.x, pt.y, ringR);
      } else {
        const pulse = 0.55 + 0.35 * Math.sin(this.pulseTime * 3.0);
        overlayGfx.lineStyle(2, 0xfbbf24, pulse);
        overlayGfx.strokeCircle(pt.x, pt.y, 16 * scaleFactor);
        overlayGfx.lineStyle(1, 0xfbbf24, pulse * 0.5);
        overlayGfx.strokeCircle(pt.x, pt.y, 24 * scaleFactor);
      }
    }

    // 2. Rolling neon optimization trail
    const trail = this.sim.trail;
    if (trail.length > 1) {
      for (let i = 1; i < trail.length; i++) {
        const p0 = this.normToScreen(trail[i - 1].x, trail[i - 1].y);
        const p1 = this.normToScreen(trail[i].x, trail[i].y);
        const frac = i / trail.length;
        const isHot = trail[i].speed > 1.15 || trail[i].bounced;
        const color = isHot ? 0xfb7185 : 0x38bdf8;
        // Outer glow
        trailGfx.lineStyle((5.5 * frac + 1.5) * scaleFactor, color, frac * 0.25);
        trailGfx.lineBetween(p0.x, p0.y, p1.x, p1.y);
        // Core neon ribbon
        trailGfx.lineStyle((2.4 * frac + 0.8) * scaleFactor, isHot ? 0xfda4af : 0x67e8f9, frac * 0.92);
        trailGfx.lineBetween(p0.x, p0.y, p1.x, p1.y);
      }
    }

    // 3. Downhill gradient direction arrow around the orb
    const orbPt = this.normToScreen(this.sim.x, this.sim.y);
    if (this.sim.screen === 'playing') {
      const gMag = Math.hypot(this.sim.gx, this.sim.gy);
      if (gMag > 0.03) {
        const dirX = -this.sim.gx / gMag;
        const dirY = -this.sim.gy / gMag;
        const arrowLen = Math.min(42, 16 + gMag * 28) * scaleFactor;
        const startX = orbPt.x + dirX * 18 * scaleFactor;
        const startY = orbPt.y + dirY * 18 * scaleFactor;
        const endX = orbPt.x + dirX * (18 * scaleFactor + arrowLen);
        const endY = orbPt.y + dirY * (18 * scaleFactor + arrowLen);

        overlayGfx.lineStyle(2.5, 0x34d399, 0.85);
        overlayGfx.lineBetween(startX, startY, endX, endY);

        // Arrowhead
        const headLen = 7 * scaleFactor;
        const ang = Math.atan2(dirY, dirX);
        overlayGfx.fillStyle(0x34d399, 0.9);
        overlayGfx.fillTriangle(
          endX,
          endY,
          endX - Math.cos(ang - 0.5) * headLen,
          endY - Math.sin(ang - 0.5) * headLen,
          endX - Math.cos(ang + 0.5) * headLen,
          endY - Math.sin(ang + 0.5) * headLen
        );
      }
    }

    // 4. Optimizer Orb sprite
    if (this.orbSprite) {
      this.orbBounceScale = Math.max(0, this.orbBounceScale - dt * 2.2);
      const baseOrb = 34 * scaleFactor * (1 + this.orbBounceScale);
      this.orbSprite.setPosition(orbPt.x, orbPt.y);
      this.orbSprite.setDisplaySize(baseOrb, baseOrb);
      const speed = Math.hypot(this.sim.vx, this.sim.vy);
      this.orbSprite.rotation += dt * (1.2 + speed * 4.5);

      // Subtle glow ring under orb
      const orbGlowColor = this.sim.checkpointAlert ? 0xf43f5e : 0x38bdf8;
      overlayGfx.lineStyle(2, orbGlowColor, 0.6);
      overlayGfx.strokeCircle(orbPt.x, orbPt.y, (19 + Math.sin(this.pulseTime * 6) * 2) * scaleFactor);
    }

    // 5. Bounce sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      const alpha = Math.max(0, s.life / s.maxLife);
      overlayGfx.fillStyle(s.color, alpha);
      overlayGfx.fillCircle(s.x, s.y, 3.2 * alpha * scaleFactor);
    }

    // 6. Overfitting Fog wisps rolling in across the map!
    const fogAmt = this.sim.overfitLevel;
    const half = this.mapSize / 2;
    for (let i = 0; i < this.fogSprites.length; i++) {
      const sp = this.fogSprites[i];
      if (fogAmt <= 0.02) {
        sp.setAlpha(0);
        continue;
      }
      const angle = (i / this.fogSprites.length) * Math.PI * 2 + this.pulseTime * (i % 2 === 0 ? 0.14 : -0.11);
      // Fog rolls inward from outer rim toward center as fogAmt increases
      const dist = half * (1.18 - fogAmt * 0.72);
      sp.setPosition(this.mapCenterX + Math.cos(angle) * dist, this.mapCenterY + Math.sin(angle) * dist);
      const size = this.mapSize * (0.62 + fogAmt * 0.38);
      sp.setDisplaySize(size, size);
      sp.setRotation(angle * 0.4);
      sp.setAlpha(Math.min(0.78, fogAmt * 0.82));
    }
  }
}
