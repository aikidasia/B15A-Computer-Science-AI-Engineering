import * as THREE from 'three';
import type { InfillPattern } from './types';

export interface SlicerUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: THREE.IUniform<number>;
  uSliceY: THREE.IUniform<number>;
  uSliceActive: THREE.IUniform<number>;
  uLayerFreq: THREE.IUniform<number>;
  uSupportsEnabled: THREE.IUniform<number>;
  uStressAmount: THREE.IUniform<number>;
  uStressFailure: THREE.IUniform<number>;
  uLoadDirWorld: THREE.IUniform<THREE.Vector3>;
  uThermalPhase: THREE.IUniform<number>; // -1 cold, 0 neutral, +1 hot
  uWarpAmount: THREE.IUniform<number>;
  uPartHeight: THREE.IUniform<number>;
  uPartCenterY: THREE.IUniform<number>;
}

/**
 * Custom translucent engineering-polymer slicer shader:
 * - World-space horizontal layer lines (always parallel to the print bed!)
 * - Real-time overhang warning (>45 deg downward normals glow orange/red)
 * - Slice-plane clipping with glowing molten cyan/amber perimeter ring
 * - Load-test stress heatmap + elastic bend + delamination split
 * - Thermal chamber temperature heatmap + base corner curling warp
 */
