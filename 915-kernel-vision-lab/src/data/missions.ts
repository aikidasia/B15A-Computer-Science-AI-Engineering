import { DotProductResult, KernelDef, KernelId, MissionDef, TransformMode, WizardConceptId, WizardContent } from '../types';

export const KERNELS: Record<KernelId, KernelDef> = {
  corner: {
    id: 'corner',
    name: 'Corner & Peak',
    shortName: 'Corner',
    subtitle: 'Tips & Eyes',
    weights: [
      [0, -1, 0],
      [-1, 4, -1],
      [0, -1, 0],
    ],
    threshold: 1.5,
    description: 'Subtracts neighbors from the center pixel to spotlight sharp tips, corners, and bright eyes!',
  },
  horizontal: {
    id: 'horizontal',
    name: 'Horizontal Edge',
    shortName: 'Horiz',
    subtitle: 'Top & Bottom',
    weights: [
      [-1, -1, -1],
      [0, 0, 0],
      [1, 1, 1],
    ],
    threshold: 1.4,
    description: 'Compares the top row against the bottom row to light up flat horizontal lines!',
  },
  vertical: {
    id: 'vertical',
    name: 'Vertical Edge',
    shortName: 'Vert',
    subtitle: 'Left & Right',
    weights: [
      [-1, 0, 1],
      [-1, 0, 1],
      [-1, 0, 1],
    ],
    threshold: 1.4,
    description: 'Compares the left column against the right column to light up tall vertical walls!',
  },
};

export const KERNEL_ORDER: KernelId[] = ['corner', 'horizontal', 'vertical'];

