import EventEmitter from 'eventemitter3';
import { SHIFTS } from './shifts';
import type {
  ConceptId,
  ShiftConfig,
  SimMetrics,
  StationState,
  TransitPart,
} from './types';

export interface SimEvents {
  flowRipple: () => void;
  bottleneckWarn: (stationIndex: number) => void;
  partShipped: (defective: boolean) => void;
  stationJam: (stationIndex: number) => void;
  conceptTrigger: (conceptId: ConceptId) => void;
  coachHint: (message: string, tone: 'info' | 'warning' | 'success') => void;
  shiftComplete: (shiftIndex: number, metrics: SimMetrics) => void;
  stateChanged: () => void;
}

export class FactorySimulation extends EventEmitter<SimEvents> {
  public shift: ShiftConfig = SHIFTS[0];
  public stations: StationState[] = [];
  public transitParts: TransitPart[] = [];
  public metrics: SimMetrics;

  public selectedStationIndex = 0;
  public tutorialStep = 0;
  public paused = false;
  public elapsedSec = 0;
  public flowHoldTimer = 0;
  public shiftCompleted = false;

  private nextPartId = 1;
  private recentShipTimestamps: number[] = [];
  private recentDefectFlags: boolean[] = [];
  private wasInFlowState = false;
  private lastWarnTime = -10;
  private wipConceptTriggered = false;
  private defectConceptTriggered = false;
  private kanbanUsedCount = 0;
  private taskShiftedCount = 0;

  constructor(shiftIndex = 0) {
    super();
    this.metrics = this.createEmptyMetrics();
    this.loadShift(shiftIndex);
  }

  private createEmptyMetrics(): SimMetrics {
    return {
      throughputPerMin: 10,
      totalWip: 0,
      leadTimeSec: 12,
      defectRatePct: 0,
      dailyProfit: 1200,
      bottleneckIndex: -1,
      maxCycleTime: 6,
      minCycleTime: 2,
      inFlowState: false,
      flowProgress: 0,
      partsShipped: 0,
      defectsTotal: 0,
    };
  }

  public loadShift(shiftIndex: number): void {
    const idx = Math.max(0, Math.min(SHIFTS.length - 1, shiftIndex));
    this.shift = SHIFTS[idx];
    this.stations = this.shift.stations.map((cfg) => {
      const st: StationState = {
        id: cfg.id,
        name: cfg.name,
        spriteKey: cfg.spriteKey,
        accentColor: cfg.accentColor,
        tasks: cfg.initialTasks,
        baseTaskTime: cfg.baseTaskTime,
        speedBoost: cfg.initialSpeedBoost,
        qualityTuned: false,
        mode: cfg.initialMode,
        kanbanLimit: cfg.kanbanLimit,
        buffer: 0,
        processing: false,
        progress: 0,
        blockedByKanban: false,
        jammed: false,
        jamTimer: 0,
        baseDefectRate: cfg.baseDefectRate,
        defectsProduced: 0,
        partsCompleted: 0,
        cycleTime: 1,
      };
      st.cycleTime = this.computeCycleTime(st, false);
      return st;
    });

    // Seed a little initial WIP so the factory floor is visibly alive on frame 1
    if (this.stations.length >= 3) {
      this.stations[1].buffer = 1;
      const bnIdx = this.findSlowestIndex();
      if (bnIdx > 0) {
        this.stations[bnIdx].buffer = 3;
      }
    }

    this.transitParts = [];
    this.elapsedSec = 0;
    this.flowHoldTimer = 0;
    this.shiftCompleted = false;
    this.wasInFlowState = false;
    this.recentShipTimestamps = [];
    this.recentDefectFlags = [];
    this.wipConceptTriggered = false;
    this.defectConceptTriggered = false;
    this.kanbanUsedCount = 0;
    this.taskShiftedCount = 0;
    this.tutorialStep = this.shift.guidedTutorial ? 0 : 99;
    this.selectedStationIndex = 0;

    this.recomputeMetrics();
    this.emit('stateChanged');
  }

