import {
  loadState,
  saveState,
  registerAutoSave,
} from '@pillowfort/web-kit/platform';
import { SoundEngine } from './audio';
import { CONCEPTS, CONCEPT_ORDER } from './concepts';
import {
  evaluateDrc,
  getAnyNetAtCell,
  getCellNetOnLayer,
  getPadAt,
  isBlockedCell,
} from './drc';
import { LEVELS, getTutorialHint } from './levels';
import { PcbRenderer } from './renderer';
import type {
  BoardState,
  ConceptId,
  DrcResult,
  GridPos,
  Layer,
  LevelDef,
  SaveData,
  ScreenState,
  Segment,
  SparkEffect,
  ToolMode,
  TraceWidth,
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedLevel: 0,
  completedLevels: [],
  seenConcepts: [],
  score: 0,
};

function cloneBoard(b: BoardState): BoardState {
  return {
    segments: b.segments.map((s) => ({ ...s })),
    vias: b.vias.map((v) => ({ ...v })),
  };
}

function sameSegment(a: Segment, b: Segment): boolean {
  if (a.layer !== b.layer) return false;
  return (
    (a.ax === b.ax && a.ay === b.ay && a.bx === b.bx && a.by === b.by) ||
    (a.ax === b.bx && a.ay === b.by && a.bx === b.ax && a.by === b.ay)
  );
}

class CopperTraceCrafter {
  private canvas: HTMLCanvasElement;
  private boardWrap: HTMLElement;
  private renderer: PcbRenderer;
  private sound: SoundEngine;

  // Game state
  private screen: ScreenState = 'title';
  private save: SaveData = structuredClone(DEFAULT_SAVE);
  private levelIndex = 0;
  private board: BoardState = { segments: [], vias: [] };
  private undoStack: BoardState[] = [];
  private liveDrc: DrcResult;

  // Tool state
  private activeLayer: Layer = 'top';
  private activeWidth: TraceWidth = 'signal';
  private activeTool: ToolMode = 'route';
  private activeNetId: string | null = null;
  private selectedNetFilter: string | null = null;

  // Pointer & routing state
  private isPointerDown = false;
  private isRightErasing = false;
  private routingTip: GridPos | null = null;
  private hoverCell: GridPos | null = null;
  private lastRouteHistoryPushed = false;
  private isCoarsePointer = false;

  // Visual effects
  private sparks: SparkEffect[] = [];
  private drcHighlightCells: GridPos[] = [];
  private drcHighlightAge = 99;
  private drcBannerOverride: {
    kind: 'warn' | 'error' | 'pass';
    badge: string;
    text: string;
  } | null = null;
  private fabPassAge = -1;
  private paused = false;
  private time = 0;
  private lastRafMs = 0;

  // DOM refs
  private elTitleOverlay = document.getElementById('title-overlay')!;
  private elConceptOverlay = document.getElementById('concept-overlay')!;
  private elGlossaryOverlay = document.getElementById('glossary-overlay')!;
  private elVictoryOverlay = document.getElementById('victory-overlay')!;
  private elLevelKicker = document.getElementById('hud-level-kicker')!;
  private elLevelName = document.getElementById('hud-level-name')!;
  private elNetChips = document.getElementById('net-chips')!;
  private elHintBar = document.getElementById('hint-bar')!;
  private elHintBadge = document.getElementById('hint-badge')!;
  private elHintText = document.getElementById('hint-text')!;
  private elBtnPrev = document.getElementById('btn-prev-level') as HTMLButtonElement;
  private elBtnNext = document.getElementById('btn-next-level') as HTMLButtonElement;
  private elBtnLayer = document.getElementById('btn-layer') as HTMLButtonElement;
  private elLayerSwatch = document.getElementById('layer-swatch')!;
  private elLayerLabel = document.getElementById('layer-label')!;
  private elBtnWidth = document.getElementById('btn-width') as HTMLButtonElement;
  private elWidthLabel = document.getElementById('width-label')!;
  private elBtnVia = document.getElementById('btn-via') as HTMLButtonElement;
  private elBtnErase = document.getElementById('btn-erase') as HTMLButtonElement;
  private elBtnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
  private elBtnClear = document.getElementById('btn-clear') as HTMLButtonElement;
  private elBtnDrc = document.getElementById('btn-drc') as HTMLButtonElement;
  private elDrcBtnLabel = document.getElementById('drc-btn-label')!;
  private elBtnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  constructor() {
    this.canvas = document.getElementById('pcb-canvas') as HTMLCanvasElement;
    this.boardWrap = document.getElementById('board-wrap')!;
    this.renderer = new PcbRenderer(this.canvas);
    this.sound = new SoundEngine();
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.liveDrc = evaluateDrc(this.currentLevel, this.board);

    this.populateGlossary();
    this.bindUi();
    this.bindCanvasEvents();
    this.bindKeyboard();
    this.registerWindowHandle();
  }

