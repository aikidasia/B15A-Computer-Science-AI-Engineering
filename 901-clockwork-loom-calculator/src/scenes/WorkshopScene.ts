import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { MachineState, StageConfig } from '../types';
import { WorkshopAudio } from '../audio';

interface CarryPinVisual {
  container: Phaser.GameObjects.Container;
  pinion: Phaser.GameObjects.Image;
  pawl: Phaser.GameObjects.Graphics;
  badgeBg: Phaser.GameObjects.Arc;
  badgeText: Phaser.GameObjects.Text;
  kickTimer: number;
}

interface DigitWheelVisual {
  gear: Phaser.GameObjects.Image;
  digitText: Phaser.GameObjects.Text;
  currentValue: number;
  targetAngle: number;
}

export class WorkshopScene extends Phaser.Scene {
  public eventsBus!: EventEmitter;
  public audio!: WorkshopAudio;

  private bgImage!: Phaser.GameObjects.Image;
  private machineContainer!: Phaser.GameObjects.Container;
  private chassisGraphics!: Phaser.GameObjects.Graphics;

  private wheels: DigitWheelVisual[] = []; // [hundreds, tens, units]
  private carryPins: CarryPinVisual[] = []; // [tens->hundreds, units->tens]
  private diffContainer!: Phaser.GameObjects.Container;
  private diffGear!: Phaser.GameObjects.Image;
  private diffDigitText!: Phaser.GameObjects.Text;

  private steppedDrum!: Phaser.GameObjects.Image;
  private drumSlider!: Phaser.GameObjects.Graphics;
  private leftPinion!: Phaser.GameObjects.Image;
  private rightPinion!: Phaser.GameObjects.Image;

  private crankContainer!: Phaser.GameObjects.Container;
  private crankArm!: Phaser.GameObjects.Image;
  private crankHintText!: Phaser.GameObjects.Text;
  private isDraggingCrank = false;
  private lastDragAngle = 0;
  private dragAccumulatedRad = 0;
  private lastRatchetBucket = 0;

  private loomGraphics!: Phaser.GameObjects.Graphics;
  private loomLabels: Phaser.GameObjects.Text[] = [];
  private ripGraphics!: Phaser.GameObjects.Graphics;
  private ripAlertText!: Phaser.GameObjects.Text;
  private ripZone!: Phaser.GameObjects.Zone;
  private isStitching = false;
  private lastStitchY = 0;

  private sealSprite!: Phaser.GameObjects.Image;
  private sparkGraphics!: Phaser.GameObjects.Graphics;
  private sparks: Array<{ x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: number; size: number }> = [];

  private idleAngle = 0;
  private crankAnimProgress = 0;
  private crankAnimActive = false;
  private drumOffsetX = 0;
  private cardSlideOffset = 0;
  private ripPulse = 0;

  private currentMachine: MachineState | null = null;
  private currentStage: StageConfig | null = null;
  private playingActive = false;

  constructor() {
    super({ key: 'WorkshopScene' });
  }

  public init(data?: { bus?: EventEmitter; audio?: WorkshopAudio }): void {
    if (data?.bus) this.eventsBus = data.bus;
    if (data?.audio) this.audio = data.audio;
    this.wheels = [];
    this.carryPins = [];
    this.loomLabels = [];
    this.sparks = [];
    this.isDraggingCrank = false;
    this.isStitching = false;
    this.crankAnimActive = false;
    this.crankAnimProgress = 0;
    this.idleAngle = 0;
    this.ripPulse = 0;
  }

  public preload(): void {
    this.load.image('workshop_parchment', 'assets/backgrounds/workshop_parchment.png');
    this.load.image('brass_gear_large', 'assets/sprites/brass_gear_large.png');
    this.load.image('brass_gear_small', 'assets/sprites/brass_gear_small.png');
    this.load.image('stepped_drum', 'assets/sprites/stepped_drum.png');
    this.load.image('hand_crank', 'assets/sprites/hand_crank.png');
    this.load.image('gold_wax_seal', 'assets/sprites/gold_wax_seal.png');
  }

