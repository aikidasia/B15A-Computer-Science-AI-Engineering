import type { ConceptId, SaveData, SiteConfig } from './types';

export const BETZ_LIMIT = 16 / 27; // 0.59259... (~59.3%)
export const AIR_DENSITY = 1.225; // kg/m^3 at sea level
export const YEAR_DURATION_SECONDS = 56; // 1 simulated year = 56s at 1x speed

export const SITES: SiteConfig[] = [
  {
    id: 0,
    name: 'Site 1: Breezy Bay Bluff',
    subtitle: 'Gentle Coastal Sandbox · Glowing Pitch Guides',
    bgKey: 'bg_site1',
    bgPath: 'assets/backgrounds/site1_bluff.png',
    isOffshore: false,
    targetMWh: 4200,
    minDiameter: 40,
    maxDiameter: 80,
    safeGaleLimit: 19,
    seasonBaseWind: [8.5, 6.8, 10.5, 13.0],
    peakGustWind: 21.5,
    showPitchGuides: true,
    engineeringNote:
      'Onshore coastal bluffs give steady sea breezes—ideal for testing blade pitch and learning Betz\'s 59.3% limit safely.',
  },
  {
    id: 1,
    name: 'Site 2: Cape Gale Headland',
    subtitle: 'Windy Rocky Coast · Stronger Autumn Gales',
    bgKey: 'bg_site2',
    bgPath: 'assets/backgrounds/site2_headland.png',
    isOffshore: false,
    targetMWh: 15000,
    minDiameter: 50,
    maxDiameter: 112,
    safeGaleLimit: 21,
    seasonBaseWind: [11.0, 9.0, 14.5, 17.5],
    peakGustWind: 27.5,
    showPitchGuides: false,
    engineeringNote:
      'Headland cliffs accelerate ocean air upward. Larger rotors unlock huge R² gains, but smart storm cut-out speeds are essential!',
  },
  {
    id: 2,
    name: 'Site 3: North Sea Offshore Array',
    subtitle: 'Deep-Water Offshore · High-Power Gales',
    bgKey: 'bg_site3',
    bgPath: 'assets/backgrounds/site3_offshore.png',
    isOffshore: true,
    targetMWh: 34000,
    minDiameter: 60,
    maxDiameter: 140,
    safeGaleLimit: 23,
    seasonBaseWind: [13.5, 11.2, 17.2, 20.5],
    peakGustWind: 33.0,
    showPitchGuides: false,
    engineeringNote:
      'Open ocean water has almost no friction, letting massive 140 m offshore turbines harvest megawatts of clean electricity year-round.',
  },
];

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedSites: [0],
  bestMWhBySite: {},
  seenConcepts: [],
  tutorialCompleted: false,
};

export interface ConceptDialog {
  id: ConceptId;
  eyebrow: string;
  title: string;
  paragraphs: string[];
  formula: string;
  tip: string;
}