  private computeCycleTime(st: StationState, inFlow: boolean): number {
    const speedMult = 1 + st.speedBoost * 0.28;
    const flowBonus = inFlow ? 1.18 : 1.0;
    return Math.max(0.7, (st.tasks * st.baseTaskTime) / (speedMult * flowBonus));
  }

  private findSlowestIndex(): number {
    let maxIdx = 0;
    let maxCt = -1;
    for (let i = 0; i < this.stations.length; i++) {
      if (this.stations[i].cycleTime > maxCt) {
        maxCt = this.stations[i].cycleTime;
        maxIdx = i;
      }
    }
    return maxIdx;
  }

  private countTransitTo(targetIndex: number): number {
    let count = 0;
    for (const p of this.transitParts) {
      if (p.toIndex === targetIndex) count++;
    }
    return count;
  }

  public selectStation(index: number): void {
    if (index < 0 || index >= this.stations.length) return;
    this.selectedStationIndex = index;

    // Tutorial Step 0 -> 1: player tapped the pulsing bottleneck station!
    if (
      this.shift.guidedTutorial &&
      this.tutorialStep === 0 &&
      index === this.metrics.bottleneckIndex
    ) {
      this.tutorialStep = 1;
      this.emit('conceptTrigger', 'wip');
    }

    this.emit('stateChanged');
  }

  public shiftTask(fromIndex: number, direction: -1 | 1): boolean {
    const toIndex = fromIndex + direction;
    if (fromIndex < 0 || fromIndex >= this.stations.length) return false;
    if (toIndex < 0 || toIndex >= this.stations.length) return false;

    const src = this.stations[fromIndex];
    const dst = this.stations[toIndex];
    if (src.tasks <= 1 || dst.tasks >= 9) return false;

    src.tasks -= 1;
    dst.tasks += 1;
    this.taskShiftedCount++;
    src.cycleTime = this.computeCycleTime(src, this.metrics.inFlowState);
    dst.cycleTime = this.computeCycleTime(dst, this.metrics.inFlowState);

    this.recomputeMetrics();

    // Advance tutorial step 1 -> 2 once line is reasonably balanced
    if (
      this.shift.guidedTutorial &&
      this.tutorialStep === 1 &&
      this.metrics.maxCycleTime <= this.shift.taktTimeTarget
    ) {
      this.tutorialStep = 2;
      this.emit('conceptTrigger', 'kanban_pull');
    }

    this.emit('stateChanged');
    return true;
  }

  public toggleKanban(stationIndex: number): boolean {
    if (!this.shift.kanbanUnlocked) return false;
    const st = this.stations[stationIndex];
    if (!st) return false;

    st.mode = st.mode === 'push' ? 'pull' : 'push';
    if (st.mode === 'pull') {
      this.kanbanUsedCount++;
      // Cap existing excess buffer gently by releasing pressure? No, let downstream drain naturally!
      // If tutorial is at step 2, advance to step 3 once player enables Pull
      if (this.shift.guidedTutorial && this.tutorialStep === 2) {
        this.tutorialStep = 3;
      }
    }

    this.recomputeMetrics();
    this.emit('stateChanged');
    return true;
  }

  public setAllKanban(mode: 'push' | 'pull'): boolean {
    if (!this.shift.kanbanUnlocked) return false;
    for (const st of this.stations) {
      st.mode = mode;
    }
    if (mode === 'pull') {
      this.kanbanUsedCount += this.stations.length;
      if (this.shift.guidedTutorial && this.tutorialStep === 2) {
        this.tutorialStep = 3;
      }
    }
    this.recomputeMetrics();
    this.emit('stateChanged');
    return true;
  }

