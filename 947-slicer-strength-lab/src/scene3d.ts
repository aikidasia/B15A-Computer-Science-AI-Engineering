import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  buildInfillSliceLines,
  createPrintBedTexture,
  createSlicerShaderMaterial,
  type SlicerUniforms,
} from './slicerVisuals';
import { analyzeMeshOrientation, type GeometryAnalysis } from './simulation';
import { warmupShaders } from './shaderWarmup';
import type { ChallengeSpec, LabMode, PrintSettings, TestOutcome } from './types';

export class SlicerScene3D {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly controls: OrbitControls;
  private readonly composer: EffectComposer;
  private readonly bloomPass: UnrealBloomPass;

  private readonly loader = new GLTFLoader();
  private readonly modelCache = new Map<string, THREE.BufferGeometry>();

  private readonly partRoot = new THREE.Group();
  private partMesh: THREE.Mesh | null = null;
  private activeGeometry: THREE.BufferGeometry | null = null;
  private readonly slicerMat: THREE.ShaderMaterial;
  private readonly uniforms: SlicerUniforms;

  // Support scaffold instanced pillars
  private readonly supportInstanced: THREE.InstancedMesh;
  private readonly maxSupports = 180;

  // Bed adhesion brim ring
  private readonly brimMesh: THREE.Mesh;

  // Slice & Preview visuals: glowing infill lines + animated nozzle head
  private readonly sliceGroup = new THREE.Group();
  private infillLines: THREE.LineSegments | null = null;
  private readonly nozzleGroup = new THREE.Group();

  // Load test 3D force arrows
  private readonly forceArrowGroup = new THREE.Group();

  // Thermal chamber visual enclosure & coils
  private readonly thermalChamberGroup = new THREE.Group();
  private readonly thermalCoilMat: THREE.MeshStandardMaterial;
  private readonly thermalGlassMat: THREE.MeshPhysicalMaterial;

  // Bed heater glow ring
  private readonly bedGlowMat: THREE.MeshBasicMaterial;

  // Cached analysis & bounding box
  private lastAnalysis: GeometryAnalysis = {
    maxOverhangDeg: 0,
    overhangAreaRatio: 0,
    supportPoints: [],
    boundingSize: new THREE.Vector3(1.5, 1.5, 1.5),
  };
  private partHeight = 1.8;
  private partHalfW = 0.8;
  private partHalfD = 0.8;

  private onOrbitCallback?: () => void;
  private orbitAccum = 0;
  private lastCamAzimuth = 0;

  // Animation states
  private elapsed = 0;
  private mode: LabMode = 'orient';
  private sliceProgress = 0.55;
  private sliceAutoPlay = true;
  private testTimer = 0;
  private testDuration = 2.8;
  private currentTestType: 'tensile' | 'multiaxis' | 'thermal' = 'tensile';
  private pendingOutcome: TestOutcome | null = null;
  private lastInfillKey = '';

  constructor(canvas: HTMLCanvasElement, onOrbit?: () => void) {
    this.onOrbitCallback = onOrbit;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#09101a');
    this.scene.fog = new THREE.Fog('#09101a', 12, 28);

    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(42, w / Math.max(h, 1), 0.1, 60);
    this.camera.position.set(4.5, 3.4, 5.1);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.target.set(0, 1.0, 0);
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 9.5;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.enablePan = false;
    this.lastCamAzimuth = this.controls.getAzimuthalAngle();

    // Post-processing composer (single consistent pipeline with half-res bloom)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5))),
      0.34,
      0.45,
      0.82,
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // Lighting rig (kept constant for zero runtime shader recompiles)
    const hemi = new THREE.HemisphereLight('#bfe9ff', '#1a2738', 1.45);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.4);
    keyLight.position.set(4.5, 8.0, 5.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.25);
    rimLight.position.set(-5.0, 4.0, -4.5);
    this.scene.add(rimLight);

