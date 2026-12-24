import {
  AeroMetrics,
  AeroParams,
  AiVisionMetrics,
  AiVisionParams,
  HardwareMetrics,
  HardwareParams,
  MeshLink,
  MeshMetrics,
  MeshNode,
} from './types';

// Normalized [0..1] coordinates aligned precisely with coastal_map.png mainland & 3 islands
export const MESH_NODES: MeshNode[] = [
  { id: 'base', label: 'Base Command', kind: 'base', x: 0.21, y: 0.44 },
  { id: 'relay_n', label: 'North Buoy', kind: 'relay', x: 0.50, y: 0.24 },
  { id: 'relay_s', label: 'South Buoy', kind: 'relay', x: 0.52, y: 0.65 },
  { id: 'c_harbor', label: 'Harbor Clinic', kind: 'community', x: 0.83, y: 0.26, lowLight: false, population: 140 },
  { id: 'c_ridge', label: 'Beacon Ridge', kind: 'community', x: 0.66, y: 0.54, lowLight: true, population: 215 },
  { id: 'c_cove', label: 'Coral Cove', kind: 'community', x: 0.84, y: 0.77, lowLight: true, population: 165 },
];

// Fragile initial single-path chain (fails relay dropout test!)
export const INITIAL_MESH_LINKS: MeshLink[] = [
  { a: 'base', b: 'relay_n' },
  { a: 'relay_n', b: 'c_harbor' },
  { a: 'c_harbor', b: 'c_ridge' },
  { a: 'c_ridge', b: 'c_cove' },
];

export const DEFAULT_HARDWARE: HardwareParams = {
  batteryMah: 5500,
  pcbPowerMode: 'eco',
  payloadKg: 1.0,
};

export const DEFAULT_AERO: AeroParams = {
  wingspanM: 1.4,
  airfoilAngleDeg: 12,
  cruiseSpeedKts: 26,
};

export const DEFAULT_AI: AiVisionParams = {
  confidenceThreshold: 0.85,
  lowLightSamplePct: 15,
  thermalFusion: false,
};

export function linkKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function hasLink(links: MeshLink[], a: string, b: string): boolean {
  const k = linkKey(a, b);
  return links.some((l) => linkKey(l.a, l.b) === k);
}

export function evaluateHardware(params: HardwareParams): HardwareMetrics {
  const batteryWh = Math.round((params.batteryMah * 22.2) / 1000);
  const batteryWeightKg = Number(((params.batteryMah / 5000) * 0.92).toFixed(2));
  const frameAndPcbKg = 1.42;
  const totalWeightKg = Number((frameAndPcbKg + batteryWeightKg + params.payloadKg).toFixed(2));
  const maxTakeoffKg = 4.4;

  const pcbWatts =
    params.pcbPowerMode === 'eco' ? 38 : params.pcbPowerMode === 'balanced' ? 56 : 82;
  const aiComputeReady = params.pcbPowerMode !== 'eco';

  // Net usable power budget after PCB avionics overhead over a 1.15h mission
  const powerBudgetWh = Math.max(0, Math.round(batteryWh - pcbWatts * 0.65));

  let bottleneck: string | null = null;
  let hint: string | null = null;

  if (params.payloadKg < 1.2) {
    bottleneck = 'payload';
    hint =
      'Medical payload is too small! Increase Payload to at least 1.2 kg so the fleet carries enough aid kits for all three communities.';
  } else if (totalWeightKg > maxTakeoffKg) {
    bottleneck = 'weight';
    hint = `Total takeoff weight (${totalWeightKg.toFixed(2)} kg) exceeds the ${maxTakeoffKg.toFixed(1)} kg rotor lift limit! Try reducing battery size slightly or trimming extra payload.`;
  } else if (!aiComputeReady) {
    bottleneck = 'pcb';
    hint =
      'Eco PCB mode does not supply enough power for the Station 3 AI Vision processor. Switch the PCB power profile to Balanced (56 W).';
  } else if (powerBudgetWh < 140) {
    bottleneck = 'battery';
    hint =
      'Usable Power Budget is under 140 Wh—not enough for a coastal round trip! Increase LiPo battery capacity (around 8,000–9,500 mAh) or switch PCB off Overclock.';
  }

  return {
    batteryWh,
    batteryWeightKg,
    totalWeightKg,
    maxTakeoffKg,
    pcbWatts,
    aiComputeReady,
    powerBudgetWh,
    maxWeightKg: totalWeightKg,
    bottleneck,
    hint,
    passed: bottleneck === null,
  };
}

