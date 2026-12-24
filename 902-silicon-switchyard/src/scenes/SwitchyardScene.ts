import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { COMPONENT_CATALOG, ERAS } from '../data/catalog';
import { getLevelById } from '../data/levels';
import { evaluateBudgets, evaluateFullTruthTable, evaluateSingleStep, type RowEvalResult } from '../systems/simulator';
import type { SwitchyardAudio } from '../systems/audio';
import type {
  ComponentKind,
  LevelSpec,
  PlacedComponent,
  SimulationMetrics,
  ToolMode,
  Wire,
} from '../types';

export interface SceneEvents {
  stateChanged: () => void;
  levelLoaded: (level: LevelSpec) => void;
  testFinished: (metrics: SimulationMetrics, rows: RowEvalResult[]) => void;
  tutorialProgress: (stepIndex: number) => void;
  statusMessage: (msg: string, tone: 'info' | 'warn' | 'ok') => void;
}

interface PinWorldPos {
  compId: string;
  pinId: string;
  dir: 'in' | 'out';
  x: number;
  y: number;
  label: string;
}

export class SwitchyardScene extends Phaser.Scene {
  public bus = new EventEmitter<SceneEvents>();
  public audio!: SwitchyardAudio;

  public currentLevel: LevelSpec = getLevelById(1);
  public components: PlacedComponent[] = [];
  public wires: Wire[] = [];
  public toolMode: ToolMode = 'wire';
  public overclocked = false;
  public manualInputs: Record<string, boolean> = {};

  // Simulation playback state
  public simRunning = false;
  public simRowIndex = -1;
  private simTimer = 0;
  public lastRowResults: RowEvalResult[] = [];
  public lastMetrics!: SimulationMetrics;

  // Tutorial state (Level 1)
  public tutorialStepIndex = 0;
  public tutorialActive = false;

  // Board geometry
  private boardX = 0;
  private boardY = 0;
  private tileSize = 72;
  private boardW = 504;
  private boardH = 360;

  // Phaser display layers
  private bgTile!: Phaser.GameObjects.TileSprite;
  private boardGfx!: Phaser.GameObjects.Graphics;
  private wireGfx!: Phaser.GameObjects.Graphics;
  private pulseGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private compContainer!: Phaser.GameObjects.Container;
  private labelContainer!: Phaser.GameObjects.Container;

  // Wiring drag / click state
  private pendingWireStart: PinWorldPos | null = null;
  private pointerWorld = { x: 0, y: 0 };
  private hoverTile: { gx: number; gy: number } | null = null;
  private pulsePhase = 0;
  private compIdSeq = 1;
  private wireIdSeq = 1;
  private resizeHandler?: () => void;

  // Cached sprites for cleanup
  private compObjects: Phaser.GameObjects.GameObject[] = [];
  private pinHitZones: PinWorldPos[] = [];
  private isTitleDemo = true;

  constructor() {
    super({ key: 'SwitchyardScene' });
  }

  preload(): void {
    this.load.image('pcb_board', 'assets/backgrounds/pcb_board.png');
    this.load.image('relay', 'assets/sprites/relay.png');
    this.load.image('vacuum_tube', 'assets/sprites/vacuum_tube.png');
    this.load.image('transistor', 'assets/sprites/transistor.png');
    this.load.image('radiator', 'assets/sprites/radiator.png');
    this.load.image('noise_filter', 'assets/sprites/noise_filter.png');
    this.load.image('logic_ic', 'assets/sprites/logic_ic.png');
  }

  create(): void {
    // Reset per-run flags cleanly
    this.pendingWireStart = null;
    this.simRunning = false;
    this.simRowIndex = -1;
    this.simTimer = 0;
    this.pulsePhase = 0;

    // Seamless PCB background tile
    this.bgTile = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, 'pcb_board').setOrigin(0, 0);
    this.bgTile.setAlpha(0.72);

    this.boardGfx = this.add.graphics();
    this.wireGfx = this.add.graphics();
    this.pulseGfx = this.add.graphics();
    this.compContainer = this.add.container(0, 0);
    this.labelContainer = this.add.container(0, 0);
    this.overlayGfx = this.add.graphics();

