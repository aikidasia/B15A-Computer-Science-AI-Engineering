import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { GLOSSARY, OPCODE_DESCRIPTIONS } from './data/glossary';
import { LEVELS } from './data/levels';
import { SoundController } from './audio/sound';
import { CircuitCanvas, type BridgeWire } from './render/circuitCanvas';
import {
  createInitialCpuState,
  getOpcodeFamily,
  resolveProgram,
  runAllTests,
  stepCpu,
  type ResolvedInstruction,
} from './vm/cpu';
import type { CpuState, LevelDef, SaveData, ScreenState, TrayBlock } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedLevel: 1,
  completedLevels: [],
  optimizedLevels: [],
  score: 0,
  bugsCaught: 0,
  fetchesSaved: 0,
  seenWizards: [],
};

const SAVE_KEY = 'syntax_to_silicon_save_v1';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function highlightHlCode(text: string, kind: string): string {
  const esc = escapeHtml(text);
  if (kind === 'comment') {
    return `<span class="tok-comment">${esc}</span>`;
  }
  return esc
    .replace(/\b(let|if|for)\b/g, '<span class="tok-kw">$1</span>')
    .replace(/\b(\d+)\b/g, '<span class="tok-num">$1</span>');
}

export class SyntaxToSiliconGame {
  private sound = new SoundController();
  private canvasRenderer: CircuitCanvas;
  private save: SaveData = { ...DEFAULT_SAVE };
  private unsubscribeAutoSave: (() => void) | null = null;

  private screen: ScreenState = 'title';
  private currentLevelIdx = 0;
  private placedBlocks: Record<string, TrayBlock | null> = {};
  private selectedTrayBlockId: string | null = null;
  private caughtBugs = new Set<string>();
  private optimized = false;
  private levelVerified = false;
  private cpu: CpuState = createInitialCpuState(LEVELS[0].tests[0].initialMemory);
  private visitedCounts = new Map<number, number>();
  private selectedHlLine: number | null = null;

  // Execution animation timer (driven by rAF / sim())
  private isAutoStepping = false;
  private stepAccum = 0;
  private readonly stepInterval = 0.28;
  private paused = false;
  private rafId = 0;
  private lastTs = 0;

  // Cycle/fetch count-down animation after Optimize!
  private optAnimActive = false;
  private optAnimElapsed = 0;
  private optAnimFromCycles = 0;
  private optAnimToCycles = 0;
  private optAnimFromFetches = 0;
  private optAnimToFetches = 0;
  private displayedCycles = 0;
  private displayedFetches = 0;