export function createSlicerShaderMaterial(): {
  material: THREE.ShaderMaterial;
  uniforms: SlicerUniforms;
} {
  const uniforms: SlicerUniforms = {
    uTime: { value: 0 },
    uSliceY: { value: 10 },
    uSliceActive: { value: 0 },
    uLayerFreq: { value: 34.0 },
    uSupportsEnabled: { value: 0 },
    uStressAmount: { value: 0 },
    uStressFailure: { value: 0 },
    uLoadDirWorld: { value: new THREE.Vector3(0, 1, 0) },
    uThermalPhase: { value: 0 },
    uWarpAmount: { value: 0 },
    uPartHeight: { value: 1.8 },
    uPartCenterY: { value: 0.9 },
  };

  const vertexShader = /* glsl */ `
    varying vec3 vWorldPos;
    varying vec3 vWorldNormal;
    varying vec3 vViewDir;
    varying float vStressLocal;

    uniform float uTime;
    uniform float uStressAmount;
    uniform float uStressFailure;
    uniform vec3 uLoadDirWorld;
    uniform float uWarpAmount;
    uniform float uPartHeight;
    uniform float uPartCenterY;

    void main() {
      vec4 worldPos4 = modelMatrix * vec4(position, 1.0);
      vec3 wp = worldPos4.xyz;
      vec3 wn = normalize(mat3(modelMatrix) * normal);

      // Normalized height above bed
      float hNorm = clamp(wp.y / max(uPartHeight, 0.2), 0.0, 1.0);

      // Elastic bending / load deflection in world space
      float bend = uStressAmount * 0.14 * hNorm * hNorm;
      wp += uLoadDirWorld * bend;

      // Delamination fracture split along middle horizontal layer plane on failure
      if (uStressFailure > 0.01 && wp.y > uPartCenterY) {
        float split = uStressFailure * 0.24;
        wp.y += split;
        wp.x += uLoadDirWorld.x * split * 0.45;
        wp.z += uLoadDirWorld.z * split * 0.45;
      }

      // Thermal corner curling warp: outer edges near the build plate lift up
      if (uWarpAmount > 0.001) {
        float radial = length(wp.xz);
        float baseProximity = 1.0 - smoothstep(0.0, max(uPartHeight * 0.65, 0.4), wp.y);
        float curl = pow(max(radial - 0.35, 0.0), 1.65) * uWarpAmount * 0.36 * (0.45 + 0.55 * baseProximity);
        wp.y += curl;
      }

      // Local stress concentration near mid-height & corners
      float midFocus = 1.0 - abs(hNorm - 0.52) * 1.4;
      vStressLocal = clamp(midFocus * 0.75 + length(wp.xz) * 0.28, 0.0, 1.0);

      vWorldPos = wp;
      vWorldNormal = wn;
      vViewDir = normalize(cameraPosition - wp);

      gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
    }
  `;

  const fragmentShader = /* glsl */ `
    varying vec3 vWorldPos;
    varying vec3 vWorldNormal;
    varying vec3 vViewDir;
    varying float vStressLocal;

    uniform float uTime;
    uniform float uSliceY;
    uniform float uSliceActive;
    uniform float uLayerFreq;
    uniform float uSupportsEnabled;
    uniform float uStressAmount;
    uniform float uStressFailure;
    uniform float uThermalPhase;
    uniform float uWarpAmount;

    vec3 heatmapColor(float t) {
      vec3 c0 = vec3(0.08, 0.45, 0.92); // low stress blue
      vec3 c1 = vec3(0.10, 0.85, 0.62); // emerald
      vec3 c2 = vec3(0.98, 0.76, 0.12); // amber
      vec3 c3 = vec3(0.98, 0.20, 0.16); // peak red
      if (t < 0.33) return mix(c0, c1, t / 0.33);
      if (t < 0.66) return mix(c1, c2, (t - 0.33) / 0.33);
      return mix(c2, c3, (t - 0.66) / 0.34);
    }

    void main() {
      // Slice plane clipping in Slice & Preview mode
      if (uSliceActive > 0.5 && vWorldPos.y > uSliceY) {
        discard;
      }

      vec3 N = normalize(vWorldNormal);
      vec3 origN = N;
      if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(vViewDir);

      // Studio 3-point lighting
      vec3 L1 = normalize(vec3(4.5, 7.5, 5.0));
      vec3 L2 = normalize(vec3(-5.0, 3.0, -4.0));
      float diff1 = max(dot(N, L1), 0.0);
      float diff2 = max(dot(N, L2), 0.0);
      vec3 H = normalize(L1 + V);
      float spec = pow(max(dot(N, H), 0.0), 42.0);
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);

      // Base sleek translucent cyan-blue engineering polymer
      vec3 basePolymer = vec3(0.14, 0.66, 0.88);
      vec3 shaded = basePolymer * (0.42 + 0.62 * diff1 + 0.24 * diff2) + vec3(0.55, 0.92, 1.0) * spec * 0.42;

      // Crisp world-space horizontal 3D-printed layer lines!
      float layerWave = sin(vWorldPos.y * uLayerFreq * 6.2831853);
      float layerGroove = smoothstep(0.55, 0.95, layerWave);
      float layerHighlight = smoothstep(0.82, 1.0, layerWave);
      shaded = mix(shaded * 0.82, shaded * 1.14, 1.0 - layerGroove * 0.48);
      shaded += vec3(0.15, 0.72, 0.95) * layerHighlight * 0.18;

      // Real-time steep overhang highlight (> 45 degrees from vertical, above bed)
      // Uses origN.y so downward-facing overhang roofs glow orange/red even through translucent walls!
      float overhangFactor = 0.0;
      if (vWorldPos.y > 0.07 && origN.y < -0.66 && uStressAmount < 0.05 && abs(uThermalPhase) < 0.05) {
        overhangFactor = smoothstep(-0.66, -0.78, origN.y);
        float pulse = 0.80 + 0.20 * sin(uTime * 4.8);
        vec3 warnColor = uSupportsEnabled > 0.5
          ? vec3(0.98, 0.72, 0.18) // supported amber
          : vec3(1.0, 0.26, 0.08); // unsupported warning orange-red
        shaded = mix(shaded, warnColor * (1.05 + 0.35 * pulse), overhangFactor * 0.92);
      }

      // Load test stress heatmap overlay
      if (uStressAmount > 0.01) {
        float stressVal = clamp(vStressLocal * (0.45 + 0.65 * uStressAmount + 0.35 * uStressFailure), 0.0, 1.0);
        vec3 heat = heatmapColor(stressVal);
        shaded = mix(shaded, heat * (0.72 + 0.35 * diff1) + vec3(0.15) * spec, clamp(uStressAmount * 1.1, 0.0, 0.88));
      }

      // Thermal chamber heating/cooling overlay
      if (abs(uThermalPhase) > 0.01) {
        vec3 coldCol = vec3(0.18, 0.74, 1.0);
        vec3 hotCol = vec3(1.0, 0.36, 0.10);
        vec3 thermCol = uThermalPhase > 0.0 ? hotCol : coldCol;
        float intensity = abs(uThermalPhase);
        float edgeGlow = clamp(length(vWorldPos.xz) * 0.65 + uWarpAmount * 0.5, 0.2, 1.0);
        shaded = mix(shaded, thermCol * (0.65 + 0.45 * edgeGlow), intensity * 0.72);
      }

      // Glowing Fresnel slicer rim
      vec3 rimColor = uStressFailure > 0.2
        ? vec3(1.0, 0.25, 0.2)
        : (uThermalPhase > 0.2 ? vec3(1.0, 0.55, 0.18) : vec3(0.32, 0.92, 1.0));
      shaded += rimColor * fresnel * 0.55;

      // Glowing molten active toolpath band right at the Slice & Preview cut height
      float alpha = uSliceActive > 0.5 ? 0.56 : 0.84;
      if (overhangFactor > 0.2) {
        alpha = max(alpha, 0.94);
      }
      if (uSliceActive > 0.5) {
        float distToCut = abs(vWorldPos.y - uSliceY);
        float cutRing = 1.0 - smoothstep(0.0, 0.065, distToCut);
        shaded += vec3(0.25, 0.98, 1.0) * cutRing * 1.45;
        alpha = max(alpha, cutRing * 0.96);
      }

      // Inner backface tint when sliced open (preserve overhang glow on downward roofs)
      if (!gl_FrontFacing && overhangFactor < 0.2) {
        shaded *= 0.68;
        alpha = 0.42;
      }

      gl_FragColor = vec4(shaded, alpha);
    }
  `;

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: true,
  });

  return { material, uniforms };
}

