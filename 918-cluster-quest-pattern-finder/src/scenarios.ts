import type { ConceptCard, ConceptId, DataPoint, ScenarioConfig, ScenarioId } from './types';

export interface ClusterColor {
  main: string;
  pastel: string;
  border: string;
  name: string;
}

export const CLUSTER_PALETTE: ClusterColor[] = [
  { main: '#EC5F74', pastel: 'rgba(255, 189, 200, 0.42)', border: '#EC5F74', name: 'Coral' },
  { main: '#3E92D6', pastel: 'rgba(176, 220, 255, 0.42)', border: '#3E92D6', name: 'Sky' },
  { main: '#2FA880', pastel: 'rgba(170, 238, 214, 0.42)', border: '#2FA880', name: 'Mint' },
  { main: '#E09132', pastel: 'rgba(255, 224, 174, 0.42)', border: '#E09132', name: 'Amber' },
  { main: '#8A6AD6', pastel: 'rgba(213, 198, 255, 0.42)', border: '#8A6AD6', name: 'Lavender' },
  { main: '#E07250', pastel: 'rgba(255, 206, 188, 0.42)', border: '#E07250', name: 'Peach' },
];

export const CONCEPTS: Record<ConceptId, ConceptCard> = {
  unlabelled_data: {
    id: 'unlabelled_data',
    title: 'What Is Unlabelled Data?',
    badge: 'Core Idea #1',
    summary: 'Every gray dot on this radar has NO name tag or category yet!',
    details:
      'In Unsupervised Learning, nobody tells the computer what groups exist ahead of time. Instead, the algorithm looks at where dots sit on the chart and discovers hidden neighborhoods all by itself.',
    realWorld:
      'Music apps group songs by tempo and energy without humans sorting millions of tracks by hand.',
  },
  centroids: {
    id: 'centroids',
    title: 'Meet the Centroids!',
    badge: 'Core Idea #2',
    summary: 'A centroid (the star marker) is the center point of a cluster.',
    details:
      'K-Means works in two repeating steps: (1) Every dot joins its nearest centroid. (2) Each centroid glides to the average center of its dots. When centroids stop moving, the clusters have stabilized!',
    realWorld:
      'Delivery companies place warehouses at the centroid of customer neighborhoods to shorten travel time.',
  },
  voronoi: {
    id: 'voronoi',
    title: 'Animated Voronoi Boundaries',
    badge: 'Core Idea #3',
    summary: 'Those pastel regions show every spot closest to each centroid.',
    details:
      'Every border line sits halfway between two centroids. As a centroid glides toward its dots, the Voronoi fences shift in real time—showing which territory belongs to which group!',
    realWorld:
      'City planners use Voronoi zones to assign every home to its closest fire station or library.',
  },
  elbow_method: {
    id: 'elbow_method',
    title: 'Choosing K with the Elbow Method',
    badge: 'Core Idea #4',
    summary: 'How many groups (K) should we pick? Look for the bend in the curve!',
    details:
      'Inertia measures how spread out dots are from their centroids. Adding more clusters always lowers inertia—but after the true number of groups, the drop flattens out. That sharp bend looks like an elbow!',
    realWorld:
      'Data scientists use the Elbow Method to avoid splitting one natural group into too many tiny pieces.',
  },
  outliers: {
    id: 'outliers',
    title: 'Watch Out for Outliers!',
    badge: 'Data Detective Alert',
    summary: 'One far-away dot can tug a centroid off-center!',
    details:
      'Because K-Means moves each centroid to the average (mean) of its dots, a single extreme outlier acts like a heavy weight on a seesaw—pulling the star marker away from the real crowd.',
    realWorld:
      'A single billionaire walking into a coffee shop makes the average customer income look way higher than the typical visitor.',
  },
  density_vs_kmeans: {
    id: 'density_vs_kmeans',
    title: 'When Rings Beat K-Means!',
    badge: 'Advanced Discovery',
    summary: 'K-Means draws straight fences, so it slices right through rings!',
    details:
      'K-Means assumes clusters are round, blob-shaped clouds. For nested rings or curved swirls, straight Voronoi borders cannot separate inside from outside. Density Clustering (DBSCAN) connects nearby neighbors step-by-step instead!',
    realWorld:
      'Astronomers use density clustering to trace curved spiral galaxy arms and ring nebulae.',
  },
};

