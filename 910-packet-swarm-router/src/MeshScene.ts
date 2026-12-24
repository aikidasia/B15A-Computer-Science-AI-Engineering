import Phaser from 'phaser';
import {
  ActivePacket,
  GameRuntimeState,
  LevelConfig,
  LinkRuntime,
  MissionPhase,
  PacketTileState,
  RouterNodeDef,
  ScreenState,
} from './types';
import { LEVELS } from './levels';
import { gameAudio } from './audio';

export interface SceneCallbacks {
  onStateChange: (state: GameRuntimeState, tiles: PacketTileState[], congestionLevel: 'clear' | 'busy' | 'high') => void;
  onCableCut: (headline: string, description: string, showConceptPopup: boolean) => void;
  onMissionComplete: (level: LevelConfig, score: number, droppedCount: number) => void;
}

interface NodeVisual {
  def: RouterNodeDef;
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  labelBg: Phaser.GameObjects.Graphics;
}

interface PacketVisual {
  packet: ActivePacket;
  badge: Phaser.GameObjects.Text;
}

interface SparkEffect {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  radius: number;
}

interface RippleEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: number;
}

const PACKET_COLORS = [
  0x22d3ee, 0x38bdf8, 0x34d399, 0xfbbf24, 0xa78bfa, 0x2dd4bf, 0xf472b6, 0x60a5fa, 0xf59e0b,
];

export class MeshScene extends Phaser.Scene {
  private callbacks!: SceneCallbacks;
  private bgImage!: Phaser.GameObjects.Image;
  private linkGraphics!: Phaser.GameObjects.Graphics;
  private packetGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;

  private nodeVisuals = new Map<string, NodeVisual>();
  private links = new Map<string, LinkRuntime>();
  private activePackets: PacketVisual[] = [];
  private sparks: SparkEffect[] = [];
  private ripples: RippleEffect[] = [];

  private currentLevel: LevelConfig = LEVELS[0];
  private levelIndex = 0;
  private screen: ScreenState = 'title';
  private phase: MissionPhase = 'tutorial';
  private simPaused = false;
  private dnsResolved = false;
  private swarmRunning = false;

  private tcpWindow = 3;
  private tileStates: PacketTileState[] = [];
  private dropTimers: number[] = []; // per packet (0-indexed), seconds until auto-resend
  private ackedCount = 0;
  private droppedCount = 0;
  private score = 0;

  private elapsedRoutingSec = 0;
  private sendCooldown = 0;
  private nextPacketUid = 1;
  private animTime = 0;
  private triggeredCuts = new Set<string>();
  private shownCableConcept = false;

  private demoTimer = 0;
  private playfield = { x: 40, y: 80, w: 800, h: 420 };
  private handleResizeBound = () => this.layoutWorld();

  constructor() {
    super({ key: 'MeshScene' });
  }

  public setCallbacks(cb: SceneCallbacks): void {
    this.callbacks = cb;
  }

  public preload(): void {
    this.load.image('world_map', 'assets/backgrounds/world_map.png');
    this.load.image('router_node', 'assets/sprites/router_node.png');
    this.load.image('source_node', 'assets/sprites/source_node.png');
    this.load.image('dest_node', 'assets/sprites/dest_node.png');
  }

