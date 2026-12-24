import Phaser from 'phaser';
import { BridgeControlState, SimulationTelemetry } from '../types';

interface WindStreak {
  x: number;
  yNorm: number;
  speedMul: number;
  len: number;
  phase: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
}

export interface LabRenderData {
  controls: BridgeControlState;
  telemetry: SimulationTelemetry;
  vortexPhase: number;
  naturalPhase: number;
  isTitle: boolean;
}

export class LabScene extends Phaser.Scene {
  private bgImage!: Phaser.GameObjects.Image;
  private towerLeft!: Phaser.GameObjects.Image;
  private towerRight!: Phaser.GameObjects.Image;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private windGfx!: Phaser.GameObjects.Graphics;
  private bridgeGfx!: Phaser.GameObjects.Graphics;
  private scopeGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private scopeHeaderText!: Phaser.GameObjects.Text;
  private scopeVortexText!: Phaser.GameObjects.Text;
  private scopeBridgeText!: Phaser.GameObjects.Text;
  private scopeStatusText!: Phaser.GameObjects.Text;
  private scopeWindText!: Phaser.GameObjects.Text;

  private streaks: WindStreak[] = [];
  private sparks: Spark[] = [];
  private collapseProgress = 0;
  private lightningAlpha = 0;
  private nextLightningTimer = 4.5;
  private animTime = 0;
  private onReadyCallback?: () => void;
  private getRenderData?: () => LabRenderData;
  private onStepCallback?: (dt: number) => void;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  // Cached layout geometry
  private viewW = 1280;
  private viewH = 720;
  private deckY = 440;
  private towerLeftX = 320;
  private towerRightX = 960;
  private towerTopY = 230;
  private towerBaseY = 580;
  private scopeRect = { x: 340, y: 120, w: 600, h: 118 };

  constructor() {
    super('LabScene');
  }

  public bindEngine(opts: {
    getRenderData: () => LabRenderData;
    onStep: (dt: number) => void;
    onReady: () => void;
  }): void {
    this.getRenderData = opts.getRenderData;
    this.onStepCallback = opts.onStep;
    this.onReadyCallback = opts.onReady;
  }

  public resetCollapse(): void {
    this.collapseProgress = 0;
    this.sparks = [];
  }

  public preload(): void {
    this.load.image('storm_strait', 'assets/backgrounds/storm_strait.png');
    this.load.image('bridge_tower', 'assets/sprites/bridge_tower.png');
  }

  public create(): void {
    this.collapseProgress = 0;
    this.sparks = [];
    this.animTime = 0;

    this.bgImage = this.add.image(0, 0, 'storm_strait').setOrigin(0.5, 0.5).setDepth(0);
    this.gridGfx = this.add.graphics().setDepth(1);
    this.windGfx = this.add.graphics().setDepth(2);

    this.towerLeft = this.add.image(0, 0, 'bridge_tower').setOrigin(0.5, 1).setDepth(4);
    this.towerRight = this.add.image(0, 0, 'bridge_tower').setOrigin(0.5, 1).setDepth(4);

    this.bridgeGfx = this.add.graphics().setDepth(5);
    this.fxGfx = this.add.graphics().setDepth(6);
    this.scopeGfx = this.add.graphics().setDepth(7);

    const monoStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '12px',
      color: '#eef7ff',
    };

