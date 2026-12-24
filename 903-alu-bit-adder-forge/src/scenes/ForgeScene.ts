import Phaser from 'phaser';
import { computeAlu8, toBinary8, toSigned8 } from '../aluLogic';
import { STAGES } from '../curriculum';
import { gameAudio } from '../audioManager';
import type { UiController } from '../uiController';
import type {
  GameHandle,
  PinDef,
  PlacedWire,
  SaveData,
  ScreenState,
  StageConfig,
  TelemetryFlags,
  WireSpec
} from '../types';

interface BoardRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface SwitchButton {
  id: string;
  label: string;
  nx: number;
  ny: number;
  nw: number;
  nh: number;
  getValue: () => number;
  toggle: () => void;
  colorOn: number;
}

interface ChipVisual {
  key: string; // texture key or 'box'
  label: string;
  sublabel?: string;
  nx: number;
  ny: number;
  nw: number;
  nh: number;
  accent: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

export class ForgeScene extends Phaser.Scene {
  private ui: UiController;
  private saveData: SaveData;
  private onPersist: (stageIndex: number, score: number) => void;

  // Game progression state
  private screenState: ScreenState = 'title';
  private stageIndex = 1;
  private phase: 'wiring' | 'testing' | 'complete' = 'wiring';
  private subStep = 0; // sub-goals in Stage 4, 5, 6
  private score = 0;
  private lives = 3;
  private paused = false;
  private timeLeft = 0;
  private elapsed = 0;

  // Board geometry & graphics layers
  private bgTile!: Phaser.GameObjects.TileSprite;
  private boardGfx!: Phaser.GameObjects.Graphics;
  private wireGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private labelPool: Phaser.GameObjects.Text[] = [];
  private spritePool: Phaser.GameObjects.Image[] = [];
  private switchTexts: Map<string, Phaser.GameObjects.Text> = new Map();
  private sumLedTexts: Phaser.GameObjects.Text[] = [];

  private boardRect: BoardRect = { x: 40, y: 80, w: 800, h: 520 };

  // Interactive circuit elements for current stage
  private pins: PinDef[] = [];
  private requiredWires: WireSpec[] = [];
  private placedWires: PlacedWire[] = [];
  private switches: SwitchButton[] = [];
  private chips: ChipVisual[] = [];

  // Bit / switch states
  private bitA = 0; // Stage 1-2 single bit
  private bitB = 0;
  private bitCin = 0;
  private byteA = 0; // Stage 3-6 8-bit values
  private byteB = 0;
  private subMode = false;

  // Power interference hazard (Stage 5 & 6)
  private powerOutageActive = false;
  private powerRestored = false;
  private outageTimer = 0;
  private flickerPhase = 0;

  // Overflow trap state (Stage 5 & 6)
  private overflowCaught = false;

  // Pointer drag / tap-to-wire state
  private draggingPinId: string | null = null;
  private dragPointerX = 0;
  private dragPointerY = 0;
  private selectedPinId: string | null = null;
  private resetFlashTimer = 0;
  private stageAdvanceTimer = 0;

  // Particles
  private sparks: SparkParticle[] = [];

  // Cached flags
  private currentFlags: TelemetryFlags = {
    zero: true,
    negative: false,
    carry: false,
    overflow: false
  };

  constructor(
    ui: UiController,
    saveData: SaveData,
    onPersist: (stageIndex: number, score: number) => void
  ) {
    super({ key: 'ForgeScene' });
    this.ui = ui;
    this.saveData = saveData;
    this.onPersist = onPersist;
  }

  preload(): void {
    this.load.image('pcb_board', 'assets/backgrounds/pcb_board.png');
    this.load.image('gate_xor', 'assets/sprites/gate_xor.png');
    this.load.image('gate_and', 'assets/sprites/gate_and.png');
    this.load.image('gate_or', 'assets/sprites/gate_or.png');
    this.load.image('battery_module', 'assets/sprites/battery_module.png');
    this.load.image('rocket_craft', 'assets/sprites/rocket_craft.png');
  }

  create(): void {
    this.bgTile = this.add
      .tileSprite(0, 0, this.scale.width, this.scale.height, 'pcb_board')
      .setOrigin(0, 0)
      .setTint(0xcbd5e1)
      .setAlpha(0.75);

    this.boardGfx = this.add.graphics();
    this.wireGfx = this.add.graphics();
    this.fxGfx = this.add.graphics();

    this.updateLayout(this.scale.width, this.scale.height);

    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.updateLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
    });

