import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';

import type { SaveProgress, StageId, StudioGameState } from './types';
import {
  GLOSSARY_ENTRIES,
  STAGE_BRIEFINGS,
  STAGE_ORDER,
  TUTORIAL_STEPS,
} from './education';
import { StudioAudio } from './audio';
import { Inspector2D } from './inspector2d';
import { StageManager } from './stages/StageManager';
import { warmupShaders } from './shaderWarmup';

const DEFAULT_SAVE: SaveProgress = {
  schemaVersion: 1,
  clearedStages: [],
  currentStage: 'projection',
  score: 0,
  tutorialDone: false,
};

class ShaderPipelineStudio {
  private canvas = document.getElementById('three-canvas') as HTMLCanvasElement;
  private inspectorCanvas = document.getElementById('inspector-canvas') as HTMLCanvasElement;
  private workspaceEl = document.getElementById('workspace') as HTMLElement;
  private viewportEl = document.getElementById('viewport-pane') as HTMLElement;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private timer = new THREE.Timer();
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();

  private stages!: StageManager;
  private inspector2d!: Inspector2D;
  private audio = new StudioAudio();

  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private paused = false;
  private wireframe = false;
  private splitView = true;
  private score = 0;
  private clearedStages = new Set<StageId>();
  private seenBriefings = new Set<StageId>();
  private tutorialDone = false;
  private tutorialIndex = 0;

  private fps = 60;
  private frameMs = 16.6;
  private fpsAccumTime = 0;
  private fpsFrames = 0;
  private elapsed = 0;
  private prevRayHit = false;
  private toastTimer = 0;

  // Pointer tap detection (distinguish click from orbit drag)
  private downPos = { x: 0, y: 0 };

  async boot(): Promise<void> {
    this.initThree();
    this.inspector2d = new Inspector2D(this.inspectorCanvas);
    this.stages = new StageManager();
    this.scene.add(this.stages.root);

    this.populateGlossary();
    this.bindUI();
    this.exposeWindowGame();

    const [saved] = await Promise.all([
      this.hydrateSave(),
      this.loadStudioAssets(),
      this.audio.init(),
    ]);

    this.clearedStages = new Set(saved.clearedStages);
    this.score = saved.score;
    this.tutorialDone = saved.tutorialDone;
    this.selectStage(saved.currentStage, false);

    // Async WebGL2 shader warm-up behind Start gate
    await warmupShaders({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
    });

    const startBtn = document.getElementById('btn-start') as HTMLButtonElement;
    startBtn.disabled = false;
    startBtn.dataset.gate = 'ready';
    startBtn.textContent = this.clearedStages.size > 0 ? 'Resume Studio Lab' : 'Enter Shader Studio';

    registerAutoSave(() => ({
      shader_studio_save: this.buildSaveSnapshot(),
    }), { intervalMs: 12000 });

    this.handleResize();
    requestAnimationFrame((t) => this.loop(t));
  }

  private initThree(): void {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#090e18');
    this.scene.fog = new THREE.FogExp2('#090e18', 0.042);

    this.camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.15, 60);
    this.camera.position.set(4.3, 3.25, 5.2);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.target.set(0, 1.35, 0);
    this.controls.minDistance = 2.8;
    this.controls.maxDistance = 12.0;
    this.controls.maxPolarAngle = Math.PI * 0.485;

