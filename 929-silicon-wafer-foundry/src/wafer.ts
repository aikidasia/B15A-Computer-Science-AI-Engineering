import { CONCEPTS, DEFAULT_SAVE, ORDERS } from './data';
import {
  ConceptEntry,
  DieCell,
  DustParticle,
  GameStateSnapshot,
  IonType,
  LithoStage,
  OrderConfig,
  SaveData,
  ScreenState,
  WaferSummary,
} from './types';

export interface FabEventCallbacks {
  onSound?: (
    kind:
      | 'click'
      | 'spin'
      | 'alignLock'
      | 'euvFire'
      | 'etchFizz'
      | 'neutralizeGood'
      | 'neutralizeBad'
      | 'ionN'
      | 'ionP'
      | 'ionBad'
      | 'dustZap'
      | 'hepa'
      | 'alert'
      | 'yieldPass'
      | 'yieldFail',
    value?: number
  ) => void;
  onSpark?: (nx: number, ny: number, color: number) => void;
  onHepaEffect?: () => void;
  onSaveChanged?: (save: SaveData) => void;
}

export class WaferSimulation {
  public screen: ScreenState = 'title';
  public score = 0;
  public lives = 3;
  public orderIndex = 0;
  public layerIndex = 0;
  public stage: LithoStage = 'COAT';

  public dies: DieCell[] = [];
  public dust: DustParticle[] = [];
  private nextDustId = 1;

  // Stage 1: Spin-coat photoresist
  public coatProgress = 0; // 0..1
  public spinHolding = false;
  public waferSpinAngle = 0;

  // Stage 2: EUV Mask alignment & laser sweep
  public maskOffsetX = 0;
  public maskOffsetY = 0;
  public maskAligned = false;
  private wasAligned = false;
  public euvFiring = false;
  public euvSweep = 0; // 0..1

  // Stage 3: Chemical Etching & Neutralization
  public etchActive = false;
  public etchDepth = 0; // 0..1.15
  public etchNeutralized = false;

  // Stage 4: N/P Ion Doping
  public selectedIon: IonType = 'N';
  public dopingDone = 0;
  public dopingTotal = 0;

  // Stage 5: Inspection
  public inspectProgress = 0; // 0..1

  // Cleanroom Hazards & Tools
  public hepaCooldown = 0;
  public hepaMaxCooldown = 7.0;
  public thermalTemp = 21.0;
  public thermalAlert = false;
  public pressureKpa = 101.3;
  public pressureAlert = false;
  public seismicShake = 0;
  private seismicTimer = 4.5;
  private dustSpawnAcc = 0;
  private thermalDriftAngle = 0;

  // Educational & UI state
  public save: SaveData = structuredClone(DEFAULT_SAVE);
  public activeConcept: ConceptEntry | null = null;
  public conceptQueue: ConceptEntry[] = [];
  public summary: WaferSummary | null = null;
  public paused = false;
  public elapsed = 0;

  private callbacks: FabEventCallbacks;

  constructor(callbacks: FabEventCallbacks = {}) {
    this.callbacks = callbacks;
    this.buildWaferGrid(ORDERS[0]);
  }

  public hydrateSave(loaded: Partial<SaveData> | null): void {
    if (!loaded || typeof loaded !== 'object') return;
    this.save = {
      ...structuredClone(DEFAULT_SAVE),
      ...loaded,
      highestOrderUnlocked: Number.isFinite(loaded.highestOrderUnlocked)
        ? Math.max(0, Math.min(ORDERS.length - 1, loaded.highestOrderUnlocked!))
        : 0,
      ordersCleared: Number.isFinite(loaded.ordersCleared) ? loaded.ordersCleared! : 0,
      bestYieldPct: Number.isFinite(loaded.bestYieldPct) ? loaded.bestYieldPct! : 0,
      highScore: Number.isFinite(loaded.highScore) ? loaded.highScore! : 0,
      seenConcepts: Array.isArray(loaded.seenConcepts) ? [...loaded.seenConcepts] : [],
    };
  }

  public get currentOrder(): OrderConfig {
    return ORDERS[Math.max(0, Math.min(ORDERS.length - 1, this.orderIndex))];
  }