  // UI overlays state
  private wizardOpen = false;
  private wizardSlideIdx = 0;
  private glossaryOpen = false;
  private glossaryHighlightTerm: string | null = null;
  private timeoutModalOpen = false;
  private victoryBanner: {
    title: string;
    detail: string;
    canOptimize: boolean;
    isFinalLevel: boolean;
  } | null = null;
  private toastBanner: {
    kind: 'bug' | 'opt' | 'info' | 'err';
    badge: string;
    title: string;
    body: string;
    note?: string;
  } | null = null;
  private tutorialStepIdx = 0;
  private tutorialDismissed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvasRenderer = new CircuitCanvas(canvas);
    this.registerWindowHandle();
  }

  public async boot(): Promise<void> {
    await this.loadSaveData();
    this.setupGlobalListeners();
    this.renderAll();

    this.lastTs = performance.now();
    const loop = (ts: number) => {
      const dt = Math.min((ts - this.lastTs) / 1000, 0.05);
      this.lastTs = ts;
      if (!this.paused) {
        this.tick(dt);
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  private async loadSaveData(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        this.save = {
          ...DEFAULT_SAVE,
          ...raw,
          unlockedLevel: Number.isFinite(raw.unlockedLevel)
            ? Math.max(1, Math.min(LEVELS.length, raw.unlockedLevel!))
            : 1,
          score: Number.isFinite(raw.score) ? raw.score! : 0,
          bugsCaught: Number.isFinite(raw.bugsCaught) ? raw.bugsCaught! : 0,
          fetchesSaved: Number.isFinite(raw.fetchesSaved) ? raw.fetchesSaved! : 0,
          completedLevels: Array.isArray(raw.completedLevels) ? raw.completedLevels : [],
          optimizedLevels: Array.isArray(raw.optimizedLevels) ? raw.optimizedLevels : [],
          seenWizards: Array.isArray(raw.seenWizards) ? raw.seenWizards : [],
        };
      }
    } catch {
      this.save = { ...DEFAULT_SAVE };
    }

    this.unsubscribeAutoSave = registerAutoSave(() => ({ [SAVE_KEY]: this.save }), {
      intervalMs: 12000,
    });
  }

  private persistSave(): void {
    saveState(SAVE_KEY, this.save).catch(() => {});
  }

  private get level(): LevelDef {
    return LEVELS[this.currentLevelIdx];
  }

  private getProgram(): ResolvedInstruction[] {
    return resolveProgram(this.level, this.placedBlocks, this.caughtBugs, this.optimized);
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: this.screen,
        score: this.save.score,
        level: this.level.id,
        lives: 3,
        cycles: this.cpu.cycles,
        fetches: this.cpu.fetches,
        bugsCaught: this.save.bugsCaught,
        optimized: this.optimized,
        cpuStatus: this.cpu.status,
        player: {
          level: this.level.id,
          score: this.save.score,
          bugsCaught: this.save.bugsCaught,
        },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.tick(dt);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startLevel: (levelId: number) => {
        const idx = LEVELS.findIndex((l) => l.id === levelId);
        if (idx >= 0) {
          this.screen = 'playing';
          this.loadLevel(idx, false);
        }
      },
    };
  }

  private syncWindowHandle(): void {
    if (!window.game) return;
    window.game.state.screen = this.screen;
    window.game.state.score = this.save.score;
    window.game.state.level = this.level.id;
    window.game.state.cycles = this.cpu.cycles;
    window.game.state.fetches = this.cpu.fetches;
    window.game.state.bugsCaught = this.save.bugsCaught;
    window.game.state.optimized = this.optimized;
    window.game.state.cpuStatus = this.cpu.status;
    window.game.state.player = {
      level: this.level.id,
      score: this.save.score,
      bugsCaught: this.save.bugsCaught,
    };
  }

  private tick(dt: number): void {
    // 1. CPU auto-stepping
    if (this.isAutoStepping && this.screen === 'playing') {
      this.stepAccum += dt;
      if (this.stepAccum >= this.stepInterval) {
        this.stepAccum -= this.stepInterval;
        this.executeOneStep(true);
      }
    }

    // 2. Optimize cycle/fetch drop animation
    if (this.optAnimActive) {
      this.optAnimElapsed += dt;
      const t = Math.min(1, this.optAnimElapsed / 0.75);
      const ease = 1 - Math.pow(1 - t, 3);
      this.displayedCycles = Math.round(
        this.optAnimFromCycles + (this.optAnimToCycles - this.optAnimFromCycles) * ease,
      );
      this.displayedFetches = Math.round(
        this.optAnimFromFetches + (this.optAnimToFetches - this.optAnimFromFetches) * ease,
      );
      this.updateHudCounters();
      if (t >= 1) {
        this.optAnimActive = false;
      }
    }

    // 3. Canvas background & bridge wires
    this.updateCanvasWires();
    this.canvasRenderer.update(dt);
    this.canvasRenderer.render();
  }

  private updateCanvasWires(): void {
    if (this.screen !== 'playing') {
      this.canvasRenderer.setWires([], null, null);
      return;
    }
    const program = this.getProgram();
    const wires: BridgeWire[] = [];
    const activePc = this.cpu.status === 'running' || this.cpu.status === 'idle' ? this.cpu.pc : null;
    for (const r of program) {
      if (r.isHiddenSlot || r.def.hlLine === undefined) continue;
      const isBug = Boolean(r.def.uninitBug && !this.caughtBugs.has(r.def.uninitBug.id));
      wires.push({
        hlLine: r.def.hlLine,
        asmIndex: r.index,
        active: activePc === r.index && this.cpu.status === 'running',
        eliminated: r.isEliminated,
        isBug,
        family: getOpcodeFamily(r.op),
      });
    }
    this.canvasRenderer.setWires(wires, this.selectedHlLine, activePc);
  }

  private setupGlobalListeners(): void {
    // Keyboard shortcuts (Escape closes modals; Space/Enter starts from title or steps/runs; Arrows navigate)
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.glossaryOpen) {
          this.glossaryOpen = false;
          this.renderOverlays();
        } else if (this.wizardOpen) {
          this.closeWizard();
        } else if (this.timeoutModalOpen) {
          this.timeoutModalOpen = false;
          this.renderOverlays();
        }
        return;
      }

      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startFromTitle(0);
        return;
      }

      if (this.screen === 'playing' && !this.wizardOpen && !this.glossaryOpen && !this.timeoutModalOpen) {
        if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S' || e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          const maxLine = this.level.hlCode.length - 1;
          this.selectedHlLine = this.selectedHlLine === null ? 1 : (this.selectedHlLine + 1) % (maxLine + 1);
          this.renderLeftPane();
          this.renderRightPane();
        } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          const maxLine = this.level.hlCode.length - 1;
          this.selectedHlLine = this.selectedHlLine === null ? 1 : (this.selectedHlLine - 1 + (maxLine + 1)) % (maxLine + 1);
          this.renderLeftPane();
          this.renderRightPane();
        } else if (e.key === ' ') {
          e.preventDefault();
          this.stepOnceManual();
        }
      }
    });
  }

  public startFromTitle(levelIdx: number): void {
    this.sound.initAndUnlock();
    this.sound.playClick();
    this.screen = 'playing';
    // Level 1 uses the non-blocking interactive tutorial bar immediately on start;
    // Levels 2-5 automatically pop their new-concept explanation wizard.
    this.loadLevel(levelIdx, levelIdx > 0);
  }

  public loadLevel(idx: number, autoShowWizard = true): void {
    this.currentLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    this.placedBlocks = {};
    this.selectedTrayBlockId = null;
    this.caughtBugs.clear();
    this.optimized = false;
    this.levelVerified = false;
    this.isAutoStepping = false;
    this.stepAccum = 0;
    this.visitedCounts.clear();
    this.selectedHlLine = null;
    this.victoryBanner = null;
    this.toastBanner = null;
    this.timeoutModalOpen = false;
    this.tutorialStepIdx = 0;
    this.tutorialDismissed = false;
    this.optAnimActive = false;

    this.cpu = createInitialCpuState(this.level.tests[0].initialMemory);
    this.displayedCycles = 0;
    this.displayedFetches = 0;

    if (autoShowWizard && !this.save.seenWizards.includes(this.level.id)) {
      this.wizardOpen = true;
      this.wizardSlideIdx = 0;
    } else {
      this.wizardOpen = false;
    }

    this.syncWindowHandle();
    this.renderAll();
  }

  private closeWizard(): void {
    this.sound.playClick();
    this.wizardOpen = false;
    if (!this.save.seenWizards.includes(this.level.id)) {
      this.save.seenWizards.push(this.level.id);
      this.persistSave();
    }
    this.renderOverlays();
    this.renderTutorial();
  }

  private placeBlockInSlot(slotId: string, blockId: string): void {
    const block = this.level.tray.find((b) => b.id === blockId);
    if (!block) return;

    this.sound.initAndUnlock();
    this.sound.playSnap();

    // Remove this block from any other slot first
    for (const key of Object.keys(this.placedBlocks)) {
      if (this.placedBlocks[key]?.id === block.id) {
        this.placedBlocks[key] = null;
      }
    }
    this.placedBlocks[slotId] = block;
    this.selectedTrayBlockId = null;
    this.resetExecutionOnly();

    // Check tutorial auto-advance
    const tut = this.level.tutorial?.[this.tutorialStepIdx];
    if (tut) {
      if (tut.advanceOn === 'place_slot_0' && slotId === 'slot_0' && block.op === 'LOAD_A') {
        this.tutorialStepIdx = Math.min(this.level.tutorial!.length - 1, this.tutorialStepIdx + 1);
      } else if (tut.advanceOn === 'place_slot_1' && slotId === 'slot_1' && block.op === 'STORE') {
        this.tutorialStepIdx = Math.min(this.level.tutorial!.length - 1, this.tutorialStepIdx + 1);
      }
    }

    // Visual spark at slot
    const slotEl = document.querySelector<HTMLElement>(`[data-slot-id="${slotId}"]`);
    if (slotEl) {
      const r = slotEl.getBoundingClientRect();
      this.canvasRenderer.spawnBurst(r.left + r.width / 2, r.top + r.height / 2, '#38bdf8', 12);
    }

    this.renderWorkspace();
    this.renderTutorial();
  }

  private clearSlot(slotId: string): void {
    if (!this.placedBlocks[slotId]) return;
    this.sound.playClick();
    this.placedBlocks[slotId] = null;
    this.resetExecutionOnly();
    this.renderWorkspace();
  }

  private flagUninitializedBug(bugId: string, anchorEl: HTMLElement | null): void {
    const inst = this.level.instructions.find((i) => i.uninitBug?.id === bugId);
    if (!inst || !inst.uninitBug) return;
    if (this.caughtBugs.has(bugId)) return;

    this.sound.initAndUnlock();
    this.sound.playCoin();
    this.caughtBugs.add(bugId);
    this.save.bugsCaught += 1;
    this.save.score += 150;
    this.persistSave();
    this.resetExecutionOnly();

    if (anchorEl) {
      const r = anchorEl.getBoundingClientRect();
      this.canvasRenderer.spawnBurst(r.left + r.width / 2, r.top + r.height / 2, '#34d399', 26);
    }

    this.toastBanner = {
      kind: 'bug',
      badge: '✓ BUG CAUGHT • +150 PTS',
      title: inst.uninitBug.tooltipTitle,
      body: inst.uninitBug.tooltipBody,
      note: inst.uninitBug.memorySavedNote,
    };

    this.syncWindowHandle();
    this.renderAll();
  }

  private resetExecutionOnly(): void {
    this.isAutoStepping = false;
    this.stepAccum = 0;
    this.visitedCounts.clear();
    this.levelVerified = false;
    this.optimized = false;
    this.victoryBanner = null;
    this.timeoutModalOpen = false;
    this.optAnimActive = false;
    this.cpu = createInitialCpuState(this.level.tests[0].initialMemory);
    this.displayedCycles = 0;
    this.displayedFetches = 0;
    this.syncWindowHandle();
  }

  private runProgram(): void {
    this.sound.initAndUnlock();
    if (this.isAutoStepping) return;

    // Reset if already finished/errored
    if (this.cpu.status !== 'idle') {
      this.cpu = createInitialCpuState(this.level.tests[0].initialMemory);
      this.visitedCounts.clear();
      this.displayedCycles = 0;
      this.displayedFetches = 0;
    }

    this.timeoutModalOpen = false;
    this.toastBanner = null;
    this.isAutoStepping = true;
    this.stepAccum = this.stepInterval; // immediate first step
    this.renderHardware();
  }

  private stepOnceManual(): void {
    this.sound.initAndUnlock();
    this.isAutoStepping = false;
    if (this.cpu.status === 'halted' || this.cpu.status === 'error' || this.cpu.status === 'timeout') {
      this.cpu = createInitialCpuState(this.level.tests[0].initialMemory);
      this.visitedCounts.clear();
    }
    this.executeOneStep(false);
  }

  private executeOneStep(fromAuto: boolean): void {
    const program = this.getProgram();
    this.cpu = stepCpu(this.cpu, program, this.level.maxSteps, this.visitedCounts);
    this.displayedCycles = this.cpu.cycles;
    this.displayedFetches = this.cpu.fetches;

    if (this.cpu.status === 'running') {
      this.sound.playTick();
    } else if (this.cpu.status === 'timeout') {
      this.isAutoStepping = false;
      this.sound.playTimeout();
      this.timeoutModalOpen = true;
    } else if (this.cpu.status === 'error') {
      this.isAutoStepping = false;
      this.sound.playTimeout();
      this.toastBanner = {
        kind: 'err',
        badge: 'CPU HALTED • ERROR',
        title: 'Execution Stopped',
        body: this.cpu.errorMessage ?? 'Check your assembly pipeline.',
      };
    } else if (this.cpu.status === 'halted') {
      this.isAutoStepping = false;
      this.verifyAfterHalt();
    }

    this.syncWindowHandle();
    this.renderWorkspace();
    this.renderOverlays();
    if (!fromAuto) {
      this.renderTutorial();
    }
  }

  private verifyAfterHalt(): void {
    const program = this.getProgram();
    const res = runAllTests(this.level, program);

    if (!res.passed) {
      this.sound.playTimeout();
      this.toastBanner = {
        kind: 'err',
        badge: 'TEST MISMATCH',
        title: res.failedTestName ?? 'Output Did Not Match',
        body: res.mismatchDetail ?? 'Check your jump targets or opcodes and try again!',
      };
      return;
    }

    // Passed all tests!
    this.levelVerified = true;
    const isFirstClear = !this.save.completedLevels.includes(this.level.id);
    if (isFirstClear) {
      this.save.completedLevels.push(this.level.id);
      this.save.score += 200;
    }
    if (this.level.id + 1 > this.save.unlockedLevel && this.level.id < LEVELS.length) {
      this.save.unlockedLevel = this.level.id + 1;
    }
    this.persistSave();

    const hasPendingOpt = this.level.hasOptimization && !this.optimized;
    this.sound.playVictory();
    this.canvasRenderer.spawnBurst(window.innerWidth * 0.62, window.innerHeight * 0.42, '#34d399', 34);

    // Complete Level 1 tutorial
    if (this.level.tutorial) {
      this.tutorialDismissed = true;
    }

    const testSummary =
      this.level.tests.length > 1
        ? `All ${this.level.tests.length} hardware test cases passed!`
        : `${this.level.tests[0].name} verified in ${this.cpu.cycles} cycles (${this.cpu.fetches} memory fetches).`;

    this.victoryBanner = {
      title: hasPendingOpt ? 'Bridge Valid! Ready to Optimize!' : `Level ${this.level.id} Complete!`,
      detail: hasPendingOpt
        ? `${testSummary} Now click "⚡ Optimize!" to eliminate redundant memory fetches!`
        : testSummary,
      canOptimize: hasPendingOpt,
      isFinalLevel: this.level.id === LEVELS.length,
    };

    this.renderTopHud();
    this.renderTutorial();
  }

  private triggerOptimizationPass(): void {
    if (!this.level.hasOptimization || this.optimized || !this.levelVerified) return;

    this.sound.initAndUnlock();
    this.sound.playOptimize();
    setTimeout(() => this.sound.playCoin(), 240);

    const beforeCycles = this.cpu.cycles;
    const beforeFetches = this.cpu.fetches;

    this.optimized = true;
    const optProgram = this.getProgram();
    const res = runAllTests(this.level, optProgram);
    this.cpu = res.finalState;

    const afterCycles = this.cpu.cycles;
    const afterFetches = this.cpu.fetches;
    const cyclesSaved = Math.max(0, beforeCycles - afterCycles);
    const fetchesSaved = Math.max(0, beforeFetches - afterFetches);
    const pct = beforeCycles > 0 ? Math.round((cyclesSaved / beforeCycles) * 100) : 0;

    // Animate counters dropping smoothly
    this.optAnimActive = true;
    this.optAnimElapsed = 0;
    this.optAnimFromCycles = beforeCycles;
    this.optAnimToCycles = afterCycles;
    this.optAnimFromFetches = beforeFetches;
    this.optAnimToFetches = afterFetches;

    if (!this.save.optimizedLevels.includes(this.level.id)) {
      this.save.optimizedLevels.push(this.level.id);
      this.save.score += 250;
      this.save.fetchesSaved += fetchesSaved;
      this.persistSave();
    }

    const optLines = this.level.instructions.filter((i) => i.redundant);
    const reasons = optLines.map((i) => `• ${i.op} ${i.arg ?? ''}: ${i.redundant!.reason}`).join(' ');

    this.toastBanner = {
      kind: 'opt',
      badge: `⚡ OPTIMIZED • -${cyclesSaved} CYCLES (${pct}% FASTER)`,
      title: `Eliminated ${fetchesSaved} Redundant Memory Fetch${fetchesSaved === 1 ? '' : 'es'}!`,
      body: reasons,
      note: `CPU Cycles dropped ${beforeCycles} → ${afterCycles} and RAM Fetches dropped ${beforeFetches} → ${afterFetches}. +250 Bonus Points!`,
    };

    this.victoryBanner = {
      title:
        this.level.id === LEVELS.length
          ? 'All 5 Compiler Bridges Mastered!'
          : `Level ${this.level.id} Optimized & Complete!`,
      detail: `Final performance: ${afterCycles} cycles, ${afterFetches} RAM fetches (${pct}% faster!).`,
      canOptimize: false,
      isFinalLevel: this.level.id === LEVELS.length,
    };

    this.canvasRenderer.spawnBurst(window.innerWidth * 0.65, window.innerHeight * 0.35, '#f59e0b', 36);
    this.syncWindowHandle();
    this.renderAll();
  }

  // =========================================================================
  // DOM RENDERING
  // =========================================================================

  private renderAll(): void {
    const titleEl = document.getElementById('title-overlay')!;
    const appEl = document.getElementById('game-app')!;

    if (this.screen === 'title') {
      titleEl.classList.remove('hidden');
      appEl.classList.add('hidden');
      this.renderTitleScreen();
    } else {
      titleEl.classList.add('hidden');
      appEl.classList.remove('hidden');
      this.renderTopHud();
      this.renderWorkspace();
      this.renderTutorial();
    }
    this.renderOverlays();
  }

  private renderTitleScreen(): void {
    const continueBtn = document.getElementById('btn-continue');
    if (continueBtn) {
      if (this.save.unlockedLevel > 1) {
        continueBtn.classList.remove('hidden');
        continueBtn.textContent = `Continue Level ${this.save.unlockedLevel}`;
      } else {
        continueBtn.classList.add('hidden');
      }
    }

    const startBtn = document.getElementById('btn-start');
    if (startBtn && !startBtn.dataset.bound) {
      startBtn.dataset.bound = '1';
      startBtn.addEventListener('click', () => this.startFromTitle(0));
    }
    if (continueBtn && !continueBtn.dataset.bound) {
      continueBtn.dataset.bound = '1';
      continueBtn.addEventListener('click', () => this.startFromTitle(this.save.unlockedLevel - 1));
    }
  }

  private renderTopHud(): void {
    const pillsEl = document.getElementById('hud-levels');
    if (pillsEl) {
      pillsEl.innerHTML = LEVELS.map((lvl, idx) => {
        const active = idx === this.currentLevelIdx;
        const done = this.save.completedLevels.includes(lvl.id);
        const opt = this.save.optimizedLevels.includes(lvl.id);
        const unlocked = lvl.id <= this.save.unlockedLevel || done;
        const badge = opt ? '⚡' : done ? '✓' : unlocked ? '' : '🔒';
        return `<button class="lvl-pill ${active ? 'active' : ''} ${done ? 'done' : ''} ${!unlocked ? 'locked' : ''}" data-lvl-idx="${idx}" ${!unlocked ? 'disabled' : ''} title="${escapeHtml(lvl.title)}">L${lvl.id}${badge ? ` <span>${badge}</span>` : ''}</button>`;
      }).join('');

      pillsEl.querySelectorAll<HTMLButtonElement>('.lvl-pill:not(:disabled)').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.playClick();
          this.loadLevel(Number(btn.dataset.lvlIdx), true);
        });
      });
    }

    const titleEl = document.getElementById('hud-level-title');
    if (titleEl) {
      titleEl.textContent = `L${this.level.id}: ${this.level.subtitle}`;
    }

    this.updateHudCounters();

    const btnGloss = document.getElementById('btn-glossary');
    if (btnGloss && !btnGloss.dataset.bound) {
      btnGloss.dataset.bound = '1';
      btnGloss.addEventListener('click', () => {
        this.sound.initAndUnlock();
        this.sound.playClick();
        this.glossaryHighlightTerm = null;
        this.glossaryOpen = true;
        this.renderOverlays();
      });
    }

    const btnGuide = document.getElementById('btn-guide');
    if (btnGuide && !btnGuide.dataset.bound) {
      btnGuide.dataset.bound = '1';
      btnGuide.addEventListener('click', () => {
        this.sound.initAndUnlock();
        this.sound.playClick();
        this.wizardSlideIdx = 0;
        this.wizardOpen = true;
        this.renderOverlays();
      });
    }

    const btnMute = document.getElementById('btn-mute');
    if (btnMute) {
      btnMute.textContent = this.sound.isMuted() ? '🔇' : '🔊';
      if (!btnMute.dataset.bound) {
        btnMute.dataset.bound = '1';
        btnMute.addEventListener('click', () => {
          this.sound.initAndUnlock();
          const muted = this.sound.toggleMute();
          btnMute.textContent = muted ? '🔇' : '🔊';
        });
      }
    }
  }

  private updateHudCounters(): void {
    const scoreEl = document.getElementById('hud-score');
    if (scoreEl) scoreEl.textContent = String(this.save.score);
    const cycEl = document.getElementById('hud-cycles');
    if (cycEl) cycEl.textContent = String(this.displayedCycles);
    const fetchEl = document.getElementById('hud-fetches');
    if (fetchEl) fetchEl.textContent = String(this.displayedFetches);
  }

  private renderWorkspace(): void {
    this.updateHudCounters();
    this.renderLeftPane();
    this.renderRightPane();
    this.renderHardware();
    this.renderBanners();
  }

  private renderLeftPane(): void {
    const ctxEl = document.getElementById('hl-context');
    if (ctxEl) {
      ctxEl.innerHTML = `
        <div class="scenario-tag">REAL-WORLD SCENARIO</div>
        <div class="scenario-text">${escapeHtml(this.level.realWorldContext)}</div>
        <div class="objective-row"><strong>Goal:</strong> ${escapeHtml(this.level.objective)}</div>
      `;
    }

    const codeEl = document.getElementById('hl-code-list');
    if (codeEl) {
      const activeProg = this.getProgram();
      const runningLine =
        this.cpu.status === 'running' && activeProg[this.cpu.pc]
          ? activeProg[this.cpu.pc].def.hlLine
          : null;

      codeEl.innerHTML = this.level.hlCode
        .map((line, i) => {
          const isSelected = this.selectedHlLine === i;
          const isRunning = runningLine === i;
          return `
            <button type="button" class="hl-line ${isSelected ? 'selected' : ''} ${isRunning ? 'executing' : ''}" data-hl="${i}">
              <span class="hl-num">${line.lineNum}</span>
              <span class="hl-src" style="padding-left:${line.indent * 16}px">${highlightHlCode(line.text, line.kind)}</span>
            </button>
          `;
        })
        .join('');

      codeEl.querySelectorAll<HTMLButtonElement>('.hl-line').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.playClick();
          const idx = Number(btn.dataset.hl);
          this.selectedHlLine = this.selectedHlLine === idx ? null : idx;
          this.renderLeftPane();
          this.renderRightPane();
        });
      });
    }

    const hintEl = document.getElementById('hl-plain-hint');
    if (hintEl) {
      const idx = this.selectedHlLine ?? 1;
      const line = this.level.hlCode[idx] ?? this.level.hlCode[0];
      hintEl.innerHTML = `<span class="hint-label">Plain English (Line ${line.lineNum}):</span> ${escapeHtml(line.plainEnglish)}`;
    }

    // Opcode Tray
    const trayEl = document.getElementById('opcode-tray');
    if (trayEl) {
      const placedIds = new Set(
        Object.values(this.placedBlocks)
          .filter(Boolean)
          .map((b) => b!.id),
      );
      const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
      const trayNote = document.getElementById('tray-instruction');
      if (trayNote) {
        trayNote.textContent = isCoarse
          ? 'Tap a block below, then tap an empty Assembly Slot'
          : 'Drag or click a block, then click an Assembly Slot';
      }

      trayEl.innerHTML = this.level.tray
        .map((b) => {
          const used = placedIds.has(b.id);
          const selected = this.selectedTrayBlockId === b.id;
          const fam = getOpcodeFamily(b.op);
          return `
            <button type="button"
              class="tray-chip fam-${fam} ${used ? 'used' : ''} ${selected ? 'selected' : ''}"
              draggable="true"
              data-block-id="${b.id}"
              title="${escapeHtml(b.hint)}">
              <span class="chip-op">${escapeHtml(b.op)}</span>
              ${b.arg ? `<span class="chip-arg">${escapeHtml(b.arg)}</span>` : ''}
              <span class="chip-hint">${escapeHtml(b.hint)}</span>
            </button>
          `;
        })
        .join('');

      trayEl.querySelectorAll<HTMLButtonElement>('.tray-chip').forEach((chip) => {
        const blockId = chip.dataset.blockId!;
        chip.addEventListener('click', () => {
          this.sound.initAndUnlock();
          this.sound.playClick();
          this.selectedTrayBlockId = this.selectedTrayBlockId === blockId ? null : blockId;
          this.renderLeftPane();
          this.renderRightPane();
        });
        chip.addEventListener('dragstart', (e) => {
          this.selectedTrayBlockId = blockId;
          e.dataTransfer?.setData('text/plain', blockId);
        });
      });
    }
  }

  private renderRightPane(): void {
    const listEl = document.getElementById('asm-list');
    if (!listEl) return;

    const program = this.getProgram();
    const isLoopError = this.cpu.status === 'timeout';
    const loopSet = new Set(this.cpu.loopLines ?? []);

    listEl.innerHTML = program
      .map((r) => {
        if (r.isHiddenSlot) return '';

        const addr = String(r.index).padStart(2, '0');
        const fam = getOpcodeFamily(r.op);
        const isCurrentPc =
          (this.cpu.status === 'running' || this.cpu.status === 'idle') && this.cpu.pc === r.index;
        const isHlLinked =
          this.selectedHlLine !== null && r.def.hlLine === this.selectedHlLine;
        const isErrorLine = this.cpu.errorLine === r.index && this.cpu.status === 'error';
        const isLoopLine = isLoopError && loopSet.has(r.index);

        const bugDef = r.def.uninitBug;
        const hasUncaughtBug = Boolean(bugDef && !this.caughtBugs.has(bugDef.id));
        const hasCaughtBug = Boolean(bugDef && this.caughtBugs.has(bugDef.id));

        const opDesc = r.op ? OPCODE_DESCRIPTIONS[r.op] ?? '' : 'Empty compiler bridge slot';

        if (r.def.isSlot && r.def.slotId) {
          const slotId = r.def.slotId;
          const canDropHere = Boolean(this.selectedTrayBlockId);
          return `
            <div class="asm-row asm-slot ${r.isEmptySlot ? 'empty' : `filled fam-${fam}`} ${canDropHere ? 'drop-ready' : ''} ${isCurrentPc ? 'pc-active' : ''} ${isHlLinked ? 'hl-linked' : ''} ${isErrorLine ? 'row-err' : ''} ${isLoopLine ? 'row-loop' : ''}"
                 data-idx="${r.index}" data-slot-id="${slotId}" title="${escapeHtml(opDesc)}">
              <span class="asm-addr">${addr}</span>
              <span class="asm-pc-arrow">${isCurrentPc ? '▶' : ''}</span>
              <div class="asm-body">
                ${
                  r.isEmptySlot
                    ? `<span class="slot-placeholder">${canDropHere ? '⬇ Tap to snap block here' : '[ Empty Bridge Slot ]'}</span>`
                    : `<span class="asm-op">${escapeHtml(r.op!)}</span>${r.arg ? `<span class="asm-arg">${escapeHtml(r.arg)}</span>` : ''}`
                }
              </div>
              ${!r.isEmptySlot ? `<button type="button" class="slot-clear" data-clear-slot="${slotId}" title="Remove block">✕</button>` : `<span class="slot-badge">SLOT</span>`}
            </div>
          `;
        }

        return `
          <div class="asm-row fam-${fam} ${isCurrentPc ? 'pc-active' : ''} ${isHlLinked ? 'hl-linked' : ''} ${r.isEliminated ? 'eliminated' : ''} ${hasUncaughtBug ? 'has-bug' : ''} ${isErrorLine ? 'row-err' : ''} ${isLoopLine ? 'row-loop' : ''}"
               data-idx="${r.index}" title="${escapeHtml(opDesc)}">
            <span class="asm-addr">${addr}</span>
            <span class="asm-pc-arrow">${isCurrentPc ? '▶' : ''}</span>
            <div class="asm-body">
              <span class="asm-op">${escapeHtml(r.op ?? '')}</span>
              ${r.arg ? `<span class="asm-arg">${escapeHtml(r.arg)}</span>` : ''}
            </div>
            <div class="asm-tags">
              ${
                hasUncaughtBug
                  ? `<button type="button" class="bug-flag-btn" data-bug-id="${bugDef!.id}">🐞 Flag Bug</button>`
                  : ''
              }
              ${
                hasCaughtBug
                  ? `<span class="badge-caught">✓ BUG FIXED</span>`
                  : ''
              }
              ${
                r.isEliminated && r.def.redundant
                  ? `<span class="badge-opt">⚡ SAVED -${r.def.redundant.cyclesSavedPerExec} CYC</span>`
                  : r.def.redundant && this.levelVerified && !this.optimized
                    ? `<span class="badge-redundant">REDUNDANT FETCH</span>`
                    : ''
              }
            </div>
          </div>
        `;
      })
      .join('');

    // Wire up slot click + drag-and-drop
    listEl.querySelectorAll<HTMLElement>('.asm-slot').forEach((slotEl) => {
      const slotId = slotEl.dataset.slotId!;
      slotEl.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('.slot-clear')) return;
        if (this.selectedTrayBlockId) {
          this.placeBlockInSlot(slotId, this.selectedTrayBlockId);
        } else if (this.placedBlocks[slotId]) {
          this.clearSlot(slotId);
        }
      });
      slotEl.addEventListener('dragover', (e) => {
        e.preventDefault();
        slotEl.classList.add('drag-over');
      });
      slotEl.addEventListener('dragleave', () => {
        slotEl.classList.remove('drag-over');
      });
      slotEl.addEventListener('drop', (e) => {
        e.preventDefault();
        slotEl.classList.remove('drag-over');
        const blockId = e.dataTransfer?.getData('text/plain') || this.selectedTrayBlockId;
        if (blockId) this.placeBlockInSlot(slotId, blockId);
      });
    });

    listEl.querySelectorAll<HTMLButtonElement>('.slot-clear').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.clearSlot(btn.dataset.clearSlot!);
      });
    });

    listEl.querySelectorAll<HTMLButtonElement>('.bug-flag-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.flagUninitializedBug(btn.dataset.bugId!, btn);
      });
    });
  }

  private renderHardware(): void {
    const regEl = document.getElementById('hw-registers');
    if (regEl) {
      const fmtReg = (v: number | null) =>
        v === null ? `<span class="uninit-val">??? UNINIT</span>` : `<span class="reg-num">${v}</span>`;

      regEl.innerHTML = `
        <div class="reg-card ${this.cpu.lastTouchedReg === 'A' ? 'flash' : ''} ${this.cpu.regA === null ? 'is-uninit' : ''}">
          <span class="reg-label">REG A</span>
          ${fmtReg(this.cpu.regA)}
        </div>
        <div class="reg-card ${this.cpu.lastTouchedReg === 'B' ? 'flash' : ''} ${this.cpu.regB === null ? 'is-uninit' : ''}">
          <span class="reg-label">REG B</span>
          ${fmtReg(this.cpu.regB)}
        </div>
        <div class="reg-card ${this.cpu.lastTouchedReg === 'PC' ? 'flash' : ''}">
          <span class="reg-label">PC</span>
          <span class="reg-num">${String(this.cpu.pc).padStart(2, '0')}</span>
        </div>
        <div class="reg-card flags-card">
          <span class="reg-label">FLAGS</span>
          <div class="flag-pills">
            <span class="flag-pill ${this.cpu.flagZero ? 'on' : ''}">Z:${this.cpu.flagZero ? '1' : '0'}</span>
            <span class="flag-pill ${this.cpu.flagNeg ? 'on' : ''}">N:${this.cpu.flagNeg ? '1' : '0'}</span>
          </div>
        </div>
      `;
    }

    const memEl = document.getElementById('hw-memory');
    if (memEl) {
      const entries = Object.entries(this.cpu.memory);
      const expected = this.level.tests[0].expectedMemory;
      memEl.innerHTML = entries
        .map(([k, v]) => {
          const isTarget = Object.prototype.hasOwnProperty.call(expected, k);
          const matched = isTarget && this.cpu.status === 'halted' && v === expected[k];
          const touched = this.cpu.lastTouchedMem === k;
          return `
            <div class="mem-cell ${touched ? 'flash' : ''} ${matched ? 'matched' : ''}">
              <span class="mem-key">[${escapeHtml(k)}]</span>
              <span class="mem-val">${v}</span>
              ${isTarget ? `<span class="mem-exp">goal: ${expected[k]}</span>` : ''}
            </div>
          `;
        })
        .join('');
    }

    // Bind execution buttons
    const btnRun = document.getElementById('btn-run') as HTMLButtonElement | null;
    const btnStep = document.getElementById('btn-step') as HTMLButtonElement | null;
    const btnReset = document.getElementById('btn-reset') as HTMLButtonElement | null;
    const btnOpt = document.getElementById('btn-optimize') as HTMLButtonElement | null;

    if (btnRun) {
      btnRun.disabled = this.isAutoStepping;
      btnRun.textContent = this.isAutoStepping ? '⏳ Running...' : '▶ Run';
      if (!btnRun.dataset.bound) {
        btnRun.dataset.bound = '1';
        btnRun.addEventListener('click', () => this.runProgram());
      }
    }

    if (btnStep) {
      btnStep.disabled = this.isAutoStepping;
      if (!btnStep.dataset.bound) {
        btnStep.dataset.bound = '1';
        btnStep.addEventListener('click', () => this.stepOnceManual());
      }
    }

    if (btnReset) {
      if (!btnReset.dataset.bound) {
        btnReset.dataset.bound = '1';
        btnReset.addEventListener('click', () => {
          this.sound.playClick();
          this.resetExecutionOnly();
          this.toastBanner = null;
          this.renderWorkspace();
        });
      }
    }

    if (btnOpt) {
      const showOpt = this.level.hasOptimization && this.levelVerified && !this.optimized;
      btnOpt.classList.toggle('hidden', !showOpt);
      if (!btnOpt.dataset.bound) {
        btnOpt.dataset.bound = '1';
        btnOpt.addEventListener('click', () => this.triggerOptimizationPass());
      }
    }
  }

  private renderBanners(): void {
    const slot = document.getElementById('feedback-slot');
    if (!slot) return;

    const parts: string[] = [];

    if (this.toastBanner) {
      parts.push(`
        <div class="toast-card toast-${this.toastBanner.kind}">
          <div class="toast-head">
            <span class="toast-badge">${escapeHtml(this.toastBanner.badge)}</span>
            <button type="button" class="toast-close" id="btn-close-toast">✕</button>
          </div>
          <div class="toast-title">${escapeHtml(this.toastBanner.title)}</div>
          <div class="toast-body">${escapeHtml(this.toastBanner.body)}</div>
          ${this.toastBanner.note ? `<div class="toast-note">${escapeHtml(this.toastBanner.note)}</div>` : ''}
        </div>
      `);
    }

    if (this.victoryBanner) {
      parts.push(`
        <div class="victory-bar">
          <div class="victory-text">
            <div class="victory-title">✓ ${escapeHtml(this.victoryBanner.title)}</div>
            <div class="victory-detail">${escapeHtml(this.victoryBanner.detail)}</div>
          </div>
          <div class="victory-actions">
            ${
              this.victoryBanner.canOptimize
                ? `<button type="button" class="btn-opt-cta" id="btn-vic-opt">⚡ Optimize!</button>`
                : ''
            }
            ${
              !this.victoryBanner.isFinalLevel
                ? `<button type="button" class="btn-next-lvl" id="btn-next-level">Next Level →</button>`
                : `<button type="button" class="btn-next-lvl" id="btn-replay-all">Play Again ↺</button>`
            }
          </div>
        </div>
      `);
    }

    slot.innerHTML = parts.join('');

    document.getElementById('btn-close-toast')?.addEventListener('click', () => {
      this.toastBanner = null;
      this.renderBanners();
    });
    document.getElementById('btn-vic-opt')?.addEventListener('click', () => {
      this.triggerOptimizationPass();
    });
    document.getElementById('btn-next-level')?.addEventListener('click', () => {
      this.sound.playClick();
      this.loadLevel(this.currentLevelIdx + 1, true);
    });
    document.getElementById('btn-replay-all')?.addEventListener('click', () => {
      this.sound.playClick();
      this.loadLevel(0, false);
    });
  }

  private renderTutorial(): void {
    const bar = document.getElementById('tutorial-bar');
    if (!bar) return;

    // Clear previous pulse highlight
    document.querySelectorAll('.tut-pulse').forEach((el) => el.classList.remove('tut-pulse'));

    const steps = this.level.tutorial;
    if (
      this.screen !== 'playing' ||
      !steps ||
      this.tutorialDismissed ||
      this.wizardOpen ||
      this.levelVerified
    ) {
      bar.classList.add('hidden');
      return;
    }

    const step = steps[this.tutorialStepIdx];
    if (!step) {
      bar.classList.add('hidden');
      return;
    }

    bar.classList.remove('hidden');
    bar.innerHTML = `
      <span class="tut-badge">TUTORIAL ${this.tutorialStepIdx + 1}/${steps.length}</span>
      <div class="tut-copy">
        <strong>${escapeHtml(step.title)}:</strong> ${escapeHtml(step.body)}
      </div>
      <button type="button" class="tut-skip" id="btn-skip-tut">Hide</button>
    `;

    document.getElementById('btn-skip-tut')?.addEventListener('click', () => {
      this.tutorialDismissed = true;
      this.renderTutorial();
    });

    const target = document.querySelector<HTMLElement>(step.targetSelector);
    if (target) {
      target.classList.add('tut-pulse');
    }
  }

  private renderOverlays(): void {
    // 1. Concept Wizard Modal
    const wizEl = document.getElementById('wizard-modal');
    if (wizEl) {
      if (this.wizardOpen && this.screen === 'playing') {
        const slides = this.level.wizard;
        const slide = slides[this.wizardSlideIdx] ?? slides[0];
        const isLast = this.wizardSlideIdx >= slides.length - 1;
        wizEl.classList.remove('hidden');
        wizEl.innerHTML = `
          <div class="modal-card wizard-card">
            <div class="modal-badge">${escapeHtml(slide.badge)}</div>
            <h2 class="modal-title">${escapeHtml(slide.title)}</h2>
            <p class="modal-body">${escapeHtml(slide.body)}</p>
            <div class="analogy-box">
              <span class="analogy-label">Everyday Analogy:</span>
              ${escapeHtml(slide.analogy)}
            </div>
            <div class="modal-footer">
              ${
                slide.vocabTerm
                  ? `<button type="button" class="btn-vocab-link" id="btn-wiz-vocab">📖 Define "${escapeHtml(slide.vocabTerm)}"</button>`
                  : '<span></span>'
              }
              <button type="button" class="btn-primary" id="btn-wiz-next">${isLast ? 'Got It! Let’s Build' : 'Next →'}</button>
            </div>
          </div>
        `;
        document.getElementById('btn-wiz-next')?.addEventListener('click', () => {
          if (isLast) {
            this.closeWizard();
          } else {
            this.sound.playClick();
            this.wizardSlideIdx += 1;
            this.renderOverlays();
          }
        });
        document.getElementById('btn-wiz-vocab')?.addEventListener('click', () => {
          this.sound.playClick();
          this.glossaryHighlightTerm = slide.vocabTerm ?? null;
          this.glossaryOpen = true;
          this.renderOverlays();
        });
      } else {
        wizEl.classList.add('hidden');
      }
    }

    // 2. Infinite Loop Timeout Warning Modal
    const toEl = document.getElementById('timeout-modal');
    if (toEl) {
      if (this.timeoutModalOpen) {
        toEl.classList.remove('hidden');
        toEl.innerHTML = `
          <div class="modal-card timeout-card">
            <div class="modal-badge danger">⏱ WATCHDOG TIMEOUT WARNING</div>
            <h2 class="modal-title">Infinite Loop Detected — Execution Frozen!</h2>
            <p class="modal-body">
              Your program ran for <strong>${this.level.maxSteps} steps</strong> without reaching <code>HALT</code>.
              Our hardware watchdog froze the CPU safely before it could hang or crash!
            </p>
            <div class="analogy-box danger-box">
              <span class="analogy-label">Why did this happen?</span>
              A <code>JUMP</code> instruction kept sending the Program Counter backward before the exit condition (<code>JUMP_ZERO</code>) could break out of the loop. Check the red highlighted lines and swap your jump target!
            </div>
            <div class="modal-footer">
              <button type="button" class="btn-vocab-link" id="btn-to-vocab">📖 What is an Infinite Loop?</button>
              <button type="button" class="btn-primary" id="btn-to-fix">↺ Reset & Fix Jump</button>
            </div>
          </div>
        `;
        document.getElementById('btn-to-fix')?.addEventListener('click', () => {
          this.sound.playClick();
          this.timeoutModalOpen = false;
          this.resetExecutionOnly();
          this.renderWorkspace();
          this.renderOverlays();
        });
        document.getElementById('btn-to-vocab')?.addEventListener('click', () => {
          this.sound.playClick();
          this.glossaryHighlightTerm = 'Infinite Loop';
          this.glossaryOpen = true;
          this.renderOverlays();
        });
      } else {
        toEl.classList.add('hidden');
      }
    }

    // 3. Accessible K-12 Glossary Modal
    const glEl = document.getElementById('glossary-modal');
    if (glEl) {
      if (this.glossaryOpen) {
        glEl.classList.remove('hidden');
        glEl.innerHTML = `
          <div class="modal-card glossary-card">
            <div class="glossary-head">
              <div>
                <div class="modal-badge">K–12 QUICK REFERENCE</div>
                <h2 class="modal-title">Silicon & Compiler Glossary</h2>
              </div>
              <button type="button" class="btn-close-modal" id="btn-close-glossary">✕</button>
            </div>
            <div class="glossary-list">
              ${GLOSSARY.map((g) => {
                const hi =
                  this.glossaryHighlightTerm &&
                  g.term.toLowerCase() === this.glossaryHighlightTerm.toLowerCase();
                return `
                  <div class="glossary-item ${hi ? 'highlighted' : ''}">
                    <div class="gl-item-top">
                      <strong class="gl-term">${escapeHtml(g.term)}</strong>
                      <span class="gl-cat">${escapeHtml(g.category)}</span>
                    </div>
                    <p class="gl-def">${escapeHtml(g.shortDef)}</p>
                    <p class="gl-analogy">💡 ${escapeHtml(g.analogy)}</p>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
        document.getElementById('btn-close-glossary')?.addEventListener('click', () => {
          this.sound.playClick();
          this.glossaryOpen = false;
          this.renderOverlays();
        });
      } else {
        glEl.classList.add('hidden');
      }
    }
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.unsubscribeAutoSave?.();
    this.canvasRenderer.dispose();
    this.sound.dispose();
  }
}
