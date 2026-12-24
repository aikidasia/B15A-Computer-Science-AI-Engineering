import type {
  ComponentOption,
  ConceptDef,
  ConceptId,
  PrototypeLoadout,
  SprintConfig,
  SubsystemId,
  SubsystemMeta,
  TutorialStep,
} from './types';

export const SUBSYSTEMS: SubsystemMeta[] = [
  {
    id: 'collector',
    index: 1,
    label: '1. Solar Collector',
    shortLabel: 'Collector',
    description: 'Captures and concentrates sunlight to heat raw water.',
  },
  {
    id: 'chamber',
    index: 2,
    label: '2. Boiling Chamber',
    shortLabel: 'Boiler',
    description: 'Holds raw water and boils it into pure steam under solar heat.',
  },
  {
    id: 'condenser',
    index: 3,
    label: '3. Condenser Coil',
    shortLabel: 'Condenser',
    description: 'Cools hot steam back into safe, clean drinking water.',
  },
  {
    id: 'frame',
    index: 4,
    label: '4. Frame & Housing',
    shortLabel: 'Frame',
    description: 'Supports all parts and shields the purifier in field weather.',
  },
];

export const COMPONENTS: ComponentOption[] = [
  // 1. Solar Collectors
  {
    id: 'collector_absorber',
    subsystem: 'collector',
    name: 'Matte Black Absorber',
    shortName: 'Black Absorber',
    materialTag: 'Coated Sheet',
    cost: 45,
    weight: 1.8,
    maxTemp: 140,
    durability: 82,
    output: 2.4,
    thermalLoad: 85,
    tradeoff: 'Affordable and gentle on heat, so plastics stay safe—but it boils water slowly.',
    accentColor: '#334155',
  },
  {
    id: 'collector_fresnel',
    subsystem: 'collector',
    name: 'Fresnel Acrylic Lens',
    shortName: 'Fresnel Lens',
    materialTag: 'Optical Polymer',
    cost: 85,
    weight: 2.4,
    maxTemp: 155,
    durability: 76,
    output: 4.2,
    thermalLoad: 118,
    tradeoff: 'Lightweight ridged lens focuses strong sunlight fast, but creates high heat that warps weak plastics.',
    accentColor: '#0284c7',
  },
  {
    id: 'collector_parabolic',
    subsystem: 'collector',
    name: 'Parabolic Glass Mirror',
    shortName: 'Parabolic Mirror',
    materialTag: 'Tempered Mirror',
    cost: 130,
    weight: 5.2,
    maxTemp: 210,
    durability: 94,
    output: 5.8,
    thermalLoad: 145,
    tradeoff: 'Maximum water output and extreme heat resistance, but very heavy and expensive.',
    accentColor: '#0369a1',
  },

  // 2. Boiling / Heating Chambers
  {
    id: 'chamber_polymer',
    subsystem: 'chamber',
    name: 'High-Temp Polymer Tank',
    shortName: 'Polymer Tank',
    materialTag: 'Lightweight Plastic',
    cost: 35,
    weight: 1.4,
    maxTemp: 125,
    durability: 62,
    output: 0.5,
    tradeoff: 'Ultra-light and cheap, but warps above 125°C if paired with a high-heat solar collector!',
    accentColor: '#d97706',
  },
  {
    id: 'chamber_steel',
    subsystem: 'chamber',
    name: 'Stainless Steel Vessel',
    shortName: 'Steel Vessel',
    materialTag: '304 Stainless',
    cost: 75,
    weight: 3.6,
    maxTemp: 185,
    durability: 90,
    output: 1.0,
    tradeoff: 'Tough, rust-proof metal that shrugs off high solar heat at a balanced price and weight.',
    accentColor: '#64748b',
  },
  {
    id: 'chamber_copper',
    subsystem: 'chamber',
    name: 'Heavy Copper Tank',
    shortName: 'Copper Tank',
    materialTag: 'Solid Copper',
    cost: 115,
    weight: 5.4,
    maxTemp: 205,
    durability: 96,
    output: 1.8,
    tradeoff: 'Transfers heat fastest for top output and safety, but adds major weight and cost.',
    accentColor: '#b45309',
  },

  // 3. Condenser Coils
  {
    id: 'condenser_silicone',
    subsystem: 'condenser',
    name: 'Silicone-Lined Tube',
    shortName: 'Silicone Tube',
    materialTag: 'Flexible Silicone',
    cost: 30,
    weight: 1.0,
    maxTemp: 130,
    durability: 66,
    output: 0.6,
    tradeoff: 'Featherweight and budget-friendly, but softens above 130°C during intense solar cycles.',
    accentColor: '#0d9488',
  },
  {
    id: 'condenser_aluminum',
    subsystem: 'condenser',
    name: 'Aluminum Finned Tube',
    shortName: 'Aluminum Fins',
    materialTag: 'Anodized Alloy',
    cost: 65,
    weight: 2.2,
    maxTemp: 175,
    durability: 86,
    output: 1.4,
    tradeoff: 'Cooling fins shed heat rapidly at low weight—an engineering sweet spot for safety and output.',
    accentColor: '#475569',
  },
  {
    id: 'condenser_copper',
    subsystem: 'condenser',
    name: 'Heavy Copper Coil',
    shortName: 'Copper Coil',
    materialTag: 'Wound Copper',
    cost: 105,
    weight: 4.4,
    maxTemp: 210,
    durability: 95,
    output: 2.1,
    tradeoff: 'Highest steam-to-water condensation rate and durability, but heavy and costly.',
    accentColor: '#c2410c',
  },

  // 4. Frame & Housing
  {
    id: 'frame_composite',
    subsystem: 'frame',
    name: 'Reinforced Composite Shell',
    shortName: 'Composite Shell',
    materialTag: 'Fiber Composite',
    cost: 55,
    weight: 1.9,
    maxTemp: 155,
    durability: 80,
    output: 0.4,
    tradeoff: 'Cuts carry weight dramatically while surviving Fresnel heat, though extreme mirror heat can stress it.',
    accentColor: '#2563eb',
  },
  {
    id: 'frame_aluminum',
    subsystem: 'frame',
    name: 'Aluminum Tube Frame',
    shortName: 'Aluminum Frame',
    materialTag: '6061 Aluminum',
    cost: 70,
    weight: 3.0,
    maxTemp: 185,
    durability: 90,
    output: 0.6,
    tradeoff: 'Sturdy, corrosion-resistant metal frame that balances weight, heat safety, and cost.',
    accentColor: '#475569',
  },
  {
    id: 'frame_steel',
    subsystem: 'frame',
    name: 'Heavy Steel Truss',
    shortName: 'Steel Truss',
    materialTag: 'Structural Steel',
    cost: 95,
    weight: 5.8,
    maxTemp: 220,
    durability: 98,
    output: 0.5,
    tradeoff: 'Rock-solid structural strength for maximum safety factor, but very heavy to transport.',
    accentColor: '#334155',
  },
];

