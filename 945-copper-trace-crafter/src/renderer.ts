import type {
  BoardState,
  ComponentDef,
  DrcResult,
  GridPos,
  Layer,
  LevelDef,
  NetDef,
  PadDef,
  Segment,
  SparkEffect,
  ToolMode,
  TraceWidth,
} from './types';

export interface RenderContextState {
  level: LevelDef;
  board: BoardState;
  liveDrc: DrcResult;
  activeLayer: Layer;
  activeWidth: TraceWidth;
  activeTool: ToolMode;
  activeNetId: string | null;
  hoverCell: GridPos | null;
  routingTip: GridPos | null;
  sparks: SparkEffect[];
  drcHighlightCells: GridPos[];
  drcHighlightAge: number;
  fabPassAge: number; // >= 0 when celebrating fabrication pass
  time: number;
}

export interface BoardMetrics {
  originX: number;
  originY: number;
  cellSize: number;
  boardW: number;
  boardH: number;
  padPx: number;
}

const COLORS = {
  solderMaskLight: '#0E5E3F',
  solderMaskDark: '#0B4730',
  solderMaskEdge: '#072E1F',
  gold: '#E6B84C',
  goldHighlight: '#FFF1B8',
  goldShadow: '#9A721C',
  topRed: '#E5484D',
  topRedHighlight: '#FFA3A6',
  bottomBlue: '#3B82F6',
  bottomBlueHighlight: '#93C5FD',
  silkscreen: '#EDF5F0',
  silkscreenDim: 'rgba(237, 245, 240, 0.45)',
  icBody: '#1A2026',
  icBorder: '#323E4A',
  heatGlow: '#F97316',
  heatCore: '#FEF08A',
  emiPurple: '#C084FC',
  emiAmber: '#FBBF24',
};

