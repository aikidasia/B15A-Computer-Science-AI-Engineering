import type { ConfusionMatrix, JudgeMood } from './types';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Draws the active expression cell from judge_portraits_4x1.png (256x256 per cell, 3 valid cells).
 */
export class JudgePortraitRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sprite: HTMLImageElement | null = null;
  private mood: JudgeMood = 'concerned';

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    loadImage('assets/sprites/judge_portraits_4x1.png')
      .then((img) => {
        this.sprite = img;
        this.draw();
      })
      .catch(() => {
        this.draw();
      });
  }

  setMood(mood: JudgeMood): void {
    if (this.mood !== mood) {
      this.mood = mood;
      this.draw();
    }
  }

  draw(): void {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!this.sprite) return;
    // Frame 0: attentive, Frame 1: concerned, Frame 2: proud
    const cellIdx = this.mood === 'attentive' ? 0 : this.mood === 'concerned' ? 1 : 2;
    const sx = cellIdx * 256;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.sprite, sx, 0, 256, 256, 0, 0, w, h);
  }
}

/**
 * Animated semicircular brass-and-emerald Subgroup Parity Gauge.
 */
export class ParityGaugeRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private displayScore = 60;
  private targetScore = 60;
  private minParityTarget = 88;
  private pulseTime = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  setTarget(score: number, minParityTarget: number): void {
    this.targetScore = score;
    this.minParityTarget = minParityTarget;
  }

  step(dt: number): void {
    this.pulseTime += dt;
    const lerp = 1 - Math.exp(-dt * 9);
    this.displayScore += (this.targetScore - this.displayScore) * lerp;
    this.draw();
  }

  private draw(): void {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h - 28;
    const r = Math.min(w * 0.4, h - 46);
    const startAngle = Math.PI;
    const endAngle = 2 * Math.PI;

    // Background track
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.stroke();

    // Target safe zone band (from minParityTarget to 100%)
    const targetStartAngle = startAngle + (this.minParityTarget / 100) * Math.PI;
    ctx.lineWidth = 22;
    ctx.lineCap = 'butt';
    ctx.strokeStyle = 'rgba(40, 194, 129, 0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, targetStartAngle, endAngle);
    ctx.stroke();

    // Active value arc
    const clamped = Math.max(0, Math.min(100, this.displayScore));
    const valAngle = startAngle + (clamped / 100) * Math.PI;
    const isPassing = clamped >= this.minParityTarget;
    const arcColor = isPassing ? '#28c281' : clamped >= 74 ? '#f0a830' : '#e85555';

    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.strokeStyle = arcColor;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, valAngle);
    ctx.stroke();

    // Brass target marker tick
    const tx1 = cx + Math.cos(targetStartAngle) * (r - 15);
    const ty1 = cy + Math.sin(targetStartAngle) * (r - 15);
    const tx2 = cx + Math.cos(targetStartAngle) * (r + 15);
    const ty2 = cy + Math.sin(targetStartAngle) * (r + 15);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#f0c96f';
    ctx.beginPath();
    ctx.moveTo(tx1, ty1);
    ctx.lineTo(tx2, ty2);
    ctx.stroke();

    // Needle
    const nx = cx + Math.cos(valAngle) * (r - 22);
    const ny = cy + Math.sin(valAngle) * (r - 22);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#f6f1e4';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(nx, ny);
    ctx.stroke();

    // Brass pivot hub
    ctx.fillStyle = '#d4a84f';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#131c2b';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Score readout
    ctx.textAlign = 'center';
    ctx.fillStyle = isPassing ? '#9bf5cc' : '#f6f1e4';
    ctx.font = '700 28px "SpaceTelemetry", monospace';
    ctx.fillText(`${Math.round(clamped)}%`, cx, cy - 26);

    ctx.fillStyle = '#b7c3d6';
    ctx.font = '700 11px "SpaceTelemetry", monospace';
    ctx.fillText(`PARITY SCORE (GOAL ≥ ${this.minParityTarget}%)`, cx, h - 6);

    // Subtle passing glow dot
    if (isPassing) {
      const glow = 0.55 + 0.45 * Math.sin(this.pulseTime * 5);
      ctx.fillStyle = `rgba(40, 194, 129, ${glow.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(cx + r - 8, cy - 16, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Animated real-time subgroup error rate bars (FNR & FPR) that shrink and align smoothly.
 */
export class ErrorBarsRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private targetMatrices: ConfusionMatrix[] = [];
  private displayFnr: number[] = [];
  private displayFpr: number[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  setMatrices(matrices: ConfusionMatrix[]): void {
    this.targetMatrices = matrices;
    if (this.displayFnr.length !== matrices.length) {
      this.displayFnr = matrices.map((m) => m.fnr);
      this.displayFpr = matrices.map((m) => m.fpr);
    }
  }

  step(dt: number): void {
    const lerp = 1 - Math.exp(-dt * 10);
    for (let i = 0; i < this.targetMatrices.length; i++) {
      this.displayFnr[i] += (this.targetMatrices[i].fnr - this.displayFnr[i]) * lerp;
      this.displayFpr[i] += (this.targetMatrices[i].fpr - this.displayFpr[i]) * lerp;
    }
    this.draw();
  }

  private draw(): void {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (this.targetMatrices.length === 0) return;

    const padX = 12;
    const barLeft = 12;
    const barMaxW = w - 74;
    const maxScale = 55; // 55% error scale for crisp visual contrast

    // Header legend
    ctx.textAlign = 'left';
    ctx.font = '700 11px "SpaceTelemetry", monospace';
    ctx.fillStyle = '#f0c96f';
    ctx.fillText('LIVE ERROR BARS (LOWER & ALIGNED = FAIRER)', padX, 16);

    ctx.fillStyle = '#e85555';
    ctx.fillRect(padX, 24, 10, 8);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '400 11px "VarelaBody", sans-serif';
    ctx.fillText('False Neg. (Missed Qualified)', padX + 14, 32);

    ctx.fillStyle = '#f0a830';
    ctx.fillRect(padX + 186, 24, 10, 8);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('False Pos.', padX + 200, 32);

    const startY = 46;
    const count = this.targetMatrices.length;
    const rowH = Math.min(54, (h - startY - 8) / count);

    // Average FNR alignment guide line
    const avgFnr =
      this.displayFnr.reduce((acc, v) => acc + v, 0) / Math.max(1, this.displayFnr.length);
    const guideX = barLeft + Math.min(1, avgFnr / maxScale) * barMaxW;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(40, 194, 129, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(guideX, startY - 2);
    ctx.lineTo(guideX, startY + rowH * count - 6);
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < count; i++) {
      const m = this.targetMatrices[i];
      const y = startY + i * rowH;

      // Group label
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(padX + 4, y + 7, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f3f5f8';
      ctx.font = '700 12px "VarelaBody", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(m.subgroupName, padX + 13, y + 11);

      // FNR bar
      const fnrVal = Math.max(0, this.displayFnr[i]);
      const fnrW = Math.min(1, fnrVal / maxScale) * barMaxW;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(barLeft, y + 16, barMaxW, 11);
      ctx.fillStyle = fnrVal > 20 ? '#e85555' : fnrVal > 13 ? '#f0a830' : '#28c281';
      ctx.fillRect(barLeft, y + 16, Math.max(4, fnrW), 11);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px "SpaceTelemetry", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${fnrVal.toFixed(1)}%`, w - 8, y + 25);

      // FPR bar
      const fprVal = Math.max(0, this.displayFpr[i]);
      const fprW = Math.min(1, fprVal / maxScale) * barMaxW;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(barLeft, y + 30, barMaxW, 8);
      ctx.fillStyle = '#f0a830';
      ctx.fillRect(barLeft, y + 30, Math.max(3, fprW), 8);

      ctx.fillStyle = '#b7c3d6';
      ctx.font = '700 10px "SpaceTelemetry", monospace';
      ctx.fillText(`${fprVal.toFixed(1)}%`, w - 8, y + 38);
    }
  }
}

