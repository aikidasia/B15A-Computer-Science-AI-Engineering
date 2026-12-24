import { CLUSTER_PALETTE } from './scenarios';
import type { Centroid, DataPoint, ElbowEntry, OutlierInfo, Vec2 } from './types';

export function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

/**
 * Creates initial centroids well-spaced within the data bounding box (spread out
 * slightly off-center so players visibly watch them migrate to cluster hearts!).
 */
export function createInitialCentroids(
  points: DataPoint[],
  k: number,
  seed = 17,
): Centroid[] {
  const centroids: Centroid[] = [];
  let s = (seed + k * 97 + points.length * 13) >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Place centroids around a gentle ring near the middle of the data so
  // migration toward the true clusters is clear and educational.
  let minX = 0.2;
  let maxX = 0.8;
  let minY = 0.2;
  let maxY = 0.8;
  if (points.length >= 2) {
    minX = Math.min(...points.map((p) => p.x));
    maxX = Math.max(...points.map((p) => p.x));
    minY = Math.min(...points.map((p) => p.y));
    maxY = Math.max(...points.map((p) => p.y));
  }
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const rx = Math.max(0.12, (maxX - minX) * 0.28);
  const ry = Math.max(0.12, (maxY - minY) * 0.28);
  const baseAngle = rand() * Math.PI * 2;

  for (let i = 0; i < k; i++) {
    const angle = baseAngle + (i / k) * Math.PI * 2;
    const jitterX = (rand() - 0.5) * 0.06;
    const jitterY = (rand() - 0.5) * 0.06;
    const x = Math.min(0.9, Math.max(0.1, cx + Math.cos(angle) * rx + jitterX));
    const y = Math.min(0.9, Math.max(0.1, cy + Math.sin(angle) * ry + jitterY));
    const pal = CLUSTER_PALETTE[i % CLUSTER_PALETTE.length];
    centroids.push({
      id: i,
      x,
      y,
      startX: x,
      startY: y,
      targetX: x,
      targetY: y,
      color: pal.main,
      pastel: pal.pastel,
      trail: [{ x, y }],
      assignedCount: 0,
      stabilized: false,
      checkAnim: 0,
    });
  }
  return centroids;
}

/**
 * Assigns each dot to its nearest centroid. Returns how many dots changed clusters.
 */
