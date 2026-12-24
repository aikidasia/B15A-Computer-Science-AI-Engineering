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

  // ../tmp/pf-build-phaser-shim-FuNGAS/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-FuNGAS/phaser-global-shim.cjs"(exports, module) {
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
  var WindAudio = class {
    audio;
    loaded = false;
    windNodeStarted = false;
    windGain = null;
    windFilter = null;
    whooshGain = null;
    whooshFilter = null;
    lastBladePassSector = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "windblade_muted",
        defaultSfxMinGapMs: 70
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/coastal_bgm.mp3",
        click: "assets/audio/ui_click.wav",
        optimal: "assets/audio/optimal_chime.wav",
        feather: "assets/audio/feather_engage.wav",
        storm: "assets/audio/storm_warn.wav",
        alarm: "assets/audio/gearbox_alarm.wav",
        unlock: "assets/audio/site_unlock.wav"
      });
    }
    unlockAndStart() {
      this.audio.unlock();
      this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      this.initAmbientWindSynth();
    }
    initAmbientWindSynth() {
      if (this.windNodeStarted) return;
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain) return;
      this.windNodeStarted = true;
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.03) * 0.9;
      }
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuffer;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 340;
      windFilter.Q.value = 1.4;
      const windGain = ctx.createGain();
      windGain.gain.value = 0.04;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(sfxGain);
      windSrc.start();
      const whooshSrc = ctx.createBufferSource();
      whooshSrc.buffer = noiseBuffer;
      whooshSrc.loop = true;
      const whooshFilter = ctx.createBiquadFilter();
      whooshFilter.type = "lowpass";
      whooshFilter.frequency.value = 260;
      const whooshGain = ctx.createGain();
      whooshGain.gain.value = 0;
      whooshSrc.connect(whooshFilter);
      whooshFilter.connect(whooshGain);
      whooshGain.connect(sfxGain);
      whooshSrc.start();
      this.windFilter = windFilter;
      this.windGain = windGain;
      this.whooshFilter = whooshFilter;
      this.whooshGain = whooshGain;
    }
    updateAmbience(windSpeed, rpm, rotorAngleRad, isPlaying) {
      const ctx = this.audio.context;
      if (!ctx || !this.windGain || !this.windFilter || !this.whooshGain || !this.whooshFilter) return;
      const now = ctx.currentTime;
      const windNorm = Math.max(0, Math.min(1, (windSpeed - 3) / 26));
      const targetWindVol = isPlaying ? 0.03 + windNorm * 0.16 : 0.025;
      const targetWindFreq = 260 + windNorm * 950;
      this.windGain.gain.setTargetAtTime(targetWindVol, now, 0.15);
      this.windFilter.frequency.setTargetAtTime(targetWindFreq, now, 0.15);
      const sector = Math.floor(rotorAngleRad % (Math.PI * 2) / (Math.PI * 2) * 3);
      if (isPlaying && rpm > 2.5 && sector !== this.lastBladePassSector) {
        this.lastBladePassSector = sector;
        const rpmNorm = Math.max(0, Math.min(1, rpm / 24));
        const peak = 0.03 + rpmNorm * 0.13;
        this.whooshFilter.frequency.setTargetAtTime(190 + rpmNorm * 320, now, 0.04);
        this.whooshGain.gain.cancelScheduledValues(now);
        this.whooshGain.gain.setValueAtTime(5e-3, now);
        this.whooshGain.gain.linearRampToValueAtTime(peak, now + 0.06);
        this.whooshGain.gain.exponentialRampToValueAtTime(4e-3, now + 0.28);
      } else if (!isPlaying || rpm <= 2.5) {
        this.whooshGain.gain.setTargetAtTime(0, now, 0.1);
      }
    }
    playSfx(key, volume = 0.8) {
      this.audio.playSfx(key, { volume, jitter: 0.04 });
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/config.ts
  var BETZ_LIMIT = 16 / 27;
  var AIR_DENSITY = 1.225;
  var YEAR_DURATION_SECONDS = 56;
  var SITES = [
    {
      id: 0,
      name: "Site 1: Breezy Bay Bluff",
      subtitle: "Gentle Coastal Sandbox \xB7 Glowing Pitch Guides",
      bgKey: "bg_site1",
      bgPath: "assets/backgrounds/site1_bluff.png",
      isOffshore: false,
      targetMWh: 4200,
      minDiameter: 40,
      maxDiameter: 80,
      safeGaleLimit: 19,
      seasonBaseWind: [8.5, 6.8, 10.5, 13],
      peakGustWind: 21.5,
      showPitchGuides: true,
      engineeringNote: "Onshore coastal bluffs give steady sea breezes\u2014ideal for testing blade pitch and learning Betz's 59.3% limit safely."
    },
    {
      id: 1,
      name: "Site 2: Cape Gale Headland",
      subtitle: "Windy Rocky Coast \xB7 Stronger Autumn Gales",
      bgKey: "bg_site2",
      bgPath: "assets/backgrounds/site2_headland.png",
      isOffshore: false,
      targetMWh: 15e3,
      minDiameter: 50,
      maxDiameter: 112,
      safeGaleLimit: 21,
      seasonBaseWind: [11, 9, 14.5, 17.5],
      peakGustWind: 27.5,
      showPitchGuides: false,
      engineeringNote: "Headland cliffs accelerate ocean air upward. Larger rotors unlock huge R\xB2 gains, but smart storm cut-out speeds are essential!"
    },
    {
      id: 2,
      name: "Site 3: North Sea Offshore Array",
      subtitle: "Deep-Water Offshore \xB7 High-Power Gales",
      bgKey: "bg_site3",
      bgPath: "assets/backgrounds/site3_offshore.png",
      isOffshore: true,
      targetMWh: 34e3,
      minDiameter: 60,
      maxDiameter: 140,
      safeGaleLimit: 23,
      seasonBaseWind: [13.5, 11.2, 17.2, 20.5],
      peakGustWind: 33,
      showPitchGuides: false,
      engineeringNote: "Open ocean water has almost no friction, letting massive 140 m offshore turbines harvest megawatts of clean electricity year-round."
    }
  ];
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedSites: [0],
    bestMWhBySite: {},
    seenConcepts: [],
    tutorialCompleted: false
  };
  var CONCEPTS = {
    welcome_betz: {
      id: "welcome_betz",
      eyebrow: "Aerodynamics 101 \xB7 Betz's Law",
      title: "Why Can't We Capture 100% of the Wind?",
      paragraphs: [
        "Hi! I'm Maya, your Lead Wind Engineer. You might think a perfect turbine should stop all the wind to grab 100% of its energy\u2014but if air stops dead behind the blades, it creates a traffic jam!",
        "Fresh wind gets blocked and flows around the turbine instead. In 1919, physicist Albert Betz proved the maximum energy any wind turbine can capture is 59.3%\u2014the Betz Limit."
      ],
      formula: "Betz Limit: Cp(max) = 16 / 27 \u2248 59.3%",
      tip: "Watch the streamlines! Smooth slowing air = high efficiency. Red swirling air = blocked wind!"
    },
    air_blockage: {
      id: "air_blockage",
      eyebrow: "Live Flow Discovery \xB7 Air Blockage",
      title: "Too Much Drag Blocks New Wind!",
      paragraphs: [
        "Notice how the airflow streamlines turned amber-red and started swirling around your rotor? Your Blade Pitch angle is too flat against the wind.",
        "Like holding a wide board flat into a breeze, it tries to stop too much air at once\u2014pushing fresh wind around the outside and dropping your Efficiency (Cp%)."
      ],
      formula: "Optimal Induction: Slow the wind by 1/3, let 2/3 flow smoothly through!",
      tip: "Increase your Blade Pitch angle slightly until the streamlines turn bright cyan-green."
    },
    r2_v3_scaling: {
      id: "r2_v3_scaling",
      eyebrow: "Turbine Scaling \xB7 R\xB2 and v\xB3 Power Law",
      title: "Why Bigger Blades & Faster Wind Multiply Power!",
      paragraphs: [
        "Wind power grows dramatically with two numbers: Rotor Radius (R) and Wind Speed (v).",
        "Doubling your blade length makes the swept circle 4\xD7 larger (R\xB2). Even wilder: doubling wind speed delivers 8\xD7 more energy (v\xB3) because faster air carries more kinetic energy AND more air arrives every second!"
      ],
      formula: "Power = Cp \xD7 \xBD \xD7 \u03C1 \xD7 (\u03C0 \xB7 R\xB2) \xD7 v\xB3",
      tip: "Wider rotors earn huge MWh in gentle breezes\u2014just watch your gearbox when winter gales arrive!"
    },
    storm_feathering: {
      id: "storm_feathering",
      eyebrow: "Safety Engineering \xB7 Storm Feathering",
      title: "Auto-Feathering Protects the Gearbox!",
      paragraphs: [
        'A gale just exceeded your Cut-Out Speed! Your turbine automatically rotated its blades edge-on into the wind\u2014a safety move called "feathering."',
        "Just like turning a kayak paddle sideways to slice cleanly through water, feathered blades shed dangerous wind force so the gearbox stays cool and unbroken."
      ],
      formula: "Wind Speed > Cut-Out Speed \u2192 Pitch slews to 88\xB0 (Zero Stress)",
      tip: "Set Cut-Out Speed too high and storms damage the gearbox; set it too low and you miss safe energy!"
    }
  };
  var TUTORIAL_STEPS = [
    {
      step: 0,
      tag: "Step 1 of 4 \xB7 Tune Blade Pitch",
      text: "Follow the glowing arrows on the turbine! Adjust Blade Pitch until Efficiency (Cp) climbs above 50% near the 59.3% Betz Limit.",
      highlightCard: "card-pitch"
    },
    {
      step: 1,
      tag: "Step 2 of 4 \xB7 Scale Rotor Diameter (R\xB2)",
      text: "Great airflow! Now slide Rotor Diameter up to 74 m or wider and watch Power Output jump with swept area (\u03C0R\xB2).",
      highlightCard: "card-diameter"
    },
    {
      step: 2,
      tag: "Step 3 of 4 \xB7 Set Storm Cut-Out",
      text: "Winter gales can overheat the gearbox. Adjust Storm Cut-Out Speed (around 18\u201320 m/s) or tap Feather to see blades slice safely through wind.",
      highlightCard: "card-cutout"
    },
    {
      step: 3,
      tag: "Step 4 of 4 \xB7 Hit the Annual MWh Target",
      text: "You're ready! Keep tuning across Spring, Summer, Autumn, and Winter to reach 4,200 MWh and unlock Cape Gale Headland!",
      highlightCard: null
    }
  ];
  var GLOSSARY_ENTRIES = [
    {
      term: "Betz's Law (59.3% Limit)",
      plain: "The physics speed-limit of wind turbines. Stopping 100% of the air blocks new wind from entering, so at most 59.3% of wind energy can be captured."
    },
    {
      term: "Blade Pitch / Twist Angle",
      plain: 'How tilted the blades are into the wind. Low angles catch more wind (or block too much!), while 88\xB0\u201390\xB0 turns blades edge-on ("feathered") to let storms pass safely.'
    },
    {
      term: "Swept Area (\u03C0R\xB2) & Cubic Wind (v\xB3)",
      plain: "Power scales with Radius squared (R\xB2) and Wind Speed cubed (v\xB3). A 2\xD7 wider rotor gives 4\xD7 power; 2\xD7 faster wind gives 8\xD7 power!"
    },
    {
      term: "Cut-Out Speed & Feathering",
      plain: "The wind speed where the turbine automatically feathers its blades to zero-lift so storm gusts don't overload the gearbox."
    },
    {
      term: "Megawatt (MW) vs. Megawatt-hour (MWh)",
      plain: "MW measures how fast you make electricity right now (like speed). MWh measures total electricity delivered over time (like distance traveled). 1,000 MWh powers ~100 homes for a year!"
    }
  ];

  // src/physics.ts
  function getSeasonFromDay(dayOfYear) {
    const wrapped = (dayOfYear % 365 + 365) % 365;
    const seasonIdx = Math.min(3, Math.floor(wrapped / 91.25));
    const names = ["Spring", "Summer", "Autumn", "Winter"];
    const dayInSeason = Math.floor(wrapped - seasonIdx * 91.25) + 1;
    return { season: names[seasonIdx], seasonIdx, dayInSeason };
  }
  function computeWindAtDay(site, dayOfYear, stormOverrideTimer) {
    if (stormOverrideTimer > 0) {
      return {
        windSpeed: site.peakGustWind,
        isStorm: true,
        forecastText: "GALE WARNING \xB7 Peak Storm Front!"
      };
    }
    const d = (dayOfYear % 365 + 365) % 365;
    const t = d / 365;
    const sPos = t * 4;
    const idx0 = Math.floor(sPos) % 4;
    const idx1 = (idx0 + 1) % 4;
    const frac = sPos - Math.floor(sPos);
    const smooth = frac * frac * (3 - 2 * frac);
    const baseWind = site.seasonBaseWind[idx0] * (1 - smooth) + site.seasonBaseWind[idx1] * smooth;
    const weatherWave = Math.sin(d * 0.145) * 1.9 + Math.sin(d * 0.062 + 1.4) * 1.4 + Math.cos(d * 0.31) * 0.65;
    const stormCenters = site.id === 0 ? [252, 322] : [76, 245, 316];
    let stormBoost = 0;
    let upcomingStorm = false;
    for (const center of stormCenters) {
      const dist = Math.abs(d - center);
      if (dist < 14) {
        const bell = Math.cos(dist / 14 * (Math.PI / 2));
        stormBoost = Math.max(stormBoost, bell * bell * (site.peakGustWind - baseWind));
      } else if (center - d > 0 && center - d < 28) {
        upcomingStorm = true;
      }
    }
    const windSpeed = Math.max(3, baseWind + weatherWave + stormBoost);
    const isStorm = windSpeed >= site.safeGaleLimit - 0.5;
    let forecastText = "Steady Coastal Breeze";
    if (isStorm) {
      forecastText = "GALE ACTIVE \xB7 Check Cut-Out!";
    } else if (upcomingStorm) {
      forecastText = "Storm Front Approaching!";
    } else if (windSpeed < 7.5) {
      forecastText = "Light Summer Breeze";
    } else if (windSpeed > 14.5) {
      forecastText = "Strong Offshore Wind";
    }
    return { windSpeed, isStorm, forecastText };
  }
  function computeOptimalPitch(windSpeed) {
    const clamped = Math.max(4, Math.min(26, windSpeed));
    return Math.round(7 + (clamped - 4) / 22 * 11);
  }
  function createInitialSimState(siteIndex, tutorialCompleted) {
    const site = SITES[siteIndex] ?? SITES[0];
    const initialDay = 12;
    const { season } = getSeasonFromDay(initialDay);
    const { windSpeed, isStorm, forecastText } = computeWindAtDay(site, initialDay, 0);
    const optimalPitchDeg = computeOptimalPitch(windSpeed);
    const startPitch = siteIndex === 0 && !tutorialCompleted ? 38 : optimalPitchDeg;
    const startDia = Math.min(site.maxDiameter, Math.max(site.minDiameter, site.minDiameter + 20));
    const startCutOut = Math.round(site.safeGaleLimit + 1);
    const state = {
      screen: "title",
      paused: false,
      simSpeed: 1,
      siteIndex: site.id,
      dayOfYear: initialDay,
      yearNumber: 1,
      season,
      windSpeed,
      forecastText,
      isStorm,
      isFeathered: false,
      effectivePitchDeg: startPitch,
      optimalPitchDeg,
      inductionFactor: 0.22,
      cp: 0.42,
      flowState: "spilling",
      powerMW: 0,
      sweptAreaM2: Math.PI * (startDia / 2) ** 2,
      rpm: 8,
      rotorAngleRad: 0,
      annualMWh: 0,
      totalMWh: 0,
      gearboxHealth: 100,
      gearboxStress: 0,
      repairTimer: 0,
      tutorialStep: siteIndex === 0 && !tutorialCompleted ? 0 : -1,
      controls: {
        pitchDeg: startPitch,
        diameterM: startDia,
        cutOutSpeed: startCutOut,
        manualFeather: false
      }
    };
    evaluateAerodynamics(state, site, 0);
    return state;
  }
  function evaluateAerodynamics(state, site, dt) {
    const radius = state.controls.diameterM / 2;
    state.sweptAreaM2 = Math.PI * radius * radius;
    state.optimalPitchDeg = computeOptimalPitch(state.windSpeed);
    const autoFeather = state.windSpeed > state.controls.cutOutSpeed;
    const repairFeather = state.repairTimer > 0;
    state.isFeathered = state.controls.manualFeather || autoFeather || repairFeather;
    const targetPitch = state.isFeathered ? 88 : state.controls.pitchDeg;
    if (dt > 0) {
      const slewRate = 55;
      const diff = targetPitch - state.effectivePitchDeg;
      const maxStep = slewRate * dt;
      if (Math.abs(diff) <= maxStep) {
        state.effectivePitchDeg = targetPitch;
      } else {
        state.effectivePitchDeg += Math.sign(diff) * maxStep;
      }
    } else {
      state.effectivePitchDeg = targetPitch;
    }
    const pitchDiff = state.effectivePitchDeg - state.optimalPitchDeg;
    let a;
    if (state.effectivePitchDeg >= 78) {
      a = 0.01;
    } else if (pitchDiff <= 0) {
      const ratio = Math.min(1, Math.abs(pitchDiff) / Math.max(7, state.optimalPitchDeg));
      a = 1 / 3 + Math.pow(ratio, 0.85) * 0.48;
    } else {
      const ratio = Math.min(1, pitchDiff / (88 - state.optimalPitchDeg));
      a = 1 / 3 * Math.pow(1 - ratio, 2.35);
    }
    a = Math.max(0.01, Math.min(0.84, a));
    state.inductionFactor = a;
    const rawBetzCp = 4 * a * (1 - a) * (1 - a);
    const cp = state.effectivePitchDeg >= 80 ? 0 : Math.min(BETZ_LIMIT * 0.988, rawBetzCp * 0.988);
    state.cp = Math.max(0, cp);
    let flowState = "optimal";
    if (state.isFeathered || state.effectivePitchDeg >= 75) {
      flowState = "feathered";
    } else if (a > 0.42) {
      flowState = "blocking";
    } else if (a < 0.24) {
      flowState = "spilling";
    } else {
      flowState = "optimal";
    }
    state.flowState = flowState;
    const windPowerWatts = 0.5 * AIR_DENSITY * state.sweptAreaM2 * Math.pow(state.windSpeed, 3);
    const rawMW = state.cp * windPowerWatts / 1e6;
    const ratedCapMW = 14e-4 * state.controls.diameterM * state.controls.diameterM;
    state.powerMW = state.repairTimer > 0 ? 0 : Math.min(ratedCapMW, rawMW);
    const sizeFactor = 70 / Math.max(40, state.controls.diameterM);
    const targetRpm = state.isFeathered ? 0.4 : Math.max(2, Math.min(28, state.windSpeed * 1.15 * sizeFactor * (0.45 + state.cp * 1.2)));
    if (dt > 0) {
      state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 3.5);
      state.rotorAngleRad = (state.rotorAngleRad + state.rpm * 2 * Math.PI / 60 * dt) % (Math.PI * 2);
    } else {
      state.rpm = targetRpm;
    }
  }
  function stepSimulation(state, dtRaw, stormOverrideTimer) {
    const events = {
      yearCompleted: false,
      completedYearMWh: 0,
      siteTargetHit: false,
      featherToggledOn: false,
      stormStarted: false,
      gearboxTripped: false,
      hitAirBlockage: false,
      hitOptimalLock: false
    };
    const site = SITES[state.siteIndex] ?? SITES[0];
    const prevFeathered = state.isFeathered;
    const prevStorm = state.isStorm;
    const prevFlow = state.flowState;
    if (state.screen !== "playing" || state.paused) {
      evaluateAerodynamics(state, site, Math.min(0.05, dtRaw));
      return events;
    }
    const dt = Math.min(0.1, dtRaw) * state.simSpeed;
    if (state.repairTimer > 0) {
      state.repairTimer = Math.max(0, state.repairTimer - dt);
      if (state.repairTimer === 0) {
        state.gearboxHealth = 100;
        state.gearboxStress = 0;
      }
    }
    const daysPerSecond = 365 / YEAR_DURATION_SECONDS;
    const prevDay = state.dayOfYear;
    state.dayOfYear += daysPerSecond * dt;
    const { season } = getSeasonFromDay(state.dayOfYear);
    state.season = season;
    const windInfo = computeWindAtDay(site, state.dayOfYear, stormOverrideTimer);
    state.windSpeed = windInfo.windSpeed;
    state.isStorm = windInfo.isStorm;
    state.forecastText = windInfo.forecastText;
    evaluateAerodynamics(state, site, dt);
    const simulatedHours = daysPerSecond * dt * 24;
    const deltaMWh = state.powerMW * simulatedHours;
    state.annualMWh += deltaMWh;
    state.totalMWh += deltaMWh;
    const sizeStressBias = (state.controls.diameterM - site.minDiameter) * 0.025;
    const safeThreshold = site.safeGaleLimit - sizeStressBias;
    if (!state.isFeathered && state.windSpeed > safeThreshold) {
      const excess = state.windSpeed - safeThreshold;
      const blockageMultiplier = state.flowState === "blocking" ? 1.45 : 1;
      const targetStress = Math.min(100, (25 + excess * 14) * blockageMultiplier);
      state.gearboxStress += (targetStress - state.gearboxStress) * Math.min(1, dt * 4);
      const damageRate = (2.8 + excess * 2.1) * blockageMultiplier;
      state.gearboxHealth = Math.max(0, state.gearboxHealth - damageRate * dt);
      if (state.gearboxHealth <= 0 && state.repairTimer <= 0) {
        state.repairTimer = 4.5;
        events.gearboxTripped = true;
      }
    } else {
      state.gearboxStress = Math.max(0, state.gearboxStress - 32 * dt);
      if (state.repairTimer <= 0 && state.gearboxHealth < 100) {
        state.gearboxHealth = Math.min(100, state.gearboxHealth + 1.8 * dt);
      }
    }
    if (!prevFeathered && state.isFeathered && state.windSpeed > state.controls.cutOutSpeed) {
      events.featherToggledOn = true;
    }
    if (!prevStorm && state.isStorm) {
      events.stormStarted = true;
    }
    if (prevFlow !== "blocking" && state.flowState === "blocking" && state.windSpeed >= 6.5) {
      events.hitAirBlockage = true;
    }
    if (prevFlow !== "optimal" && state.flowState === "optimal" && state.cp >= 0.52) {
      events.hitOptimalLock = true;
    }
    if (state.dayOfYear >= 365 && prevDay < 365) {
      events.yearCompleted = true;
      events.completedYearMWh = Math.round(state.annualMWh);
      events.siteTargetHit = state.annualMWh >= site.targetMWh;
      state.dayOfYear -= 365;
      state.yearNumber += 1;
      state.annualMWh = 0;
    }
    return events;
  }

  // src/scenes/WindScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var WindScene = class extends import_phaser.default.Scene {
    bgImage;
    stormVeil;
    flowGfx;
    turbineGfx;
    guideGfx;
    radiusLabel;
    guideLabel;
    flowStatusLabel;
    particles = [];
    activeSiteIndex = 0;
    simState;
    onSceneReady;
    // Computed responsive turbine anchor in screen pixels
    hubX = 480;
    hubY = 300;
    baseY = 540;
    rotorRadiusPx = 110;
    pulseTime = 0;
    constructor() {
      super({ key: "WindScene" });
    }
    setBindings(state, onReady) {
      this.simState = state;
      this.onSceneReady = onReady;
    }
    preload() {
      for (const site of SITES) {
        if (!this.textures.exists(site.bgKey)) {
          this.load.image(site.bgKey, site.bgPath);
        }
      }
    }
    create() {
      this.activeSiteIndex = this.simState?.siteIndex ?? 0;
      const site = SITES[this.activeSiteIndex] ?? SITES[0];
      this.bgImage = this.add.image(0, 0, site.bgKey).setOrigin(0.5, 0.5).setDepth(0);
      this.stormVeil = this.add.rectangle(0, 0, 100, 100, 728883, 0).setOrigin(0, 0).setDepth(1);
      this.flowGfx = this.add.graphics().setDepth(3);
      this.turbineGfx = this.add.graphics().setDepth(5);
      this.guideGfx = this.add.graphics().setDepth(7);
      this.radiusLabel = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        color: "#e0f9ff",
        backgroundColor: "rgba(10,26,44,0.72)",
        padding: { x: 6, y: 3 }
      }).setOrigin(0.5, 0.5).setDepth(8);
      this.guideLabel = this.add.text(0, 0, "", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#34e89e",
        backgroundColor: "rgba(8,24,40,0.82)",
        padding: { x: 8, y: 4 }
      }).setOrigin(0.5, 0.5).setDepth(9);
      this.flowStatusLabel = this.add.text(0, 0, "", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#ffffff",
        backgroundColor: "rgba(10,26,44,0.76)",
        padding: { x: 8, y: 3 }
      }).setOrigin(0.5, 0.5).setDepth(8);
      this.initParticles();
      this.layoutScene(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
      });
      this.onSceneReady?.();
    }
    initParticles() {
      const w = Math.max(360, this.scale.width);
      const h = Math.max(360, this.scale.height);
      this.particles = [];
      const count = 48;
      for (let i = 0; i < count; i++) {
        const yBand = h * (0.14 + i / count * 0.62);
        const x = Math.random() * w;
        this.particles.push({
          x,
          y: yBand,
          baseY: yBand,
          vx: 140,
          vy: 0,
          speedMult: 0.85 + Math.random() * 0.35,
          swirlPhase: Math.random() * Math.PI * 2,
          trail: []
        });
      }
    }
    layoutScene(width, height) {
      const w = Math.max(320, width);
      const h = Math.max(320, height);
      if (this.bgImage) {
        const texW = this.bgImage.width || 2048;
        const texH = this.bgImage.height || 1024;
        const scale = Math.max(w / texW, h / texH);
        this.bgImage.setPosition(w / 2, h / 2).setScale(scale);
      }
      if (this.stormVeil) {
        this.stormVeil.setPosition(0, 0).setSize(w, h);
      }
      const site = SITES[this.activeSiteIndex] ?? SITES[0];
      const isPortrait = h > w;
      this.hubX = isPortrait ? w * 0.5 : site.isOffshore ? w * 0.36 : w * 0.27;
      const topSafe = isPortrait ? 285 : h < 450 ? 64 : 155;
      const bottomSafe = isPortrait ? 225 : h < 450 ? 86 : 128;
      const usableH = Math.max(140, h - topSafe - bottomSafe);
      this.hubY = topSafe + usableH * (isPortrait ? 0.44 : 0.39);
      this.baseY = Math.min(h - bottomSafe - 6, this.hubY + usableH * 0.62);
      const count = this.particles.length;
      for (let i = 0; i < count; i++) {
        const frac = i / Math.max(1, count - 1);
        this.particles[i].baseY = topSafe * 0.72 + frac * (usableH * 1.02);
      }
    }
    syncSiteVisual(siteIndex) {
      if (this.activeSiteIndex === siteIndex) return;
      this.activeSiteIndex = siteIndex;
      const site = SITES[siteIndex] ?? SITES[0];
      if (this.bgImage && this.textures.exists(site.bgKey)) {
        this.bgImage.setTexture(site.bgKey);
        this.layoutScene(this.scale.width, this.scale.height);
      }
    }
    update(_time, deltaMs) {
      const state = this.simState;
      if (!state) return;
      const dt = Math.min(0.05, deltaMs / 1e3);
      this.pulseTime += dt;
      if (this.activeSiteIndex !== state.siteIndex) {
        this.syncSiteVisual(state.siteIndex);
      }
      const site = SITES[state.siteIndex] ?? SITES[0];
      const w = this.scale.width;
      const h = this.scale.height;
      const isPortrait = h > w;
      const maxRadiusPx = Math.min(
        isPortrait ? w * 0.27 : w * 0.16,
        (this.baseY - this.hubY) * 0.78,
        148
      );
      const minRadiusPx = maxRadiusPx * 0.42;
      const diaNorm = (state.controls.diameterM - 40) / 100;
      this.rotorRadiusPx = minRadiusPx + Math.max(0, Math.min(1, diaNorm)) * (maxRadiusPx - minRadiusPx);
      if (this.stormVeil) {
        const stormAlpha = state.isStorm ? 0.32 : Math.max(0, (state.windSpeed - 14) / 22) * 0.22;
        this.stormVeil.setFillStyle(597040, stormAlpha);
      }
      this.updateAndDrawStreamlines(state, dt, w);
      this.drawTurbine(state, site);
      this.drawGuides(state, site);
    }
    updateAndDrawStreamlines(state, dt, w) {
      const gfx = this.flowGfx;
      if (!gfx) return;
      gfx.clear();
      const r = this.rotorRadiusPx;
      const hx = this.hubX;
      const hy = this.hubY;
      const baseSpeedPx = 95 + state.windSpeed * 22;
      let lineColor = 5697752;
      if (state.flowState === "blocking") lineColor = 16281969;
      else if (state.flowState === "spilling") lineColor = 16498468;
      else if (state.flowState === "feathered") lineColor = 12248829;
      for (const p of this.particles) {
        const dx = p.x - hx;
        const dy = p.y - hy;
        const inDiskY = Math.abs(dy) < r * 1.15;
        let targetVx = baseSpeedPx * p.speedMult;
        let targetVy = (p.baseY - p.y) * 1.6;
        if (state.flowState === "blocking" && dx > -r * 1.6 && dx < r * 2.8 && inDiskY) {
          const signY = dy >= 0 ? 1 : -1;
          if (dx < r * 0.2) {
            targetVx *= 0.32;
            targetVy = signY * baseSpeedPx * 0.52;
          } else {
            targetVx *= 0.48;
            targetVy = Math.sin(this.pulseTime * 7 + p.swirlPhase + dx * 0.05) * 95 + signY * 32;
          }
        } else if (state.flowState === "optimal" && dx > -r * 0.6 && dx < r * 3.4 && inDiskY) {
          const signY = dy >= 0 ? 1 : -1;
          targetVx *= 0.66;
          targetVy = signY * Math.min(28, Math.abs(dy) / r * 24) + Math.sin(this.pulseTime * 3 + p.swirlPhase) * 8;
        } else if (state.flowState === "spilling" && dx > -r * 0.3 && dx < r * 2.4 && inDiskY) {
          targetVx *= 0.86;
          targetVy = Math.sin(this.pulseTime * 4 + p.swirlPhase) * 14;
        } else {
          targetVy += Math.sin(this.pulseTime * 2 + p.swirlPhase + p.x * 8e-3) * 10;
        }
        p.vx += (targetVx - p.vx) * Math.min(1, dt * 6);
        p.vy += (targetVy - p.vy) * Math.min(1, dt * 6);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 16) p.trail.shift();
        if (p.x > w + 40) {
          p.x = -25 - Math.random() * 40;
          p.y = p.baseY;
          p.trail = [];
        }
        if (p.trail.length >= 2) {
          const isAffected = dx > -r * 1.4 && dx < r * 4.5 && inDiskY;
          const strokeColor = isAffected ? lineColor : 998236;
          const alpha = isAffected ? 0.88 : 0.28;
          const width = isAffected ? 2.8 : 1.7;
          gfx.lineStyle(width, strokeColor, alpha);
          gfx.beginPath();
          gfx.moveTo(p.trail[0].x, p.trail[0].y);
          for (let j = 1; j < p.trail.length; j++) {
            gfx.lineTo(p.trail[j].x, p.trail[j].y);
          }
          gfx.strokePath();
          const angle = Math.atan2(p.vy, p.vx);
          const headLen = isAffected ? 8 : 6;
          gfx.lineStyle(width, strokeColor, Math.min(1, alpha + 0.14));
          gfx.beginPath();
          gfx.moveTo(p.x - Math.cos(angle - 0.5) * headLen, p.y - Math.sin(angle - 0.5) * headLen);
          gfx.lineTo(p.x, p.y);
          gfx.lineTo(p.x - Math.cos(angle + 0.5) * headLen, p.y - Math.sin(angle + 0.5) * headLen);
          gfx.strokePath();
        }
      }
    }
    drawTurbine(state, site) {
      const gfx = this.turbineGfx;
      if (!gfx) return;
      gfx.clear();
      const shakeAmp = state.gearboxStress > 25 ? (state.gearboxStress - 25) / 75 * 3.5 : 0;
      const sx = shakeAmp > 0 ? Math.sin(this.pulseTime * 55) * shakeAmp : 0;
      const sy = shakeAmp > 0 ? Math.cos(this.pulseTime * 48) * shakeAmp : 0;
      const hx = this.hubX + sx;
      const hy = this.hubY + sy;
      const by = this.baseY;
      const r = this.rotorRadiusPx;
      const segments = 48;
      const ringColor = state.flowState === "optimal" ? 3467422 : state.flowState === "blocking" ? 16281969 : state.flowState === "feathered" ? 3727605 : 16498468;
      gfx.lineStyle(1.8, ringColor, 0.42);
      for (let i = 0; i < segments; i += 2) {
        const a0 = i / segments * Math.PI * 2;
        const a1 = (i + 1) / segments * Math.PI * 2;
        gfx.beginPath();
        gfx.arc(hx, hy, r, a0, a1, false);
        gfx.strokePath();
      }
      if (site.isOffshore) {
        gfx.fillStyle(16096779, 1);
        gfx.fillRect(hx - 15, by - 26, 30, 36);
        gfx.fillStyle(1976635, 1);
        gfx.fillRect(hx - 15, by - 14, 30, 6);
        gfx.lineStyle(2.5, 14744063, 0.8);
        gfx.beginPath();
        gfx.moveTo(hx - 26, by + 10);
        gfx.lineTo(hx + 26, by + 10);
        gfx.strokePath();
      } else {
        gfx.fillStyle(6583435, 1);
        gfx.fillRoundedRect(hx - 22, by - 8, 44, 14, 4);
        gfx.fillStyle(9741240, 1);
        gfx.fillRect(hx - 18, by - 12, 36, 5);
      }
      const topHalfW = 7;
      const botHalfW = 14;
      gfx.fillStyle(14872053, 1);
      gfx.beginPath();
      gfx.moveTo(hx - topHalfW, hy);
      gfx.lineTo(hx + topHalfW, hy);
      gfx.lineTo(hx + botHalfW, by - 8);
      gfx.lineTo(hx - botHalfW, by - 8);
      gfx.closePath();
      gfx.fillPath();
      gfx.fillStyle(11979998, 1);
      gfx.beginPath();
      gfx.moveTo(hx + 2, hy);
      gfx.lineTo(hx + topHalfW, hy);
      gfx.lineTo(hx + botHalfW, by - 8);
      gfx.lineTo(hx + 5, by - 8);
      gfx.closePath();
      gfx.fillPath();
      gfx.lineStyle(1.5, 3362408, 0.7);
      gfx.strokePath();
      const nacelleHeat = Math.min(1, state.gearboxStress / 90);
      const nacelleColor = nacelleHeat > 0.35 ? 16557477 : 15857659;
      gfx.fillStyle(nacelleColor, 1);
      gfx.fillRoundedRect(hx - 10, hy - 11, 34, 22, 6);
      gfx.lineStyle(1.8, 3362408, 0.85);
      gfx.strokeRoundedRect(hx - 10, hy - 11, 34, 22, 6);
      if (state.gearboxStress > 25) {
        const pulse = 0.25 + 0.35 * Math.abs(Math.sin(this.pulseTime * 9));
        gfx.fillStyle(15680580, pulse);
        gfx.fillCircle(hx + 8, hy, 18);
      }
      const ledColor = state.repairTimer > 0 ? 15680580 : state.isFeathered ? 3727605 : state.gearboxStress > 30 ? 16096779 : 3467422;
      gfx.fillStyle(ledColor, 1);
      gfx.fillCircle(hx + 16, hy - 14, 3.5);
      const pitchRad = import_phaser.default.Math.DegToRad(state.effectivePitchDeg);
      const chordFactor = Math.max(0.24, Math.cos(pitchRad * 0.88));
      const maxChord = Math.max(9, r * 0.145) * chordFactor;
      for (let b = 0; b < 3; b++) {
        const angle = state.rotorAngleRad + b * Math.PI * 2 / 3;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const perpX = -sinA;
        const perpY = cosA;
        const rootX = hx + cosA * 10;
        const rootY = hy + sinA * 10;
        const midX = hx + cosA * (r * 0.34);
        const midY = hy + sinA * (r * 0.34);
        const tipX = hx + cosA * r;
        const tipY = hy + sinA * r;
        const p1x = rootX + perpX * (maxChord * 0.45);
        const p1y = rootY + perpY * (maxChord * 0.45);
        const p2x = midX + perpX * maxChord;
        const p2y = midY + perpY * maxChord;
        const p3x = tipX + perpX * (maxChord * 0.16);
        const p3y = tipY + perpY * (maxChord * 0.16);
        const p4x = tipX - perpX * (maxChord * 0.12);
        const p4y = tipY - perpY * (maxChord * 0.12);
        const p5x = midX - perpX * (maxChord * 0.32);
        const p5y = midY - perpY * (maxChord * 0.32);
        const p6x = rootX - perpX * (maxChord * 0.32);
        const p6y = rootY - perpY * (maxChord * 0.32);
        gfx.fillStyle(16777215, 1);
        gfx.beginPath();
        gfx.moveTo(p1x, p1y);
        gfx.lineTo(p2x, p2y);
        gfx.lineTo(p3x, p3y);
        gfx.lineTo(p4x, p4y);
        gfx.lineTo(p5x, p5y);
        gfx.lineTo(p6x, p6y);
        gfx.closePath();
        gfx.fillPath();
        const stripeStart = r * 0.84;
        const sx1 = hx + cosA * stripeStart + perpX * (maxChord * 0.35);
        const sy1 = hy + sinA * stripeStart + perpY * (maxChord * 0.35);
        const sx2 = hx + cosA * stripeStart - perpX * (maxChord * 0.18);
        const sy2 = hy + sinA * stripeStart - perpY * (maxChord * 0.18);
        gfx.fillStyle(state.isFeathered ? 3727605 : 16007006, 0.92);
        gfx.beginPath();
        gfx.moveTo(sx1, sy1);
        gfx.lineTo(p3x, p3y);
        gfx.lineTo(p4x, p4y);
        gfx.lineTo(sx2, sy2);
        gfx.closePath();
        gfx.fillPath();
        gfx.lineStyle(1.4, 2374483, 0.78);
        gfx.beginPath();
        gfx.moveTo(p1x, p1y);
        gfx.lineTo(p2x, p2y);
        gfx.lineTo(p3x, p3y);
        gfx.lineTo(p4x, p4y);
        gfx.lineTo(p5x, p5y);
        gfx.lineTo(p6x, p6y);
        gfx.closePath();
        gfx.strokePath();
      }
      gfx.fillStyle(16317180, 1);
      gfx.fillCircle(hx, hy, 11);
      gfx.lineStyle(2, 1981023, 0.9);
      gfx.strokeCircle(hx, hy, 11);
      gfx.fillStyle(3727605, 0.9);
      gfx.fillCircle(hx, hy, 4);
      if (this.radiusLabel) {
        const radiusM = Math.round(state.controls.diameterM / 2);
        this.radiusLabel.setText(`D = ${state.controls.diameterM}m (R = ${radiusM}m)`).setPosition(hx, hy + r + 16).setVisible(state.screen === "playing");
      }
      if (this.flowStatusLabel) {
        let labelText = "";
        let labelColor = "#34e89e";
        if (state.repairTimer > 0) {
          labelText = `GEARBOX REPAIRING (${Math.ceil(state.repairTimer)}s)`;
          labelColor = "#f87171";
        } else if (state.isFeathered) {
          labelText = "FEATHERED \xB7 ZERO DRAG";
          labelColor = "#38e0f5";
        } else if (state.flowState === "blocking") {
          labelText = "AIR BLOCKED! (BETZ DROP)";
          labelColor = "#fca5a5";
        } else if (state.flowState === "optimal") {
          labelText = `OPTIMAL FLOW \xB7 ${(state.cp * 100).toFixed(1)}% Cp`;
          labelColor = "#34e89e";
        } else {
          labelText = "SPILLING WIND \xB7 LOWER PITCH";
          labelColor = "#fde68a";
        }
        this.flowStatusLabel.setText(labelText).setColor(labelColor).setPosition(hx, hy - r - 18).setVisible(state.screen === "playing");
      }
    }
    drawGuides(state, site) {
      const gfx = this.guideGfx;
      if (!gfx) return;
      gfx.clear();
      if (!site.showPitchGuides || state.screen !== "playing" || state.isFeathered) {
        this.guideLabel?.setVisible(false);
        return;
      }
      const arcX = this.hubX - this.rotorRadiusPx - 26;
      const arcY = this.hubY;
      const diff = state.controls.pitchDeg - state.optimalPitchDeg;
      const isOptimal = Math.abs(diff) <= 3;
      const pulse = 0.65 + 0.35 * Math.sin(this.pulseTime * 6);
      if (arcX > 46) {
        const color = isOptimal ? 3467422 : 3727605;
        gfx.lineStyle(3.2, color, pulse);
        if (isOptimal) {
          gfx.strokeCircle(arcX, arcY, 16);
          gfx.beginPath();
          gfx.moveTo(arcX - 7, arcY);
          gfx.lineTo(arcX - 2, arcY + 6);
          gfx.lineTo(arcX + 8, arcY - 6);
          gfx.strokePath();
        } else {
          const dir = diff > 0 ? -1 : 1;
          for (let k = 0; k < 2; k++) {
            const offset = (k - 0.5) * 10 * dir + Math.sin(this.pulseTime * 7) * 3 * dir;
            const cx = arcX + offset;
            gfx.beginPath();
            gfx.moveTo(cx - 7 * dir, arcY - 9);
            gfx.lineTo(cx + 3 * dir, arcY);
            gfx.lineTo(cx - 7 * dir, arcY + 9);
            gfx.strokePath();
          }
        }
        if (this.guideLabel) {
          const text = isOptimal ? `OPTIMAL ${state.optimalPitchDeg}\xB0` : diff > 0 ? `PITCH \u2212 (${state.optimalPitchDeg}\xB0)` : `PITCH + (${state.optimalPitchDeg}\xB0)`;
          this.guideLabel.setText(text).setColor(isOptimal ? "#34e89e" : "#38e0f5").setPosition(arcX, arcY + 30).setVisible(true);
        }
      } else {
        this.guideLabel?.setVisible(false);
      }
    }
  };

  // src/storage.ts
  var SAVE_KEY = "windblade_save_v1";
  var VALID_CONCEPTS = /* @__PURE__ */ new Set([
    "welcome_betz",
    "air_blockage",
    "r2_v3_scaling",
    "storm_feathering"
  ]);
  async function hydrateSave() {
    const raw = await loadState(SAVE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_SAVE);
    }
    const unlockedSites = Array.isArray(raw.unlockedSites) ? Array.from(
      new Set(
        raw.unlockedSites.filter(
          (id) => typeof id === "number" && Number.isInteger(id) && id >= 0 && id < SITES.length
        )
      )
    ) : [0];
    if (!unlockedSites.includes(0)) unlockedSites.unshift(0);
    const bestMWhBySite = {};
    if (raw.bestMWhBySite && typeof raw.bestMWhBySite === "object") {
      for (const [k, v] of Object.entries(raw.bestMWhBySite)) {
        const idx = Number(k);
        if (Number.isInteger(idx) && idx >= 0 && idx < SITES.length && typeof v === "number" && Number.isFinite(v) && v >= 0) {
          bestMWhBySite[idx] = Math.round(v);
        }
      }
    }
    const seenConcepts = Array.isArray(raw.seenConcepts) ? raw.seenConcepts.filter((c) => typeof c === "string" && VALID_CONCEPTS.has(c)) : [];
    return {
      schemaVersion: 1,
      unlockedSites,
      bestMWhBySite,
      seenConcepts,
      tutorialCompleted: Boolean(raw.tutorialCompleted)
    };
  }
  async function persistSave(data) {
    await saveState(SAVE_KEY, data);
  }
  function attachAutoSave(getSave) {
    return registerAutoSave(() => ({ [SAVE_KEY]: getSave() }), { intervalMs: 12e3 });
  }

  // src/ui.ts
  var GameUI = class {
    actions;
    modalOpen = false;
    lastTutorialStep = -2;
    lastSiteIndex = -1;
    // Cached DOM references
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    uiLayer = document.getElementById("ui-layer");
    modalBackdrop = document.getElementById("modal-backdrop");
    modalContent = document.getElementById("modal-content");
    hudWind = document.getElementById("hud-wind");
    hudWindTag = document.getElementById("hud-wind-tag");
    hudPower = document.getElementById("hud-power");
    hudRpm = document.getElementById("hud-rpm");
    hudCp = document.getElementById("hud-cp");
    meterCp = document.getElementById("meter-cp");
    hudMwh = document.getElementById("hud-mwh");
    hudYearDay = document.getElementById("hud-year-day");
    meterMwh = document.getElementById("meter-mwh");
    hudHealth = document.getElementById("hud-health");
    hudStressTag = document.getElementById("hud-stress-tag");
    meterHealth = document.getElementById("meter-health");
    bannerSiteName = document.getElementById("banner-site-name");
    bannerForecast = document.getElementById("banner-forecast");
    bannerFlowBadge = document.getElementById("banner-flow-badge");
    tutorialBar = document.getElementById("tutorial-bar");
    tutStepTag = document.getElementById("tut-step-tag");
    tutStepText = document.getElementById("tut-step-text");
    btnTutNext = document.getElementById("btn-tut-next");
    sliderPitch = document.getElementById("slider-pitch");
    valPitch = document.getElementById("val-pitch");
    optPitchHint = document.getElementById("opt-pitch-hint");
    sliderDiameter = document.getElementById("slider-diameter");
    valDiameter = document.getElementById("val-diameter");
    hintArea = document.getElementById("hint-area");
    sliderCutout = document.getElementById("slider-cutout");
    valCutout = document.getElementById("val-cutout");
    hintCutout = document.getElementById("hint-cutout");
    btnFeather = document.getElementById("btn-feather");
    btnSpeed = document.getElementById("btn-speed");
    btnPause = document.getElementById("btn-pause");
    btnSites = document.getElementById("btn-sites");
    btnGuide = document.getElementById("btn-guide");
    btnMute = document.getElementById("btn-mute");
    constructor(actions) {
      this.actions = actions;
      this.bindEvents();
    }
    setReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "Start Engineering Lab";
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.actions.onStart();
      });
      this.sliderPitch.addEventListener("input", () => {
        this.actions.onControlChange({ pitchDeg: Number(this.sliderPitch.value) });
      });
      document.getElementById("pitch-minus").addEventListener("click", () => {
        this.actions.onClickSfx();
        this.actions.onControlChange({ pitchDeg: Math.max(0, Number(this.sliderPitch.value) - 2) });
      });
      document.getElementById("pitch-plus").addEventListener("click", () => {
        this.actions.onClickSfx();
        this.actions.onControlChange({ pitchDeg: Math.min(90, Number(this.sliderPitch.value) + 2) });
      });
      this.sliderDiameter.addEventListener("input", () => {
        this.actions.onControlChange({ diameterM: Number(this.sliderDiameter.value) });
      });
      document.getElementById("dia-minus").addEventListener("click", () => {
        this.actions.onClickSfx();
        const min = Number(this.sliderDiameter.min);
        this.actions.onControlChange({ diameterM: Math.max(min, Number(this.sliderDiameter.value) - 4) });
      });
      document.getElementById("dia-plus").addEventListener("click", () => {
        this.actions.onClickSfx();
        const max = Number(this.sliderDiameter.max);
        this.actions.onControlChange({ diameterM: Math.min(max, Number(this.sliderDiameter.value) + 4) });
      });
      this.sliderCutout.addEventListener("input", () => {
        this.actions.onControlChange({ cutOutSpeed: Number(this.sliderCutout.value) });
      });
      document.getElementById("cut-minus").addEventListener("click", () => {
        this.actions.onClickSfx();
        this.actions.onControlChange({ cutOutSpeed: Math.max(14, Number(this.sliderCutout.value) - 1) });
      });
      document.getElementById("cut-plus").addEventListener("click", () => {
        this.actions.onClickSfx();
        this.actions.onControlChange({ cutOutSpeed: Math.min(30, Number(this.sliderCutout.value) + 1) });
      });
      this.btnFeather.addEventListener("click", () => {
        this.actions.onClickSfx();
        const active = this.btnFeather.classList.contains("active");
        this.actions.onControlChange({ manualFeather: !active });
      });
      this.btnSpeed.addEventListener("click", () => {
        this.actions.onClickSfx();
        this.actions.onToggleSpeed();
      });
      this.btnPause.addEventListener("click", () => {
        this.actions.onClickSfx();
        this.actions.onTogglePause();
      });
      this.btnMute.addEventListener("click", () => {
        this.actions.onToggleMute();
      });
      this.btnTutNext.addEventListener("click", () => {
        this.actions.onClickSfx();
        this.actions.onSkipTutorial();
      });
    }
    bindModalButtons(getState, getSave) {
      this.btnSites.addEventListener("click", () => {
        this.actions.onClickSfx();
        this.showSitesModal(getState(), getSave());
      });
      this.btnGuide.addEventListener("click", () => {
        this.actions.onClickSfx();
        this.showGuideModal();
      });
    }
    showGameplay() {
      this.titleOverlay.classList.add("hidden");
      this.uiLayer.classList.remove("hidden");
    }
    isModalOpen() {
      return this.modalOpen;
    }
    closeModal() {
      this.modalOpen = false;
      this.modalBackdrop.classList.add("hidden");
      this.modalContent.innerHTML = "";
      this.actions.onModalClosed();
    }
    showConceptModal(conceptId) {
      const info = CONCEPTS[conceptId];
      if (!info) return;
      this.modalOpen = true;
      this.modalBackdrop.classList.remove("hidden");
      this.modalContent.innerHTML = `
      <div class="modal-head">
        <img class="modal-portrait" src="assets/sprites/engineer_portrait.png" alt="Engineer Maya" />
        <div>
          <div class="modal-eyebrow">${info.eyebrow}</div>
          <h2 class="modal-title">${info.title}</h2>
        </div>
      </div>
      <div class="modal-body">
        ${info.paragraphs.map((p) => `<p>${p}</p>`).join("")}
        <div class="formula-box">${info.formula}</div>
        <p style="color:#6ee7b7; font-weight:700;">Engineer Tip: ${info.tip}</p>
      </div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="btn-primary">Got It!</button>
      </div>
    `;
      document.getElementById("modal-ok-btn").addEventListener("click", () => {
        this.actions.onClickSfx();
        this.closeModal();
      });
    }
    showGuideModal() {
      this.modalOpen = true;
      this.modalBackdrop.classList.remove("hidden");
      const itemsHtml = GLOSSARY_ENTRIES.map(
        (g) => `<div class="glossary-item"><strong>${g.term}</strong><span>${g.plain}</span></div>`
      ).join("");
      this.modalContent.innerHTML = `
      <div class="modal-head">
        <img class="modal-portrait" src="assets/sprites/engineer_portrait.png" alt="Engineer Maya" />
        <div>
          <div class="modal-eyebrow">K\u201312 Engineering Reference</div>
          <h2 class="modal-title">Windblade Field Guide</h2>
        </div>
      </div>
      <div class="modal-body">${itemsHtml}</div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="btn-primary">Back to Lab</button>
      </div>
    `;
      document.getElementById("modal-ok-btn").addEventListener("click", () => {
        this.actions.onClickSfx();
        this.closeModal();
      });
    }
    showSitesModal(state, save) {
      this.modalOpen = true;
      this.modalBackdrop.classList.remove("hidden");
      const rows = SITES.map((s) => {
        const unlocked = save.unlockedSites.includes(s.id);
        const isCurrent = state.siteIndex === s.id;
        const best = save.bestMWhBySite[s.id] ?? 0;
        return `
        <div class="site-option ${isCurrent ? "current" : ""} ${unlocked ? "" : "locked"}">
          <div>
            <strong style="color:#fff; font-size:15px;">${s.name}</strong>
            <div style="font-size:12px; color:#9cc2d9; margin-top:2px;">${s.subtitle}</div>
            <div style="font-size:12px; color:#6ee7b7; margin-top:4px;">
              Target: ${s.targetMWh.toLocaleString()} MWh/yr \xB7 Max Rotor: ${s.maxDiameter}m
              ${best > 0 ? ` \xB7 Best: ${best.toLocaleString()} MWh` : ""}
            </div>
          </div>
          <div>
            ${unlocked ? `<button class="btn-secondary site-pick-btn" data-site="${s.id}">${isCurrent ? "Active" : "Deploy"}</button>` : `<span class="status-badge badge-spilling">Locked</span>`}
          </div>
        </div>
      `;
      }).join("");
      this.modalContent.innerHTML = `
      <div class="modal-head">
        <div>
          <div class="modal-eyebrow">Coastal &amp; Offshore Wind Map</div>
          <h2 class="modal-title">Select Turbine Site</h2>
        </div>
      </div>
      <div class="modal-body">
        <p>Hit each site's Annual MWh target to unlock stronger coastal winds and larger rotor engineering tiers!</p>
        <div class="site-grid">${rows}</div>
      </div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="btn-secondary">Close</button>
      </div>
    `;
      this.modalContent.querySelectorAll(".site-pick-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.site);
          this.actions.onClickSfx();
          this.closeModal();
          this.actions.onSelectSite(idx);
        });
      });
      document.getElementById("modal-ok-btn").addEventListener("click", () => {
        this.actions.onClickSfx();
        this.closeModal();
      });
    }
    showYearSummaryModal(siteIndex, achievedMWh, targetHit, newlyUnlockedSiteIndex) {
      const site = SITES[siteIndex] ?? SITES[0];
      const homesPowered = Math.max(1, Math.round(achievedMWh / 10));
      this.modalOpen = true;
      this.modalBackdrop.classList.remove("hidden");
      const unlockSite = newlyUnlockedSiteIndex !== null ? SITES[newlyUnlockedSiteIndex] : null;
      this.modalContent.innerHTML = `
      <div class="modal-head">
        <img class="modal-portrait" src="assets/sprites/engineer_portrait.png" alt="Engineer Maya" />
        <div>
          <div class="modal-eyebrow">${targetHit ? "Annual Target Achieved!" : "Annual Production Report"}</div>
          <h2 class="modal-title">${unlockSite ? `Unlocked: ${unlockSite.name}!` : `${achievedMWh.toLocaleString()} MWh Generated`}</h2>
        </div>
      </div>
      <div class="modal-body">
        <p>Your turbine at <strong>${site.name}</strong> delivered <strong>${achievedMWh.toLocaleString()} MWh</strong> this year\u2014enough clean electricity to power roughly <strong>${homesPowered.toLocaleString()} homes</strong> for a full year!</p>
        <div class="formula-box">
          Target: ${site.targetMWh.toLocaleString()} MWh \xB7 Your Output: ${achievedMWh.toLocaleString()} MWh
        </div>
        <p>${unlockSite ? `${unlockSite.engineeringNote}` : targetHit ? "Outstanding engineering! Keep refining pitch and cut-out speeds for an even higher annual record." : "Try widening your Rotor Diameter (R\xB2) and tuning Blade Pitch closer to the 59.3% Betz Limit to clear the annual target!"}</p>
      </div>
      <div class="modal-actions">
        ${unlockSite ? `<button id="modal-next-site" class="btn-primary">Deploy to ${unlockSite.name.split(":")[1]?.trim() || "Next Site"}</button>` : ""}
        <button id="modal-ok-btn" class="${unlockSite ? "btn-secondary" : "btn-primary"}">Continue Next Year</button>
      </div>
    `;
      const nextBtn = document.getElementById("modal-next-site");
      if (nextBtn && unlockSite) {
        nextBtn.addEventListener("click", () => {
          this.actions.onClickSfx();
          this.closeModal();
          this.actions.onSelectSite(unlockSite.id);
        });
      }
      document.getElementById("modal-ok-btn").addEventListener("click", () => {
        this.actions.onClickSfx();
        this.closeModal();
      });
    }
    showGearboxTripModal() {
      this.modalOpen = true;
      this.modalBackdrop.classList.remove("hidden");
      this.modalContent.innerHTML = `
      <div class="modal-head">
        <img class="modal-portrait" src="assets/sprites/engineer_portrait.png" alt="Engineer Maya" />
        <div>
          <div class="modal-eyebrow" style="color:#f87171;">Safety Trip \xB7 Gearbox Overloaded</div>
          <h2 class="modal-title">Gale Force Overheated the Gearbox!</h2>
        </div>
      </div>
      <div class="modal-body">
        <p>High storm winds pushed too much torque through the unfeathered blades, forcing an automatic emergency shutdown while crews cool and reset the gearbox.</p>
        <div class="formula-box">Fix: Lower your Storm Cut-Out Speed so blades auto-feather before peak gales arrive!</div>
      </div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="btn-primary">Repair &amp; Resume</button>
      </div>
    `;
      document.getElementById("modal-ok-btn").addEventListener("click", () => {
        this.actions.onClickSfx();
        this.closeModal();
      });
    }
    sync(state, isMuted) {
      const site = SITES[state.siteIndex] ?? SITES[0];
      if (this.lastSiteIndex !== state.siteIndex) {
        this.lastSiteIndex = state.siteIndex;
        this.sliderDiameter.min = String(site.minDiameter);
        this.sliderDiameter.max = String(site.maxDiameter);
        this.bannerSiteName.textContent = site.name;
      }
      this.hudWind.textContent = `${state.windSpeed.toFixed(1)} m/s`;
      this.hudWindTag.textContent = state.isStorm ? "GALE!" : state.windSpeed > 13 ? "Strong" : "Breeze";
      this.hudWindTag.style.color = state.isStorm ? "#f87171" : "#38e0f5";
      this.hudPower.textContent = `${state.powerMW.toFixed(2)} MW`;
      this.hudRpm.textContent = `${state.rpm.toFixed(1)} RPM`;
      const cpPct = state.cp * 100;
      this.hudCp.textContent = `${cpPct.toFixed(1)}%`;
      this.meterCp.style.width = `${Math.min(100, cpPct)}%`;
      this.meterCp.style.background = state.flowState === "blocking" ? "#f87171" : state.flowState === "optimal" ? "linear-gradient(90deg, #38e0f5, #34e89e)" : "#fbbf24";
      const { season, dayInSeason } = getSeasonFromDay(state.dayOfYear);
      this.hudYearDay.textContent = `${season} \xB7 D${dayInSeason}`;
      this.hudMwh.textContent = `${Math.round(state.annualMWh).toLocaleString()} / ${site.targetMWh.toLocaleString()} MWh`;
      const mwhPct = Math.min(100, state.annualMWh / site.targetMWh * 100);
      this.meterMwh.style.width = `${mwhPct}%`;
      const hp = Math.round(state.gearboxHealth);
      this.hudHealth.textContent = `${hp}%`;
      this.meterHealth.style.width = `${hp}%`;
      this.meterHealth.style.background = hp > 60 ? "#34e89e" : hp > 30 ? "#fbbf24" : "#f87171";
      this.hudStressTag.textContent = state.repairTimer > 0 ? "Repairing" : state.gearboxStress > 40 ? "HIGH STRESS" : state.isFeathered ? "Protected" : "Safe";
      this.hudStressTag.style.color = state.gearboxStress > 40 || state.repairTimer > 0 ? "#f87171" : "#34e89e";
      this.bannerForecast.textContent = `Forecast: ${state.forecastText}`;
      this.bannerFlowBadge.className = "status-badge";
      if (state.isStorm && !state.isFeathered) {
        this.bannerFlowBadge.classList.add("badge-storm");
        this.bannerFlowBadge.textContent = "GALE \xB7 FEATHER NOW!";
      } else if (state.flowState === "feathered") {
        this.bannerFlowBadge.classList.add("badge-feathered");
        this.bannerFlowBadge.textContent = "Feathered Safe";
      } else if (state.flowState === "blocking") {
        this.bannerFlowBadge.classList.add("badge-blocking");
        this.bannerFlowBadge.textContent = "Blocking Wind (Betz Drop)";
      } else if (state.flowState === "optimal") {
        this.bannerFlowBadge.classList.add("badge-optimal");
        this.bannerFlowBadge.textContent = "Optimal Betz Flow";
      } else {
        this.bannerFlowBadge.classList.add("badge-spilling");
        this.bannerFlowBadge.textContent = "Spilling Wind";
      }
      this.sliderPitch.value = String(Math.round(state.controls.pitchDeg));
      this.valPitch.textContent = state.isFeathered ? `88\xB0 (Feathered)` : `${Math.round(state.controls.pitchDeg)}\xB0`;
      this.optPitchHint.textContent = site.showPitchGuides ? `Optimal: ~${state.optimalPitchDeg}\xB0` : "";
      this.sliderDiameter.value = String(Math.round(state.controls.diameterM));
      this.valDiameter.textContent = `${Math.round(state.controls.diameterM)} m`;
      this.hintArea.textContent = `Swept Area: ${Math.round(state.sweptAreaM2).toLocaleString()} m\xB2 (\u03C0R\xB2)`;
      this.sliderCutout.value = String(Math.round(state.controls.cutOutSpeed));
      this.valCutout.textContent = `${Math.round(state.controls.cutOutSpeed)} m/s`;
      this.hintCutout.textContent = `Auto-feathers > ${Math.round(state.controls.cutOutSpeed)} m/s`;
      this.btnFeather.classList.toggle("active", state.controls.manualFeather);
      this.btnFeather.textContent = state.controls.manualFeather ? "Unfeather" : "Feather";
      this.btnSpeed.textContent = `${state.simSpeed}\xD7`;
      this.btnSpeed.classList.toggle("active", state.simSpeed === 2);
      this.btnPause.textContent = state.paused ? "Resume" : "Pause";
      this.btnPause.classList.toggle("active", state.paused);
      this.btnMute.textContent = isMuted ? "Muted" : "Sound";
      if (this.lastTutorialStep !== state.tutorialStep) {
        this.lastTutorialStep = state.tutorialStep;
        document.querySelectorAll(".control-card").forEach((el) => el.classList.remove("highlight-guide"));
        if (state.tutorialStep >= 0 && state.tutorialStep < TUTORIAL_STEPS.length) {
          const def = TUTORIAL_STEPS[state.tutorialStep];
          this.tutorialBar.classList.remove("hidden");
          this.tutStepTag.textContent = def.tag;
          this.tutStepText.textContent = def.text;
          this.btnTutNext.textContent = state.tutorialStep === TUTORIAL_STEPS.length - 1 ? "Got It" : "Skip";
          if (def.highlightCard) {
            document.getElementById(def.highlightCard)?.classList.add("highlight-guide");
          }
        } else {
          this.tutorialBar.classList.add("hidden");
        }
      }
    }
  };

  // src/main.ts
  var WindbladeApp = class {
    simState;
    saveData = structuredClone(DEFAULT_SAVE);
    audio = new WindAudio();
    ui;
    scene;
    game;
    stormOverrideTimer = 0;
    lastFrameMs = 0;
    wasPausedBeforeModal = false;
    rafId = 0;
    unsubAutoSave;
    constructor() {
      this.simState = createInitialSimState(0, false);
      this.scene = new WindScene();
      this.ui = new GameUI({
        onStart: () => this.startGame(),
        onControlChange: (partial) => this.applyControlChange(partial),
        onToggleSpeed: () => {
          this.simState.simSpeed = this.simState.simSpeed === 1 ? 2 : 1;
        },
        onTogglePause: () => {
          this.simState.paused = !this.simState.paused;
        },
        onToggleMute: () => {
          this.audio.toggleMute();
        },
        onSelectSite: (idx) => this.switchSite(idx),
        onSkipTutorial: () => this.completeTutorial(),
        onModalClosed: () => {
          this.simState.paused = this.wasPausedBeforeModal;
        },
        onClickSfx: () => this.audio.playSfx("click", 0.65)
      });
      this.ui.bindModalButtons(
        () => this.simState,
        () => this.saveData
      );
      this.bindKeyboard();
      this.registerWindowHandle();
      void this.boot();
    }
    async boot() {
      try {
        await document.fonts.ready;
      } catch {
      }
      this.saveData = await hydrateSave();
      this.simState = createInitialSimState(0, this.saveData.tutorialCompleted);
      void this.audio.preload();
      this.scene.setBindings(this.simState, () => {
        this.ui.setReady();
      });
      this.game = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#0d2238",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.scene]
      });
      const canvas = this.game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
      this.lastFrameMs = performance.now();
      const tick = (nowMs) => {
        const dt = Math.min(0.05, Math.max(1e-3, (nowMs - this.lastFrameMs) / 1e3));
        this.lastFrameMs = nowMs;
        this.advance(dt);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    startGame() {
      if (this.simState.screen === "playing") return;
      this.audio.unlockAndStart();
      this.audio.playSfx("click", 0.8);
      this.simState.screen = "playing";
      this.simState.paused = false;
      this.ui.showGameplay();
      if (!this.unsubAutoSave) {
        this.unsubAutoSave = attachAutoSave(() => this.saveData);
      }
      if (!this.saveData.seenConcepts.includes("welcome_betz")) {
        this.triggerConceptPopup("welcome_betz");
      }
      this.syncWindowHandle();
    }
    applyControlChange(partial) {
      const site = SITES[this.simState.siteIndex] ?? SITES[0];
      if (partial.pitchDeg !== void 0) {
        this.simState.controls.pitchDeg = Math.max(0, Math.min(90, partial.pitchDeg));
      }
      if (partial.diameterM !== void 0) {
        this.simState.controls.diameterM = Math.max(
          site.minDiameter,
          Math.min(site.maxDiameter, partial.diameterM)
        );
      }
      if (partial.cutOutSpeed !== void 0) {
        this.simState.controls.cutOutSpeed = Math.max(14, Math.min(30, partial.cutOutSpeed));
      }
      if (partial.manualFeather !== void 0) {
        this.simState.controls.manualFeather = partial.manualFeather;
        if (partial.manualFeather) {
          this.audio.playSfx("feather", 0.75);
        }
      }
      evaluateAerodynamics(this.simState, site, 0);
      this.checkTutorialProgress(partial);
      this.syncWindowHandle();
    }
    checkTutorialProgress(partial) {
      if (this.simState.tutorialStep < 0) return;
      if (this.simState.tutorialStep === 0) {
        if (this.simState.cp >= 0.5 && !this.simState.isFeathered) {
          this.audio.playSfx("optimal", 0.8);
          this.simState.tutorialStep = 1;
          this.triggerConceptPopup("r2_v3_scaling");
        }
      } else if (this.simState.tutorialStep === 1) {
        if (this.simState.controls.diameterM >= 72) {
          this.audio.playSfx("optimal", 0.8);
          this.simState.tutorialStep = 2;
        }
      } else if (this.simState.tutorialStep === 2) {
        if (partial.cutOutSpeed !== void 0 || partial.manualFeather !== void 0) {
          this.audio.playSfx("optimal", 0.8);
          this.simState.tutorialStep = 3;
          this.saveData.tutorialCompleted = true;
          void persistSave(this.saveData);
        }
      }
    }
    completeTutorial() {
      this.simState.tutorialStep = -1;
      this.saveData.tutorialCompleted = true;
      void persistSave(this.saveData);
    }
    triggerConceptPopup(id) {
      if (this.saveData.seenConcepts.includes(id)) return;
      if (this.ui.isModalOpen()) return;
      this.saveData.seenConcepts.push(id);
      void persistSave(this.saveData);
      this.wasPausedBeforeModal = this.simState.paused;
      this.simState.paused = true;
      this.ui.showConceptModal(id);
    }
    switchSite(siteIndex) {
      if (siteIndex < 0 || siteIndex >= SITES.length) return;
      if (!this.saveData.unlockedSites.includes(siteIndex)) return;
      const prevScreen = this.simState.screen;
      const prevTotal = this.simState.totalMWh;
      this.simState = createInitialSimState(siteIndex, this.saveData.tutorialCompleted);
      this.simState.screen = prevScreen;
      this.simState.totalMWh = prevTotal;
      this.scene.setBindings(this.simState, () => {
      });
      this.scene.syncSiteVisual(siteIndex);
      this.syncWindowHandle();
    }
    advance(dt) {
      if (this.stormOverrideTimer > 0) {
        this.stormOverrideTimer = Math.max(0, this.stormOverrideTimer - dt);
      }
      const events = stepSimulation(this.simState, dt, this.stormOverrideTimer);
      if (this.simState.screen === "playing") {
        if (events.hitOptimalLock) {
          this.audio.playSfx("optimal", 0.6);
          this.checkTutorialProgress({});
        }
        if (events.hitAirBlockage) {
          this.triggerConceptPopup("air_blockage");
        }
        if (events.stormStarted) {
          this.audio.playSfx("storm", 0.75);
        }
        if (events.featherToggledOn) {
          this.audio.playSfx("feather", 0.85);
          this.triggerConceptPopup("storm_feathering");
        }
        if (events.gearboxTripped) {
          this.audio.playSfx("alarm", 0.9);
          if (!this.ui.isModalOpen()) {
            this.wasPausedBeforeModal = this.simState.paused;
            this.simState.paused = true;
            this.ui.showGearboxTripModal();
          }
        }
        if (events.yearCompleted) {
          this.handleYearCompleted(events.completedYearMWh, events.siteTargetHit);
        }
      }
      this.audio.updateAmbience(
        this.simState.windSpeed,
        this.simState.rpm,
        this.simState.rotorAngleRad,
        this.simState.screen === "playing" && !this.simState.paused
      );
      this.ui.sync(this.simState, this.audio.isMuted());
      this.syncWindowHandle();
    }
    handleYearCompleted(achievedMWh, targetHit) {
      const idx = this.simState.siteIndex;
      const prevBest = this.saveData.bestMWhBySite[idx] ?? 0;
      if (achievedMWh > prevBest) {
        this.saveData.bestMWhBySite[idx] = achievedMWh;
      }
      let newlyUnlocked = null;
      if (targetHit && idx + 1 < SITES.length && !this.saveData.unlockedSites.includes(idx + 1)) {
        this.saveData.unlockedSites.push(idx + 1);
        newlyUnlocked = idx + 1;
        this.audio.playSfx("unlock", 0.9);
      } else if (targetHit) {
        this.audio.playSfx("optimal", 0.9);
      }
      void persistSave(this.saveData);
      if (!this.ui.isModalOpen()) {
        this.wasPausedBeforeModal = this.simState.paused;
        this.simState.paused = true;
        this.ui.showYearSummaryModal(idx, achievedMWh, targetHit, newlyUnlocked);
      }
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (this.simState.screen !== "playing") {
          if (e.code === "Enter" || e.code === "Space") {
            this.startGame();
          }
          return;
        }
        if (this.ui.isModalOpen()) {
          if (e.code === "Escape" || e.code === "Enter") {
            this.ui.closeModal();
          }
          return;
        }
        if (e.code === "ArrowLeft" || e.code === "KeyA") {
          this.applyControlChange({ pitchDeg: this.simState.controls.pitchDeg - 2 });
        } else if (e.code === "ArrowRight" || e.code === "KeyD") {
          this.applyControlChange({ pitchDeg: this.simState.controls.pitchDeg + 2 });
        } else if (e.code === "ArrowUp" || e.code === "KeyW") {
          this.applyControlChange({ diameterM: this.simState.controls.diameterM + 2 });
        } else if (e.code === "ArrowDown" || e.code === "KeyS") {
          this.applyControlChange({ diameterM: this.simState.controls.diameterM - 2 });
        } else if (e.code === "KeyF") {
          this.applyControlChange({ manualFeather: !this.simState.controls.manualFeather });
        } else if (e.code === "Space") {
          e.preventDefault();
          this.simState.paused = !this.simState.paused;
        }
      });
    }
    syncWindowHandle() {
      if (!window.game) return;
      window.game.state = {
        screen: this.simState.screen,
        score: Math.round(this.simState.totalMWh),
        lives: Math.round(this.simState.gearboxHealth),
        player: {
          pitchDeg: Math.round(this.simState.controls.pitchDeg),
          diameterM: Math.round(this.simState.controls.diameterM),
          cutOutSpeed: Math.round(this.simState.controls.cutOutSpeed),
          powerMW: Number(this.simState.powerMW.toFixed(2)),
          cpPercent: Number((this.simState.cp * 100).toFixed(1)),
          annualMWh: Math.round(this.simState.annualMWh),
          gearboxHealth: Math.round(this.simState.gearboxHealth),
          siteIndex: this.simState.siteIndex,
          isFeathered: this.simState.isFeathered
        }
      };
    }
    registerWindowHandle() {
      window.game = {
        state: {
          screen: this.simState.screen,
          score: 0,
          lives: 100,
          player: {
            pitchDeg: this.simState.controls.pitchDeg,
            diameterM: this.simState.controls.diameterM,
            cutOutSpeed: this.simState.controls.cutOutSpeed,
            powerMW: 0,
            cpPercent: 0,
            annualMWh: 0,
            gearboxHealth: 100,
            siteIndex: 0,
            isFeathered: false
          }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.advance(dt);
          }
        },
        pause: () => {
          this.simState.paused = true;
        },
        resume: () => {
          this.simState.paused = false;
        },
        setControls: (partial) => {
          this.applyControlChange(partial);
        },
        setSite: (siteIndex) => {
          if (!this.saveData.unlockedSites.includes(siteIndex) && siteIndex >= 0 && siteIndex < SITES.length) {
            this.saveData.unlockedSites.push(siteIndex);
          }
          this.switchSite(siteIndex);
        },
        triggerStormTest: () => {
          this.stormOverrideTimer = 6;
        }
      };
      this.syncWindowHandle();
    }
  };
  new WindbladeApp();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUZ1TkdBUy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2NvbmZpZy50cyIsICIuLi9zcmMvcGh5c2ljcy50cyIsICIuLi9zcmMvc2NlbmVzL1dpbmRTY2VuZS50cyIsICIuLi9zcmMvc3RvcmFnZS50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgV2luZEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBERUZBVUxUX1NBVkUsIFNJVEVTIH0gZnJvbSAnLi9jb25maWcnO1xuaW1wb3J0IHsgY3JlYXRlSW5pdGlhbFNpbVN0YXRlLCBldmFsdWF0ZUFlcm9keW5hbWljcywgc3RlcFNpbXVsYXRpb24gfSBmcm9tICcuL3BoeXNpY3MnO1xuaW1wb3J0IHsgV2luZFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvV2luZFNjZW5lJztcbmltcG9ydCB7IGF0dGFjaEF1dG9TYXZlLCBoeWRyYXRlU2F2ZSwgcGVyc2lzdFNhdmUgfSBmcm9tICcuL3N0b3JhZ2UnO1xuaW1wb3J0IHR5cGUgeyBDb25jZXB0SWQsIFNhdmVEYXRhLCBTaW1TdGF0ZSwgVHVyYmluZUNvbnRyb2xzIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBHYW1lVUkgfSBmcm9tICcuL3VpJztcblxuY2xhc3MgV2luZGJsYWRlQXBwIHtcbiAgcHJpdmF0ZSBzaW1TdGF0ZTogU2ltU3RhdGU7XG4gIHByaXZhdGUgc2F2ZURhdGE6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIHByaXZhdGUgYXVkaW8gPSBuZXcgV2luZEF1ZGlvKCk7XG4gIHByaXZhdGUgdWk6IEdhbWVVSTtcbiAgcHJpdmF0ZSBzY2VuZTogV2luZFNjZW5lO1xuICBwcml2YXRlIGdhbWU/OiBQaGFzZXIuR2FtZTtcbiAgcHJpdmF0ZSBzdG9ybU92ZXJyaWRlVGltZXIgPSAwO1xuICBwcml2YXRlIGxhc3RGcmFtZU1zID0gMDtcbiAgcHJpdmF0ZSB3YXNQYXVzZWRCZWZvcmVNb2RhbCA9IGZhbHNlO1xuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSB1bnN1YkF1dG9TYXZlPzogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLnNpbVN0YXRlID0gY3JlYXRlSW5pdGlhbFNpbVN0YXRlKDAsIGZhbHNlKTtcbiAgICB0aGlzLnNjZW5lID0gbmV3IFdpbmRTY2VuZSgpO1xuXG4gICAgdGhpcy51aSA9IG5ldyBHYW1lVUkoe1xuICAgICAgb25TdGFydDogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIG9uQ29udHJvbENoYW5nZTogKHBhcnRpYWwpID0+IHRoaXMuYXBwbHlDb250cm9sQ2hhbmdlKHBhcnRpYWwpLFxuICAgICAgb25Ub2dnbGVTcGVlZDogKCkgPT4ge1xuICAgICAgICB0aGlzLnNpbVN0YXRlLnNpbVNwZWVkID0gdGhpcy5zaW1TdGF0ZS5zaW1TcGVlZCA9PT0gMSA/IDIgOiAxO1xuICAgICAgfSxcbiAgICAgIG9uVG9nZ2xlUGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5zaW1TdGF0ZS5wYXVzZWQgPSAhdGhpcy5zaW1TdGF0ZS5wYXVzZWQ7XG4gICAgICB9LFxuICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgfSxcbiAgICAgIG9uU2VsZWN0U2l0ZTogKGlkeCkgPT4gdGhpcy5zd2l0Y2hTaXRlKGlkeCksXG4gICAgICBvblNraXBUdXRvcmlhbDogKCkgPT4gdGhpcy5jb21wbGV0ZVR1dG9yaWFsKCksXG4gICAgICBvbk1vZGFsQ2xvc2VkOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2ltU3RhdGUucGF1c2VkID0gdGhpcy53YXNQYXVzZWRCZWZvcmVNb2RhbDtcbiAgICAgIH0sXG4gICAgICBvbkNsaWNrU2Z4OiAoKSA9PiB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgMC42NSksXG4gICAgfSk7XG5cbiAgICB0aGlzLnVpLmJpbmRNb2RhbEJ1dHRvbnMoXG4gICAgICAoKSA9PiB0aGlzLnNpbVN0YXRlLFxuICAgICAgKCkgPT4gdGhpcy5zYXZlRGF0YSxcbiAgICApO1xuXG4gICAgdGhpcy5iaW5kS2V5Ym9hcmQoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdm9pZCB0aGlzLmJvb3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmUgZm9udCBsb2FkaW5nIGZhbGxiYWNrXG4gICAgfVxuXG4gICAgdGhpcy5zYXZlRGF0YSA9IGF3YWl0IGh5ZHJhdGVTYXZlKCk7XG4gICAgdGhpcy5zaW1TdGF0ZSA9IGNyZWF0ZUluaXRpYWxTaW1TdGF0ZSgwLCB0aGlzLnNhdmVEYXRhLnR1dG9yaWFsQ29tcGxldGVkKTtcbiAgICB2b2lkIHRoaXMuYXVkaW8ucHJlbG9hZCgpO1xuXG4gICAgdGhpcy5zY2VuZS5zZXRCaW5kaW5ncyh0aGlzLnNpbVN0YXRlLCAoKSA9PiB7XG4gICAgICB0aGlzLnVpLnNldFJlYWR5KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwZDIyMzgnLFxuICAgICAgc2NhbGU6IHtcbiAgICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICAgIH0sXG4gICAgICByZW5kZXI6IHtcbiAgICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICB9LFxuICAgICAgc2NlbmU6IFt0aGlzLnNjZW5lXSxcbiAgICB9KTtcblxuICAgIC8vIFdlYkdMIGNvbnRleHQgbG9zcyByZXNpbGllbmNlXG4gICAgY29uc3QgY2FudmFzID0gdGhpcy5nYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMubGFzdEZyYW1lTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBjb25zdCB0aWNrID0gKG5vd01zOiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIChub3dNcyAtIHRoaXMubGFzdEZyYW1lTXMpIC8gMTAwMCkpO1xuICAgICAgdGhpcy5sYXN0RnJhbWVNcyA9IG5vd01zO1xuICAgICAgdGhpcy5hZHZhbmNlKGR0KTtcbiAgICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gICAgfTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltU3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIDAuOCk7XG4gICAgdGhpcy5zaW1TdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zaW1TdGF0ZS5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnVpLnNob3dHYW1lcGxheSgpO1xuXG4gICAgaWYgKCF0aGlzLnVuc3ViQXV0b1NhdmUpIHtcbiAgICAgIHRoaXMudW5zdWJBdXRvU2F2ZSA9IGF0dGFjaEF1dG9TYXZlKCgpID0+IHRoaXMuc2F2ZURhdGEpO1xuICAgIH1cblxuICAgIC8vIFRyaWdnZXIgb3BlbmluZyBCZXR6J3MgTGF3IGVkdWNhdGlvbmFsIHdlbGNvbWUgd2l6YXJkIG9uIGZpcnN0IHJ1blxuICAgIGlmICghdGhpcy5zYXZlRGF0YS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoJ3dlbGNvbWVfYmV0eicpKSB7XG4gICAgICB0aGlzLnRyaWdnZXJDb25jZXB0UG9wdXAoJ3dlbGNvbWVfYmV0eicpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1dpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUNvbnRyb2xDaGFuZ2UocGFydGlhbDogUGFydGlhbDxUdXJiaW5lQ29udHJvbHM+KTogdm9pZCB7XG4gICAgY29uc3Qgc2l0ZSA9IFNJVEVTW3RoaXMuc2ltU3RhdGUuc2l0ZUluZGV4XSA/PyBTSVRFU1swXTtcbiAgICBpZiAocGFydGlhbC5waXRjaERlZyAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICB0aGlzLnNpbVN0YXRlLmNvbnRyb2xzLnBpdGNoRGVnID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oOTAsIHBhcnRpYWwucGl0Y2hEZWcpKTtcbiAgICB9XG4gICAgaWYgKHBhcnRpYWwuZGlhbWV0ZXJNICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIHRoaXMuc2ltU3RhdGUuY29udHJvbHMuZGlhbWV0ZXJNID0gTWF0aC5tYXgoXG4gICAgICAgIHNpdGUubWluRGlhbWV0ZXIsXG4gICAgICAgIE1hdGgubWluKHNpdGUubWF4RGlhbWV0ZXIsIHBhcnRpYWwuZGlhbWV0ZXJNKSxcbiAgICAgICk7XG4gICAgfVxuICAgIGlmIChwYXJ0aWFsLmN1dE91dFNwZWVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIHRoaXMuc2ltU3RhdGUuY29udHJvbHMuY3V0T3V0U3BlZWQgPSBNYXRoLm1heCgxNCwgTWF0aC5taW4oMzAsIHBhcnRpYWwuY3V0T3V0U3BlZWQpKTtcbiAgICB9XG4gICAgaWYgKHBhcnRpYWwubWFudWFsRmVhdGhlciAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICB0aGlzLnNpbVN0YXRlLmNvbnRyb2xzLm1hbnVhbEZlYXRoZXIgPSBwYXJ0aWFsLm1hbnVhbEZlYXRoZXI7XG4gICAgICBpZiAocGFydGlhbC5tYW51YWxGZWF0aGVyKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZmVhdGhlcicsIDAuNzUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGV2YWx1YXRlQWVyb2R5bmFtaWNzKHRoaXMuc2ltU3RhdGUsIHNpdGUsIDApO1xuICAgIHRoaXMuY2hlY2tUdXRvcmlhbFByb2dyZXNzKHBhcnRpYWwpO1xuICAgIHRoaXMuc3luY1dpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1R1dG9yaWFsUHJvZ3Jlc3MocGFydGlhbDogUGFydGlhbDxUdXJiaW5lQ29udHJvbHM+KTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltU3RhdGUudHV0b3JpYWxTdGVwIDwgMCkgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMuc2ltU3RhdGUudHV0b3JpYWxTdGVwID09PSAwKSB7XG4gICAgICAvLyBTdGVwIDA6IFR1bmUgQmxhZGUgUGl0Y2ggaW50byBvcHRpbWFsIHpvbmUgKENwID49IDUwJSlcbiAgICAgIGlmICh0aGlzLnNpbVN0YXRlLmNwID49IDAuNSAmJiAhdGhpcy5zaW1TdGF0ZS5pc0ZlYXRoZXJlZCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ29wdGltYWwnLCAwLjgpO1xuICAgICAgICB0aGlzLnNpbVN0YXRlLnR1dG9yaWFsU3RlcCA9IDE7XG4gICAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRQb3B1cCgncjJfdjNfc2NhbGluZycpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zaW1TdGF0ZS50dXRvcmlhbFN0ZXAgPT09IDEpIHtcbiAgICAgIC8vIFN0ZXAgMTogSW5jcmVhc2Ugcm90b3IgZGlhbWV0ZXIgdG8gPj0gNzJtXG4gICAgICBpZiAodGhpcy5zaW1TdGF0ZS5jb250cm9scy5kaWFtZXRlck0gPj0gNzIpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdvcHRpbWFsJywgMC44KTtcbiAgICAgICAgdGhpcy5zaW1TdGF0ZS50dXRvcmlhbFN0ZXAgPSAyO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zaW1TdGF0ZS50dXRvcmlhbFN0ZXAgPT09IDIpIHtcbiAgICAgIC8vIFN0ZXAgMjogQWRqdXN0IGN1dC1vdXQgc3BlZWQgb3IgdG9nZ2xlIG1hbnVhbCBmZWF0aGVyXG4gICAgICBpZiAocGFydGlhbC5jdXRPdXRTcGVlZCAhPT0gdW5kZWZpbmVkIHx8IHBhcnRpYWwubWFudWFsRmVhdGhlciAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnb3B0aW1hbCcsIDAuOCk7XG4gICAgICAgIHRoaXMuc2ltU3RhdGUudHV0b3JpYWxTdGVwID0gMztcbiAgICAgICAgdGhpcy5zYXZlRGF0YS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICAgIHZvaWQgcGVyc2lzdFNhdmUodGhpcy5zYXZlRGF0YSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZVR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuc2ltU3RhdGUudHV0b3JpYWxTdGVwID0gLTE7XG4gICAgdGhpcy5zYXZlRGF0YS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgdm9pZCBwZXJzaXN0U2F2ZSh0aGlzLnNhdmVEYXRhKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckNvbmNlcHRQb3B1cChpZDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2F2ZURhdGEuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGlkKSkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnVpLmlzTW9kYWxPcGVuKCkpIHJldHVybjtcbiAgICB0aGlzLnNhdmVEYXRhLnNlZW5Db25jZXB0cy5wdXNoKGlkKTtcbiAgICB2b2lkIHBlcnNpc3RTYXZlKHRoaXMuc2F2ZURhdGEpO1xuICAgIHRoaXMud2FzUGF1c2VkQmVmb3JlTW9kYWwgPSB0aGlzLnNpbVN0YXRlLnBhdXNlZDtcbiAgICB0aGlzLnNpbVN0YXRlLnBhdXNlZCA9IHRydWU7XG4gICAgdGhpcy51aS5zaG93Q29uY2VwdE1vZGFsKGlkKTtcbiAgfVxuXG4gIHByaXZhdGUgc3dpdGNoU2l0ZShzaXRlSW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChzaXRlSW5kZXggPCAwIHx8IHNpdGVJbmRleCA+PSBTSVRFUy5sZW5ndGgpIHJldHVybjtcbiAgICBpZiAoIXRoaXMuc2F2ZURhdGEudW5sb2NrZWRTaXRlcy5pbmNsdWRlcyhzaXRlSW5kZXgpKSByZXR1cm47XG4gICAgY29uc3QgcHJldlNjcmVlbiA9IHRoaXMuc2ltU3RhdGUuc2NyZWVuO1xuICAgIGNvbnN0IHByZXZUb3RhbCA9IHRoaXMuc2ltU3RhdGUudG90YWxNV2g7XG4gICAgdGhpcy5zaW1TdGF0ZSA9IGNyZWF0ZUluaXRpYWxTaW1TdGF0ZShzaXRlSW5kZXgsIHRoaXMuc2F2ZURhdGEudHV0b3JpYWxDb21wbGV0ZWQpO1xuICAgIHRoaXMuc2ltU3RhdGUuc2NyZWVuID0gcHJldlNjcmVlbjtcbiAgICB0aGlzLnNpbVN0YXRlLnRvdGFsTVdoID0gcHJldlRvdGFsO1xuICAgIHRoaXMuc2NlbmUuc2V0QmluZGluZ3ModGhpcy5zaW1TdGF0ZSwgKCkgPT4ge30pO1xuICAgIHRoaXMuc2NlbmUuc3luY1NpdGVWaXN1YWwoc2l0ZUluZGV4KTtcbiAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3Rvcm1PdmVycmlkZVRpbWVyID4gMCkge1xuICAgICAgdGhpcy5zdG9ybU92ZXJyaWRlVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnN0b3JtT3ZlcnJpZGVUaW1lciAtIGR0KTtcbiAgICB9XG5cbiAgICBjb25zdCBldmVudHMgPSBzdGVwU2ltdWxhdGlvbih0aGlzLnNpbVN0YXRlLCBkdCwgdGhpcy5zdG9ybU92ZXJyaWRlVGltZXIpO1xuXG4gICAgaWYgKHRoaXMuc2ltU3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGlmIChldmVudHMuaGl0T3B0aW1hbExvY2spIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdvcHRpbWFsJywgMC42KTtcbiAgICAgICAgdGhpcy5jaGVja1R1dG9yaWFsUHJvZ3Jlc3Moe30pO1xuICAgICAgfVxuICAgICAgaWYgKGV2ZW50cy5oaXRBaXJCbG9ja2FnZSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0UG9wdXAoJ2Fpcl9ibG9ja2FnZScpO1xuICAgICAgfVxuICAgICAgaWYgKGV2ZW50cy5zdG9ybVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdG9ybScsIDAuNzUpO1xuICAgICAgfVxuICAgICAgaWYgKGV2ZW50cy5mZWF0aGVyVG9nZ2xlZE9uKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZmVhdGhlcicsIDAuODUpO1xuICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0UG9wdXAoJ3N0b3JtX2ZlYXRoZXJpbmcnKTtcbiAgICAgIH1cbiAgICAgIGlmIChldmVudHMuZ2VhcmJveFRyaXBwZWQpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdhbGFybScsIDAuOSk7XG4gICAgICAgIGlmICghdGhpcy51aS5pc01vZGFsT3BlbigpKSB7XG4gICAgICAgICAgdGhpcy53YXNQYXVzZWRCZWZvcmVNb2RhbCA9IHRoaXMuc2ltU3RhdGUucGF1c2VkO1xuICAgICAgICAgIHRoaXMuc2ltU3RhdGUucGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLnVpLnNob3dHZWFyYm94VHJpcE1vZGFsKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmIChldmVudHMueWVhckNvbXBsZXRlZCkge1xuICAgICAgICB0aGlzLmhhbmRsZVllYXJDb21wbGV0ZWQoZXZlbnRzLmNvbXBsZXRlZFllYXJNV2gsIGV2ZW50cy5zaXRlVGFyZ2V0SGl0KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmF1ZGlvLnVwZGF0ZUFtYmllbmNlKFxuICAgICAgdGhpcy5zaW1TdGF0ZS53aW5kU3BlZWQsXG4gICAgICB0aGlzLnNpbVN0YXRlLnJwbSxcbiAgICAgIHRoaXMuc2ltU3RhdGUucm90b3JBbmdsZVJhZCxcbiAgICAgIHRoaXMuc2ltU3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuc2ltU3RhdGUucGF1c2VkLFxuICAgICk7XG5cbiAgICB0aGlzLnVpLnN5bmModGhpcy5zaW1TdGF0ZSwgdGhpcy5hdWRpby5pc011dGVkKCkpO1xuICAgIHRoaXMuc3luY1dpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVZZWFyQ29tcGxldGVkKGFjaGlldmVkTVdoOiBudW1iZXIsIHRhcmdldEhpdDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IHRoaXMuc2ltU3RhdGUuc2l0ZUluZGV4O1xuICAgIGNvbnN0IHByZXZCZXN0ID0gdGhpcy5zYXZlRGF0YS5iZXN0TVdoQnlTaXRlW2lkeF0gPz8gMDtcbiAgICBpZiAoYWNoaWV2ZWRNV2ggPiBwcmV2QmVzdCkge1xuICAgICAgdGhpcy5zYXZlRGF0YS5iZXN0TVdoQnlTaXRlW2lkeF0gPSBhY2hpZXZlZE1XaDtcbiAgICB9XG5cbiAgICBsZXQgbmV3bHlVbmxvY2tlZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gICAgaWYgKHRhcmdldEhpdCAmJiBpZHggKyAxIDwgU0lURVMubGVuZ3RoICYmICF0aGlzLnNhdmVEYXRhLnVubG9ja2VkU2l0ZXMuaW5jbHVkZXMoaWR4ICsgMSkpIHtcbiAgICAgIHRoaXMuc2F2ZURhdGEudW5sb2NrZWRTaXRlcy5wdXNoKGlkeCArIDEpO1xuICAgICAgbmV3bHlVbmxvY2tlZCA9IGlkeCArIDE7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VubG9jaycsIDAuOSk7XG4gICAgfSBlbHNlIGlmICh0YXJnZXRIaXQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnb3B0aW1hbCcsIDAuOSk7XG4gICAgfVxuXG4gICAgdm9pZCBwZXJzaXN0U2F2ZSh0aGlzLnNhdmVEYXRhKTtcblxuICAgIGlmICghdGhpcy51aS5pc01vZGFsT3BlbigpKSB7XG4gICAgICB0aGlzLndhc1BhdXNlZEJlZm9yZU1vZGFsID0gdGhpcy5zaW1TdGF0ZS5wYXVzZWQ7XG4gICAgICB0aGlzLnNpbVN0YXRlLnBhdXNlZCA9IHRydWU7XG4gICAgICB0aGlzLnVpLnNob3dZZWFyU3VtbWFyeU1vZGFsKGlkeCwgYWNoaWV2ZWRNV2gsIHRhcmdldEhpdCwgbmV3bHlVbmxvY2tlZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kS2V5Ym9hcmQoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2ltU3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ0VudGVyJyB8fCBlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnVpLmlzTW9kYWxPcGVuKCkpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ0VzY2FwZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSB7XG4gICAgICAgICAgdGhpcy51aS5jbG9zZU1vZGFsKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoZS5jb2RlID09PSAnQXJyb3dMZWZ0JyB8fCBlLmNvZGUgPT09ICdLZXlBJykge1xuICAgICAgICB0aGlzLmFwcGx5Q29udHJvbENoYW5nZSh7IHBpdGNoRGVnOiB0aGlzLnNpbVN0YXRlLmNvbnRyb2xzLnBpdGNoRGVnIC0gMiB9KTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnQXJyb3dSaWdodCcgfHwgZS5jb2RlID09PSAnS2V5RCcpIHtcbiAgICAgICAgdGhpcy5hcHBseUNvbnRyb2xDaGFuZ2UoeyBwaXRjaERlZzogdGhpcy5zaW1TdGF0ZS5jb250cm9scy5waXRjaERlZyArIDIgfSk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93VXAnIHx8IGUuY29kZSA9PT0gJ0tleVcnKSB7XG4gICAgICAgIHRoaXMuYXBwbHlDb250cm9sQ2hhbmdlKHsgZGlhbWV0ZXJNOiB0aGlzLnNpbVN0YXRlLmNvbnRyb2xzLmRpYW1ldGVyTSArIDIgfSk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93RG93bicgfHwgZS5jb2RlID09PSAnS2V5UycpIHtcbiAgICAgICAgdGhpcy5hcHBseUNvbnRyb2xDaGFuZ2UoeyBkaWFtZXRlck06IHRoaXMuc2ltU3RhdGUuY29udHJvbHMuZGlhbWV0ZXJNIC0gMiB9KTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5RicpIHtcbiAgICAgICAgdGhpcy5hcHBseUNvbnRyb2xDaGFuZ2UoeyBtYW51YWxGZWF0aGVyOiAhdGhpcy5zaW1TdGF0ZS5jb250cm9scy5tYW51YWxGZWF0aGVyIH0pO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNpbVN0YXRlLnBhdXNlZCA9ICF0aGlzLnNpbVN0YXRlLnBhdXNlZDtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1dpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gICAgd2luZG93LmdhbWUuc3RhdGUgPSB7XG4gICAgICBzY3JlZW46IHRoaXMuc2ltU3RhdGUuc2NyZWVuLFxuICAgICAgc2NvcmU6IE1hdGgucm91bmQodGhpcy5zaW1TdGF0ZS50b3RhbE1XaCksXG4gICAgICBsaXZlczogTWF0aC5yb3VuZCh0aGlzLnNpbVN0YXRlLmdlYXJib3hIZWFsdGgpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHBpdGNoRGVnOiBNYXRoLnJvdW5kKHRoaXMuc2ltU3RhdGUuY29udHJvbHMucGl0Y2hEZWcpLFxuICAgICAgICBkaWFtZXRlck06IE1hdGgucm91bmQodGhpcy5zaW1TdGF0ZS5jb250cm9scy5kaWFtZXRlck0pLFxuICAgICAgICBjdXRPdXRTcGVlZDogTWF0aC5yb3VuZCh0aGlzLnNpbVN0YXRlLmNvbnRyb2xzLmN1dE91dFNwZWVkKSxcbiAgICAgICAgcG93ZXJNVzogTnVtYmVyKHRoaXMuc2ltU3RhdGUucG93ZXJNVy50b0ZpeGVkKDIpKSxcbiAgICAgICAgY3BQZXJjZW50OiBOdW1iZXIoKHRoaXMuc2ltU3RhdGUuY3AgKiAxMDApLnRvRml4ZWQoMSkpLFxuICAgICAgICBhbm51YWxNV2g6IE1hdGgucm91bmQodGhpcy5zaW1TdGF0ZS5hbm51YWxNV2gpLFxuICAgICAgICBnZWFyYm94SGVhbHRoOiBNYXRoLnJvdW5kKHRoaXMuc2ltU3RhdGUuZ2VhcmJveEhlYWx0aCksXG4gICAgICAgIHNpdGVJbmRleDogdGhpcy5zaW1TdGF0ZS5zaXRlSW5kZXgsXG4gICAgICAgIGlzRmVhdGhlcmVkOiB0aGlzLnNpbVN0YXRlLmlzRmVhdGhlcmVkLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogdGhpcy5zaW1TdGF0ZS5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiAwLFxuICAgICAgICBsaXZlczogMTAwLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICBwaXRjaERlZzogdGhpcy5zaW1TdGF0ZS5jb250cm9scy5waXRjaERlZyxcbiAgICAgICAgICBkaWFtZXRlck06IHRoaXMuc2ltU3RhdGUuY29udHJvbHMuZGlhbWV0ZXJNLFxuICAgICAgICAgIGN1dE91dFNwZWVkOiB0aGlzLnNpbVN0YXRlLmNvbnRyb2xzLmN1dE91dFNwZWVkLFxuICAgICAgICAgIHBvd2VyTVc6IDAsXG4gICAgICAgICAgY3BQZXJjZW50OiAwLFxuICAgICAgICAgIGFubnVhbE1XaDogMCxcbiAgICAgICAgICBnZWFyYm94SGVhbHRoOiAxMDAsXG4gICAgICAgICAgc2l0ZUluZGV4OiAwLFxuICAgICAgICAgIGlzRmVhdGhlcmVkOiBmYWxzZSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuYWR2YW5jZShkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnNpbVN0YXRlLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2ltU3RhdGUucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc2V0Q29udHJvbHM6IChwYXJ0aWFsOiBQYXJ0aWFsPFR1cmJpbmVDb250cm9scz4pID0+IHtcbiAgICAgICAgdGhpcy5hcHBseUNvbnRyb2xDaGFuZ2UocGFydGlhbCk7XG4gICAgICB9LFxuICAgICAgc2V0U2l0ZTogKHNpdGVJbmRleDogbnVtYmVyKSA9PiB7XG4gICAgICAgIGlmICghdGhpcy5zYXZlRGF0YS51bmxvY2tlZFNpdGVzLmluY2x1ZGVzKHNpdGVJbmRleCkgJiYgc2l0ZUluZGV4ID49IDAgJiYgc2l0ZUluZGV4IDwgU0lURVMubGVuZ3RoKSB7XG4gICAgICAgICAgdGhpcy5zYXZlRGF0YS51bmxvY2tlZFNpdGVzLnB1c2goc2l0ZUluZGV4KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnN3aXRjaFNpdGUoc2l0ZUluZGV4KTtcbiAgICAgIH0sXG4gICAgICB0cmlnZ2VyU3Rvcm1UZXN0OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc3Rvcm1PdmVycmlkZVRpbWVyID0gNjtcbiAgICAgIH0sXG4gICAgfTtcbiAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgfVxufVxuXG5uZXcgV2luZGJsYWRlQXBwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdjbGljaydcbiAgfCAnb3B0aW1hbCdcbiAgfCAnZmVhdGhlcidcbiAgfCAnc3Rvcm0nXG4gIHwgJ2FsYXJtJ1xuICB8ICd1bmxvY2snO1xuXG5leHBvcnQgY2xhc3MgV2luZEF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHdpbmROb2RlU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHdpbmRHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHdpbmRGaWx0ZXI6IEJpcXVhZEZpbHRlck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB3aG9vc2hHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHdob29zaEZpbHRlcjogQmlxdWFkRmlsdGVyTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RCbGFkZVBhc3NTZWN0b3IgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3dpbmRibGFkZV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDcwLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9jb2FzdGFsX2JnbS5tcDMnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vdWlfY2xpY2sud2F2JyxcbiAgICAgIG9wdGltYWw6ICdhc3NldHMvYXVkaW8vb3B0aW1hbF9jaGltZS53YXYnLFxuICAgICAgZmVhdGhlcjogJ2Fzc2V0cy9hdWRpby9mZWF0aGVyX2VuZ2FnZS53YXYnLFxuICAgICAgc3Rvcm06ICdhc3NldHMvYXVkaW8vc3Rvcm1fd2Fybi53YXYnLFxuICAgICAgYWxhcm06ICdhc3NldHMvYXVkaW8vZ2VhcmJveF9hbGFybS53YXYnLFxuICAgICAgdW5sb2NrOiAnYXNzZXRzL2F1ZGlvL3NpdGVfdW5sb2NrLndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIHRoaXMuaW5pdEFtYmllbnRXaW5kU3ludGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdEFtYmllbnRXaW5kU3ludGgoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMud2luZE5vZGVTdGFydGVkKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IHNmeEdhaW4gPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcblxuICAgIHRoaXMud2luZE5vZGVTdGFydGVkID0gdHJ1ZTtcblxuICAgIC8vIEdlbmVyYXRlIDItc2Vjb25kIGxvb3BhYmxlIHBpbmstaXNoIG5vaXNlIGJ1ZmZlciBmb3IgY29hc3RhbCB3aW5kICYgYmxhZGUgd2hvb3NoXG4gICAgY29uc3QgYnVmZmVyU2l6ZSA9IGN0eC5zYW1wbGVSYXRlICogMjtcbiAgICBjb25zdCBub2lzZUJ1ZmZlciA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgYnVmZmVyU2l6ZSwgY3R4LnNhbXBsZVJhdGUpO1xuICAgIGNvbnN0IGRhdGEgPSBub2lzZUJ1ZmZlci5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICBsZXQgYjAgPSAwO1xuICAgIGxldCBiMSA9IDA7XG4gICAgbGV0IGIyID0gMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJ1ZmZlclNpemU7IGkrKykge1xuICAgICAgY29uc3Qgd2hpdGUgPSBNYXRoLnJhbmRvbSgpICogMiAtIDE7XG4gICAgICBiMCA9IDAuOTk3ICogYjAgKyB3aGl0ZSAqIDAuMDI5O1xuICAgICAgYjEgPSAwLjk4NSAqIGIxICsgd2hpdGUgKiAwLjAzMjtcbiAgICAgIGIyID0gMC45NTAgKiBiMiArIHdoaXRlICogMC4wNDg7XG4gICAgICBkYXRhW2ldID0gKGIwICsgYjEgKyBiMiArIHdoaXRlICogMC4wMykgKiAwLjk7XG4gICAgfVxuXG4gICAgLy8gQ29hc3RhbCBicmVlemUgbGF5ZXJcbiAgICBjb25zdCB3aW5kU3JjID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIHdpbmRTcmMuYnVmZmVyID0gbm9pc2VCdWZmZXI7XG4gICAgd2luZFNyYy5sb29wID0gdHJ1ZTtcblxuICAgIGNvbnN0IHdpbmRGaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgd2luZEZpbHRlci50eXBlID0gJ2JhbmRwYXNzJztcbiAgICB3aW5kRmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDM0MDtcbiAgICB3aW5kRmlsdGVyLlEudmFsdWUgPSAxLjQ7XG5cbiAgICBjb25zdCB3aW5kR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgd2luZEdhaW4uZ2Fpbi52YWx1ZSA9IDAuMDQ7XG5cbiAgICB3aW5kU3JjLmNvbm5lY3Qod2luZEZpbHRlcik7XG4gICAgd2luZEZpbHRlci5jb25uZWN0KHdpbmRHYWluKTtcbiAgICB3aW5kR2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgIHdpbmRTcmMuc3RhcnQoKTtcblxuICAgIC8vIEJsYWRlIHdob29zaCBsYXllciAobW9kdWxhdGVkIGFzIGVhY2ggb2YgdGhlIDMgYmxhZGVzIHBhc3NlcyB0aGUgdG93ZXIpXG4gICAgY29uc3Qgd2hvb3NoU3JjID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIHdob29zaFNyYy5idWZmZXIgPSBub2lzZUJ1ZmZlcjtcbiAgICB3aG9vc2hTcmMubG9vcCA9IHRydWU7XG5cbiAgICBjb25zdCB3aG9vc2hGaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgd2hvb3NoRmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgd2hvb3NoRmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDI2MDtcblxuICAgIGNvbnN0IHdob29zaEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIHdob29zaEdhaW4uZ2Fpbi52YWx1ZSA9IDAuMDtcblxuICAgIHdob29zaFNyYy5jb25uZWN0KHdob29zaEZpbHRlcik7XG4gICAgd2hvb3NoRmlsdGVyLmNvbm5lY3Qod2hvb3NoR2Fpbik7XG4gICAgd2hvb3NoR2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgIHdob29zaFNyYy5zdGFydCgpO1xuXG4gICAgdGhpcy53aW5kRmlsdGVyID0gd2luZEZpbHRlcjtcbiAgICB0aGlzLndpbmRHYWluID0gd2luZEdhaW47XG4gICAgdGhpcy53aG9vc2hGaWx0ZXIgPSB3aG9vc2hGaWx0ZXI7XG4gICAgdGhpcy53aG9vc2hHYWluID0gd2hvb3NoR2FpbjtcbiAgfVxuXG4gIHVwZGF0ZUFtYmllbmNlKHdpbmRTcGVlZDogbnVtYmVyLCBycG06IG51bWJlciwgcm90b3JBbmdsZVJhZDogbnVtYmVyLCBpc1BsYXlpbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgaWYgKCFjdHggfHwgIXRoaXMud2luZEdhaW4gfHwgIXRoaXMud2luZEZpbHRlciB8fCAhdGhpcy53aG9vc2hHYWluIHx8ICF0aGlzLndob29zaEZpbHRlcikgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IHdpbmROb3JtID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKHdpbmRTcGVlZCAtIDMpIC8gMjYpKTtcbiAgICBjb25zdCB0YXJnZXRXaW5kVm9sID0gaXNQbGF5aW5nID8gMC4wMyArIHdpbmROb3JtICogMC4xNiA6IDAuMDI1O1xuICAgIGNvbnN0IHRhcmdldFdpbmRGcmVxID0gMjYwICsgd2luZE5vcm0gKiA5NTA7XG5cbiAgICB0aGlzLndpbmRHYWluLmdhaW4uc2V0VGFyZ2V0QXRUaW1lKHRhcmdldFdpbmRWb2wsIG5vdywgMC4xNSk7XG4gICAgdGhpcy53aW5kRmlsdGVyLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUodGFyZ2V0V2luZEZyZXEsIG5vdywgMC4xNSk7XG5cbiAgICAvLyBUcmlnZ2VyIHNvZnQgYmxhZGUtcGFzc2luZyB3aG9vc2ggcHVsc2UgMyB0aW1lcyBwZXIgcmV2b2x1dGlvblxuICAgIGNvbnN0IHNlY3RvciA9IE1hdGguZmxvb3IoKChyb3RvckFuZ2xlUmFkICUgKE1hdGguUEkgKiAyKSkgLyAoTWF0aC5QSSAqIDIpKSAqIDMpO1xuICAgIGlmIChpc1BsYXlpbmcgJiYgcnBtID4gMi41ICYmIHNlY3RvciAhPT0gdGhpcy5sYXN0QmxhZGVQYXNzU2VjdG9yKSB7XG4gICAgICB0aGlzLmxhc3RCbGFkZVBhc3NTZWN0b3IgPSBzZWN0b3I7XG4gICAgICBjb25zdCBycG1Ob3JtID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgcnBtIC8gMjQpKTtcbiAgICAgIGNvbnN0IHBlYWsgPSAwLjAzICsgcnBtTm9ybSAqIDAuMTM7XG4gICAgICB0aGlzLndob29zaEZpbHRlci5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKDE5MCArIHJwbU5vcm0gKiAzMjAsIG5vdywgMC4wNCk7XG4gICAgICB0aGlzLndob29zaEdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXMobm93KTtcbiAgICAgIHRoaXMud2hvb3NoR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDA1LCBub3cpO1xuICAgICAgdGhpcy53aG9vc2hHYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUocGVhaywgbm93ICsgMC4wNik7XG4gICAgICB0aGlzLndob29zaEdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDA0LCBub3cgKyAwLjI4KTtcbiAgICB9IGVsc2UgaWYgKCFpc1BsYXlpbmcgfHwgcnBtIDw9IDIuNSkge1xuICAgICAgdGhpcy53aG9vc2hHYWluLmdhaW4uc2V0VGFyZ2V0QXRUaW1lKDAuMCwgbm93LCAwLjEpO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlTZngoa2V5OiBTZnhLZXksIHZvbHVtZSA9IDAuOCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIHsgdm9sdW1lLCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IENvbmNlcHRJZCwgU2F2ZURhdGEsIFNpdGVDb25maWcgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEJFVFpfTElNSVQgPSAxNiAvIDI3OyAvLyAwLjU5MjU5Li4uICh+NTkuMyUpXG5leHBvcnQgY29uc3QgQUlSX0RFTlNJVFkgPSAxLjIyNTsgLy8ga2cvbV4zIGF0IHNlYSBsZXZlbFxuZXhwb3J0IGNvbnN0IFlFQVJfRFVSQVRJT05fU0VDT05EUyA9IDU2OyAvLyAxIHNpbXVsYXRlZCB5ZWFyID0gNTZzIGF0IDF4IHNwZWVkXG5cbmV4cG9ydCBjb25zdCBTSVRFUzogU2l0ZUNvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6IDAsXG4gICAgbmFtZTogJ1NpdGUgMTogQnJlZXp5IEJheSBCbHVmZicsXG4gICAgc3VidGl0bGU6ICdHZW50bGUgQ29hc3RhbCBTYW5kYm94IFx1MDBCNyBHbG93aW5nIFBpdGNoIEd1aWRlcycsXG4gICAgYmdLZXk6ICdiZ19zaXRlMScsXG4gICAgYmdQYXRoOiAnYXNzZXRzL2JhY2tncm91bmRzL3NpdGUxX2JsdWZmLnBuZycsXG4gICAgaXNPZmZzaG9yZTogZmFsc2UsXG4gICAgdGFyZ2V0TVdoOiA0MjAwLFxuICAgIG1pbkRpYW1ldGVyOiA0MCxcbiAgICBtYXhEaWFtZXRlcjogODAsXG4gICAgc2FmZUdhbGVMaW1pdDogMTksXG4gICAgc2Vhc29uQmFzZVdpbmQ6IFs4LjUsIDYuOCwgMTAuNSwgMTMuMF0sXG4gICAgcGVha0d1c3RXaW5kOiAyMS41LFxuICAgIHNob3dQaXRjaEd1aWRlczogdHJ1ZSxcbiAgICBlbmdpbmVlcmluZ05vdGU6XG4gICAgICAnT25zaG9yZSBjb2FzdGFsIGJsdWZmcyBnaXZlIHN0ZWFkeSBzZWEgYnJlZXplc1x1MjAxNGlkZWFsIGZvciB0ZXN0aW5nIGJsYWRlIHBpdGNoIGFuZCBsZWFybmluZyBCZXR6XFwncyA1OS4zJSBsaW1pdCBzYWZlbHkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAxLFxuICAgIG5hbWU6ICdTaXRlIDI6IENhcGUgR2FsZSBIZWFkbGFuZCcsXG4gICAgc3VidGl0bGU6ICdXaW5keSBSb2NreSBDb2FzdCBcdTAwQjcgU3Ryb25nZXIgQXV0dW1uIEdhbGVzJyxcbiAgICBiZ0tleTogJ2JnX3NpdGUyJyxcbiAgICBiZ1BhdGg6ICdhc3NldHMvYmFja2dyb3VuZHMvc2l0ZTJfaGVhZGxhbmQucG5nJyxcbiAgICBpc09mZnNob3JlOiBmYWxzZSxcbiAgICB0YXJnZXRNV2g6IDE1MDAwLFxuICAgIG1pbkRpYW1ldGVyOiA1MCxcbiAgICBtYXhEaWFtZXRlcjogMTEyLFxuICAgIHNhZmVHYWxlTGltaXQ6IDIxLFxuICAgIHNlYXNvbkJhc2VXaW5kOiBbMTEuMCwgOS4wLCAxNC41LCAxNy41XSxcbiAgICBwZWFrR3VzdFdpbmQ6IDI3LjUsXG4gICAgc2hvd1BpdGNoR3VpZGVzOiBmYWxzZSxcbiAgICBlbmdpbmVlcmluZ05vdGU6XG4gICAgICAnSGVhZGxhbmQgY2xpZmZzIGFjY2VsZXJhdGUgb2NlYW4gYWlyIHVwd2FyZC4gTGFyZ2VyIHJvdG9ycyB1bmxvY2sgaHVnZSBSXHUwMEIyIGdhaW5zLCBidXQgc21hcnQgc3Rvcm0gY3V0LW91dCBzcGVlZHMgYXJlIGVzc2VudGlhbCEnLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgbmFtZTogJ1NpdGUgMzogTm9ydGggU2VhIE9mZnNob3JlIEFycmF5JyxcbiAgICBzdWJ0aXRsZTogJ0RlZXAtV2F0ZXIgT2Zmc2hvcmUgXHUwMEI3IEhpZ2gtUG93ZXIgR2FsZXMnLFxuICAgIGJnS2V5OiAnYmdfc2l0ZTMnLFxuICAgIGJnUGF0aDogJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9zaXRlM19vZmZzaG9yZS5wbmcnLFxuICAgIGlzT2Zmc2hvcmU6IHRydWUsXG4gICAgdGFyZ2V0TVdoOiAzNDAwMCxcbiAgICBtaW5EaWFtZXRlcjogNjAsXG4gICAgbWF4RGlhbWV0ZXI6IDE0MCxcbiAgICBzYWZlR2FsZUxpbWl0OiAyMyxcbiAgICBzZWFzb25CYXNlV2luZDogWzEzLjUsIDExLjIsIDE3LjIsIDIwLjVdLFxuICAgIHBlYWtHdXN0V2luZDogMzMuMCxcbiAgICBzaG93UGl0Y2hHdWlkZXM6IGZhbHNlLFxuICAgIGVuZ2luZWVyaW5nTm90ZTpcbiAgICAgICdPcGVuIG9jZWFuIHdhdGVyIGhhcyBhbG1vc3Qgbm8gZnJpY3Rpb24sIGxldHRpbmcgbWFzc2l2ZSAxNDAgbSBvZmZzaG9yZSB0dXJiaW5lcyBoYXJ2ZXN0IG1lZ2F3YXR0cyBvZiBjbGVhbiBlbGVjdHJpY2l0eSB5ZWFyLXJvdW5kLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgdW5sb2NrZWRTaXRlczogWzBdLFxuICBiZXN0TVdoQnlTaXRlOiB7fSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxufTtcblxuZXhwb3J0IGludGVyZmFjZSBDb25jZXB0RGlhbG9nIHtcbiAgaWQ6IENvbmNlcHRJZDtcbiAgZXllYnJvdzogc3RyaW5nO1xuICB0aXRsZTogc3RyaW5nO1xuICBwYXJhZ3JhcGhzOiBzdHJpbmdbXTtcbiAgZm9ybXVsYTogc3RyaW5nO1xuICB0aXA6IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8Q29uY2VwdElkLCBDb25jZXB0RGlhbG9nPiA9IHtcbiAgd2VsY29tZV9iZXR6OiB7XG4gICAgaWQ6ICd3ZWxjb21lX2JldHonLFxuICAgIGV5ZWJyb3c6ICdBZXJvZHluYW1pY3MgMTAxIFx1MDBCNyBCZXR6XFwncyBMYXcnLFxuICAgIHRpdGxlOiAnV2h5IENhblxcJ3QgV2UgQ2FwdHVyZSAxMDAlIG9mIHRoZSBXaW5kPycsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAgJ0hpISBJXFwnbSBNYXlhLCB5b3VyIExlYWQgV2luZCBFbmdpbmVlci4gWW91IG1pZ2h0IHRoaW5rIGEgcGVyZmVjdCB0dXJiaW5lIHNob3VsZCBzdG9wIGFsbCB0aGUgd2luZCB0byBncmFiIDEwMCUgb2YgaXRzIGVuZXJneVx1MjAxNGJ1dCBpZiBhaXIgc3RvcHMgZGVhZCBiZWhpbmQgdGhlIGJsYWRlcywgaXQgY3JlYXRlcyBhIHRyYWZmaWMgamFtIScsXG4gICAgICAnRnJlc2ggd2luZCBnZXRzIGJsb2NrZWQgYW5kIGZsb3dzIGFyb3VuZCB0aGUgdHVyYmluZSBpbnN0ZWFkLiBJbiAxOTE5LCBwaHlzaWNpc3QgQWxiZXJ0IEJldHogcHJvdmVkIHRoZSBtYXhpbXVtIGVuZXJneSBhbnkgd2luZCB0dXJiaW5lIGNhbiBjYXB0dXJlIGlzIDU5LjMlXHUyMDE0dGhlIEJldHogTGltaXQuJyxcbiAgICBdLFxuICAgIGZvcm11bGE6ICdCZXR6IExpbWl0OiBDcChtYXgpID0gMTYgLyAyNyBcdTIyNDggNTkuMyUnLFxuICAgIHRpcDogJ1dhdGNoIHRoZSBzdHJlYW1saW5lcyEgU21vb3RoIHNsb3dpbmcgYWlyID0gaGlnaCBlZmZpY2llbmN5LiBSZWQgc3dpcmxpbmcgYWlyID0gYmxvY2tlZCB3aW5kIScsXG4gIH0sXG4gIGFpcl9ibG9ja2FnZToge1xuICAgIGlkOiAnYWlyX2Jsb2NrYWdlJyxcbiAgICBleWVicm93OiAnTGl2ZSBGbG93IERpc2NvdmVyeSBcdTAwQjcgQWlyIEJsb2NrYWdlJyxcbiAgICB0aXRsZTogJ1RvbyBNdWNoIERyYWcgQmxvY2tzIE5ldyBXaW5kIScsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAgJ05vdGljZSBob3cgdGhlIGFpcmZsb3cgc3RyZWFtbGluZXMgdHVybmVkIGFtYmVyLXJlZCBhbmQgc3RhcnRlZCBzd2lybGluZyBhcm91bmQgeW91ciByb3Rvcj8gWW91ciBCbGFkZSBQaXRjaCBhbmdsZSBpcyB0b28gZmxhdCBhZ2FpbnN0IHRoZSB3aW5kLicsXG4gICAgICAnTGlrZSBob2xkaW5nIGEgd2lkZSBib2FyZCBmbGF0IGludG8gYSBicmVlemUsIGl0IHRyaWVzIHRvIHN0b3AgdG9vIG11Y2ggYWlyIGF0IG9uY2VcdTIwMTRwdXNoaW5nIGZyZXNoIHdpbmQgYXJvdW5kIHRoZSBvdXRzaWRlIGFuZCBkcm9wcGluZyB5b3VyIEVmZmljaWVuY3kgKENwJSkuJyxcbiAgICBdLFxuICAgIGZvcm11bGE6ICdPcHRpbWFsIEluZHVjdGlvbjogU2xvdyB0aGUgd2luZCBieSAxLzMsIGxldCAyLzMgZmxvdyBzbW9vdGhseSB0aHJvdWdoIScsXG4gICAgdGlwOiAnSW5jcmVhc2UgeW91ciBCbGFkZSBQaXRjaCBhbmdsZSBzbGlnaHRseSB1bnRpbCB0aGUgc3RyZWFtbGluZXMgdHVybiBicmlnaHQgY3lhbi1ncmVlbi4nLFxuICB9LFxuICByMl92M19zY2FsaW5nOiB7XG4gICAgaWQ6ICdyMl92M19zY2FsaW5nJyxcbiAgICBleWVicm93OiAnVHVyYmluZSBTY2FsaW5nIFx1MDBCNyBSXHUwMEIyIGFuZCB2XHUwMEIzIFBvd2VyIExhdycsXG4gICAgdGl0bGU6ICdXaHkgQmlnZ2VyIEJsYWRlcyAmIEZhc3RlciBXaW5kIE11bHRpcGx5IFBvd2VyIScsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAgJ1dpbmQgcG93ZXIgZ3Jvd3MgZHJhbWF0aWNhbGx5IHdpdGggdHdvIG51bWJlcnM6IFJvdG9yIFJhZGl1cyAoUikgYW5kIFdpbmQgU3BlZWQgKHYpLicsXG4gICAgICAnRG91YmxpbmcgeW91ciBibGFkZSBsZW5ndGggbWFrZXMgdGhlIHN3ZXB0IGNpcmNsZSA0XHUwMEQ3IGxhcmdlciAoUlx1MDBCMikuIEV2ZW4gd2lsZGVyOiBkb3VibGluZyB3aW5kIHNwZWVkIGRlbGl2ZXJzIDhcdTAwRDcgbW9yZSBlbmVyZ3kgKHZcdTAwQjMpIGJlY2F1c2UgZmFzdGVyIGFpciBjYXJyaWVzIG1vcmUga2luZXRpYyBlbmVyZ3kgQU5EIG1vcmUgYWlyIGFycml2ZXMgZXZlcnkgc2Vjb25kIScsXG4gICAgXSxcbiAgICBmb3JtdWxhOiAnUG93ZXIgPSBDcCBcdTAwRDcgXHUwMEJEIFx1MDBENyBcdTAzQzEgXHUwMEQ3IChcdTAzQzAgXHUwMEI3IFJcdTAwQjIpIFx1MDBENyB2XHUwMEIzJyxcbiAgICB0aXA6ICdXaWRlciByb3RvcnMgZWFybiBodWdlIE1XaCBpbiBnZW50bGUgYnJlZXplc1x1MjAxNGp1c3Qgd2F0Y2ggeW91ciBnZWFyYm94IHdoZW4gd2ludGVyIGdhbGVzIGFycml2ZSEnLFxuICB9LFxuICBzdG9ybV9mZWF0aGVyaW5nOiB7XG4gICAgaWQ6ICdzdG9ybV9mZWF0aGVyaW5nJyxcbiAgICBleWVicm93OiAnU2FmZXR5IEVuZ2luZWVyaW5nIFx1MDBCNyBTdG9ybSBGZWF0aGVyaW5nJyxcbiAgICB0aXRsZTogJ0F1dG8tRmVhdGhlcmluZyBQcm90ZWN0cyB0aGUgR2VhcmJveCEnLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICdBIGdhbGUganVzdCBleGNlZWRlZCB5b3VyIEN1dC1PdXQgU3BlZWQhIFlvdXIgdHVyYmluZSBhdXRvbWF0aWNhbGx5IHJvdGF0ZWQgaXRzIGJsYWRlcyBlZGdlLW9uIGludG8gdGhlIHdpbmRcdTIwMTRhIHNhZmV0eSBtb3ZlIGNhbGxlZCBcImZlYXRoZXJpbmcuXCInLFxuICAgICAgJ0p1c3QgbGlrZSB0dXJuaW5nIGEga2F5YWsgcGFkZGxlIHNpZGV3YXlzIHRvIHNsaWNlIGNsZWFubHkgdGhyb3VnaCB3YXRlciwgZmVhdGhlcmVkIGJsYWRlcyBzaGVkIGRhbmdlcm91cyB3aW5kIGZvcmNlIHNvIHRoZSBnZWFyYm94IHN0YXlzIGNvb2wgYW5kIHVuYnJva2VuLicsXG4gICAgXSxcbiAgICBmb3JtdWxhOiAnV2luZCBTcGVlZCA+IEN1dC1PdXQgU3BlZWQgXHUyMTkyIFBpdGNoIHNsZXdzIHRvIDg4XHUwMEIwIChaZXJvIFN0cmVzcyknLFxuICAgIHRpcDogJ1NldCBDdXQtT3V0IFNwZWVkIHRvbyBoaWdoIGFuZCBzdG9ybXMgZGFtYWdlIHRoZSBnZWFyYm94OyBzZXQgaXQgdG9vIGxvdyBhbmQgeW91IG1pc3Mgc2FmZSBlbmVyZ3khJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBpbnRlcmZhY2UgVHV0b3JpYWxTdGVwRGVmIHtcbiAgc3RlcDogbnVtYmVyO1xuICB0YWc6IHN0cmluZztcbiAgdGV4dDogc3RyaW5nO1xuICBoaWdobGlnaHRDYXJkOiAnY2FyZC1waXRjaCcgfCAnY2FyZC1kaWFtZXRlcicgfCAnY2FyZC1jdXRvdXQnIHwgbnVsbDtcbn1cblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBEZWZbXSA9IFtcbiAge1xuICAgIHN0ZXA6IDAsXG4gICAgdGFnOiAnU3RlcCAxIG9mIDQgXHUwMEI3IFR1bmUgQmxhZGUgUGl0Y2gnLFxuICAgIHRleHQ6ICdGb2xsb3cgdGhlIGdsb3dpbmcgYXJyb3dzIG9uIHRoZSB0dXJiaW5lISBBZGp1c3QgQmxhZGUgUGl0Y2ggdW50aWwgRWZmaWNpZW5jeSAoQ3ApIGNsaW1icyBhYm92ZSA1MCUgbmVhciB0aGUgNTkuMyUgQmV0eiBMaW1pdC4nLFxuICAgIGhpZ2hsaWdodENhcmQ6ICdjYXJkLXBpdGNoJyxcbiAgfSxcbiAge1xuICAgIHN0ZXA6IDEsXG4gICAgdGFnOiAnU3RlcCAyIG9mIDQgXHUwMEI3IFNjYWxlIFJvdG9yIERpYW1ldGVyIChSXHUwMEIyKScsXG4gICAgdGV4dDogJ0dyZWF0IGFpcmZsb3chIE5vdyBzbGlkZSBSb3RvciBEaWFtZXRlciB1cCB0byA3NCBtIG9yIHdpZGVyIGFuZCB3YXRjaCBQb3dlciBPdXRwdXQganVtcCB3aXRoIHN3ZXB0IGFyZWEgKFx1MDNDMFJcdTAwQjIpLicsXG4gICAgaGlnaGxpZ2h0Q2FyZDogJ2NhcmQtZGlhbWV0ZXInLFxuICB9LFxuICB7XG4gICAgc3RlcDogMixcbiAgICB0YWc6ICdTdGVwIDMgb2YgNCBcdTAwQjcgU2V0IFN0b3JtIEN1dC1PdXQnLFxuICAgIHRleHQ6ICdXaW50ZXIgZ2FsZXMgY2FuIG92ZXJoZWF0IHRoZSBnZWFyYm94LiBBZGp1c3QgU3Rvcm0gQ3V0LU91dCBTcGVlZCAoYXJvdW5kIDE4XHUyMDEzMjAgbS9zKSBvciB0YXAgRmVhdGhlciB0byBzZWUgYmxhZGVzIHNsaWNlIHNhZmVseSB0aHJvdWdoIHdpbmQuJyxcbiAgICBoaWdobGlnaHRDYXJkOiAnY2FyZC1jdXRvdXQnLFxuICB9LFxuICB7XG4gICAgc3RlcDogMyxcbiAgICB0YWc6ICdTdGVwIDQgb2YgNCBcdTAwQjcgSGl0IHRoZSBBbm51YWwgTVdoIFRhcmdldCcsXG4gICAgdGV4dDogJ1lvdVxcJ3JlIHJlYWR5ISBLZWVwIHR1bmluZyBhY3Jvc3MgU3ByaW5nLCBTdW1tZXIsIEF1dHVtbiwgYW5kIFdpbnRlciB0byByZWFjaCA0LDIwMCBNV2ggYW5kIHVubG9jayBDYXBlIEdhbGUgSGVhZGxhbmQhJyxcbiAgICBoaWdobGlnaHRDYXJkOiBudWxsLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX0VOVFJJRVM6IEFycmF5PHsgdGVybTogc3RyaW5nOyBwbGFpbjogc3RyaW5nIH0+ID0gW1xuICB7XG4gICAgdGVybTogJ0JldHpcXCdzIExhdyAoNTkuMyUgTGltaXQpJyxcbiAgICBwbGFpbjpcbiAgICAgICdUaGUgcGh5c2ljcyBzcGVlZC1saW1pdCBvZiB3aW5kIHR1cmJpbmVzLiBTdG9wcGluZyAxMDAlIG9mIHRoZSBhaXIgYmxvY2tzIG5ldyB3aW5kIGZyb20gZW50ZXJpbmcsIHNvIGF0IG1vc3QgNTkuMyUgb2Ygd2luZCBlbmVyZ3kgY2FuIGJlIGNhcHR1cmVkLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQmxhZGUgUGl0Y2ggLyBUd2lzdCBBbmdsZScsXG4gICAgcGxhaW46XG4gICAgICAnSG93IHRpbHRlZCB0aGUgYmxhZGVzIGFyZSBpbnRvIHRoZSB3aW5kLiBMb3cgYW5nbGVzIGNhdGNoIG1vcmUgd2luZCAob3IgYmxvY2sgdG9vIG11Y2ghKSwgd2hpbGUgODhcdTAwQjBcdTIwMTM5MFx1MDBCMCB0dXJucyBibGFkZXMgZWRnZS1vbiAoXCJmZWF0aGVyZWRcIikgdG8gbGV0IHN0b3JtcyBwYXNzIHNhZmVseS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1N3ZXB0IEFyZWEgKFx1MDNDMFJcdTAwQjIpICYgQ3ViaWMgV2luZCAodlx1MDBCMyknLFxuICAgIHBsYWluOlxuICAgICAgJ1Bvd2VyIHNjYWxlcyB3aXRoIFJhZGl1cyBzcXVhcmVkIChSXHUwMEIyKSBhbmQgV2luZCBTcGVlZCBjdWJlZCAodlx1MDBCMykuIEEgMlx1MDBENyB3aWRlciByb3RvciBnaXZlcyA0XHUwMEQ3IHBvd2VyOyAyXHUwMEQ3IGZhc3RlciB3aW5kIGdpdmVzIDhcdTAwRDcgcG93ZXIhJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdDdXQtT3V0IFNwZWVkICYgRmVhdGhlcmluZycsXG4gICAgcGxhaW46XG4gICAgICAnVGhlIHdpbmQgc3BlZWQgd2hlcmUgdGhlIHR1cmJpbmUgYXV0b21hdGljYWxseSBmZWF0aGVycyBpdHMgYmxhZGVzIHRvIHplcm8tbGlmdCBzbyBzdG9ybSBndXN0cyBkb25cXCd0IG92ZXJsb2FkIHRoZSBnZWFyYm94LicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnTWVnYXdhdHQgKE1XKSB2cy4gTWVnYXdhdHQtaG91ciAoTVdoKScsXG4gICAgcGxhaW46XG4gICAgICAnTVcgbWVhc3VyZXMgaG93IGZhc3QgeW91IG1ha2UgZWxlY3RyaWNpdHkgcmlnaHQgbm93IChsaWtlIHNwZWVkKS4gTVdoIG1lYXN1cmVzIHRvdGFsIGVsZWN0cmljaXR5IGRlbGl2ZXJlZCBvdmVyIHRpbWUgKGxpa2UgZGlzdGFuY2UgdHJhdmVsZWQpLiAxLDAwMCBNV2ggcG93ZXJzIH4xMDAgaG9tZXMgZm9yIGEgeWVhciEnLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBBSVJfREVOU0lUWSwgQkVUWl9MSU1JVCwgU0lURVMsIFlFQVJfRFVSQVRJT05fU0VDT05EUyB9IGZyb20gJy4vY29uZmlnJztcbmltcG9ydCB0eXBlIHsgRmxvd1N0YXRlLCBTZWFzb25OYW1lLCBTaW1TdGF0ZSwgU2l0ZUNvbmZpZyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U2Vhc29uRnJvbURheShkYXlPZlllYXI6IG51bWJlcik6IHsgc2Vhc29uOiBTZWFzb25OYW1lOyBzZWFzb25JZHg6IG51bWJlcjsgZGF5SW5TZWFzb246IG51bWJlciB9IHtcbiAgY29uc3Qgd3JhcHBlZCA9ICgoZGF5T2ZZZWFyICUgMzY1KSArIDM2NSkgJSAzNjU7XG4gIGNvbnN0IHNlYXNvbklkeCA9IE1hdGgubWluKDMsIE1hdGguZmxvb3Iod3JhcHBlZCAvIDkxLjI1KSk7XG4gIGNvbnN0IG5hbWVzOiBTZWFzb25OYW1lW10gPSBbJ1NwcmluZycsICdTdW1tZXInLCAnQXV0dW1uJywgJ1dpbnRlciddO1xuICBjb25zdCBkYXlJblNlYXNvbiA9IE1hdGguZmxvb3Iod3JhcHBlZCAtIHNlYXNvbklkeCAqIDkxLjI1KSArIDE7XG4gIHJldHVybiB7IHNlYXNvbjogbmFtZXNbc2Vhc29uSWR4XSwgc2Vhc29uSWR4LCBkYXlJblNlYXNvbiB9O1xufVxuXG4vKipcbiAqIERldGVybWluaXN0aWMgc2Vhc29uYWwgd2luZCBzcGVlZCB3YXZlZm9ybSAobS9zKSB3aXRoIHBlcmlvZGljIGdhbGUgZnJvbnRzXG4gKiBzbyBwbGF5ZXJzIGNhbiBhbnRpY2lwYXRlIGFuZCBwcmVwYXJlIGZvciBzdG9ybXMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlV2luZEF0RGF5KHNpdGU6IFNpdGVDb25maWcsIGRheU9mWWVhcjogbnVtYmVyLCBzdG9ybU92ZXJyaWRlVGltZXI6IG51bWJlcik6IHtcbiAgd2luZFNwZWVkOiBudW1iZXI7XG4gIGlzU3Rvcm06IGJvb2xlYW47XG4gIGZvcmVjYXN0VGV4dDogc3RyaW5nO1xufSB7XG4gIGlmIChzdG9ybU92ZXJyaWRlVGltZXIgPiAwKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHdpbmRTcGVlZDogc2l0ZS5wZWFrR3VzdFdpbmQsXG4gICAgICBpc1N0b3JtOiB0cnVlLFxuICAgICAgZm9yZWNhc3RUZXh0OiAnR0FMRSBXQVJOSU5HIFx1MDBCNyBQZWFrIFN0b3JtIEZyb250IScsXG4gICAgfTtcbiAgfVxuXG4gIGNvbnN0IGQgPSAoKGRheU9mWWVhciAlIDM2NSkgKyAzNjUpICUgMzY1O1xuICBjb25zdCB0ID0gZCAvIDM2NTtcblxuICAvLyBTbW9vdGggaW50ZXJwb2xhdGlvbiBiZXR3ZWVuIDQgc2Vhc29uYWwgYmFzZSB3aW5kIHNwZWVkc1xuICBjb25zdCBzUG9zID0gdCAqIDQ7XG4gIGNvbnN0IGlkeDAgPSBNYXRoLmZsb29yKHNQb3MpICUgNDtcbiAgY29uc3QgaWR4MSA9IChpZHgwICsgMSkgJSA0O1xuICBjb25zdCBmcmFjID0gc1BvcyAtIE1hdGguZmxvb3Ioc1Bvcyk7XG4gIGNvbnN0IHNtb290aCA9IGZyYWMgKiBmcmFjICogKDMgLSAyICogZnJhYyk7XG4gIGNvbnN0IGJhc2VXaW5kID0gc2l0ZS5zZWFzb25CYXNlV2luZFtpZHgwXSAqICgxIC0gc21vb3RoKSArIHNpdGUuc2Vhc29uQmFzZVdpbmRbaWR4MV0gKiBzbW9vdGg7XG5cbiAgLy8gTmF0dXJhbCB3ZWF0aGVyIHdhdmVcbiAgY29uc3Qgd2VhdGhlcldhdmUgPVxuICAgIE1hdGguc2luKGQgKiAwLjE0NSkgKiAxLjkgK1xuICAgIE1hdGguc2luKGQgKiAwLjA2MiArIDEuNCkgKiAxLjQgK1xuICAgIE1hdGguY29zKGQgKiAwLjMxKSAqIDAuNjU7XG5cbiAgLy8gU2NoZWR1bGVkIHN0b3JtIGZyb250cyBpbiBsYXRlIEF1dHVtbiAofmRheSAyNDgpIGFuZCBtaWQgV2ludGVyICh+ZGF5IDMxOCksXG4gIC8vIHBsdXMgYW4gZWFybHkgbWlsZCBndXN0IGluIFNpdGUgMi8zIFNwcmluZyAofmRheSA3MilcbiAgY29uc3Qgc3Rvcm1DZW50ZXJzID0gc2l0ZS5pZCA9PT0gMCA/IFsyNTIsIDMyMl0gOiBbNzYsIDI0NSwgMzE2XTtcbiAgbGV0IHN0b3JtQm9vc3QgPSAwO1xuICBsZXQgdXBjb21pbmdTdG9ybSA9IGZhbHNlO1xuXG4gIGZvciAoY29uc3QgY2VudGVyIG9mIHN0b3JtQ2VudGVycykge1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmFicyhkIC0gY2VudGVyKTtcbiAgICBpZiAoZGlzdCA8IDE0KSB7XG4gICAgICBjb25zdCBiZWxsID0gTWF0aC5jb3MoKGRpc3QgLyAxNCkgKiAoTWF0aC5QSSAvIDIpKTtcbiAgICAgIHN0b3JtQm9vc3QgPSBNYXRoLm1heChzdG9ybUJvb3N0LCBiZWxsICogYmVsbCAqIChzaXRlLnBlYWtHdXN0V2luZCAtIGJhc2VXaW5kKSk7XG4gICAgfSBlbHNlIGlmIChjZW50ZXIgLSBkID4gMCAmJiBjZW50ZXIgLSBkIDwgMjgpIHtcbiAgICAgIHVwY29taW5nU3Rvcm0gPSB0cnVlO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHdpbmRTcGVlZCA9IE1hdGgubWF4KDMuMCwgYmFzZVdpbmQgKyB3ZWF0aGVyV2F2ZSArIHN0b3JtQm9vc3QpO1xuICBjb25zdCBpc1N0b3JtID0gd2luZFNwZWVkID49IHNpdGUuc2FmZUdhbGVMaW1pdCAtIDAuNTtcblxuICBsZXQgZm9yZWNhc3RUZXh0ID0gJ1N0ZWFkeSBDb2FzdGFsIEJyZWV6ZSc7XG4gIGlmIChpc1N0b3JtKSB7XG4gICAgZm9yZWNhc3RUZXh0ID0gJ0dBTEUgQUNUSVZFIFx1MDBCNyBDaGVjayBDdXQtT3V0ISc7XG4gIH0gZWxzZSBpZiAodXBjb21pbmdTdG9ybSkge1xuICAgIGZvcmVjYXN0VGV4dCA9ICdTdG9ybSBGcm9udCBBcHByb2FjaGluZyEnO1xuICB9IGVsc2UgaWYgKHdpbmRTcGVlZCA8IDcuNSkge1xuICAgIGZvcmVjYXN0VGV4dCA9ICdMaWdodCBTdW1tZXIgQnJlZXplJztcbiAgfSBlbHNlIGlmICh3aW5kU3BlZWQgPiAxNC41KSB7XG4gICAgZm9yZWNhc3RUZXh0ID0gJ1N0cm9uZyBPZmZzaG9yZSBXaW5kJztcbiAgfVxuXG4gIHJldHVybiB7IHdpbmRTcGVlZCwgaXNTdG9ybSwgZm9yZWNhc3RUZXh0IH07XG59XG5cbi8qKlxuICogT3B0aW1hbCBwaXRjaCBhbmdsZSBzaGlmdHMgZ2VudGx5IHdpdGggd2luZCBzcGVlZDpcbiAqIH44XHUwMEIwIGluIGdlbnRsZSB3aW5kcywgcmlzaW5nIHRvIH4xN1x1MDBCMCBpbiBzdHJvbmcgd2luZHMgYmVmb3JlIGN1dC1vdXQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlT3B0aW1hbFBpdGNoKHdpbmRTcGVlZDogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDQsIE1hdGgubWluKDI2LCB3aW5kU3BlZWQpKTtcbiAgcmV0dXJuIE1hdGgucm91bmQoNyArICgoY2xhbXBlZCAtIDQpIC8gMjIpICogMTEpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlSW5pdGlhbFNpbVN0YXRlKHNpdGVJbmRleDogbnVtYmVyLCB0dXRvcmlhbENvbXBsZXRlZDogYm9vbGVhbik6IFNpbVN0YXRlIHtcbiAgY29uc3Qgc2l0ZSA9IFNJVEVTW3NpdGVJbmRleF0gPz8gU0lURVNbMF07XG4gIGNvbnN0IGluaXRpYWxEYXkgPSAxMjtcbiAgY29uc3QgeyBzZWFzb24gfSA9IGdldFNlYXNvbkZyb21EYXkoaW5pdGlhbERheSk7XG4gIGNvbnN0IHsgd2luZFNwZWVkLCBpc1N0b3JtLCBmb3JlY2FzdFRleHQgfSA9IGNvbXB1dGVXaW5kQXREYXkoc2l0ZSwgaW5pdGlhbERheSwgMCk7XG4gIGNvbnN0IG9wdGltYWxQaXRjaERlZyA9IGNvbXB1dGVPcHRpbWFsUGl0Y2god2luZFNwZWVkKTtcblxuICAvLyBTdGFydCBTaXRlIDEgY2xlYXJseSBvZmYtb3B0aW1hbCAofjM0JSBDcCkgc28gdHVuaW5nIHBpdGNoIGdpdmVzIGEgZHJhbWF0aWMgQmV0eiBlZmZpY2llbmN5IGJvb3N0XG4gIGNvbnN0IHN0YXJ0UGl0Y2ggPSBzaXRlSW5kZXggPT09IDAgJiYgIXR1dG9yaWFsQ29tcGxldGVkID8gMzggOiBvcHRpbWFsUGl0Y2hEZWc7XG4gIGNvbnN0IHN0YXJ0RGlhID0gTWF0aC5taW4oc2l0ZS5tYXhEaWFtZXRlciwgTWF0aC5tYXgoc2l0ZS5taW5EaWFtZXRlciwgc2l0ZS5taW5EaWFtZXRlciArIDIwKSk7XG4gIGNvbnN0IHN0YXJ0Q3V0T3V0ID0gTWF0aC5yb3VuZChzaXRlLnNhZmVHYWxlTGltaXQgKyAxKTtcblxuICBjb25zdCBzdGF0ZTogU2ltU3RhdGUgPSB7XG4gICAgc2NyZWVuOiAndGl0bGUnLFxuICAgIHBhdXNlZDogZmFsc2UsXG4gICAgc2ltU3BlZWQ6IDEsXG4gICAgc2l0ZUluZGV4OiBzaXRlLmlkLFxuICAgIGRheU9mWWVhcjogaW5pdGlhbERheSxcbiAgICB5ZWFyTnVtYmVyOiAxLFxuICAgIHNlYXNvbixcbiAgICB3aW5kU3BlZWQsXG4gICAgZm9yZWNhc3RUZXh0LFxuICAgIGlzU3Rvcm0sXG4gICAgaXNGZWF0aGVyZWQ6IGZhbHNlLFxuICAgIGVmZmVjdGl2ZVBpdGNoRGVnOiBzdGFydFBpdGNoLFxuICAgIG9wdGltYWxQaXRjaERlZyxcbiAgICBpbmR1Y3Rpb25GYWN0b3I6IDAuMjIsXG4gICAgY3A6IDAuNDIsXG4gICAgZmxvd1N0YXRlOiAnc3BpbGxpbmcnLFxuICAgIHBvd2VyTVc6IDAsXG4gICAgc3dlcHRBcmVhTTI6IE1hdGguUEkgKiAoc3RhcnREaWEgLyAyKSAqKiAyLFxuICAgIHJwbTogOCxcbiAgICByb3RvckFuZ2xlUmFkOiAwLFxuICAgIGFubnVhbE1XaDogMCxcbiAgICB0b3RhbE1XaDogMCxcbiAgICBnZWFyYm94SGVhbHRoOiAxMDAsXG4gICAgZ2VhcmJveFN0cmVzczogMCxcbiAgICByZXBhaXJUaW1lcjogMCxcbiAgICB0dXRvcmlhbFN0ZXA6IHNpdGVJbmRleCA9PT0gMCAmJiAhdHV0b3JpYWxDb21wbGV0ZWQgPyAwIDogLTEsXG4gICAgY29udHJvbHM6IHtcbiAgICAgIHBpdGNoRGVnOiBzdGFydFBpdGNoLFxuICAgICAgZGlhbWV0ZXJNOiBzdGFydERpYSxcbiAgICAgIGN1dE91dFNwZWVkOiBzdGFydEN1dE91dCxcbiAgICAgIG1hbnVhbEZlYXRoZXI6IGZhbHNlLFxuICAgIH0sXG4gIH07XG5cbiAgZXZhbHVhdGVBZXJvZHluYW1pY3Moc3RhdGUsIHNpdGUsIDApO1xuICByZXR1cm4gc3RhdGU7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3RlcEV2ZW50cyB7XG4gIHllYXJDb21wbGV0ZWQ6IGJvb2xlYW47XG4gIGNvbXBsZXRlZFllYXJNV2g6IG51bWJlcjtcbiAgc2l0ZVRhcmdldEhpdDogYm9vbGVhbjtcbiAgZmVhdGhlclRvZ2dsZWRPbjogYm9vbGVhbjtcbiAgc3Rvcm1TdGFydGVkOiBib29sZWFuO1xuICBnZWFyYm94VHJpcHBlZDogYm9vbGVhbjtcbiAgaGl0QWlyQmxvY2thZ2U6IGJvb2xlYW47XG4gIGhpdE9wdGltYWxMb2NrOiBib29sZWFuO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVBZXJvZHluYW1pY3Moc3RhdGU6IFNpbVN0YXRlLCBzaXRlOiBTaXRlQ29uZmlnLCBkdDogbnVtYmVyKTogdm9pZCB7XG4gIGNvbnN0IHJhZGl1cyA9IHN0YXRlLmNvbnRyb2xzLmRpYW1ldGVyTSAvIDI7XG4gIHN0YXRlLnN3ZXB0QXJlYU0yID0gTWF0aC5QSSAqIHJhZGl1cyAqIHJhZGl1cztcbiAgc3RhdGUub3B0aW1hbFBpdGNoRGVnID0gY29tcHV0ZU9wdGltYWxQaXRjaChzdGF0ZS53aW5kU3BlZWQpO1xuXG4gIC8vIFN0b3JtIGF1dG8tZmVhdGhlcmluZyBjaGVja1xuICBjb25zdCBhdXRvRmVhdGhlciA9IHN0YXRlLndpbmRTcGVlZCA+IHN0YXRlLmNvbnRyb2xzLmN1dE91dFNwZWVkO1xuICBjb25zdCByZXBhaXJGZWF0aGVyID0gc3RhdGUucmVwYWlyVGltZXIgPiAwO1xuICBzdGF0ZS5pc0ZlYXRoZXJlZCA9IHN0YXRlLmNvbnRyb2xzLm1hbnVhbEZlYXRoZXIgfHwgYXV0b0ZlYXRoZXIgfHwgcmVwYWlyRmVhdGhlcjtcblxuICBjb25zdCB0YXJnZXRQaXRjaCA9IHN0YXRlLmlzRmVhdGhlcmVkID8gODggOiBzdGF0ZS5jb250cm9scy5waXRjaERlZztcbiAgaWYgKGR0ID4gMCkge1xuICAgIGNvbnN0IHNsZXdSYXRlID0gNTU7IC8vIGRlZ3JlZXMgcGVyIHNlY29uZFxuICAgIGNvbnN0IGRpZmYgPSB0YXJnZXRQaXRjaCAtIHN0YXRlLmVmZmVjdGl2ZVBpdGNoRGVnO1xuICAgIGNvbnN0IG1heFN0ZXAgPSBzbGV3UmF0ZSAqIGR0O1xuICAgIGlmIChNYXRoLmFicyhkaWZmKSA8PSBtYXhTdGVwKSB7XG4gICAgICBzdGF0ZS5lZmZlY3RpdmVQaXRjaERlZyA9IHRhcmdldFBpdGNoO1xuICAgIH0gZWxzZSB7XG4gICAgICBzdGF0ZS5lZmZlY3RpdmVQaXRjaERlZyArPSBNYXRoLnNpZ24oZGlmZikgKiBtYXhTdGVwO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBzdGF0ZS5lZmZlY3RpdmVQaXRjaERlZyA9IHRhcmdldFBpdGNoO1xuICB9XG5cbiAgLy8gTWFwIGVmZmVjdGl2ZSBwaXRjaCByZWxhdGl2ZSB0byBvcHRpbWFsIHBpdGNoIGludG8gYXhpYWwgaW5kdWN0aW9uIGZhY3RvciBhLlxuICAvLyBBdCBwaXRjaCA9PT0gb3B0aW1hbFBpdGNoRGVnID0+IGEgPSAxLzMgPT4gQ3AgcGVha3MgYXQgQmV0eiBsaW1pdCAofjU4LjIlIHByYWN0aWNhbCBpbiBzdHVkaW8pXG4gIC8vIFBpdGNoIDwgb3B0aW1hbFBpdGNoRGVnID0+IGhpZ2hlciBzb2xpZGl0eS9kcmFnID0+IGEgPiAxLzMgKGFpciBibG9ja2FnZSwgQmV0eiBkcm9wLW9mZiEpXG4gIC8vIFBpdGNoID4gb3B0aW1hbFBpdGNoRGVnID0+IGxvd2VyIGRyYWcgPT4gYSA8IDEvMyAoc3BpbGxpbmcgd2luZClcbiAgY29uc3QgcGl0Y2hEaWZmID0gc3RhdGUuZWZmZWN0aXZlUGl0Y2hEZWcgLSBzdGF0ZS5vcHRpbWFsUGl0Y2hEZWc7XG4gIGxldCBhOiBudW1iZXI7XG4gIGlmIChzdGF0ZS5lZmZlY3RpdmVQaXRjaERlZyA+PSA3OCkge1xuICAgIGEgPSAwLjAxO1xuICB9IGVsc2UgaWYgKHBpdGNoRGlmZiA8PSAwKSB7XG4gICAgLy8gTW92aW5nIHRvd2FyZCAwXHUwMEIwIGluY3JlYXNlcyBibG9ja2FnZSBzaGFycGx5IHRvd2FyZCBhID0gMC43OCAoZHJhbWF0aWMgQmV0eiBkcm9wLW9mZiEpXG4gICAgY29uc3QgcmF0aW8gPSBNYXRoLm1pbigxLCBNYXRoLmFicyhwaXRjaERpZmYpIC8gTWF0aC5tYXgoNywgc3RhdGUub3B0aW1hbFBpdGNoRGVnKSk7XG4gICAgYSA9IDEgLyAzICsgTWF0aC5wb3cocmF0aW8sIDAuODUpICogMC40ODtcbiAgfSBlbHNlIHtcbiAgICAvLyBNb3ZpbmcgdG93YXJkIDg4XHUwMEIwIHJlZHVjZXMgaW5kdWN0aW9uIG1vcmUgYnJpc2tseSBzbyAzOFx1MDBCMCBzaXRzIGFyb3VuZCB+MzIlIENwXG4gICAgY29uc3QgcmF0aW8gPSBNYXRoLm1pbigxLCBwaXRjaERpZmYgLyAoODggLSBzdGF0ZS5vcHRpbWFsUGl0Y2hEZWcpKTtcbiAgICBhID0gKDEgLyAzKSAqIE1hdGgucG93KDEgLSByYXRpbywgMi4zNSk7XG4gIH1cbiAgYSA9IE1hdGgubWF4KDAuMDEsIE1hdGgubWluKDAuODQsIGEpKTtcbiAgc3RhdGUuaW5kdWN0aW9uRmFjdG9yID0gYTtcblxuICAvLyBCZXR6J3MgTGF3OiBDcCA9IDQgKiBhICogKDEgLSBhKV4yIChwZWFrcyBhdCAxNi8yNyA9IDU5LjI2JSB3aGVuIGEgPSAxLzMpXG4gIC8vIEFwcGx5IGEgcmVhbGlzdGljIDAuOTg1IGJsYWRlLXRpcCBhZXJvZHluYW1pYyBmYWN0b3Igc28gcGxheWVycyBjYW4gcmVhY2ggNTguNCUgcmlnaHQgYmVuZWF0aCB0aGUgNTkuMyUgQmV0eiBjZWlsaW5nXG4gIGNvbnN0IHJhd0JldHpDcCA9IDQgKiBhICogKDEgLSBhKSAqICgxIC0gYSk7XG4gIGNvbnN0IGNwID0gc3RhdGUuZWZmZWN0aXZlUGl0Y2hEZWcgPj0gODAgPyAwIDogTWF0aC5taW4oQkVUWl9MSU1JVCAqIDAuOTg4LCByYXdCZXR6Q3AgKiAwLjk4OCk7XG4gIHN0YXRlLmNwID0gTWF0aC5tYXgoMCwgY3ApO1xuXG4gIC8vIEZsb3cgc3RhdGUgY2xhc3NpZmljYXRpb24gZm9yIHZpc3VhbCBzdHJlYW1saW5lcyAmIEhVRCBiYWRnZVxuICBsZXQgZmxvd1N0YXRlOiBGbG93U3RhdGUgPSAnb3B0aW1hbCc7XG4gIGlmIChzdGF0ZS5pc0ZlYXRoZXJlZCB8fCBzdGF0ZS5lZmZlY3RpdmVQaXRjaERlZyA+PSA3NSkge1xuICAgIGZsb3dTdGF0ZSA9ICdmZWF0aGVyZWQnO1xuICB9IGVsc2UgaWYgKGEgPiAwLjQyKSB7XG4gICAgZmxvd1N0YXRlID0gJ2Jsb2NraW5nJztcbiAgfSBlbHNlIGlmIChhIDwgMC4yNCkge1xuICAgIGZsb3dTdGF0ZSA9ICdzcGlsbGluZyc7XG4gIH0gZWxzZSB7XG4gICAgZmxvd1N0YXRlID0gJ29wdGltYWwnO1xuICB9XG4gIHN0YXRlLmZsb3dTdGF0ZSA9IGZsb3dTdGF0ZTtcblxuICAvLyBXaW5kIHBvd2VyIGZvcm11bGE6IFAgPSBDcCAqIDAuNSAqIHJobyAqIEEgKiB2XjMgKFdhdHRzIC0+IE1XKVxuICBjb25zdCB3aW5kUG93ZXJXYXR0cyA9IDAuNSAqIEFJUl9ERU5TSVRZICogc3RhdGUuc3dlcHRBcmVhTTIgKiBNYXRoLnBvdyhzdGF0ZS53aW5kU3BlZWQsIDMpO1xuICBjb25zdCByYXdNVyA9IChzdGF0ZS5jcCAqIHdpbmRQb3dlcldhdHRzKSAvIDFfMDAwXzAwMDtcbiAgLy8gU29mdCBnZW5lcmF0b3IgY2VpbGluZyBzY2FsZWQgdG8gcm90b3IgZGlhbWV0ZXIgc28gaHVnZSB0dXJiaW5lcyBjYW4gaGl0IDEwLTE1IE1XIGNsZWFubHlcbiAgY29uc3QgcmF0ZWRDYXBNVyA9IDAuMDAxNCAqIHN0YXRlLmNvbnRyb2xzLmRpYW1ldGVyTSAqIHN0YXRlLmNvbnRyb2xzLmRpYW1ldGVyTTtcbiAgc3RhdGUucG93ZXJNVyA9IHN0YXRlLnJlcGFpclRpbWVyID4gMCA/IDAgOiBNYXRoLm1pbihyYXRlZENhcE1XLCByYXdNVyk7XG5cbiAgLy8gVGFyZ2V0IHZpc3VhbCBSUE0gKGxhcmdlciByb3RvcnMgdHVybiBtb3JlIG1hamVzdGljYWxseSBhdCBsb3dlciBSUE0sIGZlYXRoZXJlZCBjb2FzdHMgbmVhciAwKVxuICBjb25zdCBzaXplRmFjdG9yID0gNzAgLyBNYXRoLm1heCg0MCwgc3RhdGUuY29udHJvbHMuZGlhbWV0ZXJNKTtcbiAgY29uc3QgdGFyZ2V0UnBtID0gc3RhdGUuaXNGZWF0aGVyZWRcbiAgICA/IDAuNFxuICAgIDogTWF0aC5tYXgoMiwgTWF0aC5taW4oMjgsIHN0YXRlLndpbmRTcGVlZCAqIDEuMTUgKiBzaXplRmFjdG9yICogKDAuNDUgKyBzdGF0ZS5jcCAqIDEuMikpKTtcblxuICBpZiAoZHQgPiAwKSB7XG4gICAgc3RhdGUucnBtICs9ICh0YXJnZXRScG0gLSBzdGF0ZS5ycG0pICogTWF0aC5taW4oMSwgZHQgKiAzLjUpO1xuICAgIHN0YXRlLnJvdG9yQW5nbGVSYWQgPSAoc3RhdGUucm90b3JBbmdsZVJhZCArIChzdGF0ZS5ycG0gKiAyICogTWF0aC5QSSAvIDYwKSAqIGR0KSAlIChNYXRoLlBJICogMik7XG4gIH0gZWxzZSB7XG4gICAgc3RhdGUucnBtID0gdGFyZ2V0UnBtO1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzdGVwU2ltdWxhdGlvbihcbiAgc3RhdGU6IFNpbVN0YXRlLFxuICBkdFJhdzogbnVtYmVyLFxuICBzdG9ybU92ZXJyaWRlVGltZXI6IG51bWJlcixcbik6IFN0ZXBFdmVudHMge1xuICBjb25zdCBldmVudHM6IFN0ZXBFdmVudHMgPSB7XG4gICAgeWVhckNvbXBsZXRlZDogZmFsc2UsXG4gICAgY29tcGxldGVkWWVhck1XaDogMCxcbiAgICBzaXRlVGFyZ2V0SGl0OiBmYWxzZSxcbiAgICBmZWF0aGVyVG9nZ2xlZE9uOiBmYWxzZSxcbiAgICBzdG9ybVN0YXJ0ZWQ6IGZhbHNlLFxuICAgIGdlYXJib3hUcmlwcGVkOiBmYWxzZSxcbiAgICBoaXRBaXJCbG9ja2FnZTogZmFsc2UsXG4gICAgaGl0T3B0aW1hbExvY2s6IGZhbHNlLFxuICB9O1xuXG4gIGNvbnN0IHNpdGUgPSBTSVRFU1tzdGF0ZS5zaXRlSW5kZXhdID8/IFNJVEVTWzBdO1xuICBjb25zdCBwcmV2RmVhdGhlcmVkID0gc3RhdGUuaXNGZWF0aGVyZWQ7XG4gIGNvbnN0IHByZXZTdG9ybSA9IHN0YXRlLmlzU3Rvcm07XG4gIGNvbnN0IHByZXZGbG93ID0gc3RhdGUuZmxvd1N0YXRlO1xuXG4gIC8vIEV2ZW4gb24gdGl0bGUgc2NyZWVuLCBhbmltYXRlIGdlbnRsZSBhbWJpZW50IHJvdGF0aW9uICYgYnJlZXplIHdpdGhvdXQgYWR2YW5jaW5nIGFubnVhbCBzY29yZVxuICBpZiAoc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgc3RhdGUucGF1c2VkKSB7XG4gICAgZXZhbHVhdGVBZXJvZHluYW1pY3Moc3RhdGUsIHNpdGUsIE1hdGgubWluKDAuMDUsIGR0UmF3KSk7XG4gICAgcmV0dXJuIGV2ZW50cztcbiAgfVxuXG4gIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4xLCBkdFJhdykgKiBzdGF0ZS5zaW1TcGVlZDtcblxuICBpZiAoc3RhdGUucmVwYWlyVGltZXIgPiAwKSB7XG4gICAgc3RhdGUucmVwYWlyVGltZXIgPSBNYXRoLm1heCgwLCBzdGF0ZS5yZXBhaXJUaW1lciAtIGR0KTtcbiAgICBpZiAoc3RhdGUucmVwYWlyVGltZXIgPT09IDApIHtcbiAgICAgIHN0YXRlLmdlYXJib3hIZWFsdGggPSAxMDA7XG4gICAgICBzdGF0ZS5nZWFyYm94U3RyZXNzID0gMDtcbiAgICB9XG4gIH1cblxuICAvLyBBZHZhbmNlIGNhbGVuZGFyXG4gIGNvbnN0IGRheXNQZXJTZWNvbmQgPSAzNjUgLyBZRUFSX0RVUkFUSU9OX1NFQ09ORFM7XG4gIGNvbnN0IHByZXZEYXkgPSBzdGF0ZS5kYXlPZlllYXI7XG4gIHN0YXRlLmRheU9mWWVhciArPSBkYXlzUGVyU2Vjb25kICogZHQ7XG5cbiAgY29uc3QgeyBzZWFzb24gfSA9IGdldFNlYXNvbkZyb21EYXkoc3RhdGUuZGF5T2ZZZWFyKTtcbiAgc3RhdGUuc2Vhc29uID0gc2Vhc29uO1xuXG4gIGNvbnN0IHdpbmRJbmZvID0gY29tcHV0ZVdpbmRBdERheShzaXRlLCBzdGF0ZS5kYXlPZlllYXIsIHN0b3JtT3ZlcnJpZGVUaW1lcik7XG4gIHN0YXRlLndpbmRTcGVlZCA9IHdpbmRJbmZvLndpbmRTcGVlZDtcbiAgc3RhdGUuaXNTdG9ybSA9IHdpbmRJbmZvLmlzU3Rvcm07XG4gIHN0YXRlLmZvcmVjYXN0VGV4dCA9IHdpbmRJbmZvLmZvcmVjYXN0VGV4dDtcblxuICBldmFsdWF0ZUFlcm9keW5hbWljcyhzdGF0ZSwgc2l0ZSwgZHQpO1xuXG4gIC8vIEFjY3VtdWxhdGUgQW5udWFsIE1XaDogMSBzaW11bGF0ZWQgZGF5ID0gMjQgaG91cnMgb2YgcHJvZHVjdGlvblxuICBjb25zdCBzaW11bGF0ZWRIb3VycyA9IGRheXNQZXJTZWNvbmQgKiBkdCAqIDI0O1xuICBjb25zdCBkZWx0YU1XaCA9IHN0YXRlLnBvd2VyTVcgKiBzaW11bGF0ZWRIb3VycztcbiAgc3RhdGUuYW5udWFsTVdoICs9IGRlbHRhTVdoO1xuICBzdGF0ZS50b3RhbE1XaCArPSBkZWx0YU1XaDtcblxuICAvLyBHZWFyYm94IHN0cmVzcyAmIGhlYWx0aCBkdXJpbmcgdW5mZWF0aGVyZWQgZ2FsZXNcbiAgLy8gTGFyZ2VyIHJvdG9ycyBleHBlcmllbmNlIHNsaWdodGx5IGhpZ2hlciBzdHJ1Y3R1cmFsIHRvcnF1ZSBpbiBoaWdoIHdpbmRzXG4gIGNvbnN0IHNpemVTdHJlc3NCaWFzID0gKHN0YXRlLmNvbnRyb2xzLmRpYW1ldGVyTSAtIHNpdGUubWluRGlhbWV0ZXIpICogMC4wMjU7XG4gIGNvbnN0IHNhZmVUaHJlc2hvbGQgPSBzaXRlLnNhZmVHYWxlTGltaXQgLSBzaXplU3RyZXNzQmlhcztcblxuICBpZiAoIXN0YXRlLmlzRmVhdGhlcmVkICYmIHN0YXRlLndpbmRTcGVlZCA+IHNhZmVUaHJlc2hvbGQpIHtcbiAgICBjb25zdCBleGNlc3MgPSBzdGF0ZS53aW5kU3BlZWQgLSBzYWZlVGhyZXNob2xkO1xuICAgIGNvbnN0IGJsb2NrYWdlTXVsdGlwbGllciA9IHN0YXRlLmZsb3dTdGF0ZSA9PT0gJ2Jsb2NraW5nJyA/IDEuNDUgOiAxLjA7XG4gICAgY29uc3QgdGFyZ2V0U3RyZXNzID0gTWF0aC5taW4oMTAwLCAoMjUgKyBleGNlc3MgKiAxNCkgKiBibG9ja2FnZU11bHRpcGxpZXIpO1xuICAgIHN0YXRlLmdlYXJib3hTdHJlc3MgKz0gKHRhcmdldFN0cmVzcyAtIHN0YXRlLmdlYXJib3hTdHJlc3MpICogTWF0aC5taW4oMSwgZHQgKiA0KTtcbiAgICBjb25zdCBkYW1hZ2VSYXRlID0gKDIuOCArIGV4Y2VzcyAqIDIuMSkgKiBibG9ja2FnZU11bHRpcGxpZXI7XG4gICAgc3RhdGUuZ2VhcmJveEhlYWx0aCA9IE1hdGgubWF4KDAsIHN0YXRlLmdlYXJib3hIZWFsdGggLSBkYW1hZ2VSYXRlICogZHQpO1xuXG4gICAgaWYgKHN0YXRlLmdlYXJib3hIZWFsdGggPD0gMCAmJiBzdGF0ZS5yZXBhaXJUaW1lciA8PSAwKSB7XG4gICAgICBzdGF0ZS5yZXBhaXJUaW1lciA9IDQuNTtcbiAgICAgIGV2ZW50cy5nZWFyYm94VHJpcHBlZCA9IHRydWU7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIHN0YXRlLmdlYXJib3hTdHJlc3MgPSBNYXRoLm1heCgwLCBzdGF0ZS5nZWFyYm94U3RyZXNzIC0gMzIgKiBkdCk7XG4gICAgLy8gR2VudGxlIG1haW50ZW5hbmNlIHJlY292ZXJ5IHdoZW4gcnVubmluZyBzYWZlbHlcbiAgICBpZiAoc3RhdGUucmVwYWlyVGltZXIgPD0gMCAmJiBzdGF0ZS5nZWFyYm94SGVhbHRoIDwgMTAwKSB7XG4gICAgICBzdGF0ZS5nZWFyYm94SGVhbHRoID0gTWF0aC5taW4oMTAwLCBzdGF0ZS5nZWFyYm94SGVhbHRoICsgMS44ICogZHQpO1xuICAgIH1cbiAgfVxuXG4gIC8vIENoZWNrIGRpc2NyZXRlIGV2ZW50c1xuICBpZiAoIXByZXZGZWF0aGVyZWQgJiYgc3RhdGUuaXNGZWF0aGVyZWQgJiYgc3RhdGUud2luZFNwZWVkID4gc3RhdGUuY29udHJvbHMuY3V0T3V0U3BlZWQpIHtcbiAgICBldmVudHMuZmVhdGhlclRvZ2dsZWRPbiA9IHRydWU7XG4gIH1cbiAgaWYgKCFwcmV2U3Rvcm0gJiYgc3RhdGUuaXNTdG9ybSkge1xuICAgIGV2ZW50cy5zdG9ybVN0YXJ0ZWQgPSB0cnVlO1xuICB9XG4gIGlmIChwcmV2RmxvdyAhPT0gJ2Jsb2NraW5nJyAmJiBzdGF0ZS5mbG93U3RhdGUgPT09ICdibG9ja2luZycgJiYgc3RhdGUud2luZFNwZWVkID49IDYuNSkge1xuICAgIGV2ZW50cy5oaXRBaXJCbG9ja2FnZSA9IHRydWU7XG4gIH1cbiAgaWYgKHByZXZGbG93ICE9PSAnb3B0aW1hbCcgJiYgc3RhdGUuZmxvd1N0YXRlID09PSAnb3B0aW1hbCcgJiYgc3RhdGUuY3AgPj0gMC41Mikge1xuICAgIGV2ZW50cy5oaXRPcHRpbWFsTG9jayA9IHRydWU7XG4gIH1cblxuICAvLyBZZWFyIHJvbGxvdmVyXG4gIGlmIChzdGF0ZS5kYXlPZlllYXIgPj0gMzY1ICYmIHByZXZEYXkgPCAzNjUpIHtcbiAgICBldmVudHMueWVhckNvbXBsZXRlZCA9IHRydWU7XG4gICAgZXZlbnRzLmNvbXBsZXRlZFllYXJNV2ggPSBNYXRoLnJvdW5kKHN0YXRlLmFubnVhbE1XaCk7XG4gICAgZXZlbnRzLnNpdGVUYXJnZXRIaXQgPSBzdGF0ZS5hbm51YWxNV2ggPj0gc2l0ZS50YXJnZXRNV2g7XG4gICAgc3RhdGUuZGF5T2ZZZWFyIC09IDM2NTtcbiAgICBzdGF0ZS55ZWFyTnVtYmVyICs9IDE7XG4gICAgc3RhdGUuYW5udWFsTVdoID0gMDtcbiAgfVxuXG4gIHJldHVybiBldmVudHM7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgU0lURVMgfSBmcm9tICcuLi9jb25maWcnO1xuaW1wb3J0IHR5cGUgeyBTaW1TdGF0ZSB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFN0cmVhbVBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIGJhc2VZOiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHNwZWVkTXVsdDogbnVtYmVyO1xuICBzd2lybFBoYXNlOiBudW1iZXI7XG4gIHRyYWlsOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+O1xufVxuXG5leHBvcnQgY2xhc3MgV2luZFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBiZ0ltYWdlPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHN0b3JtVmVpbD86IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgZmxvd0dmeD86IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB0dXJiaW5lR2Z4PzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGd1aWRlR2Z4PzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHJhZGl1c0xhYmVsPzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZ3VpZGVMYWJlbD86IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGZsb3dTdGF0dXNMYWJlbD86IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgcGFydGljbGVzOiBTdHJlYW1QYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgYWN0aXZlU2l0ZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzaW1TdGF0ZT86IFNpbVN0YXRlO1xuICBwcml2YXRlIG9uU2NlbmVSZWFkeT86ICgpID0+IHZvaWQ7XG5cbiAgLy8gQ29tcHV0ZWQgcmVzcG9uc2l2ZSB0dXJiaW5lIGFuY2hvciBpbiBzY3JlZW4gcGl4ZWxzXG4gIHByaXZhdGUgaHViWCA9IDQ4MDtcbiAgcHJpdmF0ZSBodWJZID0gMzAwO1xuICBwcml2YXRlIGJhc2VZID0gNTQwO1xuICBwcml2YXRlIHJvdG9yUmFkaXVzUHggPSAxMTA7XG4gIHByaXZhdGUgcHVsc2VUaW1lID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1dpbmRTY2VuZScgfSk7XG4gIH1cblxuICBzZXRCaW5kaW5ncyhzdGF0ZTogU2ltU3RhdGUsIG9uUmVhZHk6ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVN0YXRlID0gc3RhdGU7XG4gICAgdGhpcy5vblNjZW5lUmVhZHkgPSBvblJlYWR5O1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHNpdGUgb2YgU0lURVMpIHtcbiAgICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoc2l0ZS5iZ0tleSkpIHtcbiAgICAgICAgdGhpcy5sb2FkLmltYWdlKHNpdGUuYmdLZXksIHNpdGUuYmdQYXRoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVTaXRlSW5kZXggPSB0aGlzLnNpbVN0YXRlPy5zaXRlSW5kZXggPz8gMDtcbiAgICBjb25zdCBzaXRlID0gU0lURVNbdGhpcy5hY3RpdmVTaXRlSW5kZXhdID8/IFNJVEVTWzBdO1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgc2l0ZS5iZ0tleSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLnN0b3JtVmVpbCA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKDAsIDAsIDEwMCwgMTAwLCAweDBiMWYzMywgMClcbiAgICAgIC5zZXRPcmlnaW4oMCwgMClcbiAgICAgIC5zZXREZXB0aCgxKTtcblxuICAgIHRoaXMuZmxvd0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMyk7XG4gICAgdGhpcy50dXJiaW5lR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLmd1aWRlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg3KTtcblxuICAgIHRoaXMucmFkaXVzTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6ICcjZTBmOWZmJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSgxMCwyNiw0NCwwLjcyKScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMyB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoOCk7XG5cbiAgICB0aGlzLmd1aWRlTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzM0ZTg5ZScsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoOCwyNCw0MCwwLjgyKScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogOCwgeTogNCB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoOSk7XG5cbiAgICB0aGlzLmZsb3dTdGF0dXNMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSgxMCwyNiw0NCwwLjc2KScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogOCwgeTogMyB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoOCk7XG5cbiAgICB0aGlzLmluaXRQYXJ0aWNsZXMoKTtcbiAgICB0aGlzLmxheW91dFNjZW5lKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIGNvbnN0IG9uUmVzaXplID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dFNjZW5lKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgb25SZXNpemUpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICB9KTtcblxuICAgIHRoaXMub25TY2VuZVJlYWR5Py4oKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdFBhcnRpY2xlcygpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMzYwLCB0aGlzLnNjYWxlLndpZHRoKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMzYwLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICBjb25zdCBjb3VudCA9IDQ4O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgeUJhbmQgPSBoICogKDAuMTQgKyAoaSAvIGNvdW50KSAqIDAuNjIpO1xuICAgICAgY29uc3QgeCA9IE1hdGgucmFuZG9tKCkgKiB3O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHk6IHlCYW5kLFxuICAgICAgICBiYXNlWTogeUJhbmQsXG4gICAgICAgIHZ4OiAxNDAsXG4gICAgICAgIHZ5OiAwLFxuICAgICAgICBzcGVlZE11bHQ6IDAuODUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgc3dpcmxQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICB0cmFpbDogW10sXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxheW91dFNjZW5lKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDMyMCwgd2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgzMjAsIGhlaWdodCk7XG5cbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICBjb25zdCB0ZXhXID0gdGhpcy5iZ0ltYWdlLndpZHRoIHx8IDIwNDg7XG4gICAgICBjb25zdCB0ZXhIID0gdGhpcy5iZ0ltYWdlLmhlaWdodCB8fCAxMDI0O1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3IC8gdGV4VywgaCAvIHRleEgpO1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMikuc2V0U2NhbGUoc2NhbGUpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0b3JtVmVpbCkge1xuICAgICAgdGhpcy5zdG9ybVZlaWwuc2V0UG9zaXRpb24oMCwgMCkuc2V0U2l6ZSh3LCBoKTtcbiAgICB9XG5cbiAgICBjb25zdCBzaXRlID0gU0lURVNbdGhpcy5hY3RpdmVTaXRlSW5kZXhdID8/IFNJVEVTWzBdO1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoID4gdztcbiAgICAvLyBQbGFudCBvbnNob3JlIHR1cmJpbmVzIHNvbGlkbHkgb24gdGhlIGxlZnQtY2VudGVyIGNvYXN0YWwgYmx1ZmY7IG9mZnNob3JlIHR1cmJpbmUgc2xpZ2h0bHkgbW9yZSBjZW50ZXJlZCBvdmVyIHRoZSBzd2VsbHNcbiAgICB0aGlzLmh1YlggPSBpc1BvcnRyYWl0ID8gdyAqIDAuNSA6IHNpdGUuaXNPZmZzaG9yZSA/IHcgKiAwLjM2IDogdyAqIDAuMjc7XG4gICAgY29uc3QgdG9wU2FmZSA9IGlzUG9ydHJhaXQgPyAyODUgOiBoIDwgNDUwID8gNjQgOiAxNTU7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IGlzUG9ydHJhaXQgPyAyMjUgOiBoIDwgNDUwID8gODYgOiAxMjg7XG4gICAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDE0MCwgaCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcblxuICAgIHRoaXMuaHViWSA9IHRvcFNhZmUgKyB1c2FibGVIICogKGlzUG9ydHJhaXQgPyAwLjQ0IDogMC4zOSk7XG4gICAgdGhpcy5iYXNlWSA9IE1hdGgubWluKGggLSBib3R0b21TYWZlIC0gNiwgdGhpcy5odWJZICsgdXNhYmxlSCAqIDAuNjIpO1xuXG4gICAgLy8gUmUtZGlzdHJpYnV0ZSBwYXJ0aWNsZSBiYXNlIGhlaWdodHMgdG8gc3BhbiBhcm91bmQgdGhlIGh1YlxuICAgIGNvbnN0IGNvdW50ID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgZnJhYyA9IGkgLyBNYXRoLm1heCgxLCBjb3VudCAtIDEpO1xuICAgICAgdGhpcy5wYXJ0aWNsZXNbaV0uYmFzZVkgPSB0b3BTYWZlICogMC43MiArIGZyYWMgKiAodXNhYmxlSCAqIDEuMDIpO1xuICAgIH1cbiAgfVxuXG4gIHN5bmNTaXRlVmlzdWFsKHNpdGVJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYWN0aXZlU2l0ZUluZGV4ID09PSBzaXRlSW5kZXgpIHJldHVybjtcbiAgICB0aGlzLmFjdGl2ZVNpdGVJbmRleCA9IHNpdGVJbmRleDtcbiAgICBjb25zdCBzaXRlID0gU0lURVNbc2l0ZUluZGV4XSA/PyBTSVRFU1swXTtcbiAgICBpZiAodGhpcy5iZ0ltYWdlICYmIHRoaXMudGV4dHVyZXMuZXhpc3RzKHNpdGUuYmdLZXkpKSB7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0VGV4dHVyZShzaXRlLmJnS2V5KTtcbiAgICAgIHRoaXMubGF5b3V0U2NlbmUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YU1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGF0ZSA9IHRoaXMuc2ltU3RhdGU7XG4gICAgaWYgKCFzdGF0ZSkgcmV0dXJuO1xuXG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YU1zIC8gMTAwMCk7XG4gICAgdGhpcy5wdWxzZVRpbWUgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5hY3RpdmVTaXRlSW5kZXggIT09IHN0YXRlLnNpdGVJbmRleCkge1xuICAgICAgdGhpcy5zeW5jU2l0ZVZpc3VhbChzdGF0ZS5zaXRlSW5kZXgpO1xuICAgIH1cblxuICAgIGNvbnN0IHNpdGUgPSBTSVRFU1tzdGF0ZS5zaXRlSW5kZXhdID8/IFNJVEVTWzBdO1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gaCA+IHc7XG4gICAgY29uc3QgbWF4UmFkaXVzUHggPSBNYXRoLm1pbihcbiAgICAgIGlzUG9ydHJhaXQgPyB3ICogMC4yNyA6IHcgKiAwLjE2LFxuICAgICAgKHRoaXMuYmFzZVkgLSB0aGlzLmh1YlkpICogMC43OCxcbiAgICAgIDE0OCxcbiAgICApO1xuICAgIGNvbnN0IG1pblJhZGl1c1B4ID0gbWF4UmFkaXVzUHggKiAwLjQyO1xuICAgIGNvbnN0IGRpYU5vcm0gPSAoc3RhdGUuY29udHJvbHMuZGlhbWV0ZXJNIC0gNDApIC8gMTAwOyAvLyA0MG0uLjE0MG1cbiAgICB0aGlzLnJvdG9yUmFkaXVzUHggPSBtaW5SYWRpdXNQeCArIE1hdGgubWF4KDAsIE1hdGgubWluKDEsIGRpYU5vcm0pKSAqIChtYXhSYWRpdXNQeCAtIG1pblJhZGl1c1B4KTtcblxuICAgIC8vIFN1YnRsZSBzdG9ybSBza3kgZGFya2VuaW5nXG4gICAgaWYgKHRoaXMuc3Rvcm1WZWlsKSB7XG4gICAgICBjb25zdCBzdG9ybUFscGhhID0gc3RhdGUuaXNTdG9ybSA/IDAuMzIgOiBNYXRoLm1heCgwLCAoc3RhdGUud2luZFNwZWVkIC0gMTQpIC8gMjIpICogMC4yMjtcbiAgICAgIHRoaXMuc3Rvcm1WZWlsLnNldEZpbGxTdHlsZSgweDA5MWMzMCwgc3Rvcm1BbHBoYSk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVBbmREcmF3U3RyZWFtbGluZXMoc3RhdGUsIGR0LCB3KTtcbiAgICB0aGlzLmRyYXdUdXJiaW5lKHN0YXRlLCBzaXRlKTtcbiAgICB0aGlzLmRyYXdHdWlkZXMoc3RhdGUsIHNpdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVBbmREcmF3U3RyZWFtbGluZXMoc3RhdGU6IFNpbVN0YXRlLCBkdDogbnVtYmVyLCB3OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnZnggPSB0aGlzLmZsb3dHZng7XG4gICAgaWYgKCFnZngpIHJldHVybjtcbiAgICBnZnguY2xlYXIoKTtcblxuICAgIGNvbnN0IHIgPSB0aGlzLnJvdG9yUmFkaXVzUHg7XG4gICAgY29uc3QgaHggPSB0aGlzLmh1Ylg7XG4gICAgY29uc3QgaHkgPSB0aGlzLmh1Ylk7XG4gICAgY29uc3QgYmFzZVNwZWVkUHggPSA5NSArIHN0YXRlLndpbmRTcGVlZCAqIDIyO1xuXG4gICAgLy8gQ29sb3Igc3RyZWFtbGluZXMgYnkgYWVyb2R5bmFtaWMgZmxvdyBzdGF0ZVxuICAgIGxldCBsaW5lQ29sb3IgPSAweDU2ZjBkODtcbiAgICBpZiAoc3RhdGUuZmxvd1N0YXRlID09PSAnYmxvY2tpbmcnKSBsaW5lQ29sb3IgPSAweGY4NzE3MTtcbiAgICBlbHNlIGlmIChzdGF0ZS5mbG93U3RhdGUgPT09ICdzcGlsbGluZycpIGxpbmVDb2xvciA9IDB4ZmJiZjI0O1xuICAgIGVsc2UgaWYgKHN0YXRlLmZsb3dTdGF0ZSA9PT0gJ2ZlYXRoZXJlZCcpIGxpbmVDb2xvciA9IDB4YmFlNmZkO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBkeCA9IHAueCAtIGh4O1xuICAgICAgY29uc3QgZHkgPSBwLnkgLSBoeTtcbiAgICAgIGNvbnN0IGluRGlza1kgPSBNYXRoLmFicyhkeSkgPCByICogMS4xNTtcbiAgICAgIGxldCB0YXJnZXRWeCA9IGJhc2VTcGVlZFB4ICogcC5zcGVlZE11bHQ7XG4gICAgICBsZXQgdGFyZ2V0VnkgPSAocC5iYXNlWSAtIHAueSkgKiAxLjY7XG5cbiAgICAgIGlmIChzdGF0ZS5mbG93U3RhdGUgPT09ICdibG9ja2luZycgJiYgZHggPiAtciAqIDEuNiAmJiBkeCA8IHIgKiAyLjggJiYgaW5EaXNrWSkge1xuICAgICAgICAvLyBBaXIgcGlsZXMgdXAgaW4gZnJvbnQgb2YgYmxhZGVzIGFuZCBkZWZsZWN0cyBzaGFycGx5IG91dHdhcmQgKyBzd2lybHMgZG93bnN0cmVhbSAoQmV0eiBibG9ja2FnZSEpXG4gICAgICAgIGNvbnN0IHNpZ25ZID0gZHkgPj0gMCA/IDEgOiAtMTtcbiAgICAgICAgaWYgKGR4IDwgciAqIDAuMikge1xuICAgICAgICAgIHRhcmdldFZ4ICo9IDAuMzI7XG4gICAgICAgICAgdGFyZ2V0VnkgPSBzaWduWSAqIGJhc2VTcGVlZFB4ICogMC41MjtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0YXJnZXRWeCAqPSAwLjQ4O1xuICAgICAgICAgIHRhcmdldFZ5ID0gTWF0aC5zaW4odGhpcy5wdWxzZVRpbWUgKiA3ICsgcC5zd2lybFBoYXNlICsgZHggKiAwLjA1KSAqIDk1ICsgc2lnblkgKiAzMjtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChzdGF0ZS5mbG93U3RhdGUgPT09ICdvcHRpbWFsJyAmJiBkeCA+IC1yICogMC42ICYmIGR4IDwgciAqIDMuNCAmJiBpbkRpc2tZKSB7XG4gICAgICAgIC8vIENsYXNzaWMgQmV0eiBzdHJlYW10dWJlOiB3aW5kIHNsb3dzIHNtb290aGx5IGJ5IH4xLzMgdGhyb3VnaCB0aGUgcm90b3IgYW5kIGV4cGFuZHMgZ2VudGx5XG4gICAgICAgIGNvbnN0IHNpZ25ZID0gZHkgPj0gMCA/IDEgOiAtMTtcbiAgICAgICAgdGFyZ2V0VnggKj0gMC42NjtcbiAgICAgICAgdGFyZ2V0VnkgPSBzaWduWSAqIE1hdGgubWluKDI4LCAoTWF0aC5hYnMoZHkpIC8gcikgKiAyNCkgKyBNYXRoLnNpbih0aGlzLnB1bHNlVGltZSAqIDMgKyBwLnN3aXJsUGhhc2UpICogODtcbiAgICAgIH0gZWxzZSBpZiAoc3RhdGUuZmxvd1N0YXRlID09PSAnc3BpbGxpbmcnICYmIGR4ID4gLXIgKiAwLjMgJiYgZHggPCByICogMi40ICYmIGluRGlza1kpIHtcbiAgICAgICAgdGFyZ2V0VnggKj0gMC44NjtcbiAgICAgICAgdGFyZ2V0VnkgPSBNYXRoLnNpbih0aGlzLnB1bHNlVGltZSAqIDQgKyBwLnN3aXJsUGhhc2UpICogMTQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBDbGVhbiBhbWJpZW50IGxhbWluYXIgYnJlZXplXG4gICAgICAgIHRhcmdldFZ5ICs9IE1hdGguc2luKHRoaXMucHVsc2VUaW1lICogMiArIHAuc3dpcmxQaGFzZSArIHAueCAqIDAuMDA4KSAqIDEwO1xuICAgICAgfVxuXG4gICAgICBwLnZ4ICs9ICh0YXJnZXRWeCAtIHAudngpICogTWF0aC5taW4oMSwgZHQgKiA2KTtcbiAgICAgIHAudnkgKz0gKHRhcmdldFZ5IC0gcC52eSkgKiBNYXRoLm1pbigxLCBkdCAqIDYpO1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG5cbiAgICAgIHAudHJhaWwucHVzaCh7IHg6IHAueCwgeTogcC55IH0pO1xuICAgICAgaWYgKHAudHJhaWwubGVuZ3RoID4gMTYpIHAudHJhaWwuc2hpZnQoKTtcblxuICAgICAgaWYgKHAueCA+IHcgKyA0MCkge1xuICAgICAgICBwLnggPSAtMjUgLSBNYXRoLnJhbmRvbSgpICogNDA7XG4gICAgICAgIHAueSA9IHAuYmFzZVk7XG4gICAgICAgIHAudHJhaWwgPSBbXTtcbiAgICAgIH1cblxuICAgICAgaWYgKHAudHJhaWwubGVuZ3RoID49IDIpIHtcbiAgICAgICAgY29uc3QgaXNBZmZlY3RlZCA9IGR4ID4gLXIgKiAxLjQgJiYgZHggPCByICogNC41ICYmIGluRGlza1k7XG4gICAgICAgIGNvbnN0IHN0cm9rZUNvbG9yID0gaXNBZmZlY3RlZCA/IGxpbmVDb2xvciA6IDB4MGYzYjVjO1xuICAgICAgICBjb25zdCBhbHBoYSA9IGlzQWZmZWN0ZWQgPyAwLjg4IDogMC4yODtcbiAgICAgICAgY29uc3Qgd2lkdGggPSBpc0FmZmVjdGVkID8gMi44IDogMS43O1xuXG4gICAgICAgIGdmeC5saW5lU3R5bGUod2lkdGgsIHN0cm9rZUNvbG9yLCBhbHBoYSk7XG4gICAgICAgIGdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgZ2Z4Lm1vdmVUbyhwLnRyYWlsWzBdLngsIHAudHJhaWxbMF0ueSk7XG4gICAgICAgIGZvciAobGV0IGogPSAxOyBqIDwgcC50cmFpbC5sZW5ndGg7IGorKykge1xuICAgICAgICAgIGdmeC5saW5lVG8ocC50cmFpbFtqXS54LCBwLnRyYWlsW2pdLnkpO1xuICAgICAgICB9XG4gICAgICAgIGdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAgICAgLy8gRHJhdyBjcmlzcCB2ZWN0b3IgY2hldnJvbiBhcnJvdyBhdCBoZWFkIG9mIHN0cmVhbWxpbmVcbiAgICAgICAgY29uc3QgYW5nbGUgPSBNYXRoLmF0YW4yKHAudnksIHAudngpO1xuICAgICAgICBjb25zdCBoZWFkTGVuID0gaXNBZmZlY3RlZCA/IDggOiA2O1xuICAgICAgICBnZngubGluZVN0eWxlKHdpZHRoLCBzdHJva2VDb2xvciwgTWF0aC5taW4oMSwgYWxwaGEgKyAwLjE0KSk7XG4gICAgICAgIGdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgZ2Z4Lm1vdmVUbyhwLnggLSBNYXRoLmNvcyhhbmdsZSAtIDAuNSkgKiBoZWFkTGVuLCBwLnkgLSBNYXRoLnNpbihhbmdsZSAtIDAuNSkgKiBoZWFkTGVuKTtcbiAgICAgICAgZ2Z4LmxpbmVUbyhwLngsIHAueSk7XG4gICAgICAgIGdmeC5saW5lVG8ocC54IC0gTWF0aC5jb3MoYW5nbGUgKyAwLjUpICogaGVhZExlbiwgcC55IC0gTWF0aC5zaW4oYW5nbGUgKyAwLjUpICogaGVhZExlbik7XG4gICAgICAgIGdmeC5zdHJva2VQYXRoKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VHVyYmluZShzdGF0ZTogU2ltU3RhdGUsIHNpdGU6IHsgaXNPZmZzaG9yZTogYm9vbGVhbiB9KTogdm9pZCB7XG4gICAgY29uc3QgZ2Z4ID0gdGhpcy50dXJiaW5lR2Z4O1xuICAgIGlmICghZ2Z4KSByZXR1cm47XG4gICAgZ2Z4LmNsZWFyKCk7XG5cbiAgICAvLyBTdWJ0bGUgbWVjaGFuaWNhbCB2aWJyYXRpb24gd2hlbiBnZWFyYm94IHN0cmVzcyBpcyBlbGV2YXRlZFxuICAgIGNvbnN0IHNoYWtlQW1wID0gc3RhdGUuZ2VhcmJveFN0cmVzcyA+IDI1ID8gKChzdGF0ZS5nZWFyYm94U3RyZXNzIC0gMjUpIC8gNzUpICogMy41IDogMDtcbiAgICBjb25zdCBzeCA9IHNoYWtlQW1wID4gMCA/IE1hdGguc2luKHRoaXMucHVsc2VUaW1lICogNTUpICogc2hha2VBbXAgOiAwO1xuICAgIGNvbnN0IHN5ID0gc2hha2VBbXAgPiAwID8gTWF0aC5jb3ModGhpcy5wdWxzZVRpbWUgKiA0OCkgKiBzaGFrZUFtcCA6IDA7XG5cbiAgICBjb25zdCBoeCA9IHRoaXMuaHViWCArIHN4O1xuICAgIGNvbnN0IGh5ID0gdGhpcy5odWJZICsgc3k7XG4gICAgY29uc3QgYnkgPSB0aGlzLmJhc2VZO1xuICAgIGNvbnN0IHIgPSB0aGlzLnJvdG9yUmFkaXVzUHg7XG5cbiAgICAvLyAxLiBEYXNoZWQgYWVyb2R5bmFtaWMgc3dlcHQtYXJlYSBjaXJjbGUgKHNob3dzIFJeMiBzY2FsZSEpXG4gICAgY29uc3Qgc2VnbWVudHMgPSA0ODtcbiAgICBjb25zdCByaW5nQ29sb3IgPVxuICAgICAgc3RhdGUuZmxvd1N0YXRlID09PSAnb3B0aW1hbCdcbiAgICAgICAgPyAweDM0ZTg5ZVxuICAgICAgICA6IHN0YXRlLmZsb3dTdGF0ZSA9PT0gJ2Jsb2NraW5nJ1xuICAgICAgICA/IDB4Zjg3MTcxXG4gICAgICAgIDogc3RhdGUuZmxvd1N0YXRlID09PSAnZmVhdGhlcmVkJ1xuICAgICAgICA/IDB4MzhlMGY1XG4gICAgICAgIDogMHhmYmJmMjQ7XG4gICAgZ2Z4LmxpbmVTdHlsZSgxLjgsIHJpbmdDb2xvciwgMC40Mik7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzZWdtZW50czsgaSArPSAyKSB7XG4gICAgICBjb25zdCBhMCA9IChpIC8gc2VnbWVudHMpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBhMSA9ICgoaSArIDEpIC8gc2VnbWVudHMpICogTWF0aC5QSSAqIDI7XG4gICAgICBnZnguYmVnaW5QYXRoKCk7XG4gICAgICBnZnguYXJjKGh4LCBoeSwgciwgYTAsIGExLCBmYWxzZSk7XG4gICAgICBnZnguc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIDIuIEZvdW5kYXRpb24gKE9mZnNob3JlIHllbGxvdy1zdHJpcGVkIG1vbm9waWxlIHZzIE9uc2hvcmUgY29uY3JldGUgcGxpbnRoKVxuICAgIGlmIChzaXRlLmlzT2Zmc2hvcmUpIHtcbiAgICAgIGdmeC5maWxsU3R5bGUoMHhmNTllMGIsIDEpO1xuICAgICAgZ2Z4LmZpbGxSZWN0KGh4IC0gMTUsIGJ5IC0gMjYsIDMwLCAzNik7XG4gICAgICBnZnguZmlsbFN0eWxlKDB4MWUyOTNiLCAxKTtcbiAgICAgIGdmeC5maWxsUmVjdChoeCAtIDE1LCBieSAtIDE0LCAzMCwgNik7XG4gICAgICAvLyBXYXRlciBmb2FtIHNwbGFzaCBhcm91bmQgbW9ub3BpbGVcbiAgICAgIGdmeC5saW5lU3R5bGUoMi41LCAweGUwZjlmZiwgMC44KTtcbiAgICAgIGdmeC5iZWdpblBhdGgoKTtcbiAgICAgIGdmeC5tb3ZlVG8oaHggLSAyNiwgYnkgKyAxMCk7XG4gICAgICBnZngubGluZVRvKGh4ICsgMjYsIGJ5ICsgMTApO1xuICAgICAgZ2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgZ2Z4LmZpbGxTdHlsZSgweDY0NzQ4YiwgMSk7XG4gICAgICBnZnguZmlsbFJvdW5kZWRSZWN0KGh4IC0gMjIsIGJ5IC0gOCwgNDQsIDE0LCA0KTtcbiAgICAgIGdmeC5maWxsU3R5bGUoMHg5NGEzYjgsIDEpO1xuICAgICAgZ2Z4LmZpbGxSZWN0KGh4IC0gMTgsIGJ5IC0gMTIsIDM2LCA1KTtcbiAgICB9XG5cbiAgICAvLyAzLiBUYXBlcmVkIFR1YnVsYXIgVG93ZXIgKGNyaXNwIHZlY3RvciBzaWxob3VldHRlIHdpdGggc3VubGl0IGhpZ2hsaWdodClcbiAgICBjb25zdCB0b3BIYWxmVyA9IDc7XG4gICAgY29uc3QgYm90SGFsZlcgPSAxNDtcbiAgICBnZnguZmlsbFN0eWxlKDB4ZTJlZGY1LCAxKTtcbiAgICBnZnguYmVnaW5QYXRoKCk7XG4gICAgZ2Z4Lm1vdmVUbyhoeCAtIHRvcEhhbGZXLCBoeSk7XG4gICAgZ2Z4LmxpbmVUbyhoeCArIHRvcEhhbGZXLCBoeSk7XG4gICAgZ2Z4LmxpbmVUbyhoeCArIGJvdEhhbGZXLCBieSAtIDgpO1xuICAgIGdmeC5saW5lVG8oaHggLSBib3RIYWxmVywgYnkgLSA4KTtcbiAgICBnZnguY2xvc2VQYXRoKCk7XG4gICAgZ2Z4LmZpbGxQYXRoKCk7XG5cbiAgICAvLyBUb3dlciBzaGFkb3cgZWRnZSBvbiByaWdodCBzaWRlXG4gICAgZ2Z4LmZpbGxTdHlsZSgweGI2Y2NkZSwgMSk7XG4gICAgZ2Z4LmJlZ2luUGF0aCgpO1xuICAgIGdmeC5tb3ZlVG8oaHggKyAyLCBoeSk7XG4gICAgZ2Z4LmxpbmVUbyhoeCArIHRvcEhhbGZXLCBoeSk7XG4gICAgZ2Z4LmxpbmVUbyhoeCArIGJvdEhhbGZXLCBieSAtIDgpO1xuICAgIGdmeC5saW5lVG8oaHggKyA1LCBieSAtIDgpO1xuICAgIGdmeC5jbG9zZVBhdGgoKTtcbiAgICBnZnguZmlsbFBhdGgoKTtcblxuICAgIGdmeC5saW5lU3R5bGUoMS41LCAweDMzNGU2OCwgMC43KTtcbiAgICBnZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gNC4gTmFjZWxsZSAoZ2VhcmJveCBob3VzaW5nIGJlaGluZCBodWIpXG4gICAgY29uc3QgbmFjZWxsZUhlYXQgPSBNYXRoLm1pbigxLCBzdGF0ZS5nZWFyYm94U3RyZXNzIC8gOTApO1xuICAgIGNvbnN0IG5hY2VsbGVDb2xvciA9IG5hY2VsbGVIZWF0ID4gMC4zNSA/IDB4ZmNhNWE1IDogMHhmMWY3ZmI7XG4gICAgZ2Z4LmZpbGxTdHlsZShuYWNlbGxlQ29sb3IsIDEpO1xuICAgIGdmeC5maWxsUm91bmRlZFJlY3QoaHggLSAxMCwgaHkgLSAxMSwgMzQsIDIyLCA2KTtcbiAgICBnZngubGluZVN0eWxlKDEuOCwgMHgzMzRlNjgsIDAuODUpO1xuICAgIGdmeC5zdHJva2VSb3VuZGVkUmVjdChoeCAtIDEwLCBoeSAtIDExLCAzNCwgMjIsIDYpO1xuXG4gICAgLy8gR2VhcmJveCBoZWF0IGdsb3cgcHVsc2UgaWYgc3RyZXNzZWRcbiAgICBpZiAoc3RhdGUuZ2VhcmJveFN0cmVzcyA+IDI1KSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuMjUgKyAwLjM1ICogTWF0aC5hYnMoTWF0aC5zaW4odGhpcy5wdWxzZVRpbWUgKiA5KSk7XG4gICAgICBnZnguZmlsbFN0eWxlKDB4ZWY0NDQ0LCBwdWxzZSk7XG4gICAgICBnZnguZmlsbENpcmNsZShoeCArIDgsIGh5LCAxOCk7XG4gICAgfVxuXG4gICAgLy8gU3RhdHVzIExFRCBvbiBuYWNlbGxlXG4gICAgY29uc3QgbGVkQ29sb3IgPVxuICAgICAgc3RhdGUucmVwYWlyVGltZXIgPiAwXG4gICAgICAgID8gMHhlZjQ0NDRcbiAgICAgICAgOiBzdGF0ZS5pc0ZlYXRoZXJlZFxuICAgICAgICA/IDB4MzhlMGY1XG4gICAgICAgIDogc3RhdGUuZ2VhcmJveFN0cmVzcyA+IDMwXG4gICAgICAgID8gMHhmNTllMGJcbiAgICAgICAgOiAweDM0ZTg5ZTtcbiAgICBnZnguZmlsbFN0eWxlKGxlZENvbG9yLCAxKTtcbiAgICBnZnguZmlsbENpcmNsZShoeCArIDE2LCBoeSAtIDE0LCAzLjUpO1xuXG4gICAgLy8gNS4gVGhyZWUgQXJ0aWN1bGF0ZWQgQWVyb2R5bmFtaWMgQmxhZGVzXG4gICAgLy8gQXBwYXJlbnQgYmxhZGUgY2hvcmQgd2lkdGggbmFycm93cyB2aXN1YWxseSBhcyBwaXRjaCBhcHByb2FjaGVzIDkwXHUwMEIwIChmZWF0aGVyZWQgZWRnZS1vbiEpXG4gICAgY29uc3QgcGl0Y2hSYWQgPSBQaGFzZXIuTWF0aC5EZWdUb1JhZChzdGF0ZS5lZmZlY3RpdmVQaXRjaERlZyk7XG4gICAgY29uc3QgY2hvcmRGYWN0b3IgPSBNYXRoLm1heCgwLjI0LCBNYXRoLmNvcyhwaXRjaFJhZCAqIDAuODgpKTtcbiAgICBjb25zdCBtYXhDaG9yZCA9IE1hdGgubWF4KDksIHIgKiAwLjE0NSkgKiBjaG9yZEZhY3RvcjtcblxuICAgIGZvciAobGV0IGIgPSAwOyBiIDwgMzsgYisrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IHN0YXRlLnJvdG9yQW5nbGVSYWQgKyAoYiAqIE1hdGguUEkgKiAyKSAvIDM7XG4gICAgICBjb25zdCBjb3NBID0gTWF0aC5jb3MoYW5nbGUpO1xuICAgICAgY29uc3Qgc2luQSA9IE1hdGguc2luKGFuZ2xlKTtcbiAgICAgIGNvbnN0IHBlcnBYID0gLXNpbkE7XG4gICAgICBjb25zdCBwZXJwWSA9IGNvc0E7XG5cbiAgICAgIGNvbnN0IHJvb3RYID0gaHggKyBjb3NBICogMTA7XG4gICAgICBjb25zdCByb290WSA9IGh5ICsgc2luQSAqIDEwO1xuICAgICAgY29uc3QgbWlkWCA9IGh4ICsgY29zQSAqIChyICogMC4zNCk7XG4gICAgICBjb25zdCBtaWRZID0gaHkgKyBzaW5BICogKHIgKiAwLjM0KTtcbiAgICAgIGNvbnN0IHRpcFggPSBoeCArIGNvc0EgKiByO1xuICAgICAgY29uc3QgdGlwWSA9IGh5ICsgc2luQSAqIHI7XG5cbiAgICAgIGNvbnN0IHAxeCA9IHJvb3RYICsgcGVycFggKiAobWF4Q2hvcmQgKiAwLjQ1KTtcbiAgICAgIGNvbnN0IHAxeSA9IHJvb3RZICsgcGVycFkgKiAobWF4Q2hvcmQgKiAwLjQ1KTtcbiAgICAgIGNvbnN0IHAyeCA9IG1pZFggKyBwZXJwWCAqIG1heENob3JkO1xuICAgICAgY29uc3QgcDJ5ID0gbWlkWSArIHBlcnBZICogbWF4Q2hvcmQ7XG4gICAgICBjb25zdCBwM3ggPSB0aXBYICsgcGVycFggKiAobWF4Q2hvcmQgKiAwLjE2KTtcbiAgICAgIGNvbnN0IHAzeSA9IHRpcFkgKyBwZXJwWSAqIChtYXhDaG9yZCAqIDAuMTYpO1xuICAgICAgY29uc3QgcDR4ID0gdGlwWCAtIHBlcnBYICogKG1heENob3JkICogMC4xMik7XG4gICAgICBjb25zdCBwNHkgPSB0aXBZIC0gcGVycFkgKiAobWF4Q2hvcmQgKiAwLjEyKTtcbiAgICAgIGNvbnN0IHA1eCA9IG1pZFggLSBwZXJwWCAqIChtYXhDaG9yZCAqIDAuMzIpO1xuICAgICAgY29uc3QgcDV5ID0gbWlkWSAtIHBlcnBZICogKG1heENob3JkICogMC4zMik7XG4gICAgICBjb25zdCBwNnggPSByb290WCAtIHBlcnBYICogKG1heENob3JkICogMC4zMik7XG4gICAgICBjb25zdCBwNnkgPSByb290WSAtIHBlcnBZICogKG1heENob3JkICogMC4zMik7XG5cbiAgICAgIC8vIEJsYWRlIGZpbGxcbiAgICAgIGdmeC5maWxsU3R5bGUoMHhmZmZmZmYsIDEpO1xuICAgICAgZ2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgZ2Z4Lm1vdmVUbyhwMXgsIHAxeSk7XG4gICAgICBnZngubGluZVRvKHAyeCwgcDJ5KTtcbiAgICAgIGdmeC5saW5lVG8ocDN4LCBwM3kpO1xuICAgICAgZ2Z4LmxpbmVUbyhwNHgsIHA0eSk7XG4gICAgICBnZngubGluZVRvKHA1eCwgcDV5KTtcbiAgICAgIGdmeC5saW5lVG8ocDZ4LCBwNnkpO1xuICAgICAgZ2Z4LmNsb3NlUGF0aCgpO1xuICAgICAgZ2Z4LmZpbGxQYXRoKCk7XG5cbiAgICAgIC8vIEFlcm9keW5hbWljIHJlZCBzYWZldHkgdGlwIHN0cmlwZVxuICAgICAgY29uc3Qgc3RyaXBlU3RhcnQgPSByICogMC44NDtcbiAgICAgIGNvbnN0IHN4MSA9IGh4ICsgY29zQSAqIHN0cmlwZVN0YXJ0ICsgcGVycFggKiAobWF4Q2hvcmQgKiAwLjM1KTtcbiAgICAgIGNvbnN0IHN5MSA9IGh5ICsgc2luQSAqIHN0cmlwZVN0YXJ0ICsgcGVycFkgKiAobWF4Q2hvcmQgKiAwLjM1KTtcbiAgICAgIGNvbnN0IHN4MiA9IGh4ICsgY29zQSAqIHN0cmlwZVN0YXJ0IC0gcGVycFggKiAobWF4Q2hvcmQgKiAwLjE4KTtcbiAgICAgIGNvbnN0IHN5MiA9IGh5ICsgc2luQSAqIHN0cmlwZVN0YXJ0IC0gcGVycFkgKiAobWF4Q2hvcmQgKiAwLjE4KTtcbiAgICAgIGdmeC5maWxsU3R5bGUoc3RhdGUuaXNGZWF0aGVyZWQgPyAweDM4ZTBmNSA6IDB4ZjQzZjVlLCAwLjkyKTtcbiAgICAgIGdmeC5iZWdpblBhdGgoKTtcbiAgICAgIGdmeC5tb3ZlVG8oc3gxLCBzeTEpO1xuICAgICAgZ2Z4LmxpbmVUbyhwM3gsIHAzeSk7XG4gICAgICBnZngubGluZVRvKHA0eCwgcDR5KTtcbiAgICAgIGdmeC5saW5lVG8oc3gyLCBzeTIpO1xuICAgICAgZ2Z4LmNsb3NlUGF0aCgpO1xuICAgICAgZ2Z4LmZpbGxQYXRoKCk7XG5cbiAgICAgIC8vIENyaXNwIG91dGxpbmVcbiAgICAgIGdmeC5saW5lU3R5bGUoMS40LCAweDI0M2I1MywgMC43OCk7XG4gICAgICBnZnguYmVnaW5QYXRoKCk7XG4gICAgICBnZngubW92ZVRvKHAxeCwgcDF5KTtcbiAgICAgIGdmeC5saW5lVG8ocDJ4LCBwMnkpO1xuICAgICAgZ2Z4LmxpbmVUbyhwM3gsIHAzeSk7XG4gICAgICBnZngubGluZVRvKHA0eCwgcDR5KTtcbiAgICAgIGdmeC5saW5lVG8ocDV4LCBwNXkpO1xuICAgICAgZ2Z4LmxpbmVUbyhwNngsIHA2eSk7XG4gICAgICBnZnguY2xvc2VQYXRoKCk7XG4gICAgICBnZnguc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIDYuIFNwaW5uZXIgTm9zZSBDb25lXG4gICAgZ2Z4LmZpbGxTdHlsZSgweGY4ZmFmYywgMSk7XG4gICAgZ2Z4LmZpbGxDaXJjbGUoaHgsIGh5LCAxMSk7XG4gICAgZ2Z4LmxpbmVTdHlsZSgyLCAweDFlM2E1ZiwgMC45KTtcbiAgICBnZnguc3Ryb2tlQ2lyY2xlKGh4LCBoeSwgMTEpO1xuICAgIGdmeC5maWxsU3R5bGUoMHgzOGUwZjUsIDAuOSk7XG4gICAgZ2Z4LmZpbGxDaXJjbGUoaHgsIGh5LCA0KTtcblxuICAgIC8vIFVwZGF0ZSBsaXZlIHJhZGl1cyAmIGRpYW1ldGVyIGFubm90YXRpb24gYXQgYm90dG9tIG9mIHN3ZXB0IHJpbmdcbiAgICBpZiAodGhpcy5yYWRpdXNMYWJlbCkge1xuICAgICAgY29uc3QgcmFkaXVzTSA9IE1hdGgucm91bmQoc3RhdGUuY29udHJvbHMuZGlhbWV0ZXJNIC8gMik7XG4gICAgICB0aGlzLnJhZGl1c0xhYmVsXG4gICAgICAgIC5zZXRUZXh0KGBEID0gJHtzdGF0ZS5jb250cm9scy5kaWFtZXRlck19bSAoUiA9ICR7cmFkaXVzTX1tKWApXG4gICAgICAgIC5zZXRQb3NpdGlvbihoeCwgaHkgKyByICsgMTYpXG4gICAgICAgIC5zZXRWaXNpYmxlKHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5mbG93U3RhdHVzTGFiZWwpIHtcbiAgICAgIGxldCBsYWJlbFRleHQgPSAnJztcbiAgICAgIGxldCBsYWJlbENvbG9yID0gJyMzNGU4OWUnO1xuICAgICAgaWYgKHN0YXRlLnJlcGFpclRpbWVyID4gMCkge1xuICAgICAgICBsYWJlbFRleHQgPSBgR0VBUkJPWCBSRVBBSVJJTkcgKCR7TWF0aC5jZWlsKHN0YXRlLnJlcGFpclRpbWVyKX1zKWA7XG4gICAgICAgIGxhYmVsQ29sb3IgPSAnI2Y4NzE3MSc7XG4gICAgICB9IGVsc2UgaWYgKHN0YXRlLmlzRmVhdGhlcmVkKSB7XG4gICAgICAgIGxhYmVsVGV4dCA9ICdGRUFUSEVSRUQgXHUwMEI3IFpFUk8gRFJBRyc7XG4gICAgICAgIGxhYmVsQ29sb3IgPSAnIzM4ZTBmNSc7XG4gICAgICB9IGVsc2UgaWYgKHN0YXRlLmZsb3dTdGF0ZSA9PT0gJ2Jsb2NraW5nJykge1xuICAgICAgICBsYWJlbFRleHQgPSAnQUlSIEJMT0NLRUQhIChCRVRaIERST1ApJztcbiAgICAgICAgbGFiZWxDb2xvciA9ICcjZmNhNWE1JztcbiAgICAgIH0gZWxzZSBpZiAoc3RhdGUuZmxvd1N0YXRlID09PSAnb3B0aW1hbCcpIHtcbiAgICAgICAgbGFiZWxUZXh0ID0gYE9QVElNQUwgRkxPVyBcdTAwQjcgJHsoc3RhdGUuY3AgKiAxMDApLnRvRml4ZWQoMSl9JSBDcGA7XG4gICAgICAgIGxhYmVsQ29sb3IgPSAnIzM0ZTg5ZSc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBsYWJlbFRleHQgPSAnU1BJTExJTkcgV0lORCBcdTAwQjcgTE9XRVIgUElUQ0gnO1xuICAgICAgICBsYWJlbENvbG9yID0gJyNmZGU2OGEnO1xuICAgICAgfVxuICAgICAgdGhpcy5mbG93U3RhdHVzTGFiZWxcbiAgICAgICAgLnNldFRleHQobGFiZWxUZXh0KVxuICAgICAgICAuc2V0Q29sb3IobGFiZWxDb2xvcilcbiAgICAgICAgLnNldFBvc2l0aW9uKGh4LCBoeSAtIHIgLSAxOClcbiAgICAgICAgLnNldFZpc2libGUoc3RhdGUuc2NyZWVuID09PSAncGxheWluZycpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0d1aWRlcyhzdGF0ZTogU2ltU3RhdGUsIHNpdGU6IHsgc2hvd1BpdGNoR3VpZGVzOiBib29sZWFuIH0pOiB2b2lkIHtcbiAgICBjb25zdCBnZnggPSB0aGlzLmd1aWRlR2Z4O1xuICAgIGlmICghZ2Z4KSByZXR1cm47XG4gICAgZ2Z4LmNsZWFyKCk7XG5cbiAgICBpZiAoIXNpdGUuc2hvd1BpdGNoR3VpZGVzIHx8IHN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHN0YXRlLmlzRmVhdGhlcmVkKSB7XG4gICAgICB0aGlzLmd1aWRlTGFiZWw/LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEdsb3dpbmcgb3B0aW1hbCBwaXRjaCBpbmRpY2F0b3IgYXJjIHRvIHRoZSBsZWZ0IG9mIHRoZSBodWIgaW4gU2l0ZSAxIHNhbmRib3ghXG4gICAgY29uc3QgYXJjWCA9IHRoaXMuaHViWCAtIHRoaXMucm90b3JSYWRpdXNQeCAtIDI2O1xuICAgIGNvbnN0IGFyY1kgPSB0aGlzLmh1Ylk7XG4gICAgY29uc3QgZGlmZiA9IHN0YXRlLmNvbnRyb2xzLnBpdGNoRGVnIC0gc3RhdGUub3B0aW1hbFBpdGNoRGVnO1xuICAgIGNvbnN0IGlzT3B0aW1hbCA9IE1hdGguYWJzKGRpZmYpIDw9IDM7XG4gICAgY29uc3QgcHVsc2UgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMucHVsc2VUaW1lICogNik7XG5cbiAgICBpZiAoYXJjWCA+IDQ2KSB7XG4gICAgICAvLyBEcmF3IGdsb3dpbmcgZGlyZWN0aW9uYWwgY2hldnJvbiBhcnJvd3Mgc2hvd2luZyB3aGljaCB3YXkgdG8gdHVuZSBwaXRjaFxuICAgICAgY29uc3QgY29sb3IgPSBpc09wdGltYWwgPyAweDM0ZTg5ZSA6IDB4MzhlMGY1O1xuICAgICAgZ2Z4LmxpbmVTdHlsZSgzLjIsIGNvbG9yLCBwdWxzZSk7XG5cbiAgICAgIGlmIChpc09wdGltYWwpIHtcbiAgICAgICAgLy8gQ3Jpc3AgZ2xvd2luZyBjaGVja21hcmsgcmluZ1xuICAgICAgICBnZnguc3Ryb2tlQ2lyY2xlKGFyY1gsIGFyY1ksIDE2KTtcbiAgICAgICAgZ2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICBnZngubW92ZVRvKGFyY1ggLSA3LCBhcmNZKTtcbiAgICAgICAgZ2Z4LmxpbmVUbyhhcmNYIC0gMiwgYXJjWSArIDYpO1xuICAgICAgICBnZngubGluZVRvKGFyY1ggKyA4LCBhcmNZIC0gNik7XG4gICAgICAgIGdmeC5zdHJva2VQYXRoKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBQb2ludCBsZWZ0IChkZWNyZWFzZSBwaXRjaCkgb3IgcmlnaHQgKGluY3JlYXNlIHBpdGNoKSB3aXRoIGRvdWJsZSBnbG93aW5nIGNoZXZyb25zXG4gICAgICAgIGNvbnN0IGRpciA9IGRpZmYgPiAwID8gLTEgOiAxOyAvLyBkaWZmID4gMCBtZWFucyBwaXRjaCBpcyB0b28gaGlnaCAtPiBsb3dlciBpdFxuICAgICAgICBmb3IgKGxldCBrID0gMDsgayA8IDI7IGsrKykge1xuICAgICAgICAgIGNvbnN0IG9mZnNldCA9IChrIC0gMC41KSAqIDEwICogZGlyICsgTWF0aC5zaW4odGhpcy5wdWxzZVRpbWUgKiA3KSAqIDMgKiBkaXI7XG4gICAgICAgICAgY29uc3QgY3ggPSBhcmNYICsgb2Zmc2V0O1xuICAgICAgICAgIGdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgICBnZngubW92ZVRvKGN4IC0gNyAqIGRpciwgYXJjWSAtIDkpO1xuICAgICAgICAgIGdmeC5saW5lVG8oY3ggKyAzICogZGlyLCBhcmNZKTtcbiAgICAgICAgICBnZngubGluZVRvKGN4IC0gNyAqIGRpciwgYXJjWSArIDkpO1xuICAgICAgICAgIGdmeC5zdHJva2VQYXRoKCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuZ3VpZGVMYWJlbCkge1xuICAgICAgICBjb25zdCB0ZXh0ID0gaXNPcHRpbWFsXG4gICAgICAgICAgPyBgT1BUSU1BTCAke3N0YXRlLm9wdGltYWxQaXRjaERlZ31cdTAwQjBgXG4gICAgICAgICAgOiBkaWZmID4gMFxuICAgICAgICAgID8gYFBJVENIIFx1MjIxMiAoJHtzdGF0ZS5vcHRpbWFsUGl0Y2hEZWd9XHUwMEIwKWBcbiAgICAgICAgICA6IGBQSVRDSCArICgke3N0YXRlLm9wdGltYWxQaXRjaERlZ31cdTAwQjApYDtcbiAgICAgICAgdGhpcy5ndWlkZUxhYmVsXG4gICAgICAgICAgLnNldFRleHQodGV4dClcbiAgICAgICAgICAuc2V0Q29sb3IoaXNPcHRpbWFsID8gJyMzNGU4OWUnIDogJyMzOGUwZjUnKVxuICAgICAgICAgIC5zZXRQb3NpdGlvbihhcmNYLCBhcmNZICsgMzApXG4gICAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZ3VpZGVMYWJlbD8uc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IERFRkFVTFRfU0FWRSwgU0lURVMgfSBmcm9tICcuL2NvbmZpZyc7XG5pbXBvcnQgdHlwZSB7IENvbmNlcHRJZCwgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnd2luZGJsYWRlX3NhdmVfdjEnO1xuXG5jb25zdCBWQUxJRF9DT05DRVBUUyA9IG5ldyBTZXQ8Q29uY2VwdElkPihbXG4gICd3ZWxjb21lX2JldHonLFxuICAnYWlyX2Jsb2NrYWdlJyxcbiAgJ3IyX3YzX3NjYWxpbmcnLFxuICAnc3Rvcm1fZmVhdGhlcmluZycsXG5dKTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8U2F2ZURhdGE+IHtcbiAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+IHwgbnVsbD4oU0FWRV9LRVksIG51bGwpO1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgIHJldHVybiBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgfVxuXG4gIGNvbnN0IHVubG9ja2VkU2l0ZXMgPSBBcnJheS5pc0FycmF5KHJhdy51bmxvY2tlZFNpdGVzKVxuICAgID8gQXJyYXkuZnJvbShcbiAgICAgICAgbmV3IFNldChcbiAgICAgICAgICByYXcudW5sb2NrZWRTaXRlcy5maWx0ZXIoXG4gICAgICAgICAgICAoaWQpOiBpZCBpcyBudW1iZXIgPT4gdHlwZW9mIGlkID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNJbnRlZ2VyKGlkKSAmJiBpZCA+PSAwICYmIGlkIDwgU0lURVMubGVuZ3RoLFxuICAgICAgICAgICksXG4gICAgICAgICksXG4gICAgICApXG4gICAgOiBbMF07XG4gIGlmICghdW5sb2NrZWRTaXRlcy5pbmNsdWRlcygwKSkgdW5sb2NrZWRTaXRlcy51bnNoaWZ0KDApO1xuXG4gIGNvbnN0IGJlc3RNV2hCeVNpdGU6IFJlY29yZDxudW1iZXIsIG51bWJlcj4gPSB7fTtcbiAgaWYgKHJhdy5iZXN0TVdoQnlTaXRlICYmIHR5cGVvZiByYXcuYmVzdE1XaEJ5U2l0ZSA9PT0gJ29iamVjdCcpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhyYXcuYmVzdE1XaEJ5U2l0ZSkpIHtcbiAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihrKTtcbiAgICAgIGlmIChOdW1iZXIuaXNJbnRlZ2VyKGlkeCkgJiYgaWR4ID49IDAgJiYgaWR4IDwgU0lURVMubGVuZ3RoICYmIHR5cGVvZiB2ID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUodikgJiYgdiA+PSAwKSB7XG4gICAgICAgIGJlc3RNV2hCeVNpdGVbaWR4XSA9IE1hdGgucm91bmQodik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3Qgc2VlbkNvbmNlcHRzID0gQXJyYXkuaXNBcnJheShyYXcuc2VlbkNvbmNlcHRzKVxuICAgID8gcmF3LnNlZW5Db25jZXB0cy5maWx0ZXIoKGMpOiBjIGlzIENvbmNlcHRJZCA9PiB0eXBlb2YgYyA9PT0gJ3N0cmluZycgJiYgVkFMSURfQ09OQ0VQVFMuaGFzKGMgYXMgQ29uY2VwdElkKSlcbiAgICA6IFtdO1xuXG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICB1bmxvY2tlZFNpdGVzLFxuICAgIGJlc3RNV2hCeVNpdGUsXG4gICAgc2VlbkNvbmNlcHRzLFxuICAgIHR1dG9yaWFsQ29tcGxldGVkOiBCb29sZWFuKHJhdy50dXRvcmlhbENvbXBsZXRlZCksXG4gIH07XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBwZXJzaXN0U2F2ZShkYXRhOiBTYXZlRGF0YSk6IFByb21pc2U8dm9pZD4ge1xuICBhd2FpdCBzYXZlU3RhdGUoU0FWRV9LRVksIGRhdGEpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYXR0YWNoQXV0b1NhdmUoZ2V0U2F2ZTogKCkgPT4gU2F2ZURhdGEpOiAoKSA9PiB2b2lkIHtcbiAgcmV0dXJuIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogZ2V0U2F2ZSgpIH0pLCB7IGludGVydmFsTXM6IDEyMDAwIH0pO1xufVxuIiwgImltcG9ydCB7IENPTkNFUFRTLCBHTE9TU0FSWV9FTlRSSUVTLCBTSVRFUywgVFVUT1JJQUxfU1RFUFMgfSBmcm9tICcuL2NvbmZpZyc7XG5pbXBvcnQgeyBnZXRTZWFzb25Gcm9tRGF5IH0gZnJvbSAnLi9waHlzaWNzJztcbmltcG9ydCB0eXBlIHsgQ29uY2VwdElkLCBTYXZlRGF0YSwgU2ltU3RhdGUsIFR1cmJpbmVDb250cm9scyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJQWN0aW9ucyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uQ29udHJvbENoYW5nZTogKHBhcnRpYWw6IFBhcnRpYWw8VHVyYmluZUNvbnRyb2xzPikgPT4gdm9pZDtcbiAgb25Ub2dnbGVTcGVlZDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVQYXVzZTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdFNpdGU6IChzaXRlSW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25Ta2lwVHV0b3JpYWw6ICgpID0+IHZvaWQ7XG4gIG9uTW9kYWxDbG9zZWQ6ICgpID0+IHZvaWQ7XG4gIG9uQ2xpY2tTZng6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBHYW1lVUkge1xuICBwcml2YXRlIGFjdGlvbnM6IFVJQWN0aW9ucztcbiAgcHJpdmF0ZSBtb2RhbE9wZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0VHV0b3JpYWxTdGVwID0gLTI7XG4gIHByaXZhdGUgbGFzdFNpdGVJbmRleCA9IC0xO1xuXG4gIC8vIENhY2hlZCBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHVpTGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktbGF5ZXInKSE7XG4gIHByaXZhdGUgbW9kYWxCYWNrZHJvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1iYWNrZHJvcCcpITtcbiAgcHJpdmF0ZSBtb2RhbENvbnRlbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtY29udGVudCcpITtcblxuICBwcml2YXRlIGh1ZFdpbmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXdpbmQnKSE7XG4gIHByaXZhdGUgaHVkV2luZFRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtd2luZC10YWcnKSE7XG4gIHByaXZhdGUgaHVkUG93ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXBvd2VyJykhO1xuICBwcml2YXRlIGh1ZFJwbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcnBtJykhO1xuICBwcml2YXRlIGh1ZENwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jcCcpITtcbiAgcHJpdmF0ZSBtZXRlckNwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldGVyLWNwJykhO1xuICBwcml2YXRlIGh1ZE13aCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbXdoJykhO1xuICBwcml2YXRlIGh1ZFllYXJEYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXllYXItZGF5JykhO1xuICBwcml2YXRlIG1ldGVyTXdoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldGVyLW13aCcpITtcbiAgcHJpdmF0ZSBodWRIZWFsdGggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWhlYWx0aCcpITtcbiAgcHJpdmF0ZSBodWRTdHJlc3NUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cmVzcy10YWcnKSE7XG4gIHByaXZhdGUgbWV0ZXJIZWFsdGggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0ZXItaGVhbHRoJykhO1xuXG4gIHByaXZhdGUgYmFubmVyU2l0ZU5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFubmVyLXNpdGUtbmFtZScpITtcbiAgcHJpdmF0ZSBiYW5uZXJGb3JlY2FzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYW5uZXItZm9yZWNhc3QnKSE7XG4gIHByaXZhdGUgYmFubmVyRmxvd0JhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhbm5lci1mbG93LWJhZGdlJykhO1xuXG4gIHByaXZhdGUgdHV0b3JpYWxCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFyJykhO1xuICBwcml2YXRlIHR1dFN0ZXBUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtdGFnJykhO1xuICBwcml2YXRlIHR1dFN0ZXBUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1zdGVwLXRleHQnKSE7XG4gIHByaXZhdGUgYnRuVHV0TmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHNsaWRlclBpdGNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1waXRjaCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsUGl0Y2ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXBpdGNoJykhO1xuICBwcml2YXRlIG9wdFBpdGNoSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvcHQtcGl0Y2gtaGludCcpITtcbiAgcHJpdmF0ZSBzbGlkZXJEaWFtZXRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItZGlhbWV0ZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHZhbERpYW1ldGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1kaWFtZXRlcicpITtcbiAgcHJpdmF0ZSBoaW50QXJlYSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoaW50LWFyZWEnKSE7XG4gIHByaXZhdGUgc2xpZGVyQ3V0b3V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1jdXRvdXQnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHZhbEN1dG91dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtY3V0b3V0JykhO1xuICBwcml2YXRlIGhpbnRDdXRvdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGludC1jdXRvdXQnKSE7XG4gIHByaXZhdGUgYnRuRmVhdGhlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZmVhdGhlcicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgYnRuU3BlZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNwZWVkJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUGF1c2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhdXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU2l0ZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNpdGVzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR3VpZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKGFjdGlvbnM6IFVJQWN0aW9ucykge1xuICAgIHRoaXMuYWN0aW9ucyA9IGFjdGlvbnM7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBzZXRSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdTdGFydCBFbmdpbmVlcmluZyBMYWInO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25TdGFydCgpO1xuICAgIH0pO1xuXG4gICAgLy8gUGl0Y2ggc2xpZGVyICYgc3RlcHBlcnNcbiAgICB0aGlzLnNsaWRlclBpdGNoLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uQ29udHJvbENoYW5nZSh7IHBpdGNoRGVnOiBOdW1iZXIodGhpcy5zbGlkZXJQaXRjaC52YWx1ZSkgfSk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BpdGNoLW1pbnVzJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbkNvbnRyb2xDaGFuZ2UoeyBwaXRjaERlZzogTWF0aC5tYXgoMCwgTnVtYmVyKHRoaXMuc2xpZGVyUGl0Y2gudmFsdWUpIC0gMikgfSk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BpdGNoLXBsdXMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25DbGlja1NmeCgpO1xuICAgICAgdGhpcy5hY3Rpb25zLm9uQ29udHJvbENoYW5nZSh7IHBpdGNoRGVnOiBNYXRoLm1pbig5MCwgTnVtYmVyKHRoaXMuc2xpZGVyUGl0Y2gudmFsdWUpICsgMikgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBEaWFtZXRlciBzbGlkZXIgJiBzdGVwcGVyc1xuICAgIHRoaXMuc2xpZGVyRGlhbWV0ZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25Db250cm9sQ2hhbmdlKHsgZGlhbWV0ZXJNOiBOdW1iZXIodGhpcy5zbGlkZXJEaWFtZXRlci52YWx1ZSkgfSk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RpYS1taW51cycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbkNsaWNrU2Z4KCk7XG4gICAgICBjb25zdCBtaW4gPSBOdW1iZXIodGhpcy5zbGlkZXJEaWFtZXRlci5taW4pO1xuICAgICAgdGhpcy5hY3Rpb25zLm9uQ29udHJvbENoYW5nZSh7IGRpYW1ldGVyTTogTWF0aC5tYXgobWluLCBOdW1iZXIodGhpcy5zbGlkZXJEaWFtZXRlci52YWx1ZSkgLSA0KSB9KTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlhLXBsdXMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25DbGlja1NmeCgpO1xuICAgICAgY29uc3QgbWF4ID0gTnVtYmVyKHRoaXMuc2xpZGVyRGlhbWV0ZXIubWF4KTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbkNvbnRyb2xDaGFuZ2UoeyBkaWFtZXRlck06IE1hdGgubWluKG1heCwgTnVtYmVyKHRoaXMuc2xpZGVyRGlhbWV0ZXIudmFsdWUpICsgNCkgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBDdXQtT3V0IHNsaWRlciAmIHN0ZXBwZXJzXG4gICAgdGhpcy5zbGlkZXJDdXRvdXQuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25Db250cm9sQ2hhbmdlKHsgY3V0T3V0U3BlZWQ6IE51bWJlcih0aGlzLnNsaWRlckN1dG91dC52YWx1ZSkgfSk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2N1dC1taW51cycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbkNsaWNrU2Z4KCk7XG4gICAgICB0aGlzLmFjdGlvbnMub25Db250cm9sQ2hhbmdlKHsgY3V0T3V0U3BlZWQ6IE1hdGgubWF4KDE0LCBOdW1iZXIodGhpcy5zbGlkZXJDdXRvdXQudmFsdWUpIC0gMSkgfSk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2N1dC1wbHVzJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbkNvbnRyb2xDaGFuZ2UoeyBjdXRPdXRTcGVlZDogTWF0aC5taW4oMzAsIE51bWJlcih0aGlzLnNsaWRlckN1dG91dC52YWx1ZSkgKyAxKSB9KTtcbiAgICB9KTtcblxuICAgIC8vIE1hbnVhbCBmZWF0aGVyIHRvZ2dsZVxuICAgIHRoaXMuYnRuRmVhdGhlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbkNsaWNrU2Z4KCk7XG4gICAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmJ0bkZlYXRoZXIuY2xhc3NMaXN0LmNvbnRhaW5zKCdhY3RpdmUnKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbkNvbnRyb2xDaGFuZ2UoeyBtYW51YWxGZWF0aGVyOiAhYWN0aXZlIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gVG9wIGJhciB1dGlsaXR5IGJ1dHRvbnNcbiAgICB0aGlzLmJ0blNwZWVkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblRvZ2dsZVNwZWVkKCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5QYXVzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbkNsaWNrU2Z4KCk7XG4gICAgICB0aGlzLmFjdGlvbnMub25Ub2dnbGVQYXVzZSgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblRvZ2dsZU11dGUoKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0blR1dE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25DbGlja1NmeCgpO1xuICAgICAgdGhpcy5hY3Rpb25zLm9uU2tpcFR1dG9yaWFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBiaW5kTW9kYWxCdXR0b25zKGdldFN0YXRlOiAoKSA9PiBTaW1TdGF0ZSwgZ2V0U2F2ZTogKCkgPT4gU2F2ZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blNpdGVzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuc2hvd1NpdGVzTW9kYWwoZ2V0U3RhdGUoKSwgZ2V0U2F2ZSgpKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0bkd1aWRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuc2hvd0d1aWRlTW9kYWwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHNob3dHYW1lcGxheSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnVpTGF5ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBpc01vZGFsT3BlbigpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tb2RhbE9wZW47XG4gIH1cblxuICBjbG9zZU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxDb250ZW50LmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMuYWN0aW9ucy5vbk1vZGFsQ2xvc2VkKCk7XG4gIH1cblxuICBzaG93Q29uY2VwdE1vZGFsKGNvbmNlcHRJZDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgY29uc3QgaW5mbyA9IENPTkNFUFRTW2NvbmNlcHRJZF07XG4gICAgaWYgKCFpbmZvKSByZXR1cm47XG4gICAgdGhpcy5tb2RhbE9wZW4gPSB0cnVlO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsQ29udGVudC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZFwiPlxuICAgICAgICA8aW1nIGNsYXNzPVwibW9kYWwtcG9ydHJhaXRcIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9lbmdpbmVlcl9wb3J0cmFpdC5wbmdcIiBhbHQ9XCJFbmdpbmVlciBNYXlhXCIgLz5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXllYnJvd1wiPiR7aW5mby5leWVicm93fTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtpbmZvLnRpdGxlfTwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAke2luZm8ucGFyYWdyYXBocy5tYXAoKHApID0+IGA8cD4ke3B9PC9wPmApLmpvaW4oJycpfVxuICAgICAgICA8ZGl2IGNsYXNzPVwiZm9ybXVsYS1ib3hcIj4ke2luZm8uZm9ybXVsYX08L2Rpdj5cbiAgICAgICAgPHAgc3R5bGU9XCJjb2xvcjojNmVlN2I3OyBmb250LXdlaWdodDo3MDA7XCI+RW5naW5lZXIgVGlwOiAke2luZm8udGlwfTwvcD5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cIm1vZGFsLW9rLWJ0blwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj5Hb3QgSXQhPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1vay1idG4nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25DbGlja1NmeCgpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBzaG93R3VpZGVNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsT3BlbiA9IHRydWU7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGNvbnN0IGl0ZW1zSHRtbCA9IEdMT1NTQVJZX0VOVFJJRVMubWFwKFxuICAgICAgKGcpID0+IGA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPjxzdHJvbmc+JHtnLnRlcm19PC9zdHJvbmc+PHNwYW4+JHtnLnBsYWlufTwvc3Bhbj48L2Rpdj5gLFxuICAgICkuam9pbignJyk7XG4gICAgdGhpcy5tb2RhbENvbnRlbnQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRcIj5cbiAgICAgICAgPGltZyBjbGFzcz1cIm1vZGFsLXBvcnRyYWl0XCIgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvZW5naW5lZXJfcG9ydHJhaXQucG5nXCIgYWx0PVwiRW5naW5lZXIgTWF5YVwiIC8+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5LXHUyMDEzMTIgRW5naW5lZXJpbmcgUmVmZXJlbmNlPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5XaW5kYmxhZGUgRmllbGQgR3VpZGU8L2gyPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke2l0ZW1zSHRtbH08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJtb2RhbC1vay1idG5cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCI+QmFjayB0byBMYWI8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLW9rLWJ0bicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbkNsaWNrU2Z4KCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHNob3dTaXRlc01vZGFsKHN0YXRlOiBTaW1TdGF0ZSwgc2F2ZTogU2F2ZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsT3BlbiA9IHRydWU7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGNvbnN0IHJvd3MgPSBTSVRFUy5tYXAoKHMpID0+IHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gc2F2ZS51bmxvY2tlZFNpdGVzLmluY2x1ZGVzKHMuaWQpO1xuICAgICAgY29uc3QgaXNDdXJyZW50ID0gc3RhdGUuc2l0ZUluZGV4ID09PSBzLmlkO1xuICAgICAgY29uc3QgYmVzdCA9IHNhdmUuYmVzdE1XaEJ5U2l0ZVtzLmlkXSA/PyAwO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInNpdGUtb3B0aW9uICR7aXNDdXJyZW50ID8gJ2N1cnJlbnQnIDogJyd9ICR7dW5sb2NrZWQgPyAnJyA6ICdsb2NrZWQnfVwiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8c3Ryb25nIHN0eWxlPVwiY29sb3I6I2ZmZjsgZm9udC1zaXplOjE1cHg7XCI+JHtzLm5hbWV9PC9zdHJvbmc+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEycHg7IGNvbG9yOiM5Y2MyZDk7IG1hcmdpbi10b3A6MnB4O1wiPiR7cy5zdWJ0aXRsZX08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTJweDsgY29sb3I6IzZlZTdiNzsgbWFyZ2luLXRvcDo0cHg7XCI+XG4gICAgICAgICAgICAgIFRhcmdldDogJHtzLnRhcmdldE1XaC50b0xvY2FsZVN0cmluZygpfSBNV2gveXIgXHUwMEI3IE1heCBSb3RvcjogJHtzLm1heERpYW1ldGVyfW1cbiAgICAgICAgICAgICAgJHtiZXN0ID4gMCA/IGAgXHUwMEI3IEJlc3Q6ICR7YmVzdC50b0xvY2FsZVN0cmluZygpfSBNV2hgIDogJyd9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgdW5sb2NrZWRcbiAgICAgICAgICAgICAgICA/IGA8YnV0dG9uIGNsYXNzPVwiYnRuLXNlY29uZGFyeSBzaXRlLXBpY2stYnRuXCIgZGF0YS1zaXRlPVwiJHtzLmlkfVwiPiR7aXNDdXJyZW50ID8gJ0FjdGl2ZScgOiAnRGVwbG95J308L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgOiBgPHNwYW4gY2xhc3M9XCJzdGF0dXMtYmFkZ2UgYmFkZ2Utc3BpbGxpbmdcIj5Mb2NrZWQ8L3NwYW4+YFxuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfSkuam9pbignJyk7XG5cbiAgICB0aGlzLm1vZGFsQ29udGVudC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZFwiPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1leWVicm93XCI+Q29hc3RhbCAmYW1wOyBPZmZzaG9yZSBXaW5kIE1hcDwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+U2VsZWN0IFR1cmJpbmUgU2l0ZTwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICA8cD5IaXQgZWFjaCBzaXRlJ3MgQW5udWFsIE1XaCB0YXJnZXQgdG8gdW5sb2NrIHN0cm9uZ2VyIGNvYXN0YWwgd2luZHMgYW5kIGxhcmdlciByb3RvciBlbmdpbmVlcmluZyB0aWVycyE8L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzaXRlLWdyaWRcIj4ke3Jvd3N9PC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJtb2RhbC1vay1idG5cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIj5DbG9zZTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMubW9kYWxDb250ZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuc2l0ZS1waWNrLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBpZHggPSBOdW1iZXIoYnRuLmRhdGFzZXQuc2l0ZSk7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vbkNsaWNrU2Z4KCk7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICB0aGlzLmFjdGlvbnMub25TZWxlY3RTaXRlKGlkeCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1vay1idG4nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25DbGlja1NmeCgpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBzaG93WWVhclN1bW1hcnlNb2RhbChcbiAgICBzaXRlSW5kZXg6IG51bWJlcixcbiAgICBhY2hpZXZlZE1XaDogbnVtYmVyLFxuICAgIHRhcmdldEhpdDogYm9vbGVhbixcbiAgICBuZXdseVVubG9ja2VkU2l0ZUluZGV4OiBudW1iZXIgfCBudWxsLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzaXRlID0gU0lURVNbc2l0ZUluZGV4XSA/PyBTSVRFU1swXTtcbiAgICBjb25zdCBob21lc1Bvd2VyZWQgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKGFjaGlldmVkTVdoIC8gMTApKTtcbiAgICB0aGlzLm1vZGFsT3BlbiA9IHRydWU7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgY29uc3QgdW5sb2NrU2l0ZSA9IG5ld2x5VW5sb2NrZWRTaXRlSW5kZXggIT09IG51bGwgPyBTSVRFU1tuZXdseVVubG9ja2VkU2l0ZUluZGV4XSA6IG51bGw7XG5cbiAgICB0aGlzLm1vZGFsQ29udGVudC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZFwiPlxuICAgICAgICA8aW1nIGNsYXNzPVwibW9kYWwtcG9ydHJhaXRcIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9lbmdpbmVlcl9wb3J0cmFpdC5wbmdcIiBhbHQ9XCJFbmdpbmVlciBNYXlhXCIgLz5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXllYnJvd1wiPiR7dGFyZ2V0SGl0ID8gJ0FubnVhbCBUYXJnZXQgQWNoaWV2ZWQhJyA6ICdBbm51YWwgUHJvZHVjdGlvbiBSZXBvcnQnfTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHt1bmxvY2tTaXRlID8gYFVubG9ja2VkOiAke3VubG9ja1NpdGUubmFtZX0hYCA6IGAke2FjaGlldmVkTVdoLnRvTG9jYWxlU3RyaW5nKCl9IE1XaCBHZW5lcmF0ZWRgfTwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICA8cD5Zb3VyIHR1cmJpbmUgYXQgPHN0cm9uZz4ke3NpdGUubmFtZX08L3N0cm9uZz4gZGVsaXZlcmVkIDxzdHJvbmc+JHthY2hpZXZlZE1XaC50b0xvY2FsZVN0cmluZygpfSBNV2g8L3N0cm9uZz4gdGhpcyB5ZWFyXHUyMDE0ZW5vdWdoIGNsZWFuIGVsZWN0cmljaXR5IHRvIHBvd2VyIHJvdWdobHkgPHN0cm9uZz4ke2hvbWVzUG93ZXJlZC50b0xvY2FsZVN0cmluZygpfSBob21lczwvc3Ryb25nPiBmb3IgYSBmdWxsIHllYXIhPC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZm9ybXVsYS1ib3hcIj5cbiAgICAgICAgICBUYXJnZXQ6ICR7c2l0ZS50YXJnZXRNV2gudG9Mb2NhbGVTdHJpbmcoKX0gTVdoIFx1MDBCNyBZb3VyIE91dHB1dDogJHthY2hpZXZlZE1XaC50b0xvY2FsZVN0cmluZygpfSBNV2hcbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwPiR7XG4gICAgICAgICAgdW5sb2NrU2l0ZVxuICAgICAgICAgICAgPyBgJHt1bmxvY2tTaXRlLmVuZ2luZWVyaW5nTm90ZX1gXG4gICAgICAgICAgICA6IHRhcmdldEhpdFxuICAgICAgICAgICAgPyAnT3V0c3RhbmRpbmcgZW5naW5lZXJpbmchIEtlZXAgcmVmaW5pbmcgcGl0Y2ggYW5kIGN1dC1vdXQgc3BlZWRzIGZvciBhbiBldmVuIGhpZ2hlciBhbm51YWwgcmVjb3JkLidcbiAgICAgICAgICAgIDogJ1RyeSB3aWRlbmluZyB5b3VyIFJvdG9yIERpYW1ldGVyIChSXHUwMEIyKSBhbmQgdHVuaW5nIEJsYWRlIFBpdGNoIGNsb3NlciB0byB0aGUgNTkuMyUgQmV0eiBMaW1pdCB0byBjbGVhciB0aGUgYW5udWFsIHRhcmdldCEnXG4gICAgICAgIH08L3A+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICR7XG4gICAgICAgICAgdW5sb2NrU2l0ZVxuICAgICAgICAgICAgPyBgPGJ1dHRvbiBpZD1cIm1vZGFsLW5leHQtc2l0ZVwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj5EZXBsb3kgdG8gJHt1bmxvY2tTaXRlLm5hbWUuc3BsaXQoJzonKVsxXT8udHJpbSgpIHx8ICdOZXh0IFNpdGUnfTwvYnV0dG9uPmBcbiAgICAgICAgICAgIDogJydcbiAgICAgICAgfVxuICAgICAgICA8YnV0dG9uIGlkPVwibW9kYWwtb2stYnRuXCIgY2xhc3M9XCIke3VubG9ja1NpdGUgPyAnYnRuLXNlY29uZGFyeScgOiAnYnRuLXByaW1hcnknfVwiPkNvbnRpbnVlIE5leHQgWWVhcjwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGNvbnN0IG5leHRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtbmV4dC1zaXRlJyk7XG4gICAgaWYgKG5leHRCdG4gJiYgdW5sb2NrU2l0ZSkge1xuICAgICAgbmV4dEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hY3Rpb25zLm9uQ2xpY2tTZngoKTtcbiAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vblNlbGVjdFNpdGUodW5sb2NrU2l0ZS5pZCk7XG4gICAgICB9KTtcbiAgICB9XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLW9rLWJ0bicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbkNsaWNrU2Z4KCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHNob3dHZWFyYm94VHJpcE1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbENvbnRlbnQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRcIj5cbiAgICAgICAgPGltZyBjbGFzcz1cIm1vZGFsLXBvcnRyYWl0XCIgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvZW5naW5lZXJfcG9ydHJhaXQucG5nXCIgYWx0PVwiRW5naW5lZXIgTWF5YVwiIC8+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIiBzdHlsZT1cImNvbG9yOiNmODcxNzE7XCI+U2FmZXR5IFRyaXAgXHUwMEI3IEdlYXJib3ggT3ZlcmxvYWRlZDwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+R2FsZSBGb3JjZSBPdmVyaGVhdGVkIHRoZSBHZWFyYm94ITwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICA8cD5IaWdoIHN0b3JtIHdpbmRzIHB1c2hlZCB0b28gbXVjaCB0b3JxdWUgdGhyb3VnaCB0aGUgdW5mZWF0aGVyZWQgYmxhZGVzLCBmb3JjaW5nIGFuIGF1dG9tYXRpYyBlbWVyZ2VuY3kgc2h1dGRvd24gd2hpbGUgY3Jld3MgY29vbCBhbmQgcmVzZXQgdGhlIGdlYXJib3guPC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZm9ybXVsYS1ib3hcIj5GaXg6IExvd2VyIHlvdXIgU3Rvcm0gQ3V0LU91dCBTcGVlZCBzbyBibGFkZXMgYXV0by1mZWF0aGVyIGJlZm9yZSBwZWFrIGdhbGVzIGFycml2ZSE8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cIm1vZGFsLW9rLWJ0blwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj5SZXBhaXIgJmFtcDsgUmVzdW1lPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1vay1idG4nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25DbGlja1NmeCgpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBzeW5jKHN0YXRlOiBTaW1TdGF0ZSwgaXNNdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHNpdGUgPSBTSVRFU1tzdGF0ZS5zaXRlSW5kZXhdID8/IFNJVEVTWzBdO1xuXG4gICAgLy8gU3luYyBzaXRlLXNwZWNpZmljIHNsaWRlciBsaW1pdHMgd2hlbiBzaXRlIGNoYW5nZXNcbiAgICBpZiAodGhpcy5sYXN0U2l0ZUluZGV4ICE9PSBzdGF0ZS5zaXRlSW5kZXgpIHtcbiAgICAgIHRoaXMubGFzdFNpdGVJbmRleCA9IHN0YXRlLnNpdGVJbmRleDtcbiAgICAgIHRoaXMuc2xpZGVyRGlhbWV0ZXIubWluID0gU3RyaW5nKHNpdGUubWluRGlhbWV0ZXIpO1xuICAgICAgdGhpcy5zbGlkZXJEaWFtZXRlci5tYXggPSBTdHJpbmcoc2l0ZS5tYXhEaWFtZXRlcik7XG4gICAgICB0aGlzLmJhbm5lclNpdGVOYW1lLnRleHRDb250ZW50ID0gc2l0ZS5uYW1lO1xuICAgIH1cblxuICAgIC8vIFRvcCB0ZWxlbWV0cnlcbiAgICB0aGlzLmh1ZFdpbmQudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS53aW5kU3BlZWQudG9GaXhlZCgxKX0gbS9zYDtcbiAgICB0aGlzLmh1ZFdpbmRUYWcudGV4dENvbnRlbnQgPSBzdGF0ZS5pc1N0b3JtID8gJ0dBTEUhJyA6IHN0YXRlLndpbmRTcGVlZCA+IDEzID8gJ1N0cm9uZycgOiAnQnJlZXplJztcbiAgICB0aGlzLmh1ZFdpbmRUYWcuc3R5bGUuY29sb3IgPSBzdGF0ZS5pc1N0b3JtID8gJyNmODcxNzEnIDogJyMzOGUwZjUnO1xuXG4gICAgdGhpcy5odWRQb3dlci50ZXh0Q29udGVudCA9IGAke3N0YXRlLnBvd2VyTVcudG9GaXhlZCgyKX0gTVdgO1xuICAgIHRoaXMuaHVkUnBtLnRleHRDb250ZW50ID0gYCR7c3RhdGUucnBtLnRvRml4ZWQoMSl9IFJQTWA7XG5cbiAgICBjb25zdCBjcFBjdCA9IHN0YXRlLmNwICogMTAwO1xuICAgIHRoaXMuaHVkQ3AudGV4dENvbnRlbnQgPSBgJHtjcFBjdC50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMubWV0ZXJDcC5zdHlsZS53aWR0aCA9IGAke01hdGgubWluKDEwMCwgY3BQY3QpfSVgO1xuICAgIHRoaXMubWV0ZXJDcC5zdHlsZS5iYWNrZ3JvdW5kID1cbiAgICAgIHN0YXRlLmZsb3dTdGF0ZSA9PT0gJ2Jsb2NraW5nJ1xuICAgICAgICA/ICcjZjg3MTcxJ1xuICAgICAgICA6IHN0YXRlLmZsb3dTdGF0ZSA9PT0gJ29wdGltYWwnXG4gICAgICAgID8gJ2xpbmVhci1ncmFkaWVudCg5MGRlZywgIzM4ZTBmNSwgIzM0ZTg5ZSknXG4gICAgICAgIDogJyNmYmJmMjQnO1xuXG4gICAgY29uc3QgeyBzZWFzb24sIGRheUluU2Vhc29uIH0gPSBnZXRTZWFzb25Gcm9tRGF5KHN0YXRlLmRheU9mWWVhcik7XG4gICAgdGhpcy5odWRZZWFyRGF5LnRleHRDb250ZW50ID0gYCR7c2Vhc29ufSBcdTAwQjcgRCR7ZGF5SW5TZWFzb259YDtcbiAgICB0aGlzLmh1ZE13aC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3RhdGUuYW5udWFsTVdoKS50b0xvY2FsZVN0cmluZygpfSAvICR7c2l0ZS50YXJnZXRNV2gudG9Mb2NhbGVTdHJpbmcoKX0gTVdoYDtcbiAgICBjb25zdCBtd2hQY3QgPSBNYXRoLm1pbigxMDAsIChzdGF0ZS5hbm51YWxNV2ggLyBzaXRlLnRhcmdldE1XaCkgKiAxMDApO1xuICAgIHRoaXMubWV0ZXJNd2guc3R5bGUud2lkdGggPSBgJHttd2hQY3R9JWA7XG5cbiAgICBjb25zdCBocCA9IE1hdGgucm91bmQoc3RhdGUuZ2VhcmJveEhlYWx0aCk7XG4gICAgdGhpcy5odWRIZWFsdGgudGV4dENvbnRlbnQgPSBgJHtocH0lYDtcbiAgICB0aGlzLm1ldGVySGVhbHRoLnN0eWxlLndpZHRoID0gYCR7aHB9JWA7XG4gICAgdGhpcy5tZXRlckhlYWx0aC5zdHlsZS5iYWNrZ3JvdW5kID0gaHAgPiA2MCA/ICcjMzRlODllJyA6IGhwID4gMzAgPyAnI2ZiYmYyNCcgOiAnI2Y4NzE3MSc7XG4gICAgdGhpcy5odWRTdHJlc3NUYWcudGV4dENvbnRlbnQgPVxuICAgICAgc3RhdGUucmVwYWlyVGltZXIgPiAwID8gJ1JlcGFpcmluZycgOiBzdGF0ZS5nZWFyYm94U3RyZXNzID4gNDAgPyAnSElHSCBTVFJFU1MnIDogc3RhdGUuaXNGZWF0aGVyZWQgPyAnUHJvdGVjdGVkJyA6ICdTYWZlJztcbiAgICB0aGlzLmh1ZFN0cmVzc1RhZy5zdHlsZS5jb2xvciA9IHN0YXRlLmdlYXJib3hTdHJlc3MgPiA0MCB8fCBzdGF0ZS5yZXBhaXJUaW1lciA+IDAgPyAnI2Y4NzE3MScgOiAnIzM0ZTg5ZSc7XG5cbiAgICAvLyBGb3JlY2FzdCAmIEZsb3cgYmFkZ2VcbiAgICB0aGlzLmJhbm5lckZvcmVjYXN0LnRleHRDb250ZW50ID0gYEZvcmVjYXN0OiAke3N0YXRlLmZvcmVjYXN0VGV4dH1gO1xuICAgIHRoaXMuYmFubmVyRmxvd0JhZGdlLmNsYXNzTmFtZSA9ICdzdGF0dXMtYmFkZ2UnO1xuICAgIGlmIChzdGF0ZS5pc1N0b3JtICYmICFzdGF0ZS5pc0ZlYXRoZXJlZCkge1xuICAgICAgdGhpcy5iYW5uZXJGbG93QmFkZ2UuY2xhc3NMaXN0LmFkZCgnYmFkZ2Utc3Rvcm0nKTtcbiAgICAgIHRoaXMuYmFubmVyRmxvd0JhZGdlLnRleHRDb250ZW50ID0gJ0dBTEUgXHUwMEI3IEZFQVRIRVIgTk9XISc7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5mbG93U3RhdGUgPT09ICdmZWF0aGVyZWQnKSB7XG4gICAgICB0aGlzLmJhbm5lckZsb3dCYWRnZS5jbGFzc0xpc3QuYWRkKCdiYWRnZS1mZWF0aGVyZWQnKTtcbiAgICAgIHRoaXMuYmFubmVyRmxvd0JhZGdlLnRleHRDb250ZW50ID0gJ0ZlYXRoZXJlZCBTYWZlJztcbiAgICB9IGVsc2UgaWYgKHN0YXRlLmZsb3dTdGF0ZSA9PT0gJ2Jsb2NraW5nJykge1xuICAgICAgdGhpcy5iYW5uZXJGbG93QmFkZ2UuY2xhc3NMaXN0LmFkZCgnYmFkZ2UtYmxvY2tpbmcnKTtcbiAgICAgIHRoaXMuYmFubmVyRmxvd0JhZGdlLnRleHRDb250ZW50ID0gJ0Jsb2NraW5nIFdpbmQgKEJldHogRHJvcCknO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUuZmxvd1N0YXRlID09PSAnb3B0aW1hbCcpIHtcbiAgICAgIHRoaXMuYmFubmVyRmxvd0JhZGdlLmNsYXNzTGlzdC5hZGQoJ2JhZGdlLW9wdGltYWwnKTtcbiAgICAgIHRoaXMuYmFubmVyRmxvd0JhZGdlLnRleHRDb250ZW50ID0gJ09wdGltYWwgQmV0eiBGbG93JztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5iYW5uZXJGbG93QmFkZ2UuY2xhc3NMaXN0LmFkZCgnYmFkZ2Utc3BpbGxpbmcnKTtcbiAgICAgIHRoaXMuYmFubmVyRmxvd0JhZGdlLnRleHRDb250ZW50ID0gJ1NwaWxsaW5nIFdpbmQnO1xuICAgIH1cblxuICAgIC8vIEJvdHRvbSBzbGlkZXJzICYgcmVhZG91dHNcbiAgICB0aGlzLnNsaWRlclBpdGNoLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoc3RhdGUuY29udHJvbHMucGl0Y2hEZWcpKTtcbiAgICB0aGlzLnZhbFBpdGNoLnRleHRDb250ZW50ID0gc3RhdGUuaXNGZWF0aGVyZWRcbiAgICAgID8gYDg4XHUwMEIwIChGZWF0aGVyZWQpYFxuICAgICAgOiBgJHtNYXRoLnJvdW5kKHN0YXRlLmNvbnRyb2xzLnBpdGNoRGVnKX1cdTAwQjBgO1xuICAgIHRoaXMub3B0UGl0Y2hIaW50LnRleHRDb250ZW50ID0gc2l0ZS5zaG93UGl0Y2hHdWlkZXNcbiAgICAgID8gYE9wdGltYWw6IH4ke3N0YXRlLm9wdGltYWxQaXRjaERlZ31cdTAwQjBgXG4gICAgICA6ICcnO1xuXG4gICAgdGhpcy5zbGlkZXJEaWFtZXRlci52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKHN0YXRlLmNvbnRyb2xzLmRpYW1ldGVyTSkpO1xuICAgIHRoaXMudmFsRGlhbWV0ZXIudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHN0YXRlLmNvbnRyb2xzLmRpYW1ldGVyTSl9IG1gO1xuICAgIHRoaXMuaGludEFyZWEudGV4dENvbnRlbnQgPSBgU3dlcHQgQXJlYTogJHtNYXRoLnJvdW5kKHN0YXRlLnN3ZXB0QXJlYU0yKS50b0xvY2FsZVN0cmluZygpfSBtXHUwMEIyIChcdTAzQzBSXHUwMEIyKWA7XG5cbiAgICB0aGlzLnNsaWRlckN1dG91dC52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKHN0YXRlLmNvbnRyb2xzLmN1dE91dFNwZWVkKSk7XG4gICAgdGhpcy52YWxDdXRvdXQudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHN0YXRlLmNvbnRyb2xzLmN1dE91dFNwZWVkKX0gbS9zYDtcbiAgICB0aGlzLmhpbnRDdXRvdXQudGV4dENvbnRlbnQgPSBgQXV0by1mZWF0aGVycyA+ICR7TWF0aC5yb3VuZChzdGF0ZS5jb250cm9scy5jdXRPdXRTcGVlZCl9IG0vc2A7XG5cbiAgICB0aGlzLmJ0bkZlYXRoZXIuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc3RhdGUuY29udHJvbHMubWFudWFsRmVhdGhlcik7XG4gICAgdGhpcy5idG5GZWF0aGVyLnRleHRDb250ZW50ID0gc3RhdGUuY29udHJvbHMubWFudWFsRmVhdGhlciA/ICdVbmZlYXRoZXInIDogJ0ZlYXRoZXInO1xuXG4gICAgLy8gVXRpbGl0eSBidXR0b25zXG4gICAgdGhpcy5idG5TcGVlZC50ZXh0Q29udGVudCA9IGAke3N0YXRlLnNpbVNwZWVkfVx1MDBEN2A7XG4gICAgdGhpcy5idG5TcGVlZC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzdGF0ZS5zaW1TcGVlZCA9PT0gMik7XG4gICAgdGhpcy5idG5QYXVzZS50ZXh0Q29udGVudCA9IHN0YXRlLnBhdXNlZCA/ICdSZXN1bWUnIDogJ1BhdXNlJztcbiAgICB0aGlzLmJ0blBhdXNlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHN0YXRlLnBhdXNlZCk7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gaXNNdXRlZCA/ICdNdXRlZCcgOiAnU291bmQnO1xuXG4gICAgLy8gVHV0b3JpYWwgYmFyXG4gICAgaWYgKHRoaXMubGFzdFR1dG9yaWFsU3RlcCAhPT0gc3RhdGUudHV0b3JpYWxTdGVwKSB7XG4gICAgICB0aGlzLmxhc3RUdXRvcmlhbFN0ZXAgPSBzdGF0ZS50dXRvcmlhbFN0ZXA7XG4gICAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcuY29udHJvbC1jYXJkJykuZm9yRWFjaCgoZWwpID0+IGVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZ2hsaWdodC1ndWlkZScpKTtcblxuICAgICAgaWYgKHN0YXRlLnR1dG9yaWFsU3RlcCA+PSAwICYmIHN0YXRlLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgICBjb25zdCBkZWYgPSBUVVRPUklBTF9TVEVQU1tzdGF0ZS50dXRvcmlhbFN0ZXBdO1xuICAgICAgICB0aGlzLnR1dG9yaWFsQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLnR1dFN0ZXBUYWcudGV4dENvbnRlbnQgPSBkZWYudGFnO1xuICAgICAgICB0aGlzLnR1dFN0ZXBUZXh0LnRleHRDb250ZW50ID0gZGVmLnRleHQ7XG4gICAgICAgIHRoaXMuYnRuVHV0TmV4dC50ZXh0Q29udGVudCA9IHN0YXRlLnR1dG9yaWFsU3RlcCA9PT0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSA/ICdHb3QgSXQnIDogJ1NraXAnO1xuICAgICAgICBpZiAoZGVmLmhpZ2hsaWdodENhcmQpIHtcbiAgICAgICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChkZWYuaGlnaGxpZ2h0Q2FyZCk/LmNsYXNzTGlzdC5hZGQoJ2hpZ2hsaWdodC1ndWlkZScpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnR1dG9yaWFsQmFyLmNsYXNzTGlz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
