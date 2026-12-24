import Phaser from 'phaser';
import { CORE_SPECS, NOZZLE_SPECS, REGIME_SPECS } from '../data/propulsionData';
import { CoreId, NozzleId, RegimeId, TelemetrySnapshot } from '../types';

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

interface AirStreamline {
  x: number;
  yOffset: number;
  speed: number;
  length: number;
}

export class TestBayScene extends Phaser.Scene {
  private bgImage!: Phaser.GameObjects.Image;
  private atmosphereOverlay!: Phaser.GameObjects.Rectangle;
  private gridGraphics!: Phaser.GameObjects.Graphics;
  private starGraphics!: Phaser.GameObjects.Graphics;
  private rigGraphics!: Phaser.GameObjects.Graphics;
  private airflowGraphics!: Phaser.GameObjects.Graphics;
  private plumeGraphics!: Phaser.GameObjects.Graphics;
  private dropZoneGraphics!: Phaser.GameObjects.Graphics;
  private rigLabelText!: Phaser.GameObjects.Text;

  private coreSprite: Phaser.GameObjects.Image | null = null;
  private nozzleSprite: Phaser.GameObjects.Image | null = null;

  private simTime = 0;
  private currentRegime: RegimeId = 'sea_level';
  private currentCoreId: CoreId | null = 'turbofan';
  private currentNozzleId: NozzleId | null = 'narrow';
  private currentRatio = 4.5;
  private isTitlePreview = true;
  private isFiring = false;
  private burnProgress = 0;
  private telemetry: TelemetrySnapshot | null = null;
  private dragHighlight: 'core' | 'nozzle' | null = null;

  private sparks: SparkParticle[] = [];
  private streamlines: AirStreamline[] = [];
  private stars: Array<{ xNorm: number; yNorm: number; r: number; a: number }> = [];

  // Layout anchors (computed in layoutScene)
  private rigAxisY = 360;
  private coreAttachX = 280;
  private nozzleAttachX = 430;
  private nozzleExitX = 540;
  private nozzleExitHalfH = 38;
  private rigScale = 1;

  private resizeHandler?: () => void;

  constructor() {
    super({ key: 'TestBayScene' });
  }

  preload(): void {
    this.load.image('test_bay', 'assets/backgrounds/test_bay.png');
    for (const spec of Object.values(CORE_SPECS)) {
      this.load.image(spec.spriteKey, spec.spriteUrl);
    }
    for (const spec of Object.values(NOZZLE_SPECS)) {
      this.load.image(spec.spriteKey, spec.spriteUrl);
    }
  }