export const CONCEPTS: Record<ConceptId, ConceptDialog> = {
  welcome_betz: {
    id: 'welcome_betz',
    eyebrow: 'Aerodynamics 101 · Betz\'s Law',
    title: 'Why Can\'t We Capture 100% of the Wind?',
    paragraphs: [
      'Hi! I\'m Maya, your Lead Wind Engineer. You might think a perfect turbine should stop all the wind to grab 100% of its energy—but if air stops dead behind the blades, it creates a traffic jam!',
      'Fresh wind gets blocked and flows around the turbine instead. In 1919, physicist Albert Betz proved the maximum energy any wind turbine can capture is 59.3%—the Betz Limit.',
    ],
    formula: 'Betz Limit: Cp(max) = 16 / 27 ≈ 59.3%',
    tip: 'Watch the streamlines! Smooth slowing air = high efficiency. Red swirling air = blocked wind!',
  },
  air_blockage: {
    id: 'air_blockage',
    eyebrow: 'Live Flow Discovery · Air Blockage',
    title: 'Too Much Drag Blocks New Wind!',
    paragraphs: [
      'Notice how the airflow streamlines turned amber-red and started swirling around your rotor? Your Blade Pitch angle is too flat against the wind.',
      'Like holding a wide board flat into a breeze, it tries to stop too much air at once—pushing fresh wind around the outside and dropping your Efficiency (Cp%).',
    ],
    formula: 'Optimal Induction: Slow the wind by 1/3, let 2/3 flow smoothly through!',
    tip: 'Increase your Blade Pitch angle slightly until the streamlines turn bright cyan-green.',
  },
  r2_v3_scaling: {
    id: 'r2_v3_scaling',
    eyebrow: 'Turbine Scaling · R² and v³ Power Law',
    title: 'Why Bigger Blades & Faster Wind Multiply Power!',
    paragraphs: [
      'Wind power grows dramatically with two numbers: Rotor Radius (R) and Wind Speed (v).',
      'Doubling your blade length makes the swept circle 4× larger (R²). Even wilder: doubling wind speed delivers 8× more energy (v³) because faster air carries more kinetic energy AND more air arrives every second!',
    ],
    formula: 'Power = Cp × ½ × ρ × (π · R²) × v³',
    tip: 'Wider rotors earn huge MWh in gentle breezes—just watch your gearbox when winter gales arrive!',
  },
  storm_feathering: {
    id: 'storm_feathering',
    eyebrow: 'Safety Engineering · Storm Feathering',
    title: 'Auto-Feathering Protects the Gearbox!',
    paragraphs: [
      'A gale just exceeded your Cut-Out Speed! Your turbine automatically rotated its blades edge-on into the wind—a safety move called "feathering."',
      'Just like turning a kayak paddle sideways to slice cleanly through water, feathered blades shed dangerous wind force so the gearbox stays cool and unbroken.',
    ],
    formula: 'Wind Speed > Cut-Out Speed → Pitch slews to 88° (Zero Stress)',
    tip: 'Set Cut-Out Speed too high and storms damage the gearbox; set it too low and you miss safe energy!',
  },
};

export interface TutorialStepDef {
  step: number;
  tag: string;
  text: string;
  highlightCard: 'card-pitch' | 'card-diameter' | 'card-cutout' | null;
}

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    step: 0,
    tag: 'Step 1 of 4 · Tune Blade Pitch',
    text: 'Follow the glowing arrows on the turbine! Adjust Blade Pitch until Efficiency (Cp) climbs above 50% near the 59.3% Betz Limit.',
    highlightCard: 'card-pitch',
  },
  {
    step: 1,
    tag: 'Step 2 of 4 · Scale Rotor Diameter (R²)',
    text: 'Great airflow! Now slide Rotor Diameter up to 74 m or wider and watch Power Output jump with swept area (πR²).',
    highlightCard: 'card-diameter',
  },
  {
    step: 2,
    tag: 'Step 3 of 4 · Set Storm Cut-Out',
    text: 'Winter gales can overheat the gearbox. Adjust Storm Cut-Out Speed (around 18–20 m/s) or tap Feather to see blades slice safely through wind.',
    highlightCard: 'card-cutout',
  },
  {
    step: 3,
    tag: 'Step 4 of 4 · Hit the Annual MWh Target',
    text: 'You\'re ready! Keep tuning across Spring, Summer, Autumn, and Winter to reach 4,200 MWh and unlock Cape Gale Headland!',
    highlightCard: null,
  },
];

export const GLOSSARY_ENTRIES: Array<{ term: string; plain: string }> = [
  {
    term: 'Betz\'s Law (59.3% Limit)',
    plain:
      'The physics speed-limit of wind turbines. Stopping 100% of the air blocks new wind from entering, so at most 59.3% of wind energy can be captured.',
  },
  {
    term: 'Blade Pitch / Twist Angle',
    plain:
      'How tilted the blades are into the wind. Low angles catch more wind (or block too much!), while 88°–90° turns blades edge-on ("feathered") to let storms pass safely.',
  },
  {
    term: 'Swept Area (πR²) & Cubic Wind (v³)',
    plain:
      'Power scales with Radius squared (R²) and Wind Speed cubed (v³). A 2× wider rotor gives 4× power; 2× faster wind gives 8× power!',
  },
  {
    term: 'Cut-Out Speed & Feathering',
    plain:
      'The wind speed where the turbine automatically feathers its blades to zero-lift so storm gusts don\'t overload the gearbox.',
  },
  {
    term: 'Megawatt (MW) vs. Megawatt-hour (MWh)',
    plain:
      'MW measures how fast you make electricity right now (like speed). MWh measures total electricity delivered over time (like distance traveled). 1,000 MWh powers ~100 homes for a year!',
  },
];
