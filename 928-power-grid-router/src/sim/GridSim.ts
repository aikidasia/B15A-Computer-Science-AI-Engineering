import EventEmitter from 'eventemitter3';
import { CABLE_TIERS, TRANSFORMER_TIERS } from '../data/levels';
import type {
  CableEdge,
  GridNodeState,
  LevelConfig,
  PhaseId,
  PowerType,
  SimulationMetrics,
  UpgradeState,
} from '../types';

export interface SimEvents {
  updated: () => void;
  cableChanged: () => void;
  conceptTrigger: (conceptId: string) => void;
  surgeWarning: (nodeName: string) => void;
  surgeStarted: (nodeName: string) => void;
  thermalTrip: (nodeName: string) => void;
  contractComplete: () => void;
  tutorialAdvance: (step: number) => void;
}

export class GridSim extends EventEmitter<SimEvents> {
  public level: LevelConfig;
  public nodes: Map<string, GridNodeState> = new Map();
  public cables: CableEdge[] = [];
  public upgrades: UpgradeState = { cableTier: 0, transformerTier: 0 };
  public metrics: SimulationMetrics;

  /** Tracks whether player has witnessed DC heat loss in Tutorial Step 1 */
  private tutorialSawDcHeat = false;
  private tutorialSawStepUp = false;
  private elapsedSec = 0;

  constructor(level: LevelConfig, upgrades: UpgradeState) {
    super();
    this.level = level;
    this.upgrades = { ...upgrades };
    this.metrics = this.createEmptyMetrics();
    this.loadLevel(level, upgrades);
  }

  private createEmptyMetrics(): SimulationMetrics {
    return {
      totalGeneratedKw: 0,
      totalDeliveredKw: 0,
      totalDemandKw: 0,
      totalHeatLossKw: 0,
      efficiencyPct: 0,
      phaseKw: { A: 0, B: 0, C: 0 },
      phaseCurrentA: { A: 0, B: 0, C: 0 },
      neutralCurrentA: 0,
      phaseBalancePct: 100,
      maxTransformerTemp: 0,
      allLoadsSafe: false,
      anySurgeWarning: false,
      anySurgeActive: false,
      surgeCountdownSec: 0,
      thermalTripped: false,
      trippedNodeName: '',
      holdProgressSec: 0,
      contractComplete: false,
      tutorialStep: 0,
    };
  }

  public loadLevel(level: LevelConfig, upgrades: UpgradeState): void {
    this.level = level;
    this.upgrades = { ...upgrades };
    this.nodes.clear();
    this.cables = [];
    this.elapsedSec = 0;
    this.tutorialSawDcHeat = false;
    this.tutorialSawStepUp = false;
    this.metrics = this.createEmptyMetrics();
    this.metrics.tutorialStep = level.isTutorial ? 0 : 3;

    for (const cfg of level.nodes) {
      this.nodes.set(cfg.id, {
        ...cfg,
        powerType: 'NONE',
        voltageIn: 0,
        voltageOut: cfg.sourceVoltage ?? 0,
        currentA: 0,
        deliveredKw: 0,
        demandNowKw: cfg.demandKw ?? 0,
        status: 'idle',
        statusMsg: '',
        temperature: 0,
        surgeTimer: cfg.surgeIntervalSec ? cfg.surgeIntervalSec * 0.65 : 0,
        surgeWarning: false,
        surgeActive: false,
      });
    }

    if (level.initialCables) {
      for (const [a, b] of level.initialCables) {
        this.addCableInternal(a, b);
      }
    }

    this.recomputeElectricalFlow(0);
    this.emit('cableChanged');
    this.emit('updated');
  }

  public setUpgrades(upgrades: UpgradeState): void {
    this.upgrades = { ...upgrades };
    this.recomputeElectricalFlow(0);
    this.emit('updated');
  }

