import { ConceptEntry, ConceptId, MissionConfig } from './types';

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  tir: {
    id: 'tir',
    shortLabel: 'Total Internal Reflection',
    title: 'Total Internal Reflection (TIR)',
    lead: 'Fiber-optic cables trap light inside a hair-thin glass core by turning the outer glass wall into a perfect mirror.',
    howItWorks:
      'Light travels slower in denser glass (higher refractive index n₁) and faster in less-dense glass (lower n₂). When the Core has a higher refractive index than the Cladding (n₁ > n₂), light hitting the wall at a shallow glancing angle bounces 100% back inside instead of escaping!',
    formula: 'Required for TIR:  n₁ (Core)  >  n₂ (Cladding)',
    realWorld:
      'Over 98% of international internet traffic—video calls, games, and websites—races across the ocean floor inside glass strands no thicker than a human hair using Total Internal Reflection.',
  },
  critical_angle: {
    id: 'critical_angle',
    shortLabel: 'Critical Angle',
    title: 'The Critical Angle (θc)',
    lead: 'The Critical Angle is the exact steepness limit that decides whether a laser bounces inside the glass or leaks out.',
    howItWorks:
      'Measure the angle between the laser beam and a line straight out from the glass wall (called the Normal). If the beam strikes at an angle GREATER than θc, it reflects cleanly. Making the gap between n₁ and n₂ larger lowers θc, giving you a wider safe bounce zone!',
    formula: 'θc = arcsin( n₂ / n₁ )   •   Bounce if θ_hit > θc',
    realWorld:
      'Optical engineers carefully choose glass recipes (like pure silica doped with germanium) to tune the critical angle for both short home fibers and 6,000-kilometer ocean cables.',
  },
  bend_loss: {
    id: 'bend_loss',
    shortLabel: 'Cable Bend Loss',
    title: 'Cable Bend Loss (Macrobending)',
    lead: 'Bending a glass fiber into a tight kink lets laser light slip straight out of the curve into the ocean!',
    howItWorks:
      'On a sharp curve, the laser beam hits the outer glass wall much more head-on (a smaller angle than the Critical Angle θc). Instead of bouncing, the light refracts out through the cladding and weakens your signal.',
    formula: 'Safe Curve:  Bend Radius > Minimum Safe Radius',
    realWorld:
      'Cable-laying ships map underwater mountains and trenches so transoceanic cables sweep in gentle curves, and home fiber installers use curved trays to prevent kinks.',
  },
  wdm: {
    id: 'wdm',
    shortLabel: '64-Color WDM',
    title: 'Wavelength-Division Multiplexing (WDM)',
    lead: 'Instead of sending one laser down a fiber, engineers send 64 different rainbow colors down the exact same strand at once!',
    howItWorks:
      'Different colors of light have slightly different wavelengths and pass right through each other without interfering. A Multiplexer Prism merges many colored lasers into one beam at the start, and a Demultiplexer splits them cleanly back into separate data streams at the destination.',
    formula: 'Total Capacity = Channels (up to 64) × Speed per Color',
    realWorld:
      'Dense WDM (DWDM) lets a single transoceanic fiber pair carry over 30 to 64 Terabits per second—enough to stream millions of HD movies across the Atlantic simultaneously.',
  },
  repeater: {
    id: 'repeater',
    shortLabel: 'Ocean Repeater',
    title: 'Transoceanic Optical Repeater',
    lead: 'Even ultra-pure glass slightly dims light over thousands of kilometers, so undersea repeaters boost all 64 colors at once.',
    howItWorks:
      'Every 60–100 km along the ocean floor, a titanium capsule called an Erbium-Doped Fiber Amplifier (EDFA) uses a tiny pump laser to energize passing light pulses directly—no slow conversion to electricity needed!',
    formula: 'Signal Out = Amplified Signal In (All Wavelengths Together)',
    realWorld:
      'Modern subsea cables carry high-voltage power in a thin copper sleeve to run hundreds of deep-sea optical repeaters 4,000 meters beneath the waves for 25+ years.',
  },
};

export const CONCEPT_ORDER: ConceptId[] = [
  'tir',
  'critical_angle',
  'bend_loss',
  'wdm',
  'repeater',
];

