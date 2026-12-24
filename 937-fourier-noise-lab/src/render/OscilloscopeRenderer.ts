import {
  ancResidualFactor,
  combinedFilterGainAt,
} from '../audio/SignalEngine';
import type { FilterState, MissionConfig, SignalMetrics, ViewMode } from '../types';

const MIN_FREQ = 20;
const MAX_FREQ = 10000;
const LOG_MIN = Math.log10(MIN_FREQ);
const LOG_MAX = Math.log10(MAX_FREQ);

function freqToNorm(f: number): number {
  const clamped = Math.max(MIN_FREQ, Math.min(MAX_FREQ, f));
  return (Math.log10(clamped) - LOG_MIN) / (LOG_MAX - LOG_MIN);
}

function normToFreq(n: number): number {
  const clamped = Math.max(0, Math.min(1, n));
  return Math.pow(10, LOG_MIN + clamped * (LOG_MAX - LOG_MIN));
}

/**
 * Rainbow frequency gradient spanning from deep indigo lows to bright violet highs.
 */
function createRainbowGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  alpha = 1
): CanvasGradient {
  const grad = ctx.createLinearGradient(x0, 0, x1, 0);
  grad.addColorStop(0.0, `rgba(67, 56, 202, ${alpha})`);   // Deep Indigo (lows)
  grad.addColorStop(0.18, `rgba(37, 99, 235, ${alpha})`);  // Electric Blue
  grad.addColorStop(0.38, `rgba(6, 182, 212, ${alpha})`);  // Luminous Cyan
  grad.addColorStop(0.56, `rgba(16, 185, 129, ${alpha})`); // Emerald
  grad.addColorStop(0.72, `rgba(245, 158, 11, ${alpha})`); // Amber Gold
  grad.addColorStop(0.86, `rgba(236, 72, 153, ${alpha})`); // Magenta
  grad.addColorStop(1.0, `rgba(192, 132, 252, ${alpha})`); // Bright Violet (highs)
  return grad;
}

interface ProbeState {
  active: boolean;
  x: number;
  y: number;
}

