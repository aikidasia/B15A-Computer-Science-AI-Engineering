import type { GlossaryEntry } from '../types';

export const GLOSSARY: GlossaryEntry[] = [
  {
    term: 'Compiler',
    category: 'Compiler',
    shortDef:
      'A translator program that converts clean, human-readable code (like if-statements and for-loops) into raw machine opcodes the CPU can execute directly.',
    analogy:
      'Like a master translator turning an English recipe into step-by-step robot arm commands.',
  },
  {
    term: 'Opcode',
    category: 'Assembly',
    shortDef:
      'Short for "Operation Code" — a tiny, single-step instruction the processor understands, such as LOAD_A, ADD, STORE, or JUMP_NEG.',
    analogy:
      'Each opcode is a single LEGO brick; complex programs are built by snapping many bricks together.',
  },
  {
    term: 'Register',
    category: 'Hardware',
    shortDef:
      'An ultra-fast mini storage slot built right inside the CPU (like REG A and REG B) that holds numbers while math is happening.',
    analogy:
      'Like sticky notes right on your desk—way faster to grab than walking to a filing cabinet!',
  },
  {
    term: 'Memory Fetch',
    category: 'Hardware',
    shortDef:
      'Reading a value from RAM (main memory) into a CPU register using LOAD_A or LOAD_B. Fetching from RAM takes extra CPU cycles.',
    analogy:
      'Walking across the room to open a filing cabinet drawer to look up a number.',
  },
  {
    term: 'Jump',
    category: 'Assembly',
    shortDef:
      'An instruction (JUMP, JUMP_NEG, JUMP_ZERO) that changes the Program Counter so the CPU skips ahead (for if-statements) or loops backward (for loops).',
    analogy:
      'Like a "Choose Your Own Adventure" book saying: "If your score is below 0, flip to page 6."',
  },
  {
    term: 'Program Counter',
    category: 'Hardware',
    shortDef:
      'A special CPU tracker (PC) that remembers which numbered assembly instruction line the processor is about to run next.',
    analogy:
      'Your finger pointing to the current line of a checklist so you never lose your place.',
  },
  {
    term: 'Uninitialized Bug',
    category: 'Debugging',
    shortDef:
      'A classic programming bug where an instruction reads a register (like REG B) before any LOAD instruction put a real number into it.',
    analogy:
      'Trying to add the number written on a blank sticky note—you might get leftover scribbles from yesterday!',
  },
  {
    term: 'Infinite Loop',
    category: 'Debugging',
    shortDef:
      'A loop whose jump-block keeps repeating forever because the exit condition is never reached. Safety watchdogs freeze execution before the system crashes.',
    analogy:
      'A song stuck on repeat with the "Next Track" button unplugged.',
  },
  {
    term: 'Optimization',
    category: 'Compiler',
    shortDef:
      'When a smart compiler removes unnecessary or duplicate instructions (like re-loading a number that is already sitting in REG A) so the program runs faster.',
    analogy:
      'Not walking back to the filing cabinet when you already have the folder open on your desk!',
  },
];

export const OPCODE_DESCRIPTIONS: Record<string, string> = {
  LOAD_A: 'Copies a number from Memory [var] or a constant #num into Register A.',
  LOAD_B: 'Copies a number from Memory [var] or a constant #num into Register B.',
  ADD: 'Adds Register A + Register B, stores result in Register A, and updates ZERO/NEG flags.',
  SUB: 'Subtracts Register A - Register B, stores result in Register A, and updates ZERO/NEG flags.',
  STORE: 'Saves the current value in Register A back into a Memory [var] slot.',
  JUMP: 'Always jumps the Program Counter (PC) to the target line @num.',
  JUMP_NEG: 'Jumps to @num only if the last math result was NEGATIVE (< 0).',
  JUMP_ZERO: 'Jumps to @num only if the last math result was ZERO (== 0).',
  HALT: 'Cleanly stops the CPU and finishes the program.',
};
