import * as THREE from 'three';
import type {
  ChallengeSpec,
  LiveMetrics,
  PrintSettings,
  TestOutcome,
} from './types';

export interface GeometryAnalysis {
  maxOverhangDeg: number;
  overhangAreaRatio: number;
  supportPoints: THREE.Vector3[];
  boundingSize: THREE.Vector3;
}

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _cb = new THREE.Vector3();
const _ab = new THREE.Vector3();
const _normal = new THREE.Vector3();
const _centroid = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();

/**
 * Computes exact overhang angle and support anchor points directly from the
 * rotated 3D mesh's triangle normals in world space (Y-up build plate).
 */
export function analyzeMeshOrientation(
  geometry: THREE.BufferGeometry | null,
  settings: PrintSettings,
): GeometryAnalysis {
  if (!geometry) {
    return {
      maxOverhangDeg: 0,
      overhangAreaRatio: 0,
      supportPoints: [],
      boundingSize: new THREE.Vector3(1.5, 1.5, 1.5),
    };
  }

  _euler.set(
    THREE.MathUtils.degToRad(settings.orientation.pitch),
    THREE.MathUtils.degToRad(settings.orientation.yaw),
    THREE.MathUtils.degToRad(settings.orientation.roll),
    'YXZ',
  );
  _quat.setFromEuler(_euler);

  const pos = geometry.getAttribute('position');
  const index = geometry.getIndex();
  const triCount = index ? index.count / 3 : pos.count / 3;

  // First pass: find minY and bounding box after rotation
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    _vA.fromBufferAttribute(pos, i).applyQuaternion(_quat);
    if (_vA.x < minX) minX = _vA.x;
    if (_vA.x > maxX) maxX = _vA.x;
    if (_vA.y < minY) minY = _vA.y;
    if (_vA.y > maxY) maxY = _vA.y;
    if (_vA.z < minZ) minZ = _vA.z;
    if (_vA.z > maxZ) maxZ = _vA.z;
  }

  const yOffset = -minY;
  const partHeight = Math.max(0.1, maxY - minY);
  let totalArea = 0;
  let steepArea = 0;
  let maxOverhangDeg = 0;

  // Grid-bucket support points so pillars are evenly spaced
  const supportGrid = new Map<string, THREE.Vector3>();
  const cell = 0.28;

  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

    _vA.fromBufferAttribute(pos, i0).applyQuaternion(_quat);
    _vB.fromBufferAttribute(pos, i1).applyQuaternion(_quat);
    _vC.fromBufferAttribute(pos, i2).applyQuaternion(_quat);

    _cb.subVectors(_vC, _vB);
    _ab.subVectors(_vA, _vB);
    _normal.crossVectors(_cb, _ab);
    const area = _normal.length() * 0.5;
    if (area < 1e-6) continue;
    _normal.normalize();
    totalArea += area;

    _centroid.copy(_vA).add(_vB).add(_vC).multiplyScalar(1 / 3);
    const heightAboveBed = _centroid.y + yOffset;

    // Ignore faces resting directly on the build plate (height < 0.08)
    if (heightAboveBed > 0.09 && _normal.y < -0.05) {
      // Overhang angle from vertical: 0 deg = vertical wall, 45 deg = 45 deg overhang, 90 deg = horizontal ceiling
      const overhangDeg = THREE.MathUtils.radToDeg(
        Math.asin(THREE.MathUtils.clamp(-_normal.y, 0, 1)),
      );
      if (overhangDeg > maxOverhangDeg && area > 0.0005) {
        maxOverhangDeg = overhangDeg;
      }
      if (overhangDeg > 47) {
        steepArea += area;
        const gx = Math.round(_centroid.x / cell);
        const gz = Math.round(_centroid.z / cell);
        const key = `${gx},${gz}`;
        const existing = supportGrid.get(key);
        const pt = new THREE.Vector3(_centroid.x, heightAboveBed, _centroid.z);
        if (!existing || pt.y < existing.y) {
          supportGrid.set(key, pt);
        }
      }
    }
  }

  return {
    maxOverhangDeg: Math.round(maxOverhangDeg),
    overhangAreaRatio: totalArea > 0 ? steepArea / totalArea : 0,
    supportPoints: Array.from(supportGrid.values()),
    boundingSize: new THREE.Vector3(maxX - minX, partHeight, maxZ - minZ),
  };
}

