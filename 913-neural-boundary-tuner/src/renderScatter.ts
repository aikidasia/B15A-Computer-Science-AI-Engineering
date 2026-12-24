import { predictHidden, predictSingle } from './math';
import type {
  DataPoint,
  DataWave,
  ErrorRipple,
  EvaluationResult,
  HiddenLayerParams,
  LevelDef,
  SingleNeuronParams,
} from './types';

const GRID_RES = 76;
const DOMAIN = 1.15;

export interface ScatterRenderState {
  level: LevelDef;
  mode: 'single' | 'hidden';
  single: SingleNeuronParams;
  hidden: HiddenLayerParams;
  evalResult: EvaluationResult;
  hoveredIndex: number | null;
  activeHiddenFocus: 'h1' | 'h2' | 'out' | null;
  errorRipples: ErrorRipple[];
  dataWaves: DataWave[];
  time: number;
}

export class ScatterRenderer {
  private heatmapCanvas: HTMLCanvasElement;
  private heatmapCtx: CanvasRenderingContext2D;
  private imgData: ImageData;
  private field: Float32Array;
  private lastParamKey = '';

  constructor() {
    this.heatmapCanvas = document.createElement('canvas');
    this.heatmapCanvas.width = GRID_RES;
    this.heatmapCanvas.height = GRID_RES;
    const ctx = this.heatmapCanvas.getContext('2d');
    if (!ctx) throw new Error('Failed to create heatmap context');
    this.heatmapCtx = ctx;
    this.imgData = ctx.createImageData(GRID_RES, GRID_RES);
    this.field = new Float32Array(GRID_RES * GRID_RES);
  }

  private getParamKey(state: ScatterRenderState): string {
    if (state.mode === 'single') {
      const s = state.single;
      return `s:${s.w1.toFixed(3)},${s.w2.toFixed(3)},${s.b.toFixed(3)}`;
    }
    const h = state.hidden;
    return `h:${h.h1w1.toFixed(3)},${h.h1w2.toFixed(3)},${h.h1b.toFixed(3)},${h.h2w1.toFixed(3)},${h.h2w2.toFixed(3)},${h.h2b.toFixed(3)},${h.ow1.toFixed(3)},${h.ow2.toFixed(3)},${h.ob.toFixed(3)},${h.activation}`;
  }

  private updateField(state: ScatterRenderState): void {
    const key = this.getParamKey(state);
    if (key === this.lastParamKey) return;
    this.lastParamKey = key;

    const data = this.imgData.data;
    for (let gy = 0; gy < GRID_RES; gy++) {
      const x2 = DOMAIN - (gy / (GRID_RES - 1)) * (DOMAIN * 2);
      for (let gx = 0; gx < GRID_RES; gx++) {
        const x1 = -DOMAIN + (gx / (GRID_RES - 1)) * (DOMAIN * 2);
        const p =
          state.mode === 'single'
            ? predictSingle(x1, x2, state.single)
            : predictHidden(x1, x2, state.hidden);
        this.field[gy * GRID_RES + gx] = p;

        // Smooth vibrant cyan (#00e5ff) vs warm coral/magenta (#ff477e) field
        const idx = (gy * GRID_RES + gx) * 4;
        const distFromHalf = Math.abs(p - 0.5) * 2; // 0 at boundary, 1 deep in class
        const intensity = 0.25 + 0.55 * Math.pow(distFromHalf, 0.72);
        if (p >= 0.5) {
          // Deep cyan-teal
          data[idx] = Math.round(6 + 14 * intensity);
          data[idx + 1] = Math.round(52 + 125 * intensity);
          data[idx + 2] = Math.round(86 + 135 * intensity);
          data[idx + 3] = Math.round(135 + 70 * intensity);
        } else {
          // Warm coral-magenta
          data[idx] = Math.round(92 + 130 * intensity);
          data[idx + 1] = Math.round(24 + 34 * intensity);
          data[idx + 2] = Math.round(54 + 56 * intensity);
          data[idx + 3] = Math.round(135 + 70 * intensity);
        }
      }
    }
    this.heatmapCtx.putImageData(this.imgData, 0, 0);
  }