  get currentLevel(): LevelDef {
    return LEVELS[this.levelIndex];
  }

  async boot(): Promise<void> {
    await Promise.all([
      document.fonts?.ready?.catch(() => undefined),
      this.sound.init(),
      this.hydrateSave(),
    ]);

    this.loadLevel(0, false);
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());

    registerAutoSave(() => ({ save_slot_1: this.save }), {
      intervalMs: 12000,
    });

    this.lastRafMs = performance.now();
    requestAnimationFrame((now) => this.loop(now));
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData>>('save_slot_1', DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        const unlocked = Number.isFinite(raw.unlockedLevel)
          ? Math.max(0, Math.min(LEVELS.length - 1, Number(raw.unlockedLevel)))
          : 0;
        const score = Number.isFinite(raw.score) ? Number(raw.score) : 0;
        this.save = {
          schemaVersion: 1,
          unlockedLevel: unlocked,
          completedLevels: Array.isArray(raw.completedLevels)
            ? raw.completedLevels.filter((n) => Number.isFinite(n))
            : [],
          seenConcepts: Array.isArray(raw.seenConcepts)
            ? (raw.seenConcepts as ConceptId[])
            : [],
          score,
        };
      }
    } catch {
      this.save = structuredClone(DEFAULT_SAVE);
    }
  }

  private persistSave(): void {
    saveState('save_slot_1', this.save).catch(() => undefined);
  }

  private populateGlossary(): void {
    const list = document.getElementById('glossary-list')!;
    list.innerHTML = '';
    for (const id of CONCEPT_ORDER) {
      const c = CONCEPTS[id];
      const div = document.createElement('div');
      div.className = 'glossary-item';
      div.innerHTML = `
        <h4>${c.title}</h4>
        <p>${c.summary}</p>
        <p style="margin-top:6px;color:#A7F3D0;"><strong>Tip:</strong> ${c.tip}</p>
      `;
      list.appendChild(div);
    }
  }

  private bindUi(): void {
    const startGame = () => {
      if (this.screen !== 'title') return;
      this.sound.unlockAndStartBgm();
      this.sound.playPadClick();
      this.screen = 'playing';
      document.body.classList.remove('is-title');
      this.elTitleOverlay.classList.add('hidden');
      this.handleResize();
      this.maybeShowLevelConcept(this.currentLevel);
      this.syncHandleState();
    };

    document.getElementById('btn-start')!.addEventListener('click', startGame);
    this.elTitleOverlay.addEventListener('click', (e) => {
      if (e.target === this.elTitleOverlay) startGame();
    });

    document.getElementById('btn-concept-ok')!.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.playPadClick();
      this.elConceptOverlay.classList.add('hidden');
    });

    document.getElementById('btn-glossary')!.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.playPadClick();
      this.elGlossaryOverlay.classList.remove('hidden');
    });

    document.getElementById('btn-glossary-close')!.addEventListener('click', () => {
      this.sound.playPadClick();
      this.elGlossaryOverlay.classList.add('hidden');
    });

    document.getElementById('btn-replay-all')!.addEventListener('click', () => {
      this.sound.playPadClick();
      this.elVictoryOverlay.classList.add('hidden');
      this.screen = 'playing';
      this.loadLevel(0, false);
    });

    this.elBtnPrev.addEventListener('click', () => {
      if (this.levelIndex > 0) {
        this.sound.playPadClick();
        this.loadLevel(this.levelIndex - 1, true);
      }
    });

    this.elBtnNext.addEventListener('click', () => {
      if (this.levelIndex < LEVELS.length - 1) {
        this.sound.playPadClick();
        this.loadLevel(this.levelIndex + 1, true);
      }
    });

    this.elBtnLayer.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.toggleLayer();
    });

    this.elBtnWidth.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.toggleWidth();
    });

    this.elBtnVia.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      if (!this.currentLevel.allowLayers) return;
      if (this.activeTool === 'via') {
        this.activeTool = 'route';
      } else {
        this.activeTool = 'via';
      }
      this.sound.playPadClick();
      this.updateHud();
    });

    this.elBtnErase.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.activeTool = this.activeTool === 'erase' ? 'route' : 'erase';
      this.sound.playPadClick();
      this.updateHud();
    });

    this.elBtnUndo.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.undo();
    });

    this.elBtnClear.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      if (this.board.segments.length === 0 && this.board.vias.length === 0) return;
      this.pushUndo();
      this.board = { segments: [], vias: [] };
      this.fabPassAge = -1;
      this.drcBannerOverride = null;
      this.drcHighlightCells = [];
      this.sound.playErase();
      this.recomputeLiveDrc();
    });

    this.elBtnDrc.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      if (this.fabPassAge >= 0) {
        this.advanceAfterPass();
      } else {
        this.runFullDrc();
      }
    });

    this.elBtnMute.addEventListener('click', () => {
      const muted = this.sound.toggleMute();
      this.elBtnMute.textContent = muted ? '🔇' : '🔊';
    });
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          document.getElementById('btn-start')!.click();
        }
        return;
      }

      if (!this.elConceptOverlay.classList.contains('hidden')) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          this.elConceptOverlay.classList.add('hidden');
        }
        return;
      }

      if (!this.elGlossaryOverlay.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.elGlossaryOverlay.classList.add('hidden');
        }
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'tab' || key === ' ') {
        e.preventDefault();
        this.toggleLayer();
      } else if (key === '1') {
        this.setLayer('top');
      } else if (key === '2') {
        this.setLayer('bottom');
      } else if (key === 'w') {
        this.toggleWidth();
      } else if (key === 'v') {
        if (!this.currentLevel.allowLayers) return;
        // If actively routing or hovering a valid trace cell, drill via right away!
        const target = this.routingTip ?? this.hoverCell;
        if (target && this.tryPlaceViaAt(target.x, target.y)) {
          return;
        }
        this.activeTool = this.activeTool === 'via' ? 'route' : 'via';
        this.sound.playPadClick();
        this.updateHud();
      } else if (key === 'x' || key === 'backspace') {
        e.preventDefault();
        if (this.hoverCell) {
          this.eraseAt(this.hoverCell.x, this.hoverCell.y, true);
        } else {
          this.undo();
        }
      } else if (key === 'z') {
        e.preventDefault();
        this.undo();
      } else if (key === 'enter') {
        e.preventDefault();
        if (this.fabPassAge >= 0) {
          this.advanceAfterPass();
        } else {
          this.runFullDrc();
        }
      }
    });
  }

  private bindCanvasEvents(): void {
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      this.sound.unlockAndStartBgm();
      this.canvas.setPointerCapture(e.pointerId);

      const cell = this.renderer.screenToGrid(e.clientX, e.clientY, this.currentLevel);
      this.hoverCell = cell;
      if (!cell) return;

      this.drcBannerOverride = null;
      this.fabPassAge = -1;

      if (e.button === 2 || this.activeTool === 'erase') {
        this.isPointerDown = true;
        this.isRightErasing = true;
        this.lastRouteHistoryPushed = false;
        this.eraseAt(cell.x, cell.y, true);
        return;
      }

      if (this.activeTool === 'via') {
        this.tryPlaceViaAt(cell.x, cell.y);
        return;
      }

      // Routing mode: find net starting at this cell (pad, via, or existing trace on active layer)
      const pad = getPadAt(this.currentLevel, cell.x, cell.y);
      const netOnLayer =
        pad?.netId ??
        getCellNetOnLayer(
          this.currentLevel,
          this.board,
          cell.x,
          cell.y,
          this.activeLayer,
        );

      if (!netOnLayer) {
        // Check if there is a trace on the opposite layer so we can helpfully switch or inform
        const otherLayer: Layer = this.activeLayer === 'top' ? 'bottom' : 'top';
        const netOther = getCellNetOnLayer(
          this.currentLevel,
          this.board,
          cell.x,
          cell.y,
          otherLayer,
        );
        if (netOther && this.currentLevel.allowLayers) {
          this.activeLayer = otherLayer;
          this.activeNetId = netOther;
          this.routingTip = { ...cell };
          this.isPointerDown = true;
          this.isRightErasing = false;
          this.lastRouteHistoryPushed = false;
          this.sound.playLayerFlip(otherLayer);
          this.updateHud();
        }
        return;
      }

      this.activeNetId = netOnLayer;
      this.routingTip = { ...cell };
      this.isPointerDown = true;
      this.isRightErasing = false;
      this.lastRouteHistoryPushed = false;
      this.sound.playPadClick();
      this.updateHud();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const cell = this.renderer.screenToGrid(e.clientX, e.clientY, this.currentLevel);
      this.hoverCell = cell;
      if (!this.isPointerDown || !cell || this.screen !== 'playing') return;

      if (this.isRightErasing) {
        this.eraseAt(cell.x, cell.y, !this.lastRouteHistoryPushed);
        this.lastRouteHistoryPushed = true;
        return;
      }

      if (!this.routingTip || !this.activeNetId) return;
      if (cell.x === this.routingTip.x && cell.y === this.routingTip.y) return;

      this.routeStepPath(this.routingTip, cell);
    });

    const endDrag = () => {
      this.isPointerDown = false;
      this.isRightErasing = false;
      this.routingTip = null;
      this.activeNetId = null;
      this.lastRouteHistoryPushed = false;
      this.updateHud();
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  /**
   * Walks orthogonally from `from` toward `to` one grid cell at a time so fast mouse/touch drags stay crisp.
   */
  private routeStepPath(from: GridPos, to: GridPos): void {
    let cur = { ...from };
    let safety = 24;
    while ((cur.x !== to.x || cur.y !== to.y) && safety-- > 0) {
      const dx = to.x - cur.x;
      const dy = to.y - cur.y;
      const next: GridPos =
        Math.abs(dx) >= Math.abs(dy)
          ? { x: cur.x + Math.sign(dx), y: cur.y }
          : { x: cur.x, y: cur.y + Math.sign(dy) };

      const ok = this.tryRouteStep(cur, next);
      if (!ok) {
        // Try alternate orthogonal axis if moving diagonally around a component corner
        if (dx !== 0 && dy !== 0) {
          const alt: GridPos =
            Math.abs(dx) >= Math.abs(dy)
              ? { x: cur.x, y: cur.y + Math.sign(dy) }
              : { x: cur.x + Math.sign(dx), y: cur.y };
          if (this.tryRouteStep(cur, alt)) {
            cur = alt;
            this.routingTip = { ...cur };
            continue;
          }
        }
        break;
      }
      cur = next;
      this.routingTip = { ...cur };
    }
  }

  private tryRouteStep(a: GridPos, b: GridPos): boolean {
    if (!this.activeNetId) return false;
    const netId = this.activeNetId;

    // 1. Check board bounds & component body keepouts
    if (isBlockedCell(this.currentLevel, b.x, b.y)) {
      return false;
    }

    // 2. Check pad collision with a DIFFERENT net
    const targetPad = getPadAt(this.currentLevel, b.x, b.y);
    if (targetPad && targetPad.netId !== netId) {
      this.triggerShortCircuit(b.x, b.y, '⚡ SHORT CIRCUIT!');
      return false;
    }

    // 3. Check via collision with a DIFFERENT net (vias drill both layers)
    const viaAtB = this.board.vias.find((v) => v.x === b.x && v.y === b.y);
    if (viaAtB && viaAtB.netId !== netId) {
      this.triggerShortCircuit(b.x, b.y, '⚡ VIA SHORT!');
      return false;
    }

    // 4. Check same-layer trace collision with a DIFFERENT net
    const occNet = getCellNetOnLayer(
      this.currentLevel,
      this.board,
      b.x,
      b.y,
      this.activeLayer,
    );
    if (occNet && occNet !== netId) {
      this.triggerShortCircuit(b.x, b.y, '⚡ SHORT CIRCUIT!');
      return false;
    }

    // 5. Check if segment already exists on this layer for this net
    const candidate: Segment = {
      ax: a.x,
      ay: a.y,
      bx: b.x,
      by: b.y,
      layer: this.activeLayer,
      netId,
      width: this.activeWidth,
    };

    const existingIdx = this.board.segments.findIndex((s) =>
      sameSegment(s, candidate),
    );

    if (existingIdx >= 0) {
      const existing = this.board.segments[existingIdx];
      // If user is widening a narrow trace with power width, upgrade it in place!
      if (existing.width !== this.activeWidth && this.activeWidth === 'power') {
        if (!this.lastRouteHistoryPushed) {
          this.pushUndo();
          this.lastRouteHistoryPushed = true;
        }
        existing.width = 'power';
        this.sound.playTraceStep();
        this.recomputeLiveDrc();
        return true;
      }
      // Otherwise backtracking along the exact last drawn segment removes it smoothly
      if (existingIdx === this.board.segments.length - 1) {
        this.board.segments.pop();
        this.sound.playErase();
        this.recomputeLiveDrc();
        return true;
      }
      return true;
    }

    // Add new segment
    if (!this.lastRouteHistoryPushed) {
      this.pushUndo();
      this.lastRouteHistoryPushed = true;
    }

    const prevConnected = this.liveDrc.connectedNets;
    this.board.segments.push(candidate);
    this.recomputeLiveDrc();

    if (this.liveDrc.connectedNets > prevConnected) {
      this.sound.playNetConnect();
      navigator.vibrate?.(18);
    } else {
      this.sound.playTraceStep();
    }

    return true;
  }

  private tryPlaceViaAt(x: number, y: number): boolean {
    if (!this.currentLevel.allowLayers) return false;
    if (isBlockedCell(this.currentLevel, x, y)) return false;
    if (getPadAt(this.currentLevel, x, y)) {
      // Pads are already through-hole — just flip layer!
      this.toggleLayer();
      return true;
    }

    const netTop = getCellNetOnLayer(this.currentLevel, this.board, x, y, 'top');
    const netBot = getCellNetOnLayer(this.currentLevel, this.board, x, y, 'bottom');

    // If two different nets occupy top and bottom here, cannot drill a via!
    if (netTop && netBot && netTop !== netBot) {
      this.triggerShortCircuit(x, y, '⚡ LAYER CONFLICT!');
      return false;
    }

    const netId = this.activeNetId ?? netTop ?? netBot;
    if (!netId) {
      this.drcBannerOverride = {
        kind: 'warn',
        badge: 'VIA TIP',
        text: 'Place a Via directly on top of an existing copper trace to hop to the other layer!',
      };
      this.updateHud();
      return false;
    }

    if ((netTop && netTop !== netId) || (netBot && netBot !== netId)) {
      this.triggerShortCircuit(x, y, '⚡ VIA SHORT!');
      return false;
    }

    const existingVia = this.board.vias.find((v) => v.x === x && v.y === y);
    if (!existingVia) {
      this.pushUndo();
      this.board.vias.push({
        x,
        y,
        netId,
        width: this.activeWidth,
      });
    } else if (this.activeWidth === 'power') {
      existingVia.width = 'power';
    }

    // Automatically flip to the opposite layer so routing continues smoothly!
    this.activeLayer = this.activeLayer === 'top' ? 'bottom' : 'top';
    this.activeTool = 'route';
    this.sound.playViaDrill();
    navigator.vibrate?.(14);
    this.recomputeLiveDrc();
    return true;
  }

  private eraseAt(x: number, y: number, recordUndo: boolean): void {
    const beforeSegs = this.board.segments.length;
    const beforeVias = this.board.vias.length;

    // Remove segments touching (x, y) on active layer, or on either layer if none on active layer
    const hasActiveLayerSeg = this.board.segments.some(
      (s) =>
        s.layer === this.activeLayer &&
        ((s.ax === x && s.ay === y) || (s.bx === x && s.by === y)),
    );

    const nextSegs = this.board.segments.filter((s) => {
      const touches = (s.ax === x && s.ay === y) || (s.bx === x && s.by === y);
      if (!touches) return true;
      if (hasActiveLayerSeg) return s.layer !== this.activeLayer;
      return false;
    });

    const nextVias = this.board.vias.filter((v) => !(v.x === x && v.y === y));

    if (nextSegs.length !== beforeSegs || nextVias.length !== beforeVias) {
      if (recordUndo) this.pushUndo();
      this.board.segments = nextSegs;
      this.board.vias = nextVias;
      this.fabPassAge = -1;
      this.drcBannerOverride = null;
      this.sound.playErase();
      this.recomputeLiveDrc();
    }
  }

  private triggerShortCircuit(x: number, y: number, text: string): void {
    this.sound.playShortCircuit();
    navigator.vibrate?.([20, 30, 20]);
    this.sparks.push({
      x,
      y,
      text,
      age: 0,
      duration: 1.05,
      seed: Math.random() * 10,
    });
    this.drcBannerOverride = {
      kind: 'error',
      badge: 'SHORT CIRCUIT',
      text: this.currentLevel.allowLayers
        ? 'Two different signals cannot touch on the same layer! Use a Via (V) to cross on the Bottom-Blue layer.'
        : 'Two different signals cannot cross on the same copper layer! Route around the other trace.',
    };
    this.updateHud();
  }

  private toggleLayer(): void {
    if (!this.currentLevel.allowLayers) return;
    this.setLayer(this.activeLayer === 'top' ? 'bottom' : 'top');
  }

  private setLayer(layer: Layer): void {
    if (!this.currentLevel.allowLayers && layer === 'bottom') return;
    this.activeLayer = layer;
    if (this.activeTool === 'erase') this.activeTool = 'route';
    this.sound.playLayerFlip(layer);
    this.updateHud();
  }

  private toggleWidth(): void {
    if (!this.currentLevel.allowPowerWidth) return;
    this.activeWidth = this.activeWidth === 'signal' ? 'power' : 'signal';
    if (this.activeTool === 'erase') this.activeTool = 'route';
    this.sound.playPadClick();
    this.updateHud();
  }

  private pushUndo(): void {
    this.undoStack.push(cloneBoard(this.board));
    if (this.undoStack.length > 40) {
      this.undoStack.shift();
    }
  }

  private undo(): void {
    const prev = this.undoStack.pop();
    if (!prev) return;
    this.board = prev;
    this.fabPassAge = -1;
    this.drcBannerOverride = null;
    this.drcHighlightCells = [];
    this.sound.playErase();
    this.recomputeLiveDrc();
  }

  private recomputeLiveDrc(): void {
    this.liveDrc = evaluateDrc(this.currentLevel, this.board);
    this.updateHud();
    this.syncHandleState();
  }

  public runFullDrc(): DrcResult {
    const result = evaluateDrc(this.currentLevel, this.board);
    this.liveDrc = result;

    if (result.passed) {
      this.fabPassAge = 0;
      this.drcHighlightCells = [];
      this.sound.playDrcPass();
      navigator.vibrate?.([20, 40, 30]);

      if (!this.save.completedLevels.includes(this.currentLevel.id)) {
        this.save.completedLevels.push(this.currentLevel.id);
        this.save.score += 100;
      }
      if (this.levelIndex + 1 > this.save.unlockedLevel && this.levelIndex + 1 < LEVELS.length) {
        this.save.unlockedLevel = this.levelIndex + 1;
      }
      this.persistSave();

      this.drcBannerOverride = {
        kind: 'pass',
        badge: 'DRC PASSED',
        text:
          this.levelIndex < LEVELS.length - 1
            ? `Board ${this.currentLevel.id} fabricated with 0 errors! Click "Next Board →" to continue.`
            : 'All 5 PCBs fabricated cleanly! Click "Finish Lab" to claim your certificate.',
      };
    } else {
      this.fabPassAge = -1;
      this.sound.playDrcFail();
      const firstIssue = result.issues[0];
      this.drcHighlightCells = firstIssue ? firstIssue.cells : [];
      this.drcHighlightAge = 0;
      this.drcBannerOverride = {
        kind: 'error',
        badge: 'DRC FAILED',
        text: firstIssue
          ? `${firstIssue.title} — ${firstIssue.message}`
          : 'Check your traces and try again.',
      };
    }

    this.updateHud();
    this.syncHandleState();
    return result;
  }

  private advanceAfterPass(): void {
    if (this.levelIndex < LEVELS.length - 1) {
      this.loadLevel(this.levelIndex + 1, true);
    } else {
      this.screen = 'gameover';
      document.getElementById('victory-score-text')!.textContent =
        `Engineering Score: ${this.save.score} • ${this.save.completedLevels.length}/${LEVELS.length} Boards Fabricated`;
      this.elVictoryOverlay.classList.remove('hidden');
      this.syncHandleState();
    }
  }

  public loadLevel(index: number, showConceptIfNew: boolean): void {
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.board = { segments: [], vias: [] };
    this.undoStack = [];
    this.activeLayer = 'top';
    this.activeWidth = 'signal';
    this.activeTool = 'route';
    this.activeNetId = null;
    this.selectedNetFilter = null;
    this.sparks = [];
    this.drcHighlightCells = [];
    this.drcHighlightAge = 99;
    this.drcBannerOverride = null;
    this.fabPassAge = -1;

    this.handleResize();
    this.recomputeLiveDrc();

    if (showConceptIfNew && this.screen === 'playing') {
      this.maybeShowLevelConcept(this.currentLevel);
    }
  }

  private maybeShowLevelConcept(level: LevelDef): void {
    if (!level.unlockConcept) return;
    if (this.save.seenConcepts.includes(level.unlockConcept)) return;
    this.save.seenConcepts.push(level.unlockConcept);
    this.persistSave();
    this.showConceptModal(level.unlockConcept);
  }

  private showConceptModal(id: ConceptId): void {
    const info = CONCEPTS[id];
    document.getElementById('concept-badge')!.textContent = info.badge;
    document.getElementById('concept-title')!.textContent = info.title;
    document.getElementById('concept-summary')!.textContent = info.summary;
    document.getElementById('concept-analogy')!.textContent = info.analogy;
    document.getElementById('concept-tip')!.textContent = `Tip: ${info.tip}`;
    this.elConceptOverlay.classList.remove('hidden');
  }

  private updateHud(): void {
    const level = this.currentLevel;
    this.elLevelKicker.textContent = `BOARD ${level.id} / ${LEVELS.length}`;
    this.elLevelName.textContent = level.title;
    this.elBtnPrev.disabled = this.levelIndex <= 0;
    this.elBtnNext.disabled = this.levelIndex >= LEVELS.length - 1;

    // Net chips
    this.elNetChips.innerHTML = '';
    for (const net of level.nets) {
      const hasIssue = this.liveDrc.issues.some(
        (iss) => iss.category === 'connectivity' && iss.netId === net.id,
      );
      const isConnected = !hasIssue;
      const chip = document.createElement('button');
      chip.className = `net-chip${isConnected ? ' connected' : ''}${
        this.selectedNetFilter === net.id || this.activeNetId === net.id
          ? ' active'
          : ''
      }`;
      const icon =
        net.kind === 'power'
          ? '⚡'
          : net.kind === 'clock'
            ? '〰'
            : net.kind === 'analog'
              ? '◎'
              : '';
      chip.innerHTML = `<span class="net-dot" style="background:${net.badgeColor}"></span><span>${icon}${net.id}${isConnected ? ' ✓' : ''}</span>`;
      chip.title = `${net.label} (${net.kind})`;
      chip.addEventListener('click', () => {
        this.sound.playPadClick();
        this.selectedNetFilter =
          this.selectedNetFilter === net.id ? null : net.id;
        this.updateHud();
      });
      this.elNetChips.appendChild(chip);
    }

    // Layer button (keep bright on Level 1 so active Red layer is clearly legible)
    this.elBtnLayer.disabled = false;
    this.elBtnLayer.classList.toggle('layer-top', this.activeLayer === 'top');
    this.elBtnLayer.classList.toggle('layer-bottom', this.activeLayer === 'bottom');
    this.elBtnLayer.classList.toggle('active', this.activeTool === 'route');
    this.elLayerSwatch.style.background =
      this.activeLayer === 'top' ? '#E5484D' : '#3B82F6';
    this.elLayerLabel.textContent =
      this.activeLayer === 'top' ? 'Top (Red)' : 'Bottom (Blue)';

    // Width button
    this.elBtnWidth.disabled = !level.allowPowerWidth;
    this.elBtnWidth.classList.toggle(
      'width-power',
      this.activeWidth === 'power',
    );
    this.elBtnWidth.classList.toggle('active', this.activeWidth === 'power');
    this.elWidthLabel.textContent =
      this.activeWidth === 'power' ? '⚡ 2x Power' : '1x Signal';

    // Via & Erase & Undo buttons
    this.elBtnVia.disabled = !level.allowLayers;
    this.elBtnVia.classList.toggle('active', this.activeTool === 'via');
    this.elBtnErase.classList.toggle('erase-active', this.activeTool === 'erase');
    this.elBtnUndo.disabled = this.undoStack.length === 0;

    // DRC / Next CTA
    if (this.fabPassAge >= 0) {
      this.elDrcBtnLabel.textContent =
        this.levelIndex < LEVELS.length - 1 ? 'Next Board →' : '★ Finish Lab';
    } else {
      this.elDrcBtnLabel.textContent = '✓ Run DRC & Fabricate';
    }

    // Hint / Status Bar
    this.elHintBar.classList.remove('warn', 'error', 'pass');
    if (this.drcBannerOverride) {
      this.elHintBar.classList.add(this.drcBannerOverride.kind);
      this.elHintBadge.textContent = this.drcBannerOverride.badge;
      this.elHintText.textContent = this.drcBannerOverride.text;
    } else if (this.liveDrc.overheatedSegments.length > 0) {
      this.elHintBar.classList.add('warn');
      this.elHintBadge.textContent = 'THERMAL';
      this.elHintText.textContent =
        'Narrow power trace overheating! Switch to ⚡ 2x Power (W) and trace over it to widen.';
    } else if (this.liveDrc.crosstalkPairs.length > 0) {
      this.elHintBar.classList.add('warn');
      this.elHintBadge.textContent = 'CROSSTALK';
      this.elHintText.textContent =
        'Clock (CLK) is leaking noise into Analog Sensor (ANALOG_IN)! Leave 1 empty square between them.';
    } else {
      const tut = getTutorialHint(
        level,
        this.board,
        this.liveDrc,
        this.fabPassAge >= 0,
        this.isCoarsePointer,
      );
      this.elHintBadge.textContent = level.id === 1 ? 'TUTORIAL' : 'MISSION';
      this.elHintText.textContent = tut ?? level.briefing;
    }
  }

  private handleResize(): void {
    const rect = this.boardWrap.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.renderer.resize(rect.width, rect.height, this.currentLevel);
    }
  }

  private stepSimulation(dt: number): void {
    if (this.paused) return;
    this.time += dt;
    this.drcHighlightAge += dt;
    if (this.fabPassAge >= 0) {
      this.fabPassAge += dt;
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      this.sparks[i].age += dt;
      if (this.sparks[i].age >= this.sparks[i].duration) {
        this.sparks.splice(i, 1);
      }
    }
  }

  private renderFrame(): void {
    this.renderer.render({
      level: this.currentLevel,
      board: this.board,
      liveDrc: this.liveDrc,
      activeLayer: this.activeLayer,
      activeWidth: this.activeWidth,
      activeTool: this.activeTool,
      activeNetId: this.activeNetId ?? this.selectedNetFilter,
      hoverCell: this.hoverCell,
      routingTip: this.routingTip,
      sparks: this.sparks,
      drcHighlightCells: this.drcHighlightCells,
      drcHighlightAge: this.drcHighlightAge,
      fabPassAge: this.fabPassAge,
      time: this.time,
    });
  }

  private loop(nowMs: number): void {
    const dt = Math.min(0.1, Math.max(0, (nowMs - this.lastRafMs) / 1000));
    this.lastRafMs = nowMs;
    this.stepSimulation(dt);
    this.renderFrame();
    requestAnimationFrame((t) => this.loop(t));
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: this.screen,
        score: this.save.score,
        lives: 3,
        levelIndex: this.levelIndex,
        levelTitle: this.currentLevel.title,
        activeLayer: this.activeLayer,
        activeWidth: this.activeWidth,
        activeTool: this.activeTool,
        connectedNets: this.liveDrc.connectedNets,
        totalNets: this.liveDrc.totalNets,
        drcPassed: this.fabPassAge >= 0,
        player: { x: 0, y: 0 },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
        }
        this.renderFrame();
        this.syncHandleState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      selectLevel: (index: number) => {
        this.loadLevel(index, false);
      },
      runDrc: () => this.runFullDrc(),
    };
  }

  private syncHandleState(): void {
    if (!window.game) return;
    window.game.state.screen = this.screen;
    window.game.state.score = this.save.score;
    window.game.state.levelIndex = this.levelIndex;
    window.game.state.levelTitle = this.currentLevel.title;
    window.game.state.activeLayer = this.activeLayer;
    window.game.state.activeWidth = this.activeWidth;
    window.game.state.activeTool = this.activeTool;
    window.game.state.connectedNets = this.liveDrc.connectedNets;
    window.game.state.totalNets = this.liveDrc.totalNets;
    window.game.state.drcPassed = this.fabPassAge >= 0;
    window.game.state.player = this.hoverCell
      ? { x: this.hoverCell.x, y: this.hoverCell.y }
      : { x: 0, y: 0 };
  }
}

// Keep unused helper reference clean if needed in future
void getAnyNetAtCell;

const app = new CopperTraceCrafter();
app.boot();
