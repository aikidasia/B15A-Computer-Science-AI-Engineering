import Phaser from 'phaser';
import { LAYERS } from '../data';
import { ThermalSim } from '../simulation';

interface ParticleDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

interface MeteorStreak {
  x: number;
  y: number;
  tx: number;
  ty: number;
  progress: number;
  blocked: boolean;
}

export class OrbitScene extends Phaser.Scene {
  private sim!: ThermalSim;
  private onReady?: () => void;

  private bg!: Phaser.GameObjects.Image;
  private eclipseOverlay!: Phaser.GameObjects.Rectangle;
  private suitSprite!: Phaser.GameObjects.Image;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private rayGraphics!: Phaser.GameObjects.Graphics;
  private shieldGraphics!: Phaser.GameObjects.Graphics;

  private suitCenterX = 640;
  private suitCenterY = 360;
  private suitScale = 0.72;
  private dragHoverActive = false;
  private timeAccum = 0;
  private hitFlashTimer = 0;
  private hitFlashColor = 0xff5b6e;

  private particles: ParticleDot[] = [];
  private meteors: MeteorStreak[] = [];
  private stars: Array<{ nx: number; ny: number; r: number; phase: number }> = [];

  constructor() {
    super({ key: 'OrbitScene' });
  }

  configure(sim: ThermalSim, onReady?: () => void): void {
    this.sim = sim;
    this.onReady = onReady;
  }

  preload(): void {
    this.load.image('orbit_backdrop', 'assets/backgrounds/orbit_backdrop.png');
    this.load.image('eva_suit_cutaway', 'assets/sprites/eva_suit_cutaway.png');
  }