  worldToScreen(
    x1: number,
    x2: number,
    plotX: number,
    plotY: number,
    plotSize: number
  ): { sx: number; sy: number } {
    const sx = plotX + ((x1 + DOMAIN) / (DOMAIN * 2)) * plotSize;
    const sy = plotY + ((DOMAIN - x2) / (DOMAIN * 2)) * plotSize;
    return { sx, sy };
  }

  hitTestPoint(
    canvasX: number,
    canvasY: number,
    width: number,
    height: number,
    points: DataPoint[]
  ): number | null {
    const { plotX, plotY, plotSize } = this.getPlotRect(width, height);
    let bestIdx: number | null = null;
    let bestDist = 24;
    for (let i = 0; i < points.length; i++) {
      const { sx, sy } = this.worldToScreen(points[i].x1, points[i].x2, plotX, plotY, plotSize);
      const d = Math.hypot(canvasX - sx, canvasY - sy);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  getPlotRect(width: number, height: number): { plotX: number; plotY: number; plotSize: number } {
    const padLeft = Math.max(36, Math.min(48, width * 0.09));
    const padRight = 18;
    const padTop = 20;
    const padBottom = Math.max(34, Math.min(44, height * 0.09));
    const availW = Math.max(80, width - padLeft - padRight);
    const availH = Math.max(80, height - padTop - padBottom);
    const plotSize = Math.min(availW, availH);
    const plotX = padLeft + (availW - plotSize) * 0.5;
    const plotY = padTop + (availH - plotSize) * 0.5;
    return { plotX, plotY, plotSize };
  }

  render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: ScatterRenderState
  ): void {
    this.updateField(state);

    ctx.clearRect(0, 0, width, height);

    // Subtle dark nebula backdrop
    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      20,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(1, '#070b14');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const { plotX, plotY, plotSize } = this.getPlotRect(width, height);

    // Rounded clipped plot region
    ctx.save();
    this.roundRect(ctx, plotX, plotY, plotSize, plotSize, 12);
    ctx.clip();

    // Draw smooth decision probability heatmap
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.heatmapCanvas, plotX, plotY, plotSize, plotSize);

    // Draw subtle coordinate grid lines
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.11)';
    ctx.lineWidth = 1;
    const ticks = [-1, -0.5, 0, 0.5, 1];
    for (const t of ticks) {
      const p1 = this.worldToScreen(t, -DOMAIN, plotX, plotY, plotSize);
      const p2 = this.worldToScreen(t, DOMAIN, plotX, plotY, plotSize);
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.stroke();

      const q1 = this.worldToScreen(-DOMAIN, t, plotX, plotY, plotSize);
      const q2 = this.worldToScreen(DOMAIN, t, plotX, plotY, plotSize);
      ctx.beginPath();
      ctx.moveTo(q1.sx, q1.sy);
      ctx.lineTo(q2.sx, q2.sy);
      ctx.stroke();
    }

    // Center axes slightly brighter
    const origin = this.worldToScreen(0, 0, plotX, plotY, plotSize);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(plotX, origin.sy);
    ctx.lineTo(plotX + plotSize, origin.sy);
    ctx.moveTo(origin.sx, plotY);
    ctx.lineTo(origin.sx, plotY + plotSize);
    ctx.stroke();

    // Optional hidden-neuron sub-boundary dashed guides in Level 4
    if (state.mode === 'hidden') {
      const h = state.hidden;
      this.drawLinearGuide(
        ctx,
        h.h1w1,
        h.h1w2,
        h.h1b,
        plotX,
        plotY,
        plotSize,
        state.activeHiddenFocus === 'h1'
          ? 'rgba(56, 189, 248, 0.85)'
          : 'rgba(56, 189, 248, 0.28)',
        state.activeHiddenFocus === 'h1' ? 2.2 : 1.2,
        'h₁'
      );
      this.drawLinearGuide(
        ctx,
        h.h2w1,
        h.h2w2,
        h.h2b,
        plotX,
        plotY,
        plotSize,
        state.activeHiddenFocus === 'h2'
          ? 'rgba(192, 132, 252, 0.88)'
          : 'rgba(192, 132, 252, 0.28)',
        state.activeHiddenFocus === 'h2' ? 2.2 : 1.2,
        'h₂'
      );
    }

