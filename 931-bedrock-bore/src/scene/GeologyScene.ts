import Phaser from 'phaser';
import { CONTRACTS, getBedrockDepthAt, getStratumAt, sampleProfile } from '../data/contracts';
import { STRATA_INFO } from '../data/geology';
import { sound } from '../audio';
import {
  ContractDef,
  ContractPhase,
  CoreBoring,
  FoundationKind,
  FoundationPlacement,
  GameScreen,
  GameStateSnapshot,
  StratumType,
  TbmState,
  TooltipData,
  WaterPocketRuntime,
} from '../types';

export interface SceneCallbacks {
  onStateChange: (snapshot: GameStateSnapshot) => void;
  onTooltipChange: (tip: TooltipData | null) => void;
  onConceptTrigger: (conceptId: string) => void;
  onTutorialUpdate: (stepText: string | null) => void;
  onToast: (msg: string) => void;
  onContractResult: (passed: boolean, title: string, body: string, summary: string) => void;
  onFoundationUiSync: (
    slots: { id: string; label: string; placement: FoundationPlacement; bedrockDepthM: number }[],
    selectedSlotId: string,
    quakeRunning: boolean,
  ) => void;
  onTbmUiSync: (tbm: TbmState) => void;
}

interface LayoutMetrics {
  width: number;
  height: number;
  left: number;
  right: number;
  plotW: number;
  surfaceY: number;
  bottomY: number;
  plotH: number;
  maxDepthM: number;
  pxPerM: number;
}

interface SonarWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface TunnelNode {
  xNorm: number;
  depthM: number;
}

interface ParticleDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  radius: number;
}

const COST_BORING = 6; // $6k
const COST_SHALLOW = 10; // $10k
const COST_PILES = 28; // $28k
const COST_DRAINAGE = 16; // $16k

export class GeologyScene extends Phaser.Scene {
  private callbacks!: SceneCallbacks;
  private layout!: LayoutMetrics;

  // Game state
  private screen: GameScreen = 'title';
  private contractIndex = 0;
  private contract: ContractDef = CONTRACTS[0];
  private phase: ContractPhase = 'investigate';
  private budget = 120;
  private integrity = 100;
  private score = 0;
  private paused = false;

  // Simulation runtime
  private borings: CoreBoring[] = [];
  private revealedZones: { xNorm: number; halfWidthNorm: number }[] = [];
  private waterPockets: WaterPocketRuntime[] = [];
  private foundations: Map<string, FoundationPlacement> = new Map();
  private selectedSlotId = '';
  private quakeTimer = 0;
  private quakeRunning = false;
  private quakeDone = false;
  private sinkholes: { xNorm: number; depthPx: number }[] = [];

  private tbm: TbmState = this.createInitialTbm(CONTRACTS[0]);
  private tunnelPath: TunnelNode[] = [];
  private sonarWaves: SonarWave[] = [];
  private particles: ParticleDot[] = [];
  private elapsed = 0;
  private drillRigXNorm = 0.14;
  private drillRigTargetXNorm = 0.14;
  private activeDrillingBoring: CoreBoring | null = null;
  private inspectedSoilOnce = false;

