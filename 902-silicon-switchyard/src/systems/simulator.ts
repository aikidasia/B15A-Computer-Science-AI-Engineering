import { COMPONENT_CATALOG, formatSpeedHz } from '../data/catalog';
import type { LevelSpec, PlacedComponent, SimulationMetrics, Wire } from '../types';

export interface RowEvalResult {
  rowIndex: number;
  passed: boolean;
  actualOutputs: Record<string, boolean>;
  noiseGlitch: boolean;
}

/**
 * Evaluates thermal, power, area, and speed budgets for the current board.
 */
export function evaluateBudgets(
  level: LevelSpec,
  components: PlacedComponent[],
  overclocked: boolean,
): {
  areaUsed: number;
  powerW: number;
  peakHeatC: number;
  totalHeatC: number;
  speedHz: number;
  areaOk: boolean;
  powerOk: boolean;
  heatOk: boolean;
} {
  let areaUsed = 0;
  let powerW = 0;
  let maxSpeedHz = 0;
  let minActiveSwitchHz = Infinity;

  const radiators = components.filter((c) => c.kind === 'radiator');
  const heatMultiplier = overclocked ? 1.6 : 1.0;
  const powerMultiplier = overclocked ? 1.25 : 1.0;

  let peakHeatC = 0;
  let totalHeatC = 0;

  for (const comp of components) {
    const spec = COMPONENT_CATALOG[comp.kind];
    if (!comp.locked) {
      areaUsed += spec.width * spec.height;
      powerW += Math.round(spec.powerW * powerMultiplier);
    }

    if (spec.speedHz > 0) {
      maxSpeedHz = Math.max(maxSpeedHz, spec.speedHz);
      minActiveSwitchHz = Math.min(minActiveSwitchHz, spec.speedHz);
    }

    let heat = spec.heatC * heatMultiplier;
    if (heat > 0) {
      const cx = comp.gx + spec.width / 2;
      const cy = comp.gy + spec.height / 2;
      for (const rad of radiators) {
        const radSpec = COMPONENT_CATALOG.radiator;
        const rx = rad.gx + radSpec.width / 2;
        const ry = rad.gy + radSpec.height / 2;
        const dist = Math.hypot(cx - rx, cy - ry);
        if (dist <= (radSpec.coolingRadius ?? 2.6)) {
          heat = Math.max(2, heat - (radSpec.coolingC ?? 22));
        }
      }
    }
    comp.localHeatC = Math.round(heat);
    comp.overheated = comp.localHeatC > level.maxHeatC;
    if (comp.localHeatC > peakHeatC) peakHeatC = comp.localHeatC;
    totalHeatC += comp.localHeatC;
  }

  // Board speed is limited by the slowest switching component placed (or default era speed if none)
  let baseSpeed = minActiveSwitchHz < Infinity ? minActiveSwitchHz : maxSpeedHz;
  if (baseSpeed === 0) {
    baseSpeed = level.era === 'relay' ? 15 : level.era === 'tube' ? 25_000 : 150_000_000;
  }
  const speedHz = Math.round(baseSpeed * (overclocked ? 2.0 : 1.0));

  const areaOk = areaUsed <= level.maxArea;
  const powerOk = powerW <= level.maxPowerW;
  const heatOk = totalHeatC <= level.maxHeatC;

  return {
    areaUsed,
    powerW,
    peakHeatC,
    totalHeatC,
    speedHz,
    areaOk,
    powerOk,
    heatOk,
  };
}

/**
 * Propagates signals & electrical noise through the circuit for one given input assignment.
 * Preserves flip-flop latch state across sequential rows when preserveLatches=true.
 */
