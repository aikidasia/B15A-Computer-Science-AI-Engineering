import type { Bit, RamCell, SignalPacket } from './types';

export interface MatrixHitResult {
  type: 'cell' | 'row' | 'col';
  row: number;
  col: number;
}

export interface RenderState {
  cells: RamCell[][];
  selectedRow: number;
  selectedCol: number;
  writeEnable: boolean;
  dataIn: Bit;
  dataBusOut: Bit | null;
  packets: SignalPacket[];
  time: number;
  isTitle: boolean;
  /** Optional cells to highlight as mission/tutorial targets */
  targetCells: Array<{ row: number; col: number; expectedBit?: Bit }>;
  /** Optional target row to emphasize */
  targetRow: number | null;
  /** Last status text shown near data bus on canvas */
  busBanner: string;
  busBannerTimer: number;
}

interface GridGeometry {
  originX: number;
  originY: number;
  cellSize: number;
  gap: number;
  step: number;
  gridSize: number;
  decoderLeft: number;
  decoderTop: number;
  byteColX: number;
  showByteCol: boolean;
}

export class RamMatrixRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement | null = null;
  private bgLoaded = false;
  private width = 640;
  private height = 480;
  private dpr = 1;
  private geom: GridGeometry = {
    originX: 80,
    originY: 60,
    cellSize: 48,
    gap: 6,
    step: 54,
    gridSize: 432,
    decoderLeft: 20,
    decoderTop: 14,
    byteColX: 520,
    showByteCol: true
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;

    const img = new Image();
    img.src = 'assets/bg_circuit.png';
    img.onload = () => {
      this.bgImage = img;
      this.bgLoaded = true;
    };
  }

  resize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    this.width = Math.max(240, Math.floor(rect.width));
    this.height = Math.max(200, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.computeGeometry();
  }

  private computeGeometry(): void {
    const compact = this.width < 460 || this.height < 340;
    const showByteCol = this.width >= 430;
    const leftPad = compact ? 42 : 66;
    const topPad = compact ? 38 : 58;
    const rightPad = showByteCol ? (compact ? 74 : 96) : 14;
    const bottomPad = compact ? 24 : 38;

    const availW = Math.max(160, this.width - leftPad - rightPad);
    const availH = Math.max(160, this.height - topPad - bottomPad);
    const maxGrid = Math.min(availW, availH, 560);

    const gap = maxGrid < 280 ? 3 : maxGrid < 380 ? 5 : 7;
    const cellSize = Math.max(20, Math.floor((maxGrid - gap * 7) / 8));
    const step = cellSize + gap;
    const gridSize = cellSize * 8 + gap * 7;

    const totalW = leftPad + gridSize + rightPad;
    const totalH = topPad + gridSize + bottomPad;
    const offsetX = Math.floor((this.width - totalW) * 0.5);
    const offsetY = Math.floor((this.height - totalH) * 0.5);

    this.geom = {
      originX: offsetX + leftPad,
      originY: offsetY + topPad,
      cellSize,
      gap,
      step,
      gridSize,
      decoderLeft: offsetX + leftPad - (compact ? 36 : 56),
      decoderTop: offsetY + topPad - (compact ? 26 : 38),
      byteColX: offsetX + leftPad + gridSize + (compact ? 10 : 14),
      showByteCol
    };
  }

  hitTest(clientX: number, clientY: number): MatrixHitResult | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const g = this.geom;

    // Inside 8x8 cell matrix
    if (
      x >= g.originX - 4 &&
      x <= g.originX + g.gridSize + 4 &&
      y >= g.originY - 4 &&
      y <= g.originY + g.gridSize + 4
    ) {
      const col = Math.max(0, Math.min(7, Math.floor((x - g.originX) / g.step)));
      const row = Math.max(0, Math.min(7, Math.floor((y - g.originY) / g.step)));
      return { type: 'cell', row, col };
    }

    // Left Row decoder header
    if (
      x >= g.decoderLeft - 8 &&
      x < g.originX &&
      y >= g.originY &&
      y <= g.originY + g.gridSize
    ) {
      const row = Math.max(0, Math.min(7, Math.floor((y - g.originY) / g.step)));
      return { type: 'row', row, col: 0 };
    }

    // Top Column decoder header
    if (
      y >= g.decoderTop - 8 &&
      y < g.originY &&
      x >= g.originX &&
      x <= g.originX + g.gridSize
    ) {
      const col = Math.max(0, Math.min(7, Math.floor((x - g.originX) / g.step)));
      return { type: 'col', row: 0, col };
    }

    return null;
  }

  render(state: RenderState): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const g = this.geom;

    ctx.clearRect(0, 0, w, h);

    // 1. Dark silicon circuit-board backdrop
    ctx.fillStyle = '#050914';
    ctx.fillRect(0, 0, w, h);
    if (this.bgLoaded && this.bgImage) {
      const imgRatio = this.bgImage.width / this.bgImage.height;
      const viewRatio = w / h;
      let drawW = w;
      let drawH = h;
      let drawX = 0;
      let drawY = 0;
      if (viewRatio > imgRatio) {
        drawH = w / imgRatio;
        drawY = (h - drawH) * 0.5;
      } else {
        drawW = h * imgRatio;
        drawX = (w - drawW) * 0.5;
      }
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.drawImage(this.bgImage, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    // Subtle radial spotlight vignette behind the RAM matrix
    const centerX = g.originX + g.gridSize * 0.5;
    const centerY = g.originY + g.gridSize * 0.5;
    const rad = Math.max(g.gridSize * 0.85, 220);
    const vignette = ctx.createRadialGradient(centerX, centerY, g.gridSize * 0.15, centerX, centerY, rad);
    vignette.addColorStop(0, 'rgba(14, 34, 68, 0.25)');
    vignette.addColorStop(1, 'rgba(3, 6, 15, 0.72)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    // 2. Silicon die outer frame around the 8x8 matrix
    const framePad = Math.max(8, Math.floor(g.gap * 1.4));
    ctx.save();
    ctx.fillStyle = 'rgba(7, 14, 29, 0.86)';
    ctx.strokeStyle = 'rgba(45, 212, 255, 0.25)';
    ctx.lineWidth = 1.5;
    this.roundRect(
      ctx,
      g.originX - framePad,
      g.originY - framePad,
      g.gridSize + framePad * 2,
      g.gridSize + framePad * 2,
      10
    );
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Background wire bus traces (8 rows & 8 columns)
    ctx.save();
    ctx.strokeStyle = 'rgba(38, 86, 148, 0.35)';
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 8; i++) {
      const cy = g.originY + i * g.step + g.cellSize * 0.5;
      ctx.beginPath();
      ctx.moveTo(g.originX - framePad - 8, cy);
      ctx.lineTo(g.originX + g.gridSize + framePad, cy);
      ctx.stroke();

      const cx = g.originX + i * g.step + g.cellSize * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx, g.originY - framePad - 8);
      ctx.lineTo(cx, g.originY + g.gridSize + framePad + 6);
      ctx.stroke();
    }
    ctx.restore();

    // 4. Target row subtle highlight for 8-bit byte missions
    if (state.targetRow !== null && !state.isTitle) {
      const ry = g.originY + state.targetRow * g.step - 3;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 184, 48, 0.08)';
      ctx.strokeStyle = 'rgba(255, 184, 48, 0.36)';
      ctx.lineWidth = 1;
      this.roundRect(ctx, g.originX - 4, ry, g.gridSize + 8, g.cellSize + 6, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 5. Pulsing Row & Column Decoder Beams
    const beamColor = state.writeEnable ? '#ff3b9a' : '#22f2ff';
    const beamGlow = state.writeEnable ? 'rgba(255, 59, 154, 0.24)' : 'rgba(34, 242, 255, 0.22)';
    const pulseAlpha = 0.68 + 0.32 * Math.sin(state.time * 5.2);

    const activeRowY = g.originY + state.selectedRow * g.step + g.cellSize * 0.5;
    const activeColX = g.originX + state.selectedCol * g.step + g.cellSize * 0.5;

    ctx.save();
    // Wide soft neon beam band
    ctx.fillStyle = beamGlow;
    ctx.fillRect(g.originX - framePad, g.originY + state.selectedRow * g.step, g.gridSize + framePad * 2, g.cellSize);
    ctx.fillRect(g.originX + state.selectedCol * g.step, g.originY - framePad, g.cellSize, g.gridSize + framePad * 2);

    // Core high-energy decoder wire beam
    ctx.strokeStyle = beamColor;
    ctx.globalAlpha = pulseAlpha;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = beamColor;
    ctx.shadowBlur = 12;

    ctx.beginPath();
    ctx.moveTo(g.originX - framePad - 10, activeRowY);
    ctx.lineTo(g.originX + g.gridSize + framePad, activeRowY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(activeColX, g.originY - framePad - 10);
    ctx.lineTo(activeColX, g.originY + g.gridSize + framePad + 8);
    ctx.stroke();
    ctx.restore();

    // 6. Draw 64 Feedback-Loop Latch Memory Cells
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = state.cells[r][c];
        const x = g.originX + c * g.step;
        const y = g.originY + r * g.step;
        const isSelected = r === state.selectedRow && c === state.selectedCol;
        const isTarget = !state.isTitle && state.targetCells.some((t) => t.row === r && t.col === c);
        this.drawLatchCell(ctx, cell, x, y, g.cellSize, isSelected, isTarget, state.writeEnable, state.time);
      }
    }

    // 7. Bright Neon Crosshair at the Exact (Row, Col) Intersection
    this.drawCrosshair(
      ctx,
      g.originX + state.selectedCol * g.step,
      g.originY + state.selectedRow * g.step,
      g.cellSize,
      beamColor,
      state.time
    );

    // 8. Row & Column Decoder Labels + Right-Side 8-Bit Byte Readout
    this.drawDecodersAndBytes(ctx, state, g);

    // 9. Animated Electrical Signal Packets (Row/Col wires + Data Bus)
    this.drawSignalPackets(ctx, state.packets, g);

    // 10. Bottom Data Bus Trace Line
    const busY = g.originY + g.gridSize + framePad + 10;
    if (busY < h - 6) {
      ctx.save();
      ctx.strokeStyle = state.busBannerTimer > 0 ? '#22f2ff' : 'rgba(34, 242, 255, 0.34)';
      ctx.lineWidth = state.busBannerTimer > 0 ? 2.4 : 1.5;
      if (state.busBannerTimer > 0) {
        ctx.shadowColor = '#22f2ff';
        ctx.shadowBlur = 10;
      }
      ctx.beginPath();
      ctx.moveTo(g.originX, busY);
      ctx.lineTo(g.originX + g.gridSize, busY);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillStyle = state.busBannerTimer > 0 ? '#22f2ff' : '#7ea2c9';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const label =
        state.busBannerTimer > 0 && state.busBanner
          ? state.busBanner
          : 'SHARED DATA BUS · 8-BIT PARALLEL HIGHWAY';
      ctx.fillText(label, g.originX + g.gridSize * 0.5, busY + 4);
      ctx.restore();
    }
  }

  private drawLatchCell(
    ctx: CanvasRenderingContext2D,
    cell: RamCell,
    x: number,
    y: number,
    size: number,
    isSelected: boolean,
    isTarget: boolean,
    writeEnable: boolean,
    time: number
  ): void {
    const cx = x + size * 0.5;
    const cy = y + size * 0.5;
    const radius = Math.max(4, Math.floor(size * 0.14));
    const isOne = cell.bit === 1;

    ctx.save();

    // Base silicon cell body
    if (isOne) {
      ctx.fillStyle = isSelected ? 'rgba(18, 66, 108, 0.96)' : 'rgba(11, 42, 78, 0.92)';
      ctx.strokeStyle = isSelected ? '#66f7ff' : 'rgba(34, 242, 255, 0.72)';
    } else {
      ctx.fillStyle = isSelected ? 'rgba(18, 32, 60, 0.94)' : 'rgba(9, 18, 36, 0.9)';
      ctx.strokeStyle = isSelected ? 'rgba(130, 200, 255, 0.8)' : 'rgba(56, 110, 178, 0.38)';
    }
    ctx.lineWidth = isSelected ? 1.8 : 1.1;

    this.roundRect(ctx, x, y, size, size, radius);
    ctx.fill();
    ctx.stroke();

    // Internal Feedback-Loop Latch Ring (visualizing electricity looping to remember!)
    const loopR = size * 0.36;
    ctx.beginPath();
    ctx.arc(cx, cy, loopR, 0, Math.PI * 2);
    ctx.strokeStyle = isOne ? 'rgba(34, 242, 255, 0.45)' : 'rgba(72, 115, 175, 0.24)';
    ctx.lineWidth = isOne ? 1.8 : 1.1;
    ctx.stroke();

    // Orbiting electrical charge spark on the feedback loop
    const speed = isOne ? 2.8 : 0.7;
    const angle = time * speed + cell.orbitPhase;
    const sparkX = cx + Math.cos(angle) * loopR;
    const sparkY = cy + Math.sin(angle) * loopR;
    ctx.beginPath();
    ctx.arc(sparkX, sparkY, isOne ? Math.max(1.8, size * 0.055) : Math.max(1.2, size * 0.035), 0, Math.PI * 2);
    ctx.fillStyle = isOne ? '#5cf6ff' : 'rgba(110, 155, 215, 0.48)';
    if (isOne) {
      ctx.shadowColor = '#22f2ff';
      ctx.shadowBlur = 6;
    }
    ctx.fill();
    ctx.shadowBlur = 0;

    // Second opposite charge spark for active '1' latches
    if (isOne) {
      const sparkX2 = cx + Math.cos(angle + Math.PI) * loopR;
      const sparkY2 = cy + Math.sin(angle + Math.PI) * loopR;
      ctx.beginPath();
      ctx.arc(sparkX2, sparkY2, Math.max(1.5, size * 0.045), 0, Math.PI * 2);
      ctx.fillStyle = '#38b6ff';
      ctx.fill();
    }

    // Target beacon (amber dashed pulse for guided tutorial / needed mission bit)
    if (isTarget) {
      const pulse = 0.55 + 0.45 * Math.sin(time * 6.5);
      ctx.strokeStyle = `rgba(255, 184, 48, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2;
      this.roundRect(ctx, x - 1.5, y - 1.5, size + 3, size + 3, radius + 1);
      ctx.stroke();
    }

    // Stored Bit Value ("1" or "0")
    const fontSize = Math.max(12, Math.floor(size * 0.44));
    ctx.font = `700 ${fontSize}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isOne) {
      ctx.fillStyle = '#e8ffff';
      ctx.shadowColor = '#22f2ff';
      ctx.shadowBlur = 8;
    } else {
      ctx.fillStyle = isSelected ? '#b2d4f5' : '#5878a3';
      ctx.shadowBlur = 0;
    }
    ctx.fillText(String(cell.bit), cx, cy + 1);
    ctx.shadowBlur = 0;

    // Bright Cyan Neon Pulse on Successful Read or Write!
    if (cell.flashTimer > 0) {
      const t = cell.flashTimer;
      ctx.fillStyle = `rgba(34, 242, 255, ${(t * 0.62).toFixed(3)})`;
      this.roundRect(ctx, x, y, size, size, radius);
      ctx.fill();

      // Expanding bright cyan neon shockwave ring
      const expand = (1 - t) * (size * 0.42);
      ctx.strokeStyle = `rgba(110, 252, 255, ${t.toFixed(3)})`;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = '#22f2ff';
      ctx.shadowBlur = 16;
      this.roundRect(ctx, x - expand, y - expand, size + expand * 2, size + expand * 2, radius + 3);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Subtle write-mode corner tint when selected & Write-Enable is ON
    if (isSelected && writeEnable) {
      ctx.fillStyle = 'rgba(255, 59, 154, 0.14)';
      this.roundRect(ctx, x, y, size, size, radius);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawCrosshair(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
    time: number
  ): void {
    const pad = 4 + Math.sin(time * 7) * 1.5;
    const arm = Math.max(7, size * 0.24);
    const x0 = x - pad;
    const y0 = y - pad;
    const x1 = x + size + pad;
    const y1 = y + size + pad;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;

    // 4 glowing corner brackets
    // Top-left
    ctx.beginPath();
    ctx.moveTo(x0, y0 + arm);
    ctx.lineTo(x0, y0);
    ctx.lineTo(x0 + arm, y0);
    // Top-right
    ctx.moveTo(x1 - arm, y0);
    ctx.lineTo(x1, y0);
    ctx.lineTo(x1, y0 + arm);
    // Bottom-right
    ctx.moveTo(x1, y1 - arm);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x1 - arm, y1);
    // Bottom-left
    ctx.moveTo(x0 + arm, y1);
    ctx.lineTo(x0, y1);
    ctx.lineTo(x0, y1 - arm);
    ctx.stroke();

    ctx.restore();
  }

  private drawDecodersAndBytes(ctx: CanvasRenderingContext2D, state: RenderState, g: GridGeometry): void {
    const compact = g.cellSize < 38;
    const labelFont = compact ? '700 10px "Space Mono", monospace' : '700 12px "Space Mono", monospace';
    const subFont = '700 9px "Space Mono", monospace';
    const activeColor = state.writeEnable ? '#ff69b4' : '#22f2ff';

    ctx.save();
    ctx.textBaseline = 'middle';

    // Row Decoder Labels (Left)
    for (let r = 0; r < 8; r++) {
      const cy = g.originY + r * g.step + g.cellSize * 0.5;
      const isAct = r === state.selectedRow;
      ctx.font = labelFont;
      ctx.textAlign = 'right';
      ctx.fillStyle = isAct ? activeColor : '#89a7ca';
      if (isAct) {
        ctx.shadowColor = activeColor;
        ctx.shadowBlur = 8;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.fillText(`R${r}`, g.originX - (compact ? 10 : 14), compact ? cy : cy - 5);
      if (!compact) {
        ctx.font = subFont;
        ctx.fillStyle = isAct ? '#ffffff' : '#536f94';
        ctx.shadowBlur = 0;
        ctx.fillText(r.toString(2).padStart(3, '0'), g.originX - 14, cy + 8);
      }
    }

    // Column Decoder Labels (Top)
    for (let c = 0; c < 8; c++) {
      const cx = g.originX + c * g.step + g.cellSize * 0.5;
      const isAct = c === state.selectedCol;
      ctx.font = labelFont;
      ctx.textAlign = 'center';
      ctx.fillStyle = isAct ? activeColor : '#89a7ca';
      if (isAct) {
        ctx.shadowColor = activeColor;
        ctx.shadowBlur = 8;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.fillText(`C${c}`, cx, g.originY - (compact ? 14 : 24));
      if (!compact) {
        ctx.font = subFont;
        ctx.fillStyle = isAct ? '#ffffff' : '#536f94';
        ctx.shadowBlur = 0;
        ctx.fillText(c.toString(2).padStart(3, '0'), cx, g.originY - 12);
      }
    }

    // Live 8-Bit Byte Readouts (Right side of each row)
    if (g.showByteCol) {
      ctx.shadowBlur = 0;
      ctx.textAlign = 'left';
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#6f8fb6';
      ctx.fillText('BYTE', g.byteColX, g.originY - (compact ? 14 : 20));

      for (let r = 0; r < 8; r++) {
        let val = 0;
        for (let c = 0; c < 8; c++) {
          val = (val << 1) | state.cells[r][c].bit;
        }
        const cy = g.originY + r * g.step + g.cellSize * 0.5;
        const isAct = r === state.selectedRow || r === state.targetRow;
        const printable = val >= 32 && val <= 126 ? ` '${String.fromCharCode(val)}'` : '';
        ctx.font = compact ? '700 10px "Space Mono", monospace' : '700 11.5px "Space Mono", monospace';
        ctx.fillStyle = val > 0 ? (isAct ? '#34f5a3' : '#7ae7ff') : '#4a6486';
        ctx.fillText(`${val.toString().padStart(3, ' ')}${printable}`, g.byteColX, cy);
      }
    }

    ctx.restore();
  }

  private drawSignalPackets(ctx: CanvasRenderingContext2D, packets: SignalPacket[], g: GridGeometry): void {
    if (packets.length === 0) return;
    ctx.save();
    for (const p of packets) {
      const targetX = g.originX + p.col * g.step + g.cellSize * 0.5;
      const targetY = g.originY + p.row * g.step + g.cellSize * 0.5;
      let px = targetX;
      let py = targetY;

      if (p.kind === 'row') {
        const startX = g.originX - 18;
        px = startX + (targetX - startX) * p.progress;
        py = targetY;
      } else if (p.kind === 'col') {
        const startY = g.originY - 18;
        px = targetX;
        py = startY + (targetY - startY) * p.progress;
      } else {
        // Data bus output packet travels down from target cell to bottom Data Bus trace
        const endY = g.originY + g.gridSize + 18;
        px = targetX;
        py = targetY + (endY - targetY) * p.progress;
      }

      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 16;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(px, py, 9, 0, Math.PI * 2);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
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
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
}