// Deterministic PRNG (Mulberry32) so scenarios are crisp and repeatable
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rng: () => number): number {
  const u1 = Math.max(1e-6, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function makeBlobPoints(
  seed: number,
  blobs: Array<{ cx: number; cy: number; rx: number; ry: number; count: number }>,
  startId = 1,
): DataPoint[] {
  const rng = createRng(seed);
  const pts: DataPoint[] = [];
  let id = startId;
  for (const b of blobs) {
    for (let i = 0; i < b.count; i++) {
      const x = Math.min(0.93, Math.max(0.07, b.cx + gaussian(rng) * b.rx));
      const y = Math.min(0.93, Math.max(0.07, b.cy + gaussian(rng) * b.ry));
      pts.push({
        id: id++,
        x,
        y,
        cluster: -1,
        spawnAnim: 1,
        pulsePhase: rng() * Math.PI * 2,
      });
    }
  }
  return pts;
}

function makeConcentricRings(seed: number): DataPoint[] {
  const rng = createRng(seed);
  const pts: DataPoint[] = [];
  let id = 1;
  // Inner ring (radius ~0.13)
  const innerCount = 26;
  for (let i = 0; i < innerCount; i++) {
    const angle = (i / innerCount) * Math.PI * 2 + (rng() - 0.5) * 0.14;
    const r = 0.125 + (rng() - 0.5) * 0.025;
    pts.push({
      id: id++,
      x: 0.5 + Math.cos(angle) * r,
      y: 0.5 + Math.sin(angle) * r,
      cluster: -1,
      spawnAnim: 1,
      pulsePhase: rng() * Math.PI * 2,
    });
  }
  // Outer ring (radius ~0.34)
  const outerCount = 46;
  for (let i = 0; i < outerCount; i++) {
    const angle = (i / outerCount) * Math.PI * 2 + (rng() - 0.5) * 0.09;
    const r = 0.345 + (rng() - 0.5) * 0.03;
    pts.push({
      id: id++,
      x: 0.5 + Math.cos(angle) * r,
      y: 0.5 + Math.sin(angle) * r,
      cluster: -1,
      spawnAnim: 1,
      pulsePhase: rng() * Math.PI * 2,
    });
  }
  return pts;
}

export const SCENARIOS: ScenarioConfig[] = [
  {
    id: 'tutorial',
    shortName: '1. Tutorial',
    title: 'Lab Warm-Up: Dot Drop Basics',
    subtitle: 'Drop unlabelled dots and watch K-Means discover two groups.',
    xAxisLabel: 'Feature X (Speed)',
    yAxisLabel: 'Feature Y (Size)',
    xRange: ['Low', 'High'],
    yRange: ['Small', 'Large'],
    defaultK: 2,
    optimalK: 2,
    goalText: 'Drop 3+ dots, place K=2 centroids, and stabilize!',
    allowDropDots: true,
    introConcept: 'unlabelled_data',
    generatePoints: () =>
      makeBlobPoints(101, [
        { cx: 0.27, cy: 0.32, rx: 0.065, ry: 0.065, count: 10 },
        { cx: 0.72, cy: 0.68, rx: 0.065, ry: 0.065, count: 10 },
      ]),
  },
  {
    id: 'customers',
    shortName: '2. Customers',
    title: 'Corner Market: Customer Habits',
    subtitle: 'Group shoppers by visits and basket size—then test an outlier!',
    xAxisLabel: 'Weekly Store Visits',
    yAxisLabel: 'Avg. Basket Size ($)',
    xRange: ['1x/wk', '10x/wk'],
    yRange: ['$10', '$100'],
    defaultK: 2,
    optimalK: 3,
    goalText: 'Find optimal K (try Elbow Method) and stabilize the 3 shopper groups!',
    allowDropDots: true,
    introConcept: 'elbow_method',
    generatePoints: () =>
      makeBlobPoints(202, [
        { cx: 0.22, cy: 0.26, rx: 0.06, ry: 0.065, count: 14 },
        { cx: 0.74, cy: 0.30, rx: 0.065, ry: 0.06, count: 14 },
        { cx: 0.48, cy: 0.76, rx: 0.07, ry: 0.06, count: 15 },
      ]),
  },
  {
    id: 'galaxies',
    shortName: '3. Galaxies',
    title: 'Deep Space: Galaxy Star Clusters',
    subtitle: 'Chart star temperature vs. brightness to spot 4 natural star families.',
    xAxisLabel: 'Surface Temperature',
    yAxisLabel: 'Star Brightness',
    xRange: ['Cool Red', 'Hot Blue'],
    yRange: ['Dim', 'Superbright'],
    defaultK: 2,
    optimalK: 4,
    goalText: 'Use the Elbow Method to find optimal K=4, then stabilize!',
    allowDropDots: true,
    generatePoints: () =>
      makeBlobPoints(303, [
        { cx: 0.22, cy: 0.25, rx: 0.052, ry: 0.052, count: 12 },
        { cx: 0.76, cy: 0.24, rx: 0.055, ry: 0.052, count: 12 },
        { cx: 0.26, cy: 0.76, rx: 0.052, ry: 0.055, count: 12 },
        { cx: 0.74, cy: 0.77, rx: 0.055, ry: 0.052, count: 13 },
      ]),
  },
  {
    id: 'music',
    shortName: '4. Music',
    title: 'Playlist AI: Music Tracks',
    subtitle: 'Cluster unlabelled tracks by Tempo (BPM) and Energy to build moods.',
    xAxisLabel: 'Tempo (BPM)',
    yAxisLabel: 'Track Energy',
    xRange: ['60 BPM', '180 BPM'],
    yRange: ['Chill', 'Hype'],
    defaultK: 2,
    optimalK: 3,
    goalText: 'Discover the 3 hidden playlist moods (K=3) and stabilize!',
    allowDropDots: true,
    generatePoints: () =>
      makeBlobPoints(404, [
        { cx: 0.23, cy: 0.28, rx: 0.065, ry: 0.065, count: 15 },
        { cx: 0.54, cy: 0.58, rx: 0.062, ry: 0.062, count: 15 },
        { cx: 0.80, cy: 0.80, rx: 0.055, ry: 0.055, count: 15 },
      ]),
  },
  {
    id: 'rings',
    shortName: '5. Rings',
    title: 'Cosmic Rings: K-Means Limit Test',
    subtitle: 'Try K-Means on nested rings—then switch to Density Mode!',
    xAxisLabel: 'Orbital X',
    yAxisLabel: 'Orbital Y',
    xRange: ['-10 AU', '+10 AU'],
    yRange: ['-10 AU', '+10 AU'],
    defaultK: 2,
    optimalK: 2,
    goalText: 'Run K-Means to see it slice the rings, then use Density Mode (DBSCAN)!',
    requiresDensity: true,
    allowDropDots: false,
    introConcept: 'density_vs_kmeans',
    generatePoints: () => makeConcentricRings(505),
  },
  {
    id: 'sandbox',
    shortName: 'Sandbox',
    title: 'Free-Play Pattern Sandbox',
    subtitle: 'Drop your own dots & outliers, test any K, or compare Density Mode.',
    xAxisLabel: 'Custom Feature X',
    yAxisLabel: 'Custom Feature Y',
    xRange: ['0', '100'],
    yRange: ['0', '100'],
    defaultK: 3,
    optimalK: -1,
    goalText: 'Tap anywhere to drop dots and experiment freely!',
    allowDropDots: true,
    generatePoints: () => [],
  },
];

export const CORE_SCENARIO_IDS: ScenarioId[] = [
  'tutorial',
  'customers',
  'galaxies',
  'music',
  'rings',
];

export function getScenario(id: ScenarioId): ScenarioConfig {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
}
