import {
  ConceptCard,
  CoreId,
  CoreSpec,
  NozzleId,
  NozzleSpec,
  RegimeId,
  RegimeSpec,
  TriviaQuestion,
  TutorialStep,
} from '../types';

export const CORE_SPECS: Record<CoreId, CoreSpec> = {
  turbofan: {
    id: 'turbofan',
    name: 'High-Bypass Turbofan',
    shortName: 'Turbofan',
    categoryLabel: 'Air-Breathing • High Efficiency',
    bypassRatio: '10 : 1',
    needsAir: true,
    chamberPressureAtm: 32,
    baseIsp: 3200,
    baseThrustKn: 145,
    massTons: 3.6,
    plumeColor: 0x38e8ff,
    coreColor: 0xffd27d,
    spriteKey: 'core_turbofan',
    spriteUrl: 'assets/sprites/core_turbofan.png',
    flipX: true,
    centerYNorm: 0.535,
    attachRightNorm: 0.91,
    summary:
      'A giant front fan pushes huge amounts of cool air around the hot core. Sips fuel like a champion in thick sea-level air, but needs oxygen!',
  },
  afterburner: {
    id: 'afterburner',
    name: 'Low-Bypass Afterburner',
    shortName: 'Afterburner',
    categoryLabel: 'Supersonic Jet • High Altitude',
    bypassRatio: '0.6 : 1',
    needsAir: true,
    chamberPressureAtm: 44,
    baseIsp: 1750,
    baseThrustKn: 175,
    massTons: 2.3,
    plumeColor: 0xff9b38,
    coreColor: 0xfff0b8,
    spriteKey: 'core_afterburner',
    spriteUrl: 'assets/sprites/core_afterburner.png',
    flipX: true,
    centerYNorm: 0.5,
    attachRightNorm: 0.91,
    summary:
      'Injects extra fuel into the hot exhaust for blazing supersonic thrust in thin high-altitude air. Still needs outside air to breathe!',
  },
  rocket: {
    id: 'rocket',
    name: 'Liquid Rocket Core',
    shortName: 'Liquid Rocket',
    categoryLabel: 'Self-Contained • Space Ready',
    bypassRatio: '0 : 1 (LOX)',
    needsAir: false,
    chamberPressureAtm: 110,
    baseIsp: 455,
    baseThrustKn: 340,
    massTons: 1.8,
    plumeColor: 0xb87cff,
    coreColor: 0xfff4d6,
    spriteKey: 'core_rocket',
    spriteUrl: 'assets/sprites/core_rocket.png',
    flipX: false,
    centerYNorm: 0.547,
    attachRightNorm: 0.93,
    summary:
      'Carries its own liquid oxygen and fuel! Fires at full power even in the total vacuum of outer space with huge thrust-to-weight.',
  },
};

export const CORE_ORDER: CoreId[] = ['turbofan', 'afterburner', 'rocket'];

export const NOZZLE_SPECS: Record<NozzleId, NozzleSpec> = {
  narrow: {
    id: 'narrow',
    name: 'Narrow Sea-Level Nozzle',
    shortName: 'Narrow (Sea)',
    defaultRatio: 4.0,
    minRatio: 2.0,
    maxRatio: 14.0,
    massTons: 0.4,
    spriteKey: 'nozzle_narrow',
    spriteUrl: 'assets/sprites/nozzle_narrow.png',
    centerYNorm: 0.574,
    attachLeftNorm: 0.04,
    exitRightNorm: 0.97,
    summary:
      'Compact throat-to-exit flare keeps exhaust pressure high so thick sea-level air cannot crush the plume.',
  },
  medium: {
    id: 'medium',
    name: 'Medium Altitude Bell',
    shortName: 'Medium Bell',
    defaultRatio: 14.0,
    minRatio: 6.0,
    maxRatio: 28.0,
    massTons: 0.65,
    spriteKey: 'nozzle_medium',
    spriteUrl: 'assets/sprites/nozzle_medium.png',
    centerYNorm: 0.605,
    attachLeftNorm: 0.04,
    exitRightNorm: 0.97,
    summary:
      'Balanced parabolic bell lets supersonic gas expand smoothly in thin stratospheric air.',
  },
  vacuum: {
    id: 'vacuum',
    name: 'Wide Vacuum Bell',
    shortName: 'Vacuum Bell',
    defaultRatio: 38.0,
    minRatio: 20.0,
    maxRatio: 50.0,
    massTons: 1.05,
    spriteKey: 'nozzle_vacuum',
    spriteUrl: 'assets/sprites/nozzle_vacuum.png',
    centerYNorm: 0.74,
    attachLeftNorm: 0.16,
    exitRightNorm: 0.85,
    summary:
      'Massive wide skirt captures every last bit of expanding supersonic gas in zero-pressure space—but suffers violent shock backpressure at sea level!',
  },
};