  public create(): void {
    this.bgImage = this.add.image(0, 0, 'workshop_parchment').setOrigin(0.5, 0.5);

    this.machineContainer = this.add.container(0, 0);

    // 1. Chassis & schematic drafting plate
    this.chassisGraphics = this.add.graphics();
    this.machineContainer.add(this.chassisGraphics);
    this.drawChassisPlate();

    // 2. Three Digit Wheels (Hundreds, Tens, Units)
    const wheelConfigs = [
      { x: -175, y: -98, label: 'HUNDREDS' },
      { x: -25, y: -98, label: 'TENS' },
      { x: 125, y: -98, label: 'UNITS' }
    ];

    for (const cfg of wheelConfigs) {
      const gear = this.add.image(cfg.x, cfg.y, 'brass_gear_large').setDisplaySize(132, 132);
      this.machineContainer.add(gear);

      const frame = this.add.graphics();
      frame.fillStyle(0x2a1f16, 0.96);
      frame.lineStyle(3, 0xe0b354, 1);
      frame.fillRoundedRect(cfg.x - 28, cfg.y - 34, 56, 68, 8);
      frame.strokeRoundedRect(cfg.x - 28, cfg.y - 34, 56, 68, 8);
      // Inner brass window groove
      frame.lineStyle(1.5, 0x6f4c19, 1);
      frame.strokeRoundedRect(cfg.x - 23, cfg.y - 29, 46, 58, 5);
      this.machineContainer.add(frame);

      const digitText = this.add.text(cfg.x, cfg.y, '0', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '40px',
        color: '#f8e3a8',
        fontStyle: 'bold'
      }).setOrigin(0.5, 0.5);
      this.machineContainer.add(digitText);

      const lbl = this.add.text(cfg.x, cfg.y + 76, cfg.label, {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#4a3520',
        fontStyle: 'bold'
      }).setOrigin(0.5, 0.5);
      this.machineContainer.add(lbl);

      this.wheels.push({ gear, digitText, currentValue: 0, targetAngle: 0 });
    }

    // 3. Copper Carry-Pins between wheels
    const carryPositions = [
      { x: -100, y: -98 }, // Tens -> Hundreds
      { x: 50, y: -98 }    // Units -> Tens
    ];
    for (const pos of carryPositions) {
      const cCont = this.add.container(pos.x, pos.y);
      const pinion = this.add.image(0, 0, 'brass_gear_small').setDisplaySize(46, 46);
      const pawl = this.add.graphics();
      this.drawCarryPawl(pawl, false);
      const badgeBg = this.add.circle(0, -34, 14, 0xc46835, 0.95).setStrokeStyle(2, 0xf7d982);
      const badgeText = this.add.text(0, -34, '+1', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#fff8e7',
        fontStyle: 'bold'
      }).setOrigin(0.5, 0.5);
      badgeBg.setAlpha(0.28);
      badgeText.setAlpha(0.35);