export function assignPointsToCentroids(
  points: DataPoint[],
  centroids: Centroid[],
): number {
  if (centroids.length === 0) return 0;
  for (const c of centroids) {
    c.assignedCount = 0;
  }
  let changed = 0;
  for (const p of points) {
    let bestIdx = 0;
    let bestD = Infinity;
    for (let i = 0; i < centroids.length; i++) {
      const d = distSq(p.x, p.y, centroids[i].x, centroids[i].y);
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    if (p.cluster !== bestIdx) {
      changed++;
      p.cluster = bestIdx;
    }
    centroids[bestIdx].assignedCount++;
  }
  return changed;
}

/**
 * Computes new target means for each centroid based on currently assigned dots.
 * Returns the maximum centroid shift distance (in normalized [0, 1] space).
 */
export function computeCentroidTargets(
  points: DataPoint[],
  centroids: Centroid[],
): number {
  let maxShift = 0;
  for (const c of centroids) {
    c.startX = c.x;
    c.startY = c.y;
    let sx = 0;
    let sy = 0;
    let count = 0;
    for (const p of points) {
      if (p.cluster === c.id) {
        sx += p.x;
        sy += p.y;
        count++;
      }
    }
    c.assignedCount = count;
    if (count > 0) {
      c.targetX = sx / count;
      c.targetY = sy / count;
    } else {
      c.targetX = c.x;
      c.targetY = c.y;
    }
    const shift = Math.hypot(c.targetX - c.x, c.targetY - c.y);
    if (shift > maxShift) maxShift = shift;
  }
  return maxShift;
}

/**
 * Computes Within-Cluster Sum of Squares (Inertia), scaled to friendly [0..100] numbers.
 */
export function computeInertia(points: DataPoint[], centroids: Centroid[]): number {
  if (points.length === 0 || centroids.length === 0) return 0;
  let sum = 0;
  for (const p of points) {
    if (p.cluster >= 0 && p.cluster < centroids.length) {
      const c = centroids[p.cluster];
      sum += distSq(p.x, p.y, c.x, c.y);
    }
  }
  return Math.round(sum * 1000) / 10; // Friendly readable scale
}

/**
 * Runs deterministic multi-start K-Means for K = 1..maxK to build the Elbow Method chart.
 */
export function computeElbowCurve(points: DataPoint[], maxK = 6): ElbowEntry[] {
  const entries: ElbowEntry[] = [];
  if (points.length === 0) {
    for (let k = 1; k <= maxK; k++) entries.push({ k, inertia: 0 });
    return entries;
  }
  const actualMax = Math.min(maxK, points.length);
  for (let k = 1; k <= actualMax; k++) {
    let bestInertia = Infinity;
    for (let trial = 0; trial < 5; trial++) {
      const clonePts: DataPoint[] = points.map((p) => ({ ...p, cluster: -1 }));
      // K-means++ style deterministic seeding for accurate elbow inertia
      const cents = seedKMeansPlusPlus(clonePts, k, 77 + trial * 31 + k * 19);
      for (let iter = 0; iter < 25; iter++) {
        assignPointsToCentroids(clonePts, cents);
        const shift = computeCentroidTargets(clonePts, cents);
        for (const c of cents) {
          c.x = c.targetX;
          c.y = c.targetY;
        }
        if (shift < 0.0005) break;
      }
      assignPointsToCentroids(clonePts, cents);
      const inertia = computeInertia(clonePts, cents);
      if (inertia < bestInertia) bestInertia = inertia;
    }
    entries.push({ k, inertia: bestInertia });
  }
  return entries;
}

function seedKMeansPlusPlus(points: DataPoint[], k: number, seed: number): Centroid[] {
  let s = seed >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const chosen: Vec2[] = [];
  const first = points[Math.floor(rand() * points.length)];
  chosen.push({ x: first.x, y: first.y });

  while (chosen.length < k) {
    const dists = points.map((p) => {
      let minD = Infinity;
      for (const c of chosen) {
        const d = distSq(p.x, p.y, c.x, c.y);
        if (d < minD) minD = d;
      }
      return minD;
    });
    const total = dists.reduce((a, b) => a + b, 0);
    if (total <= 1e-9) {
      const pick = points[Math.floor(rand() * points.length)];
      chosen.push({ x: pick.x, y: pick.y });
      continue;
    }
    let r = rand() * total;
    let idx = points.length - 1;
    for (let i = 0; i < dists.length; i++) {
      r -= dists[i];
      if (r <= 0) {
        idx = i;
        break;
      }
    }
    chosen.push({ x: points[idx].x, y: points[idx].y });
  }

  return chosen.map((pos, i) => {
    const pal = CLUSTER_PALETTE[i % CLUSTER_PALETTE.length];
    return {
      id: i,
      x: pos.x,
      y: pos.y,
      startX: pos.x,
      startY: pos.y,
      targetX: pos.x,
      targetY: pos.y,
      color: pal.main,
      pastel: pal.pastel,
      trail: [{ x: pos.x, y: pos.y }],
      assignedCount: 0,
      stabilized: false,
      checkAnim: 0,
    };
  });
}

/**
 * Estimates the elbow K from an ElbowEntry curve using maximum perpendicular
 * distance to the chord from K=1 to K=max.
 */
export function estimateElbowK(entries: ElbowEntry[]): number {
  if (entries.length <= 2) return entries.length;
  const first = entries[0];
  const last = entries[entries.length - 1];
  const dx = last.k - first.k;
  const dy = last.inertia - first.inertia;
  const len = Math.hypot(dx, dy) || 1;
  let bestK = entries[0].k;
  let bestDist = -1;
  for (let i = 1; i < entries.length - 1; i++) {
    const e = entries[i];
    const dist =
      Math.abs(dy * e.k - dx * e.inertia + last.k * first.inertia - last.inertia * first.k) / len;
    if (dist > bestDist) {
      bestDist = dist;
      bestK = e.k;
    }
  }
  return bestK;
}

/**
 * Detects if an isolated outlier dot is noticeably tugging a centroid off-center.
 */
export function detectOutlierPull(
  points: DataPoint[],
  centroids: Centroid[],
): OutlierInfo | null {
  for (const c of centroids) {
    const members = points.filter((p) => p.cluster === c.id);
    if (members.length < 4) continue;
    const sortedX = members.map((p) => p.x).sort((a, b) => a - b);
    const sortedY = members.map((p) => p.y).sort((a, b) => a - b);
    const medX = sortedX[Math.floor(sortedX.length / 2)];
    const medY = sortedY[Math.floor(sortedY.length / 2)];
    const dists = members.map((p) => Math.hypot(p.x - medX, p.y - medY));
    const sortedD = [...dists].sort((a, b) => a - b);
    const medD = Math.max(0.035, sortedD[Math.floor(sortedD.length / 2)]);

    let worstPoint: DataPoint | null = null;
    let worstDist = 0;
    for (let i = 0; i < members.length; i++) {
      if (dists[i] > worstDist) {
        worstDist = dists[i];
        worstPoint = members[i];
      }
    }
    const pull = Math.hypot(c.x - medX, c.y - medY);
    if (
      worstPoint &&
      (worstPoint.isOutlier || worstDist > medD * 2.75) &&
      worstDist > 0.2 &&
      pull > 0.018
    ) {
      return {
        pointId: worstPoint.id,
        centroidId: c.id,
        pullDistance: pull,
      };
    }
  }
  return null;
}

/**
 * Density-Based Clustering (DBSCAN) for non-spherical concentric rings & shapes.
 * Returns number of clusters found.
 */
export function runDBSCAN(
  points: DataPoint[],
  eps = 0.095,
  minPts = 3,
): number {
  const epsSq = eps * eps;
  const visited = new Set<number>();
  for (const p of points) {
    p.cluster = -1;
  }

  const regionQuery = (idx: number): number[] => {
    const res: number[] = [];
    const pi = points[idx];
    for (let j = 0; j < points.length; j++) {
      if (distSq(pi.x, pi.y, points[j].x, points[j].y) <= epsSq) {
        res.push(j);
      }
    }
    return res;
  };

  let clusterId = 0;
  for (let i = 0; i < points.length; i++) {
    if (visited.has(i)) continue;
    visited.add(i);
    const neighbors = regionQuery(i);
    if (neighbors.length < minPts) {
      points[i].cluster = -1; // Noise
      continue;
    }
    points[i].cluster = clusterId;
    const queue = [...neighbors];
    for (let q = 0; q < queue.length; q++) {
      const nIdx = queue[q];
      if (!visited.has(nIdx)) {
        visited.add(nIdx);
        const nNeighbors = regionQuery(nIdx);
        if (nNeighbors.length >= minPts) {
          for (const nn of nNeighbors) {
            if (!queue.includes(nn)) queue.push(nn);
          }
        }
      }
      if (points[nIdx].cluster === -1) {
        points[nIdx].cluster = clusterId;
      }
    }
    clusterId++;
  }
  return clusterId;
}

/**
 * Exact 2D Voronoi cell polygon for centroid `index` clipped against [0,1]x[0,1]
 * using Sutherland-Hodgman half-plane clipping. Fast and artifact-free for K <= 8!
 */
export function computeVoronoiPolygon(
  centroids: Centroid[],
  index: number,
): Vec2[] {
  let poly: Vec2[] = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];
  const ci = centroids[index];
  for (let j = 0; j < centroids.length; j++) {
    if (j === index) continue;
    const cj = centroids[j];
    const nx = cj.x - ci.x;
    const ny = cj.y - ci.y;
    if (nx * nx + ny * ny < 1e-10) continue;
    const mx = (ci.x + cj.x) * 0.5;
    const my = (ci.y + cj.y) * 0.5;
    // Keep points P where (P - M) . (cj - ci) <= 0
    poly = clipPolygonHalfPlane(poly, mx, my, nx, ny);
    if (poly.length === 0) break;
  }
  return poly;
}

function clipPolygonHalfPlane(
  poly: Vec2[],
  mx: number,
  my: number,
  nx: number,
  ny: number,
): Vec2[] {
  const out: Vec2[] = [];
  const len = poly.length;
  if (len === 0) return out;
  const evalPt = (p: Vec2) => (p.x - mx) * nx + (p.y - my) * ny;

  let prev = poly[len - 1];
  let prevVal = evalPt(prev);
  for (let i = 0; i < len; i++) {
    const curr = poly[i];
    const currVal = evalPt(curr);
    const currInside = currVal <= 0;
    const prevInside = prevVal <= 0;
    if (currInside) {
      if (!prevInside) {
        const t = prevVal / (prevVal - currVal);
        out.push({
          x: prev.x + (curr.x - prev.x) * t,
          y: prev.y + (curr.y - prev.y) * t,
        });
      }
      out.push(curr);
    } else if (prevInside) {
      const t = prevVal / (prevVal - currVal);
      out.push({
        x: prev.x + (curr.x - prev.x) * t,
        y: prev.y + (curr.y - prev.y) * t,
      });
    }
    prev = curr;
    prevVal = currVal;
  }
  return out;
}
