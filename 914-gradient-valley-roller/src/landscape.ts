import { LevelConfig } from './types';

/**
 * Evaluates raw mathematical loss L(x, y; reg) for x, y in [-1, 1].
 * Higher regularization smooths out noisy ridges and adds gentle L2 bowl pull.
 */
export function evaluateRawLoss(
  level: LevelConfig,
  x: number,
  y: number,
  regularization: number
): number {
  const reg = Math.max(0, Math.min(1, regularization));
  // Base quadratic bowl
  let h = 0.72 + level.bowlCurvature * (x * x + y * y) * 0.55;

  // Regularization adds a gentle L2 weight-decay bowl pull centered near the global valley
  h += reg * 0.14 * (x * x + y * y);

  // Subtract Gaussian valleys (global & local minima)
  for (const v of level.valleys) {
    const dx = x - v.x;
    const dy = y - v.y;
    const r2 = dx * dx + dy * dy;
    // Regularization slightly flattens shallow local traps while preserving global valley
    const depthScale = v.isGlobal ? 1.0 - reg * 0.08 : 1.0 - reg * 0.36;
    const sigma = v.sigma * (1 + reg * 0.10);
    h -= v.depth * depthScale * Math.exp(-r2 / (2 * sigma * sigma));
  }

  // Rugged sinusoidal ridges (damped strongly by regularization)
  if (level.ridgeAmp > 0) {
    const damp = 1.0 - reg * 0.85;
    const f = level.ridgeFreq;
    const wave =
      Math.sin(x * f + 0.6) * Math.cos(y * f - 0.4) * 0.65 +
      Math.sin((x + y) * f * 0.7) * 0.35;
    h += level.ridgeAmp * damp * wave;
  }

  return h;
}

/**
 * Returns normalized loss in [0.04, 1.00] for consistent HUD & contour scaling.
 */
export function evaluateLoss(
  level: LevelConfig,
  x: number,
  y: number,
  regularization: number
): number {
  const raw = evaluateRawLoss(level, x, y, regularization);
  // Shift and clamp cleanly so the deepest global minimum sits around 0.06..0.09
  const norm = (raw + 0.18) / 1.35;
  return Math.max(0.04, Math.min(1.0, norm));
}

/**
 * Computes central-difference gradient (dL/dx, dL/dy).
 */
export function evaluateGradient(
  level: LevelConfig,
  x: number,
  y: number,
  regularization: number
): { gx: number; gy: number } {
  const eps = 0.004;
  const gx =
    (evaluateLoss(level, x + eps, y, regularization) -
      evaluateLoss(level, x - eps, y, regularization)) /
    (2 * eps);
  const gy =
    (evaluateLoss(level, x, y + eps, regularization) -
      evaluateLoss(level, x, y - eps, regularization)) /
    (2 * eps);
  return { gx, gy };
}

/**
 * Finds the global minimum valley definition for a level.
 */
export function getGlobalValley(level: LevelConfig) {
  return level.valleys.find((v) => v.isGlobal) ?? level.valleys[0];
}

// Elevation band palette: deep indigo-emerald valley -> dark slate -> midnight blue -> high ridge violet-slate
const BAND_COLORS: [number, number, number][] = [
  [6, 36, 46],   // 0: deepest valley (deep teal-slate)
  [9, 28, 52],   // 1: low valley
  [12, 24, 54],  // 2: lower slope
  [17, 29, 64],  // 3: mid-low slope
  [23, 35, 76],  // 4: mid slope
  [30, 42, 89],  // 5: mid-high slope
  [38, 49, 102], // 6: upper slope
  [48, 56, 114], // 7: ridge
  [60, 64, 126], // 8: high peak
];

/**
 * Bakes a sleek 512x512 topographic contour map with dark slate/indigo elevation bands,
 * glowing cyan/emerald contour isolines, and coordinate radar grid overlay.
 */