      cCont.add([pinion, pawl, badgeBg, badgeText]);
      this.machineContainer.add(cCont);
      this.carryPins.push({ container: cCont, pinion, pawl, badgeBg, badgeText, kickTimer: 0 });
    }

    // 4. Difference Register (D1) dial (shown for Stages 3-4)
    this.diffContainer = this.add.container(244, -98);
    this.diffGear = this.add.image(0, 0, 'brass_gear_small').setDisplaySize(86, 86);
    const diffBg = this.add.graphics();
    diffBg.fillStyle(0x2a1f16, 0.95);
    diffBg.lineStyle(2.5, 0xc46835, 1);
    diffBg.fillCircle(0, 0, 26);
    diffBg.strokeCircle(0, 0, 26);
    this.diffDigitText = this.add.text(0, 0, '1', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '24px',
      color: '#ffcf87',
      fontStyle: 'bold'
    }).setOrigin(0.5, 0.5);
    const diffLbl = this.add.text(0, 56, 'GAP D1', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '11px',
      color: '#8c421a',
      fontStyle: 'bold'
    }).setOrigin(0.5, 0.5);
    this.diffContainer.add([this.diffGear, diffBg, this.diffDigitText, diffLbl]);
    this.diffContainer.setVisible(false);
    this.machineContainer.add(this.diffContainer);

    // 5. Stepped Drum Gear & Transfer Pinions
    this.leftPinion = this.add.image(-208, 24, 'brass_gear_small').setDisplaySize(66, 66);
    this.rightPinion = this.add.image(118, 24, 'brass_gear_small').setDisplaySize(66, 66);
    this.steppedDrum = this.add.image(-45, 24, 'stepped_drum').setDisplaySize(256, 122);
    this.drumSlider = this.add.graphics();

    const drumCaption = this.add.text(-45, 92, 'STEPPED DRUM GEAR (1–9 TEETH)', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '11px',
      color: '#5e4934',
      fontStyle: 'bold'
    }).setOrigin(0.5, 0.5);

    this.machineContainer.add([this.leftPinion, this.rightPinion, this.steppedDrum, this.drumSlider, drumCaption]);
    this.drawDrumSlider(0);

    // 6. Interactive Brass Hand-Crank
    this.crankContainer = this.add.container(234, 34);
    const crankDial = this.add.graphics();
    crankDial.fillStyle(0xe8d7b5, 0.9);
    crankDial.lineStyle(3, 0x6f4c19, 1);
    crankDial.fillCircle(0, 0, 54);
    crankDial.strokeCircle(0, 0, 54);
    crankDial.lineStyle(2, 0xc46835, 0.65);
    crankDial.beginPath();
    crankDial.arc(0, 0, 42, -Math.PI * 0.75, Math.PI * 0.45, false);
    crankDial.strokePath();

    this.crankArm = this.add.image(0, 0, 'hand_crank').setOrigin(0.5, 0.84).setDisplaySize(54, 108);
    this.crankHintText = this.add.text(0, 68, 'DRAG / TAP', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '11px',
      color: '#6f4c19',
      fontStyle: 'bold'
    }).setOrigin(0.5, 0.5);

    const crankHit = this.add.zone(0, 0, 132, 146).setInteractive({ useHandCursor: true });
    crankHit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.playingActive) return;
      this.audio.unlockAndStartBgm();
      if (this.currentMachine?.rip.active) {
        this.audio.playError();
        return;
      }
      if (!this.currentMachine?.card.loaded || this.currentMachine.isCranking || this.currentMachine.stageComplete) {
        this.audio.playError();
        return;
      }
      this.isDraggingCrank = true;
      const worldPt = this.getCrankWorldPos();
      this.lastDragAngle = Math.atan2(pointer.y - worldPt.y, pointer.x - worldPt.x);
      this.dragAccumulatedRad = 0;
      this.lastRatchetBucket = 0;
    });

    this.crankContainer.add([crankDial, this.crankArm, this.crankHintText, crankHit]);
    this.machineContainer.add(this.crankContainer);

    // 7. Punch-Card Loom Reader Strip
    this.loomGraphics = this.add.graphics();
    this.machineContainer.add(this.loomGraphics);

    const cellNames = ['8', '4', '2', '1', 'ADD', 'LOOP'];
    for (let i = 0; i < cellNames.length; i++) {
      const cx = -215 + i * 62;
      const lbl = this.add.text(cx, 174, cellNames[i], {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#4a3520',
        fontStyle: 'bold'
      }).setOrigin(0.5, 0.5);
      this.loomLabels.push(lbl);
      this.machineContainer.add(lbl);
    }

    // 8. Paper Rip & Stitch-Mending Overlay
    this.ripGraphics = this.add.graphics();
    this.ripAlertText = this.add.text(-60, 108, 'TEAR! DRAG ACROSS TO STITCH', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '12px',
      color: '#ffffff',
      backgroundColor: '#a82c2c',
      padding: { x: 8, y: 3 },
      fontStyle: 'bold'
    }).setOrigin(0.5, 0.5).setVisible(false);

    this.ripZone = this.add.zone(-60, 148, 220, 96).setInteractive({ useHandCursor: true });
    this.ripZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.currentMachine?.rip.active) return;
      this.audio.unlockAndStartBgm();
      this.isStitching = true;
      this.lastStitchY = pointer.y;
      // Accessible tap progress as well as smooth drag stitching
      this.eventsBus.emit('rip:stitch', 0.28);
      this.spawnSparks(-60, 148, 0xf7d982, 6);
    });

    this.machineContainer.add([this.ripGraphics, this.ripAlertText, this.ripZone]);

    // 9. Spark particles & Gold Wax Seal
    this.sparkGraphics = this.add.graphics();
    this.machineContainer.add(this.sparkGraphics);

    this.sealSprite = this.add.image(0, 0, 'gold_wax_seal').setDisplaySize(190, 190).setVisible(false);
    this.machineContainer.add(this.sealSprite);

    // Global pointer move / up for crank dragging & rip stitching
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isDraggingCrank && pointer.isDown) {
        const worldPt = this.getCrankWorldPos();
        const angle = Math.atan2(pointer.y - worldPt.y, pointer.x - worldPt.x);
        let delta = angle - this.lastDragAngle;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;
        this.lastDragAngle = angle;

        // Forward clockwise rotation (positive delta)
        const step = Math.abs(delta);
        this.dragAccumulatedRad += step;
        this.crankArm.rotation += delta;
        this.steppedDrum.y = 28 + Math.sin(this.dragAccumulatedRad * 4) * 2;
        this.leftPinion.rotation += delta * 1.3;
        this.rightPinion.rotation -= delta * 1.3;

        const bucket = Math.floor(this.dragAccumulatedRad / 0.55);
        if (bucket > this.lastRatchetBucket) {
          this.lastRatchetBucket = bucket;
          this.audio.playRatchet();
        }

        if (this.dragAccumulatedRad >= Math.PI * 1.15) {
          this.isDraggingCrank = false;
          this.dragAccumulatedRad = 0;
          this.eventsBus.emit('machine:request-crank');
        }
      }

      if (this.isStitching && pointer.isDown && this.currentMachine?.rip.active) {
        const dy = Math.abs(pointer.y - this.lastStitchY);
        if (dy > 6) {
          this.lastStitchY = pointer.y;
          this.eventsBus.emit('rip:stitch', Math.min(0.24, dy / 110));
          this.spawnSparks(-60 + (Math.random() - 0.5) * 28, 125 + Math.random() * 44, 0xffd166, 4);
        }
      }
    });

    this.input.on('pointerup', () => {
      if (this.isDraggingCrank) {
        this.isDraggingCrank = false;
        // If player tapped the crank (small movement), trigger a full animated crank!
        if (this.dragAccumulatedRad < 0.35) {
          this.eventsBus.emit('machine:request-crank');
        }
        this.dragAccumulatedRad = 0;
      }
      this.isStitching = false;
    });

    // WebGL context loss safety
    this.game.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.layoutScene(this.scale.width, this.scale.height);
    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
    });

    this.drawLoomStrip();
    this.eventsBus.emit('scene:ready');
  }

  public setPlayingActive(active: boolean): void {
    this.playingActive = active;
  }

  public syncState(machine: MachineState, stage: StageConfig): void {
    this.currentMachine = machine;
    this.currentStage = stage;

    // Update digits
    const clampedY = Math.max(0, Math.min(999, Math.floor(machine.valueY)));
    const h = Math.floor(clampedY / 100) % 10;
    const t = Math.floor(clampedY / 10) % 10;
    const u = clampedY % 10;
    const digits = [h, t, u];

    for (let i = 0; i < 3; i++) {
      if (this.wheels[i]) {
        this.wheels[i].currentValue = digits[i];
        this.wheels[i].digitText.setText(String(digits[i]));
      }
    }

    if (this.diffContainer) {
      this.diffContainer.setVisible(stage.useDiffRegister);
      this.diffDigitText.setText(String(machine.valueD1));
    }

    if (this.loomLabels.length >= 6) {
      this.loomLabels[4].setText(stage.addPinLabel);
    }

    const opVal = this.getCardOperandValue();
    this.drawDrumSlider(machine.card.loaded ? opVal : 0);
    this.drawLoomStrip();
    this.drawRipOverlay();
  }

  public playCrankAnimation(unitsCarried: boolean, tensCarried: boolean): void {
    this.crankAnimActive = true;
    this.crankAnimProgress = 0;
    this.audio.playGearClank();

    if (unitsCarried && this.carryPins[1]) {
      this.triggerCarryPinVisual(this.carryPins[1], 50, -98);
    }
    if (tensCarried && this.carryPins[0]) {
      this.triggerCarryPinVisual(this.carryPins[0], -100, -98);
    }
  }

  public playSealAnimation(): void {
    if (!this.sealSprite) return;
    this.sealSprite.setVisible(true);
    this.sealSprite.setScale(1.8);
    this.sealSprite.setAlpha(0);
    this.sealSprite.setRotation(-0.28);

    this.tweens.add({
      targets: this.sealSprite,
      scaleX: 0.38,
      scaleY: 0.38,
      alpha: 1,
      rotation: 0,
      duration: 380,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.cameras.main.shake(140, 0.004);
        this.spawnSparks(0, 0, 0xf7d982, 26);
        this.spawnSparks(0, 0, 0xc46835, 14);
      }
    });
  }

  public hideSeal(): void {
    if (this.sealSprite) {
      this.sealSprite.setVisible(false);
    }
  }

  public stepSimulation(dt: number): void {
    const safeDt = Math.min(0.05, Math.max(0, dt));

    // Gentle idle animation on title screen or waiting
    if (!this.playingActive) {
      this.idleAngle += safeDt * 0.45;
      for (let i = 0; i < this.wheels.length; i++) {
        this.wheels[i].gear.rotation = this.idleAngle * (i % 2 === 0 ? 1 : -1);
      }
      this.leftPinion.rotation = -this.idleAngle * 1.4;
      this.rightPinion.rotation = this.idleAngle * 1.4;
      this.crankArm.rotation = Math.sin(this.idleAngle * 1.5) * 0.35;
      return;
    }

    // Active crank cycle animation
    if (this.crankAnimActive) {
      this.crankAnimProgress += safeDt / 0.52;
      const p = Math.min(1, this.crankAnimProgress);
      const speed = Math.sin(p * Math.PI) * safeDt * 12;

      this.crankArm.rotation += safeDt * Math.PI * 3.85;
      this.leftPinion.rotation += speed * 1.2;
      this.rightPinion.rotation -= speed * 1.2;
      this.wheels[2].gear.rotation += speed;
      this.wheels[1].gear.rotation -= speed * 0.35;
      this.wheels[0].gear.rotation += speed * 0.15;
      if (this.diffContainer.visible) {
        this.diffGear.rotation -= speed * 0.85;
      }

      this.drumOffsetX = Math.sin(p * Math.PI * 6) * 2.5;
      this.steppedDrum.x = -45 + this.drumOffsetX;
      this.cardSlideOffset = Math.sin(p * Math.PI) * 14;
      this.drawLoomStrip();

      if (p >= 1) {
        this.crankAnimActive = false;
        this.steppedDrum.x = -45;
        this.cardSlideOffset = 0;
        this.drawLoomStrip();
      }
    }

    // Update carry pin kick animations
    for (const cp of this.carryPins) {
      if (cp.kickTimer > 0) {
        cp.kickTimer = Math.max(0, cp.kickTimer - safeDt);
        const t = cp.kickTimer / 0.85;
        cp.pinion.rotation += safeDt * 9 * t;
        cp.pawl.rotation = -Math.sin(t * Math.PI) * 0.55;
        cp.badgeBg.setAlpha(0.3 + 0.7 * t);
        cp.badgeText.setAlpha(0.35 + 0.65 * t);
        cp.badgeBg.setScale(1 + 0.25 * Math.sin(t * Math.PI));
        if (cp.kickTimer === 0) {
          this.drawCarryPawl(cp.pawl, false);
          cp.badgeBg.setScale(1);
        }
      }
    }

    // Update rip pulse & timer visual
    if (this.currentMachine?.rip.active) {
      this.ripPulse += safeDt * 6;
      this.drawRipOverlay();
    }

    // Update brass sparks
    this.updateSparks(safeDt);
  }

  public update(_time: number, delta: number): void {
    this.stepSimulation(delta / 1000);
  }

  private triggerCarryPinVisual(cp: CarryPinVisual, x: number, y: number): void {
    cp.kickTimer = 0.85;
    this.drawCarryPawl(cp.pawl, true);
    this.audio.playCarryPin();
    this.spawnSparks(x, y, 0xffd166, 12);
    this.spawnSparks(x, y, 0xc46835, 6);
  }

  private drawCarryPawl(g: Phaser.GameObjects.Graphics, lit: boolean): void {
    g.clear();
    g.fillStyle(lit ? 0xffd166 : 0xc46835, 1);
    g.lineStyle(2, 0x3b2614, 1);
    g.fillRoundedRect(-6, -24, 12, 30, 5);
    g.strokeRoundedRect(-6, -24, 12, 30, 5);
    g.fillStyle(0x2a1f16, 1);
    g.fillCircle(0, 0, 3.5);
  }

  private drawChassisPlate(): void {
    const g = this.chassisGraphics;
    g.clear();

    // Main schematic backdrop card inside the desk
    g.fillStyle(0xf8efdc, 0.84);
    g.lineStyle(3, 0x6f4c19, 0.9);
    g.fillRoundedRect(-306, -196, 612, 404, 16);
    g.strokeRoundedRect(-306, -196, 612, 404, 16);

    // Inner brass hairline border
    g.lineStyle(1.5, 0xc99a45, 0.75);
    g.strokeRoundedRect(-298, -188, 596, 388, 12);

    // Subtle schematic guide lines connecting Drum -> Wheels and Loom -> Drum
    g.lineStyle(1.5, 0x8c6a38, 0.45);
    g.strokeLineShape(new Phaser.Geom.Line(-45, 96, -45, 114));
    g.strokeLineShape(new Phaser.Geom.Line(-45, -24, 125, -24));
    g.strokeLineShape(new Phaser.Geom.Line(125, -24, 125, -34));

    // Corner brass rivets
    const rivets = [
      [-290, -180], [290, -180], [-290, 192], [290, 192]
    ];
    for (const [rx, ry] of rivets) {
      g.fillStyle(0xb8873b, 1);
      g.lineStyle(1.5, 0x4a3212, 1);
      g.fillCircle(rx, ry, 5);
      g.strokeCircle(rx, ry, 5);
    }
  }

  private drawDrumSlider(operandValue: number): void {
    const g = this.drumSlider;
    g.clear();
    if (operandValue <= 0) return;

    const clamped = Math.min(9, Math.max(1, operandValue));
    const frac = (clamped - 1) / 8;
    const xPos = -126 + frac * 162;

    g.fillStyle(0xc46835, 0.95);
    g.lineStyle(2, 0x2a1f16, 1);
    g.fillTriangle(xPos, -18, xPos - 7, -30, xPos + 7, -30);
    g.strokeTriangle(xPos, -18, xPos - 7, -30, xPos + 7, -30);
  }

  private drawLoomStrip(): void {
    const g = this.loomGraphics;
    if (!g) return;
    g.clear();

    const loaded = this.currentMachine?.card.loaded ?? false;
    const bits = this.currentMachine?.card.bits ?? [false, false, false, false];
    const addOp = this.currentMachine?.card.addOp ?? false;
    const loopOp = this.currentMachine?.card.loopOp ?? false;

    // Brass roller frame
    g.fillStyle(0x6f4c19, 1);
    g.lineStyle(2, 0x2a1f16, 1);
    g.fillRoundedRect(-276, 114, 16, 74, 6);
    g.strokeRoundedRect(-276, 114, 16, 74, 6);
    g.fillRoundedRect(142, 114, 16, 74, 6);
    g.strokeRoundedRect(142, 114, 16, 74, 6);

    // Paper punch card strip
    const stripX = -260 + this.cardSlideOffset * 0.25;
    g.fillStyle(loaded ? 0xf3e2bc : 0xe5d7ba, loaded ? 1 : 0.65);
    g.lineStyle(2, loaded ? 0x8c6a38 : 0xa8926d, 1);
    g.fillRoundedRect(stripX, 118, 402, 66, 4);
    g.strokeRoundedRect(stripX, 118, 402, 66, 4);

    // 6 binary holes: [8, 4, 2, 1, ADD, LOOP]
    const states = [bits[3], bits[2], bits[1], bits[0], addOp, loopOp];
    for (let i = 0; i < 6; i++) {
      const cx = -215 + i * 62;
      const cy = 148;
      const isHole = states[i];

      // Hole or solid paper
      if (isHole) {
        g.fillStyle(0x23180f, 1);
        g.lineStyle(2, loaded ? 0xe0b354 : 0x8c6a38, 1);
        g.fillCircle(cx, cy, 12);
        g.strokeCircle(cx, cy, 12);
      } else {
        g.lineStyle(1.5, 0xa18455, 0.7);
        g.strokeCircle(cx, cy, 11);
      }

      // Sensing pin above each cell
      const pinDrop = loaded && isHole ? 16 : 0;
      g.fillStyle(loaded && isHole ? 0xf7d982 : 0x9b7a48, 1);
      g.lineStyle(1.5, 0x2a1f16, 1);
      g.fillRoundedRect(cx - 4, 102 + pinDrop, 8, 22, 3);
      g.strokeRoundedRect(cx - 4, 102 + pinDrop, 8, 22, 3);
    }
  }

  private drawRipOverlay(): void {
    const g = this.ripGraphics;
    if (!g) return;
    g.clear();

    const rip = this.currentMachine?.rip;
    if (!rip || !rip.active) {
      this.ripAlertText.setVisible(false);
      return;
    }

    this.ripAlertText.setVisible(true);
    const pulseAlpha = 0.65 + 0.35 * Math.sin(this.ripPulse);

    // Glowing red warning box around tear
    g.fillStyle(0xa82c2c, 0.18 * pulseAlpha);
    g.lineStyle(2.5, 0xd63636, pulseAlpha);
    g.fillRoundedRect(-105, 116, 90, 70, 8);
    g.strokeRoundedRect(-105, 116, 90, 70, 8);

    // Jagged paper tear line at x = -60
    const tearPts = [
      [-60, 118], [-66, 130], [-54, 142], [-65, 156], [-55, 168], [-60, 184]
    ];
    g.lineStyle(4, 0x2a1f16, 0.95);
    g.beginPath();
    g.moveTo(tearPts[0][0], tearPts[0][1]);
    for (let i = 1; i < tearPts.length; i++) {
      g.lineTo(tearPts[i][0], tearPts[i][1]);
    }
    g.strokePath();

    g.lineStyle(2, 0xff6b6b, pulseAlpha);
    g.strokePath();

    // Draw golden cross-stitches proportional to rip.progress
    const totalStitches = 5;
    const completed = Math.floor(rip.progress * totalStitches);
    for (let i = 0; i < totalStitches; i++) {
      const sy = 126 + i * 12;
      if (i < completed) {
        g.lineStyle(3, 0xf7d982, 1);
        g.strokeLineShape(new Phaser.Geom.Line(-72, sy - 4, -48, sy + 4));
        g.strokeLineShape(new Phaser.Geom.Line(-72, sy + 4, -48, sy - 4));
      } else {
        g.fillStyle(0xffd166, pulseAlpha);
        g.fillCircle(-60, sy, 3.5);
      }
    }

    // Countdown bar under the strip
    const ratio = Math.max(0, Math.min(1, rip.timeRemaining / rip.maxTime));
    g.fillStyle(0x2a1f16, 0.85);
    g.fillRoundedRect(-130, 188, 140, 10, 5);
    g.fillStyle(ratio > 0.35 ? 0xf7d982 : 0xe63946, 1);
    g.fillRoundedRect(-128, 190, Math.max(4, 136 * ratio), 6, 3);
  }

  private spawnSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 115;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        color,
        size: 2.5 + Math.random() * 2.5
      });
    }
  }

  private updateSparks(dt: number): void {
    const g = this.sparkGraphics;
    if (!g) return;
    g.clear();
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 190 * dt;
      const alpha = Math.max(0, s.life / s.maxLife);
      g.fillStyle(s.color, alpha);
      g.fillCircle(s.x, s.y, s.size * alpha);
    }
  }

  private getCardOperandValue(): number {
    if (!this.currentMachine) return 0;
    const b = this.currentMachine.card.bits;
    return (b[0] ? 1 : 0) + (b[1] ? 2 : 0) + (b[2] ? 4 : 0) + (b[3] ? 8 : 0);
  }

  private getCrankWorldPos(): { x: number; y: number } {
    return {
      x: this.machineContainer.x + this.crankContainer.x * this.machineContainer.scaleX,
      y: this.machineContainer.y + this.crankContainer.y * this.machineContainer.scaleY
    };
  }

  private layoutScene(width: number, height: number): void {
    if (!this.bgImage || !this.machineContainer) return;

    // Cover background cleanly
    const bgScale = Math.max(width / 2048, height / 1024);
    this.bgImage.setPosition(width / 2, height / 2).setScale(bgScale);

    const isPortrait = width < height || width <= 720;
    const isShortLandscape = !isPortrait && height <= 460;

    let availLeft: number;
    let availTop: number;
    let availRight: number;
    let availBottom: number;

    if (isPortrait) {
      availLeft = 10;
      availTop = 104;
      availRight = width - 10;
      availBottom = height * 0.52;
    } else if (isShortLandscape) {
      const panelW = Math.min(340, width * 0.43);
      availLeft = 10;
      availTop = 74;
      availRight = width - panelW - 14;
      availBottom = height - 8;
    } else {
      const panelW = Math.min(384, width * 0.39);
      availLeft = 16;
      availTop = 106;
      availRight = width - panelW - 18;
      availBottom = height - 16;
    }

    const availW = Math.max(220, availRight - availLeft);
    const availH = Math.max(160, availBottom - availTop);

    const scale = Math.min(availW / 630, availH / 420);
    const centerX = availLeft + availW / 2;
    const centerY = availTop + availH / 2;

    this.machineContainer.setPosition(centerX, centerY).setScale(scale);
  }
}