    // Build virtual 3D printer environment
    this.bedGlowMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.32,
    });
    this.buildPrinterEnvironment();

    // Slicer material & part root
    const { material, uniforms } = createSlicerShaderMaterial();
    this.slicerMat = material;
    this.uniforms = uniforms;
    this.scene.add(this.partRoot);

    // Auto-support instanced scaffold pillars
    const pillarGeo = new THREE.CylinderGeometry(0.032, 0.042, 1.0, 6);
    pillarGeo.translate(0, 0.5, 0);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#d97706',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.58,
      roughness: 0.4,
    });
    this.supportInstanced = new THREE.InstancedMesh(pillarGeo, pillarMat, this.maxSupports);
    this.supportInstanced.count = 0;
    this.supportInstanced.visible = false;
    this.scene.add(this.supportInstanced);

    // Bed adhesion brim ring
    const brimGeo = new THREE.RingGeometry(0.7, 1.35, 32);
    brimGeo.rotateX(-Math.PI / 2);
    const brimMat = new THREE.MeshBasicMaterial({
      color: '#2dd4bf',
      transparent: true,
      opacity: 0.46,
      side: THREE.DoubleSide,
    });
    this.brimMesh = new THREE.Mesh(brimGeo, brimMat);
    this.brimMesh.position.y = 0.012;
    this.brimMesh.visible = false;
    this.scene.add(this.brimMesh);

    // Slice preview group & glowing extruder nozzle head
    this.buildNozzleHead();
    this.sliceGroup.visible = false;
    this.scene.add(this.sliceGroup);

    // Load test force arrows
    this.buildForceArrows();
    this.forceArrowGroup.visible = false;
    this.scene.add(this.forceArrowGroup);

    // Thermal stress chamber enclosure
    this.thermalCoilMat = new THREE.MeshStandardMaterial({
      color: '#fb923c',
      emissive: '#f97316',
      emissiveIntensity: 1.2,
      roughness: 0.3,
    });
    this.thermalGlassMat = new THREE.MeshPhysicalMaterial({
      color: '#7dd3fc',
      transparent: true,
      opacity: 0.12,
      roughness: 0.15,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.buildThermalChamber();
    this.thermalChamberGroup.visible = false;
    this.scene.add(this.thermalChamberGroup);

    // Handle WebGL context loss gracefully
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.resize(w, h);
  }

  private buildPrinterEnvironment(): void {
    // Lab floor grid plane beneath printer
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({
        color: '#0b1320',
        roughness: 0.85,
        metalness: 0.15,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.45;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Heated PEI build plate (4.8 x 4.8 units = 220 x 220 mm)
    const bedTex = createPrintBedTexture();
    const bedTop = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.12, 4.8),
      [
        new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ map: bedTex, roughness: 0.42, metalness: 0.25 }),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.7 }),
        new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.35 }),
      ],
    );
    bedTop.position.y = -0.06;
    bedTop.receiveShadow = true;
    this.scene.add(bedTop);

    // Glowing perimeter LED trim under the build plate
    const trim = new THREE.Mesh(new THREE.BoxGeometry(4.92, 0.04, 4.92), this.bedGlowMat);
    trim.position.y = -0.14;
    this.scene.add(trim);

    // Aluminum base pedestal
    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(4.3, 0.28, 4.3),
      new THREE.MeshStandardMaterial({ color: '#111b2a', metalness: 0.55, roughness: 0.45 }),
    );
    pedestal.position.y = -0.30;
    this.scene.add(pedestal);

    // Sleek printer gantry arch silhouette at back of bed (keeps front sightline 100% open!)
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#172334',
      metalness: 0.7,
      roughness: 0.32,
    });
    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.1, 0.22), frameMat);
    leftPost.position.set(-2.55, 1.65, -2.25);
    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.1, 0.22), frameMat);
    rightPost.position.set(2.55, 1.65, -2.25);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(5.32, 0.20, 0.24), frameMat);
    topBar.position.set(0, 3.65, -2.25);
    this.scene.add(leftPost, rightPost, topBar);

    // Subtle glowing status LED strip along top gantry
    const ledStrip = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.035, 0.05),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
    );
    ledStrip.position.set(0, 3.54, -2.14);
    this.scene.add(ledStrip);
  }

  private buildNozzleHead(): void {
    const carriage = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.26, 0.32),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.65, roughness: 0.3 }),
    );
    carriage.position.y = 0.24;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.18, 12),
      new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#fb923c',
        emissiveIntensity: 0.9,
        metalness: 0.8,
        roughness: 0.25,
      }),
    );
    tip.rotation.x = Math.PI;
    tip.position.y = 0.08;
    const glowDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 12, 12),
      new THREE.MeshBasicMaterial({ color: '#38f9ff' }),
    );
    glowDot.position.y = 0.0;
    this.nozzleGroup.add(carriage, tip, glowDot);
    this.sliceGroup.add(this.nozzleGroup);
  }

  private buildForceArrows(): void {
    const mat = new THREE.MeshStandardMaterial({
      color: '#fb7185',
      emissive: '#f43f5e',
      emissiveIntensity: 1.1,
      roughness: 0.25,
    });
    for (let i = 0; i < 3; i++) {
      const arrow = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.55, 12), mat);
      shaft.position.y = 0.38;
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 14), mat);
      head.rotation.x = Math.PI;
      head.position.y = 0.08;
      arrow.add(shaft, head);
      arrow.position.set((i - 1) * 0.55, 0, 0);
      this.forceArrowGroup.add(arrow);
    }
  }

  private buildThermalChamber(): void {
    // Translucent glass walls enclosing the print bed
    const box = new THREE.Mesh(new THREE.BoxGeometry(4.3, 2.7, 4.3), this.thermalGlassMat);
    box.position.y = 1.35;
    this.thermalChamberGroup.add(box);

    // Glowing thermal edge rails & heating/cooling coils on left and right sides
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(4.3, 2.7, 4.3)),
      new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.55 }),
    );
    edges.position.y = 1.35;
    this.thermalChamberGroup.add(edges);

    for (const side of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        const coil = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 3.6, 10),
          this.thermalCoilMat,
        );
        coil.rotation.x = Math.PI / 2;
        coil.position.set(side * 2.08, 0.55 + row * 0.65, 0);
        this.thermalChamberGroup.add(coil);
      }
    }
  }

  async loadChallengeModel(challenge: ChallengeSpec, settings: PrintSettings): Promise<GeometryAnalysis> {
    let geom = this.modelCache.get(challenge.modelUrl);
    if (!geom) {
      try {
        const gltf = await this.loader.loadAsync(challenge.modelUrl);
        let found: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((obj) => {
          if (!found && obj instanceof THREE.Mesh && obj.geometry) {
            found = obj.geometry.clone();
          }
        });
        if (!found) throw new Error('No mesh geometry in GLB');
        geom = found;
      } catch {
        // Safe procedural fallback if GLB fails
        geom = new THREE.BoxGeometry(1.4, 1.4, 1.4);
      }
      geom.computeVertexNormals();
      this.modelCache.set(challenge.modelUrl, geom);
    }

    this.activeGeometry = geom;
    if (this.partMesh) {
      this.partRoot.remove(this.partMesh);
    }
    this.partMesh = new THREE.Mesh(geom, this.slicerMat);
    this.partMesh.castShadow = true;
    this.partMesh.receiveShadow = true;
    this.partRoot.add(this.partMesh);

    this.lastInfillKey = '';
    return this.applySettings(challenge, settings);
  }

  async warmup(): Promise<void> {
    await warmupShaders({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      composer: this.composer,
    });
  }

  applySettings(challenge: ChallengeSpec, settings: PrintSettings): GeometryAnalysis {
    const analysis = analyzeMeshOrientation(this.activeGeometry, settings);
    this.lastAnalysis = analysis;

    if (this.partMesh) {
      const euler = new THREE.Euler(
        THREE.MathUtils.degToRad(settings.orientation.pitch),
        THREE.MathUtils.degToRad(settings.orientation.yaw),
        THREE.MathUtils.degToRad(settings.orientation.roll),
        'YXZ',
      );
      this.partMesh.rotation.copy(euler);
      this.partMesh.position.set(0, 0, 0);
      this.partMesh.updateMatrixWorld(true);

      // Ground minY = 0 on the print bed
      const box = new THREE.Box3().setFromObject(this.partMesh);
      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      box.getCenter(center);
      box.getSize(size);
      this.partMesh.position.set(-center.x, -box.min.y, -center.z);
      this.partMesh.updateMatrixWorld(true);

      this.partHeight = Math.max(0.25, size.y);
      this.partHalfW = Math.max(0.35, size.x * 0.5);
      this.partHalfD = Math.max(0.35, size.z * 0.5);

      this.uniforms.uPartHeight.value = this.partHeight;
      this.uniforms.uPartCenterY.value = this.partHeight * 0.52;

      // Update world-space load vector for shader bend/arrows
      const loadDir = new THREE.Vector3(...challenge.loadAxisLocal)
        .normalize()
        .applyEuler(euler);
      this.uniforms.uLoadDirWorld.value.copy(loadDir);
    }

    this.uniforms.uSupportsEnabled.value = settings.autoSupports ? 1 : 0;

    // Update Auto-Support pillars
    const pts = analysis.supportPoints;
    if (settings.autoSupports && pts.length > 0) {
      const count = Math.min(pts.length, this.maxSupports);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < count; i++) {
        const p = pts[i];
        dummy.position.set(p.x, 0, p.z);
        dummy.scale.set(1, Math.max(0.05, p.y - 0.02), 1);
        dummy.updateMatrix();
        this.supportInstanced.setMatrixAt(i, dummy.matrix);
      }
      this.supportInstanced.count = count;
      this.supportInstanced.instanceMatrix.needsUpdate = true;
      this.supportInstanced.visible = true;
    } else {
      this.supportInstanced.count = 0;
      this.supportInstanced.visible = false;
    }

    // Update Bed Adhesion Brim
    this.brimMesh.visible = settings.brimEnabled;
    if (settings.brimEnabled) {
      const s = Math.max(this.partHalfW, this.partHalfD) * 1.12;
      this.brimMesh.scale.set(s, 1, s);
    }

    // Update Slice infill lines if in slice mode
    this.updateSliceVisuals(settings);

    return analysis;
  }

  private updateSliceVisuals(settings: PrintSettings): void {
    const sliceY = THREE.MathUtils.clamp(this.sliceProgress, 0.04, 1.0) * this.partHeight;
    this.uniforms.uSliceY.value = sliceY;

    if (this.mode !== 'slice') return;

    const quantY = Math.round(sliceY * 24) / 24;
    const o = settings.orientation;
    const key = `${settings.infillPattern}:${settings.infillDensity}:${quantY.toFixed(2)}:${o.pitch}:${o.roll}:${o.yaw}`;
    if (key === this.lastInfillKey) return;
    this.lastInfillKey = key;

    if (this.infillLines) {
      this.sliceGroup.remove(this.infillLines);
      this.infillLines.geometry.dispose();
      (this.infillLines.material as THREE.Material).dispose();
    }

    const lineGeom = buildInfillSliceLines(
      this.partMesh,
      settings.infillPattern,
      settings.infillDensity,
      sliceY,
    );
    const lineMat = new THREE.LineBasicMaterial({
      color: settings.infillPattern === 'honeycomb'
        ? '#22d3ee'
        : settings.infillPattern === 'gyroid'
          ? '#34d399'
          : '#fbbf24',
      transparent: true,
      opacity: 0.92,
    });
    this.infillLines = new THREE.LineSegments(lineGeom, lineMat);
    this.sliceGroup.add(this.infillLines);
  }

  setMode(mode: LabMode, settings: PrintSettings): void {
    this.mode = mode;
    this.uniforms.uSliceActive.value = mode === 'slice' ? 1 : 0;
    this.sliceGroup.visible = mode === 'slice';

    if (mode === 'orient' || mode === 'slice') {
      this.uniforms.uStressAmount.value = 0;
      this.uniforms.uStressFailure.value = 0;
      this.uniforms.uThermalPhase.value = 0;
      this.uniforms.uWarpAmount.value = 0;
      this.forceArrowGroup.visible = false;
      this.thermalChamberGroup.visible = false;
      this.bedGlowMat.color.set('#38bdf8');
    }

    if (mode === 'slice') {
      this.lastInfillKey = '';
      this.updateSliceVisuals(settings);
    }
  }

  setSliceProgress(progress: number, settings: PrintSettings, autoPlay?: boolean): void {
    this.sliceProgress = THREE.MathUtils.clamp(progress, 0.05, 1.0);
    if (autoPlay !== undefined) this.sliceAutoPlay = autoPlay;
    this.updateSliceVisuals(settings);
  }

  getSliceProgress(): number {
    return this.sliceProgress;
  }

  isSliceAutoPlaying(): boolean {
    return this.sliceAutoPlay;
  }

  startTestAnimation(
    testType: 'tensile' | 'multiaxis' | 'thermal',
    outcome: TestOutcome,
  ): void {
    this.mode = 'testing';
    this.currentTestType = testType;
    this.pendingOutcome = outcome;
    this.testTimer = 0;
    this.testDuration = 2.6;

    this.uniforms.uSliceActive.value = 0;
    this.sliceGroup.visible = false;
    this.forceArrowGroup.visible = testType !== 'thermal';
    this.thermalChamberGroup.visible = testType === 'thermal';

    if (this.forceArrowGroup.visible) {
      this.forceArrowGroup.position.set(0, this.partHeight + 0.25, 0);
    }
  }

  /**
   * Advances simulation animations by `dt` seconds.
   * Returns true on the exact frame a test animation finishes.
   */
  step(dt: number, settings: PrintSettings, isTitleScreen: boolean): boolean {
    this.elapsed += dt;
    this.uniforms.uTime.value = this.elapsed;

    // Gentle turntable orbit on the Title screen
    if (isTitleScreen) {
      const r = 5.1;
      const angle = this.elapsed * 0.26 + 0.72;
      this.camera.position.set(Math.cos(angle) * r, 2.9, Math.sin(angle) * r);
      this.controls.target.set(0, 0.85, 0);
      this.controls.update();
      return false;
    }

    this.controls.update();

    // Detect player orbit gesture for Tutorial Step 1
    const az = this.controls.getAzimuthalAngle();
    const deltaAz = Math.abs(az - this.lastCamAzimuth);
    if (deltaAz > 0.002 && deltaAz < 1.0) {
      this.orbitAccum += deltaAz;
      if (this.orbitAccum > 0.24 && this.onOrbitCallback) {
        this.onOrbitCallback();
      }
    }
    this.lastCamAzimuth = az;

    // Slice & Preview nozzle animation
    if (this.mode === 'slice') {
      if (this.sliceAutoPlay) {
        this.sliceProgress += dt * 0.22;
        if (this.sliceProgress > 1.0) this.sliceProgress = 0.08;
        this.updateSliceVisuals(settings);
      }
      const sliceY = this.sliceProgress * this.partHeight;
      const nx = Math.cos(this.elapsed * 3.8) * Math.max(0.2, this.partHalfW * 0.65);
      const nz = Math.sin(this.elapsed * 5.2) * Math.max(0.2, this.partHalfD * 0.65);
      this.nozzleGroup.position.set(nx, sliceY + 0.02, nz);
    }

    // Stress / Thermal Test animation
    if (this.mode === 'testing' && this.pendingOutcome) {
      this.testTimer += dt;
      const t = THREE.MathUtils.clamp(this.testTimer / this.testDuration, 0, 1);

      if (this.currentTestType === 'thermal') {
        // Rapid thermal cycling: hot (+1) -> cold (-1) -> hot (+1)
        const thermalWave = Math.sin(t * Math.PI * 3.0);
        this.uniforms.uThermalPhase.value = thermalWave;
        const hot = thermalWave >= 0;
        this.thermalCoilMat.color.set(hot ? '#fb923c' : '#38bdf8');
        this.thermalCoilMat.emissive.set(hot ? '#f97316' : '#0ea5e9');
        this.thermalCoilMat.emissiveIntensity = 0.7 + Math.abs(thermalWave) * 1.1;
        this.bedGlowMat.color.set(hot ? '#f97316' : '#38bdf8');

        const failWarp = !this.pendingOutcome.passed && this.pendingOutcome.failureMode === 'warping';
        const targetWarp = failWarp ? 1.0 : 0.12;
        this.uniforms.uWarpAmount.value = THREE.MathUtils.smoothstep(t, 0.15, 0.92) * targetWarp;
      } else {
        // Tensile / Multi-Axis load test
        const ramp = THREE.MathUtils.smoothstep(t, 0.05, 0.85);
        this.uniforms.uStressAmount.value = ramp;
        this.forceArrowGroup.position.y =
          this.partHeight + 0.35 - ramp * 0.28 + Math.sin(this.elapsed * 18) * 0.03;

        const failedSnap =
          !this.pendingOutcome.passed &&
          (this.pendingOutcome.failureMode === 'delamination' ||
            this.pendingOutcome.failureMode === 'infill' ||
            this.pendingOutcome.failureMode === 'overhang');

        if (failedSnap && t > 0.65) {
          this.uniforms.uStressFailure.value = THREE.MathUtils.smoothstep(t, 0.65, 0.95);
          this.bedGlowMat.color.set('#f43f5e');
        } else if (this.pendingOutcome.passed && t > 0.8) {
          this.bedGlowMat.color.set('#10b981');
        }
      }

      if (this.testTimer >= this.testDuration) {
        this.mode = 'result';
        return true;
      }
    }

    return false;
  }

  render(): void {
    this.composer.render();
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    this.camera.aspect = w / h;
    // Slightly pull camera back on narrow portrait phones so the build plate fits cleanly
    this.camera.fov = w < h ? 52 : 42;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
  }

  getAnalysis(): GeometryAnalysis {
    return this.lastAnalysis;
  }

  dispose(): void {
    this.controls.dispose();
    this.renderer.dispose();
  }
}
