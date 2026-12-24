import type {
  ArmConfig,
  ArmPose,
  JointAngles,
  LaserBarrier,
  Obstacle,
  SingularityInfo,
  Vec2,
  WorkspaceEnvelope,
} from './types';

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export function wrapAngle(rad: number): number {
  let a = (rad + Math.PI) % (2 * Math.PI);
  if (a < 0) a += 2 * Math.PI;
  return a - Math.PI;
}

export function angleDiff(target: number, current: number): number {
  return wrapAngle(target - current);
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function computeFK(arm: ArmConfig, angles: JointAngles): ArmPose {
  const a1 = angles.t1;
  const a2 = a1 + angles.t2;
  const a3 = a2 + angles.t3;

  const p0: Vec2 = { x: 0, y: 0 };
  const p1: Vec2 = {
    x: arm.l1 * Math.cos(a1),
    y: arm.l1 * Math.sin(a1),
  };
  const p2: Vec2 = {
    x: p1.x + arm.l2 * Math.cos(a2),
    y: p1.y + arm.l2 * Math.sin(a2),
  };
  const p3: Vec2 = {
    x: p2.x + arm.l3 * Math.cos(a3),
    y: p2.y + arm.l3 * Math.sin(a3),
  };

  return {
    joints: [p0, p1, p2, p3],
    worldAngles: [a1, a2, a3],
    endEffector: p3,
  };
}

export function computeWorkspace(arm: ArmConfig): WorkspaceEnvelope {
  const rMax = arm.l1 + arm.l2 + arm.l3;
  const rMin = Math.max(
    0,
    arm.l1 - arm.l2 - arm.l3,
    arm.l2 - arm.l1 - arm.l3,
    arm.l3 - arm.l1 - arm.l2,
  );
  return { rMax, rMin };
}

/**
 * Evaluates kinematic singularity proximity for a 3-link planar arm.
 * A planar 3-link arm hits a kinematic singularity when all three links align
 * (sin(t2) ~ 0 and sin(t3) ~ 0) or when the end-effector presses against the
 * outer/inner workspace envelope boundary.
 */
export function computeSingularity(
  arm: ArmConfig,
  angles: JointAngles,
  pose?: ArmPose,
): SingularityInfo {
  const p = pose ?? computeFK(arm, angles);
  const env = computeWorkspace(arm);
  const r = Math.hypot(p.endEffector.x, p.endEffector.y);

  const sin2 = Math.abs(Math.sin(angles.t2));
  const sin3 = Math.abs(Math.sin(angles.t3));

  // Alignment severity: high when elbow & wrist are both nearly straight/folded
  const elbowStraight = clamp(1 - sin2 / 0.24, 0, 1);
  const wristStraight = clamp(1 - sin3 / 0.24, 0, 1);
  const fullAlign = elbowStraight * (0.55 + 0.45 * wristStraight);

  // Outer workspace boundary proximity
  const outerMargin = env.rMax - r;
  const outerSev = clamp(1 - outerMargin / 0.55, 0, 1);

  // Inner workspace boundary proximity (when rMin > 0)
  let innerSev = 0;
  if (env.rMin > 0.2) {
    const innerMargin = r - env.rMin;
    innerSev = clamp(1 - innerMargin / 0.55, 0, 1);
  }

  const severity = clamp(Math.max(fullAlign, outerSev, innerSev), 0, 1);
  const hotJoints: number[] = [];
  let reason: string | null = null;

  if (outerSev >= 0.45) {
    reason = 'Outer Workspace Limit — Arm Nearly Fully Extended';
    hotJoints.push(1, 2, 3);
  } else if (innerSev >= 0.45) {
    reason = 'Inner Dead-Zone Limit — Arm Folded Against Core';
    hotJoints.push(1, 2, 3);
  } else if (fullAlign >= 0.45) {
    reason = 'Joint Alignment Singularity — Elbow & Wrist Collinear';
    if (elbowStraight >= 0.45) hotJoints.push(1);
    if (wristStraight >= 0.45) hotJoints.push(2);
  }

  return {
    severity,
    isWarning: severity >= 0.48,
    isCritical: severity >= 0.78,
    reason,
    hotJoints,
  };
}

export interface IKSolution {
  angles: JointAngles;
  reachable: boolean;
  clampedTarget: Vec2;
}

/**
 * Analytical 3-link planar IK solver.
 * Places the wrist center using an approach angle `phi` (defaults to radial angle
 * slightly biased to avoid elbow lock), then solves the 2-link shoulder-elbow triangle
 * for either elbowUp (+1) or elbowDown (-1).
 */
export function solveIK3Link(
  arm: ArmConfig,
  target: Vec2,
  elbowUp: boolean,
  wristAngleOverride?: number | null,
): IKSolution {
  const env = computeWorkspace(arm);
  const targetR = Math.hypot(target.x, target.y);
  const targetDir = targetR > 1e-5 ? Math.atan2(target.y, target.x) : 0;

  // Clamp target within safe reachable workspace
  const safeMax = env.rMax - 0.04;
  const safeMin = env.rMin > 0 ? env.rMin + 0.04 : 0.05;
  let reachable = true;
  let tx = target.x;
  let ty = target.y;

  if (targetR > safeMax) {
    reachable = false;
    tx = Math.cos(targetDir) * safeMax;
    ty = Math.sin(targetDir) * safeMax;
  } else if (targetR < safeMin) {
    reachable = false;
    tx = Math.cos(targetDir) * safeMin;
    ty = Math.sin(targetDir) * safeMin;
  }

  // Choose wrist orientation phi: either user-provided or radial with gentle comfort offset
  const basePhi =
    wristAngleOverride !== undefined && wristAngleOverride !== null
      ? wristAngleOverride
      : targetDir;

  // Try preferred phi, and if wrist center falls outside 2-link reach, blend toward radial
  const r2Max = arm.l1 + arm.l2 - 0.02;
  const r2Min = Math.abs(arm.l1 - arm.l2) + 0.02;

  let phi = basePhi;
  let wx = tx - arm.l3 * Math.cos(phi);
  let wy = ty - arm.l3 * Math.sin(phi);
  let wr = Math.hypot(wx, wy);

  if (wr > r2Max || wr < r2Min) {
    // Fallback to radial alignment toward target
    phi = targetDir;
    wx = tx - arm.l3 * Math.cos(phi);
    wy = ty - arm.l3 * Math.sin(phi);
    wr = Math.hypot(wx, wy);

    // If still too close (e.g. target very near origin), flip wrist orientation
    if (wr < r2Min) {
      phi = wrapAngle(targetDir + Math.PI);
      wx = tx - arm.l3 * Math.cos(phi);
      wy = ty - arm.l3 * Math.sin(phi);
      wr = Math.hypot(wx, wy);
    }
  }

  // Clamp wrist center distance to 2-link triangle bounds
  const clampedWr = clamp(wr, r2Min, r2Max);
  const cosT2 = clamp(
    (clampedWr * clampedWr - arm.l1 * arm.l1 - arm.l2 * arm.l2) /
      (2 * arm.l1 * arm.l2),
    -1,
    1,
  );

  // In standard +Y-up CAD coordinates, elbowUp uses negative t2 (elbow arches upward/CCW)
  // and elbowDown uses positive t2 (elbow bends the opposite way)
  const bendSign = elbowUp ? -1 : 1;
  const t2 = bendSign * Math.acos(cosT2);

  const wristAngle = Math.atan2(wy, wx);
  const k1 = arm.l1 + arm.l2 * Math.cos(t2);
  const k2 = arm.l2 * Math.sin(t2);
  const t1 = wrapAngle(wristAngle - Math.atan2(k2, k1));
  const t3 = wrapAngle(phi - (t1 + t2));

  return {
    angles: { t1, t2, t3 },
    reachable,
    clampedTarget: { x: tx, y: ty },
  };
}

/** Distance from point P to line segment AB */
export function pointToSegmentDist(p: Vec2, a: Vec2, b: Vec2): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-8) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq, 0, 1);
  const cx = a.x + t * vx;
  const cy = a.y + t * vy;
  return Math.hypot(p.x - cx, p.y - cy);
}