export class OscilloscopeRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 800;
  private height = 400;
  private dpr = 1;
  private probe: ProbeState = { active: false, x: 0, y: 0 };
  private onFreqInspect?: (freqHz: number) => void;
  private lastFreqRect = { x: 0, y: 0, w: 0, h: 0 };

  constructor(canvas: HTMLCanvasElement, onFreqInspect?: (freqHz: number) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D oscilloscope canvas context');
    }
    this.ctx = ctx;
    this.onFreqInspect = onFreqInspect;
    this.bindPointerEvents();
  }

  private bindPointerEvents(): void {
    const updateProbe = (e: PointerEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      this.probe.x = e.clientX - rect.left;
      this.probe.y = e.clientY - rect.top;
      this.probe.active = true;
    };

    this.canvas.addEventListener('pointermove', updateProbe);
    this.canvas.addEventListener('pointerdown', (e) => {
      updateProbe(e);
      const fr = this.lastFreqRect;
      if (
        fr.w > 0 &&
        this.probe.x >= fr.x &&
        this.probe.x <= fr.x + fr.w &&
        this.probe.y >= fr.y &&
        this.probe.y <= fr.y + fr.h
      ) {
        const norm = (this.probe.x - fr.x) / fr.w;
        const hz = Math.round(normToFreq(norm));
        this.onFreqInspect?.(hz);
      }
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.probe.active = false;
    });
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(180, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.canvas.width !== Math.floor(w * this.dpr) || this.canvas.height !== Math.floor(h * this.dpr)) {
      this.canvas.width = Math.floor(w * this.dpr);
      this.canvas.height = Math.floor(h * this.dpr);
    }
    this.width = w;
    this.height = h;
  }

  public render(
    timeSec: number,
    viewMode: ViewMode,
    mission: MissionConfig,
    filters: FilterState,
    metrics: SignalMetrics
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Deep luminous obsidian-indigo lab screen background
    ctx.fillStyle = '#060916';
    ctx.fillRect(0, 0, this.width, this.height);

    const pad = this.width < 520 ? 8 : 12;
    const gap = this.width < 520 ? 8 : 12;

    if (viewMode === 'time') {
      this.lastFreqRect = { x: 0, y: 0, w: 0, h: 0 };
      this.drawTimeScope(
        ctx,
        pad,
        pad,
        this.width - pad * 2,
        this.height - pad * 2,
        timeSec,
        mission,
        filters,
        metrics
      );
    } else if (viewMode === 'freq') {
      this.drawFreqScope(
        ctx,
        pad,
        pad,
        this.width - pad * 2,
        this.height - pad * 2,
        timeSec,
        mission,
        filters,
        metrics
      );
    } else {
      // DUAL mode: side-by-side on wide screens, stacked vertically on narrow/portrait screens
      const isSideBySide = this.width >= 680;
      if (isSideBySide) {
        const panelW = (this.width - pad * 2 - gap) / 2;
        const panelH = this.height - pad * 2;
        this.drawTimeScope(ctx, pad, pad, panelW, panelH, timeSec, mission, filters, metrics);
        this.drawFreqScope(ctx, pad + panelW + gap, pad, panelW, panelH, timeSec, mission, filters, metrics);
      } else {
        const panelW = this.width - pad * 2;
        const panelH = (this.height - pad * 2 - gap) / 2;
        this.drawTimeScope(ctx, pad, pad, panelW, panelH, timeSec, mission, filters, metrics);
        this.drawFreqScope(ctx, pad, pad + panelH + gap, panelW, panelH, timeSec, mission, filters, metrics);
      }
    }

    ctx.restore();
  }

  private drawPanelFrame(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
    subtitle: string,
    accentColor: string
  ): { innerX: number; innerY: number; innerW: number; innerH: number } {
    // Panel glass backdrop
    const bgGrad = ctx.createLinearGradient(x, y, x, y + h);
    bgGrad.addColorStop(0, '#0a1026');
    bgGrad.addColorStop(1, '#050814');

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.35)';
    ctx.stroke();

    // Header bar
    const headerH = 26;
    ctx.fillStyle = 'rgba(15, 23, 52, 0.85)';
    ctx.beginPath();
    ctx.roundRect(x + 1, y + 1, w - 2, headerH, [9, 9, 0, 0]);
    ctx.fill();

    // Status LED dot
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(x + 13, y + headerH / 2 + 1, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 23, y + headerH / 2 + 1);

    if (w > 440) {
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'right';
      ctx.fillText(subtitle, x + w - 10, y + headerH / 2 + 1);
    }

    ctx.restore();

    const mX = 10;
    const mBottom = 22;
    return {
      innerX: x + mX,
      innerY: y + headerH + 6,
      innerW: Math.max(40, w - mX * 2),
      innerH: Math.max(40, h - headerH - mBottom - 6),
    };
  }

  private drawTimeScope(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    timeSec: number,
    mission: MissionConfig,
    filters: FilterState,
    metrics: SignalMetrics
  ): void {
    const inner = this.drawPanelFrame(
      ctx,
      x,
      y,
      w,
      h,
      'TIME DOMAIN — OSCILLOSCOPE',
      'Amplitude vs. Time (ms)',
      metrics.overCutWarning ? '#f59e0b' : '#22d3ee'
    );

    ctx.save();
    // Clip to scope area
    ctx.beginPath();
    ctx.rect(inner.innerX, inner.innerY, inner.innerW, inner.innerH);
    ctx.clip();

    // Reticle grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
    ctx.lineWidth = 1;
    const cols = 8;
    const rows = 4;
    for (let c = 1; c < cols; c++) {
      const gx = inner.innerX + (inner.innerW * c) / cols;
      ctx.beginPath();
      ctx.moveTo(gx, inner.innerY);
      ctx.lineTo(gx, inner.innerY + inner.innerH);
      ctx.stroke();
    }
    for (let r = 1; r < rows; r++) {
      const gy = inner.innerY + (inner.innerH * r) / rows;
      ctx.beginPath();
      ctx.moveTo(inner.innerX, gy);
      ctx.lineTo(inner.innerX + inner.innerW, gy);
      ctx.stroke();
    }

    // Center 0V baseline
    const midY = inner.innerY + inner.innerH * 0.5;
    const ampScale = inner.innerH * 0.38;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(inner.innerX, midY);
    ctx.lineTo(inner.innerX + inner.innerW, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    const samples = Math.min(260, Math.max(120, Math.floor(inner.innerW / 2)));
    const inf = mission.interference;
    const integrityFactor = metrics.signalIntegrity / 100;
    const humFreq = inf.humFreq ?? 60;
    const ancPhaseRad = (filters.ancPhaseDeg * Math.PI) / 180;

    // Helper for clean melody waveform at phase t (in window 0..0.045s)
    const cleanWave = (t: number): number => {
      const mod = 0.85 + 0.15 * Math.sin(timeSec * 3.1);
      const baseFreq = mission.signalType === 'sensor_chime' ? 380 : 250;
      return (
        mod *
        (0.55 * Math.sin(2 * Math.PI * baseFreq * t + timeSec * 7.5) +
          0.25 * Math.sin(2 * Math.PI * (baseFreq * 1.5) * t + timeSec * 11.2) +
          0.12 * Math.sin(2 * Math.PI * (baseFreq * 2.0) * t + timeSec * 5.4))
      );
    };

    const roarWave = (t: number): number => {
      return (
        0.72 * Math.sin(2 * Math.PI * 68 * t + timeSec * 12) +
        0.28 * Math.sin(2 * Math.PI * 108 * t + timeSec * 16)
      );
    };

    // 1. Dim Ghost Trace: Raw Unfiltered Signal (shows what noise looks like before filtering)
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const px = inner.innerX + u * inner.innerW;
      const t = u * 0.042;
      const raw =
        cleanWave(t) * 0.55 +
        inf.hum60Hz * 0.52 * Math.sin(2 * Math.PI * humFreq * t + timeSec * 18) +
        inf.cabinRoar * 0.52 * roarWave(t) +
        inf.highFreqHiss * 0.28 * Math.sin(2 * Math.PI * 1850 * t + i * 2.7 + timeSec * 90);
      const py = midY - raw * ampScale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.24)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // 2. If ANC is enabled, draw the cyan dashed Anti-Noise Wave so players see phase inversion!
    if (filters.ancEnabled) {
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const px = inner.innerX + u * inner.innerW;
        const t = u * 0.042;
        const antiRoar =
          filters.ancGain *
          0.52 *
          (0.72 * Math.sin(2 * Math.PI * 68 * t + timeSec * 12 + ancPhaseRad) +
            0.28 * Math.sin(2 * Math.PI * 108 * t + timeSec * 16 + ancPhaseRad));
        const py = midY - antiRoar * ampScale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3. Primary Luminous Filtered Output Waveform
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const px = inner.innerX + u * inner.innerW;
      const t = u * 0.042;

      const cleanPart = cleanWave(t) * 0.58 * Math.max(0.18, integrityFactor);
      const humPart = metrics.humLevel * 0.52 * Math.sin(2 * Math.PI * humFreq * t + timeSec * 18);
      const roarPart = metrics.roarLevel * 0.52 * roarWave(t);
      const hissPart =
        metrics.hissLevel * 0.3 * Math.sin(2 * Math.PI * 1950 * t + i * 3.1 + timeSec * 110);

      // Visual crackle/clipping when over-cutting desired signal
      const overCutJitter = metrics.overCutWarning
        ? (Math.sin(i * 19.3 + timeSec * 85) * 0.18)
        : 0;

      const outVal = Math.max(-1.15, Math.min(1.15, cleanPart + humPart + roarPart + hissPart + overCutJitter));
      const py = midY - outVal * ampScale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }

    // Glow pass
    const waveStroke = metrics.overCutWarning
      ? '#f59e0b'
      : metrics.clarity >= mission.passCriteria.minClarity
        ? '#34d399'
        : '#38bdf8';

    ctx.shadowColor = waveStroke;
    ctx.shadowBlur = 10;
    ctx.strokeStyle = waveStroke;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.restore();

    // Bottom axis labels & legend
    ctx.save();
    ctx.font = '400 10px "Space Mono", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText('0 ms', inner.innerX, inner.innerY + inner.innerH + 5);
    ctx.textAlign = 'center';
    ctx.fillText('21 ms', inner.innerX + inner.innerW * 0.5, inner.innerY + inner.innerH + 5);
    ctx.textAlign = 'right';
    ctx.fillText('42 ms', inner.innerX + inner.innerW, inner.innerY + inner.innerH + 5);

    // Compact legend top-right inside scope
    ctx.textAlign = 'right';
    ctx.font = '600 10px "Chakra Petch", sans-serif';
    ctx.fillStyle = waveStroke;
    ctx.fillText('— CLEANED OUTPUT', inner.innerX + inner.innerW - 4, inner.innerY + 4);
    if (filters.ancEnabled) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('--- ANTI-NOISE WAVE', inner.innerX + inner.innerW - 4, inner.innerY + 18);
    }
    ctx.restore();
  }

  private drawFreqScope(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    timeSec: number,
    mission: MissionConfig,
    filters: FilterState,
    metrics: SignalMetrics
  ): void {
    const inner = this.drawPanelFrame(
      ctx,
      x,
      y,
      w,
      h,
      'FREQUENCY DOMAIN — FFT SPECTRUM',
      '20 Hz → 10 kHz (Log Scale)',
      '#a855f7'
    );
    this.lastFreqRect = {
      x: inner.innerX,
      y: inner.innerY,
      w: inner.innerW,
      h: inner.innerH,
    };

    ctx.save();
    ctx.beginPath();
    ctx.rect(inner.innerX, inner.innerY, inner.innerW, inner.innerH);
    ctx.clip();

    // Frequency gridlines (log scale)
    const gridFreqs = [30, 60, 120, 250, 500, 1000, 2000, 4000, 8000];
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.14)';
    ctx.lineWidth = 1;
    for (const f of gridFreqs) {
      const gx = inner.innerX + freqToNorm(f) * inner.innerW;
      ctx.beginPath();
      ctx.moveTo(gx, inner.innerY);
      ctx.lineTo(gx, inner.innerY + inner.innerH);
      ctx.stroke();
    }
    for (let r = 1; r <= 3; r++) {
      const gy = inner.innerY + (inner.innerH * r) / 4;
      ctx.beginPath();
      ctx.moveTo(inner.innerX, gy);
      ctx.lineTo(inner.innerX + inner.innerW, gy);
      ctx.stroke();
    }

    // Highlight useful target signal band softly
    const [sigLo, sigHi] = mission.signalBandHz;
    const bandX0 = inner.innerX + freqToNorm(sigLo) * inner.innerW;
    const bandX1 = inner.innerX + freqToNorm(sigHi) * inner.innerW;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.06)';
    ctx.fillRect(bandX0, inner.innerY, Math.max(4, bandX1 - bandX0), inner.innerH);

    // Draw crisp FFT spectrum spikes with rainbow indigo-to-violet gradient!
    const bins = Math.min(128, Math.max(64, Math.floor(inner.innerW / 4.2)));
    const barW = inner.innerW / bins;
    const rainbowFill = createRainbowGradient(ctx, inner.innerX, inner.innerX + inner.innerW, 0.92);
    const rainbowGlow = createRainbowGradient(ctx, inner.innerX, inner.innerX + inner.innerW, 0.25);

    const inf = mission.interference;
    const humFreq = inf.humFreq ?? 60;
    const ancResid = ancResidualFactor(filters);

    // Useful acoustic melody harmonic peaks
    const activeNote = 260 + 95 * Math.sin(timeSec * 1.9);
    const signalPeaks =
      mission.signalType === 'sensor_chime'
        ? [
            { f: 440, a: 0.62 },
            { f: 660, a: 0.56 },
            { f: 880, a: 0.5 },
            { f: 1050, a: 0.34 },
          ]
        : [
            { f: activeNote, a: 0.62 },
            { f: activeNote * 1.5, a: 0.48 },
            { f: activeNote * 2.0, a: 0.38 },
            { f: activeNote * 3.0, a: 0.24 },
          ];

    for (let i = 0; i < bins; i++) {
      const u = (i + 0.5) / bins;
      const f = normToFreq(u);
      const gain = combinedFilterGainAt(f, filters);

      // Base gentle noise floor
      const noiseFloor = 0.045 + 0.025 * Math.sin(i * 1.9 + timeSec * 12);

      // Clean acoustic signal energy
      let cleanEnergy = 0;
      for (const pk of signalPeaks) {
        const octDist = Math.abs(Math.log2(f / pk.f));
        if (octDist < 0.35) {
          cleanEnergy += pk.a * Math.exp(-(octDist * octDist) / 0.012);
        }
      }
      cleanEnergy *= gain;

      // Interference energies (colored crimson-red when prominent!)
      let redEnergy = 0;

      // 1) Sharp 60Hz power grid hum spike
      if (inf.hum60Hz > 0.01) {
        const humOct = Math.abs(Math.log2(f / humFreq));
        const humPeak = inf.hum60Hz * 0.96 * Math.exp(-(humOct * humOct) / 0.0022) * gain;
        const humHarm = inf.hum60Hz * 0.24 * Math.exp(-Math.pow(Math.log2(f / (humFreq * 2)), 2) / 0.003) * gain;
        redEnergy += humPeak + humHarm;
      }

      // 2) High-frequency static hiss (> 2600 Hz)
      if (inf.highFreqHiss > 0.01 && f > 2200) {
        const ramp = Math.min(1, (f - 2200) / 1100);
        const flicker = 0.65 + 0.35 * Math.abs(Math.sin(i * 4.7 + timeSec * 28));
        redEnergy += inf.highFreqHiss * 0.68 * ramp * flicker * gain;
      }

      // 3) Low-frequency cabin roar (50Hz - 140Hz)
      if (inf.cabinRoar > 0.01) {
        const roar1 = Math.exp(-Math.pow(Math.log2(f / 68), 2) / 0.045);
        const roar2 = Math.exp(-Math.pow(Math.log2(f / 108), 2) / 0.04);
        const roarAmp = inf.cabinRoar * 0.85 * Math.min(1.2, ancResid) * gain;
        redEnergy += roarAmp * (0.75 * roar1 + 0.45 * roar2);
      }

      const totalAmp = Math.min(0.98, noiseFloor + cleanEnergy + redEnergy);
      const bx = inner.innerX + i * barW;
      const bh = totalAmp * inner.innerH * 0.92;
      const by = inner.innerY + inner.innerH - bh;

      // Subtle under-glow bar
      ctx.fillStyle = rainbowGlow;
      ctx.fillRect(bx, by - 3, Math.max(1.5, barW - 1.2), bh + 3);

      // Main crisp FFT bar: bright crimson-red if interference dominates this bin, else rainbow gradient!
      if (redEnergy > 0.14 && redEnergy > cleanEnergy * 0.9) {
        const redGrad = ctx.createLinearGradient(0, by, 0, inner.innerY + inner.innerH);
        redGrad.addColorStop(0, '#ff2e55');
        redGrad.addColorStop(0.65, '#ef4444');
        redGrad.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = redGrad;
      } else {
        ctx.fillStyle = rainbowFill;
      }
      ctx.fillRect(bx, by, Math.max(1.5, barW - 1.2), bh);

      // Luminous peak cap pixel
      ctx.fillStyle = redEnergy > 0.18 ? '#fecdd3' : '#f8fafc';
      ctx.fillRect(bx, by, Math.max(1.5, barW - 1.2), 2);
    }

    // Draw live Filter Response Curve overlay (shows Notch dip, Low-Pass & High-Pass slopes!)
    const anyFilter = filters.notchEnabled || filters.lowPassEnabled || filters.highPassEnabled;
    if (anyFilter) {
      ctx.beginPath();
      const curvePts = 140;
      for (let i = 0; i <= curvePts; i++) {
        const u = i / curvePts;
        const f = normToFreq(u);
        const g = combinedFilterGainAt(f, filters);
        const px = inner.innerX + u * inner.innerW;
        const py = inner.innerY + inner.innerH * (0.14 + (1 - g) * 0.78);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(250, 204, 21, 0.6)';
      ctx.shadowBlur = 6;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Callout badges for active interference spikes so K-12 learners immediately spot them
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    if (inf.hum60Hz > 0.1 && metrics.humLevel > 0.18) {
      const hx = inner.innerX + freqToNorm(humFreq) * inner.innerW;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.92)';
      ctx.fillText(`▼ ${humFreq} Hz HUM`, Math.max(inner.innerX + 42, hx), inner.innerY + 5);
    }
    if (inf.highFreqHiss > 0.1 && metrics.hissLevel > 0.2) {
      const sx = inner.innerX + freqToNorm(4800) * inner.innerW;
      ctx.fillStyle = 'rgba(248, 113, 113, 0.92)';
      ctx.fillText('▼ STATIC HISS', Math.min(inner.innerX + inner.innerW - 44, sx), inner.innerY + 5);
    }
    if (inf.cabinRoar > 0.1 && metrics.roarLevel > 0.22) {
      const rx = inner.innerX + freqToNorm(85) * inner.innerW;
      ctx.fillStyle = 'rgba(251, 146, 60, 0.95)';
      ctx.fillText('▼ CABIN ROAR', Math.max(inner.innerX + 46, rx), inner.innerY + 19);
    }

    // Interactive frequency probe crosshair
    if (
      this.probe.active &&
      this.probe.x >= inner.innerX &&
      this.probe.x <= inner.innerX + inner.innerW &&
      this.probe.y >= inner.innerY &&
      this.probe.y <= inner.innerY + inner.innerH
    ) {
      const norm = (this.probe.x - inner.innerX) / inner.innerW;
      const hz = Math.round(normToFreq(norm));
      const label = hz >= 1000 ? `${(hz / 1000).toFixed(1)} kHz` : `${hz} Hz`;

      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(this.probe.x, inner.innerY);
      ctx.lineTo(this.probe.x, inner.innerY + inner.innerH);
      ctx.stroke();
      ctx.setLineDash([]);

      const tagW = 58;
      const tagX = Math.min(inner.innerX + inner.innerW - tagW - 4, Math.max(inner.innerX + 4, this.probe.x - tagW / 2));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(tagX, inner.innerY + inner.innerH - 22, tagW, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, tagX + tagW / 2, inner.innerY + inner.innerH - 13);
    }

    ctx.restore();

    // Frequency axis labels along bottom
    ctx.save();
    ctx.font = '400 10px "Space Mono", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    const labelFreqs = inner.innerW < 340 ? [60, 250, 1000, 4000] : [30, 60, 150, 500, 1000, 3000, 8000];
    for (const f of labelFreqs) {
      const lx = inner.innerX + freqToNorm(f) * inner.innerW;
      const text = f >= 1000 ? `${f / 1000}k` : `${f}`;
      ctx.fillStyle = f === 60 ? '#fca5a5' : '#94a3b8';
      ctx.fillText(text, lx, inner.innerY + inner.innerH + 5);
    }
    ctx.restore();
  }
}
