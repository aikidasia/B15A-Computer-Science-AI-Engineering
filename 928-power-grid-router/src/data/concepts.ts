import type { ConceptCard } from '../types';

export const CONCEPTS: Record<string, ConceptCard> = {
  dc_heat_loss: {
    id: 'dc_heat_loss',
    tag: 'WAR OF THE CURRENTS',
    title: 'Why Low-Voltage DC Heats Up Long Wires',
    body: 'Every wire has electrical resistance (R) that turns moving electricity into wasted heat. When you push power at low voltage (120 V), the wire has to carry huge current (Amps)—and heat loss grows with the SQUARE of current!',
    analogy: 'Think of water in a narrow garden hose: pushing lots of gallons at low pressure creates massive friction. Doubling the current quadruples the wasted heat!',
    formula: 'Current: I = P / V   |   Heat Loss: P_loss = I² × R',
  },
  ac_step_up: {
    id: 'ac_step_up',
    tag: 'TRANSFORMER MAGIC',
    title: 'Step-Up Transformers Slash Current & Heat',
    body: 'Alternating Current (AC) flips direction 60 times a second, creating a changing magnetic field. That lets a Step-Up Transformer boost voltage 10× to 100× using more wire coils on its output side!',
    analogy: 'Boosting voltage 10× cuts current by 10×, which slashes wasted I²R heat by 100×! (10² = 100). DC is steady, so standard transformers cannot step it up.',
    formula: 'V_out = V_in × (N2 / N1)   |   10× Voltage → 1/100× Heat Loss!',
  },
  step_down_safety: {
    id: 'step_down_safety',
    tag: 'SAFE DELIVERY',
    title: 'Step Voltage Safely Back Down for Homes',
    body: 'High voltage (1,200 V – 12,000 V) is awesome for long-distance towers, but way too dangerous for household outlets! Place a Step-Down Transformer near neighborhoods to bring voltage back down to 120 V (or 240 V for offices).',
    analogy: 'Just like highways let cars travel fast between cities, neighborhood streets slow traffic down safely before you pull into your driveway.',
    formula: 'Step-Down 10:1 → 1,200 V becomes safe 120 V for Homes',
  },
  three_phase: {
    id: 'three_phase',
    tag: 'THREE-PHASE POWER',
    title: 'Balancing Three-Phase Sine Waves',
    body: 'Real power grids send three AC waves spaced 120° apart (Phase A, B, and C). When districts are spread evenly across all three phases, the waves perfectly cancel out on the return Neutral wire!',
    analogy: 'Imagine three friends pedaling a tandem bike evenly spaced around the circle—the ride stays smooth and steady instead of jerking back and forth.',
    formula: 'Balanced A = B = C → Neutral Current = 0 A (Zero Extra Loss!)',
  },
  industrial_surge: {
    id: 'industrial_surge',
    tag: 'GRID STABILITY',
    title: 'Surviving Industrial Surge Spikes',
    body: 'Factories with heavy arc furnaces and motors suddenly draw huge bursts of power. If a transformer carries too much load or imbalanced phases during a surge, it overheats, hums louder, glows red, and can trip offline!',
    analogy: 'Like turning on a microwave, hair dryer, and vacuum on one circuit breaker—upgrade capacity, boost transmission voltage, and balance phases to stay cool.',
    formula: 'Stay Cool: High Line Voltage + Balanced Phases + Upgraded Substations',
  },
  upgrades_materials: {
    id: 'upgrades_materials',
    tag: 'GRID ENGINEERING',
    title: 'Upgrading Cables & Substation Cooling',
    body: 'Use contract funding to replace basic copper wires with low-resistance Aluminum-Steel Core (ACSR) or Super-Alloy lines, and upgrade transformers with oil or cryo cooling so they handle heavy surges effortlessly.',
    analogy: 'Wider, smoother pipes carry more power with less friction—and bigger radiators keep engines cool under heavy hills.',
    formula: 'Lower R (Ω/km) = Less Heat Loss   |   Higher kW Rating = Faster Cooling',
  },
};

export const CONCEPT_ORDER = [
  'dc_heat_loss',
  'ac_step_up',
  'step_down_safety',
  'three_phase',
  'industrial_surge',
  'upgrades_materials',
];
