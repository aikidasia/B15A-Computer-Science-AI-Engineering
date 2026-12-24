import Phaser from 'phaser';
import { LabAudio } from '../audio/labAudio';
import { ThermoSim } from '../sim/thermoSim';
import { ThermoState } from '../types';

interface BubbleParticle {
  u: number;       // 0..1 position along loop
  offset: number;  // lateral offset in pipe
  size: number;
  wobblePhase: number;
}

interface SteamPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: number;
}

interface WeatherDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

interface LayoutRect {
  w: number;
  h: number;
  cx: number;
  cy: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  pipeW: number;
  compScale: number;
  dockX: number;
  dockY: number;
}

interface SpiritState {
  sprite: Phaser.GameObjects.Sprite;
  bubbleBg: Phaser.GameObjects.Graphics;
  bubbleText: Phaser.GameObjects.Text;
  visible: boolean;
  timer: number;
  bobPhase: number;
  baseX: number;
  baseY: number;
  message: string;
}

export class LabScene extends Phaser.Scene {
  private sim!: ThermoSim;
  private audio!: LabAudio;
  private isPlaying = false;
  private isPaused = false;

  private bgImage!: Phaser.GameObjects.Image;
  private zoneGfx!: Phaser.GameObjects.Graphics;
  private pipeGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private highlightGfx!: Phaser.GameObjects.Graphics;

  private evapSprite!: Phaser.GameObjects.Image;
  private compSprite!: Phaser.GameObjects.Image;
  private condSprite!: Phaser.GameObjects.Image;
  private valveSprite!: Phaser.GameObjects.Image;
  private torchSprite!: Phaser.GameObjects.Image;

  private labelIndoorZone!: Phaser.GameObjects.Text;
  private labelOutdoorZone!: Phaser.GameObjects.Text;
  private labelEvap!: Phaser.GameObjects.Text;
  private labelComp!: Phaser.GameObjects.Text;
  private labelCond!: Phaser.GameObjects.Text;
  private labelValve!: Phaser.GameObjects.Text;
  private labelDock!: Phaser.GameObjects.Text;

  private frostSpirit!: SpiritState;
  private steamSpirit!: SpiritState;

  private bubbles: BubbleParticle[] = [];
  private steamPuffs: SteamPuff[] = [];
  private weatherDrops: WeatherDrop[] = [];

  private layout: LayoutRect = {
    w: 1280,
    h: 720,
    cx: 640,
    cy: 360,
    left: 300,
    right: 980,
    top: 180,
    bottom: 520,
    pipeW: 22,
    compScale: 0.45,
    dockX: 160,
    dockY: 510,
  };

  private evapFanAngle = 0;
  private condFanAngle = 0;
  private timeAcc = 0;
  private highlightTarget: string | null = null;

