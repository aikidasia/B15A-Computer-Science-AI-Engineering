// src/main.ts
import * as THREE3 from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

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
function mirrorAutoSaveToLocalStorage(data, options) {
  if (data === void 0 || data === null) return;
  if (options.key) {
    writeLocalStorage(options.key, data);
  } else if (typeof data === "object" && !Array.isArray(data)) {
    for (const [k, v] of Object.entries(data)) {
      if (v !== void 0) writeLocalStorage(k, v);
    }
  }
}
async function persistAutoSaveResult(data, options) {
  if (data === void 0 || data === null) return;
  if (options.key) {
    await saveState(options.key, data);
  } else if (typeof data === "object" && !Array.isArray(data)) {
    await Promise.all(
      Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
    );
  }
}
function registerAutoSave(callback, options = {}) {
  const storage = getPillowfort()?.storage;
  if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
    return storage.onAutoSave(async (reason) => {
      const data = await callback(reason);
      if (timedOutStorages.has(storage)) {
        await persistAutoSaveResult(data, options);
        return void 0;
      }
      mirrorAutoSaveToLocalStorage(data, options);
      return data;
    }, options);
  }
  let disposed = false;
  const run = async (reason) => {
    if (disposed) return;
    try {
      const data = await callback(reason);
      await persistAutoSaveResult(data, options);
    } catch (error) {
      console.error("[web-kit] auto-save:", error);
    }
  };
  const abort = new AbortController();
  const listenerOpts = { signal: abort.signal };
  const doc = globalThis.document;
  const win = globalThis.window;
  doc?.addEventListener(
    "visibilitychange",
    () => {
      if (doc?.visibilityState === "hidden") void run("visibilitychange");
    },
    listenerOpts
  );
  win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
  const rawInterval = options.intervalMs ?? 1e4;
  let timer = null;
  if (Number.isFinite(rawInterval) && rawInterval > 0) {
    const clampedMs = Math.max(1e3, rawInterval);
    timer = setInterval(() => void run("interval"), clampedMs);
  }
  return () => {
    disposed = true;
    abort.abort();
    if (timer !== null) clearInterval(timer);
  };
}

// src/education.ts
var STAGE_ORDER = ["projection", "zbuffer", "normals", "raytracing"];
var TUTORIAL_STEPS = [
  {
    kicker: "TUTORIAL 1 OF 3 // YOUR GRAPHICS LAB",
    title: "Welcome, Pipeline Artist!",
    body: "Every 3D video game or animated movie turns math into pictures 60 times every second. Your job is to inspect the live 3D studio on the right, spot visual glitches, and tune each graphics stage using the 2D Inspector on the left.",
    vocab: "<strong>Graphics Pipeline:</strong> The assembly line inside your computer\u2019s GPU (Graphics Processing Unit) that turns 3D shapes into glowing 2D pixels on your screen.",
    realWorld: "Real-World Connection: Game studios, Pixar-style animation teams, and VR engineers debug these exact same stages every day.",
    cta: "Next: Controls \u2192"
  },
  {
    kicker: "TUTORIAL 2 OF 3 // INSPECT & WIREFRAME",
    title: "Look Inside the 3D Mesh",
    body: "Drag anywhere in the 3D viewport to orbit the camera around the studio pedestal, and pinch or scroll to zoom. Click <strong>Wireframe</strong> (or press <strong>W</strong>) anytime to strip away solid paint and see the raw triangles underneath!",
    vocab: "<strong>Wireframe:</strong> An X-ray skeleton view showing only the straight edges connecting 3D corner points (vertices) into triangles.",
    realWorld: "Real-World Connection: 3D artists toggle Wireframe constantly to check if a character or building has stretched or missing triangles.",
    cta: "Next: Fixing Glitches \u2192"
  },
  {
    kicker: "TUTORIAL 3 OF 3 // VERIFY CLEAN FRAMES",
    title: "Fix Glitches & Render at 60 FPS",
    body: "Each stage has a live checklist in the left Inspector. Amber badges mean a glitch is still active; Emerald badges mean that check is clean. When every check turns Emerald, press <strong>Verify Pipeline &amp; Render Clean Frame</strong> to clear the stage!",
    vocab: "<strong>60 FPS (Frames Per Second):</strong> The computer draws 60 complete images every second\u2014about 16.6 milliseconds per frame\u2014so motion feels butter-smooth.",
    realWorld: "Real-World Connection: Fast frame times keep games responsive and prevent motion sickness in 3D simulations.",
    cta: "Start Stage 1 \u2192"
  }
];
var STAGE_BRIEFINGS = {
  projection: {
    id: "projection",
    shortName: "1. Projection",
    tag: "STAGE 01 // VERTEX PROJECTION",
    title: "3D Projection & Wireframe",
    goal: "Fix the distorted camera lens, skewed triangles, and near-plane clipping so the voxel spire projects cleanly onto the 2D screen.",
    modalTitle: "Stage 1: 3D Projection & Wireframe",
    modalBody: "Your computer screen is flat (2D), so the GPU must project 3D corner points (vertices) through a virtual camera lens onto the flat viewport. Right now the lens is stretched like a fish-eye, the mesh is skewed, and the camera\u2019s Near Clip plane is slicing off the front of the tower!",
    vocabHtml: "<strong>Vertex Projection:</strong> Math that maps a 3D point (X, Y, Z) onto a flat 2D screen. <strong>Field of View (FOV):</strong> How wide the camera lens sees. <strong>Near Clip Plane:</strong> The closest distance the camera will draw before cutting objects off.",
    realWorld: "Real-World Connection: Camera FOV and projection matrices are used in every 3D game engine, flight simulator, and architectural walkthrough."
  },
  zbuffer: {
    id: "zbuffer",
    shortName: "2. Z-Buffer",
    tag: "STAGE 02 // Z-BUFFER & DEPTH",
    title: "Z-Buffer & Depth Sorting",
    goal: "Eliminate Z-fighting flicker by giving each overlapping emblem layer clean depth separation and 24-bit Z-buffer precision.",
    modalTitle: "Stage 2: Z-Buffer & Depth Sorting",
    modalBody: "Oh no\u2014the three emblem plates on our studio monument are flickering wildly! Because all three plates sit at nearly the exact same distance from the camera, the GPU cannot tell which triangle is in front. This glitch is called Z-fighting.",
    vocabHtml: "<strong>Z-Buffer (Depth Buffer):</strong> A hidden memory grid that records how far away every pixel is from the camera so closer objects cleanly cover farther ones. <strong>Z-Fighting:</strong> Flickering stripes caused when two surfaces tie for the same depth.",
    realWorld: "Real-World Connection: Whenever you see flickering posters or roads in a 3D game, you are witnessing Z-fighting\u2014fixed by separating layers or upgrading to a 24-bit depth buffer."
  },
  normals: {
    id: "normals",
    shortName: "3. Normals",
    tag: "STAGE 03 // SURFACE NORMALS",
    title: "Surface Normals & Shading",
    goal: "Click the dark, inside-out crystal faces (or use the face buttons) to flip their inverted surface normals outward toward the light.",
    modalTitle: "Stage 3: Surface Normals & Shading",
    modalBody: "Half of our voxel crystal looks pitch-dark and inside-out! That happens when a triangle\u2019s Surface Normal arrow points inward instead of outward. The shader compares the normal arrow against the light direction\u2014when it points the wrong way, the face receives zero light.",
    vocabHtml: "<strong>Surface Normal:</strong> An invisible arrow sticking straight out (90\xB0) from a flat triangle to tell the lighting shader which way the surface faces. <strong>Dot Product (N \xB7 L):</strong> Measures how directly a normal arrow faces the light.",
    realWorld: "Real-World Connection: 3D modelers check and recalculate normals in Blender and Maya so characters and buildings shade smoothly instead of turning black."
  },
  raytracing: {
    id: "raytracing",
    shortName: "4. Ray Tracing",
    tag: "STAGE 04 // RAY TRACING",
    title: "Single-Bounce Ray Tracing",
    goal: "Aim the studio light beam and two mirror panels so the reflected ray hits the Crystal Core, then soften the shadow radius.",
    modalTitle: "Stage 4: Ray Tracing & Reflections",
    modalBody: "Time for the finale! Instead of faking reflections, Ray Tracing shoots mathematical light rays through the 3D scene and bounces them off glossy mirrors using the law of reflection (angle in equals angle out). Tune the emitter, mirrors, and area-light softness to illuminate the Crystal Core!",
    vocabHtml: "<strong>Ray Tracing:</strong> Simulating real light beams traveling and bouncing off reflective surfaces for crisp reflections and realistic shadows. <strong>Soft Shadow:</strong> A smooth, feathered shadow edge created by a wide studio light source instead of a tiny pinprick bulb.",
    realWorld: "Real-World Connection: Modern GPUs use hardware ray tracing to create lifelike reflections in water, glass, car paint, and animated films."
  }
};
var GLOSSARY_ENTRIES = [
  {
    term: "Vertex Projection",
    plain: "Turning 3D corner points (X, Y, Z) into flat 2D pixel positions (X, Y) so a 3D world fits on your flat screen."
  },
  {
    term: "Wireframe",
    plain: "An X-ray view showing only the triangle edges of a 3D model without solid paint or lighting."
  },
  {
    term: "Field of View (FOV)",
    plain: "How wide the virtual camera lens sees, measured in degrees. Too wide stretches edges; 45\xB0\u201355\xB0 looks natural."
  },
  {
    term: "Z-Buffer (Depth Buffer)",
    plain: "A hidden depth map storing how far each pixel is from the camera so closer surfaces hide farther ones."
  },
  {
    term: "Z-Fighting",
    plain: "Flickering stripes that happen when two 3D surfaces sit at the exact same depth and fight over which pixel wins."
  },
  {
    term: "Surface Normal",
    plain: "An invisible arrow sticking straight out of a triangle at 90\xB0. Lighting shaders use it to compute brightness."
  },
  {
    term: "Albedo / Texture",
    plain: "The base color or wrapped 2D image pattern painted onto a 3D surface before lighting and shadows are added."
  },
  {
    term: "Ray Tracing",
    plain: "Tracing simulated rays of light as they bounce off mirrors and glossy objects to render accurate reflections and shadows."
  },
  {
    term: "Soft Shadow",
    plain: "A shadow with a gently blurred edge produced by a wider light source, making scenes look natural and realistic."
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
var StudioAudio = class {
  audio;
  loaded = false;
  bgmStarted = false;
  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: "shader_pipeline_studio_muted",
      defaultSfxMinGapMs: 45
    });
  }
  async init() {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: "assets/audio/studio_bgm.mp3",
      click: "assets/audio/sfx_click.wav",
      toggle: "assets/audio/sfx_toggle.wav",
      flip: "assets/audio/sfx_flip.wav",
      ray: "assets/audio/sfx_ray_ping.wav",
      error: "assets/audio/sfx_error.wav",
      tick: "assets/audio/sfx_tick.wav",
      fanfare: "assets/audio/sfx_fanfare.wav"
    });
  }
  unlockAndStartBgm() {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }
  play(key, opts) {
    this.audio.unlock();
    this.audio.playSfx(key, opts);
  }
  toggleMute() {
    const muted = this.audio.toggleMute();
    if (!muted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }
  isMuted() {
    return this.audio.isMuted();
  }
};

