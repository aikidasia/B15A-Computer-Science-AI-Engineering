import { PRODUCT_AUDITS } from '../data/products';
import type { AuditControlsState, AuditId, AuditResult, StageId } from '../types';

const STAGE_ORDER: StageId[] = ['extraction', 'manufacturing', 'shipping', 'use', 'eol'];

const STAGE_META: Record<
  StageId,
  { num: string; label: string; color: string; activeColor: string; darkColor: string }
> = {
  extraction: {
    num: '1',
    label: 'Extract',
    color: '#CBE4D5',
    activeColor: '#6BB88F',
    darkColor: '#2D6B4B',
  },
  manufacturing: {
    num: '2',
    label: 'Factory',
    color: '#FBE5C8',
    activeColor: '#E59F4E',
    darkColor: '#8B5416',
  },
  shipping: {
    num: '3',
    label: 'Ship',
    color: '#CFE6F7',
    activeColor: '#5B9FD4',
    darkColor: '#245B87',
  },
  use: {
    num: '4',
    label: 'Reuse',
    color: '#E3D8F5',
    activeColor: '#8E73CC',
    darkColor: '#4E3785',
  },
  eol: {
    num: '5',
    label: 'Cycle',
    color: '#CBECE6',
    activeColor: '#3FA89A',
    darkColor: '#1E635A',
  },
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
}

interface WheelGeom {
  cx: number;
  cy: number;
  innerR: number;
  baseOuterR: number;
  maxExtraR: number;
}

interface ScaleGeom {
  cx: number;
  baseY: number;
  beamY: number;
  halfBeam: number;
  rightPanX: number;
  rightPanY: number;
  panR: number;
}

