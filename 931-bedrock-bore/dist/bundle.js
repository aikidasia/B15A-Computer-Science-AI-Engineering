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

  // ../tmp/pf-build-phaser-shim-LmEbAV/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-LmEbAV/phaser-global-shim.cjs"(exports, module) {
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
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    masterVolume = 0.75;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "bedrock_bore_muted",
        defaultSfxMinGapMs: 70
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_geotech.mp3",
        click: "assets/audio/sfx_click.wav",
        sample: "assets/audio/sfx_sample.wav",
        drill: "assets/audio/sfx_drill.wav",
        sonar: "assets/audio/sfx_sonar.wav",
        tbm: "assets/audio/sfx_tbm.wav",
        water: "assets/audio/sfx_water.wav",
        bulkhead: "assets/audio/sfx_bulkhead.wav",
        pump: "assets/audio/sfx_pump.wav",
        quake: "assets/audio/sfx_quake.wav",
        place: "assets/audio/sfx_place.wav",
        alarm: "assets/audio/sfx_alarm.wav",
        success: "assets/audio/sfx_success.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34 * this.masterVolume, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.audio.unlock();
      this.audio.playSfx(key, {
        volume: (opts?.volume ?? 0.75) * this.masterVolume,
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.04,
        minGapMs: opts?.minGapMs ?? 70
      });
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    setVolume(norm) {
      this.masterVolume = Math.max(0, Math.min(1, norm));
      this.audio.setBgmVolume(0.38 * this.masterVolume);
      this.audio.setSfxVolume(0.8 * this.masterVolume);
    }
  };
  var sound = new SoundController();

  // src/scene/GeologyScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/contracts.ts
  var CONTRACTS = [
    {
      id: 1,
      name: "Riverfront Footbridge",
      subtitle: "Investigate loose wet sand and anchor a bridge against earthquake liquefaction.",
      budget: 120,
      // in $k
      requiredBorings: 2,
      hasFoundationPhase: true,
      hasTbmPhase: false,
      quakeMagnitude: 6.2,
      riverRange: [0.68, 0.96],
      riverDepthM: 5,
      strata: [
        {
          type: "topsoil",
          topProfile: [0, 0, 0, 0, 0],
          bottomProfile: [5, 5, 4, 3, 4]
        },
        {
          type: "loose_wet_sand",
          topProfile: [5, 5, 4, 3, 4],
          bottomProfile: [18, 20, 19, 16, 15]
        },
        {
          type: "clay",
          topProfile: [18, 20, 19, 16, 15],
          bottomProfile: [26, 27, 25, 24, 24]
        },
        {
          type: "granite",
          topProfile: [26, 27, 25, 24, 24],
          bottomProfile: [40, 40, 40, 40, 40]
        }
      ],
      waterPockets: [],
      foundationSlots: [
        { id: "pier_west", label: "West Bridge Pier", xNorm: 0.28, structure: "bridge_pier" },
        { id: "pier_east", label: "East Bridge Pier", xNorm: 0.56, structure: "bridge_pier" }
      ]
    },
    {
      id: 2,
      name: "Harbor Subway Tunnel",
      subtitle: "Steer a pressurized TBM beneath the river while avoiding water pockets & sinkholes.",
      budget: 140,
      requiredBorings: 3,
      hasFoundationPhase: false,
      hasTbmPhase: true,
      quakeMagnitude: 0,
      riverRange: [0.22, 0.78],
      riverDepthM: 8,
      strata: [
        {
          type: "topsoil",
          topProfile: [0, 0, 0, 0, 0],
          bottomProfile: [4, 4, 3, 4, 4]
        },
        {
          type: "loose_wet_sand",
          topProfile: [4, 4, 3, 4, 4],
          bottomProfile: [14, 15, 16, 14, 13]
        },
        {
          type: "clay",
          topProfile: [14, 15, 16, 14, 13],
          bottomProfile: [26, 28, 29, 27, 25]
        },
        {
          type: "dense_sand",
          topProfile: [26, 28, 29, 27, 25],
          bottomProfile: [33, 34, 34, 33, 32]
        },
        {
          type: "granite",
          topProfile: [33, 34, 34, 33, 32],
          bottomProfile: [40, 40, 40, 40, 40]
        }
      ],
      waterPockets: [
        { id: "wp_1", xNorm: 0.38, depthM: 21, radiusXNorm: 0.055, radiusM: 3.6, pressureBar: 4.5 },
        { id: "wp_2", xNorm: 0.64, depthM: 27, radiusXNorm: 0.06, radiusM: 3.8, pressureBar: 5 }
      ],
      foundationSlots: [],
      tbmStartDepthM: 20,
      tbmTargetDepthM: 22,
      tbmTargetXNorm: 0.9
    },
    {
      id: 3,
      name: "Metro Bay Crossing",
      subtitle: "Stabilize a waterfront subway station against a 6.8 quake, then bore the river tunnel into it!",
      budget: 185,
      requiredBorings: 3,
      hasFoundationPhase: true,
      hasTbmPhase: true,
      quakeMagnitude: 6.8,
      riverRange: [0.16, 0.64],
      riverDepthM: 9,
      strata: [
        {
          type: "topsoil",
          topProfile: [0, 0, 0, 0, 0],
          bottomProfile: [4, 3, 3, 4, 4]
        },
        {
          type: "loose_wet_sand",
          topProfile: [4, 3, 3, 4, 4],
          bottomProfile: [13, 15, 16, 19, 18]
        },
        {
          type: "clay",
          topProfile: [13, 15, 16, 19, 18],
          bottomProfile: [24, 26, 27, 27, 26]
        },
        {
          type: "dense_sand",
          topProfile: [24, 26, 27, 27, 26],
          bottomProfile: [31, 32, 33, 31, 30]
        },
        {
          type: "granite",
          topProfile: [31, 32, 33, 31, 30],
          bottomProfile: [40, 40, 40, 40, 40]
        }
      ],
      waterPockets: [
        { id: "wp_3a", xNorm: 0.32, depthM: 22, radiusXNorm: 0.055, radiusM: 3.5, pressureBar: 4.8 },
        { id: "wp_3b", xNorm: 0.54, depthM: 19, radiusXNorm: 0.055, radiusM: 3.6, pressureBar: 4.9 },
        { id: "wp_3c", xNorm: 0.68, depthM: 29, radiusXNorm: 0.05, radiusM: 3.2, pressureBar: 5.2 }
      ],
      foundationSlots: [
        { id: "metro_station", label: "East Metro Station", xNorm: 0.84, structure: "subway_station" }
      ],
      tbmStartDepthM: 21,
      tbmTargetDepthM: 24,
      tbmTargetXNorm: 0.84
    }
  ];
  function sampleProfile(profile, xNorm) {
    const clamped = Math.max(0, Math.min(1, xNorm));
    const maxIdx = profile.length - 1;
    const f = clamped * maxIdx;
    const i0 = Math.floor(f);
    const i1 = Math.min(maxIdx, i0 + 1);
    const t = f - i0;
    return profile[i0] * (1 - t) + profile[i1] * t;
  }
  function getStratumAt(contract, xNorm, depthM) {
    if (contract.riverRange && contract.riverDepthM && xNorm >= contract.riverRange[0] && xNorm <= contract.riverRange[1]) {
      const mid = (contract.riverRange[0] + contract.riverRange[1]) * 0.5;
      const halfW = (contract.riverRange[1] - contract.riverRange[0]) * 0.5;
      const u = (xNorm - mid) / Math.max(1e-3, halfW);
      const localRiverDepth = contract.riverDepthM * Math.max(0, 1 - u * u);
      if (depthM < localRiverDepth) {
        return "river";
      }
    }
    for (const band of contract.strata) {
      const top = sampleProfile(band.topProfile, xNorm);
      const bot = sampleProfile(band.bottomProfile, xNorm);
      if (depthM >= top && depthM <= bot) {
        return band.type;
      }
    }
    return "granite";
  }
  function getBedrockDepthAt(contract, xNorm) {
    const granite = contract.strata.find((b) => b.type === "granite");
    if (!granite) return 30;
    return sampleProfile(granite.topProfile, xNorm);
  }

  // src/data/geology.ts
  var STRATA_INFO = {
    topsoil: {
      id: "topsoil",
      name: "Topsoil & Fill",
      color: "#8b6844",
      colorNum: 9136196,
      accentNum: 7032111,
      bearingCapacity: "Low",
      permeability: "Medium",
      liquefactionRisk: "Low",
      plainDesc: "Soft surface soil mixed with plant roots and loose dirt. Good for grass, but too squishy to hold heavy bridges.",
      engineeringTip: "Dig past topsoil to reach stronger ground underneath."
    },
    clay: {
      id: "clay",
      name: "Stiff Marine Clay",
      color: "#9c7868",
      colorNum: 10254440,
      accentNum: 8084301,
      bearingCapacity: "Medium",
      permeability: "Low",
      liquefactionRisk: "None",
      plainDesc: "Packed, sticky microscopic particles that hold together tightly and block water from flowing through.",
      engineeringTip: "Resists liquefaction and makes a steady corridor for tunneling."
    },
    loose_wet_sand: {
      id: "loose_wet_sand",
      name: "Loose Water-Saturated Sand",
      color: "#c9a66b",
      colorNum: 13215339,
      accentNum: 5023432,
      bearingCapacity: "Very Low",
      permeability: "High",
      liquefactionRisk: "High",
      plainDesc: "Loosely packed sand grains completely soaked with groundwater. During an earthquake, shaking turns it into liquid quicksand!",
      engineeringTip: "DANGER! Drive deep piles down to granite bedrock or add drainage columns to relieve water pressure."
    },
    dense_sand: {
      id: "dense_sand",
      name: "Dense Compacted Sand",
      color: "#b88f4c",
      colorNum: 12095308,
      accentNum: 9727796,
      bearingCapacity: "High",
      permeability: "Medium",
      liquefactionRisk: "Low",
      plainDesc: "Tightly interlocked sand grains compressed over thousands of years. Much stronger than loose sand.",
      engineeringTip: "Good support for tunnels if chamber pressure is balanced carefully."
    },
    granite: {
      id: "granite",
      name: "Granite Bedrock",
      color: "#636d78",
      colorNum: 6516088,
      accentNum: 4607833,
      bearingCapacity: "Very High",
      permeability: "Low",
      liquefactionRisk: "None",
      plainDesc: "Solid crystalline rock deep underground. It does not shift, compress, or liquefy during earthquakes.",
      engineeringTip: "Gold standard for deep piles! Anchoring foundations into bedrock keeps structures rock-solid."
    },
    water_pocket: {
      id: "water_pocket",
      name: "Pressurized Water Pocket",
      color: "#2e9bc9",
      colorNum: 3054537,
      accentNum: 8118527,
      bearingCapacity: "Very Low",
      permeability: "Fluid",
      liquefactionRisk: "High",
      plainDesc: "A trapped underground cavern of high-pressure groundwater. Hitting it with a tunnel machine causes a sudden blowout!",
      engineeringTip: "Use Sonar Ping to spot pockets early and steer around them. If hit, seal the bulkhead and pump water out!"
    },
    river: {
      id: "river",
      name: "River Channel",
      color: "#2d82b5",
      colorNum: 2982581,
      accentNum: 8112364,
      bearingCapacity: "Very Low",
      permeability: "Fluid",
      liquefactionRisk: "None",
      plainDesc: "Flowing surface river pressing down with heavy water weight on the riverbed strata below.",
      engineeringTip: "Increase TBM Earth-Pressure Balance when tunneling directly beneath the river."
    }
  };
  var CONCEPTS = {
    core_sampling: {
      id: "core_sampling",
      tag: "Site Investigation",
      title: "Core-Sample Borings",
      body: "Before engineers ever pour concrete, they drill narrow test holes called core-sample borings. Pulling up cylinders of earth shows every hidden layer (stratum) of clay, sand, water, and solid rock below.",
      realWorld: "Real-World Connection: Geotechnical engineers map underground soil samples before building skyscrapers, highway bridges, and city subways so there are no costly surprises."
    },
    liquefaction: {
      id: "liquefaction",
      tag: "Earthquake Hazard",
      title: "Soil Liquefaction",
      body: "When loose sand is soaked with water, the water sits between the grains. During an earthquake, violent shaking pushes the grains together and spikes water pressure\u2014turning solid ground into liquid quicksand!",
      realWorld: "Real-World Connection: In real earthquakes, unreinforced buildings on loose wet sand can tilt or sink whole stories even if the building itself never cracked."
    },
    deep_piles: {
      id: "deep_piles",
      tag: "Foundation Design",
      title: "Bearing Capacity & Deep Bedrock Piles",
      body: "Bearing capacity is how much weight a soil layer can safely hold. Shallow footings sit near the surface and fail on weak wet sand. Deep piles are long steel or concrete columns driven all the way down into solid Granite Bedrock!",
      realWorld: "Real-World Connection: Major bridges like the Golden Gate and city towers rest on deep piles anchored into bedrock far beneath river mud and loose sand."
    },
    drainage_columns: {
      id: "drainage_columns",
      tag: "Ground Improvement",
      title: "Drainage Columns (Stone Columns)",
      body: "Drainage columns are vertical shafts of crushed gravel installed through loose wet sand. During an earthquake, trapped water escapes safely up through the gravel instead of turning the sand into quicksand.",
      realWorld: "Real-World Connection: Engineers combine stone drainage columns with deep piles along coastal ports and seismic riverfronts for maximum earthquake protection."
    },
    tbm_pressure: {
      id: "tbm_pressure",
      tag: "Tunneling Engineering",
      title: "Earth-Pressure Balance (TBM Shield)",
      body: "A Tunnel Boring Machine (TBM) carves a tunnel while holding up the earth above it. You must match the TBM Chamber Pressure to the surrounding soil and river pressure: too low causes a surface sinkhole, and too high triggers a blowout!",
      realWorld: "Real-World Connection: Modern subway tunnels under rivers in London, Tokyo, and New York use pressurized TBM shields so streets and buildings above stay completely undisturbed."
    },
    sonar_pockets: {
      id: "sonar_pockets",
      tag: "Subsurface Sensing",
      title: "Sonar Pings & Water Pockets",
      body: "Pressurized water pockets hide inside underground strata. Sending a quick Sonar Ping bounces sound waves ahead of the cutterhead so you can spot hidden water pockets and steer safely around them.",
      realWorld: "Real-World Connection: Tunnel crews use seismic tomography and probe drills ahead of the cutterhead to detect underground aquifers and fault zones before excavating."
    },
    blowout_recovery: {
      id: "blowout_recovery",
      tag: "Emergency Protocol",
      title: "Bulkhead Sealing & Dewatering Pumps",
      body: "If pressurized groundwater bursts into the TBM chamber (a blowout), act fast! First, Seal the Bulkhead door to stop the rush of water. Second, turn on the Dewatering Pump to slowly drain the flooded chamber before resuming boring.",
      realWorld: "Real-World Connection: Every pressurized tunnel shield has watertight safety bulkheads and high-capacity dewatering pumps to protect workers and stabilize tunnel pressure."
    }
  };
  var GLOSSARY_LIST = Object.values(CONCEPTS);

  // src/scene/GeologyScene.ts
  var COST_BORING = 6;
  var COST_SHALLOW = 10;
  var COST_PILES = 28;
  var COST_DRAINAGE = 16;
  var GeologyScene = class extends import_phaser.default.Scene {
    callbacks;
    layout;
    // Game state
    screen = "title";
    contractIndex = 0;
    contract = CONTRACTS[0];
    phase = "investigate";
    budget = 120;
    integrity = 100;
    score = 0;
    paused = false;
    // Simulation runtime
    borings = [];
    revealedZones = [];
    waterPockets = [];
    foundations = /* @__PURE__ */ new Map();
    selectedSlotId = "";
    quakeTimer = 0;
    quakeRunning = false;
    quakeDone = false;
    sinkholes = [];
    tbm = this.createInitialTbm(CONTRACTS[0]);
    tunnelPath = [];
    sonarWaves = [];
    particles = [];
    elapsed = 0;
    drillRigXNorm = 0.14;
    drillRigTargetXNorm = 0.14;
    activeDrillingBoring = null;
    inspectedSoilOnce = false;
    // Input flags
    steerDir = 0;
    // -1 up, +1 down
    pressDir = 0;
    // -1 down, +1 up
    dragSteering = false;
    dragLastY = 0;
    keys;
    // Display objects
    skyImg;
    bgGraphics;
    fogGraphics;
    fxGraphics;
    drillRigSprite;
    tbmSprite;
    structureSprites = /* @__PURE__ */ new Map();
    depthLabels = [];
    strataLabels = [];
    portalLabel;
    targetLabel;
    // Throttling
    uiSyncAccum = 0;
    tbmSfxAccum = 0;
    pumpSfxAccum = 0;
    boundResizeHandler;
    constructor() {
      super({ key: "GeologyScene" });
    }
    bindCallbacks(cb) {
      this.callbacks = cb;
    }
    preload() {
      this.load.image("sky_surface", "assets/backgrounds/sky_surface.png");
      this.load.image("drill_rig", "assets/sprites/drill_rig.png");
      this.load.image("tbm_shield", "assets/sprites/tbm_shield.png");
      this.load.image("bridge_pier", "assets/sprites/bridge_pier.png");
      this.load.image("subway_station", "assets/sprites/subway_station.png");
    }
    create() {
      this.computeLayout(this.scale.width, this.scale.height);
      this.skyImg = this.add.tileSprite(0, 0, this.layout.width, this.layout.surfaceY + 80, "sky_surface");
      this.skyImg.setOrigin(0, 0);
      this.skyImg.setDepth(0);
      this.bgGraphics = this.add.graphics().setDepth(2);
      this.fogGraphics = this.add.graphics().setDepth(5);
      this.fxGraphics = this.add.graphics().setDepth(8);
      this.drillRigSprite = this.add.image(0, 0, "drill_rig").setOrigin(0.5, 0.94).setDepth(7);
      this.tbmSprite = this.add.image(0, 0, "tbm_shield").setOrigin(0.55, 0.5).setDepth(7).setVisible(false);
      this.depthLabels = [];
      for (let d = 0; d <= 40; d += 10) {
        const txt = this.add.text(6, 0, `${d}m`, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "12px",
          color: "#e5f2fc",
          backgroundColor: "#13202ddd",
          padding: { x: 4, y: 2 }
        }).setDepth(10);
        this.depthLabels.push(txt);
      }
      this.positionDepthLabels();
      this.portalLabel = this.add.text(0, 0, "WEST PORTAL", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "11px",
        color: "#ffe29a",
        backgroundColor: "#142536dd",
        padding: { x: 5, y: 2 }
      }).setOrigin(0.5, 1).setDepth(10).setVisible(false);
      this.targetLabel = this.add.text(0, 0, "TARGET STATION", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "11px",
        color: "#8ef5be",
        backgroundColor: "#142536dd",
        padding: { x: 5, y: 2 }
      }).setOrigin(0.5, 1).setDepth(10).setVisible(false);
      if (this.input.keyboard) {
        this.keys = {
          up: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.UP),
          down: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.DOWN),
          left: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.LEFT),
          right: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.RIGHT),
          w: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W),
          s: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S),
          a: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A),
          d: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D),
          space: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE),
          b: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.B),
          p: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.P)
        };
      }
      this.input.on("pointerdown", (ptr) => {
        if (this.screen !== "playing" || this.paused) return;
        sound.unlockAndStartBgm();
        this.handleCanvasPointerDown(ptr);
      });
      this.input.on("pointermove", (ptr) => {
        if (this.screen !== "playing") {
          this.callbacks?.onTooltipChange(null);
          return;
        }
        if (this.dragSteering && this.phase === "tbm") {
          const dy = ptr.y - this.dragLastY;
          this.dragLastY = ptr.y;
          this.tbm.depthM = import_phaser.default.Math.Clamp(this.tbm.depthM + dy / this.layout.pxPerM, 10, 36);
          return;
        }
        this.updateHoverTooltip(ptr.x, ptr.y);
      });
      this.input.on("pointerup", () => {
        this.dragSteering = false;
      });
      this.boundResizeHandler = (gameSize) => {
        this.computeLayout(gameSize.width, gameSize.height);
        this.positionStaticSprites();
      };
      this.scale.on("resize", this.boundResizeHandler);
      this.events.once("shutdown", () => {
        if (this.boundResizeHandler) {
          this.scale.off("resize", this.boundResizeHandler);
        }
        this.structureSprites.forEach((s) => s.destroy());
        this.structureSprites.clear();
        this.strataLabels.forEach((t) => t.destroy());
        this.strataLabels = [];
      });
      this.loadContract(1, false);
      this.positionStaticSprites();
    }
    computeLayout(w, h) {
      const isNarrow = w < 700;
      const left = isNarrow ? 36 : 52;
      const right = w - (isNarrow ? 12 : 22);
      const surfaceY = Math.round(h * (isNarrow ? 0.3 : 0.29));
      const bottomY = Math.round(h * (isNarrow ? 0.8 : 0.83));
      const plotW = Math.max(220, right - left);
      const plotH = Math.max(180, bottomY - surfaceY);
      const maxDepthM = 40;
      this.layout = {
        width: w,
        height: h,
        left,
        right,
        plotW,
        surfaceY,
        bottomY,
        plotH,
        maxDepthM,
        pxPerM: plotH / maxDepthM
      };
      if (this.skyImg) {
        this.skyImg.setSize(w, surfaceY + 4);
        const scale = Math.max(surfaceY / 560, w / 2048);
        this.skyImg.setTileScale(scale, scale);
        this.skyImg.tilePositionY = Math.max(0, 605 - surfaceY / scale);
        this.skyImg.setPosition(0, 0);
      }
      this.positionDepthLabels();
    }
    positionDepthLabels() {
      if (!this.layout || this.depthLabels.length === 0) return;
      this.depthLabels.forEach((lbl, idx) => {
        const d = idx * 10;
        lbl.setPosition(4, Math.round(this.layout.surfaceY + d * this.layout.pxPerM - 8));
      });
    }
    createInitialTbm(c) {
      const startDepth = c.tbmStartDepthM ?? 21;
      const targetP = this.computeTargetPressure(c, 0.08, startDepth);
      return {
        active: false,
        moving: false,
        xNorm: 0.08,
        depthM: startDepth,
        pitchDeg: 0,
        chamberPressure: targetP,
        targetPressure: targetP,
        flooding: 0,
        blowoutActive: false,
        bulkheadSealed: false,
        pumpActive: false,
        sonarCooldown: 0,
        sinkholeDamage: 0,
        reachedGoal: false
      };
    }
    // ===== Public Control API (called by HUD / main.ts / window.game) =====
    startGame() {
      this.screen = "playing";
      this.paused = false;
      sound.unlockAndStartBgm();
      this.loadContract(1, true);
      this.emitState();
    }
    selectContract(contractId) {
      this.screen = "playing";
      this.paused = false;
      this.loadContract(contractId, true);
      this.emitState();
    }
    retryContract() {
      this.selectContract(this.contract.id);
    }
    nextContract() {
      const nextId = this.contract.id < CONTRACTS.length ? this.contract.id + 1 : 1;
      this.selectContract(nextId);
    }
    setPaused(p) {
      this.paused = p;
    }
    proceedFromInvestigation() {
      if (this.phase !== "investigate") return;
      if (this.borings.filter((b) => b.complete).length < this.contract.requiredBorings) {
        this.callbacks?.onToast(`Drill at least ${this.contract.requiredBorings} core samples first!`);
        return;
      }
      sound.play("click");
      if (this.contract.hasFoundationPhase) {
        this.enterFoundationPhase();
      } else if (this.contract.hasTbmPhase) {
        this.enterTbmPhase();
      }
    }
    setFoundationKind(kind) {
      if (this.phase !== "foundation" || this.quakeRunning) return;
      const fp = this.foundations.get(this.selectedSlotId);
      if (!fp) return;
      const prevCost = this.getFoundationCost(fp);
      const nextDepth = kind === "shallow" ? 6 : Math.max(fp.depthM, 26);
      const candidate = { ...fp, kind, depthM: nextDepth };
      const nextCost = this.getFoundationCost(candidate);
      if (this.budget + prevCost - nextCost < 0) {
        sound.play("alarm");
        this.callbacks?.onToast("Not enough budget for this foundation!");
        return;
      }
      this.budget = this.budget + prevCost - nextCost;
      this.foundations.set(this.selectedSlotId, candidate);
      sound.play("place");
      if (kind === "piles") {
        this.callbacks?.onConceptTrigger("deep_piles");
      }
      this.syncFoundationUi();
      this.updateTutorialText();
      this.emitState();
    }
    toggleDrainageColumns() {
      if (this.phase !== "foundation" || this.quakeRunning) return;
      const fp = this.foundations.get(this.selectedSlotId);
      if (!fp) return;
      const prevCost = this.getFoundationCost(fp);
      const candidate = { ...fp, hasDrainage: !fp.hasDrainage };
      const nextCost = this.getFoundationCost(candidate);
      if (this.budget + prevCost - nextCost < 0) {
        sound.play("alarm");
        this.callbacks?.onToast("Not enough budget for drainage columns!");
        return;
      }
      this.budget = this.budget + prevCost - nextCost;
      this.foundations.set(this.selectedSlotId, candidate);
      sound.play("place");
      if (candidate.hasDrainage) {
        this.callbacks?.onConceptTrigger("drainage_columns");
      }
      this.syncFoundationUi();
      this.updateTutorialText();
      this.emitState();
    }
    adjustPileDepth(deltaM) {
      if (this.phase !== "foundation" || this.quakeRunning) return;
      const fp = this.foundations.get(this.selectedSlotId);
      if (!fp || fp.kind !== "piles") {
        this.callbacks?.onToast("Switch to Bedrock Piles to adjust pile depth!");
        return;
      }
      fp.depthM = import_phaser.default.Math.Clamp(fp.depthM + deltaM, 12, 36);
      sound.play("click", { rate: deltaM > 0 ? 1.1 : 0.92 });
      this.syncFoundationUi();
    }
    runEarthquakeTest() {
      if (this.phase !== "foundation" || this.quakeRunning) return;
      this.quakeRunning = true;
      this.quakeDone = false;
      this.quakeTimer = 3.6;
      this.callbacks?.onConceptTrigger("liquefaction");
      sound.play("quake");
      this.cameras.main.shake(3400, 8e-3);
      for (const slot of this.contract.foundationSlots) {
        const fp = this.foundations.get(slot.id);
        if (!fp) continue;
        const bedrockM = getBedrockDepthAt(this.contract, slot.xNorm);
        const anchoredInBedrock = fp.kind === "piles" && fp.depthM >= bedrockM + 1.2;
        const needsDrainageToo = this.contract.quakeMagnitude >= 6.6;
        if (anchoredInBedrock && (!needsDrainageToo || fp.hasDrainage)) {
          fp.passed = true;
        } else if (fp.kind === "piles" && fp.depthM >= bedrockM - 2 && fp.hasDrainage) {
          fp.passed = true;
        } else {
          fp.passed = false;
        }
      }
      this.syncFoundationUi();
      this.callbacks?.onTutorialUpdate(
        `Magnitude ${this.contract.quakeMagnitude.toFixed(1)} Earthquake! Watch how loose wet sand behaves!`
      );
    }
    // TBM Controls
    setSteerInput(dir) {
      this.steerDir = dir;
    }
    setPressureInput(dir) {
      this.pressDir = dir;
    }
    nudgePressure(delta) {
      if (this.phase !== "tbm") return;
      this.tbm.chamberPressure = import_phaser.default.Math.Clamp(
        Math.round((this.tbm.chamberPressure + delta) * 10) / 10,
        0.5,
        6
      );
      sound.play("click", { rate: delta > 0 ? 1.08 : 0.92 });
      this.callbacks?.onTbmUiSync({ ...this.tbm });
    }
    toggleTbmMoving() {
      if (this.phase !== "tbm") return;
      if (this.tbm.blowoutActive || this.tbm.flooding > 15) {
        sound.play("alarm");
        this.callbacks?.onToast("Seal bulkhead and drain flooded chamber before boring!");
        return;
      }
      this.tbm.moving = !this.tbm.moving;
      sound.play("click");
      this.callbacks?.onTbmUiSync({ ...this.tbm });
    }
    triggerSonarPing() {
      if (this.phase !== "tbm") return;
      if (this.tbm.sonarCooldown > 0) return;
      this.tbm.sonarCooldown = 1.6;
      const tx = this.xNormToPx(this.tbm.xNorm) + 28;
      const ty = this.depthToPx(this.tbm.depthM);
      this.sonarWaves.push({
        x: tx,
        y: ty,
        radius: 12,
        maxRadius: Math.max(190, this.layout.plotW * 0.34),
        alpha: 1
      });
      sound.play("sonar");
      this.callbacks?.onConceptTrigger("sonar_pockets");
      let foundAny = false;
      for (const wp of this.waterPockets) {
        const dx = wp.xNorm - this.tbm.xNorm;
        if (dx > -0.04 && dx < 0.36) {
          if (!wp.revealed) {
            wp.revealed = true;
            foundAny = true;
            this.score += 50;
          }
        }
      }
      this.revealedZones.push({ xNorm: Math.min(1, this.tbm.xNorm + 0.18), halfWidthNorm: 0.16 });
      if (foundAny) {
        this.callbacks?.onToast("Sonar detected a pressurized water pocket ahead! Steer around it.");
      }
      this.emitState();
    }
    sealBulkhead() {
      if (this.phase !== "tbm" || !this.tbm.blowoutActive) return;
      if (this.tbm.bulkheadSealed) return;
      this.tbm.bulkheadSealed = true;
      sound.play("bulkhead");
      this.callbacks?.onToast("Bulkhead sealed! Now activate Pump Water to drain the chamber.");
      this.callbacks?.onTbmUiSync({ ...this.tbm });
    }
    toggleDewateringPump() {
      if (this.phase !== "tbm") return;
      if (!this.tbm.bulkheadSealed && this.tbm.blowoutActive) {
        sound.play("alarm");
        this.callbacks?.onToast("Seal the Bulkhead first so more water stops rushing in!");
        return;
      }
      if (this.tbm.flooding <= 0) return;
      this.tbm.pumpActive = !this.tbm.pumpActive;
      sound.play("pump");
      this.callbacks?.onTbmUiSync({ ...this.tbm });
    }
    getSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.max(0, Math.ceil(this.integrity / 34)),
        contractId: this.contract.id,
        contractName: this.contract.name,
        phase: this.phase,
        budget: this.budget,
        integrity: Math.round(this.integrity),
        boringsCompleted: this.borings.filter((b) => b.complete).length,
        boringsRequired: this.contract.requiredBorings,
        tbmProgress: this.contract.hasTbmPhase ? Math.round(
          import_phaser.default.Math.Clamp(
            (this.tbm.xNorm - 0.08) / Math.max(0.01, (this.contract.tbmTargetXNorm ?? 0.9) - 0.08),
            0,
            1
          ) * 100
        ) : 0,
        player: {
          x: Math.round(this.phase === "tbm" ? this.xNormToPx(this.tbm.xNorm) : this.xNormToPx(this.drillRigXNorm)),
          y: Math.round(this.phase === "tbm" ? this.depthToPx(this.tbm.depthM) : this.layout.surfaceY)
        }
      };
    }
    simStep(seconds) {
      const dt = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / dt));
      for (let i = 0; i < steps; i++) {
        this.stepSimulation(dt);
      }
      this.renderCrossSection();
    }
    // ===== Contract & Phase Setup =====
    loadContract(contractId, triggerIntroConcept) {
      const idx = Math.max(0, CONTRACTS.findIndex((c) => c.id === contractId));
      this.contractIndex = idx;
      this.contract = CONTRACTS[idx];
      this.phase = "investigate";
      this.budget = this.contract.budget;
      this.integrity = 100;
      this.borings = [];
      this.revealedZones = [{ xNorm: 0.06, halfWidthNorm: 0.06 }];
      this.waterPockets = this.contract.waterPockets.map((wp) => ({
        ...wp,
        revealed: false,
        breached: false,
        drained: 0
      }));
      this.foundations.clear();
      this.sinkholes = [];
      this.quakeRunning = false;
      this.quakeDone = false;
      this.quakeTimer = 0;
      this.activeDrillingBoring = null;
      this.drillRigXNorm = 0.16;
      this.drillRigTargetXNorm = 0.16;
      this.tbm = this.createInitialTbm(this.contract);
      this.tunnelPath = [];
      this.sonarWaves = [];
      this.particles = [];
      this.structureSprites.forEach((s) => s.destroy());
      this.structureSprites.clear();
      for (const slot of this.contract.foundationSlots) {
        const sprite = this.add.image(0, 0, slot.structure).setOrigin(0.5, 0.96).setDepth(6).setVisible(false);
        this.structureSprites.set(slot.id, sprite);
        this.foundations.set(slot.id, {
          slotId: slot.id,
          kind: "shallow",
          depthM: 6,
          hasDrainage: false,
          tiltDeg: 0,
          sinkM: 0,
          passed: null
        });
      }
      this.selectedSlotId = this.contract.foundationSlots[0]?.id ?? "";
      this.drillRigSprite.setVisible(true);
      this.tbmSprite.setVisible(false);
      this.portalLabel.setVisible(false);
      this.targetLabel.setVisible(false);
      this.positionStaticSprites();
      this.updateTutorialText();
      this.emitState();
      void triggerIntroConcept;
    }
    enterFoundationPhase() {
      this.phase = "foundation";
      this.drillRigSprite.setVisible(false);
      this.structureSprites.forEach((s) => s.setVisible(true));
      for (const slot of this.contract.foundationSlots) {
        this.budget = Math.max(0, this.budget - COST_SHALLOW);
      }
      this.positionStaticSprites();
      this.syncFoundationUi();
      this.updateTutorialText();
      this.emitState();
      this.callbacks?.onConceptTrigger("deep_piles");
    }
    enterTbmPhase() {
      this.phase = "tbm";
      this.drillRigSprite.setVisible(false);
      this.tbm = this.createInitialTbm(this.contract);
      this.tbm.active = true;
      this.tbm.moving = false;
      this.tunnelPath = [{ xNorm: this.tbm.xNorm, depthM: this.tbm.depthM }];
      this.tbmSprite.setVisible(true);
      this.portalLabel.setVisible(true);
      this.targetLabel.setVisible(true);
      this.revealedZones.push({ xNorm: 0.1, halfWidthNorm: 0.1 });
      this.positionStaticSprites();
      this.callbacks?.onTbmUiSync({ ...this.tbm });
      this.updateTutorialText();
      this.emitState();
      this.callbacks?.onConceptTrigger("tbm_pressure");
    }
    getFoundationCost(fp) {
      const base = fp.kind === "piles" ? COST_PILES : COST_SHALLOW;
      return base + (fp.hasDrainage ? COST_DRAINAGE : 0);
    }
    syncFoundationUi() {
      const slots = this.contract.foundationSlots.map((s) => ({
        id: s.id,
        label: s.label,
        placement: this.foundations.get(s.id),
        bedrockDepthM: Math.round(getBedrockDepthAt(this.contract, s.xNorm))
      }));
      this.callbacks?.onFoundationUiSync(slots, this.selectedSlotId, this.quakeRunning);
    }
    updateTutorialText() {
      if (this.screen !== "playing") {
        this.callbacks?.onTutorialUpdate(null);
        return;
      }
      if (this.contract.id === 1) {
        if (this.phase === "investigate") {
          const done = this.borings.filter((b) => b.complete).length;
          if (done === 0) {
            this.callbacks?.onTutorialUpdate(
              "Step 1: Tap or click anywhere on the ground to drill your first Core-Sample Boring!"
            );
          } else if (done < this.contract.requiredBorings) {
            this.callbacks?.onTutorialUpdate(
              "Step 2: Great! Hover/tap the revealed layers to read soil data, then drill 1 more core sample."
            );
          } else {
            this.callbacks?.onTutorialUpdate(
              'Step 3: Underground strata mapped! Click "Proceed to Engineering \u2192" to design the bridge foundations.'
            );
          }
        } else if (this.phase === "foundation" && !this.quakeRunning) {
          const allAnchored = this.contract.foundationSlots.every((s) => {
            const fp = this.foundations.get(s.id);
            return fp && fp.kind === "piles" && fp.depthM >= getBedrockDepthAt(this.contract, s.xNorm);
          });
          if (!allAnchored) {
            this.callbacks?.onTutorialUpdate(
              "Step 4: Tap each Bridge Pier, switch to Bedrock Piles, and set Pile Depth into gray Granite Bedrock!"
            );
          } else {
            this.callbacks?.onTutorialUpdate(
              'Step 5: Both piers are anchored to Bedrock! Click "Run Earthquake Test" to test against liquefaction!'
            );
          }
        }
      } else if (this.phase === "tbm") {
        if (this.tbm.blowoutActive && !this.tbm.bulkheadSealed) {
          this.callbacks?.onTutorialUpdate(
            'BLOWOUT! Press "Seal Bulkhead" (B) immediately to stop pressurized water from flooding the tunnel!'
          );
        } else if (this.tbm.flooding > 5) {
          this.callbacks?.onTutorialUpdate(
            'Bulkhead sealed! Press "Pump Water" (P) to drain the flooded chamber down to 0%.'
          );
        } else {
          this.callbacks?.onTutorialUpdate(
            "Use Sonar Ping (Space) to spot water pockets, match Earth Pressure to the green zone, and Bore \u25B6 to the Target Station!"
          );
        }
      } else if (this.phase === "foundation" && this.contract.id === 3 && !this.quakeRunning) {
        this.callbacks?.onTutorialUpdate(
          "Magnitude 6.8 Zone: Anchor the Metro Station with Bedrock Piles AND add Drainage Columns!"
        );
      } else {
        this.callbacks?.onTutorialUpdate(null);
      }
    }
    // ===== Pointer & Interaction Handlers =====
    handleCanvasPointerDown(ptr) {
      const xNorm = this.pxToXNorm(ptr.x);
      const depthM = this.pxToDepth(ptr.y);
      if (this.phase === "investigate") {
        if (xNorm >= 0.04 && xNorm <= 0.96 && ptr.y >= this.layout.surfaceY - 80 && ptr.y <= this.layout.bottomY) {
          this.startCoreBoring(xNorm);
        }
        this.updateHoverTooltip(ptr.x, ptr.y);
        return;
      }
      if (this.phase === "foundation" && !this.quakeRunning) {
        let closestId = "";
        let bestDist = 90;
        for (const slot of this.contract.foundationSlots) {
          const sx = this.xNormToPx(slot.xNorm);
          const d = Math.abs(ptr.x - sx);
          if (d < bestDist) {
            bestDist = d;
            closestId = slot.id;
          }
        }
        if (closestId) {
          this.selectedSlotId = closestId;
          sound.play("click");
          this.syncFoundationUi();
        }
        this.updateHoverTooltip(ptr.x, ptr.y);
        return;
      }
      if (this.phase === "tbm") {
        if (ptr.y >= this.layout.surfaceY && ptr.y <= this.layout.bottomY) {
          this.dragSteering = true;
          this.dragLastY = ptr.y;
        }
        this.updateHoverTooltip(ptr.x, ptr.y);
      }
    }
    startCoreBoring(xNorm) {
      if (this.activeDrillingBoring) {
        this.callbacks?.onToast("Drill rig is currently coring...");
        return;
      }
      if (this.borings.some((b) => Math.abs(b.xNorm - xNorm) < 0.07)) {
        this.callbacks?.onToast("Pick a new spot along the cross-section to map more ground!");
        return;
      }
      if (this.budget < COST_BORING) {
        sound.play("alarm");
        this.callbacks?.onToast("Budget too low for another boring.");
        return;
      }
      this.budget -= COST_BORING;
      const boring = {
        id: `bore_${this.borings.length + 1}`,
        xNorm,
        currentDepthM: 0,
        maxDepthM: 38,
        complete: false
      };
      this.borings.push(boring);
      this.activeDrillingBoring = boring;
      this.drillRigTargetXNorm = xNorm;
      sound.play("drill");
      this.emitState();
    }
    updateHoverTooltip(px, py) {
      if (py < this.layout.surfaceY || py > this.layout.bottomY || px < this.layout.left || px > this.layout.right) {
        this.callbacks?.onTooltipChange(null);
        return;
      }
      const xNorm = this.pxToXNorm(px);
      const depthM = this.pxToDepth(py);
      const revealed = this.phase === "foundation" || this.revealedZones.some((z) => Math.abs(z.xNorm - xNorm) <= z.halfWidthNorm);
      if (!revealed) {
        this.callbacks?.onTooltipChange(null);
        return;
      }
      let stratum = getStratumAt(this.contract, xNorm, depthM);
      for (const wp of this.waterPockets) {
        if (!wp.revealed) continue;
        const dx = (xNorm - wp.xNorm) / wp.radiusXNorm;
        const dy = (depthM - wp.depthM) / wp.radiusM;
        if (dx * dx + dy * dy <= 1.1) {
          stratum = "water_pocket";
          break;
        }
      }
      if (!this.inspectedSoilOnce) {
        this.inspectedSoilOnce = true;
      }
      this.callbacks?.onTooltipChange({
        visible: true,
        screenX: px,
        screenY: py,
        stratum: STRATA_INFO[stratum],
        depthM: Math.round(depthM)
      });
    }
    // ===== Main Update Loop =====
    update(_time, deltaMs) {
      const dt = Math.min(0.05, deltaMs / 1e3);
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.renderCrossSection();
    }
    stepSimulation(dt) {
      this.elapsed += dt;
      if (this.skyImg) {
        this.skyImg.tilePositionX += dt * 7;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.sonarWaves.length - 1; i >= 0; i--) {
        const w = this.sonarWaves[i];
        w.radius += 260 * dt;
        w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);
        if (w.radius >= w.maxRadius) this.sonarWaves.splice(i, 1);
      }
      if (this.screen !== "playing") return;
      if (this.phase === "investigate") {
        if (!this.activeDrillingBoring && this.keys) {
          let drive = 0;
          if (this.keys.left.isDown || this.keys.a.isDown) drive -= 1;
          if (this.keys.right.isDown || this.keys.d.isDown) drive += 1;
          if (drive !== 0) {
            this.drillRigXNorm = import_phaser.default.Math.Clamp(this.drillRigXNorm + drive * dt * 0.42, 0.06, 0.94);
            this.drillRigTargetXNorm = this.drillRigXNorm;
            this.emitState();
          }
          if (import_phaser.default.Input.Keyboard.JustDown(this.keys.space)) {
            this.startCoreBoring(this.drillRigXNorm);
          }
        }
        const diff = this.drillRigTargetXNorm - this.drillRigXNorm;
        if (Math.abs(diff) > 4e-3) {
          this.drillRigXNorm += Math.sign(diff) * Math.min(Math.abs(diff), dt * 0.45);
        } else if (this.activeDrillingBoring) {
          this.activeDrillingBoring.currentDepthM += dt * 28;
          if (Math.random() < 0.55) {
            this.particles.push({
              x: this.xNormToPx(this.activeDrillingBoring.xNorm) + import_phaser.default.Math.Between(-5, 5),
              y: this.depthToPx(this.activeDrillingBoring.currentDepthM),
              vx: import_phaser.default.Math.Between(-28, 28),
              vy: import_phaser.default.Math.Between(-45, -10),
              life: 0.35,
              maxLife: 0.35,
              color: 15123083,
              radius: 2.5
            });
          }
          if (this.activeDrillingBoring.currentDepthM >= this.activeDrillingBoring.maxDepthM) {
            this.activeDrillingBoring.currentDepthM = this.activeDrillingBoring.maxDepthM;
            this.activeDrillingBoring.complete = true;
            const bx = this.activeDrillingBoring.xNorm;
            this.revealedZones.push({ xNorm: bx, halfWidthNorm: 0.18 });
            for (const wp of this.waterPockets) {
              if (Math.abs(wp.xNorm - bx) <= 0.19) {
                wp.revealed = true;
              }
            }
            this.score += 100;
            this.activeDrillingBoring = null;
            sound.play("sample");
            this.callbacks?.onConceptTrigger("core_sampling");
            this.updateTutorialText();
            this.emitState();
          }
        }
        this.positionStaticSprites();
      }
      if (this.phase === "foundation" && this.quakeRunning) {
        this.quakeTimer -= dt;
        for (const slot of this.contract.foundationSlots) {
          const fp = this.foundations.get(slot.id);
          if (!fp) continue;
          if (fp.passed === false) {
            fp.tiltDeg = import_phaser.default.Math.Linear(fp.tiltDeg, slot.xNorm < 0.5 ? -18 : 17, dt * 1.4);
            fp.sinkM = import_phaser.default.Math.Linear(fp.sinkM, 4.2, dt * 1.3);
          }
          if (!fp.hasDrainage && Math.random() < 0.35) {
            this.particles.push({
              x: this.xNormToPx(slot.xNorm) + import_phaser.default.Math.Between(-42, 42),
              y: this.depthToPx(import_phaser.default.Math.FloatBetween(7, 16)),
              vx: import_phaser.default.Math.Between(-10, 10),
              vy: import_phaser.default.Math.Between(-40, -18),
              life: 0.55,
              maxLife: 0.55,
              color: 7330295,
              radius: 3
            });
          }
        }
        this.positionStaticSprites();
        if (this.quakeTimer <= 0 && !this.quakeDone) {
          this.quakeDone = true;
          this.quakeRunning = false;
          this.finishEarthquakeEvaluation();
        }
      }
      if (this.phase === "tbm") {
        this.stepTbm(dt);
      }
    }
    finishEarthquakeEvaluation() {
      const allPassed = this.contract.foundationSlots.every((s) => this.foundations.get(s.id)?.passed === true);
      if (allPassed) {
        this.score += 350 + this.budget * 2;
        sound.play("success");
        if (this.contract.hasTbmPhase) {
          this.callbacks?.onToast("Station stabilized! Launching Tunnel Boring Machine phase!");
          this.time.delayedCall(900, () => {
            this.enterTbmPhase();
          });
        } else {
          this.phase = "complete";
          this.emitState();
          this.callbacks?.onContractResult(
            true,
            `${this.contract.name} Certified Safe!`,
            "Your deep bedrock-anchored foundations resisted the Magnitude " + this.contract.quakeMagnitude.toFixed(1) + " earthquake even as the surrounding loose wet sand liquefied!",
            `Budget Remaining: $${this.budget}k \u2022 Structural Safety: 100% \u2022 Score: ${this.score}`
          );
        }
      } else {
        this.integrity = Math.max(20, this.integrity - 45);
        sound.play("alarm");
        this.emitState();
        const needsDrain = this.contract.quakeMagnitude >= 6.6;
        this.callbacks?.onContractResult(
          false,
          "Liquefaction Failure!",
          needsDrain ? "During the strong 6.8 earthquake, water-saturated loose sand turned into quicksand! Anchor Bedrock Piles deep into gray Granite AND add Drainage Columns." : "The shallow or under-depth footing sank into liquefied loose wet sand! Retry and drive Bedrock Piles all the way down into solid gray Granite Bedrock.",
          "Tip: Hover or tap soil layers to check the exact depth of Granite Bedrock before testing."
        );
      }
    }
    stepTbm(dt) {
      if (this.tbm.sonarCooldown > 0) {
        this.tbm.sonarCooldown = Math.max(0, this.tbm.sonarCooldown - dt);
      }
      let kbSteer = 0;
      let kbPress = 0;
      if (this.keys) {
        if (this.keys.up.isDown || this.keys.w.isDown) kbSteer -= 1;
        if (this.keys.down.isDown || this.keys.s.isDown) kbSteer += 1;
        if (this.keys.left.isDown || this.keys.a.isDown) kbPress -= 1;
        if (this.keys.right.isDown || this.keys.d.isDown) kbPress += 1;
        if (import_phaser.default.Input.Keyboard.JustDown(this.keys.space)) this.triggerSonarPing();
        if (import_phaser.default.Input.Keyboard.JustDown(this.keys.b)) this.sealBulkhead();
        if (import_phaser.default.Input.Keyboard.JustDown(this.keys.p)) this.toggleDewateringPump();
      }
      const steer = this.steerDir !== 0 ? this.steerDir : kbSteer;
      const press = this.pressDir !== 0 ? this.pressDir : kbPress;
      if (press !== 0) {
        this.tbm.chamberPressure = import_phaser.default.Math.Clamp(this.tbm.chamberPressure + press * dt * 1.45, 0.5, 6);
      }
      this.tbm.targetPressure = this.computeTargetPressure(this.contract, this.tbm.xNorm, this.tbm.depthM);
      if (this.tbm.blowoutActive) {
        this.tbm.moving = false;
        if (!this.tbm.bulkheadSealed) {
          this.tbm.flooding = Math.min(100, this.tbm.flooding + dt * 16);
          this.integrity = Math.max(0, this.integrity - dt * 5.5);
          if (Math.random() < 0.7) {
            this.particles.push({
              x: this.xNormToPx(this.tbm.xNorm) + 22,
              y: this.depthToPx(this.tbm.depthM) + import_phaser.default.Math.Between(-10, 10),
              vx: import_phaser.default.Math.Between(-110, -35),
              vy: import_phaser.default.Math.Between(-45, 45),
              life: 0.45,
              maxLife: 0.45,
              color: 6281471,
              radius: 3.5
            });
          }
        } else if (this.tbm.pumpActive) {
          this.tbm.flooding = Math.max(0, this.tbm.flooding - dt * 26);
          this.pumpSfxAccum += dt;
          if (this.pumpSfxAccum >= 0.48) {
            this.pumpSfxAccum = 0;
            sound.play("pump", { volume: 0.5 });
          }
          if (this.tbm.flooding <= 0.1) {
            this.tbm.flooding = 0;
            this.tbm.blowoutActive = false;
            this.tbm.bulkheadSealed = false;
            this.tbm.pumpActive = false;
            sound.play("sample");
            this.callbacks?.onToast("Chamber drained! Resume boring when ready.");
            this.updateTutorialText();
          }
        }
        if (this.tbm.flooding >= 99.5 || this.integrity <= 0) {
          this.failTbm("Tunnel Chamber Flooded!", "Water overwhelmed the TBM shield. Remember: Seal the Bulkhead (B) first, then run the Dewatering Pump (P)!");
          return;
        }
      }
      if (this.tbm.moving && !this.tbm.blowoutActive) {
        const stratum = getStratumAt(this.contract, this.tbm.xNorm, this.tbm.depthM);
        const speedMult = stratum === "granite" ? 0.65 : stratum === "clay" ? 1 : 0.9;
        this.tbm.xNorm += dt * 0.036 * speedMult;
        if (steer !== 0) {
          this.tbm.depthM = import_phaser.default.Math.Clamp(this.tbm.depthM + steer * dt * 6.5, 10, 36);
          this.tbm.pitchDeg = import_phaser.default.Math.Linear(this.tbm.pitchDeg, steer * 16, dt * 8);
        } else {
          this.tbm.pitchDeg = import_phaser.default.Math.Linear(this.tbm.pitchDeg, 0, dt * 6);
        }
        const lastZone = this.revealedZones[this.revealedZones.length - 1];
        if (!lastZone || Math.abs(lastZone.xNorm - this.tbm.xNorm) > 0.05) {
          this.revealedZones.push({ xNorm: this.tbm.xNorm + 0.04, halfWidthNorm: 0.09 });
        }
        const lastNode = this.tunnelPath[this.tunnelPath.length - 1];
        if (!lastNode || Math.abs(lastNode.xNorm - this.tbm.xNorm) > 0.012) {
          this.tunnelPath.push({ xNorm: this.tbm.xNorm, depthM: this.tbm.depthM });
        }
        this.tbmSfxAccum += dt;
        if (this.tbmSfxAccum >= 0.42) {
          this.tbmSfxAccum = 0;
          sound.play("tbm", { volume: 0.38 });
        }
        const pDiff = this.tbm.chamberPressure - this.tbm.targetPressure;
        if (pDiff < -0.75) {
          const rate = stratum === "loose_wet_sand" ? 14 : 7.5;
          this.tbm.sinkholeDamage = Math.min(100, this.tbm.sinkholeDamage + dt * rate);
          this.integrity = Math.max(0, this.integrity - dt * rate * 0.7);
          this.recordSinkhole(this.tbm.xNorm, dt * 16);
        } else if (pDiff > 0.95) {
          this.integrity = Math.max(0, this.integrity - dt * 7.5);
        }
        if (this.tbm.depthM < 13.5 && stratum === "loose_wet_sand") {
          this.tbm.sinkholeDamage = Math.min(100, this.tbm.sinkholeDamage + dt * 12);
          this.integrity = Math.max(0, this.integrity - dt * 9);
          this.recordSinkhole(this.tbm.xNorm, dt * 18);
        }
        for (const wp of this.waterPockets) {
          if (wp.breached) continue;
          const dx = (this.tbm.xNorm - wp.xNorm) / (wp.radiusXNorm * 0.95);
          const dy = (this.tbm.depthM - wp.depthM) / (wp.radiusM * 0.95);
          if (dx * dx + dy * dy <= 1) {
            wp.revealed = true;
            wp.breached = true;
            this.triggerBlowout();
            break;
          }
        }
        if (this.integrity <= 0) {
          this.failTbm(
            "Surface Sinkhole Collapse!",
            "Ground settlement above the tunnel exceeded safe limits. Keep TBM Earth-Pressure inside the green target band and stay deeper than loose riverbed sand!"
          );
          return;
        }
        const targetX = this.contract.tbmTargetXNorm ?? 0.9;
        if (this.tbm.xNorm >= targetX) {
          this.tbm.moving = false;
          this.tbm.reachedGoal = true;
          this.phase = "complete";
          this.score += 500 + Math.round(this.integrity * 3);
          sound.play("success");
          this.emitState();
          this.callbacks?.onContractResult(
            true,
            `${this.contract.name} Breakthrough!`,
            "Your Tunnel Boring Machine safely reached the East Subway Station beneath the riverbed without causing a surface sinkhole!",
            `Safety Integrity: ${Math.round(this.integrity)}% \u2022 Budget Left: $${this.budget}k \u2022 Total Score: ${this.score}`
          );
          return;
        }
      }
      this.positionStaticSprites();
      this.uiSyncAccum += dt;
      if (this.uiSyncAccum >= 0.08) {
        this.uiSyncAccum = 0;
        this.callbacks?.onTbmUiSync({ ...this.tbm });
        this.emitState();
      }
    }
    triggerBlowout() {
      this.tbm.blowoutActive = true;
      this.tbm.moving = false;
      this.tbm.bulkheadSealed = false;
      this.tbm.pumpActive = false;
      this.tbm.flooding = Math.max(this.tbm.flooding, 18);
      sound.play("water");
      sound.play("alarm");
      this.cameras.main.shake(450, 9e-3);
      this.callbacks?.onConceptTrigger("blowout_recovery");
      this.updateTutorialText();
      this.callbacks?.onTbmUiSync({ ...this.tbm });
    }
    failTbm(title, body) {
      this.tbm.moving = false;
      this.screen = "gameover";
      sound.play("alarm");
      this.emitState();
      this.callbacks?.onContractResult(
        false,
        title,
        body,
        `Progress Reached: ${this.getSnapshot().tbmProgress}% \u2022 Try using Sonar Pings frequently and matching Chamber Pressure!`
      );
    }
    recordSinkhole(xNorm, amountPx) {
      const existing = this.sinkholes.find((s) => Math.abs(s.xNorm - xNorm) < 0.04);
      if (existing) {
        existing.depthPx = Math.min(26, existing.depthPx + amountPx);
      } else {
        this.sinkholes.push({ xNorm, depthPx: amountPx });
      }
    }
    computeTargetPressure(contract, xNorm, depthM) {
      let p = 0.8 + depthM * 0.095;
      if (contract.riverRange && xNorm >= contract.riverRange[0] && xNorm <= contract.riverRange[1]) {
        p += 0.65;
      }
      const stratum = getStratumAt(contract, xNorm, depthM);
      if (stratum === "loose_wet_sand") p += 0.35;
      if (stratum === "granite") p -= 0.45;
      return Math.round(import_phaser.default.Math.Clamp(p, 1, 5.2) * 10) / 10;
    }
    // ===== Positioning & Rendering =====
    positionStaticSprites() {
      if (!this.layout) return;
      const rigScale = import_phaser.default.Math.Clamp(this.layout.plotW / 1800, 0.24, 0.36);
      this.drillRigSprite.setScale(rigScale);
      this.drillRigSprite.setPosition(this.xNormToPx(this.drillRigXNorm), this.layout.surfaceY + 2);
      for (const slot of this.contract.foundationSlots) {
        const sprite = this.structureSprites.get(slot.id);
        const fp = this.foundations.get(slot.id);
        if (!sprite || !fp) continue;
        const sx = this.xNormToPx(slot.xNorm);
        const sy = this.layout.surfaceY + 4 + fp.sinkM * this.layout.pxPerM;
        const baseScale = slot.structure === "subway_station" ? 0.56 : 0.44;
        const responsiveScale = baseScale * import_phaser.default.Math.Clamp(this.layout.width / 1150, 0.65, 1.05);
        sprite.setScale(responsiveScale);
        sprite.setPosition(sx, sy);
        sprite.setAngle(fp.tiltDeg);
      }
      if (this.tbmSprite) {
        const tbmScale = import_phaser.default.Math.Clamp(this.layout.pxPerM / 34, 0.16, 0.28);
        this.tbmSprite.setScale(tbmScale);
        this.tbmSprite.setPosition(this.xNormToPx(this.tbm.xNorm), this.depthToPx(this.tbm.depthM));
        this.tbmSprite.setAngle(this.tbm.pitchDeg);
      }
      if (this.portalLabel && this.targetLabel) {
        this.portalLabel.setPosition(this.xNormToPx(0.08), this.depthToPx(this.contract.tbmStartDepthM ?? 21) - 24);
        this.targetLabel.setPosition(
          this.xNormToPx(this.contract.tbmTargetXNorm ?? 0.88),
          this.depthToPx(this.contract.tbmTargetDepthM ?? 22) - 28
        );
      }
    }
    renderCrossSection() {
      const g = this.bgGraphics;
      const fg = this.fogGraphics;
      const fx = this.fxGraphics;
      g.clear();
      fg.clear();
      fx.clear();
      const { left, right, plotW, surfaceY, bottomY, plotH, pxPerM } = this.layout;
      const samples = 24;
      for (const band of this.contract.strata) {
        const info = STRATA_INFO[band.type];
        g.fillStyle(info.colorNum, 1);
        g.beginPath();
        for (let i = 0; i <= samples; i++) {
          const xn = i / samples;
          const px = left + xn * plotW;
          const py = surfaceY + sampleProfile(band.topProfile, xn) * pxPerM;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        for (let i = samples; i >= 0; i--) {
          const xn = i / samples;
          const px = left + xn * plotW;
          const py = surfaceY + sampleProfile(band.bottomProfile, xn) * pxPerM;
          g.lineTo(px, py);
        }
        g.closePath();
        g.fillPath();
        g.lineStyle(1.5, 1780280, 0.55);
        g.beginPath();
        for (let i = 0; i <= samples; i++) {
          const xn = i / samples;
          const px = left + xn * plotW;
          const py = surfaceY + sampleProfile(band.topProfile, xn) * pxPerM;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.strokePath();
        this.drawStratumTexture(g, band.type, band.topProfile, band.bottomProfile);
      }
      if (this.contract.riverRange && this.contract.riverDepthM) {
        const [r0, r1] = this.contract.riverRange;
        const rSamples = 18;
        g.fillStyle(2982581, 0.92);
        g.beginPath();
        g.moveTo(left + r0 * plotW, surfaceY + 2);
        for (let i = 0; i <= rSamples; i++) {
          const u = i / rSamples * 2 - 1;
          const xn = r0 + i / rSamples * (r1 - r0);
          const depth = this.contract.riverDepthM * Math.max(0, 1 - u * u);
          g.lineTo(left + xn * plotW, surfaceY + depth * pxPerM);
        }
        g.lineTo(left + r1 * plotW, surfaceY + 2);
        g.closePath();
        g.fillPath();
        g.lineStyle(2, 11069183, 0.75);
        const rx0 = left + r0 * plotW;
        const rx1 = left + r1 * plotW;
        for (let rx = rx0 + 10; rx < rx1 - 16; rx += 32) {
          const wave = Math.sin(this.elapsed * 3.2 + rx * 0.06) * 2;
          g.lineBetween(rx, surfaceY + 4 + wave, rx + 14, surfaceY + 4 - wave);
        }
      }
      g.lineStyle(4, 5209402, 1);
      g.beginPath();
      for (let i = 0; i <= 48; i++) {
        const xn = i / 48;
        const inRiver = this.contract.riverRange && xn > this.contract.riverRange[0] && xn < this.contract.riverRange[1];
        if (inRiver) continue;
        let sinkOffset = 0;
        for (const sh of this.sinkholes) {
          const dist = Math.abs(xn - sh.xNorm);
          if (dist < 0.05) {
            sinkOffset += sh.depthPx * (1 - dist / 0.05);
          }
        }
        const px = left + xn * plotW;
        const py = surfaceY + sinkOffset;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.strokePath();
      for (const wp of this.waterPockets) {
        if (!wp.revealed && this.screen === "playing") continue;
        const cx = this.xNormToPx(wp.xNorm);
        const cy = this.depthToPx(wp.depthM);
        const rx = wp.radiusXNorm * plotW;
        const ry = wp.radiusM * pxPerM;
        const pulse = 1 + Math.sin(this.elapsed * 4.5) * 0.05;
        g.fillStyle(wp.breached ? 1989752 : 2465492, 0.88);
        g.fillEllipse(cx, cy, rx * 2 * pulse, ry * 2 * pulse);
        g.lineStyle(2, wp.breached ? 16743291 : 10416383, 0.95);
        g.strokeEllipse(cx, cy, rx * 2 * pulse, ry * 2 * pulse);
      }
      for (const b of this.borings) {
        const bx = this.xNormToPx(b.xNorm);
        const botY = this.depthToPx(b.currentDepthM);
        fx.lineStyle(4, 1780280, 0.9);
        fx.lineBetween(bx, surfaceY, bx, botY);
        fx.lineStyle(2, 16240752, 0.95);
        fx.lineBetween(bx, surfaceY, bx, botY);
        fx.fillStyle(16033846, 1);
        fx.fillCircle(bx, surfaceY, 5);
      }
      if (this.phase === "foundation" || this.phase === "tbm" && this.contract.hasFoundationPhase || this.phase === "complete") {
        for (const slot of this.contract.foundationSlots) {
          const fp = this.foundations.get(slot.id);
          if (!fp) continue;
          const sx = this.xNormToPx(slot.xNorm);
          const bedrockM = getBedrockDepthAt(this.contract, slot.xNorm);
          const isSelected = this.phase === "foundation" && slot.id === this.selectedSlotId;
          if (isSelected) {
            fx.lineStyle(2.5, 16033846, 0.95);
            fx.strokeRect(sx - 44, surfaceY - 74, 88, 76);
          }
          if (fp.hasDrainage) {
            const drainDepthY = this.depthToPx(Math.min(bedrockM, 24));
            for (const dx of [-28, 28]) {
              fx.fillStyle(14279659, 0.85);
              fx.fillRect(sx + dx - 5, surfaceY + 4, 10, drainDepthY - surfaceY - 4);
              fx.lineStyle(1.5, 2852533, 0.9);
              fx.strokeRect(sx + dx - 5, surfaceY + 4, 10, drainDepthY - surfaceY - 4);
            }
          }
          if (fp.kind === "shallow") {
            fx.fillStyle(12174025, 1);
            fx.fillRect(sx - 24, surfaceY + 2, 48, 12);
            fx.lineStyle(1.5, 1780280, 1);
            fx.strokeRect(sx - 24, surfaceY + 2, 48, 12);
          } else {
            const tipY = this.depthToPx(fp.depthM);
            const anchored = fp.depthM >= bedrockM + 1;
            for (const dx of [-14, 14]) {
              fx.fillStyle(4676206, 1);
              fx.fillRect(sx + dx - 4, surfaceY + 2, 8, tipY - surfaceY - 2);
              fx.lineStyle(1.5, anchored ? 4707460 : 16033846, 1);
              fx.strokeRect(sx + dx - 4, surfaceY + 2, 8, tipY - surfaceY - 2);
              fx.fillStyle(anchored ? 4707460 : 16033846, 1);
              fx.fillCircle(sx + dx, tipY, 5);
            }
          }
        }
      }
      if (this.phase === "tbm" || this.phase === "complete" && this.contract.hasTbmPhase) {
        const tx = this.xNormToPx(this.contract.tbmTargetXNorm ?? 0.88);
        const ty = this.depthToPx(this.contract.tbmTargetDepthM ?? 22);
        fx.fillStyle(2596443, 0.32);
        fx.fillRoundedRect(tx - 16, ty - 24, 34, 48, 6);
        fx.lineStyle(2.5, 4707460, 0.95);
        fx.strokeRoundedRect(tx - 16, ty - 24, 34, 48, 6);
        if (this.tunnelPath.length > 1) {
          fx.lineStyle(Math.max(18, pxPerM * 2.7), 1911094, 1);
          fx.beginPath();
          this.tunnelPath.forEach((n, idx) => {
            const px = this.xNormToPx(n.xNorm);
            const py = this.depthToPx(n.depthM);
            if (idx === 0) fx.moveTo(px, py);
            else fx.lineTo(px, py);
          });
          fx.strokePath();
          fx.lineStyle(Math.max(12, pxPerM * 1.9), 3754846, 0.9);
          fx.beginPath();
          this.tunnelPath.forEach((n, idx) => {
            const px = this.xNormToPx(n.xNorm);
            const py = this.depthToPx(n.depthM);
            if (idx === 0) fx.moveTo(px, py);
            else fx.lineTo(px, py);
          });
          fx.strokePath();
        }
        if (this.tbm.bulkheadSealed) {
          const bx = this.xNormToPx(this.tbm.xNorm) + 18;
          const by = this.depthToPx(this.tbm.depthM);
          fx.fillStyle(15423319, 0.95);
          fx.fillRect(bx - 4, by - 16, 8, 32);
          fx.lineStyle(2, 16777215, 1);
          fx.strokeRect(bx - 4, by - 16, 8, 32);
        }
      }
      if (this.screen === "playing" && (this.phase === "investigate" || this.phase === "tbm")) {
        const cols = 48;
        const colW = plotW / cols;
        const fogAlpha = this.phase === "investigate" ? 0.78 : 0.42;
        fg.fillStyle(1253937, fogAlpha);
        let spanStart = -1;
        for (let i = 0; i <= cols; i++) {
          const unrevealed = i < cols && !this.revealedZones.some((z) => Math.abs(z.xNorm - (i + 0.5) / cols) <= z.halfWidthNorm);
          if (unrevealed && spanStart === -1) {
            spanStart = i;
          } else if (!unrevealed && spanStart !== -1) {
            const x0 = Math.floor(left + spanStart * colW);
            const x1 = Math.ceil(left + i * colW);
            fg.fillRect(x0, surfaceY + 4, x1 - x0, plotH - 4);
            spanStart = -1;
          }
        }
        fg.lineStyle(1, 6071508, 0.14);
        for (let d = 10; d < 40; d += 10) {
          const y = surfaceY + d * pxPerM;
          fg.lineBetween(left, y, right, y);
        }
      }
      for (const w of this.sonarWaves) {
        fx.lineStyle(3, 5760503, w.alpha);
        fx.beginPath();
        fx.arc(w.x, w.y, w.radius, -0.75, 0.75, false);
        fx.strokePath();
      }
      for (const p of this.particles) {
        fx.fillStyle(p.color, import_phaser.default.Math.Clamp(p.life / p.maxLife, 0, 1));
        fx.fillCircle(p.x, p.y, p.radius);
      }
      fx.lineStyle(2, 9357032, 0.55);
      fx.strokeRect(left, surfaceY, plotW, plotH);
    }
    drawStratumTexture(g, type, topProfile, bottomProfile) {
      const { left, plotW, surfaceY, pxPerM } = this.layout;
      const cols = 14;
      for (let i = 0; i < cols; i++) {
        const xn = (i + 0.5) / cols;
        const top = sampleProfile(topProfile, xn);
        const bot = sampleProfile(bottomProfile, xn);
        const midY = surfaceY + (top + bot) * 0.5 * pxPerM;
        const px = left + xn * plotW;
        if (type === "loose_wet_sand") {
          const wave = this.quakeRunning ? Math.sin(this.elapsed * 22 + i) * 6 : Math.sin(this.elapsed * 2.2 + i) * 1.5;
          g.fillStyle(this.quakeRunning ? 5952757 : 5679564, this.quakeRunning ? 0.85 : 0.45);
          g.fillCircle(px - 10 + wave, midY - 4, 2.4);
          g.fillCircle(px + 8 - wave, midY + 5, 2.4);
        } else if (type === "clay") {
          g.lineStyle(1.5, 7294529, 0.45);
          g.lineBetween(px - 16, midY - 3, px + 16, midY - 3);
          g.lineBetween(px - 10, midY + 5, px + 12, midY + 5);
        } else if (type === "dense_sand") {
          g.fillStyle(8149540, 0.45);
          g.fillCircle(px - 6, midY - 2, 1.8);
          g.fillCircle(px + 5, midY + 3, 1.8);
          g.fillCircle(px + 12, midY - 4, 1.8);
        } else if (type === "granite") {
          g.lineStyle(1.4, 3884110, 0.6);
          g.lineBetween(px - 10, midY - 6, px + 6, midY + 6);
          g.lineBetween(px + 6, midY - 6, px - 6, midY + 6);
        }
      }
    }
    xNormToPx(xNorm) {
      return this.layout.left + xNorm * this.layout.plotW;
    }
    pxToXNorm(px) {
      return import_phaser.default.Math.Clamp((px - this.layout.left) / this.layout.plotW, 0, 1);
    }
    depthToPx(depthM) {
      return this.layout.surfaceY + depthM * this.layout.pxPerM;
    }
    pxToDepth(py) {
      return import_phaser.default.Math.Clamp((py - this.layout.surfaceY) / this.layout.pxPerM, 0, this.layout.maxDepthM);
    }
    emitState() {
      this.callbacks?.onStateChange(this.getSnapshot());
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    scene;
    seenConcepts;
    onSaveTrigger;
    toastTimer = 0;
    // Cached elements
    topHud = document.getElementById("top-hud");
    bottomDock = document.getElementById("bottom-dock");
    coachBanner = document.getElementById("coach-banner");
    coachText = document.getElementById("coach-text");
    phasePill = document.getElementById("hud-phase-pill");
    contractName = document.getElementById("hud-contract-name");
    objectiveText = document.getElementById("hud-objective");
    budgetEl = document.getElementById("hud-budget");
    integrityEl = document.getElementById("hud-integrity");
    scoreEl = document.getElementById("hud-score");
    dockInvestigate = document.getElementById("dock-investigate");
    invStatus = document.getElementById("inv-status");
    btnNextPhase = document.getElementById("btn-next-phase");
    dockFoundation = document.getElementById("dock-foundation");
    foundSlotLabel = document.getElementById("found-slot-label");
    btnFShallow = document.getElementById("btn-f-shallow");
    btnFPiles = document.getElementById("btn-f-piles");
    btnFDrain = document.getElementById("btn-f-drain");
    foundDepthVal = document.getElementById("found-depth-val");
    btnRunQuake = document.getElementById("btn-run-quake");
    dockTbm = document.getElementById("dock-tbm");
    btnTbmGo = document.getElementById("btn-tbm-go");
    btnSonar = document.getElementById("btn-sonar");
    btnBulkhead = document.getElementById("btn-bulkhead");
    btnPump = document.getElementById("btn-pump");
    gaugeSafe = document.getElementById("gauge-safe");
    gaugeNeedle = document.getElementById("gauge-needle");
    gaugeCurr = document.getElementById("gauge-curr");
    gaugeTarget = document.getElementById("gauge-target");
    floodPct = document.getElementById("flood-pct");
    floodFill = document.getElementById("flood-fill");
    soilTooltip = document.getElementById("soil-tooltip");
    tipSwatch = document.getElementById("tip-swatch");
    tipName = document.getElementById("tip-name");
    tipDepth = document.getElementById("tip-depth");
    tipDesc = document.getElementById("tip-desc");
    tipBearing = document.getElementById("tip-bearing");
    tipPerm = document.getElementById("tip-perm");
    tipLiq = document.getElementById("tip-liq");
    tipEng = document.getElementById("tip-eng");
    modalTitle = document.getElementById("modal-title");
    modalConcept = document.getElementById("modal-concept");
    conceptTag = document.getElementById("concept-tag");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptRealWorld = document.getElementById("concept-realworld");
    modalGuide = document.getElementById("modal-guide");
    guideContent = document.getElementById("guide-content");
    modalResult = document.getElementById("modal-result");
    resTag = document.getElementById("res-tag");
    resTitle = document.getElementById("res-title");
    resBody = document.getElementById("res-body");
    resContracts = document.getElementById("res-contracts");
    resSummary = document.getElementById("res-summary");
    btnResRetry = document.getElementById("btn-res-retry");
    btnResNext = document.getElementById("btn-res-next");
    toastEl = document.getElementById("toast-banner");
    btnMute = document.getElementById("btn-mute");
    volSlider = document.getElementById("vol-slider");
    constructor(scene, seenConcepts, onSaveTrigger) {
      this.scene = scene;
      this.seenConcepts = new Set(seenConcepts);
      this.onSaveTrigger = onSaveTrigger;
      this.populateFieldGuide();
      this.bindEvents();
      this.syncMuteButton();
    }
    getSeenConcepts() {
      return Array.from(this.seenConcepts);
    }
    bindEvents() {
      document.getElementById("btn-start-game").addEventListener("click", () => {
        this.modalTitle.classList.add("hidden");
        this.topHud.classList.remove("hidden");
        this.bottomDock.classList.remove("hidden");
        sound.unlockAndStartBgm();
        sound.play("click");
        this.scene.startGame();
      });
      document.getElementById("btn-title-guide").addEventListener("click", () => {
        sound.unlockAndStartBgm();
        sound.play("click");
        this.openGuide();
      });
      document.getElementById("btn-guide").addEventListener("click", () => {
        sound.play("click");
        this.openGuide();
      });
      document.getElementById("btn-guide-close").addEventListener("click", () => {
        sound.play("click");
        this.modalGuide.classList.add("hidden");
        this.scene.setPaused(false);
      });
      document.getElementById("btn-contracts").addEventListener("click", () => {
        sound.play("click");
        this.openContractSelector();
      });
      this.btnMute.addEventListener("click", () => {
        sound.toggleMute();
        this.syncMuteButton();
        this.onSaveTrigger();
      });
      this.volSlider.addEventListener("input", () => {
        const val = Number(this.volSlider.value) / 100;
        sound.setVolume(val);
      });
      document.getElementById("btn-concept-ok").addEventListener("click", () => {
        sound.play("click");
        this.modalConcept.classList.add("hidden");
        this.scene.setPaused(false);
      });
      this.btnNextPhase.addEventListener("click", () => {
        this.scene.proceedFromInvestigation();
      });
      this.btnFShallow.addEventListener("click", () => this.scene.setFoundationKind("shallow"));
      this.btnFPiles.addEventListener("click", () => this.scene.setFoundationKind("piles"));
      this.btnFDrain.addEventListener("click", () => this.scene.toggleDrainageColumns());
      document.getElementById("btn-depth-down").addEventListener("click", () => this.scene.adjustPileDepth(-2));
      document.getElementById("btn-depth-up").addEventListener("click", () => this.scene.adjustPileDepth(2));
      this.btnRunQuake.addEventListener("click", () => this.scene.runEarthquakeTest());
      this.bindHoldButton("btn-tbm-up", () => this.scene.setSteerInput(-1), () => this.scene.setSteerInput(0));
      this.bindHoldButton("btn-tbm-down", () => this.scene.setSteerInput(1), () => this.scene.setSteerInput(0));
      this.bindHoldButton(
        "btn-press-down",
        () => {
          this.scene.nudgePressure(-0.2);
          this.scene.setPressureInput(-1);
        },
        () => this.scene.setPressureInput(0)
      );
      this.bindHoldButton(
        "btn-press-up",
        () => {
          this.scene.nudgePressure(0.2);
          this.scene.setPressureInput(1);
        },
        () => this.scene.setPressureInput(0)
      );
      this.btnTbmGo.addEventListener("click", () => this.scene.toggleTbmMoving());
      this.btnSonar.addEventListener("click", () => this.scene.triggerSonarPing());
      this.btnBulkhead.addEventListener("click", () => this.scene.sealBulkhead());
      this.btnPump.addEventListener("click", () => this.scene.toggleDewateringPump());
      this.btnResRetry.addEventListener("click", () => {
        sound.play("click");
        this.modalResult.classList.add("hidden");
        this.scene.retryContract();
      });
      this.btnResNext.addEventListener("click", () => {
        sound.play("click");
        this.modalResult.classList.add("hidden");
        this.scene.nextContract();
      });
    }
    bindHoldButton(id, onDown, onUp) {
      const el = document.getElementById(id);
      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        onDown();
      });
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointerleave", onUp);
      el.addEventListener("pointercancel", onUp);
    }
    syncMuteButton() {
      const muted = sound.isMuted();
      this.btnMute.textContent = muted ? "MUTED" : "SFX";
      this.btnMute.style.opacity = muted ? "0.6" : "1";
    }
    openGuide() {
      this.modalGuide.classList.remove("hidden");
      if (this.scene.getSnapshot().screen === "playing") {
        this.scene.setPaused(true);
      }
    }
    openContractSelector() {
      this.resTag.textContent = "Engineering Contracts";
      this.resTitle.textContent = "Select a Geotechnical Site";
      this.resBody.textContent = "Choose any contract to practice Core Sampling, Earthquake Foundation Engineering, or Sub-River TBM Steering.";
      this.resContracts.classList.remove("hidden");
      this.resContracts.innerHTML = "";
      for (const c of CONTRACTS) {
        const btn = document.createElement("button");
        btn.className = "btn btn-cyan";
        btn.textContent = `${c.id}. ${c.name}`;
        btn.addEventListener("click", () => {
          sound.play("click");
          this.modalResult.classList.add("hidden");
          this.modalTitle.classList.add("hidden");
          this.topHud.classList.remove("hidden");
          this.bottomDock.classList.remove("hidden");
          this.scene.selectContract(c.id);
        });
        this.resContracts.appendChild(btn);
      }
      this.resSummary.textContent = "Progress builds from riverfront bridge foundations to pressurized subway tunnel shields beneath riverbeds.";
      this.btnResRetry.textContent = "Resume Current";
      this.btnResRetry.onclick = () => {
        sound.play("click");
        this.modalResult.classList.add("hidden");
        this.scene.setPaused(false);
      };
      this.btnResNext.classList.add("hidden");
      this.modalResult.classList.remove("hidden");
      this.scene.setPaused(true);
    }
    updateState(s) {
      if (s.screen === "title") {
        this.modalTitle.classList.remove("hidden");
        this.topHud.classList.add("hidden");
        this.bottomDock.classList.add("hidden");
        return;
      }
      this.modalTitle.classList.add("hidden");
      this.topHud.classList.remove("hidden");
      this.bottomDock.classList.remove("hidden");
      this.contractName.textContent = `${s.contractId}. ${s.contractName}`;
      this.budgetEl.textContent = `$${s.budget}k`;
      this.budgetEl.className = `stat-val ${s.budget >= 30 ? "good" : s.budget >= 10 ? "warn" : "bad"}`;
      this.integrityEl.textContent = `${s.integrity}%`;
      this.integrityEl.className = `stat-val ${s.integrity >= 75 ? "good" : s.integrity >= 40 ? "warn" : "bad"}`;
      this.scoreEl.textContent = String(s.score);
      if (s.phase === "investigate") {
        this.phasePill.textContent = "Phase 1 \xB7 Core Survey";
        this.objectiveText.textContent = `Drill ${s.boringsRequired} core-sample borings (${s.boringsCompleted}/${s.boringsRequired}) to map underground strata.`;
        this.dockInvestigate.classList.remove("hidden");
        this.dockFoundation.classList.add("hidden");
        this.dockTbm.classList.add("hidden");
        this.invStatus.textContent = s.boringsCompleted >= s.boringsRequired ? `Survey complete (${s.boringsCompleted}/${s.boringsRequired})! Ready to engineer.` : `Tap ground surface to drill core sample (${s.boringsCompleted}/${s.boringsRequired})`;
        this.btnNextPhase.classList.toggle("hidden", s.boringsCompleted < s.boringsRequired);
      } else if (s.phase === "foundation") {
        this.phasePill.textContent = "Phase 2 \xB7 Foundations";
        this.objectiveText.textContent = "Anchor structures against earthquake liquefaction, then run the Earthquake Test.";
        this.dockInvestigate.classList.add("hidden");
        this.dockFoundation.classList.remove("hidden");
        this.dockTbm.classList.add("hidden");
      } else if (s.phase === "tbm") {
        this.phasePill.textContent = `Phase 3 \xB7 TBM (${s.tbmProgress}%)`;
        this.objectiveText.textContent = "Steer the pressurized TBM beneath the riverbed to the Target Station.";
        this.dockInvestigate.classList.add("hidden");
        this.dockFoundation.classList.add("hidden");
        this.dockTbm.classList.remove("hidden");
      } else {
        this.phasePill.textContent = "Certified Safe";
        this.objectiveText.textContent = "Contract completed!";
      }
    }
    syncFoundationUi(slots, selectedSlotId, quakeRunning) {
      const cur = slots.find((s) => s.id === selectedSlotId) ?? slots[0];
      if (!cur) return;
      const idx = slots.indexOf(cur) + 1;
      this.foundSlotLabel.textContent = `${cur.label} (${idx}/${slots.length}) \xB7 Bedrock @ ${cur.bedrockDepthM}m`;
      this.btnFShallow.classList.toggle("btn-selected", cur.placement.kind === "shallow");
      this.btnFPiles.classList.toggle("btn-selected", cur.placement.kind === "piles");
      this.btnFDrain.classList.toggle("btn-selected", cur.placement.hasDrainage);
      this.btnFDrain.textContent = cur.placement.hasDrainage ? "Drainage: ON" : "Drainage Columns (+$16k)";
      this.foundDepthVal.textContent = `${cur.placement.depthM}m`;
      this.btnRunQuake.disabled = quakeRunning;
      this.btnRunQuake.textContent = quakeRunning ? "Quake Active..." : "Run Earthquake Test";
    }
    syncTbmUi(tbm) {
      this.btnTbmGo.textContent = tbm.moving ? "Pause \u275A\u275A" : "Bore \u25B6";
      this.btnTbmGo.className = tbm.moving ? "btn btn-primary" : "btn btn-green";
      this.btnSonar.disabled = tbm.sonarCooldown > 0;
      this.btnSonar.textContent = tbm.sonarCooldown > 0 ? `Sonar (${tbm.sonarCooldown.toFixed(1)}s)` : "Sonar Ping";
      this.btnBulkhead.disabled = !tbm.blowoutActive || tbm.bulkheadSealed;
      this.btnBulkhead.textContent = tbm.bulkheadSealed ? "Bulkhead Sealed" : "Seal Bulkhead";
      this.btnPump.disabled = tbm.flooding <= 0 || tbm.blowoutActive && !tbm.bulkheadSealed;
      this.btnPump.textContent = tbm.pumpActive ? "Pumping..." : "Pump Water";
      const toPct = (bar) => Math.max(0, Math.min(100, (bar - 0.5) / 5.5 * 100));
      const safeMin = toPct(tbm.targetPressure - 0.65);
      const safeMax = toPct(tbm.targetPressure + 0.65);
      this.gaugeSafe.style.left = `${safeMin}%`;
      this.gaugeSafe.style.width = `${Math.max(8, safeMax - safeMin)}%`;
      this.gaugeNeedle.style.left = `${toPct(tbm.chamberPressure)}%`;
      this.gaugeCurr.textContent = `${tbm.chamberPressure.toFixed(1)} bar`;
      this.gaugeTarget.textContent = `Target: ${tbm.targetPressure.toFixed(1)}`;
      const flood = Math.round(tbm.flooding);
      this.floodPct.textContent = `${flood}%`;
      this.floodFill.style.width = `${flood}%`;
    }
    updateTooltip(tip) {
      if (!tip || !tip.visible) {
        this.soilTooltip.classList.add("hidden");
        return;
      }
      this.soilTooltip.classList.remove("hidden");
      this.tipSwatch.style.background = tip.stratum.color;
      this.tipName.textContent = tip.stratum.name;
      this.tipDepth.textContent = `${tip.depthM}m deep`;
      this.tipDesc.textContent = tip.stratum.plainDesc;
      this.tipBearing.textContent = tip.stratum.bearingCapacity;
      this.tipBearing.className = `soil-metric-v ${tip.stratum.bearingCapacity === "Very High" || tip.stratum.bearingCapacity === "High" ? "risk-low" : tip.stratum.bearingCapacity === "Medium" ? "risk-med" : "risk-high"}`;
      this.tipPerm.textContent = tip.stratum.permeability;
      this.tipLiq.textContent = tip.stratum.liquefactionRisk;
      this.tipLiq.className = `soil-metric-v ${tip.stratum.liquefactionRisk === "High" ? "risk-high" : tip.stratum.liquefactionRisk === "Low" ? "risk-med" : "risk-low"}`;
      this.tipEng.textContent = tip.stratum.engineeringTip;
      const tw = 260;
      const th = 165;
      let x = tip.screenX + 16;
      let y = tip.screenY - th - 12;
      if (x + tw > window.innerWidth - 10) x = tip.screenX - tw - 16;
      if (x < 10) x = 10;
      if (y < 76) y = tip.screenY + 18;
      if (y + th > window.innerHeight - 10) y = window.innerHeight - th - 10;
      this.soilTooltip.style.left = `${x}px`;
      this.soilTooltip.style.top = `${y}px`;
    }
    showConceptOnce(conceptId) {
      if (this.seenConcepts.has(conceptId)) return;
      const entry = CONCEPTS[conceptId];
      if (!entry) return;
      this.seenConcepts.add(conceptId);
      this.onSaveTrigger();
      this.conceptTag.textContent = entry.tag;
      this.conceptTitle.textContent = entry.title;
      this.conceptBody.textContent = entry.body;
      this.conceptRealWorld.textContent = entry.realWorld;
      this.modalConcept.classList.remove("hidden");
      this.scene.setPaused(true);
    }
    updateTutorial(text) {
      if (!text) {
        this.coachBanner.classList.add("hidden");
        return;
      }
      this.coachText.textContent = text;
      this.coachBanner.classList.remove("hidden");
    }
    showToast(msg) {
      this.toastEl.textContent = msg;
      this.toastEl.classList.remove("hidden");
      window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.toastEl.classList.add("hidden");
      }, 3e3);
    }
    showContractResult(passed, title, body, summary) {
      this.resTag.textContent = passed ? "Contract Certified" : "Engineering Review";
      this.resTitle.textContent = title;
      this.resBody.textContent = body;
      this.resSummary.textContent = summary;
      this.resContracts.classList.add("hidden");
      this.btnResRetry.textContent = "Retry Contract";
      this.btnResRetry.onclick = () => {
        sound.play("click");
        this.modalResult.classList.add("hidden");
        this.scene.retryContract();
      };
      this.btnResNext.classList.toggle("hidden", !passed);
      this.btnResNext.textContent = this.scene.getSnapshot().contractId < CONTRACTS.length ? "Next Contract \u2192" : "Replay Contract 1";
      this.modalResult.classList.remove("hidden");
    }
    populateFieldGuide() {
      const strataHtml = Object.values(STRATA_INFO).map(
        (s) => `
      <div class="guide-item">
        <strong><span class="soil-swatch" style="background:${s.color};display:inline-block;"></span>${s.name}</strong>
        <div>${s.plainDesc}</div>
        <div style="margin-top:4px;font-size:12px;color:#205072;">
          <b>Strength:</b> ${s.bearingCapacity} \xB7 <b>Liquefaction:</b> ${s.liquefactionRisk}
        </div>
      </div>`
      ).join("");
      const conceptsHtml = GLOSSARY_LIST.map(
        (c) => `
      <div class="guide-item">
        <strong>${c.title}</strong>
        <div>${c.body}</div>
      </div>`
      ).join("");
      this.guideContent.innerHTML = `
      <div>
        <h3 class="guide-section-title">Underground Soil &amp; Rock Strata</h3>
        <div class="guide-grid">${strataHtml}</div>
      </div>
      <div>
        <h3 class="guide-section-title">Geotechnical Engineering Concepts</h3>
        <div class="guide-grid">${conceptsHtml}</div>
      </div>
    `;
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    completedContracts: [],
    highScore: 0,
    seenConcepts: [],
    muted: false
  };
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    void sound.preload();
    const savedRaw = await loadState("bedrock_bore_save", DEFAULT_SAVE);
    const saveData = {
      ...DEFAULT_SAVE,
      ...savedRaw && typeof savedRaw === "object" ? savedRaw : {},
      completedContracts: Array.isArray(savedRaw?.completedContracts) ? savedRaw.completedContracts : [],
      seenConcepts: Array.isArray(savedRaw?.seenConcepts) ? savedRaw.seenConcepts : [],
      highScore: Number.isFinite(savedRaw?.highScore) ? Number(savedRaw.highScore) : 0
    };
    const scene = new GeologyScene();
    let hud;
    const persistSave = () => {
      const snap = scene.getSnapshot();
      saveData.highScore = Math.max(saveData.highScore, snap.score);
      saveData.seenConcepts = hud.getSeenConcepts();
      saveData.muted = sound.isMuted();
      void saveState("bedrock_bore_save", saveData);
    };
    hud = new HudController(scene, saveData.seenConcepts, persistSave);
    scene.bindCallbacks({
      onStateChange: (snapshot) => {
        hud.updateState(snapshot);
        if (snapshot.phase === "complete" && !saveData.completedContracts.includes(snapshot.contractId)) {
          saveData.completedContracts.push(snapshot.contractId);
          persistSave();
        }
      },
      onTooltipChange: (tip) => hud.updateTooltip(tip),
      onConceptTrigger: (id) => hud.showConceptOnce(id),
      onTutorialUpdate: (txt) => hud.updateTutorial(txt),
      onToast: (msg) => hud.showToast(msg),
      onContractResult: (passed, title, body, summary) => {
        hud.showContractResult(passed, title, body, summary);
        persistSave();
      },
      onFoundationUiSync: (slots, selectedId, quakeRunning) => hud.syncFoundationUi(slots, selectedId, quakeRunning),
      onTbmUiSync: (tbm) => hud.syncTbmUi(tbm)
    });
    function enableTileSpriteHardwareRepeat(game2) {
      const nodes = game2.renderer?.renderNodes;
      const submitter = nodes?.getNode?.("SubmitterTileSprite");
      const texturer = nodes?.getNode?.("TexturerTileSprite");
      if (!submitter || !texturer || texturer._hwRepeatPatched) return;
      texturer._hwRepeatPatched = true;
      const origRun = texturer.run;
      texturer.run = function(ctx, go, el) {
        origRun.call(this, ctx, go, el);
        const f = this.frame;
        const glTex = f?.source?.glTexture;
        const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
        submitter._renderOptions.wrapFrame = !hwRepeat;
        if (hwRepeat) {
          const q = this.uvMatrix.quad;
          q[1] = 1 - q[1];
          q[3] = 1 - q[3];
          q[5] = 1 - q[5];
          q[7] = 1 - q[7];
        }
      };
    }
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#13202d",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      },
      scene: [scene]
    };
    const game = new import_phaser2.default.Game(config);
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    registerAutoSave(
      () => {
        const snap = scene.getSnapshot();
        saveData.highScore = Math.max(saveData.highScore, snap.score);
        saveData.seenConcepts = hud.getSeenConcepts();
        return { bedrock_bore_save: saveData };
      },
      { intervalMs: 12e3 }
    );
    window.game = {
      get state() {
        return scene.getSnapshot();
      },
      sim(seconds) {
        scene.simStep(seconds);
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      startGame() {
        document.getElementById("modal-title")?.classList.add("hidden");
        scene.startGame();
      },
      selectContract(id) {
        document.getElementById("modal-title")?.classList.add("hidden");
        scene.selectContract(id);
      },
      openGuide() {
        hud.openGuide();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUxtRWJBVi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lL0dlb2xvZ3lTY2VuZS50cyIsICIuLi9zcmMvZGF0YS9jb250cmFjdHMudHMiLCAiLi4vc3JjL2RhdGEvZ2VvbG9neS50cyIsICIuLi9zcmMvdWkvSHVkQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgc291bmQgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEdlb2xvZ3lTY2VuZSB9IGZyb20gJy4vc2NlbmUvR2VvbG9neVNjZW5lJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL0h1ZENvbnRyb2xsZXInO1xuaW1wb3J0IHsgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgY29tcGxldGVkQ29udHJhY3RzOiBbXSxcbiAgaGlnaFNjb3JlOiAwLFxuICBzZWVuQ29uY2VwdHM6IFtdLFxuICBtdXRlZDogZmFsc2UsXG59O1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBjdXJhdGVkIG9mZmxpbmUgT0ZMIGZvbnRzIHNvIENhbnZhcyAmIERPTSB0eXBvZ3JhcGh5IHJlbmRlciBjcmlzcGx5XG4gIHRyeSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIEZhbGxiYWNrIGlmIGZvbnRzIEFQSSB1bmF2YWlsYWJsZVxuICB9XG5cbiAgLy8gS2ljayBvZmYgYXVkaW8gcHJlbG9hZGluZyBpbiBwYXJhbGxlbFxuICB2b2lkIHNvdW5kLnByZWxvYWQoKTtcblxuICBjb25zdCBzYXZlZFJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oJ2JlZHJvY2tfYm9yZV9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgY29uc3Qgc2F2ZURhdGE6IFNhdmVEYXRhID0ge1xuICAgIC4uLkRFRkFVTFRfU0FWRSxcbiAgICAuLi4oc2F2ZWRSYXcgJiYgdHlwZW9mIHNhdmVkUmF3ID09PSAnb2JqZWN0JyA/IHNhdmVkUmF3IDoge30pLFxuICAgIGNvbXBsZXRlZENvbnRyYWN0czogQXJyYXkuaXNBcnJheShzYXZlZFJhdz8uY29tcGxldGVkQ29udHJhY3RzKSA/IHNhdmVkUmF3LmNvbXBsZXRlZENvbnRyYWN0cyA6IFtdLFxuICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShzYXZlZFJhdz8uc2VlbkNvbmNlcHRzKSA/IHNhdmVkUmF3LnNlZW5Db25jZXB0cyA6IFtdLFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHNhdmVkUmF3Py5oaWdoU2NvcmUpID8gTnVtYmVyKHNhdmVkUmF3LmhpZ2hTY29yZSkgOiAwLFxuICB9O1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IEdlb2xvZ3lTY2VuZSgpO1xuICBsZXQgaHVkITogSHVkQ29udHJvbGxlcjtcblxuICBjb25zdCBwZXJzaXN0U2F2ZSA9ICgpOiB2b2lkID0+IHtcbiAgICBjb25zdCBzbmFwID0gc2NlbmUuZ2V0U25hcHNob3QoKTtcbiAgICBzYXZlRGF0YS5oaWdoU2NvcmUgPSBNYXRoLm1heChzYXZlRGF0YS5oaWdoU2NvcmUsIHNuYXAuc2NvcmUpO1xuICAgIHNhdmVEYXRhLnNlZW5Db25jZXB0cyA9IGh1ZC5nZXRTZWVuQ29uY2VwdHMoKTtcbiAgICBzYXZlRGF0YS5tdXRlZCA9IHNvdW5kLmlzTXV0ZWQoKTtcbiAgICB2b2lkIHNhdmVTdGF0ZSgnYmVkcm9ja19ib3JlX3NhdmUnLCBzYXZlRGF0YSk7XG4gIH07XG5cbiAgaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIoc2NlbmUsIHNhdmVEYXRhLnNlZW5Db25jZXB0cywgcGVyc2lzdFNhdmUpO1xuXG4gIHNjZW5lLmJpbmRDYWxsYmFja3Moe1xuICAgIG9uU3RhdGVDaGFuZ2U6IChzbmFwc2hvdCkgPT4ge1xuICAgICAgaHVkLnVwZGF0ZVN0YXRlKHNuYXBzaG90KTtcbiAgICAgIGlmIChzbmFwc2hvdC5waGFzZSA9PT0gJ2NvbXBsZXRlJyAmJiAhc2F2ZURhdGEuY29tcGxldGVkQ29udHJhY3RzLmluY2x1ZGVzKHNuYXBzaG90LmNvbnRyYWN0SWQpKSB7XG4gICAgICAgIHNhdmVEYXRhLmNvbXBsZXRlZENvbnRyYWN0cy5wdXNoKHNuYXBzaG90LmNvbnRyYWN0SWQpO1xuICAgICAgICBwZXJzaXN0U2F2ZSgpO1xuICAgICAgfVxuICAgIH0sXG4gICAgb25Ub29sdGlwQ2hhbmdlOiAodGlwKSA9PiBodWQudXBkYXRlVG9vbHRpcCh0aXApLFxuICAgIG9uQ29uY2VwdFRyaWdnZXI6IChpZCkgPT4gaHVkLnNob3dDb25jZXB0T25jZShpZCksXG4gICAgb25UdXRvcmlhbFVwZGF0ZTogKHR4dCkgPT4gaHVkLnVwZGF0ZVR1dG9yaWFsKHR4dCksXG4gICAgb25Ub2FzdDogKG1zZykgPT4gaHVkLnNob3dUb2FzdChtc2cpLFxuICAgIG9uQ29udHJhY3RSZXN1bHQ6IChwYXNzZWQsIHRpdGxlLCBib2R5LCBzdW1tYXJ5KSA9PiB7XG4gICAgICBodWQuc2hvd0NvbnRyYWN0UmVzdWx0KHBhc3NlZCwgdGl0bGUsIGJvZHksIHN1bW1hcnkpO1xuICAgICAgcGVyc2lzdFNhdmUoKTtcbiAgICB9LFxuICAgIG9uRm91bmRhdGlvblVpU3luYzogKHNsb3RzLCBzZWxlY3RlZElkLCBxdWFrZVJ1bm5pbmcpID0+XG4gICAgICBodWQuc3luY0ZvdW5kYXRpb25VaShzbG90cywgc2VsZWN0ZWRJZCwgcXVha2VSdW5uaW5nKSxcbiAgICBvblRibVVpU3luYzogKHRibSkgPT4gaHVkLnN5bmNUYm1VaSh0Ym0pLFxuICB9KTtcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgYW55KT8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKTtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKTtcbiAgaWYgKCFzdWJtaXR0ZXIgfHwgIXRleHR1cmVyIHx8IHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQpIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uICh0aGlzOiBhbnksIGN0eDogYW55LCBnbzogYW55LCBlbDogYW55KSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmLnUwID09PSAwICYmXG4gICAgICBmLnYwID09PSAxICYmXG4gICAgICBmLnUxID09PSAxICYmXG4gICAgICBmLnYxID09PSAwO1xuICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgaWYgKGh3UmVwZWF0KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTMyMDJkJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdCxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9O1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gUmVnaXN0ZXIgcGVyaW9kaWMgLyB0YWItY2xvc2UgYXV0by1zYXZlXG4gIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgKCkgPT4ge1xuICAgICAgY29uc3Qgc25hcCA9IHNjZW5lLmdldFNuYXBzaG90KCk7XG4gICAgICBzYXZlRGF0YS5oaWdoU2NvcmUgPSBNYXRoLm1heChzYXZlRGF0YS5oaWdoU2NvcmUsIHNuYXAuc2NvcmUpO1xuICAgICAgc2F2ZURhdGEuc2VlbkNvbmNlcHRzID0gaHVkLmdldFNlZW5Db25jZXB0cygpO1xuICAgICAgcmV0dXJuIHsgYmVkcm9ja19ib3JlX3NhdmU6IHNhdmVEYXRhIH07XG4gICAgfSxcbiAgICB7IGludGVydmFsTXM6IDEyMDAwIH0sXG4gICk7XG5cbiAgLy8gRXhwb3NlIHR5cGVkIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgZGV0ZXJtaW5pc3RpYyB0ZXN0aW5nICYgZGVidWdnaW5nXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBzY2VuZS5nZXRTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgc2NlbmUuc2ltU3RlcChzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC10aXRsZScpPy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHNjZW5lLnN0YXJ0R2FtZSgpO1xuICAgIH0sXG4gICAgc2VsZWN0Q29udHJhY3QoaWQ6IG51bWJlcikge1xuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXRpdGxlJyk/LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgc2NlbmUuc2VsZWN0Q29udHJhY3QoaWQpO1xuICAgIH0sXG4gICAgb3Blbkd1aWRlKCkge1xuICAgICAgaHVkLm9wZW5HdWlkZSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnY2xpY2snXG4gIHwgJ3NhbXBsZSdcbiAgfCAnZHJpbGwnXG4gIHwgJ3NvbmFyJ1xuICB8ICd0Ym0nXG4gIHwgJ3dhdGVyJ1xuICB8ICdidWxraGVhZCdcbiAgfCAncHVtcCdcbiAgfCAncXVha2UnXG4gIHwgJ3BsYWNlJ1xuICB8ICdhbGFybSdcbiAgfCAnc3VjY2Vzcyc7XG5cbmNsYXNzIFNvdW5kQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbWFzdGVyVm9sdW1lID0gMC43NTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdiZWRyb2NrX2JvcmVfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA3MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2dlb3RlY2gubXAzJyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgc2FtcGxlOiAnYXNzZXRzL2F1ZGlvL3NmeF9zYW1wbGUud2F2JyxcbiAgICAgIGRyaWxsOiAnYXNzZXRzL2F1ZGlvL3NmeF9kcmlsbC53YXYnLFxuICAgICAgc29uYXI6ICdhc3NldHMvYXVkaW8vc2Z4X3NvbmFyLndhdicsXG4gICAgICB0Ym06ICdhc3NldHMvYXVkaW8vc2Z4X3RibS53YXYnLFxuICAgICAgd2F0ZXI6ICdhc3NldHMvYXVkaW8vc2Z4X3dhdGVyLndhdicsXG4gICAgICBidWxraGVhZDogJ2Fzc2V0cy9hdWRpby9zZnhfYnVsa2hlYWQud2F2JyxcbiAgICAgIHB1bXA6ICdhc3NldHMvYXVkaW8vc2Z4X3B1bXAud2F2JyxcbiAgICAgIHF1YWtlOiAnYXNzZXRzL2F1ZGlvL3NmeF9xdWFrZS53YXYnLFxuICAgICAgcGxhY2U6ICdhc3NldHMvYXVkaW8vc2Z4X3BsYWNlLndhdicsXG4gICAgICBhbGFybTogJ2Fzc2V0cy9hdWRpby9zZnhfYWxhcm0ud2F2JyxcbiAgICAgIHN1Y2Nlc3M6ICdhc3NldHMvYXVkaW8vc2Z4X3N1Y2Nlc3Mud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0ICogdGhpcy5tYXN0ZXJWb2x1bWUsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyOyBtaW5HYXBNcz86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCB7XG4gICAgICB2b2x1bWU6IChvcHRzPy52b2x1bWUgPz8gMC43NSkgKiB0aGlzLm1hc3RlclZvbHVtZSxcbiAgICAgIHJhdGU6IG9wdHM/LnJhdGUgPz8gMSxcbiAgICAgIGppdHRlcjogb3B0cz8uaml0dGVyID8/IDAuMDQsXG4gICAgICBtaW5HYXBNczogb3B0cz8ubWluR2FwTXMgPz8gNzAsXG4gICAgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBzZXRWb2x1bWUobm9ybTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5tYXN0ZXJWb2x1bWUgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBub3JtKSk7XG4gICAgdGhpcy5hdWRpby5zZXRCZ21Wb2x1bWUoMC4zOCAqIHRoaXMubWFzdGVyVm9sdW1lKTtcbiAgICB0aGlzLmF1ZGlvLnNldFNmeFZvbHVtZSgwLjggKiB0aGlzLm1hc3RlclZvbHVtZSk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IHNvdW5kID0gbmV3IFNvdW5kQ29udHJvbGxlcigpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IENPTlRSQUNUUywgZ2V0QmVkcm9ja0RlcHRoQXQsIGdldFN0cmF0dW1BdCwgc2FtcGxlUHJvZmlsZSB9IGZyb20gJy4uL2RhdGEvY29udHJhY3RzJztcbmltcG9ydCB7IFNUUkFUQV9JTkZPIH0gZnJvbSAnLi4vZGF0YS9nZW9sb2d5JztcbmltcG9ydCB7IHNvdW5kIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHtcbiAgQ29udHJhY3REZWYsXG4gIENvbnRyYWN0UGhhc2UsXG4gIENvcmVCb3JpbmcsXG4gIEZvdW5kYXRpb25LaW5kLFxuICBGb3VuZGF0aW9uUGxhY2VtZW50LFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgU3RyYXR1bVR5cGUsXG4gIFRibVN0YXRlLFxuICBUb29sdGlwRGF0YSxcbiAgV2F0ZXJQb2NrZXRSdW50aW1lLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVDYWxsYmFja3Mge1xuICBvblN0YXRlQ2hhbmdlOiAoc25hcHNob3Q6IEdhbWVTdGF0ZVNuYXBzaG90KSA9PiB2b2lkO1xuICBvblRvb2x0aXBDaGFuZ2U6ICh0aXA6IFRvb2x0aXBEYXRhIHwgbnVsbCkgPT4gdm9pZDtcbiAgb25Db25jZXB0VHJpZ2dlcjogKGNvbmNlcHRJZDogc3RyaW5nKSA9PiB2b2lkO1xuICBvblR1dG9yaWFsVXBkYXRlOiAoc3RlcFRleHQ6IHN0cmluZyB8IG51bGwpID0+IHZvaWQ7XG4gIG9uVG9hc3Q6IChtc2c6IHN0cmluZykgPT4gdm9pZDtcbiAgb25Db250cmFjdFJlc3VsdDogKHBhc3NlZDogYm9vbGVhbiwgdGl0bGU6IHN0cmluZywgYm9keTogc3RyaW5nLCBzdW1tYXJ5OiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uRm91bmRhdGlvblVpU3luYzogKFxuICAgIHNsb3RzOiB7IGlkOiBzdHJpbmc7IGxhYmVsOiBzdHJpbmc7IHBsYWNlbWVudDogRm91bmRhdGlvblBsYWNlbWVudDsgYmVkcm9ja0RlcHRoTTogbnVtYmVyIH1bXSxcbiAgICBzZWxlY3RlZFNsb3RJZDogc3RyaW5nLFxuICAgIHF1YWtlUnVubmluZzogYm9vbGVhbixcbiAgKSA9PiB2b2lkO1xuICBvblRibVVpU3luYzogKHRibTogVGJtU3RhdGUpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBMYXlvdXRNZXRyaWNzIHtcbiAgd2lkdGg6IG51bWJlcjtcbiAgaGVpZ2h0OiBudW1iZXI7XG4gIGxlZnQ6IG51bWJlcjtcbiAgcmlnaHQ6IG51bWJlcjtcbiAgcGxvdFc6IG51bWJlcjtcbiAgc3VyZmFjZVk6IG51bWJlcjtcbiAgYm90dG9tWTogbnVtYmVyO1xuICBwbG90SDogbnVtYmVyO1xuICBtYXhEZXB0aE06IG51bWJlcjtcbiAgcHhQZXJNOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTb25hcldhdmUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgVHVubmVsTm9kZSB7XG4gIHhOb3JtOiBudW1iZXI7XG4gIGRlcHRoTTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUGFydGljbGVEb3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xufVxuXG5jb25zdCBDT1NUX0JPUklORyA9IDY7IC8vICQ2a1xuY29uc3QgQ09TVF9TSEFMTE9XID0gMTA7IC8vICQxMGtcbmNvbnN0IENPU1RfUElMRVMgPSAyODsgLy8gJDI4a1xuY29uc3QgQ09TVF9EUkFJTkFHRSA9IDE2OyAvLyAkMTZrXG5cbmV4cG9ydCBjbGFzcyBHZW9sb2d5U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGNhbGxiYWNrcyE6IFNjZW5lQ2FsbGJhY2tzO1xuICBwcml2YXRlIGxheW91dCE6IExheW91dE1ldHJpY3M7XG5cbiAgLy8gR2FtZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgY29udHJhY3RJbmRleCA9IDA7XG4gIHByaXZhdGUgY29udHJhY3Q6IENvbnRyYWN0RGVmID0gQ09OVFJBQ1RTWzBdO1xuICBwcml2YXRlIHBoYXNlOiBDb250cmFjdFBoYXNlID0gJ2ludmVzdGlnYXRlJztcbiAgcHJpdmF0ZSBidWRnZXQgPSAxMjA7XG4gIHByaXZhdGUgaW50ZWdyaXR5ID0gMTAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcblxuICAvLyBTaW11bGF0aW9uIHJ1bnRpbWVcbiAgcHJpdmF0ZSBib3JpbmdzOiBDb3JlQm9yaW5nW10gPSBbXTtcbiAgcHJpdmF0ZSByZXZlYWxlZFpvbmVzOiB7IHhOb3JtOiBudW1iZXI7IGhhbGZXaWR0aE5vcm06IG51bWJlciB9W10gPSBbXTtcbiAgcHJpdmF0ZSB3YXRlclBvY2tldHM6IFdhdGVyUG9ja2V0UnVudGltZVtdID0gW107XG4gIHByaXZhdGUgZm91bmRhdGlvbnM6IE1hcDxzdHJpbmcsIEZvdW5kYXRpb25QbGFjZW1lbnQ+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIHNlbGVjdGVkU2xvdElkID0gJyc7XG4gIHByaXZhdGUgcXVha2VUaW1lciA9IDA7XG4gIHByaXZhdGUgcXVha2VSdW5uaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgcXVha2VEb25lID0gZmFsc2U7XG4gIHByaXZhdGUgc2lua2hvbGVzOiB7IHhOb3JtOiBudW1iZXI7IGRlcHRoUHg6IG51bWJlciB9W10gPSBbXTtcblxuICBwcml2YXRlIHRibTogVGJtU3RhdGUgPSB0aGlzLmNyZWF0ZUluaXRpYWxUYm0oQ09OVFJBQ1RTWzBdKTtcbiAgcHJpdmF0ZSB0dW5uZWxQYXRoOiBUdW5uZWxOb2RlW10gPSBbXTtcbiAgcHJpdmF0ZSBzb25hcldhdmVzOiBTb25hcldhdmVbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogUGFydGljbGVEb3RbXSA9IFtdO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIGRyaWxsUmlnWE5vcm0gPSAwLjE0O1xuICBwcml2YXRlIGRyaWxsUmlnVGFyZ2V0WE5vcm0gPSAwLjE0O1xuICBwcml2YXRlIGFjdGl2ZURyaWxsaW5nQm9yaW5nOiBDb3JlQm9yaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaW5zcGVjdGVkU29pbE9uY2UgPSBmYWxzZTtcblxuICAvLyBJbnB1dCBmbGFnc1xuICBwcml2YXRlIHN0ZWVyRGlyID0gMDsgLy8gLTEgdXAsICsxIGRvd25cbiAgcHJpdmF0ZSBwcmVzc0RpciA9IDA7IC8vIC0xIGRvd24sICsxIHVwXG4gIHByaXZhdGUgZHJhZ1N0ZWVyaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ0xhc3RZID0gMDtcbiAgcHJpdmF0ZSBrZXlzPzoge1xuICAgIHVwOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIGRvd246IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgbGVmdDogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICByaWdodDogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICB3OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHM6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgYTogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBkOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHNwYWNlOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIGI6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgcDogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgfTtcblxuICAvLyBEaXNwbGF5IG9iamVjdHNcbiAgcHJpdmF0ZSBza3lJbWchOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSBiZ0dyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZvZ0dyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZHJpbGxSaWdTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdGJtU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHN0cnVjdHVyZVNwcml0ZXM6IE1hcDxzdHJpbmcsIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZT4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgZGVwdGhMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSBzdHJhdGFMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSBwb3J0YWxMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHRhcmdldExhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gVGhyb3R0bGluZ1xuICBwcml2YXRlIHVpU3luY0FjY3VtID0gMDtcbiAgcHJpdmF0ZSB0Ym1TZnhBY2N1bSA9IDA7XG4gIHByaXZhdGUgcHVtcFNmeEFjY3VtID0gMDtcbiAgcHJpdmF0ZSBib3VuZFJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdHZW9sb2d5U2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGJpbmRDYWxsYmFja3MoY2I6IFNjZW5lQ2FsbGJhY2tzKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYjtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdza3lfc3VyZmFjZScsICdhc3NldHMvYmFja2dyb3VuZHMvc2t5X3N1cmZhY2UucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkcmlsbF9yaWcnLCAnYXNzZXRzL3Nwcml0ZXMvZHJpbGxfcmlnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndGJtX3NoaWVsZCcsICdhc3NldHMvc3ByaXRlcy90Ym1fc2hpZWxkLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYnJpZGdlX3BpZXInLCAnYXNzZXRzL3Nwcml0ZXMvYnJpZGdlX3BpZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdWJ3YXlfc3RhdGlvbicsICdhc3NldHMvc3ByaXRlcy9zdWJ3YXlfc3RhdGlvbi5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNvbXB1dGVMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgLy8gU2t5IHRpbGUgc3ByaXRlXG4gICAgdGhpcy5za3lJbWcgPSB0aGlzLmFkZC50aWxlU3ByaXRlKDAsIDAsIHRoaXMubGF5b3V0LndpZHRoLCB0aGlzLmxheW91dC5zdXJmYWNlWSArIDgwLCAnc2t5X3N1cmZhY2UnKTtcbiAgICB0aGlzLnNreUltZy5zZXRPcmlnaW4oMCwgMCk7XG4gICAgdGhpcy5za3lJbWcuc2V0RGVwdGgoMCk7XG5cbiAgICB0aGlzLmJnR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuZm9nR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuICAgIHRoaXMuZnhHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOCk7XG5cbiAgICAvLyBEcmlsbCByaWcgc3ByaXRlXG4gICAgdGhpcy5kcmlsbFJpZ1Nwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdkcmlsbF9yaWcnKS5zZXRPcmlnaW4oMC41LCAwLjk0KS5zZXREZXB0aCg3KTtcblxuICAgIC8vIFRCTSBzcHJpdGVcbiAgICB0aGlzLnRibVNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICd0Ym1fc2hpZWxkJykuc2V0T3JpZ2luKDAuNTUsIDAuNSkuc2V0RGVwdGgoNykuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBEZXB0aCBydWxlciBsYWJlbHMgKDBtIHRvIDQwbSlcbiAgICB0aGlzLmRlcHRoTGFiZWxzID0gW107XG4gICAgZm9yIChsZXQgZCA9IDA7IGQgPD0gNDA7IGQgKz0gMTApIHtcbiAgICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDYsIDAsIGAke2R9bWAsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgY29sb3I6ICcjZTVmMmZjJyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTMyMDJkZGQnLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNCwgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0RGVwdGgoMTApO1xuICAgICAgdGhpcy5kZXB0aExhYmVscy5wdXNoKHR4dCk7XG4gICAgfVxuICAgIHRoaXMucG9zaXRpb25EZXB0aExhYmVscygpO1xuXG4gICAgdGhpcy5wb3J0YWxMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnV0VTVCBQT1JUQUwnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZTI5YScsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMxNDI1MzZkZCcsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogNSwgeTogMiB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAxKVxuICAgICAgLnNldERlcHRoKDEwKVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy50YXJnZXRMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnVEFSR0VUIFNUQVRJT04nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnIzhlZjViZScsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMxNDI1MzZkZCcsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogNSwgeTogMiB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAxKVxuICAgICAgLnNldERlcHRoKDEwKVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgLy8gS2V5Ym9hcmQgYmluZGluZ3NcbiAgICBpZiAodGhpcy5pbnB1dC5rZXlib2FyZCkge1xuICAgICAgdGhpcy5rZXlzID0ge1xuICAgICAgICB1cDogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlVQKSxcbiAgICAgICAgZG93bjogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkRPV04pLFxuICAgICAgICBsZWZ0OiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuTEVGVCksXG4gICAgICAgIHJpZ2h0OiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuUklHSFQpLFxuICAgICAgICB3OiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVyksXG4gICAgICAgIHM6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5TKSxcbiAgICAgICAgYTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkEpLFxuICAgICAgICBkOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRCksXG4gICAgICAgIHNwYWNlOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuU1BBQ0UpLFxuICAgICAgICBiOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuQiksXG4gICAgICAgIHA6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5QKSxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgLy8gUG9pbnRlciBpbnRlcmFjdGlvbnMgb24gY2FudmFzXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocHRyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmhhbmRsZUNhbnZhc1BvaW50ZXJEb3duKHB0cik7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwdHI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25Ub29sdGlwQ2hhbmdlKG51bGwpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5kcmFnU3RlZXJpbmcgJiYgdGhpcy5waGFzZSA9PT0gJ3RibScpIHtcbiAgICAgICAgY29uc3QgZHkgPSBwdHIueSAtIHRoaXMuZHJhZ0xhc3RZO1xuICAgICAgICB0aGlzLmRyYWdMYXN0WSA9IHB0ci55O1xuICAgICAgICB0aGlzLnRibS5kZXB0aE0gPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnRibS5kZXB0aE0gKyBkeSAvIHRoaXMubGF5b3V0LnB4UGVyTSwgMTAsIDM2KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgdGhpcy51cGRhdGVIb3ZlclRvb2x0aXAocHRyLngsIHB0ci55KTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsICgpID0+IHtcbiAgICAgIHRoaXMuZHJhZ1N0ZWVyaW5nID0gZmFsc2U7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJvdW5kUmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5jb21wdXRlTGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgICAgdGhpcy5wb3NpdGlvblN0YXRpY1Nwcml0ZXMoKTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemVIYW5kbGVyKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYm91bmRSZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmJvdW5kUmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgICB0aGlzLnN0cnVjdHVyZVNwcml0ZXMuZm9yRWFjaCgocykgPT4gcy5kZXN0cm95KCkpO1xuICAgICAgdGhpcy5zdHJ1Y3R1cmVTcHJpdGVzLmNsZWFyKCk7XG4gICAgICB0aGlzLnN0cmF0YUxhYmVscy5mb3JFYWNoKCh0KSA9PiB0LmRlc3Ryb3koKSk7XG4gICAgICB0aGlzLnN0cmF0YUxhYmVscyA9IFtdO1xuICAgIH0pO1xuXG4gICAgLy8gTG9hZCBpbml0aWFsIGNvbnRyYWN0IGZvciBsaXZlIGJhY2tncm91bmQgcHJldmlld1xuICAgIHRoaXMubG9hZENvbnRyYWN0KDEsIGZhbHNlKTtcbiAgICB0aGlzLnBvc2l0aW9uU3RhdGljU3ByaXRlcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlTGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaXNOYXJyb3cgPSB3IDwgNzAwO1xuICAgIGNvbnN0IGxlZnQgPSBpc05hcnJvdyA/IDM2IDogNTI7XG4gICAgY29uc3QgcmlnaHQgPSB3IC0gKGlzTmFycm93ID8gMTIgOiAyMik7XG4gICAgY29uc3Qgc3VyZmFjZVkgPSBNYXRoLnJvdW5kKGggKiAoaXNOYXJyb3cgPyAwLjMwIDogMC4yOSkpO1xuICAgIGNvbnN0IGJvdHRvbVkgPSBNYXRoLnJvdW5kKGggKiAoaXNOYXJyb3cgPyAwLjgwIDogMC44MykpO1xuICAgIGNvbnN0IHBsb3RXID0gTWF0aC5tYXgoMjIwLCByaWdodCAtIGxlZnQpO1xuICAgIGNvbnN0IHBsb3RIID0gTWF0aC5tYXgoMTgwLCBib3R0b21ZIC0gc3VyZmFjZVkpO1xuICAgIGNvbnN0IG1heERlcHRoTSA9IDQwO1xuXG4gICAgdGhpcy5sYXlvdXQgPSB7XG4gICAgICB3aWR0aDogdyxcbiAgICAgIGhlaWdodDogaCxcbiAgICAgIGxlZnQsXG4gICAgICByaWdodCxcbiAgICAgIHBsb3RXLFxuICAgICAgc3VyZmFjZVksXG4gICAgICBib3R0b21ZLFxuICAgICAgcGxvdEgsXG4gICAgICBtYXhEZXB0aE0sXG4gICAgICBweFBlck06IHBsb3RIIC8gbWF4RGVwdGhNLFxuICAgIH07XG5cbiAgICBpZiAodGhpcy5za3lJbWcpIHtcbiAgICAgIHRoaXMuc2t5SW1nLnNldFNpemUodywgc3VyZmFjZVkgKyA0KTtcbiAgICAgIC8vIHNreV9zdXJmYWNlIGlzIDIwNDh4MTAyNCB3aXRoIGNpdHkgc2t5bGluZSArIHJpdmVyIGhvcml6b24gYXJvdW5kIHkgPSA2MTBweC5cbiAgICAgIC8vIFNjYWxlIHRvIGZpdCBzdXJmYWNlWSBjbGVhbmx5IGFuZCBzaGlmdCB0aWxlUG9zaXRpb25ZIHNvIHRoZSBza3lsaW5lIHNpdHMgcmlnaHQgb24gc3VyZmFjZVkuXG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHN1cmZhY2VZIC8gNTYwLCB3IC8gMjA0OCk7XG4gICAgICB0aGlzLnNreUltZy5zZXRUaWxlU2NhbGUoc2NhbGUsIHNjYWxlKTtcbiAgICAgIHRoaXMuc2t5SW1nLnRpbGVQb3NpdGlvblkgPSBNYXRoLm1heCgwLCA2MDUgLSBzdXJmYWNlWSAvIHNjYWxlKTtcbiAgICAgIHRoaXMuc2t5SW1nLnNldFBvc2l0aW9uKDAsIDApO1xuICAgIH1cblxuICAgIHRoaXMucG9zaXRpb25EZXB0aExhYmVscygpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3NpdGlvbkRlcHRoTGFiZWxzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sYXlvdXQgfHwgdGhpcy5kZXB0aExhYmVscy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICB0aGlzLmRlcHRoTGFiZWxzLmZvckVhY2goKGxibCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBkID0gaWR4ICogMTA7XG4gICAgICBsYmwuc2V0UG9zaXRpb24oNCwgTWF0aC5yb3VuZCh0aGlzLmxheW91dC5zdXJmYWNlWSArIGQgKiB0aGlzLmxheW91dC5weFBlck0gLSA4KSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUluaXRpYWxUYm0oYzogQ29udHJhY3REZWYpOiBUYm1TdGF0ZSB7XG4gICAgY29uc3Qgc3RhcnREZXB0aCA9IGMudGJtU3RhcnREZXB0aE0gPz8gMjE7XG4gICAgY29uc3QgdGFyZ2V0UCA9IHRoaXMuY29tcHV0ZVRhcmdldFByZXNzdXJlKGMsIDAuMDgsIHN0YXJ0RGVwdGgpO1xuICAgIHJldHVybiB7XG4gICAgICBhY3RpdmU6IGZhbHNlLFxuICAgICAgbW92aW5nOiBmYWxzZSxcbiAgICAgIHhOb3JtOiAwLjA4LFxuICAgICAgZGVwdGhNOiBzdGFydERlcHRoLFxuICAgICAgcGl0Y2hEZWc6IDAsXG4gICAgICBjaGFtYmVyUHJlc3N1cmU6IHRhcmdldFAsXG4gICAgICB0YXJnZXRQcmVzc3VyZTogdGFyZ2V0UCxcbiAgICAgIGZsb29kaW5nOiAwLFxuICAgICAgYmxvd291dEFjdGl2ZTogZmFsc2UsXG4gICAgICBidWxraGVhZFNlYWxlZDogZmFsc2UsXG4gICAgICBwdW1wQWN0aXZlOiBmYWxzZSxcbiAgICAgIHNvbmFyQ29vbGRvd246IDAsXG4gICAgICBzaW5raG9sZURhbWFnZTogMCxcbiAgICAgIHJlYWNoZWRHb2FsOiBmYWxzZSxcbiAgICB9O1xuICB9XG5cbiAgLy8gPT09PT0gUHVibGljIENvbnRyb2wgQVBJIChjYWxsZWQgYnkgSFVEIC8gbWFpbi50cyAvIHdpbmRvdy5nYW1lKSA9PT09PVxuXG4gIHB1YmxpYyBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMubG9hZENvbnRyYWN0KDEsIHRydWUpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0Q29udHJhY3QoY29udHJhY3RJZDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmxvYWRDb250cmFjdChjb250cmFjdElkLCB0cnVlKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHJldHJ5Q29udHJhY3QoKTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RDb250cmFjdCh0aGlzLmNvbnRyYWN0LmlkKTtcbiAgfVxuXG4gIHB1YmxpYyBuZXh0Q29udHJhY3QoKTogdm9pZCB7XG4gICAgY29uc3QgbmV4dElkID0gdGhpcy5jb250cmFjdC5pZCA8IENPTlRSQUNUUy5sZW5ndGggPyB0aGlzLmNvbnRyYWN0LmlkICsgMSA6IDE7XG4gICAgdGhpcy5zZWxlY3RDb250cmFjdChuZXh0SWQpO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICB9XG5cbiAgcHVibGljIHByb2NlZWRGcm9tSW52ZXN0aWdhdGlvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ2ludmVzdGlnYXRlJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLmJvcmluZ3MuZmlsdGVyKChiKSA9PiBiLmNvbXBsZXRlKS5sZW5ndGggPCB0aGlzLmNvbnRyYWN0LnJlcXVpcmVkQm9yaW5ncykge1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoYERyaWxsIGF0IGxlYXN0ICR7dGhpcy5jb250cmFjdC5yZXF1aXJlZEJvcmluZ3N9IGNvcmUgc2FtcGxlcyBmaXJzdCFgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc291bmQucGxheSgnY2xpY2snKTtcbiAgICBpZiAodGhpcy5jb250cmFjdC5oYXNGb3VuZGF0aW9uUGhhc2UpIHtcbiAgICAgIHRoaXMuZW50ZXJGb3VuZGF0aW9uUGhhc2UoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuY29udHJhY3QuaGFzVGJtUGhhc2UpIHtcbiAgICAgIHRoaXMuZW50ZXJUYm1QaGFzZSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRGb3VuZGF0aW9uS2luZChraW5kOiBGb3VuZGF0aW9uS2luZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnZm91bmRhdGlvbicgfHwgdGhpcy5xdWFrZVJ1bm5pbmcpIHJldHVybjtcbiAgICBjb25zdCBmcCA9IHRoaXMuZm91bmRhdGlvbnMuZ2V0KHRoaXMuc2VsZWN0ZWRTbG90SWQpO1xuICAgIGlmICghZnApIHJldHVybjtcbiAgICBjb25zdCBwcmV2Q29zdCA9IHRoaXMuZ2V0Rm91bmRhdGlvbkNvc3QoZnApO1xuICAgIGNvbnN0IG5leHREZXB0aCA9IGtpbmQgPT09ICdzaGFsbG93JyA/IDYgOiBNYXRoLm1heChmcC5kZXB0aE0sIDI2KTtcbiAgICBjb25zdCBjYW5kaWRhdGU6IEZvdW5kYXRpb25QbGFjZW1lbnQgPSB7IC4uLmZwLCBraW5kLCBkZXB0aE06IG5leHREZXB0aCB9O1xuICAgIGNvbnN0IG5leHRDb3N0ID0gdGhpcy5nZXRGb3VuZGF0aW9uQ29zdChjYW5kaWRhdGUpO1xuICAgIGlmICh0aGlzLmJ1ZGdldCArIHByZXZDb3N0IC0gbmV4dENvc3QgPCAwKSB7XG4gICAgICBzb3VuZC5wbGF5KCdhbGFybScpO1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoJ05vdCBlbm91Z2ggYnVkZ2V0IGZvciB0aGlzIGZvdW5kYXRpb24hJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuYnVkZ2V0ID0gdGhpcy5idWRnZXQgKyBwcmV2Q29zdCAtIG5leHRDb3N0O1xuICAgIHRoaXMuZm91bmRhdGlvbnMuc2V0KHRoaXMuc2VsZWN0ZWRTbG90SWQsIGNhbmRpZGF0ZSk7XG4gICAgc291bmQucGxheSgncGxhY2UnKTtcbiAgICBpZiAoa2luZCA9PT0gJ3BpbGVzJykge1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uQ29uY2VwdFRyaWdnZXIoJ2RlZXBfcGlsZXMnKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jRm91bmRhdGlvblVpKCk7XG4gICAgdGhpcy51cGRhdGVUdXRvcmlhbFRleHQoKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZURyYWluYWdlQ29sdW1ucygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ2ZvdW5kYXRpb24nIHx8IHRoaXMucXVha2VSdW5uaW5nKSByZXR1cm47XG4gICAgY29uc3QgZnAgPSB0aGlzLmZvdW5kYXRpb25zLmdldCh0aGlzLnNlbGVjdGVkU2xvdElkKTtcbiAgICBpZiAoIWZwKSByZXR1cm47XG4gICAgY29uc3QgcHJldkNvc3QgPSB0aGlzLmdldEZvdW5kYXRpb25Db3N0KGZwKTtcbiAgICBjb25zdCBjYW5kaWRhdGU6IEZvdW5kYXRpb25QbGFjZW1lbnQgPSB7IC4uLmZwLCBoYXNEcmFpbmFnZTogIWZwLmhhc0RyYWluYWdlIH07XG4gICAgY29uc3QgbmV4dENvc3QgPSB0aGlzLmdldEZvdW5kYXRpb25Db3N0KGNhbmRpZGF0ZSk7XG4gICAgaWYgKHRoaXMuYnVkZ2V0ICsgcHJldkNvc3QgLSBuZXh0Q29zdCA8IDApIHtcbiAgICAgIHNvdW5kLnBsYXkoJ2FsYXJtJyk7XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25Ub2FzdCgnTm90IGVub3VnaCBidWRnZXQgZm9yIGRyYWluYWdlIGNvbHVtbnMhJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuYnVkZ2V0ID0gdGhpcy5idWRnZXQgKyBwcmV2Q29zdCAtIG5leHRDb3N0O1xuICAgIHRoaXMuZm91bmRhdGlvbnMuc2V0KHRoaXMuc2VsZWN0ZWRTbG90SWQsIGNhbmRpZGF0ZSk7XG4gICAgc291bmQucGxheSgncGxhY2UnKTtcbiAgICBpZiAoY2FuZGlkYXRlLmhhc0RyYWluYWdlKSB7XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25Db25jZXB0VHJpZ2dlcignZHJhaW5hZ2VfY29sdW1ucycpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNGb3VuZGF0aW9uVWkoKTtcbiAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsVGV4dCgpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgYWRqdXN0UGlsZURlcHRoKGRlbHRhTTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdmb3VuZGF0aW9uJyB8fCB0aGlzLnF1YWtlUnVubmluZykgcmV0dXJuO1xuICAgIGNvbnN0IGZwID0gdGhpcy5mb3VuZGF0aW9ucy5nZXQodGhpcy5zZWxlY3RlZFNsb3RJZCk7XG4gICAgaWYgKCFmcCB8fCBmcC5raW5kICE9PSAncGlsZXMnKSB7XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25Ub2FzdCgnU3dpdGNoIHRvIEJlZHJvY2sgUGlsZXMgdG8gYWRqdXN0IHBpbGUgZGVwdGghJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGZwLmRlcHRoTSA9IFBoYXNlci5NYXRoLkNsYW1wKGZwLmRlcHRoTSArIGRlbHRhTSwgMTIsIDM2KTtcbiAgICBzb3VuZC5wbGF5KCdjbGljaycsIHsgcmF0ZTogZGVsdGFNID4gMCA/IDEuMSA6IDAuOTIgfSk7XG4gICAgdGhpcy5zeW5jRm91bmRhdGlvblVpKCk7XG4gIH1cblxuICBwdWJsaWMgcnVuRWFydGhxdWFrZVRlc3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdmb3VuZGF0aW9uJyB8fCB0aGlzLnF1YWtlUnVubmluZykgcmV0dXJuO1xuICAgIHRoaXMucXVha2VSdW5uaW5nID0gdHJ1ZTtcbiAgICB0aGlzLnF1YWtlRG9uZSA9IGZhbHNlO1xuICAgIHRoaXMucXVha2VUaW1lciA9IDMuNjtcbiAgICB0aGlzLmNhbGxiYWNrcz8ub25Db25jZXB0VHJpZ2dlcignbGlxdWVmYWN0aW9uJyk7XG4gICAgc291bmQucGxheSgncXVha2UnKTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgzNDAwLCAwLjAwOCk7XG5cbiAgICAvLyBFdmFsdWF0ZSBlYWNoIGZvdW5kYXRpb24gc2xvdCdzIGdlb3RlY2huaWNhbCBzdGFiaWxpdHlcbiAgICBmb3IgKGNvbnN0IHNsb3Qgb2YgdGhpcy5jb250cmFjdC5mb3VuZGF0aW9uU2xvdHMpIHtcbiAgICAgIGNvbnN0IGZwID0gdGhpcy5mb3VuZGF0aW9ucy5nZXQoc2xvdC5pZCk7XG4gICAgICBpZiAoIWZwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGJlZHJvY2tNID0gZ2V0QmVkcm9ja0RlcHRoQXQodGhpcy5jb250cmFjdCwgc2xvdC54Tm9ybSk7XG4gICAgICBjb25zdCBhbmNob3JlZEluQmVkcm9jayA9IGZwLmtpbmQgPT09ICdwaWxlcycgJiYgZnAuZGVwdGhNID49IGJlZHJvY2tNICsgMS4yO1xuICAgICAgY29uc3QgbmVlZHNEcmFpbmFnZVRvbyA9IHRoaXMuY29udHJhY3QucXVha2VNYWduaXR1ZGUgPj0gNi42O1xuXG4gICAgICBpZiAoYW5jaG9yZWRJbkJlZHJvY2sgJiYgKCFuZWVkc0RyYWluYWdlVG9vIHx8IGZwLmhhc0RyYWluYWdlKSkge1xuICAgICAgICBmcC5wYXNzZWQgPSB0cnVlO1xuICAgICAgfSBlbHNlIGlmIChmcC5raW5kID09PSAncGlsZXMnICYmIGZwLmRlcHRoTSA+PSBiZWRyb2NrTSAtIDIgJiYgZnAuaGFzRHJhaW5hZ2UpIHtcbiAgICAgICAgZnAucGFzc2VkID0gdHJ1ZTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGZwLnBhc3NlZCA9IGZhbHNlO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc3luY0ZvdW5kYXRpb25VaSgpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblR1dG9yaWFsVXBkYXRlKFxuICAgICAgYE1hZ25pdHVkZSAke3RoaXMuY29udHJhY3QucXVha2VNYWduaXR1ZGUudG9GaXhlZCgxKX0gRWFydGhxdWFrZSEgV2F0Y2ggaG93IGxvb3NlIHdldCBzYW5kIGJlaGF2ZXMhYCxcbiAgICApO1xuICB9XG5cbiAgLy8gVEJNIENvbnRyb2xzXG4gIHB1YmxpYyBzZXRTdGVlcklucHV0KGRpcjogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGVlckRpciA9IGRpcjtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQcmVzc3VyZUlucHV0KGRpcjogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wcmVzc0RpciA9IGRpcjtcbiAgfVxuXG4gIHB1YmxpYyBudWRnZVByZXNzdXJlKGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3RibScpIHJldHVybjtcbiAgICB0aGlzLnRibS5jaGFtYmVyUHJlc3N1cmUgPSBQaGFzZXIuTWF0aC5DbGFtcChcbiAgICAgIE1hdGgucm91bmQoKHRoaXMudGJtLmNoYW1iZXJQcmVzc3VyZSArIGRlbHRhKSAqIDEwKSAvIDEwLFxuICAgICAgMC41LFxuICAgICAgNi4wLFxuICAgICk7XG4gICAgc291bmQucGxheSgnY2xpY2snLCB7IHJhdGU6IGRlbHRhID4gMCA/IDEuMDggOiAwLjkyIH0pO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblRibVVpU3luYyh7IC4uLnRoaXMudGJtIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZVRibU1vdmluZygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3RibScpIHJldHVybjtcbiAgICBpZiAodGhpcy50Ym0uYmxvd291dEFjdGl2ZSB8fCB0aGlzLnRibS5mbG9vZGluZyA+IDE1KSB7XG4gICAgICBzb3VuZC5wbGF5KCdhbGFybScpO1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoJ1NlYWwgYnVsa2hlYWQgYW5kIGRyYWluIGZsb29kZWQgY2hhbWJlciBiZWZvcmUgYm9yaW5nIScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnRibS5tb3ZpbmcgPSAhdGhpcy50Ym0ubW92aW5nO1xuICAgIHNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uVGJtVWlTeW5jKHsgLi4udGhpcy50Ym0gfSk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclNvbmFyUGluZygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3RibScpIHJldHVybjtcbiAgICBpZiAodGhpcy50Ym0uc29uYXJDb29sZG93biA+IDApIHJldHVybjtcbiAgICB0aGlzLnRibS5zb25hckNvb2xkb3duID0gMS42O1xuICAgIGNvbnN0IHR4ID0gdGhpcy54Tm9ybVRvUHgodGhpcy50Ym0ueE5vcm0pICsgMjg7XG4gICAgY29uc3QgdHkgPSB0aGlzLmRlcHRoVG9QeCh0aGlzLnRibS5kZXB0aE0pO1xuICAgIHRoaXMuc29uYXJXYXZlcy5wdXNoKHtcbiAgICAgIHg6IHR4LFxuICAgICAgeTogdHksXG4gICAgICByYWRpdXM6IDEyLFxuICAgICAgbWF4UmFkaXVzOiBNYXRoLm1heCgxOTAsIHRoaXMubGF5b3V0LnBsb3RXICogMC4zNCksXG4gICAgICBhbHBoYTogMSxcbiAgICB9KTtcbiAgICBzb3VuZC5wbGF5KCdzb25hcicpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkNvbmNlcHRUcmlnZ2VyKCdzb25hcl9wb2NrZXRzJyk7XG5cbiAgICAvLyBSZXZlYWwgd2F0ZXIgcG9ja2V0cyBhaGVhZCB3aXRoaW4gc29uYXIgcmFuZ2VcbiAgICBsZXQgZm91bmRBbnkgPSBmYWxzZTtcbiAgICBmb3IgKGNvbnN0IHdwIG9mIHRoaXMud2F0ZXJQb2NrZXRzKSB7XG4gICAgICBjb25zdCBkeCA9IHdwLnhOb3JtIC0gdGhpcy50Ym0ueE5vcm07XG4gICAgICBpZiAoZHggPiAtMC4wNCAmJiBkeCA8IDAuMzYpIHtcbiAgICAgICAgaWYgKCF3cC5yZXZlYWxlZCkge1xuICAgICAgICAgIHdwLnJldmVhbGVkID0gdHJ1ZTtcbiAgICAgICAgICBmb3VuZEFueSA9IHRydWU7XG4gICAgICAgICAgdGhpcy5zY29yZSArPSA1MDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnJldmVhbGVkWm9uZXMucHVzaCh7IHhOb3JtOiBNYXRoLm1pbigxLCB0aGlzLnRibS54Tm9ybSArIDAuMTgpLCBoYWxmV2lkdGhOb3JtOiAwLjE2IH0pO1xuICAgIGlmIChmb3VuZEFueSkge1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoJ1NvbmFyIGRldGVjdGVkIGEgcHJlc3N1cml6ZWQgd2F0ZXIgcG9ja2V0IGFoZWFkISBTdGVlciBhcm91bmQgaXQuJyk7XG4gICAgfVxuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgc2VhbEJ1bGtoZWFkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAndGJtJyB8fCAhdGhpcy50Ym0uYmxvd291dEFjdGl2ZSkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnRibS5idWxraGVhZFNlYWxlZCkgcmV0dXJuO1xuICAgIHRoaXMudGJtLmJ1bGtoZWFkU2VhbGVkID0gdHJ1ZTtcbiAgICBzb3VuZC5wbGF5KCdidWxraGVhZCcpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblRvYXN0KCdCdWxraGVhZCBzZWFsZWQhIE5vdyBhY3RpdmF0ZSBQdW1wIFdhdGVyIHRvIGRyYWluIHRoZSBjaGFtYmVyLicpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblRibVVpU3luYyh7IC4uLnRoaXMudGJtIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZURld2F0ZXJpbmdQdW1wKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAndGJtJykgcmV0dXJuO1xuICAgIGlmICghdGhpcy50Ym0uYnVsa2hlYWRTZWFsZWQgJiYgdGhpcy50Ym0uYmxvd291dEFjdGl2ZSkge1xuICAgICAgc291bmQucGxheSgnYWxhcm0nKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblRvYXN0KCdTZWFsIHRoZSBCdWxraGVhZCBmaXJzdCBzbyBtb3JlIHdhdGVyIHN0b3BzIHJ1c2hpbmcgaW4hJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLnRibS5mbG9vZGluZyA8PSAwKSByZXR1cm47XG4gICAgdGhpcy50Ym0ucHVtcEFjdGl2ZSA9ICF0aGlzLnRibS5wdW1wQWN0aXZlO1xuICAgIHNvdW5kLnBsYXkoJ3B1bXAnKTtcbiAgICB0aGlzLmNhbGxiYWNrcz8ub25UYm1VaVN5bmMoeyAuLi50aGlzLnRibSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCBNYXRoLmNlaWwodGhpcy5pbnRlZ3JpdHkgLyAzNCkpLFxuICAgICAgY29udHJhY3RJZDogdGhpcy5jb250cmFjdC5pZCxcbiAgICAgIGNvbnRyYWN0TmFtZTogdGhpcy5jb250cmFjdC5uYW1lLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBidWRnZXQ6IHRoaXMuYnVkZ2V0LFxuICAgICAgaW50ZWdyaXR5OiBNYXRoLnJvdW5kKHRoaXMuaW50ZWdyaXR5KSxcbiAgICAgIGJvcmluZ3NDb21wbGV0ZWQ6IHRoaXMuYm9yaW5ncy5maWx0ZXIoKGIpID0+IGIuY29tcGxldGUpLmxlbmd0aCxcbiAgICAgIGJvcmluZ3NSZXF1aXJlZDogdGhpcy5jb250cmFjdC5yZXF1aXJlZEJvcmluZ3MsXG4gICAgICB0Ym1Qcm9ncmVzczogdGhpcy5jb250cmFjdC5oYXNUYm1QaGFzZVxuICAgICAgICA/IE1hdGgucm91bmQoXG4gICAgICAgICAgICBQaGFzZXIuTWF0aC5DbGFtcChcbiAgICAgICAgICAgICAgKHRoaXMudGJtLnhOb3JtIC0gMC4wOCkgLyBNYXRoLm1heCgwLjAxLCAodGhpcy5jb250cmFjdC50Ym1UYXJnZXRYTm9ybSA/PyAwLjkpIC0gMC4wOCksXG4gICAgICAgICAgICAgIDAsXG4gICAgICAgICAgICAgIDEsXG4gICAgICAgICAgICApICogMTAwLFxuICAgICAgICAgIClcbiAgICAgICAgOiAwLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQodGhpcy5waGFzZSA9PT0gJ3RibScgPyB0aGlzLnhOb3JtVG9QeCh0aGlzLnRibS54Tm9ybSkgOiB0aGlzLnhOb3JtVG9QeCh0aGlzLmRyaWxsUmlnWE5vcm0pKSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLnBoYXNlID09PSAndGJtJyA/IHRoaXMuZGVwdGhUb1B4KHRoaXMudGJtLmRlcHRoTSkgOiB0aGlzLmxheW91dC5zdXJmYWNlWSksXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc2ltU3RlcChzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IDEgLyA2MDtcbiAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAvIGR0KSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJDcm9zc1NlY3Rpb24oKTtcbiAgfVxuXG4gIC8vID09PT09IENvbnRyYWN0ICYgUGhhc2UgU2V0dXAgPT09PT1cblxuICBwcml2YXRlIGxvYWRDb250cmFjdChjb250cmFjdElkOiBudW1iZXIsIHRyaWdnZXJJbnRyb0NvbmNlcHQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBpZHggPSBNYXRoLm1heCgwLCBDT05UUkFDVFMuZmluZEluZGV4KChjKSA9PiBjLmlkID09PSBjb250cmFjdElkKSk7XG4gICAgdGhpcy5jb250cmFjdEluZGV4ID0gaWR4O1xuICAgIHRoaXMuY29udHJhY3QgPSBDT05UUkFDVFNbaWR4XTtcbiAgICB0aGlzLnBoYXNlID0gJ2ludmVzdGlnYXRlJztcbiAgICB0aGlzLmJ1ZGdldCA9IHRoaXMuY29udHJhY3QuYnVkZ2V0O1xuICAgIHRoaXMuaW50ZWdyaXR5ID0gMTAwO1xuICAgIHRoaXMuYm9yaW5ncyA9IFtdO1xuICAgIHRoaXMucmV2ZWFsZWRab25lcyA9IFt7IHhOb3JtOiAwLjA2LCBoYWxmV2lkdGhOb3JtOiAwLjA2IH1dO1xuICAgIHRoaXMud2F0ZXJQb2NrZXRzID0gdGhpcy5jb250cmFjdC53YXRlclBvY2tldHMubWFwKCh3cCkgPT4gKHtcbiAgICAgIC4uLndwLFxuICAgICAgcmV2ZWFsZWQ6IGZhbHNlLFxuICAgICAgYnJlYWNoZWQ6IGZhbHNlLFxuICAgICAgZHJhaW5lZDogMCxcbiAgICB9KSk7XG4gICAgdGhpcy5mb3VuZGF0aW9ucy5jbGVhcigpO1xuICAgIHRoaXMuc2lua2hvbGVzID0gW107XG4gICAgdGhpcy5xdWFrZVJ1bm5pbmcgPSBmYWxzZTtcbiAgICB0aGlzLnF1YWtlRG9uZSA9IGZhbHNlO1xuICAgIHRoaXMucXVha2VUaW1lciA9IDA7XG4gICAgdGhpcy5hY3RpdmVEcmlsbGluZ0JvcmluZyA9IG51bGw7XG4gICAgdGhpcy5kcmlsbFJpZ1hOb3JtID0gMC4xNjtcbiAgICB0aGlzLmRyaWxsUmlnVGFyZ2V0WE5vcm0gPSAwLjE2O1xuICAgIHRoaXMudGJtID0gdGhpcy5jcmVhdGVJbml0aWFsVGJtKHRoaXMuY29udHJhY3QpO1xuICAgIHRoaXMudHVubmVsUGF0aCA9IFtdO1xuICAgIHRoaXMuc29uYXJXYXZlcyA9IFtdO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG5cbiAgICAvLyBSZWNyZWF0ZSBzdHJ1Y3R1cmUgc3ByaXRlcyBmb3IgdGhpcyBjb250cmFjdFxuICAgIHRoaXMuc3RydWN0dXJlU3ByaXRlcy5mb3JFYWNoKChzKSA9PiBzLmRlc3Ryb3koKSk7XG4gICAgdGhpcy5zdHJ1Y3R1cmVTcHJpdGVzLmNsZWFyKCk7XG5cbiAgICBmb3IgKGNvbnN0IHNsb3Qgb2YgdGhpcy5jb250cmFjdC5mb3VuZGF0aW9uU2xvdHMpIHtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZSgwLCAwLCBzbG90LnN0cnVjdHVyZSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuOTYpXG4gICAgICAgIC5zZXREZXB0aCg2KVxuICAgICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB0aGlzLnN0cnVjdHVyZVNwcml0ZXMuc2V0KHNsb3QuaWQsIHNwcml0ZSk7XG4gICAgICB0aGlzLmZvdW5kYXRpb25zLnNldChzbG90LmlkLCB7XG4gICAgICAgIHNsb3RJZDogc2xvdC5pZCxcbiAgICAgICAga2luZDogJ3NoYWxsb3cnLFxuICAgICAgICBkZXB0aE06IDYsXG4gICAgICAgIGhhc0RyYWluYWdlOiBmYWxzZSxcbiAgICAgICAgdGlsdERlZzogMCxcbiAgICAgICAgc2lua006IDAsXG4gICAgICAgIHBhc3NlZDogbnVsbCxcbiAgICAgIH0pO1xuICAgIH1cbiAgICB0aGlzLnNlbGVjdGVkU2xvdElkID0gdGhpcy5jb250cmFjdC5mb3VuZGF0aW9uU2xvdHNbMF0/LmlkID8/ICcnO1xuXG4gICAgdGhpcy5kcmlsbFJpZ1Nwcml0ZS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIHRoaXMudGJtU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMucG9ydGFsTGFiZWwuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy50YXJnZXRMYWJlbC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIHRoaXMucG9zaXRpb25TdGF0aWNTcHJpdGVzKCk7XG4gICAgdGhpcy51cGRhdGVUdXRvcmlhbFRleHQoKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIHZvaWQgdHJpZ2dlckludHJvQ29uY2VwdDtcbiAgfVxuXG4gIHByaXZhdGUgZW50ZXJGb3VuZGF0aW9uUGhhc2UoKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSA9ICdmb3VuZGF0aW9uJztcbiAgICB0aGlzLmRyaWxsUmlnU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuc3RydWN0dXJlU3ByaXRlcy5mb3JFYWNoKChzKSA9PiBzLnNldFZpc2libGUodHJ1ZSkpO1xuICAgIC8vIERlZHVjdCBiYXNlIHNoYWxsb3cgZm9vdGluZyBjb3N0IGZvciBlYWNoIHNsb3QgYWxyZWFkeSBpbmNsdWRlZFxuICAgIGZvciAoY29uc3Qgc2xvdCBvZiB0aGlzLmNvbnRyYWN0LmZvdW5kYXRpb25TbG90cykge1xuICAgICAgdGhpcy5idWRnZXQgPSBNYXRoLm1heCgwLCB0aGlzLmJ1ZGdldCAtIENPU1RfU0hBTExPVyk7XG4gICAgfVxuICAgIHRoaXMucG9zaXRpb25TdGF0aWNTcHJpdGVzKCk7XG4gICAgdGhpcy5zeW5jRm91bmRhdGlvblVpKCk7XG4gICAgdGhpcy51cGRhdGVUdXRvcmlhbFRleHQoKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkNvbmNlcHRUcmlnZ2VyKCdkZWVwX3BpbGVzJyk7XG4gIH1cblxuICBwcml2YXRlIGVudGVyVGJtUGhhc2UoKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSA9ICd0Ym0nO1xuICAgIHRoaXMuZHJpbGxSaWdTcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy50Ym0gPSB0aGlzLmNyZWF0ZUluaXRpYWxUYm0odGhpcy5jb250cmFjdCk7XG4gICAgdGhpcy50Ym0uYWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnRibS5tb3ZpbmcgPSBmYWxzZTtcbiAgICB0aGlzLnR1bm5lbFBhdGggPSBbeyB4Tm9ybTogdGhpcy50Ym0ueE5vcm0sIGRlcHRoTTogdGhpcy50Ym0uZGVwdGhNIH1dO1xuICAgIHRoaXMudGJtU3ByaXRlLnNldFZpc2libGUodHJ1ZSk7XG4gICAgdGhpcy5wb3J0YWxMYWJlbC5zZXRWaXNpYmxlKHRydWUpO1xuICAgIHRoaXMudGFyZ2V0TGFiZWwuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB0aGlzLnJldmVhbGVkWm9uZXMucHVzaCh7IHhOb3JtOiAwLjEwLCBoYWxmV2lkdGhOb3JtOiAwLjEwIH0pO1xuICAgIHRoaXMucG9zaXRpb25TdGF0aWNTcHJpdGVzKCk7XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uVGJtVWlTeW5jKHsgLi4udGhpcy50Ym0gfSk7XG4gICAgdGhpcy51cGRhdGVUdXRvcmlhbFRleHQoKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkNvbmNlcHRUcmlnZ2VyKCd0Ym1fcHJlc3N1cmUnKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Rm91bmRhdGlvbkNvc3QoZnA6IEZvdW5kYXRpb25QbGFjZW1lbnQpOiBudW1iZXIge1xuICAgIGNvbnN0IGJhc2UgPSBmcC5raW5kID09PSAncGlsZXMnID8gQ09TVF9QSUxFUyA6IENPU1RfU0hBTExPVztcbiAgICByZXR1cm4gYmFzZSArIChmcC5oYXNEcmFpbmFnZSA/IENPU1RfRFJBSU5BR0UgOiAwKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0ZvdW5kYXRpb25VaSgpOiB2b2lkIHtcbiAgICBjb25zdCBzbG90cyA9IHRoaXMuY29udHJhY3QuZm91bmRhdGlvblNsb3RzLm1hcCgocykgPT4gKHtcbiAgICAgIGlkOiBzLmlkLFxuICAgICAgbGFiZWw6IHMubGFiZWwsXG4gICAgICBwbGFjZW1lbnQ6IHRoaXMuZm91bmRhdGlvbnMuZ2V0KHMuaWQpISxcbiAgICAgIGJlZHJvY2tEZXB0aE06IE1hdGgucm91bmQoZ2V0QmVkcm9ja0RlcHRoQXQodGhpcy5jb250cmFjdCwgcy54Tm9ybSkpLFxuICAgIH0pKTtcbiAgICB0aGlzLmNhbGxiYWNrcz8ub25Gb3VuZGF0aW9uVWlTeW5jKHNsb3RzLCB0aGlzLnNlbGVjdGVkU2xvdElkLCB0aGlzLnF1YWtlUnVubmluZyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVR1dG9yaWFsVGV4dCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVHV0b3JpYWxVcGRhdGUobnVsbCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLmNvbnRyYWN0LmlkID09PSAxKSB7XG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2ludmVzdGlnYXRlJykge1xuICAgICAgICBjb25zdCBkb25lID0gdGhpcy5ib3JpbmdzLmZpbHRlcigoYikgPT4gYi5jb21wbGV0ZSkubGVuZ3RoO1xuICAgICAgICBpZiAoZG9uZSA9PT0gMCkge1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblR1dG9yaWFsVXBkYXRlKFxuICAgICAgICAgICAgJ1N0ZXAgMTogVGFwIG9yIGNsaWNrIGFueXdoZXJlIG9uIHRoZSBncm91bmQgdG8gZHJpbGwgeW91ciBmaXJzdCBDb3JlLVNhbXBsZSBCb3JpbmchJyxcbiAgICAgICAgICApO1xuICAgICAgICB9IGVsc2UgaWYgKGRvbmUgPCB0aGlzLmNvbnRyYWN0LnJlcXVpcmVkQm9yaW5ncykge1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblR1dG9yaWFsVXBkYXRlKFxuICAgICAgICAgICAgJ1N0ZXAgMjogR3JlYXQhIEhvdmVyL3RhcCB0aGUgcmV2ZWFsZWQgbGF5ZXJzIHRvIHJlYWQgc29pbCBkYXRhLCB0aGVuIGRyaWxsIDEgbW9yZSBjb3JlIHNhbXBsZS4nLFxuICAgICAgICAgICk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVHV0b3JpYWxVcGRhdGUoXG4gICAgICAgICAgICAnU3RlcCAzOiBVbmRlcmdyb3VuZCBzdHJhdGEgbWFwcGVkISBDbGljayBcIlByb2NlZWQgdG8gRW5naW5lZXJpbmcgXHUyMTkyXCIgdG8gZGVzaWduIHRoZSBicmlkZ2UgZm91bmRhdGlvbnMuJyxcbiAgICAgICAgICApO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdmb3VuZGF0aW9uJyAmJiAhdGhpcy5xdWFrZVJ1bm5pbmcpIHtcbiAgICAgICAgY29uc3QgYWxsQW5jaG9yZWQgPSB0aGlzLmNvbnRyYWN0LmZvdW5kYXRpb25TbG90cy5ldmVyeSgocykgPT4ge1xuICAgICAgICAgIGNvbnN0IGZwID0gdGhpcy5mb3VuZGF0aW9ucy5nZXQocy5pZCk7XG4gICAgICAgICAgcmV0dXJuIGZwICYmIGZwLmtpbmQgPT09ICdwaWxlcycgJiYgZnAuZGVwdGhNID49IGdldEJlZHJvY2tEZXB0aEF0KHRoaXMuY29udHJhY3QsIHMueE5vcm0pO1xuICAgICAgICB9KTtcbiAgICAgICAgaWYgKCFhbGxBbmNob3JlZCkge1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblR1dG9yaWFsVXBkYXRlKFxuICAgICAgICAgICAgJ1N0ZXAgNDogVGFwIGVhY2ggQnJpZGdlIFBpZXIsIHN3aXRjaCB0byBCZWRyb2NrIFBpbGVzLCBhbmQgc2V0IFBpbGUgRGVwdGggaW50byBncmF5IEdyYW5pdGUgQmVkcm9jayEnLFxuICAgICAgICAgICk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVHV0b3JpYWxVcGRhdGUoXG4gICAgICAgICAgICAnU3RlcCA1OiBCb3RoIHBpZXJzIGFyZSBhbmNob3JlZCB0byBCZWRyb2NrISBDbGljayBcIlJ1biBFYXJ0aHF1YWtlIFRlc3RcIiB0byB0ZXN0IGFnYWluc3QgbGlxdWVmYWN0aW9uIScsXG4gICAgICAgICAgKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3RibScpIHtcbiAgICAgIGlmICh0aGlzLnRibS5ibG93b3V0QWN0aXZlICYmICF0aGlzLnRibS5idWxraGVhZFNlYWxlZCkge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25UdXRvcmlhbFVwZGF0ZShcbiAgICAgICAgICAnQkxPV09VVCEgUHJlc3MgXCJTZWFsIEJ1bGtoZWFkXCIgKEIpIGltbWVkaWF0ZWx5IHRvIHN0b3AgcHJlc3N1cml6ZWQgd2F0ZXIgZnJvbSBmbG9vZGluZyB0aGUgdHVubmVsIScsXG4gICAgICAgICk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMudGJtLmZsb29kaW5nID4gNSkge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25UdXRvcmlhbFVwZGF0ZShcbiAgICAgICAgICAnQnVsa2hlYWQgc2VhbGVkISBQcmVzcyBcIlB1bXAgV2F0ZXJcIiAoUCkgdG8gZHJhaW4gdGhlIGZsb29kZWQgY2hhbWJlciBkb3duIHRvIDAlLicsXG4gICAgICAgICk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25UdXRvcmlhbFVwZGF0ZShcbiAgICAgICAgICAnVXNlIFNvbmFyIFBpbmcgKFNwYWNlKSB0byBzcG90IHdhdGVyIHBvY2tldHMsIG1hdGNoIEVhcnRoIFByZXNzdXJlIHRvIHRoZSBncmVlbiB6b25lLCBhbmQgQm9yZSBcdTI1QjYgdG8gdGhlIFRhcmdldCBTdGF0aW9uIScsXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnZm91bmRhdGlvbicgJiYgdGhpcy5jb250cmFjdC5pZCA9PT0gMyAmJiAhdGhpcy5xdWFrZVJ1bm5pbmcpIHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblR1dG9yaWFsVXBkYXRlKFxuICAgICAgICAnTWFnbml0dWRlIDYuOCBab25lOiBBbmNob3IgdGhlIE1ldHJvIFN0YXRpb24gd2l0aCBCZWRyb2NrIFBpbGVzIEFORCBhZGQgRHJhaW5hZ2UgQ29sdW1ucyEnLFxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVHV0b3JpYWxVcGRhdGUobnVsbCk7XG4gICAgfVxuICB9XG5cbiAgLy8gPT09PT0gUG9pbnRlciAmIEludGVyYWN0aW9uIEhhbmRsZXJzID09PT09XG5cbiAgcHJpdmF0ZSBoYW5kbGVDYW52YXNQb2ludGVyRG93bihwdHI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKTogdm9pZCB7XG4gICAgY29uc3QgeE5vcm0gPSB0aGlzLnB4VG9YTm9ybShwdHIueCk7XG4gICAgY29uc3QgZGVwdGhNID0gdGhpcy5weFRvRGVwdGgocHRyLnkpO1xuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdpbnZlc3RpZ2F0ZScpIHtcbiAgICAgIGlmICh4Tm9ybSA+PSAwLjA0ICYmIHhOb3JtIDw9IDAuOTYgJiYgcHRyLnkgPj0gdGhpcy5sYXlvdXQuc3VyZmFjZVkgLSA4MCAmJiBwdHIueSA8PSB0aGlzLmxheW91dC5ib3R0b21ZKSB7XG4gICAgICAgIHRoaXMuc3RhcnRDb3JlQm9yaW5nKHhOb3JtKTtcbiAgICAgIH1cbiAgICAgIHRoaXMudXBkYXRlSG92ZXJUb29sdGlwKHB0ci54LCBwdHIueSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdmb3VuZGF0aW9uJyAmJiAhdGhpcy5xdWFrZVJ1bm5pbmcpIHtcbiAgICAgIC8vIENoZWNrIGlmIHBsYXllciB0YXBwZWQgbmVhciBhbnkgZm91bmRhdGlvbiBzbG90XG4gICAgICBsZXQgY2xvc2VzdElkID0gJyc7XG4gICAgICBsZXQgYmVzdERpc3QgPSA5MDtcbiAgICAgIGZvciAoY29uc3Qgc2xvdCBvZiB0aGlzLmNvbnRyYWN0LmZvdW5kYXRpb25TbG90cykge1xuICAgICAgICBjb25zdCBzeCA9IHRoaXMueE5vcm1Ub1B4KHNsb3QueE5vcm0pO1xuICAgICAgICBjb25zdCBkID0gTWF0aC5hYnMocHRyLnggLSBzeCk7XG4gICAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgICAgY2xvc2VzdElkID0gc2xvdC5pZDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKGNsb3Nlc3RJZCkge1xuICAgICAgICB0aGlzLnNlbGVjdGVkU2xvdElkID0gY2xvc2VzdElkO1xuICAgICAgICBzb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgICB0aGlzLnN5bmNGb3VuZGF0aW9uVWkoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMudXBkYXRlSG92ZXJUb29sdGlwKHB0ci54LCBwdHIueSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICd0Ym0nKSB7XG4gICAgICBpZiAocHRyLnkgPj0gdGhpcy5sYXlvdXQuc3VyZmFjZVkgJiYgcHRyLnkgPD0gdGhpcy5sYXlvdXQuYm90dG9tWSkge1xuICAgICAgICB0aGlzLmRyYWdTdGVlcmluZyA9IHRydWU7XG4gICAgICAgIHRoaXMuZHJhZ0xhc3RZID0gcHRyLnk7XG4gICAgICB9XG4gICAgICB0aGlzLnVwZGF0ZUhvdmVyVG9vbHRpcChwdHIueCwgcHRyLnkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRDb3JlQm9yaW5nKHhOb3JtOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RpdmVEcmlsbGluZ0JvcmluZykge1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoJ0RyaWxsIHJpZyBpcyBjdXJyZW50bHkgY29yaW5nLi4uJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIC8vIENoZWNrIGlmIHRvbyBjbG9zZSB0byBhbiBleGlzdGluZyBib3JpbmdcbiAgICBpZiAodGhpcy5ib3JpbmdzLnNvbWUoKGIpID0+IE1hdGguYWJzKGIueE5vcm0gLSB4Tm9ybSkgPCAwLjA3KSkge1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoJ1BpY2sgYSBuZXcgc3BvdCBhbG9uZyB0aGUgY3Jvc3Mtc2VjdGlvbiB0byBtYXAgbW9yZSBncm91bmQhJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLmJ1ZGdldCA8IENPU1RfQk9SSU5HKSB7XG4gICAgICBzb3VuZC5wbGF5KCdhbGFybScpO1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoJ0J1ZGdldCB0b28gbG93IGZvciBhbm90aGVyIGJvcmluZy4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5idWRnZXQgLT0gQ09TVF9CT1JJTkc7XG4gICAgY29uc3QgYm9yaW5nOiBDb3JlQm9yaW5nID0ge1xuICAgICAgaWQ6IGBib3JlXyR7dGhpcy5ib3JpbmdzLmxlbmd0aCArIDF9YCxcbiAgICAgIHhOb3JtLFxuICAgICAgY3VycmVudERlcHRoTTogMCxcbiAgICAgIG1heERlcHRoTTogMzgsXG4gICAgICBjb21wbGV0ZTogZmFsc2UsXG4gICAgfTtcbiAgICB0aGlzLmJvcmluZ3MucHVzaChib3JpbmcpO1xuICAgIHRoaXMuYWN0aXZlRHJpbGxpbmdCb3JpbmcgPSBib3Jpbmc7XG4gICAgdGhpcy5kcmlsbFJpZ1RhcmdldFhOb3JtID0geE5vcm07XG4gICAgc291bmQucGxheSgnZHJpbGwnKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIb3ZlclRvb2x0aXAocHg6IG51bWJlciwgcHk6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChweSA8IHRoaXMubGF5b3V0LnN1cmZhY2VZIHx8IHB5ID4gdGhpcy5sYXlvdXQuYm90dG9tWSB8fCBweCA8IHRoaXMubGF5b3V0LmxlZnQgfHwgcHggPiB0aGlzLmxheW91dC5yaWdodCkge1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9vbHRpcENoYW5nZShudWxsKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgeE5vcm0gPSB0aGlzLnB4VG9YTm9ybShweCk7XG4gICAgY29uc3QgZGVwdGhNID0gdGhpcy5weFRvRGVwdGgocHkpO1xuXG4gICAgLy8gQ2hlY2sgaWYgdGhpcyBjb2x1bW4gaXMgcmV2ZWFsZWRcbiAgICBjb25zdCByZXZlYWxlZCA9XG4gICAgICB0aGlzLnBoYXNlID09PSAnZm91bmRhdGlvbicgfHxcbiAgICAgIHRoaXMucmV2ZWFsZWRab25lcy5zb21lKCh6KSA9PiBNYXRoLmFicyh6LnhOb3JtIC0geE5vcm0pIDw9IHouaGFsZldpZHRoTm9ybSk7XG5cbiAgICBpZiAoIXJldmVhbGVkKSB7XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25Ub29sdGlwQ2hhbmdlKG51bGwpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENoZWNrIHJldmVhbGVkIHdhdGVyIHBvY2tldHMgZmlyc3RcbiAgICBsZXQgc3RyYXR1bTogU3RyYXR1bVR5cGUgPSBnZXRTdHJhdHVtQXQodGhpcy5jb250cmFjdCwgeE5vcm0sIGRlcHRoTSk7XG4gICAgZm9yIChjb25zdCB3cCBvZiB0aGlzLndhdGVyUG9ja2V0cykge1xuICAgICAgaWYgKCF3cC5yZXZlYWxlZCkgY29udGludWU7XG4gICAgICBjb25zdCBkeCA9ICh4Tm9ybSAtIHdwLnhOb3JtKSAvIHdwLnJhZGl1c1hOb3JtO1xuICAgICAgY29uc3QgZHkgPSAoZGVwdGhNIC0gd3AuZGVwdGhNKSAvIHdwLnJhZGl1c007XG4gICAgICBpZiAoZHggKiBkeCArIGR5ICogZHkgPD0gMS4xKSB7XG4gICAgICAgIHN0cmF0dW0gPSAnd2F0ZXJfcG9ja2V0JztcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLmluc3BlY3RlZFNvaWxPbmNlKSB7XG4gICAgICB0aGlzLmluc3BlY3RlZFNvaWxPbmNlID0gdHJ1ZTtcbiAgICB9XG5cbiAgICB0aGlzLmNhbGxiYWNrcz8ub25Ub29sdGlwQ2hhbmdlKHtcbiAgICAgIHZpc2libGU6IHRydWUsXG4gICAgICBzY3JlZW5YOiBweCxcbiAgICAgIHNjcmVlblk6IHB5LFxuICAgICAgc3RyYXR1bTogU1RSQVRBX0lORk9bc3RyYXR1bV0sXG4gICAgICBkZXB0aE06IE1hdGgucm91bmQoZGVwdGhNKSxcbiAgICB9KTtcbiAgfVxuXG4gIC8vID09PT09IE1haW4gVXBkYXRlIExvb3AgPT09PT1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGFNczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YU1zIC8gMTAwMCk7XG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyQ3Jvc3NTZWN0aW9uKCk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICAvLyBHZW50bGUgc2t5IGNsb3VkIGRyaWZ0XG4gICAgaWYgKHRoaXMuc2t5SW1nKSB7XG4gICAgICB0aGlzLnNreUltZy50aWxlUG9zaXRpb25YICs9IGR0ICogNztcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAubGlmZSAtPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBzb25hciB3YXZlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNvbmFyV2F2ZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHcgPSB0aGlzLnNvbmFyV2F2ZXNbaV07XG4gICAgICB3LnJhZGl1cyArPSAyNjAgKiBkdDtcbiAgICAgIHcuYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gdy5yYWRpdXMgLyB3Lm1heFJhZGl1cyk7XG4gICAgICBpZiAody5yYWRpdXMgPj0gdy5tYXhSYWRpdXMpIHRoaXMuc29uYXJXYXZlcy5zcGxpY2UoaSwgMSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIC8vIFBoYXNlIDE6IENvcmUgZHJpbGxpbmcgYW5pbWF0aW9uICYga2V5Ym9hcmQgcmlnIGRyaXZpbmdcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2ludmVzdGlnYXRlJykge1xuICAgICAgaWYgKCF0aGlzLmFjdGl2ZURyaWxsaW5nQm9yaW5nICYmIHRoaXMua2V5cykge1xuICAgICAgICBsZXQgZHJpdmUgPSAwO1xuICAgICAgICBpZiAodGhpcy5rZXlzLmxlZnQuaXNEb3duIHx8IHRoaXMua2V5cy5hLmlzRG93bikgZHJpdmUgLT0gMTtcbiAgICAgICAgaWYgKHRoaXMua2V5cy5yaWdodC5pc0Rvd24gfHwgdGhpcy5rZXlzLmQuaXNEb3duKSBkcml2ZSArPSAxO1xuICAgICAgICBpZiAoZHJpdmUgIT09IDApIHtcbiAgICAgICAgICB0aGlzLmRyaWxsUmlnWE5vcm0gPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmRyaWxsUmlnWE5vcm0gKyBkcml2ZSAqIGR0ICogMC40MiwgMC4wNiwgMC45NCk7XG4gICAgICAgICAgdGhpcy5kcmlsbFJpZ1RhcmdldFhOb3JtID0gdGhpcy5kcmlsbFJpZ1hOb3JtO1xuICAgICAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleXMuc3BhY2UpKSB7XG4gICAgICAgICAgdGhpcy5zdGFydENvcmVCb3JpbmcodGhpcy5kcmlsbFJpZ1hOb3JtKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBjb25zdCBkaWZmID0gdGhpcy5kcmlsbFJpZ1RhcmdldFhOb3JtIC0gdGhpcy5kcmlsbFJpZ1hOb3JtO1xuICAgICAgaWYgKE1hdGguYWJzKGRpZmYpID4gMC4wMDQpIHtcbiAgICAgICAgdGhpcy5kcmlsbFJpZ1hOb3JtICs9IE1hdGguc2lnbihkaWZmKSAqIE1hdGgubWluKE1hdGguYWJzKGRpZmYpLCBkdCAqIDAuNDUpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZURyaWxsaW5nQm9yaW5nKSB7XG4gICAgICAgIHRoaXMuYWN0aXZlRHJpbGxpbmdCb3JpbmcuY3VycmVudERlcHRoTSArPSBkdCAqIDI4O1xuICAgICAgICAvLyBFbWl0IGRpcnQgc3BhcmtzXG4gICAgICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgMC41NSkge1xuICAgICAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICAgICAgeDogdGhpcy54Tm9ybVRvUHgodGhpcy5hY3RpdmVEcmlsbGluZ0JvcmluZy54Tm9ybSkgKyBQaGFzZXIuTWF0aC5CZXR3ZWVuKC01LCA1KSxcbiAgICAgICAgICAgIHk6IHRoaXMuZGVwdGhUb1B4KHRoaXMuYWN0aXZlRHJpbGxpbmdCb3JpbmcuY3VycmVudERlcHRoTSksXG4gICAgICAgICAgICB2eDogUGhhc2VyLk1hdGguQmV0d2VlbigtMjgsIDI4KSxcbiAgICAgICAgICAgIHZ5OiBQaGFzZXIuTWF0aC5CZXR3ZWVuKC00NSwgLTEwKSxcbiAgICAgICAgICAgIGxpZmU6IDAuMzUsXG4gICAgICAgICAgICBtYXhMaWZlOiAwLjM1LFxuICAgICAgICAgICAgY29sb3I6IDB4ZTZjMjhiLFxuICAgICAgICAgICAgcmFkaXVzOiAyLjUsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuYWN0aXZlRHJpbGxpbmdCb3JpbmcuY3VycmVudERlcHRoTSA+PSB0aGlzLmFjdGl2ZURyaWxsaW5nQm9yaW5nLm1heERlcHRoTSkge1xuICAgICAgICAgIHRoaXMuYWN0aXZlRHJpbGxpbmdCb3JpbmcuY3VycmVudERlcHRoTSA9IHRoaXMuYWN0aXZlRHJpbGxpbmdCb3JpbmcubWF4RGVwdGhNO1xuICAgICAgICAgIHRoaXMuYWN0aXZlRHJpbGxpbmdCb3JpbmcuY29tcGxldGUgPSB0cnVlO1xuICAgICAgICAgIGNvbnN0IGJ4ID0gdGhpcy5hY3RpdmVEcmlsbGluZ0JvcmluZy54Tm9ybTtcbiAgICAgICAgICB0aGlzLnJldmVhbGVkWm9uZXMucHVzaCh7IHhOb3JtOiBieCwgaGFsZldpZHRoTm9ybTogMC4xOCB9KTtcbiAgICAgICAgICAvLyBSZXZlYWwgbmVhcmJ5IHdhdGVyIHBvY2tldHNcbiAgICAgICAgICBmb3IgKGNvbnN0IHdwIG9mIHRoaXMud2F0ZXJQb2NrZXRzKSB7XG4gICAgICAgICAgICBpZiAoTWF0aC5hYnMod3AueE5vcm0gLSBieCkgPD0gMC4xOSkge1xuICAgICAgICAgICAgICB3cC5yZXZlYWxlZCA9IHRydWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICAgIHRoaXMuc2NvcmUgKz0gMTAwO1xuICAgICAgICAgIHRoaXMuYWN0aXZlRHJpbGxpbmdCb3JpbmcgPSBudWxsO1xuICAgICAgICAgIHNvdW5kLnBsYXkoJ3NhbXBsZScpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vbkNvbmNlcHRUcmlnZ2VyKCdjb3JlX3NhbXBsaW5nJyk7XG4gICAgICAgICAgdGhpcy51cGRhdGVUdXRvcmlhbFRleHQoKTtcbiAgICAgICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLnBvc2l0aW9uU3RhdGljU3ByaXRlcygpO1xuICAgIH1cblxuICAgIC8vIFBoYXNlIDI6IEVhcnRocXVha2UgJiBMaXF1ZWZhY3Rpb24gU2ltdWxhdGlvblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnZm91bmRhdGlvbicgJiYgdGhpcy5xdWFrZVJ1bm5pbmcpIHtcbiAgICAgIHRoaXMucXVha2VUaW1lciAtPSBkdDtcbiAgICAgIC8vIEFuaW1hdGUgZmFpbGluZyBzdHJ1Y3R1cmVzIHRpbHRpbmcgJiBzaW5raW5nXG4gICAgICBmb3IgKGNvbnN0IHNsb3Qgb2YgdGhpcy5jb250cmFjdC5mb3VuZGF0aW9uU2xvdHMpIHtcbiAgICAgICAgY29uc3QgZnAgPSB0aGlzLmZvdW5kYXRpb25zLmdldChzbG90LmlkKTtcbiAgICAgICAgaWYgKCFmcCkgY29udGludWU7XG4gICAgICAgIGlmIChmcC5wYXNzZWQgPT09IGZhbHNlKSB7XG4gICAgICAgICAgZnAudGlsdERlZyA9IFBoYXNlci5NYXRoLkxpbmVhcihmcC50aWx0RGVnLCBzbG90LnhOb3JtIDwgMC41ID8gLTE4IDogMTcsIGR0ICogMS40KTtcbiAgICAgICAgICBmcC5zaW5rTSA9IFBoYXNlci5NYXRoLkxpbmVhcihmcC5zaW5rTSwgNC4yLCBkdCAqIDEuMyk7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU3Bhd24gbGlxdWVmYWN0aW9uIGJ1YmJsZXMgaW4gbG9vc2Ugd2V0IHNhbmRcbiAgICAgICAgaWYgKCFmcC5oYXNEcmFpbmFnZSAmJiBNYXRoLnJhbmRvbSgpIDwgMC4zNSkge1xuICAgICAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICAgICAgeDogdGhpcy54Tm9ybVRvUHgoc2xvdC54Tm9ybSkgKyBQaGFzZXIuTWF0aC5CZXR3ZWVuKC00MiwgNDIpLFxuICAgICAgICAgICAgeTogdGhpcy5kZXB0aFRvUHgoUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDcsIDE2KSksXG4gICAgICAgICAgICB2eDogUGhhc2VyLk1hdGguQmV0d2VlbigtMTAsIDEwKSxcbiAgICAgICAgICAgIHZ5OiBQaGFzZXIuTWF0aC5CZXR3ZWVuKC00MCwgLTE4KSxcbiAgICAgICAgICAgIGxpZmU6IDAuNTUsXG4gICAgICAgICAgICBtYXhMaWZlOiAwLjU1LFxuICAgICAgICAgICAgY29sb3I6IDB4NmZkOWY3LFxuICAgICAgICAgICAgcmFkaXVzOiAzLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLnBvc2l0aW9uU3RhdGljU3ByaXRlcygpO1xuXG4gICAgICBpZiAodGhpcy5xdWFrZVRpbWVyIDw9IDAgJiYgIXRoaXMucXVha2VEb25lKSB7XG4gICAgICAgIHRoaXMucXVha2VEb25lID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5xdWFrZVJ1bm5pbmcgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5maW5pc2hFYXJ0aHF1YWtlRXZhbHVhdGlvbigpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFBoYXNlIDM6IFRCTSBTdGVlcmluZyAmIFByZXNzdXJlIEJhbGFuY2VcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3RibScpIHtcbiAgICAgIHRoaXMuc3RlcFRibShkdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hFYXJ0aHF1YWtlRXZhbHVhdGlvbigpOiB2b2lkIHtcbiAgICBjb25zdCBhbGxQYXNzZWQgPSB0aGlzLmNvbnRyYWN0LmZvdW5kYXRpb25TbG90cy5ldmVyeSgocykgPT4gdGhpcy5mb3VuZGF0aW9ucy5nZXQocy5pZCk/LnBhc3NlZCA9PT0gdHJ1ZSk7XG4gICAgaWYgKGFsbFBhc3NlZCkge1xuICAgICAgdGhpcy5zY29yZSArPSAzNTAgKyB0aGlzLmJ1ZGdldCAqIDI7XG4gICAgICBzb3VuZC5wbGF5KCdzdWNjZXNzJyk7XG4gICAgICBpZiAodGhpcy5jb250cmFjdC5oYXNUYm1QaGFzZSkge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25Ub2FzdCgnU3RhdGlvbiBzdGFiaWxpemVkISBMYXVuY2hpbmcgVHVubmVsIEJvcmluZyBNYWNoaW5lIHBoYXNlIScpO1xuICAgICAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoOTAwLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5lbnRlclRibVBoYXNlKCk7XG4gICAgICAgIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5waGFzZSA9ICdjb21wbGV0ZSc7XG4gICAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vbkNvbnRyYWN0UmVzdWx0KFxuICAgICAgICAgIHRydWUsXG4gICAgICAgICAgYCR7dGhpcy5jb250cmFjdC5uYW1lfSBDZXJ0aWZpZWQgU2FmZSFgLFxuICAgICAgICAgICdZb3VyIGRlZXAgYmVkcm9jay1hbmNob3JlZCBmb3VuZGF0aW9ucyByZXNpc3RlZCB0aGUgTWFnbml0dWRlICcgK1xuICAgICAgICAgICAgdGhpcy5jb250cmFjdC5xdWFrZU1hZ25pdHVkZS50b0ZpeGVkKDEpICtcbiAgICAgICAgICAgICcgZWFydGhxdWFrZSBldmVuIGFzIHRoZSBzdXJyb3VuZGluZyBsb29zZSB3ZXQgc2FuZCBsaXF1ZWZpZWQhJyxcbiAgICAgICAgICBgQnVkZ2V0IFJlbWFpbmluZzogJCR7dGhpcy5idWRnZXR9ayBcdTIwMjIgU3RydWN0dXJhbCBTYWZldHk6IDEwMCUgXHUyMDIyIFNjb3JlOiAke3RoaXMuc2NvcmV9YCxcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5pbnRlZ3JpdHkgPSBNYXRoLm1heCgyMCwgdGhpcy5pbnRlZ3JpdHkgLSA0NSk7XG4gICAgICBzb3VuZC5wbGF5KCdhbGFybScpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIGNvbnN0IG5lZWRzRHJhaW4gPSB0aGlzLmNvbnRyYWN0LnF1YWtlTWFnbml0dWRlID49IDYuNjtcbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vbkNvbnRyYWN0UmVzdWx0KFxuICAgICAgICBmYWxzZSxcbiAgICAgICAgJ0xpcXVlZmFjdGlvbiBGYWlsdXJlIScsXG4gICAgICAgIG5lZWRzRHJhaW5cbiAgICAgICAgICA/ICdEdXJpbmcgdGhlIHN0cm9uZyA2LjggZWFydGhxdWFrZSwgd2F0ZXItc2F0dXJhdGVkIGxvb3NlIHNhbmQgdHVybmVkIGludG8gcXVpY2tzYW5kISBBbmNob3IgQmVkcm9jayBQaWxlcyBkZWVwIGludG8gZ3JheSBHcmFuaXRlIEFORCBhZGQgRHJhaW5hZ2UgQ29sdW1ucy4nXG4gICAgICAgICAgOiAnVGhlIHNoYWxsb3cgb3IgdW5kZXItZGVwdGggZm9vdGluZyBzYW5rIGludG8gbGlxdWVmaWVkIGxvb3NlIHdldCBzYW5kISBSZXRyeSBhbmQgZHJpdmUgQmVkcm9jayBQaWxlcyBhbGwgdGhlIHdheSBkb3duIGludG8gc29saWQgZ3JheSBHcmFuaXRlIEJlZHJvY2suJyxcbiAgICAgICAgJ1RpcDogSG92ZXIgb3IgdGFwIHNvaWwgbGF5ZXJzIHRvIGNoZWNrIHRoZSBleGFjdCBkZXB0aCBvZiBHcmFuaXRlIEJlZHJvY2sgYmVmb3JlIHRlc3RpbmcuJyxcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwVGJtKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50Ym0uc29uYXJDb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMudGJtLnNvbmFyQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLnRibS5zb25hckNvb2xkb3duIC0gZHQpO1xuICAgIH1cblxuICAgIC8vIEtleWJvYXJkIGNvbnRyb2xzXG4gICAgbGV0IGtiU3RlZXIgPSAwO1xuICAgIGxldCBrYlByZXNzID0gMDtcbiAgICBpZiAodGhpcy5rZXlzKSB7XG4gICAgICBpZiAodGhpcy5rZXlzLnVwLmlzRG93biB8fCB0aGlzLmtleXMudy5pc0Rvd24pIGtiU3RlZXIgLT0gMTtcbiAgICAgIGlmICh0aGlzLmtleXMuZG93bi5pc0Rvd24gfHwgdGhpcy5rZXlzLnMuaXNEb3duKSBrYlN0ZWVyICs9IDE7XG4gICAgICBpZiAodGhpcy5rZXlzLmxlZnQuaXNEb3duIHx8IHRoaXMua2V5cy5hLmlzRG93bikga2JQcmVzcyAtPSAxO1xuICAgICAgaWYgKHRoaXMua2V5cy5yaWdodC5pc0Rvd24gfHwgdGhpcy5rZXlzLmQuaXNEb3duKSBrYlByZXNzICs9IDE7XG4gICAgICBpZiAoUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5cy5zcGFjZSkpIHRoaXMudHJpZ2dlclNvbmFyUGluZygpO1xuICAgICAgaWYgKFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleXMuYikpIHRoaXMuc2VhbEJ1bGtoZWFkKCk7XG4gICAgICBpZiAoUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5cy5wKSkgdGhpcy50b2dnbGVEZXdhdGVyaW5nUHVtcCgpO1xuICAgIH1cblxuICAgIGNvbnN0IHN0ZWVyID0gdGhpcy5zdGVlckRpciAhPT0gMCA/IHRoaXMuc3RlZXJEaXIgOiBrYlN0ZWVyO1xuICAgIGNvbnN0IHByZXNzID0gdGhpcy5wcmVzc0RpciAhPT0gMCA/IHRoaXMucHJlc3NEaXIgOiBrYlByZXNzO1xuXG4gICAgaWYgKHByZXNzICE9PSAwKSB7XG4gICAgICB0aGlzLnRibS5jaGFtYmVyUHJlc3N1cmUgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnRibS5jaGFtYmVyUHJlc3N1cmUgKyBwcmVzcyAqIGR0ICogMS40NSwgMC41LCA2LjApO1xuICAgIH1cblxuICAgIC8vIENvbXB1dGUgYW1iaWVudCB0YXJnZXQgcHJlc3N1cmUgYXQgVEJNIG5vc2VcbiAgICB0aGlzLnRibS50YXJnZXRQcmVzc3VyZSA9IHRoaXMuY29tcHV0ZVRhcmdldFByZXNzdXJlKHRoaXMuY29udHJhY3QsIHRoaXMudGJtLnhOb3JtLCB0aGlzLnRibS5kZXB0aE0pO1xuXG4gICAgLy8gSGFuZGxlIEJsb3dvdXQgJiBEZXdhdGVyaW5nXG4gICAgaWYgKHRoaXMudGJtLmJsb3dvdXRBY3RpdmUpIHtcbiAgICAgIHRoaXMudGJtLm1vdmluZyA9IGZhbHNlO1xuICAgICAgaWYgKCF0aGlzLnRibS5idWxraGVhZFNlYWxlZCkge1xuICAgICAgICB0aGlzLnRibS5mbG9vZGluZyA9IE1hdGgubWluKDEwMCwgdGhpcy50Ym0uZmxvb2RpbmcgKyBkdCAqIDE2KTtcbiAgICAgICAgdGhpcy5pbnRlZ3JpdHkgPSBNYXRoLm1heCgwLCB0aGlzLmludGVncml0eSAtIGR0ICogNS41KTtcbiAgICAgICAgLy8gV2F0ZXIgc3ByYXkgcGFydGljbGVzXG4gICAgICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgMC43KSB7XG4gICAgICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAgICB4OiB0aGlzLnhOb3JtVG9QeCh0aGlzLnRibS54Tm9ybSkgKyAyMixcbiAgICAgICAgICAgIHk6IHRoaXMuZGVwdGhUb1B4KHRoaXMudGJtLmRlcHRoTSkgKyBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0xMCwgMTApLFxuICAgICAgICAgICAgdng6IFBoYXNlci5NYXRoLkJldHdlZW4oLTExMCwgLTM1KSxcbiAgICAgICAgICAgIHZ5OiBQaGFzZXIuTWF0aC5CZXR3ZWVuKC00NSwgNDUpLFxuICAgICAgICAgICAgbGlmZTogMC40NSxcbiAgICAgICAgICAgIG1heExpZmU6IDAuNDUsXG4gICAgICAgICAgICBjb2xvcjogMHg1ZmQ4ZmYsXG4gICAgICAgICAgICByYWRpdXM6IDMuNSxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnRibS5wdW1wQWN0aXZlKSB7XG4gICAgICAgIHRoaXMudGJtLmZsb29kaW5nID0gTWF0aC5tYXgoMCwgdGhpcy50Ym0uZmxvb2RpbmcgLSBkdCAqIDI2KTtcbiAgICAgICAgdGhpcy5wdW1wU2Z4QWNjdW0gKz0gZHQ7XG4gICAgICAgIGlmICh0aGlzLnB1bXBTZnhBY2N1bSA+PSAwLjQ4KSB7XG4gICAgICAgICAgdGhpcy5wdW1wU2Z4QWNjdW0gPSAwO1xuICAgICAgICAgIHNvdW5kLnBsYXkoJ3B1bXAnLCB7IHZvbHVtZTogMC41IH0pO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLnRibS5mbG9vZGluZyA8PSAwLjEpIHtcbiAgICAgICAgICB0aGlzLnRibS5mbG9vZGluZyA9IDA7XG4gICAgICAgICAgdGhpcy50Ym0uYmxvd291dEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMudGJtLmJ1bGtoZWFkU2VhbGVkID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy50Ym0ucHVtcEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICAgIHNvdW5kLnBsYXkoJ3NhbXBsZScpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblRvYXN0KCdDaGFtYmVyIGRyYWluZWQhIFJlc3VtZSBib3Jpbmcgd2hlbiByZWFkeS4nKTtcbiAgICAgICAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsVGV4dCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAodGhpcy50Ym0uZmxvb2RpbmcgPj0gOTkuNSB8fCB0aGlzLmludGVncml0eSA8PSAwKSB7XG4gICAgICAgIHRoaXMuZmFpbFRibSgnVHVubmVsIENoYW1iZXIgRmxvb2RlZCEnLCAnV2F0ZXIgb3ZlcndoZWxtZWQgdGhlIFRCTSBzaGllbGQuIFJlbWVtYmVyOiBTZWFsIHRoZSBCdWxraGVhZCAoQikgZmlyc3QsIHRoZW4gcnVuIHRoZSBEZXdhdGVyaW5nIFB1bXAgKFApIScpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTm9ybWFsIFRCTSBhZHZhbmNlbWVudFxuICAgIGlmICh0aGlzLnRibS5tb3ZpbmcgJiYgIXRoaXMudGJtLmJsb3dvdXRBY3RpdmUpIHtcbiAgICAgIGNvbnN0IHN0cmF0dW0gPSBnZXRTdHJhdHVtQXQodGhpcy5jb250cmFjdCwgdGhpcy50Ym0ueE5vcm0sIHRoaXMudGJtLmRlcHRoTSk7XG4gICAgICBjb25zdCBzcGVlZE11bHQgPSBzdHJhdHVtID09PSAnZ3Jhbml0ZScgPyAwLjY1IDogc3RyYXR1bSA9PT0gJ2NsYXknID8gMS4wIDogMC45O1xuICAgICAgdGhpcy50Ym0ueE5vcm0gKz0gZHQgKiAwLjAzNiAqIHNwZWVkTXVsdDtcblxuICAgICAgaWYgKHN0ZWVyICE9PSAwKSB7XG4gICAgICAgIHRoaXMudGJtLmRlcHRoTSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMudGJtLmRlcHRoTSArIHN0ZWVyICogZHQgKiA2LjUsIDEwLCAzNik7XG4gICAgICAgIHRoaXMudGJtLnBpdGNoRGVnID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMudGJtLnBpdGNoRGVnLCBzdGVlciAqIDE2LCBkdCAqIDgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50Ym0ucGl0Y2hEZWcgPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy50Ym0ucGl0Y2hEZWcsIDAsIGR0ICogNik7XG4gICAgICB9XG5cbiAgICAgIC8vIFJldmVhbCBjb3JyaWRvciBhcm91bmQgVEJNXG4gICAgICBjb25zdCBsYXN0Wm9uZSA9IHRoaXMucmV2ZWFsZWRab25lc1t0aGlzLnJldmVhbGVkWm9uZXMubGVuZ3RoIC0gMV07XG4gICAgICBpZiAoIWxhc3Rab25lIHx8IE1hdGguYWJzKGxhc3Rab25lLnhOb3JtIC0gdGhpcy50Ym0ueE5vcm0pID4gMC4wNSkge1xuICAgICAgICB0aGlzLnJldmVhbGVkWm9uZXMucHVzaCh7IHhOb3JtOiB0aGlzLnRibS54Tm9ybSArIDAuMDQsIGhhbGZXaWR0aE5vcm06IDAuMDkgfSk7XG4gICAgICB9XG5cbiAgICAgIC8vIEFwcGVuZCB0dW5uZWwgbGluaW5nIG5vZGVcbiAgICAgIGNvbnN0IGxhc3ROb2RlID0gdGhpcy50dW5uZWxQYXRoW3RoaXMudHVubmVsUGF0aC5sZW5ndGggLSAxXTtcbiAgICAgIGlmICghbGFzdE5vZGUgfHwgTWF0aC5hYnMobGFzdE5vZGUueE5vcm0gLSB0aGlzLnRibS54Tm9ybSkgPiAwLjAxMikge1xuICAgICAgICB0aGlzLnR1bm5lbFBhdGgucHVzaCh7IHhOb3JtOiB0aGlzLnRibS54Tm9ybSwgZGVwdGhNOiB0aGlzLnRibS5kZXB0aE0gfSk7XG4gICAgICB9XG5cbiAgICAgIC8vIFJ1bWJsZSBTRlhcbiAgICAgIHRoaXMudGJtU2Z4QWNjdW0gKz0gZHQ7XG4gICAgICBpZiAodGhpcy50Ym1TZnhBY2N1bSA+PSAwLjQyKSB7XG4gICAgICAgIHRoaXMudGJtU2Z4QWNjdW0gPSAwO1xuICAgICAgICBzb3VuZC5wbGF5KCd0Ym0nLCB7IHZvbHVtZTogMC4zOCB9KTtcbiAgICAgIH1cblxuICAgICAgLy8gUHJlc3N1cmUgYmFsYW5jZSBjaGVja1xuICAgICAgY29uc3QgcERpZmYgPSB0aGlzLnRibS5jaGFtYmVyUHJlc3N1cmUgLSB0aGlzLnRibS50YXJnZXRQcmVzc3VyZTtcbiAgICAgIGlmIChwRGlmZiA8IC0wLjc1KSB7XG4gICAgICAgIC8vIFVuZGVyLXByZXNzdXJpemVkIC0+IHN1cmZhY2Ugc2lua2hvbGUgcmlzayFcbiAgICAgICAgY29uc3QgcmF0ZSA9IHN0cmF0dW0gPT09ICdsb29zZV93ZXRfc2FuZCcgPyAxNCA6IDcuNTtcbiAgICAgICAgdGhpcy50Ym0uc2lua2hvbGVEYW1hZ2UgPSBNYXRoLm1pbigxMDAsIHRoaXMudGJtLnNpbmtob2xlRGFtYWdlICsgZHQgKiByYXRlKTtcbiAgICAgICAgdGhpcy5pbnRlZ3JpdHkgPSBNYXRoLm1heCgwLCB0aGlzLmludGVncml0eSAtIGR0ICogcmF0ZSAqIDAuNyk7XG4gICAgICAgIHRoaXMucmVjb3JkU2lua2hvbGUodGhpcy50Ym0ueE5vcm0sIGR0ICogMTYpO1xuICAgICAgfSBlbHNlIGlmIChwRGlmZiA+IDAuOTUpIHtcbiAgICAgICAgLy8gT3Zlci1wcmVzc3VyaXplZCAtPiByaXNrIG9mIHNvaWwgZnJhY3R1cmUgLyBibG93b3V0XG4gICAgICAgIHRoaXMuaW50ZWdyaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5pbnRlZ3JpdHkgLSBkdCAqIDcuNSk7XG4gICAgICB9XG5cbiAgICAgIC8vIFRvbyBzaGFsbG93IGJlbmVhdGggcml2ZXJiZWQ/XG4gICAgICBpZiAodGhpcy50Ym0uZGVwdGhNIDwgMTMuNSAmJiBzdHJhdHVtID09PSAnbG9vc2Vfd2V0X3NhbmQnKSB7XG4gICAgICAgIHRoaXMudGJtLnNpbmtob2xlRGFtYWdlID0gTWF0aC5taW4oMTAwLCB0aGlzLnRibS5zaW5raG9sZURhbWFnZSArIGR0ICogMTIpO1xuICAgICAgICB0aGlzLmludGVncml0eSA9IE1hdGgubWF4KDAsIHRoaXMuaW50ZWdyaXR5IC0gZHQgKiA5KTtcbiAgICAgICAgdGhpcy5yZWNvcmRTaW5raG9sZSh0aGlzLnRibS54Tm9ybSwgZHQgKiAxOCk7XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIHdhdGVyIHBvY2tldCBjb2xsaXNpb25zXG4gICAgICBmb3IgKGNvbnN0IHdwIG9mIHRoaXMud2F0ZXJQb2NrZXRzKSB7XG4gICAgICAgIGlmICh3cC5icmVhY2hlZCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IGR4ID0gKHRoaXMudGJtLnhOb3JtIC0gd3AueE5vcm0pIC8gKHdwLnJhZGl1c1hOb3JtICogMC45NSk7XG4gICAgICAgIGNvbnN0IGR5ID0gKHRoaXMudGJtLmRlcHRoTSAtIHdwLmRlcHRoTSkgLyAod3AucmFkaXVzTSAqIDAuOTUpO1xuICAgICAgICBpZiAoZHggKiBkeCArIGR5ICogZHkgPD0gMS4wKSB7XG4gICAgICAgICAgd3AucmV2ZWFsZWQgPSB0cnVlO1xuICAgICAgICAgIHdwLmJyZWFjaGVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJCbG93b3V0KCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuaW50ZWdyaXR5IDw9IDApIHtcbiAgICAgICAgdGhpcy5mYWlsVGJtKFxuICAgICAgICAgICdTdXJmYWNlIFNpbmtob2xlIENvbGxhcHNlIScsXG4gICAgICAgICAgJ0dyb3VuZCBzZXR0bGVtZW50IGFib3ZlIHRoZSB0dW5uZWwgZXhjZWVkZWQgc2FmZSBsaW1pdHMuIEtlZXAgVEJNIEVhcnRoLVByZXNzdXJlIGluc2lkZSB0aGUgZ3JlZW4gdGFyZ2V0IGJhbmQgYW5kIHN0YXkgZGVlcGVyIHRoYW4gbG9vc2Ugcml2ZXJiZWQgc2FuZCEnLFxuICAgICAgICApO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIHZpY3RvcnkgYXQgVGFyZ2V0IFN0YXRpb25cbiAgICAgIGNvbnN0IHRhcmdldFggPSB0aGlzLmNvbnRyYWN0LnRibVRhcmdldFhOb3JtID8/IDAuOTtcbiAgICAgIGlmICh0aGlzLnRibS54Tm9ybSA+PSB0YXJnZXRYKSB7XG4gICAgICAgIHRoaXMudGJtLm1vdmluZyA9IGZhbHNlO1xuICAgICAgICB0aGlzLnRibS5yZWFjaGVkR29hbCA9IHRydWU7XG4gICAgICAgIHRoaXMucGhhc2UgPSAnY29tcGxldGUnO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDUwMCArIE1hdGgucm91bmQodGhpcy5pbnRlZ3JpdHkgKiAzKTtcbiAgICAgICAgc291bmQucGxheSgnc3VjY2VzcycpO1xuICAgICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25Db250cmFjdFJlc3VsdChcbiAgICAgICAgICB0cnVlLFxuICAgICAgICAgIGAke3RoaXMuY29udHJhY3QubmFtZX0gQnJlYWt0aHJvdWdoIWAsXG4gICAgICAgICAgJ1lvdXIgVHVubmVsIEJvcmluZyBNYWNoaW5lIHNhZmVseSByZWFjaGVkIHRoZSBFYXN0IFN1YndheSBTdGF0aW9uIGJlbmVhdGggdGhlIHJpdmVyYmVkIHdpdGhvdXQgY2F1c2luZyBhIHN1cmZhY2Ugc2lua2hvbGUhJyxcbiAgICAgICAgICBgU2FmZXR5IEludGVncml0eTogJHtNYXRoLnJvdW5kKHRoaXMuaW50ZWdyaXR5KX0lIFx1MjAyMiBCdWRnZXQgTGVmdDogJCR7dGhpcy5idWRnZXR9ayBcdTIwMjIgVG90YWwgU2NvcmU6ICR7dGhpcy5zY29yZX1gLFxuICAgICAgICApO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5wb3NpdGlvblN0YXRpY1Nwcml0ZXMoKTtcblxuICAgIHRoaXMudWlTeW5jQWNjdW0gKz0gZHQ7XG4gICAgaWYgKHRoaXMudWlTeW5jQWNjdW0gPj0gMC4wOCkge1xuICAgICAgdGhpcy51aVN5bmNBY2N1bSA9IDA7XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25UYm1VaVN5bmMoeyAuLi50aGlzLnRibSB9KTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyQmxvd291dCgpOiB2b2lkIHtcbiAgICB0aGlzLnRibS5ibG93b3V0QWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnRibS5tb3ZpbmcgPSBmYWxzZTtcbiAgICB0aGlzLnRibS5idWxraGVhZFNlYWxlZCA9IGZhbHNlO1xuICAgIHRoaXMudGJtLnB1bXBBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnRibS5mbG9vZGluZyA9IE1hdGgubWF4KHRoaXMudGJtLmZsb29kaW5nLCAxOCk7XG4gICAgc291bmQucGxheSgnd2F0ZXInKTtcbiAgICBzb3VuZC5wbGF5KCdhbGFybScpO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDQ1MCwgMC4wMDkpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkNvbmNlcHRUcmlnZ2VyKCdibG93b3V0X3JlY292ZXJ5Jyk7XG4gICAgdGhpcy51cGRhdGVUdXRvcmlhbFRleHQoKTtcbiAgICB0aGlzLmNhbGxiYWNrcz8ub25UYm1VaVN5bmMoeyAuLi50aGlzLnRibSB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZmFpbFRibSh0aXRsZTogc3RyaW5nLCBib2R5OiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnRibS5tb3ZpbmcgPSBmYWxzZTtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgc291bmQucGxheSgnYWxhcm0nKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkNvbnRyYWN0UmVzdWx0KFxuICAgICAgZmFsc2UsXG4gICAgICB0aXRsZSxcbiAgICAgIGJvZHksXG4gICAgICBgUHJvZ3Jlc3MgUmVhY2hlZDogJHt0aGlzLmdldFNuYXBzaG90KCkudGJtUHJvZ3Jlc3N9JSBcdTIwMjIgVHJ5IHVzaW5nIFNvbmFyIFBpbmdzIGZyZXF1ZW50bHkgYW5kIG1hdGNoaW5nIENoYW1iZXIgUHJlc3N1cmUhYCxcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSByZWNvcmRTaW5raG9sZSh4Tm9ybTogbnVtYmVyLCBhbW91bnRQeDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZXhpc3RpbmcgPSB0aGlzLnNpbmtob2xlcy5maW5kKChzKSA9PiBNYXRoLmFicyhzLnhOb3JtIC0geE5vcm0pIDwgMC4wNCk7XG4gICAgaWYgKGV4aXN0aW5nKSB7XG4gICAgICBleGlzdGluZy5kZXB0aFB4ID0gTWF0aC5taW4oMjYsIGV4aXN0aW5nLmRlcHRoUHggKyBhbW91bnRQeCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2lua2hvbGVzLnB1c2goeyB4Tm9ybSwgZGVwdGhQeDogYW1vdW50UHggfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlVGFyZ2V0UHJlc3N1cmUoY29udHJhY3Q6IENvbnRyYWN0RGVmLCB4Tm9ybTogbnVtYmVyLCBkZXB0aE06IG51bWJlcik6IG51bWJlciB7XG4gICAgLy8gSHlkcm9zdGF0aWMgKyBvdmVyYnVyZGVuIGVhcnRoIHByZXNzdXJlIGluIGJhciAofjEuMCB0byA0LjggYmFyKVxuICAgIGxldCBwID0gMC44ICsgZGVwdGhNICogMC4wOTU7XG4gICAgaWYgKGNvbnRyYWN0LnJpdmVyUmFuZ2UgJiYgeE5vcm0gPj0gY29udHJhY3Qucml2ZXJSYW5nZVswXSAmJiB4Tm9ybSA8PSBjb250cmFjdC5yaXZlclJhbmdlWzFdKSB7XG4gICAgICBwICs9IDAuNjU7IC8vIEV4dHJhIHdhdGVyIHdlaWdodCBmcm9tIHJpdmVyIG92ZXJoZWFkXG4gICAgfVxuICAgIGNvbnN0IHN0cmF0dW0gPSBnZXRTdHJhdHVtQXQoY29udHJhY3QsIHhOb3JtLCBkZXB0aE0pO1xuICAgIGlmIChzdHJhdHVtID09PSAnbG9vc2Vfd2V0X3NhbmQnKSBwICs9IDAuMzU7XG4gICAgaWYgKHN0cmF0dW0gPT09ICdncmFuaXRlJykgcCAtPSAwLjQ1O1xuICAgIHJldHVybiBNYXRoLnJvdW5kKFBoYXNlci5NYXRoLkNsYW1wKHAsIDEuMCwgNS4yKSAqIDEwKSAvIDEwO1xuICB9XG5cbiAgLy8gPT09PT0gUG9zaXRpb25pbmcgJiBSZW5kZXJpbmcgPT09PT1cblxuICBwcml2YXRlIHBvc2l0aW9uU3RhdGljU3ByaXRlcygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubGF5b3V0KSByZXR1cm47XG5cbiAgICAvLyBEcmlsbCByaWdcbiAgICBjb25zdCByaWdTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMubGF5b3V0LnBsb3RXIC8gMTgwMCwgMC4yNCwgMC4zNik7XG4gICAgdGhpcy5kcmlsbFJpZ1Nwcml0ZS5zZXRTY2FsZShyaWdTY2FsZSk7XG4gICAgdGhpcy5kcmlsbFJpZ1Nwcml0ZS5zZXRQb3NpdGlvbih0aGlzLnhOb3JtVG9QeCh0aGlzLmRyaWxsUmlnWE5vcm0pLCB0aGlzLmxheW91dC5zdXJmYWNlWSArIDIpO1xuXG4gICAgLy8gRm91bmRhdGlvbiBzdHJ1Y3R1cmVzXG4gICAgZm9yIChjb25zdCBzbG90IG9mIHRoaXMuY29udHJhY3QuZm91bmRhdGlvblNsb3RzKSB7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLnN0cnVjdHVyZVNwcml0ZXMuZ2V0KHNsb3QuaWQpO1xuICAgICAgY29uc3QgZnAgPSB0aGlzLmZvdW5kYXRpb25zLmdldChzbG90LmlkKTtcbiAgICAgIGlmICghc3ByaXRlIHx8ICFmcCkgY29udGludWU7XG4gICAgICBjb25zdCBzeCA9IHRoaXMueE5vcm1Ub1B4KHNsb3QueE5vcm0pO1xuICAgICAgY29uc3Qgc3kgPSB0aGlzLmxheW91dC5zdXJmYWNlWSArIDQgKyBmcC5zaW5rTSAqIHRoaXMubGF5b3V0LnB4UGVyTTtcbiAgICAgIGNvbnN0IGJhc2VTY2FsZSA9IHNsb3Quc3RydWN0dXJlID09PSAnc3Vid2F5X3N0YXRpb24nID8gMC41NiA6IDAuNDQ7XG4gICAgICBjb25zdCByZXNwb25zaXZlU2NhbGUgPSBiYXNlU2NhbGUgKiBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmxheW91dC53aWR0aCAvIDExNTAsIDAuNjUsIDEuMDUpO1xuICAgICAgc3ByaXRlLnNldFNjYWxlKHJlc3BvbnNpdmVTY2FsZSk7XG4gICAgICBzcHJpdGUuc2V0UG9zaXRpb24oc3gsIHN5KTtcbiAgICAgIHNwcml0ZS5zZXRBbmdsZShmcC50aWx0RGVnKTtcbiAgICB9XG5cbiAgICAvLyBUQk0gc2hpZWxkXG4gICAgaWYgKHRoaXMudGJtU3ByaXRlKSB7XG4gICAgICBjb25zdCB0Ym1TY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMubGF5b3V0LnB4UGVyTSAvIDM0LCAwLjE2LCAwLjI4KTtcbiAgICAgIHRoaXMudGJtU3ByaXRlLnNldFNjYWxlKHRibVNjYWxlKTtcbiAgICAgIHRoaXMudGJtU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMueE5vcm1Ub1B4KHRoaXMudGJtLnhOb3JtKSwgdGhpcy5kZXB0aFRvUHgodGhpcy50Ym0uZGVwdGhNKSk7XG4gICAgICB0aGlzLnRibVNwcml0ZS5zZXRBbmdsZSh0aGlzLnRibS5waXRjaERlZyk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucG9ydGFsTGFiZWwgJiYgdGhpcy50YXJnZXRMYWJlbCkge1xuICAgICAgdGhpcy5wb3J0YWxMYWJlbC5zZXRQb3NpdGlvbih0aGlzLnhOb3JtVG9QeCgwLjA4KSwgdGhpcy5kZXB0aFRvUHgodGhpcy5jb250cmFjdC50Ym1TdGFydERlcHRoTSA/PyAyMSkgLSAyNCk7XG4gICAgICB0aGlzLnRhcmdldExhYmVsLnNldFBvc2l0aW9uKFxuICAgICAgICB0aGlzLnhOb3JtVG9QeCh0aGlzLmNvbnRyYWN0LnRibVRhcmdldFhOb3JtID8/IDAuODgpLFxuICAgICAgICB0aGlzLmRlcHRoVG9QeCh0aGlzLmNvbnRyYWN0LnRibVRhcmdldERlcHRoTSA/PyAyMikgLSAyOCxcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDcm9zc1NlY3Rpb24oKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuYmdHcmFwaGljcztcbiAgICBjb25zdCBmZyA9IHRoaXMuZm9nR3JhcGhpY3M7XG4gICAgY29uc3QgZnggPSB0aGlzLmZ4R3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuICAgIGZnLmNsZWFyKCk7XG4gICAgZnguY2xlYXIoKTtcblxuICAgIGNvbnN0IHsgbGVmdCwgcmlnaHQsIHBsb3RXLCBzdXJmYWNlWSwgYm90dG9tWSwgcGxvdEgsIHB4UGVyTSB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3Qgc2FtcGxlcyA9IDI0O1xuXG4gICAgLy8gMS4gRHJhdyBlYWNoIGdlb2xvZ2ljYWwgc3RyYXR1bSBwb2x5Z29uXG4gICAgZm9yIChjb25zdCBiYW5kIG9mIHRoaXMuY29udHJhY3Quc3RyYXRhKSB7XG4gICAgICBjb25zdCBpbmZvID0gU1RSQVRBX0lORk9bYmFuZC50eXBlXTtcbiAgICAgIGcuZmlsbFN0eWxlKGluZm8uY29sb3JOdW0sIDEpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHNhbXBsZXM7IGkrKykge1xuICAgICAgICBjb25zdCB4biA9IGkgLyBzYW1wbGVzO1xuICAgICAgICBjb25zdCBweCA9IGxlZnQgKyB4biAqIHBsb3RXO1xuICAgICAgICBjb25zdCBweSA9IHN1cmZhY2VZICsgc2FtcGxlUHJvZmlsZShiYW5kLnRvcFByb2ZpbGUsIHhuKSAqIHB4UGVyTTtcbiAgICAgICAgaWYgKGkgPT09IDApIGcubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgZy5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIGZvciAobGV0IGkgPSBzYW1wbGVzOyBpID49IDA7IGktLSkge1xuICAgICAgICBjb25zdCB4biA9IGkgLyBzYW1wbGVzO1xuICAgICAgICBjb25zdCBweCA9IGxlZnQgKyB4biAqIHBsb3RXO1xuICAgICAgICBjb25zdCBweSA9IHN1cmZhY2VZICsgc2FtcGxlUHJvZmlsZShiYW5kLmJvdHRvbVByb2ZpbGUsIHhuKSAqIHB4UGVyTTtcbiAgICAgICAgZy5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgICBnLmZpbGxQYXRoKCk7XG5cbiAgICAgIC8vIFN0cmF0dW0gYm9yZGVyIGxpbmVcbiAgICAgIGcubGluZVN0eWxlKDEuNSwgMHgxYjJhMzgsIDAuNTUpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHNhbXBsZXM7IGkrKykge1xuICAgICAgICBjb25zdCB4biA9IGkgLyBzYW1wbGVzO1xuICAgICAgICBjb25zdCBweCA9IGxlZnQgKyB4biAqIHBsb3RXO1xuICAgICAgICBjb25zdCBweSA9IHN1cmZhY2VZICsgc2FtcGxlUHJvZmlsZShiYW5kLnRvcFByb2ZpbGUsIHhuKSAqIHB4UGVyTTtcbiAgICAgICAgaWYgKGkgPT09IDApIGcubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgZy5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBHZW9sb2dpY2FsIGhhdGNoaW5nIC8gdGV4dHVyZSBjdWVzXG4gICAgICB0aGlzLmRyYXdTdHJhdHVtVGV4dHVyZShnLCBiYW5kLnR5cGUsIGJhbmQudG9wUHJvZmlsZSwgYmFuZC5ib3R0b21Qcm9maWxlKTtcbiAgICB9XG5cbiAgICAvLyAyLiBSaXZlciBDaGFubmVsIChpZiBwcmVzZW50KVxuICAgIGlmICh0aGlzLmNvbnRyYWN0LnJpdmVyUmFuZ2UgJiYgdGhpcy5jb250cmFjdC5yaXZlckRlcHRoTSkge1xuICAgICAgY29uc3QgW3IwLCByMV0gPSB0aGlzLmNvbnRyYWN0LnJpdmVyUmFuZ2U7XG4gICAgICBjb25zdCByU2FtcGxlcyA9IDE4O1xuICAgICAgZy5maWxsU3R5bGUoMHgyZDgyYjUsIDAuOTIpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKGxlZnQgKyByMCAqIHBsb3RXLCBzdXJmYWNlWSArIDIpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gclNhbXBsZXM7IGkrKykge1xuICAgICAgICBjb25zdCB1ID0gKGkgLyByU2FtcGxlcykgKiAyIC0gMTtcbiAgICAgICAgY29uc3QgeG4gPSByMCArIChpIC8gclNhbXBsZXMpICogKHIxIC0gcjApO1xuICAgICAgICBjb25zdCBkZXB0aCA9IHRoaXMuY29udHJhY3Qucml2ZXJEZXB0aE0gKiBNYXRoLm1heCgwLCAxIC0gdSAqIHUpO1xuICAgICAgICBnLmxpbmVUbyhsZWZ0ICsgeG4gKiBwbG90Vywgc3VyZmFjZVkgKyBkZXB0aCAqIHB4UGVyTSk7XG4gICAgICB9XG4gICAgICBnLmxpbmVUbyhsZWZ0ICsgcjEgKiBwbG90Vywgc3VyZmFjZVkgKyAyKTtcbiAgICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgICBnLmZpbGxQYXRoKCk7XG5cbiAgICAgIC8vIEFuaW1hdGVkIHJpdmVyIHN1cmZhY2UgcmlwcGxlc1xuICAgICAgZy5saW5lU3R5bGUoMiwgMHhhOGU2ZmYsIDAuNzUpO1xuICAgICAgY29uc3QgcngwID0gbGVmdCArIHIwICogcGxvdFc7XG4gICAgICBjb25zdCByeDEgPSBsZWZ0ICsgcjEgKiBwbG90VztcbiAgICAgIGZvciAobGV0IHJ4ID0gcngwICsgMTA7IHJ4IDwgcngxIC0gMTY7IHJ4ICs9IDMyKSB7XG4gICAgICAgIGNvbnN0IHdhdmUgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjIgKyByeCAqIDAuMDYpICogMjtcbiAgICAgICAgZy5saW5lQmV0d2VlbihyeCwgc3VyZmFjZVkgKyA0ICsgd2F2ZSwgcnggKyAxNCwgc3VyZmFjZVkgKyA0IC0gd2F2ZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gU3VyZmFjZSBncm91bmQgY3J1c3QgJiBncmFzcyBsaW5lICsgc2lua2hvbGVzXG4gICAgZy5saW5lU3R5bGUoNCwgMHg0ZjdkM2EsIDEpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gNDg7IGkrKykge1xuICAgICAgY29uc3QgeG4gPSBpIC8gNDg7XG4gICAgICBjb25zdCBpblJpdmVyID1cbiAgICAgICAgdGhpcy5jb250cmFjdC5yaXZlclJhbmdlICYmIHhuID4gdGhpcy5jb250cmFjdC5yaXZlclJhbmdlWzBdICYmIHhuIDwgdGhpcy5jb250cmFjdC5yaXZlclJhbmdlWzFdO1xuICAgICAgaWYgKGluUml2ZXIpIGNvbnRpbnVlO1xuICAgICAgbGV0IHNpbmtPZmZzZXQgPSAwO1xuICAgICAgZm9yIChjb25zdCBzaCBvZiB0aGlzLnNpbmtob2xlcykge1xuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5hYnMoeG4gLSBzaC54Tm9ybSk7XG4gICAgICAgIGlmIChkaXN0IDwgMC4wNSkge1xuICAgICAgICAgIHNpbmtPZmZzZXQgKz0gc2guZGVwdGhQeCAqICgxIC0gZGlzdCAvIDAuMDUpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBjb25zdCBweCA9IGxlZnQgKyB4biAqIHBsb3RXO1xuICAgICAgY29uc3QgcHkgPSBzdXJmYWNlWSArIHNpbmtPZmZzZXQ7XG4gICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgIGVsc2UgZy5saW5lVG8ocHgsIHB5KTtcbiAgICB9XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyA0LiBXYXRlciBwb2NrZXRzIChyZXZlYWxlZCBvbmVzIGdsb3cgY2xlYXJseSlcbiAgICBmb3IgKGNvbnN0IHdwIG9mIHRoaXMud2F0ZXJQb2NrZXRzKSB7XG4gICAgICBpZiAoIXdwLnJldmVhbGVkICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgY3ggPSB0aGlzLnhOb3JtVG9QeCh3cC54Tm9ybSk7XG4gICAgICBjb25zdCBjeSA9IHRoaXMuZGVwdGhUb1B4KHdwLmRlcHRoTSk7XG4gICAgICBjb25zdCByeCA9IHdwLnJhZGl1c1hOb3JtICogcGxvdFc7XG4gICAgICBjb25zdCByeSA9IHdwLnJhZGl1c00gKiBweFBlck07XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA0LjUpICogMC4wNTtcblxuICAgICAgZy5maWxsU3R5bGUod3AuYnJlYWNoZWQgPyAweDFlNWM3OCA6IDB4MjU5ZWQ0LCAwLjg4KTtcbiAgICAgIGcuZmlsbEVsbGlwc2UoY3gsIGN5LCByeCAqIDIgKiBwdWxzZSwgcnkgKiAyICogcHVsc2UpO1xuICAgICAgZy5saW5lU3R5bGUoMiwgd3AuYnJlYWNoZWQgPyAweGZmN2I3YiA6IDB4OWVmMGZmLCAwLjk1KTtcbiAgICAgIGcuc3Ryb2tlRWxsaXBzZShjeCwgY3ksIHJ4ICogMiAqIHB1bHNlLCByeSAqIDIgKiBwdWxzZSk7XG4gICAgfVxuXG4gICAgLy8gNS4gQ29yZS1zYW1wbGUgYm9yaW5nIHNoYWZ0c1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJvcmluZ3MpIHtcbiAgICAgIGNvbnN0IGJ4ID0gdGhpcy54Tm9ybVRvUHgoYi54Tm9ybSk7XG4gICAgICBjb25zdCBib3RZID0gdGhpcy5kZXB0aFRvUHgoYi5jdXJyZW50RGVwdGhNKTtcbiAgICAgIGZ4LmxpbmVTdHlsZSg0LCAweDFiMmEzOCwgMC45KTtcbiAgICAgIGZ4LmxpbmVCZXR3ZWVuKGJ4LCBzdXJmYWNlWSwgYngsIGJvdFkpO1xuICAgICAgZngubGluZVN0eWxlKDIsIDB4ZjdkMDcwLCAwLjk1KTtcbiAgICAgIGZ4LmxpbmVCZXR3ZWVuKGJ4LCBzdXJmYWNlWSwgYngsIGJvdFkpO1xuICAgICAgLy8gU2FtcGxlIG1hcmtlciBjYXBcbiAgICAgIGZ4LmZpbGxTdHlsZSgweGY0YTgzNiwgMSk7XG4gICAgICBmeC5maWxsQ2lyY2xlKGJ4LCBzdXJmYWNlWSwgNSk7XG4gICAgfVxuXG4gICAgLy8gNi4gRm91bmRhdGlvbiBQaWxlcyAmIERyYWluYWdlIENvbHVtbnMgKGluIEZvdW5kYXRpb24gJiBUQk0gcGhhc2VzKVxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnZm91bmRhdGlvbicgfHwgKHRoaXMucGhhc2UgPT09ICd0Ym0nICYmIHRoaXMuY29udHJhY3QuaGFzRm91bmRhdGlvblBoYXNlKSB8fCB0aGlzLnBoYXNlID09PSAnY29tcGxldGUnKSB7XG4gICAgICBmb3IgKGNvbnN0IHNsb3Qgb2YgdGhpcy5jb250cmFjdC5mb3VuZGF0aW9uU2xvdHMpIHtcbiAgICAgICAgY29uc3QgZnAgPSB0aGlzLmZvdW5kYXRpb25zLmdldChzbG90LmlkKTtcbiAgICAgICAgaWYgKCFmcCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IHN4ID0gdGhpcy54Tm9ybVRvUHgoc2xvdC54Tm9ybSk7XG4gICAgICAgIGNvbnN0IGJlZHJvY2tNID0gZ2V0QmVkcm9ja0RlcHRoQXQodGhpcy5jb250cmFjdCwgc2xvdC54Tm9ybSk7XG4gICAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSB0aGlzLnBoYXNlID09PSAnZm91bmRhdGlvbicgJiYgc2xvdC5pZCA9PT0gdGhpcy5zZWxlY3RlZFNsb3RJZDtcblxuICAgICAgICAvLyBTZWxlY3Rpb24gYnJhY2tldFxuICAgICAgICBpZiAoaXNTZWxlY3RlZCkge1xuICAgICAgICAgIGZ4LmxpbmVTdHlsZSgyLjUsIDB4ZjRhODM2LCAwLjk1KTtcbiAgICAgICAgICBmeC5zdHJva2VSZWN0KHN4IC0gNDQsIHN1cmZhY2VZIC0gNzQsIDg4LCA3Nik7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBEcmFpbmFnZSBjb2x1bW5zIChncmF2ZWwgc2hhZnRzIGZsYW5raW5nIHRoZSBmb3VuZGF0aW9uKVxuICAgICAgICBpZiAoZnAuaGFzRHJhaW5hZ2UpIHtcbiAgICAgICAgICBjb25zdCBkcmFpbkRlcHRoWSA9IHRoaXMuZGVwdGhUb1B4KE1hdGgubWluKGJlZHJvY2tNLCAyNCkpO1xuICAgICAgICAgIGZvciAoY29uc3QgZHggb2YgWy0yOCwgMjhdKSB7XG4gICAgICAgICAgICBmeC5maWxsU3R5bGUoMHhkOWUzZWIsIDAuODUpO1xuICAgICAgICAgICAgZnguZmlsbFJlY3Qoc3ggKyBkeCAtIDUsIHN1cmZhY2VZICsgNCwgMTAsIGRyYWluRGVwdGhZIC0gc3VyZmFjZVkgLSA0KTtcbiAgICAgICAgICAgIGZ4LmxpbmVTdHlsZSgxLjUsIDB4MmI4NmI1LCAwLjkpO1xuICAgICAgICAgICAgZnguc3Ryb2tlUmVjdChzeCArIGR4IC0gNSwgc3VyZmFjZVkgKyA0LCAxMCwgZHJhaW5EZXB0aFkgLSBzdXJmYWNlWSAtIDQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEZvb3Rpbmcgb3IgRGVlcCBQaWxlc1xuICAgICAgICBpZiAoZnAua2luZCA9PT0gJ3NoYWxsb3cnKSB7XG4gICAgICAgICAgZnguZmlsbFN0eWxlKDB4YjljMmM5LCAxKTtcbiAgICAgICAgICBmeC5maWxsUmVjdChzeCAtIDI0LCBzdXJmYWNlWSArIDIsIDQ4LCAxMik7XG4gICAgICAgICAgZngubGluZVN0eWxlKDEuNSwgMHgxYjJhMzgsIDEpO1xuICAgICAgICAgIGZ4LnN0cm9rZVJlY3Qoc3ggLSAyNCwgc3VyZmFjZVkgKyAyLCA0OCwgMTIpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnN0IHRpcFkgPSB0aGlzLmRlcHRoVG9QeChmcC5kZXB0aE0pO1xuICAgICAgICAgIGNvbnN0IGFuY2hvcmVkID0gZnAuZGVwdGhNID49IGJlZHJvY2tNICsgMS4wO1xuICAgICAgICAgIGZvciAoY29uc3QgZHggb2YgWy0xNCwgMTRdKSB7XG4gICAgICAgICAgICBmeC5maWxsU3R5bGUoMHg0NzVhNmUsIDEpO1xuICAgICAgICAgICAgZnguZmlsbFJlY3Qoc3ggKyBkeCAtIDQsIHN1cmZhY2VZICsgMiwgOCwgdGlwWSAtIHN1cmZhY2VZIC0gMik7XG4gICAgICAgICAgICBmeC5saW5lU3R5bGUoMS41LCBhbmNob3JlZCA/IDB4NDdkNDg0IDogMHhmNGE4MzYsIDEpO1xuICAgICAgICAgICAgZnguc3Ryb2tlUmVjdChzeCArIGR4IC0gNCwgc3VyZmFjZVkgKyAyLCA4LCB0aXBZIC0gc3VyZmFjZVkgLSAyKTtcbiAgICAgICAgICAgIC8vIEFuY2hvciBmb290XG4gICAgICAgICAgICBmeC5maWxsU3R5bGUoYW5jaG9yZWQgPyAweDQ3ZDQ4NCA6IDB4ZjRhODM2LCAxKTtcbiAgICAgICAgICAgIGZ4LmZpbGxDaXJjbGUoc3ggKyBkeCwgdGlwWSwgNSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNy4gRXhjYXZhdGVkIFR1bm5lbCBMaW5pbmcgJiBUYXJnZXQgUmVjZWl2aW5nIFN0YXRpb25cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3RibScgfHwgKHRoaXMucGhhc2UgPT09ICdjb21wbGV0ZScgJiYgdGhpcy5jb250cmFjdC5oYXNUYm1QaGFzZSkpIHtcbiAgICAgIC8vIFRhcmdldCByZWNlaXZpbmcgcG9ydGFsXG4gICAgICBjb25zdCB0eCA9IHRoaXMueE5vcm1Ub1B4KHRoaXMuY29udHJhY3QudGJtVGFyZ2V0WE5vcm0gPz8gMC44OCk7XG4gICAgICBjb25zdCB0eSA9IHRoaXMuZGVwdGhUb1B4KHRoaXMuY29udHJhY3QudGJtVGFyZ2V0RGVwdGhNID8/IDIyKTtcbiAgICAgIGZ4LmZpbGxTdHlsZSgweDI3OWU1YiwgMC4zMik7XG4gICAgICBmeC5maWxsUm91bmRlZFJlY3QodHggLSAxNiwgdHkgLSAyNCwgMzQsIDQ4LCA2KTtcbiAgICAgIGZ4LmxpbmVTdHlsZSgyLjUsIDB4NDdkNDg0LCAwLjk1KTtcbiAgICAgIGZ4LnN0cm9rZVJvdW5kZWRSZWN0KHR4IC0gMTYsIHR5IC0gMjQsIDM0LCA0OCwgNik7XG5cbiAgICAgIC8vIFR1bm5lbCB0dWJlXG4gICAgICBpZiAodGhpcy50dW5uZWxQYXRoLmxlbmd0aCA+IDEpIHtcbiAgICAgICAgZngubGluZVN0eWxlKE1hdGgubWF4KDE4LCBweFBlck0gKiAyLjcpLCAweDFkMjkzNiwgMSk7XG4gICAgICAgIGZ4LmJlZ2luUGF0aCgpO1xuICAgICAgICB0aGlzLnR1bm5lbFBhdGguZm9yRWFjaCgobiwgaWR4KSA9PiB7XG4gICAgICAgICAgY29uc3QgcHggPSB0aGlzLnhOb3JtVG9QeChuLnhOb3JtKTtcbiAgICAgICAgICBjb25zdCBweSA9IHRoaXMuZGVwdGhUb1B4KG4uZGVwdGhNKTtcbiAgICAgICAgICBpZiAoaWR4ID09PSAwKSBmeC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgICBlbHNlIGZ4LmxpbmVUbyhweCwgcHkpO1xuICAgICAgICB9KTtcbiAgICAgICAgZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAgIC8vIENvbmNyZXRlIHJpbmcgbGluaW5nIGhpZ2hsaWdodFxuICAgICAgICBmeC5saW5lU3R5bGUoTWF0aC5tYXgoMTIsIHB4UGVyTSAqIDEuOSksIDB4Mzk0YjVlLCAwLjkpO1xuICAgICAgICBmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgdGhpcy50dW5uZWxQYXRoLmZvckVhY2goKG4sIGlkeCkgPT4ge1xuICAgICAgICAgIGNvbnN0IHB4ID0gdGhpcy54Tm9ybVRvUHgobi54Tm9ybSk7XG4gICAgICAgICAgY29uc3QgcHkgPSB0aGlzLmRlcHRoVG9QeChuLmRlcHRoTSk7XG4gICAgICAgICAgaWYgKGlkeCA9PT0gMCkgZngubW92ZVRvKHB4LCBweSk7XG4gICAgICAgICAgZWxzZSBmeC5saW5lVG8ocHgsIHB5KTtcbiAgICAgICAgfSk7XG4gICAgICAgIGZ4LnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cblxuICAgICAgLy8gQnVsa2hlYWQgc2VhbGVkIGdhdGUgdmlzdWFsXG4gICAgICBpZiAodGhpcy50Ym0uYnVsa2hlYWRTZWFsZWQpIHtcbiAgICAgICAgY29uc3QgYnggPSB0aGlzLnhOb3JtVG9QeCh0aGlzLnRibS54Tm9ybSkgKyAxODtcbiAgICAgICAgY29uc3QgYnkgPSB0aGlzLmRlcHRoVG9QeCh0aGlzLnRibS5kZXB0aE0pO1xuICAgICAgICBmeC5maWxsU3R5bGUoMHhlYjU3NTcsIDAuOTUpO1xuICAgICAgICBmeC5maWxsUmVjdChieCAtIDQsIGJ5IC0gMTYsIDgsIDMyKTtcbiAgICAgICAgZngubGluZVN0eWxlKDIsIDB4ZmZmZmZmLCAxKTtcbiAgICAgICAgZnguc3Ryb2tlUmVjdChieCAtIDQsIGJ5IC0gMTYsIDgsIDMyKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA4LiBVbm1hcHBlZCBGb2ctb2YtV2FyIFZlaWwgKG1lcmdlZCBjb250aWd1b3VzIHNwYW5zIGZvciBzbW9vdGggYWxwaGEpXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgKHRoaXMucGhhc2UgPT09ICdpbnZlc3RpZ2F0ZScgfHwgdGhpcy5waGFzZSA9PT0gJ3RibScpKSB7XG4gICAgICBjb25zdCBjb2xzID0gNDg7XG4gICAgICBjb25zdCBjb2xXID0gcGxvdFcgLyBjb2xzO1xuICAgICAgY29uc3QgZm9nQWxwaGEgPSB0aGlzLnBoYXNlID09PSAnaW52ZXN0aWdhdGUnID8gMC43OCA6IDAuNDI7XG4gICAgICBmZy5maWxsU3R5bGUoMHgxMzIyMzEsIGZvZ0FscGhhKTtcbiAgICAgIGxldCBzcGFuU3RhcnQgPSAtMTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IGNvbHM7IGkrKykge1xuICAgICAgICBjb25zdCB1bnJldmVhbGVkID1cbiAgICAgICAgICBpIDwgY29scyAmJlxuICAgICAgICAgICF0aGlzLnJldmVhbGVkWm9uZXMuc29tZSgoeikgPT4gTWF0aC5hYnMoei54Tm9ybSAtIChpICsgMC41KSAvIGNvbHMpIDw9IHouaGFsZldpZHRoTm9ybSk7XG4gICAgICAgIGlmICh1bnJldmVhbGVkICYmIHNwYW5TdGFydCA9PT0gLTEpIHtcbiAgICAgICAgICBzcGFuU3RhcnQgPSBpO1xuICAgICAgICB9IGVsc2UgaWYgKCF1bnJldmVhbGVkICYmIHNwYW5TdGFydCAhPT0gLTEpIHtcbiAgICAgICAgICBjb25zdCB4MCA9IE1hdGguZmxvb3IobGVmdCArIHNwYW5TdGFydCAqIGNvbFcpO1xuICAgICAgICAgIGNvbnN0IHgxID0gTWF0aC5jZWlsKGxlZnQgKyBpICogY29sVyk7XG4gICAgICAgICAgZmcuZmlsbFJlY3QoeDAsIHN1cmZhY2VZICsgNCwgeDEgLSB4MCwgcGxvdEggLSA0KTtcbiAgICAgICAgICBzcGFuU3RhcnQgPSAtMTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgLy8gU3VidGxlIGJsdWVwcmludCBncmlkIG9uIGZvZ1xuICAgICAgZmcubGluZVN0eWxlKDEsIDB4NWNhNGQ0LCAwLjE0KTtcbiAgICAgIGZvciAobGV0IGQgPSAxMDsgZCA8IDQwOyBkICs9IDEwKSB7XG4gICAgICAgIGNvbnN0IHkgPSBzdXJmYWNlWSArIGQgKiBweFBlck07XG4gICAgICAgIGZnLmxpbmVCZXR3ZWVuKGxlZnQsIHksIHJpZ2h0LCB5KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA5LiBTb25hciBXYXZlc1xuICAgIGZvciAoY29uc3QgdyBvZiB0aGlzLnNvbmFyV2F2ZXMpIHtcbiAgICAgIGZ4LmxpbmVTdHlsZSgzLCAweDU3ZTVmNywgdy5hbHBoYSk7XG4gICAgICBmeC5iZWdpblBhdGgoKTtcbiAgICAgIGZ4LmFyYyh3LngsIHcueSwgdy5yYWRpdXMsIC0wLjc1LCAwLjc1LCBmYWxzZSk7XG4gICAgICBmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gMTAuIFBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgZnguZmlsbFN0eWxlKHAuY29sb3IsIFBoYXNlci5NYXRoLkNsYW1wKHAubGlmZSAvIHAubWF4TGlmZSwgMCwgMSkpO1xuICAgICAgZnguZmlsbENpcmNsZShwLngsIHAueSwgcC5yYWRpdXMpO1xuICAgIH1cblxuICAgIC8vIDExLiBGcmFtZSBib3JkZXIgYXJvdW5kIGdlb2xvZ2ljYWwgY3Jvc3Mtc2VjdGlvblxuICAgIGZ4LmxpbmVTdHlsZSgyLCAweDhlYzZlOCwgMC41NSk7XG4gICAgZnguc3Ryb2tlUmVjdChsZWZ0LCBzdXJmYWNlWSwgcGxvdFcsIHBsb3RIKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1N0cmF0dW1UZXh0dXJlKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICB0eXBlOiBTdHJhdHVtVHlwZSxcbiAgICB0b3BQcm9maWxlOiBudW1iZXJbXSxcbiAgICBib3R0b21Qcm9maWxlOiBudW1iZXJbXSxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyBsZWZ0LCBwbG90Vywgc3VyZmFjZVksIHB4UGVyTSB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3QgY29scyA9IDE0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY29sczsgaSsrKSB7XG4gICAgICBjb25zdCB4biA9IChpICsgMC41KSAvIGNvbHM7XG4gICAgICBjb25zdCB0b3AgPSBzYW1wbGVQcm9maWxlKHRvcFByb2ZpbGUsIHhuKTtcbiAgICAgIGNvbnN0IGJvdCA9IHNhbXBsZVByb2ZpbGUoYm90dG9tUHJvZmlsZSwgeG4pO1xuICAgICAgY29uc3QgbWlkWSA9IHN1cmZhY2VZICsgKCh0b3AgKyBib3QpICogMC41KSAqIHB4UGVyTTtcbiAgICAgIGNvbnN0IHB4ID0gbGVmdCArIHhuICogcGxvdFc7XG5cbiAgICAgIGlmICh0eXBlID09PSAnbG9vc2Vfd2V0X3NhbmQnKSB7XG4gICAgICAgIGNvbnN0IHdhdmUgPSB0aGlzLnF1YWtlUnVubmluZyA/IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIyICsgaSkgKiA2IDogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi4yICsgaSkgKiAxLjU7XG4gICAgICAgIGcuZmlsbFN0eWxlKHRoaXMucXVha2VSdW5uaW5nID8gMHg1YWQ0ZjUgOiAweDU2YTljYywgdGhpcy5xdWFrZVJ1bm5pbmcgPyAwLjg1IDogMC40NSk7XG4gICAgICAgIGcuZmlsbENpcmNsZShweCAtIDEwICsgd2F2ZSwgbWlkWSAtIDQsIDIuNCk7XG4gICAgICAgIGcuZmlsbENpcmNsZShweCArIDggLSB3YXZlLCBtaWRZICsgNSwgMi40KTtcbiAgICAgIH0gZWxzZSBpZiAodHlwZSA9PT0gJ2NsYXknKSB7XG4gICAgICAgIGcubGluZVN0eWxlKDEuNSwgMHg2ZjRlNDEsIDAuNDUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHB4IC0gMTYsIG1pZFkgLSAzLCBweCArIDE2LCBtaWRZIC0gMyk7XG4gICAgICAgIGcubGluZUJldHdlZW4ocHggLSAxMCwgbWlkWSArIDUsIHB4ICsgMTIsIG1pZFkgKyA1KTtcbiAgICAgIH0gZWxzZSBpZiAodHlwZSA9PT0gJ2RlbnNlX3NhbmQnKSB7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4N2M1YTI0LCAwLjQ1KTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHB4IC0gNiwgbWlkWSAtIDIsIDEuOCk7XG4gICAgICAgIGcuZmlsbENpcmNsZShweCArIDUsIG1pZFkgKyAzLCAxLjgpO1xuICAgICAgICBnLmZpbGxDaXJjbGUocHggKyAxMiwgbWlkWSAtIDQsIDEuOCk7XG4gICAgICB9IGVsc2UgaWYgKHR5cGUgPT09ICdncmFuaXRlJykge1xuICAgICAgICBnLmxpbmVTdHlsZSgxLjQsIDB4M2I0NDRlLCAwLjYpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHB4IC0gMTAsIG1pZFkgLSA2LCBweCArIDYsIG1pZFkgKyA2KTtcbiAgICAgICAgZy5saW5lQmV0d2VlbihweCArIDYsIG1pZFkgLSA2LCBweCAtIDYsIG1pZFkgKyA2KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHhOb3JtVG9QeCh4Tm9ybTogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5sYXlvdXQubGVmdCArIHhOb3JtICogdGhpcy5sYXlvdXQucGxvdFc7XG4gIH1cblxuICBwcml2YXRlIHB4VG9YTm9ybShweDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gUGhhc2VyLk1hdGguQ2xhbXAoKHB4IC0gdGhpcy5sYXlvdXQubGVmdCkgLyB0aGlzLmxheW91dC5wbG90VywgMCwgMSk7XG4gIH1cblxuICBwcml2YXRlIGRlcHRoVG9QeChkZXB0aE06IG51bWJlcik6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMubGF5b3V0LnN1cmZhY2VZICsgZGVwdGhNICogdGhpcy5sYXlvdXQucHhQZXJNO1xuICB9XG5cbiAgcHJpdmF0ZSBweFRvRGVwdGgocHk6IG51bWJlcik6IG51bWJlciB7XG4gICAgcmV0dXJuIFBoYXNlci5NYXRoLkNsYW1wKChweSAtIHRoaXMubGF5b3V0LnN1cmZhY2VZKSAvIHRoaXMubGF5b3V0LnB4UGVyTSwgMCwgdGhpcy5sYXlvdXQubWF4RGVwdGhNKTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdFN0YXRlKCk6IHZvaWQge1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblN0YXRlQ2hhbmdlKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDb250cmFjdERlZiwgU3RyYXR1bVR5cGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbi8qKlxuICogMyBQcm9ncmVzc2l2ZSBFbmdpbmVlcmluZyBDb250cmFjdHM6XG4gKiAxLiBSaXZlcmZyb250IEZvb3RicmlkZ2UgKFNpdGUgSW52ZXN0aWdhdGlvbiArIEZvdW5kYXRpb24gJiBMaXF1ZWZhY3Rpb24gUXVha2UgVGVzdCArIEludGVyYWN0aXZlIFR1dG9yaWFsKVxuICogMi4gSGFyYm9yIFN1YndheSBUdW5uZWwgKFNpdGUgSW52ZXN0aWdhdGlvbiArIFByZXNzdXJpemVkIFRCTSBTdGVlcmluZyBiZW5lYXRoIFJpdmVyYmVkKVxuICogMy4gTWV0cm8gQmF5IENyb3NzaW5nIChGdWxsIDMtUGhhc2UgTWFzdGVyIENvbnRyYWN0OiBJbnZlc3RpZ2F0aW9uIC0+IFN0YXRpb24gRm91bmRhdGlvbiAtPiBTdWItUml2ZXIgVEJNKVxuICovXG5leHBvcnQgY29uc3QgQ09OVFJBQ1RTOiBDb250cmFjdERlZltdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgbmFtZTogJ1JpdmVyZnJvbnQgRm9vdGJyaWRnZScsXG4gICAgc3VidGl0bGU6ICdJbnZlc3RpZ2F0ZSBsb29zZSB3ZXQgc2FuZCBhbmQgYW5jaG9yIGEgYnJpZGdlIGFnYWluc3QgZWFydGhxdWFrZSBsaXF1ZWZhY3Rpb24uJyxcbiAgICBidWRnZXQ6IDEyMCwgLy8gaW4gJGtcbiAgICByZXF1aXJlZEJvcmluZ3M6IDIsXG4gICAgaGFzRm91bmRhdGlvblBoYXNlOiB0cnVlLFxuICAgIGhhc1RibVBoYXNlOiBmYWxzZSxcbiAgICBxdWFrZU1hZ25pdHVkZTogNi4yLFxuICAgIHJpdmVyUmFuZ2U6IFswLjY4LCAwLjk2XSxcbiAgICByaXZlckRlcHRoTTogNSxcbiAgICBzdHJhdGE6IFtcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3RvcHNvaWwnLFxuICAgICAgICB0b3BQcm9maWxlOiBbMCwgMCwgMCwgMCwgMF0sXG4gICAgICAgIGJvdHRvbVByb2ZpbGU6IFs1LCA1LCA0LCAzLCA0XSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdsb29zZV93ZXRfc2FuZCcsXG4gICAgICAgIHRvcFByb2ZpbGU6IFs1LCA1LCA0LCAzLCA0XSxcbiAgICAgICAgYm90dG9tUHJvZmlsZTogWzE4LCAyMCwgMTksIDE2LCAxNV0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnY2xheScsXG4gICAgICAgIHRvcFByb2ZpbGU6IFsxOCwgMjAsIDE5LCAxNiwgMTVdLFxuICAgICAgICBib3R0b21Qcm9maWxlOiBbMjYsIDI3LCAyNSwgMjQsIDI0XSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdncmFuaXRlJyxcbiAgICAgICAgdG9wUHJvZmlsZTogWzI2LCAyNywgMjUsIDI0LCAyNF0sXG4gICAgICAgIGJvdHRvbVByb2ZpbGU6IFs0MCwgNDAsIDQwLCA0MCwgNDBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHdhdGVyUG9ja2V0czogW10sXG4gICAgZm91bmRhdGlvblNsb3RzOiBbXG4gICAgICB7IGlkOiAncGllcl93ZXN0JywgbGFiZWw6ICdXZXN0IEJyaWRnZSBQaWVyJywgeE5vcm06IDAuMjgsIHN0cnVjdHVyZTogJ2JyaWRnZV9waWVyJyB9LFxuICAgICAgeyBpZDogJ3BpZXJfZWFzdCcsIGxhYmVsOiAnRWFzdCBCcmlkZ2UgUGllcicsIHhOb3JtOiAwLjU2LCBzdHJ1Y3R1cmU6ICdicmlkZ2VfcGllcicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgbmFtZTogJ0hhcmJvciBTdWJ3YXkgVHVubmVsJyxcbiAgICBzdWJ0aXRsZTogJ1N0ZWVyIGEgcHJlc3N1cml6ZWQgVEJNIGJlbmVhdGggdGhlIHJpdmVyIHdoaWxlIGF2b2lkaW5nIHdhdGVyIHBvY2tldHMgJiBzaW5raG9sZXMuJyxcbiAgICBidWRnZXQ6IDE0MCxcbiAgICByZXF1aXJlZEJvcmluZ3M6IDMsXG4gICAgaGFzRm91bmRhdGlvblBoYXNlOiBmYWxzZSxcbiAgICBoYXNUYm1QaGFzZTogdHJ1ZSxcbiAgICBxdWFrZU1hZ25pdHVkZTogMCxcbiAgICByaXZlclJhbmdlOiBbMC4yMiwgMC43OF0sXG4gICAgcml2ZXJEZXB0aE06IDgsXG4gICAgc3RyYXRhOiBbXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICd0b3Bzb2lsJyxcbiAgICAgICAgdG9wUHJvZmlsZTogWzAsIDAsIDAsIDAsIDBdLFxuICAgICAgICBib3R0b21Qcm9maWxlOiBbNCwgNCwgMywgNCwgNF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnbG9vc2Vfd2V0X3NhbmQnLFxuICAgICAgICB0b3BQcm9maWxlOiBbNCwgNCwgMywgNCwgNF0sXG4gICAgICAgIGJvdHRvbVByb2ZpbGU6IFsxNCwgMTUsIDE2LCAxNCwgMTNdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ2NsYXknLFxuICAgICAgICB0b3BQcm9maWxlOiBbMTQsIDE1LCAxNiwgMTQsIDEzXSxcbiAgICAgICAgYm90dG9tUHJvZmlsZTogWzI2LCAyOCwgMjksIDI3LCAyNV0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnZGVuc2Vfc2FuZCcsXG4gICAgICAgIHRvcFByb2ZpbGU6IFsyNiwgMjgsIDI5LCAyNywgMjVdLFxuICAgICAgICBib3R0b21Qcm9maWxlOiBbMzMsIDM0LCAzNCwgMzMsIDMyXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdncmFuaXRlJyxcbiAgICAgICAgdG9wUHJvZmlsZTogWzMzLCAzNCwgMzQsIDMzLCAzMl0sXG4gICAgICAgIGJvdHRvbVByb2ZpbGU6IFs0MCwgNDAsIDQwLCA0MCwgNDBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHdhdGVyUG9ja2V0czogW1xuICAgICAgeyBpZDogJ3dwXzEnLCB4Tm9ybTogMC4zOCwgZGVwdGhNOiAyMSwgcmFkaXVzWE5vcm06IDAuMDU1LCByYWRpdXNNOiAzLjYsIHByZXNzdXJlQmFyOiA0LjUgfSxcbiAgICAgIHsgaWQ6ICd3cF8yJywgeE5vcm06IDAuNjQsIGRlcHRoTTogMjcsIHJhZGl1c1hOb3JtOiAwLjA2LCByYWRpdXNNOiAzLjgsIHByZXNzdXJlQmFyOiA1LjAgfSxcbiAgICBdLFxuICAgIGZvdW5kYXRpb25TbG90czogW10sXG4gICAgdGJtU3RhcnREZXB0aE06IDIwLFxuICAgIHRibVRhcmdldERlcHRoTTogMjIsXG4gICAgdGJtVGFyZ2V0WE5vcm06IDAuOTAsXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBuYW1lOiAnTWV0cm8gQmF5IENyb3NzaW5nJyxcbiAgICBzdWJ0aXRsZTogJ1N0YWJpbGl6ZSBhIHdhdGVyZnJvbnQgc3Vid2F5IHN0YXRpb24gYWdhaW5zdCBhIDYuOCBxdWFrZSwgdGhlbiBib3JlIHRoZSByaXZlciB0dW5uZWwgaW50byBpdCEnLFxuICAgIGJ1ZGdldDogMTg1LFxuICAgIHJlcXVpcmVkQm9yaW5nczogMyxcbiAgICBoYXNGb3VuZGF0aW9uUGhhc2U6IHRydWUsXG4gICAgaGFzVGJtUGhhc2U6IHRydWUsXG4gICAgcXVha2VNYWduaXR1ZGU6IDYuOCxcbiAgICByaXZlclJhbmdlOiBbMC4xNiwgMC42NF0sXG4gICAgcml2ZXJEZXB0aE06IDksXG4gICAgc3RyYXRhOiBbXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICd0b3Bzb2lsJyxcbiAgICAgICAgdG9wUHJvZmlsZTogWzAsIDAsIDAsIDAsIDBdLFxuICAgICAgICBib3R0b21Qcm9maWxlOiBbNCwgMywgMywgNCwgNF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnbG9vc2Vfd2V0X3NhbmQnLFxuICAgICAgICB0b3BQcm9maWxlOiBbNCwgMywgMywgNCwgNF0sXG4gICAgICAgIGJvdHRvbVByb2ZpbGU6IFsxMywgMTUsIDE2LCAxOSwgMThdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ2NsYXknLFxuICAgICAgICB0b3BQcm9maWxlOiBbMTMsIDE1LCAxNiwgMTksIDE4XSxcbiAgICAgICAgYm90dG9tUHJvZmlsZTogWzI0LCAyNiwgMjcsIDI3LCAyNl0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnZGVuc2Vfc2FuZCcsXG4gICAgICAgIHRvcFByb2ZpbGU6IFsyNCwgMjYsIDI3LCAyNywgMjZdLFxuICAgICAgICBib3R0b21Qcm9maWxlOiBbMzEsIDMyLCAzMywgMzEsIDMwXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdncmFuaXRlJyxcbiAgICAgICAgdG9wUHJvZmlsZTogWzMxLCAzMiwgMzMsIDMxLCAzMF0sXG4gICAgICAgIGJvdHRvbVByb2ZpbGU6IFs0MCwgNDAsIDQwLCA0MCwgNDBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHdhdGVyUG9ja2V0czogW1xuICAgICAgeyBpZDogJ3dwXzNhJywgeE5vcm06IDAuMzIsIGRlcHRoTTogMjIsIHJhZGl1c1hOb3JtOiAwLjA1NSwgcmFkaXVzTTogMy41LCBwcmVzc3VyZUJhcjogNC44IH0sXG4gICAgICB7IGlkOiAnd3BfM2InLCB4Tm9ybTogMC41NCwgZGVwdGhNOiAxOSwgcmFkaXVzWE5vcm06IDAuMDU1LCByYWRpdXNNOiAzLjYsIHByZXNzdXJlQmFyOiA0LjkgfSxcbiAgICAgIHsgaWQ6ICd3cF8zYycsIHhOb3JtOiAwLjY4LCBkZXB0aE06IDI5LCByYWRpdXNYTm9ybTogMC4wNSwgcmFkaXVzTTogMy4yLCBwcmVzc3VyZUJhcjogNS4yIH0sXG4gICAgXSxcbiAgICBmb3VuZGF0aW9uU2xvdHM6IFtcbiAgICAgIHsgaWQ6ICdtZXRyb19zdGF0aW9uJywgbGFiZWw6ICdFYXN0IE1ldHJvIFN0YXRpb24nLCB4Tm9ybTogMC44NCwgc3RydWN0dXJlOiAnc3Vid2F5X3N0YXRpb24nIH0sXG4gICAgXSxcbiAgICB0Ym1TdGFydERlcHRoTTogMjEsXG4gICAgdGJtVGFyZ2V0RGVwdGhNOiAyNCxcbiAgICB0Ym1UYXJnZXRYTm9ybTogMC44NCxcbiAgfSxcbl07XG5cbi8qKiBMaW5lYXJseSBpbnRlcnBvbGF0ZSBhIGRlcHRoIHByb2ZpbGUgYXJyYXkgKGxlbmd0aCBOIGFjcm9zcyB4Tm9ybSAwLi4xKSAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNhbXBsZVByb2ZpbGUocHJvZmlsZTogbnVtYmVyW10sIHhOb3JtOiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgeE5vcm0pKTtcbiAgY29uc3QgbWF4SWR4ID0gcHJvZmlsZS5sZW5ndGggLSAxO1xuICBjb25zdCBmID0gY2xhbXBlZCAqIG1heElkeDtcbiAgY29uc3QgaTAgPSBNYXRoLmZsb29yKGYpO1xuICBjb25zdCBpMSA9IE1hdGgubWluKG1heElkeCwgaTAgKyAxKTtcbiAgY29uc3QgdCA9IGYgLSBpMDtcbiAgcmV0dXJuIHByb2ZpbGVbaTBdICogKDEgLSB0KSArIHByb2ZpbGVbaTFdICogdDtcbn1cblxuLyoqIFF1ZXJ5IHdoaWNoIHN0cmF0dW0gZXhpc3RzIGF0ICh4Tm9ybSwgZGVwdGhNKSBmb3IgYSBjb250cmFjdCAqL1xuZXhwb3J0IGZ1bmN0aW9uIGdldFN0cmF0dW1BdChjb250cmFjdDogQ29udHJhY3REZWYsIHhOb3JtOiBudW1iZXIsIGRlcHRoTTogbnVtYmVyKTogU3RyYXR1bVR5cGUge1xuICBpZiAoXG4gICAgY29udHJhY3Qucml2ZXJSYW5nZSAmJlxuICAgIGNvbnRyYWN0LnJpdmVyRGVwdGhNICYmXG4gICAgeE5vcm0gPj0gY29udHJhY3Qucml2ZXJSYW5nZVswXSAmJlxuICAgIHhOb3JtIDw9IGNvbnRyYWN0LnJpdmVyUmFuZ2VbMV1cbiAgKSB7XG4gICAgLy8gU21vb3RoIHJpdmVyIGNoYW5uZWwgY3VydmVcbiAgICBjb25zdCBtaWQgPSAoY29udHJhY3Qucml2ZXJSYW5nZVswXSArIGNvbnRyYWN0LnJpdmVyUmFuZ2VbMV0pICogMC41O1xuICAgIGNvbnN0IGhhbGZXID0gKGNvbnRyYWN0LnJpdmVyUmFuZ2VbMV0gLSBjb250cmFjdC5yaXZlclJhbmdlWzBdKSAqIDAuNTtcbiAgICBjb25zdCB1ID0gKHhOb3JtIC0gbWlkKSAvIE1hdGgubWF4KDAuMDAxLCBoYWxmVyk7XG4gICAgY29uc3QgbG9jYWxSaXZlckRlcHRoID0gY29udHJhY3Qucml2ZXJEZXB0aE0gKiBNYXRoLm1heCgwLCAxIC0gdSAqIHUpO1xuICAgIGlmIChkZXB0aE0gPCBsb2NhbFJpdmVyRGVwdGgpIHtcbiAgICAgIHJldHVybiAncml2ZXInO1xuICAgIH1cbiAgfVxuICBmb3IgKGNvbnN0IGJhbmQgb2YgY29udHJhY3Quc3RyYXRhKSB7XG4gICAgY29uc3QgdG9wID0gc2FtcGxlUHJvZmlsZShiYW5kLnRvcFByb2ZpbGUsIHhOb3JtKTtcbiAgICBjb25zdCBib3QgPSBzYW1wbGVQcm9maWxlKGJhbmQuYm90dG9tUHJvZmlsZSwgeE5vcm0pO1xuICAgIGlmIChkZXB0aE0gPj0gdG9wICYmIGRlcHRoTSA8PSBib3QpIHtcbiAgICAgIHJldHVybiBiYW5kLnR5cGU7XG4gICAgfVxuICB9XG4gIHJldHVybiAnZ3Jhbml0ZSc7XG59XG5cbi8qKiBDb21wdXRlIHRoZSB0b3AgZGVwdGggb2YgZ3Jhbml0ZSBiZWRyb2NrIGF0IHhOb3JtICovXG5leHBvcnQgZnVuY3Rpb24gZ2V0QmVkcm9ja0RlcHRoQXQoY29udHJhY3Q6IENvbnRyYWN0RGVmLCB4Tm9ybTogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3QgZ3Jhbml0ZSA9IGNvbnRyYWN0LnN0cmF0YS5maW5kKChiKSA9PiBiLnR5cGUgPT09ICdncmFuaXRlJyk7XG4gIGlmICghZ3Jhbml0ZSkgcmV0dXJuIDMwO1xuICByZXR1cm4gc2FtcGxlUHJvZmlsZShncmFuaXRlLnRvcFByb2ZpbGUsIHhOb3JtKTtcbn1cbiIsICJpbXBvcnQgeyBDb25jZXB0RW50cnksIFN0cmF0dW1JbmZvLCBTdHJhdHVtVHlwZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFNUUkFUQV9JTkZPOiBSZWNvcmQ8U3RyYXR1bVR5cGUsIFN0cmF0dW1JbmZvPiA9IHtcbiAgdG9wc29pbDoge1xuICAgIGlkOiAndG9wc29pbCcsXG4gICAgbmFtZTogJ1RvcHNvaWwgJiBGaWxsJyxcbiAgICBjb2xvcjogJyM4YjY4NDQnLFxuICAgIGNvbG9yTnVtOiAweDhiNjg0NCxcbiAgICBhY2NlbnROdW06IDB4NmI0ZDJmLFxuICAgIGJlYXJpbmdDYXBhY2l0eTogJ0xvdycsXG4gICAgcGVybWVhYmlsaXR5OiAnTWVkaXVtJyxcbiAgICBsaXF1ZWZhY3Rpb25SaXNrOiAnTG93JyxcbiAgICBwbGFpbkRlc2M6ICdTb2Z0IHN1cmZhY2Ugc29pbCBtaXhlZCB3aXRoIHBsYW50IHJvb3RzIGFuZCBsb29zZSBkaXJ0LiBHb29kIGZvciBncmFzcywgYnV0IHRvbyBzcXVpc2h5IHRvIGhvbGQgaGVhdnkgYnJpZGdlcy4nLFxuICAgIGVuZ2luZWVyaW5nVGlwOiAnRGlnIHBhc3QgdG9wc29pbCB0byByZWFjaCBzdHJvbmdlciBncm91bmQgdW5kZXJuZWF0aC4nLFxuICB9LFxuICBjbGF5OiB7XG4gICAgaWQ6ICdjbGF5JyxcbiAgICBuYW1lOiAnU3RpZmYgTWFyaW5lIENsYXknLFxuICAgIGNvbG9yOiAnIzljNzg2OCcsXG4gICAgY29sb3JOdW06IDB4OWM3ODY4LFxuICAgIGFjY2VudE51bTogMHg3YjViNGQsXG4gICAgYmVhcmluZ0NhcGFjaXR5OiAnTWVkaXVtJyxcbiAgICBwZXJtZWFiaWxpdHk6ICdMb3cnLFxuICAgIGxpcXVlZmFjdGlvblJpc2s6ICdOb25lJyxcbiAgICBwbGFpbkRlc2M6ICdQYWNrZWQsIHN0aWNreSBtaWNyb3Njb3BpYyBwYXJ0aWNsZXMgdGhhdCBob2xkIHRvZ2V0aGVyIHRpZ2h0bHkgYW5kIGJsb2NrIHdhdGVyIGZyb20gZmxvd2luZyB0aHJvdWdoLicsXG4gICAgZW5naW5lZXJpbmdUaXA6ICdSZXNpc3RzIGxpcXVlZmFjdGlvbiBhbmQgbWFrZXMgYSBzdGVhZHkgY29ycmlkb3IgZm9yIHR1bm5lbGluZy4nLFxuICB9LFxuICBsb29zZV93ZXRfc2FuZDoge1xuICAgIGlkOiAnbG9vc2Vfd2V0X3NhbmQnLFxuICAgIG5hbWU6ICdMb29zZSBXYXRlci1TYXR1cmF0ZWQgU2FuZCcsXG4gICAgY29sb3I6ICcjYzlhNjZiJyxcbiAgICBjb2xvck51bTogMHhjOWE2NmIsXG4gICAgYWNjZW50TnVtOiAweDRjYTZjOCxcbiAgICBiZWFyaW5nQ2FwYWNpdHk6ICdWZXJ5IExvdycsXG4gICAgcGVybWVhYmlsaXR5OiAnSGlnaCcsXG4gICAgbGlxdWVmYWN0aW9uUmlzazogJ0hpZ2gnLFxuICAgIHBsYWluRGVzYzogJ0xvb3NlbHkgcGFja2VkIHNhbmQgZ3JhaW5zIGNvbXBsZXRlbHkgc29ha2VkIHdpdGggZ3JvdW5kd2F0ZXIuIER1cmluZyBhbiBlYXJ0aHF1YWtlLCBzaGFraW5nIHR1cm5zIGl0IGludG8gbGlxdWlkIHF1aWNrc2FuZCEnLFxuICAgIGVuZ2luZWVyaW5nVGlwOiAnREFOR0VSISBEcml2ZSBkZWVwIHBpbGVzIGRvd24gdG8gZ3Jhbml0ZSBiZWRyb2NrIG9yIGFkZCBkcmFpbmFnZSBjb2x1bW5zIHRvIHJlbGlldmUgd2F0ZXIgcHJlc3N1cmUuJyxcbiAgfSxcbiAgZGVuc2Vfc2FuZDoge1xuICAgIGlkOiAnZGVuc2Vfc2FuZCcsXG4gICAgbmFtZTogJ0RlbnNlIENvbXBhY3RlZCBTYW5kJyxcbiAgICBjb2xvcjogJyNiODhmNGMnLFxuICAgIGNvbG9yTnVtOiAweGI4OGY0YyxcbiAgICBhY2NlbnROdW06IDB4OTQ2ZjM0LFxuICAgIGJlYXJpbmdDYXBhY2l0eTogJ0hpZ2gnLFxuICAgIHBlcm1lYWJpbGl0eTogJ01lZGl1bScsXG4gICAgbGlxdWVmYWN0aW9uUmlzazogJ0xvdycsXG4gICAgcGxhaW5EZXNjOiAnVGlnaHRseSBpbnRlcmxvY2tlZCBzYW5kIGdyYWlucyBjb21wcmVzc2VkIG92ZXIgdGhvdXNhbmRzIG9mIHllYXJzLiBNdWNoIHN0cm9uZ2VyIHRoYW4gbG9vc2Ugc2FuZC4nLFxuICAgIGVuZ2luZWVyaW5nVGlwOiAnR29vZCBzdXBwb3J0IGZvciB0dW5uZWxzIGlmIGNoYW1iZXIgcHJlc3N1cmUgaXMgYmFsYW5jZWQgY2FyZWZ1bGx5LicsXG4gIH0sXG4gIGdyYW5pdGU6IHtcbiAgICBpZDogJ2dyYW5pdGUnLFxuICAgIG5hbWU6ICdHcmFuaXRlIEJlZHJvY2snLFxuICAgIGNvbG9yOiAnIzYzNmQ3OCcsXG4gICAgY29sb3JOdW06IDB4NjM2ZDc4LFxuICAgIGFjY2VudE51bTogMHg0NjRmNTksXG4gICAgYmVhcmluZ0NhcGFjaXR5OiAnVmVyeSBIaWdoJyxcbiAgICBwZXJtZWFiaWxpdHk6ICdMb3cnLFxuICAgIGxpcXVlZmFjdGlvblJpc2s6ICdOb25lJyxcbiAgICBwbGFpbkRlc2M6ICdTb2xpZCBjcnlzdGFsbGluZSByb2NrIGRlZXAgdW5kZXJncm91bmQuIEl0IGRvZXMgbm90IHNoaWZ0LCBjb21wcmVzcywgb3IgbGlxdWVmeSBkdXJpbmcgZWFydGhxdWFrZXMuJyxcbiAgICBlbmdpbmVlcmluZ1RpcDogJ0dvbGQgc3RhbmRhcmQgZm9yIGRlZXAgcGlsZXMhIEFuY2hvcmluZyBmb3VuZGF0aW9ucyBpbnRvIGJlZHJvY2sga2VlcHMgc3RydWN0dXJlcyByb2NrLXNvbGlkLicsXG4gIH0sXG4gIHdhdGVyX3BvY2tldDoge1xuICAgIGlkOiAnd2F0ZXJfcG9ja2V0JyxcbiAgICBuYW1lOiAnUHJlc3N1cml6ZWQgV2F0ZXIgUG9ja2V0JyxcbiAgICBjb2xvcjogJyMyZTliYzknLFxuICAgIGNvbG9yTnVtOiAweDJlOWJjOSxcbiAgICBhY2NlbnROdW06IDB4N2JlMGZmLFxuICAgIGJlYXJpbmdDYXBhY2l0eTogJ1ZlcnkgTG93JyxcbiAgICBwZXJtZWFiaWxpdHk6ICdGbHVpZCcsXG4gICAgbGlxdWVmYWN0aW9uUmlzazogJ0hpZ2gnLFxuICAgIHBsYWluRGVzYzogJ0EgdHJhcHBlZCB1bmRlcmdyb3VuZCBjYXZlcm4gb2YgaGlnaC1wcmVzc3VyZSBncm91bmR3YXRlci4gSGl0dGluZyBpdCB3aXRoIGEgdHVubmVsIG1hY2hpbmUgY2F1c2VzIGEgc3VkZGVuIGJsb3dvdXQhJyxcbiAgICBlbmdpbmVlcmluZ1RpcDogJ1VzZSBTb25hciBQaW5nIHRvIHNwb3QgcG9ja2V0cyBlYXJseSBhbmQgc3RlZXIgYXJvdW5kIHRoZW0uIElmIGhpdCwgc2VhbCB0aGUgYnVsa2hlYWQgYW5kIHB1bXAgd2F0ZXIgb3V0IScsXG4gIH0sXG4gIHJpdmVyOiB7XG4gICAgaWQ6ICdyaXZlcicsXG4gICAgbmFtZTogJ1JpdmVyIENoYW5uZWwnLFxuICAgIGNvbG9yOiAnIzJkODJiNScsXG4gICAgY29sb3JOdW06IDB4MmQ4MmI1LFxuICAgIGFjY2VudE51bTogMHg3YmM4ZWMsXG4gICAgYmVhcmluZ0NhcGFjaXR5OiAnVmVyeSBMb3cnLFxuICAgIHBlcm1lYWJpbGl0eTogJ0ZsdWlkJyxcbiAgICBsaXF1ZWZhY3Rpb25SaXNrOiAnTm9uZScsXG4gICAgcGxhaW5EZXNjOiAnRmxvd2luZyBzdXJmYWNlIHJpdmVyIHByZXNzaW5nIGRvd24gd2l0aCBoZWF2eSB3YXRlciB3ZWlnaHQgb24gdGhlIHJpdmVyYmVkIHN0cmF0YSBiZWxvdy4nLFxuICAgIGVuZ2luZWVyaW5nVGlwOiAnSW5jcmVhc2UgVEJNIEVhcnRoLVByZXNzdXJlIEJhbGFuY2Ugd2hlbiB0dW5uZWxpbmcgZGlyZWN0bHkgYmVuZWF0aCB0aGUgcml2ZXIuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdEVudHJ5PiA9IHtcbiAgY29yZV9zYW1wbGluZzoge1xuICAgIGlkOiAnY29yZV9zYW1wbGluZycsXG4gICAgdGFnOiAnU2l0ZSBJbnZlc3RpZ2F0aW9uJyxcbiAgICB0aXRsZTogJ0NvcmUtU2FtcGxlIEJvcmluZ3MnLFxuICAgIGJvZHk6ICdCZWZvcmUgZW5naW5lZXJzIGV2ZXIgcG91ciBjb25jcmV0ZSwgdGhleSBkcmlsbCBuYXJyb3cgdGVzdCBob2xlcyBjYWxsZWQgY29yZS1zYW1wbGUgYm9yaW5ncy4gUHVsbGluZyB1cCBjeWxpbmRlcnMgb2YgZWFydGggc2hvd3MgZXZlcnkgaGlkZGVuIGxheWVyIChzdHJhdHVtKSBvZiBjbGF5LCBzYW5kLCB3YXRlciwgYW5kIHNvbGlkIHJvY2sgYmVsb3cuJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLVdvcmxkIENvbm5lY3Rpb246IEdlb3RlY2huaWNhbCBlbmdpbmVlcnMgbWFwIHVuZGVyZ3JvdW5kIHNvaWwgc2FtcGxlcyBiZWZvcmUgYnVpbGRpbmcgc2t5c2NyYXBlcnMsIGhpZ2h3YXkgYnJpZGdlcywgYW5kIGNpdHkgc3Vid2F5cyBzbyB0aGVyZSBhcmUgbm8gY29zdGx5IHN1cnByaXNlcy4nLFxuICB9LFxuICBsaXF1ZWZhY3Rpb246IHtcbiAgICBpZDogJ2xpcXVlZmFjdGlvbicsXG4gICAgdGFnOiAnRWFydGhxdWFrZSBIYXphcmQnLFxuICAgIHRpdGxlOiAnU29pbCBMaXF1ZWZhY3Rpb24nLFxuICAgIGJvZHk6ICdXaGVuIGxvb3NlIHNhbmQgaXMgc29ha2VkIHdpdGggd2F0ZXIsIHRoZSB3YXRlciBzaXRzIGJldHdlZW4gdGhlIGdyYWlucy4gRHVyaW5nIGFuIGVhcnRocXVha2UsIHZpb2xlbnQgc2hha2luZyBwdXNoZXMgdGhlIGdyYWlucyB0b2dldGhlciBhbmQgc3Bpa2VzIHdhdGVyIHByZXNzdXJlXHUyMDE0dHVybmluZyBzb2xpZCBncm91bmQgaW50byBsaXF1aWQgcXVpY2tzYW5kIScsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBDb25uZWN0aW9uOiBJbiByZWFsIGVhcnRocXVha2VzLCB1bnJlaW5mb3JjZWQgYnVpbGRpbmdzIG9uIGxvb3NlIHdldCBzYW5kIGNhbiB0aWx0IG9yIHNpbmsgd2hvbGUgc3RvcmllcyBldmVuIGlmIHRoZSBidWlsZGluZyBpdHNlbGYgbmV2ZXIgY3JhY2tlZC4nLFxuICB9LFxuICBkZWVwX3BpbGVzOiB7XG4gICAgaWQ6ICdkZWVwX3BpbGVzJyxcbiAgICB0YWc6ICdGb3VuZGF0aW9uIERlc2lnbicsXG4gICAgdGl0bGU6ICdCZWFyaW5nIENhcGFjaXR5ICYgRGVlcCBCZWRyb2NrIFBpbGVzJyxcbiAgICBib2R5OiAnQmVhcmluZyBjYXBhY2l0eSBpcyBob3cgbXVjaCB3ZWlnaHQgYSBzb2lsIGxheWVyIGNhbiBzYWZlbHkgaG9sZC4gU2hhbGxvdyBmb290aW5ncyBzaXQgbmVhciB0aGUgc3VyZmFjZSBhbmQgZmFpbCBvbiB3ZWFrIHdldCBzYW5kLiBEZWVwIHBpbGVzIGFyZSBsb25nIHN0ZWVsIG9yIGNvbmNyZXRlIGNvbHVtbnMgZHJpdmVuIGFsbCB0aGUgd2F5IGRvd24gaW50byBzb2xpZCBHcmFuaXRlIEJlZHJvY2shJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLVdvcmxkIENvbm5lY3Rpb246IE1ham9yIGJyaWRnZXMgbGlrZSB0aGUgR29sZGVuIEdhdGUgYW5kIGNpdHkgdG93ZXJzIHJlc3Qgb24gZGVlcCBwaWxlcyBhbmNob3JlZCBpbnRvIGJlZHJvY2sgZmFyIGJlbmVhdGggcml2ZXIgbXVkIGFuZCBsb29zZSBzYW5kLicsXG4gIH0sXG4gIGRyYWluYWdlX2NvbHVtbnM6IHtcbiAgICBpZDogJ2RyYWluYWdlX2NvbHVtbnMnLFxuICAgIHRhZzogJ0dyb3VuZCBJbXByb3ZlbWVudCcsXG4gICAgdGl0bGU6ICdEcmFpbmFnZSBDb2x1bW5zIChTdG9uZSBDb2x1bW5zKScsXG4gICAgYm9keTogJ0RyYWluYWdlIGNvbHVtbnMgYXJlIHZlcnRpY2FsIHNoYWZ0cyBvZiBjcnVzaGVkIGdyYXZlbCBpbnN0YWxsZWQgdGhyb3VnaCBsb29zZSB3ZXQgc2FuZC4gRHVyaW5nIGFuIGVhcnRocXVha2UsIHRyYXBwZWQgd2F0ZXIgZXNjYXBlcyBzYWZlbHkgdXAgdGhyb3VnaCB0aGUgZ3JhdmVsIGluc3RlYWQgb2YgdHVybmluZyB0aGUgc2FuZCBpbnRvIHF1aWNrc2FuZC4nLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgQ29ubmVjdGlvbjogRW5naW5lZXJzIGNvbWJpbmUgc3RvbmUgZHJhaW5hZ2UgY29sdW1ucyB3aXRoIGRlZXAgcGlsZXMgYWxvbmcgY29hc3RhbCBwb3J0cyBhbmQgc2Vpc21pYyByaXZlcmZyb250cyBmb3IgbWF4aW11bSBlYXJ0aHF1YWtlIHByb3RlY3Rpb24uJyxcbiAgfSxcbiAgdGJtX3ByZXNzdXJlOiB7XG4gICAgaWQ6ICd0Ym1fcHJlc3N1cmUnLFxuICAgIHRhZzogJ1R1bm5lbGluZyBFbmdpbmVlcmluZycsXG4gICAgdGl0bGU6ICdFYXJ0aC1QcmVzc3VyZSBCYWxhbmNlIChUQk0gU2hpZWxkKScsXG4gICAgYm9keTogJ0EgVHVubmVsIEJvcmluZyBNYWNoaW5lIChUQk0pIGNhcnZlcyBhIHR1bm5lbCB3aGlsZSBob2xkaW5nIHVwIHRoZSBlYXJ0aCBhYm92ZSBpdC4gWW91IG11c3QgbWF0Y2ggdGhlIFRCTSBDaGFtYmVyIFByZXNzdXJlIHRvIHRoZSBzdXJyb3VuZGluZyBzb2lsIGFuZCByaXZlciBwcmVzc3VyZTogdG9vIGxvdyBjYXVzZXMgYSBzdXJmYWNlIHNpbmtob2xlLCBhbmQgdG9vIGhpZ2ggdHJpZ2dlcnMgYSBibG93b3V0IScsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBDb25uZWN0aW9uOiBNb2Rlcm4gc3Vid2F5IHR1bm5lbHMgdW5kZXIgcml2ZXJzIGluIExvbmRvbiwgVG9reW8sIGFuZCBOZXcgWW9yayB1c2UgcHJlc3N1cml6ZWQgVEJNIHNoaWVsZHMgc28gc3RyZWV0cyBhbmQgYnVpbGRpbmdzIGFib3ZlIHN0YXkgY29tcGxldGVseSB1bmRpc3R1cmJlZC4nLFxuICB9LFxuICBzb25hcl9wb2NrZXRzOiB7XG4gICAgaWQ6ICdzb25hcl9wb2NrZXRzJyxcbiAgICB0YWc6ICdTdWJzdXJmYWNlIFNlbnNpbmcnLFxuICAgIHRpdGxlOiAnU29uYXIgUGluZ3MgJiBXYXRlciBQb2NrZXRzJyxcbiAgICBib2R5OiAnUHJlc3N1cml6ZWQgd2F0ZXIgcG9ja2V0cyBoaWRlIGluc2lkZSB1bmRlcmdyb3VuZCBzdHJhdGEuIFNlbmRpbmcgYSBxdWljayBTb25hciBQaW5nIGJvdW5jZXMgc291bmQgd2F2ZXMgYWhlYWQgb2YgdGhlIGN1dHRlcmhlYWQgc28geW91IGNhbiBzcG90IGhpZGRlbiB3YXRlciBwb2NrZXRzIGFuZCBzdGVlciBzYWZlbHkgYXJvdW5kIHRoZW0uJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLVdvcmxkIENvbm5lY3Rpb246IFR1bm5lbCBjcmV3cyB1c2Ugc2Vpc21pYyB0b21vZ3JhcGh5IGFuZCBwcm9iZSBkcmlsbHMgYWhlYWQgb2YgdGhlIGN1dHRlcmhlYWQgdG8gZGV0ZWN0IHVuZGVyZ3JvdW5kIGFxdWlmZXJzIGFuZCBmYXVsdCB6b25lcyBiZWZvcmUgZXhjYXZhdGluZy4nLFxuICB9LFxuICBibG93b3V0X3JlY292ZXJ5OiB7XG4gICAgaWQ6ICdibG93b3V0X3JlY292ZXJ5JyxcbiAgICB0YWc6ICdFbWVyZ2VuY3kgUHJvdG9jb2wnLFxuICAgIHRpdGxlOiAnQnVsa2hlYWQgU2VhbGluZyAmIERld2F0ZXJpbmcgUHVtcHMnLFxuICAgIGJvZHk6ICdJZiBwcmVzc3VyaXplZCBncm91bmR3YXRlciBidXJzdHMgaW50byB0aGUgVEJNIGNoYW1iZXIgKGEgYmxvd291dCksIGFjdCBmYXN0ISBGaXJzdCwgU2VhbCB0aGUgQnVsa2hlYWQgZG9vciB0byBzdG9wIHRoZSBydXNoIG9mIHdhdGVyLiBTZWNvbmQsIHR1cm4gb24gdGhlIERld2F0ZXJpbmcgUHVtcCB0byBzbG93bHkgZHJhaW4gdGhlIGZsb29kZWQgY2hhbWJlciBiZWZvcmUgcmVzdW1pbmcgYm9yaW5nLicsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBDb25uZWN0aW9uOiBFdmVyeSBwcmVzc3VyaXplZCB0dW5uZWwgc2hpZWxkIGhhcyB3YXRlcnRpZ2h0IHNhZmV0eSBidWxraGVhZHMgYW5kIGhpZ2gtY2FwYWNpdHkgZGV3YXRlcmluZyBwdW1wcyB0byBwcm90ZWN0IHdvcmtlcnMgYW5kIHN0YWJpbGl6ZSB0dW5uZWwgcHJlc3N1cmUuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9MSVNUOiBDb25jZXB0RW50cnlbXSA9IE9iamVjdC52YWx1ZXMoQ09OQ0VQVFMpO1xuIiwgImltcG9ydCB7IENPTlRSQUNUUyB9IGZyb20gJy4uL2RhdGEvY29udHJhY3RzJztcbmltcG9ydCB7IENPTkNFUFRTLCBHTE9TU0FSWV9MSVNULCBTVFJBVEFfSU5GTyB9IGZyb20gJy4uL2RhdGEvZ2VvbG9neSc7XG5pbXBvcnQgeyBzb3VuZCB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7XG4gIEZvdW5kYXRpb25QbGFjZW1lbnQsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBUYm1TdGF0ZSxcbiAgVG9vbHRpcERhdGEsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IEdlb2xvZ3lTY2VuZSB9IGZyb20gJy4uL3NjZW5lL0dlb2xvZ3lTY2VuZSc7XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBzY2VuZTogR2VvbG9neVNjZW5lO1xuICBwcml2YXRlIHNlZW5Db25jZXB0czogU2V0PHN0cmluZz47XG4gIHByaXZhdGUgb25TYXZlVHJpZ2dlcjogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyID0gMDtcblxuICAvLyBDYWNoZWQgZWxlbWVudHNcbiAgcHJpdmF0ZSB0b3BIdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9wLWh1ZCcpITtcbiAgcHJpdmF0ZSBib3R0b21Eb2NrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvdHRvbS1kb2NrJykhO1xuICBwcml2YXRlIGNvYWNoQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvYWNoLWJhbm5lcicpITtcbiAgcHJpdmF0ZSBjb2FjaFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29hY2gtdGV4dCcpITtcblxuICBwcml2YXRlIHBoYXNlUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcGhhc2UtcGlsbCcpITtcbiAgcHJpdmF0ZSBjb250cmFjdE5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvbnRyYWN0LW5hbWUnKSE7XG4gIHByaXZhdGUgb2JqZWN0aXZlVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtb2JqZWN0aXZlJykhO1xuICBwcml2YXRlIGJ1ZGdldEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1idWRnZXQnKSE7XG4gIHByaXZhdGUgaW50ZWdyaXR5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWludGVncml0eScpITtcbiAgcHJpdmF0ZSBzY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcblxuICBwcml2YXRlIGRvY2tJbnZlc3RpZ2F0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkb2NrLWludmVzdGlnYXRlJykhO1xuICBwcml2YXRlIGludlN0YXR1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnYtc3RhdHVzJykhO1xuICBwcml2YXRlIGJ0bk5leHRQaGFzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1waGFzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZG9ja0ZvdW5kYXRpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZG9jay1mb3VuZGF0aW9uJykhO1xuICBwcml2YXRlIGZvdW5kU2xvdExhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZvdW5kLXNsb3QtbGFiZWwnKSE7XG4gIHByaXZhdGUgYnRuRlNoYWxsb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWYtc2hhbGxvdycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkZQaWxlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZi1waWxlcycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkZEcmFpbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZi1kcmFpbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGZvdW5kRGVwdGhWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZm91bmQtZGVwdGgtdmFsJykhO1xuICBwcml2YXRlIGJ0blJ1blF1YWtlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ydW4tcXVha2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGRvY2tUYm0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZG9jay10Ym0nKSE7XG4gIHByaXZhdGUgYnRuVGJtR28gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRibS1nbycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blNvbmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zb25hcicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkJ1bGtoZWFkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1idWxraGVhZCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blB1bXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXB1bXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBnYXVnZVNhZmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2F1Z2Utc2FmZScpITtcbiAgcHJpdmF0ZSBnYXVnZU5lZWRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYXVnZS1uZWVkbGUnKSE7XG4gIHByaXZhdGUgZ2F1Z2VDdXJyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhdWdlLWN1cnInKSE7XG4gIHByaXZhdGUgZ2F1Z2VUYXJnZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2F1Z2UtdGFyZ2V0JykhO1xuICBwcml2YXRlIGZsb29kUGN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Zsb29kLXBjdCcpITtcbiAgcHJpdmF0ZSBmbG9vZEZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmxvb2QtZmlsbCcpITtcblxuICBwcml2YXRlIHNvaWxUb29sdGlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NvaWwtdG9vbHRpcCcpITtcbiAgcHJpdmF0ZSB0aXBTd2F0Y2ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGlwLXN3YXRjaCcpITtcbiAgcHJpdmF0ZSB0aXBOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpcC1uYW1lJykhO1xuICBwcml2YXRlIHRpcERlcHRoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpcC1kZXB0aCcpITtcbiAgcHJpdmF0ZSB0aXBEZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpcC1kZXNjJykhO1xuICBwcml2YXRlIHRpcEJlYXJpbmcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGlwLWJlYXJpbmcnKSE7XG4gIHByaXZhdGUgdGlwUGVybSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXAtcGVybScpITtcbiAgcHJpdmF0ZSB0aXBMaXEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGlwLWxpcScpITtcbiAgcHJpdmF0ZSB0aXBFbmcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGlwLWVuZycpITtcblxuICBwcml2YXRlIG1vZGFsVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtdGl0bGUnKSE7XG4gIHByaXZhdGUgbW9kYWxDb25jZXB0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWNvbmNlcHQnKSE7XG4gIHByaXZhdGUgY29uY2VwdFRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRhZycpITtcbiAgcHJpdmF0ZSBjb25jZXB0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpITtcbiAgcHJpdmF0ZSBjb25jZXB0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJvZHknKSE7XG4gIHByaXZhdGUgY29uY2VwdFJlYWxXb3JsZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXJlYWx3b3JsZCcpITtcblxuICBwcml2YXRlIG1vZGFsR3VpZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtZ3VpZGUnKSE7XG4gIHByaXZhdGUgZ3VpZGVDb250ZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLWNvbnRlbnQnKSE7XG5cbiAgcHJpdmF0ZSBtb2RhbFJlc3VsdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1yZXN1bHQnKSE7XG4gIHByaXZhdGUgcmVzVGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy10YWcnKSE7XG4gIHByaXZhdGUgcmVzVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLXRpdGxlJykhO1xuICBwcml2YXRlIHJlc0JvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLWJvZHknKSE7XG4gIHByaXZhdGUgcmVzQ29udHJhY3RzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1jb250cmFjdHMnKSE7XG4gIHByaXZhdGUgcmVzU3VtbWFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXMtc3VtbWFyeScpITtcbiAgcHJpdmF0ZSBidG5SZXNSZXRyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzLXJldHJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzTmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzLW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRvYXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QtYmFubmVyJykhO1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB2b2xTbGlkZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndm9sLXNsaWRlcicpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3Ioc2NlbmU6IEdlb2xvZ3lTY2VuZSwgc2VlbkNvbmNlcHRzOiBzdHJpbmdbXSwgb25TYXZlVHJpZ2dlcjogKCkgPT4gdm9pZCkge1xuICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICB0aGlzLnNlZW5Db25jZXB0cyA9IG5ldyBTZXQoc2VlbkNvbmNlcHRzKTtcbiAgICB0aGlzLm9uU2F2ZVRyaWdnZXIgPSBvblNhdmVUcmlnZ2VyO1xuICAgIHRoaXMucG9wdWxhdGVGaWVsZEd1aWRlKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5zeW5jTXV0ZUJ1dHRvbigpO1xuICB9XG5cbiAgcHVibGljIGdldFNlZW5Db25jZXB0cygpOiBzdHJpbmdbXSB7XG4gICAgcmV0dXJuIEFycmF5LmZyb20odGhpcy5zZWVuQ29uY2VwdHMpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIC8vIFRpdGxlIHNjcmVlbiBidXR0b25zXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1nYW1lJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5tb2RhbFRpdGxlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy50b3BIdWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmJvdHRvbURvY2suY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuc2NlbmUuc3RhcnRHYW1lKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRpdGxlLWd1aWRlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm9wZW5HdWlkZSgpO1xuICAgIH0pO1xuXG4gICAgLy8gVG9wIGJhclxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ3VpZGUnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5vcGVuR3VpZGUoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ3VpZGUtY2xvc2UnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5tb2RhbEd1aWRlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb250cmFjdHMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5vcGVuQ29udHJhY3RTZWxlY3RvcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zeW5jTXV0ZUJ1dHRvbigpO1xuICAgICAgdGhpcy5vblNhdmVUcmlnZ2VyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnZvbFNsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHZhbCA9IE51bWJlcih0aGlzLnZvbFNsaWRlci52YWx1ZSkgLyAxMDA7XG4gICAgICBzb3VuZC5zZXRWb2x1bWUodmFsKTtcbiAgICB9KTtcblxuICAgIC8vIENvbmNlcHQgbW9kYWxcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtb2snKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5tb2RhbENvbmNlcHQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSk7XG5cbiAgICAvLyBJbnZlc3RpZ2F0aW9uIGRvY2tcbiAgICB0aGlzLmJ0bk5leHRQaGFzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2NlbmUucHJvY2VlZEZyb21JbnZlc3RpZ2F0aW9uKCk7XG4gICAgfSk7XG5cbiAgICAvLyBGb3VuZGF0aW9uIGRvY2tcbiAgICB0aGlzLmJ0bkZTaGFsbG93LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS5zZXRGb3VuZGF0aW9uS2luZCgnc2hhbGxvdycpKTtcbiAgICB0aGlzLmJ0bkZQaWxlcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2NlbmUuc2V0Rm91bmRhdGlvbktpbmQoJ3BpbGVzJykpO1xuICAgIHRoaXMuYnRuRkRyYWluLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS50b2dnbGVEcmFpbmFnZUNvbHVtbnMoKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1kZXB0aC1kb3duJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS5hZGp1c3RQaWxlRGVwdGgoLTIpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWRlcHRoLXVwJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS5hZGp1c3RQaWxlRGVwdGgoMikpO1xuICAgIHRoaXMuYnRuUnVuUXVha2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNjZW5lLnJ1bkVhcnRocXVha2VUZXN0KCkpO1xuXG4gICAgLy8gVEJNIFN0ZWVyaW5nIGhvbGQgYnV0dG9ucyAobW91c2UgKyB0b3VjaClcbiAgICB0aGlzLmJpbmRIb2xkQnV0dG9uKCdidG4tdGJtLXVwJywgKCkgPT4gdGhpcy5zY2VuZS5zZXRTdGVlcklucHV0KC0xKSwgKCkgPT4gdGhpcy5zY2VuZS5zZXRTdGVlcklucHV0KDApKTtcbiAgICB0aGlzLmJpbmRIb2xkQnV0dG9uKCdidG4tdGJtLWRvd24nLCAoKSA9PiB0aGlzLnNjZW5lLnNldFN0ZWVySW5wdXQoMSksICgpID0+IHRoaXMuc2NlbmUuc2V0U3RlZXJJbnB1dCgwKSk7XG4gICAgdGhpcy5iaW5kSG9sZEJ1dHRvbihcbiAgICAgICdidG4tcHJlc3MtZG93bicsXG4gICAgICAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2NlbmUubnVkZ2VQcmVzc3VyZSgtMC4yKTtcbiAgICAgICAgdGhpcy5zY2VuZS5zZXRQcmVzc3VyZUlucHV0KC0xKTtcbiAgICAgIH0sXG4gICAgICAoKSA9PiB0aGlzLnNjZW5lLnNldFByZXNzdXJlSW5wdXQoMCksXG4gICAgKTtcbiAgICB0aGlzLmJpbmRIb2xkQnV0dG9uKFxuICAgICAgJ2J0bi1wcmVzcy11cCcsXG4gICAgICAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2NlbmUubnVkZ2VQcmVzc3VyZSgwLjIpO1xuICAgICAgICB0aGlzLnNjZW5lLnNldFByZXNzdXJlSW5wdXQoMSk7XG4gICAgICB9LFxuICAgICAgKCkgPT4gdGhpcy5zY2VuZS5zZXRQcmVzc3VyZUlucHV0KDApLFxuICAgICk7XG5cbiAgICB0aGlzLmJ0blRibUdvLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS50b2dnbGVUYm1Nb3ZpbmcoKSk7XG4gICAgdGhpcy5idG5Tb25hci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2NlbmUudHJpZ2dlclNvbmFyUGluZygpKTtcbiAgICB0aGlzLmJ0bkJ1bGtoZWFkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS5zZWFsQnVsa2hlYWQoKSk7XG4gICAgdGhpcy5idG5QdW1wLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS50b2dnbGVEZXdhdGVyaW5nUHVtcCgpKTtcblxuICAgIC8vIFJlc3VsdCBtb2RhbFxuICAgIHRoaXMuYnRuUmVzUmV0cnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5tb2RhbFJlc3VsdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2NlbmUucmV0cnlDb250cmFjdCgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuUmVzTmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm1vZGFsUmVzdWx0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zY2VuZS5uZXh0Q29udHJhY3QoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEhvbGRCdXR0b24oaWQ6IHN0cmluZywgb25Eb3duOiAoKSA9PiB2b2lkLCBvblVwOiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCkhO1xuICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIG9uRG93bigpO1xuICAgIH0pO1xuICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIG9uVXApO1xuICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsIG9uVXApO1xuICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBvblVwKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY011dGVCdXR0b24oKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSBzb3VuZC5pc011dGVkKCk7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ1NGWCc7XG4gICAgdGhpcy5idG5NdXRlLnN0eWxlLm9wYWNpdHkgPSBtdXRlZCA/ICcwLjYnIDogJzEnO1xuICB9XG5cbiAgcHVibGljIG9wZW5HdWlkZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsR3VpZGUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMuc2NlbmUuZ2V0U25hcHNob3QoKS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5zY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvcGVuQ29udHJhY3RTZWxlY3RvcigpOiB2b2lkIHtcbiAgICB0aGlzLnJlc1RhZy50ZXh0Q29udGVudCA9ICdFbmdpbmVlcmluZyBDb250cmFjdHMnO1xuICAgIHRoaXMucmVzVGl0bGUudGV4dENvbnRlbnQgPSAnU2VsZWN0IGEgR2VvdGVjaG5pY2FsIFNpdGUnO1xuICAgIHRoaXMucmVzQm9keS50ZXh0Q29udGVudCA9XG4gICAgICAnQ2hvb3NlIGFueSBjb250cmFjdCB0byBwcmFjdGljZSBDb3JlIFNhbXBsaW5nLCBFYXJ0aHF1YWtlIEZvdW5kYXRpb24gRW5naW5lZXJpbmcsIG9yIFN1Yi1SaXZlciBUQk0gU3RlZXJpbmcuJztcbiAgICB0aGlzLnJlc0NvbnRyYWN0cy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlc0NvbnRyYWN0cy5pbm5lckhUTUwgPSAnJztcblxuICAgIGZvciAoY29uc3QgYyBvZiBDT05UUkFDVFMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdidG4gYnRuLWN5YW4nO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gYCR7Yy5pZH0uICR7Yy5uYW1lfWA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMubW9kYWxSZXN1bHQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMubW9kYWxUaXRsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy50b3BIdWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuYm90dG9tRG9jay5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5zY2VuZS5zZWxlY3RDb250cmFjdChjLmlkKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5yZXNDb250cmFjdHMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlc1N1bW1hcnkudGV4dENvbnRlbnQgPVxuICAgICAgJ1Byb2dyZXNzIGJ1aWxkcyBmcm9tIHJpdmVyZnJvbnQgYnJpZGdlIGZvdW5kYXRpb25zIHRvIHByZXNzdXJpemVkIHN1YndheSB0dW5uZWwgc2hpZWxkcyBiZW5lYXRoIHJpdmVyYmVkcy4nO1xuICAgIHRoaXMuYnRuUmVzUmV0cnkudGV4dENvbnRlbnQgPSAnUmVzdW1lIEN1cnJlbnQnO1xuICAgIHRoaXMuYnRuUmVzUmV0cnkub25jbGljayA9ICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm1vZGFsUmVzdWx0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH07XG4gICAgdGhpcy5idG5SZXNOZXh0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxSZXN1bHQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlU3RhdGUoczogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICBpZiAocy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMubW9kYWxUaXRsZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudG9wSHVkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5ib3R0b21Eb2NrLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMubW9kYWxUaXRsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnRvcEh1ZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJvdHRvbURvY2suY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLmNvbnRyYWN0TmFtZS50ZXh0Q29udGVudCA9IGAke3MuY29udHJhY3RJZH0uICR7cy5jb250cmFjdE5hbWV9YDtcbiAgICB0aGlzLmJ1ZGdldEVsLnRleHRDb250ZW50ID0gYCQke3MuYnVkZ2V0fWtgO1xuICAgIHRoaXMuYnVkZ2V0RWwuY2xhc3NOYW1lID0gYHN0YXQtdmFsICR7cy5idWRnZXQgPj0gMzAgPyAnZ29vZCcgOiBzLmJ1ZGdldCA+PSAxMCA/ICd3YXJuJyA6ICdiYWQnfWA7XG4gICAgdGhpcy5pbnRlZ3JpdHlFbC50ZXh0Q29udGVudCA9IGAke3MuaW50ZWdyaXR5fSVgO1xuICAgIHRoaXMuaW50ZWdyaXR5RWwuY2xhc3NOYW1lID0gYHN0YXQtdmFsICR7cy5pbnRlZ3JpdHkgPj0gNzUgPyAnZ29vZCcgOiBzLmludGVncml0eSA+PSA0MCA/ICd3YXJuJyA6ICdiYWQnfWA7XG4gICAgdGhpcy5zY29yZUVsLnRleHRDb250ZW50ID0gU3RyaW5nKHMuc2NvcmUpO1xuXG4gICAgLy8gUGhhc2UgcGlsbCAmIG9iamVjdGl2ZVxuICAgIGlmIChzLnBoYXNlID09PSAnaW52ZXN0aWdhdGUnKSB7XG4gICAgICB0aGlzLnBoYXNlUGlsbC50ZXh0Q29udGVudCA9ICdQaGFzZSAxIFx1MDBCNyBDb3JlIFN1cnZleSc7XG4gICAgICB0aGlzLm9iamVjdGl2ZVRleHQudGV4dENvbnRlbnQgPSBgRHJpbGwgJHtzLmJvcmluZ3NSZXF1aXJlZH0gY29yZS1zYW1wbGUgYm9yaW5ncyAoJHtzLmJvcmluZ3NDb21wbGV0ZWR9LyR7cy5ib3JpbmdzUmVxdWlyZWR9KSB0byBtYXAgdW5kZXJncm91bmQgc3RyYXRhLmA7XG4gICAgICB0aGlzLmRvY2tJbnZlc3RpZ2F0ZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZG9ja0ZvdW5kYXRpb24uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmRvY2tUYm0uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG5cbiAgICAgIHRoaXMuaW52U3RhdHVzLnRleHRDb250ZW50ID1cbiAgICAgICAgcy5ib3JpbmdzQ29tcGxldGVkID49IHMuYm9yaW5nc1JlcXVpcmVkXG4gICAgICAgICAgPyBgU3VydmV5IGNvbXBsZXRlICgke3MuYm9yaW5nc0NvbXBsZXRlZH0vJHtzLmJvcmluZ3NSZXF1aXJlZH0pISBSZWFkeSB0byBlbmdpbmVlci5gXG4gICAgICAgICAgOiBgVGFwIGdyb3VuZCBzdXJmYWNlIHRvIGRyaWxsIGNvcmUgc2FtcGxlICgke3MuYm9yaW5nc0NvbXBsZXRlZH0vJHtzLmJvcmluZ3NSZXF1aXJlZH0pYDtcbiAgICAgIHRoaXMuYnRuTmV4dFBoYXNlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHMuYm9yaW5nc0NvbXBsZXRlZCA8IHMuYm9yaW5nc1JlcXVpcmVkKTtcbiAgICB9IGVsc2UgaWYgKHMucGhhc2UgPT09ICdmb3VuZGF0aW9uJykge1xuICAgICAgdGhpcy5waGFzZVBpbGwudGV4dENvbnRlbnQgPSAnUGhhc2UgMiBcdTAwQjcgRm91bmRhdGlvbnMnO1xuICAgICAgdGhpcy5vYmplY3RpdmVUZXh0LnRleHRDb250ZW50ID0gJ0FuY2hvciBzdHJ1Y3R1cmVzIGFnYWluc3QgZWFydGhxdWFrZSBsaXF1ZWZhY3Rpb24sIHRoZW4gcnVuIHRoZSBFYXJ0aHF1YWtlIFRlc3QuJztcbiAgICAgIHRoaXMuZG9ja0ludmVzdGlnYXRlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5kb2NrRm91bmRhdGlvbi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZG9ja1RibS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9IGVsc2UgaWYgKHMucGhhc2UgPT09ICd0Ym0nKSB7XG4gICAgICB0aGlzLnBoYXNlUGlsbC50ZXh0Q29udGVudCA9IGBQaGFzZSAzIFx1MDBCNyBUQk0gKCR7cy50Ym1Qcm9ncmVzc30lKWA7XG4gICAgICB0aGlzLm9iamVjdGl2ZVRleHQudGV4dENvbnRlbnQgPSAnU3RlZXIgdGhlIHByZXNzdXJpemVkIFRCTSBiZW5lYXRoIHRoZSByaXZlcmJlZCB0byB0aGUgVGFyZ2V0IFN0YXRpb24uJztcbiAgICAgIHRoaXMuZG9ja0ludmVzdGlnYXRlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5kb2NrRm91bmRhdGlvbi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZG9ja1RibS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5waGFzZVBpbGwudGV4dENvbnRlbnQgPSAnQ2VydGlmaWVkIFNhZmUnO1xuICAgICAgdGhpcy5vYmplY3RpdmVUZXh0LnRleHRDb250ZW50ID0gJ0NvbnRyYWN0IGNvbXBsZXRlZCEnO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzeW5jRm91bmRhdGlvblVpKFxuICAgIHNsb3RzOiB7IGlkOiBzdHJpbmc7IGxhYmVsOiBzdHJpbmc7IHBsYWNlbWVudDogRm91bmRhdGlvblBsYWNlbWVudDsgYmVkcm9ja0RlcHRoTTogbnVtYmVyIH1bXSxcbiAgICBzZWxlY3RlZFNsb3RJZDogc3RyaW5nLFxuICAgIHF1YWtlUnVubmluZzogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3VyID0gc2xvdHMuZmluZCgocykgPT4gcy5pZCA9PT0gc2VsZWN0ZWRTbG90SWQpID8/IHNsb3RzWzBdO1xuICAgIGlmICghY3VyKSByZXR1cm47XG4gICAgY29uc3QgaWR4ID0gc2xvdHMuaW5kZXhPZihjdXIpICsgMTtcbiAgICB0aGlzLmZvdW5kU2xvdExhYmVsLnRleHRDb250ZW50ID0gYCR7Y3VyLmxhYmVsfSAoJHtpZHh9LyR7c2xvdHMubGVuZ3RofSkgXHUwMEI3IEJlZHJvY2sgQCAke2N1ci5iZWRyb2NrRGVwdGhNfW1gO1xuICAgIHRoaXMuYnRuRlNoYWxsb3cuY2xhc3NMaXN0LnRvZ2dsZSgnYnRuLXNlbGVjdGVkJywgY3VyLnBsYWNlbWVudC5raW5kID09PSAnc2hhbGxvdycpO1xuICAgIHRoaXMuYnRuRlBpbGVzLmNsYXNzTGlzdC50b2dnbGUoJ2J0bi1zZWxlY3RlZCcsIGN1ci5wbGFjZW1lbnQua2luZCA9PT0gJ3BpbGVzJyk7XG4gICAgdGhpcy5idG5GRHJhaW4uY2xhc3NMaXN0LnRvZ2dsZSgnYnRuLXNlbGVjdGVkJywgY3VyLnBsYWNlbWVudC5oYXNEcmFpbmFnZSk7XG4gICAgdGhpcy5idG5GRHJhaW4udGV4dENvbnRlbnQgPSBjdXIucGxhY2VtZW50Lmhhc0RyYWluYWdlID8gJ0RyYWluYWdlOiBPTicgOiAnRHJhaW5hZ2UgQ29sdW1ucyAoKyQxNmspJztcbiAgICB0aGlzLmZvdW5kRGVwdGhWYWwudGV4dENvbnRlbnQgPSBgJHtjdXIucGxhY2VtZW50LmRlcHRoTX1tYDtcbiAgICB0aGlzLmJ0blJ1blF1YWtlLmRpc2FibGVkID0gcXVha2VSdW5uaW5nO1xuICAgIHRoaXMuYnRuUnVuUXVha2UudGV4dENvbnRlbnQgPSBxdWFrZVJ1bm5pbmcgPyAnUXVha2UgQWN0aXZlLi4uJyA6ICdSdW4gRWFydGhxdWFrZSBUZXN0JztcbiAgfVxuXG4gIHB1YmxpYyBzeW5jVGJtVWkodGJtOiBUYm1TdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMuYnRuVGJtR28udGV4dENvbnRlbnQgPSB0Ym0ubW92aW5nID8gJ1BhdXNlIFx1Mjc1QVx1Mjc1QScgOiAnQm9yZSBcdTI1QjYnO1xuICAgIHRoaXMuYnRuVGJtR28uY2xhc3NOYW1lID0gdGJtLm1vdmluZyA/ICdidG4gYnRuLXByaW1hcnknIDogJ2J0biBidG4tZ3JlZW4nO1xuXG4gICAgdGhpcy5idG5Tb25hci5kaXNhYmxlZCA9IHRibS5zb25hckNvb2xkb3duID4gMDtcbiAgICB0aGlzLmJ0blNvbmFyLnRleHRDb250ZW50ID0gdGJtLnNvbmFyQ29vbGRvd24gPiAwID8gYFNvbmFyICgke3RibS5zb25hckNvb2xkb3duLnRvRml4ZWQoMSl9cylgIDogJ1NvbmFyIFBpbmcnO1xuXG4gICAgdGhpcy5idG5CdWxraGVhZC5kaXNhYmxlZCA9ICF0Ym0uYmxvd291dEFjdGl2ZSB8fCB0Ym0uYnVsa2hlYWRTZWFsZWQ7XG4gICAgdGhpcy5idG5CdWxraGVhZC50ZXh0Q29udGVudCA9IHRibS5idWxraGVhZFNlYWxlZCA/ICdCdWxraGVhZCBTZWFsZWQnIDogJ1NlYWwgQnVsa2hlYWQnO1xuXG4gICAgdGhpcy5idG5QdW1wLmRpc2FibGVkID0gdGJtLmZsb29kaW5nIDw9IDAgfHwgKHRibS5ibG93b3V0QWN0aXZlICYmICF0Ym0uYnVsa2hlYWRTZWFsZWQpO1xuICAgIHRoaXMuYnRuUHVtcC50ZXh0Q29udGVudCA9IHRibS5wdW1wQWN0aXZlID8gJ1B1bXBpbmcuLi4nIDogJ1B1bXAgV2F0ZXInO1xuXG4gICAgLy8gUHJlc3N1cmUgZ2F1Z2UgKDAuNSB0byA2LjAgYmFyIG1hcHBlZCB0byAwLi4xMDAlKVxuICAgIGNvbnN0IHRvUGN0ID0gKGJhcjogbnVtYmVyKSA9PiBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsICgoYmFyIC0gMC41KSAvIDUuNSkgKiAxMDApKTtcbiAgICBjb25zdCBzYWZlTWluID0gdG9QY3QodGJtLnRhcmdldFByZXNzdXJlIC0gMC42NSk7XG4gICAgY29uc3Qgc2FmZU1heCA9IHRvUGN0KHRibS50YXJnZXRQcmVzc3VyZSArIDAuNjUpO1xuICAgIHRoaXMuZ2F1Z2VTYWZlLnN0eWxlLmxlZnQgPSBgJHtzYWZlTWlufSVgO1xuICAgIHRoaXMuZ2F1Z2VTYWZlLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoOCwgc2FmZU1heCAtIHNhZmVNaW4pfSVgO1xuICAgIHRoaXMuZ2F1Z2VOZWVkbGUuc3R5bGUubGVmdCA9IGAke3RvUGN0KHRibS5jaGFtYmVyUHJlc3N1cmUpfSVgO1xuICAgIHRoaXMuZ2F1Z2VDdXJyLnRleHRDb250ZW50ID0gYCR7dGJtLmNoYW1iZXJQcmVzc3VyZS50b0ZpeGVkKDEpfSBiYXJgO1xuICAgIHRoaXMuZ2F1Z2VUYXJnZXQudGV4dENvbnRlbnQgPSBgVGFyZ2V0OiAke3RibS50YXJnZXRQcmVzc3VyZS50b0ZpeGVkKDEpfWA7XG5cbiAgICBjb25zdCBmbG9vZCA9IE1hdGgucm91bmQodGJtLmZsb29kaW5nKTtcbiAgICB0aGlzLmZsb29kUGN0LnRleHRDb250ZW50ID0gYCR7Zmxvb2R9JWA7XG4gICAgdGhpcy5mbG9vZEZpbGwuc3R5bGUud2lkdGggPSBgJHtmbG9vZH0lYDtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVUb29sdGlwKHRpcDogVG9vbHRpcERhdGEgfCBudWxsKTogdm9pZCB7XG4gICAgaWYgKCF0aXAgfHwgIXRpcC52aXNpYmxlKSB7XG4gICAgICB0aGlzLnNvaWxUb29sdGlwLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnNvaWxUb29sdGlwLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMudGlwU3dhdGNoLnN0eWxlLmJhY2tncm91bmQgPSB0aXAuc3RyYXR1bS5jb2xvcjtcbiAgICB0aGlzLnRpcE5hbWUudGV4dENvbnRlbnQgPSB0aXAuc3RyYXR1bS5uYW1lO1xuICAgIHRoaXMudGlwRGVwdGgudGV4dENvbnRlbnQgPSBgJHt0aXAuZGVwdGhNfW0gZGVlcGA7XG4gICAgdGhpcy50aXBEZXNjLnRleHRDb250ZW50ID0gdGlwLnN0cmF0dW0ucGxhaW5EZXNjO1xuICAgIHRoaXMudGlwQmVhcmluZy50ZXh0Q29udGVudCA9IHRpcC5zdHJhdHVtLmJlYXJpbmdDYXBhY2l0eTtcbiAgICB0aGlzLnRpcEJlYXJpbmcuY2xhc3NOYW1lID0gYHNvaWwtbWV0cmljLXYgJHtcbiAgICAgIHRpcC5zdHJhdHVtLmJlYXJpbmdDYXBhY2l0eSA9PT0gJ1ZlcnkgSGlnaCcgfHwgdGlwLnN0cmF0dW0uYmVhcmluZ0NhcGFjaXR5ID09PSAnSGlnaCdcbiAgICAgICAgPyAncmlzay1sb3cnXG4gICAgICAgIDogdGlwLnN0cmF0dW0uYmVhcmluZ0NhcGFjaXR5ID09PSAnTWVkaXVtJ1xuICAgICAgICAgID8gJ3Jpc2stbWVkJ1xuICAgICAgICAgIDogJ3Jpc2staGlnaCdcbiAgICB9YDtcbiAgICB0aGlzLnRpcFBlcm0udGV4dENvbnRlbnQgPSB0aXAuc3RyYXR1bS5wZXJtZWFiaWxpdHk7XG4gICAgdGhpcy50aXBMaXEudGV4dENvbnRlbnQgPSB0aXAuc3RyYXR1bS5saXF1ZWZhY3Rpb25SaXNrO1xuICAgIHRoaXMudGlwTGlxLmNsYXNzTmFtZSA9IGBzb2lsLW1ldHJpYy12ICR7XG4gICAgICB0aXAuc3RyYXR1bS5saXF1ZWZhY3Rpb25SaXNrID09PSAnSGlnaCdcbiAgICAgICAgPyAncmlzay1oaWdoJ1xuICAgICAgICA6IHRpcC5zdHJhdHVtLmxpcXVlZmFjdGlvblJpc2sgPT09ICdMb3cnXG4gICAgICAgICAgPyAncmlzay1tZWQnXG4gICAgICAgICAgOiAncmlzay1sb3cnXG4gICAgfWA7XG4gICAgdGhpcy50aXBFbmcudGV4dENvbnRlbnQgPSB0aXAuc3RyYXR1bS5lbmdpbmVlcmluZ1RpcDtcblxuICAgIC8vIFBvc2l0aW9uIHRvb2x0aXAgY2xlYW5seSBpbnNpZGUgdmlld3BvcnRcbiAgICBjb25zdCB0dyA9IDI2MDtcbiAgICBjb25zdCB0aCA9IDE2NTtcbiAgICBsZXQgeCA9IHRpcC5zY3JlZW5YICsgMTY7XG4gICAgbGV0IHkgPSB0aXAuc2NyZWVuWSAtIHRoIC0gMTI7XG4gICAgaWYgKHggKyB0dyA+IHdpbmRvdy5pbm5lcldpZHRoIC0gMTApIHggPSB0aXAuc2NyZWVuWCAtIHR3IC0gMTY7XG4gICAgaWYgKHggPCAxMCkgeCA9IDEwO1xuICAgIGlmICh5IDwgNzYpIHkgPSB0aXAuc2NyZWVuWSArIDE4O1xuICAgIGlmICh5ICsgdGggPiB3aW5kb3cuaW5uZXJIZWlnaHQgLSAxMCkgeSA9IHdpbmRvdy5pbm5lckhlaWdodCAtIHRoIC0gMTA7XG4gICAgdGhpcy5zb2lsVG9vbHRpcC5zdHlsZS5sZWZ0ID0gYCR7eH1weGA7XG4gICAgdGhpcy5zb2lsVG9vbHRpcC5zdHlsZS50b3AgPSBgJHt5fXB4YDtcbiAgfVxuXG4gIHB1YmxpYyBzaG93Q29uY2VwdE9uY2UoY29uY2VwdElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zZWVuQ29uY2VwdHMuaGFzKGNvbmNlcHRJZCkpIHJldHVybjtcbiAgICBjb25zdCBlbnRyeSA9IENPTkNFUFRTW2NvbmNlcHRJZF07XG4gICAgaWYgKCFlbnRyeSkgcmV0dXJuO1xuICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZChjb25jZXB0SWQpO1xuICAgIHRoaXMub25TYXZlVHJpZ2dlcigpO1xuXG4gICAgdGhpcy5jb25jZXB0VGFnLnRleHRDb250ZW50ID0gZW50cnkudGFnO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gZW50cnkudGl0bGU7XG4gICAgdGhpcy5jb25jZXB0Qm9keS50ZXh0Q29udGVudCA9IGVudHJ5LmJvZHk7XG4gICAgdGhpcy5jb25jZXB0UmVhbFdvcmxkLnRleHRDb250ZW50ID0gZW50cnkucmVhbFdvcmxkO1xuICAgIHRoaXMubW9kYWxDb25jZXB0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZVR1dG9yaWFsKHRleHQ6IHN0cmluZyB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoIXRleHQpIHtcbiAgICAgIHRoaXMuY29hY2hCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuY29hY2hUZXh0LnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLmNvYWNoQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dUb2FzdChtc2c6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RFbC50ZXh0Q29udGVudCA9IG1zZztcbiAgICB0aGlzLnRvYXN0RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIHRoaXMudG9hc3RUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9LCAzMDAwKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93Q29udHJhY3RSZXN1bHQocGFzc2VkOiBib29sZWFuLCB0aXRsZTogc3RyaW5nLCBib2R5OiBzdHJpbmcsIHN1bW1hcnk6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMucmVzVGFnLnRleHRDb250ZW50ID0gcGFzc2VkID8gJ0NvbnRyYWN0IENlcnRpZmllZCcgOiAnRW5naW5lZXJpbmcgUmV2aWV3JztcbiAgICB0aGlzLnJlc1RpdGxlLnRleHRDb250ZW50ID0gdGl0bGU7XG4gICAgdGhpcy5yZXNCb2R5LnRleHRDb250ZW50ID0gYm9keTtcbiAgICB0aGlzLnJlc1N1bW1hcnkudGV4dENvbnRlbnQgPSBzdW1tYXJ5O1xuICAgIHRoaXMucmVzQ29udHJhY3RzLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuXG4gICAgdGhpcy5idG5SZXNSZXRyeS50ZXh0Q29udGVudCA9ICdSZXRyeSBDb250cmFjdCc7XG4gICAgdGhpcy5idG5SZXNSZXRyeS5vbmNsaWNrID0gKCkgPT4ge1xuICAgICAgc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMubW9kYWxSZXN1bHQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNjZW5lLnJldHJ5Q29udHJhY3QoKTtcbiAgICB9O1xuICAgIHRoaXMuYnRuUmVzTmV4dC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhcGFzc2VkKTtcbiAgICB0aGlzLmJ0blJlc05leHQudGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy5zY2VuZS5nZXRTbmFwc2hvdCgpLmNvbnRyYWN0SWQgPCBDT05UUkFDVFMubGVuZ3RoID8gJ05leHQgQ29udHJhY3QgXHUyMTkyJyA6ICdSZXBsYXkgQ29udHJhY3QgMSc7XG4gICAgdGhpcy5tb2RhbFJlc3VsdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9wdWxhdGVGaWVsZEd1aWRlKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0cmF0YUh0bWwgPSBPYmplY3QudmFsdWVzKFNUUkFUQV9JTkZPKVxuICAgICAgLm1hcChcbiAgICAgICAgKHMpID0+IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJndWlkZS1pdGVtXCI+XG4gICAgICAgIDxzdHJvbmc+PHNwYW4gY2xhc3M9XCJzb2lsLXN3YXRjaFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke3MuY29sb3J9O2Rpc3BsYXk6aW5saW5lLWJsb2NrO1wiPjwvc3Bhbj4ke3MubmFtZX08L3N0cm9uZz5cbiAgICAgICAgPGRpdj4ke3MucGxhaW5EZXNjfTwvZGl2PlxuICAgICAgICA8ZGl2IHN0eWxlPVwibWFyZ2luLXRvcDo0cHg7Zm9udC1zaXplOjEycHg7Y29sb3I6IzIwNTA3MjtcIj5cbiAgICAgICAgICA8Yj5TdHJlbmd0aDo8L2I+ICR7cy5iZWFyaW5nQ2FwYWNpdHl9IFx1MDBCNyA8Yj5MaXF1ZWZhY3Rpb246PC9iPiAke3MubGlxdWVmYWN0aW9uUmlza31cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5gLFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgY29uc3QgY29uY2VwdHNIdG1sID0gR0xPU1NBUllfTElTVC5tYXAoXG4gICAgICAoYykgPT4gYFxuICAgICAgPGRpdiBjbGFzcz1cImd1aWRlLWl0ZW1cIj5cbiAgICAgICAgPHN0cm9uZz4ke2MudGl0bGV9PC9zdHJvbmc+XG4gICAgICAgIDxkaXY+JHtjLmJvZHl9PC9kaXY+XG4gICAgICA8L2Rpdj5gLFxuICAgICkuam9pbignJyk7XG5cbiAgICB0aGlzLmd1aWRlQ29udGVudC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2PlxuICAgICAgICA8aDMgY2xhc3M9XCJndWlkZS1zZWN0aW9uLXRpdGxlXCI+VW5kZXJncm91bmQgU29pbCAmYW1wOyBSb2NrIFN0cmF0YTwvaDM+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJndWlkZS1ncmlkXCI+JHtzdHJhdGFIdG1sfTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2PlxuICAgICAgICA8aDMgY2xhc3M9XCJndWlkZS1zZWN0aW9uLXRpdGxlXCI+R2VvdGVjaG5pY2FsIEVuZ2luZWVyaW5nIENvbmNlcHRzPC9oMz5cbiAgICAgICAgPGRpdiBjbGFzcz1cImd1aWRlLWdyaWRcIj4ke2NvbmNlcHRzSHRtbH08L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFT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QUFZO0FBQUEsTUFDM0I7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLE9BQU87QUFBQSxNQUN2QjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGNBQU0sVUFBVSxJQUFJO0FBQUEsTUFDdEI7QUFBQSxNQUNBLFNBQVM7QUFDUCxjQUFNLFVBQVUsS0FBSztBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxZQUFZO0FBQ1YsaUJBQVMsZUFBZSxhQUFhLEdBQUcsVUFBVSxJQUFJLFFBQVE7QUFDOUQsY0FBTSxVQUFVO0FBQUEsTUFDbEI7QUFBQSxNQUNBLGVBQWUsSUFBWTtBQUN6QixpQkFBUyxlQUFlLGFBQWEsR0FBRyxVQUFVLElBQUksUUFBUTtBQUM5RCxjQUFNLGVBQWUsRUFBRTtBQUFBLE1BQ3pCO0FBQUEsTUFDQSxZQUFZO0FBQ1YsWUFBSSxVQUFVO0FBQUEsTUFDaEI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiZ2FtZSIsICJQaGFzZXIiXQp9Cg==
