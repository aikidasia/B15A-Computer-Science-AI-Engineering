import {
  HeatmapPoint,
  LevelDef,
  Particle,
  RippleEffect,
  ToolId,
  Widget,
} from './types';

export interface BoardMetrics {
  frameX: number;
  frameY: number;
  frameW: number;
  frameH: number;
  gridX: number;
  gridY: number;
  gridW: number;
  gridH: number;
  cellW: number;
  cellH: number;
  headerH: number;
}

export interface RenderState {
  screen: 'title' | 'playing' | 'gameover';
  level: LevelDef;
  widgets: Widget[];
  activeTool: ToolId;
  selectedWidgetId: string | null;
  hoveredWidgetId: string | null;
  highlightWidgetId: string | null;
  draggingWidgetId: string | null;
  dragCol: number;
  dragRow: number;
  colorblindLens: boolean;
  simRunning: boolean;
  simCursorX: number;
  simCursorY: number;
  simThought: string;
  simActive: boolean;
  heatmap: HeatmapPoint[];
  ripples: RippleEffect[];
  particles: Particle[];
  time: number;
}

export class StudioRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public width = 1280;
  public height = 720;
  public dpr = 1;
  public board: BoardMetrics = {
    frameX: 0,
    frameY: 0,
    frameW: 480,
    frameH: 560,
    gridX: 0,
    gridY: 0,
    gridW: 440,
    gridH: 500,
    cellW: 36,
    cellH: 31,
    headerH: 36,
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context');
    }
    this.ctx = ctx;
  }

  public resize(gridCols: number, gridRows: number): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.computeBoardLayout(gridCols, gridRows);
  }

  public computeBoardLayout(gridCols: number, gridRows: number): void {
    const isShort = this.height < 480;
    const isNarrow = this.width < 680;
    let topReserve = isShort ? 104 : isNarrow ? 164 : 148;
    let bottomReserve = isShort ? 58 : isNarrow ? 116 : 82;

    const topEl = document.getElementById('top-stack');
    const botEl = document.getElementById('bottom-dock');
    if (topEl) {
      const r = topEl.getBoundingClientRect();
      if (r.height > 0) topReserve = Math.ceil(r.bottom + 8);
    }
    if (botEl) {
      const r = botEl.getBoundingClientRect();
      if (r.height > 0) bottomReserve = Math.ceil(this.height - r.top + 8);
    }

    const sidePad = isNarrow ? 10 : 28;

    const availW = Math.max(220, this.width - sidePad * 2);
    const availH = Math.max(180, this.height - topReserve - bottomReserve);

    const headerH = isShort ? 28 : 36;
    const padX = isShort ? 10 : 16;
    const padY = isShort ? 8 : 12;

    const targetAspect = gridCols / gridRows; // 12 / 16 = 0.75
    let gridW = availW - padX * 2;
    let gridH = availH - headerH - padY * 2;

    if (gridW / gridH > targetAspect) {
      gridW = gridH * targetAspect;
    } else {
      gridH = gridW / targetAspect;
    }

    // Cap max width so it looks like a crisp studio device/app mockup
    const maxGridW = Math.min(540, availW - padX * 2);
    if (gridW > maxGridW) {
      gridW = maxGridW;
      gridH = gridW / targetAspect;
    }

    const frameW = gridW + padX * 2;
    const frameH = gridH + headerH + padY * 2;
    const frameX = Math.round((this.width - frameW) * 0.5);
    const frameY = Math.round(topReserve + (availH - frameH) * 0.5);

    this.board = {
      frameX,
      frameY,
      frameW,
      frameH,
      gridX: frameX + padX,
      gridY: frameY + headerH + padY,
      gridW,
      gridH,
      cellW: gridW / gridCols,
      cellH: gridH / gridRows,
      headerH,
    };
  }

  public gridToPx(col: number, row: number): { x: number; y: number } {
    return {
      x: this.board.gridX + col * this.board.cellW,
      y: this.board.gridY + row * this.board.cellH,
    };
  }

  public pxToGrid(px: number, py: number): { col: number; row: number } {
    return {
      col: (px - this.board.gridX) / this.board.cellW,
      row: (py - this.board.gridY) / this.board.cellH,
    };
  }

  public render(state: RenderState): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this.drawStudioBackground(ctx, state.time);

    if (state.screen === 'title') {
      this.drawTitleAmbientWireframes(ctx, state.time);
    }

    // Always draw the live wireframe studio board behind overlays so title screen feels alive
    this.drawDeviceFrame(ctx, state);
    this.drawTabArrows(ctx, state);
    this.drawWidgets(ctx, state);
    this.drawRipples(ctx, state);
    this.drawHeatmap(ctx, state);

    if (state.simActive) {
      this.drawSimCursor(ctx, state);
    }

    this.drawParticles(ctx, state.particles);

    ctx.restore();
  }

  private drawStudioBackground(ctx: CanvasRenderingContext2D, time: number): void {
    // Deep slate blueprint studio backdrop
    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.45,
      40,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.78
    );
    grad.addColorStop(0, '#132038');
    grad.addColorStop(1, '#090f1c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Blueprint grid lines
    const step = 32;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.065)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = (this.width % step) * 0.5; x < this.width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = (this.height % step) * 0.5; y < this.height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();

    // Subtle floating blueprint crosshair pulses
    const pulse = 0.08 + 0.04 * Math.sin(time * 1.4);
    ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
    for (let x = step * 2; x < this.width; x += step * 4) {
      for (let y = step * 2; y < this.height; y += step * 4) {
        ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      }
    }
  }

  private drawTitleAmbientWireframes(ctx: CanvasRenderingContext2D, time: number): void {
    // Glowing animated gaze trail orbiting softly in the background on the title screen
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const a = time * 0.55 + i * 1.05;
      const gx = this.width * 0.5 + Math.cos(a) * Math.min(340, this.width * 0.32);
      const gy = this.height * 0.5 + Math.sin(a * 1.3) * Math.min(200, this.height * 0.25);
      const rg = ctx.createRadialGradient(gx, gy, 4, gx, gy, 88);
      if (i % 2 === 0) {
        rg.addColorStop(0, 'rgba(245, 158, 11, 0.22)');
        rg.addColorStop(0.5, 'rgba(239, 68, 68, 0.09)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
      } else {
        rg.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
      }
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(gx, gy, 88, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawDeviceFrame(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const b = this.board;

    // Outer studio glow
    ctx.save();
    ctx.shadowColor = 'rgba(14, 165, 233, 0.22)';
    ctx.shadowBlur = 32;
    this.roundRect(ctx, b.frameX, b.frameY, b.frameW, b.frameH, 16);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.restore();

    // Frame border
    this.roundRect(ctx, b.frameX, b.frameY, b.frameW, b.frameH, 16);
    ctx.strokeStyle = state.colorblindLens ? '#f59e0b' : 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Device top bar
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(b.frameX, b.frameY, b.frameW, b.headerH, [16, 16, 0, 0]);
    ctx.fillStyle = '#1e293b';
    ctx.fill();

    // Window dots
    const dotY = b.frameY + b.headerH * 0.5;
    const dotColors = ['#ef4444', '#f59e0b', '#22c55e'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = dotColors[i];
      ctx.beginPath();
      ctx.arc(b.frameX + 16 + i * 13, dotY, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Device title
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 12px "SpaceMono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const titleStr = state.colorblindLens
      ? `${state.level.deviceTitle} [COLORBLIND SIM]`
      : state.level.deviceTitle;
    ctx.fillText(titleStr, b.frameX + b.frameW * 0.5 + 10, dotY);
    ctx.restore();

    // Inner clean studio wireframe screen surface (light crisp paper/app background)
    this.roundRect(ctx, b.gridX, b.gridY, b.gridW, b.gridH, 10);
    ctx.fillStyle = state.colorblindLens ? '#f3f1e8' : '#f8fafc';
    ctx.fill();

    // Tiling grid inside device
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 1; c < state.level.gridCols; c++) {
      const x = b.gridX + c * b.cellW;
      ctx.moveTo(x, b.gridY);
      ctx.lineTo(x, b.gridY + b.gridH);
    }
    for (let r = 1; r < state.level.gridRows; r++) {
      const y = b.gridY + r * b.cellH;
      ctx.moveTo(b.gridX, y);
      ctx.lineTo(b.gridX + b.gridW, y);
    }
    ctx.stroke();
  }

  private drawTabArrows(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const tabbed = state.widgets
      .filter((w) => !w.removed && w.tabOrder !== null)
      .sort((a, b) => (a.tabOrder ?? 0) - (b.tabOrder ?? 0));

    if (tabbed.length < 2) return;

    ctx.save();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    for (let i = 0; i < tabbed.length - 1; i++) {
      const a = tabbed[i];
      const b = tabbed[i + 1];
      const p1 = this.gridToPx(a.col + a.colSpan * 0.12, a.row + a.rowSpan * 0.5);
      const p2 = this.gridToPx(b.col + b.colSpan * 0.12, b.row + b.rowSpan * 0.5);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.quadraticCurveTo(Math.min(p1.x, p2.x) - 24, (p1.y + p2.y) * 0.5, p2.x, p2.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawWidgets(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const ordered = [...state.widgets].sort((a, b) => {
      if (a.id === state.draggingWidgetId) return 1;
      if (b.id === state.draggingWidgetId) return -1;
      return 0;
    });

    for (const w of ordered) {
      if (w.removed) continue;
      this.drawSingleWidget(ctx, w, state);
    }
  }

  private drawSingleWidget(ctx: CanvasRenderingContext2D, w: Widget, state: RenderState): void {
    const isDragging = state.draggingWidgetId === w.id;
    const col = isDragging ? state.dragCol : w.col;
    const row = isDragging ? state.dragRow : w.row;

    const pad = 3;
    const x = this.board.gridX + col * this.board.cellW + pad;
    const y = this.board.gridY + row * this.board.cellH + pad;
    const width = w.colSpan * this.board.cellW - pad * 2;
    const height = w.rowSpan * this.board.cellH - pad * 2;
    const radius = Math.min(10, height * 0.28);

    const isHovered = state.hoveredWidgetId === w.id;
    const isHighlighted = state.highlightWidgetId === w.id;
    const cb = state.colorblindLens;

    ctx.save();

    // Drag ghost alignment guides
    if (isDragging) {
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, this.board.gridY);
      ctx.lineTo(x, this.board.gridY + this.board.gridH);
      ctx.moveTo(this.board.gridX, y);
      ctx.lineTo(this.board.gridX + this.board.gridW, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowColor = 'rgba(14, 165, 233, 0.45)';
      ctx.shadowBlur = 16;
    }

    // Determine palette based on widget type & contrast mode
    let bg = '#ffffff';
    let border = '#cbd5e1';
    let textColor = '#0f172a';
    let subColor = '#475569';
    let borderW = 1.5;

    if (w.type === 'header') {
      bg = '#0f172a';
      border = '#334155';
      textColor = '#f8fafc';
      subColor = '#94a3b8';
    } else if (w.type === 'clutter') {
      const flash = 0.5 + 0.5 * Math.sin(state.time * 7.5);
      bg = cb
        ? `rgba(180, 155, 55, ${0.82 + flash * 0.16})`
        : `rgba(${Math.round(234 + flash * 20)}, ${Math.round(88 + flash * 50)}, 12, 0.94)`;
      border = cb ? '#927b20' : '#facc15';
      textColor = '#ffffff';
      subColor = '#fef08a';
      borderW = 2;
    } else if (w.type === 'primary_btn') {
      if (w.contrastMode === 'low') {
        bg = '#e2e8f0';
        border = '#cbd5e1';
        textColor = '#94a3b8';
      } else if (w.contrastMode === 'confusing_rg') {
        // Under deuteranopia, muted green and muted red collapse into nearly identical olive-ochre!
        bg = cb ? '#9e8f3a' : '#2e9e5b';
        border = cb ? '#7c702b' : '#247f48';
        textColor = '#f8fafc';
      } else {
        // High-contrast colorblind-safe royal blue
        bg = '#1d4ed8';
        border = '#1e3a8a';
        textColor = '#ffffff';
        borderW = 2;
      }
    } else if (w.type === 'secondary_btn') {
      if (w.contrastMode === 'confusing_rg') {
        bg = cb ? '#9a8b38' : '#c2413b';
        border = cb ? '#786c29' : '#992f2b';
        textColor = '#f8fafc';
      } else {
        bg = '#f1f5f9';
        border = '#64748b';
        textColor = '#334155';
        borderW = 1.8;
      }
    } else if (w.type === 'input' || w.type === 'route_card') {
      if (w.contrastMode === 'low') {
        bg = '#f1f5f9';
        border = '#e2e8f0';
        textColor = '#94a3b8';
        subColor = '#cbd5e1';
      } else {
        bg = '#ffffff';
        border = w.type === 'route_card' ? '#0284c7' : '#64748b';
        textColor = '#0f172a';
        subColor = '#475569';
        borderW = 1.8;
      }
    } else if (w.type === 'door_panel') {
      bg = w.affordanceFixed ? '#ecfdf5' : '#fef2f2';
      border = w.affordanceFixed ? '#10b981' : '#ef4444';
      textColor = '#0f172a';
      subColor = w.affordanceFixed ? '#047857' : '#b91c1c';
      borderW = 2;
    }

    // Inline red-pulsing error highlight!
    const hasErrorPulse = (w.errorPulseTimer ?? 0) > 0;
    if (hasErrorPulse) {
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 16);
      border = `rgba(239, 68, 68, ${0.7 + pulse * 0.3})`;
      borderW = 3;
      ctx.shadowColor = 'rgba(239, 68, 68, 0.55)';
      ctx.shadowBlur = 12;
    }

    // Focus glow when Tabbed
    if ((w.focusGlowTimer ?? 0) > 0) {
      border = '#0284c7';
      borderW = 3;
      ctx.shadowColor = 'rgba(56, 189, 248, 0.65)';
      ctx.shadowBlur = 12;
    }

    // Draw widget box
    this.roundRect(ctx, x, y, width, height, radius);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = borderW;
    ctx.strokeStyle = border;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Special Norman Door graphic inside door_panel
    if (w.type === 'door_panel') {
      this.drawDoorGraphic(ctx, x, y, width, height, w.affordanceFixed);
    } else {
      // Widget typography
      const fontSize = Math.max(10, Math.min(15, height * 0.34, width * 0.14));
      ctx.fillStyle = textColor;
      ctx.textBaseline = 'middle';

      let displayLabel = w.label;
      if (w.type === 'primary_btn' && !w.affordanceFixed) {
        displayLabel = w.sublabel || '?';
      } else if (w.type === 'primary_btn' && w.contrastMode === 'high') {
        displayLabel = `✓ ${w.label}`;
      } else if (w.type === 'secondary_btn' && w.contrastMode === 'high') {
        displayLabel = `✕ ${w.label}`;
      }

      if (w.type === 'primary_btn' || w.type === 'secondary_btn') {
        ctx.font = `700 ${Math.round(fontSize)}px "ChakraPetch", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(displayLabel, x + width * 0.5, y + height * 0.5, width - 10);
      } else {
        ctx.font = `700 ${Math.round(fontSize)}px "ChakraPetch", sans-serif`;
        ctx.textAlign = 'left';
        const textY = w.sublabel ? y + height * 0.34 : y + height * 0.5;
        ctx.fillText(displayLabel, x + 10, textY, width - 20);
        if (w.sublabel) {
          ctx.font = `400 ${Math.max(9, Math.round(fontSize * 0.82))}px "VarelaRound", sans-serif`;
          ctx.fillStyle = subColor;
          ctx.fillText(w.sublabel, x + 10, y + height * 0.7, width - 20);
        }
      }
    }

    // Inline error text banner when field error pulses
    if (hasErrorPulse && w.errorText) {
      const errH = 18;
      this.roundRect(ctx, x + 4, y + height - 2, width - 8, errH, 5);
      ctx.fillStyle = '#dc2626';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px "VarelaRound", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`⚠ ${w.errorText}`, x + 10, y + height + errH * 0.5 - 2, width - 18);
    }

    // Small status badges on widgets (Feedback enabled, High Contrast AAA, Tab Order)
    let badgeX = x + width - 6;
    if (w.feedbackEnabled && (w.type === 'primary_btn' || (w.type === 'input' && w.errorText))) {
      this.drawMiniBadge(ctx, badgeX, y + 6, '⚡', '#0ea5e9');
      badgeX -= 20;
    }
    if (w.type === 'primary_btn' && w.contrastMode === 'high') {
      this.drawMiniBadge(ctx, badgeX, y + 6, 'AA', '#16a34a');
    }

    if (w.tabOrder !== null) {
      this.drawMiniBadge(ctx, x + 16, y + 6, `T${w.tabOrder}`, '#0284c7');
    }

    // Tutorial highlight ring or Hover outline
    if (isHighlighted && !state.simRunning) {
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 6);
      this.roundRect(ctx, x - 3, y - 3, width + 6, height + 6, radius + 3);
      ctx.strokeStyle = `rgba(245, 158, 11, ${0.55 + pulse * 0.45})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (isHovered && !state.simRunning) {
      this.roundRect(ctx, x - 2, y - 2, width + 4, height + 4, radius + 2);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawDoorGraphic(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    fixed: boolean
  ): void {
    // Left text description
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 ${Math.max(11, Math.min(14, h * 0.22))}px "ChakraPetch", sans-serif`;
    ctx.fillText(fixed ? 'SMART DOOR: FLAT PUSH PLATE' : 'NORMAN DOOR: PULL HANDLE?!', x + 12, y + h * 0.34, w * 0.62);

    ctx.fillStyle = fixed ? '#047857' : '#b91c1c';
    ctx.font = `400 ${Math.max(10, Math.min(12, h * 0.18))}px "VarelaRound", sans-serif`;
    ctx.fillText(
      fixed ? 'Shape clearly signals PUSH →' : 'Handle makes users PULL a PUSH door!',
      x + 12,
      y + h * 0.68,
      w * 0.62
    );

    // Right side door schematic
    const dx = x + w * 0.72;
    const dy = y + 8;
    const dw = w * 0.23;
    const dh = h - 16;
    this.roundRect(ctx, dx, dy, dw, dh, 6);
    ctx.fillStyle = '#cbd5e1';
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (!fixed) {
      // Misleading vertical pull handle
      this.roundRect(ctx, dx + dw * 0.22, dy + dh * 0.22, dw * 0.16, dh * 0.56, 4);
      ctx.fillStyle = '#dc2626';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 8px "SpaceMono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PULL?', dx + dw * 0.62, dy + dh * 0.5);
    } else {
      // Clear flat horizontal push plate
      this.roundRect(ctx, dx + dw * 0.12, dy + dh * 0.36, dw * 0.76, dh * 0.28, 4);
      ctx.fillStyle = '#059669';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 9px "ChakraPetch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PUSH →', dx + dw * 0.5, dy + dh * 0.5);
    }
  }

  private drawMiniBadge(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    text: string,
    bg: string
  ): void {
    ctx.save();
    this.roundRect(ctx, cx - 12, cy - 8, 24, 15, 5);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 9px "SpaceMono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy);
    ctx.restore();
  }

  private drawRipples(ctx: CanvasRenderingContext2D, state: RenderState): void {
    for (const r of state.ripples) {
      const p = this.gridToPx(r.x, r.y);
      const rad = 12 + r.progress * 72;
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, 1 - r.progress);
      ctx.lineWidth = 4 * (1 - r.progress * 0.6);
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = r.color;
      ctx.globalAlpha = Math.max(0, (1 - r.progress) * 0.25);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawHeatmap(ctx: CanvasRenderingContext2D, state: RenderState): void {
    if (state.heatmap.length === 0) return;

    ctx.save();
    // Clip heatmap cleanly to the device screen
    this.roundRect(ctx, this.board.gridX, this.board.gridY, this.board.gridW, this.board.gridH, 10);
    ctx.clip();

    for (const pt of state.heatmap) {
      const p = this.gridToPx(pt.x, pt.y);
      const rad = pt.radius * this.board.cellW;
      const rg = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, rad);

      if (pt.intensity >= 0.75) {
        rg.addColorStop(0, `rgba(239, 68, 68, ${0.52 * pt.intensity})`);
        rg.addColorStop(0.5, `rgba(245, 158, 11, ${0.32 * pt.intensity})`);
        rg.addColorStop(1, 'rgba(245, 158, 11, 0)');
      } else if (pt.intensity >= 0.45) {
        rg.addColorStop(0, `rgba(245, 158, 11, ${0.42 * pt.intensity})`);
        rg.addColorStop(0.6, `rgba(56, 189, 248, ${0.18 * pt.intensity})`);
        rg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      } else {
        rg.addColorStop(0, `rgba(14, 165, 233, ${0.34 * pt.intensity})`);
        rg.addColorStop(1, 'rgba(14, 165, 233, 0)');
      }

      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSimCursor(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const p = this.gridToPx(state.simCursorX, state.simCursorY);

    ctx.save();
    // Glowing gaze ring
    const ringR = 16 + Math.sin(state.time * 10) * 3;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Pointer arrow
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + 15, p.y + 11);
    ctx.lineTo(p.x + 7, p.y + 12);
    ctx.lineTo(p.x + 11, p.y + 20);
    ctx.lineTo(p.x + 7, p.y + 22);
    ctx.lineTo(p.x + 3, p.y + 14);
    ctx.lineTo(p.x, p.y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // User thought bubble
    if (state.simThought) {
      ctx.font = '700 12px "VarelaRound", sans-serif';
      const tw = ctx.measureText(state.simThought).width;
      const bw = tw + 20;
      const bh = 26;
      const bx = Math.max(
        this.board.frameX + 8,
        Math.min(this.board.frameX + this.board.frameW - bw - 8, p.x - bw * 0.5)
      );
      const by = Math.max(this.board.gridY + 6, p.y - 44);

      this.roundRect(ctx, bx, by, bw, bh, 8);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.simThought, bx + bw * 0.5, by + bh * 0.5);
    }

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
    for (const pt of particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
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
    ctx.roundRect(x, y, w, h, r);
  }
}