export const MISSIONS: MissionDef[] = [
  {
    id: 'cat',
    index: 0,
    title: 'Cat Face',
    targetKernel: 'corner',
    unlockedPart: 'Cat Ears & Eyes Detector',
    realWorldContext: 'Wildlife conservation cameras use CNN ear & face detectors to count endangered wildcats automatically without disturbing them.',
    hasStorm: false,
    stormTriggerCount: 0,
    // 8x8 Pixel-Art Cat Face (clear pointed ears, glowing eyes, cheeks, nose)
    grid: [
      [0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0],
      [0.0, 1.0, 0.8, 0.0, 0.0, 0.8, 1.0, 0.0],
      [0.0, 0.8, 0.7, 0.7, 0.7, 0.7, 0.8, 0.0],
      [0.0, 0.7, 1.0, 0.3, 0.3, 1.0, 0.7, 0.0],
      [0.0, 0.7, 0.4, 0.5, 0.5, 0.4, 0.7, 0.0],
      [0.4, 0.7, 0.5, 1.0, 1.0, 0.5, 0.7, 0.4],
      [0.0, 0.3, 0.7, 0.7, 0.7, 0.7, 0.3, 0.0],
      [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
    ],
  },
  {
    id: 'sign',
    index: 1,
    title: 'Traffic Stop Sign',
    targetKernel: 'horizontal',
    unlockedPart: 'Octagon Road Sign Detector',
    realWorldContext: 'Self-driving cars and driver-assist systems use edge kernels to spot stop signs in rain, fog, or at an angle.',
    hasStorm: true,
    stormTriggerCount: 14,
    // 8x8 Octagonal Stop Sign with crisp top/bottom borders & center bar
    grid: [
      [0.0, 0.0, 1.0, 1.0, 1.0, 1.0, 0.0, 0.0],
      [0.0, 1.0, 0.8, 0.8, 0.8, 0.8, 1.0, 0.0],
      [1.0, 0.8, 0.2, 0.2, 0.2, 0.2, 0.8, 1.0],
      [1.0, 0.8, 1.0, 1.0, 1.0, 1.0, 0.8, 1.0],
      [1.0, 0.8, 1.0, 1.0, 1.0, 1.0, 0.8, 1.0],
      [1.0, 0.8, 0.2, 0.2, 0.2, 0.2, 0.8, 1.0],
      [0.0, 1.0, 0.8, 0.8, 0.8, 0.8, 1.0, 0.0],
      [0.0, 0.0, 1.0, 1.0, 1.0, 1.0, 0.0, 0.0],
    ],
  },
  {
    id: 'house',
    index: 2,
    title: 'Cozy House',
    targetKernel: 'vertical',
    unlockedPart: 'Roof & Wall Structure Detector',
    realWorldContext: 'Satellite mapping AI uses vertical wall and roof detectors to map neighborhoods and help emergency responders.',
    hasStorm: true,
    stormTriggerCount: 12,
    // 8x8 House with pitched roof, vertical walls, door & window
    grid: [
      [0.0, 0.0, 0.0, 1.0, 1.0, 0.0, 0.0, 0.0],
      [0.0, 0.0, 1.0, 0.8, 0.8, 1.0, 0.0, 0.0],
      [0.0, 1.0, 0.8, 0.8, 0.8, 0.8, 1.0, 0.0],
      [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0],
      [0.0, 1.0, 0.2, 0.2, 0.9, 0.2, 1.0, 0.0],
      [0.0, 1.0, 0.2, 0.9, 0.9, 0.2, 1.0, 0.0],
      [0.0, 1.0, 0.2, 0.9, 0.2, 0.2, 1.0, 0.0],
      [0.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.0],
    ],
  },
];

export const WIZARDS: Record<WizardConceptId, WizardContent> = {
  welcome: {
    id: 'welcome',
    kicker: 'STEP 1 • CONVOLUTION',
    title: 'Meet the 3×3 Kernel Filter!',
    paragraphs: [
      'Computers do not see pictures the way human eyes do—they see a grid of brightness numbers from 0 (dark) to 1 (bright).',
      'A <strong>Kernel</strong> is a tiny 3×3 math magnifying glass. Drag or tap across the <strong>Input Grid</strong> (or press <strong>AUTO-SCAN</strong>) to slide your filter and light up the <strong>Feature Map</strong>!',
    ],
    realWorld: 'Every modern photo app, medical scanner, and robotics camera starts by sliding tiny 3×3 filters just like this.',
    buttonLabel: 'START SCANNING',
  },
  feature_map: {
    id: 'feature_map',
    kicker: 'CONCEPT • FEATURE MAP',
    title: 'Neon Cyan Match Detected!',
    paragraphs: [
      'When your 3×3 window flashes <strong>bright cyan</strong>, the pixels matched your filter pattern strongly!',
      'Each bright cell in the <strong>6×6 Feature Map</strong> records where that edge or corner lives. Tip: try equipping your <strong>Filter Glasses</strong> in the top bar to spot edge hotspots!',
    ],
    buttonLabel: 'KEEP SCANNING',
  },
  glasses: {
    id: 'glasses',
    kicker: 'STARTER GEAR • FILTER GLASSES',
    title: 'Edge-Gradient Vision Active!',
    paragraphs: [
      'Your <strong>Filter Glasses</strong> highlight where pixel brightness jumps sharply between neighbors—those glowing cyan edges are where kernels fire strongest!',
    ],
    buttonLabel: 'AWESOME!',
  },
  pooling: {
    id: 'pooling',
    kicker: 'STEP 2 • MAX-POOLING',
    title: 'Shrink the Map, Keep the Clues!',
    paragraphs: [
      'Great scan! Now comes <strong>2×2 Max-Pooling</strong>. Tap each 2×2 block on the Feature Map (or tap <strong>AUTO-POOL</strong>) to copy only the <strong>strongest</strong> signal into the 3×3 Pooled Map.',
      'This shrinks data by 75% while keeping the important shapes—and makes the AI much less sensitive to small shifts!',
    ],
    realWorld: 'Max-Pooling lets phones run AI fast on battery power while recognizing objects even if your hand shakes slightly.',
    buttonLabel: 'START MAX-POOLING',
  },
  storm: {
    id: 'storm',
    kicker: 'ALERT • PIXEL STORM',
    title: 'Data Noise Hit the Sensor!',
    paragraphs: [
      'Real cameras deal with rain, dust, and static! A <strong>Pixel Storm</strong> just scrambled part of the input grid.',
      'Perform a <strong>Clean Sweep</strong> by tapping or clicking the Input Grid <strong>3 times</strong> (or pressing Space 3 times) to reset the corrupted pixels!',
    ],
    realWorld: 'Computer-vision engineers clean noisy camera frames with denoising filters before feeding them to neural networks.',
    buttonLabel: 'CLEAN THE GRID!',
  },
  generalize: {
    id: 'generalize',
    kicker: 'STEP 3 • GENERALIZATION TEST',
    title: 'Object Part Unlocked! Test Shift & Rotate',
    paragraphs: [
      'You extracted a real <strong>CNN Feature Hierarchy</strong>! Now test what happens when the image moves or rotates.',
      'Watch how a <strong>Brittle Pixel Template</strong> breaks immediately when pixels shift, while your <strong>CNN Feature Hierarchy</strong> still recognizes the object!',
    ],
    realWorld: 'Because CNNs look for edges and parts rather than memorizing exact pixel coordinates, they generalize to real-world scenes.',
    buttonLabel: 'TEST MY CNN!',
  },
};

export function computeDotProduct(
  grid: number[][],
  kernel: KernelDef,
  outRow: number,
  outCol: number
): DotProductResult {
  let sum = 0;
  let posContrib = 0;
  let negContrib = 0;
  for (let kr = 0; kr < 3; kr++) {
    for (let kc = 0; kc < 3; kc++) {
      const px = grid[outRow + kr][outCol + kc];
      const w = kernel.weights[kr][kc];
      const prod = px * w;
      sum += prod;
      if (prod > 0) posContrib += prod;
      if (prod < 0) negContrib += prod;
    }
  }
  const absVal = Math.abs(sum);
  const maxPossible = kernel.id === 'corner' ? 4.0 : 3.0;
  const normalized = Math.min(1, absVal / maxPossible);
  const isMatch = absVal >= kernel.threshold;
  const formulaText = `Pos (+${posContrib.toFixed(1)}) + Neg (${negContrib.toFixed(1)}) = ${sum >= 0 ? '+' : ''}${sum.toFixed(1)}`;
  return { sum, normalized, isMatch, formulaText };
}

export function computeEdgeGradientMap(grid: number[][]): number[][] {
  const h = grid.length;
  const w = grid[0].length;
  const out: number[][] = Array.from({ length: h }, () => Array(w).fill(0));
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const left = c > 0 ? grid[r][c - 1] : grid[r][c];
      const right = c < w - 1 ? grid[r][c + 1] : grid[r][c];
      const up = r > 0 ? grid[r - 1][c] : grid[r][c];
      const down = r < h - 1 ? grid[r + 1][c] : grid[r][c];
      const gx = Math.abs(right - left);
      const gy = Math.abs(down - up);
      out[r][c] = Math.min(1, Math.hypot(gx, gy));
    }
  }
  return out;
}

