import { AeroMetrics, ChallengeConfig, ControlPoint, FlowState, KeepOutZone, Point2D } from '../types';

/**
 * Evaluates a closed centripetal Catmull-Rom spline through the given control points.
 */
export function sampleClosedSpline(points: Point2D[], samplesPerSegment = 16): Point2D[] {
  const n = points.length;
  if (n < 3) return [...points];
  const result: Point2D[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      result.push({ x, y });
    }
  }
  return result;
}

/**
 * Clamps a control point to its allowed bounds and outside any keep-out zone (e.g. rider head).
 */
export function clampControlPoint(pt: ControlPoint, nextX: number, nextY: number, keepOut?: KeepOutZone): void {
  let x = Math.max(pt.minX, Math.min(pt.maxX, nextX));
  let y = Math.max(pt.minY, Math.min(pt.maxY, nextY));

  if (keepOut) {
    const dx = (x - keepOut.cx) / (keepOut.rx + 0.04);
    const dy = (y - keepOut.cy) / (keepOut.ry + 0.04);
    const distSq = dx * dx + dy * dy;
    if (distSq < 1.0 && distSq > 1e-6) {
      const scale = 1.0 / Math.sqrt(distSq);
      x = Math.max(pt.minX, Math.min(pt.maxX, keepOut.cx + dx * scale * (keepOut.rx + 0.04)));
      y = Math.max(pt.minY, Math.min(pt.maxY, keepOut.cy + dy * scale * (keepOut.ry + 0.04)));
    }
  }

  pt.x = x;
  pt.y = y;
}

/**
 * Rotates a point around the origin by angleRad (positive AoA pitches nose UP -> counter-clockwise in screen space?
 * Wait: wind flows left-to-right (+x). Pitching the nose UP means LE goes to smaller y (up) and TE goes to larger y (down),
 * which is a POSITIVE clockwise rotation in screen coords (x' = x cos a + y sin a? Let's check:
 * LE is at x = -1, y = 0. If y' = x * sin(a) + y * cos(a) with a > 0, then y' = -sin(a) < 0 (UP!).
 * TE is at x = +1, y = 0. Then y' = +sin(a) > 0 (DOWN!).
 * So x' = x * cos(a) - y * sin(a), y' = x * sin(a) + y * cos(a) pitches nose UP for a > 0!
 */
export function rotatePointAoA(pt: Point2D, aoaDeg: number): Point2D {
  const rad = (aoaDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    x: pt.x * c - pt.y * s,
    y: pt.x * s + pt.y * c,
  };
}

export function inverseRotatePointAoA(pt: Point2D, aoaDeg: number): Point2D {
  return rotatePointAoA(pt, -aoaDeg);
}

/**
 * Computes real-time 2D aerodynamics metrics (Cd, Cl, L/D, Reynolds number, separation, stall)
 * from the 6 control points [le, u1, u2, te, l2, l1].
 */