export function renderTopographicCanvas(
  canvas: HTMLCanvasElement,
  level: LevelConfig,
  regularization: number
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const img = ctx.createImageData(w, h);
  const data = img.data;

  // Sample grid at full resolution (512x512 = 262k px, ~8ms in JS)
  const field = new Float32Array(w * h);
  const numLevels = 14;

  for (let py = 0; py < h; py++) {
    const ny = (py / (h - 1)) * 2 - 1;
    const rowOff = py * w;
    for (let px = 0; px < w; px++) {
      const nx = (px / (w - 1)) * 2 - 1;
      field[rowOff + px] = evaluateLoss(level, nx, ny, regularization);
    }
  }

  for (let py = 0; py < h; py++) {
    const rowOff = py * w;
    for (let px = 0; px < w; px++) {
      const val = field[rowOff + px];
      const scaled = Math.max(0, Math.min(0.9999, val)) * numLevels;
      const bandIdx = Math.floor(scaled);

      // Map band to palette smoothly
      const palPos = (bandIdx / numLevels) * (BAND_COLORS.length - 1);
      const p0 = Math.floor(palPos);
      const p1 = Math.min(BAND_COLORS.length - 1, p0 + 1);
      const t = palPos - p0;
      let r = BAND_COLORS[p0][0] + (BAND_COLORS[p1][0] - BAND_COLORS[p0][0]) * t;
      let g = BAND_COLORS[p0][1] + (BAND_COLORS[p1][1] - BAND_COLORS[p0][1]) * t;
      let b = BAND_COLORS[p0][2] + (BAND_COLORS[p1][2] - BAND_COLORS[p0][2]) * t;

      // Check contour boundary against right/bottom neighbor for crisp 1px glowing isolines
      const rightBand = px < w - 1 ? Math.floor(Math.min(0.9999, field[rowOff + px + 1]) * numLevels) : bandIdx;
      const downBand = py < h - 1 ? Math.floor(Math.min(0.9999, field[rowOff + w + px]) * numLevels) : bandIdx;
      const isContour = rightBand !== bandIdx || downBand !== bandIdx;

      // Subtle directional hillshade from neighbors
      if (px > 0 && py > 0) {
        const dx = val - field[rowOff + px - 1];
        const dy = val - field[rowOff - w + px];
        const shade = (dx + dy) * 320;
        r = Math.max(0, Math.min(255, r + shade));
        g = Math.max(0, Math.min(255, g + shade * 1.1));
        b = Math.max(0, Math.min(255, b + shade * 1.25));
      }

      if (isContour) {
        // Major contour lines every 2 bands glow brighter; deep valley contours tint emerald-cyan
        const isMajor = bandIdx % 2 === 0;
        const isDeep = val < 0.28;
        if (isDeep) {
          r = isMajor ? 52 : 28;
          g = isMajor ? 225 : 155;
          b = isMajor ? 185 : 145;
        } else {
          r = isMajor ? 58 : 38;
          g = isMajor ? 182 : 122;
          b = isMajor ? 245 : 196;
        }
      }

      const idx = (rowOff + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);

  // Overlay subtle Coordinate Radar Plotter grid & range rings
  ctx.save();
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.10)';
  ctx.lineWidth = 1;

  // Grid lines (8x8)
  const step = w / 8;
  for (let i = 1; i < 8; i++) {
    const pos = Math.round(i * step) + 0.5;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(w, pos);
    ctx.stroke();
  }

  // Center crosshair
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.22)';
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Concentric radar rings
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.12)';
  for (const frac of [0.22, 0.42, 0.65, 0.88]) {
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, (w / 2) * frac, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Axis labels (Weight w1, Weight w2)
  ctx.fillStyle = 'rgba(148, 163, 184, 0.68)';
  ctx.font = 'bold 11px "Space Mono", monospace';
  ctx.fillText('WEIGHT W1 →', w - 92, h / 2 - 6);
  ctx.fillText('↑ WEIGHT W2', w / 2 + 6, 16);

  // Outer sleek border frame
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
  ctx.restore();
}