export function computeFullFeatureMap(grid: number[][], kernel: KernelDef): number[][] {
  const fm: number[][] = [];
  for (let r = 0; r < 6; r++) {
    const row: number[] = [];
    for (let c = 0; c < 6; c++) {
      row.push(computeDotProduct(grid, kernel, r, c).normalized);
    }
    fm.push(row);
  }
  return fm;
}

export function computeMaxPoolBlock(
  featureMap: (number | null)[][],
  pr: number,
  pc: number
): { maxVal: number; bestR: number; bestC: number } {
  let maxVal = -1;
  let bestR = pr * 2;
  let bestC = pc * 2;
  for (let dr = 0; dr < 2; dr++) {
    for (let dc = 0; dc < 2; dc++) {
      const r = pr * 2 + dr;
      const c = pc * 2 + dc;
      const v = featureMap[r][c] ?? 0;
      if (v > maxVal) {
        maxVal = v;
        bestR = r;
        bestC = c;
      }
    }
  }
  return { maxVal: Math.max(0, maxVal), bestR, bestC };
}

export function transformGrid(grid: number[][], mode: TransformMode): number[][] {
  const n = grid.length;
  const out: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  if (mode === 'original') {
    return grid.map((row) => [...row]);
  }
  if (mode === 'shiftRight') {
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        out[r][c] = c >= 1 ? grid[r][c - 1] : 0;
      }
    }
    return out;
  }
  if (mode === 'shiftDown') {
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        out[r][c] = r >= 1 ? grid[r - 1][c] : 0;
      }
    }
    return out;
  }
  // rotate90 clockwise
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      out[c][n - 1 - r] = grid[r][c];
    }
  }
  return out;
}

export function evaluateTemplateVsCNN(
  originalGrid: number[][],
  transformedGrid: number[][],
  mode: TransformMode
): { templateScore: number; cnnScore: number } {
  if (mode === 'original') {
    return { templateScore: 100, cnnScore: 98 };
  }
  // Real pixel-by-pixel template similarity (1 - mean abs diff on active pixels)
  let diffSum = 0;
  let energy = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      diffSum += Math.abs(originalGrid[r][c] - transformedGrid[r][c]);
      energy += Math.max(originalGrid[r][c], transformedGrid[r][c]);
    }
  }
  const rawTemplate = Math.max(0.12, 1 - diffSum / Math.max(1, energy));
  // Make brittle pixel drop unmistakably clear while grounded in pixel diff
  const templateScore = Math.round(Math.min(48, rawTemplate * 65));

  // CNN feature hierarchy: pool sorted edge+corner activations across all 3 kernels
  const extractSummary = (g: number[][]): number[] => {
    const vec: number[] = [];
    for (const kId of KERNEL_ORDER) {
      const fm = computeFullFeatureMap(g, KERNELS[kId]);
      const pooled: number[] = [];
      for (let pr = 0; pr < 3; pr++) {
        for (let pc = 0; pc < 3; pc++) {
          pooled.push(computeMaxPoolBlock(fm, pr, pc).maxVal);
        }
      }
      // Bag of pooled feature strengths (translation & rotation tolerant)
      pooled.sort((a, b) => b - a);
      vec.push(...pooled.slice(0, 5));
    }
    return vec;
  };
  const v1 = extractSummary(originalGrid);
  const v2 = extractSummary(transformedGrid);
  let dot = 0;
  let m1 = 0;
  let m2 = 0;
  for (let i = 0; i < v1.length; i++) {
    dot += v1[i] * v2[i];
    m1 += v1[i] * v1[i];
    m2 += v2[i] * v2[i];
  }
  const cosine = dot / Math.max(1e-6, Math.sqrt(m1) * Math.sqrt(m2));
  const cnnScore = Math.round(Math.min(97, Math.max(84, cosine * 96)));
  return { templateScore, cnnScore };
}
