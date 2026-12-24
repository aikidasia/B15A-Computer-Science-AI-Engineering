import { getReachableNodeIds, MESH_NODES } from './simulation';
import {
  AeroMetrics,
  AiVisionMetrics,
  DroneEntity,
  GameScreen,
  HardwareMetrics,
  MeshLink,
  MeshMetrics,
  MeshNode,
  PacketPulse,
  StationId,
} from './types';

export interface TacticalRenderState {
  screen: GameScreen;
  activeStation: StationId;
  hwMetrics: HardwareMetrics;
  aeroMetrics: AeroMetrics;
  aiMetrics: AiVisionMetrics;
  meshMetrics: MeshMetrics;
  meshLinks: MeshLink[];
  selectedNodeId: string | null;
  dropoutNodeId: string | null;
  drones: DroneEntity[];
  packets: PacketPulse[];
  deliveredIds: Set<string>;
  time: number;
}

interface WindStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

export class TacticalMapView {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private mapImg = new Image();
  private droneImg = new Image();
  private mapLoaded = false;
  private droneLoaded = false;
  private width = 640;
  private height = 480;
  private dpr = 1;
  private streaks: WindStreak[] = [];
  private onNodeClick: (nodeId: string) => void;

  // Image draw rect for accurate normalized coordinate mapping
  private drawX = 0;
  private drawY = 0;
  private drawW = 640;
  private drawH = 480;

  constructor(canvas: HTMLCanvasElement, onNodeClick: (nodeId: string) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.onNodeClick = onNodeClick;

    this.mapImg.onload = () => {
      this.mapLoaded = true;
    };
    this.mapImg.src = 'assets/backgrounds/coastal_map.png';

    this.droneImg.onload = () => {
      this.droneLoaded = true;
    };
    this.droneImg.src = 'assets/sprites/rescue_drone.png';

    for (let i = 0; i < 34; i++) {
      this.streaks.push({
        x: Math.random(),
        y: Math.random(),
        len: 0.045 + Math.random() * 0.06,
        speed: 0.14 + Math.random() * 0.12,
        alpha: 0.14 + Math.random() * 0.22,
      });
    }

    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.resize();
  }