interface StampParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

/**
 * Courtroom Sign-Off animation: Judge stamps the official dossier as FAIR & CLEARED FOR DEPLOYMENT.
 */
export class StampAnimationRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private stampImg: HTMLImageElement | null = null;
  private judgeImg: HTMLImageElement | null = null;
  private active = false;
  private elapsed = 0;
  private stampedTriggered = false;
  private caseTitle = '';
  private particles: StampParticle[] = [];
  private onImpactCallback: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    loadImage('assets/sprites/approval_stamp.png').then((img) => {
      this.stampImg = img;
    });
    loadImage('assets/sprites/judge_portraits_4x1.png').then((img) => {
      this.judgeImg = img;
    });
  }

  start(caseTitle: string, onImpact: () => void): void {
    this.active = true;
    this.elapsed = 0;
    this.stampedTriggered = false;
    this.caseTitle = caseTitle;
    this.particles = [];
    this.onImpactCallback = onImpact;
    this.draw();
  }

  stop(): void {
    this.active = false;
  }

  step(dt: number): void {
    if (!this.active) return;
    this.elapsed += dt;

    // Stamp impacts at t = 0.42s
    if (!this.stampedTriggered && this.elapsed >= 0.42) {
      this.stampedTriggered = true;
      this.spawnParticles();
      this.onImpactCallback?.();
    }

    for (const p of this.particles) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 240 * dt;
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);

    this.draw();
  }

  private spawnParticles(): void {
    const cx = this.canvas.width * 0.62;
    const cy = this.canvas.height * 0.56;
    const palette = ['#28c281', '#9bf5cc', '#f0c96f', '#ffffff'];
    for (let i = 0; i < 36; i++) {
      const angle = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.35;
      const speed = 70 + Math.random() * 190;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 65,
        size: 3 + Math.random() * 4.5,
        color: palette[i % palette.length],
        life: 0,
        maxLife: 0.75 + Math.random() * 0.55,
      });
    }
  }

  private draw(): void {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle screen shake right after impact
    let shakeX = 0;
    let shakeY = 0;
    if (this.stampedTriggered && this.elapsed < 0.72) {
      const mag = (1 - (this.elapsed - 0.42) / 0.3) * 7;
      shakeX = (Math.random() - 0.5) * mag * 2;
      shakeY = (Math.random() - 0.5) * mag * 2;
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Courtroom navy-mahogany stage background
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1d2b44');
    grad.addColorStop(1, '#101827');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Proud Judge portrait on left
    if (this.judgeImg) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(18, 28, 152, 152, 14);
      ctx.clip();
      ctx.fillStyle = '#243654';
      ctx.fillRect(18, 28, 152, 152);
      ctx.drawImage(this.judgeImg, 512, 0, 256, 256, 18, 28, 152, 152);
      ctx.restore();
      ctx.strokeStyle = '#d4a84f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(18, 28, 152, 152, 14);
      ctx.stroke();

      ctx.fillStyle = '#f0c96f';
      ctx.font = '700 13px "SpectralDisplay", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Judge Alvarez', 94, 202);
      ctx.fillStyle = '#9bf5cc';
      ctx.font = '700 11px "SpaceTelemetry", monospace';
      ctx.fillText('SIGN-OFF GRANTED', 94, 220);
    }

    // Official Parchment Dossier on right
    const docX = 196;
    const docY = 22;
    const docW = w - 216;
    const docH = h - 44;
    ctx.fillStyle = '#f6f1e4';
    ctx.beginPath();
    ctx.roundRect(docX, docY, docW, docH, 10);
    ctx.fill();
    ctx.strokeStyle = '#c8b68e';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Dossier header lines
    ctx.fillStyle = '#1b2840';
    ctx.font = '700 11px "SpaceTelemetry", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('OFFICIAL AI GOVERNANCE CERTIFICATE', docX + 18, docY + 26);

    ctx.fillStyle = '#2d3b52';
    ctx.font = '700 16px "SpectralDisplay", Georgia, serif';
    ctx.fillText(this.caseTitle, docX + 18, docY + 50);

    // Decorative ledger lines
    ctx.strokeStyle = 'rgba(27, 40, 64, 0.16)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const ly = docY + 72 + i * 24;
      ctx.beginPath();
      ctx.moveTo(docX + 18, ly);
      ctx.lineTo(docX + docW - 18, ly);
      ctx.stroke();
    }

    // Ink Seal appears on impact!
    if (this.stampedTriggered) {
      const sealAlpha = Math.min(1, (this.elapsed - 0.42) * 8);
      ctx.save();
      ctx.translate(docX + docW * 0.52, docY + docH * 0.6);
      ctx.rotate(-0.14);
      ctx.globalAlpha = sealAlpha;

      ctx.strokeStyle = '#148f5a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(-124, -40, 248, 80, 10);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(20, 143, 90, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-117, -33, 234, 66, 7);
      ctx.stroke();

      ctx.fillStyle = '#148f5a';
      ctx.textAlign = 'center';
      ctx.font = '700 22px "SpaceTelemetry", monospace';
      ctx.fillText('FAIR & CLEARED', 0, -4);
      ctx.font = '700 12px "SpaceTelemetry", monospace';
      ctx.fillText('APPROVED FOR DEPLOYMENT', 0, 20);
      ctx.restore();
    }

    // Animated wooden rubber stamp slamming down then lifting up
    if (this.stampImg) {
      let stampY = -90;
      let stampScale = 1.2;
      let stampAlpha = 1;

      if (this.elapsed < 0.42) {
        // Slam down
        const p = Math.pow(this.elapsed / 0.42, 2.4);
        stampY = -70 + p * 165;
        stampScale = 1.35 - p * 0.35;
      } else if (this.elapsed < 0.65) {
        // Hold firmly on paper
        stampY = 95;
        stampScale = 1.0;
      } else {
        // Lift away gracefully
        const lift = Math.min(1, (this.elapsed - 0.65) / 0.55);
        stampY = 95 - lift * 140;
        stampScale = 1.0 + lift * 0.15;
        stampAlpha = Math.max(0, 1 - lift * 1.15);
      }

      if (stampAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = stampAlpha;
        const sw = 128 * stampScale;
        const sh = 128 * stampScale;
        ctx.drawImage(this.stampImg, docX + docW * 0.52 - sw / 2, stampY - sh / 2, sw, sh);
        ctx.restore();
      }
    }

    // Ink & brass confetti particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}
