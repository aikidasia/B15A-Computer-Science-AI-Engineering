import Phaser from 'phaser';
import { sound } from '../audio';
import { CpuSimulation } from '../engine/simulation';
import { BusId, GameStateSnapshot, NodeId } from '../types';

interface NodeVisual {
  id: NodeId;
  title: string;
  subtitle: string;
  color: number;
  hex: string;
  spriteKey: string;
  container: Phaser.GameObjects.Container;
  frameGfx: Phaser.GameObjects.Graphics;
  glowRing: Phaser.GameObjects.Graphics;
  icon: Phaser.GameObjects.Image;
  titleText: Phaser.GameObjects.Text;
  valueText: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface BusDef {
  id: BusId;
  from: NodeId;
  to: NodeId;
  label: string;
  color: number;
}

interface ActivePacket {
  points: Phaser.Math.Vector2[];
  progress: number;
  speed: number;
  color: number;
  container: Phaser.GameObjects.Container;
  trailGfx: Phaser.GameObjects.Graphics;
}

interface OverclockStreak {
  points: Phaser.Math.Vector2[];
  progress: number;
  speed: number;
  color: number;
}

const BUS_DEFS: BusDef[] = [
  { id: 'PC_RAM', from: 'PC', to: 'RAM', label: 'ADDR BUS', color: 0xfbbf24 },
  { id: 'RAM_CU', from: 'RAM', to: 'CU', label: 'INST BUS', color: 0xc084fc },
  { id: 'CU_REG', from: 'CU', to: 'REG', label: 'CTRL BUS', color: 0x38bdf8 },
  { id: 'REG_ALU', from: 'REG', to: 'ALU', label: 'DATA BUS', color: 0x22d3ee },
  { id: 'ALU_REG', from: 'ALU', to: 'REG', label: 'WRITE BUS', color: 0x34d399 },
  { id: 'ALU_FWD', from: 'ALU', to: 'ALU', label: 'FWD BYPASS', color: 0xf59e0b },
  { id: 'BP_PC', from: 'BP', to: 'PC', label: 'PRED BUS', color: 0xfb7185 },
];

export class CpuScene extends Phaser.Scene {
  private sim!: CpuSimulation;
  private bgTile!: Phaser.GameObjects.TileSprite;
  private busGfx!: Phaser.GameObjects.Graphics;
  private pulseGfx!: Phaser.GameObjects.Graphics;
  private streakGfx!: Phaser.GameObjects.Graphics;
  private clockGfx!: Phaser.GameObjects.Graphics;
  private glitchGfx!: Phaser.GameObjects.Graphics;

  private nodes = new Map<NodeId, NodeVisual>();
  private busPaths = new Map<BusId, Phaser.Math.Vector2[]>();
  private busSwitches = new Map<
    BusId,
    { container: Phaser.GameObjects.Container; bg: Phaser.GameObjects.Graphics; label: Phaser.GameObjects.Text; zone: Phaser.GameObjects.Zone }
  >();

  private clockCenter = new Phaser.Math.Vector2(640, 360);
  private clockRadius = 38;
  private clockLabelText!: Phaser.GameObjects.Text;
  private clockGhzText!: Phaser.GameObjects.Text;

  private activePackets: ActivePacket[] = [];
  private overclockStreaks: OverclockStreak[] = [];
  private animTime = 0;
  private glitchFlashAlpha = 0;
  private overclockTimer = 0;
  private lastSnapshot: GameStateSnapshot | null = null;

  constructor(sim?: CpuSimulation) {
    super({ key: 'CpuScene' });
    if (sim) {
      this.sim = sim;
    }
  }

  init(data?: { sim?: CpuSimulation }): void {
    if (data?.sim) {
      this.sim = data.sim;
    }
    this.activePackets = [];
    this.overclockStreaks = [];
    this.animTime = 0;
    this.glitchFlashAlpha = 0;
    this.overclockTimer = 0;
  }