  public boostStationSpeed(stationIndex: number): boolean {
    const st = this.stations[stationIndex];
    if (!st) return false;
    const prevBottleneck = this.metrics.bottleneckIndex;
    st.speedBoost = (st.speedBoost + 1) % 3; // cycles 0 -> 1 -> 2 -> 0
    st.cycleTime = this.computeCycleTime(st, this.metrics.inFlowState);

    // Educational trap check: speeding up a non-bottleneck station!
    if (
      st.speedBoost > 0 &&
      prevBottleneck !== -1 &&
      stationIndex !== prevBottleneck &&
      stationIndex < prevBottleneck
    ) {
      this.emit('conceptTrigger', 'non_bottleneck_trap');
      this.emit(
        'coachHint',
        `Speeding up ${st.name} (not the bottleneck) pushes extra WIP into ${this.stations[prevBottleneck].name}!`,
        'warning'
      );
    }

    this.recomputeMetrics();
    this.emit('stateChanged');
    return true;
  }

  public tuneQuality(stationIndex: number): boolean {
    const st = this.stations[stationIndex];
    if (!st) return false;
    st.jammed = false;
    st.jamTimer = 0;
    if (this.shift.qualityTuneUnlocked && !st.qualityTuned) {
      st.qualityTuned = true;
      this.emit(
        'coachHint',
        `${st.name} Six Sigma sensors tuned—defect rate slashed!`,
        'success'
      );
    }
    this.recomputeMetrics();
    this.emit('stateChanged');
    return true;
  }