export function evaluateSingleStep(
  components: PlacedComponent[],
  wires: Wire[],
  inputOverrides: Record<string, boolean>,
  preserveLatches: boolean,
): {
  actualOutputs: Record<string, boolean>;
  noiseGlitch: boolean;
} {
  const compMap = new Map<string, PlacedComponent>();
  for (const c of components) {
    compMap.set(c.id, c);
    if (!preserveLatches) {
      c.latchState = false;
      c.lastClk = false;
    }
    c.inputValues = {};
    c.outputValues = {};
    c.outputNoisy = {};
    c.active = false;
  }

  // Seed fixed sources
  for (const c of components) {
    if (c.kind === 'vcc') {
      c.outputValues = { out: true };
      c.outputNoisy = { out: false };
      c.active = true;
    } else if (c.kind === 'input') {
      const val = Boolean(inputOverrides[c.id]);
      c.outputValues = { out: val };
      c.outputNoisy = { out: Boolean(c.noisy) };
      c.active = val;
    } else if (c.kind === 'logic_dff') {
      c.outputValues = { q: Boolean(c.latchState) };
      c.outputNoisy = { q: false };
    }
  }

  // Iterative relaxation (handles arbitrary DAG depth up to 16 hops cleanly)
  for (let iter = 0; iter < 16; iter++) {
    let changed = false;

    // Reset accumulated inputs (wired-OR semantics: any energized wire drives pin HIGH)
    const pinHigh = new Map<string, boolean>();
    const pinNoisy = new Map<string, boolean>();

    for (const w of wires) {
      const src = compMap.get(w.fromCompId);
      const val = Boolean(src?.outputValues?.[w.fromPinId]);
      const noisy = Boolean(src?.outputNoisy?.[w.fromPinId]);
      w.energized = val;
      w.noisy = noisy;

      const key = `${w.toCompId}:${w.toPinId}`;
      if (val) pinHigh.set(key, true);
      if (noisy) pinNoisy.set(key, true);
    }

    for (const c of components) {
      if (c.kind === 'vcc' || c.kind === 'input' || c.kind === 'radiator') continue;

      const getIn = (pinId: string) => Boolean(pinHigh.get(`${c.id}:${pinId}`));
      const getNoisy = (pinId: string) => Boolean(pinNoisy.get(`${c.id}:${pinId}`));

      const prevOut = JSON.stringify(c.outputValues);
      const prevNoisy = JSON.stringify(c.outputNoisy);

      switch (c.kind) {
        case 'output': {
          const val = getIn('in');
          const noisy = getNoisy('in');
          c.inputValues = { in: val };
          c.outputValues = { in: val };
          c.outputNoisy = { in: noisy };
          c.active = val;
          break;
        }
        case 'noise_filter': {
          const val = getIn('in');
          c.inputValues = { in: val };
          c.outputValues = { out: val };
          c.outputNoisy = { out: false }; // Scrubs noise completely!
          c.active = val;
          break;
        }
        case 'relay': {
          const coil = getIn('coil');
          const sig = getIn('in');
          const out = coil && sig;
          const noisy = getNoisy('coil') || getNoisy('in');
          c.inputValues = { coil, in: sig };
          c.outputValues = { out };
          c.outputNoisy = { out: noisy };
          c.active = out;
          break;
        }
        case 'relay_nc': {
          const coil = getIn('coil');
          const sig = getIn('in');
          const out = !coil && sig;
          const noisy = getNoisy('coil') || getNoisy('in');
          c.inputValues = { coil, in: sig };
          c.outputValues = { out };
          c.outputNoisy = { out: noisy };
          c.active = out;
          break;
        }
        case 'tube': {
          const grid = getIn('grid');
          const plate = getIn('plate');
          const out = grid && plate;
          const noisy = getNoisy('grid') || getNoisy('plate');
          c.inputValues = { grid, plate };
          c.outputValues = { out };
          c.outputNoisy = { out: noisy };
          c.active = out;
          break;
        }
        case 'tube_nc': {
          const grid = getIn('grid');
          const plate = getIn('plate');
          const out = !grid && plate;
          const noisy = getNoisy('grid') || getNoisy('plate');
          c.inputValues = { grid, plate };
          c.outputValues = { out };
          c.outputNoisy = { out: noisy };
          c.active = out;
          break;
        }
        case 'transistor': {
          const b = getIn('b');
          const col = getIn('c');
          const e = b && col;
          const noisy = getNoisy('b') || getNoisy('c');
          c.inputValues = { b, c: col };
          c.outputValues = { e };
          c.outputNoisy = { e: noisy };
          c.active = e;
          break;
        }
        case 'transistor_nc': {
          const b = getIn('b');
          const col = getIn('c');
          const e = !b && col;
          const noisy = getNoisy('b') || getNoisy('c');
          c.inputValues = { b, c: col };
          c.outputValues = { e };
          c.outputNoisy = { e: noisy };
          c.active = e;
          break;
        }
        case 'logic_and': {
          const a = getIn('a');
          const b = getIn('b');
          const out = a && b;
          const noisy = getNoisy('a') || getNoisy('b');
          c.inputValues = { a, b };
          c.outputValues = { out };
          c.outputNoisy = { out: noisy };
          c.active = out;
          break;
        }
        case 'logic_or': {
          const a = getIn('a');
          const b = getIn('b');
          const out = a || b;
          const noisy = getNoisy('a') || getNoisy('b');
          c.inputValues = { a, b };
          c.outputValues = { out };
          c.outputNoisy = { out: noisy };
          c.active = out;
          break;
        }
        case 'logic_mux': {
          const d0 = getIn('d0');
          const d1 = getIn('d1');
          const sel = getIn('sel');
          const out = sel ? d1 : d0;
          const noisy = getNoisy('sel') || (sel ? getNoisy('d1') : getNoisy('d0'));
          c.inputValues = { d0, d1, sel };
          c.outputValues = { out };
          c.outputNoisy = { out: noisy };
          c.active = out;
          break;
        }
        case 'logic_dff': {
          const d = getIn('d');
          const clk = getIn('clk');
          const noisy = getNoisy('d') || getNoisy('clk');
          if (clk) {
            c.latchState = d;
          }
          const q = Boolean(c.latchState);
          c.inputValues = { d, clk };
          c.outputValues = { q };
          c.outputNoisy = { q: noisy };
          c.active = q;
          break;
        }
      }

      if (JSON.stringify(c.outputValues) !== prevOut || JSON.stringify(c.outputNoisy) !== prevNoisy) {
        changed = true;
      }
    }

    if (!changed) break;
  }

  const actualOutputs: Record<string, boolean> = {};
  let noiseGlitch = false;
  for (const c of components) {
    if (c.kind === 'output') {
      actualOutputs[c.id] = Boolean(c.inputValues?.in);
      if (c.outputNoisy?.in) {
        noiseGlitch = true;
      }
    }
  }

  return { actualOutputs, noiseGlitch };
}