  public toggleCable(fromId: string, toId: string): 'added' | 'removed' | 'invalid' {
    if (fromId === toId) return 'invalid';
    if (!this.nodes.has(fromId) || !this.nodes.has(toId)) return 'invalid';

    const existingIdx = this.cables.findIndex(
      (c) => (c.from === fromId && c.to === toId) || (c.from === toId && c.to === fromId),
    );
    if (existingIdx >= 0) {
      this.cables.splice(existingIdx, 1);
      this.recomputeElectricalFlow(0);
      this.emit('cableChanged');
      this.emit('updated');
      return 'removed';
    }

    this.addCableInternal(fromId, toId);
    this.recomputeElectricalFlow(0);
    this.emit('cableChanged');
    this.emit('updated');
    return 'added';
  }

  public removeCableById(cableId: string): boolean {
    const idx = this.cables.findIndex((c) => c.id === cableId);
    if (idx < 0) return false;
    this.cables.splice(idx, 1);
    this.recomputeElectricalFlow(0);
    this.emit('cableChanged');
    this.emit('updated');
    return true;
  }

  public clearAllCables(): void {
    this.cables = [];
    this.metrics.holdProgressSec = 0;
    this.metrics.thermalTripped = false;
    for (const node of this.nodes.values()) {
      node.temperature = 0;
    }
    this.recomputeElectricalFlow(0);
    this.emit('cableChanged');
    this.emit('updated');
  }

  private addCableInternal(fromId: string, toId: string): void {
    const a = this.nodes.get(fromId);
    const b = this.nodes.get(toId);
    if (!a || !b) return;
    const dx = a.nx - b.nx;
    const dy = (a.ny - b.ny) * 0.62;
    const normDist = Math.hypot(dx, dy);
    const distanceKm = Math.max(15, Math.round(normDist * this.level.boardSpanKm));

    this.cables.push({
      id: `${fromId}__${toId}`,
      from: fromId,
      to: toId,
      distanceKm,
      powerType: 'NONE',
      voltageV: 0,
      currentA: 0,
      resistanceOhm: 0,
      powerThroughKw: 0,
      heatLossKw: 0,
      heatRatio: 0,
      phase: 'ALL',
    });
  }

  public setTransformerRatio(nodeId: string, primaryTurns: number, secondaryTurns: number): void {
    const node = this.nodes.get(nodeId);
    if (!node || node.kind !== 'transformer') return;
    node.primaryTurns = Math.max(1, primaryTurns);
    node.secondaryTurns = Math.max(1, secondaryTurns);
    this.recomputeElectricalFlow(0);
    this.emit('updated');
  }

  public setLoadPhase(nodeId: string, phase: PhaseId): void {
    const node = this.nodes.get(nodeId);
    if (!node || !this.isLoad(node.kind)) return;
    node.phase = phase;
    this.recomputeElectricalFlow(0);
    this.emit('updated');
  }

  public cycleLoadPhase(nodeId: string): PhaseId | null {
    const node = this.nodes.get(nodeId);
    if (!node || !this.isLoad(node.kind)) return null;
    const order: PhaseId[] = ['A', 'B', 'C'];
    const cur = node.phase ?? 'A';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    this.setLoadPhase(nodeId, next);
    return next;
  }

  public isLoad(kind: GridNodeState['kind']): boolean {
    return kind === 'home' || kind === 'business' || kind === 'industrial';
  }

  public isPlant(kind: GridNodeState['kind']): boolean {
    return kind === 'plant_dc' || kind === 'plant_ac';
  }

