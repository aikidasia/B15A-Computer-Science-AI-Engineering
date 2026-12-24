import type { ChallengeSpec, TutorialStep, VocabEntry } from '../types';

export const VOCAB_ENTRIES: Record<string, VocabEntry> = {
  elastic_limit: {
    id: 'elastic_limit',
    term: 'Elastic Limit (Bounce-Back Zone)',
    tagline: 'Stretch it, let go, and it snaps right back!',
    plainDefinition:
      'The Elastic Region is the straight starting slope of the graph. As long as you stay below the Elastic Limit, the material acts like a spring—when you release the pull, it returns to its exact original length with zero permanent damage.',
    realWorldExample:
      'A trampoline spring or a bridge beam flexing slightly when a truck drives over it, then bouncing straight back.',
    color: '#38bdf8',
  },
  youngs_modulus: {
    id: 'youngs_modulus',
    term: "Young's Modulus (Stiffness)",
    tagline: 'How steep the elastic hill is!',
    plainDefinition:
      "Young's Modulus measures how stiff a material is—it is literally the slope of the straight Elastic line (Stress divided by Strain). A steep line like Steel (200 GPa) means it takes huge force to stretch it even a tiny bit. A flat line like Rubber (0.05 GPa) means it stretches easily.",
    realWorldExample:
      'Comparing a steel crowbar (high stiffness) to a rubber resistance band (low stiffness).',
    color: '#818cf8',
  },
  yield_strength: {
    id: 'yield_strength',
    term: 'Yield Point & Plastic Deformation',
    tagline: 'The point of no return!',
    plainDefinition:
      'The Yield Point is the exact stress where a material stops bouncing back and starts permanently bending or stretching. Engineers call this permanent stretch "plastic deformation." If you release the load after yielding, the sample stays longer forever!',
    realWorldExample:
      'Bending a metal paperclip too far—it stays bent instead of springing back straight.',
    color: '#f59e0b',
  },
  ductile_vs_brittle: {
    id: 'ductile_vs_brittle',
    term: 'Ductile vs. Brittle Materials',
    tagline: 'Warning bend vs. sudden snap!',
    plainDefinition:
      'Ductile materials (like Steel and Aluminum) stretch and thin out ("neck") visibly before snapping, giving people time to spot danger. Brittle materials (like Glass and Ceramics) do not bend permanently at all—they hold rigid and then shatter suddenly.',
    realWorldExample:
      'Car bumpers and airplane wings use ductile metals so they bend and absorb energy instead of shattering like a glass mug.',
    color: '#f43f5e',
  },
  safety_factor: {
    id: 'safety_factor',
    term: 'Safety Factor & Overload Spikes',
    tagline: 'Building in an extra strength cushion.',
    plainDefinition:
      'A Safety Factor compares a material’s breaking or yield strength to the normal everyday load (Strength ÷ Normal Load). A Safety Factor of 2.0 means the part can handle double its normal weight—protecting structures from unexpected Overload Spikes!',
    realWorldExample:
      'Elevator cables are built with a Safety Factor of 8 to 12 so they stay safe even during sudden jolts.',
    color: '#34d399',
  },
  fatigue_cycling: {
    id: 'fatigue_cycling',
    term: 'Fatigue Cycling (Repeated Stress)',
    tagline: 'Tiny waves can add up to big cracks.',
    plainDefinition:
      'Even if a single pull is too weak to break a part, pulling and releasing it over and over (Fatigue Cycling) creates microscopic cracks. Over time, fatigue lowers how much load the material can safely survive.',
    realWorldExample:
      'Flexing a metal tab on a soda can back and forth until it snaps—even though one bend wasn’t enough to break it.',
    color: '#fb923c',
  },
};

export const VOCAB_ORDER = [
  'elastic_limit',
  'youngs_modulus',
  'yield_strength',
  'ductile_vs_brittle',
  'safety_factor',
  'fatigue_cycling',
];

