import { TUTORIAL_STEPS } from './content';
import { SCHEMATIC_H, SCHEMATIC_W, type DesalinationSimulation } from './simulation';

interface FloatingLabel {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SchematicHotspot {
  id: 'valve' | 'pump' | 'membrane' | 'erx';
  x: number;
  y: number;
  w: number;
  h: number;
}

export const HOTSPOTS: SchematicHotspot[] = [
  { id: 'valve', x: 165, y: 205, w: 92, h: 105 },
  { id: 'pump', x: 278, y: 192, w: 106, h: 128 },
  { id: 'membrane', x: 400, y: 170, w: 252, h: 185 },
  { id: 'erx', x: 455, y: 386, w: 140, h: 96 },
];

export class SchematicRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sim: DesalinationSimulation;
  private bgImg: HTMLImageElement | null = null;
  private bgLoaded = false;
  private floatingLabels: FloatingLabel[] = [];

  // Transform cache for pointer hit-testing
  private viewScale = 1;
  private viewOffsetX = 0;
  private viewOffsetY = 0;
  private cssW = 1000;
  private cssH = 540;

  constructor(canvas: HTMLCanvasElement, sim: DesalinationSimulation) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.sim = sim;

    const img = new Image();
    img.onload = () => {
      this.bgImg = img;
      this.bgLoaded = true;
    };
    img.src = 'assets/bg_lab.png';

