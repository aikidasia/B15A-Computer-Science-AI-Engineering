import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { StudioAudio } from './audio';
import { CONCEPTS } from './concepts';
import { LEVELS, cloneLevelWidgets } from './levels';
import { StudioRenderer } from './renderer';
import { evaluateAndPlanSimulation } from './simulation';
import {
  HeatmapPoint,
  LevelDef,
  Particle,
  RippleEffect,
  SaveData,
  SimPlan,
  ToolId,
  Widget,
} from './types';

const TOOL_META: Record<ToolId, { label: string; icon: string; tip: string }> = {
  move: { label: 'Move', icon: '✥', tip: 'Drag elements to fix Visual Hierarchy' },
  resize: { label: 'Size +', icon: '⤢', tip: "Enlarge buttons (Fitts's Law)" },
  contrast: { label: 'Contrast', icon: '◐', tip: 'Apply Colorblind-Safe High Contrast' },
  declutter: { label: 'Declutter', icon: '✦', tip: 'Remove distractions (Cognitive Load)' },
  feedback: { label: 'Feedback', icon: '⚡', tip: 'Add click ripples & red error alerts' },
  affordance: { label: 'Affordance', icon: '🚪', tip: 'Fix Norman Doors & cryptic icons' },
  tab: { label: 'Tab Flow', icon: '⇥', tip: 'Wire Keyboard Tab order (1 → 2 → 3)' },
};

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highestLevelUnlocked: 1,
  completedLevels: [],
  bestReductions: {},
  seenConcepts: [],
  totalScore: 0,
};

class UXStudioGame {
  private canvas: HTMLCanvasElement;
  private renderer: StudioRenderer;
  private audio: StudioAudio;
  private save: SaveData = structuredClone(DEFAULT_SAVE);

  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private levelIndex = 0;
  private level: LevelDef = LEVELS[0];
  private widgets: Widget[] = cloneLevelWidgets(LEVELS[0]);
  private activeTool: ToolId = 'move';
  private colorblindLens = false;
  private paused = false;

  // Tutorial state (Level 1)
  private tutorialStep = 0;
  private hasRunInitialTest = false;

  // Pointer & Drag state
  private hoveredWidgetId: string | null = null;
  private selectedWidgetId: string | null = null;
  private draggingWidgetId: string | null = null;
  private dragOffsetCol = 0;
  private dragOffsetRow = 0;
  private dragCol = 0;
  private dragRow = 0;
  private pointerIsCoarse = false;

  // Simulation playback state
  private simRunning = false;
  private simActive = false;
  private simElapsed = 0;
  private simPlan: SimPlan | null = null;
  private simEventIndex = 0;
  private simCursorX = 6;
  private simCursorY = 2;
  private simThought = '';
  private currentTimeDisplay = 18.4;
  private currentReductionPct = 0;
  private tabCounter = 1;

  // Visual effects
  private heatmap: HeatmapPoint[] = [];
  private ripples: RippleEffect[] = [];
  private particles: Particle[] = [];
  private clock = 0;
  private lastRafTime = 0;

  // DOM refs
  private uiLayer!: HTMLElement;
  private titleOverlay!: HTMLElement;
  private modalOverlay!: HTMLElement;
  private modalContent!: HTMLElement;
  private toolBar!: HTMLElement;
  private btnRunTest!: HTMLButtonElement;
  private btnCbLens!: HTMLButtonElement;
  private btnMute!: HTMLButtonElement;
  private mentorBanner!: HTMLElement;
  private mentorTag!: HTMLElement;
  private mentorMsg!: HTMLElement;
  private hudLevelBadge!: HTMLElement;
  private hudLevelTitle!: HTMLElement;
  private hudBaseline!: HTMLElement;
  private hudCurrent!: HTMLElement;
  private hudReduction!: HTMLElement;
  private hudGoalBar!: HTMLElement;

  constructor() {
    this.canvas = document.getElementById('studio-canvas') as HTMLCanvasElement;
    this.renderer = new StudioRenderer(this.canvas);
    this.audio = new StudioAudio();
    this.pointerIsCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.bindDOM();
    this.bindEvents();
    this.exposeWindowGame();
    this.initAsync();
  }

