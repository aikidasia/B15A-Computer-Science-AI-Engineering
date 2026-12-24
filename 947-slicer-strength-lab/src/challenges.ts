import type { ChallengeSpec, ConceptCard, TutorialStep } from './types';

export const CONCEPT_CARDS: Record<string, ConceptCard> = {
  anisotropic: {
    id: 'anisotropic',
    title: 'Anisotropic Strength & Layer Lines',
    tag: 'CORE PRINCIPLE',
    kidSummary:
      'Think of a 3D print like a stack of pancakes glued together—or wood grain! Plastic fibers are super strong when pulled ALONG the flat layers, but much easier to snap apart BETWEEN layers (called delamination).',
    realWorldTip:
      'Real aerospace and robotics engineers rotate brackets before slicing so the main pulling force runs along the layer lines instead of peeling layers apart.',
    accent: 'cyan',
  },
  overhangs: {
    id: 'overhangs',
    title: 'Overhangs & Support Scaffolds',
    tag: 'PRINT GEOMETRY',
    kidSummary:
      'A 3D printer melts plastic layer by layer from the bottom up—it cannot print in mid-air! Any downward slope steeper than 45° glows orange/red because molten plastic will droop unless you tilt the part or add Auto-Supports.',
    realWorldTip:
      'Tilting a bracket to 45° often lets it print cleanly with zero supports, saving plastic, print time, and cleanup work!',
    accent: 'amber',
  },
  infill: {
    id: 'infill',
    title: 'Infill Patterns: Honeycomb, Gyroid & Grid',
    tag: 'INTERNAL STRUCTURE',
    kidSummary:
      'Just like beehives and bird bones, 3D prints are mostly hollow inside with a smart geometric lattice called infill. 20% Honeycomb gives great strength in all directions without wasting plastic; Gyroid handles twisting from every angle; Grid is fast but weaker diagonally.',
    realWorldTip:
      'Printing at 100% solid rarely doubles strength—it mostly wastes filament and time. Engineers usually use 15%–35% Honeycomb or Gyroid!',
    accent: 'emerald',
  },
  thermal: {
    id: 'thermal',
    title: 'Thermal Warping & Bed Adhesion',
    tag: 'THERMAL CHAMBER',
    kidSummary:
      'When hot plastic cools rapidly—or swings between freezing cold and scorching heat—it shrinks! That pulls the bottom corners upward like a curling potato chip. Adding an Adhesion Brim anchors the edges to the bed, while moderate infill (20%–35%) prevents heavy shrinkage.',
    realWorldTip:
      'Industrial printers use heated chambers, brims, and Gyroid/Honeycomb infill to keep outdoor electronics housings flat and warp-free.',
    accent: 'rose',
  },
};

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'inspect',
    title: 'Step 1 of 4: Inspect Overhangs',
    instruction: 'Drag in the 3D viewport to orbit around the L-Bracket. Notice the glowing orange underside—that 90° overhang cannot print in mid-air!',
    mobileInstruction: 'Drag with one finger to orbit around the L-Bracket and inspect the glowing orange overhang.',
    hint: 'Orbit the camera slightly to continue.',
  },
  {
    id: 'orient',
    title: 'Step 2 of 4: Tilt Pitch to 45°',
    instruction: 'Click the "45° Tilt" button (or drag the Pitch slider to 45°). Watch the horizontal layer lines align across the corner and the overhang warning turn green!',
    mobileInstruction: 'Tap the "45° Tilt" button to rotate the bracket and eliminate the steep overhang.',
    hint: 'Set Pitch between 35° and 55°.',
  },
  {
    id: 'slice',
    title: 'Step 3 of 4: Slice & Preview Toolpaths',
    instruction: 'Click "Slice & Preview" at the bottom to peek inside the translucent shell and see the glowing 20% Honeycomb infill pattern.',
    mobileInstruction: 'Tap "Slice & Preview" below to inspect the glowing layers and 20% Honeycomb infill.',
    hint: 'Open Slice & Preview to see the internal toolpaths.',
  },
  {
    id: 'test',
    title: 'Step 4 of 4: Run the Load Test',
    instruction: 'Press "Run Load Test" to apply real tensile force to your bracket and verify whether your layer orientation survives!',
    mobileInstruction: 'Tap "Run Load Test" to test your bracket under tensile load!',
    hint: 'Click Run Load Test to complete onboarding.',
  },
];