    this.scopeHeaderText = this.add.text(0, 0, 'OPTICS WAVE OSCILLOSCOPE', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#88c6e0',
    }).setDepth(8);

    this.scopeStatusText = this.add.text(0, 0, 'SAFE SEPARATION', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#2ee59d',
    }).setOrigin(1, 0).setDepth(8);

    this.scopeVortexText = this.add.text(0, 0, 'VORTEX: 1.05 Hz', {
      ...monoStyle,
      color: '#ff9442',
    }).setDepth(8);

    this.scopeBridgeText = this.add.text(0, 0, 'BRIDGE: 1.05 Hz', {
      ...monoStyle,
      color: '#38f2ff',
    }).setOrigin(0.5, 0).setDepth(8);

    this.scopeWindText = this.add.text(0, 0, 'WIND: 42 mph', {
      ...monoStyle,
      color: '#c9e2f5',
    }).setOrigin(1, 0).setDepth(8);

    // Initialize wind streaks
    this.streaks = [];
    for (let i = 0; i < 42; i++) {
      this.streaks.push({
        x: Math.random(),
        yNorm: 0.12 + Math.random() * 0.72,
        speedMul: 0.7 + Math.random() * 0.7,
        len: 42 + Math.random() * 76,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.updateLayout(this.scale.width, this.scale.height);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.updateLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    this.onReadyCallback?.();
  }

  private updateLayout(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(320, height);

    // Cover-scale background
    if (this.bgImage) {
      const scaleX = this.viewW / 2048;
      const scaleY = this.viewH / 1024;
      const coverScale = Math.max(scaleX, scaleY);
      this.bgImage.setPosition(this.viewW * 0.5, this.viewH * 0.5);
      this.bgImage.setScale(coverScale);
    }

    const isCompactH = this.viewH < 460;
    const isPortrait = this.viewW < 620;

    // Place bridge cleanly between upper oscilloscope and bottom mentor+control stack
    this.towerBaseY = isPortrait ? this.viewH * 0.59 : isCompactH ? this.viewH * 0.66 : this.viewH * 0.72;
    const towerDisplayH = Math.max(115, Math.min(this.viewH * (isCompactH ? 0.36 : isPortrait ? 0.30 : 0.42), 310));
    const towerScale = towerDisplayH / 512;

    this.towerLeftX = this.viewW * (isPortrait ? 0.16 : 0.24);
    this.towerRightX = this.viewW * (isPortrait ? 0.84 : 0.76);
    this.towerTopY = this.towerBaseY - towerDisplayH * 0.96;
    this.deckY = this.towerBaseY - towerDisplayH * 0.44;

    if (this.towerLeft && this.towerRight) {
      this.towerLeft.setPosition(this.towerLeftX, this.towerBaseY).setScale(towerScale);
      this.towerRight.setPosition(this.towerRightX, this.towerBaseY).setScale(towerScale);
    }

    // Oscilloscope panel positioned cleanly right under top HUD in open storm sky
    const scopeW = Math.min(this.viewW - 24, isPortrait ? this.viewW - 20 : 560);
    const scopeH = isCompactH ? 66 : isPortrait ? 82 : 102;
    const scopeTop = isCompactH
      ? 52
      : isPortrait
        ? 176
        : 82;

    this.scopeRect = {
      x: (this.viewW - scopeW) * 0.5,
      y: scopeTop,
      w: scopeW,
      h: scopeH,
    };

    const padX = 12;
    const fontSize = isCompactH || isPortrait ? '10px' : '12px';
    this.scopeHeaderText.setPosition(this.scopeRect.x + padX, this.scopeRect.y + 6).setFontSize(fontSize);
    this.scopeStatusText.setPosition(this.scopeRect.x + this.scopeRect.w - padX, this.scopeRect.y + 6).setFontSize(fontSize);

    const footerY = this.scopeRect.y + this.scopeRect.h - (isCompactH ? 16 : 19);
    this.scopeVortexText.setPosition(this.scopeRect.x + padX, footerY).setFontSize(fontSize);
    this.scopeBridgeText.setPosition(this.scopeRect.x + this.scopeRect.w * 0.5, footerY).setFontSize(fontSize);
    this.scopeWindText.setPosition(this.scopeRect.x + this.scopeRect.w - padX, footerY).setFontSize(fontSize);
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.animTime += dt;
    this.onStepCallback?.(dt);

    const data = this.getRenderData?.();
    if (!data) return;

    this.updateStormEffects(dt, data);
    this.drawBlueprintGrid();
    this.drawWindStreamlines(dt, data);
    this.drawSuspensionBridge(dt, data);
    this.drawOscilloscope(data);
    this.drawSparksAndFlash(dt);
  }

  private updateStormEffects(dt: number, data: LabRenderData): void {
    const { telemetry } = data;
    if (telemetry.windMph > 55) {
      this.nextLightningTimer -= dt;
      if (this.nextLightningTimer <= 0) {
        this.lightningAlpha = 0.26;
        this.nextLightningTimer = 3.5 + Math.random() * 5.5;
      }
    }
    this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 1.4);

    if (telemetry.failed) {
      this.collapseProgress = Math.min(1, this.collapseProgress + dt * 0.85);
      if (this.collapseProgress < 0.7 && Math.random() < 0.45) {
        const spanX = this.towerLeftX + Math.random() * (this.towerRightX - this.towerLeftX);
        this.sparks.push({
          x: spanX,
          y: this.deckY + this.collapseProgress * 90,
          vx: (Math.random() - 0.5) * 180,
          vy: -60 - Math.random() * 140,
          life: 0,
          maxLife: 0.6 + Math.random() * 0.5,
          color: Math.random() < 0.5 ? 0xff9442 : 0xff3b5c,
        });
      }
    } else if (telemetry.stress > 55 && Math.random() < (telemetry.stress - 50) / 140) {
      const spanX =
        this.towerLeftX + (0.2 + Math.random() * 0.6) * (this.towerRightX - this.towerLeftX);
      this.sparks.push({
        x: spanX,
        y: this.deckY + telemetry.displacement * 38,
        vx: (Math.random() - 0.5) * 110,
        vy: -40 - Math.random() * 80,
        life: 0,
        maxLife: 0.45,
        color: 0xffb347,
      });
    }
  }

  private drawBlueprintGrid(): void {
    const g = this.gridGfx;
    g.clear();
    const step = 48;
    g.lineStyle(1, 0x38f2ff, 0.055);
    for (let x = 0; x < this.viewW; x += step) {
      g.moveTo(x, 0);
      g.lineTo(x, this.viewH);
    }
    for (let y = 0; y < this.viewH; y += step) {
      g.moveTo(0, y);
      g.lineTo(this.viewW, y);
    }
    g.strokePath();
  }

  private drawWindStreamlines(dt: number, data: LabRenderData): void {
    const g = this.windGfx;
    g.clear();

    const { controls, telemetry } = data;
    const speedFactor = (telemetry.windMph / 40) * 0.24;
    const ventOpen = controls.vents / 100;
    const turbulence = (1 - ventOpen * 0.78) * (0.35 + telemetry.resonanceProximity * 0.9);

    for (const s of this.streaks) {
      s.x += dt * speedFactor * s.speedMul;
      if (s.x > 1.12) {
        s.x = -0.12;
        s.yNorm = 0.14 + Math.random() * 0.68;
      }

      const startX = s.x * this.viewW;
      const baseY = s.yNorm * this.viewH;
      const nearDeck = Math.abs(baseY - this.deckY) < 75;
      const inWake = nearDeck && startX > this.towerLeftX && startX < this.towerRightX + 120;

      const color = inWake && turbulence > 0.45 ? 0xff9442 : 0x38f2ff;
      const alpha = inWake ? 0.36 + turbulence * 0.25 : 0.18;

      g.lineStyle(inWake ? 2 : 1.4, color, alpha);
      g.beginPath();

      const steps = 8;
      for (let i = 0; i <= steps; i++) {
        const frac = i / steps;
        const px = startX + frac * s.len;
        let py = baseY + Math.sin(this.animTime * 4 + s.phase + frac * 3) * 3;
        if (inWake) {
          // Swirling Kármán vortex wave behind the deck when vents are closed
          const vortexCurl =
            Math.sin(data.vortexPhase * 1.4 + frac * Math.PI * 2.2 + s.phase) *
            (18 * turbulence);
          py += vortexCurl;
        }
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.strokePath();
    }
  }

  private drawSuspensionBridge(dt: number, data: LabRenderData): void {
    const g = this.bridgeGfx;
    g.clear();

    const { controls, telemetry } = data;
    const leftX = this.towerLeftX;
    const rightX = this.towerRightX;
    const spanW = rightX - leftX;
    const topY = this.towerTopY;
    const baseDeckY = this.deckY;

    // Subtle tower sway under heavy load
    const swayPx = telemetry.displacement * (5 + telemetry.resonanceProximity * 7);
    this.towerLeft.setRotation((swayPx * 0.0022) * (1 - this.collapseProgress * 0.5));
    this.towerRight.setRotation((-swayPx * 0.0022) * (1 - this.collapseProgress * 0.5));

    const deckYAt = (t: number): number => {
      // Main span standing wave + torsional flutter harmonic
      const mode1 = Math.sin(Math.PI * t);
      const mode2 = Math.sin(Math.PI * 2 * t) * 0.45 * telemetry.resonanceProximity;
      const maxDeflect = Math.min(54, this.viewH * 0.09);
      const waveOffset = (mode1 + mode2) * telemetry.displacement * maxDeflect;
      const collapseDrop =
        this.collapseProgress > 0
          ? Math.sin(Math.PI * t) * this.collapseProgress * this.collapseProgress * 220
          : 0;
      return baseDeckY + waveOffset + collapseDrop;
    };

    // Cable color shifts with stress
    const cableColor =
      telemetry.stress > 70 ? 0xff4b6e : telemetry.isDanger ? 0xffa652 : 0x8ccbe8;

    // 1. Left & Right Approach Back-Stay Cables
    g.lineStyle(3.2, cableColor, 0.9);
    g.beginPath();
    g.moveTo(0, baseDeckY + 26);
    g.lineTo(leftX, topY);
    g.moveTo(rightX, topY);
    g.lineTo(this.viewW, baseDeckY + 26);
    g.strokePath();

    // 2. Main Catenary Suspension Cable across main span
    const segments = 24;
    const cableYAt = (t: number): number => {
      const sag = (baseDeckY - topY) * 0.82;
      const parabola = 4 * t * (1 - t);
      const dynamicLift = Math.sin(Math.PI * t) * telemetry.displacement * 10;
      return topY + sag * parabola + dynamicLift;
    };

    // Glowing outer cable aura
    g.lineStyle(6, cableColor, 0.18);
    g.beginPath();
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const x = leftX + t * spanW;
      const y = cableYAt(t);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();

    g.lineStyle(3.2, cableColor, 0.95);
    g.beginPath();
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const x = leftX + t * spanW;
      const y = cableYAt(t);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();

    // 3. Vertical Suspender Hangers
    g.lineStyle(1.4, 0x9fd2ea, 0.52);
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const x = leftX + t * spanW;
      const cy = cableYAt(t);
      const dy = deckYAt(t);
      // Skip snapped central hangers during failure
      if (this.collapseProgress > 0.15 && Math.abs(t - 0.5) < this.collapseProgress * 0.4) {
        continue;
      }
      g.moveTo(x, cy);
      g.lineTo(x, dy - 7);
    }
    g.strokePath();

    // 4. Side Approach Decks (fixed to cliffs)
    const deckThick = 15;
    g.fillStyle(0x16283d, 0.95);
    g.fillRect(0, baseDeckY - 6, leftX, deckThick);
    g.fillRect(rightX, baseDeckY - 6, this.viewW - rightX, deckThick);
    g.lineStyle(2, 0x62a8cc, 0.8);
    g.strokeRect(0, baseDeckY - 6, leftX, deckThick);
    g.strokeRect(rightX, baseDeckY - 6, this.viewW - rightX, deckThick);

    // 5. Flexing Main Truss Bridge Deck with Aerodynamic Wind-Vent Slots
    const ventRatio = controls.vents / 100;
    const deckColor =
      telemetry.stress > 70
        ? 0xff3b5c
        : telemetry.isDanger
          ? 0xff9442
          : telemetry.isStable
            ? 0x2ee59d
            : 0x38f2ff;

    for (let i = 0; i < segments; i++) {
      const t0 = i / segments;
      const t1 = (i + 1) / segments;
      const midT = (t0 + t1) * 0.5;

      // Fracture gap at center on failure
      if (this.collapseProgress > 0.25 && Math.abs(midT - 0.5) < 0.045) {
        continue;
      }

      const x0 = leftX + t0 * spanW;
      const x1 = leftX + t1 * spanW;
      const y0 = deckYAt(t0);
      const y1 = deckYAt(t1);

      // Torsional twist visually thickens/tilts the girder perspective
      const twistExpand = Math.abs(telemetry.twistRad) * Math.sin(Math.PI * midT) * 28;
      const halfH = 7.5 + twistExpand;

      // Girder body: becomes more transparent/slotted as Wind-Vents open!
      const solidAlpha = 0.92 - ventRatio * 0.58;
      g.fillStyle(0x122338, solidAlpha);
      g.beginPath();
      g.moveTo(x0, y0 - halfH);
      g.lineTo(x1, y1 - halfH);
      g.lineTo(x1, y1 + halfH);
      g.lineTo(x0, y0 + halfH);
      g.closePath();
      g.fillPath();

      // Open aerodynamic wind-vent glowing slots inside truss
      if (ventRatio > 0.05) {
        const slotH = halfH * 1.1 * ventRatio;
        g.fillStyle(0x38f2ff, 0.28 + ventRatio * 0.35);
        g.fillRect(x0 + 3, (y0 + y1) * 0.5 - slotH * 0.5, Math.max(2, x1 - x0 - 6), slotH);
      }

      // Top & bottom glowing steel chords + diagonal truss webbing
      g.lineStyle(2.2, deckColor, 0.95);
      g.beginPath();
      g.moveTo(x0, y0 - halfH);
      g.lineTo(x1, y1 - halfH);
      g.moveTo(x0, y0 + halfH);
      g.lineTo(x1, y1 + halfH);
      g.strokePath();

      g.lineStyle(1.3, deckColor, 0.6);
      g.beginPath();
      g.moveTo(x0, y0 - halfH);
      g.lineTo(x1, y1 + halfH);
      g.moveTo(x0, y0 + halfH);
      g.lineTo(x1, y1 - halfH);
      g.strokePath();
    }

    // 6. Hydraulic Dampers mounted between towers and deck stays
    const damperRatio = controls.dampers / 100;
    if (damperRatio > 0.02) {
      const damperAlpha = 0.35 + damperRatio * 0.65;
      const activeGlow = Math.min(1, telemetry.amplitude * 2.2) * damperRatio;
      const pistonColor = activeGlow > 0.25 ? 0xffb84d : 0x38f2ff;

      const drawDamper = (towerX: number, dir: number) => {
        const anchorX = towerX + dir * 8;
        const anchorY = baseDeckY + 56;
        const deckT = dir > 0 ? 0.08 : 0.92;
        const targetX = leftX + deckT * spanW;
        const targetY = deckYAt(deckT) + 6;

        // Outer cylinder
        g.lineStyle(6 + damperRatio * 4, 0x1a3854, damperAlpha);
        g.beginPath();
        g.moveTo(anchorX, anchorY);
        g.lineTo((anchorX + targetX) * 0.5, (anchorY + targetY) * 0.5);
        g.strokePath();

        // Glowing hydraulic piston rod
        g.lineStyle(3, pistonColor, damperAlpha);
        g.beginPath();
        g.moveTo(anchorX, anchorY);
        g.lineTo(targetX, targetY);
        g.strokePath();

        // Energy absorption ring pulse
        g.fillStyle(pistonColor, 0.35 + activeGlow * 0.55);
        g.fillCircle((anchorX + targetX) * 0.5, (anchorY + targetY) * 0.5, 4 + damperRatio * 4);
      };

      drawDamper(leftX, 1);
      drawDamper(rightX, -1);
    }

    // 7. Tower Aviation Beacons (pulse faster on resonance danger)
    const beaconRate = telemetry.isDanger ? 8 : 2.2;
    const beaconPulse = 0.4 + 0.6 * Math.abs(Math.sin(this.animTime * beaconRate));
    const beaconColor = telemetry.isDanger ? 0xff2a55 : 0xff9442;
    g.fillStyle(beaconColor, beaconPulse);
    g.fillCircle(leftX, topY - 4, 4.5);
    g.fillCircle(rightX, topY - 4, 4.5);
    g.fillStyle(beaconColor, beaconPulse * 0.28);
    g.fillCircle(leftX, topY - 4, 13);
    g.fillCircle(rightX, topY - 4, 13);

    void dt;
  }

  private drawOscilloscope(data: LabRenderData): void {
    const g = this.scopeGfx;
    g.clear();

    const { telemetry } = data;
    const { x, y, w, h } = this.scopeRect;

    // Hide oscilloscope text & panel on Title screen so title card has clean breathing room
    const visible = !data.isTitle;
    this.scopeHeaderText.setVisible(visible);
    this.scopeStatusText.setVisible(visible);
    this.scopeVortexText.setVisible(visible);
    this.scopeBridgeText.setVisible(visible);
    this.scopeWindText.setVisible(visible);
    if (!visible) return;

    const borderColor = telemetry.isDanger
      ? 0xff3b5c
      : telemetry.isStable
        ? 0x2ee59d
        : 0x38f2ff;

    // Dark glass oscilloscope backing
    g.fillStyle(0x05101e, 0.84);
    g.fillRoundedRect(x, y, w, h, 10);
    g.lineStyle(1.6, borderColor, 0.72);
    g.strokeRoundedRect(x, y, w, h, 10);

    // Inner waveform plot bounds
    const plotX = x + 12;
    const plotW = w - 24;
    const plotTop = y + 22;
    const plotBottom = y + h - 22;
    const plotMidY = (plotTop + plotBottom) * 0.5;
    const maxWaveAmp = Math.max(12, (plotBottom - plotTop) * 0.42);

    // Oscilloscope graticule lines
    g.lineStyle(1, 0x38f2ff, 0.14);
    g.beginPath();
    g.moveTo(plotX, plotMidY);
    g.lineTo(plotX + plotW, plotMidY);
    for (let i = 1; i < 6; i++) {
      const gx = plotX + (plotW * i) / 6;
      g.moveTo(gx, plotTop);
      g.lineTo(gx, plotBottom);
    }
    g.strokePath();

    // Draw a glowing sine wave helper
    const drawWave = (
      freqHz: number,
      phase: number,
      ampPx: number,
      color: number,
      glowAlpha: number
    ) => {
      const samples = 84;
      // Soft phosphor outer glow
      g.lineStyle(6, color, glowAlpha);
      g.beginPath();
      for (let i = 0; i <= samples; i++) {
        const frac = i / samples;
        const px = plotX + frac * plotW;
        const py = plotMidY + Math.sin(frac * freqHz * Math.PI * 5.2 - phase) * ampPx;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.strokePath();

      // Crisp inner beam
      g.lineStyle(2.2, color, 0.98);
      g.beginPath();
      for (let i = 0; i <= samples; i++) {
        const frac = i / samples;
        const px = plotX + frac * plotW;
        const py = plotMidY + Math.sin(frac * freqHz * Math.PI * 5.2 - phase) * ampPx;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.strokePath();
    };

    // 1. Storm Vortex Shedding Wave (Amber)
    const vortexAmp = maxWaveAmp * (0.62 + 0.25 * (1 - data.controls.vents / 100));
    drawWave(telemetry.vortexFreqHz, data.vortexPhase, vortexAmp, 0xff9442, 0.22);

    // 2. Bridge Natural Frequency Wave (Cyan, or Danger Crimson when locked in resonance)
    const bridgeColor = telemetry.isDanger ? 0xff3b5c : 0x38f2ff;
    const bridgeAmp = maxWaveAmp * Math.min(1.0, 0.35 + telemetry.amplitude * 0.72);
    drawWave(telemetry.naturalFreqHz, data.naturalPhase, bridgeAmp, bridgeColor, 0.26);

    // Update numeric telemetry text
    this.scopeVortexText.setText(`VORTEX: ${telemetry.vortexFreqHz.toFixed(2)} Hz`);
    this.scopeBridgeText.setText(
      `BRIDGE: ${telemetry.naturalFreqHz.toFixed(2)} Hz (Δf ${telemetry.freqSeparationHz.toFixed(2)})`
    );
    this.scopeWindText.setText(`WIND: ${Math.round(telemetry.windMph)} mph`);

    if (telemetry.failed) {
      this.scopeStatusText.setText('STRUCTURAL FAILURE').setColor('#ff3b5c');
    } else if (telemetry.isDanger) {
      this.scopeStatusText.setText('RESONANCE WARNING!').setColor('#ff3b5c');
    } else if (telemetry.isStable) {
      this.scopeStatusText.setText('SAFE SEPARATION').setColor('#2ee59d');
    } else {
      this.scopeStatusText.setText('TUNING...').setColor('#ffbe5c');
    }
  }

  private drawSparksAndFlash(dt: number): void {
    const g = this.fxGfx;
    g.clear();

    if (this.lightningAlpha > 0.01) {
      g.fillStyle(0xa8e8ff, this.lightningAlpha);
      g.fillRect(0, 0, this.viewW, this.viewH);
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      sp.vy += 360 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      const a = 1 - sp.life / sp.maxLife;
      g.fillStyle(sp.color, a);
      g.fillCircle(sp.x, sp.y, 2.8);
    }
  }
}
