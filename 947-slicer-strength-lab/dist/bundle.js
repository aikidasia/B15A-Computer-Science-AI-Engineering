// src/main.ts
import * as THREE5 from "three";

// ../opt/pillowfort/web-kit/platform.ts
var HOST_STORAGE_TIMEOUT_MS = 2e3;
var timedOutStorages = /* @__PURE__ */ new WeakSet();
function getPillowfort() {
  return globalThis.pillowfort;
}
function callHostStorage(storage, fn) {
  if (timedOutStorages.has(storage)) {
    return Promise.reject(new Error("Host storage timed out"));
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      timedOutStorages.add(storage);
      console.warn(
        "[web-kit] host storage timed out; falling back to localStorage for this session."
      );
      reject(new Error("Host storage timed out"));
    }, HOST_STORAGE_TIMEOUT_MS);
    Promise.resolve().then(fn).then(
      (value) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          resolve(value);
        }
      },
      (err) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          reject(err);
        }
      }
    );
  });
}
function readLocalStorage(key, defaultValue) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (raw === null || raw === void 0) return defaultValue;
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}
function writeLocalStorage(key, value) {
  try {
    if (value === void 0) {
      globalThis.localStorage?.removeItem(key);
      return;
    }
    const serialized = JSON.stringify(value);
    if (serialized !== void 0) {
      globalThis.localStorage?.setItem(key, serialized);
    }
  } catch {
  }
}
async function loadState(key, defaultValue) {
  const storage = getPillowfort()?.storage;
  if (storage?.get) {
    try {
      const value = await callHostStorage(
        storage,
        () => storage.get(key, defaultValue)
      );
      return value === null || value === void 0 ? defaultValue : value;
    } catch {
    }
  }
  return readLocalStorage(key, defaultValue);
}
async function saveState(key, value) {
  const storage = getPillowfort()?.storage;
  if (storage?.set) {
    try {
      return await callHostStorage(storage, () => storage.set(key, value));
    } catch {
    }
  }
  writeLocalStorage(key, value);
  return value;
}

// src/challenges.ts
var CONCEPT_CARDS = {
  anisotropic: {
    id: "anisotropic",
    title: "Anisotropic Strength & Layer Lines",
    tag: "CORE PRINCIPLE",
    kidSummary: "Think of a 3D print like a stack of pancakes glued together\u2014or wood grain! Plastic fibers are super strong when pulled ALONG the flat layers, but much easier to snap apart BETWEEN layers (called delamination).",
    realWorldTip: "Real aerospace and robotics engineers rotate brackets before slicing so the main pulling force runs along the layer lines instead of peeling layers apart.",
    accent: "cyan"
  },
  overhangs: {
    id: "overhangs",
    title: "Overhangs & Support Scaffolds",
    tag: "PRINT GEOMETRY",
    kidSummary: "A 3D printer melts plastic layer by layer from the bottom up\u2014it cannot print in mid-air! Any downward slope steeper than 45\xB0 glows orange/red because molten plastic will droop unless you tilt the part or add Auto-Supports.",
    realWorldTip: "Tilting a bracket to 45\xB0 often lets it print cleanly with zero supports, saving plastic, print time, and cleanup work!",
    accent: "amber"
  },
  infill: {
    id: "infill",
    title: "Infill Patterns: Honeycomb, Gyroid & Grid",
    tag: "INTERNAL STRUCTURE",
    kidSummary: "Just like beehives and bird bones, 3D prints are mostly hollow inside with a smart geometric lattice called infill. 20% Honeycomb gives great strength in all directions without wasting plastic; Gyroid handles twisting from every angle; Grid is fast but weaker diagonally.",
    realWorldTip: "Printing at 100% solid rarely doubles strength\u2014it mostly wastes filament and time. Engineers usually use 15%\u201335% Honeycomb or Gyroid!",
    accent: "emerald"
  },
  thermal: {
    id: "thermal",
    title: "Thermal Warping & Bed Adhesion",
    tag: "THERMAL CHAMBER",
    kidSummary: "When hot plastic cools rapidly\u2014or swings between freezing cold and scorching heat\u2014it shrinks! That pulls the bottom corners upward like a curling potato chip. Adding an Adhesion Brim anchors the edges to the bed, while moderate infill (20%\u201335%) prevents heavy shrinkage.",
    realWorldTip: "Industrial printers use heated chambers, brims, and Gyroid/Honeycomb infill to keep outdoor electronics housings flat and warp-free.",
    accent: "rose"
  }
};
var TUTORIAL_STEPS = [
  {
    id: "inspect",
    title: "Step 1 of 4: Inspect Overhangs",
    instruction: "Drag in the 3D viewport to orbit around the L-Bracket. Notice the glowing orange underside\u2014that 90\xB0 overhang cannot print in mid-air!",
    mobileInstruction: "Drag with one finger to orbit around the L-Bracket and inspect the glowing orange overhang.",
    hint: "Orbit the camera slightly to continue."
  },
  {
    id: "orient",
    title: "Step 2 of 4: Tilt Pitch to 45\xB0",
    instruction: 'Click the "45\xB0 Tilt" button (or drag the Pitch slider to 45\xB0). Watch the horizontal layer lines align across the corner and the overhang warning turn green!',
    mobileInstruction: 'Tap the "45\xB0 Tilt" button to rotate the bracket and eliminate the steep overhang.',
    hint: "Set Pitch between 35\xB0 and 55\xB0."
  },
  {
    id: "slice",
    title: "Step 3 of 4: Slice & Preview Toolpaths",
    instruction: 'Click "Slice & Preview" at the bottom to peek inside the translucent shell and see the glowing 20% Honeycomb infill pattern.',
    mobileInstruction: 'Tap "Slice & Preview" below to inspect the glowing layers and 20% Honeycomb infill.',
    hint: "Open Slice & Preview to see the internal toolpaths."
  },
  {
    id: "test",
    title: "Step 4 of 4: Run the Load Test",
    instruction: 'Press "Run Load Test" to apply real tensile force to your bracket and verify whether your layer orientation survives!',
    mobileInstruction: 'Tap "Run Load Test" to test your bracket under tensile load!',
    hint: "Click Run Load Test to complete onboarding."
  }
];
var CHALLENGES = [
  {
    id: "bracket_overhang",
    index: 0,
    title: "Challenge 1: Bracket Overhang & Layer Alignment",
    shortTitle: "1. L-Bracket",
    modelUrl: "assets/models/bracket.glb",
    partName: "Structural L-Bracket",
    testType: "tensile",
    testButtonLabel: "Run Load Test",
    briefing: "This wall-mounted L-Bracket carries a heavy diagonal pull across its corner. Right now its horizontal arm has a 90\xB0 overhang and weak layer alignment. Tilt Pitch by 45\xB0 to self-support the arm and align the layer lines!",
    objectiveSummary: "Tilt Pitch ~45\xB0 \u2022 Overhang \u2264 45\xB0 \u2022 Mass \u2264 48g",
    loadAxisLocal: [0, 0.707, 0.707],
    baseShellMassG: 26,
    basePrintTimeMin: 58,
    maxMassBudgetG: 48,
    maxTimeBudgetMin: 115,
    minStrengthRequired: 74,
    minThermalRequired: 0,
    maxOverhangWithoutSupports: 48,
    initialSettings: {
      orientation: { pitch: 0, roll: 0, yaw: 0 },
      infillPattern: "honeycomb",
      infillDensity: 20,
      autoSupports: false,
      brimEnabled: false
    },
    idealPitchDeg: 45,
    introConceptId: "anisotropic",
    showBrimControl: false
  },
  {
    id: "cantilever_infill",
    index: 1,
    title: "Challenge 2: Cantilever Multi-Axis Strength",
    shortTitle: "2. Cantilever",
    modelUrl: "assets/models/cantilever.glb",
    partName: "Robot Cantilever Arm",
    testType: "multiaxis",
    testButtonLabel: "Run Multi-Axis Test",
    briefing: "A robotic crane arm faces bending and twisting forces from multiple angles. Standing upright breaks it along weak layers! Lay it flat (Pitch 0\xB0, Roll 0\xB0), pick 20%\u201335% Honeycomb or Gyroid infill, and stay within mass & time budgets.",
    objectiveSummary: "Strength \u2265 78% \u2022 Mass \u2264 54g \u2022 Time \u2264 125m",
    loadAxisLocal: [1, 0, 0],
    baseShellMassG: 31,
    basePrintTimeMin: 68,
    maxMassBudgetG: 54,
    maxTimeBudgetMin: 125,
    minStrengthRequired: 78,
    minThermalRequired: 0,
    maxOverhangWithoutSupports: 50,
    initialSettings: {
      orientation: { pitch: 0, roll: 90, yaw: 0 },
      infillPattern: "grid",
      infillDensity: 10,
      autoSupports: false,
      brimEnabled: false
    },
    idealPitchDeg: 0,
    introConceptId: "infill",
    showBrimControl: false
  },
  {
    id: "thermal_chamber",
    index: 2,
    title: "Challenge 3: Thermal Stress Chamber",
    shortTitle: "3. Thermal Chamber",
    modelUrl: "assets/models/bridge_housing.glb",
    partName: "Sensor Bridge Housing",
    testType: "thermal",
    testButtonLabel: "Run Thermal Test",
    briefing: "Rapid swings from -20\xB0C to +85\xB0C cause uneven shrinkage and corner warping! Balance 20%\u201335% Honeycomb/Gyroid infill (too dense warps more!), flip or support the bridge roof, and enable Bed Adhesion Brim to anchor the corners.",
    objectiveSummary: "Thermal \u2265 76% \u2022 Overhang/Supports OK \u2022 Mass \u2264 64g",
    loadAxisLocal: [1, 0, 0.25],
    baseShellMassG: 36,
    basePrintTimeMin: 78,
    maxMassBudgetG: 64,
    maxTimeBudgetMin: 150,
    minStrengthRequired: 68,
    minThermalRequired: 76,
    maxOverhangWithoutSupports: 48,
    initialSettings: {
      orientation: { pitch: 0, roll: 0, yaw: 0 },
      infillPattern: "grid",
      infillDensity: 80,
      autoSupports: false,
      brimEnabled: false
    },
    idealPitchDeg: 180,
    introConceptId: "thermal",
    showBrimControl: true
  }
];

// ../opt/pillowfort/web-kit/audio.ts
function clamp01(v) {
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
}
async function readSavedMute(key) {
  const val = await loadState(key, null);
  return typeof val === "boolean" ? val : null;
}
function writeSavedMute(key, muted) {
  void saveState(key, muted);
}
function createAudio(options = {}) {
  let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
  let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
  let muted = Boolean(options.muted ?? false);
  const muteStorageKey = options.muteStorageKey;
  const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
  const now = options.now ?? (() => performance.now());
  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let sfxGain = null;
  let disposed = false;
  let muteExplicitlySet = false;
  const rawBytes = /* @__PURE__ */ new Map();
  const decoded = /* @__PURE__ */ new Map();
  const pendingLoads = /* @__PURE__ */ new Map();
  const registeredKeys = /* @__PURE__ */ new Set();
  const pendingDecodes = /* @__PURE__ */ new Map();
  const lastSfxAt = /* @__PURE__ */ new Map();
  let currentBgm = null;
  let pendingBgm = null;
  let loadingBgmKey = null;
  let bgmGeneration = 0;
  if (muteStorageKey) {
    void readSavedMute(muteStorageKey).then((saved) => {
      if (!disposed && !muteExplicitlySet && saved !== null) {
        muted = saved;
        syncGains();
      }
    });
  }
  function syncGains() {
    if (masterGain) masterGain.gain.value = muted ? 0 : 1;
    if (bgmGain) bgmGain.gain.value = bgmVolume;
    if (sfxGain) sfxGain.gain.value = sfxVolume;
  }
  function ensureContext() {
    if (disposed) return null;
    if (ctx) return ctx;
    const ctor = options.createContext ?? (() => {
      const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!AudioCtx) throw new Error("AudioContext unavailable");
      return new AudioCtx();
    });
    try {
      ctx = ctor();
      masterGain = ctx.createGain();
      bgmGain = ctx.createGain();
      sfxGain = ctx.createGain();
      bgmGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      syncGains();
      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }
  async function fetchBytes(url) {
    try {
      const res = await fetch(String(url));
      if (!res.ok) return null;
      return await res.arrayBuffer();
    } catch {
      return null;
    }
  }
  async function resolveBuffer(keyOrUrl) {
    if (disposed) return null;
    const cached = decoded.get(keyOrUrl);
    if (cached) return cached;
    const inflight = pendingDecodes.get(keyOrUrl);
    if (inflight) return inflight;
    const task = (async () => {
      try {
        const pendingLoad = pendingLoads.get(keyOrUrl);
        if (pendingLoad) {
          await pendingLoad;
          if (disposed) return null;
          const afterLoad = decoded.get(keyOrUrl);
          if (afterLoad) return afterLoad;
        }
        const audioCtx = ensureContext();
        if (!audioCtx) return null;
        let bytes = rawBytes.get(keyOrUrl);
        if (!bytes) {
          if (registeredKeys.has(keyOrUrl)) return null;
          const fetched = await fetchBytes(keyOrUrl);
          if (!fetched || disposed) return null;
          bytes = fetched;
        }
        const buf = await audioCtx.decodeAudioData(bytes.slice(0));
        if (disposed) return null;
        rawBytes.delete(keyOrUrl);
        decoded.set(keyOrUrl, buf);
        return buf;
      } catch {
        rawBytes.delete(keyOrUrl);
        return null;
      } finally {
        pendingDecodes.delete(keyOrUrl);
      }
    })();
    pendingDecodes.set(keyOrUrl, task);
    return task;
  }
  function stopBgm(fadeMs = 0) {
    bgmGeneration++;
    pendingBgm = null;
    loadingBgmKey = null;
    if (!currentBgm) return;
    const active = currentBgm;
    currentBgm = null;
    try {
      if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
        const t = ctx.currentTime;
        active.gain.gain.cancelScheduledValues?.(t);
        active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
        active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
        active.source.stop(t + fadeMs / 1e3);
      } else {
        active.source.stop();
      }
    } catch {
    }
  }
  function startBgmNow(key, opts, gen) {
    loadingBgmKey = key;
    void resolveBuffer(key).then((buffer) => {
      if (gen === bgmGeneration && loadingBgmKey === key) {
        loadingBgmKey = null;
      }
      if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
        return;
      }
      if (ctx.state === "suspended") {
        pendingBgm = { key, opts };
        return;
      }
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      const targetVol = clamp01(opts.volume ?? 1);
      source.buffer = buffer;
      source.loop = opts.loop ?? true;
      source.connect(gain);
      gain.connect(bgmGain);
      const fadeMs = Math.max(0, opts.fadeMs ?? 0);
      if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
        const t = ctx.currentTime;
        gain.gain.setValueAtTime?.(0, t);
        gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
      } else {
        gain.gain.value = targetVol;
      }
      source.onended = () => {
        if (currentBgm?.source === source) {
          currentBgm = null;
        }
      };
      source.start();
      currentBgm = { key, source, gain };
    });
  }
  function playBgm(keyOrUrl, opts = {}) {
    if (disposed) return;
    if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
    stopBgm(opts.fadeMs ?? 0);
    const gen = ++bgmGeneration;
    const audioCtx = ensureContext();
    if (!audioCtx || audioCtx.state === "suspended") {
      pendingBgm = { key: keyOrUrl, opts };
      return;
    }
    startBgmNow(keyOrUrl, opts, gen);
  }
  async function unlock() {
    if (disposed) return;
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    if (audioCtx.state === "suspended") {
      try {
        await audioCtx.resume();
      } catch {
        return;
      }
    }
    if (audioCtx.state === "running") {
      abort.abort();
      if (pendingBgm && !disposed) {
        const { key, opts } = pendingBgm;
        pendingBgm = null;
        startBgmNow(key, opts, bgmGeneration);
      }
    }
  }
  const abort = new AbortController();
  const win = globalThis.window;
  if (win?.addEventListener) {
    const onGesture = () => {
      void unlock();
    };
    win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
    win.addEventListener("keydown", onGesture, { signal: abort.signal });
  }
  return {
    get context() {
      return ctx;
    },
    get bgmGain() {
      return bgmGain;
    },
    get sfxGain() {
      return sfxGain;
    },
    unlock,
    async load(tracks) {
      if (disposed) return { loaded: [], failed: Object.keys(tracks) };
      const loaded = [];
      const failed = [];
      await Promise.all(
        Object.entries(tracks).map(([key, url]) => {
          registeredKeys.add(key);
          const task = (async () => {
            const bytes = await fetchBytes(url);
            if (!bytes || disposed) {
              failed.push(key);
              return;
            }
            if (ctx) {
              try {
                const buf = await ctx.decodeAudioData(bytes.slice(0));
                if (disposed) {
                  failed.push(key);
                  return;
                }
                decoded.set(key, buf);
                loaded.push(key);
                return;
              } catch {
                failed.push(key);
                return;
              }
            }
            rawBytes.set(key, bytes);
            loaded.push(key);
          })();
          const tracked = task.finally(() => {
            if (pendingLoads.get(key) === tracked) {
              pendingLoads.delete(key);
            }
          });
          pendingLoads.set(key, tracked);
          return tracked;
        })
      );
      return { loaded, failed };
    },
    playBgm,
    stopBgm,
    playSfx(keyOrUrl, opts = {}) {
      if (disposed || muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
      const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
      const t = now();
      const prev = lastSfxAt.get(keyOrUrl);
      if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
      lastSfxAt.set(keyOrUrl, t);
      void resolveBuffer(keyOrUrl).then((buffer) => {
        if (disposed || muted || !buffer || !ctx || !sfxGain) return;
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        const baseRate = opts.rate ?? 1;
        const jitter = opts.jitter ?? 0;
        if (source.playbackRate) {
          source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
        }
        gain.gain.value = clamp01(opts.volume ?? 1);
        source.connect(gain);
        gain.connect(sfxGain);
        source.start();
      });
    },
    setMuted(next) {
      muteExplicitlySet = true;
      muted = Boolean(next);
      syncGains();
      if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
    },
    toggleMute() {
      muteExplicitlySet = true;
      muted = !muted;
      syncGains();
      if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      return muted;
    },
    isMuted: () => muted,
    setBgmVolume(volume) {
      bgmVolume = clamp01(volume);
      syncGains();
    },
    setSfxVolume(volume) {
      sfxVolume = clamp01(volume);
      syncGains();
    },
    dispose() {
      disposed = true;
      stopBgm();
      abort.abort();
      const toClose = ctx;
      ctx = null;
      masterGain = null;
      bgmGain = null;
      sfxGain = null;
      void toClose?.close?.().catch(() => {
      });
    }
  };
}

// src/audio.ts
var LabAudio = class {
  manager;
  loaded = false;
  bgmStarted = false;
  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.55,
      muteStorageKey: "slicer_strength_lab_muted",
      defaultSfxMinGapMs: 45
    });
  }
  async init() {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: "assets/audio/bgm_lab.mp3",
      click: "assets/audio/sfx_click.wav",
      rotate: "assets/audio/sfx_rotate.wav",
      slice: "assets/audio/sfx_slice.wav",
      test_start: "assets/audio/sfx_test_start.wav",
      pass: "assets/audio/sfx_pass.wav",
      fail: "assets/audio/sfx_fail.wav",
      thermal: "assets/audio/sfx_thermal.wav"
    });
  }
  unlockAndStartBgm() {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm("bgm", { loop: true, fadeMs: 700 });
    }
  }
  play(sfx, opts) {
    this.manager.unlock();
    this.manager.playSfx(sfx, {
      volume: opts?.volume ?? 0.6,
      rate: opts?.rate ?? 1,
      jitter: opts?.jitter ?? 0.04
    });
  }
  toggleMute() {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm("bgm", { loop: true, fadeMs: 500 });
    }
    return muted;
  }
  isMuted() {
    return this.manager.isMuted();
  }
  dispose() {
    this.manager.dispose();
  }
};

// src/scene3d.ts
import * as THREE4 from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

// src/slicerVisuals.ts
import * as THREE from "three";
function createSlicerShaderMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uSliceY: { value: 10 },
    uSliceActive: { value: 0 },
    uLayerFreq: { value: 34 },
    uSupportsEnabled: { value: 0 },
    uStressAmount: { value: 0 },
    uStressFailure: { value: 0 },
    uLoadDirWorld: { value: new THREE.Vector3(0, 1, 0) },
    uThermalPhase: { value: 0 },
    uWarpAmount: { value: 0 },
    uPartHeight: { value: 1.8 },
    uPartCenterY: { value: 0.9 }
  };
  const vertexShader = (
    /* glsl */
    `
    varying vec3 vWorldPos;
    varying vec3 vWorldNormal;
    varying vec3 vViewDir;
    varying float vStressLocal;

    uniform float uTime;
    uniform float uStressAmount;
    uniform float uStressFailure;
    uniform vec3 uLoadDirWorld;
    uniform float uWarpAmount;
    uniform float uPartHeight;
    uniform float uPartCenterY;

    void main() {
      vec4 worldPos4 = modelMatrix * vec4(position, 1.0);
      vec3 wp = worldPos4.xyz;
      vec3 wn = normalize(mat3(modelMatrix) * normal);

      // Normalized height above bed
      float hNorm = clamp(wp.y / max(uPartHeight, 0.2), 0.0, 1.0);

      // Elastic bending / load deflection in world space
      float bend = uStressAmount * 0.14 * hNorm * hNorm;
      wp += uLoadDirWorld * bend;

      // Delamination fracture split along middle horizontal layer plane on failure
      if (uStressFailure > 0.01 && wp.y > uPartCenterY) {
        float split = uStressFailure * 0.24;
        wp.y += split;
        wp.x += uLoadDirWorld.x * split * 0.45;
        wp.z += uLoadDirWorld.z * split * 0.45;
      }

      // Thermal corner curling warp: outer edges near the build plate lift up
      if (uWarpAmount > 0.001) {
        float radial = length(wp.xz);
        float baseProximity = 1.0 - smoothstep(0.0, max(uPartHeight * 0.65, 0.4), wp.y);
        float curl = pow(max(radial - 0.35, 0.0), 1.65) * uWarpAmount * 0.36 * (0.45 + 0.55 * baseProximity);
        wp.y += curl;
      }

      // Local stress concentration near mid-height & corners
      float midFocus = 1.0 - abs(hNorm - 0.52) * 1.4;
      vStressLocal = clamp(midFocus * 0.75 + length(wp.xz) * 0.28, 0.0, 1.0);

      vWorldPos = wp;
      vWorldNormal = wn;
      vViewDir = normalize(cameraPosition - wp);

      gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
    }
  `
  );
  const fragmentShader = (
    /* glsl */
    `
    varying vec3 vWorldPos;
    varying vec3 vWorldNormal;
    varying vec3 vViewDir;
    varying float vStressLocal;

    uniform float uTime;
    uniform float uSliceY;
    uniform float uSliceActive;
    uniform float uLayerFreq;
    uniform float uSupportsEnabled;
    uniform float uStressAmount;
    uniform float uStressFailure;
    uniform float uThermalPhase;
    uniform float uWarpAmount;

    vec3 heatmapColor(float t) {
      vec3 c0 = vec3(0.08, 0.45, 0.92); // low stress blue
      vec3 c1 = vec3(0.10, 0.85, 0.62); // emerald
      vec3 c2 = vec3(0.98, 0.76, 0.12); // amber
      vec3 c3 = vec3(0.98, 0.20, 0.16); // peak red
      if (t < 0.33) return mix(c0, c1, t / 0.33);
      if (t < 0.66) return mix(c1, c2, (t - 0.33) / 0.33);
      return mix(c2, c3, (t - 0.66) / 0.34);
    }

    void main() {
      // Slice plane clipping in Slice & Preview mode
      if (uSliceActive > 0.5 && vWorldPos.y > uSliceY) {
        discard;
      }

      vec3 N = normalize(vWorldNormal);
      vec3 origN = N;
      if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(vViewDir);

      // Studio 3-point lighting
      vec3 L1 = normalize(vec3(4.5, 7.5, 5.0));
      vec3 L2 = normalize(vec3(-5.0, 3.0, -4.0));
      float diff1 = max(dot(N, L1), 0.0);
      float diff2 = max(dot(N, L2), 0.0);
      vec3 H = normalize(L1 + V);
      float spec = pow(max(dot(N, H), 0.0), 42.0);
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);

      // Base sleek translucent cyan-blue engineering polymer
      vec3 basePolymer = vec3(0.14, 0.66, 0.88);
      vec3 shaded = basePolymer * (0.42 + 0.62 * diff1 + 0.24 * diff2) + vec3(0.55, 0.92, 1.0) * spec * 0.42;

      // Crisp world-space horizontal 3D-printed layer lines!
      float layerWave = sin(vWorldPos.y * uLayerFreq * 6.2831853);
      float layerGroove = smoothstep(0.55, 0.95, layerWave);
      float layerHighlight = smoothstep(0.82, 1.0, layerWave);
      shaded = mix(shaded * 0.82, shaded * 1.14, 1.0 - layerGroove * 0.48);
      shaded += vec3(0.15, 0.72, 0.95) * layerHighlight * 0.18;

      // Real-time steep overhang highlight (> 45 degrees from vertical, above bed)
      // Uses origN.y so downward-facing overhang roofs glow orange/red even through translucent walls!
      float overhangFactor = 0.0;
      if (vWorldPos.y > 0.07 && origN.y < -0.66 && uStressAmount < 0.05 && abs(uThermalPhase) < 0.05) {
        overhangFactor = smoothstep(-0.66, -0.78, origN.y);
        float pulse = 0.80 + 0.20 * sin(uTime * 4.8);
        vec3 warnColor = uSupportsEnabled > 0.5
          ? vec3(0.98, 0.72, 0.18) // supported amber
          : vec3(1.0, 0.26, 0.08); // unsupported warning orange-red
        shaded = mix(shaded, warnColor * (1.05 + 0.35 * pulse), overhangFactor * 0.92);
      }

      // Load test stress heatmap overlay
      if (uStressAmount > 0.01) {
        float stressVal = clamp(vStressLocal * (0.45 + 0.65 * uStressAmount + 0.35 * uStressFailure), 0.0, 1.0);
        vec3 heat = heatmapColor(stressVal);
        shaded = mix(shaded, heat * (0.72 + 0.35 * diff1) + vec3(0.15) * spec, clamp(uStressAmount * 1.1, 0.0, 0.88));
      }

      // Thermal chamber heating/cooling overlay
      if (abs(uThermalPhase) > 0.01) {
        vec3 coldCol = vec3(0.18, 0.74, 1.0);
        vec3 hotCol = vec3(1.0, 0.36, 0.10);
        vec3 thermCol = uThermalPhase > 0.0 ? hotCol : coldCol;
        float intensity = abs(uThermalPhase);
        float edgeGlow = clamp(length(vWorldPos.xz) * 0.65 + uWarpAmount * 0.5, 0.2, 1.0);
        shaded = mix(shaded, thermCol * (0.65 + 0.45 * edgeGlow), intensity * 0.72);
      }

      // Glowing Fresnel slicer rim
      vec3 rimColor = uStressFailure > 0.2
        ? vec3(1.0, 0.25, 0.2)
        : (uThermalPhase > 0.2 ? vec3(1.0, 0.55, 0.18) : vec3(0.32, 0.92, 1.0));
      shaded += rimColor * fresnel * 0.55;

      // Glowing molten active toolpath band right at the Slice & Preview cut height
      float alpha = uSliceActive > 0.5 ? 0.56 : 0.84;
      if (overhangFactor > 0.2) {
        alpha = max(alpha, 0.94);
      }
      if (uSliceActive > 0.5) {
        float distToCut = abs(vWorldPos.y - uSliceY);
        float cutRing = 1.0 - smoothstep(0.0, 0.065, distToCut);
        shaded += vec3(0.25, 0.98, 1.0) * cutRing * 1.45;
        alpha = max(alpha, cutRing * 0.96);
      }

      // Inner backface tint when sliced open (preserve overhang glow on downward roofs)
      if (!gl_FrontFacing && overhangFactor < 0.2) {
        shaded *= 0.68;
        alpha = 0.42;
      }

      gl_FragColor = vec4(shaded, alpha);
    }
  `
  );
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: true
  });
  return { material, uniforms };
}
function extractMeshSliceContour(mesh, sliceY) {
  const geom = mesh.geometry;
  const pos = geom.getAttribute("position");
  const index = geom.getIndex();
  const triCount = index ? index.count / 3 : pos.count / 3;
  const mat = mesh.matrixWorld;
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const segs = [];
  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    v0.fromBufferAttribute(pos, i0).applyMatrix4(mat);
    v1.fromBufferAttribute(pos, i1).applyMatrix4(mat);
    v2.fromBufferAttribute(pos, i2).applyMatrix4(mat);
    const pts = [];
    const edges = [
      [v0, v1],
      [v1, v2],
      [v2, v0]
    ];
    for (const [a, b] of edges) {
      const da = a.y - sliceY;
      const db = b.y - sliceY;
      if (da <= 0 && db > 0 || db <= 0 && da > 0) {
        const f = da / (da - db);
        pts.push([a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f]);
      }
    }
    if (pts.length === 2) {
      const [p0, p1] = pts;
      if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 1e-4) {
        segs.push({ x1: p0[0], z1: p0[1], x2: p1[0], z2: p1[1] });
      }
    }
  }
  return segs;
}
function isPointInsideContour(px, pz, segs) {
  let crossings = 0;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (s.z1 > pz !== s.z2 > pz) {
      const xIntersect = s.x1 + (pz - s.z1) * (s.x2 - s.x1) / (s.z2 - s.z1);
      if (px < xIntersect) crossings++;
    }
  }
  return (crossings & 1) === 1;
}
function buildInfillSliceLines(mesh, pattern, density, sliceY) {
  const positions = [];
  if (!mesh) {
    const empty = new THREE.BufferGeometry();
    empty.setAttribute("position", new THREE.Float32BufferAttribute([], 3));
    return empty;
  }
  const contour = extractMeshSliceContour(mesh, sliceY);
  if (contour.length === 0) {
    const empty = new THREE.BufferGeometry();
    empty.setAttribute("position", new THREE.Float32BufferAttribute([], 3));
    return empty;
  }
  let minX = Infinity, maxX = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const s of contour) {
    positions.push(s.x1, sliceY, s.z1, s.x2, sliceY, s.z2);
    if (s.x1 < minX) minX = s.x1;
    if (s.x1 > maxX) maxX = s.x1;
    if (s.x2 < minX) minX = s.x2;
    if (s.x2 > maxX) maxX = s.x2;
    if (s.z1 < minZ) minZ = s.z1;
    if (s.z1 > maxZ) maxZ = s.z1;
    if (s.z2 < minZ) minZ = s.z2;
    if (s.z2 > maxZ) maxZ = s.z2;
  }
  const spacing = THREE.MathUtils.lerp(0.32, 0.095, (density - 10) / 90);
  const pushClippedSeg = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 5e-3) return;
    const sub = Math.max(2, Math.ceil(len / 0.065));
    for (let i = 0; i < sub; i++) {
      const t0 = i / sub;
      const t1 = (i + 1) / sub;
      const ax = x1 + (x2 - x1) * t0;
      const az = z1 + (z2 - z1) * t0;
      const bx = x1 + (x2 - x1) * t1;
      const bz = z1 + (z2 - z1) * t1;
      const mx = (ax + bx) * 0.5;
      const mz = (az + bz) * 0.5;
      if (isPointInsideContour(mx, mz, contour)) {
        positions.push(ax, sliceY, az, bx, sliceY, bz);
      }
    }
  };
  if (pattern === "grid") {
    for (let x = minX; x <= maxX; x += spacing) {
      pushClippedSeg(x, minZ, x, maxZ);
    }
    for (let z = minZ; z <= maxZ; z += spacing) {
      pushClippedSeg(minX, z, maxX, z);
    }
  } else if (pattern === "honeycomb") {
    const r = spacing * 0.62;
    const dx = r * 1.5;
    const dz = r * Math.sqrt(3);
    let col = 0;
    for (let x = minX - r; x <= maxX + r; x += dx, col++) {
      const zOff = col % 2 * (dz * 0.5);
      for (let z = minZ - dz; z <= maxZ + dz; z += dz) {
        const cz = z + zOff;
        for (let k = 0; k < 6; k++) {
          const a0 = k * Math.PI / 3;
          const a1 = (k + 1) * Math.PI / 3;
          pushClippedSeg(
            x + Math.cos(a0) * r,
            cz + Math.sin(a0) * r,
            x + Math.cos(a1) * r,
            cz + Math.sin(a1) * r
          );
        }
      }
    }
  } else {
    const phase = sliceY * 4.2;
    const amp = spacing * 0.34;
    const steps = 18;
    for (let z = minZ; z <= maxZ; z += spacing) {
      for (let i = 0; i < steps; i++) {
        const x0 = minX + (maxX - minX) * i / steps;
        const x1 = minX + (maxX - minX) * (i + 1) / steps;
        const w0 = Math.sin(x0 * (Math.PI / spacing) + phase) * amp;
        const w1 = Math.sin(x1 * (Math.PI / spacing) + phase) * amp;
        pushClippedSeg(x0, z + w0, x1, z + w1);
      }
    }
    for (let x = minX; x <= maxX; x += spacing) {
      for (let i = 0; i < steps; i++) {
        const z0 = minZ + (maxZ - minZ) * i / steps;
        const z1 = minZ + (maxZ - minZ) * (i + 1) / steps;
        const w0 = Math.cos(z0 * (Math.PI / spacing) - phase) * amp;
        const w1 = Math.cos(z1 * (Math.PI / spacing) - phase) * amp;
        pushClippedSeg(x + w0, z0, x + w1, z1);
      }
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geom;
}
function createPrintBedTexture() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0f1722";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "rgba(255,255,255,0.015)";
  for (let y = 0; y < size; y += 4) {
    ctx.fillRect(0, y, size, 1);
  }
  ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
  ctx.lineWidth = 1;
  const minorStep = size / 20;
  for (let i = 0; i <= 20; i++) {
    const p = i * minorStep;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(56, 189, 248, 0.36)";
  ctx.lineWidth = 2;
  const majorStep = size / 4;
  for (let i = 0; i <= 4; i++) {
    const p = i * majorStep;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(34, 211, 238, 0.65)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(size * 0.5 - 42, size * 0.5);
  ctx.lineTo(size * 0.5 + 42, size * 0.5);
  ctx.moveTo(size * 0.5, size * 0.5 - 42);
  ctx.lineTo(size * 0.5, size * 0.5 + 42);
  ctx.stroke();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, size - 16, size - 16);
  ctx.fillStyle = "rgba(125, 211, 252, 0.78)";
  ctx.font = "bold 26px monospace";
  ctx.fillText("220 \xD7 220 mm PEI BUILD PLATE", 32, size - 32);
  ctx.fillText("X+", size - 68, size * 0.5 - 12);
  ctx.fillText("Z+", size * 0.5 + 14, 44);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// src/simulation.ts
import * as THREE2 from "three";
var _vA = new THREE2.Vector3();
var _vB = new THREE2.Vector3();
var _vC = new THREE2.Vector3();
var _cb = new THREE2.Vector3();
var _ab = new THREE2.Vector3();
var _normal = new THREE2.Vector3();
var _centroid = new THREE2.Vector3();
var _quat = new THREE2.Quaternion();
var _euler = new THREE2.Euler();
function analyzeMeshOrientation(geometry, settings) {
  if (!geometry) {
    return {
      maxOverhangDeg: 0,
      overhangAreaRatio: 0,
      supportPoints: [],
      boundingSize: new THREE2.Vector3(1.5, 1.5, 1.5)
    };
  }
  _euler.set(
    THREE2.MathUtils.degToRad(settings.orientation.pitch),
    THREE2.MathUtils.degToRad(settings.orientation.yaw),
    THREE2.MathUtils.degToRad(settings.orientation.roll),
    "YXZ"
  );
  _quat.setFromEuler(_euler);
  const pos = geometry.getAttribute("position");
  const index = geometry.getIndex();
  const triCount = index ? index.count / 3 : pos.count / 3;
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    _vA.fromBufferAttribute(pos, i).applyQuaternion(_quat);
    if (_vA.x < minX) minX = _vA.x;
    if (_vA.x > maxX) maxX = _vA.x;
    if (_vA.y < minY) minY = _vA.y;
    if (_vA.y > maxY) maxY = _vA.y;
    if (_vA.z < minZ) minZ = _vA.z;
    if (_vA.z > maxZ) maxZ = _vA.z;
  }
  const yOffset = -minY;
  const partHeight = Math.max(0.1, maxY - minY);
  let totalArea = 0;
  let steepArea = 0;
  let maxOverhangDeg = 0;
  const supportGrid = /* @__PURE__ */ new Map();
  const cell = 0.28;
  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    _vA.fromBufferAttribute(pos, i0).applyQuaternion(_quat);
    _vB.fromBufferAttribute(pos, i1).applyQuaternion(_quat);
    _vC.fromBufferAttribute(pos, i2).applyQuaternion(_quat);
    _cb.subVectors(_vC, _vB);
    _ab.subVectors(_vA, _vB);
    _normal.crossVectors(_cb, _ab);
    const area = _normal.length() * 0.5;
    if (area < 1e-6) continue;
    _normal.normalize();
    totalArea += area;
    _centroid.copy(_vA).add(_vB).add(_vC).multiplyScalar(1 / 3);
    const heightAboveBed = _centroid.y + yOffset;
    if (heightAboveBed > 0.09 && _normal.y < -0.05) {
      const overhangDeg = THREE2.MathUtils.radToDeg(
        Math.asin(THREE2.MathUtils.clamp(-_normal.y, 0, 1))
      );
      if (overhangDeg > maxOverhangDeg && area > 5e-4) {
        maxOverhangDeg = overhangDeg;
      }
      if (overhangDeg > 47) {
        steepArea += area;
        const gx = Math.round(_centroid.x / cell);
        const gz = Math.round(_centroid.z / cell);
        const key = `${gx},${gz}`;
        const existing = supportGrid.get(key);
        const pt = new THREE2.Vector3(_centroid.x, heightAboveBed, _centroid.z);
        if (!existing || pt.y < existing.y) {
          supportGrid.set(key, pt);
        }
      }
    }
  }
  return {
    maxOverhangDeg: Math.round(maxOverhangDeg),
    overhangAreaRatio: totalArea > 0 ? steepArea / totalArea : 0,
    supportPoints: Array.from(supportGrid.values()),
    boundingSize: new THREE2.Vector3(maxX - minX, partHeight, maxZ - minZ)
  };
}
function computeMetrics(challenge, settings, analysis) {
  const { infillPattern, infillDensity, autoSupports, brimEnabled } = settings;
  _euler.set(
    THREE2.MathUtils.degToRad(settings.orientation.pitch),
    THREE2.MathUtils.degToRad(settings.orientation.yaw),
    THREE2.MathUtils.degToRad(settings.orientation.roll),
    "YXZ"
  );
  _quat.setFromEuler(_euler);
  const loadWorld = new THREE2.Vector3(...challenge.loadAxisLocal).normalize().applyQuaternion(_quat);
  const crossLayerComponent = Math.abs(loadWorld.y);
  const layerAlignmentScore = Math.round(
    THREE2.MathUtils.clamp((1 - crossLayerComponent * 0.62) * 100, 32, 100)
  );
  const patternMultiplier = challenge.testType === "multiaxis" ? infillPattern === "gyroid" ? 1.06 : infillPattern === "honeycomb" ? 1.03 : 0.82 : infillPattern === "honeycomb" ? 1.04 : infillPattern === "gyroid" ? 1.02 : 0.9;
  const densityCurve = 0.56 + 0.44 * Math.pow(infillDensity / 100, 0.52);
  const infillStrengthScore = Math.round(
    THREE2.MathUtils.clamp(densityCurve * patternMultiplier * 100, 40, 100)
  );
  const unsupportedSteep = !autoSupports && analysis.maxOverhangDeg > challenge.maxOverhangWithoutSupports;
  const overhangPenalty = unsupportedSteep ? Math.min(34, (analysis.maxOverhangDeg - 45) * 0.72 + analysis.overhangAreaRatio * 80) : 0;
  const rawStrength = layerAlignmentScore * 0.6 + infillStrengthScore * 0.4 - overhangPenalty;
  const estimatedStrength = Math.round(THREE2.MathUtils.clamp(rawStrength, 18, 99));
  const densityThermalScore = infillDensity >= 15 && infillDensity <= 40 ? 92 : infillDensity < 15 ? 72 : Math.max(46, 92 - (infillDensity - 40) * 0.85);
  const patternThermalBonus = infillPattern === "gyroid" ? 10 : infillPattern === "honeycomb" ? 8 : -8;
  const brimBonus = brimEnabled ? 22 : -12;
  const supportThermalBonus = autoSupports ? 6 : analysis.maxOverhangDeg > 52 ? -18 : 4;
  const thermalResistance = Math.round(
    THREE2.MathUtils.clamp(
      densityThermalScore * 0.78 + patternThermalBonus + brimBonus + supportThermalBonus,
      15,
      99
    )
  );
  const infillMassFactor = infillPattern === "honeycomb" ? 1.05 : infillPattern === "gyroid" ? 1.08 : 0.96;
  const infillMassG = challenge.baseShellMassG * 0.78 * (infillDensity / 100) * infillMassFactor;
  const supportMassG = autoSupports ? Math.max(4.5, analysis.supportPoints.length * 1.15 + analysis.overhangAreaRatio * 34) : 0;
  const brimMassG = brimEnabled ? 2.4 : 0;
  const filamentMassG = Math.round((challenge.baseShellMassG + infillMassG + supportMassG + brimMassG) * 10) / 10;
  const patternTimeFactor = infillPattern === "gyroid" ? 1.16 : infillPattern === "honeycomb" ? 1.1 : 0.95;
  const heightTimeFactor = 0.82 + analysis.boundingSize.y * 0.16;
  const infillTimeMin = challenge.basePrintTimeMin * 0.72 * (infillDensity / 100) * patternTimeFactor;
  const supportTimeMin = autoSupports ? supportMassG * 2.1 : 0;
  const brimTimeMin = brimEnabled ? 4 : 0;
  const printTimeMin = Math.round(
    challenge.basePrintTimeMin * heightTimeFactor + infillTimeMin + supportTimeMin + brimTimeMin
  );
  return {
    printTimeMin,
    filamentMassG,
    maxOverhangDeg: analysis.maxOverhangDeg,
    overhangAreaRatio: analysis.overhangAreaRatio,
    layerAlignmentScore,
    infillStrengthScore,
    estimatedStrength,
    thermalResistance,
    supportMassG: Math.round(supportMassG * 10) / 10,
    brimMassG
  };
}
function evaluateChallenge(challenge, settings, metrics) {
  const reasons = [];
  let failureMode = "none";
  const overhangOk = settings.autoSupports || metrics.maxOverhangDeg <= challenge.maxOverhangWithoutSupports;
  const massOk = metrics.filamentMassG <= challenge.maxMassBudgetG;
  const timeOk = metrics.printTimeMin <= challenge.maxTimeBudgetMin;
  const strengthOk = metrics.estimatedStrength >= challenge.minStrengthRequired;
  const thermalOk = challenge.testType !== "thermal" || metrics.thermalResistance >= challenge.minThermalRequired;
  if (overhangOk) {
    reasons.push({
      label: "Overhang Geometry",
      ok: true,
      detail: settings.autoSupports ? `Auto-Supports held the ${metrics.maxOverhangDeg}\xB0 overhang cleanly.` : `Max overhang (${metrics.maxOverhangDeg}\xB0) stayed within the safe 45\xB0 self-supporting angle!`
    });
  } else {
    failureMode = "overhang";
    reasons.push({
      label: "Steep Overhang Droop",
      ok: false,
      detail: `Unsupported ${metrics.maxOverhangDeg}\xB0 overhang drooped during printing! Tilt the part (e.g. 45\xB0 Pitch) or enable Auto-Supports.`
    });
  }
  if (strengthOk) {
    reasons.push({
      label: "Anisotropic Layer Strength",
      ok: true,
      detail: `Layer alignment (${metrics.layerAlignmentScore}%) & ${settings.infillDensity}% ${capitalize(settings.infillPattern)} infill hit ${metrics.estimatedStrength}% strength (target ${challenge.minStrengthRequired}%).`
    });
  } else {
    if (metrics.layerAlignmentScore < 72) {
      failureMode = "delamination";
      reasons.push({
        label: "Layer Delamination!",
        ok: false,
        detail: `Peak tensile stress pulled right across the horizontal layer lines (${metrics.layerAlignmentScore}% alignment), snapping layers apart. Rotate the part so layers run along the load!`
      });
    } else {
      failureMode = failureMode === "none" ? "infill" : failureMode;
      reasons.push({
        label: "Insufficient Infill Strength",
        ok: false,
        detail: `Strength reached ${metrics.estimatedStrength}% (needed ${challenge.minStrengthRequired}%). Try 20%\u201335% Honeycomb or Gyroid infill for multi-directional support.`
      });
    }
  }
  if (challenge.testType === "thermal") {
    if (thermalOk) {
      reasons.push({
        label: "Thermal Warping Resistance",
        ok: true,
        detail: `Part survived -20\xB0C to +85\xB0C cycling at ${metrics.thermalResistance}% resistance with minimal corner curl!`
      });
    } else {
      failureMode = "warping";
      const tip = !settings.brimEnabled ? "Enable Bed Adhesion Brim to anchor the corners, and keep infill near 20%\u201335% Honeycomb or Gyroid." : "High infill density shrinks harder during rapid cooling\u2014lower infill to 20%\u201335% Honeycomb or Gyroid!";
      reasons.push({
        label: "Thermal Corner Warping!",
        ok: false,
        detail: `Rapid temperature swings curled the base corners (${metrics.thermalResistance}% resistance, target ${challenge.minThermalRequired}%). ${tip}`
      });
    }
  }
  if (massOk && timeOk) {
    reasons.push({
      label: "Filament & Time Budget",
      ok: true,
      detail: `Used ${metrics.filamentMassG}g (limit ${challenge.maxMassBudgetG}g) and ${formatMinutes(metrics.printTimeMin)} (limit ${formatMinutes(challenge.maxTimeBudgetMin)}).`
    });
  } else {
    if (failureMode === "none") failureMode = "budget";
    reasons.push({
      label: "Over Print Budget",
      ok: false,
      detail: `Exceeded budget (${metrics.filamentMassG}g / ${challenge.maxMassBudgetG}g max, ${formatMinutes(metrics.printTimeMin)} / ${formatMinutes(challenge.maxTimeBudgetMin)} max). Lower infill density or orient to avoid heavy supports!`
    });
  }
  const passed = overhangOk && massOk && timeOk && strengthOk && thermalOk;
  let stars = 0;
  let scoreGained = 0;
  if (passed) {
    const massMargin = 1 - metrics.filamentMassG / challenge.maxMassBudgetG;
    const strengthMargin = (metrics.estimatedStrength - challenge.minStrengthRequired) / 25;
    const efficiency = massMargin * 0.55 + Math.max(0, strengthMargin) * 0.45;
    stars = efficiency >= 0.24 ? 3 : efficiency >= 0.1 ? 2 : 1;
    scoreGained = Math.round(500 + stars * 150 + Math.max(0, massMargin) * 300);
  }
  const headline = passed ? stars === 3 ? "Optimal Engineering Print!" : "Structural Test Passed!" : failureMode === "delamination" ? "Failed: Layer Delamination" : failureMode === "warping" ? "Failed: Thermal Warping" : failureMode === "overhang" ? "Failed: Steep Overhang Collapse" : failureMode === "budget" ? "Failed: Over Material Budget" : "Failed: Structural Yield";
  const summary = passed ? `Your ${challenge.partName} survived the test with ${metrics.estimatedStrength}% strength using only ${metrics.filamentMassG}g of filament.` : "Review the engineering diagnostics below and adjust orientation, infill, or supports before re-testing.";
  return {
    passed,
    stars,
    scoreGained,
    headline,
    summary,
    reasons,
    failureMode,
    metricsSnapshot: metrics
  };
}
function formatMinutes(totalMin) {
  const h = Math.floor(totalMin / 60);
  const m = Math.round(totalMin % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// src/shaderWarmup.ts
import * as THREE3 from "three";
async function warmupShaders({
  renderer,
  scene,
  camera,
  composer,
  deferredObjects = [],
  textures = []
}) {
  const savedState = [];
  const liveVisibleLights = /* @__PURE__ */ new Set();
  scene.traverseVisible((obj) => {
    if (obj instanceof THREE3.Light) liveVisibleLights.add(obj);
  });
  const stagingGroup = new THREE3.Group();
  stagingGroup.name = "_ShaderWarmupStaging";
  for (const obj of deferredObjects) {
    if (!obj.parent) stagingGroup.add(obj);
  }
  if (stagingGroup.children.length > 0) scene.add(stagingGroup);
  const prevTarget = renderer.getRenderTarget();
  const usesOffscreenPass = composer !== void 0 && composer.passes.filter((pass) => pass.enabled).length > 1;
  try {
    scene.traverse((obj) => {
      if (obj instanceof THREE3.Light) {
        if (obj.visible && !liveVisibleLights.has(obj)) {
          savedState.push({
            obj,
            visible: obj.visible,
            frustumCulled: obj.frustumCulled
          });
          obj.visible = false;
        }
        return;
      }
      if (obj instanceof THREE3.Camera) return;
      if (!obj.visible || obj.frustumCulled) {
        savedState.push({
          obj,
          visible: obj.visible,
          frustumCulled: obj.frustumCulled
        });
        obj.visible = true;
        obj.frustumCulled = false;
      }
    });
    for (const tex of textures) renderer.initTexture(tex);
    if (usesOffscreenPass && composer) {
      renderer.setRenderTarget(composer.readBuffer);
    }
    await renderer.compileAsync(scene, camera);
    if (usesOffscreenPass) renderer.setRenderTarget(prevTarget);
    if (composer) composer.render();
    else renderer.render(scene, camera);
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  } finally {
    if (usesOffscreenPass) renderer.setRenderTarget(prevTarget);
    for (const entry of savedState) {
      entry.obj.visible = entry.visible;
      entry.obj.frustumCulled = entry.frustumCulled;
    }
    if (stagingGroup.parent) {
      for (const child of [...stagingGroup.children]) stagingGroup.remove(child);
      scene.remove(stagingGroup);
    }
  }
}

// src/scene3d.ts
var SlicerScene3D = class {
  renderer;
  scene;
  camera;
  controls;
  composer;
  bloomPass;
  loader = new GLTFLoader();
  modelCache = /* @__PURE__ */ new Map();
  partRoot = new THREE4.Group();
  partMesh = null;
  activeGeometry = null;
  slicerMat;
  uniforms;
  // Support scaffold instanced pillars
  supportInstanced;
  maxSupports = 180;
  // Bed adhesion brim ring
  brimMesh;
  // Slice & Preview visuals: glowing infill lines + animated nozzle head
  sliceGroup = new THREE4.Group();
  infillLines = null;
  nozzleGroup = new THREE4.Group();
  // Load test 3D force arrows
  forceArrowGroup = new THREE4.Group();
  // Thermal chamber visual enclosure & coils
  thermalChamberGroup = new THREE4.Group();
  thermalCoilMat;
  thermalGlassMat;
  // Bed heater glow ring
  bedGlowMat;
  // Cached analysis & bounding box
  lastAnalysis = {
    maxOverhangDeg: 0,
    overhangAreaRatio: 0,
    supportPoints: [],
    boundingSize: new THREE4.Vector3(1.5, 1.5, 1.5)
  };
  partHeight = 1.8;
  partHalfW = 0.8;
  partHalfD = 0.8;
  onOrbitCallback;
  orbitAccum = 0;
  lastCamAzimuth = 0;
  // Animation states
  elapsed = 0;
  mode = "orient";
  sliceProgress = 0.55;
  sliceAutoPlay = true;
  testTimer = 0;
  testDuration = 2.8;
  currentTestType = "tensile";
  pendingOutcome = null;
  lastInfillKey = "";
  constructor(canvas, onOrbit) {
    this.onOrbitCallback = onOrbit;
    this.renderer = new THREE4.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.outputColorSpace = THREE4.SRGBColorSpace;
    this.renderer.toneMapping = THREE4.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE4.PCFShadowMap;
    this.scene = new THREE4.Scene();
    this.scene.background = new THREE4.Color("#09101a");
    this.scene.fog = new THREE4.Fog("#09101a", 12, 28);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    this.camera = new THREE4.PerspectiveCamera(42, w / Math.max(h, 1), 0.1, 60);
    this.camera.position.set(4.5, 3.4, 5.1);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.target.set(0, 1, 0);
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 9.5;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.enablePan = false;
    this.lastCamAzimuth = this.controls.getAzimuthalAngle();
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE4.Vector2(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5))),
      0.34,
      0.45,
      0.82
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
    const hemi = new THREE4.HemisphereLight("#bfe9ff", "#1a2738", 1.45);
    this.scene.add(hemi);
    const keyLight = new THREE4.DirectionalLight("#ffffff", 2.4);
    keyLight.position.set(4.5, 8, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -5e-4;
    this.scene.add(keyLight);
    const rimLight = new THREE4.DirectionalLight("#38bdf8", 1.25);
    rimLight.position.set(-5, 4, -4.5);
    this.scene.add(rimLight);
    this.bedGlowMat = new THREE4.MeshBasicMaterial({
      color: "#38bdf8",
      transparent: true,
      opacity: 0.32
    });
    this.buildPrinterEnvironment();
    const { material, uniforms } = createSlicerShaderMaterial();
    this.slicerMat = material;
    this.uniforms = uniforms;
    this.scene.add(this.partRoot);
    const pillarGeo = new THREE4.CylinderGeometry(0.032, 0.042, 1, 6);
    pillarGeo.translate(0, 0.5, 0);
    const pillarMat = new THREE4.MeshStandardMaterial({
      color: "#f59e0b",
      emissive: "#d97706",
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.58,
      roughness: 0.4
    });
    this.supportInstanced = new THREE4.InstancedMesh(pillarGeo, pillarMat, this.maxSupports);
    this.supportInstanced.count = 0;
    this.supportInstanced.visible = false;
    this.scene.add(this.supportInstanced);
    const brimGeo = new THREE4.RingGeometry(0.7, 1.35, 32);
    brimGeo.rotateX(-Math.PI / 2);
    const brimMat = new THREE4.MeshBasicMaterial({
      color: "#2dd4bf",
      transparent: true,
      opacity: 0.46,
      side: THREE4.DoubleSide
    });
    this.brimMesh = new THREE4.Mesh(brimGeo, brimMat);
    this.brimMesh.position.y = 0.012;
    this.brimMesh.visible = false;
    this.scene.add(this.brimMesh);
    this.buildNozzleHead();
    this.sliceGroup.visible = false;
    this.scene.add(this.sliceGroup);
    this.buildForceArrows();
    this.forceArrowGroup.visible = false;
    this.scene.add(this.forceArrowGroup);
    this.thermalCoilMat = new THREE4.MeshStandardMaterial({
      color: "#fb923c",
      emissive: "#f97316",
      emissiveIntensity: 1.2,
      roughness: 0.3
    });
    this.thermalGlassMat = new THREE4.MeshPhysicalMaterial({
      color: "#7dd3fc",
      transparent: true,
      opacity: 0.12,
      roughness: 0.15,
      metalness: 0.1,
      side: THREE4.DoubleSide,
      depthWrite: false
    });
    this.buildThermalChamber();
    this.thermalChamberGroup.visible = false;
    this.scene.add(this.thermalChamberGroup);
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    this.resize(w, h);
  }
  buildPrinterEnvironment() {
    const floor = new THREE4.Mesh(
      new THREE4.PlaneGeometry(36, 36),
      new THREE4.MeshStandardMaterial({
        color: "#0b1320",
        roughness: 0.85,
        metalness: 0.15
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.45;
    floor.receiveShadow = true;
    this.scene.add(floor);
    const bedTex = createPrintBedTexture();
    const bedTop = new THREE4.Mesh(
      new THREE4.BoxGeometry(4.8, 0.12, 4.8),
      [
        new THREE4.MeshStandardMaterial({ color: "#1e293b", metalness: 0.6, roughness: 0.35 }),
        new THREE4.MeshStandardMaterial({ color: "#1e293b", metalness: 0.6, roughness: 0.35 }),
        new THREE4.MeshStandardMaterial({ map: bedTex, roughness: 0.42, metalness: 0.25 }),
        new THREE4.MeshStandardMaterial({ color: "#0f172a", roughness: 0.7 }),
        new THREE4.MeshStandardMaterial({ color: "#1e293b", metalness: 0.6, roughness: 0.35 }),
        new THREE4.MeshStandardMaterial({ color: "#1e293b", metalness: 0.6, roughness: 0.35 })
      ]
    );
    bedTop.position.y = -0.06;
    bedTop.receiveShadow = true;
    this.scene.add(bedTop);
    const trim = new THREE4.Mesh(new THREE4.BoxGeometry(4.92, 0.04, 4.92), this.bedGlowMat);
    trim.position.y = -0.14;
    this.scene.add(trim);
    const pedestal = new THREE4.Mesh(
      new THREE4.BoxGeometry(4.3, 0.28, 4.3),
      new THREE4.MeshStandardMaterial({ color: "#111b2a", metalness: 0.55, roughness: 0.45 })
    );
    pedestal.position.y = -0.3;
    this.scene.add(pedestal);
    const frameMat = new THREE4.MeshStandardMaterial({
      color: "#172334",
      metalness: 0.7,
      roughness: 0.32
    });
    const leftPost = new THREE4.Mesh(new THREE4.BoxGeometry(0.18, 4.1, 0.22), frameMat);
    leftPost.position.set(-2.55, 1.65, -2.25);
    const rightPost = new THREE4.Mesh(new THREE4.BoxGeometry(0.18, 4.1, 0.22), frameMat);
    rightPost.position.set(2.55, 1.65, -2.25);
    const topBar = new THREE4.Mesh(new THREE4.BoxGeometry(5.32, 0.2, 0.24), frameMat);
    topBar.position.set(0, 3.65, -2.25);
    this.scene.add(leftPost, rightPost, topBar);
    const ledStrip = new THREE4.Mesh(
      new THREE4.BoxGeometry(4.6, 0.035, 0.05),
      new THREE4.MeshBasicMaterial({ color: "#38bdf8" })
    );
    ledStrip.position.set(0, 3.54, -2.14);
    this.scene.add(ledStrip);
  }
  buildNozzleHead() {
    const carriage = new THREE4.Mesh(
      new THREE4.BoxGeometry(0.32, 0.26, 0.32),
      new THREE4.MeshStandardMaterial({ color: "#1e293b", metalness: 0.65, roughness: 0.3 })
    );
    carriage.position.y = 0.24;
    const tip = new THREE4.Mesh(
      new THREE4.ConeGeometry(0.085, 0.18, 12),
      new THREE4.MeshStandardMaterial({
        color: "#f59e0b",
        emissive: "#fb923c",
        emissiveIntensity: 0.9,
        metalness: 0.8,
        roughness: 0.25
      })
    );
    tip.rotation.x = Math.PI;
    tip.position.y = 0.08;
    const glowDot = new THREE4.Mesh(
      new THREE4.SphereGeometry(0.045, 12, 12),
      new THREE4.MeshBasicMaterial({ color: "#38f9ff" })
    );
    glowDot.position.y = 0;
    this.nozzleGroup.add(carriage, tip, glowDot);
    this.sliceGroup.add(this.nozzleGroup);
  }
  buildForceArrows() {
    const mat = new THREE4.MeshStandardMaterial({
      color: "#fb7185",
      emissive: "#f43f5e",
      emissiveIntensity: 1.1,
      roughness: 0.25
    });
    for (let i = 0; i < 3; i++) {
      const arrow = new THREE4.Group();
      const shaft = new THREE4.Mesh(new THREE4.CylinderGeometry(0.045, 0.045, 0.55, 12), mat);
      shaft.position.y = 0.38;
      const head = new THREE4.Mesh(new THREE4.ConeGeometry(0.12, 0.24, 14), mat);
      head.rotation.x = Math.PI;
      head.position.y = 0.08;
      arrow.add(shaft, head);
      arrow.position.set((i - 1) * 0.55, 0, 0);
      this.forceArrowGroup.add(arrow);
    }
  }
  buildThermalChamber() {
    const box = new THREE4.Mesh(new THREE4.BoxGeometry(4.3, 2.7, 4.3), this.thermalGlassMat);
    box.position.y = 1.35;
    this.thermalChamberGroup.add(box);
    const edges = new THREE4.LineSegments(
      new THREE4.EdgesGeometry(new THREE4.BoxGeometry(4.3, 2.7, 4.3)),
      new THREE4.LineBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.55 })
    );
    edges.position.y = 1.35;
    this.thermalChamberGroup.add(edges);
    for (const side of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        const coil = new THREE4.Mesh(
          new THREE4.CylinderGeometry(0.035, 0.035, 3.6, 10),
          this.thermalCoilMat
        );
        coil.rotation.x = Math.PI / 2;
        coil.position.set(side * 2.08, 0.55 + row * 0.65, 0);
        this.thermalChamberGroup.add(coil);
      }
    }
  }
  async loadChallengeModel(challenge, settings) {
    let geom = this.modelCache.get(challenge.modelUrl);
    if (!geom) {
      try {
        const gltf = await this.loader.loadAsync(challenge.modelUrl);
        let found = null;
        gltf.scene.traverse((obj) => {
          if (!found && obj instanceof THREE4.Mesh && obj.geometry) {
            found = obj.geometry.clone();
          }
        });
        if (!found) throw new Error("No mesh geometry in GLB");
        geom = found;
      } catch {
        geom = new THREE4.BoxGeometry(1.4, 1.4, 1.4);
      }
      geom.computeVertexNormals();
      this.modelCache.set(challenge.modelUrl, geom);
    }
    this.activeGeometry = geom;
    if (this.partMesh) {
      this.partRoot.remove(this.partMesh);
    }
    this.partMesh = new THREE4.Mesh(geom, this.slicerMat);
    this.partMesh.castShadow = true;
    this.partMesh.receiveShadow = true;
    this.partRoot.add(this.partMesh);
    this.lastInfillKey = "";
    return this.applySettings(challenge, settings);
  }
  async warmup() {
    await warmupShaders({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      composer: this.composer
    });
  }
  applySettings(challenge, settings) {
    const analysis = analyzeMeshOrientation(this.activeGeometry, settings);
    this.lastAnalysis = analysis;
    if (this.partMesh) {
      const euler = new THREE4.Euler(
        THREE4.MathUtils.degToRad(settings.orientation.pitch),
        THREE4.MathUtils.degToRad(settings.orientation.yaw),
        THREE4.MathUtils.degToRad(settings.orientation.roll),
        "YXZ"
      );
      this.partMesh.rotation.copy(euler);
      this.partMesh.position.set(0, 0, 0);
      this.partMesh.updateMatrixWorld(true);
      const box = new THREE4.Box3().setFromObject(this.partMesh);
      const center = new THREE4.Vector3();
      const size = new THREE4.Vector3();
      box.getCenter(center);
      box.getSize(size);
      this.partMesh.position.set(-center.x, -box.min.y, -center.z);
      this.partMesh.updateMatrixWorld(true);
      this.partHeight = Math.max(0.25, size.y);
      this.partHalfW = Math.max(0.35, size.x * 0.5);
      this.partHalfD = Math.max(0.35, size.z * 0.5);
      this.uniforms.uPartHeight.value = this.partHeight;
      this.uniforms.uPartCenterY.value = this.partHeight * 0.52;
      const loadDir = new THREE4.Vector3(...challenge.loadAxisLocal).normalize().applyEuler(euler);
      this.uniforms.uLoadDirWorld.value.copy(loadDir);
    }
    this.uniforms.uSupportsEnabled.value = settings.autoSupports ? 1 : 0;
    const pts = analysis.supportPoints;
    if (settings.autoSupports && pts.length > 0) {
      const count = Math.min(pts.length, this.maxSupports);
      const dummy = new THREE4.Object3D();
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
    this.brimMesh.visible = settings.brimEnabled;
    if (settings.brimEnabled) {
      const s = Math.max(this.partHalfW, this.partHalfD) * 1.12;
      this.brimMesh.scale.set(s, 1, s);
    }
    this.updateSliceVisuals(settings);
    return analysis;
  }
  updateSliceVisuals(settings) {
    const sliceY = THREE4.MathUtils.clamp(this.sliceProgress, 0.04, 1) * this.partHeight;
    this.uniforms.uSliceY.value = sliceY;
    if (this.mode !== "slice") return;
    const quantY = Math.round(sliceY * 24) / 24;
    const o = settings.orientation;
    const key = `${settings.infillPattern}:${settings.infillDensity}:${quantY.toFixed(2)}:${o.pitch}:${o.roll}:${o.yaw}`;
    if (key === this.lastInfillKey) return;
    this.lastInfillKey = key;
    if (this.infillLines) {
      this.sliceGroup.remove(this.infillLines);
      this.infillLines.geometry.dispose();
      this.infillLines.material.dispose();
    }
    const lineGeom = buildInfillSliceLines(
      this.partMesh,
      settings.infillPattern,
      settings.infillDensity,
      sliceY
    );
    const lineMat = new THREE4.LineBasicMaterial({
      color: settings.infillPattern === "honeycomb" ? "#22d3ee" : settings.infillPattern === "gyroid" ? "#34d399" : "#fbbf24",
      transparent: true,
      opacity: 0.92
    });
    this.infillLines = new THREE4.LineSegments(lineGeom, lineMat);
    this.sliceGroup.add(this.infillLines);
  }
  setMode(mode, settings) {
    this.mode = mode;
    this.uniforms.uSliceActive.value = mode === "slice" ? 1 : 0;
    this.sliceGroup.visible = mode === "slice";
    if (mode === "orient" || mode === "slice") {
      this.uniforms.uStressAmount.value = 0;
      this.uniforms.uStressFailure.value = 0;
      this.uniforms.uThermalPhase.value = 0;
      this.uniforms.uWarpAmount.value = 0;
      this.forceArrowGroup.visible = false;
      this.thermalChamberGroup.visible = false;
      this.bedGlowMat.color.set("#38bdf8");
    }
    if (mode === "slice") {
      this.lastInfillKey = "";
      this.updateSliceVisuals(settings);
    }
  }
  setSliceProgress(progress, settings, autoPlay) {
    this.sliceProgress = THREE4.MathUtils.clamp(progress, 0.05, 1);
    if (autoPlay !== void 0) this.sliceAutoPlay = autoPlay;
    this.updateSliceVisuals(settings);
  }
  getSliceProgress() {
    return this.sliceProgress;
  }
  isSliceAutoPlaying() {
    return this.sliceAutoPlay;
  }
  startTestAnimation(testType, outcome) {
    this.mode = "testing";
    this.currentTestType = testType;
    this.pendingOutcome = outcome;
    this.testTimer = 0;
    this.testDuration = 2.6;
    this.uniforms.uSliceActive.value = 0;
    this.sliceGroup.visible = false;
    this.forceArrowGroup.visible = testType !== "thermal";
    this.thermalChamberGroup.visible = testType === "thermal";
    if (this.forceArrowGroup.visible) {
      this.forceArrowGroup.position.set(0, this.partHeight + 0.25, 0);
    }
  }
  /**
   * Advances simulation animations by `dt` seconds.
   * Returns true on the exact frame a test animation finishes.
   */
  step(dt, settings, isTitleScreen) {
    this.elapsed += dt;
    this.uniforms.uTime.value = this.elapsed;
    if (isTitleScreen) {
      const r = 5.1;
      const angle = this.elapsed * 0.26 + 0.72;
      this.camera.position.set(Math.cos(angle) * r, 2.9, Math.sin(angle) * r);
      this.controls.target.set(0, 0.85, 0);
      this.controls.update();
      return false;
    }
    this.controls.update();
    const az = this.controls.getAzimuthalAngle();
    const deltaAz = Math.abs(az - this.lastCamAzimuth);
    if (deltaAz > 2e-3 && deltaAz < 1) {
      this.orbitAccum += deltaAz;
      if (this.orbitAccum > 0.24 && this.onOrbitCallback) {
        this.onOrbitCallback();
      }
    }
    this.lastCamAzimuth = az;
    if (this.mode === "slice") {
      if (this.sliceAutoPlay) {
        this.sliceProgress += dt * 0.22;
        if (this.sliceProgress > 1) this.sliceProgress = 0.08;
        this.updateSliceVisuals(settings);
      }
      const sliceY = this.sliceProgress * this.partHeight;
      const nx = Math.cos(this.elapsed * 3.8) * Math.max(0.2, this.partHalfW * 0.65);
      const nz = Math.sin(this.elapsed * 5.2) * Math.max(0.2, this.partHalfD * 0.65);
      this.nozzleGroup.position.set(nx, sliceY + 0.02, nz);
    }
    if (this.mode === "testing" && this.pendingOutcome) {
      this.testTimer += dt;
      const t = THREE4.MathUtils.clamp(this.testTimer / this.testDuration, 0, 1);
      if (this.currentTestType === "thermal") {
        const thermalWave = Math.sin(t * Math.PI * 3);
        this.uniforms.uThermalPhase.value = thermalWave;
        const hot = thermalWave >= 0;
        this.thermalCoilMat.color.set(hot ? "#fb923c" : "#38bdf8");
        this.thermalCoilMat.emissive.set(hot ? "#f97316" : "#0ea5e9");
        this.thermalCoilMat.emissiveIntensity = 0.7 + Math.abs(thermalWave) * 1.1;
        this.bedGlowMat.color.set(hot ? "#f97316" : "#38bdf8");
        const failWarp = !this.pendingOutcome.passed && this.pendingOutcome.failureMode === "warping";
        const targetWarp = failWarp ? 1 : 0.12;
        this.uniforms.uWarpAmount.value = THREE4.MathUtils.smoothstep(t, 0.15, 0.92) * targetWarp;
      } else {
        const ramp = THREE4.MathUtils.smoothstep(t, 0.05, 0.85);
        this.uniforms.uStressAmount.value = ramp;
        this.forceArrowGroup.position.y = this.partHeight + 0.35 - ramp * 0.28 + Math.sin(this.elapsed * 18) * 0.03;
        const failedSnap = !this.pendingOutcome.passed && (this.pendingOutcome.failureMode === "delamination" || this.pendingOutcome.failureMode === "infill" || this.pendingOutcome.failureMode === "overhang");
        if (failedSnap && t > 0.65) {
          this.uniforms.uStressFailure.value = THREE4.MathUtils.smoothstep(t, 0.65, 0.95);
          this.bedGlowMat.color.set("#f43f5e");
        } else if (this.pendingOutcome.passed && t > 0.8) {
          this.bedGlowMat.color.set("#10b981");
        }
      }
      if (this.testTimer >= this.testDuration) {
        this.mode = "result";
        return true;
      }
    }
    return false;
  }
  render() {
    this.composer.render();
  }
  resize(width, height) {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 52 : 42;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
  }
  getAnalysis() {
    return this.lastAnalysis;
  }
  dispose() {
    this.controls.dispose();
    this.renderer.dispose();
  }
};

// src/ui.ts
var SlicerUI = class {
  root;
  actions;
  mobileDrawerOpen = false;
  isCoarsePointer = false;
  constructor(root, actions) {
    this.root = root;
    this.actions = actions;
    this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  }
  render(state) {
    if (state.screen === "title") {
      this.renderTitle(state);
      return;
    }
    const { challenge, settings, metrics, mode } = state;
    const overhangStatus = metrics.maxOverhangDeg <= 45 ? "good" : settings.autoSupports ? "warn" : "bad";
    const massStatus = metrics.filamentMassG <= challenge.maxMassBudgetG ? "good" : "bad";
    const strengthStatus = metrics.estimatedStrength >= challenge.minStrengthRequired ? "good" : metrics.estimatedStrength >= challenge.minStrengthRequired - 12 ? "warn" : "bad";
    const thermalStatus = metrics.thermalResistance >= challenge.minThermalRequired ? "good" : metrics.thermalResistance >= challenge.minThermalRequired - 12 ? "warn" : "bad";
    const totalLayers = 60;
    const currentLayer = Math.max(1, Math.round(state.sliceProgress * totalLayers));
    this.root.innerHTML = `
      <div class="hud-shell">
        <div class="hud-topbar">
          <div class="challenge-tabs interactive" role="tablist" aria-label="Engineering Challenges">
            ${CHALLENGES.map((c) => {
      const done = state.progress.completedIds.includes(c.id);
      const active = c.index === challenge.index;
      return `
                <button class="tab-btn ${active ? "active" : ""}" data-action="select-challenge" data-index="${c.index}">
                  <span>${c.shortTitle}</span>
                  ${done ? '<span class="tab-check">\u2713</span>' : ""}
                </button>
              `;
    }).join("")}
          </div>

          <div class="topbar-right interactive">
            <div class="score-pill">SCORE <strong>${state.score}</strong></div>
            <button class="btn btn-sm mobile-drawer-btn ${this.mobileDrawerOpen ? "btn-active" : ""}" data-action="toggle-drawer">
              ${this.mobileDrawerOpen ? "Hide Slicer" : "Slicer Panel"}
            </button>
            <button class="btn btn-sm" data-action="open-glossary" title="Open Engineering Field Guide">Field Guide</button>
            <button class="btn btn-sm" data-action="toggle-mute" aria-label="Toggle Sound">
              ${state.muted ? "Audio Off" : "Audio On"}
            </button>
          </div>
        </div>

        ${this.renderTutorialBanner(state)}

        <div class="hud-middle">
          <aside class="slicer-panel interactive ${this.mobileDrawerOpen ? "mobile-open" : ""}" aria-label="Slicer Settings">
            <div class="panel-section">
              <div class="section-label">
                <span>Part Orientation</span>
                <button class="btn btn-sm" style="min-height:26px;padding:2px 8px;font-size:11px" data-action="reset-orient">Reset</button>
              </div>
              <div class="preset-row">
                <button class="btn btn-sm ${settings.orientation.pitch === 0 && settings.orientation.roll === 0 ? "btn-active" : ""}" data-action="preset-orient" data-pitch="0" data-roll="0">0\xB0</button>
                <button class="btn btn-sm ${settings.orientation.pitch === 45 ? "btn-active" : ""}" data-action="preset-orient" data-pitch="45" data-roll="0">45\xB0 Tilt</button>
                <button class="btn btn-sm ${settings.orientation.pitch === 90 ? "btn-active" : ""}" data-action="preset-orient" data-pitch="90" data-roll="0">90\xB0</button>
                <button class="btn btn-sm ${settings.orientation.pitch === 180 ? "btn-active" : ""}" data-action="preset-orient" data-pitch="180" data-roll="0">180\xB0</button>
              </div>
              <div class="slider-row">
                <div class="slider-head"><span>Pitch (X)</span><span class="slider-val">${settings.orientation.pitch}\xB0</span></div>
                <input type="range" min="-180" max="180" step="5" value="${settings.orientation.pitch}" data-slider="pitch" />
              </div>
              <div class="slider-row">
                <div class="slider-head"><span>Roll (Z)</span><span class="slider-val">${settings.orientation.roll}\xB0</span></div>
                <input type="range" min="-180" max="180" step="5" value="${settings.orientation.roll}" data-slider="roll" />
              </div>
              <div class="slider-row">
                <div class="slider-head"><span>Yaw (Y)</span><span class="slider-val">${settings.orientation.yaw}\xB0</span></div>
                <input type="range" min="-180" max="180" step="5" value="${settings.orientation.yaw}" data-slider="yaw" />
              </div>
            </div>

            <div class="panel-section">
              <div class="section-label">
                <span>Infill Pattern &amp; Density</span>
                <span class="slider-val">${settings.infillDensity}%</span>
              </div>
              <div class="pattern-grid">
                ${["honeycomb", "gyroid", "grid"].map((pat) => {
      const sub = pat === "honeycomb" ? "Balanced" : pat === "gyroid" ? "3D Wave" : "Fast";
      return `
                    <button class="pattern-btn ${settings.infillPattern === pat ? "active" : ""}" data-action="set-pattern" data-pattern="${pat}">
                      <span>${pat.charAt(0).toUpperCase() + pat.slice(1)}</span>
                      <span class="pattern-sub">${sub}</span>
                    </button>
                  `;
    }).join("")}
              </div>
              <div class="slider-row">
                <input type="range" min="10" max="100" step="5" value="${settings.infillDensity}" data-slider="density" />
                <div class="slider-head" style="font-size:11px;color:var(--text-dim)">
                  <span>10% Light</span>
                  <span>20% Balanced</span>
                  <span>100% Solid</span>
                </div>
              </div>
            </div>

            <div class="panel-section">
              <div class="section-label"><span>Scaffolds &amp; Adhesion</span></div>
              <div class="toggle-row">
                <div class="toggle-label">
                  <span>Auto-Supports</span>
                  <span class="toggle-sub">Holds &gt;45\xB0 overhangs (+mass/time)</span>
                </div>
                <button class="btn btn-sm ${settings.autoSupports ? "btn-amber" : ""}" data-action="toggle-supports">
                  ${settings.autoSupports ? "ON" : "OFF"}
                </button>
              </div>
              <div class="toggle-row ${challenge.showBrimControl ? "highlight" : ""}">
                <div class="toggle-label">
                  <span>Adhesion Brim</span>
                  <span class="toggle-sub">Anchors corners vs thermal warp</span>
                </div>
                <button class="btn btn-sm ${settings.brimEnabled ? "btn-emerald" : ""}" data-action="toggle-brim">
                  ${settings.brimEnabled ? "ON" : "OFF"}
                </button>
              </div>
            </div>
          </aside>

          <aside class="telemetry-panel interactive" aria-label="Live Slicer Metrics">
            <div class="section-label"><span>${challenge.partName}</span></div>
            <div class="mission-brief">
              ${challenge.briefing}
              <div class="mission-goal">Goal: ${challenge.objectiveSummary}</div>
            </div>
            <div class="metric-grid">
              <div class="metric-card ${massStatus}">
                <span class="metric-name">Filament</span>
                <span class="metric-value">${metrics.filamentMassG}g</span>
                <span class="metric-cap">Max ${challenge.maxMassBudgetG}g</span>
              </div>
              <div class="metric-card ${metrics.printTimeMin <= challenge.maxTimeBudgetMin ? "good" : "bad"}">
                <span class="metric-name">Print Time</span>
                <span class="metric-value">${formatMinutes(metrics.printTimeMin)}</span>
                <span class="metric-cap">Max ${formatMinutes(challenge.maxTimeBudgetMin)}</span>
              </div>
              <div class="metric-card ${overhangStatus}">
                <span class="metric-name">Max Overhang</span>
                <span class="metric-value">${metrics.maxOverhangDeg}\xB0</span>
                <span class="metric-cap">${settings.autoSupports ? "Supported" : "Safe \u226445\xB0"}</span>
              </div>
              <div class="metric-card ${challenge.testType === "thermal" ? thermalStatus : strengthStatus}">
                <span class="metric-name">${challenge.testType === "thermal" ? "Thermal Resist" : "Layer Strength"}</span>
                <span class="metric-value">${challenge.testType === "thermal" ? metrics.thermalResistance : metrics.estimatedStrength}%</span>
                <span class="metric-cap">Need \u2265${challenge.testType === "thermal" ? challenge.minThermalRequired : challenge.minStrengthRequired}%</span>
              </div>
            </div>
          </aside>
        </div>

        <div class="hud-bottom">
          ${mode === "testing" ? `<div class="testing-pill interactive">
                <span>${challenge.testType === "thermal" ? "Running Thermal Stress Chamber (-20\xB0C \u2194 +85\xB0C)..." : "Applying Structural Load Test..."}</span>
               </div>` : `<div class="action-dock interactive">
                ${mode === "slice" ? `<div class="slice-scrubber">
                      <button class="btn btn-sm" data-action="toggle-slice-play">${state.slicePlaying ? "Pause" : "Play"}</button>
                      <input type="range" min="5" max="100" step="1" value="${Math.round(state.sliceProgress * 100)}" data-slider="slice" />
                      <span class="slice-label">L ${currentLayer}/${totalLayers}</span>
                    </div>` : ""}
                <button class="btn ${mode === "slice" ? "btn-active" : ""}" data-action="toggle-slice">
                  ${mode === "slice" ? "Exit Slice Preview" : "Slice & Preview"}
                </button>
                <button class="btn btn-primary" data-action="run-test">
                  ${challenge.testButtonLabel}
                </button>
              </div>`}
        </div>
      </div>

      ${state.activeConcept ? this.renderConceptModal(state.activeConcept) : ""}
      ${state.glossaryOpen ? this.renderGlossaryModal() : ""}
      ${mode === "result" && state.outcome ? this.renderResultModal(state.outcome, challenge) : ""}
    `;
    this.bindEvents();
  }
  renderTitle(state) {
    this.root.innerHTML = `
      <div class="title-overlay">
        <div class="title-header">
          <div class="title-badge">Additive Manufacturing Simulator</div>
          <h1 class="title-heading">SLICER STRENGTH LAB</h1>
          <p class="title-sub">
            Rotate 3D-printed brackets, inspect glowing layer toolpaths, optimize Honeycomb &amp; Gyroid infill, and survive structural &amp; thermal load tests.
          </p>
        </div>
        <div class="title-footer">
          <div class="title-highlights">
            <span>Layer Anisotropy</span>
            <span>45\xB0 Overhangs</span>
            <span>20% Honeycomb Infill</span>
            <span>Thermal Chamber</span>
          </div>
          <button
            class="btn btn-primary"
            style="width:100%"
            data-action="start-lab"
            data-gate="${state.ready ? "ready" : "loading"}"
            ${state.ready ? "" : "disabled"}
          >
            ${state.ready ? "Start Engineering Lab" : "Warming Up 3D Slicer..."}
          </button>
        </div>
      </div>
    `;
    this.bindEvents();
  }
  renderTutorialBanner(state) {
    if (!state.tutorialActive || state.activeConcept || state.glossaryOpen || state.mode === "result" || state.mode === "testing") {
      return "";
    }
    const step = TUTORIAL_STEPS[state.tutorialStep];
    if (!step) return "";
    const text = this.isCoarsePointer ? step.mobileInstruction : step.instruction;
    return `
      <div class="tutorial-banner interactive" role="status">
        <div class="tutorial-head">
          <span class="tutorial-title">${step.title}</span>
          <button class="btn btn-sm" style="min-height:26px;padding:2px 8px;font-size:11px" data-action="skip-tutorial">Skip Guide</button>
        </div>
        <div class="tutorial-body">${text}</div>
      </div>
    `;
  }
  renderConceptModal(card) {
    return `
      <div class="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-tag">ENGINEERING CONCEPT \u2022 ${card.tag}</div>
          <h2 class="modal-title">${card.title}</h2>
          <p class="modal-text">${card.kidSummary}</p>
          <div class="modal-tip"><strong>Real-World Connection:</strong> ${card.realWorldTip}</div>
          <div class="modal-actions">
            <button class="btn btn-primary" data-action="dismiss-concept">Got It!</button>
          </div>
        </div>
      </div>
    `;
  }
  renderGlossaryModal() {
    const cards = Object.values(CONCEPT_CARDS);
    return `
      <div class="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-tag">K\u201312 ENGINEERING FIELD GUIDE</div>
          <h2 class="modal-title">3D Printing &amp; Slicer Glossary</h2>
          <div class="glossary-grid">
            ${cards.map(
      (c) => `
              <div class="glossary-entry">
                <h4>${c.title}</h4>
                <p>${c.kidSummary}</p>
              </div>
            `
    ).join("")}
          </div>
          <div class="modal-actions">
            <button class="btn btn-sm" data-action="restart-tutorial">Replay Tutorial</button>
            <button class="btn btn-primary" data-action="close-glossary">Back to Slicer</button>
          </div>
        </div>
      </div>
    `;
  }
  renderResultModal(outcome, challenge) {
    const starsStr = "\u2605".repeat(outcome.stars) + "\u2606".repeat(3 - outcome.stars);
    const hasNext = challenge.index < CHALLENGES.length - 1;
    return `
      <div class="modal-backdrop">
        <div class="modal-card ${outcome.passed ? "pass" : "fail"}" role="dialog" aria-modal="true">
          <div class="modal-tag">${outcome.passed ? "TEST PASSED" : "TEST FAILED \u2014 ANALYZE & RETRY"}</div>
          <h2 class="modal-title">${outcome.headline}</h2>
          ${outcome.passed ? `<div class="stars-row"><span>${starsStr}</span><span style="font-size:15px;color:#34d399;font-family:'SpaceMono',monospace">+${outcome.scoreGained} PTS</span></div>` : ""}
          <p class="modal-text">${outcome.summary}</p>
          <div class="reason-list">
            ${outcome.reasons.map(
      (r) => `
              <div class="reason-item ${r.ok ? "ok" : "bad"}">
                <div class="reason-head">${r.ok ? "\u2713" : "\u2715"} ${r.label}</div>
                <div>${r.detail}</div>
              </div>
            `
    ).join("")}
          </div>
          <div class="modal-actions">
            <button class="btn" data-action="retry-test">Adjust &amp; Retry</button>
            ${outcome.passed && hasNext ? `<button class="btn btn-primary" data-action="next-challenge">Next Challenge \u2192</button>` : ""}
          </div>
        </div>
      </div>
    `;
  }
  bindEvents() {
    this.root.querySelectorAll("[data-action]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const act = el.dataset.action;
        if (act === "start-lab") this.actions.onStartLab();
        else if (act === "select-challenge") {
          this.mobileDrawerOpen = false;
          this.actions.onSelectChallenge(Number(el.dataset.index || 0));
        } else if (act === "toggle-drawer") {
          this.mobileDrawerOpen = !this.mobileDrawerOpen;
          el.classList.toggle("btn-active", this.mobileDrawerOpen);
          const panel = this.root.querySelector(".slicer-panel");
          if (panel) panel.classList.toggle("mobile-open", this.mobileDrawerOpen);
          el.textContent = this.mobileDrawerOpen ? "Hide Slicer" : "Slicer Panel";
        } else if (act === "preset-orient") {
          const pitch = Number(el.dataset.pitch || 0);
          const roll = Number(el.dataset.roll || 0);
          this.actions.onUpdateSettings({ orientation: { pitch, roll, yaw: 0 } });
        } else if (act === "reset-orient") {
          this.actions.onUpdateSettings({ orientation: { pitch: 0, roll: 0, yaw: 0 } });
        } else if (act === "set-pattern") {
          const pattern = el.dataset.pattern;
          this.actions.onUpdateSettings({ infillPattern: pattern });
        } else if (act === "toggle-supports") {
          const isOn = el.textContent?.trim() === "ON";
          this.actions.onUpdateSettings({ autoSupports: !isOn });
        } else if (act === "toggle-brim") {
          const isOn = el.textContent?.trim() === "ON";
          this.actions.onUpdateSettings({ brimEnabled: !isOn });
        } else if (act === "toggle-slice") {
          this.mobileDrawerOpen = false;
          this.actions.onToggleSlice();
        } else if (act === "toggle-slice-play") {
          this.actions.onToggleSlicePlay();
        } else if (act === "run-test") {
          this.mobileDrawerOpen = false;
          this.actions.onRunTest();
        } else if (act === "retry-test") {
          this.actions.onRetry();
        } else if (act === "next-challenge") {
          this.actions.onNextChallenge();
        } else if (act === "skip-tutorial") {
          this.actions.onSkipTutorial();
        } else if (act === "restart-tutorial") {
          this.actions.onRestartTutorial();
        } else if (act === "toggle-mute") {
          this.actions.onToggleMute();
        } else if (act === "dismiss-concept") {
          this.actions.onDismissConcept();
        } else if (act === "open-glossary") {
          this.actions.onOpenGlossary();
        } else if (act === "close-glossary") {
          this.actions.onCloseGlossary();
        }
      });
    });
    this.root.querySelectorAll("[data-slider]").forEach((input) => {
      input.addEventListener("input", () => {
        const key = input.dataset.slider;
        const val = Number(input.value);
        if (key === "pitch" || key === "roll" || key === "yaw") {
          const pitchEl = this.root.querySelector('[data-slider="pitch"]');
          const rollEl = this.root.querySelector('[data-slider="roll"]');
          const yawEl = this.root.querySelector('[data-slider="yaw"]');
          this.actions.onUpdateSettings({
            orientation: {
              pitch: Number(pitchEl?.value ?? 0),
              roll: Number(rollEl?.value ?? 0),
              yaw: Number(yawEl?.value ?? 0)
            }
          });
        } else if (key === "density") {
          this.actions.onUpdateSettings({ infillDensity: val });
        } else if (key === "slice") {
          this.actions.onScrubSlice(val / 100);
        }
      });
    });
  }
};

// src/main.ts
var STORAGE_KEY = "slicer_strength_lab_progress_v1";
var DEFAULT_PROGRESS = {
  completedIds: [],
  bestScores: {},
  bestStars: {},
  seenConcepts: [],
  tutorialDone: false
};
function cloneSettings(s) {
  return {
    orientation: { ...s.orientation },
    infillPattern: s.infillPattern,
    infillDensity: s.infillDensity,
    autoSupports: s.autoSupports,
    brimEnabled: s.brimEnabled
  };
}
async function bootstrap() {
  const canvas = document.getElementById("scene-canvas");
  const uiRoot = document.getElementById("ui-root");
  const audio = new LabAudio();
  const progress = await loadState(STORAGE_KEY, DEFAULT_PROGRESS);
  let ready = false;
  let paused = false;
  let screen = "title";
  let mode = "orient";
  let challengeIndex = 0;
  let settings = cloneSettings(CHALLENGES[0].initialSettings);
  let activeConcept = null;
  let glossaryOpen = false;
  let outcome = null;
  let tutorialActive = !progress.tutorialDone;
  let tutorialStep = 0;
  let score = Object.values(progress.bestScores).reduce((sum, v) => sum + v, 0);
  const scene3d = new SlicerScene3D(canvas, () => {
    if (screen === "playing" && tutorialActive && tutorialStep === 0) {
      tutorialStep = 1;
      renderUI();
    }
  });
  let metrics = computeMetrics(
    CHALLENGES[0],
    settings,
    scene3d.getAnalysis()
  );
  const ui = new SlicerUI(uiRoot, {
    onStartLab: () => startLab(),
    onSelectChallenge: (idx) => {
      audio.play("click");
      void loadChallenge(idx);
    },
    onUpdateSettings: (partial) => applySettings(partial),
    onToggleSlice: () => toggleSliceMode(),
    onScrubSlice: (p) => {
      scene3d.setSliceProgress(p, settings, false);
      syncWindowGame();
      renderUI();
    },
    onToggleSlicePlay: () => {
      audio.play("click");
      scene3d.setSliceProgress(scene3d.getSliceProgress(), settings, !scene3d.isSliceAutoPlaying());
      renderUI();
    },
    onRunTest: () => runTest(),
    onRetry: () => {
      audio.play("click");
      outcome = null;
      mode = "orient";
      scene3d.setMode("orient", settings);
      syncWindowGame();
      renderUI();
    },
    onNextChallenge: () => {
      audio.play("click");
      const next = Math.min(CHALLENGES.length - 1, challengeIndex + 1);
      void loadChallenge(next);
    },
    onSkipTutorial: () => {
      audio.play("click");
      tutorialActive = false;
      progress.tutorialDone = true;
      void saveState(STORAGE_KEY, progress);
      syncWindowGame();
      renderUI();
    },
    onRestartTutorial: () => {
      audio.play("click");
      glossaryOpen = false;
      tutorialActive = true;
      tutorialStep = 0;
      void loadChallenge(0);
    },
    onToggleMute: () => {
      audio.toggleMute();
      renderUI();
    },
    onDismissConcept: () => {
      audio.play("click");
      activeConcept = null;
      renderUI();
    },
    onOpenGlossary: () => {
      audio.play("click");
      glossaryOpen = true;
      renderUI();
    },
    onCloseGlossary: () => {
      audio.play("click");
      glossaryOpen = false;
      renderUI();
    }
  });
  function renderUI() {
    ui.render({
      ready,
      screen,
      mode,
      score,
      muted: audio.isMuted(),
      challenge: CHALLENGES[challengeIndex],
      settings,
      metrics,
      progress,
      tutorialActive,
      tutorialStep,
      sliceProgress: scene3d.getSliceProgress(),
      slicePlaying: scene3d.isSliceAutoPlaying(),
      activeConcept,
      glossaryOpen,
      outcome
    });
  }
  function showConceptIfUnseen(conceptId) {
    if (progress.seenConcepts.includes(conceptId)) return;
    const card = CONCEPT_CARDS[conceptId];
    if (!card) return;
    progress.seenConcepts.push(conceptId);
    void saveState(STORAGE_KEY, progress);
    activeConcept = card;
  }
  async function loadChallenge(index) {
    challengeIndex = THREE5.MathUtils.clamp(index, 0, CHALLENGES.length - 1);
    const spec = CHALLENGES[challengeIndex];
    settings = cloneSettings(spec.initialSettings);
    mode = "orient";
    outcome = null;
    const analysis = await scene3d.loadChallengeModel(spec, settings);
    scene3d.setMode("orient", settings);
    metrics = computeMetrics(spec, settings, analysis);
    if (screen === "playing") {
      showConceptIfUnseen(spec.introConceptId);
    }
    syncWindowGame();
    renderUI();
  }
  function startLab() {
    if (!ready) return;
    audio.unlockAndStartBgm();
    audio.play("click");
    screen = "playing";
    scene3d.camera.position.set(4.5, 3.4, 5.1);
    scene3d.controls.target.set(0, 1, 0);
    scene3d.controls.update();
    if (!tutorialActive) {
      showConceptIfUnseen(CHALLENGES[challengeIndex].introConceptId);
    }
    syncWindowGame();
    renderUI();
  }
  function applySettings(partial) {
    const prevPitch = settings.orientation.pitch;
    const prevSupports = settings.autoSupports;
    const prevPattern = settings.infillPattern;
    settings = {
      ...settings,
      ...partial,
      orientation: partial.orientation ? { ...settings.orientation, ...partial.orientation } : settings.orientation
    };
    if (partial.orientation && partial.orientation.pitch !== prevPitch) {
      audio.play("rotate", { volume: 0.35 });
    } else {
      audio.play("click", { volume: 0.45 });
    }
    const spec = CHALLENGES[challengeIndex];
    const analysis = scene3d.applySettings(spec, settings);
    metrics = computeMetrics(spec, settings, analysis);
    if (tutorialActive && tutorialStep <= 1 && Math.abs(settings.orientation.pitch - 45) <= 10) {
      tutorialStep = 2;
    }
    if (screen === "playing" && !tutorialActive) {
      if (settings.autoSupports && !prevSupports) {
        showConceptIfUnseen("overhangs");
      } else if (settings.infillPattern !== prevPattern) {
        showConceptIfUnseen("infill");
      }
    }
    syncWindowGame();
    renderUI();
  }
  function toggleSliceMode(forceActive) {
    const nextSlice = forceActive !== void 0 ? forceActive : mode !== "slice";
    mode = nextSlice ? "slice" : "orient";
    audio.play(nextSlice ? "slice" : "click");
    scene3d.setMode(mode, settings);
    if (nextSlice && tutorialActive && tutorialStep <= 2) {
      tutorialStep = 3;
    }
    syncWindowGame();
    renderUI();
  }
  function runTest() {
    const spec = CHALLENGES[challengeIndex];
    const result = evaluateChallenge(spec, settings, metrics);
    outcome = result;
    mode = "testing";
    audio.play(spec.testType === "thermal" ? "thermal" : "test_start");
    scene3d.startTestAnimation(spec.testType, result);
    if (tutorialActive) {
      tutorialActive = false;
      progress.tutorialDone = true;
      void saveState(STORAGE_KEY, progress);
    }
    syncWindowGame();
    renderUI();
  }
  function finishTest() {
    if (!outcome) return;
    mode = "result";
    if (outcome.passed) {
      audio.play("pass");
      const spec = CHALLENGES[challengeIndex];
      if (!progress.completedIds.includes(spec.id)) {
        progress.completedIds.push(spec.id);
      }
      const prevBest = progress.bestScores[spec.id] ?? 0;
      if (outcome.scoreGained > prevBest) {
        progress.bestScores[spec.id] = outcome.scoreGained;
      }
      const prevStars = progress.bestStars[spec.id] ?? 0;
      if (outcome.stars > prevStars) {
        progress.bestStars[spec.id] = outcome.stars;
      }
      score = Object.values(progress.bestScores).reduce((sum, v) => sum + v, 0);
      void saveState(STORAGE_KEY, progress);
    } else {
      audio.play("fail");
      if (outcome.failureMode === "delamination") {
        showConceptIfUnseen("anisotropic");
      } else if (outcome.failureMode === "overhang") {
        showConceptIfUnseen("overhangs");
      } else if (outcome.failureMode === "warping") {
        showConceptIfUnseen("thermal");
      }
    }
    syncWindowGame();
    renderUI();
  }
  const gameHandle = {
    state: {
      screen,
      mode,
      score,
      lives: 3,
      challengeIndex,
      challengeId: CHALLENGES[0].id,
      tutorialStep,
      tutorialActive,
      sliceProgress: scene3d.getSliceProgress(),
      settings,
      metrics,
      lastOutcome: outcome,
      player: { x: 0, y: 0, z: 0 }
    },
    sim(seconds) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = 1 / 60;
      for (let i = 0; i < steps; i++) {
        const finished = scene3d.step(dt, settings, screen === "title");
        if (finished) finishTest();
      }
      syncWindowGame();
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    startLab() {
      startLab();
    },
    selectChallenge(idx) {
      void loadChallenge(idx);
    },
    applySettings(partial) {
      applySettings(partial);
    },
    toggleSliceMode(active) {
      toggleSliceMode(active);
    },
    runTest() {
      runTest();
    },
    skipTutorial() {
      tutorialActive = false;
      progress.tutorialDone = true;
      syncWindowGame();
      renderUI();
    },
    dismissModal() {
      activeConcept = null;
      glossaryOpen = false;
      if (mode === "result") {
        outcome = null;
        mode = "orient";
        scene3d.setMode("orient", settings);
      }
      syncWindowGame();
      renderUI();
    }
  };
  function syncWindowGame() {
    gameHandle.state.screen = screen;
    gameHandle.state.mode = mode;
    gameHandle.state.score = score;
    gameHandle.state.challengeIndex = challengeIndex;
    gameHandle.state.challengeId = CHALLENGES[challengeIndex].id;
    gameHandle.state.tutorialStep = tutorialStep;
    gameHandle.state.tutorialActive = tutorialActive;
    gameHandle.state.sliceProgress = scene3d.getSliceProgress();
    gameHandle.state.settings = cloneSettings(settings);
    gameHandle.state.metrics = { ...metrics };
    gameHandle.state.lastOutcome = outcome;
  }
  window.game = gameHandle;
  renderUI();
  await Promise.all([loadChallenge(0), audio.init()]);
  await scene3d.warmup();
  ready = true;
  renderUI();
  window.addEventListener("keydown", (e) => {
    if (screen !== "playing" || paused) return;
    if (e.key === "Escape") {
      if (activeConcept || glossaryOpen) {
        activeConcept = null;
        glossaryOpen = false;
        renderUI();
      } else if (mode === "slice") {
        toggleSliceMode(false);
      }
    }
  });
  const onResize = () => {
    scene3d.resize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener("resize", onResize);
  const timer = new THREE5.Timer();
  let lastSliceHudUpdate = 0;
  function animate(now) {
    requestAnimationFrame(animate);
    timer.update(now);
    const dt = Math.min(timer.getDelta(), 0.05);
    if (!paused) {
      const testFinished = scene3d.step(dt, settings, screen === "title");
      if (testFinished) {
        finishTest();
      }
      if (mode === "slice" && scene3d.isSliceAutoPlaying() && now - lastSliceHudUpdate > 140) {
        lastSliceHudUpdate = now;
        const label = uiRoot.querySelector(".slice-label");
        const range = uiRoot.querySelector('[data-slider="slice"]');
        const p = scene3d.getSliceProgress();
        if (label) label.textContent = `L ${Math.max(1, Math.round(p * 60))}/60`;
        if (range) range.value = String(Math.round(p * 100));
        gameHandle.state.sliceProgress = p;
      }
    }
    scene3d.render();
  }
  requestAnimationFrame(animate);
}
void bootstrap();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL21haW4udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvY2hhbGxlbmdlcy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc2NlbmUzZC50cyIsICIuLi9zcmMvc2xpY2VyVmlzdWFscy50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvc2hhZGVyV2FybXVwLnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IENIQUxMRU5HRVMsIENPTkNFUFRfQ0FSRFMgfSBmcm9tICcuL2NoYWxsZW5nZXMnO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFNsaWNlclNjZW5lM0QgfSBmcm9tICcuL3NjZW5lM2QnO1xuaW1wb3J0IHsgY29tcHV0ZU1ldHJpY3MsIGV2YWx1YXRlQ2hhbGxlbmdlIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IFNsaWNlclVJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgdHlwZSB7XG4gIENvbmNlcHRDYXJkLFxuICBHYW1lSGFuZGxlLFxuICBHYW1lU2NyZWVuLFxuICBMYWJNb2RlLFxuICBMaXZlTWV0cmljcyxcbiAgUGVyc2lzdGVkUHJvZ3Jlc3MsXG4gIFByaW50U2V0dGluZ3MsXG4gIFRlc3RPdXRjb21lLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU1RPUkFHRV9LRVkgPSAnc2xpY2VyX3N0cmVuZ3RoX2xhYl9wcm9ncmVzc192MSc7XG5cbmNvbnN0IERFRkFVTFRfUFJPR1JFU1M6IFBlcnNpc3RlZFByb2dyZXNzID0ge1xuICBjb21wbGV0ZWRJZHM6IFtdLFxuICBiZXN0U2NvcmVzOiB7fSxcbiAgYmVzdFN0YXJzOiB7fSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgdHV0b3JpYWxEb25lOiBmYWxzZSxcbn07XG5cbmZ1bmN0aW9uIGNsb25lU2V0dGluZ3MoczogUHJpbnRTZXR0aW5ncyk6IFByaW50U2V0dGluZ3Mge1xuICByZXR1cm4ge1xuICAgIG9yaWVudGF0aW9uOiB7IC4uLnMub3JpZW50YXRpb24gfSxcbiAgICBpbmZpbGxQYXR0ZXJuOiBzLmluZmlsbFBhdHRlcm4sXG4gICAgaW5maWxsRGVuc2l0eTogcy5pbmZpbGxEZW5zaXR5LFxuICAgIGF1dG9TdXBwb3J0czogcy5hdXRvU3VwcG9ydHMsXG4gICAgYnJpbUVuYWJsZWQ6IHMuYnJpbUVuYWJsZWQsXG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjZW5lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICBjb25zdCB1aVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG4gIGNvbnN0IHByb2dyZXNzID0gYXdhaXQgbG9hZFN0YXRlPFBlcnNpc3RlZFByb2dyZXNzPihTVE9SQUdFX0tFWSwgREVGQVVMVF9QUk9HUkVTUyk7XG5cbiAgbGV0IHJlYWR5ID0gZmFsc2U7XG4gIGxldCBwYXVzZWQgPSBmYWxzZTtcbiAgbGV0IHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIGxldCBtb2RlOiBMYWJNb2RlID0gJ29yaWVudCc7XG4gIGxldCBjaGFsbGVuZ2VJbmRleCA9IDA7XG4gIGxldCBzZXR0aW5nczogUHJpbnRTZXR0aW5ncyA9IGNsb25lU2V0dGluZ3MoQ0hBTExFTkdFU1swXS5pbml0aWFsU2V0dGluZ3MpO1xuICBsZXQgYWN0aXZlQ29uY2VwdDogQ29uY2VwdENhcmQgfCBudWxsID0gbnVsbDtcbiAgbGV0IGdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICBsZXQgb3V0Y29tZTogVGVzdE91dGNvbWUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHR1dG9yaWFsQWN0aXZlID0gIXByb2dyZXNzLnR1dG9yaWFsRG9uZTtcbiAgbGV0IHR1dG9yaWFsU3RlcCA9IDA7XG4gIGxldCBzY29yZSA9IE9iamVjdC52YWx1ZXMocHJvZ3Jlc3MuYmVzdFNjb3JlcykucmVkdWNlKChzdW0sIHYpID0+IHN1bSArIHYsIDApO1xuXG4gIGNvbnN0IHNjZW5lM2QgPSBuZXcgU2xpY2VyU2NlbmUzRChjYW52YXMsICgpID0+IHtcbiAgICBpZiAoc2NyZWVuID09PSAncGxheWluZycgJiYgdHV0b3JpYWxBY3RpdmUgJiYgdHV0b3JpYWxTdGVwID09PSAwKSB7XG4gICAgICB0dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgcmVuZGVyVUkoKTtcbiAgICB9XG4gIH0pO1xuXG4gIGxldCBtZXRyaWNzOiBMaXZlTWV0cmljcyA9IGNvbXB1dGVNZXRyaWNzKFxuICAgIENIQUxMRU5HRVNbMF0sXG4gICAgc2V0dGluZ3MsXG4gICAgc2NlbmUzZC5nZXRBbmFseXNpcygpLFxuICApO1xuXG4gIGNvbnN0IHVpID0gbmV3IFNsaWNlclVJKHVpUm9vdCwge1xuICAgIG9uU3RhcnRMYWI6ICgpID0+IHN0YXJ0TGFiKCksXG4gICAgb25TZWxlY3RDaGFsbGVuZ2U6IChpZHgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB2b2lkIGxvYWRDaGFsbGVuZ2UoaWR4KTtcbiAgICB9LFxuICAgIG9uVXBkYXRlU2V0dGluZ3M6IChwYXJ0aWFsKSA9PiBhcHBseVNldHRpbmdzKHBhcnRpYWwpLFxuICAgIG9uVG9nZ2xlU2xpY2U6ICgpID0+IHRvZ2dsZVNsaWNlTW9kZSgpLFxuICAgIG9uU2NydWJTbGljZTogKHApID0+IHtcbiAgICAgIHNjZW5lM2Quc2V0U2xpY2VQcm9ncmVzcyhwLCBzZXR0aW5ncywgZmFsc2UpO1xuICAgICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgICAgIHJlbmRlclVJKCk7XG4gICAgfSxcbiAgICBvblRvZ2dsZVNsaWNlUGxheTogKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHNjZW5lM2Quc2V0U2xpY2VQcm9ncmVzcyhzY2VuZTNkLmdldFNsaWNlUHJvZ3Jlc3MoKSwgc2V0dGluZ3MsICFzY2VuZTNkLmlzU2xpY2VBdXRvUGxheWluZygpKTtcbiAgICAgIHJlbmRlclVJKCk7XG4gICAgfSxcbiAgICBvblJ1blRlc3Q6ICgpID0+IHJ1blRlc3QoKSxcbiAgICBvblJldHJ5OiAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgb3V0Y29tZSA9IG51bGw7XG4gICAgICBtb2RlID0gJ29yaWVudCc7XG4gICAgICBzY2VuZTNkLnNldE1vZGUoJ29yaWVudCcsIHNldHRpbmdzKTtcbiAgICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gICAgICByZW5kZXJVSSgpO1xuICAgIH0sXG4gICAgb25OZXh0Q2hhbGxlbmdlOiAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgY29uc3QgbmV4dCA9IE1hdGgubWluKENIQUxMRU5HRVMubGVuZ3RoIC0gMSwgY2hhbGxlbmdlSW5kZXggKyAxKTtcbiAgICAgIHZvaWQgbG9hZENoYWxsZW5nZShuZXh0KTtcbiAgICB9LFxuICAgIG9uU2tpcFR1dG9yaWFsOiAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHByb2dyZXNzLnR1dG9yaWFsRG9uZSA9IHRydWU7XG4gICAgICB2b2lkIHNhdmVTdGF0ZShTVE9SQUdFX0tFWSwgcHJvZ3Jlc3MpO1xuICAgICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgICAgIHJlbmRlclVJKCk7XG4gICAgfSxcbiAgICBvblJlc3RhcnRUdXRvcmlhbDogKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIGdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICAgICAgdHV0b3JpYWxBY3RpdmUgPSB0cnVlO1xuICAgICAgdHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHZvaWQgbG9hZENoYWxsZW5nZSgwKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgcmVuZGVyVUkoKTtcbiAgICB9LFxuICAgIG9uRGlzbWlzc0NvbmNlcHQ6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICBhY3RpdmVDb25jZXB0ID0gbnVsbDtcbiAgICAgIHJlbmRlclVJKCk7XG4gICAgfSxcbiAgICBvbk9wZW5HbG9zc2FyeTogKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIGdsb3NzYXJ5T3BlbiA9IHRydWU7XG4gICAgICByZW5kZXJVSSgpO1xuICAgIH0sXG4gICAgb25DbG9zZUdsb3NzYXJ5OiAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG4gICAgICByZW5kZXJVSSgpO1xuICAgIH0sXG4gIH0pO1xuXG4gIGZ1bmN0aW9uIHJlbmRlclVJKCk6IHZvaWQge1xuICAgIHVpLnJlbmRlcih7XG4gICAgICByZWFkeSxcbiAgICAgIHNjcmVlbixcbiAgICAgIG1vZGUsXG4gICAgICBzY29yZSxcbiAgICAgIG11dGVkOiBhdWRpby5pc011dGVkKCksXG4gICAgICBjaGFsbGVuZ2U6IENIQUxMRU5HRVNbY2hhbGxlbmdlSW5kZXhdLFxuICAgICAgc2V0dGluZ3MsXG4gICAgICBtZXRyaWNzLFxuICAgICAgcHJvZ3Jlc3MsXG4gICAgICB0dXRvcmlhbEFjdGl2ZSxcbiAgICAgIHR1dG9yaWFsU3RlcCxcbiAgICAgIHNsaWNlUHJvZ3Jlc3M6IHNjZW5lM2QuZ2V0U2xpY2VQcm9ncmVzcygpLFxuICAgICAgc2xpY2VQbGF5aW5nOiBzY2VuZTNkLmlzU2xpY2VBdXRvUGxheWluZygpLFxuICAgICAgYWN0aXZlQ29uY2VwdCxcbiAgICAgIGdsb3NzYXJ5T3BlbixcbiAgICAgIG91dGNvbWUsXG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzaG93Q29uY2VwdElmVW5zZWVuKGNvbmNlcHRJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHByb2dyZXNzLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhjb25jZXB0SWQpKSByZXR1cm47XG4gICAgY29uc3QgY2FyZCA9IENPTkNFUFRfQ0FSRFNbY29uY2VwdElkXTtcbiAgICBpZiAoIWNhcmQpIHJldHVybjtcbiAgICBwcm9ncmVzcy5zZWVuQ29uY2VwdHMucHVzaChjb25jZXB0SWQpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNUT1JBR0VfS0VZLCBwcm9ncmVzcyk7XG4gICAgYWN0aXZlQ29uY2VwdCA9IGNhcmQ7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBsb2FkQ2hhbGxlbmdlKGluZGV4OiBudW1iZXIpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjaGFsbGVuZ2VJbmRleCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcChpbmRleCwgMCwgQ0hBTExFTkdFUy5sZW5ndGggLSAxKTtcbiAgICBjb25zdCBzcGVjID0gQ0hBTExFTkdFU1tjaGFsbGVuZ2VJbmRleF07XG4gICAgc2V0dGluZ3MgPSBjbG9uZVNldHRpbmdzKHNwZWMuaW5pdGlhbFNldHRpbmdzKTtcbiAgICBtb2RlID0gJ29yaWVudCc7XG4gICAgb3V0Y29tZSA9IG51bGw7XG4gICAgY29uc3QgYW5hbHlzaXMgPSBhd2FpdCBzY2VuZTNkLmxvYWRDaGFsbGVuZ2VNb2RlbChzcGVjLCBzZXR0aW5ncyk7XG4gICAgc2NlbmUzZC5zZXRNb2RlKCdvcmllbnQnLCBzZXR0aW5ncyk7XG4gICAgbWV0cmljcyA9IGNvbXB1dGVNZXRyaWNzKHNwZWMsIHNldHRpbmdzLCBhbmFseXNpcyk7XG5cbiAgICBpZiAoc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHNob3dDb25jZXB0SWZVbnNlZW4oc3BlYy5pbnRyb0NvbmNlcHRJZCk7XG4gICAgfVxuICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gICAgcmVuZGVyVUkoKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0TGFiKCk6IHZvaWQge1xuICAgIGlmICghcmVhZHkpIHJldHVybjtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIC8vIFJlc2V0IGNhbWVyYSB0byBjcmlzcCAzLzQgdmlldyBvZiB0aGUgTC1CcmFja2V0IHdpdGggYW1wbGUgaGVhZHJvb21cbiAgICBzY2VuZTNkLmNhbWVyYS5wb3NpdGlvbi5zZXQoNC41LCAzLjQsIDUuMSk7XG4gICAgc2NlbmUzZC5jb250cm9scy50YXJnZXQuc2V0KDAsIDEuMCwgMCk7XG4gICAgc2NlbmUzZC5jb250cm9scy51cGRhdGUoKTtcblxuICAgIC8vIFNob3cgQW5pc290cm9waWMgU3RyZW5ndGggY29uY2VwdCBvbiBmaXJzdCBlbnRyeSBpZiB0dXRvcmlhbCBpc24ndCBhY3RpdmVcbiAgICBpZiAoIXR1dG9yaWFsQWN0aXZlKSB7XG4gICAgICBzaG93Q29uY2VwdElmVW5zZWVuKENIQUxMRU5HRVNbY2hhbGxlbmdlSW5kZXhdLmludHJvQ29uY2VwdElkKTtcbiAgICB9XG4gICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgICByZW5kZXJVSSgpO1xuICB9XG5cbiAgZnVuY3Rpb24gYXBwbHlTZXR0aW5ncyhwYXJ0aWFsOiBQYXJ0aWFsPFByaW50U2V0dGluZ3M+KTogdm9pZCB7XG4gICAgY29uc3QgcHJldlBpdGNoID0gc2V0dGluZ3Mub3JpZW50YXRpb24ucGl0Y2g7XG4gICAgY29uc3QgcHJldlN1cHBvcnRzID0gc2V0dGluZ3MuYXV0b1N1cHBvcnRzO1xuICAgIGNvbnN0IHByZXZQYXR0ZXJuID0gc2V0dGluZ3MuaW5maWxsUGF0dGVybjtcblxuICAgIHNldHRpbmdzID0ge1xuICAgICAgLi4uc2V0dGluZ3MsXG4gICAgICAuLi5wYXJ0aWFsLFxuICAgICAgb3JpZW50YXRpb246IHBhcnRpYWwub3JpZW50YXRpb25cbiAgICAgICAgPyB7IC4uLnNldHRpbmdzLm9yaWVudGF0aW9uLCAuLi5wYXJ0aWFsLm9yaWVudGF0aW9uIH1cbiAgICAgICAgOiBzZXR0aW5ncy5vcmllbnRhdGlvbixcbiAgICB9O1xuXG4gICAgaWYgKHBhcnRpYWwub3JpZW50YXRpb24gJiYgcGFydGlhbC5vcmllbnRhdGlvbi5waXRjaCAhPT0gcHJldlBpdGNoKSB7XG4gICAgICBhdWRpby5wbGF5KCdyb3RhdGUnLCB7IHZvbHVtZTogMC4zNSB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBzcGVjID0gQ0hBTExFTkdFU1tjaGFsbGVuZ2VJbmRleF07XG4gICAgY29uc3QgYW5hbHlzaXMgPSBzY2VuZTNkLmFwcGx5U2V0dGluZ3Moc3BlYywgc2V0dGluZ3MpO1xuICAgIG1ldHJpY3MgPSBjb21wdXRlTWV0cmljcyhzcGVjLCBzZXR0aW5ncywgYW5hbHlzaXMpO1xuXG4gICAgLy8gVHV0b3JpYWwgcHJvZ3Jlc3Npb246IHRpbHRpbmcgUGl0Y2ggbmVhciA0NSBkZWcgYWR2YW5jZXMgdG8gU2xpY2Ugc3RlcFxuICAgIGlmIChcbiAgICAgIHR1dG9yaWFsQWN0aXZlICYmXG4gICAgICB0dXRvcmlhbFN0ZXAgPD0gMSAmJlxuICAgICAgTWF0aC5hYnMoc2V0dGluZ3Mub3JpZW50YXRpb24ucGl0Y2ggLSA0NSkgPD0gMTBcbiAgICApIHtcbiAgICAgIHR1dG9yaWFsU3RlcCA9IDI7XG4gICAgfVxuXG4gICAgLy8gQ29udGV4dHVhbCBjb25jZXB0IHBvcC11cCB3aGVuIGZpcnN0IGVuYWJsaW5nIEF1dG8tU3VwcG9ydHMgb3IgY2hhbmdpbmcgaW5maWxsXG4gICAgaWYgKHNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgaWYgKHNldHRpbmdzLmF1dG9TdXBwb3J0cyAmJiAhcHJldlN1cHBvcnRzKSB7XG4gICAgICAgIHNob3dDb25jZXB0SWZVbnNlZW4oJ292ZXJoYW5ncycpO1xuICAgICAgfSBlbHNlIGlmIChzZXR0aW5ncy5pbmZpbGxQYXR0ZXJuICE9PSBwcmV2UGF0dGVybikge1xuICAgICAgICBzaG93Q29uY2VwdElmVW5zZWVuKCdpbmZpbGwnKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBzeW5jV2luZG93R2FtZSgpO1xuICAgIHJlbmRlclVJKCk7XG4gIH1cblxuICBmdW5jdGlvbiB0b2dnbGVTbGljZU1vZGUoZm9yY2VBY3RpdmU/OiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgbmV4dFNsaWNlID0gZm9yY2VBY3RpdmUgIT09IHVuZGVmaW5lZCA/IGZvcmNlQWN0aXZlIDogbW9kZSAhPT0gJ3NsaWNlJztcbiAgICBtb2RlID0gbmV4dFNsaWNlID8gJ3NsaWNlJyA6ICdvcmllbnQnO1xuICAgIGF1ZGlvLnBsYXkobmV4dFNsaWNlID8gJ3NsaWNlJyA6ICdjbGljaycpO1xuICAgIHNjZW5lM2Quc2V0TW9kZShtb2RlLCBzZXR0aW5ncyk7XG5cbiAgICBpZiAobmV4dFNsaWNlICYmIHR1dG9yaWFsQWN0aXZlICYmIHR1dG9yaWFsU3RlcCA8PSAyKSB7XG4gICAgICB0dXRvcmlhbFN0ZXAgPSAzO1xuICAgIH1cblxuICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gICAgcmVuZGVyVUkoKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHJ1blRlc3QoKTogdm9pZCB7XG4gICAgY29uc3Qgc3BlYyA9IENIQUxMRU5HRVNbY2hhbGxlbmdlSW5kZXhdO1xuICAgIGNvbnN0IHJlc3VsdCA9IGV2YWx1YXRlQ2hhbGxlbmdlKHNwZWMsIHNldHRpbmdzLCBtZXRyaWNzKTtcbiAgICBvdXRjb21lID0gcmVzdWx0O1xuICAgIG1vZGUgPSAndGVzdGluZyc7XG5cbiAgICBhdWRpby5wbGF5KHNwZWMudGVzdFR5cGUgPT09ICd0aGVybWFsJyA/ICd0aGVybWFsJyA6ICd0ZXN0X3N0YXJ0Jyk7XG4gICAgc2NlbmUzZC5zdGFydFRlc3RBbmltYXRpb24oc3BlYy50ZXN0VHlwZSwgcmVzdWx0KTtcblxuICAgIGlmICh0dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgdHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHByb2dyZXNzLnR1dG9yaWFsRG9uZSA9IHRydWU7XG4gICAgICB2b2lkIHNhdmVTdGF0ZShTVE9SQUdFX0tFWSwgcHJvZ3Jlc3MpO1xuICAgIH1cblxuICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gICAgcmVuZGVyVUkoKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGZpbmlzaFRlc3QoKTogdm9pZCB7XG4gICAgaWYgKCFvdXRjb21lKSByZXR1cm47XG4gICAgbW9kZSA9ICdyZXN1bHQnO1xuICAgIGlmIChvdXRjb21lLnBhc3NlZCkge1xuICAgICAgYXVkaW8ucGxheSgncGFzcycpO1xuICAgICAgY29uc3Qgc3BlYyA9IENIQUxMRU5HRVNbY2hhbGxlbmdlSW5kZXhdO1xuICAgICAgaWYgKCFwcm9ncmVzcy5jb21wbGV0ZWRJZHMuaW5jbHVkZXMoc3BlYy5pZCkpIHtcbiAgICAgICAgcHJvZ3Jlc3MuY29tcGxldGVkSWRzLnB1c2goc3BlYy5pZCk7XG4gICAgICB9XG4gICAgICBjb25zdCBwcmV2QmVzdCA9IHByb2dyZXNzLmJlc3RTY29yZXNbc3BlYy5pZF0gPz8gMDtcbiAgICAgIGlmIChvdXRjb21lLnNjb3JlR2FpbmVkID4gcHJldkJlc3QpIHtcbiAgICAgICAgcHJvZ3Jlc3MuYmVzdFNjb3Jlc1tzcGVjLmlkXSA9IG91dGNvbWUuc2NvcmVHYWluZWQ7XG4gICAgICB9XG4gICAgICBjb25zdCBwcmV2U3RhcnMgPSBwcm9ncmVzcy5iZXN0U3RhcnNbc3BlYy5pZF0gPz8gMDtcbiAgICAgIGlmIChvdXRjb21lLnN0YXJzID4gcHJldlN0YXJzKSB7XG4gICAgICAgIHByb2dyZXNzLmJlc3RTdGFyc1tzcGVjLmlkXSA9IG91dGNvbWUuc3RhcnM7XG4gICAgICB9XG4gICAgICBzY29yZSA9IE9iamVjdC52YWx1ZXMocHJvZ3Jlc3MuYmVzdFNjb3JlcykucmVkdWNlKChzdW0sIHYpID0+IHN1bSArIHYsIDApO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoU1RPUkFHRV9LRVksIHByb2dyZXNzKTtcbiAgICB9IGVsc2Uge1xuICAgICAgYXVkaW8ucGxheSgnZmFpbCcpO1xuICAgICAgLy8gVGVhY2ggdGhlIHJlbGV2YW50IGNvbmNlcHQgaWYgdGhleSBmYWlsZWQgZHVlIHRvIGRlbGFtaW5hdGlvbiBvciBvdmVyaGFuZ3NcbiAgICAgIGlmIChvdXRjb21lLmZhaWx1cmVNb2RlID09PSAnZGVsYW1pbmF0aW9uJykge1xuICAgICAgICBzaG93Q29uY2VwdElmVW5zZWVuKCdhbmlzb3Ryb3BpYycpO1xuICAgICAgfSBlbHNlIGlmIChvdXRjb21lLmZhaWx1cmVNb2RlID09PSAnb3ZlcmhhbmcnKSB7XG4gICAgICAgIHNob3dDb25jZXB0SWZVbnNlZW4oJ292ZXJoYW5ncycpO1xuICAgICAgfSBlbHNlIGlmIChvdXRjb21lLmZhaWx1cmVNb2RlID09PSAnd2FycGluZycpIHtcbiAgICAgICAgc2hvd0NvbmNlcHRJZlVuc2VlbigndGhlcm1hbCcpO1xuICAgICAgfVxuICAgIH1cbiAgICBzeW5jV2luZG93R2FtZSgpO1xuICAgIHJlbmRlclVJKCk7XG4gIH1cblxuICBjb25zdCBnYW1lSGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgIHN0YXRlOiB7XG4gICAgICBzY3JlZW4sXG4gICAgICBtb2RlLFxuICAgICAgc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIGNoYWxsZW5nZUluZGV4LFxuICAgICAgY2hhbGxlbmdlSWQ6IENIQUxMRU5HRVNbMF0uaWQsXG4gICAgICB0dXRvcmlhbFN0ZXAsXG4gICAgICB0dXRvcmlhbEFjdGl2ZSxcbiAgICAgIHNsaWNlUHJvZ3Jlc3M6IHNjZW5lM2QuZ2V0U2xpY2VQcm9ncmVzcygpLFxuICAgICAgc2V0dGluZ3MsXG4gICAgICBtZXRyaWNzLFxuICAgICAgbGFzdE91dGNvbWU6IG91dGNvbWUsXG4gICAgICBwbGF5ZXI6IHsgeDogMCwgeTogMCwgejogMCB9LFxuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSAxIC8gNjA7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29uc3QgZmluaXNoZWQgPSBzY2VuZTNkLnN0ZXAoZHQsIHNldHRpbmdzLCBzY3JlZW4gPT09ICd0aXRsZScpO1xuICAgICAgICBpZiAoZmluaXNoZWQpIGZpbmlzaFRlc3QoKTtcbiAgICAgIH1cbiAgICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHBhdXNlZCA9IHRydWU7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBwYXVzZWQgPSBmYWxzZTtcbiAgICB9LFxuICAgIHN0YXJ0TGFiKCkge1xuICAgICAgc3RhcnRMYWIoKTtcbiAgICB9LFxuICAgIHNlbGVjdENoYWxsZW5nZShpZHg6IG51bWJlcikge1xuICAgICAgdm9pZCBsb2FkQ2hhbGxlbmdlKGlkeCk7XG4gICAgfSxcbiAgICBhcHBseVNldHRpbmdzKHBhcnRpYWw6IFBhcnRpYWw8UHJpbnRTZXR0aW5ncz4pIHtcbiAgICAgIGFwcGx5U2V0dGluZ3MocGFydGlhbCk7XG4gICAgfSxcbiAgICB0b2dnbGVTbGljZU1vZGUoYWN0aXZlPzogYm9vbGVhbikge1xuICAgICAgdG9nZ2xlU2xpY2VNb2RlKGFjdGl2ZSk7XG4gICAgfSxcbiAgICBydW5UZXN0KCkge1xuICAgICAgcnVuVGVzdCgpO1xuICAgIH0sXG4gICAgc2tpcFR1dG9yaWFsKCkge1xuICAgICAgdHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHByb2dyZXNzLnR1dG9yaWFsRG9uZSA9IHRydWU7XG4gICAgICBzeW5jV2luZG93R2FtZSgpO1xuICAgICAgcmVuZGVyVUkoKTtcbiAgICB9LFxuICAgIGRpc21pc3NNb2RhbCgpIHtcbiAgICAgIGFjdGl2ZUNvbmNlcHQgPSBudWxsO1xuICAgICAgZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG4gICAgICBpZiAobW9kZSA9PT0gJ3Jlc3VsdCcpIHtcbiAgICAgICAgb3V0Y29tZSA9IG51bGw7XG4gICAgICAgIG1vZGUgPSAnb3JpZW50JztcbiAgICAgICAgc2NlbmUzZC5zZXRNb2RlKCdvcmllbnQnLCBzZXR0aW5ncyk7XG4gICAgICB9XG4gICAgICBzeW5jV2luZG93R2FtZSgpO1xuICAgICAgcmVuZGVyVUkoKTtcbiAgICB9LFxuICB9O1xuXG4gIGZ1bmN0aW9uIHN5bmNXaW5kb3dHYW1lKCk6IHZvaWQge1xuICAgIGdhbWVIYW5kbGUuc3RhdGUuc2NyZWVuID0gc2NyZWVuO1xuICAgIGdhbWVIYW5kbGUuc3RhdGUubW9kZSA9IG1vZGU7XG4gICAgZ2FtZUhhbmRsZS5zdGF0ZS5zY29yZSA9IHNjb3JlO1xuICAgIGdhbWVIYW5kbGUuc3RhdGUuY2hhbGxlbmdlSW5kZXggPSBjaGFsbGVuZ2VJbmRleDtcbiAgICBnYW1lSGFuZGxlLnN0YXRlLmNoYWxsZW5nZUlkID0gQ0hBTExFTkdFU1tjaGFsbGVuZ2VJbmRleF0uaWQ7XG4gICAgZ2FtZUhhbmRsZS5zdGF0ZS50dXRvcmlhbFN0ZXAgPSB0dXRvcmlhbFN0ZXA7XG4gICAgZ2FtZUhhbmRsZS5zdGF0ZS50dXRvcmlhbEFjdGl2ZSA9IHR1dG9yaWFsQWN0aXZlO1xuICAgIGdhbWVIYW5kbGUuc3RhdGUuc2xpY2VQcm9ncmVzcyA9IHNjZW5lM2QuZ2V0U2xpY2VQcm9ncmVzcygpO1xuICAgIGdhbWVIYW5kbGUuc3RhdGUuc2V0dGluZ3MgPSBjbG9uZVNldHRpbmdzKHNldHRpbmdzKTtcbiAgICBnYW1lSGFuZGxlLnN0YXRlLm1ldHJpY3MgPSB7IC4uLm1ldHJpY3MgfTtcbiAgICBnYW1lSGFuZGxlLnN0YXRlLmxhc3RPdXRjb21lID0gb3V0Y29tZTtcbiAgfVxuXG4gIHdpbmRvdy5nYW1lID0gZ2FtZUhhbmRsZTtcblxuICAvLyBSZW5kZXIgaW5pdGlhbCBsb2FkaW5nIHRpdGxlIHNjcmVlbiB3aGlsZSBHTEIgJiBzaGFkZXJzIHdhcm0gdXBcbiAgcmVuZGVyVUkoKTtcblxuICAvLyBMb2FkIGluaXRpYWwgbW9kZWwgYW5kIGF1ZGlvIGluIHBhcmFsbGVsXG4gIGF3YWl0IFByb21pc2UuYWxsKFtsb2FkQ2hhbGxlbmdlKDApLCBhdWRpby5pbml0KCldKTtcbiAgYXdhaXQgc2NlbmUzZC53YXJtdXAoKTtcblxuICByZWFkeSA9IHRydWU7XG4gIHJlbmRlclVJKCk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciBkZXNrdG9wIGVyZ29ub21pY3NcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChzY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBwYXVzZWQpIHJldHVybjtcbiAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICBpZiAoYWN0aXZlQ29uY2VwdCB8fCBnbG9zc2FyeU9wZW4pIHtcbiAgICAgICAgYWN0aXZlQ29uY2VwdCA9IG51bGw7XG4gICAgICAgIGdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICAgICAgICByZW5kZXJVSSgpO1xuICAgICAgfSBlbHNlIGlmIChtb2RlID09PSAnc2xpY2UnKSB7XG4gICAgICAgIHRvZ2dsZVNsaWNlTW9kZShmYWxzZSk7XG4gICAgICB9XG4gICAgfVxuICB9KTtcblxuICAvLyBSZXNwb25zaXZlIHZpZXdwb3J0IHJlc2l6ZVxuICBjb25zdCBvblJlc2l6ZSA9ICgpID0+IHtcbiAgICBzY2VuZTNkLnJlc2l6ZSh3aW5kb3cuaW5uZXJXaWR0aCwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgfTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIG9uUmVzaXplKTtcblxuICAvLyBNYWluIHJlbmRlciBsb29wIHdpdGggVEhSRUUuVGltZXIgJiBjbGFtcGVkIGR0IDw9IDAuMDVzXG4gIGNvbnN0IHRpbWVyID0gbmV3IFRIUkVFLlRpbWVyKCk7XG4gIGxldCBsYXN0U2xpY2VIdWRVcGRhdGUgPSAwO1xuXG4gIGZ1bmN0aW9uIGFuaW1hdGUobm93OiBudW1iZXIpOiB2b2lkIHtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoYW5pbWF0ZSk7XG4gICAgdGltZXIudXBkYXRlKG5vdyk7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbih0aW1lci5nZXREZWx0YSgpLCAwLjA1KTtcbiAgICBpZiAoIXBhdXNlZCkge1xuICAgICAgY29uc3QgdGVzdEZpbmlzaGVkID0gc2NlbmUzZC5zdGVwKGR0LCBzZXR0aW5ncywgc2NyZWVuID09PSAndGl0bGUnKTtcbiAgICAgIGlmICh0ZXN0RmluaXNoZWQpIHtcbiAgICAgICAgZmluaXNoVGVzdCgpO1xuICAgICAgfVxuICAgICAgLy8gS2VlcCBzbGljZSBsYXllciBjb3VudGVyIHN5bmNlZCBzbW9vdGhseSBkdXJpbmcgYXV0by1wbGF5XG4gICAgICBpZiAobW9kZSA9PT0gJ3NsaWNlJyAmJiBzY2VuZTNkLmlzU2xpY2VBdXRvUGxheWluZygpICYmIG5vdyAtIGxhc3RTbGljZUh1ZFVwZGF0ZSA+IDE0MCkge1xuICAgICAgICBsYXN0U2xpY2VIdWRVcGRhdGUgPSBub3c7XG4gICAgICAgIGNvbnN0IGxhYmVsID0gdWlSb290LnF1ZXJ5U2VsZWN0b3IoJy5zbGljZS1sYWJlbCcpO1xuICAgICAgICBjb25zdCByYW5nZSA9IHVpUm9vdC5xdWVyeVNlbGVjdG9yPEhUTUxJbnB1dEVsZW1lbnQ+KCdbZGF0YS1zbGlkZXI9XCJzbGljZVwiXScpO1xuICAgICAgICBjb25zdCBwID0gc2NlbmUzZC5nZXRTbGljZVByb2dyZXNzKCk7XG4gICAgICAgIGlmIChsYWJlbCkgbGFiZWwudGV4dENvbnRlbnQgPSBgTCAke01hdGgubWF4KDEsIE1hdGgucm91bmQocCAqIDYwKSl9LzYwYDtcbiAgICAgICAgaWYgKHJhbmdlKSByYW5nZS52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKHAgKiAxMDApKTtcbiAgICAgICAgZ2FtZUhhbmRsZS5zdGF0ZS5zbGljZVByb2dyZXNzID0gcDtcbiAgICAgIH1cbiAgICB9XG4gICAgc2NlbmUzZC5yZW5kZXIoKTtcbiAgfVxuXG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShhbmltYXRlKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IENoYWxsZW5nZVNwZWMsIENvbmNlcHRDYXJkLCBUdXRvcmlhbFN0ZXAgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfQ0FSRFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRDYXJkPiA9IHtcbiAgYW5pc290cm9waWM6IHtcbiAgICBpZDogJ2FuaXNvdHJvcGljJyxcbiAgICB0aXRsZTogJ0FuaXNvdHJvcGljIFN0cmVuZ3RoICYgTGF5ZXIgTGluZXMnLFxuICAgIHRhZzogJ0NPUkUgUFJJTkNJUExFJyxcbiAgICBraWRTdW1tYXJ5OlxuICAgICAgJ1RoaW5rIG9mIGEgM0QgcHJpbnQgbGlrZSBhIHN0YWNrIG9mIHBhbmNha2VzIGdsdWVkIHRvZ2V0aGVyXHUyMDE0b3Igd29vZCBncmFpbiEgUGxhc3RpYyBmaWJlcnMgYXJlIHN1cGVyIHN0cm9uZyB3aGVuIHB1bGxlZCBBTE9ORyB0aGUgZmxhdCBsYXllcnMsIGJ1dCBtdWNoIGVhc2llciB0byBzbmFwIGFwYXJ0IEJFVFdFRU4gbGF5ZXJzIChjYWxsZWQgZGVsYW1pbmF0aW9uKS4nLFxuICAgIHJlYWxXb3JsZFRpcDpcbiAgICAgICdSZWFsIGFlcm9zcGFjZSBhbmQgcm9ib3RpY3MgZW5naW5lZXJzIHJvdGF0ZSBicmFja2V0cyBiZWZvcmUgc2xpY2luZyBzbyB0aGUgbWFpbiBwdWxsaW5nIGZvcmNlIHJ1bnMgYWxvbmcgdGhlIGxheWVyIGxpbmVzIGluc3RlYWQgb2YgcGVlbGluZyBsYXllcnMgYXBhcnQuJyxcbiAgICBhY2NlbnQ6ICdjeWFuJyxcbiAgfSxcbiAgb3ZlcmhhbmdzOiB7XG4gICAgaWQ6ICdvdmVyaGFuZ3MnLFxuICAgIHRpdGxlOiAnT3ZlcmhhbmdzICYgU3VwcG9ydCBTY2FmZm9sZHMnLFxuICAgIHRhZzogJ1BSSU5UIEdFT01FVFJZJyxcbiAgICBraWRTdW1tYXJ5OlxuICAgICAgJ0EgM0QgcHJpbnRlciBtZWx0cyBwbGFzdGljIGxheWVyIGJ5IGxheWVyIGZyb20gdGhlIGJvdHRvbSB1cFx1MjAxNGl0IGNhbm5vdCBwcmludCBpbiBtaWQtYWlyISBBbnkgZG93bndhcmQgc2xvcGUgc3RlZXBlciB0aGFuIDQ1XHUwMEIwIGdsb3dzIG9yYW5nZS9yZWQgYmVjYXVzZSBtb2x0ZW4gcGxhc3RpYyB3aWxsIGRyb29wIHVubGVzcyB5b3UgdGlsdCB0aGUgcGFydCBvciBhZGQgQXV0by1TdXBwb3J0cy4nLFxuICAgIHJlYWxXb3JsZFRpcDpcbiAgICAgICdUaWx0aW5nIGEgYnJhY2tldCB0byA0NVx1MDBCMCBvZnRlbiBsZXRzIGl0IHByaW50IGNsZWFubHkgd2l0aCB6ZXJvIHN1cHBvcnRzLCBzYXZpbmcgcGxhc3RpYywgcHJpbnQgdGltZSwgYW5kIGNsZWFudXAgd29yayEnLFxuICAgIGFjY2VudDogJ2FtYmVyJyxcbiAgfSxcbiAgaW5maWxsOiB7XG4gICAgaWQ6ICdpbmZpbGwnLFxuICAgIHRpdGxlOiAnSW5maWxsIFBhdHRlcm5zOiBIb25leWNvbWIsIEd5cm9pZCAmIEdyaWQnLFxuICAgIHRhZzogJ0lOVEVSTkFMIFNUUlVDVFVSRScsXG4gICAga2lkU3VtbWFyeTpcbiAgICAgICdKdXN0IGxpa2UgYmVlaGl2ZXMgYW5kIGJpcmQgYm9uZXMsIDNEIHByaW50cyBhcmUgbW9zdGx5IGhvbGxvdyBpbnNpZGUgd2l0aCBhIHNtYXJ0IGdlb21ldHJpYyBsYXR0aWNlIGNhbGxlZCBpbmZpbGwuIDIwJSBIb25leWNvbWIgZ2l2ZXMgZ3JlYXQgc3RyZW5ndGggaW4gYWxsIGRpcmVjdGlvbnMgd2l0aG91dCB3YXN0aW5nIHBsYXN0aWM7IEd5cm9pZCBoYW5kbGVzIHR3aXN0aW5nIGZyb20gZXZlcnkgYW5nbGU7IEdyaWQgaXMgZmFzdCBidXQgd2Vha2VyIGRpYWdvbmFsbHkuJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnUHJpbnRpbmcgYXQgMTAwJSBzb2xpZCByYXJlbHkgZG91YmxlcyBzdHJlbmd0aFx1MjAxNGl0IG1vc3RseSB3YXN0ZXMgZmlsYW1lbnQgYW5kIHRpbWUuIEVuZ2luZWVycyB1c3VhbGx5IHVzZSAxNSVcdTIwMTMzNSUgSG9uZXljb21iIG9yIEd5cm9pZCEnLFxuICAgIGFjY2VudDogJ2VtZXJhbGQnLFxuICB9LFxuICB0aGVybWFsOiB7XG4gICAgaWQ6ICd0aGVybWFsJyxcbiAgICB0aXRsZTogJ1RoZXJtYWwgV2FycGluZyAmIEJlZCBBZGhlc2lvbicsXG4gICAgdGFnOiAnVEhFUk1BTCBDSEFNQkVSJyxcbiAgICBraWRTdW1tYXJ5OlxuICAgICAgJ1doZW4gaG90IHBsYXN0aWMgY29vbHMgcmFwaWRseVx1MjAxNG9yIHN3aW5ncyBiZXR3ZWVuIGZyZWV6aW5nIGNvbGQgYW5kIHNjb3JjaGluZyBoZWF0XHUyMDE0aXQgc2hyaW5rcyEgVGhhdCBwdWxscyB0aGUgYm90dG9tIGNvcm5lcnMgdXB3YXJkIGxpa2UgYSBjdXJsaW5nIHBvdGF0byBjaGlwLiBBZGRpbmcgYW4gQWRoZXNpb24gQnJpbSBhbmNob3JzIHRoZSBlZGdlcyB0byB0aGUgYmVkLCB3aGlsZSBtb2RlcmF0ZSBpbmZpbGwgKDIwJVx1MjAxMzM1JSkgcHJldmVudHMgaGVhdnkgc2hyaW5rYWdlLicsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ0luZHVzdHJpYWwgcHJpbnRlcnMgdXNlIGhlYXRlZCBjaGFtYmVycywgYnJpbXMsIGFuZCBHeXJvaWQvSG9uZXljb21iIGluZmlsbCB0byBrZWVwIG91dGRvb3IgZWxlY3Ryb25pY3MgaG91c2luZ3MgZmxhdCBhbmQgd2FycC1mcmVlLicsXG4gICAgYWNjZW50OiAncm9zZScsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgaWQ6ICdpbnNwZWN0JyxcbiAgICB0aXRsZTogJ1N0ZXAgMSBvZiA0OiBJbnNwZWN0IE92ZXJoYW5ncycsXG4gICAgaW5zdHJ1Y3Rpb246ICdEcmFnIGluIHRoZSAzRCB2aWV3cG9ydCB0byBvcmJpdCBhcm91bmQgdGhlIEwtQnJhY2tldC4gTm90aWNlIHRoZSBnbG93aW5nIG9yYW5nZSB1bmRlcnNpZGVcdTIwMTR0aGF0IDkwXHUwMEIwIG92ZXJoYW5nIGNhbm5vdCBwcmludCBpbiBtaWQtYWlyIScsXG4gICAgbW9iaWxlSW5zdHJ1Y3Rpb246ICdEcmFnIHdpdGggb25lIGZpbmdlciB0byBvcmJpdCBhcm91bmQgdGhlIEwtQnJhY2tldCBhbmQgaW5zcGVjdCB0aGUgZ2xvd2luZyBvcmFuZ2Ugb3ZlcmhhbmcuJyxcbiAgICBoaW50OiAnT3JiaXQgdGhlIGNhbWVyYSBzbGlnaHRseSB0byBjb250aW51ZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdvcmllbnQnLFxuICAgIHRpdGxlOiAnU3RlcCAyIG9mIDQ6IFRpbHQgUGl0Y2ggdG8gNDVcdTAwQjAnLFxuICAgIGluc3RydWN0aW9uOiAnQ2xpY2sgdGhlIFwiNDVcdTAwQjAgVGlsdFwiIGJ1dHRvbiAob3IgZHJhZyB0aGUgUGl0Y2ggc2xpZGVyIHRvIDQ1XHUwMEIwKS4gV2F0Y2ggdGhlIGhvcml6b250YWwgbGF5ZXIgbGluZXMgYWxpZ24gYWNyb3NzIHRoZSBjb3JuZXIgYW5kIHRoZSBvdmVyaGFuZyB3YXJuaW5nIHR1cm4gZ3JlZW4hJyxcbiAgICBtb2JpbGVJbnN0cnVjdGlvbjogJ1RhcCB0aGUgXCI0NVx1MDBCMCBUaWx0XCIgYnV0dG9uIHRvIHJvdGF0ZSB0aGUgYnJhY2tldCBhbmQgZWxpbWluYXRlIHRoZSBzdGVlcCBvdmVyaGFuZy4nLFxuICAgIGhpbnQ6ICdTZXQgUGl0Y2ggYmV0d2VlbiAzNVx1MDBCMCBhbmQgNTVcdTAwQjAuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2xpY2UnLFxuICAgIHRpdGxlOiAnU3RlcCAzIG9mIDQ6IFNsaWNlICYgUHJldmlldyBUb29scGF0aHMnLFxuICAgIGluc3RydWN0aW9uOiAnQ2xpY2sgXCJTbGljZSAmIFByZXZpZXdcIiBhdCB0aGUgYm90dG9tIHRvIHBlZWsgaW5zaWRlIHRoZSB0cmFuc2x1Y2VudCBzaGVsbCBhbmQgc2VlIHRoZSBnbG93aW5nIDIwJSBIb25leWNvbWIgaW5maWxsIHBhdHRlcm4uJyxcbiAgICBtb2JpbGVJbnN0cnVjdGlvbjogJ1RhcCBcIlNsaWNlICYgUHJldmlld1wiIGJlbG93IHRvIGluc3BlY3QgdGhlIGdsb3dpbmcgbGF5ZXJzIGFuZCAyMCUgSG9uZXljb21iIGluZmlsbC4nLFxuICAgIGhpbnQ6ICdPcGVuIFNsaWNlICYgUHJldmlldyB0byBzZWUgdGhlIGludGVybmFsIHRvb2xwYXRocy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0ZXN0JyxcbiAgICB0aXRsZTogJ1N0ZXAgNCBvZiA0OiBSdW4gdGhlIExvYWQgVGVzdCcsXG4gICAgaW5zdHJ1Y3Rpb246ICdQcmVzcyBcIlJ1biBMb2FkIFRlc3RcIiB0byBhcHBseSByZWFsIHRlbnNpbGUgZm9yY2UgdG8geW91ciBicmFja2V0IGFuZCB2ZXJpZnkgd2hldGhlciB5b3VyIGxheWVyIG9yaWVudGF0aW9uIHN1cnZpdmVzIScsXG4gICAgbW9iaWxlSW5zdHJ1Y3Rpb246ICdUYXAgXCJSdW4gTG9hZCBUZXN0XCIgdG8gdGVzdCB5b3VyIGJyYWNrZXQgdW5kZXIgdGVuc2lsZSBsb2FkIScsXG4gICAgaGludDogJ0NsaWNrIFJ1biBMb2FkIFRlc3QgdG8gY29tcGxldGUgb25ib2FyZGluZy4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENIQUxMRU5HRVM6IENoYWxsZW5nZVNwZWNbXSA9IFtcbiAge1xuICAgIGlkOiAnYnJhY2tldF9vdmVyaGFuZycsXG4gICAgaW5kZXg6IDAsXG4gICAgdGl0bGU6ICdDaGFsbGVuZ2UgMTogQnJhY2tldCBPdmVyaGFuZyAmIExheWVyIEFsaWdubWVudCcsXG4gICAgc2hvcnRUaXRsZTogJzEuIEwtQnJhY2tldCcsXG4gICAgbW9kZWxVcmw6ICdhc3NldHMvbW9kZWxzL2JyYWNrZXQuZ2xiJyxcbiAgICBwYXJ0TmFtZTogJ1N0cnVjdHVyYWwgTC1CcmFja2V0JyxcbiAgICB0ZXN0VHlwZTogJ3RlbnNpbGUnLFxuICAgIHRlc3RCdXR0b25MYWJlbDogJ1J1biBMb2FkIFRlc3QnLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ1RoaXMgd2FsbC1tb3VudGVkIEwtQnJhY2tldCBjYXJyaWVzIGEgaGVhdnkgZGlhZ29uYWwgcHVsbCBhY3Jvc3MgaXRzIGNvcm5lci4gUmlnaHQgbm93IGl0cyBob3Jpem9udGFsIGFybSBoYXMgYSA5MFx1MDBCMCBvdmVyaGFuZyBhbmQgd2VhayBsYXllciBhbGlnbm1lbnQuIFRpbHQgUGl0Y2ggYnkgNDVcdTAwQjAgdG8gc2VsZi1zdXBwb3J0IHRoZSBhcm0gYW5kIGFsaWduIHRoZSBsYXllciBsaW5lcyEnLFxuICAgIG9iamVjdGl2ZVN1bW1hcnk6ICdUaWx0IFBpdGNoIH40NVx1MDBCMCBcdTIwMjIgT3ZlcmhhbmcgXHUyMjY0IDQ1XHUwMEIwIFx1MjAyMiBNYXNzIFx1MjI2NCA0OGcnLFxuICAgIGxvYWRBeGlzTG9jYWw6IFswLCAwLjcwNywgMC43MDddLFxuICAgIGJhc2VTaGVsbE1hc3NHOiAyNixcbiAgICBiYXNlUHJpbnRUaW1lTWluOiA1OCxcbiAgICBtYXhNYXNzQnVkZ2V0RzogNDgsXG4gICAgbWF4VGltZUJ1ZGdldE1pbjogMTE1LFxuICAgIG1pblN0cmVuZ3RoUmVxdWlyZWQ6IDc0LFxuICAgIG1pblRoZXJtYWxSZXF1aXJlZDogMCxcbiAgICBtYXhPdmVyaGFuZ1dpdGhvdXRTdXBwb3J0czogNDgsXG4gICAgaW5pdGlhbFNldHRpbmdzOiB7XG4gICAgICBvcmllbnRhdGlvbjogeyBwaXRjaDogMCwgcm9sbDogMCwgeWF3OiAwIH0sXG4gICAgICBpbmZpbGxQYXR0ZXJuOiAnaG9uZXljb21iJyxcbiAgICAgIGluZmlsbERlbnNpdHk6IDIwLFxuICAgICAgYXV0b1N1cHBvcnRzOiBmYWxzZSxcbiAgICAgIGJyaW1FbmFibGVkOiBmYWxzZSxcbiAgICB9LFxuICAgIGlkZWFsUGl0Y2hEZWc6IDQ1LFxuICAgIGludHJvQ29uY2VwdElkOiAnYW5pc290cm9waWMnLFxuICAgIHNob3dCcmltQ29udHJvbDogZmFsc2UsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NhbnRpbGV2ZXJfaW5maWxsJyxcbiAgICBpbmRleDogMSxcbiAgICB0aXRsZTogJ0NoYWxsZW5nZSAyOiBDYW50aWxldmVyIE11bHRpLUF4aXMgU3RyZW5ndGgnLFxuICAgIHNob3J0VGl0bGU6ICcyLiBDYW50aWxldmVyJyxcbiAgICBtb2RlbFVybDogJ2Fzc2V0cy9tb2RlbHMvY2FudGlsZXZlci5nbGInLFxuICAgIHBhcnROYW1lOiAnUm9ib3QgQ2FudGlsZXZlciBBcm0nLFxuICAgIHRlc3RUeXBlOiAnbXVsdGlheGlzJyxcbiAgICB0ZXN0QnV0dG9uTGFiZWw6ICdSdW4gTXVsdGktQXhpcyBUZXN0JyxcbiAgICBicmllZmluZzpcbiAgICAgICdBIHJvYm90aWMgY3JhbmUgYXJtIGZhY2VzIGJlbmRpbmcgYW5kIHR3aXN0aW5nIGZvcmNlcyBmcm9tIG11bHRpcGxlIGFuZ2xlcy4gU3RhbmRpbmcgdXByaWdodCBicmVha3MgaXQgYWxvbmcgd2VhayBsYXllcnMhIExheSBpdCBmbGF0IChQaXRjaCAwXHUwMEIwLCBSb2xsIDBcdTAwQjApLCBwaWNrIDIwJVx1MjAxMzM1JSBIb25leWNvbWIgb3IgR3lyb2lkIGluZmlsbCwgYW5kIHN0YXkgd2l0aGluIG1hc3MgJiB0aW1lIGJ1ZGdldHMuJyxcbiAgICBvYmplY3RpdmVTdW1tYXJ5OiAnU3RyZW5ndGggXHUyMjY1IDc4JSBcdTIwMjIgTWFzcyBcdTIyNjQgNTRnIFx1MjAyMiBUaW1lIFx1MjI2NCAxMjVtJyxcbiAgICBsb2FkQXhpc0xvY2FsOiBbMSwgMCwgMF0sXG4gICAgYmFzZVNoZWxsTWFzc0c6IDMxLFxuICAgIGJhc2VQcmludFRpbWVNaW46IDY4LFxuICAgIG1heE1hc3NCdWRnZXRHOiA1NCxcbiAgICBtYXhUaW1lQnVkZ2V0TWluOiAxMjUsXG4gICAgbWluU3RyZW5ndGhSZXF1aXJlZDogNzgsXG4gICAgbWluVGhlcm1hbFJlcXVpcmVkOiAwLFxuICAgIG1heE92ZXJoYW5nV2l0aG91dFN1cHBvcnRzOiA1MCxcbiAgICBpbml0aWFsU2V0dGluZ3M6IHtcbiAgICAgIG9yaWVudGF0aW9uOiB7IHBpdGNoOiAwLCByb2xsOiA5MCwgeWF3OiAwIH0sXG4gICAgICBpbmZpbGxQYXR0ZXJuOiAnZ3JpZCcsXG4gICAgICBpbmZpbGxEZW5zaXR5OiAxMCxcbiAgICAgIGF1dG9TdXBwb3J0czogZmFsc2UsXG4gICAgICBicmltRW5hYmxlZDogZmFsc2UsXG4gICAgfSxcbiAgICBpZGVhbFBpdGNoRGVnOiAwLFxuICAgIGludHJvQ29uY2VwdElkOiAnaW5maWxsJyxcbiAgICBzaG93QnJpbUNvbnRyb2w6IGZhbHNlLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0aGVybWFsX2NoYW1iZXInLFxuICAgIGluZGV4OiAyLFxuICAgIHRpdGxlOiAnQ2hhbGxlbmdlIDM6IFRoZXJtYWwgU3RyZXNzIENoYW1iZXInLFxuICAgIHNob3J0VGl0bGU6ICczLiBUaGVybWFsIENoYW1iZXInLFxuICAgIG1vZGVsVXJsOiAnYXNzZXRzL21vZGVscy9icmlkZ2VfaG91c2luZy5nbGInLFxuICAgIHBhcnROYW1lOiAnU2Vuc29yIEJyaWRnZSBIb3VzaW5nJyxcbiAgICB0ZXN0VHlwZTogJ3RoZXJtYWwnLFxuICAgIHRlc3RCdXR0b25MYWJlbDogJ1J1biBUaGVybWFsIFRlc3QnLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ1JhcGlkIHN3aW5ncyBmcm9tIC0yMFx1MDBCMEMgdG8gKzg1XHUwMEIwQyBjYXVzZSB1bmV2ZW4gc2hyaW5rYWdlIGFuZCBjb3JuZXIgd2FycGluZyEgQmFsYW5jZSAyMCVcdTIwMTMzNSUgSG9uZXljb21iL0d5cm9pZCBpbmZpbGwgKHRvbyBkZW5zZSB3YXJwcyBtb3JlISksIGZsaXAgb3Igc3VwcG9ydCB0aGUgYnJpZGdlIHJvb2YsIGFuZCBlbmFibGUgQmVkIEFkaGVzaW9uIEJyaW0gdG8gYW5jaG9yIHRoZSBjb3JuZXJzLicsXG4gICAgb2JqZWN0aXZlU3VtbWFyeTogJ1RoZXJtYWwgXHUyMjY1IDc2JSBcdTIwMjIgT3ZlcmhhbmcvU3VwcG9ydHMgT0sgXHUyMDIyIE1hc3MgXHUyMjY0IDY0ZycsXG4gICAgbG9hZEF4aXNMb2NhbDogWzEsIDAsIDAuMjVdLFxuICAgIGJhc2VTaGVsbE1hc3NHOiAzNixcbiAgICBiYXNlUHJpbnRUaW1lTWluOiA3OCxcbiAgICBtYXhNYXNzQnVkZ2V0RzogNjQsXG4gICAgbWF4VGltZUJ1ZGdldE1pbjogMTUwLFxuICAgIG1pblN0cmVuZ3RoUmVxdWlyZWQ6IDY4LFxuICAgIG1pblRoZXJtYWxSZXF1aXJlZDogNzYsXG4gICAgbWF4T3ZlcmhhbmdXaXRob3V0U3VwcG9ydHM6IDQ4LFxuICAgIGluaXRpYWxTZXR0aW5nczoge1xuICAgICAgb3JpZW50YXRpb246IHsgcGl0Y2g6IDAsIHJvbGw6IDAsIHlhdzogMCB9LFxuICAgICAgaW5maWxsUGF0dGVybjogJ2dyaWQnLFxuICAgICAgaW5maWxsRGVuc2l0eTogODAsXG4gICAgICBhdXRvU3VwcG9ydHM6IGZhbHNlLFxuICAgICAgYnJpbUVuYWJsZWQ6IGZhbHNlLFxuICAgIH0sXG4gICAgaWRlYWxQaXRjaERlZzogMTgwLFxuICAgIGludHJvQ29uY2VwdElkOiAndGhlcm1hbCcsXG4gICAgc2hvd0JyaW1Db250cm9sOiB0cnVlLFxuICB9LFxuXTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeE5hbWUgPVxuICB8ICdjbGljaydcbiAgfCAncm90YXRlJ1xuICB8ICdzbGljZSdcbiAgfCAndGVzdF9zdGFydCdcbiAgfCAncGFzcydcbiAgfCAnZmFpbCdcbiAgfCAndGhlcm1hbCc7XG5cbmV4cG9ydCBjbGFzcyBMYWJBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNTUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3NsaWNlcl9zdHJlbmd0aF9sYWJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fbGFiLm1wMycsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgIHJvdGF0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfcm90YXRlLndhdicsXG4gICAgICBzbGljZTogJ2Fzc2V0cy9hdWRpby9zZnhfc2xpY2Uud2F2JyxcbiAgICAgIHRlc3Rfc3RhcnQ6ICdhc3NldHMvYXVkaW8vc2Z4X3Rlc3Rfc3RhcnQud2F2JyxcbiAgICAgIHBhc3M6ICdhc3NldHMvYXVkaW8vc2Z4X3Bhc3Mud2F2JyxcbiAgICAgIGZhaWw6ICdhc3NldHMvYXVkaW8vc2Z4X2ZhaWwud2F2JyxcbiAgICAgIHRoZXJtYWw6ICdhc3NldHMvYXVkaW8vc2Z4X3RoZXJtYWwud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIGZhZGVNczogNzAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoc2Z4OiBTZnhOYW1lLCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KHNmeCwge1xuICAgICAgdm9sdW1lOiBvcHRzPy52b2x1bWUgPz8gMC42LFxuICAgICAgcmF0ZTogb3B0cz8ucmF0ZSA/PyAxLFxuICAgICAgaml0dGVyOiBvcHRzPy5qaXR0ZXIgPz8gMC4wNCxcbiAgICB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDUwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IE9yYml0Q29udHJvbHMgfSBmcm9tICd0aHJlZS9hZGRvbnMvY29udHJvbHMvT3JiaXRDb250cm9scy5qcyc7XG5pbXBvcnQgeyBHTFRGTG9hZGVyIH0gZnJvbSAndGhyZWUvYWRkb25zL2xvYWRlcnMvR0xURkxvYWRlci5qcyc7XG5pbXBvcnQgeyBFZmZlY3RDb21wb3NlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9wb3N0cHJvY2Vzc2luZy9FZmZlY3RDb21wb3Nlci5qcyc7XG5pbXBvcnQgeyBSZW5kZXJQYXNzIH0gZnJvbSAndGhyZWUvYWRkb25zL3Bvc3Rwcm9jZXNzaW5nL1JlbmRlclBhc3MuanMnO1xuaW1wb3J0IHsgVW5yZWFsQmxvb21QYXNzIH0gZnJvbSAndGhyZWUvYWRkb25zL3Bvc3Rwcm9jZXNzaW5nL1VucmVhbEJsb29tUGFzcy5qcyc7XG5pbXBvcnQgeyBPdXRwdXRQYXNzIH0gZnJvbSAndGhyZWUvYWRkb25zL3Bvc3Rwcm9jZXNzaW5nL091dHB1dFBhc3MuanMnO1xuaW1wb3J0IHtcbiAgYnVpbGRJbmZpbGxTbGljZUxpbmVzLFxuICBjcmVhdGVQcmludEJlZFRleHR1cmUsXG4gIGNyZWF0ZVNsaWNlclNoYWRlck1hdGVyaWFsLFxuICB0eXBlIFNsaWNlclVuaWZvcm1zLFxufSBmcm9tICcuL3NsaWNlclZpc3VhbHMnO1xuaW1wb3J0IHsgYW5hbHl6ZU1lc2hPcmllbnRhdGlvbiwgdHlwZSBHZW9tZXRyeUFuYWx5c2lzIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IHdhcm11cFNoYWRlcnMgfSBmcm9tICcuL3NoYWRlcldhcm11cCc7XG5pbXBvcnQgdHlwZSB7IENoYWxsZW5nZVNwZWMsIExhYk1vZGUsIFByaW50U2V0dGluZ3MsIFRlc3RPdXRjb21lIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBTbGljZXJTY2VuZTNEIHtcbiAgcHVibGljIHJlYWRvbmx5IHJlbmRlcmVyOiBUSFJFRS5XZWJHTFJlbmRlcmVyO1xuICBwdWJsaWMgcmVhZG9ubHkgc2NlbmU6IFRIUkVFLlNjZW5lO1xuICBwdWJsaWMgcmVhZG9ubHkgY2FtZXJhOiBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYTtcbiAgcHVibGljIHJlYWRvbmx5IGNvbnRyb2xzOiBPcmJpdENvbnRyb2xzO1xuICBwcml2YXRlIHJlYWRvbmx5IGNvbXBvc2VyOiBFZmZlY3RDb21wb3NlcjtcbiAgcHJpdmF0ZSByZWFkb25seSBibG9vbVBhc3M6IFVucmVhbEJsb29tUGFzcztcblxuICBwcml2YXRlIHJlYWRvbmx5IGxvYWRlciA9IG5ldyBHTFRGTG9hZGVyKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgbW9kZWxDYWNoZSA9IG5ldyBNYXA8c3RyaW5nLCBUSFJFRS5CdWZmZXJHZW9tZXRyeT4oKTtcblxuICBwcml2YXRlIHJlYWRvbmx5IHBhcnRSb290ID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgcGFydE1lc2g6IFRIUkVFLk1lc2ggfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhY3RpdmVHZW9tZXRyeTogVEhSRUUuQnVmZmVyR2VvbWV0cnkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByZWFkb25seSBzbGljZXJNYXQ6IFRIUkVFLlNoYWRlck1hdGVyaWFsO1xuICBwcml2YXRlIHJlYWRvbmx5IHVuaWZvcm1zOiBTbGljZXJVbmlmb3JtcztcblxuICAvLyBTdXBwb3J0IHNjYWZmb2xkIGluc3RhbmNlZCBwaWxsYXJzXG4gIHByaXZhdGUgcmVhZG9ubHkgc3VwcG9ydEluc3RhbmNlZDogVEhSRUUuSW5zdGFuY2VkTWVzaDtcbiAgcHJpdmF0ZSByZWFkb25seSBtYXhTdXBwb3J0cyA9IDE4MDtcblxuICAvLyBCZWQgYWRoZXNpb24gYnJpbSByaW5nXG4gIHByaXZhdGUgcmVhZG9ubHkgYnJpbU1lc2g6IFRIUkVFLk1lc2g7XG5cbiAgLy8gU2xpY2UgJiBQcmV2aWV3IHZpc3VhbHM6IGdsb3dpbmcgaW5maWxsIGxpbmVzICsgYW5pbWF0ZWQgbm96emxlIGhlYWRcbiAgcHJpdmF0ZSByZWFkb25seSBzbGljZUdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgaW5maWxsTGluZXM6IFRIUkVFLkxpbmVTZWdtZW50cyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHJlYWRvbmx5IG5venpsZUdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG5cbiAgLy8gTG9hZCB0ZXN0IDNEIGZvcmNlIGFycm93c1xuICBwcml2YXRlIHJlYWRvbmx5IGZvcmNlQXJyb3dHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuXG4gIC8vIFRoZXJtYWwgY2hhbWJlciB2aXN1YWwgZW5jbG9zdXJlICYgY29pbHNcbiAgcHJpdmF0ZSByZWFkb25seSB0aGVybWFsQ2hhbWJlckdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGhlcm1hbENvaWxNYXQ6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICBwcml2YXRlIHJlYWRvbmx5IHRoZXJtYWxHbGFzc01hdDogVEhSRUUuTWVzaFBoeXNpY2FsTWF0ZXJpYWw7XG5cbiAgLy8gQmVkIGhlYXRlciBnbG93IHJpbmdcbiAgcHJpdmF0ZSByZWFkb25seSBiZWRHbG93TWF0OiBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbDtcblxuICAvLyBDYWNoZWQgYW5hbHlzaXMgJiBib3VuZGluZyBib3hcbiAgcHJpdmF0ZSBsYXN0QW5hbHlzaXM6IEdlb21ldHJ5QW5hbHlzaXMgPSB7XG4gICAgbWF4T3ZlcmhhbmdEZWc6IDAsXG4gICAgb3ZlcmhhbmdBcmVhUmF0aW86IDAsXG4gICAgc3VwcG9ydFBvaW50czogW10sXG4gICAgYm91bmRpbmdTaXplOiBuZXcgVEhSRUUuVmVjdG9yMygxLjUsIDEuNSwgMS41KSxcbiAgfTtcbiAgcHJpdmF0ZSBwYXJ0SGVpZ2h0ID0gMS44O1xuICBwcml2YXRlIHBhcnRIYWxmVyA9IDAuODtcbiAgcHJpdmF0ZSBwYXJ0SGFsZkQgPSAwLjg7XG5cbiAgcHJpdmF0ZSBvbk9yYml0Q2FsbGJhY2s/OiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIG9yYml0QWNjdW0gPSAwO1xuICBwcml2YXRlIGxhc3RDYW1BemltdXRoID0gMDtcblxuICAvLyBBbmltYXRpb24gc3RhdGVzXG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgbW9kZTogTGFiTW9kZSA9ICdvcmllbnQnO1xuICBwcml2YXRlIHNsaWNlUHJvZ3Jlc3MgPSAwLjU1O1xuICBwcml2YXRlIHNsaWNlQXV0b1BsYXkgPSB0cnVlO1xuICBwcml2YXRlIHRlc3RUaW1lciA9IDA7XG4gIHByaXZhdGUgdGVzdER1cmF0aW9uID0gMi44O1xuICBwcml2YXRlIGN1cnJlbnRUZXN0VHlwZTogJ3RlbnNpbGUnIHwgJ211bHRpYXhpcycgfCAndGhlcm1hbCcgPSAndGVuc2lsZSc7XG4gIHByaXZhdGUgcGVuZGluZ091dGNvbWU6IFRlc3RPdXRjb21lIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdEluZmlsbEtleSA9ICcnO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsIG9uT3JiaXQ/OiAoKSA9PiB2b2lkKSB7XG4gICAgdGhpcy5vbk9yYml0Q2FsbGJhY2sgPSBvbk9yYml0O1xuXG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBUSFJFRS5XZWJHTFJlbmRlcmVyKHtcbiAgICAgIGNhbnZhcyxcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnLFxuICAgIH0pO1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDEuNSk7XG4gICAgdGhpcy5yZW5kZXJlci5zZXRQaXhlbFJhdGlvKGRwcik7XG4gICAgdGhpcy5yZW5kZXJlci5vdXRwdXRDb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZyA9IFRIUkVFLkFDRVNGaWxtaWNUb25lTWFwcGluZztcbiAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nRXhwb3N1cmUgPSAxLjEyO1xuICAgIHRoaXMucmVuZGVyZXIuc2hhZG93TWFwLmVuYWJsZWQgPSB0cnVlO1xuICAgIHRoaXMucmVuZGVyZXIuc2hhZG93TWFwLnR5cGUgPSBUSFJFRS5QQ0ZTaGFkb3dNYXA7XG5cbiAgICB0aGlzLnNjZW5lID0gbmV3IFRIUkVFLlNjZW5lKCk7XG4gICAgdGhpcy5zY2VuZS5iYWNrZ3JvdW5kID0gbmV3IFRIUkVFLkNvbG9yKCcjMDkxMDFhJyk7XG4gICAgdGhpcy5zY2VuZS5mb2cgPSBuZXcgVEhSRUUuRm9nKCcjMDkxMDFhJywgMTIsIDI4KTtcblxuICAgIGNvbnN0IHcgPSBjYW52YXMuY2xpZW50V2lkdGggfHwgd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3QgaCA9IGNhbnZhcy5jbGllbnRIZWlnaHQgfHwgd2luZG93LmlubmVySGVpZ2h0O1xuICAgIHRoaXMuY2FtZXJhID0gbmV3IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhKDQyLCB3IC8gTWF0aC5tYXgoaCwgMSksIDAuMSwgNjApO1xuICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnNldCg0LjUsIDMuNCwgNS4xKTtcblxuICAgIHRoaXMuY29udHJvbHMgPSBuZXcgT3JiaXRDb250cm9scyh0aGlzLmNhbWVyYSwgY2FudmFzKTtcbiAgICB0aGlzLmNvbnRyb2xzLmVuYWJsZURhbXBpbmcgPSB0cnVlO1xuICAgIHRoaXMuY29udHJvbHMuZGFtcGluZ0ZhY3RvciA9IDAuMDg7XG4gICAgdGhpcy5jb250cm9scy50YXJnZXQuc2V0KDAsIDEuMCwgMCk7XG4gICAgdGhpcy5jb250cm9scy5taW5EaXN0YW5jZSA9IDIuNjtcbiAgICB0aGlzLmNvbnRyb2xzLm1heERpc3RhbmNlID0gOS41O1xuICAgIHRoaXMuY29udHJvbHMubWF4UG9sYXJBbmdsZSA9IE1hdGguUEkgKiAwLjQ4NTtcbiAgICB0aGlzLmNvbnRyb2xzLmVuYWJsZVBhbiA9IGZhbHNlO1xuICAgIHRoaXMubGFzdENhbUF6aW11dGggPSB0aGlzLmNvbnRyb2xzLmdldEF6aW11dGhhbEFuZ2xlKCk7XG5cbiAgICAvLyBQb3N0LXByb2Nlc3NpbmcgY29tcG9zZXIgKHNpbmdsZSBjb25zaXN0ZW50IHBpcGVsaW5lIHdpdGggaGFsZi1yZXMgYmxvb20pXG4gICAgdGhpcy5jb21wb3NlciA9IG5ldyBFZmZlY3RDb21wb3Nlcih0aGlzLnJlbmRlcmVyKTtcbiAgICB0aGlzLmNvbXBvc2VyLmFkZFBhc3MobmV3IFJlbmRlclBhc3ModGhpcy5zY2VuZSwgdGhpcy5jYW1lcmEpKTtcbiAgICB0aGlzLmJsb29tUGFzcyA9IG5ldyBVbnJlYWxCbG9vbVBhc3MoXG4gICAgICBuZXcgVEhSRUUuVmVjdG9yMihNYXRoLm1heCgxLCBNYXRoLmZsb29yKHcgKiAwLjUpKSwgTWF0aC5tYXgoMSwgTWF0aC5mbG9vcihoICogMC41KSkpLFxuICAgICAgMC4zNCxcbiAgICAgIDAuNDUsXG4gICAgICAwLjgyLFxuICAgICk7XG4gICAgdGhpcy5jb21wb3Nlci5hZGRQYXNzKHRoaXMuYmxvb21QYXNzKTtcbiAgICB0aGlzLmNvbXBvc2VyLmFkZFBhc3MobmV3IE91dHB1dFBhc3MoKSk7XG5cbiAgICAvLyBMaWdodGluZyByaWcgKGtlcHQgY29uc3RhbnQgZm9yIHplcm8gcnVudGltZSBzaGFkZXIgcmVjb21waWxlcylcbiAgICBjb25zdCBoZW1pID0gbmV3IFRIUkVFLkhlbWlzcGhlcmVMaWdodCgnI2JmZTlmZicsICcjMWEyNzM4JywgMS40NSk7XG4gICAgdGhpcy5zY2VuZS5hZGQoaGVtaSk7XG5cbiAgICBjb25zdCBrZXlMaWdodCA9IG5ldyBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0KCcjZmZmZmZmJywgMi40KTtcbiAgICBrZXlMaWdodC5wb3NpdGlvbi5zZXQoNC41LCA4LjAsIDUuMCk7XG4gICAga2V5TGlnaHQuY2FzdFNoYWRvdyA9IHRydWU7XG4gICAga2V5TGlnaHQuc2hhZG93Lm1hcFNpemUuc2V0KDEwMjQsIDEwMjQpO1xuICAgIGtleUxpZ2h0LnNoYWRvdy5jYW1lcmEubmVhciA9IDE7XG4gICAga2V5TGlnaHQuc2hhZG93LmNhbWVyYS5mYXIgPSAyMDtcbiAgICBrZXlMaWdodC5zaGFkb3cuY2FtZXJhLmxlZnQgPSAtNDtcbiAgICBrZXlMaWdodC5zaGFkb3cuY2FtZXJhLnJpZ2h0ID0gNDtcbiAgICBrZXlMaWdodC5zaGFkb3cuY2FtZXJhLnRvcCA9IDQ7XG4gICAga2V5TGlnaHQuc2hhZG93LmNhbWVyYS5ib3R0b20gPSAtNDtcbiAgICBrZXlMaWdodC5zaGFkb3cuYmlhcyA9IC0wLjAwMDU7XG4gICAgdGhpcy5zY2VuZS5hZGQoa2V5TGlnaHQpO1xuXG4gICAgY29uc3QgcmltTGlnaHQgPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgnIzM4YmRmOCcsIDEuMjUpO1xuICAgIHJpbUxpZ2h0LnBvc2l0aW9uLnNldCgtNS4wLCA0LjAsIC00LjUpO1xuICAgIHRoaXMuc2NlbmUuYWRkKHJpbUxpZ2h0KTtcblxuICAgIC8vIEJ1aWxkIHZpcnR1YWwgM0QgcHJpbnRlciBlbnZpcm9ubWVudFxuICAgIHRoaXMuYmVkR2xvd01hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogJyMzOGJkZjgnLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjMyLFxuICAgIH0pO1xuICAgIHRoaXMuYnVpbGRQcmludGVyRW52aXJvbm1lbnQoKTtcblxuICAgIC8vIFNsaWNlciBtYXRlcmlhbCAmIHBhcnQgcm9vdFxuICAgIGNvbnN0IHsgbWF0ZXJpYWwsIHVuaWZvcm1zIH0gPSBjcmVhdGVTbGljZXJTaGFkZXJNYXRlcmlhbCgpO1xuICAgIHRoaXMuc2xpY2VyTWF0ID0gbWF0ZXJpYWw7XG4gICAgdGhpcy51bmlmb3JtcyA9IHVuaWZvcm1zO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMucGFydFJvb3QpO1xuXG4gICAgLy8gQXV0by1zdXBwb3J0IGluc3RhbmNlZCBzY2FmZm9sZCBwaWxsYXJzXG4gICAgY29uc3QgcGlsbGFyR2VvID0gbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMC4wMzIsIDAuMDQyLCAxLjAsIDYpO1xuICAgIHBpbGxhckdlby50cmFuc2xhdGUoMCwgMC41LCAwKTtcbiAgICBjb25zdCBwaWxsYXJNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6ICcjZjU5ZTBiJyxcbiAgICAgIGVtaXNzaXZlOiAnI2Q5NzcwNicsXG4gICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC4zNSxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC41OCxcbiAgICAgIHJvdWdobmVzczogMC40LFxuICAgIH0pO1xuICAgIHRoaXMuc3VwcG9ydEluc3RhbmNlZCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKHBpbGxhckdlbywgcGlsbGFyTWF0LCB0aGlzLm1heFN1cHBvcnRzKTtcbiAgICB0aGlzLnN1cHBvcnRJbnN0YW5jZWQuY291bnQgPSAwO1xuICAgIHRoaXMuc3VwcG9ydEluc3RhbmNlZC52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5zdXBwb3J0SW5zdGFuY2VkKTtcblxuICAgIC8vIEJlZCBhZGhlc2lvbiBicmltIHJpbmdcbiAgICBjb25zdCBicmltR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgwLjcsIDEuMzUsIDMyKTtcbiAgICBicmltR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICBjb25zdCBicmltTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAnIzJkZDRiZicsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuNDYsXG4gICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgIH0pO1xuICAgIHRoaXMuYnJpbU1lc2ggPSBuZXcgVEhSRUUuTWVzaChicmltR2VvLCBicmltTWF0KTtcbiAgICB0aGlzLmJyaW1NZXNoLnBvc2l0aW9uLnkgPSAwLjAxMjtcbiAgICB0aGlzLmJyaW1NZXNoLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmJyaW1NZXNoKTtcblxuICAgIC8vIFNsaWNlIHByZXZpZXcgZ3JvdXAgJiBnbG93aW5nIGV4dHJ1ZGVyIG5venpsZSBoZWFkXG4gICAgdGhpcy5idWlsZE5venpsZUhlYWQoKTtcbiAgICB0aGlzLnNsaWNlR3JvdXAudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMuc2xpY2VHcm91cCk7XG5cbiAgICAvLyBMb2FkIHRlc3QgZm9yY2UgYXJyb3dzXG4gICAgdGhpcy5idWlsZEZvcmNlQXJyb3dzKCk7XG4gICAgdGhpcy5mb3JjZUFycm93R3JvdXAudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMuZm9yY2VBcnJvd0dyb3VwKTtcblxuICAgIC8vIFRoZXJtYWwgc3RyZXNzIGNoYW1iZXIgZW5jbG9zdXJlXG4gICAgdGhpcy50aGVybWFsQ29pbE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogJyNmYjkyM2MnLFxuICAgICAgZW1pc3NpdmU6ICcjZjk3MzE2JyxcbiAgICAgIGVtaXNzaXZlSW50ZW5zaXR5OiAxLjIsXG4gICAgICByb3VnaG5lc3M6IDAuMyxcbiAgICB9KTtcbiAgICB0aGlzLnRoZXJtYWxHbGFzc01hdCA9IG5ldyBUSFJFRS5NZXNoUGh5c2ljYWxNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogJyM3ZGQzZmMnLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjEyLFxuICAgICAgcm91Z2huZXNzOiAwLjE1LFxuICAgICAgbWV0YWxuZXNzOiAwLjEsXG4gICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG4gICAgdGhpcy5idWlsZFRoZXJtYWxDaGFtYmVyKCk7XG4gICAgdGhpcy50aGVybWFsQ2hhbWJlckdyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnRoZXJtYWxDaGFtYmVyR3JvdXApO1xuXG4gICAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZXNpemUodywgaCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkUHJpbnRlckVudmlyb25tZW50KCk6IHZvaWQge1xuICAgIC8vIExhYiBmbG9vciBncmlkIHBsYW5lIGJlbmVhdGggcHJpbnRlclxuICAgIGNvbnN0IGZsb29yID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgzNiwgMzYpLFxuICAgICAgbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgICAgY29sb3I6ICcjMGIxMzIwJyxcbiAgICAgICAgcm91Z2huZXNzOiAwLjg1LFxuICAgICAgICBtZXRhbG5lc3M6IDAuMTUsXG4gICAgICB9KSxcbiAgICApO1xuICAgIGZsb29yLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAvIDI7XG4gICAgZmxvb3IucG9zaXRpb24ueSA9IC0wLjQ1O1xuICAgIGZsb29yLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMuc2NlbmUuYWRkKGZsb29yKTtcblxuICAgIC8vIEhlYXRlZCBQRUkgYnVpbGQgcGxhdGUgKDQuOCB4IDQuOCB1bml0cyA9IDIyMCB4IDIyMCBtbSlcbiAgICBjb25zdCBiZWRUZXggPSBjcmVhdGVQcmludEJlZFRleHR1cmUoKTtcbiAgICBjb25zdCBiZWRUb3AgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgIG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSg0LjgsIDAuMTIsIDQuOCksXG4gICAgICBbXG4gICAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAnIzFlMjkzYicsIG1ldGFsbmVzczogMC42LCByb3VnaG5lc3M6IDAuMzUgfSksXG4gICAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAnIzFlMjkzYicsIG1ldGFsbmVzczogMC42LCByb3VnaG5lc3M6IDAuMzUgfSksXG4gICAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IG1hcDogYmVkVGV4LCByb3VnaG5lc3M6IDAuNDIsIG1ldGFsbmVzczogMC4yNSB9KSxcbiAgICAgICAgbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6ICcjMGYxNzJhJywgcm91Z2huZXNzOiAwLjcgfSksXG4gICAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAnIzFlMjkzYicsIG1ldGFsbmVzczogMC42LCByb3VnaG5lc3M6IDAuMzUgfSksXG4gICAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAnIzFlMjkzYicsIG1ldGFsbmVzczogMC42LCByb3VnaG5lc3M6IDAuMzUgfSksXG4gICAgICBdLFxuICAgICk7XG4gICAgYmVkVG9wLnBvc2l0aW9uLnkgPSAtMC4wNjtcbiAgICBiZWRUb3AucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5zY2VuZS5hZGQoYmVkVG9wKTtcblxuICAgIC8vIEdsb3dpbmcgcGVyaW1ldGVyIExFRCB0cmltIHVuZGVyIHRoZSBidWlsZCBwbGF0ZVxuICAgIGNvbnN0IHRyaW0gPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoNC45MiwgMC4wNCwgNC45MiksIHRoaXMuYmVkR2xvd01hdCk7XG4gICAgdHJpbS5wb3NpdGlvbi55ID0gLTAuMTQ7XG4gICAgdGhpcy5zY2VuZS5hZGQodHJpbSk7XG5cbiAgICAvLyBBbHVtaW51bSBiYXNlIHBlZGVzdGFsXG4gICAgY29uc3QgcGVkZXN0YWwgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgIG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSg0LjMsIDAuMjgsIDQuMyksXG4gICAgICBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogJyMxMTFiMmEnLCBtZXRhbG5lc3M6IDAuNTUsIHJvdWdobmVzczogMC40NSB9KSxcbiAgICApO1xuICAgIHBlZGVzdGFsLnBvc2l0aW9uLnkgPSAtMC4zMDtcbiAgICB0aGlzLnNjZW5lLmFkZChwZWRlc3RhbCk7XG5cbiAgICAvLyBTbGVlayBwcmludGVyIGdhbnRyeSBhcmNoIHNpbGhvdWV0dGUgYXQgYmFjayBvZiBiZWQgKGtlZXBzIGZyb250IHNpZ2h0bGluZSAxMDAlIG9wZW4hKVxuICAgIGNvbnN0IGZyYW1lTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAnIzE3MjMzNCcsXG4gICAgICBtZXRhbG5lc3M6IDAuNyxcbiAgICAgIHJvdWdobmVzczogMC4zMixcbiAgICB9KTtcbiAgICBjb25zdCBsZWZ0UG9zdCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgwLjE4LCA0LjEsIDAuMjIpLCBmcmFtZU1hdCk7XG4gICAgbGVmdFBvc3QucG9zaXRpb24uc2V0KC0yLjU1LCAxLjY1LCAtMi4yNSk7XG4gICAgY29uc3QgcmlnaHRQb3N0ID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDAuMTgsIDQuMSwgMC4yMiksIGZyYW1lTWF0KTtcbiAgICByaWdodFBvc3QucG9zaXRpb24uc2V0KDIuNTUsIDEuNjUsIC0yLjI1KTtcbiAgICBjb25zdCB0b3BCYXIgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoNS4zMiwgMC4yMCwgMC4yNCksIGZyYW1lTWF0KTtcbiAgICB0b3BCYXIucG9zaXRpb24uc2V0KDAsIDMuNjUsIC0yLjI1KTtcbiAgICB0aGlzLnNjZW5lLmFkZChsZWZ0UG9zdCwgcmlnaHRQb3N0LCB0b3BCYXIpO1xuXG4gICAgLy8gU3VidGxlIGdsb3dpbmcgc3RhdHVzIExFRCBzdHJpcCBhbG9uZyB0b3AgZ2FudHJ5XG4gICAgY29uc3QgbGVkU3RyaXAgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgIG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSg0LjYsIDAuMDM1LCAwLjA1KSxcbiAgICAgIG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiAnIzM4YmRmOCcgfSksXG4gICAgKTtcbiAgICBsZWRTdHJpcC5wb3NpdGlvbi5zZXQoMCwgMy41NCwgLTIuMTQpO1xuICAgIHRoaXMuc2NlbmUuYWRkKGxlZFN0cmlwKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGROb3p6bGVIZWFkKCk6IHZvaWQge1xuICAgIGNvbnN0IGNhcnJpYWdlID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICBuZXcgVEhSRUUuQm94R2VvbWV0cnkoMC4zMiwgMC4yNiwgMC4zMiksXG4gICAgICBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogJyMxZTI5M2InLCBtZXRhbG5lc3M6IDAuNjUsIHJvdWdobmVzczogMC4zIH0pLFxuICAgICk7XG4gICAgY2FycmlhZ2UucG9zaXRpb24ueSA9IDAuMjQ7XG4gICAgY29uc3QgdGlwID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICBuZXcgVEhSRUUuQ29uZUdlb21ldHJ5KDAuMDg1LCAwLjE4LCAxMiksXG4gICAgICBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogJyNmNTllMGInLFxuICAgICAgICBlbWlzc2l2ZTogJyNmYjkyM2MnLFxuICAgICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC45LFxuICAgICAgICBtZXRhbG5lc3M6IDAuOCxcbiAgICAgICAgcm91Z2huZXNzOiAwLjI1LFxuICAgICAgfSksXG4gICAgKTtcbiAgICB0aXAucm90YXRpb24ueCA9IE1hdGguUEk7XG4gICAgdGlwLnBvc2l0aW9uLnkgPSAwLjA4O1xuICAgIGNvbnN0IGdsb3dEb3QgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgIG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSgwLjA0NSwgMTIsIDEyKSxcbiAgICAgIG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiAnIzM4ZjlmZicgfSksXG4gICAgKTtcbiAgICBnbG93RG90LnBvc2l0aW9uLnkgPSAwLjA7XG4gICAgdGhpcy5ub3p6bGVHcm91cC5hZGQoY2FycmlhZ2UsIHRpcCwgZ2xvd0RvdCk7XG4gICAgdGhpcy5zbGljZUdyb3VwLmFkZCh0aGlzLm5venpsZUdyb3VwKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRGb3JjZUFycm93cygpOiB2b2lkIHtcbiAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6ICcjZmI3MTg1JyxcbiAgICAgIGVtaXNzaXZlOiAnI2Y0M2Y1ZScsXG4gICAgICBlbWlzc2l2ZUludGVuc2l0eTogMS4xLFxuICAgICAgcm91Z2huZXNzOiAwLjI1LFxuICAgIH0pO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICBjb25zdCBhcnJvdyA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgICAgY29uc3Qgc2hhZnQgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeSgwLjA0NSwgMC4wNDUsIDAuNTUsIDEyKSwgbWF0KTtcbiAgICAgIHNoYWZ0LnBvc2l0aW9uLnkgPSAwLjM4O1xuICAgICAgY29uc3QgaGVhZCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Db25lR2VvbWV0cnkoMC4xMiwgMC4yNCwgMTQpLCBtYXQpO1xuICAgICAgaGVhZC5yb3RhdGlvbi54ID0gTWF0aC5QSTtcbiAgICAgIGhlYWQucG9zaXRpb24ueSA9IDAuMDg7XG4gICAgICBhcnJvdy5hZGQoc2hhZnQsIGhlYWQpO1xuICAgICAgYXJyb3cucG9zaXRpb24uc2V0KChpIC0gMSkgKiAwLjU1LCAwLCAwKTtcbiAgICAgIHRoaXMuZm9yY2VBcnJvd0dyb3VwLmFkZChhcnJvdyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFRoZXJtYWxDaGFtYmVyKCk6IHZvaWQge1xuICAgIC8vIFRyYW5zbHVjZW50IGdsYXNzIHdhbGxzIGVuY2xvc2luZyB0aGUgcHJpbnQgYmVkXG4gICAgY29uc3QgYm94ID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDQuMywgMi43LCA0LjMpLCB0aGlzLnRoZXJtYWxHbGFzc01hdCk7XG4gICAgYm94LnBvc2l0aW9uLnkgPSAxLjM1O1xuICAgIHRoaXMudGhlcm1hbENoYW1iZXJHcm91cC5hZGQoYm94KTtcblxuICAgIC8vIEdsb3dpbmcgdGhlcm1hbCBlZGdlIHJhaWxzICYgaGVhdGluZy9jb29saW5nIGNvaWxzIG9uIGxlZnQgYW5kIHJpZ2h0IHNpZGVzXG4gICAgY29uc3QgZWRnZXMgPSBuZXcgVEhSRUUuTGluZVNlZ21lbnRzKFxuICAgICAgbmV3IFRIUkVFLkVkZ2VzR2VvbWV0cnkobmV3IFRIUkVFLkJveEdlb21ldHJ5KDQuMywgMi43LCA0LjMpKSxcbiAgICAgIG5ldyBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiAnIzM4YmRmOCcsIHRyYW5zcGFyZW50OiB0cnVlLCBvcGFjaXR5OiAwLjU1IH0pLFxuICAgICk7XG4gICAgZWRnZXMucG9zaXRpb24ueSA9IDEuMzU7XG4gICAgdGhpcy50aGVybWFsQ2hhbWJlckdyb3VwLmFkZChlZGdlcyk7XG5cbiAgICBmb3IgKGNvbnN0IHNpZGUgb2YgWy0xLCAxXSkge1xuICAgICAgZm9yIChsZXQgcm93ID0gMDsgcm93IDwgMzsgcm93KyspIHtcbiAgICAgICAgY29uc3QgY29pbCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICAgIG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KDAuMDM1LCAwLjAzNSwgMy42LCAxMCksXG4gICAgICAgICAgdGhpcy50aGVybWFsQ29pbE1hdCxcbiAgICAgICAgKTtcbiAgICAgICAgY29pbC5yb3RhdGlvbi54ID0gTWF0aC5QSSAvIDI7XG4gICAgICAgIGNvaWwucG9zaXRpb24uc2V0KHNpZGUgKiAyLjA4LCAwLjU1ICsgcm93ICogMC42NSwgMCk7XG4gICAgICAgIHRoaXMudGhlcm1hbENoYW1iZXJHcm91cC5hZGQoY29pbCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgbG9hZENoYWxsZW5nZU1vZGVsKGNoYWxsZW5nZTogQ2hhbGxlbmdlU3BlYywgc2V0dGluZ3M6IFByaW50U2V0dGluZ3MpOiBQcm9taXNlPEdlb21ldHJ5QW5hbHlzaXM+IHtcbiAgICBsZXQgZ2VvbSA9IHRoaXMubW9kZWxDYWNoZS5nZXQoY2hhbGxlbmdlLm1vZGVsVXJsKTtcbiAgICBpZiAoIWdlb20pIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IGdsdGYgPSBhd2FpdCB0aGlzLmxvYWRlci5sb2FkQXN5bmMoY2hhbGxlbmdlLm1vZGVsVXJsKTtcbiAgICAgICAgbGV0IGZvdW5kOiBUSFJFRS5CdWZmZXJHZW9tZXRyeSB8IG51bGwgPSBudWxsO1xuICAgICAgICBnbHRmLnNjZW5lLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgICAgICBpZiAoIWZvdW5kICYmIG9iaiBpbnN0YW5jZW9mIFRIUkVFLk1lc2ggJiYgb2JqLmdlb21ldHJ5KSB7XG4gICAgICAgICAgICBmb3VuZCA9IG9iai5nZW9tZXRyeS5jbG9uZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIGlmICghZm91bmQpIHRocm93IG5ldyBFcnJvcignTm8gbWVzaCBnZW9tZXRyeSBpbiBHTEInKTtcbiAgICAgICAgZ2VvbSA9IGZvdW5kO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIFNhZmUgcHJvY2VkdXJhbCBmYWxsYmFjayBpZiBHTEIgZmFpbHNcbiAgICAgICAgZ2VvbSA9IG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgxLjQsIDEuNCwgMS40KTtcbiAgICAgIH1cbiAgICAgIGdlb20uY29tcHV0ZVZlcnRleE5vcm1hbHMoKTtcbiAgICAgIHRoaXMubW9kZWxDYWNoZS5zZXQoY2hhbGxlbmdlLm1vZGVsVXJsLCBnZW9tKTtcbiAgICB9XG5cbiAgICB0aGlzLmFjdGl2ZUdlb21ldHJ5ID0gZ2VvbTtcbiAgICBpZiAodGhpcy5wYXJ0TWVzaCkge1xuICAgICAgdGhpcy5wYXJ0Um9vdC5yZW1vdmUodGhpcy5wYXJ0TWVzaCk7XG4gICAgfVxuICAgIHRoaXMucGFydE1lc2ggPSBuZXcgVEhSRUUuTWVzaChnZW9tLCB0aGlzLnNsaWNlck1hdCk7XG4gICAgdGhpcy5wYXJ0TWVzaC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLnBhcnRNZXNoLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMucGFydFJvb3QuYWRkKHRoaXMucGFydE1lc2gpO1xuXG4gICAgdGhpcy5sYXN0SW5maWxsS2V5ID0gJyc7XG4gICAgcmV0dXJuIHRoaXMuYXBwbHlTZXR0aW5ncyhjaGFsbGVuZ2UsIHNldHRpbmdzKTtcbiAgfVxuXG4gIGFzeW5jIHdhcm11cCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCB3YXJtdXBTaGFkZXJzKHtcbiAgICAgIHJlbmRlcmVyOiB0aGlzLnJlbmRlcmVyLFxuICAgICAgc2NlbmU6IHRoaXMuc2NlbmUsXG4gICAgICBjYW1lcmE6IHRoaXMuY2FtZXJhLFxuICAgICAgY29tcG9zZXI6IHRoaXMuY29tcG9zZXIsXG4gICAgfSk7XG4gIH1cblxuICBhcHBseVNldHRpbmdzKGNoYWxsZW5nZTogQ2hhbGxlbmdlU3BlYywgc2V0dGluZ3M6IFByaW50U2V0dGluZ3MpOiBHZW9tZXRyeUFuYWx5c2lzIHtcbiAgICBjb25zdCBhbmFseXNpcyA9IGFuYWx5emVNZXNoT3JpZW50YXRpb24odGhpcy5hY3RpdmVHZW9tZXRyeSwgc2V0dGluZ3MpO1xuICAgIHRoaXMubGFzdEFuYWx5c2lzID0gYW5hbHlzaXM7XG5cbiAgICBpZiAodGhpcy5wYXJ0TWVzaCkge1xuICAgICAgY29uc3QgZXVsZXIgPSBuZXcgVEhSRUUuRXVsZXIoXG4gICAgICAgIFRIUkVFLk1hdGhVdGlscy5kZWdUb1JhZChzZXR0aW5ncy5vcmllbnRhdGlvbi5waXRjaCksXG4gICAgICAgIFRIUkVFLk1hdGhVdGlscy5kZWdUb1JhZChzZXR0aW5ncy5vcmllbnRhdGlvbi55YXcpLFxuICAgICAgICBUSFJFRS5NYXRoVXRpbHMuZGVnVG9SYWQoc2V0dGluZ3Mub3JpZW50YXRpb24ucm9sbCksXG4gICAgICAgICdZWFonLFxuICAgICAgKTtcbiAgICAgIHRoaXMucGFydE1lc2gucm90YXRpb24uY29weShldWxlcik7XG4gICAgICB0aGlzLnBhcnRNZXNoLnBvc2l0aW9uLnNldCgwLCAwLCAwKTtcbiAgICAgIHRoaXMucGFydE1lc2gudXBkYXRlTWF0cml4V29ybGQodHJ1ZSk7XG5cbiAgICAgIC8vIEdyb3VuZCBtaW5ZID0gMCBvbiB0aGUgcHJpbnQgYmVkXG4gICAgICBjb25zdCBib3ggPSBuZXcgVEhSRUUuQm94MygpLnNldEZyb21PYmplY3QodGhpcy5wYXJ0TWVzaCk7XG4gICAgICBjb25zdCBjZW50ZXIgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICAgICAgY29uc3Qgc2l6ZSA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gICAgICBib3guZ2V0Q2VudGVyKGNlbnRlcik7XG4gICAgICBib3guZ2V0U2l6ZShzaXplKTtcbiAgICAgIHRoaXMucGFydE1lc2gucG9zaXRpb24uc2V0KC1jZW50ZXIueCwgLWJveC5taW4ueSwgLWNlbnRlci56KTtcbiAgICAgIHRoaXMucGFydE1lc2gudXBkYXRlTWF0cml4V29ybGQodHJ1ZSk7XG5cbiAgICAgIHRoaXMucGFydEhlaWdodCA9IE1hdGgubWF4KDAuMjUsIHNpemUueSk7XG4gICAgICB0aGlzLnBhcnRIYWxmVyA9IE1hdGgubWF4KDAuMzUsIHNpemUueCAqIDAuNSk7XG4gICAgICB0aGlzLnBhcnRIYWxmRCA9IE1hdGgubWF4KDAuMzUsIHNpemUueiAqIDAuNSk7XG5cbiAgICAgIHRoaXMudW5pZm9ybXMudVBhcnRIZWlnaHQudmFsdWUgPSB0aGlzLnBhcnRIZWlnaHQ7XG4gICAgICB0aGlzLnVuaWZvcm1zLnVQYXJ0Q2VudGVyWS52YWx1ZSA9IHRoaXMucGFydEhlaWdodCAqIDAuNTI7XG5cbiAgICAgIC8vIFVwZGF0ZSB3b3JsZC1zcGFjZSBsb2FkIHZlY3RvciBmb3Igc2hhZGVyIGJlbmQvYXJyb3dzXG4gICAgICBjb25zdCBsb2FkRGlyID0gbmV3IFRIUkVFLlZlY3RvcjMoLi4uY2hhbGxlbmdlLmxvYWRBeGlzTG9jYWwpXG4gICAgICAgIC5ub3JtYWxpemUoKVxuICAgICAgICAuYXBwbHlFdWxlcihldWxlcik7XG4gICAgICB0aGlzLnVuaWZvcm1zLnVMb2FkRGlyV29ybGQudmFsdWUuY29weShsb2FkRGlyKTtcbiAgICB9XG5cbiAgICB0aGlzLnVuaWZvcm1zLnVTdXBwb3J0c0VuYWJsZWQudmFsdWUgPSBzZXR0aW5ncy5hdXRvU3VwcG9ydHMgPyAxIDogMDtcblxuICAgIC8vIFVwZGF0ZSBBdXRvLVN1cHBvcnQgcGlsbGFyc1xuICAgIGNvbnN0IHB0cyA9IGFuYWx5c2lzLnN1cHBvcnRQb2ludHM7XG4gICAgaWYgKHNldHRpbmdzLmF1dG9TdXBwb3J0cyAmJiBwdHMubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgY291bnQgPSBNYXRoLm1pbihwdHMubGVuZ3RoLCB0aGlzLm1heFN1cHBvcnRzKTtcbiAgICAgIGNvbnN0IGR1bW15ID0gbmV3IFRIUkVFLk9iamVjdDNEKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgICAgY29uc3QgcCA9IHB0c1tpXTtcbiAgICAgICAgZHVtbXkucG9zaXRpb24uc2V0KHAueCwgMCwgcC56KTtcbiAgICAgICAgZHVtbXkuc2NhbGUuc2V0KDEsIE1hdGgubWF4KDAuMDUsIHAueSAtIDAuMDIpLCAxKTtcbiAgICAgICAgZHVtbXkudXBkYXRlTWF0cml4KCk7XG4gICAgICAgIHRoaXMuc3VwcG9ydEluc3RhbmNlZC5zZXRNYXRyaXhBdChpLCBkdW1teS5tYXRyaXgpO1xuICAgICAgfVxuICAgICAgdGhpcy5zdXBwb3J0SW5zdGFuY2VkLmNvdW50ID0gY291bnQ7XG4gICAgICB0aGlzLnN1cHBvcnRJbnN0YW5jZWQuaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgICAgdGhpcy5zdXBwb3J0SW5zdGFuY2VkLnZpc2libGUgPSB0cnVlO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN1cHBvcnRJbnN0YW5jZWQuY291bnQgPSAwO1xuICAgICAgdGhpcy5zdXBwb3J0SW5zdGFuY2VkLnZpc2libGUgPSBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgQmVkIEFkaGVzaW9uIEJyaW1cbiAgICB0aGlzLmJyaW1NZXNoLnZpc2libGUgPSBzZXR0aW5ncy5icmltRW5hYmxlZDtcbiAgICBpZiAoc2V0dGluZ3MuYnJpbUVuYWJsZWQpIHtcbiAgICAgIGNvbnN0IHMgPSBNYXRoLm1heCh0aGlzLnBhcnRIYWxmVywgdGhpcy5wYXJ0SGFsZkQpICogMS4xMjtcbiAgICAgIHRoaXMuYnJpbU1lc2guc2NhbGUuc2V0KHMsIDEsIHMpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBTbGljZSBpbmZpbGwgbGluZXMgaWYgaW4gc2xpY2UgbW9kZVxuICAgIHRoaXMudXBkYXRlU2xpY2VWaXN1YWxzKHNldHRpbmdzKTtcblxuICAgIHJldHVybiBhbmFseXNpcztcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU2xpY2VWaXN1YWxzKHNldHRpbmdzOiBQcmludFNldHRpbmdzKTogdm9pZCB7XG4gICAgY29uc3Qgc2xpY2VZID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKHRoaXMuc2xpY2VQcm9ncmVzcywgMC4wNCwgMS4wKSAqIHRoaXMucGFydEhlaWdodDtcbiAgICB0aGlzLnVuaWZvcm1zLnVTbGljZVkudmFsdWUgPSBzbGljZVk7XG5cbiAgICBpZiAodGhpcy5tb2RlICE9PSAnc2xpY2UnKSByZXR1cm47XG5cbiAgICBjb25zdCBxdWFudFkgPSBNYXRoLnJvdW5kKHNsaWNlWSAqIDI0KSAvIDI0O1xuICAgIGNvbnN0IG8gPSBzZXR0aW5ncy5vcmllbnRhdGlvbjtcbiAgICBjb25zdCBrZXkgPSBgJHtzZXR0aW5ncy5pbmZpbGxQYXR0ZXJufToke3NldHRpbmdzLmluZmlsbERlbnNpdHl9OiR7cXVhbnRZLnRvRml4ZWQoMil9OiR7by5waXRjaH06JHtvLnJvbGx9OiR7by55YXd9YDtcbiAgICBpZiAoa2V5ID09PSB0aGlzLmxhc3RJbmZpbGxLZXkpIHJldHVybjtcbiAgICB0aGlzLmxhc3RJbmZpbGxLZXkgPSBrZXk7XG5cbiAgICBpZiAodGhpcy5pbmZpbGxMaW5lcykge1xuICAgICAgdGhpcy5zbGljZUdyb3VwLnJlbW92ZSh0aGlzLmluZmlsbExpbmVzKTtcbiAgICAgIHRoaXMuaW5maWxsTGluZXMuZ2VvbWV0cnkuZGlzcG9zZSgpO1xuICAgICAgKHRoaXMuaW5maWxsTGluZXMubWF0ZXJpYWwgYXMgVEhSRUUuTWF0ZXJpYWwpLmRpc3Bvc2UoKTtcbiAgICB9XG5cbiAgICBjb25zdCBsaW5lR2VvbSA9IGJ1aWxkSW5maWxsU2xpY2VMaW5lcyhcbiAgICAgIHRoaXMucGFydE1lc2gsXG4gICAgICBzZXR0aW5ncy5pbmZpbGxQYXR0ZXJuLFxuICAgICAgc2V0dGluZ3MuaW5maWxsRGVuc2l0eSxcbiAgICAgIHNsaWNlWSxcbiAgICApO1xuICAgIGNvbnN0IGxpbmVNYXQgPSBuZXcgVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IHNldHRpbmdzLmluZmlsbFBhdHRlcm4gPT09ICdob25leWNvbWInXG4gICAgICAgID8gJyMyMmQzZWUnXG4gICAgICAgIDogc2V0dGluZ3MuaW5maWxsUGF0dGVybiA9PT0gJ2d5cm9pZCdcbiAgICAgICAgICA/ICcjMzRkMzk5J1xuICAgICAgICAgIDogJyNmYmJmMjQnLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjkyLFxuICAgIH0pO1xuICAgIHRoaXMuaW5maWxsTGluZXMgPSBuZXcgVEhSRUUuTGluZVNlZ21lbnRzKGxpbmVHZW9tLCBsaW5lTWF0KTtcbiAgICB0aGlzLnNsaWNlR3JvdXAuYWRkKHRoaXMuaW5maWxsTGluZXMpO1xuICB9XG5cbiAgc2V0TW9kZShtb2RlOiBMYWJNb2RlLCBzZXR0aW5nczogUHJpbnRTZXR0aW5ncyk6IHZvaWQge1xuICAgIHRoaXMubW9kZSA9IG1vZGU7XG4gICAgdGhpcy51bmlmb3Jtcy51U2xpY2VBY3RpdmUudmFsdWUgPSBtb2RlID09PSAnc2xpY2UnID8gMSA6IDA7XG4gICAgdGhpcy5zbGljZUdyb3VwLnZpc2libGUgPSBtb2RlID09PSAnc2xpY2UnO1xuXG4gICAgaWYgKG1vZGUgPT09ICdvcmllbnQnIHx8IG1vZGUgPT09ICdzbGljZScpIHtcbiAgICAgIHRoaXMudW5pZm9ybXMudVN0cmVzc0Ftb3VudC52YWx1ZSA9IDA7XG4gICAgICB0aGlzLnVuaWZvcm1zLnVTdHJlc3NGYWlsdXJlLnZhbHVlID0gMDtcbiAgICAgIHRoaXMudW5pZm9ybXMudVRoZXJtYWxQaGFzZS52YWx1ZSA9IDA7XG4gICAgICB0aGlzLnVuaWZvcm1zLnVXYXJwQW1vdW50LnZhbHVlID0gMDtcbiAgICAgIHRoaXMuZm9yY2VBcnJvd0dyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgICAgIHRoaXMudGhlcm1hbENoYW1iZXJHcm91cC52aXNpYmxlID0gZmFsc2U7XG4gICAgICB0aGlzLmJlZEdsb3dNYXQuY29sb3Iuc2V0KCcjMzhiZGY4Jyk7XG4gICAgfVxuXG4gICAgaWYgKG1vZGUgPT09ICdzbGljZScpIHtcbiAgICAgIHRoaXMubGFzdEluZmlsbEtleSA9ICcnO1xuICAgICAgdGhpcy51cGRhdGVTbGljZVZpc3VhbHMoc2V0dGluZ3MpO1xuICAgIH1cbiAgfVxuXG4gIHNldFNsaWNlUHJvZ3Jlc3MocHJvZ3Jlc3M6IG51bWJlciwgc2V0dGluZ3M6IFByaW50U2V0dGluZ3MsIGF1dG9QbGF5PzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2xpY2VQcm9ncmVzcyA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcChwcm9ncmVzcywgMC4wNSwgMS4wKTtcbiAgICBpZiAoYXV0b1BsYXkgIT09IHVuZGVmaW5lZCkgdGhpcy5zbGljZUF1dG9QbGF5ID0gYXV0b1BsYXk7XG4gICAgdGhpcy51cGRhdGVTbGljZVZpc3VhbHMoc2V0dGluZ3MpO1xuICB9XG5cbiAgZ2V0U2xpY2VQcm9ncmVzcygpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnNsaWNlUHJvZ3Jlc3M7XG4gIH1cblxuICBpc1NsaWNlQXV0b1BsYXlpbmcoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuc2xpY2VBdXRvUGxheTtcbiAgfVxuXG4gIHN0YXJ0VGVzdEFuaW1hdGlvbihcbiAgICB0ZXN0VHlwZTogJ3RlbnNpbGUnIHwgJ211bHRpYXhpcycgfCAndGhlcm1hbCcsXG4gICAgb3V0Y29tZTogVGVzdE91dGNvbWUsXG4gICk6IHZvaWQge1xuICAgIHRoaXMubW9kZSA9ICd0ZXN0aW5nJztcbiAgICB0aGlzLmN1cnJlbnRUZXN0VHlwZSA9IHRlc3RUeXBlO1xuICAgIHRoaXMucGVuZGluZ091dGNvbWUgPSBvdXRjb21lO1xuICAgIHRoaXMudGVzdFRpbWVyID0gMDtcbiAgICB0aGlzLnRlc3REdXJhdGlvbiA9IDIuNjtcblxuICAgIHRoaXMudW5pZm9ybXMudVNsaWNlQWN0aXZlLnZhbHVlID0gMDtcbiAgICB0aGlzLnNsaWNlR3JvdXAudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuZm9yY2VBcnJvd0dyb3VwLnZpc2libGUgPSB0ZXN0VHlwZSAhPT0gJ3RoZXJtYWwnO1xuICAgIHRoaXMudGhlcm1hbENoYW1iZXJHcm91cC52aXNpYmxlID0gdGVzdFR5cGUgPT09ICd0aGVybWFsJztcblxuICAgIGlmICh0aGlzLmZvcmNlQXJyb3dHcm91cC52aXNpYmxlKSB7XG4gICAgICB0aGlzLmZvcmNlQXJyb3dHcm91cC5wb3NpdGlvbi5zZXQoMCwgdGhpcy5wYXJ0SGVpZ2h0ICsgMC4yNSwgMCk7XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIEFkdmFuY2VzIHNpbXVsYXRpb24gYW5pbWF0aW9ucyBieSBgZHRgIHNlY29uZHMuXG4gICAqIFJldHVybnMgdHJ1ZSBvbiB0aGUgZXhhY3QgZnJhbWUgYSB0ZXN0IGFuaW1hdGlvbiBmaW5pc2hlcy5cbiAgICovXG4gIHN0ZXAoZHQ6IG51bWJlciwgc2V0dGluZ3M6IFByaW50U2V0dGluZ3MsIGlzVGl0bGVTY3JlZW46IGJvb2xlYW4pOiBib29sZWFuIHtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG4gICAgdGhpcy51bmlmb3Jtcy51VGltZS52YWx1ZSA9IHRoaXMuZWxhcHNlZDtcblxuICAgIC8vIEdlbnRsZSB0dXJudGFibGUgb3JiaXQgb24gdGhlIFRpdGxlIHNjcmVlblxuICAgIGlmIChpc1RpdGxlU2NyZWVuKSB7XG4gICAgICBjb25zdCByID0gNS4xO1xuICAgICAgY29uc3QgYW5nbGUgPSB0aGlzLmVsYXBzZWQgKiAwLjI2ICsgMC43MjtcbiAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnNldChNYXRoLmNvcyhhbmdsZSkgKiByLCAyLjksIE1hdGguc2luKGFuZ2xlKSAqIHIpO1xuICAgICAgdGhpcy5jb250cm9scy50YXJnZXQuc2V0KDAsIDAuODUsIDApO1xuICAgICAgdGhpcy5jb250cm9scy51cGRhdGUoKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLmNvbnRyb2xzLnVwZGF0ZSgpO1xuXG4gICAgLy8gRGV0ZWN0IHBsYXllciBvcmJpdCBnZXN0dXJlIGZvciBUdXRvcmlhbCBTdGVwIDFcbiAgICBjb25zdCBheiA9IHRoaXMuY29udHJvbHMuZ2V0QXppbXV0aGFsQW5nbGUoKTtcbiAgICBjb25zdCBkZWx0YUF6ID0gTWF0aC5hYnMoYXogLSB0aGlzLmxhc3RDYW1BemltdXRoKTtcbiAgICBpZiAoZGVsdGFBeiA+IDAuMDAyICYmIGRlbHRhQXogPCAxLjApIHtcbiAgICAgIHRoaXMub3JiaXRBY2N1bSArPSBkZWx0YUF6O1xuICAgICAgaWYgKHRoaXMub3JiaXRBY2N1bSA+IDAuMjQgJiYgdGhpcy5vbk9yYml0Q2FsbGJhY2spIHtcbiAgICAgICAgdGhpcy5vbk9yYml0Q2FsbGJhY2soKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5sYXN0Q2FtQXppbXV0aCA9IGF6O1xuXG4gICAgLy8gU2xpY2UgJiBQcmV2aWV3IG5venpsZSBhbmltYXRpb25cbiAgICBpZiAodGhpcy5tb2RlID09PSAnc2xpY2UnKSB7XG4gICAgICBpZiAodGhpcy5zbGljZUF1dG9QbGF5KSB7XG4gICAgICAgIHRoaXMuc2xpY2VQcm9ncmVzcyArPSBkdCAqIDAuMjI7XG4gICAgICAgIGlmICh0aGlzLnNsaWNlUHJvZ3Jlc3MgPiAxLjApIHRoaXMuc2xpY2VQcm9ncmVzcyA9IDAuMDg7XG4gICAgICAgIHRoaXMudXBkYXRlU2xpY2VWaXN1YWxzKHNldHRpbmdzKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNsaWNlWSA9IHRoaXMuc2xpY2VQcm9ncmVzcyAqIHRoaXMucGFydEhlaWdodDtcbiAgICAgIGNvbnN0IG54ID0gTWF0aC5jb3ModGhpcy5lbGFwc2VkICogMy44KSAqIE1hdGgubWF4KDAuMiwgdGhpcy5wYXJ0SGFsZlcgKiAwLjY1KTtcbiAgICAgIGNvbnN0IG56ID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNS4yKSAqIE1hdGgubWF4KDAuMiwgdGhpcy5wYXJ0SGFsZkQgKiAwLjY1KTtcbiAgICAgIHRoaXMubm96emxlR3JvdXAucG9zaXRpb24uc2V0KG54LCBzbGljZVkgKyAwLjAyLCBueik7XG4gICAgfVxuXG4gICAgLy8gU3RyZXNzIC8gVGhlcm1hbCBUZXN0IGFuaW1hdGlvblxuICAgIGlmICh0aGlzLm1vZGUgPT09ICd0ZXN0aW5nJyAmJiB0aGlzLnBlbmRpbmdPdXRjb21lKSB7XG4gICAgICB0aGlzLnRlc3RUaW1lciArPSBkdDtcbiAgICAgIGNvbnN0IHQgPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAodGhpcy50ZXN0VGltZXIgLyB0aGlzLnRlc3REdXJhdGlvbiwgMCwgMSk7XG5cbiAgICAgIGlmICh0aGlzLmN1cnJlbnRUZXN0VHlwZSA9PT0gJ3RoZXJtYWwnKSB7XG4gICAgICAgIC8vIFJhcGlkIHRoZXJtYWwgY3ljbGluZzogaG90ICgrMSkgLT4gY29sZCAoLTEpIC0+IGhvdCAoKzEpXG4gICAgICAgIGNvbnN0IHRoZXJtYWxXYXZlID0gTWF0aC5zaW4odCAqIE1hdGguUEkgKiAzLjApO1xuICAgICAgICB0aGlzLnVuaWZvcm1zLnVUaGVybWFsUGhhc2UudmFsdWUgPSB0aGVybWFsV2F2ZTtcbiAgICAgICAgY29uc3QgaG90ID0gdGhlcm1hbFdhdmUgPj0gMDtcbiAgICAgICAgdGhpcy50aGVybWFsQ29pbE1hdC5jb2xvci5zZXQoaG90ID8gJyNmYjkyM2MnIDogJyMzOGJkZjgnKTtcbiAgICAgICAgdGhpcy50aGVybWFsQ29pbE1hdC5lbWlzc2l2ZS5zZXQoaG90ID8gJyNmOTczMTYnIDogJyMwZWE1ZTknKTtcbiAgICAgICAgdGhpcy50aGVybWFsQ29pbE1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IDAuNyArIE1hdGguYWJzKHRoZXJtYWxXYXZlKSAqIDEuMTtcbiAgICAgICAgdGhpcy5iZWRHbG93TWF0LmNvbG9yLnNldChob3QgPyAnI2Y5NzMxNicgOiAnIzM4YmRmOCcpO1xuXG4gICAgICAgIGNvbnN0IGZhaWxXYXJwID0gIXRoaXMucGVuZGluZ091dGNvbWUucGFzc2VkICYmIHRoaXMucGVuZGluZ091dGNvbWUuZmFpbHVyZU1vZGUgPT09ICd3YXJwaW5nJztcbiAgICAgICAgY29uc3QgdGFyZ2V0V2FycCA9IGZhaWxXYXJwID8gMS4wIDogMC4xMjtcbiAgICAgICAgdGhpcy51bmlmb3Jtcy51V2FycEFtb3VudC52YWx1ZSA9IFRIUkVFLk1hdGhVdGlscy5zbW9vdGhzdGVwKHQsIDAuMTUsIDAuOTIpICogdGFyZ2V0V2FycDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFRlbnNpbGUgLyBNdWx0aS1BeGlzIGxvYWQgdGVzdFxuICAgICAgICBjb25zdCByYW1wID0gVEhSRUUuTWF0aFV0aWxzLnNtb290aHN0ZXAodCwgMC4wNSwgMC44NSk7XG4gICAgICAgIHRoaXMudW5pZm9ybXMudVN0cmVzc0Ftb3VudC52YWx1ZSA9IHJhbXA7XG4gICAgICAgIHRoaXMuZm9yY2VBcnJvd0dyb3VwLnBvc2l0aW9uLnkgPVxuICAgICAgICAgIHRoaXMucGFydEhlaWdodCArIDAuMzUgLSByYW1wICogMC4yOCArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDE4KSAqIDAuMDM7XG5cbiAgICAgICAgY29uc3QgZmFpbGVkU25hcCA9XG4gICAgICAgICAgIXRoaXMucGVuZGluZ091dGNvbWUucGFzc2VkICYmXG4gICAgICAgICAgKHRoaXMucGVuZGluZ091dGNvbWUuZmFpbHVyZU1vZGUgPT09ICdkZWxhbWluYXRpb24nIHx8XG4gICAgICAgICAgICB0aGlzLnBlbmRpbmdPdXRjb21lLmZhaWx1cmVNb2RlID09PSAnaW5maWxsJyB8fFxuICAgICAgICAgICAgdGhpcy5wZW5kaW5nT3V0Y29tZS5mYWlsdXJlTW9kZSA9PT0gJ292ZXJoYW5nJyk7XG5cbiAgICAgICAgaWYgKGZhaWxlZFNuYXAgJiYgdCA+IDAuNjUpIHtcbiAgICAgICAgICB0aGlzLnVuaWZvcm1zLnVTdHJlc3NGYWlsdXJlLnZhbHVlID0gVEhSRUUuTWF0aFV0aWxzLnNtb290aHN0ZXAodCwgMC42NSwgMC45NSk7XG4gICAgICAgICAgdGhpcy5iZWRHbG93TWF0LmNvbG9yLnNldCgnI2Y0M2Y1ZScpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMucGVuZGluZ091dGNvbWUucGFzc2VkICYmIHQgPiAwLjgpIHtcbiAgICAgICAgICB0aGlzLmJlZEdsb3dNYXQuY29sb3Iuc2V0KCcjMTBiOTgxJyk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMudGVzdFRpbWVyID49IHRoaXMudGVzdER1cmF0aW9uKSB7XG4gICAgICAgIHRoaXMubW9kZSA9ICdyZXN1bHQnO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICByZW5kZXIoKTogdm9pZCB7XG4gICAgdGhpcy5jb21wb3Nlci5yZW5kZXIoKTtcbiAgfVxuXG4gIHJlc2l6ZSh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgxLCB3aWR0aCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDEsIGhlaWdodCk7XG4gICAgdGhpcy5jYW1lcmEuYXNwZWN0ID0gdyAvIGg7XG4gICAgLy8gU2xpZ2h0bHkgcHVsbCBjYW1lcmEgYmFjayBvbiBuYXJyb3cgcG9ydHJhaXQgcGhvbmVzIHNvIHRoZSBidWlsZCBwbGF0ZSBmaXRzIGNsZWFubHlcbiAgICB0aGlzLmNhbWVyYS5mb3YgPSB3IDwgaCA/IDUyIDogNDI7XG4gICAgdGhpcy5jYW1lcmEudXBkYXRlUHJvamVjdGlvbk1hdHJpeCgpO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0U2l6ZSh3LCBoLCBmYWxzZSk7XG4gICAgdGhpcy5jb21wb3Nlci5zZXRTaXplKHcsIGgpO1xuICAgIHRoaXMuYmxvb21QYXNzLnNldFNpemUoTWF0aC5tYXgoMSwgTWF0aC5mbG9vcih3ICogMC41KSksIE1hdGgubWF4KDEsIE1hdGguZmxvb3IoaCAqIDAuNSkpKTtcbiAgfVxuXG4gIGdldEFuYWx5c2lzKCk6IEdlb21ldHJ5QW5hbHlzaXMge1xuICAgIHJldHVybiB0aGlzLmxhc3RBbmFseXNpcztcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5jb250cm9scy5kaXNwb3NlKCk7XG4gICAgdGhpcy5yZW5kZXJlci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgdHlwZSB7IEluZmlsbFBhdHRlcm4gfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTbGljZXJVbmlmb3JtcyB7XG4gIFt1bmlmb3JtOiBzdHJpbmddOiBUSFJFRS5JVW5pZm9ybTx1bmtub3duPjtcbiAgdVRpbWU6IFRIUkVFLklVbmlmb3JtPG51bWJlcj47XG4gIHVTbGljZVk6IFRIUkVFLklVbmlmb3JtPG51bWJlcj47XG4gIHVTbGljZUFjdGl2ZTogVEhSRUUuSVVuaWZvcm08bnVtYmVyPjtcbiAgdUxheWVyRnJlcTogVEhSRUUuSVVuaWZvcm08bnVtYmVyPjtcbiAgdVN1cHBvcnRzRW5hYmxlZDogVEhSRUUuSVVuaWZvcm08bnVtYmVyPjtcbiAgdVN0cmVzc0Ftb3VudDogVEhSRUUuSVVuaWZvcm08bnVtYmVyPjtcbiAgdVN0cmVzc0ZhaWx1cmU6IFRIUkVFLklVbmlmb3JtPG51bWJlcj47XG4gIHVMb2FkRGlyV29ybGQ6IFRIUkVFLklVbmlmb3JtPFRIUkVFLlZlY3RvcjM+O1xuICB1VGhlcm1hbFBoYXNlOiBUSFJFRS5JVW5pZm9ybTxudW1iZXI+OyAvLyAtMSBjb2xkLCAwIG5ldXRyYWwsICsxIGhvdFxuICB1V2FycEFtb3VudDogVEhSRUUuSVVuaWZvcm08bnVtYmVyPjtcbiAgdVBhcnRIZWlnaHQ6IFRIUkVFLklVbmlmb3JtPG51bWJlcj47XG4gIHVQYXJ0Q2VudGVyWTogVEhSRUUuSVVuaWZvcm08bnVtYmVyPjtcbn1cblxuLyoqXG4gKiBDdXN0b20gdHJhbnNsdWNlbnQgZW5naW5lZXJpbmctcG9seW1lciBzbGljZXIgc2hhZGVyOlxuICogLSBXb3JsZC1zcGFjZSBob3Jpem9udGFsIGxheWVyIGxpbmVzIChhbHdheXMgcGFyYWxsZWwgdG8gdGhlIHByaW50IGJlZCEpXG4gKiAtIFJlYWwtdGltZSBvdmVyaGFuZyB3YXJuaW5nICg+NDUgZGVnIGRvd253YXJkIG5vcm1hbHMgZ2xvdyBvcmFuZ2UvcmVkKVxuICogLSBTbGljZS1wbGFuZSBjbGlwcGluZyB3aXRoIGdsb3dpbmcgbW9sdGVuIGN5YW4vYW1iZXIgcGVyaW1ldGVyIHJpbmdcbiAqIC0gTG9hZC10ZXN0IHN0cmVzcyBoZWF0bWFwICsgZWxhc3RpYyBiZW5kICsgZGVsYW1pbmF0aW9uIHNwbGl0XG4gKiAtIFRoZXJtYWwgY2hhbWJlciB0ZW1wZXJhdHVyZSBoZWF0bWFwICsgYmFzZSBjb3JuZXIgY3VybGluZyB3YXJwXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVTbGljZXJTaGFkZXJNYXRlcmlhbCgpOiB7XG4gIG1hdGVyaWFsOiBUSFJFRS5TaGFkZXJNYXRlcmlhbDtcbiAgdW5pZm9ybXM6IFNsaWNlclVuaWZvcm1zO1xufSB7XG4gIGNvbnN0IHVuaWZvcm1zOiBTbGljZXJVbmlmb3JtcyA9IHtcbiAgICB1VGltZTogeyB2YWx1ZTogMCB9LFxuICAgIHVTbGljZVk6IHsgdmFsdWU6IDEwIH0sXG4gICAgdVNsaWNlQWN0aXZlOiB7IHZhbHVlOiAwIH0sXG4gICAgdUxheWVyRnJlcTogeyB2YWx1ZTogMzQuMCB9LFxuICAgIHVTdXBwb3J0c0VuYWJsZWQ6IHsgdmFsdWU6IDAgfSxcbiAgICB1U3RyZXNzQW1vdW50OiB7IHZhbHVlOiAwIH0sXG4gICAgdVN0cmVzc0ZhaWx1cmU6IHsgdmFsdWU6IDAgfSxcbiAgICB1TG9hZERpcldvcmxkOiB7IHZhbHVlOiBuZXcgVEhSRUUuVmVjdG9yMygwLCAxLCAwKSB9LFxuICAgIHVUaGVybWFsUGhhc2U6IHsgdmFsdWU6IDAgfSxcbiAgICB1V2FycEFtb3VudDogeyB2YWx1ZTogMCB9LFxuICAgIHVQYXJ0SGVpZ2h0OiB7IHZhbHVlOiAxLjggfSxcbiAgICB1UGFydENlbnRlclk6IHsgdmFsdWU6IDAuOSB9LFxuICB9O1xuXG4gIGNvbnN0IHZlcnRleFNoYWRlciA9IC8qIGdsc2wgKi8gYFxuICAgIHZhcnlpbmcgdmVjMyB2V29ybGRQb3M7XG4gICAgdmFyeWluZyB2ZWMzIHZXb3JsZE5vcm1hbDtcbiAgICB2YXJ5aW5nIHZlYzMgdlZpZXdEaXI7XG4gICAgdmFyeWluZyBmbG9hdCB2U3RyZXNzTG9jYWw7XG5cbiAgICB1bmlmb3JtIGZsb2F0IHVUaW1lO1xuICAgIHVuaWZvcm0gZmxvYXQgdVN0cmVzc0Ftb3VudDtcbiAgICB1bmlmb3JtIGZsb2F0IHVTdHJlc3NGYWlsdXJlO1xuICAgIHVuaWZvcm0gdmVjMyB1TG9hZERpcldvcmxkO1xuICAgIHVuaWZvcm0gZmxvYXQgdVdhcnBBbW91bnQ7XG4gICAgdW5pZm9ybSBmbG9hdCB1UGFydEhlaWdodDtcbiAgICB1bmlmb3JtIGZsb2F0IHVQYXJ0Q2VudGVyWTtcblxuICAgIHZvaWQgbWFpbigpIHtcbiAgICAgIHZlYzQgd29ybGRQb3M0ID0gbW9kZWxNYXRyaXggKiB2ZWM0KHBvc2l0aW9uLCAxLjApO1xuICAgICAgdmVjMyB3cCA9IHdvcmxkUG9zNC54eXo7XG4gICAgICB2ZWMzIHduID0gbm9ybWFsaXplKG1hdDMobW9kZWxNYXRyaXgpICogbm9ybWFsKTtcblxuICAgICAgLy8gTm9ybWFsaXplZCBoZWlnaHQgYWJvdmUgYmVkXG4gICAgICBmbG9hdCBoTm9ybSA9IGNsYW1wKHdwLnkgLyBtYXgodVBhcnRIZWlnaHQsIDAuMiksIDAuMCwgMS4wKTtcblxuICAgICAgLy8gRWxhc3RpYyBiZW5kaW5nIC8gbG9hZCBkZWZsZWN0aW9uIGluIHdvcmxkIHNwYWNlXG4gICAgICBmbG9hdCBiZW5kID0gdVN0cmVzc0Ftb3VudCAqIDAuMTQgKiBoTm9ybSAqIGhOb3JtO1xuICAgICAgd3AgKz0gdUxvYWREaXJXb3JsZCAqIGJlbmQ7XG5cbiAgICAgIC8vIERlbGFtaW5hdGlvbiBmcmFjdHVyZSBzcGxpdCBhbG9uZyBtaWRkbGUgaG9yaXpvbnRhbCBsYXllciBwbGFuZSBvbiBmYWlsdXJlXG4gICAgICBpZiAodVN0cmVzc0ZhaWx1cmUgPiAwLjAxICYmIHdwLnkgPiB1UGFydENlbnRlclkpIHtcbiAgICAgICAgZmxvYXQgc3BsaXQgPSB1U3RyZXNzRmFpbHVyZSAqIDAuMjQ7XG4gICAgICAgIHdwLnkgKz0gc3BsaXQ7XG4gICAgICAgIHdwLnggKz0gdUxvYWREaXJXb3JsZC54ICogc3BsaXQgKiAwLjQ1O1xuICAgICAgICB3cC56ICs9IHVMb2FkRGlyV29ybGQueiAqIHNwbGl0ICogMC40NTtcbiAgICAgIH1cblxuICAgICAgLy8gVGhlcm1hbCBjb3JuZXIgY3VybGluZyB3YXJwOiBvdXRlciBlZGdlcyBuZWFyIHRoZSBidWlsZCBwbGF0ZSBsaWZ0IHVwXG4gICAgICBpZiAodVdhcnBBbW91bnQgPiAwLjAwMSkge1xuICAgICAgICBmbG9hdCByYWRpYWwgPSBsZW5ndGgod3AueHopO1xuICAgICAgICBmbG9hdCBiYXNlUHJveGltaXR5ID0gMS4wIC0gc21vb3Roc3RlcCgwLjAsIG1heCh1UGFydEhlaWdodCAqIDAuNjUsIDAuNCksIHdwLnkpO1xuICAgICAgICBmbG9hdCBjdXJsID0gcG93KG1heChyYWRpYWwgLSAwLjM1LCAwLjApLCAxLjY1KSAqIHVXYXJwQW1vdW50ICogMC4zNiAqICgwLjQ1ICsgMC41NSAqIGJhc2VQcm94aW1pdHkpO1xuICAgICAgICB3cC55ICs9IGN1cmw7XG4gICAgICB9XG5cbiAgICAgIC8vIExvY2FsIHN0cmVzcyBjb25jZW50cmF0aW9uIG5lYXIgbWlkLWhlaWdodCAmIGNvcm5lcnNcbiAgICAgIGZsb2F0IG1pZEZvY3VzID0gMS4wIC0gYWJzKGhOb3JtIC0gMC41MikgKiAxLjQ7XG4gICAgICB2U3RyZXNzTG9jYWwgPSBjbGFtcChtaWRGb2N1cyAqIDAuNzUgKyBsZW5ndGgod3AueHopICogMC4yOCwgMC4wLCAxLjApO1xuXG4gICAgICB2V29ybGRQb3MgPSB3cDtcbiAgICAgIHZXb3JsZE5vcm1hbCA9IHduO1xuICAgICAgdlZpZXdEaXIgPSBub3JtYWxpemUoY2FtZXJhUG9zaXRpb24gLSB3cCk7XG5cbiAgICAgIGdsX1Bvc2l0aW9uID0gcHJvamVjdGlvbk1hdHJpeCAqIHZpZXdNYXRyaXggKiB2ZWM0KHdwLCAxLjApO1xuICAgIH1cbiAgYDtcblxuICBjb25zdCBmcmFnbWVudFNoYWRlciA9IC8qIGdsc2wgKi8gYFxuICAgIHZhcnlpbmcgdmVjMyB2V29ybGRQb3M7XG4gICAgdmFyeWluZyB2ZWMzIHZXb3JsZE5vcm1hbDtcbiAgICB2YXJ5aW5nIHZlYzMgdlZpZXdEaXI7XG4gICAgdmFyeWluZyBmbG9hdCB2U3RyZXNzTG9jYWw7XG5cbiAgICB1bmlmb3JtIGZsb2F0IHVUaW1lO1xuICAgIHVuaWZvcm0gZmxvYXQgdVNsaWNlWTtcbiAgICB1bmlmb3JtIGZsb2F0IHVTbGljZUFjdGl2ZTtcbiAgICB1bmlmb3JtIGZsb2F0IHVMYXllckZyZXE7XG4gICAgdW5pZm9ybSBmbG9hdCB1U3VwcG9ydHNFbmFibGVkO1xuICAgIHVuaWZvcm0gZmxvYXQgdVN0cmVzc0Ftb3VudDtcbiAgICB1bmlmb3JtIGZsb2F0IHVTdHJlc3NGYWlsdXJlO1xuICAgIHVuaWZvcm0gZmxvYXQgdVRoZXJtYWxQaGFzZTtcbiAgICB1bmlmb3JtIGZsb2F0IHVXYXJwQW1vdW50O1xuXG4gICAgdmVjMyBoZWF0bWFwQ29sb3IoZmxvYXQgdCkge1xuICAgICAgdmVjMyBjMCA9IHZlYzMoMC4wOCwgMC40NSwgMC45Mik7IC8vIGxvdyBzdHJlc3MgYmx1ZVxuICAgICAgdmVjMyBjMSA9IHZlYzMoMC4xMCwgMC44NSwgMC42Mik7IC8vIGVtZXJhbGRcbiAgICAgIHZlYzMgYzIgPSB2ZWMzKDAuOTgsIDAuNzYsIDAuMTIpOyAvLyBhbWJlclxuICAgICAgdmVjMyBjMyA9IHZlYzMoMC45OCwgMC4yMCwgMC4xNik7IC8vIHBlYWsgcmVkXG4gICAgICBpZiAodCA8IDAuMzMpIHJldHVybiBtaXgoYzAsIGMxLCB0IC8gMC4zMyk7XG4gICAgICBpZiAodCA8IDAuNjYpIHJldHVybiBtaXgoYzEsIGMyLCAodCAtIDAuMzMpIC8gMC4zMyk7XG4gICAgICByZXR1cm4gbWl4KGMyLCBjMywgKHQgLSAwLjY2KSAvIDAuMzQpO1xuICAgIH1cblxuICAgIHZvaWQgbWFpbigpIHtcbiAgICAgIC8vIFNsaWNlIHBsYW5lIGNsaXBwaW5nIGluIFNsaWNlICYgUHJldmlldyBtb2RlXG4gICAgICBpZiAodVNsaWNlQWN0aXZlID4gMC41ICYmIHZXb3JsZFBvcy55ID4gdVNsaWNlWSkge1xuICAgICAgICBkaXNjYXJkO1xuICAgICAgfVxuXG4gICAgICB2ZWMzIE4gPSBub3JtYWxpemUodldvcmxkTm9ybWFsKTtcbiAgICAgIHZlYzMgb3JpZ04gPSBOO1xuICAgICAgaWYgKCFnbF9Gcm9udEZhY2luZykgTiA9IC1OO1xuICAgICAgdmVjMyBWID0gbm9ybWFsaXplKHZWaWV3RGlyKTtcblxuICAgICAgLy8gU3R1ZGlvIDMtcG9pbnQgbGlnaHRpbmdcbiAgICAgIHZlYzMgTDEgPSBub3JtYWxpemUodmVjMyg0LjUsIDcuNSwgNS4wKSk7XG4gICAgICB2ZWMzIEwyID0gbm9ybWFsaXplKHZlYzMoLTUuMCwgMy4wLCAtNC4wKSk7XG4gICAgICBmbG9hdCBkaWZmMSA9IG1heChkb3QoTiwgTDEpLCAwLjApO1xuICAgICAgZmxvYXQgZGlmZjIgPSBtYXgoZG90KE4sIEwyKSwgMC4wKTtcbiAgICAgIHZlYzMgSCA9IG5vcm1hbGl6ZShMMSArIFYpO1xuICAgICAgZmxvYXQgc3BlYyA9IHBvdyhtYXgoZG90KE4sIEgpLCAwLjApLCA0Mi4wKTtcbiAgICAgIGZsb2F0IGZyZXNuZWwgPSBwb3coMS4wIC0gbWF4KGRvdChOLCBWKSwgMC4wKSwgMi40KTtcblxuICAgICAgLy8gQmFzZSBzbGVlayB0cmFuc2x1Y2VudCBjeWFuLWJsdWUgZW5naW5lZXJpbmcgcG9seW1lclxuICAgICAgdmVjMyBiYXNlUG9seW1lciA9IHZlYzMoMC4xNCwgMC42NiwgMC44OCk7XG4gICAgICB2ZWMzIHNoYWRlZCA9IGJhc2VQb2x5bWVyICogKDAuNDIgKyAwLjYyICogZGlmZjEgKyAwLjI0ICogZGlmZjIpICsgdmVjMygwLjU1LCAwLjkyLCAxLjApICogc3BlYyAqIDAuNDI7XG5cbiAgICAgIC8vIENyaXNwIHdvcmxkLXNwYWNlIGhvcml6b250YWwgM0QtcHJpbnRlZCBsYXllciBsaW5lcyFcbiAgICAgIGZsb2F0IGxheWVyV2F2ZSA9IHNpbih2V29ybGRQb3MueSAqIHVMYXllckZyZXEgKiA2LjI4MzE4NTMpO1xuICAgICAgZmxvYXQgbGF5ZXJHcm9vdmUgPSBzbW9vdGhzdGVwKDAuNTUsIDAuOTUsIGxheWVyV2F2ZSk7XG4gICAgICBmbG9hdCBsYXllckhpZ2hsaWdodCA9IHNtb290aHN0ZXAoMC44MiwgMS4wLCBsYXllcldhdmUpO1xuICAgICAgc2hhZGVkID0gbWl4KHNoYWRlZCAqIDAuODIsIHNoYWRlZCAqIDEuMTQsIDEuMCAtIGxheWVyR3Jvb3ZlICogMC40OCk7XG4gICAgICBzaGFkZWQgKz0gdmVjMygwLjE1LCAwLjcyLCAwLjk1KSAqIGxheWVySGlnaGxpZ2h0ICogMC4xODtcblxuICAgICAgLy8gUmVhbC10aW1lIHN0ZWVwIG92ZXJoYW5nIGhpZ2hsaWdodCAoPiA0NSBkZWdyZWVzIGZyb20gdmVydGljYWwsIGFib3ZlIGJlZClcbiAgICAgIC8vIFVzZXMgb3JpZ04ueSBzbyBkb3dud2FyZC1mYWNpbmcgb3Zlcmhhbmcgcm9vZnMgZ2xvdyBvcmFuZ2UvcmVkIGV2ZW4gdGhyb3VnaCB0cmFuc2x1Y2VudCB3YWxscyFcbiAgICAgIGZsb2F0IG92ZXJoYW5nRmFjdG9yID0gMC4wO1xuICAgICAgaWYgKHZXb3JsZFBvcy55ID4gMC4wNyAmJiBvcmlnTi55IDwgLTAuNjYgJiYgdVN0cmVzc0Ftb3VudCA8IDAuMDUgJiYgYWJzKHVUaGVybWFsUGhhc2UpIDwgMC4wNSkge1xuICAgICAgICBvdmVyaGFuZ0ZhY3RvciA9IHNtb290aHN0ZXAoLTAuNjYsIC0wLjc4LCBvcmlnTi55KTtcbiAgICAgICAgZmxvYXQgcHVsc2UgPSAwLjgwICsgMC4yMCAqIHNpbih1VGltZSAqIDQuOCk7XG4gICAgICAgIHZlYzMgd2FybkNvbG9yID0gdVN1cHBvcnRzRW5hYmxlZCA+IDAuNVxuICAgICAgICAgID8gdmVjMygwLjk4LCAwLjcyLCAwLjE4KSAvLyBzdXBwb3J0ZWQgYW1iZXJcbiAgICAgICAgICA6IHZlYzMoMS4wLCAwLjI2LCAwLjA4KTsgLy8gdW5zdXBwb3J0ZWQgd2FybmluZyBvcmFuZ2UtcmVkXG4gICAgICAgIHNoYWRlZCA9IG1peChzaGFkZWQsIHdhcm5Db2xvciAqICgxLjA1ICsgMC4zNSAqIHB1bHNlKSwgb3ZlcmhhbmdGYWN0b3IgKiAwLjkyKTtcbiAgICAgIH1cblxuICAgICAgLy8gTG9hZCB0ZXN0IHN0cmVzcyBoZWF0bWFwIG92ZXJsYXlcbiAgICAgIGlmICh1U3RyZXNzQW1vdW50ID4gMC4wMSkge1xuICAgICAgICBmbG9hdCBzdHJlc3NWYWwgPSBjbGFtcCh2U3RyZXNzTG9jYWwgKiAoMC40NSArIDAuNjUgKiB1U3RyZXNzQW1vdW50ICsgMC4zNSAqIHVTdHJlc3NGYWlsdXJlKSwgMC4wLCAxLjApO1xuICAgICAgICB2ZWMzIGhlYXQgPSBoZWF0bWFwQ29sb3Ioc3RyZXNzVmFsKTtcbiAgICAgICAgc2hhZGVkID0gbWl4KHNoYWRlZCwgaGVhdCAqICgwLjcyICsgMC4zNSAqIGRpZmYxKSArIHZlYzMoMC4xNSkgKiBzcGVjLCBjbGFtcCh1U3RyZXNzQW1vdW50ICogMS4xLCAwLjAsIDAuODgpKTtcbiAgICAgIH1cblxuICAgICAgLy8gVGhlcm1hbCBjaGFtYmVyIGhlYXRpbmcvY29vbGluZyBvdmVybGF5XG4gICAgICBpZiAoYWJzKHVUaGVybWFsUGhhc2UpID4gMC4wMSkge1xuICAgICAgICB2ZWMzIGNvbGRDb2wgPSB2ZWMzKDAuMTgsIDAuNzQsIDEuMCk7XG4gICAgICAgIHZlYzMgaG90Q29sID0gdmVjMygxLjAsIDAuMzYsIDAuMTApO1xuICAgICAgICB2ZWMzIHRoZXJtQ29sID0gdVRoZXJtYWxQaGFzZSA+IDAuMCA/IGhvdENvbCA6IGNvbGRDb2w7XG4gICAgICAgIGZsb2F0IGludGVuc2l0eSA9IGFicyh1VGhlcm1hbFBoYXNlKTtcbiAgICAgICAgZmxvYXQgZWRnZUdsb3cgPSBjbGFtcChsZW5ndGgodldvcmxkUG9zLnh6KSAqIDAuNjUgKyB1V2FycEFtb3VudCAqIDAuNSwgMC4yLCAxLjApO1xuICAgICAgICBzaGFkZWQgPSBtaXgoc2hhZGVkLCB0aGVybUNvbCAqICgwLjY1ICsgMC40NSAqIGVkZ2VHbG93KSwgaW50ZW5zaXR5ICogMC43Mik7XG4gICAgICB9XG5cbiAgICAgIC8vIEdsb3dpbmcgRnJlc25lbCBzbGljZXIgcmltXG4gICAgICB2ZWMzIHJpbUNvbG9yID0gdVN0cmVzc0ZhaWx1cmUgPiAwLjJcbiAgICAgICAgPyB2ZWMzKDEuMCwgMC4yNSwgMC4yKVxuICAgICAgICA6ICh1VGhlcm1hbFBoYXNlID4gMC4yID8gdmVjMygxLjAsIDAuNTUsIDAuMTgpIDogdmVjMygwLjMyLCAwLjkyLCAxLjApKTtcbiAgICAgIHNoYWRlZCArPSByaW1Db2xvciAqIGZyZXNuZWwgKiAwLjU1O1xuXG4gICAgICAvLyBHbG93aW5nIG1vbHRlbiBhY3RpdmUgdG9vbHBhdGggYmFuZCByaWdodCBhdCB0aGUgU2xpY2UgJiBQcmV2aWV3IGN1dCBoZWlnaHRcbiAgICAgIGZsb2F0IGFscGhhID0gdVNsaWNlQWN0aXZlID4gMC41ID8gMC41NiA6IDAuODQ7XG4gICAgICBpZiAob3ZlcmhhbmdGYWN0b3IgPiAwLjIpIHtcbiAgICAgICAgYWxwaGEgPSBtYXgoYWxwaGEsIDAuOTQpO1xuICAgICAgfVxuICAgICAgaWYgKHVTbGljZUFjdGl2ZSA+IDAuNSkge1xuICAgICAgICBmbG9hdCBkaXN0VG9DdXQgPSBhYnModldvcmxkUG9zLnkgLSB1U2xpY2VZKTtcbiAgICAgICAgZmxvYXQgY3V0UmluZyA9IDEuMCAtIHNtb290aHN0ZXAoMC4wLCAwLjA2NSwgZGlzdFRvQ3V0KTtcbiAgICAgICAgc2hhZGVkICs9IHZlYzMoMC4yNSwgMC45OCwgMS4wKSAqIGN1dFJpbmcgKiAxLjQ1O1xuICAgICAgICBhbHBoYSA9IG1heChhbHBoYSwgY3V0UmluZyAqIDAuOTYpO1xuICAgICAgfVxuXG4gICAgICAvLyBJbm5lciBiYWNrZmFjZSB0aW50IHdoZW4gc2xpY2VkIG9wZW4gKHByZXNlcnZlIG92ZXJoYW5nIGdsb3cgb24gZG93bndhcmQgcm9vZnMpXG4gICAgICBpZiAoIWdsX0Zyb250RmFjaW5nICYmIG92ZXJoYW5nRmFjdG9yIDwgMC4yKSB7XG4gICAgICAgIHNoYWRlZCAqPSAwLjY4O1xuICAgICAgICBhbHBoYSA9IDAuNDI7XG4gICAgICB9XG5cbiAgICAgIGdsX0ZyYWdDb2xvciA9IHZlYzQoc2hhZGVkLCBhbHBoYSk7XG4gICAgfVxuICBgO1xuXG4gIGNvbnN0IG1hdGVyaWFsID0gbmV3IFRIUkVFLlNoYWRlck1hdGVyaWFsKHtcbiAgICB1bmlmb3JtcyxcbiAgICB2ZXJ0ZXhTaGFkZXIsXG4gICAgZnJhZ21lbnRTaGFkZXIsXG4gICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICBkZXB0aFdyaXRlOiB0cnVlLFxuICB9KTtcblxuICByZXR1cm4geyBtYXRlcmlhbCwgdW5pZm9ybXMgfTtcbn1cblxuaW50ZXJmYWNlIFNlZzJEIHtcbiAgeDE6IG51bWJlcjtcbiAgejE6IG51bWJlcjtcbiAgeDI6IG51bWJlcjtcbiAgejI6IG51bWJlcjtcbn1cblxuZnVuY3Rpb24gZXh0cmFjdE1lc2hTbGljZUNvbnRvdXIobWVzaDogVEhSRUUuTWVzaCwgc2xpY2VZOiBudW1iZXIpOiBTZWcyRFtdIHtcbiAgY29uc3QgZ2VvbSA9IG1lc2guZ2VvbWV0cnk7XG4gIGNvbnN0IHBvcyA9IGdlb20uZ2V0QXR0cmlidXRlKCdwb3NpdGlvbicpO1xuICBjb25zdCBpbmRleCA9IGdlb20uZ2V0SW5kZXgoKTtcbiAgY29uc3QgdHJpQ291bnQgPSBpbmRleCA/IGluZGV4LmNvdW50IC8gMyA6IHBvcy5jb3VudCAvIDM7XG4gIGNvbnN0IG1hdCA9IG1lc2gubWF0cml4V29ybGQ7XG5cbiAgY29uc3QgdjAgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBjb25zdCB2MSA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIGNvbnN0IHYyID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgY29uc3Qgc2VnczogU2VnMkRbXSA9IFtdO1xuXG4gIGZvciAobGV0IHQgPSAwOyB0IDwgdHJpQ291bnQ7IHQrKykge1xuICAgIGNvbnN0IGkwID0gaW5kZXggPyBpbmRleC5nZXRYKHQgKiAzKSA6IHQgKiAzO1xuICAgIGNvbnN0IGkxID0gaW5kZXggPyBpbmRleC5nZXRYKHQgKiAzICsgMSkgOiB0ICogMyArIDE7XG4gICAgY29uc3QgaTIgPSBpbmRleCA/IGluZGV4LmdldFgodCAqIDMgKyAyKSA6IHQgKiAzICsgMjtcblxuICAgIHYwLmZyb21CdWZmZXJBdHRyaWJ1dGUocG9zLCBpMCkuYXBwbHlNYXRyaXg0KG1hdCk7XG4gICAgdjEuZnJvbUJ1ZmZlckF0dHJpYnV0ZShwb3MsIGkxKS5hcHBseU1hdHJpeDQobWF0KTtcbiAgICB2Mi5mcm9tQnVmZmVyQXR0cmlidXRlKHBvcywgaTIpLmFwcGx5TWF0cml4NChtYXQpO1xuXG4gICAgY29uc3QgcHRzOiBBcnJheTxbbnVtYmVyLCBudW1iZXJdPiA9IFtdO1xuICAgIGNvbnN0IGVkZ2VzOiBBcnJheTxbVEhSRUUuVmVjdG9yMywgVEhSRUUuVmVjdG9yM10+ID0gW1xuICAgICAgW3YwLCB2MV0sXG4gICAgICBbdjEsIHYyXSxcbiAgICAgIFt2MiwgdjBdLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBbYSwgYl0gb2YgZWRnZXMpIHtcbiAgICAgIGNvbnN0IGRhID0gYS55IC0gc2xpY2VZO1xuICAgICAgY29uc3QgZGIgPSBiLnkgLSBzbGljZVk7XG4gICAgICBpZiAoKGRhIDw9IDAgJiYgZGIgPiAwKSB8fCAoZGIgPD0gMCAmJiBkYSA+IDApKSB7XG4gICAgICAgIGNvbnN0IGYgPSBkYSAvIChkYSAtIGRiKTtcbiAgICAgICAgcHRzLnB1c2goW2EueCArIChiLnggLSBhLngpICogZiwgYS56ICsgKGIueiAtIGEueikgKiBmXSk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChwdHMubGVuZ3RoID09PSAyKSB7XG4gICAgICBjb25zdCBbcDAsIHAxXSA9IHB0cztcbiAgICAgIGlmIChNYXRoLmh5cG90KHAxWzBdIC0gcDBbMF0sIHAxWzFdIC0gcDBbMV0pID4gMWUtNCkge1xuICAgICAgICBzZWdzLnB1c2goeyB4MTogcDBbMF0sIHoxOiBwMFsxXSwgeDI6IHAxWzBdLCB6MjogcDFbMV0gfSk7XG4gICAgICB9XG4gICAgfVxuICB9XG4gIHJldHVybiBzZWdzO1xufVxuXG5mdW5jdGlvbiBpc1BvaW50SW5zaWRlQ29udG91cihweDogbnVtYmVyLCBwejogbnVtYmVyLCBzZWdzOiBTZWcyRFtdKTogYm9vbGVhbiB7XG4gIGxldCBjcm9zc2luZ3MgPSAwO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IHNlZ3MubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBzID0gc2Vnc1tpXTtcbiAgICBpZiAoKHMuejEgPiBweikgIT09IChzLnoyID4gcHopKSB7XG4gICAgICBjb25zdCB4SW50ZXJzZWN0ID0gcy54MSArICgocHogLSBzLnoxKSAqIChzLngyIC0gcy54MSkpIC8gKHMuejIgLSBzLnoxKTtcbiAgICAgIGlmIChweCA8IHhJbnRlcnNlY3QpIGNyb3NzaW5ncysrO1xuICAgIH1cbiAgfVxuICByZXR1cm4gKGNyb3NzaW5ncyAmIDEpID09PSAxO1xufVxuXG4vKipcbiAqIEdlbmVyYXRlcyBnbG93aW5nIDNEIGludGVybmFsIGluZmlsbCB0b29scGF0aCBsaW5lcyAoSG9uZXljb21iLCBHeXJvaWQsIEdyaWQpXG4gKiBjbGlwcGVkIHN0cmljdGx5IElOU0lERSB0aGUgZXhhY3QgaG9yaXpvbnRhbCBtZXNoIGNyb3NzLXNlY3Rpb24gYXQgc2xpY2VZIVxuICovXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRJbmZpbGxTbGljZUxpbmVzKFxuICBtZXNoOiBUSFJFRS5NZXNoIHwgbnVsbCxcbiAgcGF0dGVybjogSW5maWxsUGF0dGVybixcbiAgZGVuc2l0eTogbnVtYmVyLFxuICBzbGljZVk6IG51bWJlcixcbik6IFRIUkVFLkJ1ZmZlckdlb21ldHJ5IHtcbiAgY29uc3QgcG9zaXRpb25zOiBudW1iZXJbXSA9IFtdO1xuICBpZiAoIW1lc2gpIHtcbiAgICBjb25zdCBlbXB0eSA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIGVtcHR5LnNldEF0dHJpYnV0ZSgncG9zaXRpb24nLCBuZXcgVEhSRUUuRmxvYXQzMkJ1ZmZlckF0dHJpYnV0ZShbXSwgMykpO1xuICAgIHJldHVybiBlbXB0eTtcbiAgfVxuXG4gIGNvbnN0IGNvbnRvdXIgPSBleHRyYWN0TWVzaFNsaWNlQ29udG91cihtZXNoLCBzbGljZVkpO1xuICBpZiAoY29udG91ci5sZW5ndGggPT09IDApIHtcbiAgICBjb25zdCBlbXB0eSA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIGVtcHR5LnNldEF0dHJpYnV0ZSgncG9zaXRpb24nLCBuZXcgVEhSRUUuRmxvYXQzMkJ1ZmZlckF0dHJpYnV0ZShbXSwgMykpO1xuICAgIHJldHVybiBlbXB0eTtcbiAgfVxuXG4gIGxldCBtaW5YID0gSW5maW5pdHksIG1heFggPSAtSW5maW5pdHk7XG4gIGxldCBtaW5aID0gSW5maW5pdHksIG1heFogPSAtSW5maW5pdHk7XG4gIGZvciAoY29uc3QgcyBvZiBjb250b3VyKSB7XG4gICAgcG9zaXRpb25zLnB1c2gocy54MSwgc2xpY2VZLCBzLnoxLCBzLngyLCBzbGljZVksIHMuejIpO1xuICAgIGlmIChzLngxIDwgbWluWCkgbWluWCA9IHMueDE7XG4gICAgaWYgKHMueDEgPiBtYXhYKSBtYXhYID0gcy54MTtcbiAgICBpZiAocy54MiA8IG1pblgpIG1pblggPSBzLngyO1xuICAgIGlmIChzLngyID4gbWF4WCkgbWF4WCA9IHMueDI7XG4gICAgaWYgKHMuejEgPCBtaW5aKSBtaW5aID0gcy56MTtcbiAgICBpZiAocy56MSA+IG1heFopIG1heFogPSBzLnoxO1xuICAgIGlmIChzLnoyIDwgbWluWikgbWluWiA9IHMuejI7XG4gICAgaWYgKHMuejIgPiBtYXhaKSBtYXhaID0gcy56MjtcbiAgfVxuXG4gIGNvbnN0IHNwYWNpbmcgPSBUSFJFRS5NYXRoVXRpbHMubGVycCgwLjMyLCAwLjA5NSwgKGRlbnNpdHkgLSAxMCkgLyA5MCk7XG5cbiAgY29uc3QgcHVzaENsaXBwZWRTZWcgPSAoeDE6IG51bWJlciwgejE6IG51bWJlciwgeDI6IG51bWJlciwgejI6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QoeDIgLSB4MSwgejIgLSB6MSk7XG4gICAgaWYgKGxlbiA8IDAuMDA1KSByZXR1cm47XG4gICAgY29uc3Qgc3ViID0gTWF0aC5tYXgoMiwgTWF0aC5jZWlsKGxlbiAvIDAuMDY1KSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdWI7IGkrKykge1xuICAgICAgY29uc3QgdDAgPSBpIC8gc3ViO1xuICAgICAgY29uc3QgdDEgPSAoaSArIDEpIC8gc3ViO1xuICAgICAgY29uc3QgYXggPSB4MSArICh4MiAtIHgxKSAqIHQwO1xuICAgICAgY29uc3QgYXogPSB6MSArICh6MiAtIHoxKSAqIHQwO1xuICAgICAgY29uc3QgYnggPSB4MSArICh4MiAtIHgxKSAqIHQxO1xuICAgICAgY29uc3QgYnogPSB6MSArICh6MiAtIHoxKSAqIHQxO1xuICAgICAgY29uc3QgbXggPSAoYXggKyBieCkgKiAwLjU7XG4gICAgICBjb25zdCBteiA9IChheiArIGJ6KSAqIDAuNTtcbiAgICAgIGlmIChpc1BvaW50SW5zaWRlQ29udG91cihteCwgbXosIGNvbnRvdXIpKSB7XG4gICAgICAgIHBvc2l0aW9ucy5wdXNoKGF4LCBzbGljZVksIGF6LCBieCwgc2xpY2VZLCBieik7XG4gICAgICB9XG4gICAgfVxuICB9O1xuXG4gIGlmIChwYXR0ZXJuID09PSAnZ3JpZCcpIHtcbiAgICBmb3IgKGxldCB4ID0gbWluWDsgeCA8PSBtYXhYOyB4ICs9IHNwYWNpbmcpIHtcbiAgICAgIHB1c2hDbGlwcGVkU2VnKHgsIG1pblosIHgsIG1heFopO1xuICAgIH1cbiAgICBmb3IgKGxldCB6ID0gbWluWjsgeiA8PSBtYXhaOyB6ICs9IHNwYWNpbmcpIHtcbiAgICAgIHB1c2hDbGlwcGVkU2VnKG1pblgsIHosIG1heFgsIHopO1xuICAgIH1cbiAgfSBlbHNlIGlmIChwYXR0ZXJuID09PSAnaG9uZXljb21iJykge1xuICAgIGNvbnN0IHIgPSBzcGFjaW5nICogMC42MjtcbiAgICBjb25zdCBkeCA9IHIgKiAxLjU7XG4gICAgY29uc3QgZHogPSByICogTWF0aC5zcXJ0KDMpO1xuICAgIGxldCBjb2wgPSAwO1xuICAgIGZvciAobGV0IHggPSBtaW5YIC0gcjsgeCA8PSBtYXhYICsgcjsgeCArPSBkeCwgY29sKyspIHtcbiAgICAgIGNvbnN0IHpPZmYgPSAoY29sICUgMikgKiAoZHogKiAwLjUpO1xuICAgICAgZm9yIChsZXQgeiA9IG1pblogLSBkejsgeiA8PSBtYXhaICsgZHo7IHogKz0gZHopIHtcbiAgICAgICAgY29uc3QgY3ogPSB6ICsgek9mZjtcbiAgICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCA2OyBrKyspIHtcbiAgICAgICAgICBjb25zdCBhMCA9IChrICogTWF0aC5QSSkgLyAzO1xuICAgICAgICAgIGNvbnN0IGExID0gKChrICsgMSkgKiBNYXRoLlBJKSAvIDM7XG4gICAgICAgICAgcHVzaENsaXBwZWRTZWcoXG4gICAgICAgICAgICB4ICsgTWF0aC5jb3MoYTApICogcixcbiAgICAgICAgICAgIGN6ICsgTWF0aC5zaW4oYTApICogcixcbiAgICAgICAgICAgIHggKyBNYXRoLmNvcyhhMSkgKiByLFxuICAgICAgICAgICAgY3ogKyBNYXRoLnNpbihhMSkgKiByLFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgY29uc3QgcGhhc2UgPSBzbGljZVkgKiA0LjI7XG4gICAgY29uc3QgYW1wID0gc3BhY2luZyAqIDAuMzQ7XG4gICAgY29uc3Qgc3RlcHMgPSAxODtcbiAgICBmb3IgKGxldCB6ID0gbWluWjsgeiA8PSBtYXhaOyB6ICs9IHNwYWNpbmcpIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBjb25zdCB4MCA9IG1pblggKyAoKG1heFggLSBtaW5YKSAqIGkpIC8gc3RlcHM7XG4gICAgICAgIGNvbnN0IHgxID0gbWluWCArICgobWF4WCAtIG1pblgpICogKGkgKyAxKSkgLyBzdGVwcztcbiAgICAgICAgY29uc3QgdzAgPSBNYXRoLnNpbih4MCAqIChNYXRoLlBJIC8gc3BhY2luZykgKyBwaGFzZSkgKiBhbXA7XG4gICAgICAgIGNvbnN0IHcxID0gTWF0aC5zaW4oeDEgKiAoTWF0aC5QSSAvIHNwYWNpbmcpICsgcGhhc2UpICogYW1wO1xuICAgICAgICBwdXNoQ2xpcHBlZFNlZyh4MCwgeiArIHcwLCB4MSwgeiArIHcxKTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChsZXQgeCA9IG1pblg7IHggPD0gbWF4WDsgeCArPSBzcGFjaW5nKSB7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29uc3QgejAgPSBtaW5aICsgKChtYXhaIC0gbWluWikgKiBpKSAvIHN0ZXBzO1xuICAgICAgICBjb25zdCB6MSA9IG1pblogKyAoKG1heFogLSBtaW5aKSAqIChpICsgMSkpIC8gc3RlcHM7XG4gICAgICAgIGNvbnN0IHcwID0gTWF0aC5jb3MoejAgKiAoTWF0aC5QSSAvIHNwYWNpbmcpIC0gcGhhc2UpICogYW1wO1xuICAgICAgICBjb25zdCB3MSA9IE1hdGguY29zKHoxICogKE1hdGguUEkgLyBzcGFjaW5nKSAtIHBoYXNlKSAqIGFtcDtcbiAgICAgICAgcHVzaENsaXBwZWRTZWcoeCArIHcwLCB6MCwgeCArIHcxLCB6MSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgZ2VvbSA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICBnZW9tLnNldEF0dHJpYnV0ZSgncG9zaXRpb24nLCBuZXcgVEhSRUUuRmxvYXQzMkJ1ZmZlckF0dHJpYnV0ZShwb3NpdGlvbnMsIDMpKTtcbiAgcmV0dXJuIGdlb207XG59XG5cbi8qKlxuICogR2VuZXJhdGVzIGEgY3Jpc3AgcHJlY2lzaW9uIFBFSSBoZWF0ZWQgcHJpbnQgYmVkIHRleHR1cmUgd2l0aCBtaWxsaW1ldGVyIGdyaWRcbiAqIGFuZCBnbG93aW5nIGN5YW4gY29vcmRpbmF0ZSBtYXJraW5ncy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZVByaW50QmVkVGV4dHVyZSgpOiBUSFJFRS5DYW52YXNUZXh0dXJlIHtcbiAgY29uc3Qgc2l6ZSA9IDEwMjQ7XG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2NhbnZhcycpO1xuICBjYW52YXMud2lkdGggPSBzaXplO1xuICBjYW52YXMuaGVpZ2h0ID0gc2l6ZTtcbiAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJykhO1xuXG4gIC8vIERhcmsgYW5vZGl6ZWQgc3ByaW5nLXN0ZWVsIFBFSSBiYWNrZ3JvdW5kXG4gIGN0eC5maWxsU3R5bGUgPSAnIzBmMTcyMic7XG4gIGN0eC5maWxsUmVjdCgwLCAwLCBzaXplLCBzaXplKTtcblxuICAvLyBTdWJ0bGUgYnJ1c2hlZCB0ZXh0dXJlIG5vaXNlXG4gIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsMjU1LDI1NSwwLjAxNSknO1xuICBmb3IgKGxldCB5ID0gMDsgeSA8IHNpemU7IHkgKz0gNCkge1xuICAgIGN0eC5maWxsUmVjdCgwLCB5LCBzaXplLCAxKTtcbiAgfVxuXG4gIC8vIE1pbm9yIGdyaWQgKDIwIGRpdmlzaW9ucylcbiAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjE0KSc7XG4gIGN0eC5saW5lV2lkdGggPSAxO1xuICBjb25zdCBtaW5vclN0ZXAgPSBzaXplIC8gMjA7XG4gIGZvciAobGV0IGkgPSAwOyBpIDw9IDIwOyBpKyspIHtcbiAgICBjb25zdCBwID0gaSAqIG1pbm9yU3RlcDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwLCAwKTtcbiAgICBjdHgubGluZVRvKHAsIHNpemUpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCBwKTtcbiAgICBjdHgubGluZVRvKHNpemUsIHApO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIC8vIE1ham9yIGdyaWQgKDUgZGl2aXNpb25zKVxuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMzYpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gIGNvbnN0IG1ham9yU3RlcCA9IHNpemUgLyA0O1xuICBmb3IgKGxldCBpID0gMDsgaSA8PSA0OyBpKyspIHtcbiAgICBjb25zdCBwID0gaSAqIG1ham9yU3RlcDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwLCAwKTtcbiAgICBjdHgubGluZVRvKHAsIHNpemUpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCBwKTtcbiAgICBjdHgubGluZVRvKHNpemUsIHApO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIC8vIENlbnRlciBjcm9zc2hhaXJcbiAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjY1KSc7XG4gIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgY3R4Lm1vdmVUbyhzaXplICogMC41IC0gNDIsIHNpemUgKiAwLjUpO1xuICBjdHgubGluZVRvKHNpemUgKiAwLjUgKyA0Miwgc2l6ZSAqIDAuNSk7XG4gIGN0eC5tb3ZlVG8oc2l6ZSAqIDAuNSwgc2l6ZSAqIDAuNSAtIDQyKTtcbiAgY3R4LmxpbmVUbyhzaXplICogMC41LCBzaXplICogMC41ICsgNDIpO1xuICBjdHguc3Ryb2tlKCk7XG5cbiAgLy8gT3V0ZXIgZ2xvd2luZyBib3JkZXJcbiAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjcyKSc7XG4gIGN0eC5saW5lV2lkdGggPSA2O1xuICBjdHguc3Ryb2tlUmVjdCg4LCA4LCBzaXplIC0gMTYsIHNpemUgLSAxNik7XG5cbiAgLy8gQnVpbGQgcGxhdGUgY29vcmRpbmF0ZSBsZWdlbmRcbiAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDEyNSwgMjExLCAyNTIsIDAuNzgpJztcbiAgY3R4LmZvbnQgPSAnYm9sZCAyNnB4IG1vbm9zcGFjZSc7XG4gIGN0eC5maWxsVGV4dCgnMjIwIFx1MDBENyAyMjAgbW0gUEVJIEJVSUxEIFBMQVRFJywgMzIsIHNpemUgLSAzMik7XG4gIGN0eC5maWxsVGV4dCgnWCsnLCBzaXplIC0gNjgsIHNpemUgKiAwLjUgLSAxMik7XG4gIGN0eC5maWxsVGV4dCgnWisnLCBzaXplICogMC41ICsgMTQsIDQ0KTtcblxuICBjb25zdCB0ZXggPSBuZXcgVEhSRUUuQ2FudmFzVGV4dHVyZShjYW52YXMpO1xuICB0ZXguY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICB0ZXguYW5pc290cm9weSA9IDg7XG4gIHJldHVybiB0ZXg7XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHR5cGUge1xuICBDaGFsbGVuZ2VTcGVjLFxuICBMaXZlTWV0cmljcyxcbiAgUHJpbnRTZXR0aW5ncyxcbiAgVGVzdE91dGNvbWUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEdlb21ldHJ5QW5hbHlzaXMge1xuICBtYXhPdmVyaGFuZ0RlZzogbnVtYmVyO1xuICBvdmVyaGFuZ0FyZWFSYXRpbzogbnVtYmVyO1xuICBzdXBwb3J0UG9pbnRzOiBUSFJFRS5WZWN0b3IzW107XG4gIGJvdW5kaW5nU2l6ZTogVEhSRUUuVmVjdG9yMztcbn1cblxuY29uc3QgX3ZBID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbmNvbnN0IF92QiA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG5jb25zdCBfdkMgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuY29uc3QgX2NiID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbmNvbnN0IF9hYiA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG5jb25zdCBfbm9ybWFsID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbmNvbnN0IF9jZW50cm9pZCA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG5jb25zdCBfcXVhdCA9IG5ldyBUSFJFRS5RdWF0ZXJuaW9uKCk7XG5jb25zdCBfZXVsZXIgPSBuZXcgVEhSRUUuRXVsZXIoKTtcblxuLyoqXG4gKiBDb21wdXRlcyBleGFjdCBvdmVyaGFuZyBhbmdsZSBhbmQgc3VwcG9ydCBhbmNob3IgcG9pbnRzIGRpcmVjdGx5IGZyb20gdGhlXG4gKiByb3RhdGVkIDNEIG1lc2gncyB0cmlhbmdsZSBub3JtYWxzIGluIHdvcmxkIHNwYWNlIChZLXVwIGJ1aWxkIHBsYXRlKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGFuYWx5emVNZXNoT3JpZW50YXRpb24oXG4gIGdlb21ldHJ5OiBUSFJFRS5CdWZmZXJHZW9tZXRyeSB8IG51bGwsXG4gIHNldHRpbmdzOiBQcmludFNldHRpbmdzLFxuKTogR2VvbWV0cnlBbmFseXNpcyB7XG4gIGlmICghZ2VvbWV0cnkpIHtcbiAgICByZXR1cm4ge1xuICAgICAgbWF4T3ZlcmhhbmdEZWc6IDAsXG4gICAgICBvdmVyaGFuZ0FyZWFSYXRpbzogMCxcbiAgICAgIHN1cHBvcnRQb2ludHM6IFtdLFxuICAgICAgYm91bmRpbmdTaXplOiBuZXcgVEhSRUUuVmVjdG9yMygxLjUsIDEuNSwgMS41KSxcbiAgICB9O1xuICB9XG5cbiAgX2V1bGVyLnNldChcbiAgICBUSFJFRS5NYXRoVXRpbHMuZGVnVG9SYWQoc2V0dGluZ3Mub3JpZW50YXRpb24ucGl0Y2gpLFxuICAgIFRIUkVFLk1hdGhVdGlscy5kZWdUb1JhZChzZXR0aW5ncy5vcmllbnRhdGlvbi55YXcpLFxuICAgIFRIUkVFLk1hdGhVdGlscy5kZWdUb1JhZChzZXR0aW5ncy5vcmllbnRhdGlvbi5yb2xsKSxcbiAgICAnWVhaJyxcbiAgKTtcbiAgX3F1YXQuc2V0RnJvbUV1bGVyKF9ldWxlcik7XG5cbiAgY29uc3QgcG9zID0gZ2VvbWV0cnkuZ2V0QXR0cmlidXRlKCdwb3NpdGlvbicpO1xuICBjb25zdCBpbmRleCA9IGdlb21ldHJ5LmdldEluZGV4KCk7XG4gIGNvbnN0IHRyaUNvdW50ID0gaW5kZXggPyBpbmRleC5jb3VudCAvIDMgOiBwb3MuY291bnQgLyAzO1xuXG4gIC8vIEZpcnN0IHBhc3M6IGZpbmQgbWluWSBhbmQgYm91bmRpbmcgYm94IGFmdGVyIHJvdGF0aW9uXG4gIGxldCBtaW5YID0gSW5maW5pdHksIG1heFggPSAtSW5maW5pdHk7XG4gIGxldCBtaW5ZID0gSW5maW5pdHksIG1heFkgPSAtSW5maW5pdHk7XG4gIGxldCBtaW5aID0gSW5maW5pdHksIG1heFogPSAtSW5maW5pdHk7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgcG9zLmNvdW50OyBpKyspIHtcbiAgICBfdkEuZnJvbUJ1ZmZlckF0dHJpYnV0ZShwb3MsIGkpLmFwcGx5UXVhdGVybmlvbihfcXVhdCk7XG4gICAgaWYgKF92QS54IDwgbWluWCkgbWluWCA9IF92QS54O1xuICAgIGlmIChfdkEueCA+IG1heFgpIG1heFggPSBfdkEueDtcbiAgICBpZiAoX3ZBLnkgPCBtaW5ZKSBtaW5ZID0gX3ZBLnk7XG4gICAgaWYgKF92QS55ID4gbWF4WSkgbWF4WSA9IF92QS55O1xuICAgIGlmIChfdkEueiA8IG1pblopIG1pblogPSBfdkEuejtcbiAgICBpZiAoX3ZBLnogPiBtYXhaKSBtYXhaID0gX3ZBLno7XG4gIH1cblxuICBjb25zdCB5T2Zmc2V0ID0gLW1pblk7XG4gIGNvbnN0IHBhcnRIZWlnaHQgPSBNYXRoLm1heCgwLjEsIG1heFkgLSBtaW5ZKTtcbiAgbGV0IHRvdGFsQXJlYSA9IDA7XG4gIGxldCBzdGVlcEFyZWEgPSAwO1xuICBsZXQgbWF4T3ZlcmhhbmdEZWcgPSAwO1xuXG4gIC8vIEdyaWQtYnVja2V0IHN1cHBvcnQgcG9pbnRzIHNvIHBpbGxhcnMgYXJlIGV2ZW5seSBzcGFjZWRcbiAgY29uc3Qgc3VwcG9ydEdyaWQgPSBuZXcgTWFwPHN0cmluZywgVEhSRUUuVmVjdG9yMz4oKTtcbiAgY29uc3QgY2VsbCA9IDAuMjg7XG5cbiAgZm9yIChsZXQgdCA9IDA7IHQgPCB0cmlDb3VudDsgdCsrKSB7XG4gICAgY29uc3QgaTAgPSBpbmRleCA/IGluZGV4LmdldFgodCAqIDMpIDogdCAqIDM7XG4gICAgY29uc3QgaTEgPSBpbmRleCA/IGluZGV4LmdldFgodCAqIDMgKyAxKSA6IHQgKiAzICsgMTtcbiAgICBjb25zdCBpMiA9IGluZGV4ID8gaW5kZXguZ2V0WCh0ICogMyArIDIpIDogdCAqIDMgKyAyO1xuXG4gICAgX3ZBLmZyb21CdWZmZXJBdHRyaWJ1dGUocG9zLCBpMCkuYXBwbHlRdWF0ZXJuaW9uKF9xdWF0KTtcbiAgICBfdkIuZnJvbUJ1ZmZlckF0dHJpYnV0ZShwb3MsIGkxKS5hcHBseVF1YXRlcm5pb24oX3F1YXQpO1xuICAgIF92Qy5mcm9tQnVmZmVyQXR0cmlidXRlKHBvcywgaTIpLmFwcGx5UXVhdGVybmlvbihfcXVhdCk7XG5cbiAgICBfY2Iuc3ViVmVjdG9ycyhfdkMsIF92Qik7XG4gICAgX2FiLnN1YlZlY3RvcnMoX3ZBLCBfdkIpO1xuICAgIF9ub3JtYWwuY3Jvc3NWZWN0b3JzKF9jYiwgX2FiKTtcbiAgICBjb25zdCBhcmVhID0gX25vcm1hbC5sZW5ndGgoKSAqIDAuNTtcbiAgICBpZiAoYXJlYSA8IDFlLTYpIGNvbnRpbnVlO1xuICAgIF9ub3JtYWwubm9ybWFsaXplKCk7XG4gICAgdG90YWxBcmVhICs9IGFyZWE7XG5cbiAgICBfY2VudHJvaWQuY29weShfdkEpLmFkZChfdkIpLmFkZChfdkMpLm11bHRpcGx5U2NhbGFyKDEgLyAzKTtcbiAgICBjb25zdCBoZWlnaHRBYm92ZUJlZCA9IF9jZW50cm9pZC55ICsgeU9mZnNldDtcblxuICAgIC8vIElnbm9yZSBmYWNlcyByZXN0aW5nIGRpcmVjdGx5IG9uIHRoZSBidWlsZCBwbGF0ZSAoaGVpZ2h0IDwgMC4wOClcbiAgICBpZiAoaGVpZ2h0QWJvdmVCZWQgPiAwLjA5ICYmIF9ub3JtYWwueSA8IC0wLjA1KSB7XG4gICAgICAvLyBPdmVyaGFuZyBhbmdsZSBmcm9tIHZlcnRpY2FsOiAwIGRlZyA9IHZlcnRpY2FsIHdhbGwsIDQ1IGRlZyA9IDQ1IGRlZyBvdmVyaGFuZywgOTAgZGVnID0gaG9yaXpvbnRhbCBjZWlsaW5nXG4gICAgICBjb25zdCBvdmVyaGFuZ0RlZyA9IFRIUkVFLk1hdGhVdGlscy5yYWRUb0RlZyhcbiAgICAgICAgTWF0aC5hc2luKFRIUkVFLk1hdGhVdGlscy5jbGFtcCgtX25vcm1hbC55LCAwLCAxKSksXG4gICAgICApO1xuICAgICAgaWYgKG92ZXJoYW5nRGVnID4gbWF4T3ZlcmhhbmdEZWcgJiYgYXJlYSA+IDAuMDAwNSkge1xuICAgICAgICBtYXhPdmVyaGFuZ0RlZyA9IG92ZXJoYW5nRGVnO1xuICAgICAgfVxuICAgICAgaWYgKG92ZXJoYW5nRGVnID4gNDcpIHtcbiAgICAgICAgc3RlZXBBcmVhICs9IGFyZWE7XG4gICAgICAgIGNvbnN0IGd4ID0gTWF0aC5yb3VuZChfY2VudHJvaWQueCAvIGNlbGwpO1xuICAgICAgICBjb25zdCBneiA9IE1hdGgucm91bmQoX2NlbnRyb2lkLnogLyBjZWxsKTtcbiAgICAgICAgY29uc3Qga2V5ID0gYCR7Z3h9LCR7Z3p9YDtcbiAgICAgICAgY29uc3QgZXhpc3RpbmcgPSBzdXBwb3J0R3JpZC5nZXQoa2V5KTtcbiAgICAgICAgY29uc3QgcHQgPSBuZXcgVEhSRUUuVmVjdG9yMyhfY2VudHJvaWQueCwgaGVpZ2h0QWJvdmVCZWQsIF9jZW50cm9pZC56KTtcbiAgICAgICAgaWYgKCFleGlzdGluZyB8fCBwdC55IDwgZXhpc3RpbmcueSkge1xuICAgICAgICAgIHN1cHBvcnRHcmlkLnNldChrZXksIHB0KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB7XG4gICAgbWF4T3ZlcmhhbmdEZWc6IE1hdGgucm91bmQobWF4T3ZlcmhhbmdEZWcpLFxuICAgIG92ZXJoYW5nQXJlYVJhdGlvOiB0b3RhbEFyZWEgPiAwID8gc3RlZXBBcmVhIC8gdG90YWxBcmVhIDogMCxcbiAgICBzdXBwb3J0UG9pbnRzOiBBcnJheS5mcm9tKHN1cHBvcnRHcmlkLnZhbHVlcygpKSxcbiAgICBib3VuZGluZ1NpemU6IG5ldyBUSFJFRS5WZWN0b3IzKG1heFggLSBtaW5YLCBwYXJ0SGVpZ2h0LCBtYXhaIC0gbWluWiksXG4gIH07XG59XG5cbi8qKlxuICogQ29tcHV0ZXMgcmVhbC10aW1lIGFkZGl0aXZlLW1hbnVmYWN0dXJpbmcgbWV0cmljcyBmb3IgdGhlIEhVRCBhbmQgc3RyZXNzIHRlc3RzLlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZU1ldHJpY3MoXG4gIGNoYWxsZW5nZTogQ2hhbGxlbmdlU3BlYyxcbiAgc2V0dGluZ3M6IFByaW50U2V0dGluZ3MsXG4gIGFuYWx5c2lzOiBHZW9tZXRyeUFuYWx5c2lzLFxuKTogTGl2ZU1ldHJpY3Mge1xuICBjb25zdCB7IGluZmlsbFBhdHRlcm4sIGluZmlsbERlbnNpdHksIGF1dG9TdXBwb3J0cywgYnJpbUVuYWJsZWQgfSA9IHNldHRpbmdzO1xuXG4gIC8vIDEuIEFuaXNvdHJvcGljIExheWVyIEFsaWdubWVudDpcbiAgLy8gTGF5ZXJzIGFyZSBob3Jpem9udGFsIChub3JtYWwgPSBXb3JsZCBVcCAoMCwxLDApKS5cbiAgLy8gSWYgdGhlIHByaW1hcnkgdGVuc2lsZSBsb2FkIHZlY3RvciBpcyBwYXJhbGxlbCB0byB0aGUgaG9yaXpvbnRhbCBsYXllcnMgKGRvdChsb2FkV29ybGQsIFVQKSA9PSAwKSxcbiAgLy8gY29udGludW91cyBwb2x5bWVyIGZpYmVycyBjYXJyeSB0aGUgbG9hZCAtPiAxMDAlIGFsaWdubWVudCFcbiAgLy8gSWYgdGhlIGxvYWQgcHVsbHMgc3RyYWlnaHQgdXAgYWNyb3NzIGxheWVycyAofGRvdHwgPT0gMSksIHdlYWsgaW50ZXItbGF5ZXIgYm9uZHMgZmFpbCAtPiB+MzglIGFsaWdubWVudCFcbiAgX2V1bGVyLnNldChcbiAgICBUSFJFRS5NYXRoVXRpbHMuZGVnVG9SYWQoc2V0dGluZ3Mub3JpZW50YXRpb24ucGl0Y2gpLFxuICAgIFRIUkVFLk1hdGhVdGlscy5kZWdUb1JhZChzZXR0aW5ncy5vcmllbnRhdGlvbi55YXcpLFxuICAgIFRIUkVFLk1hdGhVdGlscy5kZWdUb1JhZChzZXR0aW5ncy5vcmllbnRhdGlvbi5yb2xsKSxcbiAgICAnWVhaJyxcbiAgKTtcbiAgX3F1YXQuc2V0RnJvbUV1bGVyKF9ldWxlcik7XG5cbiAgY29uc3QgbG9hZFdvcmxkID0gbmV3IFRIUkVFLlZlY3RvcjMoLi4uY2hhbGxlbmdlLmxvYWRBeGlzTG9jYWwpXG4gICAgLm5vcm1hbGl6ZSgpXG4gICAgLmFwcGx5UXVhdGVybmlvbihfcXVhdCk7XG4gIGNvbnN0IGNyb3NzTGF5ZXJDb21wb25lbnQgPSBNYXRoLmFicyhsb2FkV29ybGQueSk7IC8vIDAgPSBhbG9uZyBsYXllcnMgKGJlc3QpLCAxID0gYWNyb3NzIGxheWVycyAod29yc3QpXG4gIGNvbnN0IGxheWVyQWxpZ25tZW50U2NvcmUgPSBNYXRoLnJvdW5kKFxuICAgIFRIUkVFLk1hdGhVdGlscy5jbGFtcCgoMSAtIGNyb3NzTGF5ZXJDb21wb25lbnQgKiAwLjYyKSAqIDEwMCwgMzIsIDEwMCksXG4gICk7XG5cbiAgLy8gMi4gSW5maWxsIFN0cmVuZ3RoICYgRWZmaWNpZW5jeTpcbiAgLy8gRGltaW5pc2hpbmcgcmV0dXJucyBhYm92ZSA0MCUgZGVuc2l0eTsgcGF0dGVybiBtYXR0ZXJzIGZvciBtdWx0aS1heGlzIGxvYWRzXG4gIGNvbnN0IHBhdHRlcm5NdWx0aXBsaWVyID1cbiAgICBjaGFsbGVuZ2UudGVzdFR5cGUgPT09ICdtdWx0aWF4aXMnXG4gICAgICA/IGluZmlsbFBhdHRlcm4gPT09ICdneXJvaWQnXG4gICAgICAgID8gMS4wNlxuICAgICAgICA6IGluZmlsbFBhdHRlcm4gPT09ICdob25leWNvbWInXG4gICAgICAgICAgPyAxLjAzXG4gICAgICAgICAgOiAwLjgyXG4gICAgICA6IGluZmlsbFBhdHRlcm4gPT09ICdob25leWNvbWInXG4gICAgICAgID8gMS4wNFxuICAgICAgICA6IGluZmlsbFBhdHRlcm4gPT09ICdneXJvaWQnXG4gICAgICAgICAgPyAxLjAyXG4gICAgICAgICAgOiAwLjkwO1xuXG4gIGNvbnN0IGRlbnNpdHlDdXJ2ZSA9IDAuNTYgKyAwLjQ0ICogTWF0aC5wb3coaW5maWxsRGVuc2l0eSAvIDEwMCwgMC41Mik7XG4gIGNvbnN0IGluZmlsbFN0cmVuZ3RoU2NvcmUgPSBNYXRoLnJvdW5kKFxuICAgIFRIUkVFLk1hdGhVdGlscy5jbGFtcChkZW5zaXR5Q3VydmUgKiBwYXR0ZXJuTXVsdGlwbGllciAqIDEwMCwgNDAsIDEwMCksXG4gICk7XG5cbiAgLy8gMy4gT3Zlcmhhbmcgc3RydWN0dXJhbCBwZW5hbHR5IGlmIHVucHJpbnRlZCBzdGVlcCBvdmVyaGFuZ3MgZHJvb3Agd2l0aG91dCBzdXBwb3J0c1xuICBjb25zdCB1bnN1cHBvcnRlZFN0ZWVwID1cbiAgICAhYXV0b1N1cHBvcnRzICYmIGFuYWx5c2lzLm1heE92ZXJoYW5nRGVnID4gY2hhbGxlbmdlLm1heE92ZXJoYW5nV2l0aG91dFN1cHBvcnRzO1xuICBjb25zdCBvdmVyaGFuZ1BlbmFsdHkgPSB1bnN1cHBvcnRlZFN0ZWVwXG4gICAgPyBNYXRoLm1pbigzNCwgKGFuYWx5c2lzLm1heE92ZXJoYW5nRGVnIC0gNDUpICogMC43MiArIGFuYWx5c2lzLm92ZXJoYW5nQXJlYVJhdGlvICogODApXG4gICAgOiAwO1xuXG4gIC8vIDQuIENvbWJpbmVkIEVzdGltYXRlZCBMYXllciBTdHJlbmd0aFxuICBjb25zdCByYXdTdHJlbmd0aCA9XG4gICAgbGF5ZXJBbGlnbm1lbnRTY29yZSAqIDAuNjAgKyBpbmZpbGxTdHJlbmd0aFNjb3JlICogMC40MCAtIG92ZXJoYW5nUGVuYWx0eTtcbiAgY29uc3QgZXN0aW1hdGVkU3RyZW5ndGggPSBNYXRoLnJvdW5kKFRIUkVFLk1hdGhVdGlscy5jbGFtcChyYXdTdHJlbmd0aCwgMTgsIDk5KSk7XG5cbiAgLy8gNS4gVGhlcm1hbCBXYXJwaW5nIFJlc2lzdGFuY2UgKGNydWNpYWwgaW4gQ2hhbGxlbmdlIDMpOlxuICAvLyAtIFZlcnkgaGlnaCBpbmZpbGwgKD41NSUpIGluY3JlYXNlcyBpbnRlcm5hbCB0aGVybWFsIGNvbnRyYWN0aW9uL3Nocmlua2FnZSBzdHJlc3NcbiAgLy8gLSBWZXJ5IGxvdyBpbmZpbGwgKDwxNSUpIGxhY2tzIHdhbGwgc3RpZmZuZXNzXG4gIC8vIC0gSG9uZXljb21iIC8gR3lyb2lkIGRpc3RyaWJ1dGUgdGhlcm1hbCBzdHJlc3MgbXVjaCBiZXR0ZXIgdGhhbiBHcmlkXG4gIC8vIC0gQmVkIEFkaGVzaW9uIEJyaW0gZ2l2ZXMgYSBtYWpvciBhbmNob3IgYm9udXMgKCsyNClcbiAgLy8gLSBMYXJnZSB1bnN1cHBvcnRlZCBvdmVyaGFuZ3Mgd2FycCBiYWRseVxuICBjb25zdCBkZW5zaXR5VGhlcm1hbFNjb3JlID1cbiAgICBpbmZpbGxEZW5zaXR5ID49IDE1ICYmIGluZmlsbERlbnNpdHkgPD0gNDBcbiAgICAgID8gOTJcbiAgICAgIDogaW5maWxsRGVuc2l0eSA8IDE1XG4gICAgICAgID8gNzJcbiAgICAgICAgOiBNYXRoLm1heCg0NiwgOTIgLSAoaW5maWxsRGVuc2l0eSAtIDQwKSAqIDAuODUpO1xuICBjb25zdCBwYXR0ZXJuVGhlcm1hbEJvbnVzID1cbiAgICBpbmZpbGxQYXR0ZXJuID09PSAnZ3lyb2lkJyA/IDEwIDogaW5maWxsUGF0dGVybiA9PT0gJ2hvbmV5Y29tYicgPyA4IDogLTg7XG4gIGNvbnN0IGJyaW1Cb251cyA9IGJyaW1FbmFibGVkID8gMjIgOiAtMTI7XG4gIGNvbnN0IHN1cHBvcnRUaGVybWFsQm9udXMgPSBhdXRvU3VwcG9ydHNcbiAgICA/IDZcbiAgICA6IGFuYWx5c2lzLm1heE92ZXJoYW5nRGVnID4gNTJcbiAgICAgID8gLTE4XG4gICAgICA6IDQ7XG4gIGNvbnN0IHRoZXJtYWxSZXNpc3RhbmNlID0gTWF0aC5yb3VuZChcbiAgICBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoXG4gICAgICBkZW5zaXR5VGhlcm1hbFNjb3JlICogMC43OCArIHBhdHRlcm5UaGVybWFsQm9udXMgKyBicmltQm9udXMgKyBzdXBwb3J0VGhlcm1hbEJvbnVzLFxuICAgICAgMTUsXG4gICAgICA5OSxcbiAgICApLFxuICApO1xuXG4gIC8vIDYuIEZpbGFtZW50IE1hc3MgJiBQcmludCBUaW1lOlxuICBjb25zdCBpbmZpbGxNYXNzRmFjdG9yID1cbiAgICBpbmZpbGxQYXR0ZXJuID09PSAnaG9uZXljb21iJyA/IDEuMDUgOiBpbmZpbGxQYXR0ZXJuID09PSAnZ3lyb2lkJyA/IDEuMDggOiAwLjk2O1xuICBjb25zdCBpbmZpbGxNYXNzRyA9XG4gICAgY2hhbGxlbmdlLmJhc2VTaGVsbE1hc3NHICogMC43OCAqIChpbmZpbGxEZW5zaXR5IC8gMTAwKSAqIGluZmlsbE1hc3NGYWN0b3I7XG4gIGNvbnN0IHN1cHBvcnRNYXNzRyA9IGF1dG9TdXBwb3J0c1xuICAgID8gTWF0aC5tYXgoNC41LCBhbmFseXNpcy5zdXBwb3J0UG9pbnRzLmxlbmd0aCAqIDEuMTUgKyBhbmFseXNpcy5vdmVyaGFuZ0FyZWFSYXRpbyAqIDM0KVxuICAgIDogMDtcbiAgY29uc3QgYnJpbU1hc3NHID0gYnJpbUVuYWJsZWQgPyAyLjQgOiAwO1xuICBjb25zdCBmaWxhbWVudE1hc3NHID1cbiAgICBNYXRoLnJvdW5kKChjaGFsbGVuZ2UuYmFzZVNoZWxsTWFzc0cgKyBpbmZpbGxNYXNzRyArIHN1cHBvcnRNYXNzRyArIGJyaW1NYXNzRykgKiAxMCkgLyAxMDtcblxuICBjb25zdCBwYXR0ZXJuVGltZUZhY3RvciA9XG4gICAgaW5maWxsUGF0dGVybiA9PT0gJ2d5cm9pZCcgPyAxLjE2IDogaW5maWxsUGF0dGVybiA9PT0gJ2hvbmV5Y29tYicgPyAxLjEwIDogMC45NTtcbiAgY29uc3QgaGVpZ2h0VGltZUZhY3RvciA9IDAuODIgKyBhbmFseXNpcy5ib3VuZGluZ1NpemUueSAqIDAuMTY7XG4gIGNvbnN0IGluZmlsbFRpbWVNaW4gPVxuICAgIGNoYWxsZW5nZS5iYXNlUHJpbnRUaW1lTWluICogMC43MiAqIChpbmZpbGxEZW5zaXR5IC8gMTAwKSAqIHBhdHRlcm5UaW1lRmFjdG9yO1xuICBjb25zdCBzdXBwb3J0VGltZU1pbiA9IGF1dG9TdXBwb3J0cyA/IHN1cHBvcnRNYXNzRyAqIDIuMSA6IDA7XG4gIGNvbnN0IGJyaW1UaW1lTWluID0gYnJpbUVuYWJsZWQgPyA0IDogMDtcbiAgY29uc3QgcHJpbnRUaW1lTWluID0gTWF0aC5yb3VuZChcbiAgICAoY2hhbGxlbmdlLmJhc2VQcmludFRpbWVNaW4gKiBoZWlnaHRUaW1lRmFjdG9yKSArXG4gICAgICBpbmZpbGxUaW1lTWluICtcbiAgICAgIHN1cHBvcnRUaW1lTWluICtcbiAgICAgIGJyaW1UaW1lTWluLFxuICApO1xuXG4gIHJldHVybiB7XG4gICAgcHJpbnRUaW1lTWluLFxuICAgIGZpbGFtZW50TWFzc0csXG4gICAgbWF4T3ZlcmhhbmdEZWc6IGFuYWx5c2lzLm1heE92ZXJoYW5nRGVnLFxuICAgIG92ZXJoYW5nQXJlYVJhdGlvOiBhbmFseXNpcy5vdmVyaGFuZ0FyZWFSYXRpbyxcbiAgICBsYXllckFsaWdubWVudFNjb3JlLFxuICAgIGluZmlsbFN0cmVuZ3RoU2NvcmUsXG4gICAgZXN0aW1hdGVkU3RyZW5ndGgsXG4gICAgdGhlcm1hbFJlc2lzdGFuY2UsXG4gICAgc3VwcG9ydE1hc3NHOiBNYXRoLnJvdW5kKHN1cHBvcnRNYXNzRyAqIDEwKSAvIDEwLFxuICAgIGJyaW1NYXNzRyxcbiAgfTtcbn1cblxuLyoqXG4gKiBFdmFsdWF0ZXMgUGFzcy9GYWlsIGZvciB0aGUgYWN0aXZlIGNoYWxsZW5nZSB3aXRoIHBsYWluLWxhbmd1YWdlIGVkdWNhdGlvbmFsIHJlYXNvbnMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZUNoYWxsZW5nZShcbiAgY2hhbGxlbmdlOiBDaGFsbGVuZ2VTcGVjLFxuICBzZXR0aW5nczogUHJpbnRTZXR0aW5ncyxcbiAgbWV0cmljczogTGl2ZU1ldHJpY3MsXG4pOiBUZXN0T3V0Y29tZSB7XG4gIGNvbnN0IHJlYXNvbnM6IEFycmF5PHsgbGFiZWw6IHN0cmluZzsgb2s6IGJvb2xlYW47IGRldGFpbDogc3RyaW5nIH0+ID0gW107XG4gIGxldCBmYWlsdXJlTW9kZTogVGVzdE91dGNvbWVbJ2ZhaWx1cmVNb2RlJ10gPSAnbm9uZSc7XG5cbiAgY29uc3Qgb3ZlcmhhbmdPayA9XG4gICAgc2V0dGluZ3MuYXV0b1N1cHBvcnRzIHx8IG1ldHJpY3MubWF4T3ZlcmhhbmdEZWcgPD0gY2hhbGxlbmdlLm1heE92ZXJoYW5nV2l0aG91dFN1cHBvcnRzO1xuICBjb25zdCBtYXNzT2sgPSBtZXRyaWNzLmZpbGFtZW50TWFzc0cgPD0gY2hhbGxlbmdlLm1heE1hc3NCdWRnZXRHO1xuICBjb25zdCB0aW1lT2sgPSBtZXRyaWNzLnByaW50VGltZU1pbiA8PSBjaGFsbGVuZ2UubWF4VGltZUJ1ZGdldE1pbjtcbiAgY29uc3Qgc3RyZW5ndGhPayA9IG1ldHJpY3MuZXN0aW1hdGVkU3RyZW5ndGggPj0gY2hhbGxlbmdlLm1pblN0cmVuZ3RoUmVxdWlyZWQ7XG4gIGNvbnN0IHRoZXJtYWxPayA9XG4gICAgY2hhbGxlbmdlLnRlc3RUeXBlICE9PSAndGhlcm1hbCcgfHxcbiAgICBtZXRyaWNzLnRoZXJtYWxSZXNpc3RhbmNlID49IGNoYWxsZW5nZS5taW5UaGVybWFsUmVxdWlyZWQ7XG5cbiAgLy8gT3ZlcmhhbmcgcmVhc29uXG4gIGlmIChvdmVyaGFuZ09rKSB7XG4gICAgcmVhc29ucy5wdXNoKHtcbiAgICAgIGxhYmVsOiAnT3ZlcmhhbmcgR2VvbWV0cnknLFxuICAgICAgb2s6IHRydWUsXG4gICAgICBkZXRhaWw6IHNldHRpbmdzLmF1dG9TdXBwb3J0c1xuICAgICAgICA/IGBBdXRvLVN1cHBvcnRzIGhlbGQgdGhlICR7bWV0cmljcy5tYXhPdmVyaGFuZ0RlZ31cdTAwQjAgb3ZlcmhhbmcgY2xlYW5seS5gXG4gICAgICAgIDogYE1heCBvdmVyaGFuZyAoJHttZXRyaWNzLm1heE92ZXJoYW5nRGVnfVx1MDBCMCkgc3RheWVkIHdpdGhpbiB0aGUgc2FmZSA0NVx1MDBCMCBzZWxmLXN1cHBvcnRpbmcgYW5nbGUhYCxcbiAgICB9KTtcbiAgfSBlbHNlIHtcbiAgICBmYWlsdXJlTW9kZSA9ICdvdmVyaGFuZyc7XG4gICAgcmVhc29ucy5wdXNoKHtcbiAgICAgIGxhYmVsOiAnU3RlZXAgT3ZlcmhhbmcgRHJvb3AnLFxuICAgICAgb2s6IGZhbHNlLFxuICAgICAgZGV0YWlsOiBgVW5zdXBwb3J0ZWQgJHttZXRyaWNzLm1heE92ZXJoYW5nRGVnfVx1MDBCMCBvdmVyaGFuZyBkcm9vcGVkIGR1cmluZyBwcmludGluZyEgVGlsdCB0aGUgcGFydCAoZS5nLiA0NVx1MDBCMCBQaXRjaCkgb3IgZW5hYmxlIEF1dG8tU3VwcG9ydHMuYCxcbiAgICB9KTtcbiAgfVxuXG4gIC8vIExheWVyIGFsaWdubWVudCAvIHN0cmVuZ3RoIHJlYXNvblxuICBpZiAoc3RyZW5ndGhPaykge1xuICAgIHJlYXNvbnMucHVzaCh7XG4gICAgICBsYWJlbDogJ0FuaXNvdHJvcGljIExheWVyIFN0cmVuZ3RoJyxcbiAgICAgIG9rOiB0cnVlLFxuICAgICAgZGV0YWlsOiBgTGF5ZXIgYWxpZ25tZW50ICgke21ldHJpY3MubGF5ZXJBbGlnbm1lbnRTY29yZX0lKSAmICR7c2V0dGluZ3MuaW5maWxsRGVuc2l0eX0lICR7Y2FwaXRhbGl6ZShzZXR0aW5ncy5pbmZpbGxQYXR0ZXJuKX0gaW5maWxsIGhpdCAke21ldHJpY3MuZXN0aW1hdGVkU3RyZW5ndGh9JSBzdHJlbmd0aCAodGFyZ2V0ICR7Y2hhbGxlbmdlLm1pblN0cmVuZ3RoUmVxdWlyZWR9JSkuYCxcbiAgICB9KTtcbiAgfSBlbHNlIHtcbiAgICBpZiAobWV0cmljcy5sYXllckFsaWdubWVudFNjb3JlIDwgNzIpIHtcbiAgICAgIGZhaWx1cmVNb2RlID0gJ2RlbGFtaW5hdGlvbic7XG4gICAgICByZWFzb25zLnB1c2goe1xuICAgICAgICBsYWJlbDogJ0xheWVyIERlbGFtaW5hdGlvbiEnLFxuICAgICAgICBvazogZmFsc2UsXG4gICAgICAgIGRldGFpbDogYFBlYWsgdGVuc2lsZSBzdHJlc3MgcHVsbGVkIHJpZ2h0IGFjcm9zcyB0aGUgaG9yaXpvbnRhbCBsYXllciBsaW5lcyAoJHttZXRyaWNzLmxheWVyQWxpZ25tZW50U2NvcmV9JSBhbGlnbm1lbnQpLCBzbmFwcGluZyBsYXllcnMgYXBhcnQuIFJvdGF0ZSB0aGUgcGFydCBzbyBsYXllcnMgcnVuIGFsb25nIHRoZSBsb2FkIWAsXG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgZmFpbHVyZU1vZGUgPSBmYWlsdXJlTW9kZSA9PT0gJ25vbmUnID8gJ2luZmlsbCcgOiBmYWlsdXJlTW9kZTtcbiAgICAgIHJlYXNvbnMucHVzaCh7XG4gICAgICAgIGxhYmVsOiAnSW5zdWZmaWNpZW50IEluZmlsbCBTdHJlbmd0aCcsXG4gICAgICAgIG9rOiBmYWxzZSxcbiAgICAgICAgZGV0YWlsOiBgU3RyZW5ndGggcmVhY2hlZCAke21ldHJpY3MuZXN0aW1hdGVkU3RyZW5ndGh9JSAobmVlZGVkICR7Y2hhbGxlbmdlLm1pblN0cmVuZ3RoUmVxdWlyZWR9JSkuIFRyeSAyMCVcdTIwMTMzNSUgSG9uZXljb21iIG9yIEd5cm9pZCBpbmZpbGwgZm9yIG11bHRpLWRpcmVjdGlvbmFsIHN1cHBvcnQuYCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIC8vIFRoZXJtYWwgcmVhc29uIChDaGFsbGVuZ2UgMylcbiAgaWYgKGNoYWxsZW5nZS50ZXN0VHlwZSA9PT0gJ3RoZXJtYWwnKSB7XG4gICAgaWYgKHRoZXJtYWxPaykge1xuICAgICAgcmVhc29ucy5wdXNoKHtcbiAgICAgICAgbGFiZWw6ICdUaGVybWFsIFdhcnBpbmcgUmVzaXN0YW5jZScsXG4gICAgICAgIG9rOiB0cnVlLFxuICAgICAgICBkZXRhaWw6IGBQYXJ0IHN1cnZpdmVkIC0yMFx1MDBCMEMgdG8gKzg1XHUwMEIwQyBjeWNsaW5nIGF0ICR7bWV0cmljcy50aGVybWFsUmVzaXN0YW5jZX0lIHJlc2lzdGFuY2Ugd2l0aCBtaW5pbWFsIGNvcm5lciBjdXJsIWAsXG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgZmFpbHVyZU1vZGUgPSAnd2FycGluZyc7XG4gICAgICBjb25zdCB0aXAgPSAhc2V0dGluZ3MuYnJpbUVuYWJsZWRcbiAgICAgICAgPyAnRW5hYmxlIEJlZCBBZGhlc2lvbiBCcmltIHRvIGFuY2hvciB0aGUgY29ybmVycywgYW5kIGtlZXAgaW5maWxsIG5lYXIgMjAlXHUyMDEzMzUlIEhvbmV5Y29tYiBvciBHeXJvaWQuJ1xuICAgICAgICA6ICdIaWdoIGluZmlsbCBkZW5zaXR5IHNocmlua3MgaGFyZGVyIGR1cmluZyByYXBpZCBjb29saW5nXHUyMDE0bG93ZXIgaW5maWxsIHRvIDIwJVx1MjAxMzM1JSBIb25leWNvbWIgb3IgR3lyb2lkISc7XG4gICAgICByZWFzb25zLnB1c2goe1xuICAgICAgICBsYWJlbDogJ1RoZXJtYWwgQ29ybmVyIFdhcnBpbmchJyxcbiAgICAgICAgb2s6IGZhbHNlLFxuICAgICAgICBkZXRhaWw6IGBSYXBpZCB0ZW1wZXJhdHVyZSBzd2luZ3MgY3VybGVkIHRoZSBiYXNlIGNvcm5lcnMgKCR7bWV0cmljcy50aGVybWFsUmVzaXN0YW5jZX0lIHJlc2lzdGFuY2UsIHRhcmdldCAke2NoYWxsZW5nZS5taW5UaGVybWFsUmVxdWlyZWR9JSkuICR7dGlwfWAsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICAvLyBCdWRnZXQgcmVhc29uXG4gIGlmIChtYXNzT2sgJiYgdGltZU9rKSB7XG4gICAgcmVhc29ucy5wdXNoKHtcbiAgICAgIGxhYmVsOiAnRmlsYW1lbnQgJiBUaW1lIEJ1ZGdldCcsXG4gICAgICBvazogdHJ1ZSxcbiAgICAgIGRldGFpbDogYFVzZWQgJHttZXRyaWNzLmZpbGFtZW50TWFzc0d9ZyAobGltaXQgJHtjaGFsbGVuZ2UubWF4TWFzc0J1ZGdldEd9ZykgYW5kICR7Zm9ybWF0TWludXRlcyhtZXRyaWNzLnByaW50VGltZU1pbil9IChsaW1pdCAke2Zvcm1hdE1pbnV0ZXMoY2hhbGxlbmdlLm1heFRpbWVCdWRnZXRNaW4pfSkuYCxcbiAgICB9KTtcbiAgfSBlbHNlIHtcbiAgICBpZiAoZmFpbHVyZU1vZGUgPT09ICdub25lJykgZmFpbHVyZU1vZGUgPSAnYnVkZ2V0JztcbiAgICByZWFzb25zLnB1c2goe1xuICAgICAgbGFiZWw6ICdPdmVyIFByaW50IEJ1ZGdldCcsXG4gICAgICBvazogZmFsc2UsXG4gICAgICBkZXRhaWw6IGBFeGNlZWRlZCBidWRnZXQgKCR7bWV0cmljcy5maWxhbWVudE1hc3NHfWcgLyAke2NoYWxsZW5nZS5tYXhNYXNzQnVkZ2V0R31nIG1heCwgJHtmb3JtYXRNaW51dGVzKG1ldHJpY3MucHJpbnRUaW1lTWluKX0gLyAke2Zvcm1hdE1pbnV0ZXMoY2hhbGxlbmdlLm1heFRpbWVCdWRnZXRNaW4pfSBtYXgpLiBMb3dlciBpbmZpbGwgZGVuc2l0eSBvciBvcmllbnQgdG8gYXZvaWQgaGVhdnkgc3VwcG9ydHMhYCxcbiAgICB9KTtcbiAgfVxuXG4gIGNvbnN0IHBhc3NlZCA9IG92ZXJoYW5nT2sgJiYgbWFzc09rICYmIHRpbWVPayAmJiBzdHJlbmd0aE9rICYmIHRoZXJtYWxPaztcblxuICBsZXQgc3RhcnMgPSAwO1xuICBsZXQgc2NvcmVHYWluZWQgPSAwO1xuICBpZiAocGFzc2VkKSB7XG4gICAgY29uc3QgbWFzc01hcmdpbiA9IDEgLSBtZXRyaWNzLmZpbGFtZW50TWFzc0cgLyBjaGFsbGVuZ2UubWF4TWFzc0J1ZGdldEc7XG4gICAgY29uc3Qgc3RyZW5ndGhNYXJnaW4gPSAobWV0cmljcy5lc3RpbWF0ZWRTdHJlbmd0aCAtIGNoYWxsZW5nZS5taW5TdHJlbmd0aFJlcXVpcmVkKSAvIDI1O1xuICAgIGNvbnN0IGVmZmljaWVuY3kgPSBtYXNzTWFyZ2luICogMC41NSArIE1hdGgubWF4KDAsIHN0cmVuZ3RoTWFyZ2luKSAqIDAuNDU7XG4gICAgc3RhcnMgPSBlZmZpY2llbmN5ID49IDAuMjQgPyAzIDogZWZmaWNpZW5jeSA+PSAwLjEwID8gMiA6IDE7XG4gICAgc2NvcmVHYWluZWQgPSBNYXRoLnJvdW5kKDUwMCArIHN0YXJzICogMTUwICsgTWF0aC5tYXgoMCwgbWFzc01hcmdpbikgKiAzMDApO1xuICB9XG5cbiAgY29uc3QgaGVhZGxpbmUgPSBwYXNzZWRcbiAgICA/IHN0YXJzID09PSAzXG4gICAgICA/ICdPcHRpbWFsIEVuZ2luZWVyaW5nIFByaW50ISdcbiAgICAgIDogJ1N0cnVjdHVyYWwgVGVzdCBQYXNzZWQhJ1xuICAgIDogZmFpbHVyZU1vZGUgPT09ICdkZWxhbWluYXRpb24nXG4gICAgICA/ICdGYWlsZWQ6IExheWVyIERlbGFtaW5hdGlvbidcbiAgICAgIDogZmFpbHVyZU1vZGUgPT09ICd3YXJwaW5nJ1xuICAgICAgICA/ICdGYWlsZWQ6IFRoZXJtYWwgV2FycGluZydcbiAgICAgICAgOiBmYWlsdXJlTW9kZSA9PT0gJ292ZXJoYW5nJ1xuICAgICAgICAgID8gJ0ZhaWxlZDogU3RlZXAgT3ZlcmhhbmcgQ29sbGFwc2UnXG4gICAgICAgICAgOiBmYWlsdXJlTW9kZSA9PT0gJ2J1ZGdldCdcbiAgICAgICAgICAgID8gJ0ZhaWxlZDogT3ZlciBNYXRlcmlhbCBCdWRnZXQnXG4gICAgICAgICAgICA6ICdGYWlsZWQ6IFN0cnVjdHVyYWwgWWllbGQnO1xuXG4gIGNvbnN0IHN1bW1hcnkgPSBwYXNzZWRcbiAgICA/IGBZb3VyICR7Y2hhbGxlbmdlLnBhcnROYW1lfSBzdXJ2aXZlZCB0aGUgdGVzdCB3aXRoICR7bWV0cmljcy5lc3RpbWF0ZWRTdHJlbmd0aH0lIHN0cmVuZ3RoIHVzaW5nIG9ubHkgJHttZXRyaWNzLmZpbGFtZW50TWFzc0d9ZyBvZiBmaWxhbWVudC5gXG4gICAgOiAnUmV2aWV3IHRoZSBlbmdpbmVlcmluZyBkaWFnbm9zdGljcyBiZWxvdyBhbmQgYWRqdXN0IG9yaWVudGF0aW9uLCBpbmZpbGwsIG9yIHN1cHBvcnRzIGJlZm9yZSByZS10ZXN0aW5nLic7XG5cbiAgcmV0dXJuIHtcbiAgICBwYXNzZWQsXG4gICAgc3RhcnMsXG4gICAgc2NvcmVHYWluZWQsXG4gICAgaGVhZGxpbmUsXG4gICAgc3VtbWFyeSxcbiAgICByZWFzb25zLFxuICAgIGZhaWx1cmVNb2RlLFxuICAgIG1ldHJpY3NTbmFwc2hvdDogbWV0cmljcyxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdE1pbnV0ZXModG90YWxNaW46IG51bWJlcik6IHN0cmluZyB7XG4gIGNvbnN0IGggPSBNYXRoLmZsb29yKHRvdGFsTWluIC8gNjApO1xuICBjb25zdCBtID0gTWF0aC5yb3VuZCh0b3RhbE1pbiAlIDYwKTtcbiAgcmV0dXJuIGggPiAwID8gYCR7aH1oICR7bX1tYCA6IGAke219bWA7XG59XG5cbmZ1bmN0aW9uIGNhcGl0YWxpemUoczogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHMuY2hhckF0KDApLnRvVXBwZXJDYXNlKCkgKyBzLnNsaWNlKDEpO1xufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB0eXBlIHsgRWZmZWN0Q29tcG9zZXIgfSBmcm9tICd0aHJlZS9hZGRvbnMvcG9zdHByb2Nlc3NpbmcvRWZmZWN0Q29tcG9zZXIuanMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFdhcm11cE9wdGlvbnMge1xuICByZW5kZXJlcjogVEhSRUUuV2ViR0xSZW5kZXJlcjtcbiAgc2NlbmU6IFRIUkVFLlNjZW5lO1xuICBjYW1lcmE6IFRIUkVFLkNhbWVyYTtcbiAgY29tcG9zZXI/OiBFZmZlY3RDb21wb3NlcjtcbiAgZGVmZXJyZWRPYmplY3RzPzogVEhSRUUuT2JqZWN0M0RbXTtcbiAgdGV4dHVyZXM/OiBUSFJFRS5UZXh0dXJlW107XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiB3YXJtdXBTaGFkZXJzKHtcbiAgcmVuZGVyZXIsXG4gIHNjZW5lLFxuICBjYW1lcmEsXG4gIGNvbXBvc2VyLFxuICBkZWZlcnJlZE9iamVjdHMgPSBbXSxcbiAgdGV4dHVyZXMgPSBbXSxcbn06IFdhcm11cE9wdGlvbnMpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc2F2ZWRTdGF0ZTogQXJyYXk8e1xuICAgIG9iajogVEhSRUUuT2JqZWN0M0Q7XG4gICAgdmlzaWJsZTogYm9vbGVhbjtcbiAgICBmcnVzdHVtQ3VsbGVkOiBib29sZWFuO1xuICB9PiA9IFtdO1xuXG4gIGNvbnN0IGxpdmVWaXNpYmxlTGlnaHRzID0gbmV3IFNldDxUSFJFRS5MaWdodD4oKTtcbiAgc2NlbmUudHJhdmVyc2VWaXNpYmxlKChvYmopID0+IHtcbiAgICBpZiAob2JqIGluc3RhbmNlb2YgVEhSRUUuTGlnaHQpIGxpdmVWaXNpYmxlTGlnaHRzLmFkZChvYmopO1xuICB9KTtcblxuICBjb25zdCBzdGFnaW5nR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgc3RhZ2luZ0dyb3VwLm5hbWUgPSAnX1NoYWRlcldhcm11cFN0YWdpbmcnO1xuICBmb3IgKGNvbnN0IG9iaiBvZiBkZWZlcnJlZE9iamVjdHMpIHtcbiAgICBpZiAoIW9iai5wYXJlbnQpIHN0YWdpbmdHcm91cC5hZGQob2JqKTtcbiAgfVxuICBpZiAoc3RhZ2luZ0dyb3VwLmNoaWxkcmVuLmxlbmd0aCA+IDApIHNjZW5lLmFkZChzdGFnaW5nR3JvdXApO1xuXG4gIGNvbnN0IHByZXZUYXJnZXQgPSByZW5kZXJlci5nZXRSZW5kZXJUYXJnZXQoKTtcbiAgY29uc3QgdXNlc09mZnNjcmVlblBhc3MgPVxuICAgIGNvbXBvc2VyICE9PSB1bmRlZmluZWQgJiZcbiAgICBjb21wb3Nlci5wYXNzZXMuZmlsdGVyKChwYXNzKSA9PiBwYXNzLmVuYWJsZWQpLmxlbmd0aCA+IDE7XG5cbiAgdHJ5IHtcbiAgICBzY2VuZS50cmF2ZXJzZSgob2JqKSA9PiB7XG4gICAgICBpZiAob2JqIGluc3RhbmNlb2YgVEhSRUUuTGlnaHQpIHtcbiAgICAgICAgaWYgKG9iai52aXNpYmxlICYmICFsaXZlVmlzaWJsZUxpZ2h0cy5oYXMob2JqKSkge1xuICAgICAgICAgIHNhdmVkU3RhdGUucHVzaCh7XG4gICAgICAgICAgICBvYmosXG4gICAgICAgICAgICB2aXNpYmxlOiBvYmoudmlzaWJsZSxcbiAgICAgICAgICAgIGZydXN0dW1DdWxsZWQ6IG9iai5mcnVzdHVtQ3VsbGVkLFxuICAgICAgICAgIH0pO1xuICAgICAgICAgIG9iai52aXNpYmxlID0gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLkNhbWVyYSkgcmV0dXJuO1xuICAgICAgaWYgKCFvYmoudmlzaWJsZSB8fCBvYmouZnJ1c3R1bUN1bGxlZCkge1xuICAgICAgICBzYXZlZFN0YXRlLnB1c2goe1xuICAgICAgICAgIG9iaixcbiAgICAgICAgICB2aXNpYmxlOiBvYmoudmlzaWJsZSxcbiAgICAgICAgICBmcnVzdHVtQ3VsbGVkOiBvYmouZnJ1c3R1bUN1bGxlZCxcbiAgICAgICAgfSk7XG4gICAgICAgIG9iai52aXNpYmxlID0gdHJ1ZTtcbiAgICAgICAgb2JqLmZydXN0dW1DdWxsZWQgPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGZvciAoY29uc3QgdGV4IG9mIHRleHR1cmVzKSByZW5kZXJlci5pbml0VGV4dHVyZSh0ZXgpO1xuXG4gICAgaWYgKHVzZXNPZmZzY3JlZW5QYXNzICYmIGNvbXBvc2VyKSB7XG4gICAgICByZW5kZXJlci5zZXRSZW5kZXJUYXJnZXQoY29tcG9zZXIucmVhZEJ1ZmZlcik7XG4gICAgfVxuICAgIGF3YWl0IHJlbmRlcmVyLmNvbXBpbGVBc3luYyhzY2VuZSwgY2FtZXJhKTtcbiAgICBpZiAodXNlc09mZnNjcmVlblBhc3MpIHJlbmRlcmVyLnNldFJlbmRlclRhcmdldChwcmV2VGFyZ2V0KTtcblxuICAgIGlmIChjb21wb3NlcikgY29tcG9zZXIucmVuZGVyKCk7XG4gICAgZWxzZSByZW5kZXJlci5yZW5kZXIoc2NlbmUsIGNhbWVyYSk7XG5cbiAgICBhd2FpdCBuZXcgUHJvbWlzZTx2b2lkPigocmVzb2x2ZSkgPT4gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHJlc29sdmUoKSkpO1xuICB9IGZpbmFsbHkge1xuICAgIGlmICh1c2VzT2Zmc2NyZWVuUGFzcykgcmVuZGVyZXIuc2V0UmVuZGVyVGFyZ2V0KHByZXZUYXJnZXQpO1xuICAgIGZvciAoY29uc3QgZW50cnkgb2Ygc2F2ZWRTdGF0ZSkge1xuICAgICAgZW50cnkub2JqLnZpc2libGUgPSBlbnRyeS52aXNpYmxlO1xuICAgICAgZW50cnkub2JqLmZydXN0dW1DdWxsZWQgPSBlbnRyeS5mcnVzdHVtQ3VsbGVkO1xuICAgIH1cbiAgICBpZiAoc3RhZ2luZ0dyb3VwLnBhcmVudCkge1xuICAgICAgZm9yIChjb25zdCBjaGlsZCBvZiBbLi4uc3RhZ2luZ0dyb3VwLmNoaWxkcmVuXSkgc3RhZ2luZ0dyb3VwLnJlbW92ZShjaGlsZCk7XG4gICAgICBzY2VuZS5yZW1vdmUoc3RhZ2luZ0dyb3VwKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDSEFMTEVOR0VTLCBDT05DRVBUX0NBUkRTLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vY2hhbGxlbmdlcyc7XG5pbXBvcnQgeyBmb3JtYXRNaW51dGVzIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHtcbiAgQ2hhbGxlbmdlU3BlYyxcbiAgQ29uY2VwdENhcmQsXG4gIEdhbWVTY3JlZW4sXG4gIEluZmlsbFBhdHRlcm4sXG4gIExhYk1vZGUsXG4gIExpdmVNZXRyaWNzLFxuICBQZXJzaXN0ZWRQcm9ncmVzcyxcbiAgUHJpbnRTZXR0aW5ncyxcbiAgVGVzdE91dGNvbWUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJQWN0aW9ucyB7XG4gIG9uU3RhcnRMYWI6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0Q2hhbGxlbmdlOiAoaW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25VcGRhdGVTZXR0aW5nczogKHBhcnRpYWw6IFBhcnRpYWw8UHJpbnRTZXR0aW5ncz4pID0+IHZvaWQ7XG4gIG9uVG9nZ2xlU2xpY2U6ICgpID0+IHZvaWQ7XG4gIG9uU2NydWJTbGljZTogKHByb2dyZXNzOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlU2xpY2VQbGF5OiAoKSA9PiB2b2lkO1xuICBvblJ1blRlc3Q6ICgpID0+IHZvaWQ7XG4gIG9uUmV0cnk6ICgpID0+IHZvaWQ7XG4gIG9uTmV4dENoYWxsZW5nZTogKCkgPT4gdm9pZDtcbiAgb25Ta2lwVHV0b3JpYWw6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydFR1dG9yaWFsOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG4gIG9uRGlzbWlzc0NvbmNlcHQ6ICgpID0+IHZvaWQ7XG4gIG9uT3Blbkdsb3NzYXJ5OiAoKSA9PiB2b2lkO1xuICBvbkNsb3NlR2xvc3Nhcnk6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlWaWV3U3RhdGUge1xuICByZWFkeTogYm9vbGVhbjtcbiAgc2NyZWVuOiBHYW1lU2NyZWVuO1xuICBtb2RlOiBMYWJNb2RlO1xuICBzY29yZTogbnVtYmVyO1xuICBtdXRlZDogYm9vbGVhbjtcbiAgY2hhbGxlbmdlOiBDaGFsbGVuZ2VTcGVjO1xuICBzZXR0aW5nczogUHJpbnRTZXR0aW5ncztcbiAgbWV0cmljczogTGl2ZU1ldHJpY3M7XG4gIHByb2dyZXNzOiBQZXJzaXN0ZWRQcm9ncmVzcztcbiAgdHV0b3JpYWxBY3RpdmU6IGJvb2xlYW47XG4gIHR1dG9yaWFsU3RlcDogbnVtYmVyO1xuICBzbGljZVByb2dyZXNzOiBudW1iZXI7XG4gIHNsaWNlUGxheWluZzogYm9vbGVhbjtcbiAgYWN0aXZlQ29uY2VwdDogQ29uY2VwdENhcmQgfCBudWxsO1xuICBnbG9zc2FyeU9wZW46IGJvb2xlYW47XG4gIG91dGNvbWU6IFRlc3RPdXRjb21lIHwgbnVsbDtcbn1cblxuZXhwb3J0IGNsYXNzIFNsaWNlclVJIHtcbiAgcHJpdmF0ZSByZWFkb25seSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBhY3Rpb25zOiBVSUFjdGlvbnM7XG4gIHByaXZhdGUgbW9iaWxlRHJhd2VyT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIGlzQ29hcnNlUG9pbnRlciA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKHJvb3Q6IEhUTUxFbGVtZW50LCBhY3Rpb25zOiBVSUFjdGlvbnMpIHtcbiAgICB0aGlzLnJvb3QgPSByb290O1xuICAgIHRoaXMuYWN0aW9ucyA9IGFjdGlvbnM7XG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPz8gZmFsc2U7XG4gIH1cblxuICByZW5kZXIoc3RhdGU6IFVJVmlld1N0YXRlKTogdm9pZCB7XG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yZW5kZXJUaXRsZShzdGF0ZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgeyBjaGFsbGVuZ2UsIHNldHRpbmdzLCBtZXRyaWNzLCBtb2RlIH0gPSBzdGF0ZTtcbiAgICBjb25zdCBvdmVyaGFuZ1N0YXR1cyA9XG4gICAgICBtZXRyaWNzLm1heE92ZXJoYW5nRGVnIDw9IDQ1XG4gICAgICAgID8gJ2dvb2QnXG4gICAgICAgIDogc2V0dGluZ3MuYXV0b1N1cHBvcnRzXG4gICAgICAgICAgPyAnd2FybidcbiAgICAgICAgICA6ICdiYWQnO1xuICAgIGNvbnN0IG1hc3NTdGF0dXMgPVxuICAgICAgbWV0cmljcy5maWxhbWVudE1hc3NHIDw9IGNoYWxsZW5nZS5tYXhNYXNzQnVkZ2V0RyA/ICdnb29kJyA6ICdiYWQnO1xuICAgIGNvbnN0IHN0cmVuZ3RoU3RhdHVzID1cbiAgICAgIG1ldHJpY3MuZXN0aW1hdGVkU3RyZW5ndGggPj0gY2hhbGxlbmdlLm1pblN0cmVuZ3RoUmVxdWlyZWRcbiAgICAgICAgPyAnZ29vZCdcbiAgICAgICAgOiBtZXRyaWNzLmVzdGltYXRlZFN0cmVuZ3RoID49IGNoYWxsZW5nZS5taW5TdHJlbmd0aFJlcXVpcmVkIC0gMTJcbiAgICAgICAgICA/ICd3YXJuJ1xuICAgICAgICAgIDogJ2JhZCc7XG4gICAgY29uc3QgdGhlcm1hbFN0YXR1cyA9XG4gICAgICBtZXRyaWNzLnRoZXJtYWxSZXNpc3RhbmNlID49IGNoYWxsZW5nZS5taW5UaGVybWFsUmVxdWlyZWRcbiAgICAgICAgPyAnZ29vZCdcbiAgICAgICAgOiBtZXRyaWNzLnRoZXJtYWxSZXNpc3RhbmNlID49IGNoYWxsZW5nZS5taW5UaGVybWFsUmVxdWlyZWQgLSAxMlxuICAgICAgICAgID8gJ3dhcm4nXG4gICAgICAgICAgOiAnYmFkJztcblxuICAgIGNvbnN0IHRvdGFsTGF5ZXJzID0gNjA7XG4gICAgY29uc3QgY3VycmVudExheWVyID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzdGF0ZS5zbGljZVByb2dyZXNzICogdG90YWxMYXllcnMpKTtcblxuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLXNoZWxsXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtdG9wYmFyXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNoYWxsZW5nZS10YWJzIGludGVyYWN0aXZlXCIgcm9sZT1cInRhYmxpc3RcIiBhcmlhLWxhYmVsPVwiRW5naW5lZXJpbmcgQ2hhbGxlbmdlc1wiPlxuICAgICAgICAgICAgJHtDSEFMTEVOR0VTLm1hcCgoYykgPT4ge1xuICAgICAgICAgICAgICBjb25zdCBkb25lID0gc3RhdGUucHJvZ3Jlc3MuY29tcGxldGVkSWRzLmluY2x1ZGVzKGMuaWQpO1xuICAgICAgICAgICAgICBjb25zdCBhY3RpdmUgPSBjLmluZGV4ID09PSBjaGFsbGVuZ2UuaW5kZXg7XG4gICAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInRhYi1idG4gJHthY3RpdmUgPyAnYWN0aXZlJyA6ICcnfVwiIGRhdGEtYWN0aW9uPVwic2VsZWN0LWNoYWxsZW5nZVwiIGRhdGEtaW5kZXg9XCIke2MuaW5kZXh9XCI+XG4gICAgICAgICAgICAgICAgICA8c3Bhbj4ke2Muc2hvcnRUaXRsZX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAke2RvbmUgPyAnPHNwYW4gY2xhc3M9XCJ0YWItY2hlY2tcIj5cdTI3MTM8L3NwYW4+JyA6ICcnfVxuICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICBgO1xuICAgICAgICAgICAgfSkuam9pbignJyl9XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidG9wYmFyLXJpZ2h0IGludGVyYWN0aXZlXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2NvcmUtcGlsbFwiPlNDT1JFIDxzdHJvbmc+JHtzdGF0ZS5zY29yZX08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXNtIG1vYmlsZS1kcmF3ZXItYnRuICR7dGhpcy5tb2JpbGVEcmF3ZXJPcGVuID8gJ2J0bi1hY3RpdmUnIDogJyd9XCIgZGF0YS1hY3Rpb249XCJ0b2dnbGUtZHJhd2VyXCI+XG4gICAgICAgICAgICAgICR7dGhpcy5tb2JpbGVEcmF3ZXJPcGVuID8gJ0hpZGUgU2xpY2VyJyA6ICdTbGljZXIgUGFuZWwnfVxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zbVwiIGRhdGEtYWN0aW9uPVwib3Blbi1nbG9zc2FyeVwiIHRpdGxlPVwiT3BlbiBFbmdpbmVlcmluZyBGaWVsZCBHdWlkZVwiPkZpZWxkIEd1aWRlPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zbVwiIGRhdGEtYWN0aW9uPVwidG9nZ2xlLW11dGVcIiBhcmlhLWxhYmVsPVwiVG9nZ2xlIFNvdW5kXCI+XG4gICAgICAgICAgICAgICR7c3RhdGUubXV0ZWQgPyAnQXVkaW8gT2ZmJyA6ICdBdWRpbyBPbid9XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgJHt0aGlzLnJlbmRlclR1dG9yaWFsQmFubmVyKHN0YXRlKX1cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLW1pZGRsZVwiPlxuICAgICAgICAgIDxhc2lkZSBjbGFzcz1cInNsaWNlci1wYW5lbCBpbnRlcmFjdGl2ZSAke3RoaXMubW9iaWxlRHJhd2VyT3BlbiA/ICdtb2JpbGUtb3BlbicgOiAnJ31cIiBhcmlhLWxhYmVsPVwiU2xpY2VyIFNldHRpbmdzXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtc2VjdGlvblwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2VjdGlvbi1sYWJlbFwiPlxuICAgICAgICAgICAgICAgIDxzcGFuPlBhcnQgT3JpZW50YXRpb248L3NwYW4+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc21cIiBzdHlsZT1cIm1pbi1oZWlnaHQ6MjZweDtwYWRkaW5nOjJweCA4cHg7Zm9udC1zaXplOjExcHhcIiBkYXRhLWFjdGlvbj1cInJlc2V0LW9yaWVudFwiPlJlc2V0PC9idXR0b24+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicHJlc2V0LXJvd1wiPlxuICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXNtICR7c2V0dGluZ3Mub3JpZW50YXRpb24ucGl0Y2ggPT09IDAgJiYgc2V0dGluZ3Mub3JpZW50YXRpb24ucm9sbCA9PT0gMCA/ICdidG4tYWN0aXZlJyA6ICcnfVwiIGRhdGEtYWN0aW9uPVwicHJlc2V0LW9yaWVudFwiIGRhdGEtcGl0Y2g9XCIwXCIgZGF0YS1yb2xsPVwiMFwiPjBcdTAwQjA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zbSAke3NldHRpbmdzLm9yaWVudGF0aW9uLnBpdGNoID09PSA0NSA/ICdidG4tYWN0aXZlJyA6ICcnfVwiIGRhdGEtYWN0aW9uPVwicHJlc2V0LW9yaWVudFwiIGRhdGEtcGl0Y2g9XCI0NVwiIGRhdGEtcm9sbD1cIjBcIj40NVx1MDBCMCBUaWx0PC9idXR0b24+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc20gJHtzZXR0aW5ncy5vcmllbnRhdGlvbi5waXRjaCA9PT0gOTAgPyAnYnRuLWFjdGl2ZScgOiAnJ31cIiBkYXRhLWFjdGlvbj1cInByZXNldC1vcmllbnRcIiBkYXRhLXBpdGNoPVwiOTBcIiBkYXRhLXJvbGw9XCIwXCI+OTBcdTAwQjA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zbSAke3NldHRpbmdzLm9yaWVudGF0aW9uLnBpdGNoID09PSAxODAgPyAnYnRuLWFjdGl2ZScgOiAnJ31cIiBkYXRhLWFjdGlvbj1cInByZXNldC1vcmllbnRcIiBkYXRhLXBpdGNoPVwiMTgwXCIgZGF0YS1yb2xsPVwiMFwiPjE4MFx1MDBCMDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1yb3dcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWhlYWRcIj48c3Bhbj5QaXRjaCAoWCk8L3NwYW4+PHNwYW4gY2xhc3M9XCJzbGlkZXItdmFsXCI+JHtzZXR0aW5ncy5vcmllbnRhdGlvbi5waXRjaH1cdTAwQjA8L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICAgICAgPGlucHV0IHR5cGU9XCJyYW5nZVwiIG1pbj1cIi0xODBcIiBtYXg9XCIxODBcIiBzdGVwPVwiNVwiIHZhbHVlPVwiJHtzZXR0aW5ncy5vcmllbnRhdGlvbi5waXRjaH1cIiBkYXRhLXNsaWRlcj1cInBpdGNoXCIgLz5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItcm93XCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1oZWFkXCI+PHNwYW4+Um9sbCAoWik8L3NwYW4+PHNwYW4gY2xhc3M9XCJzbGlkZXItdmFsXCI+JHtzZXR0aW5ncy5vcmllbnRhdGlvbi5yb2xsfVx1MDBCMDwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgICAgICA8aW5wdXQgdHlwZT1cInJhbmdlXCIgbWluPVwiLTE4MFwiIG1heD1cIjE4MFwiIHN0ZXA9XCI1XCIgdmFsdWU9XCIke3NldHRpbmdzLm9yaWVudGF0aW9uLnJvbGx9XCIgZGF0YS1zbGlkZXI9XCJyb2xsXCIgLz5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItcm93XCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1oZWFkXCI+PHNwYW4+WWF3IChZKTwvc3Bhbj48c3BhbiBjbGFzcz1cInNsaWRlci12YWxcIj4ke3NldHRpbmdzLm9yaWVudGF0aW9uLnlhd31cdTAwQjA8L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICAgICAgPGlucHV0IHR5cGU9XCJyYW5nZVwiIG1pbj1cIi0xODBcIiBtYXg9XCIxODBcIiBzdGVwPVwiNVwiIHZhbHVlPVwiJHtzZXR0aW5ncy5vcmllbnRhdGlvbi55YXd9XCIgZGF0YS1zbGlkZXI9XCJ5YXdcIiAvPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtc2VjdGlvblwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2VjdGlvbi1sYWJlbFwiPlxuICAgICAgICAgICAgICAgIDxzcGFuPkluZmlsbCBQYXR0ZXJuICZhbXA7IERlbnNpdHk8L3NwYW4+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzbGlkZXItdmFsXCI+JHtzZXR0aW5ncy5pbmZpbGxEZW5zaXR5fSU8L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGF0dGVybi1ncmlkXCI+XG4gICAgICAgICAgICAgICAgJHsoWydob25leWNvbWInLCAnZ3lyb2lkJywgJ2dyaWQnXSBhcyBJbmZpbGxQYXR0ZXJuW10pLm1hcCgocGF0KSA9PiB7XG4gICAgICAgICAgICAgICAgICBjb25zdCBzdWIgPSBwYXQgPT09ICdob25leWNvbWInID8gJ0JhbGFuY2VkJyA6IHBhdCA9PT0gJ2d5cm9pZCcgPyAnM0QgV2F2ZScgOiAnRmFzdCc7XG4gICAgICAgICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicGF0dGVybi1idG4gJHtzZXR0aW5ncy5pbmZpbGxQYXR0ZXJuID09PSBwYXQgPyAnYWN0aXZlJyA6ICcnfVwiIGRhdGEtYWN0aW9uPVwic2V0LXBhdHRlcm5cIiBkYXRhLXBhdHRlcm49XCIke3BhdH1cIj5cbiAgICAgICAgICAgICAgICAgICAgICA8c3Bhbj4ke3BhdC5jaGFyQXQoMCkudG9VcHBlckNhc2UoKSArIHBhdC5zbGljZSgxKX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYXR0ZXJuLXN1YlwiPiR7c3VifTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgICAgICBgO1xuICAgICAgICAgICAgICAgIH0pLmpvaW4oJycpfVxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1yb3dcIj5cbiAgICAgICAgICAgICAgICA8aW5wdXQgdHlwZT1cInJhbmdlXCIgbWluPVwiMTBcIiBtYXg9XCIxMDBcIiBzdGVwPVwiNVwiIHZhbHVlPVwiJHtzZXR0aW5ncy5pbmZpbGxEZW5zaXR5fVwiIGRhdGEtc2xpZGVyPVwiZGVuc2l0eVwiIC8+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1oZWFkXCIgc3R5bGU9XCJmb250LXNpemU6MTFweDtjb2xvcjp2YXIoLS10ZXh0LWRpbSlcIj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuPjEwJSBMaWdodDwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuPjIwJSBCYWxhbmNlZDwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuPjEwMCUgU29saWQ8L3NwYW4+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1zZWN0aW9uXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzZWN0aW9uLWxhYmVsXCI+PHNwYW4+U2NhZmZvbGRzICZhbXA7IEFkaGVzaW9uPC9zcGFuPjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidG9nZ2xlLXJvd1wiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0b2dnbGUtbGFiZWxcIj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuPkF1dG8tU3VwcG9ydHM8L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRvZ2dsZS1zdWJcIj5Ib2xkcyAmZ3Q7NDVcdTAwQjAgb3ZlcmhhbmdzICgrbWFzcy90aW1lKTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zbSAke3NldHRpbmdzLmF1dG9TdXBwb3J0cyA/ICdidG4tYW1iZXInIDogJyd9XCIgZGF0YS1hY3Rpb249XCJ0b2dnbGUtc3VwcG9ydHNcIj5cbiAgICAgICAgICAgICAgICAgICR7c2V0dGluZ3MuYXV0b1N1cHBvcnRzID8gJ09OJyA6ICdPRkYnfVxuICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRvZ2dsZS1yb3cgJHtjaGFsbGVuZ2Uuc2hvd0JyaW1Db250cm9sID8gJ2hpZ2hsaWdodCcgOiAnJ31cIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidG9nZ2xlLWxhYmVsXCI+XG4gICAgICAgICAgICAgICAgICA8c3Bhbj5BZGhlc2lvbiBCcmltPC9zcGFuPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0b2dnbGUtc3ViXCI+QW5jaG9ycyBjb3JuZXJzIHZzIHRoZXJtYWwgd2FycDwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zbSAke3NldHRpbmdzLmJyaW1FbmFibGVkID8gJ2J0bi1lbWVyYWxkJyA6ICcnfVwiIGRhdGEtYWN0aW9uPVwidG9nZ2xlLWJyaW1cIj5cbiAgICAgICAgICAgICAgICAgICR7c2V0dGluZ3MuYnJpbUVuYWJsZWQgPyAnT04nIDogJ09GRid9XG4gICAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9hc2lkZT5cblxuICAgICAgICAgIDxhc2lkZSBjbGFzcz1cInRlbGVtZXRyeS1wYW5lbCBpbnRlcmFjdGl2ZVwiIGFyaWEtbGFiZWw9XCJMaXZlIFNsaWNlciBNZXRyaWNzXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2VjdGlvbi1sYWJlbFwiPjxzcGFuPiR7Y2hhbGxlbmdlLnBhcnROYW1lfTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtaXNzaW9uLWJyaWVmXCI+XG4gICAgICAgICAgICAgICR7Y2hhbGxlbmdlLmJyaWVmaW5nfVxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWlzc2lvbi1nb2FsXCI+R29hbDogJHtjaGFsbGVuZ2Uub2JqZWN0aXZlU3VtbWFyeX08L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1ncmlkXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtY2FyZCAke21hc3NTdGF0dXN9XCI+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZXRyaWMtbmFtZVwiPkZpbGFtZW50PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWV0cmljLXZhbHVlXCI+JHttZXRyaWNzLmZpbGFtZW50TWFzc0d9Zzwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1ldHJpYy1jYXBcIj5NYXggJHtjaGFsbGVuZ2UubWF4TWFzc0J1ZGdldEd9Zzwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtY2FyZCAke21ldHJpY3MucHJpbnRUaW1lTWluIDw9IGNoYWxsZW5nZS5tYXhUaW1lQnVkZ2V0TWluID8gJ2dvb2QnIDogJ2JhZCd9XCI+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZXRyaWMtbmFtZVwiPlByaW50IFRpbWU8L3NwYW4+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZXRyaWMtdmFsdWVcIj4ke2Zvcm1hdE1pbnV0ZXMobWV0cmljcy5wcmludFRpbWVNaW4pfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1ldHJpYy1jYXBcIj5NYXggJHtmb3JtYXRNaW51dGVzKGNoYWxsZW5nZS5tYXhUaW1lQnVkZ2V0TWluKX08L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWNhcmQgJHtvdmVyaGFuZ1N0YXR1c31cIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1ldHJpYy1uYW1lXCI+TWF4IE92ZXJoYW5nPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWV0cmljLXZhbHVlXCI+JHttZXRyaWNzLm1heE92ZXJoYW5nRGVnfVx1MDBCMDwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1ldHJpYy1jYXBcIj4ke3NldHRpbmdzLmF1dG9TdXBwb3J0cyA/ICdTdXBwb3J0ZWQnIDogJ1NhZmUgXHUyMjY0NDVcdTAwQjAnfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtY2FyZCAke2NoYWxsZW5nZS50ZXN0VHlwZSA9PT0gJ3RoZXJtYWwnID8gdGhlcm1hbFN0YXR1cyA6IHN0cmVuZ3RoU3RhdHVzfVwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWV0cmljLW5hbWVcIj4ke2NoYWxsZW5nZS50ZXN0VHlwZSA9PT0gJ3RoZXJtYWwnID8gJ1RoZXJtYWwgUmVzaXN0JyA6ICdMYXllciBTdHJlbmd0aCd9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWV0cmljLXZhbHVlXCI+JHtjaGFsbGVuZ2UudGVzdFR5cGUgPT09ICd0aGVybWFsJyA/IG1ldHJpY3MudGhlcm1hbFJlc2lzdGFuY2UgOiBtZXRyaWNzLmVzdGltYXRlZFN0cmVuZ3RofSU8L3NwYW4+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZXRyaWMtY2FwXCI+TmVlZCBcdTIyNjUke2NoYWxsZW5nZS50ZXN0VHlwZSA9PT0gJ3RoZXJtYWwnID8gY2hhbGxlbmdlLm1pblRoZXJtYWxSZXF1aXJlZCA6IGNoYWxsZW5nZS5taW5TdHJlbmd0aFJlcXVpcmVkfSU8L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9hc2lkZT5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ib3R0b21cIj5cbiAgICAgICAgICAke21vZGUgPT09ICd0ZXN0aW5nJ1xuICAgICAgICAgICAgPyBgPGRpdiBjbGFzcz1cInRlc3RpbmctcGlsbCBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgICAgICAgIDxzcGFuPiR7Y2hhbGxlbmdlLnRlc3RUeXBlID09PSAndGhlcm1hbCcgPyAnUnVubmluZyBUaGVybWFsIFN0cmVzcyBDaGFtYmVyICgtMjBcdTAwQjBDIFx1MjE5NCArODVcdTAwQjBDKS4uLicgOiAnQXBwbHlpbmcgU3RydWN0dXJhbCBMb2FkIFRlc3QuLi4nfTwvc3Bhbj5cbiAgICAgICAgICAgICAgIDwvZGl2PmBcbiAgICAgICAgICAgIDogYDxkaXYgY2xhc3M9XCJhY3Rpb24tZG9jayBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgICAgICAgICR7bW9kZSA9PT0gJ3NsaWNlJ1xuICAgICAgICAgICAgICAgICAgPyBgPGRpdiBjbGFzcz1cInNsaWNlLXNjcnViYmVyXCI+XG4gICAgICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc21cIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1zbGljZS1wbGF5XCI+JHtzdGF0ZS5zbGljZVBsYXlpbmcgPyAnUGF1c2UnIDogJ1BsYXknfTwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgICAgIDxpbnB1dCB0eXBlPVwicmFuZ2VcIiBtaW49XCI1XCIgbWF4PVwiMTAwXCIgc3RlcD1cIjFcIiB2YWx1ZT1cIiR7TWF0aC5yb3VuZChzdGF0ZS5zbGljZVByb2dyZXNzICogMTAwKX1cIiBkYXRhLXNsaWRlcj1cInNsaWNlXCIgLz5cbiAgICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInNsaWNlLWxhYmVsXCI+TCAke2N1cnJlbnRMYXllcn0vJHt0b3RhbExheWVyc308L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgIDwvZGl2PmBcbiAgICAgICAgICAgICAgICAgIDogJyd9XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biAke21vZGUgPT09ICdzbGljZScgPyAnYnRuLWFjdGl2ZScgOiAnJ31cIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1zbGljZVwiPlxuICAgICAgICAgICAgICAgICAgJHttb2RlID09PSAnc2xpY2UnID8gJ0V4aXQgU2xpY2UgUHJldmlldycgOiAnU2xpY2UgJiBQcmV2aWV3J31cbiAgICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgZGF0YS1hY3Rpb249XCJydW4tdGVzdFwiPlxuICAgICAgICAgICAgICAgICAgJHtjaGFsbGVuZ2UudGVzdEJ1dHRvbkxhYmVsfVxuICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICAgfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICAke3N0YXRlLmFjdGl2ZUNvbmNlcHQgPyB0aGlzLnJlbmRlckNvbmNlcHRNb2RhbChzdGF0ZS5hY3RpdmVDb25jZXB0KSA6ICcnfVxuICAgICAgJHtzdGF0ZS5nbG9zc2FyeU9wZW4gPyB0aGlzLnJlbmRlckdsb3NzYXJ5TW9kYWwoKSA6ICcnfVxuICAgICAgJHttb2RlID09PSAncmVzdWx0JyAmJiBzdGF0ZS5vdXRjb21lID8gdGhpcy5yZW5kZXJSZXN1bHRNb2RhbChzdGF0ZS5vdXRjb21lLCBjaGFsbGVuZ2UpIDogJyd9XG4gICAgYDtcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaXRsZShzdGF0ZTogVUlWaWV3U3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLW92ZXJsYXlcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWhlYWRlclwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1iYWRnZVwiPkFkZGl0aXZlIE1hbnVmYWN0dXJpbmcgU2ltdWxhdG9yPC9kaXY+XG4gICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPlNMSUNFUiBTVFJFTkdUSCBMQUI8L2gxPlxuICAgICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3ViXCI+XG4gICAgICAgICAgICBSb3RhdGUgM0QtcHJpbnRlZCBicmFja2V0cywgaW5zcGVjdCBnbG93aW5nIGxheWVyIHRvb2xwYXRocywgb3B0aW1pemUgSG9uZXljb21iICZhbXA7IEd5cm9pZCBpbmZpbGwsIGFuZCBzdXJ2aXZlIHN0cnVjdHVyYWwgJmFtcDsgdGhlcm1hbCBsb2FkIHRlc3RzLlxuICAgICAgICAgIDwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1mb290ZXJcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtaGlnaGxpZ2h0c1wiPlxuICAgICAgICAgICAgPHNwYW4+TGF5ZXIgQW5pc290cm9weTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuPjQ1XHUwMEIwIE92ZXJoYW5nczwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuPjIwJSBIb25leWNvbWIgSW5maWxsPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4+VGhlcm1hbCBDaGFtYmVyPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b25cbiAgICAgICAgICAgIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCJcbiAgICAgICAgICAgIHN0eWxlPVwid2lkdGg6MTAwJVwiXG4gICAgICAgICAgICBkYXRhLWFjdGlvbj1cInN0YXJ0LWxhYlwiXG4gICAgICAgICAgICBkYXRhLWdhdGU9XCIke3N0YXRlLnJlYWR5ID8gJ3JlYWR5JyA6ICdsb2FkaW5nJ31cIlxuICAgICAgICAgICAgJHtzdGF0ZS5yZWFkeSA/ICcnIDogJ2Rpc2FibGVkJ31cbiAgICAgICAgICA+XG4gICAgICAgICAgICAke3N0YXRlLnJlYWR5ID8gJ1N0YXJ0IEVuZ2luZWVyaW5nIExhYicgOiAnV2FybWluZyBVcCAzRCBTbGljZXIuLi4nfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclR1dG9yaWFsQmFubmVyKHN0YXRlOiBVSVZpZXdTdGF0ZSk6IHN0cmluZyB7XG4gICAgaWYgKFxuICAgICAgIXN0YXRlLnR1dG9yaWFsQWN0aXZlIHx8XG4gICAgICBzdGF0ZS5hY3RpdmVDb25jZXB0IHx8XG4gICAgICBzdGF0ZS5nbG9zc2FyeU9wZW4gfHxcbiAgICAgIHN0YXRlLm1vZGUgPT09ICdyZXN1bHQnIHx8XG4gICAgICBzdGF0ZS5tb2RlID09PSAndGVzdGluZydcbiAgICApIHtcbiAgICAgIHJldHVybiAnJztcbiAgICB9XG4gICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3N0YXRlLnR1dG9yaWFsU3RlcF07XG4gICAgaWYgKCFzdGVwKSByZXR1cm4gJyc7XG4gICAgY29uc3QgdGV4dCA9IHRoaXMuaXNDb2Fyc2VQb2ludGVyID8gc3RlcC5tb2JpbGVJbnN0cnVjdGlvbiA6IHN0ZXAuaW5zdHJ1Y3Rpb247XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ0dXRvcmlhbC1iYW5uZXIgaW50ZXJhY3RpdmVcIiByb2xlPVwic3RhdHVzXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0dXRvcmlhbC1oZWFkXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0dXRvcmlhbC10aXRsZVwiPiR7c3RlcC50aXRsZX08L3NwYW4+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc21cIiBzdHlsZT1cIm1pbi1oZWlnaHQ6MjZweDtwYWRkaW5nOjJweCA4cHg7Zm9udC1zaXplOjExcHhcIiBkYXRhLWFjdGlvbj1cInNraXAtdHV0b3JpYWxcIj5Ta2lwIEd1aWRlPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidHV0b3JpYWwtYm9keVwiPiR7dGV4dH08L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNvbmNlcHRNb2RhbChjYXJkOiBDb25jZXB0Q2FyZCk6IHN0cmluZyB7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC10YWdcIj5FTkdJTkVFUklORyBDT05DRVBUIFx1MjAyMiAke2NhcmQudGFnfTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtjYXJkLnRpdGxlfTwvaDI+XG4gICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC10ZXh0XCI+JHtjYXJkLmtpZFN1bW1hcnl9PC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC10aXBcIj48c3Ryb25nPlJlYWwtV29ybGQgQ29ubmVjdGlvbjo8L3N0cm9uZz4gJHtjYXJkLnJlYWxXb3JsZFRpcH08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwiZGlzbWlzcy1jb25jZXB0XCI+R290IEl0ITwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckdsb3NzYXJ5TW9kYWwoKTogc3RyaW5nIHtcbiAgICBjb25zdCBjYXJkcyA9IE9iamVjdC52YWx1ZXMoQ09OQ0VQVF9DQVJEUyk7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC10YWdcIj5LXHUyMDEzMTIgRU5HSU5FRVJJTkcgRklFTEQgR1VJREU8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPjNEIFByaW50aW5nICZhbXA7IFNsaWNlciBHbG9zc2FyeTwvaDI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWdyaWRcIj5cbiAgICAgICAgICAgICR7Y2FyZHNcbiAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAoYykgPT4gYFxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktZW50cnlcIj5cbiAgICAgICAgICAgICAgICA8aDQ+JHtjLnRpdGxlfTwvaDQ+XG4gICAgICAgICAgICAgICAgPHA+JHtjLmtpZFN1bW1hcnl9PC9wPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIGAsXG4gICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zbVwiIGRhdGEtYWN0aW9uPVwicmVzdGFydC10dXRvcmlhbFwiPlJlcGxheSBUdXRvcmlhbDwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwiY2xvc2UtZ2xvc3NhcnlcIj5CYWNrIHRvIFNsaWNlcjwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclJlc3VsdE1vZGFsKG91dGNvbWU6IFRlc3RPdXRjb21lLCBjaGFsbGVuZ2U6IENoYWxsZW5nZVNwZWMpOiBzdHJpbmcge1xuICAgIGNvbnN0IHN0YXJzU3RyID0gJ1x1MjYwNScucmVwZWF0KG91dGNvbWUuc3RhcnMpICsgJ1x1MjYwNicucmVwZWF0KDMgLSBvdXRjb21lLnN0YXJzKTtcbiAgICBjb25zdCBoYXNOZXh0ID0gY2hhbGxlbmdlLmluZGV4IDwgQ0hBTExFTkdFUy5sZW5ndGggLSAxO1xuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgJHtvdXRjb21lLnBhc3NlZCA/ICdwYXNzJyA6ICdmYWlsJ31cIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtdGFnXCI+JHtvdXRjb21lLnBhc3NlZCA/ICdURVNUIFBBU1NFRCcgOiAnVEVTVCBGQUlMRUQgXHUyMDE0IEFOQUxZWkUgJiBSRVRSWSd9PC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke291dGNvbWUuaGVhZGxpbmV9PC9oMj5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgb3V0Y29tZS5wYXNzZWRcbiAgICAgICAgICAgICAgPyBgPGRpdiBjbGFzcz1cInN0YXJzLXJvd1wiPjxzcGFuPiR7c3RhcnNTdHJ9PC9zcGFuPjxzcGFuIHN0eWxlPVwiZm9udC1zaXplOjE1cHg7Y29sb3I6IzM0ZDM5OTtmb250LWZhbWlseTonU3BhY2VNb25vJyxtb25vc3BhY2VcIj4rJHtvdXRjb21lLnNjb3JlR2FpbmVkfSBQVFM8L3NwYW4+PC9kaXY+YFxuICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgfVxuICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtdGV4dFwiPiR7b3V0Y29tZS5zdW1tYXJ5fTwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVhc29uLWxpc3RcIj5cbiAgICAgICAgICAgICR7b3V0Y29tZS5yZWFzb25zXG4gICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgKHIpID0+IGBcbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJlYXNvbi1pdGVtICR7ci5vayA/ICdvaycgOiAnYmFkJ31cIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVhc29uLWhlYWRcIj4ke3Iub2sgPyAnXHUyNzEzJyA6ICdcdTI3MTUnfSAke3IubGFiZWx9PC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdj4ke3IuZGV0YWlsfTwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIGAsXG4gICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuXCIgZGF0YS1hY3Rpb249XCJyZXRyeS10ZXN0XCI+QWRqdXN0ICZhbXA7IFJldHJ5PC9idXR0b24+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBvdXRjb21lLnBhc3NlZCAmJiBoYXNOZXh0XG4gICAgICAgICAgICAgICAgPyBgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwibmV4dC1jaGFsbGVuZ2VcIj5OZXh0IENoYWxsZW5nZSBcdTIxOTI8L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCdbZGF0YS1hY3Rpb25dJykuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgY29uc3QgYWN0ID0gZWwuZGF0YXNldC5hY3Rpb247XG4gICAgICAgIGlmIChhY3QgPT09ICdzdGFydC1sYWInKSB0aGlzLmFjdGlvbnMub25TdGFydExhYigpO1xuICAgICAgICBlbHNlIGlmIChhY3QgPT09ICdzZWxlY3QtY2hhbGxlbmdlJykge1xuICAgICAgICAgIHRoaXMubW9iaWxlRHJhd2VyT3BlbiA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMuYWN0aW9ucy5vblNlbGVjdENoYWxsZW5nZShOdW1iZXIoZWwuZGF0YXNldC5pbmRleCB8fCAwKSk7XG4gICAgICAgIH0gZWxzZSBpZiAoYWN0ID09PSAndG9nZ2xlLWRyYXdlcicpIHtcbiAgICAgICAgICB0aGlzLm1vYmlsZURyYXdlck9wZW4gPSAhdGhpcy5tb2JpbGVEcmF3ZXJPcGVuO1xuICAgICAgICAgIGVsLmNsYXNzTGlzdC50b2dnbGUoJ2J0bi1hY3RpdmUnLCB0aGlzLm1vYmlsZURyYXdlck9wZW4pO1xuICAgICAgICAgIGNvbnN0IHBhbmVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJy5zbGljZXItcGFuZWwnKTtcbiAgICAgICAgICBpZiAocGFuZWwpIHBhbmVsLmNsYXNzTGlzdC50b2dnbGUoJ21vYmlsZS1vcGVuJywgdGhpcy5tb2JpbGVEcmF3ZXJPcGVuKTtcbiAgICAgICAgICBlbC50ZXh0Q29udGVudCA9IHRoaXMubW9iaWxlRHJhd2VyT3BlbiA/ICdIaWRlIFNsaWNlcicgOiAnU2xpY2VyIFBhbmVsJztcbiAgICAgICAgfSBlbHNlIGlmIChhY3QgPT09ICdwcmVzZXQtb3JpZW50Jykge1xuICAgICAgICAgIGNvbnN0IHBpdGNoID0gTnVtYmVyKGVsLmRhdGFzZXQucGl0Y2ggfHwgMCk7XG4gICAgICAgICAgY29uc3Qgcm9sbCA9IE51bWJlcihlbC5kYXRhc2V0LnJvbGwgfHwgMCk7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uVXBkYXRlU2V0dGluZ3MoeyBvcmllbnRhdGlvbjogeyBwaXRjaCwgcm9sbCwgeWF3OiAwIH0gfSk7XG4gICAgICAgIH0gZWxzZSBpZiAoYWN0ID09PSAncmVzZXQtb3JpZW50Jykge1xuICAgICAgICAgIHRoaXMuYWN0aW9ucy5vblVwZGF0ZVNldHRpbmdzKHsgb3JpZW50YXRpb246IHsgcGl0Y2g6IDAsIHJvbGw6IDAsIHlhdzogMCB9IH0pO1xuICAgICAgICB9IGVsc2UgaWYgKGFjdCA9PT0gJ3NldC1wYXR0ZXJuJykge1xuICAgICAgICAgIGNvbnN0IHBhdHRlcm4gPSBlbC5kYXRhc2V0LnBhdHRlcm4gYXMgSW5maWxsUGF0dGVybjtcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25VcGRhdGVTZXR0aW5ncyh7IGluZmlsbFBhdHRlcm46IHBhdHRlcm4gfSk7XG4gICAgICAgIH0gZWxzZSBpZiAoYWN0ID09PSAndG9nZ2xlLXN1cHBvcnRzJykge1xuICAgICAgICAgIGNvbnN0IGlzT24gPSBlbC50ZXh0Q29udGVudD8udHJpbSgpID09PSAnT04nO1xuICAgICAgICAgIHRoaXMuYWN0aW9ucy5vblVwZGF0ZVNldHRpbmdzKHsgYXV0b1N1cHBvcnRzOiAhaXNPbiB9KTtcbiAgICAgICAgfSBlbHNlIGlmIChhY3QgPT09ICd0b2dnbGUtYnJpbScpIHtcbiAgICAgICAgICBjb25zdCBpc09uID0gZWwudGV4dENvbnRlbnQ/LnRyaW0oKSA9PT0gJ09OJztcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25VcGRhdGVTZXR0aW5ncyh7IGJyaW1FbmFibGVkOiAhaXNPbiB9KTtcbiAgICAgICAgfSBlbHNlIGlmIChhY3QgPT09ICd0b2dnbGUtc2xpY2UnKSB7XG4gICAgICAgICAgdGhpcy5tb2JpbGVEcmF3ZXJPcGVuID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uVG9nZ2xlU2xpY2UoKTtcbiAgICAgICAgfSBlbHNlIGlmIChhY3QgPT09ICd0b2dnbGUtc2xpY2UtcGxheScpIHtcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25Ub2dnbGVTbGljZVBsYXkoKTtcbiAgICAgICAgfSBlbHNlIGlmIChhY3QgPT09ICdydW4tdGVzdCcpIHtcbiAgICAgICAgICB0aGlzLm1vYmlsZURyYXdlck9wZW4gPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25SdW5UZXN0KCk7XG4gICAgICAgIH0gZWxzZSBpZiAoYWN0ID09PSAncmV0cnktdGVzdCcpIHtcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25SZXRyeSgpO1xuICAgICAgICB9IGVsc2UgaWYgKGFjdCA9PT0gJ25leHQtY2hhbGxlbmdlJykge1xuICAgICAgICAgIHRoaXMuYWN0aW9ucy5vbk5leHRDaGFsbGVuZ2UoKTtcbiAgICAgICAgfSBlbHNlIGlmIChhY3QgPT09ICdza2lwLXR1dG9yaWFsJykge1xuICAgICAgICAgIHRoaXMuYWN0aW9ucy5vblNraXBUdXRvcmlhbCgpO1xuICAgICAgICB9IGVsc2UgaWYgKGFjdCA9PT0gJ3Jlc3RhcnQtdHV0b3JpYWwnKSB7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uUmVzdGFydFR1dG9yaWFsKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoYWN0ID09PSAndG9nZ2xlLW11dGUnKSB7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgICB9IGVsc2UgaWYgKGFjdCA9PT0gJ2Rpc21pc3MtY29uY2VwdCcpIHtcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25EaXNtaXNzQ29uY2VwdCgpO1xuICAgICAgICB9IGVsc2UgaWYgKGFjdCA9PT0gJ29wZW4tZ2xvc3NhcnknKSB7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uT3Blbkdsb3NzYXJ5KCk7XG4gICAgICAgIH0gZWxzZSBpZiAoYWN0ID09PSAnY2xvc2UtZ2xvc3NhcnknKSB7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uQ2xvc2VHbG9zc2FyeSgpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxJbnB1dEVsZW1lbnQ+KCdbZGF0YS1zbGlkZXJdJykuZm9yRWFjaCgoaW5wdXQpID0+IHtcbiAgICAgIGlucHV0LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgICBjb25zdCBrZXkgPSBpbnB1dC5kYXRhc2V0LnNsaWRlcjtcbiAgICAgICAgY29uc3QgdmFsID0gTnVtYmVyKGlucHV0LnZhbHVlKTtcbiAgICAgICAgaWYgKGtleSA9PT0gJ3BpdGNoJyB8fCBrZXkgPT09ICdyb2xsJyB8fCBrZXkgPT09ICd5YXcnKSB7XG4gICAgICAgICAgY29uc3QgcGl0Y2hFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPEhUTUxJbnB1dEVsZW1lbnQ+KCdbZGF0YS1zbGlkZXI9XCJwaXRjaFwiXScpO1xuICAgICAgICAgIGNvbnN0IHJvbGxFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPEhUTUxJbnB1dEVsZW1lbnQ+KCdbZGF0YS1zbGlkZXI9XCJyb2xsXCJdJyk7XG4gICAgICAgICAgY29uc3QgeWF3RWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcjxIVE1MSW5wdXRFbGVtZW50PignW2RhdGEtc2xpZGVyPVwieWF3XCJdJyk7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uVXBkYXRlU2V0dGluZ3Moe1xuICAgICAgICAgICAgb3JpZW50YXRpb246IHtcbiAgICAgICAgICAgICAgcGl0Y2g6IE51bWJlcihwaXRjaEVsPy52YWx1ZSA/PyAwKSxcbiAgICAgICAgICAgICAgcm9sbDogTnVtYmVyKHJvbGxFbD8udmFsdWUgPz8gMCksXG4gICAgICAgICAgICAgIHlhdzogTnVtYmVyKHlhd0VsPy52YWx1ZSA/PyAwKSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSk7XG4gICAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnZGVuc2l0eScpIHtcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25VcGRhdGVTZXR0aW5ncyh7IGluZmlsbERlbnNpdHk6IHZhbCB9KTtcbiAgICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdzbGljZScpIHtcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25TY3J1YlNsaWNlKHZhbCAvIDEwMCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiO0FBQUEsWUFBWUEsWUFBVzs7O0FDNER2QixJQUFNLDBCQUEwQjtBQUdoQyxJQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxTQUFTLGdCQUE4QztBQUNyRCxTQUFRLFdBQStDO0FBQ3pEO0FBRUEsU0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixNQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxXQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxFQUMzRDtBQUNBLFNBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFFBQUksVUFBVTtBQUNkLFVBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsVUFBSSxRQUFTO0FBQ2IsZ0JBQVU7QUFDVix1QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGNBQVE7QUFBQSxRQUNOO0FBQUEsTUFDRjtBQUNBLGFBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsWUFBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxNQUNDLENBQUMsVUFBVTtBQUNULHFCQUFhLEtBQUs7QUFDbEIsWUFBSSxDQUFDLFNBQVM7QUFDWixvQkFBVTtBQUNWLGtCQUFRLEtBQUs7QUFBQSxRQUNmO0FBQUEsTUFDRjtBQUFBLE1BQ0EsQ0FBQyxRQUFRO0FBQ1AscUJBQWEsS0FBSztBQUNsQixZQUFJLENBQUMsU0FBUztBQUNaLG9CQUFVO0FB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RUFBRTtBQUMxRCxlQUFXLE1BQU0sZUFBZTtBQUNoQyxlQUFXLE1BQU0saUJBQWlCO0FBQ2xDLGVBQVcsTUFBTSxnQkFBZ0IsUUFBUSxpQkFBaUI7QUFDMUQsZUFBVyxNQUFNLFdBQVcsY0FBYyxRQUFRO0FBQ2xELGVBQVcsTUFBTSxVQUFVLEVBQUUsR0FBRyxRQUFRO0FBQ3hDLGVBQVcsTUFBTSxjQUFjO0FBQUEsRUFDakM7QUFFQSxTQUFPLE9BQU87QUFHZCxXQUFTO0FBR1QsUUFBTSxRQUFRLElBQUksQ0FBQyxjQUFjLENBQUMsR0FBRyxNQUFNLEtBQUssQ0FBQyxDQUFDO0FBQ2xELFFBQU0sUUFBUSxPQUFPO0FBRXJCLFVBQVE7QUFDUixXQUFTO0FBR1QsU0FBTyxpQkFBaUIsV0FBVyxDQUFDLE1BQU07QUFDeEMsUUFBSSxXQUFXLGFBQWEsT0FBUTtBQUNwQyxRQUFJLEVBQUUsUUFBUSxVQUFVO0FBQ3RCLFVBQUksaUJBQWlCLGNBQWM7QUFDakMsd0JBQWdCO0FBQ2hCLHVCQUFlO0FBQ2YsaUJBQVM7QUFBQSxNQUNYLFdBQVcsU0FBUyxTQUFTO0FBQzNCLHdCQUFnQixLQUFLO0FBQUEsTUFDdkI7QUFBQSxJQUNGO0FBQUEsRUFDRixDQUFDO0FBR0QsUUFBTSxXQUFXLE1BQU07QUFDckIsWUFBUSxPQUFPLE9BQU8sWUFBWSxPQUFPLFdBQVc7QUFBQSxFQUN0RDtBQUNBLFNBQU8saUJBQWlCLFVBQVUsUUFBUTtBQUcxQyxRQUFNLFFBQVEsSUFBVSxhQUFNO0FBQzlCLE1BQUkscUJBQXFCO0FBRXpCLFdBQVMsUUFBUSxLQUFtQjtBQUNsQywwQkFBc0IsT0FBTztBQUM3QixVQUFNLE9BQU8sR0FBRztBQUNoQixVQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sU0FBUyxHQUFHLElBQUk7QUFDMUMsUUFBSSxDQUFDLFFBQVE7QUFDWCxZQUFNLGVBQWUsUUFBUSxLQUFLLElBQUksVUFBVSxXQUFXLE9BQU87QUFDbEUsVUFBSSxjQUFjO0FBQ2hCLG1CQUFXO0FBQUEsTUFDYjtBQUVBLFVBQUksU0FBUyxXQUFXLFFBQVEsbUJBQW1CLEtBQUssTUFBTSxxQkFBcUIsS0FBSztBQUN0Riw2QkFBcUI7QUFDckIsY0FBTSxRQUFRLE9BQU8sY0FBYyxjQUFjO0FBQ2pELGNBQU0sUUFBUSxPQUFPLGNBQWdDLHVCQUF1QjtBQUM1RSxjQUFNLElBQUksUUFBUSxpQkFBaUI7QUFDbkMsWUFBSSxNQUFPLE9BQU0sY0FBYyxLQUFLLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxJQUFJLEVBQUUsQ0FBQyxDQUFDO0FBQ25FLFlBQUksTUFBTyxPQUFNLFFBQVEsT0FBTyxLQUFLLE1BQU0sSUFBSSxHQUFHLENBQUM7QUFDbkQsbUJBQVcsTUFBTSxnQkFBZ0I7QUFBQSxNQUNuQztBQUFBLElBQ0Y7QUFDQSxZQUFRLE9BQU87QUFBQSxFQUNqQjtBQUVBLHdCQUFzQixPQUFPO0FBQy9CO0FBRUEsS0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJUSFJFRSIsICJUSFJFRSIsICJUSFJFRSIsICJUSFJFRSJdCn0K