/**
 * Computes real-time additive-manufacturing metrics for the HUD and stress tests.
 */
export function computeMetrics(
  challenge: ChallengeSpec,
  settings: PrintSettings,
  analysis: GeometryAnalysis,
): LiveMetrics {
  const { infillPattern, infillDensity, autoSupports, brimEnabled } = settings;

  // 1. Anisotropic Layer Alignment:
  // Layers are horizontal (normal = World Up (0,1,0)).
  // If the primary tensile load vector is parallel to the horizontal layers (dot(loadWorld, UP) == 0),
  // continuous polymer fibers carry the load -> 100% alignment!
  // If the load pulls straight up across layers (|dot| == 1), weak inter-layer bonds fail -> ~38% alignment!
  _euler.set(
    THREE.MathUtils.degToRad(settings.orientation.pitch),
    THREE.MathUtils.degToRad(settings.orientation.yaw),
    THREE.MathUtils.degToRad(settings.orientation.roll),
    'YXZ',
  );
  _quat.setFromEuler(_euler);

  const loadWorld = new THREE.Vector3(...challenge.loadAxisLocal)
    .normalize()
    .applyQuaternion(_quat);
  const crossLayerComponent = Math.abs(loadWorld.y); // 0 = along layers (best), 1 = across layers (worst)
  const layerAlignmentScore = Math.round(
    THREE.MathUtils.clamp((1 - crossLayerComponent * 0.62) * 100, 32, 100),
  );

  // 2. Infill Strength & Efficiency:
  // Diminishing returns above 40% density; pattern matters for multi-axis loads
  const patternMultiplier =
    challenge.testType === 'multiaxis'
      ? infillPattern === 'gyroid'
        ? 1.06
        : infillPattern === 'honeycomb'
          ? 1.03
          : 0.82
      : infillPattern === 'honeycomb'
        ? 1.04
        : infillPattern === 'gyroid'
          ? 1.02
          : 0.90;

  const densityCurve = 0.56 + 0.44 * Math.pow(infillDensity / 100, 0.52);
  const infillStrengthScore = Math.round(
    THREE.MathUtils.clamp(densityCurve * patternMultiplier * 100, 40, 100),
  );

  // 3. Overhang structural penalty if unprinted steep overhangs droop without supports
  const unsupportedSteep =
    !autoSupports && analysis.maxOverhangDeg > challenge.maxOverhangWithoutSupports;
  const overhangPenalty = unsupportedSteep
    ? Math.min(34, (analysis.maxOverhangDeg - 45) * 0.72 + analysis.overhangAreaRatio * 80)
    : 0;

  // 4. Combined Estimated Layer Strength
  const rawStrength =
    layerAlignmentScore * 0.60 + infillStrengthScore * 0.40 - overhangPenalty;
  const estimatedStrength = Math.round(THREE.MathUtils.clamp(rawStrength, 18, 99));

  // 5. Thermal Warping Resistance (crucial in Challenge 3):
  // - Very high infill (>55%) increases internal thermal contraction/shrinkage stress
  // - Very low infill (<15%) lacks wall stiffness
  // - Honeycomb / Gyroid distribute thermal stress much better than Grid
  // - Bed Adhesion Brim gives a major anchor bonus (+24)
  // - Large unsupported overhangs warp badly
  const densityThermalScore =
    infillDensity >= 15 && infillDensity <= 40
      ? 92
      : infillDensity < 15
        ? 72
        : Math.max(46, 92 - (infillDensity - 40) * 0.85);
  const patternThermalBonus =
    infillPattern === 'gyroid' ? 10 : infillPattern === 'honeycomb' ? 8 : -8;
  const brimBonus = brimEnabled ? 22 : -12;
  const supportThermalBonus = autoSupports
    ? 6
    : analysis.maxOverhangDeg > 52
      ? -18
      : 4;
  const thermalResistance = Math.round(
    THREE.MathUtils.clamp(
      densityThermalScore * 0.78 + patternThermalBonus + brimBonus + supportThermalBonus,
      15,
      99,
    ),
  );

  // 6. Filament Mass & Print Time:
  const infillMassFactor =
    infillPattern === 'honeycomb' ? 1.05 : infillPattern === 'gyroid' ? 1.08 : 0.96;
  const infillMassG =
    challenge.baseShellMassG * 0.78 * (infillDensity / 100) * infillMassFactor;
  const supportMassG = autoSupports
    ? Math.max(4.5, analysis.supportPoints.length * 1.15 + analysis.overhangAreaRatio * 34)
    : 0;
  const brimMassG = brimEnabled ? 2.4 : 0;
  const filamentMassG =
    Math.round((challenge.baseShellMassG + infillMassG + supportMassG + brimMassG) * 10) / 10;

  const patternTimeFactor =
    infillPattern === 'gyroid' ? 1.16 : infillPattern === 'honeycomb' ? 1.10 : 0.95;
  const heightTimeFactor = 0.82 + analysis.boundingSize.y * 0.16;
  const infillTimeMin =
    challenge.basePrintTimeMin * 0.72 * (infillDensity / 100) * patternTimeFactor;
  const supportTimeMin = autoSupports ? supportMassG * 2.1 : 0;
  const brimTimeMin = brimEnabled ? 4 : 0;
  const printTimeMin = Math.round(
    (challenge.basePrintTimeMin * heightTimeFactor) +
      infillTimeMin +
      supportTimeMin +
      brimTimeMin,
  );

  return {
    printTimeMin,
    filamentMassG,
    maxOverhangDeg: analysis.maxOverhangDeg,
    overhangAreaRatio: analysis.overhangAreaRatio,
    layerAlignmentScore,
    infillStrengthScore,
    estimatedStrength,
    thermalResistance,
    supportMassG: Math.round(supportMassG * 10) / 10,
    brimMassG,
  };
}