export const DEFAULT_LOADOUT: PrototypeLoadout = {
  collector: 'collector_absorber',
  chamber: 'chamber_polymer',
  condenser: 'condenser_silicone',
  frame: 'frame_steel',
};

export const SPRINTS: SprintConfig[] = [
  {
    id: 1,
    badge: 'SPRINT 1 / 3',
    title: 'Define & Baseline',
    brief: 'Build a working emergency solar purifier that meets basic output and safety targets within budget.',
    stakeholderNote: 'Field clinics need at least 5.5 L/hr of clean water without breaking the $360 unit budget.',
    ambientBoostC: 15,
    constraints: {
      maxCost: 360,
      maxWeight: 16.0,
      minOutput: 5.5,
      minSafetyFactor: 1.3,
    },
    weights: {
      cost: 25,
      weight: 15,
      safety: 30,
      output: 30,
    },
  },
  {
    id: 2,
    badge: 'SPRINT 2 / 3',
    title: 'Weight-Limit Crunch',
    brief: 'Emergency airlift teams cap carry weight at 10.5 kg! Shed heavy metal without warping parts in desert heat.',
    stakeholderNote: 'Aid workers must carry each unit by hand (<= 10.5 kg) through arid 45°C heatwaves.',
    ambientBoostC: 25,
    constraints: {
      maxCost: 310,
      maxWeight: 10.5,
      minOutput: 6.0,
      minSafetyFactor: 1.35,
    },
    weights: {
      cost: 20,
      weight: 35,
      safety: 25,
      output: 20,
    },
    introConceptId: 'weight_crunch',
  },
  {
    id: 3,
    badge: 'SPRINT 3 / 3',
    title: 'Final Stakeholder Sign-Off',
    brief: 'Production launch! Hit strict cost, weight, safety, and output targets across 6 months of extreme sun.',
    stakeholderNote: 'Final sign-off requires <= $285, <= 10.2 kg, >= 6.8 L/hr, and Safety Factor >= 1.40×.',
    ambientBoostC: 30,
    constraints: {
      maxCost: 285,
      maxWeight: 10.2,
      minOutput: 6.8,
      minSafetyFactor: 1.4,
    },
    weights: {
      cost: 25,
      weight: 25,
      safety: 25,
      output: 25,
    },
  },
];

