import { AeroMetrics, Point2D } from '../types';

export interface StreamlineNode {
  x: number;
  y: number;
  turbulence: number; // 0 = cyan laminar, 1 = crimson turbulent
  speedFactor: number; // >1 over curved top of wing (Bernoulli acceleration)
}

export interface Streamline {
  baseYNorm: number; // -1..1 vertical lane in tunnel
  nodes: StreamlineNode[];
}

export interface VortexEddy {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  spin: number;
  life: number;
  maxLife: number;
  intensity: number;
}

export interface SmokeBounds {
  leftX: number;
  rightX: number;
  centerX: number;
  centerY: number;
  halfHeight: number;
  bodyScale: number;
}

export class SmokeSystem {
  public streamlines: Streamline[] = [];
  public eddies: VortexEddy[] = [];
  public flowPhase = 0;
  private spawnAccum = 0;
  private rngState = 1337;

  private readonly lineCount = 17;
  private readonly samplesPerLine = 54;

  constructor() {
    for (let i = 0; i < this.lineCount; i++) {
      const t = i / (this.lineCount - 1);
      const baseYNorm = -0.86 + t * 1.72;
      const nodes: StreamlineNode[] = [];
      for (let s = 0; s < this.samplesPerLine; s++) {
        nodes.push({ x: 0, y: 0, turbulence: 0, speedFactor: 1 });
      }
      this.streamlines.push({ baseYNorm, nodes });
    }
  }

  private rand(): number {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 0xffffffff;
  }

  public reset(): void {
    this.eddies = [];
    this.flowPhase = 0;
    this.spawnAccum = 0;
  }

  /**
   * Computes vertical envelope (topY, bottomY) of the rotated body at a given world X.
   */
  private buildBodyEnvelope(
    worldPolygon: Point2D[],
    leftX: number,
    rightX: number
  ): { minX: number; maxX: number; topAt: (wx: number) => number; botAt: (wx: number) => number; hasAt: (wx: number) => boolean } {
    const bins = 64;
    const topArr = new Float32Array(bins).fill(1e9);
    const botArr = new Float32Array(bins).fill(-1e9);
    const hasArr = new Uint8Array(bins);

    let minX = 1e9;
    let maxX = -1e9;
    for (const p of worldPolygon) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
    }

    const span = Math.max(1, rightX - leftX);
    const n = worldPolygon.length;
    for (let i = 0; i < n; i++) {
      const a = worldPolygon[i];
      const b = worldPolygon[(i + 1) % n];
      const steps = 4;
      for (let s = 0; s <= steps; s++) {
        const f = s / steps;
        const px = a.x + (b.x - a.x) * f;
        const py = a.y + (b.y - a.y) * f;
        const idx = Math.max(0, Math.min(bins - 1, Math.floor(((px - leftX) / span) * (bins - 1))));
        if (py < topArr[idx]) topArr[idx] = py;
        if (py > botArr[idx]) botArr[idx] = py;
        hasArr[idx] = 1;
      }
    }

