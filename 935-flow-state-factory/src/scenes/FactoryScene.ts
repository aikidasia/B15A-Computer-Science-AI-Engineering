import Phaser from 'phaser';
import type { FactorySimulation } from '../simulation';
import type { StationState } from '../types';

interface StationVisual {
  container: Phaser.GameObjects.Container;
  shadow: Phaser.GameObjects.Rectangle;
  basePlate: Phaser.GameObjects.Rectangle;
  warningRing: Phaser.GameObjects.Arc;
  selectRing: Phaser.GameObjects.Rectangle;
  sprite: Phaser.GameObjects.Image;
  nameText: Phaser.GameObjects.Text;
  cycleBarBg: Phaser.GameObjects.Rectangle;
  cycleBarFill: Phaser.GameObjects.Rectangle;
  cycleText: Phaser.GameObjects.Text;
  wipBadgeBg: Phaser.GameObjects.Rectangle;
  wipBadgeText: Phaser.GameObjects.Text;
  kanbanTagBg: Phaser.GameObjects.Rectangle;
  kanbanTagText: Phaser.GameObjects.Text;
  progressArc: Phaser.GameObjects.Graphics;
  statusTag: Phaser.GameObjects.Text;
  x: number;
  y: number;
  size: number;
}

export class FactoryScene extends Phaser.Scene {
  private sim!: FactorySimulation;
  private onStationTapped!: (index: number) => void;

  private floorTile!: Phaser.GameObjects.TileSprite;
  private conveyorGfx!: Phaser.GameObjects.Graphics;
  private flowWaveGfx!: Phaser.GameObjects.Graphics;
  private wipStackGfx!: Phaser.GameObjects.Graphics;
  private stationVisuals: StationVisual[] = [];
  private partSprites = new Map<number, Phaser.GameObjects.Image>();

  private conveyorScroll = 0;
  private pulseTime = 0;
  private flowRippleT = -1; // 0..1 wave sweeping down the line
  private layoutStationsCount = 0;
  private intakePos = { x: 0, y: 0 };
  private shipPos = { x: 0, y: 0 };
  private isPortrait = false;

  private resizeHandler?: () => void;

  constructor() {
    super('FactoryScene');
  }

  public bindSimulation(
    sim: FactorySimulation,
    onStationTapped: (index: number) => void
  ): void {
    this.sim = sim;
    this.onStationTapped = onStationTapped;
  }

  public triggerFlowRipple(): void {
    this.flowRippleT = 0;
  }