export class PcbRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private weavePattern: CanvasPattern | null = null;
  public metrics: BoardMetrics = {
    originX: 0,
    originY: 0,
    cellSize: 48,
    boardW: 480,
    boardH: 336,
    padPx: 14,
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.buildWeavePattern();
  }

  private buildWeavePattern(): void {
    const off = document.createElement('canvas');
    off.width = 16;
    off.height = 16;
    const octx = off.getContext('2d');
    if (!octx) return;
    octx.fillStyle = COLORS.solderMaskLight;
    octx.fillRect(0, 0, 16, 16);
    octx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    octx.fillRect(0, 0, 8, 8);
    octx.fillRect(8, 8, 8, 8);
    octx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
    octx.lineWidth = 1;
    octx.beginPath();
    octx.moveTo(0, 4);
    octx.lineTo(16, 4);
    octx.moveTo(4, 0);
    octx.lineTo(4, 16);
    octx.stroke();
    this.weavePattern = this.ctx.createPattern(off, 'repeat');
  }

  resize(width: number, height: number, level: LevelDef): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(width * dpr));
    this.canvas.height = Math.max(1, Math.floor(height * dpr));
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const marginX = width < 520 ? 14 : 28;
    const marginY = height < 420 ? 12 : 24;
    const availW = Math.max(120, width - marginX * 2);
    const availH = Math.max(120, height - marginY * 2);

    const cellSize = Math.floor(
      Math.min(availW / level.cols, availH / level.rows, 84),
    );
    const boardW = cellSize * level.cols;
    const boardH = cellSize * level.rows;
    const originX = Math.floor((width - boardW) / 2);
    const originY = Math.floor((height - boardH) / 2);

    this.metrics = {
      originX,
      originY,
      cellSize,
      boardW,
      boardH,
      padPx: Math.max(10, Math.floor(cellSize * 0.28)),
    };
  }

  screenToGrid(clientX: number, clientY: number, level: LevelDef): GridPos | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left - this.metrics.originX;
    const y = clientY - rect.top - this.metrics.originY;
    const gx = Math.floor(x / this.metrics.cellSize);
    const gy = Math.floor(y / this.metrics.cellSize);
    if (gx < 0 || gy < 0 || gx >= level.cols || gy >= level.rows) {
      return null;
    }
    return { x: gx, y: gy };
  }

  gridToCenter(gx: number, gy: number): { x: number; y: number } {
    return {
      x: this.metrics.originX + (gx + 0.5) * this.metrics.cellSize,
      y: this.metrics.originY + (gy + 0.5) * this.metrics.cellSize,
    };
  }

  render(state: RenderContextState): void {
    const { ctx } = this;
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    ctx.clearRect(0, 0, w, h);

    // Draw dark electronics workbench mat behind PCB
    this.drawWorkbenchBackdrop(w, h);

    // Draw PCB substrate
    this.drawBoardSubstrate(state.level);

    // Draw grid dots & subtle coordinates
    this.drawGrid(state.level);

    // Draw mounting holes / keepouts
    this.drawKeepouts(state.level);

    // Draw Bottom-Blue traces first (underneath)
    this.drawTraces(state, 'bottom');

    // Draw Top-Red traces second (on top)
    this.drawTraces(state, 'top');

    // Draw Overheating thermal glow on narrow power traces
    this.drawOverheatedEffects(state);

    // Draw Vias
    this.drawVias(state);

    // Draw Components & Gold Pads
    this.drawComponents(state);

    // Draw Crosstalk EMI interference arcs
    this.drawCrosstalkWaves(state);

    // Draw Hover / Routing cursor preview
    this.drawHoverPreview(state);

    // Draw DRC Failure Highlights
    this.drawDrcHighlights(state);

    // Draw Short-Circuit Spark Popups
    this.drawSparks(state);

    // Draw Fabrication Passed Sheen & Stamp
    if (state.fabPassAge >= 0) {
      this.drawFabricationPass(state);
    }
  }

  private drawWorkbenchBackdrop(w: number, h: number): void {
    const { ctx } = this;
    const grad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.45,
      40,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.75,
    );
    grad.addColorStop(0, '#10241D');
    grad.addColorStop(1, '#07120E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  private drawBoardSubstrate(level: LevelDef): void {
    const { ctx, metrics } = this;
    const pad = 10;
    const bx = metrics.originX - pad;
    const by = metrics.originY - pad;
    const bw = metrics.boardW + pad * 2;
    const bh = metrics.boardH + pad * 2;
    const r = 12;

    // Drop shadow beneath fiberglass PCB
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = COLORS.solderMaskDark;
    this.roundRect(bx, by, bw, bh, r);
    ctx.fill();
    ctx.restore();

    // Main emerald solder mask with fiberglass weave
    ctx.save();
    this.roundRect(bx, by, bw, bh, r);
    ctx.clip();

    const grad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    grad.addColorStop(0, COLORS.solderMaskLight);
    grad.addColorStop(1, COLORS.solderMaskDark);
    ctx.fillStyle = grad;
    ctx.fillRect(bx, by, bw, bh);

    if (this.weavePattern) {
      ctx.fillStyle = this.weavePattern;
      ctx.fillRect(bx, by, bw, bh);
    }

    // Subtle gold edge connector fingers along bottom edge
    const fingerCount = Math.min(8, Math.max(4, Math.floor(level.cols / 2)));
    const fingerW = 10;
    const fingerGap = 6;
    const totalFingerW = fingerCount * (fingerW + fingerGap);
    const startFX = bx + (bw - totalFingerW) / 2;
    ctx.fillStyle = 'rgba(230, 184, 76, 0.35)';
    for (let i = 0; i < fingerCount; i++) {
      ctx.fillRect(startFX + i * (fingerW + fingerGap), by + bh - 5, fingerW, 6);
    }

    ctx.restore();

    // Chamfered fiberglass board rim + white silkscreen border
    ctx.strokeStyle = '#1D8058';
    ctx.lineWidth = 2;
    this.roundRect(bx, by, bw, bh, r);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(237, 245, 240, 0.25)';
    ctx.lineWidth = 1;
    this.roundRect(bx + 5, by + 5, bw - 10, bh - 10, r - 4);
    ctx.stroke();

    // Corner fiducial marks & silkscreen board stamp
    ctx.fillStyle = 'rgba(237, 245, 240, 0.55)';
    ctx.font = '600 9px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      `PCB-0${level.id} // ${level.title.toUpperCase()}`,
      bx + 12,
      by + 2,
    );
    ctx.textAlign = 'right';
    ctx.fillText('2-LAYER FR-4', bx + bw - 12, by + 2);
  }

  private drawGrid(level: LevelDef): void {
    const { ctx, metrics } = this;
    const { originX, originY, cellSize } = metrics;

    // Faint grid hairlines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= level.cols; c++) {
      const x = originX + c * cellSize;
      ctx.moveTo(x, originY);
      ctx.lineTo(x, originY + metrics.boardH);
    }
    for (let r = 0; r <= level.rows; r++) {
      const y = originY + r * cellSize;
      ctx.moveTo(originX, y);
      ctx.lineTo(originX + metrics.boardW, y);
    }
    ctx.stroke();

    // Crisp center alignment dots in each routable cell
    ctx.fillStyle = 'rgba(230, 184, 76, 0.22)';
    for (let y = 0; y < level.rows; y++) {
      for (let x = 0; x < level.cols; x++) {
        const cx = originX + (x + 0.5) * cellSize;
        const cy = originY + (y + 0.5) * cellSize;
        ctx.beginPath();
        ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawKeepouts(level: LevelDef): void {
    const { ctx, metrics } = this;
    const rOuter = metrics.cellSize * 0.34;
    const rInner = metrics.cellSize * 0.19;

    for (const k of level.keepouts) {
      const c = this.gridToCenter(k.x, k.y);
      // Striped keepout box
      ctx.save();
      ctx.strokeStyle = 'rgba(230, 184, 76, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(
        c.x - metrics.cellSize * 0.44,
        c.y - metrics.cellSize * 0.44,
        metrics.cellSize * 0.88,
        metrics.cellSize * 0.88,
      );
      ctx.restore();

      // Brass mounting ring
      ctx.beginPath();
      ctx.arc(c.x, c.y, rOuter, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.goldShadow;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = COLORS.gold;
      ctx.stroke();

      // Drill hole center
      ctx.beginPath();
      ctx.arc(c.x, c.y, rInner, 0, Math.PI * 2);
      ctx.fillStyle = '#07120E';
      ctx.fill();
    }
  }

  private drawTraces(state: RenderContextState, layer: Layer): void {
    const { ctx, metrics } = this;
    const isTop = layer === 'top';
    const isDimmed = state.activeLayer !== layer;
    const baseColor = isTop ? COLORS.topRed : COLORS.bottomBlue;
    const hiColor = isTop ? COLORS.topRedHighlight : COLORS.bottomBlueHighlight;

    const segs = state.board.segments.filter((s) => s.layer === layer);
    if (segs.length === 0) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = isDimmed ? 0.58 : 0.96;

    // Slight drop shadow on Top layer so crossings pop in 3D depth
    if (isTop) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
    }

    for (const seg of segs) {
      const a = this.gridToCenter(seg.ax, seg.ay);
      const b = this.gridToCenter(seg.bx, seg.by);
      const thickness =
        seg.width === 'power'
          ? Math.max(10, metrics.cellSize * 0.34)
          : Math.max(5, metrics.cellSize * 0.16);

      // Outer metallic trace stroke
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = thickness;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Inner specular copper glint
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = hiColor;
      ctx.globalAlpha = isDimmed ? 0.25 : 0.45;
      ctx.lineWidth = Math.max(1.5, thickness * 0.28);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawOverheatedEffects(state: RenderContextState): void {
    const { ctx, metrics } = this;
    const segs = state.liveDrc.overheatedSegments;
    if (segs.length === 0) return;

    const pulse = 0.55 + 0.45 * Math.sin(state.time * 7.5);
    ctx.save();
    ctx.lineCap = 'round';
    for (const seg of segs) {
      const a = this.gridToCenter(seg.ax, seg.ay);
      const b = this.gridToCenter(seg.bx, seg.by);

      ctx.shadowColor = COLORS.heatGlow;
      ctx.shadowBlur = 14 + pulse * 10;
      ctx.strokeStyle = `rgba(249, 115, 22, ${0.55 + pulse * 0.4})`;
      ctx.lineWidth = Math.max(11, metrics.cellSize * 0.32);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = COLORS.heatCore;
      ctx.lineWidth = Math.max(3, metrics.cellSize * 0.09);
      ctx.setLineDash([4, 4]);
      ctx.lineDashOffset = -state.time * 24;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawVias(state: RenderContextState): void {
    const { ctx, metrics } = this;
    for (const via of state.board.vias) {
      const c = this.gridToCenter(via.x, via.y);
      const outerR =
        via.width === 'power'
          ? metrics.cellSize * 0.28
          : metrics.cellSize * 0.23;
      const holeR = outerR * 0.46;

      // Subtle copper halo showing dual-layer connection
      ctx.beginPath();
      ctx.arc(c.x, c.y, outerR + 2.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(230, 184, 76, 0.25)';
      ctx.fill();

      // Gold annular ring
      ctx.beginPath();
      ctx.arc(c.x, c.y, outerR, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.gold;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = COLORS.goldHighlight;
      ctx.stroke();

      // Drilled center hole
      ctx.beginPath();
      ctx.arc(c.x, c.y, holeR, 0, Math.PI * 2);
      ctx.fillStyle = '#07130E';
      ctx.fill();
    }
  }

  private drawComponents(state: RenderContextState): void {
    const { level, liveDrc } = state;
    const netMap = new Map(level.nets.map((n) => [n.id, n]));

    for (const comp of level.components) {
      this.drawSingleComponent(comp, state, netMap);
    }

    // Draw all gold pads on top so they are crisp and immediately clickable
    for (const comp of level.components) {
      for (const pad of comp.pads) {
        const net = netMap.get(pad.netId);
        const isUnconnected = liveDrc.unconnectedPads.some(
          (p) => p.x === pad.x && p.y === pad.y,
        );
        this.drawPad(pad, net, state, isUnconnected);
      }
    }
  }

  private drawSingleComponent(
    comp: ComponentDef,
    state: RenderContextState,
    _netMap: Map<string, NetDef>,
  ): void {
    const { ctx, metrics } = this;
    const { originX, originY, cellSize } = metrics;
    const inset = Math.max(4, cellSize * 0.1);
    const rx = originX + comp.x * cellSize + inset;
    const ry = originY + comp.y * cellSize + inset;
    const rw = comp.w * cellSize - inset * 2;
    const rh = comp.h * cellSize - inset * 2;

    // White silkscreen outline around footprint
    ctx.save();
    ctx.strokeStyle = COLORS.silkscreenDim;
    ctx.lineWidth = 1.5;
    this.roundRect(rx - 3, ry - 3, rw + 6, rh + 6, 7);
    ctx.stroke();

    // IC chip package shadow & matte epoxy body
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;

    const grad = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
    if (comp.type === 'battery') {
      grad.addColorStop(0, '#4B5563');
      grad.addColorStop(1, '#1F2937');
    } else if (comp.type === 'clock') {
      grad.addColorStop(0, '#64748B');
      grad.addColorStop(1, '#334155');
    } else if (comp.type === 'motor') {
      grad.addColorStop(0, '#374151');
      grad.addColorStop(1, '#18202B');
    } else {
      grad.addColorStop(0, '#252E37');
      grad.addColorStop(1, COLORS.icBody);
    }
    ctx.fillStyle = grad;
    this.roundRect(rx, ry, rw, rh, 6);
    ctx.fill();
    ctx.restore();

    // Package bevel highlight
    ctx.strokeStyle = COLORS.icBorder;
    ctx.lineWidth = 1.5;
    this.roundRect(rx, ry, rw, rh, 6);
    ctx.stroke();

    // Component-specific tactile details
    if (comp.type === 'led') {
      const ledOn =
        state.fabPassAge >= 0 || state.liveDrc.connectedNets === state.level.nets.length;
      const cx = rx + rw * 0.66;
      const cy = ry + rh * 0.32;
      const lr = Math.min(rw, rh) * 0.16;
      ctx.save();
      if (ledOn) {
        ctx.shadowColor = '#34D399';
        ctx.shadowBlur = 18;
      }
      ctx.beginPath();
      ctx.arc(cx, cy, lr, 0, Math.PI * 2);
      ctx.fillStyle = ledOn ? '#34D399' : '#064E3B';
      ctx.fill();
      ctx.strokeStyle = ledOn ? '#A7F3D0' : '#10B981';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    } else if (comp.type === 'mcu') {
      // Pin-1 orientation notch
      ctx.beginPath();
      ctx.arc(rx + 10, ry + 10, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(237, 245, 240, 0.45)';
      ctx.fill();
    } else if (comp.type === 'vreg') {
      // Metal heatsink tab on left edge
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(rx + 2, ry + 4, 7, rh - 8);
    }

    // Silkscreen label positioned away from pads
    const padSideRight = comp.pads.some((p) => p.x === comp.x + comp.w - 1);
    const padSideLeft = comp.pads.some((p) => p.x === comp.x);
    let labelX = rx + rw * 0.5;
    if (padSideRight && !padSideLeft && comp.w >= 2) {
      labelX = rx + rw * 0.34;
    } else if (padSideLeft && !padSideRight && comp.w >= 2) {
      labelX = rx + rw * 0.66;
    }
    const labelY = comp.type === 'led' ? ry + rh * 0.64 : ry + rh * 0.5;

    ctx.save();
    ctx.fillStyle = COLORS.silkscreen;
    const titlePx = Math.max(10, Math.min(15, Math.floor(cellSize * 0.25)));
    ctx.font = `700 ${titlePx}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(comp.label, labelX, comp.sublabel && rh > 48 ? labelY - 7 : labelY);

    if (comp.sublabel && rh > 48) {
      ctx.fillStyle = 'rgba(237, 245, 240, 0.62)';
      const subPx = Math.max(8, Math.min(11, Math.floor(cellSize * 0.17)));
      ctx.font = `500 ${subPx}px "Chakra Petch", sans-serif`;
      ctx.fillText(comp.sublabel, labelX, labelY + 9);
    }
    ctx.restore();
  }

  private drawPad(
    pad: PadDef,
    net: NetDef | undefined,
    state: RenderContextState,
    isUnconnected: boolean,
  ): void {
    const { ctx, metrics } = this;
    const c = this.gridToCenter(pad.x, pad.y);
    const r = metrics.padPx;
    const isTarget = state.activeNetId !== null && state.activeNetId === pad.netId;
    const badgeColor = net?.badgeColor ?? COLORS.gold;

    // Pulsing guide ring when player is actively routing this net
    if (isTarget) {
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 8);
      ctx.save();
      ctx.beginPath();
      ctx.arc(c.x, c.y, r + 4 + pulse * 5, 0, Math.PI * 2);
      ctx.strokeStyle = badgeColor;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.55 + pulse * 0.45;
      ctx.stroke();
      ctx.restore();
    } else if (isUnconnected && state.level.id === 1 && state.board.segments.length === 0 && pad.netId === 'LED_SIG') {
      // Gentle onboarding beacon on Level 1 first pad
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 5);
      ctx.save();
      ctx.beginPath();
      ctx.arc(c.x, c.y, r + 4 + pulse * 6, 0, Math.PI * 2);
      ctx.strokeStyle = '#FFF1B8';
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = 0.45 + pulse * 0.45;
      ctx.stroke();
      ctx.restore();
    }

    // Net-colored identification halo
    ctx.beginPath();
    ctx.arc(c.x, c.y, r + 2.5, 0, Math.PI * 2);
    ctx.fillStyle = badgeColor;
    ctx.globalAlpha = 0.32;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Gold plated pad body (square-rounded for power nets, octagonal/round for signal)
    ctx.save();
    ctx.fillStyle = COLORS.gold;
    ctx.strokeStyle = COLORS.goldHighlight;
    ctx.lineWidth = 1.6;
    if (net?.kind === 'power') {
      this.roundRect(c.x - r, c.y - r, r * 2, r * 2, 4);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Inner dark solder hole
    ctx.beginPath();
    ctx.arc(c.x, c.y, r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = '#091E16';
    ctx.fill();

    // Crisp net/pin badge right on or beside the pad
    ctx.save();
    const fontPx = Math.max(8, Math.min(11, Math.floor(metrics.cellSize * 0.19)));
    ctx.font = `700 ${fontPx}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tagText = net?.kind === 'power' ? `⚡${pad.pinLabel}` : pad.pinLabel;
    const tw = ctx.measureText(tagText).width + 6;
    const th = fontPx + 4;
    const ty = c.y - r - th * 0.55;
    ctx.fillStyle = 'rgba(7, 18, 14, 0.88)';
    this.roundRect(c.x - tw / 2, ty - th / 2, tw, th, 3);
    ctx.fill();
    ctx.strokeStyle = badgeColor;
    ctx.lineWidth = 1;
    this.roundRect(c.x - tw / 2, ty - th / 2, tw, th, 3);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(tagText, c.x, ty + 0.5);
    ctx.restore();
  }

  private drawCrosstalkWaves(state: RenderContextState): void {
    const pairs = state.liveDrc.crosstalkPairs;
    if (pairs.length === 0) return;

    const { ctx } = this;
    ctx.save();
    for (let i = 0; i < pairs.length; i++) {
      const p = pairs[i];
      const ca = this.gridToCenter(p.a.x, p.a.y);
      const cb = this.gridToCenter(p.b.x, p.b.y);
      const mx = (ca.x + cb.x) * 0.5;
      const my = (ca.y + cb.y) * 0.5;
      const phase = state.time * 10 + i * 1.3;

      // Glowing EMI interference arc
      ctx.strokeStyle = i % 2 === 0 ? COLORS.emiPurple : COLORS.emiAmber;
      ctx.shadowColor = COLORS.emiPurple;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const steps = 8;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const bx = ca.x + (cb.x - ca.x) * t;
        const by = ca.y + (cb.y - ca.y) * t;
        const amp = Math.sin(t * Math.PI) * 7 * Math.sin(phase + t * 9);
        const dx = cb.x - ca.x;
        const dy = cb.y - ca.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const px = bx + nx * amp;
        const py = by + ny * amp;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Small EMI pulse ring at midpoint
      const r = 4 + 3 * (0.5 + 0.5 * Math.sin(phase));
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawHoverPreview(state: RenderContextState): void {
    const { hoverCell, activeLayer, activeTool, activeWidth } = state;
    if (!hoverCell) return;
    const { ctx, metrics } = this;
    const c = this.gridToCenter(hoverCell.x, hoverCell.y);
    const half = metrics.cellSize * 0.44;

    ctx.save();
    if (activeTool === 'erase') {
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(c.x - half, c.y - half, half * 2, half * 2);
    } else if (activeTool === 'via') {
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, metrics.cellSize * 0.27, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const col = activeLayer === 'top' ? COLORS.topRed : COLORS.bottomBlue;
      ctx.strokeStyle = col;
      ctx.lineWidth = activeWidth === 'power' ? 3 : 1.8;
      ctx.globalAlpha = 0.75;
      this.roundRect(c.x - half, c.y - half, half * 2, half * 2, 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawDrcHighlights(state: RenderContextState): void {
    if (state.drcHighlightCells.length === 0 || state.drcHighlightAge > 6) return;
    const { ctx, metrics } = this;
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 9);
    const fade = Math.max(0, 1 - Math.max(0, state.drcHighlightAge - 4) / 2);

    ctx.save();
    ctx.globalAlpha = (0.55 + pulse * 0.45) * fade;
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.6;
    const r = metrics.cellSize * 0.45;
    for (const cell of state.drcHighlightCells) {
      const c = this.gridToCenter(cell.x, cell.y);
      ctx.beginPath();
      ctx.arc(c.x, c.y, r + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSparks(state: RenderContextState): void {
    const { ctx } = this;
    for (const sp of state.sparks) {
      const t = Math.min(1, sp.age / sp.duration);
      const alpha = 1 - t * t;
      const c = this.gridToCenter(sp.x, sp.y);

      ctx.save();
      ctx.globalAlpha = alpha;

      // Electric lightning bolts radiating from collision
      const boltCount = 7;
      for (let i = 0; i < boltCount; i++) {
        const ang = (i / boltCount) * Math.PI * 2 + sp.seed;
        const len = (14 + 26 * t) * (0.7 + 0.3 * Math.sin(i * 3.1 + sp.seed));
        const mx = c.x + Math.cos(ang + 0.25) * (len * 0.55);
        const my = c.y + Math.sin(ang + 0.25) * (len * 0.55);
        const ex = c.x + Math.cos(ang) * len;
        const ey = c.y + Math.sin(ang) * len;

        ctx.strokeStyle = i % 2 === 0 ? '#FEF08A' : '#38BDF8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(mx, my);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      // Bright flash core
      ctx.beginPath();
      ctx.arc(c.x, c.y, 8 * (1 - t * 0.5), 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      // Floating "SHORT CIRCUIT!" badge
      const floatY = c.y - 24 - t * 22;
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      const tw = ctx.measureText(sp.text).width + 16;
      const th = 22;
      ctx.fillStyle = 'rgba(127, 29, 29, 0.94)';
      this.roundRect(c.x - tw / 2, floatY - th / 2, tw, th, 6);
      ctx.fill();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.6;
      this.roundRect(c.x - tw / 2, floatY - th / 2, tw, th, 6);
      ctx.stroke();

      ctx.fillStyle = '#FEF08A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sp.text, c.x, floatY + 0.5);
      ctx.restore();
    }
  }

  private drawFabricationPass(state: RenderContextState): void {
    const { ctx, metrics } = this;
    const age = state.fabPassAge;
    const pad = 10;
    const bx = metrics.originX - pad;
    const by = metrics.originY - pad;
    const bw = metrics.boardW + pad * 2;
    const bh = metrics.boardH + pad * 2;

    // 1. Diagonal glossy solder-mask sheen sweep
    if (age < 1.2) {
      const sweepT = age / 1.2;
      ctx.save();
      this.roundRect(bx, by, bw, bh, 12);
      ctx.clip();
      const sx = bx - bw * 0.3 + sweepT * (bw * 1.6);
      const grad = ctx.createLinearGradient(sx - 60, by, sx + 60, by + bh);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      grad.addColorStop(0.5, 'rgba(167, 243, 208, 0.34)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(bx, by, bw, bh);
      ctx.restore();
    }

    // 2. Crisp angled green "FABRICATION PASSED" stamp
    const stampT = Math.min(1, age / 0.32);
    const scale = 1.5 - 0.5 * this.easeOutBack(stampT);
    const cx = bx + bw * 0.5;
    const cy = by + bh * 0.5;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.1);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.min(1, age / 0.18);

    const w = Math.min(bw * 0.82, 310);
    const h = 62;
    ctx.fillStyle = 'rgba(6, 78, 59, 0.92)';
    this.roundRect(-w / 2, -h / 2, w, h, 10);
    ctx.fill();

    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 3.5;
    this.roundRect(-w / 2, -h / 2, w, h, 10);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(167, 243, 208, 0.55)';
    ctx.lineWidth = 1.2;
    this.roundRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 6);
    ctx.stroke();

    ctx.fillStyle = '#ECFDF5';
    ctx.font = '700 20px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FABRICATION PASSED', 0, -6);

    ctx.fillStyle = '#6EE7B7';
    ctx.font = '600 11px "Chakra Petch", sans-serif';
    ctx.fillText('0 DRC ERRORS • READY FOR PRODUCTION', 0, 14);
    ctx.restore();
  }

  private easeOutBack(x: number): number {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  private roundRect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    const { ctx } = this;
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
}
