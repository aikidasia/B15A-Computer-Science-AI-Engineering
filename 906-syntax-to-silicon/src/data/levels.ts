import type { LevelDef } from '../types';

export const LEVELS: LevelDef[] = [
  // =========================================================================
  // LEVEL 1: First Assignment & Register Load (Interactive Onboarding)
  // =========================================================================
  {
    id: 1,
    title: 'First Bridge: Registers & Memory',
    subtitle: 'Smart Classroom Scoreboard',
    realWorldContext:
      'A classroom quiz board adds 10 bonus points to a student’s score. Translate the human-readable math into CPU opcodes.',
    objective: 'Place LOAD_A [points] and STORE [score], then press Run.',
    hasOptimization: false,
    hasBugHunt: false,
    maxSteps: 24,
    hlCode: [
      {
        lineNum: 1,
        text: '// Classroom Quiz Bonus',
        indent: 0,
        kind: 'comment',
        plainEnglish: 'Notes for humans—the CPU ignores comments.',
      },
      {
        lineNum: 2,
        text: 'let total = points + 10;',
        indent: 0,
        kind: 'stmt',
        plainEnglish: 'Load [points] into REG A, load #10 into REG B, and ADD them.',
      },
      {
        lineNum: 3,
        text: 'score = total;',
        indent: 0,
        kind: 'stmt',
        plainEnglish: 'Save the answer from REG A into the [score] memory slot.',
      },
    ],
    instructions: [
      {
        id: 'l1_0',
        op: 'LOAD_A',
        arg: '[points]',
        hlLine: 1,
        isSlot: true,
        slotId: 'slot_0',
        expectedOp: 'LOAD_A',
        expectedArg: '[points]',
      },
      {
        id: 'l1_1',
        op: 'LOAD_B',
        arg: '#10',
        hlLine: 1,
        locked: true,
      },
      {
        id: 'l1_2',
        op: 'ADD',
        hlLine: 1,
        locked: true,
      },
      {
        id: 'l1_3',
        op: 'STORE',
        arg: '[score]',
        hlLine: 2,
        isSlot: true,
        slotId: 'slot_1',
        expectedOp: 'STORE',
        expectedArg: '[score]',
      },
      {
        id: 'l1_4',
        op: 'HALT',
        hlLine: 2,
        locked: true,
      },
    ],
    tray: [
      {
        id: 't1_load_a',
        op: 'LOAD_A',
        arg: '[points]',
        label: 'LOAD_A [points]',
        hint: 'Fetches [points] from RAM into Register A',
      },
      {
        id: 't1_store',
        op: 'STORE',
        arg: '[score]',
        label: 'STORE [score]',
        hint: 'Writes Register A back into Memory [score]',
      },
      {
        id: 't1_sub',
        op: 'SUB',
        label: 'SUB',
        hint: 'Subtracts REG B from REG A (not needed here)',
      },
    ],
    tests: [
      {
        name: 'Quiz Bonus (25 + 10 = 35)',
        initialMemory: { points: 25, score: 0 },
        expectedMemory: { score: 35 },
      },
    ],
    wizard: [
      {
        badge: 'CONCEPT 1/2',
        title: 'Welcome to Syntax to Silicon!',
        body: 'High-level code on the left is easy for humans to read, but computer chips only understand tiny opcodes on the right. Your job is to repair the visual compiler bridge between them!',
        analogy:
          'Think of a Compiler like a translator turning an English sentence into step-by-step robot instructions.',
        vocabTerm: 'Compiler',
      },
      {
        badge: 'CONCEPT 2/2',
        title: 'Registers vs. Memory (RAM)',
        body: 'Before the CPU can ADD two numbers, it must LOAD them from Memory into fast inside-chip slots called Registers (REG A and REG B). Afterward, STORE saves the answer back to Memory.',
        analogy:
          'Registers are sticky notes on your desk; Memory is the filing cabinet across the room.',
        vocabTerm: 'Register',
      },
    ],
    tutorial: [
      {
        targetSelector: '[data-slot-id="slot_0"]',
        title: 'Step 1: Load the Input',
        body: 'Drag or tap "LOAD_A [points]" from the Opcode Tray into Slot 00 so the CPU fetches [points] into REG A.',
        advanceOn: 'place_slot_0',
      },
      {
        targetSelector: '[data-slot-id="slot_1"]',
        title: 'Step 2: Store the Result',
        body: 'Now place "STORE [score]" into Slot 03 so the sum in REG A gets saved to Memory [score].',
        advanceOn: 'place_slot_1',
      },
      {
        targetSelector: '#btn-run',
        title: 'Step 3: Execute on Silicon!',
        body: 'Press "▶ Run" (or "⏭ Step") to watch the CPU fetch memory, run ADD, and update [score] to 35!',
        advanceOn: 'run_success',
      },
    ],
  },

  // =========================================================================
  // LEVEL 2: Conditional `if` Branching with JUMP_NEG
  // =========================================================================
  {
    id: 2,
    title: 'Conditional Branching: if Statements',
    subtitle: 'Smart Thermostat Fan Controller',
    realWorldContext:
      'A smart thermostat only turns the cooling fan ON when room temperature reaches or exceeds the limit. Wire the SUB and JUMP_NEG blocks.',
    objective: 'Complete the if-check with SUB and JUMP_NEG @06, then Run.',
    hasOptimization: false,
    hasBugHunt: false,
    maxSteps: 30,
    hlCode: [
      {
        lineNum: 1,
        text: '// Cool room if temp >= limit',
        indent: 0,
        kind: 'comment',
        plainEnglish: 'Only turn the fan on when temp is at least as high as limit.',
      },
      {
        lineNum: 2,
        text: 'if (temp >= limit) {',
        indent: 0,
        kind: 'if',
        plainEnglish: 'Compute temp - limit. If the result is NEGATIVE, skip past the fan line!',
      },
      {
        lineNum: 3,
        text: 'fan = 1;',
        indent: 1,
        kind: 'stmt',
        plainEnglish: 'Set [fan] to 1 (ON). Skipped if temp < limit.',
      },
      {
        lineNum: 4,
        text: '}',
        indent: 0,
        kind: 'close',
        plainEnglish: 'End of the if-block (line 06 HALT).',
      },
    ],
    instructions: [
      { id: 'l2_0', op: 'LOAD_A', arg: '[temp]', hlLine: 1, locked: true },
      { id: 'l2_1', op: 'LOAD_B', arg: '[limit]', hlLine: 1, locked: true },
      {
        id: 'l2_2',
        op: 'SUB',
        hlLine: 1,
        isSlot: true,
        slotId: 'slot_0',
        expectedOp: 'SUB',
      },
      {
        id: 'l2_3',
        op: 'JUMP_NEG',
        arg: '@06',
        hlLine: 1,
        isSlot: true,
        slotId: 'slot_1',
        expectedOp: 'JUMP_NEG',
        expectedArg: '@06',
      },
      { id: 'l2_4', op: 'LOAD_A', arg: '#1', hlLine: 2, locked: true },
      { id: 'l2_5', op: 'STORE', arg: '[fan]', hlLine: 2, locked: true },
      { id: 'l2_6', op: 'HALT', hlLine: 3, locked: true },
    ],
    tray: [
      {
        id: 't2_sub',
        op: 'SUB',
        label: 'SUB',
        hint: 'Computes temp - limit and sets the NEG flag if negative',
      },
      {
        id: 't2_jneg',
        op: 'JUMP_NEG',
        arg: '@06',
        label: 'JUMP_NEG @06',
        hint: 'If temp < limit (negative), skip lines 04–05 and jump to 06',
      },
      {
        id: 't2_jzero',
        op: 'JUMP_ZERO',
        arg: '@06',
        label: 'JUMP_ZERO @06',
        hint: 'Skips only when temp == limit (wrong for >=)',
      },
      {
        id: 't2_add',
        op: 'ADD',
        label: 'ADD',
        hint: 'Adds temp + limit instead of comparing them',
      },
    ],
    tests: [
      {
        name: 'Cool Room (72 < 75 → fan stays 0)',
        initialMemory: { temp: 72, limit: 75, fan: 0 },
        expectedMemory: { fan: 0 },
      },
      {
        name: 'Warm Room (80 >= 75 → fan turns 1)',
        initialMemory: { temp: 80, limit: 75, fan: 0 },
        expectedMemory: { fan: 1 },
      },
    ],
    wizard: [
      {
        badge: 'NEW SYSTEM',
        title: 'How CPUs Handle "if" Statements',
        body: 'CPUs don’t have an "if" button! Instead, the compiler subtracts two numbers (SUB) to check if the result is NEGATIVE, then uses JUMP_NEG to skip over lines when the condition is false.',
        analogy:
          'Like a "Choose Your Own Adventure" book: "If temp minus limit is negative, skip ahead to Line 06!"',
        vocabTerm: 'Jump',
      },
    ],
  },

  // =========================================================================
  // LEVEL 3: `for` Loop Counter & Infinite Loop Guard
  // =========================================================================
  {
    id: 3,
    title: 'Loops & Infinite Loop Guard',
    subtitle: 'Solar Battery Charger Loop',
    realWorldContext:
      'A solar controller delivers three +10% charge pulses to a rover battery. Wire the exit check and loop-back jump carefully—bad jumps cause infinite loops!',
    objective: 'Wire JUMP_ZERO @10 to exit when i == 0, and JUMP @00 to repeat.',
    hasOptimization: false,
    hasBugHunt: false,
    maxSteps: 42,
    hlCode: [
      {
        lineNum: 1,
        text: '// Deliver 3 charge pulses (+10)',
        indent: 0,
        kind: 'comment',
        plainEnglish: 'Repeat the charge addition 3 times until counter i hits 0.',
      },
      {
        lineNum: 2,
        text: 'for (let i = 3; i > 0; i--) {',
        indent: 0,
        kind: 'for',
        plainEnglish: 'Each pass decrements i by 1; when i reaches 0, exit the loop!',
      },
      {
        lineNum: 3,
        text: 'charge = charge + 10;',
        indent: 1,
        kind: 'stmt',
        plainEnglish: 'Load [charge], add #10, and store it back.',
      },
      {
        lineNum: 4,
        text: '}',
        indent: 0,
        kind: 'close',
        plainEnglish: 'Jump back to Line 00 to start the next loop pass.',
      },
    ],
    instructions: [
      { id: 'l3_0', op: 'LOAD_A', arg: '[charge]', hlLine: 2, locked: true },
      { id: 'l3_1', op: 'LOAD_B', arg: '#10', hlLine: 2, locked: true },
      { id: 'l3_2', op: 'ADD', hlLine: 2, locked: true },
      { id: 'l3_3', op: 'STORE', arg: '[charge]', hlLine: 2, locked: true },
      { id: 'l3_4', op: 'LOAD_A', arg: '[i]', hlLine: 1, locked: true },
      { id: 'l3_5', op: 'LOAD_B', arg: '#1', hlLine: 1, locked: true },
      { id: 'l3_6', op: 'SUB', hlLine: 1, locked: true },
      { id: 'l3_7', op: 'STORE', arg: '[i]', hlLine: 1, locked: true },
      {
        id: 'l3_8',
        op: 'JUMP_ZERO',
        arg: '@10',
        hlLine: 1,
        isSlot: true,
        slotId: 'slot_0',
        expectedOp: 'JUMP_ZERO',
        expectedArg: '@10',
      },
      {
        id: 'l3_9',
        op: 'JUMP',
        arg: '@00',
        hlLine: 3,
        isSlot: true,
        slotId: 'slot_1',
        expectedOp: 'JUMP',
        expectedArg: '@00',
      },
      { id: 'l3_10', op: 'HALT', hlLine: 3, locked: true },
    ],
    tray: [
      {
        id: 't3_jzero',
        op: 'JUMP_ZERO',
        arg: '@10',
        label: 'JUMP_ZERO @10',
        hint: 'Exits the loop cleanly once counter [i] reaches 0',
      },
      {
        id: 't3_jump0',
        op: 'JUMP',
        arg: '@00',
        label: 'JUMP @00',
        hint: 'Loops back to Line 00 for the next charge pulse',
      },
      {
        id: 't3_jump4',
        op: 'JUMP',
        arg: '@04',
        label: 'JUMP @04',
        hint: 'Watch out! Jumps into the middle of the loop (skips charging!)',
      },
      {
        id: 't3_jump0_trap',
        op: 'JUMP',
        arg: '@08',
        label: 'JUMP @08',
        hint: 'Warning: Jumps onto itself → triggers Infinite Loop Timeout!',
      },
    ],
    tests: [
      {
        name: '3 Pulses (0 + 10×3 = 30)',
        initialMemory: { i: 3, charge: 0 },
        expectedMemory: { i: 0, charge: 30 },
      },
    ],
    wizard: [
      {
        badge: 'NEW SYSTEM',
        title: 'For-Loops & Infinite Loop Safety',
        body: 'A "for" loop is just an assembly jump that goes BACKWARD to repeat code! Always check the exit condition (JUMP_ZERO) BEFORE jumping back—otherwise the CPU loops forever.',
        analogy:
          'Our hardware Watchdog freezes execution after 42 steps so an infinite loop can never crash your rover!',
        vocabTerm: 'Infinite Loop',
      },
    ],
  },

  // =========================================================================
  // LEVEL 4: Uninitialized Register Bug Hunt + First Optimization
  // =========================================================================
  {
    id: 4,
    title: 'Bug Hunt: Uninitialized Register',
    subtitle: 'Drone Altitude Safety Check',
    realWorldContext:
      'A delivery drone adds a wind-gust offset to its altitude and triggers an alert if it hits the flight ceiling. Spot the uninitialized register bug before running!',
    objective: 'Flag the uninitialized REG B bug on ADD, wire the missing blocks, Run, then Optimize!',
    hasOptimization: true,
    hasBugHunt: true,
    maxSteps: 36,
    hlCode: [
      {
        lineNum: 1,
        text: '// Drone Ceiling Sensor',
        indent: 0,
        kind: 'comment',
        plainEnglish: 'Add wind offset to altitude, then check against maxAlt.',
      },
      {
        lineNum: 2,
        text: 'let safeAlt = alt + offset;',
        indent: 0,
        kind: 'stmt',
        plainEnglish: 'Load both [alt] and [offset] before running ADD!',
      },
      {
        lineNum: 3,
        text: 'if (safeAlt >= maxAlt) {',
        indent: 0,
        kind: 'if',
        plainEnglish: 'Compare safeAlt against maxAlt using SUB and JUMP_NEG.',
      },
      {
        lineNum: 4,
        text: 'alert = 1;',
        indent: 1,
        kind: 'stmt',
        plainEnglish: 'Sound the ceiling alert when safeAlt >= maxAlt.',
      },
      {
        lineNum: 5,
        text: '}',
        indent: 0,
        kind: 'close',
        plainEnglish: 'End of safety check.',
      },
    ],
    instructions: [
      { id: 'l4_0', op: 'LOAD_A', arg: '[alt]', hlLine: 1, locked: true },
      {
        id: 'l4_1',
        op: 'LOAD_B',
        arg: '[offset]',
        hlLine: 1,
        isSlot: true,
        slotId: 'slot_0',
        expectedOp: 'LOAD_B',
        expectedArg: '[offset]',
        hiddenUntilBugCaught: true,
        bugId: 'bug_l4_regb',
      },
      {
        id: 'l4_2',
        op: 'ADD',
        hlLine: 1,
        locked: true,
        uninitBug: {
          id: 'bug_l4_regb',
          register: 'B',
          tooltipTitle: 'Uninitialized REG B Caught!',
          tooltipBody:
            'ADD tried to read REG B before any LOAD_B instruction ran! Without fixing this, the drone would add random leftover garbage data.',
          memorySavedNote: 'Unlocked a patch slot right above ADD so you can load [offset] safely!',
        },
      },
      { id: 'l4_3', op: 'STORE', arg: '[safeAlt]', hlLine: 1, locked: true },
      {
        id: 'l4_4',
        op: 'LOAD_A',
        arg: '[safeAlt]',
        hlLine: 2,
        locked: true,
        redundant: {
          reason: 'REG A already holds [safeAlt] right after STORE [safeAlt]!',
          cyclesSavedPerExec: 2,
          fetchesSavedPerExec: 1,
        },
      },
      { id: 'l4_5', op: 'LOAD_B', arg: '[maxAlt]', hlLine: 2, locked: true },
      { id: 'l4_6', op: 'SUB', hlLine: 2, locked: true },
      {
        id: 'l4_7',
        op: 'JUMP_NEG',
        arg: '@10',
        hlLine: 2,
        isSlot: true,
        slotId: 'slot_1',
        expectedOp: 'JUMP_NEG',
        expectedArg: '@10',
      },
      { id: 'l4_8', op: 'LOAD_A', arg: '#1', hlLine: 3, locked: true },
      { id: 'l4_9', op: 'STORE', arg: '[alert]', hlLine: 3, locked: true },
      { id: 'l4_10', op: 'HALT', hlLine: 4, locked: true },
    ],
    tray: [
      {
        id: 't4_loadb',
        op: 'LOAD_B',
        arg: '[offset]',
        label: 'LOAD_B [offset]',
        hint: 'Initializes REG B with the wind [offset] from memory',
      },
      {
        id: 't4_jneg',
        op: 'JUMP_NEG',
        arg: '@10',
        label: 'JUMP_NEG @10',
        hint: 'Skips the alert if safeAlt < maxAlt',
      },
      {
        id: 't4_jzero',
        op: 'JUMP_ZERO',
        arg: '@10',
        label: 'JUMP_ZERO @10',
        hint: 'Only skips if safeAlt == maxAlt (wrong)',
      },
    ],
    tests: [
      {
        name: 'High Gust (40 + 15 >= 50 → alert = 1)',
        initialMemory: { alt: 40, offset: 15, maxAlt: 50, safeAlt: 0, alert: 0 },
        expectedMemory: { safeAlt: 55, alert: 1 },
      },
      {
        name: 'Safe Flight (20 + 10 < 50 → alert = 0)',
        initialMemory: { alt: 20, offset: 10, maxAlt: 50, safeAlt: 0, alert: 0 },
        expectedMemory: { safeAlt: 30, alert: 0 },
      },
    ],
    wizard: [
      {
        badge: 'NEW SYSTEM: DEBUGGING',
        title: 'Catch Uninitialized Register Bugs!',
        body: 'Watch closely: if an instruction like ADD uses REG A or REG B before any LOAD filled it, the register holds "??? UNINIT". Tap the "🐞 Flag Bug" button on that instruction to catch it!',
        analogy:
          'Catching uninitialized bugs early is like checking your backpack before leaving for school—no nasty surprises!',
        vocabTerm: 'Uninitialized Bug',
      },
      {
        badge: 'BONUS PASS',
        title: 'Preview: Compiler Optimization',
        body: 'After your program passes, look for the glowing "⚡ Optimize!" button. It will automatically erase a redundant LOAD_A memory fetch and drop your CPU cycle count!',
        analogy:
          'Why walk back to the filing cabinet for a number already sitting on your desk?',
        vocabTerm: 'Optimization',
      },
    ],
  },

  // =========================================================================
  // LEVEL 5: Full Compiler Optimization Pass
  // =========================================================================
  {
    id: 5,
    title: 'Master Compiler: Optimization Pass',
    subtitle: 'Warehouse Conveyor Weight Counter',
    realWorldContext:
      'A logistics robot totals the weight of 2 crates on a conveyor belt. Catch the uninitialized bug, complete the loop, and run the full Compiler Optimization Pass to slash redundant memory fetches!',
    objective: 'Catch the bug, wire LOAD_B & loop jumps, Run, then click ⚡ Optimize!',
    hasOptimization: true,
    hasBugHunt: true,
    maxSteps: 48,
    hlCode: [
      {
        lineNum: 1,
        text: '// Sum 2 crates (+weight each)',
        indent: 0,
        kind: 'comment',
        plainEnglish: 'Add crate weight to total twice, counting down c from 2 to 0.',
      },
      {
        lineNum: 2,
        text: 'for (let c = 2; c > 0; c--) {',
        indent: 0,
        kind: 'for',
        plainEnglish: 'Decrement c each pass; exit when c reaches 0.',
      },
      {
        lineNum: 3,
        text: 'total = total + weight;',
        indent: 1,
        kind: 'stmt',
        plainEnglish: 'Load [total] and [weight], add them, and store [total].',
      },
      {
        lineNum: 4,
        text: '}',
        indent: 0,
        kind: 'close',
        plainEnglish: 'Jump back to Line 00 until all crates are counted.',
      },
    ],
    instructions: [
      { id: 'l5_0', op: 'LOAD_A', arg: '[total]', hlLine: 2, locked: true },
      {
        id: 'l5_1',
        op: 'LOAD_B',
        arg: '[weight]',
        hlLine: 2,
        isSlot: true,
        slotId: 'slot_0',
        expectedOp: 'LOAD_B',
        expectedArg: '[weight]',
        hiddenUntilBugCaught: true,
        bugId: 'bug_l5_regb',
      },
      {
        id: 'l5_2',
        op: 'ADD',
        hlLine: 2,
        locked: true,
        uninitBug: {
          id: 'bug_l5_regb',
          register: 'B',
          tooltipTitle: 'Uninitialized REG B Caught!',
          tooltipBody:
            'ADD reads REG B before [weight] was loaded! Catching this prevents corrupted crate totals.',
          memorySavedNote: 'Patch slot unlocked above ADD—snap in LOAD_B [weight]!',
        },
      },
      { id: 'l5_3', op: 'STORE', arg: '[total]', hlLine: 2, locked: true },
      {
        id: 'l5_4',
        op: 'LOAD_A',
        arg: '[total]',
        hlLine: 2,
        locked: true,
        redundant: {
          reason: 'Dead fetch! REG A already holds [total] and is overwritten on the very next line.',
          cyclesSavedPerExec: 2,
          fetchesSavedPerExec: 1,
        },
      },
      { id: 'l5_5', op: 'LOAD_A', arg: '[c]', hlLine: 1, locked: true },
      { id: 'l5_6', op: 'LOAD_B', arg: '#1', hlLine: 1, locked: true },
      { id: 'l5_7', op: 'SUB', hlLine: 1, locked: true },
      { id: 'l5_8', op: 'STORE', arg: '[c]', hlLine: 1, locked: true },
      {
        id: 'l5_9',
        op: 'LOAD_A',
        arg: '[c]',
        hlLine: 1,
        locked: true,
        redundant: {
          reason: 'Duplicate fetch! REG A already has [c] right after STORE [c].',
          cyclesSavedPerExec: 2,
          fetchesSavedPerExec: 1,
        },
      },
      {
        id: 'l5_10',
        op: 'JUMP_ZERO',
        arg: '@12',
        hlLine: 1,
        isSlot: true,
        slotId: 'slot_1',
        expectedOp: 'JUMP_ZERO',
        expectedArg: '@12',
      },
      {
        id: 'l5_11',
        op: 'JUMP',
        arg: '@00',
        hlLine: 3,
        isSlot: true,
        slotId: 'slot_2',
        expectedOp: 'JUMP',
        expectedArg: '@00',
      },
      { id: 'l5_12', op: 'HALT', hlLine: 3, locked: true },
    ],
    tray: [
      {
        id: 't5_loadb',
        op: 'LOAD_B',
        arg: '[weight]',
        label: 'LOAD_B [weight]',
        hint: 'Loads crate [weight] into REG B before ADD',
      },
      {
        id: 't5_jzero',
        op: 'JUMP_ZERO',
        arg: '@12',
        label: 'JUMP_ZERO @12',
        hint: 'Exits loop to HALT when counter [c] hits 0',
      },
      {
        id: 't5_jump0',
        op: 'JUMP',
        arg: '@00',
        label: 'JUMP @00',
        hint: 'Repeats loop from Line 00 for the next crate',
      },
      {
        id: 't5_jump_bad',
        op: 'JUMP',
        arg: '@05',
        label: 'JUMP @05',
        hint: 'Skips adding weight—wrong loop target!',
      },
    ],
    tests: [
      {
        name: '2 Crates (5kg × 2 = 10kg)',
        initialMemory: { c: 2, total: 0, weight: 5 },
        expectedMemory: { c: 0, total: 10 },
      },
    ],
    wizard: [
      {
        badge: 'FINAL CHALLENGE',
        title: 'Compiler Optimization in Loops!',
        body: 'Inside a loop, every redundant LOAD_A wastes memory fetches on EVERY SINGLE PASS! Catch the uninitialized bug, build the loop, then watch ⚡ Optimize! eliminate 4 redundant memory fetches and slash your cycle count.',
        analogy:
          'Real compilers like GCC, Clang, and V8 perform this exact "Redundant Load Elimination" pass millions of times a day!',
        vocabTerm: 'Optimization',
      },
    ],
  },
];