    this.setupInput();
    this.loadStage(1, false);
    this.screenState = 'title';
  }

  private setupInput(): void {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screenState !== 'playing' || this.ui.isModalBlocking() || this.resetFlashTimer > 0) {
        return;
      }
      void gameAudio.initAndUnlock();

      // 1. Check switches first
      const sw = this.hitTestSwitch(pointer.x, pointer.y);
      if (sw) {
        sw.toggle();
        gameAudio.play('switch_click', { volume: 0.7, jitter: 0.06 });
        this.selectedPinId = null;
        this.draggingPinId = null;
        this.onCircuitStateChanged();
        return;
      }

      // 2. Check pins
      const pin = this.hitTestPin(pointer.x, pointer.y);
      if (pin) {
        if (this.selectedPinId && this.selectedPinId !== pin.id) {
          this.attemptConnectPins(this.selectedPinId, pin.id);
          this.selectedPinId = null;
          this.draggingPinId = null;
          return;
        }
        this.draggingPinId = pin.id;
        this.selectedPinId = pin.id;
        this.dragPointerX = pointer.x;
        this.dragPointerY = pointer.y;
        gameAudio.play('switch_click', { volume: 0.35, rate: 1.35 });
      } else {
        this.selectedPinId = null;
        this.draggingPinId = null;
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.draggingPinId) {
        this.dragPointerX = pointer.x;
        this.dragPointerY = pointer.y;
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!this.draggingPinId) return;
      const startId = this.draggingPinId;
      this.draggingPinId = null;

      const targetPin = this.hitTestPin(pointer.x, pointer.y);
      if (targetPin && targetPin.id !== startId) {
        this.attemptConnectPins(startId, targetPin.id);
        this.selectedPinId = null;
      }
    });
  }

  public startCampaign(): void {
    this.score = 0;
    this.lives = 3;
    this.screenState = 'playing';
    this.loadStage(1, true);
  }

  public onConceptClosed(): void {
    this.syncUi();
  }

  public getStageIndex(): number {
    return this.stageIndex;
  }

  public getScore(): number {
    return this.score;
  }

  public setPaused(val: boolean): void {
    this.paused = val;
  }

  public getPublicState(): GameHandle['state'] {
    const cfg = this.getCurrentStageConfig();
    return {
      screen: this.screenState,
      score: this.score,
      lives: this.lives,
      stage: this.stageIndex,
      stageName: cfg.name,
      phase: this.phase,
      wiresPlaced: this.placedWires.length,
      wiresRequired: this.requiredWires.length,
      powerOutageActive: this.powerOutageActive,
      flags: { ...this.currentFlags },
      player: {
        x: Math.round(this.boardRect.x + this.boardRect.w * 0.5),
        y: Math.round(this.boardRect.y + this.boardRect.h * 0.5)
      }
    };
  }

  public stepSim(seconds: number): void {
    const dt = Math.max(0.016, Math.min(seconds, 5));
    const steps = Math.max(1, Math.round(dt / 0.016));
    const stepDt = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.tickSimulation(stepDt);
    }
    this.redrawAll();
  }

  private getCurrentStageConfig(): StageConfig {
    return STAGES[Math.max(0, Math.min(STAGES.length - 1, this.stageIndex - 1))];
  }

  public loadStage(index: number, showConceptModal: boolean): void {
    this.stageIndex = Math.max(1, Math.min(STAGES.length, index));
    const cfg = this.getCurrentStageConfig();

    this.phase = 'wiring';
    this.subStep = 0;
    this.placedWires = [];
    this.draggingPinId = null;
    this.selectedPinId = null;
    this.resetFlashTimer = 0;
    this.stageAdvanceTimer = 0;
    this.timeLeft = cfg.timeLimitSec;
    this.powerOutageActive = false;
    this.powerRestored = false;
    this.outageTimer = 0;
    this.overflowCaught = false;

    this.bitA = 0;
    this.bitB = 0;
    this.bitCin = 0;
    this.byteA = 0;
    this.byteB = 0;
    this.subMode = false;

    this.buildStageBoard(cfg);
    this.rebuildStaticVisuals();
    this.onCircuitStateChanged();

    if (showConceptModal && this.screenState === 'playing') {
      this.ui.showConcept(cfg.concept);
    }
  }

  public resetCurrentBoard(fromError: boolean): void {
    if (this.stageAdvanceTimer > 0) return;
    if (fromError) {
      this.placedWires = [];
      this.phase = 'wiring';
      this.powerRestored = false;
    } else {
      this.placedWires = [];
      this.phase = 'wiring';
      this.powerRestored = false;
      this.ui.showToast('Board wires cleared — ready to rewire!', 'warn', 1600);
    }
    this.draggingPinId = null;
    this.selectedPinId = null;
    this.onCircuitStateChanged();
  }

  private buildStageBoard(cfg: StageConfig): void {
    this.pins = [];
    this.requiredWires = [];
    this.switches = [];
    this.chips = [];

    if (cfg.mode === 'half-adder') {
      this.switches = [
        {
          id: 'sw_a',
          label: 'INPUT A',
          nx: 0.1,
          ny: 0.3,
          nw: 0.13,
          nh: 0.16,
          getValue: () => this.bitA,
          toggle: () => {
            this.bitA = this.bitA ^ 1;
          },
          colorOn: 0x38bdf8
        },
        {
          id: 'sw_b',
          label: 'INPUT B',
          nx: 0.1,
          ny: 0.68,
          nw: 0.13,
          nh: 0.16,
          getValue: () => this.bitB,
          toggle: () => {
            this.bitB = this.bitB ^ 1;
          },
          colorOn: 0x38bdf8
        }
      ];

      this.chips = [
        {
          key: 'gate_xor',
          label: 'XOR GATE',
          sublabel: 'Computes SUM',
          nx: 0.5,
          ny: 0.3,
          nw: 0.22,
          nh: 0.28,
          accent: 0x38bdf8
        },
        {
          key: 'gate_and',
          label: 'AND GATE',
          sublabel: 'Computes CARRY',
          nx: 0.5,
          ny: 0.7,
          nw: 0.22,
          nh: 0.28,
          accent: 0xf59e0b
        },
        {
          key: 'box',
          label: 'SUM OUT',
          sublabel: 'Bit 0',
          nx: 0.86,
          ny: 0.3,
          nw: 0.15,
          nh: 0.18,
          accent: 0x38bdf8
        },
        {
          key: 'box',
          label: 'CARRY OUT',
          sublabel: 'Bit 1 (×2)',
          nx: 0.86,
          ny: 0.7,
          nw: 0.15,
          nh: 0.18,
          accent: 0xf59e0b
        }
      ];

      this.pins = [
        { id: 'in_a', label: 'A', nx: 0.19, ny: 0.3, dir: 'out' },
        { id: 'in_b', label: 'B', nx: 0.19, ny: 0.68, dir: 'out' },

        { id: 'xor_in1', label: 'IN1', nx: 0.37, ny: 0.24, dir: 'in' },
        { id: 'xor_in2', label: 'IN2', nx: 0.37, ny: 0.36, dir: 'in' },
        { id: 'xor_out', label: 'OUT', nx: 0.63, ny: 0.3, dir: 'out' },

        { id: 'and_in1', label: 'IN1', nx: 0.37, ny: 0.64, dir: 'in' },
        { id: 'and_in2', label: 'IN2', nx: 0.37, ny: 0.76, dir: 'in' },
        { id: 'and_out', label: 'OUT', nx: 0.63, ny: 0.7, dir: 'out' },

        { id: 'led_sum', label: 'SUM', nx: 0.755, ny: 0.3, dir: 'in' },
        { id: 'led_carry', label: 'CARRY', nx: 0.755, ny: 0.7, dir: 'in' }
      ];

      this.requiredWires = [
        { from: 'in_a', to: 'xor_in1', hint: 'Step 1/6: Drag a wire from Input A to XOR Gate IN1.' },
        { from: 'in_b', to: 'xor_in2', hint: 'Step 2/6: Drag a wire from Input B to XOR Gate IN2.' },
        { from: 'in_a', to: 'and_in1', hint: 'Step 3/6: Connect Input A to AND Gate IN1.' },
        { from: 'in_b', to: 'and_in2', hint: 'Step 4/6: Connect Input B to AND Gate IN2.' },
        { from: 'xor_out', to: 'led_sum', hint: 'Step 5/6: Connect XOR OUT to the SUM Output LED.' },
        { from: 'and_out', to: 'led_carry', hint: 'Step 6/6: Connect AND OUT to the CARRY Output LED.' }
      ];
    } else if (cfg.mode === 'full-adder') {
      this.switches = [
        {
          id: 'sw_a',
          label: 'INPUT A',
          nx: 0.09,
          ny: 0.22,
          nw: 0.12,
          nh: 0.15,
          getValue: () => this.bitA,
          toggle: () => {
            this.bitA = this.bitA ^ 1;
          },
          colorOn: 0x38bdf8
        },
        {
          id: 'sw_b',
          label: 'INPUT B',
          nx: 0.09,
          ny: 0.5,
          nw: 0.12,
          nh: 0.15,
          getValue: () => this.bitB,
          toggle: () => {
            this.bitB = this.bitB ^ 1;
          },
          colorOn: 0x38bdf8
        },
        {
          id: 'sw_cin',
          label: 'CARRY-IN',
          nx: 0.09,
          ny: 0.78,
          nw: 0.12,
          nh: 0.15,
          getValue: () => this.bitCin,
          toggle: () => {
            this.bitCin = this.bitCin ^ 1;
          },
          colorOn: 0xf59e0b
        }
      ];

      this.chips = [
        {
          key: 'box',
          label: 'HALF-ADDER 1',
          sublabel: 'A + B → S1, C1',
          nx: 0.31,
          ny: 0.36,
          nw: 0.18,
          nh: 0.28,
          accent: 0x38bdf8
        },
        {
          key: 'box',
          label: 'HALF-ADDER 2',
          sublabel: 'S1 + Cin → SUM, C2',
          nx: 0.61,
          ny: 0.3,
          nw: 0.18,
          nh: 0.26,
          accent: 0x38bdf8
        },
        {
          key: 'gate_or',
          label: 'OR GATE',
          sublabel: 'C1 OR C2 → Cout',
          nx: 0.61,
          ny: 0.72,
          nw: 0.2,
          nh: 0.26,
          accent: 0x10b981
        },
        {
          key: 'box',
          label: 'SUM',
          sublabel: 'Final Bit',
          nx: 0.89,
          ny: 0.3,
          nw: 0.13,
          nh: 0.17,
          accent: 0x38bdf8
        },
        {
          key: 'box',
          label: 'COUT',
          sublabel: 'Next Lane',
          nx: 0.89,
          ny: 0.72,
          nw: 0.13,
          nh: 0.17,
          accent: 0xf59e0b
        }
      ];

      this.pins = [
        { id: 'cin_out', label: 'Cin', nx: 0.17, ny: 0.78, dir: 'out' },
        { id: 'ha1_s1', label: 'S1', nx: 0.41, ny: 0.29, dir: 'out' },
        { id: 'ha1_c1', label: 'C1', nx: 0.41, ny: 0.43, dir: 'out' },

        { id: 'ha2_ina', label: 'InA', nx: 0.51, ny: 0.24, dir: 'in' },
        { id: 'ha2_inb', label: 'InB', nx: 0.51, ny: 0.36, dir: 'in' },
        { id: 'ha2_sum', label: 'Sum', nx: 0.71, ny: 0.24, dir: 'out' },
        { id: 'ha2_c2', label: 'C2', nx: 0.71, ny: 0.36, dir: 'out' },

        { id: 'or_in1', label: 'In1', nx: 0.49, ny: 0.66, dir: 'in' },
        { id: 'or_in2', label: 'In2', nx: 0.49, ny: 0.78, dir: 'in' },
        { id: 'or_out', label: 'Out', nx: 0.73, ny: 0.72, dir: 'out' },

        { id: 'led_sum', label: 'SUM', nx: 0.81, ny: 0.3, dir: 'in' },
        { id: 'led_cout', label: 'COUT', nx: 0.81, ny: 0.72, dir: 'in' }
      ];

      this.requiredWires = [
        { from: 'ha1_s1', to: 'ha2_ina', hint: 'Wire Half-Adder 1 Sum (S1) into Half-Adder 2 InA.' },
        { from: 'cin_out', to: 'ha2_inb', hint: 'Wire Carry-In (Cin) into Half-Adder 2 InB.' },
        { from: 'ha1_c1', to: 'or_in1', hint: 'Wire Half-Adder 1 Carry (C1) into OR Gate In1.' },
        { from: 'ha2_c2', to: 'or_in2', hint: 'Wire Half-Adder 2 Carry (C2) into OR Gate In2.' },
        { from: 'ha2_sum', to: 'led_sum', hint: 'Wire Half-Adder 2 Sum to the SUM Output LED.' },
        { from: 'or_out', to: 'led_cout', hint: 'Wire OR Gate Out to the COUT Output LED.' }
      ];
    } else {
      // Stages 3, 4, 5, 6: Full 8-Bit Ripple-Carry ALU Board!
      this.build8BitBoard(cfg);
    }
  }

  private build8BitBoard(cfg: StageConfig): void {
    // 8 lanes: Bit 7 on left (index 0 visually) -> Bit 0 on right (index 7 visually)
    const leftMargin = cfg.mode === 'ripple-8bit' ? 0.14 : 0.2;
    const rightMargin = 0.94;
    const span = rightMargin - leftMargin;
    const step = span / 8;

    for (let bit = 0; bit < 8; bit++) {
      const col = 7 - bit; // Bit 7 is col 0, Bit 0 is col 7
      const cx = leftMargin + step * (col + 0.5);

      this.switches.push(
        {
          id: `sw_a_${bit}`,
          label: `A${bit}`,
          nx: cx,
          ny: 0.21,
          nw: step * 0.72,
          nh: 0.11,
          getValue: () => (this.byteA >> bit) & 1,
          toggle: () => {
            this.byteA ^= 1 << bit;
          },
          colorOn: 0x38bdf8
        },
        {
          id: `sw_b_${bit}`,
          label: `B${bit}`,
          nx: cx,
          ny: 0.35,
          nw: step * 0.72,
          nh: 0.11,
          getValue: () => (this.byteB >> bit) & 1,
          toggle: () => {
            this.byteB ^= 1 << bit;
          },
          colorOn: 0x38bdf8
        }
      );

      this.chips.push({
        key: 'box',
        label: `FA${bit}`,
        sublabel: bit === 7 && cfg.mode !== 'ripple-8bit' ? '-128' : `${1 << bit}`,
        nx: cx,
        ny: 0.57,
        nw: step * 0.68,
        nh: 0.18,
        accent: bit >= 4 ? 0x38bdf8 : 0xd98a4e
      });

      this.pins.push(
        { id: `b${bit}_cin`, label: 'Cin', nx: cx + step * 0.35, ny: 0.57, dir: 'in', lane: bit },
        { id: `b${bit}_cout`, label: 'Co', nx: cx - step * 0.35, ny: 0.57, dir: 'out', lane: bit }
      );
    }

    // Carry Flag C pin on far left
    this.pins.push({ id: 'flag_c_in', label: 'C', nx: leftMargin - 0.06, ny: 0.57, dir: 'in' });

    if (cfg.mode === 'ripple-8bit') {
      this.byteA = 15; // 00001111
      this.byteB = 0;
      for (let bit = 0; bit < 7; bit++) {
        this.requiredWires.push({
          from: `b${bit}_cout`,
          to: `b${bit + 1}_cin`,
          hint: `Chain Carry-Out of Bit ${bit} (Co) to Carry-In of Bit ${bit + 1} (Cin).`
        });
      }
      this.requiredWires.push({
        from: 'b7_cout',
        to: 'flag_c_in',
        hint: 'Connect Bit 7 Carry-Out (Co) to the Carry Flag (C) pin on the left.'
      });
    } else if (cfg.mode === 'twos-complement') {
      // Pre-wire the 7 carry links + C flag so player focuses on SUB/Two's-Complement & Z/N flags
      for (let bit = 0; bit < 7; bit++) {
        this.placedWires.push({ from: `b${bit}_cout`, to: `b${bit + 1}_cin` });
      }
      this.placedWires.push({ from: 'b7_cout', to: 'flag_c_in' });

      this.byteA = 12;
      this.byteB = 8;
      this.subMode = true;

      // SUB switch on bottom right
      this.switches.push({
        id: 'sw_sub',
        label: 'SUB',
        nx: 0.93,
        ny: 0.78,
        nw: 0.1,
        nh: 0.12,
        getValue: () => (this.subMode ? 1 : 0),
        toggle: () => {
          this.subMode = !this.subMode;
        },
        colorOn: 0xf59e0b
      });

      this.pins.push(
        { id: 'sub_out', label: 'SUB', nx: 0.87, ny: 0.78, dir: 'out' },
        { id: 'sign_tap', label: 'S7', nx: leftMargin + step * 0.5, ny: 0.82, dir: 'out' },
        { id: 'flag_n_in', label: 'N', nx: 0.08, ny: 0.82, dir: 'in' },
        { id: 'zero_tap', label: 'Z-BUS', nx: leftMargin + step * 2.5, ny: 0.91, dir: 'out' },
        { id: 'flag_z_in', label: 'Z', nx: 0.08, ny: 0.91, dir: 'in' }
      );

      this.requiredWires = [
        { from: 'sub_out', to: 'b0_cin', hint: "Wire SUB control into Bit 0 Cin (adds +1 for Two's-Complement)." },
        { from: 'sign_tap', to: 'flag_n_in', hint: 'Wire Bit 7 Sign Tap (S7) to the Negative Flag (N) pin.' },
        { from: 'zero_tap', to: 'flag_z_in', hint: 'Wire Zero Bus (Z-BUS) to the Zero Flag (Z) pin.' }
      ];
    } else if (cfg.mode === 'overflow-hazard' || cfg.mode === 'orbital-finale') {
      // Carry chain: full in Stage 5, 3 broken links in Stage 6
      const brokenSet = cfg.mode === 'orbital-finale' ? new Set([2, 5]) : new Set<number>();
      for (let bit = 0; bit < 7; bit++) {
        if (!brokenSet.has(bit)) {
          this.placedWires.push({ from: `b${bit}_cout`, to: `b${bit + 1}_cin` });
        } else {
          this.requiredWires.push({
            from: `b${bit}_cout`,
            to: `b${bit + 1}_cin`,
            hint: `Repair damaged carry trace: Bit ${bit} Co → Bit ${bit + 1} Cin.`
          });
        }
      }
      if (cfg.mode === 'overflow-hazard') {
        this.placedWires.push({ from: 'b7_cout', to: 'flag_c_in' });
        this.byteA = 80; // 01010000
        this.byteB = 64; // 01000000 -> 144 (overflow!)
        this.subMode = false;
      } else {
        this.requiredWires.push({
          from: 'b7_cout',
          to: 'flag_c_in',
          hint: 'Reconnect Bit 7 Carry-Out (Co) to Flag C.'
        });
        this.byteA = 96; // 01100000
        this.byteB = 64; // 01000000 -> 160 (overflow!)
        this.subMode = false;
      }

      // Overflow XOR gate on left-top & Backup Battery on left-bottom
      this.chips.push(
        {
          key: 'gate_xor',
          label: 'OVF XOR',
          sublabel: 'Cin7 ⊕ Cout7',
          nx: 0.075,
          ny: 0.28,
          nw: 0.125,
          nh: 0.15,
          accent: 0xef4444
        },
        {
          key: 'battery_module',
          label: 'BACKUP PWR',
          sublabel: '5V Reserve',
          nx: 0.075,
          ny: 0.78,
          nw: 0.125,
          nh: 0.16,
          accent: 0x10b981
        }
      );

      this.switches.push({
        id: 'sw_sub',
        label: 'SUB',
        nx: 0.93,
        ny: 0.87,
        nw: 0.1,
        nh: 0.11,
        getValue: () => (this.subMode ? 1 : 0),
        toggle: () => {
          this.subMode = !this.subMode;
        },
        colorOn: 0xf59e0b
      });

      this.pins.push(
        { id: 'ovf_in1', label: 'C6', nx: 0.145, ny: 0.24, dir: 'in' },
        { id: 'ovf_in2', label: 'C7', nx: 0.145, ny: 0.34, dir: 'in' },
        { id: 'ovf_out', label: 'V', nx: 0.075, ny: 0.46, dir: 'out' },
        { id: 'flag_v_in', label: 'OVF', nx: 0.075, ny: 0.59, dir: 'in' },
        { id: 'pwr_out', label: '5V+', nx: 0.145, ny: 0.78, dir: 'power-out' },
        { id: 'pwr_in', label: 'PWR-IN', nx: leftMargin + step * 2.0, ny: 0.45, dir: 'power-in' }
      );

      if (cfg.mode === 'overflow-hazard') {
        this.requiredWires.push(
          { from: 'b6_cout', to: 'ovf_in1', hint: 'Wire Bit 6 Carry-Out (into Bit 7) to OVF XOR pin C6.' },
          { from: 'b7_cout', to: 'ovf_in2', hint: 'Wire Bit 7 Carry-Out to OVF XOR pin C7.' },
          { from: 'ovf_out', to: 'flag_v_in', hint: 'Wire OVF XOR output (V) to the Overflow Flag (OVF) pin.' }
        );
      } else {
        this.placedWires.push(
          { from: 'b6_cout', to: 'ovf_in1' },
          { from: 'b7_cout', to: 'ovf_in2' }
        );
        this.requiredWires.push({
          from: 'ovf_out',
          to: 'flag_v_in',
          hint: 'Wire OVF XOR output (V) to the Overflow Flag (OVF) pin.'
        });
      }
    }
  }

  private isWirePlaced(a: string, b: string): boolean {
    return this.placedWires.some(
      (w) => (w.from === a && w.to === b) || (w.from === b && w.to === a)
    );
  }

  private getNextRequiredWire(): WireSpec | null {
    // If power outage is active, prioritize backup battery wire!
    if (this.powerOutageActive && !this.powerRestored) {
      return {
        from: 'pwr_out',
        to: 'pwr_in',
        hint: 'POWER SURGE! Drag a wire from Backup Battery (5V+) to the flickering PWR-IN pad!',
        isPower: true
      };
    }
    for (const spec of this.requiredWires) {
      if (!this.isWirePlaced(spec.from, spec.to)) {
        return spec;
      }
    }
    return null;
  }

  private attemptConnectPins(idA: string, idB: string): void {
    // 1. Check backup battery power wire first
    if (
      this.powerOutageActive &&
      !this.powerRestored &&
      ((idA === 'pwr_out' && idB === 'pwr_in') || (idA === 'pwr_in' && idB === 'pwr_out'))
    ) {
      this.placedWires.push({ from: 'pwr_out', to: 'pwr_in', isPower: true });
      this.powerRestored = true;
      this.powerOutageActive = false;
      this.score += 150;
      gameAudio.play('chime_success', { volume: 0.7 });
      const p = this.getPinScreenPos('pwr_in');
      this.spawnSparks(p.x, p.y, 0x10b981, 22);
      this.ui.showToast('Backup power online! Bits 4–7 stabilized (+150 pts)', 'success', 2200);
      this.onCircuitStateChanged();
      return;
    }

    // 2. Check if already placed
    if (this.isWirePlaced(idA, idB)) {
      return;
    }

    // 3. Check if matches any required wire spec (either direction)
    const match = this.requiredWires.find(
      (spec) => (spec.from === idA && spec.to === idB) || (spec.from === idB && spec.to === idA)
    );

    if (match) {
      this.placedWires.push({ from: match.from, to: match.to });
      this.score += 50;
      gameAudio.play('wire_snap', { volume: 0.75, jitter: 0.08 });
      const targetPos = this.getPinScreenPos(match.to);
      this.spawnSparks(targetPos.x, targetPos.y, 0x38bdf8, 12);
      this.onCircuitStateChanged();
      return;
    }

    // 4. Wiring error -> harmless graphical spark + instant board reset!
    const errPos = this.getPinScreenPos(idB);
    this.spawnSparks(errPos.x, errPos.y, 0xf59e0b, 28);
    this.spawnSparks(errPos.x, errPos.y, 0xef4444, 16);
    gameAudio.play('spark_error', { volume: 0.8 });
    this.ui.showToast('Harmless short-circuit spark! Board reset for instant retry.', 'error', 2100);
    this.resetFlashTimer = 0.35;
  }

  private getCarryLinkedMask(): boolean[] {
    const mask: boolean[] = [];
    for (let i = 0; i < 7; i++) {
      mask.push(this.isWirePlaced(`b${i}_cout`, `b${i + 1}_cin`));
    }
    return mask;
  }

  private getPoweredMask(): boolean[] {
    const upperPowered = !this.powerOutageActive || this.powerRestored;
    return [true, true, true, true, upperPowered, upperPowered, upperPowered, upperPowered];
  }

  private onCircuitStateChanged(): void {
    const cfg = this.getCurrentStageConfig();
    const nextWire = this.getNextRequiredWire();

    if (this.phase === 'wiring' && !nextWire) {
      this.phase = 'testing';
      gameAudio.play('chime_success', { volume: 0.65 });
      if (cfg.mode === 'overflow-hazard' || cfg.mode === 'orbital-finale') {
        // Trigger power interference shortly after wiring completes
        this.outageTimer = 1.4;
      }
    }

    // Compute live logic outputs & flags
    if (cfg.mode === 'half-adder') {
      const sumWired =
        this.isWirePlaced('in_a', 'xor_in1') &&
        this.isWirePlaced('in_b', 'xor_in2') &&
        this.isWirePlaced('xor_out', 'led_sum');
      const carryWired =
        this.isWirePlaced('in_a', 'and_in1') &&
        this.isWirePlaced('in_b', 'and_in2') &&
        this.isWirePlaced('and_out', 'led_carry');
      const sum = sumWired ? this.bitA ^ this.bitB : 0;
      const carry = carryWired ? this.bitA & this.bitB : 0;
      this.currentFlags = {
        zero: sum === 0 && carry === 0,
        negative: false,
        carry: carry === 1,
        overflow: false
      };

      if (this.phase === 'testing' && this.bitA === 1 && this.bitB === 1) {
        this.completeStage('Half-Adder verified! 1 + 1 = 10 (Sum=0, Carry=1).');
      }
    } else if (cfg.mode === 'full-adder') {
      const allWired = this.phase === 'testing';
      const total = this.bitA + this.bitB + this.bitCin;
      const sum = allWired ? total & 1 : 0;
      const cout = allWired ? (total >> 1) & 1 : 0;
      this.currentFlags = {
        zero: sum === 0 && cout === 0,
        negative: false,
        carry: cout === 1,
        overflow: false
      };

      if (this.phase === 'testing' && this.bitA === 1 && this.bitB === 1 && this.bitCin === 1) {
        this.completeStage('Full-Adder verified! 1 + 1 + 1 = 11 (Sum=1, Cout=1).');
      }
    } else {
      const alu = computeAlu8(
        this.byteA,
        this.byteB,
        this.subMode && (cfg.mode === 'twos-complement' ? this.isWirePlaced('sub_out', 'b0_cin') : true),
        this.getCarryLinkedMask(),
        this.getPoweredMask()
      );
      this.currentFlags = { ...alu.flags };
      if (alu.flags.carry) {
        gameAudio.play('pulse_hum', { volume: 0.35 });
      }
    }

    this.syncUi();
  }

  public triggerCatchOverflow(): void {
    const cfg = this.getCurrentStageConfig();
    if (this.phase !== 'testing' || !this.currentFlags.overflow || this.powerOutageActive) return;

    this.overflowCaught = true;
    this.score += 250;
    gameAudio.play('chime_success', { volume: 0.8 });
    this.spawnCelebrationBurst(0.5, 0.5, 24);
    this.ui.showToast('8-Bit Overflow Bug Caught! Rocket guidance protected (+250 pts)', 'success', 2600);

    if (cfg.mode === 'overflow-hazard') {
      this.subStep = 1;
      // Give player a clean follow-up target: lower B so A+B is safe (+80 + +16 = +96)
      this.byteA = 80;
      this.byteB = 64;
    } else if (cfg.mode === 'orbital-finale') {
      this.subStep = 1;
      // Set up final Two's-Complement orbital burn: A=42, B=10, SUB=1 -> +32
      this.byteA = 42;
      this.byteB = 2; // player sets B3=1 (10) & SUB=1 -> 42 - 10 = 32
      this.subMode = true;
    }
    this.onCircuitStateChanged();
  }

  public triggerSubmitTelemetry(): void {
    if (this.phase !== 'testing') return;
    if (this.powerOutageActive) {
      this.ui.showToast('Power grid unstable! Wire Backup Battery (5V+) to PWR-IN first!', 'warn');
      gameAudio.play('power_flicker', { volume: 0.7 });
      return;
    }

    const cfg = this.getCurrentStageConfig();
    const alu = computeAlu8(
      this.byteA,
      this.byteB,
      this.subMode,
      this.getCarryLinkedMask(),
      this.getPoweredMask()
    );

    if (cfg.mode === 'ripple-8bit') {
      if (alu.unsignedSum === 16 && this.byteA === 15 && this.byteB === 1) {
        this.completeStage('8-Bit Ripple-Carry verified! 15 + 1 = 16 cascaded across 4 bits!');
      } else {
        this.ui.showToast(`Current output is ${alu.unsignedSum}. Set B0 = 1 so 15 + 1 = 16!`, 'warn');
      }
    } else if (cfg.mode === 'twos-complement') {
      if (this.subStep === 0) {
        if (this.subMode && alu.flags.zero && this.byteA > 0) {
          this.subStep = 1;
          this.score += 200;
          gameAudio.play('chime_success', { volume: 0.8 });
          this.ui.showToast('Zero Flag (Z=1) verified! Now compute a negative burn (5 − 10 = −5).', 'success', 2600);
          this.byteA = 5;
          this.byteB = 2;
          this.subMode = true;
          this.onCircuitStateChanged();
        } else {
          this.ui.showToast('Enable SUB and match A = B (flip B2 ON for 12 − 12 = 0) so Z = 1!', 'warn');
        }
      } else {
        if (this.subMode && alu.flags.negative && alu.signedSum === -5) {
          this.completeStage("Two's-Complement & Negative Flag (N=1) verified! 5 − 10 = −5.");
        } else {
          this.ui.showToast(`Output is ${alu.signedSum}. Set B = 10 (flip B3 ON) for 5 − 10 = −5!`, 'warn');
        }
      }
    } else if (cfg.mode === 'overflow-hazard') {
      if (!this.overflowCaught) {
        this.ui.showToast('Overflow detected (V=1)! Click CATCH OVERFLOW first!', 'error');
        return;
      }
      if (!alu.flags.overflow && alu.signedSum > 0 && alu.signedSum <= 127) {
        this.completeStage(`Safe thrust (+${alu.signedSum}) transmitted with V = 0! Rocket enters Low Orbit!`);
      } else {
        this.ui.showToast('Still overflowing! Flip B6 OFF so A + B stays <= +127 (V = 0).', 'warn');
      }
    } else if (cfg.mode === 'orbital-finale') {
      if (!this.overflowCaught) {
        this.ui.showToast('Catch the incoming overflow spike first!', 'error');
        return;
      }
      if (this.subMode && alu.signedSum === 32 && !alu.flags.overflow) {
        this.completeStage('Final Orbital Burn (+32 Δv) verified! Rocket achieved Stable Orbit!');
      } else {
        this.ui.showToast(`Current Δv is ${alu.signedSum}. Keep SUB=1 and set B=10 (flip B3 ON) for 42 − 10 = +32!`, 'warn');
      }
    }
  }

  private completeStage(message: string): void {
    if (this.phase === 'complete') return;
    this.phase = 'complete';
    this.score += 300 + Math.round(this.timeLeft * 2);
    this.onPersist(Math.min(STAGES.length, this.stageIndex + 1), this.score);

    gameAudio.play('stage_launch', { volume: 0.85 });
    gameAudio.play('chime_success', { volume: 0.75 });
    this.ui.showToast(message, 'success', 2800);
    this.spawnCelebrationBurst(0.5, 0.5, 48);
    this.stageAdvanceTimer = 2.0;
    this.syncUi();
  }

  private syncUi(): void {
    const cfg = this.getCurrentStageConfig();
    this.ui.updateTopHud(cfg.index, STAGES.length, cfg.name, this.score);
    this.ui.updateTimer(this.timeLeft, cfg.timeLimitSec > 0 && this.screenState === 'playing');

    let aText = String(this.bitA);
    let bText = String(this.bitB);
    let outText = '0';
    let goalText = cfg.goalSummary;

    if (cfg.mode === 'half-adder') {
      const sum = this.phase === 'testing' ? this.bitA ^ this.bitB : 0;
      const carry = this.phase === 'testing' ? this.bitA & this.bitB : 0;
      outText = `S:${sum} C:${carry}`;
    } else if (cfg.mode === 'full-adder') {
      aText = `${this.bitA} (Cin:${this.bitCin})`;
      const tot = this.bitA + this.bitB + this.bitCin;
      outText = this.phase === 'testing' ? `S:${tot & 1} Co:${(tot >> 1) & 1}` : 'Wiring...';
    } else {
      const alu = computeAlu8(
        this.byteA,
        this.byteB,
        this.subMode,
        this.getCarryLinkedMask(),
        this.getPoweredMask()
      );
      if (cfg.mode === 'ripple-8bit') {
        aText = `${this.byteA} (${toBinary8(this.byteA).slice(4)})`;
        bText = `${this.byteB} (${toBinary8(this.byteB).slice(4)})`;
        outText = `${alu.unsignedSum} (${toBinary8(alu.unsignedSum)})`;
        goalText = this.phase === 'wiring' ? 'Chain 8 Carry Lines' : 'Set B0=1 (15+1=16)';
      } else {
        aText = `${alu.signedA} (${toBinary8(this.byteA)})`;
        bText = `${this.subMode ? '−' : '+'}${alu.signedB}`;
        outText = `${alu.signedSum >= 0 ? '+' : ''}${alu.signedSum}`;
        if (cfg.mode === 'twos-complement') {
          goalText = this.subStep === 0 ? '12 − 12 = 0 (Z=1)' : '5 − 10 = −5 (N=1)';
        } else if (cfg.mode === 'overflow-hazard') {
          goalText = !this.overflowCaught ? 'Catch V=1 Overflow' : 'Safe Burn (V=0)';
        } else if (cfg.mode === 'orbital-finale') {
          goalText = !this.overflowCaught ? 'Repair + Catch V=1' : '42 − 10 = +32 Δv';
        }
      }
    }

    this.ui.updateTelemetry({
      orbitPercent: this.phase === 'complete' ? Math.min(100, cfg.orbitPercent + 10) : cfg.orbitPercent,
      rocketStageLabel: cfg.rocketStageLabel,
      goalText,
      aText,
      bText,
      outText,
      flags: this.currentFlags
    });

    // Tooltip & Contextual Action Buttons
    const nextWire = this.getNextRequiredWire();
    if (this.phase === 'complete') {
      this.ui.setTooltip('LAUNCH', 'Rocket telemetry verified! Advancing to next orbital stage...');
      this.ui.setActionButtons(false, false);
    } else if (nextWire) {
      const doneReq = this.requiredWires.filter((spec) => this.isWirePlaced(spec.from, spec.to)).length;
      const badge = nextWire.isPower
        ? 'POWER ALERT'
        : `WIRE ${doneReq + 1}/${this.requiredWires.length}`;
      this.ui.setTooltip(badge, nextWire.hint);
      this.ui.setActionButtons(false, false);
    } else {
      // Testing phase tooltips & buttons
      if (cfg.mode === 'half-adder') {
        this.ui.setTooltip('TEST', 'Flip both INPUT A and INPUT B to 1 to watch 1 + 1 = 10 light up CARRY!');
        this.ui.setActionButtons(false, false);
      } else if (cfg.mode === 'full-adder') {
        this.ui.setTooltip('TEST', 'Set A = 1, B = 1, and CARRY-IN = 1 to verify 1 + 1 + 1 = 11!');
        this.ui.setActionButtons(false, false);
      } else if (cfg.mode === 'ripple-8bit') {
        this.ui.setTooltip('RIPPLE', 'Tap switch B0 to 1 (15 + 1 = 16), watch the carry ripple, then TRANSMIT!');
        this.ui.setActionButtons(false, true, 'TRANSMIT TELEMETRY');
      } else if (cfg.mode === 'twos-complement') {
        const txt =
          this.subStep === 0
            ? 'Goal 1: Keep SUB=1 and tap B2 to 1 (12 − 12 = 0) so Zero Flag Z lights up, then TRANSMIT!'
            : 'Goal 2: Keep SUB=1 and tap B3 to 1 (5 − 10 = −5) so Negative Flag N lights up, then TRANSMIT!';
        this.ui.setTooltip('FLAGS', txt);
        this.ui.setActionButtons(false, true, 'TRANSMIT TELEMETRY');
      } else if (cfg.mode === 'overflow-hazard') {
        if (!this.overflowCaught) {
          this.ui.setTooltip('OVERFLOW', '80 + 64 = 144 overflowed to −112 (Flag V = 1)! Click CATCH OVERFLOW!');
          this.ui.setActionButtons(true, false);
        } else {
          this.ui.setTooltip('SAFE BURN', 'Flip B6 OFF (0) so thrust stays <= +127 with V = 0, then TRANSMIT!');
          this.ui.setActionButtons(false, true, 'TRANSMIT SAFE BURN');
        }
      } else if (cfg.mode === 'orbital-finale') {
        if (!this.overflowCaught) {
          this.ui.setTooltip('OVERFLOW', '96 + 64 triggered an 8-bit Overflow (V = 1)! Click CATCH OVERFLOW!');
          this.ui.setActionButtons(true, false);
        } else {
          this.ui.setTooltip('FINAL BURN', 'Keep SUB=1 and tap B3 to 1 (42 − 10 = +32 Δv), then TRANSMIT!');
          this.ui.setActionButtons(false, true, 'LAUNCH TO ORBIT');
        }
      }
    }
  }

  private updateLayout(width: number, height: number): void {
    if (this.bgTile) {
      this.bgTile.setSize(width, height);
    }
    const isPortraitCompact = width <= 640;
    const isNarrow = width <= 900;

    const topSafe = isPortraitCompact ? 196 : 72;
    const bottomSafe = 74;
    const rightSafe = isPortraitCompact ? 16 : isNarrow ? 216 : 258;
    const leftSafe = 16;

    this.boardRect = {
      x: leftSafe,
      y: topSafe,
      w: Math.max(240, width - leftSafe - rightSafe),
      h: Math.max(220, height - topSafe - bottomSafe)
    };

    this.rebuildStaticVisuals();
    this.redrawAll();
  }

  private toScreen(nx: number, ny: number): { x: number; y: number } {
    return {
      x: this.boardRect.x + nx * this.boardRect.w,
      y: this.boardRect.y + ny * this.boardRect.h
    };
  }

  private getPinScreenPos(pinId: string): { x: number; y: number } {
    const pin = this.pins.find((p) => p.id === pinId);
    if (!pin) return { x: this.boardRect.x, y: this.boardRect.y };
    return this.toScreen(pin.nx, pin.ny);
  }

  private hitTestPin(px: number, py: number): PinDef | null {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const hitR = isCoarse ? 30 : 24;
    let best: PinDef | null = null;
    let bestDist = hitR;
    for (const pin of this.pins) {
      const pos = this.getPinScreenPos(pin.id);
      const d = Math.hypot(px - pos.x, py - pos.y);
      if (d < bestDist) {
        bestDist = d;
        best = pin;
      }
    }
    return best;
  }

  private hitTestSwitch(px: number, py: number): SwitchButton | null {
    for (const sw of this.switches) {
      const c = this.toScreen(sw.nx, sw.ny);
      const hw = Math.max(22, (sw.nw * this.boardRect.w) * 0.5);
      const hh = Math.max(20, (sw.nh * this.boardRect.h) * 0.5);
      if (px >= c.x - hw && px <= c.x + hw && py >= c.y - hh && py <= c.y + hh) {
        return sw;
      }
    }
    return null;
  }

  private rebuildStaticVisuals(): void {
    for (const img of this.spritePool) img.destroy();
    this.spritePool = [];
    for (const txt of this.labelPool) txt.destroy();
    this.labelPool = [];
    for (const txt of this.switchTexts.values()) txt.destroy();
    this.switchTexts.clear();
    for (const txt of this.sumLedTexts) txt.destroy();
    this.sumLedTexts = [];

    const cfg = this.getCurrentStageConfig();
    const isCompact = this.boardRect.w < 540;

    // Interactive switch labels & live value digits
    for (const sw of this.switches) {
      const c = this.toScreen(sw.nx, sw.ny);
      const isSingleBitStage = cfg.mode === 'half-adder' || cfg.mode === 'full-adder';
      if (isSingleBitStage) {
        const title = this.add
          .text(c.x, c.y - Math.max(20, (sw.nh * this.boardRect.h) * 0.5) - 6, sw.label, {
            fontFamily: 'ChakraPetch, sans-serif',
            fontSize: isCompact ? '11px' : '13px',
            color: '#94a3b8'
          })
          .setOrigin(0.5, 1)
          .setDepth(6);
        this.labelPool.push(title);
      }

      const valTxt = this.add
        .text(c.x, c.y, sw.id === 'sw_sub' ? 'ADD' : '0', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: isSingleBitStage ? (isCompact ? '18px' : '22px') : isCompact ? '12px' : '15px',
          color: '#f8fafc',
          stroke: '#08101c',
          strokeThickness: 3
        })
        .setOrigin(0.5)
        .setDepth(7);
      this.switchTexts.set(sw.id, valTxt);
    }

    // 8-bit SUM output LED digit texts
    if (cfg.mode !== 'half-adder' && cfg.mode !== 'full-adder') {
      const leftMargin = cfg.mode === 'ripple-8bit' ? 0.14 : 0.2;
      const step = (0.94 - leftMargin) / 8;
      for (let bit = 0; bit < 8; bit++) {
        const col = 7 - bit;
        const cx = this.boardRect.x + (leftMargin + step * (col + 0.5)) * this.boardRect.w;
        const cy = this.boardRect.y + 0.75 * this.boardRect.h;
        const t = this.add
          .text(cx, cy, '0', {
            fontFamily: 'SpaceMono, monospace',
            fontSize: isCompact ? '11px' : '13px',
            color: '#e2e8f0'
          })
          .setOrigin(0.5)
          .setDepth(7);
        this.sumLedTexts[bit] = t;
      }
    }

    // Place chip sprites & labels
    for (const chip of this.chips) {
      const pos = this.toScreen(chip.nx, chip.ny);
      const cw = chip.nw * this.boardRect.w;
      const ch = chip.nh * this.boardRect.h;

      if (chip.key !== 'box' && this.textures.exists(chip.key)) {
        const img = this.add.image(pos.x, pos.y, chip.key);
        const scale = Math.min((cw * 0.96) / img.width, (ch * 0.96) / img.height);
        img.setScale(scale).setDepth(3);
        this.spritePool.push(img);

        const lbl = this.add
          .text(pos.x, pos.y + ch * 0.54, chip.label, {
            fontFamily: 'ChakraPetch, sans-serif',
            fontSize: isCompact ? '11px' : '13px',
            color: '#e2e8f0',
            stroke: '#08101c',
            strokeThickness: 3
          })
          .setOrigin(0.5, 0)
          .setDepth(6);
        this.labelPool.push(lbl);
      } else {
        const lbl = this.add
          .text(pos.x, pos.y - (chip.sublabel ? 7 : 0), chip.label, {
            fontFamily: 'ChakraPetch, sans-serif',
            fontSize: isCompact ? '11px' : '13px',
            color: '#f1f5f9'
          })
          .setOrigin(0.5)
          .setDepth(6);
        this.labelPool.push(lbl);
        if (chip.sublabel) {
          const sub = this.add
            .text(pos.x, pos.y + 10, chip.sublabel, {
              fontFamily: 'SpaceMono, monospace',
              fontSize: isCompact ? '9px' : '10px',
              color: '#94a3b8'
            })
            .setOrigin(0.5)
            .setDepth(6);
          this.labelPool.push(sub);
        }
      }
    }

    // Lane headers for 8-bit stages
    if (cfg.mode !== 'half-adder' && cfg.mode !== 'full-adder') {
      const leftMargin = cfg.mode === 'ripple-8bit' ? 0.14 : 0.2;
      const step = (0.94 - leftMargin) / 8;
      for (let bit = 0; bit < 8; bit++) {
        const col = 7 - bit;
        const cx = this.boardRect.x + (leftMargin + step * (col + 0.5)) * this.boardRect.w;
        const hdr = this.add
          .text(cx, this.boardRect.y + 0.09 * this.boardRect.h, `B${bit}`, {
            fontFamily: 'SpaceMono, monospace',
            fontSize: isCompact ? '11px' : '13px',
            color: '#f5b942'
          })
          .setOrigin(0.5)
          .setDepth(6);
        this.labelPool.push(hdr);
      }

      // Row labels A / B / SUM
      const rowX = this.boardRect.x + (leftMargin - 0.012) * this.boardRect.w;
      const rows = [
        { y: 0.21, text: 'A' },
        { y: 0.35, text: 'B' },
        { y: 0.75, text: 'S' }
      ];
      for (const r of rows) {
        const t = this.add
          .text(rowX, this.boardRect.y + r.y * this.boardRect.h, r.text, {
            fontFamily: 'ChakraPetch, sans-serif',
            fontSize: isCompact ? '12px' : '14px',
            color: '#7dd3fc'
          })
          .setOrigin(0.5)
          .setDepth(6);
        this.labelPool.push(t);
      }
    }

    // Pin micro-labels
    for (const pin of this.pins) {
      const pos = this.getPinScreenPos(pin.id);
      const t = this.add
        .text(pos.x, pos.y - 17, pin.label, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: isCompact ? '9px' : '10px',
          color: pin.dir === 'power-out' || pin.dir === 'power-in' ? '#34d399' : '#cbd5e1',
          stroke: '#08101c',
          strokeThickness: 3
        })
        .setOrigin(0.5, 1)
        .setDepth(7);
      this.labelPool.push(t);
    }

    // Set depth ordering
    this.bgTile.setDepth(0);
    this.boardGfx.setDepth(2);
    this.wireGfx.setDepth(4);
    this.fxGfx.setDepth(8);
  }

  private spawnSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 180;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color,
        size: 2.5 + Math.random() * 3
      });
    }
  }

  private spawnCelebrationBurst(nx: number, ny: number, count: number): void {
    const pos = this.toScreen(nx, ny);
    const palette = [0x38bdf8, 0xf5b942, 0x10b981, 0x7dd3fc];
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.4;
      const spd = 110 + Math.random() * 260;
      this.sparks.push({
        x: pos.x + (Math.random() - 0.5) * 120,
        y: pos.y + (Math.random() - 0.5) * 60,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.8 + Math.random() * 0.7,
        maxLife: 1.5,
        color: palette[i % palette.length],
        size: 3 + Math.random() * 4
      });
    }
  }

  private isWireHigh(wire: PlacedWire): boolean {
    if (wire.isPower) return true;
    const cfg = this.getCurrentStageConfig();
    if (cfg.mode === 'half-adder') {
      if (wire.from === 'in_a') return this.bitA === 1;
      if (wire.from === 'in_b') return this.bitB === 1;
      if (wire.from === 'xor_out') return (this.bitA ^ this.bitB) === 1;
      if (wire.from === 'and_out') return (this.bitA & this.bitB) === 1;
      return false;
    }
    if (cfg.mode === 'full-adder') {
      const s1 = this.bitA ^ this.bitB;
      const c1 = this.bitA & this.bitB;
      const sum = s1 ^ this.bitCin;
      const c2 = s1 & this.bitCin;
      const cout = c1 | c2;
      if (wire.from === 'ha1_s1') return s1 === 1;
      if (wire.from === 'ha1_c1') return c1 === 1;
      if (wire.from === 'cin_out') return this.bitCin === 1;
      if (wire.from === 'ha2_sum') return sum === 1;
      if (wire.from === 'ha2_c2') return c2 === 1;
      if (wire.from === 'or_out') return cout === 1;
      return false;
    }

    // 8-bit stages
    const alu = computeAlu8(
      this.byteA,
      this.byteB,
      this.subMode,
      this.getCarryLinkedMask(),
      this.getPoweredMask()
    );
    const m = /^b(\d)_cout$/.exec(wire.from);
    if (m) {
      const bit = Number(m[1]);
      return alu.lanes[bit]?.cout === 1;
    }
    if (wire.from === 'sub_out') return this.subMode;
    if (wire.from === 'sign_tap') return alu.flags.negative;
    if (wire.from === 'zero_tap') return alu.flags.zero;
    if (wire.from === 'ovf_out') return alu.flags.overflow;
    return false;
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.tickSimulation(dt);
    this.redrawAll();
  }

  private tickSimulation(dt: number): void {
    if (this.paused) return;
    this.elapsed += dt;
    this.flickerPhase += dt * 18;

    // Update particles
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 220 * dt;
      sp.life -= dt;
      if (sp.life <= 0) {
        this.sparks.splice(i, 1);
      }
    }

    if (this.screenState !== 'playing') return;

    // Reset flash timer after wiring spark error
    if (this.resetFlashTimer > 0) {
      this.resetFlashTimer -= dt;
      if (this.resetFlashTimer <= 0) {
        this.resetFlashTimer = 0;
        this.resetCurrentBoard(true);
      }
    }

    // Stage advance timer after rocket launch celebration
    if (this.stageAdvanceTimer > 0) {
      this.stageAdvanceTimer -= dt;
      if (this.stageAdvanceTimer <= 0) {
        this.stageAdvanceTimer = 0;
        if (this.stageIndex < STAGES.length) {
          this.loadStage(this.stageIndex + 1, true);
        } else {
          this.screenState = 'gameover';
          this.ui.showVictory(this.score, this.saveData.highScore, true);
        }
      }
      return;
    }

    if (this.ui.isModalBlocking()) return;

    // Electrical interference hazard trigger in Stage 5 & 6
    if (this.outageTimer > 0 && !this.powerOutageActive && !this.powerRestored) {
      this.outageTimer -= dt;
      if (this.outageTimer <= 0) {
        this.powerOutageActive = true;
        gameAudio.play('power_flicker', { volume: 0.85 });
        this.ui.showToast('ELECTRICAL INTERFERENCE! Bits 4–7 losing power — wire Backup Battery!', 'warn', 3200);
        this.onCircuitStateChanged();
      }
    }

    // Countdown timer for Stages 4-6
    const cfg = this.getCurrentStageConfig();
    if (cfg.timeLimitSec > 0 && this.phase !== 'complete') {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      this.ui.updateTimer(this.timeLeft, true);
      if (this.timeLeft <= 0) {
        this.screenState = 'gameover';
        gameAudio.play('spark_error', { volume: 0.8 });
        this.ui.showVictory(this.score, this.saveData.highScore, false);
      }
    }
  }

  private redrawAll(): void {
    this.boardGfx.clear();
    this.wireGfx.clear();
    this.fxGfx.clear();

    const r = this.boardRect;

    // 1. Dark-slate PCB frame plate with copper border
    this.boardGfx.fillStyle(0x0c1420, 0.86);
    this.boardGfx.fillRoundedRect(r.x, r.y, r.w, r.h, 14);
    this.boardGfx.lineStyle(2, this.resetFlashTimer > 0 ? 0xef4444 : 0xd98a4e, 0.65);
    this.boardGfx.strokeRoundedRect(r.x, r.y, r.w, r.h, 14);

    // Subtle PCB corner mounting screws
    const corners = [
      [r.x + 14, r.y + 14],
      [r.x + r.w - 14, r.y + 14],
      [r.x + 14, r.y + r.h - 14],
      [r.x + r.w - 14, r.y + r.h - 14]
    ];
    for (const [cx, cy] of corners) {
      this.boardGfx.fillStyle(0xd98a4e, 0.6);
      this.boardGfx.fillCircle(cx, cy, 5);
      this.boardGfx.fillStyle(0x0b111a, 1);
      this.boardGfx.fillCircle(cx, cy, 2.2);
    }

    // 2. Draw chip housings (for 'box' chips and output LEDs)
    const cfg = this.getCurrentStageConfig();
    const alu8 =
      cfg.mode !== 'half-adder' && cfg.mode !== 'full-adder'
        ? computeAlu8(this.byteA, this.byteB, this.subMode, this.getCarryLinkedMask(), this.getPoweredMask())
        : null;

    for (const chip of this.chips) {
      if (chip.key !== 'box') continue;
      const pos = this.toScreen(chip.nx, chip.ny);
      const cw = chip.nw * r.w;
      const ch = chip.nh * r.h;

      // Determine if this chip is dimmed by power outage
      let alpha = 1;
      if (this.powerOutageActive && !this.powerRestored && /^FA[4-7]$/.test(chip.label)) {
        alpha = 0.25 + 0.25 * Math.abs(Math.sin(this.flickerPhase));
      }

      // Highlight SUM / CARRY output LED boxes when active
      let lit = false;
      if (cfg.mode === 'half-adder' && this.phase === 'testing') {
        if (chip.label === 'SUM OUT') lit = (this.bitA ^ this.bitB) === 1;
        if (chip.label === 'CARRY OUT') lit = (this.bitA & this.bitB) === 1;
      } else if (cfg.mode === 'full-adder' && this.phase === 'testing') {
        const tot = this.bitA + this.bitB + this.bitCin;
        if (chip.label === 'SUM') lit = (tot & 1) === 1;
        if (chip.label === 'COUT') lit = ((tot >> 1) & 1) === 1;
      }

      this.boardGfx.fillStyle(lit ? chip.accent : 0x142032, lit ? 0.28 : 0.92 * alpha);
      this.boardGfx.fillRoundedRect(pos.x - cw * 0.5, pos.y - ch * 0.5, cw, ch, 8);
      this.boardGfx.lineStyle(lit ? 2.5 : 1.5, chip.accent, (lit ? 1 : 0.55) * alpha);
      this.boardGfx.strokeRoundedRect(pos.x - cw * 0.5, pos.y - ch * 0.5, cw, ch, 8);
    }

    // 3. Draw 8-bit Output LEDs row for Stages 3-6
    if (alu8) {
      const leftMargin = cfg.mode === 'ripple-8bit' ? 0.14 : 0.2;
      const step = (0.94 - leftMargin) / 8;
      for (let bit = 0; bit < 8; bit++) {
        const col = 7 - bit;
        const cx = r.x + (leftMargin + step * (col + 0.5)) * r.w;
        const cy = r.y + 0.75 * r.h;
        const isHigh = alu8.lanes[bit].sum === 1;
        const dimmed = this.powerOutageActive && !this.powerRestored && bit >= 4;

        // Vertical internal copper trace from A/B switches down through FA to Output LED
        this.boardGfx.lineStyle(1.5, isHigh ? 0x38bdf8 : 0x334155, dimmed ? 0.2 : 0.7);
        this.boardGfx.lineBetween(cx, r.y + 0.26 * r.h, cx, cy - 12);

        this.boardGfx.fillStyle(isHigh ? 0x38bdf8 : 0x1e293b, dimmed ? 0.25 : 1);
        this.boardGfx.fillCircle(cx, cy, 13);
        this.boardGfx.lineStyle(2, isHigh ? 0x7dd3fc : 0x475569, dimmed ? 0.3 : 1);
        this.boardGfx.strokeCircle(cx, cy, 13);

        const ledTxt = this.sumLedTexts[bit];
        if (ledTxt) {
          ledTxt.setText(isHigh ? '1' : '0');
          ledTxt.setColor(isHigh ? '#06101c' : '#94a3b8');
          ledTxt.setAlpha(dimmed ? 0.3 : 1);
        }
      }

      // Power outage warning zone overlay over Bits 4–7
      if (this.powerOutageActive && !this.powerRestored) {
        const zoneX = r.x + leftMargin * r.w;
        const zoneW = step * 4 * r.w;
        const pulse = 0.15 + 0.12 * Math.abs(Math.sin(this.flickerPhase));
        this.boardGfx.fillStyle(0xf59e0b, pulse);
        this.boardGfx.fillRoundedRect(zoneX, r.y + 0.44 * r.h, zoneW, 0.36 * r.h, 8);
        this.boardGfx.lineStyle(2, 0xf59e0b, 0.75);
        this.boardGfx.strokeRoundedRect(zoneX, r.y + 0.44 * r.h, zoneW, 0.36 * r.h, 8);
      }
    }

    // 4. Draw interactive Switches (0 / 1)
    for (const sw of this.switches) {
      const c = this.toScreen(sw.nx, sw.ny);
      const w = Math.max(36, sw.nw * r.w);
      const h = Math.max(30, sw.nh * r.h);
      const val = sw.getValue();

      this.boardGfx.fillStyle(val ? sw.colorOn : 0x162234, val ? 0.28 : 0.95);
      this.boardGfx.fillRoundedRect(c.x - w * 0.5, c.y - h * 0.5, w, h, 7);
      this.boardGfx.lineStyle(2, val ? sw.colorOn : 0x64748b, 0.9);
      this.boardGfx.strokeRoundedRect(c.x - w * 0.5, c.y - h * 0.5, w, h, 7);

      const swTxt = this.switchTexts.get(sw.id);
      if (swTxt) {
        swTxt.setText(sw.id === 'sw_sub' ? (val ? 'SUB' : 'ADD') : String(val));
        swTxt.setColor(val ? '#ffffff' : '#94a3b8');
      }
    }

    // 5. Guided dashed hint trace for next wire
    const nextWire = this.getNextRequiredWire();
    if (nextWire && this.screenState === 'playing') {
      const p1 = this.getPinScreenPos(nextWire.from);
      const p2 = this.getPinScreenPos(nextWire.to);
      const pulseAlpha = 0.35 + 0.35 * Math.sin(this.elapsed * 5);
      const guideColor = nextWire.isPower ? 0x10b981 : 0xf5b942;
      this.drawMiteredTrace(this.wireGfx, p1.x, p1.y, p2.x, p2.y, guideColor, 2.5, pulseAlpha);

      // Glowing rings on both endpoints
      const ringR = 13 + 4 * Math.sin(this.elapsed * 6);
      this.fxGfx.lineStyle(2.5, guideColor, 0.9);
      this.fxGfx.strokeCircle(p1.x, p1.y, ringR);
      this.fxGfx.strokeCircle(p2.x, p2.y, ringR);
    }

    // 6. Placed wires + illuminated signal pulses
    for (const wire of this.placedWires) {
      const p1 = this.getPinScreenPos(wire.from);
      const p2 = this.getPinScreenPos(wire.to);
      const isHigh = this.isWireHigh(wire);
      const isCarry = wire.from.includes('cout') || wire.from.includes('and') || wire.from.includes('c1') || wire.from.includes('c2') || wire.from.includes('or');
      const activeColor = wire.isPower ? 0x10b981 : isCarry ? 0xf59e0b : 0x38bdf8;
      const baseColor = wire.isPower ? 0x10b981 : isHigh ? activeColor : 0xd98a4e;

      this.drawMiteredTrace(this.wireGfx, p1.x, p1.y, p2.x, p2.y, baseColor, isHigh ? 4.5 : 3, isHigh ? 0.95 : 0.72);

      // Traveling luminous pulse bead when logic signal is 1
      if (isHigh) {
        const t = (this.elapsed * 1.15) % 1;
        const pt = this.sampleMiteredTrace(p1.x, p1.y, p2.x, p2.y, t);
        this.fxGfx.fillStyle(activeColor, 0.35);
        this.fxGfx.fillCircle(pt.x, pt.y, 9);
        this.fxGfx.fillStyle(0xffffff, 0.95);
        this.fxGfx.fillCircle(pt.x, pt.y, 4);
      }
    }

    // 7. Live rubber-band wire while dragging
    if (this.draggingPinId) {
      const p1 = this.getPinScreenPos(this.draggingPinId);
      this.drawMiteredTrace(
        this.wireGfx,
        p1.x,
        p1.y,
        this.dragPointerX,
        this.dragPointerY,
        0x7dd3fc,
        3.5,
        0.95
      );
    }

    // 8. Draw all copper/gold solder pins
    for (const pin of this.pins) {
      const pos = this.getPinScreenPos(pin.id);
      const isSelected = this.selectedPinId === pin.id;
      const isPower = pin.dir === 'power-out' || pin.dir === 'power-in';
      const padColor = isPower ? 0x10b981 : isSelected ? 0x38bdf8 : 0xf5b942;

      this.wireGfx.fillStyle(0x0b111a, 1);
      this.wireGfx.fillCircle(pos.x, pos.y, 9);
      this.wireGfx.lineStyle(3, padColor, 1);
      this.wireGfx.strokeCircle(pos.x, pos.y, 8);
      this.wireGfx.fillStyle(padColor, isSelected ? 1 : 0.75);
      this.wireGfx.fillCircle(pos.x, pos.y, 3.5);
    }

    // 9. Draw sparks & celebration particles
    for (const sp of this.sparks) {
      const alpha = Math.max(0, sp.life / sp.maxLife);
      this.fxGfx.fillStyle(sp.color, alpha);
      this.fxGfx.fillCircle(sp.x, sp.y, sp.size * alpha);
    }
  }

  private drawMiteredTrace(
    gfx: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: number,
    thickness: number,
    alpha: number
  ): void {
    const midX = (x1 + x2) * 0.5;
    gfx.lineStyle(thickness, color, alpha);
    gfx.beginPath();
    gfx.moveTo(x1, y1);
    gfx.lineTo(midX, y1);
    gfx.lineTo(midX, y2);
    gfx.lineTo(x2, y2);
    gfx.strokePath();
  }

  private sampleMiteredTrace(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    t: number
  ): { x: number; y: number } {
    const midX = (x1 + x2) * 0.5;
    const s1 = Math.abs(midX - x1);
    const s2 = Math.abs(y2 - y1);
    const s3 = Math.abs(x2 - midX);
    const total = Math.max(1, s1 + s2 + s3);
    let d = t * total;
    if (d <= s1) {
      const f = s1 > 0 ? d / s1 : 0;
      return { x: x1 + (midX - x1) * f, y: y1 };
    }
    d -= s1;
    if (d <= s2) {
      const f = s2 > 0 ? d / s2 : 0;
      return { x: midX, y: y1 + (y2 - y1) * f };
    }
    d -= s2;
    const f = s3 > 0 ? d / s3 : 0;
    return { x: midX + (x2 - midX) * f, y: y2 };
  }
}