/**
 * Evaluates Pass/Fail for the active challenge with plain-language educational reasons.
 */
export function evaluateChallenge(
  challenge: ChallengeSpec,
  settings: PrintSettings,
  metrics: LiveMetrics,
): TestOutcome {
  const reasons: Array<{ label: string; ok: boolean; detail: string }> = [];
  let failureMode: TestOutcome['failureMode'] = 'none';

  const overhangOk =
    settings.autoSupports || metrics.maxOverhangDeg <= challenge.maxOverhangWithoutSupports;
  const massOk = metrics.filamentMassG <= challenge.maxMassBudgetG;
  const timeOk = metrics.printTimeMin <= challenge.maxTimeBudgetMin;
  const strengthOk = metrics.estimatedStrength >= challenge.minStrengthRequired;
  const thermalOk =
    challenge.testType !== 'thermal' ||
    metrics.thermalResistance >= challenge.minThermalRequired;

  // Overhang reason
  if (overhangOk) {
    reasons.push({
      label: 'Overhang Geometry',
      ok: true,
      detail: settings.autoSupports
        ? `Auto-Supports held the ${metrics.maxOverhangDeg}° overhang cleanly.`
        : `Max overhang (${metrics.maxOverhangDeg}°) stayed within the safe 45° self-supporting angle!`,
    });
  } else {
    failureMode = 'overhang';
    reasons.push({
      label: 'Steep Overhang Droop',
      ok: false,
      detail: `Unsupported ${metrics.maxOverhangDeg}° overhang drooped during printing! Tilt the part (e.g. 45° Pitch) or enable Auto-Supports.`,
    });
  }

  // Layer alignment / strength reason
  if (strengthOk) {
    reasons.push({
      label: 'Anisotropic Layer Strength',
      ok: true,
      detail: `Layer alignment (${metrics.layerAlignmentScore}%) & ${settings.infillDensity}% ${capitalize(settings.infillPattern)} infill hit ${metrics.estimatedStrength}% strength (target ${challenge.minStrengthRequired}%).`,
    });
  } else {
    if (metrics.layerAlignmentScore < 72) {
      failureMode = 'delamination';
      reasons.push({
        label: 'Layer Delamination!',
        ok: false,
        detail: `Peak tensile stress pulled right across the horizontal layer lines (${metrics.layerAlignmentScore}% alignment), snapping layers apart. Rotate the part so layers run along the load!`,
      });
    } else {
      failureMode = failureMode === 'none' ? 'infill' : failureMode;
      reasons.push({
        label: 'Insufficient Infill Strength',
        ok: false,
        detail: `Strength reached ${metrics.estimatedStrength}% (needed ${challenge.minStrengthRequired}%). Try 20%–35% Honeycomb or Gyroid infill for multi-directional support.`,
      });
    }
  }

  // Thermal reason (Challenge 3)
  if (challenge.testType === 'thermal') {
    if (thermalOk) {
      reasons.push({
        label: 'Thermal Warping Resistance',
        ok: true,
        detail: `Part survived -20°C to +85°C cycling at ${metrics.thermalResistance}% resistance with minimal corner curl!`,
      });
    } else {
      failureMode = 'warping';
      const tip = !settings.brimEnabled
        ? 'Enable Bed Adhesion Brim to anchor the corners, and keep infill near 20%–35% Honeycomb or Gyroid.'
        : 'High infill density shrinks harder during rapid cooling—lower infill to 20%–35% Honeycomb or Gyroid!';
      reasons.push({
        label: 'Thermal Corner Warping!',
        ok: false,
        detail: `Rapid temperature swings curled the base corners (${metrics.thermalResistance}% resistance, target ${challenge.minThermalRequired}%). ${tip}`,
      });
    }
  }

  // Budget reason
  if (massOk && timeOk) {
    reasons.push({
      label: 'Filament & Time Budget',
      ok: true,
      detail: `Used ${metrics.filamentMassG}g (limit ${challenge.maxMassBudgetG}g) and ${formatMinutes(metrics.printTimeMin)} (limit ${formatMinutes(challenge.maxTimeBudgetMin)}).`,
    });
  } else {
    if (failureMode === 'none') failureMode = 'budget';
    reasons.push({
      label: 'Over Print Budget',
      ok: false,
      detail: `Exceeded budget (${metrics.filamentMassG}g / ${challenge.maxMassBudgetG}g max, ${formatMinutes(metrics.printTimeMin)} / ${formatMinutes(challenge.maxTimeBudgetMin)} max). Lower infill density or orient to avoid heavy supports!`,
    });
  }

  const passed = overhangOk && massOk && timeOk && strengthOk && thermalOk;

  let stars = 0;
  let scoreGained = 0;
  if (passed) {
    const massMargin = 1 - metrics.filamentMassG / challenge.maxMassBudgetG;
    const strengthMargin = (metrics.estimatedStrength - challenge.minStrengthRequired) / 25;
    const efficiency = massMargin * 0.55 + Math.max(0, strengthMargin) * 0.45;
    stars = efficiency >= 0.24 ? 3 : efficiency >= 0.10 ? 2 : 1;
    scoreGained = Math.round(500 + stars * 150 + Math.max(0, massMargin) * 300);
  }

  const headline = passed
    ? stars === 3
      ? 'Optimal Engineering Print!'
      : 'Structural Test Passed!'
    : failureMode === 'delamination'
      ? 'Failed: Layer Delamination'
      : failureMode === 'warping'
        ? 'Failed: Thermal Warping'
        : failureMode === 'overhang'
          ? 'Failed: Steep Overhang Collapse'
          : failureMode === 'budget'
            ? 'Failed: Over Material Budget'
            : 'Failed: Structural Yield';

  const summary = passed
    ? `Your ${challenge.partName} survived the test with ${metrics.estimatedStrength}% strength using only ${metrics.filamentMassG}g of filament.`
    : 'Review the engineering diagnostics below and adjust orientation, infill, or supports before re-testing.';

  return {
    passed,
    stars,
    scoreGained,
    headline,
    summary,
    reasons,
    failureMode,
    metricsSnapshot: metrics,
  };
}

export function formatMinutes(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = Math.round(totalMin % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
