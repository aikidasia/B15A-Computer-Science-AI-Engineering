import { ConceptEntry, ConceptId, StageConfig } from '../types';

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  binary_holes: {
    id: 'binary_holes',
    kicker: 'Lesson 1 • Programmable Memory',
    title: 'Binary Punch Cards (1 = Hole, 0 = Solid)',
    body:
      'Long before silicon chips existed, 19th-century weaving looms and mechanical calculators stored instructions on stiff paper cards. A punched hole lets a metal sensing pin drop through (1 = ON), while solid paper blocks the pin (0 = OFF).',
    takeaway:
      'Real-world connection: Every 1 and 0 in modern computer memory works on this exact same ON/OFF idea!'
  },
  stepped_gears: {
    id: 'stepped_gears',
    kicker: 'Lesson 2 • Mechanical Arithmetic',
    title: 'Stepped Drum Gears & Hand Cranks',
    body:
      'A stepped brass drum has nine parallel gear ridges of different lengths. Your punch card slides a small pinion gear to match your chosen number, so one full turn of the hand crank adds that exact amount to the digit wheels!',
    takeaway:
      'Try it: Drag the brass hand crank in a circle—or tap the Crank button—to run one mechanical cycle.'
  },
  carry_pin: {
    id: 'carry_pin',
    kicker: 'Lesson 3 • Automatic Carrying',
    title: 'The Copper Carry-Pin (Rolling Past 9)',
    body:
      'Did you see that copper pin kick and ring? Whenever the Units wheel rolls past 9 back to 0, a protruding carry-pin catches a tooth on the Tens wheel and nudges it forward by +1 automatically.',
    takeaway:
      'Just like "carrying the 1" when adding on paper, gears do it physically with metal pins!'
  },
  loops_multiplication: {
    id: 'loops_multiplication',
    kicker: 'Lesson 4 • Loops & Multiplication',
    title: 'Programmable Loops',
    body:
      'Punching the LOOP pin feeds the same card back under the brass pins on every crank turn. By repeating "+7" over and over, a simple adding machine becomes a multiplication engine!',
    takeaway:
      'Real-world connection: Loops in modern coding languages repeat instructions the exact same way.'
  },
  paper_mending: {
    id: 'paper_mending',
    kicker: 'Workshop Alert • Card Maintenance',
    title: 'Mending a Torn Paper Loop',
    body:
      'Paper punch-card strips could tear under the tension of heavy brass rollers! If a torn card slips, the pins read the wrong holes and ruin the table.',
    takeaway:
      'Quick! Drag your mouse or finger across the glowing red tear line on the paper strip to stitch it closed before the timer runs out.'
  },
  finite_differences: {
    id: 'finite_differences',
    kicker: 'Lesson 5 • Difference Engine',
    title: 'Computing Squares with Only Addition',
    body:
      'How do you compute n² + 1 (1, 2, 5, 10, 17, 26) using only addition gears? Notice the gaps between answers: +1, +3, +5, +7, +9. Each gap grows by +2! One register adds the current gap (D1) to the total, while a second step adds +2 to D1 every crank.',
    takeaway:
      '19th-century Difference Engines computed entire navigation and astronomy books using this clever trick!'
  }
};

export const STAGES: StageConfig[] = [
  {
    id: 1,
    name: 'Stage 1: +3 Stepper Table',
    shortName: 'Stage 1: +3 Stepper',
    formula: 'f(n) = 3n',
    description: 'Program the punch card to add 3 on every crank and watch the copper carry-pin trip past 9!',
    useDiffRegister: false,
    initialY: 0,
    initialD1: 0,
    expectedOperand: 3,
    operandLabel: 'Add Value (Binary Holes)',
    addPinLabel: 'ADD',
    targets: [3, 6, 9, 12],
    ripOnCycle: null,
    introConcept: 'binary_holes',
    certSummary: 'Flawless +3 addition table! You encoded binary 0011 (3), cranked the stepped drum, and triggered a real mechanical carry-pin.',
    punchHint: 'Punch holes 2 and 1 (to make 3), plus ADD and LOOP, then press Load Card.'
  },
  {
    id: 2,
    name: 'Stage 2: ×7 Multiplication Loop',
    shortName: 'Stage 2: ×7 Loop',
    formula: 'f(n) = 7n',
    description: 'Use repeated addition to build the 7 times table. Watch out for paper tension mid-run!',
    useDiffRegister: false,
    initialY: 0,
    initialD1: 0,
    expectedOperand: 7,
    operandLabel: 'Add Value (Binary Holes)',
    addPinLabel: 'ADD',
    targets: [7, 14, 21, 28, 35],
    ripOnCycle: 3,
    introConcept: 'loops_multiplication',
    certSummary: 'Masterful multiplication loop! You turned repeated +7 additions into a 7× table and kept the paper loom running cleanly.',
    punchHint: 'Punch holes 4, 2, and 1 (4+2+1 = 7), plus ADD and LOOP, then press Load Card.'
  },
  {
    id: 3,
    name: 'Stage 3: Difference Engine',
    shortName: 'Stage 3: n² + 1',
    formula: 'f(n) = n² + 1',
    description: 'Compute a quadratic polynomial table! Starting at Y=1 and gap D1=1, increase D1 by +2 each crank.',
    useDiffRegister: true,
    initialY: 1,
    initialD1: 1,
    expectedOperand: 2,
    operandLabel: '2nd Difference D2 (Adds to D1)',
    addPinLabel: 'ADD D1',
    targets: [2, 5, 10, 17, 26],
    ripOnCycle: 3,
    introConcept: 'finite_differences',
    certSummary: 'Extraordinary! Your Difference Engine computed the quadratic table n² + 1 using pure brass addition gears.',
    punchHint: 'Punch hole 2 (for D2 = 2), plus ADD D1 and LOOP, then press Load Card.'
  },
  {
    id: 4,
    name: 'Stage 4: Master Polynomial',
    shortName: 'Stage 4: 2n² + 3',
    formula: 'f(n) = 2n² + 3',
    description: 'Final apprentice exam! Starting at Y=3 and gap D1=2, punch D2 = 4 to compute 2n² + 3.',
    useDiffRegister: true,
    initialY: 3,
    initialD1: 2,
    expectedOperand: 4,
    operandLabel: '2nd Difference D2 (Adds to D1)',
    addPinLabel: 'ADD D1',
    targets: [5, 11, 21, 35, 53],
    ripOnCycle: 2,
    introConcept: 'finite_differences',
    certSummary: 'Grand Master Apprentice! You certified every arithmetic and polynomial table in the 19th-century workshop.',
    punchHint: 'Punch hole 4 (for D2 = 4), plus ADD D1 and LOOP, then press Load Card.'
  }
];