  private draggingTorch = false;
  private defrostToggleArmed = false;
  private pointerX = 0;
  private pointerY = 0;
  private spiritCooldown = 2.0;

  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'LabScene' });
  }

  public bindSystems(sim: ThermoSim, audio: LabAudio): void {
    this.sim = sim;
    this.audio = audio;
  }

  public setPlaying(playing: boolean): void {
    this.isPlaying = playing;
    if (!playing) {
      this.draggingTorch = false;
      this.defrostToggleArmed = false;
    }
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  public setHighlight(target: string | null): void {
    this.highlightTarget = target;
  }

  public setDefrostArmed(armed: boolean): void {
    this.defrostToggleArmed = armed;
    if (!armed) {
      this.draggingTorch = false;
    }
  }

  public preload(): void {
    this.load.image('bg_blueprint', 'assets/backgrounds/lab_blueprint.png');
    this.load.image('evaporator', 'assets/sprites/evaporator.png');
    this.load.image('compressor', 'assets/sprites/compressor.png');
    this.load.image('condenser', 'assets/sprites/condenser.png');
    this.load.image('expansion_valve', 'assets/sprites/expansion_valve.png');
    this.load.image('blowtorch', 'assets/sprites/blowtorch.png');
    this.load.spritesheet('frost_spirit', 'assets/sprites/frost_spirit_4x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('steam_spirit', 'assets/sprites/steam_spirit_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
  }

  public create(): void {
    // Reset per-scene run flags safely
    this.draggingTorch = false;
    this.defrostToggleArmed = false;
    this.steamPuffs = [];

    // Background
    this.bgImage = this.add.image(0, 0, 'bg_blueprint').setOrigin(0.5, 0.5).setDepth(0);

    // Graphics layers
    this.zoneGfx = this.add.graphics().setDepth(1);
    this.pipeGfx = this.add.graphics().setDepth(2);
    this.highlightGfx = this.add.graphics().setDepth(3);

    // 4 Core HVAC Equipment Sprites
    this.evapSprite = this.add.image(0, 0, 'evaporator').setDepth(4);
    this.compSprite = this.add.image(0, 0, 'compressor').setDepth(4);
    this.condSprite = this.add.image(0, 0, 'condenser').setDepth(4);
    this.valveSprite = this.add.image(0, 0, 'expansion_valve').setDepth(4);

    // FX layer above equipment (fan blades, ice crystals, blowtorch flame, steam puffs)
    this.fxGfx = this.add.graphics().setDepth(5);

    // Draggable Portable Defrost Heater
    this.torchSprite = this.add.image(0, 0, 'blowtorch').setDepth(8).setInteractive({ useHandCursor: true });

    // Diegetic Schematic Labels
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'ChakraPetch, system-ui, sans-serif',
      fontSize: '14px',
      color: '#edf6ff',
      backgroundColor: 'rgba(9, 20, 36, 0.82)',
      padding: { x: 8, y: 4 },
      align: 'center',
    };
    const zoneStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'ChakraPetch, system-ui, sans-serif',
      fontSize: '13px',
      color: '#8ad8ff',
      align: 'center',
    };

    this.labelIndoorZone = this.add.text(0, 0, 'INDOOR ROOM (COLD SIDE)', zoneStyle).setOrigin(0.5).setDepth(6);
    this.labelOutdoorZone = this.add
      .text(0, 0, 'OUTDOOR AIR (HOT SIDE)', { ...zoneStyle, color: '#ffab8f' })
      .setOrigin(0.5)
      .setDepth(6);

    this.labelEvap = this.add.text(0, 0, 'EVAPORATOR', labelStyle).setOrigin(0.5).setDepth(6);
    this.labelComp = this.add.text(0, 0, 'COMPRESSOR', labelStyle).setOrigin(0.5).setDepth(6);
    this.labelCond = this.add.text(0, 0, 'CONDENSER', labelStyle).setOrigin(0.5).setDepth(6);
    this.labelValve = this.add.text(0, 0, 'EXPANSION VALVE', labelStyle).setOrigin(0.5).setDepth(6);
    this.labelDock = this.add
      .text(0, 0, 'DEFROST HEATER\n(Drag onto Ice)', {
        fontFamily: 'ChakraPetch, system-ui, sans-serif',
        fontSize: '12px',
        color: '#ffd089',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(6);

    // Cute Frost & Steam Sprite Spirits
    this.frostSpirit = this.createSpirit('frost_spirit', 0.3);
    this.steamSpirit = this.createSpirit('steam_spirit', 0.16);

    // Initialize phase-change bubbles along the loop
    this.bubbles = [];
    for (let i = 0; i < 64; i++) {
      this.bubbles.push({
        u: i / 64,
        offset: (Math.random() - 0.5) * 0.52,
        size: 3 + Math.random() * 3.5,
        wobblePhase: Math.random() * Math.PI * 2,
      });
    }

    // Initialize weather particles
    this.weatherDrops = [];
    for (let i = 0; i < 28; i++) {
      this.weatherDrops.push({
        x: Math.random(),
        y: Math.random(),
        vx: -15 - Math.random() * 25,
        vy: 30 + Math.random() * 60,
        size: 2 + Math.random() * 3,
        alpha: 0.25 + Math.random() * 0.45,
      });
    }

    // Input handling for portable defrost heater drag & sweep
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.isPlaying || this.isPaused) return;
      this.pointerX = pointer.x;
      this.pointerY = pointer.y;
      const distDock = Phaser.Math.Distance.Between(pointer.x, pointer.y, this.torchSprite.x, this.torchSprite.y);
      if (distDock < 68 || this.defrostToggleArmed) {
        this.draggingTorch = true;
        this.audio?.playSfx('click', { volume: 0.4 });
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.pointerX = pointer.x;
      this.pointerY = pointer.y;
      if (this.defrostToggleArmed && pointer.isDown) {
        this.draggingTorch = true;
      }
    });

    this.input.on('pointerup', () => {
      this.draggingTorch = false;
    });

    // Listen for sim events to trigger cute spirits
    if (this.sim) {
      this.sim.on('frostWarning', () => {
        this.popSpirit(this.frostSpirit, 1, 'Brrr! Too cold!\nDrag the heater!', 4.5);
        this.audio?.playSfx('pop');
      });
      this.sim.on('overheatWarning', () => {
        this.popSpirit(this.steamSpirit, 2, 'Whoa, too hot!\nBoost Outdoor Fan!', 4.5);
        this.audio?.playSfx('pop');
      });
      this.sim.on('defrostComplete', () => {
        this.popSpirit(this.frostSpirit, 3, 'Ahh! Much better!\nCoils are clear!', 3.6);
        this.audio?.playSfx('chime', { volume: 0.5 });
      });
      this.sim.on('waveChanged', (_wave: unknown, num: number) => {
        this.audio?.playSfx('wave');
        this.popSpirit(this.steamSpirit, 0, `Wave ${num} started!\nCheck outdoor temp!`, 4.0);
      });
    }

    // Responsive layout
    this.applyLayout(this.scale.width, this.scale.height);
    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
    });
  }

  private createSpirit(key: string, baseScale: number): SpiritState {
    const sprite = this.add.sprite(0, 0, key, 0).setDepth(9).setScale(baseScale).setVisible(false);
    const bubbleBg = this.add.graphics().setDepth(9).setVisible(false);
    const bubbleText = this.add
      .text(0, 0, '', {
        fontFamily: 'VarelaRound, system-ui, sans-serif',
        fontSize: '12px',
        color: '#0b1627',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setVisible(false);

    return {
      sprite,
      bubbleBg,
      bubbleText,
      visible: false,
      timer: 0,
      bobPhase: Math.random() * Math.PI * 2,
      baseX: 0,
      baseY: 0,
      message: '',
    };
  }

  public popSpirit(spirit: SpiritState, frame: number, message: string, duration = 4.0): void {
    spirit.sprite.setFrame(frame);
    spirit.sprite.setVisible(true);
    spirit.bubbleBg.setVisible(true);
    spirit.bubbleText.setVisible(true).setText(message);
    spirit.visible = true;
    spirit.timer = duration;
    spirit.message = message;

    const targetScale = spirit === this.frostSpirit ? this.layout.compScale * 0.65 : this.layout.compScale * 0.34;
    spirit.sprite.setScale(targetScale * 0.3);
    this.tweens.add({
      targets: spirit.sprite,
      scaleX: targetScale,
      scaleY: targetScale,
      duration: 280,
      ease: 'Back.easeOut',
    });
  }

  private applyLayout(w: number, h: number): void {
    const isPortrait = h > w * 1.05;
    const isShort = h < 460;

    const topPad = isPortrait ? 136 : isShort ? 56 : 86;
    const botPad = isPortrait ? 186 : isShort ? 72 : 106;
    const sidePad = Math.max(24, w * 0.06);

    const safeW = Math.max(220, w - sidePad * 2);
    const safeH = Math.max(160, h - topPad - botPad);

    const loopW = Math.min(safeW * (isPortrait ? 0.78 : 0.68), safeH * 1.75);
    const loopH = Math.min(safeH * (isPortrait ? 0.64 : 0.68), loopW * 0.72);

    const cx = w * 0.5;
    const cy = topPad + safeH * 0.5;

    const left = cx - loopW * 0.5;
    const right = cx + loopW * 0.5;
    const top = cy - loopH * 0.5;
    const bottom = cy + loopH * 0.5;

    const minDim = Math.min(loopW, loopH);
    const compScale = Phaser.Math.Clamp(minDim / 520, 0.24, 0.54);
    const pipeW = Phaser.Math.Clamp(minDim * 0.072, 13, 26);

    const dockX = isPortrait ? left + 22 : Math.max(66, left - Math.min(110, safeW * 0.14));
    const dockY = isPortrait ? bottom + Math.min(88, safeH * 0.21) : bottom - 12;

    this.layout = { w, h, cx, cy, left, right, top, bottom, pipeW, compScale, dockX, dockY };

    // Cover background
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    // Position 4 components
    this.evapSprite.setPosition(left, cy).setScale(compScale);
    this.compSprite.setPosition(cx, top).setScale(compScale * 0.96);
    this.condSprite.setPosition(right, cy).setScale(compScale);
    this.valveSprite.setPosition(cx, bottom).setScale(compScale * 0.92);

    // Torch dock
    if (!this.draggingTorch) {
      this.torchSprite.setPosition(dockX, dockY);
    }
    this.torchSprite.setScale(compScale * 0.72);
    this.labelDock.setPosition(dockX, dockY + 86 * compScale + 18);
    this.labelDock.setVisible(!isShort);

    // Labels
    const fontSize = isShort || isPortrait ? '11px' : '13px';
    this.labelEvap.setFontSize(fontSize);
    this.labelComp.setFontSize(fontSize);
    this.labelCond.setFontSize(fontSize);
    this.labelValve.setFontSize(fontSize);

    const isNarrow = w < 520;
    this.labelIndoorZone.setText(isNarrow ? 'INDOOR (COLD)' : 'INDOOR ROOM (COLD SIDE)');
    this.labelOutdoorZone.setText(isNarrow ? 'OUTDOOR (HOT)' : 'OUTDOOR AIR (HOT SIDE)');
    const zoneY = top - Math.max(isNarrow ? 90 : 28, compScale * 88);
    this.labelIndoorZone.setPosition(isNarrow ? left + 36 : cx - loopW * 0.36, zoneY);
    this.labelOutdoorZone.setPosition(isNarrow ? right - 36 : cx + loopW * 0.36, zoneY);
    this.labelIndoorZone.setVisible(!isShort);
    this.labelOutdoorZone.setVisible(!isShort);

    const spriteHalf = 128 * compScale;
    this.labelEvap.setPosition(left, cy + spriteHalf + 18);
    this.labelComp.setPosition(cx, top - spriteHalf * 0.85 - 16);
    this.labelCond.setPosition(right, cy + spriteHalf + 18);
    this.labelValve.setPosition(cx, bottom + spriteHalf * 0.58 + 18);

    // Spirit anchor positions
    this.frostSpirit.baseX = left + spriteHalf * 0.95;
    this.frostSpirit.baseY = cy - spriteHalf * 0.65;
    this.steamSpirit.baseX = right - spriteHalf * 0.95;
    this.steamSpirit.baseY = top + spriteHalf * 0.55;
  }

  /**
   * Sample a point (x, y) and tangent angle along the clockwise closed-loop pipe rectangle.
   * u = 0.00 -> bottom-left corner going UP through Evaporator (u=0.125) to top-left (u=0.25)
   * u = 0.25 -> top-left going RIGHT through Compressor (u=0.375) to top-right (u=0.50)
   * u = 0.50 -> top-right going DOWN through Condenser (u=0.625) to bottom-right (u=0.75)
   * u = 0.75 -> bottom-right going LEFT through Expansion Valve (u=0.875) to bottom-left (u=1.00)
   */
  private sampleLoop(uRaw: number): { x: number; y: number; nx: number; ny: number } {
    const u = ((uRaw % 1) + 1) % 1;
    const { left, right, top, bottom } = this.layout;
    if (u < 0.25) {
      const t = u / 0.25;
      return { x: left, y: Phaser.Math.Linear(bottom, top, t), nx: 1, ny: 0 };
    } else if (u < 0.5) {
      const t = (u - 0.25) / 0.25;
      return { x: Phaser.Math.Linear(left, right, t), y: top, nx: 0, ny: 1 };
    } else if (u < 0.75) {
      const t = (u - 0.5) / 0.25;
      return { x: right, y: Phaser.Math.Linear(top, bottom, t), nx: -1, ny: 0 };
    } else {
      const t = (u - 0.75) / 0.25;
      return { x: Phaser.Math.Linear(right, left, t), y: bottom, nx: 0, ny: -1 };
    }
  }

  private getSegmentColor(u: number, s: ThermoState): number {
    // Smooth thermal color around the loop based on phase & temperature
    const coldDeep = Phaser.Display.Color.ValueToColor(0x1b7bff);
    const coldCyan = Phaser.Display.Color.ValueToColor(0x3ce5ff);
    const hotRed = Phaser.Display.Color.ValueToColor(s.overheatLevel > 40 ? 0xff2c38 : 0xff523b);
    const warmAmber = Phaser.Display.Color.ValueToColor(0xff9e38);

    if (u < 0.25) {
      // Evaporator: deep cold blue -> lighter cyan vapor
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(coldDeep, coldCyan, 100, (u / 0.25) * 100);
      return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
    } else if (u < 0.375) {
      // Suction into compressor
      return 0x3ce5ff;
    } else if (u < 0.625) {
      // Compressor discharge into Condenser: hot high-pressure gas
      const t = (u - 0.375) / 0.25;
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(hotRed, warmAmber, 100, t * 40);
      return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
    } else if (u < 0.875) {
      // Condenser outlet to Expansion Valve: warm liquid
      const t = (u - 0.625) / 0.25;
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(warmAmber, coldCyan, 100, t * 18);
      return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
    } else {
      // Expansion valve outlet: flashing icy cold mist!
      return 0x1b7bff;
    }
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.timeAcc += dt;

    if (!this.sim) return;
    const s = this.sim.state;

    // Spin fan angles proportional to fan sliders
    this.evapFanAngle += dt * (2.5 + (s.controls.evapFan / 100) * 14);
    this.condFanAngle += dt * (2.5 + (s.controls.condFan / 100) * 14);

    // Move phase-change bubbles around the loop
    const bubbleSpeed = 0.08 + s.flowRate * 0.14;
    for (const b of this.bubbles) {
      b.u = (b.u + bubbleSpeed * dt) % 1;
    }

    // Compressor vibration when under high pressure / overheat
    const vibAmp = s.overheatLevel > 25 ? 1.5 + (s.overheatLevel / 100) * 3.0 : s.controls.compressorPressure > 80 ? 0.8 : 0;
    this.compSprite.setPosition(
      this.layout.cx + (Math.random() - 0.5) * vibAmp,
      this.layout.top + (Math.random() - 0.5) * vibAmp
    );

    // Handle Defrost Heater dragging & melting
    this.updateDefrostHeater(dt, s);

    // Update spirits
    this.updateSpirit(this.frostSpirit, dt);
    this.updateSpirit(this.steamSpirit, dt);

    // Occasional cheerful spirit cameo when COP >= 3.5!
    if (this.isPlaying && !this.isPaused) {
      this.spiritCooldown -= dt;
      if (this.spiritCooldown <= 0 && s.cop >= 3.5 && s.frostLevel < 15 && s.overheatLevel < 20) {
        this.spiritCooldown = 14;
        if (Math.random() < 0.5) {
          this.popSpirit(this.frostSpirit, 0, `COP ${s.cop.toFixed(1)}!\nSuper chill!`, 3.2);
        } else {
          this.popSpirit(this.steamSpirit, 0, `${Math.round(s.cop * 100)}% efficiency!\nAwesome tuning!`, 3.2);
        }
        this.audio?.playSfx('pop', { volume: 0.45 });
      }
    }

    // Update steam puffs & weather drops
    this.updateParticles(dt, s);

    // Update live component telemetry labels
    this.labelEvap.setText(`EVAPORATOR • ${s.evapTempC.toFixed(1)}°C`);
    this.labelComp.setText(`COMPRESSOR • ${s.highPressureBar.toFixed(1)} bar`);
    this.labelCond.setText(`CONDENSER • ${s.condTempC.toFixed(1)}°C`);
    this.labelValve.setText(`EXPANSION VALVE • ${Math.round(s.controls.valveOpening)}%`);

    // Redraw dynamic graphics
    this.drawZonesAndWeather(s);
    this.drawPipesAndBubbles(s);
    this.drawHighlightRing();
    this.drawFx(s);
  }

  private updateDefrostHeater(dt: number, s: ThermoState): void {
    const { left, top, bottom, dockX, dockY, compScale } = this.layout;
    if (this.draggingTorch && this.isPlaying && !this.isPaused) {
      this.torchSprite.setPosition(
        Phaser.Math.Linear(this.torchSprite.x, this.pointerX, 0.35),
        Phaser.Math.Linear(this.torchSprite.y, this.pointerY, 0.35)
      );
      // Nozzle tip is slightly to the right of torch center
      const nozzleX = this.torchSprite.x + 76 * compScale;
      const nozzleY = this.torchSprite.y - 10 * compScale;

      const sweepRadius = this.sim.hasUpgrade('turbo_defrost') ? 76 : 54;
      let meltedAny = false;
      for (let i = 0; i < 4; i++) {
        const segY = Phaser.Math.Linear(top + 28, bottom - 28, (i + 0.5) / 4);
        const dist = Phaser.Math.Distance.Between(nozzleX, nozzleY, left, segY);
        if (dist < sweepRadius) {
          const melted = this.sim.applyDefrost(i, dt);
          if (melted > 0) {
            meltedAny = true;
            // Spawn sizzling steam puffs!
            if (Math.random() < 0.55) {
              this.steamPuffs.push({
                x: left + (Math.random() - 0.5) * 26,
                y: segY + (Math.random() - 0.5) * 24,
                vx: (Math.random() - 0.5) * 35,
                vy: -35 - Math.random() * 45,
                life: 0,
                maxLife: 0.65 + Math.random() * 0.35,
                radius: 6 + Math.random() * 8,
                color: 0xe8f8ff,
              });
            }
          }
        }
      }
      if (meltedAny) {
        this.audio?.playSfx('sizzle', { volume: 0.45, minGapMs: 190 });
      }
    } else {
      this.torchSprite.setPosition(
        Phaser.Math.Linear(this.torchSprite.x, dockX, 0.16),
        Phaser.Math.Linear(this.torchSprite.y, dockY, 0.16)
      );
    }
  }

  private updateSpirit(sp: SpiritState, dt: number): void {
    if (!sp.visible) return;
    sp.timer -= dt;
    sp.bobPhase += dt * 4.5;
    if (sp.timer <= 0) {
      sp.visible = false;
      sp.sprite.setVisible(false);
      sp.bubbleBg.setVisible(false);
      sp.bubbleText.setVisible(false);
      return;
    }

    const bobY = Math.sin(sp.bobPhase) * 5;
    const x = sp.baseX;
    const y = sp.baseY + bobY;
    sp.sprite.setPosition(x, y);

    const bw = Math.max(108, sp.bubbleText.width + 18);
    const bh = sp.bubbleText.height + 12;
    const bx = x;
    const by = y - 54 * this.layout.compScale - bh * 0.5 - 10;

    sp.bubbleText.setPosition(bx, by);
    sp.bubbleBg.clear();
    sp.bubbleBg.fillStyle(0xffffff, 0.95);
    sp.bubbleBg.lineStyle(2, 0x102542, 1);
    sp.bubbleBg.fillRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 10);
    sp.bubbleBg.strokeRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 10);
  }

  private updateParticles(dt: number, s: ThermoState): void {
    for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
      const p = this.steamPuffs[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life >= p.maxLife) {
        this.steamPuffs.splice(i, 1);
      }
    }

    const { w, h } = this.layout;
    for (const d of this.weatherDrops) {
      const speedMult = s.weatherKind === 'storm' ? 2.4 : s.weatherKind === 'frost' ? 0.65 : 1.0;
      d.x += (d.vx * speedMult * dt) / Math.max(300, w);
      d.y += (d.vy * speedMult * dt) / Math.max(300, h);
      if (d.y > 1) {
        d.y = 0;
        d.x = Math.random();
      }
      if (d.x < 0) d.x += 1;
      if (d.x > 1) d.x -= 1;
    }
  }

  private drawZonesAndWeather(s: ThermoState): void {
    const g = this.zoneGfx;
    g.clear();
    const { w, h, cx } = this.layout;

    // Subtle Indoor (left) cool tint & Outdoor (right) weather tint
    g.fillStyle(0x1b66c9, 0.08);
    g.fillRect(0, 0, cx, h);

    const outTint =
      s.weatherKind === 'heatwave'
        ? 0xff5a36
        : s.weatherKind === 'sunny'
        ? 0xff9e38
        : s.weatherKind === 'frost' || s.weatherKind === 'chilly'
        ? 0x4bc8ff
        : 0x5c85b8;
    g.fillStyle(outTint, 0.08);
    g.fillRect(cx, 0, w - cx, h);

    // Subtle architectural thermal wall divider down the center
    g.lineStyle(2, 0x7cb8e8, 0.22);
    for (let y = 20; y < h - 20; y += 16) {
      g.beginPath();
      g.moveTo(cx, y);
      g.lineTo(cx, y + 8);
      g.strokePath();
    }

    // Outdoor weather particles on right half
    for (const d of this.weatherDrops) {
      const px = cx + 16 + d.x * (w - cx - 24);
      const py = d.y * h;
      if (s.weatherKind === 'frost' || s.weatherKind === 'chilly') {
        g.fillStyle(0xcff4ff, d.alpha);
        g.fillCircle(px, py, d.size * 0.9);
      } else if (s.weatherKind === 'storm') {
        g.lineStyle(1.5, 0x8ad8ff, d.alpha);
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px - 6, py + 14);
        g.strokePath();
      } else if (s.weatherKind === 'heatwave' || s.weatherKind === 'sunny') {
        g.fillStyle(0xffbe55, d.alpha * 0.6);
        g.fillCircle(px, py, d.size * 1.1);
      }
    }
  }

  private drawPipesAndBubbles(s: ThermoState): void {
    const g = this.pipeGfx;
    g.clear();
    const { left, right, top, bottom, pipeW } = this.layout;
    const cornerR = 18;

    // 1. Outer dark metallic pipe shell
    g.lineStyle(pipeW + 8, 0x091322, 0.95);
    g.strokeRoundedRect(left, top, right - left, bottom - top, cornerR);

    g.lineStyle(pipeW + 4, 0x3b5878, 0.85);
    g.strokeRoundedRect(left, top, right - left, bottom - top, cornerR);

    // 2. Segmented inner thermal fluid color
    const segs = 36;
    for (let i = 0; i < segs; i++) {
      const u0 = i / segs;
      const u1 = (i + 1) / segs;
      const p0 = this.sampleLoop(u0);
      const p1 = this.sampleLoop(u1);
      const col = this.getSegmentColor((u0 + u1) * 0.5, s);
      g.lineStyle(pipeW - 3, col, 0.92);
      g.beginPath();
      g.moveTo(p0.x, p0.y);
      g.lineTo(p1.x, p1.y);
      g.strokePath();
    }

    // 3. Subtle specular highlight
    g.lineStyle(2.5, 0xffffff, 0.22);
    g.strokeRoundedRect(left, top, right - left, bottom - top, cornerR);

    // 4. Phase-change bubbles & liquid droplets!
    for (const b of this.bubbles) {
      const p = this.sampleLoop(b.u);
      const lat = b.offset * (pipeW * 0.55) + Math.sin(this.timeAcc * 4 + b.wobblePhase) * 1.5;
      const bx = p.x + p.nx * lat;
      const by = p.y + p.ny * lat;

      if (b.u < 0.25) {
        // Evaporator: liquid droplets boiling into hollow vapor bubbles!
        const boilRatio = b.u / 0.25;
        if (boilRatio < 0.4) {
          g.fillStyle(0xbef2ff, 0.9);
          g.fillCircle(bx, by, b.size * 0.72);
        } else {
          g.lineStyle(1.6, 0xe8fbff, 0.95);
          g.strokeCircle(bx, by, b.size * (0.85 + boilRatio * 0.45));
        }
      } else if (b.u < 0.625) {
        // Hot high-pressure vapor rings
        g.lineStyle(1.6, 0xfff0d4, 0.85);
        g.strokeCircle(bx, by, b.size * 1.05);
      } else if (b.u < 0.875) {
        // Condenser -> Valve: condensing into dense warm liquid droplets
        g.fillStyle(0xffe1a6, 0.92);
        g.fillCircle(bx, by, b.size * 0.75);
      } else {
        // Expansion Valve outlet: flashing cold mist spray!
        g.fillStyle(0x9be9ff, 0.95);
        g.fillCircle(bx, by, b.size * 0.55);
      }
    }
  }

  private drawHighlightRing(): void {
    const g = this.highlightGfx;
    g.clear();
    if (!this.highlightTarget) return;

    const pulse = 0.55 + 0.45 * Math.sin(this.timeAcc * 5.5);
    const { left, right, top, bottom, cx, cy, dockX, dockY, compScale } = this.layout;
    g.lineStyle(4, 0x38d9ff, 0.45 + pulse * 0.5);

    const r = 74 * compScale + pulse * 8;
    if (this.highlightTarget === 'evaporator' || this.highlightTarget === 'all') {
      g.strokeCircle(left, cy, r);
    }
    if (this.highlightTarget === 'compressor' || this.highlightTarget === 'all') {
      g.strokeCircle(cx, top, r);
    }
    if (this.highlightTarget === 'condenser' || this.highlightTarget === 'all') {
      g.strokeCircle(right, cy, r);
    }
    if (this.highlightTarget === 'valve' || this.highlightTarget === 'all') {
      g.strokeCircle(cx, bottom, r * 0.85);
    }
    if (this.highlightTarget === 'defrost') {
      g.lineStyle(4, 0xffbe3d, 0.55 + pulse * 0.45);
      g.strokeCircle(dockX, dockY, 54 * compScale + pulse * 6);
    }
  }

  private drawFx(s: ThermoState): void {
    const g = this.fxGfx;
    g.clear();
    const { left, right, top, bottom, cy, compScale, dockX, dockY } = this.layout;

    // 1. Rotating translucent fan blade overlays on Evaporator & Condenser
    this.drawFanBlades(g, left, cy, 42 * compScale, this.evapFanAngle, 0x7ce8ff);
    this.drawFanBlades(g, right, cy, 56 * compScale, this.condFanAngle, 0xffb38a);

    // 2. Ice crystals on the 4 Evaporator pipe segments
    for (let i = 0; i < 4; i++) {
      const f = s.frostSegments[i];
      if (f <= 0.04) continue;
      const segY = Phaser.Math.Linear(top + 28, bottom - 28, (i + 0.5) / 4);
      const r = 10 + f * 24;
      g.fillStyle(0xc8f6ff, 0.4 + f * 0.5);
      g.lineStyle(2, 0xffffff, 0.85);

      // Draw crisp diamond/crystal cluster
      g.beginPath();
      g.moveTo(left, segY - r);
      g.lineTo(left + r * 0.85, segY);
      g.lineTo(left, segY + r);
      g.lineTo(left - r * 0.85, segY);
      g.closePath();
      g.fillPath();
      g.strokePath();

      // Secondary side shard
      g.fillStyle(0x7ae4ff, 0.55 * f);
      g.fillCircle(left + r * 0.4, segY - r * 0.35, r * 0.32);
    }

    // 3. Pulsing dock ring if frost is present and torch is idle
    if (s.frostLevel >= 18 && !this.draggingTorch) {
      const p = 0.5 + 0.5 * Math.sin(this.timeAcc * 7);
      g.lineStyle(3, 0xffbe3d, 0.45 + p * 0.55);
      g.strokeCircle(dockX, dockY, 44 * compScale + p * 8);
    }

    // 4. Blowtorch flame cone when actively dragging
    if (this.draggingTorch) {
      const nozzleX = this.torchSprite.x + 68 * compScale;
      const nozzleY = this.torchSprite.y - 10 * compScale;
      const flicker = 0.85 + Math.random() * 0.35;
      const flameLen = (this.sim.hasUpgrade('turbo_defrost') ? 68 : 48) * flicker;

      g.fillStyle(0xff6b2b, 0.72);
      g.fillTriangle(nozzleX, nozzleY - 8, nozzleX, nozzleY + 8, nozzleX + flameLen, nozzleY);
      g.fillStyle(0xffe169, 0.9);
      g.fillTriangle(nozzleX, nozzleY - 4, nozzleX, nozzleY + 4, nozzleX + flameLen * 0.62, nozzleY);
    }

    // 5. Steam puffs from defrosting
    for (const p of this.steamPuffs) {
      const t = p.life / p.maxLife;
      g.fillStyle(p.color, (1 - t) * 0.75);
      g.fillCircle(p.x, p.y, p.radius * (0.7 + t * 0.9));
    }
  }

  private drawFanBlades(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    radius: number,
    angle: number,
    color: number
  ): void {
    g.lineStyle(3.5, color, 0.55);
    for (let i = 0; i < 4; i++) {
      const a = angle + (i * Math.PI) / 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
      g.strokePath();
    }
    g.fillStyle(color, 0.7);
    g.fillCircle(x, y, 4);
  }
}
