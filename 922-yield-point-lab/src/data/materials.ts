import type { MaterialId, MaterialSpec, SamplePhase } from '../types';

export const MATERIALS: Record<MaterialId, MaterialSpec> = {
  steel: {
    id: 'steel',
    name: 'Structural Steel (A36)',
    shortName: 'Steel',
    subtitle: 'High Strength • Ductile',
    youngsModulusGPa: 200,
    yieldStrengthMPa: 250,
    utsMPa: 450,
    yieldStrainPct: 1.5, // Scaled slightly on chart for clear elastic-slope visibility
    utsStrainPct: 16.0,
    fractureStrainPct: 24.0,
    densityGCm3: 7.85,
    maxTempC: 600,
    ductilityClass: 'Ductile',
    graphMaxMPa: 520,
    graphMaxStrainPct: 28,
    visualMaxTravel: 0.72,
    maxNecking: 0.44,
    baseColor: 0x7b8ea3,
    highlightColor: 0xd0dfed,
    edgeColor: 0x3b4856,
    accentCss: '#60a5fa',
    summary: 'Super stiff and very strong. Stretches and visibly narrows (necks) long before snapping—giving engineers a clear warning!',
  },
  aluminum: {
    id: 'aluminum',
    name: 'Aerospace Aluminum (6061)',
    shortName: 'Aluminum',
    subtitle: 'Lightweight • Ductile',
    youngsModulusGPa: 70,
    yieldStrengthMPa: 275,
    utsMPa: 310,
    yieldStrainPct: 2.2,
    utsStrainPct: 10.5,
    fractureStrainPct: 15.0,
    densityGCm3: 2.70,
    maxTempC: 300,
    ductilityClass: 'Ductile',
    graphMaxMPa: 380,
    graphMaxStrainPct: 18,
    visualMaxTravel: 0.56,
    maxNecking: 0.34,
    baseColor: 0xb8c7d4,
    highlightColor: 0xf1f6fa,
    edgeColor: 0x627382,
    accentCss: '#38bdf8',
    summary: 'Almost 3× lighter than steel with high yield strength and reliable ductile bend—ideal for aircraft wings!',
  },
  glass: {
    id: 'glass',
    name: 'Borosilicate Glass (Ceramic)',
    shortName: 'Glass',
    subtitle: 'Heatproof • Brittle',
    youngsModulusGPa: 65,
    yieldStrengthMPa: null,
    utsMPa: 180,
    yieldStrainPct: 0.85,
    utsStrainPct: 0.85,
    fractureStrainPct: 0.85,
    densityGCm3: 2.23,
    maxTempC: 1200,
    ductilityClass: 'Brittle',
    graphMaxMPa: 240,
    graphMaxStrainPct: 4.0,
    visualMaxTravel: 0.14,
    maxNecking: 0.0,
    baseColor: 0x67d4e8,
    highlightColor: 0xdcf8ff,
    edgeColor: 0x1e6c7d,
    accentCss: '#22d3ee',
    summary: 'Rigid and withstands extreme heat up to 1200°C, but has zero plastic bend—it snaps suddenly with no warning!',
  },
  rubber: {
    id: 'rubber',
    name: 'Vulcanized Rubber',
    shortName: 'Rubber',
    subtitle: 'Hyper-Elastic • Stretchy',
    youngsModulusGPa: 0.05,
    yieldStrengthMPa: 18.5,
    utsMPa: 22.0,
    yieldStrainPct: 125.0,
    utsStrainPct: 146.0,
    fractureStrainPct: 150.0,
    densityGCm3: 1.20,
    maxTempC: 120,
    ductilityClass: 'Elastomer',
    graphMaxMPa: 28,
    graphMaxStrainPct: 165,
    visualMaxTravel: 0.96,
    maxNecking: 0.24,
    baseColor: 0x3b404c,
    highlightColor: 0x697285,
    edgeColor: 0x1b1e26,
    accentCss: '#f59e0b',
    summary: 'Ultra-low stiffness lets it stretch over 120% and still snap right back to its original shape until sudden failure.',
  },
};

export const MATERIAL_ORDER: MaterialId[] = ['steel', 'aluminum', 'glass', 'rubber'];

