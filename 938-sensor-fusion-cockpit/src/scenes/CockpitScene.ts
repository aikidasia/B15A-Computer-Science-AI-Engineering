import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { SCENARIO_BY_ID, SCENARIOS, TUTORIAL_STEPS } from '../data';
import { KalmanTrack2D } from '../kalman';
import {
  ActorKind,
  AlertEvent,
  GameScreen,
  ScenarioConfig,
  SensorWeights,
  TelemetrySnapshot,
  WeatherType,
} from '../types';

interface SimActor {
  id: number;
  kind: ActorKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  radius: number;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  kalman: KalmanTrack2D;
  /** Latest noisy sensor measurements for visualization */
  camBoxX: number;
  camBoxY: number;
  camConf: number;
  radarX: number;
  radarY: number;
  lidarPoints: Array<{ dx: number; dy: number }>;
  trackedCleanly: boolean;
  nearMissTriggered: boolean;
  cleanRewarded: boolean;
  wobblePhase: number;
}

interface GhostObstacle {
  id: number;
  source: 'camera' | 'lidar' | 'kalman';
  x: number;
  y: number;
  ttl: number;
  maxTtl: number;
  radius: number;
  triggeredBrake: boolean;
}

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

export class CockpitScene extends Phaser.Scene {
  public eventsBus = new EventEmitter();

  // Game state
  private screen: GameScreen = 'title';
  private scenario: ScenarioConfig = SCENARIOS[0];
  private weights: SensorWeights = { ...SCENARIOS[0].initialWeights };
  private elapsedSec = 0;
  private safetyScore = 100;
  private efficiencyScore = 100;
  private phantomBrakes = 0;
  private nearMisses = 0;
  private cleanTracks = 0;
  private tutorialStepIndex = 0;
  private tutorialComplete = false;
  private simPaused = false;

  // Ego vehicle state
  private egoX = 48;
  private egoY = 230;
  private egoSpeed = 92; // px/s (~34 km/h)
  private egoTargetSpeed = 92;
  private egoStatus: TelemetrySnapshot['egoStatus'] = 'CRUISING';
  private brakeFlashTimer = 0;
  private nearMissFlashTimer = 0;
  private phantomHoldTimer = 0;
  private alertCooldown = 0;

  // Traffic light state
  private lightTimer = 0;
  private trafficLight: 'GREEN' | 'YELLOW' | 'RED' = 'GREEN';

  // Sweep & animation timers
  private radarAngle = 0;
  private lidarPulse = 0;
  private spawnTimer = 0;
  private ghostTimer = 0;
  private telemetryTimer = 0;
  private nextActorId = 1;
  private nextGhostId = 1;

  // Entities
  private actors: SimActor[] = [];
  private ghosts: GhostObstacle[] = [];
  private weatherParticles: WeatherParticle[] = [];

  // Display objects
  private asphaltTile!: Phaser.GameObjects.TileSprite;
  private roadGfx!: Phaser.GameObjects.Graphics;
  private sensorUnderGfx!: Phaser.GameObjects.Graphics;
  private sensorOverGfx!: Phaser.GameObjects.Graphics;
  private weatherGfx!: Phaser.GameObjects.Graphics;
  private egoSprite!: Phaser.GameObjects.Image;
  private signalTag!: Phaser.GameObjects.Text;

  // Bound resize handler for clean teardown
  private boundOnResize?: (gameSize: Phaser.Structs.Size) => void;

  // World constants
  private readonly WORLD_HALF = 440;
  private readonly ROAD_HALF = 112;
  private readonly CROSSWALK_DIST = 134;

  constructor() {
    super({ key: 'CockpitScene' });
  }

  public preload(): void {
    this.load.image('asphalt', 'assets/backgrounds/asphalt_tile.png');
    this.load.image('ego_car', 'assets/sprites/ego_car.png');
    this.load.image('traffic_car', 'assets/sprites/traffic_car.png');
    this.load.image('cyclist', 'assets/sprites/cyclist.png');
    this.load.image('pedestrian', 'assets/sprites/pedestrian.png');
  }

  public create(): void {
    // Reset per-run collections safely on restart
    this.actors = [];
    this.ghosts = [];
    this.weatherParticles = [];
    this.nextActorId = 1;
    this.nextGhostId = 1;

    // 1. Background seamless asphalt tile
    this.asphaltTile = this.add
      .tileSprite(0, 0, 1400, 1400, 'asphalt')
      .setOrigin(0.5, 0.5)
      .setTint(0x475569)
      .setDepth(0);

    // 2. Static + dynamic road markings layer
    this.roadGfx = this.add.graphics().setDepth(2);

    // 3. Sensor under-layer (cones, radar sweep, LiDAR rings)
    this.sensorUnderGfx = this.add.graphics().setDepth(4);

    // 4. Ego autonomous vehicle sprite
    this.egoSprite = this.add
      .image(this.egoX, this.egoY, 'ego_car')
      .setOrigin(0.5, 0.5)
      .setScale(0.38)
      .setDepth(10);

    // 5. Sensor over-layer (bounding boxes, LiDAR point clouds, Radar vectors, Kalman ellipses)
    this.sensorOverGfx = this.add.graphics().setDepth(16);

    // 6. Camera-recognized traffic signal tag
    this.signalTag = this.add
      .text(122, -138, 'SIG: GREEN', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '12px',
        color: '#38bdf8',
        backgroundColor: 'rgba(15, 23, 42, 0.85)',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0, 0.5)
      .setDepth(20);

    // 7. Weather particles layer
    this.weatherGfx = this.add.graphics().setDepth(25);

    // Initialize ambient demo actors for live title backdrop
    this.initWeatherParticles();
    this.spawnInitialActors();

    // Camera setup & responsive resize
    this.cameras.main.setBackgroundColor('#090f1c');
    this.updateCameraLayout(this.scale.width, this.scale.height);

    this.boundOnResize = (gameSize: Phaser.Structs.Size) => {
      this.updateCameraLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.boundOnResize);
    this.events.once('shutdown', () => {
      if (this.boundOnResize) {
        this.scale.off('resize', this.boundOnResize);
      }
    });

    this.drawIntersection();
    this.emitTelemetry();
  }

