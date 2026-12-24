import Phaser from 'phaser';
import { SITES } from '../config';
import type { SimState } from '../types';

interface StreamParticle {
  x: number;
  y: number;
  baseY: number;
  vx: number;
  vy: number;
  speedMult: number;
  swirlPhase: number;
  trail: Array<{ x: number; y: number }>;
}

export class WindScene extends Phaser.Scene {
  private bgImage?: Phaser.GameObjects.Image;
  private stormVeil?: Phaser.GameObjects.Rectangle;
  private flowGfx?: Phaser.GameObjects.Graphics;
  private turbineGfx?: Phaser.GameObjects.Graphics;
  private guideGfx?: Phaser.GameObjects.Graphics;
  private radiusLabel?: Phaser.GameObjects.Text;
  private guideLabel?: Phaser.GameObjects.Text;
  private flowStatusLabel?: Phaser.GameObjects.Text;

  private particles: StreamParticle[] = [];
  private activeSiteIndex = 0;
  private simState?: SimState;
  private onSceneReady?: () => void;

  // Computed responsive turbine anchor in screen pixels
  private hubX = 480;
  private hubY = 300;
  private baseY = 540;
  private rotorRadiusPx = 110;
  private pulseTime = 0;

  constructor() {
    super({ key: 'WindScene' });
  }

  setBindings(state: SimState, onReady: () => void): void {
    this.simState = state;
    this.onSceneReady = onReady;
  }

  preload(): void {
    for (const site of SITES) {
      if (!this.textures.exists(site.bgKey)) {
        this.load.image(site.bgKey, site.bgPath);
      }
    }
  }

  create(): void {
    this.activeSiteIndex = this.simState?.siteIndex ?? 0;
    const site = SITES[this.activeSiteIndex] ?? SITES[0];

    this.bgImage = this.add.image(0, 0, site.bgKey).setOrigin(0.5, 0.5).setDepth(0);
    this.stormVeil = this.add
      .rectangle(0, 0, 100, 100, 0x0b1f33, 0)
      .setOrigin(0, 0)
      .setDepth(1);

    this.flowGfx = this.add.graphics().setDepth(3);
    this.turbineGfx = this.add.graphics().setDepth(5);
    this.guideGfx = this.add.graphics().setDepth(7);

    this.radiusLabel = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '13px',
        color: '#e0f9ff',
        backgroundColor: 'rgba(10,26,44,0.72)',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(8);

    this.guideLabel = this.add
      .text(0, 0, '', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#34e89e',
        backgroundColor: 'rgba(8,24,40,0.82)',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(9);

    this.flowStatusLabel = this.add
      .text(0, 0, '', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: 'rgba(10,26,44,0.76)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(8);

    this.initParticles();
    this.layoutScene(this.scale.width, this.scale.height);

    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
    });

    this.onSceneReady?.();
  }

  private initParticles(): void {
    const w = Math.max(360, this.scale.width);
    const h = Math.max(360, this.scale.height);
    this.particles = [];
    const count = 48;
    for (let i = 0; i < count; i++) {
      const yBand = h * (0.14 + (i / count) * 0.62);
      const x = Math.random() * w;
      this.particles.push({
        x,
        y: yBand,
        baseY: yBand,
        vx: 140,
        vy: 0,
        speedMult: 0.85 + Math.random() * 0.35,
        swirlPhase: Math.random() * Math.PI * 2,
        trail: [],
      });
    }
  }

  private layoutScene(width: number, height: number): void {
    const w = Math.max(320, width);
    const h = Math.max(320, height);

    if (this.bgImage) {
      const texW = this.bgImage.width || 2048;
      const texH = this.bgImage.height || 1024;
      const scale = Math.max(w / texW, h / texH);
      this.bgImage.setPosition(w / 2, h / 2).setScale(scale);
    }

    if (this.stormVeil) {
      this.stormVeil.setPosition(0, 0).setSize(w, h);
    }

    const site = SITES[this.activeSiteIndex] ?? SITES[0];
    const isPortrait = h > w;
    // Plant onshore turbines solidly on the left-center coastal bluff; offshore turbine slightly more centered over the swells
    this.hubX = isPortrait ? w * 0.5 : site.isOffshore ? w * 0.36 : w * 0.27;
    const topSafe = isPortrait ? 285 : h < 450 ? 64 : 155;
    const bottomSafe = isPortrait ? 225 : h < 450 ? 86 : 128;
    const usableH = Math.max(140, h - topSafe - bottomSafe);

    this.hubY = topSafe + usableH * (isPortrait ? 0.44 : 0.39);
    this.baseY = Math.min(h - bottomSafe - 6, this.hubY + usableH * 0.62);

    // Re-distribute particle base heights to span around the hub
    const count = this.particles.length;
    for (let i = 0; i < count; i++) {
      const frac = i / Math.max(1, count - 1);
      this.particles[i].baseY = topSafe * 0.72 + frac * (usableH * 1.02);
    }
  }