  public step(dt: number): void {
    if (this.metrics.contractComplete || this.metrics.thermalTripped) return;
    const clampedDt = Math.min(dt, 0.25);
    this.elapsedSec += clampedDt;

    // Update industrial surges
    if (this.level.surgesEnabled) {
      let anyWarn = false;
      let anyAct = false;
      let minCountdown = 999;

      for (const node of this.nodes.values()) {
        if (!node.canSurge || !node.surgeIntervalSec || !node.surgeDurationSec) continue;
        const prevWarn = node.surgeWarning;
        const prevAct = node.surgeActive;
        node.surgeTimer -= clampedDt;

        if (node.surgeActive) {
          if (node.surgeTimer <= 0) {
            node.surgeActive = false;
            node.surgeWarning = false;
            node.surgeTimer = node.surgeIntervalSec;
          }
        } else {
          if (node.surgeTimer <= 0) {
            node.surgeActive = true;
            node.surgeWarning = false;
            node.surgeTimer = node.surgeDurationSec;
            if (!prevAct) {
              this.emit('surgeStarted', node.label);
            }
          } else if (node.surgeTimer <= 3.5) {
            node.surgeWarning = true;
            minCountdown = Math.min(minCountdown, node.surgeTimer);
            if (!prevWarn) {
              this.emit('surgeWarning', node.label);
            }
          } else {
            node.surgeWarning = false;
          }
        }

        if (node.surgeWarning) anyWarn = true;
        if (node.surgeActive) anyAct = true;
      }

      this.metrics.anySurgeWarning = anyWarn;
      this.metrics.anySurgeActive = anyAct;
      this.metrics.surgeCountdownSec = anyWarn ? Math.max(0, minCountdown) : 0;
    }

    this.recomputeElectricalFlow(clampedDt);

    // Check tutorial progression (Contract 1)
    if (this.level.isTutorial && this.metrics.tutorialStep < 3) {
      this.checkTutorialProgress();
    }

    // Check win stability timer
    const meetsEff = this.metrics.efficiencyPct >= this.level.targetEfficiency;
    const meetsPhase =
      !this.level.threePhaseEnabled ||
      this.metrics.phaseBalancePct >= this.level.targetPhaseBalance;
    const meetsAll =
      this.metrics.allLoadsSafe &&
      this.metrics.totalDeliveredKw > 0 &&
      meetsEff &&
      meetsPhase &&
      !this.metrics.thermalTripped;

    if (meetsAll) {
      this.metrics.holdProgressSec = Math.min(
        this.level.holdSeconds,
        this.metrics.holdProgressSec + clampedDt,
      );
      if (this.metrics.holdProgressSec >= this.level.holdSeconds) {
        this.metrics.contractComplete = true;
        this.emit('contractComplete');
      }
    } else {
      this.metrics.holdProgressSec = Math.max(0, this.metrics.holdProgressSec - clampedDt * 1.5);
    }

    this.emit('updated');
  }

  private checkTutorialProgress(): void {
    const dcNode = this.nodes.get('dc1');
    const acNode = this.nodes.get('ac1');
    const txUp = this.nodes.get('tx_up');
    const home = this.nodes.get('home1');

    // Step 0 -> 1: Player connects DC Plant to Oakridge Homes and witnesses high I^2R heat loss
    if (this.metrics.tutorialStep === 0 && dcNode && home) {
      const dcConnected = home.powerType === 'DC' && this.metrics.totalHeatLossKw >= 4;
      if (dcConnected && !this.tutorialSawDcHeat) {
        this.tutorialSawDcHeat = true;
        this.metrics.tutorialStep = 1;
        this.emit('tutorialAdvance', 1);
        this.emit('conceptTrigger', 'dc_heat_loss');
      }
    }

    // Step 1 -> 2: Player connects AC Plant through Step-Up Transformer and winds it to >= 1:10
    if (this.metrics.tutorialStep === 1 && acNode && txUp) {
      const ratio = (txUp.secondaryTurns ?? 1) / (txUp.primaryTurns ?? 1);
      if (txUp.powerType === 'AC' && ratio >= 10 && !this.tutorialSawStepUp) {
        this.tutorialSawStepUp = true;
        this.metrics.tutorialStep = 2;
        this.emit('tutorialAdvance', 2);
        this.emit('conceptTrigger', 'step_down_safety');
      }
    }

    // Step 2 -> 3: Player delivers safe AC power through Step-Down to Oakridge Homes
    if (this.metrics.tutorialStep === 2 && home) {
      if (home.powerType === 'AC' && home.status === 'ok' && this.metrics.efficiencyPct >= this.level.targetEfficiency) {
        this.metrics.tutorialStep = 3;
        this.emit('tutorialAdvance', 3);
      }
    }
  }