  create(): void {
    this.simTime = 0;
    this.sparks = [];

    // Generate deterministic starfield for Vacuum / High-Alt regimes
    this.stars = [];
    for (let i = 0; i < 95; i++) {
      this.stars.push({
        xNorm: ((i * 73 + 19) % 100) / 100,
        yNorm: ((i * 41 + 11) % 100) / 100,
        r: i % 5 === 0 ? 2 : 1.1,
        a: 0.35 + (i % 7) * 0.09,
      });
    }

    // Generate intake streamlines
    this.streamlines = [];
    for (let i = 0; i < 16; i++) {
      this.streamlines.push({
        x: (i / 16) * 260,
        yOffset: ((i % 7) - 3) * 22,
        speed: 190 + (i % 4) * 55,
        length: 34 + (i % 3) * 18,
      });
    }

    this.bgImage = this.add.image(0, 0, 'test_bay').setOrigin(0.5, 0.5).setDepth(0);
    this.atmosphereOverlay = this.add
      .rectangle(0, 0, 1280, 720, 0x0b1a2e, 0.32)
      .setOrigin(0, 0)
      .setDepth(1);

    this.starGraphics = this.add.graphics().setDepth(2);
    this.gridGraphics = this.add.graphics().setDepth(3);
    this.rigGraphics = this.add.graphics().setDepth(4);
    this.airflowGraphics = this.add.graphics().setDepth(5);
    this.plumeGraphics = this.add.graphics().setDepth(7).setBlendMode(Phaser.BlendModes.ADD);
    this.dropZoneGraphics = this.add.graphics().setDepth(12);

    this.rigLabelText = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#38E8FF',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(13)
      .setAlpha(0.85);

    this.layoutScene();
    this.rebuildEngineSprites();

    this.resizeHandler = () => {
      this.layoutScene();
      this.rebuildEngineSprites();
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });
  }

  public setTitlePreview(active: boolean): void {
    this.isTitlePreview = active;
  }

  public syncSimulationState(params: {
    regime: RegimeId;
    coreId: CoreId | null;
    nozzleId: NozzleId | null;
    expansionRatio: number;
    isFiring: boolean;
    burnProgress: number;
    telemetry: TelemetrySnapshot;
  }): void {
    const partsChanged =
      this.currentCoreId !== params.coreId || this.currentNozzleId !== params.nozzleId;
    this.currentRegime = params.regime;
    this.currentCoreId = params.coreId;
    this.currentNozzleId = params.nozzleId;
    this.currentRatio = params.expansionRatio;
    this.isFiring = params.isFiring;
    this.burnProgress = params.burnProgress;
    this.telemetry = params.telemetry;

    if (partsChanged && this.scene.isActive()) {
      this.rebuildEngineSprites();
    } else if (this.scene.isActive()) {
      this.updateNozzleFlareScale();
    }
  }

  public setDragHighlight(kind: 'core' | 'nozzle' | null): void {
    this.dragHighlight = kind;
  }

  public getRigDropBounds(): { x: number; y: number; w: number; h: number } {
    const w = this.scale.width;
    const h = this.scale.height;
    return {
      x: w * 0.06,
      y: h * 0.14,
      w: w * 0.88,
      h: h * 0.62,
    };
  }

  public stepSimulation(dt: number): void {
    this.simTime += dt;
    this.updateEffects(dt);
    this.drawDynamicLayers();
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
  }

  private layoutScene(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const isPortrait = h > w * 1.1;

    // Cover background cleanly
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
    this.atmosphereOverlay.setSize(w, h);

    // Compute engine test rig centerline & responsive scale
    this.rigAxisY = isPortrait ? h * 0.41 : h * 0.46;
    this.rigScale = Phaser.Math.Clamp(Math.min(w / 1180, h / 680), 0.44, 1.15);
    this.coreAttachX = isPortrait ? w * 0.24 : w * 0.24;
    this.nozzleAttachX = this.coreAttachX + 205 * this.rigScale;
  }

  private rebuildEngineSprites(): void {
    if (this.coreSprite) {
      this.coreSprite.destroy();
      this.coreSprite = null;
    }
    if (this.nozzleSprite) {
      this.nozzleSprite.destroy();
      this.nozzleSprite = null;
    }

    const coreDisplayW = 240 * this.rigScale;

    if (this.currentCoreId) {
      const spec = CORE_SPECS[this.currentCoreId];
      const tex = this.textures.get(spec.spriteKey).getSourceImage() as HTMLImageElement;
      const scale = coreDisplayW / (tex.width || 512);
      const originX = spec.attachRightNorm;

      this.coreSprite = this.add
        .image(this.nozzleAttachX, this.rigAxisY, spec.spriteKey)
        .setFlipX(spec.flipX)
        .setOrigin(originX, spec.centerYNorm)
        .setScale(scale)
        .setDepth(8);
    }

    if (this.currentNozzleId) {
      const nSpec = NOZZLE_SPECS[this.currentNozzleId];
      this.nozzleSprite = this.add
        .image(this.nozzleAttachX - 4 * this.rigScale, this.rigAxisY, nSpec.spriteKey)
        .setOrigin(nSpec.attachLeftNorm, nSpec.centerYNorm)
        .setDepth(9);
      this.updateNozzleFlareScale();
    } else {
      this.nozzleExitX = this.nozzleAttachX + 20 * this.rigScale;
      this.nozzleExitHalfH = 24 * this.rigScale;
    }
  }

  private updateNozzleFlareScale(): void {
    if (!this.nozzleSprite || !this.currentNozzleId) return;
    const nSpec = NOZZLE_SPECS[this.currentNozzleId];
    const tex = this.textures.get(nSpec.spriteKey).getSourceImage() as HTMLImageElement;
    const texW = tex.width || 256;

    // Base uniform scale by nozzle family
    const targetNozzleW =
      this.currentNozzleId === 'vacuum'
        ? 235 * this.rigScale
        : this.currentNozzleId === 'medium'
        ? 148 * this.rigScale
        : 122 * this.rigScale;
    const baseScale = targetNozzleW / texW;

    // Smoothly morph vertical flare with expansion ratio slider
    const ratioNorm = Phaser.Math.Clamp((this.currentRatio - nSpec.defaultRatio) / 36, -0.32, 0.42);
    const scaleX = baseScale * (1 + ratioNorm * 0.25);
    const scaleY = baseScale * (1 + ratioNorm * 0.55);

    this.nozzleSprite.setScale(scaleX, scaleY);
    this.nozzleSprite.setPosition(this.nozzleAttachX - 4 * this.rigScale, this.rigAxisY);

    const spanNorm = nSpec.exitRightNorm - nSpec.attachLeftNorm;
    this.nozzleExitX = this.nozzleSprite.x + texW * spanNorm * scaleX;
    this.nozzleExitHalfH =
      (this.currentNozzleId === 'vacuum'
        ? 58
        : this.currentNozzleId === 'medium'
        ? 38
        : 26) *
      this.rigScale *
      (1 + ratioNorm * 0.48);
  }

  private updateEffects(dt: number): void {
    const activePlume = this.isTitlePreview || this.isFiring;
    const mode = this.isTitlePreview ? 'over_expanded' : this.telemetry?.plumeMode ?? 'idle';
    const stutter = this.isTitlePreview ? 0 : this.telemetry?.stutterIntensity ?? 0;

    // Update intake airflow streamlines
    const needsAir = this.currentCoreId ? CORE_SPECS[this.currentCoreId].needsAir : true;
    const pa = REGIME_SPECS[this.currentRegime].ambientPressureAtm;
    const airSpeedMult = activePlume ? 2.4 : 0.75;
    if (needsAir && pa > 0.01) {
      for (const s of this.streamlines) {
        s.x += s.speed * airSpeedMult * dt;
        if (s.x > 260) {
          s.x -= 260;
        }
      }
    }

    // Spawn sparks during firing
    if (activePlume && mode !== 'flameout' && this.currentCoreId && this.currentNozzleId) {
      const spawnCount = stutter > 0.3 ? 5 : 2;
      const coreSpec = CORE_SPECS[this.currentCoreId];
      for (let i = 0; i < spawnCount; i++) {
        if (this.sparks.length < 90) {
          const speed = (480 + Math.random() * 440) * this.rigScale;
          const spread =
            mode === 'under_expanded'
              ? 130
              : mode === 'severe_over_expanded'
              ? 160
              : 40;
          this.sparks.push({
            x: this.nozzleExitX + Math.random() * 14,
            y: this.rigAxisY + (Math.random() - 0.5) * this.nozzleExitHalfH * 1.1,
            vx: speed,
            vy: (Math.random() - 0.5) * spread * this.rigScale,
            life: 0,
            maxLife: 0.25 + Math.random() * 0.32,
            size: 1.8 + Math.random() * 2.4,
            color: stutter > 0.4 && i % 2 === 0 ? 0xff5a6e : coreSpec.coreColor,
          });
        }
      }
    }

    // Advance sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life >= p.maxLife) {
        this.sparks.splice(i, 1);
      }
    }

    // Apply dramatic engine stutter vibration & camera shake on severe over-expansion
    if (this.isFiring && stutter > 0.25) {
      const shakeAmt = stutter * 7 * this.rigScale;
      const jx = (Math.random() - 0.5) * shakeAmt;
      const jy = (Math.random() - 0.5) * shakeAmt;
      if (this.coreSprite) {
        this.coreSprite.setPosition(this.nozzleAttachX + jx, this.rigAxisY + jy);
      }
      if (this.nozzleSprite) {
        this.nozzleSprite.setPosition(
          this.nozzleAttachX - 4 * this.rigScale + jx * 1.3,
          this.rigAxisY + jy * 1.3
        );
      }
      this.cameras.main.setScroll(jx * 0.7, jy * 0.7);
    } else if (this.isFiring && mode !== 'flameout') {
      // Subtle high-frequency supersonic hum tremor
      const hum = Math.sin(this.simTime * 55) * 1.2 * this.rigScale;
      if (this.coreSprite) {
        this.coreSprite.setPosition(this.nozzleAttachX, this.rigAxisY + hum * 0.5);
      }
      if (this.nozzleSprite) {
        this.nozzleSprite.setPosition(this.nozzleAttachX - 4 * this.rigScale, this.rigAxisY + hum * 0.5);
      }
      this.cameras.main.setScroll(0, 0);
    } else {
      if (this.coreSprite) {
        this.coreSprite.setPosition(this.nozzleAttachX, this.rigAxisY);
      }
      if (this.nozzleSprite) {
        this.nozzleSprite.setPosition(this.nozzleAttachX - 4 * this.rigScale, this.rigAxisY);
      }
      this.cameras.main.setScroll(0, 0);
    }
  }

  private drawDynamicLayers(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const regime = REGIME_SPECS[this.currentRegime];

    // 1. Atmosphere tint & starfield
    const overlayAlpha =
      this.currentRegime === 'vacuum' ? 0.68 : this.currentRegime === 'high_altitude' ? 0.45 : 0.25;
    this.atmosphereOverlay.setFillStyle(regime.skyTint, overlayAlpha);

    this.starGraphics.clear();
    if (this.currentRegime === 'vacuum' || this.currentRegime === 'high_altitude') {
      const starMult = this.currentRegime === 'vacuum' ? 1.0 : 0.42;
      for (const st of this.stars) {
        const twinkle = 0.75 + 0.25 * Math.sin(this.simTime * 2.2 + st.xNorm * 20);
        this.starGraphics.fillStyle(0xd6f4ff, st.a * starMult * twinkle);
        this.starGraphics.fillCircle(st.xNorm * w, st.yNorm * h * 0.78, st.r);
      }
    }

    // 2. Crisp dark-blueprint measurement grid & thrust centerline
    this.gridGraphics.clear();
    const gridStep = Math.round(48 * Math.max(0.75, this.rigScale));
    this.gridGraphics.lineStyle(1, 0x38e8ff, 0.075);
    for (let x = 0; x < w; x += gridStep) {
      this.gridGraphics.lineBetween(x, 0, x, h);
    }
    for (let y = 0; y < h; y += gridStep) {
      this.gridGraphics.lineBetween(0, y, w, y);
    }
    // Thrust axis dashed blueprint line
    this.gridGraphics.lineStyle(1.2, 0x38e8ff, 0.26);
    for (let x = 20; x < w - 20; x += 26) {
      this.gridGraphics.lineBetween(x, this.rigAxisY, x + 14, this.rigAxisY);
    }

    // 3. Test Rig Stanchion & Mounting Clamp
    this.rigGraphics.clear();
    const mountTopY = this.rigAxisY - 120 * this.rigScale;
    const clampX = this.nozzleAttachX - 115 * this.rigScale;
    // Vertical load-cell strut
    this.rigGraphics.fillStyle(0x132238, 0.95);
    this.rigGraphics.lineStyle(1.5, 0x38e8ff, 0.55);
    this.rigGraphics.fillRect(clampX - 18 * this.rigScale, mountTopY, 36 * this.rigScale, 95 * this.rigScale);
    this.rigGraphics.strokeRect(clampX - 18 * this.rigScale, mountTopY, 36 * this.rigScale, 95 * this.rigScale);
    // Horizontal thrust-stand rail
    this.rigGraphics.fillRect(0, mountTopY - 16 * this.rigScale, clampX + 85 * this.rigScale, 16 * this.rigScale);
    this.rigGraphics.strokeRect(0, mountTopY - 16 * this.rigScale, clampX + 85 * this.rigScale, 16 * this.rigScale);

    // 4. Intake airflow streamlines (for air-breathing engines in atmosphere)
    this.airflowGraphics.clear();
    const needsAir = this.currentCoreId ? CORE_SPECS[this.currentCoreId].needsAir : false;
    if (needsAir && regime.ambientPressureAtm > 0.01 && this.currentCoreId) {
      const intakeX = this.nozzleAttachX - 220 * this.rigScale;
      const alpha = (this.isFiring ? 0.52 : 0.22) * Math.min(1, regime.ambientPressureAtm + 0.3);
      this.airflowGraphics.lineStyle(1.6, 0x38e8ff, alpha);
      for (const s of this.streamlines) {
        const sx = intakeX - (260 - s.x) * this.rigScale;
        const progress = s.x / 260;
        const sy = this.rigAxisY + s.yOffset * this.rigScale * (1 - progress * 0.45);
        this.airflowGraphics.lineBetween(sx, sy, sx + s.length * this.rigScale, sy);
      }
    }

    // 5. Drag-and-drop highlight target zones
    this.dropZoneGraphics.clear();
    if (this.dragHighlight) {
      const pulse = 0.55 + 0.35 * Math.sin(this.simTime * 7);
      const isCore = this.dragHighlight === 'core';
      const zx = isCore
        ? this.nozzleAttachX - 230 * this.rigScale
        : this.nozzleAttachX - 10 * this.rigScale;
      const zw = isCore ? 230 * this.rigScale : 190 * this.rigScale;
      const zh = 150 * this.rigScale;
      this.dropZoneGraphics.fillStyle(0x38e8ff, 0.14 * pulse);
      this.dropZoneGraphics.lineStyle(2.5, 0x38e8ff, pulse);
      this.dropZoneGraphics.fillRoundedRect(zx, this.rigAxisY - zh / 2, zw, zh, 12);
      this.dropZoneGraphics.strokeRoundedRect(zx, this.rigAxisY - zh / 2, zw, zh, 12);
      this.rigLabelText
        .setText(isCore ? 'DROP ENGINE CORE HERE' : 'DROP NOZZLE HERE')
        .setPosition(zx + zw / 2, this.rigAxisY - zh / 2 - 16)
        .setVisible(true);
    } else if (!this.currentCoreId || !this.currentNozzleId) {
      const zx = !this.currentCoreId
        ? this.nozzleAttachX - 220 * this.rigScale
        : this.nozzleAttachX;
      const zw = !this.currentCoreId ? 210 * this.rigScale : 165 * this.rigScale;
      const zh = 120 * this.rigScale;
      this.dropZoneGraphics.lineStyle(1.8, 0x38e8ff, 0.4);
      this.dropZoneGraphics.strokeRoundedRect(zx, this.rigAxisY - zh / 2, zw, zh, 10);
      this.rigLabelText
        .setText(!this.currentCoreId ? 'ENGINE CORE BAY' : 'NOZZLE FLANGE')
        .setPosition(zx + zw / 2, this.rigAxisY)
        .setVisible(true);
    } else {
      this.rigLabelText.setVisible(false);
    }

    // 6. Luminous Supersonic Exhaust Plume & Mach Shock Diamonds
    this.plumeGraphics.clear();
    if ((this.isTitlePreview || this.isFiring) && this.currentCoreId && this.currentNozzleId) {
      this.drawSupersonicPlume();
    }
  }

  private drawSupersonicPlume(): void {
    const core = CORE_SPECS[this.currentCoreId!];
    const mode = this.isTitlePreview ? 'over_expanded' : this.telemetry?.plumeMode ?? 'matched';
    const flare = this.isTitlePreview ? 0.78 : this.telemetry?.flareFactor ?? 1.0;
    const stutter = this.isTitlePreview ? 0 : this.telemetry?.stutterIntensity ?? 0;
    const diamondCount = this.isTitlePreview ? 5 : this.telemetry?.diamondCount ?? 3;

    const startX = this.nozzleExitX - 4 * this.rigScale;
    const y0 = this.rigAxisY;
    const baseHalfH = Math.max(16 * this.rigScale, this.nozzleExitHalfH * 0.88);
    const availableW = Math.max(180, this.scale.width - startX - 18);

    // Flameout in vacuum: cold sputtering smoke puff, no thrust plume
    if (mode === 'flameout') {
      const puffR = (28 + Math.sin(this.simTime * 14) * 8) * this.rigScale;
      this.plumeGraphics.fillStyle(0x557799, 0.35);
      this.plumeGraphics.fillCircle(startX + 26 * this.rigScale, y0, puffR);
      this.plumeGraphics.fillStyle(0xff5a6e, 0.28 + 0.15 * Math.sin(this.simTime * 22));
      this.plumeGraphics.fillCircle(startX + 8 * this.rigScale, y0, puffR * 0.55);
      return;
    }

    // Stutter flicker drop on severe over-expansion
    const sputterWave =
      stutter > 0.25 ? 0.62 + 0.38 * Math.sin(this.simTime * 42) * Math.cos(this.simTime * 19) : 1.0;
    const rampIn = this.isTitlePreview ? 1.0 : Math.min(1, this.burnProgress * 5.5 + 0.2);
    const plumeLen =
      availableW *
      (mode === 'matched' ? 0.92 : mode === 'under_expanded' ? 0.78 : 0.74) *
      rampIn *
      (0.92 + 0.08 * sputterWave);

    const segments = 28;
    const upperOuter: Array<{ x: number; y: number }> = [];
    const lowerOuter: Array<{ x: number; y: number }> = [];
    const upperInner: Array<{ x: number; y: number }> = [];
    const lowerInner: Array<{ x: number; y: number }> = [];

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const x = startX + t * plumeLen;
      let halfH = baseHalfH;

      const tailTaper = Math.pow(Math.max(0, 1 - Math.max(0, (t - 0.72) / 0.28)), 0.7);

      if (mode === 'matched') {
        // Sleek collimated jet tapering smoothly at tail
        halfH = baseHalfH * (1.0 - t * 0.26 + 0.04 * Math.sin(t * 14 - this.simTime * 26)) * tailTaper;
      } else if (mode === 'under_expanded') {
        // Balloons out dramatically right after nozzle exit, feathers at tail
        const balloon = 1 + (flare - 1) * Math.sin(Math.min(1, t * 2.1) * Math.PI * 0.55);
        halfH = baseHalfH * balloon * (1 - t * 0.16) * tailTaper;
      } else {
        // Over-expanded: pinched sinusoidal shock cells tapering cleanly!
        const pinch = Math.abs(Math.cos(t * Math.PI * diamondCount));
        const envelope = 0.54 + 0.46 * pinch;
        halfH = baseHalfH * flare * envelope * (1 - t * 0.2) * tailTaper;
      }

      const jitter =
        stutter > 0.25 ? Math.sin(this.simTime * 55 + i * 1.4) * stutter * 10 * this.rigScale : 0;

      upperOuter.push({ x, y: y0 - halfH + jitter });
      lowerOuter.push({ x, y: y0 + halfH + jitter });
      upperInner.push({ x, y: y0 - halfH * 0.52 + jitter * 0.6 });
      lowerInner.push({ x, y: y0 + halfH * 0.52 + jitter * 0.6 });
    }

    // Outer luminous glow plume
    const outerColor =
      mode === 'severe_over_expanded'
        ? 0xff5a45
        : this.currentRegime === 'vacuum'
        ? 0xa86bff
        : core.plumeColor;

    this.fillPlumePolygon(upperOuter, lowerOuter, outerColor, 0.28 * sputterWave);
    this.fillPlumePolygon(upperOuter, lowerOuter, 0xff9d3b, 0.22 * sputterWave);
    this.fillPlumePolygon(upperInner, lowerInner, core.coreColor, 0.62 * sputterWave);

    // Draw luminous Mach shock diamonds!
    if (diamondCount > 0) {
      const cellLen = plumeLen / (diamondCount + 0.6);
      const isStrongDiamonds = mode === 'over_expanded' || mode === 'severe_over_expanded';
      const diamondAlpha = isStrongDiamonds ? 0.92 : 0.42;

      for (let d = 0; d < diamondCount; d++) {
        const cx = startX + (d + 0.55) * cellLen;
        const fade = Math.max(0.2, 1 - d / (diamondCount + 0.8));
        const pulse = 0.9 + 0.1 * Math.sin(this.simTime * 34 - d * 1.3);
        const rx = cellLen * (isStrongDiamonds ? 0.38 : 0.28) * pulse;
        const ry = baseHalfH * (isStrongDiamonds ? 0.44 : 0.24) * fade * pulse;

        // Outer amber/violet diamond halo
        this.plumeGraphics.fillStyle(
          this.currentCoreId === 'rocket' ? 0xd29bff : 0xffb347,
          diamondAlpha * 0.55 * fade * sputterWave
        );
        this.drawDiamond(cx, y0, rx * 1.25, ry * 1.25);

        // White-hot Mach shock core
        this.plumeGraphics.fillStyle(0xffffff, diamondAlpha * fade * sputterWave);
        this.drawDiamond(cx, y0, rx * 0.72, ry * 0.58);
      }
    }

    // Backpressure shockwave rings slamming backward on severe over-expansion
    if (stutter > 0.3) {
      const ringPhase = (this.simTime * 4.5) % 1;
      const rx = startX + (1 - ringPhase) * 95 * this.rigScale;
      this.plumeGraphics.lineStyle(3, 0xff5a6e, (1 - ringPhase) * 0.85);
      this.plumeGraphics.strokeEllipse(
        rx,
        y0,
        18 * this.rigScale,
        baseHalfH * (1.25 + ringPhase * 0.6)
      );
    }

    // Exhaust sparks
    for (const p of this.sparks) {
      const a = 1 - p.life / p.maxLife;
      this.plumeGraphics.fillStyle(p.color, a * 0.85);
      this.plumeGraphics.fillCircle(p.x, p.y, p.size);
    }
  }

  private fillPlumePolygon(
    upper: Array<{ x: number; y: number }>,
    lower: Array<{ x: number; y: number }>,
    color: number,
    alpha: number
  ): void {
    this.plumeGraphics.fillStyle(color, alpha);
    this.plumeGraphics.beginPath();
    this.plumeGraphics.moveTo(upper[0].x, upper[0].y);
    for (let i = 1; i < upper.length; i++) {
      this.plumeGraphics.lineTo(upper[i].x, upper[i].y);
    }
    for (let i = lower.length - 1; i >= 0; i--) {
      this.plumeGraphics.lineTo(lower[i].x, lower[i].y);
    }
    this.plumeGraphics.closePath();
    this.plumeGraphics.fillPath();
  }

  private drawDiamond(cx: number, cy: number, rx: number, ry: number): void {
    this.plumeGraphics.beginPath();
    this.plumeGraphics.moveTo(cx - rx, cy);
    this.plumeGraphics.lineTo(cx, cy - ry);
    this.plumeGraphics.lineTo(cx + rx, cy);
    this.plumeGraphics.lineTo(cx, cy + ry);
    this.plumeGraphics.closePath();
    this.plumeGraphics.fillPath();
  }
}
