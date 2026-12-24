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

  // ../tmp/pf-build-phaser-shim-kUU2FM/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-kUU2FM/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio.ts
  var TRACKS = {
    bgm: "assets/audio/bgm_orbit.mp3",
    snap: "assets/audio/sfx_snap.wav",
    remove: "assets/audio/sfx_remove.wav",
    click: "assets/audio/sfx_click.wav",
    warn: "assets/audio/sfx_warn.wav",
    impact: "assets/audio/sfx_impact.wav",
    success: "assets/audio/sfx_success.wav",
    fail: "assets/audio/sfx_fail.wav",
    popup: "assets/audio/sfx_popup.wav"
  };
  var GameAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "orbit_suit_architect_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async initAndUnlock() {
      this.mgr.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.mgr.load(TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playSnap() {
      this.mgr.playSfx("snap", { volume: 0.75, jitter: 0.05 });
    }
    playRemove() {
      this.mgr.playSfx("remove", { volume: 0.65, jitter: 0.04 });
    }
    playClick() {
      this.mgr.playSfx("click", { volume: 0.55 });
    }
    playWarn() {
      this.mgr.playSfx("warn", { volume: 0.52, minGapMs: 1400 });
    }
    playImpact() {
      this.mgr.playSfx("impact", { volume: 0.8, jitter: 0.06 });
    }
    playSuccess() {
      this.mgr.playSfx("success", { volume: 0.82 });
    }
    playFail() {
      this.mgr.playSfx("fail", { volume: 0.78 });
    }
    playPopup() {
      this.mgr.playSfx("popup", { volume: 0.62 });
    }
    toggleMute() {
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/scenes/OrbitScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data.ts
  var TARGET_TEMP_C = 21;
  var TARGET_MIN_C = 18;
  var TARGET_MAX_C = 24;
  var SAFE_MIN_C = 10;
  var SAFE_MAX_C = 34;
  var MAX_SUIT_LAYERS = 5;
  var LAYERS = {
    mylar: {
      id: "mylar",
      name: "Reflective Mylar",
      shortName: "Mylar Foil",
      icon: "assets/sprites/icon_mylar.png",
      colorHex: "#f0c45c",
      colorNum: 15778908,
      effectLabel: "Reflects Sun \u2022 Traps Heat",
      description: "Gold-coated foil that bounces solar radiation away in sunlight and holds warmth in eclipse.",
      conceptId: "mylar_mli"
    },
    sublimator: {
      id: "sublimator",
      name: "Water-Sublimator",
      shortName: "Cooling Loop",
      icon: "assets/sprites/icon_sublimator.png",
      colorHex: "#5ce1ff",
      colorNum: 6087167,
      effectLabel: "Active Cooling (-135 W)",
      description: "Pumps cool water around the astronaut and vents excess body heat into space as vapor.",
      conceptId: "sublimation"
    },
    kevlar: {
      id: "kevlar",
      name: "Micrometeoroid Kevlar",
      shortName: "Kevlar Weave",
      icon: "assets/sprites/icon_kevlar.png",
      colorHex: "#e8d8a8",
      colorNum: 15259816,
      effectLabel: "Blocks Debris \u2022 Mild Insul.",
      description: "High-strength woven shield that stops tiny high-speed space pebbles from puncturing the suit.",
      conceptId: "micrometeoroids"
    },
    aerogel: {
      id: "aerogel",
      name: "Aerogel Joint Liner",
      shortName: "Aerogel Liner",
      icon: "assets/sprites/icon_aerogel.png",
      colorHex: "#9bd4ff",
      colorNum: 10212607,
      effectLabel: "Stops Joint Stress \u2022 Insul.",
      description: "Ultra-light flexible bellows liner that protects suit joints from thermal expansion and contraction.",
      conceptId: "thermal_expansion"
    }
  };
  var LAYER_ORDER = ["mylar", "sublimator", "kevlar", "aerogel"];
  var CONCEPTS = {
    vacuum_heat: {
      id: "vacuum_heat",
      tag: "Space Physics 101",
      title: "Vacuum Heat Transfer",
      body: "In space there is no air to carry heat away by wind or touch. That means an astronaut can overheat from their own body heat (+120 Watts) just as easily as they can freeze in shadow! Your goal is to stack suit layers to keep the inside temperature near a comfortable 21\xB0C.",
      realWorldFact: "Real NASA EMU space suits have 14 separate layers\u2014from soft cooling underwear inside to tough reflective shields outside."
    },
    mylar_mli: {
      id: "mylar_mli",
      tag: "Thermal Shielding",
      title: "Multi-Layer Insulation (Mylar)",
      body: "Reflective Mylar acts like a giant space mirror. In direct sunlight (+120\xB0C), it bounces harsh solar rays away before they heat the suit. In dark eclipse (-150\xB0C), it works like a thermos bottle to keep the astronaut\u2019s warmth from escaping into space.",
      realWorldFact: "Engineers crinkle gold Mylar foil on purpose so the layers barely touch\u2014stopping heat from sneaking through by conduction."
    },
    sublimation: {
      id: "sublimation",
      tag: "Active Cooling",
      title: "Liquid Cooling & Sublimation",
      body: "Because insulated suits trap body heat, astronauts wear a Liquid-Cooling Garment lined with water tubes. Warm water flows to a Water-Sublimator, where ice turns straight into gas (sublimation) in vacuum\u2014carrying huge amounts of heat safely away!",
      realWorldFact: "An astronaut\u2019s cooling garment contains about 90 meters (300 feet) of tiny flexible water tubes."
    },
    eclipse_balance: {
      id: "eclipse_balance",
      tag: "Orbital Dynamics",
      title: "Sun-to-Eclipse Swings",
      body: "Every 90 minutes in Low Earth Orbit, astronauts pass from blazing sunlight into Earth\u2019s freezing shadow (eclipse). Watch the Orbital Bar! Before eclipse hits, remove extra Cooling Loops and add Mylar so the suit stays warm near 21\xB0C.",
      realWorldFact: "On the International Space Station, astronauts experience 16 sunrises and 16 sunsets every single day."
    },
    micrometeoroids: {
      id: "micrometeoroids",
      tag: "Impact Engineering",
      title: "Micrometeoroids & Kevlar",
      body: "Tiny flecks of space rock and orbital debris can travel faster than 28,000 km/h\u2014ten times faster than a rifle bullet! Stacking Micrometeoroid Kevlar layers absorbs impact energy and prevents suit punctures.",
      realWorldFact: "Space suits pair woven Kevlar with rip-stop Ortho-Fabric so even a sand-grain impact cannot tear the pressurized inner bladder."
    },
    thermal_expansion: {
      id: "thermal_expansion",
      tag: "Materials Science",
      title: "Thermal Expansion & Suit Joints",
      body: "Materials expand when heated and shrink when frozen. During extreme +150\xB0C to -165\xB0C swings, rigid metal rings and fabric joints can warp or leak! Installing an Aerogel Joint Liner cushions these rapid shifts and keeps suit pressure sealed.",
      realWorldFact: "Aerogel is over 95% trapped microscopic pores, making it one of the lightest solid thermal insulators ever invented."
    }
  };
  var MISSIONS = [
    {
      id: 1,
      code: "EVA-01",
      name: "LEO Thermal Calibration",
      subtitle: "Guided tutorial: hold 21\xB0C across your first Sun-to-Eclipse orbit.",
      patchName: "LEO Thermal Specialist",
      unlockedLayers: ["mylar", "sublimator"],
      introConceptId: "vacuum_heat",
      isTutorial: true,
      timeline: [
        { kind: "sun", durationSec: 22, externalTempC: 105, sunIntensity: 0.95, label: "DIRECT SUN" },
        { kind: "eclipse", durationSec: 22, externalTempC: -120, sunIntensity: 0, label: "EARTH ECLIPSE" },
        { kind: "sun", durationSec: 16, externalTempC: 100, sunIntensity: 0.9, label: "ORBITAL SUNRISE" }
      ]
    },
    {
      id: 2,
      code: "EVA-02",
      name: "High-Solar Flare EVA",
      subtitle: "Survive an intense +145\xB0C solar surge followed by a deep shadow pass.",
      patchName: "Solar Shield Architect",
      unlockedLayers: ["mylar", "sublimator", "kevlar"],
      introConceptId: "mylar_mli",
      timeline: [
        { kind: "sun", durationSec: 14, externalTempC: 115, sunIntensity: 1, label: "DIRECT SUN" },
        { kind: "flare", durationSec: 18, externalTempC: 145, sunIntensity: 1.38, label: "SOLAR FLARE" },
        { kind: "eclipse", durationSec: 20, externalTempC: -135, sunIntensity: 0, label: "DEEP ECLIPSE" },
        { kind: "sun", durationSec: 13, externalTempC: 110, sunIntensity: 0.98, label: "SUNRISE EXIT" }
      ]
    },
    {
      id: 3,
      code: "EVA-03",
      name: "Orbital Debris Field",
      subtitle: "Deflect high-speed micrometeoroids with Kevlar while holding 21\xB0C.",
      patchName: "Ballistic Guard Engineer",
      unlockedLayers: ["mylar", "sublimator", "kevlar"],
      introConceptId: "micrometeoroids",
      timeline: [
        { kind: "sun", durationSec: 18, externalTempC: 120, sunIntensity: 1.05, debrisCount: 2, label: "DEBRIS + SUN" },
        { kind: "eclipse", durationSec: 22, externalTempC: -145, sunIntensity: 0, debrisCount: 2, label: "DEBRIS + ECLIPSE" },
        { kind: "flare", durationSec: 16, externalTempC: 138, sunIntensity: 1.28, debrisCount: 2, label: "SOLAR + DEBRIS" },
        { kind: "eclipse", durationSec: 14, externalTempC: -130, sunIntensity: 0, label: "CLEAR SHADOW" }
      ]
    },
    {
      id: 4,
      code: "EVA-04",
      name: "Deep Space Terminator",
      subtitle: "Extreme rapid swings cause Thermal Expansion joint stress\u2014use Aerogel!",
      patchName: "Master Suit Architect",
      unlockedLayers: ["mylar", "sublimator", "kevlar", "aerogel"],
      introConceptId: "thermal_expansion",
      hasThermalExpansion: true,
      timeline: [
        { kind: "flare", durationSec: 18, externalTempC: 150, sunIntensity: 1.42, debrisCount: 2, label: "EXTREME FLARE" },
        { kind: "eclipse", durationSec: 20, externalTempC: -165, sunIntensity: 0, debrisCount: 2, label: "DEEP SHADOW" },
        { kind: "flare", durationSec: 18, externalTempC: 148, sunIntensity: 1.38, debrisCount: 2, label: "THERMAL SHOCK" },
        { kind: "eclipse", durationSec: 19, externalTempC: -160, sunIntensity: 0, debrisCount: 1, label: "FINAL ECLIPSE" }
      ]
    }
  ];
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedMissionIds: [1],
    earnedPatchIds: [],
    bestScores: {},
    seenConcepts: [],
    tutorialDone: false
  };
  function getMission(id) {
    return MISSIONS.find((m) => m.id === id) ?? MISSIONS[0];
  }

  // src/scenes/OrbitScene.ts
  var OrbitScene = class extends import_phaser.default.Scene {
    sim;
    onReady;
    bg;
    eclipseOverlay;
    suitSprite;
    fxGraphics;
    rayGraphics;
    shieldGraphics;
    suitCenterX = 640;
    suitCenterY = 360;
    suitScale = 0.72;
    dragHoverActive = false;
    timeAccum = 0;
    hitFlashTimer = 0;
    hitFlashColor = 16735086;
    particles = [];
    meteors = [];
    stars = [];
    constructor() {
      super({ key: "OrbitScene" });
    }
    configure(sim, onReady) {
      this.sim = sim;
      this.onReady = onReady;
    }
    preload() {
      this.load.image("orbit_backdrop", "assets/backgrounds/orbit_backdrop.png");
      this.load.image("eva_suit_cutaway", "assets/sprites/eva_suit_cutaway.png");
    }
    create() {
      this.particles = [];
      this.meteors = [];
      this.timeAccum = 0;
      this.hitFlashTimer = 0;
      if (this.stars.length === 0) {
        for (let i = 0; i < 42; i++) {
          this.stars.push({
            nx: i * 0.6180339 % 1,
            ny: (i * 0.381966 + 0.13) % 0.72,
            r: 1 + i % 3 * 0.6,
            phase: i * 1.3
          });
        }
      }
      this.bg = this.add.image(0, 0, "orbit_backdrop").setOrigin(0.5, 0.5).setDepth(0);
      this.eclipseOverlay = this.add.rectangle(0, 0, 1280, 720, 329753, 0).setOrigin(0, 0).setDepth(2);
      this.rayGraphics = this.add.graphics().setDepth(4);
      this.suitSprite = this.add.image(0, 0, "eva_suit_cutaway").setOrigin(0.5, 0.5).setDepth(6);
      this.shieldGraphics = this.add.graphics().setDepth(8);
      this.fxGraphics = this.add.graphics().setDepth(10);
      this.layout(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
      });
      this.onReady?.();
    }
    layout(w, h) {
      if (!this.bg || !this.suitSprite) return;
      const bgScale = Math.max(w / this.bg.width, h / this.bg.height) * 1.04;
      this.bg.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      this.eclipseOverlay.setPosition(0, 0).setSize(w, h);
      const isPortrait = h > w;
      const isShortLandscape = h < 460 && w > h;
      if (isPortrait) {
        this.suitCenterX = w * 0.5;
        this.suitCenterY = h * 0.45;
        this.suitScale = Math.min(w * 0.62, h * 0.34) / 512;
      } else if (isShortLandscape) {
        this.suitCenterX = w * 0.41;
        this.suitCenterY = h * 0.54;
        this.suitScale = Math.min(w * 0.36, h * 0.56) / 512;
      } else {
        this.suitCenterX = w > 900 ? w * 0.42 : w * 0.38;
        this.suitCenterY = h * 0.51;
        this.suitScale = Math.min(w * 0.38, h * 0.58) / 512;
      }
      this.suitSprite.setScale(this.suitScale);
      this.suitSprite.setPosition(this.suitCenterX, this.suitCenterY);
    }
    setDragHover(active) {
      this.dragHoverActive = active;
    }
    getSuitDropZone() {
      return {
        cx: this.suitCenterX,
        cy: this.suitCenterY,
        radius: Math.max(125, 250 * this.suitScale)
      };
    }
    triggerImpactEffect(blocked) {
      const w = this.scale.width;
      this.meteors.push({
        x: w + 40,
        y: this.suitCenterY - 120 + (Math.random() - 0.5) * 90,
        tx: this.suitCenterX + 40 * this.suitScale,
        ty: this.suitCenterY - 15 * this.suitScale,
        progress: 0,
        blocked
      });
      this.hitFlashColor = blocked ? 6087167 : 16735086;
      this.hitFlashTimer = 0.28;
      const burstColor = blocked ? 15778908 : 16735086;
      for (let i = 0; i < 16; i++) {
        const ang = Math.PI * 2 * i / 16 + Math.random() * 0.3;
        const spd = 70 + Math.random() * 140;
        this.particles.push({
          x: this.suitCenterX + 35 * this.suitScale,
          y: this.suitCenterY - 10 * this.suitScale,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.25,
          size: 2.5 + Math.random() * 2.5,
          color: burstColor
        });
      }
    }
    triggerLayerPulse(colorNum) {
      for (let i = 0; i < 12; i++) {
        const ang = Math.PI * 2 * i / 12;
        const r = 95 * this.suitScale;
        this.particles.push({
          x: this.suitCenterX + Math.cos(ang) * r,
          y: this.suitCenterY + Math.sin(ang) * r,
          vx: Math.cos(ang) * 45,
          vy: Math.sin(ang) * 45,
          life: 0,
          maxLife: 0.42,
          size: 3,
          color: colorNum
        });
      }
    }
    update(_time, delta) {
      if (!this.sim) return;
      const dt = Math.min(delta / 1e3, 0.05);
      this.timeAccum += dt;
      this.sim.step(dt);
      const s = this.sim.state;
      const w = this.scale.width;
      const h = this.scale.height;
      const targetSuitX = s.screen === "title" ? w * 0.5 : this.suitCenterX;
      const bobY = Math.sin(this.timeAccum * 1.4) * 8;
      const bobRot = Math.sin(this.timeAccum * 0.85) * 0.025;
      this.suitSprite.setPosition(targetSuitX, this.suitCenterY + bobY);
      this.suitSprite.setRotation(bobRot);
      this.bg.setPosition(
        w * 0.5 + Math.sin(this.timeAccum * 0.12) * 10,
        h * 0.5 + Math.cos(this.timeAccum * 0.1) * 5
      );
      if (this.hitFlashTimer > 0) {
        this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
        this.suitSprite.setTint(this.hitFlashColor).setTintMode(import_phaser.default.TintModes.MULTIPLY);
      } else if (s.internalTempC > 30) {
        this.suitSprite.setTint(16763056).setTintMode(import_phaser.default.TintModes.MULTIPLY);
      } else if (s.internalTempC < 12) {
        this.suitSprite.setTint(12380415).setTintMode(import_phaser.default.TintModes.MULTIPLY);
      } else {
        this.suitSprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
      }
      const eclipseAlpha = import_phaser.default.Math.Clamp((1 - s.sunIntensity) * 0.56, 0, 0.58);
      this.eclipseOverlay.setFillStyle(263960, eclipseAlpha);
      this.rayGraphics.clear();
      if (eclipseAlpha > 0.15) {
        for (const st of this.stars) {
          const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(this.timeAccum * 1.8 + st.phase));
          this.rayGraphics.fillStyle(15266047, eclipseAlpha * twinkle);
          this.rayGraphics.fillCircle(st.nx * w, st.ny * h, st.r);
        }
      }
      const mylarCount = s.layers.filter((l) => l === "mylar").length;
      if (s.sunIntensity > 0.08) {
        const rayColor = s.phaseKind === "flare" ? 16751444 : 16174958;
        const rayAlpha = Math.min(0.32, s.sunIntensity * 0.22);
        const sunX = w * 0.96;
        const sunY = h * 0.06;
        this.rayGraphics.fillStyle(rayColor, rayAlpha * 0.65);
        this.rayGraphics.fillCircle(sunX, sunY, Math.min(w, h) * 0.22);
        this.rayGraphics.fillStyle(16773570, rayAlpha * 0.5);
        this.rayGraphics.fillCircle(sunX, sunY, Math.min(w, h) * 0.1);
        for (let i = 0; i < 4; i++) {
          const offset = (i - 1.5) * 42;
          const pulse = 0.65 + 0.35 * Math.sin(this.timeAccum * 3.2 + i);
          this.rayGraphics.lineStyle(2.5, rayColor, rayAlpha * pulse);
          const targetX = this.suitCenterX + 40 * this.suitScale + offset * 0.35;
          const targetY = this.suitCenterY + bobY + offset * 0.7;
          this.rayGraphics.lineBetween(sunX - i * 30, sunY + i * 16, targetX, targetY);
          if (mylarCount > 0) {
            this.rayGraphics.lineStyle(2, 16771494, rayAlpha * 1.2 * pulse);
            this.rayGraphics.lineBetween(targetX, targetY, targetX + 95, targetY + 55 + i * 10);
          }
        }
      }
      this.shieldGraphics.clear();
      const cx = this.suitCenterX;
      const cy = this.suitCenterY + bobY - 8 * this.suitScale;
      const baseR = 135 * this.suitScale;
      this.shieldGraphics.lineStyle(1, 9349350, 0.28);
      this.shieldGraphics.strokeCircle(cx, cy, baseR + 12);
      if (this.dragHoverActive) {
        const pulseR = baseR + 22 + Math.sin(this.timeAccum * 8) * 6;
        this.shieldGraphics.lineStyle(3, 15778908, 0.85);
        this.shieldGraphics.strokeCircle(cx, cy, pulseR);
        this.shieldGraphics.fillStyle(15778908, 0.1);
        this.shieldGraphics.fillCircle(cx, cy, pulseR);
      }
      s.layers.forEach((layerId, idx) => {
        const spec = LAYERS[layerId];
        const r = baseR + 16 + idx * 14;
        const startDeg = -68 - idx * 4;
        const endDeg = 68 + idx * 4;
        const startRad = import_phaser.default.Math.DegToRad(startDeg);
        const endRad = import_phaser.default.Math.DegToRad(endDeg);
        this.shieldGraphics.lineStyle(2, spec.colorNum, 0.22);
        this.shieldGraphics.strokeCircle(cx, cy, r);
        this.shieldGraphics.lineStyle(6.5, spec.colorNum, 0.9);
        this.shieldGraphics.beginPath();
        this.shieldGraphics.arc(cx, cy, r, startRad, endRad, false);
        this.shieldGraphics.strokePath();
        if (layerId === "sublimator") {
          const flowAng = startRad + (this.timeAccum * 1.6 + idx * 0.4) % 1 * (endRad - startRad);
          this.shieldGraphics.fillStyle(16777215, 0.95);
          this.shieldGraphics.fillCircle(cx + Math.cos(flowAng) * r, cy + Math.sin(flowAng) * r, 4);
        }
      });
      const subCount = s.layers.filter((l) => l === "sublimator").length;
      if (subCount > 0 && Math.random() < dt * 8 * subCount) {
        this.particles.push({
          x: cx - 55 * this.suitScale,
          y: cy - 25 * this.suitScale + (Math.random() - 0.5) * 45,
          vx: -45 - Math.random() * 35,
          vy: -12 + (Math.random() - 0.5) * 24,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.35,
          size: 3 + Math.random() * 2.5,
          color: 9367807
        });
      }
      if (s.internalTempC > 27 && Math.random() < dt * 7) {
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 110 * this.suitScale,
          y: cy + 50 * this.suitScale,
          vx: (Math.random() - 0.5) * 18,
          vy: -55 - Math.random() * 30,
          life: 0,
          maxLife: 0.7,
          size: 3,
          color: 16743252
        });
      } else if (s.internalTempC < 15 && Math.random() < dt * 7) {
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 130 * this.suitScale,
          y: cy - 70 * this.suitScale,
          vx: (Math.random() - 0.5) * 16,
          vy: 35 + Math.random() * 25,
          life: 0,
          maxLife: 0.85,
          size: 2.5,
          color: 10219263
        });
      }
      this.fxGraphics.clear();
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = 1 - p.life / p.maxLife;
        this.fxGraphics.fillStyle(p.color, alpha * 0.85);
        this.fxGraphics.fillCircle(p.x, p.y, p.size * (0.5 + 0.5 * alpha));
      }
      for (let i = this.meteors.length - 1; i >= 0; i--) {
        const m = this.meteors[i];
        m.progress += dt * 3.4;
        if (m.progress >= 1) {
          this.meteors.splice(i, 1);
          continue;
        }
        const curX = import_phaser.default.Math.Linear(m.x, m.tx, m.progress);
        const curY = import_phaser.default.Math.Linear(m.y, m.ty, m.progress);
        const tailX = import_phaser.default.Math.Linear(m.x, m.tx, Math.max(0, m.progress - 0.25));
        const tailY = import_phaser.default.Math.Linear(m.y, m.ty, Math.max(0, m.progress - 0.25));
        this.fxGraphics.lineStyle(3.5, m.blocked ? 16769162 : 16737912, 0.95);
        this.fxGraphics.lineBetween(tailX, tailY, curX, curY);
        this.fxGraphics.fillStyle(16777215, 1);
        this.fxGraphics.fillCircle(curX, curY, 3.5);
      }
    }
  };

  // src/simulation.ts
  var ThermalSim = class {
    state;
    mission;
    callbacks;
    prevExternalTempC = 100;
    triggeredEclipseTip = false;
    triggeredExpansionTip = false;
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.mission = getMission(1);
      this.state = this.createInitialState(this.mission, "title");
    }
    createInitialState(mission, screen) {
      const totalDurationSec = mission.timeline.reduce((acc, seg) => acc + seg.durationSec, 0);
      const debrisQueue = this.buildDebrisQueue(mission);
      const firstSeg = mission.timeline[0];
      this.prevExternalTempC = firstSeg.externalTempC;
      this.triggeredEclipseTip = false;
      this.triggeredExpansionTip = false;
      return {
        screen,
        missionId: mission.id,
        elapsedSec: 0,
        totalDurationSec,
        progress: 0,
        internalTempC: TARGET_TEMP_C,
        externalTempC: firstSeg.externalTempC,
        sunIntensity: firstSeg.sunIntensity,
        phaseKind: firstSeg.kind,
        phaseLabel: firstSeg.label,
        layers: [],
        maxLayers: MAX_SUIT_LAYERS,
        bodyHeatW: 120,
        solarHeatW: 0,
        radiativeLossW: 0,
        coolingW: 0,
        netHeatW: 0,
        thermalStability: 100,
        suitIntegrity: 100,
        targetHoldSec: 0,
        score: 0,
        timeScale: 1,
        tutorialStep: mission.isTutorial ? 0 : -1,
        debrisQueue,
        lastImpactAt: -10,
        lastImpactBlocked: true,
        expansionStressActive: false,
        failReason: ""
      };
    }
    buildDebrisQueue(mission) {
      const events = [];
      let tCursor = 0;
      let id = 1;
      for (const seg of mission.timeline) {
        const count = seg.debrisCount ?? 0;
        for (let i = 0; i < count; i++) {
          const frac = (i + 1) / (count + 1);
          events.push({
            id: id++,
            timeSec: tCursor + seg.durationSec * frac,
            resolved: false,
            blocked: false
          });
        }
        tCursor += seg.durationSec;
      }
      return events;
    }
    loadMission(missionId, startImmediately = true) {
      this.mission = getMission(missionId);
      this.state = this.createInitialState(this.mission, startImmediately ? "playing" : "title");
      this.recomputeHeatFlux();
    }
    addLayer(layerId) {
      if (!this.mission.unlockedLayers.includes(layerId)) return false;
      if (this.state.layers.length >= this.state.maxLayers) return false;
      this.state.layers.push(layerId);
      this.updateTutorialProgress();
      this.recomputeHeatFlux();
      return true;
    }
    removeLayer(index) {
      if (index < 0 || index >= this.state.layers.length) return false;
      this.state.layers.splice(index, 1);
      this.updateTutorialProgress();
      this.recomputeHeatFlux();
      return true;
    }
    setTimeScale(scale) {
      this.state.timeScale = scale === 2 ? 2 : 1;
    }
    pause() {
      if (this.state.screen === "playing") {
        this.state.screen = "paused";
      }
    }
    resume() {
      if (this.state.screen === "paused") {
        this.state.screen = "playing";
      }
    }
    updateTutorialProgress() {
      if (!this.mission.isTutorial || this.state.tutorialStep < 0) return;
      const hasMylar = this.state.layers.includes("mylar");
      const hasSub = this.state.layers.includes("sublimator");
      if (this.state.tutorialStep === 0 && hasMylar) {
        this.state.tutorialStep = 1;
      }
      if (this.state.tutorialStep === 1 && hasMylar && hasSub) {
        this.state.tutorialStep = 2;
      }
    }
    sampleEnvironment(elapsed) {
      let cursor = 0;
      const segs = this.mission.timeline;
      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i];
        const segEnd = cursor + seg.durationSec;
        if (elapsed <= segEnd || i === segs.length - 1) {
          const localT = Math.max(0, elapsed - cursor);
          if (i > 0 && localT < 3) {
            const prev = segs[i - 1];
            const alpha = localT / 3;
            const ease = alpha * alpha * (3 - 2 * alpha);
            return {
              externalTempC: prev.externalTempC + (seg.externalTempC - prev.externalTempC) * ease,
              sunIntensity: prev.sunIntensity + (seg.sunIntensity - prev.sunIntensity) * ease,
              kind: seg.kind,
              label: seg.label
            };
          }
          return {
            externalTempC: seg.externalTempC,
            sunIntensity: seg.sunIntensity,
            kind: seg.kind,
            label: seg.label
          };
        }
        cursor = segEnd;
      }
      const last = segs[segs.length - 1];
      return {
        externalTempC: last.externalTempC,
        sunIntensity: last.sunIntensity,
        kind: last.kind,
        label: last.label
      };
    }
    recomputeHeatFlux() {
      const s = this.state;
      const mylarCount = s.layers.filter((l) => l === "mylar").length;
      const kevlarCount = s.layers.filter((l) => l === "kevlar").length;
      const subCount = s.layers.filter((l) => l === "sublimator").length;
      const aeroCount = s.layers.filter((l) => l === "aerogel").length;
      const bodyHeatW = 120;
      const solarHeatW = 240 * s.sunIntensity * Math.pow(0.34, mylarCount) * Math.pow(0.84, kevlarCount);
      const tempDiff = Math.max(0, s.internalTempC - s.externalTempC);
      const radiativeLossW = tempDiff / 160 * 260 * Math.pow(0.45, mylarCount) * Math.pow(0.82, kevlarCount) * Math.pow(0.72, aeroCount);
      const coolingW = subCount * 135;
      s.bodyHeatW = bodyHeatW;
      s.solarHeatW = Math.round(solarHeatW);
      s.radiativeLossW = Math.round(radiativeLossW);
      s.coolingW = Math.round(coolingW);
      s.netHeatW = Math.round(bodyHeatW + solarHeatW - radiativeLossW - coolingW);
    }
    step(rawDt) {
      const s = this.state;
      if (s.screen !== "playing") return;
      const dt = Math.min(rawDt, 0.1) * s.timeScale;
      s.elapsedSec = Math.min(s.totalDurationSec, s.elapsedSec + dt);
      s.progress = s.totalDurationSec > 0 ? s.elapsedSec / s.totalDurationSec : 1;
      const env = this.sampleEnvironment(s.elapsedSec);
      const tempRate = Math.abs(env.externalTempC - this.prevExternalTempC) / Math.max(dt, 1e-3);
      this.prevExternalTempC = env.externalTempC;
      s.externalTempC = env.externalTempC;
      s.sunIntensity = env.sunIntensity;
      s.phaseKind = env.kind;
      s.phaseLabel = env.label;
      if (s.phaseKind === "eclipse" && !this.triggeredEclipseTip) {
        this.triggeredEclipseTip = true;
        if (this.mission.isTutorial && s.tutorialStep >= 0) {
          s.tutorialStep = 3;
        }
        this.callbacks.onConceptTrigger?.("eclipse_balance");
      }
      this.recomputeHeatFlux();
      const thermalMass = 68;
      s.internalTempC = Math.max(-40, Math.min(75, s.internalTempC + s.netHeatW / thermalMass * dt));
      const inTarget = s.internalTempC >= TARGET_MIN_C && s.internalTempC <= TARGET_MAX_C;
      const outOfSafe = s.internalTempC < SAFE_MIN_C || s.internalTempC > SAFE_MAX_C;
      if (inTarget) {
        s.targetHoldSec += dt;
        s.thermalStability = Math.min(100, s.thermalStability + 4.5 * dt);
        s.score += Math.round(28 * dt * 10) / 10;
      } else if (outOfSafe) {
        const severity = s.internalTempC > SAFE_MAX_C ? s.internalTempC - SAFE_MAX_C : SAFE_MIN_C - s.internalTempC;
        s.thermalStability = Math.max(0, s.thermalStability - (6.5 + severity * 0.75) * dt);
        this.callbacks.onThermalWarn?.();
      } else {
        s.score += Math.round(8 * dt * 10) / 10;
      }
      const aeroCount = s.layers.filter((l) => l === "aerogel").length;
      if (this.mission.hasThermalExpansion && tempRate > 28 && aeroCount === 0) {
        s.expansionStressActive = true;
        s.suitIntegrity = Math.max(0, s.suitIntegrity - 5.2 * dt);
        if (!this.triggeredExpansionTip) {
          this.triggeredExpansionTip = true;
          this.callbacks.onConceptTrigger?.("thermal_expansion");
        }
      } else {
        s.expansionStressActive = false;
      }
      const kevlarCount = s.layers.filter((l) => l === "kevlar").length;
      for (const ev of s.debrisQueue) {
        if (!ev.resolved && s.elapsedSec >= ev.timeSec) {
          ev.resolved = true;
          const damage = kevlarCount >= 2 ? 0 : kevlarCount === 1 ? 5 : 26;
          ev.blocked = kevlarCount >= 1;
          s.suitIntegrity = Math.max(0, s.suitIntegrity - damage);
          s.lastImpactAt = s.elapsedSec;
          s.lastImpactBlocked = ev.blocked;
          if (ev.blocked) {
            s.score += 65;
          }
          this.callbacks.onDebrisImpact?.(ev.blocked, damage);
        }
      }
      if (s.thermalStability <= 0) {
        s.screen = "gameover";
        s.failReason = s.internalTempC > TARGET_TEMP_C ? "Suit Overheated! Stack Reflective Mylar and Water-Sublimators to dump excess heat." : "Suit Froze! Remove extra Cooling Loops in Eclipse and add Mylar to trap body heat.";
        this.callbacks.onMissionEnd?.(false);
        return;
      }
      if (s.suitIntegrity <= 0) {
        s.screen = "gameover";
        s.failReason = this.mission.hasThermalExpansion ? "Suit Pressure Seal Breached! Use Kevlar for debris and Aerogel for joint thermal expansion." : "Suit Punctured by Micrometeoroids! Keep at least one Kevlar layer installed during debris waves.";
        this.callbacks.onMissionEnd?.(false);
        return;
      }
      if (s.elapsedSec >= s.totalDurationSec) {
        s.screen = "victory";
        const bonus = Math.round(s.suitIntegrity * 2 + s.thermalStability * 2);
        s.score = Math.round(s.score + bonus);
        this.callbacks.onMissionEnd?.(true);
      }
    }
  };

  // src/storage.ts
  var SAVE_KEY = "orbit_suit_save_v1";
  var GameStorage = class {
    data = structuredClone(DEFAULT_SAVE);
    unsubAutoSave = null;
    async hydrate() {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      const validIds = new Set(MISSIONS.map((m) => m.id));
      const unlocked = Array.isArray(raw.unlockedMissionIds) ? raw.unlockedMissionIds.filter((id) => validIds.has(id)) : [1];
      if (!unlocked.includes(1)) unlocked.unshift(1);
      const patches = Array.isArray(raw.earnedPatchIds) ? raw.earnedPatchIds.filter((id) => validIds.has(id)) : [];
      const bestScores = {};
      if (raw.bestScores && typeof raw.bestScores === "object") {
        for (const [k, v] of Object.entries(raw.bestScores)) {
          const numK = Number(k);
          if (validIds.has(numK) && Number.isFinite(v)) {
            bestScores[numK] = Math.max(0, Math.round(v));
          }
        }
      }
      this.data = {
        schemaVersion: 1,
        unlockedMissionIds: unlocked,
        earnedPatchIds: patches,
        bestScores,
        seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts.filter((c) => typeof c === "string") : [],
        tutorialDone: Boolean(raw.tutorialDone)
      };
      this.unsubAutoSave?.();
      this.unsubAutoSave = registerAutoSave(() => this.data, {
        key: SAVE_KEY,
        intervalMs: 12e3
      });
      return this.data;
    }
    async persist() {
      await saveState(SAVE_KEY, this.data);
    }
    markConceptSeen(conceptId) {
      if (this.data.seenConcepts.includes(conceptId)) return false;
      this.data.seenConcepts.push(conceptId);
      void this.persist();
      return true;
    }
    recordMissionWin(missionId, score) {
      if (!this.data.earnedPatchIds.includes(missionId)) {
        this.data.earnedPatchIds.push(missionId);
      }
      const nextId = missionId + 1;
      if (MISSIONS.some((m) => m.id === nextId) && !this.data.unlockedMissionIds.includes(nextId)) {
        this.data.unlockedMissionIds.push(nextId);
      }
      if (missionId === 1) {
        this.data.tutorialDone = true;
      }
      const prev = this.data.bestScores[missionId] ?? 0;
      if (score > prev) {
        this.data.bestScores[missionId] = Math.round(score);
      }
      void this.persist();
    }
    dispose() {
      this.unsubAutoSave?.();
      this.unsubAutoSave = null;
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    root;
    sim;
    scene;
    audio;
    storage;
    activeModal = "none";
    activeConcept = null;
    wasPlayingBeforeModal = false;
    // Drag-and-drop state
    draggingLayer = null;
    dragStartX = 0;
    dragStartY = 0;
    dragMoved = false;
    dragGhostEl = null;
    // Cached DOM references for fast 15Hz telemetry updates
    tempValEl = null;
    fulcrumBeamEl = null;
    fulcrumPuckEl = null;
    envPillEl = null;
    orbitMarkerEl = null;
    orbitPctEl = null;
    scoreValEl = null;
    stabilityBarEl = null;
    stabilityValEl = null;
    integrityBarEl = null;
    integrityValEl = null;
    fluxSolarEl = null;
    fluxCoolEl = null;
    fluxRadEl = null;
    fluxNetEl = null;
    coachBannerEl = null;
    lastStackKey = "";
    lastTutorialStep = -99;
    constructor(root, sim, scene, audio, storage) {
      this.root = root;
      this.sim = sim;
      this.scene = scene;
      this.audio = audio;
      this.storage = storage;
      window.addEventListener("pointermove", this.onPointerMove);
      window.addEventListener("pointerup", this.onPointerUp);
      window.addEventListener("pointercancel", this.onPointerUp);
    }
    renderAll() {
      const s = this.sim.state;
      this.root.innerHTML = "";
      if (s.screen === "title") {
        if (this.activeModal === "missions") {
          this.renderActiveModal();
        } else {
          this.renderTitleScreen();
        }
        return;
      }
      if (this.activeModal !== "none") {
        this.renderActiveModal();
        return;
      }
      this.renderPlayingHud();
      this.syncLiveTelemetry();
    }
    renderTitleScreen() {
      const patchesEarned = this.storage.data.earnedPatchIds.length;
      const totalMissions = MISSIONS.length;
      const nextMissionId = Math.min(
        totalMissions,
        Math.max(...this.storage.data.unlockedMissionIds, 1)
      );
      const overlay = document.createElement("div");
      overlay.className = "title-overlay";
      overlay.innerHTML = `
      <div class="title-header">
        <div class="title-kicker">Aerospace Thermal Engineering Lab</div>
        <h1 class="title-main">ORBIT SUIT <span>ARCHITECT</span></h1>
        <p class="title-sub">
          Stack reflective gold Mylar, micrometeoroid Kevlar, and water-sublimator loops to hold an EVA space suit near 21\xB0C across sun-to-eclipse swings.
        </p>
      </div>
      <div class="title-footer">
        <div class="title-cta-row">
          <button class="btn-primary" id="btn-launch">Launch Mission ${nextMissionId}</button>
          <button class="btn-secondary" id="btn-select-mission">Missions (${patchesEarned}/${totalMissions})</button>
        </div>
        <div class="patch-strip">
          <span>Engineering Patches Earned: <strong>${patchesEarned} / ${totalMissions}</strong></span>
          <span>\u2022</span>
          <span>Target Core Temp: <strong>21.0\xB0C</strong></span>
        </div>
      </div>
    `;
      this.root.appendChild(overlay);
      overlay.querySelector("#btn-launch")?.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        this.audio.playClick();
        this.startMission(nextMissionId);
      });
      overlay.querySelector("#btn-select-mission")?.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        this.audio.playClick();
        this.openModal("missions");
      });
    }
    startMission(missionId) {
      this.activeModal = "none";
      this.activeConcept = null;
      this.lastStackKey = "";
      this.lastTutorialStep = -99;
      this.sim.loadMission(missionId, true);
      this.renderAll();
      const mission = getMission(missionId);
      if (!mission.isTutorial && this.storage.markConceptSeen(mission.introConceptId)) {
        this.triggerConcept(mission.introConceptId, true);
      }
    }
    triggerConcept(conceptId, force = false) {
      const card = CONCEPTS[conceptId];
      if (!card) return;
      if (!force && !this.storage.markConceptSeen(conceptId)) return;
      if (this.activeModal !== "none") return;
      this.activeConcept = card;
      this.audio.playPopup();
      this.openModal("concept");
    }
    showMissionResult(victory) {
      if (victory) {
        this.audio.playSuccess();
        this.storage.recordMissionWin(this.sim.state.missionId, this.sim.state.score);
      } else {
        this.audio.playFail();
      }
      this.activeModal = "result";
      this.renderAll();
    }
    dismissModal() {
      if (this.activeModal === "none") return;
      this.activeModal = "none";
      this.activeConcept = null;
      if (this.wasPlayingBeforeModal && this.sim.state.screen === "paused") {
        this.sim.resume();
      }
      this.wasPlayingBeforeModal = false;
      this.renderAll();
    }
    openModal(kind) {
      if (this.sim.state.screen === "playing") {
        this.wasPlayingBeforeModal = true;
        this.sim.pause();
      } else {
        this.wasPlayingBeforeModal = false;
      }
      this.activeModal = kind;
      this.renderAll();
    }
    renderPlayingHud() {
      const s = this.sim.state;
      const mission = this.sim.mission;
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      const topBar = document.createElement("div");
      topBar.className = "hud-top";
      const segHtml = mission.timeline.map((seg) => {
        const pct = seg.durationSec / s.totalDurationSec * 100;
        return `<div class="orbit-seg orbit-seg-${seg.kind}" style="width:${pct.toFixed(1)}%"></div>`;
      }).join("");
      topBar.innerHTML = `
      <div class="panel mission-panel interactive">
        <div class="mission-row">
          <div class="mission-title">${mission.code}: ${mission.name}</div>
          <div class="env-pill env-${s.phaseKind}" id="hud-env-pill">${s.phaseLabel}</div>
        </div>
        <div class="orbit-track" aria-label="Orbital phase progress">
          ${segHtml}
          <div class="orbit-marker" id="hud-orbit-marker" style="left:0%"></div>
        </div>
        <div class="orbit-meta">
          <span id="hud-orbit-pct">Orbit 0%</span>
          <span>Score: <strong id="hud-score">0</strong></span>
        </div>
      </div>

      <div class="panel fulcrum-panel interactive">
        <div class="temp-readout-row">
          <span class="temp-label">Suit Core</span>
          <span class="temp-value" id="hud-temp-val">21.0\xB0C</span>
          <span class="temp-target">Goal: 21\xB0C</span>
        </div>
        <div class="fulcrum-stage" aria-label="Thermal balance fulcrum">
          <div class="fulcrum-beam-wrap" id="hud-fulcrum-beam">
            <div class="fulcrum-beam"></div>
            <div class="fulcrum-puck" id="hud-fulcrum-puck"></div>
          </div>
          <div class="fulcrum-pivot"></div>
        </div>
        <div class="fulcrum-ends">
          <span class="cold-lbl">FREEZE (&lt;10\xB0C)</span>
          <span class="ok-lbl">18\u201324\xB0C IDEAL</span>
          <span class="hot-lbl">OVERHEAT (&gt;34\xB0C)</span>
        </div>
      </div>

      <div class="hud-controls interactive">
        <button class="icon-btn ${s.screen === "paused" ? "active" : ""}" id="btn-pause" title="Pause or Resume">${s.screen === "paused" ? "PLAY" : "PAUSE"}</button>
        <button class="icon-btn ${s.timeScale === 2 ? "active" : ""}" id="btn-speed" title="Toggle simulation speed">${s.timeScale}\xD7</button>
        <button class="icon-btn" id="btn-glossary" title="Engineering Field Guide">GUIDE</button>
        <button class="icon-btn" id="btn-missions" title="Mission Select">MISSIONS</button>
        <button class="icon-btn ${this.audio.isMuted() ? "active" : ""}" id="btn-mute" title="Toggle Audio">${this.audio.isMuted() ? "MUTED" : "AUDIO"}</button>
      </div>
    `;
      this.root.appendChild(topBar);
      if (mission.isTutorial && s.tutorialStep >= 0) {
        const coach = document.createElement("div");
        coach.className = "coach-banner interactive";
        coach.id = "hud-coach-banner";
        this.root.appendChild(coach);
        this.coachBannerEl = coach;
        this.lastTutorialStep = -99;
      } else {
        this.coachBannerEl = null;
      }
      const mid = document.createElement("div");
      mid.className = "hud-mid";
      mid.innerHTML = `
      <div class="panel stack-panel interactive">
        <div class="stack-header">
          <span>Suit Cutaway Stack</span>
          <span id="hud-slot-count">${s.layers.length}/${s.maxLayers}</span>
        </div>
        <div class="stack-slots" id="hud-stack-slots"></div>
        <div class="telemetry-bars">
          <div class="bar-row">
            <div class="bar-labels"><span>Thermal Comfort</span><strong id="hud-stab-val">100%</strong></div>
            <div class="bar-track"><div class="bar-fill bar-stability" id="hud-stab-bar" style="width:100%"></div></div>
          </div>
          <div class="bar-row">
            <div class="bar-labels"><span>Suit Integrity</span><strong id="hud-int-val">100%</strong></div>
            <div class="bar-track"><div class="bar-fill bar-integrity" id="hud-int-bar" style="width:100%"></div></div>
          </div>
        </div>
        <div class="flux-grid">
          <div class="flux-item"><span>Body</span><strong class="flux-pos">+120W</strong></div>
          <div class="flux-item"><span>Solar</span><strong class="flux-pos" id="hud-flux-solar">+0W</strong></div>
          <div class="flux-item"><span>Cooling</span><strong class="flux-neg" id="hud-flux-cool">-0W</strong></div>
          <div class="flux-item"><span>Space Rad</span><strong class="flux-neg" id="hud-flux-rad">-0W</strong></div>
          <div class="flux-item" style="grid-column:1/-1;border-top:1px solid rgba(255,255,255,0.08);padding-top:3px;">
            <span>Net Heat Flow</span><strong id="hud-flux-net">0 W</strong>
          </div>
        </div>
      </div>
    `;
      this.root.appendChild(mid);
      const bottom = document.createElement("div");
      bottom.className = "hud-bottom";
      const dock = document.createElement("div");
      dock.className = "panel layer-dock interactive";
      for (const layerId of LAYER_ORDER) {
        const spec = LAYERS[layerId];
        const unlocked = mission.unlockedLayers.includes(layerId);
        const card = document.createElement("button");
        card.type = "button";
        card.className = `layer-card${unlocked ? "" : " locked"}`;
        card.dataset.layerId = layerId;
        card.innerHTML = `
        <img src="${spec.icon}" alt="${spec.name}" draggable="false" />
        <div class="layer-card-text">
          <div class="layer-card-name">${spec.shortName}</div>
          <div class="layer-card-effect">${unlocked ? spec.effectLabel : "Unlocks in later EVA"}</div>
          <div class="layer-card-action">${unlocked ? isTouch ? "Tap or Drag to Suit" : "Drag or Click +Add" : "Locked"}</div>
        </div>
      `;
        if (unlocked) {
          card.addEventListener("pointerdown", (ev) => this.onLayerCardPointerDown(ev, layerId));
        }
        dock.appendChild(card);
      }
      bottom.appendChild(dock);
      this.root.appendChild(bottom);
      this.tempValEl = topBar.querySelector("#hud-temp-val");
      this.fulcrumBeamEl = topBar.querySelector("#hud-fulcrum-beam");
      this.fulcrumPuckEl = topBar.querySelector("#hud-fulcrum-puck");
      this.envPillEl = topBar.querySelector("#hud-env-pill");
      this.orbitMarkerEl = topBar.querySelector("#hud-orbit-marker");
      this.orbitPctEl = topBar.querySelector("#hud-orbit-pct");
      this.scoreValEl = topBar.querySelector("#hud-score");
      this.stabilityBarEl = mid.querySelector("#hud-stab-bar");
      this.stabilityValEl = mid.querySelector("#hud-stab-val");
      this.integrityBarEl = mid.querySelector("#hud-int-bar");
      this.integrityValEl = mid.querySelector("#hud-int-val");
      this.fluxSolarEl = mid.querySelector("#hud-flux-solar");
      this.fluxCoolEl = mid.querySelector("#hud-flux-cool");
      this.fluxRadEl = mid.querySelector("#hud-flux-rad");
      this.fluxNetEl = mid.querySelector("#hud-flux-net");
      topBar.querySelector("#btn-pause")?.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        this.audio.playClick();
        if (this.sim.state.screen === "playing") this.sim.pause();
        else if (this.sim.state.screen === "paused") this.sim.resume();
        this.renderAll();
      });
      topBar.querySelector("#btn-speed")?.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        this.audio.playClick();
        this.sim.setTimeScale(this.sim.state.timeScale === 1 ? 2 : 1);
        this.renderAll();
      });
      topBar.querySelector("#btn-glossary")?.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        this.audio.playClick();
        this.openModal("glossary");
      });
      topBar.querySelector("#btn-missions")?.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        this.audio.playClick();
        this.openModal("missions");
      });
      topBar.querySelector("#btn-mute")?.addEventListener("click", () => {
        void this.audio.initAndUnlock();
        this.audio.toggleMute();
        this.renderAll();
      });
      this.lastStackKey = "";
      this.syncStackSlots();
    }
    onLayerCardPointerDown(ev, layerId) {
      if (this.activeModal !== "none") return;
      void this.audio.initAndUnlock();
      this.draggingLayer = layerId;
      this.dragStartX = ev.clientX;
      this.dragStartY = ev.clientY;
      this.dragMoved = false;
    }
    onPointerMove = (ev) => {
      if (!this.draggingLayer) return;
      const dx = ev.clientX - this.dragStartX;
      const dy = ev.clientY - this.dragStartY;
      if (!this.dragMoved && Math.hypot(dx, dy) > 10) {
        this.dragMoved = true;
        this.createDragGhost(this.draggingLayer, ev.clientX, ev.clientY);
        this.scene.setDragHover(true);
      }
      if (this.dragMoved && this.dragGhostEl) {
        this.dragGhostEl.style.left = `${ev.clientX}px`;
        this.dragGhostEl.style.top = `${ev.clientY}px`;
      }
    };
    onPointerUp = (ev) => {
      if (!this.draggingLayer) return;
      const layerId = this.draggingLayer;
      const wasDrag = this.dragMoved;
      this.draggingLayer = null;
      this.dragMoved = false;
      this.scene.setDragHover(false);
      this.removeDragGhost();
      if (!wasDrag) {
        this.tryAddLayer(layerId);
        return;
      }
      const dz = this.scene.getSuitDropZone();
      const dist = Math.hypot(ev.clientX - dz.cx, ev.clientY - dz.cy);
      if (dist <= dz.radius * 1.45 || ev.clientY < window.innerHeight - 110) {
        this.tryAddLayer(layerId);
      }
    };
    createDragGhost(layerId, x, y) {
      this.removeDragGhost();
      const spec = LAYERS[layerId];
      const ghost = document.createElement("div");
      ghost.className = "drag-ghost";
      ghost.style.left = `${x}px`;
      ghost.style.top = `${y}px`;
      ghost.innerHTML = `<img src="${spec.icon}" alt="" /><span>${spec.shortName}</span>`;
      document.body.appendChild(ghost);
      this.dragGhostEl = ghost;
    }
    removeDragGhost() {
      if (this.dragGhostEl) {
        this.dragGhostEl.remove();
        this.dragGhostEl = null;
      }
    }
    tryAddLayer(layerId) {
      const added = this.sim.addLayer(layerId);
      if (added) {
        this.audio.playSnap();
        this.scene.triggerLayerPulse(LAYERS[layerId].colorNum);
        this.syncStackSlots();
        this.syncLiveTelemetry();
        this.triggerConcept(LAYERS[layerId].conceptId, false);
      } else {
        this.audio.playWarn();
      }
      return added;
    }
    tryRemoveLayer(index) {
      const removed = this.sim.removeLayer(index);
      if (removed) {
        this.audio.playRemove();
        this.syncStackSlots();
        this.syncLiveTelemetry();
      }
      return removed;
    }
    syncStackSlots() {
      const slotsEl = this.root.querySelector("#hud-stack-slots");
      const countEl = this.root.querySelector("#hud-slot-count");
      if (!slotsEl) return;
      const s = this.sim.state;
      const key = s.layers.join(",");
      if (key === this.lastStackKey && slotsEl.children.length === s.maxLayers) return;
      this.lastStackKey = key;
      if (countEl) countEl.textContent = `${s.layers.length}/${s.maxLayers}`;
      slotsEl.innerHTML = "";
      for (let i = 0; i < s.maxLayers; i++) {
        const layerId = s.layers[i];
        const slot = document.createElement("div");
        if (layerId) {
          const spec = LAYERS[layerId];
          slot.className = "stack-slot filled";
          slot.setAttribute("role", "button");
          slot.setAttribute("aria-label", `Remove ${spec.name}`);
          slot.innerHTML = `
          <img src="${spec.icon}" alt="" />
          <div class="stack-slot-info">
            <span class="stack-slot-name">${spec.shortName}</span>
            <span class="stack-slot-tag">Layer ${i + 1}</span>
          </div>
          <span class="stack-remove-x">\xD7</span>
        `;
          slot.addEventListener("click", () => {
            void this.audio.initAndUnlock();
            this.tryRemoveLayer(i);
          });
        } else {
          slot.className = "stack-slot";
          slot.innerHTML = `<span>Empty Slot ${i + 1}</span>`;
        }
        slotsEl.appendChild(slot);
      }
    }
    syncLiveTelemetry() {
      const s = this.sim.state;
      if (s.screen === "title") return;
      this.syncStackSlots();
      if (this.tempValEl) {
        this.tempValEl.textContent = `${s.internalTempC.toFixed(1)}\xB0C`;
        this.tempValEl.className = "temp-value";
        if (s.internalTempC > SAFE_MAX_C) this.tempValEl.classList.add("temp-hot");
        else if (s.internalTempC < SAFE_MIN_C) this.tempValEl.classList.add("temp-cold");
        else if (s.internalTempC < TARGET_MIN_C || s.internalTempC > TARGET_MAX_C)
          this.tempValEl.classList.add("temp-warn");
      }
      if (this.fulcrumBeamEl && this.fulcrumPuckEl) {
        const norm = Math.max(-1, Math.min(1, (s.internalTempC - 21) / 18));
        const angleDeg = norm * 14;
        this.fulcrumBeamEl.style.transform = `rotate(${angleDeg.toFixed(1)}deg)`;
        const puckPct = 50 + norm * 44;
        this.fulcrumPuckEl.style.left = `${puckPct.toFixed(1)}%`;
      }
      if (this.envPillEl) {
        const sign = s.externalTempC >= 0 ? "+" : "";
        this.envPillEl.textContent = `${s.phaseLabel} ${sign}${Math.round(s.externalTempC)}\xB0C`;
        this.envPillEl.className = `env-pill env-${s.phaseKind}`;
      }
      if (this.orbitMarkerEl) {
        this.orbitMarkerEl.style.left = `${(s.progress * 100).toFixed(1)}%`;
      }
      if (this.orbitPctEl) {
        this.orbitPctEl.textContent = `Orbit ${Math.round(s.progress * 100)}%`;
      }
      if (this.scoreValEl) {
        this.scoreValEl.textContent = `${Math.round(s.score)}`;
      }
      if (this.stabilityBarEl && this.stabilityValEl) {
        const v = Math.round(s.thermalStability);
        this.stabilityBarEl.style.width = `${v}%`;
        this.stabilityValEl.textContent = `${v}%`;
      }
      if (this.integrityBarEl && this.integrityValEl) {
        const v = Math.round(s.suitIntegrity);
        this.integrityBarEl.style.width = `${v}%`;
        this.integrityValEl.textContent = `${v}%`;
      }
      if (this.fluxSolarEl) this.fluxSolarEl.textContent = `+${s.solarHeatW}W`;
      if (this.fluxCoolEl) this.fluxCoolEl.textContent = `-${s.coolingW}W`;
      if (this.fluxRadEl) this.fluxRadEl.textContent = `-${s.radiativeLossW}W`;
      if (this.fluxNetEl) {
        const sign = s.netHeatW > 0 ? "+" : "";
        this.fluxNetEl.textContent = `${sign}${s.netHeatW} W`;
        this.fluxNetEl.style.color = Math.abs(s.netHeatW) <= 30 ? "#4de39c" : s.netHeatW > 0 ? "#ffbe6b" : "#75e5ff";
      }
      if (this.coachBannerEl && s.tutorialStep !== this.lastTutorialStep) {
        this.lastTutorialStep = s.tutorialStep;
        const cards = this.root.querySelectorAll(".layer-card");
        cards.forEach((c) => c.classList.remove("pulse-guide"));
        if (s.tutorialStep === 0) {
          this.coachBannerEl.innerHTML = `<span class="coach-step">Step 1/3</span><span>Direct Sunlight is heating the suit! Tap or drag <strong>Mylar Foil</strong> onto the suit to reflect solar rays.</span>`;
          this.root.querySelector('[data-layer-id="mylar"]')?.classList.add("pulse-guide");
        } else if (s.tutorialStep === 1) {
          this.coachBannerEl.innerHTML = `<span class="coach-step">Step 2/3</span><span>Astronaut body heat (+120W) still warms the suit! Add a <strong>Cooling Loop</strong> to hold 21\xB0C.</span>`;
          this.root.querySelector('[data-layer-id="sublimator"]')?.classList.add("pulse-guide");
        } else if (s.tutorialStep === 2) {
          this.coachBannerEl.innerHTML = `<span class="coach-step">Step 3/3</span><span>Great balance! Watch the <strong>Thermal Fulcrum</strong>\u2014add another Mylar if warming, and prepare for Eclipse shadow!</span>`;
        } else {
          this.coachBannerEl.innerHTML = `<span class="coach-step">Eclipse!</span><span>Sunlight vanished (-120\xB0C)! Tap <strong>\xD7</strong> on the Cooling Loop in the Stack to keep body warmth inside!</span>`;
        }
      }
    }
    renderActiveModal() {
      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      if (this.activeModal === "concept" && this.activeConcept) {
        const c = this.activeConcept;
        backdrop.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-tag">${c.tag}</div>
          <h2 class="modal-title">${c.title}</h2>
          <p class="modal-body">${c.body}</p>
          <div class="fact-box">
            <strong>Real-World Aerospace Fact</strong>
            ${c.realWorldFact}
          </div>
          <div class="modal-actions">
            <button class="btn-primary" id="btn-modal-ok">Got It \u2014 Continue</button>
          </div>
        </div>
      `;
        backdrop.querySelector("#btn-modal-ok")?.addEventListener("click", () => {
          this.audio.playClick();
          this.dismissModal();
        });
      } else if (this.activeModal === "missions") {
        const listHtml = MISSIONS.map((m) => {
          const unlocked = this.storage.data.unlockedMissionIds.includes(m.id);
          const earned = this.storage.data.earnedPatchIds.includes(m.id);
          const best = this.storage.data.bestScores[m.id] ?? 0;
          return `
          <button class="mission-item ${unlocked ? "" : "locked"}" data-mission-id="${m.id}" ${unlocked ? "" : "disabled"}>
            <img src="assets/sprites/patch_badge.png" alt="" style="${earned ? "" : "filter:grayscale(1) opacity(0.45);"}" />
            <div class="mission-item-info">
              <div class="mission-item-name">${m.code}: ${m.name} ${earned ? "\u2605" : ""}</div>
              <div class="mission-item-desc">${m.subtitle}</div>
              <div class="mission-item-desc" style="color:#ffe299;">
                ${earned ? `Patch Earned: ${m.patchName} \u2022 Best: ${best}` : unlocked ? `Reward: ${m.patchName}` : "Complete previous mission to unlock"}
              </div>
            </div>
          </button>
        `;
        }).join("");
        backdrop.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-tag">Orbital Operations</div>
          <h2 class="modal-title">Select EVA Mission</h2>
          <div class="mission-list">${listHtml}</div>
          <div class="modal-actions">
            <button class="btn-secondary" id="btn-modal-close">Close</button>
          </div>
        </div>
      `;
        backdrop.querySelectorAll(".mission-item:not(.locked)").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.audio.playClick();
            this.startMission(Number(btn.dataset.missionId));
          });
        });
        backdrop.querySelector("#btn-modal-close")?.addEventListener("click", () => {
          this.audio.playClick();
          this.dismissModal();
        });
      } else if (this.activeModal === "glossary") {
        const cardsHtml = Object.values(CONCEPTS).map(
          (c) => `
          <div class="fact-box" style="border-left-color:#f0c45c;background:rgba(240,196,92,0.08);">
            <strong style="color:#ffe299;">${c.title}</strong>
            ${c.body}
          </div>
        `
        ).join("");
        backdrop.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-tag">K\u201312 Engineering Glossary</div>
          <h2 class="modal-title">Space-Suit Science Field Guide</h2>
          ${cardsHtml}
          <div class="modal-actions">
            <button class="btn-primary" id="btn-modal-close">Back to Orbit</button>
          </div>
        </div>
      `;
        backdrop.querySelector("#btn-modal-close")?.addEventListener("click", () => {
          this.audio.playClick();
          this.dismissModal();
        });
      } else if (this.activeModal === "result") {
        const s = this.sim.state;
        const m = this.sim.mission;
        const victory = s.screen === "victory";
        const hasNext = MISSIONS.some((x) => x.id === m.id + 1);
        const holdPct = Math.round(s.targetHoldSec / Math.max(1, s.totalDurationSec) * 100);
        backdrop.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-tag">${victory ? "Orbit Complete" : "Thermal Alert"}</div>
          <h2 class="modal-title">${victory ? `${m.code} Qualified!` : "EVA Aborted"}</h2>
          ${victory ? `<div class="patch-award-box">
                  <img src="assets/sprites/patch_badge.png" alt="Engineering Patch" />
                  <div>
                    <div style="font-size:12px;color:#ffe299;text-transform:uppercase;font-weight:700;">Engineering Patch Awarded</div>
                    <div style="font-size:18px;font-weight:700;">${m.patchName}</div>
                    <div style="font-size:13px;color:#dce4fa;">Suit held safe thermal balance across ${m.name}.</div>
                  </div>
                </div>` : `<p class="modal-body">${s.failReason}</p>`}
          <div class="stats-row">
            <div class="stat-chip"><span>Score</span><strong>${Math.round(s.score)}</strong></div>
            <div class="stat-chip"><span>21\xB0C Zone</span><strong>${holdPct}%</strong></div>
            <div class="stat-chip"><span>Integrity</span><strong>${Math.round(s.suitIntegrity)}%</strong></div>
          </div>
          <div class="modal-actions">
            <button class="btn-secondary" id="btn-retry">Retry Mission</button>
            ${victory && hasNext ? `<button class="btn-primary" id="btn-next">Next Mission \u2192</button>` : `<button class="btn-primary" id="btn-missions-res">All Missions</button>`}
          </div>
        </div>
      `;
        backdrop.querySelector("#btn-retry")?.addEventListener("click", () => {
          this.audio.playClick();
          this.startMission(m.id);
        });
        backdrop.querySelector("#btn-next")?.addEventListener("click", () => {
          this.audio.playClick();
          this.startMission(m.id + 1);
        });
        backdrop.querySelector("#btn-missions-res")?.addEventListener("click", () => {
          this.audio.playClick();
          this.openModal("missions");
        });
      }
      this.root.appendChild(backdrop);
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const audio = new GameAudio();
    const storage = new GameStorage();
    await storage.hydrate();
    const uiRoot = document.getElementById("ui-root");
    if (!uiRoot) throw new Error("Missing #ui-root");
    let hud = null;
    const orbitScene = new OrbitScene();
    const sim = new ThermalSim({
      onDebrisImpact: (blocked) => {
        audio.playImpact();
        orbitScene.triggerImpactEffect(blocked);
      },
      onConceptTrigger: (conceptId) => {
        hud?.triggerConcept(conceptId, false);
      },
      onThermalWarn: () => {
        audio.playWarn();
      },
      onMissionEnd: (victory) => {
        hud?.showMissionResult(victory);
      }
    });
    hud = new HudController(uiRoot, sim, orbitScene, audio, storage);
    orbitScene.configure(sim, () => {
      hud?.renderAll();
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#0b1026",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        antialias: true
      },
      scene: [orbitScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      sim.pause();
    });
    window.setInterval(() => {
      if (sim.state.screen === "playing" || sim.state.screen === "paused") {
        hud?.syncLiveTelemetry();
      }
    }, 66);
    window.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        hud?.dismissModal();
        return;
      }
      if (sim.state.screen === "title" && (ev.key === "Enter" || ev.key === " ")) {
        void audio.initAndUnlock();
        hud?.startMission(1);
        return;
      }
      if (sim.state.screen !== "playing" && sim.state.screen !== "paused") return;
      if (ev.key === " ") {
        ev.preventDefault();
        if (sim.state.screen === "playing") sim.pause();
        else sim.resume();
        hud?.renderAll();
      } else if (ev.key === "1") {
        hud?.tryAddLayer("mylar");
      } else if (ev.key === "2") {
        hud?.tryAddLayer("sublimator");
      } else if (ev.key === "3") {
        hud?.tryAddLayer("kevlar");
      } else if (ev.key === "4") {
        hud?.tryAddLayer("aerogel");
      }
    });
    window.game = {
      get state() {
        const s = sim.state;
        const dz = orbitScene.getSuitDropZone();
        return {
          screen: s.screen === "victory" ? "gameover" : s.screen,
          rawScreen: s.screen,
          score: Math.round(s.score),
          lives: Math.ceil(s.suitIntegrity / 25),
          missionId: s.missionId,
          internalTempC: Number(s.internalTempC.toFixed(2)),
          externalTempC: Math.round(s.externalTempC),
          layers: [...s.layers],
          suitIntegrity: Math.round(s.suitIntegrity),
          thermalStability: Math.round(s.thermalStability),
          progress: Number(s.progress.toFixed(3)),
          player: { x: Math.round(dz.cx), y: Math.round(dz.cy) }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(stepDt);
        }
        hud?.syncLiveTelemetry();
      },
      pause() {
        sim.pause();
        hud?.renderAll();
      },
      resume() {
        sim.resume();
        hud?.renderAll();
      },
      startMission(missionId) {
        hud?.startMission(missionId);
      },
      addLayer(layerId) {
        return hud ? hud.tryAddLayer(layerId) : false;
      },
      removeLayer(index) {
        return hud ? hud.tryRemoveLayer(index) : false;
      },
      dismissModal() {
        hud?.dismissModal();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWtVVTJGTS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9PcmJpdFNjZW5lLnRzIiwgIi4uL3NyYy9kYXRhLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy9zdG9yYWdlLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEdhbWVBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgT3JiaXRTY2VuZSB9IGZyb20gJy4vc2NlbmVzL09yYml0U2NlbmUnO1xuaW1wb3J0IHsgVGhlcm1hbFNpbSB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBHYW1lU3RvcmFnZSB9IGZyb20gJy4vc3RvcmFnZSc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcbmltcG9ydCB7IExheWVySWQgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgR2FtZUF1ZGlvKCk7XG4gIGNvbnN0IHN0b3JhZ2UgPSBuZXcgR2FtZVN0b3JhZ2UoKTtcbiAgYXdhaXQgc3RvcmFnZS5oeWRyYXRlKCk7XG5cbiAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKTtcbiAgaWYgKCF1aVJvb3QpIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjdWktcm9vdCcpO1xuXG4gIGxldCBodWQ6IEh1ZENvbnRyb2xsZXIgfCBudWxsID0gbnVsbDtcbiAgY29uc3Qgb3JiaXRTY2VuZSA9IG5ldyBPcmJpdFNjZW5lKCk7XG5cbiAgY29uc3Qgc2ltID0gbmV3IFRoZXJtYWxTaW0oe1xuICAgIG9uRGVicmlzSW1wYWN0OiAoYmxvY2tlZCkgPT4ge1xuICAgICAgYXVkaW8ucGxheUltcGFjdCgpO1xuICAgICAgb3JiaXRTY2VuZS50cmlnZ2VySW1wYWN0RWZmZWN0KGJsb2NrZWQpO1xuICAgIH0sXG4gICAgb25Db25jZXB0VHJpZ2dlcjogKGNvbmNlcHRJZCkgPT4ge1xuICAgICAgaHVkPy50cmlnZ2VyQ29uY2VwdChjb25jZXB0SWQsIGZhbHNlKTtcbiAgICB9LFxuICAgIG9uVGhlcm1hbFdhcm46ICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXlXYXJuKCk7XG4gICAgfSxcbiAgICBvbk1pc3Npb25FbmQ6ICh2aWN0b3J5KSA9PiB7XG4gICAgICBodWQ/LnNob3dNaXNzaW9uUmVzdWx0KHZpY3RvcnkpO1xuICAgIH0sXG4gIH0pO1xuXG4gIGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHVpUm9vdCwgc2ltLCBvcmJpdFNjZW5lLCBhdWRpbywgc3RvcmFnZSk7XG5cbiAgb3JiaXRTY2VuZS5jb25maWd1cmUoc2ltLCAoKSA9PiB7XG4gICAgaHVkPy5yZW5kZXJBbGwoKTtcbiAgfSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwYjEwMjYnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICB9LFxuICAgIHNjZW5lOiBbb3JiaXRTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIHNpbS5wYXVzZSgpO1xuICB9KTtcblxuICAvLyBTeW5jIEhVRCB0ZWxlbWV0cnkgc21vb3RobHkgYXQgfjE1SHogd2hpbGUgcGxheWluZ1xuICB3aW5kb3cuc2V0SW50ZXJ2YWwoKCkgPT4ge1xuICAgIGlmIChzaW0uc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgfHwgc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3BhdXNlZCcpIHtcbiAgICAgIGh1ZD8uc3luY0xpdmVUZWxlbWV0cnkoKTtcbiAgICB9XG4gIH0sIDY2KTtcblxuICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgZm9yIGRlc2t0b3AgYWNjZXNzaWJpbGl0eSAoMS00IGFkZCBsYXllcnMsIFNwYWNlIHBhdXNlLCBFc2NhcGUgY2xvc2UgbW9kYWwpXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGV2KSA9PiB7XG4gICAgaWYgKGV2LmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgIGh1ZD8uZGlzbWlzc01vZGFsKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChzaW0uc3RhdGUuc2NyZWVuID09PSAndGl0bGUnICYmIChldi5rZXkgPT09ICdFbnRlcicgfHwgZXYua2V5ID09PSAnICcpKSB7XG4gICAgICB2b2lkIGF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIGh1ZD8uc3RhcnRNaXNzaW9uKDEpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoc2ltLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnICYmIHNpbS5zdGF0ZS5zY3JlZW4gIT09ICdwYXVzZWQnKSByZXR1cm47XG4gICAgaWYgKGV2LmtleSA9PT0gJyAnKSB7XG4gICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgaWYgKHNpbS5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykgc2ltLnBhdXNlKCk7XG4gICAgICBlbHNlIHNpbS5yZXN1bWUoKTtcbiAgICAgIGh1ZD8ucmVuZGVyQWxsKCk7XG4gICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICcxJykge1xuICAgICAgaHVkPy50cnlBZGRMYXllcignbXlsYXInKTtcbiAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJzInKSB7XG4gICAgICBodWQ/LnRyeUFkZExheWVyKCdzdWJsaW1hdG9yJyk7XG4gICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICczJykge1xuICAgICAgaHVkPy50cnlBZGRMYXllcigna2V2bGFyJyk7XG4gICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICc0Jykge1xuICAgICAgaHVkPy50cnlBZGRMYXllcignYWVyb2dlbCcpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciB0ZXN0aW5nICYgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICBjb25zdCBzID0gc2ltLnN0YXRlO1xuICAgICAgY29uc3QgZHogPSBvcmJpdFNjZW5lLmdldFN1aXREcm9wWm9uZSgpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc2NyZWVuOiBzLnNjcmVlbiA9PT0gJ3ZpY3RvcnknID8gJ2dhbWVvdmVyJyA6IHMuc2NyZWVuLFxuICAgICAgICByYXdTY3JlZW46IHMuc2NyZWVuLFxuICAgICAgICBzY29yZTogTWF0aC5yb3VuZChzLnNjb3JlKSxcbiAgICAgICAgbGl2ZXM6IE1hdGguY2VpbChzLnN1aXRJbnRlZ3JpdHkgLyAyNSksXG4gICAgICAgIG1pc3Npb25JZDogcy5taXNzaW9uSWQsXG4gICAgICAgIGludGVybmFsVGVtcEM6IE51bWJlcihzLmludGVybmFsVGVtcEMudG9GaXhlZCgyKSksXG4gICAgICAgIGV4dGVybmFsVGVtcEM6IE1hdGgucm91bmQocy5leHRlcm5hbFRlbXBDKSxcbiAgICAgICAgbGF5ZXJzOiBbLi4ucy5sYXllcnNdLFxuICAgICAgICBzdWl0SW50ZWdyaXR5OiBNYXRoLnJvdW5kKHMuc3VpdEludGVncml0eSksXG4gICAgICAgIHRoZXJtYWxTdGFiaWxpdHk6IE1hdGgucm91bmQocy50aGVybWFsU3RhYmlsaXR5KSxcbiAgICAgICAgcHJvZ3Jlc3M6IE51bWJlcihzLnByb2dyZXNzLnRvRml4ZWQoMykpLFxuICAgICAgICBwbGF5ZXI6IHsgeDogTWF0aC5yb3VuZChkei5jeCksIHk6IE1hdGgucm91bmQoZHouY3kpIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgIGNvbnN0IHN0ZXBEdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzaW0uc3RlcChzdGVwRHQpO1xuICAgICAgfVxuICAgICAgaHVkPy5zeW5jTGl2ZVRlbGVtZXRyeSgpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzaW0ucGF1c2UoKTtcbiAgICAgIGh1ZD8ucmVuZGVyQWxsKCk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0ucmVzdW1lKCk7XG4gICAgICBodWQ/LnJlbmRlckFsbCgpO1xuICAgIH0sXG4gICAgc3RhcnRNaXNzaW9uKG1pc3Npb25JZDogbnVtYmVyKSB7XG4gICAgICBodWQ/LnN0YXJ0TWlzc2lvbihtaXNzaW9uSWQpO1xuICAgIH0sXG4gICAgYWRkTGF5ZXIobGF5ZXJJZDogTGF5ZXJJZCkge1xuICAgICAgcmV0dXJuIGh1ZCA/IGh1ZC50cnlBZGRMYXllcihsYXllcklkKSA6IGZhbHNlO1xuICAgIH0sXG4gICAgcmVtb3ZlTGF5ZXIoaW5kZXg6IG51bWJlcikge1xuICAgICAgcmV0dXJuIGh1ZCA/IGh1ZC50cnlSZW1vdmVMYXllcihpbmRleCkgOiBmYWxzZTtcbiAgICB9LFxuICAgIGRpc21pc3NNb2RhbCgpIHtcbiAgICAgIGh1ZD8uZGlzbWlzc01vZGFsKCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fb3JiaXQubXAzJyxcbiAgc25hcDogJ2Fzc2V0cy9hdWRpby9zZnhfc25hcC53YXYnLFxuICByZW1vdmU6ICdhc3NldHMvYXVkaW8vc2Z4X3JlbW92ZS53YXYnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgd2FybjogJ2Fzc2V0cy9hdWRpby9zZnhfd2Fybi53YXYnLFxuICBpbXBhY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2ltcGFjdC53YXYnLFxuICBzdWNjZXNzOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdWNjZXNzLndhdicsXG4gIGZhaWw6ICdhc3NldHMvYXVkaW8vc2Z4X2ZhaWwud2F2JyxcbiAgcG9wdXA6ICdhc3NldHMvYXVkaW8vc2Z4X3BvcHVwLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ29yYml0X3N1aXRfYXJjaGl0ZWN0X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNTUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0QW5kVW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoVFJBQ0tTKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVNuYXAoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnc25hcCcsIHsgdm9sdW1lOiAwLjc1LCBqaXR0ZXI6IDAuMDUgfSk7XG4gIH1cblxuICBwbGF5UmVtb3ZlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3JlbW92ZScsIHsgdm9sdW1lOiAwLjY1LCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgfVxuXG4gIHBsYXlXYXJuKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3dhcm4nLCB7IHZvbHVtZTogMC41MiwgbWluR2FwTXM6IDE0MDAgfSk7XG4gIH1cblxuICBwbGF5SW1wYWN0KCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2ltcGFjdCcsIHsgdm9sdW1lOiAwLjgsIGppdHRlcjogMC4wNiB9KTtcbiAgfVxuXG4gIHBsYXlTdWNjZXNzKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3N1Y2Nlc3MnLCB7IHZvbHVtZTogMC44MiB9KTtcbiAgfVxuXG4gIHBsYXlGYWlsKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2ZhaWwnLCB7IHZvbHVtZTogMC43OCB9KTtcbiAgfVxuXG4gIHBsYXlQb3B1cCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdwb3B1cCcsIHsgdm9sdW1lOiAwLjYyIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgTEFZRVJTIH0gZnJvbSAnLi4vZGF0YSc7XG5pbXBvcnQgeyBUaGVybWFsU2ltIH0gZnJvbSAnLi4vc2ltdWxhdGlvbic7XG5cbmludGVyZmFjZSBQYXJ0aWNsZURvdCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgTWV0ZW9yU3RyZWFrIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHR4OiBudW1iZXI7XG4gIHR5OiBudW1iZXI7XG4gIHByb2dyZXNzOiBudW1iZXI7XG4gIGJsb2NrZWQ6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBPcmJpdFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBUaGVybWFsU2ltO1xuICBwcml2YXRlIG9uUmVhZHk/OiAoKSA9PiB2b2lkO1xuXG4gIHByaXZhdGUgYmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZWNsaXBzZU92ZXJsYXkhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIHN1aXRTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZnhHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSByYXlHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzaGllbGRHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIHN1aXRDZW50ZXJYID0gNjQwO1xuICBwcml2YXRlIHN1aXRDZW50ZXJZID0gMzYwO1xuICBwcml2YXRlIHN1aXRTY2FsZSA9IDAuNzI7XG4gIHByaXZhdGUgZHJhZ0hvdmVyQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgdGltZUFjY3VtID0gMDtcbiAgcHJpdmF0ZSBoaXRGbGFzaFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBoaXRGbGFzaENvbG9yID0gMHhmZjViNmU7XG5cbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlRG90W10gPSBbXTtcbiAgcHJpdmF0ZSBtZXRlb3JzOiBNZXRlb3JTdHJlYWtbXSA9IFtdO1xuICBwcml2YXRlIHN0YXJzOiBBcnJheTx7IG54OiBudW1iZXI7IG55OiBudW1iZXI7IHI6IG51bWJlcjsgcGhhc2U6IG51bWJlciB9PiA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnT3JiaXRTY2VuZScgfSk7XG4gIH1cblxuICBjb25maWd1cmUoc2ltOiBUaGVybWFsU2ltLCBvblJlYWR5PzogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMub25SZWFkeSA9IG9uUmVhZHk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnb3JiaXRfYmFja2Ryb3AnLCAnYXNzZXRzL2JhY2tncm91bmRzL29yYml0X2JhY2tkcm9wLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZXZhX3N1aXRfY3V0YXdheScsICdhc3NldHMvc3ByaXRlcy9ldmFfc3VpdF9jdXRhd2F5LnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgdGhpcy5tZXRlb3JzID0gW107XG4gICAgdGhpcy50aW1lQWNjdW0gPSAwO1xuICAgIHRoaXMuaGl0Rmxhc2hUaW1lciA9IDA7XG5cbiAgICBpZiAodGhpcy5zdGFycy5sZW5ndGggPT09IDApIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDI7IGkrKykge1xuICAgICAgICB0aGlzLnN0YXJzLnB1c2goe1xuICAgICAgICAgIG54OiAoaSAqIDAuNjE4MDMzOSkgJSAxLFxuICAgICAgICAgIG55OiAoKGkgKiAwLjM4MTk2NiArIDAuMTMpICUgMC43MiksXG4gICAgICAgICAgcjogMSArIChpICUgMykgKiAwLjYsXG4gICAgICAgICAgcGhhc2U6IGkgKiAxLjMsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuYmcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnb3JiaXRfYmFja2Ryb3AnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuZWNsaXBzZU92ZXJsYXkgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCAxMjgwLCA3MjAsIDB4MDUwODE5LCAwKVxuICAgICAgLnNldE9yaWdpbigwLCAwKVxuICAgICAgLnNldERlcHRoKDIpO1xuXG4gICAgdGhpcy5yYXlHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy5zdWl0U3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2V2YV9zdWl0X2N1dGF3YXknKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDYpO1xuICAgIHRoaXMuc2hpZWxkR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDgpO1xuICAgIHRoaXMuZnhHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTApO1xuXG4gICAgdGhpcy5sYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgY29uc3Qgb25SZXNpemUgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgb25SZXNpemUpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICB9KTtcblxuICAgIHRoaXMub25SZWFkeT8uKCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZyB8fCAhdGhpcy5zdWl0U3ByaXRlKSByZXR1cm47XG5cbiAgICAvLyBDb3ZlciB2aWV3cG9ydCB3aXRoIG9yYml0YWwgYmFja2Ryb3BcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgodyAvIHRoaXMuYmcud2lkdGgsIGggLyB0aGlzLmJnLmhlaWdodCkgKiAxLjA0O1xuICAgIHRoaXMuYmcuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0U2NhbGUoYmdTY2FsZSk7XG5cbiAgICB0aGlzLmVjbGlwc2VPdmVybGF5LnNldFBvc2l0aW9uKDAsIDApLnNldFNpemUodywgaCk7XG5cbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gaCA+IHc7XG4gICAgY29uc3QgaXNTaG9ydExhbmRzY2FwZSA9IGggPCA0NjAgJiYgdyA+IGg7XG5cbiAgICAvLyBQb3NpdGlvbiB0aGUgRVZBIHN1aXQgY2xlYW5seSBpbiB0aGUgb3BlbiB2aXN1YWwgY2VudGVyLCBjbGVhciBvZiBIVUQgcGFuZWxzXG4gICAgaWYgKGlzUG9ydHJhaXQpIHtcbiAgICAgIHRoaXMuc3VpdENlbnRlclggPSB3ICogMC41O1xuICAgICAgdGhpcy5zdWl0Q2VudGVyWSA9IGggKiAwLjQ1O1xuICAgICAgdGhpcy5zdWl0U2NhbGUgPSBNYXRoLm1pbih3ICogMC42MiwgaCAqIDAuMzQpIC8gNTEyO1xuICAgIH0gZWxzZSBpZiAoaXNTaG9ydExhbmRzY2FwZSkge1xuICAgICAgdGhpcy5zdWl0Q2VudGVyWCA9IHcgKiAwLjQxO1xuICAgICAgdGhpcy5zdWl0Q2VudGVyWSA9IGggKiAwLjU0O1xuICAgICAgdGhpcy5zdWl0U2NhbGUgPSBNYXRoLm1pbih3ICogMC4zNiwgaCAqIDAuNTYpIC8gNTEyO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN1aXRDZW50ZXJYID0gdyA+IDkwMCA/IHcgKiAwLjQyIDogdyAqIDAuMzg7XG4gICAgICB0aGlzLnN1aXRDZW50ZXJZID0gaCAqIDAuNTE7XG4gICAgICB0aGlzLnN1aXRTY2FsZSA9IE1hdGgubWluKHcgKiAwLjM4LCBoICogMC41OCkgLyA1MTI7XG4gICAgfVxuXG4gICAgdGhpcy5zdWl0U3ByaXRlLnNldFNjYWxlKHRoaXMuc3VpdFNjYWxlKTtcbiAgICB0aGlzLnN1aXRTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5zdWl0Q2VudGVyWCwgdGhpcy5zdWl0Q2VudGVyWSk7XG4gIH1cblxuICBzZXREcmFnSG92ZXIoYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5kcmFnSG92ZXJBY3RpdmUgPSBhY3RpdmU7XG4gIH1cblxuICBnZXRTdWl0RHJvcFpvbmUoKTogeyBjeDogbnVtYmVyOyBjeTogbnVtYmVyOyByYWRpdXM6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgY3g6IHRoaXMuc3VpdENlbnRlclgsXG4gICAgICBjeTogdGhpcy5zdWl0Q2VudGVyWSxcbiAgICAgIHJhZGl1czogTWF0aC5tYXgoMTI1LCAyNTAgKiB0aGlzLnN1aXRTY2FsZSksXG4gICAgfTtcbiAgfVxuXG4gIHRyaWdnZXJJbXBhY3RFZmZlY3QoYmxvY2tlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIHRoaXMubWV0ZW9ycy5wdXNoKHtcbiAgICAgIHg6IHcgKyA0MCxcbiAgICAgIHk6IHRoaXMuc3VpdENlbnRlclkgLSAxMjAgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA5MCxcbiAgICAgIHR4OiB0aGlzLnN1aXRDZW50ZXJYICsgNDAgKiB0aGlzLnN1aXRTY2FsZSxcbiAgICAgIHR5OiB0aGlzLnN1aXRDZW50ZXJZIC0gMTUgKiB0aGlzLnN1aXRTY2FsZSxcbiAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgYmxvY2tlZCxcbiAgICB9KTtcbiAgICB0aGlzLmhpdEZsYXNoQ29sb3IgPSBibG9ja2VkID8gMHg1Y2UxZmYgOiAweGZmNWI2ZTtcbiAgICB0aGlzLmhpdEZsYXNoVGltZXIgPSAwLjI4O1xuXG4gICAgY29uc3QgYnVyc3RDb2xvciA9IGJsb2NrZWQgPyAweGYwYzQ1YyA6IDB4ZmY1YjZlO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTY7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKE1hdGguUEkgKiAyICogaSkgLyAxNiArIE1hdGgucmFuZG9tKCkgKiAwLjM7XG4gICAgICBjb25zdCBzcGQgPSA3MCArIE1hdGgucmFuZG9tKCkgKiAxNDA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogdGhpcy5zdWl0Q2VudGVyWCArIDM1ICogdGhpcy5zdWl0U2NhbGUsXG4gICAgICAgIHk6IHRoaXMuc3VpdENlbnRlclkgLSAxMCAqIHRoaXMuc3VpdFNjYWxlLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC4yNSxcbiAgICAgICAgc2l6ZTogMi41ICsgTWF0aC5yYW5kb20oKSAqIDIuNSxcbiAgICAgICAgY29sb3I6IGJ1cnN0Q29sb3IsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICB0cmlnZ2VyTGF5ZXJQdWxzZShjb2xvck51bTogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxMjsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDEyO1xuICAgICAgY29uc3QgciA9IDk1ICogdGhpcy5zdWl0U2NhbGU7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogdGhpcy5zdWl0Q2VudGVyWCArIE1hdGguY29zKGFuZykgKiByLFxuICAgICAgICB5OiB0aGlzLnN1aXRDZW50ZXJZICsgTWF0aC5zaW4oYW5nKSAqIHIsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogNDUsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogNDUsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNDIsXG4gICAgICAgIHNpemU6IDMsXG4gICAgICAgIGNvbG9yOiBjb2xvck51bSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNpbSkgcmV0dXJuO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnRpbWVBY2N1bSArPSBkdDtcblxuICAgIC8vIFN0ZXAgc2ltdWxhdGlvbiB3aGVuIGFjdGl2ZWx5IHBsYXlpbmdcbiAgICB0aGlzLnNpbS5zdGVwKGR0KTtcblxuICAgIGNvbnN0IHMgPSB0aGlzLnNpbS5zdGF0ZTtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyBHZW50bGUgemVyby1HIGZsb2F0aW5nIG1vdGlvbiBmb3IgdGhlIEVWQSBzdWl0IChjZW50ZXJlZCBvbiB0aXRsZSBzY3JlZW4pXG4gICAgY29uc3QgdGFyZ2V0U3VpdFggPSBzLnNjcmVlbiA9PT0gJ3RpdGxlJyA/IHcgKiAwLjUgOiB0aGlzLnN1aXRDZW50ZXJYO1xuICAgIGNvbnN0IGJvYlkgPSBNYXRoLnNpbih0aGlzLnRpbWVBY2N1bSAqIDEuNCkgKiA4O1xuICAgIGNvbnN0IGJvYlJvdCA9IE1hdGguc2luKHRoaXMudGltZUFjY3VtICogMC44NSkgKiAwLjAyNTtcbiAgICB0aGlzLnN1aXRTcHJpdGUuc2V0UG9zaXRpb24odGFyZ2V0U3VpdFgsIHRoaXMuc3VpdENlbnRlclkgKyBib2JZKTtcbiAgICB0aGlzLnN1aXRTcHJpdGUuc2V0Um90YXRpb24oYm9iUm90KTtcblxuICAgIC8vIFN1YnRsZSBiYWNrZHJvcCBicmVhdGhpbmcgZHJpZnRcbiAgICB0aGlzLmJnLnNldFBvc2l0aW9uKFxuICAgICAgdyAqIDAuNSArIE1hdGguc2luKHRoaXMudGltZUFjY3VtICogMC4xMikgKiAxMCxcbiAgICAgIGggKiAwLjUgKyBNYXRoLmNvcyh0aGlzLnRpbWVBY2N1bSAqIDAuMSkgKiA1XG4gICAgKTtcblxuICAgIC8vIEhpdCBmbGFzaCB0aW50IChQaGFzZXIgNCBzYWZlIFRpbnRNb2RlcylcbiAgICBpZiAodGhpcy5oaXRGbGFzaFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5oaXRGbGFzaFRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5oaXRGbGFzaFRpbWVyIC0gZHQpO1xuICAgICAgdGhpcy5zdWl0U3ByaXRlLnNldFRpbnQodGhpcy5oaXRGbGFzaENvbG9yKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICB9IGVsc2UgaWYgKHMuaW50ZXJuYWxUZW1wQyA+IDMwKSB7XG4gICAgICB0aGlzLnN1aXRTcHJpdGUuc2V0VGludCgweGZmYzhiMCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgfSBlbHNlIGlmIChzLmludGVybmFsVGVtcEMgPCAxMikge1xuICAgICAgdGhpcy5zdWl0U3ByaXRlLnNldFRpbnQoMHhiY2U4ZmYpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN1aXRTcHJpdGUuY2xlYXJUaW50KCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgfVxuXG4gICAgLy8gRHluYW1pYyBFY2xpcHNlIHNoYWRvdyBvdmVybGF5XG4gICAgY29uc3QgZWNsaXBzZUFscGhhID0gUGhhc2VyLk1hdGguQ2xhbXAoKDEgLSBzLnN1bkludGVuc2l0eSkgKiAwLjU2LCAwLCAwLjU4KTtcbiAgICB0aGlzLmVjbGlwc2VPdmVybGF5LnNldEZpbGxTdHlsZSgweDA0MDcxOCwgZWNsaXBzZUFscGhhKTtcblxuICAgIC8vIERyYXcgc3RhcnMgKyBzb2xhciByYXlzXG4gICAgdGhpcy5yYXlHcmFwaGljcy5jbGVhcigpO1xuICAgIGlmIChlY2xpcHNlQWxwaGEgPiAwLjE1KSB7XG4gICAgICBmb3IgKGNvbnN0IHN0IG9mIHRoaXMuc3RhcnMpIHtcbiAgICAgICAgY29uc3QgdHdpbmtsZSA9IDAuNCArIDAuNiAqIE1hdGguYWJzKE1hdGguc2luKHRoaXMudGltZUFjY3VtICogMS44ICsgc3QucGhhc2UpKTtcbiAgICAgICAgdGhpcy5yYXlHcmFwaGljcy5maWxsU3R5bGUoMHhlOGYwZmYsIGVjbGlwc2VBbHBoYSAqIHR3aW5rbGUpO1xuICAgICAgICB0aGlzLnJheUdyYXBoaWNzLmZpbGxDaXJjbGUoc3QubnggKiB3LCBzdC5ueSAqIGgsIHN0LnIpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IG15bGFyQ291bnQgPSBzLmxheWVycy5maWx0ZXIoKGwpID0+IGwgPT09ICdteWxhcicpLmxlbmd0aDtcbiAgICBpZiAocy5zdW5JbnRlbnNpdHkgPiAwLjA4KSB7XG4gICAgICBjb25zdCByYXlDb2xvciA9IHMucGhhc2VLaW5kID09PSAnZmxhcmUnID8gMHhmZjliNTQgOiAweGY2Y2Y2ZTtcbiAgICAgIGNvbnN0IHJheUFscGhhID0gTWF0aC5taW4oMC4zMiwgcy5zdW5JbnRlbnNpdHkgKiAwLjIyKTtcbiAgICAgIGNvbnN0IHN1blggPSB3ICogMC45NjtcbiAgICAgIGNvbnN0IHN1blkgPSBoICogMC4wNjtcblxuICAgICAgLy8gU29mdCBzb2xhciBjb3JvbmEgZ2xvd1xuICAgICAgdGhpcy5yYXlHcmFwaGljcy5maWxsU3R5bGUocmF5Q29sb3IsIHJheUFscGhhICogMC42NSk7XG4gICAgICB0aGlzLnJheUdyYXBoaWNzLmZpbGxDaXJjbGUoc3VuWCwgc3VuWSwgTWF0aC5taW4odywgaCkgKiAwLjIyKTtcbiAgICAgIHRoaXMucmF5R3JhcGhpY3MuZmlsbFN0eWxlKDB4ZmZmMWMyLCByYXlBbHBoYSAqIDAuNSk7XG4gICAgICB0aGlzLnJheUdyYXBoaWNzLmZpbGxDaXJjbGUoc3VuWCwgc3VuWSwgTWF0aC5taW4odywgaCkgKiAwLjEpO1xuXG4gICAgICAvLyBEaXJlY3Rpb25hbCByYWRpYXRpb24gc2hhZnRzIHRvd2FyZCBzdWl0XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgICBjb25zdCBvZmZzZXQgPSAoaSAtIDEuNSkgKiA0MjtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMudGltZUFjY3VtICogMy4yICsgaSk7XG4gICAgICAgIHRoaXMucmF5R3JhcGhpY3MubGluZVN0eWxlKDIuNSwgcmF5Q29sb3IsIHJheUFscGhhICogcHVsc2UpO1xuICAgICAgICBjb25zdCB0YXJnZXRYID0gdGhpcy5zdWl0Q2VudGVyWCArIDQwICogdGhpcy5zdWl0U2NhbGUgKyBvZmZzZXQgKiAwLjM1O1xuICAgICAgICBjb25zdCB0YXJnZXRZID0gdGhpcy5zdWl0Q2VudGVyWSArIGJvYlkgKyBvZmZzZXQgKiAwLjc7XG4gICAgICAgIHRoaXMucmF5R3JhcGhpY3MubGluZUJldHdlZW4oc3VuWCAtIGkgKiAzMCwgc3VuWSArIGkgKiAxNiwgdGFyZ2V0WCwgdGFyZ2V0WSk7XG5cbiAgICAgICAgLy8gSWYgTXlsYXIgaXMgaW5zdGFsbGVkLCBkcmF3IGdsZWFtaW5nIHJlZmxlY3RlZCBib3VuY2UgcmF5cyFcbiAgICAgICAgaWYgKG15bGFyQ291bnQgPiAwKSB7XG4gICAgICAgICAgdGhpcy5yYXlHcmFwaGljcy5saW5lU3R5bGUoMiwgMHhmZmU5YTYsIHJheUFscGhhICogMS4yICogcHVsc2UpO1xuICAgICAgICAgIHRoaXMucmF5R3JhcGhpY3MubGluZUJldHdlZW4odGFyZ2V0WCwgdGFyZ2V0WSwgdGFyZ2V0WCArIDk1LCB0YXJnZXRZICsgNTUgKyBpICogMTApO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRHJhdyBDdXRhd2F5IFNoaWVsZCBMYXllcnMgd3JhcHBpbmcgdGhlIEVWQSBzdWl0XG4gICAgdGhpcy5zaGllbGRHcmFwaGljcy5jbGVhcigpO1xuICAgIGNvbnN0IGN4ID0gdGhpcy5zdWl0Q2VudGVyWDtcbiAgICBjb25zdCBjeSA9IHRoaXMuc3VpdENlbnRlclkgKyBib2JZIC0gOCAqIHRoaXMuc3VpdFNjYWxlO1xuICAgIGNvbnN0IGJhc2VSID0gMTM1ICogdGhpcy5zdWl0U2NhbGU7XG5cbiAgICAvLyBTdWJ0bGUgYWVyb3NwYWNlIGN1dGF3YXkgdGVjaG5pY2FsIHJldGljbGUgYmVoaW5kIGxheWVyc1xuICAgIHRoaXMuc2hpZWxkR3JhcGhpY3MubGluZVN0eWxlKDEsIDB4OGVhOGU2LCAwLjI4KTtcbiAgICB0aGlzLnNoaWVsZEdyYXBoaWNzLnN0cm9rZUNpcmNsZShjeCwgY3ksIGJhc2VSICsgMTIpO1xuXG4gICAgaWYgKHRoaXMuZHJhZ0hvdmVyQWN0aXZlKSB7XG4gICAgICBjb25zdCBwdWxzZVIgPSBiYXNlUiArIDIyICsgTWF0aC5zaW4odGhpcy50aW1lQWNjdW0gKiA4KSAqIDY7XG4gICAgICB0aGlzLnNoaWVsZEdyYXBoaWNzLmxpbmVTdHlsZSgzLCAweGYwYzQ1YywgMC44NSk7XG4gICAgICB0aGlzLnNoaWVsZEdyYXBoaWNzLnN0cm9rZUNpcmNsZShjeCwgY3ksIHB1bHNlUik7XG4gICAgICB0aGlzLnNoaWVsZEdyYXBoaWNzLmZpbGxTdHlsZSgweGYwYzQ1YywgMC4xKTtcbiAgICAgIHRoaXMuc2hpZWxkR3JhcGhpY3MuZmlsbENpcmNsZShjeCwgY3ksIHB1bHNlUik7XG4gICAgfVxuXG4gICAgcy5sYXllcnMuZm9yRWFjaCgobGF5ZXJJZCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBzcGVjID0gTEFZRVJTW2xheWVySWRdO1xuICAgICAgY29uc3QgciA9IGJhc2VSICsgMTYgKyBpZHggKiAxNDtcbiAgICAgIGNvbnN0IHN0YXJ0RGVnID0gLTY4IC0gaWR4ICogNDtcbiAgICAgIGNvbnN0IGVuZERlZyA9IDY4ICsgaWR4ICogNDtcbiAgICAgIGNvbnN0IHN0YXJ0UmFkID0gUGhhc2VyLk1hdGguRGVnVG9SYWQoc3RhcnREZWcpO1xuICAgICAgY29uc3QgZW5kUmFkID0gUGhhc2VyLk1hdGguRGVnVG9SYWQoZW5kRGVnKTtcblxuICAgICAgLy8gUmlnaHQtc2lkZSBjdXRhd2F5IGNyb3NzLXNlY3Rpb24gYXJjICsgc3VidGxlIGZ1bGwgY29udGFpbm1lbnQgcmluZ1xuICAgICAgdGhpcy5zaGllbGRHcmFwaGljcy5saW5lU3R5bGUoMiwgc3BlYy5jb2xvck51bSwgMC4yMik7XG4gICAgICB0aGlzLnNoaWVsZEdyYXBoaWNzLnN0cm9rZUNpcmNsZShjeCwgY3ksIHIpO1xuXG4gICAgICB0aGlzLnNoaWVsZEdyYXBoaWNzLmxpbmVTdHlsZSg2LjUsIHNwZWMuY29sb3JOdW0sIDAuOSk7XG4gICAgICB0aGlzLnNoaWVsZEdyYXBoaWNzLmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5zaGllbGRHcmFwaGljcy5hcmMoY3gsIGN5LCByLCBzdGFydFJhZCwgZW5kUmFkLCBmYWxzZSk7XG4gICAgICB0aGlzLnNoaWVsZEdyYXBoaWNzLnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gQW5pbWF0ZWQgY29vbGFudCBwdWxzZSBkb3Qgb24gV2F0ZXItU3VibGltYXRvciBsb29wc1xuICAgICAgaWYgKGxheWVySWQgPT09ICdzdWJsaW1hdG9yJykge1xuICAgICAgICBjb25zdCBmbG93QW5nID0gc3RhcnRSYWQgKyAoKHRoaXMudGltZUFjY3VtICogMS42ICsgaWR4ICogMC40KSAlIDEpICogKGVuZFJhZCAtIHN0YXJ0UmFkKTtcbiAgICAgICAgdGhpcy5zaGllbGRHcmFwaGljcy5maWxsU3R5bGUoMHhmZmZmZmYsIDAuOTUpO1xuICAgICAgICB0aGlzLnNoaWVsZEdyYXBoaWNzLmZpbGxDaXJjbGUoY3ggKyBNYXRoLmNvcyhmbG93QW5nKSAqIHIsIGN5ICsgTWF0aC5zaW4oZmxvd0FuZykgKiByLCA0KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFNwYXduIGFtYmllbnQgY29vbGluZyB2YXBvciB3aGVuIHN1YmxpbWF0b3IgYWN0aXZlXG4gICAgY29uc3Qgc3ViQ291bnQgPSBzLmxheWVycy5maWx0ZXIoKGwpID0+IGwgPT09ICdzdWJsaW1hdG9yJykubGVuZ3RoO1xuICAgIGlmIChzdWJDb3VudCA+IDAgJiYgTWF0aC5yYW5kb20oKSA8IGR0ICogOCAqIHN1YkNvdW50KSB7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogY3ggLSA1NSAqIHRoaXMuc3VpdFNjYWxlLFxuICAgICAgICB5OiBjeSAtIDI1ICogdGhpcy5zdWl0U2NhbGUgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0NSxcbiAgICAgICAgdng6IC00NSAtIE1hdGgucmFuZG9tKCkgKiAzNSxcbiAgICAgICAgdnk6IC0xMiArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDI0LFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjc1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIHNpemU6IDMgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgICBjb2xvcjogMHg4ZWYwZmYsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBTcGF3biB0aGVybWFsIHdhcm5pbmcgYW1iaWVudCBwYXJ0aWNsZXNcbiAgICBpZiAocy5pbnRlcm5hbFRlbXBDID4gMjcgJiYgTWF0aC5yYW5kb20oKSA8IGR0ICogNykge1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IGN4ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTEwICogdGhpcy5zdWl0U2NhbGUsXG4gICAgICAgIHk6IGN5ICsgNTAgKiB0aGlzLnN1aXRTY2FsZSxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE4LFxuICAgICAgICB2eTogLTU1IC0gTWF0aC5yYW5kb20oKSAqIDMwLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjcsXG4gICAgICAgIHNpemU6IDMsXG4gICAgICAgIGNvbG9yOiAweGZmN2I1NCxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAocy5pbnRlcm5hbFRlbXBDIDwgMTUgJiYgTWF0aC5yYW5kb20oKSA8IGR0ICogNykge1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IGN4ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTMwICogdGhpcy5zdWl0U2NhbGUsXG4gICAgICAgIHk6IGN5IC0gNzAgKiB0aGlzLnN1aXRTY2FsZSxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE2LFxuICAgICAgICB2eTogMzUgKyBNYXRoLnJhbmRvbSgpICogMjUsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuODUsXG4gICAgICAgIHNpemU6IDIuNSxcbiAgICAgICAgY29sb3I6IDB4OWJlZWZmLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlICYgcmVuZGVyIHBhcnRpY2xlcyArIG1ldGVvcm9pZHNcbiAgICB0aGlzLmZ4R3JhcGhpY3MuY2xlYXIoKTtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIGNvbnN0IGFscGhhID0gMSAtIHAubGlmZSAvIHAubWF4TGlmZTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsU3R5bGUocC5jb2xvciwgYWxwaGEgKiAwLjg1KTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsQ2lyY2xlKHAueCwgcC55LCBwLnNpemUgKiAoMC41ICsgMC41ICogYWxwaGEpKTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5tZXRlb3JzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBtID0gdGhpcy5tZXRlb3JzW2ldO1xuICAgICAgbS5wcm9ncmVzcyArPSBkdCAqIDMuNDtcbiAgICAgIGlmIChtLnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5tZXRlb3JzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBjb25zdCBjdXJYID0gUGhhc2VyLk1hdGguTGluZWFyKG0ueCwgbS50eCwgbS5wcm9ncmVzcyk7XG4gICAgICBjb25zdCBjdXJZID0gUGhhc2VyLk1hdGguTGluZWFyKG0ueSwgbS50eSwgbS5wcm9ncmVzcyk7XG4gICAgICBjb25zdCB0YWlsWCA9IFBoYXNlci5NYXRoLkxpbmVhcihtLngsIG0udHgsIE1hdGgubWF4KDAsIG0ucHJvZ3Jlc3MgLSAwLjI1KSk7XG4gICAgICBjb25zdCB0YWlsWSA9IFBoYXNlci5NYXRoLkxpbmVhcihtLnksIG0udHksIE1hdGgubWF4KDAsIG0ucHJvZ3Jlc3MgLSAwLjI1KSk7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3MubGluZVN0eWxlKDMuNSwgbS5ibG9ja2VkID8gMHhmZmUwOGEgOiAweGZmNjY3OCwgMC45NSk7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3MubGluZUJldHdlZW4odGFpbFgsIHRhaWxZLCBjdXJYLCBjdXJZKTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsU3R5bGUoMHhmZmZmZmYsIDEpO1xuICAgICAgdGhpcy5meEdyYXBoaWNzLmZpbGxDaXJjbGUoY3VyWCwgY3VyWSwgMy41KTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDb25jZXB0Q2FyZCwgTGF5ZXJJZCwgTGF5ZXJTcGVjLCBNaXNzaW9uQ29uZmlnLCBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVEFSR0VUX1RFTVBfQyA9IDIxLjA7XG5leHBvcnQgY29uc3QgVEFSR0VUX01JTl9DID0gMTguMDtcbmV4cG9ydCBjb25zdCBUQVJHRVRfTUFYX0MgPSAyNC4wO1xuZXhwb3J0IGNvbnN0IFNBRkVfTUlOX0MgPSAxMC4wO1xuZXhwb3J0IGNvbnN0IFNBRkVfTUFYX0MgPSAzNC4wO1xuZXhwb3J0IGNvbnN0IE1BWF9TVUlUX0xBWUVSUyA9IDU7XG5cbmV4cG9ydCBjb25zdCBMQVlFUlM6IFJlY29yZDxMYXllcklkLCBMYXllclNwZWM+ID0ge1xuICBteWxhcjoge1xuICAgIGlkOiAnbXlsYXInLFxuICAgIG5hbWU6ICdSZWZsZWN0aXZlIE15bGFyJyxcbiAgICBzaG9ydE5hbWU6ICdNeWxhciBGb2lsJyxcbiAgICBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9teWxhci5wbmcnLFxuICAgIGNvbG9ySGV4OiAnI2YwYzQ1YycsXG4gICAgY29sb3JOdW06IDB4ZjBjNDVjLFxuICAgIGVmZmVjdExhYmVsOiAnUmVmbGVjdHMgU3VuIFx1MjAyMiBUcmFwcyBIZWF0JyxcbiAgICBkZXNjcmlwdGlvbjogJ0dvbGQtY29hdGVkIGZvaWwgdGhhdCBib3VuY2VzIHNvbGFyIHJhZGlhdGlvbiBhd2F5IGluIHN1bmxpZ2h0IGFuZCBob2xkcyB3YXJtdGggaW4gZWNsaXBzZS4nLFxuICAgIGNvbmNlcHRJZDogJ215bGFyX21saScsXG4gIH0sXG4gIHN1YmxpbWF0b3I6IHtcbiAgICBpZDogJ3N1YmxpbWF0b3InLFxuICAgIG5hbWU6ICdXYXRlci1TdWJsaW1hdG9yJyxcbiAgICBzaG9ydE5hbWU6ICdDb29saW5nIExvb3AnLFxuICAgIGljb246ICdhc3NldHMvc3ByaXRlcy9pY29uX3N1YmxpbWF0b3IucG5nJyxcbiAgICBjb2xvckhleDogJyM1Y2UxZmYnLFxuICAgIGNvbG9yTnVtOiAweDVjZTFmZixcbiAgICBlZmZlY3RMYWJlbDogJ0FjdGl2ZSBDb29saW5nICgtMTM1IFcpJyxcbiAgICBkZXNjcmlwdGlvbjogJ1B1bXBzIGNvb2wgd2F0ZXIgYXJvdW5kIHRoZSBhc3Ryb25hdXQgYW5kIHZlbnRzIGV4Y2VzcyBib2R5IGhlYXQgaW50byBzcGFjZSBhcyB2YXBvci4nLFxuICAgIGNvbmNlcHRJZDogJ3N1YmxpbWF0aW9uJyxcbiAgfSxcbiAga2V2bGFyOiB7XG4gICAgaWQ6ICdrZXZsYXInLFxuICAgIG5hbWU6ICdNaWNyb21ldGVvcm9pZCBLZXZsYXInLFxuICAgIHNob3J0TmFtZTogJ0tldmxhciBXZWF2ZScsXG4gICAgaWNvbjogJ2Fzc2V0cy9zcHJpdGVzL2ljb25fa2V2bGFyLnBuZycsXG4gICAgY29sb3JIZXg6ICcjZThkOGE4JyxcbiAgICBjb2xvck51bTogMHhlOGQ4YTgsXG4gICAgZWZmZWN0TGFiZWw6ICdCbG9ja3MgRGVicmlzIFx1MjAyMiBNaWxkIEluc3VsLicsXG4gICAgZGVzY3JpcHRpb246ICdIaWdoLXN0cmVuZ3RoIHdvdmVuIHNoaWVsZCB0aGF0IHN0b3BzIHRpbnkgaGlnaC1zcGVlZCBzcGFjZSBwZWJibGVzIGZyb20gcHVuY3R1cmluZyB0aGUgc3VpdC4nLFxuICAgIGNvbmNlcHRJZDogJ21pY3JvbWV0ZW9yb2lkcycsXG4gIH0sXG4gIGFlcm9nZWw6IHtcbiAgICBpZDogJ2Flcm9nZWwnLFxuICAgIG5hbWU6ICdBZXJvZ2VsIEpvaW50IExpbmVyJyxcbiAgICBzaG9ydE5hbWU6ICdBZXJvZ2VsIExpbmVyJyxcbiAgICBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9hZXJvZ2VsLnBuZycsXG4gICAgY29sb3JIZXg6ICcjOWJkNGZmJyxcbiAgICBjb2xvck51bTogMHg5YmQ0ZmYsXG4gICAgZWZmZWN0TGFiZWw6ICdTdG9wcyBKb2ludCBTdHJlc3MgXHUyMDIyIEluc3VsLicsXG4gICAgZGVzY3JpcHRpb246ICdVbHRyYS1saWdodCBmbGV4aWJsZSBiZWxsb3dzIGxpbmVyIHRoYXQgcHJvdGVjdHMgc3VpdCBqb2ludHMgZnJvbSB0aGVybWFsIGV4cGFuc2lvbiBhbmQgY29udHJhY3Rpb24uJyxcbiAgICBjb25jZXB0SWQ6ICd0aGVybWFsX2V4cGFuc2lvbicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgTEFZRVJfT1JERVI6IExheWVySWRbXSA9IFsnbXlsYXInLCAnc3VibGltYXRvcicsICdrZXZsYXInLCAnYWVyb2dlbCddO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRDYXJkPiA9IHtcbiAgdmFjdXVtX2hlYXQ6IHtcbiAgICBpZDogJ3ZhY3V1bV9oZWF0JyxcbiAgICB0YWc6ICdTcGFjZSBQaHlzaWNzIDEwMScsXG4gICAgdGl0bGU6ICdWYWN1dW0gSGVhdCBUcmFuc2ZlcicsXG4gICAgYm9keTogJ0luIHNwYWNlIHRoZXJlIGlzIG5vIGFpciB0byBjYXJyeSBoZWF0IGF3YXkgYnkgd2luZCBvciB0b3VjaC4gVGhhdCBtZWFucyBhbiBhc3Ryb25hdXQgY2FuIG92ZXJoZWF0IGZyb20gdGhlaXIgb3duIGJvZHkgaGVhdCAoKzEyMCBXYXR0cykganVzdCBhcyBlYXNpbHkgYXMgdGhleSBjYW4gZnJlZXplIGluIHNoYWRvdyEgWW91ciBnb2FsIGlzIHRvIHN0YWNrIHN1aXQgbGF5ZXJzIHRvIGtlZXAgdGhlIGluc2lkZSB0ZW1wZXJhdHVyZSBuZWFyIGEgY29tZm9ydGFibGUgMjFcdTAwQjBDLicsXG4gICAgcmVhbFdvcmxkRmFjdDogJ1JlYWwgTkFTQSBFTVUgc3BhY2Ugc3VpdHMgaGF2ZSAxNCBzZXBhcmF0ZSBsYXllcnNcdTIwMTRmcm9tIHNvZnQgY29vbGluZyB1bmRlcndlYXIgaW5zaWRlIHRvIHRvdWdoIHJlZmxlY3RpdmUgc2hpZWxkcyBvdXRzaWRlLicsXG4gIH0sXG4gIG15bGFyX21saToge1xuICAgIGlkOiAnbXlsYXJfbWxpJyxcbiAgICB0YWc6ICdUaGVybWFsIFNoaWVsZGluZycsXG4gICAgdGl0bGU6ICdNdWx0aS1MYXllciBJbnN1bGF0aW9uIChNeWxhciknLFxuICAgIGJvZHk6ICdSZWZsZWN0aXZlIE15bGFyIGFjdHMgbGlrZSBhIGdpYW50IHNwYWNlIG1pcnJvci4gSW4gZGlyZWN0IHN1bmxpZ2h0ICgrMTIwXHUwMEIwQyksIGl0IGJvdW5jZXMgaGFyc2ggc29sYXIgcmF5cyBhd2F5IGJlZm9yZSB0aGV5IGhlYXQgdGhlIHN1aXQuIEluIGRhcmsgZWNsaXBzZSAoLTE1MFx1MDBCMEMpLCBpdCB3b3JrcyBsaWtlIGEgdGhlcm1vcyBib3R0bGUgdG8ga2VlcCB0aGUgYXN0cm9uYXV0XHUyMDE5cyB3YXJtdGggZnJvbSBlc2NhcGluZyBpbnRvIHNwYWNlLicsXG4gICAgcmVhbFdvcmxkRmFjdDogJ0VuZ2luZWVycyBjcmlua2xlIGdvbGQgTXlsYXIgZm9pbCBvbiBwdXJwb3NlIHNvIHRoZSBsYXllcnMgYmFyZWx5IHRvdWNoXHUyMDE0c3RvcHBpbmcgaGVhdCBmcm9tIHNuZWFraW5nIHRocm91Z2ggYnkgY29uZHVjdGlvbi4nLFxuICB9LFxuICBzdWJsaW1hdGlvbjoge1xuICAgIGlkOiAnc3VibGltYXRpb24nLFxuICAgIHRhZzogJ0FjdGl2ZSBDb29saW5nJyxcbiAgICB0aXRsZTogJ0xpcXVpZCBDb29saW5nICYgU3VibGltYXRpb24nLFxuICAgIGJvZHk6ICdCZWNhdXNlIGluc3VsYXRlZCBzdWl0cyB0cmFwIGJvZHkgaGVhdCwgYXN0cm9uYXV0cyB3ZWFyIGEgTGlxdWlkLUNvb2xpbmcgR2FybWVudCBsaW5lZCB3aXRoIHdhdGVyIHR1YmVzLiBXYXJtIHdhdGVyIGZsb3dzIHRvIGEgV2F0ZXItU3VibGltYXRvciwgd2hlcmUgaWNlIHR1cm5zIHN0cmFpZ2h0IGludG8gZ2FzIChzdWJsaW1hdGlvbikgaW4gdmFjdXVtXHUyMDE0Y2FycnlpbmcgaHVnZSBhbW91bnRzIG9mIGhlYXQgc2FmZWx5IGF3YXkhJyxcbiAgICByZWFsV29ybGRGYWN0OiAnQW4gYXN0cm9uYXV0XHUyMDE5cyBjb29saW5nIGdhcm1lbnQgY29udGFpbnMgYWJvdXQgOTAgbWV0ZXJzICgzMDAgZmVldCkgb2YgdGlueSBmbGV4aWJsZSB3YXRlciB0dWJlcy4nLFxuICB9LFxuICBlY2xpcHNlX2JhbGFuY2U6IHtcbiAgICBpZDogJ2VjbGlwc2VfYmFsYW5jZScsXG4gICAgdGFnOiAnT3JiaXRhbCBEeW5hbWljcycsXG4gICAgdGl0bGU6ICdTdW4tdG8tRWNsaXBzZSBTd2luZ3MnLFxuICAgIGJvZHk6ICdFdmVyeSA5MCBtaW51dGVzIGluIExvdyBFYXJ0aCBPcmJpdCwgYXN0cm9uYXV0cyBwYXNzIGZyb20gYmxhemluZyBzdW5saWdodCBpbnRvIEVhcnRoXHUyMDE5cyBmcmVlemluZyBzaGFkb3cgKGVjbGlwc2UpLiBXYXRjaCB0aGUgT3JiaXRhbCBCYXIhIEJlZm9yZSBlY2xpcHNlIGhpdHMsIHJlbW92ZSBleHRyYSBDb29saW5nIExvb3BzIGFuZCBhZGQgTXlsYXIgc28gdGhlIHN1aXQgc3RheXMgd2FybSBuZWFyIDIxXHUwMEIwQy4nLFxuICAgIHJlYWxXb3JsZEZhY3Q6ICdPbiB0aGUgSW50ZXJuYXRpb25hbCBTcGFjZSBTdGF0aW9uLCBhc3Ryb25hdXRzIGV4cGVyaWVuY2UgMTYgc3VucmlzZXMgYW5kIDE2IHN1bnNldHMgZXZlcnkgc2luZ2xlIGRheS4nLFxuICB9LFxuICBtaWNyb21ldGVvcm9pZHM6IHtcbiAgICBpZDogJ21pY3JvbWV0ZW9yb2lkcycsXG4gICAgdGFnOiAnSW1wYWN0IEVuZ2luZWVyaW5nJyxcbiAgICB0aXRsZTogJ01pY3JvbWV0ZW9yb2lkcyAmIEtldmxhcicsXG4gICAgYm9keTogJ1RpbnkgZmxlY2tzIG9mIHNwYWNlIHJvY2sgYW5kIG9yYml0YWwgZGVicmlzIGNhbiB0cmF2ZWwgZmFzdGVyIHRoYW4gMjgsMDAwIGttL2hcdTIwMTR0ZW4gdGltZXMgZmFzdGVyIHRoYW4gYSByaWZsZSBidWxsZXQhIFN0YWNraW5nIE1pY3JvbWV0ZW9yb2lkIEtldmxhciBsYXllcnMgYWJzb3JicyBpbXBhY3QgZW5lcmd5IGFuZCBwcmV2ZW50cyBzdWl0IHB1bmN0dXJlcy4nLFxuICAgIHJlYWxXb3JsZEZhY3Q6ICdTcGFjZSBzdWl0cyBwYWlyIHdvdmVuIEtldmxhciB3aXRoIHJpcC1zdG9wIE9ydGhvLUZhYnJpYyBzbyBldmVuIGEgc2FuZC1ncmFpbiBpbXBhY3QgY2Fubm90IHRlYXIgdGhlIHByZXNzdXJpemVkIGlubmVyIGJsYWRkZXIuJyxcbiAgfSxcbiAgdGhlcm1hbF9leHBhbnNpb246IHtcbiAgICBpZDogJ3RoZXJtYWxfZXhwYW5zaW9uJyxcbiAgICB0YWc6ICdNYXRlcmlhbHMgU2NpZW5jZScsXG4gICAgdGl0bGU6ICdUaGVybWFsIEV4cGFuc2lvbiAmIFN1aXQgSm9pbnRzJyxcbiAgICBib2R5OiAnTWF0ZXJpYWxzIGV4cGFuZCB3aGVuIGhlYXRlZCBhbmQgc2hyaW5rIHdoZW4gZnJvemVuLiBEdXJpbmcgZXh0cmVtZSArMTUwXHUwMEIwQyB0byAtMTY1XHUwMEIwQyBzd2luZ3MsIHJpZ2lkIG1ldGFsIHJpbmdzIGFuZCBmYWJyaWMgam9pbnRzIGNhbiB3YXJwIG9yIGxlYWshIEluc3RhbGxpbmcgYW4gQWVyb2dlbCBKb2ludCBMaW5lciBjdXNoaW9ucyB0aGVzZSByYXBpZCBzaGlmdHMgYW5kIGtlZXBzIHN1aXQgcHJlc3N1cmUgc2VhbGVkLicsXG4gICAgcmVhbFdvcmxkRmFjdDogJ0Flcm9nZWwgaXMgb3ZlciA5NSUgdHJhcHBlZCBtaWNyb3Njb3BpYyBwb3JlcywgbWFraW5nIGl0IG9uZSBvZiB0aGUgbGlnaHRlc3Qgc29saWQgdGhlcm1hbCBpbnN1bGF0b3JzIGV2ZXIgaW52ZW50ZWQuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBNSVNTSU9OUzogTWlzc2lvbkNvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgY29kZTogJ0VWQS0wMScsXG4gICAgbmFtZTogJ0xFTyBUaGVybWFsIENhbGlicmF0aW9uJyxcbiAgICBzdWJ0aXRsZTogJ0d1aWRlZCB0dXRvcmlhbDogaG9sZCAyMVx1MDBCMEMgYWNyb3NzIHlvdXIgZmlyc3QgU3VuLXRvLUVjbGlwc2Ugb3JiaXQuJyxcbiAgICBwYXRjaE5hbWU6ICdMRU8gVGhlcm1hbCBTcGVjaWFsaXN0JyxcbiAgICB1bmxvY2tlZExheWVyczogWydteWxhcicsICdzdWJsaW1hdG9yJ10sXG4gICAgaW50cm9Db25jZXB0SWQ6ICd2YWN1dW1faGVhdCcsXG4gICAgaXNUdXRvcmlhbDogdHJ1ZSxcbiAgICB0aW1lbGluZTogW1xuICAgICAgeyBraW5kOiAnc3VuJywgZHVyYXRpb25TZWM6IDIyLCBleHRlcm5hbFRlbXBDOiAxMDUsIHN1bkludGVuc2l0eTogMC45NSwgbGFiZWw6ICdESVJFQ1QgU1VOJyB9LFxuICAgICAgeyBraW5kOiAnZWNsaXBzZScsIGR1cmF0aW9uU2VjOiAyMiwgZXh0ZXJuYWxUZW1wQzogLTEyMCwgc3VuSW50ZW5zaXR5OiAwLjAsIGxhYmVsOiAnRUFSVEggRUNMSVBTRScgfSxcbiAgICAgIHsga2luZDogJ3N1bicsIGR1cmF0aW9uU2VjOiAxNiwgZXh0ZXJuYWxUZW1wQzogMTAwLCBzdW5JbnRlbnNpdHk6IDAuOSwgbGFiZWw6ICdPUkJJVEFMIFNVTlJJU0UnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIGNvZGU6ICdFVkEtMDInLFxuICAgIG5hbWU6ICdIaWdoLVNvbGFyIEZsYXJlIEVWQScsXG4gICAgc3VidGl0bGU6ICdTdXJ2aXZlIGFuIGludGVuc2UgKzE0NVx1MDBCMEMgc29sYXIgc3VyZ2UgZm9sbG93ZWQgYnkgYSBkZWVwIHNoYWRvdyBwYXNzLicsXG4gICAgcGF0Y2hOYW1lOiAnU29sYXIgU2hpZWxkIEFyY2hpdGVjdCcsXG4gICAgdW5sb2NrZWRMYXllcnM6IFsnbXlsYXInLCAnc3VibGltYXRvcicsICdrZXZsYXInXSxcbiAgICBpbnRyb0NvbmNlcHRJZDogJ215bGFyX21saScsXG4gICAgdGltZWxpbmU6IFtcbiAgICAgIHsga2luZDogJ3N1bicsIGR1cmF0aW9uU2VjOiAxNCwgZXh0ZXJuYWxUZW1wQzogMTE1LCBzdW5JbnRlbnNpdHk6IDEuMCwgbGFiZWw6ICdESVJFQ1QgU1VOJyB9LFxuICAgICAgeyBraW5kOiAnZmxhcmUnLCBkdXJhdGlvblNlYzogMTgsIGV4dGVybmFsVGVtcEM6IDE0NSwgc3VuSW50ZW5zaXR5OiAxLjM4LCBsYWJlbDogJ1NPTEFSIEZMQVJFJyB9LFxuICAgICAgeyBraW5kOiAnZWNsaXBzZScsIGR1cmF0aW9uU2VjOiAyMCwgZXh0ZXJuYWxUZW1wQzogLTEzNSwgc3VuSW50ZW5zaXR5OiAwLjAsIGxhYmVsOiAnREVFUCBFQ0xJUFNFJyB9LFxuICAgICAgeyBraW5kOiAnc3VuJywgZHVyYXRpb25TZWM6IDEzLCBleHRlcm5hbFRlbXBDOiAxMTAsIHN1bkludGVuc2l0eTogMC45OCwgbGFiZWw6ICdTVU5SSVNFIEVYSVQnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIGNvZGU6ICdFVkEtMDMnLFxuICAgIG5hbWU6ICdPcmJpdGFsIERlYnJpcyBGaWVsZCcsXG4gICAgc3VidGl0bGU6ICdEZWZsZWN0IGhpZ2gtc3BlZWQgbWljcm9tZXRlb3JvaWRzIHdpdGggS2V2bGFyIHdoaWxlIGhvbGRpbmcgMjFcdTAwQjBDLicsXG4gICAgcGF0Y2hOYW1lOiAnQmFsbGlzdGljIEd1YXJkIEVuZ2luZWVyJyxcbiAgICB1bmxvY2tlZExheWVyczogWydteWxhcicsICdzdWJsaW1hdG9yJywgJ2tldmxhciddLFxuICAgIGludHJvQ29uY2VwdElkOiAnbWljcm9tZXRlb3JvaWRzJyxcbiAgICB0aW1lbGluZTogW1xuICAgICAgeyBraW5kOiAnc3VuJywgZHVyYXRpb25TZWM6IDE4LCBleHRlcm5hbFRlbXBDOiAxMjAsIHN1bkludGVuc2l0eTogMS4wNSwgZGVicmlzQ291bnQ6IDIsIGxhYmVsOiAnREVCUklTICsgU1VOJyB9LFxuICAgICAgeyBraW5kOiAnZWNsaXBzZScsIGR1cmF0aW9uU2VjOiAyMiwgZXh0ZXJuYWxUZW1wQzogLTE0NSwgc3VuSW50ZW5zaXR5OiAwLjAsIGRlYnJpc0NvdW50OiAyLCBsYWJlbDogJ0RFQlJJUyArIEVDTElQU0UnIH0sXG4gICAgICB7IGtpbmQ6ICdmbGFyZScsIGR1cmF0aW9uU2VjOiAxNiwgZXh0ZXJuYWxUZW1wQzogMTM4LCBzdW5JbnRlbnNpdHk6IDEuMjgsIGRlYnJpc0NvdW50OiAyLCBsYWJlbDogJ1NPTEFSICsgREVCUklTJyB9LFxuICAgICAgeyBraW5kOiAnZWNsaXBzZScsIGR1cmF0aW9uU2VjOiAxNCwgZXh0ZXJuYWxUZW1wQzogLTEzMCwgc3VuSW50ZW5zaXR5OiAwLjAsIGxhYmVsOiAnQ0xFQVIgU0hBRE9XJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICBjb2RlOiAnRVZBLTA0JyxcbiAgICBuYW1lOiAnRGVlcCBTcGFjZSBUZXJtaW5hdG9yJyxcbiAgICBzdWJ0aXRsZTogJ0V4dHJlbWUgcmFwaWQgc3dpbmdzIGNhdXNlIFRoZXJtYWwgRXhwYW5zaW9uIGpvaW50IHN0cmVzc1x1MjAxNHVzZSBBZXJvZ2VsIScsXG4gICAgcGF0Y2hOYW1lOiAnTWFzdGVyIFN1aXQgQXJjaGl0ZWN0JyxcbiAgICB1bmxvY2tlZExheWVyczogWydteWxhcicsICdzdWJsaW1hdG9yJywgJ2tldmxhcicsICdhZXJvZ2VsJ10sXG4gICAgaW50cm9Db25jZXB0SWQ6ICd0aGVybWFsX2V4cGFuc2lvbicsXG4gICAgaGFzVGhlcm1hbEV4cGFuc2lvbjogdHJ1ZSxcbiAgICB0aW1lbGluZTogW1xuICAgICAgeyBraW5kOiAnZmxhcmUnLCBkdXJhdGlvblNlYzogMTgsIGV4dGVybmFsVGVtcEM6IDE1MCwgc3VuSW50ZW5zaXR5OiAxLjQyLCBkZWJyaXNDb3VudDogMiwgbGFiZWw6ICdFWFRSRU1FIEZMQVJFJyB9LFxuICAgICAgeyBraW5kOiAnZWNsaXBzZScsIGR1cmF0aW9uU2VjOiAyMCwgZXh0ZXJuYWxUZW1wQzogLTE2NSwgc3VuSW50ZW5zaXR5OiAwLjAsIGRlYnJpc0NvdW50OiAyLCBsYWJlbDogJ0RFRVAgU0hBRE9XJyB9LFxuICAgICAgeyBraW5kOiAnZmxhcmUnLCBkdXJhdGlvblNlYzogMTgsIGV4dGVybmFsVGVtcEM6IDE0OCwgc3VuSW50ZW5zaXR5OiAxLjM4LCBkZWJyaXNDb3VudDogMiwgbGFiZWw6ICdUSEVSTUFMIFNIT0NLJyB9LFxuICAgICAgeyBraW5kOiAnZWNsaXBzZScsIGR1cmF0aW9uU2VjOiAxOSwgZXh0ZXJuYWxUZW1wQzogLTE2MCwgc3VuSW50ZW5zaXR5OiAwLjAsIGRlYnJpc0NvdW50OiAxLCBsYWJlbDogJ0ZJTkFMIEVDTElQU0UnIH0sXG4gICAgXSxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICB1bmxvY2tlZE1pc3Npb25JZHM6IFsxXSxcbiAgZWFybmVkUGF0Y2hJZHM6IFtdLFxuICBiZXN0U2NvcmVzOiB7fSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgdHV0b3JpYWxEb25lOiBmYWxzZSxcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRNaXNzaW9uKGlkOiBudW1iZXIpOiBNaXNzaW9uQ29uZmlnIHtcbiAgcmV0dXJuIE1JU1NJT05TLmZpbmQoKG0pID0+IG0uaWQgPT09IGlkKSA/PyBNSVNTSU9OU1swXTtcbn1cbiIsICJpbXBvcnQge1xuICBnZXRNaXNzaW9uLFxuICBNQVhfU1VJVF9MQVlFUlMsXG4gIFNBRkVfTUFYX0MsXG4gIFNBRkVfTUlOX0MsXG4gIFRBUkdFVF9NQVhfQyxcbiAgVEFSR0VUX01JTl9DLFxuICBUQVJHRVRfVEVNUF9DLFxufSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgRGVicmlzRXZlbnQsIExheWVySWQsIE1pc3Npb25Db25maWcsIFNpbVN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltQ2FsbGJhY2tzIHtcbiAgb25EZWJyaXNJbXBhY3Q/OiAoYmxvY2tlZDogYm9vbGVhbiwgZGFtYWdlOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uQ29uY2VwdFRyaWdnZXI/OiAoY29uY2VwdElkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uVGhlcm1hbFdhcm4/OiAoKSA9PiB2b2lkO1xuICBvbk1pc3Npb25FbmQ/OiAodmljdG9yeTogYm9vbGVhbikgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIFRoZXJtYWxTaW0ge1xuICBzdGF0ZTogU2ltU3RhdGU7XG4gIG1pc3Npb246IE1pc3Npb25Db25maWc7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBTaW1DYWxsYmFja3M7XG4gIHByaXZhdGUgcHJldkV4dGVybmFsVGVtcEMgPSAxMDA7XG4gIHByaXZhdGUgdHJpZ2dlcmVkRWNsaXBzZVRpcCA9IGZhbHNlO1xuICBwcml2YXRlIHRyaWdnZXJlZEV4cGFuc2lvblRpcCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogU2ltQ2FsbGJhY2tzID0ge30pIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLm1pc3Npb24gPSBnZXRNaXNzaW9uKDEpO1xuICAgIHRoaXMuc3RhdGUgPSB0aGlzLmNyZWF0ZUluaXRpYWxTdGF0ZSh0aGlzLm1pc3Npb24sICd0aXRsZScpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVJbml0aWFsU3RhdGUobWlzc2lvbjogTWlzc2lvbkNvbmZpZywgc2NyZWVuOiBTaW1TdGF0ZVsnc2NyZWVuJ10pOiBTaW1TdGF0ZSB7XG4gICAgY29uc3QgdG90YWxEdXJhdGlvblNlYyA9IG1pc3Npb24udGltZWxpbmUucmVkdWNlKChhY2MsIHNlZykgPT4gYWNjICsgc2VnLmR1cmF0aW9uU2VjLCAwKTtcbiAgICBjb25zdCBkZWJyaXNRdWV1ZSA9IHRoaXMuYnVpbGREZWJyaXNRdWV1ZShtaXNzaW9uKTtcbiAgICBjb25zdCBmaXJzdFNlZyA9IG1pc3Npb24udGltZWxpbmVbMF07XG4gICAgdGhpcy5wcmV2RXh0ZXJuYWxUZW1wQyA9IGZpcnN0U2VnLmV4dGVybmFsVGVtcEM7XG4gICAgdGhpcy50cmlnZ2VyZWRFY2xpcHNlVGlwID0gZmFsc2U7XG4gICAgdGhpcy50cmlnZ2VyZWRFeHBhbnNpb25UaXAgPSBmYWxzZTtcblxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW4sXG4gICAgICBtaXNzaW9uSWQ6IG1pc3Npb24uaWQsXG4gICAgICBlbGFwc2VkU2VjOiAwLFxuICAgICAgdG90YWxEdXJhdGlvblNlYyxcbiAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgaW50ZXJuYWxUZW1wQzogVEFSR0VUX1RFTVBfQyxcbiAgICAgIGV4dGVybmFsVGVtcEM6IGZpcnN0U2VnLmV4dGVybmFsVGVtcEMsXG4gICAgICBzdW5JbnRlbnNpdHk6IGZpcnN0U2VnLnN1bkludGVuc2l0eSxcbiAgICAgIHBoYXNlS2luZDogZmlyc3RTZWcua2luZCxcbiAgICAgIHBoYXNlTGFiZWw6IGZpcnN0U2VnLmxhYmVsLFxuICAgICAgbGF5ZXJzOiBbXSxcbiAgICAgIG1heExheWVyczogTUFYX1NVSVRfTEFZRVJTLFxuICAgICAgYm9keUhlYXRXOiAxMjAsXG4gICAgICBzb2xhckhlYXRXOiAwLFxuICAgICAgcmFkaWF0aXZlTG9zc1c6IDAsXG4gICAgICBjb29saW5nVzogMCxcbiAgICAgIG5ldEhlYXRXOiAwLFxuICAgICAgdGhlcm1hbFN0YWJpbGl0eTogMTAwLFxuICAgICAgc3VpdEludGVncml0eTogMTAwLFxuICAgICAgdGFyZ2V0SG9sZFNlYzogMCxcbiAgICAgIHNjb3JlOiAwLFxuICAgICAgdGltZVNjYWxlOiAxLFxuICAgICAgdHV0b3JpYWxTdGVwOiBtaXNzaW9uLmlzVHV0b3JpYWwgPyAwIDogLTEsXG4gICAgICBkZWJyaXNRdWV1ZSxcbiAgICAgIGxhc3RJbXBhY3RBdDogLTEwLFxuICAgICAgbGFzdEltcGFjdEJsb2NrZWQ6IHRydWUsXG4gICAgICBleHBhbnNpb25TdHJlc3NBY3RpdmU6IGZhbHNlLFxuICAgICAgZmFpbFJlYXNvbjogJycsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGREZWJyaXNRdWV1ZShtaXNzaW9uOiBNaXNzaW9uQ29uZmlnKTogRGVicmlzRXZlbnRbXSB7XG4gICAgY29uc3QgZXZlbnRzOiBEZWJyaXNFdmVudFtdID0gW107XG4gICAgbGV0IHRDdXJzb3IgPSAwO1xuICAgIGxldCBpZCA9IDE7XG4gICAgZm9yIChjb25zdCBzZWcgb2YgbWlzc2lvbi50aW1lbGluZSkge1xuICAgICAgY29uc3QgY291bnQgPSBzZWcuZGVicmlzQ291bnQgPz8gMDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgICBjb25zdCBmcmFjID0gKGkgKyAxKSAvIChjb3VudCArIDEpO1xuICAgICAgICBldmVudHMucHVzaCh7XG4gICAgICAgICAgaWQ6IGlkKyssXG4gICAgICAgICAgdGltZVNlYzogdEN1cnNvciArIHNlZy5kdXJhdGlvblNlYyAqIGZyYWMsXG4gICAgICAgICAgcmVzb2x2ZWQ6IGZhbHNlLFxuICAgICAgICAgIGJsb2NrZWQ6IGZhbHNlLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIHRDdXJzb3IgKz0gc2VnLmR1cmF0aW9uU2VjO1xuICAgIH1cbiAgICByZXR1cm4gZXZlbnRzO1xuICB9XG5cbiAgbG9hZE1pc3Npb24obWlzc2lvbklkOiBudW1iZXIsIHN0YXJ0SW1tZWRpYXRlbHkgPSB0cnVlKTogdm9pZCB7XG4gICAgdGhpcy5taXNzaW9uID0gZ2V0TWlzc2lvbihtaXNzaW9uSWQpO1xuICAgIHRoaXMuc3RhdGUgPSB0aGlzLmNyZWF0ZUluaXRpYWxTdGF0ZSh0aGlzLm1pc3Npb24sIHN0YXJ0SW1tZWRpYXRlbHkgPyAncGxheWluZycgOiAndGl0bGUnKTtcbiAgICB0aGlzLnJlY29tcHV0ZUhlYXRGbHV4KCk7XG4gIH1cblxuICBhZGRMYXllcihsYXllcklkOiBMYXllcklkKTogYm9vbGVhbiB7XG4gICAgaWYgKCF0aGlzLm1pc3Npb24udW5sb2NrZWRMYXllcnMuaW5jbHVkZXMobGF5ZXJJZCkpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5zdGF0ZS5sYXllcnMubGVuZ3RoID49IHRoaXMuc3RhdGUubWF4TGF5ZXJzKSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5zdGF0ZS5sYXllcnMucHVzaChsYXllcklkKTtcbiAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsUHJvZ3Jlc3MoKTtcbiAgICB0aGlzLnJlY29tcHV0ZUhlYXRGbHV4KCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICByZW1vdmVMYXllcihpbmRleDogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKGluZGV4IDwgMCB8fCBpbmRleCA+PSB0aGlzLnN0YXRlLmxheWVycy5sZW5ndGgpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLnN0YXRlLmxheWVycy5zcGxpY2UoaW5kZXgsIDEpO1xuICAgIHRoaXMudXBkYXRlVHV0b3JpYWxQcm9ncmVzcygpO1xuICAgIHRoaXMucmVjb21wdXRlSGVhdEZsdXgoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHNldFRpbWVTY2FsZShzY2FsZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS50aW1lU2NhbGUgPSBzY2FsZSA9PT0gMiA/IDIgOiAxO1xuICB9XG5cbiAgcGF1c2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BhdXNlZCc7XG4gICAgfVxuICB9XG5cbiAgcmVzdW1lKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BhdXNlZCcpIHtcbiAgICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVHV0b3JpYWxQcm9ncmVzcygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubWlzc2lvbi5pc1R1dG9yaWFsIHx8IHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwIDwgMCkgcmV0dXJuO1xuICAgIGNvbnN0IGhhc015bGFyID0gdGhpcy5zdGF0ZS5sYXllcnMuaW5jbHVkZXMoJ215bGFyJyk7XG4gICAgY29uc3QgaGFzU3ViID0gdGhpcy5zdGF0ZS5sYXllcnMuaW5jbHVkZXMoJ3N1YmxpbWF0b3InKTtcbiAgICBpZiAodGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPT09IDAgJiYgaGFzTXlsYXIpIHtcbiAgICAgIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID0gMTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID09PSAxICYmIGhhc015bGFyICYmIGhhc1N1Yikge1xuICAgICAgdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPSAyO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2FtcGxlRW52aXJvbm1lbnQoZWxhcHNlZDogbnVtYmVyKToge1xuICAgIGV4dGVybmFsVGVtcEM6IG51bWJlcjtcbiAgICBzdW5JbnRlbnNpdHk6IG51bWJlcjtcbiAgICBraW5kOiBTaW1TdGF0ZVsncGhhc2VLaW5kJ107XG4gICAgbGFiZWw6IHN0cmluZztcbiAgfSB7XG4gICAgbGV0IGN1cnNvciA9IDA7XG4gICAgY29uc3Qgc2VncyA9IHRoaXMubWlzc2lvbi50aW1lbGluZTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNlZ3MubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHNlZyA9IHNlZ3NbaV07XG4gICAgICBjb25zdCBzZWdFbmQgPSBjdXJzb3IgKyBzZWcuZHVyYXRpb25TZWM7XG4gICAgICBpZiAoZWxhcHNlZCA8PSBzZWdFbmQgfHwgaSA9PT0gc2Vncy5sZW5ndGggLSAxKSB7XG4gICAgICAgIGNvbnN0IGxvY2FsVCA9IE1hdGgubWF4KDAsIGVsYXBzZWQgLSBjdXJzb3IpO1xuICAgICAgICAvLyBTbW9vdGggMy1zZWNvbmQgcmFtcCBhdCBzZWdtZW50IHN0YXJ0IGZyb20gcHJldmlvdXMgc2VnbWVudFxuICAgICAgICBpZiAoaSA+IDAgJiYgbG9jYWxUIDwgMy4wKSB7XG4gICAgICAgICAgY29uc3QgcHJldiA9IHNlZ3NbaSAtIDFdO1xuICAgICAgICAgIGNvbnN0IGFscGhhID0gbG9jYWxUIC8gMy4wO1xuICAgICAgICAgIGNvbnN0IGVhc2UgPSBhbHBoYSAqIGFscGhhICogKDMgLSAyICogYWxwaGEpO1xuICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBleHRlcm5hbFRlbXBDOiBwcmV2LmV4dGVybmFsVGVtcEMgKyAoc2VnLmV4dGVybmFsVGVtcEMgLSBwcmV2LmV4dGVybmFsVGVtcEMpICogZWFzZSxcbiAgICAgICAgICAgIHN1bkludGVuc2l0eTogcHJldi5zdW5JbnRlbnNpdHkgKyAoc2VnLnN1bkludGVuc2l0eSAtIHByZXYuc3VuSW50ZW5zaXR5KSAqIGVhc2UsXG4gICAgICAgICAgICBraW5kOiBzZWcua2luZCxcbiAgICAgICAgICAgIGxhYmVsOiBzZWcubGFiZWwsXG4gICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIGV4dGVybmFsVGVtcEM6IHNlZy5leHRlcm5hbFRlbXBDLFxuICAgICAgICAgIHN1bkludGVuc2l0eTogc2VnLnN1bkludGVuc2l0eSxcbiAgICAgICAgICBraW5kOiBzZWcua2luZCxcbiAgICAgICAgICBsYWJlbDogc2VnLmxhYmVsLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgY3Vyc29yID0gc2VnRW5kO1xuICAgIH1cbiAgICBjb25zdCBsYXN0ID0gc2Vnc1tzZWdzLmxlbmd0aCAtIDFdO1xuICAgIHJldHVybiB7XG4gICAgICBleHRlcm5hbFRlbXBDOiBsYXN0LmV4dGVybmFsVGVtcEMsXG4gICAgICBzdW5JbnRlbnNpdHk6IGxhc3Quc3VuSW50ZW5zaXR5LFxuICAgICAga2luZDogbGFzdC5raW5kLFxuICAgICAgbGFiZWw6IGxhc3QubGFiZWwsXG4gICAgfTtcbiAgfVxuXG4gIHJlY29tcHV0ZUhlYXRGbHV4KCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGNvbnN0IG15bGFyQ291bnQgPSBzLmxheWVycy5maWx0ZXIoKGwpID0+IGwgPT09ICdteWxhcicpLmxlbmd0aDtcbiAgICBjb25zdCBrZXZsYXJDb3VudCA9IHMubGF5ZXJzLmZpbHRlcigobCkgPT4gbCA9PT0gJ2tldmxhcicpLmxlbmd0aDtcbiAgICBjb25zdCBzdWJDb3VudCA9IHMubGF5ZXJzLmZpbHRlcigobCkgPT4gbCA9PT0gJ3N1YmxpbWF0b3InKS5sZW5ndGg7XG4gICAgY29uc3QgYWVyb0NvdW50ID0gcy5sYXllcnMuZmlsdGVyKChsKSA9PiBsID09PSAnYWVyb2dlbCcpLmxlbmd0aDtcblxuICAgIGNvbnN0IGJvZHlIZWF0VyA9IDEyMDtcbiAgICBjb25zdCBzb2xhckhlYXRXID1cbiAgICAgIDI0MCAqIHMuc3VuSW50ZW5zaXR5ICogTWF0aC5wb3coMC4zNCwgbXlsYXJDb3VudCkgKiBNYXRoLnBvdygwLjg0LCBrZXZsYXJDb3VudCk7XG5cbiAgICBjb25zdCB0ZW1wRGlmZiA9IE1hdGgubWF4KDAsIHMuaW50ZXJuYWxUZW1wQyAtIHMuZXh0ZXJuYWxUZW1wQyk7XG4gICAgY29uc3QgcmFkaWF0aXZlTG9zc1cgPVxuICAgICAgKHRlbXBEaWZmIC8gMTYwKSAqXG4gICAgICAyNjAgKlxuICAgICAgTWF0aC5wb3coMC40NSwgbXlsYXJDb3VudCkgKlxuICAgICAgTWF0aC5wb3coMC44Miwga2V2bGFyQ291bnQpICpcbiAgICAgIE1hdGgucG93KDAuNzIsIGFlcm9Db3VudCk7XG5cbiAgICBjb25zdCBjb29saW5nVyA9IHN1YkNvdW50ICogMTM1O1xuXG4gICAgcy5ib2R5SGVhdFcgPSBib2R5SGVhdFc7XG4gICAgcy5zb2xhckhlYXRXID0gTWF0aC5yb3VuZChzb2xhckhlYXRXKTtcbiAgICBzLnJhZGlhdGl2ZUxvc3NXID0gTWF0aC5yb3VuZChyYWRpYXRpdmVMb3NzVyk7XG4gICAgcy5jb29saW5nVyA9IE1hdGgucm91bmQoY29vbGluZ1cpO1xuICAgIHMubmV0SGVhdFcgPSBNYXRoLnJvdW5kKGJvZHlIZWF0VyArIHNvbGFySGVhdFcgLSByYWRpYXRpdmVMb3NzVyAtIGNvb2xpbmdXKTtcbiAgfVxuXG4gIHN0ZXAocmF3RHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGlmIChzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBjb25zdCBkdCA9IE1hdGgubWluKHJhd0R0LCAwLjEpICogcy50aW1lU2NhbGU7XG4gICAgcy5lbGFwc2VkU2VjID0gTWF0aC5taW4ocy50b3RhbER1cmF0aW9uU2VjLCBzLmVsYXBzZWRTZWMgKyBkdCk7XG4gICAgcy5wcm9ncmVzcyA9IHMudG90YWxEdXJhdGlvblNlYyA+IDAgPyBzLmVsYXBzZWRTZWMgLyBzLnRvdGFsRHVyYXRpb25TZWMgOiAxO1xuXG4gICAgY29uc3QgZW52ID0gdGhpcy5zYW1wbGVFbnZpcm9ubWVudChzLmVsYXBzZWRTZWMpO1xuICAgIGNvbnN0IHRlbXBSYXRlID0gTWF0aC5hYnMoZW52LmV4dGVybmFsVGVtcEMgLSB0aGlzLnByZXZFeHRlcm5hbFRlbXBDKSAvIE1hdGgubWF4KGR0LCAwLjAwMSk7XG4gICAgdGhpcy5wcmV2RXh0ZXJuYWxUZW1wQyA9IGVudi5leHRlcm5hbFRlbXBDO1xuXG4gICAgcy5leHRlcm5hbFRlbXBDID0gZW52LmV4dGVybmFsVGVtcEM7XG4gICAgcy5zdW5JbnRlbnNpdHkgPSBlbnYuc3VuSW50ZW5zaXR5O1xuICAgIHMucGhhc2VLaW5kID0gZW52LmtpbmQ7XG4gICAgcy5waGFzZUxhYmVsID0gZW52LmxhYmVsO1xuXG4gICAgLy8gQ29udGV4dHVhbCBlY2xpcHNlIHRpcCBvbiBmaXJzdCBlY2xpcHNlIGVudHJ5XG4gICAgaWYgKHMucGhhc2VLaW5kID09PSAnZWNsaXBzZScgJiYgIXRoaXMudHJpZ2dlcmVkRWNsaXBzZVRpcCkge1xuICAgICAgdGhpcy50cmlnZ2VyZWRFY2xpcHNlVGlwID0gdHJ1ZTtcbiAgICAgIGlmICh0aGlzLm1pc3Npb24uaXNUdXRvcmlhbCAmJiBzLnR1dG9yaWFsU3RlcCA+PSAwKSB7XG4gICAgICAgIHMudHV0b3JpYWxTdGVwID0gMztcbiAgICAgIH1cbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29uY2VwdFRyaWdnZXI/LignZWNsaXBzZV9iYWxhbmNlJyk7XG4gICAgfVxuXG4gICAgdGhpcy5yZWNvbXB1dGVIZWF0Rmx1eCgpO1xuXG4gICAgLy8gVXBkYXRlIGludGVybmFsIHN1aXQgdGVtcGVyYXR1cmVcbiAgICBjb25zdCB0aGVybWFsTWFzcyA9IDY4O1xuICAgIHMuaW50ZXJuYWxUZW1wQyA9IE1hdGgubWF4KC00MCwgTWF0aC5taW4oNzUsIHMuaW50ZXJuYWxUZW1wQyArIChzLm5ldEhlYXRXIC8gdGhlcm1hbE1hc3MpICogZHQpKTtcblxuICAgIC8vIENoZWNrIHRhcmdldCB6b25lICYgdGhlcm1hbCBzdGFiaWxpdHlcbiAgICBjb25zdCBpblRhcmdldCA9IHMuaW50ZXJuYWxUZW1wQyA+PSBUQVJHRVRfTUlOX0MgJiYgcy5pbnRlcm5hbFRlbXBDIDw9IFRBUkdFVF9NQVhfQztcbiAgICBjb25zdCBvdXRPZlNhZmUgPSBzLmludGVybmFsVGVtcEMgPCBTQUZFX01JTl9DIHx8IHMuaW50ZXJuYWxUZW1wQyA+IFNBRkVfTUFYX0M7XG5cbiAgICBpZiAoaW5UYXJnZXQpIHtcbiAgICAgIHMudGFyZ2V0SG9sZFNlYyArPSBkdDtcbiAgICAgIHMudGhlcm1hbFN0YWJpbGl0eSA9IE1hdGgubWluKDEwMCwgcy50aGVybWFsU3RhYmlsaXR5ICsgNC41ICogZHQpO1xuICAgICAgcy5zY29yZSArPSBNYXRoLnJvdW5kKDI4ICogZHQgKiAxMCkgLyAxMDtcbiAgICB9IGVsc2UgaWYgKG91dE9mU2FmZSkge1xuICAgICAgY29uc3Qgc2V2ZXJpdHkgPVxuICAgICAgICBzLmludGVybmFsVGVtcEMgPiBTQUZFX01BWF9DXG4gICAgICAgICAgPyBzLmludGVybmFsVGVtcEMgLSBTQUZFX01BWF9DXG4gICAgICAgICAgOiBTQUZFX01JTl9DIC0gcy5pbnRlcm5hbFRlbXBDO1xuICAgICAgcy50aGVybWFsU3RhYmlsaXR5ID0gTWF0aC5tYXgoMCwgcy50aGVybWFsU3RhYmlsaXR5IC0gKDYuNSArIHNldmVyaXR5ICogMC43NSkgKiBkdCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblRoZXJtYWxXYXJuPy4oKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTWlsZCBkcmlmdCBvdXRzaWRlIDE4LTI0XHUwMEIwQyBidXQgc3RpbGwgaW5zaWRlIDEwLTM0XHUwMEIwQyBzYWZlIGVudmVsb3BlXG4gICAgICBzLnNjb3JlICs9IE1hdGgucm91bmQoOCAqIGR0ICogMTApIC8gMTA7XG4gICAgfVxuXG4gICAgLy8gVGhlcm1hbCBleHBhbnNpb24gam9pbnQgc3RyZXNzIG9uIGV4dHJlbWUgcmFwaWQgc3dpbmdzIChNaXNzaW9uIDQpXG4gICAgY29uc3QgYWVyb0NvdW50ID0gcy5sYXllcnMuZmlsdGVyKChsKSA9PiBsID09PSAnYWVyb2dlbCcpLmxlbmd0aDtcbiAgICBpZiAodGhpcy5taXNzaW9uLmhhc1RoZXJtYWxFeHBhbnNpb24gJiYgdGVtcFJhdGUgPiAyOCAmJiBhZXJvQ291bnQgPT09IDApIHtcbiAgICAgIHMuZXhwYW5zaW9uU3RyZXNzQWN0aXZlID0gdHJ1ZTtcbiAgICAgIHMuc3VpdEludGVncml0eSA9IE1hdGgubWF4KDAsIHMuc3VpdEludGVncml0eSAtIDUuMiAqIGR0KTtcbiAgICAgIGlmICghdGhpcy50cmlnZ2VyZWRFeHBhbnNpb25UaXApIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyZWRFeHBhbnNpb25UaXAgPSB0cnVlO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbmNlcHRUcmlnZ2VyPy4oJ3RoZXJtYWxfZXhwYW5zaW9uJyk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHMuZXhwYW5zaW9uU3RyZXNzQWN0aXZlID0gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gUmVzb2x2ZSBzY2hlZHVsZWQgbWljcm9tZXRlb3JvaWQgaW1wYWN0c1xuICAgIGNvbnN0IGtldmxhckNvdW50ID0gcy5sYXllcnMuZmlsdGVyKChsKSA9PiBsID09PSAna2V2bGFyJykubGVuZ3RoO1xuICAgIGZvciAoY29uc3QgZXYgb2Ygcy5kZWJyaXNRdWV1ZSkge1xuICAgICAgaWYgKCFldi5yZXNvbHZlZCAmJiBzLmVsYXBzZWRTZWMgPj0gZXYudGltZVNlYykge1xuICAgICAgICBldi5yZXNvbHZlZCA9IHRydWU7XG4gICAgICAgIGNvbnN0IGRhbWFnZSA9IGtldmxhckNvdW50ID49IDIgPyAwIDoga2V2bGFyQ291bnQgPT09IDEgPyA1IDogMjY7XG4gICAgICAgIGV2LmJsb2NrZWQgPSBrZXZsYXJDb3VudCA+PSAxO1xuICAgICAgICBzLnN1aXRJbnRlZ3JpdHkgPSBNYXRoLm1heCgwLCBzLnN1aXRJbnRlZ3JpdHkgLSBkYW1hZ2UpO1xuICAgICAgICBzLmxhc3RJbXBhY3RBdCA9IHMuZWxhcHNlZFNlYztcbiAgICAgICAgcy5sYXN0SW1wYWN0QmxvY2tlZCA9IGV2LmJsb2NrZWQ7XG4gICAgICAgIGlmIChldi5ibG9ja2VkKSB7XG4gICAgICAgICAgcy5zY29yZSArPSA2NTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkRlYnJpc0ltcGFjdD8uKGV2LmJsb2NrZWQsIGRhbWFnZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgZmFpbHVyZVxuICAgIGlmIChzLnRoZXJtYWxTdGFiaWxpdHkgPD0gMCkge1xuICAgICAgcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgcy5mYWlsUmVhc29uID1cbiAgICAgICAgcy5pbnRlcm5hbFRlbXBDID4gVEFSR0VUX1RFTVBfQ1xuICAgICAgICAgID8gJ1N1aXQgT3ZlcmhlYXRlZCEgU3RhY2sgUmVmbGVjdGl2ZSBNeWxhciBhbmQgV2F0ZXItU3VibGltYXRvcnMgdG8gZHVtcCBleGNlc3MgaGVhdC4nXG4gICAgICAgICAgOiAnU3VpdCBGcm96ZSEgUmVtb3ZlIGV4dHJhIENvb2xpbmcgTG9vcHMgaW4gRWNsaXBzZSBhbmQgYWRkIE15bGFyIHRvIHRyYXAgYm9keSBoZWF0Lic7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbk1pc3Npb25FbmQ/LihmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChzLnN1aXRJbnRlZ3JpdHkgPD0gMCkge1xuICAgICAgcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgcy5mYWlsUmVhc29uID0gdGhpcy5taXNzaW9uLmhhc1RoZXJtYWxFeHBhbnNpb25cbiAgICAgICAgPyAnU3VpdCBQcmVzc3VyZSBTZWFsIEJyZWFjaGVkISBVc2UgS2V2bGFyIGZvciBkZWJyaXMgYW5kIEFlcm9nZWwgZm9yIGpvaW50IHRoZXJtYWwgZXhwYW5zaW9uLidcbiAgICAgICAgOiAnU3VpdCBQdW5jdHVyZWQgYnkgTWljcm9tZXRlb3JvaWRzISBLZWVwIGF0IGxlYXN0IG9uZSBLZXZsYXIgbGF5ZXIgaW5zdGFsbGVkIGR1cmluZyBkZWJyaXMgd2F2ZXMuJztcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTWlzc2lvbkVuZD8uKGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBtaXNzaW9uIGNvbXBsZXRpb25cbiAgICBpZiAocy5lbGFwc2VkU2VjID49IHMudG90YWxEdXJhdGlvblNlYykge1xuICAgICAgcy5zY3JlZW4gPSAndmljdG9yeSc7XG4gICAgICBjb25zdCBib251cyA9IE1hdGgucm91bmQocy5zdWl0SW50ZWdyaXR5ICogMiArIHMudGhlcm1hbFN0YWJpbGl0eSAqIDIpO1xuICAgICAgcy5zY29yZSA9IE1hdGgucm91bmQocy5zY29yZSArIGJvbnVzKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTWlzc2lvbkVuZD8uKHRydWUpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBERUZBVUxUX1NBVkUsIE1JU1NJT05TIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7IFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ29yYml0X3N1aXRfc2F2ZV92MSc7XG5cbmV4cG9ydCBjbGFzcyBHYW1lU3RvcmFnZSB7XG4gIGRhdGE6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIHByaXZhdGUgdW5zdWJBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgYXN5bmMgaHlkcmF0ZSgpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgICBjb25zdCB2YWxpZElkcyA9IG5ldyBTZXQoTUlTU0lPTlMubWFwKChtKSA9PiBtLmlkKSk7XG4gICAgY29uc3QgdW5sb2NrZWQgPSBBcnJheS5pc0FycmF5KHJhdy51bmxvY2tlZE1pc3Npb25JZHMpXG4gICAgICA/IHJhdy51bmxvY2tlZE1pc3Npb25JZHMuZmlsdGVyKChpZCkgPT4gdmFsaWRJZHMuaGFzKGlkKSlcbiAgICAgIDogWzFdO1xuICAgIGlmICghdW5sb2NrZWQuaW5jbHVkZXMoMSkpIHVubG9ja2VkLnVuc2hpZnQoMSk7XG5cbiAgICBjb25zdCBwYXRjaGVzID0gQXJyYXkuaXNBcnJheShyYXcuZWFybmVkUGF0Y2hJZHMpXG4gICAgICA/IHJhdy5lYXJuZWRQYXRjaElkcy5maWx0ZXIoKGlkKSA9PiB2YWxpZElkcy5oYXMoaWQpKVxuICAgICAgOiBbXTtcblxuICAgIGNvbnN0IGJlc3RTY29yZXM6IFJlY29yZDxudW1iZXIsIG51bWJlcj4gPSB7fTtcbiAgICBpZiAocmF3LmJlc3RTY29yZXMgJiYgdHlwZW9mIHJhdy5iZXN0U2NvcmVzID09PSAnb2JqZWN0Jykge1xuICAgICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMocmF3LmJlc3RTY29yZXMpKSB7XG4gICAgICAgIGNvbnN0IG51bUsgPSBOdW1iZXIoayk7XG4gICAgICAgIGlmICh2YWxpZElkcy5oYXMobnVtSykgJiYgTnVtYmVyLmlzRmluaXRlKHYpKSB7XG4gICAgICAgICAgYmVzdFNjb3Jlc1tudW1LXSA9IE1hdGgubWF4KDAsIE1hdGgucm91bmQodiBhcyBudW1iZXIpKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZGF0YSA9IHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICB1bmxvY2tlZE1pc3Npb25JZHM6IHVubG9ja2VkLFxuICAgICAgZWFybmVkUGF0Y2hJZHM6IHBhdGNoZXMsXG4gICAgICBiZXN0U2NvcmVzLFxuICAgICAgc2VlbkNvbmNlcHRzOiBBcnJheS5pc0FycmF5KHJhdy5zZWVuQ29uY2VwdHMpXG4gICAgICAgID8gcmF3LnNlZW5Db25jZXB0cy5maWx0ZXIoKGMpOiBjIGlzIHN0cmluZyA9PiB0eXBlb2YgYyA9PT0gJ3N0cmluZycpXG4gICAgICAgIDogW10sXG4gICAgICB0dXRvcmlhbERvbmU6IEJvb2xlYW4ocmF3LnR1dG9yaWFsRG9uZSksXG4gICAgfTtcblxuICAgIHRoaXMudW5zdWJBdXRvU2F2ZT8uKCk7XG4gICAgdGhpcy51bnN1YkF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiB0aGlzLmRhdGEsIHtcbiAgICAgIGtleTogU0FWRV9LRVksXG4gICAgICBpbnRlcnZhbE1zOiAxMjAwMCxcbiAgICB9KTtcbiAgICByZXR1cm4gdGhpcy5kYXRhO1xuICB9XG5cbiAgYXN5bmMgcGVyc2lzdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuZGF0YSk7XG4gIH1cblxuICBtYXJrQ29uY2VwdFNlZW4oY29uY2VwdElkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5kYXRhLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhjb25jZXB0SWQpKSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5kYXRhLnNlZW5Db25jZXB0cy5wdXNoKGNvbmNlcHRJZCk7XG4gICAgdm9pZCB0aGlzLnBlcnNpc3QoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHJlY29yZE1pc3Npb25XaW4obWlzc2lvbklkOiBudW1iZXIsIHNjb3JlOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZGF0YS5lYXJuZWRQYXRjaElkcy5pbmNsdWRlcyhtaXNzaW9uSWQpKSB7XG4gICAgICB0aGlzLmRhdGEuZWFybmVkUGF0Y2hJZHMucHVzaChtaXNzaW9uSWQpO1xuICAgIH1cbiAgICBjb25zdCBuZXh0SWQgPSBtaXNzaW9uSWQgKyAxO1xuICAgIGlmIChNSVNTSU9OUy5zb21lKChtKSA9PiBtLmlkID09PSBuZXh0SWQpICYmICF0aGlzLmRhdGEudW5sb2NrZWRNaXNzaW9uSWRzLmluY2x1ZGVzKG5leHRJZCkpIHtcbiAgICAgIHRoaXMuZGF0YS51bmxvY2tlZE1pc3Npb25JZHMucHVzaChuZXh0SWQpO1xuICAgIH1cbiAgICBpZiAobWlzc2lvbklkID09PSAxKSB7XG4gICAgICB0aGlzLmRhdGEudHV0b3JpYWxEb25lID0gdHJ1ZTtcbiAgICB9XG4gICAgY29uc3QgcHJldiA9IHRoaXMuZGF0YS5iZXN0U2NvcmVzW21pc3Npb25JZF0gPz8gMDtcbiAgICBpZiAoc2NvcmUgPiBwcmV2KSB7XG4gICAgICB0aGlzLmRhdGEuYmVzdFNjb3Jlc1ttaXNzaW9uSWRdID0gTWF0aC5yb3VuZChzY29yZSk7XG4gICAgfVxuICAgIHZvaWQgdGhpcy5wZXJzaXN0KCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMudW5zdWJBdXRvU2F2ZT8uKCk7XG4gICAgdGhpcy51bnN1YkF1dG9TYXZlID0gbnVsbDtcbiAgfVxufVxuIiwgImltcG9ydCB7IEdhbWVBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7XG4gIENPTkNFUFRTLFxuICBnZXRNaXNzaW9uLFxuICBMQVlFUl9PUkRFUixcbiAgTEFZRVJTLFxuICBNSVNTSU9OUyxcbiAgU0FGRV9NQVhfQyxcbiAgU0FGRV9NSU5fQyxcbiAgVEFSR0VUX01BWF9DLFxuICBUQVJHRVRfTUlOX0MsXG59IGZyb20gJy4uL2RhdGEnO1xuaW1wb3J0IHsgT3JiaXRTY2VuZSB9IGZyb20gJy4uL3NjZW5lcy9PcmJpdFNjZW5lJztcbmltcG9ydCB7IFRoZXJtYWxTaW0gfSBmcm9tICcuLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEdhbWVTdG9yYWdlIH0gZnJvbSAnLi4vc3RvcmFnZSc7XG5pbXBvcnQgeyBDb25jZXB0Q2FyZCwgTGF5ZXJJZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNpbTogVGhlcm1hbFNpbTtcbiAgcHJpdmF0ZSBzY2VuZTogT3JiaXRTY2VuZTtcbiAgcHJpdmF0ZSBhdWRpbzogR2FtZUF1ZGlvO1xuICBwcml2YXRlIHN0b3JhZ2U6IEdhbWVTdG9yYWdlO1xuXG4gIHByaXZhdGUgYWN0aXZlTW9kYWw6ICdub25lJyB8ICdjb25jZXB0JyB8ICdtaXNzaW9ucycgfCAnZ2xvc3NhcnknIHwgJ3Jlc3VsdCcgPSAnbm9uZSc7XG4gIHByaXZhdGUgYWN0aXZlQ29uY2VwdDogQ29uY2VwdENhcmQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB3YXNQbGF5aW5nQmVmb3JlTW9kYWwgPSBmYWxzZTtcblxuICAvLyBEcmFnLWFuZC1kcm9wIHN0YXRlXG4gIHByaXZhdGUgZHJhZ2dpbmdMYXllcjogTGF5ZXJJZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdTdGFydFggPSAwO1xuICBwcml2YXRlIGRyYWdTdGFydFkgPSAwO1xuICBwcml2YXRlIGRyYWdNb3ZlZCA9IGZhbHNlO1xuICBwcml2YXRlIGRyYWdHaG9zdEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuXG4gIC8vIENhY2hlZCBET00gcmVmZXJlbmNlcyBmb3IgZmFzdCAxNUh6IHRlbGVtZXRyeSB1cGRhdGVzXG4gIHByaXZhdGUgdGVtcFZhbEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGZ1bGNydW1CZWFtRWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZnVsY3J1bVB1Y2tFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBlbnZQaWxsRWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgb3JiaXRNYXJrZXJFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBvcmJpdFBjdEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNjb3JlVmFsRWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3RhYmlsaXR5QmFyRWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3RhYmlsaXR5VmFsRWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaW50ZWdyaXR5QmFyRWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaW50ZWdyaXR5VmFsRWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZmx1eFNvbGFyRWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZmx1eENvb2xFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmbHV4UmFkRWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZmx1eE5ldEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNvYWNoQmFubmVyRWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdFN0YWNrS2V5ID0gJyc7XG4gIHByaXZhdGUgbGFzdFR1dG9yaWFsU3RlcCA9IC05OTtcblxuICBjb25zdHJ1Y3RvcihcbiAgICByb290OiBIVE1MRWxlbWVudCxcbiAgICBzaW06IFRoZXJtYWxTaW0sXG4gICAgc2NlbmU6IE9yYml0U2NlbmUsXG4gICAgYXVkaW86IEdhbWVBdWRpbyxcbiAgICBzdG9yYWdlOiBHYW1lU3RvcmFnZVxuICApIHtcbiAgICB0aGlzLnJvb3QgPSByb290O1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5zdG9yYWdlID0gc3RvcmFnZTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIHRoaXMub25Qb2ludGVyTW92ZSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIHRoaXMub25Qb2ludGVyVXApO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgdGhpcy5vblBvaW50ZXJVcCk7XG4gIH1cblxuICByZW5kZXJBbGwoKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnN0YXRlO1xuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSAnJztcblxuICAgIGlmIChzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgaWYgKHRoaXMuYWN0aXZlTW9kYWwgPT09ICdtaXNzaW9ucycpIHtcbiAgICAgICAgdGhpcy5yZW5kZXJBY3RpdmVNb2RhbCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5yZW5kZXJUaXRsZVNjcmVlbigpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmFjdGl2ZU1vZGFsICE9PSAnbm9uZScpIHtcbiAgICAgIHRoaXMucmVuZGVyQWN0aXZlTW9kYWwoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlclBsYXlpbmdIdWQoKTtcbiAgICB0aGlzLnN5bmNMaXZlVGVsZW1ldHJ5KCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlU2NyZWVuKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhdGNoZXNFYXJuZWQgPSB0aGlzLnN0b3JhZ2UuZGF0YS5lYXJuZWRQYXRjaElkcy5sZW5ndGg7XG4gICAgY29uc3QgdG90YWxNaXNzaW9ucyA9IE1JU1NJT05TLmxlbmd0aDtcbiAgICBjb25zdCBuZXh0TWlzc2lvbklkID0gTWF0aC5taW4oXG4gICAgICB0b3RhbE1pc3Npb25zLFxuICAgICAgTWF0aC5tYXgoLi4udGhpcy5zdG9yYWdlLmRhdGEudW5sb2NrZWRNaXNzaW9uSWRzLCAxKVxuICAgICk7XG5cbiAgICBjb25zdCBvdmVybGF5ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgb3ZlcmxheS5jbGFzc05hbWUgPSAndGl0bGUtb3ZlcmxheSc7XG4gICAgb3ZlcmxheS5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtaGVhZGVyXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1raWNrZXJcIj5BZXJvc3BhY2UgVGhlcm1hbCBFbmdpbmVlcmluZyBMYWI8L2Rpdj5cbiAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtbWFpblwiPk9SQklUIFNVSVQgPHNwYW4+QVJDSElURUNUPC9zcGFuPjwvaDE+XG4gICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3ViXCI+XG4gICAgICAgICAgU3RhY2sgcmVmbGVjdGl2ZSBnb2xkIE15bGFyLCBtaWNyb21ldGVvcm9pZCBLZXZsYXIsIGFuZCB3YXRlci1zdWJsaW1hdG9yIGxvb3BzIHRvIGhvbGQgYW4gRVZBIHNwYWNlIHN1aXQgbmVhciAyMVx1MDBCMEMgYWNyb3NzIHN1bi10by1lY2xpcHNlIHN3aW5ncy5cbiAgICAgICAgPC9wPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtZm9vdGVyXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jdGEtcm93XCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tbGF1bmNoXCI+TGF1bmNoIE1pc3Npb24gJHtuZXh0TWlzc2lvbklkfTwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgaWQ9XCJidG4tc2VsZWN0LW1pc3Npb25cIj5NaXNzaW9ucyAoJHtwYXRjaGVzRWFybmVkfS8ke3RvdGFsTWlzc2lvbnN9KTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBhdGNoLXN0cmlwXCI+XG4gICAgICAgICAgPHNwYW4+RW5naW5lZXJpbmcgUGF0Y2hlcyBFYXJuZWQ6IDxzdHJvbmc+JHtwYXRjaGVzRWFybmVkfSAvICR7dG90YWxNaXNzaW9uc308L3N0cm9uZz48L3NwYW4+XG4gICAgICAgICAgPHNwYW4+XHUyMDIyPC9zcGFuPlxuICAgICAgICAgIDxzcGFuPlRhcmdldCBDb3JlIFRlbXA6IDxzdHJvbmc+MjEuMFx1MDBCMEM8L3N0cm9uZz48L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQob3ZlcmxheSk7XG5cbiAgICBvdmVybGF5LnF1ZXJ5U2VsZWN0b3IoJyNidG4tbGF1bmNoJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnN0YXJ0TWlzc2lvbihuZXh0TWlzc2lvbklkKTtcbiAgICB9KTtcbiAgICBvdmVybGF5LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc2VsZWN0LW1pc3Npb24nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3Blbk1vZGFsKCdtaXNzaW9ucycpO1xuICAgIH0pO1xuICB9XG5cbiAgc3RhcnRNaXNzaW9uKG1pc3Npb25JZDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9ICdub25lJztcbiAgICB0aGlzLmFjdGl2ZUNvbmNlcHQgPSBudWxsO1xuICAgIHRoaXMubGFzdFN0YWNrS2V5ID0gJyc7XG4gICAgdGhpcy5sYXN0VHV0b3JpYWxTdGVwID0gLTk5O1xuICAgIHRoaXMuc2ltLmxvYWRNaXNzaW9uKG1pc3Npb25JZCwgdHJ1ZSk7XG4gICAgdGhpcy5yZW5kZXJBbGwoKTtcblxuICAgIC8vIEZvciBNaXNzaW9ucyAyLTQsIGF1dG9tYXRpY2FsbHkgb3BlbiB0aGUgbmV3IGhhemFyZC9zeXN0ZW0gYnJpZWZpbmc7IE1pc3Npb24gMSB1c2VzIHRoZSBsaXZlIGludGVyYWN0aXZlIHR1dG9yaWFsIGNvYWNoIGZpcnN0XG4gICAgY29uc3QgbWlzc2lvbiA9IGdldE1pc3Npb24obWlzc2lvbklkKTtcbiAgICBpZiAoIW1pc3Npb24uaXNUdXRvcmlhbCAmJiB0aGlzLnN0b3JhZ2UubWFya0NvbmNlcHRTZWVuKG1pc3Npb24uaW50cm9Db25jZXB0SWQpKSB7XG4gICAgICB0aGlzLnRyaWdnZXJDb25jZXB0KG1pc3Npb24uaW50cm9Db25jZXB0SWQsIHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHRyaWdnZXJDb25jZXB0KGNvbmNlcHRJZDogc3RyaW5nLCBmb3JjZSA9IGZhbHNlKTogdm9pZCB7XG4gICAgY29uc3QgY2FyZCA9IENPTkNFUFRTW2NvbmNlcHRJZF07XG4gICAgaWYgKCFjYXJkKSByZXR1cm47XG4gICAgaWYgKCFmb3JjZSAmJiAhdGhpcy5zdG9yYWdlLm1hcmtDb25jZXB0U2Vlbihjb25jZXB0SWQpKSByZXR1cm47XG4gICAgaWYgKHRoaXMuYWN0aXZlTW9kYWwgIT09ICdub25lJykgcmV0dXJuO1xuXG4gICAgdGhpcy5hY3RpdmVDb25jZXB0ID0gY2FyZDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQb3B1cCgpO1xuICAgIHRoaXMub3Blbk1vZGFsKCdjb25jZXB0Jyk7XG4gIH1cblxuICBzaG93TWlzc2lvblJlc3VsdCh2aWN0b3J5OiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKHZpY3RvcnkpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVN1Y2Nlc3MoKTtcbiAgICAgIHRoaXMuc3RvcmFnZS5yZWNvcmRNaXNzaW9uV2luKHRoaXMuc2ltLnN0YXRlLm1pc3Npb25JZCwgdGhpcy5zaW0uc3RhdGUuc2NvcmUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlGYWlsKCk7XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAncmVzdWx0JztcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgZGlzbWlzc01vZGFsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmFjdGl2ZU1vZGFsID09PSAnbm9uZScpIHJldHVybjtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ25vbmUnO1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdCA9IG51bGw7XG4gICAgaWYgKHRoaXMud2FzUGxheWluZ0JlZm9yZU1vZGFsICYmIHRoaXMuc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3BhdXNlZCcpIHtcbiAgICAgIHRoaXMuc2ltLnJlc3VtZSgpO1xuICAgIH1cbiAgICB0aGlzLndhc1BsYXlpbmdCZWZvcmVNb2RhbCA9IGZhbHNlO1xuICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Nb2RhbChraW5kOiBIdWRDb250cm9sbGVyWydhY3RpdmVNb2RhbCddKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLndhc1BsYXlpbmdCZWZvcmVNb2RhbCA9IHRydWU7XG4gICAgICB0aGlzLnNpbS5wYXVzZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLndhc1BsYXlpbmdCZWZvcmVNb2RhbCA9IGZhbHNlO1xuICAgIH1cbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0ga2luZDtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQbGF5aW5nSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnNpbS5zdGF0ZTtcbiAgICBjb25zdCBtaXNzaW9uID0gdGhpcy5zaW0ubWlzc2lvbjtcbiAgICBjb25zdCBpc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcblxuICAgIC8vIDEuIFRvcCBCYXI6IE1pc3Npb24gT3JiaXQgKyBUaGVybWFsIEJhbGFuY2UgRnVsY3J1bSArIFV0aWxpdHkgQnV0dG9uc1xuICAgIGNvbnN0IHRvcEJhciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRvcEJhci5jbGFzc05hbWUgPSAnaHVkLXRvcCc7XG5cbiAgICBjb25zdCBzZWdIdG1sID0gbWlzc2lvbi50aW1lbGluZVxuICAgICAgLm1hcCgoc2VnKSA9PiB7XG4gICAgICAgIGNvbnN0IHBjdCA9IChzZWcuZHVyYXRpb25TZWMgLyBzLnRvdGFsRHVyYXRpb25TZWMpICogMTAwO1xuICAgICAgICByZXR1cm4gYDxkaXYgY2xhc3M9XCJvcmJpdC1zZWcgb3JiaXQtc2VnLSR7c2VnLmtpbmR9XCIgc3R5bGU9XCJ3aWR0aDoke3BjdC50b0ZpeGVkKDEpfSVcIj48L2Rpdj5gO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRvcEJhci5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwicGFuZWwgbWlzc2lvbi1wYW5lbCBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWlzc2lvbi1yb3dcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWlzc2lvbi10aXRsZVwiPiR7bWlzc2lvbi5jb2RlfTogJHttaXNzaW9uLm5hbWV9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImVudi1waWxsIGVudi0ke3MucGhhc2VLaW5kfVwiIGlkPVwiaHVkLWVudi1waWxsXCI+JHtzLnBoYXNlTGFiZWx9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwib3JiaXQtdHJhY2tcIiBhcmlhLWxhYmVsPVwiT3JiaXRhbCBwaGFzZSBwcm9ncmVzc1wiPlxuICAgICAgICAgICR7c2VnSHRtbH1cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwib3JiaXQtbWFya2VyXCIgaWQ9XCJodWQtb3JiaXQtbWFya2VyXCIgc3R5bGU9XCJsZWZ0OjAlXCI+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwib3JiaXQtbWV0YVwiPlxuICAgICAgICAgIDxzcGFuIGlkPVwiaHVkLW9yYml0LXBjdFwiPk9yYml0IDAlPC9zcGFuPlxuICAgICAgICAgIDxzcGFuPlNjb3JlOiA8c3Ryb25nIGlkPVwiaHVkLXNjb3JlXCI+MDwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cInBhbmVsIGZ1bGNydW0tcGFuZWwgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRlbXAtcmVhZG91dC1yb3dcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInRlbXAtbGFiZWxcIj5TdWl0IENvcmU8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0ZW1wLXZhbHVlXCIgaWQ9XCJodWQtdGVtcC12YWxcIj4yMS4wXHUwMEIwQzwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInRlbXAtdGFyZ2V0XCI+R29hbDogMjFcdTAwQjBDPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImZ1bGNydW0tc3RhZ2VcIiBhcmlhLWxhYmVsPVwiVGhlcm1hbCBiYWxhbmNlIGZ1bGNydW1cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZnVsY3J1bS1iZWFtLXdyYXBcIiBpZD1cImh1ZC1mdWxjcnVtLWJlYW1cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmdWxjcnVtLWJlYW1cIj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmdWxjcnVtLXB1Y2tcIiBpZD1cImh1ZC1mdWxjcnVtLXB1Y2tcIj48L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZnVsY3J1bS1waXZvdFwiPjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImZ1bGNydW0tZW5kc1wiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY29sZC1sYmxcIj5GUkVFWkUgKCZsdDsxMFx1MDBCMEMpPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwib2stbGJsXCI+MThcdTIwMTMyNFx1MDBCMEMgSURFQUw8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJob3QtbGJsXCI+T1ZFUkhFQVQgKCZndDszNFx1MDBCMEMpPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLWNvbnRyb2xzIGludGVyYWN0aXZlXCI+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJpY29uLWJ0biAke3Muc2NyZWVuID09PSAncGF1c2VkJyA/ICdhY3RpdmUnIDogJyd9XCIgaWQ9XCJidG4tcGF1c2VcIiB0aXRsZT1cIlBhdXNlIG9yIFJlc3VtZVwiPiR7cy5zY3JlZW4gPT09ICdwYXVzZWQnID8gJ1BMQVknIDogJ1BBVVNFJ308L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImljb24tYnRuICR7cy50aW1lU2NhbGUgPT09IDIgPyAnYWN0aXZlJyA6ICcnfVwiIGlkPVwiYnRuLXNwZWVkXCIgdGl0bGU9XCJUb2dnbGUgc2ltdWxhdGlvbiBzcGVlZFwiPiR7cy50aW1lU2NhbGV9XHUwMEQ3PC9idXR0b24+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJpY29uLWJ0blwiIGlkPVwiYnRuLWdsb3NzYXJ5XCIgdGl0bGU9XCJFbmdpbmVlcmluZyBGaWVsZCBHdWlkZVwiPkdVSURFPC9idXR0b24+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJpY29uLWJ0blwiIGlkPVwiYnRuLW1pc3Npb25zXCIgdGl0bGU9XCJNaXNzaW9uIFNlbGVjdFwiPk1JU1NJT05TPC9idXR0b24+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJpY29uLWJ0biAke3RoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ2FjdGl2ZScgOiAnJ31cIiBpZD1cImJ0bi1tdXRlXCIgdGl0bGU9XCJUb2dnbGUgQXVkaW9cIj4ke3RoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ01VVEVEJyA6ICdBVURJTyd9PC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZCh0b3BCYXIpO1xuXG4gICAgLy8gVHV0b3JpYWwgQ29hY2ggQmFubmVyIChNaXNzaW9uIDEpXG4gICAgaWYgKG1pc3Npb24uaXNUdXRvcmlhbCAmJiBzLnR1dG9yaWFsU3RlcCA+PSAwKSB7XG4gICAgICBjb25zdCBjb2FjaCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY29hY2guY2xhc3NOYW1lID0gJ2NvYWNoLWJhbm5lciBpbnRlcmFjdGl2ZSc7XG4gICAgICBjb2FjaC5pZCA9ICdodWQtY29hY2gtYmFubmVyJztcbiAgICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZChjb2FjaCk7XG4gICAgICB0aGlzLmNvYWNoQmFubmVyRWwgPSBjb2FjaDtcbiAgICAgIHRoaXMubGFzdFR1dG9yaWFsU3RlcCA9IC05OTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jb2FjaEJhbm5lckVsID0gbnVsbDtcbiAgICB9XG5cbiAgICAvLyAyLiBNaWRkbGUgUmlnaHQ6IEluc3RhbGxlZCBTdWl0IEN1dGF3YXkgU3RhY2sgKyBUZWxlbWV0cnkgQmFyc1xuICAgIGNvbnN0IG1pZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIG1pZC5jbGFzc05hbWUgPSAnaHVkLW1pZCc7XG4gICAgbWlkLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbCBzdGFjay1wYW5lbCBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3RhY2staGVhZGVyXCI+XG4gICAgICAgICAgPHNwYW4+U3VpdCBDdXRhd2F5IFN0YWNrPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGlkPVwiaHVkLXNsb3QtY291bnRcIj4ke3MubGF5ZXJzLmxlbmd0aH0vJHtzLm1heExheWVyc308L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3RhY2stc2xvdHNcIiBpZD1cImh1ZC1zdGFjay1zbG90c1wiPjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGVsZW1ldHJ5LWJhcnNcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLXJvd1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJhci1sYWJlbHNcIj48c3Bhbj5UaGVybWFsIENvbWZvcnQ8L3NwYW4+PHN0cm9uZyBpZD1cImh1ZC1zdGFiLXZhbFwiPjEwMCU8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItdHJhY2tcIj48ZGl2IGNsYXNzPVwiYmFyLWZpbGwgYmFyLXN0YWJpbGl0eVwiIGlkPVwiaHVkLXN0YWItYmFyXCIgc3R5bGU9XCJ3aWR0aDoxMDAlXCI+PC9kaXY+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJhci1yb3dcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItbGFiZWxzXCI+PHNwYW4+U3VpdCBJbnRlZ3JpdHk8L3NwYW4+PHN0cm9uZyBpZD1cImh1ZC1pbnQtdmFsXCI+MTAwJTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJhci10cmFja1wiPjxkaXYgY2xhc3M9XCJiYXItZmlsbCBiYXItaW50ZWdyaXR5XCIgaWQ9XCJodWQtaW50LWJhclwiIHN0eWxlPVwid2lkdGg6MTAwJVwiPjwvZGl2PjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImZsdXgtZ3JpZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJmbHV4LWl0ZW1cIj48c3Bhbj5Cb2R5PC9zcGFuPjxzdHJvbmcgY2xhc3M9XCJmbHV4LXBvc1wiPisxMjBXPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImZsdXgtaXRlbVwiPjxzcGFuPlNvbGFyPC9zcGFuPjxzdHJvbmcgY2xhc3M9XCJmbHV4LXBvc1wiIGlkPVwiaHVkLWZsdXgtc29sYXJcIj4rMFc8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmx1eC1pdGVtXCI+PHNwYW4+Q29vbGluZzwvc3Bhbj48c3Ryb25nIGNsYXNzPVwiZmx1eC1uZWdcIiBpZD1cImh1ZC1mbHV4LWNvb2xcIj4tMFc8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmx1eC1pdGVtXCI+PHNwYW4+U3BhY2UgUmFkPC9zcGFuPjxzdHJvbmcgY2xhc3M9XCJmbHV4LW5lZ1wiIGlkPVwiaHVkLWZsdXgtcmFkXCI+LTBXPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImZsdXgtaXRlbVwiIHN0eWxlPVwiZ3JpZC1jb2x1bW46MS8tMTtib3JkZXItdG9wOjFweCBzb2xpZCByZ2JhKDI1NSwyNTUsMjU1LDAuMDgpO3BhZGRpbmctdG9wOjNweDtcIj5cbiAgICAgICAgICAgIDxzcGFuPk5ldCBIZWF0IEZsb3c8L3NwYW4+PHN0cm9uZyBpZD1cImh1ZC1mbHV4LW5ldFwiPjAgVzwvc3Ryb25nPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5yb290LmFwcGVuZENoaWxkKG1pZCk7XG5cbiAgICAvLyAzLiBCb3R0b20gQ29tcG9uZW50IERvY2tcbiAgICBjb25zdCBib3R0b20gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBib3R0b20uY2xhc3NOYW1lID0gJ2h1ZC1ib3R0b20nO1xuICAgIGNvbnN0IGRvY2sgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBkb2NrLmNsYXNzTmFtZSA9ICdwYW5lbCBsYXllci1kb2NrIGludGVyYWN0aXZlJztcblxuICAgIGZvciAoY29uc3QgbGF5ZXJJZCBvZiBMQVlFUl9PUkRFUikge1xuICAgICAgY29uc3Qgc3BlYyA9IExBWUVSU1tsYXllcklkXTtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gbWlzc2lvbi51bmxvY2tlZExheWVycy5pbmNsdWRlcyhsYXllcklkKTtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGNhcmQudHlwZSA9ICdidXR0b24nO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSBgbGF5ZXItY2FyZCR7dW5sb2NrZWQgPyAnJyA6ICcgbG9ja2VkJ31gO1xuICAgICAgY2FyZC5kYXRhc2V0LmxheWVySWQgPSBsYXllcklkO1xuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxpbWcgc3JjPVwiJHtzcGVjLmljb259XCIgYWx0PVwiJHtzcGVjLm5hbWV9XCIgZHJhZ2dhYmxlPVwiZmFsc2VcIiAvPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibGF5ZXItY2FyZC10ZXh0XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImxheWVyLWNhcmQtbmFtZVwiPiR7c3BlYy5zaG9ydE5hbWV9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImxheWVyLWNhcmQtZWZmZWN0XCI+JHt1bmxvY2tlZCA/IHNwZWMuZWZmZWN0TGFiZWwgOiAnVW5sb2NrcyBpbiBsYXRlciBFVkEnfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsYXllci1jYXJkLWFjdGlvblwiPiR7dW5sb2NrZWQgPyAoaXNUb3VjaCA/ICdUYXAgb3IgRHJhZyB0byBTdWl0JyA6ICdEcmFnIG9yIENsaWNrICtBZGQnKSA6ICdMb2NrZWQnfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGlmICh1bmxvY2tlZCkge1xuICAgICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGV2KSA9PiB0aGlzLm9uTGF5ZXJDYXJkUG9pbnRlckRvd24oZXYsIGxheWVySWQpKTtcbiAgICAgIH1cbiAgICAgIGRvY2suYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuXG4gICAgYm90dG9tLmFwcGVuZENoaWxkKGRvY2spO1xuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZChib3R0b20pO1xuXG4gICAgLy8gQ2FjaGUgZmFzdC11cGRhdGUgcmVmc1xuICAgIHRoaXMudGVtcFZhbEVsID0gdG9wQmFyLnF1ZXJ5U2VsZWN0b3IoJyNodWQtdGVtcC12YWwnKTtcbiAgICB0aGlzLmZ1bGNydW1CZWFtRWwgPSB0b3BCYXIucXVlcnlTZWxlY3RvcignI2h1ZC1mdWxjcnVtLWJlYW0nKTtcbiAgICB0aGlzLmZ1bGNydW1QdWNrRWwgPSB0b3BCYXIucXVlcnlTZWxlY3RvcignI2h1ZC1mdWxjcnVtLXB1Y2snKTtcbiAgICB0aGlzLmVudlBpbGxFbCA9IHRvcEJhci5xdWVyeVNlbGVjdG9yKCcjaHVkLWVudi1waWxsJyk7XG4gICAgdGhpcy5vcmJpdE1hcmtlckVsID0gdG9wQmFyLnF1ZXJ5U2VsZWN0b3IoJyNodWQtb3JiaXQtbWFya2VyJyk7XG4gICAgdGhpcy5vcmJpdFBjdEVsID0gdG9wQmFyLnF1ZXJ5U2VsZWN0b3IoJyNodWQtb3JiaXQtcGN0Jyk7XG4gICAgdGhpcy5zY29yZVZhbEVsID0gdG9wQmFyLnF1ZXJ5U2VsZWN0b3IoJyNodWQtc2NvcmUnKTtcbiAgICB0aGlzLnN0YWJpbGl0eUJhckVsID0gbWlkLnF1ZXJ5U2VsZWN0b3IoJyNodWQtc3RhYi1iYXInKTtcbiAgICB0aGlzLnN0YWJpbGl0eVZhbEVsID0gbWlkLnF1ZXJ5U2VsZWN0b3IoJyNodWQtc3RhYi12YWwnKTtcbiAgICB0aGlzLmludGVncml0eUJhckVsID0gbWlkLnF1ZXJ5U2VsZWN0b3IoJyNodWQtaW50LWJhcicpO1xuICAgIHRoaXMuaW50ZWdyaXR5VmFsRWwgPSBtaWQucXVlcnlTZWxlY3RvcignI2h1ZC1pbnQtdmFsJyk7XG4gICAgdGhpcy5mbHV4U29sYXJFbCA9IG1pZC5xdWVyeVNlbGVjdG9yKCcjaHVkLWZsdXgtc29sYXInKTtcbiAgICB0aGlzLmZsdXhDb29sRWwgPSBtaWQucXVlcnlTZWxlY3RvcignI2h1ZC1mbHV4LWNvb2wnKTtcbiAgICB0aGlzLmZsdXhSYWRFbCA9IG1pZC5xdWVyeVNlbGVjdG9yKCcjaHVkLWZsdXgtcmFkJyk7XG4gICAgdGhpcy5mbHV4TmV0RWwgPSBtaWQucXVlcnlTZWxlY3RvcignI2h1ZC1mbHV4LW5ldCcpO1xuXG4gICAgLy8gV2lyZSB1dGlsaXR5IGJ1dHRvbnNcbiAgICB0b3BCYXIucXVlcnlTZWxlY3RvcignI2J0bi1wYXVzZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnNpbS5wYXVzZSgpO1xuICAgICAgZWxzZSBpZiAodGhpcy5zaW0uc3RhdGUuc2NyZWVuID09PSAncGF1c2VkJykgdGhpcy5zaW0ucmVzdW1lKCk7XG4gICAgICB0aGlzLnJlbmRlckFsbCgpO1xuICAgIH0pO1xuICAgIHRvcEJhci5xdWVyeVNlbGVjdG9yKCcjYnRuLXNwZWVkJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNpbS5zZXRUaW1lU2NhbGUodGhpcy5zaW0uc3RhdGUudGltZVNjYWxlID09PSAxID8gMiA6IDEpO1xuICAgICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgICB9KTtcbiAgICB0b3BCYXIucXVlcnlTZWxlY3RvcignI2J0bi1nbG9zc2FyeScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5vcGVuTW9kYWwoJ2dsb3NzYXJ5Jyk7XG4gICAgfSk7XG4gICAgdG9wQmFyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbWlzc2lvbnMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3Blbk1vZGFsKCdtaXNzaW9ucycpO1xuICAgIH0pO1xuICAgIHRvcEJhci5xdWVyeVNlbGVjdG9yKCcjYnRuLW11dGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnJlbmRlckFsbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sYXN0U3RhY2tLZXkgPSAnJztcbiAgICB0aGlzLnN5bmNTdGFja1Nsb3RzKCk7XG4gIH1cblxuICBwcml2YXRlIG9uTGF5ZXJDYXJkUG9pbnRlckRvd24oZXY6IFBvaW50ZXJFdmVudCwgbGF5ZXJJZDogTGF5ZXJJZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmFjdGl2ZU1vZGFsICE9PSAnbm9uZScpIHJldHVybjtcbiAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgIHRoaXMuZHJhZ2dpbmdMYXllciA9IGxheWVySWQ7XG4gICAgdGhpcy5kcmFnU3RhcnRYID0gZXYuY2xpZW50WDtcbiAgICB0aGlzLmRyYWdTdGFydFkgPSBldi5jbGllbnRZO1xuICAgIHRoaXMuZHJhZ01vdmVkID0gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIG9uUG9pbnRlck1vdmUgPSAoZXY6IFBvaW50ZXJFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmICghdGhpcy5kcmFnZ2luZ0xheWVyKSByZXR1cm47XG4gICAgY29uc3QgZHggPSBldi5jbGllbnRYIC0gdGhpcy5kcmFnU3RhcnRYO1xuICAgIGNvbnN0IGR5ID0gZXYuY2xpZW50WSAtIHRoaXMuZHJhZ1N0YXJ0WTtcbiAgICBpZiAoIXRoaXMuZHJhZ01vdmVkICYmIE1hdGguaHlwb3QoZHgsIGR5KSA+IDEwKSB7XG4gICAgICB0aGlzLmRyYWdNb3ZlZCA9IHRydWU7XG4gICAgICB0aGlzLmNyZWF0ZURyYWdHaG9zdCh0aGlzLmRyYWdnaW5nTGF5ZXIsIGV2LmNsaWVudFgsIGV2LmNsaWVudFkpO1xuICAgICAgdGhpcy5zY2VuZS5zZXREcmFnSG92ZXIodHJ1ZSk7XG4gICAgfVxuICAgIGlmICh0aGlzLmRyYWdNb3ZlZCAmJiB0aGlzLmRyYWdHaG9zdEVsKSB7XG4gICAgICB0aGlzLmRyYWdHaG9zdEVsLnN0eWxlLmxlZnQgPSBgJHtldi5jbGllbnRYfXB4YDtcbiAgICAgIHRoaXMuZHJhZ0dob3N0RWwuc3R5bGUudG9wID0gYCR7ZXYuY2xpZW50WX1weGA7XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgb25Qb2ludGVyVXAgPSAoZXY6IFBvaW50ZXJFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmICghdGhpcy5kcmFnZ2luZ0xheWVyKSByZXR1cm47XG4gICAgY29uc3QgbGF5ZXJJZCA9IHRoaXMuZHJhZ2dpbmdMYXllcjtcbiAgICBjb25zdCB3YXNEcmFnID0gdGhpcy5kcmFnTW92ZWQ7XG4gICAgdGhpcy5kcmFnZ2luZ0xheWVyID0gbnVsbDtcbiAgICB0aGlzLmRyYWdNb3ZlZCA9IGZhbHNlO1xuICAgIHRoaXMuc2NlbmUuc2V0RHJhZ0hvdmVyKGZhbHNlKTtcbiAgICB0aGlzLnJlbW92ZURyYWdHaG9zdCgpO1xuXG4gICAgaWYgKCF3YXNEcmFnKSB7XG4gICAgICAvLyBRdWljayBjbGljayAvIHRhcCBhZGRzIHRoZSBsYXllciBpbW1lZGlhdGVseVxuICAgICAgdGhpcy50cnlBZGRMYXllcihsYXllcklkKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpZiBkcm9wcGVkIG5lYXIgdGhlIEVWQSBzdWl0IGN1dGF3YXkgb3Igc3RhY2sgcGFuZWxcbiAgICBjb25zdCBkeiA9IHRoaXMuc2NlbmUuZ2V0U3VpdERyb3Bab25lKCk7XG4gICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZXYuY2xpZW50WCAtIGR6LmN4LCBldi5jbGllbnRZIC0gZHouY3kpO1xuICAgIGlmIChkaXN0IDw9IGR6LnJhZGl1cyAqIDEuNDUgfHwgZXYuY2xpZW50WSA8IHdpbmRvdy5pbm5lckhlaWdodCAtIDExMCkge1xuICAgICAgdGhpcy50cnlBZGRMYXllcihsYXllcklkKTtcbiAgICB9XG4gIH07XG5cbiAgcHJpdmF0ZSBjcmVhdGVEcmFnR2hvc3QobGF5ZXJJZDogTGF5ZXJJZCwgeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnJlbW92ZURyYWdHaG9zdCgpO1xuICAgIGNvbnN0IHNwZWMgPSBMQVlFUlNbbGF5ZXJJZF07XG4gICAgY29uc3QgZ2hvc3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBnaG9zdC5jbGFzc05hbWUgPSAnZHJhZy1naG9zdCc7XG4gICAgZ2hvc3Quc3R5bGUubGVmdCA9IGAke3h9cHhgO1xuICAgIGdob3N0LnN0eWxlLnRvcCA9IGAke3l9cHhgO1xuICAgIGdob3N0LmlubmVySFRNTCA9IGA8aW1nIHNyYz1cIiR7c3BlYy5pY29ufVwiIGFsdD1cIlwiIC8+PHNwYW4+JHtzcGVjLnNob3J0TmFtZX08L3NwYW4+YDtcbiAgICBkb2N1bWVudC5ib2R5LmFwcGVuZENoaWxkKGdob3N0KTtcbiAgICB0aGlzLmRyYWdHaG9zdEVsID0gZ2hvc3Q7XG4gIH1cblxuICBwcml2YXRlIHJlbW92ZURyYWdHaG9zdCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5kcmFnR2hvc3RFbCkge1xuICAgICAgdGhpcy5kcmFnR2hvc3RFbC5yZW1vdmUoKTtcbiAgICAgIHRoaXMuZHJhZ0dob3N0RWwgPSBudWxsO1xuICAgIH1cbiAgfVxuXG4gIHRyeUFkZExheWVyKGxheWVySWQ6IExheWVySWQpOiBib29sZWFuIHtcbiAgICBjb25zdCBhZGRlZCA9IHRoaXMuc2ltLmFkZExheWVyKGxheWVySWQpO1xuICAgIGlmIChhZGRlZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U25hcCgpO1xuICAgICAgdGhpcy5zY2VuZS50cmlnZ2VyTGF5ZXJQdWxzZShMQVlFUlNbbGF5ZXJJZF0uY29sb3JOdW0pO1xuICAgICAgdGhpcy5zeW5jU3RhY2tTbG90cygpO1xuICAgICAgdGhpcy5zeW5jTGl2ZVRlbGVtZXRyeSgpO1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdChMQVlFUlNbbGF5ZXJJZF0uY29uY2VwdElkLCBmYWxzZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVdhcm4oKTtcbiAgICB9XG4gICAgcmV0dXJuIGFkZGVkO1xuICB9XG5cbiAgdHJ5UmVtb3ZlTGF5ZXIoaW5kZXg6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHJlbW92ZWQgPSB0aGlzLnNpbS5yZW1vdmVMYXllcihpbmRleCk7XG4gICAgaWYgKHJlbW92ZWQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVJlbW92ZSgpO1xuICAgICAgdGhpcy5zeW5jU3RhY2tTbG90cygpO1xuICAgICAgdGhpcy5zeW5jTGl2ZVRlbGVtZXRyeSgpO1xuICAgIH1cbiAgICByZXR1cm4gcmVtb3ZlZDtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1N0YWNrU2xvdHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc2xvdHNFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjaHVkLXN0YWNrLXNsb3RzJyk7XG4gICAgY29uc3QgY291bnRFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjaHVkLXNsb3QtY291bnQnKTtcbiAgICBpZiAoIXNsb3RzRWwpIHJldHVybjtcblxuICAgIGNvbnN0IHMgPSB0aGlzLnNpbS5zdGF0ZTtcbiAgICBjb25zdCBrZXkgPSBzLmxheWVycy5qb2luKCcsJyk7XG4gICAgaWYgKGtleSA9PT0gdGhpcy5sYXN0U3RhY2tLZXkgJiYgc2xvdHNFbC5jaGlsZHJlbi5sZW5ndGggPT09IHMubWF4TGF5ZXJzKSByZXR1cm47XG4gICAgdGhpcy5sYXN0U3RhY2tLZXkgPSBrZXk7XG5cbiAgICBpZiAoY291bnRFbCkgY291bnRFbC50ZXh0Q29udGVudCA9IGAke3MubGF5ZXJzLmxlbmd0aH0vJHtzLm1heExheWVyc31gO1xuICAgIHNsb3RzRWwuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHMubWF4TGF5ZXJzOyBpKyspIHtcbiAgICAgIGNvbnN0IGxheWVySWQgPSBzLmxheWVyc1tpXTtcbiAgICAgIGNvbnN0IHNsb3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGlmIChsYXllcklkKSB7XG4gICAgICAgIGNvbnN0IHNwZWMgPSBMQVlFUlNbbGF5ZXJJZF07XG4gICAgICAgIHNsb3QuY2xhc3NOYW1lID0gJ3N0YWNrLXNsb3QgZmlsbGVkJztcbiAgICAgICAgc2xvdC5zZXRBdHRyaWJ1dGUoJ3JvbGUnLCAnYnV0dG9uJyk7XG4gICAgICAgIHNsb3Quc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgYFJlbW92ZSAke3NwZWMubmFtZX1gKTtcbiAgICAgICAgc2xvdC5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGltZyBzcmM9XCIke3NwZWMuaWNvbn1cIiBhbHQ9XCJcIiAvPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGFjay1zbG90LWluZm9cIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhY2stc2xvdC1uYW1lXCI+JHtzcGVjLnNob3J0TmFtZX08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YWNrLXNsb3QtdGFnXCI+TGF5ZXIgJHtpICsgMX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGFjay1yZW1vdmUteFwiPlx1MDBENzwvc3Bhbj5cbiAgICAgICAgYDtcbiAgICAgICAgc2xvdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgICAgIHRoaXMudHJ5UmVtb3ZlTGF5ZXIoaSk7XG4gICAgICAgIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc2xvdC5jbGFzc05hbWUgPSAnc3RhY2stc2xvdCc7XG4gICAgICAgIHNsb3QuaW5uZXJIVE1MID0gYDxzcGFuPkVtcHR5IFNsb3QgJHtpICsgMX08L3NwYW4+YDtcbiAgICAgIH1cbiAgICAgIHNsb3RzRWwuYXBwZW5kQ2hpbGQoc2xvdCk7XG4gICAgfVxuICB9XG5cbiAgc3luY0xpdmVUZWxlbWV0cnkoKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnN0YXRlO1xuICAgIGlmIChzLnNjcmVlbiA9PT0gJ3RpdGxlJykgcmV0dXJuO1xuXG4gICAgdGhpcy5zeW5jU3RhY2tTbG90cygpO1xuXG4gICAgaWYgKHRoaXMudGVtcFZhbEVsKSB7XG4gICAgICB0aGlzLnRlbXBWYWxFbC50ZXh0Q29udGVudCA9IGAke3MuaW50ZXJuYWxUZW1wQy50b0ZpeGVkKDEpfVx1MDBCMENgO1xuICAgICAgdGhpcy50ZW1wVmFsRWwuY2xhc3NOYW1lID0gJ3RlbXAtdmFsdWUnO1xuICAgICAgaWYgKHMuaW50ZXJuYWxUZW1wQyA+IFNBRkVfTUFYX0MpIHRoaXMudGVtcFZhbEVsLmNsYXNzTGlzdC5hZGQoJ3RlbXAtaG90Jyk7XG4gICAgICBlbHNlIGlmIChzLmludGVybmFsVGVtcEMgPCBTQUZFX01JTl9DKSB0aGlzLnRlbXBWYWxFbC5jbGFzc0xpc3QuYWRkKCd0ZW1wLWNvbGQnKTtcbiAgICAgIGVsc2UgaWYgKHMuaW50ZXJuYWxUZW1wQyA8IFRBUkdFVF9NSU5fQyB8fCBzLmludGVybmFsVGVtcEMgPiBUQVJHRVRfTUFYX0MpXG4gICAgICAgIHRoaXMudGVtcFZhbEVsLmNsYXNzTGlzdC5hZGQoJ3RlbXAtd2FybicpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmZ1bGNydW1CZWFtRWwgJiYgdGhpcy5mdWxjcnVtUHVja0VsKSB7XG4gICAgICAvLyBNYXAgaW50ZXJuYWwgdGVtcCAwLi40Mlx1MDBCMEMgb250byAtMS4uKzEgZnVsY3J1bSB0aWx0ICgyMVx1MDBCMEMgPSAwKVxuICAgICAgY29uc3Qgbm9ybSA9IE1hdGgubWF4KC0xLCBNYXRoLm1pbigxLCAocy5pbnRlcm5hbFRlbXBDIC0gMjEpIC8gMTgpKTtcbiAgICAgIGNvbnN0IGFuZ2xlRGVnID0gbm9ybSAqIDE0O1xuICAgICAgdGhpcy5mdWxjcnVtQmVhbUVsLnN0eWxlLnRyYW5zZm9ybSA9IGByb3RhdGUoJHthbmdsZURlZy50b0ZpeGVkKDEpfWRlZylgO1xuICAgICAgY29uc3QgcHVja1BjdCA9IDUwICsgbm9ybSAqIDQ0O1xuICAgICAgdGhpcy5mdWxjcnVtUHVja0VsLnN0eWxlLmxlZnQgPSBgJHtwdWNrUGN0LnRvRml4ZWQoMSl9JWA7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZW52UGlsbEVsKSB7XG4gICAgICBjb25zdCBzaWduID0gcy5leHRlcm5hbFRlbXBDID49IDAgPyAnKycgOiAnJztcbiAgICAgIHRoaXMuZW52UGlsbEVsLnRleHRDb250ZW50ID0gYCR7cy5waGFzZUxhYmVsfSAke3NpZ259JHtNYXRoLnJvdW5kKHMuZXh0ZXJuYWxUZW1wQyl9XHUwMEIwQ2A7XG4gICAgICB0aGlzLmVudlBpbGxFbC5jbGFzc05hbWUgPSBgZW52LXBpbGwgZW52LSR7cy5waGFzZUtpbmR9YDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5vcmJpdE1hcmtlckVsKSB7XG4gICAgICB0aGlzLm9yYml0TWFya2VyRWwuc3R5bGUubGVmdCA9IGAkeyhzLnByb2dyZXNzICogMTAwKS50b0ZpeGVkKDEpfSVgO1xuICAgIH1cbiAgICBpZiAodGhpcy5vcmJpdFBjdEVsKSB7XG4gICAgICB0aGlzLm9yYml0UGN0RWwudGV4dENvbnRlbnQgPSBgT3JiaXQgJHtNYXRoLnJvdW5kKHMucHJvZ3Jlc3MgKiAxMDApfSVgO1xuICAgIH1cbiAgICBpZiAodGhpcy5zY29yZVZhbEVsKSB7XG4gICAgICB0aGlzLnNjb3JlVmFsRWwudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHMuc2NvcmUpfWA7XG4gICAgfVxuICAgIGlmICh0aGlzLnN0YWJpbGl0eUJhckVsICYmIHRoaXMuc3RhYmlsaXR5VmFsRWwpIHtcbiAgICAgIGNvbnN0IHYgPSBNYXRoLnJvdW5kKHMudGhlcm1hbFN0YWJpbGl0eSk7XG4gICAgICB0aGlzLnN0YWJpbGl0eUJhckVsLnN0eWxlLndpZHRoID0gYCR7dn0lYDtcbiAgICAgIHRoaXMuc3RhYmlsaXR5VmFsRWwudGV4dENvbnRlbnQgPSBgJHt2fSVgO1xuICAgIH1cbiAgICBpZiAodGhpcy5pbnRlZ3JpdHlCYXJFbCAmJiB0aGlzLmludGVncml0eVZhbEVsKSB7XG4gICAgICBjb25zdCB2ID0gTWF0aC5yb3VuZChzLnN1aXRJbnRlZ3JpdHkpO1xuICAgICAgdGhpcy5pbnRlZ3JpdHlCYXJFbC5zdHlsZS53aWR0aCA9IGAke3Z9JWA7XG4gICAgICB0aGlzLmludGVncml0eVZhbEVsLnRleHRDb250ZW50ID0gYCR7dn0lYDtcbiAgICB9XG4gICAgaWYgKHRoaXMuZmx1eFNvbGFyRWwpIHRoaXMuZmx1eFNvbGFyRWwudGV4dENvbnRlbnQgPSBgKyR7cy5zb2xhckhlYXRXfVdgO1xuICAgIGlmICh0aGlzLmZsdXhDb29sRWwpIHRoaXMuZmx1eENvb2xFbC50ZXh0Q29udGVudCA9IGAtJHtzLmNvb2xpbmdXfVdgO1xuICAgIGlmICh0aGlzLmZsdXhSYWRFbCkgdGhpcy5mbHV4UmFkRWwudGV4dENvbnRlbnQgPSBgLSR7cy5yYWRpYXRpdmVMb3NzV31XYDtcbiAgICBpZiAodGhpcy5mbHV4TmV0RWwpIHtcbiAgICAgIGNvbnN0IHNpZ24gPSBzLm5ldEhlYXRXID4gMCA/ICcrJyA6ICcnO1xuICAgICAgdGhpcy5mbHV4TmV0RWwudGV4dENvbnRlbnQgPSBgJHtzaWdufSR7cy5uZXRIZWF0V30gV2A7XG4gICAgICB0aGlzLmZsdXhOZXRFbC5zdHlsZS5jb2xvciA9XG4gICAgICAgIE1hdGguYWJzKHMubmV0SGVhdFcpIDw9IDMwID8gJyM0ZGUzOWMnIDogcy5uZXRIZWF0VyA+IDAgPyAnI2ZmYmU2YicgOiAnIzc1ZTVmZic7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGludGVyYWN0aXZlIHR1dG9yaWFsIGNvYWNoIGJhbm5lclxuICAgIGlmICh0aGlzLmNvYWNoQmFubmVyRWwgJiYgcy50dXRvcmlhbFN0ZXAgIT09IHRoaXMubGFzdFR1dG9yaWFsU3RlcCkge1xuICAgICAgdGhpcy5sYXN0VHV0b3JpYWxTdGVwID0gcy50dXRvcmlhbFN0ZXA7XG4gICAgICBjb25zdCBjYXJkcyA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLmxheWVyLWNhcmQnKTtcbiAgICAgIGNhcmRzLmZvckVhY2goKGMpID0+IGMuY2xhc3NMaXN0LnJlbW92ZSgncHVsc2UtZ3VpZGUnKSk7XG5cbiAgICAgIGlmIChzLnR1dG9yaWFsU3RlcCA9PT0gMCkge1xuICAgICAgICB0aGlzLmNvYWNoQmFubmVyRWwuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiY29hY2gtc3RlcFwiPlN0ZXAgMS8zPC9zcGFuPjxzcGFuPkRpcmVjdCBTdW5saWdodCBpcyBoZWF0aW5nIHRoZSBzdWl0ISBUYXAgb3IgZHJhZyA8c3Ryb25nPk15bGFyIEZvaWw8L3N0cm9uZz4gb250byB0aGUgc3VpdCB0byByZWZsZWN0IHNvbGFyIHJheXMuPC9zcGFuPmA7XG4gICAgICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1sYXllci1pZD1cIm15bGFyXCJdJyk/LmNsYXNzTGlzdC5hZGQoJ3B1bHNlLWd1aWRlJyk7XG4gICAgICB9IGVsc2UgaWYgKHMudHV0b3JpYWxTdGVwID09PSAxKSB7XG4gICAgICAgIHRoaXMuY29hY2hCYW5uZXJFbC5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJjb2FjaC1zdGVwXCI+U3RlcCAyLzM8L3NwYW4+PHNwYW4+QXN0cm9uYXV0IGJvZHkgaGVhdCAoKzEyMFcpIHN0aWxsIHdhcm1zIHRoZSBzdWl0ISBBZGQgYSA8c3Ryb25nPkNvb2xpbmcgTG9vcDwvc3Ryb25nPiB0byBob2xkIDIxXHUwMEIwQy48L3NwYW4+YDtcbiAgICAgICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWxheWVyLWlkPVwic3VibGltYXRvclwiXScpPy5jbGFzc0xpc3QuYWRkKCdwdWxzZS1ndWlkZScpO1xuICAgICAgfSBlbHNlIGlmIChzLnR1dG9yaWFsU3RlcCA9PT0gMikge1xuICAgICAgICB0aGlzLmNvYWNoQmFubmVyRWwuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiY29hY2gtc3RlcFwiPlN0ZXAgMy8zPC9zcGFuPjxzcGFuPkdyZWF0IGJhbGFuY2UhIFdhdGNoIHRoZSA8c3Ryb25nPlRoZXJtYWwgRnVsY3J1bTwvc3Ryb25nPlx1MjAxNGFkZCBhbm90aGVyIE15bGFyIGlmIHdhcm1pbmcsIGFuZCBwcmVwYXJlIGZvciBFY2xpcHNlIHNoYWRvdyE8L3NwYW4+YDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY29hY2hCYW5uZXJFbC5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJjb2FjaC1zdGVwXCI+RWNsaXBzZSE8L3NwYW4+PHNwYW4+U3VubGlnaHQgdmFuaXNoZWQgKC0xMjBcdTAwQjBDKSEgVGFwIDxzdHJvbmc+XHUwMEQ3PC9zdHJvbmc+IG9uIHRoZSBDb29saW5nIExvb3AgaW4gdGhlIFN0YWNrIHRvIGtlZXAgYm9keSB3YXJtdGggaW5zaWRlITwvc3Bhbj5gO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQWN0aXZlTW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3QgYmFja2Ryb3AgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBiYWNrZHJvcC5jbGFzc05hbWUgPSAnbW9kYWwtYmFja2Ryb3AnO1xuXG4gICAgaWYgKHRoaXMuYWN0aXZlTW9kYWwgPT09ICdjb25jZXB0JyAmJiB0aGlzLmFjdGl2ZUNvbmNlcHQpIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmFjdGl2ZUNvbmNlcHQ7XG4gICAgICBiYWNrZHJvcC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbW9kYWw9XCJ0cnVlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRhZ1wiPiR7Yy50YWd9PC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2MudGl0bGV9PC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke2MuYm9keX08L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImZhY3QtYm94XCI+XG4gICAgICAgICAgICA8c3Ryb25nPlJlYWwtV29ybGQgQWVyb3NwYWNlIEZhY3Q8L3N0cm9uZz5cbiAgICAgICAgICAgICR7Yy5yZWFsV29ybGRGYWN0fVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBpZD1cImJ0bi1tb2RhbC1va1wiPkdvdCBJdCBcdTIwMTQgQ29udGludWU8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgYmFja2Ryb3AucXVlcnlTZWxlY3RvcignI2J0bi1tb2RhbC1vaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5kaXNtaXNzTW9kYWwoKTtcbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ21pc3Npb25zJykge1xuICAgICAgY29uc3QgbGlzdEh0bWwgPSBNSVNTSU9OUy5tYXAoKG0pID0+IHtcbiAgICAgICAgY29uc3QgdW5sb2NrZWQgPSB0aGlzLnN0b3JhZ2UuZGF0YS51bmxvY2tlZE1pc3Npb25JZHMuaW5jbHVkZXMobS5pZCk7XG4gICAgICAgIGNvbnN0IGVhcm5lZCA9IHRoaXMuc3RvcmFnZS5kYXRhLmVhcm5lZFBhdGNoSWRzLmluY2x1ZGVzKG0uaWQpO1xuICAgICAgICBjb25zdCBiZXN0ID0gdGhpcy5zdG9yYWdlLmRhdGEuYmVzdFNjb3Jlc1ttLmlkXSA/PyAwO1xuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJtaXNzaW9uLWl0ZW0gJHt1bmxvY2tlZCA/ICcnIDogJ2xvY2tlZCd9XCIgZGF0YS1taXNzaW9uLWlkPVwiJHttLmlkfVwiICR7dW5sb2NrZWQgPyAnJyA6ICdkaXNhYmxlZCd9PlxuICAgICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9wYXRjaF9iYWRnZS5wbmdcIiBhbHQ9XCJcIiBzdHlsZT1cIiR7ZWFybmVkID8gJycgOiAnZmlsdGVyOmdyYXlzY2FsZSgxKSBvcGFjaXR5KDAuNDUpOyd9XCIgLz5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtaXNzaW9uLWl0ZW0taW5mb1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWlzc2lvbi1pdGVtLW5hbWVcIj4ke20uY29kZX06ICR7bS5uYW1lfSAke2Vhcm5lZCA/ICdcdTI2MDUnIDogJyd9PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtaXNzaW9uLWl0ZW0tZGVzY1wiPiR7bS5zdWJ0aXRsZX08L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1pc3Npb24taXRlbS1kZXNjXCIgc3R5bGU9XCJjb2xvcjojZmZlMjk5O1wiPlxuICAgICAgICAgICAgICAgICR7ZWFybmVkID8gYFBhdGNoIEVhcm5lZDogJHttLnBhdGNoTmFtZX0gXHUyMDIyIEJlc3Q6ICR7YmVzdH1gIDogdW5sb2NrZWQgPyBgUmV3YXJkOiAke20ucGF0Y2hOYW1lfWAgOiAnQ29tcGxldGUgcHJldmlvdXMgbWlzc2lvbiB0byB1bmxvY2snfVxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICBgO1xuICAgICAgfSkuam9pbignJyk7XG5cbiAgICAgIGJhY2tkcm9wLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtdGFnXCI+T3JiaXRhbCBPcGVyYXRpb25zPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5TZWxlY3QgRVZBIE1pc3Npb248L2gyPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtaXNzaW9uLWxpc3RcIj4ke2xpc3RIdG1sfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGlkPVwiYnRuLW1vZGFsLWNsb3NlXCI+Q2xvc2U8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgYmFja2Ryb3AucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5taXNzaW9uLWl0ZW06bm90KC5sb2NrZWQpJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICAgIHRoaXMuc3RhcnRNaXNzaW9uKE51bWJlcihidG4uZGF0YXNldC5taXNzaW9uSWQpKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcbiAgICAgIGJhY2tkcm9wLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbW9kYWwtY2xvc2UnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuZGlzbWlzc01vZGFsKCk7XG4gICAgICB9KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlTW9kYWwgPT09ICdnbG9zc2FyeScpIHtcbiAgICAgIGNvbnN0IGNhcmRzSHRtbCA9IE9iamVjdC52YWx1ZXMoQ09OQ0VQVFMpXG4gICAgICAgIC5tYXAoXG4gICAgICAgICAgKGMpID0+IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmFjdC1ib3hcIiBzdHlsZT1cImJvcmRlci1sZWZ0LWNvbG9yOiNmMGM0NWM7YmFja2dyb3VuZDpyZ2JhKDI0MCwxOTYsOTIsMC4wOCk7XCI+XG4gICAgICAgICAgICA8c3Ryb25nIHN0eWxlPVwiY29sb3I6I2ZmZTI5OTtcIj4ke2MudGl0bGV9PC9zdHJvbmc+XG4gICAgICAgICAgICAke2MuYm9keX1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYFxuICAgICAgICApXG4gICAgICAgIC5qb2luKCcnKTtcblxuICAgICAgYmFja2Ryb3AuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC10YWdcIj5LXHUyMDEzMTIgRW5naW5lZXJpbmcgR2xvc3Nhcnk8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlNwYWNlLVN1aXQgU2NpZW5jZSBGaWVsZCBHdWlkZTwvaDI+XG4gICAgICAgICAgJHtjYXJkc0h0bWx9XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwiYnRuLW1vZGFsLWNsb3NlXCI+QmFjayB0byBPcmJpdDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICBiYWNrZHJvcC5xdWVyeVNlbGVjdG9yKCcjYnRuLW1vZGFsLWNsb3NlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmRpc21pc3NNb2RhbCgpO1xuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZU1vZGFsID09PSAncmVzdWx0Jykge1xuICAgICAgY29uc3QgcyA9IHRoaXMuc2ltLnN0YXRlO1xuICAgICAgY29uc3QgbSA9IHRoaXMuc2ltLm1pc3Npb247XG4gICAgICBjb25zdCB2aWN0b3J5ID0gcy5zY3JlZW4gPT09ICd2aWN0b3J5JztcbiAgICAgIGNvbnN0IGhhc05leHQgPSBNSVNTSU9OUy5zb21lKCh4KSA9PiB4LmlkID09PSBtLmlkICsgMSk7XG4gICAgICBjb25zdCBob2xkUGN0ID0gTWF0aC5yb3VuZCgocy50YXJnZXRIb2xkU2VjIC8gTWF0aC5tYXgoMSwgcy50b3RhbER1cmF0aW9uU2VjKSkgKiAxMDApO1xuXG4gICAgICBiYWNrZHJvcC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbW9kYWw9XCJ0cnVlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRhZ1wiPiR7dmljdG9yeSA/ICdPcmJpdCBDb21wbGV0ZScgOiAnVGhlcm1hbCBBbGVydCd9PC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke3ZpY3RvcnkgPyBgJHttLmNvZGV9IFF1YWxpZmllZCFgIDogJ0VWQSBBYm9ydGVkJ308L2gyPlxuICAgICAgICAgICR7XG4gICAgICAgICAgICB2aWN0b3J5XG4gICAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJwYXRjaC1hd2FyZC1ib3hcIj5cbiAgICAgICAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvcGF0Y2hfYmFkZ2UucG5nXCIgYWx0PVwiRW5naW5lZXJpbmcgUGF0Y2hcIiAvPlxuICAgICAgICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2NvbG9yOiNmZmUyOTk7dGV4dC10cmFuc2Zvcm06dXBwZXJjYXNlO2ZvbnQtd2VpZ2h0OjcwMDtcIj5FbmdpbmVlcmluZyBQYXRjaCBBd2FyZGVkPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MThweDtmb250LXdlaWdodDo3MDA7XCI+JHttLnBhdGNoTmFtZX08L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4O2NvbG9yOiNkY2U0ZmE7XCI+U3VpdCBoZWxkIHNhZmUgdGhlcm1hbCBiYWxhbmNlIGFjcm9zcyAke20ubmFtZX0uPC9kaXY+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICAgICAgIDogYDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPiR7cy5mYWlsUmVhc29ufTwvcD5gXG4gICAgICAgICAgfVxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0cy1yb3dcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNoaXBcIj48c3Bhbj5TY29yZTwvc3Bhbj48c3Ryb25nPiR7TWF0aC5yb3VuZChzLnNjb3JlKX08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNoaXBcIj48c3Bhbj4yMVx1MDBCMEMgWm9uZTwvc3Bhbj48c3Ryb25nPiR7aG9sZFBjdH0lPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1jaGlwXCI+PHNwYW4+SW50ZWdyaXR5PC9zcGFuPjxzdHJvbmc+JHtNYXRoLnJvdW5kKHMuc3VpdEludGVncml0eSl9JTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGlkPVwiYnRuLXJldHJ5XCI+UmV0cnkgTWlzc2lvbjwvYnV0dG9uPlxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgdmljdG9yeSAmJiBoYXNOZXh0XG4gICAgICAgICAgICAgICAgPyBgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tbmV4dFwiPk5leHQgTWlzc2lvbiBcdTIxOTI8L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgOiBgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tbWlzc2lvbnMtcmVzXCI+QWxsIE1pc3Npb25zPC9idXR0b24+YFxuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICBiYWNrZHJvcC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJldHJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLnN0YXJ0TWlzc2lvbihtLmlkKTtcbiAgICAgIH0pO1xuICAgICAgYmFja2Ryb3AucXVlcnlTZWxlY3RvcignI2J0bi1uZXh0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLnN0YXJ0TWlzc2lvbihtLmlkICsgMSk7XG4gICAgICB9KTtcbiAgICAgIGJhY2tkcm9wLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbWlzc2lvbnMtcmVzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLm9wZW5Nb2RhbCgnbWlzc2lvbnMnKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZChiYWNrZHJvcCk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVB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QUFLLGtCQUFrQjtBQUFBLE1BQ3pCO0FBQUEsTUFDQSxRQUFRO0FBQ04sWUFBSSxNQUFNO0FBQ1YsYUFBSyxVQUFVO0FBQUEsTUFDakI7QUFBQSxNQUNBLFNBQVM7QUFDUCxZQUFJLE9BQU87QUFDWCxhQUFLLFVBQVU7QUFBQSxNQUNqQjtBQUFBLE1BQ0EsYUFBYSxXQUFtQjtBQUM5QixhQUFLLGFBQWEsU0FBUztBQUFBLE1BQzdCO0FBQUEsTUFDQSxTQUFTLFNBQWtCO0FBQ3pCLGVBQU8sTUFBTSxJQUFJLFlBQVksT0FBTyxJQUFJO0FBQUEsTUFDMUM7QUFBQSxNQUNBLFlBQVksT0FBZTtBQUN6QixlQUFPLE1BQU0sSUFBSSxlQUFlLEtBQUssSUFBSTtBQUFBLE1BQzNDO0FBQUEsTUFDQSxlQUFlO0FBQ2IsYUFBSyxhQUFhO0FBQUEsTUFDcEI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