    return {
      minX,
      maxX,
      hasAt: (wx: number) => {
        const idx = Math.max(0, Math.min(bins - 1, Math.floor(((wx - leftX) / span) * (bins - 1))));
        return hasArr[idx] === 1;
      },
      topAt: (wx: number) => {
        const idx = Math.max(0, Math.min(bins - 1, Math.floor(((wx - leftX) / span) * (bins - 1))));
        return topArr[idx];
      },
      botAt: (wx: number) => {
        const idx = Math.max(0, Math.min(bins - 1, Math.floor(((wx - leftX) / span) * (bins - 1))));
        return botArr[idx];
      },
    };
  }

  public update(
    dt: number,
    bounds: SmokeBounds,
    worldPolygon: Point2D[],
    metrics: AeroMetrics,
    gustDeg: number,
    airspeedMs: number
  ): void {
    const speedNorm = Math.max(0.5, airspeedMs / 32);
    this.flowPhase += dt * 4.8 * speedNorm;

    const env = this.buildBodyEnvelope(worldPolygon, bounds.leftX, bounds.rightX);
    const chordPx = Math.max(40, env.maxX - env.minX);
    const sepWorldX = env.minX + chordPx * metrics.separationX;
    const gustTan = Math.tan((gustDeg * Math.PI) / 180);

    // Update each smoke streamline
    for (let li = 0; li < this.streamlines.length; li++) {
      const line = this.streamlines[li];
      const baseY = bounds.centerY + line.baseYNorm * bounds.halfHeight;
      const isUpperLane = line.baseYNorm < 0;

      for (let s = 0; s < this.samplesPerLine; s++) {
        const u = s / (this.samplesPerLine - 1);
        const wx = bounds.leftX + u * (bounds.rightX - bounds.leftX);

        // Incoming airflow tilts slightly with cross-wind gusts
        const gustOffsetY = (wx - bounds.centerX) * gustTan * 0.45;
        let wy = baseY + gustOffsetY;
        let turb = 0;
        let speedFactor = 1.0;

        // Smooth potential-flow deflection approaching and passing the body
        const dxToBody = wx < env.minX ? env.minX - wx : wx > env.maxX ? wx - env.maxX : 0;
        const influenceRange = chordPx * 0.65;
        const proxX = Math.max(0, 1 - dxToBody / influenceRange);

        // Sample nearest body top/bottom envelope
        const clampedX = Math.max(env.minX, Math.min(env.maxX, wx));
        const bodyTop = env.hasAt(clampedX) ? env.topAt(clampedX) : bounds.centerY - 20;
        const bodyBot = env.hasAt(clampedX) ? env.botAt(clampedX) : bounds.centerY + 20;
        const bodyMid = (bodyTop + bodyBot) * 0.5;
        const bodyHalfH = Math.max(8, (bodyBot - bodyTop) * 0.5);

        const relY = wy - bodyMid;
        const sideSign = relY <= 0 ? -1 : 1;
        const distFromSurface = Math.max(0, Math.abs(relY) - bodyHalfH);

        if (proxX > 0.001) {
          // Push streamlines cleanly outside the body contour with smooth decay away from surface
          const falloffY = Math.exp(-distFromSurface / (bounds.bodyScale * 0.52));
          const clearance = 7 + (1 - Math.abs(line.baseYNorm)) * 8;
          const targetOutsideY = sideSign < 0 ? bodyTop - clearance : bodyBot + clearance;

          // Inside or very close to the body: deflect smoothly around it
          if (wx >= env.minX - chordPx * 0.35 && wx <= env.maxX + chordPx * 0.45) {
            const blend = Math.pow(proxX, 1.35) * falloffY;
            if ((sideSign < 0 && wy > targetOutsideY) || (sideSign > 0 && wy < targetOutsideY)) {
              wy = wy + (targetOutsideY - wy) * Math.min(1, blend * 1.45);
            } else {
              wy += sideSign * bodyHalfH * 0.42 * blend;
            }

            // Bernoulli acceleration over curved upper wing surface!
            if (sideSign < 0 && metrics.cl > 0.15 && !metrics.isStalled) {
              speedFactor = 1.0 + Math.min(0.65, metrics.cl * 0.42) * blend;
            }
          }
        }

        // Downwash behind lifting wing (Newton's 3rd Law!)
        if (wx > env.maxX && Math.abs(metrics.cl) > 0.1) {
          const wakeDist = (wx - env.maxX) / chordPx;
          const laneDecay = Math.exp(-Math.abs(line.baseYNorm) * 1.6);
          wy += metrics.cl * 26 * Math.min(1.2, wakeDist) * laneDecay;
        }

        // Turbulent wake separation & Kármán vortex oscillations behind separationX
        if (wx > sepWorldX && metrics.turbulenceLevel > 0.06) {
          const downstream = (wx - sepWorldX) / chordPx;
          const wakeHalfSpan = bodyHalfH * (1.05 + metrics.turbulenceLevel * 0.95) + downstream * 26 * metrics.turbulenceLevel;
          const distFromWakeAxis = Math.abs(wy - bodyMid);

          // In wing stall, turbulence erupts strongly on the UPPER surface first!
          const stallUpperBoost = metrics.isStalled && isUpperLane ? 1.35 : 1.0;

          if (distFromWakeAxis < wakeHalfSpan * stallUpperBoost) {
            const coreFactor = 1 - distFromWakeAxis / (wakeHalfSpan * stallUpperBoost);
            const wakeRamp = Math.min(1, downstream * 2.2);
            turb = Math.min(1, metrics.turbulenceLevel * coreFactor * wakeRamp * 1.35 * stallUpperBoost);

            // Split streamline away from surface + wavy vortex shedding
            const freq = 5.4 + li * 0.35;
            const wave1 = Math.sin(downstream * freq - this.flowPhase * 1.65 + li * 0.9);
            const wave2 = Math.cos(downstream * (freq * 1.7) - this.flowPhase * 2.3 + li * 1.7);
            const amp = (12 + 24 * metrics.turbulenceLevel) * turb;
            const splitPush = sideSign * (10 + 18 * metrics.turbulenceLevel) * wakeRamp * (metrics.isStalled && isUpperLane ? 1.5 : 0.7);
            wy += splitPush + (wave1 * 0.7 + wave2 * 0.3) * amp;
          }
        }

        const node = line.nodes[s];
        node.x = wx;
        node.y = wy;
        node.turbulence = turb;
        node.speedFactor = speedFactor;
      }
    }

    // Spawn swirling crimson vortex eddies when turbulence is present
    const spawnRate = metrics.turbulenceLevel > 0.14 ? 8 + metrics.turbulenceLevel * 28 : 0;
    this.spawnAccum += dt * spawnRate;
    const maxEddies = 68;
    while (this.spawnAccum >= 1 && this.eddies.length < maxEddies) {
      this.spawnAccum -= 1;
      const clampedSep = Math.max(env.minX, Math.min(env.maxX, sepWorldX));
      const topY = env.hasAt(clampedSep) ? env.topAt(clampedSep) : bounds.centerY - 25;
      const botY = env.hasAt(clampedSep) ? env.botAt(clampedSep) : bounds.centerY + 25;
      const spawnUpper = metrics.isStalled ? this.rand() < 0.78 : this.rand() < 0.5;
      const sy = spawnUpper ? topY - 4 + this.rand() * 14 : botY + 4 - this.rand() * 14;
      const sx = sepWorldX + this.rand() * (env.maxX - sepWorldX + 24);

      this.eddies.push({
        x: sx,
        y: sy,
        vx: (95 + this.rand() * 110) * speedNorm,
        vy: (spawnUpper ? -1 : 1) * (12 + this.rand() * 34) + gustTan * 35,
        radius: 9 + this.rand() * (14 * metrics.turbulenceLevel + 6),
        angle: this.rand() * Math.PI * 2,
        spin: (spawnUpper ? 1 : -1) * (4.5 + this.rand() * 4.5),
        life: 0,
        maxLife: 0.75 + this.rand() * 0.85,
        intensity: Math.min(1, 0.45 + metrics.turbulenceLevel * 0.65),
      });
    }

    // Update active eddies
    for (let i = this.eddies.length - 1; i >= 0; i--) {
      const e = this.eddies[i];
      e.life += dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt + Math.sin(e.life * 7 + e.angle) * 24 * dt;
      e.angle += e.spin * dt;
      e.radius += dt * 11;
      // Fade eddies rapidly when the player smooths the flow back into laminar!
      if (metrics.turbulenceLevel < 0.12) {
        e.life += dt * 2.2;
      }
      if (e.life >= e.maxLife || e.x > bounds.rightX + 30) {
        this.eddies.splice(i, 1);
      }
    }
  }
}
