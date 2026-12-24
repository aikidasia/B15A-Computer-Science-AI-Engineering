import type { AuditControlsState, AuditId, BadgeDef, ConceptPopup, ProductAuditSpec } from '../types';

export const PRODUCT_AUDITS: Record<AuditId, ProductAuditSpec> = {
  bags: {
    id: 'bags',
    title: 'Grocery Bags Audit',
    shortTitle: 'Grocery Bags',
    question: 'How many reuses does a Cotton Tote need to beat Paper and Plastic?',
    hero: {
      id: 'cotton_tote',
      name: 'Reusable Cotton Tote',
      shortName: 'Cotton Tote',
      spritePath: 'assets/sprites/cotton_tote.png',
      extractionLabel: 'Recycled Cotton Fiber %',
      waterLabel: 'Rain-Fed & Drip Irrigation %',
      manufacturingLabel: 'Textile Mill Power Grid',
      usePhaseLabel: 'Grocery Trips Reused',
      eolLabel: 'End-of-Life Bag Pathway',
      baseExtraction: { co2Kg: 0.92, waterL: 2450, energyKwh: 2.3 },
      baseManufacturing: { co2Kg: 1.05, waterL: 320, energyKwh: 3.9 },
      baseShipping: { co2Kg: 0.36, waterL: 5, energyKwh: 0.95 },
      usePhasePerUse: { co2Kg: 0.003, waterL: 0.5, energyKwh: 0.012 },
      maxReuses: 150,
      defaultReuses: 12,
    },
    alternatives: [
      {
        id: 'paper_bag',
        name: 'Recycled Paper Bag',
        shortName: 'Paper Bag',
        spritePath: 'assets/sprites/paper_bag.png',
        typicalUses: '3 uses',
        co2PerUseKg: 0.042,
        waterPerUseL: 2.4,
        energyPerUseKwh: 0.16,
        circularityPct: 48,
        tagline: 'Medium upfront energy, tears after ~3 trips.',
      },
      {
        id: 'plastic_bag',
        name: 'Thin Plastic Bag',
        shortName: 'Plastic Bag',
        spritePath: 'assets/sprites/plastic_bag.png',
        typicalUses: '1–2 uses',
        co2PerUseKg: 0.034,
        waterPerUseL: 0.6,
        energyPerUseKwh: 0.14,
        circularityPct: 12,
        tagline: 'Tiny upfront footprint, but single-use waste.',
      },
    ],
  },
  bottles: {
    id: 'bottles',
    title: 'Water Bottles Audit',
    shortTitle: 'Water Bottles',
    question: 'Can a Reusable Steel Bottle pay back its heavy smelting footprint?',
    hero: {
      id: 'steel_bottle',
      name: 'Reusable Steel Bottle',
      shortName: 'Steel Bottle',
      spritePath: 'assets/sprites/steel_bottle.png',
      extractionLabel: 'Recycled Stainless Scrap %',
      waterLabel: 'Closed-Loop Cooling Water %',
      manufacturingLabel: 'Smelter & Forming Grid',
      usePhaseLabel: 'Refills Reused',
      eolLabel: 'End-of-Life Bottle Pathway',
      baseExtraction: { co2Kg: 2.45, waterL: 680, energyKwh: 7.2 },
      baseManufacturing: { co2Kg: 2.85, waterL: 290, energyKwh: 9.4 },
      baseShipping: { co2Kg: 0.58, waterL: 8, energyKwh: 1.5 },
      usePhasePerUse: { co2Kg: 0.002, waterL: 0.4, energyKwh: 0.008 },
      maxReuses: 150,
      defaultReuses: 15,
    },
    alternatives: [
      {
        id: 'glass_bottle',
        name: 'Reusable Glass Bottle',
        shortName: 'Glass Bottle',
        spritePath: 'assets/sprites/glass_bottle.png',
        typicalUses: '40 uses',
        co2PerUseKg: 0.068,
        waterPerUseL: 5.5,
        energyPerUseKwh: 0.21,
        circularityPct: 62,
        tagline: 'Recyclable, but heavier to ship and fragile.',
      },
      {
        id: 'plastic_bottle',
        name: 'Single-Use Plastic Bottle',
        shortName: 'Plastic Bottle',
        spritePath: 'assets/sprites/plastic_bottle.png',
        typicalUses: '1 use',
        co2PerUseKg: 0.085,
        waterPerUseL: 3.8,
        energyPerUseKwh: 0.34,
        circularityPct: 18,
        tagline: 'Cheap to mold, huge daily plastic waste stream.',
      },
    ],
  },
  cups: {
    id: 'cups',
    title: 'Coffee Cups Audit',
    shortTitle: 'Coffee Cups',
    question: 'Does a Ceramic Mug beat Compostable and Foam cups once dishwashing counts?',
    hero: {
      id: 'ceramic_mug',
      name: 'Reusable Ceramic Mug',
      shortName: 'Ceramic Mug',
      spritePath: 'assets/sprites/ceramic_mug.png',
      extractionLabel: 'Reclaimed Clay & Grog %',
      waterLabel: 'Low-Water Slip Casting %',
      manufacturingLabel: 'Ceramic Kiln Power Grid',
      usePhaseLabel: 'Drinks Reused',
      eolLabel: 'End-of-Life Mug Pathway',
      baseExtraction: { co2Kg: 0.52, waterL: 210, energyKwh: 1.5 },
      baseManufacturing: { co2Kg: 1.48, waterL: 140, energyKwh: 4.8 },
      baseShipping: { co2Kg: 0.44, waterL: 6, energyKwh: 1.1 },
      usePhasePerUse: { co2Kg: 0.009, waterL: 0.9, energyKwh: 0.025 },
      maxReuses: 150,
      defaultReuses: 14,
    },
    alternatives: [
      {
        id: 'compostable_cup',
        name: 'Compostable Plant Cup',
        shortName: 'Compostable',
        spritePath: 'assets/sprites/compostable_cup.png',
        typicalUses: '1 use',
        co2PerUseKg: 0.052,
        waterPerUseL: 2.8,
        energyPerUseKwh: 0.18,
        circularityPct: 44,
        tagline: 'Plant-based, but needs industrial composting.',
      },
      {
        id: 'foam_cup',
        name: 'Polystyrene Foam Cup',
        shortName: 'Foam Cup',
        spritePath: 'assets/sprites/foam_cup.png',
        typicalUses: '1 use',
        co2PerUseKg: 0.046,
        waterPerUseL: 1.5,
        energyPerUseKwh: 0.19,
        circularityPct: 6,
        tagline: 'Feather-light, yet lasts centuries in landfills.',
      },
    ],
  },
};