  private updateCameraLayout(w: number, h: number): void {
    const cam = this.cameras.main;
    if (!cam) return;
    cam.setViewport(0, 0, w, h);

    const isPortrait = h > w;
    // Reserve space for top HUD bar and bottom cockpit control deck
    const topReserve = isPortrait ? 92 : 66;
    const bottomReserve = isPortrait ? 248 : 158;
    const availH = Math.max(220, h - topReserve - bottomReserve);
    const availW = Math.max(240, w - 24);

    // World intersection spans ~660x660 comfortably
    const zoom = Math.min(availW / 680, availH / 650, 1.38);
    cam.setZoom(Math.max(0.42, zoom));

    // Shift camera center slightly down in world Y so intersection sits centered between top & bottom HUD
    const verticalOffsetScreen = (bottomReserve - topReserve) * 0.5;
    const worldOffsetY = verticalOffsetScreen / Math.max(0.42, zoom);
    cam.centerOn(0, worldOffsetY);
  }

  public setScreen(screen: GameScreen): void {
    this.screen = screen;
    this.emitTelemetry();
  }

  public getScreen(): GameScreen {
    return this.screen;
  }

  public getScenario(): ScenarioConfig {
    return this.scenario;
  }

  public getWeights(): SensorWeights {
    return { ...this.weights };
  }

  public setWeights(partial: Partial<SensorWeights>): void {
    this.weights = {
      camera: Phaser.Math.Clamp(partial.camera ?? this.weights.camera, 0, 100),
      radar: Phaser.Math.Clamp(partial.radar ?? this.weights.radar, 0, 100),
      lidar: Phaser.Math.Clamp(partial.lidar ?? this.weights.lidar, 0, 100),
      kalman: Phaser.Math.Clamp(partial.kalman ?? this.weights.kalman, 0, 100),
    };
    this.checkTutorialProgress();
    this.emitTelemetry();
  }

  public setPaused(paused: boolean): void {
    this.simPaused = paused;
  }

  public loadScenario(id: WeatherType, goStraightToPlaying = false): void {
    this.scenario = SCENARIO_BY_ID[id] ?? SCENARIOS[0];
    this.weights = { ...this.scenario.initialWeights };
    this.elapsedSec = 0;
    this.safetyScore = 100;
    this.efficiencyScore = 100;
    this.phantomBrakes = 0;
    this.nearMisses = 0;
    this.cleanTracks = 0;
    this.tutorialStepIndex = 0;
    this.tutorialComplete = !this.scenario.isTutorial;
    this.egoX = 48;
    this.egoY = 240;
    this.egoSpeed = 92;
    this.egoStatus = 'CRUISING';
    this.brakeFlashTimer = 0;
    this.nearMissFlashTimer = 0;
    this.phantomHoldTimer = 0;
    this.alertCooldown = 0;
    this.spawnTimer = 0.8;
    this.ghostTimer = 1.8;

    this.clearActors();
    this.ghosts = [];
    this.initWeatherParticles();
    this.spawnInitialActors();

    this.screen = goStraightToPlaying ? 'playing' : 'briefing';
    this.emitTelemetry();
  }

  public beginActiveScenario(): void {
    this.screen = 'playing';
    this.simPaused = false;
    this.emitTelemetry();
  }

  public skipTutorial(): void {
    if (!this.tutorialComplete) {
      this.tutorialComplete = true;
      this.tutorialStepIndex = TUTORIAL_STEPS.length;
      this.weights = { camera: 80, radar: 80, lidar: 80, kalman: 58 };
      this.emitTelemetry();
    }
  }

  public getTelemetrySnapshot(): TelemetrySnapshot {
    let avgUnc = 18;
    if (this.actors.length > 0) {
      let sum = 0;
      for (const a of this.actors) sum += a.kalman.uncertaintyPx;
      avgUnc = sum / this.actors.length;
    }

    return {
      screen: this.screen,
      scenarioId: this.scenario.id,
      scenarioIndex: this.scenario.index,
      elapsedSec: this.elapsedSec,
      durationSec: this.scenario.durationSec,
      safetyScore: Math.round(this.safetyScore),
      efficiencyScore: Math.round(this.efficiencyScore),
      avgUncertaintyPx: Math.round(avgUnc),
      phantomBrakes: this.phantomBrakes,
      nearMisses: this.nearMisses,
      cleanTracks: this.cleanTracks,
      egoSpeedKmh: Math.round(this.egoSpeed * 0.36),
      egoStatus: this.egoStatus,
      trafficLight: this.trafficLight,
      tutorialStepIndex: this.tutorialStepIndex,
      tutorialComplete: this.tutorialComplete,
      weights: { ...this.weights },
      activeActors: this.actors.length,
      activeGhosts: this.ghosts.length,
    };
  }

  private emitTelemetry(): void {
    this.eventsBus.emit('telemetry', this.getTelemetrySnapshot());
  }

  private emitAlert(alert: AlertEvent): void {
    this.eventsBus.emit('alert', alert);
  }

  private clearActors(): void {
    for (const a of this.actors) {
      a.sprite.destroy();
      a.label.destroy();
    }
    this.actors = [];
  }

  private spawnInitialActors(): void {
    this.spawnActor('pedestrian', -140, -134, 46, 0);
    this.spawnActor('cyclist', 175, -42, -96, 0);
    this.spawnActor('pedestrian', 138, 134, -42, 0);
  }