  public resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    if (!rect || rect.width < 10 || rect.height < 10) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.round(rect.width);
    this.height = Math.round(rect.height);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.computeMapRect();
  }

  private computeMapRect(): void {
    const imgAspect = 2; // 2048x1024 coastal_map.png
    const viewAspect = this.width / Math.max(1, this.height);
    if (viewAspect > imgAspect) {
      // Canvas wider than image: cover width
      this.drawW = this.width;
      this.drawH = this.width / imgAspect;
      this.drawX = 0;
      this.drawY = (this.height - this.drawH) * 0.5;
    } else {
      // Canvas taller than image: fit cleanly with slight cover
      this.drawH = this.height;
      this.drawW = this.height * imgAspect;
      this.drawX = (this.width - this.drawW) * 0.5;
      this.drawY = 0;
    }
  }

  public normToScreen(nx: number, ny: number): { x: number; y: number } {
    // Keep nodes cleanly within visible viewport padding while matching coastal_map islands
    const padX = Math.max(28, this.width * 0.06);
    const padY = Math.max(58, this.height * 0.11);
    const usableW = Math.max(120, this.width - padX * 2);
    const usableH = Math.max(120, this.height - padY * 1.75);

    const mapX = this.drawX + nx * this.drawW;
    const mapY = this.drawY + ny * this.drawH;

    // Blend gently into safe viewport bounds on narrow portrait phones
    const safeX = Math.max(padX, Math.min(this.width - padX, mapX));
    const safeY = Math.max(padY, Math.min(this.height - padY * 0.75, mapY));
    return {
      x: this.width < 520 ? padX + nx * usableW : safeX,
      y: this.width < 520 ? padY + ny * usableH : safeY,
    };
  }

  private handlePointerDown = (ev: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const px = ev.clientX - rect.left;
    const py = ev.clientY - rect.top;

    let closest: MeshNode | null = null;
    let bestDist = 34; // Generous 68px touch hit diameter
    for (const node of MESH_NODES) {
      const pos = this.normToScreen(node.x, node.y);
      const d = Math.hypot(px - pos.x, py - pos.y);
      if (d < bestDist) {
        bestDist = d;
        closest = node;
      }
    }
    if (closest) {
      this.onNodeClick(closest.id);
    }
  };

  public updateWind(dt: number): void {
    for (const s of this.streaks) {
      s.x -= s.speed * dt;
      s.y += s.speed * 0.42 * dt;
      if (s.x < -0.1) {
        s.x = 1.1;
        s.y = Math.random();
      }
      if (s.y > 1.1) {
        s.y = -0.1;
        s.x = Math.random();
      }
    }
  }

  public render(state: TacticalRenderState): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Background coastal tactical map
    ctx.fillStyle = '#06101f';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.mapLoaded) {
      ctx.drawImage(this.mapImg, this.drawX, this.drawY, this.drawW, this.drawH);
      // Subtle vignette for HUD contrast
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.2,
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.78
      );
      grad.addColorStop(0, 'rgba(6, 16, 31, 0.08)');
      grad.addColorStop(1, 'rgba(4, 10, 20, 0.55)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // 2. Subtle tactical radar grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
    ctx.lineWidth = 1;
    const gridStep = 48;
    for (let x = gridStep; x < this.width; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = gridStep; y < this.height; y += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }

    // 3. Typhoon storm low-light cloud zones over Beacon Ridge & Coral Cove
    this.drawLowLightZones(ctx, state);

    // 4. Sweeping radar arc & wind streamlines
    this.drawRadarAndWind(ctx, state);

    // 5. Station-specific live visual overlays
    if (state.screen === 'playing') {
      if (state.activeStation === 1) {
        this.drawHardwareRangeOverlay(ctx, state);
      } else if (state.activeStation === 2) {
        this.drawAeroCorridorOverlay(ctx, state);
      } else if (state.activeStation === 3) {
        this.drawAiVisionOverlay(ctx, state);
      }
    }

    // 6. Mesh links & data packets (always visible softly, prominent in Station 4 & Flight)
    this.drawMeshLinks(ctx, state);

    // 7. Nodes (Base Command, Relays, Communities)
    this.drawNodes(ctx, state);

    // 8. Autonomous Rescue Drones during flight
    if (state.screen === 'flying' || state.screen === 'gameover') {
      this.drawDrones(ctx, state);
    }

    ctx.restore();
  }

  private drawLowLightZones(ctx: CanvasRenderingContext2D, state: TacticalRenderState): void {
    const emphasize = state.activeStation === 3 && state.screen === 'playing';
    for (const node of MESH_NODES) {
      if (!node.lowLight) continue;
      const p = this.normToScreen(node.x, node.y);
      const r = Math.min(this.width, this.height) * (emphasize ? 0.17 : 0.13);
      const g = ctx.createRadialGradient(p.x, p.y, r * 0.15, p.x, p.y, r);
      g.addColorStop(0, emphasize ? 'rgba(2, 6, 20, 0.72)' : 'rgba(2, 6, 20, 0.45)');
      g.addColorStop(1, 'rgba(2, 6, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();

      if (emphasize) {
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 0.78, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  private drawRadarAndWind(ctx: CanvasRenderingContext2D, state: TacticalRenderState): void {
    const base = MESH_NODES[0];
    const bp = this.normToScreen(base.x, base.y);
    const sweepAngle = (state.time * 0.65) % (Math.PI * 2);
    const maxR = Math.max(this.width, this.height) * 0.85;

    ctx.save();
    ctx.translate(bp.x, bp.y);
    ctx.rotate(sweepAngle);
    const sweepGrad = ctx.createLinearGradient(0, 0, maxR * 0.45, 0);
    sweepGrad.addColorStop(0, 'rgba(56, 189, 248, 0.12)');
    sweepGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = sweepGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, maxR * 0.45, -0.22, 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Wind gust streamlines (NE -> SW)
    const aeroHighlight = state.activeStation === 2 && state.screen === 'playing';
    ctx.save();
    ctx.lineCap = 'round';
    for (const s of this.streaks) {
      const x1 = s.x * this.width;
      const y1 = s.y * this.height;
      const dx = -s.len * this.width;
      const dy = s.len * 0.42 * this.width;
      ctx.strokeStyle = aeroHighlight
        ? `rgba(125, 211, 252, ${Math.min(0.65, s.alpha * 1.9)})`
        : `rgba(148, 163, 184, ${s.alpha})`;
      ctx.lineWidth = aeroHighlight ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + dx, y1 + dy);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawHardwareRangeOverlay(ctx: CanvasRenderingContext2D, state: TacticalRenderState): void {
    const base = this.normToScreen(MESH_NODES[0].x, MESH_NODES[0].y);
    const ratio = Math.max(0.28, Math.min(1.15, state.hwMetrics.powerBudgetWh / 160));
    const maxDist = Math.hypot(this.width * 0.72, this.height * 0.38);
    const r = maxDist * ratio;

    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = state.hwMetrics.passed
      ? 'rgba(52, 211, 153, 0.75)'
      : 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(base.x, base.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = state.hwMetrics.passed
      ? 'rgba(52, 211, 153, 0.05)'
      : 'rgba(251, 191, 36, 0.05)';
    ctx.fill();
    ctx.restore();
  }

  private drawAeroCorridorOverlay(ctx: CanvasRenderingContext2D, state: TacticalRenderState): void {
    const base = this.normToScreen(MESH_NODES[0].x, MESH_NODES[0].y);
    const wobble = (100 - state.aeroMetrics.flightStability) * 0.25;

    ctx.save();
    ctx.strokeStyle = state.aeroMetrics.passed
      ? 'rgba(52, 211, 153, 0.65)'
      : 'rgba(251, 191, 36, 0.7)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 6]);

    for (const node of MESH_NODES) {
      if (node.kind !== 'community') continue;
      const target = this.normToScreen(node.x, node.y);
      const midX = (base.x + target.x) * 0.5;
      const midY =
        (base.y + target.y) * 0.5 + Math.sin(state.time * 4.5 + node.x * 8) * wobble;
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.quadraticCurveTo(midX, midY, target.x, target.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawAiVisionOverlay(ctx: CanvasRenderingContext2D, state: TacticalRenderState): void {
    ctx.save();
    for (const node of MESH_NODES) {
      if (node.kind !== 'community') continue;
      const p = this.normToScreen(node.x, node.y);
      const acc = node.lowLight
        ? state.aiMetrics.lowLightAccuracy
        : state.aiMetrics.daylightAccuracy;
      const ok = acc >= 85;
      const box = 24;

      ctx.strokeStyle = ok ? '#34d399' : '#fbbf24';
      ctx.lineWidth = 2;
      // Corner brackets
      const c = 8;
      ctx.beginPath();
      ctx.moveTo(p.x - box, p.y - box + c);
      ctx.lineTo(p.x - box, p.y - box);
      ctx.lineTo(p.x - box + c, p.y - box);
      ctx.moveTo(p.x + box - c, p.y - box);
      ctx.lineTo(p.x + box, p.y - box);
      ctx.lineTo(p.x + box, p.y - box + c);
      ctx.moveTo(p.x - box, p.y + box - c);
      ctx.lineTo(p.x - box, p.y + box);
      ctx.lineTo(p.x - box + c, p.y + box);
      ctx.moveTo(p.x + box - c, p.y + box);
      ctx.lineTo(p.x + box, p.y + box);
      ctx.lineTo(p.x + box, p.y + box - c);
      ctx.stroke();

      // Confidence badge above box
      ctx.font = '700 11px "Space Mono", monospace';
      const tag = `${node.lowLight ? 'LOW-LIGHT' : 'DAY'} ${acc}%`;
      const tw = ctx.measureText(tag).width + 10;
      ctx.fillStyle = 'rgba(7, 16, 29, 0.9)';
      ctx.fillRect(p.x - tw * 0.5, p.y - box - 20, tw, 16);
      ctx.fillStyle = ok ? '#34d399' : '#fbbf24';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, p.x, p.y - box - 12);
    }
    ctx.restore();
  }

  private drawMeshLinks(ctx: CanvasRenderingContext2D, state: TacticalRenderState): void {
    const prominent =
      (state.screen === 'playing' && state.activeStation === 4) ||
      state.screen === 'flying' ||
      state.screen === 'gameover';
    const reachable = getReachableNodeIds(state.meshLinks, state.dropoutNodeId);
    const nodeMap = new Map(MESH_NODES.map((n) => [n.id, n]));

    ctx.save();
    for (const link of state.meshLinks) {
      const a = nodeMap.get(link.a);
      const b = nodeMap.get(link.b);
      if (!a || !b) continue;
      const pa = this.normToScreen(a.x, a.y);
      const pb = this.normToScreen(b.x, b.y);

      const broken = link.a === state.dropoutNodeId || link.b === state.dropoutNodeId;
      const active = !broken && reachable.has(link.a) && reachable.has(link.b);

      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      if (broken) {
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
        ctx.lineWidth = 2;
      } else if (active) {
        ctx.setLineDash([]);
        ctx.strokeStyle = prominent
          ? 'rgba(52, 211, 153, 0.75)'
          : 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = prominent ? 2.6 : 1.4;
      } else {
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
        ctx.lineWidth = 2;
      }
      ctx.stroke();

      // Subtle animated packet dot along active links during Station 4
      if (prominent && active && state.screen === 'playing') {
        const t = (state.time * 0.45 + (a.x + b.y)) % 1;
        const px = pa.x + (pb.x - pa.x) * t;
        const py = pa.y + (pb.y - pa.y) * t;
        ctx.fillStyle = '#6ee7b7';
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Active flight telemetry packets
    for (const pkt of state.packets) {
      const a = nodeMap.get(pkt.fromId);
      const b = nodeMap.get(pkt.toId);
      if (!a || !b) continue;
      const pa = this.normToScreen(a.x, a.y);
      const pb = this.normToScreen(b.x, b.y);
      const px = pa.x + (pb.x - pa.x) * pkt.t;
      const py = pa.y + (pb.y - pa.y) * pkt.t;
      ctx.fillStyle = pkt.color;
      ctx.shadowColor = pkt.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  private drawNodes(ctx: CanvasRenderingContext2D, state: TacticalRenderState): void {
    const reachable = getReachableNodeIds(state.meshLinks, state.dropoutNodeId);
    const inMeshStation = state.screen === 'playing' && state.activeStation === 4;

    ctx.save();
    for (const node of MESH_NODES) {
      const p = this.normToScreen(node.x, node.y);
      const isDropout = node.id === state.dropoutNodeId;
      const isSelected = node.id === state.selectedNodeId;
      const isDelivered = state.deliveredIds.has(node.id);
      const isConnected = reachable.has(node.id);

      let color = '#38bdf8';
      let radius = 10;
      if (node.kind === 'base') {
        color = '#38bdf8';
        radius = 12;
      } else if (node.kind === 'relay') {
        color = isDropout ? '#fb7185' : isConnected ? '#34d399' : '#94a3b8';
        radius = 9;
      } else {
        color = isDelivered ? '#34d399' : isConnected || !inMeshStation ? '#fbbf24' : '#fb7185';
        radius = 11;
      }

      // Pulsing outer ring
      const pulse = 1 + Math.sin(state.time * 3.5 + node.x * 10) * 0.22;
      ctx.strokeStyle = isSelected ? '#ffffff' : color;
      ctx.globalAlpha = isSelected ? 0.95 : 0.45;
      ctx.lineWidth = isSelected ? 3 : 1.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (radius + 6) * (isSelected ? 1.15 : pulse), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Core node disc
      ctx.fillStyle = '#07101d';
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner glyph
      ctx.fillStyle = color;
      if (node.kind === 'base') {
        ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
      } else if (node.kind === 'community') {
        // Medical cross or beacon dot
        ctx.fillRect(p.x - 5, p.y - 1.5, 10, 3);
        ctx.fillRect(p.x - 1.5, p.y - 5, 3, 10);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // High-contrast label plate below node
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      const label = isDropout
        ? `${node.label} (OFFLINE)`
        : isDelivered
        ? `${node.label} ✓`
        : node.label;
      const tw = ctx.measureText(label).width + 12;
      const ly = p.y + radius + 14;
      ctx.fillStyle = 'rgba(6, 14, 26, 0.88)';
      ctx.beginPath();
      ctx.roundRect(p.x - tw * 0.5, ly - 9, tw, 18, 4);
      ctx.fill();
      ctx.strokeStyle = isDropout ? 'rgba(251, 113, 133, 0.6)' : 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = isDropout ? '#fda4af' : isDelivered ? '#6ee7b7' : '#f1f5f9';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, p.x, ly);
    }
    ctx.restore();
  }

  private drawDrones(ctx: CanvasRenderingContext2D, state: TacticalRenderState): void {
    ctx.save();
    for (const d of state.drones) {
      const p = this.normToScreen(d.x, d.y);

      // CNN Scan Cone during scanning phase
      if (d.phase === 'scanning') {
        ctx.save();
        ctx.translate(p.x, p.y);
        const sweep = Math.sin(state.time * 9) * 0.35;
        ctx.rotate(d.angle + sweep);
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 52, -0.5, 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Delivery ring pulse
      if (d.phase === 'delivering') {
        const ringR = 14 + ((state.time * 40) % 28);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw rescue drone sprite (faces upward at angle 0, so rotate by angle + PI/2)
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(d.angle + Math.PI / 2);
      const size = this.width < 520 ? 34 : 42;
      if (this.droneLoaded) {
        ctx.shadowColor = 'rgba(56, 189, 248, 0.6)';
        ctx.shadowBlur = 10;
        ctx.drawImage(this.droneImg, -size * 0.5, -size * 0.5, size, size);
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(12, 10);
        ctx.lineTo(0, 5);
        ctx.lineTo(-12, 10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}