export const AUDIT_ORDER: AuditId[] = ['bags', 'bottles', 'cups'];

export function createDefaultControls(auditId: AuditId): AuditControlsState {
  const spec = PRODUCT_AUDITS[auditId];
  return {
    recycledPct: 15,
    waterEfficiency: 20,
    energySource: 'coal',
    shippingMode: 'global',
    reuses: spec.hero.defaultReuses,
    eolMode: 'landfill',
    compareIndex: 1, // Compare against thin plastic / single-use first for the classic aha! moment
  };
}

export const BADGES: BadgeDef[] = [
  {
    id: 'water_guardian',
    title: 'Water Guardian',
    shortTitle: 'Water Saver',
    description: 'Eliminate water depletion warnings and cut extraction water below 25% stress.',
    icon: '💧',
  },
  {
    id: 'clean_grid',
    title: 'Clean Grid Pioneer',
    shortTitle: 'Clean Grid',
    description: 'Switch the factory floor energy dial to Solar & Wind Renewables.',
    icon: '☀️',
  },
  {
    id: 'break_even',
    title: 'Break-Even Champion',
    shortTitle: 'Break-Even',
    description: 'Tip the Balance Scale to beat both single-use alternatives per use!',
    icon: '⚖️',
  },
  {
    id: 'circular_master',
    title: 'Cradle-to-Cradle Master',
    shortTitle: 'Circular',
    description: 'Activate Modular Recycling & Repair to achieve 80%+ circularity.',
    icon: '♻️',
  },
  {
    id: 'carbon_zero',
    title: 'Carbon-Zero Innovator',
    shortTitle: 'Carbon-Zero',
    description: 'Earn an A+ Carbon-Zero Certification on any product audit.',
    icon: '🌿',
  },
  {
    id: 'full_lab',
    title: 'Chief LCA Engineer',
    shortTitle: 'Full Lab',
    description: 'Earn A or A+ scores across all three everyday product audits.',
    icon: '🏆',
  },
];

