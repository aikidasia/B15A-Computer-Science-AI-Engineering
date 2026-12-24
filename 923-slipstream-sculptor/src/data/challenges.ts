import { ChallengeConfig, ConceptCard, Point2D, TutorialStep } from '../types';

export const CONCEPT_CARDS: Record<string, ConceptCard> = {
  laminar_turbulent: {
    id: 'laminar_turbulent',
    kicker: 'CONCEPT 1 · FLUID FLOW',
    title: 'Laminar vs. Turbulent Flow',
    body: 'When air glides over an object in smooth, parallel layers, engineers call it Laminar Flow (glowing cyan). When air hits a flat face or sharp drop-off, it breaks away into swirling loops called Turbulent Wake Eddies (glowing crimson) that pull the object backward.',
    tip: 'Drag the glowing control points to round the front nose and stretch the rear tail into a smooth teardrop. Watch crimson eddies vanish into calm cyan streams!',
    realWorld: 'Dolphins, rain drops, and high-speed bullet trains all use tapered teardrop profiles so air or water closes smoothly behind them without wasting energy.',
    buttonLabel: 'Sculpt the Hull',
  },
  wake_gusts: {
    id: 'wake_gusts',
    kicker: 'CONCEPT 2 · STREAMLINING & GUSTS',
    title: 'Wake Eddies & Cross-Wind Gusts',
    body: 'An aero bike helmet must fit safely over a rider’s head (the dashed inner clearance zone) while tapering smoothly at the back. Suddenly shifting side breezes tilt the incoming airflow, testing whether your shape stays calm or breaks into turbulent eddies.',
    tip: 'Keep the outer shell smooth above the rider’s head and pull the rear tail back into a clean taper so cross-wind gusts don’t trigger high drag.',
    realWorld: 'Olympic time-trial cyclists save over 20 watts of pedaling power just by replacing a round helmet with a wind-tunnel-sculpted aero shell.',
    buttonLabel: 'Test the Helmet',
  },
  bernoulli_lift: {
    id: 'bernoulli_lift',
    kicker: 'CONCEPT 3 · BERNOULLI & WING STALL',
    title: 'Bernoulli’s Principle, Lift & Wing Stall',
    body: 'Curve the top of a wing more than the bottom (camber) and tilt it slightly upward (Angle of Attack). Air speeds up over the curved top, lowering air pressure above the wing — Bernoulli’s Principle! Higher pressure underneath pushes the wing upward as Lift.',
    tip: 'Use the Angle of Attack slider to climb, but watch out: tilting too steeply (past ~15°) causes the boundary layer to separate — a sudden Wing Stall where lift collapses and crimson eddies erupt!',
    realWorld: 'Aircraft pilots monitor Angle of Attack and Reynolds Number (which tracks airspeed vs. air stickiness) during takeoff and steep climbs so wings stay safely below stall even in gusts.',
    buttonLabel: 'Launch Wing Test',
  },
};

export const GLOSSARY_ENTRIES: Array<{ term: string; desc: string }> = [
  {
    term: 'Laminar Flow (Cyan Streams)',
    desc: 'Smooth, orderly layers of air gliding gently along a surface with minimal friction and no swirling wake.',
  },
  {
    term: 'Turbulent Wake & Eddies (Crimson Swirls)',
    desc: 'Chaotic, spinning pockets of air that break away behind blunt shapes or steep angles, creating a low-pressure suction zone that slows you down.',
  },
  {
    term: 'Drag Coefficient (Cd)',
    desc: 'A single score measuring how slippery a shape is in air. A flat plate scores ~1.20; a modern race car ~0.30; a pure teardrop or wing can drop below 0.10!',
  },
  {
    term: "Bernoulli's Principle & Lift (Cl)",
    desc: 'Faster-moving fluid has lower pressure. A cambered wing speeds up air over its top surface, creating lower pressure above and higher pressure below — lifting the plane!',
  },
  {
    term: 'Angle of Attack (AoA) & Wing Stall',
    desc: 'The tilt between a wing and the incoming wind. More tilt creates more lift up to the Stall Angle (~15°–17°), beyond which air separates from the top and lift suddenly drops.',
  },
  {
    term: 'Reynolds Number (Re)',
    desc: 'Compares how strongly air wants to keep moving (inertia) versus how sticky it is (viscosity). Higher airspeed raises Re, making boundary layers thinner and sharper.',
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    tag: 'TUTORIAL 1 / 3 · DRAG HANDLES',
    text: 'See the crimson swirling wake? Drag the glowing cyan handles to round the nose and taper the tail toward the dashed teardrop guide.',
  },
  {
    tag: 'TUTORIAL 2 / 3 · WATCH DRAG DROP',
    text: 'Great! Keep smoothing the curve until Drag (Cd) drops to 0.14 or lower and the smoke turns smooth electric cyan.',
  },
  {
    tag: 'TUTORIAL 3 / 3 · LAMINAR LOCK-IN',
    text: 'Smooth cyan laminar flow achieved! Hold your streamlined shape steady until the green Lock-In bar fills.',
  },
];

