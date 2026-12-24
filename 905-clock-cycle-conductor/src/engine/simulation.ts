import EventEmitter from 'eventemitter3';
import { CONCEPTS, STAGES } from '../data/curriculum';
import {
  BusId,
  ConceptCard,
  GameStateSnapshot,
  NodeId,
  RouteStep,
  ScreenState,
  StageConfig,
} from '../types';

export interface SimEvents {
  state: (snapshot: GameStateSnapshot) => void;
  concept: (card: ConceptCard | null) => void;
  packet: (payload: {
    busId: BusId;
    label: string;
    overclock: boolean;
    phase: RouteStep['phase'];
  }) => void;
  stall: (payload: { reason: string; busId?: BusId }) => void;
  overclock: (payload: { active: boolean }) => void;
  tick_pulse: (payload: { clockTicks: number }) => void;
  toast: (payload: { text: string; tone: 'info' | 'stall' | 'overclock' }) => void;
  stage_clear: (payload: {
    stage: StageConfig;
    isFinalVictory: boolean;
    score: number;
    peakGhz: number;
    stalls: number;
    overclockCount: number;
  }) => void;
}

export class CpuSimulation extends EventEmitter<SimEvents> {
  private screen: ScreenState = 'title';
  private stageIndex = 0; // 0, 1, 2
  private stepIndex = 0;
  private score = 0;
  private stageScore = 0;
  private lives = 3;
  private clockTimer = 0;
  private clockTicks = 0;
  private lastQuarterTick = -1;
  private stalls = 0;
  private streak = 0;
  private overclockActive = false;
  private overclockStepsLeft = 0;
  private overclockCount = 0;
  private peakGhz = 1.0;
  private paused = false;
  private activeConceptId: string | null = null;
  private stallFreezeRemaining = 0;
  private seenConcepts = new Set<string>();

  private registers: { R0: number; R1: number; R2: number } = { R0: 10, R1: 5, R2: 2 };
  private pcValue = '0x00';

  getCurrentStage(): StageConfig {
    return STAGES[this.stageIndex] ?? STAGES[0];
  }

  getActiveStep(): RouteStep | null {
    if (this.screen !== 'playing') return null;
    const stage = this.getCurrentStage();
    return stage.steps[this.stepIndex] ?? null;
  }

  getThroughputGhz(): number {
    const stage = this.getCurrentStage();
    if (this.stallFreezeRemaining > 0) {
      return Math.max(0.4, Number((stage.baseGhz * 0.45).toFixed(1)));
    }
    const ocBonus = this.overclockActive ? 1.2 : 0;
    const streakBonus = Math.min(0.6, this.streak * 0.12);
    return Number((stage.baseGhz + ocBonus + streakBonus).toFixed(1));
  }

  getTickDuration(): number {
    const stage = this.getCurrentStage();
    return this.overclockActive ? stage.baseTickSeconds * 0.85 : stage.baseTickSeconds;
  }