export function evaluateAero(params: AeroParams, hw: HardwareMetrics): AeroMetrics {
  const weightPenalty = Math.max(0, (hw.totalWeightKg - 3.6) * 6.5);
  const stallRisk = params.airfoilAngleDeg > 10;

  // Lift-to-drag peaks around wingspan 2.0-2.3m and airfoil 5-8 deg
  const spanFactor = 1.0 - Math.abs(params.wingspanM - 2.1) * 0.24;
  const angleFactor = stallRisk
    ? 0.55 - (params.airfoilAngleDeg - 10) * 0.08
    : 1.0 - Math.abs(params.airfoilAngleDeg - 6.5) * 0.075;
  const speedDragPenalty = Math.pow(Math.max(0, params.cruiseSpeedKts - 36) / 22, 2) * 0.25;

  const liftToDrag = Number(
    Math.max(3.5, 14.8 * spanFactor * angleFactor * (1 - speedDragPenalty)).toFixed(1)
  );

  // Flight stability in 35-knot typhoon gusts:
  // Needs adequate cruise speed (>= 34 kts), moderate wingspan (not too huge), and no stall!
  const speedStab = Math.min(100, 42 + (params.cruiseSpeedKts - 22) * 2.4);
  const gustSpanPenalty = Math.max(0, (params.wingspanM - 2.25) * 34);
  const stallPenalty = stallRisk ? (params.airfoilAngleDeg - 10) * 14 + 18 : 0;
  const lowLiftPenalty = params.airfoilAngleDeg < 4 ? (4 - params.airfoilAngleDeg) * 12 : 0;

  const flightStability = Math.round(
    Math.max(15, Math.min(99, speedStab - gustSpanPenalty - stallPenalty - lowLiftPenalty))
  );

  // Range efficiency combines L/D, Hardware power budget, weight, and cruise drag
  const rawRange =
    (liftToDrag / 14.5) * 78 +
    Math.min(18, (hw.powerBudgetWh - 120) * 0.25) -
    weightPenalty -
    Math.max(0, (params.cruiseSpeedKts - 44) * 2.1);

  const rangeEfficiency = Math.round(Math.max(20, Math.min(99, rawRange)));
  const estimatedRangeKm = Number(((rangeEfficiency / 100) * 46).toFixed(1));

  let bottleneck: string | null = null;
  let hint: string | null = null;

  if (stallRisk) {
    bottleneck = 'airfoil';
    hint =
      'Stall Alert! Tilting the airfoil above 10° causes storm air to separate from the wing. Lower Airfoil Angle into the sweet spot (5°–8°).';
  } else if (params.airfoilAngleDeg < 4) {
    bottleneck = 'airfoil';
    hint =
      'Airfoil Angle is too flat to lift your drone weight smoothly. Raise it to around 5°–8° for strong, steady lift.';
  } else if (flightStability < 78) {
    bottleneck = 'stability';
    hint =
      params.wingspanM > 2.25
        ? 'Extra-wide wings catch heavy typhoon crosswinds! Trim Wingspan to 1.8–2.2 m and keep Cruise Speed near 36–42 kts.'
        : 'Cruise Speed is too slow to punch through 35-knot typhoon gusts! Increase Cruise Speed to 36–42 kts for steady flight.';
  } else if (rangeEfficiency < 75) {
    bottleneck = 'range';
    hint =
      params.cruiseSpeedKts > 44
        ? 'Flying too fast creates heavy air drag that drains the battery! Ease Cruise Speed back to 36–42 kts and widen Wingspan to ~2.0 m.'
        : 'Wing Lift-to-Drag is too low for a single-charge round trip. Try a Wingspan around 1.9–2.2 m and Airfoil Angle near 6°–7°.';
  }

  return {
    liftToDrag,
    flightStability,
    rangeEfficiency,
    stallRisk,
    estimatedRangeKm,
    bottleneck,
    hint,
    passed: bottleneck === null,
  };
}