  private spawnActor(
    kind?: ActorKind,
    customX?: number,
    customY?: number,
    customVx?: number,
    customVy?: number,
  ): void {
    if (this.actors.length >= this.scenario.maxActors) return;

    const chosenKind: ActorKind =
      kind ?? (Math.random() < 0.45 ? 'pedestrian' : Math.random() < 0.78 ? 'cyclist' : 'car');

    let x = customX ?? 0;
    let y = customY ?? 0;
    let vx = customVx ?? 0;
    let vy = customVy ?? 0;

    if (customX === undefined) {
      if (chosenKind === 'pedestrian') {
        const dir = Math.random() < 0.5 ? 1 : -1;
        const northCrosswalk = Math.random() < 0.65;
        y = northCrosswalk ? -this.CROSSWALK_DIST + (Math.random() * 14 - 7) : this.CROSSWALK_DIST + (Math.random() * 14 - 7);
        x = dir > 0 ? -240 : 240;
        vx = dir * (40 + Math.random() * 16);
        vy = 0;
      } else if (chosenKind === 'cyclist') {
        const dir = Math.random() < 0.5 ? 1 : -1;
        y = dir > 0 ? 52 : -52;
        x = dir > 0 ? -310 : 310;
        vx = dir * (88 + Math.random() * 26);
        vy = 0;
      } else {
        // Cross traffic sedan
        const dir = Math.random() < 0.5 ? 1 : -1;
        y = dir > 0 ? 44 : -44;
        x = dir > 0 ? -360 : 360;
        vx = dir * (115 + Math.random() * 25);
        vy = 0;
      }
    }

    const key = chosenKind === 'car' ? 'traffic_car' : chosenKind;
    const scale = chosenKind === 'car' ? 0.34 : chosenKind === 'cyclist' ? 0.25 : 0.17;
    const radius = chosenKind === 'car' ? 28 : chosenKind === 'cyclist' ? 18 : 15;

    const sprite = this.add.image(x, y, key).setOrigin(0.5, 0.5).setScale(scale).setDepth(9);
    const angle = Math.atan2(vy, vx) + Math.PI / 2;
    sprite.setRotation(angle);

    const label = this.add
      .text(x, y - 26, '', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '10px',
        color: '#38bdf8',
        backgroundColor: 'rgba(9, 15, 28, 0.82)',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5, 1)
      .setDepth(19);

    // Pre-generate silhouette point cloud offsets for LiDAR
    const lidarPoints: Array<{ dx: number; dy: number }> = [];
    const ptCount = chosenKind === 'car' ? 18 : 12;
    for (let i = 0; i < ptCount; i++) {
      const a = (i / ptCount) * Math.PI * 2;
      const rx = chosenKind === 'car' ? 26 : radius;
      const ry = chosenKind === 'car' ? 14 : radius * 0.78;
      lidarPoints.push({
        dx: Math.cos(a) * rx + (Math.random() - 0.5) * 3,
        dy: Math.sin(a) * ry + (Math.random() - 0.5) * 3,
      });
    }

    const actor: SimActor = {
      id: this.nextActorId++,
      kind: chosenKind,
      x,
      y,
      vx,
      vy,
      speed: Math.hypot(vx, vy),
      radius,
      sprite,
      label,
      kalman: new KalmanTrack2D(x + (Math.random() - 0.5) * 14, y + (Math.random() - 0.5) * 14, vx, vy),
      camBoxX: x,
      camBoxY: y,
      camConf: 0.9,
      radarX: x,
      radarY: y,
      lidarPoints,
      trackedCleanly: false,
      nearMissTriggered: false,
      cleanRewarded: false,
      wobblePhase: Math.random() * Math.PI * 2,
    };

    this.actors.push(actor);
  }

  private initWeatherParticles(): void {
    this.weatherParticles = [];
    const count =
      this.scenario.id === 'sunny'
        ? 0
        : this.scenario.id === 'rain'
          ? 120
          : this.scenario.id === 'fog'
            ? 24
            : 150;

    for (let i = 0; i < count; i++) {
      this.weatherParticles.push(this.makeWeatherParticle(true));
    }
  }

  private makeWeatherParticle(randomY: boolean): WeatherParticle {
    const span = 460;
    const x = (Math.random() * 2 - 1) * span;
    const y = randomY ? (Math.random() * 2 - 1) * span : -span;

    if (this.scenario.id === 'rain') {
      return { x, y, vx: -85, vy: 340 + Math.random() * 110, size: 12 + Math.random() * 8, alpha: 0.35 + Math.random() * 0.25 };
    }
    if (this.scenario.id === 'fog') {
      return {
        x,
        y: (Math.random() * 2 - 1) * span,
        vx: 14 + Math.random() * 16,
        vy: 4 - Math.random() * 8,
        size: 110 + Math.random() * 95,
        alpha: 0.14 + Math.random() * 0.11,
      };
    }
    // Blizzard
    return {
      x,
      y,
      vx: -115 - Math.random() * 75,
      vy: 150 + Math.random() * 95,
      size: 2.2 + Math.random() * 3.2,
      alpha: 0.55 + Math.random() * 0.4,
    };
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    if (!this.simPaused) {
      this.stepSimulation(dt);
    }
  }

  /**
   * Deterministic simulation step (also callable via window.game.sim(seconds)).
   */
  public stepSimulation(dt: number): void {
    const isPlaying = this.screen === 'playing';
    const isDemo = this.screen === 'title' || this.screen === 'briefing';

    // Update sweep visuals continuously
    this.radarAngle = (this.radarAngle + dt * 2.5) % (Math.PI * 2);
    this.lidarPulse = (this.lidarPulse + dt * 0.65) % 1;
    this.alertCooldown = Math.max(0, this.alertCooldown - dt);
    this.brakeFlashTimer = Math.max(0, this.brakeFlashTimer - dt);
    this.nearMissFlashTimer = Math.max(0, this.nearMissFlashTimer - dt);
    this.phantomHoldTimer = Math.max(0, this.phantomHoldTimer - dt);

    // Cycle traffic lights smoothly
    this.lightTimer += dt;
    const cycle = this.lightTimer % 16;
    this.trafficLight = cycle < 10 ? 'GREEN' : cycle < 12.5 ? 'YELLOW' : 'RED';

    // Advance weather particles
    this.updateWeatherParticles(dt);

    // Spawn actors
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnActor();
      this.spawnTimer = this.scenario.spawnIntervalSec * (0.8 + Math.random() * 0.4);
    }

