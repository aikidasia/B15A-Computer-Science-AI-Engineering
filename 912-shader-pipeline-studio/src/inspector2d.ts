import type {
  StageId,
  Stage1Params,
  Stage2Params,
  Stage3Params,
  Stage4Params,
} from './types';

export interface Ray2DPoint {
  x: number;
  z: number;
}

export interface InspectorSnapshot {
  stage: StageId;
  time: number;
  wireframe: boolean;
  s1: Stage1Params;
  s2: Stage2Params;
  s3: Stage3Params;
  s4: Stage4Params;
  rayPoints: Ray2DPoint[];
  mirrorAPos: Ray2DPoint;
  mirrorBPos: Ray2DPoint;
  targetPos: Ray2DPoint;
  emitterPos: Ray2DPoint;
}

export class Inspector2D {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable for inspector');
    this.ctx = ctx;
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(120, Math.floor(rect.width * dpr));
    const h = Math.max(80, Math.floor(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  render(snap: InspectorSnapshot): void {
    this.resize();
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // Subtle dark blueprint grid
    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
    ctx.lineWidth = 1;
    const step = 20 * dpr;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    if (snap.stage === 'projection') {
      this.drawProjection(w, h, dpr, snap);
    } else if (snap.stage === 'zbuffer') {
      this.drawZBuffer(w, h, dpr, snap);
    } else if (snap.stage === 'normals') {
      this.drawNormals(w, h, dpr, snap);
    } else {
      this.drawRayTracing(w, h, dpr, snap);
    }

    ctx.restore();
  }

  private drawProjection(w: number, h: number, dpr: number, snap: InspectorSnapshot): void {
    const { ctx } = this;
    const { fov, skew, nearClip } = snap.s1;
    const fovOk = fov >= 44 && fov <= 56;
    const skewOk = Math.abs(skew) <= 0.04;
    const clipOk = nearClip <= 0.65;

    // Left half: Camera Frustum
    const camX = w * 0.09;
    const camY = h * 0.54;
    const frustumLen = w * 0.36;
    const halfAngle = ((fov * 0.5) * Math.PI) / 180;
    const spread = Math.min(h * 0.42, Math.tan(halfAngle) * frustumLen * 0.62);

    ctx.strokeStyle = fovOk ? '#10b981' : '#f59e0b';
    ctx.lineWidth = 1.6 * dpr;
    ctx.beginPath();
    ctx.moveTo(camX, camY);
    ctx.lineTo(camX + frustumLen, camY - spread);
    ctx.lineTo(camX + frustumLen, camY + spread);
    ctx.closePath();
    ctx.fillStyle = fovOk ? 'rgba(16, 185, 129, 0.10)' : 'rgba(245, 158, 11, 0.10)';
    ctx.fill();
    ctx.stroke();

    // Near clip line
    const nearFrac = Math.min(0.88, Math.max(0.12, (nearClip - 0.1) / 4.1));
    const nearX = camX + frustumLen * nearFrac;
    const nearHalfH = spread * nearFrac;
    ctx.strokeStyle = clipOk ? '#22d3ee' : '#f43f5e';
    ctx.lineWidth = 2.2 * dpr;
    ctx.beginPath();
    ctx.moveTo(nearX, camY - nearHalfH - 6 * dpr);
    ctx.lineTo(nearX, camY + nearHalfH + 6 * dpr);
    ctx.stroke();

    // Camera dot
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(camX, camY, 4 * dpr, 0, Math.PI * 2);
    ctx.fill();

    // Right half: Projected 2D Viewport Triangle Preview
    const vpX = w * 0.55;
    const vpY = h * 0.16;
    const vpW = w * 0.39;
    const vpH = h * 0.72;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.2 * dpr;
    ctx.strokeRect(vpX, vpY, vpW, vpH);

    // Projected spire triangle
    const cx = vpX + vpW * 0.5;
    const cy = vpY + vpH * 0.55;
    const scale = Math.max(0.45, Math.min(1.2, 50 / Math.max(25, fov)));
    const topX = cx + skew * vpW * 0.65;
    const topY = cy - vpH * 0.36 * scale;
    const leftX = cx - vpW * 0.25 * scale;
    const rightX = cx + vpW * 0.25 * scale;
    const baseY = cy + vpH * 0.26 * scale;

    ctx.strokeStyle = skewOk && clipOk && fovOk ? '#10b981' : '#22d3ee';
    ctx.fillStyle = snap.wireframe ? 'rgba(34, 211, 238, 0.08)' : 'rgba(34, 211, 238, 0.24)';
    ctx.lineWidth = 1.8 * dpr;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(rightX, baseY);
    ctx.lineTo(leftX, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vertex dots
    for (const [vx, vy] of [[topX, topY], [rightX, baseY], [leftX, baseY]]) {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(vx, vy, 3.2 * dpr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = `${10 * dpr}px "Space Mono", monospace`;
    ctx.fillText(`FOV ${Math.round(fov)}°`, 10 * dpr, 15 * dpr);
    ctx.fillStyle = clipOk ? '#22d3ee' : '#f43f5e';
    ctx.fillText(`CLIP ${nearClip.toFixed(2)}m`, 10 * dpr, h - 8 * dpr);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('2D VIEWPORT (X,Y)', vpX, vpY - 4 * dpr);
  }

  private drawZBuffer(w: number, h: number, dpr: number, snap: InspectorSnapshot): void {
    const { ctx } = this;
    const { backZ, midZ, frontZ, precisionBits } = snap.s2;

    ctx.fillStyle = '#94a3b8';
    ctx.font = `${10 * dpr}px "Space Mono", monospace`;
    ctx.fillText(`Z-BUFFER CROSS-SECTION (${precisionBits}-BIT)`, 10 * dpr, 15 * dpr);

    // Axis line (Far -> Near)
    const axisY = h * 0.58;
    const x0 = w * 0.12;
    const x1 = w * 0.88;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1.5 * dpr;
    ctx.beginPath();
    ctx.moveTo(x0, axisY);
    ctx.lineTo(x1, axisY);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.fillText('FAR (-Z)', x0, h - 8 * dpr);
    ctx.fillText('CAMERA (+Z)', x1 - 68 * dpr, h - 8 * dpr);

    // Draw quantization ticks based on precisionBits
    const ticks = precisionBits === 8 ? 8 : precisionBits === 16 ? 16 : 32;
    ctx.strokeStyle = precisionBits === 24 ? 'rgba(16, 185, 129, 0.35)' : 'rgba(245, 158, 11, 0.32)';
    for (let i = 0; i <= ticks; i++) {
      const tx = x0 + ((x1 - x0) * i) / ticks;
      ctx.beginPath();
      ctx.moveTo(tx, axisY - 4 * dpr);
      ctx.lineTo(tx, axisY + 4 * dpr);
      ctx.stroke();
    }

    const toX = (z: number) => x0 + ((z + 0.32) / 0.64) * (x1 - x0);
    const layers = [
      { label: 'BACK', z: backZ, color: '#38bdf8', hOff: -34 * dpr },
      { label: 'MID', z: midZ, color: '#f59e0b', hOff: -24 * dpr },
      { label: 'FRONT', z: frontZ, color: '#10b981', hOff: -14 * dpr },
    ];

    // Check overlaps
    const gap1 = midZ - backZ;
    const gap2 = frontZ - midZ;
    const conflict = gap1 < 0.08 || gap2 < 0.08;

    for (const l of layers) {
      const lx = toX(l.z);
      ctx.strokeStyle = l.color;
      ctx.lineWidth = 3 * dpr;
      ctx.beginPath();
      ctx.moveTo(lx, axisY + l.hOff);
      ctx.lineTo(lx, axisY + 18 * dpr);
      ctx.stroke();

      ctx.fillStyle = l.color;
      ctx.fillText(l.label, lx - 14 * dpr, axisY + l.hOff - 5 * dpr);
    }

    ctx.fillStyle = conflict ? '#f43f5e' : '#10b981';
    ctx.font = `bold ${10 * dpr}px "Space Mono", monospace`;
    ctx.textAlign = 'right';
    ctx.fillText(
      conflict ? '⚠ Z-FIGHTING!' : '✓ CLEAN DEPTH',
      w - 10 * dpr,
      15 * dpr,
    );
    ctx.textAlign = 'left';
  }

  private drawNormals(w: number, h: number, dpr: number, snap: InspectorSnapshot): void {
    const { ctx } = this;
    const { inverted } = snap.s3;
    const invertedCount = inverted.filter(Boolean).length;

    ctx.fillStyle = '#94a3b8';
    ctx.font = `${10 * dpr}px "Space Mono", monospace`;
    ctx.fillText('SURFACE NORMAL VECTORS (N · L)', 10 * dpr, 15 * dpr);

    // Draw hexagonal cross-section of the 6 crystal faces
    const cx = w * 0.34;
    const cy = h * 0.56;
    const r = Math.min(w * 0.19, h * 0.30);

    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 1) / 6) * Math.PI * 2 - Math.PI / 2;
      const x0 = cx + Math.cos(a0) * r;
      const y0 = cy + Math.sin(a0) * r;
      const x1 = cx + Math.cos(a1) * r;
      const y1 = cy + Math.sin(a1) * r;
      const mx = (x0 + x1) * 0.5;
      const my = (y0 + y1) * 0.5;
      const midA = (a0 + a1) * 0.5;

      const isInv = inverted[i];
      ctx.strokeStyle = isInv ? '#f43f5e' : '#10b981';
      ctx.lineWidth = 2.4 * dpr;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      // Normal arrow (outward if clean, inward if inverted)
      const dir = isInv ? -1 : 1;
      const len = 16 * dpr;
      const ax = mx + Math.cos(midA) * len * dir;
      const ay = my + Math.sin(midA) * len * dir;
      ctx.strokeStyle = isInv ? '#fb7185' : '#34d399';
      ctx.lineWidth = 1.8 * dpr;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(ax, ay);
      ctx.stroke();

      ctx.fillStyle = isInv ? '#f43f5e' : '#10b981';
      ctx.beginPath();
      ctx.arc(ax, ay, 2.5 * dpr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Right side status legend
    const rx = w * 0.62;
    ctx.fillStyle = '#f8fafc';
    ctx.font = `bold ${11 * dpr}px "Space Mono", monospace`;
    ctx.fillText(`CLEAN: ${6 - invertedCount}/6`, rx, h * 0.40);
    ctx.fillStyle = invertedCount === 0 ? '#10b981' : '#f43f5e';
    ctx.fillText(`INVERTED: ${invertedCount}`, rx, h * 0.56);
    ctx.fillStyle = '#94a3b8';
    ctx.font = `${9.5 * dpr}px "Space Mono", monospace`;
    ctx.fillText('N · L > 0 = LIT', rx, h * 0.74);
    ctx.fillText('N · L < 0 = DARK', rx, h * 0.88);
  }

  private drawRayTracing(w: number, h: number, dpr: number, snap: InspectorSnapshot): void {
    const { ctx } = this;
    const { rayPoints, mirrorAPos, mirrorBPos, targetPos, emitterPos, s4 } = snap;

    ctx.fillStyle = '#94a3b8';
    ctx.font = `${10 * dpr}px "Space Mono", monospace`;
    ctx.fillText('TOP-DOWN RAY BOUNCE (R = I - 2(I·N)N)', 10 * dpr, 15 * dpr);

    // Map studio XZ (-3.2..3.2) to canvas
    const padX = w * 0.12;
    const padY = h * 0.22;
    const mapX = (x: number) => padX + ((x + 3.0) / 6.0) * (w - padX * 2);
    const mapY = (z: number) => padY + ((z + 2.4) / 4.8) * (h - padY * 1.45);

    // Draw mirrors as angled segments
    const drawMirror = (pos: Ray2DPoint, deg: number, label: string) => {
      const rad = (deg * Math.PI) / 180;
      const half = 0.68;
      const dx = Math.cos(rad) * half;
      const dz = Math.sin(rad) * half;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.2 * dpr;
      ctx.beginPath();
      ctx.moveTo(mapX(pos.x - dx), mapY(pos.z - dz));
      ctx.lineTo(mapX(pos.x + dx), mapY(pos.z + dz));
      ctx.stroke();

      ctx.fillStyle = '#bae6fd';
      ctx.font = `${9 * dpr}px "Space Mono", monospace`;
      ctx.fillText(label, mapX(pos.x) - 8 * dpr, mapY(pos.z) - 8 * dpr);
    };

    drawMirror(mirrorAPos, s4.mirrorAAngle, 'M1');
    drawMirror(mirrorBPos, s4.mirrorBAngle, 'M2');

    // Draw Ray Path
    if (rayPoints.length >= 2) {
      const segColors = ['#22d3ee', '#f59e0b', '#10b981'];
      for (let i = 0; i < rayPoints.length - 1; i++) {
        ctx.strokeStyle = segColors[Math.min(i, segColors.length - 1)];
        ctx.lineWidth = 2.2 * dpr;
        ctx.beginPath();
        ctx.moveTo(mapX(rayPoints[i].x), mapY(rayPoints[i].z));
        ctx.lineTo(mapX(rayPoints[i + 1].x), mapY(rayPoints[i + 1].z));
        ctx.stroke();
      }
    }

    // Emitter
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(mapX(emitterPos.x), mapY(emitterPos.z), 4.5 * dpr, 0, Math.PI * 2);
    ctx.fill();

    // Crystal Target
    ctx.fillStyle = s4.rayHitsTarget ? '#10b981' : '#f43f5e';
    ctx.beginPath();
    ctx.arc(mapX(targetPos.x), mapY(targetPos.z), 6 * dpr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.2 * dpr;
    ctx.stroke();

    ctx.fillStyle = s4.rayHitsTarget ? '#10b981' : '#f59e0b';
    ctx.font = `bold ${10 * dpr}px "Space Mono", monospace`;
    ctx.fillText(
      s4.rayHitsTarget ? '✓ TARGET LOCKED' : 'AIM BOUNCE AT CORE',
      10 * dpr,
      h - 8 * dpr,
    );
  }
}
