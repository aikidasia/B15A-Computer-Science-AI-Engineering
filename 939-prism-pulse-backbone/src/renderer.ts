import { RAINBOW_SPECTRUM } from './concepts';
import {
  CityFirework,
  CityNode,
  DataPulse,
  FiberControlPoint,
  FloatingCallout,
  LeakParticle,
  PhysicsSnapshot,
  PrismState,
  RepeaterState,
} from './types';

export interface RenderAssets {
  bgMap: HTMLImageElement;
  prism: HTMLImageElement;
  repeater: HTMLImageElement;
  city: HTMLImageElement;
}

export interface RenderContextState {
  time: number;
  width: number;
  height: number;
  physics: PhysicsSnapshot;
  controlPoints: FiberControlPoint[];
  cities: CityNode[];
  prism: PrismState;
  repeater: RepeaterState;
  channels: number;
  pulses: DataPulse[];
  leakParticles: LeakParticle[];
  fireworks: CityFirework[];
  callouts: FloatingCallout[];
  draggingId: string | null;
  hoveredId: string | null;
  isPlaying: boolean;
}

export function loadRenderAssets(): RenderAssets {
  const load = (src: string) => {
    const img = new Image();
    img.src = src;
    return img;
  };
  return {
    bgMap: load('assets/bg_ocean_map.png'),
    prism: load('assets/prism.png'),
    repeater: load('assets/repeater.png'),
    city: load('assets/city_node.png'),
  };
}

export class OpticsRenderer {
  private assets: RenderAssets;

  constructor(assets: RenderAssets) {
    this.assets = assets;
  }

