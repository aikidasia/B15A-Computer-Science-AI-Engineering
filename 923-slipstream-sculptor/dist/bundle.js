(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../tmp/pf-build-phaser-shim-gVQ4re/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-gVQ4re/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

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

  // src/data/challenges.ts
  var CONCEPT_CARDS = {
    laminar_turbulent: {
      id: "laminar_turbulent",
      kicker: "CONCEPT 1 \xB7 FLUID FLOW",
      title: "Laminar vs. Turbulent Flow",
      body: "When air glides over an object in smooth, parallel layers, engineers call it Laminar Flow (glowing cyan). When air hits a flat face or sharp drop-off, it breaks away into swirling loops called Turbulent Wake Eddies (glowing crimson) that pull the object backward.",
      tip: "Drag the glowing control points to round the front nose and stretch the rear tail into a smooth teardrop. Watch crimson eddies vanish into calm cyan streams!",
      realWorld: "Dolphins, rain drops, and high-speed bullet trains all use tapered teardrop profiles so air or water closes smoothly behind them without wasting energy.",
      buttonLabel: "Sculpt the Hull"
    },
    wake_gusts: {
      id: "wake_gusts",
      kicker: "CONCEPT 2 \xB7 STREAMLINING & GUSTS",
      title: "Wake Eddies & Cross-Wind Gusts",
      body: "An aero bike helmet must fit safely over a rider\u2019s head (the dashed inner clearance zone) while tapering smoothly at the back. Suddenly shifting side breezes tilt the incoming airflow, testing whether your shape stays calm or breaks into turbulent eddies.",
      tip: "Keep the outer shell smooth above the rider\u2019s head and pull the rear tail back into a clean taper so cross-wind gusts don\u2019t trigger high drag.",
      realWorld: "Olympic time-trial cyclists save over 20 watts of pedaling power just by replacing a round helmet with a wind-tunnel-sculpted aero shell.",
      buttonLabel: "Test the Helmet"
    },
    bernoulli_lift: {
      id: "bernoulli_lift",
      kicker: "CONCEPT 3 \xB7 BERNOULLI & WING STALL",
      title: "Bernoulli\u2019s Principle, Lift & Wing Stall",
      body: "Curve the top of a wing more than the bottom (camber) and tilt it slightly upward (Angle of Attack). Air speeds up over the curved top, lowering air pressure above the wing \u2014 Bernoulli\u2019s Principle! Higher pressure underneath pushes the wing upward as Lift.",
      tip: "Use the Angle of Attack slider to climb, but watch out: tilting too steeply (past ~15\xB0) causes the boundary layer to separate \u2014 a sudden Wing Stall where lift collapses and crimson eddies erupt!",
      realWorld: "Aircraft pilots monitor Angle of Attack and Reynolds Number (which tracks airspeed vs. air stickiness) during takeoff and steep climbs so wings stay safely below stall even in gusts.",
      buttonLabel: "Launch Wing Test"
    }
  };
  var GLOSSARY_ENTRIES = [
    {
      term: "Laminar Flow (Cyan Streams)",
      desc: "Smooth, orderly layers of air gliding gently along a surface with minimal friction and no swirling wake."
    },
    {
      term: "Turbulent Wake & Eddies (Crimson Swirls)",
      desc: "Chaotic, spinning pockets of air that break away behind blunt shapes or steep angles, creating a low-pressure suction zone that slows you down."
    },
    {
      term: "Drag Coefficient (Cd)",
      desc: "A single score measuring how slippery a shape is in air. A flat plate scores ~1.20; a modern race car ~0.30; a pure teardrop or wing can drop below 0.10!"
    },
    {
      term: "Bernoulli's Principle & Lift (Cl)",
      desc: "Faster-moving fluid has lower pressure. A cambered wing speeds up air over its top surface, creating lower pressure above and higher pressure below \u2014 lifting the plane!"
    },
    {
      term: "Angle of Attack (AoA) & Wing Stall",
      desc: "The tilt between a wing and the incoming wind. More tilt creates more lift up to the Stall Angle (~15\xB0\u201317\xB0), beyond which air separates from the top and lift suddenly drops."
    },
    {
      term: "Reynolds Number (Re)",
      desc: "Compares how strongly air wants to keep moving (inertia) versus how sticky it is (viscosity). Higher airspeed raises Re, making boundary layers thinner and sharper."
    }
  ];
  var TUTORIAL_STEPS = [
    {
      tag: "TUTORIAL 1 / 3 \xB7 DRAG HANDLES",
      text: "See the crimson swirling wake? Drag the glowing cyan handles to round the nose and taper the tail toward the dashed teardrop guide."
    },
    {
      tag: "TUTORIAL 2 / 3 \xB7 WATCH DRAG DROP",
      text: "Great! Keep smoothing the curve until Drag (Cd) drops to 0.14 or lower and the smoke turns smooth electric cyan."
    },
    {
      tag: "TUTORIAL 3 / 3 \xB7 LAMINAR LOCK-IN",
      text: "Smooth cyan laminar flow achieved! Hold your streamlined shape steady until the green Lock-In bar fills."
    }
  ];
  var TEARDROP_OPTIMAL = [
    { x: -0.92, y: 0 },
    { x: -0.42, y: -0.34 },
    { x: 0.25, y: -0.22 },
    { x: 0.98, y: 0 },
    { x: 0.25, y: 0.22 },
    { x: -0.42, y: 0.34 }
  ];
  var HELMET_OPTIMAL = [
    { x: -0.84, y: 0.06 },
    { x: -0.34, y: -0.42 },
    { x: 0.34, y: -0.32 },
    { x: 1.02, y: 0.06 },
    { x: 0.34, y: 0.24 },
    { x: -0.38, y: 0.26 }
  ];
  var WING_OPTIMAL = [
    { x: -0.96, y: 0.02 },
    { x: -0.38, y: -0.27 },
    { x: 0.32, y: -0.17 },
    { x: 1.04, y: 0.03 },
    { x: 0.32, y: 0.05 },
    { x: -0.38, y: 0.09 }
  ];
  var CHALLENGES = [
    {
      id: "teardrop",
      index: 0,
      kicker: "STAGE 1 OF 3 \xB7 BASICS",
      title: "Teardrop Hull",
      shortName: "1. Teardrop",
      objectiveSummary: "Lower Drag Cd \u2264 0.14",
      timeLimitSec: 75,
      targetCd: 0.14,
      allowAoA: false,
      initialAoA: 0,
      airspeedMs: 28,
      enableGusts: false,
      gustMaxDeg: 0,
      gustIntervalSec: 0,
      showGuideCurve: true,
      guidePoints: TEARDROP_OPTIMAL,
      initialPoints: [
        { id: "le", label: "Nose", x: -0.68, y: 0, minX: -1.08, maxX: -0.45, minY: -0.22, maxY: 0.22 },
        { id: "u1", label: "Front Top", x: -0.46, y: -0.48, minX: -0.65, maxX: -0.1, minY: -0.62, maxY: -0.12 },
        { id: "u2", label: "Rear Top", x: 0.42, y: -0.46, minX: 0.05, maxX: 0.68, minY: -0.62, maxY: -0.06 },
        { id: "te", label: "Tail", x: 0.64, y: 0, minX: 0.48, maxX: 1.12, minY: -0.22, maxY: 0.22 },
        { id: "l2", label: "Rear Bottom", x: 0.42, y: 0.46, minX: 0.05, maxX: 0.68, minY: 0.06, maxY: 0.62 },
        { id: "l1", label: "Front Bottom", x: -0.46, y: 0.48, minX: -0.65, maxX: -0.1, minY: 0.12, maxY: 0.62 }
      ],
      optimalPoints: TEARDROP_OPTIMAL,
      optimalAoA: 0,
      introConceptIds: [],
      takeaway: "A gently rounded nose paired with a long, tapered tail lets air close smoothly behind the hull \u2014 slashing drag by over 75%!"
    },
    {
      id: "helmet",
      index: 1,
      kicker: "STAGE 2 OF 3 \xB7 STREAMLINING",
      title: "Aero Bike Helmet",
      shortName: "2. Bike Helmet",
      objectiveSummary: "Cd \u2264 0.18 in Cross-Gusts",
      timeLimitSec: 80,
      targetCd: 0.18,
      allowAoA: false,
      initialAoA: 0,
      airspeedMs: 34,
      enableGusts: true,
      gustMaxDeg: 5.5,
      gustIntervalSec: 9.5,
      keepOutZone: {
        cx: -0.18,
        cy: 0.02,
        rx: 0.34,
        ry: 0.25,
        label: "RIDER HEAD CLEARANCE"
      },
      initialPoints: [
        { id: "le", label: "Visor", x: -0.64, y: 0.06, minX: -1.04, maxX: -0.54, minY: -0.18, maxY: 0.24 },
        { id: "u1", label: "Crown", x: -0.32, y: -0.52, minX: -0.62, maxX: -0.05, minY: -0.64, maxY: -0.28 },
        { id: "u2", label: "Rear Shell", x: 0.38, y: -0.48, minX: 0.08, maxX: 0.72, minY: -0.62, maxY: -0.1 },
        { id: "te", label: "Tail Tip", x: 0.62, y: 0.04, minX: 0.45, maxX: 1.12, minY: -0.2, maxY: 0.28 },
        { id: "l2", label: "Neck Edge", x: 0.34, y: 0.42, minX: 0.08, maxX: 0.7, minY: 0.12, maxY: 0.56 },
        { id: "l1", label: "Chin Line", x: -0.34, y: 0.42, minX: -0.62, maxX: -0.05, minY: 0.22, maxY: 0.56 }
      ],
      optimalPoints: HELMET_OPTIMAL,
      optimalAoA: 0,
      introConceptIds: ["wake_gusts"],
      takeaway: "Wrapping the rider\u2019s head in a tapered rear fairing shrinks the low-pressure wake behind the helmet and stays stable when side breezes hit."
    },
    {
      id: "wing",
      index: 2,
      kicker: "STAGE 3 OF 3 \xB7 BERNOULLI LIFT",
      title: "Climb Aerofoil Wing",
      shortName: "3. Wing Climb",
      objectiveSummary: "L/D \u2265 11 \xB7 Lift \u2265 0.80 \xB7 No Stall",
      timeLimitSec: 90,
      targetCd: 0.12,
      targetLift: 0.8,
      targetLD: 11,
      requireNoStall: true,
      allowAoA: true,
      initialAoA: 17.5,
      airspeedMs: 46,
      enableGusts: true,
      gustMaxDeg: 4.5,
      gustIntervalSec: 10.5,
      initialPoints: [
        { id: "le", label: "Leading Edge", x: -0.82, y: 0, minX: -1.1, maxX: -0.5, minY: -0.2, maxY: 0.2 },
        { id: "u1", label: "Upper Front", x: -0.35, y: -0.44, minX: -0.65, maxX: -0.08, minY: -0.58, maxY: -0.08 },
        { id: "u2", label: "Upper Rear", x: 0.35, y: -0.4, minX: 0.06, maxX: 0.72, minY: -0.56, maxY: -0.04 },
        { id: "te", label: "Trailing Edge", x: 0.76, y: 0.02, minX: 0.52, maxX: 1.12, minY: -0.2, maxY: 0.22 },
        { id: "l2", label: "Lower Rear", x: 0.35, y: 0.36, minX: 0.06, maxX: 0.72, minY: -0.04, maxY: 0.5 },
        { id: "l1", label: "Lower Front", x: -0.35, y: 0.38, minX: -0.65, maxX: -0.08, minY: -0.02, maxY: 0.5 }
      ],
      optimalPoints: WING_OPTIMAL,
      optimalAoA: 7.5,
      introConceptIds: ["bernoulli_lift"],
      takeaway: "Cambered wings generate strong Bernoulli lift even at modest angles (6\xB0\u201310\xB0), giving a huge Lift-to-Drag ratio with safety margin against wind gusts!"
    },
    {
      id: "sandbox",
      index: 3,
      kicker: "FREE WIND TUNNEL LAB",
      title: "Open Aero Sandbox",
      shortName: "Free Lab",
      objectiveSummary: "Experiment Freely with Shape, AoA & Speed",
      timeLimitSec: 0,
      targetCd: 0.12,
      targetLift: 0.75,
      targetLD: 12,
      allowAoA: true,
      initialAoA: 6,
      airspeedMs: 36,
      allowSpeedControl: true,
      enableGusts: false,
      gustMaxDeg: 4,
      gustIntervalSec: 12,
      initialPoints: WING_OPTIMAL.map((pt, idx) => {
        const base = [
          { id: "le", label: "Leading Edge", minX: -1.1, maxX: -0.45, minY: -0.22, maxY: 0.22 },
          { id: "u1", label: "Upper Front", minX: -0.65, maxX: -0.06, minY: -0.62, maxY: -0.06 },
          { id: "u2", label: "Upper Rear", minX: 0.06, maxX: 0.72, minY: -0.62, maxY: -0.04 },
          { id: "te", label: "Trailing Edge", minX: 0.48, maxX: 1.12, minY: -0.22, maxY: 0.22 },
          { id: "l2", label: "Lower Rear", minX: 0.06, maxX: 0.72, minY: -0.04, maxY: 0.62 },
          { id: "l1", label: "Lower Front", minX: -0.65, maxX: -0.06, minY: -0.02, maxY: 0.62 }
        ][idx];
        return { ...base, x: pt.x, y: pt.y };
      }),
      optimalPoints: WING_OPTIMAL,
      optimalAoA: 7.5,
      introConceptIds: [],
      takeaway: "Try cranking up airspeed to see Reynolds Number climb, or pitch past 16\xB0 to watch Bernoulli lift collapse into stall!"
    }
  ];
  function getChallengeById(id) {
    return CHALLENGES.find((c) => c.id === id) ?? CHALLENGES[0];
  }

  // src/scenes/TunnelScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/sim/aerodynamics.ts
  function sampleClosedSpline(points, samplesPerSegment = 16) {
    const n = points.length;
    if (n < 3) return [...points];
    const result = [];
    for (let i = 0; i < n; i++) {
      const p0 = points[(i - 1 + n) % n];
      const p1 = points[i];
      const p2 = points[(i + 1) % n];
      const p3 = points[(i + 2) % n];
      for (let s = 0; s < samplesPerSegment; s++) {
        const t = s / samplesPerSegment;
        const t2 = t * t;
        const t3 = t2 * t;
        const x = 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
        const y = 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
        result.push({ x, y });
      }
    }
    return result;
  }
  function clampControlPoint(pt, nextX, nextY, keepOut) {
    let x = Math.max(pt.minX, Math.min(pt.maxX, nextX));
    let y = Math.max(pt.minY, Math.min(pt.maxY, nextY));
    if (keepOut) {
      const dx = (x - keepOut.cx) / (keepOut.rx + 0.04);
      const dy = (y - keepOut.cy) / (keepOut.ry + 0.04);
      const distSq = dx * dx + dy * dy;
      if (distSq < 1 && distSq > 1e-6) {
        const scale = 1 / Math.sqrt(distSq);
        x = Math.max(pt.minX, Math.min(pt.maxX, keepOut.cx + dx * scale * (keepOut.rx + 0.04)));
        y = Math.max(pt.minY, Math.min(pt.maxY, keepOut.cy + dy * scale * (keepOut.ry + 0.04)));
      }
    }
    pt.x = x;
    pt.y = y;
  }
  function rotatePointAoA(pt, aoaDeg) {
    const rad = aoaDeg * Math.PI / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return {
      x: pt.x * c - pt.y * s,
      y: pt.x * s + pt.y * c
    };
  }
  function inverseRotatePointAoA(pt, aoaDeg) {
    return rotatePointAoA(pt, -aoaDeg);
  }
  function evaluateAerodynamics(points, aoaDeg, gustDeg, airspeedMs, challenge) {
    const [le, u1, u2, te, l2, l1] = points;
    const chord = Math.max(0.6, te.x - le.x);
    const frontThickness = Math.max(0.08, l1.y - u1.y);
    const rearThickness = Math.max(0.04, l2.y - u2.y);
    const maxThickness = Math.max(frontThickness, rearThickness);
    const thicknessRatio = maxThickness / chord;
    const midFrontY = (u1.y + l1.y) * 0.5;
    const midRearY = (u2.y + l2.y) * 0.5;
    const chordLineY = (le.y + te.y) * 0.5;
    const camber = (chordLineY - (midFrontY + midRearY) * 0.5) / chord;
    const noseRun = Math.max(0.12, (u1.x + l1.x) * 0.5 - le.x);
    const noseSlope = frontThickness * 0.5 / noseRun;
    const noseRoundness = Math.max(0, Math.min(1, 1.35 - Math.abs(noseSlope - 0.65) * 0.72));
    const noseBluntPenalty = Math.max(0, noseSlope - 0.92) * 0.24;
    const tailRun = Math.max(0.12, te.x - (u2.x + l2.x) * 0.5);
    const tailSlope = rearThickness * 0.5 / tailRun;
    const tailTaper = Math.max(0, Math.min(1, 1.15 - tailSlope * 0.72));
    const rearBluntPenalty = Math.max(0, tailSlope - 0.34) * 0.44;
    const rearHumpPenalty = Math.max(0, rearThickness - frontThickness * 0.88) * 0.42;
    const idealThickness = challenge.id === "wing" ? 0.18 : challenge.id === "helmet" ? 0.34 : 0.32;
    const thicknessPenalty = Math.max(0, thicknessRatio - idealThickness) * 0.52;
    const leOffsetPenalty = Math.abs(le.y - (u1.y + l1.y) * 0.5) * 0.12;
    const teOffsetPenalty = Math.abs(te.y - (u2.y + l2.y) * 0.5) * 0.14;
    const physicalChordM = chord * (challenge.id === "wing" ? 0.72 : 0.24);
    const nu = 15e-6;
    const reynoldsNumber = Math.max(4e4, airspeedMs * physicalChordM / nu);
    const cdFriction = 0.022 + 0.036 / Math.pow(reynoldsNumber / 1e5, 0.22);
    const effectiveAoA = aoaDeg + gustDeg;
    const absEffAoA = Math.abs(effectiveAoA);
    const reBonus = Math.min(1.4, Math.log10(reynoldsNumber / 1e5) * 0.8);
    const stallAngle = Math.max(
      11.5,
      Math.min(16.2, 12.6 + camber * 12 + noseRoundness * 1.2 - Math.max(0, noseBluntPenalty * 6) + reBonus * 0.5)
    );
    const isStalled = absEffAoA > stallAngle;
    const stallExcess = Math.max(0, absEffAoA - stallAngle);
    const zeroLiftAoA = camber * 46;
    const linearCl = 0.098 * (effectiveAoA + zeroLiftAoA);
    let cl = linearCl;
    if (isStalled) {
      const collapse = Math.exp(-stallExcess * 0.42);
      cl = linearCl * (0.28 + 0.52 * collapse);
    }
    cl = Math.max(-1.4, Math.min(1.65, cl));
    const aoaRad = effectiveAoA * Math.PI / 180;
    const cdInduced = 0.018 * cl * cl + 0.14 * Math.sin(aoaRad) * Math.sin(aoaRad);
    const cdStall = isStalled ? 0.16 + stallExcess * 0.045 : 0;
    const gustPenalty = Math.abs(gustDeg) * 8e-3 * (1.2 - tailTaper * 0.75);
    const cdRaw = cdFriction + noseBluntPenalty + rearBluntPenalty + rearHumpPenalty + thicknessPenalty + leOffsetPenalty + teOffsetPenalty + cdInduced + cdStall + gustPenalty;
    const cd = Math.max(0.045, Math.min(1.15, cdRaw));
    const liftToDrag = cl / Math.max(0.025, cd);
    let separationX = 0.98 - rearBluntPenalty * 1.15 - rearHumpPenalty * 0.8 - thicknessPenalty * 0.55;
    if (isStalled) {
      separationX = Math.min(separationX, Math.max(0.18, 0.52 - stallExcess * 0.05));
    } else if (absEffAoA > stallAngle - 3.5) {
      separationX -= (absEffAoA - (stallAngle - 3.5)) / 3.5 * 0.22;
    }
    separationX = Math.max(0.16, Math.min(0.99, separationX));
    let turbulenceLevel = Math.min(1, Math.max(0, (cd - 0.11) / 0.28));
    if (isStalled) {
      turbulenceLevel = Math.max(0.86, Math.min(1, 0.86 + stallExcess * 0.03));
    }
    let flowState = "laminar";
    if (isStalled) {
      flowState = "stalled";
    } else if (cd > Math.max(challenge.targetCd * 1.45, 0.24)) {
      flowState = "turbulent";
    } else if (cd > challenge.targetCd * 1.04) {
      flowState = "transitional";
    } else {
      flowState = "laminar";
    }
    let meetsGoal = cd <= challenge.targetCd;
    if (challenge.targetLift !== void 0) {
      meetsGoal = meetsGoal && cl >= challenge.targetLift;
    }
    if (challenge.targetLD !== void 0) {
      meetsGoal = meetsGoal && liftToDrag >= challenge.targetLD;
    }
    if (challenge.requireNoStall) {
      meetsGoal = meetsGoal && !isStalled;
    }
    return {
      cd,
      cl,
      liftToDrag,
      reynoldsNumber,
      effectiveAoA,
      stallAngle,
      isStalled,
      separationX,
      turbulenceLevel,
      flowState,
      thicknessRatio,
      camber,
      noseRoundness,
      tailTaper,
      meetsGoal
    };
  }

  // src/sim/smokeSystem.ts
  var SmokeSystem = class {
    streamlines = [];
    eddies = [];
    flowPhase = 0;
    spawnAccum = 0;
    rngState = 1337;
    lineCount = 17;
    samplesPerLine = 54;
    constructor() {
      for (let i = 0; i < this.lineCount; i++) {
        const t = i / (this.lineCount - 1);
        const baseYNorm = -0.86 + t * 1.72;
        const nodes = [];
        for (let s = 0; s < this.samplesPerLine; s++) {
          nodes.push({ x: 0, y: 0, turbulence: 0, speedFactor: 1 });
        }
        this.streamlines.push({ baseYNorm, nodes });
      }
    }
    rand() {
      this.rngState = this.rngState * 1664525 + 1013904223 >>> 0;
      return this.rngState / 4294967295;
    }
    reset() {
      this.eddies = [];
      this.flowPhase = 0;
      this.spawnAccum = 0;
    }
    /**
     * Computes vertical envelope (topY, bottomY) of the rotated body at a given world X.
     */
    buildBodyEnvelope(worldPolygon, leftX, rightX) {
      const bins = 64;
      const topArr = new Float32Array(bins).fill(1e9);
      const botArr = new Float32Array(bins).fill(-1e9);
      const hasArr = new Uint8Array(bins);
      let minX = 1e9;
      let maxX = -1e9;
      for (const p of worldPolygon) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
      }
      const span = Math.max(1, rightX - leftX);
      const n = worldPolygon.length;
      for (let i = 0; i < n; i++) {
        const a = worldPolygon[i];
        const b = worldPolygon[(i + 1) % n];
        const steps = 4;
        for (let s = 0; s <= steps; s++) {
          const f = s / steps;
          const px = a.x + (b.x - a.x) * f;
          const py = a.y + (b.y - a.y) * f;
          const idx = Math.max(0, Math.min(bins - 1, Math.floor((px - leftX) / span * (bins - 1))));
          if (py < topArr[idx]) topArr[idx] = py;
          if (py > botArr[idx]) botArr[idx] = py;
          hasArr[idx] = 1;
        }
      }
      return {
        minX,
        maxX,
        hasAt: (wx) => {
          const idx = Math.max(0, Math.min(bins - 1, Math.floor((wx - leftX) / span * (bins - 1))));
          return hasArr[idx] === 1;
        },
        topAt: (wx) => {
          const idx = Math.max(0, Math.min(bins - 1, Math.floor((wx - leftX) / span * (bins - 1))));
          return topArr[idx];
        },
        botAt: (wx) => {
          const idx = Math.max(0, Math.min(bins - 1, Math.floor((wx - leftX) / span * (bins - 1))));
          return botArr[idx];
        }
      };
    }
    update(dt, bounds, worldPolygon, metrics, gustDeg, airspeedMs) {
      const speedNorm = Math.max(0.5, airspeedMs / 32);
      this.flowPhase += dt * 4.8 * speedNorm;
      const env = this.buildBodyEnvelope(worldPolygon, bounds.leftX, bounds.rightX);
      const chordPx = Math.max(40, env.maxX - env.minX);
      const sepWorldX = env.minX + chordPx * metrics.separationX;
      const gustTan = Math.tan(gustDeg * Math.PI / 180);
      for (let li = 0; li < this.streamlines.length; li++) {
        const line = this.streamlines[li];
        const baseY = bounds.centerY + line.baseYNorm * bounds.halfHeight;
        const isUpperLane = line.baseYNorm < 0;
        for (let s = 0; s < this.samplesPerLine; s++) {
          const u = s / (this.samplesPerLine - 1);
          const wx = bounds.leftX + u * (bounds.rightX - bounds.leftX);
          const gustOffsetY = (wx - bounds.centerX) * gustTan * 0.45;
          let wy = baseY + gustOffsetY;
          let turb = 0;
          let speedFactor = 1;
          const dxToBody = wx < env.minX ? env.minX - wx : wx > env.maxX ? wx - env.maxX : 0;
          const influenceRange = chordPx * 0.65;
          const proxX = Math.max(0, 1 - dxToBody / influenceRange);
          const clampedX = Math.max(env.minX, Math.min(env.maxX, wx));
          const bodyTop = env.hasAt(clampedX) ? env.topAt(clampedX) : bounds.centerY - 20;
          const bodyBot = env.hasAt(clampedX) ? env.botAt(clampedX) : bounds.centerY + 20;
          const bodyMid = (bodyTop + bodyBot) * 0.5;
          const bodyHalfH = Math.max(8, (bodyBot - bodyTop) * 0.5);
          const relY = wy - bodyMid;
          const sideSign = relY <= 0 ? -1 : 1;
          const distFromSurface = Math.max(0, Math.abs(relY) - bodyHalfH);
          if (proxX > 1e-3) {
            const falloffY = Math.exp(-distFromSurface / (bounds.bodyScale * 0.52));
            const clearance = 7 + (1 - Math.abs(line.baseYNorm)) * 8;
            const targetOutsideY = sideSign < 0 ? bodyTop - clearance : bodyBot + clearance;
            if (wx >= env.minX - chordPx * 0.35 && wx <= env.maxX + chordPx * 0.45) {
              const blend = Math.pow(proxX, 1.35) * falloffY;
              if (sideSign < 0 && wy > targetOutsideY || sideSign > 0 && wy < targetOutsideY) {
                wy = wy + (targetOutsideY - wy) * Math.min(1, blend * 1.45);
              } else {
                wy += sideSign * bodyHalfH * 0.42 * blend;
              }
              if (sideSign < 0 && metrics.cl > 0.15 && !metrics.isStalled) {
                speedFactor = 1 + Math.min(0.65, metrics.cl * 0.42) * blend;
              }
            }
          }
          if (wx > env.maxX && Math.abs(metrics.cl) > 0.1) {
            const wakeDist = (wx - env.maxX) / chordPx;
            const laneDecay = Math.exp(-Math.abs(line.baseYNorm) * 1.6);
            wy += metrics.cl * 26 * Math.min(1.2, wakeDist) * laneDecay;
          }
          if (wx > sepWorldX && metrics.turbulenceLevel > 0.06) {
            const downstream = (wx - sepWorldX) / chordPx;
            const wakeHalfSpan = bodyHalfH * (1.05 + metrics.turbulenceLevel * 0.95) + downstream * 26 * metrics.turbulenceLevel;
            const distFromWakeAxis = Math.abs(wy - bodyMid);
            const stallUpperBoost = metrics.isStalled && isUpperLane ? 1.35 : 1;
            if (distFromWakeAxis < wakeHalfSpan * stallUpperBoost) {
              const coreFactor = 1 - distFromWakeAxis / (wakeHalfSpan * stallUpperBoost);
              const wakeRamp = Math.min(1, downstream * 2.2);
              turb = Math.min(1, metrics.turbulenceLevel * coreFactor * wakeRamp * 1.35 * stallUpperBoost);
              const freq = 5.4 + li * 0.35;
              const wave1 = Math.sin(downstream * freq - this.flowPhase * 1.65 + li * 0.9);
              const wave2 = Math.cos(downstream * (freq * 1.7) - this.flowPhase * 2.3 + li * 1.7);
              const amp = (12 + 24 * metrics.turbulenceLevel) * turb;
              const splitPush = sideSign * (10 + 18 * metrics.turbulenceLevel) * wakeRamp * (metrics.isStalled && isUpperLane ? 1.5 : 0.7);
              wy += splitPush + (wave1 * 0.7 + wave2 * 0.3) * amp;
            }
          }
          const node = line.nodes[s];
          node.x = wx;
          node.y = wy;
          node.turbulence = turb;
          node.speedFactor = speedFactor;
        }
      }
      const spawnRate = metrics.turbulenceLevel > 0.14 ? 8 + metrics.turbulenceLevel * 28 : 0;
      this.spawnAccum += dt * spawnRate;
      const maxEddies = 68;
      while (this.spawnAccum >= 1 && this.eddies.length < maxEddies) {
        this.spawnAccum -= 1;
        const clampedSep = Math.max(env.minX, Math.min(env.maxX, sepWorldX));
        const topY = env.hasAt(clampedSep) ? env.topAt(clampedSep) : bounds.centerY - 25;
        const botY = env.hasAt(clampedSep) ? env.botAt(clampedSep) : bounds.centerY + 25;
        const spawnUpper = metrics.isStalled ? this.rand() < 0.78 : this.rand() < 0.5;
        const sy = spawnUpper ? topY - 4 + this.rand() * 14 : botY + 4 - this.rand() * 14;
        const sx = sepWorldX + this.rand() * (env.maxX - sepWorldX + 24);
        this.eddies.push({
          x: sx,
          y: sy,
          vx: (95 + this.rand() * 110) * speedNorm,
          vy: (spawnUpper ? -1 : 1) * (12 + this.rand() * 34) + gustTan * 35,
          radius: 9 + this.rand() * (14 * metrics.turbulenceLevel + 6),
          angle: this.rand() * Math.PI * 2,
          spin: (spawnUpper ? 1 : -1) * (4.5 + this.rand() * 4.5),
          life: 0,
          maxLife: 0.75 + this.rand() * 0.85,
          intensity: Math.min(1, 0.45 + metrics.turbulenceLevel * 0.65)
        });
      }
      for (let i = this.eddies.length - 1; i >= 0; i--) {
        const e = this.eddies[i];
        e.life += dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt + Math.sin(e.life * 7 + e.angle) * 24 * dt;
        e.angle += e.spin * dt;
        e.radius += dt * 11;
        if (metrics.turbulenceLevel < 0.12) {
          e.life += dt * 2.2;
        }
        if (e.life >= e.maxLife || e.x > bounds.rightX + 30) {
          this.eddies.splice(i, 1);
        }
      }
    }
  };

  // src/scenes/TunnelScene.ts
  function lerpColor(hexA, hexB, t) {
    const c = Math.max(0, Math.min(1, t));
    const rA = hexA >> 16 & 255;
    const gA = hexA >> 8 & 255;
    const bA = hexA & 255;
    const rB = hexB >> 16 & 255;
    const gB = hexB >> 8 & 255;
    const bB = hexB & 255;
    const r = Math.round(rA + (rB - rA) * c);
    const g = Math.round(gA + (gB - gA) * c);
    const b = Math.round(bA + (bB - bA) * c);
    return r << 16 | g << 8 | b;
  }
  var TunnelScene = class extends import_phaser.default.Scene {
    screenMode = "title";
    challenge = CHALLENGES[0];
    controlPoints = [];
    aoaDeg = 0;
    airspeedMs = 28;
    gustDeg = 0;
    timeRemaining = 75;
    holdProgress = 0;
    score = 0;
    lives = 3;
    metrics;
    audioHooks;
    uiHooks;
    bgImage;
    nozzleSprite;
    exhaustSprite;
    gridGraphics;
    smokeGraphics;
    bodyGraphics;
    handleGraphics;
    vectorLabels = {};
    smokeSystem = new SmokeSystem();
    bounds = {
      leftX: 80,
      rightX: 1200,
      centerX: 640,
      centerY: 360,
      halfHeight: 220,
      bodyScale: 170
    };
    draggingIndex = -1;
    selectedHandleIndex = 0;
    simPaused = false;
    modalPaused = false;
    prevFlowState = "turbulent";
    chimeCooldown = 0;
    stallCooldown = 0;
    gustTimer = 0;
    gustActiveTime = 0;
    gustTargetDeg = 0;
    gustSign = 1;
    // Interactive tutorial state (Stage 1)
    tutorialActive = false;
    tutorialStep = 0;
    hasDraggedHandle = false;
    // Gamepad polling state
    gpPrevLB = false;
    gpPrevRB = false;
    resizeHandler;
    constructor() {
      super({ key: "TunnelScene" });
      this.controlPoints = CHALLENGES[0].initialPoints.map((p) => ({ ...p }));
      this.metrics = evaluateAerodynamics(this.controlPoints, 0, 0, 28, CHALLENGES[0]);
    }
    setHooks(audioHooks, uiHooks) {
      this.audioHooks = audioHooks;
      this.uiHooks = uiHooks;
    }
    preload() {
      this.load.image("wind_tunnel_bg", "assets/backgrounds/wind_tunnel_bg.png");
      this.load.image("smoke_nozzle", "assets/sprites/smoke_nozzle_array.png");
      this.load.image("exhaust_turbine", "assets/sprites/exhaust_turbine.png");
    }
    create() {
      this.draggingIndex = -1;
      this.simPaused = false;
      this.modalPaused = false;
      this.bgImage = this.add.image(0, 0, "wind_tunnel_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.gridGraphics = this.add.graphics().setDepth(1);
      this.nozzleSprite = this.add.image(0, 0, "smoke_nozzle").setOrigin(0.5, 0.5).setDepth(2);
      this.exhaustSprite = this.add.image(0, 0, "exhaust_turbine").setOrigin(0.5, 0.5).setDepth(2);
      this.smokeGraphics = this.add.graphics().setDepth(3);
      this.bodyGraphics = this.add.graphics().setDepth(4);
      this.handleGraphics = this.add.graphics().setDepth(5);
      const labelStyle = {
        fontFamily: "'Space Mono', monospace",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#00F0FF",
        stroke: "#040B1A",
        strokeThickness: 3
      };
      this.vectorLabels.lift = this.add.text(0, 0, "LIFT", labelStyle).setOrigin(0.5).setDepth(6).setVisible(false);
      this.vectorLabels.drag = this.add.text(0, 0, "DRAG", { ...labelStyle, color: "#FF4B72" }).setOrigin(0.5).setDepth(6).setVisible(false);
      this.vectorLabels.keepOut = this.add.text(0, 0, "RIDER HEAD", {
        fontFamily: "'Space Mono', monospace",
        fontSize: "10px",
        color: "#9AB8DB"
      }).setOrigin(0.5).setDepth(6).setVisible(false);
      this.loadStageConfig("teardrop", true);
      this.screenMode = "title";
      this.layoutViewport(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layoutViewport(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.input.on("pointerdown", (pointer) => {
        this.audioHooks?.onFirstGesture();
        if (this.screenMode !== "playing" || this.modalPaused) return;
        const idx = this.findNearestHandle(pointer.x, pointer.y);
        if (idx !== -1) {
          this.draggingIndex = idx;
          this.selectedHandleIndex = idx;
          this.audioHooks?.onUiClick();
        }
      });
      this.input.on("pointermove", (pointer) => {
        if (this.draggingIndex === -1 || this.screenMode !== "playing" || this.modalPaused) return;
        this.moveHandleToWorld(this.draggingIndex, pointer.x, pointer.y);
      });
      this.input.on("pointerup", () => {
        this.draggingIndex = -1;
      });
      this.input.on("pointerupoutside", () => {
        this.draggingIndex = -1;
      });
      this.input.keyboard?.on("keydown-R", () => {
        if (this.screenMode === "playing" && !this.modalPaused) {
          this.resetCurrentShape();
        }
      });
      this.input.keyboard?.on("keydown-TAB", (ev) => {
        if (this.screenMode !== "playing" || this.modalPaused) return;
        ev.preventDefault();
        this.selectedHandleIndex = (this.selectedHandleIndex + 1) % this.controlPoints.length;
        this.audioHooks?.onUiClick();
      });
      const nudgeHandle = (dx, dy) => {
        if (this.screenMode !== "playing" || this.modalPaused) return;
        const pt = this.controlPoints[this.selectedHandleIndex];
        if (!pt) return;
        clampControlPoint(pt, pt.x + dx, pt.y + dy, this.challenge.keepOutZone);
        this.hasDraggedHandle = true;
        this.recomputeMetrics();
      };
      this.input.keyboard?.on("keydown-LEFT", () => nudgeHandle(-0.07, 0));
      this.input.keyboard?.on("keydown-RIGHT", () => nudgeHandle(0.07, 0));
      this.input.keyboard?.on("keydown-UP", () => nudgeHandle(0, -0.07));
      this.input.keyboard?.on("keydown-DOWN", () => nudgeHandle(0, 0.07));
      this.input.keyboard?.on("keydown-A", () => nudgeHandle(-0.07, 0));
      this.input.keyboard?.on("keydown-D", () => nudgeHandle(0.07, 0));
      this.input.keyboard?.on("keydown-W", () => nudgeHandle(0, -0.07));
      this.input.keyboard?.on("keydown-S", () => nudgeHandle(0, 0.07));
      this.input.keyboard?.on("keydown-E", () => this.nudgeAoA(1));
      this.input.keyboard?.on("keydown-Q", () => this.nudgeAoA(-1));
      this.uiHooks?.onSceneReady();
    }
    layoutViewport(w, h) {
      const safeW = Math.max(320, w);
      const safeH = Math.max(240, h);
      if (this.bgImage) {
        const scaleX = safeW / this.bgImage.width;
        const scaleY = safeH / this.bgImage.height;
        const coverScale = Math.max(scaleX, scaleY);
        this.bgImage.setPosition(safeW * 0.5, safeH * 0.5).setScale(coverScale).setTint(13492991);
      }
      const isPortrait = safeH > safeW * 1.05;
      const isShort = safeH < 460;
      const centerY = isShort ? safeH * 0.5 : safeH * 0.49;
      const centerX = safeW * 0.48;
      const bodyScale = isPortrait ? Math.min(safeW * 0.34, safeH * 0.2) : Math.min(safeW * 0.165, safeH * 0.27, 195);
      const nozzleMargin = isPortrait ? 20 : Math.min(54, safeW * 0.045);
      const nozzleHeight = Math.min(safeH * (isShort ? 0.54 : 0.62), 410);
      if (this.nozzleSprite) {
        const s = nozzleHeight / 512;
        this.nozzleSprite.setPosition(nozzleMargin, centerY).setScale(s);
      }
      if (this.exhaustSprite) {
        const s = nozzleHeight / 512;
        this.exhaustSprite.setPosition(safeW - nozzleMargin, centerY).setScale(s);
      }
      this.bounds = {
        leftX: nozzleMargin + (isPortrait ? 14 : 28),
        rightX: safeW - nozzleMargin - (isPortrait ? 14 : 24),
        centerX,
        centerY,
        halfHeight: Math.min(safeH * (isShort ? 0.26 : 0.3), bodyScale * 1.38),
        bodyScale
      };
      this.drawChamberGrid(safeW, safeH);
    }
    drawChamberGrid(w, h) {
      if (!this.gridGraphics) return;
      const g = this.gridGraphics;
      g.clear();
      g.fillStyle(397348, 0.44);
      g.fillRect(0, 0, w, h);
      const step = Math.max(44, Math.round(this.bounds.bodyScale * 0.35));
      g.lineStyle(1, 2514088, 0.16);
      for (let x = this.bounds.centerX % step; x < w; x += step) {
        g.beginPath();
        g.moveTo(x, this.bounds.centerY - this.bounds.halfHeight - 24);
        g.lineTo(x, this.bounds.centerY + this.bounds.halfHeight + 24);
        g.strokePath();
      }
      for (let y = this.bounds.centerY % step; y < h; y += step) {
        if (y < this.bounds.centerY - this.bounds.halfHeight - 28 || y > this.bounds.centerY + this.bounds.halfHeight + 28) {
          continue;
        }
        g.beginPath();
        g.moveTo(this.bounds.leftX, y);
        g.lineTo(this.bounds.rightX, y);
        g.strokePath();
      }
      g.lineStyle(1, 61695, 0.16);
      g.beginPath();
      g.moveTo(this.bounds.leftX, this.bounds.centerY);
      g.lineTo(this.bounds.rightX, this.bounds.centerY);
      g.strokePath();
    }
    loadStageConfig(stageId, demoOptimal = false) {
      this.challenge = getChallengeById(stageId);
      this.controlPoints = this.challenge.initialPoints.map((p, idx) => {
        if (demoOptimal && this.challenge.optimalPoints[idx]) {
          return { ...p, x: this.challenge.optimalPoints[idx].x, y: this.challenge.optimalPoints[idx].y };
        }
        return { ...p };
      });
      this.aoaDeg = demoOptimal ? this.challenge.optimalAoA : this.challenge.initialAoA;
      this.airspeedMs = this.challenge.airspeedMs;
      this.gustDeg = 0;
      this.gustTimer = this.challenge.enableGusts ? 4.5 : 0;
      this.gustActiveTime = 0;
      this.gustTargetDeg = 0;
      this.timeRemaining = this.challenge.timeLimitSec;
      this.holdProgress = 0;
      this.draggingIndex = -1;
      this.selectedHandleIndex = 0;
      this.smokeSystem.reset();
      this.metrics = evaluateAerodynamics(this.controlPoints, this.aoaDeg, this.gustDeg, this.airspeedMs, this.challenge);
      this.prevFlowState = this.metrics.flowState;
      this.tutorialActive = !demoOptimal && stageId === "teardrop";
      this.tutorialStep = 0;
      this.hasDraggedHandle = false;
      this.uiHooks?.onTutorialStep(this.tutorialActive ? 0 : null);
    }
    startStage(stageId, pauseForConcept) {
      this.loadStageConfig(stageId, false);
      this.screenMode = pauseForConcept ? "concept" : "playing";
      this.modalPaused = pauseForConcept;
    }
    resetCurrentShape() {
      this.controlPoints = this.challenge.initialPoints.map((p) => ({ ...p }));
      this.aoaDeg = this.challenge.initialAoA;
      this.holdProgress = 0;
      this.recomputeMetrics();
    }
    applyOptimalShape() {
      this.controlPoints.forEach((p, idx) => {
        const opt = this.challenge.optimalPoints[idx];
        if (opt) {
          p.x = opt.x;
          p.y = opt.y;
        }
      });
      this.aoaDeg = this.challenge.optimalAoA;
      this.hasDraggedHandle = true;
      this.recomputeMetrics();
    }
    setAoA(deg) {
      if (!this.challenge.allowAoA) return;
      this.aoaDeg = Math.max(-4, Math.min(22, deg));
      this.recomputeMetrics();
    }
    nudgeAoA(delta) {
      if (this.screenMode !== "playing" || this.modalPaused || !this.challenge.allowAoA) return;
      this.setAoA(this.aoaDeg + delta);
    }
    setAirspeed(speedMs) {
      this.airspeedMs = Math.max(12, Math.min(65, speedMs));
      this.recomputeMetrics();
    }
    setModalPaused(paused) {
      this.modalPaused = paused;
      if (!paused && this.screenMode === "concept") {
        this.screenMode = "playing";
      }
    }
    skipTutorial() {
      this.tutorialActive = false;
      this.uiHooks?.onTutorialStep(null);
    }
    setSimPaused(paused) {
      this.simPaused = paused;
    }
    profileToWorld(pt) {
      const rot = rotatePointAoA(pt, this.aoaDeg);
      return {
        x: this.bounds.centerX + rot.x * this.bounds.bodyScale,
        y: this.bounds.centerY + rot.y * this.bounds.bodyScale
      };
    }
    worldToProfile(wx, wy) {
      const rel = {
        x: (wx - this.bounds.centerX) / this.bounds.bodyScale,
        y: (wy - this.bounds.centerY) / this.bounds.bodyScale
      };
      return inverseRotatePointAoA(rel, this.aoaDeg);
    }
    findNearestHandle(wx, wy) {
      let bestIdx = -1;
      let bestDist = 46;
      for (let i = 0; i < this.controlPoints.length; i++) {
        const wp = this.profileToWorld(this.controlPoints[i]);
        const d = Math.hypot(wx - wp.x, wy - wp.y);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      return bestIdx;
    }
    moveHandleToWorld(idx, wx, wy) {
      const pt = this.controlPoints[idx];
      if (!pt) return;
      const local = this.worldToProfile(wx, wy);
      clampControlPoint(pt, local.x, local.y, this.challenge.keepOutZone);
      this.hasDraggedHandle = true;
      this.recomputeMetrics();
    }
    recomputeMetrics() {
      this.metrics = evaluateAerodynamics(
        this.controlPoints,
        this.aoaDeg,
        this.gustDeg,
        this.airspeedMs,
        this.challenge
      );
    }
    pollGamepad(dt) {
      if (this.screenMode !== "playing" || this.modalPaused) return;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads && pads[0];
      if (!pad) return;
      const lb = Boolean(pad.buttons[4]?.pressed);
      const rb = Boolean(pad.buttons[5]?.pressed);
      if (lb && !this.gpPrevLB) {
        this.selectedHandleIndex = (this.selectedHandleIndex - 1 + this.controlPoints.length) % this.controlPoints.length;
        this.audioHooks?.onUiClick();
      }
      if (rb && !this.gpPrevRB) {
        this.selectedHandleIndex = (this.selectedHandleIndex + 1) % this.controlPoints.length;
        this.audioHooks?.onUiClick();
      }
      this.gpPrevLB = lb;
      this.gpPrevRB = rb;
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      if (Math.hypot(ax, ay) > 0.18) {
        const pt = this.controlPoints[this.selectedHandleIndex];
        if (pt) {
          clampControlPoint(pt, pt.x + ax * dt * 0.9, pt.y + ay * dt * 0.9, this.challenge.keepOutZone);
          this.hasDraggedHandle = true;
        }
      }
      const ry = pad.axes[3] ?? 0;
      if (this.challenge.allowAoA && Math.abs(ry) > 0.22) {
        this.setAoA(this.aoaDeg - ry * dt * 12);
      }
    }
    update(_time, deltaMs) {
      if (this.simPaused) return;
      const dt = Math.min(0.05, deltaMs / 1e3);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.pollGamepad(dt);
      if (this.chimeCooldown > 0) this.chimeCooldown -= dt;
      if (this.stallCooldown > 0) this.stallCooldown -= dt;
      if (this.screenMode === "title") {
        this.aoaDeg = Math.sin(this.smokeSystem.flowPhase * 0.28) * 3.5;
      }
      if (this.screenMode === "playing" && !this.modalPaused) {
        if (this.challenge.enableGusts) {
          if (this.gustActiveTime > 0) {
            this.gustActiveTime -= dt;
            const ramp = this.gustActiveTime < 0.7 ? this.gustActiveTime / 0.7 : 1;
            this.gustDeg += (this.gustTargetDeg * ramp - this.gustDeg) * Math.min(1, dt * 4.5);
            if (this.gustActiveTime <= 0) {
              this.gustTimer = this.challenge.gustIntervalSec;
            }
          } else {
            this.gustDeg += (0 - this.gustDeg) * Math.min(1, dt * 5);
            this.gustTimer -= dt;
            if (this.gustTimer <= 0) {
              this.gustActiveTime = 3.4;
              this.gustSign = -this.gustSign;
              this.gustTargetDeg = this.gustSign * this.challenge.gustMaxDeg;
              this.audioHooks?.onGustWarning();
            }
          }
        }
        this.recomputeMetrics();
        if (this.metrics.flowState === "laminar" && this.prevFlowState !== "laminar" && this.chimeCooldown <= 0) {
          this.audioHooks?.onLaminarChime();
          this.chimeCooldown = 2;
          if (typeof navigator !== "undefined" && navigator.vibrate) {
            navigator.vibrate(14);
          }
        }
        if (this.metrics.isStalled && this.prevFlowState !== "stalled" && this.stallCooldown <= 0) {
          this.audioHooks?.onStallWhoosh();
          this.stallCooldown = 2.2;
        }
        this.prevFlowState = this.metrics.flowState;
        if (this.tutorialActive) {
          let nextStep = this.tutorialStep;
          if (this.tutorialStep === 0 && this.hasDraggedHandle) {
            nextStep = 1;
          }
          if (this.metrics.meetsGoal) {
            nextStep = 2;
          }
          if (nextStep !== this.tutorialStep) {
            this.tutorialStep = nextStep;
            this.uiHooks?.onTutorialStep(this.tutorialStep);
          }
        }
        if (this.challenge.timeLimitSec > 0) {
          this.timeRemaining = Math.max(0, this.timeRemaining - dt);
          if (this.metrics.meetsGoal) {
            this.holdProgress = Math.min(1, this.holdProgress + dt / 2.2);
            if (this.holdProgress >= 1) {
              this.finishStage(true);
            }
          } else {
            this.holdProgress = Math.max(0, this.holdProgress - dt * 0.55);
          }
          if (this.timeRemaining <= 0 && this.screenMode === "playing") {
            this.finishStage(false);
          }
        }
        this.uiHooks?.onTelemetry(
          this.challenge,
          this.metrics,
          this.timeRemaining,
          this.aoaDeg,
          this.gustDeg,
          this.airspeedMs,
          this.holdProgress
        );
      } else {
        this.recomputeMetrics();
      }
      const sampledLocal = sampleClosedSpline(this.controlPoints, 16);
      const worldPoly = sampledLocal.map((pt) => this.profileToWorld(pt));
      this.smokeSystem.update(dt, this.bounds, worldPoly, this.metrics, this.gustDeg, this.airspeedMs);
      this.renderSmoke();
      this.renderBody(worldPoly);
      this.renderHandles();
    }
    finishStage(won) {
      this.screenMode = won ? "result" : "gameover";
      this.draggingIndex = -1;
      let earned = 0;
      if (won) {
        this.audioHooks?.onStageClear();
        earned = Math.round(500 + this.timeRemaining * 12 + Math.max(0, (this.challenge.targetCd - this.metrics.cd) * 2e3));
        this.score += earned;
      } else {
        this.audioHooks?.onStallWhoosh();
        this.lives = Math.max(0, this.lives - 1);
      }
      this.uiHooks?.onTutorialStep(null);
      this.uiHooks?.onStageEnd(won, this.challenge, this.metrics, this.timeRemaining, earned);
    }
    renderSmoke() {
      if (!this.smokeGraphics) return;
      const g = this.smokeGraphics;
      g.clear();
      const cyanHex = 61695;
      const crimsonHex = 16722517;
      if (Math.abs(this.gustDeg) > 0.5) {
        const gustAlpha = Math.min(0.32, Math.abs(this.gustDeg) * 0.05);
        g.lineStyle(1.5, 16758832, gustAlpha);
        const tan = Math.tan(this.gustDeg * Math.PI / 180);
        for (let i = 0; i < 6; i++) {
          const x0 = this.bounds.leftX + (i * 210 + this.smokeSystem.flowPhase * 70) % (this.bounds.rightX - this.bounds.leftX);
          const y0 = this.bounds.centerY + (i - 2.5) * 65;
          g.beginPath();
          g.moveTo(x0, y0);
          g.lineTo(x0 + 52, y0 + 52 * tan);
          g.strokePath();
        }
      }
      for (const line of this.smokeSystem.streamlines) {
        const nodes = line.nodes;
        for (let s = 0; s < nodes.length - 1; s++) {
          const a = nodes[s];
          const b = nodes[s + 1];
          const turb = (a.turbulence + b.turbulence) * 0.5;
          const color = lerpColor(cyanHex, crimsonHex, turb);
          const pulse = 0.72 + 0.28 * Math.sin(s * 0.52 - this.smokeSystem.flowPhase * (2.2 * a.speedFactor));
          const glowAlpha = (0.14 + turb * 0.14) * pulse;
          const coreAlpha = (0.58 + turb * 0.32) * pulse;
          g.lineStyle(5.5 + turb * 2.5, color, glowAlpha);
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.strokePath();
          g.lineStyle(1.8 + turb * 0.6, color, coreAlpha);
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.strokePath();
        }
      }
      for (const eddy of this.smokeSystem.eddies) {
        const lifeT = eddy.life / eddy.maxLife;
        const alpha = Math.sin(lifeT * Math.PI) * 0.65 * eddy.intensity;
        if (alpha <= 0.02) continue;
        g.lineStyle(2.2, crimsonHex, alpha);
        g.beginPath();
        const segs = 12;
        for (let k = 0; k <= segs; k++) {
          const frac = k / segs;
          const ang = eddy.angle + frac * Math.PI * 1.85;
          const r = eddy.radius * (0.25 + 0.75 * frac);
          const px = eddy.x + Math.cos(ang) * r;
          const py = eddy.y + Math.sin(ang) * r;
          if (k === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.strokePath();
      }
    }
    renderBody(worldPoly) {
      if (!this.bodyGraphics) return;
      const g = this.bodyGraphics;
      g.clear();
      if (this.challenge.showGuideCurve && this.challenge.guidePoints && this.screenMode === "playing") {
        const guideSampled = sampleClosedSpline(this.challenge.guidePoints, 10).map((p) => this.profileToWorld(p));
        g.lineStyle(2, 61695, 0.34);
        for (let i = 0; i < guideSampled.length; i += 2) {
          const a = guideSampled[i];
          const b = guideSampled[(i + 1) % guideSampled.length];
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.strokePath();
        }
      }
      const rimColor = this.metrics.flowState === "laminar" ? 61695 : this.metrics.flowState === "transitional" ? 16758832 : 16722517;
      if (this.challenge.allowAoA && this.metrics.cl > 0.25 && !this.metrics.isStalled) {
        const liftGlow = Math.min(0.32, this.metrics.cl * 0.22);
        g.fillStyle(61695, liftGlow);
        g.fillEllipse(this.bounds.centerX, this.bounds.centerY - this.bounds.bodyScale * 0.34, this.bounds.bodyScale * 1.45, this.bounds.bodyScale * 0.36);
      }
      g.fillStyle(1256279, 0.94);
      g.beginPath();
      worldPoly.forEach((pt, i) => {
        if (i === 0) g.moveTo(pt.x, pt.y);
        else g.lineTo(pt.x, pt.y);
      });
      g.closePath();
      g.fillPath();
      g.lineStyle(6, rimColor, 0.22);
      g.strokePath();
      g.lineStyle(2.5, rimColor, 0.95);
      g.strokePath();
      const leWorld = this.profileToWorld(this.controlPoints[0]);
      const teWorld = this.profileToWorld(this.controlPoints[3]);
      g.lineStyle(1, 7927807, 0.28);
      g.beginPath();
      g.moveTo(leWorld.x, leWorld.y);
      g.lineTo(teWorld.x, teWorld.y);
      g.strokePath();
      if (this.challenge.keepOutZone) {
        const kz = this.challenge.keepOutZone;
        const kc = this.profileToWorld({ x: kz.cx, y: kz.cy });
        const rx = kz.rx * this.bounds.bodyScale;
        const ry = kz.ry * this.bounds.bodyScale;
        g.fillStyle(661299, 0.72);
        g.fillEllipse(kc.x, kc.y, rx * 2, ry * 2);
        g.lineStyle(1.5, 7910655, 0.55);
        g.strokeEllipse(kc.x, kc.y, rx * 2, ry * 2);
        this.vectorLabels.keepOut?.setPosition(kc.x, kc.y).setVisible(true);
      } else {
        this.vectorLabels.keepOut?.setVisible(false);
      }
      if (this.screenMode === "playing") {
        const cx = this.bounds.centerX;
        const cy = this.bounds.centerY;
        const dragLen = Math.min(130, Math.max(24, this.metrics.cd * 210));
        this.drawArrow(g, cx, cy, cx + dragLen, cy, 16722517, 0.9);
        this.vectorLabels.drag?.setPosition(cx + dragLen + 22, cy).setVisible(true);
        if (this.challenge.allowAoA && Math.abs(this.metrics.cl) > 0.12) {
          const liftLen = Math.min(130, Math.max(22, Math.abs(this.metrics.cl) * 78));
          const dir = this.metrics.cl >= 0 ? -1 : 1;
          this.drawArrow(g, cx, cy, cx, cy + dir * liftLen, 61695, 0.95);
          this.vectorLabels.lift?.setPosition(cx, cy + dir * (liftLen + 14)).setVisible(true);
        } else {
          this.vectorLabels.lift?.setVisible(false);
        }
      } else {
        this.vectorLabels.drag?.setVisible(false);
        this.vectorLabels.lift?.setVisible(false);
      }
    }
    drawArrow(g, x1, y1, x2, y2, color, alpha) {
      g.lineStyle(3, color, alpha);
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.strokePath();
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const headLen = 10;
      g.fillStyle(color, alpha);
      g.beginPath();
      g.moveTo(x2, y2);
      g.lineTo(x2 - headLen * Math.cos(angle - 0.45), y2 - headLen * Math.sin(angle - 0.45));
      g.lineTo(x2 - headLen * Math.cos(angle + 0.45), y2 - headLen * Math.sin(angle + 0.45));
      g.closePath();
      g.fillPath();
    }
    renderHandles() {
      if (!this.handleGraphics) return;
      const g = this.handleGraphics;
      g.clear();
      if (this.screenMode !== "playing") return;
      const pulse = 1 + 0.14 * Math.sin(this.smokeSystem.flowPhase * 1.4);
      for (let i = 0; i < this.controlPoints.length; i++) {
        const wp = this.profileToWorld(this.controlPoints[i]);
        const isDragging = i === this.draggingIndex;
        const isSelected = i === this.selectedHandleIndex;
        g.lineStyle(2, 61695, isDragging ? 0.95 : 0.45);
        g.strokeCircle(wp.x, wp.y, (isDragging ? 18 : 13) * (isSelected ? pulse : 1));
        g.fillStyle(isDragging ? 16777215 : 464176, 0.95);
        g.fillCircle(wp.x, wp.y, isDragging ? 9 : 7.5);
        g.lineStyle(2.5, isDragging ? 2291098 : 61695, 1);
        g.strokeCircle(wp.x, wp.y, isDragging ? 9 : 7.5);
      }
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    cb;
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    titleStageSelect = document.getElementById("title-stage-select");
    hudOverlay = document.getElementById("hud-overlay");
    hudStageKicker = document.getElementById("hud-stage-kicker");
    hudStageTitle = document.getElementById("hud-stage-title");
    hudObjective = document.getElementById("hud-objective");
    hudTimer = document.getElementById("hud-timer");
    stallBanner = document.getElementById("stall-banner");
    gustBanner = document.getElementById("gust-banner");
    tutorialBanner = document.getElementById("tutorial-banner");
    tutStepTag = document.getElementById("tut-step-tag");
    tutText = document.getElementById("tut-text");
    hudCdTarget = document.getElementById("hud-cd-target");
    hudCdVal = document.getElementById("hud-cd-val");
    hudCdBar = document.getElementById("hud-cd-bar");
    hudCdTick = document.getElementById("hud-cd-tick");
    metricLiftBox = document.getElementById("metric-lift-box");
    hudLdTarget = document.getElementById("hud-ld-target");
    hudLdVal = document.getElementById("hud-ld-val");
    hudLdBar = document.getElementById("hud-ld-bar");
    hudLdTick = document.getElementById("hud-ld-tick");
    hudReVal = document.getElementById("hud-re-val");
    hudFlowPill = document.getElementById("hud-flow-pill");
    controlAoaBox = document.getElementById("control-aoa-box");
    hudAoaVal = document.getElementById("hud-aoa-val");
    inputAoa = document.getElementById("input-aoa");
    controlSpeedBox = document.getElementById("control-speed-box");
    hudSpeedVal = document.getElementById("hud-speed-val");
    inputSpeed = document.getElementById("input-speed");
    holdProgressBox = document.getElementById("hold-progress-box");
    holdBarFill = document.getElementById("hold-bar-fill");
    conceptModal = document.getElementById("concept-modal");
    conceptKicker = document.getElementById("concept-kicker");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptTip = document.getElementById("concept-tip");
    conceptRealWorld = document.getElementById("concept-realworld");
    btnConceptOk = document.getElementById("btn-concept-ok");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    resultModal = document.getElementById("result-modal");
    resultKicker = document.getElementById("result-kicker");
    resultTitle = document.getElementById("result-title");
    resultBody = document.getElementById("result-body");
    resultStats = document.getElementById("result-stats");
    resultTakeaway = document.getElementById("result-takeaway");
    btnResultNext = document.getElementById("btn-result-next");
    btnMute = document.getElementById("btn-mute");
    selectedTitleStage = "teardrop";
    conceptQueue = [];
    constructor(callbacks) {
      this.cb = callbacks;
      this.populateGlossary();
      this.bindEvents();
    }
    populateGlossary() {
      this.glossaryList.innerHTML = GLOSSARY_ENTRIES.map(
        (entry) => `
        <div class="glossary-item">
          <div class="glossary-term">${entry.term}</div>
          <div class="glossary-desc">${entry.desc}</div>
        </div>
      `
      ).join("");
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.cb.onUiClick();
        this.cb.onStartGame(this.selectedTitleStage);
      });
      document.getElementById("btn-reset").addEventListener("click", () => {
        this.cb.onUiClick();
        this.cb.onResetShape();
      });
      document.getElementById("btn-stages").addEventListener("click", () => {
        this.cb.onUiClick();
        this.cb.onShowTitle();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.setMuteVisual(muted);
      });
      document.getElementById("btn-guide").addEventListener("click", () => {
        this.cb.onUiClick();
        this.hudOverlay.classList.add("hidden");
        this.glossaryModal.classList.remove("hidden");
        this.cb.onGlossaryToggle(true);
      });
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.cb.onUiClick();
        this.glossaryModal.classList.add("hidden");
        this.hudOverlay.classList.remove("hidden");
        this.cb.onGlossaryToggle(false);
      });
      this.btnConceptOk.addEventListener("click", () => {
        this.cb.onUiClick();
        this.advanceConceptModal();
      });
      document.getElementById("btn-tut-skip").addEventListener("click", () => {
        this.cb.onUiClick();
        this.cb.onTutorialSkip();
      });
      document.getElementById("btn-result-retry").addEventListener("click", () => {
        this.cb.onUiClick();
        this.resultModal.classList.add("hidden");
        this.cb.onRetryStage();
      });
      this.btnResultNext.addEventListener("click", () => {
        this.cb.onUiClick();
        this.resultModal.classList.add("hidden");
        this.cb.onNextStage();
      });
      this.inputAoa.addEventListener("input", () => {
        const v = parseFloat(this.inputAoa.value);
        this.cb.onAoAChange(v);
      });
      document.getElementById("btn-aoa-down").addEventListener("click", () => {
        this.cb.onUiClick();
        const v = Math.max(-4, parseFloat(this.inputAoa.value) - 1.5);
        this.inputAoa.value = String(v);
        this.cb.onAoAChange(v);
      });
      document.getElementById("btn-aoa-up").addEventListener("click", () => {
        this.cb.onUiClick();
        const v = Math.min(22, parseFloat(this.inputAoa.value) + 1.5);
        this.inputAoa.value = String(v);
        this.cb.onAoAChange(v);
      });
      this.inputSpeed.addEventListener("input", () => {
        const v = parseFloat(this.inputSpeed.value);
        this.cb.onSpeedChange(v);
      });
    }
    setReady(saveData) {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "Enter Wind Tunnel";
      this.renderStagePills(saveData);
    }
    renderStagePills(saveData) {
      this.titleStageSelect.innerHTML = "";
      for (const ch of CHALLENGES) {
        const btn = document.createElement("button");
        btn.className = "stage-pill";
        if (ch.id === this.selectedTitleStage) btn.classList.add("active");
        if (saveData.clearedStages.includes(ch.id)) btn.classList.add("cleared");
        btn.textContent = saveData.clearedStages.includes(ch.id) ? `\u2713 ${ch.shortName}` : ch.shortName;
        btn.addEventListener("click", () => {
          this.cb.onUiClick();
          this.selectedTitleStage = ch.id;
          this.renderStagePills(saveData);
        });
        this.titleStageSelect.appendChild(btn);
      }
    }
    setMuteVisual(muted) {
      this.btnMute.textContent = muted ? "Muted" : "Sound";
    }
    showTitle(saveData) {
      this.titleOverlay.classList.remove("hidden");
      this.hudOverlay.classList.add("hidden");
      this.conceptModal.classList.add("hidden");
      this.resultModal.classList.add("hidden");
      this.glossaryModal.classList.add("hidden");
      this.renderStagePills(saveData);
    }
    showPlaying(challenge, aoaDeg, speedMs) {
      this.titleOverlay.classList.add("hidden");
      this.resultModal.classList.add("hidden");
      this.hudOverlay.classList.remove("hidden");
      this.hudStageKicker.textContent = challenge.kicker;
      this.hudStageTitle.textContent = challenge.title;
      this.hudObjective.textContent = challenge.objectiveSummary;
      this.hudCdTarget.textContent = `Goal \u2264 ${challenge.targetCd.toFixed(2)}`;
      const cdTickPct = Math.min(95, Math.max(6, challenge.targetCd / 0.65 * 100));
      this.hudCdTick.style.left = `${cdTickPct}%`;
      if (challenge.targetLD !== void 0 || challenge.id === "sandbox") {
        this.metricLiftBox.classList.remove("hidden");
        this.hudLdTarget.textContent = challenge.targetLD ? `L/D \u2265 ${challenge.targetLD.toFixed(0)}` : "Bernoulli L/D";
        const ldTickPct = Math.min(92, Math.max(10, (challenge.targetLD ?? 11) / 20 * 100));
        this.hudLdTick.style.left = `${ldTickPct}%`;
      } else {
        this.metricLiftBox.classList.add("hidden");
      }
      if (challenge.allowAoA) {
        this.controlAoaBox.classList.remove("hidden");
        this.inputAoa.value = String(aoaDeg);
        this.hudAoaVal.textContent = `${aoaDeg >= 0 ? "+" : ""}${aoaDeg.toFixed(1)}\xB0`;
      } else {
        this.controlAoaBox.classList.add("hidden");
      }
      if (challenge.allowSpeedControl) {
        this.controlSpeedBox.classList.remove("hidden");
        this.inputSpeed.value = String(speedMs);
        this.hudSpeedVal.textContent = `${Math.round(speedMs)} m/s`;
      } else {
        this.controlSpeedBox.classList.add("hidden");
      }
      this.hudTimer.textContent = challenge.timeLimitSec > 0 ? `${challenge.timeLimitSec.toFixed(1)}s` : "FREE";
      this.hudTimer.classList.remove("urgent");
      this.holdProgressBox.classList.add("hidden");
      this.stallBanner.classList.add("hidden");
      this.gustBanner.classList.add("hidden");
    }
    showConcepts(conceptIds) {
      this.conceptQueue = conceptIds.map((id) => CONCEPT_CARDS[id]).filter((c) => Boolean(c));
      if (this.conceptQueue.length === 0) return false;
      this.displayCurrentConcept();
      return true;
    }
    displayCurrentConcept() {
      const card = this.conceptQueue[0];
      if (!card) {
        this.conceptModal.classList.add("hidden");
        this.hudOverlay.classList.remove("hidden");
        this.cb.onConceptClosed();
        return;
      }
      this.hudOverlay.classList.add("hidden");
      this.conceptKicker.textContent = card.kicker;
      this.conceptTitle.textContent = card.title;
      this.conceptBody.textContent = card.body;
      this.conceptTip.textContent = card.tip;
      this.conceptRealWorld.textContent = card.realWorld;
      this.btnConceptOk.textContent = card.buttonLabel ?? "Got It";
      this.conceptModal.classList.remove("hidden");
    }
    advanceConceptModal() {
      this.conceptQueue.shift();
      this.displayCurrentConcept();
    }
    dismissAnyModal() {
      if (!this.conceptModal.classList.contains("hidden")) {
        this.conceptQueue = [];
        this.conceptModal.classList.add("hidden");
        this.hudOverlay.classList.remove("hidden");
        this.cb.onConceptClosed();
      }
      if (!this.glossaryModal.classList.contains("hidden")) {
        this.glossaryModal.classList.add("hidden");
        this.hudOverlay.classList.remove("hidden");
        this.cb.onGlossaryToggle(false);
      }
    }
    updateTutorial(stepIndex) {
      if (stepIndex === null || stepIndex < 0 || stepIndex >= TUTORIAL_STEPS.length) {
        this.tutorialBanner.classList.add("hidden");
        return;
      }
      const step = TUTORIAL_STEPS[stepIndex];
      this.tutStepTag.textContent = step.tag;
      this.tutText.textContent = step.text;
      this.tutorialBanner.classList.remove("hidden");
    }
    updateTelemetry(challenge, metrics, timeRemaining, aoaDeg, gustDeg, speedMs, holdProgress) {
      if (challenge.timeLimitSec > 0) {
        this.hudTimer.textContent = `${Math.max(0, timeRemaining).toFixed(1)}s`;
        this.hudTimer.classList.toggle("urgent", timeRemaining <= 12);
      }
      this.hudCdVal.textContent = metrics.cd.toFixed(2);
      this.hudCdVal.className = "metric-val " + (metrics.cd <= challenge.targetCd ? "good" : metrics.cd <= challenge.targetCd * 1.4 ? "warn" : "bad");
      const cdPct = Math.min(100, Math.max(4, metrics.cd / 0.65 * 100));
      this.hudCdBar.style.width = `${cdPct}%`;
      if (challenge.targetLD !== void 0 || challenge.id === "sandbox") {
        this.hudLdVal.textContent = `${metrics.cl.toFixed(2)} / ${metrics.liftToDrag.toFixed(1)}`;
        const ldGood = metrics.liftToDrag >= (challenge.targetLD ?? 10) && metrics.cl >= (challenge.targetLift ?? 0.7) && !metrics.isStalled;
        this.hudLdVal.className = "metric-val " + (metrics.isStalled ? "bad" : ldGood ? "good" : "warn");
        const ldPct = Math.min(100, Math.max(2, Math.max(0, metrics.liftToDrag) / 20 * 100));
        this.hudLdBar.style.width = `${ldPct}%`;
      }
      const reExp = Math.floor(Math.log10(metrics.reynoldsNumber));
      const reMant = metrics.reynoldsNumber / Math.pow(10, reExp);
      this.hudReVal.textContent = `Re ${reMant.toFixed(1)}e${reExp}`;
      this.hudFlowPill.textContent = metrics.flowState.toUpperCase();
      this.hudFlowPill.className = `flow-pill ${metrics.flowState}`;
      if (challenge.allowAoA) {
        this.hudAoaVal.textContent = `${aoaDeg >= 0 ? "+" : ""}${aoaDeg.toFixed(1)}\xB0`;
        if (document.activeElement !== this.inputAoa) {
          this.inputAoa.value = String(aoaDeg);
        }
      }
      if (challenge.allowSpeedControl) {
        this.hudSpeedVal.textContent = `${Math.round(speedMs)} m/s`;
      }
      this.stallBanner.classList.toggle("hidden", !metrics.isStalled);
      if (Math.abs(gustDeg) > 0.45) {
        const dir = gustDeg > 0 ? "UPWARD" : "DOWNWARD";
        this.gustBanner.textContent = `CROSS-WIND GUST: ${gustDeg > 0 ? "+" : ""}${gustDeg.toFixed(1)}\xB0 (${dir})`;
        this.gustBanner.classList.remove("hidden");
      } else {
        this.gustBanner.classList.add("hidden");
      }
      if (challenge.timeLimitSec > 0 && holdProgress > 0.01) {
        this.holdProgressBox.classList.remove("hidden");
        this.holdBarFill.style.width = `${Math.min(100, holdProgress * 100)}%`;
      } else {
        this.holdProgressBox.classList.add("hidden");
      }
    }
    showResult(won, challenge, metrics, timeRemaining, scoreEarned) {
      this.resultKicker.textContent = won ? "WIND TUNNEL TEST PASSED" : "TEST TIMER EXPIRED";
      this.resultTitle.textContent = won ? `${challenge.title} Mastered!` : "Turbulence Held On!";
      this.resultBody.textContent = won ? `Smooth cyan laminar flow locked in with ${timeRemaining.toFixed(1)}s to spare! Your sculpted profile slashed drag and stabilized the wake.` : `Your shape still had too much drag or stall when the tunnel timer ran out. Try rounding the nose and tapering the tail more smoothly!`;
      const stats = [
        { label: "Final Drag Cd", val: metrics.cd.toFixed(2) },
        { label: "Flow State", val: metrics.flowState.toUpperCase() }
      ];
      if (challenge.targetLD !== void 0) {
        stats.push({ label: "Lift / Drag", val: `${metrics.liftToDrag.toFixed(1)}` });
      } else {
        stats.push({ label: "Time Left", val: `${Math.max(0, timeRemaining).toFixed(1)}s` });
      }
      if (won) {
        stats.push({ label: "Lab Score", val: `+${scoreEarned}` });
      }
      this.resultStats.innerHTML = stats.map(
        (s) => `
          <div class="result-stat">
            <div class="result-stat-label">${s.label}</div>
            <div class="result-stat-val">${s.val}</div>
          </div>
        `
      ).join("");
      this.resultTakeaway.textContent = challenge.takeaway;
      const isLastChallenge = challenge.index >= CHALLENGES.length - 1;
      this.btnResultNext.textContent = won ? isLastChallenge ? "Back to Menu" : challenge.index === 2 ? "Open Free Lab" : "Next Challenge" : "Try Again";
      this.resultModal.classList.remove("hidden");
    }
  };

  // src/main.ts
  var SAVE_KEY = "slipstream_sculptor_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    clearedStages: [],
    bestCdByStage: {},
    seenConcepts: [],
    totalScore: 0
  };
  async function hydrateSave() {
    const raw = await loadState(SAVE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return {
        ...DEFAULT_SAVE,
        clearedStages: [],
        bestCdByStage: {},
        seenConcepts: []
      };
    }
    return {
      schemaVersion: 1,
      clearedStages: Array.isArray(raw.clearedStages) ? raw.clearedStages : [],
      bestCdByStage: raw.bestCdByStage && typeof raw.bestCdByStage === "object" ? { ...raw.bestCdByStage } : {},
      seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [],
      totalScore: Number.isFinite(raw.totalScore) ? raw.totalScore : 0
    };
  }
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const saveData = await hydrateSave();
    const audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.68,
      muteStorageKey: "slipstream_muted",
      defaultSfxMinGapMs: 70
    });
    let audioLoaded = false;
    let audioStarted = false;
    const ensureAudioReady = () => {
      audio.unlock();
      if (!audioLoaded) {
        audioLoaded = true;
        void audio.load({
          bgm: "assets/audio/wind_tunnel_bgm.mp3",
          laminar: "assets/audio/laminar_chime.wav",
          click: "assets/audio/ui_click.wav",
          stall: "assets/audio/stall_whoosh.wav",
          gust: "assets/audio/gust_warning.wav",
          clear: "assets/audio/stage_clear.wav"
        }).then(() => {
          if (!audioStarted) {
            audioStarted = true;
            audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
          }
        });
      } else if (!audioStarted) {
        audioStarted = true;
        audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    };
    const scene = new TunnelScene();
    let hud;
    const startStageFlow = (stageId) => {
      ensureAudioReady();
      const ch = CHALLENGES.find((c) => c.id === stageId) ?? CHALLENGES[0];
      const unseenConcepts = ch.introConceptIds.filter((id) => !saveData.seenConcepts.includes(id));
      scene.startStage(stageId, unseenConcepts.length > 0);
      hud.showPlaying(ch, scene.aoaDeg, scene.airspeedMs);
      if (unseenConcepts.length > 0) {
        hud.showConcepts(unseenConcepts);
        for (const cid of unseenConcepts) {
          if (!saveData.seenConcepts.includes(cid)) {
            saveData.seenConcepts.push(cid);
          }
        }
        void saveState(SAVE_KEY, saveData);
      }
    };
    hud = new HudController({
      onStartGame: (stageId) => {
        startStageFlow(stageId);
      },
      onResetShape: () => {
        scene.resetCurrentShape();
      },
      onToggleMute: () => {
        ensureAudioReady();
        return audio.toggleMute();
      },
      onAoAChange: (deg) => {
        ensureAudioReady();
        scene.setAoA(deg);
      },
      onSpeedChange: (speedMs) => {
        ensureAudioReady();
        scene.setAirspeed(speedMs);
      },
      onConceptClosed: () => {
        scene.setModalPaused(false);
      },
      onGlossaryToggle: (open) => {
        scene.setModalPaused(open);
      },
      onShowTitle: () => {
        scene.screenMode = "title";
        scene.loadStageConfig("teardrop", true);
        hud.showTitle(saveData);
      },
      onNextStage: () => {
        if (scene.screenMode === "gameover") {
          startStageFlow(scene.challenge.id);
          return;
        }
        const nextIdx = scene.challenge.index + 1;
        if (nextIdx < CHALLENGES.length) {
          startStageFlow(CHALLENGES[nextIdx].id);
        } else {
          scene.screenMode = "title";
          scene.loadStageConfig("teardrop", true);
          hud.showTitle(saveData);
        }
      },
      onRetryStage: () => {
        startStageFlow(scene.challenge.id);
      },
      onTutorialSkip: () => {
        scene.skipTutorial();
      },
      onUiClick: () => {
        ensureAudioReady();
        audio.playSfx("click", { volume: 0.55 });
      }
    });
    hud.setMuteVisual(audio.isMuted());
    scene.setHooks(
      {
        onFirstGesture: ensureAudioReady,
        onLaminarChime: () => audio.playSfx("laminar", { volume: 0.72 }),
        onStallWhoosh: () => audio.playSfx("stall", { volume: 0.65 }),
        onGustWarning: () => audio.playSfx("gust", { volume: 0.55 }),
        onStageClear: () => audio.playSfx("clear", { volume: 0.78 }),
        onUiClick: () => audio.playSfx("click", { volume: 0.5 })
      },
      {
        onSceneReady: () => {
          hud.setReady(saveData);
        },
        onTelemetry: (challenge, metrics, timeRemaining, aoaDeg, gustDeg, speedMs, holdProgress) => {
          hud.updateTelemetry(challenge, metrics, timeRemaining, aoaDeg, gustDeg, speedMs, holdProgress);
        },
        onTutorialStep: (stepIndex) => {
          hud.updateTutorial(stepIndex);
        },
        onStageEnd: (won, challenge, metrics, timeRemaining, scoreEarned) => {
          if (won) {
            if (!saveData.clearedStages.includes(challenge.id)) {
              saveData.clearedStages.push(challenge.id);
            }
            const prevBest = saveData.bestCdByStage[challenge.id];
            if (prevBest === void 0 || metrics.cd < prevBest) {
              saveData.bestCdByStage[challenge.id] = Number(metrics.cd.toFixed(3));
            }
            saveData.totalScore = Math.max(saveData.totalScore, scene.score);
            void saveState(SAVE_KEY, saveData);
          }
          hud.showResult(won, challenge, metrics, timeRemaining, scoreEarned);
        }
      }
    );
    const phaserGame = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#071024",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [scene]
    });
    phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    registerAutoSave(
      () => ({
        [SAVE_KEY]: {
          ...saveData,
          totalScore: Math.max(saveData.totalScore, scene.score)
        }
      }),
      { intervalMs: 15e3 }
    );
    const handle = {
      get state() {
        return {
          screen: scene.screenMode,
          stageId: scene.challenge.id,
          score: scene.score,
          lives: scene.lives,
          timeRemaining: Number(scene.timeRemaining.toFixed(2)),
          aoaDeg: Number(scene.aoaDeg.toFixed(2)),
          gustDeg: Number(scene.gustDeg.toFixed(2)),
          holdProgress: Number(scene.holdProgress.toFixed(3)),
          metrics: { ...scene.metrics },
          player: {
            x: scene.controlPoints[0]?.x ?? 0,
            y: scene.controlPoints[0]?.y ?? 0,
            controlPointsCount: scene.controlPoints.length
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      pause() {
        scene.setSimPaused(true);
      },
      resume() {
        scene.setSimPaused(false);
      },
      startStage(stageId) {
        startStageFlow(stageId);
      },
      applyOptimalShape() {
        scene.applyOptimalShape();
      },
      setAoA(deg) {
        scene.setAoA(deg);
      },
      dismissModal() {
        hud.dismissAnyModal();
      }
    };
    window.game = handle;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWdWUTRyZS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9jaGFsbGVuZ2VzLnRzIiwgIi4uL3NyYy9zY2VuZXMvVHVubmVsU2NlbmUudHMiLCAiLi4vc3JjL3NpbS9hZXJvZHluYW1pY3MudHMiLCAiLi4vc3JjL3NpbS9zbW9rZVN5c3RlbS50cyIsICIuLi9zcmMvdWkvSHVkQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBjcmVhdGVBdWRpbyB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IENIQUxMRU5HRVMgfSBmcm9tICcuL2RhdGEvY2hhbGxlbmdlcyc7XG5pbXBvcnQgeyBUdW5uZWxTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1R1bm5lbFNjZW5lJztcbmltcG9ydCB7IEdhbWVIYW5kbGUsIFNhdmVEYXRhLCBTdGFnZUlkIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcblxuY29uc3QgU0FWRV9LRVkgPSAnc2xpcHN0cmVhbV9zY3VscHRvcl9zYXZlX3YxJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgY2xlYXJlZFN0YWdlczogW10sXG4gIGJlc3RDZEJ5U3RhZ2U6IHt9LFxuICBzZWVuQ29uY2VwdHM6IFtdLFxuICB0b3RhbFNjb3JlOiAwLFxufTtcblxuYXN5bmMgZnVuY3Rpb24gaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4gfCBudWxsPihTQVZFX0tFWSwgbnVsbCk7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIC4uLkRFRkFVTFRfU0FWRSxcbiAgICAgIGNsZWFyZWRTdGFnZXM6IFtdLFxuICAgICAgYmVzdENkQnlTdGFnZToge30sXG4gICAgICBzZWVuQ29uY2VwdHM6IFtdLFxuICAgIH07XG4gIH1cbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGNsZWFyZWRTdGFnZXM6IEFycmF5LmlzQXJyYXkocmF3LmNsZWFyZWRTdGFnZXMpID8gKHJhdy5jbGVhcmVkU3RhZ2VzIGFzIFN0YWdlSWRbXSkgOiBbXSxcbiAgICBiZXN0Q2RCeVN0YWdlOiByYXcuYmVzdENkQnlTdGFnZSAmJiB0eXBlb2YgcmF3LmJlc3RDZEJ5U3RhZ2UgPT09ICdvYmplY3QnID8geyAuLi5yYXcuYmVzdENkQnlTdGFnZSB9IDoge30sXG4gICAgc2VlbkNvbmNlcHRzOiBBcnJheS5pc0FycmF5KHJhdy5zZWVuQ29uY2VwdHMpID8gcmF3LnNlZW5Db25jZXB0cyA6IFtdLFxuICAgIHRvdGFsU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcudG90YWxTY29yZSkgPyAocmF3LnRvdGFsU2NvcmUgYXMgbnVtYmVyKSA6IDAsXG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIEVuc3VyZSBvZmZsaW5lIE9GTCBmb250cyBhcmUgbG9hZGVkIGJlZm9yZSBkcmF3aW5nIGNhbnZhcyB0ZXh0XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9XG5cbiAgY29uc3Qgc2F2ZURhdGEgPSBhd2FpdCBoeWRyYXRlU2F2ZSgpO1xuXG4gIC8vIEF1ZGlvIG1hbmFnZXIgdmlhIEBwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8gKHVubG9ja3Mgb24gZmlyc3QgdXNlciBnZXN0dXJlKVxuICBjb25zdCBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgc2Z4Vm9sdW1lOiAwLjY4LFxuICAgIG11dGVTdG9yYWdlS2V5OiAnc2xpcHN0cmVhbV9tdXRlZCcsXG4gICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA3MCxcbiAgfSk7XG5cbiAgbGV0IGF1ZGlvTG9hZGVkID0gZmFsc2U7XG4gIGxldCBhdWRpb1N0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdCBlbnN1cmVBdWRpb1JlYWR5ID0gKCkgPT4ge1xuICAgIGF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghYXVkaW9Mb2FkZWQpIHtcbiAgICAgIGF1ZGlvTG9hZGVkID0gdHJ1ZTtcbiAgICAgIHZvaWQgYXVkaW9cbiAgICAgICAgLmxvYWQoe1xuICAgICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby93aW5kX3R1bm5lbF9iZ20ubXAzJyxcbiAgICAgICAgICBsYW1pbmFyOiAnYXNzZXRzL2F1ZGlvL2xhbWluYXJfY2hpbWUud2F2JyxcbiAgICAgICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby91aV9jbGljay53YXYnLFxuICAgICAgICAgIHN0YWxsOiAnYXNzZXRzL2F1ZGlvL3N0YWxsX3dob29zaC53YXYnLFxuICAgICAgICAgIGd1c3Q6ICdhc3NldHMvYXVkaW8vZ3VzdF93YXJuaW5nLndhdicsXG4gICAgICAgICAgY2xlYXI6ICdhc3NldHMvYXVkaW8vc3RhZ2VfY2xlYXIud2F2JyxcbiAgICAgICAgfSlcbiAgICAgICAgLnRoZW4oKCkgPT4ge1xuICAgICAgICAgIGlmICghYXVkaW9TdGFydGVkKSB7XG4gICAgICAgICAgICBhdWRpb1N0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICAgICAgYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICghYXVkaW9TdGFydGVkKSB7XG4gICAgICBhdWRpb1N0YXJ0ZWQgPSB0cnVlO1xuICAgICAgYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBzY2VuZSA9IG5ldyBUdW5uZWxTY2VuZSgpO1xuICBsZXQgaHVkITogSHVkQ29udHJvbGxlcjtcblxuICBjb25zdCBzdGFydFN0YWdlRmxvdyA9IChzdGFnZUlkOiBTdGFnZUlkKSA9PiB7XG4gICAgZW5zdXJlQXVkaW9SZWFkeSgpO1xuICAgIGNvbnN0IGNoID0gQ0hBTExFTkdFUy5maW5kKChjKSA9PiBjLmlkID09PSBzdGFnZUlkKSA/PyBDSEFMTEVOR0VTWzBdO1xuICAgIGNvbnN0IHVuc2VlbkNvbmNlcHRzID0gY2guaW50cm9Db25jZXB0SWRzLmZpbHRlcigoaWQpID0+ICFzYXZlRGF0YS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoaWQpKTtcblxuICAgIHNjZW5lLnN0YXJ0U3RhZ2Uoc3RhZ2VJZCwgdW5zZWVuQ29uY2VwdHMubGVuZ3RoID4gMCk7XG4gICAgaHVkLnNob3dQbGF5aW5nKGNoLCBzY2VuZS5hb2FEZWcsIHNjZW5lLmFpcnNwZWVkTXMpO1xuXG4gICAgaWYgKHVuc2VlbkNvbmNlcHRzLmxlbmd0aCA+IDApIHtcbiAgICAgIGh1ZC5zaG93Q29uY2VwdHModW5zZWVuQ29uY2VwdHMpO1xuICAgICAgZm9yIChjb25zdCBjaWQgb2YgdW5zZWVuQ29uY2VwdHMpIHtcbiAgICAgICAgaWYgKCFzYXZlRGF0YS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoY2lkKSkge1xuICAgICAgICAgIHNhdmVEYXRhLnNlZW5Db25jZXB0cy5wdXNoKGNpZCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBzYXZlRGF0YSk7XG4gICAgfVxuICB9O1xuXG4gIGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHtcbiAgICBvblN0YXJ0R2FtZTogKHN0YWdlSWQpID0+IHtcbiAgICAgIHN0YXJ0U3RhZ2VGbG93KHN0YWdlSWQpO1xuICAgIH0sXG4gICAgb25SZXNldFNoYXBlOiAoKSA9PiB7XG4gICAgICBzY2VuZS5yZXNldEN1cnJlbnRTaGFwZSgpO1xuICAgIH0sXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICBlbnN1cmVBdWRpb1JlYWR5KCk7XG4gICAgICByZXR1cm4gYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIH0sXG4gICAgb25Bb0FDaGFuZ2U6IChkZWcpID0+IHtcbiAgICAgIGVuc3VyZUF1ZGlvUmVhZHkoKTtcbiAgICAgIHNjZW5lLnNldEFvQShkZWcpO1xuICAgIH0sXG4gICAgb25TcGVlZENoYW5nZTogKHNwZWVkTXMpID0+IHtcbiAgICAgIGVuc3VyZUF1ZGlvUmVhZHkoKTtcbiAgICAgIHNjZW5lLnNldEFpcnNwZWVkKHNwZWVkTXMpO1xuICAgIH0sXG4gICAgb25Db25jZXB0Q2xvc2VkOiAoKSA9PiB7XG4gICAgICBzY2VuZS5zZXRNb2RhbFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBvbkdsb3NzYXJ5VG9nZ2xlOiAob3BlbikgPT4ge1xuICAgICAgc2NlbmUuc2V0TW9kYWxQYXVzZWQob3Blbik7XG4gICAgfSxcbiAgICBvblNob3dUaXRsZTogKCkgPT4ge1xuICAgICAgc2NlbmUuc2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gICAgICBzY2VuZS5sb2FkU3RhZ2VDb25maWcoJ3RlYXJkcm9wJywgdHJ1ZSk7XG4gICAgICBodWQuc2hvd1RpdGxlKHNhdmVEYXRhKTtcbiAgICB9LFxuICAgIG9uTmV4dFN0YWdlOiAoKSA9PiB7XG4gICAgICBpZiAoc2NlbmUuc2NyZWVuTW9kZSA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICBzdGFydFN0YWdlRmxvdyhzY2VuZS5jaGFsbGVuZ2UuaWQpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBuZXh0SWR4ID0gc2NlbmUuY2hhbGxlbmdlLmluZGV4ICsgMTtcbiAgICAgIGlmIChuZXh0SWR4IDwgQ0hBTExFTkdFUy5sZW5ndGgpIHtcbiAgICAgICAgc3RhcnRTdGFnZUZsb3coQ0hBTExFTkdFU1tuZXh0SWR4XS5pZCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzY2VuZS5zY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgICAgICAgc2NlbmUubG9hZFN0YWdlQ29uZmlnKCd0ZWFyZHJvcCcsIHRydWUpO1xuICAgICAgICBodWQuc2hvd1RpdGxlKHNhdmVEYXRhKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIG9uUmV0cnlTdGFnZTogKCkgPT4ge1xuICAgICAgc3RhcnRTdGFnZUZsb3coc2NlbmUuY2hhbGxlbmdlLmlkKTtcbiAgICB9LFxuICAgIG9uVHV0b3JpYWxTa2lwOiAoKSA9PiB7XG4gICAgICBzY2VuZS5za2lwVHV0b3JpYWwoKTtcbiAgICB9LFxuICAgIG9uVWlDbGljazogKCkgPT4ge1xuICAgICAgZW5zdXJlQXVkaW9SZWFkeSgpO1xuICAgICAgYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICB9LFxuICB9KTtcblxuICBodWQuc2V0TXV0ZVZpc3VhbChhdWRpby5pc011dGVkKCkpO1xuXG4gIHNjZW5lLnNldEhvb2tzKFxuICAgIHtcbiAgICAgIG9uRmlyc3RHZXN0dXJlOiBlbnN1cmVBdWRpb1JlYWR5LFxuICAgICAgb25MYW1pbmFyQ2hpbWU6ICgpID0+IGF1ZGlvLnBsYXlTZngoJ2xhbWluYXInLCB7IHZvbHVtZTogMC43MiB9KSxcbiAgICAgIG9uU3RhbGxXaG9vc2g6ICgpID0+IGF1ZGlvLnBsYXlTZngoJ3N0YWxsJywgeyB2b2x1bWU6IDAuNjUgfSksXG4gICAgICBvbkd1c3RXYXJuaW5nOiAoKSA9PiBhdWRpby5wbGF5U2Z4KCdndXN0JywgeyB2b2x1bWU6IDAuNTUgfSksXG4gICAgICBvblN0YWdlQ2xlYXI6ICgpID0+IGF1ZGlvLnBsYXlTZngoJ2NsZWFyJywgeyB2b2x1bWU6IDAuNzggfSksXG4gICAgICBvblVpQ2xpY2s6ICgpID0+IGF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNSB9KSxcbiAgICB9LFxuICAgIHtcbiAgICAgIG9uU2NlbmVSZWFkeTogKCkgPT4ge1xuICAgICAgICBodWQuc2V0UmVhZHkoc2F2ZURhdGEpO1xuICAgICAgfSxcbiAgICAgIG9uVGVsZW1ldHJ5OiAoY2hhbGxlbmdlLCBtZXRyaWNzLCB0aW1lUmVtYWluaW5nLCBhb2FEZWcsIGd1c3REZWcsIHNwZWVkTXMsIGhvbGRQcm9ncmVzcykgPT4ge1xuICAgICAgICBodWQudXBkYXRlVGVsZW1ldHJ5KGNoYWxsZW5nZSwgbWV0cmljcywgdGltZVJlbWFpbmluZywgYW9hRGVnLCBndXN0RGVnLCBzcGVlZE1zLCBob2xkUHJvZ3Jlc3MpO1xuICAgICAgfSxcbiAgICAgIG9uVHV0b3JpYWxTdGVwOiAoc3RlcEluZGV4KSA9PiB7XG4gICAgICAgIGh1ZC51cGRhdGVUdXRvcmlhbChzdGVwSW5kZXgpO1xuICAgICAgfSxcbiAgICAgIG9uU3RhZ2VFbmQ6ICh3b24sIGNoYWxsZW5nZSwgbWV0cmljcywgdGltZVJlbWFpbmluZywgc2NvcmVFYXJuZWQpID0+IHtcbiAgICAgICAgaWYgKHdvbikge1xuICAgICAgICAgIGlmICghc2F2ZURhdGEuY2xlYXJlZFN0YWdlcy5pbmNsdWRlcyhjaGFsbGVuZ2UuaWQpKSB7XG4gICAgICAgICAgICBzYXZlRGF0YS5jbGVhcmVkU3RhZ2VzLnB1c2goY2hhbGxlbmdlLmlkKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgY29uc3QgcHJldkJlc3QgPSBzYXZlRGF0YS5iZXN0Q2RCeVN0YWdlW2NoYWxsZW5nZS5pZF07XG4gICAgICAgICAgaWYgKHByZXZCZXN0ID09PSB1bmRlZmluZWQgfHwgbWV0cmljcy5jZCA8IHByZXZCZXN0KSB7XG4gICAgICAgICAgICBzYXZlRGF0YS5iZXN0Q2RCeVN0YWdlW2NoYWxsZW5nZS5pZF0gPSBOdW1iZXIobWV0cmljcy5jZC50b0ZpeGVkKDMpKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgc2F2ZURhdGEudG90YWxTY29yZSA9IE1hdGgubWF4KHNhdmVEYXRhLnRvdGFsU2NvcmUsIHNjZW5lLnNjb3JlKTtcbiAgICAgICAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgc2F2ZURhdGEpO1xuICAgICAgICB9XG4gICAgICAgIGh1ZC5zaG93UmVzdWx0KHdvbiwgY2hhbGxlbmdlLCBtZXRyaWNzLCB0aW1lUmVtYWluaW5nLCBzY29yZUVhcm5lZCk7XG4gICAgICB9LFxuICAgIH1cbiAgKTtcblxuICBjb25zdCBwaGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzEwMjQnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBwaGFzZXJHYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+ICh7XG4gICAgICBbU0FWRV9LRVldOiB7XG4gICAgICAgIC4uLnNhdmVEYXRhLFxuICAgICAgICB0b3RhbFNjb3JlOiBNYXRoLm1heChzYXZlRGF0YS50b3RhbFNjb3JlLCBzY2VuZS5zY29yZSksXG4gICAgICB9LFxuICAgIH0pLFxuICAgIHsgaW50ZXJ2YWxNczogMTUwMDAgfVxuICApO1xuXG4gIC8vIFJlZ2lzdGVyIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGRlYnVnZ2luZ1xuICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc2NyZWVuOiBzY2VuZS5zY3JlZW5Nb2RlLFxuICAgICAgICBzdGFnZUlkOiBzY2VuZS5jaGFsbGVuZ2UuaWQsXG4gICAgICAgIHNjb3JlOiBzY2VuZS5zY29yZSxcbiAgICAgICAgbGl2ZXM6IHNjZW5lLmxpdmVzLFxuICAgICAgICB0aW1lUmVtYWluaW5nOiBOdW1iZXIoc2NlbmUudGltZVJlbWFpbmluZy50b0ZpeGVkKDIpKSxcbiAgICAgICAgYW9hRGVnOiBOdW1iZXIoc2NlbmUuYW9hRGVnLnRvRml4ZWQoMikpLFxuICAgICAgICBndXN0RGVnOiBOdW1iZXIoc2NlbmUuZ3VzdERlZy50b0ZpeGVkKDIpKSxcbiAgICAgICAgaG9sZFByb2dyZXNzOiBOdW1iZXIoc2NlbmUuaG9sZFByb2dyZXNzLnRvRml4ZWQoMykpLFxuICAgICAgICBtZXRyaWNzOiB7IC4uLnNjZW5lLm1ldHJpY3MgfSxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgeDogc2NlbmUuY29udHJvbFBvaW50c1swXT8ueCA/PyAwLFxuICAgICAgICAgIHk6IHNjZW5lLmNvbnRyb2xQb2ludHNbMF0/LnkgPz8gMCxcbiAgICAgICAgICBjb250cm9sUG9pbnRzQ291bnQ6IHNjZW5lLmNvbnRyb2xQb2ludHMubGVuZ3RoLFxuICAgICAgICB9LFxuICAgICAgfTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzY2VuZS5zZXRTaW1QYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzY2VuZS5zZXRTaW1QYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgc3RhcnRTdGFnZShzdGFnZUlkOiBTdGFnZUlkKSB7XG4gICAgICBzdGFydFN0YWdlRmxvdyhzdGFnZUlkKTtcbiAgICB9LFxuICAgIGFwcGx5T3B0aW1hbFNoYXBlKCkge1xuICAgICAgc2NlbmUuYXBwbHlPcHRpbWFsU2hhcGUoKTtcbiAgICB9LFxuICAgIHNldEFvQShkZWc6IG51bWJlcikge1xuICAgICAgc2NlbmUuc2V0QW9BKGRlZyk7XG4gICAgfSxcbiAgICBkaXNtaXNzTW9kYWwoKSB7XG4gICAgICBodWQuZGlzbWlzc0FueU1vZGFsKCk7XG4gICAgfSxcbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IENoYWxsZW5nZUNvbmZpZywgQ29uY2VwdENhcmQsIFBvaW50MkQsIFR1dG9yaWFsU3RlcCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfQ0FSRFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRDYXJkPiA9IHtcbiAgbGFtaW5hcl90dXJidWxlbnQ6IHtcbiAgICBpZDogJ2xhbWluYXJfdHVyYnVsZW50JyxcbiAgICBraWNrZXI6ICdDT05DRVBUIDEgXHUwMEI3IEZMVUlEIEZMT1cnLFxuICAgIHRpdGxlOiAnTGFtaW5hciB2cy4gVHVyYnVsZW50IEZsb3cnLFxuICAgIGJvZHk6ICdXaGVuIGFpciBnbGlkZXMgb3ZlciBhbiBvYmplY3QgaW4gc21vb3RoLCBwYXJhbGxlbCBsYXllcnMsIGVuZ2luZWVycyBjYWxsIGl0IExhbWluYXIgRmxvdyAoZ2xvd2luZyBjeWFuKS4gV2hlbiBhaXIgaGl0cyBhIGZsYXQgZmFjZSBvciBzaGFycCBkcm9wLW9mZiwgaXQgYnJlYWtzIGF3YXkgaW50byBzd2lybGluZyBsb29wcyBjYWxsZWQgVHVyYnVsZW50IFdha2UgRWRkaWVzIChnbG93aW5nIGNyaW1zb24pIHRoYXQgcHVsbCB0aGUgb2JqZWN0IGJhY2t3YXJkLicsXG4gICAgdGlwOiAnRHJhZyB0aGUgZ2xvd2luZyBjb250cm9sIHBvaW50cyB0byByb3VuZCB0aGUgZnJvbnQgbm9zZSBhbmQgc3RyZXRjaCB0aGUgcmVhciB0YWlsIGludG8gYSBzbW9vdGggdGVhcmRyb3AuIFdhdGNoIGNyaW1zb24gZWRkaWVzIHZhbmlzaCBpbnRvIGNhbG0gY3lhbiBzdHJlYW1zIScsXG4gICAgcmVhbFdvcmxkOiAnRG9scGhpbnMsIHJhaW4gZHJvcHMsIGFuZCBoaWdoLXNwZWVkIGJ1bGxldCB0cmFpbnMgYWxsIHVzZSB0YXBlcmVkIHRlYXJkcm9wIHByb2ZpbGVzIHNvIGFpciBvciB3YXRlciBjbG9zZXMgc21vb3RobHkgYmVoaW5kIHRoZW0gd2l0aG91dCB3YXN0aW5nIGVuZXJneS4nLFxuICAgIGJ1dHRvbkxhYmVsOiAnU2N1bHB0IHRoZSBIdWxsJyxcbiAgfSxcbiAgd2FrZV9ndXN0czoge1xuICAgIGlkOiAnd2FrZV9ndXN0cycsXG4gICAga2lja2VyOiAnQ09OQ0VQVCAyIFx1MDBCNyBTVFJFQU1MSU5JTkcgJiBHVVNUUycsXG4gICAgdGl0bGU6ICdXYWtlIEVkZGllcyAmIENyb3NzLVdpbmQgR3VzdHMnLFxuICAgIGJvZHk6ICdBbiBhZXJvIGJpa2UgaGVsbWV0IG11c3QgZml0IHNhZmVseSBvdmVyIGEgcmlkZXJcdTIwMTlzIGhlYWQgKHRoZSBkYXNoZWQgaW5uZXIgY2xlYXJhbmNlIHpvbmUpIHdoaWxlIHRhcGVyaW5nIHNtb290aGx5IGF0IHRoZSBiYWNrLiBTdWRkZW5seSBzaGlmdGluZyBzaWRlIGJyZWV6ZXMgdGlsdCB0aGUgaW5jb21pbmcgYWlyZmxvdywgdGVzdGluZyB3aGV0aGVyIHlvdXIgc2hhcGUgc3RheXMgY2FsbSBvciBicmVha3MgaW50byB0dXJidWxlbnQgZWRkaWVzLicsXG4gICAgdGlwOiAnS2VlcCB0aGUgb3V0ZXIgc2hlbGwgc21vb3RoIGFib3ZlIHRoZSByaWRlclx1MjAxOXMgaGVhZCBhbmQgcHVsbCB0aGUgcmVhciB0YWlsIGJhY2sgaW50byBhIGNsZWFuIHRhcGVyIHNvIGNyb3NzLXdpbmQgZ3VzdHMgZG9uXHUyMDE5dCB0cmlnZ2VyIGhpZ2ggZHJhZy4nLFxuICAgIHJlYWxXb3JsZDogJ09seW1waWMgdGltZS10cmlhbCBjeWNsaXN0cyBzYXZlIG92ZXIgMjAgd2F0dHMgb2YgcGVkYWxpbmcgcG93ZXIganVzdCBieSByZXBsYWNpbmcgYSByb3VuZCBoZWxtZXQgd2l0aCBhIHdpbmQtdHVubmVsLXNjdWxwdGVkIGFlcm8gc2hlbGwuJyxcbiAgICBidXR0b25MYWJlbDogJ1Rlc3QgdGhlIEhlbG1ldCcsXG4gIH0sXG4gIGJlcm5vdWxsaV9saWZ0OiB7XG4gICAgaWQ6ICdiZXJub3VsbGlfbGlmdCcsXG4gICAga2lja2VyOiAnQ09OQ0VQVCAzIFx1MDBCNyBCRVJOT1VMTEkgJiBXSU5HIFNUQUxMJyxcbiAgICB0aXRsZTogJ0Jlcm5vdWxsaVx1MjAxOXMgUHJpbmNpcGxlLCBMaWZ0ICYgV2luZyBTdGFsbCcsXG4gICAgYm9keTogJ0N1cnZlIHRoZSB0b3Agb2YgYSB3aW5nIG1vcmUgdGhhbiB0aGUgYm90dG9tIChjYW1iZXIpIGFuZCB0aWx0IGl0IHNsaWdodGx5IHVwd2FyZCAoQW5nbGUgb2YgQXR0YWNrKS4gQWlyIHNwZWVkcyB1cCBvdmVyIHRoZSBjdXJ2ZWQgdG9wLCBsb3dlcmluZyBhaXIgcHJlc3N1cmUgYWJvdmUgdGhlIHdpbmcgXHUyMDE0IEJlcm5vdWxsaVx1MjAxOXMgUHJpbmNpcGxlISBIaWdoZXIgcHJlc3N1cmUgdW5kZXJuZWF0aCBwdXNoZXMgdGhlIHdpbmcgdXB3YXJkIGFzIExpZnQuJyxcbiAgICB0aXA6ICdVc2UgdGhlIEFuZ2xlIG9mIEF0dGFjayBzbGlkZXIgdG8gY2xpbWIsIGJ1dCB3YXRjaCBvdXQ6IHRpbHRpbmcgdG9vIHN0ZWVwbHkgKHBhc3QgfjE1XHUwMEIwKSBjYXVzZXMgdGhlIGJvdW5kYXJ5IGxheWVyIHRvIHNlcGFyYXRlIFx1MjAxNCBhIHN1ZGRlbiBXaW5nIFN0YWxsIHdoZXJlIGxpZnQgY29sbGFwc2VzIGFuZCBjcmltc29uIGVkZGllcyBlcnVwdCEnLFxuICAgIHJlYWxXb3JsZDogJ0FpcmNyYWZ0IHBpbG90cyBtb25pdG9yIEFuZ2xlIG9mIEF0dGFjayBhbmQgUmV5bm9sZHMgTnVtYmVyICh3aGljaCB0cmFja3MgYWlyc3BlZWQgdnMuIGFpciBzdGlja2luZXNzKSBkdXJpbmcgdGFrZW9mZiBhbmQgc3RlZXAgY2xpbWJzIHNvIHdpbmdzIHN0YXkgc2FmZWx5IGJlbG93IHN0YWxsIGV2ZW4gaW4gZ3VzdHMuJyxcbiAgICBidXR0b25MYWJlbDogJ0xhdW5jaCBXaW5nIFRlc3QnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX0VOVFJJRVM6IEFycmF5PHsgdGVybTogc3RyaW5nOyBkZXNjOiBzdHJpbmcgfT4gPSBbXG4gIHtcbiAgICB0ZXJtOiAnTGFtaW5hciBGbG93IChDeWFuIFN0cmVhbXMpJyxcbiAgICBkZXNjOiAnU21vb3RoLCBvcmRlcmx5IGxheWVycyBvZiBhaXIgZ2xpZGluZyBnZW50bHkgYWxvbmcgYSBzdXJmYWNlIHdpdGggbWluaW1hbCBmcmljdGlvbiBhbmQgbm8gc3dpcmxpbmcgd2FrZS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1R1cmJ1bGVudCBXYWtlICYgRWRkaWVzIChDcmltc29uIFN3aXJscyknLFxuICAgIGRlc2M6ICdDaGFvdGljLCBzcGlubmluZyBwb2NrZXRzIG9mIGFpciB0aGF0IGJyZWFrIGF3YXkgYmVoaW5kIGJsdW50IHNoYXBlcyBvciBzdGVlcCBhbmdsZXMsIGNyZWF0aW5nIGEgbG93LXByZXNzdXJlIHN1Y3Rpb24gem9uZSB0aGF0IHNsb3dzIHlvdSBkb3duLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRHJhZyBDb2VmZmljaWVudCAoQ2QpJyxcbiAgICBkZXNjOiAnQSBzaW5nbGUgc2NvcmUgbWVhc3VyaW5nIGhvdyBzbGlwcGVyeSBhIHNoYXBlIGlzIGluIGFpci4gQSBmbGF0IHBsYXRlIHNjb3JlcyB+MS4yMDsgYSBtb2Rlcm4gcmFjZSBjYXIgfjAuMzA7IGEgcHVyZSB0ZWFyZHJvcCBvciB3aW5nIGNhbiBkcm9wIGJlbG93IDAuMTAhJyxcbiAgfSxcbiAge1xuICAgIHRlcm06IFwiQmVybm91bGxpJ3MgUHJpbmNpcGxlICYgTGlmdCAoQ2wpXCIsXG4gICAgZGVzYzogJ0Zhc3Rlci1tb3ZpbmcgZmx1aWQgaGFzIGxvd2VyIHByZXNzdXJlLiBBIGNhbWJlcmVkIHdpbmcgc3BlZWRzIHVwIGFpciBvdmVyIGl0cyB0b3Agc3VyZmFjZSwgY3JlYXRpbmcgbG93ZXIgcHJlc3N1cmUgYWJvdmUgYW5kIGhpZ2hlciBwcmVzc3VyZSBiZWxvdyBcdTIwMTQgbGlmdGluZyB0aGUgcGxhbmUhJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdBbmdsZSBvZiBBdHRhY2sgKEFvQSkgJiBXaW5nIFN0YWxsJyxcbiAgICBkZXNjOiAnVGhlIHRpbHQgYmV0d2VlbiBhIHdpbmcgYW5kIHRoZSBpbmNvbWluZyB3aW5kLiBNb3JlIHRpbHQgY3JlYXRlcyBtb3JlIGxpZnQgdXAgdG8gdGhlIFN0YWxsIEFuZ2xlICh+MTVcdTAwQjBcdTIwMTMxN1x1MDBCMCksIGJleW9uZCB3aGljaCBhaXIgc2VwYXJhdGVzIGZyb20gdGhlIHRvcCBhbmQgbGlmdCBzdWRkZW5seSBkcm9wcy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1JleW5vbGRzIE51bWJlciAoUmUpJyxcbiAgICBkZXNjOiAnQ29tcGFyZXMgaG93IHN0cm9uZ2x5IGFpciB3YW50cyB0byBrZWVwIG1vdmluZyAoaW5lcnRpYSkgdmVyc3VzIGhvdyBzdGlja3kgaXQgaXMgKHZpc2Nvc2l0eSkuIEhpZ2hlciBhaXJzcGVlZCByYWlzZXMgUmUsIG1ha2luZyBib3VuZGFyeSBsYXllcnMgdGhpbm5lciBhbmQgc2hhcnBlci4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIHRhZzogJ1RVVE9SSUFMIDEgLyAzIFx1MDBCNyBEUkFHIEhBTkRMRVMnLFxuICAgIHRleHQ6ICdTZWUgdGhlIGNyaW1zb24gc3dpcmxpbmcgd2FrZT8gRHJhZyB0aGUgZ2xvd2luZyBjeWFuIGhhbmRsZXMgdG8gcm91bmQgdGhlIG5vc2UgYW5kIHRhcGVyIHRoZSB0YWlsIHRvd2FyZCB0aGUgZGFzaGVkIHRlYXJkcm9wIGd1aWRlLicsXG4gIH0sXG4gIHtcbiAgICB0YWc6ICdUVVRPUklBTCAyIC8gMyBcdTAwQjcgV0FUQ0ggRFJBRyBEUk9QJyxcbiAgICB0ZXh0OiAnR3JlYXQhIEtlZXAgc21vb3RoaW5nIHRoZSBjdXJ2ZSB1bnRpbCBEcmFnIChDZCkgZHJvcHMgdG8gMC4xNCBvciBsb3dlciBhbmQgdGhlIHNtb2tlIHR1cm5zIHNtb290aCBlbGVjdHJpYyBjeWFuLicsXG4gIH0sXG4gIHtcbiAgICB0YWc6ICdUVVRPUklBTCAzIC8gMyBcdTAwQjcgTEFNSU5BUiBMT0NLLUlOJyxcbiAgICB0ZXh0OiAnU21vb3RoIGN5YW4gbGFtaW5hciBmbG93IGFjaGlldmVkISBIb2xkIHlvdXIgc3RyZWFtbGluZWQgc2hhcGUgc3RlYWR5IHVudGlsIHRoZSBncmVlbiBMb2NrLUluIGJhciBmaWxscy4nLFxuICB9LFxuXTtcblxuY29uc3QgVEVBUkRST1BfT1BUSU1BTDogUG9pbnQyRFtdID0gW1xuICB7IHg6IC0wLjkyLCB5OiAwLjAgfSxcbiAgeyB4OiAtMC40MiwgeTogLTAuMzQgfSxcbiAgeyB4OiAwLjI1LCB5OiAtMC4yMiB9LFxuICB7IHg6IDAuOTgsIHk6IDAuMCB9LFxuICB7IHg6IDAuMjUsIHk6IDAuMjIgfSxcbiAgeyB4OiAtMC40MiwgeTogMC4zNCB9LFxuXTtcblxuY29uc3QgSEVMTUVUX09QVElNQUw6IFBvaW50MkRbXSA9IFtcbiAgeyB4OiAtMC44NCwgeTogMC4wNiB9LFxuICB7IHg6IC0wLjM0LCB5OiAtMC40MiB9LFxuICB7IHg6IDAuMzQsIHk6IC0wLjMyIH0sXG4gIHsgeDogMS4wMiwgeTogMC4wNiB9LFxuICB7IHg6IDAuMzQsIHk6IDAuMjQgfSxcbiAgeyB4OiAtMC4zOCwgeTogMC4yNiB9LFxuXTtcblxuY29uc3QgV0lOR19PUFRJTUFMOiBQb2ludDJEW10gPSBbXG4gIHsgeDogLTAuOTYsIHk6IDAuMDIgfSxcbiAgeyB4OiAtMC4zOCwgeTogLTAuMjcgfSxcbiAgeyB4OiAwLjMyLCB5OiAtMC4xNyB9LFxuICB7IHg6IDEuMDQsIHk6IDAuMDMgfSxcbiAgeyB4OiAwLjMyLCB5OiAwLjA1IH0sXG4gIHsgeDogLTAuMzgsIHk6IDAuMDkgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDSEFMTEVOR0VTOiBDaGFsbGVuZ2VDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAndGVhcmRyb3AnLFxuICAgIGluZGV4OiAwLFxuICAgIGtpY2tlcjogJ1NUQUdFIDEgT0YgMyBcdTAwQjcgQkFTSUNTJyxcbiAgICB0aXRsZTogJ1RlYXJkcm9wIEh1bGwnLFxuICAgIHNob3J0TmFtZTogJzEuIFRlYXJkcm9wJyxcbiAgICBvYmplY3RpdmVTdW1tYXJ5OiAnTG93ZXIgRHJhZyBDZCBcdTIyNjQgMC4xNCcsXG4gICAgdGltZUxpbWl0U2VjOiA3NSxcbiAgICB0YXJnZXRDZDogMC4xNCxcbiAgICBhbGxvd0FvQTogZmFsc2UsXG4gICAgaW5pdGlhbEFvQTogMCxcbiAgICBhaXJzcGVlZE1zOiAyOCxcbiAgICBlbmFibGVHdXN0czogZmFsc2UsXG4gICAgZ3VzdE1heERlZzogMCxcbiAgICBndXN0SW50ZXJ2YWxTZWM6IDAsXG4gICAgc2hvd0d1aWRlQ3VydmU6IHRydWUsXG4gICAgZ3VpZGVQb2ludHM6IFRFQVJEUk9QX09QVElNQUwsXG4gICAgaW5pdGlhbFBvaW50czogW1xuICAgICAgeyBpZDogJ2xlJywgbGFiZWw6ICdOb3NlJywgeDogLTAuNjgsIHk6IDAuMCwgbWluWDogLTEuMDgsIG1heFg6IC0wLjQ1LCBtaW5ZOiAtMC4yMiwgbWF4WTogMC4yMiB9LFxuICAgICAgeyBpZDogJ3UxJywgbGFiZWw6ICdGcm9udCBUb3AnLCB4OiAtMC40NiwgeTogLTAuNDgsIG1pblg6IC0wLjY1LCBtYXhYOiAtMC4xLCBtaW5ZOiAtMC42MiwgbWF4WTogLTAuMTIgfSxcbiAgICAgIHsgaWQ6ICd1MicsIGxhYmVsOiAnUmVhciBUb3AnLCB4OiAwLjQyLCB5OiAtMC40NiwgbWluWDogMC4wNSwgbWF4WDogMC42OCwgbWluWTogLTAuNjIsIG1heFk6IC0wLjA2IH0sXG4gICAgICB7IGlkOiAndGUnLCBsYWJlbDogJ1RhaWwnLCB4OiAwLjY0LCB5OiAwLjAsIG1pblg6IDAuNDgsIG1heFg6IDEuMTIsIG1pblk6IC0wLjIyLCBtYXhZOiAwLjIyIH0sXG4gICAgICB7IGlkOiAnbDInLCBsYWJlbDogJ1JlYXIgQm90dG9tJywgeDogMC40MiwgeTogMC40NiwgbWluWDogMC4wNSwgbWF4WDogMC42OCwgbWluWTogMC4wNiwgbWF4WTogMC42MiB9LFxuICAgICAgeyBpZDogJ2wxJywgbGFiZWw6ICdGcm9udCBCb3R0b20nLCB4OiAtMC40NiwgeTogMC40OCwgbWluWDogLTAuNjUsIG1heFg6IC0wLjEsIG1pblk6IDAuMTIsIG1heFk6IDAuNjIgfSxcbiAgICBdLFxuICAgIG9wdGltYWxQb2ludHM6IFRFQVJEUk9QX09QVElNQUwsXG4gICAgb3B0aW1hbEFvQTogMCxcbiAgICBpbnRyb0NvbmNlcHRJZHM6IFtdLFxuICAgIHRha2Vhd2F5OiAnQSBnZW50bHkgcm91bmRlZCBub3NlIHBhaXJlZCB3aXRoIGEgbG9uZywgdGFwZXJlZCB0YWlsIGxldHMgYWlyIGNsb3NlIHNtb290aGx5IGJlaGluZCB0aGUgaHVsbCBcdTIwMTQgc2xhc2hpbmcgZHJhZyBieSBvdmVyIDc1JSEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdoZWxtZXQnLFxuICAgIGluZGV4OiAxLFxuICAgIGtpY2tlcjogJ1NUQUdFIDIgT0YgMyBcdTAwQjcgU1RSRUFNTElOSU5HJyxcbiAgICB0aXRsZTogJ0Flcm8gQmlrZSBIZWxtZXQnLFxuICAgIHNob3J0TmFtZTogJzIuIEJpa2UgSGVsbWV0JyxcbiAgICBvYmplY3RpdmVTdW1tYXJ5OiAnQ2QgXHUyMjY0IDAuMTggaW4gQ3Jvc3MtR3VzdHMnLFxuICAgIHRpbWVMaW1pdFNlYzogODAsXG4gICAgdGFyZ2V0Q2Q6IDAuMTgsXG4gICAgYWxsb3dBb0E6IGZhbHNlLFxuICAgIGluaXRpYWxBb0E6IDAsXG4gICAgYWlyc3BlZWRNczogMzQsXG4gICAgZW5hYmxlR3VzdHM6IHRydWUsXG4gICAgZ3VzdE1heERlZzogNS41LFxuICAgIGd1c3RJbnRlcnZhbFNlYzogOS41LFxuICAgIGtlZXBPdXRab25lOiB7XG4gICAgICBjeDogLTAuMTgsXG4gICAgICBjeTogMC4wMixcbiAgICAgIHJ4OiAwLjM0LFxuICAgICAgcnk6IDAuMjUsXG4gICAgICBsYWJlbDogJ1JJREVSIEhFQUQgQ0xFQVJBTkNFJyxcbiAgICB9LFxuICAgIGluaXRpYWxQb2ludHM6IFtcbiAgICAgIHsgaWQ6ICdsZScsIGxhYmVsOiAnVmlzb3InLCB4OiAtMC42NCwgeTogMC4wNiwgbWluWDogLTEuMDQsIG1heFg6IC0wLjU0LCBtaW5ZOiAtMC4xOCwgbWF4WTogMC4yNCB9LFxuICAgICAgeyBpZDogJ3UxJywgbGFiZWw6ICdDcm93bicsIHg6IC0wLjMyLCB5OiAtMC41MiwgbWluWDogLTAuNjIsIG1heFg6IC0wLjA1LCBtaW5ZOiAtMC42NCwgbWF4WTogLTAuMjggfSxcbiAgICAgIHsgaWQ6ICd1MicsIGxhYmVsOiAnUmVhciBTaGVsbCcsIHg6IDAuMzgsIHk6IC0wLjQ4LCBtaW5YOiAwLjA4LCBtYXhYOiAwLjcyLCBtaW5ZOiAtMC42MiwgbWF4WTogLTAuMSB9LFxuICAgICAgeyBpZDogJ3RlJywgbGFiZWw6ICdUYWlsIFRpcCcsIHg6IDAuNjIsIHk6IDAuMDQsIG1pblg6IDAuNDUsIG1heFg6IDEuMTIsIG1pblk6IC0wLjIsIG1heFk6IDAuMjggfSxcbiAgICAgIHsgaWQ6ICdsMicsIGxhYmVsOiAnTmVjayBFZGdlJywgeDogMC4zNCwgeTogMC40MiwgbWluWDogMC4wOCwgbWF4WDogMC43LCBtaW5ZOiAwLjEyLCBtYXhZOiAwLjU2IH0sXG4gICAgICB7IGlkOiAnbDEnLCBsYWJlbDogJ0NoaW4gTGluZScsIHg6IC0wLjM0LCB5OiAwLjQyLCBtaW5YOiAtMC42MiwgbWF4WDogLTAuMDUsIG1pblk6IDAuMjIsIG1heFk6IDAuNTYgfSxcbiAgICBdLFxuICAgIG9wdGltYWxQb2ludHM6IEhFTE1FVF9PUFRJTUFMLFxuICAgIG9wdGltYWxBb0E6IDAsXG4gICAgaW50cm9Db25jZXB0SWRzOiBbJ3dha2VfZ3VzdHMnXSxcbiAgICB0YWtlYXdheTogJ1dyYXBwaW5nIHRoZSByaWRlclx1MjAxOXMgaGVhZCBpbiBhIHRhcGVyZWQgcmVhciBmYWlyaW5nIHNocmlua3MgdGhlIGxvdy1wcmVzc3VyZSB3YWtlIGJlaGluZCB0aGUgaGVsbWV0IGFuZCBzdGF5cyBzdGFibGUgd2hlbiBzaWRlIGJyZWV6ZXMgaGl0LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3dpbmcnLFxuICAgIGluZGV4OiAyLFxuICAgIGtpY2tlcjogJ1NUQUdFIDMgT0YgMyBcdTAwQjcgQkVSTk9VTExJIExJRlQnLFxuICAgIHRpdGxlOiAnQ2xpbWIgQWVyb2ZvaWwgV2luZycsXG4gICAgc2hvcnROYW1lOiAnMy4gV2luZyBDbGltYicsXG4gICAgb2JqZWN0aXZlU3VtbWFyeTogJ0wvRCBcdTIyNjUgMTEgXHUwMEI3IExpZnQgXHUyMjY1IDAuODAgXHUwMEI3IE5vIFN0YWxsJyxcbiAgICB0aW1lTGltaXRTZWM6IDkwLFxuICAgIHRhcmdldENkOiAwLjEyLFxuICAgIHRhcmdldExpZnQ6IDAuODAsXG4gICAgdGFyZ2V0TEQ6IDExLjAsXG4gICAgcmVxdWlyZU5vU3RhbGw6IHRydWUsXG4gICAgYWxsb3dBb0E6IHRydWUsXG4gICAgaW5pdGlhbEFvQTogMTcuNSxcbiAgICBhaXJzcGVlZE1zOiA0NixcbiAgICBlbmFibGVHdXN0czogdHJ1ZSxcbiAgICBndXN0TWF4RGVnOiA0LjUsXG4gICAgZ3VzdEludGVydmFsU2VjOiAxMC41LFxuICAgIGluaXRpYWxQb2ludHM6IFtcbiAgICAgIHsgaWQ6ICdsZScsIGxhYmVsOiAnTGVhZGluZyBFZGdlJywgeDogLTAuODIsIHk6IDAuMCwgbWluWDogLTEuMSwgbWF4WDogLTAuNSwgbWluWTogLTAuMiwgbWF4WTogMC4yIH0sXG4gICAgICB7IGlkOiAndTEnLCBsYWJlbDogJ1VwcGVyIEZyb250JywgeDogLTAuMzUsIHk6IC0wLjQ0LCBtaW5YOiAtMC42NSwgbWF4WDogLTAuMDgsIG1pblk6IC0wLjU4LCBtYXhZOiAtMC4wOCB9LFxuICAgICAgeyBpZDogJ3UyJywgbGFiZWw6ICdVcHBlciBSZWFyJywgeDogMC4zNSwgeTogLTAuNDAsIG1pblg6IDAuMDYsIG1heFg6IDAuNzIsIG1pblk6IC0wLjU2LCBtYXhZOiAtMC4wNCB9LFxuICAgICAgeyBpZDogJ3RlJywgbGFiZWw6ICdUcmFpbGluZyBFZGdlJywgeDogMC43NiwgeTogMC4wMiwgbWluWDogMC41MiwgbWF4WDogMS4xMiwgbWluWTogLTAuMiwgbWF4WTogMC4yMiB9LFxuICAgICAgeyBpZDogJ2wyJywgbGFiZWw6ICdMb3dlciBSZWFyJywgeDogMC4zNSwgeTogMC4zNiwgbWluWDogMC4wNiwgbWF4WDogMC43MiwgbWluWTogLTAuMDQsIG1heFk6IDAuNSB9LFxuICAgICAgeyBpZDogJ2wxJywgbGFiZWw6ICdMb3dlciBGcm9udCcsIHg6IC0wLjM1LCB5OiAwLjM4LCBtaW5YOiAtMC42NSwgbWF4WDogLTAuMDgsIG1pblk6IC0wLjAyLCBtYXhZOiAwLjUgfSxcbiAgICBdLFxuICAgIG9wdGltYWxQb2ludHM6IFdJTkdfT1BUSU1BTCxcbiAgICBvcHRpbWFsQW9BOiA3LjUsXG4gICAgaW50cm9Db25jZXB0SWRzOiBbJ2Jlcm5vdWxsaV9saWZ0J10sXG4gICAgdGFrZWF3YXk6ICdDYW1iZXJlZCB3aW5ncyBnZW5lcmF0ZSBzdHJvbmcgQmVybm91bGxpIGxpZnQgZXZlbiBhdCBtb2Rlc3QgYW5nbGVzICg2XHUwMEIwXHUyMDEzMTBcdTAwQjApLCBnaXZpbmcgYSBodWdlIExpZnQtdG8tRHJhZyByYXRpbyB3aXRoIHNhZmV0eSBtYXJnaW4gYWdhaW5zdCB3aW5kIGd1c3RzIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NhbmRib3gnLFxuICAgIGluZGV4OiAzLFxuICAgIGtpY2tlcjogJ0ZSRUUgV0lORCBUVU5ORUwgTEFCJyxcbiAgICB0aXRsZTogJ09wZW4gQWVybyBTYW5kYm94JyxcbiAgICBzaG9ydE5hbWU6ICdGcmVlIExhYicsXG4gICAgb2JqZWN0aXZlU3VtbWFyeTogJ0V4cGVyaW1lbnQgRnJlZWx5IHdpdGggU2hhcGUsIEFvQSAmIFNwZWVkJyxcbiAgICB0aW1lTGltaXRTZWM6IDAsXG4gICAgdGFyZ2V0Q2Q6IDAuMTIsXG4gICAgdGFyZ2V0TGlmdDogMC43NSxcbiAgICB0YXJnZXRMRDogMTIuMCxcbiAgICBhbGxvd0FvQTogdHJ1ZSxcbiAgICBpbml0aWFsQW9BOiA2LjAsXG4gICAgYWlyc3BlZWRNczogMzYsXG4gICAgYWxsb3dTcGVlZENvbnRyb2w6IHRydWUsXG4gICAgZW5hYmxlR3VzdHM6IGZhbHNlLFxuICAgIGd1c3RNYXhEZWc6IDQuMCxcbiAgICBndXN0SW50ZXJ2YWxTZWM6IDEyLFxuICAgIGluaXRpYWxQb2ludHM6IFdJTkdfT1BUSU1BTC5tYXAoKHB0LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJhc2UgPSBbXG4gICAgICAgIHsgaWQ6ICdsZScsIGxhYmVsOiAnTGVhZGluZyBFZGdlJywgbWluWDogLTEuMSwgbWF4WDogLTAuNDUsIG1pblk6IC0wLjIyLCBtYXhZOiAwLjIyIH0sXG4gICAgICAgIHsgaWQ6ICd1MScsIGxhYmVsOiAnVXBwZXIgRnJvbnQnLCBtaW5YOiAtMC42NSwgbWF4WDogLTAuMDYsIG1pblk6IC0wLjYyLCBtYXhZOiAtMC4wNiB9LFxuICAgICAgICB7IGlkOiAndTInLCBsYWJlbDogJ1VwcGVyIFJlYXInLCBtaW5YOiAwLjA2LCBtYXhYOiAwLjcyLCBtaW5ZOiAtMC42MiwgbWF4WTogLTAuMDQgfSxcbiAgICAgICAgeyBpZDogJ3RlJywgbGFiZWw6ICdUcmFpbGluZyBFZGdlJywgbWluWDogMC40OCwgbWF4WDogMS4xMiwgbWluWTogLTAuMjIsIG1heFk6IDAuMjIgfSxcbiAgICAgICAgeyBpZDogJ2wyJywgbGFiZWw6ICdMb3dlciBSZWFyJywgbWluWDogMC4wNiwgbWF4WDogMC43MiwgbWluWTogLTAuMDQsIG1heFk6IDAuNjIgfSxcbiAgICAgICAgeyBpZDogJ2wxJywgbGFiZWw6ICdMb3dlciBGcm9udCcsIG1pblg6IC0wLjY1LCBtYXhYOiAtMC4wNiwgbWluWTogLTAuMDIsIG1heFk6IDAuNjIgfSxcbiAgICAgIF1baWR4XTtcbiAgICAgIHJldHVybiB7IC4uLmJhc2UsIHg6IHB0LngsIHk6IHB0LnkgfTtcbiAgICB9KSxcbiAgICBvcHRpbWFsUG9pbnRzOiBXSU5HX09QVElNQUwsXG4gICAgb3B0aW1hbEFvQTogNy41LFxuICAgIGludHJvQ29uY2VwdElkczogW10sXG4gICAgdGFrZWF3YXk6ICdUcnkgY3JhbmtpbmcgdXAgYWlyc3BlZWQgdG8gc2VlIFJleW5vbGRzIE51bWJlciBjbGltYiwgb3IgcGl0Y2ggcGFzdCAxNlx1MDBCMCB0byB3YXRjaCBCZXJub3VsbGkgbGlmdCBjb2xsYXBzZSBpbnRvIHN0YWxsIScsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0Q2hhbGxlbmdlQnlJZChpZDogc3RyaW5nKTogQ2hhbGxlbmdlQ29uZmlnIHtcbiAgcmV0dXJuIENIQUxMRU5HRVMuZmluZCgoYykgPT4gYy5pZCA9PT0gaWQpID8/IENIQUxMRU5HRVNbMF07XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQ0hBTExFTkdFUywgZ2V0Q2hhbGxlbmdlQnlJZCB9IGZyb20gJy4uL2RhdGEvY2hhbGxlbmdlcyc7XG5pbXBvcnQge1xuICBjbGFtcENvbnRyb2xQb2ludCxcbiAgZXZhbHVhdGVBZXJvZHluYW1pY3MsXG4gIGludmVyc2VSb3RhdGVQb2ludEFvQSxcbiAgcm90YXRlUG9pbnRBb0EsXG4gIHNhbXBsZUNsb3NlZFNwbGluZSxcbn0gZnJvbSAnLi4vc2ltL2Flcm9keW5hbWljcyc7XG5pbXBvcnQgeyBTbW9rZUJvdW5kcywgU21va2VTeXN0ZW0gfSBmcm9tICcuLi9zaW0vc21va2VTeXN0ZW0nO1xuaW1wb3J0IHsgQWVyb01ldHJpY3MsIENoYWxsZW5nZUNvbmZpZywgQ29udHJvbFBvaW50LCBGbG93U3RhdGUsIFBvaW50MkQsIFNjcmVlbk1vZGUsIFN0YWdlSWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVHVubmVsQXVkaW9Ib29rcyB7XG4gIG9uRmlyc3RHZXN0dXJlOiAoKSA9PiB2b2lkO1xuICBvbkxhbWluYXJDaGltZTogKCkgPT4gdm9pZDtcbiAgb25TdGFsbFdob29zaDogKCkgPT4gdm9pZDtcbiAgb25HdXN0V2FybmluZzogKCkgPT4gdm9pZDtcbiAgb25TdGFnZUNsZWFyOiAoKSA9PiB2b2lkO1xuICBvblVpQ2xpY2s6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgVHVubmVsVWlIb29rcyB7XG4gIG9uU2NlbmVSZWFkeTogKCkgPT4gdm9pZDtcbiAgb25UZWxlbWV0cnk6IChcbiAgICBjaGFsbGVuZ2U6IENoYWxsZW5nZUNvbmZpZyxcbiAgICBtZXRyaWNzOiBBZXJvTWV0cmljcyxcbiAgICB0aW1lUmVtYWluaW5nOiBudW1iZXIsXG4gICAgYW9hRGVnOiBudW1iZXIsXG4gICAgZ3VzdERlZzogbnVtYmVyLFxuICAgIHNwZWVkTXM6IG51bWJlcixcbiAgICBob2xkUHJvZ3Jlc3M6IG51bWJlclxuICApID0+IHZvaWQ7XG4gIG9uVHV0b3JpYWxTdGVwOiAoc3RlcEluZGV4OiBudW1iZXIgfCBudWxsKSA9PiB2b2lkO1xuICBvblN0YWdlRW5kOiAod29uOiBib29sZWFuLCBjaGFsbGVuZ2U6IENoYWxsZW5nZUNvbmZpZywgbWV0cmljczogQWVyb01ldHJpY3MsIHRpbWVSZW1haW5pbmc6IG51bWJlciwgc2NvcmVFYXJuZWQ6IG51bWJlcikgPT4gdm9pZDtcbn1cblxuZnVuY3Rpb24gbGVycENvbG9yKGhleEE6IG51bWJlciwgaGV4QjogbnVtYmVyLCB0OiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBjID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdCkpO1xuICBjb25zdCByQSA9IChoZXhBID4+IDE2KSAmIDB4ZmY7XG4gIGNvbnN0IGdBID0gKGhleEEgPj4gOCkgJiAweGZmO1xuICBjb25zdCBiQSA9IGhleEEgJiAweGZmO1xuICBjb25zdCByQiA9IChoZXhCID4+IDE2KSAmIDB4ZmY7XG4gIGNvbnN0IGdCID0gKGhleEIgPj4gOCkgJiAweGZmO1xuICBjb25zdCBiQiA9IGhleEIgJiAweGZmO1xuICBjb25zdCByID0gTWF0aC5yb3VuZChyQSArIChyQiAtIHJBKSAqIGMpO1xuICBjb25zdCBnID0gTWF0aC5yb3VuZChnQSArIChnQiAtIGdBKSAqIGMpO1xuICBjb25zdCBiID0gTWF0aC5yb3VuZChiQSArIChiQiAtIGJBKSAqIGMpO1xuICByZXR1cm4gKHIgPDwgMTYpIHwgKGcgPDwgOCkgfCBiO1xufVxuXG5leHBvcnQgY2xhc3MgVHVubmVsU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwdWJsaWMgc2NyZWVuTW9kZTogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHB1YmxpYyBjaGFsbGVuZ2U6IENoYWxsZW5nZUNvbmZpZyA9IENIQUxMRU5HRVNbMF07XG4gIHB1YmxpYyBjb250cm9sUG9pbnRzOiBDb250cm9sUG9pbnRbXSA9IFtdO1xuICBwdWJsaWMgYW9hRGVnID0gMDtcbiAgcHVibGljIGFpcnNwZWVkTXMgPSAyODtcbiAgcHVibGljIGd1c3REZWcgPSAwO1xuICBwdWJsaWMgdGltZVJlbWFpbmluZyA9IDc1O1xuICBwdWJsaWMgaG9sZFByb2dyZXNzID0gMDtcbiAgcHVibGljIHNjb3JlID0gMDtcbiAgcHVibGljIGxpdmVzID0gMztcbiAgcHVibGljIG1ldHJpY3M6IEFlcm9NZXRyaWNzO1xuXG4gIHByaXZhdGUgYXVkaW9Ib29rcyE6IFR1bm5lbEF1ZGlvSG9va3M7XG4gIHByaXZhdGUgdWlIb29rcyE6IFR1bm5lbFVpSG9va3M7XG5cbiAgcHJpdmF0ZSBiZ0ltYWdlPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIG5venpsZVNwcml0ZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBleGhhdXN0U3ByaXRlPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGdyaWRHcmFwaGljcz86IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzbW9rZUdyYXBoaWNzPzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGJvZHlHcmFwaGljcz86IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBoYW5kbGVHcmFwaGljcz86IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB2ZWN0b3JMYWJlbHM6IHsgbGlmdD86IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0OyBkcmFnPzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7IGtlZXBPdXQ/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dCB9ID0ge307XG5cbiAgcHJpdmF0ZSBzbW9rZVN5c3RlbSA9IG5ldyBTbW9rZVN5c3RlbSgpO1xuICBwcml2YXRlIGJvdW5kczogU21va2VCb3VuZHMgPSB7XG4gICAgbGVmdFg6IDgwLFxuICAgIHJpZ2h0WDogMTIwMCxcbiAgICBjZW50ZXJYOiA2NDAsXG4gICAgY2VudGVyWTogMzYwLFxuICAgIGhhbGZIZWlnaHQ6IDIyMCxcbiAgICBib2R5U2NhbGU6IDE3MCxcbiAgfTtcblxuICBwcml2YXRlIGRyYWdnaW5nSW5kZXggPSAtMTtcbiAgcHJpdmF0ZSBzZWxlY3RlZEhhbmRsZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzaW1QYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBtb2RhbFBhdXNlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgcHJldkZsb3dTdGF0ZTogRmxvd1N0YXRlID0gJ3R1cmJ1bGVudCc7XG4gIHByaXZhdGUgY2hpbWVDb29sZG93biA9IDA7XG4gIHByaXZhdGUgc3RhbGxDb29sZG93biA9IDA7XG4gIHByaXZhdGUgZ3VzdFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBndXN0QWN0aXZlVGltZSA9IDA7XG4gIHByaXZhdGUgZ3VzdFRhcmdldERlZyA9IDA7XG4gIHByaXZhdGUgZ3VzdFNpZ24gPSAxO1xuXG4gIC8vIEludGVyYWN0aXZlIHR1dG9yaWFsIHN0YXRlIChTdGFnZSAxKVxuICBwcml2YXRlIHR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMDtcbiAgcHJpdmF0ZSBoYXNEcmFnZ2VkSGFuZGxlID0gZmFsc2U7XG5cbiAgLy8gR2FtZXBhZCBwb2xsaW5nIHN0YXRlXG4gIHByaXZhdGUgZ3BQcmV2TEIgPSBmYWxzZTtcbiAgcHJpdmF0ZSBncFByZXZSQiA9IGZhbHNlO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1R1bm5lbFNjZW5lJyB9KTtcbiAgICB0aGlzLmNvbnRyb2xQb2ludHMgPSBDSEFMTEVOR0VTWzBdLmluaXRpYWxQb2ludHMubWFwKChwKSA9PiAoeyAuLi5wIH0pKTtcbiAgICB0aGlzLm1ldHJpY3MgPSBldmFsdWF0ZUFlcm9keW5hbWljcyh0aGlzLmNvbnRyb2xQb2ludHMsIDAsIDAsIDI4LCBDSEFMTEVOR0VTWzBdKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRIb29rcyhhdWRpb0hvb2tzOiBUdW5uZWxBdWRpb0hvb2tzLCB1aUhvb2tzOiBUdW5uZWxVaUhvb2tzKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpb0hvb2tzID0gYXVkaW9Ib29rcztcbiAgICB0aGlzLnVpSG9va3MgPSB1aUhvb2tzO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd3aW5kX3R1bm5lbF9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvd2luZF90dW5uZWxfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzbW9rZV9ub3p6bGUnLCAnYXNzZXRzL3Nwcml0ZXMvc21va2Vfbm96emxlX2FycmF5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZXhoYXVzdF90dXJiaW5lJywgJ2Fzc2V0cy9zcHJpdGVzL2V4aGF1c3RfdHVyYmluZS5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLXJ1biBmbGFncyBjbGVhbmx5XG4gICAgdGhpcy5kcmFnZ2luZ0luZGV4ID0gLTE7XG4gICAgdGhpcy5zaW1QYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLm1vZGFsUGF1c2VkID0gZmFsc2U7XG5cbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnd2luZF90dW5uZWxfYmcnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuZ3JpZEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxKTtcbiAgICB0aGlzLm5venpsZVNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzbW9rZV9ub3p6bGUnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuZXhoYXVzdFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdleGhhdXN0X3R1cmJpbmUnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDIpO1xuXG4gICAgdGhpcy5zbW9rZUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzKTtcbiAgICB0aGlzLmJvZHlHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy5oYW5kbGVHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG5cbiAgICBjb25zdCBsYWJlbFN0eWxlOiBQaGFzZXIuVHlwZXMuR2FtZU9iamVjdHMuVGV4dC5UZXh0U3R5bGUgPSB7XG4gICAgICBmb250RmFtaWx5OiBcIidTcGFjZSBNb25vJywgbW9ub3NwYWNlXCIsXG4gICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyMwMEYwRkYnLFxuICAgICAgc3Ryb2tlOiAnIzA0MEIxQScsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgfTtcbiAgICB0aGlzLnZlY3RvckxhYmVscy5saWZ0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnTElGVCcsIGxhYmVsU3R5bGUpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDYpLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMudmVjdG9yTGFiZWxzLmRyYWcgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0RSQUcnLCB7IC4uLmxhYmVsU3R5bGUsIGNvbG9yOiAnI0ZGNEI3MicgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDYpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy52ZWN0b3JMYWJlbHMua2VlcE91dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnUklERVIgSEVBRCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogXCInU3BhY2UgTW9ubycsIG1vbm9zcGFjZVwiLFxuICAgICAgICBmb250U2l6ZTogJzEwcHgnLFxuICAgICAgICBjb2xvcjogJyM5QUI4REInLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDYpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBMb2FkIGFuaW1hdGVkIHRpdGxlIGRlbW8gc2hhcGUgKHNsZWVrIHRlYXJkcm9wIGdlbnRseSBicmVhdGhpbmcgaW4gd2luZCB0dW5uZWwpXG4gICAgdGhpcy5sb2FkU3RhZ2VDb25maWcoJ3RlYXJkcm9wJywgdHJ1ZSk7XG4gICAgdGhpcy5zY3JlZW5Nb2RlID0gJ3RpdGxlJztcblxuICAgIHRoaXMubGF5b3V0Vmlld3BvcnQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMucmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRWaWV3cG9ydChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBQb2ludGVyIC8gVG91Y2ggZHJhZyBvbiBzcGxpbmUgY29udHJvbCBoYW5kbGVzXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIHRoaXMuYXVkaW9Ib29rcz8ub25GaXJzdEdlc3R1cmUoKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgIT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGFsUGF1c2VkKSByZXR1cm47XG4gICAgICBjb25zdCBpZHggPSB0aGlzLmZpbmROZWFyZXN0SGFuZGxlKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIGlmIChpZHggIT09IC0xKSB7XG4gICAgICAgIHRoaXMuZHJhZ2dpbmdJbmRleCA9IGlkeDtcbiAgICAgICAgdGhpcy5zZWxlY3RlZEhhbmRsZUluZGV4ID0gaWR4O1xuICAgICAgICB0aGlzLmF1ZGlvSG9va3M/Lm9uVWlDbGljaygpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLmRyYWdnaW5nSW5kZXggPT09IC0xIHx8IHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kYWxQYXVzZWQpIHJldHVybjtcbiAgICAgIHRoaXMubW92ZUhhbmRsZVRvV29ybGQodGhpcy5kcmFnZ2luZ0luZGV4LCBwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICB0aGlzLmRyYWdnaW5nSW5kZXggPSAtMTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cG91dHNpZGUnLCAoKSA9PiB7XG4gICAgICB0aGlzLmRyYWdnaW5nSW5kZXggPSAtMTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIGNvbnRyb2xzIChXQVNEIC8gQXJyb3dzIHNjdWxwdCBzZWxlY3RlZCBoYW5kbGUsIFRhYiBjeWNsZXMgaGFuZGxlLCBRL0UgYWRqdXN0cyBBb0EsIFIgcmVzZXRzKVxuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLVInLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW5Nb2RlID09PSAncGxheWluZycgJiYgIXRoaXMubW9kYWxQYXVzZWQpIHtcbiAgICAgICAgdGhpcy5yZXNldEN1cnJlbnRTaGFwZSgpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLVRBQicsIChldjogS2V5Ym9hcmRFdmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kYWxQYXVzZWQpIHJldHVybjtcbiAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLnNlbGVjdGVkSGFuZGxlSW5kZXggPSAodGhpcy5zZWxlY3RlZEhhbmRsZUluZGV4ICsgMSkgJSB0aGlzLmNvbnRyb2xQb2ludHMubGVuZ3RoO1xuICAgICAgdGhpcy5hdWRpb0hvb2tzPy5vblVpQ2xpY2soKTtcbiAgICB9KTtcbiAgICBjb25zdCBudWRnZUhhbmRsZSA9IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW5Nb2RlICE9PSAncGxheWluZycgfHwgdGhpcy5tb2RhbFBhdXNlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgcHQgPSB0aGlzLmNvbnRyb2xQb2ludHNbdGhpcy5zZWxlY3RlZEhhbmRsZUluZGV4XTtcbiAgICAgIGlmICghcHQpIHJldHVybjtcbiAgICAgIGNsYW1wQ29udHJvbFBvaW50KHB0LCBwdC54ICsgZHgsIHB0LnkgKyBkeSwgdGhpcy5jaGFsbGVuZ2Uua2VlcE91dFpvbmUpO1xuICAgICAgdGhpcy5oYXNEcmFnZ2VkSGFuZGxlID0gdHJ1ZTtcbiAgICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuICAgIH07XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tTEVGVCcsICgpID0+IG51ZGdlSGFuZGxlKC0wLjA3LCAwKSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tUklHSFQnLCAoKSA9PiBudWRnZUhhbmRsZSgwLjA3LCAwKSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tVVAnLCAoKSA9PiBudWRnZUhhbmRsZSgwLCAtMC4wNykpO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLURPV04nLCAoKSA9PiBudWRnZUhhbmRsZSgwLCAwLjA3KSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tQScsICgpID0+IG51ZGdlSGFuZGxlKC0wLjA3LCAwKSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tRCcsICgpID0+IG51ZGdlSGFuZGxlKDAuMDcsIDApKTtcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1XJywgKCkgPT4gbnVkZ2VIYW5kbGUoMCwgLTAuMDcpKTtcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1TJywgKCkgPT4gbnVkZ2VIYW5kbGUoMCwgMC4wNykpO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLUUnLCAoKSA9PiB0aGlzLm51ZGdlQW9BKDEuMCkpO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLVEnLCAoKSA9PiB0aGlzLm51ZGdlQW9BKC0xLjApKTtcblxuICAgIHRoaXMudWlIb29rcz8ub25TY2VuZVJlYWR5KCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dFZpZXdwb3J0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2FmZVcgPSBNYXRoLm1heCgzMjAsIHcpO1xuICAgIGNvbnN0IHNhZmVIID0gTWF0aC5tYXgoMjQwLCBoKTtcblxuICAgIGlmICh0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIGNvbnN0IHNjYWxlWCA9IHNhZmVXIC8gdGhpcy5iZ0ltYWdlLndpZHRoO1xuICAgICAgY29uc3Qgc2NhbGVZID0gc2FmZUggLyB0aGlzLmJnSW1hZ2UuaGVpZ2h0O1xuICAgICAgY29uc3QgY292ZXJTY2FsZSA9IE1hdGgubWF4KHNjYWxlWCwgc2NhbGVZKTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbihzYWZlVyAqIDAuNSwgc2FmZUggKiAwLjUpLnNldFNjYWxlKGNvdmVyU2NhbGUpLnNldFRpbnQoMHhjZGUyZmYpO1xuICAgIH1cblxuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBzYWZlSCA+IHNhZmVXICogMS4wNTtcbiAgICBjb25zdCBpc1Nob3J0ID0gc2FmZUggPCA0NjA7XG5cbiAgICAvLyBDaGFtYmVyIGNlbnRlciAmIGJvZHkgc2NhbGUgc2l6ZWQgY2xlYW5seSBpbnNpZGUgdGhlIEhVRCBzYWZlIG1hcmdpbnNcbiAgICBjb25zdCBjZW50ZXJZID0gaXNTaG9ydCA/IHNhZmVIICogMC41IDogc2FmZUggKiAwLjQ5O1xuICAgIGNvbnN0IGNlbnRlclggPSBzYWZlVyAqIDAuNDg7XG4gICAgY29uc3QgYm9keVNjYWxlID0gaXNQb3J0cmFpdFxuICAgICAgPyBNYXRoLm1pbihzYWZlVyAqIDAuMzQsIHNhZmVIICogMC4yKVxuICAgICAgOiBNYXRoLm1pbihzYWZlVyAqIDAuMTY1LCBzYWZlSCAqIDAuMjcsIDE5NSk7XG5cbiAgICBjb25zdCBub3p6bGVNYXJnaW4gPSBpc1BvcnRyYWl0ID8gMjAgOiBNYXRoLm1pbig1NCwgc2FmZVcgKiAwLjA0NSk7XG4gICAgY29uc3Qgbm96emxlSGVpZ2h0ID0gTWF0aC5taW4oc2FmZUggKiAoaXNTaG9ydCA/IDAuNTQgOiAwLjYyKSwgNDEwKTtcblxuICAgIGlmICh0aGlzLm5venpsZVNwcml0ZSkge1xuICAgICAgY29uc3QgcyA9IG5venpsZUhlaWdodCAvIDUxMjtcbiAgICAgIHRoaXMubm96emxlU3ByaXRlLnNldFBvc2l0aW9uKG5venpsZU1hcmdpbiwgY2VudGVyWSkuc2V0U2NhbGUocyk7XG4gICAgfVxuICAgIGlmICh0aGlzLmV4aGF1c3RTcHJpdGUpIHtcbiAgICAgIGNvbnN0IHMgPSBub3p6bGVIZWlnaHQgLyA1MTI7XG4gICAgICB0aGlzLmV4aGF1c3RTcHJpdGUuc2V0UG9zaXRpb24oc2FmZVcgLSBub3p6bGVNYXJnaW4sIGNlbnRlclkpLnNldFNjYWxlKHMpO1xuICAgIH1cblxuICAgIHRoaXMuYm91bmRzID0ge1xuICAgICAgbGVmdFg6IG5venpsZU1hcmdpbiArIChpc1BvcnRyYWl0ID8gMTQgOiAyOCksXG4gICAgICByaWdodFg6IHNhZmVXIC0gbm96emxlTWFyZ2luIC0gKGlzUG9ydHJhaXQgPyAxNCA6IDI0KSxcbiAgICAgIGNlbnRlclgsXG4gICAgICBjZW50ZXJZLFxuICAgICAgaGFsZkhlaWdodDogTWF0aC5taW4oc2FmZUggKiAoaXNTaG9ydCA/IDAuMjYgOiAwLjMpLCBib2R5U2NhbGUgKiAxLjM4KSxcbiAgICAgIGJvZHlTY2FsZSxcbiAgICB9O1xuXG4gICAgdGhpcy5kcmF3Q2hhbWJlckdyaWQoc2FmZVcsIHNhZmVIKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NoYW1iZXJHcmlkKHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmdyaWRHcmFwaGljcykgcmV0dXJuO1xuICAgIGNvbnN0IGcgPSB0aGlzLmdyaWRHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBTdWJ0bGUgZGFyayBjb2JhbHQgZ2xhc3Mgb3ZlcmxheSBzbyBnbG93aW5nIGN5YW4gJiBjcmltc29uIHN0cmVhbWxpbmVzIGFsd2F5cyBwb3AgY2xlYW5seVxuICAgIGcuZmlsbFN0eWxlKDB4MDYxMDI0LCAwLjQ0KTtcbiAgICBnLmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gU3VidGxlIG1lYXN1cmVtZW50IGJsdWVwcmludCBncmlkIGluc2lkZSB0aGUgdGVzdCBjaGFtYmVyXG4gICAgY29uc3Qgc3RlcCA9IE1hdGgubWF4KDQ0LCBNYXRoLnJvdW5kKHRoaXMuYm91bmRzLmJvZHlTY2FsZSAqIDAuMzUpKTtcbiAgICBnLmxpbmVTdHlsZSgxLCAweDI2NWNhOCwgMC4xNik7XG4gICAgZm9yIChsZXQgeCA9IHRoaXMuYm91bmRzLmNlbnRlclggJSBzdGVwOyB4IDwgdzsgeCArPSBzdGVwKSB7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oeCwgdGhpcy5ib3VuZHMuY2VudGVyWSAtIHRoaXMuYm91bmRzLmhhbGZIZWlnaHQgLSAyNCk7XG4gICAgICBnLmxpbmVUbyh4LCB0aGlzLmJvdW5kcy5jZW50ZXJZICsgdGhpcy5ib3VuZHMuaGFsZkhlaWdodCArIDI0KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gdGhpcy5ib3VuZHMuY2VudGVyWSAlIHN0ZXA7IHkgPCBoOyB5ICs9IHN0ZXApIHtcbiAgICAgIGlmICh5IDwgdGhpcy5ib3VuZHMuY2VudGVyWSAtIHRoaXMuYm91bmRzLmhhbGZIZWlnaHQgLSAyOCB8fCB5ID4gdGhpcy5ib3VuZHMuY2VudGVyWSArIHRoaXMuYm91bmRzLmhhbGZIZWlnaHQgKyAyOCkge1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyh0aGlzLmJvdW5kcy5sZWZ0WCwgeSk7XG4gICAgICBnLmxpbmVUbyh0aGlzLmJvdW5kcy5yaWdodFgsIHkpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gQ2VudGVybGluZSBheGlzIHRpY2tcbiAgICBnLmxpbmVTdHlsZSgxLCAweDAwZjBmZiwgMC4xNik7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyh0aGlzLmJvdW5kcy5sZWZ0WCwgdGhpcy5ib3VuZHMuY2VudGVyWSk7XG4gICAgZy5saW5lVG8odGhpcy5ib3VuZHMucmlnaHRYLCB0aGlzLmJvdW5kcy5jZW50ZXJZKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcbiAgfVxuXG4gIHB1YmxpYyBsb2FkU3RhZ2VDb25maWcoc3RhZ2VJZDogU3RhZ2VJZCwgZGVtb09wdGltYWwgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuY2hhbGxlbmdlID0gZ2V0Q2hhbGxlbmdlQnlJZChzdGFnZUlkKTtcbiAgICB0aGlzLmNvbnRyb2xQb2ludHMgPSB0aGlzLmNoYWxsZW5nZS5pbml0aWFsUG9pbnRzLm1hcCgocCwgaWR4KSA9PiB7XG4gICAgICBpZiAoZGVtb09wdGltYWwgJiYgdGhpcy5jaGFsbGVuZ2Uub3B0aW1hbFBvaW50c1tpZHhdKSB7XG4gICAgICAgIHJldHVybiB7IC4uLnAsIHg6IHRoaXMuY2hhbGxlbmdlLm9wdGltYWxQb2ludHNbaWR4XS54LCB5OiB0aGlzLmNoYWxsZW5nZS5vcHRpbWFsUG9pbnRzW2lkeF0ueSB9O1xuICAgICAgfVxuICAgICAgcmV0dXJuIHsgLi4ucCB9O1xuICAgIH0pO1xuICAgIHRoaXMuYW9hRGVnID0gZGVtb09wdGltYWwgPyB0aGlzLmNoYWxsZW5nZS5vcHRpbWFsQW9BIDogdGhpcy5jaGFsbGVuZ2UuaW5pdGlhbEFvQTtcbiAgICB0aGlzLmFpcnNwZWVkTXMgPSB0aGlzLmNoYWxsZW5nZS5haXJzcGVlZE1zO1xuICAgIHRoaXMuZ3VzdERlZyA9IDA7XG4gICAgdGhpcy5ndXN0VGltZXIgPSB0aGlzLmNoYWxsZW5nZS5lbmFibGVHdXN0cyA/IDQuNSA6IDA7XG4gICAgdGhpcy5ndXN0QWN0aXZlVGltZSA9IDA7XG4gICAgdGhpcy5ndXN0VGFyZ2V0RGVnID0gMDtcbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSB0aGlzLmNoYWxsZW5nZS50aW1lTGltaXRTZWM7XG4gICAgdGhpcy5ob2xkUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuZHJhZ2dpbmdJbmRleCA9IC0xO1xuICAgIHRoaXMuc2VsZWN0ZWRIYW5kbGVJbmRleCA9IDA7XG4gICAgdGhpcy5zbW9rZVN5c3RlbS5yZXNldCgpO1xuXG4gICAgdGhpcy5tZXRyaWNzID0gZXZhbHVhdGVBZXJvZHluYW1pY3ModGhpcy5jb250cm9sUG9pbnRzLCB0aGlzLmFvYURlZywgdGhpcy5ndXN0RGVnLCB0aGlzLmFpcnNwZWVkTXMsIHRoaXMuY2hhbGxlbmdlKTtcbiAgICB0aGlzLnByZXZGbG93U3RhdGUgPSB0aGlzLm1ldHJpY3MuZmxvd1N0YXRlO1xuXG4gICAgLy8gSW50ZXJhY3RpdmUgdHV0b3JpYWwgb24gU3RhZ2UgMVxuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSAhZGVtb09wdGltYWwgJiYgc3RhZ2VJZCA9PT0gJ3RlYXJkcm9wJztcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgdGhpcy5oYXNEcmFnZ2VkSGFuZGxlID0gZmFsc2U7XG4gICAgdGhpcy51aUhvb2tzPy5vblR1dG9yaWFsU3RlcCh0aGlzLnR1dG9yaWFsQWN0aXZlID8gMCA6IG51bGwpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0U3RhZ2Uoc3RhZ2VJZDogU3RhZ2VJZCwgcGF1c2VGb3JDb25jZXB0OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkU3RhZ2VDb25maWcoc3RhZ2VJZCwgZmFsc2UpO1xuICAgIHRoaXMuc2NyZWVuTW9kZSA9IHBhdXNlRm9yQ29uY2VwdCA/ICdjb25jZXB0JyA6ICdwbGF5aW5nJztcbiAgICB0aGlzLm1vZGFsUGF1c2VkID0gcGF1c2VGb3JDb25jZXB0O1xuICB9XG5cbiAgcHVibGljIHJlc2V0Q3VycmVudFNoYXBlKCk6IHZvaWQge1xuICAgIHRoaXMuY29udHJvbFBvaW50cyA9IHRoaXMuY2hhbGxlbmdlLmluaXRpYWxQb2ludHMubWFwKChwKSA9PiAoeyAuLi5wIH0pKTtcbiAgICB0aGlzLmFvYURlZyA9IHRoaXMuY2hhbGxlbmdlLmluaXRpYWxBb0E7XG4gICAgdGhpcy5ob2xkUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuICB9XG5cbiAgcHVibGljIGFwcGx5T3B0aW1hbFNoYXBlKCk6IHZvaWQge1xuICAgIHRoaXMuY29udHJvbFBvaW50cy5mb3JFYWNoKChwLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IG9wdCA9IHRoaXMuY2hhbGxlbmdlLm9wdGltYWxQb2ludHNbaWR4XTtcbiAgICAgIGlmIChvcHQpIHtcbiAgICAgICAgcC54ID0gb3B0Lng7XG4gICAgICAgIHAueSA9IG9wdC55O1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMuYW9hRGVnID0gdGhpcy5jaGFsbGVuZ2Uub3B0aW1hbEFvQTtcbiAgICB0aGlzLmhhc0RyYWdnZWRIYW5kbGUgPSB0cnVlO1xuICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuICB9XG5cbiAgcHVibGljIHNldEFvQShkZWc6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5jaGFsbGVuZ2UuYWxsb3dBb0EpIHJldHVybjtcbiAgICB0aGlzLmFvYURlZyA9IE1hdGgubWF4KC00LCBNYXRoLm1pbigyMiwgZGVnKSk7XG4gICAgdGhpcy5yZWNvbXB1dGVNZXRyaWNzKCk7XG4gIH1cblxuICBwdWJsaWMgbnVkZ2VBb0EoZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgIT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGFsUGF1c2VkIHx8ICF0aGlzLmNoYWxsZW5nZS5hbGxvd0FvQSkgcmV0dXJuO1xuICAgIHRoaXMuc2V0QW9BKHRoaXMuYW9hRGVnICsgZGVsdGEpO1xuICB9XG5cbiAgcHVibGljIHNldEFpcnNwZWVkKHNwZWVkTXM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYWlyc3BlZWRNcyA9IE1hdGgubWF4KDEyLCBNYXRoLm1pbig2NSwgc3BlZWRNcykpO1xuICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuICB9XG5cbiAgcHVibGljIHNldE1vZGFsUGF1c2VkKHBhdXNlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubW9kYWxQYXVzZWQgPSBwYXVzZWQ7XG4gICAgaWYgKCFwYXVzZWQgJiYgdGhpcy5zY3JlZW5Nb2RlID09PSAnY29uY2VwdCcpIHtcbiAgICAgIHRoaXMuc2NyZWVuTW9kZSA9ICdwbGF5aW5nJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2tpcFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnVpSG9va3M/Lm9uVHV0b3JpYWxTdGVwKG51bGwpO1xuICB9XG5cbiAgcHVibGljIHNldFNpbVBhdXNlZChwYXVzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNpbVBhdXNlZCA9IHBhdXNlZDtcbiAgfVxuXG4gIHByaXZhdGUgcHJvZmlsZVRvV29ybGQocHQ6IFBvaW50MkQpOiBQb2ludDJEIHtcbiAgICBjb25zdCByb3QgPSByb3RhdGVQb2ludEFvQShwdCwgdGhpcy5hb2FEZWcpO1xuICAgIHJldHVybiB7XG4gICAgICB4OiB0aGlzLmJvdW5kcy5jZW50ZXJYICsgcm90LnggKiB0aGlzLmJvdW5kcy5ib2R5U2NhbGUsXG4gICAgICB5OiB0aGlzLmJvdW5kcy5jZW50ZXJZICsgcm90LnkgKiB0aGlzLmJvdW5kcy5ib2R5U2NhbGUsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgd29ybGRUb1Byb2ZpbGUod3g6IG51bWJlciwgd3k6IG51bWJlcik6IFBvaW50MkQge1xuICAgIGNvbnN0IHJlbCA9IHtcbiAgICAgIHg6ICh3eCAtIHRoaXMuYm91bmRzLmNlbnRlclgpIC8gdGhpcy5ib3VuZHMuYm9keVNjYWxlLFxuICAgICAgeTogKHd5IC0gdGhpcy5ib3VuZHMuY2VudGVyWSkgLyB0aGlzLmJvdW5kcy5ib2R5U2NhbGUsXG4gICAgfTtcbiAgICByZXR1cm4gaW52ZXJzZVJvdGF0ZVBvaW50QW9BKHJlbCwgdGhpcy5hb2FEZWcpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5kTmVhcmVzdEhhbmRsZSh3eDogbnVtYmVyLCB3eTogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBsZXQgYmVzdElkeCA9IC0xO1xuICAgIGxldCBiZXN0RGlzdCA9IDQ2OyAvLyBjb21mb3J0YWJsZSA0NHB4KyB0b3VjaCByYWRpdXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuY29udHJvbFBvaW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgd3AgPSB0aGlzLnByb2ZpbGVUb1dvcmxkKHRoaXMuY29udHJvbFBvaW50c1tpXSk7XG4gICAgICBjb25zdCBkID0gTWF0aC5oeXBvdCh3eCAtIHdwLngsIHd5IC0gd3AueSk7XG4gICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgIGJlc3REaXN0ID0gZDtcbiAgICAgICAgYmVzdElkeCA9IGk7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0SWR4O1xuICB9XG5cbiAgcHJpdmF0ZSBtb3ZlSGFuZGxlVG9Xb3JsZChpZHg6IG51bWJlciwgd3g6IG51bWJlciwgd3k6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHB0ID0gdGhpcy5jb250cm9sUG9pbnRzW2lkeF07XG4gICAgaWYgKCFwdCkgcmV0dXJuO1xuICAgIGNvbnN0IGxvY2FsID0gdGhpcy53b3JsZFRvUHJvZmlsZSh3eCwgd3kpO1xuICAgIGNsYW1wQ29udHJvbFBvaW50KHB0LCBsb2NhbC54LCBsb2NhbC55LCB0aGlzLmNoYWxsZW5nZS5rZWVwT3V0Wm9uZSk7XG4gICAgdGhpcy5oYXNEcmFnZ2VkSGFuZGxlID0gdHJ1ZTtcbiAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlTWV0cmljcygpOiB2b2lkIHtcbiAgICB0aGlzLm1ldHJpY3MgPSBldmFsdWF0ZUFlcm9keW5hbWljcyhcbiAgICAgIHRoaXMuY29udHJvbFBvaW50cyxcbiAgICAgIHRoaXMuYW9hRGVnLFxuICAgICAgdGhpcy5ndXN0RGVnLFxuICAgICAgdGhpcy5haXJzcGVlZE1zLFxuICAgICAgdGhpcy5jaGFsbGVuZ2VcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kYWxQYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzID8gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCkgOiBbXTtcbiAgICBjb25zdCBwYWQgPSBwYWRzICYmIHBhZHNbMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IGxiID0gQm9vbGVhbihwYWQuYnV0dG9uc1s0XT8ucHJlc3NlZCk7XG4gICAgY29uc3QgcmIgPSBCb29sZWFuKHBhZC5idXR0b25zWzVdPy5wcmVzc2VkKTtcbiAgICBpZiAobGIgJiYgIXRoaXMuZ3BQcmV2TEIpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRIYW5kbGVJbmRleCA9ICh0aGlzLnNlbGVjdGVkSGFuZGxlSW5kZXggLSAxICsgdGhpcy5jb250cm9sUG9pbnRzLmxlbmd0aCkgJSB0aGlzLmNvbnRyb2xQb2ludHMubGVuZ3RoO1xuICAgICAgdGhpcy5hdWRpb0hvb2tzPy5vblVpQ2xpY2soKTtcbiAgICB9XG4gICAgaWYgKHJiICYmICF0aGlzLmdwUHJldlJCKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkSGFuZGxlSW5kZXggPSAodGhpcy5zZWxlY3RlZEhhbmRsZUluZGV4ICsgMSkgJSB0aGlzLmNvbnRyb2xQb2ludHMubGVuZ3RoO1xuICAgICAgdGhpcy5hdWRpb0hvb2tzPy5vblVpQ2xpY2soKTtcbiAgICB9XG4gICAgdGhpcy5ncFByZXZMQiA9IGxiO1xuICAgIHRoaXMuZ3BQcmV2UkIgPSByYjtcblxuICAgIGNvbnN0IGF4ID0gcGFkLmF4ZXNbMF0gPz8gMDtcbiAgICBjb25zdCBheSA9IHBhZC5heGVzWzFdID8/IDA7XG4gICAgaWYgKE1hdGguaHlwb3QoYXgsIGF5KSA+IDAuMTgpIHtcbiAgICAgIGNvbnN0IHB0ID0gdGhpcy5jb250cm9sUG9pbnRzW3RoaXMuc2VsZWN0ZWRIYW5kbGVJbmRleF07XG4gICAgICBpZiAocHQpIHtcbiAgICAgICAgY2xhbXBDb250cm9sUG9pbnQocHQsIHB0LnggKyBheCAqIGR0ICogMC45LCBwdC55ICsgYXkgKiBkdCAqIDAuOSwgdGhpcy5jaGFsbGVuZ2Uua2VlcE91dFpvbmUpO1xuICAgICAgICB0aGlzLmhhc0RyYWdnZWRIYW5kbGUgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHJ5ID0gcGFkLmF4ZXNbM10gPz8gMDtcbiAgICBpZiAodGhpcy5jaGFsbGVuZ2UuYWxsb3dBb0EgJiYgTWF0aC5hYnMocnkpID4gMC4yMikge1xuICAgICAgdGhpcy5zZXRBb0EodGhpcy5hb2FEZWcgLSByeSAqIGR0ICogMTIpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGFNczogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltUGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YU1zIC8gMTAwMCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucG9sbEdhbWVwYWQoZHQpO1xuXG4gICAgaWYgKHRoaXMuY2hpbWVDb29sZG93biA+IDApIHRoaXMuY2hpbWVDb29sZG93biAtPSBkdDtcbiAgICBpZiAodGhpcy5zdGFsbENvb2xkb3duID4gMCkgdGhpcy5zdGFsbENvb2xkb3duIC09IGR0O1xuXG4gICAgLy8gR2VudGxlIHRpdGxlIHNjcmVlbiBhbWJpZW50IGFuaW1hdGlvblxuICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuYW9hRGVnID0gTWF0aC5zaW4odGhpcy5zbW9rZVN5c3RlbS5mbG93UGhhc2UgKiAwLjI4KSAqIDMuNTtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgZ2FtZXBsYXkgdGltZXIsIGd1c3RzLCBsYW1pbmFyIGxvY2staW4gJiBhdWRpbyBmZWVkYmFja1xuICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5tb2RhbFBhdXNlZCkge1xuICAgICAgLy8gQ3Jvc3Mtd2luZCBndXN0c1xuICAgICAgaWYgKHRoaXMuY2hhbGxlbmdlLmVuYWJsZUd1c3RzKSB7XG4gICAgICAgIGlmICh0aGlzLmd1c3RBY3RpdmVUaW1lID4gMCkge1xuICAgICAgICAgIHRoaXMuZ3VzdEFjdGl2ZVRpbWUgLT0gZHQ7XG4gICAgICAgICAgY29uc3QgcmFtcCA9IHRoaXMuZ3VzdEFjdGl2ZVRpbWUgPCAwLjcgPyB0aGlzLmd1c3RBY3RpdmVUaW1lIC8gMC43IDogMTtcbiAgICAgICAgICB0aGlzLmd1c3REZWcgKz0gKHRoaXMuZ3VzdFRhcmdldERlZyAqIHJhbXAgLSB0aGlzLmd1c3REZWcpICogTWF0aC5taW4oMSwgZHQgKiA0LjUpO1xuICAgICAgICAgIGlmICh0aGlzLmd1c3RBY3RpdmVUaW1lIDw9IDApIHtcbiAgICAgICAgICAgIHRoaXMuZ3VzdFRpbWVyID0gdGhpcy5jaGFsbGVuZ2UuZ3VzdEludGVydmFsU2VjO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmd1c3REZWcgKz0gKDAgLSB0aGlzLmd1c3REZWcpICogTWF0aC5taW4oMSwgZHQgKiA1LjApO1xuICAgICAgICAgIHRoaXMuZ3VzdFRpbWVyIC09IGR0O1xuICAgICAgICAgIGlmICh0aGlzLmd1c3RUaW1lciA8PSAwKSB7XG4gICAgICAgICAgICB0aGlzLmd1c3RBY3RpdmVUaW1lID0gMy40O1xuICAgICAgICAgICAgdGhpcy5ndXN0U2lnbiA9IC10aGlzLmd1c3RTaWduO1xuICAgICAgICAgICAgdGhpcy5ndXN0VGFyZ2V0RGVnID0gdGhpcy5ndXN0U2lnbiAqIHRoaXMuY2hhbGxlbmdlLmd1c3RNYXhEZWc7XG4gICAgICAgICAgICB0aGlzLmF1ZGlvSG9va3M/Lm9uR3VzdFdhcm5pbmcoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy5yZWNvbXB1dGVNZXRyaWNzKCk7XG5cbiAgICAgIC8vIEdlbnRsZSBsYW1pbmFyIGNoaW1lIHdoZW4gdHJhbnNpdGlvbmluZyBmcm9tIHR1cmJ1bGVudC90cmFuc2l0aW9uYWwvc3RhbGxlZCBiYWNrIGludG8gc21vb3RoIGN5YW4gbGFtaW5hciBmbG93XG4gICAgICBpZiAoXG4gICAgICAgIHRoaXMubWV0cmljcy5mbG93U3RhdGUgPT09ICdsYW1pbmFyJyAmJlxuICAgICAgICB0aGlzLnByZXZGbG93U3RhdGUgIT09ICdsYW1pbmFyJyAmJlxuICAgICAgICB0aGlzLmNoaW1lQ29vbGRvd24gPD0gMFxuICAgICAgKSB7XG4gICAgICAgIHRoaXMuYXVkaW9Ib29rcz8ub25MYW1pbmFyQ2hpbWUoKTtcbiAgICAgICAgdGhpcy5jaGltZUNvb2xkb3duID0gMi4wO1xuICAgICAgICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgbmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZSgxNCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gR2VudGxlIHN0YWxsL3R1cmJ1bGVuY2Ugd2FybmluZyB3aG9vc2ggd2hlbiBlbnRlcmluZyBzdGFsbFxuICAgICAgaWYgKHRoaXMubWV0cmljcy5pc1N0YWxsZWQgJiYgdGhpcy5wcmV2Rmxvd1N0YXRlICE9PSAnc3RhbGxlZCcgJiYgdGhpcy5zdGFsbENvb2xkb3duIDw9IDApIHtcbiAgICAgICAgdGhpcy5hdWRpb0hvb2tzPy5vblN0YWxsV2hvb3NoKCk7XG4gICAgICAgIHRoaXMuc3RhbGxDb29sZG93biA9IDIuMjtcbiAgICAgIH1cbiAgICAgIHRoaXMucHJldkZsb3dTdGF0ZSA9IHRoaXMubWV0cmljcy5mbG93U3RhdGU7XG5cbiAgICAgIC8vIFVwZGF0ZSBpbnRlcmFjdGl2ZSBTdGFnZSAxIHR1dG9yaWFsIHN0ZXBzXG4gICAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgICBsZXQgbmV4dFN0ZXAgPSB0aGlzLnR1dG9yaWFsU3RlcDtcbiAgICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwICYmIHRoaXMuaGFzRHJhZ2dlZEhhbmRsZSkge1xuICAgICAgICAgIG5leHRTdGVwID0gMTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5tZXRyaWNzLm1lZXRzR29hbCkge1xuICAgICAgICAgIG5leHRTdGVwID0gMjtcbiAgICAgICAgfVxuICAgICAgICBpZiAobmV4dFN0ZXAgIT09IHRoaXMudHV0b3JpYWxTdGVwKSB7XG4gICAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSBuZXh0U3RlcDtcbiAgICAgICAgICB0aGlzLnVpSG9va3M/Lm9uVHV0b3JpYWxTdGVwKHRoaXMudHV0b3JpYWxTdGVwKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBDaGFsbGVuZ2UgdGltZXIgJiBMYW1pbmFyIExvY2stSW4gcHJvZ3Jlc3NcbiAgICAgIGlmICh0aGlzLmNoYWxsZW5nZS50aW1lTGltaXRTZWMgPiAwKSB7XG4gICAgICAgIHRoaXMudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMudGltZVJlbWFpbmluZyAtIGR0KTtcbiAgICAgICAgaWYgKHRoaXMubWV0cmljcy5tZWV0c0dvYWwpIHtcbiAgICAgICAgICB0aGlzLmhvbGRQcm9ncmVzcyA9IE1hdGgubWluKDEsIHRoaXMuaG9sZFByb2dyZXNzICsgZHQgLyAyLjIpO1xuICAgICAgICAgIGlmICh0aGlzLmhvbGRQcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgICAgICB0aGlzLmZpbmlzaFN0YWdlKHRydWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmhvbGRQcm9ncmVzcyA9IE1hdGgubWF4KDAsIHRoaXMuaG9sZFByb2dyZXNzIC0gZHQgKiAwLjU1KTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCAmJiB0aGlzLnNjcmVlbk1vZGUgPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMuZmluaXNoU3RhZ2UoZmFsc2UpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHRoaXMudWlIb29rcz8ub25UZWxlbWV0cnkoXG4gICAgICAgIHRoaXMuY2hhbGxlbmdlLFxuICAgICAgICB0aGlzLm1ldHJpY3MsXG4gICAgICAgIHRoaXMudGltZVJlbWFpbmluZyxcbiAgICAgICAgdGhpcy5hb2FEZWcsXG4gICAgICAgIHRoaXMuZ3VzdERlZyxcbiAgICAgICAgdGhpcy5haXJzcGVlZE1zLFxuICAgICAgICB0aGlzLmhvbGRQcm9ncmVzc1xuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZWNvbXB1dGVNZXRyaWNzKCk7XG4gICAgfVxuXG4gICAgLy8gQnVpbGQgc21vb3RoIHNwbGluZSBwb2x5Z29uIGluIHdvcmxkIGNvb3JkaW5hdGVzXG4gICAgY29uc3Qgc2FtcGxlZExvY2FsID0gc2FtcGxlQ2xvc2VkU3BsaW5lKHRoaXMuY29udHJvbFBvaW50cywgMTYpO1xuICAgIGNvbnN0IHdvcmxkUG9seSA9IHNhbXBsZWRMb2NhbC5tYXAoKHB0KSA9PiB0aGlzLnByb2ZpbGVUb1dvcmxkKHB0KSk7XG5cbiAgICAvLyBTdGVwIHNtb2tlIHN0cmVhbWxpbmVzICYgdm9ydGV4IGVkZGllc1xuICAgIHRoaXMuc21va2VTeXN0ZW0udXBkYXRlKGR0LCB0aGlzLmJvdW5kcywgd29ybGRQb2x5LCB0aGlzLm1ldHJpY3MsIHRoaXMuZ3VzdERlZywgdGhpcy5haXJzcGVlZE1zKTtcblxuICAgIC8vIFJlbmRlciBsaXZlIHdpbmQgdHVubmVsIGxheWVyc1xuICAgIHRoaXMucmVuZGVyU21va2UoKTtcbiAgICB0aGlzLnJlbmRlckJvZHkod29ybGRQb2x5KTtcbiAgICB0aGlzLnJlbmRlckhhbmRsZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoU3RhZ2Uod29uOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW5Nb2RlID0gd29uID8gJ3Jlc3VsdCcgOiAnZ2FtZW92ZXInO1xuICAgIHRoaXMuZHJhZ2dpbmdJbmRleCA9IC0xO1xuICAgIGxldCBlYXJuZWQgPSAwO1xuICAgIGlmICh3b24pIHtcbiAgICAgIHRoaXMuYXVkaW9Ib29rcz8ub25TdGFnZUNsZWFyKCk7XG4gICAgICBlYXJuZWQgPSBNYXRoLnJvdW5kKDUwMCArIHRoaXMudGltZVJlbWFpbmluZyAqIDEyICsgTWF0aC5tYXgoMCwgKHRoaXMuY2hhbGxlbmdlLnRhcmdldENkIC0gdGhpcy5tZXRyaWNzLmNkKSAqIDIwMDApKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gZWFybmVkO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvSG9va3M/Lm9uU3RhbGxXaG9vc2goKTtcbiAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgfVxuICAgIHRoaXMudWlIb29rcz8ub25UdXRvcmlhbFN0ZXAobnVsbCk7XG4gICAgdGhpcy51aUhvb2tzPy5vblN0YWdlRW5kKHdvbiwgdGhpcy5jaGFsbGVuZ2UsIHRoaXMubWV0cmljcywgdGhpcy50aW1lUmVtYWluaW5nLCBlYXJuZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTbW9rZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc21va2VHcmFwaGljcykgcmV0dXJuO1xuICAgIGNvbnN0IGcgPSB0aGlzLnNtb2tlR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgY3lhbkhleCA9IDB4MDBmMGZmO1xuICAgIGNvbnN0IGNyaW1zb25IZXggPSAweGZmMmE1NTtcblxuICAgIC8vIERyYXcgY3Jvc3Mtd2luZCBndXN0IHN0cmVha3Mgc3VidGx5IHdoZW4gZ3VzdCBpcyBhY3RpdmVcbiAgICBpZiAoTWF0aC5hYnModGhpcy5ndXN0RGVnKSA+IDAuNSkge1xuICAgICAgY29uc3QgZ3VzdEFscGhhID0gTWF0aC5taW4oMC4zMiwgTWF0aC5hYnModGhpcy5ndXN0RGVnKSAqIDAuMDUpO1xuICAgICAgZy5saW5lU3R5bGUoMS41LCAweGZmYjgzMCwgZ3VzdEFscGhhKTtcbiAgICAgIGNvbnN0IHRhbiA9IE1hdGgudGFuKCh0aGlzLmd1c3REZWcgKiBNYXRoLlBJKSAvIDE4MCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgICAgICBjb25zdCB4MCA9IHRoaXMuYm91bmRzLmxlZnRYICsgKChpICogMjEwICsgdGhpcy5zbW9rZVN5c3RlbS5mbG93UGhhc2UgKiA3MCkgJSAodGhpcy5ib3VuZHMucmlnaHRYIC0gdGhpcy5ib3VuZHMubGVmdFgpKTtcbiAgICAgICAgY29uc3QgeTAgPSB0aGlzLmJvdW5kcy5jZW50ZXJZICsgKGkgLSAyLjUpICogNjU7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcubW92ZVRvKHgwLCB5MCk7XG4gICAgICAgIGcubGluZVRvKHgwICsgNTIsIHkwICsgNTIgKiB0YW4pO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEcmF3IGdsb3dpbmcgc21va2Ugc3RyZWFtbGluZXMgKG91dGVyIHNvZnQgaGFsbyArIGNyaXNwIGx1bWlub3VzIGNvcmUpXG4gICAgZm9yIChjb25zdCBsaW5lIG9mIHRoaXMuc21va2VTeXN0ZW0uc3RyZWFtbGluZXMpIHtcbiAgICAgIGNvbnN0IG5vZGVzID0gbGluZS5ub2RlcztcbiAgICAgIGZvciAobGV0IHMgPSAwOyBzIDwgbm9kZXMubGVuZ3RoIC0gMTsgcysrKSB7XG4gICAgICAgIGNvbnN0IGEgPSBub2Rlc1tzXTtcbiAgICAgICAgY29uc3QgYiA9IG5vZGVzW3MgKyAxXTtcbiAgICAgICAgY29uc3QgdHVyYiA9IChhLnR1cmJ1bGVuY2UgKyBiLnR1cmJ1bGVuY2UpICogMC41O1xuICAgICAgICBjb25zdCBjb2xvciA9IGxlcnBDb2xvcihjeWFuSGV4LCBjcmltc29uSGV4LCB0dXJiKTtcblxuICAgICAgICAvLyBBbmltYXRlZCBmbG93IGRhc2ggc2hpbW1lciBhbG9uZyB0aGUgc3RyZWFtbGluZSAoc3BlZWRzIHVwIG92ZXIgdXBwZXIgd2luZyBwZXIgQmVybm91bGxpISlcbiAgICAgICAgY29uc3QgcHVsc2UgPSAwLjcyICsgMC4yOCAqIE1hdGguc2luKHMgKiAwLjUyIC0gdGhpcy5zbW9rZVN5c3RlbS5mbG93UGhhc2UgKiAoMi4yICogYS5zcGVlZEZhY3RvcikpO1xuICAgICAgICBjb25zdCBnbG93QWxwaGEgPSAoMC4xNCArIHR1cmIgKiAwLjE0KSAqIHB1bHNlO1xuICAgICAgICBjb25zdCBjb3JlQWxwaGEgPSAoMC41OCArIHR1cmIgKiAwLjMyKSAqIHB1bHNlO1xuXG4gICAgICAgIGcubGluZVN0eWxlKDUuNSArIHR1cmIgKiAyLjUsIGNvbG9yLCBnbG93QWxwaGEpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLm1vdmVUbyhhLngsIGEueSk7XG4gICAgICAgIGcubGluZVRvKGIueCwgYi55KTtcbiAgICAgICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAgICAgZy5saW5lU3R5bGUoMS44ICsgdHVyYiAqIDAuNiwgY29sb3IsIGNvcmVBbHBoYSk7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcubW92ZVRvKGEueCwgYS55KTtcbiAgICAgICAgZy5saW5lVG8oYi54LCBiLnkpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEcmF3IHN3aXJsaW5nIGNyaW1zb24gdm9ydGV4IGVkZGllcyBpbiB0dXJidWxlbnQgd2FrZVxuICAgIGZvciAoY29uc3QgZWRkeSBvZiB0aGlzLnNtb2tlU3lzdGVtLmVkZGllcykge1xuICAgICAgY29uc3QgbGlmZVQgPSBlZGR5LmxpZmUgLyBlZGR5Lm1heExpZmU7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGguc2luKGxpZmVUICogTWF0aC5QSSkgKiAwLjY1ICogZWRkeS5pbnRlbnNpdHk7XG4gICAgICBpZiAoYWxwaGEgPD0gMC4wMikgY29udGludWU7XG5cbiAgICAgIGcubGluZVN0eWxlKDIuMiwgY3JpbXNvbkhleCwgYWxwaGEpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGNvbnN0IHNlZ3MgPSAxMjtcbiAgICAgIGZvciAobGV0IGsgPSAwOyBrIDw9IHNlZ3M7IGsrKykge1xuICAgICAgICBjb25zdCBmcmFjID0gayAvIHNlZ3M7XG4gICAgICAgIGNvbnN0IGFuZyA9IGVkZHkuYW5nbGUgKyBmcmFjICogTWF0aC5QSSAqIDEuODU7XG4gICAgICAgIGNvbnN0IHIgPSBlZGR5LnJhZGl1cyAqICgwLjI1ICsgMC43NSAqIGZyYWMpO1xuICAgICAgICBjb25zdCBweCA9IGVkZHkueCArIE1hdGguY29zKGFuZykgKiByO1xuICAgICAgICBjb25zdCBweSA9IGVkZHkueSArIE1hdGguc2luKGFuZykgKiByO1xuICAgICAgICBpZiAoayA9PT0gMCkgZy5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBnLmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCb2R5KHdvcmxkUG9seTogUG9pbnQyRFtdKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJvZHlHcmFwaGljcykgcmV0dXJuO1xuICAgIGNvbnN0IGcgPSB0aGlzLmJvZHlHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBPcHRpb25hbCBTdGFnZSAxIG9wdGltYWwgdGVhcmRyb3AgZ3VpZGUgY3VydmVcbiAgICBpZiAodGhpcy5jaGFsbGVuZ2Uuc2hvd0d1aWRlQ3VydmUgJiYgdGhpcy5jaGFsbGVuZ2UuZ3VpZGVQb2ludHMgJiYgdGhpcy5zY3JlZW5Nb2RlID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IGd1aWRlU2FtcGxlZCA9IHNhbXBsZUNsb3NlZFNwbGluZSh0aGlzLmNoYWxsZW5nZS5ndWlkZVBvaW50cywgMTApLm1hcCgocCkgPT4gdGhpcy5wcm9maWxlVG9Xb3JsZChwKSk7XG4gICAgICBnLmxpbmVTdHlsZSgyLCAweDAwZjBmZiwgMC4zNCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGd1aWRlU2FtcGxlZC5sZW5ndGg7IGkgKz0gMikge1xuICAgICAgICBjb25zdCBhID0gZ3VpZGVTYW1wbGVkW2ldO1xuICAgICAgICBjb25zdCBiID0gZ3VpZGVTYW1wbGVkWyhpICsgMSkgJSBndWlkZVNhbXBsZWQubGVuZ3RoXTtcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgZy5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgICBnLmxpbmVUbyhiLngsIGIueSk7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNjdWxwdGVkIHByb2ZpbGUgb3V0ZXIgYXVyYSAoY3lhbiB3aGVuIGxhbWluYXIsIGNyaW1zb24gd2hlbiB0dXJidWxlbnQvc3RhbGxlZClcbiAgICBjb25zdCByaW1Db2xvciA9XG4gICAgICB0aGlzLm1ldHJpY3MuZmxvd1N0YXRlID09PSAnbGFtaW5hcidcbiAgICAgICAgPyAweDAwZjBmZlxuICAgICAgICA6IHRoaXMubWV0cmljcy5mbG93U3RhdGUgPT09ICd0cmFuc2l0aW9uYWwnXG4gICAgICAgICAgPyAweGZmYjgzMFxuICAgICAgICAgIDogMHhmZjJhNTU7XG5cbiAgICAvLyBCZXJub3VsbGkgbG93LXByZXNzdXJlIGxpZnQgZ2xvdyBhYm92ZSB1cHBlciBzdXJmYWNlIG9uIGxpZnRpbmcgd2luZ3NcbiAgICBpZiAodGhpcy5jaGFsbGVuZ2UuYWxsb3dBb0EgJiYgdGhpcy5tZXRyaWNzLmNsID4gMC4yNSAmJiAhdGhpcy5tZXRyaWNzLmlzU3RhbGxlZCkge1xuICAgICAgY29uc3QgbGlmdEdsb3cgPSBNYXRoLm1pbigwLjMyLCB0aGlzLm1ldHJpY3MuY2wgKiAwLjIyKTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MDBmMGZmLCBsaWZ0R2xvdyk7XG4gICAgICBnLmZpbGxFbGxpcHNlKHRoaXMuYm91bmRzLmNlbnRlclgsIHRoaXMuYm91bmRzLmNlbnRlclkgLSB0aGlzLmJvdW5kcy5ib2R5U2NhbGUgKiAwLjM0LCB0aGlzLmJvdW5kcy5ib2R5U2NhbGUgKiAxLjQ1LCB0aGlzLmJvdW5kcy5ib2R5U2NhbGUgKiAwLjM2KTtcbiAgICB9XG5cbiAgICAvLyBCb2R5IHNvbGlkIGNvYmFsdC10aXRhbml1bSBmaWxsXG4gICAgZy5maWxsU3R5bGUoMHgxMzJiNTcsIDAuOTQpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgd29ybGRQb2x5LmZvckVhY2goKHB0LCBpKSA9PiB7XG4gICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8ocHQueCwgcHQueSk7XG4gICAgICBlbHNlIGcubGluZVRvKHB0LngsIHB0LnkpO1xuICAgIH0pO1xuICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgZy5maWxsUGF0aCgpO1xuXG4gICAgLy8gSW5uZXIgbWV0YWxsaWMgaGlnaGxpZ2h0IGJhbmRcbiAgICBnLmxpbmVTdHlsZSg2LCByaW1Db2xvciwgMC4yMik7XG4gICAgZy5zdHJva2VQYXRoKCk7XG4gICAgZy5saW5lU3R5bGUoMi41LCByaW1Db2xvciwgMC45NSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBTdWJ0bGUgaW50ZXJuYWwgY2hvcmQgY2VudGVybGluZVxuICAgIGNvbnN0IGxlV29ybGQgPSB0aGlzLnByb2ZpbGVUb1dvcmxkKHRoaXMuY29udHJvbFBvaW50c1swXSk7XG4gICAgY29uc3QgdGVXb3JsZCA9IHRoaXMucHJvZmlsZVRvV29ybGQodGhpcy5jb250cm9sUG9pbnRzWzNdKTtcbiAgICBnLmxpbmVTdHlsZSgxLCAweDc4ZjdmZiwgMC4yOCk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhsZVdvcmxkLngsIGxlV29ybGQueSk7XG4gICAgZy5saW5lVG8odGVXb3JsZC54LCB0ZVdvcmxkLnkpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gS2VlcC1vdXQgem9uZSBzaWxob3VldHRlIChTdGFnZSAyOiBSaWRlciBIZWFkIGNsZWFyYW5jZSBpbnNpZGUgQmlrZSBIZWxtZXQpXG4gICAgaWYgKHRoaXMuY2hhbGxlbmdlLmtlZXBPdXRab25lKSB7XG4gICAgICBjb25zdCBreiA9IHRoaXMuY2hhbGxlbmdlLmtlZXBPdXRab25lO1xuICAgICAgY29uc3Qga2MgPSB0aGlzLnByb2ZpbGVUb1dvcmxkKHsgeDoga3ouY3gsIHk6IGt6LmN5IH0pO1xuICAgICAgY29uc3QgcnggPSBrei5yeCAqIHRoaXMuYm91bmRzLmJvZHlTY2FsZTtcbiAgICAgIGNvbnN0IHJ5ID0ga3oucnkgKiB0aGlzLmJvdW5kcy5ib2R5U2NhbGU7XG4gICAgICBnLmZpbGxTdHlsZSgweDBhMTczMywgMC43Mik7XG4gICAgICBnLmZpbGxFbGxpcHNlKGtjLngsIGtjLnksIHJ4ICogMiwgcnkgKiAyKTtcbiAgICAgIGcubGluZVN0eWxlKDEuNSwgMHg3OGI0ZmYsIDAuNTUpO1xuICAgICAgZy5zdHJva2VFbGxpcHNlKGtjLngsIGtjLnksIHJ4ICogMiwgcnkgKiAyKTtcbiAgICAgIHRoaXMudmVjdG9yTGFiZWxzLmtlZXBPdXQ/LnNldFBvc2l0aW9uKGtjLngsIGtjLnkpLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudmVjdG9yTGFiZWxzLmtlZXBPdXQ/LnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cblxuICAgIC8vIEZvcmNlIHZlY3RvcnMgKERyYWcgYXJyb3cgJiBMaWZ0IGFycm93KSBkdXJpbmcgYWN0aXZlIGdhbWVwbGF5XG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBjeCA9IHRoaXMuYm91bmRzLmNlbnRlclg7XG4gICAgICBjb25zdCBjeSA9IHRoaXMuYm91bmRzLmNlbnRlclk7XG5cbiAgICAgIC8vIERyYWcgdmVjdG9yIHBvaW50aW5nIHJpZ2h0IChkb3duc3RyZWFtKVxuICAgICAgY29uc3QgZHJhZ0xlbiA9IE1hdGgubWluKDEzMCwgTWF0aC5tYXgoMjQsIHRoaXMubWV0cmljcy5jZCAqIDIxMCkpO1xuICAgICAgdGhpcy5kcmF3QXJyb3coZywgY3gsIGN5LCBjeCArIGRyYWdMZW4sIGN5LCAweGZmMmE1NSwgMC45KTtcbiAgICAgIHRoaXMudmVjdG9yTGFiZWxzLmRyYWc/LnNldFBvc2l0aW9uKGN4ICsgZHJhZ0xlbiArIDIyLCBjeSkuc2V0VmlzaWJsZSh0cnVlKTtcblxuICAgICAgLy8gTGlmdCB2ZWN0b3IgcG9pbnRpbmcgdXAgKGlmIHdpbmcgb3Igc2FuZGJveCBvciBzaWduaWZpY2FudCBsaWZ0KVxuICAgICAgaWYgKHRoaXMuY2hhbGxlbmdlLmFsbG93QW9BICYmIE1hdGguYWJzKHRoaXMubWV0cmljcy5jbCkgPiAwLjEyKSB7XG4gICAgICAgIGNvbnN0IGxpZnRMZW4gPSBNYXRoLm1pbigxMzAsIE1hdGgubWF4KDIyLCBNYXRoLmFicyh0aGlzLm1ldHJpY3MuY2wpICogNzgpKTtcbiAgICAgICAgY29uc3QgZGlyID0gdGhpcy5tZXRyaWNzLmNsID49IDAgPyAtMSA6IDE7XG4gICAgICAgIHRoaXMuZHJhd0Fycm93KGcsIGN4LCBjeSwgY3gsIGN5ICsgZGlyICogbGlmdExlbiwgMHgwMGYwZmYsIDAuOTUpO1xuICAgICAgICB0aGlzLnZlY3RvckxhYmVscy5saWZ0Py5zZXRQb3NpdGlvbihjeCwgY3kgKyBkaXIgKiAobGlmdExlbiArIDE0KSkuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudmVjdG9yTGFiZWxzLmxpZnQ/LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnZlY3RvckxhYmVscy5kcmFnPy5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMudmVjdG9yTGFiZWxzLmxpZnQ/LnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Fycm93KFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgeDI6IG51bWJlcixcbiAgICB5MjogbnVtYmVyLFxuICAgIGNvbG9yOiBudW1iZXIsXG4gICAgYWxwaGE6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBnLmxpbmVTdHlsZSgzLCBjb2xvciwgYWxwaGEpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oeDEsIHkxKTtcbiAgICBnLmxpbmVUbyh4MiwgeTIpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgY29uc3QgYW5nbGUgPSBNYXRoLmF0YW4yKHkyIC0geTEsIHgyIC0geDEpO1xuICAgIGNvbnN0IGhlYWRMZW4gPSAxMDtcbiAgICBnLmZpbGxTdHlsZShjb2xvciwgYWxwaGEpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oeDIsIHkyKTtcbiAgICBnLmxpbmVUbyh4MiAtIGhlYWRMZW4gKiBNYXRoLmNvcyhhbmdsZSAtIDAuNDUpLCB5MiAtIGhlYWRMZW4gKiBNYXRoLnNpbihhbmdsZSAtIDAuNDUpKTtcbiAgICBnLmxpbmVUbyh4MiAtIGhlYWRMZW4gKiBNYXRoLmNvcyhhbmdsZSArIDAuNDUpLCB5MiAtIGhlYWRMZW4gKiBNYXRoLnNpbihhbmdsZSArIDAuNDUpKTtcbiAgICBnLmNsb3NlUGF0aCgpO1xuICAgIGcuZmlsbFBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySGFuZGxlcygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuaGFuZGxlR3JhcGhpY3MpIHJldHVybjtcbiAgICBjb25zdCBnID0gdGhpcy5oYW5kbGVHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW5Nb2RlICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGNvbnN0IHB1bHNlID0gMSArIDAuMTQgKiBNYXRoLnNpbih0aGlzLnNtb2tlU3lzdGVtLmZsb3dQaGFzZSAqIDEuNCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuY29udHJvbFBvaW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgd3AgPSB0aGlzLnByb2ZpbGVUb1dvcmxkKHRoaXMuY29udHJvbFBvaW50c1tpXSk7XG4gICAgICBjb25zdCBpc0RyYWdnaW5nID0gaSA9PT0gdGhpcy5kcmFnZ2luZ0luZGV4O1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IGkgPT09IHRoaXMuc2VsZWN0ZWRIYW5kbGVJbmRleDtcblxuICAgICAgLy8gT3V0ZXIgdG91Y2ggcmluZyBoYWxvXG4gICAgICBnLmxpbmVTdHlsZSgyLCAweDAwZjBmZiwgaXNEcmFnZ2luZyA/IDAuOTUgOiAwLjQ1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHdwLngsIHdwLnksIChpc0RyYWdnaW5nID8gMTggOiAxMykgKiAoaXNTZWxlY3RlZCA/IHB1bHNlIDogMSkpO1xuXG4gICAgICAvLyBTb2xpZCB0YWN0aWxlIGhhbmRsZSBjb3JlXG4gICAgICBnLmZpbGxTdHlsZShpc0RyYWdnaW5nID8gMHhmZmZmZmYgOiAweDA3MTUzMCwgMC45NSk7XG4gICAgICBnLmZpbGxDaXJjbGUod3AueCwgd3AueSwgaXNEcmFnZ2luZyA/IDkgOiA3LjUpO1xuICAgICAgZy5saW5lU3R5bGUoMi41LCBpc0RyYWdnaW5nID8gMHgyMmY1OWEgOiAweDAwZjBmZiwgMSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZSh3cC54LCB3cC55LCBpc0RyYWdnaW5nID8gOSA6IDcuNSk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgQWVyb01ldHJpY3MsIENoYWxsZW5nZUNvbmZpZywgQ29udHJvbFBvaW50LCBGbG93U3RhdGUsIEtlZXBPdXRab25lLCBQb2ludDJEIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG4vKipcbiAqIEV2YWx1YXRlcyBhIGNsb3NlZCBjZW50cmlwZXRhbCBDYXRtdWxsLVJvbSBzcGxpbmUgdGhyb3VnaCB0aGUgZ2l2ZW4gY29udHJvbCBwb2ludHMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzYW1wbGVDbG9zZWRTcGxpbmUocG9pbnRzOiBQb2ludDJEW10sIHNhbXBsZXNQZXJTZWdtZW50ID0gMTYpOiBQb2ludDJEW10ge1xuICBjb25zdCBuID0gcG9pbnRzLmxlbmd0aDtcbiAgaWYgKG4gPCAzKSByZXR1cm4gWy4uLnBvaW50c107XG4gIGNvbnN0IHJlc3VsdDogUG9pbnQyRFtdID0gW107XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgbjsgaSsrKSB7XG4gICAgY29uc3QgcDAgPSBwb2ludHNbKGkgLSAxICsgbikgJSBuXTtcbiAgICBjb25zdCBwMSA9IHBvaW50c1tpXTtcbiAgICBjb25zdCBwMiA9IHBvaW50c1soaSArIDEpICUgbl07XG4gICAgY29uc3QgcDMgPSBwb2ludHNbKGkgKyAyKSAlIG5dO1xuICAgIGZvciAobGV0IHMgPSAwOyBzIDwgc2FtcGxlc1BlclNlZ21lbnQ7IHMrKykge1xuICAgICAgY29uc3QgdCA9IHMgLyBzYW1wbGVzUGVyU2VnbWVudDtcbiAgICAgIGNvbnN0IHQyID0gdCAqIHQ7XG4gICAgICBjb25zdCB0MyA9IHQyICogdDtcbiAgICAgIGNvbnN0IHggPVxuICAgICAgICAwLjUgKlxuICAgICAgICAoMiAqIHAxLnggK1xuICAgICAgICAgICgtcDAueCArIHAyLngpICogdCArXG4gICAgICAgICAgKDIgKiBwMC54IC0gNSAqIHAxLnggKyA0ICogcDIueCAtIHAzLngpICogdDIgK1xuICAgICAgICAgICgtcDAueCArIDMgKiBwMS54IC0gMyAqIHAyLnggKyBwMy54KSAqIHQzKTtcbiAgICAgIGNvbnN0IHkgPVxuICAgICAgICAwLjUgKlxuICAgICAgICAoMiAqIHAxLnkgK1xuICAgICAgICAgICgtcDAueSArIHAyLnkpICogdCArXG4gICAgICAgICAgKDIgKiBwMC55IC0gNSAqIHAxLnkgKyA0ICogcDIueSAtIHAzLnkpICogdDIgK1xuICAgICAgICAgICgtcDAueSArIDMgKiBwMS55IC0gMyAqIHAyLnkgKyBwMy55KSAqIHQzKTtcbiAgICAgIHJlc3VsdC5wdXNoKHsgeCwgeSB9KTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlc3VsdDtcbn1cblxuLyoqXG4gKiBDbGFtcHMgYSBjb250cm9sIHBvaW50IHRvIGl0cyBhbGxvd2VkIGJvdW5kcyBhbmQgb3V0c2lkZSBhbnkga2VlcC1vdXQgem9uZSAoZS5nLiByaWRlciBoZWFkKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNsYW1wQ29udHJvbFBvaW50KHB0OiBDb250cm9sUG9pbnQsIG5leHRYOiBudW1iZXIsIG5leHRZOiBudW1iZXIsIGtlZXBPdXQ/OiBLZWVwT3V0Wm9uZSk6IHZvaWQge1xuICBsZXQgeCA9IE1hdGgubWF4KHB0Lm1pblgsIE1hdGgubWluKHB0Lm1heFgsIG5leHRYKSk7XG4gIGxldCB5ID0gTWF0aC5tYXgocHQubWluWSwgTWF0aC5taW4ocHQubWF4WSwgbmV4dFkpKTtcblxuICBpZiAoa2VlcE91dCkge1xuICAgIGNvbnN0IGR4ID0gKHggLSBrZWVwT3V0LmN4KSAvIChrZWVwT3V0LnJ4ICsgMC4wNCk7XG4gICAgY29uc3QgZHkgPSAoeSAtIGtlZXBPdXQuY3kpIC8gKGtlZXBPdXQucnkgKyAwLjA0KTtcbiAgICBjb25zdCBkaXN0U3EgPSBkeCAqIGR4ICsgZHkgKiBkeTtcbiAgICBpZiAoZGlzdFNxIDwgMS4wICYmIGRpc3RTcSA+IDFlLTYpIHtcbiAgICAgIGNvbnN0IHNjYWxlID0gMS4wIC8gTWF0aC5zcXJ0KGRpc3RTcSk7XG4gICAgICB4ID0gTWF0aC5tYXgocHQubWluWCwgTWF0aC5taW4ocHQubWF4WCwga2VlcE91dC5jeCArIGR4ICogc2NhbGUgKiAoa2VlcE91dC5yeCArIDAuMDQpKSk7XG4gICAgICB5ID0gTWF0aC5tYXgocHQubWluWSwgTWF0aC5taW4ocHQubWF4WSwga2VlcE91dC5jeSArIGR5ICogc2NhbGUgKiAoa2VlcE91dC5yeSArIDAuMDQpKSk7XG4gICAgfVxuICB9XG5cbiAgcHQueCA9IHg7XG4gIHB0LnkgPSB5O1xufVxuXG4vKipcbiAqIFJvdGF0ZXMgYSBwb2ludCBhcm91bmQgdGhlIG9yaWdpbiBieSBhbmdsZVJhZCAocG9zaXRpdmUgQW9BIHBpdGNoZXMgbm9zZSBVUCAtPiBjb3VudGVyLWNsb2Nrd2lzZSBpbiBzY3JlZW4gc3BhY2U/XG4gKiBXYWl0OiB3aW5kIGZsb3dzIGxlZnQtdG8tcmlnaHQgKCt4KS4gUGl0Y2hpbmcgdGhlIG5vc2UgVVAgbWVhbnMgTEUgZ29lcyB0byBzbWFsbGVyIHkgKHVwKSBhbmQgVEUgZ29lcyB0byBsYXJnZXIgeSAoZG93biksXG4gKiB3aGljaCBpcyBhIFBPU0lUSVZFIGNsb2Nrd2lzZSByb3RhdGlvbiBpbiBzY3JlZW4gY29vcmRzICh4JyA9IHggY29zIGEgKyB5IHNpbiBhPyBMZXQncyBjaGVjazpcbiAqIExFIGlzIGF0IHggPSAtMSwgeSA9IDAuIElmIHknID0geCAqIHNpbihhKSArIHkgKiBjb3MoYSkgd2l0aCBhID4gMCwgdGhlbiB5JyA9IC1zaW4oYSkgPCAwIChVUCEpLlxuICogVEUgaXMgYXQgeCA9ICsxLCB5ID0gMC4gVGhlbiB5JyA9ICtzaW4oYSkgPiAwIChET1dOISkuXG4gKiBTbyB4JyA9IHggKiBjb3MoYSkgLSB5ICogc2luKGEpLCB5JyA9IHggKiBzaW4oYSkgKyB5ICogY29zKGEpIHBpdGNoZXMgbm9zZSBVUCBmb3IgYSA+IDAhXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByb3RhdGVQb2ludEFvQShwdDogUG9pbnQyRCwgYW9hRGVnOiBudW1iZXIpOiBQb2ludDJEIHtcbiAgY29uc3QgcmFkID0gKGFvYURlZyAqIE1hdGguUEkpIC8gMTgwO1xuICBjb25zdCBjID0gTWF0aC5jb3MocmFkKTtcbiAgY29uc3QgcyA9IE1hdGguc2luKHJhZCk7XG4gIHJldHVybiB7XG4gICAgeDogcHQueCAqIGMgLSBwdC55ICogcyxcbiAgICB5OiBwdC54ICogcyArIHB0LnkgKiBjLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaW52ZXJzZVJvdGF0ZVBvaW50QW9BKHB0OiBQb2ludDJELCBhb2FEZWc6IG51bWJlcik6IFBvaW50MkQge1xuICByZXR1cm4gcm90YXRlUG9pbnRBb0EocHQsIC1hb2FEZWcpO1xufVxuXG4vKipcbiAqIENvbXB1dGVzIHJlYWwtdGltZSAyRCBhZXJvZHluYW1pY3MgbWV0cmljcyAoQ2QsIENsLCBML0QsIFJleW5vbGRzIG51bWJlciwgc2VwYXJhdGlvbiwgc3RhbGwpXG4gKiBmcm9tIHRoZSA2IGNvbnRyb2wgcG9pbnRzIFtsZSwgdTEsIHUyLCB0ZSwgbDIsIGwxXS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlQWVyb2R5bmFtaWNzKFxuICBwb2ludHM6IENvbnRyb2xQb2ludFtdLFxuICBhb2FEZWc6IG51bWJlcixcbiAgZ3VzdERlZzogbnVtYmVyLFxuICBhaXJzcGVlZE1zOiBudW1iZXIsXG4gIGNoYWxsZW5nZTogQ2hhbGxlbmdlQ29uZmlnXG4pOiBBZXJvTWV0cmljcyB7XG4gIGNvbnN0IFtsZSwgdTEsIHUyLCB0ZSwgbDIsIGwxXSA9IHBvaW50cztcblxuICBjb25zdCBjaG9yZCA9IE1hdGgubWF4KDAuNiwgdGUueCAtIGxlLngpO1xuICBjb25zdCBmcm9udFRoaWNrbmVzcyA9IE1hdGgubWF4KDAuMDgsIGwxLnkgLSB1MS55KTtcbiAgY29uc3QgcmVhclRoaWNrbmVzcyA9IE1hdGgubWF4KDAuMDQsIGwyLnkgLSB1Mi55KTtcbiAgY29uc3QgbWF4VGhpY2tuZXNzID0gTWF0aC5tYXgoZnJvbnRUaGlja25lc3MsIHJlYXJUaGlja25lc3MpO1xuICBjb25zdCB0aGlja25lc3NSYXRpbyA9IG1heFRoaWNrbmVzcyAvIGNob3JkO1xuXG4gIC8vIENhbWJlcjogbmVnYXRpdmUgeSBpcyBVUCwgc28gaWYgbWlkcG9pbnQgb2YgdXBwZXIgJiBsb3dlciBpcyBuZWdhdGl2ZSwgdGhlIHdpbmcgaXMgYXJjaGVkIFVQV0FSRCAocG9zaXRpdmUgY2FtYmVyKS5cbiAgY29uc3QgbWlkRnJvbnRZID0gKHUxLnkgKyBsMS55KSAqIDAuNTtcbiAgY29uc3QgbWlkUmVhclkgPSAodTIueSArIGwyLnkpICogMC41O1xuICBjb25zdCBjaG9yZExpbmVZID0gKGxlLnkgKyB0ZS55KSAqIDAuNTtcbiAgY29uc3QgY2FtYmVyID0gKGNob3JkTGluZVkgLSAobWlkRnJvbnRZICsgbWlkUmVhclkpICogMC41KSAvIGNob3JkO1xuXG4gIC8vIE5vc2UgYmx1bnRuZXNzOiBpZiB1MS9sMSBhcmUgdmVyeSBjbG9zZSBob3Jpem9udGFsbHkgdG8gbGUgd2hpbGUgdGhpY2sgdmVydGljYWxseSwgdGhlIG5vc2UgaXMgYmx1bnQgbGlrZSBhIGJyaWNrLlxuICBjb25zdCBub3NlUnVuID0gTWF0aC5tYXgoMC4xMiwgKCh1MS54ICsgbDEueCkgKiAwLjUpIC0gbGUueCk7XG4gIGNvbnN0IG5vc2VTbG9wZSA9IChmcm9udFRoaWNrbmVzcyAqIDAuNSkgLyBub3NlUnVuO1xuICBjb25zdCBub3NlUm91bmRuZXNzID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgMS4zNSAtIE1hdGguYWJzKG5vc2VTbG9wZSAtIDAuNjUpICogMC43MikpO1xuICBjb25zdCBub3NlQmx1bnRQZW5hbHR5ID0gTWF0aC5tYXgoMCwgbm9zZVNsb3BlIC0gMC45MikgKiAwLjI0O1xuXG4gIC8vIFRhaWwgdGFwZXI6IGhvdyBzbW9vdGhseSB0aGUgcmVhciBuYXJyb3dzIHRvIHRoZSB0cmFpbGluZyBlZGdlLlxuICAvLyBBIGJsdW50IHJlYXIgKGxhcmdlIHJlYXJUaGlja25lc3MgcmVsYXRpdmUgdG8gdGFpbFJ1bikgY3JlYXRlcyBtYXNzaXZlIGxvdy1wcmVzc3VyZSB3YWtlIGVkZGllcyFcbiAgY29uc3QgdGFpbFJ1biA9IE1hdGgubWF4KDAuMTIsIHRlLnggLSAoKHUyLnggKyBsMi54KSAqIDAuNSkpO1xuICBjb25zdCB0YWlsU2xvcGUgPSAocmVhclRoaWNrbmVzcyAqIDAuNSkgLyB0YWlsUnVuO1xuICBjb25zdCB0YWlsVGFwZXIgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCAxLjE1IC0gdGFpbFNsb3BlICogMC43MikpO1xuICBjb25zdCByZWFyQmx1bnRQZW5hbHR5ID0gTWF0aC5tYXgoMCwgdGFpbFNsb3BlIC0gMC4zNCkgKiAwLjQ0O1xuXG4gIC8vIFJlYXItaGVhdnkgaHVtcCBwZW5hbHR5IChpZGVhbCBtYXggdGhpY2tuZXNzIGlzIGFyb3VuZCAyOCUtMzglIGNob3JkIGZyb20gbm9zZSwgbm90IGF0IHRoZSBiYWNrKVxuICBjb25zdCByZWFySHVtcFBlbmFsdHkgPSBNYXRoLm1heCgwLCByZWFyVGhpY2tuZXNzIC0gZnJvbnRUaGlja25lc3MgKiAwLjg4KSAqIDAuNDI7XG5cbiAgLy8gRXhjZXNzIHRoaWNrbmVzcyBwZW5hbHR5ICh2ZXJ5IGZhdCBzaGFwZXMgcHVzaCBtb3JlIGFpciBhc2lkZSlcbiAgY29uc3QgaWRlYWxUaGlja25lc3MgPSBjaGFsbGVuZ2UuaWQgPT09ICd3aW5nJyA/IDAuMTggOiBjaGFsbGVuZ2UuaWQgPT09ICdoZWxtZXQnID8gMC4zNCA6IDAuMzI7XG4gIGNvbnN0IHRoaWNrbmVzc1BlbmFsdHkgPSBNYXRoLm1heCgwLCB0aGlja25lc3NSYXRpbyAtIGlkZWFsVGhpY2tuZXNzKSAqIDAuNTI7XG5cbiAgLy8gU3VyZmFjZSBzbW9vdGhuZXNzIHBlbmFsdHkgKHNoYXJwIHZlcnRpY2FsIGp1bXBzIGJldHdlZW4gZnJvbnQvcmVhciBvciBub3NlL3RhaWwgbWlzYWxpZ25tZW50KVxuICBjb25zdCBsZU9mZnNldFBlbmFsdHkgPSBNYXRoLmFicyhsZS55IC0gKHUxLnkgKyBsMS55KSAqIDAuNSkgKiAwLjEyO1xuICBjb25zdCB0ZU9mZnNldFBlbmFsdHkgPSBNYXRoLmFicyh0ZS55IC0gKHUyLnkgKyBsMi55KSAqIDAuNSkgKiAwLjE0O1xuXG4gIC8vIFJleW5vbGRzIE51bWJlcjogUmUgPSAodiAqIEwpIC8gbnUsIHdpdGggcGh5c2ljYWwgY2hvcmQgc2NhbGVkIHRvIH4wLjQ1bSAtIDEuMm1cbiAgY29uc3QgcGh5c2ljYWxDaG9yZE0gPSBjaG9yZCAqIChjaGFsbGVuZ2UuaWQgPT09ICd3aW5nJyA/IDAuNzIgOiAwLjI0KTtcbiAgY29uc3QgbnUgPSAxLjVlLTU7IC8vIGtpbmVtYXRpYyB2aXNjb3NpdHkgb2YgYWlyIGF0IHNlYSBsZXZlbCAobV4yL3MpXG4gIGNvbnN0IHJleW5vbGRzTnVtYmVyID0gTWF0aC5tYXgoNGU0LCAoYWlyc3BlZWRNcyAqIHBoeXNpY2FsQ2hvcmRNKSAvIG51KTtcblxuICAvLyBTa2luIGZyaWN0aW9uIGRyYWcgZ2VudGx5IGRlY3JlYXNlcyB3aXRoIGhpZ2hlciBSZVxuICBjb25zdCBjZEZyaWN0aW9uID0gMC4wMjIgKyAwLjAzNiAvIE1hdGgucG93KHJleW5vbGRzTnVtYmVyIC8gMWU1LCAwLjIyKTtcblxuICAvLyBFZmZlY3RpdmUgYW5nbGUgb2YgYXR0YWNrIGluY2x1ZGluZyBhbnkgbGl2ZSBjcm9zcy13aW5kIGd1c3RcbiAgY29uc3QgZWZmZWN0aXZlQW9BID0gYW9hRGVnICsgZ3VzdERlZztcbiAgY29uc3QgYWJzRWZmQW9BID0gTWF0aC5hYnMoZWZmZWN0aXZlQW9BKTtcblxuICAvLyBTdGFsbCBhbmdsZSBkZXBlbmRzIG9uIGNhbWJlciwgbm9zZSBzbW9vdGhuZXNzLCBhbmQgUmV5bm9sZHMgbnVtYmVyICh+MTIuNVx1MDBCMCB0byAxNi4wXHUwMEIwKVxuICBjb25zdCByZUJvbnVzID0gTWF0aC5taW4oMS40LCBNYXRoLmxvZzEwKHJleW5vbGRzTnVtYmVyIC8gMWU1KSAqIDAuOCk7XG4gIGNvbnN0IHN0YWxsQW5nbGUgPSBNYXRoLm1heChcbiAgICAxMS41LFxuICAgIE1hdGgubWluKDE2LjIsIDEyLjYgKyBjYW1iZXIgKiAxMi4wICsgbm9zZVJvdW5kbmVzcyAqIDEuMiAtIE1hdGgubWF4KDAsIG5vc2VCbHVudFBlbmFsdHkgKiA2LjApICsgcmVCb251cyAqIDAuNSlcbiAgKTtcblxuICBjb25zdCBpc1N0YWxsZWQgPSBhYnNFZmZBb0EgPiBzdGFsbEFuZ2xlO1xuICBjb25zdCBzdGFsbEV4Y2VzcyA9IE1hdGgubWF4KDAsIGFic0VmZkFvQSAtIHN0YWxsQW5nbGUpO1xuXG4gIC8vIExpZnQgQ29lZmZpY2llbnQgKENsKTogdGhpbiBhaXJmb2lsIHRoZW9yeSArIGNhbWJlciB6ZXJvLWxpZnQgb2Zmc2V0LCBjb2xsYXBzaW5nIHNoYXJwbHkgaW4gc3RhbGxcbiAgY29uc3QgemVyb0xpZnRBb0EgPSBjYW1iZXIgKiA0Ni4wOyAvLyBkZWdyZWVzXG4gIGNvbnN0IGxpbmVhckNsID0gMC4wOTggKiAoZWZmZWN0aXZlQW9BICsgemVyb0xpZnRBb0EpO1xuICBsZXQgY2wgPSBsaW5lYXJDbDtcbiAgaWYgKGlzU3RhbGxlZCkge1xuICAgIC8vIFNoYXJwIGRyb3AgaW4gbGlmdCBhcyBib3VuZGFyeSBsYXllciBzZXBhcmF0ZXMgb3ZlciB1cHBlciBzdXJmYWNlXG4gICAgY29uc3QgY29sbGFwc2UgPSBNYXRoLmV4cCgtc3RhbGxFeGNlc3MgKiAwLjQyKTtcbiAgICBjbCA9IGxpbmVhckNsICogKDAuMjggKyAwLjUyICogY29sbGFwc2UpO1xuICB9XG4gIGNsID0gTWF0aC5tYXgoLTEuNCwgTWF0aC5taW4oMS42NSwgY2wpKTtcblxuICAvLyBJbmR1Y2VkIGRyYWcgKyBhbmdsZSBkcmFnICsgbWFzc2l2ZSBzdGFsbCBkcmFnIHNwaWtlXG4gIGNvbnN0IGFvYVJhZCA9IChlZmZlY3RpdmVBb0EgKiBNYXRoLlBJKSAvIDE4MDtcbiAgY29uc3QgY2RJbmR1Y2VkID0gMC4wMTggKiBjbCAqIGNsICsgMC4xNCAqIE1hdGguc2luKGFvYVJhZCkgKiBNYXRoLnNpbihhb2FSYWQpO1xuICBjb25zdCBjZFN0YWxsID0gaXNTdGFsbGVkID8gMC4xNiArIHN0YWxsRXhjZXNzICogMC4wNDUgOiAwO1xuXG4gIC8vIENyb3NzLXdpbmQgZ3VzdCBzZW5zaXRpdml0eTogYmx1bnQgc2hhcGVzIHN1ZmZlciBleHRyYSBkcmFnIGR1cmluZyBjcm9zcy1ndXN0c1xuICBjb25zdCBndXN0UGVuYWx0eSA9IE1hdGguYWJzKGd1c3REZWcpICogMC4wMDggKiAoMS4yIC0gdGFpbFRhcGVyICogMC43NSk7XG5cbiAgY29uc3QgY2RSYXcgPVxuICAgIGNkRnJpY3Rpb24gK1xuICAgIG5vc2VCbHVudFBlbmFsdHkgK1xuICAgIHJlYXJCbHVudFBlbmFsdHkgK1xuICAgIHJlYXJIdW1wUGVuYWx0eSArXG4gICAgdGhpY2tuZXNzUGVuYWx0eSArXG4gICAgbGVPZmZzZXRQZW5hbHR5ICtcbiAgICB0ZU9mZnNldFBlbmFsdHkgK1xuICAgIGNkSW5kdWNlZCArXG4gICAgY2RTdGFsbCArXG4gICAgZ3VzdFBlbmFsdHk7XG5cbiAgY29uc3QgY2QgPSBNYXRoLm1heCgwLjA0NSwgTWF0aC5taW4oMS4xNSwgY2RSYXcpKTtcbiAgY29uc3QgbGlmdFRvRHJhZyA9IGNsIC8gTWF0aC5tYXgoMC4wMjUsIGNkKTtcblxuICAvLyBCb3VuZGFyeSBsYXllciBzZXBhcmF0aW9uIHBvaW50IGFsb25nIGNob3JkICgwID0gbm9zZSwgMSA9IGNsZWFuIHRyYWlsaW5nIGVkZ2UpXG4gIGxldCBzZXBhcmF0aW9uWCA9IDAuOTggLSByZWFyQmx1bnRQZW5hbHR5ICogMS4xNSAtIHJlYXJIdW1wUGVuYWx0eSAqIDAuOCAtIHRoaWNrbmVzc1BlbmFsdHkgKiAwLjU1O1xuICBpZiAoaXNTdGFsbGVkKSB7XG4gICAgc2VwYXJhdGlvblggPSBNYXRoLm1pbihzZXBhcmF0aW9uWCwgTWF0aC5tYXgoMC4xOCwgMC41MiAtIHN0YWxsRXhjZXNzICogMC4wNSkpO1xuICB9IGVsc2UgaWYgKGFic0VmZkFvQSA+IHN0YWxsQW5nbGUgLSAzLjUpIHtcbiAgICBzZXBhcmF0aW9uWCAtPSAoKGFic0VmZkFvQSAtIChzdGFsbEFuZ2xlIC0gMy41KSkgLyAzLjUpICogMC4yMjtcbiAgfVxuICBzZXBhcmF0aW9uWCA9IE1hdGgubWF4KDAuMTYsIE1hdGgubWluKDAuOTksIHNlcGFyYXRpb25YKSk7XG5cbiAgLy8gT3ZlcmFsbCB0dXJidWxlbmNlIGxldmVsICgwID0gcHVyZSBjeWFuIGxhbWluYXIsIDEgPSBpbnRlbnNlIGNyaW1zb24gdHVyYnVsZW50KVxuICBsZXQgdHVyYnVsZW5jZUxldmVsID0gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgKGNkIC0gMC4xMSkgLyAwLjI4KSk7XG4gIGlmIChpc1N0YWxsZWQpIHtcbiAgICB0dXJidWxlbmNlTGV2ZWwgPSBNYXRoLm1heCgwLjg2LCBNYXRoLm1pbigxLCAwLjg2ICsgc3RhbGxFeGNlc3MgKiAwLjAzKSk7XG4gIH1cblxuICBsZXQgZmxvd1N0YXRlOiBGbG93U3RhdGUgPSAnbGFtaW5hcic7XG4gIGlmIChpc1N0YWxsZWQpIHtcbiAgICBmbG93U3RhdGUgPSAnc3RhbGxlZCc7XG4gIH0gZWxzZSBpZiAoY2QgPiBNYXRoLm1heChjaGFsbGVuZ2UudGFyZ2V0Q2QgKiAxLjQ1LCAwLjI0KSkge1xuICAgIGZsb3dTdGF0ZSA9ICd0dXJidWxlbnQnO1xuICB9IGVsc2UgaWYgKGNkID4gY2hhbGxlbmdlLnRhcmdldENkICogMS4wNCkge1xuICAgIGZsb3dTdGF0ZSA9ICd0cmFuc2l0aW9uYWwnO1xuICB9IGVsc2Uge1xuICAgIGZsb3dTdGF0ZSA9ICdsYW1pbmFyJztcbiAgfVxuXG4gIC8vIENoZWNrIGlmIGN1cnJlbnQgcHJvZmlsZSBtZWV0cyB0aGUgY2hhbGxlbmdlIHRhcmdldFxuICBsZXQgbWVldHNHb2FsID0gY2QgPD0gY2hhbGxlbmdlLnRhcmdldENkO1xuICBpZiAoY2hhbGxlbmdlLnRhcmdldExpZnQgIT09IHVuZGVmaW5lZCkge1xuICAgIG1lZXRzR29hbCA9IG1lZXRzR29hbCAmJiBjbCA+PSBjaGFsbGVuZ2UudGFyZ2V0TGlmdDtcbiAgfVxuICBpZiAoY2hhbGxlbmdlLnRhcmdldExEICE9PSB1bmRlZmluZWQpIHtcbiAgICBtZWV0c0dvYWwgPSBtZWV0c0dvYWwgJiYgbGlmdFRvRHJhZyA+PSBjaGFsbGVuZ2UudGFyZ2V0TEQ7XG4gIH1cbiAgaWYgKGNoYWxsZW5nZS5yZXF1aXJlTm9TdGFsbCkge1xuICAgIG1lZXRzR29hbCA9IG1lZXRzR29hbCAmJiAhaXNTdGFsbGVkO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBjZCxcbiAgICBjbCxcbiAgICBsaWZ0VG9EcmFnLFxuICAgIHJleW5vbGRzTnVtYmVyLFxuICAgIGVmZmVjdGl2ZUFvQSxcbiAgICBzdGFsbEFuZ2xlLFxuICAgIGlzU3RhbGxlZCxcbiAgICBzZXBhcmF0aW9uWCxcbiAgICB0dXJidWxlbmNlTGV2ZWwsXG4gICAgZmxvd1N0YXRlLFxuICAgIHRoaWNrbmVzc1JhdGlvLFxuICAgIGNhbWJlcixcbiAgICBub3NlUm91bmRuZXNzLFxuICAgIHRhaWxUYXBlcixcbiAgICBtZWV0c0dvYWwsXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgQWVyb01ldHJpY3MsIFBvaW50MkQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3RyZWFtbGluZU5vZGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdHVyYnVsZW5jZTogbnVtYmVyOyAvLyAwID0gY3lhbiBsYW1pbmFyLCAxID0gY3JpbXNvbiB0dXJidWxlbnRcbiAgc3BlZWRGYWN0b3I6IG51bWJlcjsgLy8gPjEgb3ZlciBjdXJ2ZWQgdG9wIG9mIHdpbmcgKEJlcm5vdWxsaSBhY2NlbGVyYXRpb24pXG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3RyZWFtbGluZSB7XG4gIGJhc2VZTm9ybTogbnVtYmVyOyAvLyAtMS4uMSB2ZXJ0aWNhbCBsYW5lIGluIHR1bm5lbFxuICBub2RlczogU3RyZWFtbGluZU5vZGVbXTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBWb3J0ZXhFZGR5IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBhbmdsZTogbnVtYmVyO1xuICBzcGluOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBpbnRlbnNpdHk6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTbW9rZUJvdW5kcyB7XG4gIGxlZnRYOiBudW1iZXI7XG4gIHJpZ2h0WDogbnVtYmVyO1xuICBjZW50ZXJYOiBudW1iZXI7XG4gIGNlbnRlclk6IG51bWJlcjtcbiAgaGFsZkhlaWdodDogbnVtYmVyO1xuICBib2R5U2NhbGU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFNtb2tlU3lzdGVtIHtcbiAgcHVibGljIHN0cmVhbWxpbmVzOiBTdHJlYW1saW5lW10gPSBbXTtcbiAgcHVibGljIGVkZGllczogVm9ydGV4RWRkeVtdID0gW107XG4gIHB1YmxpYyBmbG93UGhhc2UgPSAwO1xuICBwcml2YXRlIHNwYXduQWNjdW0gPSAwO1xuICBwcml2YXRlIHJuZ1N0YXRlID0gMTMzNztcblxuICBwcml2YXRlIHJlYWRvbmx5IGxpbmVDb3VudCA9IDE3O1xuICBwcml2YXRlIHJlYWRvbmx5IHNhbXBsZXNQZXJMaW5lID0gNTQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmxpbmVDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gaSAvICh0aGlzLmxpbmVDb3VudCAtIDEpO1xuICAgICAgY29uc3QgYmFzZVlOb3JtID0gLTAuODYgKyB0ICogMS43MjtcbiAgICAgIGNvbnN0IG5vZGVzOiBTdHJlYW1saW5lTm9kZVtdID0gW107XG4gICAgICBmb3IgKGxldCBzID0gMDsgcyA8IHRoaXMuc2FtcGxlc1BlckxpbmU7IHMrKykge1xuICAgICAgICBub2Rlcy5wdXNoKHsgeDogMCwgeTogMCwgdHVyYnVsZW5jZTogMCwgc3BlZWRGYWN0b3I6IDEgfSk7XG4gICAgICB9XG4gICAgICB0aGlzLnN0cmVhbWxpbmVzLnB1c2goeyBiYXNlWU5vcm0sIG5vZGVzIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmFuZCgpOiBudW1iZXIge1xuICAgIHRoaXMucm5nU3RhdGUgPSAodGhpcy5ybmdTdGF0ZSAqIDE2NjQ1MjUgKyAxMDEzOTA0MjIzKSA+Pj4gMDtcbiAgICByZXR1cm4gdGhpcy5ybmdTdGF0ZSAvIDB4ZmZmZmZmZmY7XG4gIH1cblxuICBwdWJsaWMgcmVzZXQoKTogdm9pZCB7XG4gICAgdGhpcy5lZGRpZXMgPSBbXTtcbiAgICB0aGlzLmZsb3dQaGFzZSA9IDA7XG4gICAgdGhpcy5zcGF3bkFjY3VtID0gMDtcbiAgfVxuXG4gIC8qKlxuICAgKiBDb21wdXRlcyB2ZXJ0aWNhbCBlbnZlbG9wZSAodG9wWSwgYm90dG9tWSkgb2YgdGhlIHJvdGF0ZWQgYm9keSBhdCBhIGdpdmVuIHdvcmxkIFguXG4gICAqL1xuICBwcml2YXRlIGJ1aWxkQm9keUVudmVsb3BlKFxuICAgIHdvcmxkUG9seWdvbjogUG9pbnQyRFtdLFxuICAgIGxlZnRYOiBudW1iZXIsXG4gICAgcmlnaHRYOiBudW1iZXJcbiAgKTogeyBtaW5YOiBudW1iZXI7IG1heFg6IG51bWJlcjsgdG9wQXQ6ICh3eDogbnVtYmVyKSA9PiBudW1iZXI7IGJvdEF0OiAod3g6IG51bWJlcikgPT4gbnVtYmVyOyBoYXNBdDogKHd4OiBudW1iZXIpID0+IGJvb2xlYW4gfSB7XG4gICAgY29uc3QgYmlucyA9IDY0O1xuICAgIGNvbnN0IHRvcEFyciA9IG5ldyBGbG9hdDMyQXJyYXkoYmlucykuZmlsbCgxZTkpO1xuICAgIGNvbnN0IGJvdEFyciA9IG5ldyBGbG9hdDMyQXJyYXkoYmlucykuZmlsbCgtMWU5KTtcbiAgICBjb25zdCBoYXNBcnIgPSBuZXcgVWludDhBcnJheShiaW5zKTtcblxuICAgIGxldCBtaW5YID0gMWU5O1xuICAgIGxldCBtYXhYID0gLTFlOTtcbiAgICBmb3IgKGNvbnN0IHAgb2Ygd29ybGRQb2x5Z29uKSB7XG4gICAgICBpZiAocC54IDwgbWluWCkgbWluWCA9IHAueDtcbiAgICAgIGlmIChwLnggPiBtYXhYKSBtYXhYID0gcC54O1xuICAgIH1cblxuICAgIGNvbnN0IHNwYW4gPSBNYXRoLm1heCgxLCByaWdodFggLSBsZWZ0WCk7XG4gICAgY29uc3QgbiA9IHdvcmxkUG9seWdvbi5sZW5ndGg7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBuOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSB3b3JsZFBvbHlnb25baV07XG4gICAgICBjb25zdCBiID0gd29ybGRQb2x5Z29uWyhpICsgMSkgJSBuXTtcbiAgICAgIGNvbnN0IHN0ZXBzID0gNDtcbiAgICAgIGZvciAobGV0IHMgPSAwOyBzIDw9IHN0ZXBzOyBzKyspIHtcbiAgICAgICAgY29uc3QgZiA9IHMgLyBzdGVwcztcbiAgICAgICAgY29uc3QgcHggPSBhLnggKyAoYi54IC0gYS54KSAqIGY7XG4gICAgICAgIGNvbnN0IHB5ID0gYS55ICsgKGIueSAtIGEueSkgKiBmO1xuICAgICAgICBjb25zdCBpZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihiaW5zIC0gMSwgTWF0aC5mbG9vcigoKHB4IC0gbGVmdFgpIC8gc3BhbikgKiAoYmlucyAtIDEpKSkpO1xuICAgICAgICBpZiAocHkgPCB0b3BBcnJbaWR4XSkgdG9wQXJyW2lkeF0gPSBweTtcbiAgICAgICAgaWYgKHB5ID4gYm90QXJyW2lkeF0pIGJvdEFycltpZHhdID0gcHk7XG4gICAgICAgIGhhc0FycltpZHhdID0gMTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4ge1xuICAgICAgbWluWCxcbiAgICAgIG1heFgsXG4gICAgICBoYXNBdDogKHd4OiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3QgaWR4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oYmlucyAtIDEsIE1hdGguZmxvb3IoKCh3eCAtIGxlZnRYKSAvIHNwYW4pICogKGJpbnMgLSAxKSkpKTtcbiAgICAgICAgcmV0dXJuIGhhc0FycltpZHhdID09PSAxO1xuICAgICAgfSxcbiAgICAgIHRvcEF0OiAod3g6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBpZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihiaW5zIC0gMSwgTWF0aC5mbG9vcigoKHd4IC0gbGVmdFgpIC8gc3BhbikgKiAoYmlucyAtIDEpKSkpO1xuICAgICAgICByZXR1cm4gdG9wQXJyW2lkeF07XG4gICAgICB9LFxuICAgICAgYm90QXQ6ICh3eDogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IGlkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKGJpbnMgLSAxLCBNYXRoLmZsb29yKCgod3ggLSBsZWZ0WCkgLyBzcGFuKSAqIChiaW5zIC0gMSkpKSk7XG4gICAgICAgIHJldHVybiBib3RBcnJbaWR4XTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoXG4gICAgZHQ6IG51bWJlcixcbiAgICBib3VuZHM6IFNtb2tlQm91bmRzLFxuICAgIHdvcmxkUG9seWdvbjogUG9pbnQyRFtdLFxuICAgIG1ldHJpY3M6IEFlcm9NZXRyaWNzLFxuICAgIGd1c3REZWc6IG51bWJlcixcbiAgICBhaXJzcGVlZE1zOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgc3BlZWROb3JtID0gTWF0aC5tYXgoMC41LCBhaXJzcGVlZE1zIC8gMzIpO1xuICAgIHRoaXMuZmxvd1BoYXNlICs9IGR0ICogNC44ICogc3BlZWROb3JtO1xuXG4gICAgY29uc3QgZW52ID0gdGhpcy5idWlsZEJvZHlFbnZlbG9wZSh3b3JsZFBvbHlnb24sIGJvdW5kcy5sZWZ0WCwgYm91bmRzLnJpZ2h0WCk7XG4gICAgY29uc3QgY2hvcmRQeCA9IE1hdGgubWF4KDQwLCBlbnYubWF4WCAtIGVudi5taW5YKTtcbiAgICBjb25zdCBzZXBXb3JsZFggPSBlbnYubWluWCArIGNob3JkUHggKiBtZXRyaWNzLnNlcGFyYXRpb25YO1xuICAgIGNvbnN0IGd1c3RUYW4gPSBNYXRoLnRhbigoZ3VzdERlZyAqIE1hdGguUEkpIC8gMTgwKTtcblxuICAgIC8vIFVwZGF0ZSBlYWNoIHNtb2tlIHN0cmVhbWxpbmVcbiAgICBmb3IgKGxldCBsaSA9IDA7IGxpIDwgdGhpcy5zdHJlYW1saW5lcy5sZW5ndGg7IGxpKyspIHtcbiAgICAgIGNvbnN0IGxpbmUgPSB0aGlzLnN0cmVhbWxpbmVzW2xpXTtcbiAgICAgIGNvbnN0IGJhc2VZID0gYm91bmRzLmNlbnRlclkgKyBsaW5lLmJhc2VZTm9ybSAqIGJvdW5kcy5oYWxmSGVpZ2h0O1xuICAgICAgY29uc3QgaXNVcHBlckxhbmUgPSBsaW5lLmJhc2VZTm9ybSA8IDA7XG5cbiAgICAgIGZvciAobGV0IHMgPSAwOyBzIDwgdGhpcy5zYW1wbGVzUGVyTGluZTsgcysrKSB7XG4gICAgICAgIGNvbnN0IHUgPSBzIC8gKHRoaXMuc2FtcGxlc1BlckxpbmUgLSAxKTtcbiAgICAgICAgY29uc3Qgd3ggPSBib3VuZHMubGVmdFggKyB1ICogKGJvdW5kcy5yaWdodFggLSBib3VuZHMubGVmdFgpO1xuXG4gICAgICAgIC8vIEluY29taW5nIGFpcmZsb3cgdGlsdHMgc2xpZ2h0bHkgd2l0aCBjcm9zcy13aW5kIGd1c3RzXG4gICAgICAgIGNvbnN0IGd1c3RPZmZzZXRZID0gKHd4IC0gYm91bmRzLmNlbnRlclgpICogZ3VzdFRhbiAqIDAuNDU7XG4gICAgICAgIGxldCB3eSA9IGJhc2VZICsgZ3VzdE9mZnNldFk7XG4gICAgICAgIGxldCB0dXJiID0gMDtcbiAgICAgICAgbGV0IHNwZWVkRmFjdG9yID0gMS4wO1xuXG4gICAgICAgIC8vIFNtb290aCBwb3RlbnRpYWwtZmxvdyBkZWZsZWN0aW9uIGFwcHJvYWNoaW5nIGFuZCBwYXNzaW5nIHRoZSBib2R5XG4gICAgICAgIGNvbnN0IGR4VG9Cb2R5ID0gd3ggPCBlbnYubWluWCA/IGVudi5taW5YIC0gd3ggOiB3eCA+IGVudi5tYXhYID8gd3ggLSBlbnYubWF4WCA6IDA7XG4gICAgICAgIGNvbnN0IGluZmx1ZW5jZVJhbmdlID0gY2hvcmRQeCAqIDAuNjU7XG4gICAgICAgIGNvbnN0IHByb3hYID0gTWF0aC5tYXgoMCwgMSAtIGR4VG9Cb2R5IC8gaW5mbHVlbmNlUmFuZ2UpO1xuXG4gICAgICAgIC8vIFNhbXBsZSBuZWFyZXN0IGJvZHkgdG9wL2JvdHRvbSBlbnZlbG9wZVxuICAgICAgICBjb25zdCBjbGFtcGVkWCA9IE1hdGgubWF4KGVudi5taW5YLCBNYXRoLm1pbihlbnYubWF4WCwgd3gpKTtcbiAgICAgICAgY29uc3QgYm9keVRvcCA9IGVudi5oYXNBdChjbGFtcGVkWCkgPyBlbnYudG9wQXQoY2xhbXBlZFgpIDogYm91bmRzLmNlbnRlclkgLSAyMDtcbiAgICAgICAgY29uc3QgYm9keUJvdCA9IGVudi5oYXNBdChjbGFtcGVkWCkgPyBlbnYuYm90QXQoY2xhbXBlZFgpIDogYm91bmRzLmNlbnRlclkgKyAyMDtcbiAgICAgICAgY29uc3QgYm9keU1pZCA9IChib2R5VG9wICsgYm9keUJvdCkgKiAwLjU7XG4gICAgICAgIGNvbnN0IGJvZHlIYWxmSCA9IE1hdGgubWF4KDgsIChib2R5Qm90IC0gYm9keVRvcCkgKiAwLjUpO1xuXG4gICAgICAgIGNvbnN0IHJlbFkgPSB3eSAtIGJvZHlNaWQ7XG4gICAgICAgIGNvbnN0IHNpZGVTaWduID0gcmVsWSA8PSAwID8gLTEgOiAxO1xuICAgICAgICBjb25zdCBkaXN0RnJvbVN1cmZhY2UgPSBNYXRoLm1heCgwLCBNYXRoLmFicyhyZWxZKSAtIGJvZHlIYWxmSCk7XG5cbiAgICAgICAgaWYgKHByb3hYID4gMC4wMDEpIHtcbiAgICAgICAgICAvLyBQdXNoIHN0cmVhbWxpbmVzIGNsZWFubHkgb3V0c2lkZSB0aGUgYm9keSBjb250b3VyIHdpdGggc21vb3RoIGRlY2F5IGF3YXkgZnJvbSBzdXJmYWNlXG4gICAgICAgICAgY29uc3QgZmFsbG9mZlkgPSBNYXRoLmV4cCgtZGlzdEZyb21TdXJmYWNlIC8gKGJvdW5kcy5ib2R5U2NhbGUgKiAwLjUyKSk7XG4gICAgICAgICAgY29uc3QgY2xlYXJhbmNlID0gNyArICgxIC0gTWF0aC5hYnMobGluZS5iYXNlWU5vcm0pKSAqIDg7XG4gICAgICAgICAgY29uc3QgdGFyZ2V0T3V0c2lkZVkgPSBzaWRlU2lnbiA8IDAgPyBib2R5VG9wIC0gY2xlYXJhbmNlIDogYm9keUJvdCArIGNsZWFyYW5jZTtcblxuICAgICAgICAgIC8vIEluc2lkZSBvciB2ZXJ5IGNsb3NlIHRvIHRoZSBib2R5OiBkZWZsZWN0IHNtb290aGx5IGFyb3VuZCBpdFxuICAgICAgICAgIGlmICh3eCA+PSBlbnYubWluWCAtIGNob3JkUHggKiAwLjM1ICYmIHd4IDw9IGVudi5tYXhYICsgY2hvcmRQeCAqIDAuNDUpIHtcbiAgICAgICAgICAgIGNvbnN0IGJsZW5kID0gTWF0aC5wb3cocHJveFgsIDEuMzUpICogZmFsbG9mZlk7XG4gICAgICAgICAgICBpZiAoKHNpZGVTaWduIDwgMCAmJiB3eSA+IHRhcmdldE91dHNpZGVZKSB8fCAoc2lkZVNpZ24gPiAwICYmIHd5IDwgdGFyZ2V0T3V0c2lkZVkpKSB7XG4gICAgICAgICAgICAgIHd5ID0gd3kgKyAodGFyZ2V0T3V0c2lkZVkgLSB3eSkgKiBNYXRoLm1pbigxLCBibGVuZCAqIDEuNDUpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgd3kgKz0gc2lkZVNpZ24gKiBib2R5SGFsZkggKiAwLjQyICogYmxlbmQ7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIEJlcm5vdWxsaSBhY2NlbGVyYXRpb24gb3ZlciBjdXJ2ZWQgdXBwZXIgd2luZyBzdXJmYWNlIVxuICAgICAgICAgICAgaWYgKHNpZGVTaWduIDwgMCAmJiBtZXRyaWNzLmNsID4gMC4xNSAmJiAhbWV0cmljcy5pc1N0YWxsZWQpIHtcbiAgICAgICAgICAgICAgc3BlZWRGYWN0b3IgPSAxLjAgKyBNYXRoLm1pbigwLjY1LCBtZXRyaWNzLmNsICogMC40MikgKiBibGVuZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBEb3dud2FzaCBiZWhpbmQgbGlmdGluZyB3aW5nIChOZXd0b24ncyAzcmQgTGF3ISlcbiAgICAgICAgaWYgKHd4ID4gZW52Lm1heFggJiYgTWF0aC5hYnMobWV0cmljcy5jbCkgPiAwLjEpIHtcbiAgICAgICAgICBjb25zdCB3YWtlRGlzdCA9ICh3eCAtIGVudi5tYXhYKSAvIGNob3JkUHg7XG4gICAgICAgICAgY29uc3QgbGFuZURlY2F5ID0gTWF0aC5leHAoLU1hdGguYWJzKGxpbmUuYmFzZVlOb3JtKSAqIDEuNik7XG4gICAgICAgICAgd3kgKz0gbWV0cmljcy5jbCAqIDI2ICogTWF0aC5taW4oMS4yLCB3YWtlRGlzdCkgKiBsYW5lRGVjYXk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBUdXJidWxlbnQgd2FrZSBzZXBhcmF0aW9uICYgS1x1MDBFMXJtXHUwMEUxbiB2b3J0ZXggb3NjaWxsYXRpb25zIGJlaGluZCBzZXBhcmF0aW9uWFxuICAgICAgICBpZiAod3ggPiBzZXBXb3JsZFggJiYgbWV0cmljcy50dXJidWxlbmNlTGV2ZWwgPiAwLjA2KSB7XG4gICAgICAgICAgY29uc3QgZG93bnN0cmVhbSA9ICh3eCAtIHNlcFdvcmxkWCkgLyBjaG9yZFB4O1xuICAgICAgICAgIGNvbnN0IHdha2VIYWxmU3BhbiA9IGJvZHlIYWxmSCAqICgxLjA1ICsgbWV0cmljcy50dXJidWxlbmNlTGV2ZWwgKiAwLjk1KSArIGRvd25zdHJlYW0gKiAyNiAqIG1ldHJpY3MudHVyYnVsZW5jZUxldmVsO1xuICAgICAgICAgIGNvbnN0IGRpc3RGcm9tV2FrZUF4aXMgPSBNYXRoLmFicyh3eSAtIGJvZHlNaWQpO1xuXG4gICAgICAgICAgLy8gSW4gd2luZyBzdGFsbCwgdHVyYnVsZW5jZSBlcnVwdHMgc3Ryb25nbHkgb24gdGhlIFVQUEVSIHN1cmZhY2UgZmlyc3QhXG4gICAgICAgICAgY29uc3Qgc3RhbGxVcHBlckJvb3N0ID0gbWV0cmljcy5pc1N0YWxsZWQgJiYgaXNVcHBlckxhbmUgPyAxLjM1IDogMS4wO1xuXG4gICAgICAgICAgaWYgKGRpc3RGcm9tV2FrZUF4aXMgPCB3YWtlSGFsZlNwYW4gKiBzdGFsbFVwcGVyQm9vc3QpIHtcbiAgICAgICAgICAgIGNvbnN0IGNvcmVGYWN0b3IgPSAxIC0gZGlzdEZyb21XYWtlQXhpcyAvICh3YWtlSGFsZlNwYW4gKiBzdGFsbFVwcGVyQm9vc3QpO1xuICAgICAgICAgICAgY29uc3Qgd2FrZVJhbXAgPSBNYXRoLm1pbigxLCBkb3duc3RyZWFtICogMi4yKTtcbiAgICAgICAgICAgIHR1cmIgPSBNYXRoLm1pbigxLCBtZXRyaWNzLnR1cmJ1bGVuY2VMZXZlbCAqIGNvcmVGYWN0b3IgKiB3YWtlUmFtcCAqIDEuMzUgKiBzdGFsbFVwcGVyQm9vc3QpO1xuXG4gICAgICAgICAgICAvLyBTcGxpdCBzdHJlYW1saW5lIGF3YXkgZnJvbSBzdXJmYWNlICsgd2F2eSB2b3J0ZXggc2hlZGRpbmdcbiAgICAgICAgICAgIGNvbnN0IGZyZXEgPSA1LjQgKyBsaSAqIDAuMzU7XG4gICAgICAgICAgICBjb25zdCB3YXZlMSA9IE1hdGguc2luKGRvd25zdHJlYW0gKiBmcmVxIC0gdGhpcy5mbG93UGhhc2UgKiAxLjY1ICsgbGkgKiAwLjkpO1xuICAgICAgICAgICAgY29uc3Qgd2F2ZTIgPSBNYXRoLmNvcyhkb3duc3RyZWFtICogKGZyZXEgKiAxLjcpIC0gdGhpcy5mbG93UGhhc2UgKiAyLjMgKyBsaSAqIDEuNyk7XG4gICAgICAgICAgICBjb25zdCBhbXAgPSAoMTIgKyAyNCAqIG1ldHJpY3MudHVyYnVsZW5jZUxldmVsKSAqIHR1cmI7XG4gICAgICAgICAgICBjb25zdCBzcGxpdFB1c2ggPSBzaWRlU2lnbiAqICgxMCArIDE4ICogbWV0cmljcy50dXJidWxlbmNlTGV2ZWwpICogd2FrZVJhbXAgKiAobWV0cmljcy5pc1N0YWxsZWQgJiYgaXNVcHBlckxhbmUgPyAxLjUgOiAwLjcpO1xuICAgICAgICAgICAgd3kgKz0gc3BsaXRQdXNoICsgKHdhdmUxICogMC43ICsgd2F2ZTIgKiAwLjMpICogYW1wO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IG5vZGUgPSBsaW5lLm5vZGVzW3NdO1xuICAgICAgICBub2RlLnggPSB3eDtcbiAgICAgICAgbm9kZS55ID0gd3k7XG4gICAgICAgIG5vZGUudHVyYnVsZW5jZSA9IHR1cmI7XG4gICAgICAgIG5vZGUuc3BlZWRGYWN0b3IgPSBzcGVlZEZhY3RvcjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTcGF3biBzd2lybGluZyBjcmltc29uIHZvcnRleCBlZGRpZXMgd2hlbiB0dXJidWxlbmNlIGlzIHByZXNlbnRcbiAgICBjb25zdCBzcGF3blJhdGUgPSBtZXRyaWNzLnR1cmJ1bGVuY2VMZXZlbCA+IDAuMTQgPyA4ICsgbWV0cmljcy50dXJidWxlbmNlTGV2ZWwgKiAyOCA6IDA7XG4gICAgdGhpcy5zcGF3bkFjY3VtICs9IGR0ICogc3Bhd25SYXRlO1xuICAgIGNvbnN0IG1heEVkZGllcyA9IDY4O1xuICAgIHdoaWxlICh0aGlzLnNwYXduQWNjdW0gPj0gMSAmJiB0aGlzLmVkZGllcy5sZW5ndGggPCBtYXhFZGRpZXMpIHtcbiAgICAgIHRoaXMuc3Bhd25BY2N1bSAtPSAxO1xuICAgICAgY29uc3QgY2xhbXBlZFNlcCA9IE1hdGgubWF4KGVudi5taW5YLCBNYXRoLm1pbihlbnYubWF4WCwgc2VwV29ybGRYKSk7XG4gICAgICBjb25zdCB0b3BZID0gZW52Lmhhc0F0KGNsYW1wZWRTZXApID8gZW52LnRvcEF0KGNsYW1wZWRTZXApIDogYm91bmRzLmNlbnRlclkgLSAyNTtcbiAgICAgIGNvbnN0IGJvdFkgPSBlbnYuaGFzQXQoY2xhbXBlZFNlcCkgPyBlbnYuYm90QXQoY2xhbXBlZFNlcCkgOiBib3VuZHMuY2VudGVyWSArIDI1O1xuICAgICAgY29uc3Qgc3Bhd25VcHBlciA9IG1ldHJpY3MuaXNTdGFsbGVkID8gdGhpcy5yYW5kKCkgPCAwLjc4IDogdGhpcy5yYW5kKCkgPCAwLjU7XG4gICAgICBjb25zdCBzeSA9IHNwYXduVXBwZXIgPyB0b3BZIC0gNCArIHRoaXMucmFuZCgpICogMTQgOiBib3RZICsgNCAtIHRoaXMucmFuZCgpICogMTQ7XG4gICAgICBjb25zdCBzeCA9IHNlcFdvcmxkWCArIHRoaXMucmFuZCgpICogKGVudi5tYXhYIC0gc2VwV29ybGRYICsgMjQpO1xuXG4gICAgICB0aGlzLmVkZGllcy5wdXNoKHtcbiAgICAgICAgeDogc3gsXG4gICAgICAgIHk6IHN5LFxuICAgICAgICB2eDogKDk1ICsgdGhpcy5yYW5kKCkgKiAxMTApICogc3BlZWROb3JtLFxuICAgICAgICB2eTogKHNwYXduVXBwZXIgPyAtMSA6IDEpICogKDEyICsgdGhpcy5yYW5kKCkgKiAzNCkgKyBndXN0VGFuICogMzUsXG4gICAgICAgIHJhZGl1czogOSArIHRoaXMucmFuZCgpICogKDE0ICogbWV0cmljcy50dXJidWxlbmNlTGV2ZWwgKyA2KSxcbiAgICAgICAgYW5nbGU6IHRoaXMucmFuZCgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHNwaW46IChzcGF3blVwcGVyID8gMSA6IC0xKSAqICg0LjUgKyB0aGlzLnJhbmQoKSAqIDQuNSksXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNzUgKyB0aGlzLnJhbmQoKSAqIDAuODUsXG4gICAgICAgIGludGVuc2l0eTogTWF0aC5taW4oMSwgMC40NSArIG1ldHJpY3MudHVyYnVsZW5jZUxldmVsICogMC42NSksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgYWN0aXZlIGVkZGllc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmVkZGllcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZSA9IHRoaXMuZWRkaWVzW2ldO1xuICAgICAgZS5saWZlICs9IGR0O1xuICAgICAgZS54ICs9IGUudnggKiBkdDtcbiAgICAgIGUueSArPSBlLnZ5ICogZHQgKyBNYXRoLnNpbihlLmxpZmUgKiA3ICsgZS5hbmdsZSkgKiAyNCAqIGR0O1xuICAgICAgZS5hbmdsZSArPSBlLnNwaW4gKiBkdDtcbiAgICAgIGUucmFkaXVzICs9IGR0ICogMTE7XG4gICAgICAvLyBGYWRlIGVkZGllcyByYXBpZGx5IHdoZW4gdGhlIHBsYXllciBzbW9vdGhzIHRoZSBmbG93IGJhY2sgaW50byBsYW1pbmFyIVxuICAgICAgaWYgKG1ldHJpY3MudHVyYnVsZW5jZUxldmVsIDwgMC4xMikge1xuICAgICAgICBlLmxpZmUgKz0gZHQgKiAyLjI7XG4gICAgICB9XG4gICAgICBpZiAoZS5saWZlID49IGUubWF4TGlmZSB8fCBlLnggPiBib3VuZHMucmlnaHRYICsgMzApIHtcbiAgICAgICAgdGhpcy5lZGRpZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IENIQUxMRU5HRVMsIENPTkNFUFRfQ0FSRFMsIEdMT1NTQVJZX0VOVFJJRVMsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi4vZGF0YS9jaGFsbGVuZ2VzJztcbmltcG9ydCB7IEFlcm9NZXRyaWNzLCBDaGFsbGVuZ2VDb25maWcsIENvbmNlcHRDYXJkLCBTYXZlRGF0YSwgU3RhZ2VJZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRDYWxsYmFja3Mge1xuICBvblN0YXJ0R2FtZTogKHN0YWdlSWQ6IFN0YWdlSWQpID0+IHZvaWQ7XG4gIG9uUmVzZXRTaGFwZTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xuICBvbkFvQUNoYW5nZTogKGRlZzogbnVtYmVyKSA9PiB2b2lkO1xuICBvblNwZWVkQ2hhbmdlOiAoc3BlZWRNczogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkNvbmNlcHRDbG9zZWQ6ICgpID0+IHZvaWQ7XG4gIG9uR2xvc3NhcnlUb2dnbGU6IChvcGVuOiBib29sZWFuKSA9PiB2b2lkO1xuICBvblNob3dUaXRsZTogKCkgPT4gdm9pZDtcbiAgb25OZXh0U3RhZ2U6ICgpID0+IHZvaWQ7XG4gIG9uUmV0cnlTdGFnZTogKCkgPT4gdm9pZDtcbiAgb25UdXRvcmlhbFNraXA6ICgpID0+IHZvaWQ7XG4gIG9uVWlDbGljazogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGNiOiBIdWRDYWxsYmFja3M7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVTdGFnZVNlbGVjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1zdGFnZS1zZWxlY3QnKSE7XG5cbiAgcHJpdmF0ZSBodWRPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1vdmVybGF5JykhO1xuICBwcml2YXRlIGh1ZFN0YWdlS2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFnZS1raWNrZXInKSE7XG4gIHByaXZhdGUgaHVkU3RhZ2VUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RhZ2UtdGl0bGUnKSE7XG4gIHByaXZhdGUgaHVkT2JqZWN0aXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1vYmplY3RpdmUnKSE7XG4gIHByaXZhdGUgaHVkVGltZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWVyJykhO1xuXG4gIHByaXZhdGUgc3RhbGxCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhbGwtYmFubmVyJykhO1xuICBwcml2YXRlIGd1c3RCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3VzdC1iYW5uZXInKSE7XG4gIHByaXZhdGUgdHV0b3JpYWxCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFubmVyJykhO1xuICBwcml2YXRlIHR1dFN0ZXBUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtdGFnJykhO1xuICBwcml2YXRlIHR1dFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXRleHQnKSE7XG5cbiAgcHJpdmF0ZSBodWRDZFRhcmdldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY2QtdGFyZ2V0JykhO1xuICBwcml2YXRlIGh1ZENkVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jZC12YWwnKSE7XG4gIHByaXZhdGUgaHVkQ2RCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNkLWJhcicpITtcbiAgcHJpdmF0ZSBodWRDZFRpY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNkLXRpY2snKSE7XG5cbiAgcHJpdmF0ZSBtZXRyaWNMaWZ0Qm94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldHJpYy1saWZ0LWJveCcpITtcbiAgcHJpdmF0ZSBodWRMZFRhcmdldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGQtdGFyZ2V0JykhO1xuICBwcml2YXRlIGh1ZExkVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sZC12YWwnKSE7XG4gIHByaXZhdGUgaHVkTGRCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxkLWJhcicpITtcbiAgcHJpdmF0ZSBodWRMZFRpY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxkLXRpY2snKSE7XG5cbiAgcHJpdmF0ZSBodWRSZVZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcmUtdmFsJykhO1xuICBwcml2YXRlIGh1ZEZsb3dQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1mbG93LXBpbGwnKSE7XG5cbiAgcHJpdmF0ZSBjb250cm9sQW9hQm94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnRyb2wtYW9hLWJveCcpITtcbiAgcHJpdmF0ZSBodWRBb2FWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWFvYS12YWwnKSE7XG4gIHByaXZhdGUgaW5wdXRBb2EgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5wdXQtYW9hJykgYXMgSFRNTElucHV0RWxlbWVudDtcblxuICBwcml2YXRlIGNvbnRyb2xTcGVlZEJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9sLXNwZWVkLWJveCcpITtcbiAgcHJpdmF0ZSBodWRTcGVlZFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3BlZWQtdmFsJykhO1xuICBwcml2YXRlIGlucHV0U3BlZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5wdXQtc3BlZWQnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuXG4gIHByaXZhdGUgaG9sZFByb2dyZXNzQm94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hvbGQtcHJvZ3Jlc3MtYm94JykhO1xuICBwcml2YXRlIGhvbGRCYXJGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hvbGQtYmFyLWZpbGwnKSE7XG5cbiAgcHJpdmF0ZSBjb25jZXB0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBjb25jZXB0S2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQta2lja2VyJykhO1xuICBwcml2YXRlIGNvbmNlcHRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRpdGxlJykhO1xuICBwcml2YXRlIGNvbmNlcHRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYm9keScpITtcbiAgcHJpdmF0ZSBjb25jZXB0VGlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGlwJykhO1xuICBwcml2YXRlIGNvbmNlcHRSZWFsV29ybGQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1yZWFsd29ybGQnKSE7XG4gIHByaXZhdGUgYnRuQ29uY2VwdE9rID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0LW9rJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBnbG9zc2FyeU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LW1vZGFsJykhO1xuICBwcml2YXRlIGdsb3NzYXJ5TGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1saXN0JykhO1xuXG4gIHByaXZhdGUgcmVzdWx0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LW1vZGFsJykhO1xuICBwcml2YXRlIHJlc3VsdEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQta2lja2VyJykhO1xuICBwcml2YXRlIHJlc3VsdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC10aXRsZScpITtcbiAgcHJpdmF0ZSByZXN1bHRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1ib2R5JykhO1xuICBwcml2YXRlIHJlc3VsdFN0YXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1zdGF0cycpITtcbiAgcHJpdmF0ZSByZXN1bHRUYWtlYXdheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtdGFrZWF3YXknKSE7XG4gIHByaXZhdGUgYnRuUmVzdWx0TmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdWx0LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHNlbGVjdGVkVGl0bGVTdGFnZTogU3RhZ2VJZCA9ICd0ZWFyZHJvcCc7XG4gIHByaXZhdGUgY29uY2VwdFF1ZXVlOiBDb25jZXB0Q2FyZFtdID0gW107XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBIdWRDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNiID0gY2FsbGJhY2tzO1xuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmlubmVySFRNTCA9IEdMT1NTQVJZX0VOVFJJRVMubWFwKFxuICAgICAgKGVudHJ5KSA9PiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke2VudHJ5LnRlcm19PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWRlc2NcIj4ke2VudHJ5LmRlc2N9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYFxuICAgICkuam9pbignJyk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNiLm9uU3RhcnRHYW1lKHRoaXMuc2VsZWN0ZWRUaXRsZVN0YWdlKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzZXQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jYi5vblJlc2V0U2hhcGUoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhZ2VzJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2Iub25TaG93VGl0bGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5jYi5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc2V0TXV0ZVZpc3VhbChtdXRlZCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuaHVkT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY2Iub25HbG9zc2FyeVRvZ2dsZSh0cnVlKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnktY2xvc2UnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYi5vbkdsb3NzYXJ5VG9nZ2xlKGZhbHNlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29uY2VwdE9rLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuYWR2YW5jZUNvbmNlcHRNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtc2tpcCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNiLm9uVHV0b3JpYWxTa2lwKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3VsdC1yZXRyeScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLnJlc3VsdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYi5vblJldHJ5U3RhZ2UoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdWx0TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLnJlc3VsdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYi5vbk5leHRTdGFnZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dEFvYS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHYgPSBwYXJzZUZsb2F0KHRoaXMuaW5wdXRBb2EudmFsdWUpO1xuICAgICAgdGhpcy5jYi5vbkFvQUNoYW5nZSh2KTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYW9hLWRvd24nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgY29uc3QgdiA9IE1hdGgubWF4KC00LCBwYXJzZUZsb2F0KHRoaXMuaW5wdXRBb2EudmFsdWUpIC0gMS41KTtcbiAgICAgIHRoaXMuaW5wdXRBb2EudmFsdWUgPSBTdHJpbmcodik7XG4gICAgICB0aGlzLmNiLm9uQW9BQ2hhbmdlKHYpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hb2EtdXAnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgY29uc3QgdiA9IE1hdGgubWluKDIyLCBwYXJzZUZsb2F0KHRoaXMuaW5wdXRBb2EudmFsdWUpICsgMS41KTtcbiAgICAgIHRoaXMuaW5wdXRBb2EudmFsdWUgPSBTdHJpbmcodik7XG4gICAgICB0aGlzLmNiLm9uQW9BQ2hhbmdlKHYpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dFNwZWVkLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgY29uc3QgdiA9IHBhcnNlRmxvYXQodGhpcy5pbnB1dFNwZWVkLnZhbHVlKTtcbiAgICAgIHRoaXMuY2Iub25TcGVlZENoYW5nZSh2KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRSZWFkeShzYXZlRGF0YTogU2F2ZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdFbnRlciBXaW5kIFR1bm5lbCc7XG4gICAgdGhpcy5yZW5kZXJTdGFnZVBpbGxzKHNhdmVEYXRhKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJTdGFnZVBpbGxzKHNhdmVEYXRhOiBTYXZlRGF0YSk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVTdGFnZVNlbGVjdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGNoIG9mIENIQUxMRU5HRVMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdzdGFnZS1waWxsJztcbiAgICAgIGlmIChjaC5pZCA9PT0gdGhpcy5zZWxlY3RlZFRpdGxlU3RhZ2UpIGJ0bi5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICAgIGlmIChzYXZlRGF0YS5jbGVhcmVkU3RhZ2VzLmluY2x1ZGVzKGNoLmlkKSkgYnRuLmNsYXNzTGlzdC5hZGQoJ2NsZWFyZWQnKTtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IHNhdmVEYXRhLmNsZWFyZWRTdGFnZXMuaW5jbHVkZXMoY2guaWQpID8gYFx1MjcxMyAke2NoLnNob3J0TmFtZX1gIDogY2guc2hvcnROYW1lO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgICB0aGlzLnNlbGVjdGVkVGl0bGVTdGFnZSA9IGNoLmlkO1xuICAgICAgICB0aGlzLnJlbmRlclN0YWdlUGlsbHMoc2F2ZURhdGEpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnRpdGxlU3RhZ2VTZWxlY3QuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZVZpc3VhbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTb3VuZCc7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RpdGxlKHNhdmVEYXRhOiBTYXZlRGF0YSk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlc3VsdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlbmRlclN0YWdlUGlsbHMoc2F2ZURhdGEpO1xuICB9XG5cbiAgcHVibGljIHNob3dQbGF5aW5nKGNoYWxsZW5nZTogQ2hhbGxlbmdlQ29uZmlnLCBhb2FEZWc6IG51bWJlciwgc3BlZWRNczogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5yZXN1bHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLmh1ZFN0YWdlS2lja2VyLnRleHRDb250ZW50ID0gY2hhbGxlbmdlLmtpY2tlcjtcbiAgICB0aGlzLmh1ZFN0YWdlVGl0bGUudGV4dENvbnRlbnQgPSBjaGFsbGVuZ2UudGl0bGU7XG4gICAgdGhpcy5odWRPYmplY3RpdmUudGV4dENvbnRlbnQgPSBjaGFsbGVuZ2Uub2JqZWN0aXZlU3VtbWFyeTtcbiAgICB0aGlzLmh1ZENkVGFyZ2V0LnRleHRDb250ZW50ID0gYEdvYWwgXHUyMjY0ICR7Y2hhbGxlbmdlLnRhcmdldENkLnRvRml4ZWQoMil9YDtcblxuICAgIGNvbnN0IGNkVGlja1BjdCA9IE1hdGgubWluKDk1LCBNYXRoLm1heCg2LCAoY2hhbGxlbmdlLnRhcmdldENkIC8gMC42NSkgKiAxMDApKTtcbiAgICB0aGlzLmh1ZENkVGljay5zdHlsZS5sZWZ0ID0gYCR7Y2RUaWNrUGN0fSVgO1xuXG4gICAgaWYgKGNoYWxsZW5nZS50YXJnZXRMRCAhPT0gdW5kZWZpbmVkIHx8IGNoYWxsZW5nZS5pZCA9PT0gJ3NhbmRib3gnKSB7XG4gICAgICB0aGlzLm1ldHJpY0xpZnRCb3guY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmh1ZExkVGFyZ2V0LnRleHRDb250ZW50ID0gY2hhbGxlbmdlLnRhcmdldExEID8gYEwvRCBcdTIyNjUgJHtjaGFsbGVuZ2UudGFyZ2V0TEQudG9GaXhlZCgwKX1gIDogJ0Jlcm5vdWxsaSBML0QnO1xuICAgICAgY29uc3QgbGRUaWNrUGN0ID0gTWF0aC5taW4oOTIsIE1hdGgubWF4KDEwLCAoKGNoYWxsZW5nZS50YXJnZXRMRCA/PyAxMSkgLyAyMCkgKiAxMDApKTtcbiAgICAgIHRoaXMuaHVkTGRUaWNrLnN0eWxlLmxlZnQgPSBgJHtsZFRpY2tQY3R9JWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubWV0cmljTGlmdEJveC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICBpZiAoY2hhbGxlbmdlLmFsbG93QW9BKSB7XG4gICAgICB0aGlzLmNvbnRyb2xBb2FCb3guY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmlucHV0QW9hLnZhbHVlID0gU3RyaW5nKGFvYURlZyk7XG4gICAgICB0aGlzLmh1ZEFvYVZhbC50ZXh0Q29udGVudCA9IGAke2FvYURlZyA+PSAwID8gJysnIDogJyd9JHthb2FEZWcudG9GaXhlZCgxKX1cdTAwQjBgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNvbnRyb2xBb2FCb3guY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgaWYgKGNoYWxsZW5nZS5hbGxvd1NwZWVkQ29udHJvbCkge1xuICAgICAgdGhpcy5jb250cm9sU3BlZWRCb3guY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmlucHV0U3BlZWQudmFsdWUgPSBTdHJpbmcoc3BlZWRNcyk7XG4gICAgICB0aGlzLmh1ZFNwZWVkVmFsLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzcGVlZE1zKX0gbS9zYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jb250cm9sU3BlZWRCb3guY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5odWRUaW1lci50ZXh0Q29udGVudCA9IGNoYWxsZW5nZS50aW1lTGltaXRTZWMgPiAwID8gYCR7Y2hhbGxlbmdlLnRpbWVMaW1pdFNlYy50b0ZpeGVkKDEpfXNgIDogJ0ZSRUUnO1xuICAgIHRoaXMuaHVkVGltZXIuY2xhc3NMaXN0LnJlbW92ZSgndXJnZW50Jyk7XG4gICAgdGhpcy5ob2xkUHJvZ3Jlc3NCb3guY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdGFsbEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmd1c3RCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0NvbmNlcHRzKGNvbmNlcHRJZHM6IHN0cmluZ1tdKTogYm9vbGVhbiB7XG4gICAgdGhpcy5jb25jZXB0UXVldWUgPSBjb25jZXB0SWRzXG4gICAgICAubWFwKChpZCkgPT4gQ09OQ0VQVF9DQVJEU1tpZF0pXG4gICAgICAuZmlsdGVyKChjKTogYyBpcyBDb25jZXB0Q2FyZCA9PiBCb29sZWFuKGMpKTtcbiAgICBpZiAodGhpcy5jb25jZXB0UXVldWUubGVuZ3RoID09PSAwKSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5kaXNwbGF5Q3VycmVudENvbmNlcHQoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgZGlzcGxheUN1cnJlbnRDb25jZXB0KCk6IHZvaWQge1xuICAgIGNvbnN0IGNhcmQgPSB0aGlzLmNvbmNlcHRRdWV1ZVswXTtcbiAgICBpZiAoIWNhcmQpIHtcbiAgICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYi5vbkNvbmNlcHRDbG9zZWQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5odWRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY29uY2VwdEtpY2tlci50ZXh0Q29udGVudCA9IGNhcmQua2lja2VyO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gY2FyZC50aXRsZTtcbiAgICB0aGlzLmNvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gY2FyZC5ib2R5O1xuICAgIHRoaXMuY29uY2VwdFRpcC50ZXh0Q29udGVudCA9IGNhcmQudGlwO1xuICAgIHRoaXMuY29uY2VwdFJlYWxXb3JsZC50ZXh0Q29udGVudCA9IGNhcmQucmVhbFdvcmxkO1xuICAgIHRoaXMuYnRuQ29uY2VwdE9rLnRleHRDb250ZW50ID0gY2FyZC5idXR0b25MYWJlbCA/PyAnR290IEl0JztcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlQ29uY2VwdE1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuY29uY2VwdFF1ZXVlLnNoaWZ0KCk7XG4gICAgdGhpcy5kaXNwbGF5Q3VycmVudENvbmNlcHQoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzQW55TW9kYWwoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICB0aGlzLmNvbmNlcHRRdWV1ZSA9IFtdO1xuICAgICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmh1ZE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNiLm9uQ29uY2VwdENsb3NlZCgpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmh1ZE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNiLm9uR2xvc3NhcnlUb2dnbGUoZmFsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVUdXRvcmlhbChzdGVwSW5kZXg6IG51bWJlciB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoc3RlcEluZGV4ID09PSBudWxsIHx8IHN0ZXBJbmRleCA8IDAgfHwgc3RlcEluZGV4ID49IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3N0ZXBJbmRleF07XG4gICAgdGhpcy50dXRTdGVwVGFnLnRleHRDb250ZW50ID0gc3RlcC50YWc7XG4gICAgdGhpcy50dXRUZXh0LnRleHRDb250ZW50ID0gc3RlcC50ZXh0O1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlVGVsZW1ldHJ5KFxuICAgIGNoYWxsZW5nZTogQ2hhbGxlbmdlQ29uZmlnLFxuICAgIG1ldHJpY3M6IEFlcm9NZXRyaWNzLFxuICAgIHRpbWVSZW1haW5pbmc6IG51bWJlcixcbiAgICBhb2FEZWc6IG51bWJlcixcbiAgICBndXN0RGVnOiBudW1iZXIsXG4gICAgc3BlZWRNczogbnVtYmVyLFxuICAgIGhvbGRQcm9ncmVzczogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIC8vIFRpbWVyXG4gICAgaWYgKGNoYWxsZW5nZS50aW1lTGltaXRTZWMgPiAwKSB7XG4gICAgICB0aGlzLmh1ZFRpbWVyLnRleHRDb250ZW50ID0gYCR7TWF0aC5tYXgoMCwgdGltZVJlbWFpbmluZykudG9GaXhlZCgxKX1zYDtcbiAgICAgIHRoaXMuaHVkVGltZXIuY2xhc3NMaXN0LnRvZ2dsZSgndXJnZW50JywgdGltZVJlbWFpbmluZyA8PSAxMik7XG4gICAgfVxuXG4gICAgLy8gRHJhZyBDZFxuICAgIHRoaXMuaHVkQ2RWYWwudGV4dENvbnRlbnQgPSBtZXRyaWNzLmNkLnRvRml4ZWQoMik7XG4gICAgdGhpcy5odWRDZFZhbC5jbGFzc05hbWUgPVxuICAgICAgJ21ldHJpYy12YWwgJyArIChtZXRyaWNzLmNkIDw9IGNoYWxsZW5nZS50YXJnZXRDZCA/ICdnb29kJyA6IG1ldHJpY3MuY2QgPD0gY2hhbGxlbmdlLnRhcmdldENkICogMS40ID8gJ3dhcm4nIDogJ2JhZCcpO1xuICAgIGNvbnN0IGNkUGN0ID0gTWF0aC5taW4oMTAwLCBNYXRoLm1heCg0LCAobWV0cmljcy5jZCAvIDAuNjUpICogMTAwKSk7XG4gICAgdGhpcy5odWRDZEJhci5zdHlsZS53aWR0aCA9IGAke2NkUGN0fSVgO1xuXG4gICAgLy8gTGlmdCAmIEwvRFxuICAgIGlmIChjaGFsbGVuZ2UudGFyZ2V0TEQgIT09IHVuZGVmaW5lZCB8fCBjaGFsbGVuZ2UuaWQgPT09ICdzYW5kYm94Jykge1xuICAgICAgdGhpcy5odWRMZFZhbC50ZXh0Q29udGVudCA9IGAke21ldHJpY3MuY2wudG9GaXhlZCgyKX0gLyAke21ldHJpY3MubGlmdFRvRHJhZy50b0ZpeGVkKDEpfWA7XG4gICAgICBjb25zdCBsZEdvb2QgPSBtZXRyaWNzLmxpZnRUb0RyYWcgPj0gKGNoYWxsZW5nZS50YXJnZXRMRCA/PyAxMCkgJiYgbWV0cmljcy5jbCA+PSAoY2hhbGxlbmdlLnRhcmdldExpZnQgPz8gMC43KSAmJiAhbWV0cmljcy5pc1N0YWxsZWQ7XG4gICAgICB0aGlzLmh1ZExkVmFsLmNsYXNzTmFtZSA9ICdtZXRyaWMtdmFsICcgKyAobWV0cmljcy5pc1N0YWxsZWQgPyAnYmFkJyA6IGxkR29vZCA/ICdnb29kJyA6ICd3YXJuJyk7XG4gICAgICBjb25zdCBsZFBjdCA9IE1hdGgubWluKDEwMCwgTWF0aC5tYXgoMiwgKE1hdGgubWF4KDAsIG1ldHJpY3MubGlmdFRvRHJhZykgLyAyMCkgKiAxMDApKTtcbiAgICAgIHRoaXMuaHVkTGRCYXIuc3R5bGUud2lkdGggPSBgJHtsZFBjdH0lYDtcbiAgICB9XG5cbiAgICAvLyBSZXlub2xkcyBOdW1iZXIgJiBGbG93IHN0YXRlXG4gICAgY29uc3QgcmVFeHAgPSBNYXRoLmZsb29yKE1hdGgubG9nMTAobWV0cmljcy5yZXlub2xkc051bWJlcikpO1xuICAgIGNvbnN0IHJlTWFudCA9IG1ldHJpY3MucmV5bm9sZHNOdW1iZXIgLyBNYXRoLnBvdygxMCwgcmVFeHApO1xuICAgIHRoaXMuaHVkUmVWYWwudGV4dENvbnRlbnQgPSBgUmUgJHtyZU1hbnQudG9GaXhlZCgxKX1lJHtyZUV4cH1gO1xuXG4gICAgdGhpcy5odWRGbG93UGlsbC50ZXh0Q29udGVudCA9IG1ldHJpY3MuZmxvd1N0YXRlLnRvVXBwZXJDYXNlKCk7XG4gICAgdGhpcy5odWRGbG93UGlsbC5jbGFzc05hbWUgPSBgZmxvdy1waWxsICR7bWV0cmljcy5mbG93U3RhdGV9YDtcblxuICAgIC8vIEFvQSAmIFNwZWVkIHJlYWRvdXQgc3luY1xuICAgIGlmIChjaGFsbGVuZ2UuYWxsb3dBb0EpIHtcbiAgICAgIHRoaXMuaHVkQW9hVmFsLnRleHRDb250ZW50ID0gYCR7YW9hRGVnID49IDAgPyAnKycgOiAnJ30ke2FvYURlZy50b0ZpeGVkKDEpfVx1MDBCMGA7XG4gICAgICBpZiAoZG9jdW1lbnQuYWN0aXZlRWxlbWVudCAhPT0gdGhpcy5pbnB1dEFvYSkge1xuICAgICAgICB0aGlzLmlucHV0QW9hLnZhbHVlID0gU3RyaW5nKGFvYURlZyk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChjaGFsbGVuZ2UuYWxsb3dTcGVlZENvbnRyb2wpIHtcbiAgICAgIHRoaXMuaHVkU3BlZWRWYWwudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHNwZWVkTXMpfSBtL3NgO1xuICAgIH1cblxuICAgIC8vIFN0YWxsICYgR3VzdCBiYW5uZXJzXG4gICAgdGhpcy5zdGFsbEJhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhbWV0cmljcy5pc1N0YWxsZWQpO1xuICAgIGlmIChNYXRoLmFicyhndXN0RGVnKSA+IDAuNDUpIHtcbiAgICAgIGNvbnN0IGRpciA9IGd1c3REZWcgPiAwID8gJ1VQV0FSRCcgOiAnRE9XTldBUkQnO1xuICAgICAgdGhpcy5ndXN0QmFubmVyLnRleHRDb250ZW50ID0gYENST1NTLVdJTkQgR1VTVDogJHtndXN0RGVnID4gMCA/ICcrJyA6ICcnfSR7Z3VzdERlZy50b0ZpeGVkKDEpfVx1MDBCMCAoJHtkaXJ9KWA7XG4gICAgICB0aGlzLmd1c3RCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZ3VzdEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBMYW1pbmFyIGxvY2staW4gcHJvZ3Jlc3MgYmFyXG4gICAgaWYgKGNoYWxsZW5nZS50aW1lTGltaXRTZWMgPiAwICYmIGhvbGRQcm9ncmVzcyA+IDAuMDEpIHtcbiAgICAgIHRoaXMuaG9sZFByb2dyZXNzQm94LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5ob2xkQmFyRmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgubWluKDEwMCwgaG9sZFByb2dyZXNzICogMTAwKX0lYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5ob2xkUHJvZ3Jlc3NCb3guY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNob3dSZXN1bHQoXG4gICAgd29uOiBib29sZWFuLFxuICAgIGNoYWxsZW5nZTogQ2hhbGxlbmdlQ29uZmlnLFxuICAgIG1ldHJpY3M6IEFlcm9NZXRyaWNzLFxuICAgIHRpbWVSZW1haW5pbmc6IG51bWJlcixcbiAgICBzY29yZUVhcm5lZDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIHRoaXMucmVzdWx0S2lja2VyLnRleHRDb250ZW50ID0gd29uID8gJ1dJTkQgVFVOTkVMIFRFU1QgUEFTU0VEJyA6ICdURVNUIFRJTUVSIEVYUElSRUQnO1xuICAgIHRoaXMucmVzdWx0VGl0bGUudGV4dENvbnRlbnQgPSB3b24gPyBgJHtjaGFsbGVuZ2UudGl0bGV9IE1hc3RlcmVkIWAgOiAnVHVyYnVsZW5jZSBIZWxkIE9uISc7XG4gICAgdGhpcy5yZXN1bHRCb2R5LnRleHRDb250ZW50ID0gd29uXG4gICAgICA/IGBTbW9vdGggY3lhbiBsYW1pbmFyIGZsb3cgbG9ja2VkIGluIHdpdGggJHt0aW1lUmVtYWluaW5nLnRvRml4ZWQoMSl9cyB0byBzcGFyZSEgWW91ciBzY3VscHRlZCBwcm9maWxlIHNsYXNoZWQgZHJhZyBhbmQgc3RhYmlsaXplZCB0aGUgd2FrZS5gXG4gICAgICA6IGBZb3VyIHNoYXBlIHN0aWxsIGhhZCB0b28gbXVjaCBkcmFnIG9yIHN0YWxsIHdoZW4gdGhlIHR1bm5lbCB0aW1lciByYW4gb3V0LiBUcnkgcm91bmRpbmcgdGhlIG5vc2UgYW5kIHRhcGVyaW5nIHRoZSB0YWlsIG1vcmUgc21vb3RobHkhYDtcblxuICAgIGNvbnN0IHN0YXRzOiBBcnJheTx7IGxhYmVsOiBzdHJpbmc7IHZhbDogc3RyaW5nIH0+ID0gW1xuICAgICAgeyBsYWJlbDogJ0ZpbmFsIERyYWcgQ2QnLCB2YWw6IG1ldHJpY3MuY2QudG9GaXhlZCgyKSB9LFxuICAgICAgeyBsYWJlbDogJ0Zsb3cgU3RhdGUnLCB2YWw6IG1ldHJpY3MuZmxvd1N0YXRlLnRvVXBwZXJDYXNlKCkgfSxcbiAgICBdO1xuICAgIGlmIChjaGFsbGVuZ2UudGFyZ2V0TEQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgc3RhdHMucHVzaCh7IGxhYmVsOiAnTGlmdCAvIERyYWcnLCB2YWw6IGAke21ldHJpY3MubGlmdFRvRHJhZy50b0ZpeGVkKDEpfWAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHN0YXRzLnB1c2goeyBsYWJlbDogJ1RpbWUgTGVmdCcsIHZhbDogYCR7TWF0aC5tYXgoMCwgdGltZVJlbWFpbmluZykudG9GaXhlZCgxKX1zYCB9KTtcbiAgICB9XG4gICAgaWYgKHdvbikge1xuICAgICAgc3RhdHMucHVzaCh7IGxhYmVsOiAnTGFiIFNjb3JlJywgdmFsOiBgKyR7c2NvcmVFYXJuZWR9YCB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnJlc3VsdFN0YXRzLmlubmVySFRNTCA9IHN0YXRzXG4gICAgICAubWFwKFxuICAgICAgICAocykgPT4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZXN1bHQtc3RhdFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJlc3VsdC1zdGF0LWxhYmVsXCI+JHtzLmxhYmVsfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJlc3VsdC1zdGF0LXZhbFwiPiR7cy52YWx9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGBcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMucmVzdWx0VGFrZWF3YXkudGV4dENvbnRlbnQgPSBjaGFsbGVuZ2UudGFrZWF3YXk7XG5cbiAgICBjb25zdCBpc0xhc3RDaGFsbGVuZ2UgPSBjaGFsbGVuZ2UuaW5kZXggPj0gQ0hBTExFTkdFUy5sZW5ndGggLSAxO1xuICAgIHRoaXMuYnRuUmVzdWx0TmV4dC50ZXh0Q29udGVudCA9IHdvblxuICAgICAgPyBpc0xhc3RDaGFsbGVuZ2VcbiAgICAgICAgPyAnQmFjayB0byBNZW51J1xuICAgICAgICA6IGNoYWxsZW5nZS5pbmRleCA9PT0gMlxuICAgICAgICAgID8gJ09wZW4gRnJlZSBMYWInXG4gICAgICAgICAgOiAnTmV4dCBDaGFsbGVuZ2UnXG4gICAgICA6ICdUcnkgQWdhaW4nO1xuXG4gICAgdGhpcy5yZXN1bHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVBQUksUUFBUSxRQUFRLFFBQVEsT0FBVyxRQUFPO0FBQzlDLGFBQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN2QixRQUFRO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxRQUFJO0FBQ0YsVUFBSSxVQUFVLFFBQVc7QUFDdkIsbUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFVBQUksZUFBZSxRQUFXO0FBQzVCLG1CQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxNQUNsRDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixjQUFNLFFBQVEsTUFBTTtBQUFBLFVBQWdCO0FBQUEsVUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsUUFDbEM7QUFDQSxlQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLE1BQ2hFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFdBQU8saUJBQWlCLEtBQUssWUFBWTtBQUFBLEVBQzNDO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixlQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNyRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxzQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFdBQU87QUFBQSxFQUNUO0FBb0JBLFdBQVMsNkJBQ1AsTUFDQSxTQUNNO0FBQ04sUUFBSSxTQUFTLFVBQWEsU0FBUyxLQUFNO0FBQ3pDLFFBQUksUUFBUSxLQUFLO0FBQ2Ysd0JBQWtCLFFBQVEsS0FBSyxJQUFJO0FBQUEsSUFDckMsV0FBVyxPQUFPLFNBQVMsWUFBWSxDQUFDLE1BQU0sUUFBUSxJQUFJLEdBQUc7QUFDM0QsaUJBQVcsQ0FBQyxHQUFHLENBQUMsS0FBSyxPQUFPLFFBQVEsSUFBK0IsR0FBRztBQUNwRSxZQUFJLE1BQU0sT0FBVyxtQkFBa0IsR0FBRyxDQUFDO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLGlCQUFlLHNCQUNiLE1BQ0EsU0FDZTtBQUNmLFFBQUksU0FBUyxVQUFhLFNBQVMsS0FBTTtBQUN6QyxRQUFJLFFBQVEsS0FBSztBQUNmLFlBQU0sVUFBVSxRQUFRLEtBQUssSUFBSTtBQUFBLElBQ25DLFdBQVcsT0FBTyxTQUFTLFlBQVksQ0FBQyxNQUFNLFFBQVEsSUFBSSxHQUFHO0FBQzNELFlBQU0sUUFBUTtBQUFBLFFBQ1osT0FBTyxRQUFRLElBQStCLEVBQzNDLE9BQU8sQ0FBQyxDQUFDLEVBQUUsQ0FBQyxNQUFNLE1BQU0sTUFBUyxFQUNqQyxJQUFJLENBQUMsQ0FBQyxHQUFHLENBQUMsTUFBTSxVQUFVLEdBQUcsQ0FBQyxDQUFDO0FBQUEsTUFDcEM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQU9PLFdBQVMsaUJBQ2QsVUFDQSxVQUEyQixDQUFDLEdBQ2hCO0FBQ1osVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsY0FBYyxDQUFDLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUN6RCxhQUFPLFFBQVEsV0FBVyxPQUFPLFdBQVc7QUFDMUMsY0FBTSxPQUFPLE1BQU0sU0FBUyxNQUFNO0FBQ2xDLFlBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGdCQUFNLHNCQUFzQixNQUFNLE9BQU87QUFDekMsaUJBQU87QUFBQSxRQUNUO0FBSUEscUNBQTZCLE1BQU0sT0FBTztBQUMxQyxlQUFPO0FBQUEsTUFDVCxHQUFHLE9BQU87QUFBQSxJQUNaO0FBRUEsUUFBSSxXQUFXO0FBQ2YsVUFBTSxNQUFNLE9BQU8sV0FBbUI7QUFDcEMsVUFBSSxTQUFVO0FBQ2QsVUFBSTtBQUNGLGNBQU0sT0FBTyxNQUFNLFNBQVMsTUFBTTtBQUNsQyxjQUFNLHNCQUFzQixNQUFNLE9BQU87QUFBQSxNQUMzQyxTQUFTLE9BQU87QUFDZCxnQkFBUSxNQUFNLHdCQUF3QixLQUFLO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sZUFBZSxFQUFDLFFBQVEsTUFBTSxPQUFNO0FBQzFDLFVBQU0sTUFBTyxXQUFxQztBQUNsRCxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsU0FBSztBQUFBLE1BQ0g7QUFBQSxNQUNBLE1BQU07QUFDSixZQUFJLEtBQUssb0JBQW9CLFNBQVUsTUFBSyxJQUFJLGtCQUFrQjtBQUFBLE1BQ3BFO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFDQSxTQUFLLGlCQUFpQixZQUFZLE1BQU0sS0FBSyxJQUFJLFVBQVUsR0FBRyxZQUFZO0FBRTFFLFVBQU0sY0FBYyxRQUFRLGNBQWM7QUFDMUMsUUFBSSxRQUErQztBQUNuRCxRQUFJLE9BQU8sU0FBUyxXQUFXLEtBQUssY0FBYyxHQUFHO0FBQ25ELFlBQU0sWUFBWSxLQUFLLElBQUksS0FBTSxXQUFXO0FBQzVDLGNBQVEsWUFBWSxNQUFNLEtBQUssSUFBSSxVQUFVLEdBQUcsU0FBUztBQUFBLElBQzNEO0FBRUEsV0FBTyxNQUFNO0FBQ1gsaUJBQVc7QUFDWCxZQUFNLE1BQU07QUFDWixVQUFJLFVBQVUsS0FBTSxlQUFjLEtBQUs7QUFBQSxJQUN6QztBQUFBLEVBQ0Y7OztBQ3ZNQSxXQUFTLFFBQVEsR0FBbUI7QUFDbEMsV0FBTyxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQyxJQUFJO0FBQUEsRUFDNUQ7QUFFQSxpQkFBZSxjQUFjLEtBQXNDO0FBQ2pFLFVBQU0sTUFBTSxNQUFNLFVBQTBCLEtBQUssSUFBSTtBQUNyRCxXQUFPLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFBQSxFQUMxQztBQUVBLFdBQVMsZUFBZSxLQUFhLE9BQXNCO0FBQ3pELFNBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUdPLFdBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFVBQU0saUJBQWlCLFFBQVE7QUFDL0IsVUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxVQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELFFBQUksTUFBMkI7QUFDL0IsUUFBSSxhQUE4QjtBQUNsQyxRQUFJLFVBQTJCO0FBQy9CLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxXQUFXO0FBQ2YsUUFBSSxvQkFBb0I7QUFFeEIsVUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFVBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxVQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsVUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxVQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxVQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsUUFBSSxhQUlPO0FBQ1gsUUFBSSxhQUF5RDtBQUM3RCxRQUFJLGdCQUErQjtBQUNuQyxRQUFJLGdCQUFnQjtBQUVwQixRQUFJLGdCQUFnQjtBQUNsQixXQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFlBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxrQkFBUTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFlBQWtCO0FBQ3pCLFVBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLElBQ3BDO0FBRUEsYUFBUyxnQkFBcUM7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFDckIsVUFBSSxJQUFLLFFBQU87QUFDaEIsWUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLGNBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxZQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsZUFBTyxJQUFJLFNBQVM7QUFBQSxNQUN0QjtBQUNGLFVBQUk7QUFDRixjQUFNLEtBQUs7QUFDWCxxQkFBYSxJQUFJLFdBQVc7QUFDNUIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGtCQUFVLElBQUksV0FBVztBQUN6QixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLG1CQUFXLFFBQVEsSUFBSSxXQUFXO0FBQ2xDLGtCQUFVO0FBQ1YsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGNBQU07QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxXQUFXLEtBQWdEO0FBQ3hFLFVBQUk7QUFFRixjQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sR0FBRyxDQUFDO0FBQ25DLFlBQUksQ0FBQyxJQUFJLEdBQUksUUFBTztBQUNwQixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0IsUUFBUTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLGNBQWMsVUFBK0M7QUFDMUUsVUFBSSxTQUFVLFFBQU87QUFDckIsWUFBTSxTQUFTLFFBQVEsSUFBSSxRQUFRO0FBQ25DLFVBQUksT0FBUSxRQUFPO0FBQ25CLFlBQU0sV0FBVyxlQUFlLElBQUksUUFBUTtBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUVyQixZQUFNLFFBQVEsWUFBWTtBQUN4QixZQUFJO0FBQ0YsZ0JBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxjQUFJLGFBQWE7QUFDZixrQkFBTTtBQUNOLGdCQUFJLFNBQVUsUUFBTztBQUNyQixrQkFBTSxZQUFZLFFBQVEsSUFBSSxRQUFRO0FBQ3RDLGdCQUFJLFVBQVcsUUFBTztBQUFBLFVBQ3hCO0FBQ0EsZ0JBQU0sV0FBVyxjQUFjO0FBQy9CLGNBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsY0FBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLGNBQUksQ0FBQyxPQUFPO0FBQ1YsZ0JBQUksZUFBZSxJQUFJLFFBQVEsRUFBRyxRQUFPO0FBQ3pDLGtCQUFNLFVBQVUsTUFBTSxXQUFXLFFBQVE7QUFDekMsZ0JBQUksQ0FBQyxXQUFXLFNBQVUsUUFBTztBQUNqQyxvQkFBUTtBQUFBLFVBQ1Y7QUFFQSxnQkFBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxjQUFJLFNBQVUsUUFBTztBQUNyQixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsa0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsaUJBQU87QUFBQSxRQUNULFFBQVE7QUFDTixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsaUJBQU87QUFBQSxRQUNULFVBQUU7QUFDQSx5QkFBZSxPQUFPLFFBQVE7QUFBQSxRQUNoQztBQUFBLE1BQ0YsR0FBRztBQUNILHFCQUFlLElBQUksVUFBVSxJQUFJO0FBQ2pDLGFBQU87QUFBQSxJQUNUO0FBRUEsYUFBUyxRQUFRLFNBQVMsR0FBUztBQUNqQztBQUNBLG1CQUFhO0FBQ2Isc0JBQWdCO0FBQ2hCLFVBQUksQ0FBQyxXQUFZO0FBQ2pCLFlBQU0sU0FBUztBQUNmLG1CQUFhO0FBQ2IsVUFBSTtBQUNGLFlBQUksU0FBUyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUsseUJBQXlCO0FBQ2pFLGdCQUFNLElBQUksSUFBSTtBQUNkLGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsQ0FBQztBQUMxQyxpQkFBTyxLQUFLLEtBQUssaUJBQWlCLE9BQU8sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUMzRCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsaUJBQU8sT0FBTyxLQUFLLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDdEMsT0FBTztBQUNMLGlCQUFPLE9BQU8sS0FBSztBQUFBLFFBQ3JCO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxhQUFTLFlBQVksS0FBYSxNQUFzQixLQUFtQjtBQUN6RSxzQkFBZ0I7QUFDaEIsV0FBSyxjQUFjLEdBQUcsRUFBRSxLQUFLLENBQUMsV0FBVztBQUN2QyxZQUFJLFFBQVEsaUJBQWlCLGtCQUFrQixLQUFLO0FBQ2xELDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxZQUFZLFFBQVEsaUJBQWlCLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxTQUFTO0FBQ3BFO0FBQUEsUUFDRjtBQUNBLFlBQUksSUFBSSxVQUFVLGFBQWE7QUFDN0IsdUJBQWEsRUFBQyxLQUFLLEtBQUk7QUFDdkI7QUFBQSxRQUNGO0FBQ0EsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBTSxZQUFZLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sT0FBTyxLQUFLLFFBQVE7QUFDM0IsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQzNDLFlBQUksU0FBUyxLQUFLLEtBQUssS0FBSyx5QkFBeUI7QUFDbkQsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsZUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDaEUsT0FBTztBQUNMLGVBQUssS0FBSyxRQUFRO0FBQUEsUUFDcEI7QUFDQSxlQUFPLFVBQVUsTUFBTTtBQUNyQixjQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHlCQUFhO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLE1BQU07QUFDYixxQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFVBQUksU0FBVTtBQUNkLFVBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsY0FBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixZQUFNLE1BQU0sRUFBRTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLHFCQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxNQUNGO0FBQ0Esa0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxJQUNqQztBQUVBLG1CQUFlLFNBQXdCO0FBQ3JDLFVBQUksU0FBVTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxTQUFVO0FBQ2YsVUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxZQUFJO0FBQ0YsZ0JBQU0sU0FBUyxPQUFPO0FBQUEsUUFDeEIsUUFBUTtBQUNOO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsVUFBVSxXQUFXO0FBQ2hDLGNBQU0sTUFBTTtBQUNaLFlBQUksY0FBYyxDQUFDLFVBQVU7QUFDM0IsZ0JBQU0sRUFBQyxLQUFLLEtBQUksSUFBSTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZLEtBQUssTUFBTSxhQUFhO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsUUFBSSxLQUFLLGtCQUFrQjtBQUN6QixZQUFNLFlBQVksTUFBTTtBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsVUFBSSxpQkFBaUIsZUFBZSxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUNyRSxVQUFJLGlCQUFpQixXQUFXLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxXQUFPO0FBQUEsTUFDTCxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQTtBQUFBLE1BQ0EsTUFBTSxLQUFLLFFBQVE7QUFDakIsWUFBSSxTQUFVLFFBQU8sRUFBQyxRQUFRLENBQUMsR0FBRyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUM7QUFDN0QsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFFBQVE7QUFBQSxVQUNaLE9BQU8sUUFBUSxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsS0FBSyxHQUFHLE1BQU07QUFDekMsMkJBQWUsSUFBSSxHQUFHO0FBQ3RCLGtCQUFNLFFBQVEsWUFBWTtBQUN4QixvQkFBTSxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2xDLGtCQUFJLENBQUMsU0FBUyxVQUFVO0FBQ3RCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRjtBQUNBLGtCQUFJLEtBQUs7QUFDUCxvQkFBSTtBQUNGLHdCQUFNLE1BQU0sTUFBTSxJQUFJLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3BELHNCQUFJLFVBQVU7QUFDWiwyQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGtCQUNGO0FBQ0EsMEJBQVEsSUFBSSxLQUFLLEdBQUc7QUFDcEIseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRixRQUFRO0FBQ04seUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFDQSx1QkFBUyxJQUFJLEtBQUssS0FBSztBQUN2QixxQkFBTyxLQUFLLEdBQUc7QUFBQSxZQUNqQixHQUFHO0FBQ0gsa0JBQU0sVUFBVSxLQUFLLFFBQVEsTUFBTTtBQUNqQyxrQkFBSSxhQUFhLElBQUksR0FBRyxNQUFNLFNBQVM7QUFDckMsNkJBQWEsT0FBTyxHQUFHO0FBQUEsY0FDekI7QUFBQSxZQUNGLENBQUM7QUFDRCx5QkFBYSxJQUFJLEtBQUssT0FBTztBQUM3QixtQkFBTztBQUFBLFVBQ1QsQ0FBQztBQUFBLFFBQ0g7QUFDQSxlQUFPLEVBQUMsUUFBUSxPQUFNO0FBQUEsTUFDeEI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsUUFBUSxVQUFVLE9BQU8sQ0FBQyxHQUFHO0FBQzNCLFlBQUksWUFBWSxNQUFPO0FBQ3ZCLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxlQUFlLENBQUMsUUFBUztBQUM3RCxjQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFlBQUksU0FBUyxLQUFLLFNBQVMsVUFBYSxJQUFJLE9BQU8sT0FBUTtBQUMzRCxrQkFBVSxJQUFJLFVBQVUsQ0FBQztBQUV6QixhQUFLLGNBQWMsUUFBUSxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQzVDLGNBQUksWUFBWSxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxRQUFTO0FBQ3RELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsaUJBQU8sU0FBUztBQUNoQixnQkFBTSxXQUFXLEtBQUssUUFBUTtBQUM5QixnQkFBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixjQUFJLE9BQU8sY0FBYztBQUN2QixtQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsVUFDUjtBQUNBLGVBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFPLE1BQU07QUFBQSxRQUNmLENBQUM7QUFBQSxNQUNIO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFDYiw0QkFBb0I7QUFDcEIsZ0JBQVEsUUFBUSxJQUFJO0FBQ3BCLGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLE1BQzFEO0FBQUEsTUFDQSxhQUFhO0FBQ1gsNEJBQW9CO0FBQ3BCLGdCQUFRLENBQUM7QUFDVCxrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFDeEQsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUFBLE1BQ2YsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsbUJBQVc7QUFDWCxnQkFBUTtBQUNSLGNBQU0sTUFBTTtBQUNaLGNBQU0sVUFBVTtBQUNoQixjQUFNO0FBQ04scUJBQWE7QUFDYixrQkFBVTtBQUNWLGtCQUFVO0FBQ1YsYUFBSyxTQUFTLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxRQUFDLENBQUM7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUMxYk8sTUFBTSxnQkFBNkM7QUFBQSxJQUN4RCxtQkFBbUI7QUFBQSxNQUNqQixJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixLQUFLO0FBQUEsTUFDTCxXQUFXO0FBQUEsTUFDWCxhQUFhO0FBQUEsSUFDZjtBQUFBLElBQ0EsWUFBWTtBQUFBLE1BQ1YsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sS0FBSztBQUFBLE1BQ0wsV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLElBQ2Y7QUFBQSxJQUNBLGdCQUFnQjtBQUFBLE1BQ2QsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sS0FBSztBQUFBLE1BQ0wsV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLElBQ2Y7QUFBQSxFQUNGO0FBRU8sTUFBTSxtQkFBMEQ7QUFBQSxJQUNyRTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxJQUNSO0FBQUEsRUFDRjtBQUVPLE1BQU0saUJBQWlDO0FBQUEsSUFDNUM7QUFBQSxNQUNFLEtBQUs7QUFBQSxNQUNMLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsS0FBSztBQUFBLE1BQ0wsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxLQUFLO0FBQUEsTUFDTCxNQUFNO0FBQUEsSUFDUjtBQUFBLEVBQ0Y7QUFFQSxNQUFNLG1CQUE4QjtBQUFBLElBQ2xDLEVBQUUsR0FBRyxPQUFPLEdBQUcsRUFBSTtBQUFBLElBQ25CLEVBQUUsR0FBRyxPQUFPLEdBQUcsTUFBTTtBQUFBLElBQ3JCLEVBQUUsR0FBRyxNQUFNLEdBQUcsTUFBTTtBQUFBLElBQ3BCLEVBQUUsR0FBRyxNQUFNLEdBQUcsRUFBSTtBQUFBLElBQ2xCLEVBQUUsR0FBRyxNQUFNLEdBQUcsS0FBSztBQUFBLElBQ25CLEVBQUUsR0FBRyxPQUFPLEdBQUcsS0FBSztBQUFBLEVBQ3RCO0FBRUEsTUFBTSxpQkFBNEI7QUFBQSxJQUNoQyxFQUFFLEdBQUcsT0FBTyxHQUFHLEtBQUs7QUFBQSxJQUNwQixFQUFFLEdBQUcsT0FBTyxHQUFHLE1BQU07QUFBQSxJQUNyQixFQUFFLEdBQUcsTUFBTSxHQUFHLE1BQU07QUFBQSxJQUNwQixFQUFFLEdBQUcsTUFBTSxHQUFHLEtBQUs7QUFBQSxJQUNuQixFQUFFLEdBQUcsTUFBTSxHQUFHLEtBQUs7QUFBQSxJQUNuQixFQUFFLEdBQUcsT0FBTyxHQUFHLEtBQUs7QUFBQSxFQUN0QjtBQUVBLE1BQU0sZUFBMEI7QUFBQSxJQUM5QixFQUFFLEdBQUcsT0FBTyxHQUFHLEtBQUs7QUFBQSxJQUNwQixFQUFFLEdBQUcsT0FBTyxHQUFHLE1BQU07QUFBQSxJQUNyQixFQUFFLEdBQUcsTUFBTSxHQUFHLE1BQU07QUFBQSxJQUNwQixFQUFFLEdBQUcsTUFBTSxHQUFHLEtBQUs7QUFBQSxJQUNuQixFQUFFLEdBQUcsTUFBTSxHQUFHLEtBQUs7QUFBQSxJQUNuQixFQUFFLEdBQUcsT0FBTyxHQUFHLEtBQUs7QUFBQSxFQUN0QjtBQUVPLE1BQU0sYUFBZ0M7QUFBQSxJQUMzQztBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsV0FBVztBQUFBLE1BQ1gsa0JBQWtCO0FBQUEsTUFDbEIsY0FBYztBQUFBLE1BQ2QsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLE1BQ1osWUFBWTtBQUFBLE1BQ1osYUFBYTtBQUFBLE1BQ2IsWUFBWTtBQUFBLE1BQ1osaUJBQWlCO0FBQUEsTUFDakIsZ0JBQWdCO0FBQUEsTUFDaEIsYUFBYTtBQUFBLE1BQ2IsZUFBZTtBQUFBLFFBQ2IsRUFBRSxJQUFJLE1BQU0sT0FBTyxRQUFRLEdBQUcsT0FBTyxHQUFHLEdBQUssTUFBTSxPQUFPLE1BQU0sT0FBTyxNQUFNLE9BQU8sTUFBTSxLQUFLO0FBQUEsUUFDL0YsRUFBRSxJQUFJLE1BQU0sT0FBTyxhQUFhLEdBQUcsT0FBTyxHQUFHLE9BQU8sTUFBTSxPQUFPLE1BQU0sTUFBTSxNQUFNLE9BQU8sTUFBTSxNQUFNO0FBQUEsUUFDdEcsRUFBRSxJQUFJLE1BQU0sT0FBTyxZQUFZLEdBQUcsTUFBTSxHQUFHLE9BQU8sTUFBTSxNQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sTUFBTSxNQUFNO0FBQUEsUUFDbkcsRUFBRSxJQUFJLE1BQU0sT0FBTyxRQUFRLEdBQUcsTUFBTSxHQUFHLEdBQUssTUFBTSxNQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sTUFBTSxLQUFLO0FBQUEsUUFDNUYsRUFBRSxJQUFJLE1BQU0sT0FBTyxlQUFlLEdBQUcsTUFBTSxHQUFHLE1BQU0sTUFBTSxNQUFNLE1BQU0sTUFBTSxNQUFNLE1BQU0sTUFBTSxLQUFLO0FBQUEsUUFDbkcsRUFBRSxJQUFJLE1BQU0sT0FBTyxnQkFBZ0IsR0FBRyxPQUFPLEdBQUcsTUFBTSxNQUFNLE9BQU8sTUFBTSxNQUFNLE1BQU0sTUFBTSxNQUFNLEtBQUs7QUFBQSxNQUN4RztBQUFBLE1BQ0EsZUFBZTtBQUFBLE1BQ2YsWUFBWTtBQUFBLE1BQ1osaUJBQWlCLENBQUM7QUFBQSxNQUNsQixVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFdBQVc7QUFBQSxNQUNYLGtCQUFrQjtBQUFBLE1BQ2xCLGNBQWM7QUFBQSxNQUNkLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxNQUNaLGFBQWE7QUFBQSxNQUNiLFlBQVk7QUFBQSxNQUNaLGlCQUFpQjtBQUFBLE1BQ2pCLGFBQWE7QUFBQSxRQUNYLElBQUk7QUFBQSxRQUNKLElBQUk7QUFBQSxRQUNKLElBQUk7QUFBQSxRQUNKLElBQUk7QUFBQSxRQUNKLE9BQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxlQUFlO0FBQUEsUUFDYixFQUFFLElBQUksTUFBTSxPQUFPLFNBQVMsR0FBRyxPQUFPLEdBQUcsTUFBTSxNQUFNLE9BQU8sTUFBTSxPQUFPLE1BQU0sT0FBTyxNQUFNLEtBQUs7QUFBQSxRQUNqRyxFQUFFLElBQUksTUFBTSxPQUFPLFNBQVMsR0FBRyxPQUFPLEdBQUcsT0FBTyxNQUFNLE9BQU8sTUFBTSxPQUFPLE1BQU0sT0FBTyxNQUFNLE1BQU07QUFBQSxRQUNuRyxFQUFFLElBQUksTUFBTSxPQUFPLGNBQWMsR0FBRyxNQUFNLEdBQUcsT0FBTyxNQUFNLE1BQU0sTUFBTSxNQUFNLE1BQU0sT0FBTyxNQUFNLEtBQUs7QUFBQSxRQUNwRyxFQUFFLElBQUksTUFBTSxPQUFPLFlBQVksR0FBRyxNQUFNLEdBQUcsTUFBTSxNQUFNLE1BQU0sTUFBTSxNQUFNLE1BQU0sTUFBTSxNQUFNLEtBQUs7QUFBQSxRQUNoRyxFQUFFLElBQUksTUFBTSxPQUFPLGFBQWEsR0FBRyxNQUFNLEdBQUcsTUFBTSxNQUFNLE1BQU0sTUFBTSxLQUFLLE1BQU0sTUFBTSxNQUFNLEtBQUs7QUFBQSxRQUNoRyxFQUFFLElBQUksTUFBTSxPQUFPLGFBQWEsR0FBRyxPQUFPLEdBQUcsTUFBTSxNQUFNLE9BQU8sTUFBTSxPQUFPLE1BQU0sTUFBTSxNQUFNLEtBQUs7QUFBQSxNQUN0RztBQUFBLE1BQ0EsZUFBZTtBQUFBLE1BQ2YsWUFBWTtBQUFBLE1BQ1osaUJBQWlCLENBQUMsWUFBWTtBQUFBLE1BQzlCLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsV0FBVztBQUFBLE1BQ1gsa0JBQWtCO0FBQUEsTUFDbEIsY0FBYztBQUFBLE1BQ2QsVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsZ0JBQWdCO0FBQUEsTUFDaEIsVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLE1BQ1osWUFBWTtBQUFBLE1BQ1osYUFBYTtBQUFBLE1BQ2IsWUFBWTtBQUFBLE1BQ1osaUJBQWlCO0FBQUEsTUFDakIsZUFBZTtBQUFBLFFBQ2IsRUFBRSxJQUFJLE1BQU0sT0FBTyxnQkFBZ0IsR0FBRyxPQUFPLEdBQUcsR0FBSyxNQUFNLE1BQU0sTUFBTSxNQUFNLE1BQU0sTUFBTSxNQUFNLElBQUk7QUFBQSxRQUNuRyxFQUFFLElBQUksTUFBTSxPQUFPLGVBQWUsR0FBRyxPQUFPLEdBQUcsT0FBTyxNQUFNLE9BQU8sTUFBTSxPQUFPLE1BQU0sT0FBTyxNQUFNLE1BQU07QUFBQSxRQUN6RyxFQUFFLElBQUksTUFBTSxPQUFPLGNBQWMsR0FBRyxNQUFNLEdBQUcsTUFBTyxNQUFNLE1BQU0sTUFBTSxNQUFNLE1BQU0sT0FBTyxNQUFNLE1BQU07QUFBQSxRQUNyRyxFQUFFLElBQUksTUFBTSxPQUFPLGlCQUFpQixHQUFHLE1BQU0sR0FBRyxNQUFNLE1BQU0sTUFBTSxNQUFNLE1BQU0sTUFBTSxNQUFNLE1BQU0sS0FBSztBQUFBLFFBQ3JHLEVBQUUsSUFBSSxNQUFNLE9BQU8sY0FBYyxHQUFHLE1BQU0sR0FBRyxNQUFNLE1BQU0sTUFBTSxNQUFNLE1BQU0sTUFBTSxPQUFPLE1BQU0sSUFBSTtBQUFBLFFBQ2xHLEVBQUUsSUFBSSxNQUFNLE9BQU8sZUFBZSxHQUFHLE9BQU8sR0FBRyxNQUFNLE1BQU0sT0FBTyxNQUFNLE9BQU8sTUFBTSxPQUFPLE1BQU0sSUFBSTtBQUFBLE1BQ3hHO0FBQUEsTUFDQSxlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixpQkFBaUIsQ0FBQyxnQkFBZ0I7QUFBQSxNQUNsQyxVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFdBQVc7QUFBQSxNQUNYLGtCQUFrQjtBQUFBLE1BQ2xCLGNBQWM7QUFBQSxNQUNkLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxNQUNaLG1CQUFtQjtBQUFBLE1BQ25CLGFBQWE7QUFBQSxNQUNiLFlBQVk7QUFBQSxNQUNaLGlCQUFpQjtBQUFBLE1BQ2pCLGVBQWUsYUFBYSxJQUFJLENBQUMsSUFBSSxRQUFRO0FBQzNDLGNBQU0sT0FBTztBQUFBLFVBQ1gsRUFBRSxJQUFJLE1BQU0sT0FBTyxnQkFBZ0IsTUFBTSxNQUFNLE1BQU0sT0FBTyxNQUFNLE9BQU8sTUFBTSxLQUFLO0FBQUEsVUFDcEYsRUFBRSxJQUFJLE1BQU0sT0FBTyxlQUFlLE1BQU0sT0FBTyxNQUFNLE9BQU8sTUFBTSxPQUFPLE1BQU0sTUFBTTtBQUFBLFVBQ3JGLEVBQUUsSUFBSSxNQUFNLE9BQU8sY0FBYyxNQUFNLE1BQU0sTUFBTSxNQUFNLE1BQU0sT0FBTyxNQUFNLE1BQU07QUFBQSxVQUNsRixFQUFFLElBQUksTUFBTSxPQUFPLGlCQUFpQixNQUFNLE1BQU0sTUFBTSxNQUFNLE1BQU0sT0FBTyxNQUFNLEtBQUs7QUFBQSxVQUNwRixFQUFFLElBQUksTUFBTSxPQUFPLGNBQWMsTUFBTSxNQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sTUFBTSxLQUFLO0FBQUEsVUFDakYsRUFBRSxJQUFJLE1BQU0sT0FBTyxlQUFlLE1BQU0sT0FBTyxNQUFNLE9BQU8sTUFBTSxPQUFPLE1BQU0sS0FBSztBQUFBLFFBQ3RGLEVBQUUsR0FBRztBQUNMLGVBQU8sRUFBRSxHQUFHLE1BQU0sR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxNQUNyQyxDQUFDO0FBQUEsTUFDRCxlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixpQkFBaUIsQ0FBQztBQUFBLE1BQ2xCLFVBQVU7QUFBQSxJQUNaO0FBQUEsRUFDRjtBQUVPLFdBQVMsaUJBQWlCLElBQTZCO0FBQzVELFdBQU8sV0FBVyxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sRUFBRSxLQUFLLFdBQVcsQ0FBQztBQUFBLEVBQzVEOzs7QUM1T0Esc0JBQW1COzs7QUNLWixXQUFTLG1CQUFtQixRQUFtQixvQkFBb0IsSUFBZTtBQUN2RixVQUFNLElBQUksT0FBTztBQUNqQixRQUFJLElBQUksRUFBRyxRQUFPLENBQUMsR0FBRyxNQUFNO0FBQzVCLFVBQU0sU0FBb0IsQ0FBQztBQUMzQixhQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixZQUFNLEtBQUssUUFBUSxJQUFJLElBQUksS0FBSyxDQUFDO0FBQ2pDLFlBQU0sS0FBSyxPQUFPLENBQUM7QUFDbkIsWUFBTSxLQUFLLFFBQVEsSUFBSSxLQUFLLENBQUM7QUFDN0IsWUFBTSxLQUFLLFFBQVEsSUFBSSxLQUFLLENBQUM7QUFDN0IsZUFBUyxJQUFJLEdBQUcsSUFBSSxtQkFBbUIsS0FBSztBQUMxQyxjQUFNLElBQUksSUFBSTtBQUNkLGNBQU0sS0FBSyxJQUFJO0FBQ2YsY0FBTSxLQUFLLEtBQUs7QUFDaEIsY0FBTSxJQUNKLE9BQ0MsSUFBSSxHQUFHLEtBQ0wsQ0FBQyxHQUFHLElBQUksR0FBRyxLQUFLLEtBQ2hCLElBQUksR0FBRyxJQUFJLElBQUksR0FBRyxJQUFJLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSyxNQUN6QyxDQUFDLEdBQUcsSUFBSSxJQUFJLEdBQUcsSUFBSSxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDM0MsY0FBTSxJQUNKLE9BQ0MsSUFBSSxHQUFHLEtBQ0wsQ0FBQyxHQUFHLElBQUksR0FBRyxLQUFLLEtBQ2hCLElBQUksR0FBRyxJQUFJLElBQUksR0FBRyxJQUFJLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSyxNQUN6QyxDQUFDLEdBQUcsSUFBSSxJQUFJLEdBQUcsSUFBSSxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDM0MsZUFBTyxLQUFLLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFBQSxNQUN0QjtBQUFBLElBQ0Y7QUFDQSxXQUFPO0FBQUEsRUFDVDtBQUtPLFdBQVMsa0JBQWtCLElBQWtCLE9BQWUsT0FBZSxTQUE2QjtBQUM3RyxRQUFJLElBQUksS0FBSyxJQUFJLEdBQUcsTUFBTSxLQUFLLElBQUksR0FBRyxNQUFNLEtBQUssQ0FBQztBQUNsRCxRQUFJLElBQUksS0FBSyxJQUFJLEdBQUcsTUFBTSxLQUFLLElBQUksR0FBRyxNQUFNLEtBQUssQ0FBQztBQUVsRCxRQUFJLFNBQVM7QUFDWCxZQUFNLE1BQU0sSUFBSSxRQUFRLE9BQU8sUUFBUSxLQUFLO0FBQzVDLFlBQU0sTUFBTSxJQUFJLFFBQVEsT0FBTyxRQUFRLEtBQUs7QUFDNUMsWUFBTSxTQUFTLEtBQUssS0FBSyxLQUFLO0FBQzlCLFVBQUksU0FBUyxLQUFPLFNBQVMsTUFBTTtBQUNqQyxjQUFNLFFBQVEsSUFBTSxLQUFLLEtBQUssTUFBTTtBQUNwQyxZQUFJLEtBQUssSUFBSSxHQUFHLE1BQU0sS0FBSyxJQUFJLEdBQUcsTUFBTSxRQUFRLEtBQUssS0FBSyxTQUFTLFFBQVEsS0FBSyxLQUFLLENBQUM7QUFDdEYsWUFBSSxLQUFLLElBQUksR0FBRyxNQUFNLEtBQUssSUFBSSxHQUFHLE1BQU0sUUFBUSxLQUFLLEtBQUssU0FBUyxRQUFRLEtBQUssS0FBSyxDQUFDO0FBQUEsTUFDeEY7QUFBQSxJQUNGO0FBRUEsT0FBRyxJQUFJO0FBQ1AsT0FBRyxJQUFJO0FBQUEsRUFDVDtBQVVPLFdBQVMsZUFBZSxJQUFhLFFBQXlCO0FBQ25FLFVBQU0sTUFBTyxTQUFTLEtBQUssS0FBTTtBQUNqQyxVQUFNLElBQUksS0FBSyxJQUFJLEdBQUc7QUFDdEIsVUFBTSxJQUFJLEtBQUssSUFBSSxHQUFHO0FBQ3RCLFdBQU87QUFBQSxNQUNMLEdBQUcsR0FBRyxJQUFJLElBQUksR0FBRyxJQUFJO0FBQUEsTUFDckIsR0FBRyxHQUFHLElBQUksSUFBSSxHQUFHLElBQUk7QUFBQSxJQUN2QjtBQUFBLEVBQ0Y7QUFFTyxXQUFTLHNCQUFzQixJQUFhLFFBQXlCO0FBQzFFLFdBQU8sZUFBZSxJQUFJLENBQUMsTUFBTTtBQUFBLEVBQ25DO0FBTU8sV0FBUyxxQkFDZCxRQUNBLFFBQ0EsU0FDQSxZQUNBLFdBQ2E7QUFDYixVQUFNLENBQUMsSUFBSSxJQUFJLElBQUksSUFBSSxJQUFJLEVBQUUsSUFBSTtBQUVqQyxVQUFNLFFBQVEsS0FBSyxJQUFJLEtBQUssR0FBRyxJQUFJLEdBQUcsQ0FBQztBQUN2QyxVQUFNLGlCQUFpQixLQUFLLElBQUksTUFBTSxHQUFHLElBQUksR0FBRyxDQUFDO0FBQ2pELFVBQU0sZ0JBQWdCLEtBQUssSUFBSSxNQUFNLEdBQUcsSUFBSSxHQUFHLENBQUM7QUFDaEQsVUFBTSxlQUFlLEtBQUssSUFBSSxnQkFBZ0IsYUFBYTtBQUMzRCxVQUFNLGlCQUFpQixlQUFlO0FBR3RDLFVBQU0sYUFBYSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQ2xDLFVBQU0sWUFBWSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQ2pDLFVBQU0sY0FBYyxHQUFHLElBQUksR0FBRyxLQUFLO0FBQ25DLFVBQU0sVUFBVSxjQUFjLFlBQVksWUFBWSxPQUFPO0FBRzdELFVBQU0sVUFBVSxLQUFLLElBQUksT0FBUSxHQUFHLElBQUksR0FBRyxLQUFLLE1BQU8sR0FBRyxDQUFDO0FBQzNELFVBQU0sWUFBYSxpQkFBaUIsTUFBTztBQUMzQyxVQUFNLGdCQUFnQixLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxPQUFPLEtBQUssSUFBSSxZQUFZLElBQUksSUFBSSxJQUFJLENBQUM7QUFDdkYsVUFBTSxtQkFBbUIsS0FBSyxJQUFJLEdBQUcsWUFBWSxJQUFJLElBQUk7QUFJekQsVUFBTSxVQUFVLEtBQUssSUFBSSxNQUFNLEdBQUcsS0FBTSxHQUFHLElBQUksR0FBRyxLQUFLLEdBQUk7QUFDM0QsVUFBTSxZQUFhLGdCQUFnQixNQUFPO0FBQzFDLFVBQU0sWUFBWSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxPQUFPLFlBQVksSUFBSSxDQUFDO0FBQ2xFLFVBQU0sbUJBQW1CLEtBQUssSUFBSSxHQUFHLFlBQVksSUFBSSxJQUFJO0FBR3pELFVBQU0sa0JBQWtCLEtBQUssSUFBSSxHQUFHLGdCQUFnQixpQkFBaUIsSUFBSSxJQUFJO0FBRzdFLFVBQU0saUJBQWlCLFVBQVUsT0FBTyxTQUFTLE9BQU8sVUFBVSxPQUFPLFdBQVcsT0FBTztBQUMzRixVQUFNLG1CQUFtQixLQUFLLElBQUksR0FBRyxpQkFBaUIsY0FBYyxJQUFJO0FBR3hFLFVBQU0sa0JBQWtCLEtBQUssSUFBSSxHQUFHLEtBQUssR0FBRyxJQUFJLEdBQUcsS0FBSyxHQUFHLElBQUk7QUFDL0QsVUFBTSxrQkFBa0IsS0FBSyxJQUFJLEdBQUcsS0FBSyxHQUFHLElBQUksR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUcvRCxVQUFNLGlCQUFpQixTQUFTLFVBQVUsT0FBTyxTQUFTLE9BQU87QUFDakUsVUFBTSxLQUFLO0FBQ1gsVUFBTSxpQkFBaUIsS0FBSyxJQUFJLEtBQU0sYUFBYSxpQkFBa0IsRUFBRTtBQUd2RSxVQUFNLGFBQWEsUUFBUSxRQUFRLEtBQUssSUFBSSxpQkFBaUIsS0FBSyxJQUFJO0FBR3RFLFVBQU0sZUFBZSxTQUFTO0FBQzlCLFVBQU0sWUFBWSxLQUFLLElBQUksWUFBWTtBQUd2QyxVQUFNLFVBQVUsS0FBSyxJQUFJLEtBQUssS0FBSyxNQUFNLGlCQUFpQixHQUFHLElBQUksR0FBRztBQUNwRSxVQUFNLGFBQWEsS0FBSztBQUFBLE1BQ3RCO0FBQUEsTUFDQSxLQUFLLElBQUksTUFBTSxPQUFPLFNBQVMsS0FBTyxnQkFBZ0IsTUFBTSxLQUFLLElBQUksR0FBRyxtQkFBbUIsQ0FBRyxJQUFJLFVBQVUsR0FBRztBQUFBLElBQ2pIO0FBRUEsVUFBTSxZQUFZLFlBQVk7QUFDOUIsVUFBTSxjQUFjLEtBQUssSUFBSSxHQUFHLFlBQVksVUFBVTtBQUd0RCxVQUFNLGNBQWMsU0FBUztBQUM3QixVQUFNLFdBQVcsU0FBUyxlQUFlO0FBQ3pDLFFBQUksS0FBSztBQUNULFFBQUksV0FBVztBQUViLFlBQU0sV0FBVyxLQUFLLElBQUksQ0FBQyxjQUFjLElBQUk7QUFDN0MsV0FBSyxZQUFZLE9BQU8sT0FBTztBQUFBLElBQ2pDO0FBQ0EsU0FBSyxLQUFLLElBQUksTUFBTSxLQUFLLElBQUksTUFBTSxFQUFFLENBQUM7QUFHdEMsVUFBTSxTQUFVLGVBQWUsS0FBSyxLQUFNO0FBQzFDLFVBQU0sWUFBWSxRQUFRLEtBQUssS0FBSyxPQUFPLEtBQUssSUFBSSxNQUFNLElBQUksS0FBSyxJQUFJLE1BQU07QUFDN0UsVUFBTSxVQUFVLFlBQVksT0FBTyxjQUFjLFFBQVE7QUFHekQsVUFBTSxjQUFjLEtBQUssSUFBSSxPQUFPLElBQUksUUFBUyxNQUFNLFlBQVk7QUFFbkUsVUFBTSxRQUNKLGFBQ0EsbUJBQ0EsbUJBQ0Esa0JBQ0EsbUJBQ0Esa0JBQ0Esa0JBQ0EsWUFDQSxVQUNBO0FBRUYsVUFBTSxLQUFLLEtBQUssSUFBSSxPQUFPLEtBQUssSUFBSSxNQUFNLEtBQUssQ0FBQztBQUNoRCxVQUFNLGFBQWEsS0FBSyxLQUFLLElBQUksT0FBTyxFQUFFO0FBRzFDLFFBQUksY0FBYyxPQUFPLG1CQUFtQixPQUFPLGtCQUFrQixNQUFNLG1CQUFtQjtBQUM5RixRQUFJLFdBQVc7QUFDYixvQkFBYyxLQUFLLElBQUksYUFBYSxLQUFLLElBQUksTUFBTSxPQUFPLGNBQWMsSUFBSSxDQUFDO0FBQUEsSUFDL0UsV0FBVyxZQUFZLGFBQWEsS0FBSztBQUN2QyxzQkFBaUIsYUFBYSxhQUFhLFFBQVEsTUFBTztBQUFBLElBQzVEO0FBQ0Esa0JBQWMsS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLE1BQU0sV0FBVyxDQUFDO0FBR3hELFFBQUksa0JBQWtCLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxJQUFJLEtBQUssUUFBUSxJQUFJLENBQUM7QUFDakUsUUFBSSxXQUFXO0FBQ2Isd0JBQWtCLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxHQUFHLE9BQU8sY0FBYyxJQUFJLENBQUM7QUFBQSxJQUN6RTtBQUVBLFFBQUksWUFBdUI7QUFDM0IsUUFBSSxXQUFXO0FBQ2Isa0JBQVk7QUFBQSxJQUNkLFdBQVcsS0FBSyxLQUFLLElBQUksVUFBVSxXQUFXLE1BQU0sSUFBSSxHQUFHO0FBQ3pELGtCQUFZO0FBQUEsSUFDZCxXQUFXLEtBQUssVUFBVSxXQUFXLE1BQU07QUFDekMsa0JBQVk7QUFBQSxJQUNkLE9BQU87QUFDTCxrQkFBWTtBQUFBLElBQ2Q7QUFHQSxRQUFJLFlBQVksTUFBTSxVQUFVO0FBQ2hDLFFBQUksVUFBVSxlQUFlLFFBQVc7QUFDdEMsa0JBQVksYUFBYSxNQUFNLFVBQVU7QUFBQSxJQUMzQztBQUNBLFFBQUksVUFBVSxhQUFhLFFBQVc7QUFDcEMsa0JBQVksYUFBYSxjQUFjLFVBQVU7QUFBQSxJQUNuRDtBQUNBLFFBQUksVUFBVSxnQkFBZ0I7QUFDNUIsa0JBQVksYUFBYSxDQUFDO0FBQUEsSUFDNUI7QUFFQSxXQUFPO0FBQUEsTUFDTDtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQzVNTyxNQUFNLGNBQU4sTUFBa0I7QUFBQSxJQUNoQixjQUE0QixDQUFDO0FBQUEsSUFDN0IsU0FBdUIsQ0FBQztBQUFBLElBQ3hCLFlBQVk7QUFBQSxJQUNYLGFBQWE7QUFBQSxJQUNiLFdBQVc7QUFBQSxJQUVGLFlBQVk7QUFBQSxJQUNaLGlCQUFpQjtBQUFBLElBRWxDLGNBQWM7QUFDWixlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssV0FBVyxLQUFLO0FBQ3ZDLGNBQU0sSUFBSSxLQUFLLEtBQUssWUFBWTtBQUNoQyxjQUFNLFlBQVksUUFBUSxJQUFJO0FBQzlCLGNBQU0sUUFBMEIsQ0FBQztBQUNqQyxpQkFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLGdCQUFnQixLQUFLO0FBQzVDLGdCQUFNLEtBQUssRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHLFlBQVksR0FBRyxhQUFhLEVBQUUsQ0FBQztBQUFBLFFBQzFEO0FBQ0EsYUFBSyxZQUFZLEtBQUssRUFBRSxXQUFXLE1BQU0sQ0FBQztBQUFBLE1BQzVDO0FBQUEsSUFDRjtBQUFBLElBRVEsT0FBZTtBQUNyQixXQUFLLFdBQVksS0FBSyxXQUFXLFVBQVUsZUFBZ0I7QUFDM0QsYUFBTyxLQUFLLFdBQVc7QUFBQSxJQUN6QjtBQUFBLElBRU8sUUFBYztBQUNuQixXQUFLLFNBQVMsQ0FBQztBQUNmLFdBQUssWUFBWTtBQUNqQixXQUFLLGFBQWE7QUFBQSxJQUNwQjtBQUFBO0FBQUE7QUFBQTtBQUFBLElBS1Esa0JBQ04sY0FDQSxPQUNBLFFBQzhIO0FBQzlILFlBQU0sT0FBTztBQUNiLFlBQU0sU0FBUyxJQUFJLGFBQWEsSUFBSSxFQUFFLEtBQUssR0FBRztBQUM5QyxZQUFNLFNBQVMsSUFBSSxhQUFhLElBQUksRUFBRSxLQUFLLElBQUk7QUFDL0MsWUFBTSxTQUFTLElBQUksV0FBVyxJQUFJO0FBRWxDLFVBQUksT0FBTztBQUNYLFVBQUksT0FBTztBQUNYLGlCQUFXLEtBQUssY0FBYztBQUM1QixZQUFJLEVBQUUsSUFBSSxLQUFNLFFBQU8sRUFBRTtBQUN6QixZQUFJLEVBQUUsSUFBSSxLQUFNLFFBQU8sRUFBRTtBQUFBLE1BQzNCO0FBRUEsWUFBTSxPQUFPLEtBQUssSUFBSSxHQUFHLFNBQVMsS0FBSztBQUN2QyxZQUFNLElBQUksYUFBYTtBQUN2QixlQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixjQUFNLElBQUksYUFBYSxDQUFDO0FBQ3hCLGNBQU0sSUFBSSxjQUFjLElBQUksS0FBSyxDQUFDO0FBQ2xDLGNBQU0sUUFBUTtBQUNkLGlCQUFTLElBQUksR0FBRyxLQUFLLE9BQU8sS0FBSztBQUMvQixnQkFBTSxJQUFJLElBQUk7QUFDZCxnQkFBTSxLQUFLLEVBQUUsS0FBSyxFQUFFLElBQUksRUFBRSxLQUFLO0FBQy9CLGdCQUFNLEtBQUssRUFBRSxLQUFLLEVBQUUsSUFBSSxFQUFFLEtBQUs7QUFDL0IsZ0JBQU0sTUFBTSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksT0FBTyxHQUFHLEtBQUssT0FBUSxLQUFLLFNBQVMsUUFBUyxPQUFPLEVBQUUsQ0FBQyxDQUFDO0FBQzFGLGNBQUksS0FBSyxPQUFPLEdBQUcsRUFBRyxRQUFPLEdBQUcsSUFBSTtBQUNwQyxjQUFJLEtBQUssT0FBTyxHQUFHLEVBQUcsUUFBTyxHQUFHLElBQUk7QUFDcEMsaUJBQU8sR0FBRyxJQUFJO0FBQUEsUUFDaEI7QUFBQSxNQUNGO0FBRUEsYUFBTztBQUFBLFFBQ0w7QUFBQSxRQUNBO0FBQUEsUUFDQSxPQUFPLENBQUMsT0FBZTtBQUNyQixnQkFBTSxNQUFNLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxPQUFPLEdBQUcsS0FBSyxPQUFRLEtBQUssU0FBUyxRQUFTLE9BQU8sRUFBRSxDQUFDLENBQUM7QUFDMUYsaUJBQU8sT0FBTyxHQUFHLE1BQU07QUFBQSxRQUN6QjtBQUFBLFFBQ0EsT0FBTyxDQUFDLE9BQWU7QUFDckIsZ0JBQU0sTUFBTSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksT0FBTyxHQUFHLEtBQUssT0FBUSxLQUFLLFNBQVMsUUFBUyxPQUFPLEVBQUUsQ0FBQyxDQUFDO0FBQzFGLGlCQUFPLE9BQU8sR0FBRztBQUFBLFFBQ25CO0FBQUEsUUFDQSxPQUFPLENBQUMsT0FBZTtBQUNyQixnQkFBTSxNQUFNLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxPQUFPLEdBQUcsS0FBSyxPQUFRLEtBQUssU0FBUyxRQUFTLE9BQU8sRUFBRSxDQUFDLENBQUM7QUFDMUYsaUJBQU8sT0FBTyxHQUFHO0FBQUEsUUFDbkI7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRU8sT0FDTCxJQUNBLFFBQ0EsY0FDQSxTQUNBLFNBQ0EsWUFDTTtBQUNOLFlBQU0sWUFBWSxLQUFLLElBQUksS0FBSyxhQUFhLEVBQUU7QUFDL0MsV0FBSyxhQUFhLEtBQUssTUFBTTtBQUU3QixZQUFNLE1BQU0sS0FBSyxrQkFBa0IsY0FBYyxPQUFPLE9BQU8sT0FBTyxNQUFNO0FBQzVFLFlBQU0sVUFBVSxLQUFLLElBQUksSUFBSSxJQUFJLE9BQU8sSUFBSSxJQUFJO0FBQ2hELFlBQU0sWUFBWSxJQUFJLE9BQU8sVUFBVSxRQUFRO0FBQy9DLFlBQU0sVUFBVSxLQUFLLElBQUssVUFBVSxLQUFLLEtBQU0sR0FBRztBQUdsRCxlQUFTLEtBQUssR0FBRyxLQUFLLEtBQUssWUFBWSxRQUFRLE1BQU07QUFDbkQsY0FBTSxPQUFPLEtBQUssWUFBWSxFQUFFO0FBQ2hDLGNBQU0sUUFBUSxPQUFPLFVBQVUsS0FBSyxZQUFZLE9BQU87QUFDdkQsY0FBTSxjQUFjLEtBQUssWUFBWTtBQUVyQyxpQkFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLGdCQUFnQixLQUFLO0FBQzVDLGdCQUFNLElBQUksS0FBSyxLQUFLLGlCQUFpQjtBQUNyQyxnQkFBTSxLQUFLLE9BQU8sUUFBUSxLQUFLLE9BQU8sU0FBUyxPQUFPO0FBR3RELGdCQUFNLGVBQWUsS0FBSyxPQUFPLFdBQVcsVUFBVTtBQUN0RCxjQUFJLEtBQUssUUFBUTtBQUNqQixjQUFJLE9BQU87QUFDWCxjQUFJLGNBQWM7QUFHbEIsZ0JBQU0sV0FBVyxLQUFLLElBQUksT0FBTyxJQUFJLE9BQU8sS0FBSyxLQUFLLElBQUksT0FBTyxLQUFLLElBQUksT0FBTztBQUNqRixnQkFBTSxpQkFBaUIsVUFBVTtBQUNqQyxnQkFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLElBQUksV0FBVyxjQUFjO0FBR3ZELGdCQUFNLFdBQVcsS0FBSyxJQUFJLElBQUksTUFBTSxLQUFLLElBQUksSUFBSSxNQUFNLEVBQUUsQ0FBQztBQUMxRCxnQkFBTSxVQUFVLElBQUksTUFBTSxRQUFRLElBQUksSUFBSSxNQUFNLFFBQVEsSUFBSSxPQUFPLFVBQVU7QUFDN0UsZ0JBQU0sVUFBVSxJQUFJLE1BQU0sUUFBUSxJQUFJLElBQUksTUFBTSxRQUFRLElBQUksT0FBTyxVQUFVO0FBQzdFLGdCQUFNLFdBQVcsVUFBVSxXQUFXO0FBQ3RDLGdCQUFNLFlBQVksS0FBSyxJQUFJLElBQUksVUFBVSxXQUFXLEdBQUc7QUFFdkQsZ0JBQU0sT0FBTyxLQUFLO0FBQ2xCLGdCQUFNLFdBQVcsUUFBUSxJQUFJLEtBQUs7QUFDbEMsZ0JBQU0sa0JBQWtCLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxJQUFJLElBQUksU0FBUztBQUU5RCxjQUFJLFFBQVEsTUFBTztBQUVqQixrQkFBTSxXQUFXLEtBQUssSUFBSSxDQUFDLG1CQUFtQixPQUFPLFlBQVksS0FBSztBQUN0RSxrQkFBTSxZQUFZLEtBQUssSUFBSSxLQUFLLElBQUksS0FBSyxTQUFTLEtBQUs7QUFDdkQsa0JBQU0saUJBQWlCLFdBQVcsSUFBSSxVQUFVLFlBQVksVUFBVTtBQUd0RSxnQkFBSSxNQUFNLElBQUksT0FBTyxVQUFVLFFBQVEsTUFBTSxJQUFJLE9BQU8sVUFBVSxNQUFNO0FBQ3RFLG9CQUFNLFFBQVEsS0FBSyxJQUFJLE9BQU8sSUFBSSxJQUFJO0FBQ3RDLGtCQUFLLFdBQVcsS0FBSyxLQUFLLGtCQUFvQixXQUFXLEtBQUssS0FBSyxnQkFBaUI7QUFDbEYscUJBQUssTUFBTSxpQkFBaUIsTUFBTSxLQUFLLElBQUksR0FBRyxRQUFRLElBQUk7QUFBQSxjQUM1RCxPQUFPO0FBQ0wsc0JBQU0sV0FBVyxZQUFZLE9BQU87QUFBQSxjQUN0QztBQUdBLGtCQUFJLFdBQVcsS0FBSyxRQUFRLEtBQUssUUFBUSxDQUFDLFFBQVEsV0FBVztBQUMzRCw4QkFBYyxJQUFNLEtBQUssSUFBSSxNQUFNLFFBQVEsS0FBSyxJQUFJLElBQUk7QUFBQSxjQUMxRDtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBR0EsY0FBSSxLQUFLLElBQUksUUFBUSxLQUFLLElBQUksUUFBUSxFQUFFLElBQUksS0FBSztBQUMvQyxrQkFBTSxZQUFZLEtBQUssSUFBSSxRQUFRO0FBQ25DLGtCQUFNLFlBQVksS0FBSyxJQUFJLENBQUMsS0FBSyxJQUFJLEtBQUssU0FBUyxJQUFJLEdBQUc7QUFDMUQsa0JBQU0sUUFBUSxLQUFLLEtBQUssS0FBSyxJQUFJLEtBQUssUUFBUSxJQUFJO0FBQUEsVUFDcEQ7QUFHQSxjQUFJLEtBQUssYUFBYSxRQUFRLGtCQUFrQixNQUFNO0FBQ3BELGtCQUFNLGNBQWMsS0FBSyxhQUFhO0FBQ3RDLGtCQUFNLGVBQWUsYUFBYSxPQUFPLFFBQVEsa0JBQWtCLFFBQVEsYUFBYSxLQUFLLFFBQVE7QUFDckcsa0JBQU0sbUJBQW1CLEtBQUssSUFBSSxLQUFLLE9BQU87QUFHOUMsa0JBQU0sa0JBQWtCLFFBQVEsYUFBYSxjQUFjLE9BQU87QUFFbEUsZ0JBQUksbUJBQW1CLGVBQWUsaUJBQWlCO0FBQ3JELG9CQUFNLGFBQWEsSUFBSSxvQkFBb0IsZUFBZTtBQUMxRCxvQkFBTSxXQUFXLEtBQUssSUFBSSxHQUFHLGFBQWEsR0FBRztBQUM3QyxxQkFBTyxLQUFLLElBQUksR0FBRyxRQUFRLGtCQUFrQixhQUFhLFdBQVcsT0FBTyxlQUFlO0FBRzNGLG9CQUFNLE9BQU8sTUFBTSxLQUFLO0FBQ3hCLG9CQUFNLFFBQVEsS0FBSyxJQUFJLGFBQWEsT0FBTyxLQUFLLFlBQVksT0FBTyxLQUFLLEdBQUc7QUFDM0Usb0JBQU0sUUFBUSxLQUFLLElBQUksY0FBYyxPQUFPLE9BQU8sS0FBSyxZQUFZLE1BQU0sS0FBSyxHQUFHO0FBQ2xGLG9CQUFNLE9BQU8sS0FBSyxLQUFLLFFBQVEsbUJBQW1CO0FBQ2xELG9CQUFNLFlBQVksWUFBWSxLQUFLLEtBQUssUUFBUSxtQkFBbUIsWUFBWSxRQUFRLGFBQWEsY0FBYyxNQUFNO0FBQ3hILG9CQUFNLGFBQWEsUUFBUSxNQUFNLFFBQVEsT0FBTztBQUFBLFlBQ2xEO0FBQUEsVUFDRjtBQUVBLGdCQUFNLE9BQU8sS0FBSyxNQUFNLENBQUM7QUFDekIsZUFBSyxJQUFJO0FBQ1QsZUFBSyxJQUFJO0FBQ1QsZUFBSyxhQUFhO0FBQ2xCLGVBQUssY0FBYztBQUFBLFFBQ3JCO0FBQUEsTUFDRjtBQUdBLFlBQU0sWUFBWSxRQUFRLGtCQUFrQixPQUFPLElBQUksUUFBUSxrQkFBa0IsS0FBSztBQUN0RixXQUFLLGNBQWMsS0FBSztBQUN4QixZQUFNLFlBQVk7QUFDbEIsYUFBTyxLQUFLLGNBQWMsS0FBSyxLQUFLLE9BQU8sU0FBUyxXQUFXO0FBQzdELGFBQUssY0FBYztBQUNuQixjQUFNLGFBQWEsS0FBSyxJQUFJLElBQUksTUFBTSxLQUFLLElBQUksSUFBSSxNQUFNLFNBQVMsQ0FBQztBQUNuRSxjQUFNLE9BQU8sSUFBSSxNQUFNLFVBQVUsSUFBSSxJQUFJLE1BQU0sVUFBVSxJQUFJLE9BQU8sVUFBVTtBQUM5RSxjQUFNLE9BQU8sSUFBSSxNQUFNLFVBQVUsSUFBSSxJQUFJLE1BQU0sVUFBVSxJQUFJLE9BQU8sVUFBVTtBQUM5RSxjQUFNLGFBQWEsUUFBUSxZQUFZLEtBQUssS0FBSyxJQUFJLE9BQU8sS0FBSyxLQUFLLElBQUk7QUFDMUUsY0FBTSxLQUFLLGFBQWEsT0FBTyxJQUFJLEtBQUssS0FBSyxJQUFJLEtBQUssT0FBTyxJQUFJLEtBQUssS0FBSyxJQUFJO0FBQy9FLGNBQU0sS0FBSyxZQUFZLEtBQUssS0FBSyxLQUFLLElBQUksT0FBTyxZQUFZO0FBRTdELGFBQUssT0FBTyxLQUFLO0FBQUEsVUFDZixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxLQUFLLEtBQUssS0FBSyxLQUFLLElBQUksT0FBTztBQUFBLFVBQy9CLEtBQUssYUFBYSxLQUFLLE1BQU0sS0FBSyxLQUFLLEtBQUssSUFBSSxNQUFNLFVBQVU7QUFBQSxVQUNoRSxRQUFRLElBQUksS0FBSyxLQUFLLEtBQUssS0FBSyxRQUFRLGtCQUFrQjtBQUFBLFVBQzFELE9BQU8sS0FBSyxLQUFLLElBQUksS0FBSyxLQUFLO0FBQUEsVUFDL0IsT0FBTyxhQUFhLElBQUksT0FBTyxNQUFNLEtBQUssS0FBSyxJQUFJO0FBQUEsVUFDbkQsTUFBTTtBQUFBLFVBQ04sU0FBUyxPQUFPLEtBQUssS0FBSyxJQUFJO0FBQUEsVUFDOUIsV0FBVyxLQUFLLElBQUksR0FBRyxPQUFPLFFBQVEsa0JBQWtCLElBQUk7QUFBQSxRQUM5RCxDQUFDO0FBQUEsTUFDSDtBQUdBLGVBQVMsSUFBSSxLQUFLLE9BQU8sU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ2hELGNBQU0sSUFBSSxLQUFLLE9BQU8sQ0FBQztBQUN2QixVQUFFLFFBQVE7QUFDVixVQUFFLEtBQUssRUFBRSxLQUFLO0FBQ2QsVUFBRSxLQUFLLEVBQUUsS0FBSyxLQUFLLEtBQUssSUFBSSxFQUFFLE9BQU8sSUFBSSxFQUFFLEtBQUssSUFBSSxLQUFLO0FBQ3pELFVBQUUsU0FBUyxFQUFFLE9BQU87QUFDcEIsVUFBRSxVQUFVLEtBQUs7QUFFakIsWUFBSSxRQUFRLGtCQUFrQixNQUFNO0FBQ2xDLFlBQUUsUUFBUSxLQUFLO0FBQUEsUUFDakI7QUFDQSxZQUFJLEVBQUUsUUFBUSxFQUFFLFdBQVcsRUFBRSxJQUFJLE9BQU8sU0FBUyxJQUFJO0FBQ25ELGVBQUssT0FBTyxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQ3pCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUZqUEEsV0FBUyxVQUFVLE1BQWMsTUFBYyxHQUFtQjtBQUNoRSxVQUFNLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsQ0FBQyxDQUFDO0FBQ3BDLFVBQU0sS0FBTSxRQUFRLEtBQU07QUFDMUIsVUFBTSxLQUFNLFFBQVEsSUFBSztBQUN6QixVQUFNLEtBQUssT0FBTztBQUNsQixVQUFNLEtBQU0sUUFBUSxLQUFNO0FBQzFCLFVBQU0sS0FBTSxRQUFRLElBQUs7QUFDekIsVUFBTSxLQUFLLE9BQU87QUFDbEIsVUFBTSxJQUFJLEtBQUssTUFBTSxNQUFNLEtBQUssTUFBTSxDQUFDO0FBQ3ZDLFVBQU0sSUFBSSxLQUFLLE1BQU0sTUFBTSxLQUFLLE1BQU0sQ0FBQztBQUN2QyxVQUFNLElBQUksS0FBSyxNQUFNLE1BQU0sS0FBSyxNQUFNLENBQUM7QUFDdkMsV0FBUSxLQUFLLEtBQU8sS0FBSyxJQUFLO0FBQUEsRUFDaEM7QUFFTyxNQUFNLGNBQU4sY0FBMEIsY0FBQUMsUUFBTyxNQUFNO0FBQUEsSUFDckMsYUFBeUI7QUFBQSxJQUN6QixZQUE2QixXQUFXLENBQUM7QUFBQSxJQUN6QyxnQkFBZ0MsQ0FBQztBQUFBLElBQ2pDLFNBQVM7QUFBQSxJQUNULGFBQWE7QUFBQSxJQUNiLFVBQVU7QUFBQSxJQUNWLGdCQUFnQjtBQUFBLElBQ2hCLGVBQWU7QUFBQSxJQUNmLFFBQVE7QUFBQSxJQUNSLFFBQVE7QUFBQSxJQUNSO0FBQUEsSUFFQztBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQSxlQUFzSCxDQUFDO0FBQUEsSUFFdkgsY0FBYyxJQUFJLFlBQVk7QUFBQSxJQUM5QixTQUFzQjtBQUFBLE1BQzVCLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFNBQVM7QUFBQSxNQUNULFNBQVM7QUFBQSxNQUNULFlBQVk7QUFBQSxNQUNaLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFFUSxnQkFBZ0I7QUFBQSxJQUNoQixzQkFBc0I7QUFBQSxJQUN0QixZQUFZO0FBQUEsSUFDWixjQUFjO0FBQUEsSUFFZCxnQkFBMkI7QUFBQSxJQUMzQixnQkFBZ0I7QUFBQSxJQUNoQixnQkFBZ0I7QUFBQSxJQUNoQixZQUFZO0FBQUEsSUFDWixpQkFBaUI7QUFBQSxJQUNqQixnQkFBZ0I7QUFBQSxJQUNoQixXQUFXO0FBQUE7QUFBQSxJQUdYLGlCQUFpQjtBQUFBLElBQ2pCLGVBQWU7QUFBQSxJQUNmLG1CQUFtQjtBQUFBO0FBQUEsSUFHbkIsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBLElBRVg7QUFBQSxJQUVSLGNBQWM7QUFDWixZQUFNLEVBQUUsS0FBSyxjQUFjLENBQUM7QUFDNUIsV0FBSyxnQkFBZ0IsV0FBVyxDQUFDLEVBQUUsY0FBYyxJQUFJLENBQUMsT0FBTyxFQUFFLEdBQUcsRUFBRSxFQUFFO0FBQ3RFLFdBQUssVUFBVSxxQkFBcUIsS0FBSyxlQUFlLEdBQUcsR0FBRyxJQUFJLFdBQVcsQ0FBQyxDQUFDO0FBQUEsSUFDakY7QUFBQSxJQUVPLFNBQVMsWUFBOEIsU0FBOEI7QUFDMUUsV0FBSyxhQUFhO0FBQ2xCLFdBQUssVUFBVTtBQUFBLElBQ2pCO0FBQUEsSUFFTyxVQUFnQjtBQUNyQixXQUFLLEtBQUssTUFBTSxrQkFBa0IsdUNBQXVDO0FBQ3pFLFdBQUssS0FBSyxNQUFNLGdCQUFnQix1Q0FBdUM7QUFDdkUsV0FBSyxLQUFLLE1BQU0sbUJBQW1CLG9DQUFvQztBQUFBLElBQ3pFO0FBQUEsSUFFTyxTQUFlO0FBRXBCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssWUFBWTtBQUNqQixXQUFLLGNBQWM7QUFFbkIsV0FBSyxVQUFVLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxnQkFBZ0IsRUFBRSxVQUFVLEtBQUssR0FBRyxFQUFFLFNBQVMsQ0FBQztBQUNwRixXQUFLLGVBQWUsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLENBQUM7QUFDbEQsV0FBSyxlQUFlLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxjQUFjLEVBQUUsVUFBVSxLQUFLLEdBQUcsRUFBRSxTQUFTLENBQUM7QUFDdkYsV0FBSyxnQkFBZ0IsS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLGlCQUFpQixFQUFFLFVBQVUsS0FBSyxHQUFHLEVBQUUsU0FBUyxDQUFDO0FBRTNGLFdBQUssZ0JBQWdCLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxDQUFDO0FBQ25ELFdBQUssZUFBZSxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUNsRCxXQUFLLGlCQUFpQixLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUVwRCxZQUFNLGFBQXNEO0FBQUEsUUFDMUQsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsV0FBVztBQUFBLFFBQ1gsT0FBTztBQUFBLFFBQ1AsUUFBUTtBQUFBLFFBQ1IsaUJBQWlCO0FBQUEsTUFDbkI7QUFDQSxXQUFLLGFBQWEsT0FBTyxLQUFLLElBQUksS0FBSyxHQUFHLEdBQUcsUUFBUSxVQUFVLEVBQUUsVUFBVSxHQUFHLEVBQUUsU0FBUyxDQUFDLEVBQUUsV0FBVyxLQUFLO0FBQzVHLFdBQUssYUFBYSxPQUFPLEtBQUssSUFDM0IsS0FBSyxHQUFHLEdBQUcsUUFBUSxFQUFFLEdBQUcsWUFBWSxPQUFPLFVBQVUsQ0FBQyxFQUN0RCxVQUFVLEdBQUcsRUFDYixTQUFTLENBQUMsRUFDVixXQUFXLEtBQUs7QUFDbkIsV0FBSyxhQUFhLFVBQVUsS0FBSyxJQUM5QixLQUFLLEdBQUcsR0FBRyxjQUFjO0FBQUEsUUFDeEIsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsT0FBTztBQUFBLE1BQ1QsQ0FBQyxFQUNBLFVBQVUsR0FBRyxFQUNiLFNBQVMsQ0FBQyxFQUNWLFdBQVcsS0FBSztBQUduQixXQUFLLGdCQUFnQixZQUFZLElBQUk7QUFDckMsV0FBSyxhQUFhO0FBRWxCLFdBQUssZUFBZSxLQUFLLE1BQU0sT0FBTyxLQUFLLE1BQU0sTUFBTTtBQUN2RCxXQUFLLGdCQUFnQixDQUFDLGFBQWtDO0FBQ3RELGFBQUssZUFBZSxTQUFTLE9BQU8sU0FBUyxNQUFNO0FBQUEsTUFDckQ7QUFDQSxXQUFLLE1BQU0sR0FBRyxVQUFVLEtBQUssYUFBYTtBQUUxQyxXQUFLLE9BQU8sS0FBSyxZQUFZLE1BQU07QUFDakMsWUFBSSxLQUFLLGVBQWU7QUFDdEIsZUFBSyxNQUFNLElBQUksVUFBVSxLQUFLLGFBQWE7QUFBQSxRQUM3QztBQUFBLE1BQ0YsQ0FBQztBQUdELFdBQUssTUFBTSxHQUFHLGVBQWUsQ0FBQyxZQUFrQztBQUM5RCxhQUFLLFlBQVksZUFBZTtBQUNoQyxZQUFJLEtBQUssZUFBZSxhQUFhLEtBQUssWUFBYTtBQUN2RCxjQUFNLE1BQU0sS0FBSyxrQkFBa0IsUUFBUSxHQUFHLFFBQVEsQ0FBQztBQUN2RCxZQUFJLFFBQVEsSUFBSTtBQUNkLGVBQUssZ0JBQWdCO0FBQ3JCLGVBQUssc0JBQXNCO0FBQzNCLGVBQUssWUFBWSxVQUFVO0FBQUEsUUFDN0I7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLE1BQU0sR0FBRyxlQUFlLENBQUMsWUFBa0M7QUFDOUQsWUFBSSxLQUFLLGtCQUFrQixNQUFNLEtBQUssZUFBZSxhQUFhLEtBQUssWUFBYTtBQUNwRixhQUFLLGtCQUFrQixLQUFLLGVBQWUsUUFBUSxHQUFHLFFBQVEsQ0FBQztBQUFBLE1BQ2pFLENBQUM7QUFFRCxXQUFLLE1BQU0sR0FBRyxhQUFhLE1BQU07QUFDL0IsYUFBSyxnQkFBZ0I7QUFBQSxNQUN2QixDQUFDO0FBRUQsV0FBSyxNQUFNLEdBQUcsb0JBQW9CLE1BQU07QUFDdEMsYUFBSyxnQkFBZ0I7QUFBQSxNQUN2QixDQUFDO0FBR0QsV0FBSyxNQUFNLFVBQVUsR0FBRyxhQUFhLE1BQU07QUFDekMsWUFBSSxLQUFLLGVBQWUsYUFBYSxDQUFDLEtBQUssYUFBYTtBQUN0RCxlQUFLLGtCQUFrQjtBQUFBLFFBQ3pCO0FBQUEsTUFDRixDQUFDO0FBQ0QsV0FBSyxNQUFNLFVBQVUsR0FBRyxlQUFlLENBQUMsT0FBc0I7QUFDNUQsWUFBSSxLQUFLLGVBQWUsYUFBYSxLQUFLLFlBQWE7QUFDdkQsV0FBRyxlQUFlO0FBQ2xCLGFBQUssdUJBQXVCLEtBQUssc0JBQXNCLEtBQUssS0FBSyxjQUFjO0FBQy9FLGFBQUssWUFBWSxVQUFVO0FBQUEsTUFDN0IsQ0FBQztBQUNELFlBQU0sY0FBYyxDQUFDLElBQVksT0FBZTtBQUM5QyxZQUFJLEtBQUssZUFBZSxhQUFhLEtBQUssWUFBYTtBQUN2RCxjQUFNLEtBQUssS0FBSyxjQUFjLEtBQUssbUJBQW1CO0FBQ3RELFlBQUksQ0FBQyxHQUFJO0FBQ1QsMEJBQWtCLElBQUksR0FBRyxJQUFJLElBQUksR0FBRyxJQUFJLElBQUksS0FBSyxVQUFVLFdBQVc7QUFDdEUsYUFBSyxtQkFBbUI7QUFDeEIsYUFBSyxpQkFBaUI7QUFBQSxNQUN4QjtBQUNBLFdBQUssTUFBTSxVQUFVLEdBQUcsZ0JBQWdCLE1BQU0sWUFBWSxPQUFPLENBQUMsQ0FBQztBQUNuRSxXQUFLLE1BQU0sVUFBVSxHQUFHLGlCQUFpQixNQUFNLFlBQVksTUFBTSxDQUFDLENBQUM7QUFDbkUsV0FBSyxNQUFNLFVBQVUsR0FBRyxjQUFjLE1BQU0sWUFBWSxHQUFHLEtBQUssQ0FBQztBQUNqRSxXQUFLLE1BQU0sVUFBVSxHQUFHLGdCQUFnQixNQUFNLFlBQVksR0FBRyxJQUFJLENBQUM7QUFDbEUsV0FBSyxNQUFNLFVBQVUsR0FBRyxhQUFhLE1BQU0sWUFBWSxPQUFPLENBQUMsQ0FBQztBQUNoRSxXQUFLLE1BQU0sVUFBVSxHQUFHLGFBQWEsTUFBTSxZQUFZLE1BQU0sQ0FBQyxDQUFDO0FBQy9ELFdBQUssTUFBTSxVQUFVLEdBQUcsYUFBYSxNQUFNLFlBQVksR0FBRyxLQUFLLENBQUM7QUFDaEUsV0FBSyxNQUFNLFVBQVUsR0FBRyxhQUFhLE1BQU0sWUFBWSxHQUFHLElBQUksQ0FBQztBQUMvRCxXQUFLLE1BQU0sVUFBVSxHQUFHLGFBQWEsTUFBTSxLQUFLLFNBQVMsQ0FBRyxDQUFDO0FBQzdELFdBQUssTUFBTSxVQUFVLEdBQUcsYUFBYSxNQUFNLEtBQUssU0FBUyxFQUFJLENBQUM7QUFFOUQsV0FBSyxTQUFTLGFBQWE7QUFBQSxJQUM3QjtBQUFBLElBRVEsZUFBZSxHQUFXLEdBQWlCO0FBQ2pELFlBQU0sUUFBUSxLQUFLLElBQUksS0FBSyxDQUFDO0FBQzdCLFlBQU0sUUFBUSxLQUFLLElBQUksS0FBSyxDQUFDO0FBRTdCLFVBQUksS0FBSyxTQUFTO0FBQ2hCLGNBQU0sU0FBUyxRQUFRLEtBQUssUUFBUTtBQUNwQyxjQUFNLFNBQVMsUUFBUSxLQUFLLFFBQVE7QUFDcEMsY0FBTSxhQUFhLEtBQUssSUFBSSxRQUFRLE1BQU07QUFDMUMsYUFBSyxRQUFRLFlBQVksUUFBUSxLQUFLLFFBQVEsR0FBRyxFQUFFLFNBQVMsVUFBVSxFQUFFLFFBQVEsUUFBUTtBQUFBLE1BQzFGO0FBRUEsWUFBTSxhQUFhLFFBQVEsUUFBUTtBQUNuQyxZQUFNLFVBQVUsUUFBUTtBQUd4QixZQUFNLFVBQVUsVUFBVSxRQUFRLE1BQU0sUUFBUTtBQUNoRCxZQUFNLFVBQVUsUUFBUTtBQUN4QixZQUFNLFlBQVksYUFDZCxLQUFLLElBQUksUUFBUSxNQUFNLFFBQVEsR0FBRyxJQUNsQyxLQUFLLElBQUksUUFBUSxPQUFPLFFBQVEsTUFBTSxHQUFHO0FBRTdDLFlBQU0sZUFBZSxhQUFhLEtBQUssS0FBSyxJQUFJLElBQUksUUFBUSxLQUFLO0FBQ2pFLFlBQU0sZUFBZSxLQUFLLElBQUksU0FBUyxVQUFVLE9BQU8sT0FBTyxHQUFHO0FBRWxFLFVBQUksS0FBSyxjQUFjO0FBQ3JCLGNBQU0sSUFBSSxlQUFlO0FBQ3pCLGFBQUssYUFBYSxZQUFZLGNBQWMsT0FBTyxFQUFFLFNBQVMsQ0FBQztBQUFBLE1BQ2pFO0FBQ0EsVUFBSSxLQUFLLGVBQWU7QUFDdEIsY0FBTSxJQUFJLGVBQWU7QUFDekIsYUFBSyxjQUFjLFlBQVksUUFBUSxjQUFjLE9BQU8sRUFBRSxTQUFTLENBQUM7QUFBQSxNQUMxRTtBQUVBLFdBQUssU0FBUztBQUFBLFFBQ1osT0FBTyxnQkFBZ0IsYUFBYSxLQUFLO0FBQUEsUUFDekMsUUFBUSxRQUFRLGdCQUFnQixhQUFhLEtBQUs7QUFBQSxRQUNsRDtBQUFBLFFBQ0E7QUFBQSxRQUNBLFlBQVksS0FBSyxJQUFJLFNBQVMsVUFBVSxPQUFPLE1BQU0sWUFBWSxJQUFJO0FBQUEsUUFDckU7QUFBQSxNQUNGO0FBRUEsV0FBSyxnQkFBZ0IsT0FBTyxLQUFLO0FBQUEsSUFDbkM7QUFBQSxJQUVRLGdCQUFnQixHQUFXLEdBQWlCO0FBQ2xELFVBQUksQ0FBQyxLQUFLLGFBQWM7QUFDeEIsWUFBTSxJQUFJLEtBQUs7QUFDZixRQUFFLE1BQU07QUFHUixRQUFFLFVBQVUsUUFBVSxJQUFJO0FBQzFCLFFBQUUsU0FBUyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBR3JCLFlBQU0sT0FBTyxLQUFLLElBQUksSUFBSSxLQUFLLE1BQU0sS0FBSyxPQUFPLFlBQVksSUFBSSxDQUFDO0FBQ2xFLFFBQUUsVUFBVSxHQUFHLFNBQVUsSUFBSTtBQUM3QixlQUFTLElBQUksS0FBSyxPQUFPLFVBQVUsTUFBTSxJQUFJLEdBQUcsS0FBSyxNQUFNO0FBQ3pELFVBQUUsVUFBVTtBQUNaLFVBQUUsT0FBTyxHQUFHLEtBQUssT0FBTyxVQUFVLEtBQUssT0FBTyxhQUFhLEVBQUU7QUFDN0QsVUFBRSxPQUFPLEdBQUcsS0FBSyxPQUFPLFVBQVUsS0FBSyxPQUFPLGFBQWEsRUFBRTtBQUM3RCxVQUFFLFdBQVc7QUFBQSxNQUNmO0FBQ0EsZUFBUyxJQUFJLEtBQUssT0FBTyxVQUFVLE1BQU0sSUFBSSxHQUFHLEtBQUssTUFBTTtBQUN6RCxZQUFJLElBQUksS0FBSyxPQUFPLFVBQVUsS0FBSyxPQUFPLGFBQWEsTUFBTSxJQUFJLEtBQUssT0FBTyxVQUFVLEtBQUssT0FBTyxhQUFhLElBQUk7QUFDbEg7QUFBQSxRQUNGO0FBQ0EsVUFBRSxVQUFVO0FBQ1osVUFBRSxPQUFPLEtBQUssT0FBTyxPQUFPLENBQUM7QUFDN0IsVUFBRSxPQUFPLEtBQUssT0FBTyxRQUFRLENBQUM7QUFDOUIsVUFBRSxXQUFXO0FBQUEsTUFDZjtBQUdBLFFBQUUsVUFBVSxHQUFHLE9BQVUsSUFBSTtBQUM3QixRQUFFLFVBQVU7QUFDWixRQUFFLE9BQU8sS0FBSyxPQUFPLE9BQU8sS0FBSyxPQUFPLE9BQU87QUFDL0MsUUFBRSxPQUFPLEtBQUssT0FBTyxRQUFRLEtBQUssT0FBTyxPQUFPO0FBQ2hELFFBQUUsV0FBVztBQUFBLElBQ2Y7QUFBQSxJQUVPLGdCQUFnQixTQUFrQixjQUFjLE9BQWE7QUFDbEUsV0FBSyxZQUFZLGlCQUFpQixPQUFPO0FBQ3pDLFdBQUssZ0JBQWdCLEtBQUssVUFBVSxjQUFjLElBQUksQ0FBQyxHQUFHLFFBQVE7QUFDaEUsWUFBSSxlQUFlLEtBQUssVUFBVSxjQUFjLEdBQUcsR0FBRztBQUNwRCxpQkFBTyxFQUFFLEdBQUcsR0FBRyxHQUFHLEtBQUssVUFBVSxjQUFjLEdBQUcsRUFBRSxHQUFHLEdBQUcsS0FBSyxVQUFVLGNBQWMsR0FBRyxFQUFFLEVBQUU7QUFBQSxRQUNoRztBQUNBLGVBQU8sRUFBRSxHQUFHLEVBQUU7QUFBQSxNQUNoQixDQUFDO0FBQ0QsV0FBSyxTQUFTLGNBQWMsS0FBSyxVQUFVLGFBQWEsS0FBSyxVQUFVO0FBQ3ZFLFdBQUssYUFBYSxLQUFLLFVBQVU7QUFDakMsV0FBSyxVQUFVO0FBQ2YsV0FBSyxZQUFZLEtBQUssVUFBVSxjQUFjLE1BQU07QUFDcEQsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxnQkFBZ0IsS0FBSyxVQUFVO0FBQ3BDLFdBQUssZUFBZTtBQUNwQixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLHNCQUFzQjtBQUMzQixXQUFLLFlBQVksTUFBTTtBQUV2QixXQUFLLFVBQVUscUJBQXFCLEtBQUssZUFBZSxLQUFLLFFBQVEsS0FBSyxTQUFTLEtBQUssWUFBWSxLQUFLLFNBQVM7QUFDbEgsV0FBSyxnQkFBZ0IsS0FBSyxRQUFRO0FBR2xDLFdBQUssaUJBQWlCLENBQUMsZUFBZSxZQUFZO0FBQ2xELFdBQUssZUFBZTtBQUNwQixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLFNBQVMsZUFBZSxLQUFLLGlCQUFpQixJQUFJLElBQUk7QUFBQSxJQUM3RDtBQUFBLElBRU8sV0FBVyxTQUFrQixpQkFBZ0M7QUFDbEUsV0FBSyxnQkFBZ0IsU0FBUyxLQUFLO0FBQ25DLFdBQUssYUFBYSxrQkFBa0IsWUFBWTtBQUNoRCxXQUFLLGNBQWM7QUFBQSxJQUNyQjtBQUFBLElBRU8sb0JBQTBCO0FBQy9CLFdBQUssZ0JBQWdCLEtBQUssVUFBVSxjQUFjLElBQUksQ0FBQyxPQUFPLEVBQUUsR0FBRyxFQUFFLEVBQUU7QUFDdkUsV0FBSyxTQUFTLEtBQUssVUFBVTtBQUM3QixXQUFLLGVBQWU7QUFDcEIsV0FBSyxpQkFBaUI7QUFBQSxJQUN4QjtBQUFBLElBRU8sb0JBQTBCO0FBQy9CLFdBQUssY0FBYyxRQUFRLENBQUMsR0FBRyxRQUFRO0FBQ3JDLGNBQU0sTUFBTSxLQUFLLFVBQVUsY0FBYyxHQUFHO0FBQzVDLFlBQUksS0FBSztBQUNQLFlBQUUsSUFBSSxJQUFJO0FBQ1YsWUFBRSxJQUFJLElBQUk7QUFBQSxRQUNaO0FBQUEsTUFDRixDQUFDO0FBQ0QsV0FBSyxTQUFTLEtBQUssVUFBVTtBQUM3QixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLGlCQUFpQjtBQUFBLElBQ3hCO0FBQUEsSUFFTyxPQUFPLEtBQW1CO0FBQy9CLFVBQUksQ0FBQyxLQUFLLFVBQVUsU0FBVTtBQUM5QixXQUFLLFNBQVMsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksR0FBRyxDQUFDO0FBQzVDLFdBQUssaUJBQWlCO0FBQUEsSUFDeEI7QUFBQSxJQUVPLFNBQVMsT0FBcUI7QUFDbkMsVUFBSSxLQUFLLGVBQWUsYUFBYSxLQUFLLGVBQWUsQ0FBQyxLQUFLLFVBQVUsU0FBVTtBQUNuRixXQUFLLE9BQU8sS0FBSyxTQUFTLEtBQUs7QUFBQSxJQUNqQztBQUFBLElBRU8sWUFBWSxTQUF1QjtBQUN4QyxXQUFLLGFBQWEsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksT0FBTyxDQUFDO0FBQ3BELFdBQUssaUJBQWlCO0FBQUEsSUFDeEI7QUFBQSxJQUVPLGVBQWUsUUFBdUI7QUFDM0MsV0FBSyxjQUFjO0FBQ25CLFVBQUksQ0FBQyxVQUFVLEtBQUssZUFBZSxXQUFXO0FBQzVDLGFBQUssYUFBYTtBQUFBLE1BQ3BCO0FBQUEsSUFDRjtBQUFBLElBRU8sZUFBcUI7QUFDMUIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxTQUFTLGVBQWUsSUFBSTtBQUFBLElBQ25DO0FBQUEsSUFFTyxhQUFhLFFBQXVCO0FBQ3pDLFdBQUssWUFBWTtBQUFBLElBQ25CO0FBQUEsSUFFUSxlQUFlLElBQXNCO0FBQzNDLFlBQU0sTUFBTSxlQUFlLElBQUksS0FBSyxNQUFNO0FBQzFDLGFBQU87QUFBQSxRQUNMLEdBQUcsS0FBSyxPQUFPLFVBQVUsSUFBSSxJQUFJLEtBQUssT0FBTztBQUFBLFFBQzdDLEdBQUcsS0FBSyxPQUFPLFVBQVUsSUFBSSxJQUFJLEtBQUssT0FBTztBQUFBLE1BQy9DO0FBQUEsSUFDRjtBQUFBLElBRVEsZUFBZSxJQUFZLElBQXFCO0FBQ3RELFlBQU0sTUFBTTtBQUFBLFFBQ1YsSUFBSSxLQUFLLEtBQUssT0FBTyxXQUFXLEtBQUssT0FBTztBQUFBLFFBQzVDLElBQUksS0FBSyxLQUFLLE9BQU8sV0FBVyxLQUFLLE9BQU87QUFBQSxNQUM5QztBQUNBLGFBQU8sc0JBQXNCLEtBQUssS0FBSyxNQUFNO0FBQUEsSUFDL0M7QUFBQSxJQUVRLGtCQUFrQixJQUFZLElBQW9CO0FBQ3hELFVBQUksVUFBVTtBQUNkLFVBQUksV0FBVztBQUNmLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxjQUFjLFFBQVEsS0FBSztBQUNsRCxjQUFNLEtBQUssS0FBSyxlQUFlLEtBQUssY0FBYyxDQUFDLENBQUM7QUFDcEQsY0FBTSxJQUFJLEtBQUssTUFBTSxLQUFLLEdBQUcsR0FBRyxLQUFLLEdBQUcsQ0FBQztBQUN6QyxZQUFJLElBQUksVUFBVTtBQUNoQixxQkFBVztBQUNYLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0Y7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRVEsa0JBQWtCLEtBQWEsSUFBWSxJQUFrQjtBQUNuRSxZQUFNLEtBQUssS0FBSyxjQUFjLEdBQUc7QUFDakMsVUFBSSxDQUFDLEdBQUk7QUFDVCxZQUFNLFFBQVEsS0FBSyxlQUFlLElBQUksRUFBRTtBQUN4Qyx3QkFBa0IsSUFBSSxNQUFNLEdBQUcsTUFBTSxHQUFHLEtBQUssVUFBVSxXQUFXO0FBQ2xFLFdBQUssbUJBQW1CO0FBQ3hCLFdBQUssaUJBQWlCO0FBQUEsSUFDeEI7QUFBQSxJQUVRLG1CQUF5QjtBQUMvQixXQUFLLFVBQVU7QUFBQSxRQUNiLEtBQUs7QUFBQSxRQUNMLEtBQUs7QUFBQSxRQUNMLEtBQUs7QUFBQSxRQUNMLEtBQUs7QUFBQSxRQUNMLEtBQUs7QUFBQSxNQUNQO0FBQUEsSUFDRjtBQUFBLElBRVEsWUFBWSxJQUFrQjtBQUNwQyxVQUFJLEtBQUssZUFBZSxhQUFhLEtBQUssWUFBYTtBQUN2RCxZQUFNLE9BQU8sVUFBVSxjQUFjLFVBQVUsWUFBWSxJQUFJLENBQUM7QUFDaEUsWUFBTSxNQUFNLFFBQVEsS0FBSyxDQUFDO0FBQzFCLFVBQUksQ0FBQyxJQUFLO0FBRVYsWUFBTSxLQUFLLFFBQVEsSUFBSSxRQUFRLENBQUMsR0FBRyxPQUFPO0FBQzFDLFlBQU0sS0FBSyxRQUFRLElBQUksUUFBUSxDQUFDLEdBQUcsT0FBTztBQUMxQyxVQUFJLE1BQU0sQ0FBQyxLQUFLLFVBQVU7QUFDeEIsYUFBSyx1QkFBdUIsS0FBSyxzQkFBc0IsSUFBSSxLQUFLLGNBQWMsVUFBVSxLQUFLLGNBQWM7QUFDM0csYUFBSyxZQUFZLFVBQVU7QUFBQSxNQUM3QjtBQUNBLFVBQUksTUFBTSxDQUFDLEtBQUssVUFBVTtBQUN4QixhQUFLLHVCQUF1QixLQUFLLHNCQUFzQixLQUFLLEtBQUssY0FBYztBQUMvRSxhQUFLLFlBQVksVUFBVTtBQUFBLE1BQzdCO0FBQ0EsV0FBSyxXQUFXO0FBQ2hCLFdBQUssV0FBVztBQUVoQixZQUFNLEtBQUssSUFBSSxLQUFLLENBQUMsS0FBSztBQUMxQixZQUFNLEtBQUssSUFBSSxLQUFLLENBQUMsS0FBSztBQUMxQixVQUFJLEtBQUssTUFBTSxJQUFJLEVBQUUsSUFBSSxNQUFNO0FBQzdCLGNBQU0sS0FBSyxLQUFLLGNBQWMsS0FBSyxtQkFBbUI7QUFDdEQsWUFBSSxJQUFJO0FBQ04sNEJBQWtCLElBQUksR0FBRyxJQUFJLEtBQUssS0FBSyxLQUFLLEdBQUcsSUFBSSxLQUFLLEtBQUssS0FBSyxLQUFLLFVBQVUsV0FBVztBQUM1RixlQUFLLG1CQUFtQjtBQUFBLFFBQzFCO0FBQUEsTUFDRjtBQUVBLFlBQU0sS0FBSyxJQUFJLEtBQUssQ0FBQyxLQUFLO0FBQzFCLFVBQUksS0FBSyxVQUFVLFlBQVksS0FBSyxJQUFJLEVBQUUsSUFBSSxNQUFNO0FBQ2xELGFBQUssT0FBTyxLQUFLLFNBQVMsS0FBSyxLQUFLLEVBQUU7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxJQUVPLE9BQU8sT0FBZSxTQUF1QjtBQUNsRCxVQUFJLEtBQUssVUFBVztBQUNwQixZQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sVUFBVSxHQUFJO0FBQ3hDLFdBQUssZUFBZSxFQUFFO0FBQUEsSUFDeEI7QUFBQSxJQUVPLGVBQWUsSUFBa0I7QUFDdEMsV0FBSyxZQUFZLEVBQUU7QUFFbkIsVUFBSSxLQUFLLGdCQUFnQixFQUFHLE1BQUssaUJBQWlCO0FBQ2xELFVBQUksS0FBSyxnQkFBZ0IsRUFBRyxNQUFLLGlCQUFpQjtBQUdsRCxVQUFJLEtBQUssZUFBZSxTQUFTO0FBQy9CLGFBQUssU0FBUyxLQUFLLElBQUksS0FBSyxZQUFZLFlBQVksSUFBSSxJQUFJO0FBQUEsTUFDOUQ7QUFHQSxVQUFJLEtBQUssZUFBZSxhQUFhLENBQUMsS0FBSyxhQUFhO0FBRXRELFlBQUksS0FBSyxVQUFVLGFBQWE7QUFDOUIsY0FBSSxLQUFLLGlCQUFpQixHQUFHO0FBQzNCLGlCQUFLLGtCQUFrQjtBQUN2QixrQkFBTSxPQUFPLEtBQUssaUJBQWlCLE1BQU0sS0FBSyxpQkFBaUIsTUFBTTtBQUNyRSxpQkFBSyxZQUFZLEtBQUssZ0JBQWdCLE9BQU8sS0FBSyxXQUFXLEtBQUssSUFBSSxHQUFHLEtBQUssR0FBRztBQUNqRixnQkFBSSxLQUFLLGtCQUFrQixHQUFHO0FBQzVCLG1CQUFLLFlBQVksS0FBSyxVQUFVO0FBQUEsWUFDbEM7QUFBQSxVQUNGLE9BQU87QUFDTCxpQkFBSyxZQUFZLElBQUksS0FBSyxXQUFXLEtBQUssSUFBSSxHQUFHLEtBQUssQ0FBRztBQUN6RCxpQkFBSyxhQUFhO0FBQ2xCLGdCQUFJLEtBQUssYUFBYSxHQUFHO0FBQ3ZCLG1CQUFLLGlCQUFpQjtBQUN0QixtQkFBSyxXQUFXLENBQUMsS0FBSztBQUN0QixtQkFBSyxnQkFBZ0IsS0FBSyxXQUFXLEtBQUssVUFBVTtBQUNwRCxtQkFBSyxZQUFZLGNBQWM7QUFBQSxZQUNqQztBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBRUEsYUFBSyxpQkFBaUI7QUFHdEIsWUFDRSxLQUFLLFFBQVEsY0FBYyxhQUMzQixLQUFLLGtCQUFrQixhQUN2QixLQUFLLGlCQUFpQixHQUN0QjtBQUNBLGVBQUssWUFBWSxlQUFlO0FBQ2hDLGVBQUssZ0JBQWdCO0FBQ3JCLGNBQUksT0FBTyxjQUFjLGVBQWUsVUFBVSxTQUFTO0FBQ3pELHNCQUFVLFFBQVEsRUFBRTtBQUFBLFVBQ3RCO0FBQUEsUUFDRjtBQUdBLFlBQUksS0FBSyxRQUFRLGFBQWEsS0FBSyxrQkFBa0IsYUFBYSxLQUFLLGlCQUFpQixHQUFHO0FBQ3pGLGVBQUssWUFBWSxjQUFjO0FBQy9CLGVBQUssZ0JBQWdCO0FBQUEsUUFDdkI7QUFDQSxhQUFLLGdCQUFnQixLQUFLLFFBQVE7QUFHbEMsWUFBSSxLQUFLLGdCQUFnQjtBQUN2QixjQUFJLFdBQVcsS0FBSztBQUNwQixjQUFJLEtBQUssaUJBQWlCLEtBQUssS0FBSyxrQkFBa0I7QUFDcEQsdUJBQVc7QUFBQSxVQUNiO0FBQ0EsY0FBSSxLQUFLLFFBQVEsV0FBVztBQUMxQix1QkFBVztBQUFBLFVBQ2I7QUFDQSxjQUFJLGFBQWEsS0FBSyxjQUFjO0FBQ2xDLGlCQUFLLGVBQWU7QUFDcEIsaUJBQUssU0FBUyxlQUFlLEtBQUssWUFBWTtBQUFBLFVBQ2hEO0FBQUEsUUFDRjtBQUdBLFlBQUksS0FBSyxVQUFVLGVBQWUsR0FBRztBQUNuQyxlQUFLLGdCQUFnQixLQUFLLElBQUksR0FBRyxLQUFLLGdCQUFnQixFQUFFO0FBQ3hELGNBQUksS0FBSyxRQUFRLFdBQVc7QUFDMUIsaUJBQUssZUFBZSxLQUFLLElBQUksR0FBRyxLQUFLLGVBQWUsS0FBSyxHQUFHO0FBQzVELGdCQUFJLEtBQUssZ0JBQWdCLEdBQUc7QUFDMUIsbUJBQUssWUFBWSxJQUFJO0FBQUEsWUFDdkI7QUFBQSxVQUNGLE9BQU87QUFDTCxpQkFBSyxlQUFlLEtBQUssSUFBSSxHQUFHLEtBQUssZUFBZSxLQUFLLElBQUk7QUFBQSxVQUMvRDtBQUVBLGNBQUksS0FBSyxpQkFBaUIsS0FBSyxLQUFLLGVBQWUsV0FBVztBQUM1RCxpQkFBSyxZQUFZLEtBQUs7QUFBQSxVQUN4QjtBQUFBLFFBQ0Y7QUFFQSxhQUFLLFNBQVM7QUFBQSxVQUNaLEtBQUs7QUFBQSxVQUNMLEtBQUs7QUFBQSxVQUNMLEtBQUs7QUFBQSxVQUNMLEtBQUs7QUFBQSxVQUNMLEtBQUs7QUFBQSxVQUNMLEtBQUs7QUFBQSxVQUNMLEtBQUs7QUFBQSxRQUNQO0FBQUEsTUFDRixPQUFPO0FBQ0wsYUFBSyxpQkFBaUI7QUFBQSxNQUN4QjtBQUdBLFlBQU0sZUFBZSxtQkFBbUIsS0FBSyxlQUFlLEVBQUU7QUFDOUQsWUFBTSxZQUFZLGFBQWEsSUFBSSxDQUFDLE9BQU8sS0FBSyxlQUFlLEVBQUUsQ0FBQztBQUdsRSxXQUFLLFlBQVksT0FBTyxJQUFJLEtBQUssUUFBUSxXQUFXLEtBQUssU0FBUyxLQUFLLFNBQVMsS0FBSyxVQUFVO0FBRy9GLFdBQUssWUFBWTtBQUNqQixXQUFLLFdBQVcsU0FBUztBQUN6QixXQUFLLGNBQWM7QUFBQSxJQUNyQjtBQUFBLElBRVEsWUFBWSxLQUFvQjtBQUN0QyxXQUFLLGFBQWEsTUFBTSxXQUFXO0FBQ25DLFdBQUssZ0JBQWdCO0FBQ3JCLFVBQUksU0FBUztBQUNiLFVBQUksS0FBSztBQUNQLGFBQUssWUFBWSxhQUFhO0FBQzlCLGlCQUFTLEtBQUssTUFBTSxNQUFNLEtBQUssZ0JBQWdCLEtBQUssS0FBSyxJQUFJLElBQUksS0FBSyxVQUFVLFdBQVcsS0FBSyxRQUFRLE1BQU0sR0FBSSxDQUFDO0FBQ25ILGFBQUssU0FBUztBQUFBLE1BQ2hCLE9BQU87QUFDTCxhQUFLLFlBQVksY0FBYztBQUMvQixhQUFLLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxRQUFRLENBQUM7QUFBQSxNQUN6QztBQUNBLFdBQUssU0FBUyxlQUFlLElBQUk7QUFDakMsV0FBSyxTQUFTLFdBQVcsS0FBSyxLQUFLLFdBQVcsS0FBSyxTQUFTLEtBQUssZUFBZSxNQUFNO0FBQUEsSUFDeEY7QUFBQSxJQUVRLGNBQW9CO0FBQzFCLFVBQUksQ0FBQyxLQUFLLGNBQWU7QUFDekIsWUFBTSxJQUFJLEtBQUs7QUFDZixRQUFFLE1BQU07QUFFUixZQUFNLFVBQVU7QUFDaEIsWUFBTSxhQUFhO0FBR25CLFVBQUksS0FBSyxJQUFJLEtBQUssT0FBTyxJQUFJLEtBQUs7QUFDaEMsY0FBTSxZQUFZLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxLQUFLLE9BQU8sSUFBSSxJQUFJO0FBQzlELFVBQUUsVUFBVSxLQUFLLFVBQVUsU0FBUztBQUNwQyxjQUFNLE1BQU0sS0FBSyxJQUFLLEtBQUssVUFBVSxLQUFLLEtBQU0sR0FBRztBQUNuRCxpQkFBUyxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDMUIsZ0JBQU0sS0FBSyxLQUFLLE9BQU8sU0FBVSxJQUFJLE1BQU0sS0FBSyxZQUFZLFlBQVksT0FBTyxLQUFLLE9BQU8sU0FBUyxLQUFLLE9BQU87QUFDaEgsZ0JBQU0sS0FBSyxLQUFLLE9BQU8sV0FBVyxJQUFJLE9BQU87QUFDN0MsWUFBRSxVQUFVO0FBQ1osWUFBRSxPQUFPLElBQUksRUFBRTtBQUNmLFlBQUUsT0FBTyxLQUFLLElBQUksS0FBSyxLQUFLLEdBQUc7QUFDL0IsWUFBRSxXQUFXO0FBQUEsUUFDZjtBQUFBLE1BQ0Y7QUFHQSxpQkFBVyxRQUFRLEtBQUssWUFBWSxhQUFhO0FBQy9DLGNBQU0sUUFBUSxLQUFLO0FBQ25CLGlCQUFTLElBQUksR0FBRyxJQUFJLE1BQU0sU0FBUyxHQUFHLEtBQUs7QUFDekMsZ0JBQU0sSUFBSSxNQUFNLENBQUM7QUFDakIsZ0JBQU0sSUFBSSxNQUFNLElBQUksQ0FBQztBQUNyQixnQkFBTSxRQUFRLEVBQUUsYUFBYSxFQUFFLGNBQWM7QUFDN0MsZ0JBQU0sUUFBUSxVQUFVLFNBQVMsWUFBWSxJQUFJO0FBR2pELGdCQUFNLFFBQVEsT0FBTyxPQUFPLEtBQUssSUFBSSxJQUFJLE9BQU8sS0FBSyxZQUFZLGFBQWEsTUFBTSxFQUFFLFlBQVk7QUFDbEcsZ0JBQU0sYUFBYSxPQUFPLE9BQU8sUUFBUTtBQUN6QyxnQkFBTSxhQUFhLE9BQU8sT0FBTyxRQUFRO0FBRXpDLFlBQUUsVUFBVSxNQUFNLE9BQU8sS0FBSyxPQUFPLFNBQVM7QUFDOUMsWUFBRSxVQUFVO0FBQ1osWUFBRSxPQUFPLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFDakIsWUFBRSxPQUFPLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFDakIsWUFBRSxXQUFXO0FBRWIsWUFBRSxVQUFVLE1BQU0sT0FBTyxLQUFLLE9BQU8sU0FBUztBQUM5QyxZQUFFLFVBQVU7QUFDWixZQUFFLE9BQU8sRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUNqQixZQUFFLE9BQU8sRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUNqQixZQUFFLFdBQVc7QUFBQSxRQUNmO0FBQUEsTUFDRjtBQUdBLGlCQUFXLFFBQVEsS0FBSyxZQUFZLFFBQVE7QUFDMUMsY0FBTSxRQUFRLEtBQUssT0FBTyxLQUFLO0FBQy9CLGNBQU0sUUFBUSxLQUFLLElBQUksUUFBUSxLQUFLLEVBQUUsSUFBSSxPQUFPLEtBQUs7QUFDdEQsWUFBSSxTQUFTLEtBQU07QUFFbkIsVUFBRSxVQUFVLEtBQUssWUFBWSxLQUFLO0FBQ2xDLFVBQUUsVUFBVTtBQUNaLGNBQU0sT0FBTztBQUNiLGlCQUFTLElBQUksR0FBRyxLQUFLLE1BQU0sS0FBSztBQUM5QixnQkFBTSxPQUFPLElBQUk7QUFDakIsZ0JBQU0sTUFBTSxLQUFLLFFBQVEsT0FBTyxLQUFLLEtBQUs7QUFDMUMsZ0JBQU0sSUFBSSxLQUFLLFVBQVUsT0FBTyxPQUFPO0FBQ3ZDLGdCQUFNLEtBQUssS0FBSyxJQUFJLEtBQUssSUFBSSxHQUFHLElBQUk7QUFDcEMsZ0JBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxJQUFJLEdBQUcsSUFBSTtBQUNwQyxjQUFJLE1BQU0sRUFBRyxHQUFFLE9BQU8sSUFBSSxFQUFFO0FBQUEsY0FDdkIsR0FBRSxPQUFPLElBQUksRUFBRTtBQUFBLFFBQ3RCO0FBQ0EsVUFBRSxXQUFXO0FBQUEsTUFDZjtBQUFBLElBQ0Y7QUFBQSxJQUVRLFdBQVcsV0FBNEI7QUFDN0MsVUFBSSxDQUFDLEtBQUssYUFBYztBQUN4QixZQUFNLElBQUksS0FBSztBQUNmLFFBQUUsTUFBTTtBQUdSLFVBQUksS0FBSyxVQUFVLGtCQUFrQixLQUFLLFVBQVUsZUFBZSxLQUFLLGVBQWUsV0FBVztBQUNoRyxjQUFNLGVBQWUsbUJBQW1CLEtBQUssVUFBVSxhQUFhLEVBQUUsRUFBRSxJQUFJLENBQUMsTUFBTSxLQUFLLGVBQWUsQ0FBQyxDQUFDO0FBQ3pHLFVBQUUsVUFBVSxHQUFHLE9BQVUsSUFBSTtBQUM3QixpQkFBUyxJQUFJLEdBQUcsSUFBSSxhQUFhLFFBQVEsS0FBSyxHQUFHO0FBQy9DLGdCQUFNLElBQUksYUFBYSxDQUFDO0FBQ3hCLGdCQUFNLElBQUksY0FBYyxJQUFJLEtBQUssYUFBYSxNQUFNO0FBQ3BELFlBQUUsVUFBVTtBQUNaLFlBQUUsT0FBTyxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQ2pCLFlBQUUsT0FBTyxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQ2pCLFlBQUUsV0FBVztBQUFBLFFBQ2Y7QUFBQSxNQUNGO0FBR0EsWUFBTSxXQUNKLEtBQUssUUFBUSxjQUFjLFlBQ3ZCLFFBQ0EsS0FBSyxRQUFRLGNBQWMsaUJBQ3pCLFdBQ0E7QUFHUixVQUFJLEtBQUssVUFBVSxZQUFZLEtBQUssUUFBUSxLQUFLLFFBQVEsQ0FBQyxLQUFLLFFBQVEsV0FBVztBQUNoRixjQUFNLFdBQVcsS0FBSyxJQUFJLE1BQU0sS0FBSyxRQUFRLEtBQUssSUFBSTtBQUN0RCxVQUFFLFVBQVUsT0FBVSxRQUFRO0FBQzlCLFVBQUUsWUFBWSxLQUFLLE9BQU8sU0FBUyxLQUFLLE9BQU8sVUFBVSxLQUFLLE9BQU8sWUFBWSxNQUFNLEtBQUssT0FBTyxZQUFZLE1BQU0sS0FBSyxPQUFPLFlBQVksSUFBSTtBQUFBLE1BQ25KO0FBR0EsUUFBRSxVQUFVLFNBQVUsSUFBSTtBQUMxQixRQUFFLFVBQVU7QUFDWixnQkFBVSxRQUFRLENBQUMsSUFBSSxNQUFNO0FBQzNCLFlBQUksTUFBTSxFQUFHLEdBQUUsT0FBTyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQUEsWUFDM0IsR0FBRSxPQUFPLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFBQSxNQUMxQixDQUFDO0FBQ0QsUUFBRSxVQUFVO0FBQ1osUUFBRSxTQUFTO0FBR1gsUUFBRSxVQUFVLEdBQUcsVUFBVSxJQUFJO0FBQzdCLFFBQUUsV0FBVztBQUNiLFFBQUUsVUFBVSxLQUFLLFVBQVUsSUFBSTtBQUMvQixRQUFFLFdBQVc7QUFHYixZQUFNLFVBQVUsS0FBSyxlQUFlLEtBQUssY0FBYyxDQUFDLENBQUM7QUFDekQsWUFBTSxVQUFVLEtBQUssZUFBZSxLQUFLLGNBQWMsQ0FBQyxDQUFDO0FBQ3pELFFBQUUsVUFBVSxHQUFHLFNBQVUsSUFBSTtBQUM3QixRQUFFLFVBQVU7QUFDWixRQUFFLE9BQU8sUUFBUSxHQUFHLFFBQVEsQ0FBQztBQUM3QixRQUFFLE9BQU8sUUFBUSxHQUFHLFFBQVEsQ0FBQztBQUM3QixRQUFFLFdBQVc7QUFHYixVQUFJLEtBQUssVUFBVSxhQUFhO0FBQzlCLGNBQU0sS0FBSyxLQUFLLFVBQVU7QUFDMUIsY0FBTSxLQUFLLEtBQUssZUFBZSxFQUFFLEdBQUcsR0FBRyxJQUFJLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFDckQsY0FBTSxLQUFLLEdBQUcsS0FBSyxLQUFLLE9BQU87QUFDL0IsY0FBTSxLQUFLLEdBQUcsS0FBSyxLQUFLLE9BQU87QUFDL0IsVUFBRSxVQUFVLFFBQVUsSUFBSTtBQUMxQixVQUFFLFlBQVksR0FBRyxHQUFHLEdBQUcsR0FBRyxLQUFLLEdBQUcsS0FBSyxDQUFDO0FBQ3hDLFVBQUUsVUFBVSxLQUFLLFNBQVUsSUFBSTtBQUMvQixVQUFFLGNBQWMsR0FBRyxHQUFHLEdBQUcsR0FBRyxLQUFLLEdBQUcsS0FBSyxDQUFDO0FBQzFDLGFBQUssYUFBYSxTQUFTLFlBQVksR0FBRyxHQUFHLEdBQUcsQ0FBQyxFQUFFLFdBQVcsSUFBSTtBQUFBLE1BQ3BFLE9BQU87QUFDTCxhQUFLLGFBQWEsU0FBUyxXQUFXLEtBQUs7QUFBQSxNQUM3QztBQUdBLFVBQUksS0FBSyxlQUFlLFdBQVc7QUFDakMsY0FBTSxLQUFLLEtBQUssT0FBTztBQUN2QixjQUFNLEtBQUssS0FBSyxPQUFPO0FBR3ZCLGNBQU0sVUFBVSxLQUFLLElBQUksS0FBSyxLQUFLLElBQUksSUFBSSxLQUFLLFFBQVEsS0FBSyxHQUFHLENBQUM7QUFDakUsYUFBSyxVQUFVLEdBQUcsSUFBSSxJQUFJLEtBQUssU0FBUyxJQUFJLFVBQVUsR0FBRztBQUN6RCxhQUFLLGFBQWEsTUFBTSxZQUFZLEtBQUssVUFBVSxJQUFJLEVBQUUsRUFBRSxXQUFXLElBQUk7QUFHMUUsWUFBSSxLQUFLLFVBQVUsWUFBWSxLQUFLLElBQUksS0FBSyxRQUFRLEVBQUUsSUFBSSxNQUFNO0FBQy9ELGdCQUFNLFVBQVUsS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLEtBQUssUUFBUSxFQUFFLElBQUksRUFBRSxDQUFDO0FBQzFFLGdCQUFNLE1BQU0sS0FBSyxRQUFRLE1BQU0sSUFBSSxLQUFLO0FBQ3hDLGVBQUssVUFBVSxHQUFHLElBQUksSUFBSSxJQUFJLEtBQUssTUFBTSxTQUFTLE9BQVUsSUFBSTtBQUNoRSxlQUFLLGFBQWEsTUFBTSxZQUFZLElBQUksS0FBSyxPQUFPLFVBQVUsR0FBRyxFQUFFLFdBQVcsSUFBSTtBQUFBLFFBQ3BGLE9BQU87QUFDTCxlQUFLLGFBQWEsTUFBTSxXQUFXLEtBQUs7QUFBQSxRQUMxQztBQUFBLE1BQ0YsT0FBTztBQUNMLGFBQUssYUFBYSxNQUFNLFdBQVcsS0FBSztBQUN4QyxhQUFLLGFBQWEsTUFBTSxXQUFXLEtBQUs7QUFBQSxNQUMxQztBQUFBLElBQ0Y7QUFBQSxJQUVRLFVBQ04sR0FDQSxJQUNBLElBQ0EsSUFDQSxJQUNBLE9BQ0EsT0FDTTtBQUNOLFFBQUUsVUFBVSxHQUFHLE9BQU8sS0FBSztBQUMzQixRQUFFLFVBQVU7QUFDWixRQUFFLE9BQU8sSUFBSSxFQUFFO0FBQ2YsUUFBRSxPQUFPLElBQUksRUFBRTtBQUNmLFFBQUUsV0FBVztBQUViLFlBQU0sUUFBUSxLQUFLLE1BQU0sS0FBSyxJQUFJLEtBQUssRUFBRTtBQUN6QyxZQUFNLFVBQVU7QUFDaEIsUUFBRSxVQUFVLE9BQU8sS0FBSztBQUN4QixRQUFFLFVBQVU7QUFDWixRQUFFLE9BQU8sSUFBSSxFQUFFO0FBQ2YsUUFBRSxPQUFPLEtBQUssVUFBVSxLQUFLLElBQUksUUFBUSxJQUFJLEdBQUcsS0FBSyxVQUFVLEtBQUssSUFBSSxRQUFRLElBQUksQ0FBQztBQUNyRixRQUFFLE9BQU8sS0FBSyxVQUFVLEtBQUssSUFBSSxRQUFRLElBQUksR0FBRyxLQUFLLFVBQVUsS0FBSyxJQUFJLFFBQVEsSUFBSSxDQUFDO0FBQ3JGLFFBQUUsVUFBVTtBQUNaLFFBQUUsU0FBUztBQUFBLElBQ2I7QUFBQSxJQUVRLGdCQUFzQjtBQUM1QixVQUFJLENBQUMsS0FBSyxlQUFnQjtBQUMxQixZQUFNLElBQUksS0FBSztBQUNmLFFBQUUsTUFBTTtBQUVSLFVBQUksS0FBSyxlQUFlLFVBQVc7QUFFbkMsWUFBTSxRQUFRLElBQUksT0FBTyxLQUFLLElBQUksS0FBSyxZQUFZLFlBQVksR0FBRztBQUVsRSxlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssY0FBYyxRQUFRLEtBQUs7QUFDbEQsY0FBTSxLQUFLLEtBQUssZUFBZSxLQUFLLGNBQWMsQ0FBQyxDQUFDO0FBQ3BELGNBQU0sYUFBYSxNQUFNLEtBQUs7QUFDOUIsY0FBTSxhQUFhLE1BQU0sS0FBSztBQUc5QixVQUFFLFVBQVUsR0FBRyxPQUFVLGFBQWEsT0FBTyxJQUFJO0FBQ2pELFVBQUUsYUFBYSxHQUFHLEdBQUcsR0FBRyxJQUFJLGFBQWEsS0FBSyxPQUFPLGFBQWEsUUFBUSxFQUFFO0FBRzVFLFVBQUUsVUFBVSxhQUFhLFdBQVcsUUFBVSxJQUFJO0FBQ2xELFVBQUUsV0FBVyxHQUFHLEdBQUcsR0FBRyxHQUFHLGFBQWEsSUFBSSxHQUFHO0FBQzdDLFVBQUUsVUFBVSxLQUFLLGFBQWEsVUFBVyxPQUFVLENBQUM7QUFDcEQsVUFBRSxhQUFhLEdBQUcsR0FBRyxHQUFHLEdBQUcsYUFBYSxJQUFJLEdBQUc7QUFBQSxNQUNqRDtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUdsMEJPLE1BQU0sZ0JBQU4sTUFBb0I7QUFBQSxJQUNqQjtBQUFBLElBQ0EsZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ3RELFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxtQkFBbUIsU0FBUyxlQUFlLG9CQUFvQjtBQUFBLElBRS9ELGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNsRCxpQkFBaUIsU0FBUyxlQUFlLGtCQUFrQjtBQUFBLElBQzNELGdCQUFnQixTQUFTLGVBQWUsaUJBQWlCO0FBQUEsSUFDekQsZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ3RELFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUU5QyxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDcEQsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2xELGlCQUFpQixTQUFTLGVBQWUsaUJBQWlCO0FBQUEsSUFDMUQsYUFBYSxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ25ELFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFBQSxJQUU1QyxjQUFjLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDckQsV0FBVyxTQUFTLGVBQWUsWUFBWTtBQUFBLElBQy9DLFdBQVcsU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUMvQyxZQUFZLFNBQVMsZUFBZSxhQUFhO0FBQUEsSUFFakQsZ0JBQWdCLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxJQUN6RCxjQUFjLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDckQsV0FBVyxTQUFTLGVBQWUsWUFBWTtBQUFBLElBQy9DLFdBQVcsU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUMvQyxZQUFZLFNBQVMsZUFBZSxhQUFhO0FBQUEsSUFFakQsV0FBVyxTQUFTLGVBQWUsWUFBWTtBQUFBLElBQy9DLGNBQWMsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUVyRCxnQkFBZ0IsU0FBUyxlQUFlLGlCQUFpQjtBQUFBLElBQ3pELFlBQVksU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNqRCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFFOUMsa0JBQWtCLFNBQVMsZUFBZSxtQkFBbUI7QUFBQSxJQUM3RCxjQUFjLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDckQsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBRWxELGtCQUFrQixTQUFTLGVBQWUsbUJBQW1CO0FBQUEsSUFDN0QsY0FBYyxTQUFTLGVBQWUsZUFBZTtBQUFBLElBRXJELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxnQkFBZ0IsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBQ3hELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDcEQsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2xELG1CQUFtQixTQUFTLGVBQWUsbUJBQW1CO0FBQUEsSUFDOUQsZUFBZSxTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsSUFFdkQsZ0JBQWdCLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUN4RCxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFFdEQsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDcEQsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2xELGNBQWMsU0FBUyxlQUFlLGNBQWM7QUFBQSxJQUNwRCxpQkFBaUIsU0FBUyxlQUFlLGlCQUFpQjtBQUFBLElBQzFELGdCQUFnQixTQUFTLGVBQWUsaUJBQWlCO0FBQUEsSUFFekQsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBRTVDLHFCQUE4QjtBQUFBLElBQzlCLGVBQThCLENBQUM7QUFBQSxJQUV2QyxZQUFZLFdBQXlCO0FBQ25DLFdBQUssS0FBSztBQUNWLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssV0FBVztBQUFBLElBQ2xCO0FBQUEsSUFFUSxtQkFBeUI7QUFDL0IsV0FBSyxhQUFhLFlBQVksaUJBQWlCO0FBQUEsUUFDN0MsQ0FBQyxVQUFVO0FBQUE7QUFBQSx1Q0FFc0IsTUFBTSxJQUFJO0FBQUEsdUNBQ1YsTUFBTSxJQUFJO0FBQUE7QUFBQTtBQUFBLE1BRzdDLEVBQUUsS0FBSyxFQUFFO0FBQUEsSUFDWDtBQUFBLElBRVEsYUFBbUI7QUFDekIsV0FBSyxTQUFTLGlCQUFpQixTQUFTLE1BQU07QUFDNUMsYUFBSyxHQUFHLFVBQVU7QUFDbEIsYUFBSyxHQUFHLFlBQVksS0FBSyxrQkFBa0I7QUFBQSxNQUM3QyxDQUFDO0FBRUQsZUFBUyxlQUFlLFdBQVcsRUFBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3BFLGFBQUssR0FBRyxVQUFVO0FBQ2xCLGFBQUssR0FBRyxhQUFhO0FBQUEsTUFDdkIsQ0FBQztBQUVELGVBQVMsZUFBZSxZQUFZLEVBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUNyRSxhQUFLLEdBQUcsVUFBVTtBQUNsQixhQUFLLEdBQUcsWUFBWTtBQUFBLE1BQ3RCLENBQUM7QUFFRCxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTTtBQUMzQyxjQUFNLFFBQVEsS0FBSyxHQUFHLGFBQWE7QUFDbkMsYUFBSyxjQUFjLEtBQUs7QUFBQSxNQUMxQixDQUFDO0FBRUQsZUFBUyxlQUFlLFdBQVcsRUFBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3BFLGFBQUssR0FBRyxVQUFVO0FBQ2xCLGFBQUssV0FBVyxVQUFVLElBQUksUUFBUTtBQUN0QyxhQUFLLGNBQWMsVUFBVSxPQUFPLFFBQVE7QUFDNUMsYUFBSyxHQUFHLGlCQUFpQixJQUFJO0FBQUEsTUFDL0IsQ0FBQztBQUVELGVBQVMsZUFBZSxvQkFBb0IsRUFBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQzdFLGFBQUssR0FBRyxVQUFVO0FBQ2xCLGFBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUN6QyxhQUFLLFdBQVcsVUFBVSxPQUFPLFFBQVE7QUFDekMsYUFBSyxHQUFHLGlCQUFpQixLQUFLO0FBQUEsTUFDaEMsQ0FBQztBQUVELFdBQUssYUFBYSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2hELGFBQUssR0FBRyxVQUFVO0FBQ2xCLGFBQUssb0JBQW9CO0FBQUEsTUFDM0IsQ0FBQztBQUVELGVBQVMsZUFBZSxjQUFjLEVBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUN2RSxhQUFLLEdBQUcsVUFBVTtBQUNsQixhQUFLLEdBQUcsZUFBZTtBQUFBLE1BQ3pCLENBQUM7QUFFRCxlQUFTLGVBQWUsa0JBQWtCLEVBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUMzRSxhQUFLLEdBQUcsVUFBVTtBQUNsQixhQUFLLFlBQVksVUFBVSxJQUFJLFFBQVE7QUFDdkMsYUFBSyxHQUFHLGFBQWE7QUFBQSxNQUN2QixDQUFDO0FBRUQsV0FBSyxjQUFjLGlCQUFpQixTQUFTLE1BQU07QUFDakQsYUFBSyxHQUFHLFVBQVU7QUFDbEIsYUFBSyxZQUFZLFVBQVUsSUFBSSxRQUFRO0FBQ3ZDLGFBQUssR0FBRyxZQUFZO0FBQUEsTUFDdEIsQ0FBQztBQUVELFdBQUssU0FBUyxpQkFBaUIsU0FBUyxNQUFNO0FBQzVDLGNBQU0sSUFBSSxXQUFXLEtBQUssU0FBUyxLQUFLO0FBQ3hDLGFBQUssR0FBRyxZQUFZLENBQUM7QUFBQSxNQUN2QixDQUFDO0FBRUQsZUFBUyxlQUFlLGNBQWMsRUFBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3ZFLGFBQUssR0FBRyxVQUFVO0FBQ2xCLGNBQU0sSUFBSSxLQUFLLElBQUksSUFBSSxXQUFXLEtBQUssU0FBUyxLQUFLLElBQUksR0FBRztBQUM1RCxhQUFLLFNBQVMsUUFBUSxPQUFPLENBQUM7QUFDOUIsYUFBSyxHQUFHLFlBQVksQ0FBQztBQUFBLE1BQ3ZCLENBQUM7QUFFRCxlQUFTLGVBQWUsWUFBWSxFQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDckUsYUFBSyxHQUFHLFVBQVU7QUFDbEIsY0FBTSxJQUFJLEtBQUssSUFBSSxJQUFJLFdBQVcsS0FBSyxTQUFTLEtBQUssSUFBSSxHQUFHO0FBQzVELGFBQUssU0FBUyxRQUFRLE9BQU8sQ0FBQztBQUM5QixhQUFLLEdBQUcsWUFBWSxDQUFDO0FBQUEsTUFDdkIsQ0FBQztBQUVELFdBQUssV0FBVyxpQkFBaUIsU0FBUyxNQUFNO0FBQzlDLGNBQU0sSUFBSSxXQUFXLEtBQUssV0FBVyxLQUFLO0FBQzFDLGFBQUssR0FBRyxjQUFjLENBQUM7QUFBQSxNQUN6QixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sU0FBUyxVQUEwQjtBQUN4QyxXQUFLLFNBQVMsV0FBVztBQUN6QixXQUFLLFNBQVMsY0FBYztBQUM1QixXQUFLLGlCQUFpQixRQUFRO0FBQUEsSUFDaEM7QUFBQSxJQUVPLGlCQUFpQixVQUEwQjtBQUNoRCxXQUFLLGlCQUFpQixZQUFZO0FBQ2xDLGlCQUFXLE1BQU0sWUFBWTtBQUMzQixjQUFNLE1BQU0sU0FBUyxjQUFjLFFBQVE7QUFDM0MsWUFBSSxZQUFZO0FBQ2hCLFlBQUksR0FBRyxPQUFPLEtBQUssbUJBQW9CLEtBQUksVUFBVSxJQUFJLFFBQVE7QUFDakUsWUFBSSxTQUFTLGNBQWMsU0FBUyxHQUFHLEVBQUUsRUFBRyxLQUFJLFVBQVUsSUFBSSxTQUFTO0FBQ3ZFLFlBQUksY0FBYyxTQUFTLGNBQWMsU0FBUyxHQUFHLEVBQUUsSUFBSSxVQUFLLEdBQUcsU0FBUyxLQUFLLEdBQUc7QUFDcEYsWUFBSSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xDLGVBQUssR0FBRyxVQUFVO0FBQ2xCLGVBQUsscUJBQXFCLEdBQUc7QUFDN0IsZUFBSyxpQkFBaUIsUUFBUTtBQUFBLFFBQ2hDLENBQUM7QUFDRCxhQUFLLGlCQUFpQixZQUFZLEdBQUc7QUFBQSxNQUN2QztBQUFBLElBQ0Y7QUFBQSxJQUVPLGNBQWMsT0FBc0I7QUFDekMsV0FBSyxRQUFRLGNBQWMsUUFBUSxVQUFVO0FBQUEsSUFDL0M7QUFBQSxJQUVPLFVBQVUsVUFBMEI7QUFDekMsV0FBSyxhQUFhLFVBQVUsT0FBTyxRQUFRO0FBQzNDLFdBQUssV0FBVyxVQUFVLElBQUksUUFBUTtBQUN0QyxXQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsV0FBSyxZQUFZLFVBQVUsSUFBSSxRQUFRO0FBQ3ZDLFdBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUN6QyxXQUFLLGlCQUFpQixRQUFRO0FBQUEsSUFDaEM7QUFBQSxJQUVPLFlBQVksV0FBNEIsUUFBZ0IsU0FBdUI7QUFDcEYsV0FBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQ3hDLFdBQUssWUFBWSxVQUFVLElBQUksUUFBUTtBQUN2QyxXQUFLLFdBQVcsVUFBVSxPQUFPLFFBQVE7QUFFekMsV0FBSyxlQUFlLGNBQWMsVUFBVTtBQUM1QyxXQUFLLGNBQWMsY0FBYyxVQUFVO0FBQzNDLFdBQUssYUFBYSxjQUFjLFVBQVU7QUFDMUMsV0FBSyxZQUFZLGNBQWMsZUFBVSxVQUFVLFNBQVMsUUFBUSxDQUFDLENBQUM7QUFFdEUsWUFBTSxZQUFZLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxHQUFJLFVBQVUsV0FBVyxPQUFRLEdBQUcsQ0FBQztBQUM3RSxXQUFLLFVBQVUsTUFBTSxPQUFPLEdBQUcsU0FBUztBQUV4QyxVQUFJLFVBQVUsYUFBYSxVQUFhLFVBQVUsT0FBTyxXQUFXO0FBQ2xFLGFBQUssY0FBYyxVQUFVLE9BQU8sUUFBUTtBQUM1QyxhQUFLLFlBQVksY0FBYyxVQUFVLFdBQVcsY0FBUyxVQUFVLFNBQVMsUUFBUSxDQUFDLENBQUMsS0FBSztBQUMvRixjQUFNLFlBQVksS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLEtBQU0sVUFBVSxZQUFZLE1BQU0sS0FBTSxHQUFHLENBQUM7QUFDcEYsYUFBSyxVQUFVLE1BQU0sT0FBTyxHQUFHLFNBQVM7QUFBQSxNQUMxQyxPQUFPO0FBQ0wsYUFBSyxjQUFjLFVBQVUsSUFBSSxRQUFRO0FBQUEsTUFDM0M7QUFFQSxVQUFJLFVBQVUsVUFBVTtBQUN0QixhQUFLLGNBQWMsVUFBVSxPQUFPLFFBQVE7QUFDNUMsYUFBSyxTQUFTLFFBQVEsT0FBTyxNQUFNO0FBQ25DLGFBQUssVUFBVSxjQUFjLEdBQUcsVUFBVSxJQUFJLE1BQU0sRUFBRSxHQUFHLE9BQU8sUUFBUSxDQUFDLENBQUM7QUFBQSxNQUM1RSxPQUFPO0FBQ0wsYUFBSyxjQUFjLFVBQVUsSUFBSSxRQUFRO0FBQUEsTUFDM0M7QUFFQSxVQUFJLFVBQVUsbUJBQW1CO0FBQy9CLGFBQUssZ0JBQWdCLFVBQVUsT0FBTyxRQUFRO0FBQzlDLGFBQUssV0FBVyxRQUFRLE9BQU8sT0FBTztBQUN0QyxhQUFLLFlBQVksY0FBYyxHQUFHLEtBQUssTUFBTSxPQUFPLENBQUM7QUFBQSxNQUN2RCxPQUFPO0FBQ0wsYUFBSyxnQkFBZ0IsVUFBVSxJQUFJLFFBQVE7QUFBQSxNQUM3QztBQUVBLFdBQUssU0FBUyxjQUFjLFVBQVUsZUFBZSxJQUFJLEdBQUcsVUFBVSxhQUFhLFFBQVEsQ0FBQyxDQUFDLE1BQU07QUFDbkcsV0FBSyxTQUFTLFVBQVUsT0FBTyxRQUFRO0FBQ3ZDLFdBQUssZ0JBQWdCLFVBQVUsSUFBSSxRQUFRO0FBQzNDLFdBQUssWUFBWSxVQUFVLElBQUksUUFBUTtBQUN2QyxXQUFLLFdBQVcsVUFBVSxJQUFJLFFBQVE7QUFBQSxJQUN4QztBQUFBLElBRU8sYUFBYSxZQUErQjtBQUNqRCxXQUFLLGVBQWUsV0FDakIsSUFBSSxDQUFDLE9BQU8sY0FBYyxFQUFFLENBQUMsRUFDN0IsT0FBTyxDQUFDLE1BQXdCLFFBQVEsQ0FBQyxDQUFDO0FBQzdDLFVBQUksS0FBSyxhQUFhLFdBQVcsRUFBRyxRQUFPO0FBQzNDLFdBQUssc0JBQXNCO0FBQzNCLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSx3QkFBOEI7QUFDcEMsWUFBTSxPQUFPLEtBQUssYUFBYSxDQUFDO0FBQ2hDLFVBQUksQ0FBQyxNQUFNO0FBQ1QsYUFBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQ3hDLGFBQUssV0FBVyxVQUFVLE9BQU8sUUFBUTtBQUN6QyxhQUFLLEdBQUcsZ0JBQWdCO0FBQ3hCO0FBQUEsTUFDRjtBQUNBLFdBQUssV0FBVyxVQUFVLElBQUksUUFBUTtBQUN0QyxXQUFLLGNBQWMsY0FBYyxLQUFLO0FBQ3RDLFdBQUssYUFBYSxjQUFjLEtBQUs7QUFDckMsV0FBSyxZQUFZLGNBQWMsS0FBSztBQUNwQyxXQUFLLFdBQVcsY0FBYyxLQUFLO0FBQ25DLFdBQUssaUJBQWlCLGNBQWMsS0FBSztBQUN6QyxXQUFLLGFBQWEsY0FBYyxLQUFLLGVBQWU7QUFDcEQsV0FBSyxhQUFhLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDN0M7QUFBQSxJQUVPLHNCQUE0QjtBQUNqQyxXQUFLLGFBQWEsTUFBTTtBQUN4QixXQUFLLHNCQUFzQjtBQUFBLElBQzdCO0FBQUEsSUFFTyxrQkFBd0I7QUFDN0IsVUFBSSxDQUFDLEtBQUssYUFBYSxVQUFVLFNBQVMsUUFBUSxHQUFHO0FBQ25ELGFBQUssZUFBZSxDQUFDO0FBQ3JCLGFBQUssYUFBYSxVQUFVLElBQUksUUFBUTtBQUN4QyxhQUFLLFdBQVcsVUFBVSxPQUFPLFFBQVE7QUFDekMsYUFBSyxHQUFHLGdCQUFnQjtBQUFBLE1BQzFCO0FBQ0EsVUFBSSxDQUFDLEtBQUssY0FBYyxVQUFVLFNBQVMsUUFBUSxHQUFHO0FBQ3BELGFBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUN6QyxhQUFLLFdBQVcsVUFBVSxPQUFPLFFBQVE7QUFDekMsYUFBSyxHQUFHLGlCQUFpQixLQUFLO0FBQUEsTUFDaEM7QUFBQSxJQUNGO0FBQUEsSUFFTyxlQUFlLFdBQWdDO0FBQ3BELFVBQUksY0FBYyxRQUFRLFlBQVksS0FBSyxhQUFhLGVBQWUsUUFBUTtBQUM3RSxhQUFLLGVBQWUsVUFBVSxJQUFJLFFBQVE7QUFDMUM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxPQUFPLGVBQWUsU0FBUztBQUNyQyxXQUFLLFdBQVcsY0FBYyxLQUFLO0FBQ25DLFdBQUssUUFBUSxjQUFjLEtBQUs7QUFDaEMsV0FBSyxlQUFlLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDL0M7QUFBQSxJQUVPLGdCQUNMLFdBQ0EsU0FDQSxlQUNBLFFBQ0EsU0FDQSxTQUNBLGNBQ007QUFFTixVQUFJLFVBQVUsZUFBZSxHQUFHO0FBQzlCLGFBQUssU0FBUyxjQUFjLEdBQUcsS0FBSyxJQUFJLEdBQUcsYUFBYSxFQUFFLFFBQVEsQ0FBQyxDQUFDO0FBQ3BFLGFBQUssU0FBUyxVQUFVLE9BQU8sVUFBVSxpQkFBaUIsRUFBRTtBQUFBLE1BQzlEO0FBR0EsV0FBSyxTQUFTLGNBQWMsUUFBUSxHQUFHLFFBQVEsQ0FBQztBQUNoRCxXQUFLLFNBQVMsWUFDWixpQkFBaUIsUUFBUSxNQUFNLFVBQVUsV0FBVyxTQUFTLFFBQVEsTUFBTSxVQUFVLFdBQVcsTUFBTSxTQUFTO0FBQ2pILFlBQU0sUUFBUSxLQUFLLElBQUksS0FBSyxLQUFLLElBQUksR0FBSSxRQUFRLEtBQUssT0FBUSxHQUFHLENBQUM7QUFDbEUsV0FBSyxTQUFTLE1BQU0sUUFBUSxHQUFHLEtBQUs7QUFHcEMsVUFBSSxVQUFVLGFBQWEsVUFBYSxVQUFVLE9BQU8sV0FBVztBQUNsRSxhQUFLLFNBQVMsY0FBYyxHQUFHLFFBQVEsR0FBRyxRQUFRLENBQUMsQ0FBQyxNQUFNLFFBQVEsV0FBVyxRQUFRLENBQUMsQ0FBQztBQUN2RixjQUFNLFNBQVMsUUFBUSxlQUFlLFVBQVUsWUFBWSxPQUFPLFFBQVEsT0FBTyxVQUFVLGNBQWMsUUFBUSxDQUFDLFFBQVE7QUFDM0gsYUFBSyxTQUFTLFlBQVksaUJBQWlCLFFBQVEsWUFBWSxRQUFRLFNBQVMsU0FBUztBQUN6RixjQUFNLFFBQVEsS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLEdBQUksS0FBSyxJQUFJLEdBQUcsUUFBUSxVQUFVLElBQUksS0FBTSxHQUFHLENBQUM7QUFDckYsYUFBSyxTQUFTLE1BQU0sUUFBUSxHQUFHLEtBQUs7QUFBQSxNQUN0QztBQUdBLFlBQU0sUUFBUSxLQUFLLE1BQU0sS0FBSyxNQUFNLFFBQVEsY0FBYyxDQUFDO0FBQzNELFlBQU0sU0FBUyxRQUFRLGlCQUFpQixLQUFLLElBQUksSUFBSSxLQUFLO0FBQzFELFdBQUssU0FBUyxjQUFjLE1BQU0sT0FBTyxRQUFRLENBQUMsQ0FBQyxJQUFJLEtBQUs7QUFFNUQsV0FBSyxZQUFZLGNBQWMsUUFBUSxVQUFVLFlBQVk7QUFDN0QsV0FBSyxZQUFZLFlBQVksYUFBYSxRQUFRLFNBQVM7QUFHM0QsVUFBSSxVQUFVLFVBQVU7QUFDdEIsYUFBSyxVQUFVLGNBQWMsR0FBRyxVQUFVLElBQUksTUFBTSxFQUFFLEdBQUcsT0FBTyxRQUFRLENBQUMsQ0FBQztBQUMxRSxZQUFJLFNBQVMsa0JBQWtCLEtBQUssVUFBVTtBQUM1QyxlQUFLLFNBQVMsUUFBUSxPQUFPLE1BQU07QUFBQSxRQUNyQztBQUFBLE1BQ0Y7QUFDQSxVQUFJLFVBQVUsbUJBQW1CO0FBQy9CLGFBQUssWUFBWSxjQUFjLEdBQUcsS0FBSyxNQUFNLE9BQU8sQ0FBQztBQUFBLE1BQ3ZEO0FBR0EsV0FBSyxZQUFZLFVBQVUsT0FBTyxVQUFVLENBQUMsUUFBUSxTQUFTO0FBQzlELFVBQUksS0FBSyxJQUFJLE9BQU8sSUFBSSxNQUFNO0FBQzVCLGNBQU0sTUFBTSxVQUFVLElBQUksV0FBVztBQUNyQyxhQUFLLFdBQVcsY0FBYyxvQkFBb0IsVUFBVSxJQUFJLE1BQU0sRUFBRSxHQUFHLFFBQVEsUUFBUSxDQUFDLENBQUMsU0FBTSxHQUFHO0FBQ3RHLGFBQUssV0FBVyxVQUFVLE9BQU8sUUFBUTtBQUFBLE1BQzNDLE9BQU87QUFDTCxhQUFLLFdBQVcsVUFBVSxJQUFJLFFBQVE7QUFBQSxNQUN4QztBQUdBLFVBQUksVUFBVSxlQUFlLEtBQUssZUFBZSxNQUFNO0FBQ3JELGFBQUssZ0JBQWdCLFVBQVUsT0FBTyxRQUFRO0FBQzlDLGFBQUssWUFBWSxNQUFNLFFBQVEsR0FBRyxLQUFLLElBQUksS0FBSyxlQUFlLEdBQUcsQ0FBQztBQUFBLE1BQ3JFLE9BQU87QUFDTCxhQUFLLGdCQUFnQixVQUFVLElBQUksUUFBUTtBQUFBLE1BQzdDO0FBQUEsSUFDRjtBQUFBLElBRU8sV0FDTCxLQUNBLFdBQ0EsU0FDQSxlQUNBLGFBQ007QUFDTixXQUFLLGFBQWEsY0FBYyxNQUFNLDRCQUE0QjtBQUNsRSxXQUFLLFlBQVksY0FBYyxNQUFNLEdBQUcsVUFBVSxLQUFLLGVBQWU7QUFDdEUsV0FBSyxXQUFXLGNBQWMsTUFDMUIsMkNBQTJDLGNBQWMsUUFBUSxDQUFDLENBQUMsNEVBQ25FO0FBRUosWUFBTSxRQUErQztBQUFBLFFBQ25ELEVBQUUsT0FBTyxpQkFBaUIsS0FBSyxRQUFRLEdBQUcsUUFBUSxDQUFDLEVBQUU7QUFBQSxRQUNyRCxFQUFFLE9BQU8sY0FBYyxLQUFLLFFBQVEsVUFBVSxZQUFZLEVBQUU7QUFBQSxNQUM5RDtBQUNBLFVBQUksVUFBVSxhQUFhLFFBQVc7QUFDcEMsY0FBTSxLQUFLLEVBQUUsT0FBTyxlQUFlLEtBQUssR0FBRyxRQUFRLFdBQVcsUUFBUSxDQUFDLENBQUMsR0FBRyxDQUFDO0FBQUEsTUFDOUUsT0FBTztBQUNMLGNBQU0sS0FBSyxFQUFFLE9BQU8sYUFBYSxLQUFLLEdBQUcsS0FBSyxJQUFJLEdBQUcsYUFBYSxFQUFFLFFBQVEsQ0FBQyxDQUFDLElBQUksQ0FBQztBQUFBLE1BQ3JGO0FBQ0EsVUFBSSxLQUFLO0FBQ1AsY0FBTSxLQUFLLEVBQUUsT0FBTyxhQUFhLEtBQUssSUFBSSxXQUFXLEdBQUcsQ0FBQztBQUFBLE1BQzNEO0FBRUEsV0FBSyxZQUFZLFlBQVksTUFDMUI7QUFBQSxRQUNDLENBQUMsTUFBTTtBQUFBO0FBQUEsNkNBRThCLEVBQUUsS0FBSztBQUFBLDJDQUNULEVBQUUsR0FBRztBQUFBO0FBQUE7QUFBQSxNQUcxQyxFQUNDLEtBQUssRUFBRTtBQUVWLFdBQUssZUFBZSxjQUFjLFVBQVU7QUFFNUMsWUFBTSxrQkFBa0IsVUFBVSxTQUFTLFdBQVcsU0FBUztBQUMvRCxXQUFLLGNBQWMsY0FBYyxNQUM3QixrQkFDRSxpQkFDQSxVQUFVLFVBQVUsSUFDbEIsa0JBQ0EsbUJBQ0o7QUFFSixXQUFLLFlBQVksVUFBVSxPQUFPLFFBQVE7QUFBQSxJQUM1QztBQUFBLEVBQ0Y7OztBUGpiQSxNQUFNLFdBQVc7QUFFakIsTUFBTSxlQUF5QjtBQUFBLElBQzdCLGVBQWU7QUFBQSxJQUNmLGVBQWUsQ0FBQztBQUFBLElBQ2hCLGVBQWUsQ0FBQztBQUFBLElBQ2hCLGNBQWMsQ0FBQztBQUFBLElBQ2YsWUFBWTtBQUFBLEVBQ2Q7QUFFQSxpQkFBZSxjQUFpQztBQUM5QyxVQUFNLE1BQU0sTUFBTSxVQUFvQyxVQUFVLElBQUk7QUFDcEUsUUFBSSxDQUFDLE9BQU8sT0FBTyxRQUFRLFVBQVU7QUFDbkMsYUFBTztBQUFBLFFBQ0wsR0FBRztBQUFBLFFBQ0gsZUFBZSxDQUFDO0FBQUEsUUFDaEIsZUFBZSxDQUFDO0FBQUEsUUFDaEIsY0FBYyxDQUFDO0FBQUEsTUFDakI7QUFBQSxJQUNGO0FBQ0EsV0FBTztBQUFBLE1BQ0wsZUFBZTtBQUFBLE1BQ2YsZUFBZSxNQUFNLFFBQVEsSUFBSSxhQUFhLElBQUssSUFBSSxnQkFBOEIsQ0FBQztBQUFBLE1BQ3RGLGVBQWUsSUFBSSxpQkFBaUIsT0FBTyxJQUFJLGtCQUFrQixXQUFXLEVBQUUsR0FBRyxJQUFJLGNBQWMsSUFBSSxDQUFDO0FBQUEsTUFDeEcsY0FBYyxNQUFNLFFBQVEsSUFBSSxZQUFZLElBQUksSUFBSSxlQUFlLENBQUM7QUFBQSxNQUNwRSxZQUFZLE9BQU8sU0FBUyxJQUFJLFVBQVUsSUFBSyxJQUFJLGFBQXdCO0FBQUEsSUFDN0U7QUFBQSxFQUNGO0FBRUEsaUJBQWUsT0FBc0I7QUFFbkMsUUFBSSxTQUFTLFNBQVMsU0FBUyxNQUFNLE9BQU87QUFDMUMsWUFBTSxTQUFTLE1BQU07QUFBQSxJQUN2QjtBQUVBLFVBQU0sV0FBVyxNQUFNLFlBQVk7QUFHbkMsVUFBTSxRQUFRLFlBQVk7QUFBQSxNQUN4QixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxnQkFBZ0I7QUFBQSxNQUNoQixvQkFBb0I7QUFBQSxJQUN0QixDQUFDO0FBRUQsUUFBSSxjQUFjO0FBQ2xCLFFBQUksZUFBZTtBQUVuQixVQUFNLG1CQUFtQixNQUFNO0FBQzdCLFlBQU0sT0FBTztBQUNiLFVBQUksQ0FBQyxhQUFhO0FBQ2hCLHNCQUFjO0FBQ2QsYUFBSyxNQUNGLEtBQUs7QUFBQSxVQUNKLEtBQUs7QUFBQSxVQUNMLFNBQVM7QUFBQSxVQUNULE9BQU87QUFBQSxVQUNQLE9BQU87QUFBQSxVQUNQLE1BQU07QUFBQSxVQUNOLE9BQU87QUFBQSxRQUNULENBQUMsRUFDQSxLQUFLLE1BQU07QUFDVixjQUFJLENBQUMsY0FBYztBQUNqQiwyQkFBZTtBQUNmLGtCQUFNLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxVQUNoRTtBQUFBLFFBQ0YsQ0FBQztBQUFBLE1BQ0wsV0FBVyxDQUFDLGNBQWM7QUFDeEIsdUJBQWU7QUFDZixjQUFNLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxNQUNoRTtBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxZQUFZO0FBQzlCLFFBQUk7QUFFSixVQUFNLGlCQUFpQixDQUFDLFlBQXFCO0FBQzNDLHVCQUFpQjtBQUNqQixZQUFNLEtBQUssV0FBVyxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sT0FBTyxLQUFLLFdBQVcsQ0FBQztBQUNuRSxZQUFNLGlCQUFpQixHQUFHLGdCQUFnQixPQUFPLENBQUMsT0FBTyxDQUFDLFNBQVMsYUFBYSxTQUFTLEVBQUUsQ0FBQztBQUU1RixZQUFNLFdBQVcsU0FBUyxlQUFlLFNBQVMsQ0FBQztBQUNuRCxVQUFJLFlBQVksSUFBSSxNQUFNLFFBQVEsTUFBTSxVQUFVO0FBRWxELFVBQUksZUFBZSxTQUFTLEdBQUc7QUFDN0IsWUFBSSxhQUFhLGNBQWM7QUFDL0IsbUJBQVcsT0FBTyxnQkFBZ0I7QUFDaEMsY0FBSSxDQUFDLFNBQVMsYUFBYSxTQUFTLEdBQUcsR0FBRztBQUN4QyxxQkFBUyxhQUFhLEtBQUssR0FBRztBQUFBLFVBQ2hDO0FBQUEsUUFDRjtBQUNBLGFBQUssVUFBVSxVQUFVLFFBQVE7QUFBQSxNQUNuQztBQUFBLElBQ0Y7QUFFQSxVQUFNLElBQUksY0FBYztBQUFBLE1BQ3RCLGFBQWEsQ0FBQyxZQUFZO0FBQ3hCLHVCQUFlLE9BQU87QUFBQSxNQUN4QjtBQUFBLE1BQ0EsY0FBYyxNQUFNO0FBQ2xCLGNBQU0sa0JBQWtCO0FBQUEsTUFDMUI7QUFBQSxNQUNBLGNBQWMsTUFBTTtBQUNsQix5QkFBaUI7QUFDakIsZUFBTyxNQUFNLFdBQVc7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsYUFBYSxDQUFDLFFBQVE7QUFDcEIseUJBQWlCO0FBQ2pCLGNBQU0sT0FBTyxHQUFHO0FBQUEsTUFDbEI7QUFBQSxNQUNBLGVBQWUsQ0FBQyxZQUFZO0FBQzFCLHlCQUFpQjtBQUNqQixjQUFNLFlBQVksT0FBTztBQUFBLE1BQzNCO0FBQUEsTUFDQSxpQkFBaUIsTUFBTTtBQUNyQixjQUFNLGVBQWUsS0FBSztBQUFBLE1BQzVCO0FBQUEsTUFDQSxrQkFBa0IsQ0FBQyxTQUFTO0FBQzFCLGNBQU0sZUFBZSxJQUFJO0FBQUEsTUFDM0I7QUFBQSxNQUNBLGFBQWEsTUFBTTtBQUNqQixjQUFNLGFBQWE7QUFDbkIsY0FBTSxnQkFBZ0IsWUFBWSxJQUFJO0FBQ3RDLFlBQUksVUFBVSxRQUFRO0FBQUEsTUFDeEI7QUFBQSxNQUNBLGFBQWEsTUFBTTtBQUNqQixZQUFJLE1BQU0sZUFBZSxZQUFZO0FBQ25DLHlCQUFlLE1BQU0sVUFBVSxFQUFFO0FBQ2pDO0FBQUEsUUFDRjtBQUNBLGNBQU0sVUFBVSxNQUFNLFVBQVUsUUFBUTtBQUN4QyxZQUFJLFVBQVUsV0FBVyxRQUFRO0FBQy9CLHlCQUFlLFdBQVcsT0FBTyxFQUFFLEVBQUU7QUFBQSxRQUN2QyxPQUFPO0FBQ0wsZ0JBQU0sYUFBYTtBQUNuQixnQkFBTSxnQkFBZ0IsWUFBWSxJQUFJO0FBQ3RDLGNBQUksVUFBVSxRQUFRO0FBQUEsUUFDeEI7QUFBQSxNQUNGO0FBQUEsTUFDQSxjQUFjLE1BQU07QUFDbEIsdUJBQWUsTUFBTSxVQUFVLEVBQUU7QUFBQSxNQUNuQztBQUFBLE1BQ0EsZ0JBQWdCLE1BQU07QUFDcEIsY0FBTSxhQUFhO0FBQUEsTUFDckI7QUFBQSxNQUNBLFdBQVcsTUFBTTtBQUNmLHlCQUFpQjtBQUNqQixjQUFNLFFBQVEsU0FBUyxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQUEsTUFDekM7QUFBQSxJQUNGLENBQUM7QUFFRCxRQUFJLGNBQWMsTUFBTSxRQUFRLENBQUM7QUFFakMsVUFBTTtBQUFBLE1BQ0o7QUFBQSxRQUNFLGdCQUFnQjtBQUFBLFFBQ2hCLGdCQUFnQixNQUFNLE1BQU0sUUFBUSxXQUFXLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFBQSxRQUMvRCxlQUFlLE1BQU0sTUFBTSxRQUFRLFNBQVMsRUFBRSxRQUFRLEtBQUssQ0FBQztBQUFBLFFBQzVELGVBQWUsTUFBTSxNQUFNLFFBQVEsUUFBUSxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQUEsUUFDM0QsY0FBYyxNQUFNLE1BQU0sUUFBUSxTQUFTLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFBQSxRQUMzRCxXQUFXLE1BQU0sTUFBTSxRQUFRLFNBQVMsRUFBRSxRQUFRLElBQUksQ0FBQztBQUFBLE1BQ3pEO0FBQUEsTUFDQTtBQUFBLFFBQ0UsY0FBYyxNQUFNO0FBQ2xCLGNBQUksU0FBUyxRQUFRO0FBQUEsUUFDdkI7QUFBQSxRQUNBLGFBQWEsQ0FBQyxXQUFXLFNBQVMsZUFBZSxRQUFRLFNBQVMsU0FBUyxpQkFBaUI7QUFDMUYsY0FBSSxnQkFBZ0IsV0FBVyxTQUFTLGVBQWUsUUFBUSxTQUFTLFNBQVMsWUFBWTtBQUFBLFFBQy9GO0FBQUEsUUFDQSxnQkFBZ0IsQ0FBQyxjQUFjO0FBQzdCLGNBQUksZUFBZSxTQUFTO0FBQUEsUUFDOUI7QUFBQSxRQUNBLFlBQVksQ0FBQyxLQUFLLFdBQVcsU0FBUyxlQUFlLGdCQUFnQjtBQUNuRSxjQUFJLEtBQUs7QUFDUCxnQkFBSSxDQUFDLFNBQVMsY0FBYyxTQUFTLFVBQVUsRUFBRSxHQUFHO0FBQ2xELHVCQUFTLGNBQWMsS0FBSyxVQUFVLEVBQUU7QUFBQSxZQUMxQztBQUNBLGtCQUFNLFdBQVcsU0FBUyxjQUFjLFVBQVUsRUFBRTtBQUNwRCxnQkFBSSxhQUFhLFVBQWEsUUFBUSxLQUFLLFVBQVU7QUFDbkQsdUJBQVMsY0FBYyxVQUFVLEVBQUUsSUFBSSxPQUFPLFFBQVEsR0FBRyxRQUFRLENBQUMsQ0FBQztBQUFBLFlBQ3JFO0FBQ0EscUJBQVMsYUFBYSxLQUFLLElBQUksU0FBUyxZQUFZLE1BQU0sS0FBSztBQUMvRCxpQkFBSyxVQUFVLFVBQVUsUUFBUTtBQUFBLFVBQ25DO0FBQ0EsY0FBSSxXQUFXLEtBQUssV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLFFBQ3BFO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFFQSxVQUFNLGFBQWEsSUFBSSxlQUFBQyxRQUFPLEtBQUs7QUFBQSxNQUNqQyxNQUFNLGVBQUFBLFFBQU87QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLE9BQU8sT0FBTztBQUFBLE1BQ2QsUUFBUSxPQUFPO0FBQUEsTUFDZixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLFlBQVksZUFBQUEsUUFBTyxNQUFNO0FBQUEsTUFDM0I7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLFdBQVc7QUFBQSxRQUNYLGNBQWM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsT0FBTyxDQUFDLEtBQUs7QUFBQSxJQUNmLENBQUM7QUFHRCxlQUFXLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDN0QsUUFBRSxlQUFlO0FBQUEsSUFDbkIsQ0FBQztBQUVEO0FBQUEsTUFDRSxPQUFPO0FBQUEsUUFDTCxDQUFDLFFBQVEsR0FBRztBQUFBLFVBQ1YsR0FBRztBQUFBLFVBQ0gsWUFBWSxLQUFLLElBQUksU0FBUyxZQUFZLE1BQU0sS0FBSztBQUFBLFFBQ3ZEO0FBQUEsTUFDRjtBQUFBLE1BQ0EsRUFBRSxZQUFZLEtBQU07QUFBQSxJQUN0QjtBQUdBLFVBQU0sU0FBcUI7QUFBQSxNQUN6QixJQUFJLFFBQVE7QUFDVixlQUFPO0FBQUEsVUFDTCxRQUFRLE1BQU07QUFBQSxVQUNkLFNBQVMsTUFBTSxVQUFVO0FBQUEsVUFDekIsT0FBTyxNQUFNO0FBQUEsVUFDYixPQUFPLE1BQU07QUFBQSxVQUNiLGVBQWUsT0FBTyxNQUFNLGNBQWMsUUFBUSxDQUFDLENBQUM7QUFBQSxVQUNwRCxRQUFRLE9BQU8sTUFBTSxPQUFPLFFBQVEsQ0FBQyxDQUFDO0FBQUEsVUFDdEMsU0FBUyxPQUFPLE1BQU0sUUFBUSxRQUFRLENBQUMsQ0FBQztBQUFBLFVBQ3hDLGNBQWMsT0FBTyxNQUFNLGFBQWEsUUFBUSxDQUFDLENBQUM7QUFBQSxVQUNsRCxTQUFTLEVBQUUsR0FBRyxNQUFNLFFBQVE7QUFBQSxVQUM1QixRQUFRO0FBQUEsWUFDTixHQUFHLE1BQU0sY0FBYyxDQUFDLEdBQUcsS0FBSztBQUFBLFlBQ2hDLEdBQUcsTUFBTSxjQUFjLENBQUMsR0FBRyxLQUFLO0FBQUEsWUFDaEMsb0JBQW9CLE1BQU0sY0FBYztBQUFBLFVBQzFDO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLEVBQUUsQ0FBQztBQUNqRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsZ0JBQU0sZUFBZSxFQUFFO0FBQUEsUUFDekI7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sY0FBTSxhQUFhLElBQUk7QUFBQSxNQUN6QjtBQUFBLE1BQ0EsU0FBUztBQUNQLGNBQU0sYUFBYSxLQUFLO0FBQUEsTUFDMUI7QUFBQSxNQUNBLFdBQVcsU0FBa0I7QUFDM0IsdUJBQWUsT0FBTztBQUFBLE1BQ3hCO0FBQUEsTUFDQSxvQkFBb0I7QUFDbEIsY0FBTSxrQkFBa0I7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsT0FBTyxLQUFhO0FBQ2xCLGNBQU0sT0FBTyxHQUFHO0FBQUEsTUFDbEI7QUFBQSxNQUNBLGVBQWU7QUFDYixZQUFJLGdCQUFnQjtBQUFBLE1BQ3RCO0FBQUEsSUFDRjtBQUVBLFdBQU8sT0FBTztBQUFBLEVBQ2hCO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