export const MISSIONS: MissionConfig[] = [
  {
    id: 0,
    name: 'Mission 1: Trap the Light (TIR)',
    objective: 'Set Core (n₁) higher than Cladding (n₂) to lock Total Internal Reflection, then Send Data Burst.',
    targetTbps: 4.0,
    initialNCore: 1.42,
    initialNCladding: 1.48,
    initialChannels: 8,
    controlPoints: [
      { id: 'tx', nx: 0.12, ny: 0.48, draggable: false, label: 'New York TX' },
      { id: 'mux', nx: 0.25, ny: 0.48, draggable: false },
      { id: 'mid1', nx: 0.42, ny: 0.45, draggable: true, label: 'Cable Buoy A' },
      { id: 'mid2', nx: 0.62, ny: 0.50, draggable: true, label: 'Cable Buoy B' },
      { id: 'demux', nx: 0.78, ny: 0.48, draggable: false },
    ],
    prismStart: { x: 0.25, y: 0.48 },
    prismTarget: { x: 0.25, y: 0.48 },
    repeaterPos: { x: 0.52, y: 0.47 },
    introConcept: 'tir',
    requirePrism: false,
    requireRepeater: false,
  },
  {
    id: 1,
    name: 'Mission 2: Smooth Cable Bends',
    objective: 'Drag the glowing ocean Cable Buoys to straighten the sharp kink and stop Bend Loss!',
    targetTbps: 8.0,
    initialNCore: 1.54,
    initialNCladding: 1.44,
    initialChannels: 16,
    controlPoints: [
      { id: 'tx', nx: 0.12, ny: 0.48, draggable: false, label: 'New York TX' },
      { id: 'mux', nx: 0.25, ny: 0.48, draggable: false },
      { id: 'mid1', nx: 0.45, ny: 0.20, draggable: true, label: 'Cable Buoy A' },
      { id: 'mid2', nx: 0.56, ny: 0.78, draggable: true, label: 'Cable Buoy B' },
      { id: 'demux', nx: 0.78, ny: 0.48, draggable: false },
    ],
    prismStart: { x: 0.25, y: 0.48 },
    prismTarget: { x: 0.25, y: 0.48 },
    repeaterPos: { x: 0.51, y: 0.48 },
    introConcept: 'bend_loss',
    requirePrism: false,
    requireRepeater: false,
  },
  {
    id: 2,
    name: 'Mission 3: Rainbow Prism (WDM)',
    objective: 'Drag the Wavelength Filter Prism onto the glowing MUX target ring to combine 16 rainbow channels!',
    targetTbps: 12.0,
    initialNCore: 1.56,
    initialNCladding: 1.43,
    initialChannels: 16,
    controlPoints: [
      { id: 'tx', nx: 0.12, ny: 0.48, draggable: false, label: 'New York TX' },
      { id: 'mux', nx: 0.25, ny: 0.48, draggable: false },
      { id: 'mid1', nx: 0.43, ny: 0.44, draggable: true, label: 'Cable Buoy A' },
      { id: 'mid2', nx: 0.61, ny: 0.51, draggable: true, label: 'Cable Buoy B' },
      { id: 'demux', nx: 0.78, ny: 0.48, draggable: false },
    ],
    prismStart: { x: 0.25, y: 0.23 },
    prismTarget: { x: 0.25, y: 0.48 },
    repeaterPos: { x: 0.52, y: 0.47 },
    introConcept: 'wdm',
    requirePrism: true,
    requireRepeater: false,
  },
  {
    id: 3,
    name: 'Mission 4: 64-Ch Ocean Backbone',
    objective: 'Tune glass TIR, smooth the kink, align the Prism, route through the Repeater, and send a 64-Channel burst!',
    targetTbps: 48.0,
    initialNCore: 1.45,
    initialNCladding: 1.48,
    initialChannels: 64,
    controlPoints: [
      { id: 'tx', nx: 0.12, ny: 0.48, draggable: false, label: 'New York TX' },
      { id: 'mux', nx: 0.25, ny: 0.48, draggable: false },
      { id: 'mid1', nx: 0.41, ny: 0.22, draggable: true, label: 'Cable Buoy A' },
      { id: 'mid2', nx: 0.62, ny: 0.74, draggable: true, label: 'Cable Buoy B' },
      { id: 'demux', nx: 0.78, ny: 0.48, draggable: false },
    ],
    prismStart: { x: 0.25, y: 0.72 },
    prismTarget: { x: 0.25, y: 0.48 },
    repeaterPos: { x: 0.52, y: 0.48 },
    introConcept: 'repeater',
    requirePrism: true,
    requireRepeater: true,
  },
  {
    id: 4,
    name: 'Free Sandbox Lab',
    objective: 'Experiment freely with refractive indices, bend losses, the filter prism, and 64-channel WDM bursts!',
    targetTbps: 0,
    initialNCore: 1.58,
    initialNCladding: 1.42,
    initialChannels: 64,
    controlPoints: [
      { id: 'tx', nx: 0.12, ny: 0.48, draggable: false, label: 'New York TX' },
      { id: 'mux', nx: 0.25, ny: 0.48, draggable: false },
      { id: 'mid1', nx: 0.43, ny: 0.43, draggable: true, label: 'Cable Buoy A' },
      { id: 'mid2', nx: 0.61, ny: 0.52, draggable: true, label: 'Cable Buoy B' },
      { id: 'demux', nx: 0.78, ny: 0.48, draggable: false },
    ],
    prismStart: { x: 0.25, y: 0.48 },
    prismTarget: { x: 0.25, y: 0.48 },
    repeaterPos: { x: 0.52, y: 0.48 },
    introConcept: 'tir',
    requirePrism: false,
    requireRepeater: false,
  },
];

export const RAINBOW_SPECTRUM = [
  '#ff4d6d', // 1565 nm Red
  '#ff9f1c', // 1558 nm Amber
  '#ffe66d', // 1552 nm Gold
  '#34f5a8', // 1546 nm Emerald
  '#38e8ff', // 1540 nm Cyan
  '#5e8bff', // 1534 nm Cobalt
  '#c77dff', // 1528 nm Violet
];