/**
 * Evaluates the virgin loading envelope stress (MPa) at a given strain (%).
 * Accounts for fatigueDamage (0..1) which lowers fracture ductility and UTS slightly.
 */
export function evaluateEnvelopeStress(
  mat: MaterialSpec,
  strainPct: number,
  fatigueDamage: number
): number {
  const s = Math.max(0, strainPct);
  const dmgFactor = Math.max(0.55, 1 - fatigueDamage * 0.42);
  const effUts = mat.utsMPa * dmgFactor;

  if (mat.id === 'glass') {
    const slope = mat.utsMPa / mat.fractureStrainPct;
    return Math.min(effUts, s * slope);
  }

  if (mat.id === 'rubber') {
    // Classic elastomer J-curve: gentle initial slope, stiffening near ultimate stretch
    const u = Math.min(1.05, s / mat.fractureStrainPct);
    const base = mat.utsMPa * (0.45 * u + 0.15 * Math.sin(u * Math.PI) + 0.55 * Math.pow(u, 3.2));
    return Math.min(effUts, base * dmgFactor);
  }

  // Ductile metals (Steel & Aluminum)
  const yieldS = mat.yieldStrengthMPa ?? mat.utsMPa;
  const effYield = yieldS * Math.max(0.75, 1 - fatigueDamage * 0.22);

  if (s <= mat.yieldStrainPct) {
    return (effYield / mat.yieldStrainPct) * s;
  }

  const effUtsStrain = mat.utsStrainPct * Math.max(0.65, 1 - fatigueDamage * 0.3);
  if (s <= effUtsStrain) {
    // Smooth strain hardening curve from yield to UTS
    const t = (s - mat.yieldStrainPct) / Math.max(0.01, effUtsStrain - mat.yieldStrainPct);
    const curve = 1 - Math.pow(1 - t, 2.2);
    return effYield + (effUts - effYield) * curve;
  }

  // Necking / engineering stress drop from UTS to fracture
  const effFracStrain = getEffectiveFractureStrain(mat, fatigueDamage);
  const t = Math.min(1, (s - effUtsStrain) / Math.max(0.01, effFracStrain - effUtsStrain));
  const dropRatio = mat.id === 'steel' ? 0.18 : 0.14;
  return effUts * (1 - dropRatio * t * t);
}

export function getEffectiveFractureStrain(mat: MaterialSpec, fatigueDamage: number): number {
  // Brittle glass is extra sensitive to fatigue micro-cracks
  const sensitivity = mat.id === 'glass' ? 0.55 : mat.id === 'rubber' ? 0.28 : 0.35;
  return Math.max(mat.yieldStrainPct * 0.55, mat.fractureStrainPct * (1 - fatigueDamage * sensitivity));
}

export function getElasticSlopeMPaPerPct(mat: MaterialSpec): number {
  if (mat.id === 'rubber') {
    return (mat.yieldStrengthMPa ?? 18) / mat.yieldStrainPct;
  }
  const refStress = mat.yieldStrengthMPa ?? mat.utsMPa;
  return refStress / mat.yieldStrainPct;
}

export function classifyPhase(
  mat: MaterialSpec,
  strainPct: number,
  peakStrainPct: number,
  fractured: boolean,
  fatigueDamage: number
): SamplePhase {
  if (fractured) return 'fractured';
  const effFrac = getEffectiveFractureStrain(mat, fatigueDamage);
  const ratio = strainPct / Math.max(0.01, effFrac);

  if (ratio >= 0.84) return 'critical';
  if (mat.id === 'glass') {
    return ratio >= 0.72 ? 'critical' : 'elastic';
  }
  if (mat.id === 'rubber') {
    if (strainPct >= mat.yieldStrainPct) return 'critical';
    return 'elastic';
  }
  if (strainPct >= mat.utsStrainPct * Math.max(0.65, 1 - fatigueDamage * 0.3)) {
    return 'necking';
  }
  if (peakStrainPct > mat.yieldStrainPct || strainPct > mat.yieldStrainPct) {
    return 'yielding';
  }
  return 'elastic';
}
