import { getComponentById, getSubsystemMeta } from './data';
import type {
  EvaluationResult,
  FailureDiagnostic,
  MatrixRowScore,
  PrototypeLoadout,
  SprintConfig,
  SubsystemId,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function evaluatePrototype(
  loadout: PrototypeLoadout,
  sprint: SprintConfig
): EvaluationResult {
  const collector = getComponentById(loadout.collector);
  const chamber = getComponentById(loadout.chamber);
  const condenser = getComponentById(loadout.condenser);
  const frame = getComponentById(loadout.frame);

  const parts = [collector, chamber, condenser, frame];

  const totalCost = parts.reduce((sum, p) => sum + p.cost, 0);
  const totalWeight = Math.round(parts.reduce((sum, p) => sum + p.weight, 0) * 10) / 10;
  const totalOutput = Math.round(parts.reduce((sum, p) => sum + p.output, 0) * 10) / 10;

  const peakTemp = (collector.thermalLoad ?? 85) + sprint.ambientBoostC;
  const minMaxTemp = Math.min(...parts.map((p) => p.maxTemp));
  const thermalMargin = minMaxTemp - peakTemp;

  // Safety Factor combines average component durability with thermal headroom
  const avgDurability = parts.reduce((sum, p) => sum + p.durability, 0) / parts.length;
  const marginBonus = clamp(thermalMargin / 40, -0.8, 0.8) * 0.45;
  const rawSF = avgDurability / 58 + marginBonus;
  const safetyFactor = Math.round(clamp(rawSF, 0.5, 2.5) * 100) / 100;

  const { constraints, weights } = sprint;
  const costPass = totalCost <= constraints.maxCost;
  const weightPass = totalWeight <= constraints.maxWeight;
  const outputPass = totalOutput >= constraints.minOutput;
  const safetyPass = safetyFactor >= constraints.minSafetyFactor;

  const failingSubsystems: SubsystemId[] = [];
  const diagnostics: FailureDiagnostic[] = [];

  // 1. Check thermal failures per part
  for (const part of parts) {
    if (part.maxTemp < peakTemp) {
      failingSubsystems.push(part.subsystem);
      const subMeta = getSubsystemMeta(part.subsystem);
      const overheatBy = peakTemp - part.maxTemp;
      diagnostics.push({
        severity: 'critical',
        category: 'thermal',
        partId: part.id,
        subsystem: part.subsystem,
        what: `${part.name} warped at ${part.maxTemp}°C (chamber reached ${peakTemp}°C)`,
        why: `Your ${collector.shortName} + Sprint ${sprint.id} sun cycles drove heat ${overheatBy}°C above the ${part.shortName}'s safe thermal limit (${part.maxTemp}°C).`,
        howToIterate: `Swap the ${subMeta.shortLabel} to a metal or higher-temp part rated above ${peakTemp}°C—or switch to a cooler Solar Collector.`,
      });
    }
  }
  const thermalPass = failingSubsystems.length === 0;

  // 2. Check weight constraint
  if (!weightPass) {
    const overKg = (totalWeight - constraints.maxWeight).toFixed(1);
    const heaviest = [...parts].sort((a, b) => b.weight - a.weight)[0];
    diagnostics.push({
      severity: 'critical',
      category: 'weight',
      subsystem: heaviest.subsystem,
      what: `Prototype is ${overKg} kg over the ${constraints.maxWeight.toFixed(1)} kg limit`,
      why: `Total weight is ${totalWeight.toFixed(1)} kg. The ${heaviest.name} alone adds ${heaviest.weight.toFixed(1)} kg.`,
      howToIterate: `Swap heavy metal parts (like ${heaviest.shortName}) for lighter alloys or composites—while keeping heat-resistant metal where temperatures peak.`,
    });
  }

  // 3. Check cost constraint
  if (!costPass) {
    const overUsd = totalCost - constraints.maxCost;
    const priciest = [...parts].sort((a, b) => b.cost - a.cost)[0];
    diagnostics.push({
      severity: 'critical',
      category: 'cost',
      subsystem: priciest.subsystem,
      what: `Unit cost is $${overUsd} over the $${constraints.maxCost} budget`,
      why: `Total parts cost $${totalCost}. ${priciest.name} ($${priciest.cost}) is the biggest budget driver.`,
      howToIterate: `Replace ${priciest.shortName} with a mid-tier component that still meets output and heat requirements.`,
    });
  }

  // 4. Check purification output
  if (!outputPass) {
    const shortL = (constraints.minOutput - totalOutput).toFixed(1);
    diagnostics.push({
      severity: 'critical',
      category: 'output',
      subsystem: 'collector',
      what: `Clean-water output (${totalOutput.toFixed(1)} L/hr) is ${shortL} L/hr below target`,
      why: `Stakeholders require at least ${constraints.minOutput.toFixed(1)} L/hr to supply drinking water reliably.`,
      howToIterate: `Upgrade your Solar Collector (like Fresnel Lens) or Condenser Coil (like Aluminum Finned Tube) to boost steam-to-water flow.`,
    });
  }

  // 5. Check safety factor
  if (!safetyPass) {
    diagnostics.push({
      severity: 'critical',
      category: 'safety',
      what: `Safety Factor (${safetyFactor.toFixed(2)}×) is below the ${constraints.minSafetyFactor.toFixed(2)}× minimum`,
      why: `Low durability parts or tight thermal margins leave too little cushion against months of sun and handling.`,
      howToIterate: `Use higher-durability alloys (like Stainless Steel or Aluminum Finned Tube) to widen your thermal and structural margin.`,
    });
  }

  // Weighted Decision Matrix scoring (0..100 per criterion)
  const costScore = Math.round(
    clamp(100 - ((totalCost - 160) / Math.max(80, constraints.maxCost - 140)) * 55, 10, 100)
  );
  const weightScore = Math.round(
    clamp(100 - ((totalWeight - 6.0) / Math.max(4.5, constraints.maxWeight - 5.5)) * 55, 10, 100)
  );
  const outputScore = Math.round(
    clamp((totalOutput / (constraints.minOutput * 1.25)) * 100, 10, 100)
  );
  const safetyScore = Math.round(
    clamp(
      thermalPass
        ? (safetyFactor / (constraints.minSafetyFactor * 1.3)) * 100
        : Math.min(35, (safetyFactor / constraints.minSafetyFactor) * 50),
      5,
      100
    )
  );

  const matrixRows: MatrixRowScore[] = [
    {
      key: 'cost',
      label: 'Cost Budget',
      weightPct: weights.cost,
      rawScore: costScore,
      weightedScore: Math.round((costScore * weights.cost) / 100),
      passing: costPass,
      displayValue: `$${totalCost}`,
      targetValue: `<= $${constraints.maxCost}`,
    },
    {
      key: 'weight',
      label: 'Carry Weight',
      weightPct: weights.weight,
      rawScore: weightScore,
      weightedScore: Math.round((weightScore * weights.weight) / 100),
      passing: weightPass,
      displayValue: `${totalWeight.toFixed(1)} kg`,
      targetValue: `<= ${constraints.maxWeight.toFixed(1)} kg`,
    },
    {
      key: 'safety',
      label: 'Safety Factor',
      weightPct: weights.safety,
      rawScore: safetyScore,
      weightedScore: Math.round((safetyScore * weights.safety) / 100),
      passing: safetyPass && thermalPass,
      displayValue: `${safetyFactor.toFixed(2)}×`,
      targetValue: `>= ${constraints.minSafetyFactor.toFixed(2)}×`,
    },
    {
      key: 'output',
      label: 'Water Output',
      weightPct: weights.output,
      rawScore: outputScore,
      weightedScore: Math.round((outputScore * weights.output) / 100),
      passing: outputPass,
      displayValue: `${totalOutput.toFixed(1)} L/hr`,
      targetValue: `>= ${constraints.minOutput.toFixed(1)} L/hr`,
    },
  ];

  const matrixScore = clamp(
    matrixRows.reduce((sum, r) => sum + r.weightedScore, 0),
    0,
    100
  );

  // Balance Scale Fulcrum tilt:
  // Left pan = Mass & Budget Burden (costScore + weightScore averaged)
  // Right pan = Performance & Safety Strength (outputScore + safetyScore averaged)
  // tilt in [-1, 1]: negative leans left (overbuilt/heavy), positive leans right (underbuilt/lightweight)
  const efficiencyPan = (costScore + weightScore) / 2;
  const strengthPan = (outputScore + safetyScore) / 2;
  const balanceTilt = clamp((efficiencyPan - strengthPan) / 65, -1, 1);

  const allPassed = costPass && weightPass && outputPass && safetyPass && thermalPass;

  return {
    totalCost,
    totalWeight,
    totalOutput,
    peakTemp,
    minMaxTemp,
    thermalMargin,
    safetyFactor,
    matrixScore,
    balanceTilt,
    costPass,
    weightPass,
    outputPass,
    safetyPass,
    thermalPass,
    allPassed,
    failingSubsystems,
    diagnostics,
    matrixRows,
  };
}
