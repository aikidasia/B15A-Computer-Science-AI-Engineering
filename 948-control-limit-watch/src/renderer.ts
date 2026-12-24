import type { CalibrationState, ProductionLineState } from './types';

function prepareCanvas(canvas: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; w: number; h: number } | null {
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(rect.width * dpr);
  const targetH = Math.round(rect.height * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w: rect.width, h: rect.height };
}

export function renderLineChart(canvas: HTMLCanvasElement, line: ProductionLineState, timeSec: number): void {
  const prepared = prepareCanvas(canvas);
  if (!prepared) return;
  const { ctx, w, h } = prepared;

  ctx.clearRect(0, 0, w, h);

  // Split canvas: Top 24% is 2D Top-Down Factory Conveyor Telemetry, Bottom 76% is Live SPC Chart
  const conveyorH = Math.max(38, Math.min(62, Math.round(h * 0.24)));
  const chartTop = conveyorH + 6;
  const chartBottom = h - 12;
  const chartLeft = Math.max(58, Math.min(76, w * 0.12));
  const chartRight = w - 16;
  const chartW = Math.max(40, chartRight - chartLeft);
  const chartH = Math.max(60, chartBottom - chartTop);

  // 1. Draw Top-Down Conveyor Belt Telemetry Strip
  drawConveyorStrip(ctx, w, conveyorH, line, timeSec);

  // 2. Draw Live SPC Chart
  const maxSigmaDisplay = 3.8;
  const sigmaToY = (s: number): number => {
    const norm = (maxSigmaDisplay - s) / (maxSigmaDisplay * 2);
    return chartTop + norm * chartH;
  };

  // Shaded Tolerance Bands
  const yTop = chartTop;
  const yUcl = sigmaToY(3.0);
  const yPlus2 = sigmaToY(2.0);
  const yPlus1 = sigmaToY(1.0);
  const yZero = sigmaToY(0.0);
  const yMinus1 = sigmaToY(-1.0);
  const yMinus2 = sigmaToY(-2.0);
  const yLcl = sigmaToY(-3.0);
  const yBot = chartBottom;

  // Breach zones (red tint outside +-3 sigma)
  ctx.fillStyle = 'rgba(239, 68, 68, 0.13)';
  ctx.fillRect(chartLeft, yTop, chartW, yUcl - yTop);
  ctx.fillRect(chartLeft, yLcl, chartW, yBot - yLcl);

  // Watch zones (amber tint between +-2 and +-3 sigma)
  ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
  ctx.fillRect(chartLeft, yUcl, chartW, yPlus2 - yUcl);
  ctx.fillRect(chartLeft, yMinus2, chartW, yLcl - yMinus2);

  // Safe inner band (emerald tint inside +-1 sigma)
  ctx.fillStyle = 'rgba(45, 212, 191, 0.07)';
  ctx.fillRect(chartLeft, yPlus1, chartW, yMinus1 - yPlus1);

  // Subtle vertical grid lines
  ctx.strokeStyle = 'rgba(51, 78, 112, 0.28)';
  ctx.lineWidth = 1;
  const cols = 7;
  for (let c = 0; c <= cols; c++) {
    const gx = chartLeft + (c / cols) * chartW;
    ctx.beginPath();
    ctx.moveTo(gx, yTop);
    ctx.lineTo(gx, yBot);
    ctx.stroke();
  }

  // Horizontal Reference Lines
  // +-2 sigma dotted amber guides
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
  ctx.lineWidth = 1;
  for (const y of [yPlus2, yMinus2]) {
    ctx.beginPath();
    ctx.moveTo(chartLeft, y);
    ctx.lineTo(chartRight, y);
    ctx.stroke();
  }
  ctx.restore();

  // Target center line (dashed teal)
  ctx.save();
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(chartLeft, yZero);
  ctx.lineTo(chartRight, yZero);
  ctx.stroke();
  ctx.restore();

  // UCL & LCL solid red control limit lines
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2;
  for (const y of [yUcl, yLcl]) {
    ctx.beginPath();
    ctx.moveTo(chartLeft, y);
    ctx.lineTo(chartRight, y);
    ctx.stroke();
  }

  // Left Axis Labels
  ctx.font = '700 11px "SpaceMono", monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#f87171';
  ctx.fillText('UCL +3σ', chartLeft - 7, yUcl);
  ctx.fillText('LCL -3σ', chartLeft - 7, yLcl);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 10px "SpaceMono", monospace';
  ctx.fillText('+2σ', chartLeft - 7, yPlus2);
  ctx.fillText('-2σ', chartLeft - 7, yMinus2);

  ctx.fillStyle = '#2dd4bf';
  ctx.font = '700 11px "SpaceMono", monospace';
  ctx.fillText('TARGET', chartLeft - 7, yZero);

  // Plot Data Points & Polyline
  const pts = line.points;
  if (pts.length > 0) {
    const slotCount = 28;
    const stepX = chartW / (slotCount - 1);
    const startSlot = slotCount - pts.length;

    // Polyline glow
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle =
      line.status === 'breach'
        ? '#f87171'
        : line.status === 'warning'
          ? '#fbbf24'
          : '#38bdf8';
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const px = chartLeft + (startSlot + idx) * stepX;
      const py = sigmaToY(Math.max(-maxSigmaDisplay + 0.15, Math.min(maxSigmaDisplay - 0.15, p.sigma)));
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();

    // Individual nodes
    pts.forEach((p, idx) => {
      const px = chartLeft + (startSlot + idx) * stepX;
      const py = sigmaToY(Math.max(-maxSigmaDisplay + 0.15, Math.min(maxSigmaDisplay - 0.15, p.sigma)));
      const isLast = idx === pts.length - 1;

      if (p.breach) {
        // Pulsing red breach ring
        const pulseR = isLast ? 9 + Math.sin(timeSec * 12) * 2.5 : 7.5;
        ctx.beginPath();
        ctx.arc(px, py, pulseR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.32)';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(px, py, isLast ? 5.2 : 3.8, 0, Math.PI * 2);
      ctx.fillStyle = p.breach ? '#ef4444' : p.warning ? '#f59e0b' : '#2dd4bf';
      ctx.fill();
      ctx.lineWidth = isLast ? 2 : 1.2;
      ctx.strokeStyle = '#0b131f';
      ctx.stroke();
    });
  }

  // Calibrated Sweep Flash
  if (line.justCalibratedFlash > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(52, 211, 153, ${line.justCalibratedFlash * 0.22})`;
    ctx.fillRect(chartLeft, yTop, chartW, chartH);
    ctx.font = '700 15px "ChakraPetch", sans-serif';
    ctx.fillStyle = `rgba(167, 243, 208, ${Math.min(1, line.justCalibratedFlash * 1.4)})`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SENSOR CALIBRATED · PROCESS CENTERED', chartLeft + chartW / 2, yZero - 18);
    ctx.restore();
  }
}

function drawConveyorStrip(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  line: ProductionLineState,
  timeSec: number,
): void {
  // Floor plate background
  ctx.fillStyle = '#0e1726';
  ctx.fillRect(0, 0, w, h);

  // Bottom separator border
  ctx.strokeStyle = '#23354d';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, h - 0.5);
  ctx.lineTo(w, h - 0.5);
  ctx.stroke();

  const beltY = Math.round(h * 0.22);
  const beltH = Math.round(h * 0.56);

  // Conveyor belt track
  ctx.fillStyle = '#182436';
  ctx.fillRect(0, beltY, w, beltH);

  // Moving belt slats
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 2;
  const slatSpacing = 26;
  const offsetPx = line.beltOffset * slatSpacing;
  for (let x = -slatSpacing + offsetPx; x < w + slatSpacing; x += slatSpacing) {
    ctx.beginPath();
    ctx.moveTo(x, beltY + 2);
    ctx.lineTo(x, beltY + beltH - 2);
    ctx.stroke();
  }

  // Rails
  ctx.fillStyle = '#2c415e';
  ctx.fillRect(0, beltY - 2, w, 2);
  ctx.fillRect(0, beltY + beltH, w, 2);

  // Left Machine Head (vibrates subtly if drifting/breaching)
  const vib =
    line.status === 'breach'
      ? Math.sin(timeSec * 45) * 2
      : line.status === 'warning'
        ? Math.sin(timeSec * 24) * 1
        : 0;
  ctx.fillStyle = '#1f3047';
  ctx.fillRect(0, 3 + vib, 44, h - 6);
  ctx.strokeStyle = line.status === 'breach' ? '#ef4444' : line.status === 'warning' ? '#f59e0b' : '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(1, 4 + vib, 42, h - 8);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 9px "SpaceMono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line.config.partShape === 'gear' ? 'MILL' : 'LATHE', 22, h / 2 + vib);

  // Scrap Chute Indicator on right-mid
  const chuteX = w * 0.68;
  ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
  ctx.fillRect(chuteX - 18, beltY + beltH, 36, h - (beltY + beltH));
  ctx.fillStyle = '#f87171';
  ctx.font = '700 8px "SpaceMono", monospace';
  ctx.fillText('SCRAP', chuteX, h - 5);

  // Machined Parts on Conveyor
  const midY = beltY + beltH / 2;
  for (const part of line.parts) {
    const px = 48 + part.x * (w - 64);
    const py = midY + part.scrapDrop * (h * 0.45);
    const color =
      part.status === 'scrap'
        ? '#ef4444'
        : part.status === 'warn'
          ? '#f59e0b'
          : part.status === 'good'
            ? '#34d399'
            : '#94a3b8';

    ctx.save();
    ctx.translate(px, py);
    if (line.config.partShape === 'gear') {
      // Top-down precision gear
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(9, beltH * 0.34), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0e1726';
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(3.5, beltH * 0.14), 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Top-down precision machined shaft
      ctx.fillStyle = color;
      ctx.fillRect(-10, -4, 20, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(-8, -2, 16, 2);
    }
    ctx.restore();
  }

  // Center Laser Inspection Sensor Gate
  const gateX = Math.round(48 + 0.48 * (w - 64));
  const laserColor =
    line.status === 'breach'
      ? 'rgba(239, 68, 68, 0.85)'
      : line.status === 'warning'
        ? 'rgba(245, 158, 11, 0.85)'
        : 'rgba(45, 212, 191, 0.85)';

  ctx.strokeStyle = laserColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gateX, 3);
  ctx.lineTo(gateX, h - 4);
  ctx.stroke();

  // Sensor Emitter Housings
  ctx.fillStyle = '#253954';
  ctx.fillRect(gateX - 7, 2, 14, 7);
  ctx.fillRect(gateX - 7, h - 9, 14, 7);
}

export function renderValveDial(canvas: HTMLCanvasElement, cal: CalibrationState): void {
  const prepared = prepareCanvas(canvas);
  if (!prepared) return;
  const { ctx, w, h } = prepared;

  ctx.clearRect(0, 0, w, h);

  const shakeX = cal.shakeTimer > 0 ? Math.sin(cal.shakeTimer * 75) * 6 : 0;
  const cx = w / 2 + shakeX;
  const cy = h / 2;
  const r = Math.min(w, h) * 0.44;

  // Outer machined steel housing
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
  ctx.fillStyle = '#142030';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = cal.lockFlashTimer > 0 ? '#34d399' : '#334e70';
  ctx.stroke();

  // Inner dark gauge face
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
  ctx.fillStyle = '#09101a';
  ctx.fill();

  // Degree tick marks
  for (let i = 0; i < 36; i++) {
    const ang = (i / 36) * Math.PI * 2;
    const major = i % 3 === 0;
    const inner = r - (major ? 16 : 11);
    const outer = r - 5;
    ctx.strokeStyle = major ? 'rgba(155, 177, 201, 0.55)' : 'rgba(108, 132, 158, 0.3)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
    ctx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
    ctx.stroke();
  }

  // Glowing Green Target Zone Arc
  const arcR = r - 24;
  ctx.beginPath();
  ctx.arc(cx, cy, arcR, cal.targetCenter - cal.targetHalfWidth, cal.targetCenter + cal.targetHalfWidth);
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.36)';
  ctx.lineWidth = 22;
  ctx.lineCap = 'butt';
  ctx.stroke();

  // Outer bright edge of target zone
  ctx.beginPath();
  ctx.arc(cx, cy, arcR + 10, cal.targetCenter - cal.targetHalfWidth, cal.targetCenter + cal.targetHalfWidth);
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Precision Bullseye Core Arc
  const bullHalf = cal.targetHalfWidth * 0.36;
  ctx.beginPath();
  ctx.arc(cx, cy, arcR, cal.targetCenter - bullHalf, cal.targetCenter + bullHalf);
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.85)';
  ctx.lineWidth = 14;
  ctx.stroke();

  // Rotating Needle
  const nx = cx + Math.cos(cal.needleAngle) * (r - 10);
  const ny = cy + Math.sin(cal.needleAngle) * (r - 10);

  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(nx, ny);
  ctx.stroke();

  ctx.strokeStyle = '#fff7ed';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(nx, ny);
  ctx.stroke();

  // Center Valve Hub
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fillStyle = '#1e2f45';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#38bdf8';
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 11px "SpaceMono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${cal.lockedValves}/${cal.totalValves}`, cx, cy);

  ctx.restore();
}