  getSnapshot(): GameStateSnapshot {
    const stage = this.getCurrentStage();
    const step = this.getActiveStep();
    const ghz = this.getThroughputGhz();
    if (ghz > this.peakGhz) this.peakGhz = ghz;

    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      stage: stage.stageNumber,
      stageName: stage.name,
      stepIndex: this.stepIndex,
      totalSteps: stage.steps.length,
      throughputGhz: ghz,
      peakGhz: this.peakGhz,
      clockProgress:
        step && !step.isTutorialStep ? Math.min(1, this.clockTimer / this.getTickDuration()) : 0,
      clockTicks: this.clockTicks,
      stalls: this.stalls,
      streak: this.streak,
      overclockActive: this.overclockActive,
      overclockCount: this.overclockCount,
      paused: this.paused,
      tutorialMode: Boolean(step?.isTutorialStep),
      activeConceptId: this.activeConceptId,
      activeStep: step,
      registers: { ...this.registers },
      pcValue: this.pcValue,
      player: { x: 0.5, y: 0.5 },
    };
  }

  emitState(): void {
    this.emit('state', this.getSnapshot());
  }

  returnToTitle(): void {
    this.screen = 'title';
    this.paused = false;
    this.activeConceptId = null;
    this.overclockActive = false;
    this.emit('concept', null);
    this.emitState();
  }

  startStage(stageNumber: 1 | 2 | 3, resetTotalScore = false): void {
    this.stageIndex = Math.max(0, Math.min(STAGES.length - 1, stageNumber - 1));
    const stage = this.getCurrentStage();
    this.screen = 'playing';
    this.stepIndex = 0;
    if (resetTotalScore) {
      this.score = 0;
    }
    this.stageScore = 0;
    this.lives = 3;
    this.clockTimer = 0;
    this.lastQuarterTick = -1;
    this.stalls = 0;
    this.streak = 0;
    this.overclockActive = false;
    this.overclockStepsLeft = 0;
    this.overclockCount = 0;
    this.peakGhz = stage.baseGhz;
    this.paused = false;
    this.stallFreezeRemaining = 0;
    this.registers = { ...stage.initialRegisters };
    this.pcValue = stage.initialPc;

    this.emit('overclock', { active: false });

    // Show intro concept card for this stage if not seen yet (always show Stage 1 tutorial intro on Stage 1 start)
    const introId = stage.introConceptId;
    if (introId && (stageNumber === 1 || !this.seenConcepts.has(introId))) {
      this.triggerConcept(introId);
    } else {
      this.activeConceptId = null;
      this.emit('concept', null);
    }

    this.emitState();
  }

  dismissConcept(): void {
    if (!this.activeConceptId) return;
    this.seenConcepts.add(this.activeConceptId);
    this.activeConceptId = null;
    this.clockTimer = 0;
    this.lastQuarterTick = -1;
    this.emit('concept', null);
    this.emitState();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    this.emitState();
  }

  private triggerConcept(conceptId: string): void {
    const card = CONCEPTS[conceptId];
    if (!card) return;
    this.activeConceptId = conceptId;
    this.emit('concept', card);
  }

  update(dtSeconds: number): void {
    if (dtSeconds <= 0) return;

    if (this.screen !== 'playing') return;
    if (this.paused || this.activeConceptId) return;

    if (this.stallFreezeRemaining > 0) {
      this.stallFreezeRemaining = Math.max(0, this.stallFreezeRemaining - dtSeconds);
      if (this.stallFreezeRemaining === 0) {
        this.emitState();
      }
      return;
    }

    const step = this.getActiveStep();
    if (!step) return;

    // Interactive tutorial steps wait patiently for the player
    if (step.isTutorialStep) {
      return;
    }

    this.clockTimer += dtSeconds;
    const duration = this.getTickDuration();
    const quarter = Math.floor((this.clockTimer / duration) * 4);
    if (quarter > this.lastQuarterTick && quarter < 4) {
      this.lastQuarterTick = quarter;
      this.clockTicks += 1;
      this.emit('tick_pulse', { clockTicks: this.clockTicks });
    }

    if (this.clockTimer >= duration) {
      this.triggerStall('CLOCK STALL! Missed the clock tick — route before the ring closes!');
      this.clockTimer = 0;
      this.lastQuarterTick = -1;
    }

    this.emitState();
  }

  /** Called when the player taps a CPU node directly; maps to the logical bus from the active source */
  routeToNode(nodeId: NodeId): boolean {
    const step = this.getActiveStep();
    if (!step || this.screen !== 'playing' || this.paused || this.activeConceptId) {
      return false;
    }
    if (this.stallFreezeRemaining > 0) return false;

    // If this is a branch step and they tapped PC or BP, let them use the branch buttons (or remind them)
    if (step.isBranch) {
      this.emit('toast', {
        text: 'Choose PREDICT TAKEN or NOT TAKEN below to steer the Branch Predictor!',
        tone: 'info',
      });
      return false;
    }

    // If this is a hazard step and they tapped ALU, treat as Forwarding Bypass!
    if (step.isHazard && nodeId === 'ALU') {
      return this.routeBus('ALU_FWD');
    }

    // Map target node to expected bus from current source
    const pairMap: Partial<Record<`${NodeId}_${NodeId}`, BusId>> = {
      PC_RAM: 'PC_RAM',
      RAM_CU: 'RAM_CU',
      CU_REG: 'CU_REG',
      REG_ALU: 'REG_ALU',
      ALU_REG: 'ALU_REG',
      ALU_ALU: 'ALU_FWD',
      BP_PC: 'BP_PC',
    };

    const key = `${step.source}_${nodeId}` as `${NodeId}_${NodeId}`;
    const mappedBus = pairMap[key];
    if (mappedBus) {
      return this.routeBus(mappedBus);
    }

    // Wrong destination node -> trigger stall (or gentle hint during tutorial)
    if (step.isTutorialStep) {
      this.emit('toast', {
        text: `Tutorial Hint: Tap the glowing ${step.target} chip to continue!`,
        tone: 'info',
      });
      return false;
    }

    this.triggerStall(
      `CLOCK STALL! Wrong route (${step.source} → ${nodeId}). ${step.phase} needs ${step.source} → ${step.target}!`
    );
    return false;
  }

  routeBus(busId: BusId): boolean {
    const step = this.getActiveStep();
    if (!step || this.screen !== 'playing' || this.paused || this.activeConceptId) {
      return false;
    }
    if (this.stallFreezeRemaining > 0) return false;

    if (step.isBranch) {
      this.emit('toast', {
        text: 'Use the Branch Predictor buttons (TAKEN / NOT TAKEN) to predict this jump!',
        tone: 'info',
      });
      return false;
    }

    if (busId === step.busId) {
      this.completeStep(step, true);
      return true;
    }

    if (step.isTutorialStep) {
      this.emit('toast', {
        text: `Tutorial Hint: Follow the glowing bus from ${step.source} → ${step.target}!`,
        tone: 'info',
      });
      return false;
    }

    if (step.isHazard && busId === 'REG_ALU') {
      this.triggerStall(
        'DATA HAZARD STALL! Register value is stale — tap FORWARDING BYPASS (FWD)!'
      );
      return false;
    }

    this.triggerStall(
      `CLOCK STALL! Wrong bus! ${step.phase} requires routing ${step.source} → ${step.target}.`,
      busId
    );
    return false;
  }

  /** Safe 1-tick NOP wait option during Data Hazards (avoids glitch stall, resets streak) */
  resolveHazardWithWait(): boolean {
    const step = this.getActiveStep();
    if (!step || !step.isHazard || this.screen !== 'playing' || this.paused || this.activeConceptId) {
      return false;
    }
    if (this.stallFreezeRemaining > 0) return false;

    this.streak = 0;
    if (this.overclockActive) {
      this.overclockActive = false;
      this.emit('overclock', { active: false });
    }
    this.emit('toast', {
      text: 'NOP Bubble inserted (+1 tick safe wait). Tip: Forwarding Bypass keeps Overclock!',
      tone: 'info',
    });
    this.completeStep(step, false);
    return true;
  }

  chooseBranch(choice: 'TAKEN' | 'NOT_TAKEN'): boolean {
    const step = this.getActiveStep();
    if (!step || !step.isBranch || this.screen !== 'playing' || this.paused || this.activeConceptId) {
      return false;
    }
    if (this.stallFreezeRemaining > 0) return false;

    if (choice === step.correctBranch) {
      this.emit('toast', {
        text: `BRANCH PREDICTED (${choice.replace('_', ' ')})! Pipeline stays at 3× speed!`,
        tone: 'overclock',
      });
      this.completeStep(step, true);
      return true;
    }

    this.triggerStall(
      `BRANCH MISPREDICTION! Pipeline flushed — check the counter hint (${step.branchHint ?? ''}).`,
      'BP_PC'
    );
    return false;
  }

  private completeStep(step: RouteStep, countForStreak: boolean): void {
    this.clockTicks += 1;
    this.clockTimer = 0;
    this.lastQuarterTick = -1;

    // Apply register & PC state updates
    if (step.registerEffect) {
      this.registers = { ...this.registers, ...step.registerEffect };
    }
    if (step.pcAfter) {
      this.pcValue = step.pcAfter;
    }

    // Scoring & Overclock streak
    const mult = this.overclockActive ? 2 : 1;
    const basePoints = step.isBranch ? 250 : step.isHazard ? 200 : 100;
    const gained = basePoints * mult;
    this.score += gained;
    this.stageScore += gained;

    if (countForStreak && !step.isTutorialStep) {
      this.streak += 1;
      if (this.overclockActive) {
        this.overclockStepsLeft -= 1;
        if (this.overclockStepsLeft <= 0) {
          this.overclockActive = false;
          this.streak = 0;
          this.emit('overclock', { active: false });
        }
      } else if (this.streak >= 4) {
        this.overclockActive = true;
        this.overclockStepsLeft = 4;
        this.overclockCount += 1;
        this.emit('overclock', { active: true });
        this.emit('toast', {
          text: '⚡ OVERCLOCK BOOST ACTIVE! 2× Score & High-Speed Bus Streaks!',
          tone: 'overclock',
        });
      }
    }

    // Emit packet animation event
    this.emit('packet', {
      busId: step.busId,
      label: step.packetLabel,
      overclock: this.overclockActive,
      phase: step.phase,
    });

    // Advance to next step
    this.stepIndex += 1;
    const stage = this.getCurrentStage();
    if (this.stepIndex >= stage.steps.length) {
      const isFinalVictory = this.stageIndex >= STAGES.length - 1;
      this.screen = isFinalVictory ? 'victory' : 'stage_clear';
      this.overclockActive = false;
      this.emit('overclock', { active: false });
      this.emit('stage_clear', {
        stage,
        isFinalVictory,
        score: this.stageScore,
        peakGhz: this.peakGhz,
        stalls: this.stalls,
        overclockCount: this.overclockCount,
      });
      this.emitState();
      return;
    }

    // Check if the new step introduces a new concept
    const nextStep = stage.steps[this.stepIndex];
    if (nextStep?.conceptId && !this.seenConcepts.has(nextStep.conceptId)) {
      this.triggerConcept(nextStep.conceptId);
    }

    this.emitState();
  }

  private triggerStall(reason: string, busId?: BusId): void {
    this.stalls += 1;
    this.streak = 0;
    this.stallFreezeRemaining = 0.65;
    if (this.overclockActive) {
      this.overclockActive = false;
      this.overclockStepsLeft = 0;
      this.emit('overclock', { active: false });
    }
    this.emit('stall', { reason, busId });
    this.emit('toast', { text: reason, tone: 'stall' });
    this.emitState();
  }
}
