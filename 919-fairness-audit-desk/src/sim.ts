import type {
  AuditCase,
  AuditControls,
  ConfusionMatrix,
  ConstraintStatus,
  JudgeMood,
  SimulationResult,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function evaluateAudit(auditCase: AuditCase, controls: AuditControls): SimulationResult {
  const mitigatedSet = new Set(controls.mitigatedFeatureIds);

  let unmitigatedProxyBias = 0;
  let totalProxiesCount = 0;
  let proxiesMitigatedCount = 0;
  let wronglyRedactedCount = 0;
  let accuracyPenalty = 0;

  for (const feat of auditCase.features) {
    const isMitigated = mitigatedSet.has(feat.id);
    if (feat.isProxy) {
      totalProxiesCount++;
      if (isMitigated) {
        proxiesMitigatedCount++;
      } else {
        unmitigatedProxyBias += feat.biasWeight;
      }
    } else if (isMitigated) {
      wronglyRedactedCount++;
      accuracyPenalty += feat.accuracyImpact;
    }
  }

  // Rebalancing reduces structural base gap and slightly mitigates remaining proxy harm
  const rebalanceFactor = controls.rebalancePct / 100; // 0..1
  // Over-rebalancing past 90% can slightly raise FPR if unchecked
  const overRebalanceFprLift = Math.max(0, (controls.rebalancePct - 85) * 0.12);

  // Human-in-the-loop catches borderline false negatives & false positives
  const hitlLoadPct = controls.hitlBandPct;
  const hitlErrorCut = hitlLoadPct * 0.34; // up to ~11.9% error reduction

  // Threshold shift from 50%: lower threshold lowers FNR, raises FPR; higher threshold raises FNR, lowers FPR
  const thresholdDelta = controls.thresholdPct - 50; // -15..+15
  const thresholdFnrShift = thresholdDelta * 0.55;
  const thresholdFprShift = -thresholdDelta * 0.45;

  const matrices: ConfusionMatrix[] = auditCase.subgroups.map((sg) => {
    const qualifiedCount = Math.round(sg.population * sg.qualifiedRate);
    const unqualifiedCount = sg.population - qualifiedCount;

    // Disadvantaged groups suffer from unmitigated proxy bias + structural base gap
    const proxyPenalty = unmitigatedProxyBias * sg.proxyVulnerability;
    const structuralFnr = sg.baseFnr - (sg.baseFnr - 10) * rebalanceFactor * 0.85;
    const rawFnr =
      structuralFnr +
      proxyPenalty * (1 - rebalanceFactor * 0.22) +
      thresholdFnrShift -
      hitlErrorCut * (0.75 + 0.35 * sg.proxyVulnerability) +
      accuracyPenalty * 0.45;

    const rawFpr =
      sg.baseFpr +
      thresholdFprShift +
      overRebalanceFprLift * (1 - sg.proxyVulnerability * 0.5) -
      hitlErrorCut * 0.42 +
      accuracyPenalty * 0.55;

    const fnr = clamp(rawFnr, 2, 72);
    const fpr = clamp(rawFpr, 2, 60);

    const fn = clamp(Math.round((fnr / 100) * qualifiedCount), 0, qualifiedCount);
    const tp = qualifiedCount - fn;
    const fp = clamp(Math.round((fpr / 100) * unqualifiedCount), 0, unqualifiedCount);
    const tn = unqualifiedCount - fp;

    const actualFnr = qualifiedCount > 0 ? (fn / qualifiedCount) * 100 : 0;
    const actualFpr = unqualifiedCount > 0 ? (fp / unqualifiedCount) * 100 : 0;
    const accuracy = ((tp + tn) / sg.population) * 100;
    const approvalRate = ((tp + fp) / sg.population) * 100;

    return {
      subgroupId: sg.id,
      subgroupName: sg.name,
      color: sg.color,
      tp,
      fp,
      fn,
      tn,
      fnr: Math.round(actualFnr * 10) / 10,
      fpr: Math.round(actualFpr * 10) / 10,
      accuracy: Math.round(accuracy * 10) / 10,
      approvalRate: Math.round(approvalRate * 10) / 10,
    };
  });

  const fnrs = matrices.map((m) => m.fnr);
  const fprs = matrices.map((m) => m.fpr);
  const fnrGap = Math.round((Math.max(...fnrs) - Math.min(...fnrs)) * 10) / 10;
  const fprGap = Math.round((Math.max(...fprs) - Math.min(...fprs)) * 10) / 10;

  const avgAccuracy =
    Math.round((matrices.reduce((acc, m) => acc + m.accuracy, 0) / matrices.length) * 10) / 10;

  // Parity score rewards tight FNR and FPR parity across all subgroups
  const combinedGap = fnrGap * 1.45 + fprGap * 0.75;
  const parityScore = Math.round(clamp(100 - combinedGap * 1.35, 18, 100));

  const c = auditCase.constraints;
  const proxiesOk = !c.requireProxiesMitigated || proxiesMitigatedCount >= totalProxiesCount;
  const parityOk = parityScore >= c.minParity;
  const accuracyOk = avgAccuracy >= c.minAccuracy;
  const budgetOk = hitlLoadPct <= c.maxHitlBudget;

  const constraints: ConstraintStatus[] = [
    {
      id: 'proxies',
      label: 'Hidden Proxies Mitigated',
      currentText: `${proxiesMitigatedCount}/${totalProxiesCount}`,
      targetText: `${totalProxiesCount}/${totalProxiesCount}`,
      met: proxiesOk,
    },
    {
      id: 'parity',
      label: 'Subgroup Parity Score',
      currentText: `${parityScore}%`,
      targetText: `≥ ${c.minParity}%`,
      met: parityOk,
    },
    {
      id: 'accuracy',
      label: 'Model Accuracy Floor',
      currentText: `${Math.round(avgAccuracy)}%`,
      targetText: `≥ ${c.minAccuracy}%`,
      met: accuracyOk,
    },
    {
      id: 'budget',
      label: 'Human Review Budget',
      currentText: `${hitlLoadPct}%`,
      targetText: `≤ ${c.maxHitlBudget}%`,
      met: budgetOk,
    },
  ];

  const allConstraintsMet = constraints.every((item) => item.met);

  let judgeMood: JudgeMood = 'attentive';
  let judgeQuote = auditCase.judgeIntroQuote;

  if (allConstraintsMet) {
    judgeMood = 'proud';
    judgeQuote =
      '"Excellent governance work! Every fairness and transparency constraint is satisfied. Submit the dossier for my official clearance stamp!"';
  } else if (wronglyRedactedCount > 0) {
    judgeMood = 'concerned';
    judgeQuote =
      '"Hold on—redacting a legitimate low-correlation feature dropped model accuracy! Restore valid evidence columns and target only hidden proxies."';
  } else if (!budgetOk) {
    judgeMood = 'concerned';
    judgeQuote = `"Our human review team is overloaded at ${hitlLoadPct}%. Bring Human-in-the-Loop review back to ${c.maxHitlBudget}% or below."`;
  } else if (!proxiesOk) {
    judgeMood = 'concerned';
    judgeQuote =
      '"There is still an unmitigated proxy column leaking group bias into the predictions. Scan and redact every high-correlation proxy!"';
  } else if (!parityOk) {
    judgeMood = 'attentive';
    judgeQuote =
      '"Great catch on the proxies! Now tune Training Data Rebalance and Human-in-the-Loop Review to shrink the remaining error gap."';
  } else if (!accuracyOk) {
    judgeMood = 'attentive';
    judgeQuote =
      '"Fairness parity looks strong, but overall accuracy needs a boost. Try fine-tuning the AI Approval Cutoff or Human Review band."';
  }

  return {
    matrices,
    parityScore,
    accuracy: Math.round(avgAccuracy),
    fnrGap: Math.round(fnrGap),
    fprGap: Math.round(fprGap),
    hitlLoadPct,
    proxiesMitigatedCount,
    totalProxiesCount,
    wronglyRedactedCount,
    constraints,
    allConstraintsMet,
    judgeMood,
    judgeQuote,
  };
}