  syncSiteVisual(siteIndex: number): void {
    if (this.activeSiteIndex === siteIndex) return;
    this.activeSiteIndex = siteIndex;
    const site = SITES[siteIndex] ?? SITES[0];
    if (this.bgImage && this.textures.exists(site.bgKey)) {
      this.bgImage.setTexture(site.bgKey);
      this.layoutScene(this.scale.width, this.scale.height);
    }
  }

  update(_time: number, deltaMs: number): void {
    const state = this.simState;
    if (!state) return;

    const dt = Math.min(0.05, deltaMs / 1000);
    this.pulseTime += dt;

    if (this.activeSiteIndex !== state.siteIndex) {
      this.syncSiteVisual(state.siteIndex);
    }

    const site = SITES[state.siteIndex] ?? SITES[0];
    const w = this.scale.width;
    const h = this.scale.height;
    const isPortrait = h > w;
    const maxRadiusPx = Math.min(
      isPortrait ? w * 0.27 : w * 0.16,
      (this.baseY - this.hubY) * 0.78,
      148,
    );
    const minRadiusPx = maxRadiusPx * 0.42;
    const diaNorm = (state.controls.diameterM - 40) / 100; // 40m..140m
    this.rotorRadiusPx = minRadiusPx + Math.max(0, Math.min(1, diaNorm)) * (maxRadiusPx - minRadiusPx);

    // Subtle storm sky darkening
    if (this.stormVeil) {
      const stormAlpha = state.isStorm ? 0.32 : Math.max(0, (state.windSpeed - 14) / 22) * 0.22;
      this.stormVeil.setFillStyle(0x091c30, stormAlpha);
    }

    this.updateAndDrawStreamlines(state, dt, w);
    this.drawTurbine(state, site);
    this.drawGuides(state, site);
  }