/** Segment-segment intersection test */
export function segmentsIntersect(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const ccw = (p1: Vec2, p2: Vec2, p3: Vec2) =>
    (p3.y - p1.y) * (p2.x - p1.x) - (p2.y - p1.y) * (p3.x - p1.x);
  const d1 = ccw(a, b, c);
  const d2 = ccw(a, b, d);
  const d3 = ccw(c, d, a);
  const d4 = ccw(c, d, b);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
    return true;
  }
  const eps = 1e-4;
  return (
    pointToSegmentDist(c, a, b) < eps ||
    pointToSegmentDist(d, a, b) < eps ||
    pointToSegmentDist(a, c, d) < eps ||
    pointToSegmentDist(b, c, d) < eps
  );
}

/** Segment vs axis-aligned rectangle (expanded by margin) */
function segmentIntersectsRect(
  a: Vec2,
  b: Vec2,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  margin: number,
): boolean {
  const minX = rx - rw / 2 - margin;
  const maxX = rx + rw / 2 + margin;
  const minY = ry - rh / 2 - margin;
  const maxY = ry + rh / 2 + margin;

  // Quick endpoint inside check
  if (
    (a.x >= minX && a.x <= maxX && a.y >= minY && a.y <= maxY) ||
    (b.x >= minX && b.x <= maxX && b.y >= minY && b.y <= maxY)
  ) {
    return true;
  }

  // Liang-Barsky slab intersection
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  const checks: [number, number][] = [
    [-dx, a.x - minX],
    [dx, maxX - a.x],
    [-dy, a.y - minY],
    [dy, maxY - a.y],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

export interface LaserState {
  origin: Vec2;
  end: Vec2;
  angle: number;
  active: boolean;
  /** 0..1 warning charge right before turning on */
  charging: number;
}

export function evaluateLaser(laser: LaserBarrier, timeSec: number): LaserState {
  const angle = laser.baseAngle + Math.sin(timeSec * laser.speed + laser.phase) * laser.sweepAmp;
  const end: Vec2 = {
    x: laser.origin.x + Math.cos(angle) * laser.length,
    y: laser.origin.y + Math.sin(angle) * laser.length,
  };

  let active = true;
  let charging = 0;
  if (laser.dutyPeriod && laser.dutyPeriod > 0) {
    const onRatio = laser.dutyOnRatio ?? 0.6;
    const cycle = ((timeSec + laser.phase) % laser.dutyPeriod + laser.dutyPeriod) % laser.dutyPeriod;
    const frac = cycle / laser.dutyPeriod;
    active = frac < onRatio;
    if (!active && frac > 0.85) {
      charging = (frac - 0.85) / 0.15;
    }
  }

  return { origin: laser.origin, end, angle, active, charging };
}

export interface CollisionHit {
  hit: boolean;
  sourceId: string | null;
  sourceKind: 'obstacle' | 'laser' | null;
  linkIndex: number;
  point: Vec2 | null;
}

export function checkArmCollisions(
  pose: ArmPose,
  obstacles: Obstacle[],
  lasers: LaserBarrier[],
  timeSec: number,
  linkRadius = 0.18,
): CollisionHit {
  const segs: [Vec2, Vec2][] = [
    [pose.joints[0], pose.joints[1]],
    [pose.joints[1], pose.joints[2]],
    [pose.joints[2], pose.joints[3]],
  ];

  for (let i = 0; i < segs.length; i++) {
    const [a, b] = segs[i];

    for (const obs of obstacles) {
      if (obs.kind === 'circle') {
        if (pointToSegmentDist({ x: obs.x, y: obs.y }, a, b) < obs.r + linkRadius) {
          return {
            hit: true,
            sourceId: obs.id,
            sourceKind: 'obstacle',
            linkIndex: i,
            point: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
          };
        }
      } else {
        if (segmentIntersectsRect(a, b, obs.x, obs.y, obs.w, obs.h, linkRadius)) {
          return {
            hit: true,
            sourceId: obs.id,
            sourceKind: 'obstacle',
            linkIndex: i,
            point: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
          };
        }
      }
    }

    for (const laser of lasers) {
      const ls = evaluateLaser(laser, timeSec);
      if (!ls.active) continue;
      if (
        segmentsIntersect(a, b, ls.origin, ls.end) ||
        pointToSegmentDist(b, ls.origin, ls.end) < linkRadius + 0.08
      ) {
        return {
          hit: true,
          sourceId: laser.id,
          sourceKind: 'laser',
          linkIndex: i,
          point: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        };
      }
    }
  }

  return { hit: false, sourceId: null, sourceKind: null, linkIndex: -1, point: null };
}
