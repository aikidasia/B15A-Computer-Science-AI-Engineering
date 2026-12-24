import { computeWorkspace, evaluateLaser, RAD2DEG } from './kinematics';
import type {
  ArmConfig,
  ArmPose,
  ControlMode,
  JointAngles,
  LaserBarrier,
  Obstacle,
  SingularityInfo,
  Vec2,
  Waypoint,
} from './types';

export interface TrailPoint {
  x: number;
  y: number;
  age: number;
  stress: number; // 0 = smooth cyan, 1 = jerky amber/red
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

export interface ViewportTransform {
  cx: number;
  cy: number;
  scale: number; // pixels per world unit
  width: number;
  height: number;
  safeLeft: number;
  safeTop: number;
  safeRight: number;
  safeBottom: number;
}

export interface RenderFrameData {
  arm: ArmConfig;
  angles: JointAngles;
  pose: ArmPose;
  singularity: SingularityInfo;
  mode: ControlMode;
  elbowUp: boolean;
  showEnvelope: boolean;
  waypoints: Waypoint[];
  clearedIds: Set<string>;
  activeWaypointIndex: number;
  lockProgress: number; // 0..1
  obstacles: Obstacle[];
  lasers: LaserBarrier[];
  ikTarget: Vec2 | null;
  ikReachable: boolean;
  trail: TrailPoint[];
  particles: SparkParticle[];
  hoveredJoint: number; // -1 none, 1, 2, 3
  draggingJoint: number;
  collisionFlash: number; // 0..1
  collisionSourceId: string | null;
  timeSec: number;
  isTitleDemo: boolean;
}

export class CadRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public vt: ViewportTransform = {
    cx: 400,
    cy: 300,
    scale: 28,
    width: 800,
    height: 600,
    safeLeft: 0,
    safeTop: 0,
    safeRight: 0,
    safeBottom: 0,
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
  }