  private recomputeElectricalFlow(dt: number): void {
    // 1. Reset runtime node/edge electrical fields
    let totalDemand = 0;
    for (const node of this.nodes.values()) {
      node.powerType = 'NONE';
      node.voltageIn = 0;
      node.voltageOut = this.isPlant(node.kind) ? (node.sourceVoltage ?? 120) : 0;
      node.currentA = 0;
      node.deliveredKw = 0;
      node.status = 'idle';
      node.statusMsg = '';
      if (this.isLoad(node.kind)) {
        const mult = node.surgeActive ? (node.surgeMultiplier ?? 1.7) : 1.0;
        node.demandNowKw = (node.demandKw ?? 10) * mult;
        totalDemand += node.demandNowKw;
      } else {
        node.demandNowKw = 0;
      }
    }

    for (const c of this.cables) {
      c.powerType = 'NONE';
      c.voltageV = 0;
      c.currentA = 0;
      c.resistanceOhm = 0;
      c.powerThroughKw = 0;
      c.heatLossKw = 0;
      c.heatRatio = 0;
      c.phase = 'ALL';
    }

    // Build adjacency list
    const adj = new Map<string, Array<{ neighbor: string; cable: CableEdge }>>();
    for (const id of this.nodes.keys()) adj.set(id, []);
    for (const c of this.cables) {
      adj.get(c.from)?.push({ neighbor: c.to, cable: c });
      adj.get(c.to)?.push({ neighbor: c.from, cable: c });
    }

    // 2. Forward BFS from plants to propagate voltage & build spanning tree (parent edge per node)
    const parentEdge = new Map<string, { parentId: string; cable: CableEdge }>();
    const visited = new Set<string>();
    const queue: string[] = [];

    // Prefer AC plants first when both exist so AC grid dominates if both connected
    const plants = Array.from(this.nodes.values()).sort((a, b) =>
      a.kind === 'plant_ac' ? -1 : b.kind === 'plant_ac' ? 1 : 0,
    );

    for (const p of plants) {
      if (!this.isPlant(p.kind)) continue;
      p.powerType = p.kind === 'plant_ac' ? 'AC' : 'DC';
      p.voltageIn = p.sourceVoltage ?? 120;
      p.voltageOut = p.sourceVoltage ?? 120;
      p.status = 'ok';
      visited.add(p.id);
      queue.push(p.id);
    }

    const bfsOrder: string[] = [];
    while (queue.length > 0) {
      const curId = queue.shift()!;
      bfsOrder.push(curId);
      const cur = this.nodes.get(curId)!;
      if (cur.status === 'dc_blocked' || cur.voltageOut <= 0) continue;

      const edges = adj.get(curId) ?? [];
      for (const { neighbor, cable } of edges) {
        if (visited.has(neighbor)) continue;
        const next = this.nodes.get(neighbor)!;
        if (this.isPlant(next.kind)) continue;

        visited.add(neighbor);
        parentEdge.set(neighbor, { parentId: curId, cable });
        next.powerType = cur.powerType;
        next.voltageIn = cur.voltageOut;

        if (next.kind === 'transformer') {
          if (cur.powerType === 'DC') {
            next.voltageOut = 0;
            next.status = 'dc_blocked';
            next.statusMsg = 'DC cannot be transformed!';
          } else {
            const n1 = next.primaryTurns ?? 1;
            const n2 = next.secondaryTurns ?? 1;
            next.voltageOut = cur.voltageOut * (n2 / n1);
            next.status = 'ok';
          }
        } else {
          next.voltageOut = cur.voltageOut;
          next.status = 'ok';
        }

        // Orient cable visually from source -> downstream
        if (cable.from !== curId) {
          cable.from = curId;
          cable.to = neighbor;
        }
        cable.powerType = cur.powerType;
        cable.voltageV = cur.voltageOut;

        queue.push(neighbor);
      }
    }

    // 3. Evaluate loads & back-propagate power demand up the spanning tree
    const cableTierInfo = CABLE_TIERS[this.upgrades.cableTier] ?? CABLE_TIERS[0];
    const txTierInfo = TRANSFORMER_TIERS[this.upgrades.transformerTier] ?? TRANSFORMER_TIERS[0];

    const phaseKw: Record<PhaseId, number> = { A: 0, B: 0, C: 0 };
    let totalDelivered = 0;
    let allLoadsSafe = true;
    let loadCount = 0;

    // Node downstream power accumulator (kW)
    const nodePowerKw = new Map<string, number>();

    for (const node of this.nodes.values()) {
      if (!this.isLoad(node.kind)) continue;
      loadCount++;
      if (node.powerType === 'NONE' || node.voltageIn <= 0) {
        node.status = 'idle';
        node.statusMsg = 'No Power';
        allLoadsSafe = false;
        continue;
      }

      const minV = node.safeMinV ?? 100;
      const maxV = node.safeMaxV ?? 145;
      if (node.voltageIn < minV) {
        node.status = 'undervolt';
        node.statusMsg = `Low V (${Math.round(node.voltageIn)}V < ${minV}V)`;
        allLoadsSafe = false;
      } else if (node.voltageIn > maxV) {
        node.status = 'overvolt';
        node.statusMsg = `Danger! ${Math.round(node.voltageIn)}V (Need ${minV}-${maxV}V)`;
        allLoadsSafe = false;
      } else {
        node.status = 'ok';
        node.statusMsg = `${Math.round(node.voltageIn)}V Safe`;
      }

      // Even if overvolt/undervolt, power flows so player can see heat loss & voltage issue
      node.deliveredKw = node.demandNowKw;
      node.currentA = (node.demandNowKw * 1000) / Math.max(1, node.voltageIn);
      nodePowerKw.set(node.id, node.demandNowKw);
      totalDelivered += node.deliveredKw;

      const ph = node.phase ?? 'A';
      phaseKw[ph] += node.deliveredKw;
    }

    if (loadCount === 0) allLoadsSafe = false;

    // 4. Three-phase neutral imbalance calculation
    let phaseBalancePct = 100;
    let neutralCurrentA = 0;
    const phaseCurrentA: Record<PhaseId, number> = { A: 0, B: 0, C: 0 };

    if (this.level.threePhaseEnabled && totalDelivered > 0) {
      const refV = 240;
      phaseCurrentA.A = (phaseKw.A * 1000) / refV;
      phaseCurrentA.B = (phaseKw.B * 1000) / refV;
      phaseCurrentA.C = (phaseKw.C * 1000) / refV;

      const iA = phaseCurrentA.A;
      const iB = phaseCurrentA.B;
      const iC = phaseCurrentA.C;
      const underRoot = Math.max(0, iA * iA + iB * iB + iC * iC - iA * iB - iB * iC - iC * iA);
      neutralCurrentA = Math.sqrt(underRoot);

      const maxPh = Math.max(phaseKw.A, phaseKw.B, phaseKw.C, 0.001);
      const minPh = Math.min(phaseKw.A, phaseKw.B, phaseKw.C);
      const avgPh = (phaseKw.A + phaseKw.B + phaseKw.C) / 3;
      const spread = (maxPh - minPh) / Math.max(1, avgPh);
      phaseBalancePct = Math.round(Math.max(0, Math.min(100, (1 - spread * 0.65) * 100)));
    }

    // Imbalance penalty multiplier for resistive loss & transformer heat
    const imbalancePenalty = this.level.threePhaseEnabled
      ? 1 + ((100 - phaseBalancePct) / 100) * 0.65
      : 1;

    // 5. Walk reverse BFS to sum power & I^2R heat loss along every energized cable
    let totalHeatLossKw = 0;
    for (let i = bfsOrder.length - 1; i >= 0; i--) {
      const nodeId = bfsOrder[i];
      const node = this.nodes.get(nodeId)!;
      const pEdge = parentEdge.get(nodeId);
      const downstreamKw = nodePowerKw.get(nodeId) ?? 0;

      if (node.kind === 'transformer') {
        node.deliveredKw = downstreamKw;
        node.currentA = (downstreamKw * 1000) / Math.max(1, node.voltageIn);
      }

      if (!pEdge) continue;
      const { parentId, cable } = pEdge;
      const parentNode = this.nodes.get(parentId)!;

      // Direct Plant <-> Transformer or Transformer <-> Load connections are thick local substation busbars;
      // Plant <-> Load (like 200 km DC) and Transformer/Pylon spans are long overhead transmission lines.
      const isLocalBusbar =
        (this.isPlant(parentNode.kind) && node.kind === 'transformer') ||
        (parentNode.kind === 'transformer' && this.isLoad(node.kind));
      const baseOhmPerKm = cableTierInfo.ohmPerKm * (isLocalBusbar ? 0.04 : 1.6);
      cable.resistanceOhm = cable.distanceKm * baseOhmPerKm;
      cable.powerThroughKw = downstreamKw;

      // Tag phase if directly feeding a load
      if (this.level.threePhaseEnabled && this.isLoad(node.kind)) {
        cable.phase = node.phase ?? 'A';
      } else {
        cable.phase = 'ALL';
      }

      const lineV = Math.max(1, cable.voltageV);
      const currentA = (downstreamKw * 1000) / lineV;
      cable.currentA = currentA;

      // P_loss (W) = I^2 * R * imbalancePenalty -> convert to kW
      const lossW = currentA * currentA * cable.resistanceOhm * (isLocalBusbar ? 1 : imbalancePenalty);
      const lossKw = lossW / 1000;
      cable.heatLossKw = lossKw;
      // Normalize visual heat glow (1.0 = severe glowing red wire)
      cable.heatRatio = Math.min(1.5, lossKw / Math.max(3.5, downstreamKw * 0.35));

      totalHeatLossKw += lossKw;

      const prevParentKw = nodePowerKw.get(parentId) ?? 0;
      nodePowerKw.set(parentId, prevParentKw + downstreamKw + lossKw);
    }

    // 6. Transformer thermal simulation (heating on overload / surge / imbalance)
    let maxTemp = 0;
    for (const node of this.nodes.values()) {
      if (node.kind !== 'transformer') continue;
      const effectiveCap = (node.ratedKw ?? 50) * txTierInfo.mult;
      const effectiveLoad = node.deliveredKw * imbalancePenalty;
      const loadRatio = effectiveLoad / Math.max(1, effectiveCap);

      if (dt > 0) {
        if (loadRatio > 0.92 && node.status !== 'dc_blocked') {
          const heatRate = (loadRatio - 0.85) * 32;
          node.temperature = Math.min(100, node.temperature + heatRate * dt);
        } else {
          const coolRate = 14 * txTierInfo.mult;
          node.temperature = Math.max(0, node.temperature - coolRate * dt);
        }
      }

      if (node.temperature >= 65 && node.status === 'ok') {
        node.status = 'overheat';
        node.statusMsg = `Overheating ${Math.round(node.temperature)}%`;
      }

      if (node.temperature >= 100 && !this.metrics.thermalTripped) {
        this.metrics.thermalTripped = true;
        this.metrics.trippedNodeName = node.label;
        this.emit('thermalTrip', node.label);
      }

      if (node.temperature > maxTemp) {
        maxTemp = node.temperature;
      }
    }

    const totalGenerated = totalDelivered + totalHeatLossKw;
    const efficiencyPct =
      totalGenerated > 0.01 ? Math.round((totalDelivered / totalGenerated) * 100) : 0;

    this.metrics.totalGeneratedKw = totalGenerated;
    this.metrics.totalDeliveredKw = totalDelivered;
    this.metrics.totalDemandKw = totalDemand;
    this.metrics.totalHeatLossKw = totalHeatLossKw;
    this.metrics.efficiencyPct = efficiencyPct;
    this.metrics.phaseKw = phaseKw;
    this.metrics.phaseCurrentA = phaseCurrentA;
    this.metrics.neutralCurrentA = neutralCurrentA;
    this.metrics.phaseBalancePct = phaseBalancePct;
    this.metrics.maxTransformerTemp = maxTemp;
    this.metrics.allLoadsSafe = allLoadsSafe;
  }
}