  private updateAndDrawStreamlines(state: SimState, dt: number, w: number): void {
    const gfx = this.flowGfx;
    if (!gfx) return;
    gfx.clear();

    const r = this.rotorRadiusPx;
    const hx = this.hubX;
    const hy = this.hubY;
    const baseSpeedPx = 95 + state.windSpeed * 22;

    // Color streamlines by aerodynamic flow state
    let lineColor = 0x56f0d8;
    if (state.flowState === 'blocking') lineColor = 0xf87171;
    else if (state.flowState === 'spilling') lineColor = 0xfbbf24;
    else if (state.flowState === 'feathered') lineColor = 0xbae6fd;

    for (const p of this.particles) {
      const dx = p.x - hx;
      const dy = p.y - hy;
      const inDiskY = Math.abs(dy) < r * 1.15;
      let targetVx = baseSpeedPx * p.speedMult;
      let targetVy = (p.baseY - p.y) * 1.6;

      if (state.flowState === 'blocking' && dx > -r * 1.6 && dx < r * 2.8 && inDiskY) {
        // Air piles up in front of blades and deflects sharply outward + swirls downstream (Betz blockage!)
        const signY = dy >= 0 ? 1 : -1;
        if (dx < r * 0.2) {
          targetVx *= 0.32;
          targetVy = signY * baseSpeedPx * 0.52;
        } else {
          targetVx *= 0.48;
          targetVy = Math.sin(this.pulseTime * 7 + p.swirlPhase + dx * 0.05) * 95 + signY * 32;
        }
      } else if (state.flowState === 'optimal' && dx > -r * 0.6 && dx < r * 3.4 && inDiskY) {
        // Classic Betz streamtube: wind slows smoothly by ~1/3 through the rotor and expands gently
        const signY = dy >= 0 ? 1 : -1;
        targetVx *= 0.66;
        targetVy = signY * Math.min(28, (Math.abs(dy) / r) * 24) + Math.sin(this.pulseTime * 3 + p.swirlPhase) * 8;
      } else if (state.flowState === 'spilling' && dx > -r * 0.3 && dx < r * 2.4 && inDiskY) {
        targetVx *= 0.86;
        targetVy = Math.sin(this.pulseTime * 4 + p.swirlPhase) * 14;
      } else {
        // Clean ambient laminar breeze
        targetVy += Math.sin(this.pulseTime * 2 + p.swirlPhase + p.x * 0.008) * 10;
      }

      p.vx += (targetVx - p.vx) * Math.min(1, dt * 6);
      p.vy += (targetVy - p.vy) * Math.min(1, dt * 6);
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 16) p.trail.shift();

      if (p.x > w + 40) {
        p.x = -25 - Math.random() * 40;
        p.y = p.baseY;
        p.trail = [];
      }

      if (p.trail.length >= 2) {
        const isAffected = dx > -r * 1.4 && dx < r * 4.5 && inDiskY;
        const strokeColor = isAffected ? lineColor : 0x0f3b5c;
        const alpha = isAffected ? 0.88 : 0.28;
        const width = isAffected ? 2.8 : 1.7;

        gfx.lineStyle(width, strokeColor, alpha);
        gfx.beginPath();
        gfx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let j = 1; j < p.trail.length; j++) {
          gfx.lineTo(p.trail[j].x, p.trail[j].y);
        }
        gfx.strokePath();

        // Draw crisp vector chevron arrow at head of streamline
        const angle = Math.atan2(p.vy, p.vx);
        const headLen = isAffected ? 8 : 6;
        gfx.lineStyle(width, strokeColor, Math.min(1, alpha + 0.14));
        gfx.beginPath();
        gfx.moveTo(p.x - Math.cos(angle - 0.5) * headLen, p.y - Math.sin(angle - 0.5) * headLen);
        gfx.lineTo(p.x, p.y);
        gfx.lineTo(p.x - Math.cos(angle + 0.5) * headLen, p.y - Math.sin(angle + 0.5) * headLen);
        gfx.strokePath();
      }
    }
  }

  private drawTurbine(state: SimState, site: { isOffshore: boolean }): void {
    const gfx = this.turbineGfx;
    if (!gfx) return;
    gfx.clear();

    // Subtle mechanical vibration when gearbox stress is elevated
    const shakeAmp = state.gearboxStress > 25 ? ((state.gearboxStress - 25) / 75) * 3.5 : 0;
    const sx = shakeAmp > 0 ? Math.sin(this.pulseTime * 55) * shakeAmp : 0;
    const sy = shakeAmp > 0 ? Math.cos(this.pulseTime * 48) * shakeAmp : 0;

    const hx = this.hubX + sx;
    const hy = this.hubY + sy;
    const by = this.baseY;
    const r = this.rotorRadiusPx;

    // 1. Dashed aerodynamic swept-area circle (shows R^2 scale!)
    const segments = 48;
    const ringColor =
      state.flowState === 'optimal'
        ? 0x34e89e
        : state.flowState === 'blocking'
        ? 0xf87171
        : state.flowState === 'feathered'
        ? 0x38e0f5
        : 0xfbbf24;
    gfx.lineStyle(1.8, ringColor, 0.42);
    for (let i = 0; i < segments; i += 2) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      gfx.beginPath();
      gfx.arc(hx, hy, r, a0, a1, false);
      gfx.strokePath();
    }

    // 2. Foundation (Offshore yellow-striped monopile vs Onshore concrete plinth)
    if (site.isOffshore) {
      gfx.fillStyle(0xf59e0b, 1);
      gfx.fillRect(hx - 15, by - 26, 30, 36);
      gfx.fillStyle(0x1e293b, 1);
      gfx.fillRect(hx - 15, by - 14, 30, 6);
      // Water foam splash around monopile
      gfx.lineStyle(2.5, 0xe0f9ff, 0.8);
      gfx.beginPath();
      gfx.moveTo(hx - 26, by + 10);
      gfx.lineTo(hx + 26, by + 10);
      gfx.strokePath();
    } else {
      gfx.fillStyle(0x64748b, 1);
      gfx.fillRoundedRect(hx - 22, by - 8, 44, 14, 4);
      gfx.fillStyle(0x94a3b8, 1);
      gfx.fillRect(hx - 18, by - 12, 36, 5);
    }

    // 3. Tapered Tubular Tower (crisp vector silhouette with sunlit highlight)
    const topHalfW = 7;
    const botHalfW = 14;
    gfx.fillStyle(0xe2edf5, 1);
    gfx.beginPath();
    gfx.moveTo(hx - topHalfW, hy);
    gfx.lineTo(hx + topHalfW, hy);
    gfx.lineTo(hx + botHalfW, by - 8);
    gfx.lineTo(hx - botHalfW, by - 8);
    gfx.closePath();
    gfx.fillPath();

    // Tower shadow edge on right side
    gfx.fillStyle(0xb6ccde, 1);
    gfx.beginPath();
    gfx.moveTo(hx + 2, hy);
    gfx.lineTo(hx + topHalfW, hy);
    gfx.lineTo(hx + botHalfW, by - 8);
    gfx.lineTo(hx + 5, by - 8);
    gfx.closePath();
    gfx.fillPath();

    gfx.lineStyle(1.5, 0x334e68, 0.7);
    gfx.strokePath();

    // 4. Nacelle (gearbox housing behind hub)
    const nacelleHeat = Math.min(1, state.gearboxStress / 90);
    const nacelleColor = nacelleHeat > 0.35 ? 0xfca5a5 : 0xf1f7fb;
    gfx.fillStyle(nacelleColor, 1);
    gfx.fillRoundedRect(hx - 10, hy - 11, 34, 22, 6);
    gfx.lineStyle(1.8, 0x334e68, 0.85);
    gfx.strokeRoundedRect(hx - 10, hy - 11, 34, 22, 6);

    // Gearbox heat glow pulse if stressed
    if (state.gearboxStress > 25) {
      const pulse = 0.25 + 0.35 * Math.abs(Math.sin(this.pulseTime * 9));
      gfx.fillStyle(0xef4444, pulse);
      gfx.fillCircle(hx + 8, hy, 18);
    }

    // Status LED on nacelle
    const ledColor =
      state.repairTimer > 0
        ? 0xef4444
        : state.isFeathered
        ? 0x38e0f5
        : state.gearboxStress > 30
        ? 0xf59e0b
        : 0x34e89e;
    gfx.fillStyle(ledColor, 1);
    gfx.fillCircle(hx + 16, hy - 14, 3.5);

    // 5. Three Articulated Aerodynamic Blades
    // Apparent blade chord width narrows visually as pitch approaches 90° (feathered edge-on!)
    const pitchRad = Phaser.Math.DegToRad(state.effectivePitchDeg);
    const chordFactor = Math.max(0.24, Math.cos(pitchRad * 0.88));
    const maxChord = Math.max(9, r * 0.145) * chordFactor;

    for (let b = 0; b < 3; b++) {
      const angle = state.rotorAngleRad + (b * Math.PI * 2) / 3;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const perpX = -sinA;
      const perpY = cosA;

      const rootX = hx + cosA * 10;
      const rootY = hy + sinA * 10;
      const midX = hx + cosA * (r * 0.34);
      const midY = hy + sinA * (r * 0.34);
      const tipX = hx + cosA * r;
      const tipY = hy + sinA * r;

      const p1x = rootX + perpX * (maxChord * 0.45);
      const p1y = rootY + perpY * (maxChord * 0.45);
      const p2x = midX + perpX * maxChord;
      const p2y = midY + perpY * maxChord;
      const p3x = tipX + perpX * (maxChord * 0.16);
      const p3y = tipY + perpY * (maxChord * 0.16);
      const p4x = tipX - perpX * (maxChord * 0.12);
      const p4y = tipY - perpY * (maxChord * 0.12);
      const p5x = midX - perpX * (maxChord * 0.32);
      const p5y = midY - perpY * (maxChord * 0.32);
      const p6x = rootX - perpX * (maxChord * 0.32);
      const p6y = rootY - perpY * (maxChord * 0.32);

      // Blade fill
      gfx.fillStyle(0xffffff, 1);
      gfx.beginPath();
      gfx.moveTo(p1x, p1y);
      gfx.lineTo(p2x, p2y);
      gfx.lineTo(p3x, p3y);
      gfx.lineTo(p4x, p4y);
      gfx.lineTo(p5x, p5y);
      gfx.lineTo(p6x, p6y);
      gfx.closePath();
      gfx.fillPath();

      // Aerodynamic red safety tip stripe
      const stripeStart = r * 0.84;
      const sx1 = hx + cosA * stripeStart + perpX * (maxChord * 0.35);
      const sy1 = hy + sinA * stripeStart + perpY * (maxChord * 0.35);
      const sx2 = hx + cosA * stripeStart - perpX * (maxChord * 0.18);
      const sy2 = hy + sinA * stripeStart - perpY * (maxChord * 0.18);
      gfx.fillStyle(state.isFeathered ? 0x38e0f5 : 0xf43f5e, 0.92);
      gfx.beginPath();
      gfx.moveTo(sx1, sy1);
      gfx.lineTo(p3x, p3y);
      gfx.lineTo(p4x, p4y);
      gfx.lineTo(sx2, sy2);
      gfx.closePath();
      gfx.fillPath();

      // Crisp outline
      gfx.lineStyle(1.4, 0x243b53, 0.78);
      gfx.beginPath();
      gfx.moveTo(p1x, p1y);
      gfx.lineTo(p2x, p2y);
      gfx.lineTo(p3x, p3y);
      gfx.lineTo(p4x, p4y);
      gfx.lineTo(p5x, p5y);
      gfx.lineTo(p6x, p6y);
      gfx.closePath();
      gfx.strokePath();
    }

    // 6. Spinner Nose Cone
    gfx.fillStyle(0xf8fafc, 1);
    gfx.fillCircle(hx, hy, 11);
    gfx.lineStyle(2, 0x1e3a5f, 0.9);
    gfx.strokeCircle(hx, hy, 11);
    gfx.fillStyle(0x38e0f5, 0.9);
    gfx.fillCircle(hx, hy, 4);

    // Update live radius & diameter annotation at bottom of swept ring
    if (this.radiusLabel) {
      const radiusM = Math.round(state.controls.diameterM / 2);
      this.radiusLabel
        .setText(`D = ${state.controls.diameterM}m (R = ${radiusM}m)`)
        .setPosition(hx, hy + r + 16)
        .setVisible(state.screen === 'playing');
    }

    if (this.flowStatusLabel) {
      let labelText = '';
      let labelColor = '#34e89e';
      if (state.repairTimer > 0) {
        labelText = `GEARBOX REPAIRING (${Math.ceil(state.repairTimer)}s)`;
        labelColor = '#f87171';
      } else if (state.isFeathered) {
        labelText = 'FEATHERED · ZERO DRAG';
        labelColor = '#38e0f5';
      } else if (state.flowState === 'blocking') {
        labelText = 'AIR BLOCKED! (BETZ DROP)';
        labelColor = '#fca5a5';
      } else if (state.flowState === 'optimal') {
        labelText = `OPTIMAL FLOW · ${(state.cp * 100).toFixed(1)}% Cp`;
        labelColor = '#34e89e';
      } else {
        labelText = 'SPILLING WIND · LOWER PITCH';
        labelColor = '#fde68a';
      }
      this.flowStatusLabel
        .setText(labelText)
        .setColor(labelColor)
        .setPosition(hx, hy - r - 18)
        .setVisible(state.screen === 'playing');
    }
  }

  private drawGuides(state: SimState, site: { showPitchGuides: boolean }): void {
    const gfx = this.guideGfx;
    if (!gfx) return;
    gfx.clear();

    if (!site.showPitchGuides || state.screen !== 'playing' || state.isFeathered) {
      this.guideLabel?.setVisible(false);
      return;
    }

    // Glowing optimal pitch indicator arc to the left of the hub in Site 1 sandbox!
    const arcX = this.hubX - this.rotorRadiusPx - 26;
    const arcY = this.hubY;
    const diff = state.controls.pitchDeg - state.optimalPitchDeg;
    const isOptimal = Math.abs(diff) <= 3;
    const pulse = 0.65 + 0.35 * Math.sin(this.pulseTime * 6);

    if (arcX > 46) {
      // Draw glowing directional chevron arrows showing which way to tune pitch
      const color = isOptimal ? 0x34e89e : 0x38e0f5;
      gfx.lineStyle(3.2, color, pulse);

      if (isOptimal) {
        // Crisp glowing checkmark ring
        gfx.strokeCircle(arcX, arcY, 16);
        gfx.beginPath();
        gfx.moveTo(arcX - 7, arcY);
        gfx.lineTo(arcX - 2, arcY + 6);
        gfx.lineTo(arcX + 8, arcY - 6);
        gfx.strokePath();
      } else {
        // Point left (decrease pitch) or right (increase pitch) with double glowing chevrons
        const dir = diff > 0 ? -1 : 1; // diff > 0 means pitch is too high -> lower it
        for (let k = 0; k < 2; k++) {
          const offset = (k - 0.5) * 10 * dir + Math.sin(this.pulseTime * 7) * 3 * dir;
          const cx = arcX + offset;
          gfx.beginPath();
          gfx.moveTo(cx - 7 * dir, arcY - 9);
          gfx.lineTo(cx + 3 * dir, arcY);
          gfx.lineTo(cx - 7 * dir, arcY + 9);
          gfx.strokePath();
        }
      }

      if (this.guideLabel) {
        const text = isOptimal
          ? `OPTIMAL ${state.optimalPitchDeg}°`
          : diff > 0
          ? `PITCH − (${state.optimalPitchDeg}°)`
          : `PITCH + (${state.optimalPitchDeg}°)`;
        this.guideLabel
          .setText(text)
          .setColor(isOptimal ? '#34e89e' : '#38e0f5')
          .setPosition(arcX, arcY + 30)
          .setVisible(true);
      }
    } else {
      this.guideLabel?.setVisible(false);
    }
  }
}