export class LabCanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sprites = new Map<string, HTMLImageElement>();
  private backdrop: HTMLImageElement | null = null;

  private width = 640;
  private height = 420;
  private dpr = 1;

  private auditId: AuditId = 'bags';
  private activeStage: StageId = 'extraction';
  private hoveredStage: StageId | null = null;
  private controls!: AuditControlsState;
  private result!: AuditResult;

  // Animated state
  private elapsed = 0;
  private beamAngle = 0;
  private beamVel = 0;
  private animatedShares: Record<StageId, number> = {
    extraction: 0.25,
    manufacturing: 0.3,
    shipping: 0.15,
    use: 0.15,
    eol: 0.15,
  };
  private particles: Particle[] = [];

  private wheelGeom: WheelGeom = { cx: 180, cy: 200, innerR: 48, baseOuterR: 100, maxExtraR: 26 };
  private scaleGeom: ScaleGeom = {
    cx: 480,
    baseY: 320,
    beamY: 185,
    halfBeam: 105,
    rightPanX: 585,
    rightPanY: 230,
    panR: 48,
  };

  private onStageClick: (stage: StageId) => void;
  private onCompareToggle: () => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerLeave: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    onStageClick: (stage: StageId) => void,
    onCompareToggle: () => void,
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context');
    this.ctx = ctx;
    this.onStageClick = onStageClick;
    this.onCompareToggle = onCompareToggle;

    this.boundPointerDown = (e) => this.handlePointerDown(e);
    this.boundPointerMove = (e) => this.handlePointerMove(e);
    this.boundPointerLeave = () => {
      this.hoveredStage = null;
      this.canvas.style.cursor = 'default';
    };

    this.canvas.addEventListener('pointerdown', this.boundPointerDown);
    this.canvas.addEventListener('pointermove', this.boundPointerMove);
    this.canvas.addEventListener('pointerleave', this.boundPointerLeave);

    this.preloadImages();
  }

  private preloadImages(): void {
    const bg = new Image();
    bg.src = 'assets/backgrounds/lab_backdrop.png';
    bg.onload = () => {
      this.backdrop = bg;
    };

    const paths = new Set<string>();
    for (const audit of Object.values(PRODUCT_AUDITS)) {
      paths.add(audit.hero.spritePath);
      audit.alternatives.forEach((a) => paths.add(a.spritePath));
    }
    paths.forEach((path) => {
      const img = new Image();
      img.src = path;
      this.sprites.set(path, img);
    });
  }

  setData(auditId: AuditId, activeStage: StageId, controls: AuditControlsState, result: AuditResult): void {
    this.auditId = auditId;
    this.activeStage = activeStage;
    this.controls = controls;
    this.result = result;
  }

  burstConfetti(origin: 'scale' | 'wheel' = 'scale'): void {
    const ox = origin === 'scale' ? this.scaleGeom.cx : this.wheelGeom.cx;
    const oy = origin === 'scale' ? this.scaleGeom.beamY - 10 : this.wheelGeom.cy;
    const colors = ['#59A97E', '#5B9FD4', '#F0B651', '#9577D1', '#48B5A3', '#E87A6F'];
    for (let i = 0; i < 34; i++) {
      const angle = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.35;
      const speed = 75 + Math.random() * 140;
      this.particles.push({
        x: ox + (Math.random() - 0.5) * 30,
        y: oy + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 65,
        size: 5 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 1.1 + Math.random() * 0.6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
      });
    }
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.computeLayout();
  }

  private computeLayout(): void {
    const w = this.width;
    const h = this.height;
    const stacked = w < 520 && h > w * 0.95;

    if (stacked) {
      const wheelAreaH = h * 0.48;
      const rScale = Math.min(w * 0.36, wheelAreaH * 0.41);
      this.wheelGeom = {
        cx: w * 0.5,
        cy: wheelAreaH * 0.52,
        innerR: Math.max(30, rScale * 0.46),
        baseOuterR: Math.max(58, rScale * 0.86),
        maxExtraR: Math.max(12, rScale * 0.22),
      };

      const scaleTop = wheelAreaH + 8;
      const scaleH = h - scaleTop;
      const halfBeam = Math.min(w * 0.31, 110);
      this.scaleGeom = {
        cx: w * 0.5,
        baseY: scaleTop + scaleH * 0.86,
        beamY: scaleTop + scaleH * 0.34,
        halfBeam,
        rightPanX: w * 0.5 + halfBeam,
        rightPanY: scaleTop + scaleH * 0.56,
        panR: Math.max(30, halfBeam * 0.42),
      };
    } else {
      const leftW = w * 0.45;
      const rScale = Math.min(leftW * 0.39, h * 0.33);
      this.wheelGeom = {
        cx: leftW * 0.52,
        cy: h * 0.49,
        innerR: Math.max(28, rScale * 0.46),
        baseOuterR: Math.max(54, rScale * 0.86),
        maxExtraR: Math.max(10, rScale * 0.22),
      };

      const rightCenterX = leftW + (w - leftW) * 0.52;
      const halfBeam = Math.min((w - leftW) * 0.33, h * 0.31, 122);
      this.scaleGeom = {
        cx: rightCenterX,
        baseY: h * 0.77,
        beamY: h * 0.39,
        halfBeam,
        rightPanX: rightCenterX + halfBeam,
        rightPanY: h * 0.54,
        panR: Math.max(26, halfBeam * 0.4),
      };
    }
  }

  private getStageAtPoint(x: number, y: number): StageId | null {
    const dx = x - this.wheelGeom.cx;
    const dy = y - this.wheelGeom.cy;
    const dist = Math.hypot(dx, dy);
    if (dist < this.wheelGeom.innerR * 0.85 || dist > this.wheelGeom.baseOuterR + this.wheelGeom.maxExtraR + 28) {
      return null;
    }
    let angle = Math.atan2(dy, dx) + Math.PI / 2;
    if (angle < 0) angle += Math.PI * 2;
    const idx = Math.floor((angle / (Math.PI * 2)) * 5) % 5;
    return STAGE_ORDER[idx] ?? null;
  }

  private isOverRightPan(x: number, y: number): boolean {
    const dx = x - this.scaleGeom.rightPanX;
    const dy = y - this.scaleGeom.rightPanY;
    return Math.hypot(dx, dy) <= this.scaleGeom.panR * 1.35;
  }

  private toLocal(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  private handlePointerMove(e: PointerEvent): void {
    const { x, y } = this.toLocal(e);
    const stage = this.getStageAtPoint(x, y);
    this.hoveredStage = stage;
    const overPan = this.isOverRightPan(x, y);
    this.canvas.style.cursor = stage || overPan ? 'pointer' : 'default';
  }

  private handlePointerDown(e: PointerEvent): void {
    const { x, y } = this.toLocal(e);
    const stage = this.getStageAtPoint(x, y);
    if (stage) {
      this.onStageClick(stage);
      return;
    }
    if (this.isOverRightPan(x, y)) {
      this.onCompareToggle();
    }
  }

  step(dt: number): void {
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    this.elapsed += clampedDt;

    if (this.result) {
      // Smoothly animate wheel wedge shares
      for (const stage of STAGE_ORDER) {
        const target = this.result.stageShares[stage];
        this.animatedShares[stage] += (target - this.animatedShares[stage]) * Math.min(1, clampedDt * 8);
      }

      // Spring-damper physics for the Balance Scale Fulcrum
      // Positive angle = right pan lower (hero is lighter/greener -> hero rises!)
      // Negative angle = left pan lower (hero is heavier/worse impact -> hero sinks!)
      const altIdx = this.controls.compareIndex;
      const diff = this.result.altImpactIndices[altIdx] - this.result.heroImpactIndex;
      const targetAngle = Math.max(-0.29, Math.min(0.29, diff * 0.28));

      const stiffness = 42;
      const damping = 7.5;
      const force = (targetAngle - this.beamAngle) * stiffness - this.beamVel * damping;
      this.beamVel += force * clampedDt;
      this.beamAngle += this.beamVel * clampedDt;
    }

    // Update confetti particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += clampedDt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 260 * clampedDt;
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.rot += p.vrot * clampedDt;
    }
  }

  render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.width, this.height);

    // Draw subtle drafting backdrop
    if (this.backdrop && this.backdrop.complete) {
      const imgAspect = this.backdrop.width / this.backdrop.height;
      const viewAspect = this.width / this.height;
      let drawW = this.width;
      let drawH = this.height;
      let dx = 0;
      let dy = 0;
      if (viewAspect > imgAspect) {
        drawH = this.width / imgAspect;
        dy = (this.height - drawH) * 0.5;
      } else {
        drawW = this.height * imgAspect;
        dx = (this.width - drawW) * 0.5;
      }
      ctx.globalAlpha = 0.72;
      ctx.drawImage(this.backdrop, dx, dy, drawW, drawH);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = '#FAF7F0';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    if (this.result && this.controls) {
      this.drawLifecycleWheel(ctx);
      this.drawBalanceScale(ctx);
      this.drawParticles(ctx);
    }

    ctx.restore();
  }

  private drawLifecycleWheel(ctx: CanvasRenderingContext2D): void {
    const { cx, cy, innerR, baseOuterR, maxExtraR } = this.wheelGeom;
    const spec = PRODUCT_AUDITS[this.auditId];
    const isCircular = this.controls.eolMode === 'modular';

    // Section header above wheel
    ctx.save();
    ctx.font = '700 13px "Varela Round", sans-serif';
    ctx.fillStyle = '#3B5246';
    ctx.textAlign = 'center';
    ctx.fillText('5-STAGE LIFECYCLE WHEEL', cx, Math.max(18, cy - baseOuterR - maxExtraR - 14));
    ctx.restore();

    // Outer circular flow ring (glows emerald when Cradle-to-Cradle is active)
    const flowR = baseOuterR + maxExtraR + 10;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, flowR, 0, Math.PI * 2);
    ctx.strokeStyle = isCircular ? 'rgba(63, 168, 154, 0.45)' : 'rgba(130, 155, 142, 0.25)';
    ctx.lineWidth = isCircular ? 4 : 2;
    ctx.setLineDash(isCircular ? [] : [5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Animated beads flowing clockwise along lifecycle ring
    const beadCount = isCircular ? 8 : 5;
    for (let i = 0; i < beadCount; i++) {
      const a = this.elapsed * (isCircular ? 0.75 : 0.4) + (i * Math.PI * 2) / beadCount;
      const bx = cx + Math.cos(a) * flowR;
      const by = cy + Math.sin(a) * flowR;
      ctx.beginPath();
      ctx.arc(bx, by, isCircular ? 4.2 : 3, 0, Math.PI * 2);
      ctx.fillStyle = isCircular ? '#3FA89A' : '#8BA99A';
      ctx.fill();
    }
    ctx.restore();

    // 5 Interactive Wedges
    const sliceAngle = (Math.PI * 2) / 5;
    const gap = 0.045;

    STAGE_ORDER.forEach((stage, i) => {
      const meta = STAGE_META[stage];
      const isSelected = stage === this.activeStage;
      const isHovered = stage === this.hoveredStage;
      const startA = -Math.PI / 2 + i * sliceAngle + gap;
      const endA = -Math.PI / 2 + (i + 1) * sliceAngle - gap;
      const midA = (startA + endA) * 0.5;

      const share = this.animatedShares[stage];
      const pulse = isSelected ? Math.sin(this.elapsed * 4.2) * 2.5 : 0;
      const outerR = baseOuterR + Math.min(1, share * 2.1) * maxExtraR + (isSelected ? 5 : isHovered ? 3 : 0) + pulse;

      // Water depletion alert highlight on Extraction wedge
      const isWarningWedge = stage === 'extraction' && this.result.waterDepletionWarning;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, startA, endA);
      ctx.arc(cx, cy, innerR + 4, endA, startA, true);
      ctx.closePath();

      if (isWarningWedge) {
        ctx.fillStyle = isSelected ? '#E0685E' : '#F4C5BF';
      } else {
        ctx.fillStyle = isSelected ? meta.activeColor : meta.color;
      }
      ctx.fill();

      ctx.lineWidth = isSelected ? 2.8 : 1.5;
      ctx.strokeStyle = isWarningWedge ? '#A9362E' : isSelected ? '#24322B' : '#587063';
      ctx.stroke();

      // Label inside wedge
      const labelR = (innerR + 4 + outerR) * 0.52;
      const lx = cx + Math.cos(midA) * labelR;
      const ly = cy + Math.sin(midA) * labelR;

      ctx.fillStyle = isSelected || isWarningWedge ? '#FFFFFF' : '#24322B';
      ctx.font = '700 12px "Varela Round", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${meta.num}. ${meta.label}`, lx, ly - 5);

      ctx.font = '700 10px "Varela Round", sans-serif';
      ctx.globalAlpha = 0.9;
      ctx.fillText(`${Math.round(share * 100)}%`, lx, ly + 8);
      ctx.restore();
    });

    // Center hub circle with Hero Product sprite & Grade
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = this.result.carbonZeroCertified ? '#3FA89A' : '#5C7769';
    ctx.stroke();

    const heroImg = this.sprites.get(spec.hero.spritePath);
    if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
      const spriteSize = innerR * 1.25;
      const aspect = heroImg.naturalWidth / heroImg.naturalHeight;
      const drawH = spriteSize;
      const drawW = spriteSize * aspect;
      ctx.drawImage(heroImg, cx - drawW * 0.5, cy - drawH * 0.56, drawW, drawH);
    }

    // Grade pill at bottom of hub
    const gradeBg =
      this.result.grade === 'A+'
        ? '#3FA89A'
        : this.result.grade === 'A'
          ? '#59A97E'
          : this.result.grade === 'B'
            ? '#E2A83B'
            : '#D95B52';
    this.drawPill(ctx, cx, cy + innerR - 4, 48, 20, gradeBg, '#FFFFFF', `${this.result.grade} · ${this.result.score}`);
    ctx.restore();
  }

  private drawBalanceScale(ctx: CanvasRenderingContext2D): void {
    const { cx, baseY, beamY, halfBeam, panR } = this.scaleGeom;
    const spec = PRODUCT_AUDITS[this.auditId];
    const alt = spec.alternatives[this.controls.compareIndex];
    const heroWins = this.result.beatsAlt[this.controls.compareIndex];

    // Section title
    ctx.save();
    ctx.font = '700 13px "Varela Round", sans-serif';
    ctx.fillStyle = '#3B5246';
    ctx.textAlign = 'center';
    ctx.fillText('FOOTPRINT BALANCE FULCRUM', cx, Math.max(18, beamY - 94));
    ctx.restore();

    // Base pedestal & vertical pillar
    ctx.save();
    ctx.fillStyle = '#E4D8C4';
    ctx.strokeStyle = '#4B5B53';
    ctx.lineWidth = 2;

    // Pedestal
    ctx.beginPath();
    ctx.roundRect(cx - 56, baseY - 12, 112, 16, 8);
    ctx.fill();
    ctx.stroke();

    // Pillar
    ctx.beginPath();
    ctx.roundRect(cx - 8, beamY, 16, baseY - beamY - 10, 6);
    ctx.fill();
    ctx.stroke();

    // Triangle fulcrum head
    ctx.beginPath();
    ctx.moveTo(cx, beamY - 16);
    ctx.lineTo(cx - 18, beamY + 12);
    ctx.lineTo(cx + 18, beamY + 12);
    ctx.closePath();
    ctx.fillStyle = heroWins ? '#6BB88F' : '#E2A83B';
    ctx.fill();
    ctx.stroke();

    // Beam endpoints rotated by spring angle
    const cos = Math.cos(this.beamAngle);
    const sin = Math.sin(this.beamAngle);
    const leftX = cx - cos * halfBeam;
    const leftY = beamY - sin * halfBeam;
    const rightX = cx + cos * halfBeam;
    const rightY = beamY + sin * halfBeam;

    // Save right pan position for click hit-testing
    this.scaleGeom.rightPanX = rightX;
    this.scaleGeom.rightPanY = rightY + 46;

    // Draw beam
    ctx.save();
    ctx.translate(cx, beamY);
    ctx.rotate(this.beamAngle);
    ctx.beginPath();
    ctx.roundRect(-halfBeam - 8, -5, (halfBeam + 8) * 2, 10, 5);
    ctx.fillStyle = heroWins ? '#4B9B73' : '#586E62';
    ctx.fill();
    ctx.strokeStyle = '#24322B';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Center pivot pin
    ctx.beginPath();
    ctx.arc(cx, beamY, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#FAF7F0';
    ctx.fill();
    ctx.stroke();

    // Draw Left Pan (Hero Product) & Right Pan (Alternative)
    const leftPanY = leftY + 52;
    const rightPanY = rightY + 52;

    this.drawScalePan(
      ctx,
      leftX,
      leftY,
      leftPanY,
      panR,
      spec.hero.spritePath,
      spec.hero.shortName,
      `${Math.round(this.result.co2PerUseKg * 1000)}g CO₂/use`,
      heroWins ? '#D7F1E2' : '#FCE5DC',
      heroWins ? '#2E7D55' : '#B84B3E',
      heroWins ? 'GREENER!' : 'HEAVIER',
    );

    this.drawScalePan(
      ctx,
      rightX,
      rightY,
      rightPanY,
      panR,
      alt.spritePath,
      alt.shortName,
      `${Math.round(alt.co2PerUseKg * 1000)}g CO₂/use`,
      '#E2EFF9',
      '#356D99',
      'TAP TO SWAP',
    );

    // Status verdict banner below pedestal
    const verdictText = this.result.beatsBoth
      ? '✓ Beats BOTH alternatives per use!'
      : heroWins
        ? `✓ Beats ${alt.shortName}! Check the other bag/cup too.`
        : `Need ${this.result.breakEvenReuses[this.controls.compareIndex]} reuses to break even vs ${alt.shortName}`;

    this.drawPill(
      ctx,
      cx,
      Math.min(this.height - 16, baseY + 24),
      Math.min(this.width * 0.48, 285),
      24,
      this.result.beatsBoth ? '#3FA89A' : heroWins ? '#59A97E' : '#F4E5C8',
      this.result.beatsBoth || heroWins ? '#FFFFFF' : '#5B4318',
      verdictText,
    );

    ctx.restore();
  }

  private drawScalePan(
    ctx: CanvasRenderingContext2D,
    anchorX: number,
    anchorY: number,
    panY: number,
    panR: number,
    spritePath: string,
    title: string,
    metric: string,
    bgTint: string,
    accentColor: string,
    tag: string,
  ): void {
    const bob = Math.sin(this.elapsed * 2.6 + anchorX * 0.02) * 2;
    const py = panY + bob;

    // Hanging strings
    ctx.save();
    ctx.strokeStyle = '#6B7E74';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY + 3);
    ctx.lineTo(anchorX - panR * 0.78, py);
    ctx.moveTo(anchorX, anchorY + 3);
    ctx.lineTo(anchorX + panR * 0.78, py);
    ctx.stroke();

    // Soft halo behind product
    ctx.beginPath();
    ctx.arc(anchorX, py - panR * 0.48, panR * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = bgTint;
    ctx.fill();

    // Product sprite resting on pan
    const img = this.sprites.get(spritePath);
    if (img && img.complete && img.naturalWidth > 0) {
      const targetH = panR * 1.38;
      const aspect = img.naturalWidth / img.naturalHeight;
      const drawH = targetH;
      const drawW = targetH * aspect;
      ctx.drawImage(img, anchorX - drawW * 0.5, py - drawH + 4, drawW, drawH);
    }

    // Pan tray arc
    ctx.beginPath();
    ctx.moveTo(anchorX - panR * 0.88, py);
    ctx.quadraticCurveTo(anchorX, py + 15, anchorX + panR * 0.88, py);
    ctx.closePath();
    ctx.fillStyle = '#E6DAC6';
    ctx.fill();
    ctx.strokeStyle = '#3E5047';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Tag pill above sprite
    this.drawPill(ctx, anchorX, py - panR * 1.48, 78, 17, accentColor, '#FFFFFF', tag);

    // Product name & CO2 readout below pan
    ctx.fillStyle = '#24322B';
    ctx.font = '700 12px "Varela Round", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, anchorX, py + 24);

    ctx.fillStyle = accentColor;
    ctx.font = '700 11px "Varela Round", sans-serif';
    ctx.fillText(metric, anchorX, py + 38);
    ctx.restore();
  }

  private drawPill(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    w: number,
    h: number,
    bg: string,
    fg: string,
    text: string,
  ): void {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cx - w * 0.5, cy - h * 0.5, w, h, h * 0.5);
    ctx.fillStyle = bg;
    ctx.fill();

    ctx.fillStyle = fg;
    ctx.font = '700 11px "Varela Round", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 0.5, w - 12);
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
      ctx.restore();
    }
  }

  dispose(): void {
    this.canvas.removeEventListener('pointerdown', this.boundPointerDown);
    this.canvas.removeEventListener('pointermove', this.boundPointerMove);
    this.canvas.removeEventListener('pointerleave', this.boundPointerLeave);
  }
}