export const CONCEPTS: Record<ConceptId, ConceptDef> = {
  safety_factor: {
    id: 'safety_factor',
    kicker: 'CORE CONCEPT • SAFETY',
    title: 'Safety Factor',
    plainDefinition:
      'Safety Factor compares how strong a part is to the stress it actually faces. A 1.40× Safety Factor means your purifier can handle 40% more heat and wear than normal use before failing.',
    realWorldConnection:
      'Bridge and aerospace engineers always build in a Safety Factor so unexpected heatwaves, bumps, or aging materials never cause sudden breakdowns.',
  },
  thermal_stress: {
    id: 'thermal_stress',
    kicker: 'TESTING LAB • MATERIALS',
    title: 'Thermal Stress Chamber',
    plainDefinition:
      'Thermal Stress happens when materials heat up and cool down over hundreds of sunny days. Metals stay rigid at high temperatures, while lightweight plastics can soften and warp if pushed past their limit.',
    realWorldConnection:
      'Engineers run accelerated chamber tests that simulate months of harsh sunlight in minutes—catching weak parts before anyone relies on them in the field.',
  },
  decision_matrix: {
    id: 'decision_matrix',
    kicker: 'TRADE-OFF TOOL • BALANCE',
    title: 'Weighted Decision Matrix',
    plainDefinition:
      'A Weighted Decision Matrix scores your design against every goal—giving higher percentages to what stakeholders care about most right now, like Weight in Sprint 2.',
    realWorldConnection:
      'No single material is cheapest, lightest, and strongest all at once. Decision matrices help engineering teams make fair, data-driven trade-offs instead of guessing.',
  },
  weight_crunch: {
    id: 'weight_crunch',
    kicker: 'SPRINT 2 CHALLENGE • CONSTRAINTS',
    title: 'Weight-Limit Crunch',
    plainDefinition:
      'When stakeholders tighten a weight limit mid-project, engineers swap heavy metals for lightweight composites or plastics—while keeping heat-resistant metal where temperatures peak.',
    realWorldConnection:
      'Emergency gear, bikes, and spacecraft all use hybrid designs: tough metal cores for hot or high-stress zones, paired with lightweight composite outer shells.',
  },
  iteration: {
    id: 'iteration',
    kicker: 'DESIGN PROCESS • TELEMETRY',
    title: 'Learning from Failure Telemetry',
    plainDefinition:
      'In engineering, a failed test is not a mistake—it is valuable telemetry! Reading exactly which part failed and why tells you which single swap will fix the bottleneck.',
    realWorldConnection:
      'Real product teams run rapid build-test-refine sprints, changing one or two parts at a time so they can measure exactly what improved.',
  },
};

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 0,
    title: 'Step 1: Upgrade Your Solar Collector',
    body: 'Tap or click a Solar Collector in the Parts Bench (right) to boost clean-water output above 5.5 L/hr.',
    targetSlot: 'collector',
    requireAction: 'select_part',
  },
  {
    id: 1,
    title: 'Step 2: Watch Your Constraints Bar',
    body: 'Look at the top bar: green means passing, red means over budget, too heavy, too slow, or unsafe. Try swapping Boiler, Condenser, or Frame parts!',
    requireAction: 'check_constraints',
  },
  {
    id: 2,
    title: 'Step 3: Inspect the Balance Matrix',
    body: 'Open the "Balance Matrix" tab to see how stakeholder weights score your trade-offs and tip the Balance Scale Fulcrum.',
    requireAction: 'view_matrix',
  },
  {
    id: 3,
    title: 'Step 4: Run the Thermal Stress Test',
    body: 'Press "▶ Run Thermal Test" to simulate 6 months of sun cycles and check if every part survives the peak heat!',
    requireAction: 'run_test',
  },
];

export function getComponentById(id: string): ComponentOption {
  const found = COMPONENTS.find((c) => c.id === id);
  if (!found) return COMPONENTS[0];
  return found;
}

export function getComponentsForSubsystem(sub: SubsystemId): ComponentOption[] {
  return COMPONENTS.filter((c) => c.subsystem === sub);
}

export function getSubsystemMeta(sub: SubsystemId): SubsystemMeta {
  return SUBSYSTEMS.find((s) => s.id === sub) ?? SUBSYSTEMS[0];
}
