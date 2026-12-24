import { KernelDef, LabStage } from './types';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface RadarWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
}

export interface RenderState {
  stage: LabStage;
  grid: number[][]; // 8x8 active (possibly transformed or noisy)
  gradientMap: number[][]; // 8x8 for Filter Glasses
  corruptedMask: boolean[][]; // 8x8 Pixel Storm cells
  featureMap: (number | null)[][]; // 6x6
  pooledMap: (number | null)[][]; // 3x3
  pooledBestCell: ({ r: number; c: number } | null)[][]; // 3x3
  kernel: KernelDef;
  cursorRow: number; // 0..5
  cursorCol: number; // 0..5
  poolCursorRow: number; // 0..2
  poolCursorCol: number; // 0..2
  matchFlash: number; // 0..1 cyan neon glow intensity
  glassesOn: boolean;
  stormActive: boolean;
  cleanSweepTaps: number;
  time: number;
  particles: SparkParticle[];
  waves: RadarWave[];
  isTitleDemo: boolean;
  missionTitle: string;
}

export interface LabLayout {
  isPortrait: boolean;
  inputRect: Rect;
  inputCell: number;
  kernelRect: Rect;
  featureRect: Rect;
  featureCell: number;
  pooledRect: Rect | null;
  pooledCell: number;
}