export const NOZZLE_ORDER: NozzleId[] = ['narrow', 'medium', 'vacuum'];

export const REGIME_SPECS: Record<RegimeId, RegimeSpec> = {
  sea_level: {
    id: 'sea_level',
    name: 'Sea Level Test Stand',
    shortName: 'Sea Level',
    altitudeLabel: '0 km • 1.0 atm',
    ambientPressureAtm: 1.0,
    idealRatioMin: 2.5,
    idealRatioMax: 6.5,
    idealRatioCenter: 4.5,
    recommendedCore: 'turbofan',
    recommendedNozzle: 'narrow',
    skyTint: 0x0b1a2e,
    description:
      'Thick, oxygen-rich air pushes hard against your exhaust plume. High-bypass turbofans sip fuel efficiently here!',
    plainTip: 'Use a High-Bypass Turbofan with a Narrow Nozzle (ratio ~4:1) to match 1.0 atm air.',
  },
  high_altitude: {
    id: 'high_altitude',
    name: 'Stratosphere Chamber',
    shortName: 'High Alt',
    altitudeLabel: '15 km • 0.2 atm',
    ambientPressureAtm: 0.2,
    idealRatioMin: 10.0,
    idealRatioMax: 20.0,
    idealRatioCenter: 14.5,
    recommendedCore: 'afterburner',
    recommendedNozzle: 'medium',
    skyTint: 0x101430,
    description:
      'Thin high-altitude air exerts only 20% of sea-level pressure. Exhaust wants to expand wider!',
    plainTip: 'Pair an Afterburner (or Rocket) with a Medium Bell (ratio ~14:1) to match 0.2 atm.',
  },
  vacuum: {
    id: 'vacuum',
    name: 'Near-Vacuum Space Bay',
    shortName: 'Vacuum',
    altitudeLabel: '120 km • 0.0 atm',
    ambientPressureAtm: 0.0,
    idealRatioMin: 30.0,
    idealRatioMax: 50.0,
    idealRatioCenter: 40.0,
    recommendedCore: 'rocket',
    recommendedNozzle: 'vacuum',
    skyTint: 0x050814,
    description:
      'Zero outside air! Jet engines flame out without oxygen—only a Liquid Rocket with a giant Vacuum Bell thrives here.',
    plainTip: 'Mount the Liquid Rocket Core + Wide Vacuum Bell (ratio 35–48:1) for peak Space Isp!',
  },
};

export const REGIME_ORDER: RegimeId[] = ['sea_level', 'high_altitude', 'vacuum'];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'mount_core',
    stepNumber: 1,
    title: 'Step 1: Mount an Engine Core',
    body: 'Drag the High-Bypass Turbofan onto the glowing test rig—or simply tap its card below. At Sea Level (1.0 atm), thick air feeds the giant front fan!',
    highlightTarget: 'core',
  },
  {
    id: 'mount_nozzle',
    stepNumber: 2,
    title: 'Step 2: Attach an Exhaust Nozzle',
    body: 'Now drag or tap the Narrow Sea-Level Nozzle. A nozzle shapes how fast and wide the hot exhaust gas expands.',
    highlightTarget: 'nozzle',
  },
  {
    id: 'tune_ratio',
    stepNumber: 3,
    title: 'Step 3: Match the Expansion Ratio',
    body: 'Slide the Expansion Ratio (ε) near 4.5:1 so exhaust pressure matches the 1.0 atm outside air. Try sliding it higher later to see Mach shock diamonds!',
    highlightTarget: 'slider',
  },
  {
    id: 'ignite',
    stepNumber: 4,
    title: 'Step 4: Ignite Your First Test Firing!',
    body: 'Press IGNITE TEST to fire the engine! Watch the exhaust plume and telemetry gauges, then certify this altitude to unlock the Stratosphere.',
    highlightTarget: 'ignite',
  },
];

