import type {
  ActivationType,
  DataPoint,
  EvaluationResult,
  HiddenLayerParams,
  SingleNeuronParams,
} from './types';

export function sigmoid(z: number): number {
  if (z > 20) return 1;
  if (z < -20) return 0;
  return 1 / (1 + Math.exp(-z));
}

export function applyActivation(z: number, type: ActivationType): number {
  switch (type) {
    case 'sigmoid':
      return sigmoid(z);
    case 'tanh':
      return Math.tanh(z);
    case 'relu':
      return z > 0 ? Math.min(z, 6) : 0;
  }
}

export function activationDerivative(z: number, type: ActivationType): number {
  switch (type) {
    case 'sigmoid': {
      const s = sigmoid(z);
      return s * (1 - s);
    }
    case 'tanh': {
      const t = Math.tanh(z);
      return 1 - t * t;
    }
    case 'relu':
      return z > 0 ? 1 : 0.02;
  }
}

export function predictSingle(x1: number, x2: number, p: SingleNeuronParams): number {
  const z = p.w1 * x1 + p.w2 * x2 + p.b;
  return sigmoid(z * 2.2);
}

export interface HiddenForwardDetail {
  h1z: number;
  h2z: number;
  h1: number;
  h2: number;
  oz: number;
  out: number;
}

export function forwardHidden(
  x1: number,
  x2: number,
  p: HiddenLayerParams
): HiddenForwardDetail {
  const h1z = p.h1w1 * x1 + p.h1w2 * x2 + p.h1b;
  const h2z = p.h2w1 * x1 + p.h2w2 * x2 + p.h2b;
  const h1 = applyActivation(h1z, p.activation);
  const h2 = applyActivation(h2z, p.activation);
  const oz = p.ow1 * h1 + p.ow2 * h2 + p.ob;
  const out = sigmoid(oz * 1.8);
  return { h1z, h2z, h1, h2, oz, out };
}

export function predictHidden(x1: number, x2: number, p: HiddenLayerParams): number {
  return forwardHidden(x1, x2, p).out;
}

export function evaluateNetwork(
  points: DataPoint[],
  mode: 'single' | 'hidden',
  single: SingleNeuronParams,
  hidden: HiddenLayerParams
): EvaluationResult {
  let correct = 0;
  let minMargin = 1;
  let loss = 0;
  const predictions: number[] = [];
  const isCorrect: boolean[] = [];

  for (const pt of points) {
    const prob =
      mode === 'single'
        ? predictSingle(pt.x1, pt.x2, single)
        : predictHidden(pt.x1, pt.x2, hidden);
    predictions.push(prob);
    const predClass = prob >= 0.5 ? 1 : 0;
    const ok = predClass === pt.label;
    isCorrect.push(ok);
    if (ok) correct++;

    const confidence = pt.label === 1 ? prob : 1 - prob;
    const margin = Math.max(0, confidence - 0.5) * 2;
    if (margin < minMargin) minMargin = margin;

    const clamped = Math.min(1 - 1e-6, Math.max(1e-6, prob));
    loss += -(pt.label * Math.log(clamped) + (1 - pt.label) * Math.log(1 - clamped));
  }

  return {
    correct,
    total: points.length,
    accuracy: points.length > 0 ? correct / points.length : 0,
    predictions,
    isCorrect,
    minMargin: correct === points.length ? minMargin : 0,
    loss: points.length > 0 ? loss / points.length : 0,
  };
}

function clampParam(v: number, min = -4, max = 4): number {
  return Math.round(Math.max(min, Math.min(max, v)) * 100) / 100;
}

/**
 * Performs several steps of real backpropagation on the hidden-layer MLP
 * so students can see supervised learning nudge weights toward separating XOR.
 */
export function backpropNudgeHidden(
  points: DataPoint[],
  params: HiddenLayerParams,
  steps = 25,
  lr = 0.25
): HiddenLayerParams {
  const next: HiddenLayerParams = { ...params };
  const n = points.length;
  if (n === 0) return next;

  for (let s = 0; s < steps; s++) {
    let gOw1 = 0;
    let gOw2 = 0;
    let gOb = 0;
    let gH1w1 = 0;
    let gH1w2 = 0;
    let gH1b = 0;
    let gH2w1 = 0;
    let gH2w2 = 0;
    let gH2b = 0;

    for (const pt of points) {
      const f = forwardHidden(pt.x1, pt.x2, next);
      const dOz = (f.out - pt.label) * 1.8;
      gOw1 += dOz * f.h1;
      gOw2 += dOz * f.h2;
      gOb += dOz;

      const dH1z = dOz * next.ow1 * activationDerivative(f.h1z, next.activation);
      gH1w1 += dH1z * pt.x1;
      gH1w2 += dH1z * pt.x2;
      gH1b += dH1z;

      const dH2z = dOz * next.ow2 * activationDerivative(f.h2z, next.activation);
      gH2w1 += dH2z * pt.x1;
      gH2w2 += dH2z * pt.x2;
      gH2b += dH2z;
    }

    next.ow1 = clampParam(next.ow1 - (lr * gOw1) / n, -4.5, 4.5);
    next.ow2 = clampParam(next.ow2 - (lr * gOw2) / n, -4.5, 4.5);
    next.ob = clampParam(next.ob - (lr * gOb) / n, -5.5, 5.5);

    next.h1w1 = clampParam(next.h1w1 - (lr * gH1w1) / n, -4.5, 4.5);
    next.h1w2 = clampParam(next.h1w2 - (lr * gH1w2) / n, -4.5, 4.5);
    next.h1b = clampParam(next.h1b - (lr * gH1b) / n, -4, 4);

    next.h2w1 = clampParam(next.h2w1 - (lr * gH2w1) / n, -4.5, 4.5);
    next.h2w2 = clampParam(next.h2w2 - (lr * gH2w2) / n, -4.5, 4.5);
    next.h2b = clampParam(next.h2b - (lr * gH2b) / n, -4, 4);
  }

  return next;
}