    // Pointer interaction
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.pointerWorld.x = p.worldX;
      this.pointerWorld.y = p.worldY;
      this.updateHoverTile(p.worldX, p.worldY);
    });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.isTitleDemo) return;
      this.audio?.unlockAndStartBgm();
      if (p.rightButtonDown()) {
        this.handleRightClick(p.worldX, p.worldY);
        return;
      }
      this.handleBoardClick(p.worldX, p.worldY);
    });

    this.input.mouse?.disableContextMenu();

    // Responsive resize handling with shutdown cleanup
    this.resizeHandler = () => {
      this.computeLayout();
      this.rebuildComponentVisuals();
      this.drawStaticBoard();
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    // Load Level 1 as live background
    this.loadLevel(1, false);
  }

  public setTitleDemoMode(demo: boolean): void {
    this.isTitleDemo = demo;
    if (!demo) {
      this.loadLevel(this.currentLevel.id, this.currentLevel.id === 1);
    }
  }

  public loadLevel(levelId: number, enableTutorial = false): void {
    this.currentLevel = getLevelById(levelId);
    this.components = [];
    this.wires = [];
    this.manualInputs = {};
    this.overclocked = false;
    this.simRunning = false;
    this.simRowIndex = -1;
    this.simTimer = 0;
    this.pendingWireStart = null;
    this.lastRowResults = [];
    this.toolMode = 'wire';

    // Spawn fixed terminals
    for (const term of this.currentLevel.fixedTerminals) {
      this.components.push({
        id: term.id,
        kind: term.kind,
        gx: term.gx,
        gy: term.gy,
        locked: true,
        label: term.label,
        noisy: term.noisy,
      });
      if (term.kind === 'input') {
        this.manualInputs[term.id] = false;
      }
    }

    this.tutorialActive = Boolean(enableTutorial && this.currentLevel.tutorialSteps?.length);
    this.tutorialStepIndex = 0;

    this.computeLayout();
    this.recomputeLiveState();
    this.rebuildComponentVisuals();
    this.drawStaticBoard();

    this.bus.emit('levelLoaded', this.currentLevel);
    this.bus.emit('stateChanged');
    if (this.tutorialActive) {
      this.bus.emit('tutorialProgress', 0);
    }
  }

  public setTool(mode: ToolMode): void {
    this.toolMode = mode;
    this.pendingWireStart = null;
    this.checkTutorialAdvance();
    this.bus.emit('stateChanged');
  }

  public setOverclock(enabled: boolean): void {
    if (!this.currentLevel.allowOverclock) return;
    this.overclocked = enabled;
    this.audio?.playSwitchTick('transistor', enabled);
    this.recomputeLiveState();
    this.rebuildComponentVisuals();
    this.bus.emit('stateChanged');
  }

  public resetBoard(): void {
    this.components = this.components.filter((c) => c.locked);
    this.wires = [];
    this.pendingWireStart = null;
    this.simRunning = false;
    this.simRowIndex = -1;
    this.lastRowResults = [];
    this.overclocked = false;
    for (const k of Object.keys(this.manualInputs)) {
      this.manualInputs[k] = false;
    }
    this.audio?.playErase();
    this.recomputeLiveState();
    this.rebuildComponentVisuals();
    this.drawStaticBoard();
    this.bus.emit('stateChanged');
    this.bus.emit('statusMessage', 'Board cleared.', 'info');
  }

  public startTruthTableRun(): void {
    this.pendingWireStart = null;
    this.simRunning = true;
    this.simRowIndex = 0;
    this.simTimer = 0;
    this.lastRowResults = [];
    // Reset latches before sequence
    for (const c of this.components) {
      c.latchState = false;
      c.lastClk = false;
    }
    this.applySimRow(0);
    this.bus.emit('stateChanged');
  }

  public stopSimulation(): void {
    this.simRunning = false;
    this.simRowIndex = -1;
    this.recomputeLiveState();
    this.rebuildComponentVisuals();
    this.bus.emit('stateChanged');
  }

  public stepTruthTable(): void {
    this.pendingWireStart = null;
    this.simRunning = false;
    const nextRow = (this.simRowIndex + 1) % this.currentLevel.truthTable.length;
    if (nextRow === 0) {
      for (const c of this.components) {
        c.latchState = false;
      }
      this.lastRowResults = [];
    }
    this.simRowIndex = nextRow;
    this.applySimRow(nextRow);
    this.bus.emit('stateChanged');
  }

  private applySimRow(rowIdx: number): void {
    const row = this.currentLevel.truthTable[rowIdx];
    if (!row) return;
    for (const [k, v] of Object.entries(row.inputs)) {
      this.manualInputs[k] = v;
    }
    const res = evaluateSingleStep(this.components, this.wires, this.manualInputs, true);
    let passed = !res.noiseGlitch;
    for (const [outId, exp] of Object.entries(row.expected)) {
      if (Boolean(res.actualOutputs[outId]) !== Boolean(exp)) passed = false;
    }
    this.lastRowResults[rowIdx] = {
      rowIndex: rowIdx,
      passed,
      actualOutputs: res.actualOutputs,
      noiseGlitch: res.noiseGlitch,
    };

    evaluateBudgets(this.currentLevel, this.components, this.overclocked);
    this.audio?.playSwitchTick(this.currentLevel.era, passed);
    if (passed) {
      this.audio?.playRowPass();
    } else {
      this.audio?.playError();
    }
    this.rebuildComponentVisuals();
  }

  private finishTruthTableRun(): void {
    this.simRunning = false;
    const full = evaluateFullTruthTable(this.currentLevel, this.components, this.wires, this.overclocked);
    this.lastMetrics = full.metrics;
    this.lastRowResults = full.rowResults;

    if (full.metrics.allPassed) {
      this.audio?.playVictory();
      if (this.tutorialActive) {
        this.tutorialActive = false;
      }
      this.bus.emit('statusMessage', `Circuit verified at ${full.metrics.speedFormatted}!`, 'ok');
    } else {
      this.audio?.playError();
      this.bus.emit('statusMessage', full.metrics.failReason ?? 'Check circuit wiring!', 'warn');
    }
    this.bus.emit('testFinished', full.metrics, full.rowResults);
    this.bus.emit('stateChanged');
  }

  public advanceSimBySeconds(seconds: number): void {
    const steps = Math.max(1, Math.round(seconds * 60));
    const dt = (seconds * 1000) / steps;
    for (let i = 0; i < steps; i++) {
      this.update(0, dt);
    }
  }

  update(_time: number, delta: number): void {
    const dtSec = Math.min(0.05, delta / 1000);
    const speedFactor =
      this.currentLevel.era === 'relay'
        ? 0.9
        : this.currentLevel.era === 'tube'
          ? 2.2
          : this.overclocked
            ? 5.2
            : 3.6;

    this.pulsePhase = (this.pulsePhase + dtSec * speedFactor) % 1;

    // Gentle title background animation
    if (this.bgTile) {
      this.bgTile.tilePositionX += dtSec * 8;
      this.bgTile.tilePositionY += dtSec * 4;
    }

    // Step through truth table automatically when running
    if (this.simRunning) {
      const rowDuration =
        this.currentLevel.era === 'relay' ? 0.65 : this.currentLevel.era === 'tube' ? 0.45 : 0.34;
      this.simTimer += dtSec;
      if (this.simTimer >= rowDuration) {
        this.simTimer = 0;
        if (this.simRowIndex + 1 < this.currentLevel.truthTable.length) {
          this.simRowIndex++;
          this.applySimRow(this.simRowIndex);
          this.bus.emit('stateChanged');
        } else {
          this.finishTruthTableRun();
        }
      }
    }

    this.drawDynamicWiresAndOverlay();
  }

  private computeLayout(): void {
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;

    if (this.bgTile) {
      this.bgTile.setSize(w, h);
    }

    const isNarrow = w < 760;
    const isShort = h < 500;

    // Reserve safe margins for HTML HUD bars and optional tutorial banner
    const tutExtra = this.tutorialActive ? (isShort ? 38 : 48) : 0;
    const topPad = (isShort ? 48 : isNarrow ? 98 : 70) + tutExtra;
    const bottomPad = isShort ? 68 : isNarrow ? 104 : 94;
    const leftPad = isNarrow ? 14 : 24;
    const rightPad = isNarrow ? 14 : isShort ? 228 : 272; // room for right Truth Table panel on desktop/landscape

    const availW = Math.max(220, w - leftPad - rightPad);
    const availH = Math.max(180, h - topPad - bottomPad);

    const cols = this.currentLevel.gridCols;
    const rows = this.currentLevel.gridRows;

    this.tileSize = Math.floor(Math.min(availW / cols, availH / rows, 88));
    this.tileSize = Math.max(38, this.tileSize);

    this.boardW = this.tileSize * cols;
    this.boardH = this.tileSize * rows;

    this.boardX = Math.floor(leftPad + (availW - this.boardW) / 2);
    this.boardY = Math.floor(topPad + (availH - this.boardH) / 2);
  }

  private drawStaticBoard(): void {
    if (!this.boardGfx) return;
    const g = this.boardGfx;
    g.clear();

    const eraColor =
      this.currentLevel.era === 'relay'
        ? 0xf59e0b
        : this.currentLevel.era === 'tube'
          ? 0xfb7185
          : 0x38bdf8;

    // Outer recessed chassis plate
    const pad = 12;
    g.fillStyle(0x070d19, 0.92);
    g.fillRoundedRect(this.boardX - pad, this.boardY - pad, this.boardW + pad * 2, this.boardH + pad * 2, 12);
    g.lineStyle(2, eraColor, 0.55);
    g.strokeRoundedRect(this.boardX - pad, this.boardY - pad, this.boardW + pad * 2, this.boardH + pad * 2, 12);

    // Subtle grid tiles
    const cols = this.currentLevel.gridCols;
    const rows = this.currentLevel.gridRows;
    for (let gx = 0; gx < cols; gx++) {
      for (let gy = 0; gy < rows; gy++) {
        const tx = this.boardX + gx * this.tileSize;
        const ty = this.boardY + gy * this.tileSize;
        const isTerminalCol = gx === 0 || gx === cols - 1;

        g.fillStyle(isTerminalCol ? 0x0d192b : 0x0c1627, isTerminalCol ? 0.85 : 0.72);
        g.fillRoundedRect(tx + 2, ty + 2, this.tileSize - 4, this.tileSize - 4, 6);

        g.lineStyle(1, isTerminalCol ? eraColor : 0x1e3a5f, isTerminalCol ? 0.28 : 0.45);
        g.strokeRoundedRect(tx + 2, ty + 2, this.tileSize - 4, this.tileSize - 4, 6);

        // PCB via solder dot at tile center
        g.fillStyle(0x1e3a5f, 0.55);
        g.fillCircle(tx + this.tileSize / 2, ty + this.tileSize / 2, 2);
      }
    }
  }

  private rebuildComponentVisuals(): void {
    for (const obj of this.compObjects) {
      obj.destroy();
    }
    this.compObjects = [];
    this.pinHitZones = [];
    this.compContainer.removeAll(false);
    this.labelContainer.removeAll(false);

    const ts = this.tileSize;

    for (const comp of this.components) {
      const spec = COMPONENT_CATALOG[comp.kind];
      const rx = this.boardX + comp.gx * ts;
      const ry = this.boardY + comp.gy * ts;
      const rw = spec.width * ts;
      const rh = spec.height * ts;
      const cx = rx + rw / 2;
      const cy = ry + rh / 2;

      const bg = this.add.graphics();

      // Radiator cooling aura
      if (comp.kind === 'radiator') {
        const radiusPx = (spec.coolingRadius ?? 2.6) * ts;
        bg.fillStyle(0x06b6d4, 0.08);
        bg.fillCircle(cx, cy, radiusPx);
        bg.lineStyle(1.5, 0x22d3ee, 0.25);
        bg.strokeCircle(cx, cy, radiusPx);
      }

      // Active / overheat halo
      if (comp.overheated) {
        bg.fillStyle(0xef4444, 0.28);
        bg.fillRoundedRect(rx + 2, ry + 2, rw - 4, rh - 4, 8);
      } else if (comp.active) {
        bg.fillStyle(spec.accentColor, 0.2);
        bg.fillRoundedRect(rx + 3, ry + 3, rw - 6, rh - 6, 8);
      }

      if (comp.kind === 'input' || comp.kind === 'vcc' || comp.kind === 'output') {
        // Diegetic terminal block
        const isOn = comp.kind === 'vcc' ? true : Boolean(comp.active);
        const fillCol =
          comp.kind === 'vcc'
            ? 0x422006
            : comp.kind === 'output'
              ? isOn
                ? 0x064e3b
                : 0x0f172a
              : isOn
                ? 0x0c4a6e
                : 0x0f172a;
        const borderCol =
          comp.noisy
            ? 0xf59e0b
            : isOn
              ? spec.accentColor
              : 0x334155;

        bg.fillStyle(fillCol, 0.96);
        bg.fillRoundedRect(rx + 4, ry + 4, rw - 8, rh - 8, 8);
        bg.lineStyle(2.5, borderCol, 1);
        bg.strokeRoundedRect(rx + 4, ry + 4, rw - 8, rh - 8, 8);

        // LED indicator dot
        const ledColor = comp.kind === 'vcc' ? 0xfacc15 : isOn ? 0x34d399 : 0x334155;
        bg.fillStyle(ledColor, 1);
        bg.fillCircle(cx, cy - ts * 0.16, Math.max(5, ts * 0.1));

        this.compContainer.add(bg);
        this.compObjects.push(bg);

        const lbl = this.add
          .text(cx, cy + ts * 0.16, comp.label ?? spec.shortName, {
            fontFamily: '"Chakra Petch", sans-serif',
            fontSize: `${Math.max(10, Math.floor(ts * 0.18))}px`,
            fontStyle: 'bold',
            color: comp.noisy ? '#fbbf24' : '#e2e8f0',
          })
          .setOrigin(0.5);
        this.labelContainer.add(lbl);
        this.compObjects.push(lbl);

        const stateStr = comp.kind === 'vcc' ? 'ON' : isOn ? '1' : '0';
        const stateTxt = this.add
          .text(cx, cy - ts * 0.16, stateStr, {
            fontFamily: '"Space Mono", monospace',
            fontSize: `${Math.max(9, Math.floor(ts * 0.14))}px`,
            fontStyle: 'bold',
            color: isOn ? '#02120b' : '#94a3b8',
          })
          .setOrigin(0.5);
        this.labelContainer.add(stateTxt);
        this.compObjects.push(stateTxt);
      } else {
        // Placed hardware sprite
        bg.lineStyle(1.5, comp.overheated ? 0xef4444 : spec.accentColor, comp.active ? 0.9 : 0.45);
        bg.strokeRoundedRect(rx + 3, ry + 3, rw - 6, rh - 6, 8);
        this.compContainer.add(bg);
        this.compObjects.push(bg);

        const spr = this.add.image(cx, cy, spec.spriteKey);
        const targetDim = Math.min(rw, rh) * 0.82;
        spr.setDisplaySize(targetDim, targetDim);
        if (comp.kind.endsWith('_nc')) {
          spr.setTint(0xffc7a0);
        }
        this.compContainer.add(spr);
        this.compObjects.push(spr);

        // Compact badge tag on bottom of component
        const tag = this.add
          .text(cx, ry + rh - 9, spec.shortName.toUpperCase(), {
            fontFamily: '"Space Mono", monospace',
            fontSize: `${Math.max(8, Math.floor(ts * 0.14))}px`,
            fontStyle: 'bold',
            color: '#f8fafc',
            backgroundColor: '#070d19cc',
            padding: { left: 3, right: 3, top: 1, bottom: 1 },
          })
          .setOrigin(0.5, 0.5);
        this.labelContainer.add(tag);
        this.compObjects.push(tag);

        // Heat badge if hot
        if ((comp.localHeatC ?? 0) >= 12) {
          const heatTxt = this.add
            .text(rx + rw - 6, ry + 8, `${comp.localHeatC}°C`, {
              fontFamily: '"Space Mono", monospace',
              fontSize: `${Math.max(8, Math.floor(ts * 0.13))}px`,
              fontStyle: 'bold',
              color: comp.overheated ? '#fecaca' : '#fdba74',
              backgroundColor: comp.overheated ? '#991b1bdd' : '#431407cc',
              padding: { left: 2, right: 2, top: 0, bottom: 0 },
            })
            .setOrigin(1, 0.5);
          this.labelContainer.add(heatTxt);
          this.compObjects.push(heatTxt);
        }
      }

      // Draw interactive pins
      for (const pin of spec.pins) {
        const px = rx + pin.rx * rw;
        const py = ry + pin.ry * rh;
        this.pinHitZones.push({
          compId: comp.id,
          pinId: pin.id,
          dir: pin.dir,
          x: px,
          y: py,
          label: pin.label,
        });

        const pinEnergized =
          pin.dir === 'out'
            ? Boolean(comp.outputValues?.[pin.id])
            : Boolean(comp.inputValues?.[pin.id]);

        const pinG = this.add.graphics();
        pinG.fillStyle(pinEnergized ? 0x34d399 : pin.dir === 'out' ? 0x38bdf8 : 0xf59e0b, 1);
        pinG.fillCircle(px, py, Math.max(5.5, ts * 0.085));
        pinG.lineStyle(2, 0x070d19, 1);
        pinG.strokeCircle(px, py, Math.max(5.5, ts * 0.085));
        this.compContainer.add(pinG);
        this.compObjects.push(pinG);

        if (comp.kind !== 'input' && comp.kind !== 'vcc' && comp.kind !== 'output') {
          const offsetX = pin.dir === 'in' ? 10 : -10;
          const alignX = pin.dir === 'in' ? 0 : 1;
          const pTxt = this.add
            .text(px + offsetX, py, pin.label, {
              fontFamily: '"Space Mono", monospace',
              fontSize: `${Math.max(8, Math.floor(ts * 0.13))}px`,
              fontStyle: 'bold',
              color: '#f8fafc',
              backgroundColor: '#020617cc',
              padding: { left: 2, right: 2, top: 0, bottom: 0 },
            })
            .setOrigin(alignX, 0.5);
          this.labelContainer.add(pTxt);
          this.compObjects.push(pTxt);
        }
      }
    }
  }

  private getPinPos(compId: string, pinId: string): PinWorldPos | undefined {
    return this.pinHitZones.find((p) => p.compId === compId && p.pinId === pinId);
  }

  private computeManhattanPoints(x1: number, y1: number, x2: number, y2: number, offsetIdx: number): { x: number; y: number }[] {
    const laneOffset = ((offsetIdx % 5) - 2) * 7;
    const midX = Math.round((x1 + x2) / 2) + laneOffset;
    if (x2 >= x1 + 12) {
      return [
        { x: x1, y: y1 },
        { x: midX, y: y1 },
        { x: midX, y: y2 },
        { x: x2, y: y2 },
      ];
    }
    // Loop around vertically if target is to the left of source
    const stub = 18;
    const midY = (y1 + y2) / 2 + (y1 <= y2 ? -this.tileSize * 0.55 : this.tileSize * 0.55);
    return [
      { x: x1, y: y1 },
      { x: x1 + stub, y: y1 },
      { x: x1 + stub, y: midY },
      { x: x2 - stub, y: midY },
      { x: x2 - stub, y: y2 },
      { x: x2, y: y2 },
    ];
  }

  private drawDynamicWiresAndOverlay(): void {
    if (!this.wireGfx || !this.pulseGfx || !this.overlayGfx) return;
    const wg = this.wireGfx;
    const pg = this.pulseGfx;
    const og = this.overlayGfx;
    wg.clear();
    pg.clear();
    og.clear();

    // Draw all wires with glowing traces + animated signal packets
    this.wires.forEach((w, idx) => {
      const from = this.getPinPos(w.fromCompId, w.fromPinId);
      const to = this.getPinPos(w.toCompId, w.toPinId);
      if (!from || !to) return;

      const pts = this.computeManhattanPoints(from.x, from.y, to.x, to.y, idx);
      const baseColor = w.noisy
        ? 0xf59e0b
        : w.energized
          ? this.overclocked
            ? 0xc084fc
            : 0x34d399
          : 0x334155;

      // Outer glow for energized or noisy wires
      if (w.energized || w.noisy) {
        wg.lineStyle(7, baseColor, 0.24);
        wg.beginPath();
        wg.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) wg.lineTo(pts[i].x, pts[i].y);
        wg.strokePath();
      }

      wg.lineStyle(3, baseColor, 0.95);
      wg.beginPath();
      wg.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) wg.lineTo(pts[i].x, pts[i].y);
      wg.strokePath();

      // Animated pulse packets along energized or noisy wires
      if (w.energized || w.noisy) {
        this.drawPulseAlongPath(pg, pts, this.pulsePhase, w.noisy ? 0xfef08a : 0xffffff);
        this.drawPulseAlongPath(pg, pts, (this.pulsePhase + 0.5) % 1, w.noisy ? 0xf59e0b : baseColor);
      }
    });

    // Pending wire preview
    if (this.pendingWireStart) {
      const s = this.pendingWireStart;
      og.lineStyle(3, 0x38bdf8, 0.85);
      og.beginPath();
      og.moveTo(s.x, s.y);
      og.lineTo(this.pointerWorld.x, this.pointerWorld.y);
      og.strokePath();
      og.fillStyle(0x38bdf8, 0.35);
      og.fillCircle(s.x, s.y, 12);
    }

    // Placement ghost preview
    if (!this.isTitleDemo && this.hoverTile && this.toolMode !== 'wire' && this.toolMode !== 'erase') {
      const spec = COMPONENT_CATALOG[this.toolMode];
      const canPlace = this.canPlaceAt(this.toolMode, this.hoverTile.gx, this.hoverTile.gy);
      const gx = this.boardX + this.hoverTile.gx * this.tileSize;
      const gy = this.boardY + this.hoverTile.gy * this.tileSize;
      const gw = spec.width * this.tileSize;
      const gh = spec.height * this.tileSize;

      og.fillStyle(canPlace ? 0x38bdf8 : 0xef4444, 0.18);
      og.fillRoundedRect(gx + 2, gy + 2, gw - 4, gh - 4, 8);
      og.lineStyle(2, canPlace ? 0x38bdf8 : 0xef4444, 0.9);
      og.strokeRoundedRect(gx + 2, gy + 2, gw - 4, gh - 4, 8);
    }

    // Interactive Level 1 Tutorial Spotlight Highlights
    if (!this.isTitleDemo && this.tutorialActive && this.currentLevel.tutorialSteps) {
      const step = this.currentLevel.tutorialSteps[this.tutorialStepIndex];
      const pulseAlpha = 0.55 + 0.45 * Math.sin(this.pulsePhase * Math.PI * 2);
      if (step?.highlightTile) {
        const ht = step.highlightTile;
        const hx = this.boardX + ht.gx * this.tileSize;
        const hy = this.boardY + ht.gy * this.tileSize;
        const hw = (ht.w ?? 1) * this.tileSize;
        const hh = (ht.h ?? 1) * this.tileSize;
        og.fillStyle(0x38bdf8, 0.14 * pulseAlpha);
        og.fillRoundedRect(hx + 2, hy + 2, hw - 4, hh - 4, 10);
        og.lineStyle(3, 0x38bdf8, pulseAlpha);
        og.strokeRoundedRect(hx + 2, hy + 2, hw - 4, hh - 4, 10);
      }
      if (step?.highlightWire) {
        const hw = step.highlightWire;
        const firstRelay = this.components.find((c) => c.kind === 'relay');
        const fromId = hw.fromId === '__first_relay__' ? firstRelay?.id ?? '' : hw.fromId;
        const toId = hw.toId === '__first_relay__' ? firstRelay?.id ?? '' : hw.toId;
        const from = this.getPinPos(fromId, hw.fromPin);
        const to = this.getPinPos(toId, hw.toPin);
        if (from && to) {
          og.lineStyle(3, 0x38bdf8, 0.45 * pulseAlpha);
          og.beginPath();
          og.moveTo(from.x, from.y);
          og.lineTo(to.x, to.y);
          og.strokePath();

          og.lineStyle(3, 0xfacc15, pulseAlpha);
          og.strokeCircle(from.x, from.y, 13 + 3 * pulseAlpha);
          og.strokeCircle(to.x, to.y, 13 + 3 * pulseAlpha);
        }
      }
    }
  }

  private drawPulseAlongPath(
    g: Phaser.GameObjects.Graphics,
    pts: { x: number; y: number }[],
    tNorm: number,
    color: number,
  ): void {
    let totalLen = 0;
    const segLens: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      segLens.push(d);
      totalLen += d;
    }
    if (totalLen <= 1) return;
    let target = tNorm * totalLen;
    for (let i = 0; i < segLens.length; i++) {
      if (target <= segLens[i] || i === segLens.length - 1) {
        const ratio = segLens[i] > 0 ? target / segLens[i] : 0;
        const px = pts[i].x + (pts[i + 1].x - pts[i].x) * ratio;
        const py = pts[i].y + (pts[i + 1].y - pts[i].y) * ratio;
        g.fillStyle(color, 0.95);
        g.fillCircle(px, py, 3.8);
        return;
      }
      target -= segLens[i];
    }
  }

  private updateHoverTile(wx: number, wy: number): void {
    const gx = Math.floor((wx - this.boardX) / this.tileSize);
    const gy = Math.floor((wy - this.boardY) / this.tileSize);
    if (gx >= 0 && gx < this.currentLevel.gridCols && gy >= 0 && gy < this.currentLevel.gridRows) {
      this.hoverTile = { gx, gy };
    } else {
      this.hoverTile = null;
    }
  }

  private findPinAt(wx: number, wy: number): PinWorldPos | null {
    const hitRadius = Math.max(18, this.tileSize * 0.28);
    let best: PinWorldPos | null = null;
    let bestDist = hitRadius;
    for (const p of this.pinHitZones) {
      const d = Math.hypot(wx - p.x, wy - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  private findComponentAt(gx: number, gy: number): PlacedComponent | null {
    for (const c of this.components) {
      const spec = COMPONENT_CATALOG[c.kind];
      if (gx >= c.gx && gx < c.gx + spec.width && gy >= c.gy && gy < c.gy + spec.height) {
        return c;
      }
    }
    return null;
  }

  private findWireAt(wx: number, wy: number): Wire | null {
    for (let idx = 0; idx < this.wires.length; idx++) {
      const w = this.wires[idx];
      const from = this.getPinPos(w.fromCompId, w.fromPinId);
      const to = this.getPinPos(w.toCompId, w.toPinId);
      if (!from || !to) continue;
      const pts = this.computeManhattanPoints(from.x, from.y, to.x, to.y, idx);
      for (let i = 0; i < pts.length - 1; i++) {
        if (this.pointToSegmentDist(wx, wy, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) < 10) {
          return w;
        }
      }
    }
    return null;
  }

  private pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  private canPlaceAt(kind: ComponentKind, gx: number, gy: number): boolean {
    const spec = COMPONENT_CATALOG[kind];
    // Keep columns 0 and cols-1 reserved for fixed terminals
    if (gx < 1 || gy < 0 || gx + spec.width > this.currentLevel.gridCols - 1 || gy + spec.height > this.currentLevel.gridRows) {
      return false;
    }
    for (let x = gx; x < gx + spec.width; x++) {
      for (let y = gy; y < gy + spec.height; y++) {
        if (this.findComponentAt(x, y)) return false;
      }
    }
    return true;
  }

  private handleRightClick(wx: number, wy: number): void {
    if (this.pendingWireStart) {
      this.pendingWireStart = null;
      return;
    }
    this.eraseAt(wx, wy);
  }

  private eraseAt(wx: number, wy: number): void {
    const gx = Math.floor((wx - this.boardX) / this.tileSize);
    const gy = Math.floor((wy - this.boardY) / this.tileSize);
    const comp = this.findComponentAt(gx, gy);
    if (comp && !comp.locked) {
      this.components = this.components.filter((c) => c.id !== comp.id);
      this.wires = this.wires.filter((w) => w.fromCompId !== comp.id && w.toCompId !== comp.id);
      this.audio?.playErase();
      this.recomputeLiveState();
      this.rebuildComponentVisuals();
      this.bus.emit('stateChanged');
      return;
    }
    const wire = this.findWireAt(wx, wy);
    if (wire) {
      this.wires = this.wires.filter((w) => w.id !== wire.id);
      this.audio?.playErase();
      this.recomputeLiveState();
      this.rebuildComponentVisuals();
      this.bus.emit('stateChanged');
    }
  }

  private handleBoardClick(wx: number, wy: number): void {
    if (this.simRunning) {
      this.stopSimulation();
    }

    if (this.toolMode === 'erase') {
      this.eraseAt(wx, wy);
      return;
    }

    // 1. Check if clicking a pin (works in Wire mode OR anytime a wire is already pending!)
    const pin = this.findPinAt(wx, wy);
    if (pin && (this.toolMode === 'wire' || this.pendingWireStart !== null)) {
      this.handlePinClick(pin);
      return;
    }

    // 2. Check if clicking an Input terminal body to toggle manual 0/1 test signal
    const gx = Math.floor((wx - this.boardX) / this.tileSize);
    const gy = Math.floor((wy - this.boardY) / this.tileSize);
    const hitComp = this.findComponentAt(gx, gy);
    if (hitComp && hitComp.kind === 'input' && this.toolMode === 'wire' && !this.pendingWireStart) {
      this.manualInputs[hitComp.id] = !this.manualInputs[hitComp.id];
      this.audio?.playSwitchTick(this.currentLevel.era, this.manualInputs[hitComp.id]);
      this.recomputeLiveState();
      this.rebuildComponentVisuals();
      this.bus.emit('stateChanged');
      return;
    }

    // 3. If in wire mode and clicking an existing wire (not near a pin), remove it
    if (this.toolMode === 'wire') {
      if (this.pendingWireStart) {
        this.pendingWireStart = null;
        return;
      }
      const wire = this.findWireAt(wx, wy);
      if (wire) {
        this.wires = this.wires.filter((w) => w.id !== wire.id);
        this.audio?.playErase();
        this.recomputeLiveState();
        this.rebuildComponentVisuals();
        this.bus.emit('stateChanged');
      }
      return;
    }

    // 4. Component placement mode
    const kind = this.toolMode as ComponentKind;
    if (this.canPlaceAt(kind, gx, gy)) {
      const newComp: PlacedComponent = {
        id: `c_${this.compIdSeq++}`,
        kind,
        gx,
        gy,
      };
      this.components.push(newComp);
      this.audio?.playPlace(this.currentLevel.era);
      // Auto-switch to wire tool after placing in tutorial so player can wire smoothly
      if (this.tutorialActive && this.tutorialStepIndex === 1) {
        this.toolMode = 'wire';
      }
      this.recomputeLiveState();
      this.rebuildComponentVisuals();
      this.checkTutorialAdvance();
      this.bus.emit('stateChanged');
    } else {
      this.audio?.playError();
      this.bus.emit('statusMessage', 'Place components on open inner board tiles.', 'warn');
    }
  }

  private handlePinClick(pin: PinWorldPos): void {
    if (!this.pendingWireStart) {
      this.pendingWireStart = pin;
      this.audio?.playWireSnap();
      return;
    }

    const start = this.pendingWireStart;
    this.pendingWireStart = null;

    if (start.compId === pin.compId) {
      return;
    }
    if (start.dir === pin.dir) {
      this.audio?.playError();
      this.bus.emit('statusMessage', 'Connect an Output pin (blue) to an Input pin (amber)!', 'warn');
      return;
    }

    const from = start.dir === 'out' ? start : pin;
    const to = start.dir === 'in' ? start : pin;

    // Avoid duplicate wire
    const exists = this.wires.some(
      (w) =>
        w.fromCompId === from.compId &&
        w.fromPinId === from.pinId &&
        w.toCompId === to.compId &&
        w.toPinId === to.pinId,
    );
    if (exists) {
      this.bus.emit('statusMessage', 'Wire already connected there.', 'info');
      return;
    }

    this.wires.push({
      id: `w_${this.wireIdSeq++}`,
      fromCompId: from.compId,
      fromPinId: from.pinId,
      toCompId: to.compId,
      toPinId: to.pinId,
    });
    this.audio?.playWireSnap();
    this.recomputeLiveState();
    this.rebuildComponentVisuals();
    this.checkTutorialAdvance();
    this.bus.emit('stateChanged');
  }

  private recomputeLiveState(): void {
    evaluateSingleStep(this.components, this.wires, this.manualInputs, false);
    const full = evaluateFullTruthTable(this.currentLevel, this.components, this.wires, this.overclocked);
    this.lastMetrics = full.metrics;
    // Restore live manual input visual state after full truth table check
    evaluateSingleStep(this.components, this.wires, this.manualInputs, false);
  }

  private checkTutorialAdvance(): void {
    if (!this.tutorialActive || !this.currentLevel.tutorialSteps) return;
    const steps = this.currentLevel.tutorialSteps;
    let idx = this.tutorialStepIndex;

    const firstRelay = this.components.find((c) => c.kind === 'relay');
    const hasWire = (fromId: string, fromPin: string, toId: string, toPin: string) =>
      this.wires.some(
        (w) => w.fromCompId === fromId && w.fromPinId === fromPin && w.toCompId === toId && w.toPinId === toPin,
      );

    if (idx === 0 && (this.toolMode === 'relay' || firstRelay)) idx = 1;
    if (idx === 1 && firstRelay) idx = 2;
    if (idx === 2 && firstRelay && hasWire('in_a', 'out', firstRelay.id, 'coil')) idx = 3;
    if (idx === 3 && firstRelay && hasWire('vcc_1', 'out', firstRelay.id, 'in')) idx = 4;
    if (idx === 4 && firstRelay && hasWire(firstRelay.id, 'out', 'out_y', 'in')) idx = 5;

    if (idx !== this.tutorialStepIndex && idx < steps.length) {
      this.tutorialStepIndex = idx;
      this.bus.emit('tutorialProgress', idx);
    }
  }

  public getEraAccentHex(): string {
    return ERAS[this.currentLevel.era].accentHex;
  }
}