export const CONCEPT_CARDS: Record<string, ConceptCard> = {
  de_laval: {
    id: 'de_laval',
    kicker: 'NEW CONCEPT • NOZZLE PHYSICS',
    title: 'Converging-Diverging (De Laval) Nozzle',
    body: 'Why do rocket nozzles pinch narrow in the middle and then flare wide? Squeezing hot gas through the narrow "throat" pushes it to the speed of sound (Mach 1). Once supersonic, widening the bell actually makes the gas speed up even faster!',
    plainExample:
      'Think of a garden hose: pinching it speeds up slow water, but once gas breaks the sound barrier, giving it room to expand rockets it to Mach 3+!',
  },
  over_expanded: {
    id: 'over_expanded',
    kicker: 'PHENOMENON DETECTED • OVER-EXPANSION',
    title: 'Mach Shock Diamonds & Backpressure!',
    body: 'Your nozzle is too wide for the thick outside air! The exhaust expands until its pressure drops BELOW the outside air pressure, so the atmosphere squeezes the plume inward like a vise—creating glowing Mach shock diamonds.',
    plainExample:
      'If over-expansion gets extreme, outside air actually pushes back inside the bell, causing violent engine stutters and thrust loss!',
  },
  under_expanded: {
    id: 'under_expanded',
    kicker: 'PHENOMENON DETECTED • UNDER-EXPANSION',
    title: 'Wasted Energy: Under-Expanded Plume',
    body: 'Your nozzle is too narrow for the thin outside air! Exhaust leaves the nozzle still at high pressure and balloons outward sideways instead of pushing straight back.',
    plainExample:
      'Only gas pushed straight backward gives you forward thrust—sideways flaring wastes precious fuel efficiency (Isp)!',
  },
  flameout: {
    id: 'flameout',
    kicker: 'SPACE FLIGHT RULE • NO OXYGEN',
    title: 'Air-Breathing Flameout in Vacuum!',
    body: 'Jet turbofans and afterburners scoop oxygen from the atmosphere to burn fuel. At 120 km in near-vacuum, there is no air to breathe—so the engine cannot ignite!',
    plainExample:
      'Switch to the Liquid Rocket Core: rockets carry their own tanks of liquid oxygen (LOX) so they can roar in the emptiness of space.',
  },
  high_altitude_intro: {
    id: 'high_altitude_intro',
    kicker: 'REGIME UNLOCKED • 15 KM STRATOSPHERE',
    title: 'Thin Air Changes Everything (0.2 atm)',
    body: 'Up at 15 km, air pressure is only 1/5th of sea level. A narrow sea-level nozzle will now under-expand, and a slow high-bypass fan has less air to grab. Try a Medium Bell and faster supersonic core!',
    plainExample:
      'Real fighter jets and rockets transition to wider nozzle shapes as they climb into thinner sky.',
  },
  vacuum_intro: {
    id: 'vacuum_intro',
    kicker: 'REGIME UNLOCKED • 120 KM SPACE VACUUM',
    title: 'Welcome to Zero Ambient Pressure (0.0 atm)',
    body: 'With zero outside air pushing inward, your exhaust can expand through a massive Vacuum Bell Nozzle to squeeze out maximum Specific Impulse (Isp) without fear of backpressure!',
    plainExample:
      'That is why upper-stage space rockets have huge, glowing bell nozzles compared to first-stage launch engines.',
  },
};

