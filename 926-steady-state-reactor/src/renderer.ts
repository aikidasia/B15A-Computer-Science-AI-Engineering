import type { ReactorState } from './types';

interface FlowParticle {
  t: number; // 0..1 along pipe
  speedMult: number;
  size: number;
}

interface SteamPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

export interface CanvasHitboxes {
  pump: { x: number; y: number; r: number };
  vent: { x: number; y: number; r: number };
}

export class PIDRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private bgReady = false;
  private width = 1280;
  private height = 720;
  private dpr = 1;

  private impellerAngle = 0;
  private pumpAngle = 0;
  private inParticles: FlowParticle[] = [];
  private outParticles: FlowParticle[] = [];
  private coolParticles: FlowParticle[] = [];
  private bubbles: { x: number; y: number; r: number; speed: number }[] = [];
  private steamPuffs: SteamPuff[] = [];

  hitboxes: CanvasHitboxes = {
    pump: { x: 0, y: 0, r: 0 },
    vent: { x: 0, y: 0, r: 0 }
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D Canvas context unavailable');
    this.ctx = ctx;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgReady = true;
    };
    this.bgImg.src = 'assets/bg_blueprint.png';

    for (let i = 0; i < 14; i++) {
      this.inParticles.push({ t: i / 14, speedMult: 0.9 + (i % 3) * 0.1, size: 3.5 });
      this.outParticles.push({ t: i / 14, speedMult: 0.9 + (i % 3) * 0.1, size: 3.5 });
      this.coolParticles.push({ t: i / 14, speedMult: 1, size: 3.2 });
    }
    for (let i = 0; i < 18; i++) {
      this.bubbles.push({
        x: (Math.random() - 0.5) * 0.72,
        y: Math.random(),
        r: 2 + Math.random() * 3.5,
        speed: 0.18 + Math.random() * 0.35
      });
    }
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(300, rect.width);
    this.height = Math.max(300, rect.height);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private getSchematicRect(): { x: number; y: number; w: number; h: number } {
    const isPortrait = this.width <= 600 && this.height > this.width;
    const topSafe = isPortrait ? 92 : 66;
    if (isPortrait) {
      const bottomDeck = this.height * 0.44;
      return {
        x: 10,
        y: topSafe,
        w: this.width - 20,
        h: Math.max(180, this.height - topSafe - bottomDeck - 10)
      };
    }
    const rightDeck = this.width <= 900 ? 260 : 316;
    return {
      x: 14,
      y: topSafe,
      w: Math.max(240, this.width - rightDeck - 20),
      h: Math.max(220, this.height - topSafe - 16)
    };
  }

  update(dt: number, state: ReactorState): void {
    const speedFactor = state.paused && state.screen === 'playing' ? 0.15 : 1;
    const d = dt * speedFactor;

    this.impellerAngle += d * (4.2 + (state.coreTemp - 100) * 0.015);
    const pumpSpeed = state.clogActive ? 0.6 : 2.0 + (state.controls.coolantFlow / 100) * 7.5;
    this.pumpAngle += d * pumpSpeed;

    const inSpd = (state.controls.inflow / 260) * 0.52;
    const outSpd = (state.controls.outflow / 260) * 0.52;
    const coolSpd = ((state.controls.coolantFlow / 100) * (1 - state.clogSeverity)) * 0.65;

    for (const p of this.inParticles) p.t = (p.t + d * inSpd * p.speedMult) % 1;
    for (const p of this.outParticles) p.t = (p.t + d * outSpd * p.speedMult) % 1;
    for (const p of this.coolParticles) p.t = (p.t + d * Math.max(0.03, coolSpd)) % 1;

    const boilBoost = Math.max(0.5, (state.coreTemp - 95) / 65);
    for (const b of this.bubbles) {
      b.y -= d * b.speed * boilBoost;
      if (b.y < 0.04) {
        b.y = 0.96;
        b.x = (Math.random() - 0.5) * 0.72;
      }
    }

    // Steam puffs when vent lever is open
    if (state.controls.ventOpen && this.hitboxes.vent.r > 0) {
      if (Math.random() < 0.75) {
        this.steamPuffs.push({
          x: this.hitboxes.vent.x + (Math.random() - 0.5) * 10,
          y: this.hitboxes.vent.y - 10,
          vx: (Math.random() - 0.5) * 28,
          vy: -45 - Math.random() * 45,
          r: 6 + Math.random() * 8,
          alpha: 0.78
        });
      }
    }
    for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
      const sp = this.steamPuffs[i];
      sp.x += sp.vx * d;
      sp.y += sp.vy * d;
      sp.r += 16 * d;
      sp.alpha -= 0.95 * d;
      if (sp.alpha <= 0) this.steamPuffs.splice(i, 1);
    }
  }

  render(state: ReactorState): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Dark-slate blueprint backdrop
    if (this.bgReady) {
      const imgRatio = this.bgImg.width / this.bgImg.height;
      const viewRatio = this.width / this.height;
      let dw = this.width;
      let dh = this.height;
      let dx = 0;
      let dy = 0;
      if (viewRatio > imgRatio) {
        dh = this.width / imgRatio;
        dy = (this.height - dh) / 2;
      } else {
        dw = this.height * imgRatio;
        dx = (this.width - dw) / 2;
      }
      ctx.drawImage(this.bgImg, dx, dy, dw, dh);
      ctx.fillStyle = 'rgba(7, 15, 28, 0.38)';
      ctx.fillRect(0, 0, this.width, this.height);
    } else {
      ctx.fillStyle = '#08101c';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Subtle crisp engineering grid lines
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
    ctx.lineWidth = 1;
    const gridStep = 40;
    for (let gx = 0; gx < this.width; gx += gridStep) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, this.height);
      ctx.stroke();
    }
    for (let gy = 0; gy < this.height; gy += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(this.width, gy);
      ctx.stroke();
    }
    ctx.restore();

    // Compute schematic viewport area (reserve extra top room when tutorial banner is docked)
    const area = this.getSchematicRect();
    const tutOffset = state.screen === 'playing' && state.tutorialActive ? Math.min(92, area.h * 0.22) : 0;
    const usableY = area.y + tutOffset;
    const usableH = Math.max(170, area.h - tutOffset);
    const cx = area.x + area.w * 0.5;
    const cy = usableY + usableH * 0.52;
    const unit = Math.min(area.w / 640, usableH / 420);
    const s = Math.max(0.44, Math.min(1.18, unit));

    const tankW = 176 * s;
    const tankH = 216 * s;
    const tankX = cx - tankW / 2;
    const tankY = cy - tankH / 2 + 8 * s;

    // 2. Pipes (Feed Inflow, Product Outflow, Cooling Loop, Steam Vent)
    const feedTankX = cx - 238 * s;
    const prodTankX = cx + 238 * s;
    const pipeInY = tankY + 46 * s;
    const pipeOutY = tankY + tankH - 52 * s;

    // Reactant Inflow Pipe
    this.drawPipe(
      [
        { x: feedTankX + 34 * s, y: pipeInY },
        { x: tankX - 8 * s, y: pipeInY }
      ],
      14 * s,
      '#0ea5e9',
      this.inParticles,
      '#7dd3fc'
    );

    // Product Outflow Pipe
    const outColor = state.purity >= 98 ? '#34d399' : '#38bdf8';
    this.drawPipe(
      [
        { x: tankX + tankW + 8 * s, y: pipeOutY },
        { x: prodTankX - 34 * s, y: pipeOutY }
      ],
      14 * s,
      outColor,
      this.outParticles,
      state.surgeTimer > 0 ? '#fde047' : '#a7f3d0'
    );

    // Cooling Jacket Loop Pipe (Bottom left pump -> jacket bottom -> jacket top return)
    const pumpX = cx - 156 * s;
    const pumpY = tankY + tankH + 46 * s;
    const coolPipeColor = state.clogActive ? '#ef4444' : '#06b6d4';
    this.drawPipe(
      [
        { x: pumpX, y: pumpY },
        { x: tankX - 24 * s, y: pumpY },
        { x: tankX - 24 * s, y: tankY + tankH - 22 * s },
        { x: tankX - 10 * s, y: tankY + tankH - 22 * s }
      ],
      11 * s,
      coolPipeColor,
      this.coolParticles,
      state.clogActive ? '#fca5a5' : '#67e8f9'
    );

    // Coolant return stub on right side of jacket
    this.drawPipe(
      [
        { x: tankX + tankW + 10 * s, y: tankY + 28 * s },
        { x: tankX + tankW + 40 * s, y: tankY + 28 * s },
        { x: tankX + tankW + 40 * s, y: tankY - 12 * s }
      ],
      9 * s,
      '#0891b2',
      [],
      '#67e8f9'
    );

    // Top Steam Vent Pipe & PRV Valve
    const ventX = cx + 52 * s;
    const ventY = tankY - 36 * s;
    this.drawPipe(
      [
        { x: ventX, y: tankY + 6 * s },
        { x: ventX, y: ventY }
      ],
      10 * s,
      state.controls.ventOpen ? '#fb923c' : '#64748b',
      [],
      '#fed7aa'
    );

    // 3. Side Tanks (Feed Tank & Product Tank)
    this.drawSideTank(feedTankX, cy + 8 * s, 66 * s, 118 * s, 'FEED', 'REACTANT A', '#0284c7', 0.78, s);
    this.drawSideTank(
      prodTankX,
      cy + 8 * s,
      66 * s,
      118 * s,
      'PRODUCT',
      `${Math.round(state.yieldKg)} kg`,
      state.purity >= 98 ? '#10b981' : '#38bdf8',
      Math.min(0.92, 0.25 + (state.yieldKg % 400) / 450),
      s
    );

    // Valve Symbols on Pipes
    this.drawValveSymbol((feedTankX + 34 * s + tankX) / 2, pipeInY, 'FV-101', `${state.controls.inflow} L/m`, '#38bdf8', s);
    this.drawValveSymbol((tankX + tankW + prodTankX - 34 * s) / 2, pipeOutY, 'FV-102', `${state.controls.outflow} L/m`, outColor, s);

    // 4. Central 10,000L CSTR Vessel + Cooling Jacket
    this.drawCSTRVessel(tankX, tankY, tankW, tankH, state, s);

    // 5. Interactive Coolant Pump (clickable to flush clog!)
    this.hitboxes.pump = { x: pumpX, y: pumpY, r: 28 * s };
    this.drawCoolantPump(pumpX, pumpY, 22 * s, state, s);

    // 6. Interactive PRV Pressure Relief Valve (clickable to vent!)
    this.hitboxes.vent = { x: ventX, y: ventY, r: 24 * s };
    this.drawVentValve(ventX, ventY, state, s);

    // Steam Plume Particles
    for (const sp of this.steamPuffs) {
      ctx.save();
      ctx.fillStyle = `rgba(226, 238, 248, ${Math.max(0, sp.alpha)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Live P&ID Callout Tags & Mass/Energy Balance Mini-Gauges
    this.drawLiveSchematicGauges(cx, tankY + tankH + 46 * s, state, s);
  }

  private drawPipe(
    pts: { x: number; y: number }[],
    width: number,
    color: string,
    particles: FlowParticle[],
    dotColor: string
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer metallic casing
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = width + 4;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Inner pipe channel
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = width;
    ctx.stroke();

    // Subtle colored fluid glow
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = width - 3;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Animated directional flow particles
    if (particles.length > 0 && pts.length >= 2) {
      const segs: { x1: number; y1: number; x2: number; y2: number; len: number }[] = [];
      let totalLen = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const dx = pts[i + 1].x - pts[i].x;
        const dy = pts[i + 1].y - pts[i].y;
        const len = Math.hypot(dx, dy);
        segs.push({ x1: pts[i].x, y1: pts[i].y, x2: pts[i + 1].x, y2: pts[i + 1].y, len });
        totalLen += len;
      }
      ctx.fillStyle = dotColor;
      for (const p of particles) {
        let dist = p.t * totalLen;
        for (const seg of segs) {
          if (dist <= seg.len) {
            const ratio = seg.len > 0 ? dist / seg.len : 0;
            const px = seg.x1 + (seg.x2 - seg.x1) * ratio;
            const py = seg.y1 + (seg.y2 - seg.y1) * ratio;
            ctx.beginPath();
            ctx.arc(px, py, Math.max(2, width * 0.24), 0, Math.PI * 2);
            ctx.fill();
            break;
          }
          dist -= seg.len;
        }
      }
    }
    ctx.restore();
  }

  private drawSideTank(
    cx: number,
    cy: number,
    w: number,
    h: number,
    topLabel: string,
    subLabel: string,
    fluidColor: string,
    fillFrac: number,
    s: number
  ): void {
    const ctx = this.ctx;
    const x = cx - w / 2;
    const y = cy - h / 2;
    const r = 10 * s;

    ctx.save();
    ctx.fillStyle = 'rgba(13, 25, 44, 0.92)';
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 2;
    this.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    // Liquid inside side tank
    const liqH = (h - 8) * Math.max(0.1, Math.min(0.95, fillFrac));
    ctx.save();
    this.roundRect(x + 3, y + 3, w - 6, h - 6, r - 2);
    ctx.clip();
    ctx.fillStyle = fluidColor;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(x + 3, y + h - 3 - liqH, w - 6, liqH);
    ctx.restore();

    ctx.fillStyle = '#e2eef8';
    ctx.font = `700 ${Math.max(10, Math.round(12 * s))}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(topLabel, cx, y - 8 * s);
    ctx.fillStyle = '#94aec9';
    ctx.font = `700 ${Math.max(9, Math.round(10 * s))}px "Chakra Petch", sans-serif`;
    ctx.fillText(subLabel, cx, y + h + 15 * s);
    ctx.restore();
  }

  private drawValveSymbol(x: number, y: number, tag: string, val: string, color: string, s: number): void {
    const ctx = this.ctx;
    const sz = 11 * s;
    ctx.save();
    ctx.fillStyle = '#0b1628';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    // Bowtie P&ID control valve symbol
    ctx.beginPath();
    ctx.moveTo(x - sz, y - sz * 0.75);
    ctx.lineTo(x + sz, y + sz * 0.75);
    ctx.lineTo(x + sz, y - sz * 0.75);
    ctx.lineTo(x - sz, y + sz * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e2eef8';
    ctx.font = `700 ${Math.max(9, Math.round(10 * s))}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(tag, x, y - sz - 5 * s);
    ctx.fillStyle = color;
    ctx.fillText(val, x, y + sz + 13 * s);
    ctx.restore();
  }

  private drawCSTRVessel(
    x: number,
    y: number,
    w: number,
    h: number,
    state: ReactorState,
    s: number
  ): void {
    const ctx = this.ctx;
    const cx = x + w / 2;

    ctx.save();

    // Outer Cooling Jacket Shell
    const jPad = 14 * s;
    const jacketColor = state.clogActive
      ? 'rgba(239, 68, 68, 0.32)'
      : `rgba(6, 182, 212, ${0.14 + (state.controls.coolantFlow / 100) * 0.36})`;
    ctx.fillStyle = jacketColor;
    ctx.strokeStyle = state.clogActive ? '#f87171' : '#38bdf8';
    ctx.lineWidth = 2.5;
    this.roundRect(x - jPad, y + 18 * s, w + jPad * 2, h - 18 * s + jPad * 0.7, 22 * s);
    ctx.fill();
    ctx.stroke();

    // Surge halo glow if stabilization purity bonus is active
    if (state.surgeTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#34d399';
      ctx.shadowBlur = 22;
      this.roundRect(x - jPad - 4, y + 14 * s, w + (jPad + 4) * 2, h - 10 * s + jPad * 0.7, 25 * s);
      ctx.stroke();
      ctx.restore();
    }

    // Inner CSTR Steel Vessel
    ctx.fillStyle = '#091424';
    ctx.strokeStyle = state.coreTemp >= 215 ? '#f87171' : '#94aec9';
    ctx.lineWidth = 3;
    this.roundRect(x, y, w, h, 24 * s);
    ctx.fill();
    ctx.stroke();

    // Clip inside vessel for liquid, bubbles, catalyst bed, and impeller
    ctx.save();
    this.roundRect(x + 3, y + 3, w - 6, h - 6, 21 * s);
    ctx.clip();

    // Liquid level (0..10000L)
    const volFrac = Math.max(0.06, Math.min(0.96, state.volume / 10000));
    const liqH = (h - 10) * volFrac;
    const liqTop = y + h - 4 - liqH;

    // Color encodes thermal & purity state
    let topCol = '#0ea5e9';
    let botCol = '#0369a1';
    if (state.coreTemp >= 225) {
      topCol = '#ef4444';
      botCol = '#991b1b';
    } else if (state.coreTemp >= 205) {
      topCol = '#f59e0b';
      botCol = '#b45309';
    } else if (state.purity >= 98.0) {
      topCol = '#34d399';
      botCol = '#047857';
    }

    const grad = ctx.createLinearGradient(0, liqTop, 0, y + h);
    grad.addColorStop(0, topCol);
    grad.addColorStop(1, botCol);
    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(x, liqTop, w, liqH + 6);
    ctx.globalAlpha = 1;

    // Animated wave surface
    ctx.strokeStyle = '#e2eef8';
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let px = x; px <= x + w; px += 8) {
      const wy = liqTop + Math.sin(px * 0.06 + this.impellerAngle * 1.4) * 3.2 * s;
      if (px === x) ctx.moveTo(px, wy);
      else ctx.lineTo(px, wy);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Catalyst Bed glowing mesh at bottom
    const catGlow = Math.max(0.2, Math.min(1, (state.controls.catalystTemp - 85) / 145));
    const catH = 22 * s;
    ctx.fillStyle = `rgba(251, 146, 60, ${0.25 + catGlow * 0.65})`;
    ctx.fillRect(x + 8, y + h - catH - 4, w - 16, catH);
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 1.5;
    for (let gx = x + 14; gx < x + w - 12; gx += 12 * s) {
      ctx.beginPath();
      ctx.moveTo(gx, y + h - catH - 4);
      ctx.lineTo(gx, y + h - 4);
      ctx.stroke();
    }

    // Reaction Bubbles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    for (const b of this.bubbles) {
      const bx = cx + b.x * (w * 0.48);
      const by = liqTop + b.y * Math.max(12, liqH - catH);
      if (by > liqTop + 4) {
        ctx.beginPath();
        ctx.arc(bx, by, b.r * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Rotating Stirring Impeller Shaft & Blades
    const impY = y + h * 0.58;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx, y - 10);
    ctx.lineTo(cx, impY + 10 * s);
    ctx.stroke();

    const bladeW = (34 + Math.cos(this.impellerAngle) * 26) * s;
    ctx.fillStyle = '#e2eef8';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.fillRect(cx - Math.abs(bladeW), impY - 5 * s, Math.abs(bladeW) * 2, 10 * s);
    ctx.strokeRect(cx - Math.abs(bladeW), impY - 5 * s, Math.abs(bladeW) * 2, 10 * s);

    ctx.restore(); // end vessel clip

    // Top Motor Housing for Stirrer
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    this.roundRect(cx - 18 * s, y - 28 * s, 36 * s, 26 * s, 6 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2eef8';
    ctx.font = `700 ${Math.max(9, Math.round(10 * s))}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('M-101', cx, y - 12 * s);

    // Vessel Title & Live Level Readout
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.max(11, Math.round(13 * s))}px "Chakra Petch", sans-serif`;
    ctx.fillText('CSTR-101 (10,000 L)', cx, y + 20 * s);

    ctx.fillStyle = 'rgba(7, 15, 28, 0.78)';
    this.roundRect(cx - 48 * s, y + h - 46 * s, 96 * s, 20 * s, 5 * s);
    ctx.fill();
    ctx.fillStyle = state.volume > 9200 || state.volume < 1800 ? '#f87171' : '#e2eef8';
    ctx.font = `700 ${Math.max(10, Math.round(11 * s))}px "Chakra Petch", sans-serif`;
    ctx.fillText(`LVL: ${Math.round(state.volume).toLocaleString()} L`, cx, y + h - 32 * s);

    ctx.restore();
  }

  private drawCoolantPump(x: number, y: number, r: number, state: ReactorState, s: number): void {
    const ctx = this.ctx;
    ctx.save();

    if (state.clogActive) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.012);
      ctx.strokeStyle = `rgba(248, 113, 113, ${0.4 + pulse * 0.6})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, r + 8 * s, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = state.clogActive ? '#7f1d1d' : '#0f2942';
    ctx.strokeStyle = state.clogActive ? '#f87171' : '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotor blades
    ctx.translate(x, y);
    ctx.rotate(this.pumpAngle);
    ctx.strokeStyle = state.clogActive ? '#fca5a5' : '#67e8f9';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 0.68, 0);
      ctx.stroke();
    }
    ctx.restore();

    // Pump label
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `700 ${Math.max(9, Math.round(10 * s))}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = state.clogActive ? '#fca5a5' : '#7dd3fc';
    ctx.fillText(state.clogActive ? 'CLOGGED! TAP TO FLUSH' : 'COOLANT PUMP', x, y + r + 15 * s);
    ctx.restore();
  }

  private drawVentValve(x: number, y: number, state: ReactorState, s: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = state.controls.ventOpen ? '#9a3412' : '#1e293b';
    ctx.strokeStyle = state.controls.ventOpen ? '#fb923c' : '#94aec9';
    ctx.lineWidth = 2;
    this.roundRect(x - 24 * s, y - 13 * s, 48 * s, 26 * s, 6 * s);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.max(9, Math.round(10 * s))}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(state.controls.ventOpen ? 'VENTING' : 'PRV-1', x, y + 4 * s);
    ctx.restore();
  }

  private drawLiveSchematicGauges(cx: number, y: number, state: ReactorState, s: number): void {
    const ctx = this.ctx;
    const fontSz = Math.max(9.5, Math.round(10.5 * s));
    ctx.save();
    ctx.font = `700 ${fontSz}px "Chakra Petch", sans-serif`;

    const mb = Math.round(state.massBalanceDelta);
    const mbVal = `${mb >= 0 ? '+' : ''}${mb} L/m (τ ${state.residenceTime.toFixed(1)}m)`;
    const heat = Math.round(state.heatGenerated);
    const cool = Math.round(state.coolingRemoved);
    const ebVal = `${heat} kW vs ${cool} kW`;

    const labelW = ctx.measureText('HEAT/COOL: ').width;
    const valW = Math.max(ctx.measureText(mbVal).width, ctx.measureText(ebVal).width);
    const padX = 10;
    const panelW = Math.max(195, labelW + valW + padX * 2 + 4);
    const panelH = Math.max(36, 42 * s);
    const x = cx - panelW * 0.32;

    ctx.fillStyle = 'rgba(10, 21, 38, 0.9)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
    ctx.lineWidth = 1.5;
    this.roundRect(x, y - panelH / 2, panelW, panelH, 8 * s);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    const valX = x + padX + labelW;
    const row1Y = y - panelH * 0.14;
    const row2Y = y + panelH * 0.28;

    // Mass Balance Line
    const mbColor = Math.abs(mb) <= 15 ? '#34d399' : '#fbbf24';
    ctx.fillStyle = '#94aec9';
    ctx.fillText('MASS BAL:', x + padX, row1Y);
    ctx.fillStyle = mbColor;
    ctx.fillText(mbVal, valX, row1Y);

    // Energy Balance Line
    const ebColor = heat - cool > 45 ? '#f87171' : '#38bdf8';
    ctx.fillStyle = '#94aec9';
    ctx.fillText('HEAT/COOL:', x + padX, row2Y);
    ctx.fillStyle = ebColor;
    ctx.fillText(ebVal, valX, row2Y);

    ctx.restore();
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number): void {
    const ctx = this.ctx;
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
