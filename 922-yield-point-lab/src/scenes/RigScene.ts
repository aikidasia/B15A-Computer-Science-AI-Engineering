import Phaser from 'phaser';
import { MATERIALS, getEffectiveFractureStrain } from '../data/materials';
import type { TensileSim } from '../simulation/TensileSim';
import type { MaterialId } from '../types';

interface FractureParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  alpha: number;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
}

export class RigScene extends Phaser.Scene {
  private sim!: TensileSim;
  private backdrop!: Phaser.GameObjects.Image;
  private rigFrame!: Phaser.GameObjects.Image;
  private clampUpper!: Phaser.GameObjects.Image;
  private clampLower!: Phaser.GameObjects.Image;
  private pistonGfx!: Phaser.GameObjects.Graphics;
  private sampleGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private beaconGfx!: Phaser.GameObjects.Graphics;
  private readoutText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;

  private rigCenterX = 320;
  private rigCenterY = 360;
  private rigScale = 1;
  private upperClampRestY = 260;
  private lowerClampY = 440;
  private maxTravelPx = 110;
  private recoilOffset = 0;
  private animTime = 0;
  private particles: FractureParticle[] = [];

  private onSnapHandler?: (matId: MaterialId) => void;
  private onResizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'RigScene' });
  }

  public bindSim(sim: TensileSim): void {
    this.sim = sim;
  }

  public preload(): void {
    this.load.image('lab_backdrop', 'assets/backgrounds/lab_backdrop.png');
    this.load.image('rig_frame', 'assets/sprites/rig_frame.png');
    this.load.image('clamp_upper', 'assets/sprites/clamp_upper.png');
    this.load.image('clamp_lower', 'assets/sprites/clamp_lower.png');
  }

  public create(): void {
    this.particles = [];
    this.recoilOffset = 0;
    this.animTime = 0;

    // 1. Backdrop
    this.backdrop = this.add.image(0, 0, 'lab_backdrop').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Rig Frame
    this.rigFrame = this.add.image(0, 0, 'rig_frame').setOrigin(0.5, 0.5).setDepth(2);

    // 3. Hydraulic actuator piston & crosshead bar (behind clamps)
    this.pistonGfx = this.add.graphics().setDepth(3);

    // 4. Tensile Sample (between clamps, drawn before clamp jaws overlap grips)
    this.sampleGfx = this.add.graphics().setDepth(4);

    // 5. Upper & Lower Clamps
    this.clampUpper = this.add.image(0, 0, 'clamp_upper').setOrigin(0.5, 0.5).setDepth(5);
    this.clampLower = this.add.image(0, 0, 'clamp_lower').setOrigin(0.5, 0.5).setDepth(5);

    // 6. Status beacon & FX particles
    this.beaconGfx = this.add.graphics().setDepth(6);
    this.fxGfx = this.add.graphics().setDepth(8);

    // 7. Diegetic Rig Base LED Readouts
    this.readoutText = this.add
      .text(0, 0, '0.0 MPa  |  0.00%', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#38bdf8',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(7);

    this.statusText = this.add
      .text(0, 0, 'READY', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#94a3b8',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(7);

    // Layout for initial dimensions
    this.layout(this.scale.width, this.scale.height);

    // Subscribe to resize and sim snap events
    this.onResizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeHandler);

    this.onSnapHandler = (matId: MaterialId) => {
      this.spawnFractureBurst(matId);
      this.recoilOffset = 22 * this.rigScale;
      this.cameras.main.shake(220, matId === 'glass' ? 0.009 : 0.014);
    };
    if (this.sim) {
      this.sim.on('snap', this.onSnapHandler);
    }

    this.events.once('shutdown', () => {
      if (this.onResizeHandler) {
        this.scale.off('resize', this.onResizeHandler);
      }
      if (this.sim && this.onSnapHandler) {
        this.sim.off('snap', this.onSnapHandler);
      }
    });
  }

  private layout(w: number, h: number): void {
    if (!this.backdrop || !this.rigFrame) return;

    // Cover-scale backdrop to full viewport
    const bgScale = Math.max(w / this.backdrop.width, h / this.backdrop.height);
    this.backdrop.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    const isPortrait = h > w && w < 760;

    if (isPortrait) {
      // Top 42% dedicated to the tensile rig, bottom 58% to HTML console
      const topZoneH = h * 0.42;
      const topOffset = 48; // clear top bar
      const availH = Math.max(180, topZoneH - topOffset);
      this.rigScale = Math.min((w * 0.65) / 512, (availH * 0.96) / 512);
      this.rigCenterX = w * 0.5;
      this.rigCenterY = topOffset + availH * 0.52;
    } else {
      // Landscape / Desktop / Editor pane: Left 45% for rig, Right 55% for console
      const leftZoneW = w * 0.45;
      const topMargin = 54;
      const availH = Math.max(240, h - topMargin - 16);
      this.rigScale = Math.min((leftZoneW * 0.92) / 512, (availH * 0.92) / 512);
      this.rigCenterX = leftZoneW * 0.51;
      this.rigCenterY = topMargin + availH * 0.51;
    }

    this.rigFrame.setPosition(this.rigCenterX, this.rigCenterY).setScale(this.rigScale);

    // Clamp sizing relative to rig frame (512x512 frame; clamps are 128x256)
    const clampScale = this.rigScale * 0.34;
    this.clampUpper.setScale(clampScale);
    this.clampLower.setScale(clampScale);

    // Bay interior coordinates in rigFrame space:
    // Give a generous open gauge length so the specimen is clearly visible at rest and stretches dramatically
    this.lowerClampY = this.rigCenterY + 102 * this.rigScale;
    this.upperClampRestY = this.rigCenterY - 50 * this.rigScale;
    this.maxTravelPx = 62 * this.rigScale;

    this.clampLower.setPosition(this.rigCenterX, this.lowerClampY);
    this.clampUpper.setPosition(this.rigCenterX, this.upperClampRestY);

    // Diegetic LED readout on rig base plinth
    const baseReadoutY = this.rigCenterY + 188 * this.rigScale;
    const fontSize = Math.max(10, Math.round(15 * this.rigScale));
    const subSize = Math.max(9, Math.round(10.5 * this.rigScale));
    this.readoutText.setPosition(this.rigCenterX, baseReadoutY - 7 * this.rigScale).setFontSize(fontSize);
    this.statusText.setPosition(this.rigCenterX, baseReadoutY + 11 * this.rigScale).setFontSize(subSize);
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.animTime += dt;

    if (!this.sim) return;

    const mat = MATERIALS[this.sim.materialId];
    const effFrac = getEffectiveFractureStrain(mat, this.sim.fatigueDamage);
    const strainNorm = Math.min(1, this.sim.strainPct / Math.max(0.01, effFrac));

    // Decay fracture recoil smoothly
    this.recoilOffset = Phaser.Math.Linear(this.recoilOffset, 0, Math.min(1, dt * 8));

    // Compute upper clamp Y position
    const travel = strainNorm * this.maxTravelPx * mat.visualMaxTravel;
    const jitterX =
      !this.sim.fractured && this.sim.dangerRatio > 0.25
        ? Math.sin(this.animTime * 68) * this.sim.dangerRatio * 2.2 * this.rigScale
        : 0;
    const upperY = this.upperClampRestY - travel - (this.sim.fractured ? this.recoilOffset : 0);

    this.clampUpper.setPosition(this.rigCenterX + jitterX * 0.4, upperY);
    this.clampLower.setPosition(this.rigCenterX, this.lowerClampY);

    // Draw hydraulic actuator shaft from top crosshead to upper clamp
    this.drawActuator(upperY);

    // Draw tensile dog-bone sample between the jaws
    const upperJawTipY = upperY + 30 * this.rigScale;
    const lowerJawTipY = this.lowerClampY - 30 * this.rigScale;
    this.drawSample(upperJawTipY, lowerJawTipY, jitterX);

    // Draw status beacon LEDs on crosshead
    this.drawBeacons();

    // Update diegetic base text
    const stressStr = `${this.sim.stressMPa.toFixed(0)} MPa`;
    const strainStr = `${this.sim.strainPct.toFixed(this.sim.strainPct < 10 ? 2 : 1)}%`;
    this.readoutText.setText(`${stressStr}  |  ${strainStr}`);

    const phaseColor =
      this.sim.phase === 'fractured'
        ? '#ef4444'
        : this.sim.phase === 'critical'
          ? '#fb7185'
          : this.sim.phase === 'necking' || this.sim.phase === 'yielding'
            ? '#f59e0b'
            : '#38bdf8';
    this.readoutText.setColor(phaseColor);

    const statusLabel =
      this.sim.activeHazard === 'overload'
        ? 'OVERLOAD SPIKE!'
        : this.sim.activeHazard === 'fatigue'
          ? `FATIGUE CYCLE ${this.sim.fatigueCycles}`
          : this.sim.phase === 'fractured'
            ? 'SAMPLE FRACTURED'
            : this.sim.phase === 'critical'
              ? 'CRITICAL LOAD!'
              : this.sim.phase === 'necking'
                ? 'NECKING / SOFTENING'
                : this.sim.phase === 'yielding'
                  ? 'PLASTIC YIELDING'
                  : this.sim.strainPct > 0.01
                    ? 'ELASTIC STRETCH'
                    : 'CLAMPED • READY';
    this.statusText.setText(statusLabel).setColor(phaseColor);

    // Update fracture particles
    this.updateParticles(dt);
  }

  private drawActuator(upperClampY: number): void {
    const g = this.pistonGfx;
    g.clear();
    const crossheadBottomY = this.rigCenterY - 156 * this.rigScale;
    const rodW = 18 * this.rigScale;
    const rodH = Math.max(8, upperClampY - crossheadBottomY);

    // Chrome piston shaft
    g.fillStyle(0x64748b, 1);
    g.fillRect(this.rigCenterX - rodW * 0.5, crossheadBottomY, rodW, rodH);
    g.fillStyle(0xcbd5e1, 0.7);
    g.fillRect(this.rigCenterX - rodW * 0.25, crossheadBottomY, rodW * 0.35, rodH);
    g.lineStyle(1.5, 0x1e293b, 0.9);
    g.strokeRect(this.rigCenterX - rodW * 0.5, crossheadBottomY, rodW, rodH);

    // Horizontal moving crosshead beam connecting to guide screws
    const beamY = upperClampY - 38 * this.rigScale;
    const beamW = 248 * this.rigScale;
    const beamH = 18 * this.rigScale;
    g.fillStyle(0x334155, 1);
    g.fillRoundedRect(this.rigCenterX - beamW * 0.5, beamY, beamW, beamH, 4 * this.rigScale);
    g.fillStyle(0x475569, 1);
    g.fillRect(this.rigCenterX - beamW * 0.48, beamY + 2 * this.rigScale, beamW * 0.96, 4 * this.rigScale);
    g.lineStyle(1.5, 0x0f172a, 0.9);
    g.strokeRoundedRect(this.rigCenterX - beamW * 0.5, beamY, beamW, beamH, 4 * this.rigScale);
  }

  private drawSample(topY: number, bottomY: number, jitterX: number): void {
    const g = this.sampleGfx;
    g.clear();

    const mat = MATERIALS[this.sim.materialId];
    const cx = this.rigCenterX + jitterX;
    const totalH = Math.max(24, bottomY - topY);
    const halfBaseW = 14 * this.rigScale;
    const gripW = 20 * this.rigScale;

    // Blend base color -> bright warning red as dangerRatio -> 1
    const danger = this.sim.dangerRatio;
    const fillColor = this.lerpColor(mat.baseColor, 0xff2438, Math.pow(danger, 1.35) * 0.88);
    const hiColor = this.lerpColor(mat.highlightColor, 0xff9aa4, Math.pow(danger, 1.35) * 0.78);
    const edgeColor = this.lerpColor(mat.edgeColor, 0x991122, danger * 0.8);

    // Danger red thermal/stress glow behind sample when near breaking point
    if (danger > 0.15 && !this.sim.fractured) {
      const glowPulse = 0.25 + 0.15 * Math.sin(this.animTime * 18);
      g.fillStyle(0xff2438, danger * glowPulse);
      g.fillEllipse(cx, (topY + bottomY) * 0.5, halfBaseW * 3.8, totalH * 0.85);
    }

    if (this.sim.fractured) {
      // Draw two snapped halves recoiling toward top & bottom clamps
      const gap = (18 + this.recoilOffset * 0.6) * this.rigScale;
      const midY = (topY + bottomY) * 0.5;
      this.drawSampleHalf(g, cx, topY, midY - gap * 0.5, halfBaseW, gripW, mat.maxNecking * this.sim.neckingRatio, fillColor, hiColor, edgeColor, true);
      this.drawSampleHalf(g, cx, midY + gap * 0.5, bottomY, halfBaseW, gripW, mat.maxNecking * this.sim.neckingRatio, fillColor, hiColor, edgeColor, false);
      return;
    }

    // Build smooth dog-bone polygon with necking waist & subtle warp near breaking
    const segs = 24;
    const leftPts: Phaser.Math.Vector2[] = [];
    const rightPts: Phaser.Math.Vector2[] = [];
    const neckStrength = mat.maxNecking * this.sim.neckingRatio;
    const warpAmp = danger > 0.35 ? (danger - 0.35) * 4.5 * this.rigScale : 0;

    for (let i = 0; i <= segs; i++) {
      const t = i / segs; // 0 = top, 1 = bottom
      const y = topY + t * totalH;

      // Wider shoulders inside top/bottom clamp jaws
      let w = halfBaseW;
      if (t < 0.14) {
        const k = 1 - t / 0.14;
        w = halfBaseW + (gripW - halfBaseW) * k * k;
      } else if (t > 0.86) {
        const k = (t - 0.86) / 0.14;
        w = halfBaseW + (gripW - halfBaseW) * k * k;
      } else {
        // Uniform elastic thinning (Poisson effect) + localized ductile necking in the middle
        const poissonThin = Math.min(0.18, (this.sim.strainPct / Math.max(1, mat.fractureStrainPct)) * 0.16);
        const distFromMid = Math.abs(t - 0.5) / 0.36;
        const neckBell = Math.max(0, Math.cos(Math.min(1, distFromMid) * Math.PI * 0.5));
        const localNeck = neckStrength * neckBell * neckBell;
        w = halfBaseW * Math.max(0.28, 1 - poissonThin - localNeck);
      }

      // Visible warp wave when approaching breaking point
      const warpX =
        warpAmp > 0
          ? Math.sin(t * Math.PI * 3 + this.animTime * 28) * warpAmp * Math.sin(t * Math.PI)
          : 0;

      leftPts.push(new Phaser.Math.Vector2(cx - w + warpX, y));
      rightPts.push(new Phaser.Math.Vector2(cx + w + warpX, y));
    }

    // Fill body
    const poly = [...leftPts, ...rightPts.reverse()];
    g.fillStyle(fillColor, mat.id === 'glass' ? 0.78 : 1);
    g.fillPoints(poly, true);

    // Specular metallic / glass highlight band
    const hiLeft: Phaser.Math.Vector2[] = [];
    const hiRight: Phaser.Math.Vector2[] = [];
    for (let i = 0; i <= segs; i++) {
      const lp = leftPts[i];
      const rp = rightPts[segs - i]; // reversed back
      const span = rp.x - lp.x;
      hiLeft.push(new Phaser.Math.Vector2(lp.x + span * 0.18, lp.y));
      hiRight.push(new Phaser.Math.Vector2(lp.x + span * 0.42, lp.y));
    }
    g.fillStyle(hiColor, mat.id === 'glass' ? 0.65 : 0.45);
    g.fillPoints([...hiLeft, ...hiRight.reverse()], true);

    // Crisp outline
    g.lineStyle(2, edgeColor, 0.95);
    g.strokePoints(poly, true);

    // Fatigue micro-fracture stress lines at waist
    if (this.sim.fatigueDamage > 0.08) {
      const cracks = Math.min(6, Math.ceil(this.sim.fatigueDamage * 7));
      const midY = (topY + bottomY) * 0.5;
      g.lineStyle(1.6, 0x0f172a, 0.85);
      for (let c = 0; c < cracks; c++) {
        const cy = midY + (c - cracks / 2) * 7 * this.rigScale;
        const dir = c % 2 === 0 ? -1 : 1;
        g.beginPath();
        g.moveTo(cx + dir * halfBaseW * 0.65, cy);
        g.lineTo(cx + dir * halfBaseW * 0.12, cy + 3 * this.rigScale);
        g.strokePath();
      }
    }
  }

  private drawSampleHalf(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    yStart: number,
    yEnd: number,
    halfBaseW: number,
    gripW: number,
    neckStrength: number,
    fillColor: number,
    hiColor: number,
    edgeColor: number,
    isTop: boolean
  ): void {
    const tipW = halfBaseW * Math.max(0.32, 1 - neckStrength);
    const pts: Phaser.Math.Vector2[] = [];
    if (isTop) {
      pts.push(new Phaser.Math.Vector2(cx - gripW, yStart));
      pts.push(new Phaser.Math.Vector2(cx + gripW, yStart));
      pts.push(new Phaser.Math.Vector2(cx + tipW, yEnd - 4 * this.rigScale));
      // Jagged snap edge
      pts.push(new Phaser.Math.Vector2(cx + tipW * 0.3, yEnd + 3 * this.rigScale));
      pts.push(new Phaser.Math.Vector2(cx - tipW * 0.25, yEnd - 3 * this.rigScale));
      pts.push(new Phaser.Math.Vector2(cx - tipW, yEnd + 2 * this.rigScale));
    } else {
      pts.push(new Phaser.Math.Vector2(cx - tipW, yStart + 2 * this.rigScale));
      pts.push(new Phaser.Math.Vector2(cx - tipW * 0.25, yStart - 3 * this.rigScale));
      pts.push(new Phaser.Math.Vector2(cx + tipW * 0.3, yStart + 3 * this.rigScale));
      pts.push(new Phaser.Math.Vector2(cx + tipW, yStart - 2 * this.rigScale));
      pts.push(new Phaser.Math.Vector2(cx + gripW, yEnd));
      pts.push(new Phaser.Math.Vector2(cx - gripW, yEnd));
    }

    g.fillStyle(fillColor, 0.95);
    g.fillPoints(pts, true);
    g.lineStyle(2, edgeColor, 1);
    g.strokePoints(pts, true);

    // Inner bright snapped-edge highlight
    g.fillStyle(hiColor, 0.4);
    g.fillRect(cx - tipW * 0.35, yStart + 4, tipW * 0.45, Math.max(4, yEnd - yStart - 8));
  }

  private drawBeacons(): void {
    const g = this.beaconGfx;
    g.clear();
    const color =
      this.sim.phase === 'fractured' || this.sim.phase === 'critical'
        ? 0xef4444
        : this.sim.phase === 'yielding' || this.sim.phase === 'necking'
          ? 0xf59e0b
          : 0x38bdf8;
    const pulse = 0.55 + 0.45 * Math.sin(this.animTime * (this.sim.dangerRatio > 0.4 ? 14 : 4));
    const ledY = this.rigCenterY - 220 * this.rigScale;
    g.fillStyle(color, pulse);
    g.fillRoundedRect(this.rigCenterX - 42 * this.rigScale, ledY, 84 * this.rigScale, 6 * this.rigScale, 3);
  }

  private spawnFractureBurst(matId: MaterialId): void {
    const mat = MATERIALS[matId];
    const midY = (this.clampUpper.y + this.clampLower.y) * 0.5;
    const count = matId === 'glass' ? 36 : 24;
    for (let i = 0; i < count; i++) {
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed = Phaser.Math.FloatBetween(90, matId === 'glass' ? 380 : 280) * this.rigScale;
      const color =
        matId === 'glass'
          ? i % 2 === 0
            ? 0xa5f3fc
            : 0xffffff
          : matId === 'rubber'
            ? 0x475569
            : i % 3 === 0
              ? 0xfef08a
              : i % 2 === 0
                ? 0xf97316
                : mat.highlightColor;
      this.particles.push({
        x: this.rigCenterX + Phaser.Math.FloatBetween(-10, 10) * this.rigScale,
        y: midY + Phaser.Math.FloatBetween(-12, 12) * this.rigScale,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40 * this.rigScale,
        size: Phaser.Math.FloatBetween(2.5, matId === 'glass' ? 6.5 : 5) * this.rigScale,
        color,
        alpha: 1,
        life: 0,
        maxLife: Phaser.Math.FloatBetween(0.4, 0.85),
        rot: Phaser.Math.FloatBetween(0, Math.PI * 2),
        vrot: Phaser.Math.FloatBetween(-8, 8),
      });
    }
  }

  private updateParticles(dt: number): void {
    const g = this.fxGfx;
    g.clear();
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 420 * this.rigScale * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      const alpha = 1 - p.life / p.maxLife;
      g.fillStyle(p.color, alpha);
      g.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size * 0.7);
    }
  }

  private lerpColor(c1: number, c2: number, t: number): number {
    const k = Math.max(0, Math.min(1, t));
    const r1 = (c1 >> 16) & 0xff;
    const g1 = (c1 >> 8) & 0xff;
    const b1 = c1 & 0xff;
    const r2 = (c2 >> 16) & 0xff;
    const g2 = (c2 >> 8) & 0xff;
    const b2 = c2 & 0xff;
    const r = Math.round(r1 + (r2 - r1) * k);
    const g = Math.round(g1 + (g2 - g1) * k);
    const b = Math.round(b1 + (b2 - b1) * k);
    return (r << 16) | (g << 8) | b;
  }
}