  public preload(): void {
    this.load.image('factory_floor', 'assets/backgrounds/factory_floor.png');
    this.load.image('station_cutting', 'assets/sprites/station_cutting.png');
    this.load.image('station_drilling', 'assets/sprites/station_drilling.png');
    this.load.image('station_assembly', 'assets/sprites/station_assembly.png');
    this.load.image('station_qc', 'assets/sprites/station_qc.png');
    this.load.image('station_packaging', 'assets/sprites/station_packaging.png');
    this.load.spritesheet('parts_sheet', 'assets/sprites/parts_sheet_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
      endFrame: 2,
    });
  }

  public create(): void {
    const { width, height } = this.scale;

    // Seamless industrial concrete floor
    this.floorTile = this.add
      .tileSprite(0, 0, width, height, 'factory_floor')
      .setOrigin(0, 0)
      .setTileScale(0.35, 0.35)
      .setTint(0xdbe4ee);

    this.conveyorGfx = this.add.graphics().setDepth(5);
    this.flowWaveGfx = this.add.graphics().setDepth(6);
    this.wipStackGfx = this.add.graphics().setDepth(15);

    this.rebuildStations();

    this.resizeHandler = () => {
      if (!this.sys || !this.sys.isActive()) return;
      this.layoutAll();
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      this.clearParts();
    });
  }

  private clearParts(): void {
    this.partSprites.forEach((img) => img.destroy());
    this.partSprites.clear();
  }

  public rebuildStations(): void {
    this.stationVisuals.forEach((v) => v.container.destroy(true));
    this.stationVisuals = [];
    this.clearParts();

    if (!this.sim) return;
    this.layoutStationsCount = this.sim.stations.length;

    for (let i = 0; i < this.sim.stations.length; i++) {
      const st = this.sim.stations[i];
      const container = this.add.container(0, 0).setDepth(20);

      const shadow = this.add
        .rectangle(4, 6, 120, 120, 0x0f172a, 0.25)
        .setOrigin(0.5);

      const warningRing = this.add
        .circle(0, 0, 74, 0xef4444, 0.14)
        .setStrokeStyle(5, 0xef4444, 0.95)
        .setVisible(false);

      const selectRing = this.add
        .rectangle(0, 0, 126, 126, 0x38bdf8, 0.08)
        .setStrokeStyle(3.5, 0x38bdf8, 1)
        .setVisible(false);

      const basePlate = this.add
        .rectangle(0, 0, 114, 114, 0x1e293b, 0.92)
        .setStrokeStyle(2.5, st.accentColor, 0.9);

      const sprite = this.add.image(0, 0, st.spriteKey).setOrigin(0.5);
      // QC scanner belt runs vertically in source texture; rotate 90 deg on horizontal conveyor
      if (st.id === 'qc') {
        sprite.setAngle(90);
      }

      const progressArc = this.add.graphics();

      const nameText = this.add
        .text(0, -72, st.name.toUpperCase(), {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#f8fafc',
          backgroundColor: '#0f172a',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5);

      const cycleBarBg = this.add
        .rectangle(0, 68, 108, 14, 0x0f172a, 0.95)
        .setStrokeStyle(1.5, 0x475569, 1);

      const cycleBarFill = this.add
        .rectangle(-52, 68, 60, 10, 0x10b981, 1)
        .setOrigin(0, 0.5);

      const cycleText = this.add
        .text(0, 84, '2.0s', {
          fontFamily: '"Space Mono", monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#f8fafc',
          backgroundColor: '#0f172a',
          padding: { x: 5, y: 1 },
        })
        .setOrigin(0.5);

      const wipBadgeBg = this.add
        .rectangle(-56, -46, 46, 22, 0x0f172a, 0.95)
        .setStrokeStyle(1.5, 0xf59e0b, 1);
      const wipBadgeText = this.add
        .text(-56, -46, 'WIP 0', {
          fontFamily: '"Space Mono", monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fbbf24',
        })
        .setOrigin(0.5);

      const kanbanTagBg = this.add
        .rectangle(46, -46, 46, 20, 0x0e7490, 0.95)
        .setStrokeStyle(1.5, 0x22d3ee, 1);
      const kanbanTagText = this.add
        .text(46, -46, 'PUSH', {
          fontFamily: '"Space Mono", monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#ffffff',
        })
        .setOrigin(0.5);

      const statusTag = this.add
        .text(0, -94, 'BOTTLENECK', {
          fontFamily: '"Space Mono", monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#ffffff',
          backgroundColor: '#dc2626',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setVisible(false);

      container.add([
        shadow,
        warningRing,
        selectRing,
        basePlate,
        sprite,
        progressArc,
        nameText,
        cycleBarBg,
        cycleBarFill,
        cycleText,
        wipBadgeBg,
        wipBadgeText,
        kanbanTagBg,
        kanbanTagText,
        statusTag,
      ]);

      // Generous interactive tap zone
      const hitZone = this.add
        .zone(0, 0, 134, 150)
        .setInteractive({ useHandCursor: true });
      hitZone.on('pointerdown', () => {
        this.onStationTapped(i);
      });
      container.add(hitZone);

      this.stationVisuals.push({
        container,
        shadow,
        basePlate,
        warningRing,
        selectRing,
        sprite,
        nameText,
        cycleBarBg,
        cycleBarFill,
        cycleText,
        wipBadgeBg,
        wipBadgeText,
        kanbanTagBg,
        kanbanTagText,
        progressArc,
        statusTag,
        x: 0,
        y: 0,
        size: 110,
      });
    }

    this.layoutAll();
  }

  public layoutAll(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    if (this.floorTile) {
      this.floorTile.setSize(w, h);
    }

    const n = this.stationVisuals.length;
    if (n === 0) return;

    this.isPortrait = h > w * 1.05;

    // Reserve safe top space for KPI + coach banner and bottom space for station dock
    const topSafe = this.isPortrait ? Math.max(250, h * 0.32) : Math.min(165, h * 0.25);
    const botSafe = this.isPortrait ? Math.max(195, h * 0.24) : Math.min(125, h * 0.2);
    const usableH = Math.max(180, h - topSafe - botSafe);
    const centerY = topSafe + usableH * 0.5;

    if (!this.isPortrait) {
      // Horizontal clean line across the factory floor
      const marginX = Math.max(66, w * 0.08);
      const spanW = Math.max(240, w - marginX * 2);
      const stepX = n > 1 ? spanW / (n - 1) : 0;
      const stationSize = Phaser.Math.Clamp(
        Math.min(stepX * 0.56, usableH * 0.54),
        68,
        120
      );
      const scaleFactor = stationSize / 114;

      for (let i = 0; i < n; i++) {
        const v = this.stationVisuals[i];
        v.x = marginX + i * stepX;
        v.y = centerY;
        v.size = stationSize;
        v.container.setPosition(v.x, v.y).setScale(scaleFactor);
        v.sprite.setDisplaySize(102, 102);
        if (this.sim.stations[i]?.id === 'qc') {
          v.sprite.setAngle(90);
        }
      }

      this.intakePos = { x: Math.max(12, this.stationVisuals[0].x - stepX * 0.45), y: centerY };
      this.shipPos = {
        x: Math.min(w - 12, this.stationVisuals[n - 1].x + stepX * 0.45),
        y: centerY,
      };
    } else {
      // Portrait 2-row serpentine layout so stations stay large and thumb-tappable
      const row1Count = Math.ceil(n / 2);
      const row2Count = n - row1Count;
      const row1Y = topSafe + usableH * 0.28;
      const row2Y = topSafe + usableH * 0.74;
      const marginX = Math.max(60, w * 0.16);
      const spanW = Math.max(160, w - marginX * 2);
      const stationSize = Phaser.Math.Clamp(Math.min(w * 0.24, usableH * 0.27), 66, 98);
      const scaleFactor = stationSize / 114;

      for (let i = 0; i < n; i++) {
        const v = this.stationVisuals[i];
        if (i < row1Count) {
          const t = row1Count > 1 ? i / (row1Count - 1) : 0.5;
          v.x = marginX + t * spanW;
          v.y = row1Y;
        } else {
          const j = i - row1Count;
          // Serpentine right-to-left on bottom row for continuous flow
          const t = row2Count > 1 ? 1 - j / (row2Count - 1) : 0.5;
          v.x = marginX + t * spanW;
          v.y = row2Y;
        }
        v.size = stationSize;
        v.container.setPosition(v.x, v.y).setScale(scaleFactor);
        v.sprite.setDisplaySize(102, 102);
        if (this.sim.stations[i]?.id === 'qc') {
          v.sprite.setAngle(90);
        }
      }

      this.intakePos = { x: Math.max(8, this.stationVisuals[0].x - 56), y: row1Y };
      this.shipPos = {
        x: Math.max(8, this.stationVisuals[n - 1].x - 56),
        y: row2Y,
      };
    }
  }

  public update(_time: number, delta: number): void {
    if (!this.sim) return;

    // Rebuild if shift changed station count
    if (this.sim.stations.length !== this.layoutStationsCount) {
      this.rebuildStations();
    }

    const dt = Math.min(delta / 1000, 0.05);
    this.pulseTime += dt;
    const beltSpeed = this.sim.metrics.inFlowState ? 54 : 32;
    if (!this.sim.paused) {
      this.conveyorScroll = (this.conveyorScroll + dt * beltSpeed) % 24;
    }

    if (this.flowRippleT >= 0) {
      this.flowRippleT += dt * 0.85;
      if (this.flowRippleT > 1.3) this.flowRippleT = -1;
    }

    this.drawConveyors();
    this.updateStationVisuals();
    this.updateTransitParts();
    this.drawWipStacks();
  }

  private getSegmentEndpoints(fromIndex: number, toIndex: number): { x1: number; y1: number; x2: number; y2: number } {
    const n = this.stationVisuals.length;
    const p1 =
      fromIndex < 0
        ? this.intakePos
        : this.stationVisuals[Math.min(n - 1, fromIndex)];
    const p2 =
      toIndex >= n
        ? this.shipPos
        : this.stationVisuals[Math.max(0, toIndex)];
    return { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y };
  }

  private drawConveyors(): void {
    const g = this.conveyorGfx;
    const wg = this.flowWaveGfx;
    g.clear();
    wg.clear();

    const n = this.stationVisuals.length;
    if (n === 0) return;

    const inFlow = this.sim.metrics.inFlowState;
    const railColor = inFlow ? 0x10b981 : 0x334155;
    const beltColor = inFlow ? 0x064e3b : 0x1e293b;
    const chevronColor = inFlow ? 0x34d399 : 0x64748b;

    const segments: Array<{ x1: number; y1: number; x2: number; y2: number; idx: number }> = [];
    segments.push({ ...this.getSegmentEndpoints(-1, 0), idx: 0 });
    for (let i = 0; i < n - 1; i++) {
      segments.push({ ...this.getSegmentEndpoints(i, i + 1), idx: i + 1 });
    }
    segments.push({ ...this.getSegmentEndpoints(n - 1, n), idx: n });

    const beltWidth = this.isPortrait ? 24 : 30;

    for (const seg of segments) {
      const dx = seg.x2 - seg.x1;
      const dy = seg.y2 - seg.y1;
      const len = Math.hypot(dx, dy);
      if (len < 1) continue;
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;

      // Outer industrial rail
      g.lineStyle(beltWidth + 8, railColor, 1);
      g.beginPath();
      g.moveTo(seg.x1, seg.y1);
      g.lineTo(seg.x2, seg.y2);
      g.strokePath();

      // Inner dark belt
      g.lineStyle(beltWidth, beltColor, 1);
      g.beginPath();
      g.moveTo(seg.x1, seg.y1);
      g.lineTo(seg.x2, seg.y2);
      g.strokePath();

      // Animated directional chevron ticks
      g.lineStyle(2.5, chevronColor, inFlow ? 0.9 : 0.65);
      for (let d = this.conveyorScroll; d < len - 6; d += 24) {
        const cx = seg.x1 + ux * d;
        const cy = seg.y1 + uy * d;
        const tipX = cx + ux * 5;
        const tipY = cy + uy * 5;
        const wing = beltWidth * 0.28;
        g.beginPath();
        g.moveTo(cx - ux * 4 + nx * wing, cy - uy * 4 + ny * wing);
        g.lineTo(tipX, tipY);
        g.lineTo(cx - ux * 4 - nx * wing, cy - uy * 4 - ny * wing);
        g.strokePath();
      }
    }

    // Green Flow State success ripple sweeping down the conveyor!
    if (this.flowRippleT >= 0) {
      const totalSegs = segments.length;
      const wavePos = this.flowRippleT * totalSegs;
      for (let s = 0; s < totalSegs; s++) {
        const localT = wavePos - s;
        if (localT >= -0.35 && localT <= 1.2) {
          const seg = segments[s];
          const clamped = Phaser.Math.Clamp(localT, 0, 1);
          const wx = Phaser.Math.Linear(seg.x1, seg.x2, clamped);
          const wy = Phaser.Math.Linear(seg.y1, seg.y2, clamped);
          wg.fillStyle(0x34d399, 0.32);
          wg.fillCircle(wx, wy, 48);
          wg.fillStyle(0x6ee7b7, 0.65);
          wg.fillCircle(wx, wy, 22);
        }
      }
    }
  }

  private updateStationVisuals(): void {
    const { stations, metrics, selectedStationIndex, shift } = this.sim;
    const pulse = 0.5 + 0.5 * Math.sin(this.pulseTime * 6.5);

    for (let i = 0; i < stations.length; i++) {
      const st: StationState = stations[i];
      const v = this.stationVisuals[i];
      if (!v) continue;

      const isBn = i === metrics.bottleneckIndex;
      const isSelected = i === selectedStationIndex;
      const isFlow = metrics.inFlowState;

      // Pulsing, glowing warning ring around the single slowest station
      if (isBn) {
        v.warningRing.setVisible(true);
        v.warningRing.setScale(1.0 + pulse * 0.14);
        v.warningRing.setFillStyle(0xef4444, 0.12 + pulse * 0.14);
        v.warningRing.setStrokeStyle(5, 0xf87171, 0.75 + pulse * 0.25);
        v.statusTag.setVisible(true);
        v.statusTag.setText(st.jammed ? 'JAMMED!' : 'BOTTLENECK');
        v.statusTag.setBackgroundColor('#dc2626');
      } else if (st.jammed) {
        v.warningRing.setVisible(true);
        v.warningRing.setScale(1.0 + pulse * 0.1);
        v.warningRing.setStrokeStyle(4, 0xf59e0b, 0.9);
        v.statusTag.setVisible(true);
        v.statusTag.setText('JAMMED!');
        v.statusTag.setBackgroundColor('#d97706');
      } else if (isFlow) {
        v.warningRing.setVisible(true);
        v.warningRing.setScale(1.03);
        v.warningRing.setFillStyle(0x10b981, 0.12);
        v.warningRing.setStrokeStyle(3.5, 0x34d399, 0.85);
        v.statusTag.setVisible(true);
        v.statusTag.setText('FLOW ✓');
        v.statusTag.setBackgroundColor('#059669');
      } else if (st.blockedByKanban) {
        v.warningRing.setVisible(false);
        v.statusTag.setVisible(true);
        v.statusTag.setText('KANBAN WAIT');
        v.statusTag.setBackgroundColor('#0e7490');
      } else {
        v.warningRing.setVisible(false);
        v.statusTag.setVisible(false);
      }

      v.selectRing.setVisible(isSelected);

      // Crisp cycle-time bar (proportional to 7.0s max display scale)
      const norm = Phaser.Math.Clamp(st.cycleTime / 7.0, 0.12, 1.0);
      v.cycleBarFill.width = 104 * norm;
      const barColor =
        st.cycleTime > shift.taktTimeTarget
          ? 0xef4444
          : isFlow
          ? 0x10b981
          : 0x38bdf8;
      v.cycleBarFill.setFillStyle(barColor, 1);
      v.cycleText.setText(`${st.cycleTime.toFixed(1)}s (${st.tasks}t)`);

      // WIP Buffer count badge
      v.wipBadgeText.setText(`WIP ${st.buffer}`);
      const wipHot = st.buffer >= 5;
      v.wipBadgeBg.setStrokeStyle(1.5, wipHot ? 0xef4444 : st.buffer >= 3 ? 0xf59e0b : 0x64748b, 1);
      v.wipBadgeText.setColor(wipHot ? '#f87171' : st.buffer >= 3 ? '#fbbf24' : '#e2e8f0');

      // Kanban mode tag
      if (st.mode === 'pull') {
        v.kanbanTagBg.setFillStyle(0x0e7490, 0.95);
        v.kanbanTagBg.setStrokeStyle(1.5, 0x22d3ee, 1);
        v.kanbanTagText.setText('PULL');
      } else {
        v.kanbanTagBg.setFillStyle(0x78350f, 0.92);
        v.kanbanTagBg.setStrokeStyle(1.5, 0xf59e0b, 1);
        v.kanbanTagText.setText('PUSH');
      }

      // Live circular processing ring on the machine
      v.progressArc.clear();
      if (st.processing) {
        const arcColor = st.blockedByKanban ? 0x22d3ee : isFlow ? 0x34d399 : 0xfbbf24;
        v.progressArc.lineStyle(4, arcColor, 0.95);
        v.progressArc.beginPath();
        v.progressArc.arc(
          0,
          0,
          48,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * Phaser.Math.Clamp(st.progress, 0, 1),
          false
        );
        v.progressArc.strokePath();
      }
    }
  }

  private updateTransitParts(): void {
    const activeIds = new Set<number>();

    for (const part of this.sim.transitParts) {
      activeIds.add(part.id);
      let sprite = this.partSprites.get(part.id);
      if (!sprite) {
        sprite = this.add
          .image(0, 0, 'parts_sheet', part.stage)
          .setDepth(16)
          .setOrigin(0.5);
        this.partSprites.set(part.id, sprite);
      } else {
        sprite.setFrame(part.stage);
      }

      const seg = this.getSegmentEndpoints(part.fromIndex, part.toIndex);
      const x = Phaser.Math.Linear(seg.x1, seg.x2, part.t);
      const y = Phaser.Math.Linear(seg.y1, seg.y2, part.t);
      const partSize = this.isPortrait ? 24 : 30;
      sprite.setPosition(x, y).setDisplaySize(partSize, partSize);

      if (part.defective) {
        sprite.setTint(0xf87171);
      } else if (this.sim.metrics.inFlowState) {
        sprite.setTint(0xd1fae5);
      } else {
        sprite.clearTint();
      }
    }

    // Clean up completed transit parts
    for (const [id, sprite] of this.partSprites.entries()) {
      if (!activeIds.has(id)) {
        sprite.destroy();
        this.partSprites.delete(id);
      }
    }
  }

  private drawWipStacks(): void {
    const g = this.wipStackGfx;
    g.clear();

    // Visibly stack queued half-built WIP parts right in front of each station!
    for (let i = 1; i < this.sim.stations.length; i++) {
      const st = this.sim.stations[i];
      if (st.buffer <= 0) continue;

      const seg = this.getSegmentEndpoints(i - 1, i);
      const dx = seg.x2 - seg.x1;
      const dy = seg.y2 - seg.y1;
      const len = Math.hypot(dx, dy);
      if (len < 1) continue;
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;

      // Anchor just upstream of station i
      const anchorDist = Math.max(24, len - this.stationVisuals[i].size * 0.62);
      const baseX = seg.x1 + ux * anchorDist;
      const baseY = seg.y1 + uy * anchorDist;

      const count = Math.min(10, st.buffer);
      for (let k = 0; k < count; k++) {
        const col = k % 2;
        const row = Math.floor(k / 2);
        const offsetAlong = -row * 10;
        const offsetSide = (col === 0 ? -1 : 1) * 9;
        const px = baseX + ux * offsetAlong + nx * offsetSide;
        const py = baseY + uy * offsetAlong + ny * offsetSide;

        const isOverflow = k >= 4;
        g.fillStyle(isOverflow ? 0xef4444 : 0xf59e0b, 0.95);
        g.fillRoundedRect(px - 6, py - 6, 12, 12, 3);
        g.lineStyle(1.5, 0x0f172a, 1);
        g.strokeRoundedRect(px - 6, py - 6, 12, 12, 3);
      }
    }
  }
}
