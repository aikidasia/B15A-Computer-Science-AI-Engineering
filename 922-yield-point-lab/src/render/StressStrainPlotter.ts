import { MATERIALS, evaluateEnvelopeStress, getEffectiveFractureStrain } from '../data/materials';
import type { TensileSim } from '../simulation/TensileSim';

export class StressStrainPlotter {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sim: TensileSim;
  private pulseTime = 0;

  constructor(canvas: HTMLCanvasElement, sim: TensileSim) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable for StressStrainPlotter');
    this.ctx = ctx;
    this.sim = sim;
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
  }

  public render(dt: number): void {
    this.pulseTime += dt;
    this.resize();
    const ctx = this.ctx;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.width / dpr;
    const h = this.canvas.height / dpr;
    if (w < 40 || h < 40) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background plate
    ctx.fillStyle = '#09111d';
    ctx.fillRect(0, 0, w, h);

    const padL = 48;
    const padR = 16;
    const padT = 26;
    const padB = 34;
    const plotW = Math.max(40, w - padL - padR);
    const plotH = Math.max(40, h - padT - padB);

    const mat = MATERIALS[this.sim.materialId];
    const maxS = mat.graphMaxStrainPct;
    const maxStress = mat.graphMaxMPa;

    const toX = (strain: number) => padL + (Math.min(maxS, Math.max(0, strain)) / maxS) * plotW;
    const toY = (stress: number) => padT + plotH - (Math.min(maxStress, Math.max(0, stress)) / maxStress) * plotH;

    // 1. Elastic region subtle tint band
    const elasticEndX = toX(mat.yieldStrainPct);
    const elasticGrad = ctx.createLinearGradient(padL, 0, elasticEndX, 0);
    elasticGrad.addColorStop(0, 'rgba(56, 189, 248, 0.12)');
    elasticGrad.addColorStop(1, 'rgba(56, 189, 248, 0.04)');
    ctx.fillStyle = elasticGrad;
    ctx.fillRect(padL, padT, Math.max(2, elasticEndX - padL), plotH);

    // 2. Grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    const ySteps = 4;
    const xSteps = 5;
    for (let i = 0; i <= ySteps; i++) {
      const y = padT + (plotH * i) / ySteps;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();

      const val = Math.round(maxStress * (1 - i / ySteps));
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px "Chakra Petch", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${val}`, padL - 7, y);
    }

    for (let i = 0; i <= xSteps; i++) {
      const x = padL + (plotW * i) / xSteps;
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + plotH);
      ctx.stroke();

      const val = (maxS * i) / xSteps;
      const label = maxS <= 5 ? val.toFixed(1) : `${Math.round(val)}`;
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${label}%`, x, padT + plotH + 6);
    }

    // 3. Challenge Mode Target / Overload Reference Bands
    if (this.sim.mode === 'challenge') {
      const ch = this.sim.getActiveChallenge();
      const opY = toY(ch.operatingLoadMPa);
      const peakY = toY(ch.peakHazardLoadMPa);

      // Operating load dashed green line
      if (ch.operatingLoadMPa <= maxStress) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padL, opY);
        ctx.lineTo(padL + plotW, opY);
        ctx.stroke();
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 10px "Chakra Petch", sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`OP LOAD ${ch.operatingLoadMPa} MPa`, padL + plotW - 4, opY - 3);
        ctx.restore();
      }

      // Peak hazard load dashed orange/red line
      if (ch.peakHazardLoadMPa <= maxStress) {
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.8)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padL, peakY);
        ctx.lineTo(padL + plotW, peakY);
        ctx.stroke();
        ctx.fillStyle = '#fb923c';
        ctx.font = 'bold 10px "Chakra Petch", sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`PEAK ${ch.peakHazardLoadMPa} MPa`, padL + plotW - 4, peakY - 3);
        ctx.restore();
      }
    }

    // 4. Ghost theoretical envelope preview (faint dotted guide so students see slope & yield)
    ctx.save();
    ctx.setLineDash([2, 4]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const effFrac = getEffectiveFractureStrain(mat, this.sim.fatigueDamage);
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const s = (effFrac * i) / steps;
      const st = evaluateEnvelopeStress(mat, s, this.sim.fatigueDamage);
      const px = toX(s);
      const py = toY(st);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();

    // 5. Yield point reference dot on envelope (for ductile metals)
    if (mat.yieldStrengthMPa !== null && mat.id !== 'rubber') {
      const yx = toX(mat.yieldStrainPct);
      const yy = toY(evaluateEnvelopeStress(mat, mat.yieldStrainPct, this.sim.fatigueDamage));
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(yx, padT);
      ctx.lineTo(yx, padT + plotH);
      ctx.stroke();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(yx, yy, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = 'bold 10px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('YIELD', Math.min(padL + plotW - 36, yx + 6), Math.max(padT + 14, yy - 4));
      ctx.restore();
    }

    // 6. Live traced Stress-Strain curve
    const pts = this.sim.tracePoints;
    if (pts.length > 1) {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        ctx.beginPath();
        ctx.moveTo(toX(a.strainPct), toY(a.stressMPa));
        ctx.lineTo(toX(b.strainPct), toY(b.stressMPa));
        if (b.unloading) {
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 2;
        } else {
          ctx.setLineDash([]);
          ctx.lineWidth = 3;
          ctx.strokeStyle =
            b.phase === 'elastic'
              ? '#38bdf8'
              : b.phase === 'yielding'
                ? '#f59e0b'
                : b.phase === 'necking'
                  ? '#fb7185'
                  : '#ef4444';
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // 7. Permanent plastic set indicator on X-axis if sample yielded & unloaded
    if (this.sim.plasticStrainPct > 0.05 && !this.sim.fractured) {
      const px = toX(this.sim.plasticStrainPct);
      const baseY = padT + plotH;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(px, baseY);
      ctx.lineTo(px - 5, baseY - 7);
      ctx.lineTo(px + 5, baseY - 7);
      ctx.closePath();
      ctx.fill();
    }

    // 8. Live glowing tracer dot (or Fracture X)
    const curX = toX(this.sim.strainPct);
    const curY = toY(this.sim.stressMPa);
    if (this.sim.fractured) {
      const fx = toX(this.sim.strainPct);
      const fy = toY(this.sim.peakStressMPa);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(fx - 6, fy - 6);
      ctx.lineTo(fx + 6, fy + 6);
      ctx.moveTo(fx + 6, fy - 6);
      ctx.lineTo(fx - 6, fy + 6);
      ctx.stroke();

      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 11px "Chakra Petch", sans-serif';
      ctx.textAlign = fx > padL + plotW * 0.65 ? 'right' : 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('SNAP!', fx + (fx > padL + plotW * 0.65 ? -9 : 9), Math.max(padT + 14, fy - 6));
    } else {
      const pulse = 5 + Math.sin(this.pulseTime * 7) * 1.5;
      const dotColor =
        this.sim.phase === 'elastic'
          ? '#38bdf8'
          : this.sim.phase === 'yielding'
            ? '#f59e0b'
            : '#ef4444';
      ctx.fillStyle = dotColor;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(curX, curY, pulse + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(curX, curY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 9. Axes frame & labels
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    // Axis titles
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('STRESS (MPa)', padL + 4, 6);

    // Young's Modulus badge top-right
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(`E = ${mat.youngsModulusGPa} GPa`, padL + plotW, 6);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('STRAIN (%)', padL + plotW, h - 3);

    // Elastic label
    if (elasticEndX - padL > 38) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.75)';
      ctx.font = 'bold 9px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('ELASTIC', (padL + elasticEndX) * 0.5, padT + 4);
    }

    ctx.restore();
  }
}
