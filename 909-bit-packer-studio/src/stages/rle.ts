import type { StudioSound } from '../sound';
import type { StageContext, StageController } from '../types';

interface PaletteEntry {
  key: string;
  name: string;
  hex: string;
  textHex: string;
}

interface RleImageSpec {
  id: string;
  filename: string;
  subtitle: string;
  rows: string[]; // 8 chars per row, 6 rows
}

interface PackedRun {
  row: number;
  startCol: number;
  endCol: number;
  colorKey: string;
  popAnim: number;
}

const PALETTE: Record<string, PaletteEntry> = {
  S: { key: 'S', name: 'SKY', hex: '#38BDF8', textHex: '#0F172A' },
  C: { key: 'C', name: 'CLOUD', hex: '#F8FAFC', textHex: '#0F172A' },
  U: { key: 'U', name: 'SUN', hex: '#FACC15', textHex: '#0F172A' },
  G: { key: 'G', name: 'GRASS', hex: '#10B981', textHex: '#0F172A' },
  D: { key: 'D', name: 'SPACE', hex: '#1E1B4B', textHex: '#E0E7FF' },
  W: { key: 'W', name: 'HULL', hex: '#E2E8F0', textHex: '#0F172A' },
  R: { key: 'R', name: 'FIN', hex: '#F43F5E', textHex: '#FFFFFF' },
  F: { key: 'F', name: 'FLAME', hex: '#FB923C', textHex: '#0F172A' },
};

const RLE_IMAGES: RleImageSpec[] = [
  {
    id: 'skyline',
    filename: 'SKYLINE.PNG',
    subtitle: 'Swipe across matching horizontal colors to pack runs!',
    rows: [
      'SSSSSSUU',
      'SCCCContainer'.slice(0, 8).replace('Cont', 'SSUU'),
      'SSSSSSSS',
      'SSSSCCCS',
      'GGGGGGGG',
      'GGGGGGGG',
    ],
  },
  {
    id: 'rocket',
    filename: 'ROCKET_ICON.PNG',
    subtitle: 'Pack the deep-space backdrop & rocket hull runs!',
    rows: [
      'DDDDDDDD',
      'DDDRRDDD',
      'DDWWWWDD',
      'DRWWWWRD',
      'DDDFFDDD',
      'DDDDDDDD',
    ],
  },
];

// Clean exact 8x6 skyline row 1: S C C C S S U U
RLE_IMAGES[0].rows[1] = 'SCCCSSUU';

export class RleStage implements StageController {
  private ctx: StageContext;
  private sound: StudioSound;
  private container: HTMLElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private c2d: CanvasRenderingContext2D | null = null;

  private imageIndex = 0;
  private grid: string[][] = [];
  private packedRuns: PackedRun[] = [];
  private cellPacked: boolean[][] = [];

  private dragging = false;
  private dragRow = -1;
  private dragStartCol = -1;
  private dragEndCol = -1;
  private dragColorKey = '';

  private gridRect = { x: 0, y: 0, cellW: 48, cellH: 48, cols: 8, rows: 6 };
  private imageCompleteTimer = 0;
  private time = 0;

  // DOM refs
  private titleEl: HTMLElement | null = null;
  private badgeEl: HTMLElement | null = null;
  private tokenListEl: HTMLElement | null = null;
  private savingsEl: HTMLElement | null = null;

  private boundPointerDown = (e: PointerEvent) => this.onPointerDown(e);
  private boundPointerMove = (e: PointerEvent) => this.onPointerMove(e);
  private boundPointerUp = () => this.onPointerUp();

  constructor(ctx: StageContext, sound: StudioSound) {
    this.ctx = ctx;
    this.sound = sound;
  }

  public mount(container: HTMLElement): void {
    this.container = container;
    this.imageIndex = 0;

    container.innerHTML = `
      <div class="stage-grid rle-layout">
        <div class="workbench-panel">
          <div class="panel-header">
            <div>
              <div class="panel-kicker">STAGE 2 • RUN-LENGTH ENCODING (PNG)</div>
              <div class="panel-title" id="rle-title">SKYLINE.PNG</div>
            </div>
            <div class="panel-badge" id="rle-badge">Swipe matching rows</div>
          </div>

          <div class="canvas-wrap">
            <canvas id="rle-canvas" class="workbench-canvas"></canvas>
          </div>
        </div>

        <aside class="inspector-panel">
          <div class="inspector-title">RLE PACKED STREAM</div>
          <div class="inspector-sub">Each packed run stores (count × color) instead of every pixel.</div>
          <div class="rle-token-list" id="rle-token-list"></div>
          <div class="savings-box" id="rle-savings-box"></div>
        </aside>
      </div>
    `;

    this.canvas = container.querySelector('#rle-canvas');
    this.c2d = this.canvas ? this.canvas.getContext('2d') : null;
    this.titleEl = container.querySelector('#rle-title');
    this.badgeEl = container.querySelector('#rle-badge');
    this.tokenListEl = container.querySelector('#rle-token-list');
    this.savingsEl = container.querySelector('#rle-savings-box');

    if (this.canvas) {
      this.canvas.addEventListener('pointerdown', this.boundPointerDown);
      window.addEventListener('pointermove', this.boundPointerMove);
      window.addEventListener('pointerup', this.boundPointerUp);
    }

    this.resize();
    this.loadImage(0);

    this.ctx.showConcept('rle', () => {
      const isCoarse = window.matchMedia('(pointer: coarse)').matches;
      this.ctx.setTutorialBanner(
        isCoarse
          ? 'Swipe horizontally across adjacent matching colored blocks to pack them into (count × color) runs!'
          : 'Click and drag horizontally across adjacent matching colored blocks to pack them into (count × color) runs!',
      );
    });
  }