export function evaluateAiVision(params: AiVisionParams): AiVisionMetrics {
  const conf = params.confidenceThreshold;
  const lowPct = params.lowLightSamplePct;

  // Daylight accuracy drops if lowLightSamplePct crowds out daylight too much (>62%) or confidence is extreme
  const dayDataQuality = lowPct > 60 ? 96 - (lowPct - 60) * 1.4 : 96;
  const confRecallPenalty = conf > 0.78 ? (conf - 0.78) * 95 : 0;
  const daylightAccuracy = Math.round(
    Math.max(40, Math.min(99, dayDataQuality - confRecallPenalty + (params.thermalFusion ? 2 : 0)))
  );

  // Low-light accuracy suffers severe AI bias when lowLightSamplePct < 40%!
  const lowDataQuality =
    lowPct < 45
      ? 48 + (lowPct / 45) * 40
      : 88 + Math.min(6, (lowPct - 45) * 0.35);
  const thermalBonus = params.thermalFusion ? 11 : 0;
  const lowLightAccuracy = Math.round(
    Math.max(32, Math.min(99, lowDataQuality + thermalBonus - confRecallPenalty * 1.15))
  );

  // False alarm rate rises when confidence threshold is too low (< 0.58)
  const rawFalseAlarm =
    conf < 0.62 ? 8 + (0.62 - conf) * 95 : Math.max(2, 8 - (conf - 0.62) * 20);
  const falseAlarmRate = Math.round(
    Math.max(1, Math.min(65, rawFalseAlarm - (params.thermalFusion ? 3 : 0)))
  );

  const biasGap = Math.max(0, daylightAccuracy - lowLightAccuracy);
  const detectionAccuracy = Math.round(
    Math.max(20, Math.min(99, daylightAccuracy * 0.4 + lowLightAccuracy * 0.6 - falseAlarmRate * 0.35))
  );

  let bottleneck: string | null = null;
  let hint: string | null = null;

  if (lowLightAccuracy < 85) {
    bottleneck = 'bias';
    hint = !params.thermalFusion && lowPct >= 42
      ? 'Training balance is much better, but dark storm clouds still hide survivors! Enable Thermal + Visual Fusion so the CNN spots warm heat signatures.'
      : `Low-Light Bias detected! Your CNN only hits ${lowLightAccuracy}% in dark storm zones. Rebalance the training dataset to 45%–55% Low-Light samples and enable Thermal Fusion.`;
  } else if (daylightAccuracy < 85) {
    bottleneck = 'daylight';
    hint =
      conf > 0.78
        ? 'Confidence Threshold is too strict—the AI is ignoring real survivors! Lower Confidence Threshold into the 0.60–0.75 range.'
        : 'Too few daylight samples left in the dataset! Keep Low-Light Training Share around 45%–55% so both day and storm zones stay accurate.';
  } else if (falseAlarmRate > 12) {
    bottleneck = 'falseAlarm';
    hint = `False alarms (${falseAlarmRate}%) are too high—the drones will waste battery inspecting whitecap waves! Raise Confidence Threshold to 0.62–0.75.`;
  }

  return {
    daylightAccuracy,
    lowLightAccuracy,
    falseAlarmRate,
    detectionAccuracy,
    biasGap,
    bottleneck,
    hint,
    passed: bottleneck === null,
  };
}