export const GLOSSARY_ITEMS: Array<{ term: string; def: string }> = [
  {
    term: 'Bypass Ratio (Turbofans)',
    def: 'How much cool air flows around the hot jet core compared to through it. A high bypass ratio (10:1) moves lots of air gently, saving huge amounts of fuel for airliners.',
  },
  {
    term: 'Specific Impulse (Isp)',
    def: 'Fuel efficiency for jets and rockets, measured in seconds! Higher Isp means you get more push from every kilogram of propellant.',
  },
  {
    term: 'Thrust-to-Weight Ratio (TWR)',
    def: 'Engine pushing force divided by its own weight. Rockets have huge TWR so they can blast straight up off a launchpad.',
  },
  {
    term: 'Expansion Ratio (ε)',
    def: 'The area of the nozzle exit divided by the area of its narrowest throat. Higher ratio = wider bell for thinner air or space.',
  },
  {
    term: 'Over-Expanded & Shock Diamonds',
    def: 'When a nozzle is too wide for thick air, outside air pinches the plume inward, forming bright repeating X-shaped shockwaves called Mach shock diamonds.',
  },
  {
    term: 'Under-Expanded Plume',
    def: 'When a nozzle is too narrow for thin air or space, high-pressure exhaust flares out sideways after leaving the nozzle, wasting forward thrust.',
  },
];

export const TRIVIA_QUESTIONS: TriviaQuestion[] = [
  {
    id: 'q_bypass',
    topic: 'High-Bypass Turbofans',
    question: 'Why do commercial airliners use wide High-Bypass Turbofans at lower altitudes?',
    options: [
      'Moving a large mass of cool air gently gives much better fuel efficiency (Isp)',
      'They do not need oxygen from the atmosphere',
      'Wide fans create more Mach shock diamonds',
    ],
    correctIndex: 0,
    explanation:
      'Correct! Pushing a huge volume of air slightly faster uses far less fuel than blasting a tiny jet of gas at extreme speed.',
  },
  {
    id: 'q_vacuum_bell',
    topic: 'Vacuum Rocket Nozzles',
    question: 'Why do upper-stage space rockets have much wider bell nozzles than sea-level rockets?',
    options: [
      'To hold extra fuel inside the nozzle bell',
      'Because space has zero air pressure, allowing full expansion for peak Isp',
      'To scoop up space air into the engine',
    ],
    correctIndex: 1,
    explanation:
      'Spot on! In vacuum (0 atm), no outside air can crush the plume, so a huge flared bell accelerates exhaust straight backward for maximum efficiency.',
  },
  {
    id: 'q_shock_diamonds',
    topic: 'Mach Shock Diamonds',
    question: 'What causes bright Mach shock diamonds and engine stutter when firing a wide vacuum nozzle at sea level?',
    options: [
      'The fuel freezes in thick air',
      'Thick sea-level air squeezes the low-pressure exhaust inward (over-expansion)',
      'The nozzle throat melts immediately',
    ],
    correctIndex: 1,
    explanation:
      'Exactly right! Over-expansion happens when exit pressure drops below ambient air pressure, pinching the plume into shockwaves and causing backpressure stutter.',
  },
  {
    id: 'q_isp',
    topic: 'Specific Impulse (Isp)',
    question: 'In plain language, what does a higher Specific Impulse (Isp) tell an aerospace engineer?',
    options: [
      'The engine gets more thrust out of every drop of fuel (better mileage)',
      'The engine is heavier and louder',
      'The engine can only run at sea level',
    ],
    correctIndex: 0,
    explanation:
      'You got it! Isp is like miles-per-gallon for propulsion—higher Isp means your vehicle goes farther on the same fuel tank.',
  },
  {
    id: 'q_rocket_space',
    topic: 'Jet vs. Rocket',
    question: 'Why can a Liquid Rocket fire in outer space while a Turbofan jet flames out?',
    options: [
      'Rockets spin their front fans faster',
      'Rockets carry their own oxidizer (like liquid oxygen) onboard',
      'Space actually has plenty of hidden air for rockets',
    ],
    correctIndex: 1,
    explanation:
      'Right! Jets breathe atmospheric oxygen, whereas rockets pack both fuel and oxidizer inside their tanks.',
  },
  {
    id: 'q_under_expanded',
    topic: 'Under-Expanded Plumes',
    question: 'What happens if you fire a narrow sea-level nozzle in outer space?',
    options: [
      'The exhaust flares out sideways (under-expanded), wasting energy',
      'Outside air crushes the plume inward',
      'The engine produces infinite Specific Impulse',
    ],
    correctIndex: 0,
    explanation:
      'Correct! Without a wider bell to guide the expanding gas straight backward, the high-pressure plume balloons sideways and loses efficiency.',
  },
];