export class LabRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private bgReady = false;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  public layout: LabLayout;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context');
    this.ctx = ctx;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgReady = true;
    };
    this.bgImg.src = 'assets/backgrounds/lab_bg.png';

    this.layout = this.computeLayout(1280, 720, 'convolve');
    this.resize();
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth || 1280;
    this.height = window.innerHeight || 720;
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  computeLayout(w: number, h: number, stage: LabStage): LabLayout {
    const isPortrait = h > w * 1.05;
    const isShort = h < 460;
    const topSafe = isShort ? 50 : isPortrait ? 116 : stage === 'test' ? 68 : 74;
    const bottomSafe =
      stage === 'test'
        ? isShort
          ? 185
          : isPortrait
            ? 305
            : 295
        : isShort
          ? 64
          : isPortrait
            ? 172
            : 128;

    const availW = Math.max(260, w - 32);
    const availH = Math.max(180, h - topSafe - bottomSafe);
    const centerX = w / 2;
    const centerY = topSafe + availH / 2;

    if (!isPortrait) {
      // Horizontal pipeline: [8x8 Input] -> [3x3 Kernel] -> [6x6 Feature] (-> [3x3 Pooled])
      const showPool = stage === 'pool' || stage === 'test';
      const gap = Math.max(16, Math.min(34, availW * 0.028));
      const kernelBoxW = showPool ? 0 : Math.min(110, Math.max(76, availW * 0.1));

      // Compute cell sizes so everything fits cleanly
      const totalUnitsW = showPool ? 8 + 6 + 3.6 : 8 + 6;
      const usableW = availW - gap * (showPool ? 2.6 : 2.2) - kernelBoxW;
      const cellByW = usableW / totalUnitsW;
      const cellByH = (availH - 42) / 8;
      const inputCell = Math.max(18, Math.min(52, Math.floor(Math.min(cellByW, cellByH))));
      const inputSize = inputCell * 8;

      const featureCell = Math.max(16, Math.min(48, Math.floor((inputSize * 0.94) / 6)));
      const featureSize = featureCell * 6;

      const pooledCell = showPool ? Math.max(22, Math.min(56, Math.floor((featureSize * 0.85) / 3))) : 0;
      const pooledSize = pooledCell * 3;

      const totalW = showPool
        ? inputSize + gap + featureSize + gap + pooledSize
        : inputSize + gap + kernelBoxW + gap + featureSize;
      const startX = centerX - totalW / 2;

      const inputRect: Rect = {
        x: Math.round(startX),
        y: Math.round(centerY - inputSize / 2 + 8),
        w: inputSize,
        h: inputSize,
      };

      if (!showPool) {
        const kernelRect: Rect = {
          x: Math.round(inputRect.x + inputSize + gap),
          y: Math.round(centerY - kernelBoxW / 2 + 8),
          w: Math.round(kernelBoxW),
          h: Math.round(kernelBoxW),
        };
        const featureRect: Rect = {
          x: Math.round(kernelRect.x + kernelBoxW + gap),
          y: Math.round(centerY - featureSize / 2 + 8),
          w: featureSize,
          h: featureSize,
        };
        return {
          isPortrait: false,
          inputRect,
          inputCell,
          kernelRect,
          featureRect,
          featureCell,
          pooledRect: null,
          pooledCell: 0,
        };
      } else {
        const featureRect: Rect = {
          x: Math.round(inputRect.x + inputSize + gap),
          y: Math.round(centerY - featureSize / 2 + 8),
          w: featureSize,
          h: featureSize,
        };
        const pooledRect: Rect = {
          x: Math.round(featureRect.x + featureSize + gap),
          y: Math.round(centerY - pooledSize / 2 + 8),
          w: pooledSize,
          h: pooledSize,
        };
        const kernelRect: Rect = { x: 0, y: 0, w: 0, h: 0 };
        return {
          isPortrait: false,
          inputRect,
          inputCell,
          kernelRect,
          featureRect,
          featureCell,
          pooledRect,
          pooledCell,
        };
      }
    } else {
      // Portrait stacked layout: Top = 8x8 Input, Bottom = 6x6 Feature (+ 3x3 Pooled beside it)
      const showPool = stage === 'pool' || stage === 'test';
      const vGap = 36;
      const hGap = 16;
      const topH = availH * 0.52;
      const botH = availH * 0.44;

      const inputCell = Math.max(
        18,
        Math.min(40, Math.floor(Math.min((availW - 12) / 8, (topH - 28) / 8)))
      );
      const inputSize = inputCell * 8;
      const inputRect: Rect = {
        x: Math.round(centerX - inputSize / 2),
        y: Math.round(topSafe + 22),
        w: inputSize,
        h: inputSize,
      };

      const botY = inputRect.y + inputSize + vGap;
      if (!showPool) {
        const kernelBoxW = 74;
        const featureCell = Math.max(
          16,
          Math.min(34, Math.floor(Math.min((availW - kernelBoxW - hGap) / 6, (botH - 24) / 6)))
        );
        const featureSize = featureCell * 6;
        const rowW = kernelBoxW + hGap + featureSize;
        const startX = centerX - rowW / 2;
        const kernelRect: Rect = {
          x: Math.round(startX),
          y: Math.round(botY + (featureSize - kernelBoxW) / 2),
          w: kernelBoxW,
          h: kernelBoxW,
        };
        const featureRect: Rect = {
          x: Math.round(kernelRect.x + kernelBoxW + hGap),
          y: Math.round(botY),
          w: featureSize,
          h: featureSize,
        };
        return {
          isPortrait: true,
          inputRect,
          inputCell,
          kernelRect,
          featureRect,
          featureCell,
          pooledRect: null,
          pooledCell: 0,
        };
      } else {
        const featureCell = Math.max(
          14,
          Math.min(28, Math.floor(Math.min((availW - hGap) / 9.8, (botH - 24) / 6)))
        );
        const featureSize = featureCell * 6;
        const pooledCell = Math.max(18, Math.min(34, Math.floor((featureSize * 0.9) / 3)));
        const pooledSize = pooledCell * 3;
        const rowW = featureSize + hGap + pooledSize;
        const startX = centerX - rowW / 2;
        const featureRect: Rect = {
          x: Math.round(startX),
          y: Math.round(botY),
          w: featureSize,
          h: featureSize,
        };
        const pooledRect: Rect = {
          x: Math.round(featureRect.x + featureSize + hGap),
          y: Math.round(botY + (featureSize - pooledSize) / 2),
          w: pooledSize,
          h: pooledSize,
        };
        return {
          isPortrait: true,
          inputRect,
          inputCell,
          kernelRect: { x: 0, y: 0, w: 0, h: 0 },
          featureRect,
          featureCell,
          pooledRect,
          pooledCell,
        };
      }
    }
  }

  hitTestInputGrid(clientX: number, clientY: number): { row: number; col: number } | null {
    const r = this.layout.inputRect;
    if (clientX < r.x || clientX > r.x + r.w || clientY < r.y || clientY > r.y + r.h) {
      return null;
    }
    const c = Math.floor((clientX - r.x) / this.layout.inputCell);
    const row = Math.floor((clientY - r.y) / this.layout.inputCell);
    return {
      row: Math.max(0, Math.min(7, row)),
      col: Math.max(0, Math.min(7, c)),
    };
  }

  hitTestFeatureMap(clientX: number, clientY: number): { pr: number; pc: number } | null {
    const r = this.layout.featureRect;
    if (clientX < r.x || clientX > r.x + r.w || clientY < r.y || clientY > r.y + r.h) {
      return null;
    }
    const c = Math.floor((clientX - r.x) / this.layout.featureCell);
    const row = Math.floor((clientY - r.y) / this.layout.featureCell);
    return {
      pr: Math.max(0, Math.min(2, Math.floor(row / 2))),
      pc: Math.max(0, Math.min(2, Math.floor(c / 2))),
    };
  }

  getInputCellCenter(row: number, col: number): { x: number; y: number } {
    const { inputRect, inputCell } = this.layout;
    return {
      x: inputRect.x + (col + 0.5) * inputCell,
      y: inputRect.y + (row + 0.5) * inputCell,
    };
  }

  getFeatureCellCenter(row: number, col: number): { x: number; y: number } {
    const { featureRect, featureCell } = this.layout;
    return {
      x: featureRect.x + (col + 0.5) * featureCell,
      y: featureRect.y + (row + 0.5) * featureCell,
    };
  }

  getPooledCellCenter(pr: number, pc: number): { x: number; y: number } | null {
    if (!this.layout.pooledRect) return null;
    const { pooledRect, pooledCell } = this.layout;
    return {
      x: pooledRect.x + (pc + 0.5) * pooledCell,
      y: pooledRect.y + (pr + 0.5) * pooledCell,
    };
  }

  render(state: RenderState): void {
    this.layout = this.computeLayout(this.width, this.height, state.stage);
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this.drawBackdrop(ctx, state.time);
    this.drawPanelFrame(ctx, this.layout.inputRect, `INPUT IMAGE (8×8) • ${state.missionTitle.toUpperCase()}`, '#22d3ee');
    this.drawInputGrid(ctx, state);

    if (this.layout.kernelRect.w > 0) {
      this.drawKernelPanel(ctx, state);
      this.drawConvolutionBeams(ctx, state);
    }

    const fmLabel =
      state.stage === 'pool'
        ? 'FEATURE MAP (6×6) • TAP 2×2 BLOCKS'
        : `FEATURE MAP (6×6) • ${state.kernel.shortName.toUpperCase()}`;
    this.drawPanelFrame(ctx, this.layout.featureRect, fmLabel, state.stage === 'pool' ? '#f59e0b' : '#14b8a6');
    this.drawFeatureMap(ctx, state);

    if (this.layout.pooledRect) {
      this.drawPanelFrame(ctx, this.layout.pooledRect, 'MAX-POOLED (3×3)', '#22d3ee');
      this.drawPooledMap(ctx, state);
      this.drawPoolingBeams(ctx, state);
    }

    this.drawWaves(ctx, state.waves);
    this.drawParticles(ctx, state.particles);

    ctx.restore();
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, time: number): void {
    ctx.fillStyle = '#07101e';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.bgReady) {
      const scale = Math.max(this.width / this.bgImg.width, this.height / this.bgImg.height);
      const dw = this.bgImg.width * scale;
      const dh = this.bgImg.height * scale;
      ctx.globalAlpha = 0.42;
      ctx.drawImage(this.bgImg, (this.width - dw) / 2, (this.height - dh) / 2, dw, dh);
      ctx.globalAlpha = 1;
    }

    // Subtle dark readability radial overlay
    const grad = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      80,
      this.width / 2,
      this.height / 2,
      Math.max(this.width, this.height) * 0.72
    );
    grad.addColorStop(0, 'rgba(7, 18, 34, 0.25)');
    grad.addColorStop(1, 'rgba(4, 10, 20, 0.78)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Animated faint blueprint scanline
    const scanY = ((time * 38) % (this.height + 120)) - 60;
    const scanGrad = ctx.createLinearGradient(0, scanY - 40, 0, scanY + 40);
    scanGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
    scanGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.05)');
    scanGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, scanY - 40, this.width, 80);
  }

  private drawPanelFrame(ctx: CanvasRenderingContext2D, rect: Rect, label: string, accent: string): void {
    const pad = 8;
    ctx.save();
    ctx.fillStyle = 'rgba(8, 18, 34, 0.86)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, rect.x - pad, rect.y - pad, rect.w + pad * 2, rect.h + pad * 2, 12);
    ctx.fill();
    ctx.stroke();

    // Header label above panel
    ctx.font = '700 12px "SpaceMono", monospace';
    ctx.fillStyle = accent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, rect.x - 2, rect.y - pad - 5);
    ctx.restore();
  }

  private drawInputGrid(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { inputRect, inputCell } = this.layout;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const x = inputRect.x + c * inputCell;
        const y = inputRect.y + r * inputCell;
        const val = state.grid[r][c];
        const corrupted = state.corruptedMask[r][c];

        // Base pixel luminance
        const lum = Math.round(14 + val * 215);
        const blueTint = Math.round(28 + val * 225);
        ctx.fillStyle = corrupted
          ? `rgb(${150 + Math.round(Math.sin(state.time * 24 + r * 3 + c) * 70)}, 32, ${95 + Math.round(Math.cos(state.time * 19 + c) * 60)})`
          : `rgb(${Math.round(lum * 0.72)}, ${Math.round(lum * 0.92)}, ${blueTint})`;
        ctx.fillRect(x + 1, y + 1, inputCell - 2, inputCell - 2);

        // Filter Glasses edge gradient overlay
        if (state.glassesOn && !corrupted) {
          const g = state.gradientMap[r][c];
          if (g > 0.35) {
            ctx.fillStyle = `rgba(34, 211, 238, ${g * 0.34})`;
            ctx.fillRect(x + 1, y + 1, inputCell - 2, inputCell - 2);
            ctx.strokeStyle = `rgba(103, 232, 249, ${g * 0.85})`;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 2, y + 2, inputCell - 4, inputCell - 4);
          }
        }

        // Corrupted noise static bars
        if (corrupted) {
          ctx.fillStyle = 'rgba(255, 228, 230, 0.75)';
          const jitter = Math.sin(state.time * 32 + r * 5 + c * 7) * 3;
          ctx.fillRect(x + 4, y + inputCell * 0.35 + jitter, inputCell - 8, 3);
          ctx.fillRect(x + 6, y + inputCell * 0.65 - jitter, inputCell - 12, 2);
        } else if (inputCell >= 28) {
          // Crisp brightness number
          ctx.font = '700 10px "SpaceMono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = val > 0.55 ? 'rgba(6, 18, 34, 0.82)' : 'rgba(148, 163, 184, 0.62)';
          ctx.fillText(val.toFixed(1).replace('0.', '.'), x + inputCell / 2, y + inputCell / 2);
        }

        ctx.strokeStyle = 'rgba(30, 58, 95, 0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, inputCell - 1, inputCell - 1);
      }
    }

    // Draw animated 3x3 scanning window during convolve stage (and title demo)
    if (state.stage === 'convolve') {
      const wx = inputRect.x + state.cursorCol * inputCell;
      const wy = inputRect.y + state.cursorRow * inputCell;
      const ws = inputCell * 3;
      const flash = state.matchFlash;
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 6);

      ctx.save();
      // Neon outer glow
      ctx.shadowColor = state.stormActive ? '#fb7185' : '#22d3ee';
      ctx.shadowBlur = state.stormActive ? 14 : 14 + flash * 28 + pulse * 6;
      ctx.fillStyle = state.stormActive
        ? 'rgba(251, 113, 133, 0.14)'
        : `rgba(34, 211, 238, ${0.12 + flash * 0.32})`;
      ctx.fillRect(wx, wy, ws, ws);

      ctx.strokeStyle = state.stormActive
        ? '#fb7185'
        : flash > 0.2
          ? '#a5f3fc'
          : '#22d3ee';
      ctx.lineWidth = 2.5 + flash * 2.5;
      ctx.strokeRect(wx + 1, wy + 1, ws - 2, ws - 2);

      // Corner brackets for crisp sci-fi scanning look
      const b = Math.min(12, inputCell * 0.38);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.shadowBlur = 0;
      const corners = [
        [wx, wy, 1, 1],
        [wx + ws, wy, -1, 1],
        [wx, wy + ws, 1, -1],
        [wx + ws, wy + ws, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx + dx * b, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * b);
        ctx.stroke();
      }

      // Overlay kernel weights faintly inside the 3x3 window
      if (inputCell >= 26 && !state.stormActive) {
        ctx.font = '700 10px "SpaceMono", monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        for (let kr = 0; kr < 3; kr++) {
          for (let kc = 0; kc < 3; kc++) {
            const w = state.kernel.weights[kr][kc];
            if (w === 0) continue;
            ctx.fillStyle = w > 0 ? '#67e8f9' : '#fda4af';
            ctx.fillText(
              w > 0 ? `+${w}` : `${w}`,
              wx + (kc + 1) * inputCell - 3,
              wy + kr * inputCell + 2
            );
          }
        }
      }
      ctx.restore();
    }
  }

  private drawKernelPanel(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const r = this.layout.kernelRect;
    const cell = r.w / 3;

    ctx.save();
    ctx.fillStyle = 'rgba(10, 22, 42, 0.92)';
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 10);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 10px "SpaceMono", monospace';
    ctx.fillStyle = '#67e8f9';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('3×3 KERNEL', r.x + r.w / 2, r.y - 9);

    for (let kr = 0; kr < 3; kr++) {
      for (let kc = 0; kc < 3; kc++) {
        const w = state.kernel.weights[kr][kc];
        const x = r.x + kc * cell;
        const y = r.y + kr * cell;
        ctx.fillStyle =
          w > 0
            ? 'rgba(34, 211, 238, 0.25)'
            : w < 0
              ? 'rgba(251, 113, 133, 0.22)'
              : 'rgba(30, 41, 59, 0.6)';
        ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);

        ctx.font = `700 ${Math.max(11, Math.floor(cell * 0.42))}px "SpaceMono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = w > 0 ? '#67e8f9' : w < 0 ? '#fda4af' : '#94a3b8';
        ctx.fillText(w > 0 ? `+${w}` : `${w}`, x + cell / 2, y + cell / 2);
      }
    }
    ctx.restore();
  }

  private drawConvolutionBeams(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { inputRect, inputCell, kernelRect, featureRect, featureCell } = this.layout;
    const wx = inputRect.x + (state.cursorCol + 1.5) * inputCell;
    const wy = inputRect.y + (state.cursorRow + 1.5) * inputCell;
    const kx = kernelRect.x + kernelRect.w / 2;
    const ky = kernelRect.y + kernelRect.h / 2;
    const fx = featureRect.x + (state.cursorCol + 0.5) * featureCell;
    const fy = featureRect.y + (state.cursorRow + 0.5) * featureCell;

    ctx.save();
    ctx.strokeStyle =
      state.matchFlash > 0.2
        ? 'rgba(103, 232, 249, 0.85)'
        : 'rgba(34, 211, 238, 0.35)';
    ctx.lineWidth = 1.5 + state.matchFlash * 2;
    ctx.setLineDash([5, 5]);
    ctx.lineDashOffset = -state.time * 36;

    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    ctx.restore();
  }

  private drawFeatureMap(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { featureRect, featureCell } = this.layout;

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const x = featureRect.x + c * featureCell;
        const y = featureRect.y + r * featureCell;
        const val = state.featureMap[r][c];

        if (val === null) {
          ctx.fillStyle = 'rgba(15, 28, 48, 0.8)';
          ctx.fillRect(x + 1, y + 1, featureCell - 2, featureCell - 2);
        } else {
          // Cyan/teal activation glow
          const strong = val >= 0.45;
          const alpha = 0.14 + val * 0.86;
          ctx.fillStyle = strong
            ? `rgba(34, 211, 238, ${alpha})`
            : `rgba(20, 184, 166, ${alpha * 0.72})`;
          ctx.fillRect(x + 1, y + 1, featureCell - 2, featureCell - 2);

          if (featureCell >= 24) {
            ctx.font = '700 10px "SpaceMono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = val > 0.5 ? '#041220' : '#cbd5e1';
            ctx.fillText(Math.round(val * 9).toString(), x + featureCell / 2, y + featureCell / 2);
          }
        }

        ctx.strokeStyle = 'rgba(30, 58, 95, 0.65)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, featureCell - 1, featureCell - 1);
      }
    }

    // Active target cell highlight during convolve
    if (state.stage === 'convolve') {
      const fx = featureRect.x + state.cursorCol * featureCell;
      const fy = featureRect.y + state.cursorRow * featureCell;
      ctx.save();
      ctx.strokeStyle = state.matchFlash > 0.2 ? '#ffffff' : '#67e8f9';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 10 + state.matchFlash * 16;
      ctx.strokeRect(fx + 1, fy + 1, featureCell - 2, featureCell - 2);
      ctx.restore();
    }

    // 2x2 Max-Pooling blocks during pool & test stages
    if (state.stage === 'pool' || state.stage === 'test') {
      for (let pr = 0; pr < 3; pr++) {
        for (let pc = 0; pc < 3; pc++) {
          const bx = featureRect.x + pc * 2 * featureCell;
          const by = featureRect.y + pr * 2 * featureCell;
          const bs = featureCell * 2;
          const isPooled = state.pooledMap[pr][pc] !== null;
          const isActive =
            state.stage === 'pool' && pr === state.poolCursorRow && pc === state.poolCursorCol;

          ctx.save();
          ctx.strokeStyle = isActive
            ? '#fbbf24'
            : isPooled
              ? 'rgba(34, 211, 238, 0.65)'
              : 'rgba(245, 158, 11, 0.45)';
          ctx.lineWidth = isActive ? 3 : 1.5;
          if (isActive) {
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 14;
          }
          ctx.strokeRect(bx + 1.5, by + 1.5, bs - 3, bs - 3);

          // Highlight the winning max cell inside pooled blocks
          const best = state.pooledBestCell[pr][pc];
          if (best) {
            const mx = featureRect.x + best.c * featureCell;
            const my = featureRect.y + best.r * featureCell;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.strokeRect(mx + 2, my + 2, featureCell - 4, featureCell - 4);
          }
          ctx.restore();
        }
      }
    }
  }

  private drawPooledMap(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const prRect = this.layout.pooledRect;
    if (!prRect) return;
    const cell = this.layout.pooledCell;

    for (let pr = 0; pr < 3; pr++) {
      for (let pc = 0; pc < 3; pc++) {
        const x = prRect.x + pc * cell;
        const y = prRect.y + pr * cell;
        const val = state.pooledMap[pr][pc];

        if (val === null) {
          ctx.fillStyle = 'rgba(15, 28, 48, 0.85)';
          ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
        } else {
          ctx.save();
          ctx.fillStyle = `rgba(34, 211, 238, ${0.18 + val * 0.82})`;
          if (val >= 0.45) {
            ctx.shadowColor = '#22d3ee';
            ctx.shadowBlur = 12;
          }
          ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
          ctx.restore();

          ctx.font = '700 13px "SpaceMono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = val > 0.5 ? '#041220' : '#e2e8f0';
          ctx.fillText(Math.round(val * 9).toString(), x + cell / 2, y + cell / 2);
        }

        const isActive =
          state.stage === 'pool' && pr === state.poolCursorRow && pc === state.poolCursorCol;
        ctx.strokeStyle = isActive ? '#fbbf24' : 'rgba(34, 211, 238, 0.45)';
        ctx.lineWidth = isActive ? 2.5 : 1;
        ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
      }
    }
  }

  private drawPoolingBeams(ctx: CanvasRenderingContext2D, state: RenderState): void {
    if (state.stage !== 'pool' || !this.layout.pooledRect) return;
    const { featureRect, featureCell, pooledRect, pooledCell } = this.layout;
    const fx = featureRect.x + (state.poolCursorCol * 2 + 1) * featureCell;
    const fy = featureRect.y + (state.poolCursorRow * 2 + 1) * featureCell;
    const px = pooledRect.x + (state.poolCursorCol + 0.5) * pooledCell;
    const py = pooledRect.y + (state.poolCursorRow + 0.5) * pooledCell;

    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.lineDashOffset = -state.time * 32;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.restore();
  }

  private drawWaves(ctx: CanvasRenderingContext2D, waves: RadarWave[]): void {
    for (const w of waves) {
      const alpha = Math.max(0, 1 - w.life / w.maxLife);
      ctx.save();
      ctx.strokeStyle = `rgba(34, 211, 238, ${alpha * 0.9})`;
      ctx.lineWidth = 3 * alpha + 1;
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, particles: SparkParticle[]): void {
    for (const p of particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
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
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