  public resize(
    width: number,
    height: number,
    insets: { left: number; top: number; right: number; bottom: number },
  ): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(width * dpr));
    this.canvas.height = Math.max(1, Math.floor(height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const usableW = Math.max(220, width - insets.left - insets.right);
    const usableH = Math.max(220, height - insets.top - insets.bottom);

    // Fit [-10.5, 10.5] world units comfortably inside usable area
    const worldSpan = 21.4;
    const scale = Math.min(usableW, usableH) / worldSpan;

    this.vt = {
      cx: insets.left + usableW / 2,
      cy: insets.top + usableH / 2,
      scale,
      width,
      height,
      safeLeft: insets.left,
      safeTop: insets.top,
      safeRight: insets.right,
      safeBottom: insets.bottom,
    };
  }

  public worldToScreen(p: Vec2): Vec2 {
    return {
      x: this.vt.cx + p.x * this.vt.scale,
      y: this.vt.cy - p.y * this.vt.scale,
    };
  }

  public screenToWorld(sx: number, sy: number): Vec2 {
    return {
      x: (sx - this.vt.cx) / this.vt.scale,
      y: -(sy - this.vt.cy) / this.vt.scale,
    };
  }

  public render(data: RenderFrameData): void {
    const { ctx, vt } = this;
    const { width, height } = vt;

    // 1. Deep charcoal-slate workshop CAD backdrop
    const bgGrad = ctx.createRadialGradient(
      vt.cx,
      vt.cy,
      vt.scale * 1.2,
      vt.cx,
      vt.cy,
      Math.max(width, height) * 0.78,
    );
    bgGrad.addColorStop(0, '#101824');
    bgGrad.addColorStop(0.55, '#0b1018');
    bgGrad.addColorStop(1, '#070a0f');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle collision red tint flash
    if (data.collisionFlash > 0.01) {
      ctx.fillStyle = `rgba(244, 63, 94, ${data.collisionFlash * 0.16})`;
      ctx.fillRect(0, 0, width, height);
    }

    // 2. Coordinate Grid & Axes
    this.drawGrid(data.timeSec);

    // 3. Workspace Envelope (toggleable)
    if (data.showEnvelope) {
      this.drawWorkspaceEnvelope(data.arm, data.singularity);
    }

    // 4. Static Obstacles / Workshop Fixtures
    this.drawObstacles(data.obstacles, data.collisionSourceId, data.collisionFlash);

    // 5. Sweeping Laser Barriers
    this.drawLasers(data.lasers, data.timeSec);

    // 6. Motion Trail
    this.drawTrail(data.trail);

    // 7. Waypoints & Target Reticles
    this.drawWaypoints(
      data.waypoints,
      data.clearedIds,
      data.activeWaypointIndex,
      data.lockProgress,
      data.timeSec,
    );

    // 8. IK Target Reticle (when in IK mode)
    if (data.mode === 'ik' && data.ikTarget && !data.isTitleDemo) {
      this.drawIKTarget(data.ikTarget, data.pose.endEffector, data.ikReachable, data.timeSec);
    }

    // 9. Articulated Linkage Protractor Arcs
    this.drawLinkageArcs(data.pose, data.angles);

    // 10. 3-Joint Robotic Arm
    this.drawRoboticArm(data);

    // 11. Singularity Warning Indicator
    if (data.singularity.isWarning && !data.isTitleDemo) {
      this.drawSingularityWarning(data.pose, data.singularity, data.timeSec);
    }

    // 12. Particles
    this.drawParticles(data.particles);
  }

  private drawGrid(timeSec: number): void {
    const { ctx, vt } = this;
    const minWX = Math.floor(-vt.cx / vt.scale) - 1;
    const maxWX = Math.ceil((vt.width - vt.cx) / vt.scale) + 1;
    const minWY = Math.floor(-(vt.height - vt.cy) / vt.scale) - 1;
    const maxWY = Math.ceil(vt.cy / vt.scale) + 1;

    // Minor 0.5-unit grid (when scale is large enough)
    if (vt.scale >= 22) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.045)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = minWX; x <= maxWX; x += 0.5) {
        if (Math.abs(x % 1) < 0.01) continue;
        const sx = vt.cx + x * vt.scale;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, vt.height);
      }
      for (let y = minWY; y <= maxWY; y += 0.5) {
        if (Math.abs(y % 1) < 0.01) continue;
        const sy = vt.cy - y * vt.scale;
        ctx.moveTo(0, sy);
        ctx.lineTo(vt.width, sy);
      }
      ctx.stroke();
    }

    // Major 1-unit grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.095)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = minWX; x <= maxWX; x += 1) {
      if (x === 0) continue;
      const sx = vt.cx + x * vt.scale;
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, vt.height);
    }
    for (let y = minWY; y <= maxWY; y += 1) {
      if (y === 0) continue;
      const sy = vt.cy - y * vt.scale;
      ctx.moveTo(0, sy);
      ctx.lineTo(vt.width, sy);
    }
    ctx.stroke();

    // Subtle radar range circles at 3, 6, 9 units
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.setLineDash([4, 6]);
    for (const r of [3, 6, 9]) {
      ctx.beginPath();
      ctx.arc(vt.cx, vt.cy, r * vt.scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle rotating radar sweep line
    const sweepAngle = (timeSec * 0.25) % (Math.PI * 2);
    const sweepR = 10.2 * vt.scale;
    const sweepGrad = ctx.createLinearGradient(
      vt.cx,
      vt.cy,
      vt.cx + Math.cos(sweepAngle) * sweepR,
      vt.cy - Math.sin(sweepAngle) * sweepR,
    );
    sweepGrad.addColorStop(0, 'rgba(34, 211, 238, 0.09)');
    sweepGrad.addColorStop(1, 'rgba(34, 211, 238, 0.0)');
    ctx.strokeStyle = sweepGrad;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(vt.cx, vt.cy);
    ctx.lineTo(
      vt.cx + Math.cos(sweepAngle) * sweepR,
      vt.cy - Math.sin(sweepAngle) * sweepR,
    );
    ctx.stroke();

    // Main X and Y axes
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, vt.cy);
    ctx.lineTo(vt.width, vt.cy);
    ctx.moveTo(vt.cx, 0);
    ctx.lineTo(vt.cx, vt.height);
    ctx.stroke();

    // Axis ticks and coordinate labels (every 2 units)
    ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.font = '700 10px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let x = -10; x <= 10; x += 2) {
      if (x === 0) continue;
      const sx = vt.cx + x * vt.scale;
      if (sx < vt.safeLeft + 16 || sx > vt.width - vt.safeRight - 16) continue;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
      ctx.moveTo(sx, vt.cy - 4);
      ctx.lineTo(sx, vt.cy + 4);
      ctx.stroke();
      ctx.fillText(`${x}`, sx, vt.cy + 6);
    }

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let y = -10; y <= 10; y += 2) {
      if (y === 0) continue;
      const sy = vt.cy - y * vt.scale;
      if (sy < vt.safeTop + 14 || sy > vt.height - vt.safeBottom - 14) continue;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
      ctx.moveTo(vt.cx - 4, sy);
      ctx.lineTo(vt.cx + 4, sy);
      ctx.stroke();
      ctx.fillText(`${y}`, vt.cx - 7, sy);
    }

    // +X / +Y CAD axis markers
    ctx.fillStyle = 'rgba(34, 211, 238, 0.72)';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('+X', Math.min(vt.width - vt.safeRight - 12, vt.cx + 10.3 * vt.scale), vt.cy - 6);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('+Y', vt.cx + 8, Math.max(vt.safeTop + 10, vt.cy - 10.3 * vt.scale));
  }

  private drawWorkspaceEnvelope(arm: ArmConfig, sing: SingularityInfo): void {
    const { ctx, vt } = this;
    const env = computeWorkspace(arm);
    const rMaxPx = env.rMax * vt.scale;
    const rMinPx = env.rMin * vt.scale;

    ctx.save();

    // Translucent reachable annulus fill
    ctx.beginPath();
    ctx.arc(vt.cx, vt.cy, rMaxPx, 0, Math.PI * 2, false);
    if (rMinPx > 2) {
      ctx.arc(vt.cx, vt.cy, rMinPx, 0, Math.PI * 2, true);
    }
    ctx.fillStyle = 'rgba(34, 211, 238, 0.055)';
    ctx.fill();

    // Outer reach ring
    ctx.strokeStyle = sing.isWarning
      ? 'rgba(245, 158, 11, 0.65)'
      : 'rgba(34, 211, 238, 0.52)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(vt.cx, vt.cy, rMaxPx, 0, Math.PI * 2);
    ctx.stroke();

    // Outer CAD radius label
    const lblAngle = -Math.PI * 0.25;
    const lx = vt.cx + Math.cos(lblAngle) * rMaxPx;
    const ly = vt.cy - Math.sin(lblAngle) * rMaxPx;
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(10, 16, 24, 0.85)';
    ctx.fillRect(lx - 42, ly - 10, 84, 18);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(lx - 42, ly - 10, 84, 18);
    ctx.fillStyle = '#67e8f9';
    ctx.font = '700 10px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Rmax ${env.rMax.toFixed(1)}`, lx, ly - 1);

    // Inner dead-zone ring (when rMin > 0)
    if (rMinPx > 4) {
      ctx.beginPath();
      ctx.arc(vt.cx, vt.cy, rMinPx, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.10)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = '#fdba74';
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`Rmin ${env.rMin.toFixed(1)}`, vt.cx, vt.cy + rMinPx + 5);
    }

    ctx.restore();
  }

  private drawObstacles(
    obstacles: Obstacle[],
    hitId: string | null,
    flash: number,
  ): void {
    const { ctx, vt } = this;
    for (const obs of obstacles) {
      const isHit = hitId === obs.id && flash > 0.05;
      ctx.save();

      if (obs.kind === 'circle') {
        const sc = this.worldToScreen({ x: obs.x, y: obs.y });
        const rPx = obs.r * vt.scale;

        // Outer hazard ring
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, rPx, 0, Math.PI * 2);
        ctx.fillStyle = isHit ? 'rgba(244, 63, 94, 0.35)' : 'rgba(30, 41, 59, 0.92)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = isHit ? '#fb7185' : '#64748b';
        ctx.stroke();

        // Inner machined bevel ring
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, Math.max(4, rPx - 5), 0, Math.PI * 2);
        ctx.strokeStyle = isHit ? '#fda4af' : 'rgba(245, 158, 11, 0.55)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.setLineDash([]);

        if (obs.label) {
          ctx.fillStyle = '#cbd5e1';
          ctx.font = '700 10px "Chakra Petch", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(obs.label, sc.x, sc.y);
        }
      } else {
        const sc = this.worldToScreen({ x: obs.x, y: obs.y });
        const wPx = obs.w * vt.scale;
        const hPx = obs.h * vt.scale;
        const x0 = sc.x - wPx / 2;
        const y0 = sc.y - hPx / 2;

        ctx.fillStyle = isHit ? 'rgba(244, 63, 94, 0.35)' : 'rgba(30, 41, 59, 0.92)';
        ctx.strokeStyle = isHit ? '#fb7185' : '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x0, y0, wPx, hPx, 5);
        ctx.fill();
        ctx.stroke();

        // Subtle CAD diagonal hatch
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x0 + 2, y0 + 2, wPx - 4, hPx - 4, 3);
        ctx.clip();
        ctx.strokeStyle = isHit
          ? 'rgba(251, 113, 133, 0.35)'
          : 'rgba(245, 158, 11, 0.18)';
        ctx.lineWidth = 1.2;
        for (let d = -hPx; d < wPx + hPx; d += 10) {
          ctx.beginPath();
          ctx.moveTo(x0 + d, y0);
          ctx.lineTo(x0 + d - hPx, y0 + hPx);
          ctx.stroke();
        }
        ctx.restore();

        // Corner bolts
        ctx.fillStyle = '#94a3b8';
        for (const [bx, by] of [
          [x0 + 6, y0 + 6],
          [x0 + wPx - 6, y0 + 6],
          [x0 + 6, y0 + hPx - 6],
          [x0 + wPx - 6, y0 + hPx - 6],
        ]) {
          ctx.beginPath();
          ctx.arc(bx, by, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }

        if (obs.label) {
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '700 10px "Chakra Petch", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(obs.label, sc.x, sc.y);
        }
      }

      ctx.restore();
    }
  }

  private drawLasers(lasers: LaserBarrier[], timeSec: number): void {
    const { ctx, vt } = this;
    for (const laser of lasers) {
      const ls = evaluateLaser(laser, timeSec);
      const s0 = this.worldToScreen(ls.origin);
      const s1 = this.worldToScreen(ls.end);

      ctx.save();

      // Sweep arc preview
      const sweepR = Math.min(laser.length * vt.scale, 1.8 * vt.scale);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.18)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(
        s0.x,
        s0.y,
        sweepR,
        -(laser.baseAngle + laser.sweepAmp),
        -(laser.baseAngle - laser.sweepAmp),
      );
      ctx.stroke();
      ctx.setLineDash([]);

      if (ls.active) {
        // Outer glow beam
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.28)';
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.stroke();

        // Mid laser beam
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.stroke();

        // Hot white core
        ctx.strokeStyle = '#fff1f2';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.stroke();
      } else {
        // Inactive / charging telegraph dashed guide
        ctx.strokeStyle =
          ls.charging > 0
            ? `rgba(251, 113, 133, ${0.25 + ls.charging * 0.55})`
            : 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = ls.charging > 0 ? 2 : 1;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Emitter housing
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = ls.active ? '#f43f5e' : '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s0.x, s0.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ls.active ? '#fb7185' : ls.charging > 0 ? '#fbbf24' : '#475569';
      ctx.beginPath();
      ctx.arc(s0.x, s0.y, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  private drawTrail(trail: TrailPoint[]): void {
    if (trail.length < 2) return;
    const { ctx } = this;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1];
      const b = trail[i];
      const alpha = Math.max(0, 1 - b.age / 2.2) * 0.55;
      if (alpha <= 0.01) continue;
      const sa = this.worldToScreen(a);
      const sb = this.worldToScreen(b);
      ctx.strokeStyle =
        b.stress > 0.55
          ? `rgba(245, 158, 11, ${alpha})`
          : `rgba(34, 211, 238, ${alpha})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sa.x, sa.y);
      ctx.lineTo(sb.x, sb.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawWaypoints(
    waypoints: Waypoint[],
    clearedIds: Set<string>,
    activeIdx: number,
    lockProgress: number,
    timeSec: number,
  ): void {
    const { ctx, vt } = this;

    waypoints.forEach((wp, idx) => {
      const sc = this.worldToScreen({ x: wp.x, y: wp.y });
      const rPx = Math.max(12, wp.radius * vt.scale);
      const isCleared = clearedIds.has(wp.id);
      const isActive = idx === activeIdx && !isCleared;

      ctx.save();

      if (isCleared) {
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, rPx * 0.72, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(52, 211, 153, 0.16)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.75)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Checkmark
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(sc.x - 5, sc.y);
        ctx.lineTo(sc.x - 1, sc.y + 4);
        ctx.lineTo(sc.x + 6, sc.y - 4);
        ctx.stroke();
      } else {
        const pulse = 1 + Math.sin(timeSec * 4.2 + idx) * 0.08;
        const ringColor = isActive ? '#22d3ee' : 'rgba(148, 163, 184, 0.45)';

        // Active outer halo
        if (isActive) {
          ctx.beginPath();
          ctx.arc(sc.x, sc.y, rPx * 1.35 * pulse, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Tolerance circle
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, rPx, 0, Math.PI * 2);
        ctx.fillStyle = isActive
          ? 'rgba(34, 211, 238, 0.12)'
          : 'rgba(148, 163, 184, 0.06)';
        ctx.fill();
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = isActive ? 2 : 1.3;
        ctx.setLineDash(isActive ? [] : [4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Crosshair ticks
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sc.x - rPx - 5, sc.y);
        ctx.lineTo(sc.x - rPx + 4, sc.y);
        ctx.moveTo(sc.x + rPx - 4, sc.y);
        ctx.lineTo(sc.x + rPx + 5, sc.y);
        ctx.moveTo(sc.x, sc.y - rPx - 5);
        ctx.lineTo(sc.x, sc.y - rPx + 4);
        ctx.moveTo(sc.x, sc.y + rPx - 4);
        ctx.lineTo(sc.x, sc.y + rPx + 5);
        ctx.stroke();

        // Center target dot
        ctx.fillStyle = isActive ? '#67e8f9' : '#94a3b8';
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, 3, 0, Math.PI * 2);
        ctx.fill();

        // Lock-on radial progress arc
        if (isActive && lockProgress > 0.01) {
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(
            sc.x,
            sc.y,
            rPx + 4,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * lockProgress,
          );
          ctx.stroke();
        }

        // Coordinate callout tag
        const coordText = `${wp.label} (${wp.x.toFixed(1)}, ${wp.y.toFixed(1)})`;
        ctx.font = '700 10px "Space Mono", monospace';
        const tw = ctx.measureText(coordText).width + 10;
        const tx = sc.x - tw / 2;
        const ty = sc.y - rPx - 24;
        ctx.fillStyle = isActive
          ? 'rgba(8, 22, 34, 0.88)'
          : 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = isActive
          ? 'rgba(34, 211, 238, 0.65)'
          : 'rgba(100, 116, 139, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(tx, ty, tw, 17, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isActive ? '#e0f2fe' : '#94a3b8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(coordText, sc.x, ty + 8.5);
      }

      ctx.restore();
    });
  }

  private drawIKTarget(
    target: Vec2,
    tip: Vec2,
    reachable: boolean,
    timeSec: number,
  ): void {
    const { ctx } = this;
    const st = this.worldToScreen(target);
    const se = this.worldToScreen(tip);

    ctx.save();
    // Dashed guidance line
    ctx.strokeStyle = reachable
      ? 'rgba(45, 212, 191, 0.45)'
      : 'rgba(244, 63, 94, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(se.x, se.y);
    ctx.lineTo(st.x, st.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating diamond reticle
    ctx.translate(st.x, st.y);
    ctx.rotate(timeSec * 1.4);
    ctx.strokeStyle = reachable ? '#2dd4bf' : '#fb7185';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(-7, -7, 14, 14);
    ctx.restore();
  }

  private drawLinkageArcs(pose: ArmPose, angles: JointAngles): void {
    const { ctx, vt } = this;
    const arcSpecs = [
      {
        joint: pose.joints[0],
        start: 0,
        delta: angles.t1,
        radius: 1.05 * vt.scale,
        color: 'rgba(34, 211, 238, 0.5)',
        label: `${Math.round(angles.t1 * RAD2DEG)}°`,
      },
      {
        joint: pose.joints[1],
        start: pose.worldAngles[0],
        delta: angles.t2,
        radius: 0.88 * vt.scale,
        color: 'rgba(45, 212, 191, 0.5)',
        label: `${Math.round(angles.t2 * RAD2DEG)}°`,
      },
      {
        joint: pose.joints[2],
        start: pose.worldAngles[1],
        delta: angles.t3,
        radius: 0.72 * vt.scale,
        color: 'rgba(245, 158, 11, 0.55)',
        label: `${Math.round(angles.t3 * RAD2DEG)}°`,
      },
    ];

    ctx.save();
    for (const spec of arcSpecs) {
      if (Math.abs(spec.delta) < 0.04) continue;
      const sc = this.worldToScreen(spec.joint);
      const a0 = -spec.start;
      const a1 = -(spec.start + spec.delta);
      const anticlockwise = spec.delta > 0;

      // Reference dashed ray
      ctx.strokeStyle = spec.color.replace('0.5', '0.22').replace('0.55', '0.22');
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(sc.x, sc.y);
      ctx.lineTo(
        sc.x + Math.cos(a0) * (spec.radius + 6),
        sc.y + Math.sin(a0) * (spec.radius + 6),
      );
      ctx.stroke();
      ctx.setLineDash([]);

      // Angle arc
      ctx.strokeStyle = spec.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sc.x, sc.y, spec.radius, a0, a1, anticlockwise);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawRoboticArm(data: RenderFrameData): void {
    const { ctx } = this;
    const { pose, hoveredJoint, draggingJoint, lockProgress, singularity } = data;
    const pts = pose.joints.map((p) => this.worldToScreen(p));

    const linkColors = [
      { glow: '#22d3ee', core: '#cffafe', width: 12 }, // L1 Cyan
      { glow: '#2dd4bf', core: '#ccfbf1', width: 10 }, // L2 Teal
      { glow: '#f59e0b', core: '#fef3c7', width: 8 },  // L3 Amber
    ];

    // Draw each mechanical link
    for (let i = 0; i < 3; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const style = linkColors[i];

      ctx.save();
      // Soft outer glow
      ctx.strokeStyle = style.glow;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = style.width + 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Dark metallic arm chassis
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = style.width + 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Glowing structural edge
      ctx.strokeStyle = style.glow;
      ctx.lineWidth = style.width - 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Inner dark channel
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(2, style.width - 5);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Bright optical conduit centerline
      ctx.strokeStyle = style.core;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.restore();
    }

    // Draw Base Pedestal at (0,0)
    const base = pts[0];
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(base.x, base.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(base.x, base.y, 21, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(base.x, base.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw Joint Hubs (Joint 1 = elbow, Joint 2 = wrist)
    const hubColors = ['#22d3ee', '#2dd4bf', '#f59e0b'];
    for (let j = 1; j <= 2; j++) {
      const p = pts[j];
      const isHot = singularity.isWarning && singularity.hotJoints.includes(j);
      const isActive = hoveredJoint === j || draggingJoint === j;
      const col = isHot ? '#f43f5e' : hubColors[j];

      ctx.save();
      if (isActive) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, j === 1 ? 11 : 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw End-Effector Precision Gripper / Probe at pts[3]
    const tip = pts[3];
    const tipAngle = -pose.worldAngles[2];
    const jawOpen = 0.34 - lockProgress * 0.22;
    const isTipActive = hoveredJoint === 3 || draggingJoint === 3;

    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(tipAngle);

    if (isTipActive) {
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
      ctx.fill();
    }

    // Gripper jaws
    ctx.strokeStyle = lockProgress > 0.05 ? '#34d399' : '#fbbf24';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(10, -4 - jawOpen * 16);
    ctx.lineTo(16, -2 - jawOpen * 8);
    ctx.moveTo(0, 4);
    ctx.lineTo(10, 4 + jawOpen * 16);
    ctx.lineTo(16, 2 + jawOpen * 8);
    ctx.stroke();

    // Probe hub
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = lockProgress > 0.05 ? '#34d399' : '#f59e0b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = lockProgress > 0.05 ? '#34d399' : '#fef3c7';
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawSingularityWarning(
    pose: ArmPose,
    sing: SingularityInfo,
    timeSec: number,
  ): void {
    const { ctx } = this;
    const pulse = 0.55 + 0.45 * Math.sin(timeSec * 10);
    const color = sing.isCritical
      ? `rgba(244, 63, 94, ${0.45 + 0.4 * pulse})`
      : `rgba(245, 158, 11, ${0.4 + 0.35 * pulse})`;

    ctx.save();
    for (const jIdx of sing.hotJoints) {
      const p = this.worldToScreen(pose.joints[jIdx]);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 16 + pulse * 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Small floating warning tag near tip
    const tip = this.worldToScreen(pose.endEffector);
    const label = sing.isCritical ? 'SINGULARITY LOCK' : 'SINGULARITY ZONE';
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    const tw = ctx.measureText(label).width + 14;
    const bx = Math.max(12, Math.min(this.vt.width - tw - 12, tip.x - tw / 2));
    const by = Math.max(60, tip.y + 20);

    ctx.fillStyle = sing.isCritical
      ? 'rgba(136, 19, 55, 0.92)'
      : 'rgba(120, 53, 15, 0.92)';
    ctx.strokeStyle = sing.isCritical ? '#fb7185' : '#fbbf24';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 18, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fffbeb';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + tw / 2, by + 9);
    ctx.restore();
  }

  private drawParticles(particles: SparkParticle[]): void {
    const { ctx } = this;
    ctx.save();
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      const sp = this.worldToScreen({ x: p.x, y: p.y });
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
