import type { CpuState, Instruction, LevelDef, Opcode, TrayBlock } from '../types';

export interface ResolvedInstruction {
  index: number;
  def: Instruction;
  op: Opcode | null;
  arg?: string;
  isHiddenSlot: boolean;
  isEliminated: boolean;
  isEmptySlot: boolean;
}

export function getOpcodeFamily(op: Opcode | null): 'mem' | 'alu' | 'branch' | 'ctrl' | 'empty' {
  if (!op) return 'empty';
  if (op === 'LOAD_A' || op === 'LOAD_B' || op === 'STORE') return 'mem';
  if (op === 'ADD' || op === 'SUB') return 'alu';
  if (op === 'JUMP' || op === 'JUMP_NEG' || op === 'JUMP_ZERO') return 'branch';
  return 'ctrl';
}

export function resolveProgram(
  level: LevelDef,
  placedBlocks: Record<string, TrayBlock | null>,
  caughtBugs: Set<string>,
  optimized: boolean,
): ResolvedInstruction[] {
  return level.instructions.map((inst, index) => {
    const isHiddenSlot = Boolean(inst.hiddenUntilBugCaught && inst.bugId && !caughtBugs.has(inst.bugId));
    const isEliminated = Boolean(optimized && inst.redundant);

    if (isHiddenSlot) {
      return {
        index,
        def: inst,
        op: null,
        arg: undefined,
        isHiddenSlot: true,
        isEliminated: false,
        isEmptySlot: false,
      };
    }

    if (inst.isSlot && inst.slotId) {
      const placed = placedBlocks[inst.slotId] ?? null;
      return {
        index,
        def: inst,
        op: placed ? placed.op : null,
        arg: placed ? placed.arg : undefined,
        isHiddenSlot: false,
        isEliminated,
        isEmptySlot: !placed,
      };
    }

    return {
      index,
      def: inst,
      op: inst.op,
      arg: inst.arg,
      isHiddenSlot: false,
      isEliminated,
      isEmptySlot: false,
    };
  });
}

export function createInitialCpuState(initialMemory: Record<string, number>): CpuState {
  return {
    regA: null,
    regB: null,
    pc: 0,
    flagZero: false,
    flagNeg: false,
    memory: { ...initialMemory },
    cycles: 0,
    fetches: 0,
    steps: 0,
    status: 'idle',
    lastTouchedReg: null,
    lastTouchedMem: null,
  };
}

function parseValue(
  arg: string | undefined,
  memory: Record<string, number>,
): { value: number; isMem: boolean; memKey?: string } | null {
  if (!arg) return null;
  if (arg.startsWith('#')) {
    const n = Number(arg.slice(1));
    return Number.isFinite(n) ? { value: n, isMem: false } : null;
  }
  if (arg.startsWith('[') && arg.endsWith(']')) {
    const key = arg.slice(1, -1);
    const val = memory[key] ?? 0;
    return { value: val, isMem: true, memKey: key };
  }
  return null;
}

function parseTarget(arg: string | undefined): number | null {
  if (!arg || !arg.startsWith('@')) return null;
  const n = Number(arg.slice(1));
  return Number.isInteger(n) ? n : null;
}

/**
 * Advances the CPU by one visible instruction step (skipping hidden/eliminated lines).
 */
