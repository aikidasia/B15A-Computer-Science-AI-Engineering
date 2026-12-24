import Phaser from 'phaser';
import type { GridSim } from '../sim/GridSim';
import type { GridNodeState, PhaseId } from '../types';

export interface SceneCallbacks {
  onSelectNode: (node: GridNodeState | null) => void;
  onCableToggled: (result: 'added' | 'removed' | 'invalid') => void;
  onFirstGesture: () => void;
}

const PHASE_COLORS: Record<PhaseId, number> = {
  A: 0xfbbf24, // Amber
  B: 0x22d3ee, // Cyan
  C: 0xe879f9, // Magenta
};

interface NodeVisual {
  id: string;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Graphics;
  titleText: Phaser.GameObjects.Text;
  badgeText: Phaser.GameObjects.Text;
  statusText: Phaser.GameObjects.Text;
  worldX: number;
  worldY: number;
}

export class GridScene extends Phaser.Scene {
  private sim!: GridSim;
  private callbacks!: SceneCallbacks;
  private bgTile!: Phaser.GameObjects.TileSprite;
  private cableGfx!: Phaser.GameObjects.Graphics;
  private pulseGfx!: Phaser.GameObjects.Graphics;
  private waveGfx!: Phaser.GameObjects.Graphics;
  private dragGfx!: Phaser.GameObjects.Graphics;
  private nodeVisuals: Map<string, NodeVisual> = new Map();
  private cableLabels: Phaser.GameObjects.Text[] = [];

  private selectedNodeId: string | null = null;
  private dragFromNodeId: string | null = null;
  private dragPointerX = 0;
  private dragPointerY = 0;
  private animTime = 0;
  private isPaused = false;
  private resizeHandler?: () => void;

  constructor() {
    super({ key: 'GridScene' });
  }