  public startNewSession(orderIdx = 0): void {
    this.orderIndex = Math.max(0, Math.min(ORDERS.length - 1, orderIdx));
    this.score = 0;
    this.lives = 3;
    this.screen = 'playing';
    this.startOrder(this.orderIndex);
  }

  public startOrder(orderIdx: number): void {
    this.orderIndex = Math.max(0, Math.min(ORDERS.length - 1, orderIdx));
    this.layerIndex = 0;
    this.screen = 'playing';
    this.summary = null;
    this.dust = [];
    this.dustSpawnAcc = 0;
    this.hepaMaxCooldown = this.orderIndex >= 3 ? 4.5 : 7.0;
    this.hepaCooldown = 0;
    this.thermalTemp = 21.0;
    this.thermalAlert = false;
    this.pressureKpa = 101.3;
    this.pressureAlert = false;
    this.seismicShake = 0;
    this.seismicTimer = 4.0;
    this.buildWaferGrid(this.currentOrder);
    this.enterStage('COAT');

    // Trigger order-specific educational popups
    if (this.orderIndex === 0) {
      this.enqueueConcept('coat');
    } else if (this.orderIndex === 1) {
      this.enqueueConcept('thermal');
    } else if (this.orderIndex === 2) {
      this.enqueueConcept('seismic');
    } else if (this.orderIndex === 3) {
      this.enqueueConcept('finfet');
    }
  }