  public step(dt: number): void {
    if (this.paused || dt <= 0) return;
    const clampedDt = Math.min(dt, 0.1);
    this.elapsedSec += clampedDt;

    const inFlow = this.metrics.inFlowState;
    const conveyorSpeed = inFlow ? 1.55 : 1.05;

    // 1. Advance parts moving along conveyors
    for (let i = this.transitParts.length - 1; i >= 0; i--) {
      const part = this.transitParts[i];
      part.t += clampedDt * conveyorSpeed;
      if (part.t >= 1) {
        this.transitParts.splice(i, 1);
        if (part.toIndex >= this.stations.length) {
          // Shipped to finished goods dock!
          this.metrics.partsShipped++;
          if (part.defective) this.metrics.defectsTotal++;
          this.recentShipTimestamps.push(this.elapsedSec);
          this.recentDefectFlags.push(part.defective);
          if (this.recentDefectFlags.length > 24) {
            this.recentDefectFlags.shift();
          }
          this.emit('partShipped', part.defective);
        } else {
          const dest = this.stations[part.toIndex];
          dest.buffer = Math.min(12, dest.buffer + 1);
        }
      }
    }

    // Prune old timestamps (> 30s window)
    while (
      this.recentShipTimestamps.length > 0 &&
      this.elapsedSec - this.recentShipTimestamps[0] > 30
    ) {
      this.recentShipTimestamps.shift();
    }

    // 2. Update each station
    for (let i = 0; i < this.stations.length; i++) {
      const st = this.stations[i];
      st.cycleTime = this.computeCycleTime(st, inFlow);

      if (st.jammed) {
        st.jamTimer -= clampedDt;
        if (st.jamTimer <= 0) {
          st.jammed = false;
          st.jamTimer = 0;
        }
        continue;
      }

      // Check downstream Kanban pull signal
      const next = i + 1 < this.stations.length ? this.stations[i + 1] : null;
      const downstreamPullBlocked =
        next !== null &&
        next.mode === 'pull' &&
        next.buffer + this.countTransitTo(i + 1) >= next.kanbanLimit;

      // Also if station 0 is set to pull and its own next station is full, pause intake
      const intakePullBlocked =
        i === 0 &&
        st.mode === 'pull' &&
        next !== null &&
        next.buffer + this.countTransitTo(1) >= st.kanbanLimit;

      st.blockedByKanban = downstreamPullBlocked || intakePullBlocked;

      if (!st.processing) {
        const hasInput = i === 0 ? true : st.buffer > 0;
        if (hasInput && !st.blockedByKanban) {
          if (i > 0) st.buffer -= 1;
          st.processing = true;
          st.progress = 0;
        }
      } else {
        st.progress += clampedDt / st.cycleTime;
        if (st.progress >= 1) {
          // If downstream is pull-blocked right when finishing, wait at 100% until space opens
          if (st.blockedByKanban) {
            st.progress = 1;
          } else {
            st.processing = false;
            st.progress = 0;
            st.partsCompleted++;

            // Defect & jam risk increases when input buffer overflows (>= 5)
            const overload = Math.max(0, st.buffer - 4);
            const tunedFactor = st.qualityTuned ? 0.15 : 1.0;
            const defectChance = Math.min(
              0.45,
              st.baseDefectRate * tunedFactor + overload * 0.045
            );
            const isDefective = Math.random() < defectChance;
            if (isDefective) {
              st.defectsProduced++;
            }

            // Overload jam risk
            if (overload >= 2 && Math.random() < 0.08 * overload) {
              st.jammed = true;
              st.jamTimer = 2.4;
              this.emit('stationJam', i);
              if (!this.defectConceptTriggered && this.shift.index >= 1) {
                this.defectConceptTriggered = true;
                this.emit('conceptTrigger', 'lead_time_defects');
              }
            }

            // Determine visual stage of part
            const stage: 0 | 1 | 2 =
              i >= this.stations.length - 1 ? 2 : i >= 1 ? 1 : 0;

            this.transitParts.push({
              id: this.nextPartId++,
              fromIndex: i,
              toIndex: i + 1,
              t: 0,
              stage,
              defective: isDefective,
            });
          }
        }
      }
    }

    // 3. Recompute KPIs & Flow State
    this.recomputeMetrics();

    // Trigger WIP concept if WIP gets high and player hasn't seen it
    if (
      !this.wipConceptTriggered &&
      this.metrics.totalWip >= 7 &&
      !this.shift.guidedTutorial
    ) {
      this.wipConceptTriggered = true;
      this.emit('conceptTrigger', 'wip');
    }

    // Trigger periodic soft bottleneck warning chime if severe overload
    if (
      this.metrics.bottleneckIndex !== -1 &&
      this.stations[this.metrics.bottleneckIndex].buffer >= 6 &&
      this.elapsedSec - this.lastWarnTime > 12
    ) {
      this.lastWarnTime = this.elapsedSec;
      this.emit('bottleneckWarn', this.metrics.bottleneckIndex);
    }

    // Flow State entry ripple & shift progress
    if (this.metrics.inFlowState) {
      if (!this.wasInFlowState) {
        this.wasInFlowState = true;
        this.emit('flowRipple');
      }
      if (!this.shiftCompleted && this.shift.flowHoldSeconds < 9999) {
        this.flowHoldTimer += clampedDt;
        this.metrics.flowProgress = Math.min(
          1,
          this.flowHoldTimer / this.shift.flowHoldSeconds
        );
        if (this.flowHoldTimer >= this.shift.flowHoldSeconds) {
          this.shiftCompleted = true;
          this.emit('shiftComplete', this.shift.index, { ...this.metrics });
        }
      }
    } else {
      this.wasInFlowState = false;
      this.flowHoldTimer = Math.max(0, this.flowHoldTimer - clampedDt * 0.35);
      this.metrics.flowProgress =
        this.shift.flowHoldSeconds < 9999
          ? Math.min(1, this.flowHoldTimer / this.shift.flowHoldSeconds)
          : 0;
    }
  }

