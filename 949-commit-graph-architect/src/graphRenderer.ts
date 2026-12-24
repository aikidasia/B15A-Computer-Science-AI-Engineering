import { CommitGraphSim } from './simulation';
import { CommitNode, ConfettiParticle, FloatingToast } from './types';
import { DEV_MAP } from './data';

const COL_SPACING = 128;
const LANE_SPACING = 76;
const NODE_RADIUS = 17;

export class GraphRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sim: CommitGraphSim;

  private width = 1280;
  private height = 720;
  private dpr = 1;

  camX = 180;
  camY = 0;
  targetCamX = 180;
  targetCamY = 0;
  zoom = 1;
  targetZoom = 1;

  private isDragging = false;
  private dragMoved = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private hoveredCommitId: string | null = null;
  private animTime = 0;

  private confetti: ConfettiParticle[] = [];
  private toasts: FloatingToast[] = [];

  private resizeHandler: () => void;

  constructor(canvas: HTMLCanvasElement, sim: CommitGraphSim) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.sim = sim;

    this.resizeHandler = () => this.resize();
    window.addEventListener('resize', this.resizeHandler);
    this.resize();
    this.bindInputs();

    this.sim.on('toast', ({ commitId, text, color }) => {
      const c = this.sim.getCommit(commitId);
      if (!c) return;
      const pos = this.commitWorldPos(c);
      this.toasts.push({
        x: pos.x,
        y: pos.y - 28,
        text,
        color,
        life: 0,
        maxLife: 2.3,
      });
    });

    this.sim.on('confetti', () => this.spawnConfetti());
  }

  destroy(): void {
    window.removeEventListener('resize', this.resizeHandler);
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    // Fit nicely on narrow portrait phones
    if (this.width < 520 && this.targetZoom > 0.85) {
      this.targetZoom = 0.78;
      this.zoom = 0.78;
    }
  }

  commitWorldPos(c: CommitNode): { x: number; y: number } {
    return {
      x: c.col * COL_SPACING,
      y: c.lane * LANE_SPACING,
    };
  }

  worldToScreen(wx: number, wy: number): { x: number; y: number } {
    const cx = this.width * 0.48;
    const cy = this.height * 0.53;
    return {
      x: (wx - this.camX) * this.zoom + cx,
      y: (wy - this.camY) * this.zoom + cy,
    };
  }

  screenToWorld(sx: number, sy: number): { x: number; y: number } {
    const cx = this.width * 0.48;
    const cy = this.height * 0.53;
    return {
      x: (sx - cx) / this.zoom + this.camX,
      y: (sy - cy) / this.zoom + this.camY,
    };
  }

  focusCommit(commitId: string): void {
    const c = this.sim.getCommit(commitId);
    if (!c) return;
    const pos = this.commitWorldPos(c);
    this.targetCamX = pos.x + 40;
    this.targetCamY = pos.y;
  }

  centerOnLatest(): void {
    if (this.sim.commits.length === 0) return;
    let maxCol = 0;
    for (const c of this.sim.commits) {
      if (c.col > maxCol) maxCol = c.col;
    }
    this.targetCamX = Math.max(120, (maxCol - 1.4) * COL_SPACING);
    this.targetCamY = 0;
  }

  adjustZoom(delta: number): void {
    this.targetZoom = Math.min(1.55, Math.max(0.52, this.targetZoom + delta));
  }

  panBy(dx: number, dy: number): void {
    this.targetCamX += dx / this.zoom;
    this.targetCamY += dy / this.zoom;
  }

  spawnConfetti(): void {
    const colors = ['#22d3ee', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#38bdf8'];
    for (let i = 0; i < 95; i++) {
      const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.5;
      const speed = 220 + Math.random() * 440;
      this.confetti.push({
        x: this.width * (0.25 + Math.random() * 0.5),
        y: this.height * 0.55,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        size: 6 + Math.random() * 7,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        life: 0,
        maxLife: 2.4 + Math.random() * 1.2,
      });
    }
  }

  private hitTestCommit(sx: number, sy: number): CommitNode | null {
    const hitRadius = (NODE_RADIUS + 14) * Math.max(0.85, this.zoom);
    let closest: CommitNode | null = null;
    let bestDist = hitRadius;
    for (const c of this.sim.commits) {
      const wp = this.commitWorldPos(c);
      const sp = this.worldToScreen(wp.x, wp.y);
      const dist = Math.hypot(sp.x - sx, sp.y - sy);
      if (dist < bestDist) {
        bestDist = dist;
        closest = c;
      }
    }
    return closest;
  }

  private bindInputs(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.dragMoved = false;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.canvas.setPointerCapture(e.pointerId);
      this.canvas.classList.add('dragging');
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.isDragging) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
        this.targetCamX -= dx / this.zoom;
        this.targetCamY -= dy / this.zoom;
        this.camX = this.targetCamX;
        this.camY = this.targetCamY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      } else {
        const hit = this.hitTestCommit(e.clientX, e.clientY);
        this.hoveredCommitId = hit ? hit.id : null;
        this.canvas.style.cursor = hit ? 'pointer' : 'grab';
      }
    });

    const endDrag = (e: PointerEvent) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.canvas.classList.remove('dragging');
      if (!this.dragMoved && this.sim.screen === 'playing') {
        const hit = this.hitTestCommit(e.clientX, e.clientY);
        if (hit) {
          this.sim.selectCommit(hit.id);
        } else {
          this.sim.selectCommit(null);
        }
      }
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        this.adjustZoom(delta);
      },
      { passive: false },
    );
  }

  render(dt: number): void {
    this.animTime += dt;

    // Smooth camera lerp
    const lerp = Math.min(1, dt * 8);
    this.camX += (this.targetCamX - this.camX) * lerp;
    this.camY += (this.targetCamY - this.camY) * lerp;
    this.zoom += (this.targetZoom - this.zoom) * lerp;

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this.drawBackgroundGrid(ctx);
    this.drawMainRailGuide(ctx);
    this.drawBranchPipes(ctx);
    this.drawEnergyPulses(ctx);
    this.drawCommitNodes(ctx);
    this.drawBranchLabels(ctx);
    this.drawToasts(ctx, dt);
    this.drawConfetti(ctx, dt);

    ctx.restore();
  }

  private drawBackgroundGrid(ctx: CanvasRenderingContext2D): void {
    // Deep midnight slate gradient
    const bgGrad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.45,
      40,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.8,
    );
    bgGrad.addColorStop(0, '#101a35');
    bgGrad.addColorStop(1, '#070b16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle blueprint grid in world space
    const step = 44 * this.zoom;
    if (step > 12) {
      const origin = this.worldToScreen(0, 0);
      const offsetX = ((origin.x % step) + step) % step;
      const offsetY = ((origin.y % step) + step) % step;

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.065)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = offsetX; x < this.width; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
      }
      for (let y = offsetY; y < this.height; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
      }
      ctx.stroke();
    }
  }

  private drawMainRailGuide(ctx: CanvasRenderingContext2D): void {
    const y0 = this.worldToScreen(0, 0).y;
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.16)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.lineTo(this.width, y0);
    ctx.stroke();
    ctx.setLineDash([]);

    // Label "MAIN" on far left
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillStyle = 'rgba(34, 211, 238, 0.65)';
    ctx.fillText('MAIN RELEASE RAIL', 16, y0 - 8);
    ctx.restore();
  }

  private drawPipeCurve(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    dashed: boolean,
    thick: boolean,
  ): void {
    const midX = (x1 + x2) * 0.5;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = (thick ? 4.5 : 3) * this.zoom;
    ctx.shadowColor = color;
    ctx.shadowBlur = thick ? 14 : 9;
    if (dashed) ctx.setLineDash([7 * this.zoom, 6 * this.zoom]);

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(midX, y1, midX, y2, x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  private drawBranchPipes(ctx: CanvasRenderingContext2D): void {
    for (const c of this.sim.commits) {
      const to = this.worldToScreen(c.col * COL_SPACING, c.lane * LANE_SPACING);
      const branch = this.sim.getBranch(c.branchId);
      const color = branch?.color ?? '#22d3ee';

      for (let i = 0; i < c.parentIds.length; i++) {
        const parent = this.sim.getCommit(c.parentIds[i]);
        if (!parent) continue;
        const from = this.worldToScreen(parent.col * COL_SPACING, parent.lane * LANE_SPACING);

        // Second parent on a main commit = merge or cherry-pick curve
        const isCherryCurve = c.branchId === 'main' && i === 1 && c.isHotfix;
        const isMergeCurve = c.branchId === 'main' && i === 1 && c.isMergeCommit;
        const parentBranch = this.sim.getBranch(parent.branchId);

        const pipeColor = isCherryCurve
          ? '#fbbf24'
          : isMergeCurve
            ? parentBranch?.color ?? '#34d399'
            : color;

        this.drawPipeCurve(
          ctx,
          from.x,
          from.y,
          to.x,
          to.y,
          pipeColor,
          isCherryCurve,
          c.branchId === 'main' && i === 0,
        );
      }
    }
  }

  private drawEnergyPulses(ctx: CanvasRenderingContext2D): void {
    for (const p of this.sim.pulses) {
      const fromC = this.sim.getCommit(p.fromCommitId);
      const toC = this.sim.getCommit(p.toCommitId);
      if (!fromC || !toC) continue;
      const a = this.worldToScreen(fromC.col * COL_SPACING, fromC.lane * LANE_SPACING);
      const b = this.worldToScreen(toC.col * COL_SPACING, toC.lane * LANE_SPACING);

      const t = p.progress;
      const mt = 1 - t;
      const midX = (a.x + b.x) * 0.5;
      // Cubic bezier point
      const x = mt * mt * mt * a.x + 3 * mt * mt * t * midX + 3 * mt * t * t * midX + t * t * t * b.x;
      const y = mt * mt * mt * a.y + 3 * mt * mt * t * a.y + 3 * mt * t * t * b.y + t * t * t * b.y;

      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(x, y, 5 * this.zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawCommitNodes(ctx: CanvasRenderingContext2D): void {
    const activeTut = this.sim.getActiveTutorialStep();

    for (const c of this.sim.commits) {
      const sp = this.worldToScreen(c.col * COL_SPACING, c.lane * LANE_SPACING);
      const branch = this.sim.getBranch(c.branchId);
      const color = branch?.color ?? '#22d3ee';
      const r = NODE_RADIUS * this.zoom;
      const isSelected = this.sim.selectedCommitId === c.id;
      const isHovered = this.hoveredCommitId === c.id;

      // Tutorial highlight beacon
      const isTutorialTarget =
        activeTut &&
        activeTut.highlightBranchName &&
        branch?.name === activeTut.highlightBranchName &&
        ((activeTut.highlightAction === 'cherry_pick' && c.isHotfix && !c.cherryPickedToMain) ||
          (activeTut.highlightAction !== 'cherry_pick' && branch.headCommitId === c.id));

      if (isTutorialTarget) {
        const pulse = 1 + 0.25 * Math.sin(this.animTime * 5.5);
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5 * this.zoom;
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, r * 1.45 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Selection or hover halo
      if (isSelected || isHovered) {
        ctx.save();
        ctx.strokeStyle = isSelected ? '#ffffff' : 'rgba(255,255,255,0.55)';
        ctx.lineWidth = (isSelected ? 3 : 2) * this.zoom;
        ctx.shadowColor = color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, r + 5 * this.zoom, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Node core circle
      ctx.save();
      ctx.fillStyle = '#0c152a';
      ctx.strokeStyle = c.testStatus === 'failed' ? '#fb7185' : c.isHotfix ? '#fbbf24' : color;
      ctx.lineWidth = 3.2 * this.zoom;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Test progress spinner arc
      if (c.testStatus === 'running') {
        ctx.save();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 4 * this.zoom;
        ctx.beginPath();
        ctx.arc(
          sp.x,
          sp.y,
          r + 4 * this.zoom,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * c.testProgress,
        );
        ctx.stroke();
        ctx.restore();
      }

      // Center symbol or developer initials
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (c.testStatus === 'failed') {
        ctx.font = `700 ${Math.round(13 * this.zoom)}px "Chakra Petch", sans-serif`;
        ctx.fillStyle = '#fb7185';
        ctx.fillText('LOCK', sp.x, sp.y);
      } else if (c.isHotfix && !c.cherryPickedToMain && c.branchId !== 'main') {
        ctx.font = `700 ${Math.round(15 * this.zoom)}px "Chakra Petch", sans-serif`;
        ctx.fillStyle = '#fbbf24';
        ctx.fillText('★', sp.x, sp.y + 1);
      } else if (c.testStatus === 'passed' && c.branchId !== 'main' && branch?.pendingConflict) {
        ctx.font = `700 ${Math.round(13 * this.zoom)}px "Space Mono", monospace`;
        ctx.fillStyle = '#f472b6';
        ctx.fillText('⚡', sp.x, sp.y + 1);
      } else {
        const dev = DEV_MAP[c.developerId];
        ctx.font = `700 ${Math.round(11 * this.zoom)}px "Space Mono", monospace`;
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(dev?.initials ?? 'DV', sp.x, sp.y + 0.5);
      }
      ctx.restore();

      // Status pip at top-right of node
      if (c.branchId !== 'main') {
        const px = sp.x + r * 0.78;
        const py = sp.y - r * 0.78;
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, 6.2 * this.zoom, 0, Math.PI * 2);
        if (c.testStatus === 'passed') {
          ctx.fillStyle = '#10b981';
          ctx.fill();
          ctx.fillStyle = '#042117';
          ctx.font = `700 ${Math.round(9 * this.zoom)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✓', px, py + 0.5);
        } else if (c.testStatus === 'failed') {
          ctx.fillStyle = '#f43f5e';
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.font = `700 ${Math.round(9 * this.zoom)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', px, py + 0.5);
        }
        ctx.restore();
      }

      // Release version pill on main
      if (c.releaseTag) {
        ctx.save();
        const tagY = sp.y + r + 15 * this.zoom;
        const label = `RELEASE ${c.releaseTag}`;
        ctx.font = `700 ${Math.round(11 * this.zoom)}px "Space Mono", monospace`;
        const tw = ctx.measureText(label).width + 14 * this.zoom;
        const th = 20 * this.zoom;
        ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.5;
        this.roundRect(ctx, sp.x - tw / 2, tagY - th / 2, tw, th, 6 * this.zoom);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#a7f3d0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, sp.x, tagY + 0.5);
        ctx.restore();
      }
    }
  }

  private drawBranchLabels(ctx: CanvasRenderingContext2D): void {
    for (const b of this.sim.branches) {
      if (b.id === 'main' || b.merged) continue;
      const head = this.sim.getCommit(b.headCommitId);
      if (!head) continue;
      const sp = this.worldToScreen(head.col * COL_SPACING, head.lane * LANE_SPACING);

      const labelY = b.lane < 0 ? sp.y - 30 * this.zoom : sp.y + 30 * this.zoom;
      const badge = b.locked
        ? `🔒 ${b.name}`
        : b.isWip
          ? `WIP • ${b.name}`
          : b.pendingConflict && head.testStatus === 'passed'
            ? `⚡ ${b.name}`
            : b.name;

      ctx.save();
      ctx.font = `700 ${Math.max(10, Math.round(11.5 * this.zoom))}px "Space Mono", monospace`;
      const tw = ctx.measureText(badge).width + 14;
      const th = 22;

      ctx.fillStyle = 'rgba(10, 17, 34, 0.9)';
      ctx.strokeStyle = b.locked ? '#fb7185' : b.color;
      ctx.lineWidth = 1.4;
      this.roundRect(ctx, sp.x - tw / 2, labelY - th / 2, tw, th, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = b.locked ? '#fda4af' : '#edf4ff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badge, sp.x, labelY + 0.5);
      ctx.restore();
    }
  }

  private drawToasts(ctx: CanvasRenderingContext2D, dt: number): void {
    for (let i = this.toasts.length - 1; i >= 0; i--) {
      const t = this.toasts[i];
      t.life += dt;
      if (t.life >= t.maxLife) {
        this.toasts.splice(i, 1);
        continue;
      }
      const alpha = Math.min(1, (t.maxLife - t.life) * 1.4);
      const sp = this.worldToScreen(t.x, t.y - t.life * 22);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 13px "Chakra Petch", sans-serif';
      const tw = ctx.measureText(t.text).width + 16;
      ctx.fillStyle = 'rgba(9, 14, 28, 0.92)';
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, sp.x - tw / 2, sp.y - 12, tw, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = t.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.text, sp.x, sp.y + 0.5);
      ctx.restore();
    }
  }

  private drawConfetti(ctx: CanvasRenderingContext2D, dt: number): void {
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const p = this.confetti[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.confetti.splice(i, 1);
        continue;
      }
      p.vy += 460 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      const alpha = Math.min(1, (p.maxLife - p.life) * 1.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