  private buildWaferGrid(order: OrderConfig): void {
    const n = order.gridSize;
    const cellStep = 1.62 / n;
    const dies: DieCell[] = [];
    let id = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const nx = (c - (n - 1) / 2) * cellStep;
        const ny = (r - (n - 1) / 2) * cellStep;
        // Circular silicon wafer mask (leave cleanroom rim around circular edge)
        const dist = Math.hypot(nx, ny);
        if (dist <= 0.84) {
          dies.push({
            id: id++,
            row: r,
            col: c,
            nx,
            ny,
            coated: 0,
            exposed: false,
            etched: false,
            requiredIon: null,
            implantedIon: null,
            layersCompleted: 0,
            defective: false,
            defectReason: null,
          });
        }
      }
    }
    this.dies = dies;
  }

  public get cellSizeNorm(): number {
    return (1.62 / this.currentOrder.gridSize) * 0.86;
  }

  public enqueueConcept(id: string): void {
    const entry = CONCEPTS[id];
    if (!entry) return;
    if (this.save.seenConcepts.includes(id)) return;
    this.save.seenConcepts.push(id);
    this.callbacks.onSaveChanged?.(this.save);
    if (!this.activeConcept) {
      this.activeConcept = entry;
    } else {
      this.conceptQueue.push(entry);
    }
  }

  public dismissConcept(): void {
    this.callbacks.onSound?.('click');
    this.activeConcept = this.conceptQueue.shift() ?? null;
  }

  private enterStage(next: LithoStage): void {
    this.stage = next;
    this.spinHolding = false;

    if (next === 'COAT') {
      this.coatProgress = 0;
      for (const d of this.dies) {
        d.coated = 0;
        d.exposed = false;
        d.etched = false;
        d.requiredIon = null;
        d.implantedIon = null;
      }
    } else if (next === 'EUV') {
      // Offset the photomask deterministically-random so player aligns it
      const angle = 0.65 + this.layerIndex * 2.1 + this.orderIndex * 1.1;
      const dist = 0.24 + (this.orderIndex * 0.03);
      this.maskOffsetX = Math.cos(angle) * dist;
      this.maskOffsetY = Math.sin(angle) * dist;
      this.maskAligned = false;
      this.wasAligned = false;
      this.euvFiring = false;
      this.euvSweep = 0;
      this.enqueueConcept('euv');
    } else if (next === 'ETCH') {
      this.etchActive = false;
      this.etchDepth = 0;
      this.etchNeutralized = false;
      this.enqueueConcept('etch');
    } else if (next === 'DOPING') {
      this.assignDopingTargets();
      this.selectedIon = 'N';
      this.enqueueConcept('doping');
    } else if (next === 'INSPECT') {
      this.inspectProgress = 0;
    }
  }

  private assignDopingTargets(): void {
    const healthy = this.dies.filter((d) => !d.defective);
    const n = this.currentOrder.gridSize;
    let total = 0;
    // Choose a clean educational CMOS pattern (alternating N/P regions)
    for (const d of this.dies) {
      d.requiredIon = null;
      d.implantedIon = null;
    }
    const targetCount = Math.min(healthy.length, this.orderIndex >= 2 ? 10 : 8);
    // Pick symmetric quadrant/checker cells
    const candidates = healthy.filter((d) => {
      if (this.layerIndex % 2 === 0) {
        return (d.row + d.col) % 2 === 0;
      }
      return d.row === Math.floor(n / 2) - 1 || d.row === Math.floor(n / 2);
    });
    const pool = candidates.length >= 6 ? candidates : healthy;
    for (let i = 0; i < Math.min(targetCount, pool.length); i++) {
      const cell = pool[i];
      cell.requiredIon = i % 2 === 0 ? 'N' : 'P';
      total++;
    }
    this.dopingDone = 0;
    this.dopingTotal = total;
  }

  // ---- Player Actions ----

  public setSpinHolding(holding: boolean): void {
    if (this.screen !== 'playing' || this.stage !== 'COAT' || this.isModalOpen()) {
      this.spinHolding = false;
      return;
    }
    this.spinHolding = holding;
  }

  public tapSpinBoost(): void {
    if (this.screen !== 'playing' || this.stage !== 'COAT' || this.isModalOpen()) return;
    this.advanceCoat(0.24);
  }

  private advanceCoat(amount: number): void {
    this.coatProgress = Math.min(1, this.coatProgress + amount);
    this.waferSpinAngle += amount * 14;
    this.callbacks.onSound?.('spin', this.coatProgress);
    for (const d of this.dies) {
      const radial = Math.hypot(d.nx, d.ny);
      d.coated = Math.max(0, Math.min(1, this.coatProgress * 1.35 - radial * 0.35));
    }
    if (this.coatProgress >= 1) {
      this.spinHolding = false;
      this.score += 50;
      this.enterStage('EUV');
    }
  }

  public nudgeMask(dx: number, dy: number): void {
    if (this.screen !== 'playing' || this.stage !== 'EUV' || this.euvFiring || this.isModalOpen()) return;
    this.maskOffsetX = Math.max(-0.45, Math.min(0.45, this.maskOffsetX + dx));
    this.maskOffsetY = Math.max(-0.45, Math.min(0.45, this.maskOffsetY + dy));
    this.updateAlignmentState();
  }

  private updateAlignmentState(): void {
    const err = Math.hypot(this.maskOffsetX, this.maskOffsetY);
    this.maskAligned = err <= this.currentOrder.euvTolerance;
    if (this.maskAligned && !this.wasAligned) {
      this.callbacks.onSound?.('alignLock');
    }
    this.wasAligned = this.maskAligned;
  }

  public fireEuvLaser(): void {
    if (this.screen !== 'playing' || this.stage !== 'EUV' || this.euvFiring || this.isModalOpen()) return;
    this.euvFiring = true;
    this.euvSweep = 0;
    this.callbacks.onSound?.('euvFire');

    // Check alignment accuracy
    const err = Math.hypot(this.maskOffsetX, this.maskOffsetY);
    const tol = this.currentOrder.euvTolerance;
    if (err > tol) {
      // Misaligned exposure ruins edge dies proportionally to error
      const ruinCount = err > tol * 2.2 ? 5 : 2;
      const healthy = this.dies.filter((d) => !d.defective);
      for (let i = 0; i < Math.min(ruinCount, healthy.length); i++) {
        const idx = (i * 5) % healthy.length;
        healthy[idx].defective = true;
        healthy[idx].defectReason = 'EUV Mask Misalignment';
      }
    } else {
      this.score += 120;
    }

    // Check any dust on the wafer at exposure time — blocks UV light!
    for (const p of this.dust) {
      if (Math.hypot(p.nx, p.ny) <= 0.94) {
        const hitDie = this.findNearestDie(p.nx, p.ny);
        if (hitDie && !hitDie.defective) {
          hitDie.defective = true;
          hitDie.defectReason = 'Dust Particle Shadow';
          this.callbacks.onSpark?.(hitDie.nx, hitDie.ny, 0xff4d4f);
        }
      }
    }
  }

  public toggleEtchOrNeutralize(): void {
    if (this.screen !== 'playing' || this.stage !== 'ETCH' || this.isModalOpen()) return;
    if (!this.etchActive && !this.etchNeutralized) {
      this.etchActive = true;
      this.callbacks.onSound?.('click');
      return;
    }
    if (this.etchActive) {
      this.etchActive = false;
      this.etchNeutralized = true;
      const perfect = this.etchDepth >= 0.72 && this.etchDepth <= 0.96;
      if (perfect) {
        this.callbacks.onSound?.('neutralizeGood');
        this.score += 120;
        for (const d of this.dies) {
          if (!d.defective) d.etched = true;
        }
      } else {
        this.callbacks.onSound?.('neutralizeBad');
        // Under-etch or over-etch damages a few dies
        const healthy = this.dies.filter((d) => !d.defective);
        const damage = this.etchDepth > 0.96 ? 4 : 2;
        for (let i = 0; i < Math.min(damage, healthy.length); i++) {
          healthy[i].defective = true;
          healthy[i].defectReason = this.etchDepth > 0.96 ? 'Acid Over-Etch' : 'Incomplete Etch';
        }
        for (const d of this.dies) {
          if (!d.defective) d.etched = true;
        }
      }
      this.enterStage('DOPING');
    }
  }

  public selectIon(type: IonType): void {
    this.selectedIon = type;
    this.callbacks.onSound?.('click');
  }

  public tryImplantAt(nx: number, ny: number): boolean {
    if (this.screen !== 'playing' || this.stage !== 'DOPING' || this.isModalOpen()) return false;
    const die = this.findDieAt(nx, ny);
    if (!die || die.defective || !die.requiredIon || die.implantedIon) return false;

    if (die.requiredIon === this.selectedIon) {
      die.implantedIon = this.selectedIon;
      this.dopingDone++;
      this.score += 35;
      this.callbacks.onSound?.(this.selectedIon === 'N' ? 'ionN' : 'ionP');
      this.callbacks.onSpark?.(die.nx, die.ny, this.selectedIon === 'N' ? 0x00f0ff : 0xc084fc);
    } else {
      die.defective = true;
      die.defectReason = `Wrong Ion (${this.selectedIon}-Type in ${die.requiredIon}-Zone)`;
      this.dopingDone++;
      this.callbacks.onSound?.('ionBad');
      this.callbacks.onSpark?.(die.nx, die.ny, 0xff4d4f);
    }

    if (this.dopingDone >= this.dopingTotal) {
      this.completeLayer();
    }
    return true;
  }

  private completeLayer(): void {
    for (const d of this.dies) {
      if (!d.defective) d.layersCompleted++;
    }
    this.layerIndex++;
    if (this.layerIndex < this.currentOrder.layers) {
      this.enterStage('COAT');
    } else {
      this.enterStage('INSPECT');
    }
  }

  public tryZapDustAt(nx: number, ny: number): boolean {
    if (this.screen !== 'playing' || this.isModalOpen()) return false;
    let bestIdx = -1;
    let bestDist = 0.14; // generous touch/click hit radius
    for (let i = 0; i < this.dust.length; i++) {
      const d = Math.hypot(this.dust[i].nx - nx, this.dust[i].ny - ny);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      const removed = this.dust.splice(bestIdx, 1)[0];
      this.score += 15;
      this.callbacks.onSound?.('dustZap');
      this.callbacks.onSpark?.(removed.nx, removed.ny, 0xffb000);
      return true;
    }
    return false;
  }

  public activateHepa(): boolean {
    if (this.screen !== 'playing' || this.hepaCooldown > 0 || this.isModalOpen()) return false;
    this.hepaCooldown = this.hepaMaxCooldown;
    const cleared = this.dust.length;
    this.dust = [];
    this.score += cleared * 10;
    this.callbacks.onSound?.('hepa');
    this.callbacks.onHepaEffect?.();
    return true;
  }

  public stabilizeThermal(): void {
    if (this.screen !== 'playing') return;
    this.thermalTemp = 21.0;
    this.thermalAlert = false;
    this.score += 25;
    this.callbacks.onSound?.('click');
  }

  public sealChamberPressure(): void {
    if (this.screen !== 'playing') return;
    this.pressureKpa = 101.3;
    this.pressureAlert = false;
    this.score += 25;
    this.callbacks.onSound?.('click');
  }

  public isModalOpen(): boolean {
    return this.activeConcept !== null || this.summary !== null;
  }

  // ---- Deterministic Update Loop ----

  public step(dt: number): void {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.elapsed += clampedDt;

    if (this.screen === 'title') {
      // Gentle idle iridescence spin on title screen
      this.waferSpinAngle += clampedDt * 0.25;
      return;
    }

    if (this.paused || this.isModalOpen() || this.screen !== 'playing') {
      return;
    }

    // Cooldowns
    if (this.hepaCooldown > 0) {
      this.hepaCooldown = Math.max(0, this.hepaCooldown - clampedDt);
    }

    // Stage-specific continuous updates
    if (this.stage === 'COAT' && this.spinHolding) {
      this.advanceCoat(clampedDt * 0.62);
    }

    if (this.stage === 'EUV') {
      if (this.euvFiring) {
        this.euvSweep += clampedDt * 1.45;
        if (this.euvSweep >= 1) {
          this.euvFiring = false;
          for (const d of this.dies) {
            if (!d.defective) d.exposed = true;
          }
          this.enterStage('ETCH');
        }
      } else {
        // Thermal drift slowly pushes mask off-center on Order 2+
        if (this.currentOrder.thermalDrift) {
          this.thermalTemp += clampedDt * 0.14;
          if (this.thermalTemp >= 22.0 && !this.thermalAlert) {
            this.thermalAlert = true;
            this.callbacks.onSound?.('alert');
          }
          const driftMag = this.thermalAlert ? 0.042 : 0.015;
          this.thermalDriftAngle += clampedDt * 0.7;
          this.maskOffsetX = Math.max(-0.45, Math.min(0.45, this.maskOffsetX + Math.cos(this.thermalDriftAngle) * driftMag * clampedDt));
          this.maskOffsetY = Math.max(-0.45, Math.min(0.45, this.maskOffsetY + Math.sin(this.thermalDriftAngle) * driftMag * clampedDt));
        }

        // Micro-seismic floor vibration on Order 3+
        if (this.currentOrder.seismicJitter) {
          this.seismicTimer -= clampedDt;
          if (this.seismicTimer <= 0) {
            this.seismicShake = 1.0;
            this.seismicTimer = 5.5 + (this.elapsed % 2.0);
            this.callbacks.onSound?.('alert');
          }
          if (this.seismicShake > 0) {
            this.seismicShake = Math.max(0, this.seismicShake - clampedDt * 1.2);
            const jx = Math.sin(this.elapsed * 42) * 0.016 * this.seismicShake;
            const jy = Math.cos(this.elapsed * 37) * 0.016 * this.seismicShake;
            this.maskOffsetX = Math.max(-0.45, Math.min(0.45, this.maskOffsetX + jx * clampedDt * 8));
            this.maskOffsetY = Math.max(-0.45, Math.min(0.45, this.maskOffsetY + jy * clampedDt * 8));
          }
        }
        this.updateAlignmentState();
      }
    }

    if (this.stage === 'ETCH' && this.etchActive) {
      this.etchDepth += clampedDt * 0.34;
      this.callbacks.onSound?.('etchFizz');
      if (this.etchDepth >= 1.12) {
        // Auto-stop with acid over-etch damage
        this.toggleEtchOrNeutralize();
      }
    }

    if (this.stage === 'INSPECT') {
      this.inspectProgress += clampedDt * 0.9;
      if (this.inspectProgress >= 1) {
        this.finalizeOrderSummary();
      }
      return;
    }

    // Chamber pressure hazard (Order 3+)
    if (this.currentOrder.pressureHazard) {
      this.pressureKpa -= clampedDt * 0.28;
      if (this.pressureKpa <= 98.5 && !this.pressureAlert) {
        this.pressureAlert = true;
        this.callbacks.onSound?.('alert');
      }
    }

    // Cleanroom dust spawning & drifting
    const effectiveDustRate =
      this.currentOrder.dustRate * (this.pressureAlert ? 2.1 : 1.0);
    this.dustSpawnAcc += effectiveDustRate * clampedDt;
    if (this.dustSpawnAcc >= 1.0 && this.dust.length < 7) {
      this.dustSpawnAcc -= 1.0;
      this.spawnDustParticle();
    }

    for (const p of this.dust) {
      p.age += clampedDt;
      if (!p.settled) {
        p.nx += p.vx * clampedDt;
        p.ny += p.vy * clampedDt;
        // Settle gently inside wafer
        if (Math.hypot(p.nx, p.ny) <= 0.72 && p.age > 2.2) {
          p.settled = true;
          p.vx *= 0.1;
          p.vy *= 0.1;
        }
      }
      // Bounce softly if drifting way off
      if (Math.hypot(p.nx, p.ny) > 1.38) {
        p.vx = -p.nx * 0.18;
        p.vy = -p.ny * 0.18;
      }
    }
  }

  private spawnDustParticle(): void {
    const angle = (this.nextDustId * 2.39996) % (Math.PI * 2);
    const r = 1.18;
    const nx = Math.cos(angle) * r;
    const ny = Math.sin(angle) * r;
    const targetX = Math.cos(angle + 2.4) * 0.35;
    const targetY = Math.sin(angle + 2.4) * 0.35;
    const speed = 0.18 + (this.orderIndex * 0.03);
    const dx = targetX - nx;
    const dy = targetY - ny;
    const len = Math.hypot(dx, dy) || 1;
    this.dust.push({
      id: this.nextDustId++,
      nx,
      ny,
      vx: (dx / len) * speed,
      vy: (dy / len) * speed,
      radius: 0.055,
      settled: false,
      age: 0,
    });
    if (this.orderIndex === 0) {
      this.enqueueConcept('dust');
    }
  }

  private finalizeOrderSummary(): void {
    const total = this.dies.length;
    const good = this.dies.filter((d) => !d.defective).length;
    const yieldPct = total > 0 ? Math.round((good / total) * 100) : 0;
    const order = this.currentOrder;
    const passed = yieldPct >= order.minYieldPct;

    let grade: WaferSummary['grade'] = 'FAIL';
    if (passed) {
      if (yieldPct >= 95) grade = 'S';
      else if (yieldPct >= 85) grade = 'A';
      else if (yieldPct >= 75) grade = 'B';
      else grade = 'C';
    }

    const bonus = Math.round(yieldPct * 5);
    if (passed) {
      this.score += bonus;
      this.save.bestYieldPct = Math.max(this.save.bestYieldPct, yieldPct);
      this.save.highScore = Math.max(this.save.highScore, this.score);
      this.save.ordersCleared = Math.max(this.save.ordersCleared, this.orderIndex + 1);
      this.save.highestOrderUnlocked = Math.min(
        ORDERS.length - 1,
        Math.max(this.save.highestOrderUnlocked, this.orderIndex + 1)
      );
      this.callbacks.onSaveChanged?.(this.save);
    } else {
      this.lives = Math.max(0, this.lives - 1);
      if (this.lives <= 0) {
        this.screen = 'gameover';
      }
    }

    this.callbacks.onSound?.(passed ? 'yieldPass' : 'yieldFail');

    const feedback = passed
      ? yieldPct >= 95
        ? 'Incredible cleanroom precision! Almost every single silicon die on this wafer passed nanoscale quality control!'
        : `Great fabrication run! ${good} out of ${total} microprocessor dies are fully functional and ready for packaging.`
      : `Yield dropped below the ${order.minYieldPct}% foundry target. Zap cleanroom dust before EUV exposure and neutralize etchant right in the green zone!`;

    this.summary = {
      orderId: order.id,
      orderName: order.name,
      goodDies: good,
      totalDies: total,
      yieldPct,
      grade,
      passed,
      scoreEarned: bonus,
      unlockTool: passed ? order.unlockTool : null,
      unlockDescription: passed ? order.unlockDescription : null,
      feedback,
    };
  }

  private findDieAt(nx: number, ny: number): DieCell | null {
    const half = this.cellSizeNorm * 0.56;
    for (const d of this.dies) {
      if (Math.abs(nx - d.nx) <= half && Math.abs(ny - d.ny) <= half) {
        return d;
      }
    }
    return null;
  }

  private findNearestDie(nx: number, ny: number): DieCell | null {
    let best: DieCell | null = null;
    let bestD = 0.25;
    for (const d of this.dies) {
      const dist = Math.hypot(nx - d.nx, ny - d.ny);
      if (dist < bestD) {
        bestD = dist;
        best = d;
      }
    }
    return best;
  }

  public getMentorTip(): string {
    if (this.dust.length > 0 && this.stage === 'EUV') {
      return `<strong>Aria:</strong> ${this.dust.length} dust particle${this.dust.length > 1 ? 's' : ''} detected! Tap dust to zap or fire HEPA before exposing EUV!`;
    }
    if (this.thermalAlert) {
      return '<strong>Aria:</strong> Thermal drift alert! Click the flashing <strong>Thermal</strong> gauge at the top to cool the wafer!';
    }
    if (this.pressureAlert) {
      return '<strong>Aria:</strong> Chamber pressure dropping! Click the flashing <strong>Pressure</strong> gauge to re-seal!';
    }
    switch (this.stage) {
      case 'COAT':
        return '<strong>Aria:</strong> Hold <strong>SPIN COAT</strong> (or hold/tap the wafer) to spread golden photoresist across all dies.';
      case 'EUV':
        return this.maskAligned
          ? '<strong>Aria:</strong> Photomask LOCKED! Check dust is 0, then hit <strong>FIRE EUV LASER</strong>!'
          : '<strong>Aria:</strong> Drag on the wafer (or use arrows) to align the cyan crosshairs onto the wafer center.';
      case 'ETCH':
        return this.etchActive
          ? '<strong>Aria:</strong> Watch the Etch Depth bar — hit <strong>NEUTRALIZE ACID</strong> right inside the green target zone!'
          : '<strong>Aria:</strong> Press <strong>START ETCH BATH</strong> to carve nanoscale circuit trenches into the silicon.';
      case 'DOPING':
        return `<strong>Aria:</strong> Select <strong>N-ION (Cyan)</strong> or <strong>P-ION (Violet)</strong> and tap matching glowing dies (${this.dopingDone}/${this.dopingTotal}).`;
      case 'INSPECT':
        return '<strong>Aria:</strong> Scanning completed silicon wafer for functional microprocessor die yield...';
    }
  }

  public getSnapshot(): GameStateSnapshot {
    const total = this.dies.length;
    const good = this.dies.filter((d) => !d.defective).length;
    const yieldPct = total > 0 ? Math.round((good / total) * 100) : 100;
    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      player: {
        orderIndex: this.orderIndex,
        layerIndex: this.layerIndex,
        stage: this.stage,
        maskOffsetX: Number(this.maskOffsetX.toFixed(3)),
        maskOffsetY: Number(this.maskOffsetY.toFixed(3)),
        yieldPct,
      },
      order: this.currentOrder,
      stage: this.stage,
      layerIndex: this.layerIndex,
      coatProgress: this.coatProgress,
      maskOffsetX: this.maskOffsetX,
      maskOffsetY: this.maskOffsetY,
      maskAligned: this.maskAligned,
      euvFiring: this.euvFiring,
      euvSweep: this.euvSweep,
      etchActive: this.etchActive,
      etchDepth: this.etchDepth,
      etchNeutralized: this.etchNeutralized,
      selectedIon: this.selectedIon,
      dopingDone: this.dopingDone,
      dopingTotal: this.dopingTotal,
      dustCount: this.dust.length,
      hepaCooldown: this.hepaCooldown,
      hepaMaxCooldown: this.hepaMaxCooldown,
      thermalTemp: this.thermalTemp,
      thermalAlert: this.thermalAlert,
      pressureKpa: this.pressureKpa,
      pressureAlert: this.pressureAlert,
      seismicShake: this.seismicShake,
      goodDies: good,
      totalDies: total,
      yieldPct,
      activeConcept: this.activeConcept,
      summary: this.summary,
      mentorTip: this.getMentorTip(),
      paused: this.paused,
    };
  }
}