  public unmount(): void {
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.boundPointerDown);
    }
    window.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerup', this.boundPointerUp);
    this.ctx.setTutorialBanner(null);
    this.container = null;
    this.canvas = null;
    this.c2d = null;
  }

  private loadImage(index: number): void {
    this.imageIndex = index;
    const spec = RLE_IMAGES[index];
    this.grid = spec.rows.map((r) => r.split(''));
    this.cellPacked = this.grid.map((row) => row.map(() => false));
    this.packedRuns = [];
    this.dragging = false;
    this.imageCompleteTimer = 0;

    if (this.titleEl) {
      this.titleEl.textContent = `${spec.filename} — ${spec.subtitle}`;
    }

    const basePct = Math.round((index / RLE_IMAGES.length) * 100);
    this.ctx.setDownloadProgress(basePct, `Stage 2: Image ${index + 1}/${RLE_IMAGES.length}`);
    this.updateInspector();
  }

  private countRemainingMultiRuns(): number {
    let remaining = 0;
    for (let r = 0; r < this.grid.length; r++) {
      let c = 0;
      while (c < this.grid[r].length) {
        if (this.cellPacked[r][c]) {
          c++;
          continue;
        }
        const key = this.grid[r][c];
        let end = c;
        while (end + 1 < this.grid[r].length && !this.cellPacked[r][end + 1] && this.grid[r][end + 1] === key) {
          end++;
        }
        if (end - c + 1 >= 2) remaining++;
        c = end + 1;
      }
    }
    return remaining;
  }

  private autoPackSingletons(): void {
    for (let r = 0; r < this.grid.length; r++) {
      for (let c = 0; c < this.grid[r].length; c++) {
        if (!this.cellPacked[r][c]) {
          this.cellPacked[r][c] = true;
          this.packedRuns.push({
            row: r,
            startCol: c,
            endCol: c,
            colorKey: this.grid[r][c],
            popAnim: 1.0,
          });
        }
      }
    }
  }

  private computeByteStats(): { rawBytes: number; currentBytes: number; savedPct: number } {
    const totalPixels = this.grid.length * (this.grid[0]?.length || 8);
    // Raw: 3 bytes per RGB pixel
    const rawBytes = totalPixels * 3;
    let unpackedPixels = 0;
    for (let r = 0; r < this.grid.length; r++) {
      for (let c = 0; c < this.grid[r].length; c++) {
        if (!this.cellPacked[r][c]) unpackedPixels++;
      }
    }
    // Each packed run = 2 bytes (1 count byte + 1 palette color byte)
    const currentBytes = unpackedPixels * 3 + this.packedRuns.length * 2;
    const savedPct = Math.max(0, Math.round(((rawBytes - currentBytes) / rawBytes) * 100));
    return { rawBytes, currentBytes, savedPct };
  }

  private updateInspector(): void {
    if (!this.tokenListEl || !this.savingsEl) return;
    const recent = [...this.packedRuns].slice(-10).reverse();
    this.tokenListEl.innerHTML =
      recent.length === 0
        ? '<div class="empty-hint">Swipe across any matching row of pixels to create your first RLE run!</div>'
        : recent
            .map((run) => {
              const p = PALETTE[run.colorKey];
              const count = run.endCol - run.startCol + 1;
              return `
                <div class="rle-chip" style="border-left:4px solid ${p.hex}">
                  <span class="rle-swatch" style="background:${p.hex}"></span>
                  <strong>${count} × ${p.name}</strong>
                  <span class="rle-row-tag">Row ${run.row + 1}</span>
                </div>
              `;
            })
            .join('');

    const stats = this.computeByteStats();
    const rem = this.countRemainingMultiRuns();
    this.savingsEl.innerHTML = `
      <div class="stat-pair">
        <span>Raw Pixels</span>
        <strong>${stats.rawBytes} bytes</strong>
      </div>
      <div class="stat-pair">
        <span>RLE Packed</span>
        <strong class="accent-green">${stats.currentBytes} bytes</strong>
      </div>
      <div class="stat-pair highlight">
        <span>Space Saved</span>
        <strong class="accent-green">${stats.savedPct}%</strong>
      </div>
    `;

    if (this.badgeEl) {
      this.badgeEl.textContent = rem > 0 ? `${rem} multi-runs left` : 'Image Packed!';
    }
  }

  private pointToCell(clientX: number, clientY: number): { row: number; col: number } | null {
    if (!this.canvas) return null;
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const { x: gx, y: gy, cellW, cellH, cols, rows } = this.gridRect;
    const col = Math.floor((x - gx) / cellW);
    const row = Math.floor((y - gy) / cellH);
    if (row < 0 || row >= rows || col < 0 || col >= cols) return null;
    return { row, col };
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.imageCompleteTimer > 0) return;
    const cell = this.pointToCell(e.clientX, e.clientY);
    if (!cell) return;
    if (this.cellPacked[cell.row][cell.col]) return;

    this.dragging = true;
    this.dragRow = cell.row;
    this.dragStartCol = cell.col;
    this.dragEndCol = cell.col;
    this.dragColorKey = this.grid[cell.row][cell.col];
    this.sound.playSwipeTick(1);
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.dragging) return;
    const cell = this.pointToCell(e.clientX, e.clientY);
    if (!cell) return;
    if (cell.row !== this.dragRow) return;

    // Walk from dragStartCol toward cell.col stopping at first mismatch or already-packed tile
    const step = cell.col >= this.dragStartCol ? 1 : -1;
    let validCol = this.dragStartCol;
    for (let c = this.dragStartCol + step; step > 0 ? c <= cell.col : c >= cell.col; c += step) {
      if (this.cellPacked[this.dragRow][c] || this.grid[this.dragRow][c] !== this.dragColorKey) {
        break;
      }
      validCol = c;
    }

    if (validCol !== this.dragEndCol) {
      this.dragEndCol = validCol;
      const len = Math.abs(this.dragEndCol - this.dragStartCol) + 1;
      this.sound.playSwipeTick(len);
    }
  }

  private onPointerUp(): void {
    if (!this.dragging) return;
    this.dragging = false;

    const startCol = Math.min(this.dragStartCol, this.dragEndCol);
    const endCol = Math.max(this.dragStartCol, this.dragEndCol);
    const runLen = endCol - startCol + 1;

    // Require dragging across 2+ matching tiles unless it's truly an isolated single pixel
    const hasMatchingNeighbor =
      (startCol > 0 && !this.cellPacked[this.dragRow][startCol - 1] && this.grid[this.dragRow][startCol - 1] === this.dragColorKey) ||
      (endCol + 1 < this.grid[this.dragRow].length && !this.cellPacked[this.dragRow][endCol + 1] && this.grid[this.dragRow][endCol + 1] === this.dragColorKey);

    if (runLen < 2 && hasMatchingNeighbor) {
      this.sound.playError();
      this.ctx.showToast('Drag across 2 or more matching adjacent pixels to group them!', 'info');
      return;
    }

    for (let c = startCol; c <= endCol; c++) {
      this.cellPacked[this.dragRow][c] = true;
    }
    this.packedRuns.push({
      row: this.dragRow,
      startCol,
      endCol,
      colorKey: this.dragColorKey,
      popAnim: 1.0,
    });

    this.sound.playRlePack(runLen);
    this.ctx.addScore(runLen * 35, runLen * 16);
    this.updateInspector();

    const remaining = this.countRemainingMultiRuns();
    if (remaining === 0) {
      this.autoPackSingletons();
      this.updateInspector();
      const stats = this.computeByteStats();
      this.sound.playProgressFill();
      const pct = Math.round(((this.imageIndex + 1) / RLE_IMAGES.length) * 100);
      this.ctx.setDownloadProgress(pct, `Packed ${RLE_IMAGES[this.imageIndex].filename} (${stats.savedPct}% smaller!)`);
      this.ctx.showToast(
        `${RLE_IMAGES[this.imageIndex].filename} packed! Saved ${stats.savedPct}% bytes with Run-Length Encoding!`,
        'success',
      );
      this.ctx.addScore(300, stats.savedPct * 10);
      this.imageCompleteTimer = 1.4;
    }
  }

  public resize(): void {
    if (!this.canvas) return;
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(220, parent.clientWidth);
    const h = Math.max(120, parent.clientHeight);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    if (this.c2d) {
      this.c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const cols = 8;
    const rows = 6;
    const pad = 20;
    const cellSize = Math.floor(Math.min((w - pad * 2) / cols, (h - pad * 2) / rows));
    const gridW = cellSize * cols;
    const gridH = cellSize * rows;
    this.gridRect = {
      x: Math.floor((w - gridW) * 0.5),
      y: Math.floor((h - gridH) * 0.5),
      cellW: cellSize,
      cellH: cellSize,
      cols,
      rows,
    };
  }

  public update(dt: number): void {
    this.time += dt;
    for (const run of this.packedRuns) {
      if (run.popAnim > 0) run.popAnim = Math.max(0, run.popAnim - dt * 3);
    }

    if (this.imageCompleteTimer > 0) {
      this.imageCompleteTimer -= dt;
      if (this.imageCompleteTimer <= 0) {
        if (this.imageIndex + 1 < RLE_IMAGES.length) {
          this.loadImage(this.imageIndex + 1);
        } else {
          this.ctx.onStageComplete(2);
        }
      }
    }

    this.render();
  }

  private render(): void {
    const g = this.c2d;
    const canvas = this.canvas;
    if (!g || !canvas) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    g.fillStyle = '#0F172A';
    g.fillRect(0, 0, w, h);

    const { x: gx, y: gy, cellW, cellH, cols, rows } = this.gridRect;

    // Draw raw unpacked pixels
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (this.cellPacked[r]?.[c]) continue;
        const p = PALETTE[this.grid[r][c]];
        const px = gx + c * cellW;
        const py = gy + r * cellH;
        g.fillStyle = p.hex;
        g.fillRect(px + 2, py + 2, cellW - 4, cellH - 4);

        g.strokeStyle = 'rgba(15, 23, 42, 0.45)';
        g.lineWidth = 1.5;
        g.strokeRect(px + 2, py + 2, cellW - 4, cellH - 4);
      }
    }

    // Draw packed RLE pills
    for (const run of this.packedRuns) {
      const p = PALETTE[run.colorKey];
      const count = run.endCol - run.startCol + 1;
      const rx = gx + run.startCol * cellW + 3;
      const ry = gy + run.row * cellH + 3;
      const rw = count * cellW - 6;
      const rh = cellH - 6;

      g.save();
      const bounce = 1 + Math.sin(run.popAnim * Math.PI) * 0.06;
      const cx = rx + rw * 0.5;
      const cy = ry + rh * 0.5;
      g.translate(cx, cy);
      g.scale(bounce, bounce);
      g.translate(-cx, -cy);

      this.roundRect(g, rx, ry, rw, rh, 10);
      g.fillStyle = p.hex;
      g.fill();
      g.lineWidth = 2.5;
      g.strokeStyle = '#10B981';
      g.stroke();

      // Label inside pill
      g.fillStyle = p.textHex;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const label = count >= 2 ? `${count} × ${p.name}` : `1×`;
      const fontSize = Math.max(11, Math.min(15, Math.floor(cellH * 0.34)));
      g.font = `700 ${fontSize}px "Space Mono", monospace`;
      g.fillText(label, cx, cy);
      g.restore();
    }

    // Draw active drag marquee
    if (this.dragging) {
      const startCol = Math.min(this.dragStartCol, this.dragEndCol);
      const endCol = Math.max(this.dragStartCol, this.dragEndCol);
      const count = endCol - startCol + 1;
      const rx = gx + startCol * cellW + 2;
      const ry = gy + this.dragRow * cellH + 2;
      const rw = count * cellW - 4;
      const rh = cellH - 4;

      g.save();
      this.roundRect(g, rx, ry, rw, rh, 8);
      g.strokeStyle = '#FACC15';
      g.lineWidth = 3.5;
      g.stroke();
      g.fillStyle = 'rgba(250, 204, 21, 0.18)';
      g.fill();

      // Floating count pill
      const p = PALETTE[this.dragColorKey];
      const tag = `${count} × ${p.name}`;
      g.font = '700 13px "Space Mono", monospace';
      const tw = g.measureText(tag).width + 18;
      const tx = rx + rw * 0.5 - tw * 0.5;
      const ty = Math.max(6, ry - 30);
      this.roundRect(g, tx, ty, tw, 24, 6);
      g.fillStyle = '#0F172A';
      g.fill();
      g.strokeStyle = '#FACC15';
      g.lineWidth = 1.5;
      g.stroke();
      g.fillStyle = '#FACC15';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(tag, tx + tw * 0.5, ty + 12);
      g.restore();
    }
  }

  private roundRect(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  public getStatusSummary(): Record<string, unknown> {
    return {
      image: RLE_IMAGES[this.imageIndex]?.filename,
      packedRuns: this.packedRuns.length,
      remainingMultiRuns: this.countRemainingMultiRuns(),
    };
  }
}
