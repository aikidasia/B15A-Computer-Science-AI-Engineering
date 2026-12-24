import { ConceptCard, LayerId, LayerSpec, MissionConfig, SaveData } from './types';

export const TARGET_TEMP_C = 21.0;
export const TARGET_MIN_C = 18.0;
export const TARGET_MAX_C = 24.0;
export const SAFE_MIN_C = 10.0;
export const SAFE_MAX_C = 34.0;
export const MAX_SUIT_LAYERS = 5;

export const LAYERS: Record<LayerId, LayerSpec> = {
  mylar: {
    id: 'mylar',
    name: 'Reflective Mylar',
    shortName: 'Mylar Foil',
    icon: 'assets/sprites/icon_mylar.png',
    colorHex: '#f0c45c',
    colorNum: 0xf0c45c,
    effectLabel: 'Reflects Sun • Traps Heat',
    description: 'Gold-coated foil that bounces solar radiation away in sunlight and holds warmth in eclipse.',
    conceptId: 'mylar_mli',
  },
  sublimator: {
    id: 'sublimator',
    name: 'Water-Sublimator',
    shortName: 'Cooling Loop',
    icon: 'assets/sprites/icon_sublimator.png',
    colorHex: '#5ce1ff',
    colorNum: 0x5ce1ff,
    effectLabel: 'Active Cooling (-135 W)',
    description: 'Pumps cool water around the astronaut and vents excess body heat into space as vapor.',
    conceptId: 'sublimation',
  },
  kevlar: {
    id: 'kevlar',
    name: 'Micrometeoroid Kevlar',
    shortName: 'Kevlar Weave',
    icon: 'assets/sprites/icon_kevlar.png',
    colorHex: '#e8d8a8',
    colorNum: 0xe8d8a8,
    effectLabel: 'Blocks Debris • Mild Insul.',
    description: 'High-strength woven shield that stops tiny high-speed space pebbles from puncturing the suit.',
    conceptId: 'micrometeoroids',
  },
  aerogel: {
    id: 'aerogel',
    name: 'Aerogel Joint Liner',
    shortName: 'Aerogel Liner',
    icon: 'assets/sprites/icon_aerogel.png',
    colorHex: '#9bd4ff',
    colorNum: 0x9bd4ff,
    effectLabel: 'Stops Joint Stress • Insul.',
    description: 'Ultra-light flexible bellows liner that protects suit joints from thermal expansion and contraction.',
    conceptId: 'thermal_expansion',
  },
};

export const LAYER_ORDER: LayerId[] = ['mylar', 'sublimator', 'kevlar', 'aerogel'];

export const CONCEPTS: Record<string, ConceptCard> = {
  vacuum_heat: {
    id: 'vacuum_heat',
    tag: 'Space Physics 101',
    title: 'Vacuum Heat Transfer',
    body: 'In space there is no air to carry heat away by wind or touch. That means an astronaut can overheat from their own body heat (+120 Watts) just as easily as they can freeze in shadow! Your goal is to stack suit layers to keep the inside temperature near a comfortable 21°C.',
    realWorldFact: 'Real NASA EMU space suits have 14 separate layers—from soft cooling underwear inside to tough reflective shields outside.',
  },
  mylar_mli: {
    id: 'mylar_mli',
    tag: 'Thermal Shielding',
    title: 'Multi-Layer Insulation (Mylar)',
    body: 'Reflective Mylar acts like a giant space mirror. In direct sunlight (+120°C), it bounces harsh solar rays away before they heat the suit. In dark eclipse (-150°C), it works like a thermos bottle to keep the astronaut’s warmth from escaping into space.',
    realWorldFact: 'Engineers crinkle gold Mylar foil on purpose so the layers barely touch—stopping heat from sneaking through by conduction.',
  },
  sublimation: {
    id: 'sublimation',
    tag: 'Active Cooling',
    title: 'Liquid Cooling & Sublimation',
    body: 'Because insulated suits trap body heat, astronauts wear a Liquid-Cooling Garment lined with water tubes. Warm water flows to a Water-Sublimator, where ice turns straight into gas (sublimation) in vacuum—carrying huge amounts of heat safely away!',
    realWorldFact: 'An astronaut’s cooling garment contains about 90 meters (300 feet) of tiny flexible water tubes.',
  },
  eclipse_balance: {
    id: 'eclipse_balance',
    tag: 'Orbital Dynamics',
    title: 'Sun-to-Eclipse Swings',
    body: 'Every 90 minutes in Low Earth Orbit, astronauts pass from blazing sunlight into Earth’s freezing shadow (eclipse). Watch the Orbital Bar! Before eclipse hits, remove extra Cooling Loops and add Mylar so the suit stays warm near 21°C.',
    realWorldFact: 'On the International Space Station, astronauts experience 16 sunrises and 16 sunsets every single day.',
  },
  micrometeoroids: {
    id: 'micrometeoroids',
    tag: 'Impact Engineering',
    title: 'Micrometeoroids & Kevlar',
    body: 'Tiny flecks of space rock and orbital debris can travel faster than 28,000 km/h—ten times faster than a rifle bullet! Stacking Micrometeoroid Kevlar layers absorbs impact energy and prevents suit punctures.',
    realWorldFact: 'Space suits pair woven Kevlar with rip-stop Ortho-Fabric so even a sand-grain impact cannot tear the pressurized inner bladder.',
  },
  thermal_expansion: {
    id: 'thermal_expansion',
    tag: 'Materials Science',
    title: 'Thermal Expansion & Suit Joints',
    body: 'Materials expand when heated and shrink when frozen. During extreme +150°C to -165°C swings, rigid metal rings and fabric joints can warp or leak! Installing an Aerogel Joint Liner cushions these rapid shifts and keeps suit pressure sealed.',
    realWorldFact: 'Aerogel is over 95% trapped microscopic pores, making it one of the lightest solid thermal insulators ever invented.',
  },
};