export const CHALLENGES: ChallengeSpec[] = [
  {
    id: 'airplane_wing',
    title: 'Mission 1: Airplane Wing Spar',
    shortTitle: 'Airplane Wing',
    application: 'Commercial Jet Wing Structure',
    brief:
      'Certify a lightweight, ductile spar that carries 140 MPa in flight (Safety Factor ≥ 1.8), survives repeated turbulence fatigue waves, and bends visibly before breaking.',
    operatingLoadMPa: 140,
    requiredSafetyFactor: 1.8,
    peakHazardLoadMPa: 215,
    maxDensityGCm3: 4.0,
    minTempC: null,
    requiresDuctileWarning: true,
    maxOperatingStrainPct: 5.0,
    hazard: 'fatigue',
    hazardLabel: 'Fatigue Cycling (Turbulence)',
    hazardDescription: '5 rapid aerodynamic stress waves test for micro-fractures.',
    idealMaterial: 'aluminum',
    successNote:
      'Aerospace Aluminum passes! It is nearly 3× lighter than Steel, clears the 1.8× Safety Factor, shrugs off turbulence fatigue, and bends ductily as a safety warning.',
  },
  {
    id: 'suspension_cable',
    title: 'Mission 2: Suspension Bridge Cable',
    shortTitle: 'Bridge Cable',
    application: 'Harbor Suspension Bridge',
    brief:
      'Certify a high-strength cable rated for 200 MPa normal traffic that survives a sudden 350 MPa Peak Stress Overload spike without snapping—with ductile warning!',
    operatingLoadMPa: 200,
    requiredSafetyFactor: 1.75,
    peakHazardLoadMPa: 350,
    maxDensityGCm3: null,
    minTempC: null,
    requiresDuctileWarning: true,
    maxOperatingStrainPct: 12.0,
    hazard: 'overload',
    hazardLabel: 'Peak Stress Overload Spike',
    hazardDescription: 'A sudden freight + storm wind surge spikes tension to 350 MPa!',
    idealMaterial: 'steel',
    successNote:
      'Structural Steel passes! Its 450 MPa ultimate strength and ductile toughness absorb the 350 MPa overload spike where Aluminum snaps and Glass shatters.',
  },
  {
    id: 'heat_shield',
    title: 'Mission 3: Thermal Heat Shield Panel',
    shortTitle: 'Heat Shield',
    application: 'Spacecraft Re-Entry Tile',
    brief:
      'Certify an ultra-rigid tile that survives 1000°C re-entry heat and holds 110 MPa aerodynamic pressure with under 1% flex. Remember: brittle materials need strict safety margins!',
    operatingLoadMPa: 110,
    requiredSafetyFactor: 1.5,
    peakHazardLoadMPa: 125,
    maxDensityGCm3: 4.5,
    minTempC: 1000,
    requiresDuctileWarning: false,
    maxOperatingStrainPct: 1.0,
    hazard: 'thermal_pulse',
    hazardLabel: '1000°C Thermal + Pressure Pulse',
    hazardDescription: 'Extreme re-entry heat tests thermal rating and brittle safety limits.',
    idealMaterial: 'glass',
    successNote:
      'Borosilicate Glass / Ceramic passes! Metals soften and melt below 1000°C. Because Glass is brittle with zero yield warning, engineers must keep stress strictly below 180 MPa!',
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'pull_elastic',
    title: 'Step 1 of 4: Apply Tensile Load',
    instruction:
      'Hold the PULL LOAD button (or press SPACE / UP arrow) to stretch the Steel sample into the cyan Elastic Zone (around 100–180 MPa).',
    targetHint: 'Hold PULL LOAD',
  },
  {
    id: 'release_bounce',
    title: 'Step 2 of 4: Test Elastic Bounce-Back',
    instruction:
      'Now press RELEASE LOAD! Because you stayed below the Yield Point, watch the sample spring all the way back to 0% strain.',
    targetHint: 'Press RELEASE LOAD',
  },
  {
    id: 'cross_yield',
    title: 'Step 3 of 4: Cross the Yield Point',
    instruction:
      'Hold PULL LOAD again—this time past 250 MPa! Watch the graph bend at the Yield Point and see the steel begin to thin (neck) in the middle.',
    targetHint: 'Pull past 250 MPa',
  },
  {
    id: 'complete_lab',
    title: 'Step 4 of 4: Break It or Start Missions!',
    instruction:
      'Keep pulling until it turns glowing red and snaps—or tap CHALLENGES above to certify materials for real-world wings, bridges, and heat shields!',
    targetHint: 'Snap sample or try Challenges',
  },
];