  private bindDOM(): void {
    this.uiLayer = document.getElementById('ui-layer')!;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.modalOverlay = document.getElementById('modal-overlay')!;
    this.modalContent = document.getElementById('modal-content')!;
    this.toolBar = document.getElementById('tool-bar')!;
    this.btnRunTest = document.getElementById('btn-run-test') as HTMLButtonElement;
    this.btnCbLens = document.getElementById('btn-cb-lens') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.mentorBanner = document.getElementById('mentor-banner')!;
    this.mentorTag = document.getElementById('mentor-tag')!;
    this.mentorMsg = document.getElementById('mentor-msg')!;
    this.hudLevelBadge = document.getElementById('hud-level-badge')!;
    this.hudLevelTitle = document.getElementById('hud-level-title')!;
    this.hudBaseline = document.getElementById('hud-baseline')!;
    this.hudCurrent = document.getElementById('hud-current')!;
    this.hudReduction = document.getElementById('hud-reduction')!;
    this.hudGoalBar = document.getElementById('hud-goal-bar')!;
  }

  private async initAsync(): Promise<void> {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    this.renderer.resize(this.level.gridCols, this.level.gridRows);

    const loaded = await loadState<SaveData>('ux_studio_save', DEFAULT_SAVE);
    if (loaded && typeof loaded === 'object') {
      this.save = {
        ...structuredClone(DEFAULT_SAVE),
        ...loaded,
        completedLevels: Array.isArray(loaded.completedLevels) ? loaded.completedLevels : [],
        seenConcepts: Array.isArray(loaded.seenConcepts) ? loaded.seenConcepts : [],
        bestReductions: loaded.bestReductions && typeof loaded.bestReductions === 'object' ? loaded.bestReductions : {},
        totalScore: Number.isFinite(loaded.totalScore) ? loaded.totalScore : 0,
      };
    }

    registerAutoSave(() => ({ ux_studio_save: this.save }), { intervalMs: 12000 });
    this.updateMuteButton();

    this.lastRafTime = performance.now();
    requestAnimationFrame((now) => this.loop(now));
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.renderer.resize(this.level.gridCols, this.level.gridRows);
    });

    // Start Game button
    const startBtn = document.getElementById('btn-start-game')!;
    startBtn.addEventListener('click', () => {
      this.audio.unlockAndStart();
      this.audio.play('upgrade');
      this.startGame(0);
    });

    // Run User Test button
    this.btnRunTest.addEventListener('click', () => {
      this.audio.unlockAndStart();
      this.runSimulation();
    });

    // Colorblind Lens toggle
    this.btnCbLens.addEventListener('click', () => {
      this.audio.unlockAndStart();
      this.audio.play('click');
      this.colorblindLens = !this.colorblindLens;
      this.btnCbLens.classList.toggle('active', this.colorblindLens);
    });

    // Glossary button
    document.getElementById('btn-glossary')!.addEventListener('click', () => {
      this.audio.unlockAndStart();
      this.audio.play('click');
      this.showGlossaryModal();
    });

    // Reset level button
    document.getElementById('btn-reset')!.addEventListener('click', () => {
      this.audio.unlockAndStart();
      this.audio.play('declutter');
      this.loadLevel(this.levelIndex, false);
    });

    // Mute button
    this.btnMute.addEventListener('click', () => {
      this.audio.unlockAndStart();
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    // Canvas pointer interactions (unified mouse + touch)
    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', () => this.onPointerUp());

    // Keyboard shortcuts (Space to test, 1-7 for tools, Escape to close modal)
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.audio.unlockAndStart();
        this.startGame(0);
        return;
      }
      if (!this.modalOverlay.classList.contains('hidden')) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
          const btn = this.modalContent.querySelector('button');
          if (btn) btn.click();
        }
        return;
      }
      if (this.screen !== 'playing') return;

      if (e.key === ' ') {
        e.preventDefault();
        this.runSimulation();
      } else if (e.key >= '1' && e.key <= '7') {
        const idx = parseInt(e.key, 10) - 1;
        if (idx < this.level.tools.length) {
          this.selectTool(this.level.tools[idx]);
        }
      }
    });
  }

  private startGame(levelIdx: number): void {
    this.screen = 'playing';
    this.titleOverlay.classList.add('hidden');
    this.uiLayer.style.display = 'flex';
    this.loadLevel(levelIdx, true);
  }

  public loadLevel(levelIdx: number, showIntroConcept = true): void {
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
    this.level = LEVELS[this.levelIndex];
    this.widgets = cloneLevelWidgets(this.level);
    this.renderer.resize(this.level.gridCols, this.level.gridRows);

    this.activeTool = this.level.tools[0];
    this.simRunning = false;
    this.simActive = false;
    this.simPlan = null;
    this.heatmap = [];
    this.ripples = [];
    this.particles = [];
    this.draggingWidgetId = null;
    this.selectedWidgetId = null;
    this.colorblindLens = false;
    this.tabCounter = 1;
    this.tutorialStep = 0;
    this.hasRunInitialTest = false;

    this.currentTimeDisplay = this.level.baselineTime;
    this.currentReductionPct = 0;

    this.btnCbLens.style.display = this.level.supportsColorblindLens ? 'inline-flex' : 'none';
    this.btnCbLens.classList.remove('active');

    this.rebuildToolbar();
    this.updateHud();
    this.updateMentorBanner();
    this.syncWindowGame();
    requestAnimationFrame(() => {
      this.renderer.resize(this.level.gridCols, this.level.gridRows);
    });

    if (showIntroConcept && !this.save.seenConcepts.includes(this.level.introConcept)) {
      this.showConceptModal(this.level.introConcept);
    }
  }

  private rebuildToolbar(): void {
    this.toolBar.innerHTML = '';
    for (const toolId of this.level.tools) {
      const meta = TOOL_META[toolId];
      const btn = document.createElement('button');
      btn.className = 'tool-btn';
      btn.dataset.tool = toolId;
      btn.title = meta.tip;
      btn.innerHTML = `<span class="tool-icon">${meta.icon}</span><span>${meta.label}</span>`;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStart();
        this.selectTool(toolId);
      });
      this.toolBar.appendChild(btn);
    }
    this.highlightActiveTool();
  }

  public selectTool(tool: ToolId): void {
    if (!this.level.tools.includes(tool)) return;
    this.activeTool = tool;
    this.audio.play('click');
    this.highlightActiveTool();
    this.updateMentorBanner();
    this.syncWindowGame();
  }

  private highlightActiveTool(): void {
    const tut = this.getActiveTutorialStep();
    const btns = this.toolBar.querySelectorAll<HTMLButtonElement>('.tool-btn');
    btns.forEach((btn) => {
      const id = btn.dataset.tool as ToolId;
      btn.classList.toggle('selected', id === this.activeTool);
      btn.classList.toggle('pulse-guide', Boolean(tut && tut.highlightTool === id && id !== this.activeTool));
    });
    this.btnRunTest.classList.toggle(
      'pulse-guide',
      Boolean(tut && tut.highlightTool === 'run_test' && !this.simRunning)
    );
  }

  private getActiveTutorialStep() {
    if (!this.level.tutorialSteps) return null;
    if (this.tutorialStep >= this.level.tutorialSteps.length) return null;
    return this.level.tutorialSteps[this.tutorialStep];
  }

  private advanceTutorialIfReady(): void {
    if (!this.level.tutorialSteps) return;
    const steps = this.level.tutorialSteps;
    if (this.tutorialStep >= steps.length) return;

    const current = steps[this.tutorialStep];
    let done = false;

    if (current.id === 't_run_initial') {
      done = this.hasRunInitialTest;
    } else if (current.id === 't_declutter') {
      done = this.widgets.filter((w) => w.role === 'distraction' && !w.removed).length === 0;
    } else if (current.id === 't_move') {
      const pay = this.widgets.find((w) => w.id === 'l1_pay');
      const card = this.widgets.find((w) => w.id === 'l1_card');
      done = Boolean(pay && card && pay.row >= card.row + card.rowSpan);
    } else if (current.id === 't_resize') {
      const pay = this.widgets.find((w) => w.id === 'l1_pay');
      done = Boolean(pay && pay.colSpan * pay.rowSpan >= this.level.idealPrimaryMinArea);
    } else if (current.id === 't_contrast') {
      const pay = this.widgets.find((w) => w.id === 'l1_pay');
      done = Boolean(pay && pay.contrastMode === 'high');
    } else if (current.id === 't_feedback') {
      const pay = this.widgets.find((w) => w.id === 'l1_pay');
      const card = this.widgets.find((w) => w.id === 'l1_card');
      done = Boolean(pay?.feedbackEnabled && card?.feedbackEnabled);
    }

    if (done) {
      this.tutorialStep++;
      const next = this.getActiveTutorialStep();
      if (next?.conceptPopup && !this.save.seenConcepts.includes(next.conceptPopup)) {
        this.showConceptModal(next.conceptPopup);
      }
      this.highlightActiveTool();
      this.updateMentorBanner();
      this.syncWindowGame();
    }
  }

  private updateMentorBanner(): void {
    const tut = this.getActiveTutorialStep();
    if (tut) {
      this.mentorTag.textContent = tut.tag;
      this.mentorMsg.textContent = this.pointerIsCoarse && tut.touchMessage ? tut.touchMessage : tut.message;
      return;
    }

    // Dynamic helpful UX coaching based on current layout
    const plan = evaluateAndPlanSimulation(this.level, this.widgets);
    if (plan.diagnostics.length === 0) {
      this.mentorTag.textContent = 'READY TO VERIFY';
      this.mentorMsg.textContent = 'Awesome UX redesign! Press "Run User Test" to verify the 70%+ speed boost!';
      this.btnRunTest.classList.add('pulse-guide');
    } else {
      this.mentorTag.textContent = `UX STUDIO TIP • ${this.level.taskDescription.toUpperCase()}`;
      this.mentorMsg.textContent = plan.diagnostics[0];
      this.btnRunTest.classList.remove('pulse-guide');
    }
  }

  private updateHud(): void {
    this.hudLevelBadge.textContent = `LVL ${this.level.id}/${LEVELS.length}`;
    this.hudLevelTitle.textContent = this.level.title;
    this.hudBaseline.textContent = `${this.level.baselineTime.toFixed(1)}s`;
    this.hudCurrent.textContent = `${this.currentTimeDisplay.toFixed(1)}s`;

    if (this.simRunning) {
      this.hudReduction.textContent = 'LIVE';
      this.hudReduction.className = 'metric-val warn';
      this.hudCurrent.className = 'metric-val warn';
      const prog = this.simPlan ? Math.min(100, Math.round((this.simElapsed / Math.max(0.1, this.simPlan.totalTime)) * 100)) : 0;
      this.hudGoalBar.style.width = `${prog}%`;
      this.hudGoalBar.style.background = 'linear-gradient(90deg, #38bdf8, #f59e0b)';
    } else {
      const pct = this.currentReductionPct;
      this.hudReduction.textContent = `-${pct}%`;
      this.hudReduction.className = 'metric-val ' + (pct >= 70 ? 'good' : pct >= 35 ? 'warn' : 'bad');
      this.hudCurrent.className = 'metric-val ' + (pct >= 70 ? 'good' : pct >= 35 ? 'warn' : 'bad');
      this.hudGoalBar.style.width = `${Math.min(100, Math.round((pct / 70) * 100))}%`;
      this.hudGoalBar.style.background = 'linear-gradient(90deg, #f59e0b, #22c55e)';
    }

    this.btnRunTest.textContent = this.simRunning ? '⏳ Testing...' : '▶ Run User Test';
    this.btnRunTest.classList.toggle('running', this.simRunning);
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? '🔇 Muted' : '🔊 Sound';
  }

  // =========================================================================
  // POINTER & TOOL INTERACTIONS
  // =========================================================================
  private getWidgetAt(px: number, py: number): Widget | null {
    const g = this.renderer.pxToGrid(px, py);
    for (let i = this.widgets.length - 1; i >= 0; i--) {
      const w = this.widgets[i];
      if (w.removed) continue;
      if (g.col >= w.col && g.col <= w.col + w.colSpan && g.row >= w.row && g.row <= w.row + w.rowSpan) {
        return w;
      }
    }
    return null;
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.screen !== 'playing' || this.simRunning) return;
    if (!this.modalOverlay.classList.contains('hidden')) return;

    this.audio.unlockAndStart();
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const w = this.getWidgetAt(px, py);
    if (!w) {
      this.selectedWidgetId = null;
      return;
    }

    this.selectedWidgetId = w.id;

    if (this.activeTool === 'move') {
      if (w.movable) {
        const g = this.renderer.pxToGrid(px, py);
        this.draggingWidgetId = w.id;
        this.dragOffsetCol = g.col - w.col;
        this.dragOffsetRow = g.row - w.row;
        this.dragCol = w.col;
        this.dragRow = w.row;
        this.audio.play('click', 1.1);
      } else {
        this.audio.play('error', 1.2);
      }
      return;
    }

    this.applyToolToWidget(this.activeTool, w, px, py);
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.screen !== 'playing') return;
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (this.draggingWidgetId) {
      const w = this.widgets.find((item) => item.id === this.draggingWidgetId);
      if (!w) return;
      const g = this.renderer.pxToGrid(px, py);
      const rawCol = Math.round(g.col - this.dragOffsetCol);
      const rawRow = Math.round(g.row - this.dragOffsetRow);
      this.dragCol = Math.max(0, Math.min(this.level.gridCols - w.colSpan, rawCol));
      this.dragRow = Math.max(3, Math.min(this.level.gridRows - w.rowSpan, rawRow));
      return;
    }

    const hovered = this.getWidgetAt(px, py);
    this.hoveredWidgetId = hovered ? hovered.id : null;
    this.canvas.style.cursor = hovered ? (this.activeTool === 'move' && hovered.movable ? 'grab' : 'pointer') : 'default';
  }

  private onPointerUp(): void {
    if (!this.draggingWidgetId) return;
    const w = this.widgets.find((item) => item.id === this.draggingWidgetId);
    if (w) {
      w.col = this.dragCol;
      w.row = this.dragRow;
      this.audio.play('snap');
      const p = this.renderer.gridToPx(w.col + w.colSpan * 0.5, w.row + w.rowSpan * 0.5);
      this.spawnParticles(p.x, p.y, '#38bdf8', 8);
      this.advanceTutorialIfReady();
      this.updateMentorBanner();
    }
    this.draggingWidgetId = null;
  }

  private applyToolToWidget(tool: ToolId, w: Widget, px: number, py: number): void {
    let changed = false;

    if (tool === 'declutter') {
      if (w.role === 'distraction') {
        w.removed = true;
        changed = true;
        this.audio.play('declutter');
        this.spawnParticles(px, py, '#f59e0b', 18);
      } else {
        this.audio.play('error');
      }
    } else if (tool === 'resize') {
      if (w.resizable) {
        const targetCols = w.maxColSpan ?? 8;
        const targetRows = w.maxRowSpan ?? 2;
        if (w.colSpan < targetCols || w.rowSpan < targetRows) {
          w.colSpan = targetCols;
          w.rowSpan = targetRows;
          // Keep inside grid bounds cleanly
          if (w.col + w.colSpan > this.level.gridCols) {
            w.col = Math.max(1, this.level.gridCols - w.colSpan - 1);
          }
          if (w.row + w.rowSpan > this.level.gridRows) {
            w.row = this.level.gridRows - w.rowSpan;
          }
          changed = true;
          this.audio.play('upgrade');
          this.spawnParticles(px, py, '#38bdf8', 14);
        } else {
          this.audio.play('click');
        }
      } else {
        this.audio.play('error');
      }
    } else if (tool === 'contrast') {
      if (w.contrastMode !== 'high') {
        w.contrastMode = 'high';
        changed = true;
        this.audio.play('upgrade', 1.08);
        this.spawnParticles(px, py, '#22c55e', 14);
      } else {
        this.audio.play('click');
      }
    } else if (tool === 'feedback') {
      if (!w.feedbackEnabled) {
        w.feedbackEnabled = true;
        changed = true;
        this.audio.play('ripple');
        if (w.errorText) {
          w.errorPulseTimer = 1.6;
        } else {
          this.ripples.push({
            x: w.col + w.colSpan * 0.5,
            y: w.row + w.rowSpan * 0.5,
            progress: 0,
            color: '#38bdf8',
          });
        }
      } else {
        this.audio.play('click');
      }
    } else if (tool === 'affordance') {
      if (!w.affordanceFixed) {
        w.affordanceFixed = true;
        changed = true;
        this.audio.play('upgrade', 1.15);
        this.spawnParticles(px, py, '#10b981', 16);
      } else {
        this.audio.play('click');
      }
    } else if (tool === 'tab') {
      if (w.expectedTabOrder !== undefined) {
        // Assign clean sequential Tab order (or auto-snap to expected order if clicked in sequence)
        if (w.tabOrder === null) {
          w.tabOrder = w.expectedTabOrder;
          w.focusGlowTimer = 1.0;
          changed = true;
          this.audio.play('snap', 0.95 + w.tabOrder * 0.12);
          this.spawnParticles(px, py, '#38bdf8', 10);
          if (!this.save.seenConcepts.includes('keyboard_nav')) {
            this.showConceptModal('keyboard_nav');
          }
        } else {
          this.audio.play('click');
        }
      } else {
        this.audio.play('error');
      }
    }

    if (changed) {
      this.advanceTutorialIfReady();
      this.updateMentorBanner();
      this.syncWindowGame();
    }
  }

  // =========================================================================
  // SIMULATION PLAYBACK
  // =========================================================================
  public runSimulation(): void {
    if (this.simRunning) return;
    this.simPlan = evaluateAndPlanSimulation(this.level, this.widgets);
    this.simRunning = true;
    this.simActive = true;
    this.simElapsed = 0;
    this.simEventIndex = 0;
    this.heatmap = [];
    this.ripples = [];
    this.simCursorX = this.level.gridCols * 0.5;
    this.simCursorY = 2.0;
    this.simThought = 'Testing interface...';
    this.currentTimeDisplay = 0;

    // Clear transient widget timers
    for (const w of this.widgets) {
      w.errorPulseTimer = 0;
      w.focusGlowTimer = 0;
    }

    this.audio.play('tick');
    this.updateHud();
    this.syncWindowGame();
  }

  private stepSimulation(dt: number): void {
    if (!this.simRunning || !this.simPlan) return;

    // Play back 2.8x faster than real-world user seconds so tests feel snappy (2-6 seconds real time)
    const speedMult = 2.8;
    this.simElapsed += dt * speedMult;
    this.currentTimeDisplay = Math.min(this.simPlan.totalTime, this.simElapsed);

    const events = this.simPlan.events;
    // Trigger passed events
    while (this.simEventIndex < events.length && events[this.simEventIndex].time <= this.simElapsed) {
      const ev = events[this.simEventIndex];
      this.simThought = ev.thought || '';
      this.heatmap.push({
        x: ev.x,
        y: ev.y,
        radius: 1.4 + ev.heatIntensity * 1.4,
        intensity: ev.heatIntensity,
        age: 0,
      });

      const widget = ev.widgetId ? this.widgets.find((w) => w.id === ev.widgetId) : undefined;
      if (ev.action === 'misclick' || ev.action === 'error_stall' || ev.action === 'distract') {
        this.audio.play('error', 1.0);
      } else if (ev.action === 'inline_error' && widget) {
        widget.errorPulseTimer = 1.8;
        this.audio.play('error', 1.35);
      } else if (ev.action === 'tab_jump' && widget) {
        widget.focusGlowTimer = 0.8;
        this.audio.play('tick', 1.3);
      } else if (ev.action === 'click_success') {
        if (widget?.feedbackEnabled) {
          this.ripples.push({
            x: ev.x,
            y: ev.y,
            progress: 0,
            color: '#22c55e',
          });
          this.audio.play('ripple');
        } else {
          this.audio.play('click');
        }
      } else {
        this.audio.play('tick', 0.9);
      }

      this.simEventIndex++;
    }

    // Interpolate cursor position between previous and next event
    const prevIdx = Math.max(0, this.simEventIndex - 1);
    const nextIdx = Math.min(events.length - 1, this.simEventIndex);
    const prevEv = events[prevIdx];
    const nextEv = events[nextIdx];
    if (prevEv && nextEv && nextEv.time > prevEv.time) {
      const frac = Math.max(0, Math.min(1, (this.simElapsed - prevEv.time) / (nextEv.time - prevEv.time)));
      // Smooth ease-in-out
      const ease = frac * frac * (3 - 2 * frac);
      this.simCursorX = prevEv.x + (nextEv.x - prevEv.x) * ease;
      this.simCursorY = prevEv.y + (nextEv.y - prevEv.y) * ease;
    } else if (prevEv) {
      this.simCursorX = prevEv.x;
      this.simCursorY = prevEv.y;
    }

    this.updateHud();
    this.syncWindowGame();

    // Simulation finished?
    if (this.simElapsed >= this.simPlan.totalTime) {
      this.simRunning = false;
      this.currentTimeDisplay = this.simPlan.totalTime;
      this.currentReductionPct = this.simPlan.reductionPct;
      this.hasRunInitialTest = true;
      this.updateHud();
      this.advanceTutorialIfReady();
      this.updateMentorBanner();
      this.syncWindowGame();

      if (this.simPlan.passed) {
        this.onLevelPassed(this.simPlan);
      }
    }
  }

  private onLevelPassed(plan: SimPlan): void {
    this.audio.play('victory');
    const center = this.renderer.gridToPx(this.level.gridCols * 0.5, this.level.gridRows * 0.5);
    this.spawnParticles(center.x, center.y, '#22c55e', 28);
    this.spawnParticles(center.x, center.y, '#38bdf8', 22);

    if (!this.save.completedLevels.includes(this.level.id)) {
      this.save.completedLevels.push(this.level.id);
    }
    const prevBest = this.save.bestReductions[this.level.id] ?? 0;
    this.save.bestReductions[this.level.id] = Math.max(prevBest, plan.reductionPct);
    this.save.highestLevelUnlocked = Math.min(LEVELS.length, Math.max(this.save.highestLevelUnlocked, this.level.id + 1));
    this.save.totalScore += Math.round(plan.reductionPct * 15);
    saveState('ux_studio_save', this.save);

    this.showLevelClearModal(plan);
  }

  // =========================================================================
  // MODALS (CONCEPT DIALOGUE, LEVEL CLEAR, MASTERY, GLOSSARY)
  // =========================================================================
  private showConceptModal(conceptId: string): void {
    const c = CONCEPTS[conceptId];
    if (!c) return;
    if (!this.save.seenConcepts.includes(conceptId)) {
      this.save.seenConcepts.push(conceptId);
      saveState('ux_studio_save', this.save);
    }

    this.modalContent.innerHTML = `
      <div class="modal-header">
        <img src="assets/mentor_avatar.png" alt="UX Mentor" class="modal-avatar">
        <div>
          <div class="modal-kicker">NEW UX CONCEPT UNLOCKED</div>
          <h2 class="modal-title">${c.title}</h2>
        </div>
      </div>
      <p class="modal-body">${c.plainDefinition}</p>
      <div class="modal-callout">
        <strong>Real-World Example:</strong> ${c.realWorldExample}
      </div>
      <div class="modal-callout" style="border-left-color: #f59e0b;">
        <strong>Studio Tip:</strong> ${c.studioTip}
      </div>
      <div class="modal-actions">
        <button class="cta-primary" id="modal-ok-btn">Got It!</button>
      </div>
    `;
    this.modalOverlay.classList.remove('hidden');
    document.getElementById('modal-ok-btn')!.addEventListener('click', () => {
      this.audio.play('click');
      this.modalOverlay.classList.add('hidden');
    });
  }

  private showLevelClearModal(plan: SimPlan): void {
    const isFinal = this.levelIndex >= LEVELS.length - 1;
    const savedSec = (this.level.baselineTime - plan.totalTime).toFixed(1);

    this.modalContent.innerHTML = `
      <div class="modal-header">
        <img src="assets/mentor_avatar.png" alt="UX Mentor" class="modal-avatar">
        <div>
          <div class="modal-kicker" style="color:#22c55e;">${isFinal ? 'UX STUDIO COMPLETE!' : `LEVEL ${this.level.id} CLEARED!`}</div>
          <h2 class="modal-title">${this.level.title}</h2>
        </div>
      </div>
      <div class="stats-grid">
        <div class="stat-tile">
          <div class="s-lbl">Before</div>
          <div class="s-val" style="color:#f87171;">${this.level.baselineTime.toFixed(1)}s</div>
        </div>
        <div class="stat-tile">
          <div class="s-lbl">After</div>
          <div class="s-val">${plan.totalTime.toFixed(1)}s</div>
        </div>
        <div class="stat-tile">
          <div class="s-lbl">Faster By</div>
          <div class="s-val">-${plan.reductionPct}%</div>
        </div>
      </div>
      <p class="modal-body">${this.level.winTakeaway}</p>
      <div class="modal-callout">
        <strong>Impact:</strong> You saved <strong>${savedSec} seconds</strong> per user—imagine thousands of people using this screen every day!
      </div>
      <div class="modal-actions">
        <button class="cta-secondary" id="modal-replay-btn">Replay Level</button>
        <button class="cta-primary" id="modal-next-btn">${isFinal ? 'View UX Mastery' : `Next: Level ${this.level.id + 1} →`}</button>
      </div>
    `;
    this.modalOverlay.classList.remove('hidden');

    document.getElementById('modal-replay-btn')!.addEventListener('click', () => {
      this.audio.play('click');
      this.modalOverlay.classList.add('hidden');
      this.loadLevel(this.levelIndex, false);
    });

    document.getElementById('modal-next-btn')!.addEventListener('click', () => {
      this.audio.play('upgrade');
      this.modalOverlay.classList.add('hidden');
      if (isFinal) {
        this.showMasteryModal();
      } else {
        this.loadLevel(this.levelIndex + 1, true);
      }
    });
  }

  private showMasteryModal(): void {
    this.screen = 'gameover';
    this.syncWindowGame();
    this.modalContent.innerHTML = `
      <div class="modal-header">
        <img src="assets/mentor_avatar.png" alt="UX Mentor" class="modal-avatar">
        <div>
          <div class="modal-kicker" style="color:#38bdf8;">CERTIFIED UX INTERACTION DESIGNER</div>
          <h2 class="modal-title">All 3 Interfaces Fixed!</h2>
        </div>
      </div>
      <p class="modal-body">
        Amazing work! You transformed a cluttered store checkout, a frustrating Norman Door kiosk, and a low-contrast transit app into fast, accessible tools for everyone.
      </p>
      <div class="modal-callout">
        <strong>Total Studio Score:</strong> ${this.save.totalScore} pts &nbsp;•&nbsp; <strong>Levels Mastered:</strong> ${this.save.completedLevels.length}/${LEVELS.length}
      </div>
      <div class="modal-actions">
        <button class="cta-secondary" id="modal-glossary-end">Open UX Glossary</button>
        <button class="cta-primary" id="modal-play-again">Play Again from Level 1</button>
      </div>
    `;
    this.modalOverlay.classList.remove('hidden');

    document.getElementById('modal-glossary-end')!.addEventListener('click', () => {
      this.audio.play('click');
      this.showGlossaryModal();
    });

    document.getElementById('modal-play-again')!.addEventListener('click', () => {
      this.audio.play('upgrade');
      this.modalOverlay.classList.add('hidden');
      this.screen = 'playing';
      this.loadLevel(0, false);
    });
  }

  private showGlossaryModal(): void {
    const itemsHtml = Object.values(CONCEPTS)
      .map(
        (c) => `
        <div class="glossary-item">
          <h4>${c.title}</h4>
          <p>${c.plainDefinition}</p>
        </div>
      `
      )
      .join('');

    this.modalContent.innerHTML = `
      <div class="modal-header">
        <img src="assets/mentor_avatar.png" alt="UX Mentor" class="modal-avatar">
        <div>
          <div class="modal-kicker">K–12 &amp; FAMILY FIELD GUIDE</div>
          <h2 class="modal-title">UX &amp; HCI Glossary</h2>
        </div>
      </div>
      <div class="glossary-list">${itemsHtml}</div>
      <div class="modal-actions">
        <button class="cta-primary" id="modal-close-glossary">Back to Studio</button>
      </div>
    `;
    this.modalOverlay.classList.remove('hidden');
    document.getElementById('modal-close-glossary')!.addEventListener('click', () => {
      this.audio.play('click');
      this.modalOverlay.classList.add('hidden');
    });
  }

  // =========================================================================
  // EFFECTS & GAME LOOP
  // =========================================================================
  private spawnParticles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 2.5 + Math.random() * 3,
        color,
      });
    }
  }

  public update(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.clock += clampedDt;

    if (this.simRunning) {
      this.stepSimulation(clampedDt);
    }

    // Update transient widget timers
    for (const w of this.widgets) {
      if ((w.errorPulseTimer ?? 0) > 0) w.errorPulseTimer = Math.max(0, (w.errorPulseTimer ?? 0) - clampedDt);
      if ((w.focusGlowTimer ?? 0) > 0) w.focusGlowTimer = Math.max(0, (w.focusGlowTimer ?? 0) - clampedDt);
    }

    // Update ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      this.ripples[i].progress += clampedDt * 1.45;
      if (this.ripples[i].progress >= 1) {
        this.ripples.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= clampedDt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    const tut = this.getActiveTutorialStep();
    this.renderer.render({
      screen: this.screen,
      level: this.level,
      widgets: this.widgets,
      activeTool: this.activeTool,
      selectedWidgetId: this.selectedWidgetId,
      hoveredWidgetId: this.hoveredWidgetId,
      highlightWidgetId: tut?.highlightWidgetId ?? null,
      draggingWidgetId: this.draggingWidgetId,
      dragCol: this.dragCol,
      dragRow: this.dragRow,
      colorblindLens: this.colorblindLens,
      simRunning: this.simRunning,
      simCursorX: this.simCursorX,
      simCursorY: this.simCursorY,
      simThought: this.simThought,
      simActive: this.simActive,
      heatmap: this.heatmap,
      ripples: this.ripples,
      particles: this.particles,
      time: this.clock,
    });
  }

  private loop(now: number): void {
    const dt = (now - this.lastRafTime) / 1000;
    this.lastRafTime = now;
    this.update(dt);
    requestAnimationFrame((t) => this.loop(t));
  }

  private syncWindowGame(): void {
    if (!window.game) return;
    window.game.state = {
      screen: this.screen,
      score: this.save.totalScore,
      lives: 3,
      level: this.level.id,
      baselineTime: this.level.baselineTime,
      currentTime: this.currentTimeDisplay,
      reductionPct: this.currentReductionPct,
      simRunning: this.simRunning,
      activeTool: this.activeTool,
      tutorialStep: this.tutorialStep,
      player: { x: Math.round(this.simCursorX * 10) / 10, y: Math.round(this.simCursorY * 10) / 10 },
    };
  }

  private exposeWindowGame(): void {
    window.game = {
      state: {
        screen: this.screen,
        score: 0,
        lives: 3,
        level: 1,
        baselineTime: this.level.baselineTime,
        currentTime: this.level.baselineTime,
        reductionPct: 0,
        simRunning: false,
        activeTool: this.activeTool,
        tutorialStep: 0,
        player: { x: 6, y: 2 },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.update(dt);
        }
        this.syncWindowGame();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      runTest: () => {
        this.runSimulation();
      },
      selectTool: (tool: ToolId) => {
        this.selectTool(tool);
      },
      loadLevel: (levelId: number) => {
        this.loadLevel(levelId - 1, false);
      },
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new UXStudioGame();
});
