/**
 * Live 2D Canvas backdrop + dynamic Split-Pane Visual Flow Wire renderer.
 * Draws the blueprint PCB grid, ambient signal pulses, glowing bezier arrows
 * connecting High-Level code lines to Assembly jump-blocks, and celebration sparks.
 */

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface BgPulse {
  x: number;
  y: number;
  dir: 'h' | 'v';
  speed: number;
  len: number;
  color: string;
}

export interface BridgeWire {
  hlLine: number;
  asmIndex: number;
  active: boolean;
  eliminated: boolean;
  isBug: boolean;
  family: 'mem' | 'alu' | 'branch' | 'ctrl' | 'empty';
}

export class CircuitCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;
  private sparks: Spark[] = [];
  private bgPulses: BgPulse[] = [];
  private wires: BridgeWire[] = [];
  private activeHlLine: number | null = null;
  private activeAsmIndex: number | null = null;
  private onResizeBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;

    this.onResizeBound = () => this.resize();
    window.addEventListener('resize', this.onResizeBound);
    this.resize();
    this.initBgPulses();
  }

  private initBgPulses(): void {
    this.bgPulses = [];
    const colors = ['#38bdf8', '#34d399', '#f59e0b', '#a78bfa'];
    for (let i = 0; i < 16; i++) {
      this.bgPulses.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        dir: i % 2 === 0 ? 'h' : 'v',
        speed: 35 + Math.random() * 55,
        len: 45 + Math.random() * 65,
        color: colors[i % colors.length],
      });
    }
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public setWires(
    wires: BridgeWire[],
    activeHlLine: number | null,
    activeAsmIndex: number | null,
  ): void {
    this.wires = wires;
    this.activeHlLine = activeHlLine;
    this.activeAsmIndex = activeAsmIndex;
  }

  public spawnBurst(x: number, y: number, color = '#34d399', count = 22): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 70 + Math.random() * 180;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.4,
        color,
        size: 2.5 + Math.random() * 3,
      });
    }
  }

  public update(dt: number): void {
    const clamped = Math.min(dt, 0.05);
    this.time += clamped;

    for (const p of this.bgPulses) {
      if (p.dir === 'h') {
        p.x += p.speed * clamped;
        if (p.x > this.width + p.len) {
          p.x = -p.len;
          p.y = Math.floor(Math.random() * (this.height / 40)) * 40;
        }
      } else {
        p.y += p.speed * clamped;
        if (p.y > this.height + p.len) {
          p.y = -p.len;
          p.x = Math.floor(Math.random() * (this.width / 40)) * 40;
        }
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += clamped;
      s.x += s.vx * clamped;
      s.y += s.vy * clamped;
      s.vy += 260 * clamped;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
      }
    }
  }

  public render(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Blueprint / Silicon PCB grid background
    const grid = 40;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= this.width; x += grid) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, this.height);
    }
    for (let y = 0; y <= this.height; y += grid) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(this.width, y + 0.5);
    }
    ctx.stroke();

    // Subtle PCB via dots at intersections
    ctx.fillStyle = 'rgba(56, 189, 248, 0.11)';
    for (let x = grid; x < this.width; x += grid * 3) {
      for (let y = grid; y < this.height; y += grid * 3) {
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Ambient circuit signal pulses along grid lines
    for (const p of this.bgPulses) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      const grad =
        p.dir === 'h'
          ? ctx.createLinearGradient(p.x - p.len, p.y, p.x, p.y)
          : ctx.createLinearGradient(p.x, p.y - p.len, p.x, p.y);
      grad.addColorStop(0, 'rgba(56,189,248,0)');
      grad.addColorStop(1, p.color);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (p.dir === 'h') {
        ctx.moveTo(p.x - p.len, p.y + 0.5);
        ctx.lineTo(p.x, p.y + 0.5);
      } else {
        ctx.moveTo(p.x + 0.5, p.y - p.len);
        ctx.lineTo(p.x + 0.5, p.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 3. Split-pane bridge visual flow arrows (only when panes are side-by-side)
    this.renderBridgeWires(ctx);

    // 4. Celebration sparks
    for (const s of this.sparks) {
      const alpha = Math.max(0, 1 - s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private renderBridgeWires(ctx: CanvasRenderingContext2D): void {
    if (this.wires.length === 0) return;
    const hlPane = document.getElementById('pane-hl');
    const asmPane = document.getElementById('pane-asm');
    if (!hlPane || !asmPane) return;

    const hlPaneRect = hlPane.getBoundingClientRect();
    const asmPaneRect = asmPane.getBoundingClientRect();
    // Only draw horizontal cross-pane wires when panes are side by side
    if (asmPaneRect.left < hlPaneRect.right - 8) return;

    const familyColor: Record<BridgeWire['family'], string> = {
      mem: '#38bdf8',
      alu: '#f59e0b',
      branch: '#f472b6',
      ctrl: '#34d399',
      empty: '#64748b',
    };

    for (const w of this.wires) {
      const hlEl = document.querySelector<HTMLElement>(`.hl-line[data-hl="${w.hlLine}"]`);
      const asmEl = document.querySelector<HTMLElement>(`.asm-row[data-idx="${w.asmIndex}"]`);
      if (!hlEl || !asmEl) continue;

      const r1 = hlEl.getBoundingClientRect();
      const r2 = asmEl.getBoundingClientRect();

      // Clip wires whose endpoints scrolled outside their pane containers
      if (r1.bottom < hlPaneRect.top || r1.top > hlPaneRect.bottom) continue;
      if (r2.bottom < asmPaneRect.top || r2.top > asmPaneRect.bottom) continue;

      const x1 = hlPaneRect.right - 2;
      const y1 = r1.top + r1.height * 0.5;
      const x2 = asmPaneRect.left + 2;
      const y2 = r2.top + r2.height * 0.5;
      const midX = (x1 + x2) * 0.5;

      const isHighlighted =
        w.active ||
        (this.activeHlLine !== null && w.hlLine === this.activeHlLine) ||
        (this.activeAsmIndex !== null && w.asmIndex === this.activeAsmIndex);

      const stroke = w.isBug
        ? '#ef4444'
        : w.eliminated
          ? 'rgba(52, 211, 153, 0.25)'
          : familyColor[w.family];

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(midX, y1, midX, y2, x2, y2);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = isHighlighted ? 2.6 : 1.4;
      ctx.globalAlpha = w.eliminated ? 0.28 : isHighlighted ? 0.92 : 0.28;
      if (w.eliminated) {
        ctx.setLineDash([4, 5]);
      }
      ctx.stroke();

      // Animated data pulse dot along highlighted/active wires
      if (isHighlighted && !w.eliminated) {
        const t = (this.time * 1.4 + w.asmIndex * 0.17) % 1;
        const u = 1 - t;
        const px =
          u * u * u * x1 +
          3 * u * u * t * midX +
          3 * u * t * t * midX +
          t * t * t * x2;
        const py =
          u * u * u * y1 +
          3 * u * u * t * y1 +
          3 * u * t * t * y2 +
          t * t * t * y2;
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = stroke;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  public dispose(): void {
    window.removeEventListener('resize', this.onResizeBound);
  }
}