  public create(): void {
    // Reset per-run state safely
    this.nodeVisuals.clear();
    this.links.clear();
    this.clearPackets();
    this.sparks = [];
    this.ripples = [];
    this.simPaused = false;

    this.bgImage = this.add.image(0, 0, 'world_map').setOrigin(0.5, 0.5).setDepth(0);
    this.linkGraphics = this.add.graphics().setDepth(2);
    this.fxGraphics = this.add.graphics().setDepth(5);
    this.packetGraphics = this.add.graphics().setDepth(6);

    // Load Level 0 topology immediately so the title screen sits over a live animated mesh
    this.buildTopology(LEVELS[0]);
    this.layoutWorld();

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      gameAudio.unlockAndStart();
      if (this.screen !== 'playing' || this.simPaused) return;
      if (this.phase !== 'routing') return;
      this.handleWorldTap(pointer.x, pointer.y);
    });

    this.scale.on('resize', this.handleResizeBound);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResizeBound);
    });
  }

  public loadMission(levelIdx: number, startPhase: MissionPhase): void {
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
    this.currentLevel = LEVELS[this.levelIndex];
    this.screen = 'playing';
    this.phase = startPhase;
    this.simPaused = false;
    this.dnsResolved = false;
    this.swarmRunning = false;
    this.tcpWindow = this.currentLevel.defaultTcpWindow;
    this.ackedCount = 0;
    this.droppedCount = 0;
    this.score = 0;
    this.elapsedRoutingSec = 0;
    this.sendCooldown = 0;
    this.triggeredCuts.clear();

    this.tileStates = Array.from({ length: this.currentLevel.packetCount }, () => 'queued');
    this.dropTimers = Array.from({ length: this.currentLevel.packetCount }, () => 0);

    this.clearPackets();
    this.buildTopology(this.currentLevel);
    this.layoutWorld();
    this.emitState();
  }

  public showTitleDemo(): void {
    this.screen = 'title';
    this.phase = 'tutorial';
    this.simPaused = false;
    this.swarmRunning = false;
    this.clearPackets();
    this.buildTopology(LEVELS[0]);
    this.layoutWorld();
    this.emitState();
  }

  public setPhase(phase: MissionPhase): void {
    this.phase = phase;
    this.emitState();
  }

  public setPaused(paused: boolean): void {
    this.simPaused = paused;
  }

  public markDnsResolved(): void {
    this.dnsResolved = true;
    this.phase = 'routing';
    this.swarmRunning = true;
    this.score += 150;
    this.sendCooldown = 0.15;
    this.emitState();
  }

  public setTcpWindow(size: number): void {
    this.tcpWindow = Math.max(1, Math.min(8, Math.round(size)));
    this.emitState();
  }

  public manualResendDropped(): number {
    let count = 0;
    for (let i = 0; i < this.tileStates.length; i++) {
      if (this.tileStates[i] === 'dropped') {
        this.tileStates[i] = 'queued';
        this.dropTimers[i] = 0;
        count++;
      }
    }
    if (count > 0) {
      this.score += count * 25;
      gameAudio.playSfx('resend');
      this.emitState();
    }
    return count;
  }

  public triggerNextCableCutNow(): void {
    for (const cut of this.currentLevel.cableCuts) {
      if (!this.triggeredCuts.has(cut.linkId)) {
        this.executeCableCut(cut.linkId, cut.headline, cut.description);
        break;
      }
    }
  }

  public getRuntimeState(): GameRuntimeState {
    const srcNode = this.currentLevel.nodes.find((n) => n.role === 'source');
    const srcVis = srcNode ? this.nodeVisuals.get(srcNode.id) : undefined;
    const inFlight = this.activePackets.filter((p) => !p.packet.isAck).length;
    return {
      screen: this.screen,
      phase: this.phase,
      levelIndex: this.levelIndex,
      levelId: this.currentLevel.id,
      score: this.score,
      lives: 3,
      dnsResolved: this.dnsResolved,
      tcpWindow: this.tcpWindow,
      ackedCount: this.ackedCount,
      totalPackets: this.currentLevel.packetCount,
      droppedCount: this.droppedCount,
      inFlightCount: inFlight,
      cutLinks: Array.from(this.triggeredCuts),
      player: {
        x: srcVis ? Math.round(srcVis.x) : 0,
        y: srcVis ? Math.round(srcVis.y) : 0,
        tcpWindow: this.tcpWindow,
      },
    };
  }

  public sim(seconds: number): void {
    const step = 1 / 60;
    const steps = Math.max(1, Math.round(seconds / step));
    for (let i = 0; i < steps; i++) {
      this.stepSimulation(step);
    }
    this.renderDynamicLayers();
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.stepSimulation(dt);
    this.renderDynamicLayers();
  }

  private buildTopology(level: LevelConfig): void {
    for (const nv of this.nodeVisuals.values()) {
      nv.sprite.destroy();
      nv.label.destroy();
      nv.labelBg.destroy();
    }
    this.nodeVisuals.clear();
    this.links.clear();

    for (const n of level.nodes) {
      const texKey =
        n.role === 'source' ? 'source_node' : n.role === 'dest' ? 'dest_node' : 'router_node';
      const sprite = this.add.image(0, 0, texKey).setDepth(4);
      const labelBg = this.add.graphics().setDepth(7);
      const label = this.add
        .text(0, 0, n.label, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: n.role === 'source' ? '#fde68a' : n.role === 'dest' ? '#a7f3d0' : '#e0f2fe',
          align: 'center',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(8);

      this.nodeVisuals.set(n.id, { def: n, x: 0, y: 0, sprite, label, labelBg });
    }

    for (const l of level.links) {
      this.links.set(l.id, {
        def: l,
        preferred: Boolean(l.defaultPreferred),
        cut: false,
        load: 0,
        bgPulse: 0,
      });
    }
  }

  private layoutWorld(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    if (!this.bgImage || w <= 0 || h <= 0) return;

    // Cover-fit background world map
    const texW = 2048;
    const texH = 1024;
    const scale = Math.max(w / texW, h / texH);
    this.bgImage.setPosition(w / 2, h / 2).setScale(scale).setAlpha(0.92);

    const isPortrait = h > w;
    const isShortLandscape = h < 460;
    const padTop = isShortLandscape ? 64 : isPortrait ? 188 : 98;
    const padBottom = isShortLandscape ? 104 : isPortrait ? 206 : 146;
    const padX = Math.max(36, Math.min(84, w * 0.065));

    this.playfield = {
      x: padX,
      y: padTop,
      w: Math.max(200, w - padX * 2),
      h: Math.max(150, h - padTop - padBottom),
    };

    const nodeDisplaySize = Math.max(34, Math.min(54, Math.min(this.playfield.w, this.playfield.h) * 0.13));

    for (const nv of this.nodeVisuals.values()) {
      nv.x = this.playfield.x + nv.def.nx * this.playfield.w;
      nv.y = this.playfield.y + nv.def.ny * this.playfield.h;
      const roleBoost = nv.def.role === 'router' ? 1.0 : 1.15;
      nv.sprite.setPosition(nv.x, nv.y).setDisplaySize(nodeDisplaySize * roleBoost, nodeDisplaySize * roleBoost);

      const labelY = nv.y + (nodeDisplaySize * roleBoost) * 0.56 + 11;
      const fontSize = w < 640 ? '11px' : '13px';
      nv.label.setFontSize(fontSize).setPosition(nv.x, labelY);
      const bounds = nv.label.getBounds();
      nv.labelBg.clear();
      nv.labelBg.fillStyle(0x061024, 0.84);
      nv.labelBg.lineStyle(1, 0x22d3ee, 0.32);
      nv.labelBg.fillRoundedRect(bounds.x - 6, bounds.y - 2, bounds.width + 12, bounds.height + 4, 5);
      nv.labelBg.strokeRoundedRect(bounds.x - 6, bounds.y - 2, bounds.width + 12, bounds.height + 4, 5);
    }

    this.renderDynamicLayers();
  }

  private handleWorldTap(px: number, py: number): void {
    // 1. Check if tapping a router node (cycles its preferred outgoing link)
    for (const nv of this.nodeVisuals.values()) {
      const dist = Phaser.Math.Distance.Between(px, py, nv.x, nv.y);
      if (dist <= 32) {
        this.cycleRouterPreferredLink(nv.def.id);
        this.spawnRipple(nv.x, nv.y, 0x22d3ee, 44);
        gameAudio.playSfx('click');
        return;
      }
    }

    // 2. Check if tapping a fiber link (toggles preferred state)
    let bestLink: LinkRuntime | null = null;
    let bestDist = 28;
    for (const link of this.links.values()) {
      if (link.cut) continue;
      const a = this.nodeVisuals.get(link.def.from);
      const b = this.nodeVisuals.get(link.def.to);
      if (!a || !b) continue;
      const d = this.pointToSegmentDistance(px, py, a.x, a.y, b.x, b.y);
      if (d < bestDist) {
        bestDist = d;
        bestLink = link;
      }
    }

    if (bestLink) {
      bestLink.preferred = !bestLink.preferred;
      const a = this.nodeVisuals.get(bestLink.def.from)!;
      const b = this.nodeVisuals.get(bestLink.def.to)!;
      this.spawnRipple((a.x + b.x) / 2, (a.y + b.y) / 2, bestLink.preferred ? 0x22d3ee : 0x64748b, 36);
      gameAudio.playSfx('click');
      this.emitState();
    }
  }

  private cycleRouterPreferredLink(nodeId: string): void {
    const outgoing = Array.from(this.links.values()).filter(
      (l) => !l.cut && (l.def.from === nodeId || l.def.to === nodeId),
    );
    if (outgoing.length === 0) return;
    const prefIdx = outgoing.findIndex((l) => l.preferred);
    if (prefIdx === -1) {
      outgoing[0].preferred = true;
    } else {
      outgoing[prefIdx].preferred = false;
      outgoing[(prefIdx + 1) % outgoing.length].preferred = true;
    }
    this.emitState();
  }

  private stepSimulation(dt: number): void {
    this.animTime += dt;

    // Update FX even when paused lightly
    this.updateEffects(dt);

    // Ambient title screen traffic
    if (this.screen === 'title') {
      this.demoTimer -= dt;
      if (this.demoTimer <= 0 && this.activePackets.length < 5) {
        this.demoTimer = 0.9;
        this.spawnDemoPacket();
      }
      this.stepPackets(dt, true);
      return;
    }

    if (this.simPaused || this.phase !== 'routing' || !this.swarmRunning) {
      return;
    }

    this.elapsedRoutingSec += dt;

    // Check scheduled cable cuts
    for (const cut of this.currentLevel.cableCuts) {
      if (
        !this.triggeredCuts.has(cut.linkId) &&
        (this.elapsedRoutingSec >= cut.triggerAfterSec || this.ackedCount >= cut.triggerAfterAcked)
      ) {
        this.executeCableCut(cut.linkId, cut.headline, cut.description);
        return; // Pause simulation if popup triggered
      }
    }

    // Update synthetic background internet traffic waves on narrow/busy links
    const bgRate = this.currentLevel.backgroundTrafficRate;
    let idx = 0;
    for (const link of this.links.values()) {
      if (link.cut) {
        link.bgPulse = 0;
      } else {
        const wave = 0.5 + 0.5 * Math.sin(this.animTime * 1.1 + idx * 1.7);
        link.bgPulse = bgRate * (link.def.capacity <= 2 ? 1.15 : 0.65) * wave;
      }
      idx++;
    }

    // Update TCP timeout timers for dropped packets
    let stateChanged = false;
    for (let i = 0; i < this.tileStates.length; i++) {
      if (this.tileStates[i] === 'dropped') {
        this.dropTimers[i] -= dt;
        if (this.dropTimers[i] <= 0) {
          this.tileStates[i] = 'queued';
          this.dropTimers[i] = 0;
          gameAudio.playSfx('resend', { volume: 0.45 });
          stateChanged = true;
        }
      }
    }

    // Launch new packets up to tcpWindow
    this.sendCooldown -= dt;
    const inFlightData = this.activePackets.filter((p) => !p.packet.isAck).length;
    if (this.sendCooldown <= 0 && inFlightData < this.tcpWindow) {
      const nextQueuedIdx = this.tileStates.findIndex((s) => s === 'queued');
      if (nextQueuedIdx !== -1) {
        const launched = this.launchDataPacket(nextQueuedIdx + 1);
        if (launched) {
          this.tileStates[nextQueuedIdx] = 'in_flight';
          // Slightly tighter launch spacing when window is large
          this.sendCooldown = Math.max(0.22, 0.72 - this.tcpWindow * 0.06);
          stateChanged = true;
        }
      }
    }

    // Move packets along links & evaluate congestion / arrival
    const packetChanged = this.stepPackets(dt, false);

    if (stateChanged || packetChanged) {
      this.emitState();
    }
  }

  private executeCableCut(linkId: string, headline: string, description: string): void {
    this.triggeredCuts.add(linkId);
    const link = this.links.get(linkId);
    if (link) {
      link.cut = true;
      link.preferred = false;
      const a = this.nodeVisuals.get(link.def.from);
      const b = this.nodeVisuals.get(link.def.to);
      if (a && b) {
        this.spawnBurst((a.x + b.x) / 2, (a.y + b.y) / 2, 0xf43f5e, 18);
        this.spawnRipple((a.x + b.x) / 2, (a.y + b.y) / 2, 0xf43f5e, 70);
      }
    }

    // Drop any data packets currently on the severed link
    for (let i = this.activePackets.length - 1; i >= 0; i--) {
      const pv = this.activePackets[i];
      if (pv.packet.linkId === linkId) {
        if (!pv.packet.isAck) {
          this.markPacketDropped(pv.packet.seqNum);
        }
        pv.badge.destroy();
        this.activePackets.splice(i, 1);
      }
    }

    gameAudio.playSfx('cable_cut');
    const showPopup = !this.shownCableConcept;
    this.shownCableConcept = true;
    this.emitState();
    this.callbacks?.onCableCut(headline, description, showPopup);
  }

  private launchDataPacket(seqNum: number): boolean {
    const src = this.currentLevel.nodes.find((n) => n.role === 'source');
    const dst = this.currentLevel.nodes.find((n) => n.role === 'dest');
    if (!src || !dst) return false;

    const chosen = this.chooseNextHop(src.id, dst.id, [src.id]);
    if (!chosen) return false;

    const color = PACKET_COLORS[(seqNum - 1) % PACKET_COLORS.length];
    const pkt: ActivePacket = {
      id: this.nextPacketUid++,
      seqNum,
      isAck: false,
      currentNodeId: src.id,
      nextNodeId: chosen.nextNodeId,
      linkId: chosen.link.def.id,
      progress: 0,
      visited: [src.id],
      color,
    };
    this.addPacketVisual(pkt);
    gameAudio.playSfx('hop', { rate: 0.95 + (seqNum % 4) * 0.08 });
    return true;
  }

  private launchAckPacket(seqNum: number): void {
    const src = this.currentLevel.nodes.find((n) => n.role === 'source');
    const dst = this.currentLevel.nodes.find((n) => n.role === 'dest');
    if (!src || !dst) return;

    const chosen = this.chooseNextHop(dst.id, src.id, [dst.id]);
    if (!chosen) return;

    const pkt: ActivePacket = {
      id: this.nextPacketUid++,
      seqNum,
      isAck: true,
      currentNodeId: dst.id,
      nextNodeId: chosen.nextNodeId,
      linkId: chosen.link.def.id,
      progress: 0,
      visited: [dst.id],
      color: 0x34d399,
    };
    this.addPacketVisual(pkt);
  }

  private spawnDemoPacket(): void {
    const src = this.currentLevel.nodes.find((n) => n.role === 'source');
    const dst = this.currentLevel.nodes.find((n) => n.role === 'dest');
    if (!src || !dst) return;
    const chosen = this.chooseNextHop(src.id, dst.id, [src.id]);
    if (!chosen) return;
    const seq = ((this.nextPacketUid - 1) % 6) + 1;
    const pkt: ActivePacket = {
      id: this.nextPacketUid++,
      seqNum: seq,
      isAck: false,
      currentNodeId: src.id,
      nextNodeId: chosen.nextNodeId,
      linkId: chosen.link.def.id,
      progress: 0,
      visited: [src.id],
      color: PACKET_COLORS[seq % PACKET_COLORS.length],
    };
    this.addPacketVisual(pkt);
  }

  private addPacketVisual(pkt: ActivePacket): void {
    const badge = this.add
      .text(0, 0, pkt.isAck ? 'ACK' : `#${pkt.seqNum}`, {
        fontFamily: '"Space Mono", monospace',
        fontSize: pkt.isAck ? '9px' : '11px',
        fontStyle: 'bold',
        color: '#04101f',
        align: 'center',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(9);
    this.activePackets.push({ packet: pkt, badge });
  }

  private stepPackets(dt: number, isDemo: boolean): boolean {
    let changed = false;

    // Recalculate active packet load per link
    for (const link of this.links.values()) {
      link.load = link.bgPulse;
    }
    for (const pv of this.activePackets) {
      if (!pv.packet.isAck) {
        const link = this.links.get(pv.packet.linkId);
        if (link) link.load += 1;
      }
    }

    const src = this.currentLevel.nodes.find((n) => n.role === 'source');
    const dst = this.currentLevel.nodes.find((n) => n.role === 'dest');
    if (!src || !dst) return false;

    for (let i = this.activePackets.length - 1; i >= 0; i--) {
      const pv = this.activePackets[i];
      const pkt = pv.packet;
      const link = this.links.get(pkt.linkId);
      if (!link || link.cut) {
        if (!isDemo && !pkt.isAck) {
          this.markPacketDropped(pkt.seqNum);
          changed = true;
        }
        pv.badge.destroy();
        this.activePackets.splice(i, 1);
        continue;
      }

      // Congestion slows packets slightly and can drop them when load > capacity
      const overload = link.load - link.def.capacity;
      const speedMult = pkt.isAck ? 1.85 : overload > 0 ? Math.max(0.45, 1 - overload * 0.2) : 1.0;
      pkt.progress += (dt / link.def.latency) * speedMult;

      // Congestion drop check near mid-link when heavily overloaded
      if (!isDemo && !pkt.isAck && overload > 0.35 && pkt.progress > 0.48 && pkt.progress < 0.62) {
        // Deterministic-feeling drop probability scaled by overload
        const dropChance = Math.min(0.9, overload * 0.55) * dt * 4.5;
        if (Math.random() < dropChance) {
          const pos = this.getPacketWorldPos(pkt);
          this.spawnBurst(pos.x, pos.y, 0xf43f5e, 12);
          this.markPacketDropped(pkt.seqNum);
          gameAudio.playSfx('drop');
          pv.badge.destroy();
          this.activePackets.splice(i, 1);
          changed = true;
          continue;
        }
      }

      if (pkt.progress >= 1) {
        pkt.currentNodeId = pkt.nextNodeId;
        pkt.visited.push(pkt.currentNodeId);

        const targetId = pkt.isAck ? src.id : dst.id;
        if (pkt.currentNodeId === targetId) {
          // Arrived!
          const nodeVis = this.nodeVisuals.get(targetId);
          if (nodeVis) {
            this.spawnRipple(nodeVis.x, nodeVis.y, pkt.isAck ? 0x34d399 : 0x22d3ee, 42);
          }
          pv.badge.destroy();
          this.activePackets.splice(i, 1);

          if (!isDemo && !pkt.isAck) {
            this.handleDataPacketArrived(pkt.seqNum);
            changed = true;
          }
        } else {
          // Hop to next router
          const next = this.chooseNextHop(pkt.currentNodeId, targetId, pkt.visited);
          if (!next) {
            if (!isDemo && !pkt.isAck) {
              this.markPacketDropped(pkt.seqNum);
              changed = true;
            }
            pv.badge.destroy();
            this.activePackets.splice(i, 1);
          } else {
            pkt.nextNodeId = next.nextNodeId;
            pkt.linkId = next.link.def.id;
            pkt.progress = 0;
            if (!isDemo && !pkt.isAck) {
              gameAudio.playSfx('hop', { volume: 0.35, jitter: 0.08 });
            }
          }
        }
      }
    }

    return changed;
  }

  private handleDataPacketArrived(seqNum: number): void {
    const idx = seqNum - 1;
    if (this.tileStates[idx] === 'acked') return;

    // Out-of-order packets sit in 'buffered' until all prior packets are delivered!
    this.tileStates[idx] = 'buffered';
    this.launchAckPacket(seqNum);

    // Promote contiguous buffered packets to 'acked' in order
    let newlyAcked = 0;
    for (let i = 0; i < this.tileStates.length; i++) {
      if (this.tileStates[i] === 'acked') continue;
      if (this.tileStates[i] === 'buffered') {
        this.tileStates[i] = 'acked';
        newlyAcked++;
      } else {
        break;
      }
    }

    if (newlyAcked > 0) {
      this.ackedCount = this.tileStates.filter((s) => s === 'acked').length;
      this.score += newlyAcked * 120;
      gameAudio.playSfx('ack');
    } else {
      gameAudio.playSfx('hop', { rate: 1.3 });
    }

    if (this.ackedCount >= this.currentLevel.packetCount) {
      this.phase = 'complete';
      this.swarmRunning = false;
      const bonus = Math.max(0, 300 - this.droppedCount * 40);
      this.score += bonus;
      gameAudio.playSfx('win');
      this.emitState();
      this.callbacks?.onMissionComplete(this.currentLevel, this.score, this.droppedCount);
    }
  }

  private markPacketDropped(seqNum: number): void {
    const idx = seqNum - 1;
    if (this.tileStates[idx] === 'acked' || this.tileStates[idx] === 'buffered') return;
    this.tileStates[idx] = 'dropped';
    this.dropTimers[idx] = 1.8;
    this.droppedCount++;
  }

  /**
   * BGP dynamic hop selector:
   * Computes shortest-hop distances to targetId on healthy links, then scores outgoing links
   * favoring player-preferred links AND automatically shifting away from congested links!
   */
  private chooseNextHop(
    fromId: string,
    targetId: string,
    visited: string[],
  ): { link: LinkRuntime; nextNodeId: string } | null {
    const distMap = this.computeHopDistances(targetId);
    const candidates: { link: LinkRuntime; nextNodeId: string; cost: number }[] = [];

    for (const link of this.links.values()) {
      if (link.cut) continue;
      let nextNodeId: string | null = null;
      if (link.def.from === fromId) nextNodeId = link.def.to;
      else if (link.def.to === fromId) nextNodeId = link.def.from;
      if (!nextNodeId || visited.includes(nextNodeId)) continue;

      const distToGoal = distMap.get(nextNodeId);
      if (distToGoal === undefined) continue;

      // Base cost = remaining hops to destination
      let cost = distToGoal * 2.0 + link.def.latency * 0.4;
      // Player-preferred BGP routes get a strong bonus unless heavily congested
      if (link.preferred) {
        cost -= 1.85;
      }
      // Automatic congestion avoidance shifts packets onto alternate healthy links!
      const util = link.load / Math.max(1, link.def.capacity);
      if (util >= 0.85) {
        cost += 2.6 * util;
      } else {
        cost += util * 0.7;
      }

      candidates.push({ link, nextNodeId, cost });
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => a.cost - b.cost);
    return { link: candidates[0].link, nextNodeId: candidates[0].nextNodeId };
  }

  private computeHopDistances(targetId: string): Map<string, number> {
    const dist = new Map<string, number>();
    dist.set(targetId, 0);
    const queue: string[] = [targetId];

    while (queue.length > 0) {
      const cur = queue.shift()!;
      const curD = dist.get(cur)!;
      for (const link of this.links.values()) {
        if (link.cut) continue;
        let nbr: string | null = null;
        if (link.def.from === cur) nbr = link.def.to;
        else if (link.def.to === cur) nbr = link.def.from;
        if (nbr && !dist.has(nbr)) {
          dist.set(nbr, curD + 1);
          queue.push(nbr);
        }
      }
    }
    return dist;
  }

  private getPacketWorldPos(pkt: ActivePacket): { x: number; y: number } {
    const a = this.nodeVisuals.get(pkt.currentNodeId);
    const b = this.nodeVisuals.get(pkt.nextNodeId);
    if (!a || !b) return { x: 0, y: 0 };
    return {
      x: Phaser.Math.Linear(a.x, b.x, pkt.progress),
      y: Phaser.Math.Linear(a.y, b.y, pkt.progress),
    };
  }

  private renderDynamicLayers(): void {
    if (!this.linkGraphics || !this.packetGraphics || !this.fxGraphics) return;

    this.linkGraphics.clear();
    this.packetGraphics.clear();
    this.fxGraphics.clear();

    // 1. Draw fiber-optic links
    for (const link of this.links.values()) {
      const a = this.nodeVisuals.get(link.def.from);
      const b = this.nodeVisuals.get(link.def.to);
      if (!a || !b) continue;

      if (link.cut) {
        // Red dashed cut cable + pulsing warning X
        this.drawDashedLine(this.linkGraphics, a.x, a.y, b.x, b.y, 0xf43f5e, 3, 10, 8);
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const pulse = 1 + 0.16 * Math.sin(this.animTime * 7);
        this.linkGraphics.fillStyle(0x4c0519, 0.95);
        this.linkGraphics.lineStyle(2.5, 0xf43f5e, 1);
        this.linkGraphics.fillCircle(mx, my, 13 * pulse);
        this.linkGraphics.strokeCircle(mx, my, 13 * pulse);
        this.linkGraphics.lineStyle(2.5, 0xffe4e6, 1);
        this.linkGraphics.lineBetween(mx - 5, my - 5, mx + 5, my + 5);
        this.linkGraphics.lineBetween(mx + 5, my - 5, mx - 5, my + 5);
        continue;
      }

      const util = link.load / Math.max(1, link.def.capacity);
      let coreColor = link.preferred ? 0x22d3ee : 0x1e5c80;
      let glowColor = link.preferred ? 0x06b6d4 : 0x0e3a5c;
      let width = link.preferred ? 4.2 : 2.4;

      if (util > 1.05) {
        coreColor = 0xf43f5e;
        glowColor = 0xf43f5e;
        width = 5.2;
      } else if (util >= 0.72) {
        coreColor = 0xf59e0b;
        glowColor = 0xf59e0b;
        width = 4.4;
      }

      // Outer luminous aura
      this.linkGraphics.lineStyle(width + 6, glowColor, link.preferred || util >= 0.72 ? 0.25 : 0.12);
      this.linkGraphics.lineBetween(a.x, a.y, b.x, b.y);
      // Inner fiber core
      this.linkGraphics.lineStyle(width, coreColor, link.preferred ? 0.96 : 0.65);
      this.linkGraphics.lineBetween(a.x, a.y, b.x, b.y);

      // Animated light pulse traveling along preferred links
      if (link.preferred) {
        const t = (this.animTime * 0.55) % 1;
        const px = Phaser.Math.Linear(a.x, b.x, t);
        const py = Phaser.Math.Linear(a.y, b.y, t);
        this.linkGraphics.fillStyle(0xe0f2fe, 0.9);
        this.linkGraphics.fillCircle(px, py, 3.5);
      }
    }

    // 2. Subtle breathing aura around source & dest nodes
    for (const nv of this.nodeVisuals.values()) {
      if (nv.def.role !== 'router') {
        const pulseR = 30 + Math.sin(this.animTime * 3.5) * 4;
        const color = nv.def.role === 'source' ? 0xf59e0b : 0x34d399;
        this.fxGraphics.lineStyle(2, color, 0.45);
        this.fxGraphics.strokeCircle(nv.x, nv.y, pulseR);
      }
    }

    // 3. Draw active numbered packets & ACK pulses
    for (const pv of this.activePackets) {
      const pos = this.getPacketWorldPos(pv.packet);
      const r = pv.packet.isAck ? 11 : 14;
      const pulse = 1 + 0.1 * Math.sin(this.animTime * 10 + pv.packet.seqNum);

      // Glow halo
      this.packetGraphics.fillStyle(pv.packet.color, 0.28);
      this.packetGraphics.fillCircle(pos.x, pos.y, (r + 6) * pulse);
      // Solid luminous body
      this.packetGraphics.fillStyle(pv.packet.color, 0.98);
      this.packetGraphics.lineStyle(2, 0xffffff, 0.9);
      this.packetGraphics.fillCircle(pos.x, pos.y, r);
      this.packetGraphics.strokeCircle(pos.x, pos.y, r);

      pv.badge.setPosition(pos.x, pos.y);
    }

    // 4. Draw ripples & sparks
    for (const rp of this.ripples) {
      const alpha = Math.max(0, rp.life / rp.maxLife);
      this.fxGraphics.lineStyle(2.5, rp.color, alpha * 0.85);
      this.fxGraphics.strokeCircle(rp.x, rp.y, rp.radius);
    }
    for (const sp of this.sparks) {
      const alpha = Math.max(0, sp.life / sp.maxLife);
      this.fxGraphics.fillStyle(sp.color, alpha);
      this.fxGraphics.fillCircle(sp.x, sp.y, sp.radius * alpha);
    }
  }

  private drawDashedLine(
    g: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: number,
    width: number,
    dashLen: number,
    gapLen: number,
  ): void {
    const dist = Phaser.Math.Distance.Between(x1, y1, x2, y2);
    const steps = Math.max(1, Math.floor(dist / (dashLen + gapLen)));
    const dx = (x2 - x1) / dist;
    const dy = (y2 - y1) / dist;
    g.lineStyle(width, color, 0.9);
    for (let i = 0; i <= steps; i++) {
      const start = i * (dashLen + gapLen);
      const end = Math.min(dist, start + dashLen);
      if (end > start) {
        g.lineBetween(x1 + dx * start, y1 + dy * start, x1 + dx * end, y1 + dy * end);
      }
    }
  }

  private spawnRipple(x: number, y: number, color: number, maxRadius: number): void {
    this.ripples.push({ x, y, radius: 10, maxRadius, life: 0.45, maxLife: 0.45, color });
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 45 + Math.random() * 90;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        color,
        radius: 3 + Math.random() * 2.5,
      });
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.life -= dt;
      rp.radius = Phaser.Math.Linear(rp.maxRadius, 10, Math.max(0, rp.life / rp.maxLife));
      if (rp.life <= 0) this.ripples.splice(i, 1);
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.94;
      sp.vy *= 0.94;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }
  }

  private clearPackets(): void {
    for (const pv of this.activePackets) {
      pv.badge.destroy();
    }
    this.activePackets = [];
  }

  private getCongestionStatus(): 'clear' | 'busy' | 'high' {
    let maxUtil = 0;
    for (const link of this.links.values()) {
      if (link.cut) continue;
      maxUtil = Math.max(maxUtil, link.load / Math.max(1, link.def.capacity));
    }
    if (maxUtil > 1.0) return 'high';
    if (maxUtil >= 0.7) return 'busy';
    return 'clear';
  }

  private emitState(): void {
    this.callbacks?.onStateChange(
      this.getRuntimeState(),
      [...this.tileStates],
      this.getCongestionStatus(),
    );
  }

  private pointToSegmentDistance(
    px: number,
    py: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Phaser.Math.Distance.Between(px, py, x1, y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Phaser.Math.Distance.Between(px, py, x1 + t * dx, y1 + t * dy);
  }
}
