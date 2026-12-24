import type { ConceptId } from './types';

export interface ConceptInfo {
  id: ConceptId;
  badge: string;
  title: string;
  summary: string;
  analogy: string;
  tip: string;
  accent: string;
}

export const CONCEPTS: Record<ConceptId, ConceptInfo> = {
  traces: {
    id: 'traces',
    badge: 'FUNDAMENTAL',
    title: 'Copper Traces & Gold Pads',
    summary:
      'A Printed Circuit Board (PCB) replaces tangled loose wires with flat copper pathways called traces printed right onto a fiberglass board. Gold pads are the metal connection points where electronic parts are soldered.',
    analogy:
      'Think of traces like painted roads on a map, and gold pads like the driveways of houses. Two different signals cannot share the same road on the same side—that causes a Short Circuit!',
    tip: 'Drag from any gold pad to its matching highlighted pad to lay down copper.',
    accent: '#E5484D',
  },
  vias: {
    id: 'vias',
    badge: '2-LAYER ROUTING',
    title: 'Two Layers & Via Holes',
    summary:
      'Real circuit boards have copper on both the Top (Red) and Bottom (Blue) sides! A Via is a tiny gold-plated drill hole that carries electricity straight through the board from one side to the other.',
    analogy:
      'A Via works like a highway overpass or tunnel—it lets a Red trace cross safely over a Blue trace without touching or shorting out!',
    tip: 'Press Tab / Space to flip layers, or tap Via (V) to drill a hole and hop to the other side.',
    accent: '#3B82F6',
  },
  power: {
    id: 'power',
    badge: 'THERMAL SAFETY',
    title: 'Wide Power Rails',
    summary:
      'Power lines (like 5V_PWR or 3V3_PWR) carry much more electrical current than tiny data signals. Pushing heavy current through a skinny trace creates electrical resistance and heat!',
    analogy:
      'Just like a fire hose needs a wider pipe than a garden sprinkler, high-current power rails need Wide (2x) copper traces so they stay cool and safe.',
    tip: 'Switch to Wide Power mode (W) before routing yellow lightning-bolt power nets—or trace right over a narrow line to widen it!',
    accent: '#F59E0B',
  },
  crosstalk: {
    id: 'crosstalk',
    badge: 'SIGNAL INTEGRITY',
    title: 'Crosstalk & Interference (EMI)',
    summary:
      'Fast-pulsing Clock (CLK) traces act like tiny radio antennas. If a noisy Clock trace runs right alongside a delicate Analog Sensor trace, its invisible electromagnetic waves leak across and scramble the sensor reading!',
    analogy:
      'Imagine trying to listen to a quiet whisper (Analog Sensor) while standing right next to a booming drum (High-Speed Clock). Putting space between them keeps the signal crystal clear.',
    tip: 'Leave at least 1 empty grid square between Clock (CLK) and Analog (ANALOG_IN) traces.',
    accent: '#A855F7',
  },
  drc: {
    id: 'drc',
    badge: 'FABRICATION GATE',
    title: 'Design Rule Check (DRC)',
    summary:
      'Before a real factory etches copper onto fiberglass, engineers run an automated Design Rule Check (DRC). It inspects every single trace for missing links, short circuits, overheating wires, and noisy crosstalk.',
    analogy:
      'DRC is like spellcheck and a safety inspector combined—catching mistakes on screen before building the real hardware!',
    tip: 'Click "Run DRC & Fabricate" anytime to inspect your board and highlight any fixes needed.',
    accent: '#10B981',
  },
};

export const CONCEPT_ORDER: ConceptId[] = [
  'traces',
  'vias',
  'power',
  'crosstalk',
  'drc',
];