  create(): void {
    this.particles = [];
    this.meteors = [];
    this.timeAccum = 0;
    this.hitFlashTimer = 0;

    if (this.stars.length === 0) {
      for (let i = 0; i < 42; i++) {
        this.stars.push({
          nx: (i * 0.6180339) % 1,
          ny: ((i * 0.381966 + 0.13) % 0.72),
          r: 1 + (i % 3) * 0.6,
          phase: i * 1.3,
        });
      }
    }

    this.bg = this.add.image(0, 0, 'orbit_backdrop').setOrigin(0.5, 0.5).setDepth(0);
    this.eclipseOverlay = this.add
      .rectangle(0, 0, 1280, 720, 0x050819, 0)
      .setOrigin(0, 0)
      .setDepth(2);

    this.rayGraphics = this.add.graphics().setDepth(4);
    this.suitSprite = this.add.image(0, 0, 'eva_suit_cutaway').setOrigin(0.5, 0.5).setDepth(6);
    this.shieldGraphics = this.add.graphics().setDepth(8);
    this.fxGraphics = this.add.graphics().setDepth(10);

    this.layout(this.scale.width, this.scale.height);

    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
    });

    this.onReady?.();
  }

  private layout(w: number, h: number): void {
    if (!this.bg || !this.suitSprite) return;

    // Cover viewport with orbital backdrop
    const bgScale = Math.max(w / this.bg.width, h / this.bg.height) * 1.04;
    this.bg.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    this.eclipseOverlay.setPosition(0, 0).setSize(w, h);

    const isPortrait = h > w;
    const isShortLandscape = h < 460 && w > h;

    // Position the EVA suit cleanly in the open visual center, clear of HUD panels
    if (isPortrait) {
      this.suitCenterX = w * 0.5;
      this.suitCenterY = h * 0.45;
      this.suitScale = Math.min(w * 0.62, h * 0.34) / 512;
    } else if (isShortLandscape) {
      this.suitCenterX = w * 0.41;
      this.suitCenterY = h * 0.54;
      this.suitScale = Math.min(w * 0.36, h * 0.56) / 512;
    } else {
      this.suitCenterX = w > 900 ? w * 0.42 : w * 0.38;
      this.suitCenterY = h * 0.51;
      this.suitScale = Math.min(w * 0.38, h * 0.58) / 512;
    }

    this.suitSprite.setScale(this.suitScale);
    this.suitSprite.setPosition(this.suitCenterX, this.suitCenterY);
  }

  setDragHover(active: boolean): void {
    this.dragHoverActive = active;
  }

  getSuitDropZone(): { cx: number; cy: number; radius: number } {
    return {
      cx: this.suitCenterX,
      cy: this.suitCenterY,
      radius: Math.max(125, 250 * this.suitScale),
    };
  }

  triggerImpactEffect(blocked: boolean): void {
    const w = this.scale.width;
    this.meteors.push({
      x: w + 40,
      y: this.suitCenterY - 120 + (Math.random() - 0.5) * 90,
      tx: this.suitCenterX + 40 * this.suitScale,
      ty: this.suitCenterY - 15 * this.suitScale,
      progress: 0,
      blocked,
    });
    this.hitFlashColor = blocked ? 0x5ce1ff : 0xff5b6e;
    this.hitFlashTimer = 0.28;

    const burstColor = blocked ? 0xf0c45c : 0xff5b6e;
    for (let i = 0; i < 16; i++) {
      const ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.3;
      const spd = 70 + Math.random() * 140;
      this.particles.push({
        x: this.suitCenterX + 35 * this.suitScale,
        y: this.suitCenterY - 10 * this.suitScale,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
        size: 2.5 + Math.random() * 2.5,
        color: burstColor,
      });
    }
  }

  triggerLayerPulse(colorNum: number): void {
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12;
      const r = 95 * this.suitScale;
      this.particles.push({
        x: this.suitCenterX + Math.cos(ang) * r,
        y: this.suitCenterY + Math.sin(ang) * r,
        vx: Math.cos(ang) * 45,
        vy: Math.sin(ang) * 45,
        life: 0,
        maxLife: 0.42,
        size: 3,
        color: colorNum,
      });
    }
  }

  update(_time: number, delta: number): void {
    if (!this.sim) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.timeAccum += dt;

    // Step simulation when actively playing
    this.sim.step(dt);

    const s = this.sim.state;
    const w = this.scale.width;
    const h = this.scale.height;

    // Gentle zero-G floating motion for the EVA suit (centered on title screen)
    const targetSuitX = s.screen === 'title' ? w * 0.5 : this.suitCenterX;
    const bobY = Math.sin(this.timeAccum * 1.4) * 8;
    const bobRot = Math.sin(this.timeAccum * 0.85) * 0.025;
    this.suitSprite.setPosition(targetSuitX, this.suitCenterY + bobY);
    this.suitSprite.setRotation(bobRot);

    // Subtle backdrop breathing drift
    this.bg.setPosition(
      w * 0.5 + Math.sin(this.timeAccum * 0.12) * 10,
      h * 0.5 + Math.cos(this.timeAccum * 0.1) * 5
    );

    // Hit flash tint (Phaser 4 safe TintModes)
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      this.suitSprite.setTint(this.hitFlashColor).setTintMode(Phaser.TintModes.MULTIPLY);
    } else if (s.internalTempC > 30) {
      this.suitSprite.setTint(0xffc8b0).setTintMode(Phaser.TintModes.MULTIPLY);
    } else if (s.internalTempC < 12) {
      this.suitSprite.setTint(0xbce8ff).setTintMode(Phaser.TintModes.MULTIPLY);
    } else {
      this.suitSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    }

    // Dynamic Eclipse shadow overlay
    const eclipseAlpha = Phaser.Math.Clamp((1 - s.sunIntensity) * 0.56, 0, 0.58);
    this.eclipseOverlay.setFillStyle(0x040718, eclipseAlpha);

    // Draw stars + solar rays
    this.rayGraphics.clear();
    if (eclipseAlpha > 0.15) {
      for (const st of this.stars) {
        const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(this.timeAccum * 1.8 + st.phase));
        this.rayGraphics.fillStyle(0xe8f0ff, eclipseAlpha * twinkle);
        this.rayGraphics.fillCircle(st.nx * w, st.ny * h, st.r);
      }
    }

    const mylarCount = s.layers.filter((l) => l === 'mylar').length;
    if (s.sunIntensity > 0.08) {
      const rayColor = s.phaseKind === 'flare' ? 0xff9b54 : 0xf6cf6e;
      const rayAlpha = Math.min(0.32, s.sunIntensity * 0.22);
      const sunX = w * 0.96;
      const sunY = h * 0.06;

      // Soft solar corona glow
      this.rayGraphics.fillStyle(rayColor, rayAlpha * 0.65);
      this.rayGraphics.fillCircle(sunX, sunY, Math.min(w, h) * 0.22);
      this.rayGraphics.fillStyle(0xfff1c2, rayAlpha * 0.5);
      this.rayGraphics.fillCircle(sunX, sunY, Math.min(w, h) * 0.1);

      // Directional radiation shafts toward suit
      for (let i = 0; i < 4; i++) {
        const offset = (i - 1.5) * 42;
        const pulse = 0.65 + 0.35 * Math.sin(this.timeAccum * 3.2 + i);
        this.rayGraphics.lineStyle(2.5, rayColor, rayAlpha * pulse);
        const targetX = this.suitCenterX + 40 * this.suitScale + offset * 0.35;
        const targetY = this.suitCenterY + bobY + offset * 0.7;
        this.rayGraphics.lineBetween(sunX - i * 30, sunY + i * 16, targetX, targetY);

        // If Mylar is installed, draw gleaming reflected bounce rays!
        if (mylarCount > 0) {
          this.rayGraphics.lineStyle(2, 0xffe9a6, rayAlpha * 1.2 * pulse);
          this.rayGraphics.lineBetween(targetX, targetY, targetX + 95, targetY + 55 + i * 10);
        }
      }
    }

    // Draw Cutaway Shield Layers wrapping the EVA suit
    this.shieldGraphics.clear();
    const cx = this.suitCenterX;
    const cy = this.suitCenterY + bobY - 8 * this.suitScale;
    const baseR = 135 * this.suitScale;

    // Subtle aerospace cutaway technical reticle behind layers
    this.shieldGraphics.lineStyle(1, 0x8ea8e6, 0.28);
    this.shieldGraphics.strokeCircle(cx, cy, baseR + 12);

    if (this.dragHoverActive) {
      const pulseR = baseR + 22 + Math.sin(this.timeAccum * 8) * 6;
      this.shieldGraphics.lineStyle(3, 0xf0c45c, 0.85);
      this.shieldGraphics.strokeCircle(cx, cy, pulseR);
      this.shieldGraphics.fillStyle(0xf0c45c, 0.1);
      this.shieldGraphics.fillCircle(cx, cy, pulseR);
    }

    s.layers.forEach((layerId, idx) => {
      const spec = LAYERS[layerId];
      const r = baseR + 16 + idx * 14;
      const startDeg = -68 - idx * 4;
      const endDeg = 68 + idx * 4;
      const startRad = Phaser.Math.DegToRad(startDeg);
      const endRad = Phaser.Math.DegToRad(endDeg);

      // Right-side cutaway cross-section arc + subtle full containment ring
      this.shieldGraphics.lineStyle(2, spec.colorNum, 0.22);
      this.shieldGraphics.strokeCircle(cx, cy, r);

      this.shieldGraphics.lineStyle(6.5, spec.colorNum, 0.9);
      this.shieldGraphics.beginPath();
      this.shieldGraphics.arc(cx, cy, r, startRad, endRad, false);
      this.shieldGraphics.strokePath();

      // Animated coolant pulse dot on Water-Sublimator loops
      if (layerId === 'sublimator') {
        const flowAng = startRad + ((this.timeAccum * 1.6 + idx * 0.4) % 1) * (endRad - startRad);
        this.shieldGraphics.fillStyle(0xffffff, 0.95);
        this.shieldGraphics.fillCircle(cx + Math.cos(flowAng) * r, cy + Math.sin(flowAng) * r, 4);
      }
    });

    // Spawn ambient cooling vapor when sublimator active
    const subCount = s.layers.filter((l) => l === 'sublimator').length;
    if (subCount > 0 && Math.random() < dt * 8 * subCount) {
      this.particles.push({
        x: cx - 55 * this.suitScale,
        y: cy - 25 * this.suitScale + (Math.random() - 0.5) * 45,
        vx: -45 - Math.random() * 35,
        vy: -12 + (Math.random() - 0.5) * 24,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.35,
        size: 3 + Math.random() * 2.5,
        color: 0x8ef0ff,
      });
    }

    // Spawn thermal warning ambient particles
    if (s.internalTempC > 27 && Math.random() < dt * 7) {
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 110 * this.suitScale,
        y: cy + 50 * this.suitScale,
        vx: (Math.random() - 0.5) * 18,
        vy: -55 - Math.random() * 30,
        life: 0,
        maxLife: 0.7,
        size: 3,
        color: 0xff7b54,
      });
    } else if (s.internalTempC < 15 && Math.random() < dt * 7) {
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 130 * this.suitScale,
        y: cy - 70 * this.suitScale,
        vx: (Math.random() - 0.5) * 16,
        vy: 35 + Math.random() * 25,
        life: 0,
        maxLife: 0.85,
        size: 2.5,
        color: 0x9beeff,
      });
    }

    // Update & render particles + meteoroids
    this.fxGraphics.clear();
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const alpha = 1 - p.life / p.maxLife;
      this.fxGraphics.fillStyle(p.color, alpha * 0.85);
      this.fxGraphics.fillCircle(p.x, p.y, p.size * (0.5 + 0.5 * alpha));
    }

    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.progress += dt * 3.4;
      if (m.progress >= 1) {
        this.meteors.splice(i, 1);
        continue;
      }
      const curX = Phaser.Math.Linear(m.x, m.tx, m.progress);
      const curY = Phaser.Math.Linear(m.y, m.ty, m.progress);
      const tailX = Phaser.Math.Linear(m.x, m.tx, Math.max(0, m.progress - 0.25));
      const tailY = Phaser.Math.Linear(m.y, m.ty, Math.max(0, m.progress - 0.25));
      this.fxGraphics.lineStyle(3.5, m.blocked ? 0xffe08a : 0xff6678, 0.95);
      this.fxGraphics.lineBetween(tailX, tailY, curX, curY);
      this.fxGraphics.fillStyle(0xffffff, 1);
      this.fxGraphics.fillCircle(curX, curY, 3.5);
    }
  }
}
