import { computeVoronoiPolygon } from './clustering';
import { CLUSTER_PALETTE } from './scenarios';
import type {
  AlgorithmMode,
  Centroid,
  ClusterPhase,
  DataPoint,
  OutlierInfo,
  ScenarioConfig,
  Sparkle,
} from './types';

export interface PlotRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RenderState {
  screen: 'title' | 'playing' | 'gameover';
  scenario: ScenarioConfig;
  mode: AlgorithmMode;
  phase: ClusterPhase;
  points: DataPoint[];
  centroids: Centroid[];
  sparkles: Sparkle[];
  outlierInfo: OutlierInfo | null;
  showVoronoi: boolean;
  time: number;
  hoverPos: { x: number; y: number } | null;
  dropMode: 'dot' | 'outlier';
  canDropDots: boolean;
}

export class RadarRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 800;
  private height = 600;
  private dpr = 1;
  private plotRect: PlotRect = { x: 64, y: 40, w: 680, h: 500 };

  // Ambient title-screen demo centroids & dots
  private demoDots: Array<{ x: number; y: number }> = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.seedDemoDots();
  }

  private seedDemoDots(): void {
    const centers = [
      { cx: 0.24, cy: 0.30 },
      { cx: 0.75, cy: 0.34 },
      { cx: 0.48, cy: 0.74 },
      { cx: 0.78, cy: 0.76 },
    ];
    let s = 42;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (const c of centers) {
      for (let i = 0; i < 14; i++) {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 0.11;
        this.demoDots.push({
          x: Math.min(0.95, Math.max(0.05, c.cx + Math.cos(a) * r)),
          y: Math.min(0.95, Math.max(0.05, c.cy + Math.sin(a) * r)),
        });
      }
    }
  }

  resize(cssWidth: number, cssHeight: number): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(120, Math.floor(cssWidth));
    this.height = Math.max(120, Math.floor(cssHeight));
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const compact = this.width < 460 || this.height < 360;
    const padLeft = compact ? 38 : 54;
    const padRight = compact ? 16 : 24;
    const padTop = compact ? 16 : 24;
    const padBottom = compact ? 36 : 48;

    this.plotRect = {
      x: padLeft,
      y: padTop,
      w: Math.max(80, this.width - padLeft - padRight),
      h: Math.max(80, this.height - padTop - padBottom),
    };
  }

  getPlotRect(): PlotRect {
    return this.plotRect;
  }

  /** Converts normalized [0,1] radar coords (y=0 bottom, y=1 top) to canvas px */
  toPx(nx: number, ny: number): { x: number; y: number } {
    const r = this.plotRect;
    return {
      x: r.x + nx * r.w,
      y: r.y + (1 - ny) * r.h,
    };
  }

  /** Converts canvas CSS px to normalized [0,1] radar coords, or null if outside */
  fromPx(px: number, py: number): { x: number; y: number } | null {
    const r = this.plotRect;
    if (px < r.x || px > r.x + r.w || py < r.y || py > r.y + r.h) {
      return null;
    }
    return {
      x: Math.min(0.97, Math.max(0.03, (px - r.x) / r.w)),
      y: Math.min(0.97, Math.max(0.03, 1 - (py - r.y) / r.h)),
    };
  }

  render(state: RenderState): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Outer drafting table matte background
    ctx.fillStyle = '#F3EFE6';
    ctx.fillRect(0, 0, this.width, this.height);

    if (state.screen === 'title') {
      this.renderTitleBackdrop(state.time);
      return;
    }

    const r = this.plotRect;

    // Soft elevated card shadow for Coordinate Radar Plotter
    ctx.save();
    ctx.shadowColor = 'rgba(44, 58, 78, 0.08)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    this.roundRectPath(r.x, r.y, r.w, r.h, 16);
    ctx.fillStyle = '#FCFBF7';
    ctx.fill();
    ctx.restore();

    // Clip interior of the Coordinate Radar Plotter
    ctx.save();
    this.roundRectPath(r.x, r.y, r.w, r.h, 16);
    ctx.clip();

    // 1. Animated Voronoi Regions (when K-Means has centroids)
    if (
      state.mode === 'kmeans' &&
      state.showVoronoi &&
      state.centroids.length > 0
    ) {
      this.drawVoronoiCells(state.centroids);
    }

    // 2. Coordinate Radar Grid & Concentric Rings
    this.drawRadarGrid(state.time);

    // 3. Density Rings Highlight (when DBSCAN mode is active)
    if (state.mode === 'dbscan') {
      this.drawDensityConnections(state.points);
    }

    // 4. Assignment Tethers (subtle lines from dots to centroids)
    if (state.mode === 'kmeans' && state.centroids.length > 0) {
      this.drawTethers(state.points, state.centroids, state.outlierInfo, state.time);
    }

    // 5. Centroid Migration Trails
    if (state.mode === 'kmeans' && state.centroids.length > 0) {
      this.drawCentroidTrails(state.centroids);
    }

    // 6. Scatter Data Dots
    this.drawDataPoints(state.points, state.outlierInfo, state.time);

    // 7. Centroid Star Markers & Green Checkmarks
    if (state.mode === 'kmeans' && state.centroids.length > 0) {
      this.drawCentroids(state.centroids, state.time);
    }

    // 8. Hover ghost dot when dropping dots
    if (state.canDropDots && state.hoverPos) {
      const p = this.toPx(state.hoverPos.x, state.hoverPos.y);
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, state.dropMode === 'outlier' ? 10 : 8, 0, Math.PI * 2);
      ctx.fillStyle =
        state.dropMode === 'outlier'
          ? 'rgba(236, 95, 116, 0.28)'
          : 'rgba(62, 146, 214, 0.25)';
      ctx.fill();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = state.dropMode === 'outlier' ? '#EC5F74' : '#3E92D6';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 9. Celebratory Sparkles
    this.drawSparkles(state.sparkles);

    ctx.restore();

    // Crisp outer border of Radar Plotter
    this.roundRectPath(r.x, r.y, r.w, r.h, 16);
    ctx.strokeStyle = '#D5CFC1';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 10. Axis Labels & Range Ticks
    this.drawAxisLabels(state.scenario);
  }

  private renderTitleBackdrop(time: number): void {
    const ctx = this.ctx;
    const prevPlot = this.plotRect;
    // Full-bleed live animated Voronoi radar behind the title screen
    this.plotRect = { x: 0, y: 0, w: this.width, h: this.height };

    const demoCentroids: Centroid[] = [
      {
        id: 0,
        x: 0.25 + Math.cos(time * 0.45) * 0.05,
        y: 0.32 + Math.sin(time * 0.55) * 0.04,
        startX: 0,
        startY: 0,
        targetX: 0,
        targetY: 0,
        color: CLUSTER_PALETTE[0].main,
        pastel: CLUSTER_PALETTE[0].pastel,
        trail: [],
        assignedCount: 0,
        stabilized: false,
        checkAnim: 0,
      },
      {
        id: 1,
        x: 0.74 + Math.sin(time * 0.4) * 0.05,
        y: 0.34 + Math.cos(time * 0.5) * 0.05,
        startX: 0,
        startY: 0,
        targetX: 0,
        targetY: 0,
        color: CLUSTER_PALETTE[1].main,
        pastel: CLUSTER_PALETTE[1].pastel,
        trail: [],
        assignedCount: 0,
        stabilized: false,
        checkAnim: 0,
      },
      {
        id: 2,
        x: 0.46 + Math.cos(time * 0.38 + 1.5) * 0.06,
        y: 0.74 + Math.sin(time * 0.48 + 1.1) * 0.04,
        startX: 0,
        startY: 0,
        targetX: 0,
        targetY: 0,
        color: CLUSTER_PALETTE[2].main,
        pastel: CLUSTER_PALETTE[2].pastel,
        trail: [],
        assignedCount: 0,
        stabilized: false,
        checkAnim: 0,
      },
      {
        id: 3,
        x: 0.8 + Math.sin(time * 0.36 + 2.4) * 0.04,
        y: 0.76 + Math.cos(time * 0.44 + 2.0) * 0.04,
        startX: 0,
        startY: 0,
        targetX: 0,
        targetY: 0,
        color: CLUSTER_PALETTE[3].main,
        pastel: CLUSTER_PALETTE[3].pastel,
        trail: [],
        assignedCount: 0,
        stabilized: false,
        checkAnim: 0,
      },
    ];

    ctx.fillStyle = '#FCFBF7';
    ctx.fillRect(0, 0, this.width, this.height);
    this.drawVoronoiCells(demoCentroids);
    this.drawRadarGrid(time);

    // Draw demo dots colored by nearest moving centroid
    for (const d of this.demoDots) {
      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < demoCentroids.length; i++) {
        const dx = d.x - demoCentroids[i].x;
        const dy = d.y - demoCentroids[i].y;
        const dd = dx * dx + dy * dy;
        if (dd < bestD) {
          bestD = dd;
          best = i;
        }
      }
      const p = this.toPx(d.x, d.y);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = CLUSTER_PALETTE[best].main;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    this.drawCentroids(demoCentroids, time);

    this.plotRect = prevPlot;
  }

  private drawVoronoiCells(centroids: Centroid[]): void {
    const ctx = this.ctx;
    for (let i = 0; i < centroids.length; i++) {
      const poly = computeVoronoiPolygon(centroids, i);
      if (poly.length < 3) continue;
      ctx.beginPath();
      for (let k = 0; k < poly.length; k++) {
        const p = this.toPx(poly[k].x, poly[k].y);
        if (k === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.fillStyle = centroids[i].pastel;
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = 'rgba(65, 82, 104, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawRadarGrid(time: number): void {
    const ctx = this.ctx;
    const r = this.plotRect;
    const cx = r.x + r.w * 0.5;
    const cy = r.y + r.h * 0.5;
    const maxR = Math.min(r.w, r.h) * 0.46;

    // Subtle orthogonal coordinate grid
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 108, 128, 0.11)';
    ctx.lineWidth = 1;
    const steps = 4;
    for (let i = 1; i < steps; i++) {
      const gx = r.x + (r.w * i) / steps;
      const gy = r.y + (r.h * i) / steps;
      ctx.beginPath();
      ctx.moveTo(gx, r.y);
      ctx.lineTo(gx, r.y + r.h);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(r.x, gy);
      ctx.lineTo(r.x + r.w, gy);
      ctx.stroke();
    }

    // Concentric radar rings
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(72, 102, 132, 0.17)';
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, (maxR * i) / 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Gentle rotating radar sweep highlight
    const sweepAngle = (time * 0.35) % (Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, maxR, sweepAngle - 0.18, sweepAngle);
    ctx.closePath();
    ctx.fillStyle = 'rgba(62, 146, 214, 0.045)';
    ctx.fill();

    // Center crosshair
    ctx.strokeStyle = 'rgba(72, 102, 132, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy);
    ctx.lineTo(cx + 7, cy);
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx, cy + 7);
    ctx.stroke();
    ctx.restore();
  }

  private drawDensityConnections(points: DataPoint[]): void {
    const ctx = this.ctx;
    const epsSq = 0.098 * 0.098;
    ctx.save();
    ctx.lineWidth = 2;
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      if (a.cluster < 0) continue;
      const pa = this.toPx(a.x, a.y);
      const col = CLUSTER_PALETTE[a.cluster % CLUSTER_PALETTE.length];
      for (let j = i + 1; j < points.length; j++) {
        const b = points[j];
        if (b.cluster !== a.cluster) continue;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        if (dx * dx + dy * dy <= epsSq) {
          const pb = this.toPx(b.x, b.y);
          ctx.strokeStyle = col.main;
          ctx.globalAlpha = 0.38;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  private drawTethers(
    points: DataPoint[],
    centroids: Centroid[],
    outlierInfo: OutlierInfo | null,
    time: number,
  ): void {
    const ctx = this.ctx;
    ctx.save();
    for (const p of points) {
      if (p.cluster < 0 || p.cluster >= centroids.length) continue;
      const c = centroids[p.cluster];
      const pp = this.toPx(p.x, p.y);
      const cp = this.toPx(c.x, c.y);

      const isOutlierTether = outlierInfo && outlierInfo.pointId === p.id;
      if (isOutlierTether) {
        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.lineDashOffset = -time * 28;
        ctx.strokeStyle = '#E0485A';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(pp.x, pp.y);
        ctx.lineTo(cp.x, cp.y);
        ctx.stroke();

        // Small "OUTLIER PULL" pill near midpoint
        const mx = (pp.x + cp.x) * 0.5;
        const my = (pp.y + cp.y) * 0.5;
        ctx.fillStyle = '#E0485A';
        this.roundRectPath(mx - 48, my - 11, 96, 22, 11);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px "VarelaRound", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('OUTLIER PULL!', mx, my + 0.5);
        ctx.restore();
      } else {
        ctx.strokeStyle = c.color;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pp.x, pp.y);
        ctx.lineTo(cp.x, cp.y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawCentroidTrails(centroids: Centroid[]): void {
    const ctx = this.ctx;
    ctx.save();
    for (const c of centroids) {
      if (c.trail.length < 2) continue;
      ctx.beginPath();
      for (let i = 0; i < c.trail.length; i++) {
        const p = this.toPx(c.trail[i].x, c.trail[i].y);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      const cur = this.toPx(c.x, c.y);
      ctx.lineTo(cur.x, cur.y);
      ctx.strokeStyle = c.color;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();

      // Ghost markers at earlier trail points
      ctx.setLineDash([]);
      for (let i = 0; i < c.trail.length; i++) {
        const p = this.toPx(c.trail[i].x, c.trail[i].y);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = c.color;
        ctx.globalAlpha = 0.35;
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawDataPoints(
    points: DataPoint[],
    outlierInfo: OutlierInfo | null,
    time: number,
  ): void {
    const ctx = this.ctx;
    for (const p of points) {
      const pos = this.toPx(p.x, p.y);
      const scale = this.easeOutBack(Math.min(1, p.spawnAnim));
      const baseR = p.isOutlier ? 8.5 : 7;
      const radius = Math.max(1, baseR * scale);

      const isFlaggedOutlier =
        p.isOutlier || (outlierInfo && outlierInfo.pointId === p.id);

      if (isFlaggedOutlier) {
        const pulse = 1 + Math.sin(time * 5 + p.pulsePhase) * 0.2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius * 1.75 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(224, 72, 90, 0.22)';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
      if (p.cluster >= 0) {
        ctx.fillStyle = CLUSTER_PALETTE[p.cluster % CLUSTER_PALETTE.length].main;
      } else {
        ctx.fillStyle = '#738295'; // Unlabelled neutral slate
      }
      ctx.fill();

      ctx.strokeStyle = isFlaggedOutlier ? '#E0485A' : '#FFFFFF';
      ctx.lineWidth = isFlaggedOutlier ? 2.5 : 2;
      ctx.stroke();
    }
  }

  private drawCentroids(centroids: Centroid[], time: number): void {
    const ctx = this.ctx;
    for (const c of centroids) {
      const p = this.toPx(c.x, c.y);
      const pulse = 1 + Math.sin(time * 3.5 + c.id) * 0.06;

      ctx.save();
      ctx.translate(p.x, p.y);

      // Soft outer halo
      ctx.beginPath();
      ctx.arc(0, 0, 18 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(35, 48, 66, 0.18)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Colored ring
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = c.color;
      ctx.stroke();

      // 5-point star inside centroid
      this.drawStar(ctx, 0, 0, 5, 10, 4.8);
      ctx.fillStyle = c.color;
      ctx.fill();

      // Label pill below centroid
      ctx.font = 'bold 10px "SpaceMono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#2B3A4E';
      ctx.fillText(`C${c.id + 1}`, 0, 26);

      // Green checkmark badge upon stabilization
      if (c.stabilized && c.checkAnim > 0.01) {
        const s = this.easeOutBack(Math.min(1, c.checkAnim));
        ctx.save();
        ctx.translate(14, -14);
        ctx.scale(s, s);
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fillStyle = '#25A86E';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Crisp white checkmark
        ctx.beginPath();
        ctx.moveTo(-4.2, 0.4);
        ctx.lineTo(-1.2, 3.6);
        ctx.lineTo(4.6, -3.2);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  private drawSparkles(sparkles: Sparkle[]): void {
    const ctx = this.ctx;
    for (const s of sparkles) {
      const alpha = Math.max(0, 1 - s.life / s.maxLife);
      const p = this.toPx(s.x, s.y);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(s.rotation);
      ctx.globalAlpha = alpha;
      this.drawStar(ctx, 0, 0, 4, s.size, s.size * 0.36);
      ctx.fillStyle = s.color;
      ctx.fill();
      ctx.restore();
    }
  }

  private drawAxisLabels(scenario: ScenarioConfig): void {
    const ctx = this.ctx;
    const r = this.plotRect;
    const compact = this.width < 460;

    ctx.save();
    ctx.fillStyle = '#4B5B70';
    ctx.font = compact
      ? 'bold 11px "VarelaRound", sans-serif'
      : 'bold 13px "VarelaRound", sans-serif';

    // X-Axis label centered at bottom
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scenario.xAxisLabel, r.x + r.w * 0.5, r.y + r.h + (compact ? 22 : 28));

    // X range min/max
    ctx.font = '11px "SpaceMono", monospace';
    ctx.fillStyle = '#738295';
    ctx.textAlign = 'left';
    ctx.fillText(scenario.xRange[0], r.x + 4, r.y + r.h + (compact ? 12 : 16));
    ctx.textAlign = 'right';
    ctx.fillText(scenario.xRange[1], r.x + r.w - 4, r.y + r.h + (compact ? 12 : 16));

    // Y-Axis label rotated on left
    ctx.save();
    ctx.translate(compact ? 14 : 18, r.y + r.h * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.font = compact
      ? 'bold 11px "VarelaRound", sans-serif'
      : 'bold 13px "VarelaRound", sans-serif';
    ctx.fillStyle = '#4B5B70';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scenario.yAxisLabel, 0, 0);
    ctx.restore();

    ctx.restore();
  }

  private drawStar(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    spikes: number,
    outerR: number,
    innerR: number,
  ): void {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
  }

  private roundRectPath(
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
  ): void {
    const ctx = this.ctx;
    const r = Math.min(radius, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  private easeOutBack(t: number): number {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
}