interface Seg2D {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
}

function extractMeshSliceContour(mesh: THREE.Mesh, sliceY: number): Seg2D[] {
  const geom = mesh.geometry;
  const pos = geom.getAttribute('position');
  const index = geom.getIndex();
  const triCount = index ? index.count / 3 : pos.count / 3;
  const mat = mesh.matrixWorld;

  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const segs: Seg2D[] = [];

  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

    v0.fromBufferAttribute(pos, i0).applyMatrix4(mat);
    v1.fromBufferAttribute(pos, i1).applyMatrix4(mat);
    v2.fromBufferAttribute(pos, i2).applyMatrix4(mat);

    const pts: Array<[number, number]> = [];
    const edges: Array<[THREE.Vector3, THREE.Vector3]> = [
      [v0, v1],
      [v1, v2],
      [v2, v0],
    ];
    for (const [a, b] of edges) {
      const da = a.y - sliceY;
      const db = b.y - sliceY;
      if ((da <= 0 && db > 0) || (db <= 0 && da > 0)) {
        const f = da / (da - db);
        pts.push([a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f]);
      }
    }
    if (pts.length === 2) {
      const [p0, p1] = pts;
      if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 1e-4) {
        segs.push({ x1: p0[0], z1: p0[1], x2: p1[0], z2: p1[1] });
      }
    }
  }
  return segs;
}

function isPointInsideContour(px: number, pz: number, segs: Seg2D[]): boolean {
  let crossings = 0;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if ((s.z1 > pz) !== (s.z2 > pz)) {
      const xIntersect = s.x1 + ((pz - s.z1) * (s.x2 - s.x1)) / (s.z2 - s.z1);
      if (px < xIntersect) crossings++;
    }
  }
  return (crossings & 1) === 1;
}

/**
 * Generates glowing 3D internal infill toolpath lines (Honeycomb, Gyroid, Grid)
 * clipped strictly INSIDE the exact horizontal mesh cross-section at sliceY!
 */