    // Glowing Decision Boundary Contour (p = 0.5) via marching squares
    this.drawContour(ctx, plotX, plotY, plotSize, state.time, state.dataWaves);

    // Single-neuron Balance Fulcrum indicator (shows how weights tilt & bias shifts)
    if (state.mode === 'single') {
      this.drawFulcrumIndicator(ctx, state.single, plotX, plotY, plotSize);
    }

    // Active Data Waves sweeping across the plot
    for (const wave of state.dataWaves) {
      const prog = wave.age / wave.maxAge;
      const radius = prog * plotSize * 1.15;
      const alpha = (1 - prog) * 0.72;
      ctx.save();
      ctx.strokeStyle = `rgba(103, 232, 249, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 6 * (1 - prog * 0.5);
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(plotX + plotSize * 0.5, plotY + plotSize * 0.5, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Error Ripples flashing outward from misclassified points
    for (const r of state.errorRipples) {
      const prog = r.age / r.maxAge;
      const { sx, sy } = this.worldToScreen(r.x1, r.x2, plotX, plotY, plotSize);
      const radius = 10 + prog * 46;
      const alpha = (1 - prog) * 0.9;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 190, 59, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 3 * (1 - prog * 0.5);
      ctx.shadowColor = '#ff5252';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw Labeled Data Points
    const pts = state.level.points;
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i];
      const ok = state.evalResult.isCorrect[i];
      const hovered = state.hoveredIndex === i;
      const { sx, sy } = this.worldToScreen(pt.x1, pt.x2, plotX, plotY, plotSize);
      this.drawDataPoint(ctx, sx, sy, pt.label, ok, hovered, state.time);
    }

    ctx.restore();

    // Crisp glowing plot border
    ctx.save();
    this.roundRect(ctx, plotX, plotY, plotSize, plotSize, 12);
    ctx.strokeStyle =
      state.evalResult.accuracy >= 1
        ? 'rgba(34, 211, 238, 0.85)'
        : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = state.evalResult.accuracy >= 1 ? 2 : 1.4;
    if (state.evalResult.accuracy >= 1) {
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 14;
    }
    ctx.stroke();
    ctx.restore();

    // Axis Labels
    ctx.save();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(state.level.x1Label, plotX + plotSize * 0.5, plotY + plotSize + 10);

    ctx.translate(plotX - 24, plotY + plotSize * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.level.x2Label, 0, 0);
    ctx.restore();

    // Hover Tooltip inside canvas if hovering a data point
    if (state.hoveredIndex !== null && pts[state.hoveredIndex]) {
      const pt = pts[state.hoveredIndex];
      const prob = state.evalResult.predictions[state.hoveredIndex];
      const ok = state.evalResult.isCorrect[state.hoveredIndex];
      const { sx, sy } = this.worldToScreen(pt.x1, pt.x2, plotX, plotY, plotSize);
      this.drawPointTooltip(ctx, sx, sy, pt, prob, ok, width, height, state.level);
    }
  }

  private drawLinearGuide(
    ctx: CanvasRenderingContext2D,
    w1: number,
    w2: number,
    b: number,
    plotX: number,
    plotY: number,
    plotSize: number,
    color: string,
    lineWidth: number,
    label: string
  ): void {
    const mag = Math.hypot(w1, w2);
    if (mag < 0.05) return;

    const pts: Array<{ x1: number; x2: number }> = [];
    // Intersect w1*x1 + w2*x2 + b = 0 with box [-DOMAIN, DOMAIN]
    if (Math.abs(w2) > 1e-4) {
      for (const x1 of [-DOMAIN, DOMAIN]) {
        const x2 = -(w1 * x1 + b) / w2;
        if (x2 >= -DOMAIN - 1e-3 && x2 <= DOMAIN + 1e-3) pts.push({ x1, x2 });
      }
    }
    if (Math.abs(w1) > 1e-4) {
      for (const x2 of [-DOMAIN, DOMAIN]) {
        const x1 = -(w2 * x2 + b) / w1;
        if (x1 > -DOMAIN + 1e-3 && x1 < DOMAIN - 1e-3) pts.push({ x1, x2 });
      }
    }
    if (pts.length < 2) return;

    const a = this.worldToScreen(pts[0].x1, pts[0].x2, plotX, plotY, plotSize);
    const c = this.worldToScreen(pts[1].x1, pts[1].x2, plotX, plotY, plotSize);

    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(c.sx, c.sy);
    ctx.stroke();

    const mx = (a.sx + c.sx) * 0.5;
    const my = (a.sy + c.sy) * 0.5;
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillText(label, mx + 6, my - 6);
    ctx.restore();
  }

  private drawFulcrumIndicator(
    ctx: CanvasRenderingContext2D,
    s: SingleNeuronParams,
    plotX: number,
    plotY: number,
    plotSize: number
  ): void {
    const magSq = s.w1 * s.w1 + s.w2 * s.w2;
    if (magSq < 0.02) return;
    // Closest point on w1*x1 + w2*x2 + b = 0 to origin is (-b*w1/magSq, -b*w2/magSq)
    const cx = (-s.b * s.w1) / magSq;
    const cy = (-s.b * s.w2) / magSq;
    if (Math.abs(cx) > DOMAIN || Math.abs(cy) > DOMAIN) return;

    const mag = Math.sqrt(magSq);
    const nx = s.w1 / mag;
    const ny = s.w2 / mag;

    const p0 = this.worldToScreen(cx, cy, plotX, plotY, plotSize);
    const p1 = this.worldToScreen(cx + nx * 0.24, cy + ny * 0.24, plotX, plotY, plotSize);

    ctx.save();
    // Fulcrum glowing pivot dot
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(p0.sx, p0.sy, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Normal direction arrow pointing toward Class 1 (Cyan)
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p0.sx, p0.sy);
    ctx.lineTo(p1.sx, p1.sy);
    ctx.stroke();

    const ang = Math.atan2(p1.sy - p0.sy, p1.sx - p0.sx);
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p1.sx - Math.cos(ang - 0.5) * 7, p1.sy - Math.sin(ang - 0.5) * 7);
    ctx.lineTo(p1.sx - Math.cos(ang + 0.5) * 7, p1.sy - Math.sin(ang + 0.5) * 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawContour(
    ctx: CanvasRenderingContext2D,
    plotX: number,
    plotY: number,
    plotSize: number,
    time: number,
    dataWaves: DataWave[]
  ): void {
    const cellW = plotSize / (GRID_RES - 1);
    const cellH = plotSize / (GRID_RES - 1);
    const pulseBoost = dataWaves.length > 0 ? 1 : 0;

    ctx.save();
    ctx.beginPath();

    for (let gy = 0; gy < GRID_RES - 1; gy++) {
      for (let gx = 0; gx < GRID_RES - 1; gx++) {
        const v0 = this.field[gy * GRID_RES + gx] - 0.5;
        const v1 = this.field[gy * GRID_RES + (gx + 1)] - 0.5;
        const v2 = this.field[(gy + 1) * GRID_RES + (gx + 1)] - 0.5;
        const v3 = this.field[(gy + 1) * GRID_RES + gx] - 0.5;

        const pts: Array<[number, number]> = [];
        const x0 = plotX + gx * cellW;
        const y0 = plotY + gy * cellH;

        if ((v0 < 0) !== (v1 < 0)) {
          const t = v0 / (v0 - v1);
          pts.push([x0 + t * cellW, y0]);
        }
        if ((v1 < 0) !== (v2 < 0)) {
          const t = v1 / (v1 - v2);
          pts.push([x0 + cellW, y0 + t * cellH]);
        }
        if ((v2 < 0) !== (v3 < 0)) {
          const t = v3 / (v3 - v2);
          pts.push([x0 + t * cellW, y0 + cellH]);
        }
        if ((v3 < 0) !== (v0 < 0)) {
          const t = v0 / (v0 - v3);
          pts.push([x0, y0 + t * cellH]);
        }

        if (pts.length >= 2) {
          ctx.moveTo(pts[0][0], pts[0][1]);
          ctx.lineTo(pts[1][0], pts[1][1]);
          if (pts.length === 4) {
            ctx.moveTo(pts[2][0], pts[2][1]);
            ctx.lineTo(pts[3][0], pts[3][1]);
          }
        }
      }
    }

    // Outer luminous halo
    const glowPulse = 10 + Math.sin(time * 3.5) * 3 + pulseBoost * 12;
    ctx.strokeStyle = pulseBoost ? 'rgba(165, 243, 252, 0.95)' : 'rgba(224, 242, 254, 0.55)';
    ctx.lineWidth = pulseBoost ? 7 : 5;
    ctx.lineCap = 'round';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = glowPulse;
    ctx.stroke();

    // Crisp bright core line
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = pulseBoost ? 3.2 : 2.3;
    ctx.stroke();
    ctx.restore();
  }

  private drawDataPoint(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    label: 0 | 1,
    isCorrect: boolean,
    hovered: boolean,
    time: number
  ): void {
    ctx.save();
    const baseR = hovered ? 11 : 8.5;

    // Misclassified pulsing warning halo
    if (!isCorrect) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 7.5);
      ctx.strokeStyle = `rgba(255, 193, 7, ${(0.45 + pulse * 0.5).toFixed(2)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(sx, sy, baseR + 5 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (label === 1) {
      // Glowing Cyan Circle
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = hovered ? 18 : 12;
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(sx, sy, baseR, 0, Math.PI * 2);
      ctx.fill();

      // Inner bright core
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#cffafe';
      ctx.beginPath();
      ctx.arc(sx - 2, sy - 2, baseR * 0.38, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isCorrect ? '#ecfeff' : '#fbbf24';
      ctx.lineWidth = isCorrect ? 2 : 2.5;
      ctx.beginPath();
      ctx.arc(sx, sy, baseR, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Warm Coral/Magenta Diamond
      const r = baseR * 1.15;
      ctx.shadowColor = '#ff477e';
      ctx.shadowBlur = hovered ? 18 : 12;
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(sx, sy - r);
      ctx.lineTo(sx + r, sy);
      ctx.lineTo(sx, sy + r);
      ctx.lineTo(sx - r, sy);
      ctx.closePath();
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffe4e6';
      ctx.beginPath();
      ctx.arc(sx - 1.5, sy - 1.5, baseR * 0.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isCorrect ? '#fff1f2' : '#fbbf24';
      ctx.lineWidth = isCorrect ? 2 : 2.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy - r);
      ctx.lineTo(sx + r, sy);
      ctx.lineTo(sx, sy + r);
      ctx.lineTo(sx - r, sy);
      ctx.closePath();
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawPointTooltip(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    pt: DataPoint,
    prob: number,
    ok: boolean,
    width: number,
    height: number,
    level: LevelDef
  ): void {
    const boxW = 148;
    const boxH = 50;
    let tx = sx + 14;
    let ty = sy - boxH - 8;
    if (tx + boxW > width - 8) tx = sx - boxW - 14;
    if (ty < 8) ty = sy + 14;
    if (ty + boxH > height - 8) ty = height - boxH - 8;

    ctx.save();
    this.roundRect(ctx, tx, ty, boxW, boxH, 8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fill();
    ctx.strokeStyle = ok ? '#22d3ee' : '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const clsName = pt.label === 1 ? level.class1Label : level.class0Label;
    ctx.fillText(`${clsName} (${ok ? 'OK' : 'Miss'})`, tx + 9, ty + 7);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 10.5px "Space Mono", monospace';
    ctx.fillText(
      `x₁:${pt.x1.toFixed(2)} x₂:${pt.x2.toFixed(2)}`,
      tx + 9,
      ty + 22
    );
    ctx.fillStyle = prob >= 0.5 ? '#67e8f9' : '#fda4af';
    ctx.fillText(`Out: ${(prob * 100).toFixed(0)}%`, tx + 9, ty + 35);
    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