export function evaluateAerodynamics(
  points: ControlPoint[],
  aoaDeg: number,
  gustDeg: number,
  airspeedMs: number,
  challenge: ChallengeConfig
): AeroMetrics {
  const [le, u1, u2, te, l2, l1] = points;

  const chord = Math.max(0.6, te.x - le.x);
  const frontThickness = Math.max(0.08, l1.y - u1.y);
  const rearThickness = Math.max(0.04, l2.y - u2.y);
  const maxThickness = Math.max(frontThickness, rearThickness);
  const thicknessRatio = maxThickness / chord;

  // Camber: negative y is UP, so if midpoint of upper & lower is negative, the wing is arched UPWARD (positive camber).
  const midFrontY = (u1.y + l1.y) * 0.5;
  const midRearY = (u2.y + l2.y) * 0.5;
  const chordLineY = (le.y + te.y) * 0.5;
  const camber = (chordLineY - (midFrontY + midRearY) * 0.5) / chord;

  // Nose bluntness: if u1/l1 are very close horizontally to le while thick vertically, the nose is blunt like a brick.
  const noseRun = Math.max(0.12, ((u1.x + l1.x) * 0.5) - le.x);
  const noseSlope = (frontThickness * 0.5) / noseRun;
  const noseRoundness = Math.max(0, Math.min(1, 1.35 - Math.abs(noseSlope - 0.65) * 0.72));
  const noseBluntPenalty = Math.max(0, noseSlope - 0.92) * 0.24;

  // Tail taper: how smoothly the rear narrows to the trailing edge.
  // A blunt rear (large rearThickness relative to tailRun) creates massive low-pressure wake eddies!
  const tailRun = Math.max(0.12, te.x - ((u2.x + l2.x) * 0.5));
  const tailSlope = (rearThickness * 0.5) / tailRun;
  const tailTaper = Math.max(0, Math.min(1, 1.15 - tailSlope * 0.72));
  const rearBluntPenalty = Math.max(0, tailSlope - 0.34) * 0.44;

  // Rear-heavy hump penalty (ideal max thickness is around 28%-38% chord from nose, not at the back)
  const rearHumpPenalty = Math.max(0, rearThickness - frontThickness * 0.88) * 0.42;

  // Excess thickness penalty (very fat shapes push more air aside)
  const idealThickness = challenge.id === 'wing' ? 0.18 : challenge.id === 'helmet' ? 0.34 : 0.32;
  const thicknessPenalty = Math.max(0, thicknessRatio - idealThickness) * 0.52;

  // Surface smoothness penalty (sharp vertical jumps between front/rear or nose/tail misalignment)
  const leOffsetPenalty = Math.abs(le.y - (u1.y + l1.y) * 0.5) * 0.12;
  const teOffsetPenalty = Math.abs(te.y - (u2.y + l2.y) * 0.5) * 0.14;

  // Reynolds Number: Re = (v * L) / nu, with physical chord scaled to ~0.45m - 1.2m
  const physicalChordM = chord * (challenge.id === 'wing' ? 0.72 : 0.24);
  const nu = 1.5e-5; // kinematic viscosity of air at sea level (m^2/s)
  const reynoldsNumber = Math.max(4e4, (airspeedMs * physicalChordM) / nu);

  // Skin friction drag gently decreases with higher Re
  const cdFriction = 0.022 + 0.036 / Math.pow(reynoldsNumber / 1e5, 0.22);

  // Effective angle of attack including any live cross-wind gust
  const effectiveAoA = aoaDeg + gustDeg;
  const absEffAoA = Math.abs(effectiveAoA);

  // Stall angle depends on camber, nose smoothness, and Reynolds number (~12.5° to 16.0°)
  const reBonus = Math.min(1.4, Math.log10(reynoldsNumber / 1e5) * 0.8);
  const stallAngle = Math.max(
    11.5,
    Math.min(16.2, 12.6 + camber * 12.0 + noseRoundness * 1.2 - Math.max(0, noseBluntPenalty * 6.0) + reBonus * 0.5)
  );

  const isStalled = absEffAoA > stallAngle;
  const stallExcess = Math.max(0, absEffAoA - stallAngle);

  // Lift Coefficient (Cl): thin airfoil theory + camber zero-lift offset, collapsing sharply in stall
  const zeroLiftAoA = camber * 46.0; // degrees
  const linearCl = 0.098 * (effectiveAoA + zeroLiftAoA);
  let cl = linearCl;
  if (isStalled) {
    // Sharp drop in lift as boundary layer separates over upper surface
    const collapse = Math.exp(-stallExcess * 0.42);
    cl = linearCl * (0.28 + 0.52 * collapse);
  }
  cl = Math.max(-1.4, Math.min(1.65, cl));

  // Induced drag + angle drag + massive stall drag spike
  const aoaRad = (effectiveAoA * Math.PI) / 180;
  const cdInduced = 0.018 * cl * cl + 0.14 * Math.sin(aoaRad) * Math.sin(aoaRad);
  const cdStall = isStalled ? 0.16 + stallExcess * 0.045 : 0;

  // Cross-wind gust sensitivity: blunt shapes suffer extra drag during cross-gusts
  const gustPenalty = Math.abs(gustDeg) * 0.008 * (1.2 - tailTaper * 0.75);

  const cdRaw =
    cdFriction +
    noseBluntPenalty +
    rearBluntPenalty +
    rearHumpPenalty +
    thicknessPenalty +
    leOffsetPenalty +
    teOffsetPenalty +
    cdInduced +
    cdStall +
    gustPenalty;

  const cd = Math.max(0.045, Math.min(1.15, cdRaw));
  const liftToDrag = cl / Math.max(0.025, cd);

  // Boundary layer separation point along chord (0 = nose, 1 = clean trailing edge)
  let separationX = 0.98 - rearBluntPenalty * 1.15 - rearHumpPenalty * 0.8 - thicknessPenalty * 0.55;
  if (isStalled) {
    separationX = Math.min(separationX, Math.max(0.18, 0.52 - stallExcess * 0.05));
  } else if (absEffAoA > stallAngle - 3.5) {
    separationX -= ((absEffAoA - (stallAngle - 3.5)) / 3.5) * 0.22;
  }
  separationX = Math.max(0.16, Math.min(0.99, separationX));

  // Overall turbulence level (0 = pure cyan laminar, 1 = intense crimson turbulent)
  let turbulenceLevel = Math.min(1, Math.max(0, (cd - 0.11) / 0.28));
  if (isStalled) {
    turbulenceLevel = Math.max(0.86, Math.min(1, 0.86 + stallExcess * 0.03));
  }

  let flowState: FlowState = 'laminar';
  if (isStalled) {
    flowState = 'stalled';
  } else if (cd > Math.max(challenge.targetCd * 1.45, 0.24)) {
    flowState = 'turbulent';
  } else if (cd > challenge.targetCd * 1.04) {
    flowState = 'transitional';
  } else {
    flowState = 'laminar';
  }

  // Check if current profile meets the challenge target
  let meetsGoal = cd <= challenge.targetCd;
  if (challenge.targetLift !== undefined) {
    meetsGoal = meetsGoal && cl >= challenge.targetLift;
  }
  if (challenge.targetLD !== undefined) {
    meetsGoal = meetsGoal && liftToDrag >= challenge.targetLD;
  }
  if (challenge.requireNoStall) {
    meetsGoal = meetsGoal && !isStalled;
  }

  return {
    cd,
    cl,
    liftToDrag,
    reynoldsNumber,
    effectiveAoA,
    stallAngle,
    isStalled,
    separationX,
    turbulenceLevel,
    flowState,
    thicknessRatio,
    camber,
    noseRoundness,
    tailTaper,
    meetsGoal,
  };
}
