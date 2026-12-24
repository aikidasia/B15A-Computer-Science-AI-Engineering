import { getComponentById } from './data';
import type {
  EvaluationResult,
  PrototypeLoadout,
  SimulationRunState,
  SubsystemId,
} from './types';

interface HitZone {
  slot: SubsystemId;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  kind: 'bubble' | 'steam' | 'droplet' | 'spark';
}

export class BenchCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private bgReady = false;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;
  private smoothTilt = 0;
  private hitZones: HitZone[] = [];
  private particles: Particle[] = [];
  private swapFlash: Partial<Record<SubsystemId, number>> = {};

  private onSlotSelect: (slot: SubsystemId) => void;

  constructor(canvas: HTMLCanvasElement, onSlotSelect: (slot: SubsystemId) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.onSlotSelect = onSlotSelect;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgReady = true;
    };
    this.bgImg.src = 'assets/backgrounds/blueprint_desk.png';

    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.resize();
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  triggerSwapFlash(slot: SubsystemId): void {
    this.swapFlash[slot] = 1.0;
  }

  destroy(): void {
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
  }

  private handlePointerDown = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    for (const z of this.hitZones) {
      if (px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h) {
        this.onSlotSelect(z.slot);
        return;
      }
    }
  };

  /** Compute the open stage rectangle (excluding HUD & inspector panel) */
  private getStageRect(isTitle: boolean): { x: number; y: number; w: number; h: number } {
    if (isTitle) {
      return { x: 0, y: 0, w: this.width, h: this.height };
    }
    const stageEl = document.querySelector('.stage-overlay');
    if (stageEl) {
      const r = stageEl.getBoundingClientRect();
      const actionBar = document.querySelector('.bench-action-bar');
      const barH = actionBar ? actionBar.getBoundingClientRect().height + 14 : 66;
      const availH = Math.max(140, r.height - barH);
      if (r.width > 120 && availH > 120) {
        return { x: r.left, y: r.top, w: r.width, h: availH };
      }
    }
    const isPortrait = this.width < 760;
    if (isPortrait) {
      const topOffset = 148;
      const bottomPanel = Math.min(340, this.height * 0.4);
      return {
        x: 12,
        y: topOffset,
        w: Math.max(200, this.width - 24),
        h: Math.max(180, this.height - topOffset - bottomPanel - 64),
      };
    }
    const panelWidth = this.width < 960 ? 310 : 370;
    const topOffset = 114;
    const bottomOffset = 68;
    return {
      x: 16,
      y: topOffset,
      w: Math.max(260, this.width - panelWidth - 36),
      h: Math.max(220, this.height - topOffset - bottomOffset),
    };
  }

  update(
    dt: number,
    evaluation: EvaluationResult,
    simRun: SimulationRunState,
    isTitle: boolean
  ): void {
    this.time += dt;
    // Spring-damped balance scale fulcrum tilt
    const targetTilt = evaluation.balanceTilt;
    this.smoothTilt += (targetTilt - this.smoothTilt) * Math.min(1, dt * 7);

    // Decay swap highlights
    for (const key of Object.keys(this.swapFlash) as SubsystemId[]) {
      const val = this.swapFlash[key] ?? 0;
      if (val > 0) {
        this.swapFlash[key] = Math.max(0, val - dt * 2.4);
      }
    }

    // Spawn thermal / water / failure particles during active chamber test or subtle idle preview
    const stage = this.getStageRect(isTitle);
    const cx = stage.x + stage.w * 0.5;
    const cy = stage.y + stage.h * 0.46;
    const scale = Math.min(stage.w / 620, stage.h / 420);

    if (simRun.active && !isTitle) {
      const spawnRate = 18 * dt;
      if (Math.random() < spawnRate) {
        // Boiling bubbles in chamber
        this.particles.push({
          x: cx - 10 * scale + (Math.random() - 0.5) * 65 * scale,
          y: cy + 20 * scale + (Math.random() - 0.5) * 30 * scale,
          vx: (Math.random() - 0.5) * 14 * scale,
          vy: -(24 + Math.random() * 28) * scale,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.5,
          size: (3 + Math.random() * 4) * scale,
          kind: 'bubble',
        });
      }
      if (Math.random() < 12 * dt) {
        // Clean droplets exiting condenser
        this.particles.push({
          x: cx + 175 * scale,
          y: cy + 12 * scale + (Math.random() - 0.5) * 18 * scale,
          vx: (16 + Math.random() * 14) * scale,
          vy: (28 + Math.random() * 24) * scale,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.35,
          size: (3 + Math.random() * 2.5) * scale,
          kind: 'droplet',
        });
      }
      if (!evaluation.thermalPass && simRun.progress > 0.45 && Math.random() < 16 * dt) {
        // Warning sparks near overheating component
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 140 * scale,
          y: cy + (Math.random() - 0.5) * 80 * scale,
          vx: (Math.random() - 0.5) * 60 * scale,
          vy: -(30 + Math.random() * 45) * scale,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.3,
          size: (2.5 + Math.random() * 2.5) * scale,
          kind: 'spark',
        });
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'droplet') {
        p.vy += 45 * dt;
      }
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
    if (this.particles.length > 90) {
      this.particles.splice(0, this.particles.length - 90);
    }
  }

  render(
    loadout: PrototypeLoadout,
    selectedSlot: SubsystemId,
    evaluation: EvaluationResult,
    simRun: SimulationRunState,
    isTitle: boolean
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Draw drafting paper background (cover mode)
    this.drawBackground(ctx);

    const stage = this.getStageRect(isTitle);
    const cx = stage.x + stage.w * 0.5;
    const cy = stage.y + stage.h * (isTitle ? 0.5 : 0.52);
    const scale = Math.max(0.42, Math.min(stage.w / 680, stage.h / 490));

    // 2. Thermal chamber ambient glow when testing
    if (simRun.active && !isTitle) {
      this.drawThermalChamberEffects(ctx, stage, simRun, evaluation);
    }

    // 3. Draw blueprint schematic frame & dimension guides
    this.drawSchematicPlate(ctx, cx, cy, scale, isTitle);

    // 4. Draw purifier subsystems in top-down engineering view
    this.hitZones = [];
    this.drawPurifierAssembly(ctx, cx, cy, scale, loadout, selectedSlot, evaluation, simRun, isTitle);

    // 5. Draw live particles
    this.drawParticles(ctx);

    // 6. Draw Balance Scale Fulcrum below schematic (when playing & enough vertical room)
    if (!isTitle && stage.h >= 245) {
      const scaleY = stage.y + stage.h - 46 * Math.min(1, scale + 0.15);
      this.drawBalanceFulcrum(ctx, cx, scaleY, Math.min(1, scale * 1.05), evaluation);
    }

    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#f5f2e8';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.bgReady) {
      const iw = this.bgImg.naturalWidth || 2048;
      const ih = this.bgImg.naturalHeight || 1024;
      const r = Math.max(this.width / iw, this.height / ih);
      const dw = iw * r;
      const dh = ih * r;
      const dx = (this.width - dw) * 0.5;
      const dy = (this.height - dh) * 0.5;
      ctx.drawImage(this.bgImg, dx, dy, dw, dh);
    }

    // Subtle crisp engineering grid reinforcement
    ctx.strokeStyle = 'rgba(30, 64, 108, 0.055)';
    ctx.lineWidth = 1;
    const step = 32;
    ctx.beginPath();
    for (let x = 0; x < this.width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, this.height);
    }
    for (let y = 0; y < this.height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(this.width, y + 0.5);
    }
    ctx.stroke();
  }

  private drawThermalChamberEffects(
    ctx: CanvasRenderingContext2D,
    stage: { x: number; y: number; w: number; h: number },
    simRun: SimulationRunState,
    evaluation: EvaluationResult
  ): void {
    const heatIntensity = Math.min(1, (simRun.currentTemp - 25) / 145);
    const overheated = !evaluation.thermalPass && simRun.progress > 0.45;

    // Warm solar chamber perimeter wash
    const grad = ctx.createRadialGradient(
      stage.x + stage.w * 0.5,
      stage.y + stage.h * 0.45,
      30,
      stage.x + stage.w * 0.5,
      stage.y + stage.h * 0.45,
      Math.max(stage.w, stage.h) * 0.6
    );
    if (overheated) {
      grad.addColorStop(0, `rgba(239, 68, 68, ${0.14 + 0.08 * Math.sin(this.time * 12)})`);
      grad.addColorStop(1, 'rgba(239, 68, 68, 0.02)');
    } else {
      grad.addColorStop(0, `rgba(245, 158, 11, ${0.16 * heatIntensity})`);
      grad.addColorStop(1, 'rgba(245, 158, 11, 0.01)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(stage.x, stage.y, stage.w, stage.h);

    // Animated diagonal sunbeams sweeping across collector
    ctx.save();
    ctx.strokeStyle = overheated
      ? 'rgba(239, 68, 68, 0.22)'
      : `rgba(245, 158, 11, ${0.18 + 0.14 * heatIntensity})`;
    ctx.lineWidth = 3;
    const offset = (this.time * 42) % 48;
    for (let i = -3; i <= 5; i++) {
      const bx = stage.x + stage.w * 0.22 + i * 48 + offset;
      ctx.beginPath();
      ctx.moveTo(bx - 40, stage.y + 10);
      ctx.lineTo(bx + 20, stage.y + stage.h * 0.62);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSchematicPlate(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale: number,
    isTitle: boolean
  ): void {
    const pw = 560 * scale;
    const ph = 285 * scale;
    const x = cx - pw * 0.5;
    const y = cy - ph * 0.5;

    ctx.save();
    // Crisp blueprint border frame
    ctx.fillStyle = isTitle ? 'rgba(255, 253, 247, 0.65)' : 'rgba(255, 253, 247, 0.82)';
    ctx.strokeStyle = '#1e406c';
    ctx.lineWidth = 1.6;
    this.roundRect(ctx, x, y, pw, ph, 10 * scale);
    ctx.fill();
    ctx.stroke();

    // Inner dashed technical drafting border
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(30, 64, 108, 0.25)';
    ctx.lineWidth = 1;
    this.roundRect(ctx, x + 8 * scale, y + 8 * scale, pw - 16 * scale, ph - 16 * scale, 6 * scale);
    ctx.stroke();
    ctx.setLineDash([]);

    // Corner registration ticks & schematic title stamp
    ctx.fillStyle = '#1e406c';
    ctx.font = `700 ${Math.max(10, Math.round(11 * scale))}px "SpaceMono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('FIG. 01 — TOP-DOWN SOLAR PURIFIER BENCH', x + 16 * scale, y + 23 * scale);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#475569';
    ctx.fillText('SCALE 1:10 • THERMAL RIG', x + pw - 16 * scale, y + 23 * scale);
    ctx.restore();
  }

  private drawPurifierAssembly(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale: number,
    loadout: PrototypeLoadout,
    selectedSlot: SubsystemId,
    evaluation: EvaluationResult,
    simRun: SimulationRunState,
    isTitle: boolean
  ): void {
    const collector = getComponentById(loadout.collector);
    const chamber = getComponentById(loadout.chamber);
    const condenser = getComponentById(loadout.condenser);
    const frame = getComponentById(loadout.frame);

    const showWarp = (sub: SubsystemId): boolean =>
      simRun.active && simRun.progress > 0.42 && evaluation.failingSubsystems.includes(sub);

    // --- 4. FRAME & HOUSING (outer structural chassis) ---
    const frameRect = {
      x: cx - 235 * scale,
      y: cy - 92 * scale,
      w: 470 * scale,
      h: 198 * scale,
    };
    this.drawFrameComponent(ctx, frameRect, frame.id, selectedSlot === 'frame' && !isTitle, showWarp('frame'), scale);

    // Flow pipes connecting Collector -> Boiler -> Condenser -> Carafe
    this.drawPiping(ctx, cx, cy, scale, simRun.active);

    // --- 1. SOLAR COLLECTOR (left zone) ---
    const colRect = {
      x: cx - 216 * scale,
      y: cy - 64 * scale,
      w: 138 * scale,
      h: 140 * scale,
    };
    this.drawCollectorComponent(ctx, colRect, collector.id, selectedSlot === 'collector' && !isTitle, showWarp('collector'), scale);

    // --- 2. BOILING CHAMBER (center zone) ---
    const chRect = {
      x: cx - 58 * scale,
      y: cy - 58 * scale,
      w: 118 * scale,
      h: 128 * scale,
    };
    this.drawChamberComponent(ctx, chRect, chamber.id, selectedSlot === 'chamber' && !isTitle, showWarp('chamber'), scale, simRun);

    // --- 3. CONDENSER COIL (right zone) ---
    const conRect = {
      x: cx + 82 * scale,
      y: cy - 58 * scale,
      w: 128 * scale,
      h: 128 * scale,
    };
    this.drawCondenserComponent(ctx, conRect, condenser.id, selectedSlot === 'condenser' && !isTitle, showWarp('condenser'), scale, simRun);

    // Clean water collection beaker indicator (far right inside frame)
    this.drawCleanWaterOutput(ctx, cx + 215 * scale, cy + 56 * scale, scale, evaluation.totalOutput, simRun);

    // Register clickable hit zones (inner parts first, frame as fallback)
    if (!isTitle) {
      this.hitZones.push(
        { slot: 'collector', ...colRect },
        { slot: 'chamber', ...chRect },
        { slot: 'condenser', ...conRect },
        { slot: 'frame', ...frameRect }
      );
    }

    // Draw crisp component labels & callout pins
    this.drawCalloutTag(ctx, colRect.x + colRect.w * 0.5, colRect.y + colRect.h + 15 * scale, `1. ${collector.shortName}`, selectedSlot === 'collector' && !isTitle, showWarp('collector'), scale);
    this.drawCalloutTag(ctx, chRect.x + chRect.w * 0.5, chRect.y + chRect.h + 15 * scale, `2. ${chamber.shortName}`, selectedSlot === 'chamber' && !isTitle, showWarp('chamber'), scale);
    this.drawCalloutTag(ctx, conRect.x + conRect.w * 0.5, conRect.y + conRect.h + 15 * scale, `3. ${condenser.shortName}`, selectedSlot === 'condenser' && !isTitle, showWarp('condenser'), scale);
    this.drawCalloutTag(ctx, cx, frameRect.y - 10 * scale, `4. ${frame.shortName}`, selectedSlot === 'frame' && !isTitle, showWarp('frame'), scale);
  }

  private drawPiping(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale: number,
    isTesting: boolean
  ): void {
    ctx.save();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 7 * scale;
    ctx.lineCap = 'round';

    // Collector -> Chamber thermal conduit
    ctx.beginPath();
    ctx.moveTo(cx - 78 * scale, cy + 6 * scale);
    ctx.lineTo(cx - 58 * scale, cy + 6 * scale);
    ctx.stroke();

    // Chamber -> Condenser steam line
    ctx.beginPath();
    ctx.moveTo(cx + 60 * scale, cy + 6 * scale);
    ctx.lineTo(cx + 82 * scale, cy + 6 * scale);
    ctx.stroke();

    // Animated flow dashes inside pipes
    ctx.strokeStyle = isTesting ? '#f97316' : '#38bdf8';
    ctx.lineWidth = 3 * scale;
    ctx.setLineDash([6 * scale, 6 * scale]);
    ctx.lineDashOffset = -this.time * (isTesting ? 55 : 22);
    ctx.beginPath();
    ctx.moveTo(cx - 78 * scale, cy + 6 * scale);
    ctx.lineTo(cx - 58 * scale, cy + 6 * scale);
    ctx.moveTo(cx + 60 * scale, cy + 6 * scale);
    ctx.lineTo(cx + 82 * scale, cy + 6 * scale);
    ctx.stroke();
    ctx.restore();
  }

  private drawFrameComponent(
    ctx: CanvasRenderingContext2D,
    r: { x: number; y: number; w: number; h: number },
    partId: string,
    selected: boolean,
    warped: boolean,
    scale: number
  ): void {
    const flash = this.swapFlash.frame ?? 0;
    ctx.save();
    if (warped) {
      ctx.translate(Math.sin(this.time * 38) * 2.5 * scale, 0);
    }

    const stroke = warped
      ? '#dc2626'
      : selected
        ? '#0284c7'
        : partId === 'frame_composite'
          ? '#2563eb'
          : partId === 'frame_aluminum'
            ? '#475569'
            : '#1e293b';

    const fill =
      partId === 'frame_composite'
        ? 'rgba(219, 234, 254, 0.45)'
        : partId === 'frame_aluminum'
          ? 'rgba(226, 232, 240, 0.45)'
          : 'rgba(203, 213, 225, 0.55)';

    ctx.fillStyle = flash > 0 ? `rgba(14, 165, 233, ${0.22 * flash})` : fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = (partId === 'frame_steel' ? 5.5 : partId === 'frame_aluminum' ? 3.8 : 3.0) * scale;

    this.roundRect(ctx, r.x, r.y, r.w, r.h, (partId === 'frame_composite' ? 22 : 8) * scale);
    ctx.fill();
    ctx.stroke();

    // Structural details per frame type
    if (partId === 'frame_steel') {
      // Corner gusset plates & bolts
      ctx.fillStyle = '#334155';
      const b = 10 * scale;
      for (const [bx, by] of [
        [r.x + b, r.y + b],
        [r.x + r.w - b, r.y + b],
        [r.x + b, r.y + r.h - b],
        [r.x + r.w - b, r.y + r.h - b],
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, 4 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (partId === 'frame_aluminum') {
      // Lightweight tubular corner rails
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)';
      ctx.lineWidth = 1.5 * scale;
      this.roundRect(ctx, r.x + 6 * scale, r.y + 6 * scale, r.w - 12 * scale, r.h - 12 * scale, 5 * scale);
      ctx.stroke();
    } else {
      // Composite aerodynamic ribs
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.35)';
      ctx.lineWidth = 1.5 * scale;
      ctx.setLineDash([8 * scale, 4 * scale]);
      this.roundRect(ctx, r.x + 7 * scale, r.y + 7 * scale, r.w - 14 * scale, r.h - 14 * scale, 16 * scale);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  private drawCollectorComponent(
    ctx: CanvasRenderingContext2D,
    r: { x: number; y: number; w: number; h: number },
    partId: string,
    selected: boolean,
    warped: boolean,
    scale: number
  ): void {
    const flash = this.swapFlash.collector ?? 0;
    ctx.save();
    if (warped) ctx.translate(Math.sin(this.time * 42) * 3 * scale, 0);

    const cx = r.x + r.w * 0.5;
    const cy = r.y + r.h * 0.5;

    // Selection halo
    if (selected || flash > 0) {
      ctx.fillStyle = selected ? 'rgba(2, 132, 199, 0.12)' : `rgba(14, 165, 233, ${0.25 * flash})`;
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2 * scale;
      this.roundRect(ctx, r.x - 5 * scale, r.y - 5 * scale, r.w + 10 * scale, r.h + 10 * scale, 10 * scale);
      ctx.fill();
      ctx.stroke();
    }

    if (partId === 'collector_absorber') {
      // Matte Black Absorber: dark ribbed solar absorber plate
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = warped ? '#dc2626' : '#0f172a';
      ctx.lineWidth = 2.5 * scale;
      this.roundRect(ctx, r.x + 8 * scale, r.y + 8 * scale, r.w - 16 * scale, r.h - 16 * scale, 6 * scale);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5 * scale;
      for (let i = 1; i <= 5; i++) {
        const ly = r.y + 8 * scale + ((r.h - 16 * scale) / 6) * i;
        ctx.beginPath();
        ctx.moveTo(r.x + 14 * scale, ly);
        ctx.lineTo(r.x + r.w - 14 * scale, ly);
        ctx.stroke();
      }
    } else if (partId === 'collector_fresnel') {
      // Fresnel Acrylic Lens: translucent cyan square with concentric optical rings
      ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.strokeStyle = warped ? '#dc2626' : '#0284c7';
      ctx.lineWidth = 2.5 * scale;
      this.roundRect(ctx, r.x + 8 * scale, r.y + 8 * scale, r.w - 16 * scale, r.h - 16 * scale, 10 * scale);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(2, 132, 199, 0.55)';
      ctx.lineWidth = 1.6 * scale;
      for (let rad = 12; rad <= 48; rad += 11) {
        ctx.beginPath();
        ctx.arc(cx, cy, rad * scale, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Bright focal dot
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(cx, cy, 5 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Parabolic Glass Mirror: large reflective metallic dish with specular cross-arc
      const rad = Math.min(r.w, r.h) * 0.44;
      const g = ctx.createRadialGradient(cx - rad * 0.25, cy - rad * 0.25, 4, cx, cy, rad);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.55, '#bae6fd');
      g.addColorStop(1, '#0369a1');
      ctx.fillStyle = g;
      ctx.strokeStyle = warped ? '#dc2626' : '#0c4a6e';
      ctx.lineWidth = 3.2 * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Focal struts
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2 * scale;
      for (let a = 0; a < 3; a++) {
        const ang = (a * Math.PI * 2) / 3 + Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
        ctx.lineTo(cx, cy);
        ctx.stroke();
      }
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(cx, cy, 7 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    if (warped) {
      this.drawWarpBadge(ctx, cx, cy, scale);
    }
    ctx.restore();
  }

  private drawChamberComponent(
    ctx: CanvasRenderingContext2D,
    r: { x: number; y: number; w: number; h: number },
    partId: string,
    selected: boolean,
    warped: boolean,
    scale: number,
    simRun: SimulationRunState
  ): void {
    const flash = this.swapFlash.chamber ?? 0;
    ctx.save();
    if (warped) ctx.translate(Math.sin(this.time * 45) * 3.5 * scale, 0);

    const cx = r.x + r.w * 0.5;
    const cy = r.y + r.h * 0.5;

    if (selected || flash > 0) {
      ctx.fillStyle = selected ? 'rgba(2, 132, 199, 0.12)' : `rgba(14, 165, 233, ${0.25 * flash})`;
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2 * scale;
      this.roundRect(ctx, r.x - 5 * scale, r.y - 5 * scale, r.w + 10 * scale, r.h + 10 * scale, 10 * scale);
      ctx.fill();
      ctx.stroke();
    }

    const rad = Math.min(r.w, r.h) * 0.42;
    const outerColor =
      partId === 'chamber_copper'
        ? '#b45309'
        : partId === 'chamber_steel'
          ? '#64748b'
          : '#f59e0b';

    const fillColor =
      partId === 'chamber_copper'
        ? '#fed7aa'
        : partId === 'chamber_steel'
          ? '#e2e8f0'
          : '#fef3c7';

    // Outer tank ring
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = warped ? '#dc2626' : outerColor;
    ctx.lineWidth = (partId === 'chamber_polymer' ? 2.5 : 4.2) * scale;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner water bath
    const heatMix = simRun.active ? Math.min(1, (simRun.currentTemp - 30) / 130) : 0.15;
    ctx.fillStyle = heatMix > 0.6 ? 'rgba(251, 146, 60, 0.55)' : 'rgba(56, 189, 248, 0.55)';
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Pressure relief gauge cap
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx, cy, 8 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 4 * scale, 0, Math.PI * 2);
    ctx.fill();

    if (warped) {
      this.drawWarpBadge(ctx, cx, cy, scale);
    }
    ctx.restore();
  }

  private drawCondenserComponent(
    ctx: CanvasRenderingContext2D,
    r: { x: number; y: number; w: number; h: number },
    partId: string,
    selected: boolean,
    warped: boolean,
    scale: number,
    simRun: SimulationRunState
  ): void {
    const flash = this.swapFlash.condenser ?? 0;
    ctx.save();
    if (warped) ctx.translate(Math.sin(this.time * 40) * 3 * scale, 0);

    const cx = r.x + r.w * 0.5;
    const cy = r.y + r.h * 0.5;

    if (selected || flash > 0) {
      ctx.fillStyle = selected ? 'rgba(2, 132, 199, 0.12)' : `rgba(14, 165, 233, ${0.25 * flash})`;
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2 * scale;
      this.roundRect(ctx, r.x - 5 * scale, r.y - 5 * scale, r.w + 10 * scale, r.h + 10 * scale, 10 * scale);
      ctx.fill();
      ctx.stroke();
    }

    // Backing cooling tray
    ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
    ctx.strokeStyle = warped ? '#dc2626' : '#64748b';
    ctx.lineWidth = 1.8 * scale;
    this.roundRect(ctx, r.x + 8 * scale, r.y + 10 * scale, r.w - 16 * scale, r.h - 20 * scale, 8 * scale);
    ctx.fill();
    ctx.stroke();

    // Serpentine condenser coil
    const coilColor =
      partId === 'condenser_copper'
        ? '#c2410c'
        : partId === 'condenser_aluminum'
          ? '#475569'
          : '#0d9488';

    ctx.strokeStyle = warped ? '#dc2626' : coilColor;
    ctx.lineWidth = (partId === 'condenser_copper' ? 5.2 : 4) * scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const left = r.x + 22 * scale;
    const right = r.x + r.w - 22 * scale;
    const top = r.y + 24 * scale;
    const stepY = (r.h - 48 * scale) / 4;

    ctx.beginPath();
    ctx.moveTo(left, top);
    for (let i = 0; i < 4; i++) {
      const y1 = top + i * stepY;
      const y2 = y1 + stepY;
      const targetX = i % 2 === 0 ? right : left;
      ctx.lineTo(targetX, y1);
      ctx.lineTo(targetX, y2);
    }
    ctx.lineTo(right, top + 4 * stepY);
    ctx.stroke();

    // Aluminum cooling fins if aluminum condenser
    if (partId === 'condenser_aluminum') {
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
      ctx.lineWidth = 1.4 * scale;
      for (let x = left + 12 * scale; x < right - 6 * scale; x += 12 * scale) {
        ctx.beginPath();
        ctx.moveTo(x, top - 4 * scale);
        ctx.lineTo(x, top + 4 * stepY + 4 * scale);
        ctx.stroke();
      }
    }

    // Subtle cool water highlight when running
    if (simRun.active) {
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.65)';
      ctx.lineWidth = 2 * scale;
      ctx.setLineDash([4 * scale, 8 * scale]);
      ctx.lineDashOffset = -this.time * 40;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (warped) {
      this.drawWarpBadge(ctx, cx, cy, scale);
    }
    ctx.restore();
  }

  private drawCleanWaterOutput(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    outputLhr: number,
    simRun: SimulationRunState
  ): void {
    ctx.save();
    const w = 16 * scale;
    const h = 34 * scale;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.8 * scale;
    this.roundRect(ctx, x - w * 0.5, y - h * 0.5, w, h, 4 * scale);
    ctx.fill();
    ctx.stroke();

    const fillPct = simRun.active ? Math.min(0.9, 0.2 + simRun.progress * 0.7) : Math.min(0.85, outputLhr / 10);
    ctx.fillStyle = '#38bdf8';
    const fh = (h - 4 * scale) * fillPct;
    ctx.fillRect(x - w * 0.5 + 2 * scale, y + h * 0.5 - fh - 2 * scale, w - 4 * scale, fh);
    ctx.restore();
  }

  private drawWarpBadge(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
    ctx.save();
    ctx.fillStyle = '#dc2626';
    this.roundRect(ctx, x - 34 * scale, y - 12 * scale, 68 * scale, 24 * scale, 6 * scale);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.max(10, Math.round(11 * scale))}px "ChakraPetch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WARPED!', x, y + 1);
    ctx.restore();
  }

  private drawCalloutTag(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    label: string,
    selected: boolean,
    warped: boolean,
    scale: number
  ): void {
    ctx.save();
    const fontSize = Math.max(10, Math.round(11.5 * scale));
    ctx.font = `700 ${fontSize}px "ChakraPetch", sans-serif`;
    const tw = ctx.measureText(label).width;
    const pw = tw + 16 * scale;
    const ph = 20 * scale;

    ctx.fillStyle = warped ? '#fee2e2' : selected ? '#0284c7' : '#ffffff';
    ctx.strokeStyle = warped ? '#dc2626' : selected ? '#0369a1' : '#94a3b8';
    ctx.lineWidth = 1.4;
    this.roundRect(ctx, x - pw * 0.5, y - ph * 0.5, pw, ph, 6 * scale);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = warped ? '#b91c1c' : selected ? '#ffffff' : '#1e293b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 0.5);
    ctx.restore();
  }

  private drawBalanceFulcrum(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale: number,
    evaluation: EvaluationResult
  ): void {
    ctx.save();
    const beamHalf = 128 * scale;
    const angle = this.smoothTilt * 0.22; // radians

    // Subtle backing plate
    ctx.fillStyle = 'rgba(255, 253, 247, 0.86)';
    ctx.strokeStyle = 'rgba(30, 64, 108, 0.22)';
    ctx.lineWidth = 1.2;
    this.roundRect(ctx, cx - 188 * scale, cy - 34 * scale, 376 * scale, 64 * scale, 10 * scale);
    ctx.fill();
    ctx.stroke();

    // Fulcrum triangle
    ctx.fillStyle = '#1e406c';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4 * scale);
    ctx.lineTo(cx - 12 * scale, cy + 16 * scale);
    ctx.lineTo(cx + 12 * scale, cy + 16 * scale);
    ctx.closePath();
    ctx.fill();

    // Tilting beam
    const lx = cx - Math.cos(angle) * beamHalf;
    const ly = cy - 4 * scale - Math.sin(angle) * beamHalf;
    const rx = cx + Math.cos(angle) * beamHalf;
    const ry = cy - 4 * scale + Math.sin(angle) * beamHalf;

    ctx.strokeStyle = evaluation.allPassed ? '#15803d' : '#1e406c';
    ctx.lineWidth = 3.5 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(rx, ry);
    ctx.stroke();

    // Pan dots
    ctx.fillStyle = evaluation.costPass && evaluation.weightPass ? '#16a34a' : '#dc2626';
    ctx.beginPath();
    ctx.arc(lx, ly, 6 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = evaluation.outputPass && evaluation.safetyPass && evaluation.thermalPass ? '#16a34a' : '#dc2626';
    ctx.beginPath();
    ctx.arc(rx, ry, 6 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Labels
    ctx.font = `700 ${Math.max(10, Math.round(10.5 * scale))}px "ChakraPetch", sans-serif`;
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'center';
    ctx.fillText('COST & WEIGHT', lx, ly - 12 * scale);
    ctx.fillText('OUTPUT & SAFETY', rx, ry - 12 * scale);

    ctx.font = `700 ${Math.max(9.5, Math.round(10 * scale))}px "SpaceMono", monospace`;
    ctx.fillStyle = evaluation.allPassed ? '#15803d' : '#475569';
    const balanceMsg =
      Math.abs(this.smoothTilt) < 0.22
        ? 'FULCRUM BALANCED'
        : this.smoothTilt < 0
          ? 'HEAVY / OVERBUILT'
          : 'LIGHT / LOW MARGIN';
    ctx.fillText(balanceMsg, cx, cy + 25 * scale);
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      if (p.kind === 'bubble') {
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
        ctx.fillStyle = `rgba(186, 230, 253, ${alpha * 0.45})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'droplet') {
        ctx.fillStyle = `rgba(14, 165, 233, ${alpha * 0.9})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.fillStyle = `rgba(239, 68, 68, ${alpha})`;
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      }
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
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}
