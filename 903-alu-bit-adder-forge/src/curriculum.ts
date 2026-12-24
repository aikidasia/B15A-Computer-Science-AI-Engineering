import type { ConceptCard, StageConfig } from './types';

export const GLOSSARY_TERMS: Array<{ term: string; definition: string }> = [
  {
    term: 'Bit (Binary Digit)',
    definition:
      'The smallest piece of computer data: either 0 (OFF / low voltage) or 1 (ON / high voltage). Eight bits together form 1 Byte.'
  },
  {
    term: 'XOR Gate (Exclusive OR)',
    definition:
      'Outputs 1 only when its two inputs are DIFFERENT (0 & 1, or 1 & 0). Perfect for computing the Sum bit of binary addition!'
  },
  {
    term: 'AND Gate',
    definition:
      'Outputs 1 only when BOTH inputs are 1. Used to detect when 1 + 1 = 2 (binary 10) and generate a Carry bit.'
  },
  {
    term: 'OR Gate',
    definition:
      'Outputs 1 if EITHER input (or both) is 1. Combines carry signals inside a Full-Adder.'
  },
  {
    term: 'Half-Adder',
    definition:
      'A 2-gate circuit (XOR + AND) that adds two single bits (A and B) to produce a Sum bit and a Carry-Out bit.'
  },
  {
    term: 'Full-Adder (Carry-In & Carry-Out)',
    definition:
      'Combines two Half-Adders and an OR gate so it can add A, B, AND a Carry-In (Cin) from the previous column, passing Carry-Out (Cout) to the next.'
  },
  {
    term: '8-Bit Ripple-Carry Adder',
    definition:
      'Eight Full-Adders chained side-by-side. Just like carrying a 1 when adding on paper, each lane passes its Carry-Out to the next lane\'s Carry-In.'
  },
  {
    term: "Two's-Complement",
    definition:
      'How modern CPUs store negative numbers in binary! Flip all bits of B and add 1 (by setting Cin = 1) to turn addition (A + B) into subtraction (A − B). Bit 7 represents −128.'
  },
  {
    term: 'Zero Flag (Z) & Negative Flag (N)',
    definition:
      'Status lights on an ALU. Zero (Z = 1) lights up when every output bit is 0. Negative (N = 1) lights up when the top sign bit (Bit 7) is 1.'
  },
  {
    term: '8-Bit Signed Overflow (V Flag)',
    definition:
      'Happens when a signed answer goes outside −128 to +127 (like +100 + +50 = +150), wrapping around to a wrong negative number! Real rockets check V so guidance computers never crash.'
  },
  {
    term: 'Backup Power Rerouting',
    definition:
      'When electrical interference causes a brownout on part of a circuit board, engineers bridge a backup battery line to stabilize voltage to those logic gates.'
  }
];

