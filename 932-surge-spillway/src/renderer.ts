import { evaluateHydrographInflow } from './scenarios';
import { DAM_HEIGHT_M } from './simulation';
import { SimState } from './types';

interface SprayParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export class CanyonRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private spray: SprayParticle[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context');
    this.ctx = ctx;
    this.resize();
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width || window.innerWidth));
    const h = Math.max(240, Math.floor(rect.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  render(state: SimState, dt: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    // Compute responsive canyon scene geometry
    // Leave comfortable headroom for top HUD bar and bottom control deck
    const isPortrait = h > w * 1.05;
    const isCompact = w < 720 || h < 480;

    const topPad = isCompact ? 62 : 78;
    const bottomPad = isPortrait ? Math.min(h * 0.42, 330) : isCompact ? 116 : 168;
    const sceneBottom = h - bottomPad;
    const sceneHeight = Math.max(150, sceneBottom - topPad);

    // Vertical scale: 60m dam spans ~72% of usable scene height so crest stress badge has headroom
    const riverbedY = sceneBottom - Math.min(24, sceneHeight * 0.08);
    const damPxHeight = Math.min(sceneHeight * (isCompact ? 0.68 : 0.76), isPortrait ? 245 : 335);
    const pxPerMeter = damPxHeight / DAM_HEIGHT_M;
    const damCrestY = riverbedY - damPxHeight;

    // Horizontal layout:
    // Left 0..damFaceX = Upstream Reservoir
    // damFaceX..damBaseRightX = Concrete Dam Cross-Section
    // damBaseRightX..w = Plunge Pool, Downstream River, Levee & Valley Town
    const damFaceX = Math.round(w * (isPortrait ? 0.40 : 0.42));
    const topThickPx = Math.max(10, state.controls.topThickness * pxPerMeter * 1.35);
    const baseThickPx = Math.max(topThickPx + 6, state.controls.baseThickness * pxPerMeter * 1.35);
    const damCrestRightX = damFaceX + topThickPx;
    const damBaseRightX = damFaceX + baseThickPx;

    // 1. Blueprint Sky & Engineering Grid
    this.drawSkyAndGrid(ctx, w, h, state);

    // 2. Distant Canyon Silhouettes & Bedrock
    this.drawCanyonBackdrop(ctx, w, h, damFaceX, riverbedY, damCrestY, pxPerMeter);

    // 3. Animated Storm Rain (scales with inflow)
    this.drawRain(ctx, w, riverbedY, state);

    // 4. Upstream Reservoir Water + Depth Scale
    const waterSurfaceY = riverbedY - state.waterDepth * pxPerMeter;
    this.drawReservoirWater(ctx, damFaceX, waterSurfaceY, riverbedY, damCrestY, pxPerMeter, state);

    // 5. Downstream River Basin, Plunge Pool, Levee & Town
    this.drawDownstreamBasin(ctx, damBaseRightX, w, riverbedY, pxPerMeter, state);

    // 6. Dam Cross-Section (Concrete, Penstock, Turbine, Spillway Gate, Heatmap, Cracks)
    this.drawDamStructure(
      ctx,
      damFaceX,
      damCrestRightX,
      damBaseRightX,
      damCrestY,
      riverbedY,
      pxPerMeter,
      state,
    );

    // 7. Animated Spillway Water Jet & Spray Particles
    this.drawSpillwayCascade(
      ctx,
      damFaceX,
      damCrestRightX,
      damBaseRightX,
      damCrestY,
      riverbedY,
      waterSurfaceY,
      pxPerMeter,
      state,
      dt,
    );

    // 8. Hydrostatic Depth-Pressure Arrows (P = rho * g * h)
    if (state.controls.showPressureArrows) {
      this.drawPressureArrows(ctx, damFaceX, waterSurfaceY, riverbedY, pxPerMeter, state);
    }

    // 9. Bedrock Foundation Floor
    this.drawFoundationBedrock(ctx, w, h, riverbedY);

    // 10. Top-Down Arch Plan Inset Diagram (shows thrust transfer into canyon walls!)
    if (!isCompact || w >= 620) {
      const insetW = isPortrait ? 132 : 164;
      const insetH = isPortrait ? 86 : 102;
      const insetX = w - insetW - 14;
      const insetY = topPad + 6;
      this.drawArchPlanInset(ctx, insetX, insetY, insetW, insetH, state);
    }
  }

  private drawSkyAndGrid(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    state: SimState,
  ): void {
    const stormIntensity = Math.min(1, Math.max(0, (state.inflowM3s - 200) / 1100));
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, stormIntensity > 0.5 ? '#07111c' : '#0b1929');
    grad.addColorStop(0.55, stormIntensity > 0.5 ? '#102031' : '#132a42');
    grad.addColorStop(1, '#09131e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Crisp blueprint coordinate grid
    const minor = 32;
    const major = 128;
    ctx.lineWidth = 1;

    ctx.strokeStyle = 'rgba(72, 165, 235, 0.065)';
    ctx.beginPath();
    for (let x = 0; x < w; x += minor) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = 0; y < h; y += minor) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(72, 165, 235, 0.13)';
    ctx.beginPath();
    for (let x = 0; x < w; x += major) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = 0; y < h; y += major) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();
  }

  private drawCanyonBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    _h: number,
    damFaceX: number,
    riverbedY: number,
    damCrestY: number,
    pxPerMeter: number,
  ): void {
    // Far canyon ridge
    ctx.fillStyle = 'rgba(20, 38, 56, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, riverbedY);
    ctx.lineTo(0, damCrestY - 26);
    ctx.lineTo(w * 0.16, damCrestY - 52);
    ctx.lineTo(w * 0.34, damCrestY - 14);
    ctx.lineTo(damFaceX + 40, damCrestY + 12);
    ctx.lineTo(w * 0.68, damCrestY - 28);
    ctx.lineTo(w * 0.86, damCrestY - 46);
    ctx.lineTo(w, damCrestY - 18);
    ctx.lineTo(w, riverbedY);
    ctx.closePath();
    ctx.fill();

    // Sandstone canyon abutment silhouette behind dam
    ctx.fillStyle = '#1b2c3d';
    ctx.strokeStyle = 'rgba(130, 178, 215, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, riverbedY);
    ctx.lineTo(0, damCrestY - 8);
    ctx.lineTo(damFaceX * 0.32, damCrestY + 16);
    ctx.lineTo(damFaceX * 0.68, damCrestY + 34);
    ctx.lineTo(damFaceX + 36, damCrestY + 46);
    ctx.lineTo(w * 0.64, riverbedY - 18 * pxPerMeter);
    ctx.lineTo(w, riverbedY - 14 * pxPerMeter);
    ctx.lineTo(w, riverbedY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private drawRain(
    ctx: CanvasRenderingContext2D,
    w: number,
    riverbedY: number,
    state: SimState,
  ): void {
    const intensity = Math.min(1, Math.max(0, (state.inflowM3s - 180) / 900));
    if (intensity < 0.05) return;

    const dropCount = Math.floor(24 + intensity * 78);
    ctx.strokeStyle = `rgba(147, 215, 255, ${0.14 + intensity * 0.28})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < dropCount; i++) {
      const seed = i * 97.31;
      const x = ((seed * 13.7 + state.wavePhase * 42) % (w + 60)) - 30;
      const y = ((seed * 29.1 + state.wavePhase * (180 + intensity * 140)) % riverbedY);
      const len = 10 + intensity * 14;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 3.5, y + len);
    }
    ctx.stroke();
  }

  private drawReservoirWater(
    ctx: CanvasRenderingContext2D,
    damFaceX: number,
    waterSurfaceY: number,
    riverbedY: number,
    damCrestY: number,
    pxPerMeter: number,
    state: SimState,
  ): void {
    const clampedTopY = Math.min(riverbedY - 4, waterSurfaceY);

    // Deep reservoir gradient (bright cyan at top -> deep pressure blue at base)
    const waterGrad = ctx.createLinearGradient(0, clampedTopY, 0, riverbedY);
    waterGrad.addColorStop(0, 'rgba(38, 198, 245, 0.84)');
    waterGrad.addColorStop(0.45, 'rgba(18, 118, 196, 0.90)');
    waterGrad.addColorStop(1, 'rgba(10, 56, 116, 0.96)');

    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.moveTo(0, riverbedY);
    ctx.lineTo(0, clampedTopY);

    const waveAmp = 1.8 + Math.min(3.5, state.inflowM3s / 380);
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * damFaceX;
      const y =
        clampedTopY +
        Math.sin(x * 0.032 + state.wavePhase * 1.4) * waveAmp +
        Math.cos(x * 0.07 - state.wavePhase * 2.1) * (waveAmp * 0.45);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(damFaceX, riverbedY);
    ctx.closePath();
    ctx.fill();

    // Crisp illuminated surface crest line
    ctx.strokeStyle = state.isOvertopping ? '#ff6b6b' : '#8cecff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * damFaceX;
      const y =
        clampedTopY +
        Math.sin(x * 0.032 + state.wavePhase * 1.4) * waveAmp +
        Math.cos(x * 0.07 - state.wavePhase * 2.1) * (waveAmp * 0.45);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Subtle horizontal hydrostatic depth strata lines inside water
    ctx.strokeStyle = 'rgba(140, 236, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 6]);
    for (let m = 10; m <= 50; m += 10) {
      const y = riverbedY - m * pxPerMeter;
      if (y > clampedTopY + 8) {
        ctx.beginPath();
        ctx.moveTo(42, y);
        ctx.lineTo(damFaceX - 6, y);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);

    // Depth gauge ticks along left edge
    ctx.fillStyle = 'rgba(205, 235, 255, 0.85)';
    ctx.font = 'bold 11px "SpaceMono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let m = 10; m <= 60; m += 10) {
      const y = riverbedY - m * pxPerMeter;
      ctx.strokeStyle = m === 60 ? 'rgba(255, 196, 86, 0.7)' : 'rgba(160, 212, 248, 0.5)';
      ctx.lineWidth = m === 60 ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(6, y);
      ctx.lineTo(m === 60 ? 22 : 16, y);
      ctx.stroke();
      ctx.fillStyle = m === 60 ? '#ffd166' : 'rgba(195, 228, 250, 0.8)';
      ctx.fillText(m === 60 ? '60m CREST' : `${m}m`, 22, y);
    }

    // Current reservoir elevation badge (placed clear of left depth ticks)
    const badgeY = Math.max(damCrestY - 16, Math.min(riverbedY - 22, clampedTopY - 14));
    const badgeX = Math.min(58, Math.max(14, damFaceX - 146));
    ctx.fillStyle = 'rgba(9, 24, 39, 0.86)';
    ctx.strokeStyle = state.isOvertopping ? '#ff5c5c' : '#38bdf8';
    ctx.lineWidth = 1.2;
    this.roundRect(ctx, badgeX, badgeY - 11, 134, 22, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = state.isOvertopping ? '#ff8f8f' : '#e0f7ff';
    ctx.font = 'bold 11px "SpaceMono", monospace';
    ctx.fillText(`LAKE ${state.waterDepth.toFixed(1)}m / 60m`, badgeX + 8, badgeY);
  }

  private drawDamStructure(
    ctx: CanvasRenderingContext2D,
    damFaceX: number,
    damCrestRightX: number,
    damBaseRightX: number,
    damCrestY: number,
    riverbedY: number,
    pxPerMeter: number,
    state: SimState,
  ): void {
    const damHeight = riverbedY - damCrestY;

    // Red warning aura around dam when stress >= 90%
    if (state.isHighStress || state.isOvertopping) {
      const pulse = 0.45 + 0.45 * Math.sin(state.wavePhase * 4.5);
      ctx.save();
      ctx.shadowColor = `rgba(255, 59, 59, ${0.45 + pulse * 0.45})`;
      ctx.shadowBlur = 24 + pulse * 14;
      ctx.fillStyle = `rgba(255, 59, 59, ${0.18 + pulse * 0.16})`;
      ctx.beginPath();
      ctx.moveTo(damFaceX - 4, damCrestY - 4);
      ctx.lineTo(damCrestRightX + 4, damCrestY - 4);
      ctx.lineTo(damBaseRightX + 6, riverbedY + 2);
      ctx.lineTo(damFaceX - 4, riverbedY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Base concrete trapezoid polygon
    const concreteGrad = ctx.createLinearGradient(damFaceX, damCrestY, damBaseRightX, riverbedY);
    concreteGrad.addColorStop(0, '#a8bac9');
    concreteGrad.addColorStop(0.5, '#7c91a3');
    concreteGrad.addColorStop(1, '#586c7d');

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(damFaceX, damCrestY);
    ctx.lineTo(damCrestRightX, damCrestY);
    ctx.lineTo(damBaseRightX, riverbedY);
    ctx.lineTo(damFaceX, riverbedY);
    ctx.closePath();
    ctx.fillStyle = concreteGrad;
    ctx.fill();

    // Clip inside dam polygon for concrete joints, stress heatmap, and cracks
    ctx.clip();

    // Subtle horizontal concrete lift joints
    ctx.strokeStyle = 'rgba(22, 36, 48, 0.25)';
    ctx.lineWidth = 1;
    for (let y = damCrestY + 14; y < riverbedY; y += 18) {
      ctx.beginPath();
      ctx.moveTo(damFaceX, y);
      ctx.lineTo(damBaseRightX, y);
      ctx.stroke();
    }

    // Arch curvature rib shading cue on the cross-section
    if (state.controls.archCurvature > 5) {
      const archAlpha = (state.controls.archCurvature / 100) * 0.32;
      const archGrad = ctx.createLinearGradient(damFaceX, damCrestY, damFaceX + 26, damCrestY);
      archGrad.addColorStop(0, `rgba(56, 189, 248, ${archAlpha})`);
      archGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = archGrad;
      ctx.fillRect(damFaceX, damCrestY, damBaseRightX - damFaceX, damHeight);
    }

    // Stress Heat Map Overlay (or automatic red glow in critical slices)
    const sliceH = damHeight / state.slices.length;
    for (let i = 0; i < state.slices.length; i++) {
      const slice = state.slices[i];
      const y0 = damCrestY + i * sliceH;
      if (state.controls.showHeatmap) {
        ctx.fillStyle = this.stressColor(slice.stressRatio, 0.72);
        ctx.fillRect(damFaceX, y0, damBaseRightX - damFaceX, sliceH + 1);
      } else if (slice.stressRatio >= 0.85) {
        const pulse = 0.55 + 0.35 * Math.sin(state.wavePhase * 5);
        const alpha = Math.min(0.75, (slice.stressRatio - 0.82) * 2.2) * pulse;
        ctx.fillStyle = `rgba(255, 52, 52, ${alpha})`;
        ctx.fillRect(damFaceX, y0, damBaseRightX - damFaceX, sliceH + 1);
      }
    }

    // Structural cracks when crackLevel > 0.02
    if (state.crackLevel > 0.02) {
      ctx.strokeStyle = '#1b0707';
      ctx.lineWidth = 1.6 + state.crackLevel * 1.6;
      const crackCount = Math.max(1, Math.ceil(state.crackLevel * 5));
      for (let c = 0; c < crackCount; c++) {
        const startY = riverbedY - damHeight * (0.14 + c * 0.14);
        const len = (damBaseRightX - damFaceX) * (0.28 + state.crackLevel * 0.55);
        ctx.beginPath();
        ctx.moveTo(damFaceX, startY);
        ctx.lineTo(damFaceX + len * 0.35, startY + 5);
        ctx.lineTo(damFaceX + len * 0.65, startY - 4);
        ctx.lineTo(damFaceX + len, startY + 6);
        ctx.stroke();
      }
    }

    ctx.restore();

    // Crisp architectural outline of dam
    ctx.strokeStyle = state.isHighStress ? '#ff6b6b' : '#dbeafe';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(damFaceX, damCrestY);
    ctx.lineTo(damCrestRightX, damCrestY);
    ctx.lineTo(damBaseRightX, riverbedY);
    ctx.lineTo(damFaceX, riverbedY);
    ctx.closePath();
    ctx.stroke();

    // Dam roadway / crest parapet
    ctx.fillStyle = '#334155';
    ctx.fillRect(damFaceX - 2, damCrestY - 6, damCrestRightX - damFaceX + 4, 6);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.strokeRect(damFaceX - 2, damCrestY - 6, damCrestRightX - damFaceX + 4, 6);

    // Spillway Gate Housing & Sliding Gate (near upper third of dam)
    const gateTopY = damCrestY + damHeight * 0.14;
    const gateMaxH = Math.max(18, damHeight * 0.13);
    const gateOpenPx = (state.controls.spillwayGate / 100) * gateMaxH;
    const gateX = damFaceX + (damCrestRightX - damFaceX) * 0.35;
    const gateW = Math.max(8, (damCrestRightX - damFaceX) * 0.45);

    // Spillway conduit slot
    ctx.fillStyle = '#0f2942';
    ctx.fillRect(damFaceX - 1, gateTopY, damCrestRightX - damFaceX + 12, gateMaxH);

    // Sliding steel gate leaf (moves upward as gate opens)
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.4;
    const gateLeafH = Math.max(3, gateMaxH - gateOpenPx);
    ctx.fillRect(gateX, gateTopY, gateW, gateLeafH);
    ctx.strokeRect(gateX, gateTopY, gateW, gateLeafH);

    // Internal Hydroelectric Penstock & Spinning Turbine near base
    const penstockY = riverbedY - damHeight * 0.22;
    const turbineX = damBaseRightX - 4;
    const turbineY = riverbedY - 18;

    ctx.strokeStyle = state.turbineFlowM3s > 15 ? '#38bdf8' : '#334155';
    ctx.lineWidth = Math.max(6, pxPerMeter * 1.4);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(damFaceX + 2, penstockY);
    ctx.lineTo(damFaceX + (damBaseRightX - damFaceX) * 0.55, penstockY + 6);
    ctx.lineTo(turbineX, turbineY);
    ctx.stroke();

    // Animated flow dashes inside penstock when turbine is active
    if (state.turbineFlowM3s > 10) {
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 7]);
      ctx.lineDashOffset = -state.wavePhase * 28;
      ctx.beginPath();
      ctx.moveTo(damFaceX + 4, penstockY);
      ctx.lineTo(damFaceX + (damBaseRightX - damFaceX) * 0.55, penstockY + 6);
      ctx.lineTo(turbineX, turbineY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Powerhouse & Spinning Turbine Wheel at downstream toe
    const phW = 34;
    const phH = 30;
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = state.powerMW > 20 ? '#fbbf24' : '#64748b';
    ctx.lineWidth = 1.6;
    ctx.fillRect(turbineX - 4, riverbedY - phH, phW, phH);
    ctx.strokeRect(turbineX - 4, riverbedY - phH, phW, phH);

    // Spinning turbine blades
    const cx = turbineX + 13;
    const cy = riverbedY - 15;
    const r = 10;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(state.turbineAngle);
    ctx.strokeStyle = state.powerMW > 15 ? '#fde047' : '#94a3b8';
    ctx.lineWidth = 2;
    for (let b = 0; b < 6; b++) {
      const a = (b * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = state.powerMW > 15 ? '#f59e0b' : '#475569';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Heatmap peak stress readout badge directly above dam crest
    if (state.controls.showHeatmap || state.isHighStress) {
      const pct = Math.round(state.maxStressRatio * 100);
      const label = `STRESS ${pct}%`;
      const bx = damFaceX + (damCrestRightX - damFaceX) * 0.5;
      const by = damCrestY - 24;
      ctx.fillStyle = 'rgba(10, 20, 32, 0.88)';
      ctx.strokeStyle = this.stressColor(state.maxStressRatio, 1);
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, bx - 48, by - 11, 96, 22, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.stressColor(state.maxStressRatio, 1);
      ctx.font = 'bold 11px "SpaceMono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx, by);
    }
  }

  private drawSpillwayCascade(
    ctx: CanvasRenderingContext2D,
    damFaceX: number,
    damCrestRightX: number,
    damBaseRightX: number,
    damCrestY: number,
    riverbedY: number,
    waterSurfaceY: number,
    pxPerMeter: number,
    state: SimState,
    dt: number,
  ): void {
    const damHeight = riverbedY - damCrestY;
    const gateTopY = damCrestY + damHeight * 0.14;
    const gateMaxH = Math.max(18, damHeight * 0.13);
    const gateExitX = damCrestRightX + 2;
    const gateExitY = gateTopY + gateMaxH * 0.72;

    const downstreamWaterY = riverbedY - state.downstreamLevel * pxPerMeter * 1.4;
    const flowNorm = Math.min(1, state.spillwayFlowM3s / 1000);

    if (flowNorm > 0.015) {
      const jetWidth = 4 + flowNorm * 16;
      const landingX = damBaseRightX + 38 + flowNorm * 65;

      // Parabolic rushing water cascade
      const grad = ctx.createLinearGradient(gateExitX, gateExitY, landingX, downstreamWaterY);
      grad.addColorStop(0, 'rgba(125, 226, 255, 0.92)');
      grad.addColorStop(0.6, 'rgba(56, 189, 248, 0.82)');
      grad.addColorStop(1, 'rgba(224, 247, 255, 0.95)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = jetWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(gateExitX, gateExitY);
      ctx.quadraticCurveTo(
        damBaseRightX + 18 + flowNorm * 28,
        gateExitY + (downstreamWaterY - gateExitY) * 0.25,
        landingX,
        downstreamWaterY + 3,
      );
      ctx.stroke();

      // White foam streak inside cascade
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = Math.max(1.5, jetWidth * 0.28);
      ctx.setLineDash([8, 10]);
      ctx.lineDashOffset = -state.wavePhase * 55;
      ctx.beginPath();
      ctx.moveTo(gateExitX, gateExitY);
      ctx.quadraticCurveTo(
        damBaseRightX + 18 + flowNorm * 28,
        gateExitY + (downstreamWaterY - gateExitY) * 0.25,
        landingX,
        downstreamWaterY + 3,
      );
      ctx.stroke();
      ctx.setLineDash([]);

      // Spawn mist/spray particles at plunge pool impact
      const spawnCount = Math.ceil(flowNorm * 3);
      for (let i = 0; i < spawnCount && this.spray.length < 70; i++) {
        this.spray.push({
          x: landingX + (Math.random() - 0.5) * 18,
          y: downstreamWaterY,
          vx: 15 + Math.random() * 55 * flowNorm,
          vy: -(25 + Math.random() * 55 * flowNorm),
          life: 0,
          maxLife: 0.45 + Math.random() * 0.45,
          size: 2 + Math.random() * 3.5,
        });
      }
    }

    // Overtopping waterfall if reservoir exceeds crest!
    if (state.isOvertopping) {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.92)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(damFaceX, waterSurfaceY);
      ctx.lineTo(damCrestRightX + 4, damCrestY);
      ctx.quadraticCurveTo(damBaseRightX + 20, damCrestY + 40, damBaseRightX + 42, downstreamWaterY);
      ctx.stroke();
    }

    // Update & render spray particles
    const stepDt = Math.min(0.05, Math.max(0.001, dt));
    for (let i = this.spray.length - 1; i >= 0; i--) {
      const p = this.spray[i];
      p.life += stepDt;
      if (p.life >= p.maxLife) {
        this.spray.splice(i, 1);
        continue;
      }
      p.x += p.vx * stepDt;
      p.y += p.vy * stepDt;
      p.vy += 120 * stepDt;

      const alpha = (1 - p.life / p.maxLife) * 0.72;
      ctx.fillStyle = `rgba(224, 247, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawDownstreamBasin(
    ctx: CanvasRenderingContext2D,
    damBaseRightX: number,
    w: number,
    riverbedY: number,
    pxPerMeter: number,
    state: SimState,
  ): void {
    const scaleY = pxPerMeter * 1.4; // Exaggerate downstream river scale slightly for crisp visibility
    const riverTopY = riverbedY - state.downstreamLevel * scaleY;
    const floodStageY = riverbedY - state.scenario.floodStage * scaleY;
    const leveeX = Math.min(w - 115, Math.max(damBaseRightX + 95, w * 0.74));

    // Downstream water channel
    const riverGrad = ctx.createLinearGradient(0, riverTopY, 0, riverbedY);
    riverGrad.addColorStop(0, state.isFlooding ? 'rgba(248, 113, 113, 0.85)' : 'rgba(56, 189, 248, 0.82)');
    riverGrad.addColorStop(1, state.isFlooding ? 'rgba(153, 27, 27, 0.92)' : 'rgba(12, 74, 110, 0.94)');

    ctx.fillStyle = riverGrad;
    ctx.beginPath();
    ctx.moveTo(damBaseRightX - 4, riverbedY);
    ctx.lineTo(damBaseRightX - 4, riverTopY);
    const span = w - (damBaseRightX - 4);
    for (let i = 0; i <= 20; i++) {
      const x = damBaseRightX - 4 + (i / 20) * span;
      const y = riverTopY + Math.sin(x * 0.055 - state.wavePhase * 3.2) * 2.2;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, riverbedY);
    ctx.closePath();
    ctx.fill();

    // Flood Stage dashed warning line across downstream basin
    ctx.save();
    ctx.strokeStyle = state.isFlooding ? '#ff4d4d' : 'rgba(251, 146, 60, 0.8)';
    ctx.lineWidth = state.isFlooding ? 2 : 1.4;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(damBaseRightX + 24, floodStageY);
    ctx.lineTo(w - 8, floodStageY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = state.isFlooding ? '#ff6b6b' : '#fdba74';
    ctx.font = 'bold 10px "SpaceMono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      `FLOOD STAGE ${state.scenario.floodStage.toFixed(0)}m`,
      damBaseRightX + 34,
      floodStageY - 4,
    );
    ctx.restore();

    // Town Levee Embankment & Riverside Valley Town
    const townGroundY = floodStageY + 2;
    ctx.fillStyle = '#293b4d';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(leveeX - 18, riverbedY);
    ctx.lineTo(leveeX, townGroundY);
    ctx.lineTo(w, townGroundY);
    ctx.lineTo(w, riverbedY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vector Riverside Town Houses (windows glow gold based on hydroelectric MW!)
    const powerGlow = Math.min(1, state.powerMW / 95);
    const houseConfigs = [
      { dx: 12, w: 22, h: 20, roof: 10 },
      { dx: 40, w: 26, h: 28, roof: 12 },
      { dx: 72, w: 20, h: 18, roof: 9 },
    ];

    for (const house of houseConfigs) {
      const hx = leveeX + house.dx;
      if (hx + house.w > w - 6) continue;
      const hy = townGroundY - house.h;

      // Building body
      ctx.fillStyle = state.isFlooding ? '#451a1a' : '#1e293b';
      ctx.strokeStyle = state.isFlooding ? '#f87171' : '#94a3b8';
      ctx.lineWidth = 1.3;
      ctx.fillRect(hx, hy, house.w, house.h);
      ctx.strokeRect(hx, hy, house.w, house.h);

      // Pitched roof
      ctx.fillStyle = state.isFlooding ? '#7f1d1d' : '#334155';
      ctx.beginPath();
      ctx.moveTo(hx - 3, hy);
      ctx.lineTo(hx + house.w * 0.5, hy - house.roof);
      ctx.lineTo(hx + house.w + 3, hy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Illuminated windows
      const winColor = state.isFlooding
        ? '#ef4444'
        : powerGlow > 0.1
          ? `rgba(253, 224, 71, ${0.35 + powerGlow * 0.65})`
          : '#334155';
      ctx.fillStyle = winColor;
      ctx.fillRect(hx + 5, hy + 5, 5, 6);
      if (house.w >= 22) {
        ctx.fillRect(hx + house.w - 10, hy + 5, 5, 6);
      }
    }

    // Town label
    ctx.fillStyle = state.isFlooding ? '#fca5a5' : '#cbd5e1';
    ctx.font = 'bold 10px "ChakraPetch", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      state.isFlooding ? 'FLOODING!' : 'VALLEY TOWN',
      leveeX + 10,
      townGroundY + 5,
    );
  }

  private drawPressureArrows(
    ctx: CanvasRenderingContext2D,
    damFaceX: number,
    waterSurfaceY: number,
    riverbedY: number,
    pxPerMeter: number,
    state: SimState,
  ): void {
    const waterPx = riverbedY - waterSurfaceY;
    if (waterPx < 24) return;

    const arrowCount = 6;
    const maxArrowLen = Math.min(110, damFaceX * 0.34);

    for (let i = 0; i < arrowCount; i++) {
      const frac = (i + 0.65) / arrowCount; // 0 near surface -> 1 near base
      const y = waterSurfaceY + frac * waterPx;
      const depthM = (y - waterSurfaceY) / pxPerMeter;
      const pressureKpa = (1000 * 9.81 * depthM) / 1000;

      // Length scales linearly with depth (P = rho * g * h)
      const pulse = 1 + 0.06 * Math.sin(state.wavePhase * 3.5 - i * 0.5);
      const len = Math.max(14, (depthM / DAM_HEIGHT_M) * maxArrowLen * pulse);
      const tipX = damFaceX - 6;
      const startX = tipX - len;

      // Color shifts cyan -> amber -> red as pressure climbs with depth
      const norm = Math.min(1, depthM / DAM_HEIGHT_M);
      const color =
        norm < 0.45
          ? '#38bdf8'
          : norm < 0.78
            ? '#fbbf24'
            : '#fb7185';

      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2.2 + norm * 1.4;

      // Shaft
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(tipX - 7, y);
      ctx.stroke();

      // Arrowhead
      ctx.beginPath();
      ctx.moveTo(tipX, y);
      ctx.lineTo(tipX - 9, y - 4.5);
      ctx.lineTo(tipX - 9, y + 4.5);
      ctx.closePath();
      ctx.fill();

      // Label top & bottom pressure values for instant educational clarity
      if (i === arrowCount - 1 || i === 1) {
        ctx.font = 'bold 10px "SpaceMono", monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
        ctx.fillText(`${Math.round(pressureKpa)} kPa`, startX - 6, y);
      }
    }

    // Linear P = ρgh triangle guide line connecting arrow tails
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(damFaceX - 6, waterSurfaceY);
    ctx.lineTo(damFaceX - 6 - (state.waterDepth / DAM_HEIGHT_M) * maxArrowLen, riverbedY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  private drawFoundationBedrock(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    riverbedY: number,
  ): void {
    const rockGrad = ctx.createLinearGradient(0, riverbedY, 0, h);
    rockGrad.addColorStop(0, '#1e2c3a');
    rockGrad.addColorStop(1, '#0c141d');
    ctx.fillStyle = rockGrad;
    ctx.fillRect(0, riverbedY, w, h - riverbedY);

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, riverbedY);
    ctx.lineTo(w, riverbedY);
    ctx.stroke();
  }

  /**
   * Draws a crisp blueprint top-down Arch Plan View inset showing how
   * curving the dam into the water channels thrust sideways into canyon rock.
   */
  private drawArchPlanInset(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    state: SimState,
  ): void {
    ctx.save();
    ctx.fillStyle = 'rgba(9, 20, 34, 0.84)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.2;
    this.roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // Header
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 10px "ChakraPetch", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('ARCH PLAN (TOP VIEW)', x + 8, y + 6);

    const midY = y + h * 0.56;
    const wallTop = y + 26;
    const wallBot = y + h - 14;
    const damX = x + w * 0.54;
    const bow = (state.controls.archCurvature / 100) * 26;

    // Canyon rock abutments (top & bottom banks)
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 8, wallTop - 4, w - 16, 10);
    ctx.fillRect(x + 8, wallBot - 4, w - 16, 10);

    // Reservoir water on left of arch
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.moveTo(x + 8, wallTop + 6);
    ctx.lineTo(damX, wallTop + 6);
    ctx.quadraticCurveTo(damX - bow, midY, damX, wallBot - 4);
    ctx.lineTo(x + 8, wallBot - 4);
    ctx.closePath();
    ctx.fill();

    // Curved Arch Dam wall
    ctx.strokeStyle = state.controls.showHeatmap
      ? this.stressColor(state.maxStressRatio, 1)
      : '#e2e8f0';
    ctx.lineWidth = 5 + (state.controls.baseThickness / 32) * 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(damX, wallTop + 6);
    ctx.quadraticCurveTo(damX - bow, midY, damX, wallBot - 4);
    ctx.stroke();

    // Animated thrust transfer arrows pushing into top & bottom canyon walls
    if (state.controls.archCurvature >= 15) {
      const pulse = 0.65 + 0.35 * Math.sin(state.wavePhase * 3);
      ctx.strokeStyle = `rgba(52, 211, 153, ${pulse})`;
      ctx.lineWidth = 2;
      // Top abutment thrust arrow
      ctx.beginPath();
      ctx.moveTo(damX - bow * 0.35, wallTop + 16);
      ctx.lineTo(damX + 8, wallTop + 2);
      ctx.stroke();
      // Bottom abutment thrust arrow
      ctx.beginPath();
      ctx.moveTo(damX - bow * 0.35, wallBot - 14);
      ctx.lineTo(damX + 8, wallBot);
      ctx.stroke();
    }

    // Bottom caption
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 9px "SpaceMono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    const modeLabel =
      state.controls.archCurvature < 20
        ? 'GRAVITY WALL'
        : state.controls.archCurvature < 65
          ? 'ARCH-GRAVITY'
          : 'CANYON ARCH';
    ctx.fillText(modeLabel, x + w - 8, y + h - 4);
    ctx.restore();
  }

  private stressColor(ratio: number, alpha: number): string {
    if (ratio < 0.65) {
      return `rgba(34, 197, 94, ${alpha})`; // Safe emerald
    }
    if (ratio < 0.9) {
      return `rgba(250, 204, 21, ${alpha})`; // Caution yellow
    }
    return `rgba(239, 68, 68, ${alpha})`; // Critical red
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

/**
 * Renders the live Storm Hydrograph forecast chart onto the dedicated HUD canvas.
 */
export function drawHydrograph(canvas: HTMLCanvasElement, state: SimState): void {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(180, Math.floor(rect.width || 240));
  const h = Math.max(66, Math.floor(rect.height || 84));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const padL = 6;
  const padR = 6;
  const padT = 12;
  const padB = 14;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const dur = state.scenario.durationSeconds;

  // Determine vertical scale from scenario max inflow
  let maxInflow = 650;
  const samples = 64;
  const inflowVals: number[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * dur;
    const v = evaluateHydrographInflow(state.scenario, t);
    inflowVals.push(v);
    if (v > maxInflow) maxInflow = v;
  }
  const yMax = maxInflow * 1.12;

  // Safe channel outflow capacity line (~980 m³/s)
  const safeOutflowY = padT + plotH * (1 - Math.min(1, 980 / yMax));
  ctx.strokeStyle = 'rgba(251, 146, 60, 0.45)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(padL, safeOutflowY);
  ctx.lineTo(w - padR, safeOutflowY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Filled forecast inflow curve
  ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.beginPath();
  ctx.moveTo(padL, padT + plotH);
  for (let i = 0; i <= samples; i++) {
    const x = padL + (i / samples) * plotW;
    const y = padT + plotH * (1 - inflowVals[i] / yMax);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w - padR, padT + plotH);
  ctx.closePath();
  ctx.fill();

  // Forecast inflow stroke
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i <= samples; i++) {
    const x = padL + (i / samples) * plotW;
    const y = padT + plotH * (1 - inflowVals[i] / yMax);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Actual outflow trace (amber)
  if (state.outflowHistory.length > 1) {
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < state.outflowHistory.length; i++) {
      const pt = state.outflowHistory[i];
      const x = padL + Math.min(1, pt.t / dur) * plotW;
      const y = padT + plotH * (1 - Math.min(1, pt.outflow / yMax));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Current time cursor needle
  const nowX = padL + Math.min(1, state.elapsed / dur) * plotW;
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(nowX, padT - 4);
  ctx.lineTo(nowX, padT + plotH);
  ctx.stroke();

  // Legend labels
  ctx.font = 'bold 9px "SpaceMono", monospace';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText(`IN ${Math.round(state.inflowM3s)}`, padL + 2, 1);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fcd34d';
  ctx.fillText(`OUT ${Math.round(state.totalOutflowM3s)} m³/s`, w - padR - 2, 1);

  // Remaining time label
  const rem = Math.max(0, Math.ceil(dur - state.elapsed));
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`${rem}s left`, w - padR - 2, h - 1);
}