    // Compute sensor fusion quality metrics
    const wCam = this.weights.camera / 100;
    const wRad = this.weights.radar / 100;
    const wLid = this.weights.lidar / 100;
    const smoothing = this.weights.kalman / 100;
    const totalW = wCam + wRad + wLid;

    const prof = this.scenario.sensors;

    // Effective clarity (0..1): weighted clarity, penalized if total sensor weight is too low
    const rawClarity =
      totalW > 0.05
        ? (wCam * prof.camera.clarity + wRad * prof.radar.clarity + wLid * prof.lidar.clarity) / totalW
        : 0;
    const weightCoverage = Math.min(1, totalW / 1.1);
    const effectiveClarity = rawClarity * weightCoverage;

    // Noise injection from misweighted degraded sensors
    const camNoiseLoad = wCam * prof.camera.ghostNoise;
    const radNoiseLoad = wRad * prof.radar.ghostNoise;
    const lidNoiseLoad = wLid * prof.lidar.ghostNoise;
    const kalmanJitterLoad = smoothing < 0.28 ? (0.28 - smoothing) * 1.15 : 0;
    const totalNoiseLoad = camNoiseLoad + radNoiseLoad + lidNoiseLoad + kalmanJitterLoad;

    // Spawn phantom ghost obstacles if noisy sensor is trusted too heavily during active gameplay
    if (isPlaying && (!this.scenario.isTutorial || this.tutorialComplete)) {
      this.ghostTimer -= dt;
      if (this.ghostTimer <= 0) {
        if (totalNoiseLoad > 0.36 && Math.random() < Math.min(0.88, totalNoiseLoad * 0.95)) {
          this.spawnGhostObstacle(camNoiseLoad, lidNoiseLoad);
        }
        this.ghostTimer = Math.max(1.3, 3.2 - totalNoiseLoad * 1.6);
      }
    }

