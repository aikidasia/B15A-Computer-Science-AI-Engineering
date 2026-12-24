import { PRODUCT_AUDITS } from '../data/products';
import type { AuditControlsState, AuditId, AuditResult, StageId } from '../types';

export function computeAudit(auditId: AuditId, controls: AuditControlsState): AuditResult {
  const spec = PRODUCT_AUDITS[auditId];
  const hero = spec.hero;

  const recycled = Math.max(0, Math.min(100, controls.recycledPct)) / 100;
  const waterEff = Math.max(0, Math.min(100, controls.waterEfficiency)) / 100;
  const reuses = Math.max(1, Math.min(hero.maxReuses, Math.round(controls.reuses)));

  // 1. Extraction
  const extCo2 = hero.baseExtraction.co2Kg * (1 - 0.68 * recycled) * (1 - 0.1 * waterEff);
  const extWater = hero.baseExtraction.waterL * (1 - 0.76 * recycled) * (1 - 0.68 * waterEff);
  const extEnergy = hero.baseExtraction.energyKwh * (1 - 0.62 * recycled) * (1 - 0.14 * waterEff);

  // Water stress (0..100)
  const waterStressPct = Math.round(
    Math.max(0, Math.min(100, (extWater / Math.max(1, hero.baseExtraction.waterL)) * 100)),
  );
  const waterDepletionWarning = waterStressPct >= 66 || (controls.recycledPct < 20 && controls.waterEfficiency < 25);
  const depletionPenalty = waterDepletionWarning ? 15 : 0;

  // 2. Manufacturing (Factory Floor Energy Dial)
  const energyMult =
    controls.energySource === 'renewable'
      ? { co2: 0.14, energy: 0.55, water: 0.65 }
      : controls.energySource === 'gas'
        ? { co2: 0.56, energy: 0.82, water: 0.85 }
        : { co2: 1.0, energy: 1.0, water: 1.0 };

  const mfgCo2 = hero.baseManufacturing.co2Kg * energyMult.co2 * (1 - 0.22 * recycled);
  const mfgWater = hero.baseManufacturing.waterL * energyMult.water * (1 - 0.25 * waterEff);
  const mfgEnergy = hero.baseManufacturing.energyKwh * energyMult.energy;

  // 3. Shipping
  const shipMult =
    controls.shippingMode === 'local_ev'
      ? 0.12
      : controls.shippingMode === 'rail'
        ? 0.36
        : 1.0;

  const shipCo2 = hero.baseShipping.co2Kg * shipMult;
  const shipWater = hero.baseShipping.waterL * shipMult;
  const shipEnergy = hero.baseShipping.energyKwh * shipMult;

  const totalUpfrontCo2Kg = extCo2 + mfgCo2 + shipCo2;
  const totalUpfrontWaterL = extWater + mfgWater + shipWater;
  const totalUpfrontEnergyKwh = extEnergy + mfgEnergy + shipEnergy;

  // 5. End-of-Life recovery / penalty
  let eolRecovery = 0;
  let eolPenaltyCo2 = 0;
  let baseCircularity = 15;

  switch (controls.eolMode) {
    case 'landfill':
      eolRecovery = 0;
      eolPenaltyCo2 = 0.08;
      baseCircularity = 14;
      break;
    case 'incineration':
      eolRecovery = 0.1;
      eolPenaltyCo2 = 0.18;
      baseCircularity = 22;
      break;
    case 'downcycling':
      eolRecovery = 0.36;
      eolPenaltyCo2 = 0.02;
      baseCircularity = 54;
      break;
    case 'modular':
      eolRecovery = 0.72;
      eolPenaltyCo2 = 0;
      baseCircularity = 84;
      break;
  }

  const eolCo2Delta = eolPenaltyCo2 - totalUpfrontCo2Kg * eolRecovery * 0.65;
  const netUpfrontCo2Kg = Math.max(0.08, totalUpfrontCo2Kg + eolCo2Delta);
  const netUpfrontWaterL = Math.max(4, totalUpfrontWaterL * (1 - eolRecovery * 0.45));
  const netUpfrontEnergyKwh = Math.max(0.25, totalUpfrontEnergyKwh * (1 - eolRecovery * 0.55));

  // 4. Use-Phase per use
  const useCo2PerUse = hero.usePhasePerUse.co2Kg * (controls.energySource === 'renewable' ? 0.65 : 1.0);
  const useWaterPerUse = hero.usePhasePerUse.waterL * (1 - 0.35 * waterEff);
  const useEnergyPerUse = hero.usePhasePerUse.energyKwh * (controls.energySource === 'renewable' ? 0.7 : 1.0);

  const co2PerUseKg = netUpfrontCo2Kg / reuses + useCo2PerUse;
  const waterPerUseL = netUpfrontWaterL / reuses + useWaterPerUse;
  const energyPerUseKwh = netUpfrontEnergyKwh / reuses + useEnergyPerUse;

  const circularityPct = Math.round(
    Math.max(
      5,
      Math.min(
        100,
        baseCircularity +
          recycled * 11 +
          (controls.energySource === 'renewable' ? 5 : 0) +
          (reuses >= 40 ? 4 : 0) -
          (waterDepletionWarning ? 8 : 0),
      ),
    ),
  );

  // Break-even reuses against each alternative (on CO2 per use)
  const breakEvenReuses: [number, number] = [0, 1].map((idx) => {
    const alt = spec.alternatives[idx];
    const margin = alt.co2PerUseKg - useCo2PerUse;
    if (margin <= 0.001) return 999;
    return Math.max(1, Math.ceil(netUpfrontCo2Kg / margin));
  }) as [number, number];

  // Unified Impact Index for the Balance Scale Fulcrum (lower = greener)
  const computeImpactIndex = (co2: number, water: number, energy: number, circularity: number): number => {
    const co2Norm = co2 / 0.04;         // ~1.0 around 40g CO2e
    const waterNorm = water / 4.0;      // ~1.0 around 4L water
    const energyNorm = energy / 0.16;   // ~1.0 around 160Wh
    const wastePenalty = (100 - circularity) / 100; // 0..1
    return co2Norm * 0.45 + waterNorm * 0.22 + energyNorm * 0.18 + wastePenalty * 0.35;
  };

  const heroImpactIndex = computeImpactIndex(co2PerUseKg, waterPerUseL, energyPerUseKwh, circularityPct);
  const altImpactIndices: [number, number] = [
    computeImpactIndex(
      spec.alternatives[0].co2PerUseKg,
      spec.alternatives[0].waterPerUseL,
      spec.alternatives[0].energyPerUseKwh,
      spec.alternatives[0].circularityPct,
    ),
    computeImpactIndex(
      spec.alternatives[1].co2PerUseKg,
      spec.alternatives[1].waterPerUseL,
      spec.alternatives[1].energyPerUseKwh,
      spec.alternatives[1].circularityPct,
    ),
  ];

  const beatsAlt: [boolean, boolean] = [
    heroImpactIndex < altImpactIndices[0] && co2PerUseKg <= spec.alternatives[0].co2PerUseKg * 1.05,
    heroImpactIndex < altImpactIndices[1] && co2PerUseKg <= spec.alternatives[1].co2PerUseKg * 1.05,
  ];
  const beatsBoth = beatsAlt[0] && beatsAlt[1];

  // Stage shares for the 5-stage Lifecycle Wheel visualization
  const rawStages: Record<StageId, number> = {
    extraction: Math.max(0.05, extCo2),
    manufacturing: Math.max(0.05, mfgCo2),
    shipping: Math.max(0.03, shipCo2),
    use: Math.max(0.04, useCo2PerUse * reuses),
    eol: Math.max(0.05, controls.eolMode === 'modular' ? 0.08 : 0.22 + eolPenaltyCo2),
  };
  const stageSum =
    rawStages.extraction + rawStages.manufacturing + rawStages.shipping + rawStages.use + rawStages.eol;
  const stageShares: Record<StageId, number> = {
    extraction: rawStages.extraction / stageSum,
    manufacturing: rawStages.manufacturing / stageSum,
    shipping: rawStages.shipping / stageSum,
    use: rawStages.use / stageSum,
    eol: rawStages.eol / stageSum,
  };

  // Sustainability Engineer Score (0..100)
  let rawScore = 18;
  rawScore += Math.round(recycled * 14);
  rawScore += Math.round(waterEff * 12);
  rawScore += controls.energySource === 'renewable' ? 18 : controls.energySource === 'gas' ? 8 : 0;
  rawScore += controls.shippingMode === 'local_ev' ? 10 : controls.shippingMode === 'rail' ? 5 : 0;
  rawScore +=
    controls.eolMode === 'modular'
      ? 16
      : controls.eolMode === 'downcycling'
        ? 8
        : controls.eolMode === 'incineration'
          ? 2
          : 0;
  if (beatsAlt[0]) rawScore += 6;
  if (beatsAlt[1]) rawScore += 6;
  rawScore -= depletionPenalty;

  const score = Math.max(0, Math.min(100, rawScore));
  const grade: AuditResult['grade'] =
    score >= 92 && beatsBoth && !waterDepletionWarning
      ? 'A+'
      : score >= 80
        ? 'A'
        : score >= 64
          ? 'B'
          : score >= 45
            ? 'C'
            : 'D';

  const carbonZeroCertified =
    grade === 'A+' &&
    controls.energySource === 'renewable' &&
    controls.eolMode === 'modular' &&
    beatsBoth &&
    !waterDepletionWarning;

  return {
    totalUpfrontCo2Kg,
    netUpfrontCo2Kg,
    co2PerUseKg,
    waterPerUseL,
    energyPerUseKwh,
    circularityPct,
    waterDepletionWarning,
    waterStressPct,
    depletionPenalty,
    stageShares,
    breakdown: {
      extractionCo2: extCo2,
      manufacturingCo2: mfgCo2,
      shippingCo2: shipCo2,
      useCo2: useCo2PerUse * reuses,
      eolCo2Delta,
    },
    breakEvenReuses,
    heroImpactIndex,
    altImpactIndices,
    beatsAlt,
    beatsBoth,
    score,
    grade,
    carbonZeroCertified,
  };
}

export function getEngineerRank(totalScore: number, badgesCount: number): string {
  if (badgesCount >= 6 || totalScore >= 270) return 'Chief Sustainability Engineer';
  if (badgesCount >= 4 || totalScore >= 190) return 'Circular Design Lead';
  if (badgesCount >= 2 || totalScore >= 110) return 'LCA Eco-Auditor';
  return 'Junior Lab Analyst';
}