export function stepCpu(
  state: CpuState,
  program: ResolvedInstruction[],
  maxSteps: number,
  visitedCounts?: Map<number, number>,
): CpuState {
  if (state.status === 'halted' || state.status === 'error' || state.status === 'timeout') {
    return state;
  }

  const next: CpuState = {
    ...state,
    memory: { ...state.memory },
    status: 'running',
    lastTouchedReg: null,
    lastTouchedMem: null,
  };

  // Skip hidden or compiler-eliminated lines at 0 cycle cost
  let guard = 0;
  while (
    next.pc >= 0 &&
    next.pc < program.length &&
    (program[next.pc].isHiddenSlot || program[next.pc].isEliminated) &&
    guard < program.length + 2
  ) {
    next.pc += 1;
    guard += 1;
  }

  if (next.pc < 0 || next.pc >= program.length) {
    next.status = 'halted';
    return next;
  }

  if (next.steps >= maxSteps) {
    next.status = 'timeout';
    const hotLines: number[] = [];
    if (visitedCounts) {
      visitedCounts.forEach((count, line) => {
        if (count >= 3) hotLines.push(line);
      });
    }
    next.loopLines = hotLines.length > 0 ? hotLines : [next.pc];
    next.errorLine = next.pc;
    next.errorMessage =
      'Infinite Loop Timeout! Execution froze safely after ' +
      maxSteps +
      ' steps because the jump-block kept repeating without reaching HALT.';
    return next;
  }

  const instr = program[next.pc];
  if (visitedCounts) {
    visitedCounts.set(next.pc, (visitedCounts.get(next.pc) ?? 0) + 1);
  }

  if (instr.isEmptySlot || !instr.op) {
    next.status = 'error';
    next.errorLine = next.pc;
    next.errorMessage = `Line ${String(next.pc).padStart(2, '0')} is an empty bridge slot! Drag or tap an opcode block into it first.`;
    return next;
  }

  next.steps += 1;

  switch (instr.op) {
    case 'LOAD_A': {
      const parsed = parseValue(instr.arg, next.memory);
      if (!parsed) {
        next.status = 'error';
        next.errorLine = next.pc;
        next.errorMessage = `Invalid LOAD_A operand: ${instr.arg ?? 'none'}`;
        return next;
      }
      next.regA = parsed.value;
      next.cycles += parsed.isMem ? 2 : 1;
      if (parsed.isMem) {
        next.fetches += 1;
        next.lastTouchedMem = parsed.memKey ?? null;
      }
      next.lastTouchedReg = 'A';
      next.pc += 1;
      break;
    }

    case 'LOAD_B': {
      const parsed = parseValue(instr.arg, next.memory);
      if (!parsed) {
        next.status = 'error';
        next.errorLine = next.pc;
        next.errorMessage = `Invalid LOAD_B operand: ${instr.arg ?? 'none'}`;
        return next;
      }
      next.regB = parsed.value;
      next.cycles += parsed.isMem ? 2 : 1;
      if (parsed.isMem) {
        next.fetches += 1;
        next.lastTouchedMem = parsed.memKey ?? null;
      }
      next.lastTouchedReg = 'B';
      next.pc += 1;
      break;
    }

    case 'ADD':
    case 'SUB': {
      if (next.regA === null || next.regB === null) {
        const missing = next.regA === null ? 'REG A' : 'REG B';
        next.status = 'error';
        next.errorLine = next.pc;
        next.errorMessage = `Uninitialized Register Bug! Line ${String(next.pc).padStart(2, '0')} (${instr.op}) tried to read ${missing} before it was loaded. Flag the bug with 🐞!`;
        return next;
      }
      const res = instr.op === 'ADD' ? next.regA + next.regB : next.regA - next.regB;
      next.regA = res;
      next.flagZero = res === 0;
      next.flagNeg = res < 0;
      next.cycles += 1;
      next.lastTouchedReg = 'A';
      next.pc += 1;
      break;
    }

    case 'STORE': {
      if (next.regA === null) {
        next.status = 'error';
        next.errorLine = next.pc;
        next.errorMessage = `Uninitialized Register Bug! STORE tried to save REG A before anything was loaded into REG A.`;
        return next;
      }
      if (!instr.arg || !instr.arg.startsWith('[') || !instr.arg.endsWith(']')) {
        next.status = 'error';
        next.errorLine = next.pc;
        next.errorMessage = `Invalid STORE target: ${instr.arg ?? 'none'}`;
        return next;
      }
      const key = instr.arg.slice(1, -1);
      next.memory[key] = next.regA;
      next.cycles += 2;
      next.fetches += 1;
      next.lastTouchedMem = key;
      next.pc += 1;
      break;
    }

    case 'JUMP': {
      const target = parseTarget(instr.arg);
      if (target === null) {
        next.status = 'error';
        next.errorLine = next.pc;
        next.errorMessage = `Invalid JUMP target: ${instr.arg ?? 'none'}`;
        return next;
      }
      next.cycles += 1;
      next.pc = target;
      next.lastTouchedReg = 'PC';
      break;
    }

    case 'JUMP_NEG': {
      const target = parseTarget(instr.arg);
      if (target === null) {
        next.status = 'error';
        next.errorLine = next.pc;
        next.errorMessage = `Invalid JUMP_NEG target: ${instr.arg ?? 'none'}`;
        return next;
      }
      next.cycles += 1;
      next.pc = next.flagNeg ? target : next.pc + 1;
      next.lastTouchedReg = 'PC';
      break;
    }

    case 'JUMP_ZERO': {
      const target = parseTarget(instr.arg);
      if (target === null) {
        next.status = 'error';
        next.errorLine = next.pc;
        next.errorMessage = `Invalid JUMP_ZERO target: ${instr.arg ?? 'none'}`;
        return next;
      }
      next.cycles += 1;
      next.pc = next.flagZero ? target : next.pc + 1;
      next.lastTouchedReg = 'PC';
      break;
    }

    case 'HALT': {
      next.cycles += 1;
      next.status = 'halted';
      break;
    }
  }

  return next;
}

export interface TestRunResult {
  passed: boolean;
  finalState: CpuState;
  failedTestName?: string;
  mismatchDetail?: string;
}

/**
 * Runs all verification test cases for a level instantaneously to verify correctness.
 */
export function runAllTests(
  level: LevelDef,
  program: ResolvedInstruction[],
): TestRunResult {
  let primaryFinal: CpuState = createInitialCpuState(level.tests[0].initialMemory);

  for (let i = 0; i < level.tests.length; i++) {
    const tc = level.tests[i];
    let st = createInitialCpuState(tc.initialMemory);
    const visits = new Map<number, number>();

    while (st.status === 'idle' || st.status === 'running') {
      st = stepCpu(st, program, level.maxSteps, visits);
    }

    if (i === 0) primaryFinal = st;

    if (st.status !== 'halted') {
      return {
        passed: false,
        finalState: st,
        failedTestName: tc.name,
        mismatchDetail: st.errorMessage,
      };
    }

    for (const [k, expectedVal] of Object.entries(tc.expectedMemory)) {
      const actual = st.memory[k];
      if (actual !== expectedVal) {
        return {
          passed: false,
          finalState: st,
          failedTestName: tc.name,
          mismatchDetail: `Test "${tc.name}" expected [${k}] = ${expectedVal}, but got ${actual}.`,
        };
      }
    }
  }

  return { passed: true, finalState: primaryFinal };
}