export function buildInfillSliceLines(
  mesh: THREE.Mesh | null,
  pattern: InfillPattern,
  density: number,
  sliceY: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  if (!mesh) {
    const empty = new THREE.BufferGeometry();
    empty.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
    return empty;
  }

  const contour = extractMeshSliceContour(mesh, sliceY);
  if (contour.length === 0) {
    const empty = new THREE.BufferGeometry();
    empty.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
    return empty;
  }

  let minX = Infinity, maxX = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const s of contour) {
    positions.push(s.x1, sliceY, s.z1, s.x2, sliceY, s.z2);
    if (s.x1 < minX) minX = s.x1;
    if (s.x1 > maxX) maxX = s.x1;
    if (s.x2 < minX) minX = s.x2;
    if (s.x2 > maxX) maxX = s.x2;
    if (s.z1 < minZ) minZ = s.z1;
    if (s.z1 > maxZ) maxZ = s.z1;
    if (s.z2 < minZ) minZ = s.z2;
    if (s.z2 > maxZ) maxZ = s.z2;
  }

  const spacing = THREE.MathUtils.lerp(0.32, 0.095, (density - 10) / 90);

  const pushClippedSeg = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 0.005) return;
    const sub = Math.max(2, Math.ceil(len / 0.065));
    for (let i = 0; i < sub; i++) {
      const t0 = i / sub;
      const t1 = (i + 1) / sub;
      const ax = x1 + (x2 - x1) * t0;
      const az = z1 + (z2 - z1) * t0;
      const bx = x1 + (x2 - x1) * t1;
      const bz = z1 + (z2 - z1) * t1;
      const mx = (ax + bx) * 0.5;
      const mz = (az + bz) * 0.5;
      if (isPointInsideContour(mx, mz, contour)) {
        positions.push(ax, sliceY, az, bx, sliceY, bz);
      }
    }
  };

  if (pattern === 'grid') {
    for (let x = minX; x <= maxX; x += spacing) {
      pushClippedSeg(x, minZ, x, maxZ);
    }
    for (let z = minZ; z <= maxZ; z += spacing) {
      pushClippedSeg(minX, z, maxX, z);
    }
  } else if (pattern === 'honeycomb') {
    const r = spacing * 0.62;
    const dx = r * 1.5;
    const dz = r * Math.sqrt(3);
    let col = 0;
    for (let x = minX - r; x <= maxX + r; x += dx, col++) {
      const zOff = (col % 2) * (dz * 0.5);
      for (let z = minZ - dz; z <= maxZ + dz; z += dz) {
        const cz = z + zOff;
        for (let k = 0; k < 6; k++) {
          const a0 = (k * Math.PI) / 3;
          const a1 = ((k + 1) * Math.PI) / 3;
          pushClippedSeg(
            x + Math.cos(a0) * r,
            cz + Math.sin(a0) * r,
            x + Math.cos(a1) * r,
            cz + Math.sin(a1) * r,
          );
        }
      }
    }
  } else {
    const phase = sliceY * 4.2;
    const amp = spacing * 0.34;
    const steps = 18;
    for (let z = minZ; z <= maxZ; z += spacing) {
      for (let i = 0; i < steps; i++) {
        const x0 = minX + ((maxX - minX) * i) / steps;
        const x1 = minX + ((maxX - minX) * (i + 1)) / steps;
        const w0 = Math.sin(x0 * (Math.PI / spacing) + phase) * amp;
        const w1 = Math.sin(x1 * (Math.PI / spacing) + phase) * amp;
        pushClippedSeg(x0, z + w0, x1, z + w1);
      }
    }
    for (let x = minX; x <= maxX; x += spacing) {
      for (let i = 0; i < steps; i++) {
        const z0 = minZ + ((maxZ - minZ) * i) / steps;
        const z1 = minZ + ((maxZ - minZ) * (i + 1)) / steps;
        const w0 = Math.cos(z0 * (Math.PI / spacing) - phase) * amp;
        const w1 = Math.cos(z1 * (Math.PI / spacing) - phase) * amp;
        pushClippedSeg(x + w0, z0, x + w1, z1);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geom;
}

/**
 * Generates a crisp precision PEI heated print bed texture with millimeter grid
 * and glowing cyan coordinate markings.
 */
export function createPrintBedTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Dark anodized spring-steel PEI background
  ctx.fillStyle = '#0f1722';
  ctx.fillRect(0, 0, size, size);

  // Subtle brushed texture noise
  ctx.fillStyle = 'rgba(255,255,255,0.015)';
  for (let y = 0; y < size; y += 4) {
    ctx.fillRect(0, y, size, 1);
  }

  // Minor grid (20 divisions)
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  const minorStep = size / 20;
  for (let i = 0; i <= 20; i++) {
    const p = i * minorStep;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major grid (5 divisions)
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
  ctx.lineWidth = 2;
  const majorStep = size / 4;
  for (let i = 0; i <= 4; i++) {
    const p = i * majorStep;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Center crosshair
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(size * 0.5 - 42, size * 0.5);
  ctx.lineTo(size * 0.5 + 42, size * 0.5);
  ctx.moveTo(size * 0.5, size * 0.5 - 42);
  ctx.lineTo(size * 0.5, size * 0.5 + 42);
  ctx.stroke();

  // Outer glowing border
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  // Build plate coordinate legend
  ctx.fillStyle = 'rgba(125, 211, 252, 0.78)';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('220 × 220 mm PEI BUILD PLATE', 32, size - 32);
  ctx.fillText('X+', size - 68, size * 0.5 - 12);
  ctx.fillText('Z+', size * 0.5 + 14, 44);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