/**
 * Evaluates the entire Truth Table for a level and computes full SimulationMetrics.
 */
export function evaluateFullTruthTable(
  level: LevelSpec,
  components: PlacedComponent[],
  wires: Wire[],
  overclocked: boolean,
): {
  metrics: SimulationMetrics;
  rowResults: RowEvalResult[];
} {
  const budgets = evaluateBudgets(level, components, overclocked);
  const rowResults: RowEvalResult[] = [];
  let passedRows = 0;
  let anyNoiseGlitch = false;

  // Reset latches at the start of a truth-table sweep
  for (const c of components) {
    c.latchState = false;
    c.lastClk = false;
  }

  level.truthTable.forEach((row, idx) => {
    const res = evaluateSingleStep(components, wires, row.inputs, true);
    let matches = true;
    for (const [outId, expVal] of Object.entries(row.expected)) {
      if (Boolean(res.actualOutputs[outId]) !== Boolean(expVal)) {
        matches = false;
      }
    }
    if (res.noiseGlitch) {
      anyNoiseGlitch = true;
      matches = false;
    }
    if (matches) passedRows++;
    rowResults.push({
      rowIndex: idx,
      passed: matches,
      actualOutputs: res.actualOutputs,
      noiseGlitch: res.noiseGlitch,
    });
  });

  const overclockOk = !level.requireOverclock || overclocked;
  const logicOk = passedRows === level.truthTable.length;
  const allPassed =
    logicOk &&
    budgets.areaOk &&
    budgets.powerOk &&
    budgets.heatOk &&
    !anyNoiseGlitch &&
    overclockOk;

  let failReason: string | null = null;
  if (!allPassed) {
    if (anyNoiseGlitch) {
      failReason = 'Electrical noise reached an Output! Place a Noise Filter on the noisy line.';
    } else if (!budgets.heatOk) {
      failReason = `Thermal Overload (${budgets.totalHeatC}°C > ${level.maxHeatC}°C)! Add a Thermal Radiator nearby.`;
    } else if (!budgets.powerOk) {
      failReason = `Power Budget Exceeded (${budgets.powerW}W > ${level.maxPowerW}W)! Remove extra components.`;
    } else if (!budgets.areaOk) {
      failReason = `Board Area Exceeded (${budgets.areaUsed} > ${level.maxArea} tiles)! Shrink your layout.`;
    } else if (!overclockOk) {
      failReason = 'Toggle OVERCLOCK (2×) ON to hit the target memory clock speed!';
    } else if (!logicOk) {
      failReason = `Truth Table mismatch (${passedRows}/${level.truthTable.length} rows passed). Check your wiring!`;
    }
  }

  let stars = 0;
  if (allPassed) {
    stars = 1;
    if (budgets.areaUsed <= level.parArea) stars++;
    if (budgets.totalHeatC <= Math.round(level.maxHeatC * 0.85) || overclocked) stars++;
    stars = Math.min(3, stars);
  }

  return {
    metrics: {
      ...budgets,
      speedFormatted: formatSpeedHz(budgets.speedHz),
      hasNoiseGlitch: anyNoiseGlitch,
      overclocked,
      passedRows,
      totalRows: level.truthTable.length,
      allPassed,
      stars,
      failReason,
    },
    rowResults,
  };
}