  preload(): void {
    this.load.image('motherboard_bg', 'assets/backgrounds/motherboard_bg.png');
    this.load.image('chip_pc', 'assets/sprites/chip_pc.png');
    this.load.image('chip_ram', 'assets/sprites/chip_ram.png');
    this.load.image('chip_cu', 'assets/sprites/chip_cu.png');
    this.load.image('chip_reg', 'assets/sprites/chip_reg.png');
    this.load.image('chip_alu', 'assets/sprites/chip_alu.png');
    this.load.image('chip_bp', 'assets/sprites/chip_bp.png');
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // 1. Seamless dark motherboard background
    this.bgTile = this.add.tileSprite(0, 0, w, h, 'motherboard_bg').setOrigin(0, 0);
    this.bgTile.setAlpha(0.72);
    this.bgTile.setDepth(0);

    // 2. Graphics layers
    this.busGfx = this.add.graphics().setDepth(2);
    this.pulseGfx = this.add.graphics().setDepth(3);
    this.streakGfx = this.add.graphics().setDepth(4);
    this.clockGfx = this.add.graphics().setDepth(6);
    this.glitchGfx = this.add.graphics().setDepth(50);

    // 3. Create the 6 CPU nodes
    this.nodes.clear();
    this.createNode('PC', 'PROGRAM COUNTER', 'ADDR', 0xfbbf24, '#fbbf24', 'chip_pc');
    this.createNode('RAM', 'RAM MEMORY', 'PROGRAM', 0x34d399, '#34d399', 'chip_ram');
    this.createNode('CU', 'CONTROL UNIT', 'DECODE', 0xc084fc, '#c084fc', 'chip_cu');
    this.createNode('REG', 'REGISTERS', 'R0 R1 R2', 0x38bdf8, '#38bdf8', 'chip_reg');
    this.createNode('ALU', 'ALU CORE', 'MATH/LOGIC', 0x22d3ee, '#22d3ee', 'chip_alu');
    this.createNode('BP', 'BRANCH PRED', 'STAGE 3', 0xfb7185, '#fb7185', 'chip_bp');

    // 4. Create interactive bus switches
    this.busSwitches.clear();
    for (const def of BUS_DEFS) {
      const container = this.add.container(0, 0).setDepth(8);
      const bg = this.add.graphics();
      const label = this.add
        .text(0, 0, def.label, {
          fontFamily: '"Space Mono", monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#f8fafc',
        })
        .setOrigin(0.5);
      const zone = this.add.zone(0, 0, 88, 44).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        sound.unlockAndStartBgm();
        this.sim?.routeBus(def.id);
      });
      container.add([bg, label, zone]);
      this.busSwitches.set(def.id, { container, bg, label, zone });
    }