  public recomputeMetrics(): void {
    let maxCt = 0;
    let minCt = Infinity;
    let slowestIdx = 0;
    let sumBuffers = 0;
    let sumCycle = 0;
    let pullStations = 0;
    let effectiveBaseDefectSum = 0;

    for (let i = 0; i < this.stations.length; i++) {
      const st = this.stations[i];
      if (st.cycleTime > maxCt) {
        maxCt = st.cycleTime;
        slowestIdx = i;
      }
      if (st.cycleTime < minCt) {
        minCt = st.cycleTime;
      }
      sumBuffers += st.buffer;
      sumCycle += st.cycleTime;
      if (st.mode === 'pull') pullStations++;
      const overload = Math.max(0, st.buffer - 4);
      const tunedFactor = st.qualityTuned ? 0.15 : 1.0;
      effectiveBaseDefectSum += st.baseDefectRate * tunedFactor + overload * 0.03;
    }

    const totalWip = sumBuffers + this.transitParts.length;
    const isImbalanced =
      maxCt > this.shift.taktTimeTarget || maxCt > minCt * 1.25;
    const bottleneckIndex = isImbalanced ? slowestIdx : -1;

    // Effective throughput (parts/min) governed by bottleneck (Theory of Constraints!)
    const jammedCount = this.stations.filter((s) => s.jammed).length;
    const theoreticalTpm = (60 / Math.max(0.7, maxCt)) * (1 - jammedCount * 0.22);
    const windowSec = Math.min(30, Math.max(6, this.elapsedSec));
    const observedTpm =
      this.recentShipTimestamps.length >= 3
        ? (this.recentShipTimestamps.length / windowSec) * 60
        : theoreticalTpm;
    const throughputPerMin = Math.round((theoreticalTpm * 0.7 + observedTpm * 0.3) * 10) / 10;

    // Defect rate % (blends current floor risk with observed recent defects)
    const liveRiskPct = Math.min(40, (effectiveBaseDefectSum / this.stations.length) * 100 * 1.6);
    const observedDefPct =
      this.recentDefectFlags.length >= 4
        ? (this.recentDefectFlags.filter(Boolean).length / this.recentDefectFlags.length) * 100
        : liveRiskPct;
    const defectRatePct = Math.round((liveRiskPct * 0.65 + observedDefPct * 0.35) * 10) / 10;

    // Little's Law: Lead Time = Process Time + Wait Time (WIP / Throughput)
    const partsPerSec = Math.max(0.08, throughputPerMin / 60);
    const leadTimeSec = Math.round((sumCycle + totalWip / partsPerSec) * 10) / 10;

    // Flow State condition
    const meetsTakt = maxCt <= this.shift.taktTimeTarget + 0.05;
    const meetsWip = totalWip <= this.shift.maxWipTarget;
    const meetsDefects = defectRatePct <= this.shift.maxDefectPctTarget;
    const meetsPull = !this.shift.guidedTutorial || pullStations >= 1;
    const inFlowState = meetsTakt && meetsWip && meetsDefects && meetsPull;

    // Daily Profit ($/day over 8h shift)
    const goodUnitsPerDay = throughputPerMin * 60 * 8 * (1 - defectRatePct / 100);
    const defectUnitsPerDay = throughputPerMin * 60 * 8 * (defectRatePct / 100);
    const revenue = goodUnitsPerDay * 1.4;
    const scrapCost = defectUnitsPerDay * 4.5;
    const wipHoldingCost = Math.max(0, totalWip - 3) * 180;
    const flowBonus = inFlowState ? 1400 : 0;
    const dailyProfit = Math.max(
      0,
      Math.round(revenue - scrapCost - wipHoldingCost + flowBonus)
    );

    this.metrics = {
      ...this.metrics,
      throughputPerMin,
      totalWip,
      leadTimeSec,
      defectRatePct,
      dailyProfit,
      bottleneckIndex,
      maxCycleTime: Math.round(maxCt * 10) / 10,
      minCycleTime: Math.round(minCt * 10) / 10,
      inFlowState,
      flowProgress: this.metrics.flowProgress,
    };
  }
}