    // Update ghost obstacles
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const g = this.ghosts[i];
      g.ttl -= dt;
      if (g.ttl <= 0) {
        this.ghosts.splice(i, 1);
      }
    }

    // Update actors & run 2D Kalman Filter for each
    const measurementNoisePx = Math.max(6, (1 - effectiveClarity) * 58 + totalNoiseLoad * 44);
    const hasRadarVel = wRad > 0.25 && prof.radar.clarity > 0.5;

    let yieldNeeded = false;
    let nearMissNow = false;

    for (let i = this.actors.length - 1; i >= 0; i--) {
      const a = this.actors[i];
      a.wobblePhase += dt * 4.5;

      // Move actor
      a.x += a.vx * dt;
      a.y += a.vy * dt;

      // Remove when well outside world bounds
      if (Math.abs(a.x) > 410 || Math.abs(a.y) > 410) {
        a.sprite.destroy();
        a.label.destroy();
        this.actors.splice(i, 1);
        continue;
      }

      a.sprite.setPosition(a.x, a.y);
      // Slight walking bob for pedestrians
      if (a.kind === 'pedestrian') {
        const baseAngle = Math.atan2(a.vy, a.vx) + Math.PI / 2;
        a.sprite.setRotation(baseAngle + Math.sin(a.wobblePhase) * 0.08);
      }

      // Compute sensor-specific noisy readings
      const camJitter = (1 - prof.camera.clarity) * 34;
      a.camBoxX = a.x + Math.sin(a.wobblePhase * 1.9) * camJitter;
      a.camBoxY = a.y + Math.cos(a.wobblePhase * 2.3) * camJitter;
      a.camConf = Math.max(0.18, Math.min(0.99, prof.camera.clarity * (0.92 + Math.sin(a.wobblePhase) * 0.06)));

      const radJitter = 10 + (1 - prof.radar.clarity) * 16;
      a.radarX = a.x + Math.cos(a.wobblePhase * 1.5) * radJitter;
      a.radarY = a.y + Math.sin(a.wobblePhase * 1.3) * radJitter;

      // Fused noisy measurement fed into Kalman Filter
      const noiseAngle = a.wobblePhase * 2.7 + a.id;
      const jitterMag = measurementNoisePx * 0.35;
      const measX = a.x + Math.cos(noiseAngle) * jitterMag;
      const measY = a.y + Math.sin(noiseAngle * 1.1) * jitterMag;

      // If Kalman smoothing is way too high (> 0.86), simulate sluggish lag on fast movers
      const effectiveSmoothing = smoothing;
      a.kalman.predict(dt, effectiveSmoothing);
      if (totalW > 0.08) {
        a.kalman.update(
          measX,
          measY,
          a.vx + Math.sin(noiseAngle) * (hasRadarVel ? 6 : 26),
          a.vy + Math.cos(noiseAngle) * (hasRadarVel ? 6 : 26),
          measurementNoisePx,
          hasRadarVel,
          effectiveSmoothing,
        );
      }

      // Evaluate tracking quality against ego vehicle's forward corridor
      const trackError = Math.hypot(a.kalman.x - a.x, a.kalman.y - a.y);
      const isTracked = totalW > 0.25 && effectiveClarity > 0.45 && a.kalman.uncertaintyPx < 48 && trackError < 42;
      a.trackedCleanly = isTracked;

      // Check if actor is ahead of ego car in the northbound lane corridor
      const dxAhead = Math.abs(a.x - this.egoX);
      const dyAhead = this.egoY - a.y; // positive = ahead of ego car (since ego drives north / -Y)

      if (dyAhead > 28 && dyAhead < 175 && dxAhead < 85) {
        if (isTracked) {
          yieldNeeded = true;
          if (!a.cleanRewarded && isPlaying) {
            a.cleanRewarded = true;
            this.cleanTracks += 1;
            this.safetyScore = Math.min(100, this.safetyScore + 1.5);
            this.eventsBus.emit('lock');
          }
        } else if (dyAhead < 92 && dxAhead < 54 && isPlaying && (!this.scenario.isTutorial || this.tutorialComplete)) {
          // Missed detection / near miss!
          nearMissNow = true;
          if (!a.nearMissTriggered) {
            a.nearMissTriggered = true;
            this.triggerNearMiss(a);
          }
        }
      }
    }

    // Check if any active ghost obstacle sits in ego car's braking corridor
    let phantomBrakeNow = this.phantomHoldTimer > 0;
    for (const g of this.ghosts) {
      const dx = Math.abs(g.x - this.egoX);
      const dy = this.egoY - g.y;
      if (dy > 20 && dy < 165 && dx < 62 && !g.triggeredBrake && isPlaying) {
        g.triggeredBrake = true;
        phantomBrakeNow = true;
        this.triggerPhantomBrake(g);
      }
    }

    // Update Ego Vehicle kinematics
    if (nearMissNow) {
      this.egoStatus = 'NEAR MISS';
      this.egoTargetSpeed = 0;
    } else if (phantomBrakeNow) {
      this.egoStatus = 'PHANTOM BRAKE';
      this.egoTargetSpeed = 0;
    } else if (yieldNeeded) {
      this.egoStatus = 'YIELDING';
      this.egoTargetSpeed = 14;
    } else {
      this.egoStatus = 'CRUISING';
      this.egoTargetSpeed = 94;
    }

    const accel = this.egoTargetSpeed < this.egoSpeed ? 260 : 95;
    if (this.egoSpeed < this.egoTargetSpeed) {
      this.egoSpeed = Math.min(this.egoTargetSpeed, this.egoSpeed + accel * dt);
    } else {
      this.egoSpeed = Math.max(this.egoTargetSpeed, this.egoSpeed - accel * dt);
    }

    this.egoY -= this.egoSpeed * dt;
    if (this.egoY < -330) {
      this.egoY = 330;
    }
    this.egoSprite.setPosition(this.egoX, this.egoY);

    // Scenario timer & continuous score feedback during active play
    if (isPlaying) {
      if (!this.scenario.isTutorial || this.tutorialComplete) {
        this.elapsedSec += dt;

        // Gentle continuous feedback for severe misconfiguration
        if (effectiveClarity < 0.38) {
          this.safetyScore = Math.max(0, this.safetyScore - dt * 2.2);
        } else if (effectiveClarity > 0.72 && totalNoiseLoad < 0.25) {
          this.safetyScore = Math.min(100, this.safetyScore + dt * 0.45);
          this.efficiencyScore = Math.min(100, this.efficiencyScore + dt * 0.45);
        }

        // Complete scenario when timer finishes
        if (this.elapsedSec >= this.scenario.durationSec) {
          this.elapsedSec = this.scenario.durationSec;
          this.screen = 'debrief';
          this.eventsBus.emit('scenario_complete', this.getTelemetrySnapshot());
          this.emitTelemetry();
        }
      } else {
        this.checkTutorialProgress();
      }
    } else if (isDemo) {
      // Gentle showcase sensor weights on title screen
      this.weights = { camera: 78, radar: 82, lidar: 80, kalman: 58 };
    }

    // Render dynamic sensor overlays & weather
    this.drawSensorOverlays();
    this.drawWeather();

    // Throttled telemetry push (~12 Hz)
    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.085) {
      this.telemetryTimer = 0;
      this.emitTelemetry();
    }
  }

  private checkTutorialProgress(): void {
    if (!this.scenario.isTutorial || this.tutorialComplete || this.screen !== 'playing') return;
    const step = TUTORIAL_STEPS[this.tutorialStepIndex];
    if (!step) {
      this.tutorialComplete = true;
      return;
    }
    if (step.checkComplete(this.weights)) {
      this.tutorialStepIndex += 1;
      this.eventsBus.emit('tutorial_step', step);
      if (this.tutorialStepIndex >= TUTORIAL_STEPS.length) {
        this.tutorialComplete = true;
      }
      this.emitTelemetry();
    }
  }

  private spawnGhostObstacle(camNoise: number, lidNoise: number): void {
    const source: GhostObstacle['source'] =
      lidNoise > camNoise && lidNoise > 0.25
        ? 'lidar'
        : camNoise > 0.22
          ? 'camera'
          : 'kalman';

    // Place ghost right in the ego vehicle's forward detection zone
    const gx = this.egoX + (Math.random() * 44 - 22);
    const gy = this.egoY - (70 + Math.random() * 75);

    this.ghosts.push({
      id: this.nextGhostId++,
      source,
      x: gx,
      y: gy,
      ttl: 2.0,
      maxTtl: 2.0,
      radius: 20 + Math.random() * 10,
      triggeredBrake: false,
    });
  }

  private triggerPhantomBrake(ghost: GhostObstacle): void {
    this.phantomBrakes += 1;
    this.efficiencyScore = Math.max(0, this.efficiencyScore - 11);
    this.brakeFlashTimer = 1.1;
    this.phantomHoldTimer = 1.15;

    const causeText =
      ghost.source === 'lidar'
        ? 'LiDAR snow-scatter looked like a wall! Lower LiDAR weight.'
        : ghost.source === 'camera'
          ? 'Camera glare/fog created a ghost obstacle! Lower Camera weight.'
          : 'Low Kalman smoothing made sensor jitter trigger a stop!';

    this.eventsBus.emit('phantom_brake');
    if (this.alertCooldown <= 0) {
      this.alertCooldown = 2.0;
      this.emitAlert({
        kind: 'phantom',
        title: 'PHANTOM BRAKE!',
        detail: causeText,
      });
    }
  }

  private triggerNearMiss(actor: SimActor): void {
    this.nearMisses += 1;
    this.safetyScore = Math.max(0, this.safetyScore - 14);
    this.nearMissFlashTimer = 1.2;

    const kindName = actor.kind === 'pedestrian' ? 'pedestrian' : actor.kind === 'cyclist' ? 'cyclist' : 'vehicle';
    this.eventsBus.emit('near_miss');
    if (this.alertCooldown <= 0) {
      this.alertCooldown = 2.0;
      this.emitAlert({
        kind: 'nearmiss',
        title: 'NEAR MISS! MISSED DETECTION',
        detail: `Untracked ${kindName} in crosswalk! Boost clear sensors (Radar/LiDAR) and check Kalman lag.`,
      });
    }
  }

  private updateWeatherParticles(dt: number): void {
    const span = 460;
    for (const p of this.weatherParticles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > span) p.y = -span;
      if (p.y < -span) p.y = span;
      if (p.x > span) p.x = -span;
      if (p.x < -span) p.x = span;
    }
  }

  private drawIntersection(): void {
    const g = this.roadGfx;
    g.clear();

    const R = this.ROAD_HALF;
    const W = this.WORLD_HALF;

    // 4 urban corner sidewalks / plazas
    const corners = [
      { x: -W, y: -W, w: W - R, h: W - R },
      { x: R, y: -W, w: W - R, h: W - R },
      { x: -W, y: R, w: W - R, h: W - R },
      { x: R, y: R, w: W - R, h: W - R },
    ];

    for (const c of corners) {
      // Sidewalk concrete slab
      g.fillStyle(0x162033, 0.96);
      g.fillRect(c.x, c.y, c.w, c.h);

      // Curb edge glow
      g.lineStyle(3, 0x334155, 1);
      g.strokeRect(c.x, c.y, c.w, c.h);

      // Subtle architectural building roof block inset
      const inset = 38;
      g.fillStyle(0x0f172a, 0.95);
      g.fillRoundedRect(c.x + inset, c.y + inset, c.w - inset * 2, c.h - inset * 2, 14);
      g.lineStyle(1.5, 0x1e293b, 1);
      g.strokeRoundedRect(c.x + inset, c.y + inset, c.w - inset * 2, c.h - inset * 2, 14);
    }

    // Center double-yellow lane dividers
    g.lineStyle(2, 0xf59e0b, 0.55);
    // North & South
    for (const dx of [-3, 3]) {
      g.lineBetween(dx, -W, dx, -this.CROSSWALK_DIST - 20);
      g.lineBetween(dx, this.CROSSWALK_DIST + 20, dx, W);
    }
    // West & East
    for (const dy of [-3, 3]) {
      g.lineBetween(-W, dy, -this.CROSSWALK_DIST - 20, dy);
      g.lineBetween(this.CROSSWALK_DIST + 20, dy, W, dy);
    }

    // Dashed bike lane markers (subtle cyan-teal)
    g.lineStyle(1.5, 0x38bdf8, 0.35);
    for (let pos = -W + 16; pos < W; pos += 28) {
      if (Math.abs(pos) > R + 18) {
        g.lineBetween(pos, -88, pos + 14, -88);
        g.lineBetween(pos, 88, pos + 14, 88);
        g.lineBetween(-88, pos, -88, pos + 14);
        g.lineBetween(88, pos, 88, pos + 14);
      }
    }

    // Crisp Zebra Crosswalks (4 sides)
    g.fillStyle(0xe2e8f0, 0.72);
    const stripeCount = 8;
    const stripeGap = (R * 1.82) / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      const offset = -R * 0.91 + i * stripeGap + 5;
      // North & South crosswalks
      g.fillRect(offset, -this.CROSSWALK_DIST - 12, stripeGap * 0.52, 24);
      g.fillRect(offset, this.CROSSWALK_DIST - 12, stripeGap * 0.52, 24);
      // West & East crosswalks
      g.fillRect(-this.CROSSWALK_DIST - 12, offset, 24, stripeGap * 0.52);
      g.fillRect(this.CROSSWALK_DIST - 12, offset, 24, stripeGap * 0.52);
    }

    // Stop lines
    g.fillStyle(0xf8fafc, 0.65);
    g.fillRect(6, this.CROSSWALK_DIST + 18, R - 14, 4);
    g.fillRect(-R + 8, -this.CROSSWALK_DIST - 22, R - 14, 4);
    g.fillRect(-this.CROSSWALK_DIST - 22, 6, 4, R - 14);
    g.fillRect(this.CROSSWALK_DIST + 18, -R + 8, 4, R - 14);
  }

  private drawSensorOverlays(): void {
    const under = this.sensorUnderGfx;
    const over = this.sensorOverGfx;
    under.clear();
    over.clear();

    const wCam = this.weights.camera / 100;
    const wRad = this.weights.radar / 100;
    const wLid = this.weights.lidar / 100;
    const prof = this.scenario.sensors;

    const ex = this.egoX;
    const ey = this.egoY;

    // 1. Coordinate Radar Plotter Grid Rings centered on Ego Car
    under.lineStyle(1, 0x38bdf8, 0.14);
    for (const r of [90, 175, 260]) {
      under.strokeCircle(ex, ey, r);
    }
    // Subtle crosshairs
    under.lineStyle(1, 0x38bdf8, 0.08);
    under.lineBetween(ex - 260, ey, ex + 260, ey);
    under.lineBetween(ex, ey - 260, ex, ey + 260);

    // 2. CAMERA FORWARD FRUSTUM CONE (Cyan #38bdf8)
    if (wCam > 0.05) {
      const camRange = 110 + prof.camera.clarity * 195;
      const spread = 0.52; // radians half-angle
      const camAlpha = Math.min(0.24, wCam * (0.08 + prof.camera.clarity * 0.16));
      under.fillStyle(0x38bdf8, camAlpha);
      under.beginPath();
      under.moveTo(ex, ey - 18);
      under.lineTo(ex - Math.sin(spread) * camRange, ey - 18 - Math.cos(spread) * camRange);
      under.lineTo(ex + Math.sin(spread) * camRange, ey - 18 - Math.cos(spread) * camRange);
      under.closePath();
      under.fillPath();

      under.lineStyle(1.5, 0x38bdf8, Math.min(0.65, wCam * 0.55));
      under.lineBetween(ex, ey - 18, ex - Math.sin(spread) * camRange, ey - 18 - Math.cos(spread) * camRange);
      under.lineBetween(ex, ey - 18, ex + Math.sin(spread) * camRange, ey - 18 - Math.cos(spread) * camRange);
    }

    // 3. RADAR ROTATING SWEEP ARC (Amber #fbbf24)
    if (wRad > 0.05) {
      const radRange = 250;
      const sweepAlpha = Math.min(0.22, wRad * 0.2);
      under.fillStyle(0xfbbf24, sweepAlpha);
      under.slice(ex, ey, radRange, this.radarAngle - 0.32, this.radarAngle, false);
      under.fillPath();

      under.lineStyle(1.5, 0xfbbf24, Math.min(0.75, wRad * 0.65));
      under.lineBetween(
        ex,
        ey,
        ex + Math.cos(this.radarAngle) * radRange,
        ey + Math.sin(this.radarAngle) * radRange,
      );
    }

    // 4. LIDAR 360° LASER SCAN RING (Emerald #34d399)
    if (wLid > 0.05) {
      const ringR = 24 + this.lidarPulse * 245;
      const ringAlpha = (1 - this.lidarPulse) * wLid * 0.65;
      under.lineStyle(2, 0x34d399, ringAlpha);
      under.strokeCircle(ex, ey, ringR);

      // Curb point-cloud dots along intersection corners
      const curbAlpha = wLid * Math.max(0.2, prof.lidar.clarity) * 0.72;
      over.fillStyle(0x34d399, curbAlpha);
      const R = this.ROAD_HALF;
      for (let i = 0; i < 10; i++) {
        const d = R + 12 + i * 18;
        over.fillCircle(-R, -d, 1.8);
        over.fillCircle(R, -d, 1.8);
        over.fillCircle(-R, d, 1.8);
        over.fillCircle(R, d, 1.8);
        over.fillCircle(-d, -R, 1.8);
        over.fillCircle(d, -R, 1.8);
        over.fillCircle(-d, R, 1.8);
        over.fillCircle(d, R, 1.8);
      }

      // Blizzard LiDAR snow-scatter point noise!
      if (prof.lidar.ghostNoise > 0.4 && wLid > 0.2) {
        const scatterCount = Math.floor(wLid * prof.lidar.ghostNoise * 75);
        over.fillStyle(0x34d399, 0.75);
        for (let i = 0; i < scatterCount; i++) {
          const ang = (i * 2.39996 + this.radarAngle * 3.1) % (Math.PI * 2);
          const dist = 28 + ((i * 37 + Math.floor(this.lidarPulse * 140)) % 175);
          over.fillCircle(ex + Math.cos(ang) * dist, ey + Math.sin(ang) * dist, 2.2);
        }
      }
    }

    // 5. Traffic Light Gantry & Camera Signal Recognition
    const lightColor =
      this.trafficLight === 'GREEN' ? 0x22c55e : this.trafficLight === 'YELLOW' ? 0xfacc15 : 0xef4444;
    over.fillStyle(0x0f172a, 0.95);
    over.fillRoundedRect(108, -148, 12, 26, 3);
    over.fillStyle(lightColor, 1);
    over.fillCircle(114, -135, 4.5);

    const canReadSignal = wCam > 0.25 && prof.camera.clarity > 0.35;
    this.signalTag.setVisible(canReadSignal);
    if (canReadSignal) {
      const conf = Math.round(prof.camera.clarity * 98);
      this.signalTag.setText(`CAM SIG: ${this.trafficLight} ${conf}%`);
      this.signalTag.setColor(
        this.trafficLight === 'GREEN' ? '#4ade80' : this.trafficLight === 'YELLOW' ? '#facc15' : '#f87171',
      );
    }

    // 6. Per-Actor Sensor Overlays & Fused Kalman Filter Track
    for (const a of this.actors) {
      const distToEgo = Math.hypot(a.x - ex, a.y - ey);
      const inSensorRange = distToEgo < 320;

      // 6a. CAMERA: Crisp Cyan Bounding Box
      if (wCam > 0.15 && inSensorRange && distToEgo < 110 + prof.camera.clarity * 230) {
        const boxHalf = a.radius + 7;
        const alpha = Math.min(0.95, wCam * (0.25 + prof.camera.clarity * 0.8));
        over.lineStyle(2, 0x38bdf8, alpha);
        over.strokeRect(a.camBoxX - boxHalf, a.camBoxY - boxHalf, boxHalf * 2, boxHalf * 2);

        const shortName = a.kind === 'pedestrian' ? 'PED' : a.kind === 'cyclist' ? 'CYC' : 'CAR';
        a.label.setVisible(true);
        a.label.setPosition(a.camBoxX, a.camBoxY - boxHalf - 3);
        a.label.setText(`${shortName} ${Math.round(a.camConf * 100)}%`);
        a.label.setAlpha(alpha);
      } else {
        a.label.setVisible(false);
      }

      // 6b. RADAR: Fuzzy Amber Blob + Glowing Doppler Velocity Vector
      if (wRad > 0.15 && inSensorRange) {
        const alpha = Math.min(0.92, wRad * prof.radar.clarity);
        // Coarse radar blob
        over.fillStyle(0xfbbf24, alpha * 0.22);
        over.fillCircle(a.radarX, a.radarY, a.radius + 10);
        over.lineStyle(1.5, 0xfbbf24, alpha * 0.7);
        over.strokeCircle(a.radarX, a.radarY, a.radius + 5);

        // Doppler Velocity Vector Arrow
        const vxDraw = a.vx * 0.55;
        const vyDraw = a.vy * 0.55;
        const tipX = a.radarX + vxDraw;
        const tipY = a.radarY + vyDraw;
        over.lineStyle(2.5, 0xfbbf24, alpha);
        over.lineBetween(a.radarX, a.radarY, tipX, tipY);

        const ang = Math.atan2(vyDraw, vxDraw);
        over.lineBetween(tipX, tipY, tipX - Math.cos(ang - 0.5) * 8, tipY - Math.sin(ang - 0.5) * 8);
        over.lineBetween(tipX, tipY, tipX - Math.cos(ang + 0.5) * 8, tipY - Math.sin(ang + 0.5) * 8);
      }

      // 6c. LIDAR: Emerald 3D-style Silhouette Point Cloud
      if (wLid > 0.15 && inSensorRange) {
        const alpha = Math.min(0.95, wLid * (0.2 + prof.lidar.clarity * 0.8));
        over.fillStyle(0x34d399, alpha);
        const scatter = prof.lidar.ghostNoise * 16;
        for (const pt of a.lidarPoints) {
          const sx = a.x + pt.dx + (Math.random() - 0.5) * scatter;
          const sy = a.y + pt.dy + (Math.random() - 0.5) * scatter;
          over.fillCircle(sx, sy, 2.2);
        }
      }

      // 6d. FUSED KALMAN TRACK: Uncertainty Ellipse + Predicted Trajectory
      if (inSensorRange && wCam + wRad + wLid > 0.15) {
        const unc = a.kalman.uncertaintyPx;
        const trackColor = unc < 26 ? 0xc084fc : unc < 44 ? 0xfbbf24 : 0xf87171;

        // Uncertainty Ellipse
        over.lineStyle(2, trackColor, 0.85);
        over.strokeEllipse(a.kalman.x, a.kalman.y, unc * 2, unc * 1.55);
        over.fillStyle(trackColor, 0.12);
        over.fillEllipse(a.kalman.x, a.kalman.y, unc * 2, unc * 1.55);

        // Central fused lock diamond
        over.fillStyle(0xffffff, 0.95);
        over.fillCircle(a.kalman.x, a.kalman.y, 3.5);

        // Predicted Trajectory Path
        const futurePts = a.kalman.getPredictedPath(5, 0.32);
        let prevX = a.kalman.x;
        let prevY = a.kalman.y;
        over.lineStyle(1.6, trackColor, 0.72);
        for (let k = 0; k < futurePts.length; k++) {
          const fp = futurePts[k];
          over.lineBetween(prevX, prevY, fp.x, fp.y);
          over.fillStyle(trackColor, 0.85 - k * 0.14);
          over.fillCircle(fp.x, fp.y, 2.8 - k * 0.3);
          prevX = fp.x;
          prevY = fp.y;
        }
      }
    }

    // 7. Ghost Obstacles (False Positives causing Phantom Braking)
    for (const g of this.ghosts) {
      const pulse = 0.55 + 0.45 * Math.sin(g.ttl * 14);
      const col = g.source === 'lidar' ? 0x34d399 : g.source === 'camera' ? 0x38bdf8 : 0xf87171;
      over.lineStyle(2.5, 0xf87171, pulse);
      over.strokeCircle(g.x, g.y, g.radius);
      over.fillStyle(col, 0.25 * pulse);
      over.fillCircle(g.x, g.y, g.radius * 0.8);
      // X mark inside ghost
      over.lineBetween(g.x - 8, g.y - 8, g.x + 8, g.y + 8);
      over.lineBetween(g.x + 8, g.y - 8, g.x - 8, g.y + 8);
    }

    // 8. Ego Vehicle Status Glow (Brake / Yield / Near Miss)
    if (this.brakeFlashTimer > 0 || this.egoStatus === 'PHANTOM BRAKE') {
      over.fillStyle(0xef4444, 0.32);
      over.fillCircle(ex, ey, 46);
      over.lineStyle(3, 0xef4444, 0.9);
      over.strokeCircle(ex, ey, 46);
    } else if (this.nearMissFlashTimer > 0) {
      over.fillStyle(0xf97316, 0.32);
      over.fillCircle(ex, ey, 54);
      over.lineStyle(3, 0xf97316, 0.95);
      over.strokeCircle(ex, ey, 54);
    } else if (this.egoStatus === 'YIELDING') {
      over.lineStyle(2, 0x38bdf8, 0.75);
      over.strokeCircle(ex, ey, 38);
    }
  }

  private drawWeather(): void {
    const wg = this.weatherGfx;
    wg.clear();

    if (this.scenario.id === 'sunny') return;

    if (this.scenario.id === 'rain') {
      wg.lineStyle(1.4, 0x93c5fd, 0.45);
      for (const p of this.weatherParticles) {
        wg.lineBetween(p.x, p.y, p.x - 4, p.y + p.size);
      }
    } else if (this.scenario.id === 'fog') {
      for (const p of this.weatherParticles) {
        wg.fillStyle(0xcbd5e1, p.alpha);
        wg.fillCircle(p.x, p.y, p.size);
      }
    } else if (this.scenario.id === 'blizzard') {
      for (const p of this.weatherParticles) {
        wg.fillStyle(0xe2e8f0, p.alpha);
        wg.fillCircle(p.x, p.y, p.size);
      }
    }
  }
}
