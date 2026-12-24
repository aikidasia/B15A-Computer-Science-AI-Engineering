import { CORE_SPECS, NOZZLE_SPECS, REGIME_SPECS } from '../data/propulsionData';
import { CoreId, NozzleId, PlumeMode, RegimeId, TelemetrySnapshot } from '../types';

export function computeTelemetry(
  regimeId: RegimeId,
  coreId: CoreId | null,
  nozzleId: NozzleId | null,
  expansionRatio: number,
  ispBoostActive: boolean
): TelemetrySnapshot {
  const regime = REGIME_SPECS[regimeId];
  const pa = regime.ambientPressureAtm;

  if (!coreId || !nozzleId) {
    return {
      regime: regimeId,
      coreId,
      nozzleId,
      expansionRatio,
      ambientPressureAtm: pa,
      exitPressureAtm: 0,
      pressureRatio: 1,
      plumeMode: 'idle',
      isp: 0,
      thrustKn: 0,
      twr: 0,
      efficiencyPct: 0,
      stutterIntensity: 0,
      diamondCount: 0,
      flareFactor: 1,
      scoreEstimate: 0,
      statusHeadline: !coreId
        ? 'Mount an Engine Core on the Test Rig'
        : 'Attach an Exhaust Nozzle to Complete Assembly',
      statusExplanation: regime.plainTip,
    };
  }

  const core = CORE_SPECS[coreId];
  const nozzle = NOZZLE_SPECS[nozzleId];

  // Vacuum flameout for air-breathing jet engines
  if (core.needsAir && pa <= 0.001) {
    return {
      regime: regimeId,
      coreId,
      nozzleId,
      expansionRatio,
      ambientPressureAtm: pa,
      exitPressureAtm: 0,
      pressureRatio: 0,
      plumeMode: 'flameout',
      isp: 0,
      thrustKn: 0,
      twr: 0,
      efficiencyPct: 0,
      stutterIntensity: 0.45,
      diamondCount: 0,
      flareFactor: 0.6,
      scoreEstimate: 10,
      statusHeadline: 'FLAMEOUT — NO OXYGEN IN VACUUM!',
      statusExplanation:
        'Air-breathing jets need outside oxygen. Switch to the Liquid Rocket Core to fire in space!',
    };
  }

  // Compute nozzle exit pressure Pe (atm) using a smooth isentropic-inspired curve
  // Calibrated so:
  //   ratio ~4.5 -> Pe ~1.0 atm (matches sea level)
  //   ratio ~14.5 -> Pe ~0.20 atm (matches stratosphere)
  //   ratio ~40 -> Pe ~0.05 atm (optimal vacuum expansion)
  const clampedRatio = Math.max(2, Math.min(50, expansionRatio));
  const corePressureScale = coreId === 'rocket' ? 1.08 : coreId === 'afterburner' ? 1.0 : 0.94;
  const pe = Math.max(0.02, 7.6 * corePressureScale * Math.pow(clampedRatio, -1.35));

  // Classify plume match & expansion state
  let plumeMode: PlumeMode = 'matched';
  let pressureMatchScore = 1.0; // 0..1
  let stutterIntensity = 0;
  let diamondCount = 0;
  let flareFactor = 1.0;
  let pressureRatio = pa > 0.001 ? pe / pa : pe / 0.04;

  if (pa <= 0.001) {
    // Near-vacuum: higher expansion ratio approaches ideal expansion
    if (clampedRatio >= 30) {
      plumeMode = 'matched';
      pressureMatchScore = 0.88 + 0.12 * Math.min(1, (clampedRatio - 30) / 16);
      flareFactor = 1.06 + (50 - clampedRatio) * 0.006;
      diamondCount = 1;
    } else {
      plumeMode = 'under_expanded';
      const deficit = (30 - clampedRatio) / 28; // 0..1
      pressureMatchScore = Math.max(0.45, 0.86 - deficit * 0.42);
      flareFactor = 1.25 + deficit * 0.85;
      diamondCount = 2;
    }
  } else {
    pressureRatio = pe / pa;
    if (pressureRatio >= 0.78 && pressureRatio <= 1.28) {
      plumeMode = 'matched';
      const dist = Math.abs(Math.log(pressureRatio)) / 0.25;
      pressureMatchScore = Math.max(0.86, 1.0 - dist * 0.14);
      flareFactor = 0.96 + (pressureRatio - 1) * 0.22;
      diamondCount = Math.abs(pressureRatio - 1) > 0.1 ? 3 : 2;
    } else if (pressureRatio < 0.78) {
      const severity = Math.min(1, (0.78 - pressureRatio) / 0.56);
      if (pressureRatio < 0.45) {
        plumeMode = 'severe_over_expanded';
        stutterIntensity = Math.min(1, 0.45 + severity * 0.55);
        pressureMatchScore = Math.max(0.22, 0.56 - severity * 0.36);
        diamondCount = 7;
        flareFactor = 0.52;
      } else {
        plumeMode = 'over_expanded';
        stutterIntensity = severity * 0.32;
        pressureMatchScore = Math.max(0.54, 0.85 - severity * 0.3);
        diamondCount = 5;
        flareFactor = 0.72;
      }
    } else {
      plumeMode = 'under_expanded';
      const excess = Math.min(1, (pressureRatio - 1.28) / 2.2);
      pressureMatchScore = Math.max(0.48, 0.86 - excess * 0.38);
      flareFactor = 1.25 + excess * 0.85;
      diamondCount = 3;
    }
  }

  // Core suitability for the flight regime
  let coreFit = 1.0;
  let coreNote = '';
  if (regimeId === 'sea_level') {
    if (coreId === 'turbofan') {
      coreFit = 1.0;
    } else if (coreId === 'afterburner') {
      coreFit = 0.84;
      coreNote = 'Turbofans sip way less fuel at Sea Level!';
    } else {
      coreFit = 0.76;
      coreNote = 'Rockets burn propellant fast at Sea Level—try a Turbofan!';
    }
  } else if (regimeId === 'high_altitude') {
    if (coreId === 'afterburner') {
      coreFit = 1.0;
    } else if (coreId === 'rocket') {
      coreFit = 0.94;
    } else {
      coreFit = 0.74;
      coreNote = 'Thin air starves the wide Turbofan—try Afterburner or Rocket!';
    }
  } else {
    // Vacuum (rocket only reaches here)
    coreFit = 1.0;
  }

  // Nozzle hardware match bonus (encourages snapping the right bell family too)
  const nozzleInRange =
    clampedRatio >= nozzle.minRatio && clampedRatio <= nozzle.maxRatio ? 1.0 : 0.92;

  const boostMult = ispBoostActive ? 1.15 : 1.0;

  // Altitude air density penalty for air-breathers at high altitude
  const airDensityThrustMult =
    core.needsAir && regimeId === 'high_altitude'
      ? coreId === 'turbofan'
        ? 0.52
        : 0.86
      : 1.0;

  const effRatio = Math.min(
    1.15,
    pressureMatchScore * (0.65 + 0.35 * coreFit) * nozzleInRange * boostMult
  );
  const isp = Math.round(core.baseIsp * effRatio);
  const thrustKn = Math.round(
    core.baseThrustKn *
      airDensityThrustMult *
      (0.55 + 0.45 * pressureMatchScore) *
      (1 - stutterIntensity * 0.38) *
      (ispBoostActive ? 1.08 : 1.0)
  );
  const totalMassTons = core.massTons + nozzle.massTons;
  const twr = Number((thrustKn / (totalMassTons * 9.81)).toFixed(1));
  const efficiencyPct = Math.min(100, Math.round(pressureMatchScore * coreFit * nozzleInRange * 100 * (ispBoostActive ? 1.08 : 1.0)));

  const scoreEstimate = Math.min(
    100,
    Math.round(
      pressureMatchScore * 64 +
        coreFit * 28 +
        nozzleInRange * 8 +
        (ispBoostActive ? 6 : 0) -
        stutterIntensity * 18
    )
  );

  let statusHeadline = '';
  let statusExplanation = '';

  if (plumeMode === 'matched') {
    statusHeadline = 'PRESSURE MATCHED — OPTIMAL SUPERSONIC PLUME';
    statusExplanation =
      coreNote ||
      `Exit pressure (${pe.toFixed(2)} atm) matches ambient air (${pa.toFixed(2)} atm) for peak Isp!`;
  } else if (plumeMode === 'severe_over_expanded') {
    statusHeadline = 'SEVERE OVER-EXPANSION — BACKPRESSURE STUTTER!';
    statusExplanation = `Nozzle is way too wide for ${pa.toFixed(1)} atm air! Shockwaves slam back into the bell, cutting thrust.`;
  } else if (plumeMode === 'over_expanded') {
    statusHeadline = 'OVER-EXPANDED — MACH SHOCK DIAMONDS';
    statusExplanation = `Outside air (${pa.toFixed(1)} atm) pinches the plume inward. Lower the expansion ratio (ε) to smooth it out!`;
  } else {
    statusHeadline = 'UNDER-EXPANDED — PLUME FLARING WIDE';
    statusExplanation = `Exhaust pressure (${pe.toFixed(2)} atm) exceeds thin air (${pa.toFixed(1)} atm). Widen the nozzle (higher ε) to capture lost thrust!`;
  }

  return {
    regime: regimeId,
    coreId,
    nozzleId,
    expansionRatio: clampedRatio,
    ambientPressureAtm: pa,
    exitPressureAtm: pe,
    pressureRatio,
    plumeMode,
    isp,
    thrustKn,
    twr,
    efficiencyPct,
    stutterIntensity,
    diamondCount,
    flareFactor,
    scoreEstimate: Math.max(0, scoreEstimate),
    statusHeadline,
    statusExplanation,
  };
}