    // Balanced 3-point studio lighting rig (constant light count!)
    const hemi = new THREE.HemisphereLight(0xcbe8ff, 0x1e293b, 1.45);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 2.5);
    key.position.set(5.5, 8.5, 6.0);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 24;
    key.shadow.camera.left = -6;
    key.shadow.camera.right = 6;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -6;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x22d3ee, 0.95);
    rim.position.set(-5.0, 4.5, -5.0);
    this.scene.add(rim);

    // Subtle atmospheric gradient sky dome
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color('#091326') },
        uHorizon: { value: new THREE.Color('#132238') },
        uGround: { value: new THREE.Color('#070b12') },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, -1.0, 1.0);
          vec3 col = h >= 0.0
            ? mix(uHorizon, uZenith, pow(max(h, 0.0001), 0.6))
            : mix(uHorizon, uGround, pow(max(-h, 0.0001), 0.5));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(32, 24, 16), skyMat));

    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.showToast('WebGL context lost — please reload if frozen.');
    });
    window.addEventListener('resize', () => this.handleResize());
  }

  private async loadStudioAssets(): Promise<void> {
    // 1. Studio floor with generated blueprint grid texture
    const texLoader = new THREE.TextureLoader();
    const floorTex = await texLoader.loadAsync('assets/textures/studio_floor_grid.png').catch(() => null);
    if (floorTex) {
      floorTex.colorSpace = THREE.SRGBColorSpace;
      floorTex.wrapS = THREE.RepeatWrapping;
      floorTex.wrapT = THREE.RepeatWrapping;
      floorTex.repeat.set(9, 9);
    }
    const floorMat = new THREE.MeshStandardMaterial({
      color: floorTex ? 0xffffff : 0x161b24,
      map: floorTex ?? undefined,
      roughness: 0.72,
      metalness: 0.22,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // 2. Blender .glb Studio Turntable Pedestal
    const gltfLoader = new GLTFLoader();
    try {
      const gltf = await gltfLoader.loadAsync('assets/models/studio_pedestal.glb');
      gltf.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      this.scene.add(gltf.scene);
    } catch {
      // Safe fallback if GLB fails
      const fallback = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 3.4, 0.36, 24),
        new THREE.MeshStandardMaterial({ color: 0x182234, metalness: 0.5, roughness: 0.35 }),
      );
      fallback.position.y = 0.18;
      fallback.receiveShadow = true;
      this.scene.add(fallback);
    }
  }

  private async hydrateSave(): Promise<SaveProgress> {
    const raw = await loadState<Partial<SaveProgress> | null>('shader_studio_save', null);
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_SAVE };
    const validStages = Array.isArray(raw.clearedStages)
      ? raw.clearedStages.filter((s): s is StageId => STAGE_ORDER.includes(s as StageId))
      : [];
    const cur = STAGE_ORDER.includes(raw.currentStage as StageId)
      ? (raw.currentStage as StageId)
      : 'projection';
    return {
      schemaVersion: 1,
      clearedStages: validStages,
      currentStage: cur,
      score: Number.isFinite(raw.score) ? Number(raw.score) : 0,
      tutorialDone: Boolean(raw.tutorialDone),
    };
  }

  private buildSaveSnapshot(): SaveProgress {
    return {
      schemaVersion: 1,
      clearedStages: Array.from(this.clearedStages),
      currentStage: this.stages.getStage(),
      score: this.score,
      tutorialDone: this.tutorialDone,
    };
  }

  private persistSave(): void {
    void saveState('shader_studio_save', this.buildSaveSnapshot());
  }

  private bindUI(): void {
    // Device-aware orbit hint
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const hintEl = document.getElementById('vp-orbit-hint');
    if (hintEl && isCoarse) {
      hintEl.textContent = 'Drag to Orbit • Pinch to Zoom • Tap Faces in Stage 3';
    }

    // Start Button
    const startBtn = document.getElementById('btn-start') as HTMLButtonElement;
    startBtn.addEventListener('click', () => this.startGame());

    // Top bar actions
    document.getElementById('btn-learn')?.addEventListener('click', () => {
      this.audio.play('click');
      this.showStageBriefing(this.stages.getStage());
    });
    document.getElementById('btn-glossary')?.addEventListener('click', () => {
      this.audio.play('click');
      document.getElementById('glossary-modal')?.classList.remove('hidden');
    });
    document.getElementById('btn-close-glossary')?.addEventListener('click', () => {
      this.audio.play('click');
      document.getElementById('glossary-modal')?.classList.add('hidden');
    });

    const muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
    const syncMuteLabel = () => {
      muteBtn.textContent = this.audio.isMuted() ? 'Audio: OFF' : 'Audio: ON';
      muteBtn.classList.toggle('active', !this.audio.isMuted());
    };
    syncMuteLabel();
    muteBtn.addEventListener('click', () => {
      this.audio.toggleMute();
      syncMuteLabel();
    });

    // Viewport toolbar
    document.getElementById('btn-wireframe')?.addEventListener('click', () => this.toggleWireframe());
    document.getElementById('btn-split')?.addEventListener('click', () => this.toggleSplitView());
    document.getElementById('btn-reset-cam')?.addEventListener('click', () => {
      this.audio.play('click');
      this.resetCameraForStage(this.stages.getStage());
    });

    // Verify Pipeline CTA
    document.getElementById('btn-verify')?.addEventListener('click', () => {
      this.verifyCurrentStage();
    });

    // 3D Viewport raycast click for Stage 3 inverted face flipping
    this.canvas.addEventListener('pointerdown', (e) => {
      this.downPos = { x: e.clientX, y: e.clientY };
    });
    this.canvas.addEventListener('pointerup', (e) => {
      if (this.screen !== 'playing') return;
      const dist = Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y);
      if (dist > 8) return; // Was an orbit drag
      this.handleViewportTap(e.clientX, e.clientY);
    });

    // Keyboard shortcuts (orbit camera with Arrows/A/D, toggle wireframe with W, switch stages with 1-4)
    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing') return;
      if (e.key === 'w' || e.key === 'W') {
        this.toggleWireframe();
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.orbitCameraStep(-0.18);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.orbitCameraStep(0.18);
      } else if (e.key === 'ArrowUp') {
        this.camera.position.y = Math.min(7.5, this.camera.position.y + 0.25);
        this.controls.update();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        this.camera.position.y = Math.max(0.8, this.camera.position.y - 0.25);
        this.controls.update();
      } else if (e.key === ' ') {
        e.preventDefault();
        this.toggleWireframe();
      } else if (e.key === '1') {
        this.selectStage('projection', true);
      } else if (e.key === '2') {
        this.selectStage('zbuffer', true);
      } else if (e.key === '3') {
        this.selectStage('normals', true);
      } else if (e.key === '4') {
        this.selectStage('raytracing', true);
      }
    });
  }

  private orbitCameraStep(deltaAngle: number): void {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const cos = Math.cos(deltaAngle);
    const sin = Math.sin(deltaAngle);
    const nx = offset.x * cos - offset.z * sin;
    const nz = offset.x * sin + offset.z * cos;
    offset.x = nx;
    offset.z = nz;
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
    this.syncWindowGameState();
  }

  private startGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('toggle');
    this.screen = 'playing';
    document.body.classList.remove('on-title');
    document.getElementById('title-overlay')?.classList.add('hidden');
    this.handleResize();

    if (!this.tutorialDone) {
      this.tutorialIndex = 0;
      this.showTutorialStep();
    } else {
      this.showStageBriefing(this.stages.getStage());
    }
  }

  private showTutorialStep(): void {
    const step = TUTORIAL_STEPS[this.tutorialIndex];
    const modal = document.getElementById('concept-modal')!;
    document.getElementById('modal-kicker')!.textContent = step.kicker;
    document.getElementById('modal-title')!.textContent = step.title;
    document.getElementById('modal-body')!.innerHTML = step.body;
    document.getElementById('modal-vocab')!.innerHTML = step.vocab;
    document.getElementById('modal-realworld')!.textContent = step.realWorld;

    const actions = document.getElementById('modal-actions')!;
    actions.innerHTML = '';

    const skipBtn = document.createElement('button');
    skipBtn.className = 'btn-secondary';
    skipBtn.textContent = 'Skip Tutorial';
    skipBtn.addEventListener('click', () => {
      this.audio.play('click');
      this.tutorialDone = true;
      modal.classList.add('hidden');
      this.persistSave();
      this.showStageBriefing(this.stages.getStage());
    });

    const nextBtn = document.createElement('button');
    nextBtn.className = 'btn-primary';
    nextBtn.textContent = step.cta;
    nextBtn.addEventListener('click', () => {
      this.audio.play('click');
      this.tutorialIndex++;
      if (this.tutorialIndex < TUTORIAL_STEPS.length) {
        this.showTutorialStep();
      } else {
        this.tutorialDone = true;
        modal.classList.add('hidden');
        this.persistSave();
        this.showStageBriefing(this.stages.getStage());
      }
    });

    actions.append(skipBtn, nextBtn);
    modal.classList.remove('hidden');
  }

  private showStageBriefing(stage: StageId): void {
    const b = STAGE_BRIEFINGS[stage];
    this.seenBriefings.add(stage);
    const modal = document.getElementById('concept-modal')!;
    document.getElementById('modal-kicker')!.textContent = b.tag;
    document.getElementById('modal-title')!.textContent = b.modalTitle;
    document.getElementById('modal-body')!.textContent = b.modalBody;
    document.getElementById('modal-vocab')!.innerHTML = b.vocabHtml;
    document.getElementById('modal-realworld')!.textContent = b.realWorld;

    const actions = document.getElementById('modal-actions')!;
    actions.innerHTML = '';
    const okBtn = document.createElement('button');
    okBtn.className = 'btn-primary';
    okBtn.textContent = 'Start Debugging →';
    okBtn.addEventListener('click', () => {
      this.audio.play('click');
      modal.classList.add('hidden');
    });
    actions.append(okBtn);
    modal.classList.remove('hidden');
  }

  private showStageCelebration(stage: StageId): void {
    const b = STAGE_BRIEFINGS[stage];
    const idx = STAGE_ORDER.indexOf(stage);
    const allCleared = this.clearedStages.size >= STAGE_ORDER.length;
    const modal = document.getElementById('concept-modal')!;

    document.getElementById('modal-kicker')!.textContent = allCleared
      ? 'PIPELINE MASTERED // 60 FPS CLEAN RENDER'
      : 'CLEAN FRAME VERIFIED // 60 FPS';
    document.getElementById('modal-title')!.textContent = allCleared
      ? 'All 4 Graphics Stages Mastered!'
      : `${b.title} — Clean Render!`;
    document.getElementById('modal-body')!.textContent = allCleared
      ? `Outstanding work, Pipeline Artist! You debugged 3D vertex projection, Z-buffer sorting, surface normals, and ray-traced reflections with a studio score of ${this.score}. You can freely jump to any stage to experiment further.`
      : `Every glitch in ${b.title} is fixed and your frame renders cleanly at 60 FPS! Ready for the next stage of the graphics pipeline?`;
    document.getElementById('modal-vocab')!.innerHTML = b.vocabHtml;
    document.getElementById('modal-realworld')!.textContent = b.realWorld;

    const actions = document.getElementById('modal-actions')!;
    actions.innerHTML = '';

    const stayBtn = document.createElement('button');
    stayBtn.className = 'btn-secondary';
    stayBtn.textContent = 'Keep Exploring';
    stayBtn.addEventListener('click', () => {
      this.audio.play('click');
      modal.classList.add('hidden');
    });
    actions.append(stayBtn);

    if (idx < STAGE_ORDER.length - 1) {
      const nextStage = STAGE_ORDER[idx + 1];
      const nextBtn = document.createElement('button');
      nextBtn.className = 'btn-primary';
      nextBtn.textContent = `Next: ${STAGE_BRIEFINGS[nextStage].shortName} →`;
      nextBtn.addEventListener('click', () => {
        this.audio.play('toggle');
        modal.classList.add('hidden');
        this.selectStage(nextStage, true);
      });
      actions.append(nextBtn);
    }

    modal.classList.remove('hidden');
  }

  private populateGlossary(): void {
    const list = document.getElementById('glossary-list')!;
    list.innerHTML = '';
    for (const item of GLOSSARY_ENTRIES) {
      const div = document.createElement('div');
      div.className = 'glossary-entry';
      div.innerHTML = `<h4>${item.term}</h4><p>${item.plain}</p>`;
      list.appendChild(div);
    }
  }

  public selectStage(stage: StageId, showPopupIfNew = true): void {
    this.stages.setStage(stage);
    this.stages.applyStageState(this.camera);
    this.resetCameraForStage(stage);
    this.renderStageNav();
    this.renderInspectorControls();
    this.refreshDiagnosticsUI();
    this.persistSave();

    if (showPopupIfNew && this.screen === 'playing' && !this.seenBriefings.has(stage)) {
      this.showStageBriefing(stage);
    }
  }

  private resetCameraForStage(stage: StageId): void {
    if (stage === 'projection') {
      this.camera.position.set(4.1, 3.0, 4.9);
      this.controls.target.set(0, 1.35, 0);
    } else if (stage === 'zbuffer') {
      this.camera.position.set(0.35, 1.85, 4.65);
      this.controls.target.set(0, 1.5, 0);
    } else if (stage === 'normals') {
      this.camera.position.set(3.5, 2.35, 3.9);
      this.controls.target.set(0, 1.55, 0);
    } else {
      this.camera.position.set(0.0, 5.2, 5.4);
      this.controls.target.set(0, 0.9, 0.15);
    }
    this.controls.update();
  }

  private renderStageNav(): void {
    const nav = document.getElementById('stage-nav')!;
    nav.innerHTML = '';
    const active = this.stages.getStage();
    for (const id of STAGE_ORDER) {
      const btn = document.createElement('button');
      btn.className = 'stage-pill';
      if (id === active) btn.classList.add('active');
      if (this.clearedStages.has(id)) btn.classList.add('cleared');
      btn.innerHTML = `<span class="dot"></span>${STAGE_BRIEFINGS[id].shortName}`;
      btn.addEventListener('click', () => {
        this.audio.play('click');
        this.selectStage(id, true);
      });
      nav.appendChild(btn);
    }
  }

  private renderInspectorControls(): void {
    const stage = this.stages.getStage();
    const b = STAGE_BRIEFINGS[stage];
    document.getElementById('pane-stage-tag')!.textContent = b.tag;
    document.getElementById('pane-score-tag')!.textContent = `SCORE: ${this.score}`;
    document.getElementById('stage-title')!.textContent = b.title;
    document.getElementById('stage-goal')!.textContent = b.goal;

    const container = document.getElementById('stage-controls')!;
    container.innerHTML = '';

    const makeSlider = (
      label: string,
      hint: string,
      min: number,
      max: number,
      step: number,
      value: number,
      fmt: (v: number) => string,
      onChange: (v: number) => void,
    ) => {
      const card = document.createElement('div');
      card.className = 'ctrl-card';
      const valSpan = document.createElement('span');
      valSpan.className = 'ctrl-val';
      valSpan.textContent = fmt(value);

      const row = document.createElement('div');
      row.className = 'ctrl-row';
      const lbl = document.createElement('span');
      lbl.textContent = label;
      row.append(lbl, valSpan);

      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(value);
      input.addEventListener('input', () => {
        const v = parseFloat(input.value);
        valSpan.textContent = fmt(v);
        onChange(v);
        this.audio.play('tick', { volume: 0.25 });
        this.stages.applyStageState(this.camera);
        this.refreshDiagnosticsUI();
      });

      const hintEl = document.createElement('div');
      hintEl.className = 'ctrl-hint';
      hintEl.textContent = hint;

      card.append(row, input, hintEl);
      container.appendChild(card);
    };

    if (stage === 'projection') {
      makeSlider(
        'Camera Field of View (FOV)',
        'Lower the wide fish-eye distortion into a natural 44°–56° studio lens.',
        30, 105, 1, this.stages.s1.fov,
        (v) => `${Math.round(v)}°`,
        (v) => { this.stages.s1.fov = v; },
      );
      makeSlider(
        'Vertex Projection Skew',
        'Center the shear matrix back to 0.00 so vertical edges stand straight.',
        -0.5, 0.5, 0.01, this.stages.s1.skew,
        (v) => v.toFixed(2),
        (v) => { this.stages.s1.skew = v; },
      );
      makeSlider(
        'Near Clip Distance',
        'Pull the near clip plane closer (≤ 0.65m) so the front tower stops slicing off.',
        0.1, 4.0, 0.05, this.stages.s1.nearClip,
        (v) => `${v.toFixed(2)}m`,
        (v) => { this.stages.s1.nearClip = v; },
      );
    } else if (stage === 'zbuffer') {
      makeSlider(
        'Back Plate Depth (Cyan)',
        'Push the largest cyan plate farthest back (negative Z).',
        -0.28, 0.28, 0.01, this.stages.s2.backZ,
        (v) => `${v.toFixed(2)}`,
        (v) => { this.stages.s2.backZ = v; },
      );
      makeSlider(
        'Mid Frame Depth (Amber)',
        'Place the amber frame cleanly in the middle between Back and Front.',
        -0.28, 0.28, 0.01, this.stages.s2.midZ,
        (v) => `${v.toFixed(2)}`,
        (v) => { this.stages.s2.midZ = v; },
      );
      makeSlider(
        'Front Emblem Depth (Emerald)',
        'Bring the smallest emerald seal forward so it never ties with Mid.',
        -0.28, 0.28, 0.01, this.stages.s2.frontZ,
        (v) => `${v.toFixed(2)}`,
        (v) => { this.stages.s2.frontZ = v; },
      );

      // Precision segmented control
      const precCard = document.createElement('div');
      precCard.className = 'ctrl-card';
      precCard.innerHTML = `<div class="ctrl-row"><span>Z-Buffer Precision</span><span class="ctrl-val" id="prec-val">${this.stages.s2.precisionBits}-bit</span></div>`;
      const seg = document.createElement('div');
      seg.className = 'seg-group';
      ([8, 16, 24] as const).forEach((bits) => {
        const bEl = document.createElement('button');
        bEl.className = 'seg-btn' + (this.stages.s2.precisionBits === bits ? ' active' : '');
        bEl.textContent = `${bits}-bit`;
        bEl.addEventListener('click', () => {
          this.stages.s2.precisionBits = bits;
          this.audio.play('toggle');
          this.stages.applyStageState(this.camera);
          this.renderInspectorControls();
          this.refreshDiagnosticsUI();
        });
        seg.appendChild(bEl);
      });
      const pHint = document.createElement('div');
      pHint.className = 'ctrl-hint';
      pHint.textContent = 'Higher bit-depth gives the GPU millions of depth steps to prevent Z-fighting.';
      precCard.append(seg, pHint);
      container.appendChild(precCard);
    } else if (stage === 'normals') {
      const card = document.createElement('div');
      card.className = 'ctrl-card';
      card.innerHTML = `<div class="ctrl-row"><span>Crystal Surface Normals</span><span class="ctrl-val">Tap 3D Faces or Buttons</span></div>`;
      const grid = document.createElement('div');
      grid.className = 'face-grid';

      this.stages.s3.inverted.forEach((isInv, idx) => {
        const fb = document.createElement('button');
        fb.className = 'face-btn' + (isInv ? '' : ' clean');
        fb.innerHTML = `<span>Face #${idx + 1}</span><span>${isInv ? 'INVERTED' : 'CLEAN'}</span>`;
        fb.addEventListener('click', () => {
          const nowClean = this.stages.flipStage3Face(idx);
          this.audio.play(nowClean ? 'flip' : 'error');
          this.renderInspectorControls();
          this.refreshDiagnosticsUI();
        });
        grid.appendChild(fb);
      });

      const arrowToggle = document.createElement('button');
      arrowToggle.className = 'seg-btn' + (this.stages.s3.showArrows ? ' active' : '');
      arrowToggle.style.marginTop = '4px';
      arrowToggle.textContent = this.stages.s3.showArrows ? 'Normal Vector Arrows: VISIBLE' : 'Normal Vector Arrows: HIDDEN';
      arrowToggle.addEventListener('click', () => {
        this.stages.s3.showArrows = !this.stages.s3.showArrows;
        this.audio.play('toggle');
        this.stages.applyStageState(this.camera);
        this.renderInspectorControls();
      });

      const hint = document.createElement('div');
      hint.className = 'ctrl-hint';
      hint.textContent = 'Red arrows point inward (dark face). Flip every face outward (green) so light shades it smoothly!';
      card.append(grid, arrowToggle, hint);
      container.appendChild(card);
    } else if (stage === 'raytracing') {
      makeSlider(
        'Light Emitter Angle',
        'Aim the primary cyan light ray toward Mirror M1.',
        -55, 55, 1, this.stages.s4.emitterAngle,
        (v) => `${Math.round(v)}°`,
        (v) => { this.stages.s4.emitterAngle = v; this.checkRayLockSound(); },
      );
      makeSlider(
        'Mirror M1 Angle',
        'Reflect the cyan ray across the studio toward Mirror M2.',
        -65, 65, 1, this.stages.s4.mirrorAAngle,
        (v) => `${Math.round(v)}°`,
        (v) => { this.stages.s4.mirrorAAngle = v; this.checkRayLockSound(); },
      );
      makeSlider(
        'Mirror M2 Angle',
        'Bounce the amber ray cleanly into the glowing Crystal Core.',
        -75, 65, 1, this.stages.s4.mirrorBAngle,
        (v) => `${Math.round(v)}°`,
        (v) => { this.stages.s4.mirrorBAngle = v; this.checkRayLockSound(); },
      );
      makeSlider(
        'Area-Light Shadow Softness',
        'Widen the virtual studio light radius (≥ 55%) to feather the harsh shadow edge.',
        0, 100, 1, this.stages.s4.shadowSoftness,
        (v) => `${Math.round(v)}%`,
        (v) => { this.stages.s4.shadowSoftness = v; },
      );
    }
  }

  private checkRayLockSound(): void {
    this.stages.applyStageState(this.camera);
    if (this.stages.s4.rayHitsTarget && !this.prevRayHit) {
      this.audio.play('ray');
      this.showToast('Ray Bounce Locked onto Crystal Core!');
    }
    this.prevRayHit = this.stages.s4.rayHitsTarget;
  }

  private refreshDiagnosticsUI(): void {
    const checks = this.stages.getDiagnostics();
    const list = document.getElementById('diag-list')!;
    list.innerHTML = '';
    for (const c of checks) {
      const row = document.createElement('div');
      row.className = 'diag-item ' + (c.ok ? 'ok' : 'glitch');
      row.innerHTML = `<span>${c.label}</span><span class="diag-status">${c.ok ? '✓ ' : '⚠ '}${c.detail}</span>`;
      list.appendChild(row);
    }

    const allOk = checks.every((c) => c.ok);
    const verifyBtn = document.getElementById('btn-verify') as HTMLButtonElement;
    verifyBtn.classList.toggle('ready', allOk);
    verifyBtn.textContent = allOk
      ? '✓ Verify Pipeline & Render Clean Frame'
      : 'Verify Pipeline (Fix Amber Glitches First)';
  }

  private handleViewportTap(clientX: number, clientY: number): void {
    if (this.stages.getStage() !== 'normals') return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.stages.getStage3Pickables(), false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.stage3FaceIndex;
      if (typeof idx === 'number') {
        const nowClean = this.stages.flipStage3Face(idx);
        this.audio.play(nowClean ? 'flip' : 'error');
        this.showToast(nowClean ? `Face #${idx + 1} Normal Flipped Outward!` : `Face #${idx + 1} Inverted`);
        this.renderInspectorControls();
        this.refreshDiagnosticsUI();
      }
    }
  }

  public toggleWireframe(): void {
    this.wireframe = !this.wireframe;
    this.stages.setWireframe(this.wireframe);
    this.audio.play('toggle');
    const btn = document.getElementById('btn-wireframe')!;
    btn.textContent = this.wireframe ? 'Wireframe: ON' : 'Wireframe: OFF';
    btn.classList.toggle('active', this.wireframe);
    document.getElementById('vp-mode-chip')!.textContent = this.wireframe
      ? 'VIEW: WIREFRAME MESH'
      : 'VIEW: RENDERED SOLID';
  }

  private toggleSplitView(): void {
    this.splitView = !this.splitView;
    this.workspaceEl.classList.toggle('single-view', !this.splitView);
    this.audio.play('click');
    const btn = document.getElementById('btn-split')!;
    btn.textContent = this.splitView ? 'Split View: ON' : 'Split View: OFF';
    btn.classList.toggle('active', this.splitView);
    this.handleResize();
  }

  public verifyCurrentStage(): boolean {
    const stage = this.stages.getStage();
    if (!this.stages.isStageClean(stage)) {
      this.audio.play('error');
      this.showToast('Some pipeline checks still have glitches — check the amber badges!');
      return false;
    }

    const firstClear = !this.clearedStages.has(stage);
    this.clearedStages.add(stage);
    if (firstClear) {
      this.score += 250;
    }
    this.audio.play('fanfare');
    this.renderStageNav();
    document.getElementById('pane-score-tag')!.textContent = `SCORE: ${this.score}`;
    this.persistSave();
    this.showStageCelebration(stage);
    return true;
  }

  private showToast(msg: string): void {
    const el = document.getElementById('toast')!;
    el.textContent = msg;
    el.classList.add('show');
    this.toastTimer = 2.6;
  }

  private handleResize(): void {
    if (!this.renderer || !this.camera) return;
    const rect = this.viewportEl.getBoundingClientRect();
    const w = Math.max(160, Math.floor(rect.width));
    const h = Math.max(160, Math.floor(rect.height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.inspector2d?.resize();
  }

  private stepSimulation(dt: number): void {
    if (this.paused) return;
    this.elapsed += dt;
    this.stages.update(dt);

    if (this.screen === 'title') {
      // Gentle showcase orbit on title screen
      const a = this.elapsed * 0.25;
      this.camera.position.set(Math.cos(a) * 5.6, 3.1, Math.sin(a) * 5.6);
      this.camera.lookAt(0, 1.35, 0);
    } else {
      this.controls.update();
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        document.getElementById('toast')?.classList.remove('show');
      }
    }
  }

  private loop(nowMs: number): void {
    requestAnimationFrame((t) => this.loop(t));
    this.timer.update(nowMs);
    const rawDt = this.timer.getDelta();
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    // Update 2D Inspector Canvas when Split View is open
    if (this.splitView) {
      this.inspector2d.render({
        stage: this.stages.getStage(),
        time: this.elapsed,
        wireframe: this.wireframe,
        s1: this.stages.s1,
        s2: this.stages.s2,
        s3: this.stages.s3,
        s4: this.stages.s4,
        rayPoints: this.stages.s4RayPoints2D,
        mirrorAPos: { x: this.stages.s4MirrorAPos.x, z: this.stages.s4MirrorAPos.z },
        mirrorBPos: { x: this.stages.s4MirrorBPos.x, z: this.stages.s4MirrorBPos.z },
        targetPos: { x: this.stages.s4TargetPos.x, z: this.stages.s4TargetPos.z },
        emitterPos: { x: this.stages.s4EmitterPos.x, z: this.stages.s4EmitterPos.z },
      });
    }

    // Smooth FPS / Frame-Time HUD counter
    this.fpsAccumTime += rawDt;
    this.fpsFrames++;
    if (this.fpsAccumTime >= 0.35) {
      const avgDt = this.fpsAccumTime / Math.max(1, this.fpsFrames);
      this.fps = Math.min(120, Math.max(1, Math.round(1 / Math.max(avgDt, 0.001))));
      this.frameMs = Math.round(avgDt * 1000 * 10) / 10;
      const fpsEl = document.getElementById('fps-val');
      const msEl = document.getElementById('ms-val');
      if (fpsEl) fpsEl.textContent = `${this.fps} FPS`;
      if (msEl) msEl.textContent = `${this.frameMs.toFixed(1)} ms`;
      this.fpsAccumTime = 0;
      this.fpsFrames = 0;
    }

    this.syncWindowGameState();
  }

  private syncWindowGameState(): void {
    if (!window.game) return;
    const stage = this.stages.getStage();
    const clean = this.stages.isStageClean(stage);
    const s: StudioGameState = {
      screen: this.screen,
      score: this.score,
      lives: 3,
      stage,
      stageIndex: STAGE_ORDER.indexOf(stage),
      wireframe: this.wireframe,
      splitView: this.splitView,
      clearedStages: Array.from(this.clearedStages),
      allDiagnosticsClean: clean,
      fps: this.fps,
      frameMs: this.frameMs,
      player: {
        stage,
        wireframe: this.wireframe,
        stageClean: clean,
      },
    };
    window.game.state = s;
  }

  private exposeWindowGame(): void {
    window.game = {
      state: {
        screen: 'title',
        score: 0,
        lives: 3,
        stage: 'projection',
        stageIndex: 0,
        wireframe: false,
        splitView: true,
        clearedStages: [],
        allDiagnosticsClean: false,
        fps: 60,
        frameMs: 16.6,
        player: { stage: 'projection', wireframe: false, stageClean: false },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(1 / 60);
        }
        this.syncWindowGameState();
      },
      pause: () => { this.paused = true; },
      resume: () => { this.paused = false; },
      selectStage: (id: StageId) => {
        this.selectStage(id, false);
        this.syncWindowGameState();
      },
      solveCurrentStage: () => {
        this.stages.solveStage(this.stages.getStage(), this.camera);
        this.renderInspectorControls();
        this.refreshDiagnosticsUI();
        this.syncWindowGameState();
      },
      verifyCurrentStage: () => {
        const ok = this.verifyCurrentStage();
        this.syncWindowGameState();
        return ok;
      },
      toggleWireframe: () => {
        this.toggleWireframe();
        this.syncWindowGameState();
      },
    };
  }
}

const studio = new ShaderPipelineStudio();
void studio.boot();
