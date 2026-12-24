import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { MISSIONS } from '../data/missions';
import { GEAR_LIST } from '../data/gear';
import { QuadcopterSim } from '../physics/QuadcopterSim';
import { FlightAudio } from '../audio/FlightAudio';
import { ProgressStore } from '../storage/ProgressStore';
import { FlightInput, MissionDef, MissionResult } from '../types';

interface WindParticle {
  x: number;
  y: number;
  len: number;
  speed: number;
  zoneIdx: number;
}

export class FlightScene extends Phaser.Scene {
  public bus = new EventEmitter();
  public sim!: QuadcopterSim;
  public audio!: FlightAudio;
  public store!: ProgressStore;

  public screenMode: 'title' | 'playing' | 'gameover' | 'complete' = 'title';
  public currentMission: MissionDef = MISSIONS[0];
  public paused = false;

  // Input states
  private keys!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    r: Phaser.Input.Keyboard.Key;
    backspace: Phaser.Input.Keyboard.Key;
    one: Phaser.Input.Keyboard.Key;
    two: Phaser.Input.Keyboard.Key;
    three: Phaser.Input.Keyboard.Key;
    four: Phaser.Input.Keyboard.Key;
  };

  public touchInput: FlightInput = {
    throttleUp: false,
    throttleDown: false,
    pitchLeft: false,
    pitchRight: false,
    hoverAssist: false,
    rewind: false,
  };

  // Visual objects
  private bgTile!: Phaser.GameObjects.TileSprite;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private windGfx!: Phaser.GameObjects.Graphics;
  private trailGfx!: Phaser.GameObjects.Graphics;
  private droneOverlayGfx!: Phaser.GameObjects.Graphics;
  private droneSprite!: Phaser.GameObjects.Image;
  private cargoSprite!: Phaser.GameObjects.Image;
  private worldGroup!: Phaser.GameObjects.Group;
  private worldLabels: Phaser.GameObjects.Text[] = [];
  private windParticles: WindParticle[] = [];
  private rotorPhase = 0;
  private hudEmitAccum = 0;
  private shownRewindLesson = false;

  constructor() {
    super('FlightScene');
  }

  public initServices(audio: FlightAudio, store: ProgressStore): void {
    this.audio = audio;
    this.store = store;
  }

  public preload(): void {
    this.load.image('hangar_bg', 'assets/backgrounds/hangar_bg.png');
    this.load.image('drone_chassis', 'assets/sprites/drone_chassis.png');
    this.load.image('cargo_pod', 'assets/sprites/cargo_pod.png');
    this.load.image('landing_pad', 'assets/sprites/landing_pad.png');
    this.load.image('obstacle_beam', 'assets/sprites/obstacle_beam.png');
  }

  public create(): void {
    this.screenMode = 'title';
    this.paused = false;

    this.sim = new QuadcopterSim(
      this.currentMission,
      this.store ? this.store.data.equippedGear : [],
      {
        onCargoPickup: () => {
          this.audio?.playPickup();
          this.bus.emit('cargo_pickup');
        },
        onCollision: (hard) => {
          this.audio?.playCollision(hard);
          if (hard) {
            this.cameras.main.shake(180, 0.007);
            this.screenMode = 'gameover';
            this.bus.emit('crashed', this.sim.state.crashReason);
            if (!this.shownRewindLesson && !this.store?.hasSeenLesson('instant_rewind')) {
              this.shownRewindLesson = true;
              this.store?.markLessonSeen('instant_rewind');
              this.bus.emit('show_briefing', 'instant_rewind');
            }
          }
        },
        onTorqueBalanced: () => {
          this.audio?.playBalanced();
          this.bus.emit('torque_balanced');
        },
        onEnterWind: () => {
          if (!this.store?.hasSeenLesson('crosswinds')) {
            this.store?.markLessonSeen('crosswinds');
            this.bus.emit('show_briefing', 'crosswinds');
          }
        },
        onMissionComplete: () => {
          this.handleMissionComplete();
        },
      }
    );

    // Parallax Hangar Backdrop (TileSprite with hardware repeat patch)
    this.bgTile = this.add
      .tileSprite(0, 0, this.scale.width, this.scale.height, 'hangar_bg')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(0)
      .setTint(0xc8dcf0);

    // Engineering Telemetry Grid Overlay
    this.gridGfx = this.add.graphics().setDepth(1);
    this.windGfx = this.add.graphics().setDepth(3);
    this.trailGfx = this.add.graphics().setDepth(5);
    this.worldGroup = this.add.group();

    // Cargo Pod Sprite
    this.cargoSprite = this.add
      .image(0, 0, 'cargo_pod')
      .setScale(0.22)
      .setDepth(6);

    // Drone Chassis Sprite (512x256 -> scale 0.24 = ~123x61px)
    this.droneSprite = this.add
      .image(this.currentMission.startX, this.currentMission.startY, 'drone_chassis')
      .setScale(0.24)
      .setDepth(7);

    // Glowing Rotor Thrust Rings, Prop Blur & Torque Vector Arrows
    this.droneOverlayGfx = this.add.graphics().setDepth(8);

    // Setup Keyboard
    if (this.input.keyboard) {
      this.keys = {
        w: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        s: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
        left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        space: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        r: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R),
        backspace: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.BACKSPACE),
        one: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
        two: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
        three: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
        four: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
      };

      this.keys.one.on('down', () => this.toggleMotor(0));
      this.keys.two.on('down', () => this.toggleMotor(1));
      this.keys.three.on('down', () => this.toggleMotor(2));
      this.keys.four.on('down', () => this.toggleMotor(3));
    }

    this.buildMissionWorld(this.currentMission);
    this.applyResponsiveLayout(this.scale.width, this.scale.height);

    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.onResize, this);
    });

    this.bus.emit('scene_ready');
  }

  private onResize(gameSize: Phaser.Structs.Size): void {
    this.applyResponsiveLayout(gameSize.width, gameSize.height);
  }

  private applyResponsiveLayout(w: number, h: number): void {
    if (!this.bgTile) return;
    this.bgTile.setSize(w, h);
    const scaleY = h / 1024;
    this.bgTile.setTileScale(scaleY, scaleY);

    const cam = this.cameras.main;
    if (cam) {
      // Fit vertical world height comfortably across desktop & portrait/landscape phones
      const targetZoom = Phaser.Math.Clamp(h / this.currentMission.worldHeight, 0.58, 1.15);
      cam.setZoom(targetZoom);
      cam.setBounds(0, 0, this.currentMission.worldWidth, this.currentMission.worldHeight);
    }
  }

  public loadMission(missionId: number, showLesson = true): void {
    const found = MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0];
    this.currentMission = found;
    this.sim.setEquippedGear(this.store ? this.store.data.equippedGear : []);
    this.sim.reset(found);
    this.screenMode = 'playing';
    this.paused = false;

    this.buildMissionWorld(found);
    this.applyResponsiveLayout(this.scale.width, this.scale.height);
    this.cameras.main.centerOn(found.startX + 120, found.startY - 60);

    this.bus.emit('mission_loaded', found, this.sim.state);

    if (showLesson && found.introLessonId) {
      this.bus.emit('show_briefing', found.introLessonId);
    }
  }

  public restartMission(): void {
    this.loadMission(this.currentMission.id, false);
  }

  public toggleMotor(index: number): void {
    if (this.screenMode !== 'playing' && this.screenMode !== 'gameover') return;
    this.audio?.playWireToggle();
    this.sim.toggleMotorDir(index);
    this.bus.emit('telemetry', this.sim.state, this.currentMission);
  }

  public triggerRewindPulse(seconds = 2.0): void {
    if (this.sim.history.length === 0) return;
    this.audio?.playRewind();
    const steps = Math.max(1, Math.round(seconds * 30));
    for (let i = 0; i < steps && this.sim.history.length > 0; i++) {
      this.sim.step(1 / 60, {
        throttleUp: false,
        throttleDown: false,
        pitchLeft: false,
        pitchRight: false,
        hoverAssist: false,
        rewind: true,
      });
    }
    this.sim.state.rewinding = false;
    if (this.screenMode === 'gameover') {
      this.screenMode = 'playing';
    }
    this.bus.emit('telemetry', this.sim.state, this.currentMission);
  }

  private buildMissionWorld(m: MissionDef): void {
    this.worldGroup.clear(true, true);
    for (const lbl of this.worldLabels) lbl.destroy();
    this.worldLabels = [];

    // Draw Blueprint Telemetry Floor & Grid
    this.gridGfx.clear();
    const floorY = m.worldHeight - 54;
    this.gridGfx.lineStyle(1, 0x38bdf8, 0.12);
    for (let gx = 0; gx <= m.worldWidth; gx += 80) {
      this.gridGfx.lineBetween(gx, 40, gx, floorY);
    }
    for (let gy = 40; gy <= floorY; gy += 80) {
      this.gridGfx.lineBetween(0, gy, m.worldWidth, gy);
    }
    // Hangar Deck Floor Plate
    this.gridGfx.fillStyle(0x0b1524, 0.92);
    this.gridGfx.fillRect(0, floorY, m.worldWidth, m.worldHeight - floorY + 20);
    this.gridGfx.lineStyle(2, 0x38bdf8, 0.55);
    this.gridGfx.lineBetween(0, floorY, m.worldWidth, floorY);

    // Start & Delivery Landing Pads
    const addPad = (pad: MissionDef['startPad'], isGoal: boolean) => {
      const sprite = this.add
        .image(pad.x, pad.y, 'landing_pad')
        .setDisplaySize(pad.width, 54)
        .setDepth(4);
      if (isGoal) {
        sprite.setTint(0xa7f3d0);
      } else {
        sprite.setTint(0xbae6fd);
      }
      this.worldGroup.add(sprite);

      const label = this.add
        .text(pad.x, pad.y + 32, pad.label, {
          fontFamily: 'Chakra Petch, sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: isGoal ? '#34d399' : '#38bdf8',
          backgroundColor: 'rgba(7,13,22,0.78)',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(5);
      this.worldLabels.push(label);
    };

    addPad(m.startPad, false);
    addPad(m.deliveryPad, true);

    // Obstacle Steel Beams
    for (const obs of m.obstacles) {
      const beam = this.add
        .image(obs.x, obs.y, 'obstacle_beam')
        .setDisplaySize(obs.w, obs.h)
        .setDepth(4);
      this.worldGroup.add(beam);

      if (obs.label) {
        const lbl = this.add
          .text(obs.x, obs.y - obs.h * 0.5 - 14, obs.label, {
            fontFamily: 'Space Mono, monospace',
            fontSize: '11px',
            color: '#fbbf24',
            backgroundColor: 'rgba(7,13,22,0.75)',
            padding: { x: 4, y: 2 },
          })
          .setOrigin(0.5)
          .setDepth(5);
        this.worldLabels.push(lbl);
      }
    }

    // Wind Zone Labels & Stream Particles
    this.windParticles = [];
    m.windZones.forEach((wz, idx) => {
      const lbl = this.add
        .text(wz.x + wz.w * 0.5, wz.y + 22, `≈ ${wz.label}`, {
          fontFamily: 'Space Mono, monospace',
          fontSize: '13px',
          color: '#7dd3fc',
          backgroundColor: 'rgba(8,24,42,0.82)',
          padding: { x: 8, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(4);
      this.worldLabels.push(lbl);

      for (let i = 0; i < 20; i++) {
        this.windParticles.push({
          x: wz.x + Math.random() * wz.w,
          y: wz.y + Math.random() * wz.h,
          len: 22 + Math.random() * 28,
          speed: 0.75 + Math.random() * 0.55,
          zoneIdx: idx,
        });
      }
    });

    // Cargo Visibility
    this.cargoSprite.setVisible(Boolean(m.cargo));
    if (m.cargo) {
      this.cargoSprite.setPosition(m.cargo.x, m.cargo.y);
    }
  }

  private handleMissionComplete(): void {
    if (this.screenMode === 'complete') return;
    this.screenMode = 'complete';
    this.audio?.playSuccess();

    const s = this.sim.state;
    const m = this.currentMission;
    let stars = 1;
    if (s.battery >= m.star2Battery && s.elapsedSec <= m.parTimeSec * 1.45) {
      stars = 2;
    }
    if (s.battery >= m.star3Battery && s.crashCount === 0) {
      stars = 3;
    }

    const prevTotal = this.store ? this.store.getTotalStars() : 0;
    this.store?.recordMissionStars(m.id, stars);
    const newTotal = this.store ? this.store.getTotalStars() : stars;

    const newlyUnlockedGear = GEAR_LIST.filter(
      (g) => g.starsRequired > prevTotal && g.starsRequired <= newTotal
    );

    const result: MissionResult = {
      missionId: m.id,
      stars,
      batteryLeft: Math.round(s.battery),
      elapsedSec: Number(s.elapsedSec.toFixed(1)),
      crashCount: s.crashCount,
      newlyUnlockedGear,
    };

    this.bus.emit('mission_complete', result);
  }

  private pollInput(): FlightInput {
    const k = this.keys;
    let analogThrottle = 0;
    let analogPitch = 0;
    let gpRewind = false;
    let gpHover = false;

    // Hardware Gamepad Support
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads[0];
    if (gp) {
      if (Math.abs(gp.axes[1]) > 0.14) analogThrottle = -gp.axes[1];
      const stickX = Math.abs(gp.axes[2] ?? 0) > 0.14 ? gp.axes[2] : gp.axes[0];
      if (Math.abs(stickX) > 0.14) analogPitch = stickX;
      gpRewind = Boolean(gp.buttons[2]?.pressed || gp.buttons[4]?.pressed);
      gpHover = Boolean(gp.buttons[0]?.pressed);
    }

    return {
      throttleUp: Boolean(k?.w.isDown || k?.up.isDown || this.touchInput.throttleUp),
      throttleDown: Boolean(k?.s.isDown || k?.down.isDown || this.touchInput.throttleDown),
      pitchLeft: Boolean(k?.a.isDown || k?.left.isDown || this.touchInput.pitchLeft),
      pitchRight: Boolean(k?.d.isDown || k?.right.isDown || this.touchInput.pitchRight),
      hoverAssist: Boolean(k?.space.isDown || this.touchInput.hoverAssist || gpHover),
      rewind: Boolean(k?.r.isDown || k?.backspace.isDown || this.touchInput.rewind || gpRewind),
      analogThrottle,
      analogPitch,
    };
  }

  public stepSimulation(dt: number): void {
    if (this.screenMode === 'title') {
      // Gentle live animated hover demo behind the title overlay
      const t = this.time.now * 0.002;
      this.sim.state.x = this.currentMission.startX + 160 + Math.sin(t * 0.6) * 85;
      this.sim.state.y = this.currentMission.startY - 120 + Math.sin(t * 1.4) * 18;
      this.sim.state.pitch = Math.cos(t * 0.6) * 0.14;
      this.sim.state.motorThrottles = [0.55, 0.55, 0.58, 0.58];
      this.cameras.main.centerOn(this.sim.state.x, this.sim.state.y + 20);
      this.renderWorldVisuals(dt);
      return;
    }

    if (this.paused) {
      this.audio?.updateTelemetrySound(0, 0, false);
      this.renderWorldVisuals(dt);
      return;
    }

    const input = this.pollInput();
    if (input.rewind && this.sim.history.length > 0) {
      this.audio?.playRewind();
      if (this.screenMode === 'gameover') {
        this.screenMode = 'playing';
        this.bus.emit('recovered_rewind');
      }
    }

    this.sim.step(dt, input);

    const s = this.sim.state;
    const avgT = (s.motorThrottles[0] + s.motorThrottles[1] + s.motorThrottles[2] + s.motorThrottles[3]) * 0.25;
    const windMag = Math.hypot(s.windX, s.windY);
    this.audio?.updateTelemetrySound(avgT, windMag, this.screenMode === 'playing' && !s.crashed);

    // Smooth camera follow
    const cam = this.cameras.main;
    const targetX = s.x + s.vx * 0.22;
    const targetY = s.y - 24;
    cam.scrollX += (targetX - cam.width * 0.5 - cam.scrollX) * Math.min(1, dt * 5.5);
    cam.scrollY += (targetY - cam.height * 0.5 - cam.scrollY) * Math.min(1, dt * 4.5);

    this.renderWorldVisuals(dt);

    // Emit HUD telemetry at ~20 Hz
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.bus.emit('telemetry', s, this.currentMission);
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  private renderWorldVisuals(dt: number): void {
    const s = this.sim.state;
    const m = this.currentMission;

    // Parallax background scroll
    this.bgTile.tilePositionX = this.cameras.main.scrollX * 0.28;

    // Update Drone Sprite
    // When yaw spinning (unbalanced torque), subtly compress scaleX with cos(yawAngle) to show 2.5D spin!
    const yawSquash = s.torqueBalanced ? 1 : 0.72 + 0.28 * Math.cos(s.yawAngle);
    this.droneSprite.setPosition(s.x, s.y);
    this.droneSprite.setRotation(s.pitch);
    this.droneSprite.setScale(0.24 * yawSquash, 0.24);

    // Update Cargo Sprite
    if (m.cargo) {
      this.cargoSprite.setVisible(true);
      this.cargoSprite.setPosition(s.cargoX, s.cargoY);
      this.cargoSprite.setRotation(s.hasCargo ? s.pitch * 0.65 : 0);
    } else {
      this.cargoSprite.setVisible(false);
    }

    // Draw Crosswind Zones & Animated Streamlines
    this.windGfx.clear();
    m.windZones.forEach((wz, idx) => {
      this.windGfx.fillStyle(0x0ea5e9, 0.09);
      this.windGfx.fillRect(wz.x, wz.y, wz.w, wz.h);
      this.windGfx.lineStyle(1.5, 0x38bdf8, 0.35);
      this.windGfx.strokeRect(wz.x, wz.y, wz.w, wz.h);

      const dirLen = Math.hypot(wz.forceX, wz.forceY) || 1;
      const nx = wz.forceX / dirLen;
      const ny = wz.forceY / dirLen;

      this.windGfx.lineStyle(2, 0x7dd3fc, 0.55);
      for (const p of this.windParticles) {
        if (p.zoneIdx !== idx) continue;
        p.x += wz.forceX * 1.45 * p.speed * dt;
        p.y += wz.forceY * 1.45 * p.speed * dt;

        if (p.x < wz.x) p.x += wz.w;
        if (p.x > wz.x + wz.w) p.x -= wz.w;
        if (p.y < wz.y) p.y += wz.h;
        if (p.y > wz.y + wz.h) p.y -= wz.h;

        this.windGfx.lineBetween(p.x, p.y, p.x - nx * p.len, p.y - ny * p.len);
      }
    });

    // Draw Flight Path / Rewind Ghost Trail
    this.trailGfx.clear();
    if (this.sim.history.length > 2) {
      const color = s.rewinding ? 0xfbbf24 : 0x38bdf8;
      this.trailGfx.lineStyle(s.rewinding ? 3 : 2, color, s.rewinding ? 0.8 : 0.32);
      this.trailGfx.beginPath();
      const stride = 2;
      for (let i = 0; i < this.sim.history.length; i += stride) {
        const pt = this.sim.history[i];
        if (i === 0) this.trailGfx.moveTo(pt.x, pt.y);
        else this.trailGfx.lineTo(pt.x, pt.y);
      }
      this.trailGfx.strokePath();
    }

    // Draw Glowing Rotor-Thrust Rings, Spinning Blades, Thrust & Torque Vectors
    this.droneOverlayGfx.clear();
    this.rotorPhase += dt * (18 + s.collective * 32);

    const cosP = Math.cos(s.pitch);
    const sinP = Math.sin(s.pitch);
    const armX = 41 * yawSquash;
    const armY = -7;

    const toWorld = (lx: number, ly: number) => ({
      x: s.x + lx * cosP - ly * sinP,
      y: s.y + lx * sinP + ly * cosP,
    });

    const rearPos = toWorld(-armX, armY);
    const frontPos = toWorld(armX, armY);
    const rearT = (s.motorThrottles[2] + s.motorThrottles[3]) * 0.5;
    const frontT = (s.motorThrottles[0] + s.motorThrottles[1]) * 0.5;

    const drawRotor = (pos: { x: number; y: number }, throttle: number, isCwDominant: boolean) => {
      const ringColor = isCwDominant ? 0x38bdf8 : 0xfbbf24;
      const rx = 20 + throttle * 11;
      const ry = 5 + throttle * 3.5;

      // Glowing thrust halo ring
      this.droneOverlayGfx.fillStyle(ringColor, 0.14 + throttle * 0.25);
      this.droneOverlayGfx.fillEllipse(pos.x, pos.y, rx * 2, ry * 2);
      this.droneOverlayGfx.lineStyle(2, ringColor, 0.55 + throttle * 0.45);
      this.droneOverlayGfx.strokeEllipse(pos.x, pos.y, rx * 2, ry * 2);

      // Spinning blade streak
      const bladeSpan = Math.sin(this.rotorPhase) * rx;
      this.droneOverlayGfx.lineStyle(2, 0xe0f2fe, 0.85);
      this.droneOverlayGfx.lineBetween(
        pos.x - bladeSpan * cosP,
        pos.y - bladeSpan * sinP,
        pos.x + bladeSpan * cosP,
        pos.y + bladeSpan * sinP
      );

      // Upward thrust vector arrow
      const arrowLen = 12 + throttle * 42;
      const tipX = pos.x + sinP * arrowLen;
      const tipY = pos.y - cosP * arrowLen;
      this.droneOverlayGfx.lineStyle(2.5, 0x34d399, 0.75);
      this.droneOverlayGfx.lineBetween(pos.x, pos.y, tipX, tipY);
      this.droneOverlayGfx.fillStyle(0x34d399, 0.9);
      this.droneOverlayGfx.fillCircle(tipX, tipY, 3);
    };

    drawRotor(rearPos, rearT, s.motorDirs[2] + s.motorDirs[3] >= 0);
    drawRotor(frontPos, frontT, s.motorDirs[0] + s.motorDirs[1] >= 0);

    // Unbalanced Torque Warning Ring around Drone
    if (!s.torqueBalanced && s.collective > 0.15) {
      this.droneOverlayGfx.lineStyle(2.5, 0xfb7185, 0.85);
      this.droneOverlayGfx.strokeCircle(s.x, s.y, 56 + Math.sin(this.time.now * 0.012) * 5);
    }

    // Delivery Pad Beacon Guide when holding cargo
    if (s.hasCargo && !s.cargoDelivered && this.screenMode === 'playing') {
      const pad = m.deliveryPad;
      const pulse = 0.4 + 0.4 * Math.sin(this.time.now * 0.006);
      this.droneOverlayGfx.lineStyle(2, 0x34d399, pulse);
      this.droneOverlayGfx.strokeRect(pad.x - pad.width * 0.45, pad.y - 68, pad.width * 0.9, 54);
    }

    // Landing progress ring
    if (s.landedTimer > 0.02 && !s.cargoDelivered) {
      const pct = Math.min(1, s.landedTimer / 0.4);
      this.droneOverlayGfx.lineStyle(4, 0x34d399, 0.95);
      this.droneOverlayGfx.beginPath();
      this.droneOverlayGfx.arc(
        s.x,
        s.y,
        52,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * pct,
        false
      );
      this.droneOverlayGfx.strokePath();
    }
  }
}