// src/inspector2d.ts
var Inspector2D = class {
  canvas;
  ctx;
  constructor(canvas) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D context unavailable for inspector");
    this.ctx = ctx;
  }
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(120, Math.floor(rect.width * dpr));
    const h = Math.max(80, Math.floor(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }
  render(snap) {
    this.resize();
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#070b12";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(34, 211, 238, 0.08)";
    ctx.lineWidth = 1;
    const step = 20 * dpr;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    if (snap.stage === "projection") {
      this.drawProjection(w, h, dpr, snap);
    } else if (snap.stage === "zbuffer") {
      this.drawZBuffer(w, h, dpr, snap);
    } else if (snap.stage === "normals") {
      this.drawNormals(w, h, dpr, snap);
    } else {
      this.drawRayTracing(w, h, dpr, snap);
    }
    ctx.restore();
  }
  drawProjection(w, h, dpr, snap) {
    const { ctx } = this;
    const { fov, skew, nearClip } = snap.s1;
    const fovOk = fov >= 44 && fov <= 56;
    const skewOk = Math.abs(skew) <= 0.04;
    const clipOk = nearClip <= 0.65;
    const camX = w * 0.09;
    const camY = h * 0.54;
    const frustumLen = w * 0.36;
    const halfAngle = fov * 0.5 * Math.PI / 180;
    const spread = Math.min(h * 0.42, Math.tan(halfAngle) * frustumLen * 0.62);
    ctx.strokeStyle = fovOk ? "#10b981" : "#f59e0b";
    ctx.lineWidth = 1.6 * dpr;
    ctx.beginPath();
    ctx.moveTo(camX, camY);
    ctx.lineTo(camX + frustumLen, camY - spread);
    ctx.lineTo(camX + frustumLen, camY + spread);
    ctx.closePath();
    ctx.fillStyle = fovOk ? "rgba(16, 185, 129, 0.10)" : "rgba(245, 158, 11, 0.10)";
    ctx.fill();
    ctx.stroke();
    const nearFrac = Math.min(0.88, Math.max(0.12, (nearClip - 0.1) / 4.1));
    const nearX = camX + frustumLen * nearFrac;
    const nearHalfH = spread * nearFrac;
    ctx.strokeStyle = clipOk ? "#22d3ee" : "#f43f5e";
    ctx.lineWidth = 2.2 * dpr;
    ctx.beginPath();
    ctx.moveTo(nearX, camY - nearHalfH - 6 * dpr);
    ctx.lineTo(nearX, camY + nearHalfH + 6 * dpr);
    ctx.stroke();
    ctx.fillStyle = "#22d3ee";
    ctx.beginPath();
    ctx.arc(camX, camY, 4 * dpr, 0, Math.PI * 2);
    ctx.fill();
    const vpX = w * 0.55;
    const vpY = h * 0.16;
    const vpW = w * 0.39;
    const vpH = h * 0.72;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 1.2 * dpr;
    ctx.strokeRect(vpX, vpY, vpW, vpH);
    const cx = vpX + vpW * 0.5;
    const cy = vpY + vpH * 0.55;
    const scale = Math.max(0.45, Math.min(1.2, 50 / Math.max(25, fov)));
    const topX = cx + skew * vpW * 0.65;
    const topY = cy - vpH * 0.36 * scale;
    const leftX = cx - vpW * 0.25 * scale;
    const rightX = cx + vpW * 0.25 * scale;
    const baseY = cy + vpH * 0.26 * scale;
    ctx.strokeStyle = skewOk && clipOk && fovOk ? "#10b981" : "#22d3ee";
    ctx.fillStyle = snap.wireframe ? "rgba(34, 211, 238, 0.08)" : "rgba(34, 211, 238, 0.24)";
    ctx.lineWidth = 1.8 * dpr;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(rightX, baseY);
    ctx.lineTo(leftX, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const [vx, vy] of [[topX, topY], [rightX, baseY], [leftX, baseY]]) {
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.arc(vx, vy, 3.2 * dpr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#94a3b8";
    ctx.font = `${10 * dpr}px "Space Mono", monospace`;
    ctx.fillText(`FOV ${Math.round(fov)}\xB0`, 10 * dpr, 15 * dpr);
    ctx.fillStyle = clipOk ? "#22d3ee" : "#f43f5e";
    ctx.fillText(`CLIP ${nearClip.toFixed(2)}m`, 10 * dpr, h - 8 * dpr);
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("2D VIEWPORT (X,Y)", vpX, vpY - 4 * dpr);
  }
  drawZBuffer(w, h, dpr, snap) {
    const { ctx } = this;
    const { backZ, midZ, frontZ, precisionBits } = snap.s2;
    ctx.fillStyle = "#94a3b8";
    ctx.font = `${10 * dpr}px "Space Mono", monospace`;
    ctx.fillText(`Z-BUFFER CROSS-SECTION (${precisionBits}-BIT)`, 10 * dpr, 15 * dpr);
    const axisY = h * 0.58;
    const x0 = w * 0.12;
    const x1 = w * 0.88;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.4)";
    ctx.lineWidth = 1.5 * dpr;
    ctx.beginPath();
    ctx.moveTo(x0, axisY);
    ctx.lineTo(x1, axisY);
    ctx.stroke();
    ctx.fillStyle = "#64748b";
    ctx.fillText("FAR (-Z)", x0, h - 8 * dpr);
    ctx.fillText("CAMERA (+Z)", x1 - 68 * dpr, h - 8 * dpr);
    const ticks = precisionBits === 8 ? 8 : precisionBits === 16 ? 16 : 32;
    ctx.strokeStyle = precisionBits === 24 ? "rgba(16, 185, 129, 0.35)" : "rgba(245, 158, 11, 0.32)";
    for (let i = 0; i <= ticks; i++) {
      const tx = x0 + (x1 - x0) * i / ticks;
      ctx.beginPath();
      ctx.moveTo(tx, axisY - 4 * dpr);
      ctx.lineTo(tx, axisY + 4 * dpr);
      ctx.stroke();
    }
    const toX = (z) => x0 + (z + 0.32) / 0.64 * (x1 - x0);
    const layers = [
      { label: "BACK", z: backZ, color: "#38bdf8", hOff: -34 * dpr },
      { label: "MID", z: midZ, color: "#f59e0b", hOff: -24 * dpr },
      { label: "FRONT", z: frontZ, color: "#10b981", hOff: -14 * dpr }
    ];
    const gap1 = midZ - backZ;
    const gap2 = frontZ - midZ;
    const conflict = gap1 < 0.08 || gap2 < 0.08;
    for (const l of layers) {
      const lx = toX(l.z);
      ctx.strokeStyle = l.color;
      ctx.lineWidth = 3 * dpr;
      ctx.beginPath();
      ctx.moveTo(lx, axisY + l.hOff);
      ctx.lineTo(lx, axisY + 18 * dpr);
      ctx.stroke();
      ctx.fillStyle = l.color;
      ctx.fillText(l.label, lx - 14 * dpr, axisY + l.hOff - 5 * dpr);
    }
    ctx.fillStyle = conflict ? "#f43f5e" : "#10b981";
    ctx.font = `bold ${10 * dpr}px "Space Mono", monospace`;
    ctx.textAlign = "right";
    ctx.fillText(
      conflict ? "\u26A0 Z-FIGHTING!" : "\u2713 CLEAN DEPTH",
      w - 10 * dpr,
      15 * dpr
    );
    ctx.textAlign = "left";
  }
  drawNormals(w, h, dpr, snap) {
    const { ctx } = this;
    const { inverted } = snap.s3;
    const invertedCount = inverted.filter(Boolean).length;
    ctx.fillStyle = "#94a3b8";
    ctx.font = `${10 * dpr}px "Space Mono", monospace`;
    ctx.fillText("SURFACE NORMAL VECTORS (N \xB7 L)", 10 * dpr, 15 * dpr);
    const cx = w * 0.34;
    const cy = h * 0.56;
    const r = Math.min(w * 0.19, h * 0.3);
    for (let i = 0; i < 6; i++) {
      const a0 = i / 6 * Math.PI * 2 - Math.PI / 2;
      const a1 = (i + 1) / 6 * Math.PI * 2 - Math.PI / 2;
      const x0 = cx + Math.cos(a0) * r;
      const y0 = cy + Math.sin(a0) * r;
      const x1 = cx + Math.cos(a1) * r;
      const y1 = cy + Math.sin(a1) * r;
      const mx = (x0 + x1) * 0.5;
      const my = (y0 + y1) * 0.5;
      const midA = (a0 + a1) * 0.5;
      const isInv = inverted[i];
      ctx.strokeStyle = isInv ? "#f43f5e" : "#10b981";
      ctx.lineWidth = 2.4 * dpr;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      const dir = isInv ? -1 : 1;
      const len = 16 * dpr;
      const ax = mx + Math.cos(midA) * len * dir;
      const ay = my + Math.sin(midA) * len * dir;
      ctx.strokeStyle = isInv ? "#fb7185" : "#34d399";
      ctx.lineWidth = 1.8 * dpr;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(ax, ay);
      ctx.stroke();
      ctx.fillStyle = isInv ? "#f43f5e" : "#10b981";
      ctx.beginPath();
      ctx.arc(ax, ay, 2.5 * dpr, 0, Math.PI * 2);
      ctx.fill();
    }
    const rx = w * 0.62;
    ctx.fillStyle = "#f8fafc";
    ctx.font = `bold ${11 * dpr}px "Space Mono", monospace`;
    ctx.fillText(`CLEAN: ${6 - invertedCount}/6`, rx, h * 0.4);
    ctx.fillStyle = invertedCount === 0 ? "#10b981" : "#f43f5e";
    ctx.fillText(`INVERTED: ${invertedCount}`, rx, h * 0.56);
    ctx.fillStyle = "#94a3b8";
    ctx.font = `${9.5 * dpr}px "Space Mono", monospace`;
    ctx.fillText("N \xB7 L > 0 = LIT", rx, h * 0.74);
    ctx.fillText("N \xB7 L < 0 = DARK", rx, h * 0.88);
  }
  drawRayTracing(w, h, dpr, snap) {
    const { ctx } = this;
    const { rayPoints, mirrorAPos, mirrorBPos, targetPos, emitterPos, s4 } = snap;
    ctx.fillStyle = "#94a3b8";
    ctx.font = `${10 * dpr}px "Space Mono", monospace`;
    ctx.fillText("TOP-DOWN RAY BOUNCE (R = I - 2(I\xB7N)N)", 10 * dpr, 15 * dpr);
    const padX = w * 0.12;
    const padY = h * 0.22;
    const mapX = (x) => padX + (x + 3) / 6 * (w - padX * 2);
    const mapY = (z) => padY + (z + 2.4) / 4.8 * (h - padY * 1.45);
    const drawMirror = (pos, deg, label) => {
      const rad = deg * Math.PI / 180;
      const half = 0.68;
      const dx = Math.cos(rad) * half;
      const dz = Math.sin(rad) * half;
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3.2 * dpr;
      ctx.beginPath();
      ctx.moveTo(mapX(pos.x - dx), mapY(pos.z - dz));
      ctx.lineTo(mapX(pos.x + dx), mapY(pos.z + dz));
      ctx.stroke();
      ctx.fillStyle = "#bae6fd";
      ctx.font = `${9 * dpr}px "Space Mono", monospace`;
      ctx.fillText(label, mapX(pos.x) - 8 * dpr, mapY(pos.z) - 8 * dpr);
    };
    drawMirror(mirrorAPos, s4.mirrorAAngle, "M1");
    drawMirror(mirrorBPos, s4.mirrorBAngle, "M2");
    if (rayPoints.length >= 2) {
      const segColors = ["#22d3ee", "#f59e0b", "#10b981"];
      for (let i = 0; i < rayPoints.length - 1; i++) {
        ctx.strokeStyle = segColors[Math.min(i, segColors.length - 1)];
        ctx.lineWidth = 2.2 * dpr;
        ctx.beginPath();
        ctx.moveTo(mapX(rayPoints[i].x), mapY(rayPoints[i].z));
        ctx.lineTo(mapX(rayPoints[i + 1].x), mapY(rayPoints[i + 1].z));
        ctx.stroke();
      }
    }
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(mapX(emitterPos.x), mapY(emitterPos.z), 4.5 * dpr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = s4.rayHitsTarget ? "#10b981" : "#f43f5e";
    ctx.beginPath();
    ctx.arc(mapX(targetPos.x), mapY(targetPos.z), 6 * dpr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.2 * dpr;
    ctx.stroke();
    ctx.fillStyle = s4.rayHitsTarget ? "#10b981" : "#f59e0b";
    ctx.font = `bold ${10 * dpr}px "Space Mono", monospace`;
    ctx.fillText(
      s4.rayHitsTarget ? "\u2713 TARGET LOCKED" : "AIM BOUNCE AT CORE",
      10 * dpr,
      h - 8 * dpr
    );
  }
};

// src/stages/StageManager.ts
import * as THREE from "three";
var PEDESTAL_TOP_Y = 0.36;
var StageManager = class {
  root = new THREE.Group();
  stageGroups;
  activeStage = "projection";
  wireframe = false;
  elapsed = 0;
  // Stage 1: 3D Projection & Wireframe
  s1 = { fov: 94, skew: 0.42, nearClip: 3.35 };
  s1SpireGroup = new THREE.Group();
  s1WireOverlay = [];
  s1SolidMats = [];
  // Stage 2: Z-Buffer & Depth Sorting
  s2 = { backZ: 0, midZ: 5e-3, frontZ: 0.01, precisionBits: 8 };
  s2BackPlate;
  s2MidPlate;
  s2FrontPlate;
  s2GlitchMats = [];
  s2WireHelpers = [];
  // Stage 3: Surface Normals & Shading
  s3 = {
    inverted: [true, false, true, false, true, false],
    showArrows: true
  };
  s3FaceMeshes = [];
  s3FaceMats = [];
  s3Arrows = [];
  s3CrystalGroup = new THREE.Group();
  // Stage 4: Single-Bounce Ray Tracing & Reflections
  s4 = {
    emitterAngle: -26,
    mirrorAAngle: 18,
    mirrorBAngle: -22,
    shadowSoftness: 15,
    rayHitsTarget: false
  };
  s4EmitterGroup = new THREE.Group();
  s4MirrorA;
  s4MirrorB;
  s4TargetMesh;
  s4TargetMat;
  s4ShadowDecalMat;
  s4RayLines = [];
  s4ImpactDots = [];
  s4RayPoints2D = [];
  s4EmitterPos = new THREE.Vector3(-2.1, PEDESTAL_TOP_Y + 0.72, 1.35);
  s4MirrorAPos = new THREE.Vector3(-0.35, PEDESTAL_TOP_Y + 0.72, -1.35);
  s4MirrorBPos = new THREE.Vector3(1.85, PEDESTAL_TOP_Y + 0.72, -0.35);
  s4TargetPos = new THREE.Vector3(0.45, PEDESTAL_TOP_Y + 0.72, 1.35);
  allWireframeMaterials = [];
  constructor() {
    this.stageGroups = {
      projection: new THREE.Group(),
      zbuffer: new THREE.Group(),
      normals: new THREE.Group(),
      raytracing: new THREE.Group()
    };
    for (const key of Object.keys(this.stageGroups)) {
      this.stageGroups[key].visible = false;
      this.root.add(this.stageGroups[key]);
    }
    this.buildStage1();
    this.buildStage2();
    this.buildStage3();
    this.buildStage4();
    this.setStage("projection");
  }
  registerMat(mat) {
    this.allWireframeMaterials.push(mat);
  }
  buildStage1() {
    const g = this.stageGroups.projection;
    this.s1SpireGroup.position.set(0, PEDESTAL_TOP_Y, 0);
    g.add(this.s1SpireGroup);
    const blocks = [
      { pos: [0, 0.3, 0], size: [2.1, 0.6, 2.1], color: 1976635 },
      { pos: [0, 0.85, 0], size: [1.55, 0.55, 1.55], color: 1013358 },
      { pos: [0, 1.48, 0], size: [1.05, 0.75, 1.05], color: 165063 },
      { pos: [-1.1, 0.65, 0.6], size: [0.48, 1.3, 0.48], color: 3359061 },
      { pos: [1.1, 0.65, -0.6], size: [0.48, 1.3, 0.48], color: 3359061 }
    ];
    for (const b of blocks) {
      const geo = new THREE.BoxGeometry(b.size[0], b.size[1], b.size[2], 2, 2, 2);
      const mat = new THREE.MeshStandardMaterial({
        color: b.color,
        roughness: 0.34,
        metalness: 0.28,
        emissive: b.emissive ?? 0,
        emissiveIntensity: 0.25
      });
      this.s1SolidMats.push(mat);
      this.registerMat(mat);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...b.pos);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.s1SpireGroup.add(mesh);
      const wireGeo = new THREE.EdgesGeometry(geo);
      const wireMat = new THREE.LineBasicMaterial({ color: 2282478, transparent: true, opacity: 0.55 });
      const wire = new THREE.LineSegments(wireGeo, wireMat);
      mesh.add(wire);
      this.s1WireOverlay.push(wire);
    }
    const crownGeo = new THREE.OctahedronGeometry(0.62, 0);
    const crownMat = new THREE.MeshStandardMaterial({
      color: 2282478,
      emissive: 440020,
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.55,
      flatShading: true
    });
    this.s1SolidMats.push(crownMat);
    this.registerMat(crownMat);
    const crown = new THREE.Mesh(crownGeo, crownMat);
    crown.position.set(0, 2.38, 0);
    crown.castShadow = true;
    crown.name = "Stage1Crown";
    this.s1SpireGroup.add(crown);
    const crownWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(crownGeo),
      new THREE.LineBasicMaterial({ color: 16096779, transparent: true, opacity: 0.85 })
    );
    crown.add(crownWire);
    this.s1WireOverlay.push(crownWire);
  }
  makeZFightMaterial(baseHex, seed) {
    return new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(baseHex) },
        uTime: { value: 0 },
        uGlitch: { value: 1 },
        uSeed: { value: seed }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uTime;
        uniform float uGlitch;
        uniform float uSeed;
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          // Subtle studio lighting
          float light = 0.65 + 0.35 * abs(vNormal.z);
          vec3 col = uColor * light;

          // Border frame accent
          float edge = step(0.06, vUv.x) * step(0.06, vUv.y) * step(vUv.x, 0.94) * step(vUv.y, 0.94);
          col = mix(col * 1.45, col, edge);

          // Simulated Z-fighting diagonal interference stripes when uGlitch > 0
          float wave = sin((vUv.x * 26.0 + vUv.y * 19.0) + uTime * 18.0 + uSeed * 4.2);
          float band = step(0.15, wave);
          vec3 glitchColor = mix(vec3(0.96, 0.25, 0.37), vec3(0.98, 0.75, 0.14), band);
          float mixAmt = uGlitch * (0.45 + 0.45 * step(0.0, sin(vUv.y * 44.0 - uTime * 24.0 + uSeed)));
          col = mix(col, glitchColor, mixAmt);

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
  }
  buildStage2() {
    const g = this.stageGroups.zbuffer;
    const slabMat = new THREE.MeshStandardMaterial({
      color: 1976635,
      roughness: 0.42,
      metalness: 0.35
    });
    this.registerMat(slabMat);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.35, 0.55), slabMat);
    slab.position.set(0, PEDESTAL_TOP_Y + 1.18, -0.35);
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);
    const mBack = this.makeZFightMaterial(165063, 1);
    const mMid = this.makeZFightMaterial(16096779, 2.3);
    const mFront = this.makeZFightMaterial(1096065, 3.7);
    this.s2GlitchMats.push(mBack, mMid, mFront);
    this.s2BackPlate = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.75), mBack);
    this.s2MidPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.25), mMid);
    this.s2FrontPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.78), mFront);
    const plates = [this.s2BackPlate, this.s2MidPlate, this.s2FrontPlate];
    for (const p of plates) {
      p.position.set(0, PEDESTAL_TOP_Y + 1.18, 0);
      g.add(p);
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(p.geometry),
        new THREE.LineBasicMaterial({ color: 14870768, transparent: true, opacity: 0.85 })
      );
      p.add(wire);
      this.s2WireHelpers.push(wire);
    }
  }
  buildStage3() {
    const g = this.stageGroups.normals;
    this.s3CrystalGroup.position.set(0, PEDESTAL_TOP_Y + 1.22, 0);
    g.add(this.s3CrystalGroup);
    const coreMat = new THREE.MeshStandardMaterial({ color: 593174, roughness: 0.8, metalness: 0.1 });
    this.registerMat(coreMat);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 1.72, 6), coreMat);
    this.s3CrystalGroup.add(core);
    const faceColors = [2282478, 3718648, 1096065, 3462041, 16096779, 8490232];
    const radius = 1.25;
    const faceW = 1.22;
    const faceH = 1.78;
    for (let i = 0; i < 6; i++) {
      const ang = i / 6 * Math.PI * 2;
      const mat = new THREE.MeshStandardMaterial({
        color: faceColors[i],
        roughness: 0.28,
        metalness: 0.25,
        side: THREE.DoubleSide
      });
      this.s3FaceMats.push(mat);
      this.registerMat(mat);
      const panelGeo = new THREE.PlaneGeometry(faceW, faceH);
      const panel = new THREE.Mesh(panelGeo, mat);
      panel.position.set(Math.sin(ang) * radius, 0, Math.cos(ang) * radius);
      panel.rotation.y = ang;
      panel.userData = { stage3FaceIndex: i };
      panel.castShadow = true;
      panel.receiveShadow = true;
      this.s3CrystalGroup.add(panel);
      this.s3FaceMeshes.push(panel);
      const edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(panelGeo),
        new THREE.LineBasicMaterial({ color: 16777215, transparent: true, opacity: 0.4 })
      );
      panel.add(edge);
      const arrowGroup = new THREE.Group();
      const shaftGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.56, 8);
      shaftGeo.rotateX(Math.PI / 2);
      shaftGeo.translate(0, 0, 0.28);
      const tipGeo = new THREE.ConeGeometry(0.09, 0.22, 10);
      tipGeo.rotateX(Math.PI / 2);
      tipGeo.translate(0, 0, 0.62);
      const arrowMat = new THREE.MeshStandardMaterial({
        color: 1096065,
        emissive: 1096065,
        emissiveIntensity: 0.7,
        roughness: 0.25
      });
      const shaft = new THREE.Mesh(shaftGeo, arrowMat);
      const tip = new THREE.Mesh(tipGeo, arrowMat);
      arrowGroup.add(shaft, tip);
      arrowGroup.userData = { arrowMat };
      panel.add(arrowGroup);
      this.s3Arrows.push(arrowGroup);
    }
    const capMat = new THREE.MeshStandardMaterial({ color: 1976635, roughness: 0.3, metalness: 0.5 });
    this.registerMat(capMat);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 0.14, 6), capMat);
    cap.position.y = 0.96;
    cap.rotation.y = Math.PI / 6;
    this.s3CrystalGroup.add(cap);
  }
  buildStage4() {
    const g = this.stageGroups.raytracing;
    this.s4EmitterGroup.position.copy(this.s4EmitterPos);
    const emitterBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.34, 0.56, 16),
      new THREE.MeshStandardMaterial({ color: 3359061, metalness: 0.7, roughness: 0.25 })
    );
    const emitterLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.36, 12),
      new THREE.MeshStandardMaterial({
        color: 16096779,
        emissive: 16096779,
        emissiveIntensity: 1.5,
        roughness: 0.15
      })
    );
    emitterLens.rotation.z = -Math.PI / 2;
    emitterLens.position.x = 0.24;
    this.s4EmitterGroup.add(emitterBody, emitterLens);
    g.add(this.s4EmitterGroup);
    const makeMirror = (pos, accent) => {
      const grp = new THREE.Group();
      grp.position.copy(pos);
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 0.95, 0.12),
        new THREE.MeshStandardMaterial({ color: 1976635, metalness: 0.65, roughness: 0.3 })
      );
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.84, 0.14),
        new THREE.MeshStandardMaterial({
          color: 12248829,
          emissive: accent,
          emissiveIntensity: 0.22,
          metalness: 0.92,
          roughness: 0.08
        })
      );
      frame.castShadow = true;
      grp.add(frame, glass);
      g.add(grp);
      return { pos: pos.clone(), halfWidth: 0.72, mesh: grp };
    };
    this.s4MirrorA = makeMirror(this.s4MirrorAPos, 2282478);
    this.s4MirrorB = makeMirror(this.s4MirrorBPos, 3718648);
    this.s4TargetMat = new THREE.MeshStandardMaterial({
      color: 6583435,
      emissive: 1096065,
      emissiveIntensity: 0.12,
      roughness: 0.14,
      metalness: 0.55,
      flatShading: true
    });
    this.registerMat(this.s4TargetMat);
    this.s4TargetMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), this.s4TargetMat);
    this.s4TargetMesh.position.copy(this.s4TargetPos);
    this.s4TargetMesh.castShadow = true;
    g.add(this.s4TargetMesh);
    this.s4ShadowDecalMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uSoftness: { value: 0.15 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uSoftness;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float inner = mix(0.58, 0.10, uSoftness);
          float outer = mix(0.64, 1.0, uSoftness);
          float alpha = (1.0 - smoothstep(inner, outer, d)) * mix(0.88, 0.46, uSoftness);
          gl_FragColor = vec4(0.02, 0.03, 0.07, alpha);
        }
      `
    });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), this.s4ShadowDecalMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(this.s4TargetPos.x + 0.25, PEDESTAL_TOP_Y + 0.015, this.s4TargetPos.z + 0.18);
    g.add(shadowPlane);
    const beamColors = [2282478, 16096779, 1096065];
    for (let i = 0; i < 3; i++) {
      const beamGeo = new THREE.CylinderGeometry(0.038, 0.038, 1, 8);
      beamGeo.rotateX(Math.PI / 2);
      const beamMat = new THREE.MeshStandardMaterial({
        color: beamColors[i],
        emissive: beamColors[i],
        emissiveIntensity: 1.6,
        roughness: 0.2
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.visible = false;
      g.add(beam);
      this.s4RayLines.push(beam);
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 10, 10),
        new THREE.MeshStandardMaterial({ color: 16777215, emissive: beamColors[i], emissiveIntensity: 1.8 })
      );
      dot.visible = false;
      g.add(dot);
      this.s4ImpactDots.push(dot);
    }
  }
  setStage(stage) {
    this.activeStage = stage;
    for (const key of Object.keys(this.stageGroups)) {
      this.stageGroups[key].visible = key === stage;
    }
    this.applyStageState();
  }
  getStage() {
    return this.activeStage;
  }
  setWireframe(enabled) {
    this.wireframe = enabled;
    for (const mat of this.allWireframeMaterials) {
      if ("wireframe" in mat) {
        mat.wireframe = enabled;
      }
    }
    for (const w of this.s1WireOverlay) {
      w.material.opacity = enabled ? 0.95 : 0.45;
    }
    for (const w of this.s2WireHelpers) {
      w.visible = enabled;
    }
  }
  getStage3Pickables() {
    return this.activeStage === "normals" ? this.s3FaceMeshes : [];
  }
  flipStage3Face(index) {
    if (index < 0 || index >= this.s3.inverted.length) return false;
    this.s3.inverted[index] = !this.s3.inverted[index];
    this.applyStageState();
    return !this.s3.inverted[index];
  }
  applyStageState(camera) {
    const m = new THREE.Matrix4().makeShear(0, 0, this.s1.skew, 0, 0, 0);
    this.s1SpireGroup.matrixAutoUpdate = false;
    this.s1SpireGroup.matrix.compose(
      new THREE.Vector3(0, PEDESTAL_TOP_Y, 0),
      new THREE.Quaternion(),
      new THREE.Vector3(1, 1, 1)
    );
    this.s1SpireGroup.matrix.multiply(m);
    if (camera) {
      if (this.activeStage === "projection") {
        camera.fov = this.s1.fov;
        camera.near = this.s1.nearClip;
      } else {
        camera.fov = 48;
        camera.near = 0.15;
      }
      camera.updateProjectionMatrix();
    }
    this.s2BackPlate.position.z = this.s2.backZ;
    this.s2MidPlate.position.z = this.s2.midZ;
    this.s2FrontPlate.position.z = this.s2.frontZ;
    const gap1 = this.s2.midZ - this.s2.backZ;
    const gap2 = this.s2.frontZ - this.s2.midZ;
    const precPenalty = this.s2.precisionBits === 24 ? 0 : this.s2.precisionBits === 16 ? 0.42 : 0.85;
    const overlap1 = gap1 < 0.08 ? 1 : 0;
    const overlap2 = gap2 < 0.08 ? 1 : 0;
    this.s2GlitchMats[0].uniforms.uGlitch.value = Math.max(overlap1, precPenalty);
    this.s2GlitchMats[1].uniforms.uGlitch.value = Math.max(overlap1, overlap2, precPenalty);
    this.s2GlitchMats[2].uniforms.uGlitch.value = Math.max(overlap2, precPenalty);
    const baseColors = [2282478, 3718648, 1096065, 3462041, 16096779, 8490232];
    for (let i = 0; i < 6; i++) {
      const inv = this.s3.inverted[i];
      const mat = this.s3FaceMats[i];
      if (inv) {
        mat.color.setHex(1448229);
        mat.emissive.setHex(4982041);
        mat.emissiveIntensity = 0.45;
      } else {
        mat.color.setHex(baseColors[i]);
        mat.emissive.setHex(baseColors[i]);
        mat.emissiveIntensity = 0.22;
      }
      const arrow = this.s3Arrows[i];
      arrow.visible = this.s3.showArrows;
      arrow.scale.z = inv ? -0.85 : 1;
      const aMat = arrow.userData.arrowMat;
      aMat.color.setHex(inv ? 16007006 : 1096065);
      aMat.emissive.setHex(inv ? 16007006 : 1096065);
    }
    this.updateRayTracing();
  }
  updateRayTracing() {
    const emitRad = this.s4.emitterAngle * Math.PI / 180;
    this.s4EmitterGroup.rotation.y = -emitRad;
    this.s4MirrorA.mesh.rotation.y = -(this.s4.mirrorAAngle * Math.PI) / 180;
    this.s4MirrorB.mesh.rotation.y = -(this.s4.mirrorBAngle * Math.PI) / 180;
    this.s4ShadowDecalMat.uniforms.uSoftness.value = this.s4.shadowSoftness / 100;
    const y = this.s4EmitterPos.y;
    let ox = this.s4EmitterPos.x;
    let oz = this.s4EmitterPos.z;
    const baseDirRad = -0.78 + emitRad;
    let dx = Math.cos(baseDirRad);
    let dz = Math.sin(baseDirRad);
    const mirrors = [
      { pos: this.s4MirrorAPos, rad: this.s4.mirrorAAngle * Math.PI / 180, half: this.s4MirrorA.halfWidth },
      { pos: this.s4MirrorBPos, rad: this.s4.mirrorBAngle * Math.PI / 180, half: this.s4MirrorB.halfWidth }
    ];
    const pts = [{ x: ox, z: oz }];
    let hitTarget = false;
    let lastMirrorIdx = -1;
    for (let bounce = 0; bounce < 3; bounce++) {
      let bestT = 8;
      let hitType = "none";
      let hitMirrorIdx = -1;
      let hitNx = 0;
      let hitNz = 0;
      const toTx = this.s4TargetPos.x - ox;
      const toTz = this.s4TargetPos.z - oz;
      const proj = toTx * dx + toTz * dz;
      if (proj > 0.1) {
        const perpSq = toTx * toTx + toTz * toTz - proj * proj;
        const radSq = 0.52 * 0.52;
        if (perpSq <= radSq) {
          const tHit = proj - Math.sqrt(Math.max(0, radSq - perpSq));
          if (tHit > 0.08 && tHit < bestT) {
            bestT = tHit;
            hitType = "target";
          }
        }
      }
      for (let mIdx = 0; mIdx < mirrors.length; mIdx++) {
        if (mIdx === lastMirrorIdx) continue;
        const m = mirrors[mIdx];
        const tx = Math.cos(m.rad);
        const tz = Math.sin(m.rad);
        const ax = m.pos.x - tx * m.half;
        const az = m.pos.z - tz * m.half;
        const bx = m.pos.x + tx * m.half;
        const bz = m.pos.z + tz * m.half;
        const sx = bx - ax;
        const sz = bz - az;
        const denom = dx * sz - dz * sx;
        if (Math.abs(denom) < 1e-5) continue;
        const qpx = ax - ox;
        const qpz = az - oz;
        const t = (qpx * sz - qpz * sx) / denom;
        const u = (qpx * dz - qpz * dx) / denom;
        if (t > 0.08 && t < bestT && u >= 0 && u <= 1) {
          bestT = t;
          hitType = "mirror";
          hitMirrorIdx = mIdx;
          let nx = -tz;
          let nz = tx;
          if (dx * nx + dz * nz > 0) {
            nx = -nx;
            nz = -nz;
          }
          hitNx = nx;
          hitNz = nz;
        }
      }
      const endX = ox + dx * bestT;
      const endZ = oz + dz * bestT;
      pts.push({ x: endX, z: endZ });
      if (hitType === "target") {
        hitTarget = true;
        break;
      } else if (hitType === "mirror") {
        const dot = dx * hitNx + dz * hitNz;
        dx = dx - 2 * dot * hitNx;
        dz = dz - 2 * dot * hitNz;
        const len = Math.hypot(dx, dz) || 1;
        dx /= len;
        dz /= len;
        ox = endX;
        oz = endZ;
        lastMirrorIdx = hitMirrorIdx;
      } else {
        break;
      }
    }
    this.s4.rayHitsTarget = hitTarget;
    this.s4RayPoints2D = pts;
    for (let i = 0; i < this.s4RayLines.length; i++) {
      const beam = this.s4RayLines[i];
      const dot = this.s4ImpactDots[i];
      if (i < pts.length - 1) {
        const p0 = new THREE.Vector3(pts[i].x, y, pts[i].z);
        const p1 = new THREE.Vector3(pts[i + 1].x, y, pts[i + 1].z);
        const dist = p0.distanceTo(p1);
        beam.visible = true;
        beam.position.copy(p0).add(p1).multiplyScalar(0.5);
        beam.scale.set(1, 1, Math.max(0.01, dist));
        beam.lookAt(p1);
        dot.visible = true;
        dot.position.copy(p1);
      } else {
        beam.visible = false;
        dot.visible = false;
      }
    }
    if (hitTarget) {
      this.s4TargetMat.color.setHex(3462041);
      this.s4TargetMat.emissive.setHex(1096065);
      this.s4TargetMat.emissiveIntensity = 1.15;
    } else {
      this.s4TargetMat.color.setHex(4674921);
      this.s4TargetMat.emissive.setHex(1096065);
      this.s4TargetMat.emissiveIntensity = 0.08;
    }
  }
  getDiagnostics(stage = this.activeStage) {
    if (stage === "projection") {
      const fovOk = this.s1.fov >= 44 && this.s1.fov <= 56;
      const skewOk = Math.abs(this.s1.skew) <= 0.04;
      const clipOk = this.s1.nearClip <= 0.65;
      return [
        { id: "fov", label: "Camera Lens FOV (44\xB0\u201356\xB0)", ok: fovOk, detail: `${Math.round(this.s1.fov)}\xB0` },
        { id: "skew", label: "Vertex Skew Alignment", ok: skewOk, detail: this.s1.skew.toFixed(2) },
        { id: "clip", label: "Near Clip Plane (\u2264 0.65m)", ok: clipOk, detail: `${this.s1.nearClip.toFixed(2)}m` }
      ];
    }
    if (stage === "zbuffer") {
      const orderOk = this.s2.backZ < this.s2.midZ && this.s2.midZ < this.s2.frontZ;
      const sepOk = this.s2.midZ - this.s2.backZ >= 0.08 && this.s2.frontZ - this.s2.midZ >= 0.08;
      const precOk = this.s2.precisionBits === 24;
      return [
        { id: "order", label: "Layer Order (Back < Mid < Front)", ok: orderOk, detail: orderOk ? "SORTED" : "SWAPPED" },
        { id: "sep", label: "Safe Depth Separation (\u2265 0.08)", ok: sepOk, detail: sepOk ? "NO FIGHT" : "OVERLAP" },
        { id: "prec", label: "24-Bit Z-Buffer Precision", ok: precOk, detail: `${this.s2.precisionBits}-bit` }
      ];
    }
    if (stage === "normals") {
      const invCount = this.s3.inverted.filter(Boolean).length;
      return [
        { id: "n_count", label: "Outward Surface Normals (6/6)", ok: invCount === 0, detail: `${6 - invCount}/6 OK` },
        { id: "n_shade", label: "Smooth Directional Lighting", ok: invCount === 0, detail: invCount === 0 ? "LIT" : `${invCount} DARK` }
      ];
    }
    const softOk = this.s4.shadowSoftness >= 55;
    return [
      { id: "ray", label: "Reflected Ray Hits Crystal Core", ok: this.s4.rayHitsTarget, detail: this.s4.rayHitsTarget ? "LOCKED" : "MISSED" },
      { id: "soft", label: "Area-Light Soft Shadows (\u2265 55%)", ok: softOk, detail: `${Math.round(this.s4.shadowSoftness)}%` }
    ];
  }
  isStageClean(stage = this.activeStage) {
    return this.getDiagnostics(stage).every((c) => c.ok);
  }
  solveStage(stage = this.activeStage, camera) {
    if (stage === "projection") {
      this.s1.fov = 50;
      this.s1.skew = 0;
      this.s1.nearClip = 0.25;
    } else if (stage === "zbuffer") {
      this.s2.backZ = -0.14;
      this.s2.midZ = 0.02;
      this.s2.frontZ = 0.18;
      this.s2.precisionBits = 24;
    } else if (stage === "normals") {
      this.s3.inverted = [false, false, false, false, false, false];
    } else if (stage === "raytracing") {
      this.s4.emitterAngle = -10;
      this.s4.mirrorAAngle = 9;
      this.s4.mirrorBAngle = -58;
      this.s4.shadowSoftness = 75;
    }
    this.applyStageState(camera);
  }
  update(dt) {
    this.elapsed += dt;
    const crown = this.s1SpireGroup.getObjectByName("Stage1Crown");
    if (crown) {
      crown.rotation.y += dt * 0.75;
      crown.position.y = 2.38 + Math.sin(this.elapsed * 2.2) * 0.07;
    }
    for (const m of this.s2GlitchMats) {
      m.uniforms.uTime.value = this.elapsed;
    }
    if (this.activeStage === "normals") {
      this.s3CrystalGroup.rotation.y += dt * 0.14;
    }
    if (this.activeStage === "raytracing") {
      this.s4TargetMesh.rotation.y += dt * (this.s4.rayHitsTarget ? 1.8 : 0.4);
    }
  }
};

// src/shaderWarmup.ts
import * as THREE2 from "three";
async function warmupShaders({
  renderer,
  scene,
  camera,
  textures = []
}) {
  const saved = [];
  const liveLights = /* @__PURE__ */ new Set();
  scene.traverseVisible((obj) => {
    if (obj instanceof THREE2.Light) liveLights.add(obj);
  });
  try {
    scene.traverse((obj) => {
      if (obj instanceof THREE2.Light) {
        if (obj.visible && !liveLights.has(obj)) {
          saved.push({ obj, visible: obj.visible, frustumCulled: obj.frustumCulled });
          obj.visible = false;
        }
        return;
      }
      if (obj instanceof THREE2.Camera) return;
      if (!obj.visible || obj.frustumCulled) {
        saved.push({ obj, visible: obj.visible, frustumCulled: obj.frustumCulled });
        obj.visible = true;
        obj.frustumCulled = false;
      }
    });
    for (const tex of textures) {
      renderer.initTexture(tex);
    }
    await renderer.compileAsync(scene, camera);
    renderer.render(scene, camera);
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  } finally {
    for (const entry of saved) {
      entry.obj.visible = entry.visible;
      entry.obj.frustumCulled = entry.frustumCulled;
    }
  }
}

// src/main.ts
var DEFAULT_SAVE = {
  schemaVersion: 1,
  clearedStages: [],
  currentStage: "projection",
  score: 0,
  tutorialDone: false
};
var ShaderPipelineStudio = class {
  canvas = document.getElementById("three-canvas");
  inspectorCanvas = document.getElementById("inspector-canvas");
  workspaceEl = document.getElementById("workspace");
  viewportEl = document.getElementById("viewport-pane");
  renderer;
  scene;
  camera;
  controls;
  timer = new THREE3.Timer();
  raycaster = new THREE3.Raycaster();
  pointer = new THREE3.Vector2();
  stages;
  inspector2d;
  audio = new StudioAudio();
  screen = "title";
  paused = false;
  wireframe = false;
  splitView = true;
  score = 0;
  clearedStages = /* @__PURE__ */ new Set();
  seenBriefings = /* @__PURE__ */ new Set();
  tutorialDone = false;
  tutorialIndex = 0;
  fps = 60;
  frameMs = 16.6;
  fpsAccumTime = 0;
  fpsFrames = 0;
  elapsed = 0;
  prevRayHit = false;
  toastTimer = 0;
  // Pointer tap detection (distinguish click from orbit drag)
  downPos = { x: 0, y: 0 };
  async boot() {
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
      this.audio.init()
    ]);
    this.clearedStages = new Set(saved.clearedStages);
    this.score = saved.score;
    this.tutorialDone = saved.tutorialDone;
    this.selectStage(saved.currentStage, false);
    await warmupShaders({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera
    });
    const startBtn = document.getElementById("btn-start");
    startBtn.disabled = false;
    startBtn.dataset.gate = "ready";
    startBtn.textContent = this.clearedStages.size > 0 ? "Resume Studio Lab" : "Enter Shader Studio";
    registerAutoSave(() => ({
      shader_studio_save: this.buildSaveSnapshot()
    }), { intervalMs: 12e3 });
    this.handleResize();
    requestAnimationFrame((t) => this.loop(t));
  }
  initThree() {
    this.renderer = new THREE3.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE3.SRGBColorSpace;
    this.renderer.toneMapping = THREE3.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE3.PCFShadowMap;
    this.scene = new THREE3.Scene();
    this.scene.background = new THREE3.Color("#090e18");
    this.scene.fog = new THREE3.FogExp2("#090e18", 0.042);
    this.camera = new THREE3.PerspectiveCamera(48, 16 / 9, 0.15, 60);
    this.camera.position.set(4.3, 3.25, 5.2);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.target.set(0, 1.35, 0);
    this.controls.minDistance = 2.8;
    this.controls.maxDistance = 12;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    const hemi = new THREE3.HemisphereLight(13363455, 1976635, 1.45);
    this.scene.add(hemi);
    const key = new THREE3.DirectionalLight(16777215, 2.5);
    key.position.set(5.5, 8.5, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 24;
    key.shadow.camera.left = -6;
    key.shadow.camera.right = 6;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -6;
    key.shadow.bias = -5e-4;
    this.scene.add(key);
    const rim = new THREE3.DirectionalLight(2282478, 0.95);
    rim.position.set(-5, 4.5, -5);
    this.scene.add(rim);
    const skyMat = new THREE3.ShaderMaterial({
      side: THREE3.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE3.Color("#091326") },
        uHorizon: { value: new THREE3.Color("#132238") },
        uGround: { value: new THREE3.Color("#070b12") }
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
      `
    });
    this.scene.add(new THREE3.Mesh(new THREE3.SphereGeometry(32, 24, 16), skyMat));
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.showToast("WebGL context lost \u2014 please reload if frozen.");
    });
    window.addEventListener("resize", () => this.handleResize());
  }
  async loadStudioAssets() {
    const texLoader = new THREE3.TextureLoader();
    const floorTex = await texLoader.loadAsync("assets/textures/studio_floor_grid.png").catch(() => null);
    if (floorTex) {
      floorTex.colorSpace = THREE3.SRGBColorSpace;
      floorTex.wrapS = THREE3.RepeatWrapping;
      floorTex.wrapT = THREE3.RepeatWrapping;
      floorTex.repeat.set(9, 9);
    }
    const floorMat = new THREE3.MeshStandardMaterial({
      color: floorTex ? 16777215 : 1448740,
      map: floorTex ?? void 0,
      roughness: 0.72,
      metalness: 0.22
    });
    const floor = new THREE3.Mesh(new THREE3.PlaneGeometry(46, 46), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    this.scene.add(floor);
    const gltfLoader = new GLTFLoader();
    try {
      const gltf = await gltfLoader.loadAsync("assets/models/studio_pedestal.glb");
      gltf.scene.traverse((obj) => {
        if (obj instanceof THREE3.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      this.scene.add(gltf.scene);
    } catch {
      const fallback = new THREE3.Mesh(
        new THREE3.CylinderGeometry(3.2, 3.4, 0.36, 24),
        new THREE3.MeshStandardMaterial({ color: 1581620, metalness: 0.5, roughness: 0.35 })
      );
      fallback.position.y = 0.18;
      fallback.receiveShadow = true;
      this.scene.add(fallback);
    }
  }
  async hydrateSave() {
    const raw = await loadState("shader_studio_save", null);
    if (!raw || typeof raw !== "object") return { ...DEFAULT_SAVE };
    const validStages = Array.isArray(raw.clearedStages) ? raw.clearedStages.filter((s) => STAGE_ORDER.includes(s)) : [];
    const cur = STAGE_ORDER.includes(raw.currentStage) ? raw.currentStage : "projection";
    return {
      schemaVersion: 1,
      clearedStages: validStages,
      currentStage: cur,
      score: Number.isFinite(raw.score) ? Number(raw.score) : 0,
      tutorialDone: Boolean(raw.tutorialDone)
    };
  }
  buildSaveSnapshot() {
    return {
      schemaVersion: 1,
      clearedStages: Array.from(this.clearedStages),
      currentStage: this.stages.getStage(),
      score: this.score,
      tutorialDone: this.tutorialDone
    };
  }
  persistSave() {
    void saveState("shader_studio_save", this.buildSaveSnapshot());
  }
  bindUI() {
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    const hintEl = document.getElementById("vp-orbit-hint");
    if (hintEl && isCoarse) {
      hintEl.textContent = "Drag to Orbit \u2022 Pinch to Zoom \u2022 Tap Faces in Stage 3";
    }
    const startBtn = document.getElementById("btn-start");
    startBtn.addEventListener("click", () => this.startGame());
    document.getElementById("btn-learn")?.addEventListener("click", () => {
      this.audio.play("click");
      this.showStageBriefing(this.stages.getStage());
    });
    document.getElementById("btn-glossary")?.addEventListener("click", () => {
      this.audio.play("click");
      document.getElementById("glossary-modal")?.classList.remove("hidden");
    });
    document.getElementById("btn-close-glossary")?.addEventListener("click", () => {
      this.audio.play("click");
      document.getElementById("glossary-modal")?.classList.add("hidden");
    });
    const muteBtn = document.getElementById("btn-mute");
    const syncMuteLabel = () => {
      muteBtn.textContent = this.audio.isMuted() ? "Audio: OFF" : "Audio: ON";
      muteBtn.classList.toggle("active", !this.audio.isMuted());
    };
    syncMuteLabel();
    muteBtn.addEventListener("click", () => {
      this.audio.toggleMute();
      syncMuteLabel();
    });
    document.getElementById("btn-wireframe")?.addEventListener("click", () => this.toggleWireframe());
    document.getElementById("btn-split")?.addEventListener("click", () => this.toggleSplitView());
    document.getElementById("btn-reset-cam")?.addEventListener("click", () => {
      this.audio.play("click");
      this.resetCameraForStage(this.stages.getStage());
    });
    document.getElementById("btn-verify")?.addEventListener("click", () => {
      this.verifyCurrentStage();
    });
    this.canvas.addEventListener("pointerdown", (e) => {
      this.downPos = { x: e.clientX, y: e.clientY };
    });
    this.canvas.addEventListener("pointerup", (e) => {
      if (this.screen !== "playing") return;
      const dist = Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y);
      if (dist > 8) return;
      this.handleViewportTap(e.clientX, e.clientY);
    });
    window.addEventListener("keydown", (e) => {
      if (this.screen !== "playing") return;
      if (e.key === "w" || e.key === "W") {
        this.toggleWireframe();
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        this.orbitCameraStep(-0.18);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        this.orbitCameraStep(0.18);
      } else if (e.key === "ArrowUp") {
        this.camera.position.y = Math.min(7.5, this.camera.position.y + 0.25);
        this.controls.update();
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        this.camera.position.y = Math.max(0.8, this.camera.position.y - 0.25);
        this.controls.update();
      } else if (e.key === " ") {
        e.preventDefault();
        this.toggleWireframe();
      } else if (e.key === "1") {
        this.selectStage("projection", true);
      } else if (e.key === "2") {
        this.selectStage("zbuffer", true);
      } else if (e.key === "3") {
        this.selectStage("normals", true);
      } else if (e.key === "4") {
        this.selectStage("raytracing", true);
      }
    });
  }
  orbitCameraStep(deltaAngle) {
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
  startGame() {
    this.audio.unlockAndStartBgm();
    this.audio.play("toggle");
    this.screen = "playing";
    document.body.classList.remove("on-title");
    document.getElementById("title-overlay")?.classList.add("hidden");
    this.handleResize();
    if (!this.tutorialDone) {
      this.tutorialIndex = 0;
      this.showTutorialStep();
    } else {
      this.showStageBriefing(this.stages.getStage());
    }
  }
  showTutorialStep() {
    const step = TUTORIAL_STEPS[this.tutorialIndex];
    const modal = document.getElementById("concept-modal");
    document.getElementById("modal-kicker").textContent = step.kicker;
    document.getElementById("modal-title").textContent = step.title;
    document.getElementById("modal-body").innerHTML = step.body;
    document.getElementById("modal-vocab").innerHTML = step.vocab;
    document.getElementById("modal-realworld").textContent = step.realWorld;
    const actions = document.getElementById("modal-actions");
    actions.innerHTML = "";
    const skipBtn = document.createElement("button");
    skipBtn.className = "btn-secondary";
    skipBtn.textContent = "Skip Tutorial";
    skipBtn.addEventListener("click", () => {
      this.audio.play("click");
      this.tutorialDone = true;
      modal.classList.add("hidden");
      this.persistSave();
      this.showStageBriefing(this.stages.getStage());
    });
    const nextBtn = document.createElement("button");
    nextBtn.className = "btn-primary";
    nextBtn.textContent = step.cta;
    nextBtn.addEventListener("click", () => {
      this.audio.play("click");
      this.tutorialIndex++;
      if (this.tutorialIndex < TUTORIAL_STEPS.length) {
        this.showTutorialStep();
      } else {
        this.tutorialDone = true;
        modal.classList.add("hidden");
        this.persistSave();
        this.showStageBriefing(this.stages.getStage());
      }
    });
    actions.append(skipBtn, nextBtn);
    modal.classList.remove("hidden");
  }
  showStageBriefing(stage) {
    const b = STAGE_BRIEFINGS[stage];
    this.seenBriefings.add(stage);
    const modal = document.getElementById("concept-modal");
    document.getElementById("modal-kicker").textContent = b.tag;
    document.getElementById("modal-title").textContent = b.modalTitle;
    document.getElementById("modal-body").textContent = b.modalBody;
    document.getElementById("modal-vocab").innerHTML = b.vocabHtml;
    document.getElementById("modal-realworld").textContent = b.realWorld;
    const actions = document.getElementById("modal-actions");
    actions.innerHTML = "";
    const okBtn = document.createElement("button");
    okBtn.className = "btn-primary";
    okBtn.textContent = "Start Debugging \u2192";
    okBtn.addEventListener("click", () => {
      this.audio.play("click");
      modal.classList.add("hidden");
    });
    actions.append(okBtn);
    modal.classList.remove("hidden");
  }
  showStageCelebration(stage) {
    const b = STAGE_BRIEFINGS[stage];
    const idx = STAGE_ORDER.indexOf(stage);
    const allCleared = this.clearedStages.size >= STAGE_ORDER.length;
    const modal = document.getElementById("concept-modal");
    document.getElementById("modal-kicker").textContent = allCleared ? "PIPELINE MASTERED // 60 FPS CLEAN RENDER" : "CLEAN FRAME VERIFIED // 60 FPS";
    document.getElementById("modal-title").textContent = allCleared ? "All 4 Graphics Stages Mastered!" : `${b.title} \u2014 Clean Render!`;
    document.getElementById("modal-body").textContent = allCleared ? `Outstanding work, Pipeline Artist! You debugged 3D vertex projection, Z-buffer sorting, surface normals, and ray-traced reflections with a studio score of ${this.score}. You can freely jump to any stage to experiment further.` : `Every glitch in ${b.title} is fixed and your frame renders cleanly at 60 FPS! Ready for the next stage of the graphics pipeline?`;
    document.getElementById("modal-vocab").innerHTML = b.vocabHtml;
    document.getElementById("modal-realworld").textContent = b.realWorld;
    const actions = document.getElementById("modal-actions");
    actions.innerHTML = "";
    const stayBtn = document.createElement("button");
    stayBtn.className = "btn-secondary";
    stayBtn.textContent = "Keep Exploring";
    stayBtn.addEventListener("click", () => {
      this.audio.play("click");
      modal.classList.add("hidden");
    });
    actions.append(stayBtn);
    if (idx < STAGE_ORDER.length - 1) {
      const nextStage = STAGE_ORDER[idx + 1];
      const nextBtn = document.createElement("button");
      nextBtn.className = "btn-primary";
      nextBtn.textContent = `Next: ${STAGE_BRIEFINGS[nextStage].shortName} \u2192`;
      nextBtn.addEventListener("click", () => {
        this.audio.play("toggle");
        modal.classList.add("hidden");
        this.selectStage(nextStage, true);
      });
      actions.append(nextBtn);
    }
    modal.classList.remove("hidden");
  }
  populateGlossary() {
    const list = document.getElementById("glossary-list");
    list.innerHTML = "";
    for (const item of GLOSSARY_ENTRIES) {
      const div = document.createElement("div");
      div.className = "glossary-entry";
      div.innerHTML = `<h4>${item.term}</h4><p>${item.plain}</p>`;
      list.appendChild(div);
    }
  }
  selectStage(stage, showPopupIfNew = true) {
    this.stages.setStage(stage);
    this.stages.applyStageState(this.camera);
    this.resetCameraForStage(stage);
    this.renderStageNav();
    this.renderInspectorControls();
    this.refreshDiagnosticsUI();
    this.persistSave();
    if (showPopupIfNew && this.screen === "playing" && !this.seenBriefings.has(stage)) {
      this.showStageBriefing(stage);
    }
  }
  resetCameraForStage(stage) {
    if (stage === "projection") {
      this.camera.position.set(4.1, 3, 4.9);
      this.controls.target.set(0, 1.35, 0);
    } else if (stage === "zbuffer") {
      this.camera.position.set(0.35, 1.85, 4.65);
      this.controls.target.set(0, 1.5, 0);
    } else if (stage === "normals") {
      this.camera.position.set(3.5, 2.35, 3.9);
      this.controls.target.set(0, 1.55, 0);
    } else {
      this.camera.position.set(0, 5.2, 5.4);
      this.controls.target.set(0, 0.9, 0.15);
    }
    this.controls.update();
  }
  renderStageNav() {
    const nav = document.getElementById("stage-nav");
    nav.innerHTML = "";
    const active = this.stages.getStage();
    for (const id of STAGE_ORDER) {
      const btn = document.createElement("button");
      btn.className = "stage-pill";
      if (id === active) btn.classList.add("active");
      if (this.clearedStages.has(id)) btn.classList.add("cleared");
      btn.innerHTML = `<span class="dot"></span>${STAGE_BRIEFINGS[id].shortName}`;
      btn.addEventListener("click", () => {
        this.audio.play("click");
        this.selectStage(id, true);
      });
      nav.appendChild(btn);
    }
  }
  renderInspectorControls() {
    const stage = this.stages.getStage();
    const b = STAGE_BRIEFINGS[stage];
    document.getElementById("pane-stage-tag").textContent = b.tag;
    document.getElementById("pane-score-tag").textContent = `SCORE: ${this.score}`;
    document.getElementById("stage-title").textContent = b.title;
    document.getElementById("stage-goal").textContent = b.goal;
    const container = document.getElementById("stage-controls");
    container.innerHTML = "";
    const makeSlider = (label, hint, min, max, step, value, fmt, onChange) => {
      const card = document.createElement("div");
      card.className = "ctrl-card";
      const valSpan = document.createElement("span");
      valSpan.className = "ctrl-val";
      valSpan.textContent = fmt(value);
      const row = document.createElement("div");
      row.className = "ctrl-row";
      const lbl = document.createElement("span");
      lbl.textContent = label;
      row.append(lbl, valSpan);
      const input = document.createElement("input");
      input.type = "range";
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(value);
      input.addEventListener("input", () => {
        const v = parseFloat(input.value);
        valSpan.textContent = fmt(v);
        onChange(v);
        this.audio.play("tick", { volume: 0.25 });
        this.stages.applyStageState(this.camera);
        this.refreshDiagnosticsUI();
      });
      const hintEl = document.createElement("div");
      hintEl.className = "ctrl-hint";
      hintEl.textContent = hint;
      card.append(row, input, hintEl);
      container.appendChild(card);
    };
    if (stage === "projection") {
      makeSlider(
        "Camera Field of View (FOV)",
        "Lower the wide fish-eye distortion into a natural 44\xB0\u201356\xB0 studio lens.",
        30,
        105,
        1,
        this.stages.s1.fov,
        (v) => `${Math.round(v)}\xB0`,
        (v) => {
          this.stages.s1.fov = v;
        }
      );
      makeSlider(
        "Vertex Projection Skew",
        "Center the shear matrix back to 0.00 so vertical edges stand straight.",
        -0.5,
        0.5,
        0.01,
        this.stages.s1.skew,
        (v) => v.toFixed(2),
        (v) => {
          this.stages.s1.skew = v;
        }
      );
      makeSlider(
        "Near Clip Distance",
        "Pull the near clip plane closer (\u2264 0.65m) so the front tower stops slicing off.",
        0.1,
        4,
        0.05,
        this.stages.s1.nearClip,
        (v) => `${v.toFixed(2)}m`,
        (v) => {
          this.stages.s1.nearClip = v;
        }
      );
    } else if (stage === "zbuffer") {
      makeSlider(
        "Back Plate Depth (Cyan)",
        "Push the largest cyan plate farthest back (negative Z).",
        -0.28,
        0.28,
        0.01,
        this.stages.s2.backZ,
        (v) => `${v.toFixed(2)}`,
        (v) => {
          this.stages.s2.backZ = v;
        }
      );
      makeSlider(
        "Mid Frame Depth (Amber)",
        "Place the amber frame cleanly in the middle between Back and Front.",
        -0.28,
        0.28,
        0.01,
        this.stages.s2.midZ,
        (v) => `${v.toFixed(2)}`,
        (v) => {
          this.stages.s2.midZ = v;
        }
      );
      makeSlider(
        "Front Emblem Depth (Emerald)",
        "Bring the smallest emerald seal forward so it never ties with Mid.",
        -0.28,
        0.28,
        0.01,
        this.stages.s2.frontZ,
        (v) => `${v.toFixed(2)}`,
        (v) => {
          this.stages.s2.frontZ = v;
        }
      );
      const precCard = document.createElement("div");
      precCard.className = "ctrl-card";
      precCard.innerHTML = `<div class="ctrl-row"><span>Z-Buffer Precision</span><span class="ctrl-val" id="prec-val">${this.stages.s2.precisionBits}-bit</span></div>`;
      const seg = document.createElement("div");
      seg.className = "seg-group";
      [8, 16, 24].forEach((bits) => {
        const bEl = document.createElement("button");
        bEl.className = "seg-btn" + (this.stages.s2.precisionBits === bits ? " active" : "");
        bEl.textContent = `${bits}-bit`;
        bEl.addEventListener("click", () => {
          this.stages.s2.precisionBits = bits;
          this.audio.play("toggle");
          this.stages.applyStageState(this.camera);
          this.renderInspectorControls();
          this.refreshDiagnosticsUI();
        });
        seg.appendChild(bEl);
      });
      const pHint = document.createElement("div");
      pHint.className = "ctrl-hint";
      pHint.textContent = "Higher bit-depth gives the GPU millions of depth steps to prevent Z-fighting.";
      precCard.append(seg, pHint);
      container.appendChild(precCard);
    } else if (stage === "normals") {
      const card = document.createElement("div");
      card.className = "ctrl-card";
      card.innerHTML = `<div class="ctrl-row"><span>Crystal Surface Normals</span><span class="ctrl-val">Tap 3D Faces or Buttons</span></div>`;
      const grid = document.createElement("div");
      grid.className = "face-grid";
      this.stages.s3.inverted.forEach((isInv, idx) => {
        const fb = document.createElement("button");
        fb.className = "face-btn" + (isInv ? "" : " clean");
        fb.innerHTML = `<span>Face #${idx + 1}</span><span>${isInv ? "INVERTED" : "CLEAN"}</span>`;
        fb.addEventListener("click", () => {
          const nowClean = this.stages.flipStage3Face(idx);
          this.audio.play(nowClean ? "flip" : "error");
          this.renderInspectorControls();
          this.refreshDiagnosticsUI();
        });
        grid.appendChild(fb);
      });
      const arrowToggle = document.createElement("button");
      arrowToggle.className = "seg-btn" + (this.stages.s3.showArrows ? " active" : "");
      arrowToggle.style.marginTop = "4px";
      arrowToggle.textContent = this.stages.s3.showArrows ? "Normal Vector Arrows: VISIBLE" : "Normal Vector Arrows: HIDDEN";
      arrowToggle.addEventListener("click", () => {
        this.stages.s3.showArrows = !this.stages.s3.showArrows;
        this.audio.play("toggle");
        this.stages.applyStageState(this.camera);
        this.renderInspectorControls();
      });
      const hint = document.createElement("div");
      hint.className = "ctrl-hint";
      hint.textContent = "Red arrows point inward (dark face). Flip every face outward (green) so light shades it smoothly!";
      card.append(grid, arrowToggle, hint);
      container.appendChild(card);
    } else if (stage === "raytracing") {
      makeSlider(
        "Light Emitter Angle",
        "Aim the primary cyan light ray toward Mirror M1.",
        -55,
        55,
        1,
        this.stages.s4.emitterAngle,
        (v) => `${Math.round(v)}\xB0`,
        (v) => {
          this.stages.s4.emitterAngle = v;
          this.checkRayLockSound();
        }
      );
      makeSlider(
        "Mirror M1 Angle",
        "Reflect the cyan ray across the studio toward Mirror M2.",
        -65,
        65,
        1,
        this.stages.s4.mirrorAAngle,
        (v) => `${Math.round(v)}\xB0`,
        (v) => {
          this.stages.s4.mirrorAAngle = v;
          this.checkRayLockSound();
        }
      );
      makeSlider(
        "Mirror M2 Angle",
        "Bounce the amber ray cleanly into the glowing Crystal Core.",
        -75,
        65,
        1,
        this.stages.s4.mirrorBAngle,
        (v) => `${Math.round(v)}\xB0`,
        (v) => {
          this.stages.s4.mirrorBAngle = v;
          this.checkRayLockSound();
        }
      );
      makeSlider(
        "Area-Light Shadow Softness",
        "Widen the virtual studio light radius (\u2265 55%) to feather the harsh shadow edge.",
        0,
        100,
        1,
        this.stages.s4.shadowSoftness,
        (v) => `${Math.round(v)}%`,
        (v) => {
          this.stages.s4.shadowSoftness = v;
        }
      );
    }
  }
  checkRayLockSound() {
    this.stages.applyStageState(this.camera);
    if (this.stages.s4.rayHitsTarget && !this.prevRayHit) {
      this.audio.play("ray");
      this.showToast("Ray Bounce Locked onto Crystal Core!");
    }
    this.prevRayHit = this.stages.s4.rayHitsTarget;
  }
  refreshDiagnosticsUI() {
    const checks = this.stages.getDiagnostics();
    const list = document.getElementById("diag-list");
    list.innerHTML = "";
    for (const c of checks) {
      const row = document.createElement("div");
      row.className = "diag-item " + (c.ok ? "ok" : "glitch");
      row.innerHTML = `<span>${c.label}</span><span class="diag-status">${c.ok ? "\u2713 " : "\u26A0 "}${c.detail}</span>`;
      list.appendChild(row);
    }
    const allOk = checks.every((c) => c.ok);
    const verifyBtn = document.getElementById("btn-verify");
    verifyBtn.classList.toggle("ready", allOk);
    verifyBtn.textContent = allOk ? "\u2713 Verify Pipeline & Render Clean Frame" : "Verify Pipeline (Fix Amber Glitches First)";
  }
  handleViewportTap(clientX, clientY) {
    if (this.stages.getStage() !== "normals") return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = (clientX - rect.left) / rect.width * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.stages.getStage3Pickables(), false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.stage3FaceIndex;
      if (typeof idx === "number") {
        const nowClean = this.stages.flipStage3Face(idx);
        this.audio.play(nowClean ? "flip" : "error");
        this.showToast(nowClean ? `Face #${idx + 1} Normal Flipped Outward!` : `Face #${idx + 1} Inverted`);
        this.renderInspectorControls();
        this.refreshDiagnosticsUI();
      }
    }
  }
  toggleWireframe() {
    this.wireframe = !this.wireframe;
    this.stages.setWireframe(this.wireframe);
    this.audio.play("toggle");
    const btn = document.getElementById("btn-wireframe");
    btn.textContent = this.wireframe ? "Wireframe: ON" : "Wireframe: OFF";
    btn.classList.toggle("active", this.wireframe);
    document.getElementById("vp-mode-chip").textContent = this.wireframe ? "VIEW: WIREFRAME MESH" : "VIEW: RENDERED SOLID";
  }
  toggleSplitView() {
    this.splitView = !this.splitView;
    this.workspaceEl.classList.toggle("single-view", !this.splitView);
    this.audio.play("click");
    const btn = document.getElementById("btn-split");
    btn.textContent = this.splitView ? "Split View: ON" : "Split View: OFF";
    btn.classList.toggle("active", this.splitView);
    this.handleResize();
  }
  verifyCurrentStage() {
    const stage = this.stages.getStage();
    if (!this.stages.isStageClean(stage)) {
      this.audio.play("error");
      this.showToast("Some pipeline checks still have glitches \u2014 check the amber badges!");
      return false;
    }
    const firstClear = !this.clearedStages.has(stage);
    this.clearedStages.add(stage);
    if (firstClear) {
      this.score += 250;
    }
    this.audio.play("fanfare");
    this.renderStageNav();
    document.getElementById("pane-score-tag").textContent = `SCORE: ${this.score}`;
    this.persistSave();
    this.showStageCelebration(stage);
    return true;
  }
  showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    this.toastTimer = 2.6;
  }
  handleResize() {
    if (!this.renderer || !this.camera) return;
    const rect = this.viewportEl.getBoundingClientRect();
    const w = Math.max(160, Math.floor(rect.width));
    const h = Math.max(160, Math.floor(rect.height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.inspector2d?.resize();
  }
  stepSimulation(dt) {
    if (this.paused) return;
    this.elapsed += dt;
    this.stages.update(dt);
    if (this.screen === "title") {
      const a = this.elapsed * 0.25;
      this.camera.position.set(Math.cos(a) * 5.6, 3.1, Math.sin(a) * 5.6);
      this.camera.lookAt(0, 1.35, 0);
    } else {
      this.controls.update();
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        document.getElementById("toast")?.classList.remove("show");
      }
    }
  }
  loop(nowMs) {
    requestAnimationFrame((t) => this.loop(t));
    this.timer.update(nowMs);
    const rawDt = this.timer.getDelta();
    const dt = Math.min(Math.max(rawDt, 1e-3), 0.05);
    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);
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
        emitterPos: { x: this.stages.s4EmitterPos.x, z: this.stages.s4EmitterPos.z }
      });
    }
    this.fpsAccumTime += rawDt;
    this.fpsFrames++;
    if (this.fpsAccumTime >= 0.35) {
      const avgDt = this.fpsAccumTime / Math.max(1, this.fpsFrames);
      this.fps = Math.min(120, Math.max(1, Math.round(1 / Math.max(avgDt, 1e-3))));
      this.frameMs = Math.round(avgDt * 1e3 * 10) / 10;
      const fpsEl = document.getElementById("fps-val");
      const msEl = document.getElementById("ms-val");
      if (fpsEl) fpsEl.textContent = `${this.fps} FPS`;
      if (msEl) msEl.textContent = `${this.frameMs.toFixed(1)} ms`;
      this.fpsAccumTime = 0;
      this.fpsFrames = 0;
    }
    this.syncWindowGameState();
  }
  syncWindowGameState() {
    if (!window.game) return;
    const stage = this.stages.getStage();
    const clean = this.stages.isStageClean(stage);
    const s = {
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
        stageClean: clean
      }
    };
    window.game.state = s;
  }
  exposeWindowGame() {
    window.game = {
      state: {
        screen: "title",
        score: 0,
        lives: 3,
        stage: "projection",
        stageIndex: 0,
        wireframe: false,
        splitView: true,
        clearedStages: [],
        allDiagnosticsClean: false,
        fps: 60,
        frameMs: 16.6,
        player: { stage: "projection", wireframe: false, stageClean: false }
      },
      sim: (seconds) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(1 / 60);
        }
        this.syncWindowGameState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      selectStage: (id) => {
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
      }
    };
  }
};
var studio = new ShaderPipelineStudio();
void studio.boot();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL21haW4udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvZWR1Y2F0aW9uLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9pbnNwZWN0b3IyZC50cyIsICIuLi9zcmMvc3RhZ2VzL1N0YWdlTWFuYWdlci50cyIsICIuLi9zcmMvc2hhZGVyV2FybXVwLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBPcmJpdENvbnRyb2xzIH0gZnJvbSAndGhyZWUvYWRkb25zL2NvbnRyb2xzL09yYml0Q29udHJvbHMuanMnO1xuaW1wb3J0IHsgR0xURkxvYWRlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9sb2FkZXJzL0dMVEZMb2FkZXIuanMnO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuaW1wb3J0IHR5cGUgeyBTYXZlUHJvZ3Jlc3MsIFN0YWdlSWQsIFN0dWRpb0dhbWVTdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHtcbiAgR0xPU1NBUllfRU5UUklFUyxcbiAgU1RBR0VfQlJJRUZJTkdTLFxuICBTVEFHRV9PUkRFUixcbiAgVFVUT1JJQUxfU1RFUFMsXG59IGZyb20gJy4vZWR1Y2F0aW9uJztcbmltcG9ydCB7IFN0dWRpb0F1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBJbnNwZWN0b3IyRCB9IGZyb20gJy4vaW5zcGVjdG9yMmQnO1xuaW1wb3J0IHsgU3RhZ2VNYW5hZ2VyIH0gZnJvbSAnLi9zdGFnZXMvU3RhZ2VNYW5hZ2VyJztcbmltcG9ydCB7IHdhcm11cFNoYWRlcnMgfSBmcm9tICcuL3NoYWRlcldhcm11cCc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZVByb2dyZXNzID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBjbGVhcmVkU3RhZ2VzOiBbXSxcbiAgY3VycmVudFN0YWdlOiAncHJvamVjdGlvbicsXG4gIHNjb3JlOiAwLFxuICB0dXRvcmlhbERvbmU6IGZhbHNlLFxufTtcblxuY2xhc3MgU2hhZGVyUGlwZWxpbmVTdHVkaW8ge1xuICBwcml2YXRlIGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aHJlZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnNwZWN0b3JDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zcGVjdG9yLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHdvcmtzcGFjZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dvcmtzcGFjZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZpZXdwb3J0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmlld3BvcnQtcGFuZScpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcmVuZGVyZXIhOiBUSFJFRS5XZWJHTFJlbmRlcmVyO1xuICBwcml2YXRlIHNjZW5lITogVEhSRUUuU2NlbmU7XG4gIHByaXZhdGUgY2FtZXJhITogVEhSRUUuUGVyc3BlY3RpdmVDYW1lcmE7XG4gIHByaXZhdGUgY29udHJvbHMhOiBPcmJpdENvbnRyb2xzO1xuICBwcml2YXRlIHRpbWVyID0gbmV3IFRIUkVFLlRpbWVyKCk7XG4gIHByaXZhdGUgcmF5Y2FzdGVyID0gbmV3IFRIUkVFLlJheWNhc3RlcigpO1xuICBwcml2YXRlIHBvaW50ZXIgPSBuZXcgVEhSRUUuVmVjdG9yMigpO1xuXG4gIHByaXZhdGUgc3RhZ2VzITogU3RhZ2VNYW5hZ2VyO1xuICBwcml2YXRlIGluc3BlY3RvcjJkITogSW5zcGVjdG9yMkQ7XG4gIHByaXZhdGUgYXVkaW8gPSBuZXcgU3R1ZGlvQXVkaW8oKTtcblxuICBwcml2YXRlIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHdpcmVmcmFtZSA9IGZhbHNlO1xuICBwcml2YXRlIHNwbGl0VmlldyA9IHRydWU7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGNsZWFyZWRTdGFnZXMgPSBuZXcgU2V0PFN0YWdlSWQ+KCk7XG4gIHByaXZhdGUgc2VlbkJyaWVmaW5ncyA9IG5ldyBTZXQ8U3RhZ2VJZD4oKTtcbiAgcHJpdmF0ZSB0dXRvcmlhbERvbmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0dXRvcmlhbEluZGV4ID0gMDtcblxuICBwcml2YXRlIGZwcyA9IDYwO1xuICBwcml2YXRlIGZyYW1lTXMgPSAxNi42O1xuICBwcml2YXRlIGZwc0FjY3VtVGltZSA9IDA7XG4gIHByaXZhdGUgZnBzRnJhbWVzID0gMDtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBwcmV2UmF5SGl0ID0gZmFsc2U7XG4gIHByaXZhdGUgdG9hc3RUaW1lciA9IDA7XG5cbiAgLy8gUG9pbnRlciB0YXAgZGV0ZWN0aW9uIChkaXN0aW5ndWlzaCBjbGljayBmcm9tIG9yYml0IGRyYWcpXG4gIHByaXZhdGUgZG93blBvcyA9IHsgeDogMCwgeTogMCB9O1xuXG4gIGFzeW5jIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5pbml0VGhyZWUoKTtcbiAgICB0aGlzLmluc3BlY3RvcjJkID0gbmV3IEluc3BlY3RvcjJEKHRoaXMuaW5zcGVjdG9yQ2FudmFzKTtcbiAgICB0aGlzLnN0YWdlcyA9IG5ldyBTdGFnZU1hbmFnZXIoKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnN0YWdlcy5yb290KTtcblxuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMuYmluZFVJKCk7XG4gICAgdGhpcy5leHBvc2VXaW5kb3dHYW1lKCk7XG5cbiAgICBjb25zdCBbc2F2ZWRdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgdGhpcy5oeWRyYXRlU2F2ZSgpLFxuICAgICAgdGhpcy5sb2FkU3R1ZGlvQXNzZXRzKCksXG4gICAgICB0aGlzLmF1ZGlvLmluaXQoKSxcbiAgICBdKTtcblxuICAgIHRoaXMuY2xlYXJlZFN0YWdlcyA9IG5ldyBTZXQoc2F2ZWQuY2xlYXJlZFN0YWdlcyk7XG4gICAgdGhpcy5zY29yZSA9IHNhdmVkLnNjb3JlO1xuICAgIHRoaXMudHV0b3JpYWxEb25lID0gc2F2ZWQudHV0b3JpYWxEb25lO1xuICAgIHRoaXMuc2VsZWN0U3RhZ2Uoc2F2ZWQuY3VycmVudFN0YWdlLCBmYWxzZSk7XG5cbiAgICAvLyBBc3luYyBXZWJHTDIgc2hhZGVyIHdhcm0tdXAgYmVoaW5kIFN0YXJ0IGdhdGVcbiAgICBhd2FpdCB3YXJtdXBTaGFkZXJzKHtcbiAgICAgIHJlbmRlcmVyOiB0aGlzLnJlbmRlcmVyLFxuICAgICAgc2NlbmU6IHRoaXMuc2NlbmUsXG4gICAgICBjYW1lcmE6IHRoaXMuY2FtZXJhLFxuICAgIH0pO1xuXG4gICAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgc3RhcnRCdG4uZGlzYWJsZWQgPSBmYWxzZTtcbiAgICBzdGFydEJ0bi5kYXRhc2V0LmdhdGUgPSAncmVhZHknO1xuICAgIHN0YXJ0QnRuLnRleHRDb250ZW50ID0gdGhpcy5jbGVhcmVkU3RhZ2VzLnNpemUgPiAwID8gJ1Jlc3VtZSBTdHVkaW8gTGFiJyA6ICdFbnRlciBTaGFkZXIgU3R1ZGlvJztcblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHtcbiAgICAgIHNoYWRlcl9zdHVkaW9fc2F2ZTogdGhpcy5idWlsZFNhdmVTbmFwc2hvdCgpLFxuICAgIH0pLCB7IGludGVydmFsTXM6IDEyMDAwIH0pO1xuXG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHQpID0+IHRoaXMubG9vcCh0KSk7XG4gIH1cblxuICBwcml2YXRlIGluaXRUaHJlZSgpOiB2b2lkIHtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IFRIUkVFLldlYkdMUmVuZGVyZXIoe1xuICAgICAgY2FudmFzOiB0aGlzLmNhbnZhcyxcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnLFxuICAgIH0pO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0UGl4ZWxSYXRpbyhNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKSk7XG4gICAgdGhpcy5yZW5kZXJlci5vdXRwdXRDb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZyA9IFRIUkVFLkFDRVNGaWxtaWNUb25lTWFwcGluZztcbiAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nRXhwb3N1cmUgPSAxLjA4O1xuICAgIHRoaXMucmVuZGVyZXIuc2hhZG93TWFwLmVuYWJsZWQgPSB0cnVlO1xuICAgIHRoaXMucmVuZGVyZXIuc2hhZG93TWFwLnR5cGUgPSBUSFJFRS5QQ0ZTaGFkb3dNYXA7XG5cbiAgICB0aGlzLnNjZW5lID0gbmV3IFRIUkVFLlNjZW5lKCk7XG4gICAgdGhpcy5zY2VuZS5iYWNrZ3JvdW5kID0gbmV3IFRIUkVFLkNvbG9yKCcjMDkwZTE4Jyk7XG4gICAgdGhpcy5zY2VuZS5mb2cgPSBuZXcgVEhSRUUuRm9nRXhwMignIzA5MGUxOCcsIDAuMDQyKTtcblxuICAgIHRoaXMuY2FtZXJhID0gbmV3IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhKDQ4LCAxNiAvIDksIDAuMTUsIDYwKTtcbiAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoNC4zLCAzLjI1LCA1LjIpO1xuXG4gICAgdGhpcy5jb250cm9scyA9IG5ldyBPcmJpdENvbnRyb2xzKHRoaXMuY2FtZXJhLCB0aGlzLmNhbnZhcyk7XG4gICAgdGhpcy5jb250cm9scy5lbmFibGVEYW1waW5nID0gdHJ1ZTtcbiAgICB0aGlzLmNvbnRyb2xzLmRhbXBpbmdGYWN0b3IgPSAwLjA3O1xuICAgIHRoaXMuY29udHJvbHMudGFyZ2V0LnNldCgwLCAxLjM1LCAwKTtcbiAgICB0aGlzLmNvbnRyb2xzLm1pbkRpc3RhbmNlID0gMi44O1xuICAgIHRoaXMuY29udHJvbHMubWF4RGlzdGFuY2UgPSAxMi4wO1xuICAgIHRoaXMuY29udHJvbHMubWF4UG9sYXJBbmdsZSA9IE1hdGguUEkgKiAwLjQ4NTtcblxuICAgIC8vIEJhbGFuY2VkIDMtcG9pbnQgc3R1ZGlvIGxpZ2h0aW5nIHJpZyAoY29uc3RhbnQgbGlnaHQgY291bnQhKVxuICAgIGNvbnN0IGhlbWkgPSBuZXcgVEhSRUUuSGVtaXNwaGVyZUxpZ2h0KDB4Y2JlOGZmLCAweDFlMjkzYiwgMS40NSk7XG4gICAgdGhpcy5zY2VuZS5hZGQoaGVtaSk7XG5cbiAgICBjb25zdCBrZXkgPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgweGZmZmZmZiwgMi41KTtcbiAgICBrZXkucG9zaXRpb24uc2V0KDUuNSwgOC41LCA2LjApO1xuICAgIGtleS5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICBrZXkuc2hhZG93Lm1hcFNpemUuc2V0KDEwMjQsIDEwMjQpO1xuICAgIGtleS5zaGFkb3cuY2FtZXJhLm5lYXIgPSAxO1xuICAgIGtleS5zaGFkb3cuY2FtZXJhLmZhciA9IDI0O1xuICAgIGtleS5zaGFkb3cuY2FtZXJhLmxlZnQgPSAtNjtcbiAgICBrZXkuc2hhZG93LmNhbWVyYS5yaWdodCA9IDY7XG4gICAga2V5LnNoYWRvdy5jYW1lcmEudG9wID0gNjtcbiAgICBrZXkuc2hhZG93LmNhbWVyYS5ib3R0b20gPSAtNjtcbiAgICBrZXkuc2hhZG93LmJpYXMgPSAtMC4wMDA1O1xuICAgIHRoaXMuc2NlbmUuYWRkKGtleSk7XG5cbiAgICBjb25zdCByaW0gPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgweDIyZDNlZSwgMC45NSk7XG4gICAgcmltLnBvc2l0aW9uLnNldCgtNS4wLCA0LjUsIC01LjApO1xuICAgIHRoaXMuc2NlbmUuYWRkKHJpbSk7XG5cbiAgICAvLyBTdWJ0bGUgYXRtb3NwaGVyaWMgZ3JhZGllbnQgc2t5IGRvbWVcbiAgICBjb25zdCBza3lNYXQgPSBuZXcgVEhSRUUuU2hhZGVyTWF0ZXJpYWwoe1xuICAgICAgc2lkZTogVEhSRUUuQmFja1NpZGUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIHVuaWZvcm1zOiB7XG4gICAgICAgIHVaZW5pdGg6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcignIzA5MTMyNicpIH0sXG4gICAgICAgIHVIb3Jpem9uOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyMxMzIyMzgnKSB9LFxuICAgICAgICB1R3JvdW5kOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyMwNzBiMTInKSB9LFxuICAgICAgfSxcbiAgICAgIHZlcnRleFNoYWRlcjogYFxuICAgICAgICB2YXJ5aW5nIHZlYzMgdkRpcjtcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIHZEaXIgPSBub3JtYWxpemUocG9zaXRpb24pO1xuICAgICAgICAgIGdsX1Bvc2l0aW9uID0gcHJvamVjdGlvbk1hdHJpeCAqIG1vZGVsVmlld01hdHJpeCAqIHZlYzQocG9zaXRpb24sIDEuMCk7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgICBmcmFnbWVudFNoYWRlcjogYFxuICAgICAgICB1bmlmb3JtIHZlYzMgdVplbml0aDtcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVIb3Jpem9uO1xuICAgICAgICB1bmlmb3JtIHZlYzMgdUdyb3VuZDtcbiAgICAgICAgdmFyeWluZyB2ZWMzIHZEaXI7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICBmbG9hdCBoID0gY2xhbXAodkRpci55LCAtMS4wLCAxLjApO1xuICAgICAgICAgIHZlYzMgY29sID0gaCA+PSAwLjBcbiAgICAgICAgICAgID8gbWl4KHVIb3Jpem9uLCB1WmVuaXRoLCBwb3cobWF4KGgsIDAuMDAwMSksIDAuNikpXG4gICAgICAgICAgICA6IG1peCh1SG9yaXpvbiwgdUdyb3VuZCwgcG93KG1heCgtaCwgMC4wMDAxKSwgMC41KSk7XG4gICAgICAgICAgZ2xfRnJhZ0NvbG9yID0gdmVjNChjb2wsIDEuMCk7XG4gICAgICAgICAgI2luY2x1ZGUgPHRvbmVtYXBwaW5nX2ZyYWdtZW50PlxuICAgICAgICAgICNpbmNsdWRlIDxjb2xvcnNwYWNlX2ZyYWdtZW50PlxuICAgICAgICB9XG4gICAgICBgLFxuICAgIH0pO1xuICAgIHRoaXMuc2NlbmUuYWRkKG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSgzMiwgMjQsIDE2KSwgc2t5TWF0KSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdXZWJHTCBjb250ZXh0IGxvc3QgXHUyMDE0IHBsZWFzZSByZWxvYWQgaWYgZnJvemVuLicpO1xuICAgIH0pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLmhhbmRsZVJlc2l6ZSgpKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgbG9hZFN0dWRpb0Fzc2V0cygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICAvLyAxLiBTdHVkaW8gZmxvb3Igd2l0aCBnZW5lcmF0ZWQgYmx1ZXByaW50IGdyaWQgdGV4dHVyZVxuICAgIGNvbnN0IHRleExvYWRlciA9IG5ldyBUSFJFRS5UZXh0dXJlTG9hZGVyKCk7XG4gICAgY29uc3QgZmxvb3JUZXggPSBhd2FpdCB0ZXhMb2FkZXIubG9hZEFzeW5jKCdhc3NldHMvdGV4dHVyZXMvc3R1ZGlvX2Zsb29yX2dyaWQucG5nJykuY2F0Y2goKCkgPT4gbnVsbCk7XG4gICAgaWYgKGZsb29yVGV4KSB7XG4gICAgICBmbG9vclRleC5jb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgICBmbG9vclRleC53cmFwUyA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICAgICAgZmxvb3JUZXgud3JhcFQgPSBUSFJFRS5SZXBlYXRXcmFwcGluZztcbiAgICAgIGZsb29yVGV4LnJlcGVhdC5zZXQoOSwgOSk7XG4gICAgfVxuICAgIGNvbnN0IGZsb29yTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiBmbG9vclRleCA/IDB4ZmZmZmZmIDogMHgxNjFiMjQsXG4gICAgICBtYXA6IGZsb29yVGV4ID8/IHVuZGVmaW5lZCxcbiAgICAgIHJvdWdobmVzczogMC43MixcbiAgICAgIG1ldGFsbmVzczogMC4yMixcbiAgICB9KTtcbiAgICBjb25zdCBmbG9vciA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDQ2LCA0NiksIGZsb29yTWF0KTtcbiAgICBmbG9vci5yb3RhdGlvbi54ID0gLU1hdGguUEkgLyAyO1xuICAgIGZsb29yLnBvc2l0aW9uLnkgPSAwO1xuICAgIGZsb29yLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMuc2NlbmUuYWRkKGZsb29yKTtcblxuICAgIC8vIDIuIEJsZW5kZXIgLmdsYiBTdHVkaW8gVHVybnRhYmxlIFBlZGVzdGFsXG4gICAgY29uc3QgZ2x0ZkxvYWRlciA9IG5ldyBHTFRGTG9hZGVyKCk7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGdsdGYgPSBhd2FpdCBnbHRmTG9hZGVyLmxvYWRBc3luYygnYXNzZXRzL21vZGVscy9zdHVkaW9fcGVkZXN0YWwuZ2xiJyk7XG4gICAgICBnbHRmLnNjZW5lLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLk1lc2gpIHtcbiAgICAgICAgICBvYmouY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICAgICAgb2JqLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHRoaXMuc2NlbmUuYWRkKGdsdGYuc2NlbmUpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU2FmZSBmYWxsYmFjayBpZiBHTEIgZmFpbHNcbiAgICAgIGNvbnN0IGZhbGxiYWNrID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICAgIG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KDMuMiwgMy40LCAwLjM2LCAyNCksXG4gICAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDE4MjIzNCwgbWV0YWxuZXNzOiAwLjUsIHJvdWdobmVzczogMC4zNSB9KSxcbiAgICAgICk7XG4gICAgICBmYWxsYmFjay5wb3NpdGlvbi55ID0gMC4xODtcbiAgICAgIGZhbGxiYWNrLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgdGhpcy5zY2VuZS5hZGQoZmFsbGJhY2spO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTxTYXZlUHJvZ3Jlc3M+IHtcbiAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlUHJvZ3Jlc3M+IHwgbnVsbD4oJ3NoYWRlcl9zdHVkaW9fc2F2ZScsIG51bGwpO1xuICAgIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSByZXR1cm4geyAuLi5ERUZBVUxUX1NBVkUgfTtcbiAgICBjb25zdCB2YWxpZFN0YWdlcyA9IEFycmF5LmlzQXJyYXkocmF3LmNsZWFyZWRTdGFnZXMpXG4gICAgICA/IHJhdy5jbGVhcmVkU3RhZ2VzLmZpbHRlcigocyk6IHMgaXMgU3RhZ2VJZCA9PiBTVEFHRV9PUkRFUi5pbmNsdWRlcyhzIGFzIFN0YWdlSWQpKVxuICAgICAgOiBbXTtcbiAgICBjb25zdCBjdXIgPSBTVEFHRV9PUkRFUi5pbmNsdWRlcyhyYXcuY3VycmVudFN0YWdlIGFzIFN0YWdlSWQpXG4gICAgICA/IChyYXcuY3VycmVudFN0YWdlIGFzIFN0YWdlSWQpXG4gICAgICA6ICdwcm9qZWN0aW9uJztcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGNsZWFyZWRTdGFnZXM6IHZhbGlkU3RhZ2VzLFxuICAgICAgY3VycmVudFN0YWdlOiBjdXIsXG4gICAgICBzY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5zY29yZSkgPyBOdW1iZXIocmF3LnNjb3JlKSA6IDAsXG4gICAgICB0dXRvcmlhbERvbmU6IEJvb2xlYW4ocmF3LnR1dG9yaWFsRG9uZSksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTYXZlU25hcHNob3QoKTogU2F2ZVByb2dyZXNzIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGNsZWFyZWRTdGFnZXM6IEFycmF5LmZyb20odGhpcy5jbGVhcmVkU3RhZ2VzKSxcbiAgICAgIGN1cnJlbnRTdGFnZTogdGhpcy5zdGFnZXMuZ2V0U3RhZ2UoKSxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgdHV0b3JpYWxEb25lOiB0aGlzLnR1dG9yaWFsRG9uZSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0U2F2ZSgpOiB2b2lkIHtcbiAgICB2b2lkIHNhdmVTdGF0ZSgnc2hhZGVyX3N0dWRpb19zYXZlJywgdGhpcy5idWlsZFNhdmVTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFVJKCk6IHZvaWQge1xuICAgIC8vIERldmljZS1hd2FyZSBvcmJpdCBoaW50XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGNvbnN0IGhpbnRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2cC1vcmJpdC1oaW50Jyk7XG4gICAgaWYgKGhpbnRFbCAmJiBpc0NvYXJzZSkge1xuICAgICAgaGludEVsLnRleHRDb250ZW50ID0gJ0RyYWcgdG8gT3JiaXQgXHUyMDIyIFBpbmNoIHRvIFpvb20gXHUyMDIyIFRhcCBGYWNlcyBpbiBTdGFnZSAzJztcbiAgICB9XG5cbiAgICAvLyBTdGFydCBCdXR0b25cbiAgICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3RhcnRHYW1lKCkpO1xuXG4gICAgLy8gVG9wIGJhciBhY3Rpb25zXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sZWFybicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuc2hvd1N0YWdlQnJpZWZpbmcodGhpcy5zdGFnZXMuZ2V0U3RhZ2UoKSk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1tb2RhbCcpPy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWdsb3NzYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LW1vZGFsJyk/LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgbXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIGNvbnN0IHN5bmNNdXRlTGFiZWwgPSAoKSA9PiB7XG4gICAgICBtdXRlQnRuLnRleHRDb250ZW50ID0gdGhpcy5hdWRpby5pc011dGVkKCkgPyAnQXVkaW86IE9GRicgOiAnQXVkaW86IE9OJztcbiAgICAgIG11dGVCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgIXRoaXMuYXVkaW8uaXNNdXRlZCgpKTtcbiAgICB9O1xuICAgIHN5bmNNdXRlTGFiZWwoKTtcbiAgICBtdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICBzeW5jTXV0ZUxhYmVsKCk7XG4gICAgfSk7XG5cbiAgICAvLyBWaWV3cG9ydCB0b29sYmFyXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi13aXJlZnJhbWUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnRvZ2dsZVdpcmVmcmFtZSgpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNwbGl0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy50b2dnbGVTcGxpdFZpZXcoKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldC1jYW0nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnJlc2V0Q2FtZXJhRm9yU3RhZ2UodGhpcy5zdGFnZXMuZ2V0U3RhZ2UoKSk7XG4gICAgfSk7XG5cbiAgICAvLyBWZXJpZnkgUGlwZWxpbmUgQ1RBXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi12ZXJpZnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnZlcmlmeUN1cnJlbnRTdGFnZSgpO1xuICAgIH0pO1xuXG4gICAgLy8gM0QgVmlld3BvcnQgcmF5Y2FzdCBjbGljayBmb3IgU3RhZ2UgMyBpbnZlcnRlZCBmYWNlIGZsaXBwaW5nXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgdGhpcy5kb3duUG9zID0geyB4OiBlLmNsaWVudFgsIHk6IGUuY2xpZW50WSB9O1xuICAgIH0pO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZS5jbGllbnRYIC0gdGhpcy5kb3duUG9zLngsIGUuY2xpZW50WSAtIHRoaXMuZG93blBvcy55KTtcbiAgICAgIGlmIChkaXN0ID4gOCkgcmV0dXJuOyAvLyBXYXMgYW4gb3JiaXQgZHJhZ1xuICAgICAgdGhpcy5oYW5kbGVWaWV3cG9ydFRhcChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgKG9yYml0IGNhbWVyYSB3aXRoIEFycm93cy9BL0QsIHRvZ2dsZSB3aXJlZnJhbWUgd2l0aCBXLCBzd2l0Y2ggc3RhZ2VzIHdpdGggMS00KVxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBpZiAoZS5rZXkgPT09ICd3JyB8fCBlLmtleSA9PT0gJ1cnKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlV2lyZWZyYW1lKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgdGhpcy5vcmJpdENhbWVyYVN0ZXAoLTAuMTgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgICB0aGlzLm9yYml0Q2FtZXJhU3RlcCgwLjE4KTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1VwJykge1xuICAgICAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi55ID0gTWF0aC5taW4oNy41LCB0aGlzLmNhbWVyYS5wb3NpdGlvbi55ICsgMC4yNSk7XG4gICAgICAgIHRoaXMuY29udHJvbHMudXBkYXRlKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dEb3duJyB8fCBlLmtleSA9PT0gJ3MnIHx8IGUua2V5ID09PSAnUycpIHtcbiAgICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24ueSA9IE1hdGgubWF4KDAuOCwgdGhpcy5jYW1lcmEucG9zaXRpb24ueSAtIDAuMjUpO1xuICAgICAgICB0aGlzLmNvbnRyb2xzLnVwZGF0ZSgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy50b2dnbGVXaXJlZnJhbWUoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcxJykge1xuICAgICAgICB0aGlzLnNlbGVjdFN0YWdlKCdwcm9qZWN0aW9uJywgdHJ1ZSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RTdGFnZSgnemJ1ZmZlcicsIHRydWUpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzMnKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0U3RhZ2UoJ25vcm1hbHMnLCB0cnVlKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICc0Jykge1xuICAgICAgICB0aGlzLnNlbGVjdFN0YWdlKCdyYXl0cmFjaW5nJywgdHJ1ZSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG9yYml0Q2FtZXJhU3RlcChkZWx0YUFuZ2xlOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBvZmZzZXQgPSB0aGlzLmNhbWVyYS5wb3NpdGlvbi5jbG9uZSgpLnN1Yih0aGlzLmNvbnRyb2xzLnRhcmdldCk7XG4gICAgY29uc3QgY29zID0gTWF0aC5jb3MoZGVsdGFBbmdsZSk7XG4gICAgY29uc3Qgc2luID0gTWF0aC5zaW4oZGVsdGFBbmdsZSk7XG4gICAgY29uc3QgbnggPSBvZmZzZXQueCAqIGNvcyAtIG9mZnNldC56ICogc2luO1xuICAgIGNvbnN0IG56ID0gb2Zmc2V0LnggKiBzaW4gKyBvZmZzZXQueiAqIGNvcztcbiAgICBvZmZzZXQueCA9IG54O1xuICAgIG9mZnNldC56ID0gbno7XG4gICAgdGhpcy5jYW1lcmEucG9zaXRpb24uY29weSh0aGlzLmNvbnRyb2xzLnRhcmdldCkuYWRkKG9mZnNldCk7XG4gICAgdGhpcy5jb250cm9scy51cGRhdGUoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dHYW1lU3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RvZ2dsZScpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LnJlbW92ZSgnb24tdGl0bGUnKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpPy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuXG4gICAgaWYgKCF0aGlzLnR1dG9yaWFsRG9uZSkge1xuICAgICAgdGhpcy50dXRvcmlhbEluZGV4ID0gMDtcbiAgICAgIHRoaXMuc2hvd1R1dG9yaWFsU3RlcCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNob3dTdGFnZUJyaWVmaW5nKHRoaXMuc3RhZ2VzLmdldFN0YWdlKCkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd1R1dG9yaWFsU3RlcCgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbEluZGV4XTtcbiAgICBjb25zdCBtb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LW1vZGFsJykhO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1raWNrZXInKSEudGV4dENvbnRlbnQgPSBzdGVwLmtpY2tlcjtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtdGl0bGUnKSEudGV4dENvbnRlbnQgPSBzdGVwLnRpdGxlO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1ib2R5JykhLmlubmVySFRNTCA9IHN0ZXAuYm9keTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtdm9jYWInKSEuaW5uZXJIVE1MID0gc3RlcC52b2NhYjtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtcmVhbHdvcmxkJykhLnRleHRDb250ZW50ID0gc3RlcC5yZWFsV29ybGQ7XG5cbiAgICBjb25zdCBhY3Rpb25zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWFjdGlvbnMnKSE7XG4gICAgYWN0aW9ucy5pbm5lckhUTUwgPSAnJztcblxuICAgIGNvbnN0IHNraXBCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBza2lwQnRuLmNsYXNzTmFtZSA9ICdidG4tc2Vjb25kYXJ5JztcbiAgICBza2lwQnRuLnRleHRDb250ZW50ID0gJ1NraXAgVHV0b3JpYWwnO1xuICAgIHNraXBCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnR1dG9yaWFsRG9uZSA9IHRydWU7XG4gICAgICBtb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICAgIHRoaXMuc2hvd1N0YWdlQnJpZWZpbmcodGhpcy5zdGFnZXMuZ2V0U3RhZ2UoKSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBuZXh0QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgbmV4dEJ0bi5jbGFzc05hbWUgPSAnYnRuLXByaW1hcnknO1xuICAgIG5leHRCdG4udGV4dENvbnRlbnQgPSBzdGVwLmN0YTtcbiAgICBuZXh0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy50dXRvcmlhbEluZGV4Kys7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbEluZGV4IDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMuc2hvd1R1dG9yaWFsU3RlcCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbERvbmUgPSB0cnVlO1xuICAgICAgICBtb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgICAgICB0aGlzLnNob3dTdGFnZUJyaWVmaW5nKHRoaXMuc3RhZ2VzLmdldFN0YWdlKCkpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgYWN0aW9ucy5hcHBlbmQoc2tpcEJ0biwgbmV4dEJ0bik7XG4gICAgbW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHNob3dTdGFnZUJyaWVmaW5nKHN0YWdlOiBTdGFnZUlkKTogdm9pZCB7XG4gICAgY29uc3QgYiA9IFNUQUdFX0JSSUVGSU5HU1tzdGFnZV07XG4gICAgdGhpcy5zZWVuQnJpZWZpbmdzLmFkZChzdGFnZSk7XG4gICAgY29uc3QgbW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1tb2RhbCcpITtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwta2lja2VyJykhLnRleHRDb250ZW50ID0gYi50YWc7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXRpdGxlJykhLnRleHRDb250ZW50ID0gYi5tb2RhbFRpdGxlO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1ib2R5JykhLnRleHRDb250ZW50ID0gYi5tb2RhbEJvZHk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXZvY2FiJykhLmlubmVySFRNTCA9IGIudm9jYWJIdG1sO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1yZWFsd29ybGQnKSEudGV4dENvbnRlbnQgPSBiLnJlYWxXb3JsZDtcblxuICAgIGNvbnN0IGFjdGlvbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtYWN0aW9ucycpITtcbiAgICBhY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IG9rQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgb2tCdG4uY2xhc3NOYW1lID0gJ2J0bi1wcmltYXJ5JztcbiAgICBva0J0bi50ZXh0Q29udGVudCA9ICdTdGFydCBEZWJ1Z2dpbmcgXHUyMTkyJztcbiAgICBva0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIG1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuICAgIGFjdGlvbnMuYXBwZW5kKG9rQnRuKTtcbiAgICBtb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1N0YWdlQ2VsZWJyYXRpb24oc3RhZ2U6IFN0YWdlSWQpOiB2b2lkIHtcbiAgICBjb25zdCBiID0gU1RBR0VfQlJJRUZJTkdTW3N0YWdlXTtcbiAgICBjb25zdCBpZHggPSBTVEFHRV9PUkRFUi5pbmRleE9mKHN0YWdlKTtcbiAgICBjb25zdCBhbGxDbGVhcmVkID0gdGhpcy5jbGVhcmVkU3RhZ2VzLnNpemUgPj0gU1RBR0VfT1JERVIubGVuZ3RoO1xuICAgIGNvbnN0IG1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSE7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwta2lja2VyJykhLnRleHRDb250ZW50ID0gYWxsQ2xlYXJlZFxuICAgICAgPyAnUElQRUxJTkUgTUFTVEVSRUQgLy8gNjAgRlBTIENMRUFOIFJFTkRFUidcbiAgICAgIDogJ0NMRUFOIEZSQU1FIFZFUklGSUVEIC8vIDYwIEZQUyc7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXRpdGxlJykhLnRleHRDb250ZW50ID0gYWxsQ2xlYXJlZFxuICAgICAgPyAnQWxsIDQgR3JhcGhpY3MgU3RhZ2VzIE1hc3RlcmVkISdcbiAgICAgIDogYCR7Yi50aXRsZX0gXHUyMDE0IENsZWFuIFJlbmRlciFgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1ib2R5JykhLnRleHRDb250ZW50ID0gYWxsQ2xlYXJlZFxuICAgICAgPyBgT3V0c3RhbmRpbmcgd29yaywgUGlwZWxpbmUgQXJ0aXN0ISBZb3UgZGVidWdnZWQgM0QgdmVydGV4IHByb2plY3Rpb24sIFotYnVmZmVyIHNvcnRpbmcsIHN1cmZhY2Ugbm9ybWFscywgYW5kIHJheS10cmFjZWQgcmVmbGVjdGlvbnMgd2l0aCBhIHN0dWRpbyBzY29yZSBvZiAke3RoaXMuc2NvcmV9LiBZb3UgY2FuIGZyZWVseSBqdW1wIHRvIGFueSBzdGFnZSB0byBleHBlcmltZW50IGZ1cnRoZXIuYFxuICAgICAgOiBgRXZlcnkgZ2xpdGNoIGluICR7Yi50aXRsZX0gaXMgZml4ZWQgYW5kIHlvdXIgZnJhbWUgcmVuZGVycyBjbGVhbmx5IGF0IDYwIEZQUyEgUmVhZHkgZm9yIHRoZSBuZXh0IHN0YWdlIG9mIHRoZSBncmFwaGljcyBwaXBlbGluZT9gO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC12b2NhYicpIS5pbm5lckhUTUwgPSBiLnZvY2FiSHRtbDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtcmVhbHdvcmxkJykhLnRleHRDb250ZW50ID0gYi5yZWFsV29ybGQ7XG5cbiAgICBjb25zdCBhY3Rpb25zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWFjdGlvbnMnKSE7XG4gICAgYWN0aW9ucy5pbm5lckhUTUwgPSAnJztcblxuICAgIGNvbnN0IHN0YXlCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBzdGF5QnRuLmNsYXNzTmFtZSA9ICdidG4tc2Vjb25kYXJ5JztcbiAgICBzdGF5QnRuLnRleHRDb250ZW50ID0gJ0tlZXAgRXhwbG9yaW5nJztcbiAgICBzdGF5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgbW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG4gICAgYWN0aW9ucy5hcHBlbmQoc3RheUJ0bik7XG5cbiAgICBpZiAoaWR4IDwgU1RBR0VfT1JERVIubGVuZ3RoIC0gMSkge1xuICAgICAgY29uc3QgbmV4dFN0YWdlID0gU1RBR0VfT1JERVJbaWR4ICsgMV07XG4gICAgICBjb25zdCBuZXh0QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBuZXh0QnRuLmNsYXNzTmFtZSA9ICdidG4tcHJpbWFyeSc7XG4gICAgICBuZXh0QnRuLnRleHRDb250ZW50ID0gYE5leHQ6ICR7U1RBR0VfQlJJRUZJTkdTW25leHRTdGFnZV0uc2hvcnROYW1lfSBcdTIxOTJgO1xuICAgICAgbmV4dEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd0b2dnbGUnKTtcbiAgICAgICAgbW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuc2VsZWN0U3RhZ2UobmV4dFN0YWdlLCB0cnVlKTtcbiAgICAgIH0pO1xuICAgICAgYWN0aW9ucy5hcHBlbmQobmV4dEJ0bik7XG4gICAgfVxuXG4gICAgbW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgY29uc3QgbGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1saXN0JykhO1xuICAgIGxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBpdGVtIG9mIEdMT1NTQVJZX0VOVFJJRVMpIHtcbiAgICAgIGNvbnN0IGRpdiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZGl2LmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1lbnRyeSc7XG4gICAgICBkaXYuaW5uZXJIVE1MID0gYDxoND4ke2l0ZW0udGVybX08L2g0PjxwPiR7aXRlbS5wbGFpbn08L3A+YDtcbiAgICAgIGxpc3QuYXBwZW5kQ2hpbGQoZGl2KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0U3RhZ2Uoc3RhZ2U6IFN0YWdlSWQsIHNob3dQb3B1cElmTmV3ID0gdHJ1ZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhZ2VzLnNldFN0YWdlKHN0YWdlKTtcbiAgICB0aGlzLnN0YWdlcy5hcHBseVN0YWdlU3RhdGUodGhpcy5jYW1lcmEpO1xuICAgIHRoaXMucmVzZXRDYW1lcmFGb3JTdGFnZShzdGFnZSk7XG4gICAgdGhpcy5yZW5kZXJTdGFnZU5hdigpO1xuICAgIHRoaXMucmVuZGVySW5zcGVjdG9yQ29udHJvbHMoKTtcbiAgICB0aGlzLnJlZnJlc2hEaWFnbm9zdGljc1VJKCk7XG4gICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuXG4gICAgaWYgKHNob3dQb3B1cElmTmV3ICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuc2VlbkJyaWVmaW5ncy5oYXMoc3RhZ2UpKSB7XG4gICAgICB0aGlzLnNob3dTdGFnZUJyaWVmaW5nKHN0YWdlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlc2V0Q2FtZXJhRm9yU3RhZ2Uoc3RhZ2U6IFN0YWdlSWQpOiB2b2lkIHtcbiAgICBpZiAoc3RhZ2UgPT09ICdwcm9qZWN0aW9uJykge1xuICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24uc2V0KDQuMSwgMy4wLCA0LjkpO1xuICAgICAgdGhpcy5jb250cm9scy50YXJnZXQuc2V0KDAsIDEuMzUsIDApO1xuICAgIH0gZWxzZSBpZiAoc3RhZ2UgPT09ICd6YnVmZmVyJykge1xuICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24uc2V0KDAuMzUsIDEuODUsIDQuNjUpO1xuICAgICAgdGhpcy5jb250cm9scy50YXJnZXQuc2V0KDAsIDEuNSwgMCk7XG4gICAgfSBlbHNlIGlmIChzdGFnZSA9PT0gJ25vcm1hbHMnKSB7XG4gICAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoMy41LCAyLjM1LCAzLjkpO1xuICAgICAgdGhpcy5jb250cm9scy50YXJnZXQuc2V0KDAsIDEuNTUsIDApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoMC4wLCA1LjIsIDUuNCk7XG4gICAgICB0aGlzLmNvbnRyb2xzLnRhcmdldC5zZXQoMCwgMC45LCAwLjE1KTtcbiAgICB9XG4gICAgdGhpcy5jb250cm9scy51cGRhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU3RhZ2VOYXYoKTogdm9pZCB7XG4gICAgY29uc3QgbmF2ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWdlLW5hdicpITtcbiAgICBuYXYuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3QgYWN0aXZlID0gdGhpcy5zdGFnZXMuZ2V0U3RhZ2UoKTtcbiAgICBmb3IgKGNvbnN0IGlkIG9mIFNUQUdFX09SREVSKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnc3RhZ2UtcGlsbCc7XG4gICAgICBpZiAoaWQgPT09IGFjdGl2ZSkgYnRuLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgaWYgKHRoaXMuY2xlYXJlZFN0YWdlcy5oYXMoaWQpKSBidG4uY2xhc3NMaXN0LmFkZCgnY2xlYXJlZCcpO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImRvdFwiPjwvc3Bhbj4ke1NUQUdFX0JSSUVGSU5HU1tpZF0uc2hvcnROYW1lfWA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5zZWxlY3RTdGFnZShpZCwgdHJ1ZSk7XG4gICAgICB9KTtcbiAgICAgIG5hdi5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySW5zcGVjdG9yQ29udHJvbHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhZ2UgPSB0aGlzLnN0YWdlcy5nZXRTdGFnZSgpO1xuICAgIGNvbnN0IGIgPSBTVEFHRV9CUklFRklOR1Nbc3RhZ2VdO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYW5lLXN0YWdlLXRhZycpIS50ZXh0Q29udGVudCA9IGIudGFnO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYW5lLXNjb3JlLXRhZycpIS50ZXh0Q29udGVudCA9IGBTQ09SRTogJHt0aGlzLnNjb3JlfWA7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWdlLXRpdGxlJykhLnRleHRDb250ZW50ID0gYi50aXRsZTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhZ2UtZ29hbCcpIS50ZXh0Q29udGVudCA9IGIuZ29hbDtcblxuICAgIGNvbnN0IGNvbnRhaW5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFnZS1jb250cm9scycpITtcbiAgICBjb250YWluZXIuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBjb25zdCBtYWtlU2xpZGVyID0gKFxuICAgICAgbGFiZWw6IHN0cmluZyxcbiAgICAgIGhpbnQ6IHN0cmluZyxcbiAgICAgIG1pbjogbnVtYmVyLFxuICAgICAgbWF4OiBudW1iZXIsXG4gICAgICBzdGVwOiBudW1iZXIsXG4gICAgICB2YWx1ZTogbnVtYmVyLFxuICAgICAgZm10OiAodjogbnVtYmVyKSA9PiBzdHJpbmcsXG4gICAgICBvbkNoYW5nZTogKHY6IG51bWJlcikgPT4gdm9pZCxcbiAgICApID0+IHtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ2N0cmwtY2FyZCc7XG4gICAgICBjb25zdCB2YWxTcGFuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgdmFsU3Bhbi5jbGFzc05hbWUgPSAnY3RybC12YWwnO1xuICAgICAgdmFsU3Bhbi50ZXh0Q29udGVudCA9IGZtdCh2YWx1ZSk7XG5cbiAgICAgIGNvbnN0IHJvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcm93LmNsYXNzTmFtZSA9ICdjdHJsLXJvdyc7XG4gICAgICBjb25zdCBsYmwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBsYmwudGV4dENvbnRlbnQgPSBsYWJlbDtcbiAgICAgIHJvdy5hcHBlbmQobGJsLCB2YWxTcGFuKTtcblxuICAgICAgY29uc3QgaW5wdXQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdpbnB1dCcpO1xuICAgICAgaW5wdXQudHlwZSA9ICdyYW5nZSc7XG4gICAgICBpbnB1dC5taW4gPSBTdHJpbmcobWluKTtcbiAgICAgIGlucHV0Lm1heCA9IFN0cmluZyhtYXgpO1xuICAgICAgaW5wdXQuc3RlcCA9IFN0cmluZyhzdGVwKTtcbiAgICAgIGlucHV0LnZhbHVlID0gU3RyaW5nKHZhbHVlKTtcbiAgICAgIGlucHV0LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgICBjb25zdCB2ID0gcGFyc2VGbG9hdChpbnB1dC52YWx1ZSk7XG4gICAgICAgIHZhbFNwYW4udGV4dENvbnRlbnQgPSBmbXQodik7XG4gICAgICAgIG9uQ2hhbmdlKHYpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RpY2snLCB7IHZvbHVtZTogMC4yNSB9KTtcbiAgICAgICAgdGhpcy5zdGFnZXMuYXBwbHlTdGFnZVN0YXRlKHRoaXMuY2FtZXJhKTtcbiAgICAgICAgdGhpcy5yZWZyZXNoRGlhZ25vc3RpY3NVSSgpO1xuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IGhpbnRFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgaGludEVsLmNsYXNzTmFtZSA9ICdjdHJsLWhpbnQnO1xuICAgICAgaGludEVsLnRleHRDb250ZW50ID0gaGludDtcblxuICAgICAgY2FyZC5hcHBlbmQocm93LCBpbnB1dCwgaGludEVsKTtcbiAgICAgIGNvbnRhaW5lci5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9O1xuXG4gICAgaWYgKHN0YWdlID09PSAncHJvamVjdGlvbicpIHtcbiAgICAgIG1ha2VTbGlkZXIoXG4gICAgICAgICdDYW1lcmEgRmllbGQgb2YgVmlldyAoRk9WKScsXG4gICAgICAgICdMb3dlciB0aGUgd2lkZSBmaXNoLWV5ZSBkaXN0b3J0aW9uIGludG8gYSBuYXR1cmFsIDQ0XHUwMEIwXHUyMDEzNTZcdTAwQjAgc3R1ZGlvIGxlbnMuJyxcbiAgICAgICAgMzAsIDEwNSwgMSwgdGhpcy5zdGFnZXMuczEuZm92LFxuICAgICAgICAodikgPT4gYCR7TWF0aC5yb3VuZCh2KX1cdTAwQjBgLFxuICAgICAgICAodikgPT4geyB0aGlzLnN0YWdlcy5zMS5mb3YgPSB2OyB9LFxuICAgICAgKTtcbiAgICAgIG1ha2VTbGlkZXIoXG4gICAgICAgICdWZXJ0ZXggUHJvamVjdGlvbiBTa2V3JyxcbiAgICAgICAgJ0NlbnRlciB0aGUgc2hlYXIgbWF0cml4IGJhY2sgdG8gMC4wMCBzbyB2ZXJ0aWNhbCBlZGdlcyBzdGFuZCBzdHJhaWdodC4nLFxuICAgICAgICAtMC41LCAwLjUsIDAuMDEsIHRoaXMuc3RhZ2VzLnMxLnNrZXcsXG4gICAgICAgICh2KSA9PiB2LnRvRml4ZWQoMiksXG4gICAgICAgICh2KSA9PiB7IHRoaXMuc3RhZ2VzLnMxLnNrZXcgPSB2OyB9LFxuICAgICAgKTtcbiAgICAgIG1ha2VTbGlkZXIoXG4gICAgICAgICdOZWFyIENsaXAgRGlzdGFuY2UnLFxuICAgICAgICAnUHVsbCB0aGUgbmVhciBjbGlwIHBsYW5lIGNsb3NlciAoXHUyMjY0IDAuNjVtKSBzbyB0aGUgZnJvbnQgdG93ZXIgc3RvcHMgc2xpY2luZyBvZmYuJyxcbiAgICAgICAgMC4xLCA0LjAsIDAuMDUsIHRoaXMuc3RhZ2VzLnMxLm5lYXJDbGlwLFxuICAgICAgICAodikgPT4gYCR7di50b0ZpeGVkKDIpfW1gLFxuICAgICAgICAodikgPT4geyB0aGlzLnN0YWdlcy5zMS5uZWFyQ2xpcCA9IHY7IH0sXG4gICAgICApO1xuICAgIH0gZWxzZSBpZiAoc3RhZ2UgPT09ICd6YnVmZmVyJykge1xuICAgICAgbWFrZVNsaWRlcihcbiAgICAgICAgJ0JhY2sgUGxhdGUgRGVwdGggKEN5YW4pJyxcbiAgICAgICAgJ1B1c2ggdGhlIGxhcmdlc3QgY3lhbiBwbGF0ZSBmYXJ0aGVzdCBiYWNrIChuZWdhdGl2ZSBaKS4nLFxuICAgICAgICAtMC4yOCwgMC4yOCwgMC4wMSwgdGhpcy5zdGFnZXMuczIuYmFja1osXG4gICAgICAgICh2KSA9PiBgJHt2LnRvRml4ZWQoMil9YCxcbiAgICAgICAgKHYpID0+IHsgdGhpcy5zdGFnZXMuczIuYmFja1ogPSB2OyB9LFxuICAgICAgKTtcbiAgICAgIG1ha2VTbGlkZXIoXG4gICAgICAgICdNaWQgRnJhbWUgRGVwdGggKEFtYmVyKScsXG4gICAgICAgICdQbGFjZSB0aGUgYW1iZXIgZnJhbWUgY2xlYW5seSBpbiB0aGUgbWlkZGxlIGJldHdlZW4gQmFjayBhbmQgRnJvbnQuJyxcbiAgICAgICAgLTAuMjgsIDAuMjgsIDAuMDEsIHRoaXMuc3RhZ2VzLnMyLm1pZFosXG4gICAgICAgICh2KSA9PiBgJHt2LnRvRml4ZWQoMil9YCxcbiAgICAgICAgKHYpID0+IHsgdGhpcy5zdGFnZXMuczIubWlkWiA9IHY7IH0sXG4gICAgICApO1xuICAgICAgbWFrZVNsaWRlcihcbiAgICAgICAgJ0Zyb250IEVtYmxlbSBEZXB0aCAoRW1lcmFsZCknLFxuICAgICAgICAnQnJpbmcgdGhlIHNtYWxsZXN0IGVtZXJhbGQgc2VhbCBmb3J3YXJkIHNvIGl0IG5ldmVyIHRpZXMgd2l0aCBNaWQuJyxcbiAgICAgICAgLTAuMjgsIDAuMjgsIDAuMDEsIHRoaXMuc3RhZ2VzLnMyLmZyb250WixcbiAgICAgICAgKHYpID0+IGAke3YudG9GaXhlZCgyKX1gLFxuICAgICAgICAodikgPT4geyB0aGlzLnN0YWdlcy5zMi5mcm9udFogPSB2OyB9LFxuICAgICAgKTtcblxuICAgICAgLy8gUHJlY2lzaW9uIHNlZ21lbnRlZCBjb250cm9sXG4gICAgICBjb25zdCBwcmVjQ2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcHJlY0NhcmQuY2xhc3NOYW1lID0gJ2N0cmwtY2FyZCc7XG4gICAgICBwcmVjQ2FyZC5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz1cImN0cmwtcm93XCI+PHNwYW4+Wi1CdWZmZXIgUHJlY2lzaW9uPC9zcGFuPjxzcGFuIGNsYXNzPVwiY3RybC12YWxcIiBpZD1cInByZWMtdmFsXCI+JHt0aGlzLnN0YWdlcy5zMi5wcmVjaXNpb25CaXRzfS1iaXQ8L3NwYW4+PC9kaXY+YDtcbiAgICAgIGNvbnN0IHNlZyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgc2VnLmNsYXNzTmFtZSA9ICdzZWctZ3JvdXAnO1xuICAgICAgKFs4LCAxNiwgMjRdIGFzIGNvbnN0KS5mb3JFYWNoKChiaXRzKSA9PiB7XG4gICAgICAgIGNvbnN0IGJFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBiRWwuY2xhc3NOYW1lID0gJ3NlZy1idG4nICsgKHRoaXMuc3RhZ2VzLnMyLnByZWNpc2lvbkJpdHMgPT09IGJpdHMgPyAnIGFjdGl2ZScgOiAnJyk7XG4gICAgICAgIGJFbC50ZXh0Q29udGVudCA9IGAke2JpdHN9LWJpdGA7XG4gICAgICAgIGJFbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLnN0YWdlcy5zMi5wcmVjaXNpb25CaXRzID0gYml0cztcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RvZ2dsZScpO1xuICAgICAgICAgIHRoaXMuc3RhZ2VzLmFwcGx5U3RhZ2VTdGF0ZSh0aGlzLmNhbWVyYSk7XG4gICAgICAgICAgdGhpcy5yZW5kZXJJbnNwZWN0b3JDb250cm9scygpO1xuICAgICAgICAgIHRoaXMucmVmcmVzaERpYWdub3N0aWNzVUkoKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHNlZy5hcHBlbmRDaGlsZChiRWwpO1xuICAgICAgfSk7XG4gICAgICBjb25zdCBwSGludCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcEhpbnQuY2xhc3NOYW1lID0gJ2N0cmwtaGludCc7XG4gICAgICBwSGludC50ZXh0Q29udGVudCA9ICdIaWdoZXIgYml0LWRlcHRoIGdpdmVzIHRoZSBHUFUgbWlsbGlvbnMgb2YgZGVwdGggc3RlcHMgdG8gcHJldmVudCBaLWZpZ2h0aW5nLic7XG4gICAgICBwcmVjQ2FyZC5hcHBlbmQoc2VnLCBwSGludCk7XG4gICAgICBjb250YWluZXIuYXBwZW5kQ2hpbGQocHJlY0NhcmQpO1xuICAgIH0gZWxzZSBpZiAoc3RhZ2UgPT09ICdub3JtYWxzJykge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAnY3RybC1jYXJkJztcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYDxkaXYgY2xhc3M9XCJjdHJsLXJvd1wiPjxzcGFuPkNyeXN0YWwgU3VyZmFjZSBOb3JtYWxzPC9zcGFuPjxzcGFuIGNsYXNzPVwiY3RybC12YWxcIj5UYXAgM0QgRmFjZXMgb3IgQnV0dG9uczwvc3Bhbj48L2Rpdj5gO1xuICAgICAgY29uc3QgZ3JpZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZ3JpZC5jbGFzc05hbWUgPSAnZmFjZS1ncmlkJztcblxuICAgICAgdGhpcy5zdGFnZXMuczMuaW52ZXJ0ZWQuZm9yRWFjaCgoaXNJbnYsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBmYiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBmYi5jbGFzc05hbWUgPSAnZmFjZS1idG4nICsgKGlzSW52ID8gJycgOiAnIGNsZWFuJyk7XG4gICAgICAgIGZiLmlubmVySFRNTCA9IGA8c3Bhbj5GYWNlICMke2lkeCArIDF9PC9zcGFuPjxzcGFuPiR7aXNJbnYgPyAnSU5WRVJURUQnIDogJ0NMRUFOJ308L3NwYW4+YDtcbiAgICAgICAgZmIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgY29uc3Qgbm93Q2xlYW4gPSB0aGlzLnN0YWdlcy5mbGlwU3RhZ2UzRmFjZShpZHgpO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheShub3dDbGVhbiA/ICdmbGlwJyA6ICdlcnJvcicpO1xuICAgICAgICAgIHRoaXMucmVuZGVySW5zcGVjdG9yQ29udHJvbHMoKTtcbiAgICAgICAgICB0aGlzLnJlZnJlc2hEaWFnbm9zdGljc1VJKCk7XG4gICAgICAgIH0pO1xuICAgICAgICBncmlkLmFwcGVuZENoaWxkKGZiKTtcbiAgICAgIH0pO1xuXG4gICAgICBjb25zdCBhcnJvd1RvZ2dsZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYXJyb3dUb2dnbGUuY2xhc3NOYW1lID0gJ3NlZy1idG4nICsgKHRoaXMuc3RhZ2VzLnMzLnNob3dBcnJvd3MgPyAnIGFjdGl2ZScgOiAnJyk7XG4gICAgICBhcnJvd1RvZ2dsZS5zdHlsZS5tYXJnaW5Ub3AgPSAnNHB4JztcbiAgICAgIGFycm93VG9nZ2xlLnRleHRDb250ZW50ID0gdGhpcy5zdGFnZXMuczMuc2hvd0Fycm93cyA/ICdOb3JtYWwgVmVjdG9yIEFycm93czogVklTSUJMRScgOiAnTm9ybWFsIFZlY3RvciBBcnJvd3M6IEhJRERFTic7XG4gICAgICBhcnJvd1RvZ2dsZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zdGFnZXMuczMuc2hvd0Fycm93cyA9ICF0aGlzLnN0YWdlcy5zMy5zaG93QXJyb3dzO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RvZ2dsZScpO1xuICAgICAgICB0aGlzLnN0YWdlcy5hcHBseVN0YWdlU3RhdGUodGhpcy5jYW1lcmEpO1xuICAgICAgICB0aGlzLnJlbmRlckluc3BlY3RvckNvbnRyb2xzKCk7XG4gICAgICB9KTtcblxuICAgICAgY29uc3QgaGludCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgaGludC5jbGFzc05hbWUgPSAnY3RybC1oaW50JztcbiAgICAgIGhpbnQudGV4dENvbnRlbnQgPSAnUmVkIGFycm93cyBwb2ludCBpbndhcmQgKGRhcmsgZmFjZSkuIEZsaXAgZXZlcnkgZmFjZSBvdXR3YXJkIChncmVlbikgc28gbGlnaHQgc2hhZGVzIGl0IHNtb290aGx5ISc7XG4gICAgICBjYXJkLmFwcGVuZChncmlkLCBhcnJvd1RvZ2dsZSwgaGludCk7XG4gICAgICBjb250YWluZXIuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfSBlbHNlIGlmIChzdGFnZSA9PT0gJ3JheXRyYWNpbmcnKSB7XG4gICAgICBtYWtlU2xpZGVyKFxuICAgICAgICAnTGlnaHQgRW1pdHRlciBBbmdsZScsXG4gICAgICAgICdBaW0gdGhlIHByaW1hcnkgY3lhbiBsaWdodCByYXkgdG93YXJkIE1pcnJvciBNMS4nLFxuICAgICAgICAtNTUsIDU1LCAxLCB0aGlzLnN0YWdlcy5zNC5lbWl0dGVyQW5nbGUsXG4gICAgICAgICh2KSA9PiBgJHtNYXRoLnJvdW5kKHYpfVx1MDBCMGAsXG4gICAgICAgICh2KSA9PiB7IHRoaXMuc3RhZ2VzLnM0LmVtaXR0ZXJBbmdsZSA9IHY7IHRoaXMuY2hlY2tSYXlMb2NrU291bmQoKTsgfSxcbiAgICAgICk7XG4gICAgICBtYWtlU2xpZGVyKFxuICAgICAgICAnTWlycm9yIE0xIEFuZ2xlJyxcbiAgICAgICAgJ1JlZmxlY3QgdGhlIGN5YW4gcmF5IGFjcm9zcyB0aGUgc3R1ZGlvIHRvd2FyZCBNaXJyb3IgTTIuJyxcbiAgICAgICAgLTY1LCA2NSwgMSwgdGhpcy5zdGFnZXMuczQubWlycm9yQUFuZ2xlLFxuICAgICAgICAodikgPT4gYCR7TWF0aC5yb3VuZCh2KX1cdTAwQjBgLFxuICAgICAgICAodikgPT4geyB0aGlzLnN0YWdlcy5zNC5taXJyb3JBQW5nbGUgPSB2OyB0aGlzLmNoZWNrUmF5TG9ja1NvdW5kKCk7IH0sXG4gICAgICApO1xuICAgICAgbWFrZVNsaWRlcihcbiAgICAgICAgJ01pcnJvciBNMiBBbmdsZScsXG4gICAgICAgICdCb3VuY2UgdGhlIGFtYmVyIHJheSBjbGVhbmx5IGludG8gdGhlIGdsb3dpbmcgQ3J5c3RhbCBDb3JlLicsXG4gICAgICAgIC03NSwgNjUsIDEsIHRoaXMuc3RhZ2VzLnM0Lm1pcnJvckJBbmdsZSxcbiAgICAgICAgKHYpID0+IGAke01hdGgucm91bmQodil9XHUwMEIwYCxcbiAgICAgICAgKHYpID0+IHsgdGhpcy5zdGFnZXMuczQubWlycm9yQkFuZ2xlID0gdjsgdGhpcy5jaGVja1JheUxvY2tTb3VuZCgpOyB9LFxuICAgICAgKTtcbiAgICAgIG1ha2VTbGlkZXIoXG4gICAgICAgICdBcmVhLUxpZ2h0IFNoYWRvdyBTb2Z0bmVzcycsXG4gICAgICAgICdXaWRlbiB0aGUgdmlydHVhbCBzdHVkaW8gbGlnaHQgcmFkaXVzIChcdTIyNjUgNTUlKSB0byBmZWF0aGVyIHRoZSBoYXJzaCBzaGFkb3cgZWRnZS4nLFxuICAgICAgICAwLCAxMDAsIDEsIHRoaXMuc3RhZ2VzLnM0LnNoYWRvd1NvZnRuZXNzLFxuICAgICAgICAodikgPT4gYCR7TWF0aC5yb3VuZCh2KX0lYCxcbiAgICAgICAgKHYpID0+IHsgdGhpcy5zdGFnZXMuczQuc2hhZG93U29mdG5lc3MgPSB2OyB9LFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNoZWNrUmF5TG9ja1NvdW5kKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhZ2VzLmFwcGx5U3RhZ2VTdGF0ZSh0aGlzLmNhbWVyYSk7XG4gICAgaWYgKHRoaXMuc3RhZ2VzLnM0LnJheUhpdHNUYXJnZXQgJiYgIXRoaXMucHJldlJheUhpdCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdyYXknKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdSYXkgQm91bmNlIExvY2tlZCBvbnRvIENyeXN0YWwgQ29yZSEnKTtcbiAgICB9XG4gICAgdGhpcy5wcmV2UmF5SGl0ID0gdGhpcy5zdGFnZXMuczQucmF5SGl0c1RhcmdldDtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaERpYWdub3N0aWNzVUkoKTogdm9pZCB7XG4gICAgY29uc3QgY2hlY2tzID0gdGhpcy5zdGFnZXMuZ2V0RGlhZ25vc3RpY3MoKTtcbiAgICBjb25zdCBsaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RpYWctbGlzdCcpITtcbiAgICBsaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgYyBvZiBjaGVja3MpIHtcbiAgICAgIGNvbnN0IHJvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcm93LmNsYXNzTmFtZSA9ICdkaWFnLWl0ZW0gJyArIChjLm9rID8gJ29rJyA6ICdnbGl0Y2gnKTtcbiAgICAgIHJvdy5pbm5lckhUTUwgPSBgPHNwYW4+JHtjLmxhYmVsfTwvc3Bhbj48c3BhbiBjbGFzcz1cImRpYWctc3RhdHVzXCI+JHtjLm9rID8gJ1x1MjcxMyAnIDogJ1x1MjZBMCAnfSR7Yy5kZXRhaWx9PC9zcGFuPmA7XG4gICAgICBsaXN0LmFwcGVuZENoaWxkKHJvdyk7XG4gICAgfVxuXG4gICAgY29uc3QgYWxsT2sgPSBjaGVja3MuZXZlcnkoKGMpID0+IGMub2spO1xuICAgIGNvbnN0IHZlcmlmeUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdmVyaWZ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdmVyaWZ5QnRuLmNsYXNzTGlzdC50b2dnbGUoJ3JlYWR5JywgYWxsT2spO1xuICAgIHZlcmlmeUJ0bi50ZXh0Q29udGVudCA9IGFsbE9rXG4gICAgICA/ICdcdTI3MTMgVmVyaWZ5IFBpcGVsaW5lICYgUmVuZGVyIENsZWFuIEZyYW1lJ1xuICAgICAgOiAnVmVyaWZ5IFBpcGVsaW5lIChGaXggQW1iZXIgR2xpdGNoZXMgRmlyc3QpJztcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlVmlld3BvcnRUYXAoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGFnZXMuZ2V0U3RhZ2UoKSAhPT0gJ25vcm1hbHMnKSByZXR1cm47XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHRoaXMucG9pbnRlci54ID0gKChjbGllbnRYIC0gcmVjdC5sZWZ0KSAvIHJlY3Qud2lkdGgpICogMiAtIDE7XG4gICAgdGhpcy5wb2ludGVyLnkgPSAtKChjbGllbnRZIC0gcmVjdC50b3ApIC8gcmVjdC5oZWlnaHQpICogMiArIDE7XG4gICAgdGhpcy5yYXljYXN0ZXIuc2V0RnJvbUNhbWVyYSh0aGlzLnBvaW50ZXIsIHRoaXMuY2FtZXJhKTtcbiAgICBjb25zdCBoaXRzID0gdGhpcy5yYXljYXN0ZXIuaW50ZXJzZWN0T2JqZWN0cyh0aGlzLnN0YWdlcy5nZXRTdGFnZTNQaWNrYWJsZXMoKSwgZmFsc2UpO1xuICAgIGlmIChoaXRzLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGlkeCA9IGhpdHNbMF0ub2JqZWN0LnVzZXJEYXRhLnN0YWdlM0ZhY2VJbmRleDtcbiAgICAgIGlmICh0eXBlb2YgaWR4ID09PSAnbnVtYmVyJykge1xuICAgICAgICBjb25zdCBub3dDbGVhbiA9IHRoaXMuc3RhZ2VzLmZsaXBTdGFnZTNGYWNlKGlkeCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheShub3dDbGVhbiA/ICdmbGlwJyA6ICdlcnJvcicpO1xuICAgICAgICB0aGlzLnNob3dUb2FzdChub3dDbGVhbiA/IGBGYWNlICMke2lkeCArIDF9IE5vcm1hbCBGbGlwcGVkIE91dHdhcmQhYCA6IGBGYWNlICMke2lkeCArIDF9IEludmVydGVkYCk7XG4gICAgICAgIHRoaXMucmVuZGVySW5zcGVjdG9yQ29udHJvbHMoKTtcbiAgICAgICAgdGhpcy5yZWZyZXNoRGlhZ25vc3RpY3NVSSgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVXaXJlZnJhbWUoKTogdm9pZCB7XG4gICAgdGhpcy53aXJlZnJhbWUgPSAhdGhpcy53aXJlZnJhbWU7XG4gICAgdGhpcy5zdGFnZXMuc2V0V2lyZWZyYW1lKHRoaXMud2lyZWZyYW1lKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RvZ2dsZScpO1xuICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4td2lyZWZyYW1lJykhO1xuICAgIGJ0bi50ZXh0Q29udGVudCA9IHRoaXMud2lyZWZyYW1lID8gJ1dpcmVmcmFtZTogT04nIDogJ1dpcmVmcmFtZTogT0ZGJztcbiAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy53aXJlZnJhbWUpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2cC1tb2RlLWNoaXAnKSEudGV4dENvbnRlbnQgPSB0aGlzLndpcmVmcmFtZVxuICAgICAgPyAnVklFVzogV0lSRUZSQU1FIE1FU0gnXG4gICAgICA6ICdWSUVXOiBSRU5ERVJFRCBTT0xJRCc7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZVNwbGl0VmlldygpOiB2b2lkIHtcbiAgICB0aGlzLnNwbGl0VmlldyA9ICF0aGlzLnNwbGl0VmlldztcbiAgICB0aGlzLndvcmtzcGFjZUVsLmNsYXNzTGlzdC50b2dnbGUoJ3NpbmdsZS12aWV3JywgIXRoaXMuc3BsaXRWaWV3KTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgY29uc3QgYnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zcGxpdCcpITtcbiAgICBidG4udGV4dENvbnRlbnQgPSB0aGlzLnNwbGl0VmlldyA/ICdTcGxpdCBWaWV3OiBPTicgOiAnU3BsaXQgVmlldzogT0ZGJztcbiAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy5zcGxpdFZpZXcpO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gIH1cblxuICBwdWJsaWMgdmVyaWZ5Q3VycmVudFN0YWdlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHN0YWdlID0gdGhpcy5zdGFnZXMuZ2V0U3RhZ2UoKTtcbiAgICBpZiAoIXRoaXMuc3RhZ2VzLmlzU3RhZ2VDbGVhbihzdGFnZSkpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnZXJyb3InKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdTb21lIHBpcGVsaW5lIGNoZWNrcyBzdGlsbCBoYXZlIGdsaXRjaGVzIFx1MjAxNCBjaGVjayB0aGUgYW1iZXIgYmFkZ2VzIScpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IGZpcnN0Q2xlYXIgPSAhdGhpcy5jbGVhcmVkU3RhZ2VzLmhhcyhzdGFnZSk7XG4gICAgdGhpcy5jbGVhcmVkU3RhZ2VzLmFkZChzdGFnZSk7XG4gICAgaWYgKGZpcnN0Q2xlYXIpIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMjUwO1xuICAgIH1cbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2ZhbmZhcmUnKTtcbiAgICB0aGlzLnJlbmRlclN0YWdlTmF2KCk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BhbmUtc2NvcmUtdGFnJykhLnRleHRDb250ZW50ID0gYFNDT1JFOiAke3RoaXMuc2NvcmV9YDtcbiAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgdGhpcy5zaG93U3RhZ2VDZWxlYnJhdGlvbihzdGFnZSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIHNob3dUb2FzdChtc2c6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0JykhO1xuICAgIGVsLnRleHRDb250ZW50ID0gbXNnO1xuICAgIGVsLmNsYXNzTGlzdC5hZGQoJ3Nob3cnKTtcbiAgICB0aGlzLnRvYXN0VGltZXIgPSAyLjY7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMucmVuZGVyZXIgfHwgIXRoaXMuY2FtZXJhKSByZXR1cm47XG4gICAgY29uc3QgcmVjdCA9IHRoaXMudmlld3BvcnRFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMTYwLCBNYXRoLmZsb29yKHJlY3Qud2lkdGgpKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMTYwLCBNYXRoLmZsb29yKHJlY3QuaGVpZ2h0KSk7XG4gICAgdGhpcy5jYW1lcmEuYXNwZWN0ID0gdyAvIGg7XG4gICAgdGhpcy5jYW1lcmEudXBkYXRlUHJvamVjdGlvbk1hdHJpeCgpO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0U2l6ZSh3LCBoLCBmYWxzZSk7XG4gICAgdGhpcy5pbnNwZWN0b3IyZD8ucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG4gICAgdGhpcy5zdGFnZXMudXBkYXRlKGR0KTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgLy8gR2VudGxlIHNob3djYXNlIG9yYml0IG9uIHRpdGxlIHNjcmVlblxuICAgICAgY29uc3QgYSA9IHRoaXMuZWxhcHNlZCAqIDAuMjU7XG4gICAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoTWF0aC5jb3MoYSkgKiA1LjYsIDMuMSwgTWF0aC5zaW4oYSkgKiA1LjYpO1xuICAgICAgdGhpcy5jYW1lcmEubG9va0F0KDAsIDEuMzUsIDApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNvbnRyb2xzLnVwZGF0ZSgpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnRvYXN0VGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnRvYXN0VGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy50b2FzdFRpbWVyIDw9IDApIHtcbiAgICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0Jyk/LmNsYXNzTGlzdC5yZW1vdmUoJ3Nob3cnKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvb3Aobm93TXM6IG51bWJlcik6IHZvaWQge1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgodCkgPT4gdGhpcy5sb29wKHQpKTtcbiAgICB0aGlzLnRpbWVyLnVwZGF0ZShub3dNcyk7XG4gICAgY29uc3QgcmF3RHQgPSB0aGlzLnRpbWVyLmdldERlbHRhKCk7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihNYXRoLm1heChyYXdEdCwgMC4wMDEpLCAwLjA1KTtcblxuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuc2NlbmUsIHRoaXMuY2FtZXJhKTtcblxuICAgIC8vIFVwZGF0ZSAyRCBJbnNwZWN0b3IgQ2FudmFzIHdoZW4gU3BsaXQgVmlldyBpcyBvcGVuXG4gICAgaWYgKHRoaXMuc3BsaXRWaWV3KSB7XG4gICAgICB0aGlzLmluc3BlY3RvcjJkLnJlbmRlcih7XG4gICAgICAgIHN0YWdlOiB0aGlzLnN0YWdlcy5nZXRTdGFnZSgpLFxuICAgICAgICB0aW1lOiB0aGlzLmVsYXBzZWQsXG4gICAgICAgIHdpcmVmcmFtZTogdGhpcy53aXJlZnJhbWUsXG4gICAgICAgIHMxOiB0aGlzLnN0YWdlcy5zMSxcbiAgICAgICAgczI6IHRoaXMuc3RhZ2VzLnMyLFxuICAgICAgICBzMzogdGhpcy5zdGFnZXMuczMsXG4gICAgICAgIHM0OiB0aGlzLnN0YWdlcy5zNCxcbiAgICAgICAgcmF5UG9pbnRzOiB0aGlzLnN0YWdlcy5zNFJheVBvaW50czJELFxuICAgICAgICBtaXJyb3JBUG9zOiB7IHg6IHRoaXMuc3RhZ2VzLnM0TWlycm9yQVBvcy54LCB6OiB0aGlzLnN0YWdlcy5zNE1pcnJvckFQb3MueiB9LFxuICAgICAgICBtaXJyb3JCUG9zOiB7IHg6IHRoaXMuc3RhZ2VzLnM0TWlycm9yQlBvcy54LCB6OiB0aGlzLnN0YWdlcy5zNE1pcnJvckJQb3MueiB9LFxuICAgICAgICB0YXJnZXRQb3M6IHsgeDogdGhpcy5zdGFnZXMuczRUYXJnZXRQb3MueCwgejogdGhpcy5zdGFnZXMuczRUYXJnZXRQb3MueiB9LFxuICAgICAgICBlbWl0dGVyUG9zOiB7IHg6IHRoaXMuc3RhZ2VzLnM0RW1pdHRlclBvcy54LCB6OiB0aGlzLnN0YWdlcy5zNEVtaXR0ZXJQb3MueiB9LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gU21vb3RoIEZQUyAvIEZyYW1lLVRpbWUgSFVEIGNvdW50ZXJcbiAgICB0aGlzLmZwc0FjY3VtVGltZSArPSByYXdEdDtcbiAgICB0aGlzLmZwc0ZyYW1lcysrO1xuICAgIGlmICh0aGlzLmZwc0FjY3VtVGltZSA+PSAwLjM1KSB7XG4gICAgICBjb25zdCBhdmdEdCA9IHRoaXMuZnBzQWNjdW1UaW1lIC8gTWF0aC5tYXgoMSwgdGhpcy5mcHNGcmFtZXMpO1xuICAgICAgdGhpcy5mcHMgPSBNYXRoLm1pbigxMjAsIE1hdGgubWF4KDEsIE1hdGgucm91bmQoMSAvIE1hdGgubWF4KGF2Z0R0LCAwLjAwMSkpKSk7XG4gICAgICB0aGlzLmZyYW1lTXMgPSBNYXRoLnJvdW5kKGF2Z0R0ICogMTAwMCAqIDEwKSAvIDEwO1xuICAgICAgY29uc3QgZnBzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZnBzLXZhbCcpO1xuICAgICAgY29uc3QgbXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtcy12YWwnKTtcbiAgICAgIGlmIChmcHNFbCkgZnBzRWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLmZwc30gRlBTYDtcbiAgICAgIGlmIChtc0VsKSBtc0VsLnRleHRDb250ZW50ID0gYCR7dGhpcy5mcmFtZU1zLnRvRml4ZWQoMSl9IG1zYDtcbiAgICAgIHRoaXMuZnBzQWNjdW1UaW1lID0gMDtcbiAgICAgIHRoaXMuZnBzRnJhbWVzID0gMDtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNXaW5kb3dHYW1lU3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1dpbmRvd0dhbWVTdGF0ZSgpOiB2b2lkIHtcbiAgICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gICAgY29uc3Qgc3RhZ2UgPSB0aGlzLnN0YWdlcy5nZXRTdGFnZSgpO1xuICAgIGNvbnN0IGNsZWFuID0gdGhpcy5zdGFnZXMuaXNTdGFnZUNsZWFuKHN0YWdlKTtcbiAgICBjb25zdCBzOiBTdHVkaW9HYW1lU3RhdGUgPSB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIHN0YWdlLFxuICAgICAgc3RhZ2VJbmRleDogU1RBR0VfT1JERVIuaW5kZXhPZihzdGFnZSksXG4gICAgICB3aXJlZnJhbWU6IHRoaXMud2lyZWZyYW1lLFxuICAgICAgc3BsaXRWaWV3OiB0aGlzLnNwbGl0VmlldyxcbiAgICAgIGNsZWFyZWRTdGFnZXM6IEFycmF5LmZyb20odGhpcy5jbGVhcmVkU3RhZ2VzKSxcbiAgICAgIGFsbERpYWdub3N0aWNzQ2xlYW46IGNsZWFuLFxuICAgICAgZnBzOiB0aGlzLmZwcyxcbiAgICAgIGZyYW1lTXM6IHRoaXMuZnJhbWVNcyxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBzdGFnZSxcbiAgICAgICAgd2lyZWZyYW1lOiB0aGlzLndpcmVmcmFtZSxcbiAgICAgICAgc3RhZ2VDbGVhbjogY2xlYW4sXG4gICAgICB9LFxuICAgIH07XG4gICAgd2luZG93LmdhbWUuc3RhdGUgPSBzO1xuICB9XG5cbiAgcHJpdmF0ZSBleHBvc2VXaW5kb3dHYW1lKCk6IHZvaWQge1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgc3RhdGU6IHtcbiAgICAgICAgc2NyZWVuOiAndGl0bGUnLFxuICAgICAgICBzY29yZTogMCxcbiAgICAgICAgbGl2ZXM6IDMsXG4gICAgICAgIHN0YWdlOiAncHJvamVjdGlvbicsXG4gICAgICAgIHN0YWdlSW5kZXg6IDAsXG4gICAgICAgIHdpcmVmcmFtZTogZmFsc2UsXG4gICAgICAgIHNwbGl0VmlldzogdHJ1ZSxcbiAgICAgICAgY2xlYXJlZFN0YWdlczogW10sXG4gICAgICAgIGFsbERpYWdub3N0aWNzQ2xlYW46IGZhbHNlLFxuICAgICAgICBmcHM6IDYwLFxuICAgICAgICBmcmFtZU1zOiAxNi42LFxuICAgICAgICBwbGF5ZXI6IHsgc3RhZ2U6ICdwcm9qZWN0aW9uJywgd2lyZWZyYW1lOiBmYWxzZSwgc3RhZ2VDbGVhbjogZmFsc2UgfSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKDEgLyA2MCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zeW5jV2luZG93R2FtZVN0YXRlKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHsgdGhpcy5wYXVzZWQgPSB0cnVlOyB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7IHRoaXMucGF1c2VkID0gZmFsc2U7IH0sXG4gICAgICBzZWxlY3RTdGFnZTogKGlkOiBTdGFnZUlkKSA9PiB7XG4gICAgICAgIHRoaXMuc2VsZWN0U3RhZ2UoaWQsIGZhbHNlKTtcbiAgICAgICAgdGhpcy5zeW5jV2luZG93R2FtZVN0YXRlKCk7XG4gICAgICB9LFxuICAgICAgc29sdmVDdXJyZW50U3RhZ2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5zdGFnZXMuc29sdmVTdGFnZSh0aGlzLnN0YWdlcy5nZXRTdGFnZSgpLCB0aGlzLmNhbWVyYSk7XG4gICAgICAgIHRoaXMucmVuZGVySW5zcGVjdG9yQ29udHJvbHMoKTtcbiAgICAgICAgdGhpcy5yZWZyZXNoRGlhZ25vc3RpY3NVSSgpO1xuICAgICAgICB0aGlzLnN5bmNXaW5kb3dHYW1lU3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICB2ZXJpZnlDdXJyZW50U3RhZ2U6ICgpID0+IHtcbiAgICAgICAgY29uc3Qgb2sgPSB0aGlzLnZlcmlmeUN1cnJlbnRTdGFnZSgpO1xuICAgICAgICB0aGlzLnN5bmNXaW5kb3dHYW1lU3RhdGUoKTtcbiAgICAgICAgcmV0dXJuIG9rO1xuICAgICAgfSxcbiAgICAgIHRvZ2dsZVdpcmVmcmFtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnRvZ2dsZVdpcmVmcmFtZSgpO1xuICAgICAgICB0aGlzLnN5bmNXaW5kb3dHYW1lU3RhdGUoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG5jb25zdCBzdHVkaW8gPSBuZXcgU2hhZGVyUGlwZWxpbmVTdHVkaW8oKTtcbnZvaWQgc3R1ZGlvLmJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IFN0YWdlSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBUdXRvcmlhbFN0ZXAge1xuICBraWNrZXI6IHN0cmluZztcbiAgdGl0bGU6IHN0cmluZztcbiAgYm9keTogc3RyaW5nO1xuICB2b2NhYjogc3RyaW5nO1xuICByZWFsV29ybGQ6IHN0cmluZztcbiAgY3RhOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3RhZ2VCcmllZmluZyB7XG4gIGlkOiBTdGFnZUlkO1xuICBzaG9ydE5hbWU6IHN0cmluZztcbiAgdGFnOiBzdHJpbmc7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIGdvYWw6IHN0cmluZztcbiAgbW9kYWxUaXRsZTogc3RyaW5nO1xuICBtb2RhbEJvZHk6IHN0cmluZztcbiAgdm9jYWJIdG1sOiBzdHJpbmc7XG4gIHJlYWxXb3JsZDogc3RyaW5nO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdsb3NzYXJ5RW50cnkge1xuICB0ZXJtOiBzdHJpbmc7XG4gIHBsYWluOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjb25zdCBTVEFHRV9PUkRFUjogU3RhZ2VJZFtdID0gWydwcm9qZWN0aW9uJywgJ3pidWZmZXInLCAnbm9ybWFscycsICdyYXl0cmFjaW5nJ107XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwW10gPSBbXG4gIHtcbiAgICBraWNrZXI6ICdUVVRPUklBTCAxIE9GIDMgLy8gWU9VUiBHUkFQSElDUyBMQUInLFxuICAgIHRpdGxlOiAnV2VsY29tZSwgUGlwZWxpbmUgQXJ0aXN0IScsXG4gICAgYm9keTogJ0V2ZXJ5IDNEIHZpZGVvIGdhbWUgb3IgYW5pbWF0ZWQgbW92aWUgdHVybnMgbWF0aCBpbnRvIHBpY3R1cmVzIDYwIHRpbWVzIGV2ZXJ5IHNlY29uZC4gWW91ciBqb2IgaXMgdG8gaW5zcGVjdCB0aGUgbGl2ZSAzRCBzdHVkaW8gb24gdGhlIHJpZ2h0LCBzcG90IHZpc3VhbCBnbGl0Y2hlcywgYW5kIHR1bmUgZWFjaCBncmFwaGljcyBzdGFnZSB1c2luZyB0aGUgMkQgSW5zcGVjdG9yIG9uIHRoZSBsZWZ0LicsXG4gICAgdm9jYWI6ICc8c3Ryb25nPkdyYXBoaWNzIFBpcGVsaW5lOjwvc3Ryb25nPiBUaGUgYXNzZW1ibHkgbGluZSBpbnNpZGUgeW91ciBjb21wdXRlclx1MjAxOXMgR1BVIChHcmFwaGljcyBQcm9jZXNzaW5nIFVuaXQpIHRoYXQgdHVybnMgM0Qgc2hhcGVzIGludG8gZ2xvd2luZyAyRCBwaXhlbHMgb24geW91ciBzY3JlZW4uJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLVdvcmxkIENvbm5lY3Rpb246IEdhbWUgc3R1ZGlvcywgUGl4YXItc3R5bGUgYW5pbWF0aW9uIHRlYW1zLCBhbmQgVlIgZW5naW5lZXJzIGRlYnVnIHRoZXNlIGV4YWN0IHNhbWUgc3RhZ2VzIGV2ZXJ5IGRheS4nLFxuICAgIGN0YTogJ05leHQ6IENvbnRyb2xzIFx1MjE5MicsXG4gIH0sXG4gIHtcbiAgICBraWNrZXI6ICdUVVRPUklBTCAyIE9GIDMgLy8gSU5TUEVDVCAmIFdJUkVGUkFNRScsXG4gICAgdGl0bGU6ICdMb29rIEluc2lkZSB0aGUgM0QgTWVzaCcsXG4gICAgYm9keTogJ0RyYWcgYW55d2hlcmUgaW4gdGhlIDNEIHZpZXdwb3J0IHRvIG9yYml0IHRoZSBjYW1lcmEgYXJvdW5kIHRoZSBzdHVkaW8gcGVkZXN0YWwsIGFuZCBwaW5jaCBvciBzY3JvbGwgdG8gem9vbS4gQ2xpY2sgPHN0cm9uZz5XaXJlZnJhbWU8L3N0cm9uZz4gKG9yIHByZXNzIDxzdHJvbmc+Vzwvc3Ryb25nPikgYW55dGltZSB0byBzdHJpcCBhd2F5IHNvbGlkIHBhaW50IGFuZCBzZWUgdGhlIHJhdyB0cmlhbmdsZXMgdW5kZXJuZWF0aCEnLFxuICAgIHZvY2FiOiAnPHN0cm9uZz5XaXJlZnJhbWU6PC9zdHJvbmc+IEFuIFgtcmF5IHNrZWxldG9uIHZpZXcgc2hvd2luZyBvbmx5IHRoZSBzdHJhaWdodCBlZGdlcyBjb25uZWN0aW5nIDNEIGNvcm5lciBwb2ludHMgKHZlcnRpY2VzKSBpbnRvIHRyaWFuZ2xlcy4nLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgQ29ubmVjdGlvbjogM0QgYXJ0aXN0cyB0b2dnbGUgV2lyZWZyYW1lIGNvbnN0YW50bHkgdG8gY2hlY2sgaWYgYSBjaGFyYWN0ZXIgb3IgYnVpbGRpbmcgaGFzIHN0cmV0Y2hlZCBvciBtaXNzaW5nIHRyaWFuZ2xlcy4nLFxuICAgIGN0YTogJ05leHQ6IEZpeGluZyBHbGl0Y2hlcyBcdTIxOTInLFxuICB9LFxuICB7XG4gICAga2lja2VyOiAnVFVUT1JJQUwgMyBPRiAzIC8vIFZFUklGWSBDTEVBTiBGUkFNRVMnLFxuICAgIHRpdGxlOiAnRml4IEdsaXRjaGVzICYgUmVuZGVyIGF0IDYwIEZQUycsXG4gICAgYm9keTogJ0VhY2ggc3RhZ2UgaGFzIGEgbGl2ZSBjaGVja2xpc3QgaW4gdGhlIGxlZnQgSW5zcGVjdG9yLiBBbWJlciBiYWRnZXMgbWVhbiBhIGdsaXRjaCBpcyBzdGlsbCBhY3RpdmU7IEVtZXJhbGQgYmFkZ2VzIG1lYW4gdGhhdCBjaGVjayBpcyBjbGVhbi4gV2hlbiBldmVyeSBjaGVjayB0dXJucyBFbWVyYWxkLCBwcmVzcyA8c3Ryb25nPlZlcmlmeSBQaXBlbGluZSAmYW1wOyBSZW5kZXIgQ2xlYW4gRnJhbWU8L3N0cm9uZz4gdG8gY2xlYXIgdGhlIHN0YWdlIScsXG4gICAgdm9jYWI6ICc8c3Ryb25nPjYwIEZQUyAoRnJhbWVzIFBlciBTZWNvbmQpOjwvc3Ryb25nPiBUaGUgY29tcHV0ZXIgZHJhd3MgNjAgY29tcGxldGUgaW1hZ2VzIGV2ZXJ5IHNlY29uZFx1MjAxNGFib3V0IDE2LjYgbWlsbGlzZWNvbmRzIHBlciBmcmFtZVx1MjAxNHNvIG1vdGlvbiBmZWVscyBidXR0ZXItc21vb3RoLicsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBDb25uZWN0aW9uOiBGYXN0IGZyYW1lIHRpbWVzIGtlZXAgZ2FtZXMgcmVzcG9uc2l2ZSBhbmQgcHJldmVudCBtb3Rpb24gc2lja25lc3MgaW4gM0Qgc2ltdWxhdGlvbnMuJyxcbiAgICBjdGE6ICdTdGFydCBTdGFnZSAxIFx1MjE5MicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgU1RBR0VfQlJJRUZJTkdTOiBSZWNvcmQ8U3RhZ2VJZCwgU3RhZ2VCcmllZmluZz4gPSB7XG4gIHByb2plY3Rpb246IHtcbiAgICBpZDogJ3Byb2plY3Rpb24nLFxuICAgIHNob3J0TmFtZTogJzEuIFByb2plY3Rpb24nLFxuICAgIHRhZzogJ1NUQUdFIDAxIC8vIFZFUlRFWCBQUk9KRUNUSU9OJyxcbiAgICB0aXRsZTogJzNEIFByb2plY3Rpb24gJiBXaXJlZnJhbWUnLFxuICAgIGdvYWw6ICdGaXggdGhlIGRpc3RvcnRlZCBjYW1lcmEgbGVucywgc2tld2VkIHRyaWFuZ2xlcywgYW5kIG5lYXItcGxhbmUgY2xpcHBpbmcgc28gdGhlIHZveGVsIHNwaXJlIHByb2plY3RzIGNsZWFubHkgb250byB0aGUgMkQgc2NyZWVuLicsXG4gICAgbW9kYWxUaXRsZTogJ1N0YWdlIDE6IDNEIFByb2plY3Rpb24gJiBXaXJlZnJhbWUnLFxuICAgIG1vZGFsQm9keTogJ1lvdXIgY29tcHV0ZXIgc2NyZWVuIGlzIGZsYXQgKDJEKSwgc28gdGhlIEdQVSBtdXN0IHByb2plY3QgM0QgY29ybmVyIHBvaW50cyAodmVydGljZXMpIHRocm91Z2ggYSB2aXJ0dWFsIGNhbWVyYSBsZW5zIG9udG8gdGhlIGZsYXQgdmlld3BvcnQuIFJpZ2h0IG5vdyB0aGUgbGVucyBpcyBzdHJldGNoZWQgbGlrZSBhIGZpc2gtZXllLCB0aGUgbWVzaCBpcyBza2V3ZWQsIGFuZCB0aGUgY2FtZXJhXHUyMDE5cyBOZWFyIENsaXAgcGxhbmUgaXMgc2xpY2luZyBvZmYgdGhlIGZyb250IG9mIHRoZSB0b3dlciEnLFxuICAgIHZvY2FiSHRtbDogJzxzdHJvbmc+VmVydGV4IFByb2plY3Rpb246PC9zdHJvbmc+IE1hdGggdGhhdCBtYXBzIGEgM0QgcG9pbnQgKFgsIFksIFopIG9udG8gYSBmbGF0IDJEIHNjcmVlbi4gPHN0cm9uZz5GaWVsZCBvZiBWaWV3IChGT1YpOjwvc3Ryb25nPiBIb3cgd2lkZSB0aGUgY2FtZXJhIGxlbnMgc2Vlcy4gPHN0cm9uZz5OZWFyIENsaXAgUGxhbmU6PC9zdHJvbmc+IFRoZSBjbG9zZXN0IGRpc3RhbmNlIHRoZSBjYW1lcmEgd2lsbCBkcmF3IGJlZm9yZSBjdXR0aW5nIG9iamVjdHMgb2ZmLicsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBDb25uZWN0aW9uOiBDYW1lcmEgRk9WIGFuZCBwcm9qZWN0aW9uIG1hdHJpY2VzIGFyZSB1c2VkIGluIGV2ZXJ5IDNEIGdhbWUgZW5naW5lLCBmbGlnaHQgc2ltdWxhdG9yLCBhbmQgYXJjaGl0ZWN0dXJhbCB3YWxrdGhyb3VnaC4nLFxuICB9LFxuICB6YnVmZmVyOiB7XG4gICAgaWQ6ICd6YnVmZmVyJyxcbiAgICBzaG9ydE5hbWU6ICcyLiBaLUJ1ZmZlcicsXG4gICAgdGFnOiAnU1RBR0UgMDIgLy8gWi1CVUZGRVIgJiBERVBUSCcsXG4gICAgdGl0bGU6ICdaLUJ1ZmZlciAmIERlcHRoIFNvcnRpbmcnLFxuICAgIGdvYWw6ICdFbGltaW5hdGUgWi1maWdodGluZyBmbGlja2VyIGJ5IGdpdmluZyBlYWNoIG92ZXJsYXBwaW5nIGVtYmxlbSBsYXllciBjbGVhbiBkZXB0aCBzZXBhcmF0aW9uIGFuZCAyNC1iaXQgWi1idWZmZXIgcHJlY2lzaW9uLicsXG4gICAgbW9kYWxUaXRsZTogJ1N0YWdlIDI6IFotQnVmZmVyICYgRGVwdGggU29ydGluZycsXG4gICAgbW9kYWxCb2R5OiAnT2ggbm9cdTIwMTR0aGUgdGhyZWUgZW1ibGVtIHBsYXRlcyBvbiBvdXIgc3R1ZGlvIG1vbnVtZW50IGFyZSBmbGlja2VyaW5nIHdpbGRseSEgQmVjYXVzZSBhbGwgdGhyZWUgcGxhdGVzIHNpdCBhdCBuZWFybHkgdGhlIGV4YWN0IHNhbWUgZGlzdGFuY2UgZnJvbSB0aGUgY2FtZXJhLCB0aGUgR1BVIGNhbm5vdCB0ZWxsIHdoaWNoIHRyaWFuZ2xlIGlzIGluIGZyb250LiBUaGlzIGdsaXRjaCBpcyBjYWxsZWQgWi1maWdodGluZy4nLFxuICAgIHZvY2FiSHRtbDogJzxzdHJvbmc+Wi1CdWZmZXIgKERlcHRoIEJ1ZmZlcik6PC9zdHJvbmc+IEEgaGlkZGVuIG1lbW9yeSBncmlkIHRoYXQgcmVjb3JkcyBob3cgZmFyIGF3YXkgZXZlcnkgcGl4ZWwgaXMgZnJvbSB0aGUgY2FtZXJhIHNvIGNsb3NlciBvYmplY3RzIGNsZWFubHkgY292ZXIgZmFydGhlciBvbmVzLiA8c3Ryb25nPlotRmlnaHRpbmc6PC9zdHJvbmc+IEZsaWNrZXJpbmcgc3RyaXBlcyBjYXVzZWQgd2hlbiB0d28gc3VyZmFjZXMgdGllIGZvciB0aGUgc2FtZSBkZXB0aC4nLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgQ29ubmVjdGlvbjogV2hlbmV2ZXIgeW91IHNlZSBmbGlja2VyaW5nIHBvc3RlcnMgb3Igcm9hZHMgaW4gYSAzRCBnYW1lLCB5b3UgYXJlIHdpdG5lc3NpbmcgWi1maWdodGluZ1x1MjAxNGZpeGVkIGJ5IHNlcGFyYXRpbmcgbGF5ZXJzIG9yIHVwZ3JhZGluZyB0byBhIDI0LWJpdCBkZXB0aCBidWZmZXIuJyxcbiAgfSxcbiAgbm9ybWFsczoge1xuICAgIGlkOiAnbm9ybWFscycsXG4gICAgc2hvcnROYW1lOiAnMy4gTm9ybWFscycsXG4gICAgdGFnOiAnU1RBR0UgMDMgLy8gU1VSRkFDRSBOT1JNQUxTJyxcbiAgICB0aXRsZTogJ1N1cmZhY2UgTm9ybWFscyAmIFNoYWRpbmcnLFxuICAgIGdvYWw6ICdDbGljayB0aGUgZGFyaywgaW5zaWRlLW91dCBjcnlzdGFsIGZhY2VzIChvciB1c2UgdGhlIGZhY2UgYnV0dG9ucykgdG8gZmxpcCB0aGVpciBpbnZlcnRlZCBzdXJmYWNlIG5vcm1hbHMgb3V0d2FyZCB0b3dhcmQgdGhlIGxpZ2h0LicsXG4gICAgbW9kYWxUaXRsZTogJ1N0YWdlIDM6IFN1cmZhY2UgTm9ybWFscyAmIFNoYWRpbmcnLFxuICAgIG1vZGFsQm9keTogJ0hhbGYgb2Ygb3VyIHZveGVsIGNyeXN0YWwgbG9va3MgcGl0Y2gtZGFyayBhbmQgaW5zaWRlLW91dCEgVGhhdCBoYXBwZW5zIHdoZW4gYSB0cmlhbmdsZVx1MjAxOXMgU3VyZmFjZSBOb3JtYWwgYXJyb3cgcG9pbnRzIGlud2FyZCBpbnN0ZWFkIG9mIG91dHdhcmQuIFRoZSBzaGFkZXIgY29tcGFyZXMgdGhlIG5vcm1hbCBhcnJvdyBhZ2FpbnN0IHRoZSBsaWdodCBkaXJlY3Rpb25cdTIwMTR3aGVuIGl0IHBvaW50cyB0aGUgd3Jvbmcgd2F5LCB0aGUgZmFjZSByZWNlaXZlcyB6ZXJvIGxpZ2h0LicsXG4gICAgdm9jYWJIdG1sOiAnPHN0cm9uZz5TdXJmYWNlIE5vcm1hbDo8L3N0cm9uZz4gQW4gaW52aXNpYmxlIGFycm93IHN0aWNraW5nIHN0cmFpZ2h0IG91dCAoOTBcdTAwQjApIGZyb20gYSBmbGF0IHRyaWFuZ2xlIHRvIHRlbGwgdGhlIGxpZ2h0aW5nIHNoYWRlciB3aGljaCB3YXkgdGhlIHN1cmZhY2UgZmFjZXMuIDxzdHJvbmc+RG90IFByb2R1Y3QgKE4gXHUwMEI3IEwpOjwvc3Ryb25nPiBNZWFzdXJlcyBob3cgZGlyZWN0bHkgYSBub3JtYWwgYXJyb3cgZmFjZXMgdGhlIGxpZ2h0LicsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBDb25uZWN0aW9uOiAzRCBtb2RlbGVycyBjaGVjayBhbmQgcmVjYWxjdWxhdGUgbm9ybWFscyBpbiBCbGVuZGVyIGFuZCBNYXlhIHNvIGNoYXJhY3RlcnMgYW5kIGJ1aWxkaW5ncyBzaGFkZSBzbW9vdGhseSBpbnN0ZWFkIG9mIHR1cm5pbmcgYmxhY2suJyxcbiAgfSxcbiAgcmF5dHJhY2luZzoge1xuICAgIGlkOiAncmF5dHJhY2luZycsXG4gICAgc2hvcnROYW1lOiAnNC4gUmF5IFRyYWNpbmcnLFxuICAgIHRhZzogJ1NUQUdFIDA0IC8vIFJBWSBUUkFDSU5HJyxcbiAgICB0aXRsZTogJ1NpbmdsZS1Cb3VuY2UgUmF5IFRyYWNpbmcnLFxuICAgIGdvYWw6ICdBaW0gdGhlIHN0dWRpbyBsaWdodCBiZWFtIGFuZCB0d28gbWlycm9yIHBhbmVscyBzbyB0aGUgcmVmbGVjdGVkIHJheSBoaXRzIHRoZSBDcnlzdGFsIENvcmUsIHRoZW4gc29mdGVuIHRoZSBzaGFkb3cgcmFkaXVzLicsXG4gICAgbW9kYWxUaXRsZTogJ1N0YWdlIDQ6IFJheSBUcmFjaW5nICYgUmVmbGVjdGlvbnMnLFxuICAgIG1vZGFsQm9keTogJ1RpbWUgZm9yIHRoZSBmaW5hbGUhIEluc3RlYWQgb2YgZmFraW5nIHJlZmxlY3Rpb25zLCBSYXkgVHJhY2luZyBzaG9vdHMgbWF0aGVtYXRpY2FsIGxpZ2h0IHJheXMgdGhyb3VnaCB0aGUgM0Qgc2NlbmUgYW5kIGJvdW5jZXMgdGhlbSBvZmYgZ2xvc3N5IG1pcnJvcnMgdXNpbmcgdGhlIGxhdyBvZiByZWZsZWN0aW9uIChhbmdsZSBpbiBlcXVhbHMgYW5nbGUgb3V0KS4gVHVuZSB0aGUgZW1pdHRlciwgbWlycm9ycywgYW5kIGFyZWEtbGlnaHQgc29mdG5lc3MgdG8gaWxsdW1pbmF0ZSB0aGUgQ3J5c3RhbCBDb3JlIScsXG4gICAgdm9jYWJIdG1sOiAnPHN0cm9uZz5SYXkgVHJhY2luZzo8L3N0cm9uZz4gU2ltdWxhdGluZyByZWFsIGxpZ2h0IGJlYW1zIHRyYXZlbGluZyBhbmQgYm91bmNpbmcgb2ZmIHJlZmxlY3RpdmUgc3VyZmFjZXMgZm9yIGNyaXNwIHJlZmxlY3Rpb25zIGFuZCByZWFsaXN0aWMgc2hhZG93cy4gPHN0cm9uZz5Tb2Z0IFNoYWRvdzo8L3N0cm9uZz4gQSBzbW9vdGgsIGZlYXRoZXJlZCBzaGFkb3cgZWRnZSBjcmVhdGVkIGJ5IGEgd2lkZSBzdHVkaW8gbGlnaHQgc291cmNlIGluc3RlYWQgb2YgYSB0aW55IHBpbnByaWNrIGJ1bGIuJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLVdvcmxkIENvbm5lY3Rpb246IE1vZGVybiBHUFVzIHVzZSBoYXJkd2FyZSByYXkgdHJhY2luZyB0byBjcmVhdGUgbGlmZWxpa2UgcmVmbGVjdGlvbnMgaW4gd2F0ZXIsIGdsYXNzLCBjYXIgcGFpbnQsIGFuZCBhbmltYXRlZCBmaWxtcy4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX0VOVFJJRVM6IEdsb3NzYXJ5RW50cnlbXSA9IFtcbiAge1xuICAgIHRlcm06ICdWZXJ0ZXggUHJvamVjdGlvbicsXG4gICAgcGxhaW46ICdUdXJuaW5nIDNEIGNvcm5lciBwb2ludHMgKFgsIFksIFopIGludG8gZmxhdCAyRCBwaXhlbCBwb3NpdGlvbnMgKFgsIFkpIHNvIGEgM0Qgd29ybGQgZml0cyBvbiB5b3VyIGZsYXQgc2NyZWVuLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnV2lyZWZyYW1lJyxcbiAgICBwbGFpbjogJ0FuIFgtcmF5IHZpZXcgc2hvd2luZyBvbmx5IHRoZSB0cmlhbmdsZSBlZGdlcyBvZiBhIDNEIG1vZGVsIHdpdGhvdXQgc29saWQgcGFpbnQgb3IgbGlnaHRpbmcuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdGaWVsZCBvZiBWaWV3IChGT1YpJyxcbiAgICBwbGFpbjogJ0hvdyB3aWRlIHRoZSB2aXJ0dWFsIGNhbWVyYSBsZW5zIHNlZXMsIG1lYXN1cmVkIGluIGRlZ3JlZXMuIFRvbyB3aWRlIHN0cmV0Y2hlcyBlZGdlczsgNDVcdTAwQjBcdTIwMTM1NVx1MDBCMCBsb29rcyBuYXR1cmFsLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnWi1CdWZmZXIgKERlcHRoIEJ1ZmZlciknLFxuICAgIHBsYWluOiAnQSBoaWRkZW4gZGVwdGggbWFwIHN0b3JpbmcgaG93IGZhciBlYWNoIHBpeGVsIGlzIGZyb20gdGhlIGNhbWVyYSBzbyBjbG9zZXIgc3VyZmFjZXMgaGlkZSBmYXJ0aGVyIG9uZXMuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdaLUZpZ2h0aW5nJyxcbiAgICBwbGFpbjogJ0ZsaWNrZXJpbmcgc3RyaXBlcyB0aGF0IGhhcHBlbiB3aGVuIHR3byAzRCBzdXJmYWNlcyBzaXQgYXQgdGhlIGV4YWN0IHNhbWUgZGVwdGggYW5kIGZpZ2h0IG92ZXIgd2hpY2ggcGl4ZWwgd2lucy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1N1cmZhY2UgTm9ybWFsJyxcbiAgICBwbGFpbjogJ0FuIGludmlzaWJsZSBhcnJvdyBzdGlja2luZyBzdHJhaWdodCBvdXQgb2YgYSB0cmlhbmdsZSBhdCA5MFx1MDBCMC4gTGlnaHRpbmcgc2hhZGVycyB1c2UgaXQgdG8gY29tcHV0ZSBicmlnaHRuZXNzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQWxiZWRvIC8gVGV4dHVyZScsXG4gICAgcGxhaW46ICdUaGUgYmFzZSBjb2xvciBvciB3cmFwcGVkIDJEIGltYWdlIHBhdHRlcm4gcGFpbnRlZCBvbnRvIGEgM0Qgc3VyZmFjZSBiZWZvcmUgbGlnaHRpbmcgYW5kIHNoYWRvd3MgYXJlIGFkZGVkLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnUmF5IFRyYWNpbmcnLFxuICAgIHBsYWluOiAnVHJhY2luZyBzaW11bGF0ZWQgcmF5cyBvZiBsaWdodCBhcyB0aGV5IGJvdW5jZSBvZmYgbWlycm9ycyBhbmQgZ2xvc3N5IG9iamVjdHMgdG8gcmVuZGVyIGFjY3VyYXRlIHJlZmxlY3Rpb25zIGFuZCBzaGFkb3dzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnU29mdCBTaGFkb3cnLFxuICAgIHBsYWluOiAnQSBzaGFkb3cgd2l0aCBhIGdlbnRseSBibHVycmVkIGVkZ2UgcHJvZHVjZWQgYnkgYSB3aWRlciBsaWdodCBzb3VyY2UsIG1ha2luZyBzY2VuZXMgbG9vayBuYXR1cmFsIGFuZCByZWFsaXN0aWMuJyxcbiAgfSxcbl07XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgU3R1ZGlvQXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3NoYWRlcl9waXBlbGluZV9zdHVkaW9fbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vc3R1ZGlvX2JnbS5tcDMnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICB0b2dnbGU6ICdhc3NldHMvYXVkaW8vc2Z4X3RvZ2dsZS53YXYnLFxuICAgICAgZmxpcDogJ2Fzc2V0cy9hdWRpby9zZnhfZmxpcC53YXYnLFxuICAgICAgcmF5OiAnYXNzZXRzL2F1ZGlvL3NmeF9yYXlfcGluZy53YXYnLFxuICAgICAgZXJyb3I6ICdhc3NldHMvYXVkaW8vc2Z4X2Vycm9yLndhdicsXG4gICAgICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF90aWNrLndhdicsXG4gICAgICBmYW5mYXJlOiAnYXNzZXRzL2F1ZGlvL3NmeF9mYW5mYXJlLndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6ICdjbGljaycgfCAndG9nZ2xlJyB8ICdmbGlwJyB8ICdyYXknIHwgJ2Vycm9yJyB8ICd0aWNrJyB8ICdmYW5mYXJlJywgb3B0cz86IHsgcmF0ZT86IG51bWJlcjsgdm9sdW1lPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIFN0YWdlSWQsXG4gIFN0YWdlMVBhcmFtcyxcbiAgU3RhZ2UyUGFyYW1zLFxuICBTdGFnZTNQYXJhbXMsXG4gIFN0YWdlNFBhcmFtcyxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgUmF5MkRQb2ludCB7XG4gIHg6IG51bWJlcjtcbiAgejogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEluc3BlY3RvclNuYXBzaG90IHtcbiAgc3RhZ2U6IFN0YWdlSWQ7XG4gIHRpbWU6IG51bWJlcjtcbiAgd2lyZWZyYW1lOiBib29sZWFuO1xuICBzMTogU3RhZ2UxUGFyYW1zO1xuICBzMjogU3RhZ2UyUGFyYW1zO1xuICBzMzogU3RhZ2UzUGFyYW1zO1xuICBzNDogU3RhZ2U0UGFyYW1zO1xuICByYXlQb2ludHM6IFJheTJEUG9pbnRbXTtcbiAgbWlycm9yQVBvczogUmF5MkRQb2ludDtcbiAgbWlycm9yQlBvczogUmF5MkRQb2ludDtcbiAgdGFyZ2V0UG9zOiBSYXkyRFBvaW50O1xuICBlbWl0dGVyUG9zOiBSYXkyRFBvaW50O1xufVxuXG5leHBvcnQgY2xhc3MgSW5zcGVjdG9yMkQge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJzJEIGNvbnRleHQgdW5hdmFpbGFibGUgZm9yIGluc3BlY3RvcicpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICB9XG5cbiAgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMTIwLCBNYXRoLmZsb29yKHJlY3Qud2lkdGggKiBkcHIpKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoODAsIE1hdGguZmxvb3IocmVjdC5oZWlnaHQgKiBkcHIpKTtcbiAgICBpZiAodGhpcy5jYW52YXMud2lkdGggIT09IHcgfHwgdGhpcy5jYW52YXMuaGVpZ2h0ICE9PSBoKSB7XG4gICAgICB0aGlzLmNhbnZhcy53aWR0aCA9IHc7XG4gICAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBoO1xuICAgIH1cbiAgfVxuXG4gIHJlbmRlcihzbmFwOiBJbnNwZWN0b3JTbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMucmVzaXplKCk7XG4gICAgY29uc3QgeyBjdHgsIGNhbnZhcyB9ID0gdGhpcztcbiAgICBjb25zdCB3ID0gY2FudmFzLndpZHRoO1xuICAgIGNvbnN0IGggPSBjYW52YXMuaGVpZ2h0O1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gU3VidGxlIGRhcmsgYmx1ZXByaW50IGdyaWRcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwNzBiMTInO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgzNCwgMjExLCAyMzgsIDAuMDgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBzdGVwID0gMjAgKiBkcHI7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPCB3OyB4ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICBjdHgubGluZVRvKHgsIGgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IGg7IHkgKz0gc3RlcCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCB5KTtcbiAgICAgIGN0eC5saW5lVG8odywgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgaWYgKHNuYXAuc3RhZ2UgPT09ICdwcm9qZWN0aW9uJykge1xuICAgICAgdGhpcy5kcmF3UHJvamVjdGlvbih3LCBoLCBkcHIsIHNuYXApO1xuICAgIH0gZWxzZSBpZiAoc25hcC5zdGFnZSA9PT0gJ3pidWZmZXInKSB7XG4gICAgICB0aGlzLmRyYXdaQnVmZmVyKHcsIGgsIGRwciwgc25hcCk7XG4gICAgfSBlbHNlIGlmIChzbmFwLnN0YWdlID09PSAnbm9ybWFscycpIHtcbiAgICAgIHRoaXMuZHJhd05vcm1hbHModywgaCwgZHByLCBzbmFwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5kcmF3UmF5VHJhY2luZyh3LCBoLCBkcHIsIHNuYXApO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQcm9qZWN0aW9uKHc6IG51bWJlciwgaDogbnVtYmVyLCBkcHI6IG51bWJlciwgc25hcDogSW5zcGVjdG9yU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCB7IGN0eCB9ID0gdGhpcztcbiAgICBjb25zdCB7IGZvdiwgc2tldywgbmVhckNsaXAgfSA9IHNuYXAuczE7XG4gICAgY29uc3QgZm92T2sgPSBmb3YgPj0gNDQgJiYgZm92IDw9IDU2O1xuICAgIGNvbnN0IHNrZXdPayA9IE1hdGguYWJzKHNrZXcpIDw9IDAuMDQ7XG4gICAgY29uc3QgY2xpcE9rID0gbmVhckNsaXAgPD0gMC42NTtcblxuICAgIC8vIExlZnQgaGFsZjogQ2FtZXJhIEZydXN0dW1cbiAgICBjb25zdCBjYW1YID0gdyAqIDAuMDk7XG4gICAgY29uc3QgY2FtWSA9IGggKiAwLjU0O1xuICAgIGNvbnN0IGZydXN0dW1MZW4gPSB3ICogMC4zNjtcbiAgICBjb25zdCBoYWxmQW5nbGUgPSAoKGZvdiAqIDAuNSkgKiBNYXRoLlBJKSAvIDE4MDtcbiAgICBjb25zdCBzcHJlYWQgPSBNYXRoLm1pbihoICogMC40MiwgTWF0aC50YW4oaGFsZkFuZ2xlKSAqIGZydXN0dW1MZW4gKiAwLjYyKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IGZvdk9rID8gJyMxMGI5ODEnIDogJyNmNTllMGInO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjYgKiBkcHI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY2FtWCwgY2FtWSk7XG4gICAgY3R4LmxpbmVUbyhjYW1YICsgZnJ1c3R1bUxlbiwgY2FtWSAtIHNwcmVhZCk7XG4gICAgY3R4LmxpbmVUbyhjYW1YICsgZnJ1c3R1bUxlbiwgY2FtWSArIHNwcmVhZCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBmb3ZPayA/ICdyZ2JhKDE2LCAxODUsIDEyOSwgMC4xMCknIDogJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjEwKSc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBOZWFyIGNsaXAgbGluZVxuICAgIGNvbnN0IG5lYXJGcmFjID0gTWF0aC5taW4oMC44OCwgTWF0aC5tYXgoMC4xMiwgKG5lYXJDbGlwIC0gMC4xKSAvIDQuMSkpO1xuICAgIGNvbnN0IG5lYXJYID0gY2FtWCArIGZydXN0dW1MZW4gKiBuZWFyRnJhYztcbiAgICBjb25zdCBuZWFySGFsZkggPSBzcHJlYWQgKiBuZWFyRnJhYztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjbGlwT2sgPyAnIzIyZDNlZScgOiAnI2Y0M2Y1ZSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuMiAqIGRwcjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhuZWFyWCwgY2FtWSAtIG5lYXJIYWxmSCAtIDYgKiBkcHIpO1xuICAgIGN0eC5saW5lVG8obmVhclgsIGNhbVkgKyBuZWFySGFsZkggKyA2ICogZHByKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBDYW1lcmEgZG90XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMjJkM2VlJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjYW1YLCBjYW1ZLCA0ICogZHByLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFJpZ2h0IGhhbGY6IFByb2plY3RlZCAyRCBWaWV3cG9ydCBUcmlhbmdsZSBQcmV2aWV3XG4gICAgY29uc3QgdnBYID0gdyAqIDAuNTU7XG4gICAgY29uc3QgdnBZID0gaCAqIDAuMTY7XG4gICAgY29uc3QgdnBXID0gdyAqIDAuMzk7XG4gICAgY29uc3QgdnBIID0gaCAqIDAuNzI7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjQ1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMiAqIGRwcjtcbiAgICBjdHguc3Ryb2tlUmVjdCh2cFgsIHZwWSwgdnBXLCB2cEgpO1xuXG4gICAgLy8gUHJvamVjdGVkIHNwaXJlIHRyaWFuZ2xlXG4gICAgY29uc3QgY3ggPSB2cFggKyB2cFcgKiAwLjU7XG4gICAgY29uc3QgY3kgPSB2cFkgKyB2cEggKiAwLjU1O1xuICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgoMC40NSwgTWF0aC5taW4oMS4yLCA1MCAvIE1hdGgubWF4KDI1LCBmb3YpKSk7XG4gICAgY29uc3QgdG9wWCA9IGN4ICsgc2tldyAqIHZwVyAqIDAuNjU7XG4gICAgY29uc3QgdG9wWSA9IGN5IC0gdnBIICogMC4zNiAqIHNjYWxlO1xuICAgIGNvbnN0IGxlZnRYID0gY3ggLSB2cFcgKiAwLjI1ICogc2NhbGU7XG4gICAgY29uc3QgcmlnaHRYID0gY3ggKyB2cFcgKiAwLjI1ICogc2NhbGU7XG4gICAgY29uc3QgYmFzZVkgPSBjeSArIHZwSCAqIDAuMjYgKiBzY2FsZTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IHNrZXdPayAmJiBjbGlwT2sgJiYgZm92T2sgPyAnIzEwYjk4MScgOiAnIzIyZDNlZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHNuYXAud2lyZWZyYW1lID8gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjA4KScgOiAncmdiYSgzNCwgMjExLCAyMzgsIDAuMjQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS44ICogZHByO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHRvcFgsIHRvcFkpO1xuICAgIGN0eC5saW5lVG8ocmlnaHRYLCBiYXNlWSk7XG4gICAgY3R4LmxpbmVUbyhsZWZ0WCwgYmFzZVkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFZlcnRleCBkb3RzXG4gICAgZm9yIChjb25zdCBbdngsIHZ5XSBvZiBbW3RvcFgsIHRvcFldLCBbcmlnaHRYLCBiYXNlWV0sIFtsZWZ0WCwgYmFzZVldXSkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZjU5ZTBiJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmModngsIHZ5LCAzLjIgKiBkcHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gTGFiZWxzXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhM2I4JztcbiAgICBjdHguZm9udCA9IGAkezEwICogZHByfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC5maWxsVGV4dChgRk9WICR7TWF0aC5yb3VuZChmb3YpfVx1MDBCMGAsIDEwICogZHByLCAxNSAqIGRwcik7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGNsaXBPayA/ICcjMjJkM2VlJyA6ICcjZjQzZjVlJztcbiAgICBjdHguZmlsbFRleHQoYENMSVAgJHtuZWFyQ2xpcC50b0ZpeGVkKDIpfW1gLCAxMCAqIGRwciwgaCAtIDggKiBkcHIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgY3R4LmZpbGxUZXh0KCcyRCBWSUVXUE9SVCAoWCxZKScsIHZwWCwgdnBZIC0gNCAqIGRwcik7XG4gIH1cblxuICBwcml2YXRlIGRyYXdaQnVmZmVyKHc6IG51bWJlciwgaDogbnVtYmVyLCBkcHI6IG51bWJlciwgc25hcDogSW5zcGVjdG9yU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCB7IGN0eCB9ID0gdGhpcztcbiAgICBjb25zdCB7IGJhY2taLCBtaWRaLCBmcm9udFosIHByZWNpc2lvbkJpdHMgfSA9IHNuYXAuczI7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICAgIGN0eC5mb250ID0gYCR7MTAgKiBkcHJ9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxUZXh0KGBaLUJVRkZFUiBDUk9TUy1TRUNUSU9OICgke3ByZWNpc2lvbkJpdHN9LUJJVClgLCAxMCAqIGRwciwgMTUgKiBkcHIpO1xuXG4gICAgLy8gQXhpcyBsaW5lIChGYXIgLT4gTmVhcilcbiAgICBjb25zdCBheGlzWSA9IGggKiAwLjU4O1xuICAgIGNvbnN0IHgwID0gdyAqIDAuMTI7XG4gICAgY29uc3QgeDEgPSB3ICogMC44ODtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41ICogZHByO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgwLCBheGlzWSk7XG4gICAgY3R4LmxpbmVUbyh4MSwgYXhpc1kpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzY0NzQ4Yic7XG4gICAgY3R4LmZpbGxUZXh0KCdGQVIgKC1aKScsIHgwLCBoIC0gOCAqIGRwcik7XG4gICAgY3R4LmZpbGxUZXh0KCdDQU1FUkEgKCtaKScsIHgxIC0gNjggKiBkcHIsIGggLSA4ICogZHByKTtcblxuICAgIC8vIERyYXcgcXVhbnRpemF0aW9uIHRpY2tzIGJhc2VkIG9uIHByZWNpc2lvbkJpdHNcbiAgICBjb25zdCB0aWNrcyA9IHByZWNpc2lvbkJpdHMgPT09IDggPyA4IDogcHJlY2lzaW9uQml0cyA9PT0gMTYgPyAxNiA6IDMyO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHByZWNpc2lvbkJpdHMgPT09IDI0ID8gJ3JnYmEoMTYsIDE4NSwgMTI5LCAwLjM1KScgOiAncmdiYSgyNDUsIDE1OCwgMTEsIDAuMzIpJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSB0aWNrczsgaSsrKSB7XG4gICAgICBjb25zdCB0eCA9IHgwICsgKCh4MSAtIHgwKSAqIGkpIC8gdGlja3M7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHR4LCBheGlzWSAtIDQgKiBkcHIpO1xuICAgICAgY3R4LmxpbmVUbyh0eCwgYXhpc1kgKyA0ICogZHByKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICBjb25zdCB0b1ggPSAoejogbnVtYmVyKSA9PiB4MCArICgoeiArIDAuMzIpIC8gMC42NCkgKiAoeDEgLSB4MCk7XG4gICAgY29uc3QgbGF5ZXJzID0gW1xuICAgICAgeyBsYWJlbDogJ0JBQ0snLCB6OiBiYWNrWiwgY29sb3I6ICcjMzhiZGY4JywgaE9mZjogLTM0ICogZHByIH0sXG4gICAgICB7IGxhYmVsOiAnTUlEJywgejogbWlkWiwgY29sb3I6ICcjZjU5ZTBiJywgaE9mZjogLTI0ICogZHByIH0sXG4gICAgICB7IGxhYmVsOiAnRlJPTlQnLCB6OiBmcm9udFosIGNvbG9yOiAnIzEwYjk4MScsIGhPZmY6IC0xNCAqIGRwciB9LFxuICAgIF07XG5cbiAgICAvLyBDaGVjayBvdmVybGFwc1xuICAgIGNvbnN0IGdhcDEgPSBtaWRaIC0gYmFja1o7XG4gICAgY29uc3QgZ2FwMiA9IGZyb250WiAtIG1pZFo7XG4gICAgY29uc3QgY29uZmxpY3QgPSBnYXAxIDwgMC4wOCB8fCBnYXAyIDwgMC4wODtcblxuICAgIGZvciAoY29uc3QgbCBvZiBsYXllcnMpIHtcbiAgICAgIGNvbnN0IGx4ID0gdG9YKGwueik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBsLmNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDMgKiBkcHI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGx4LCBheGlzWSArIGwuaE9mZik7XG4gICAgICBjdHgubGluZVRvKGx4LCBheGlzWSArIDE4ICogZHByKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGwuY29sb3I7XG4gICAgICBjdHguZmlsbFRleHQobC5sYWJlbCwgbHggLSAxNCAqIGRwciwgYXhpc1kgKyBsLmhPZmYgLSA1ICogZHByKTtcbiAgICB9XG5cbiAgICBjdHguZmlsbFN0eWxlID0gY29uZmxpY3QgPyAnI2Y0M2Y1ZScgOiAnIzEwYjk4MSc7XG4gICAgY3R4LmZvbnQgPSBgYm9sZCAkezEwICogZHByfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC5maWxsVGV4dChcbiAgICAgIGNvbmZsaWN0ID8gJ1x1MjZBMCBaLUZJR0hUSU5HIScgOiAnXHUyNzEzIENMRUFOIERFUFRIJyxcbiAgICAgIHcgLSAxMCAqIGRwcixcbiAgICAgIDE1ICogZHByLFxuICAgICk7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgfVxuXG4gIHByaXZhdGUgZHJhd05vcm1hbHModzogbnVtYmVyLCBoOiBudW1iZXIsIGRwcjogbnVtYmVyLCBzbmFwOiBJbnNwZWN0b3JTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IHsgY3R4IH0gPSB0aGlzO1xuICAgIGNvbnN0IHsgaW52ZXJ0ZWQgfSA9IHNuYXAuczM7XG4gICAgY29uc3QgaW52ZXJ0ZWRDb3VudCA9IGludmVydGVkLmZpbHRlcihCb29sZWFuKS5sZW5ndGg7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICAgIGN0eC5mb250ID0gYCR7MTAgKiBkcHJ9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxUZXh0KCdTVVJGQUNFIE5PUk1BTCBWRUNUT1JTIChOIFx1MDBCNyBMKScsIDEwICogZHByLCAxNSAqIGRwcik7XG5cbiAgICAvLyBEcmF3IGhleGFnb25hbCBjcm9zcy1zZWN0aW9uIG9mIHRoZSA2IGNyeXN0YWwgZmFjZXNcbiAgICBjb25zdCBjeCA9IHcgKiAwLjM0O1xuICAgIGNvbnN0IGN5ID0gaCAqIDAuNTY7XG4gICAgY29uc3QgciA9IE1hdGgubWluKHcgKiAwLjE5LCBoICogMC4zMCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgICAgY29uc3QgYTAgPSAoaSAvIDYpICogTWF0aC5QSSAqIDIgLSBNYXRoLlBJIC8gMjtcbiAgICAgIGNvbnN0IGExID0gKChpICsgMSkgLyA2KSAqIE1hdGguUEkgKiAyIC0gTWF0aC5QSSAvIDI7XG4gICAgICBjb25zdCB4MCA9IGN4ICsgTWF0aC5jb3MoYTApICogcjtcbiAgICAgIGNvbnN0IHkwID0gY3kgKyBNYXRoLnNpbihhMCkgKiByO1xuICAgICAgY29uc3QgeDEgPSBjeCArIE1hdGguY29zKGExKSAqIHI7XG4gICAgICBjb25zdCB5MSA9IGN5ICsgTWF0aC5zaW4oYTEpICogcjtcbiAgICAgIGNvbnN0IG14ID0gKHgwICsgeDEpICogMC41O1xuICAgICAgY29uc3QgbXkgPSAoeTAgKyB5MSkgKiAwLjU7XG4gICAgICBjb25zdCBtaWRBID0gKGEwICsgYTEpICogMC41O1xuXG4gICAgICBjb25zdCBpc0ludiA9IGludmVydGVkW2ldO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNJbnYgPyAnI2Y0M2Y1ZScgOiAnIzEwYjk4MSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi40ICogZHByO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4MCwgeTApO1xuICAgICAgY3R4LmxpbmVUbyh4MSwgeTEpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBOb3JtYWwgYXJyb3cgKG91dHdhcmQgaWYgY2xlYW4sIGlud2FyZCBpZiBpbnZlcnRlZClcbiAgICAgIGNvbnN0IGRpciA9IGlzSW52ID8gLTEgOiAxO1xuICAgICAgY29uc3QgbGVuID0gMTYgKiBkcHI7XG4gICAgICBjb25zdCBheCA9IG14ICsgTWF0aC5jb3MobWlkQSkgKiBsZW4gKiBkaXI7XG4gICAgICBjb25zdCBheSA9IG15ICsgTWF0aC5zaW4obWlkQSkgKiBsZW4gKiBkaXI7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0ludiA/ICcjZmI3MTg1JyA6ICcjMzRkMzk5JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjggKiBkcHI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKG14LCBteSk7XG4gICAgICBjdHgubGluZVRvKGF4LCBheSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0ludiA/ICcjZjQzZjVlJyA6ICcjMTBiOTgxJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoYXgsIGF5LCAyLjUgKiBkcHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gUmlnaHQgc2lkZSBzdGF0dXMgbGVnZW5kXG4gICAgY29uc3QgcnggPSB3ICogMC42MjtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmOGZhZmMnO1xuICAgIGN0eC5mb250ID0gYGJvbGQgJHsxMSAqIGRwcn1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHguZmlsbFRleHQoYENMRUFOOiAkezYgLSBpbnZlcnRlZENvdW50fS82YCwgcngsIGggKiAwLjQwKTtcbiAgICBjdHguZmlsbFN0eWxlID0gaW52ZXJ0ZWRDb3VudCA9PT0gMCA/ICcjMTBiOTgxJyA6ICcjZjQzZjVlJztcbiAgICBjdHguZmlsbFRleHQoYElOVkVSVEVEOiAke2ludmVydGVkQ291bnR9YCwgcngsIGggKiAwLjU2KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICAgIGN0eC5mb250ID0gYCR7OS41ICogZHByfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC5maWxsVGV4dCgnTiBcdTAwQjcgTCA+IDAgPSBMSVQnLCByeCwgaCAqIDAuNzQpO1xuICAgIGN0eC5maWxsVGV4dCgnTiBcdTAwQjcgTCA8IDAgPSBEQVJLJywgcngsIGggKiAwLjg4KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1JheVRyYWNpbmcodzogbnVtYmVyLCBoOiBudW1iZXIsIGRwcjogbnVtYmVyLCBzbmFwOiBJbnNwZWN0b3JTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IHsgY3R4IH0gPSB0aGlzO1xuICAgIGNvbnN0IHsgcmF5UG9pbnRzLCBtaXJyb3JBUG9zLCBtaXJyb3JCUG9zLCB0YXJnZXRQb3MsIGVtaXR0ZXJQb3MsIHM0IH0gPSBzbmFwO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhM2I4JztcbiAgICBjdHguZm9udCA9IGAkezEwICogZHByfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC5maWxsVGV4dCgnVE9QLURPV04gUkFZIEJPVU5DRSAoUiA9IEkgLSAyKElcdTAwQjdOKU4pJywgMTAgKiBkcHIsIDE1ICogZHByKTtcblxuICAgIC8vIE1hcCBzdHVkaW8gWFogKC0zLjIuLjMuMikgdG8gY2FudmFzXG4gICAgY29uc3QgcGFkWCA9IHcgKiAwLjEyO1xuICAgIGNvbnN0IHBhZFkgPSBoICogMC4yMjtcbiAgICBjb25zdCBtYXBYID0gKHg6IG51bWJlcikgPT4gcGFkWCArICgoeCArIDMuMCkgLyA2LjApICogKHcgLSBwYWRYICogMik7XG4gICAgY29uc3QgbWFwWSA9ICh6OiBudW1iZXIpID0+IHBhZFkgKyAoKHogKyAyLjQpIC8gNC44KSAqIChoIC0gcGFkWSAqIDEuNDUpO1xuXG4gICAgLy8gRHJhdyBtaXJyb3JzIGFzIGFuZ2xlZCBzZWdtZW50c1xuICAgIGNvbnN0IGRyYXdNaXJyb3IgPSAocG9zOiBSYXkyRFBvaW50LCBkZWc6IG51bWJlciwgbGFiZWw6IHN0cmluZykgPT4ge1xuICAgICAgY29uc3QgcmFkID0gKGRlZyAqIE1hdGguUEkpIC8gMTgwO1xuICAgICAgY29uc3QgaGFsZiA9IDAuNjg7XG4gICAgICBjb25zdCBkeCA9IE1hdGguY29zKHJhZCkgKiBoYWxmO1xuICAgICAgY29uc3QgZHogPSBNYXRoLnNpbihyYWQpICogaGFsZjtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMzhiZGY4JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzLjIgKiBkcHI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKG1hcFgocG9zLnggLSBkeCksIG1hcFkocG9zLnogLSBkeikpO1xuICAgICAgY3R4LmxpbmVUbyhtYXBYKHBvcy54ICsgZHgpLCBtYXBZKHBvcy56ICsgZHopKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjYmFlNmZkJztcbiAgICAgIGN0eC5mb250ID0gYCR7OSAqIGRwcn1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICAgIGN0eC5maWxsVGV4dChsYWJlbCwgbWFwWChwb3MueCkgLSA4ICogZHByLCBtYXBZKHBvcy56KSAtIDggKiBkcHIpO1xuICAgIH07XG5cbiAgICBkcmF3TWlycm9yKG1pcnJvckFQb3MsIHM0Lm1pcnJvckFBbmdsZSwgJ00xJyk7XG4gICAgZHJhd01pcnJvcihtaXJyb3JCUG9zLCBzNC5taXJyb3JCQW5nbGUsICdNMicpO1xuXG4gICAgLy8gRHJhdyBSYXkgUGF0aFxuICAgIGlmIChyYXlQb2ludHMubGVuZ3RoID49IDIpIHtcbiAgICAgIGNvbnN0IHNlZ0NvbG9ycyA9IFsnIzIyZDNlZScsICcjZjU5ZTBiJywgJyMxMGI5ODEnXTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcmF5UG9pbnRzLmxlbmd0aCAtIDE7IGkrKykge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzZWdDb2xvcnNbTWF0aC5taW4oaSwgc2VnQ29sb3JzLmxlbmd0aCAtIDEpXTtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuMiAqIGRwcjtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKG1hcFgocmF5UG9pbnRzW2ldLngpLCBtYXBZKHJheVBvaW50c1tpXS56KSk7XG4gICAgICAgIGN0eC5saW5lVG8obWFwWChyYXlQb2ludHNbaSArIDFdLngpLCBtYXBZKHJheVBvaW50c1tpICsgMV0ueikpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRW1pdHRlclxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y1OWUwYic7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMobWFwWChlbWl0dGVyUG9zLngpLCBtYXBZKGVtaXR0ZXJQb3MueiksIDQuNSAqIGRwciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDcnlzdGFsIFRhcmdldFxuICAgIGN0eC5maWxsU3R5bGUgPSBzNC5yYXlIaXRzVGFyZ2V0ID8gJyMxMGI5ODEnIDogJyNmNDNmNWUnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKG1hcFgodGFyZ2V0UG9zLngpLCBtYXBZKHRhcmdldFBvcy56KSwgNiAqIGRwciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmOGZhZmMnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjIgKiBkcHI7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IHM0LnJheUhpdHNUYXJnZXQgPyAnIzEwYjk4MScgOiAnI2Y1OWUwYic7XG4gICAgY3R4LmZvbnQgPSBgYm9sZCAkezEwICogZHByfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC5maWxsVGV4dChcbiAgICAgIHM0LnJheUhpdHNUYXJnZXQgPyAnXHUyNzEzIFRBUkdFVCBMT0NLRUQnIDogJ0FJTSBCT1VOQ0UgQVQgQ09SRScsXG4gICAgICAxMCAqIGRwcixcbiAgICAgIGggLSA4ICogZHByLFxuICAgICk7XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgdHlwZSB7XG4gIERpYWdub3N0aWNDaGVjayxcbiAgU3RhZ2VJZCxcbiAgU3RhZ2UxUGFyYW1zLFxuICBTdGFnZTJQYXJhbXMsXG4gIFN0YWdlM1BhcmFtcyxcbiAgU3RhZ2U0UGFyYW1zLFxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgdHlwZSB7IFJheTJEUG9pbnQgfSBmcm9tICcuLi9pbnNwZWN0b3IyZCc7XG5cbmNvbnN0IFBFREVTVEFMX1RPUF9ZID0gMC4zNjtcblxuaW50ZXJmYWNlIE1pcnJvckRlZiB7XG4gIHBvczogVEhSRUUuVmVjdG9yMztcbiAgaGFsZldpZHRoOiBudW1iZXI7XG4gIG1lc2g6IFRIUkVFLkdyb3VwO1xufVxuXG5leHBvcnQgY2xhc3MgU3RhZ2VNYW5hZ2VyIHtcbiAgcHVibGljIHJlYWRvbmx5IHJvb3QgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSBzdGFnZUdyb3VwczogUmVjb3JkPFN0YWdlSWQsIFRIUkVFLkdyb3VwPjtcbiAgcHJpdmF0ZSBhY3RpdmVTdGFnZTogU3RhZ2VJZCA9ICdwcm9qZWN0aW9uJztcbiAgcHJpdmF0ZSB3aXJlZnJhbWUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcblxuICAvLyBTdGFnZSAxOiAzRCBQcm9qZWN0aW9uICYgV2lyZWZyYW1lXG4gIHB1YmxpYyBzMTogU3RhZ2UxUGFyYW1zID0geyBmb3Y6IDk0LCBza2V3OiAwLjQyLCBuZWFyQ2xpcDogMy4zNSB9O1xuICBwcml2YXRlIHMxU3BpcmVHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwcml2YXRlIHMxV2lyZU92ZXJsYXk6IFRIUkVFLkxpbmVTZWdtZW50c1tdID0gW107XG4gIHByaXZhdGUgczFTb2xpZE1hdHM6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsW10gPSBbXTtcblxuICAvLyBTdGFnZSAyOiBaLUJ1ZmZlciAmIERlcHRoIFNvcnRpbmdcbiAgcHVibGljIHMyOiBTdGFnZTJQYXJhbXMgPSB7IGJhY2taOiAwLjAsIG1pZFo6IDAuMDA1LCBmcm9udFo6IDAuMDEsIHByZWNpc2lvbkJpdHM6IDggfTtcbiAgcHJpdmF0ZSBzMkJhY2tQbGF0ZSE6IFRIUkVFLk1lc2g7XG4gIHByaXZhdGUgczJNaWRQbGF0ZSE6IFRIUkVFLk1lc2g7XG4gIHByaXZhdGUgczJGcm9udFBsYXRlITogVEhSRUUuTWVzaDtcbiAgcHJpdmF0ZSBzMkdsaXRjaE1hdHM6IFRIUkVFLlNoYWRlck1hdGVyaWFsW10gPSBbXTtcbiAgcHJpdmF0ZSBzMldpcmVIZWxwZXJzOiBUSFJFRS5MaW5lU2VnbWVudHNbXSA9IFtdO1xuXG4gIC8vIFN0YWdlIDM6IFN1cmZhY2UgTm9ybWFscyAmIFNoYWRpbmdcbiAgcHVibGljIHMzOiBTdGFnZTNQYXJhbXMgPSB7XG4gICAgaW52ZXJ0ZWQ6IFt0cnVlLCBmYWxzZSwgdHJ1ZSwgZmFsc2UsIHRydWUsIGZhbHNlXSxcbiAgICBzaG93QXJyb3dzOiB0cnVlLFxuICB9O1xuICBwcml2YXRlIHMzRmFjZU1lc2hlczogVEhSRUUuTWVzaFtdID0gW107XG4gIHByaXZhdGUgczNGYWNlTWF0czogVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWxbXSA9IFtdO1xuICBwcml2YXRlIHMzQXJyb3dzOiBUSFJFRS5Hcm91cFtdID0gW107XG4gIHByaXZhdGUgczNDcnlzdGFsR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcblxuICAvLyBTdGFnZSA0OiBTaW5nbGUtQm91bmNlIFJheSBUcmFjaW5nICYgUmVmbGVjdGlvbnNcbiAgcHVibGljIHM0OiBTdGFnZTRQYXJhbXMgPSB7XG4gICAgZW1pdHRlckFuZ2xlOiAtMjYsXG4gICAgbWlycm9yQUFuZ2xlOiAxOCxcbiAgICBtaXJyb3JCQW5nbGU6IC0yMixcbiAgICBzaGFkb3dTb2Z0bmVzczogMTUsXG4gICAgcmF5SGl0c1RhcmdldDogZmFsc2UsXG4gIH07XG4gIHByaXZhdGUgczRFbWl0dGVyR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSBzNE1pcnJvckEhOiBNaXJyb3JEZWY7XG4gIHByaXZhdGUgczRNaXJyb3JCITogTWlycm9yRGVmO1xuICBwcml2YXRlIHM0VGFyZ2V0TWVzaCE6IFRIUkVFLk1lc2g7XG4gIHByaXZhdGUgczRUYXJnZXRNYXQhOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbDtcbiAgcHJpdmF0ZSBzNFNoYWRvd0RlY2FsTWF0ITogVEhSRUUuU2hhZGVyTWF0ZXJpYWw7XG4gIHByaXZhdGUgczRSYXlMaW5lczogVEhSRUUuTWVzaFtdID0gW107XG4gIHByaXZhdGUgczRJbXBhY3REb3RzOiBUSFJFRS5NZXNoW10gPSBbXTtcbiAgcHVibGljIHM0UmF5UG9pbnRzMkQ6IFJheTJEUG9pbnRbXSA9IFtdO1xuICBwdWJsaWMgcmVhZG9ubHkgczRFbWl0dGVyUG9zID0gbmV3IFRIUkVFLlZlY3RvcjMoLTIuMSwgUEVERVNUQUxfVE9QX1kgKyAwLjcyLCAxLjM1KTtcbiAgcHVibGljIHJlYWRvbmx5IHM0TWlycm9yQVBvcyA9IG5ldyBUSFJFRS5WZWN0b3IzKC0wLjM1LCBQRURFU1RBTF9UT1BfWSArIDAuNzIsIC0xLjM1KTtcbiAgcHVibGljIHJlYWRvbmx5IHM0TWlycm9yQlBvcyA9IG5ldyBUSFJFRS5WZWN0b3IzKDEuODUsIFBFREVTVEFMX1RPUF9ZICsgMC43MiwgLTAuMzUpO1xuICBwdWJsaWMgcmVhZG9ubHkgczRUYXJnZXRQb3MgPSBuZXcgVEhSRUUuVmVjdG9yMygwLjQ1LCBQRURFU1RBTF9UT1BfWSArIDAuNzIsIDEuMzUpO1xuXG4gIHByaXZhdGUgYWxsV2lyZWZyYW1lTWF0ZXJpYWxzOiBUSFJFRS5NYXRlcmlhbFtdID0gW107XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5zdGFnZUdyb3VwcyA9IHtcbiAgICAgIHByb2plY3Rpb246IG5ldyBUSFJFRS5Hcm91cCgpLFxuICAgICAgemJ1ZmZlcjogbmV3IFRIUkVFLkdyb3VwKCksXG4gICAgICBub3JtYWxzOiBuZXcgVEhSRUUuR3JvdXAoKSxcbiAgICAgIHJheXRyYWNpbmc6IG5ldyBUSFJFRS5Hcm91cCgpLFxuICAgIH07XG5cbiAgICBmb3IgKGNvbnN0IGtleSBvZiBPYmplY3Qua2V5cyh0aGlzLnN0YWdlR3JvdXBzKSBhcyBTdGFnZUlkW10pIHtcbiAgICAgIHRoaXMuc3RhZ2VHcm91cHNba2V5XS52aXNpYmxlID0gZmFsc2U7XG4gICAgICB0aGlzLnJvb3QuYWRkKHRoaXMuc3RhZ2VHcm91cHNba2V5XSk7XG4gICAgfVxuXG4gICAgdGhpcy5idWlsZFN0YWdlMSgpO1xuICAgIHRoaXMuYnVpbGRTdGFnZTIoKTtcbiAgICB0aGlzLmJ1aWxkU3RhZ2UzKCk7XG4gICAgdGhpcy5idWlsZFN0YWdlNCgpO1xuXG4gICAgdGhpcy5zZXRTdGFnZSgncHJvamVjdGlvbicpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3Rlck1hdChtYXQ6IFRIUkVFLk1hdGVyaWFsKTogdm9pZCB7XG4gICAgdGhpcy5hbGxXaXJlZnJhbWVNYXRlcmlhbHMucHVzaChtYXQpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFN0YWdlMSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5zdGFnZUdyb3Vwcy5wcm9qZWN0aW9uO1xuICAgIHRoaXMuczFTcGlyZUdyb3VwLnBvc2l0aW9uLnNldCgwLCBQRURFU1RBTF9UT1BfWSwgMCk7XG4gICAgZy5hZGQodGhpcy5zMVNwaXJlR3JvdXApO1xuXG4gICAgY29uc3QgYmxvY2tzOiBBcnJheTx7IHBvczogW251bWJlciwgbnVtYmVyLCBudW1iZXJdOyBzaXplOiBbbnVtYmVyLCBudW1iZXIsIG51bWJlcl07IGNvbG9yOiBudW1iZXI7IGVtaXNzaXZlPzogbnVtYmVyIH0+ID0gW1xuICAgICAgeyBwb3M6IFswLCAwLjMwLCAwXSwgc2l6ZTogWzIuMSwgMC42LCAyLjFdLCBjb2xvcjogMHgxZTI5M2IgfSxcbiAgICAgIHsgcG9zOiBbMCwgMC44NSwgMF0sIHNpemU6IFsxLjU1LCAwLjU1LCAxLjU1XSwgY29sb3I6IDB4MGY3NjZlIH0sXG4gICAgICB7IHBvczogWzAsIDEuNDgsIDBdLCBzaXplOiBbMS4wNSwgMC43NSwgMS4wNV0sIGNvbG9yOiAweDAyODRjNyB9LFxuICAgICAgeyBwb3M6IFstMS4xLCAwLjY1LCAwLjZdLCBzaXplOiBbMC40OCwgMS4zLCAwLjQ4XSwgY29sb3I6IDB4MzM0MTU1IH0sXG4gICAgICB7IHBvczogWzEuMSwgMC42NSwgLTAuNl0sIHNpemU6IFswLjQ4LCAxLjMsIDAuNDhdLCBjb2xvcjogMHgzMzQxNTUgfSxcbiAgICBdO1xuXG4gICAgZm9yIChjb25zdCBiIG9mIGJsb2Nrcykge1xuICAgICAgY29uc3QgZ2VvID0gbmV3IFRIUkVFLkJveEdlb21ldHJ5KGIuc2l6ZVswXSwgYi5zaXplWzFdLCBiLnNpemVbMl0sIDIsIDIsIDIpO1xuICAgICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgICAgY29sb3I6IGIuY29sb3IsXG4gICAgICAgIHJvdWdobmVzczogMC4zNCxcbiAgICAgICAgbWV0YWxuZXNzOiAwLjI4LFxuICAgICAgICBlbWlzc2l2ZTogYi5lbWlzc2l2ZSA/PyAweDAwMDAwMCxcbiAgICAgICAgZW1pc3NpdmVJbnRlbnNpdHk6IDAuMjUsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuczFTb2xpZE1hdHMucHVzaChtYXQpO1xuICAgICAgdGhpcy5yZWdpc3Rlck1hdChtYXQpO1xuXG4gICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2goZ2VvLCBtYXQpO1xuICAgICAgbWVzaC5wb3NpdGlvbi5zZXQoLi4uYi5wb3MpO1xuICAgICAgbWVzaC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgIG1lc2gucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICB0aGlzLnMxU3BpcmVHcm91cC5hZGQobWVzaCk7XG5cbiAgICAgIGNvbnN0IHdpcmVHZW8gPSBuZXcgVEhSRUUuRWRnZXNHZW9tZXRyeShnZW8pO1xuICAgICAgY29uc3Qgd2lyZU1hdCA9IG5ldyBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiAweDIyZDNlZSwgdHJhbnNwYXJlbnQ6IHRydWUsIG9wYWNpdHk6IDAuNTUgfSk7XG4gICAgICBjb25zdCB3aXJlID0gbmV3IFRIUkVFLkxpbmVTZWdtZW50cyh3aXJlR2VvLCB3aXJlTWF0KTtcbiAgICAgIG1lc2guYWRkKHdpcmUpO1xuICAgICAgdGhpcy5zMVdpcmVPdmVybGF5LnB1c2god2lyZSk7XG4gICAgfVxuXG4gICAgLy8gRmFjZXRlZCBjcnlzdGFsIGNyb3duIGF0IHRvcFxuICAgIGNvbnN0IGNyb3duR2VvID0gbmV3IFRIUkVFLk9jdGFoZWRyb25HZW9tZXRyeSgwLjYyLCAwKTtcbiAgICBjb25zdCBjcm93bk1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHgyMmQzZWUsXG4gICAgICBlbWlzc2l2ZTogMHgwNmI2ZDQsXG4gICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC40NSxcbiAgICAgIHJvdWdobmVzczogMC4xOCxcbiAgICAgIG1ldGFsbmVzczogMC41NSxcbiAgICAgIGZsYXRTaGFkaW5nOiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMuczFTb2xpZE1hdHMucHVzaChjcm93bk1hdCk7XG4gICAgdGhpcy5yZWdpc3Rlck1hdChjcm93bk1hdCk7XG4gICAgY29uc3QgY3Jvd24gPSBuZXcgVEhSRUUuTWVzaChjcm93bkdlbywgY3Jvd25NYXQpO1xuICAgIGNyb3duLnBvc2l0aW9uLnNldCgwLCAyLjM4LCAwKTtcbiAgICBjcm93bi5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICBjcm93bi5uYW1lID0gJ1N0YWdlMUNyb3duJztcbiAgICB0aGlzLnMxU3BpcmVHcm91cC5hZGQoY3Jvd24pO1xuXG4gICAgY29uc3QgY3Jvd25XaXJlID0gbmV3IFRIUkVFLkxpbmVTZWdtZW50cyhcbiAgICAgIG5ldyBUSFJFRS5FZGdlc0dlb21ldHJ5KGNyb3duR2VvKSxcbiAgICAgIG5ldyBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiAweGY1OWUwYiwgdHJhbnNwYXJlbnQ6IHRydWUsIG9wYWNpdHk6IDAuODUgfSksXG4gICAgKTtcbiAgICBjcm93bi5hZGQoY3Jvd25XaXJlKTtcbiAgICB0aGlzLnMxV2lyZU92ZXJsYXkucHVzaChjcm93bldpcmUpO1xuICB9XG5cbiAgcHJpdmF0ZSBtYWtlWkZpZ2h0TWF0ZXJpYWwoYmFzZUhleDogbnVtYmVyLCBzZWVkOiBudW1iZXIpOiBUSFJFRS5TaGFkZXJNYXRlcmlhbCB7XG4gICAgcmV0dXJuIG5ldyBUSFJFRS5TaGFkZXJNYXRlcmlhbCh7XG4gICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgdW5pZm9ybXM6IHtcbiAgICAgICAgdUNvbG9yOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoYmFzZUhleCkgfSxcbiAgICAgICAgdVRpbWU6IHsgdmFsdWU6IDAgfSxcbiAgICAgICAgdUdsaXRjaDogeyB2YWx1ZTogMS4wIH0sXG4gICAgICAgIHVTZWVkOiB7IHZhbHVlOiBzZWVkIH0sXG4gICAgICB9LFxuICAgICAgdmVydGV4U2hhZGVyOiBgXG4gICAgICAgIHZhcnlpbmcgdmVjMiB2VXY7XG4gICAgICAgIHZhcnlpbmcgdmVjMyB2Tm9ybWFsO1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgdlV2ID0gdXY7XG4gICAgICAgICAgdk5vcm1hbCA9IG5vcm1hbGl6ZShub3JtYWxNYXRyaXggKiBub3JtYWwpO1xuICAgICAgICAgIGdsX1Bvc2l0aW9uID0gcHJvamVjdGlvbk1hdHJpeCAqIG1vZGVsVmlld01hdHJpeCAqIHZlYzQocG9zaXRpb24sIDEuMCk7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgICBmcmFnbWVudFNoYWRlcjogYFxuICAgICAgICB1bmlmb3JtIHZlYzMgdUNvbG9yO1xuICAgICAgICB1bmlmb3JtIGZsb2F0IHVUaW1lO1xuICAgICAgICB1bmlmb3JtIGZsb2F0IHVHbGl0Y2g7XG4gICAgICAgIHVuaWZvcm0gZmxvYXQgdVNlZWQ7XG4gICAgICAgIHZhcnlpbmcgdmVjMiB2VXY7XG4gICAgICAgIHZhcnlpbmcgdmVjMyB2Tm9ybWFsO1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgLy8gU3VidGxlIHN0dWRpbyBsaWdodGluZ1xuICAgICAgICAgIGZsb2F0IGxpZ2h0ID0gMC42NSArIDAuMzUgKiBhYnModk5vcm1hbC56KTtcbiAgICAgICAgICB2ZWMzIGNvbCA9IHVDb2xvciAqIGxpZ2h0O1xuXG4gICAgICAgICAgLy8gQm9yZGVyIGZyYW1lIGFjY2VudFxuICAgICAgICAgIGZsb2F0IGVkZ2UgPSBzdGVwKDAuMDYsIHZVdi54KSAqIHN0ZXAoMC4wNiwgdlV2LnkpICogc3RlcCh2VXYueCwgMC45NCkgKiBzdGVwKHZVdi55LCAwLjk0KTtcbiAgICAgICAgICBjb2wgPSBtaXgoY29sICogMS40NSwgY29sLCBlZGdlKTtcblxuICAgICAgICAgIC8vIFNpbXVsYXRlZCBaLWZpZ2h0aW5nIGRpYWdvbmFsIGludGVyZmVyZW5jZSBzdHJpcGVzIHdoZW4gdUdsaXRjaCA+IDBcbiAgICAgICAgICBmbG9hdCB3YXZlID0gc2luKCh2VXYueCAqIDI2LjAgKyB2VXYueSAqIDE5LjApICsgdVRpbWUgKiAxOC4wICsgdVNlZWQgKiA0LjIpO1xuICAgICAgICAgIGZsb2F0IGJhbmQgPSBzdGVwKDAuMTUsIHdhdmUpO1xuICAgICAgICAgIHZlYzMgZ2xpdGNoQ29sb3IgPSBtaXgodmVjMygwLjk2LCAwLjI1LCAwLjM3KSwgdmVjMygwLjk4LCAwLjc1LCAwLjE0KSwgYmFuZCk7XG4gICAgICAgICAgZmxvYXQgbWl4QW10ID0gdUdsaXRjaCAqICgwLjQ1ICsgMC40NSAqIHN0ZXAoMC4wLCBzaW4odlV2LnkgKiA0NC4wIC0gdVRpbWUgKiAyNC4wICsgdVNlZWQpKSk7XG4gICAgICAgICAgY29sID0gbWl4KGNvbCwgZ2xpdGNoQ29sb3IsIG1peEFtdCk7XG5cbiAgICAgICAgICBnbF9GcmFnQ29sb3IgPSB2ZWM0KGNvbCwgMS4wKTtcbiAgICAgICAgICAjaW5jbHVkZSA8dG9uZW1hcHBpbmdfZnJhZ21lbnQ+XG4gICAgICAgICAgI2luY2x1ZGUgPGNvbG9yc3BhY2VfZnJhZ21lbnQ+XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU3RhZ2UyKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnN0YWdlR3JvdXBzLnpidWZmZXI7XG5cbiAgICAvLyBCYWNraW5nIHZveGVsIG1vbm9saXRoIHNsYWJcbiAgICBjb25zdCBzbGFiTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweDFlMjkzYixcbiAgICAgIHJvdWdobmVzczogMC40MixcbiAgICAgIG1ldGFsbmVzczogMC4zNSxcbiAgICB9KTtcbiAgICB0aGlzLnJlZ2lzdGVyTWF0KHNsYWJNYXQpO1xuICAgIGNvbnN0IHNsYWIgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoMy4yLCAyLjM1LCAwLjU1KSwgc2xhYk1hdCk7XG4gICAgc2xhYi5wb3NpdGlvbi5zZXQoMCwgUEVERVNUQUxfVE9QX1kgKyAxLjE4LCAtMC4zNSk7XG4gICAgc2xhYi5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICBzbGFiLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIGcuYWRkKHNsYWIpO1xuXG4gICAgLy8gMyBPdmVybGFwcGluZyBFbWJsZW0gUGxhdGVzIG9uIGZyb250ICgrWiBmYWNlIG9mIHNsYWIpXG4gICAgY29uc3QgbUJhY2sgPSB0aGlzLm1ha2VaRmlnaHRNYXRlcmlhbCgweDAyODRjNywgMS4wKTtcbiAgICBjb25zdCBtTWlkID0gdGhpcy5tYWtlWkZpZ2h0TWF0ZXJpYWwoMHhmNTllMGIsIDIuMyk7XG4gICAgY29uc3QgbUZyb250ID0gdGhpcy5tYWtlWkZpZ2h0TWF0ZXJpYWwoMHgxMGI5ODEsIDMuNyk7XG4gICAgdGhpcy5zMkdsaXRjaE1hdHMucHVzaChtQmFjaywgbU1pZCwgbUZyb250KTtcblxuICAgIHRoaXMuczJCYWNrUGxhdGUgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgyLjU1LCAxLjc1KSwgbUJhY2spO1xuICAgIHRoaXMuczJNaWRQbGF0ZSA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDEuODUsIDEuMjUpLCBtTWlkKTtcbiAgICB0aGlzLnMyRnJvbnRQbGF0ZSA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDEuMTAsIDAuNzgpLCBtRnJvbnQpO1xuXG4gICAgY29uc3QgcGxhdGVzID0gW3RoaXMuczJCYWNrUGxhdGUsIHRoaXMuczJNaWRQbGF0ZSwgdGhpcy5zMkZyb250UGxhdGVdO1xuICAgIGZvciAoY29uc3QgcCBvZiBwbGF0ZXMpIHtcbiAgICAgIHAucG9zaXRpb24uc2V0KDAsIFBFREVTVEFMX1RPUF9ZICsgMS4xOCwgMC4wKTtcbiAgICAgIGcuYWRkKHApO1xuICAgICAgY29uc3Qgd2lyZSA9IG5ldyBUSFJFRS5MaW5lU2VnbWVudHMoXG4gICAgICAgIG5ldyBUSFJFRS5FZGdlc0dlb21ldHJ5KHAuZ2VvbWV0cnkpLFxuICAgICAgICBuZXcgVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogMHhlMmU4ZjAsIHRyYW5zcGFyZW50OiB0cnVlLCBvcGFjaXR5OiAwLjg1IH0pLFxuICAgICAgKTtcbiAgICAgIHAuYWRkKHdpcmUpO1xuICAgICAgdGhpcy5zMldpcmVIZWxwZXJzLnB1c2god2lyZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFN0YWdlMygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5zdGFnZUdyb3Vwcy5ub3JtYWxzO1xuICAgIHRoaXMuczNDcnlzdGFsR3JvdXAucG9zaXRpb24uc2V0KDAsIFBFREVTVEFMX1RPUF9ZICsgMS4yMiwgMCk7XG4gICAgZy5hZGQodGhpcy5zM0NyeXN0YWxHcm91cCk7XG5cbiAgICAvLyBJbm5lciBkYXJrIGNvcmUgc28gaW52ZXJ0ZWQgZmFjZXMgdmlzaWJseSBzaG93IGRhcmsgaW50ZXJpb3IgY29udHJhc3RcbiAgICBjb25zdCBjb3JlTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4MDkwZDE2LCByb3VnaG5lc3M6IDAuOCwgbWV0YWxuZXNzOiAwLjEgfSk7XG4gICAgdGhpcy5yZWdpc3Rlck1hdChjb3JlTWF0KTtcbiAgICBjb25zdCBjb3JlID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMC45NSwgMS4wOCwgMS43MiwgNiksIGNvcmVNYXQpO1xuICAgIHRoaXMuczNDcnlzdGFsR3JvdXAuYWRkKGNvcmUpO1xuXG4gICAgY29uc3QgZmFjZUNvbG9ycyA9IFsweDIyZDNlZSwgMHgzOGJkZjgsIDB4MTBiOTgxLCAweDM0ZDM5OSwgMHhmNTllMGIsIDB4ODE4Y2Y4XTtcbiAgICBjb25zdCByYWRpdXMgPSAxLjI1O1xuICAgIGNvbnN0IGZhY2VXID0gMS4yMjtcbiAgICBjb25zdCBmYWNlSCA9IDEuNzg7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKGkgLyA2KSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgICAgY29sb3I6IGZhY2VDb2xvcnNbaV0sXG4gICAgICAgIHJvdWdobmVzczogMC4yOCxcbiAgICAgICAgbWV0YWxuZXNzOiAwLjI1LFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgfSk7XG4gICAgICB0aGlzLnMzRmFjZU1hdHMucHVzaChtYXQpO1xuICAgICAgdGhpcy5yZWdpc3Rlck1hdChtYXQpO1xuXG4gICAgICBjb25zdCBwYW5lbEdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KGZhY2VXLCBmYWNlSCk7XG4gICAgICBjb25zdCBwYW5lbCA9IG5ldyBUSFJFRS5NZXNoKHBhbmVsR2VvLCBtYXQpO1xuICAgICAgcGFuZWwucG9zaXRpb24uc2V0KE1hdGguc2luKGFuZykgKiByYWRpdXMsIDAsIE1hdGguY29zKGFuZykgKiByYWRpdXMpO1xuICAgICAgcGFuZWwucm90YXRpb24ueSA9IGFuZztcbiAgICAgIHBhbmVsLnVzZXJEYXRhID0geyBzdGFnZTNGYWNlSW5kZXg6IGkgfTtcbiAgICAgIHBhbmVsLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgcGFuZWwucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICB0aGlzLnMzQ3J5c3RhbEdyb3VwLmFkZChwYW5lbCk7XG4gICAgICB0aGlzLnMzRmFjZU1lc2hlcy5wdXNoKHBhbmVsKTtcblxuICAgICAgLy8gU3VidGxlIGJvcmRlciB3aXJlZnJhbWUgb24gZWFjaCBmYWNlXG4gICAgICBjb25zdCBlZGdlID0gbmV3IFRIUkVFLkxpbmVTZWdtZW50cyhcbiAgICAgICAgbmV3IFRIUkVFLkVkZ2VzR2VvbWV0cnkocGFuZWxHZW8pLFxuICAgICAgICBuZXcgVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogMHhmZmZmZmYsIHRyYW5zcGFyZW50OiB0cnVlLCBvcGFjaXR5OiAwLjQgfSksXG4gICAgICApO1xuICAgICAgcGFuZWwuYWRkKGVkZ2UpO1xuXG4gICAgICAvLyBWaXNpYmxlIE5vcm1hbCBWZWN0b3IgQXJyb3cgKHNoYWZ0ICsgY29uZSkgYXR0YWNoZWQgdG8gZmFjZSBjZW50ZXJcbiAgICAgIGNvbnN0IGFycm93R3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICAgIGNvbnN0IHNoYWZ0R2VvID0gbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMC4wMzIsIDAuMDMyLCAwLjU2LCA4KTtcbiAgICAgIHNoYWZ0R2VvLnJvdGF0ZVgoTWF0aC5QSSAvIDIpO1xuICAgICAgc2hhZnRHZW8udHJhbnNsYXRlKDAsIDAsIDAuMjgpO1xuICAgICAgY29uc3QgdGlwR2VvID0gbmV3IFRIUkVFLkNvbmVHZW9tZXRyeSgwLjA5LCAwLjIyLCAxMCk7XG4gICAgICB0aXBHZW8ucm90YXRlWChNYXRoLlBJIC8gMik7XG4gICAgICB0aXBHZW8udHJhbnNsYXRlKDAsIDAsIDAuNjIpO1xuXG4gICAgICBjb25zdCBhcnJvd01hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICAgIGNvbG9yOiAweDEwYjk4MSxcbiAgICAgICAgZW1pc3NpdmU6IDB4MTBiOTgxLFxuICAgICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC43LFxuICAgICAgICByb3VnaG5lc3M6IDAuMjUsXG4gICAgICB9KTtcbiAgICAgIGNvbnN0IHNoYWZ0ID0gbmV3IFRIUkVFLk1lc2goc2hhZnRHZW8sIGFycm93TWF0KTtcbiAgICAgIGNvbnN0IHRpcCA9IG5ldyBUSFJFRS5NZXNoKHRpcEdlbywgYXJyb3dNYXQpO1xuICAgICAgYXJyb3dHcm91cC5hZGQoc2hhZnQsIHRpcCk7XG4gICAgICBhcnJvd0dyb3VwLnVzZXJEYXRhID0geyBhcnJvd01hdCB9O1xuICAgICAgcGFuZWwuYWRkKGFycm93R3JvdXApO1xuICAgICAgdGhpcy5zM0Fycm93cy5wdXNoKGFycm93R3JvdXApO1xuICAgIH1cblxuICAgIC8vIFRvcCBjYXBcbiAgICBjb25zdCBjYXBNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHgxZTI5M2IsIHJvdWdobmVzczogMC4zLCBtZXRhbG5lc3M6IDAuNSB9KTtcbiAgICB0aGlzLnJlZ2lzdGVyTWF0KGNhcE1hdCk7XG4gICAgY29uc3QgY2FwID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMS4zOCwgMS4zOCwgMC4xNCwgNiksIGNhcE1hdCk7XG4gICAgY2FwLnBvc2l0aW9uLnkgPSAwLjk2O1xuICAgIGNhcC5yb3RhdGlvbi55ID0gTWF0aC5QSSAvIDY7XG4gICAgdGhpcy5zM0NyeXN0YWxHcm91cC5hZGQoY2FwKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTdGFnZTQoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuc3RhZ2VHcm91cHMucmF5dHJhY2luZztcblxuICAgIC8vIEdsb3NzeSBFbWl0dGVyIFR1cnJldFxuICAgIHRoaXMuczRFbWl0dGVyR3JvdXAucG9zaXRpb24uY29weSh0aGlzLnM0RW1pdHRlclBvcyk7XG4gICAgY29uc3QgZW1pdHRlckJvZHkgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgIG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KDAuMjYsIDAuMzQsIDAuNTYsIDE2KSxcbiAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDMzNDE1NSwgbWV0YWxuZXNzOiAwLjcsIHJvdWdobmVzczogMC4yNSB9KSxcbiAgICApO1xuICAgIGNvbnN0IGVtaXR0ZXJMZW5zID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICBuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeSgwLjE0LCAwLjE0LCAwLjM2LCAxMiksXG4gICAgICBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhmNTllMGIsXG4gICAgICAgIGVtaXNzaXZlOiAweGY1OWUwYixcbiAgICAgICAgZW1pc3NpdmVJbnRlbnNpdHk6IDEuNSxcbiAgICAgICAgcm91Z2huZXNzOiAwLjE1LFxuICAgICAgfSksXG4gICAgKTtcbiAgICBlbWl0dGVyTGVucy5yb3RhdGlvbi56ID0gLU1hdGguUEkgLyAyO1xuICAgIGVtaXR0ZXJMZW5zLnBvc2l0aW9uLnggPSAwLjI0O1xuICAgIHRoaXMuczRFbWl0dGVyR3JvdXAuYWRkKGVtaXR0ZXJCb2R5LCBlbWl0dGVyTGVucyk7XG4gICAgZy5hZGQodGhpcy5zNEVtaXR0ZXJHcm91cCk7XG5cbiAgICAvLyBIZWxwZXIgdG8gYnVpbGQgc2xlZWsgTWlycm9yIFBhbmVsXG4gICAgY29uc3QgbWFrZU1pcnJvciA9IChwb3M6IFRIUkVFLlZlY3RvcjMsIGFjY2VudDogbnVtYmVyKTogTWlycm9yRGVmID0+IHtcbiAgICAgIGNvbnN0IGdycCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgICAgZ3JwLnBvc2l0aW9uLmNvcHkocG9zKTtcbiAgICAgIGNvbnN0IGZyYW1lID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICAgIG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgxLjQyLCAwLjk1LCAwLjEyKSxcbiAgICAgICAgbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4MWUyOTNiLCBtZXRhbG5lc3M6IDAuNjUsIHJvdWdobmVzczogMC4zIH0pLFxuICAgICAgKTtcbiAgICAgIGNvbnN0IGdsYXNzID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICAgIG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgxLjMwLCAwLjg0LCAwLjE0KSxcbiAgICAgICAgbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgICAgICBjb2xvcjogMHhiYWU2ZmQsXG4gICAgICAgICAgZW1pc3NpdmU6IGFjY2VudCxcbiAgICAgICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC4yMixcbiAgICAgICAgICBtZXRhbG5lc3M6IDAuOTIsXG4gICAgICAgICAgcm91Z2huZXNzOiAwLjA4LFxuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICBmcmFtZS5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgIGdycC5hZGQoZnJhbWUsIGdsYXNzKTtcbiAgICAgIGcuYWRkKGdycCk7XG4gICAgICByZXR1cm4geyBwb3M6IHBvcy5jbG9uZSgpLCBoYWxmV2lkdGg6IDAuNzIsIG1lc2g6IGdycCB9O1xuICAgIH07XG5cbiAgICB0aGlzLnM0TWlycm9yQSA9IG1ha2VNaXJyb3IodGhpcy5zNE1pcnJvckFQb3MsIDB4MjJkM2VlKTtcbiAgICB0aGlzLnM0TWlycm9yQiA9IG1ha2VNaXJyb3IodGhpcy5zNE1pcnJvckJQb3MsIDB4MzhiZGY4KTtcblxuICAgIC8vIEdsb3NzeSBDcnlzdGFsIENvcmUgVGFyZ2V0XG4gICAgdGhpcy5zNFRhcmdldE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHg2NDc0OGIsXG4gICAgICBlbWlzc2l2ZTogMHgxMGI5ODEsXG4gICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC4xMixcbiAgICAgIHJvdWdobmVzczogMC4xNCxcbiAgICAgIG1ldGFsbmVzczogMC41NSxcbiAgICAgIGZsYXRTaGFkaW5nOiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMucmVnaXN0ZXJNYXQodGhpcy5zNFRhcmdldE1hdCk7XG4gICAgdGhpcy5zNFRhcmdldE1lc2ggPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuT2N0YWhlZHJvbkdlb21ldHJ5KDAuNDYsIDApLCB0aGlzLnM0VGFyZ2V0TWF0KTtcbiAgICB0aGlzLnM0VGFyZ2V0TWVzaC5wb3NpdGlvbi5jb3B5KHRoaXMuczRUYXJnZXRQb3MpO1xuICAgIHRoaXMuczRUYXJnZXRNZXNoLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgIGcuYWRkKHRoaXMuczRUYXJnZXRNZXNoKTtcblxuICAgIC8vIFNvZnQgU2hhZG93IFN0dWRpbyBEZWNhbCBiZW5lYXRoIENyeXN0YWwgQ29yZSAoZHJpdmVuIGJ5IHNoYWRvd1NvZnRuZXNzISlcbiAgICB0aGlzLnM0U2hhZG93RGVjYWxNYXQgPSBuZXcgVEhSRUUuU2hhZGVyTWF0ZXJpYWwoe1xuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIHVuaWZvcm1zOiB7XG4gICAgICAgIHVTb2Z0bmVzczogeyB2YWx1ZTogMC4xNSB9LFxuICAgICAgfSxcbiAgICAgIHZlcnRleFNoYWRlcjogYFxuICAgICAgICB2YXJ5aW5nIHZlYzIgdlV2O1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgdlV2ID0gdXY7XG4gICAgICAgICAgZ2xfUG9zaXRpb24gPSBwcm9qZWN0aW9uTWF0cml4ICogbW9kZWxWaWV3TWF0cml4ICogdmVjNChwb3NpdGlvbiwgMS4wKTtcbiAgICAgICAgfVxuICAgICAgYCxcbiAgICAgIGZyYWdtZW50U2hhZGVyOiBgXG4gICAgICAgIHVuaWZvcm0gZmxvYXQgdVNvZnRuZXNzO1xuICAgICAgICB2YXJ5aW5nIHZlYzIgdlV2O1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgZmxvYXQgZCA9IGxlbmd0aCh2VXYgLSAwLjUpICogMi4wO1xuICAgICAgICAgIGZsb2F0IGlubmVyID0gbWl4KDAuNTgsIDAuMTAsIHVTb2Z0bmVzcyk7XG4gICAgICAgICAgZmxvYXQgb3V0ZXIgPSBtaXgoMC42NCwgMS4wLCB1U29mdG5lc3MpO1xuICAgICAgICAgIGZsb2F0IGFscGhhID0gKDEuMCAtIHNtb290aHN0ZXAoaW5uZXIsIG91dGVyLCBkKSkgKiBtaXgoMC44OCwgMC40NiwgdVNvZnRuZXNzKTtcbiAgICAgICAgICBnbF9GcmFnQ29sb3IgPSB2ZWM0KDAuMDIsIDAuMDMsIDAuMDcsIGFscGhhKTtcbiAgICAgICAgfVxuICAgICAgYCxcbiAgICB9KTtcbiAgICBjb25zdCBzaGFkb3dQbGFuZSA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDEuOSwgMS45KSwgdGhpcy5zNFNoYWRvd0RlY2FsTWF0KTtcbiAgICBzaGFkb3dQbGFuZS5yb3RhdGlvbi54ID0gLU1hdGguUEkgLyAyO1xuICAgIHNoYWRvd1BsYW5lLnBvc2l0aW9uLnNldCh0aGlzLnM0VGFyZ2V0UG9zLnggKyAwLjI1LCBQRURFU1RBTF9UT1BfWSArIDAuMDE1LCB0aGlzLnM0VGFyZ2V0UG9zLnogKyAwLjE4KTtcbiAgICBnLmFkZChzaGFkb3dQbGFuZSk7XG5cbiAgICAvLyBQcmUtYWxsb2NhdGVkIFJheSBCZWFtcyAoMyBzZWdtZW50cyBtYXg6IGluY2lkZW50LCBib3VuY2UgMSwgYm91bmNlIDIpXG4gICAgY29uc3QgYmVhbUNvbG9ycyA9IFsweDIyZDNlZSwgMHhmNTllMGIsIDB4MTBiOTgxXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3QgYmVhbUdlbyA9IG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KDAuMDM4LCAwLjAzOCwgMS4wLCA4KTtcbiAgICAgIGJlYW1HZW8ucm90YXRlWChNYXRoLlBJIC8gMik7XG4gICAgICBjb25zdCBiZWFtTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgICAgY29sb3I6IGJlYW1Db2xvcnNbaV0sXG4gICAgICAgIGVtaXNzaXZlOiBiZWFtQ29sb3JzW2ldLFxuICAgICAgICBlbWlzc2l2ZUludGVuc2l0eTogMS42LFxuICAgICAgICByb3VnaG5lc3M6IDAuMixcbiAgICAgIH0pO1xuICAgICAgY29uc3QgYmVhbSA9IG5ldyBUSFJFRS5NZXNoKGJlYW1HZW8sIGJlYW1NYXQpO1xuICAgICAgYmVhbS52aXNpYmxlID0gZmFsc2U7XG4gICAgICBnLmFkZChiZWFtKTtcbiAgICAgIHRoaXMuczRSYXlMaW5lcy5wdXNoKGJlYW0pO1xuXG4gICAgICBjb25zdCBkb3QgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgICAgbmV3IFRIUkVFLlNwaGVyZUdlb21ldHJ5KDAuMDksIDEwLCAxMCksXG4gICAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweGZmZmZmZiwgZW1pc3NpdmU6IGJlYW1Db2xvcnNbaV0sIGVtaXNzaXZlSW50ZW5zaXR5OiAxLjggfSksXG4gICAgICApO1xuICAgICAgZG90LnZpc2libGUgPSBmYWxzZTtcbiAgICAgIGcuYWRkKGRvdCk7XG4gICAgICB0aGlzLnM0SW1wYWN0RG90cy5wdXNoKGRvdCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldFN0YWdlKHN0YWdlOiBTdGFnZUlkKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVTdGFnZSA9IHN0YWdlO1xuICAgIGZvciAoY29uc3Qga2V5IG9mIE9iamVjdC5rZXlzKHRoaXMuc3RhZ2VHcm91cHMpIGFzIFN0YWdlSWRbXSkge1xuICAgICAgdGhpcy5zdGFnZUdyb3Vwc1trZXldLnZpc2libGUgPSBrZXkgPT09IHN0YWdlO1xuICAgIH1cbiAgICB0aGlzLmFwcGx5U3RhZ2VTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGdldFN0YWdlKCk6IFN0YWdlSWQge1xuICAgIHJldHVybiB0aGlzLmFjdGl2ZVN0YWdlO1xuICB9XG5cbiAgcHVibGljIHNldFdpcmVmcmFtZShlbmFibGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy53aXJlZnJhbWUgPSBlbmFibGVkO1xuICAgIGZvciAoY29uc3QgbWF0IG9mIHRoaXMuYWxsV2lyZWZyYW1lTWF0ZXJpYWxzKSB7XG4gICAgICBpZiAoJ3dpcmVmcmFtZScgaW4gbWF0KSB7XG4gICAgICAgIChtYXQgYXMgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwpLndpcmVmcmFtZSA9IGVuYWJsZWQ7XG4gICAgICB9XG4gICAgfVxuICAgIGZvciAoY29uc3QgdyBvZiB0aGlzLnMxV2lyZU92ZXJsYXkpIHtcbiAgICAgICh3Lm1hdGVyaWFsIGFzIFRIUkVFLkxpbmVCYXNpY01hdGVyaWFsKS5vcGFjaXR5ID0gZW5hYmxlZCA/IDAuOTUgOiAwLjQ1O1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IHcgb2YgdGhpcy5zMldpcmVIZWxwZXJzKSB7XG4gICAgICB3LnZpc2libGUgPSBlbmFibGVkO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRTdGFnZTNQaWNrYWJsZXMoKTogVEhSRUUuTWVzaFtdIHtcbiAgICByZXR1cm4gdGhpcy5hY3RpdmVTdGFnZSA9PT0gJ25vcm1hbHMnID8gdGhpcy5zM0ZhY2VNZXNoZXMgOiBbXTtcbiAgfVxuXG4gIHB1YmxpYyBmbGlwU3RhZ2UzRmFjZShpbmRleDogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKGluZGV4IDwgMCB8fCBpbmRleCA+PSB0aGlzLnMzLmludmVydGVkLmxlbmd0aCkgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMuczMuaW52ZXJ0ZWRbaW5kZXhdID0gIXRoaXMuczMuaW52ZXJ0ZWRbaW5kZXhdO1xuICAgIHRoaXMuYXBwbHlTdGFnZVN0YXRlKCk7XG4gICAgcmV0dXJuICF0aGlzLnMzLmludmVydGVkW2luZGV4XTtcbiAgfVxuXG4gIHB1YmxpYyBhcHBseVN0YWdlU3RhdGUoY2FtZXJhPzogVEhSRUUuUGVyc3BlY3RpdmVDYW1lcmEpOiB2b2lkIHtcbiAgICAvLyBTdGFnZSAxOiBBcHBseSBzaGVhci9za2V3ICsgY2FtZXJhIEZPVi9uZWFyQ2xpcFxuICAgIGNvbnN0IG0gPSBuZXcgVEhSRUUuTWF0cml4NCgpLm1ha2VTaGVhcigwLCAwLCB0aGlzLnMxLnNrZXcsIDAsIDAsIDApO1xuICAgIHRoaXMuczFTcGlyZUdyb3VwLm1hdHJpeEF1dG9VcGRhdGUgPSBmYWxzZTtcbiAgICB0aGlzLnMxU3BpcmVHcm91cC5tYXRyaXguY29tcG9zZShcbiAgICAgIG5ldyBUSFJFRS5WZWN0b3IzKDAsIFBFREVTVEFMX1RPUF9ZLCAwKSxcbiAgICAgIG5ldyBUSFJFRS5RdWF0ZXJuaW9uKCksXG4gICAgICBuZXcgVEhSRUUuVmVjdG9yMygxLCAxLCAxKSxcbiAgICApO1xuICAgIHRoaXMuczFTcGlyZUdyb3VwLm1hdHJpeC5tdWx0aXBseShtKTtcblxuICAgIGlmIChjYW1lcmEpIHtcbiAgICAgIGlmICh0aGlzLmFjdGl2ZVN0YWdlID09PSAncHJvamVjdGlvbicpIHtcbiAgICAgICAgY2FtZXJhLmZvdiA9IHRoaXMuczEuZm92O1xuICAgICAgICBjYW1lcmEubmVhciA9IHRoaXMuczEubmVhckNsaXA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjYW1lcmEuZm92ID0gNDg7XG4gICAgICAgIGNhbWVyYS5uZWFyID0gMC4xNTtcbiAgICAgIH1cbiAgICAgIGNhbWVyYS51cGRhdGVQcm9qZWN0aW9uTWF0cml4KCk7XG4gICAgfVxuXG4gICAgLy8gU3RhZ2UgMjogQXBwbHkgWiBwb3NpdGlvbnMgJiBjb21wdXRlIFotZmlnaHRpbmcgaW50ZW5zaXR5XG4gICAgdGhpcy5zMkJhY2tQbGF0ZS5wb3NpdGlvbi56ID0gdGhpcy5zMi5iYWNrWjtcbiAgICB0aGlzLnMyTWlkUGxhdGUucG9zaXRpb24ueiA9IHRoaXMuczIubWlkWjtcbiAgICB0aGlzLnMyRnJvbnRQbGF0ZS5wb3NpdGlvbi56ID0gdGhpcy5zMi5mcm9udFo7XG5cbiAgICBjb25zdCBnYXAxID0gdGhpcy5zMi5taWRaIC0gdGhpcy5zMi5iYWNrWjtcbiAgICBjb25zdCBnYXAyID0gdGhpcy5zMi5mcm9udFogLSB0aGlzLnMyLm1pZFo7XG4gICAgY29uc3QgcHJlY1BlbmFsdHkgPSB0aGlzLnMyLnByZWNpc2lvbkJpdHMgPT09IDI0ID8gMCA6IHRoaXMuczIucHJlY2lzaW9uQml0cyA9PT0gMTYgPyAwLjQyIDogMC44NTtcbiAgICBjb25zdCBvdmVybGFwMSA9IGdhcDEgPCAwLjA4ID8gMS4wIDogMC4wO1xuICAgIGNvbnN0IG92ZXJsYXAyID0gZ2FwMiA8IDAuMDggPyAxLjAgOiAwLjA7XG5cbiAgICB0aGlzLnMyR2xpdGNoTWF0c1swXS51bmlmb3Jtcy51R2xpdGNoLnZhbHVlID0gTWF0aC5tYXgob3ZlcmxhcDEsIHByZWNQZW5hbHR5KTtcbiAgICB0aGlzLnMyR2xpdGNoTWF0c1sxXS51bmlmb3Jtcy51R2xpdGNoLnZhbHVlID0gTWF0aC5tYXgob3ZlcmxhcDEsIG92ZXJsYXAyLCBwcmVjUGVuYWx0eSk7XG4gICAgdGhpcy5zMkdsaXRjaE1hdHNbMl0udW5pZm9ybXMudUdsaXRjaC52YWx1ZSA9IE1hdGgubWF4KG92ZXJsYXAyLCBwcmVjUGVuYWx0eSk7XG5cbiAgICAvLyBTdGFnZSAzOiBVcGRhdGUgZmFjZSBzaGFkaW5nICYgbm9ybWFsIGFycm93c1xuICAgIGNvbnN0IGJhc2VDb2xvcnMgPSBbMHgyMmQzZWUsIDB4MzhiZGY4LCAweDEwYjk4MSwgMHgzNGQzOTksIDB4ZjU5ZTBiLCAweDgxOGNmOF07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIGNvbnN0IGludiA9IHRoaXMuczMuaW52ZXJ0ZWRbaV07XG4gICAgICBjb25zdCBtYXQgPSB0aGlzLnMzRmFjZU1hdHNbaV07XG4gICAgICBpZiAoaW52KSB7XG4gICAgICAgIG1hdC5jb2xvci5zZXRIZXgoMHgxNjE5MjUpO1xuICAgICAgICBtYXQuZW1pc3NpdmUuc2V0SGV4KDB4NGMwNTE5KTtcbiAgICAgICAgbWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gMC40NTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG1hdC5jb2xvci5zZXRIZXgoYmFzZUNvbG9yc1tpXSk7XG4gICAgICAgIG1hdC5lbWlzc2l2ZS5zZXRIZXgoYmFzZUNvbG9yc1tpXSk7XG4gICAgICAgIG1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IDAuMjI7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGFycm93ID0gdGhpcy5zM0Fycm93c1tpXTtcbiAgICAgIGFycm93LnZpc2libGUgPSB0aGlzLnMzLnNob3dBcnJvd3M7XG4gICAgICBhcnJvdy5zY2FsZS56ID0gaW52ID8gLTAuODUgOiAxLjA7XG4gICAgICBjb25zdCBhTWF0ID0gYXJyb3cudXNlckRhdGEuYXJyb3dNYXQgYXMgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWw7XG4gICAgICBhTWF0LmNvbG9yLnNldEhleChpbnYgPyAweGY0M2Y1ZSA6IDB4MTBiOTgxKTtcbiAgICAgIGFNYXQuZW1pc3NpdmUuc2V0SGV4KGludiA/IDB4ZjQzZjVlIDogMHgxMGI5ODEpO1xuICAgIH1cblxuICAgIC8vIFN0YWdlIDQ6IFVwZGF0ZSBlbWl0dGVyLCBtaXJyb3JzLCBzb2Z0IHNoYWRvdywgYW5kIHRyYWNlIHJlYWwgMkQvM0QgcmF5IGJvdW5jZXNcbiAgICB0aGlzLnVwZGF0ZVJheVRyYWNpbmcoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUmF5VHJhY2luZygpOiB2b2lkIHtcbiAgICBjb25zdCBlbWl0UmFkID0gKHRoaXMuczQuZW1pdHRlckFuZ2xlICogTWF0aC5QSSkgLyAxODA7XG4gICAgdGhpcy5zNEVtaXR0ZXJHcm91cC5yb3RhdGlvbi55ID0gLWVtaXRSYWQ7XG4gICAgdGhpcy5zNE1pcnJvckEubWVzaC5yb3RhdGlvbi55ID0gLSh0aGlzLnM0Lm1pcnJvckFBbmdsZSAqIE1hdGguUEkpIC8gMTgwO1xuICAgIHRoaXMuczRNaXJyb3JCLm1lc2gucm90YXRpb24ueSA9IC0odGhpcy5zNC5taXJyb3JCQW5nbGUgKiBNYXRoLlBJKSAvIDE4MDtcbiAgICB0aGlzLnM0U2hhZG93RGVjYWxNYXQudW5pZm9ybXMudVNvZnRuZXNzLnZhbHVlID0gdGhpcy5zNC5zaGFkb3dTb2Z0bmVzcyAvIDEwMDtcblxuICAgIC8vIDJEIFhaIHJheSB0cmFjaW5nIHdpdGggZXhhY3Qgc2VnbWVudCBpbnRlcnNlY3Rpb24gYW5kIHJlZmxlY3Rpb24gUiA9IEkgLSAyKElcdTAwQjdOKU5cbiAgICBjb25zdCB5ID0gdGhpcy5zNEVtaXR0ZXJQb3MueTtcbiAgICBsZXQgb3ggPSB0aGlzLnM0RW1pdHRlclBvcy54O1xuICAgIGxldCBveiA9IHRoaXMuczRFbWl0dGVyUG9zLno7XG4gICAgLy8gQmFzZSBkaXJlY3Rpb24gcG9pbnRzIHRvd2FyZCArWCwgLVogKGFwcHJveCAtNDIgZGVnKSBhZGp1c3RlZCBieSBlbWl0dGVyQW5nbGVcbiAgICBjb25zdCBiYXNlRGlyUmFkID0gLTAuNzggKyBlbWl0UmFkO1xuICAgIGxldCBkeCA9IE1hdGguY29zKGJhc2VEaXJSYWQpO1xuICAgIGxldCBkeiA9IE1hdGguc2luKGJhc2VEaXJSYWQpO1xuXG4gICAgY29uc3QgbWlycm9ycyA9IFtcbiAgICAgIHsgcG9zOiB0aGlzLnM0TWlycm9yQVBvcywgcmFkOiAodGhpcy5zNC5taXJyb3JBQW5nbGUgKiBNYXRoLlBJKSAvIDE4MCwgaGFsZjogdGhpcy5zNE1pcnJvckEuaGFsZldpZHRoIH0sXG4gICAgICB7IHBvczogdGhpcy5zNE1pcnJvckJQb3MsIHJhZDogKHRoaXMuczQubWlycm9yQkFuZ2xlICogTWF0aC5QSSkgLyAxODAsIGhhbGY6IHRoaXMuczRNaXJyb3JCLmhhbGZXaWR0aCB9LFxuICAgIF07XG5cbiAgICBjb25zdCBwdHM6IFJheTJEUG9pbnRbXSA9IFt7IHg6IG94LCB6OiBveiB9XTtcbiAgICBsZXQgaGl0VGFyZ2V0ID0gZmFsc2U7XG4gICAgbGV0IGxhc3RNaXJyb3JJZHggPSAtMTtcblxuICAgIGZvciAobGV0IGJvdW5jZSA9IDA7IGJvdW5jZSA8IDM7IGJvdW5jZSsrKSB7XG4gICAgICBsZXQgYmVzdFQgPSA4LjA7XG4gICAgICBsZXQgaGl0VHlwZTogJ25vbmUnIHwgJ21pcnJvcicgfCAndGFyZ2V0JyA9ICdub25lJztcbiAgICAgIGxldCBoaXRNaXJyb3JJZHggPSAtMTtcbiAgICAgIGxldCBoaXROeCA9IDA7XG4gICAgICBsZXQgaGl0TnogPSAwO1xuXG4gICAgICAvLyBDaGVjayBDcnlzdGFsIFRhcmdldCBjaXJjbGUgKHJhZGl1cyAwLjUyKVxuICAgICAgY29uc3QgdG9UeCA9IHRoaXMuczRUYXJnZXRQb3MueCAtIG94O1xuICAgICAgY29uc3QgdG9UeiA9IHRoaXMuczRUYXJnZXRQb3MueiAtIG96O1xuICAgICAgY29uc3QgcHJvaiA9IHRvVHggKiBkeCArIHRvVHogKiBkejtcbiAgICAgIGlmIChwcm9qID4gMC4xKSB7XG4gICAgICAgIGNvbnN0IHBlcnBTcSA9IHRvVHggKiB0b1R4ICsgdG9UeiAqIHRvVHogLSBwcm9qICogcHJvajtcbiAgICAgICAgY29uc3QgcmFkU3EgPSAwLjUyICogMC41MjtcbiAgICAgICAgaWYgKHBlcnBTcSA8PSByYWRTcSkge1xuICAgICAgICAgIGNvbnN0IHRIaXQgPSBwcm9qIC0gTWF0aC5zcXJ0KE1hdGgubWF4KDAsIHJhZFNxIC0gcGVycFNxKSk7XG4gICAgICAgICAgaWYgKHRIaXQgPiAwLjA4ICYmIHRIaXQgPCBiZXN0VCkge1xuICAgICAgICAgICAgYmVzdFQgPSB0SGl0O1xuICAgICAgICAgICAgaGl0VHlwZSA9ICd0YXJnZXQnO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBDaGVjayBNaXJyb3Igc2VnbWVudHNcbiAgICAgIGZvciAobGV0IG1JZHggPSAwOyBtSWR4IDwgbWlycm9ycy5sZW5ndGg7IG1JZHgrKykge1xuICAgICAgICBpZiAobUlkeCA9PT0gbGFzdE1pcnJvcklkeCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IG0gPSBtaXJyb3JzW21JZHhdO1xuICAgICAgICBjb25zdCB0eCA9IE1hdGguY29zKG0ucmFkKTtcbiAgICAgICAgY29uc3QgdHogPSBNYXRoLnNpbihtLnJhZCk7XG4gICAgICAgIGNvbnN0IGF4ID0gbS5wb3MueCAtIHR4ICogbS5oYWxmO1xuICAgICAgICBjb25zdCBheiA9IG0ucG9zLnogLSB0eiAqIG0uaGFsZjtcbiAgICAgICAgY29uc3QgYnggPSBtLnBvcy54ICsgdHggKiBtLmhhbGY7XG4gICAgICAgIGNvbnN0IGJ6ID0gbS5wb3MueiArIHR6ICogbS5oYWxmO1xuXG4gICAgICAgIGNvbnN0IHN4ID0gYnggLSBheDtcbiAgICAgICAgY29uc3Qgc3ogPSBieiAtIGF6O1xuICAgICAgICBjb25zdCBkZW5vbSA9IGR4ICogc3ogLSBkeiAqIHN4O1xuICAgICAgICBpZiAoTWF0aC5hYnMoZGVub20pIDwgMWUtNSkgY29udGludWU7XG5cbiAgICAgICAgY29uc3QgcXB4ID0gYXggLSBveDtcbiAgICAgICAgY29uc3QgcXB6ID0gYXogLSBvejtcbiAgICAgICAgY29uc3QgdCA9IChxcHggKiBzeiAtIHFweiAqIHN4KSAvIGRlbm9tO1xuICAgICAgICBjb25zdCB1ID0gKHFweCAqIGR6IC0gcXB6ICogZHgpIC8gZGVub207XG4gICAgICAgIGlmICh0ID4gMC4wOCAmJiB0IDwgYmVzdFQgJiYgdSA+PSAwICYmIHUgPD0gMSkge1xuICAgICAgICAgIGJlc3RUID0gdDtcbiAgICAgICAgICBoaXRUeXBlID0gJ21pcnJvcic7XG4gICAgICAgICAgaGl0TWlycm9ySWR4ID0gbUlkeDtcbiAgICAgICAgICAvLyBNaXJyb3Igbm9ybWFsIHBlcnBlbmRpY3VsYXIgdG8gc2VnbWVudFxuICAgICAgICAgIGxldCBueCA9IC10ejtcbiAgICAgICAgICBsZXQgbnogPSB0eDtcbiAgICAgICAgICBpZiAoZHggKiBueCArIGR6ICogbnogPiAwKSB7XG4gICAgICAgICAgICBueCA9IC1ueDtcbiAgICAgICAgICAgIG56ID0gLW56O1xuICAgICAgICAgIH1cbiAgICAgICAgICBoaXROeCA9IG54O1xuICAgICAgICAgIGhpdE56ID0gbno7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgY29uc3QgZW5kWCA9IG94ICsgZHggKiBiZXN0VDtcbiAgICAgIGNvbnN0IGVuZFogPSBveiArIGR6ICogYmVzdFQ7XG4gICAgICBwdHMucHVzaCh7IHg6IGVuZFgsIHo6IGVuZFogfSk7XG5cbiAgICAgIGlmIChoaXRUeXBlID09PSAndGFyZ2V0Jykge1xuICAgICAgICBoaXRUYXJnZXQgPSB0cnVlO1xuICAgICAgICBicmVhaztcbiAgICAgIH0gZWxzZSBpZiAoaGl0VHlwZSA9PT0gJ21pcnJvcicpIHtcbiAgICAgICAgY29uc3QgZG90ID0gZHggKiBoaXROeCArIGR6ICogaGl0Tno7XG4gICAgICAgIGR4ID0gZHggLSAyICogZG90ICogaGl0Tng7XG4gICAgICAgIGR6ID0gZHogLSAyICogZG90ICogaGl0Tno7XG4gICAgICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QoZHgsIGR6KSB8fCAxO1xuICAgICAgICBkeCAvPSBsZW47XG4gICAgICAgIGR6IC89IGxlbjtcbiAgICAgICAgb3ggPSBlbmRYO1xuICAgICAgICBveiA9IGVuZFo7XG4gICAgICAgIGxhc3RNaXJyb3JJZHggPSBoaXRNaXJyb3JJZHg7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnM0LnJheUhpdHNUYXJnZXQgPSBoaXRUYXJnZXQ7XG4gICAgdGhpcy5zNFJheVBvaW50czJEID0gcHRzO1xuXG4gICAgLy8gVXBkYXRlIDNEIHJheSBiZWFtIG1lc2hlc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5zNFJheUxpbmVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBiZWFtID0gdGhpcy5zNFJheUxpbmVzW2ldO1xuICAgICAgY29uc3QgZG90ID0gdGhpcy5zNEltcGFjdERvdHNbaV07XG4gICAgICBpZiAoaSA8IHB0cy5sZW5ndGggLSAxKSB7XG4gICAgICAgIGNvbnN0IHAwID0gbmV3IFRIUkVFLlZlY3RvcjMocHRzW2ldLngsIHksIHB0c1tpXS56KTtcbiAgICAgICAgY29uc3QgcDEgPSBuZXcgVEhSRUUuVmVjdG9yMyhwdHNbaSArIDFdLngsIHksIHB0c1tpICsgMV0ueik7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBwMC5kaXN0YW5jZVRvKHAxKTtcbiAgICAgICAgYmVhbS52aXNpYmxlID0gdHJ1ZTtcbiAgICAgICAgYmVhbS5wb3NpdGlvbi5jb3B5KHAwKS5hZGQocDEpLm11bHRpcGx5U2NhbGFyKDAuNSk7XG4gICAgICAgIGJlYW0uc2NhbGUuc2V0KDEsIDEsIE1hdGgubWF4KDAuMDEsIGRpc3QpKTtcbiAgICAgICAgYmVhbS5sb29rQXQocDEpO1xuXG4gICAgICAgIGRvdC52aXNpYmxlID0gdHJ1ZTtcbiAgICAgICAgZG90LnBvc2l0aW9uLmNvcHkocDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYmVhbS52aXNpYmxlID0gZmFsc2U7XG4gICAgICAgIGRvdC52aXNpYmxlID0gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTGlnaHQgdXAgQ3J5c3RhbCBUYXJnZXQgd2hlbiByYXkgbG9ja3Mgb25cbiAgICBpZiAoaGl0VGFyZ2V0KSB7XG4gICAgICB0aGlzLnM0VGFyZ2V0TWF0LmNvbG9yLnNldEhleCgweDM0ZDM5OSk7XG4gICAgICB0aGlzLnM0VGFyZ2V0TWF0LmVtaXNzaXZlLnNldEhleCgweDEwYjk4MSk7XG4gICAgICB0aGlzLnM0VGFyZ2V0TWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gMS4xNTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zNFRhcmdldE1hdC5jb2xvci5zZXRIZXgoMHg0NzU1NjkpO1xuICAgICAgdGhpcy5zNFRhcmdldE1hdC5lbWlzc2l2ZS5zZXRIZXgoMHgxMGI5ODEpO1xuICAgICAgdGhpcy5zNFRhcmdldE1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IDAuMDg7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldERpYWdub3N0aWNzKHN0YWdlOiBTdGFnZUlkID0gdGhpcy5hY3RpdmVTdGFnZSk6IERpYWdub3N0aWNDaGVja1tdIHtcbiAgICBpZiAoc3RhZ2UgPT09ICdwcm9qZWN0aW9uJykge1xuICAgICAgY29uc3QgZm92T2sgPSB0aGlzLnMxLmZvdiA+PSA0NCAmJiB0aGlzLnMxLmZvdiA8PSA1NjtcbiAgICAgIGNvbnN0IHNrZXdPayA9IE1hdGguYWJzKHRoaXMuczEuc2tldykgPD0gMC4wNDtcbiAgICAgIGNvbnN0IGNsaXBPayA9IHRoaXMuczEubmVhckNsaXAgPD0gMC42NTtcbiAgICAgIHJldHVybiBbXG4gICAgICAgIHsgaWQ6ICdmb3YnLCBsYWJlbDogJ0NhbWVyYSBMZW5zIEZPViAoNDRcdTAwQjBcdTIwMTM1Nlx1MDBCMCknLCBvazogZm92T2ssIGRldGFpbDogYCR7TWF0aC5yb3VuZCh0aGlzLnMxLmZvdil9XHUwMEIwYCB9LFxuICAgICAgICB7IGlkOiAnc2tldycsIGxhYmVsOiAnVmVydGV4IFNrZXcgQWxpZ25tZW50Jywgb2s6IHNrZXdPaywgZGV0YWlsOiB0aGlzLnMxLnNrZXcudG9GaXhlZCgyKSB9LFxuICAgICAgICB7IGlkOiAnY2xpcCcsIGxhYmVsOiAnTmVhciBDbGlwIFBsYW5lIChcdTIyNjQgMC42NW0pJywgb2s6IGNsaXBPaywgZGV0YWlsOiBgJHt0aGlzLnMxLm5lYXJDbGlwLnRvRml4ZWQoMil9bWAgfSxcbiAgICAgIF07XG4gICAgfVxuICAgIGlmIChzdGFnZSA9PT0gJ3pidWZmZXInKSB7XG4gICAgICBjb25zdCBvcmRlck9rID0gdGhpcy5zMi5iYWNrWiA8IHRoaXMuczIubWlkWiAmJiB0aGlzLnMyLm1pZFogPCB0aGlzLnMyLmZyb250WjtcbiAgICAgIGNvbnN0IHNlcE9rID0gKHRoaXMuczIubWlkWiAtIHRoaXMuczIuYmFja1opID49IDAuMDggJiYgKHRoaXMuczIuZnJvbnRaIC0gdGhpcy5zMi5taWRaKSA+PSAwLjA4O1xuICAgICAgY29uc3QgcHJlY09rID0gdGhpcy5zMi5wcmVjaXNpb25CaXRzID09PSAyNDtcbiAgICAgIHJldHVybiBbXG4gICAgICAgIHsgaWQ6ICdvcmRlcicsIGxhYmVsOiAnTGF5ZXIgT3JkZXIgKEJhY2sgPCBNaWQgPCBGcm9udCknLCBvazogb3JkZXJPaywgZGV0YWlsOiBvcmRlck9rID8gJ1NPUlRFRCcgOiAnU1dBUFBFRCcgfSxcbiAgICAgICAgeyBpZDogJ3NlcCcsIGxhYmVsOiAnU2FmZSBEZXB0aCBTZXBhcmF0aW9uIChcdTIyNjUgMC4wOCknLCBvazogc2VwT2ssIGRldGFpbDogc2VwT2sgPyAnTk8gRklHSFQnIDogJ09WRVJMQVAnIH0sXG4gICAgICAgIHsgaWQ6ICdwcmVjJywgbGFiZWw6ICcyNC1CaXQgWi1CdWZmZXIgUHJlY2lzaW9uJywgb2s6IHByZWNPaywgZGV0YWlsOiBgJHt0aGlzLnMyLnByZWNpc2lvbkJpdHN9LWJpdGAgfSxcbiAgICAgIF07XG4gICAgfVxuICAgIGlmIChzdGFnZSA9PT0gJ25vcm1hbHMnKSB7XG4gICAgICBjb25zdCBpbnZDb3VudCA9IHRoaXMuczMuaW52ZXJ0ZWQuZmlsdGVyKEJvb2xlYW4pLmxlbmd0aDtcbiAgICAgIHJldHVybiBbXG4gICAgICAgIHsgaWQ6ICduX2NvdW50JywgbGFiZWw6ICdPdXR3YXJkIFN1cmZhY2UgTm9ybWFscyAoNi82KScsIG9rOiBpbnZDb3VudCA9PT0gMCwgZGV0YWlsOiBgJHs2IC0gaW52Q291bnR9LzYgT0tgIH0sXG4gICAgICAgIHsgaWQ6ICduX3NoYWRlJywgbGFiZWw6ICdTbW9vdGggRGlyZWN0aW9uYWwgTGlnaHRpbmcnLCBvazogaW52Q291bnQgPT09IDAsIGRldGFpbDogaW52Q291bnQgPT09IDAgPyAnTElUJyA6IGAke2ludkNvdW50fSBEQVJLYCB9LFxuICAgICAgXTtcbiAgICB9XG4gICAgY29uc3Qgc29mdE9rID0gdGhpcy5zNC5zaGFkb3dTb2Z0bmVzcyA+PSA1NTtcbiAgICByZXR1cm4gW1xuICAgICAgeyBpZDogJ3JheScsIGxhYmVsOiAnUmVmbGVjdGVkIFJheSBIaXRzIENyeXN0YWwgQ29yZScsIG9rOiB0aGlzLnM0LnJheUhpdHNUYXJnZXQsIGRldGFpbDogdGhpcy5zNC5yYXlIaXRzVGFyZ2V0ID8gJ0xPQ0tFRCcgOiAnTUlTU0VEJyB9LFxuICAgICAgeyBpZDogJ3NvZnQnLCBsYWJlbDogJ0FyZWEtTGlnaHQgU29mdCBTaGFkb3dzIChcdTIyNjUgNTUlKScsIG9rOiBzb2Z0T2ssIGRldGFpbDogYCR7TWF0aC5yb3VuZCh0aGlzLnM0LnNoYWRvd1NvZnRuZXNzKX0lYCB9LFxuICAgIF07XG4gIH1cblxuICBwdWJsaWMgaXNTdGFnZUNsZWFuKHN0YWdlOiBTdGFnZUlkID0gdGhpcy5hY3RpdmVTdGFnZSk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmdldERpYWdub3N0aWNzKHN0YWdlKS5ldmVyeSgoYykgPT4gYy5vayk7XG4gIH1cblxuICBwdWJsaWMgc29sdmVTdGFnZShzdGFnZTogU3RhZ2VJZCA9IHRoaXMuYWN0aXZlU3RhZ2UsIGNhbWVyYT86IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhKTogdm9pZCB7XG4gICAgaWYgKHN0YWdlID09PSAncHJvamVjdGlvbicpIHtcbiAgICAgIHRoaXMuczEuZm92ID0gNTA7XG4gICAgICB0aGlzLnMxLnNrZXcgPSAwLjA7XG4gICAgICB0aGlzLnMxLm5lYXJDbGlwID0gMC4yNTtcbiAgICB9IGVsc2UgaWYgKHN0YWdlID09PSAnemJ1ZmZlcicpIHtcbiAgICAgIHRoaXMuczIuYmFja1ogPSAtMC4xNDtcbiAgICAgIHRoaXMuczIubWlkWiA9IDAuMDI7XG4gICAgICB0aGlzLnMyLmZyb250WiA9IDAuMTg7XG4gICAgICB0aGlzLnMyLnByZWNpc2lvbkJpdHMgPSAyNDtcbiAgICB9IGVsc2UgaWYgKHN0YWdlID09PSAnbm9ybWFscycpIHtcbiAgICAgIHRoaXMuczMuaW52ZXJ0ZWQgPSBbZmFsc2UsIGZhbHNlLCBmYWxzZSwgZmFsc2UsIGZhbHNlLCBmYWxzZV07XG4gICAgfSBlbHNlIGlmIChzdGFnZSA9PT0gJ3JheXRyYWNpbmcnKSB7XG4gICAgICB0aGlzLnM0LmVtaXR0ZXJBbmdsZSA9IC0xMDtcbiAgICAgIHRoaXMuczQubWlycm9yQUFuZ2xlID0gOTtcbiAgICAgIHRoaXMuczQubWlycm9yQkFuZ2xlID0gLTU4O1xuICAgICAgdGhpcy5zNC5zaGFkb3dTb2Z0bmVzcyA9IDc1O1xuICAgIH1cbiAgICB0aGlzLmFwcGx5U3RhZ2VTdGF0ZShjYW1lcmEpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuICAgIC8vIEFuaW1hdGUgY3Jvd24gZmxvYXQgaW4gU3RhZ2UgMVxuICAgIGNvbnN0IGNyb3duID0gdGhpcy5zMVNwaXJlR3JvdXAuZ2V0T2JqZWN0QnlOYW1lKCdTdGFnZTFDcm93bicpO1xuICAgIGlmIChjcm93bikge1xuICAgICAgY3Jvd24ucm90YXRpb24ueSArPSBkdCAqIDAuNzU7XG4gICAgICBjcm93bi5wb3NpdGlvbi55ID0gMi4zOCArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMikgKiAwLjA3O1xuICAgIH1cbiAgICAvLyBBbmltYXRlIFotZmlnaHRpbmcgc2hhZGVyIGNsb2NrXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMuczJHbGl0Y2hNYXRzKSB7XG4gICAgICBtLnVuaWZvcm1zLnVUaW1lLnZhbHVlID0gdGhpcy5lbGFwc2VkO1xuICAgIH1cbiAgICAvLyBHZW50bGUgcm90YXRpb24gb24gU3RhZ2UgMyBjcnlzdGFsXG4gICAgaWYgKHRoaXMuYWN0aXZlU3RhZ2UgPT09ICdub3JtYWxzJykge1xuICAgICAgdGhpcy5zM0NyeXN0YWxHcm91cC5yb3RhdGlvbi55ICs9IGR0ICogMC4xNDtcbiAgICB9XG4gICAgLy8gU3BpbiBTdGFnZSA0IHRhcmdldCBjcnlzdGFsIGZhc3RlciB3aGVuIGxpdFxuICAgIGlmICh0aGlzLmFjdGl2ZVN0YWdlID09PSAncmF5dHJhY2luZycpIHtcbiAgICAgIHRoaXMuczRUYXJnZXRNZXNoLnJvdGF0aW9uLnkgKz0gZHQgKiAodGhpcy5zNC5yYXlIaXRzVGFyZ2V0ID8gMS44IDogMC40KTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgV2FybXVwT3B0aW9ucyB7XG4gIHJlbmRlcmVyOiBUSFJFRS5XZWJHTFJlbmRlcmVyO1xuICBzY2VuZTogVEhSRUUuU2NlbmU7XG4gIGNhbWVyYTogVEhSRUUuQ2FtZXJhO1xuICB0ZXh0dXJlcz86IFRIUkVFLlRleHR1cmVbXTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHdhcm11cFNoYWRlcnMoe1xuICByZW5kZXJlcixcbiAgc2NlbmUsXG4gIGNhbWVyYSxcbiAgdGV4dHVyZXMgPSBbXSxcbn06IFdhcm11cE9wdGlvbnMpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc2F2ZWQ6IEFycmF5PHsgb2JqOiBUSFJFRS5PYmplY3QzRDsgdmlzaWJsZTogYm9vbGVhbjsgZnJ1c3R1bUN1bGxlZDogYm9vbGVhbiB9PiA9IFtdO1xuICBjb25zdCBsaXZlTGlnaHRzID0gbmV3IFNldDxUSFJFRS5MaWdodD4oKTtcbiAgc2NlbmUudHJhdmVyc2VWaXNpYmxlKChvYmopID0+IHtcbiAgICBpZiAob2JqIGluc3RhbmNlb2YgVEhSRUUuTGlnaHQpIGxpdmVMaWdodHMuYWRkKG9iaik7XG4gIH0pO1xuXG4gIHRyeSB7XG4gICAgc2NlbmUudHJhdmVyc2UoKG9iaikgPT4ge1xuICAgICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLkxpZ2h0KSB7XG4gICAgICAgIGlmIChvYmoudmlzaWJsZSAmJiAhbGl2ZUxpZ2h0cy5oYXMob2JqKSkge1xuICAgICAgICAgIHNhdmVkLnB1c2goeyBvYmosIHZpc2libGU6IG9iai52aXNpYmxlLCBmcnVzdHVtQ3VsbGVkOiBvYmouZnJ1c3R1bUN1bGxlZCB9KTtcbiAgICAgICAgICBvYmoudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChvYmogaW5zdGFuY2VvZiBUSFJFRS5DYW1lcmEpIHJldHVybjtcbiAgICAgIGlmICghb2JqLnZpc2libGUgfHwgb2JqLmZydXN0dW1DdWxsZWQpIHtcbiAgICAgICAgc2F2ZWQucHVzaCh7IG9iaiwgdmlzaWJsZTogb2JqLnZpc2libGUsIGZydXN0dW1DdWxsZWQ6IG9iai5mcnVzdHVtQ3VsbGVkIH0pO1xuICAgICAgICBvYmoudmlzaWJsZSA9IHRydWU7XG4gICAgICAgIG9iai5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBmb3IgKGNvbnN0IHRleCBvZiB0ZXh0dXJlcykge1xuICAgICAgcmVuZGVyZXIuaW5pdFRleHR1cmUodGV4KTtcbiAgICB9XG5cbiAgICBhd2FpdCByZW5kZXJlci5jb21waWxlQXN5bmMoc2NlbmUsIGNhbWVyYSk7XG4gICAgcmVuZGVyZXIucmVuZGVyKHNjZW5lLCBjYW1lcmEpO1xuICAgIGF3YWl0IG5ldyBQcm9taXNlPHZvaWQ+KChyZXNvbHZlKSA9PiByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gcmVzb2x2ZSgpKSk7XG4gIH0gZmluYWxseSB7XG4gICAgZm9yIChjb25zdCBlbnRyeSBvZiBzYXZlZCkge1xuICAgICAgZW50cnkub2JqLnZpc2libGUgPSBlbnRyeS52aXNpYmxlO1xuICAgICAgZW50cnkub2JqLmZydXN0dW1DdWxsZWQgPSBlbnRyeS5mcnVzdHVtQ3VsbGVkO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUFBLFlBQVlBLFlBQVc7QUFDdkIsU0FBUyxxQkFBcUI7QUFDOUIsU0FBUyxrQkFBa0I7OztBQzBEM0IsSUFBTSwwQkFBMEI7QUFHaEMsSUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsU0FBUyxnQkFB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