export const CHALLENGES: ChallengeSpec[] = [
  {
    id: 'bracket_overhang',
    index: 0,
    title: 'Challenge 1: Bracket Overhang & Layer Alignment',
    shortTitle: '1. L-Bracket',
    modelUrl: 'assets/models/bracket.glb',
    partName: 'Structural L-Bracket',
    testType: 'tensile',
    testButtonLabel: 'Run Load Test',
    briefing:
      'This wall-mounted L-Bracket carries a heavy diagonal pull across its corner. Right now its horizontal arm has a 90° overhang and weak layer alignment. Tilt Pitch by 45° to self-support the arm and align the layer lines!',
    objectiveSummary: 'Tilt Pitch ~45° • Overhang ≤ 45° • Mass ≤ 48g',
    loadAxisLocal: [0, 0.707, 0.707],
    baseShellMassG: 26,
    basePrintTimeMin: 58,
    maxMassBudgetG: 48,
    maxTimeBudgetMin: 115,
    minStrengthRequired: 74,
    minThermalRequired: 0,
    maxOverhangWithoutSupports: 48,
    initialSettings: {
      orientation: { pitch: 0, roll: 0, yaw: 0 },
      infillPattern: 'honeycomb',
      infillDensity: 20,
      autoSupports: false,
      brimEnabled: false,
    },
    idealPitchDeg: 45,
    introConceptId: 'anisotropic',
    showBrimControl: false,
  },
  {
    id: 'cantilever_infill',
    index: 1,
    title: 'Challenge 2: Cantilever Multi-Axis Strength',
    shortTitle: '2. Cantilever',
    modelUrl: 'assets/models/cantilever.glb',
    partName: 'Robot Cantilever Arm',
    testType: 'multiaxis',
    testButtonLabel: 'Run Multi-Axis Test',
    briefing:
      'A robotic crane arm faces bending and twisting forces from multiple angles. Standing upright breaks it along weak layers! Lay it flat (Pitch 0°, Roll 0°), pick 20%–35% Honeycomb or Gyroid infill, and stay within mass & time budgets.',
    objectiveSummary: 'Strength ≥ 78% • Mass ≤ 54g • Time ≤ 125m',
    loadAxisLocal: [1, 0, 0],
    baseShellMassG: 31,
    basePrintTimeMin: 68,
    maxMassBudgetG: 54,
    maxTimeBudgetMin: 125,
    minStrengthRequired: 78,
    minThermalRequired: 0,
    maxOverhangWithoutSupports: 50,
    initialSettings: {
      orientation: { pitch: 0, roll: 90, yaw: 0 },
      infillPattern: 'grid',
      infillDensity: 10,
      autoSupports: false,
      brimEnabled: false,
    },
    idealPitchDeg: 0,
    introConceptId: 'infill',
    showBrimControl: false,
  },
  {
    id: 'thermal_chamber',
    index: 2,
    title: 'Challenge 3: Thermal Stress Chamber',
    shortTitle: '3. Thermal Chamber',
    modelUrl: 'assets/models/bridge_housing.glb',
    partName: 'Sensor Bridge Housing',
    testType: 'thermal',
    testButtonLabel: 'Run Thermal Test',
    briefing:
      'Rapid swings from -20°C to +85°C cause uneven shrinkage and corner warping! Balance 20%–35% Honeycomb/Gyroid infill (too dense warps more!), flip or support the bridge roof, and enable Bed Adhesion Brim to anchor the corners.',
    objectiveSummary: 'Thermal ≥ 76% • Overhang/Supports OK • Mass ≤ 64g',
    loadAxisLocal: [1, 0, 0.25],
    baseShellMassG: 36,
    basePrintTimeMin: 78,
    maxMassBudgetG: 64,
    maxTimeBudgetMin: 150,
    minStrengthRequired: 68,
    minThermalRequired: 76,
    maxOverhangWithoutSupports: 48,
    initialSettings: {
      orientation: { pitch: 0, roll: 0, yaw: 0 },
      infillPattern: 'grid',
      infillDensity: 80,
      autoSupports: false,
      brimEnabled: false,
    },
    idealPitchDeg: 180,
    introConceptId: 'thermal',
    showBrimControl: true,
  },
];