const TEARDROP_OPTIMAL: Point2D[] = [
  { x: -0.92, y: 0.0 },
  { x: -0.42, y: -0.34 },
  { x: 0.25, y: -0.22 },
  { x: 0.98, y: 0.0 },
  { x: 0.25, y: 0.22 },
  { x: -0.42, y: 0.34 },
];

const HELMET_OPTIMAL: Point2D[] = [
  { x: -0.84, y: 0.06 },
  { x: -0.34, y: -0.42 },
  { x: 0.34, y: -0.32 },
  { x: 1.02, y: 0.06 },
  { x: 0.34, y: 0.24 },
  { x: -0.38, y: 0.26 },
];

const WING_OPTIMAL: Point2D[] = [
  { x: -0.96, y: 0.02 },
  { x: -0.38, y: -0.27 },
  { x: 0.32, y: -0.17 },
  { x: 1.04, y: 0.03 },
  { x: 0.32, y: 0.05 },
  { x: -0.38, y: 0.09 },
];

export const CHALLENGES: ChallengeConfig[] = [
  {
    id: 'teardrop',
    index: 0,
    kicker: 'STAGE 1 OF 3 · BASICS',
    title: 'Teardrop Hull',
    shortName: '1. Teardrop',
    objectiveSummary: 'Lower Drag Cd ≤ 0.14',
    timeLimitSec: 75,
    targetCd: 0.14,
    allowAoA: false,
    initialAoA: 0,
    airspeedMs: 28,
    enableGusts: false,
    gustMaxDeg: 0,
    gustIntervalSec: 0,
    showGuideCurve: true,
    guidePoints: TEARDROP_OPTIMAL,
    initialPoints: [
      { id: 'le', label: 'Nose', x: -0.68, y: 0.0, minX: -1.08, maxX: -0.45, minY: -0.22, maxY: 0.22 },
      { id: 'u1', label: 'Front Top', x: -0.46, y: -0.48, minX: -0.65, maxX: -0.1, minY: -0.62, maxY: -0.12 },
      { id: 'u2', label: 'Rear Top', x: 0.42, y: -0.46, minX: 0.05, maxX: 0.68, minY: -0.62, maxY: -0.06 },
      { id: 'te', label: 'Tail', x: 0.64, y: 0.0, minX: 0.48, maxX: 1.12, minY: -0.22, maxY: 0.22 },
      { id: 'l2', label: 'Rear Bottom', x: 0.42, y: 0.46, minX: 0.05, maxX: 0.68, minY: 0.06, maxY: 0.62 },
      { id: 'l1', label: 'Front Bottom', x: -0.46, y: 0.48, minX: -0.65, maxX: -0.1, minY: 0.12, maxY: 0.62 },
    ],
    optimalPoints: TEARDROP_OPTIMAL,
    optimalAoA: 0,
    introConceptIds: [],
    takeaway: 'A gently rounded nose paired with a long, tapered tail lets air close smoothly behind the hull — slashing drag by over 75%!',
  },
  {
    id: 'helmet',
    index: 1,
    kicker: 'STAGE 2 OF 3 · STREAMLINING',
    title: 'Aero Bike Helmet',
    shortName: '2. Bike Helmet',
    objectiveSummary: 'Cd ≤ 0.18 in Cross-Gusts',
    timeLimitSec: 80,
    targetCd: 0.18,
    allowAoA: false,
    initialAoA: 0,
    airspeedMs: 34,
    enableGusts: true,
    gustMaxDeg: 5.5,
    gustIntervalSec: 9.5,
    keepOutZone: {
      cx: -0.18,
      cy: 0.02,
      rx: 0.34,
      ry: 0.25,
      label: 'RIDER HEAD CLEARANCE',
    },
    initialPoints: [
      { id: 'le', label: 'Visor', x: -0.64, y: 0.06, minX: -1.04, maxX: -0.54, minY: -0.18, maxY: 0.24 },
      { id: 'u1', label: 'Crown', x: -0.32, y: -0.52, minX: -0.62, maxX: -0.05, minY: -0.64, maxY: -0.28 },
      { id: 'u2', label: 'Rear Shell', x: 0.38, y: -0.48, minX: 0.08, maxX: 0.72, minY: -0.62, maxY: -0.1 },
      { id: 'te', label: 'Tail Tip', x: 0.62, y: 0.04, minX: 0.45, maxX: 1.12, minY: -0.2, maxY: 0.28 },
      { id: 'l2', label: 'Neck Edge', x: 0.34, y: 0.42, minX: 0.08, maxX: 0.7, minY: 0.12, maxY: 0.56 },
      { id: 'l1', label: 'Chin Line', x: -0.34, y: 0.42, minX: -0.62, maxX: -0.05, minY: 0.22, maxY: 0.56 },
    ],
    optimalPoints: HELMET_OPTIMAL,
    optimalAoA: 0,
    introConceptIds: ['wake_gusts'],
    takeaway: 'Wrapping the rider’s head in a tapered rear fairing shrinks the low-pressure wake behind the helmet and stays stable when side breezes hit.',
  },
  {
    id: 'wing',
    index: 2,
    kicker: 'STAGE 3 OF 3 · BERNOULLI LIFT',
    title: 'Climb Aerofoil Wing',
    shortName: '3. Wing Climb',
    objectiveSummary: 'L/D ≥ 11 · Lift ≥ 0.80 · No Stall',
    timeLimitSec: 90,
    targetCd: 0.12,
    targetLift: 0.80,
    targetLD: 11.0,
    requireNoStall: true,
    allowAoA: true,
    initialAoA: 17.5,
    airspeedMs: 46,
    enableGusts: true,
    gustMaxDeg: 4.5,
    gustIntervalSec: 10.5,
    initialPoints: [
      { id: 'le', label: 'Leading Edge', x: -0.82, y: 0.0, minX: -1.1, maxX: -0.5, minY: -0.2, maxY: 0.2 },
      { id: 'u1', label: 'Upper Front', x: -0.35, y: -0.44, minX: -0.65, maxX: -0.08, minY: -0.58, maxY: -0.08 },
      { id: 'u2', label: 'Upper Rear', x: 0.35, y: -0.40, minX: 0.06, maxX: 0.72, minY: -0.56, maxY: -0.04 },
      { id: 'te', label: 'Trailing Edge', x: 0.76, y: 0.02, minX: 0.52, maxX: 1.12, minY: -0.2, maxY: 0.22 },
      { id: 'l2', label: 'Lower Rear', x: 0.35, y: 0.36, minX: 0.06, maxX: 0.72, minY: -0.04, maxY: 0.5 },
      { id: 'l1', label: 'Lower Front', x: -0.35, y: 0.38, minX: -0.65, maxX: -0.08, minY: -0.02, maxY: 0.5 },
    ],
    optimalPoints: WING_OPTIMAL,
    optimalAoA: 7.5,
    introConceptIds: ['bernoulli_lift'],
    takeaway: 'Cambered wings generate strong Bernoulli lift even at modest angles (6°–10°), giving a huge Lift-to-Drag ratio with safety margin against wind gusts!',
  },
  {
    id: 'sandbox',
    index: 3,
    kicker: 'FREE WIND TUNNEL LAB',
    title: 'Open Aero Sandbox',
    shortName: 'Free Lab',
    objectiveSummary: 'Experiment Freely with Shape, AoA & Speed',
    timeLimitSec: 0,
    targetCd: 0.12,
    targetLift: 0.75,
    targetLD: 12.0,
    allowAoA: true,
    initialAoA: 6.0,
    airspeedMs: 36,
    allowSpeedControl: true,
    enableGusts: false,
    gustMaxDeg: 4.0,
    gustIntervalSec: 12,
    initialPoints: WING_OPTIMAL.map((pt, idx) => {
      const base = [
        { id: 'le', label: 'Leading Edge', minX: -1.1, maxX: -0.45, minY: -0.22, maxY: 0.22 },
        { id: 'u1', label: 'Upper Front', minX: -0.65, maxX: -0.06, minY: -0.62, maxY: -0.06 },
        { id: 'u2', label: 'Upper Rear', minX: 0.06, maxX: 0.72, minY: -0.62, maxY: -0.04 },
        { id: 'te', label: 'Trailing Edge', minX: 0.48, maxX: 1.12, minY: -0.22, maxY: 0.22 },
        { id: 'l2', label: 'Lower Rear', minX: 0.06, maxX: 0.72, minY: -0.04, maxY: 0.62 },
        { id: 'l1', label: 'Lower Front', minX: -0.65, maxX: -0.06, minY: -0.02, maxY: 0.62 },
      ][idx];
      return { ...base, x: pt.x, y: pt.y };
    }),
    optimalPoints: WING_OPTIMAL,
    optimalAoA: 7.5,
    introConceptIds: [],
    takeaway: 'Try cranking up airspeed to see Reynolds Number climb, or pitch past 16° to watch Bernoulli lift collapse into stall!',
  },
];

export function getChallengeById(id: string): ChallengeConfig {
  return CHALLENGES.find((c) => c.id === id) ?? CHALLENGES[0];
}