function reachableCommunities(links: MeshLink[], disabledNodeId: string | null): Set<string> {
  const adj = new Map<string, string[]>();
  for (const node of MESH_NODES) {
    if (node.id !== disabledNodeId) {
      adj.set(node.id, []);
    }
  }
  for (const link of links) {
    if (link.a === disabledNodeId || link.b === disabledNodeId) continue;
    adj.get(link.a)?.push(link.b);
    adj.get(link.b)?.push(link.a);
  }

  const visited = new Set<string>();
  const queue: string[] = [];
  if (disabledNodeId !== 'base') {
    visited.add('base');
    queue.push('base');
  }
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of adj.get(cur) || []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }

  const reached = new Set<string>();
  for (const node of MESH_NODES) {
    if (node.kind === 'community' && visited.has(node.id)) {
      reached.add(node.id);
    }
  }
  return reached;
}

export function evaluateMesh(links: MeshLink[]): MeshMetrics {
  const communities = MESH_NODES.filter((n) => n.kind === 'community');
  const totalCommunities = communities.length;
  const maxLinks = 10;

  const baseReached = reachableCommunities(links, null);
  const withoutNorth = reachableCommunities(links, 'relay_n');
  const withoutSouth = reachableCommunities(links, 'relay_s');

  const connectedCommunities = baseReached.size;
  const survivesNorthDropout = withoutNorth.size === totalCommunities;
  const survivesSouthDropout = withoutSouth.size === totalCommunities;
  const redundantPaths = survivesNorthDropout && survivesSouthDropout;

  // Score resilience
  let resilience = (connectedCommunities / totalCommunities) * 45;
  if (survivesNorthDropout) resilience += 24;
  if (survivesSouthDropout) resilience += 24;
  if (links.length <= maxLinks && redundantPaths) {
    resilience += Math.max(0, 7 - Math.max(0, links.length - 6));
  }
  const networkResilience = Math.round(Math.max(0, Math.min(99, resilience)));

  let bottleneck: string | null = null;
  let hint: string | null = null;

  if (connectedCommunities < totalCommunities) {
    bottleneck = 'disconnected';
    hint =
      'Not all stranded communities are linked to Base Command! Tap pairs of nodes on the map (or use the Quick Links below) to connect all 3 communities.';
  } else if (links.length > maxLinks) {
    bottleneck = 'tooManyLinks';
    hint = `Too many radio links (${links.length}/${maxLinks}) cause interference! Remove an extra link by tapping its two nodes again.`;
  } else if (!survivesNorthDropout) {
    bottleneck = 'northDropout';
    hint =
      'Single-point failure! If North Buoy fails in the typhoon, communities lose signal. Add a backup route through South Buoy (Base ↔ South Buoy ↔ Coral Cove).';
  } else if (!survivesSouthDropout) {
    bottleneck = 'southDropout';
    hint =
      'Single-point failure! If South Buoy drops out, signal breaks. Ensure a second route exists through North Buoy (Base ↔ North Buoy ↔ Harbor Clinic).';
  }

  return {
    connectedCommunities,
    totalCommunities,
    survivesNorthDropout,
    survivesSouthDropout,
    redundantPaths,
    linkCount: links.length,
    maxLinks,
    networkResilience,
    bottleneck,
    hint,
    passed: bottleneck === null,
  };
}

export function getReachableNodeIds(links: MeshLink[], disabledNodeId: string | null): Set<string> {
  const adj = new Map<string, string[]>();
  for (const node of MESH_NODES) {
    if (node.id !== disabledNodeId) adj.set(node.id, []);
  }
  for (const link of links) {
    if (link.a === disabledNodeId || link.b === disabledNodeId) continue;
    adj.get(link.a)?.push(link.b);
    adj.get(link.b)?.push(link.a);
  }
  const visited = new Set<string>();
  const queue: string[] = [];
  if (disabledNodeId !== 'base') {
    visited.add('base');
    queue.push('base');
  }
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of adj.get(cur) || []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return visited;
}
