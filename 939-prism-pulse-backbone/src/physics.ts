import {
  BendLeakPoint,
  FiberControlPoint,
  PhysicsSnapshot,
  PrismState,
  RepeaterState,
  SplineSample,
  Vec2,
} from './types';

function catmullRom(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

export function sampleFiberSpline(
  controlPoints: FiberControlPoint[],
  width: number,
  height: number,
  samplesPerSeg = 26
): SplineSample[] {
  // Start spline at MUX (index 1) through mid waypoints to DEMUX (last index)
  const pts: Vec2[] = controlPoints.slice(1).map((cp) => ({
    x: cp.nx * width,
    y: cp.ny * height,
  }));

  if (pts.length < 2) return [];

  const raw: Vec2[] = [];
  const segCount = pts.length - 1;
  for (let i = 0; i < segCount; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const steps = i === segCount - 1 ? samplesPerSeg : samplesPerSeg;
    for (let s = 0; s < steps; s++) {
      if (i > 0 && s === 0) continue;
      const u = s / (steps - 1);
      raw.push(catmullRom(p0, p1, p2, p3, u));
    }
  }

  const samples: SplineSample[] = [];
  const n = raw.length;
  for (let i = 0; i < n; i++) {
    const prev = raw[Math.max(0, i - 1)];
    const curr = raw[i];
    const next = raw[Math.min(n - 1, i + 1)];

    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    const nx = -ty;
    const ny = tx;

    let curvature = 0;
    if (i > 1 && i < n - 2) {
      const a = raw[i - 2];
      const b = raw[i];
      const c = raw[i + 2];
      const v1x = b.x - a.x;
      const v1y = b.y - a.y;
      const v2x = c.x - b.x;
      const v2y = c.y - b.y;
      const l1 = Math.hypot(v1x, v1y) || 1;
      const l2 = Math.hypot(v2x, v2y) || 1;
      const cross = (v1x * v2y - v1y * v2x) / (l1 * l2);
      const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
      const dTheta = Math.acos(dot);
      const ds = 0.5 * (l1 + l2);
      curvature = ds > 0.5 ? (Math.sign(cross || 1) * dTheta) / ds : 0;
    }

    samples.push({
      x: curr.x,
      y: curr.y,
      tx,
      ty,
      nx,
      ny,
      curvature,
      t: n > 1 ? i / (n - 1) : 0,
    });
  }

  return samples;
}

export function evaluateOpticsPhysics(
  nCore: number,
  nCladding: number,
  channels: number,
  controlPoints: FiberControlPoint[],
  prism: PrismState,
  repeater: RepeaterState,
  width: number,
  height: number
): PhysicsSnapshot {
  const spline = sampleFiberSpline(controlPoints, width, height, 28);

  // 1. Critical Angle & Total Internal Reflection (TIR)
  const deltaN = nCore - nCladding;
  let criticalAngleDeg: number | null = null;
  if (nCore > nCladding + 0.0001) {
    const ratio = Math.min(1, Math.max(0, nCladding / nCore));
    criticalAngleDeg = (Math.asin(ratio) * 180) / Math.PI;
  }

  // Standard guided launch angle inside fiber core relative to wall normal (~76 deg)
  // Higher curvature reduces the effective incidence angle on outer bend wall.
  const baseIncidenceDeg = 78.5;
  const tirActive = criticalAngleDeg !== null && baseIncidenceDeg > criticalAngleDeg;
  const numericalAperture =
    nCore > nCladding ? Math.sqrt(Math.max(0, nCore * nCore - nCladding * nCladding)) : 0;

  // 2. Cable Bend Loss along spline
  // Scale curvature threshold relative to viewport size so mobile & desktop feel consistent
  const refSpan = Math.max(320, Math.min(width, height * 1.45));
  // Higher deltaN gives slightly better bend tolerance (tighter confinement)
  const confinementBonus = Math.min(1.35, 0.75 + Math.max(0, deltaN) * 3.0);
  const safeCurvature = (2.15 / refSpan) * confinementBonus;

  let maxCurvature = 0;
  let bendLossAccum = 0;
  const leakPoints: BendLeakPoint[] = [];

  for (let i = 4; i < spline.length - 4; i++) {
    const s = spline[i];
    const absK = Math.abs(s.curvature);
    if (absK > maxCurvature) maxCurvature = absK;

    if (absK > safeCurvature) {
      const excess = (absK - safeCurvature) / (safeCurvature * 1.35);
      const severity = Math.min(1, excess);
      bendLossAccum += severity * 0.042;

      // Record local peaks for visual escaping rays
      const prevK = Math.abs(spline[i - 1].curvature);
      const nextK = Math.abs(spline[i + 1].curvature);
      if (absK >= prevK && absK >= nextK && severity > 0.14) {
        // Light escapes toward the outside of the bend
        const outSign = s.curvature >= 0 ? -1 : 1;
        leakPoints.push({
          x: s.x,
          y: s.y,
          dirX: s.nx * outSign * 0.75 + s.tx * 0.66,
          dirY: s.ny * outSign * 0.75 + s.ty * 0.66,
          severity,
          curveRadiusPx: absK > 0.0001 ? 1 / absK : 9999,
        });
      }
    }
  }

  const bendLossRatio = Math.min(0.92, bendLossAccum);

  // 3. Prism WDM Alignment Efficiency
  const px = prism.nx * width;
  const py = prism.ny * height;
  const tx = prism.targetNx * width;
  const ty = prism.targetNy * height;
  const prismDist = Math.hypot(px - tx, py - ty);
  const snapRadius = Math.max(36, Math.min(width, height) * 0.06);
  const falloffRadius = Math.max(130, Math.min(width, height) * 0.22);

  let prismEfficiency = 1;
  if (prismDist <= snapRadius) {
    prismEfficiency = 1;
    prism.aligned = true;
  } else {
    prism.aligned = false;
    prismEfficiency = Math.max(0.08, 1 - (prismDist - snapRadius) / falloffRadius);
  }
  prism.couplingEfficiency = prismEfficiency;

  // 4. Transoceanic Optical Repeater Proximity
  const rx = repeater.nx * width;
  const ry = repeater.ny * height;
  let minRepeaterDist = Infinity;
  for (let i = 0; i < spline.length; i += 2) {
    const d = Math.hypot(spline[i].x - rx, spline[i].y - ry);
    if (d < minRepeaterDist) minRepeaterDist = d;
  }
  const repeaterRadius = Math.max(44, Math.min(width, height) * 0.075);
  const repeaterBoosted = minRepeaterDist <= repeaterRadius;
  repeater.active = repeaterBoosted;
  repeater.boostAmount = repeaterBoosted ? 1 : 0;

  // 5. Overall Signal Strength & Terabit Throughput
  let signalStrength = 0;
  if (tirActive) {
    // Base transoceanic attenuation (62% without repeater, boosted to 100% with repeater)
    const distanceFactor = repeaterBoosted ? 1.0 : 0.68;
    // Slight margin bonus when critical angle is comfortably below incidence angle
    const tirMargin = criticalAngleDeg !== null ? Math.min(1, (baseIncidenceDeg - criticalAngleDeg) / 8 + 0.45) : 0;
    signalStrength = Math.max(
      0.04,
      Math.min(1, distanceFactor * tirMargin * (1 - bendLossRatio) * prismEfficiency)
    );
  } else {
    signalStrength = 0.04;
  }

  // Each WDM channel carries 1.0 Tbps at full signal strength (up to 64.0 Tbps!)
  const throughputTbps = tirActive ? Number((channels * signalStrength).toFixed(1)) : 0;

  // Effective incidence angle shown in microscope (drops when bent tightly)
  const bendAngleDrop = Math.min(26, bendLossRatio * 30);
  const incidenceAngleDeg = Math.max(42, baseIncidenceDeg - bendAngleDrop);

  return {
    nCore,
    nCladding,
    criticalAngleDeg,
    incidenceAngleDeg,
    tirActive,
    numericalAperture,
    bendLossRatio,
    maxCurvature,
    prismEfficiency,
    repeaterBoosted,
    signalStrength,
    throughputTbps,
    leakPoints,
    spline,
  };
}