    // 5. Central Clock Metronome Labels
    this.clockLabelText = this.add
      .text(0, 0, 'CLK', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#94a3b8',
      })
      .setOrigin(0.5)
      .setDepth(7);

    this.clockGhzText = this.add
      .text(0, 0, '1.0 GHz', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#22d3ee',
      })
      .setOrigin(0.5)
      .setDepth(7);

    // 6. Bind simulation events
    const onState = (snap: GameStateSnapshot) => {
      this.lastSnapshot = snap;
      this.refreshNodeReadouts(snap);
    };
    const onPacket = (p: { busId: BusId; label: string; overclock: boolean }) => {
      sound.play(p.busId === 'BP_PC' ? 'branch' : 'route', p.overclock ? 1.18 : 1.0);
      this.spawnPacket(p.busId, p.label, p.overclock);
    };
    const onStall = () => {
      sound.play('stall');
      this.glitchFlashAlpha = 1.0;
      this.cameras.main.shake(220, 0.0075);
      if (navigator.vibrate) {
        try {
          navigator.vibrate([25, 30, 25]);
        } catch {
          // ignore
        }
      }
    };
    const onOverclock = (payload: { active: boolean }) => {
      if (payload.active) {
        sound.play('overclock');
        for (let i = 0; i < 6; i++) {
          this.spawnOverclockStreak();
        }
      }
    };
    const onTickPulse = () => {
      sound.play('tick');
    };
    const onStageClear = () => {
      sound.play('complete');
    };

    if (this.sim) {
      this.sim.on('state', onState);
      this.sim.on('packet', onPacket);
      this.sim.on('stall', onStall);
      this.sim.on('overclock', onOverclock);
      this.sim.on('tick_pulse', onTickPulse);
      this.sim.on('stage_clear', onStageClear);
      this.lastSnapshot = this.sim.getSnapshot();
    }

    // 7. Initial responsive layout + resize handler
    this.layoutBoard(w, h);
    if (this.lastSnapshot) {
      this.refreshNodeReadouts(this.lastSnapshot);
    }

    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutBoard(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);

    // Cleanup on scene shutdown
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
      if (this.sim) {
        this.sim.off('state', onState);
        this.sim.off('packet', onPacket);
        this.sim.off('stall', onStall);
        this.sim.off('overclock', onOverclock);
        this.sim.off('tick_pulse', onTickPulse);
        this.sim.off('stage_clear', onStageClear);
      }
    });
  }

  private createNode(
    id: NodeId,
    title: string,
    subtitle: string,
    color: number,
    hex: string,
    spriteKey: string
  ): void {
    const container = this.add.container(0, 0).setDepth(5);
    const glowRing = this.add.graphics();
    const frameGfx = this.add.graphics();
    const icon = this.add.image(0, -8, spriteKey).setOrigin(0.5);

    const titleText = this.add
      .text(0, -48, title, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: hex,
        stroke: '#040814',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    const valueText = this.add
      .text(0, 44, subtitle, {
        fontFamily: '"Space Mono", monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f8fafc',
        backgroundColor: '#091326',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5);

    const hitZone = this.add.zone(0, 0, 140, 118).setInteractive({ useHandCursor: true });
    hitZone.on('pointerdown', () => {
      sound.unlockAndStartBgm();
      this.sim?.routeToNode(id);
    });

    container.add([glowRing, frameGfx, icon, titleText, valueText, hitZone]);

    this.nodes.set(id, {
      id,
      title,
      subtitle,
      color,
      hex,
      spriteKey,
      container,
      frameGfx,
      glowRing,
      icon,
      titleText,
      valueText,
      hitZone,
      x: 0,
      y: 0,
      w: 140,
      h: 118,
    });
  }

  private layoutBoard(width: number, height: number): void {
    if (!this.bgTile) return;
    this.bgTile.setSize(width, height);

    const isPortrait = height > width * 1.05;
    const compact = width < 700 || height < 460;

    // Reserve safe top & bottom margins for HUD bars (extra room for wrapped portrait HUD)
    const topSafe = isPortrait ? 124 : compact ? 64 : 78;
    const bottomSafe = isPortrait ? 168 : compact ? 114 : 114;
    const sideSafe = compact ? 14 : 36;

    const boardW = Math.max(260, width - sideSafe * 2);
    const boardH = Math.max(220, height - topSafe - bottomSafe);
    const left = sideSafe;
    const top = topSafe;

    // Node card dimensions scaled cleanly to board
    const cardW = isPortrait
      ? Phaser.Math.Clamp(boardW * 0.37, 112, 160)
      : Phaser.Math.Clamp(boardW * 0.21, 126, 188);
    const cardH = isPortrait
      ? Phaser.Math.Clamp(boardH * 0.22, 92, 126)
      : Phaser.Math.Clamp(boardH * 0.31, 92, 138);

    const iconTarget = Math.min(cardW * 0.48, cardH * 0.56);

    const coords: Record<NodeId, [number, number]> = isPortrait
      ? {
          PC: [0.24, 0.15],
          RAM: [0.76, 0.15],
          BP: [0.24, 0.49],
          CU: [0.76, 0.49],
          REG: [0.24, 0.84],
          ALU: [0.76, 0.84],
        }
      : {
          PC: [0.16, 0.21],
          RAM: [0.5, 0.21],
          CU: [0.84, 0.21],
          BP: [0.16, 0.79],
          REG: [0.5, 0.79],
          ALU: [0.84, 0.79],
        };

    this.nodes.forEach((node, id) => {
      const [nx, ny] = coords[id];
      node.x = left + boardW * nx;
      node.y = top + boardH * ny;
      node.w = cardW;
      node.h = cardH;
      node.container.setPosition(node.x, node.y);

      // Uniform aspect-preserving scale for raster chip sprite
      const texW = node.icon.width || 256;
      const texH = node.icon.height || 256;
      const scale = iconTarget / Math.max(texW, texH);
      node.icon.setScale(scale);
      node.icon.setPosition(0, -2);

      const titleSize = compact ? 11 : 13;
      const valSize = compact ? 10 : 12;
      node.titleText.setFontSize(titleSize);
      node.titleText.setPosition(0, -cardH * 0.42);
      node.valueText.setFontSize(valSize);
      node.valueText.setPosition(0, cardH * 0.41);

      node.hitZone.setSize(Math.max(cardW, 64), Math.max(cardH, 64));

      // Draw crisp architectural card backing
      node.frameGfx.clear();
      node.frameGfx.fillStyle(0x0b1528, 0.9);
      node.frameGfx.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 12);
      node.frameGfx.lineStyle(2, node.color, 0.72);
      node.frameGfx.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 12);
    });

    // Central clock metronome ring
    this.clockCenter.set(left + boardW * 0.5, top + boardH * 0.5);
    this.clockRadius = Phaser.Math.Clamp(Math.min(boardW, boardH) * 0.085, 26, 42);
    this.clockLabelText.setPosition(this.clockCenter.x, this.clockCenter.y - 9);
    this.clockGhzText.setPosition(this.clockCenter.x, this.clockCenter.y + 8);
    this.clockLabelText.setFontSize(compact ? 10 : 12);
    this.clockGhzText.setFontSize(compact ? 11 : 13);

    // Build orthogonal PCB bus paths between nodes
    this.computeBusPaths(isPortrait);
  }

  private computeBusPaths(isPortrait: boolean): void {
    this.busPaths.clear();
    const get = (id: NodeId) => this.nodes.get(id)!;

    const pc = get('PC');
    const ram = get('RAM');
    const cu = get('CU');
    const reg = get('REG');
    const alu = get('ALU');
    const bp = get('BP');

    // PC -> RAM (horizontal top-left to top-center/right)
    this.busPaths.set('PC_RAM', [
      new Phaser.Math.Vector2(pc.x + pc.w * 0.5, pc.y),
      new Phaser.Math.Vector2(ram.x - ram.w * 0.5, ram.y),
    ]);

    // RAM -> CU (horizontal in landscape, vertical on right in portrait)
    if (isPortrait) {
      this.busPaths.set('RAM_CU', [
        new Phaser.Math.Vector2(ram.x, ram.y + ram.h * 0.5),
        new Phaser.Math.Vector2(cu.x, cu.y - cu.h * 0.5),
      ]);
    } else {
      this.busPaths.set('RAM_CU', [
        new Phaser.Math.Vector2(ram.x + ram.w * 0.5, ram.y),
        new Phaser.Math.Vector2(cu.x - cu.w * 0.5, cu.y),
      ]);
    }

    // CU -> REG (background decorative trace, hidden during active play)
    this.busPaths.set('CU_REG', [
      new Phaser.Math.Vector2(cu.x, cu.y + cu.h * 0.5),
      new Phaser.Math.Vector2(reg.x, reg.y - reg.h * 0.5),
    ]);

    // REG <-> ALU (clean dual horizontal tracks in both landscape & portrait!)
    const trackOffset = Math.min(24, reg.h * 0.24);
    this.busPaths.set('REG_ALU', [
      new Phaser.Math.Vector2(reg.x + reg.w * 0.5, reg.y - trackOffset),
      new Phaser.Math.Vector2(alu.x - alu.w * 0.5, alu.y - trackOffset),
    ]);
    this.busPaths.set('ALU_REG', [
      new Phaser.Math.Vector2(alu.x - alu.w * 0.5, alu.y + trackOffset),
      new Phaser.Math.Vector2(reg.x + reg.w * 0.5, reg.y + trackOffset),
    ]);

    // ALU_FWD (Forwarding Bypass loop directly above ALU, clear of CU)
    const fwdGap = Math.max(22, Math.min(40, (alu.y - alu.h * 0.5 - (cu.y + cu.h * 0.5)) * 0.45));
    this.busPaths.set('ALU_FWD', [
      new Phaser.Math.Vector2(alu.x + alu.w * 0.22, alu.y - alu.h * 0.5),
      new Phaser.Math.Vector2(alu.x + alu.w * 0.22, alu.y - alu.h * 0.5 - fwdGap),
      new Phaser.Math.Vector2(alu.x - alu.w * 0.22, alu.y - alu.h * 0.5 - fwdGap),
      new Phaser.Math.Vector2(alu.x - alu.w * 0.22, alu.y - alu.h * 0.5),
    ]);

    // BP -> PC (clean vertical Speculation Bus straight up on the left!)
    this.busPaths.set('BP_PC', [
      new Phaser.Math.Vector2(bp.x, bp.y - bp.h * 0.5),
      new Phaser.Math.Vector2(pc.x, pc.y + pc.h * 0.5),
    ]);

    // Position bus switches at midpoint of each path
    this.busSwitches.forEach((sw, busId) => {
      const pts = this.busPaths.get(busId);
      if (!pts || pts.length < 2) return;
      const mid = this.samplePolyline(pts, 0.5);
      sw.container.setPosition(mid.x, mid.y);
    });
  }

  private refreshNodeReadouts(snap: GameStateSnapshot): void {
    const pc = this.nodes.get('PC');
    const ram = this.nodes.get('RAM');
    const cu = this.nodes.get('CU');
    const reg = this.nodes.get('REG');
    const alu = this.nodes.get('ALU');
    const bp = this.nodes.get('BP');

    if (pc) pc.valueText.setText(`ADDR ${snap.pcValue}`);
    if (ram) {
      ram.valueText.setText(snap.activeStep ? snap.activeStep.instructionLabel.slice(0, 14) : 'IDLE');
    }
    if (cu) {
      cu.valueText.setText(snap.activeStep ? `PHASE: ${snap.activeStep.phase}` : 'READY');
    }
    if (reg) {
      reg.valueText.setText(`R0:${snap.registers.R0} R1:${snap.registers.R1} R2:${snap.registers.R2}`);
    }
    if (alu) {
      alu.valueText.setText(
        snap.activeStep?.phase === 'EXECUTE' || snap.activeStep?.phase === 'HAZARD'
          ? snap.activeStep.packetLabel
          : 'MATH READY'
      );
    }
    if (bp) {
      const unlocked = snap.stage >= 3;
      bp.container.setAlpha(unlocked ? 1 : 0.42);
      bp.valueText.setText(
        !unlocked
          ? 'STAGE 3'
          : snap.activeStep?.isBranch
          ? 'PREDICT NOW!'
          : '3× PREDICTOR'
      );
    }
  }

  private spawnPacket(busId: BusId, label: string, overclock: boolean): void {
    const pts = this.busPaths.get(busId);
    if (!pts || pts.length < 2) return;

    const busDef = BUS_DEFS.find((b) => b.id === busId);
    const color = overclock ? 0xfef08a : busDef?.color ?? 0x22d3ee;

    const container = this.add.container(pts[0].x, pts[0].y).setDepth(12);
    const pillGfx = this.add.graphics();
    const txt = this.add
      .text(0, 0, label, {
        fontFamily: '"Space Mono", monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#040814',
      })
      .setOrigin(0.5);

    const pw = Math.max(66, txt.width + 16);
    const ph = 24;
    pillGfx.fillStyle(color, 1);
    pillGfx.fillRoundedRect(-pw / 2, -ph / 2, pw, ph, 10);
    pillGfx.lineStyle(2, 0xffffff, 0.9);
    pillGfx.strokeRoundedRect(-pw / 2, -ph / 2, pw, ph, 10);

    container.add([pillGfx, txt]);
    const trailGfx = this.add.graphics().setDepth(11);

    this.activePackets.push({
      points: pts,
      progress: 0,
      speed: overclock ? 2.8 : 2.1,
      color,
      container,
      trailGfx,
    });
  }

  private spawnOverclockStreak(): void {
    const keys: BusId[] = ['PC_RAM', 'RAM_CU', 'REG_ALU', 'ALU_REG', 'BP_PC'];
    const pick = keys[Math.floor(Math.random() * keys.length)];
    const pts = this.busPaths.get(pick);
    if (!pts || pts.length < 2) return;
    this.overclockStreaks.push({
      points: pts,
      progress: 0,
      speed: 2.2 + Math.random() * 1.4,
      color: Math.random() > 0.5 ? 0x22d3ee : 0xfbbf24,
    });
  }

  private samplePolyline(pts: Phaser.Math.Vector2[], t: number): Phaser.Math.Vector2 {
    if (pts.length === 1) return pts[0].clone();
    const clamped = Phaser.Math.Clamp(t, 0, 1);
    let total = 0;
    const lens: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const d = Phaser.Math.Distance.Between(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
      lens.push(d);
      total += d;
    }
    if (total <= 0.001) return pts[0].clone();
    let targetDist = clamped * total;
    for (let i = 0; i < lens.length; i++) {
      if (targetDist <= lens[i] || i === lens.length - 1) {
        const localT = lens[i] > 0 ? targetDist / lens[i] : 0;
        return new Phaser.Math.Vector2(
          Phaser.Math.Linear(pts[i].x, pts[i + 1].x, localT),
          Phaser.Math.Linear(pts[i].y, pts[i + 1].y, localT)
        );
      }
      targetDist -= lens[i];
    }
    return pts[pts.length - 1].clone();
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.animTime += dt;

    if (this.sim) {
      this.sim.update(dt);
    }

    const snap = this.lastSnapshot;
    const activeBus = snap?.screen === 'playing' ? snap.activeStep?.busId ?? null : null;
    const activeTarget = snap?.screen === 'playing' ? snap.activeStep?.target ?? null : null;
    const overclock = Boolean(snap?.overclockActive);

    // 1. Draw buses & animated flow pulses
    this.drawBuses(activeBus, overclock, snap?.stage ?? 1);

    // 2. Highlight active target chip with breathing glow ring
    this.drawNodeHighlights(activeTarget, overclock);

    // 3. Draw central Clock Metronome Ring
    this.drawClockMetronome(snap);

    // 4. Update flying data packets
    this.updatePackets(dt);

    // 5. Update Overclock Boost streaks
    this.updateOverclockStreaks(dt, overclock);

    // 6. Update Amber Glitch Flash overlay
    this.drawGlitchFlash(dt);
  }

  private drawBuses(activeBus: BusId | null, overclock: boolean, stage: number): void {
    this.busGfx.clear();
    this.pulseGfx.clear();

    const pulseWave = 0.55 + 0.45 * Math.sin(this.animTime * 6);

    for (const def of BUS_DEFS) {
      const pts = this.busPaths.get(def.id);
      if (!pts || pts.length < 2) continue;

      // Hide stage-locked specialty buses until relevant
      const hidden =
        (def.id === 'ALU_FWD' && stage < 2) ||
        (def.id === 'BP_PC' && stage < 3) ||
        def.id === 'CU_REG';

      const sw = this.busSwitches.get(def.id);
      if (sw) {
        sw.container.setVisible(!hidden);
      }
      if (hidden) continue;

      const isActive = activeBus === def.id;
      const lineColor = overclock && isActive ? 0xfef08a : def.color;

      // Outer PCB trace casing
      this.busGfx.lineStyle(isActive ? 10 : 6, 0x091326, 0.95);
      this.strokePath(this.busGfx, pts);

      // Inner glowing trace
      this.busGfx.lineStyle(isActive ? 4.5 : 2.5, lineColor, isActive ? 0.95 : 0.38);
      this.strokePath(this.busGfx, pts);

      // Ambient / active moving signal beads along the bus
      const beadCount = isActive ? 3 : 1;
      const speed = isActive ? (overclock ? 1.45 : 0.95) : 0.35;
      for (let i = 0; i < beadCount; i++) {
        const t = (this.animTime * speed + i / beadCount) % 1;
        const pos = this.samplePolyline(pts, t);
        this.pulseGfx.fillStyle(lineColor, isActive ? 0.95 : 0.35);
        this.pulseGfx.fillCircle(pos.x, pos.y, isActive ? 5 : 2.8);
      }

      // Draw switch badge
      if (sw) {
        sw.bg.clear();
        const bw = isActive ? 92 : 76;
        const bh = isActive ? 28 : 22;
        sw.bg.fillStyle(isActive ? 0x0f2544 : 0x0a1326, isActive ? 0.96 : 0.82);
        sw.bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
        sw.bg.lineStyle(isActive ? 2.5 : 1.2, lineColor, isActive ? 0.75 + 0.25 * pulseWave : 0.4);
        sw.bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
        sw.label.setColor(isActive ? '#ffffff' : '#94a3b8');
        sw.label.setFontSize(isActive ? 11 : 10);
      }
    }
  }

  private strokePath(gfx: Phaser.GameObjects.Graphics, pts: Phaser.Math.Vector2[]): void {
    gfx.beginPath();
    gfx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      gfx.lineTo(pts[i].x, pts[i].y);
    }
    gfx.strokePath();
  }

  private drawNodeHighlights(activeTarget: NodeId | null, overclock: boolean): void {
    const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 7);
    this.nodes.forEach((node) => {
      node.glowRing.clear();
      if (node.id === activeTarget) {
        const pad = 6 + pulse * 5;
        node.glowRing.lineStyle(3.5, overclock ? 0xfbbf24 : node.color, 0.5 + 0.45 * pulse);
        node.glowRing.strokeRoundedRect(
          -node.w / 2 - pad,
          -node.h / 2 - pad,
          node.w + pad * 2,
          node.h + pad * 2,
          16
        );
      }
    });
  }

  private drawClockMetronome(snap: GameStateSnapshot | null): void {
    this.clockGfx.clear();
    const cx = this.clockCenter.x;
    const cy = this.clockCenter.y;
    const r = this.clockRadius;

    // Backing disc
    this.clockGfx.fillStyle(0x091326, 0.94);
    this.clockGfx.fillCircle(cx, cy, r);

    const progress = snap?.clockProgress ?? 0;
    const isUrgent = progress > 0.72;
    const isOverclock = Boolean(snap?.overclockActive);
    const ringColor = isOverclock ? 0xfbbf24 : isUrgent ? 0xfb7185 : 0x22d3ee;

    // Track ring
    this.clockGfx.lineStyle(4, 0x1e293b, 0.9);
    this.clockGfx.strokeCircle(cx, cy, r - 3);

    // Sweeping arc showing remaining clock tick window
    if (snap?.screen === 'playing' && !snap.tutorialMode) {
      const remaining = Math.max(0.01, 1 - progress);
      this.clockGfx.lineStyle(5, ringColor, 1);
      this.clockGfx.beginPath();
      this.clockGfx.arc(
        cx,
        cy,
        r - 3,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * remaining,
        false
      );
      this.clockGfx.strokePath();
    } else {
      // Gentle idle/tutorial pulse
      const idleAlpha = 0.5 + 0.4 * Math.sin(this.animTime * 4);
      this.clockGfx.lineStyle(4, 0x34d399, idleAlpha);
      this.clockGfx.strokeCircle(cx, cy, r - 3);
    }

    this.clockLabelText.setText(
      snap?.tutorialMode ? 'GUIDE' : isOverclock ? 'BOOST!' : 'CLOCK'
    );
    this.clockLabelText.setColor(isOverclock ? '#fbbf24' : '#94a3b8');
    this.clockGhzText.setText(`${(snap?.throughputGhz ?? 1.0).toFixed(1)}GHz`);
    this.clockGhzText.setColor(isOverclock ? '#fef08a' : isUrgent ? '#fb7185' : '#22d3ee');
  }

  private updatePackets(dt: number): void {
    for (let i = this.activePackets.length - 1; i >= 0; i--) {
      const p = this.activePackets[i];
      p.progress += dt * p.speed;
      if (p.progress >= 1) {
        p.container.destroy();
        p.trailGfx.destroy();
        this.activePackets.splice(i, 1);
        continue;
      }

      const pos = this.samplePolyline(p.points, p.progress);
      p.container.setPosition(pos.x, pos.y);

      p.trailGfx.clear();
      const tailStart = Math.max(0, p.progress - 0.22);
      const steps = 6;
      for (let s = 0; s < steps; s++) {
        const tt = Phaser.Math.Linear(tailStart, p.progress, s / steps);
        const tp = this.samplePolyline(p.points, tt);
        p.trailGfx.fillStyle(p.color, (s / steps) * 0.55);
        p.trailGfx.fillCircle(tp.x, tp.y, 3 + (s / steps) * 4);
      }
    }
  }

  private updateOverclockStreaks(dt: number, overclock: boolean): void {
    this.streakGfx.clear();
    if (overclock) {
      this.overclockTimer += dt;
      if (this.overclockTimer > 0.14) {
        this.overclockTimer = 0;
        this.spawnOverclockStreak();
      }
    }

    for (let i = this.overclockStreaks.length - 1; i >= 0; i--) {
      const st = this.overclockStreaks[i];
      st.progress += dt * st.speed;
      if (st.progress >= 1.15) {
        this.overclockStreaks.splice(i, 1);
        continue;
      }
      const head = Math.min(1, st.progress);
      const tail = Math.max(0, st.progress - 0.24);
      const p1 = this.samplePolyline(st.points, tail);
      const p2 = this.samplePolyline(st.points, head);
      this.streakGfx.lineStyle(4, st.color, 0.85);
      this.streakGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
      this.streakGfx.fillStyle(0xffffff, 0.95);
      this.streakGfx.fillCircle(p2.x, p2.y, 4);
    }
  }

  private drawGlitchFlash(dt: number): void {
    this.glitchGfx.clear();
    if (this.glitchFlashAlpha <= 0) return;

    const w = this.scale.width;
    const h = this.scale.height;

    // Amber screen blink
    this.glitchGfx.fillStyle(0xf59e0b, this.glitchFlashAlpha * 0.34);
    this.glitchGfx.fillRect(0, 0, w, h);

    // Horizontal glitch scanline bands
    for (let i = 0; i < 6; i++) {
      const bandY = ((i * 137 + Math.floor(this.animTime * 900)) % Math.max(1, h));
      const bandH = 6 + (i % 3) * 8;
      this.glitchGfx.fillStyle(0xfbbf24, this.glitchFlashAlpha * 0.55);
      this.glitchGfx.fillRect(0, bandY, w, bandH);
    }

    this.glitchFlashAlpha = Math.max(0, this.glitchFlashAlpha - dt * 2.4);
  }
}