  public bindContext(sim: GridSim, callbacks: SceneCallbacks): void {
    this.sim = sim;
    this.callbacks = callbacks;
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  public preload(): void {
    this.load.image('bg_grid', 'assets/backgrounds/grid_blueprint.png');
    this.load.image('plant_dc', 'assets/sprites/plant_dc.png');
    this.load.image('plant_ac', 'assets/sprites/plant_ac.png');
    this.load.image('transformer', 'assets/sprites/transformer.png');
    this.load.image('home', 'assets/sprites/home_zone.png');
    this.load.image('business', 'assets/sprites/business_zone.png');
    this.load.image('industrial', 'assets/sprites/industrial_zone.png');
    this.load.image('pylon', 'assets/sprites/pylon.png');
  }

  public create(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    this.bgTile = this.add.tileSprite(0, 0, w, h, 'bg_grid').setOrigin(0, 0).setDepth(0);
    this.waveGfx = this.add.graphics().setDepth(2);
    this.cableGfx = this.add.graphics().setDepth(5);
    this.pulseGfx = this.add.graphics().setDepth(6);
    this.dragGfx = this.add.graphics().setDepth(25);

    this.rebuildBoardNodes();

    // Pointer input for cable dragging & cable removal
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (this.dragFromNodeId) {
        this.dragPointerX = p.x;
        this.dragPointerY = p.y;
      }
    });

    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.dragFromNodeId) {
        const targetId = this.findNodeAt(p.x, p.y);
        if (targetId && targetId !== this.dragFromNodeId) {
          const res = this.sim.toggleCable(this.dragFromNodeId, targetId);
          this.callbacks.onCableToggled(res);
          this.selectedNodeId = null;
          this.callbacks.onSelectNode(null);
        }
        this.dragFromNodeId = null;
        this.dragGfx.clear();
      }
    });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.callbacks.onFirstGesture();
      const hitNode = this.findNodeAt(p.x, p.y);
      if (hitNode) return; // Handled by node click

      // Check if clicking near a cable midpoint to remove it
      const hitCable = this.findCableAt(p.x, p.y);
      if (hitCable) {
        this.sim.removeCableById(hitCable);
        this.callbacks.onCableToggled('removed');
        return;
      }

      // Clicking empty space clears selection
      if (this.selectedNodeId) {
        this.selectedNodeId = null;
        this.callbacks.onSelectNode(null);
      }
    });

    this.resizeHandler = () => this.layoutBoard();
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    this.layoutBoard();
  }

  public rebuildBoardNodes(): void {
    // Destroy old visuals cleanly
    for (const v of this.nodeVisuals.values()) {
      v.container.destroy(true);
    }
    this.nodeVisuals.clear();
    this.selectedNodeId = null;
    this.dragFromNodeId = null;

    if (!this.sim || !this.add) return;

    for (const node of this.sim.nodes.values()) {
      const container = this.add.container(0, 0).setDepth(12);
      const ring = this.add.graphics();
      const sprite = this.add.image(0, 0, node.kind).setOrigin(0.5, 0.5);

      const titleText = this.add
        .text(0, 44, node.label, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#eef4ff',
          backgroundColor: 'rgba(7, 13, 32, 0.82)',
          padding: { x: 6, y: 2 },
          align: 'center',
        })
        .setOrigin(0.5, 0);

      const badgeText = this.add
        .text(0, -44, '', {
          fontFamily: '"Space Mono", monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fbbf24',
          backgroundColor: 'rgba(7, 13, 32, 0.88)',
          padding: { x: 5, y: 2 },
          align: 'center',
        })
        .setOrigin(0.5, 1);

      const statusText = this.add
        .text(0, 62, '', {
          fontFamily: '"Space Mono", monospace',
          fontSize: '11px',
          color: '#34d399',
          backgroundColor: 'rgba(7, 13, 32, 0.82)',
          padding: { x: 4, y: 1 },
          align: 'center',
        })
        .setOrigin(0.5, 0);

      container.add([ring, sprite, titleText, badgeText, statusText]);

      sprite.setInteractive({ useHandCursor: true });
      sprite.on('pointerdown', (p: Phaser.Input.Pointer) => {
        this.callbacks.onFirstGesture();
        this.handleNodePointerDown(node.id, p);
      });

      this.nodeVisuals.set(node.id, {
        id: node.id,
        container,
        sprite,
        ring,
        titleText,
        badgeText,
        statusText,
        worldX: 0,
        worldY: 0,
      });
    }

    this.layoutBoard();
  }

  private handleNodePointerDown(nodeId: string, p: Phaser.Input.Pointer): void {
    const node = this.sim.nodes.get(nodeId);
    if (!node) return;

    // Begin potential drag-wire gesture
    this.dragFromNodeId = nodeId;
    this.dragPointerX = p.x;
    this.dragPointerY = p.y;

    // Tap-to-connect if another node was already selected
    if (this.selectedNodeId && this.selectedNodeId !== nodeId) {
      const res = this.sim.toggleCable(this.selectedNodeId, nodeId);
      this.callbacks.onCableToggled(res);
      this.selectedNodeId = null;
      this.callbacks.onSelectNode(null);
      return;
    }

    // Select node (opens Transformer Inspector if transformer, or cycles phase if clicking selected load)
    if (this.selectedNodeId === nodeId && this.sim.level.threePhaseEnabled && this.sim.isLoad(node.kind)) {
      this.sim.cycleLoadPhase(nodeId);
    }
    this.selectedNodeId = nodeId;
    this.callbacks.onSelectNode(node);
  }

  private findNodeAt(x: number, y: number): string | null {
    const hitRadius = this.getNodeScale() * 145;
    for (const v of this.nodeVisuals.values()) {
      if (Math.hypot(x - v.worldX, y - v.worldY) <= hitRadius) {
        return v.id;
      }
    }
    return null;
  }

  private findCableAt(x: number, y: number): string | null {
    const threshold = 16;
    for (const c of this.sim.cables) {
      const a = this.nodeVisuals.get(c.from);
      const b = this.nodeVisuals.get(c.to);
      if (!a || !b) continue;
      const dist = this.pointToSegmentDist(x, y, a.worldX, a.worldY, b.worldX, b.worldY);
      if (dist <= threshold) {
        return c.id;
      }
    }
    return null;
  }

  private pointToSegmentDist(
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
    if (lenSq < 1) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0.12, Math.min(0.88, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  private getNodeScale(): number {
    const minDim = Math.min(this.scale.width, this.scale.height);
    if (minDim < 440) return 0.22;
    if (minDim < 620) return 0.27;
    return 0.31;
  }

  public layoutBoard(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    if (this.bgTile) {
      this.bgTile.setSize(w, h);
    }

    const isPortrait = h > w * 1.05;
    const isShortLandscape = !isPortrait && h <= 460;
    const topStackEl = document.getElementById('top-stack');
    const measuredTop = topStackEl ? Math.ceil(topStackEl.getBoundingClientRect().bottom) : 0;
    const isTut = Boolean(this.sim?.level?.isTutorial);
    const fallbackTop = isPortrait ? (isTut ? 285 : 210) : isTut ? 162 : 112;
    const topPad = Math.max(fallbackTop, measuredTop + 34);
    const bottomPad = isShortLandscape ? 46 : isPortrait ? 105 : 74;
    const sidePad = isPortrait ? Math.max(48, w * 0.12) : Math.max(42, w * 0.06);
    const playW = Math.max(160, w - sidePad * 2);
    const playH = Math.max(120, h - topPad - bottomPad);
    const scale = isShortLandscape ? 0.19 : this.getNodeScale();
    const labelOffset = Math.round(scale * 135);

    for (const v of this.nodeVisuals.values()) {
      const node = this.sim.nodes.get(v.id);
      if (!node) continue;
      if (isPortrait) {
        // Transpose to vertical top-to-bottom grid flow on portrait phones
        v.worldX = sidePad + node.ny * playW;
        v.worldY = topPad + node.nx * playH;
      } else {
        v.worldX = sidePad + node.nx * playW;
        v.worldY = topPad + node.ny * playH;
      }
      v.container.setPosition(v.worldX, v.worldY);
      v.sprite.setScale(scale);
      v.titleText.setPosition(0, labelOffset);
      v.statusText.setPosition(0, labelOffset + 18);
      v.badgeText.setPosition(0, -labelOffset);
      v.titleText.setFontSize(w < 680 ? '11px' : '13px');
      v.badgeText.setFontSize(w < 680 ? '10px' : '11px');
      v.statusText.setFontSize(w < 680 ? '10px' : '11px');
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.animTime += dt;

    if (!this.isPaused && this.sim) {
      this.sim.step(dt);
    }

    this.drawAmbientSineWaves();
    this.drawCablesAndPulses();
    this.drawNodeVisuals();
    this.drawDragPreview();
  }

  private drawAmbientSineWaves(): void {
    this.waveGfx.clear();
    const w = this.scale.width;
    const h = this.scale.height;
    const cy = h * 0.52;
    const amp = Math.min(36, h * 0.06);
    const phases: Array<{ offset: number; color: number }> = [
      { offset: 0, color: 0xfbbf24 },
      { offset: (2 * Math.PI) / 3, color: 0x22d3ee },
      { offset: (4 * Math.PI) / 3, color: 0xe879f9 },
    ];

    for (const p of phases) {
      this.waveGfx.lineStyle(1.5, p.color, 0.12);
      this.waveGfx.beginPath();
      for (let x = 0; x <= w; x += 18) {
        const y = cy + Math.sin(x * 0.012 - this.animTime * 2.4 + p.offset) * amp;
        if (x === 0) this.waveGfx.moveTo(x, y);
        else this.waveGfx.lineTo(x, y);
      }
      this.waveGfx.strokePath();
    }
  }

  private drawCablesAndPulses(): void {
    this.cableGfx.clear();
    this.pulseGfx.clear();

    // Ensure enough cable midpoint labels
    while (this.cableLabels.length < this.sim.cables.length) {
      const txt = this.add
        .text(0, 0, '', {
          fontFamily: '"Space Mono", monospace',
          fontSize: '10px',
          color: '#e2e8f0',
          backgroundColor: 'rgba(7, 13, 32, 0.86)',
          padding: { x: 4, y: 1 },
          align: 'center',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(16);
      this.cableLabels.push(txt);
    }
    for (let i = this.sim.cables.length; i < this.cableLabels.length; i++) {
      this.cableLabels[i].setVisible(false);
    }

    for (let i = 0; i < this.sim.cables.length; i++) {
      const c = this.sim.cables[i];
      const a = this.nodeVisuals.get(c.from);
      const b = this.nodeVisuals.get(c.to);
      if (!a || !b) continue;

      const isHot = c.heatRatio > 0.35;
      const isOverload = c.heatRatio > 0.72;
      let lineColor = 0x475569;
      if (c.powerType !== 'NONE') {
        if (isOverload) {
          lineColor = 0xef4444;
        } else if (isHot) {
          lineColor = 0xf97316;
        } else if (c.phase !== 'ALL') {
          lineColor = PHASE_COLORS[c.phase];
        } else if (c.powerType === 'AC') {
          lineColor = c.voltageV >= 1000 ? 0x22d3ee : 0x38bdf8;
        } else {
          lineColor = 0xfbbf24;
        }
      }

      // Outer glow
      const glowAlpha = isOverload
        ? 0.38 + Math.sin(this.animTime * 10) * 0.2
        : c.powerType !== 'NONE'
          ? 0.25
          : 0.08;
      this.cableGfx.lineStyle(isOverload ? 12 : 9, lineColor, glowAlpha);
      this.cableGfx.lineBetween(a.worldX, a.worldY, b.worldX, b.worldY);

      // Core conductor
      this.cableGfx.lineStyle(3.5, lineColor, c.powerType !== 'NONE' ? 0.95 : 0.45);
      this.cableGfx.lineBetween(a.worldX, a.worldY, b.worldX, b.worldY);

      // Animated current pulses moving from source -> load
      if (c.powerType !== 'NONE' && c.powerThroughKw > 0.1) {
        const distPx = Math.hypot(b.worldX - a.worldX, b.worldY - a.worldY);
        const pulseCount = Math.max(2, Math.floor(distPx / 48));
        const speed = 0.45 + Math.min(1.8, c.currentA / 40);
        for (let p = 0; p < pulseCount; p++) {
          const t = (p / pulseCount + this.animTime * speed) % 1;
          const px = a.worldX + (b.worldX - a.worldX) * t;
          const py = a.worldY + (b.worldY - a.worldY) * t;
          this.pulseGfx.fillStyle(isOverload ? 0xfef2f2 : 0xffffff, 0.92);
          this.pulseGfx.fillCircle(px, py, isOverload ? 4.2 : 3.2);
        }
      }

      // Midpoint telemetry label
      const mx = (a.worldX + b.worldX) * 0.5;
      const my = (a.worldY + b.worldY) * 0.5;
      const lbl = this.cableLabels[i];
      lbl.setVisible(true);
      lbl.setPosition(mx, my);
      if (c.powerType !== 'NONE') {
        const vStr = c.voltageV >= 1000 ? `${(c.voltageV / 1000).toFixed(1)}kV` : `${Math.round(c.voltageV)}V`;
        const lossStr = c.heatLossKw >= 0.5 ? ` -${c.heatLossKw.toFixed(1)}kW` : '';
        lbl.setText(`${c.distanceKm}km · ${vStr} · ${Math.round(c.currentA)}A${lossStr}`);
        lbl.setColor(isOverload ? '#fca5a5' : isHot ? '#fdba74' : '#e0f2fe');
      } else {
        lbl.setText(`${c.distanceKm} km`);
        lbl.setColor('#94a3b8');
      }
    }
  }

  private drawNodeVisuals(): void {
    const scale = this.getNodeScale();
    const ringR = scale * 145;

    for (const v of this.nodeVisuals.values()) {
      const node = this.sim.nodes.get(v.id);
      if (!node) continue;

      v.ring.clear();
      const isSelected = this.selectedNodeId === node.id;

      // Tutorial highlight ring on Contract 1
      let tutHighlight = false;
      if (this.sim.level.isTutorial) {
        const step = this.sim.metrics.tutorialStep;
        if (step === 0 && (node.id === 'dc1' || node.id === 'home1')) tutHighlight = true;
        if (step === 1 && (node.id === 'ac1' || node.id === 'tx_up')) tutHighlight = true;
        if (step === 2 && (node.id === 'tx_dn' || node.id === 'home1')) tutHighlight = true;
      }

      // Overheat or overvolt pulsing red warning
      const isDanger =
        node.status === 'overheat' ||
        node.status === 'overvolt' ||
        node.status === 'dc_blocked' ||
        node.temperature >= 65;

      if (isDanger) {
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 9);
        v.ring.lineStyle(4, 0xef4444, 0.55 + pulse * 0.45);
        v.ring.strokeCircle(0, 0, ringR + 4 + pulse * 5);
        v.sprite.setTint(0xff6b6b);
      } else if (node.surgeActive || node.surgeWarning) {
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 11);
        v.ring.lineStyle(4, 0xf97316, 0.55 + pulse * 0.45);
        v.ring.strokeCircle(0, 0, ringR + 5 + pulse * 5);
        v.sprite.clearTint();
      } else if (isSelected) {
        v.ring.lineStyle(3.5, 0x22d3ee, 0.95);
        v.ring.strokeCircle(0, 0, ringR + 4);
        v.sprite.clearTint();
      } else if (tutHighlight) {
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 5);
        v.ring.lineStyle(3, 0xfbbf24, 0.45 + pulse * 0.5);
        v.ring.strokeCircle(0, 0, ringR + 3 + pulse * 6);
        v.sprite.clearTint();
      } else {
        v.sprite.clearTint();
      }

      // Phase color halo on loads in 3-phase levels
      if (this.sim.level.threePhaseEnabled && this.sim.isLoad(node.kind) && node.phase) {
        v.ring.lineStyle(2.5, PHASE_COLORS[node.phase], 0.85);
        v.ring.strokeCircle(0, 0, ringR - 2);
      }

      // Top badge text
      if (node.kind === 'transformer') {
        const n1 = node.primaryTurns ?? 1;
        const n2 = node.secondaryTurns ?? 1;
        const tempStr = node.temperature > 5 ? ` · ${Math.round(node.temperature)}%🔥` : '';
        v.badgeText.setText(`${n1}:${n2}${tempStr}`);
        v.badgeText.setColor(node.temperature >= 65 ? '#f87171' : '#fbbf24');
      } else if (this.sim.isLoad(node.kind)) {
        const phTag = this.sim.level.threePhaseEnabled ? `[${node.phase ?? 'A'}] ` : '';
        const surgeTag = node.surgeActive ? ' SURGE!' : '';
        v.badgeText.setText(`${phTag}${Math.round(node.demandNowKw)}kW${surgeTag}`);
        v.badgeText.setColor(node.surgeActive ? '#fb923c' : '#22d3ee');
      } else if (this.sim.isPlant(node.kind)) {
        v.badgeText.setText(`${node.powerType} ${node.sourceVoltage}V`);
        v.badgeText.setColor(node.kind === 'plant_ac' ? '#22d3ee' : '#fbbf24');
      } else {
        v.badgeText.setText(node.voltageOut > 0 ? `${Math.round(node.voltageOut)}V` : 'PYLON');
        v.badgeText.setColor('#94a3b8');
      }

      // Bottom status text
      if (node.status === 'ok' && this.sim.isLoad(node.kind)) {
        v.statusText.setText(node.statusMsg);
        v.statusText.setColor('#34d399');
      } else if (node.status === 'overvolt' || node.status === 'dc_blocked' || node.status === 'overheat') {
        v.statusText.setText(node.statusMsg);
        v.statusText.setColor('#f87171');
      } else if (node.status === 'undervolt') {
        v.statusText.setText(node.statusMsg);
        v.statusText.setColor('#fbbf24');
      } else if (node.kind === 'transformer' && node.voltageOut > 0) {
        const vStr =
          node.voltageOut >= 1000
            ? `${(node.voltageOut / 1000).toFixed(1)}kV Out`
            : `${Math.round(node.voltageOut)}V Out`;
        v.statusText.setText(vStr);
        v.statusText.setColor('#38bdf8');
      } else {
        v.statusText.setText('');
      }
    }
  }

  private drawDragPreview(): void {
    this.dragGfx.clear();
    if (!this.dragFromNodeId) return;
    const from = this.nodeVisuals.get(this.dragFromNodeId);
    if (!from) return;
    this.dragGfx.lineStyle(3, 0xfbbf24, 0.85);
    this.dragGfx.lineBetween(from.worldX, from.worldY, this.dragPointerX, this.dragPointerY);
    this.dragGfx.fillStyle(0x22d3ee, 0.9);
    this.dragGfx.fillCircle(this.dragPointerX, this.dragPointerY, 5);
  }
}