export const MISSIONS: MissionConfig[] = [
  {
    id: 1,
    code: 'EVA-01',
    name: 'LEO Thermal Calibration',
    subtitle: 'Guided tutorial: hold 21°C across your first Sun-to-Eclipse orbit.',
    patchName: 'LEO Thermal Specialist',
    unlockedLayers: ['mylar', 'sublimator'],
    introConceptId: 'vacuum_heat',
    isTutorial: true,
    timeline: [
      { kind: 'sun', durationSec: 22, externalTempC: 105, sunIntensity: 0.95, label: 'DIRECT SUN' },
      { kind: 'eclipse', durationSec: 22, externalTempC: -120, sunIntensity: 0.0, label: 'EARTH ECLIPSE' },
      { kind: 'sun', durationSec: 16, externalTempC: 100, sunIntensity: 0.9, label: 'ORBITAL SUNRISE' },
    ],
  },
  {
    id: 2,
    code: 'EVA-02',
    name: 'High-Solar Flare EVA',
    subtitle: 'Survive an intense +145°C solar surge followed by a deep shadow pass.',
    patchName: 'Solar Shield Architect',
    unlockedLayers: ['mylar', 'sublimator', 'kevlar'],
    introConceptId: 'mylar_mli',
    timeline: [
      { kind: 'sun', durationSec: 14, externalTempC: 115, sunIntensity: 1.0, label: 'DIRECT SUN' },
      { kind: 'flare', durationSec: 18, externalTempC: 145, sunIntensity: 1.38, label: 'SOLAR FLARE' },
      { kind: 'eclipse', durationSec: 20, externalTempC: -135, sunIntensity: 0.0, label: 'DEEP ECLIPSE' },
      { kind: 'sun', durationSec: 13, externalTempC: 110, sunIntensity: 0.98, label: 'SUNRISE EXIT' },
    ],
  },
  {
    id: 3,
    code: 'EVA-03',
    name: 'Orbital Debris Field',
    subtitle: 'Deflect high-speed micrometeoroids with Kevlar while holding 21°C.',
    patchName: 'Ballistic Guard Engineer',
    unlockedLayers: ['mylar', 'sublimator', 'kevlar'],
    introConceptId: 'micrometeoroids',
    timeline: [
      { kind: 'sun', durationSec: 18, externalTempC: 120, sunIntensity: 1.05, debrisCount: 2, label: 'DEBRIS + SUN' },
      { kind: 'eclipse', durationSec: 22, externalTempC: -145, sunIntensity: 0.0, debrisCount: 2, label: 'DEBRIS + ECLIPSE' },
      { kind: 'flare', durationSec: 16, externalTempC: 138, sunIntensity: 1.28, debrisCount: 2, label: 'SOLAR + DEBRIS' },
      { kind: 'eclipse', durationSec: 14, externalTempC: -130, sunIntensity: 0.0, label: 'CLEAR SHADOW' },
    ],
  },
  {
    id: 4,
    code: 'EVA-04',
    name: 'Deep Space Terminator',
    subtitle: 'Extreme rapid swings cause Thermal Expansion joint stress—use Aerogel!',
    patchName: 'Master Suit Architect',
    unlockedLayers: ['mylar', 'sublimator', 'kevlar', 'aerogel'],
    introConceptId: 'thermal_expansion',
    hasThermalExpansion: true,
    timeline: [
      { kind: 'flare', durationSec: 18, externalTempC: 150, sunIntensity: 1.42, debrisCount: 2, label: 'EXTREME FLARE' },
      { kind: 'eclipse', durationSec: 20, externalTempC: -165, sunIntensity: 0.0, debrisCount: 2, label: 'DEEP SHADOW' },
      { kind: 'flare', durationSec: 18, externalTempC: 148, sunIntensity: 1.38, debrisCount: 2, label: 'THERMAL SHOCK' },
      { kind: 'eclipse', durationSec: 19, externalTempC: -160, sunIntensity: 0.0, debrisCount: 1, label: 'FINAL ECLIPSE' },
    ],
  },
];

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedMissionIds: [1],
  earnedPatchIds: [],
  bestScores: {},
  seenConcepts: [],
  tutorialDone: false,
};

export function getMission(id: number): MissionConfig {
  return MISSIONS.find((m) => m.id === id) ?? MISSIONS[0];
}