  // Input flags
  private steerDir = 0; // -1 up, +1 down
  private pressDir = 0; // -1 down, +1 up
  private dragSteering = false;
  private dragLastY = 0;
  private keys?: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    b: Phaser.Input.Keyboard.Key;
    p: Phaser.Input.Keyboard.Key;
  };

  // Display objects
  private skyImg!: Phaser.GameObjects.TileSprite;
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private fogGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private drillRigSprite!: Phaser.GameObjects.Image;
  private tbmSprite!: Phaser.GameObjects.Image;
  private structureSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private depthLabels: Phaser.GameObjects.Text[] = [];
  private strataLabels: Phaser.GameObjects.Text[] = [];
  private portalLabel!: Phaser.GameObjects.Text;
  private targetLabel!: Phaser.GameObjects.Text;

  // Throttling
  private uiSyncAccum = 0;
  private tbmSfxAccum = 0;
  private pumpSfxAccum = 0;
  private boundResizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'GeologyScene' });
  }

  public bindCallbacks(cb: SceneCallbacks): void {
    this.callbacks = cb;
  }

  preload(): void {
    this.load.image('sky_surface', 'assets/backgrounds/sky_surface.png');
    this.load.image('drill_rig', 'assets/sprites/drill_rig.png');
    this.load.image('tbm_shield', 'assets/sprites/tbm_shield.png');
    this.load.image('bridge_pier', 'assets/sprites/bridge_pier.png');
    this.load.image('subway_station', 'assets/sprites/subway_station.png');
  }

  create(): void {
    this.computeLayout(this.scale.width, this.scale.height);

    // Sky tile sprite
    this.skyImg = this.add.tileSprite(0, 0, this.layout.width, this.layout.surfaceY + 80, 'sky_surface');
    this.skyImg.setOrigin(0, 0);
    this.skyImg.setDepth(0);

    this.bgGraphics = this.add.graphics().setDepth(2);
    this.fogGraphics = this.add.graphics().setDepth(5);
    this.fxGraphics = this.add.graphics().setDepth(8);

    // Drill rig sprite
    this.drillRigSprite = this.add.image(0, 0, 'drill_rig').setOrigin(0.5, 0.94).setDepth(7);

    // TBM sprite
    this.tbmSprite = this.add.image(0, 0, 'tbm_shield').setOrigin(0.55, 0.5).setDepth(7).setVisible(false);

    // Depth ruler labels (0m to 40m)
    this.depthLabels = [];
    for (let d = 0; d <= 40; d += 10) {
      const txt = this.add
        .text(6, 0, `${d}m`, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '12px',
          color: '#e5f2fc',
          backgroundColor: '#13202ddd',
          padding: { x: 4, y: 2 },
        })
        .setDepth(10);
      this.depthLabels.push(txt);
    }
    this.positionDepthLabels();

    this.portalLabel = this.add
      .text(0, 0, 'WEST PORTAL', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '11px',
        color: '#ffe29a',
        backgroundColor: '#142536dd',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(10)
      .setVisible(false);

    this.targetLabel = this.add
      .text(0, 0, 'TARGET STATION', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '11px',
        color: '#8ef5be',
        backgroundColor: '#142536dd',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(10)
      .setVisible(false);

    // Keyboard bindings
    if (this.input.keyboard) {
      this.keys = {
        up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
        left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        w: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        s: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        space: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        b: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.B),
        p: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P),
      };
    }

    // Pointer interactions on canvas
    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.paused) return;
      sound.unlockAndStartBgm();
      this.handleCanvasPointerDown(ptr);
    });

    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing') {
        this.callbacks?.onTooltipChange(null);
        return;
      }
      if (this.dragSteering && this.phase === 'tbm') {
        const dy = ptr.y - this.dragLastY;
        this.dragLastY = ptr.y;
        this.tbm.depthM = Phaser.Math.Clamp(this.tbm.depthM + dy / this.layout.pxPerM, 10, 36);
        return;
      }
      this.updateHoverTooltip(ptr.x, ptr.y);
    });

    this.input.on('pointerup', () => {
      this.dragSteering = false;
    });

    this.boundResizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.computeLayout(gameSize.width, gameSize.height);
      this.positionStaticSprites();
    };
    this.scale.on('resize', this.boundResizeHandler);

    this.events.once('shutdown', () => {
      if (this.boundResizeHandler) {
        this.scale.off('resize', this.boundResizeHandler);
      }
      this.structureSprites.forEach((s) => s.destroy());
      this.structureSprites.clear();
      this.strataLabels.forEach((t) => t.destroy());
      this.strataLabels = [];
    });

    // Load initial contract for live background preview
    this.loadContract(1, false);
    this.positionStaticSprites();
  }

  private computeLayout(w: number, h: number): void {
    const isNarrow = w < 700;
    const left = isNarrow ? 36 : 52;
    const right = w - (isNarrow ? 12 : 22);
    const surfaceY = Math.round(h * (isNarrow ? 0.30 : 0.29));
    const bottomY = Math.round(h * (isNarrow ? 0.80 : 0.83));
    const plotW = Math.max(220, right - left);
    const plotH = Math.max(180, bottomY - surfaceY);
    const maxDepthM = 40;

    this.layout = {
      width: w,
      height: h,
      left,
      right,
      plotW,
      surfaceY,
      bottomY,
      plotH,
      maxDepthM,
      pxPerM: plotH / maxDepthM,
    };

    if (this.skyImg) {
      this.skyImg.setSize(w, surfaceY + 4);
      // sky_surface is 2048x1024 with city skyline + river horizon around y = 610px.
      // Scale to fit surfaceY cleanly and shift tilePositionY so the skyline sits right on surfaceY.
      const scale = Math.max(surfaceY / 560, w / 2048);
      this.skyImg.setTileScale(scale, scale);
      this.skyImg.tilePositionY = Math.max(0, 605 - surfaceY / scale);
      this.skyImg.setPosition(0, 0);
    }

    this.positionDepthLabels();
  }

  private positionDepthLabels(): void {
    if (!this.layout || this.depthLabels.length === 0) return;
    this.depthLabels.forEach((lbl, idx) => {
      const d = idx * 10;
      lbl.setPosition(4, Math.round(this.layout.surfaceY + d * this.layout.pxPerM - 8));
    });
  }

  private createInitialTbm(c: ContractDef): TbmState {
    const startDepth = c.tbmStartDepthM ?? 21;
    const targetP = this.computeTargetPressure(c, 0.08, startDepth);
    return {
      active: false,
      moving: false,
      xNorm: 0.08,
      depthM: startDepth,
      pitchDeg: 0,
      chamberPressure: targetP,
      targetPressure: targetP,
      flooding: 0,
      blowoutActive: false,
      bulkheadSealed: false,
      pumpActive: false,
      sonarCooldown: 0,
      sinkholeDamage: 0,
      reachedGoal: false,
    };
  }

  // ===== Public Control API (called by HUD / main.ts / window.game) =====

  public startGame(): void {
    this.screen = 'playing';
    this.paused = false;
    sound.unlockAndStartBgm();
    this.loadContract(1, true);
    this.emitState();
  }

  public selectContract(contractId: number): void {
    this.screen = 'playing';
    this.paused = false;
    this.loadContract(contractId, true);
    this.emitState();
  }

  public retryContract(): void {
    this.selectContract(this.contract.id);
  }

  public nextContract(): void {
    const nextId = this.contract.id < CONTRACTS.length ? this.contract.id + 1 : 1;
    this.selectContract(nextId);
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public proceedFromInvestigation(): void {
    if (this.phase !== 'investigate') return;
    if (this.borings.filter((b) => b.complete).length < this.contract.requiredBorings) {
      this.callbacks?.onToast(`Drill at least ${this.contract.requiredBorings} core samples first!`);
      return;
    }
    sound.play('click');
    if (this.contract.hasFoundationPhase) {
      this.enterFoundationPhase();
    } else if (this.contract.hasTbmPhase) {
      this.enterTbmPhase();
    }
  }

  public setFoundationKind(kind: FoundationKind): void {
    if (this.phase !== 'foundation' || this.quakeRunning) return;
    const fp = this.foundations.get(this.selectedSlotId);
    if (!fp) return;
    const prevCost = this.getFoundationCost(fp);
    const nextDepth = kind === 'shallow' ? 6 : Math.max(fp.depthM, 26);
    const candidate: FoundationPlacement = { ...fp, kind, depthM: nextDepth };
    const nextCost = this.getFoundationCost(candidate);
    if (this.budget + prevCost - nextCost < 0) {
      sound.play('alarm');
      this.callbacks?.onToast('Not enough budget for this foundation!');
      return;
    }
    this.budget = this.budget + prevCost - nextCost;
    this.foundations.set(this.selectedSlotId, candidate);
    sound.play('place');
    if (kind === 'piles') {
      this.callbacks?.onConceptTrigger('deep_piles');
    }
    this.syncFoundationUi();
    this.updateTutorialText();
    this.emitState();
  }

  public toggleDrainageColumns(): void {
    if (this.phase !== 'foundation' || this.quakeRunning) return;
    const fp = this.foundations.get(this.selectedSlotId);
    if (!fp) return;
    const prevCost = this.getFoundationCost(fp);
    const candidate: FoundationPlacement = { ...fp, hasDrainage: !fp.hasDrainage };
    const nextCost = this.getFoundationCost(candidate);
    if (this.budget + prevCost - nextCost < 0) {
      sound.play('alarm');
      this.callbacks?.onToast('Not enough budget for drainage columns!');
      return;
    }
    this.budget = this.budget + prevCost - nextCost;
    this.foundations.set(this.selectedSlotId, candidate);
    sound.play('place');
    if (candidate.hasDrainage) {
      this.callbacks?.onConceptTrigger('drainage_columns');
    }
    this.syncFoundationUi();
    this.updateTutorialText();
    this.emitState();
  }

  public adjustPileDepth(deltaM: number): void {
    if (this.phase !== 'foundation' || this.quakeRunning) return;
    const fp = this.foundations.get(this.selectedSlotId);
    if (!fp || fp.kind !== 'piles') {
      this.callbacks?.onToast('Switch to Bedrock Piles to adjust pile depth!');
      return;
    }
    fp.depthM = Phaser.Math.Clamp(fp.depthM + deltaM, 12, 36);
    sound.play('click', { rate: deltaM > 0 ? 1.1 : 0.92 });
    this.syncFoundationUi();
  }

  public runEarthquakeTest(): void {
    if (this.phase !== 'foundation' || this.quakeRunning) return;
    this.quakeRunning = true;
    this.quakeDone = false;
    this.quakeTimer = 3.6;
    this.callbacks?.onConceptTrigger('liquefaction');
    sound.play('quake');
    this.cameras.main.shake(3400, 0.008);

    // Evaluate each foundation slot's geotechnical stability
    for (const slot of this.contract.foundationSlots) {
      const fp = this.foundations.get(slot.id);
      if (!fp) continue;
      const bedrockM = getBedrockDepthAt(this.contract, slot.xNorm);
      const anchoredInBedrock = fp.kind === 'piles' && fp.depthM >= bedrockM + 1.2;
      const needsDrainageToo = this.contract.quakeMagnitude >= 6.6;

      if (anchoredInBedrock && (!needsDrainageToo || fp.hasDrainage)) {
        fp.passed = true;
      } else if (fp.kind === 'piles' && fp.depthM >= bedrockM - 2 && fp.hasDrainage) {
        fp.passed = true;
      } else {
        fp.passed = false;
      }
    }

    this.syncFoundationUi();
    this.callbacks?.onTutorialUpdate(
      `Magnitude ${this.contract.quakeMagnitude.toFixed(1)} Earthquake! Watch how loose wet sand behaves!`,
    );
  }

  // TBM Controls
  public setSteerInput(dir: number): void {
    this.steerDir = dir;
  }

  public setPressureInput(dir: number): void {
    this.pressDir = dir;
  }

  public nudgePressure(delta: number): void {
    if (this.phase !== 'tbm') return;
    this.tbm.chamberPressure = Phaser.Math.Clamp(
      Math.round((this.tbm.chamberPressure + delta) * 10) / 10,
      0.5,
      6.0,
    );
    sound.play('click', { rate: delta > 0 ? 1.08 : 0.92 });
    this.callbacks?.onTbmUiSync({ ...this.tbm });
  }

  public toggleTbmMoving(): void {
    if (this.phase !== 'tbm') return;
    if (this.tbm.blowoutActive || this.tbm.flooding > 15) {
      sound.play('alarm');
      this.callbacks?.onToast('Seal bulkhead and drain flooded chamber before boring!');
      return;
    }
    this.tbm.moving = !this.tbm.moving;
    sound.play('click');
    this.callbacks?.onTbmUiSync({ ...this.tbm });
  }

  public triggerSonarPing(): void {
    if (this.phase !== 'tbm') return;
    if (this.tbm.sonarCooldown > 0) return;
    this.tbm.sonarCooldown = 1.6;
    const tx = this.xNormToPx(this.tbm.xNorm) + 28;
    const ty = this.depthToPx(this.tbm.depthM);
    this.sonarWaves.push({
      x: tx,
      y: ty,
      radius: 12,
      maxRadius: Math.max(190, this.layout.plotW * 0.34),
      alpha: 1,
    });
    sound.play('sonar');
    this.callbacks?.onConceptTrigger('sonar_pockets');

    // Reveal water pockets ahead within sonar range
    let foundAny = false;
    for (const wp of this.waterPockets) {
      const dx = wp.xNorm - this.tbm.xNorm;
      if (dx > -0.04 && dx < 0.36) {
        if (!wp.revealed) {
          wp.revealed = true;
          foundAny = true;
          this.score += 50;
        }
      }
    }
    this.revealedZones.push({ xNorm: Math.min(1, this.tbm.xNorm + 0.18), halfWidthNorm: 0.16 });
    if (foundAny) {
      this.callbacks?.onToast('Sonar detected a pressurized water pocket ahead! Steer around it.');
    }
    this.emitState();
  }

  public sealBulkhead(): void {
    if (this.phase !== 'tbm' || !this.tbm.blowoutActive) return;
    if (this.tbm.bulkheadSealed) return;
    this.tbm.bulkheadSealed = true;
    sound.play('bulkhead');
    this.callbacks?.onToast('Bulkhead sealed! Now activate Pump Water to drain the chamber.');
    this.callbacks?.onTbmUiSync({ ...this.tbm });
  }

  public toggleDewateringPump(): void {
    if (this.phase !== 'tbm') return;
    if (!this.tbm.bulkheadSealed && this.tbm.blowoutActive) {
      sound.play('alarm');
      this.callbacks?.onToast('Seal the Bulkhead first so more water stops rushing in!');
      return;
    }
    if (this.tbm.flooding <= 0) return;
    this.tbm.pumpActive = !this.tbm.pumpActive;
    sound.play('pump');
    this.callbacks?.onTbmUiSync({ ...this.tbm });
  }

  public getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.max(0, Math.ceil(this.integrity / 34)),
      contractId: this.contract.id,
      contractName: this.contract.name,
      phase: this.phase,
      budget: this.budget,
      integrity: Math.round(this.integrity),
      boringsCompleted: this.borings.filter((b) => b.complete).length,
      boringsRequired: this.contract.requiredBorings,
      tbmProgress: this.contract.hasTbmPhase
        ? Math.round(
            Phaser.Math.Clamp(
              (this.tbm.xNorm - 0.08) / Math.max(0.01, (this.contract.tbmTargetXNorm ?? 0.9) - 0.08),
              0,
              1,
            ) * 100,
          )
        : 0,
      player: {
        x: Math.round(this.phase === 'tbm' ? this.xNormToPx(this.tbm.xNorm) : this.xNormToPx(this.drillRigXNorm)),
        y: Math.round(this.phase === 'tbm' ? this.depthToPx(this.tbm.depthM) : this.layout.surfaceY),
      },
    };
  }

  public simStep(seconds: number): void {
    const dt = 1 / 60;
    const steps = Math.max(1, Math.round(seconds / dt));
    for (let i = 0; i < steps; i++) {
      this.stepSimulation(dt);
    }
    this.renderCrossSection();
  }

  // ===== Contract & Phase Setup =====

  private loadContract(contractId: number, triggerIntroConcept: boolean): void {
    const idx = Math.max(0, CONTRACTS.findIndex((c) => c.id === contractId));
    this.contractIndex = idx;
    this.contract = CONTRACTS[idx];
    this.phase = 'investigate';
    this.budget = this.contract.budget;
    this.integrity = 100;
    this.borings = [];
    this.revealedZones = [{ xNorm: 0.06, halfWidthNorm: 0.06 }];
    this.waterPockets = this.contract.waterPockets.map((wp) => ({
      ...wp,
      revealed: false,
      breached: false,
      drained: 0,
    }));
    this.foundations.clear();
    this.sinkholes = [];
    this.quakeRunning = false;
    this.quakeDone = false;
    this.quakeTimer = 0;
    this.activeDrillingBoring = null;
    this.drillRigXNorm = 0.16;
    this.drillRigTargetXNorm = 0.16;
    this.tbm = this.createInitialTbm(this.contract);
    this.tunnelPath = [];
    this.sonarWaves = [];
    this.particles = [];

    // Recreate structure sprites for this contract
    this.structureSprites.forEach((s) => s.destroy());
    this.structureSprites.clear();

    for (const slot of this.contract.foundationSlots) {
      const sprite = this.add
        .image(0, 0, slot.structure)
        .setOrigin(0.5, 0.96)
        .setDepth(6)
        .setVisible(false);
      this.structureSprites.set(slot.id, sprite);
      this.foundations.set(slot.id, {
        slotId: slot.id,
        kind: 'shallow',
        depthM: 6,
        hasDrainage: false,
        tiltDeg: 0,
        sinkM: 0,
        passed: null,
      });
    }
    this.selectedSlotId = this.contract.foundationSlots[0]?.id ?? '';

    this.drillRigSprite.setVisible(true);
    this.tbmSprite.setVisible(false);
    this.portalLabel.setVisible(false);
    this.targetLabel.setVisible(false);

    this.positionStaticSprites();
    this.updateTutorialText();
    this.emitState();
    void triggerIntroConcept;
  }

  private enterFoundationPhase(): void {
    this.phase = 'foundation';
    this.drillRigSprite.setVisible(false);
    this.structureSprites.forEach((s) => s.setVisible(true));
    // Deduct base shallow footing cost for each slot already included
    for (const slot of this.contract.foundationSlots) {
      this.budget = Math.max(0, this.budget - COST_SHALLOW);
    }
    this.positionStaticSprites();
    this.syncFoundationUi();
    this.updateTutorialText();
    this.emitState();
    this.callbacks?.onConceptTrigger('deep_piles');
  }

  private enterTbmPhase(): void {
    this.phase = 'tbm';
    this.drillRigSprite.setVisible(false);
    this.tbm = this.createInitialTbm(this.contract);
    this.tbm.active = true;
    this.tbm.moving = false;
    this.tunnelPath = [{ xNorm: this.tbm.xNorm, depthM: this.tbm.depthM }];
    this.tbmSprite.setVisible(true);
    this.portalLabel.setVisible(true);
    this.targetLabel.setVisible(true);
    this.revealedZones.push({ xNorm: 0.10, halfWidthNorm: 0.10 });
    this.positionStaticSprites();
    this.callbacks?.onTbmUiSync({ ...this.tbm });
    this.updateTutorialText();
    this.emitState();
    this.callbacks?.onConceptTrigger('tbm_pressure');
  }

  private getFoundationCost(fp: FoundationPlacement): number {
    const base = fp.kind === 'piles' ? COST_PILES : COST_SHALLOW;
    return base + (fp.hasDrainage ? COST_DRAINAGE : 0);
  }

  private syncFoundationUi(): void {
    const slots = this.contract.foundationSlots.map((s) => ({
      id: s.id,
      label: s.label,
      placement: this.foundations.get(s.id)!,
      bedrockDepthM: Math.round(getBedrockDepthAt(this.contract, s.xNorm)),
    }));
    this.callbacks?.onFoundationUiSync(slots, this.selectedSlotId, this.quakeRunning);
  }

  private updateTutorialText(): void {
    if (this.screen !== 'playing') {
      this.callbacks?.onTutorialUpdate(null);
      return;
    }
    if (this.contract.id === 1) {
      if (this.phase === 'investigate') {
        const done = this.borings.filter((b) => b.complete).length;
        if (done === 0) {
          this.callbacks?.onTutorialUpdate(
            'Step 1: Tap or click anywhere on the ground to drill your first Core-Sample Boring!',
          );
        } else if (done < this.contract.requiredBorings) {
          this.callbacks?.onTutorialUpdate(
            'Step 2: Great! Hover/tap the revealed layers to read soil data, then drill 1 more core sample.',
          );
        } else {
          this.callbacks?.onTutorialUpdate(
            'Step 3: Underground strata mapped! Click "Proceed to Engineering →" to design the bridge foundations.',
          );
        }
      } else if (this.phase === 'foundation' && !this.quakeRunning) {
        const allAnchored = this.contract.foundationSlots.every((s) => {
          const fp = this.foundations.get(s.id);
          return fp && fp.kind === 'piles' && fp.depthM >= getBedrockDepthAt(this.contract, s.xNorm);
        });
        if (!allAnchored) {
          this.callbacks?.onTutorialUpdate(
            'Step 4: Tap each Bridge Pier, switch to Bedrock Piles, and set Pile Depth into gray Granite Bedrock!',
          );
        } else {
          this.callbacks?.onTutorialUpdate(
            'Step 5: Both piers are anchored to Bedrock! Click "Run Earthquake Test" to test against liquefaction!',
          );
        }
      }
    } else if (this.phase === 'tbm') {
      if (this.tbm.blowoutActive && !this.tbm.bulkheadSealed) {
        this.callbacks?.onTutorialUpdate(
          'BLOWOUT! Press "Seal Bulkhead" (B) immediately to stop pressurized water from flooding the tunnel!',
        );
      } else if (this.tbm.flooding > 5) {
        this.callbacks?.onTutorialUpdate(
          'Bulkhead sealed! Press "Pump Water" (P) to drain the flooded chamber down to 0%.',
        );
      } else {
        this.callbacks?.onTutorialUpdate(
          'Use Sonar Ping (Space) to spot water pockets, match Earth Pressure to the green zone, and Bore ▶ to the Target Station!',
        );
      }
    } else if (this.phase === 'foundation' && this.contract.id === 3 && !this.quakeRunning) {
      this.callbacks?.onTutorialUpdate(
        'Magnitude 6.8 Zone: Anchor the Metro Station with Bedrock Piles AND add Drainage Columns!',
      );
    } else {
      this.callbacks?.onTutorialUpdate(null);
    }
  }

  // ===== Pointer & Interaction Handlers =====

  private handleCanvasPointerDown(ptr: Phaser.Input.Pointer): void {
    const xNorm = this.pxToXNorm(ptr.x);
    const depthM = this.pxToDepth(ptr.y);

    if (this.phase === 'investigate') {
      if (xNorm >= 0.04 && xNorm <= 0.96 && ptr.y >= this.layout.surfaceY - 80 && ptr.y <= this.layout.bottomY) {
        this.startCoreBoring(xNorm);
      }
      this.updateHoverTooltip(ptr.x, ptr.y);
      return;
    }

    if (this.phase === 'foundation' && !this.quakeRunning) {
      // Check if player tapped near any foundation slot
      let closestId = '';
      let bestDist = 90;
      for (const slot of this.contract.foundationSlots) {
        const sx = this.xNormToPx(slot.xNorm);
        const d = Math.abs(ptr.x - sx);
        if (d < bestDist) {
          bestDist = d;
          closestId = slot.id;
        }
      }
      if (closestId) {
        this.selectedSlotId = closestId;
        sound.play('click');
        this.syncFoundationUi();
      }
      this.updateHoverTooltip(ptr.x, ptr.y);
      return;
    }

    if (this.phase === 'tbm') {
      if (ptr.y >= this.layout.surfaceY && ptr.y <= this.layout.bottomY) {
        this.dragSteering = true;
        this.dragLastY = ptr.y;
      }
      this.updateHoverTooltip(ptr.x, ptr.y);
    }
  }

  private startCoreBoring(xNorm: number): void {
    if (this.activeDrillingBoring) {
      this.callbacks?.onToast('Drill rig is currently coring...');
      return;
    }
    // Check if too close to an existing boring
    if (this.borings.some((b) => Math.abs(b.xNorm - xNorm) < 0.07)) {
      this.callbacks?.onToast('Pick a new spot along the cross-section to map more ground!');
      return;
    }
    if (this.budget < COST_BORING) {
      sound.play('alarm');
      this.callbacks?.onToast('Budget too low for another boring.');
      return;
    }
    this.budget -= COST_BORING;
    const boring: CoreBoring = {
      id: `bore_${this.borings.length + 1}`,
      xNorm,
      currentDepthM: 0,
      maxDepthM: 38,
      complete: false,
    };
    this.borings.push(boring);
    this.activeDrillingBoring = boring;
    this.drillRigTargetXNorm = xNorm;
    sound.play('drill');
    this.emitState();
  }

  private updateHoverTooltip(px: number, py: number): void {
    if (py < this.layout.surfaceY || py > this.layout.bottomY || px < this.layout.left || px > this.layout.right) {
      this.callbacks?.onTooltipChange(null);
      return;
    }
    const xNorm = this.pxToXNorm(px);
    const depthM = this.pxToDepth(py);

    // Check if this column is revealed
    const revealed =
      this.phase === 'foundation' ||
      this.revealedZones.some((z) => Math.abs(z.xNorm - xNorm) <= z.halfWidthNorm);

    if (!revealed) {
      this.callbacks?.onTooltipChange(null);
      return;
    }

    // Check revealed water pockets first
    let stratum: StratumType = getStratumAt(this.contract, xNorm, depthM);
    for (const wp of this.waterPockets) {
      if (!wp.revealed) continue;
      const dx = (xNorm - wp.xNorm) / wp.radiusXNorm;
      const dy = (depthM - wp.depthM) / wp.radiusM;
      if (dx * dx + dy * dy <= 1.1) {
        stratum = 'water_pocket';
        break;
      }
    }

    if (!this.inspectedSoilOnce) {
      this.inspectedSoilOnce = true;
    }

    this.callbacks?.onTooltipChange({
      visible: true,
      screenX: px,
      screenY: py,
      stratum: STRATA_INFO[stratum],
      depthM: Math.round(depthM),
    });
  }

  // ===== Main Update Loop =====

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.renderCrossSection();
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;

    // Gentle sky cloud drift
    if (this.skyImg) {
      this.skyImg.tilePositionX += dt * 7;
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // Update sonar waves
    for (let i = this.sonarWaves.length - 1; i >= 0; i--) {
      const w = this.sonarWaves[i];
      w.radius += 260 * dt;
      w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);
      if (w.radius >= w.maxRadius) this.sonarWaves.splice(i, 1);
    }

    if (this.screen !== 'playing') return;

    // Phase 1: Core drilling animation & keyboard rig driving
    if (this.phase === 'investigate') {
      if (!this.activeDrillingBoring && this.keys) {
        let drive = 0;
        if (this.keys.left.isDown || this.keys.a.isDown) drive -= 1;
        if (this.keys.right.isDown || this.keys.d.isDown) drive += 1;
        if (drive !== 0) {
          this.drillRigXNorm = Phaser.Math.Clamp(this.drillRigXNorm + drive * dt * 0.42, 0.06, 0.94);
          this.drillRigTargetXNorm = this.drillRigXNorm;
          this.emitState();
        }
        if (Phaser.Input.Keyboard.JustDown(this.keys.space)) {
          this.startCoreBoring(this.drillRigXNorm);
        }
      }

      const diff = this.drillRigTargetXNorm - this.drillRigXNorm;
      if (Math.abs(diff) > 0.004) {
        this.drillRigXNorm += Math.sign(diff) * Math.min(Math.abs(diff), dt * 0.45);
      } else if (this.activeDrillingBoring) {
        this.activeDrillingBoring.currentDepthM += dt * 28;
        // Emit dirt sparks
        if (Math.random() < 0.55) {
          this.particles.push({
            x: this.xNormToPx(this.activeDrillingBoring.xNorm) + Phaser.Math.Between(-5, 5),
            y: this.depthToPx(this.activeDrillingBoring.currentDepthM),
            vx: Phaser.Math.Between(-28, 28),
            vy: Phaser.Math.Between(-45, -10),
            life: 0.35,
            maxLife: 0.35,
            color: 0xe6c28b,
            radius: 2.5,
          });
        }
        if (this.activeDrillingBoring.currentDepthM >= this.activeDrillingBoring.maxDepthM) {
          this.activeDrillingBoring.currentDepthM = this.activeDrillingBoring.maxDepthM;
          this.activeDrillingBoring.complete = true;
          const bx = this.activeDrillingBoring.xNorm;
          this.revealedZones.push({ xNorm: bx, halfWidthNorm: 0.18 });
          // Reveal nearby water pockets
          for (const wp of this.waterPockets) {
            if (Math.abs(wp.xNorm - bx) <= 0.19) {
              wp.revealed = true;
            }
          }
          this.score += 100;
          this.activeDrillingBoring = null;
          sound.play('sample');
          this.callbacks?.onConceptTrigger('core_sampling');
          this.updateTutorialText();
          this.emitState();
        }
      }
      this.positionStaticSprites();
    }

    // Phase 2: Earthquake & Liquefaction Simulation
    if (this.phase === 'foundation' && this.quakeRunning) {
      this.quakeTimer -= dt;
      // Animate failing structures tilting & sinking
      for (const slot of this.contract.foundationSlots) {
        const fp = this.foundations.get(slot.id);
        if (!fp) continue;
        if (fp.passed === false) {
          fp.tiltDeg = Phaser.Math.Linear(fp.tiltDeg, slot.xNorm < 0.5 ? -18 : 17, dt * 1.4);
          fp.sinkM = Phaser.Math.Linear(fp.sinkM, 4.2, dt * 1.3);
        }
        // Spawn liquefaction bubbles in loose wet sand
        if (!fp.hasDrainage && Math.random() < 0.35) {
          this.particles.push({
            x: this.xNormToPx(slot.xNorm) + Phaser.Math.Between(-42, 42),
            y: this.depthToPx(Phaser.Math.FloatBetween(7, 16)),
            vx: Phaser.Math.Between(-10, 10),
            vy: Phaser.Math.Between(-40, -18),
            life: 0.55,
            maxLife: 0.55,
            color: 0x6fd9f7,
            radius: 3,
          });
        }
      }
      this.positionStaticSprites();

      if (this.quakeTimer <= 0 && !this.quakeDone) {
        this.quakeDone = true;
        this.quakeRunning = false;
        this.finishEarthquakeEvaluation();
      }
    }

    // Phase 3: TBM Steering & Pressure Balance
    if (this.phase === 'tbm') {
      this.stepTbm(dt);
    }
  }

  private finishEarthquakeEvaluation(): void {
    const allPassed = this.contract.foundationSlots.every((s) => this.foundations.get(s.id)?.passed === true);
    if (allPassed) {
      this.score += 350 + this.budget * 2;
      sound.play('success');
      if (this.contract.hasTbmPhase) {
        this.callbacks?.onToast('Station stabilized! Launching Tunnel Boring Machine phase!');
        this.time.delayedCall(900, () => {
          this.enterTbmPhase();
        });
      } else {
        this.phase = 'complete';
        this.emitState();
        this.callbacks?.onContractResult(
          true,
          `${this.contract.name} Certified Safe!`,
          'Your deep bedrock-anchored foundations resisted the Magnitude ' +
            this.contract.quakeMagnitude.toFixed(1) +
            ' earthquake even as the surrounding loose wet sand liquefied!',
          `Budget Remaining: $${this.budget}k • Structural Safety: 100% • Score: ${this.score}`,
        );
      }
    } else {
      this.integrity = Math.max(20, this.integrity - 45);
      sound.play('alarm');
      this.emitState();
      const needsDrain = this.contract.quakeMagnitude >= 6.6;
      this.callbacks?.onContractResult(
        false,
        'Liquefaction Failure!',
        needsDrain
          ? 'During the strong 6.8 earthquake, water-saturated loose sand turned into quicksand! Anchor Bedrock Piles deep into gray Granite AND add Drainage Columns.'
          : 'The shallow or under-depth footing sank into liquefied loose wet sand! Retry and drive Bedrock Piles all the way down into solid gray Granite Bedrock.',
        'Tip: Hover or tap soil layers to check the exact depth of Granite Bedrock before testing.',
      );
    }
  }

  private stepTbm(dt: number): void {
    if (this.tbm.sonarCooldown > 0) {
      this.tbm.sonarCooldown = Math.max(0, this.tbm.sonarCooldown - dt);
    }

    // Keyboard controls
    let kbSteer = 0;
    let kbPress = 0;
    if (this.keys) {
      if (this.keys.up.isDown || this.keys.w.isDown) kbSteer -= 1;
      if (this.keys.down.isDown || this.keys.s.isDown) kbSteer += 1;
      if (this.keys.left.isDown || this.keys.a.isDown) kbPress -= 1;
      if (this.keys.right.isDown || this.keys.d.isDown) kbPress += 1;
      if (Phaser.Input.Keyboard.JustDown(this.keys.space)) this.triggerSonarPing();
      if (Phaser.Input.Keyboard.JustDown(this.keys.b)) this.sealBulkhead();
      if (Phaser.Input.Keyboard.JustDown(this.keys.p)) this.toggleDewateringPump();
    }

    const steer = this.steerDir !== 0 ? this.steerDir : kbSteer;
    const press = this.pressDir !== 0 ? this.pressDir : kbPress;

    if (press !== 0) {
      this.tbm.chamberPressure = Phaser.Math.Clamp(this.tbm.chamberPressure + press * dt * 1.45, 0.5, 6.0);
    }

    // Compute ambient target pressure at TBM nose
    this.tbm.targetPressure = this.computeTargetPressure(this.contract, this.tbm.xNorm, this.tbm.depthM);

    // Handle Blowout & Dewatering
    if (this.tbm.blowoutActive) {
      this.tbm.moving = false;
      if (!this.tbm.bulkheadSealed) {
        this.tbm.flooding = Math.min(100, this.tbm.flooding + dt * 16);
        this.integrity = Math.max(0, this.integrity - dt * 5.5);
        // Water spray particles
        if (Math.random() < 0.7) {
          this.particles.push({
            x: this.xNormToPx(this.tbm.xNorm) + 22,
            y: this.depthToPx(this.tbm.depthM) + Phaser.Math.Between(-10, 10),
            vx: Phaser.Math.Between(-110, -35),
            vy: Phaser.Math.Between(-45, 45),
            life: 0.45,
            maxLife: 0.45,
            color: 0x5fd8ff,
            radius: 3.5,
          });
        }
      } else if (this.tbm.pumpActive) {
        this.tbm.flooding = Math.max(0, this.tbm.flooding - dt * 26);
        this.pumpSfxAccum += dt;
        if (this.pumpSfxAccum >= 0.48) {
          this.pumpSfxAccum = 0;
          sound.play('pump', { volume: 0.5 });
        }
        if (this.tbm.flooding <= 0.1) {
          this.tbm.flooding = 0;
          this.tbm.blowoutActive = false;
          this.tbm.bulkheadSealed = false;
          this.tbm.pumpActive = false;
          sound.play('sample');
          this.callbacks?.onToast('Chamber drained! Resume boring when ready.');
          this.updateTutorialText();
        }
      }
      if (this.tbm.flooding >= 99.5 || this.integrity <= 0) {
        this.failTbm('Tunnel Chamber Flooded!', 'Water overwhelmed the TBM shield. Remember: Seal the Bulkhead (B) first, then run the Dewatering Pump (P)!');
        return;
      }
    }

    // Normal TBM advancement
    if (this.tbm.moving && !this.tbm.blowoutActive) {
      const stratum = getStratumAt(this.contract, this.tbm.xNorm, this.tbm.depthM);
      const speedMult = stratum === 'granite' ? 0.65 : stratum === 'clay' ? 1.0 : 0.9;
      this.tbm.xNorm += dt * 0.036 * speedMult;

      if (steer !== 0) {
        this.tbm.depthM = Phaser.Math.Clamp(this.tbm.depthM + steer * dt * 6.5, 10, 36);
        this.tbm.pitchDeg = Phaser.Math.Linear(this.tbm.pitchDeg, steer * 16, dt * 8);
      } else {
        this.tbm.pitchDeg = Phaser.Math.Linear(this.tbm.pitchDeg, 0, dt * 6);
      }

      // Reveal corridor around TBM
      const lastZone = this.revealedZones[this.revealedZones.length - 1];
      if (!lastZone || Math.abs(lastZone.xNorm - this.tbm.xNorm) > 0.05) {
        this.revealedZones.push({ xNorm: this.tbm.xNorm + 0.04, halfWidthNorm: 0.09 });
      }

      // Append tunnel lining node
      const lastNode = this.tunnelPath[this.tunnelPath.length - 1];
      if (!lastNode || Math.abs(lastNode.xNorm - this.tbm.xNorm) > 0.012) {
        this.tunnelPath.push({ xNorm: this.tbm.xNorm, depthM: this.tbm.depthM });
      }

      // Rumble SFX
      this.tbmSfxAccum += dt;
      if (this.tbmSfxAccum >= 0.42) {
        this.tbmSfxAccum = 0;
        sound.play('tbm', { volume: 0.38 });
      }

      // Pressure balance check
      const pDiff = this.tbm.chamberPressure - this.tbm.targetPressure;
      if (pDiff < -0.75) {
        // Under-pressurized -> surface sinkhole risk!
        const rate = stratum === 'loose_wet_sand' ? 14 : 7.5;
        this.tbm.sinkholeDamage = Math.min(100, this.tbm.sinkholeDamage + dt * rate);
        this.integrity = Math.max(0, this.integrity - dt * rate * 0.7);
        this.recordSinkhole(this.tbm.xNorm, dt * 16);
      } else if (pDiff > 0.95) {
        // Over-pressurized -> risk of soil fracture / blowout
        this.integrity = Math.max(0, this.integrity - dt * 7.5);
      }

      // Too shallow beneath riverbed?
      if (this.tbm.depthM < 13.5 && stratum === 'loose_wet_sand') {
        this.tbm.sinkholeDamage = Math.min(100, this.tbm.sinkholeDamage + dt * 12);
        this.integrity = Math.max(0, this.integrity - dt * 9);
        this.recordSinkhole(this.tbm.xNorm, dt * 18);
      }

      // Check water pocket collisions
      for (const wp of this.waterPockets) {
        if (wp.breached) continue;
        const dx = (this.tbm.xNorm - wp.xNorm) / (wp.radiusXNorm * 0.95);
        const dy = (this.tbm.depthM - wp.depthM) / (wp.radiusM * 0.95);
        if (dx * dx + dy * dy <= 1.0) {
          wp.revealed = true;
          wp.breached = true;
          this.triggerBlowout();
          break;
        }
      }

      if (this.integrity <= 0) {
        this.failTbm(
          'Surface Sinkhole Collapse!',
          'Ground settlement above the tunnel exceeded safe limits. Keep TBM Earth-Pressure inside the green target band and stay deeper than loose riverbed sand!',
        );
        return;
      }

      // Check victory at Target Station
      const targetX = this.contract.tbmTargetXNorm ?? 0.9;
      if (this.tbm.xNorm >= targetX) {
        this.tbm.moving = false;
        this.tbm.reachedGoal = true;
        this.phase = 'complete';
        this.score += 500 + Math.round(this.integrity * 3);
        sound.play('success');
        this.emitState();
        this.callbacks?.onContractResult(
          true,
          `${this.contract.name} Breakthrough!`,
          'Your Tunnel Boring Machine safely reached the East Subway Station beneath the riverbed without causing a surface sinkhole!',
          `Safety Integrity: ${Math.round(this.integrity)}% • Budget Left: $${this.budget}k • Total Score: ${this.score}`,
        );
        return;
      }
    }

    this.positionStaticSprites();

    this.uiSyncAccum += dt;
    if (this.uiSyncAccum >= 0.08) {
      this.uiSyncAccum = 0;
      this.callbacks?.onTbmUiSync({ ...this.tbm });
      this.emitState();
    }
  }

  private triggerBlowout(): void {
    this.tbm.blowoutActive = true;
    this.tbm.moving = false;
    this.tbm.bulkheadSealed = false;
    this.tbm.pumpActive = false;
    this.tbm.flooding = Math.max(this.tbm.flooding, 18);
    sound.play('water');
    sound.play('alarm');
    this.cameras.main.shake(450, 0.009);
    this.callbacks?.onConceptTrigger('blowout_recovery');
    this.updateTutorialText();
    this.callbacks?.onTbmUiSync({ ...this.tbm });
  }

  private failTbm(title: string, body: string): void {
    this.tbm.moving = false;
    this.screen = 'gameover';
    sound.play('alarm');
    this.emitState();
    this.callbacks?.onContractResult(
      false,
      title,
      body,
      `Progress Reached: ${this.getSnapshot().tbmProgress}% • Try using Sonar Pings frequently and matching Chamber Pressure!`,
    );
  }

  private recordSinkhole(xNorm: number, amountPx: number): void {
    const existing = this.sinkholes.find((s) => Math.abs(s.xNorm - xNorm) < 0.04);
    if (existing) {
      existing.depthPx = Math.min(26, existing.depthPx + amountPx);
    } else {
      this.sinkholes.push({ xNorm, depthPx: amountPx });
    }
  }

  private computeTargetPressure(contract: ContractDef, xNorm: number, depthM: number): number {
    // Hydrostatic + overburden earth pressure in bar (~1.0 to 4.8 bar)
    let p = 0.8 + depthM * 0.095;
    if (contract.riverRange && xNorm >= contract.riverRange[0] && xNorm <= contract.riverRange[1]) {
      p += 0.65; // Extra water weight from river overhead
    }
    const stratum = getStratumAt(contract, xNorm, depthM);
    if (stratum === 'loose_wet_sand') p += 0.35;
    if (stratum === 'granite') p -= 0.45;
    return Math.round(Phaser.Math.Clamp(p, 1.0, 5.2) * 10) / 10;
  }

  // ===== Positioning & Rendering =====

  private positionStaticSprites(): void {
    if (!this.layout) return;

    // Drill rig
    const rigScale = Phaser.Math.Clamp(this.layout.plotW / 1800, 0.24, 0.36);
    this.drillRigSprite.setScale(rigScale);
    this.drillRigSprite.setPosition(this.xNormToPx(this.drillRigXNorm), this.layout.surfaceY + 2);

    // Foundation structures
    for (const slot of this.contract.foundationSlots) {
      const sprite = this.structureSprites.get(slot.id);
      const fp = this.foundations.get(slot.id);
      if (!sprite || !fp) continue;
      const sx = this.xNormToPx(slot.xNorm);
      const sy = this.layout.surfaceY + 4 + fp.sinkM * this.layout.pxPerM;
      const baseScale = slot.structure === 'subway_station' ? 0.56 : 0.44;
      const responsiveScale = baseScale * Phaser.Math.Clamp(this.layout.width / 1150, 0.65, 1.05);
      sprite.setScale(responsiveScale);
      sprite.setPosition(sx, sy);
      sprite.setAngle(fp.tiltDeg);
    }

    // TBM shield
    if (this.tbmSprite) {
      const tbmScale = Phaser.Math.Clamp(this.layout.pxPerM / 34, 0.16, 0.28);
      this.tbmSprite.setScale(tbmScale);
      this.tbmSprite.setPosition(this.xNormToPx(this.tbm.xNorm), this.depthToPx(this.tbm.depthM));
      this.tbmSprite.setAngle(this.tbm.pitchDeg);
    }

    if (this.portalLabel && this.targetLabel) {
      this.portalLabel.setPosition(this.xNormToPx(0.08), this.depthToPx(this.contract.tbmStartDepthM ?? 21) - 24);
      this.targetLabel.setPosition(
        this.xNormToPx(this.contract.tbmTargetXNorm ?? 0.88),
        this.depthToPx(this.contract.tbmTargetDepthM ?? 22) - 28,
      );
    }
  }

  private renderCrossSection(): void {
    const g = this.bgGraphics;
    const fg = this.fogGraphics;
    const fx = this.fxGraphics;
    g.clear();
    fg.clear();
    fx.clear();

    const { left, right, plotW, surfaceY, bottomY, plotH, pxPerM } = this.layout;
    const samples = 24;

    // 1. Draw each geological stratum polygon
    for (const band of this.contract.strata) {
      const info = STRATA_INFO[band.type];
      g.fillStyle(info.colorNum, 1);
      g.beginPath();
      for (let i = 0; i <= samples; i++) {
        const xn = i / samples;
        const px = left + xn * plotW;
        const py = surfaceY + sampleProfile(band.topProfile, xn) * pxPerM;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      for (let i = samples; i >= 0; i--) {
        const xn = i / samples;
        const px = left + xn * plotW;
        const py = surfaceY + sampleProfile(band.bottomProfile, xn) * pxPerM;
        g.lineTo(px, py);
      }
      g.closePath();
      g.fillPath();

      // Stratum border line
      g.lineStyle(1.5, 0x1b2a38, 0.55);
      g.beginPath();
      for (let i = 0; i <= samples; i++) {
        const xn = i / samples;
        const px = left + xn * plotW;
        const py = surfaceY + sampleProfile(band.topProfile, xn) * pxPerM;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.strokePath();

      // Geological hatching / texture cues
      this.drawStratumTexture(g, band.type, band.topProfile, band.bottomProfile);
    }

    // 2. River Channel (if present)
    if (this.contract.riverRange && this.contract.riverDepthM) {
      const [r0, r1] = this.contract.riverRange;
      const rSamples = 18;
      g.fillStyle(0x2d82b5, 0.92);
      g.beginPath();
      g.moveTo(left + r0 * plotW, surfaceY + 2);
      for (let i = 0; i <= rSamples; i++) {
        const u = (i / rSamples) * 2 - 1;
        const xn = r0 + (i / rSamples) * (r1 - r0);
        const depth = this.contract.riverDepthM * Math.max(0, 1 - u * u);
        g.lineTo(left + xn * plotW, surfaceY + depth * pxPerM);
      }
      g.lineTo(left + r1 * plotW, surfaceY + 2);
      g.closePath();
      g.fillPath();

      // Animated river surface ripples
      g.lineStyle(2, 0xa8e6ff, 0.75);
      const rx0 = left + r0 * plotW;
      const rx1 = left + r1 * plotW;
      for (let rx = rx0 + 10; rx < rx1 - 16; rx += 32) {
        const wave = Math.sin(this.elapsed * 3.2 + rx * 0.06) * 2;
        g.lineBetween(rx, surfaceY + 4 + wave, rx + 14, surfaceY + 4 - wave);
      }
    }

    // 3. Surface ground crust & grass line + sinkholes
    g.lineStyle(4, 0x4f7d3a, 1);
    g.beginPath();
    for (let i = 0; i <= 48; i++) {
      const xn = i / 48;
      const inRiver =
        this.contract.riverRange && xn > this.contract.riverRange[0] && xn < this.contract.riverRange[1];
      if (inRiver) continue;
      let sinkOffset = 0;
      for (const sh of this.sinkholes) {
        const dist = Math.abs(xn - sh.xNorm);
        if (dist < 0.05) {
          sinkOffset += sh.depthPx * (1 - dist / 0.05);
        }
      }
      const px = left + xn * plotW;
      const py = surfaceY + sinkOffset;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.strokePath();

    // 4. Water pockets (revealed ones glow clearly)
    for (const wp of this.waterPockets) {
      if (!wp.revealed && this.screen === 'playing') continue;
      const cx = this.xNormToPx(wp.xNorm);
      const cy = this.depthToPx(wp.depthM);
      const rx = wp.radiusXNorm * plotW;
      const ry = wp.radiusM * pxPerM;
      const pulse = 1 + Math.sin(this.elapsed * 4.5) * 0.05;

      g.fillStyle(wp.breached ? 0x1e5c78 : 0x259ed4, 0.88);
      g.fillEllipse(cx, cy, rx * 2 * pulse, ry * 2 * pulse);
      g.lineStyle(2, wp.breached ? 0xff7b7b : 0x9ef0ff, 0.95);
      g.strokeEllipse(cx, cy, rx * 2 * pulse, ry * 2 * pulse);
    }

    // 5. Core-sample boring shafts
    for (const b of this.borings) {
      const bx = this.xNormToPx(b.xNorm);
      const botY = this.depthToPx(b.currentDepthM);
      fx.lineStyle(4, 0x1b2a38, 0.9);
      fx.lineBetween(bx, surfaceY, bx, botY);
      fx.lineStyle(2, 0xf7d070, 0.95);
      fx.lineBetween(bx, surfaceY, bx, botY);
      // Sample marker cap
      fx.fillStyle(0xf4a836, 1);
      fx.fillCircle(bx, surfaceY, 5);
    }

    // 6. Foundation Piles & Drainage Columns (in Foundation & TBM phases)
    if (this.phase === 'foundation' || (this.phase === 'tbm' && this.contract.hasFoundationPhase) || this.phase === 'complete') {
      for (const slot of this.contract.foundationSlots) {
        const fp = this.foundations.get(slot.id);
        if (!fp) continue;
        const sx = this.xNormToPx(slot.xNorm);
        const bedrockM = getBedrockDepthAt(this.contract, slot.xNorm);
        const isSelected = this.phase === 'foundation' && slot.id === this.selectedSlotId;

        // Selection bracket
        if (isSelected) {
          fx.lineStyle(2.5, 0xf4a836, 0.95);
          fx.strokeRect(sx - 44, surfaceY - 74, 88, 76);
        }

        // Drainage columns (gravel shafts flanking the foundation)
        if (fp.hasDrainage) {
          const drainDepthY = this.depthToPx(Math.min(bedrockM, 24));
          for (const dx of [-28, 28]) {
            fx.fillStyle(0xd9e3eb, 0.85);
            fx.fillRect(sx + dx - 5, surfaceY + 4, 10, drainDepthY - surfaceY - 4);
            fx.lineStyle(1.5, 0x2b86b5, 0.9);
            fx.strokeRect(sx + dx - 5, surfaceY + 4, 10, drainDepthY - surfaceY - 4);
          }
        }

        // Footing or Deep Piles
        if (fp.kind === 'shallow') {
          fx.fillStyle(0xb9c2c9, 1);
          fx.fillRect(sx - 24, surfaceY + 2, 48, 12);
          fx.lineStyle(1.5, 0x1b2a38, 1);
          fx.strokeRect(sx - 24, surfaceY + 2, 48, 12);
        } else {
          const tipY = this.depthToPx(fp.depthM);
          const anchored = fp.depthM >= bedrockM + 1.0;
          for (const dx of [-14, 14]) {
            fx.fillStyle(0x475a6e, 1);
            fx.fillRect(sx + dx - 4, surfaceY + 2, 8, tipY - surfaceY - 2);
            fx.lineStyle(1.5, anchored ? 0x47d484 : 0xf4a836, 1);
            fx.strokeRect(sx + dx - 4, surfaceY + 2, 8, tipY - surfaceY - 2);
            // Anchor foot
            fx.fillStyle(anchored ? 0x47d484 : 0xf4a836, 1);
            fx.fillCircle(sx + dx, tipY, 5);
          }
        }
      }
    }

    // 7. Excavated Tunnel Lining & Target Receiving Station
    if (this.phase === 'tbm' || (this.phase === 'complete' && this.contract.hasTbmPhase)) {
      // Target receiving portal
      const tx = this.xNormToPx(this.contract.tbmTargetXNorm ?? 0.88);
      const ty = this.depthToPx(this.contract.tbmTargetDepthM ?? 22);
      fx.fillStyle(0x279e5b, 0.32);
      fx.fillRoundedRect(tx - 16, ty - 24, 34, 48, 6);
      fx.lineStyle(2.5, 0x47d484, 0.95);
      fx.strokeRoundedRect(tx - 16, ty - 24, 34, 48, 6);

      // Tunnel tube
      if (this.tunnelPath.length > 1) {
        fx.lineStyle(Math.max(18, pxPerM * 2.7), 0x1d2936, 1);
        fx.beginPath();
        this.tunnelPath.forEach((n, idx) => {
          const px = this.xNormToPx(n.xNorm);
          const py = this.depthToPx(n.depthM);
          if (idx === 0) fx.moveTo(px, py);
          else fx.lineTo(px, py);
        });
        fx.strokePath();

        // Concrete ring lining highlight
        fx.lineStyle(Math.max(12, pxPerM * 1.9), 0x394b5e, 0.9);
        fx.beginPath();
        this.tunnelPath.forEach((n, idx) => {
          const px = this.xNormToPx(n.xNorm);
          const py = this.depthToPx(n.depthM);
          if (idx === 0) fx.moveTo(px, py);
          else fx.lineTo(px, py);
        });
        fx.strokePath();
      }

      // Bulkhead sealed gate visual
      if (this.tbm.bulkheadSealed) {
        const bx = this.xNormToPx(this.tbm.xNorm) + 18;
        const by = this.depthToPx(this.tbm.depthM);
        fx.fillStyle(0xeb5757, 0.95);
        fx.fillRect(bx - 4, by - 16, 8, 32);
        fx.lineStyle(2, 0xffffff, 1);
        fx.strokeRect(bx - 4, by - 16, 8, 32);
      }
    }

    // 8. Unmapped Fog-of-War Veil (merged contiguous spans for smooth alpha)
    if (this.screen === 'playing' && (this.phase === 'investigate' || this.phase === 'tbm')) {
      const cols = 48;
      const colW = plotW / cols;
      const fogAlpha = this.phase === 'investigate' ? 0.78 : 0.42;
      fg.fillStyle(0x132231, fogAlpha);
      let spanStart = -1;
      for (let i = 0; i <= cols; i++) {
        const unrevealed =
          i < cols &&
          !this.revealedZones.some((z) => Math.abs(z.xNorm - (i + 0.5) / cols) <= z.halfWidthNorm);
        if (unrevealed && spanStart === -1) {
          spanStart = i;
        } else if (!unrevealed && spanStart !== -1) {
          const x0 = Math.floor(left + spanStart * colW);
          const x1 = Math.ceil(left + i * colW);
          fg.fillRect(x0, surfaceY + 4, x1 - x0, plotH - 4);
          spanStart = -1;
        }
      }
      // Subtle blueprint grid on fog
      fg.lineStyle(1, 0x5ca4d4, 0.14);
      for (let d = 10; d < 40; d += 10) {
        const y = surfaceY + d * pxPerM;
        fg.lineBetween(left, y, right, y);
      }
    }

    // 9. Sonar Waves
    for (const w of this.sonarWaves) {
      fx.lineStyle(3, 0x57e5f7, w.alpha);
      fx.beginPath();
      fx.arc(w.x, w.y, w.radius, -0.75, 0.75, false);
      fx.strokePath();
    }

    // 10. Particles
    for (const p of this.particles) {
      fx.fillStyle(p.color, Phaser.Math.Clamp(p.life / p.maxLife, 0, 1));
      fx.fillCircle(p.x, p.y, p.radius);
    }

    // 11. Frame border around geological cross-section
    fx.lineStyle(2, 0x8ec6e8, 0.55);
    fx.strokeRect(left, surfaceY, plotW, plotH);
  }

  private drawStratumTexture(
    g: Phaser.GameObjects.Graphics,
    type: StratumType,
    topProfile: number[],
    bottomProfile: number[],
  ): void {
    const { left, plotW, surfaceY, pxPerM } = this.layout;
    const cols = 14;
    for (let i = 0; i < cols; i++) {
      const xn = (i + 0.5) / cols;
      const top = sampleProfile(topProfile, xn);
      const bot = sampleProfile(bottomProfile, xn);
      const midY = surfaceY + ((top + bot) * 0.5) * pxPerM;
      const px = left + xn * plotW;

      if (type === 'loose_wet_sand') {
        const wave = this.quakeRunning ? Math.sin(this.elapsed * 22 + i) * 6 : Math.sin(this.elapsed * 2.2 + i) * 1.5;
        g.fillStyle(this.quakeRunning ? 0x5ad4f5 : 0x56a9cc, this.quakeRunning ? 0.85 : 0.45);
        g.fillCircle(px - 10 + wave, midY - 4, 2.4);
        g.fillCircle(px + 8 - wave, midY + 5, 2.4);
      } else if (type === 'clay') {
        g.lineStyle(1.5, 0x6f4e41, 0.45);
        g.lineBetween(px - 16, midY - 3, px + 16, midY - 3);
        g.lineBetween(px - 10, midY + 5, px + 12, midY + 5);
      } else if (type === 'dense_sand') {
        g.fillStyle(0x7c5a24, 0.45);
        g.fillCircle(px - 6, midY - 2, 1.8);
        g.fillCircle(px + 5, midY + 3, 1.8);
        g.fillCircle(px + 12, midY - 4, 1.8);
      } else if (type === 'granite') {
        g.lineStyle(1.4, 0x3b444e, 0.6);
        g.lineBetween(px - 10, midY - 6, px + 6, midY + 6);
        g.lineBetween(px + 6, midY - 6, px - 6, midY + 6);
      }
    }
  }

  private xNormToPx(xNorm: number): number {
    return this.layout.left + xNorm * this.layout.plotW;
  }

  private pxToXNorm(px: number): number {
    return Phaser.Math.Clamp((px - this.layout.left) / this.layout.plotW, 0, 1);
  }

  private depthToPx(depthM: number): number {
    return this.layout.surfaceY + depthM * this.layout.pxPerM;
  }

  private pxToDepth(py: number): number {
    return Phaser.Math.Clamp((py - this.layout.surfaceY) / this.layout.pxPerM, 0, this.layout.maxDepthM);
  }

  private emitState(): void {
    this.callbacks?.onStateChange(this.getSnapshot());
  }
}