    sim.events.on('floatingText', (x, y, text, color) => {
      this.floatingLabels.push({ x, y, text, color, life: 1.8, maxLife: 1.8 });
    });
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssW = rect.width;
    this.cssH = rect.height;
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Fit 1000x540 schematic cleanly inside canvas with generous padding
    const padX = 12;
    const padY = 10;
    const availW = Math.max(100, this.cssW - padX * 2);
    const availH = Math.max(100, this.cssH - padY * 2);
    this.viewScale = Math.min(availW / SCHEMATIC_W, availH / SCHEMATIC_H);
    this.viewOffsetX = (this.cssW - SCHEMATIC_W * this.viewScale) * 0.5;
    this.viewOffsetY = (this.cssH - SCHEMATIC_H * this.viewScale) * 0.5;
  }

  public hitTest(clientX: number, clientY: number): SchematicHotspot['id'] | null {
    const rect = this.canvas.getBoundingClientRect();
    const lx = (clientX - rect.left - this.viewOffsetX) / this.viewScale;
    const ly = (clientY - rect.top - this.viewOffsetY) / this.viewScale;
    for (const h of HOTSPOTS) {
      if (lx >= h.x && lx <= h.x + h.w && ly >= h.y && ly <= h.y + h.h) {
        return h.id;
      }
    }
    return null;
  }

  public render(dt: number): void {
    const ctx = this.ctx;
    const w = this.cssW;
    const h = this.cssH;

    // 1. Background fill + blueprint raster texture
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#071321');
    bgGrad.addColorStop(0.55, '#0b1e34');
    bgGrad.addColorStop(1, '#07111e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    if (this.bgLoaded && this.bgImg) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      // Cover canvas while preserving aspect ratio
      const imgAspect = this.bgImg.width / this.bgImg.height;
      const canvasAspect = w / h;
      let drawW = w;
      let drawH = h;
      let drawX = 0;
      let drawY = 0;
      if (canvasAspect > imgAspect) {
        drawH = w / imgAspect;
        drawY = (h - drawH) * 0.5;
      } else {
        drawW = h * imgAspect;
        drawX = (w - drawW) * 0.5;
      }
      ctx.drawImage(this.bgImg, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    // Transform into logical 1000x540 schematic space
    ctx.save();
    ctx.translate(this.viewOffsetX, this.viewOffsetY);
    ctx.scale(this.viewScale, this.viewScale);

    this.drawBlueprintFrame(ctx);
    this.drawPipes(ctx);
    this.drawParticles(ctx, 'pipes');
    this.drawSeawaterIntake(ctx);
    this.drawFeedValve(ctx);
    this.drawHighPressurePump(ctx);
    this.drawMembraneChamber(ctx);
    this.drawParticles(ctx, 'chambers');
    this.drawBalanceFulcrum(ctx);
    this.drawEnergyRecoveryUnit(ctx);
    this.drawCleanWaterTank(ctx);
    this.drawFlowIndicators(ctx);
    this.drawTutorialSpotlight(ctx);
    this.drawFloatingLabels(ctx, dt);

    ctx.restore();
  }

  private drawBlueprintFrame(ctx: CanvasRenderingContext2D): void {
    // Subtle schematic grid inside logical area
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 197, 255, 0.055)';
    ctx.lineWidth = 1;
    for (let x = 20; x < SCHEMATIC_W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, SCHEMATIC_H - 12);
      ctx.stroke();
    }
    for (let y = 20; y < SCHEMATIC_H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(SCHEMATIC_W - 12, y);
      ctx.stroke();
    }

    // Subtle corner brackets
    ctx.strokeStyle = 'rgba(148, 197, 255, 0.22)';
    ctx.lineWidth = 1.5;
    const corners: [number, number, number, number][] = [
      [14, 14, 1, 1],
      [SCHEMATIC_W - 14, 14, -1, 1],
      [14, SCHEMATIC_H - 14, 1, -1],
      [SCHEMATIC_W - 14, SCHEMATIC_H - 14, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * 18);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * 18, cy);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawPipeSegment(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    thickness: number,
    fluidColor: string,
  ): void {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer metallic silver casing
    ctx.strokeStyle = '#94a8be';
    ctx.lineWidth = thickness + 8;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Inner dark glass wall
    ctx.strokeStyle = '#0d2238';
    ctx.lineWidth = thickness + 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Fluid fill
    ctx.strokeStyle = fluidColor;
    ctx.lineWidth = thickness - 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Crisp specular glass highlight
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.24)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - thickness * 0.26);
    ctx.lineTo(x2, y2 - thickness * 0.26);
    ctx.stroke();
    ctx.restore();
  }

  private drawPipes(ctx: CanvasRenderingContext2D): void {
    const s = this.sim.state;
    const saltyColor = s.feedSalinity > 40 ? '#0f6a8a' : '#1684a8';
    const cleanColor = s.operatingMode === 'optimal' ? '#38bdf8' : '#269fd6';
    const brineColor = '#0c526e';

    // Main horizontal feed pipe: Intake (110) -> Valve (210) -> Pump (330) -> Membrane (410)
    this.drawPipeSegment(ctx, 108, 256, 408, 256, 22, saltyColor);

    // Clean permeate pipe: Membrane (642) -> Clean Water Tank (788)
    this.drawPipeSegment(ctx, 642, 256, 788, 256, 22, cleanColor);

    // Brine concentrate outlet down from feed side of membrane (460, 342) -> (460, 432) -> ERX (525, 432) -> Brine Drain (684, 432)
    this.drawPipeSegment(ctx, 460, 338, 460, 432, 18, brineColor);
    this.drawPipeSegment(ctx, 460, 432, 684, 432, 18, brineColor);

    // Energy Recovery feedback conduit: ERX (485, 432) -> left to (330, 432) -> up to Pump (330, 304)
    const erxActive = s.erxEnabled && s.feedValve > 5 && s.pumpPressure > 5;
    const erxPipeColor = erxActive ? '#0ea5e9' : '#1e3248';
    this.drawPipeSegment(ctx, 460, 432, 330, 432, 14, erxPipeColor);
    this.drawPipeSegment(ctx, 330, 432, 330, 304, 14, erxPipeColor);

    // Animated energy recovery pulses along the return loop when ERX is ON
    if (erxActive) {
      ctx.save();
      const pulseOffset = (this.sim.time * 110) % 44;
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 32]);
      ctx.lineDashOffset = pulseOffset;
      ctx.beginPath();
      ctx.moveTo(458, 432);
      ctx.lineTo(330, 432);
      ctx.lineTo(330, 308);
      ctx.stroke();
      ctx.restore();
    }

    // Brine outlet arrow label
    ctx.save();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('▶ BRINE', 698, 428);
    ctx.fillStyle = s.erxEnabled ? '#7dd3fc' : '#fbbf24';
    ctx.font = '400 10px "Space Mono", monospace';
    ctx.fillText(s.erxEnabled ? 'Low-P Out' : 'High-P Waste', 698, 443);
    ctx.restore();
  }

  private drawSeawaterIntake(ctx: CanvasRenderingContext2D): void {
    const s = this.sim.state;
    const x = 22;
    const y = 175;
    const w = 96;
    const h = 165;

    ctx.save();
    // Tank outer silver frame
    this.roundRect(ctx, x, y, w, h, 10);
    ctx.fillStyle = '#0c233a';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();

    // Animated seawater wave fill
    ctx.save();
    this.roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 7);
    ctx.clip();
    const waterTop = y + 34;
    const waterGrad = ctx.createLinearGradient(0, waterTop, 0, y + h);
    waterGrad.addColorStop(0, '#1e88ad');
    waterGrad.addColorStop(1, '#0b4a66');
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    for (let px = x; px <= x + w; px += 8) {
      const wy = waterTop + Math.sin(this.sim.time * 2.8 + px * 0.08) * 3.5;
      ctx.lineTo(px, wy);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // Salt dots inside intake
    ctx.fillStyle = '#fbbf24';
    const dotCount = Math.min(26, Math.round(s.feedSalinity * 0.5));
    for (let i = 0; i < dotCount; i++) {
      const dx = x + 12 + ((i * 31 + Math.floor(this.sim.time * 12)) % (w - 24));
      const dy = waterTop + 14 + ((i * 23) % (h - 56));
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Title & Salinity pill
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SEAWATER', x + w / 2, y - 22);
    ctx.fillText('INTAKE', x + w / 2, y - 8);

    const spikeActive = s.activeEvent?.type === 'salinity_spike';
    this.drawReadoutPill(
      ctx,
      x + w / 2,
      y + h + 22,
      `${s.feedSalinity.toFixed(1)} g/L`,
      spikeActive ? '#f59e0b' : '#38bdf8',
      spikeActive,
    );
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 10px "Chakra Petch", sans-serif';
    ctx.fillText('SALINITY', x + w / 2, y + h + 44);
    ctx.restore();
  }

  private drawFeedValve(ctx: CanvasRenderingContext2D): void {
    const s = this.sim.state;
    const cx = 212;
    const cy = 256;

    ctx.save();
    // Pipe flange collars
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(cx - 24, cy - 19, 8, 38);
    ctx.fillRect(cx + 16, cy - 19, 8, 38);

    // Valve body
    ctx.fillStyle = '#334e68';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.5;
    this.roundRect(ctx, cx - 18, cy - 16, 36, 32, 6);
    ctx.fill();
    ctx.stroke();

    // Stem going up to handwheel
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx - 4, cy - 42, 8, 26);

    // Rotating handwheel
    ctx.save();
    ctx.translate(cx, cy - 44);
    ctx.rotate(this.sim.valveAngle);
    const wheelColor = s.activeEvent?.type === 'valve_drop' ? '#f59e0b' : '#38bdf8';
    ctx.strokeStyle = wheelColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.stroke();
    // Spokes
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
      ctx.stroke();
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Label & % badge
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FEED VALVE', cx, cy - 72);

    this.drawReadoutPill(
      ctx,
      cx,
      cy + 36,
      `${s.feedValve}%`,
      s.feedValve >= 45 ? '#38bdf8' : '#f59e0b',
      s.activeEvent?.type === 'valve_drop',
    );
    ctx.restore();
  }

  private drawHighPressurePump(ctx: CanvasRenderingContext2D): void {
    const s = this.sim.state;
    const cx = 330;
    const cy = 256;
    const r = 34;

    ctx.save();
    // Glow ring if optimal
    if (s.operatingMode === 'optimal') {
      ctx.shadowColor = '#22c55e';
      ctx.shadowBlur = 18;
    } else if (s.operatingMode === 'over_pressure') {
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 16;
    }

    // Metallic brushed silver pump housing
    const housingGrad = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, r + 4);
    housingGrad.addColorStop(0, '#e2e8f0');
    housingGrad.addColorStop(0.55, '#94a3b8');
    housingGrad.addColorStop(1, '#475569');
    ctx.fillStyle = housingGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Inner turbine chamber
    ctx.fillStyle = '#0c233a';
    ctx.beginPath();
    ctx.arc(cx, cy, r - 6, 0, Math.PI * 2);
    ctx.fill();

    // Spinning impeller blades
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.sim.pumpAngle);
    ctx.strokeStyle = s.operatingMode === 'optimal' ? '#4ade80' : '#38bdf8';
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(
        Math.cos(a + 0.4) * 14,
        Math.sin(a + 0.4) * 14,
        Math.cos(a) * (r - 10),
        Math.sin(a) * (r - 10),
      );
      ctx.stroke();
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Analog Mini Pressure Gauge mounted on top of pump
    const gx = cx;
    const gy = cy - 66;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = s.operatingMode === 'optimal' ? '#4ade80' : '#cbd5e1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(gx, gy, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Threshold arc on mini gauge
    const threshAngle = Math.PI * 0.75 + (Math.min(80, s.effectiveThreshold) / 80) * Math.PI * 1.5;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gx, gy, 16, Math.PI * 0.75, threshAngle);
    ctx.stroke();

    // Optimal green arc
    const optEndAngle = Math.PI * 0.75 + (Math.min(80, s.effectiveThreshold + 22) / 80) * Math.PI * 1.5;
    ctx.strokeStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(gx, gy, 16, threshAngle, optEndAngle);
    ctx.stroke();

    // Needle
    const needleAngle = Math.PI * 0.75 + (Math.min(80, s.pumpPressure) / 80) * Math.PI * 1.5;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(needleAngle) * 14, gy + Math.sin(needleAngle) * 14);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HP PUMP', cx, gy - 30);

    const pillColor =
      s.operatingMode === 'optimal'
        ? '#4ade80'
        : s.operatingMode === 'over_pressure'
          ? '#f59e0b'
          : '#38bdf8';
    this.drawReadoutPill(ctx, cx, cy + 54, `${s.pumpPressure} bar`, pillColor, s.operatingMode === 'optimal');
    ctx.restore();
  }

  private drawMembraneChamber(ctx: CanvasRenderingContext2D): void {
    const s = this.sim.state;
    const x = 406;
    const y = 176;
    const w = 240;
    const h = 166;
    const midX = x + w / 2; // 526

    ctx.save();
    // Outer pressure vessel glow when optimal or fouled
    if (s.operatingMode === 'optimal') {
      ctx.shadowColor = '#22c55e';
      ctx.shadowBlur = 22;
    } else if (s.operatingMode === 'natural_osmosis' || s.operatingMode === 'fouled') {
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 18;
    }

    // Metallic pressure vessel outer shell
    this.roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 16);
    const frameGrad = ctx.createLinearGradient(x, y, x, y + h);
    frameGrad.addColorStop(0, '#e2e8f0');
    frameGrad.addColorStop(0.5, '#94a3b8');
    frameGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = frameGrad;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Inner glass chamber
    ctx.save();
    this.roundRect(ctx, x, y, w, h, 11);
    ctx.clip();

    // Left half: Salty Feed Water
    const leftGrad = ctx.createLinearGradient(x, y, midX, y);
    leftGrad.addColorStop(0, '#0d4e6d');
    leftGrad.addColorStop(1, '#126b8f');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(x, y, w / 2, h);

    // Right half: Pure Drinking Water (Permeate)
    const rightGrad = ctx.createLinearGradient(midX, y, x + w, y);
    rightGrad.addColorStop(0, '#1e90c9');
    rightGrad.addColorStop(1, '#38bdf8');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(midX, y, w / 2, h);

    // Backwash bright cyan pulse overlay
    if (s.backwashActive) {
      const pulse = 0.25 + 0.2 * Math.sin(this.sim.time * 16);
      ctx.fillStyle = `rgba(186, 230, 253, ${pulse})`;
      ctx.fillRect(x, y, w, h);
    }

    // Semi-Permeable Membrane barrier down the center (x = midX)
    const poreGap = 11;
    ctx.fillStyle = '#e2e8f0';
    for (let py = y + 4; py < y + h - 4; py += poreGap) {
      ctx.fillRect(midX - 4, py, 8, 5);
    }
    // Fine metallic membrane rails
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(midX - 5, y);
    ctx.lineTo(midX - 5, y + h);
    ctx.moveTo(midX + 5, y);
    ctx.lineTo(midX + 5, y + h);
    ctx.stroke();

    // Fouling mineral/biofilm buildup along the left (salty) face of the membrane!
    if (s.membraneFouling > 3) {
      const foulWidth = Math.min(26, (s.membraneFouling / 100) * 26);
      const foulGrad = ctx.createLinearGradient(midX - 5 - foulWidth, 0, midX - 5, 0);
      foulGrad.addColorStop(0, 'rgba(180, 130, 40, 0.05)');
      foulGrad.addColorStop(1, `rgba(217, 155, 38, ${0.35 + (s.membraneFouling / 100) * 0.55})`);
      ctx.fillStyle = foulGrad;
      ctx.fillRect(midX - 5 - foulWidth, y, foulWidth, h);

      // Little mineral crust bumps
      ctx.fillStyle = 'rgba(245, 190, 75, 0.72)';
      const lumps = Math.floor(s.membraneFouling / 8);
      for (let i = 0; i < lumps; i++) {
        const ly = y + 10 + ((i * 29) % (h - 20));
        const lr = 2.5 + (i % 3);
        ctx.beginPath();
        ctx.arc(midX - 6 - (i % 4) * 2, ly, lr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Chamber glass sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.fillRect(x, y, w, 24);
    ctx.restore();

    // Side labels inside top of chamber
    ctx.fillStyle = 'rgba(254, 243, 199, 0.92)';
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SALTY FEED', x + w * 0.25, y + 16);

    ctx.fillStyle = 'rgba(224, 242, 254, 0.95)';
    ctx.fillText('PURE WATER', x + w * 0.75, y + 16);

    // Bottom fouling gauge strip attached to chamber
    const barW = 136;
    const barX = midX - barW / 2;
    const barY = y + h + 14;
    ctx.fillStyle = '#0f172a';
    this.roundRect(ctx, barX, barY, barW, 14, 7);
    ctx.fill();
    ctx.strokeStyle = s.membraneFouling >= 55 ? '#f59e0b' : '#475569';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const fillW = Math.max(0, (s.membraneFouling / 100) * (barW - 4));
    ctx.fillStyle =
      s.membraneFouling >= 65 ? '#ef4444' : s.membraneFouling >= 45 ? '#f59e0b' : '#38bdf8';
    this.roundRect(ctx, barX + 2, barY + 2, fillW, 10, 5);
    ctx.fill();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 10px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`FOULING ${Math.round(s.membraneFouling)}%`, midX, barY + 28);

    ctx.restore();
  }

  private drawBalanceFulcrum(ctx: CanvasRenderingContext2D): void {
    // Osmotic Pressure vs Pump Pressure Balance Scale Fulcrum right above the Membrane Chamber!
    const s = this.sim.state;
    const cx = 526;
    const cy = 96;

    // Tilt angle: negative (left down) = Osmotic Pressure wins (Natural Osmosis);
    // positive (right down) = Pump Pressure wins (Reverse Osmosis)!
    const diff = s.pumpPressure - s.effectiveThreshold;
    const tiltRad = Math.max(-0.28, Math.min(0.28, (diff / 28) * 0.24));

    ctx.save();
    // Title
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OSMOTIC BALANCE FULCRUM', cx, 32);

    // Fulcrum base triangle
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - 14, cy + 26);
    ctx.lineTo(cx + 14, cy + 26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Status LED dot on fulcrum pivot
    const ledColor =
      s.operatingMode === 'optimal'
        ? '#4ade80'
        : s.operatingMode === 'natural_osmosis'
          ? '#f59e0b'
          : s.operatingMode === 'over_pressure'
            ? '#fb923c'
            : '#38bdf8';

    // Tilting beam
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tiltRad);

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-98, 0);
    ctx.lineTo(98, 0);
    ctx.stroke();

    // Left Pan: Osmotic Threshold (amber)
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    this.roundRect(ctx, -138, -32, 82, 26, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${s.effectiveThreshold.toFixed(1)} bar`, -97, -15);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 9px "Chakra Petch", sans-serif';
    ctx.fillText('OSMOTIC', -97, -38);

    // Right Pan: Pump Pressure (cyan/green)
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = ledColor;
    ctx.lineWidth = 2;
    this.roundRect(ctx, 56, -32, 82, 26, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ledColor;
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillText(`${s.pumpPressure} bar`, 97, -15);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 9px "Chakra Petch", sans-serif';
    ctx.fillText('PUMP', 97, -38);

    ctx.restore();

    // Pivot LED
    ctx.fillStyle = ledColor;
    ctx.shadowColor = ledColor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Mode pill below fulcrum
    let modeLabel = 'STANDBY';
    if (s.operatingMode === 'natural_osmosis') modeLabel = '◀ NATURAL OSMOSIS (PUSH HARDER!)';
    else if (s.operatingMode === 'optimal') modeLabel = '● OPTIMAL REVERSE OSMOSIS ▶';
    else if (s.operatingMode === 'over_pressure') modeLabel = '▲ OVER-PRESSURIZED (WASTING kWh)';
    else if (s.operatingMode === 'backwash') modeLabel = '↺ BACKWASH FLUSHING...';
    else if (s.operatingMode === 'fouled') modeLabel = '⚠ MEMBRANE FOULED — BACKWASH!';
    else if (s.operatingMode === 'sub_optimal') modeLabel = 'LOW DRIVING PRESSURE';

    ctx.fillStyle = ledColor;
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(modeLabel, cx, cy + 46);
    ctx.restore();
  }

  private drawEnergyRecoveryUnit(ctx: CanvasRenderingContext2D): void {
    const s = this.sim.state;
    const cx = 526;
    const cy = 432;
    const active = s.erxEnabled;

    ctx.save();
    if (active) {
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14;
    }

    // Metallic box housing
    this.roundRect(ctx, cx - 56, cy - 30, 112, 60, 12);
    ctx.fillStyle = active ? '#12314d' : '#1e293b';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = active ? '#38bdf8' : '#64748b';
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Spinning rotor wheel inside ERX
    ctx.save();
    ctx.translate(cx - 26, cy);
    ctx.rotate(this.sim.erxAngle);
    ctx.strokeStyle = active ? '#7dd3fc' : '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
      ctx.stroke();
    }
    ctx.restore();

    // Text readout inside ERX
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ERX LOOP', cx - 2, cy - 5);
    ctx.fillStyle = active ? '#4ade80' : '#f59e0b';
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillText(active ? 'ACTIVE' : 'BYPASS', cx - 2, cy + 12);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 10px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ENERGY RECOVERY PRESSURE EXCHANGER', cx, cy + 48);
    ctx.restore();
  }

  private drawCleanWaterTank(ctx: CanvasRenderingContext2D): void {
    const s = this.sim.state;
    const x = 786;
    const y = 132;
    const w = 186;
    const h = 248;
    const pct = Math.max(0, Math.min(1, s.totalYield / Math.max(1, s.targetYield)));

    ctx.save();
    if (s.operatingMode === 'optimal') {
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 16;
    }

    // Tank metallic frame
    this.roundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = '#081b2e';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Water fill clipped inside tank
    ctx.save();
    this.roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 10);
    ctx.clip();

    const fillH = Math.max(14, pct * (h - 14));
    const surfaceY = y + h - 4 - fillH;
    const waterGrad = ctx.createLinearGradient(0, surfaceY, 0, y + h);
    waterGrad.addColorStop(0, '#7dd3fc');
    waterGrad.addColorStop(0.35, '#38bdf8');
    waterGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = waterGrad;

    ctx.beginPath();
    ctx.moveTo(x, y + h);
    for (let px = x; px <= x + w; px += 10) {
      const amp = s.pureWaterFlow > 1 ? 3.5 : 1.2;
      const wy = surfaceY + Math.sin(this.sim.time * 3.5 + px * 0.07) * amp;
      ctx.lineTo(px, wy);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // Subtle rising pure bubbles when producing
    if (s.pureWaterFlow > 1) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
      for (let i = 0; i < 8; i++) {
        const bx = x + 22 + ((i * 23) % (w - 44));
        const by = y + h - 10 - (((this.sim.time * 32 + i * 27) % Math.max(20, fillH - 12)));
        ctx.beginPath();
        ctx.arc(bx, by, 2.2 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Graduation tick marks on right edge of tank
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i <= 4; i++) {
      const ty = y + h - (i / 5) * h;
      ctx.beginPath();
      ctx.moveTo(x + w - 16, ty);
      ctx.lineTo(x + w - 4, ty);
      ctx.stroke();
    }

    // Header
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CLEAN DRINKING WATER', x + w / 2, y - 14);

    // Big crisp numeric readout inside upper tank
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px "Space Mono", monospace';
    ctx.fillText(`${s.totalYield.toFixed(1)} m³`, x + w / 2, y + 48);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '600 11px "Space Mono", monospace';
    ctx.fillText(`TARGET: ${s.targetYield} m³`, x + w / 2, y + 66);

    // Yield rate pill below tank
    const rateColor = s.pureWaterFlow > 1 ? '#4ade80' : '#94a3b8';
    this.drawReadoutPill(
      ctx,
      x + w / 2,
      y + h + 24,
      `+${s.pureWaterFlow.toFixed(1)} m³/h`,
      rateColor,
      s.operatingMode === 'optimal',
    );
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 10px "Chakra Petch", sans-serif';
    ctx.fillText('PURE WATER YIELD', x + w / 2, y + h + 46);

    // Legend box at bottom right
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    this.roundRect(ctx, x, y + h + 62, w, 46, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(x + 20, y + h + 77, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 10px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Salt Ion (Blocked)', x + 32, y + h + 81);

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(x + 20, y + h + 95, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('Pure H₂O Molecule', x + 32, y + h + 99);

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, layer: 'pipes' | 'chambers'): void {
    ctx.save();
    for (const p of this.sim.particles) {
      const isChamber = p.region === 'feed_chamber' || p.region === 'permeate_chamber';
      if (layer === 'chambers' && !isChamber) continue;
      if (layer === 'pipes' && isChamber) continue;

      if (p.kind === 'salt') {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawFlowIndicators(ctx: CanvasRenderingContext2D): void {
    const s = this.sim.state;
    const midX = 526;
    const midY = 259;

    ctx.save();
    const pulse = 0.65 + 0.35 * Math.sin(this.sim.time * 6);
    if (s.backwashActive) {
      ctx.fillStyle = `rgba(125, 211, 252, ${pulse})`;
      ctx.font = '700 22px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('◀ ◀ ◀', midX, midY + 8);
    } else if (s.operatingMode === 'natural_osmosis') {
      ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
      ctx.font = '700 20px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('◀ OSMOSIS', midX, midY + 7);
    } else if (s.pureWaterFlow > 1) {
      ctx.fillStyle =
        s.operatingMode === 'optimal'
          ? `rgba(74, 222, 128, ${pulse})`
          : `rgba(186, 230, 253, ${pulse})`;
      ctx.font = '700 20px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▶ ▶ ▶', midX, midY + 7);
    }
    ctx.restore();
  }

  private drawTutorialSpotlight(ctx: CanvasRenderingContext2D): void {
    const s = this.sim.state;
    if (!s.tutorialActive || s.screen !== 'playing') return;
    const step = TUTORIAL_STEPS[s.tutorialStepIndex];
    if (!step || step.highlightTarget === 'none') return;

    let box: { x: number; y: number; w: number; h: number } | null = null;
    if (step.highlightTarget === 'membrane' || step.highlightTarget === 'backwash') {
      box = { x: 394, y: 164, w: 264, h: 204 };
    } else if (step.highlightTarget === 'valve') {
      box = { x: 162, y: 170, w: 100, h: 142 };
    } else if (step.highlightTarget === 'pump') {
      box = { x: 274, y: 145, w: 114, h: 176 };
    } else if (step.highlightTarget === 'erx') {
      box = { x: 456, y: 392, w: 140, h: 86 };
    }

    if (!box) return;
    const pulse = 0.55 + 0.45 * Math.sin(this.sim.time * 6);
    ctx.save();
    ctx.strokeStyle = `rgba(74, 222, 128, ${pulse})`;
    ctx.lineWidth = 3.5;
    ctx.setLineDash([10, 6]);
    this.roundRect(ctx, box.x, box.y, box.w, box.h, 14);
    ctx.stroke();
    ctx.restore();
  }

  private drawFloatingLabels(ctx: CanvasRenderingContext2D, dt: number): void {
    for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
      const f = this.floatingLabels[i];
      f.life -= dt;
      f.y -= 26 * dt;
      if (f.life <= 0) {
        this.floatingLabels.splice(i, 1);
        continue;
      }
      const alpha = Math.min(1, f.life / 0.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 15px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#020617';
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  private drawReadoutPill(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    text: string,
    accent: string,
    glow: boolean,
  ): void {
    ctx.save();
    const w = 90;
    const h = 24;
    if (glow) {
      ctx.shadowColor = accent;
      ctx.shadowBlur = 12;
    }
    this.roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = accent;
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
