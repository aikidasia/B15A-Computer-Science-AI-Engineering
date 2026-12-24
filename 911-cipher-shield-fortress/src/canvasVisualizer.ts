import { TrafficPacket, ScreenState } from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  sparkle?: boolean;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface SlamAnim {
  x: number;
  y: number;
  elapsed: number;
  duration: number;
  spriteKey: 'banhammer' | 'gold_badge';
}

export class CanvasVisualizer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;

  private images: Record<string, HTMLImageElement> = {};
  private loaded: Record<string, boolean> = {};

  private particles: Particle[] = [];
  private ripples: Ripple[] = [];
  private slams: SlamAnim[] = [];
  private breachFlash = 0;

  private ambientDots: Array<{ x: number; y: number; speed: number; size: number; alpha: number }> = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context');
    this.ctx = ctx;

    this.loadImage('bg', 'assets/backgrounds/ops_bg.png');
    this.loadImage('shield', 'assets/sprites/shield_fortress.png');
    this.loadImage('padlock', 'assets/sprites/cracked_padlock.png');
    this.loadImage('beacon', 'assets/sprites/warning_beacon.png');
    this.loadImage('banhammer', 'assets/sprites/ip_banhammer.png');
    this.loadImage('gold_badge', 'assets/sprites/gold_badge.png');

    for (let i = 0; i < 36; i++) {
      this.ambientDots.push({
        x: Math.random(),
        y: Math.random(),
        speed: 0.015 + Math.random() * 0.035,
        size: 1.5 + Math.random() * 2.5,
        alpha: 0.15 + Math.random() * 0.35,
      });
    }

    this.resize();
  }

  private loadImage(key: string, src: string): void {
    const img = new Image();
    img.onload = () => {
      this.loaded[key] = true;
    };
    img.src = src;
    this.images[key] = img;
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(320, window.innerHeight);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  triggerShieldSuccess(): void {
    const cx = this.width * 0.52;
    const cy = this.height * 0.5;
    this.ripples.push({
      x: cx,
      y: cy,
      radius: 26,
      maxRadius: Math.min(this.width, this.height) * 0.34,
      life: 0.65,
      maxLife: 0.65,
      color: '#22d3ee',
    });
    this.spawnBurst(cx, cy, '#34d399', 18, false);
  }

  triggerBanhammer(): void {
    const cx = this.width * 0.52;
    const cy = this.height * 0.48;
    this.slams.push({
      x: cx,
      y: cy,
      elapsed: 0,
      duration: 0.85,
      spriteKey: 'banhammer',
    });
    this.ripples.push({
      x: cx,
      y: cy,
      radius: 20,
      maxRadius: Math.min(this.width, this.height) * 0.36,
      life: 0.7,
      maxLife: 0.7,
      color: '#f43f5e',
    });
    this.spawnBurst(cx, cy, '#fb7185', 28, false);
    this.spawnBurst(cx, cy, '#38bdf8', 12, false);
  }

  triggerBadgeSparkle(): void {
    const cx = this.width * 0.5;
    const cy = this.height * 0.42;
    this.slams.push({
      x: cx,
      y: cy,
      elapsed: 0,
      duration: 1.25,
      spriteKey: 'gold_badge',
    });
    this.ripples.push({
      x: cx,
      y: cy,
      radius: 28,
      maxRadius: Math.min(this.width, this.height) * 0.4,
      life: 0.9,
      maxLife: 0.9,
      color: '#fbbf24',
    });
    this.spawnBurst(cx, cy, '#fcd34d', 36, true);
  }

  triggerBreach(): void {
    this.breachFlash = 0.65;
    const cx = this.width * 0.52;
    const cy = this.height * 0.5;
    this.ripples.push({
      x: cx,
      y: cy,
      radius: 18,
      maxRadius: Math.min(this.width, this.height) * 0.42,
      life: 0.75,
      maxLife: 0.75,
      color: '#ef4444',
    });
    this.spawnBurst(cx, cy, '#ef4444', 24, false);
  }

  private spawnBurst(x: number, y: number, color: string, count: number, sparkle: boolean): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 70 + Math.random() * 190;
      const maxLife = 0.45 + Math.random() * 0.55;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: maxLife,
        maxLife,
        size: sparkle ? 3 + Math.random() * 4.5 : 2 + Math.random() * 3.5,
        color,
        sparkle,
      });
    }
  }

  update(dt: number): void {
    this.time += dt;
    if (this.breachFlash > 0) {
      this.breachFlash = Math.max(0, this.breachFlash - dt * 1.4);
    }

    for (const d of this.ambientDots) {
      d.x += d.speed * dt;
      if (d.x > 1.05) {
        d.x = -0.05;
        d.y = Math.random();
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.life -= dt;
      const t = 1 - Math.max(0, r.life / r.maxLife);
      r.radius = 20 + (r.maxRadius - 20) * (1 - Math.pow(1 - t, 3));
      if (r.life <= 0) this.ripples.splice(i, 1);
    }

    for (let i = this.slams.length - 1; i >= 0; i--) {
      const s = this.slams[i];
      s.elapsed += dt;
      if (s.elapsed >= s.duration) this.slams.splice(i, 1);
    }
  }

  render(screen: ScreenState, packets: TrafficPacket[], integrity: number, activePacketId: string | null): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Dark-indigo base fill + generated ops background image
    ctx.fillStyle = '#0b1026';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.loaded.bg) {
      const img = this.images.bg;
      const scale = Math.max(this.width / img.width, this.height / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.save();
      ctx.globalAlpha = screen === 'title' ? 0.82 : 0.45;
      ctx.drawImage(img, (this.width - dw) * 0.5, (this.height - dh) * 0.5, dw, dh);
      ctx.restore();
    }

    // 2. Subtle animated data flow lines & ambient cyber nodes
    ctx.save();
    for (const d of this.ambientDots) {
      const px = d.x * this.width;
      const py = d.y * this.height;
      ctx.fillStyle = `rgba(56, 189, 248, ${d.alpha})`;
      ctx.beginPath();
      ctx.arc(px, py, d.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (screen === 'title') {
      this.renderTitleBackdrop();
    } else {
      this.renderLiveNetworkBackground(packets, integrity, activePacketId);
    }

    // 3. Ripples
    for (const r of this.ripples) {
      const alpha = Math.max(0, r.life / r.maxLife) * 0.65;
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.sparkle) {
        ctx.translate(p.x, p.y);
        ctx.rotate(this.time * 4 + p.size);
        ctx.fillRect(-p.size, -p.size * 0.25, p.size * 2, p.size * 0.5);
        ctx.fillRect(-p.size * 0.25, -p.size, p.size * 0.5, p.size * 2);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 5. Animated Slam Sprites (Banhammer / Gold Shield Badge)
    for (const s of this.slams) {
      const img = this.images[s.spriteKey];
      if (!this.loaded[s.spriteKey] || !img) continue;
      const t = s.elapsed / s.duration;
      const alpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(s.x, s.y);
      if (s.spriteKey === 'banhammer') {
        const swing = t < 0.25 ? -0.9 + (t / 0.25) * 1.15 : 0.25 * Math.exp(-(t - 0.25) * 6);
        const scale = t < 0.25 ? 0.75 + (t / 0.25) * 0.35 : 1.05;
        ctx.rotate(swing);
        ctx.scale(scale, scale);
        ctx.drawImage(img, -64, -64, 128, 128);
      } else {
        const pop = t < 0.2 ? 0.4 + (t / 0.2) * 0.75 : 1.0 + Math.sin(t * 10) * 0.04;
        ctx.scale(pop, pop);
        ctx.drawImage(img, -68, -68, 136, 136);
      }
      ctx.restore();
    }

    // 6. Red breach flash vignette
    if (this.breachFlash > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(239, 68, 68, ${this.breachFlash * 0.28})`;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }
  }

  private renderTitleBackdrop(): void {
    const ctx = this.ctx;
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const baseR = Math.min(this.width, this.height) * 0.34;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer pulsing cyan ring
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, baseR + Math.sin(this.time * 1.8) * 6, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating dashed security radar ring
    ctx.save();
    ctx.rotate(this.time * 0.25);
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.32)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Orbiting mini threat/shield icons
    const orbitCount = 6;
    for (let i = 0; i < orbitCount; i++) {
      const ang = this.time * 0.45 + (i * Math.PI * 2) / orbitCount;
      const ox = Math.cos(ang) * baseR * 0.92;
      const oy = Math.sin(ang) * baseR * 0.92;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(34, 211, 238, 0.7)' : 'rgba(251, 191, 36, 0.7)';
      ctx.beginPath();
      ctx.arc(ox, oy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private renderLiveNetworkBackground(
    packets: TrafficPacket[],
    integrity: number,
    activePacketId: string | null
  ): void {
    const ctx = this.ctx;
    const cx = this.width * 0.5;
    const cy = this.height * 0.52;
    const shieldSize = Math.min(this.width, this.height) * 0.24;

    // Faint ambient fortress core watermark in center-back
    ctx.save();
    ctx.globalAlpha = 0.16;
    const ringColor = integrity > 50 ? '#22d3ee' : integrity > 25 ? '#fbbf24' : '#ef4444';
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, shieldSize * 0.9 + Math.sin(this.time * 2.5) * 5, 0, Math.PI * 2);
    ctx.stroke();

    if (this.loaded.shield) {
      ctx.drawImage(
        this.images.shield,
        cx - shieldSize * 0.5,
        cy - shieldSize * 0.5,
        shieldSize,
        shieldSize
      );
    }
    ctx.restore();

    // Flashing red perimeter glow if a brute-force attack is active in queue
    const hasBruteForce = packets.some((p) => p.threatType === 'bruteforce');
    if (hasBruteForce) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 10);
      ctx.save();
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.14 + pulse * 0.22})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, this.width - 8, this.height - 8);
      ctx.restore();
    }

    // Subtle network pulse arcs for active packets
    for (const pkt of packets) {
      const progress = 1 - Math.max(0, Math.min(1, pkt.timeRemaining / pkt.maxTime));
      const yRatio = 0.24 + (pkt.lane % 4) * 0.18;
      const px = this.width * (0.06 + progress * 0.88);
      const py = this.height * yRatio;
      const isSelected = pkt.id === activePacketId;

      ctx.save();
      ctx.globalAlpha = isSelected ? 0.55 : 0.24;
      const color =
        pkt.threatType === 'safe'
          ? '#34d399'
          : pkt.threatType === 'mitm'
          ? '#f59e0b'
          : pkt.threatType === 'bruteforce'
          ? '#f43f5e'
          : '#38bdf8';
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, py, isSelected ? 9 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
