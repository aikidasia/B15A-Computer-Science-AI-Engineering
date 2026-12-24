import { ContractDef, StratumType } from '../types';

/**
 * 3 Progressive Engineering Contracts:
 * 1. Riverfront Footbridge (Site Investigation + Foundation & Liquefaction Quake Test + Interactive Tutorial)
 * 2. Harbor Subway Tunnel (Site Investigation + Pressurized TBM Steering beneath Riverbed)
 * 3. Metro Bay Crossing (Full 3-Phase Master Contract: Investigation -> Station Foundation -> Sub-River TBM)
 */
export const CONTRACTS: ContractDef[] = [
  {
    id: 1,
    name: 'Riverfront Footbridge',
    subtitle: 'Investigate loose wet sand and anchor a bridge against earthquake liquefaction.',
    budget: 120, // in $k
    requiredBorings: 2,
    hasFoundationPhase: true,
    hasTbmPhase: false,
    quakeMagnitude: 6.2,
    riverRange: [0.68, 0.96],
    riverDepthM: 5,
    strata: [
      {
        type: 'topsoil',
        topProfile: [0, 0, 0, 0, 0],
        bottomProfile: [5, 5, 4, 3, 4],
      },
      {
        type: 'loose_wet_sand',
        topProfile: [5, 5, 4, 3, 4],
        bottomProfile: [18, 20, 19, 16, 15],
      },
      {
        type: 'clay',
        topProfile: [18, 20, 19, 16, 15],
        bottomProfile: [26, 27, 25, 24, 24],
      },
      {
        type: 'granite',
        topProfile: [26, 27, 25, 24, 24],
        bottomProfile: [40, 40, 40, 40, 40],
      },
    ],
    waterPockets: [],
    foundationSlots: [
      { id: 'pier_west', label: 'West Bridge Pier', xNorm: 0.28, structure: 'bridge_pier' },
      { id: 'pier_east', label: 'East Bridge Pier', xNorm: 0.56, structure: 'bridge_pier' },
    ],
  },
  {
    id: 2,
    name: 'Harbor Subway Tunnel',
    subtitle: 'Steer a pressurized TBM beneath the river while avoiding water pockets & sinkholes.',
    budget: 140,
    requiredBorings: 3,
    hasFoundationPhase: false,
    hasTbmPhase: true,
    quakeMagnitude: 0,
    riverRange: [0.22, 0.78],
    riverDepthM: 8,
    strata: [
      {
        type: 'topsoil',
        topProfile: [0, 0, 0, 0, 0],
        bottomProfile: [4, 4, 3, 4, 4],
      },
      {
        type: 'loose_wet_sand',
        topProfile: [4, 4, 3, 4, 4],
        bottomProfile: [14, 15, 16, 14, 13],
      },
      {
        type: 'clay',
        topProfile: [14, 15, 16, 14, 13],
        bottomProfile: [26, 28, 29, 27, 25],
      },
      {
        type: 'dense_sand',
        topProfile: [26, 28, 29, 27, 25],
        bottomProfile: [33, 34, 34, 33, 32],
      },
      {
        type: 'granite',
        topProfile: [33, 34, 34, 33, 32],
        bottomProfile: [40, 40, 40, 40, 40],
      },
    ],
    waterPockets: [
      { id: 'wp_1', xNorm: 0.38, depthM: 21, radiusXNorm: 0.055, radiusM: 3.6, pressureBar: 4.5 },
      { id: 'wp_2', xNorm: 0.64, depthM: 27, radiusXNorm: 0.06, radiusM: 3.8, pressureBar: 5.0 },
    ],
    foundationSlots: [],
    tbmStartDepthM: 20,
    tbmTargetDepthM: 22,
    tbmTargetXNorm: 0.90,
  },
  {
    id: 3,
    name: 'Metro Bay Crossing',
    subtitle: 'Stabilize a waterfront subway station against a 6.8 quake, then bore the river tunnel into it!',
    budget: 185,
    requiredBorings: 3,
    hasFoundationPhase: true,
    hasTbmPhase: true,
    quakeMagnitude: 6.8,
    riverRange: [0.16, 0.64],
    riverDepthM: 9,
    strata: [
      {
        type: 'topsoil',
        topProfile: [0, 0, 0, 0, 0],
        bottomProfile: [4, 3, 3, 4, 4],
      },
      {
        type: 'loose_wet_sand',
        topProfile: [4, 3, 3, 4, 4],
        bottomProfile: [13, 15, 16, 19, 18],
      },
      {
        type: 'clay',
        topProfile: [13, 15, 16, 19, 18],
        bottomProfile: [24, 26, 27, 27, 26],
      },
      {
        type: 'dense_sand',
        topProfile: [24, 26, 27, 27, 26],
        bottomProfile: [31, 32, 33, 31, 30],
      },
      {
        type: 'granite',
        topProfile: [31, 32, 33, 31, 30],
        bottomProfile: [40, 40, 40, 40, 40],
      },
    ],
    waterPockets: [
      { id: 'wp_3a', xNorm: 0.32, depthM: 22, radiusXNorm: 0.055, radiusM: 3.5, pressureBar: 4.8 },
      { id: 'wp_3b', xNorm: 0.54, depthM: 19, radiusXNorm: 0.055, radiusM: 3.6, pressureBar: 4.9 },
      { id: 'wp_3c', xNorm: 0.68, depthM: 29, radiusXNorm: 0.05, radiusM: 3.2, pressureBar: 5.2 },
    ],
    foundationSlots: [
      { id: 'metro_station', label: 'East Metro Station', xNorm: 0.84, structure: 'subway_station' },
    ],
    tbmStartDepthM: 21,
    tbmTargetDepthM: 24,
    tbmTargetXNorm: 0.84,
  },
];

/** Linearly interpolate a depth profile array (length N across xNorm 0..1) */
export function sampleProfile(profile: number[], xNorm: number): number {
  const clamped = Math.max(0, Math.min(1, xNorm));
  const maxIdx = profile.length - 1;
  const f = clamped * maxIdx;
  const i0 = Math.floor(f);
  const i1 = Math.min(maxIdx, i0 + 1);
  const t = f - i0;
  return profile[i0] * (1 - t) + profile[i1] * t;
}

/** Query which stratum exists at (xNorm, depthM) for a contract */
export function getStratumAt(contract: ContractDef, xNorm: number, depthM: number): StratumType {
  if (
    contract.riverRange &&
    contract.riverDepthM &&
    xNorm >= contract.riverRange[0] &&
    xNorm <= contract.riverRange[1]
  ) {
    // Smooth river channel curve
    const mid = (contract.riverRange[0] + contract.riverRange[1]) * 0.5;
    const halfW = (contract.riverRange[1] - contract.riverRange[0]) * 0.5;
    const u = (xNorm - mid) / Math.max(0.001, halfW);
    const localRiverDepth = contract.riverDepthM * Math.max(0, 1 - u * u);
    if (depthM < localRiverDepth) {
      return 'river';
    }
  }
  for (const band of contract.strata) {
    const top = sampleProfile(band.topProfile, xNorm);
    const bot = sampleProfile(band.bottomProfile, xNorm);
    if (depthM >= top && depthM <= bot) {
      return band.type;
    }
  }
  return 'granite';
}

/** Compute the top depth of granite bedrock at xNorm */
export function getBedrockDepthAt(contract: ContractDef, xNorm: number): number {
  const granite = contract.strata.find((b) => b.type === 'granite');
  if (!granite) return 30;
  return sampleProfile(granite.topProfile, xNorm);
}