  render(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
    const { width, height, physics, time } = state;

    ctx.save();
    // 1. Deep obsidian ocean backdrop
    this.drawBackdrop(ctx, width, height, time);

    // 2. Transmitter multi-color laser beams -> Prism -> MUX
    this.drawTransmitterBeams(ctx, state);

    // 3. Main Transoceanic Glass Fiber (Cladding + Core + Bouncing TIR Rays)
    this.drawGlassFiber(ctx, state);

    // 4. Demultiplexer split fan -> Destination Coastal Cities
    this.drawDemuxBeams(ctx, state);

    // 5. Transoceanic Optical Repeater
    this.drawRepeater(ctx, state);

    // 6. Draggable Wavelength Filter Prism & Target Ring
    this.drawPrism(ctx, state);

    // 7. Draggable Cable Buoy Control Points
    this.drawControlPoints(ctx, state);

    // 8. Coastal Cities (TX & RX Hubs)
    this.drawCities(ctx, state);

    // 9. Data Burst Pulses, Leakage Particles & City Fireworks
    this.drawDataPulses(ctx, state);
    this.drawParticles(ctx, state);
    this.drawCallouts(ctx, state);

    // 10. Live TIR Angle Microscope Inset (when playing and viewport has room)
    if (state.isPlaying && width >= 540 && height >= 430) {
      this.drawTirMicroscope(ctx, width, height, physics, time);
    }

    ctx.restore();
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, time: number): void {
    ctx.fillStyle = '#040914';
    ctx.fillRect(0, 0, w, h);

    const img = this.assets.bgMap;
    if (img.complete && img.naturalWidth > 0) {
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (w - dw) * 0.5;
      const dy = (h - dh) * 0.5;
      ctx.globalAlpha = 0.86;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.globalAlpha = 1;
    }

    // Subtle dark-glass vignette so glowing rainbow lasers stand out vividly
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.2, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(5, 14, 30, 0.14)');
    vig.addColorStop(1, 'rgba(3, 7, 16, 0.72)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Gentle ocean bathymetric pulse rings in the center
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.05)';
    ctx.lineWidth = 1;
    const rBase = ((time * 24) % 180) + 60;
    ctx.beginPath();
    ctx.arc(w * 0.52, h * 0.48, rBase, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawTransmitterBeams(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
    const { width, height, controlPoints, prism, channels, time } = state;
    const txPt = controlPoints[0];
    const muxPt = controlPoints[1];
    if (!txPt || !muxPt) return;

    const txX = txPt.nx * width;
    const txY = txPt.ny * height;
    const prismX = prism.nx * width;
    const prismY = prism.ny * height;
    const muxX = muxPt.nx * width;
    const muxY = muxPt.ny * height;

    const visibleColors = channels === 1 ? [RAINBOW_SPECTRUM[4]] : RAINBOW_SPECTRUM.slice(0, channels >= 16 ? 7 : 5);
    const spread = Math.min(54, height * 0.085);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    visibleColors.forEach((color, idx) => {
      const frac = visibleColors.length === 1 ? 0 : idx / (visibleColors.length - 1) - 0.5;
      const startY = txY + frac * spread;
      const hitY = prismY + frac * (spread * 0.35);

      // Beam from TX city to Prism
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.moveTo(txX, startY);
      ctx.lineTo(prismX, hitY);
      ctx.stroke();

      // Glow halo
      ctx.lineWidth = 7;
      ctx.globalAlpha = 0.2;
      ctx.stroke();

      // Refracted beam exiting Prism toward MUX (if misaligned, beam fans away!)
      ctx.globalAlpha = prism.aligned ? 0.85 : 0.42;
      ctx.lineWidth = prism.aligned ? 2.4 : 2.0;
      ctx.beginPath();
      ctx.moveTo(prismX, hitY);
      if (prism.aligned) {
        ctx.lineTo(muxX, muxY);
      } else {
        // Dispersed misaligned rainbow rays miss the fiber core
        const missX = prismX + Math.min(110, width * 0.12);
        const missY = hitY + frac * 68 + Math.sin(time * 2 + idx) * 4;
        ctx.lineTo(missX, missY);
      }
      ctx.stroke();
    });

    ctx.restore();
  }

  private drawGlassFiber(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
    const { physics, channels, time } = state;
    const spline = physics.spline;
    if (spline.length < 2) return;

    const claddingWidth = 22 + (physics.nCladding - 1.25) * 14;
    const coreWidth = 10 + (physics.nCore - 1.3) * 12;

    const tracePath = () => {
      ctx.beginPath();
      ctx.moveTo(spline[0].x, spline[0].y);
      for (let i = 1; i < spline.length; i++) {
        ctx.lineTo(spline[i].x, spline[i].y);
      }
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer ocean ambient glow
    tracePath();
    ctx.strokeStyle = physics.tirActive
      ? 'rgba(56, 232, 255, 0.14)'
      : 'rgba(255, 93, 115, 0.16)';
    ctx.lineWidth = claddingWidth + 16;
    ctx.stroke();

    // Cladding glass sheath (outer translucent layer)
    tracePath();
    ctx.strokeStyle = 'rgba(110, 175, 255, 0.26)';
    ctx.lineWidth = claddingWidth;
    ctx.stroke();

    // Cladding glass outer border highlights
    tracePath();
    ctx.strokeStyle = 'rgba(170, 226, 255, 0.45)';
    ctx.lineWidth = claddingWidth;
    ctx.globalAlpha = 0.22;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Inner Core glass channel
    tracePath();
    ctx.strokeStyle = physics.tirActive
      ? 'rgba(18, 54, 96, 0.85)'
      : 'rgba(65, 20, 36, 0.78)';
    ctx.lineWidth = coreWidth;
    ctx.stroke();

    // Specular glass center sheen
    tracePath();
    ctx.strokeStyle = 'rgba(210, 245, 255, 0.35)';
    ctx.lineWidth = Math.max(2, coreWidth * 0.25);
    ctx.stroke();

    // Live bouncing zig-zag laser rays inside the glass core!
    const bounceHalfAmp = Math.max(3.5, coreWidth * 0.44);
    const visibleRays = channels === 1 ? 1 : channels >= 64 ? 5 : 3;
    ctx.globalCompositeOperation = 'lighter';

    for (let r = 0; r < visibleRays; r++) {
      const color =
        visibleRays === 1
          ? '#38e8ff'
          : RAINBOW_SPECTRUM[Math.floor((r / visibleRays) * RAINBOW_SPECTRUM.length)];
      const phaseOffset = r * 1.15 - time * 5.2;

      ctx.strokeStyle = color;
      ctx.lineWidth = visibleRays === 1 ? 2.4 : 1.7;
      ctx.globalAlpha = physics.tirActive ? 0.65 * Math.max(0.25, physics.prismEfficiency) : 0.22;

      ctx.beginPath();
      let started = false;
      const maxIndex = physics.tirActive ? spline.length : Math.min(spline.length, 16);
      for (let i = 0; i < maxIndex; i++) {
        const s = spline[i];
        // Zig-zag triangle wave for crisp optical reflection bounces
        const freq = 0.48;
        const tri = (2 / Math.PI) * Math.asin(Math.sin(i * freq + phaseOffset));
        const offset = tri * bounceHalfAmp;
        const bx = s.x + s.nx * offset;
        const by = s.y + s.ny * offset;
        if (!started) {
          ctx.moveTo(bx, by);
          started = true;
        } else {
          ctx.lineTo(bx, by);
        }
      }
      ctx.stroke();
    }

    // If TIR is broken (n_core <= n_cladding), draw refracted rays leaking out near the start!
    if (!physics.tirActive && spline.length > 10) {
      for (let i = 3; i < 18; i += 3) {
        const s = spline[i];
        const side = i % 2 === 0 ? 1 : -1;
        const rayLen = 48 + Math.sin(time * 6 + i) * 10;
        const ex = s.x + (s.nx * side * 0.8 + s.tx * 0.6) * rayLen;
        const ey = s.y + (s.ny * side * 0.8 + s.ty * 0.6) * rayLen;

        const grad = ctx.createLinearGradient(s.x, s.y, ex, ey);
        grad.addColorStop(0, 'rgba(255, 93, 115, 0.9)');
        grad.addColorStop(1, 'rgba(255, 93, 115, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.4;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    }

    // Draw Bend Loss escaping rays & floating warning pills
    for (const leak of physics.leakPoints) {
      const rayCount = 4;
      for (let k = 0; k < rayCount; k++) {
        const spreadAngle = (k - (rayCount - 1) / 2) * 0.16;
        const cos = Math.cos(spreadAngle);
        const sin = Math.sin(spreadAngle);
        const dx = leak.dirX * cos - leak.dirY * sin;
        const dy = leak.dirX * sin + leak.dirY * cos;
        const len = (36 + leak.severity * 42) + Math.sin(time * 8 + k) * 6;
        const ex = leak.x + dx * len;
        const ey = leak.y + dy * len;

        const grad = ctx.createLinearGradient(leak.x, leak.y, ex, ey);
        grad.addColorStop(0, RAINBOW_SPECTRUM[k % RAINBOW_SPECTRUM.length]);
        grad.addColorStop(1, 'rgba(255, 93, 115, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(leak.x, leak.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    }

    ctx.restore();

    // Draw crisp warning pill at the worst bend leak or TIR failure
    if (!physics.tirActive && spline.length > 16) {
      const s = spline[Math.floor(spline.length * 0.28)];
      this.drawWarningTag(ctx, s.x, s.y + 42, 'TIR Lost: Raise Core n1 > n2');
    } else if (physics.leakPoints.length > 0) {
      const worst = physics.leakPoints.reduce((a, b) => (b.severity > a.severity ? b : a), physics.leakPoints[0]);
      this.drawWarningTag(ctx, worst.x, worst.y - 34, 'Tight Bend Loss! Smooth Curve');
    }
  }

  private drawWarningTag(ctx: CanvasRenderingContext2D, x: number, y: number, text: string): void {
    ctx.save();
    ctx.font = '700 12px "ChakraPetch", sans-serif';
    const w = ctx.measureText(text).width + 18;
    const h = 24;
    const rx = Math.max(12, Math.min(ctx.canvas.clientWidth - w - 12, x - w / 2));
    const ry = Math.max(76, y - h / 2);

    ctx.fillStyle = 'rgba(42, 10, 22, 0.9)';
    ctx.strokeStyle = '#ff5d73';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(rx, ry, w, h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd4dc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, rx + w / 2, ry + h / 2 + 0.5);
    ctx.restore();
  }

  private drawDemuxBeams(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
    const { width, height, controlPoints, cities, physics } = state;
    const demux = controlPoints[controlPoints.length - 1];
    if (!demux) return;

    const dx = demux.nx * width;
    const dy = demux.ny * height;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const city of cities) {
      const cx = city.nx * width;
      const cy = city.ny * height;

      // Glass branch conduit
      ctx.strokeStyle = 'rgba(110, 175, 255, 0.25)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      // Demultiplexed wavelength beam
      if (physics.tirActive && physics.signalStrength > 0.1) {
        ctx.strokeStyle = city.channelColor;
        ctx.lineWidth = 2.6 + city.litAmount * 1.8;
        ctx.globalAlpha = 0.25 + physics.signalStrength * 0.65;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.lineTo(cx, cy);
        ctx.stroke();
      }
    }

    // Demux splitter crystal diamond
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(14, 34, 66, 0.92)';
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(dx, dy - 14);
    ctx.lineTo(dx + 14, dy);
    ctx.lineTo(dx, dy + 14);
    ctx.lineTo(dx - 14, dy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 11px "SpaceMono", monospace';
    ctx.fillStyle = '#9ab8d6';
    ctx.textAlign = 'center';
    ctx.fillText('DEMUX', dx, dy + 28);

    ctx.restore();
  }

  private drawRepeater(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
    const { width, height, repeater, time } = state;
    const x = repeater.nx * width;
    const y = repeater.ny * height;
    const img = this.assets.repeater;

    ctx.save();
    // Active amplification aura
    if (repeater.active) {
      const pulseR = 38 + Math.sin(time * 5) * 5 + repeater.pulseGlow * 18;
      const grad = ctx.createRadialGradient(x, y, 8, x, y, pulseR);
      grad.addColorStop(0, 'rgba(52, 245, 168, 0.45)');
      grad.addColorStop(1, 'rgba(52, 245, 168, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, pulseR, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Subtle dashed ring showing where to route for boost
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(x, y, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const drawW = 74;
    const drawH = 37;
    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, x - drawW / 2, y - drawH / 2, drawW, drawH);
    } else {
      ctx.fillStyle = '#143055';
      ctx.strokeStyle = '#38e8ff';
      ctx.fillRect(x - 32, y - 14, 64, 28);
      ctx.strokeRect(x - 32, y - 14, 64, 28);
    }

    ctx.font = '700 11px "ChakraPetch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = repeater.active ? '#34f5a8' : '#ffd166';
    ctx.fillText(repeater.active ? 'REPEATER BOOST ON' : 'OCEAN REPEATER', x, y + 31);
    ctx.restore();
  }

  private drawPrism(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
    const { width, height, prism, time, draggingId, hoveredId } = state;
    const tx = prism.targetNx * width;
    const ty = prism.targetNy * height;
    const px = prism.nx * width;
    const py = prism.ny * height;

    ctx.save();
    // Draw target MUX focal ring if prism is not aligned
    if (!prism.aligned) {
      const pulse = 32 + Math.sin(time * 5.5) * 4;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(tx, ty, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '700 11px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#ffd166';
      ctx.textAlign = 'center';
      ctx.fillText('DROP PRISM HERE', tx, ty + pulse + 14);
    }

    // Highlight halo around prism
    const isActive = draggingId === 'prism' || hoveredId === 'prism';
    const haloR = isActive ? 44 : 36;
    const grad = ctx.createRadialGradient(px, py, 6, px, py, haloR);
    grad.addColorStop(
      0,
      prism.aligned ? 'rgba(56, 232, 255, 0.45)' : 'rgba(255, 209, 102, 0.42)'
    );
    grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, haloR, 0, Math.PI * 2);
    ctx.fill();

    const size = isActive ? 68 : 62;
    const img = this.assets.prism;
    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, px - size / 2, py - size / 2, size, size);
    } else {
      ctx.fillStyle = 'rgba(56, 232, 255, 0.4)';
      ctx.beginPath();
      ctx.arc(px, py, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = '700 11px "ChakraPetch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = prism.aligned ? '#38e8ff' : '#ffd166';
    ctx.fillText(prism.aligned ? 'WDM PRISM (LOCKED)' : 'DRAG FILTER PRISM', px, py - size / 2 - 8);
    ctx.restore();
  }

  private drawControlPoints(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
    const { width, height, controlPoints, draggingId, hoveredId, time } = state;

    ctx.save();
    for (const cp of controlPoints) {
      if (!cp.draggable) continue;
      const x = cp.nx * width;
      const y = cp.ny * height;
      const active = draggingId === cp.id || hoveredId === cp.id;
      const r = active ? 16 : 13;

      // Outer pulse ring
      ctx.strokeStyle = active ? '#ffffff' : 'rgba(56, 232, 255, 0.72)';
      ctx.lineWidth = active ? 2.5 : 1.8;
      ctx.beginPath();
      ctx.arc(x, y, r + 4 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
      ctx.stroke();

      // Glass buoy center
      const grad = ctx.createRadialGradient(x - 3, y - 3, 2, x, y, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.5, '#38e8ff');
      grad.addColorStop(1, '#0b2545');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      if (cp.label) {
        ctx.font = '700 11px "ChakraPetch", sans-serif';
        ctx.fillStyle = 'rgba(215, 236, 255, 0.85)';
        ctx.textAlign = 'center';
        ctx.fillText(cp.label, x, y + r + 16);
      }
    }
    ctx.restore();
  }

  private drawCities(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
    const { width, height, controlPoints, cities, time } = state;
    const img = this.assets.city;

    const citySize = Math.min(54, Math.max(34, Math.round(height * 0.082)));

    // West coast TX hub (New York)
    const tx = controlPoints[0];
    if (tx) {
      const x = tx.nx * width;
      const y = tx.ny * height;
      this.drawCitySprite(ctx, img, x, y, citySize + 2, 0.85, '#38e8ff', 'NEW YORK TX', 'Laser Hub', time, 0);
    }

    // East coast RX destination cities
    for (const city of cities) {
      const x = city.nx * width;
      const y = city.ny * height;
      const sub = city.receivedTbps > 0 ? `${city.receivedTbps.toFixed(1)} Tbps` : 'Awaiting Pulse';
      this.drawCitySprite(
        ctx,
        img,
        x,
        y,
        citySize,
        city.litAmount,
        city.channelColor,
        city.name.toUpperCase(),
        sub,
        time,
        city.pulseFlash
      );
    }
  }

  private drawCitySprite(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    x: number,
    y: number,
    size: number,
    litAmount: number,
    accentColor: string,
    title: string,
    subtitle: string,
    time: number,
    pulseFlash: number
  ): void {
    ctx.save();
    // Celebratory city light-up halo
    if (litAmount > 0.05 || pulseFlash > 0.05) {
      const r = size * (0.85 + litAmount * 0.4 + pulseFlash * 0.7);
      const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
      grad.addColorStop(0, accentColor);
      grad.addColorStop(0.45, 'rgba(56, 232, 255, 0.25)');
      grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, 0.35 + litAmount * 0.65);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }

    if (pulseFlash > 0.02) {
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = pulseFlash;
      ctx.beginPath();
      ctx.arc(x, y, size * 0.55 + (1 - pulseFlash) * 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
    } else {
      ctx.fillStyle = '#122645';
      ctx.beginPath();
      ctx.arc(x, y, size * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center beacon dot
    ctx.fillStyle = litAmount > 0.2 ? '#ffffff' : accentColor;
    ctx.beginPath();
    ctx.arc(x, y, 4 + Math.sin(time * 4) * 1, 0, Math.PI * 2);
    ctx.fill();

    // Label plate for high legibility
    ctx.font = '700 12px "ChakraPetch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 4;
    ctx.fillText(title, x, y + size / 2 + 13);

    ctx.font = '400 11px "SpaceMono", monospace';
    ctx.fillStyle = litAmount > 0.2 ? '#34f5a8' : '#9ab8d6';
    ctx.fillText(subtitle, x, y + size / 2 + 26);
    ctx.restore();
  }

  private drawDataPulses(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
    const { physics, pulses } = state;
    const spline = physics.spline;
    if (spline.length < 2 || pulses.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const p of pulses) {
      const idxFloat = Math.max(0, Math.min(spline.length - 1, p.t * (spline.length - 1)));
      const idx = Math.floor(idxFloat);
      const nextIdx = Math.min(spline.length - 1, idx + 1);
      const frac = idxFloat - idx;
      const s0 = spline[idx];
      const s1 = spline[nextIdx];
      const x = s0.x + (s1.x - s0.x) * frac;
      const y = s0.y + (s1.y - s0.y) * frac;

      // Trailing spectral streak
      const trailSteps = 8;
      for (let k = 0; k < trailSteps; k++) {
        const ti = Math.max(0, idx - k);
        const ts = spline[ti];
        const alpha = (1 - k / trailSteps) * 0.75 * p.strength;
        const color = p.colors[k % p.colors.length];
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(ts.x, ts.y, 7 + (1 - k / trailSteps) * 8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bright core photon packet
      const grad = ctx.createRadialGradient(x, y, 2, x, y, 22);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, p.colors[0] || '#38e8ff');
      grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
      ctx.globalAlpha = Math.max(0.25, p.strength);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const pt of state.leakParticles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = a * 0.85;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const fw of state.fireworks) {
      const a = Math.max(0, fw.life / fw.maxLife);
      ctx.fillStyle = fw.color;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(fw.x, fw.y, 3.2 * a + 1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawCallouts(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
    ctx.save();
    ctx.font = '700 15px "SpaceMono", monospace';
    ctx.textAlign = 'center';
    for (const c of state.callouts) {
      const a = Math.min(1, c.life / (c.maxLife * 0.4));
      ctx.globalAlpha = a;
      ctx.fillStyle = c.color;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      ctx.shadowBlur = 5;
      ctx.fillText(c.text, c.x, c.y);
    }
    ctx.restore();
  }

  /**
   * Compact Live TIR Angle Microscope Inset:
   * Visualizes the core-cladding glass boundary, the dashed Normal line,
   * the Critical Angle θc zone, and the live bouncing/leaking laser ray.
   */
  private drawTirMicroscope(
    ctx: CanvasRenderingContext2D,
    w: number,
    _h: number,
    physics: PhysicsSnapshot,
    time: number
  ): void {
    const boxW = 200;
    const boxH = 104;
    const x = w - boxW - 16;
    const y = 66;

    ctx.save();
    // Dark-glass card frame
    ctx.fillStyle = 'rgba(7, 16, 32, 0.86)';
    ctx.strokeStyle = physics.tirActive ? 'rgba(56, 232, 255, 0.45)' : 'rgba(255, 93, 115, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, 12);
    ctx.fill();
    ctx.stroke();

    // Header
    ctx.font = '700 10px "SpaceMono", monospace';
    ctx.fillStyle = '#9ab8d6';
    ctx.textAlign = 'left';
    ctx.fillText('GLASS WALL MICROSCOPE', x + 10, y + 16);

    // Cladding (top half) vs Core (bottom half)
    const wallY = y + 56;
    ctx.fillStyle = 'rgba(130, 175, 255, 0.14)';
    ctx.fillRect(x + 8, y + 24, boxW - 16, wallY - (y + 24));
    ctx.fillStyle = 'rgba(56, 232, 255, 0.12)';
    ctx.fillRect(x + 8, wallY, boxW - 16, y + boxH - 8 - wallY);

    // Boundary line
    ctx.strokeStyle = 'rgba(180, 235, 255, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 8, wallY);
    ctx.lineTo(x + boxW - 8, wallY);
    ctx.stroke();

    // Labels for n2 / n1
    ctx.font = '400 10px "SpaceMono", monospace';
    ctx.fillStyle = '#a78bfa';
    ctx.fillText(`Clad n2=${physics.nCladding.toFixed(2)}`, x + 12, y + 36);
    ctx.fillStyle = '#38e8ff';
    ctx.fillText(`Core n1=${physics.nCore.toFixed(2)}`, x + 12, y + boxH - 13);

    // Normal dashed line at center
    const hitX = x + boxW * 0.56;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(hitX, y + 26);
    ctx.lineTo(hitX, y + boxH - 10);
    ctx.stroke();
    ctx.setLineDash([]);

    // Incoming laser ray from bottom-left to (hitX, wallY)
    const incRad = (physics.incidenceAngleDeg * Math.PI) / 180;
    const rayLen = 46;
    const startX = hitX - Math.sin(incRad) * rayLen;
    const startY = wallY + Math.cos(incRad) * rayLen;

    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(hitX, wallY);
    ctx.stroke();

    // Reflected (TIR) or Refracted (Leak) ray
    if (physics.tirActive) {
      const endX = hitX + Math.sin(incRad) * rayLen;
      const endY = wallY + Math.cos(incRad) * rayLen;
      ctx.strokeStyle = '#34f5a8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hitX, wallY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Sparkle at bounce point
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(hitX, wallY, 2.5 + Math.sin(time * 7) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Escaping refracted ray into cladding!
      const leakX = hitX + Math.sin(incRad * 0.65) * 38;
      const leakY = wallY - Math.cos(incRad * 0.65) * 32;
      ctx.strokeStyle = '#ff5d73';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hitX, wallY);
      ctx.lineTo(leakX, leakY);
      ctx.stroke();
    }

    ctx.restore();
  }
}
