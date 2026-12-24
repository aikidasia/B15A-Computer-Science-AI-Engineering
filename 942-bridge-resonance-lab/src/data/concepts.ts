import { ConceptEntry, ConceptId } from '../types';

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  'natural-frequency': {
    id: 'natural-frequency',
    kicker: 'CONCEPT 1 • STRUCTURAL VIBRATION',
    title: 'Natural Frequency (fₙ)',
    explanation:
      'Every bridge has a built-in bounce rhythm called its Natural Frequency — just like a playground swing has one steady pace it likes to swing at. Adjusting Deck Stiffness changes how rigid the steel girder is, which shifts the bridge’s natural frequency higher (stiffer) or lower (more flexible).',
    realWorld:
      'Real-World Connection: Engineers tune bridge truss depth and cable tension during design so everyday winds never push the deck at its natural bounce rhythm.',
  },
  'vortex-shedding': {
    id: 'vortex-shedding',
    kicker: 'CONCEPT 2 • AERODYNAMICS',
    title: 'Vortex Shedding (fᵥ)',
    explanation:
      'When steady wind hits a solid flat bridge deck, it peels off the top and bottom edges in alternating swirls called vortices — like a flag flapping in a breeze. Those swirls push the deck up and down in a repeating rhythm. Opening Truss Wind-Vents lets air pass cleanly through slots in the deck, breaking up those swirling pushes!',
    realWorld:
      'Real-World Connection: Modern long-span bridges (like the rebuilt Tacoma Narrows and Akashi Kaikyō Bridge) use open steel trusses and slotted decks so storm wind flows straight through instead of spinning into dangerous eddies.',
  },
  'aeroelastic-flutter': {
    id: 'aeroelastic-flutter',
    kicker: 'CONCEPT 3 • RESONANCE DANGER',
    title: 'Aeroelastic Flutter & Resonance',
    explanation:
      'When the storm’s Vortex Frequency (amber wave) lines up with the bridge’s Natural Frequency (cyan wave), every swirl pushes the bridge at the exact right moment. The waves amplify each other into Aeroelastic Flutter — violent twisting oscillations that can snap steel cables even in a steady 40 mph wind!',
    realWorld:
      'Real-World Connection: On November 7, 1940, the original Tacoma Narrows Bridge collapsed under a steady 42 mph wind because its solid plate girder trapped vortices at its exact resonant flutter frequency.',
  },
  'structural-damping': {
    id: 'structural-damping',
    kicker: 'CONCEPT 4 • ENERGY ABSORPTION',
    title: 'Hydraulic Structural Damping',
    explanation:
      'Even when frequencies are separated, strong wind gusts still shake a bridge. Hydraulic Dampers act like giant bicycle or car shock absorbers mounted between the towers and deck: they resist sudden motion and safely convert shaking energy into harmless warmth.',
    realWorld:
      'Real-World Connection: Iconic bridges like London’s Millennium Bridge and the Golden Gate Bridge use hydraulic viscous dampers and tuned mass dampers to keep decks rock-steady in crowds and gales.',
  },
  'active-tuning': {
    id: 'active-tuning',
    kicker: 'CONCEPT 5 • REAL-TIME STORM RESPONSE',
    title: 'Dynamic Storm Tracking',
    explanation:
      'Real storms don’t blow at one constant speed! As gusts surge and fade, the storm’s vortex shedding frequency slides up and down on the oscilloscope. Structural engineers monitor live vibration sensors so the bridge’s frequency stays safely separated across the entire storm.',
    realWorld:
      'Real-World Connection: Modern smart bridges carry fiber-optic strain gauges and accelerometers that stream live frequency waveforms to control rooms 24/7.',
  },
};

export const CONCEPT_ORDER: ConceptId[] = [
  'aeroelastic-flutter',
  'natural-frequency',
  'vortex-shedding',
  'structural-damping',
  'active-tuning',
];