export const CONCEPTS: Record<string, ConceptCard> = {
  halfAdder: {
    id: 'halfAdder',
    eyebrow: 'STAGE 1 • INTERACTIVE TUTORIAL',
    title: 'Welcome to the ALU! Build a Half-Adder',
    body:
      'Every computer CPU has an Arithmetic Logic Unit (ALU) that does math using simple electrical switches: 0 (OFF) and 1 (ON). A Half-Adder adds two bits (A and B) using just two logic gates: an XOR gate for the Sum, and an AND gate for the Carry.',
    exampleHtml:
      '<strong>XOR Gate (Sum):</strong> 1 when A &ne; B &nbsp;|&nbsp; <strong>AND Gate (Carry):</strong> 1 when A = 1 AND B = 1<br/>' +
      'Example: <code>1 + 1 = 10</code> in binary &rarr; <strong>SUM = 0</strong>, <strong>CARRY = 1</strong>.<br/>' +
      '<em>Tip: Drag (or tap) from each glowing copper pin to its matching target pin!</em>',
    ctaLabel: 'START GUIDED WIRING'
  },
  fullAdder: {
    id: 'fullAdder',
    eyebrow: 'STAGE 2 • MULTI-BIT BUILDING BLOCK',
    title: 'Upgrade to a Full-Adder (Carry-In & OR Gate)',
    body:
      'A Half-Adder can only add two bits. What if the column to your right carried a 1 over? A Full-Adder chains two Half-Adders plus an OR gate so it can add A + B + Carry-In (Cin), producing a Sum and a Carry-Out (Cout).',
    exampleHtml:
      '<strong>Watch out for short circuits!</strong> Connecting the wrong pin triggers a harmless spark and resets the board so you can retry right away.<br/>' +
      'Goal: Wire HA1, HA2, and the OR gate, then test <code>1 + 1 + 1 = 11</code> (Sum=1, Cout=1).',
    ctaLabel: 'WIRE THE FULL-ADDER'
  },
  ripple8Bit: {
    id: 'ripple8Bit',
    eyebrow: 'STAGE 3 • 8-BIT ARCHITECTURE',
    title: 'Chain an 8-Bit Ripple-Carry Adder',
    body:
      'Now we zoom out to a full 8-bit ALU! Eight Full-Adder lanes sit side by side, from Bit 0 (value 1) on the right to Bit 7 (value 128) on the left. Chain every lane\'s Carry-Out (Cout) into the next lane\'s Carry-In (Cin) so carries ripple across the byte!',
    exampleHtml:
      '<strong>Bit Values:</strong> <code>128 | 64 | 32 | 16 | 8 | 4 | 2 | 1</code><br/>' +
      'Once wired, watch a glowing carry pulse ripple from Bit 0 up to Bit 4 when computing rocket booster thrust!',
    ctaLabel: 'CHAIN THE 8 BIT-LANES'
  },
  twosComplement: {
    id: 'twosComplement',
    eyebrow: 'STAGE 4 • SIGNED MATH & FLAGS',
    title: "Two's-Complement & Zero / Negative Flags",
    body:
      'How do rockets subtract thrust or measure negative velocity using an Adder? With Two\'s-Complement! By inverting B\'s bits and feeding 1 into Bit 0\'s Carry-In (SUB mode), our Adder computes A − B. We also wire the Zero (Z) and Negative (N) status flags.',
    exampleHtml:
      '<strong>Zero Flag (Z):</strong> Lights up when result = <code>00000000</code> (0).<br/>' +
      '<strong>Negative Flag (N):</strong> Lights up when Bit 7 (the &minus;128 sign bit) is <code>1</code>.<br/>' +
      '<em>Telemetry Timer Active: Complete both calculations before the countdown ends!</em>',
    ctaLabel: 'WIRE SUB & FLAGS'
  },
  overflowHazard: {
    id: 'overflowHazard',
    eyebrow: 'STAGE 5 • FLIGHT SAFETY & POWER GRID',
    title: '8-Bit Overflow Bugs & Power Interference',
    body:
      'An 8-bit signed number can only hold −128 to +127. If two positive numbers sum above +127 (like 80 + 64 = 144), the answer wraps into a negative number — an Overflow bug that can crash a rocket! Wire the Overflow (V) detector and watch for flickering power grids.',
    exampleHtml:
      '<strong>Overflow (V):</strong> Happens when Carry-Into-Bit-7 &ne; Carry-Out-of-Bit-7.<br/>' +
      '<strong>Power Flicker Hazard:</strong> If lanes dim and flicker, drag a wire from the <strong>Backup Battery</strong> to the glowing <strong>PWR-IN</strong> pad!',
    ctaLabel: 'DEFEND THE ROCKET ALU'
  },
  orbitalFinale: {
    id: 'orbitalFinale',
    eyebrow: 'STAGE 6 • ORBITAL INSERTION FINALE',
    title: 'Final Burn: Master 8-Bit ALU Challenge',
    body:
      'This is it — Final Orbital Insertion! Repair the damaged carry chain, stabilize any electrical interference with your Backup Battery, catch any overflow surge, and transmit the exact final delta-V telemetry to reach stable orbit!',
    exampleHtml:
      '<strong>Checklist:</strong> 1) Repair carry traces &rarr; 2) Keep backup power online &rarr; 3) Catch Overflow or transmit exact target telemetry before T-0!',
    ctaLabel: 'IGNITE FINAL STAGE'
  }
};

export const STAGES: StageConfig[] = [
  {
    index: 1,
    mode: 'half-adder',
    name: 'Half-Adder Lab',
    rocketStageLabel: 'PAD CHECK',
    orbitPercent: 10,
    timeLimitSec: 0,
    concept: CONCEPTS.halfAdder,
    goalSummary: 'Wire XOR & AND, test 1+1'
  },
  {
    index: 2,
    mode: 'full-adder',
    name: 'Full-Adder Core',
    rocketStageLabel: 'IGNITION',
    orbitPercent: 28,
    timeLimitSec: 0,
    concept: CONCEPTS.fullAdder,
    goalSummary: 'Wire Full-Adder, test 1+1+1'
  },
  {
    index: 3,
    mode: 'ripple-8bit',
    name: '8-Bit Ripple-Carry',
    rocketStageLabel: 'MAX-Q ASCENT',
    orbitPercent: 48,
    timeLimitSec: 0,
    concept: CONCEPTS.ripple8Bit,
    goalSummary: 'Chain 8 lanes, calc 15+1=16'
  },
  {
    index: 4,
    mode: 'twos-complement',
    name: "Two's-Complement",
    rocketStageLabel: 'BOOSTER SEP',
    orbitPercent: 68,
    timeLimitSec: 120,
    concept: CONCEPTS.twosComplement,
    goalSummary: 'Trigger Z=1, then N=1'
  },
  {
    index: 5,
    mode: 'overflow-hazard',
    name: 'Overflow & Power Grid',
    rocketStageLabel: 'LOW ORBIT',
    orbitPercent: 85,
    timeLimitSec: 120,
    concept: CONCEPTS.overflowHazard,
    goalSummary: 'Catch Overflow + Safe Burn'
  },
  {
    index: 6,
    mode: 'orbital-finale',
    name: 'Orbital Insertion',
    rocketStageLabel: 'FINAL ORBIT',
    orbitPercent: 100,
    timeLimitSec: 130,
    concept: CONCEPTS.orbitalFinale,
    goalSummary: 'Repair ALU + Final Burn'
  }
];