export const CONCEPT_POPUPS: Record<string, ConceptPopup> = {
  water_depletion: {
    id: 'water_depletion',
    title: 'Water Depletion Warning!',
    badgeText: 'Extraction Alert',
    body: 'Using mostly virgin raw materials with heavy water extraction drains local rivers and aquifers—giving your audit a -15 score penalty.',
    takeaway: 'Slide Recycled Material % and Water-Saving Efficiency higher to protect ecosystems and restore your score!',
  },
  energy_dial: {
    id: 'energy_dial',
    title: 'Embodied Carbon & Clean Grids',
    badgeText: 'Factory Floor',
    body: 'Every product carries "embodied carbon"—the greenhouse gases released while mining, spinning, smelting, or firing it in a factory.',
    takeaway: 'Turning the Factory Energy Dial from Coal to Solar & Wind slashes embodied carbon before the product even leaves the door!',
  },
  break_even: {
    id: 'break_even',
    title: 'Break-Even Point Reached!',
    badgeText: 'Aha! Moment',
    body: 'Reusable items cost more water and energy upfront, so they start heavier on the Balance Scale. Each reuse divides that upfront footprint into a smaller slice.',
    takeaway: 'You just crossed the Break-Even Point! From here on, every extra reuse makes your circular product greener than disposables.',
  },
  cradle_to_cradle: {
    id: 'cradle_to_cradle',
    title: 'Cradle-to-Cradle Unlocked!',
    badgeText: 'Circular Design',
    body: 'Traditional "Cradle-to-Grave" products end up in landfills. "Cradle-to-Cradle" products are built with modular, repairable parts that feed right back into new products.',
    takeaway: 'Reclaiming embodied materials cuts waste and dramatically lowers the Break-Even Reuse number!',
  },
};

export interface TutorialStep {
  title: string;
  body: string;
  hint: string;
  highlightZone: 'wheel' | 'scale' | 'controls' | 'reuse';
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Welcome to Circular Design Lab!',
    body: 'You are a sustainability engineer auditing everyday products. First challenge: Is a Reusable Cotton Tote always greener than a Paper or Thin Plastic bag?',
    hint: 'Surprise: Right now, the Cotton Tote is HEAVIER on the Balance Scale because growing and weaving virgin cotton uses huge water and energy!',
    highlightZone: 'scale',
  },
  {
    title: 'Explore the 5-Stage Lifecycle Wheel',
    body: 'Click any wedge on the Lifecycle Wheel (1. Extraction, 2. Manufacturing, 3. Shipping, 4. Use & Reuse, 5. End-of-Life) to inspect and redesign how the product is made.',
    hint: 'Bigger wedges mean bigger carbon footprints—shrink them to design a circular winner!',
    highlightZone: 'wheel',
  },
  {
    title: 'Redesign Materials & Clean Energy',
    body: 'Use the Resource Sliders to add recycled fibers and save water (avoiding Water Depletion penalties!), then turn the Factory Energy Dial to Solar & Wind.',
    hint: 'Watch the live Carbon, Water, Energy, and Circularity bars respond instantly.',
    highlightZone: 'controls',
  },
  {
    title: 'Beat the Break-Even Point!',
    body: 'In Stage 4 (Use & Reuse), slide the Reuse Counter past the Break-Even marker so the Cotton Tote tips the Balance Scale and beats both Paper and Plastic!',
    hint: 'Activate Cradle-to-Cradle Modular Recycling in Stage 5 to earn Carbon-Zero Badges.',
    highlightZone: 'reuse',
  },
];
