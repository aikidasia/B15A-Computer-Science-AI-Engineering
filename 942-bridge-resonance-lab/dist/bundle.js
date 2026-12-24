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

  // ../tmp/pf-build-phaser-shim-1v8dsI/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-1v8dsI/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio/LabAudio.ts
  var LabAudio = class {
    audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: "bridge_resonance_lab_muted",
      defaultSfxMinGapMs: 45
    });
    loaded = false;
    unlocked = false;
    windSource = null;
    windGain = null;
    windBuffer = null;
    lastAlarmMs = 0;
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_lab.mp3",
        click: "assets/audio/sfx_click.wav",
        slider: "assets/audio/sfx_slider.wav",
        vent: "assets/audio/sfx_vent.wav",
        damper: "assets/audio/sfx_damper.wav",
        alarm: "assets/audio/sfx_alarm.wav",
        success: "assets/audio/sfx_success.wav",
        fail: "assets/audio/sfx_fail.wav"
      });
    }
    unlockAndStart() {
      this.audio.unlock();
      if (!this.unlocked) {
        this.unlocked = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
        void this.startWindAmbience();
      }
    }
    async startWindAmbience() {
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain || this.windSource) return;
      try {
        if (!this.windBuffer) {
          const resp = await fetch("assets/audio/sfx_wind_loop.wav");
          const arr = await resp.arrayBuffer();
          this.windBuffer = await ctx.decodeAudioData(arr);
        }
        const src = ctx.createBufferSource();
        src.buffer = this.windBuffer;
        src.loop = true;
        const gain = ctx.createGain();
        gain.gain.value = 0.08;
        src.connect(gain);
        gain.connect(sfxGain);
        src.start();
        this.windSource = src;
        this.windGain = gain;
      } catch {
      }
    }
    updateWind(windMph, active) {
      if (!this.windGain || !this.windSource || !this.audio.context) return;
      const targetGain = active ? Math.min(0.28, 0.05 + windMph / 95 * 0.22) : 0.04;
      const targetRate = 0.78 + windMph / 95 * 0.55;
      const now = this.audio.context.currentTime;
      this.windGain.gain.setTargetAtTime(targetGain, now, 0.15);
      this.windSource.playbackRate.setTargetAtTime(targetRate, now, 0.15);
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.55, jitter: 0.04 });
    }
    playSlider() {
      this.audio.playSfx("slider", { volume: 0.32, jitter: 0.06, minGapMs: 65 });
    }
    playVent() {
      this.audio.playSfx("vent", { volume: 0.5, jitter: 0.05, minGapMs: 160 });
    }
    playDamper() {
      this.audio.playSfx("damper", { volume: 0.52, jitter: 0.05, minGapMs: 160 });
    }
    playAlarmPulse() {
      const now = performance.now();
      if (now - this.lastAlarmMs < 1350) return;
      this.lastAlarmMs = now;
      this.audio.playSfx("alarm", { volume: 0.42 });
    }
    playSuccess() {
      this.audio.playSfx("success", { volume: 0.75 });
    }
    playFail() {
      this.audio.playSfx("fail", { volume: 0.8 });
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/data/scenarios.ts
  var TUTORIAL_STEPS = [
    {
      id: "tune-stiffness",
      highlightControl: "stiffness",
      conceptToTrigger: "natural-frequency",
      mentorTitle: "STEP 1 OF 3 \u2022 SHIFT NATURAL FREQUENCY",
      mentorPrompt: "Danger! The cyan Bridge wave matches the amber Wind wave (resonance!). Drag DECK STIFFNESS higher or lower until the two waveforms separate (\u0394f \u2265 0.30 Hz).",
      checkComplete: (_controls, telemetry) => telemetry.freqSeparationHz >= 0.3
    },
    {
      id: "open-vents",
      highlightControl: "vents",
      conceptToTrigger: "vortex-shedding",
      mentorTitle: "STEP 2 OF 3 \u2022 OPEN TRUSS WIND-VENTS",
      mentorPrompt: "Nice frequency separation! Now slide TRUSS WIND-VENTS to at least 45% Open so wind passes smoothly through the deck slots instead of creating swirling vortices.",
      checkComplete: (controls) => controls.vents >= 45
    },
    {
      id: "add-dampers",
      highlightControl: "dampers",
      conceptToTrigger: "structural-damping",
      mentorTitle: "STEP 3 OF 3 \u2022 ENGAGE HYDRAULIC DAMPERS",
      mentorPrompt: "Great airflow! Finally, raise HYDRAULIC DAMPERS to at least 45% to absorb leftover vibration energy and hold the bridge steady until the test finishes!",
      checkComplete: (controls) => controls.dampers >= 45
    }
  ];
  var SCENARIOS = [
    {
      id: "tutorial-calibration",
      index: 0,
      kicker: "TEST 1 OF 4 \u2022 GUIDED LAB",
      name: "Wind-Tunnel Calibration",
      shortDesc: "Guided walkthrough with Dr. Vance: stop resonance in a steady 42 mph coastal wind.",
      targetSeconds: 8,
      isTutorial: true,
      initialControls: {
        stiffness: 40,
        // ~1.05 Hz -> right on top of 42 mph vortex freq!
        vents: 0,
        dampers: 10
      },
      windProfile: () => 42,
      introConcept: "aeroelastic-flutter",
      mentorTip: "Hold steady! Watch the Stability Test bar fill to 100% while the bridge stays calm.",
      successSummary: "Calibration passed! By separating the bridge\u2019s natural frequency from the wind\u2019s vortex frequency, opening truss slots, and adding hydraulic damping, you completely defeated aeroelastic flutter."
    },
    {
      id: "steady-crosswind",
      index: 1,
      kicker: "TEST 2 OF 4 \u2022 STEADY GALE",
      name: "Steady Crosswind",
      shortDesc: "A strong 56 mph strait wind locks onto the deck. Tune stiffness, vents, and dampers on your own.",
      targetSeconds: 12,
      initialControls: {
        stiffness: 62,
        // ~1.38 Hz -> close to 56 mph vortex freq
        vents: 10,
        dampers: 15
      },
      windProfile: (elapsed) => 56 + Math.sin(elapsed * 0.45) * 2.5,
      mentorTip: "56 mph steady crosswind! Separate the cyan Bridge wave from the amber Vortex wave, open your wind-vents, and engage dampers.",
      successSummary: "Excellent work! Under a steady 56 mph gale, your aerodynamic deck slots cut vortex force in half and your stiffness tuning kept the bridge out of resonance."
    },
    {
      id: "gusting-gale",
      index: 2,
      kicker: "TEST 3 OF 4 \u2022 VARIABLE WIND",
      name: "Gusting Gale",
      shortDesc: "Storm gusts surge between 34 and 68 mph, shifting the amber vortex wave in real time!",
      targetSeconds: 16,
      initialControls: {
        stiffness: 45,
        vents: 20,
        dampers: 20
      },
      windProfile: (elapsed) => 51 + Math.sin(elapsed * 0.42) * 17,
      introConcept: "active-tuning",
      mentorTip: "Watch the amber Vortex wave drift as gusts surge! Keep the cyan Bridge wave safely clear and keep vents & dampers high.",
      successSummary: "Gusting Gale conquered! You tracked shifting wind frequencies live on the oscilloscope \u2014 just like a real suspension-bridge structural monitoring center."
    },
    {
      id: "resonance-storm",
      index: 3,
      kicker: "TEST 4 OF 4 \u2022 FINAL EXAM",
      name: "Resonance Storm",
      shortDesc: "Violent squall fronts sweep straight across the frequency spectrum. Keep the span intact!",
      targetSeconds: 20,
      initialControls: {
        stiffness: 50,
        vents: 15,
        dampers: 15
      },
      windProfile: (elapsed) => 58 + Math.sin(elapsed * 0.55) * 20 + Math.cos(elapsed * 1.15) * 7,
      mentorTip: "Category-4 Resonance Storm! Actively dodge the sweeping amber wave with Deck Stiffness while maximizing vents and dampers!",
      successSummary: "Master Structural Engineer! Your bridge survived a full Resonance Storm with zero catastrophic flutter. Free Lab Sandbox is now open for your own experiments!"
    },
    {
      id: "free-sandbox",
      index: 4,
      kicker: "OPEN EXPERIMENTATION",
      name: "Free Lab Sandbox",
      shortDesc: "Control wind speed yourself! Trigger resonance on purpose or design an indestructible span.",
      targetSeconds: 0,
      isSandbox: true,
      initialControls: {
        stiffness: 42,
        vents: 25,
        dampers: 25
      },
      windProfile: (_elapsed, sandboxWindMph) => sandboxWindMph,
      mentorTip: "Sandbox Mode: Drag Storm Wind Speed to match the cyan wave and watch flutter grow, then rescue the bridge with vents & dampers!",
      successSummary: "Sandbox experiment complete!"
    }
  ];

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var LabScene = class extends import_phaser.default.Scene {
    bgImage;
    towerLeft;
    towerRight;
    gridGfx;
    windGfx;
    bridgeGfx;
    scopeGfx;
    fxGfx;
    scopeHeaderText;
    scopeVortexText;
    scopeBridgeText;
    scopeStatusText;
    scopeWindText;
    streaks = [];
    sparks = [];
    collapseProgress = 0;
    lightningAlpha = 0;
    nextLightningTimer = 4.5;
    animTime = 0;
    onReadyCallback;
    getRenderData;
    onStepCallback;
    resizeHandler;
    // Cached layout geometry
    viewW = 1280;
    viewH = 720;
    deckY = 440;
    towerLeftX = 320;
    towerRightX = 960;
    towerTopY = 230;
    towerBaseY = 580;
    scopeRect = { x: 340, y: 120, w: 600, h: 118 };
    constructor() {
      super("LabScene");
    }
    bindEngine(opts) {
      this.getRenderData = opts.getRenderData;
      this.onStepCallback = opts.onStep;
      this.onReadyCallback = opts.onReady;
    }
    resetCollapse() {
      this.collapseProgress = 0;
      this.sparks = [];
    }
    preload() {
      this.load.image("storm_strait", "assets/backgrounds/storm_strait.png");
      this.load.image("bridge_tower", "assets/sprites/bridge_tower.png");
    }
    create() {
      this.collapseProgress = 0;
      this.sparks = [];
      this.animTime = 0;
      this.bgImage = this.add.image(0, 0, "storm_strait").setOrigin(0.5, 0.5).setDepth(0);
      this.gridGfx = this.add.graphics().setDepth(1);
      this.windGfx = this.add.graphics().setDepth(2);
      this.towerLeft = this.add.image(0, 0, "bridge_tower").setOrigin(0.5, 1).setDepth(4);
      this.towerRight = this.add.image(0, 0, "bridge_tower").setOrigin(0.5, 1).setDepth(4);
      this.bridgeGfx = this.add.graphics().setDepth(5);
      this.fxGfx = this.add.graphics().setDepth(6);
      this.scopeGfx = this.add.graphics().setDepth(7);
      const monoStyle = {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#eef7ff"
      };
      this.scopeHeaderText = this.add.text(0, 0, "OPTICS WAVE OSCILLOSCOPE", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#88c6e0"
      }).setDepth(8);
      this.scopeStatusText = this.add.text(0, 0, "SAFE SEPARATION", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#2ee59d"
      }).setOrigin(1, 0).setDepth(8);
      this.scopeVortexText = this.add.text(0, 0, "VORTEX: 1.05 Hz", {
        ...monoStyle,
        color: "#ff9442"
      }).setDepth(8);
      this.scopeBridgeText = this.add.text(0, 0, "BRIDGE: 1.05 Hz", {
        ...monoStyle,
        color: "#38f2ff"
      }).setOrigin(0.5, 0).setDepth(8);
      this.scopeWindText = this.add.text(0, 0, "WIND: 42 mph", {
        ...monoStyle,
        color: "#c9e2f5"
      }).setOrigin(1, 0).setDepth(8);
      this.streaks = [];
      for (let i = 0; i < 42; i++) {
        this.streaks.push({
          x: Math.random(),
          yNorm: 0.12 + Math.random() * 0.72,
          speedMul: 0.7 + Math.random() * 0.7,
          len: 42 + Math.random() * 76,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.updateLayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.updateLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.onReadyCallback?.();
    }
    updateLayout(width, height) {
      this.viewW = Math.max(320, width);
      this.viewH = Math.max(320, height);
      if (this.bgImage) {
        const scaleX = this.viewW / 2048;
        const scaleY = this.viewH / 1024;
        const coverScale = Math.max(scaleX, scaleY);
        this.bgImage.setPosition(this.viewW * 0.5, this.viewH * 0.5);
        this.bgImage.setScale(coverScale);
      }
      const isCompactH = this.viewH < 460;
      const isPortrait = this.viewW < 620;
      this.towerBaseY = isPortrait ? this.viewH * 0.59 : isCompactH ? this.viewH * 0.66 : this.viewH * 0.72;
      const towerDisplayH = Math.max(115, Math.min(this.viewH * (isCompactH ? 0.36 : isPortrait ? 0.3 : 0.42), 310));
      const towerScale = towerDisplayH / 512;
      this.towerLeftX = this.viewW * (isPortrait ? 0.16 : 0.24);
      this.towerRightX = this.viewW * (isPortrait ? 0.84 : 0.76);
      this.towerTopY = this.towerBaseY - towerDisplayH * 0.96;
      this.deckY = this.towerBaseY - towerDisplayH * 0.44;
      if (this.towerLeft && this.towerRight) {
        this.towerLeft.setPosition(this.towerLeftX, this.towerBaseY).setScale(towerScale);
        this.towerRight.setPosition(this.towerRightX, this.towerBaseY).setScale(towerScale);
      }
      const scopeW = Math.min(this.viewW - 24, isPortrait ? this.viewW - 20 : 560);
      const scopeH = isCompactH ? 66 : isPortrait ? 82 : 102;
      const scopeTop = isCompactH ? 52 : isPortrait ? 176 : 82;
      this.scopeRect = {
        x: (this.viewW - scopeW) * 0.5,
        y: scopeTop,
        w: scopeW,
        h: scopeH
      };
      const padX = 12;
      const fontSize = isCompactH || isPortrait ? "10px" : "12px";
      this.scopeHeaderText.setPosition(this.scopeRect.x + padX, this.scopeRect.y + 6).setFontSize(fontSize);
      this.scopeStatusText.setPosition(this.scopeRect.x + this.scopeRect.w - padX, this.scopeRect.y + 6).setFontSize(fontSize);
      const footerY = this.scopeRect.y + this.scopeRect.h - (isCompactH ? 16 : 19);
      this.scopeVortexText.setPosition(this.scopeRect.x + padX, footerY).setFontSize(fontSize);
      this.scopeBridgeText.setPosition(this.scopeRect.x + this.scopeRect.w * 0.5, footerY).setFontSize(fontSize);
      this.scopeWindText.setPosition(this.scopeRect.x + this.scopeRect.w - padX, footerY).setFontSize(fontSize);
    }
    update(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1e3, 0.05);
      this.animTime += dt;
      this.onStepCallback?.(dt);
      const data = this.getRenderData?.();
      if (!data) return;
      this.updateStormEffects(dt, data);
      this.drawBlueprintGrid();
      this.drawWindStreamlines(dt, data);
      this.drawSuspensionBridge(dt, data);
      this.drawOscilloscope(data);
      this.drawSparksAndFlash(dt);
    }
    updateStormEffects(dt, data) {
      const { telemetry } = data;
      if (telemetry.windMph > 55) {
        this.nextLightningTimer -= dt;
        if (this.nextLightningTimer <= 0) {
          this.lightningAlpha = 0.26;
          this.nextLightningTimer = 3.5 + Math.random() * 5.5;
        }
      }
      this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 1.4);
      if (telemetry.failed) {
        this.collapseProgress = Math.min(1, this.collapseProgress + dt * 0.85);
        if (this.collapseProgress < 0.7 && Math.random() < 0.45) {
          const spanX = this.towerLeftX + Math.random() * (this.towerRightX - this.towerLeftX);
          this.sparks.push({
            x: spanX,
            y: this.deckY + this.collapseProgress * 90,
            vx: (Math.random() - 0.5) * 180,
            vy: -60 - Math.random() * 140,
            life: 0,
            maxLife: 0.6 + Math.random() * 0.5,
            color: Math.random() < 0.5 ? 16749634 : 16726876
          });
        }
      } else if (telemetry.stress > 55 && Math.random() < (telemetry.stress - 50) / 140) {
        const spanX = this.towerLeftX + (0.2 + Math.random() * 0.6) * (this.towerRightX - this.towerLeftX);
        this.sparks.push({
          x: spanX,
          y: this.deckY + telemetry.displacement * 38,
          vx: (Math.random() - 0.5) * 110,
          vy: -40 - Math.random() * 80,
          life: 0,
          maxLife: 0.45,
          color: 16757575
        });
      }
    }
    drawBlueprintGrid() {
      const g = this.gridGfx;
      g.clear();
      const step = 48;
      g.lineStyle(1, 3732223, 0.055);
      for (let x = 0; x < this.viewW; x += step) {
        g.moveTo(x, 0);
        g.lineTo(x, this.viewH);
      }
      for (let y = 0; y < this.viewH; y += step) {
        g.moveTo(0, y);
        g.lineTo(this.viewW, y);
      }
      g.strokePath();
    }
    drawWindStreamlines(dt, data) {
      const g = this.windGfx;
      g.clear();
      const { controls, telemetry } = data;
      const speedFactor = telemetry.windMph / 40 * 0.24;
      const ventOpen = controls.vents / 100;
      const turbulence = (1 - ventOpen * 0.78) * (0.35 + telemetry.resonanceProximity * 0.9);
      for (const s of this.streaks) {
        s.x += dt * speedFactor * s.speedMul;
        if (s.x > 1.12) {
          s.x = -0.12;
          s.yNorm = 0.14 + Math.random() * 0.68;
        }
        const startX = s.x * this.viewW;
        const baseY = s.yNorm * this.viewH;
        const nearDeck = Math.abs(baseY - this.deckY) < 75;
        const inWake = nearDeck && startX > this.towerLeftX && startX < this.towerRightX + 120;
        const color = inWake && turbulence > 0.45 ? 16749634 : 3732223;
        const alpha = inWake ? 0.36 + turbulence * 0.25 : 0.18;
        g.lineStyle(inWake ? 2 : 1.4, color, alpha);
        g.beginPath();
        const steps = 8;
        for (let i = 0; i <= steps; i++) {
          const frac = i / steps;
          const px = startX + frac * s.len;
          let py = baseY + Math.sin(this.animTime * 4 + s.phase + frac * 3) * 3;
          if (inWake) {
            const vortexCurl = Math.sin(data.vortexPhase * 1.4 + frac * Math.PI * 2.2 + s.phase) * (18 * turbulence);
            py += vortexCurl;
          }
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.strokePath();
      }
    }
    drawSuspensionBridge(dt, data) {
      const g = this.bridgeGfx;
      g.clear();
      const { controls, telemetry } = data;
      const leftX = this.towerLeftX;
      const rightX = this.towerRightX;
      const spanW = rightX - leftX;
      const topY = this.towerTopY;
      const baseDeckY = this.deckY;
      const swayPx = telemetry.displacement * (5 + telemetry.resonanceProximity * 7);
      this.towerLeft.setRotation(swayPx * 22e-4 * (1 - this.collapseProgress * 0.5));
      this.towerRight.setRotation(-swayPx * 22e-4 * (1 - this.collapseProgress * 0.5));
      const deckYAt = (t) => {
        const mode1 = Math.sin(Math.PI * t);
        const mode2 = Math.sin(Math.PI * 2 * t) * 0.45 * telemetry.resonanceProximity;
        const maxDeflect = Math.min(54, this.viewH * 0.09);
        const waveOffset = (mode1 + mode2) * telemetry.displacement * maxDeflect;
        const collapseDrop = this.collapseProgress > 0 ? Math.sin(Math.PI * t) * this.collapseProgress * this.collapseProgress * 220 : 0;
        return baseDeckY + waveOffset + collapseDrop;
      };
      const cableColor = telemetry.stress > 70 ? 16730990 : telemetry.isDanger ? 16754258 : 9227240;
      g.lineStyle(3.2, cableColor, 0.9);
      g.beginPath();
      g.moveTo(0, baseDeckY + 26);
      g.lineTo(leftX, topY);
      g.moveTo(rightX, topY);
      g.lineTo(this.viewW, baseDeckY + 26);
      g.strokePath();
      const segments = 24;
      const cableYAt = (t) => {
        const sag = (baseDeckY - topY) * 0.82;
        const parabola = 4 * t * (1 - t);
        const dynamicLift = Math.sin(Math.PI * t) * telemetry.displacement * 10;
        return topY + sag * parabola + dynamicLift;
      };
      g.lineStyle(6, cableColor, 0.18);
      g.beginPath();
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const x = leftX + t * spanW;
        const y = cableYAt(t);
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokePath();
      g.lineStyle(3.2, cableColor, 0.95);
      g.beginPath();
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const x = leftX + t * spanW;
        const y = cableYAt(t);
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokePath();
      g.lineStyle(1.4, 10474218, 0.52);
      for (let i = 1; i < segments; i++) {
        const t = i / segments;
        const x = leftX + t * spanW;
        const cy = cableYAt(t);
        const dy = deckYAt(t);
        if (this.collapseProgress > 0.15 && Math.abs(t - 0.5) < this.collapseProgress * 0.4) {
          continue;
        }
        g.moveTo(x, cy);
        g.lineTo(x, dy - 7);
      }
      g.strokePath();
      const deckThick = 15;
      g.fillStyle(1452093, 0.95);
      g.fillRect(0, baseDeckY - 6, leftX, deckThick);
      g.fillRect(rightX, baseDeckY - 6, this.viewW - rightX, deckThick);
      g.lineStyle(2, 6465740, 0.8);
      g.strokeRect(0, baseDeckY - 6, leftX, deckThick);
      g.strokeRect(rightX, baseDeckY - 6, this.viewW - rightX, deckThick);
      const ventRatio = controls.vents / 100;
      const deckColor = telemetry.stress > 70 ? 16726876 : telemetry.isDanger ? 16749634 : telemetry.isStable ? 3073437 : 3732223;
      for (let i = 0; i < segments; i++) {
        const t0 = i / segments;
        const t1 = (i + 1) / segments;
        const midT = (t0 + t1) * 0.5;
        if (this.collapseProgress > 0.25 && Math.abs(midT - 0.5) < 0.045) {
          continue;
        }
        const x0 = leftX + t0 * spanW;
        const x1 = leftX + t1 * spanW;
        const y0 = deckYAt(t0);
        const y1 = deckYAt(t1);
        const twistExpand = Math.abs(telemetry.twistRad) * Math.sin(Math.PI * midT) * 28;
        const halfH = 7.5 + twistExpand;
        const solidAlpha = 0.92 - ventRatio * 0.58;
        g.fillStyle(1188664, solidAlpha);
        g.beginPath();
        g.moveTo(x0, y0 - halfH);
        g.lineTo(x1, y1 - halfH);
        g.lineTo(x1, y1 + halfH);
        g.lineTo(x0, y0 + halfH);
        g.closePath();
        g.fillPath();
        if (ventRatio > 0.05) {
          const slotH = halfH * 1.1 * ventRatio;
          g.fillStyle(3732223, 0.28 + ventRatio * 0.35);
          g.fillRect(x0 + 3, (y0 + y1) * 0.5 - slotH * 0.5, Math.max(2, x1 - x0 - 6), slotH);
        }
        g.lineStyle(2.2, deckColor, 0.95);
        g.beginPath();
        g.moveTo(x0, y0 - halfH);
        g.lineTo(x1, y1 - halfH);
        g.moveTo(x0, y0 + halfH);
        g.lineTo(x1, y1 + halfH);
        g.strokePath();
        g.lineStyle(1.3, deckColor, 0.6);
        g.beginPath();
        g.moveTo(x0, y0 - halfH);
        g.lineTo(x1, y1 + halfH);
        g.moveTo(x0, y0 + halfH);
        g.lineTo(x1, y1 - halfH);
        g.strokePath();
      }
      const damperRatio = controls.dampers / 100;
      if (damperRatio > 0.02) {
        const damperAlpha = 0.35 + damperRatio * 0.65;
        const activeGlow = Math.min(1, telemetry.amplitude * 2.2) * damperRatio;
        const pistonColor = activeGlow > 0.25 ? 16758861 : 3732223;
        const drawDamper = (towerX, dir) => {
          const anchorX = towerX + dir * 8;
          const anchorY = baseDeckY + 56;
          const deckT = dir > 0 ? 0.08 : 0.92;
          const targetX = leftX + deckT * spanW;
          const targetY = deckYAt(deckT) + 6;
          g.lineStyle(6 + damperRatio * 4, 1718356, damperAlpha);
          g.beginPath();
          g.moveTo(anchorX, anchorY);
          g.lineTo((anchorX + targetX) * 0.5, (anchorY + targetY) * 0.5);
          g.strokePath();
          g.lineStyle(3, pistonColor, damperAlpha);
          g.beginPath();
          g.moveTo(anchorX, anchorY);
          g.lineTo(targetX, targetY);
          g.strokePath();
          g.fillStyle(pistonColor, 0.35 + activeGlow * 0.55);
          g.fillCircle((anchorX + targetX) * 0.5, (anchorY + targetY) * 0.5, 4 + damperRatio * 4);
        };
        drawDamper(leftX, 1);
        drawDamper(rightX, -1);
      }
      const beaconRate = telemetry.isDanger ? 8 : 2.2;
      const beaconPulse = 0.4 + 0.6 * Math.abs(Math.sin(this.animTime * beaconRate));
      const beaconColor = telemetry.isDanger ? 16722517 : 16749634;
      g.fillStyle(beaconColor, beaconPulse);
      g.fillCircle(leftX, topY - 4, 4.5);
      g.fillCircle(rightX, topY - 4, 4.5);
      g.fillStyle(beaconColor, beaconPulse * 0.28);
      g.fillCircle(leftX, topY - 4, 13);
      g.fillCircle(rightX, topY - 4, 13);
      void dt;
    }
    drawOscilloscope(data) {
      const g = this.scopeGfx;
      g.clear();
      const { telemetry } = data;
      const { x, y, w, h } = this.scopeRect;
      const visible = !data.isTitle;
      this.scopeHeaderText.setVisible(visible);
      this.scopeStatusText.setVisible(visible);
      this.scopeVortexText.setVisible(visible);
      this.scopeBridgeText.setVisible(visible);
      this.scopeWindText.setVisible(visible);
      if (!visible) return;
      const borderColor = telemetry.isDanger ? 16726876 : telemetry.isStable ? 3073437 : 3732223;
      g.fillStyle(331806, 0.84);
      g.fillRoundedRect(x, y, w, h, 10);
      g.lineStyle(1.6, borderColor, 0.72);
      g.strokeRoundedRect(x, y, w, h, 10);
      const plotX = x + 12;
      const plotW = w - 24;
      const plotTop = y + 22;
      const plotBottom = y + h - 22;
      const plotMidY = (plotTop + plotBottom) * 0.5;
      const maxWaveAmp = Math.max(12, (plotBottom - plotTop) * 0.42);
      g.lineStyle(1, 3732223, 0.14);
      g.beginPath();
      g.moveTo(plotX, plotMidY);
      g.lineTo(plotX + plotW, plotMidY);
      for (let i = 1; i < 6; i++) {
        const gx = plotX + plotW * i / 6;
        g.moveTo(gx, plotTop);
        g.lineTo(gx, plotBottom);
      }
      g.strokePath();
      const drawWave = (freqHz, phase, ampPx, color, glowAlpha) => {
        const samples = 84;
        g.lineStyle(6, color, glowAlpha);
        g.beginPath();
        for (let i = 0; i <= samples; i++) {
          const frac = i / samples;
          const px = plotX + frac * plotW;
          const py = plotMidY + Math.sin(frac * freqHz * Math.PI * 5.2 - phase) * ampPx;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.strokePath();
        g.lineStyle(2.2, color, 0.98);
        g.beginPath();
        for (let i = 0; i <= samples; i++) {
          const frac = i / samples;
          const px = plotX + frac * plotW;
          const py = plotMidY + Math.sin(frac * freqHz * Math.PI * 5.2 - phase) * ampPx;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.strokePath();
      };
      const vortexAmp = maxWaveAmp * (0.62 + 0.25 * (1 - data.controls.vents / 100));
      drawWave(telemetry.vortexFreqHz, data.vortexPhase, vortexAmp, 16749634, 0.22);
      const bridgeColor = telemetry.isDanger ? 16726876 : 3732223;
      const bridgeAmp = maxWaveAmp * Math.min(1, 0.35 + telemetry.amplitude * 0.72);
      drawWave(telemetry.naturalFreqHz, data.naturalPhase, bridgeAmp, bridgeColor, 0.26);
      this.scopeVortexText.setText(`VORTEX: ${telemetry.vortexFreqHz.toFixed(2)} Hz`);
      this.scopeBridgeText.setText(
        `BRIDGE: ${telemetry.naturalFreqHz.toFixed(2)} Hz (\u0394f ${telemetry.freqSeparationHz.toFixed(2)})`
      );
      this.scopeWindText.setText(`WIND: ${Math.round(telemetry.windMph)} mph`);
      if (telemetry.failed) {
        this.scopeStatusText.setText("STRUCTURAL FAILURE").setColor("#ff3b5c");
      } else if (telemetry.isDanger) {
        this.scopeStatusText.setText("RESONANCE WARNING!").setColor("#ff3b5c");
      } else if (telemetry.isStable) {
        this.scopeStatusText.setText("SAFE SEPARATION").setColor("#2ee59d");
      } else {
        this.scopeStatusText.setText("TUNING...").setColor("#ffbe5c");
      }
    }
    drawSparksAndFlash(dt) {
      const g = this.fxGfx;
      g.clear();
      if (this.lightningAlpha > 0.01) {
        g.fillStyle(11069695, this.lightningAlpha);
        g.fillRect(0, 0, this.viewW, this.viewH);
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        sp.vy += 360 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        const a = 1 - sp.life / sp.maxLife;
        g.fillStyle(sp.color, a);
        g.fillCircle(sp.x, sp.y, 2.8);
      }
    }
  };

  // src/sim/BridgePhysics.ts
  var BridgePhysics = class _BridgePhysics {
    x = 0;
    v = 0;
    phaseVortex = 0;
    phaseNatural = 0;
    smoothedAmp = 0.08;
    stress = 0;
    stableSeconds = 0;
    elapsed = 0;
    failed = false;
    /** Expose wave phases for synchronized oscilloscope rendering */
    get vortexPhase() {
      return this.phaseVortex;
    }
    get naturalPhase() {
      return this.phaseNatural;
    }
    reset() {
      this.x = 0.04;
      this.v = 0;
      this.phaseVortex = 0;
      this.phaseNatural = 0;
      this.smoothedAmp = 0.06;
      this.stress = 0;
      this.stableSeconds = 0;
      this.elapsed = 0;
      this.failed = false;
    }
    /** Map stiffness slider (0..100) to bridge natural frequency in Hz (0.45..1.95 Hz) */
    static stiffnessToHz(stiffness) {
      const clamped = Math.max(0, Math.min(100, stiffness));
      return 0.45 + clamped / 100 * 1.5;
    }
    /** Map wind speed (mph) to Strouhal vortex shedding frequency in Hz */
    static windToVortexHz(windMph) {
      return Math.max(0.35, windMph * 0.025);
    }
    step(dt, controls, scenario, options) {
      const safeDt = Math.min(Math.max(dt, 0), 0.1);
      const subSteps = Math.max(1, Math.ceil(safeDt / (1 / 120)));
      const h = safeDt / subSteps;
      const naturalFreqHz = _BridgePhysics.stiffnessToHz(controls.stiffness);
      const windMph = scenario.windProfile(this.elapsed, controls.sandboxWindMph);
      const vortexFreqHz = _BridgePhysics.windToVortexHz(windMph);
      const freqSeparationHz = Math.abs(naturalFreqHz - vortexFreqHz);
      const resonanceProximity = Math.exp(-Math.pow(freqSeparationHz / 0.17, 2));
      const ventFactor = 1 - controls.vents / 100 * 0.58;
      const dampingRatio = 0.028 + controls.dampers / 100 * 0.272;
      const windScale = Math.pow(windMph / 42, 1.35);
      const omegaN = 2 * Math.PI * naturalFreqHz;
      const omegaV = 2 * Math.PI * vortexFreqHz;
      if (!this.failed) {
        for (let i = 0; i < subSteps; i++) {
          this.elapsed += h;
          this.phaseVortex += omegaV * h;
          this.phaseNatural += omegaN * h;
          const flutterNegativeDamping = resonanceProximity * ventFactor * 0.075 * Math.min(windScale, 1.8);
          const effectiveZeta = Math.max(0.012, dampingRatio - flutterNegativeDamping);
          const driveForce = 0.38 * windScale * ventFactor * (0.45 + 1.55 * resonanceProximity) * Math.sin(this.phaseVortex);
          const acc = omegaN * omegaN * (driveForce - this.x) - 2 * effectiveZeta * omegaN * this.v;
          this.v += acc * h;
          this.x += this.v * h;
          if (Math.abs(this.x) > 1.45) {
            this.x = Math.sign(this.x) * 1.45;
            this.v *= 0.85;
          }
        }
        const instantAmp = Math.sqrt(this.x * this.x + Math.pow(this.v / omegaN, 2));
        this.smoothedAmp += (instantAmp - this.smoothedAmp) * Math.min(1, safeDt * 5.5);
        const isDanger2 = this.smoothedAmp > 0.44 || resonanceProximity > 0.62 && this.smoothedAmp > 0.3;
        const isStable2 = this.smoothedAmp < 0.36 && resonanceProximity < 0.55;
        if (!options?.isTitleDemo) {
          if (this.smoothedAmp > 0.42) {
            const excess = this.smoothedAmp - 0.42;
            const stressRate = (14 + excess * 46) * (0.65 + 0.35 * windScale);
            this.stress = Math.min(100, this.stress + stressRate * safeDt);
          } else if (this.smoothedAmp < 0.34) {
            this.stress = Math.max(0, this.stress - 11 * safeDt);
          } else {
            this.stress = Math.max(0, this.stress - 3 * safeDt);
          }
          if (options?.protectTutorial) {
            this.stress = Math.min(72, this.stress);
          }
          if (this.stress >= 100 && !scenario.isSandbox) {
            this.failed = true;
          } else if (scenario.targetSeconds > 0 && !options?.protectTutorial) {
            if (isStable2) {
              this.stableSeconds = Math.min(
                scenario.targetSeconds,
                this.stableSeconds + safeDt
              );
            } else if (isDanger2) {
              this.stableSeconds = Math.max(0, this.stableSeconds - safeDt * 0.45);
            }
          }
        }
      }
      const isDanger = this.smoothedAmp > 0.44 || resonanceProximity > 0.62 && this.smoothedAmp > 0.3;
      const isStable = !this.failed && this.smoothedAmp < 0.36 && resonanceProximity < 0.55;
      return {
        windMph,
        vortexFreqHz,
        naturalFreqHz,
        freqSeparationHz,
        resonanceProximity,
        displacement: this.x,
        amplitude: this.smoothedAmp,
        twistRad: this.x * 0.24 * (0.6 + 0.6 * resonanceProximity),
        stress: this.stress,
        stableSeconds: this.stableSeconds,
        targetSeconds: scenario.targetSeconds,
        isStable,
        isDanger,
        failed: this.failed,
        elapsed: this.elapsed,
        dampingRatio
      };
    }
  };

  // src/data/concepts.ts
  var CONCEPTS = {
    "natural-frequency": {
      id: "natural-frequency",
      kicker: "CONCEPT 1 \u2022 STRUCTURAL VIBRATION",
      title: "Natural Frequency (f\u2099)",
      explanation: "Every bridge has a built-in bounce rhythm called its Natural Frequency \u2014 just like a playground swing has one steady pace it likes to swing at. Adjusting Deck Stiffness changes how rigid the steel girder is, which shifts the bridge\u2019s natural frequency higher (stiffer) or lower (more flexible).",
      realWorld: "Real-World Connection: Engineers tune bridge truss depth and cable tension during design so everyday winds never push the deck at its natural bounce rhythm."
    },
    "vortex-shedding": {
      id: "vortex-shedding",
      kicker: "CONCEPT 2 \u2022 AERODYNAMICS",
      title: "Vortex Shedding (f\u1D65)",
      explanation: "When steady wind hits a solid flat bridge deck, it peels off the top and bottom edges in alternating swirls called vortices \u2014 like a flag flapping in a breeze. Those swirls push the deck up and down in a repeating rhythm. Opening Truss Wind-Vents lets air pass cleanly through slots in the deck, breaking up those swirling pushes!",
      realWorld: "Real-World Connection: Modern long-span bridges (like the rebuilt Tacoma Narrows and Akashi Kaiky\u014D Bridge) use open steel trusses and slotted decks so storm wind flows straight through instead of spinning into dangerous eddies."
    },
    "aeroelastic-flutter": {
      id: "aeroelastic-flutter",
      kicker: "CONCEPT 3 \u2022 RESONANCE DANGER",
      title: "Aeroelastic Flutter & Resonance",
      explanation: "When the storm\u2019s Vortex Frequency (amber wave) lines up with the bridge\u2019s Natural Frequency (cyan wave), every swirl pushes the bridge at the exact right moment. The waves amplify each other into Aeroelastic Flutter \u2014 violent twisting oscillations that can snap steel cables even in a steady 40 mph wind!",
      realWorld: "Real-World Connection: On November 7, 1940, the original Tacoma Narrows Bridge collapsed under a steady 42 mph wind because its solid plate girder trapped vortices at its exact resonant flutter frequency."
    },
    "structural-damping": {
      id: "structural-damping",
      kicker: "CONCEPT 4 \u2022 ENERGY ABSORPTION",
      title: "Hydraulic Structural Damping",
      explanation: "Even when frequencies are separated, strong wind gusts still shake a bridge. Hydraulic Dampers act like giant bicycle or car shock absorbers mounted between the towers and deck: they resist sudden motion and safely convert shaking energy into harmless warmth.",
      realWorld: "Real-World Connection: Iconic bridges like London\u2019s Millennium Bridge and the Golden Gate Bridge use hydraulic viscous dampers and tuned mass dampers to keep decks rock-steady in crowds and gales."
    },
    "active-tuning": {
      id: "active-tuning",
      kicker: "CONCEPT 5 \u2022 REAL-TIME STORM RESPONSE",
      title: "Dynamic Storm Tracking",
      explanation: "Real storms don\u2019t blow at one constant speed! As gusts surge and fade, the storm\u2019s vortex shedding frequency slides up and down on the oscilloscope. Structural engineers monitor live vibration sensors so the bridge\u2019s frequency stays safely separated across the entire storm.",
      realWorld: "Real-World Connection: Modern smart bridges carry fiber-optic strain gauges and accelerometers that stream live frequency waveforms to control rooms 24/7."
    }
  };
  var CONCEPT_ORDER = [
    "aeroelastic-flutter",
    "natural-frequency",
    "vortex-shedding",
    "structural-damping",
    "active-tuning"
  ];

  // src/ui/HudController.ts
  var HudController = class {
    uiLayer = document.getElementById("ui-layer");
    topHud = document.getElementById("top-hud");
    mentorStrip = document.getElementById("mentor-strip");
    mentorTitle = document.getElementById("mentor-strip-title");
    mentorText = document.getElementById("mentor-strip-text");
    controlDeck = document.getElementById("control-deck");
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    scenarioKicker = document.getElementById("hud-scenario-kicker");
    scenarioName = document.getElementById("hud-scenario-name");
    stressVal = document.getElementById("hud-stress-val");
    stressFill = document.getElementById("stress-fill");
    stabilityLabel = document.getElementById("hud-stability-label");
    stabilityVal = document.getElementById("hud-stability-val");
    stabilityFill = document.getElementById("stability-fill");
    btnScenarios = document.getElementById("btn-scenarios");
    btnGlossary = document.getElementById("btn-glossary");
    btnMute = document.getElementById("btn-mute");
    cardStiffness = document.getElementById("card-stiffness");
    cardVents = document.getElementById("card-vents");
    cardDampers = document.getElementById("card-dampers");
    cardWind = document.getElementById("card-wind");
    sliderStiffness = document.getElementById("slider-stiffness");
    sliderVents = document.getElementById("slider-vents");
    sliderDampers = document.getElementById("slider-dampers");
    sliderWind = document.getElementById("slider-wind");
    valStiffness = document.getElementById("val-stiffness");
    valVents = document.getElementById("val-vents");
    valDampers = document.getElementById("val-dampers");
    valWind = document.getElementById("val-wind");
    conceptModal = document.getElementById("concept-modal");
    conceptKicker = document.getElementById("concept-kicker");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptRealworld = document.getElementById("concept-realworld");
    btnConceptOk = document.getElementById("btn-concept-ok");
    resultModal = document.getElementById("result-modal");
    resultKicker = document.getElementById("result-kicker");
    resultTitle = document.getElementById("result-title");
    resultBody = document.getElementById("result-body");
    resultSummary = document.getElementById("result-summary");
    btnResultRetry = document.getElementById("btn-result-retry");
    btnResultNext = document.getElementById("btn-result-next");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    btnGlossaryClose = document.getElementById("btn-glossary-close");
    scenarioModal = document.getElementById("scenario-modal");
    scenarioGrid = document.getElementById("scenario-grid");
    btnScenarioClose = document.getElementById("btn-scenario-close");
    callbacks;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.populateGlossary();
      this.bindEvents();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.callbacks.onStartGame();
      });
      this.sliderStiffness.addEventListener("input", () => {
        this.callbacks.onControlChange("stiffness", Number(this.sliderStiffness.value));
      });
      this.sliderVents.addEventListener("input", () => {
        this.callbacks.onControlChange("vents", Number(this.sliderVents.value));
      });
      this.sliderDampers.addEventListener("input", () => {
        this.callbacks.onControlChange("dampers", Number(this.sliderDampers.value));
      });
      this.sliderWind.addEventListener("input", () => {
        this.callbacks.onControlChange("sandboxWindMph", Number(this.sliderWind.value));
      });
      this.btnConceptOk.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.hideConceptModal();
        this.callbacks.onConceptDismiss();
      });
      this.btnResultRetry.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.hideResultModal();
        this.callbacks.onRetryScenario();
      });
      this.btnResultNext.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.hideResultModal();
        this.callbacks.onNextScenario();
      });
      this.btnGlossary.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.glossaryModal.classList.remove("hidden");
        this.syncModalLayer();
        this.callbacks.onModalPauseChange(true);
      });
      this.btnGlossaryClose.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.glossaryModal.classList.add("hidden");
        this.syncModalLayer();
        this.callbacks.onModalPauseChange(this.hasAnyModalOpen());
      });
      this.btnScenarios.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.scenarioModal.classList.remove("hidden");
        this.syncModalLayer();
        this.callbacks.onModalPauseChange(true);
      });
      this.btnScenarioClose.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.scenarioModal.classList.add("hidden");
        this.syncModalLayer();
        this.callbacks.onModalPauseChange(this.hasAnyModalOpen());
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.setMuteLabel(muted);
      });
    }
    setMuteLabel(muted) {
      this.btnMute.textContent = muted ? "Muted" : "SFX On";
    }
    hasAnyModalOpen() {
      return !this.conceptModal.classList.contains("hidden") || !this.resultModal.classList.contains("hidden") || !this.glossaryModal.classList.contains("hidden") || !this.scenarioModal.classList.contains("hidden");
    }
    syncModalLayer() {
      this.uiLayer.classList.toggle("modal-open", this.hasAnyModalOpen());
    }
    showTitle() {
      this.titleOverlay.classList.remove("hidden");
      this.topHud.classList.add("hidden");
      this.mentorStrip.classList.add("hidden");
      this.controlDeck.classList.add("hidden");
      this.hideAllModals();
    }
    showGameplay() {
      this.titleOverlay.classList.add("hidden");
      this.topHud.classList.remove("hidden");
      this.mentorStrip.classList.remove("hidden");
      this.controlDeck.classList.remove("hidden");
      this.syncModalLayer();
    }
    hideAllModals() {
      this.conceptModal.classList.add("hidden");
      this.resultModal.classList.add("hidden");
      this.glossaryModal.classList.add("hidden");
      this.scenarioModal.classList.add("hidden");
      this.syncModalLayer();
    }
    syncScenario(scenario, controls, completedIds) {
      this.scenarioKicker.textContent = scenario.kicker;
      this.scenarioName.textContent = scenario.name;
      if (scenario.isSandbox) {
        this.cardWind.classList.remove("hidden");
        this.controlDeck.classList.add("has-wind-control");
        this.stabilityLabel.textContent = "Lab Mode";
      } else {
        this.cardWind.classList.add("hidden");
        this.controlDeck.classList.remove("has-wind-control");
        this.stabilityLabel.textContent = "Stability Test";
      }
      this.syncControls(controls);
      this.renderScenarioPicker(scenario.index, completedIds);
    }
    syncControls(controls) {
      this.sliderStiffness.value = String(Math.round(controls.stiffness));
      this.sliderVents.value = String(Math.round(controls.vents));
      this.sliderDampers.value = String(Math.round(controls.dampers));
      this.sliderWind.value = String(Math.round(controls.sandboxWindMph));
      const hz = BridgePhysics.stiffnessToHz(controls.stiffness);
      this.valStiffness.textContent = `${hz.toFixed(2)} Hz`;
      this.valVents.textContent = `${Math.round(controls.vents)}% Open`;
      this.valDampers.textContent = `${Math.round(controls.dampers)}%`;
      this.valWind.textContent = `${Math.round(controls.sandboxWindMph)} mph`;
    }
    syncTelemetry(telemetry, scenario) {
      const stressPct = Math.round(telemetry.stress);
      this.stressVal.textContent = `${stressPct}%`;
      this.stressFill.style.width = `${stressPct}%`;
      if (scenario.isSandbox) {
        this.stabilityVal.textContent = telemetry.isDanger ? "RESONANCE!" : "FREE LAB";
        this.stabilityFill.style.width = telemetry.isDanger ? "100%" : "100%";
        this.stabilityFill.style.background = telemetry.isDanger ? "var(--danger)" : "linear-gradient(90deg, #1bb8ff, var(--safe))";
      } else {
        const pct = Math.min(100, telemetry.stableSeconds / Math.max(1, telemetry.targetSeconds) * 100);
        this.stabilityVal.textContent = `${telemetry.stableSeconds.toFixed(1)} / ${telemetry.targetSeconds}s`;
        this.stabilityFill.style.width = `${pct.toFixed(1)}%`;
        this.stabilityFill.style.background = "linear-gradient(90deg, #1bb8ff, var(--safe))";
      }
    }
    setMentorGuidance(title, text, highlightControl) {
      this.mentorTitle.textContent = title;
      this.mentorText.textContent = text;
      this.cardStiffness.classList.toggle("highlight", highlightControl === "stiffness");
      this.cardVents.classList.toggle("highlight", highlightControl === "vents");
      this.cardDampers.classList.toggle("highlight", highlightControl === "dampers");
    }
    showConceptModal(conceptId) {
      const entry = CONCEPTS[conceptId];
      if (!entry) return;
      this.conceptKicker.textContent = entry.kicker;
      this.conceptTitle.textContent = entry.title;
      this.conceptBody.textContent = entry.explanation;
      this.conceptRealworld.innerHTML = `<strong>Real-World Engineering:</strong> ${entry.realWorld.replace(/^Real-World Connection:\s*/i, "")}`;
      this.conceptModal.classList.remove("hidden");
      this.syncModalLayer();
      this.callbacks.onModalPauseChange(true);
    }
    hideConceptModal() {
      this.conceptModal.classList.add("hidden");
      this.syncModalLayer();
      this.callbacks.onModalPauseChange(this.hasAnyModalOpen());
    }
    showResultModal(opts) {
      if (opts.passed) {
        this.resultKicker.textContent = `${opts.scenario.kicker} \u2022 PASSED`;
        this.resultTitle.textContent = "Bridge Stabilized!";
        this.resultBody.textContent = opts.scenario.successSummary;
        this.resultSummary.innerHTML = `<strong>Lab Score:</strong> ${opts.score} pts \u2014 Structural integrity preserved with zero aeroelastic failure.`;
        this.btnResultNext.classList.toggle("hidden", !opts.hasNext);
        this.btnResultNext.textContent = opts.scenario.index === 3 ? "Enter Free Sandbox" : "Next Storm Test";
      } else {
        this.resultKicker.textContent = `${opts.scenario.kicker} \u2022 STRUCTURAL FAILURE`;
        this.resultTitle.textContent = "Aeroelastic Flutter Collapse!";
        this.resultBody.textContent = "The storm\u2019s vortex shedding locked onto the bridge\u2019s natural frequency, building destructive twisting waves until the deck girders snapped.";
        this.resultSummary.innerHTML = "<strong>Dr. Vance\u2019s Tip:</strong> Immediately separate the cyan Bridge wave from the amber Vortex wave using Deck Stiffness, then open Truss Wind-Vents and raise Hydraulic Dampers!";
        this.btnResultNext.classList.add("hidden");
      }
      this.resultModal.classList.remove("hidden");
      this.syncModalLayer();
      this.callbacks.onModalPauseChange(true);
    }
    hideResultModal() {
      this.resultModal.classList.add("hidden");
      this.syncModalLayer();
      this.callbacks.onModalPauseChange(this.hasAnyModalOpen());
    }
    populateGlossary() {
      this.glossaryList.innerHTML = "";
      for (const id of CONCEPT_ORDER) {
        const c = CONCEPTS[id];
        const item = document.createElement("div");
        item.className = "glossary-item";
        item.innerHTML = `
        <h4>${c.title}</h4>
        <p>${c.explanation}</p>
        <div class="rw-tag">${c.realWorld}</div>
      `;
        this.glossaryList.appendChild(item);
      }
    }
    renderScenarioPicker(activeIndex, completedIds) {
      this.scenarioGrid.innerHTML = "";
      for (const sc of SCENARIOS) {
        const btn = document.createElement("button");
        btn.className = `scenario-option${sc.index === activeIndex ? " active" : ""}`;
        const badge = completedIds.has(sc.id) ? " \u2713" : "";
        btn.innerHTML = `
        <div class="sc-title">${sc.index + 1}. ${sc.name}${badge}</div>
        <div class="sc-desc">${sc.shortDesc}</div>
      `;
        btn.addEventListener("click", () => {
          this.callbacks.onUiClick();
          this.scenarioModal.classList.add("hidden");
          this.callbacks.onModalPauseChange(false);
          this.callbacks.onSelectScenario(sc.index);
        });
        this.scenarioGrid.appendChild(btn);
      }
    }
  };

  // src/main.ts
  var BridgeResonanceGame = class {
    physics = new BridgePhysics();
    audio = new LabAudio();
    hud;
    scene;
    phaserGame;
    screen = "title";
    paused = false;
    scenarioIndex = 0;
    score = 0;
    lives = 3;
    tutorialStepIndex = 0;
    tutorialCompleted = false;
    resultShown = false;
    completedIds = /* @__PURE__ */ new Set();
    seenConcepts = /* @__PURE__ */ new Set();
    controls = {
      stiffness: 40,
      vents: 0,
      dampers: 10,
      sandboxWindMph: 42
    };
    telemetry;
    constructor() {
      this.telemetry = this.physics.step(0, this.controls, SCENARIOS[0], {
        isTitleDemo: true
      });
    }
    boot() {
      void this.audio.preload();
      void this.hydrateProgress();
      this.hud = new HudController({
        onStartGame: () => this.startGame(),
        onControlChange: (key, val) => this.handleControlInput(key, val),
        onConceptDismiss: () => this.handleConceptDismiss(),
        onSelectScenario: (idx) => this.loadScenario(idx, true),
        onRetryScenario: () => this.loadScenario(this.scenarioIndex, true),
        onNextScenario: () => {
          const nextIdx = Math.min(SCENARIOS.length - 1, this.scenarioIndex + 1);
          this.loadScenario(nextIdx, true);
        },
        onToggleMute: () => {
          this.audio.unlockAndStart();
          return this.audio.toggleMute();
        },
        onModalPauseChange: (isPaused) => {
          this.paused = isPaused;
        },
        onUiClick: () => {
          this.audio.unlockAndStart();
          this.audio.playClick();
        }
      });
      this.hud.setMuteLabel(this.audio.isMuted());
      this.scene = new LabScene();
      this.scene.bindEngine({
        getRenderData: () => ({
          controls: this.controls,
          telemetry: this.telemetry,
          vortexPhase: this.physics.vortexPhase,
          naturalPhase: this.physics.naturalPhase,
          isTitle: this.screen === "title"
        }),
        onStep: (dt) => this.stepSimulation(dt),
        onReady: () => {
          if (this.screen === "title") {
            this.hud.showTitle();
          }
        }
      });
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#06101c",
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
      this.bindKeyboardShortcuts();
      this.registerWindowHandle();
    }
    async hydrateProgress() {
      try {
        const saved = await loadState("bridge_resonance_progress_v1", {
          completedIds: [],
          seenConcepts: [],
          bestScore: 0
        });
        for (const id of saved.completedIds || []) this.completedIds.add(id);
        for (const c of saved.seenConcepts || []) this.seenConcepts.add(c);
        this.score = Math.max(this.score, saved.bestScore || 0);
      } catch {
      }
    }
    bindKeyboardShortcuts() {
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startGame();
          return;
        }
        if (e.key === "m" || e.key === "M") {
          this.audio.unlockAndStart();
          this.hud.setMuteLabel(this.audio.toggleMute());
          return;
        }
        if (this.screen !== "playing" || this.paused) return;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          this.handleControlInput("stiffness", Math.min(100, this.controls.stiffness + 4));
        } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          this.handleControlInput("stiffness", Math.max(0, this.controls.stiffness - 4));
        } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
          this.handleControlInput("vents", Math.min(100, this.controls.vents + 5));
        } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
          this.handleControlInput("vents", Math.max(0, this.controls.vents - 5));
        } else if (e.key === "e" || e.key === "E") {
          this.handleControlInput("dampers", Math.min(100, this.controls.dampers + 5));
        } else if (e.key === "q" || e.key === "Q") {
          this.handleControlInput("dampers", Math.max(0, this.controls.dampers - 5));
        }
      });
    }
    startGame() {
      this.audio.unlockAndStart();
      this.audio.playClick();
      this.screen = "playing";
      this.lives = 3;
      this.hud.showGameplay();
      this.loadScenario(0, true);
    }
    loadScenario(index, triggerIntroConcept = false) {
      this.scenarioIndex = Math.max(0, Math.min(SCENARIOS.length - 1, index));
      const sc = SCENARIOS[this.scenarioIndex];
      this.physics.reset();
      this.scene?.resetCollapse();
      this.resultShown = false;
      this.paused = false;
      this.screen = "playing";
      this.controls = {
        stiffness: sc.initialControls.stiffness,
        vents: sc.initialControls.vents,
        dampers: sc.initialControls.dampers,
        sandboxWindMph: 42
      };
      this.tutorialStepIndex = 0;
      this.tutorialCompleted = !sc.isTutorial;
      this.telemetry = this.physics.step(0, this.controls, sc, {
        protectTutorial: sc.isTutorial && !this.tutorialCompleted
      });
      this.hud.hideAllModals();
      this.hud.syncScenario(sc, this.controls, this.completedIds);
      this.hud.syncTelemetry(this.telemetry, sc);
      this.updateMentorGuidance();
      if (triggerIntroConcept && !sc.isTutorial && sc.introConcept && !this.seenConcepts.has(sc.introConcept)) {
        this.seenConcepts.add(sc.introConcept);
        this.saveProgress();
        this.hud.showConceptModal(sc.introConcept);
      }
    }
    handleControlInput(key, value) {
      this.audio.unlockAndStart();
      const prev = this.controls[key];
      if (prev === value) return;
      this.controls[key] = value;
      if (key === "vents") {
        this.audio.playVent();
      } else if (key === "dampers") {
        this.audio.playDamper();
      } else {
        this.audio.playSlider();
      }
      this.hud.syncControls(this.controls);
    }
    handleConceptDismiss() {
      this.paused = this.hud.hasAnyModalOpen();
      this.updateMentorGuidance();
    }
    updateMentorGuidance() {
      const sc = SCENARIOS[this.scenarioIndex];
      if (sc.isTutorial && !this.tutorialCompleted) {
        const step = TUTORIAL_STEPS[this.tutorialStepIndex];
        if (step) {
          this.hud.setMentorGuidance(step.mentorTitle, step.mentorPrompt, step.highlightControl);
          return;
        }
      }
      this.hud.setMentorGuidance(
        "DR. ELENA VANCE \u2022 STRUCTURAL MENTOR",
        sc.mentorTip,
        null
      );
    }
    stepSimulation(dt) {
      const sc = SCENARIOS[this.scenarioIndex];
      if (this.screen === "title") {
        this.controls.stiffness = 40;
        this.controls.vents = 0;
        this.controls.dampers = 8;
        this.telemetry = this.physics.step(dt, this.controls, SCENARIOS[0], {
          isTitleDemo: true
        });
        this.audio.updateWind(this.telemetry.windMph, false);
        return;
      }
      if (this.paused || this.resultShown) {
        this.audio.updateWind(this.telemetry.windMph, false);
        return;
      }
      const protectTutorial = Boolean(sc.isTutorial && !this.tutorialCompleted);
      this.telemetry = this.physics.step(dt, this.controls, sc, {
        protectTutorial
      });
      this.hud.syncTelemetry(this.telemetry, sc);
      this.audio.updateWind(this.telemetry.windMph, true);
      if (this.telemetry.isDanger && !this.telemetry.failed) {
        this.audio.playAlarmPulse();
      }
      if (sc.isTutorial && !this.tutorialCompleted) {
        const currentStep = TUTORIAL_STEPS[this.tutorialStepIndex];
        if (currentStep && currentStep.checkComplete(this.controls, this.telemetry)) {
          this.audio.playClick();
          this.tutorialStepIndex += 1;
          if (this.tutorialStepIndex < TUTORIAL_STEPS.length) {
            const nextStep = TUTORIAL_STEPS[this.tutorialStepIndex];
            this.updateMentorGuidance();
            if (nextStep.conceptToTrigger && !this.seenConcepts.has(nextStep.conceptToTrigger)) {
              this.seenConcepts.add(nextStep.conceptToTrigger);
              this.saveProgress();
              this.hud.showConceptModal(nextStep.conceptToTrigger);
            }
          } else {
            this.tutorialCompleted = true;
            this.updateMentorGuidance();
          }
        }
      }
      if (this.telemetry.failed) {
        this.resultShown = true;
        this.screen = "gameover";
        this.lives = Math.max(0, this.lives - 1);
        this.audio.playFail();
        this.hud.showResultModal({
          passed: false,
          scenario: sc,
          hasNext: false,
          score: this.score
        });
      } else if (sc.targetSeconds > 0 && this.telemetry.stableSeconds >= sc.targetSeconds) {
        this.resultShown = true;
        this.completedIds.add(sc.id);
        this.score += 250 + Math.round((100 - this.telemetry.stress) * 2);
        this.saveProgress();
        this.audio.playSuccess();
        this.hud.showResultModal({
          passed: true,
          scenario: sc,
          hasNext: this.scenarioIndex < SCENARIOS.length - 1,
          score: this.score
        });
      }
    }
    saveProgress() {
      void saveState("bridge_resonance_progress_v1", {
        completedIds: Array.from(this.completedIds),
        seenConcepts: Array.from(this.seenConcepts),
        bestScore: this.score
      });
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return {
            screen: self.screen,
            score: self.score,
            lives: self.lives,
            scenarioId: SCENARIOS[self.scenarioIndex].id,
            scenarioIndex: self.scenarioIndex,
            completedScenarios: self.completedIds.size,
            paused: self.paused,
            controls: { ...self.controls },
            telemetry: { ...self.telemetry },
            player: { x: 0, y: Math.round(self.telemetry.displacement * 100) }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startGame() {
          self.startGame();
        },
        loadScenario(index) {
          self.loadScenario(index, false);
        },
        setControls(partial) {
          Object.assign(self.controls, partial);
          self.hud.syncControls(self.controls);
        }
      };
    }
  };
  var app = new BridgeResonanceGame();
  void app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTF2OGRzSS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vTGFiQXVkaW8udHMiLCAiLi4vc3JjL2RhdGEvc2NlbmFyaW9zLnRzIiwgIi4uL3NyYy9zY2VuZXMvTGFiU2NlbmUudHMiLCAiLi4vc3JjL3NpbS9CcmlkZ2VQaHlzaWNzLnRzIiwgIi4uL3NyYy9kYXRhL2NvbmNlcHRzLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8vTGFiQXVkaW8nO1xuaW1wb3J0IHsgU0NFTkFSSU9TLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vZGF0YS9zY2VuYXJpb3MnO1xuaW1wb3J0IHsgTGFiU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9MYWJTY2VuZSc7XG5pbXBvcnQgeyBCcmlkZ2VQaHlzaWNzIH0gZnJvbSAnLi9zaW0vQnJpZGdlUGh5c2ljcyc7XG5pbXBvcnQge1xuICBCcmlkZ2VDb250cm9sU3RhdGUsXG4gIENvbmNlcHRJZCxcbiAgR2FtZVNjcmVlbixcbiAgU2ltdWxhdGlvblRlbGVtZXRyeSxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcblxuaW50ZXJmYWNlIFNhdmVkUHJvZ3Jlc3Mge1xuICBjb21wbGV0ZWRJZHM6IHN0cmluZ1tdO1xuICBzZWVuQ29uY2VwdHM6IENvbmNlcHRJZFtdO1xuICBiZXN0U2NvcmU6IG51bWJlcjtcbn1cblxuY2xhc3MgQnJpZGdlUmVzb25hbmNlR2FtZSB7XG4gIHByaXZhdGUgcGh5c2ljcyA9IG5ldyBCcmlkZ2VQaHlzaWNzKCk7XG4gIHByaXZhdGUgYXVkaW8gPSBuZXcgTGFiQXVkaW8oKTtcbiAgcHJpdmF0ZSBodWQhOiBIdWRDb250cm9sbGVyO1xuICBwcml2YXRlIHNjZW5lITogTGFiU2NlbmU7XG4gIHByaXZhdGUgcGhhc2VyR2FtZSE6IFBoYXNlci5HYW1lO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzY2VuYXJpb0luZGV4ID0gMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSAzO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcEluZGV4ID0gMDtcbiAgcHJpdmF0ZSB0dXRvcmlhbENvbXBsZXRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHJlc3VsdFNob3duID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZWRJZHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBzZWVuQ29uY2VwdHMgPSBuZXcgU2V0PENvbmNlcHRJZD4oKTtcblxuICBwcml2YXRlIGNvbnRyb2xzOiBCcmlkZ2VDb250cm9sU3RhdGUgPSB7XG4gICAgc3RpZmZuZXNzOiA0MCxcbiAgICB2ZW50czogMCxcbiAgICBkYW1wZXJzOiAxMCxcbiAgICBzYW5kYm94V2luZE1waDogNDIsXG4gIH07XG5cbiAgcHJpdmF0ZSB0ZWxlbWV0cnk6IFNpbXVsYXRpb25UZWxlbWV0cnk7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy50ZWxlbWV0cnkgPSB0aGlzLnBoeXNpY3Muc3RlcCgwLCB0aGlzLmNvbnRyb2xzLCBTQ0VOQVJJT1NbMF0sIHtcbiAgICAgIGlzVGl0bGVEZW1vOiB0cnVlLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGJvb3QoKTogdm9pZCB7XG4gICAgdm9pZCB0aGlzLmF1ZGlvLnByZWxvYWQoKTtcbiAgICB2b2lkIHRoaXMuaHlkcmF0ZVByb2dyZXNzKCk7XG5cbiAgICB0aGlzLmh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHtcbiAgICAgIG9uU3RhcnRHYW1lOiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgb25Db250cm9sQ2hhbmdlOiAoa2V5LCB2YWwpID0+IHRoaXMuaGFuZGxlQ29udHJvbElucHV0KGtleSwgdmFsKSxcbiAgICAgIG9uQ29uY2VwdERpc21pc3M6ICgpID0+IHRoaXMuaGFuZGxlQ29uY2VwdERpc21pc3MoKSxcbiAgICAgIG9uU2VsZWN0U2NlbmFyaW86IChpZHgpID0+IHRoaXMubG9hZFNjZW5hcmlvKGlkeCwgdHJ1ZSksXG4gICAgICBvblJldHJ5U2NlbmFyaW86ICgpID0+IHRoaXMubG9hZFNjZW5hcmlvKHRoaXMuc2NlbmFyaW9JbmRleCwgdHJ1ZSksXG4gICAgICBvbk5leHRTY2VuYXJpbzogKCkgPT4ge1xuICAgICAgICBjb25zdCBuZXh0SWR4ID0gTWF0aC5taW4oU0NFTkFSSU9TLmxlbmd0aCAtIDEsIHRoaXMuc2NlbmFyaW9JbmRleCArIDEpO1xuICAgICAgICB0aGlzLmxvYWRTY2VuYXJpbyhuZXh0SWR4LCB0cnVlKTtcbiAgICAgIH0sXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgICByZXR1cm4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB9LFxuICAgICAgb25Nb2RhbFBhdXNlQ2hhbmdlOiAoaXNQYXVzZWQpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBpc1BhdXNlZDtcbiAgICAgIH0sXG4gICAgICBvblVpQ2xpY2s6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgfSxcbiAgICB9KTtcbiAgICB0aGlzLmh1ZC5zZXRNdXRlTGFiZWwodGhpcy5hdWRpby5pc011dGVkKCkpO1xuXG4gICAgdGhpcy5zY2VuZSA9IG5ldyBMYWJTY2VuZSgpO1xuICAgIHRoaXMuc2NlbmUuYmluZEVuZ2luZSh7XG4gICAgICBnZXRSZW5kZXJEYXRhOiAoKSA9PiAoe1xuICAgICAgICBjb250cm9sczogdGhpcy5jb250cm9scyxcbiAgICAgICAgdGVsZW1ldHJ5OiB0aGlzLnRlbGVtZXRyeSxcbiAgICAgICAgdm9ydGV4UGhhc2U6IHRoaXMucGh5c2ljcy52b3J0ZXhQaGFzZSxcbiAgICAgICAgbmF0dXJhbFBoYXNlOiB0aGlzLnBoeXNpY3MubmF0dXJhbFBoYXNlLFxuICAgICAgICBpc1RpdGxlOiB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyxcbiAgICAgIH0pLFxuICAgICAgb25TdGVwOiAoZHQpID0+IHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpLFxuICAgICAgb25SZWFkeTogKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgICB0aGlzLmh1ZC5zaG93VGl0bGUoKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMucGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzA2MTAxYycsXG4gICAgICBzY2FsZToge1xuICAgICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgICAgfSxcbiAgICAgIHJlbmRlcjoge1xuICAgICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIH0sXG4gICAgICBzY2VuZTogW3RoaXMuc2NlbmVdLFxuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kS2V5Ym9hcmRTaG9ydGN1dHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVQcm9ncmVzcygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRQcm9ncmVzcz4oJ2JyaWRnZV9yZXNvbmFuY2VfcHJvZ3Jlc3NfdjEnLCB7XG4gICAgICAgIGNvbXBsZXRlZElkczogW10sXG4gICAgICAgIHNlZW5Db25jZXB0czogW10sXG4gICAgICAgIGJlc3RTY29yZTogMCxcbiAgICAgIH0pO1xuICAgICAgZm9yIChjb25zdCBpZCBvZiBzYXZlZC5jb21wbGV0ZWRJZHMgfHwgW10pIHRoaXMuY29tcGxldGVkSWRzLmFkZChpZCk7XG4gICAgICBmb3IgKGNvbnN0IGMgb2Ygc2F2ZWQuc2VlbkNvbmNlcHRzIHx8IFtdKSB0aGlzLnNlZW5Db25jZXB0cy5hZGQoYyk7XG4gICAgICB0aGlzLnNjb3JlID0gTWF0aC5tYXgodGhpcy5zY29yZSwgc2F2ZWQuYmVzdFNjb3JlIHx8IDApO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbGJhY2sgY2xlYW5seSBpZiBzdG9yYWdlIGlzIHVuYXZhaWxhYmxlXG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kS2V5Ym9hcmRTaG9ydGN1dHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgICB0aGlzLmh1ZC5zZXRNdXRlTGFiZWwodGhpcy5hdWRpby50b2dnbGVNdXRlKCkpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuO1xuXG4gICAgICBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmtleSA9PT0gJ2QnIHx8IGUua2V5ID09PSAnRCcpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVDb250cm9sSW5wdXQoJ3N0aWZmbmVzcycsIE1hdGgubWluKDEwMCwgdGhpcy5jb250cm9scy5zdGlmZm5lc3MgKyA0KSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVDb250cm9sSW5wdXQoJ3N0aWZmbmVzcycsIE1hdGgubWF4KDAsIHRoaXMuY29udHJvbHMuc3RpZmZuZXNzIC0gNCkpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAndycgfHwgZS5rZXkgPT09ICdXJykge1xuICAgICAgICB0aGlzLmhhbmRsZUNvbnRyb2xJbnB1dCgndmVudHMnLCBNYXRoLm1pbigxMDAsIHRoaXMuY29udHJvbHMudmVudHMgKyA1KSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dEb3duJyB8fCBlLmtleSA9PT0gJ3MnIHx8IGUua2V5ID09PSAnUycpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVDb250cm9sSW5wdXQoJ3ZlbnRzJywgTWF0aC5tYXgoMCwgdGhpcy5jb250cm9scy52ZW50cyAtIDUpKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdlJyB8fCBlLmtleSA9PT0gJ0UnKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlQ29udHJvbElucHV0KCdkYW1wZXJzJywgTWF0aC5taW4oMTAwLCB0aGlzLmNvbnRyb2xzLmRhbXBlcnMgKyA1KSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAncScgfHwgZS5rZXkgPT09ICdRJykge1xuICAgICAgICB0aGlzLmhhbmRsZUNvbnRyb2xJbnB1dCgnZGFtcGVycycsIE1hdGgubWF4KDAsIHRoaXMuY29udHJvbHMuZGFtcGVycyAtIDUpKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5saXZlcyA9IDM7XG4gICAgdGhpcy5odWQuc2hvd0dhbWVwbGF5KCk7XG4gICAgdGhpcy5sb2FkU2NlbmFyaW8oMCwgdHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgbG9hZFNjZW5hcmlvKGluZGV4OiBudW1iZXIsIHRyaWdnZXJJbnRyb0NvbmNlcHQgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmFyaW9JbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKFNDRU5BUklPUy5sZW5ndGggLSAxLCBpbmRleCkpO1xuICAgIGNvbnN0IHNjID0gU0NFTkFSSU9TW3RoaXMuc2NlbmFyaW9JbmRleF07XG5cbiAgICB0aGlzLnBoeXNpY3MucmVzZXQoKTtcbiAgICB0aGlzLnNjZW5lPy5yZXNldENvbGxhcHNlKCk7XG4gICAgdGhpcy5yZXN1bHRTaG93biA9IGZhbHNlO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG5cbiAgICB0aGlzLmNvbnRyb2xzID0ge1xuICAgICAgc3RpZmZuZXNzOiBzYy5pbml0aWFsQ29udHJvbHMuc3RpZmZuZXNzLFxuICAgICAgdmVudHM6IHNjLmluaXRpYWxDb250cm9scy52ZW50cyxcbiAgICAgIGRhbXBlcnM6IHNjLmluaXRpYWxDb250cm9scy5kYW1wZXJzLFxuICAgICAgc2FuZGJveFdpbmRNcGg6IDQyLFxuICAgIH07XG5cbiAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID0gMDtcbiAgICB0aGlzLnR1dG9yaWFsQ29tcGxldGVkID0gIXNjLmlzVHV0b3JpYWw7XG5cbiAgICB0aGlzLnRlbGVtZXRyeSA9IHRoaXMucGh5c2ljcy5zdGVwKDAsIHRoaXMuY29udHJvbHMsIHNjLCB7XG4gICAgICBwcm90ZWN0VHV0b3JpYWw6IHNjLmlzVHV0b3JpYWwgJiYgIXRoaXMudHV0b3JpYWxDb21wbGV0ZWQsXG4gICAgfSk7XG5cbiAgICB0aGlzLmh1ZC5oaWRlQWxsTW9kYWxzKCk7XG4gICAgdGhpcy5odWQuc3luY1NjZW5hcmlvKHNjLCB0aGlzLmNvbnRyb2xzLCB0aGlzLmNvbXBsZXRlZElkcyk7XG4gICAgdGhpcy5odWQuc3luY1RlbGVtZXRyeSh0aGlzLnRlbGVtZXRyeSwgc2MpO1xuICAgIHRoaXMudXBkYXRlTWVudG9yR3VpZGFuY2UoKTtcblxuICAgIGlmIChcbiAgICAgIHRyaWdnZXJJbnRyb0NvbmNlcHQgJiZcbiAgICAgICFzYy5pc1R1dG9yaWFsICYmXG4gICAgICBzYy5pbnRyb0NvbmNlcHQgJiZcbiAgICAgICF0aGlzLnNlZW5Db25jZXB0cy5oYXMoc2MuaW50cm9Db25jZXB0KVxuICAgICkge1xuICAgICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKHNjLmludHJvQ29uY2VwdCk7XG4gICAgICB0aGlzLnNhdmVQcm9ncmVzcygpO1xuICAgICAgdGhpcy5odWQuc2hvd0NvbmNlcHRNb2RhbChzYy5pbnRyb0NvbmNlcHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQ29udHJvbElucHV0KGtleToga2V5b2YgQnJpZGdlQ29udHJvbFN0YXRlLCB2YWx1ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIGNvbnN0IHByZXYgPSB0aGlzLmNvbnRyb2xzW2tleV07XG4gICAgaWYgKHByZXYgPT09IHZhbHVlKSByZXR1cm47XG4gICAgdGhpcy5jb250cm9sc1trZXldID0gdmFsdWU7XG5cbiAgICBpZiAoa2V5ID09PSAndmVudHMnKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlWZW50KCk7XG4gICAgfSBlbHNlIGlmIChrZXkgPT09ICdkYW1wZXJzJykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5RGFtcGVyKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNsaWRlcigpO1xuICAgIH1cblxuICAgIHRoaXMuaHVkLnN5bmNDb250cm9scyh0aGlzLmNvbnRyb2xzKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQ29uY2VwdERpc21pc3MoKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSB0aGlzLmh1ZC5oYXNBbnlNb2RhbE9wZW4oKTtcbiAgICB0aGlzLnVwZGF0ZU1lbnRvckd1aWRhbmNlKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU1lbnRvckd1aWRhbmNlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNjID0gU0NFTkFSSU9TW3RoaXMuc2NlbmFyaW9JbmRleF07XG4gICAgaWYgKHNjLmlzVHV0b3JpYWwgJiYgIXRoaXMudHV0b3JpYWxDb21wbGV0ZWQpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1t0aGlzLnR1dG9yaWFsU3RlcEluZGV4XTtcbiAgICAgIGlmIChzdGVwKSB7XG4gICAgICAgIHRoaXMuaHVkLnNldE1lbnRvckd1aWRhbmNlKHN0ZXAubWVudG9yVGl0bGUsIHN0ZXAubWVudG9yUHJvbXB0LCBzdGVwLmhpZ2hsaWdodENvbnRyb2wpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuaHVkLnNldE1lbnRvckd1aWRhbmNlKFxuICAgICAgJ0RSLiBFTEVOQSBWQU5DRSBcdTIwMjIgU1RSVUNUVVJBTCBNRU5UT1InLFxuICAgICAgc2MubWVudG9yVGlwLFxuICAgICAgbnVsbFxuICAgICk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNjID0gU0NFTkFSSU9TW3RoaXMuc2NlbmFyaW9JbmRleF07XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIC8vIExpdmUgZHJhbWF0aWMgYnJpZGdlIHJlc29uYW5jZSBkZW1vIGJlaGluZCB0aXRsZSBzY3JlZW5cbiAgICAgIHRoaXMuY29udHJvbHMuc3RpZmZuZXNzID0gNDA7XG4gICAgICB0aGlzLmNvbnRyb2xzLnZlbnRzID0gMDtcbiAgICAgIHRoaXMuY29udHJvbHMuZGFtcGVycyA9IDg7XG4gICAgICB0aGlzLnRlbGVtZXRyeSA9IHRoaXMucGh5c2ljcy5zdGVwKGR0LCB0aGlzLmNvbnRyb2xzLCBTQ0VOQVJJT1NbMF0sIHtcbiAgICAgICAgaXNUaXRsZURlbW86IHRydWUsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYXVkaW8udXBkYXRlV2luZCh0aGlzLnRlbGVtZXRyeS53aW5kTXBoLCBmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGF1c2VkIHx8IHRoaXMucmVzdWx0U2hvd24pIHtcbiAgICAgIHRoaXMuYXVkaW8udXBkYXRlV2luZCh0aGlzLnRlbGVtZXRyeS53aW5kTXBoLCBmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgcHJvdGVjdFR1dG9yaWFsID0gQm9vbGVhbihzYy5pc1R1dG9yaWFsICYmICF0aGlzLnR1dG9yaWFsQ29tcGxldGVkKTtcbiAgICB0aGlzLnRlbGVtZXRyeSA9IHRoaXMucGh5c2ljcy5zdGVwKGR0LCB0aGlzLmNvbnRyb2xzLCBzYywge1xuICAgICAgcHJvdGVjdFR1dG9yaWFsLFxuICAgIH0pO1xuXG4gICAgdGhpcy5odWQuc3luY1RlbGVtZXRyeSh0aGlzLnRlbGVtZXRyeSwgc2MpO1xuICAgIHRoaXMuYXVkaW8udXBkYXRlV2luZCh0aGlzLnRlbGVtZXRyeS53aW5kTXBoLCB0cnVlKTtcblxuICAgIGlmICh0aGlzLnRlbGVtZXRyeS5pc0RhbmdlciAmJiAhdGhpcy50ZWxlbWV0cnkuZmFpbGVkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlBbGFybVB1bHNlKCk7XG4gICAgfVxuXG4gICAgLy8gQWR2YW5jZSBndWlkZWQgaW50ZXJhY3RpdmUgdHV0b3JpYWwgc3RlcHNcbiAgICBpZiAoc2MuaXNUdXRvcmlhbCAmJiAhdGhpcy50dXRvcmlhbENvbXBsZXRlZCkge1xuICAgICAgY29uc3QgY3VycmVudFN0ZXAgPSBUVVRPUklBTF9TVEVQU1t0aGlzLnR1dG9yaWFsU3RlcEluZGV4XTtcbiAgICAgIGlmIChjdXJyZW50U3RlcCAmJiBjdXJyZW50U3RlcC5jaGVja0NvbXBsZXRlKHRoaXMuY29udHJvbHMsIHRoaXMudGVsZW1ldHJ5KSkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ICs9IDE7XG5cbiAgICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPCBUVVRPUklBTF9TVEVQUy5sZW5ndGgpIHtcbiAgICAgICAgICBjb25zdCBuZXh0U3RlcCA9IFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwSW5kZXhdO1xuICAgICAgICAgIHRoaXMudXBkYXRlTWVudG9yR3VpZGFuY2UoKTtcbiAgICAgICAgICBpZiAobmV4dFN0ZXAuY29uY2VwdFRvVHJpZ2dlciAmJiAhdGhpcy5zZWVuQ29uY2VwdHMuaGFzKG5leHRTdGVwLmNvbmNlcHRUb1RyaWdnZXIpKSB7XG4gICAgICAgICAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQobmV4dFN0ZXAuY29uY2VwdFRvVHJpZ2dlcik7XG4gICAgICAgICAgICB0aGlzLnNhdmVQcm9ncmVzcygpO1xuICAgICAgICAgICAgdGhpcy5odWQuc2hvd0NvbmNlcHRNb2RhbChuZXh0U3RlcC5jb25jZXB0VG9UcmlnZ2VyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy51cGRhdGVNZW50b3JHdWlkYW5jZSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgcGFzcyAvIGZhaWwgb3V0Y29tZXNcbiAgICBpZiAodGhpcy50ZWxlbWV0cnkuZmFpbGVkKSB7XG4gICAgICB0aGlzLnJlc3VsdFNob3duID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlGYWlsKCk7XG4gICAgICB0aGlzLmh1ZC5zaG93UmVzdWx0TW9kYWwoe1xuICAgICAgICBwYXNzZWQ6IGZhbHNlLFxuICAgICAgICBzY2VuYXJpbzogc2MsXG4gICAgICAgIGhhc05leHQ6IGZhbHNlLFxuICAgICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAoc2MudGFyZ2V0U2Vjb25kcyA+IDAgJiYgdGhpcy50ZWxlbWV0cnkuc3RhYmxlU2Vjb25kcyA+PSBzYy50YXJnZXRTZWNvbmRzKSB7XG4gICAgICB0aGlzLnJlc3VsdFNob3duID0gdHJ1ZTtcbiAgICAgIHRoaXMuY29tcGxldGVkSWRzLmFkZChzYy5pZCk7XG4gICAgICB0aGlzLnNjb3JlICs9IDI1MCArIE1hdGgucm91bmQoKDEwMCAtIHRoaXMudGVsZW1ldHJ5LnN0cmVzcykgKiAyKTtcbiAgICAgIHRoaXMuc2F2ZVByb2dyZXNzKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTdWNjZXNzKCk7XG4gICAgICB0aGlzLmh1ZC5zaG93UmVzdWx0TW9kYWwoe1xuICAgICAgICBwYXNzZWQ6IHRydWUsXG4gICAgICAgIHNjZW5hcmlvOiBzYyxcbiAgICAgICAgaGFzTmV4dDogdGhpcy5zY2VuYXJpb0luZGV4IDwgU0NFTkFSSU9TLmxlbmd0aCAtIDEsXG4gICAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzYXZlUHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgdm9pZCBzYXZlU3RhdGU8U2F2ZWRQcm9ncmVzcz4oJ2JyaWRnZV9yZXNvbmFuY2VfcHJvZ3Jlc3NfdjEnLCB7XG4gICAgICBjb21wbGV0ZWRJZHM6IEFycmF5LmZyb20odGhpcy5jb21wbGV0ZWRJZHMpLFxuICAgICAgc2VlbkNvbmNlcHRzOiBBcnJheS5mcm9tKHRoaXMuc2VlbkNvbmNlcHRzKSxcbiAgICAgIGJlc3RTY29yZTogdGhpcy5zY29yZSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgc2NyZWVuOiBzZWxmLnNjcmVlbixcbiAgICAgICAgICBzY29yZTogc2VsZi5zY29yZSxcbiAgICAgICAgICBsaXZlczogc2VsZi5saXZlcyxcbiAgICAgICAgICBzY2VuYXJpb0lkOiBTQ0VOQVJJT1Nbc2VsZi5zY2VuYXJpb0luZGV4XS5pZCxcbiAgICAgICAgICBzY2VuYXJpb0luZGV4OiBzZWxmLnNjZW5hcmlvSW5kZXgsXG4gICAgICAgICAgY29tcGxldGVkU2NlbmFyaW9zOiBzZWxmLmNvbXBsZXRlZElkcy5zaXplLFxuICAgICAgICAgIHBhdXNlZDogc2VsZi5wYXVzZWQsXG4gICAgICAgICAgY29udHJvbHM6IHsgLi4uc2VsZi5jb250cm9scyB9LFxuICAgICAgICAgIHRlbGVtZXRyeTogeyAuLi5zZWxmLnRlbGVtZXRyeSB9LFxuICAgICAgICAgIHBsYXllcjogeyB4OiAwLCB5OiBNYXRoLnJvdW5kKHNlbGYudGVsZW1ldHJ5LmRpc3BsYWNlbWVudCAqIDEwMCkgfSxcbiAgICAgICAgfTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWUoKSB7XG4gICAgICAgIHNlbGYuc3RhcnRHYW1lKCk7XG4gICAgICB9LFxuICAgICAgbG9hZFNjZW5hcmlvKGluZGV4OiBudW1iZXIpIHtcbiAgICAgICAgc2VsZi5sb2FkU2NlbmFyaW8oaW5kZXgsIGZhbHNlKTtcbiAgICAgIH0sXG4gICAgICBzZXRDb250cm9scyhwYXJ0aWFsOiBQYXJ0aWFsPEJyaWRnZUNvbnRyb2xTdGF0ZT4pIHtcbiAgICAgICAgT2JqZWN0LmFzc2lnbihzZWxmLmNvbnRyb2xzLCBwYXJ0aWFsKTtcbiAgICAgICAgc2VsZi5odWQuc3luY0NvbnRyb2xzKHNlbGYuY29udHJvbHMpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbmNvbnN0IGFwcCA9IG5ldyBCcmlkZ2VSZXNvbmFuY2VHYW1lKCk7XG52b2lkIGFwcC5ib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBMYWJBdWRpbyB7XG4gIHByaXZhdGUgYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgIHNmeFZvbHVtZTogMC43MixcbiAgICBtdXRlU3RvcmFnZUtleTogJ2JyaWRnZV9yZXNvbmFuY2VfbGFiX211dGVkJyxcbiAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICB9KTtcblxuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHVubG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgd2luZFNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgd2luZEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgd2luZEJ1ZmZlcjogQXVkaW9CdWZmZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0QWxhcm1NcyA9IDA7XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2xhYi5tcDMnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICBzbGlkZXI6ICdhc3NldHMvYXVkaW8vc2Z4X3NsaWRlci53YXYnLFxuICAgICAgdmVudDogJ2Fzc2V0cy9hdWRpby9zZnhfdmVudC53YXYnLFxuICAgICAgZGFtcGVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9kYW1wZXIud2F2JyxcbiAgICAgIGFsYXJtOiAnYXNzZXRzL2F1ZGlvL3NmeF9hbGFybS53YXYnLFxuICAgICAgc3VjY2VzczogJ2Fzc2V0cy9hdWRpby9zZnhfc3VjY2Vzcy53YXYnLFxuICAgICAgZmFpbDogJ2Fzc2V0cy9hdWRpby9zZnhfZmFpbC53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSB7XG4gICAgICB0aGlzLnVubG9ja2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogOTAwIH0pO1xuICAgICAgdm9pZCB0aGlzLnN0YXJ0V2luZEFtYmllbmNlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBzdGFydFdpbmRBbWJpZW5jZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4R2FpbiA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhc2Z4R2FpbiB8fCB0aGlzLndpbmRTb3VyY2UpIHJldHVybjtcblxuICAgIHRyeSB7XG4gICAgICBpZiAoIXRoaXMud2luZEJ1ZmZlcikge1xuICAgICAgICBjb25zdCByZXNwID0gYXdhaXQgZmV0Y2goJ2Fzc2V0cy9hdWRpby9zZnhfd2luZF9sb29wLndhdicpO1xuICAgICAgICBjb25zdCBhcnIgPSBhd2FpdCByZXNwLmFycmF5QnVmZmVyKCk7XG4gICAgICAgIHRoaXMud2luZEJ1ZmZlciA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYXJyKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNyYyA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIHNyYy5idWZmZXIgPSB0aGlzLndpbmRCdWZmZXI7XG4gICAgICBzcmMubG9vcCA9IHRydWU7XG5cbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gMC4wODtcblxuICAgICAgc3JjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICBzcmMuc3RhcnQoKTtcblxuICAgICAgdGhpcy53aW5kU291cmNlID0gc3JjO1xuICAgICAgdGhpcy53aW5kR2FpbiA9IGdhaW47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgaWYgYXVkaW8gZGVjb2RpbmcgZmFpbHMgaW4gaGVhZGxlc3MgbW9kZVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVXaW5kKHdpbmRNcGg6IG51bWJlciwgYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLndpbmRHYWluIHx8ICF0aGlzLndpbmRTb3VyY2UgfHwgIXRoaXMuYXVkaW8uY29udGV4dCkgcmV0dXJuO1xuICAgIGNvbnN0IHRhcmdldEdhaW4gPSBhY3RpdmUgPyBNYXRoLm1pbigwLjI4LCAwLjA1ICsgKHdpbmRNcGggLyA5NSkgKiAwLjIyKSA6IDAuMDQ7XG4gICAgY29uc3QgdGFyZ2V0UmF0ZSA9IDAuNzggKyAod2luZE1waCAvIDk1KSAqIDAuNTU7XG4gICAgY29uc3Qgbm93ID0gdGhpcy5hdWRpby5jb250ZXh0LmN1cnJlbnRUaW1lO1xuICAgIHRoaXMud2luZEdhaW4uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUodGFyZ2V0R2Fpbiwgbm93LCAwLjE1KTtcbiAgICB0aGlzLndpbmRTb3VyY2UucGxheWJhY2tSYXRlLnNldFRhcmdldEF0VGltZSh0YXJnZXRSYXRlLCBub3csIDAuMTUpO1xuICB9XG5cbiAgcHVibGljIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNTUsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2xpZGVyKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2xpZGVyJywgeyB2b2x1bWU6IDAuMzIsIGppdHRlcjogMC4wNiwgbWluR2FwTXM6IDY1IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlWZW50KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndmVudCcsIHsgdm9sdW1lOiAwLjUsIGppdHRlcjogMC4wNSwgbWluR2FwTXM6IDE2MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RGFtcGVyKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZGFtcGVyJywgeyB2b2x1bWU6IDAuNTIsIGppdHRlcjogMC4wNSwgbWluR2FwTXM6IDE2MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5QWxhcm1QdWxzZSgpOiB2b2lkIHtcbiAgICBjb25zdCBub3cgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBpZiAobm93IC0gdGhpcy5sYXN0QWxhcm1NcyA8IDEzNTApIHJldHVybjtcbiAgICB0aGlzLmxhc3RBbGFybU1zID0gbm93O1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnYWxhcm0nLCB7IHZvbHVtZTogMC40MiB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U3VjY2VzcygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3N1Y2Nlc3MnLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RmFpbCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2ZhaWwnLCB7IHZvbHVtZTogMC44IH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBTY2VuYXJpb0NvbmZpZywgVHV0b3JpYWxTdGVwIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgaWQ6ICd0dW5lLXN0aWZmbmVzcycsXG4gICAgaGlnaGxpZ2h0Q29udHJvbDogJ3N0aWZmbmVzcycsXG4gICAgY29uY2VwdFRvVHJpZ2dlcjogJ25hdHVyYWwtZnJlcXVlbmN5JyxcbiAgICBtZW50b3JUaXRsZTogJ1NURVAgMSBPRiAzIFx1MjAyMiBTSElGVCBOQVRVUkFMIEZSRVFVRU5DWScsXG4gICAgbWVudG9yUHJvbXB0OlxuICAgICAgJ0RhbmdlciEgVGhlIGN5YW4gQnJpZGdlIHdhdmUgbWF0Y2hlcyB0aGUgYW1iZXIgV2luZCB3YXZlIChyZXNvbmFuY2UhKS4gRHJhZyBERUNLIFNUSUZGTkVTUyBoaWdoZXIgb3IgbG93ZXIgdW50aWwgdGhlIHR3byB3YXZlZm9ybXMgc2VwYXJhdGUgKFx1MDM5NGYgXHUyMjY1IDAuMzAgSHopLicsXG4gICAgY2hlY2tDb21wbGV0ZTogKF9jb250cm9scywgdGVsZW1ldHJ5KSA9PiB0ZWxlbWV0cnkuZnJlcVNlcGFyYXRpb25IeiA+PSAwLjMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ29wZW4tdmVudHMnLFxuICAgIGhpZ2hsaWdodENvbnRyb2w6ICd2ZW50cycsXG4gICAgY29uY2VwdFRvVHJpZ2dlcjogJ3ZvcnRleC1zaGVkZGluZycsXG4gICAgbWVudG9yVGl0bGU6ICdTVEVQIDIgT0YgMyBcdTIwMjIgT1BFTiBUUlVTUyBXSU5ELVZFTlRTJyxcbiAgICBtZW50b3JQcm9tcHQ6XG4gICAgICAnTmljZSBmcmVxdWVuY3kgc2VwYXJhdGlvbiEgTm93IHNsaWRlIFRSVVNTIFdJTkQtVkVOVFMgdG8gYXQgbGVhc3QgNDUlIE9wZW4gc28gd2luZCBwYXNzZXMgc21vb3RobHkgdGhyb3VnaCB0aGUgZGVjayBzbG90cyBpbnN0ZWFkIG9mIGNyZWF0aW5nIHN3aXJsaW5nIHZvcnRpY2VzLicsXG4gICAgY2hlY2tDb21wbGV0ZTogKGNvbnRyb2xzKSA9PiBjb250cm9scy52ZW50cyA+PSA0NSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYWRkLWRhbXBlcnMnLFxuICAgIGhpZ2hsaWdodENvbnRyb2w6ICdkYW1wZXJzJyxcbiAgICBjb25jZXB0VG9UcmlnZ2VyOiAnc3RydWN0dXJhbC1kYW1waW5nJyxcbiAgICBtZW50b3JUaXRsZTogJ1NURVAgMyBPRiAzIFx1MjAyMiBFTkdBR0UgSFlEUkFVTElDIERBTVBFUlMnLFxuICAgIG1lbnRvclByb21wdDpcbiAgICAgICdHcmVhdCBhaXJmbG93ISBGaW5hbGx5LCByYWlzZSBIWURSQVVMSUMgREFNUEVSUyB0byBhdCBsZWFzdCA0NSUgdG8gYWJzb3JiIGxlZnRvdmVyIHZpYnJhdGlvbiBlbmVyZ3kgYW5kIGhvbGQgdGhlIGJyaWRnZSBzdGVhZHkgdW50aWwgdGhlIHRlc3QgZmluaXNoZXMhJyxcbiAgICBjaGVja0NvbXBsZXRlOiAoY29udHJvbHMpID0+IGNvbnRyb2xzLmRhbXBlcnMgPj0gNDUsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgU0NFTkFSSU9TOiBTY2VuYXJpb0NvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6ICd0dXRvcmlhbC1jYWxpYnJhdGlvbicsXG4gICAgaW5kZXg6IDAsXG4gICAga2lja2VyOiAnVEVTVCAxIE9GIDQgXHUyMDIyIEdVSURFRCBMQUInLFxuICAgIG5hbWU6ICdXaW5kLVR1bm5lbCBDYWxpYnJhdGlvbicsXG4gICAgc2hvcnREZXNjOiAnR3VpZGVkIHdhbGt0aHJvdWdoIHdpdGggRHIuIFZhbmNlOiBzdG9wIHJlc29uYW5jZSBpbiBhIHN0ZWFkeSA0MiBtcGggY29hc3RhbCB3aW5kLicsXG4gICAgdGFyZ2V0U2Vjb25kczogOCxcbiAgICBpc1R1dG9yaWFsOiB0cnVlLFxuICAgIGluaXRpYWxDb250cm9sczoge1xuICAgICAgc3RpZmZuZXNzOiA0MCwgLy8gfjEuMDUgSHogLT4gcmlnaHQgb24gdG9wIG9mIDQyIG1waCB2b3J0ZXggZnJlcSFcbiAgICAgIHZlbnRzOiAwLFxuICAgICAgZGFtcGVyczogMTAsXG4gICAgfSxcbiAgICB3aW5kUHJvZmlsZTogKCkgPT4gNDIsXG4gICAgaW50cm9Db25jZXB0OiAnYWVyb2VsYXN0aWMtZmx1dHRlcicsXG4gICAgbWVudG9yVGlwOiAnSG9sZCBzdGVhZHkhIFdhdGNoIHRoZSBTdGFiaWxpdHkgVGVzdCBiYXIgZmlsbCB0byAxMDAlIHdoaWxlIHRoZSBicmlkZ2Ugc3RheXMgY2FsbS4nLFxuICAgIHN1Y2Nlc3NTdW1tYXJ5OlxuICAgICAgJ0NhbGlicmF0aW9uIHBhc3NlZCEgQnkgc2VwYXJhdGluZyB0aGUgYnJpZGdlXHUyMDE5cyBuYXR1cmFsIGZyZXF1ZW5jeSBmcm9tIHRoZSB3aW5kXHUyMDE5cyB2b3J0ZXggZnJlcXVlbmN5LCBvcGVuaW5nIHRydXNzIHNsb3RzLCBhbmQgYWRkaW5nIGh5ZHJhdWxpYyBkYW1waW5nLCB5b3UgY29tcGxldGVseSBkZWZlYXRlZCBhZXJvZWxhc3RpYyBmbHV0dGVyLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0ZWFkeS1jcm9zc3dpbmQnLFxuICAgIGluZGV4OiAxLFxuICAgIGtpY2tlcjogJ1RFU1QgMiBPRiA0IFx1MjAyMiBTVEVBRFkgR0FMRScsXG4gICAgbmFtZTogJ1N0ZWFkeSBDcm9zc3dpbmQnLFxuICAgIHNob3J0RGVzYzogJ0Egc3Ryb25nIDU2IG1waCBzdHJhaXQgd2luZCBsb2NrcyBvbnRvIHRoZSBkZWNrLiBUdW5lIHN0aWZmbmVzcywgdmVudHMsIGFuZCBkYW1wZXJzIG9uIHlvdXIgb3duLicsXG4gICAgdGFyZ2V0U2Vjb25kczogMTIsXG4gICAgaW5pdGlhbENvbnRyb2xzOiB7XG4gICAgICBzdGlmZm5lc3M6IDYyLCAvLyB+MS4zOCBIeiAtPiBjbG9zZSB0byA1NiBtcGggdm9ydGV4IGZyZXFcbiAgICAgIHZlbnRzOiAxMCxcbiAgICAgIGRhbXBlcnM6IDE1LFxuICAgIH0sXG4gICAgd2luZFByb2ZpbGU6IChlbGFwc2VkKSA9PiA1NiArIE1hdGguc2luKGVsYXBzZWQgKiAwLjQ1KSAqIDIuNSxcbiAgICBtZW50b3JUaXA6XG4gICAgICAnNTYgbXBoIHN0ZWFkeSBjcm9zc3dpbmQhIFNlcGFyYXRlIHRoZSBjeWFuIEJyaWRnZSB3YXZlIGZyb20gdGhlIGFtYmVyIFZvcnRleCB3YXZlLCBvcGVuIHlvdXIgd2luZC12ZW50cywgYW5kIGVuZ2FnZSBkYW1wZXJzLicsXG4gICAgc3VjY2Vzc1N1bW1hcnk6XG4gICAgICAnRXhjZWxsZW50IHdvcmshIFVuZGVyIGEgc3RlYWR5IDU2IG1waCBnYWxlLCB5b3VyIGFlcm9keW5hbWljIGRlY2sgc2xvdHMgY3V0IHZvcnRleCBmb3JjZSBpbiBoYWxmIGFuZCB5b3VyIHN0aWZmbmVzcyB0dW5pbmcga2VwdCB0aGUgYnJpZGdlIG91dCBvZiByZXNvbmFuY2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZ3VzdGluZy1nYWxlJyxcbiAgICBpbmRleDogMixcbiAgICBraWNrZXI6ICdURVNUIDMgT0YgNCBcdTIwMjIgVkFSSUFCTEUgV0lORCcsXG4gICAgbmFtZTogJ0d1c3RpbmcgR2FsZScsXG4gICAgc2hvcnREZXNjOiAnU3Rvcm0gZ3VzdHMgc3VyZ2UgYmV0d2VlbiAzNCBhbmQgNjggbXBoLCBzaGlmdGluZyB0aGUgYW1iZXIgdm9ydGV4IHdhdmUgaW4gcmVhbCB0aW1lIScsXG4gICAgdGFyZ2V0U2Vjb25kczogMTYsXG4gICAgaW5pdGlhbENvbnRyb2xzOiB7XG4gICAgICBzdGlmZm5lc3M6IDQ1LFxuICAgICAgdmVudHM6IDIwLFxuICAgICAgZGFtcGVyczogMjAsXG4gICAgfSxcbiAgICB3aW5kUHJvZmlsZTogKGVsYXBzZWQpID0+IDUxICsgTWF0aC5zaW4oZWxhcHNlZCAqIDAuNDIpICogMTcsXG4gICAgaW50cm9Db25jZXB0OiAnYWN0aXZlLXR1bmluZycsXG4gICAgbWVudG9yVGlwOlxuICAgICAgJ1dhdGNoIHRoZSBhbWJlciBWb3J0ZXggd2F2ZSBkcmlmdCBhcyBndXN0cyBzdXJnZSEgS2VlcCB0aGUgY3lhbiBCcmlkZ2Ugd2F2ZSBzYWZlbHkgY2xlYXIgYW5kIGtlZXAgdmVudHMgJiBkYW1wZXJzIGhpZ2guJyxcbiAgICBzdWNjZXNzU3VtbWFyeTpcbiAgICAgICdHdXN0aW5nIEdhbGUgY29ucXVlcmVkISBZb3UgdHJhY2tlZCBzaGlmdGluZyB3aW5kIGZyZXF1ZW5jaWVzIGxpdmUgb24gdGhlIG9zY2lsbG9zY29wZSBcdTIwMTQganVzdCBsaWtlIGEgcmVhbCBzdXNwZW5zaW9uLWJyaWRnZSBzdHJ1Y3R1cmFsIG1vbml0b3JpbmcgY2VudGVyLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3Jlc29uYW5jZS1zdG9ybScsXG4gICAgaW5kZXg6IDMsXG4gICAga2lja2VyOiAnVEVTVCA0IE9GIDQgXHUyMDIyIEZJTkFMIEVYQU0nLFxuICAgIG5hbWU6ICdSZXNvbmFuY2UgU3Rvcm0nLFxuICAgIHNob3J0RGVzYzogJ1Zpb2xlbnQgc3F1YWxsIGZyb250cyBzd2VlcCBzdHJhaWdodCBhY3Jvc3MgdGhlIGZyZXF1ZW5jeSBzcGVjdHJ1bS4gS2VlcCB0aGUgc3BhbiBpbnRhY3QhJyxcbiAgICB0YXJnZXRTZWNvbmRzOiAyMCxcbiAgICBpbml0aWFsQ29udHJvbHM6IHtcbiAgICAgIHN0aWZmbmVzczogNTAsXG4gICAgICB2ZW50czogMTUsXG4gICAgICBkYW1wZXJzOiAxNSxcbiAgICB9LFxuICAgIHdpbmRQcm9maWxlOiAoZWxhcHNlZCkgPT5cbiAgICAgIDU4ICsgTWF0aC5zaW4oZWxhcHNlZCAqIDAuNTUpICogMjAgKyBNYXRoLmNvcyhlbGFwc2VkICogMS4xNSkgKiA3LFxuICAgIG1lbnRvclRpcDpcbiAgICAgICdDYXRlZ29yeS00IFJlc29uYW5jZSBTdG9ybSEgQWN0aXZlbHkgZG9kZ2UgdGhlIHN3ZWVwaW5nIGFtYmVyIHdhdmUgd2l0aCBEZWNrIFN0aWZmbmVzcyB3aGlsZSBtYXhpbWl6aW5nIHZlbnRzIGFuZCBkYW1wZXJzIScsXG4gICAgc3VjY2Vzc1N1bW1hcnk6XG4gICAgICAnTWFzdGVyIFN0cnVjdHVyYWwgRW5naW5lZXIhIFlvdXIgYnJpZGdlIHN1cnZpdmVkIGEgZnVsbCBSZXNvbmFuY2UgU3Rvcm0gd2l0aCB6ZXJvIGNhdGFzdHJvcGhpYyBmbHV0dGVyLiBGcmVlIExhYiBTYW5kYm94IGlzIG5vdyBvcGVuIGZvciB5b3VyIG93biBleHBlcmltZW50cyEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmcmVlLXNhbmRib3gnLFxuICAgIGluZGV4OiA0LFxuICAgIGtpY2tlcjogJ09QRU4gRVhQRVJJTUVOVEFUSU9OJyxcbiAgICBuYW1lOiAnRnJlZSBMYWIgU2FuZGJveCcsXG4gICAgc2hvcnREZXNjOiAnQ29udHJvbCB3aW5kIHNwZWVkIHlvdXJzZWxmISBUcmlnZ2VyIHJlc29uYW5jZSBvbiBwdXJwb3NlIG9yIGRlc2lnbiBhbiBpbmRlc3RydWN0aWJsZSBzcGFuLicsXG4gICAgdGFyZ2V0U2Vjb25kczogMCxcbiAgICBpc1NhbmRib3g6IHRydWUsXG4gICAgaW5pdGlhbENvbnRyb2xzOiB7XG4gICAgICBzdGlmZm5lc3M6IDQyLFxuICAgICAgdmVudHM6IDI1LFxuICAgICAgZGFtcGVyczogMjUsXG4gICAgfSxcbiAgICB3aW5kUHJvZmlsZTogKF9lbGFwc2VkLCBzYW5kYm94V2luZE1waCkgPT4gc2FuZGJveFdpbmRNcGgsXG4gICAgbWVudG9yVGlwOlxuICAgICAgJ1NhbmRib3ggTW9kZTogRHJhZyBTdG9ybSBXaW5kIFNwZWVkIHRvIG1hdGNoIHRoZSBjeWFuIHdhdmUgYW5kIHdhdGNoIGZsdXR0ZXIgZ3JvdywgdGhlbiByZXNjdWUgdGhlIGJyaWRnZSB3aXRoIHZlbnRzICYgZGFtcGVycyEnLFxuICAgIHN1Y2Nlc3NTdW1tYXJ5OiAnU2FuZGJveCBleHBlcmltZW50IGNvbXBsZXRlIScsXG4gIH0sXG5dO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEJyaWRnZUNvbnRyb2xTdGF0ZSwgU2ltdWxhdGlvblRlbGVtZXRyeSB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFdpbmRTdHJlYWsge1xuICB4OiBudW1iZXI7XG4gIHlOb3JtOiBudW1iZXI7XG4gIHNwZWVkTXVsOiBudW1iZXI7XG4gIGxlbjogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3Bhcmsge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgTGFiUmVuZGVyRGF0YSB7XG4gIGNvbnRyb2xzOiBCcmlkZ2VDb250cm9sU3RhdGU7XG4gIHRlbGVtZXRyeTogU2ltdWxhdGlvblRlbGVtZXRyeTtcbiAgdm9ydGV4UGhhc2U6IG51bWJlcjtcbiAgbmF0dXJhbFBoYXNlOiBudW1iZXI7XG4gIGlzVGl0bGU6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBMYWJTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB0b3dlckxlZnQhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdG93ZXJSaWdodCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBncmlkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHdpbmRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYnJpZGdlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHNjb3BlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgc2NvcGVIZWFkZXJUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc2NvcGVWb3J0ZXhUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc2NvcGVCcmlkZ2VUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc2NvcGVTdGF0dXNUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc2NvcGVXaW5kVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgc3RyZWFrczogV2luZFN0cmVha1tdID0gW107XG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1tdID0gW107XG4gIHByaXZhdGUgY29sbGFwc2VQcm9ncmVzcyA9IDA7XG4gIHByaXZhdGUgbGlnaHRuaW5nQWxwaGEgPSAwO1xuICBwcml2YXRlIG5leHRMaWdodG5pbmdUaW1lciA9IDQuNTtcbiAgcHJpdmF0ZSBhbmltVGltZSA9IDA7XG4gIHByaXZhdGUgb25SZWFkeUNhbGxiYWNrPzogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBnZXRSZW5kZXJEYXRhPzogKCkgPT4gTGFiUmVuZGVyRGF0YTtcbiAgcHJpdmF0ZSBvblN0ZXBDYWxsYmFjaz86IChkdDogbnVtYmVyKSA9PiB2b2lkO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgLy8gQ2FjaGVkIGxheW91dCBnZW9tZXRyeVxuICBwcml2YXRlIHZpZXdXID0gMTI4MDtcbiAgcHJpdmF0ZSB2aWV3SCA9IDcyMDtcbiAgcHJpdmF0ZSBkZWNrWSA9IDQ0MDtcbiAgcHJpdmF0ZSB0b3dlckxlZnRYID0gMzIwO1xuICBwcml2YXRlIHRvd2VyUmlnaHRYID0gOTYwO1xuICBwcml2YXRlIHRvd2VyVG9wWSA9IDIzMDtcbiAgcHJpdmF0ZSB0b3dlckJhc2VZID0gNTgwO1xuICBwcml2YXRlIHNjb3BlUmVjdCA9IHsgeDogMzQwLCB5OiAxMjAsIHc6IDYwMCwgaDogMTE4IH07XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ0xhYlNjZW5lJyk7XG4gIH1cblxuICBwdWJsaWMgYmluZEVuZ2luZShvcHRzOiB7XG4gICAgZ2V0UmVuZGVyRGF0YTogKCkgPT4gTGFiUmVuZGVyRGF0YTtcbiAgICBvblN0ZXA6IChkdDogbnVtYmVyKSA9PiB2b2lkO1xuICAgIG9uUmVhZHk6ICgpID0+IHZvaWQ7XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLmdldFJlbmRlckRhdGEgPSBvcHRzLmdldFJlbmRlckRhdGE7XG4gICAgdGhpcy5vblN0ZXBDYWxsYmFjayA9IG9wdHMub25TdGVwO1xuICAgIHRoaXMub25SZWFkeUNhbGxiYWNrID0gb3B0cy5vblJlYWR5O1xuICB9XG5cbiAgcHVibGljIHJlc2V0Q29sbGFwc2UoKTogdm9pZCB7XG4gICAgdGhpcy5jb2xsYXBzZVByb2dyZXNzID0gMDtcbiAgICB0aGlzLnNwYXJrcyA9IFtdO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdG9ybV9zdHJhaXQnLCAnYXNzZXRzL2JhY2tncm91bmRzL3N0b3JtX3N0cmFpdC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JyaWRnZV90b3dlcicsICdhc3NldHMvc3ByaXRlcy9icmlkZ2VfdG93ZXIucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuY29sbGFwc2VQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5zcGFya3MgPSBbXTtcbiAgICB0aGlzLmFuaW1UaW1lID0gMDtcblxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzdG9ybV9zdHJhaXQnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuZ3JpZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMSk7XG4gICAgdGhpcy53aW5kR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcblxuICAgIHRoaXMudG93ZXJMZWZ0ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JyaWRnZV90b3dlcicpLnNldE9yaWdpbigwLjUsIDEpLnNldERlcHRoKDQpO1xuICAgIHRoaXMudG93ZXJSaWdodCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdicmlkZ2VfdG93ZXInKS5zZXRPcmlnaW4oMC41LCAxKS5zZXREZXB0aCg0KTtcblxuICAgIHRoaXMuYnJpZGdlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLnNjb3BlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg3KTtcblxuICAgIGNvbnN0IG1vbm9TdHlsZTogUGhhc2VyLlR5cGVzLkdhbWVPYmplY3RzLlRleHQuVGV4dFN0eWxlID0ge1xuICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICBjb2xvcjogJyNlZWY3ZmYnLFxuICAgIH07XG5cbiAgICB0aGlzLnNjb3BlSGVhZGVyVGV4dCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ09QVElDUyBXQVZFIE9TQ0lMTE9TQ09QRScsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyM4OGM2ZTAnLFxuICAgIH0pLnNldERlcHRoKDgpO1xuXG4gICAgdGhpcy5zY29wZVN0YXR1c1RleHQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdTQUZFIFNFUEFSQVRJT04nLCB7XG4gICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjMmVlNTlkJyxcbiAgICB9KS5zZXRPcmlnaW4oMSwgMCkuc2V0RGVwdGgoOCk7XG5cbiAgICB0aGlzLnNjb3BlVm9ydGV4VGV4dCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ1ZPUlRFWDogMS4wNSBIeicsIHtcbiAgICAgIC4uLm1vbm9TdHlsZSxcbiAgICAgIGNvbG9yOiAnI2ZmOTQ0MicsXG4gICAgfSkuc2V0RGVwdGgoOCk7XG5cbiAgICB0aGlzLnNjb3BlQnJpZGdlVGV4dCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ0JSSURHRTogMS4wNSBIeicsIHtcbiAgICAgIC4uLm1vbm9TdHlsZSxcbiAgICAgIGNvbG9yOiAnIzM4ZjJmZicsXG4gICAgfSkuc2V0T3JpZ2luKDAuNSwgMCkuc2V0RGVwdGgoOCk7XG5cbiAgICB0aGlzLnNjb3BlV2luZFRleHQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdXSU5EOiA0MiBtcGgnLCB7XG4gICAgICAuLi5tb25vU3R5bGUsXG4gICAgICBjb2xvcjogJyNjOWUyZjUnLFxuICAgIH0pLnNldE9yaWdpbigxLCAwKS5zZXREZXB0aCg4KTtcblxuICAgIC8vIEluaXRpYWxpemUgd2luZCBzdHJlYWtzXG4gICAgdGhpcy5zdHJlYWtzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0MjsgaSsrKSB7XG4gICAgICB0aGlzLnN0cmVha3MucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHlOb3JtOiAwLjEyICsgTWF0aC5yYW5kb20oKSAqIDAuNzIsXG4gICAgICAgIHNwZWVkTXVsOiAwLjcgKyBNYXRoLnJhbmRvbSgpICogMC43LFxuICAgICAgICBsZW46IDQyICsgTWF0aC5yYW5kb20oKSAqIDc2LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLnVwZGF0ZUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2s/LigpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVMYXlvdXQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnZpZXdXID0gTWF0aC5tYXgoMzIwLCB3aWR0aCk7XG4gICAgdGhpcy52aWV3SCA9IE1hdGgubWF4KDMyMCwgaGVpZ2h0KTtcblxuICAgIC8vIENvdmVyLXNjYWxlIGJhY2tncm91bmRcbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICBjb25zdCBzY2FsZVggPSB0aGlzLnZpZXdXIC8gMjA0ODtcbiAgICAgIGNvbnN0IHNjYWxlWSA9IHRoaXMudmlld0ggLyAxMDI0O1xuICAgICAgY29uc3QgY292ZXJTY2FsZSA9IE1hdGgubWF4KHNjYWxlWCwgc2NhbGVZKTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih0aGlzLnZpZXdXICogMC41LCB0aGlzLnZpZXdIICogMC41KTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRTY2FsZShjb3ZlclNjYWxlKTtcbiAgICB9XG5cbiAgICBjb25zdCBpc0NvbXBhY3RIID0gdGhpcy52aWV3SCA8IDQ2MDtcbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gdGhpcy52aWV3VyA8IDYyMDtcblxuICAgIC8vIFBsYWNlIGJyaWRnZSBjbGVhbmx5IGJldHdlZW4gdXBwZXIgb3NjaWxsb3Njb3BlIGFuZCBib3R0b20gbWVudG9yK2NvbnRyb2wgc3RhY2tcbiAgICB0aGlzLnRvd2VyQmFzZVkgPSBpc1BvcnRyYWl0ID8gdGhpcy52aWV3SCAqIDAuNTkgOiBpc0NvbXBhY3RIID8gdGhpcy52aWV3SCAqIDAuNjYgOiB0aGlzLnZpZXdIICogMC43MjtcbiAgICBjb25zdCB0b3dlckRpc3BsYXlIID0gTWF0aC5tYXgoMTE1LCBNYXRoLm1pbih0aGlzLnZpZXdIICogKGlzQ29tcGFjdEggPyAwLjM2IDogaXNQb3J0cmFpdCA/IDAuMzAgOiAwLjQyKSwgMzEwKSk7XG4gICAgY29uc3QgdG93ZXJTY2FsZSA9IHRvd2VyRGlzcGxheUggLyA1MTI7XG5cbiAgICB0aGlzLnRvd2VyTGVmdFggPSB0aGlzLnZpZXdXICogKGlzUG9ydHJhaXQgPyAwLjE2IDogMC4yNCk7XG4gICAgdGhpcy50b3dlclJpZ2h0WCA9IHRoaXMudmlld1cgKiAoaXNQb3J0cmFpdCA/IDAuODQgOiAwLjc2KTtcbiAgICB0aGlzLnRvd2VyVG9wWSA9IHRoaXMudG93ZXJCYXNlWSAtIHRvd2VyRGlzcGxheUggKiAwLjk2O1xuICAgIHRoaXMuZGVja1kgPSB0aGlzLnRvd2VyQmFzZVkgLSB0b3dlckRpc3BsYXlIICogMC40NDtcblxuICAgIGlmICh0aGlzLnRvd2VyTGVmdCAmJiB0aGlzLnRvd2VyUmlnaHQpIHtcbiAgICAgIHRoaXMudG93ZXJMZWZ0LnNldFBvc2l0aW9uKHRoaXMudG93ZXJMZWZ0WCwgdGhpcy50b3dlckJhc2VZKS5zZXRTY2FsZSh0b3dlclNjYWxlKTtcbiAgICAgIHRoaXMudG93ZXJSaWdodC5zZXRQb3NpdGlvbih0aGlzLnRvd2VyUmlnaHRYLCB0aGlzLnRvd2VyQmFzZVkpLnNldFNjYWxlKHRvd2VyU2NhbGUpO1xuICAgIH1cblxuICAgIC8vIE9zY2lsbG9zY29wZSBwYW5lbCBwb3NpdGlvbmVkIGNsZWFubHkgcmlnaHQgdW5kZXIgdG9wIEhVRCBpbiBvcGVuIHN0b3JtIHNreVxuICAgIGNvbnN0IHNjb3BlVyA9IE1hdGgubWluKHRoaXMudmlld1cgLSAyNCwgaXNQb3J0cmFpdCA/IHRoaXMudmlld1cgLSAyMCA6IDU2MCk7XG4gICAgY29uc3Qgc2NvcGVIID0gaXNDb21wYWN0SCA/IDY2IDogaXNQb3J0cmFpdCA/IDgyIDogMTAyO1xuICAgIGNvbnN0IHNjb3BlVG9wID0gaXNDb21wYWN0SFxuICAgICAgPyA1MlxuICAgICAgOiBpc1BvcnRyYWl0XG4gICAgICAgID8gMTc2XG4gICAgICAgIDogODI7XG5cbiAgICB0aGlzLnNjb3BlUmVjdCA9IHtcbiAgICAgIHg6ICh0aGlzLnZpZXdXIC0gc2NvcGVXKSAqIDAuNSxcbiAgICAgIHk6IHNjb3BlVG9wLFxuICAgICAgdzogc2NvcGVXLFxuICAgICAgaDogc2NvcGVILFxuICAgIH07XG5cbiAgICBjb25zdCBwYWRYID0gMTI7XG4gICAgY29uc3QgZm9udFNpemUgPSBpc0NvbXBhY3RIIHx8IGlzUG9ydHJhaXQgPyAnMTBweCcgOiAnMTJweCc7XG4gICAgdGhpcy5zY29wZUhlYWRlclRleHQuc2V0UG9zaXRpb24odGhpcy5zY29wZVJlY3QueCArIHBhZFgsIHRoaXMuc2NvcGVSZWN0LnkgKyA2KS5zZXRGb250U2l6ZShmb250U2l6ZSk7XG4gICAgdGhpcy5zY29wZVN0YXR1c1RleHQuc2V0UG9zaXRpb24odGhpcy5zY29wZVJlY3QueCArIHRoaXMuc2NvcGVSZWN0LncgLSBwYWRYLCB0aGlzLnNjb3BlUmVjdC55ICsgNikuc2V0Rm9udFNpemUoZm9udFNpemUpO1xuXG4gICAgY29uc3QgZm9vdGVyWSA9IHRoaXMuc2NvcGVSZWN0LnkgKyB0aGlzLnNjb3BlUmVjdC5oIC0gKGlzQ29tcGFjdEggPyAxNiA6IDE5KTtcbiAgICB0aGlzLnNjb3BlVm9ydGV4VGV4dC5zZXRQb3NpdGlvbih0aGlzLnNjb3BlUmVjdC54ICsgcGFkWCwgZm9vdGVyWSkuc2V0Rm9udFNpemUoZm9udFNpemUpO1xuICAgIHRoaXMuc2NvcGVCcmlkZ2VUZXh0LnNldFBvc2l0aW9uKHRoaXMuc2NvcGVSZWN0LnggKyB0aGlzLnNjb3BlUmVjdC53ICogMC41LCBmb290ZXJZKS5zZXRGb250U2l6ZShmb250U2l6ZSk7XG4gICAgdGhpcy5zY29wZVdpbmRUZXh0LnNldFBvc2l0aW9uKHRoaXMuc2NvcGVSZWN0LnggKyB0aGlzLnNjb3BlUmVjdC53IC0gcGFkWCwgZm9vdGVyWSkuc2V0Rm9udFNpemUoZm9udFNpemUpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YU1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhTXMgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLmFuaW1UaW1lICs9IGR0O1xuICAgIHRoaXMub25TdGVwQ2FsbGJhY2s/LihkdCk7XG5cbiAgICBjb25zdCBkYXRhID0gdGhpcy5nZXRSZW5kZXJEYXRhPy4oKTtcbiAgICBpZiAoIWRhdGEpIHJldHVybjtcblxuICAgIHRoaXMudXBkYXRlU3Rvcm1FZmZlY3RzKGR0LCBkYXRhKTtcbiAgICB0aGlzLmRyYXdCbHVlcHJpbnRHcmlkKCk7XG4gICAgdGhpcy5kcmF3V2luZFN0cmVhbWxpbmVzKGR0LCBkYXRhKTtcbiAgICB0aGlzLmRyYXdTdXNwZW5zaW9uQnJpZGdlKGR0LCBkYXRhKTtcbiAgICB0aGlzLmRyYXdPc2NpbGxvc2NvcGUoZGF0YSk7XG4gICAgdGhpcy5kcmF3U3BhcmtzQW5kRmxhc2goZHQpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTdG9ybUVmZmVjdHMoZHQ6IG51bWJlciwgZGF0YTogTGFiUmVuZGVyRGF0YSk6IHZvaWQge1xuICAgIGNvbnN0IHsgdGVsZW1ldHJ5IH0gPSBkYXRhO1xuICAgIGlmICh0ZWxlbWV0cnkud2luZE1waCA+IDU1KSB7XG4gICAgICB0aGlzLm5leHRMaWdodG5pbmdUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLm5leHRMaWdodG5pbmdUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMubGlnaHRuaW5nQWxwaGEgPSAwLjI2O1xuICAgICAgICB0aGlzLm5leHRMaWdodG5pbmdUaW1lciA9IDMuNSArIE1hdGgucmFuZG9tKCkgKiA1LjU7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMubGlnaHRuaW5nQWxwaGEgPSBNYXRoLm1heCgwLCB0aGlzLmxpZ2h0bmluZ0FscGhhIC0gZHQgKiAxLjQpO1xuXG4gICAgaWYgKHRlbGVtZXRyeS5mYWlsZWQpIHtcbiAgICAgIHRoaXMuY29sbGFwc2VQcm9ncmVzcyA9IE1hdGgubWluKDEsIHRoaXMuY29sbGFwc2VQcm9ncmVzcyArIGR0ICogMC44NSk7XG4gICAgICBpZiAodGhpcy5jb2xsYXBzZVByb2dyZXNzIDwgMC43ICYmIE1hdGgucmFuZG9tKCkgPCAwLjQ1KSB7XG4gICAgICAgIGNvbnN0IHNwYW5YID0gdGhpcy50b3dlckxlZnRYICsgTWF0aC5yYW5kb20oKSAqICh0aGlzLnRvd2VyUmlnaHRYIC0gdGhpcy50b3dlckxlZnRYKTtcbiAgICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgICAgeDogc3BhblgsXG4gICAgICAgICAgeTogdGhpcy5kZWNrWSArIHRoaXMuY29sbGFwc2VQcm9ncmVzcyAqIDkwLFxuICAgICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxODAsXG4gICAgICAgICAgdnk6IC02MCAtIE1hdGgucmFuZG9tKCkgKiAxNDAsXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjYgKyBNYXRoLnJhbmRvbSgpICogMC41LFxuICAgICAgICAgIGNvbG9yOiBNYXRoLnJhbmRvbSgpIDwgMC41ID8gMHhmZjk0NDIgOiAweGZmM2I1YyxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0ZWxlbWV0cnkuc3RyZXNzID4gNTUgJiYgTWF0aC5yYW5kb20oKSA8ICh0ZWxlbWV0cnkuc3RyZXNzIC0gNTApIC8gMTQwKSB7XG4gICAgICBjb25zdCBzcGFuWCA9XG4gICAgICAgIHRoaXMudG93ZXJMZWZ0WCArICgwLjIgKyBNYXRoLnJhbmRvbSgpICogMC42KSAqICh0aGlzLnRvd2VyUmlnaHRYIC0gdGhpcy50b3dlckxlZnRYKTtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4OiBzcGFuWCxcbiAgICAgICAgeTogdGhpcy5kZWNrWSArIHRlbGVtZXRyeS5kaXNwbGFjZW1lbnQgKiAzOCxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDExMCxcbiAgICAgICAgdnk6IC00MCAtIE1hdGgucmFuZG9tKCkgKiA4MCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC40NSxcbiAgICAgICAgY29sb3I6IDB4ZmZiMzQ3LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Qmx1ZXByaW50R3JpZCgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5ncmlkR2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBjb25zdCBzdGVwID0gNDg7XG4gICAgZy5saW5lU3R5bGUoMSwgMHgzOGYyZmYsIDAuMDU1KTtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8IHRoaXMudmlld1c7IHggKz0gc3RlcCkge1xuICAgICAgZy5tb3ZlVG8oeCwgMCk7XG4gICAgICBnLmxpbmVUbyh4LCB0aGlzLnZpZXdIKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPCB0aGlzLnZpZXdIOyB5ICs9IHN0ZXApIHtcbiAgICAgIGcubW92ZVRvKDAsIHkpO1xuICAgICAgZy5saW5lVG8odGhpcy52aWV3VywgeSk7XG4gICAgfVxuICAgIGcuc3Ryb2tlUGF0aCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3V2luZFN0cmVhbWxpbmVzKGR0OiBudW1iZXIsIGRhdGE6IExhYlJlbmRlckRhdGEpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy53aW5kR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHsgY29udHJvbHMsIHRlbGVtZXRyeSB9ID0gZGF0YTtcbiAgICBjb25zdCBzcGVlZEZhY3RvciA9ICh0ZWxlbWV0cnkud2luZE1waCAvIDQwKSAqIDAuMjQ7XG4gICAgY29uc3QgdmVudE9wZW4gPSBjb250cm9scy52ZW50cyAvIDEwMDtcbiAgICBjb25zdCB0dXJidWxlbmNlID0gKDEgLSB2ZW50T3BlbiAqIDAuNzgpICogKDAuMzUgKyB0ZWxlbWV0cnkucmVzb25hbmNlUHJveGltaXR5ICogMC45KTtcblxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0cmVha3MpIHtcbiAgICAgIHMueCArPSBkdCAqIHNwZWVkRmFjdG9yICogcy5zcGVlZE11bDtcbiAgICAgIGlmIChzLnggPiAxLjEyKSB7XG4gICAgICAgIHMueCA9IC0wLjEyO1xuICAgICAgICBzLnlOb3JtID0gMC4xNCArIE1hdGgucmFuZG9tKCkgKiAwLjY4O1xuICAgICAgfVxuXG4gICAgICBjb25zdCBzdGFydFggPSBzLnggKiB0aGlzLnZpZXdXO1xuICAgICAgY29uc3QgYmFzZVkgPSBzLnlOb3JtICogdGhpcy52aWV3SDtcbiAgICAgIGNvbnN0IG5lYXJEZWNrID0gTWF0aC5hYnMoYmFzZVkgLSB0aGlzLmRlY2tZKSA8IDc1O1xuICAgICAgY29uc3QgaW5XYWtlID0gbmVhckRlY2sgJiYgc3RhcnRYID4gdGhpcy50b3dlckxlZnRYICYmIHN0YXJ0WCA8IHRoaXMudG93ZXJSaWdodFggKyAxMjA7XG5cbiAgICAgIGNvbnN0IGNvbG9yID0gaW5XYWtlICYmIHR1cmJ1bGVuY2UgPiAwLjQ1ID8gMHhmZjk0NDIgOiAweDM4ZjJmZjtcbiAgICAgIGNvbnN0IGFscGhhID0gaW5XYWtlID8gMC4zNiArIHR1cmJ1bGVuY2UgKiAwLjI1IDogMC4xODtcblxuICAgICAgZy5saW5lU3R5bGUoaW5XYWtlID8gMiA6IDEuNCwgY29sb3IsIGFscGhhKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG5cbiAgICAgIGNvbnN0IHN0ZXBzID0gODtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29uc3QgZnJhYyA9IGkgLyBzdGVwcztcbiAgICAgICAgY29uc3QgcHggPSBzdGFydFggKyBmcmFjICogcy5sZW47XG4gICAgICAgIGxldCBweSA9IGJhc2VZICsgTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDQgKyBzLnBoYXNlICsgZnJhYyAqIDMpICogMztcbiAgICAgICAgaWYgKGluV2FrZSkge1xuICAgICAgICAgIC8vIFN3aXJsaW5nIEtcdTAwRTFybVx1MDBFMW4gdm9ydGV4IHdhdmUgYmVoaW5kIHRoZSBkZWNrIHdoZW4gdmVudHMgYXJlIGNsb3NlZFxuICAgICAgICAgIGNvbnN0IHZvcnRleEN1cmwgPVxuICAgICAgICAgICAgTWF0aC5zaW4oZGF0YS52b3J0ZXhQaGFzZSAqIDEuNCArIGZyYWMgKiBNYXRoLlBJICogMi4yICsgcy5waGFzZSkgKlxuICAgICAgICAgICAgKDE4ICogdHVyYnVsZW5jZSk7XG4gICAgICAgICAgcHkgKz0gdm9ydGV4Q3VybDtcbiAgICAgICAgfVxuICAgICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBnLmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3VzcGVuc2lvbkJyaWRnZShkdDogbnVtYmVyLCBkYXRhOiBMYWJSZW5kZXJEYXRhKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuYnJpZGdlR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHsgY29udHJvbHMsIHRlbGVtZXRyeSB9ID0gZGF0YTtcbiAgICBjb25zdCBsZWZ0WCA9IHRoaXMudG93ZXJMZWZ0WDtcbiAgICBjb25zdCByaWdodFggPSB0aGlzLnRvd2VyUmlnaHRYO1xuICAgIGNvbnN0IHNwYW5XID0gcmlnaHRYIC0gbGVmdFg7XG4gICAgY29uc3QgdG9wWSA9IHRoaXMudG93ZXJUb3BZO1xuICAgIGNvbnN0IGJhc2VEZWNrWSA9IHRoaXMuZGVja1k7XG5cbiAgICAvLyBTdWJ0bGUgdG93ZXIgc3dheSB1bmRlciBoZWF2eSBsb2FkXG4gICAgY29uc3Qgc3dheVB4ID0gdGVsZW1ldHJ5LmRpc3BsYWNlbWVudCAqICg1ICsgdGVsZW1ldHJ5LnJlc29uYW5jZVByb3hpbWl0eSAqIDcpO1xuICAgIHRoaXMudG93ZXJMZWZ0LnNldFJvdGF0aW9uKChzd2F5UHggKiAwLjAwMjIpICogKDEgLSB0aGlzLmNvbGxhcHNlUHJvZ3Jlc3MgKiAwLjUpKTtcbiAgICB0aGlzLnRvd2VyUmlnaHQuc2V0Um90YXRpb24oKC1zd2F5UHggKiAwLjAwMjIpICogKDEgLSB0aGlzLmNvbGxhcHNlUHJvZ3Jlc3MgKiAwLjUpKTtcblxuICAgIGNvbnN0IGRlY2tZQXQgPSAodDogbnVtYmVyKTogbnVtYmVyID0+IHtcbiAgICAgIC8vIE1haW4gc3BhbiBzdGFuZGluZyB3YXZlICsgdG9yc2lvbmFsIGZsdXR0ZXIgaGFybW9uaWNcbiAgICAgIGNvbnN0IG1vZGUxID0gTWF0aC5zaW4oTWF0aC5QSSAqIHQpO1xuICAgICAgY29uc3QgbW9kZTIgPSBNYXRoLnNpbihNYXRoLlBJICogMiAqIHQpICogMC40NSAqIHRlbGVtZXRyeS5yZXNvbmFuY2VQcm94aW1pdHk7XG4gICAgICBjb25zdCBtYXhEZWZsZWN0ID0gTWF0aC5taW4oNTQsIHRoaXMudmlld0ggKiAwLjA5KTtcbiAgICAgIGNvbnN0IHdhdmVPZmZzZXQgPSAobW9kZTEgKyBtb2RlMikgKiB0ZWxlbWV0cnkuZGlzcGxhY2VtZW50ICogbWF4RGVmbGVjdDtcbiAgICAgIGNvbnN0IGNvbGxhcHNlRHJvcCA9XG4gICAgICAgIHRoaXMuY29sbGFwc2VQcm9ncmVzcyA+IDBcbiAgICAgICAgICA/IE1hdGguc2luKE1hdGguUEkgKiB0KSAqIHRoaXMuY29sbGFwc2VQcm9ncmVzcyAqIHRoaXMuY29sbGFwc2VQcm9ncmVzcyAqIDIyMFxuICAgICAgICAgIDogMDtcbiAgICAgIHJldHVybiBiYXNlRGVja1kgKyB3YXZlT2Zmc2V0ICsgY29sbGFwc2VEcm9wO1xuICAgIH07XG5cbiAgICAvLyBDYWJsZSBjb2xvciBzaGlmdHMgd2l0aCBzdHJlc3NcbiAgICBjb25zdCBjYWJsZUNvbG9yID1cbiAgICAgIHRlbGVtZXRyeS5zdHJlc3MgPiA3MCA/IDB4ZmY0YjZlIDogdGVsZW1ldHJ5LmlzRGFuZ2VyID8gMHhmZmE2NTIgOiAweDhjY2JlODtcblxuICAgIC8vIDEuIExlZnQgJiBSaWdodCBBcHByb2FjaCBCYWNrLVN0YXkgQ2FibGVzXG4gICAgZy5saW5lU3R5bGUoMy4yLCBjYWJsZUNvbG9yLCAwLjkpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oMCwgYmFzZURlY2tZICsgMjYpO1xuICAgIGcubGluZVRvKGxlZnRYLCB0b3BZKTtcbiAgICBnLm1vdmVUbyhyaWdodFgsIHRvcFkpO1xuICAgIGcubGluZVRvKHRoaXMudmlld1csIGJhc2VEZWNrWSArIDI2KTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIDIuIE1haW4gQ2F0ZW5hcnkgU3VzcGVuc2lvbiBDYWJsZSBhY3Jvc3MgbWFpbiBzcGFuXG4gICAgY29uc3Qgc2VnbWVudHMgPSAyNDtcbiAgICBjb25zdCBjYWJsZVlBdCA9ICh0OiBudW1iZXIpOiBudW1iZXIgPT4ge1xuICAgICAgY29uc3Qgc2FnID0gKGJhc2VEZWNrWSAtIHRvcFkpICogMC44MjtcbiAgICAgIGNvbnN0IHBhcmFib2xhID0gNCAqIHQgKiAoMSAtIHQpO1xuICAgICAgY29uc3QgZHluYW1pY0xpZnQgPSBNYXRoLnNpbihNYXRoLlBJICogdCkgKiB0ZWxlbWV0cnkuZGlzcGxhY2VtZW50ICogMTA7XG4gICAgICByZXR1cm4gdG9wWSArIHNhZyAqIHBhcmFib2xhICsgZHluYW1pY0xpZnQ7XG4gICAgfTtcblxuICAgIC8vIEdsb3dpbmcgb3V0ZXIgY2FibGUgYXVyYVxuICAgIGcubGluZVN0eWxlKDYsIGNhYmxlQ29sb3IsIDAuMTgpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc2VnbWVudHM7IGkrKykge1xuICAgICAgY29uc3QgdCA9IGkgLyBzZWdtZW50cztcbiAgICAgIGNvbnN0IHggPSBsZWZ0WCArIHQgKiBzcGFuVztcbiAgICAgIGNvbnN0IHkgPSBjYWJsZVlBdCh0KTtcbiAgICAgIGlmIChpID09PSAwKSBnLm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgZy5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgZy5saW5lU3R5bGUoMy4yLCBjYWJsZUNvbG9yLCAwLjk1KTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHNlZ21lbnRzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gc2VnbWVudHM7XG4gICAgICBjb25zdCB4ID0gbGVmdFggKyB0ICogc3Bhblc7XG4gICAgICBjb25zdCB5ID0gY2FibGVZQXQodCk7XG4gICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGcubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIDMuIFZlcnRpY2FsIFN1c3BlbmRlciBIYW5nZXJzXG4gICAgZy5saW5lU3R5bGUoMS40LCAweDlmZDJlYSwgMC41Mik7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBzZWdtZW50czsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gaSAvIHNlZ21lbnRzO1xuICAgICAgY29uc3QgeCA9IGxlZnRYICsgdCAqIHNwYW5XO1xuICAgICAgY29uc3QgY3kgPSBjYWJsZVlBdCh0KTtcbiAgICAgIGNvbnN0IGR5ID0gZGVja1lBdCh0KTtcbiAgICAgIC8vIFNraXAgc25hcHBlZCBjZW50cmFsIGhhbmdlcnMgZHVyaW5nIGZhaWx1cmVcbiAgICAgIGlmICh0aGlzLmNvbGxhcHNlUHJvZ3Jlc3MgPiAwLjE1ICYmIE1hdGguYWJzKHQgLSAwLjUpIDwgdGhpcy5jb2xsYXBzZVByb2dyZXNzICogMC40KSB7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgZy5tb3ZlVG8oeCwgY3kpO1xuICAgICAgZy5saW5lVG8oeCwgZHkgLSA3KTtcbiAgICB9XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyA0LiBTaWRlIEFwcHJvYWNoIERlY2tzIChmaXhlZCB0byBjbGlmZnMpXG4gICAgY29uc3QgZGVja1RoaWNrID0gMTU7XG4gICAgZy5maWxsU3R5bGUoMHgxNjI4M2QsIDAuOTUpO1xuICAgIGcuZmlsbFJlY3QoMCwgYmFzZURlY2tZIC0gNiwgbGVmdFgsIGRlY2tUaGljayk7XG4gICAgZy5maWxsUmVjdChyaWdodFgsIGJhc2VEZWNrWSAtIDYsIHRoaXMudmlld1cgLSByaWdodFgsIGRlY2tUaGljayk7XG4gICAgZy5saW5lU3R5bGUoMiwgMHg2MmE4Y2MsIDAuOCk7XG4gICAgZy5zdHJva2VSZWN0KDAsIGJhc2VEZWNrWSAtIDYsIGxlZnRYLCBkZWNrVGhpY2spO1xuICAgIGcuc3Ryb2tlUmVjdChyaWdodFgsIGJhc2VEZWNrWSAtIDYsIHRoaXMudmlld1cgLSByaWdodFgsIGRlY2tUaGljayk7XG5cbiAgICAvLyA1LiBGbGV4aW5nIE1haW4gVHJ1c3MgQnJpZGdlIERlY2sgd2l0aCBBZXJvZHluYW1pYyBXaW5kLVZlbnQgU2xvdHNcbiAgICBjb25zdCB2ZW50UmF0aW8gPSBjb250cm9scy52ZW50cyAvIDEwMDtcbiAgICBjb25zdCBkZWNrQ29sb3IgPVxuICAgICAgdGVsZW1ldHJ5LnN0cmVzcyA+IDcwXG4gICAgICAgID8gMHhmZjNiNWNcbiAgICAgICAgOiB0ZWxlbWV0cnkuaXNEYW5nZXJcbiAgICAgICAgICA/IDB4ZmY5NDQyXG4gICAgICAgICAgOiB0ZWxlbWV0cnkuaXNTdGFibGVcbiAgICAgICAgICAgID8gMHgyZWU1OWRcbiAgICAgICAgICAgIDogMHgzOGYyZmY7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNlZ21lbnRzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQwID0gaSAvIHNlZ21lbnRzO1xuICAgICAgY29uc3QgdDEgPSAoaSArIDEpIC8gc2VnbWVudHM7XG4gICAgICBjb25zdCBtaWRUID0gKHQwICsgdDEpICogMC41O1xuXG4gICAgICAvLyBGcmFjdHVyZSBnYXAgYXQgY2VudGVyIG9uIGZhaWx1cmVcbiAgICAgIGlmICh0aGlzLmNvbGxhcHNlUHJvZ3Jlc3MgPiAwLjI1ICYmIE1hdGguYWJzKG1pZFQgLSAwLjUpIDwgMC4wNDUpIHtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHgwID0gbGVmdFggKyB0MCAqIHNwYW5XO1xuICAgICAgY29uc3QgeDEgPSBsZWZ0WCArIHQxICogc3Bhblc7XG4gICAgICBjb25zdCB5MCA9IGRlY2tZQXQodDApO1xuICAgICAgY29uc3QgeTEgPSBkZWNrWUF0KHQxKTtcblxuICAgICAgLy8gVG9yc2lvbmFsIHR3aXN0IHZpc3VhbGx5IHRoaWNrZW5zL3RpbHRzIHRoZSBnaXJkZXIgcGVyc3BlY3RpdmVcbiAgICAgIGNvbnN0IHR3aXN0RXhwYW5kID0gTWF0aC5hYnModGVsZW1ldHJ5LnR3aXN0UmFkKSAqIE1hdGguc2luKE1hdGguUEkgKiBtaWRUKSAqIDI4O1xuICAgICAgY29uc3QgaGFsZkggPSA3LjUgKyB0d2lzdEV4cGFuZDtcblxuICAgICAgLy8gR2lyZGVyIGJvZHk6IGJlY29tZXMgbW9yZSB0cmFuc3BhcmVudC9zbG90dGVkIGFzIFdpbmQtVmVudHMgb3BlbiFcbiAgICAgIGNvbnN0IHNvbGlkQWxwaGEgPSAwLjkyIC0gdmVudFJhdGlvICogMC41ODtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MTIyMzM4LCBzb2xpZEFscGhhKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyh4MCwgeTAgLSBoYWxmSCk7XG4gICAgICBnLmxpbmVUbyh4MSwgeTEgLSBoYWxmSCk7XG4gICAgICBnLmxpbmVUbyh4MSwgeTEgKyBoYWxmSCk7XG4gICAgICBnLmxpbmVUbyh4MCwgeTAgKyBoYWxmSCk7XG4gICAgICBnLmNsb3NlUGF0aCgpO1xuICAgICAgZy5maWxsUGF0aCgpO1xuXG4gICAgICAvLyBPcGVuIGFlcm9keW5hbWljIHdpbmQtdmVudCBnbG93aW5nIHNsb3RzIGluc2lkZSB0cnVzc1xuICAgICAgaWYgKHZlbnRSYXRpbyA+IDAuMDUpIHtcbiAgICAgICAgY29uc3Qgc2xvdEggPSBoYWxmSCAqIDEuMSAqIHZlbnRSYXRpbztcbiAgICAgICAgZy5maWxsU3R5bGUoMHgzOGYyZmYsIDAuMjggKyB2ZW50UmF0aW8gKiAwLjM1KTtcbiAgICAgICAgZy5maWxsUmVjdCh4MCArIDMsICh5MCArIHkxKSAqIDAuNSAtIHNsb3RIICogMC41LCBNYXRoLm1heCgyLCB4MSAtIHgwIC0gNiksIHNsb3RIKTtcbiAgICAgIH1cblxuICAgICAgLy8gVG9wICYgYm90dG9tIGdsb3dpbmcgc3RlZWwgY2hvcmRzICsgZGlhZ29uYWwgdHJ1c3Mgd2ViYmluZ1xuICAgICAgZy5saW5lU3R5bGUoMi4yLCBkZWNrQ29sb3IsIDAuOTUpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHgwLCB5MCAtIGhhbGZIKTtcbiAgICAgIGcubGluZVRvKHgxLCB5MSAtIGhhbGZIKTtcbiAgICAgIGcubW92ZVRvKHgwLCB5MCArIGhhbGZIKTtcbiAgICAgIGcubGluZVRvKHgxLCB5MSArIGhhbGZIKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICBnLmxpbmVTdHlsZSgxLjMsIGRlY2tDb2xvciwgMC42KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyh4MCwgeTAgLSBoYWxmSCk7XG4gICAgICBnLmxpbmVUbyh4MSwgeTEgKyBoYWxmSCk7XG4gICAgICBnLm1vdmVUbyh4MCwgeTAgKyBoYWxmSCk7XG4gICAgICBnLmxpbmVUbyh4MSwgeTEgLSBoYWxmSCk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyA2LiBIeWRyYXVsaWMgRGFtcGVycyBtb3VudGVkIGJldHdlZW4gdG93ZXJzIGFuZCBkZWNrIHN0YXlzXG4gICAgY29uc3QgZGFtcGVyUmF0aW8gPSBjb250cm9scy5kYW1wZXJzIC8gMTAwO1xuICAgIGlmIChkYW1wZXJSYXRpbyA+IDAuMDIpIHtcbiAgICAgIGNvbnN0IGRhbXBlckFscGhhID0gMC4zNSArIGRhbXBlclJhdGlvICogMC42NTtcbiAgICAgIGNvbnN0IGFjdGl2ZUdsb3cgPSBNYXRoLm1pbigxLCB0ZWxlbWV0cnkuYW1wbGl0dWRlICogMi4yKSAqIGRhbXBlclJhdGlvO1xuICAgICAgY29uc3QgcGlzdG9uQ29sb3IgPSBhY3RpdmVHbG93ID4gMC4yNSA/IDB4ZmZiODRkIDogMHgzOGYyZmY7XG5cbiAgICAgIGNvbnN0IGRyYXdEYW1wZXIgPSAodG93ZXJYOiBudW1iZXIsIGRpcjogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IGFuY2hvclggPSB0b3dlclggKyBkaXIgKiA4O1xuICAgICAgICBjb25zdCBhbmNob3JZID0gYmFzZURlY2tZICsgNTY7XG4gICAgICAgIGNvbnN0IGRlY2tUID0gZGlyID4gMCA/IDAuMDggOiAwLjkyO1xuICAgICAgICBjb25zdCB0YXJnZXRYID0gbGVmdFggKyBkZWNrVCAqIHNwYW5XO1xuICAgICAgICBjb25zdCB0YXJnZXRZID0gZGVja1lBdChkZWNrVCkgKyA2O1xuXG4gICAgICAgIC8vIE91dGVyIGN5bGluZGVyXG4gICAgICAgIGcubGluZVN0eWxlKDYgKyBkYW1wZXJSYXRpbyAqIDQsIDB4MWEzODU0LCBkYW1wZXJBbHBoYSk7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcubW92ZVRvKGFuY2hvclgsIGFuY2hvclkpO1xuICAgICAgICBnLmxpbmVUbygoYW5jaG9yWCArIHRhcmdldFgpICogMC41LCAoYW5jaG9yWSArIHRhcmdldFkpICogMC41KTtcbiAgICAgICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAgICAgLy8gR2xvd2luZyBoeWRyYXVsaWMgcGlzdG9uIHJvZFxuICAgICAgICBnLmxpbmVTdHlsZSgzLCBwaXN0b25Db2xvciwgZGFtcGVyQWxwaGEpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLm1vdmVUbyhhbmNob3JYLCBhbmNob3JZKTtcbiAgICAgICAgZy5saW5lVG8odGFyZ2V0WCwgdGFyZ2V0WSk7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAgIC8vIEVuZXJneSBhYnNvcnB0aW9uIHJpbmcgcHVsc2VcbiAgICAgICAgZy5maWxsU3R5bGUocGlzdG9uQ29sb3IsIDAuMzUgKyBhY3RpdmVHbG93ICogMC41NSk7XG4gICAgICAgIGcuZmlsbENpcmNsZSgoYW5jaG9yWCArIHRhcmdldFgpICogMC41LCAoYW5jaG9yWSArIHRhcmdldFkpICogMC41LCA0ICsgZGFtcGVyUmF0aW8gKiA0KTtcbiAgICAgIH07XG5cbiAgICAgIGRyYXdEYW1wZXIobGVmdFgsIDEpO1xuICAgICAgZHJhd0RhbXBlcihyaWdodFgsIC0xKTtcbiAgICB9XG5cbiAgICAvLyA3LiBUb3dlciBBdmlhdGlvbiBCZWFjb25zIChwdWxzZSBmYXN0ZXIgb24gcmVzb25hbmNlIGRhbmdlcilcbiAgICBjb25zdCBiZWFjb25SYXRlID0gdGVsZW1ldHJ5LmlzRGFuZ2VyID8gOCA6IDIuMjtcbiAgICBjb25zdCBiZWFjb25QdWxzZSA9IDAuNCArIDAuNiAqIE1hdGguYWJzKE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiBiZWFjb25SYXRlKSk7XG4gICAgY29uc3QgYmVhY29uQ29sb3IgPSB0ZWxlbWV0cnkuaXNEYW5nZXIgPyAweGZmMmE1NSA6IDB4ZmY5NDQyO1xuICAgIGcuZmlsbFN0eWxlKGJlYWNvbkNvbG9yLCBiZWFjb25QdWxzZSk7XG4gICAgZy5maWxsQ2lyY2xlKGxlZnRYLCB0b3BZIC0gNCwgNC41KTtcbiAgICBnLmZpbGxDaXJjbGUocmlnaHRYLCB0b3BZIC0gNCwgNC41KTtcbiAgICBnLmZpbGxTdHlsZShiZWFjb25Db2xvciwgYmVhY29uUHVsc2UgKiAwLjI4KTtcbiAgICBnLmZpbGxDaXJjbGUobGVmdFgsIHRvcFkgLSA0LCAxMyk7XG4gICAgZy5maWxsQ2lyY2xlKHJpZ2h0WCwgdG9wWSAtIDQsIDEzKTtcblxuICAgIHZvaWQgZHQ7XG4gIH1cblxuICBwcml2YXRlIGRyYXdPc2NpbGxvc2NvcGUoZGF0YTogTGFiUmVuZGVyRGF0YSk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnNjb3BlR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHsgdGVsZW1ldHJ5IH0gPSBkYXRhO1xuICAgIGNvbnN0IHsgeCwgeSwgdywgaCB9ID0gdGhpcy5zY29wZVJlY3Q7XG5cbiAgICAvLyBIaWRlIG9zY2lsbG9zY29wZSB0ZXh0ICYgcGFuZWwgb24gVGl0bGUgc2NyZWVuIHNvIHRpdGxlIGNhcmQgaGFzIGNsZWFuIGJyZWF0aGluZyByb29tXG4gICAgY29uc3QgdmlzaWJsZSA9ICFkYXRhLmlzVGl0bGU7XG4gICAgdGhpcy5zY29wZUhlYWRlclRleHQuc2V0VmlzaWJsZSh2aXNpYmxlKTtcbiAgICB0aGlzLnNjb3BlU3RhdHVzVGV4dC5zZXRWaXNpYmxlKHZpc2libGUpO1xuICAgIHRoaXMuc2NvcGVWb3J0ZXhUZXh0LnNldFZpc2libGUodmlzaWJsZSk7XG4gICAgdGhpcy5zY29wZUJyaWRnZVRleHQuc2V0VmlzaWJsZSh2aXNpYmxlKTtcbiAgICB0aGlzLnNjb3BlV2luZFRleHQuc2V0VmlzaWJsZSh2aXNpYmxlKTtcbiAgICBpZiAoIXZpc2libGUpIHJldHVybjtcblxuICAgIGNvbnN0IGJvcmRlckNvbG9yID0gdGVsZW1ldHJ5LmlzRGFuZ2VyXG4gICAgICA/IDB4ZmYzYjVjXG4gICAgICA6IHRlbGVtZXRyeS5pc1N0YWJsZVxuICAgICAgICA/IDB4MmVlNTlkXG4gICAgICAgIDogMHgzOGYyZmY7XG5cbiAgICAvLyBEYXJrIGdsYXNzIG9zY2lsbG9zY29wZSBiYWNraW5nXG4gICAgZy5maWxsU3R5bGUoMHgwNTEwMWUsIDAuODQpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHgsIHksIHcsIGgsIDEwKTtcbiAgICBnLmxpbmVTdHlsZSgxLjYsIGJvcmRlckNvbG9yLCAwLjcyKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHgsIHksIHcsIGgsIDEwKTtcblxuICAgIC8vIElubmVyIHdhdmVmb3JtIHBsb3QgYm91bmRzXG4gICAgY29uc3QgcGxvdFggPSB4ICsgMTI7XG4gICAgY29uc3QgcGxvdFcgPSB3IC0gMjQ7XG4gICAgY29uc3QgcGxvdFRvcCA9IHkgKyAyMjtcbiAgICBjb25zdCBwbG90Qm90dG9tID0geSArIGggLSAyMjtcbiAgICBjb25zdCBwbG90TWlkWSA9IChwbG90VG9wICsgcGxvdEJvdHRvbSkgKiAwLjU7XG4gICAgY29uc3QgbWF4V2F2ZUFtcCA9IE1hdGgubWF4KDEyLCAocGxvdEJvdHRvbSAtIHBsb3RUb3ApICogMC40Mik7XG5cbiAgICAvLyBPc2NpbGxvc2NvcGUgZ3JhdGljdWxlIGxpbmVzXG4gICAgZy5saW5lU3R5bGUoMSwgMHgzOGYyZmYsIDAuMTQpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8ocGxvdFgsIHBsb3RNaWRZKTtcbiAgICBnLmxpbmVUbyhwbG90WCArIHBsb3RXLCBwbG90TWlkWSk7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCA2OyBpKyspIHtcbiAgICAgIGNvbnN0IGd4ID0gcGxvdFggKyAocGxvdFcgKiBpKSAvIDY7XG4gICAgICBnLm1vdmVUbyhneCwgcGxvdFRvcCk7XG4gICAgICBnLmxpbmVUbyhneCwgcGxvdEJvdHRvbSk7XG4gICAgfVxuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gRHJhdyBhIGdsb3dpbmcgc2luZSB3YXZlIGhlbHBlclxuICAgIGNvbnN0IGRyYXdXYXZlID0gKFxuICAgICAgZnJlcUh6OiBudW1iZXIsXG4gICAgICBwaGFzZTogbnVtYmVyLFxuICAgICAgYW1wUHg6IG51bWJlcixcbiAgICAgIGNvbG9yOiBudW1iZXIsXG4gICAgICBnbG93QWxwaGE6IG51bWJlclxuICAgICkgPT4ge1xuICAgICAgY29uc3Qgc2FtcGxlcyA9IDg0O1xuICAgICAgLy8gU29mdCBwaG9zcGhvciBvdXRlciBnbG93XG4gICAgICBnLmxpbmVTdHlsZSg2LCBjb2xvciwgZ2xvd0FscGhhKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzYW1wbGVzOyBpKyspIHtcbiAgICAgICAgY29uc3QgZnJhYyA9IGkgLyBzYW1wbGVzO1xuICAgICAgICBjb25zdCBweCA9IHBsb3RYICsgZnJhYyAqIHBsb3RXO1xuICAgICAgICBjb25zdCBweSA9IHBsb3RNaWRZICsgTWF0aC5zaW4oZnJhYyAqIGZyZXFIeiAqIE1hdGguUEkgKiA1LjIgLSBwaGFzZSkgKiBhbXBQeDtcbiAgICAgICAgaWYgKGkgPT09IDApIGcubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgZy5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBDcmlzcCBpbm5lciBiZWFtXG4gICAgICBnLmxpbmVTdHlsZSgyLjIsIGNvbG9yLCAwLjk4KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzYW1wbGVzOyBpKyspIHtcbiAgICAgICAgY29uc3QgZnJhYyA9IGkgLyBzYW1wbGVzO1xuICAgICAgICBjb25zdCBweCA9IHBsb3RYICsgZnJhYyAqIHBsb3RXO1xuICAgICAgICBjb25zdCBweSA9IHBsb3RNaWRZICsgTWF0aC5zaW4oZnJhYyAqIGZyZXFIeiAqIE1hdGguUEkgKiA1LjIgLSBwaGFzZSkgKiBhbXBQeDtcbiAgICAgICAgaWYgKGkgPT09IDApIGcubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgZy5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH07XG5cbiAgICAvLyAxLiBTdG9ybSBWb3J0ZXggU2hlZGRpbmcgV2F2ZSAoQW1iZXIpXG4gICAgY29uc3Qgdm9ydGV4QW1wID0gbWF4V2F2ZUFtcCAqICgwLjYyICsgMC4yNSAqICgxIC0gZGF0YS5jb250cm9scy52ZW50cyAvIDEwMCkpO1xuICAgIGRyYXdXYXZlKHRlbGVtZXRyeS52b3J0ZXhGcmVxSHosIGRhdGEudm9ydGV4UGhhc2UsIHZvcnRleEFtcCwgMHhmZjk0NDIsIDAuMjIpO1xuXG4gICAgLy8gMi4gQnJpZGdlIE5hdHVyYWwgRnJlcXVlbmN5IFdhdmUgKEN5YW4sIG9yIERhbmdlciBDcmltc29uIHdoZW4gbG9ja2VkIGluIHJlc29uYW5jZSlcbiAgICBjb25zdCBicmlkZ2VDb2xvciA9IHRlbGVtZXRyeS5pc0RhbmdlciA/IDB4ZmYzYjVjIDogMHgzOGYyZmY7XG4gICAgY29uc3QgYnJpZGdlQW1wID0gbWF4V2F2ZUFtcCAqIE1hdGgubWluKDEuMCwgMC4zNSArIHRlbGVtZXRyeS5hbXBsaXR1ZGUgKiAwLjcyKTtcbiAgICBkcmF3V2F2ZSh0ZWxlbWV0cnkubmF0dXJhbEZyZXFIeiwgZGF0YS5uYXR1cmFsUGhhc2UsIGJyaWRnZUFtcCwgYnJpZGdlQ29sb3IsIDAuMjYpO1xuXG4gICAgLy8gVXBkYXRlIG51bWVyaWMgdGVsZW1ldHJ5IHRleHRcbiAgICB0aGlzLnNjb3BlVm9ydGV4VGV4dC5zZXRUZXh0KGBWT1JURVg6ICR7dGVsZW1ldHJ5LnZvcnRleEZyZXFIei50b0ZpeGVkKDIpfSBIemApO1xuICAgIHRoaXMuc2NvcGVCcmlkZ2VUZXh0LnNldFRleHQoXG4gICAgICBgQlJJREdFOiAke3RlbGVtZXRyeS5uYXR1cmFsRnJlcUh6LnRvRml4ZWQoMil9IEh6IChcdTAzOTRmICR7dGVsZW1ldHJ5LmZyZXFTZXBhcmF0aW9uSHoudG9GaXhlZCgyKX0pYFxuICAgICk7XG4gICAgdGhpcy5zY29wZVdpbmRUZXh0LnNldFRleHQoYFdJTkQ6ICR7TWF0aC5yb3VuZCh0ZWxlbWV0cnkud2luZE1waCl9IG1waGApO1xuXG4gICAgaWYgKHRlbGVtZXRyeS5mYWlsZWQpIHtcbiAgICAgIHRoaXMuc2NvcGVTdGF0dXNUZXh0LnNldFRleHQoJ1NUUlVDVFVSQUwgRkFJTFVSRScpLnNldENvbG9yKCcjZmYzYjVjJyk7XG4gICAgfSBlbHNlIGlmICh0ZWxlbWV0cnkuaXNEYW5nZXIpIHtcbiAgICAgIHRoaXMuc2NvcGVTdGF0dXNUZXh0LnNldFRleHQoJ1JFU09OQU5DRSBXQVJOSU5HIScpLnNldENvbG9yKCcjZmYzYjVjJyk7XG4gICAgfSBlbHNlIGlmICh0ZWxlbWV0cnkuaXNTdGFibGUpIHtcbiAgICAgIHRoaXMuc2NvcGVTdGF0dXNUZXh0LnNldFRleHQoJ1NBRkUgU0VQQVJBVElPTicpLnNldENvbG9yKCcjMmVlNTlkJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2NvcGVTdGF0dXNUZXh0LnNldFRleHQoJ1RVTklORy4uLicpLnNldENvbG9yKCcjZmZiZTVjJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3BhcmtzQW5kRmxhc2goZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmZ4R2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGlmICh0aGlzLmxpZ2h0bmluZ0FscGhhID4gMC4wMSkge1xuICAgICAgZy5maWxsU3R5bGUoMHhhOGU4ZmYsIHRoaXMubGlnaHRuaW5nQWxwaGEpO1xuICAgICAgZy5maWxsUmVjdCgwLCAwLCB0aGlzLnZpZXdXLCB0aGlzLnZpZXdIKTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBzcC5saWZlICs9IGR0O1xuICAgICAgaWYgKHNwLmxpZmUgPj0gc3AubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgc3AudnkgKz0gMzYwICogZHQ7XG4gICAgICBzcC54ICs9IHNwLnZ4ICogZHQ7XG4gICAgICBzcC55ICs9IHNwLnZ5ICogZHQ7XG4gICAgICBjb25zdCBhID0gMSAtIHNwLmxpZmUgLyBzcC5tYXhMaWZlO1xuICAgICAgZy5maWxsU3R5bGUoc3AuY29sb3IsIGEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHNwLngsIHNwLnksIDIuOCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgQnJpZGdlQ29udHJvbFN0YXRlLCBTY2VuYXJpb0NvbmZpZywgU2ltdWxhdGlvblRlbGVtZXRyeSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEJyaWRnZVBoeXNpY3Mge1xuICBwcml2YXRlIHggPSAwO1xuICBwcml2YXRlIHYgPSAwO1xuICBwcml2YXRlIHBoYXNlVm9ydGV4ID0gMDtcbiAgcHJpdmF0ZSBwaGFzZU5hdHVyYWwgPSAwO1xuICBwcml2YXRlIHNtb290aGVkQW1wID0gMC4wODtcbiAgcHJpdmF0ZSBzdHJlc3MgPSAwO1xuICBwcml2YXRlIHN0YWJsZVNlY29uZHMgPSAwO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIGZhaWxlZCA9IGZhbHNlO1xuXG4gIC8qKiBFeHBvc2Ugd2F2ZSBwaGFzZXMgZm9yIHN5bmNocm9uaXplZCBvc2NpbGxvc2NvcGUgcmVuZGVyaW5nICovXG4gIHB1YmxpYyBnZXQgdm9ydGV4UGhhc2UoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5waGFzZVZvcnRleDtcbiAgfVxuXG4gIHB1YmxpYyBnZXQgbmF0dXJhbFBoYXNlKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMucGhhc2VOYXR1cmFsO1xuICB9XG5cbiAgcHVibGljIHJlc2V0KCk6IHZvaWQge1xuICAgIHRoaXMueCA9IDAuMDQ7XG4gICAgdGhpcy52ID0gMDtcbiAgICB0aGlzLnBoYXNlVm9ydGV4ID0gMDtcbiAgICB0aGlzLnBoYXNlTmF0dXJhbCA9IDA7XG4gICAgdGhpcy5zbW9vdGhlZEFtcCA9IDAuMDY7XG4gICAgdGhpcy5zdHJlc3MgPSAwO1xuICAgIHRoaXMuc3RhYmxlU2Vjb25kcyA9IDA7XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcbiAgICB0aGlzLmZhaWxlZCA9IGZhbHNlO1xuICB9XG5cbiAgLyoqIE1hcCBzdGlmZm5lc3Mgc2xpZGVyICgwLi4xMDApIHRvIGJyaWRnZSBuYXR1cmFsIGZyZXF1ZW5jeSBpbiBIeiAoMC40NS4uMS45NSBIeikgKi9cbiAgcHVibGljIHN0YXRpYyBzdGlmZm5lc3NUb0h6KHN0aWZmbmVzczogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBzdGlmZm5lc3MpKTtcbiAgICByZXR1cm4gMC40NSArIChjbGFtcGVkIC8gMTAwKSAqIDEuNTtcbiAgfVxuXG4gIC8qKiBNYXAgd2luZCBzcGVlZCAobXBoKSB0byBTdHJvdWhhbCB2b3J0ZXggc2hlZGRpbmcgZnJlcXVlbmN5IGluIEh6ICovXG4gIHB1YmxpYyBzdGF0aWMgd2luZFRvVm9ydGV4SHood2luZE1waDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5tYXgoMC4zNSwgd2luZE1waCAqIDAuMDI1KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKFxuICAgIGR0OiBudW1iZXIsXG4gICAgY29udHJvbHM6IEJyaWRnZUNvbnRyb2xTdGF0ZSxcbiAgICBzY2VuYXJpbzogU2NlbmFyaW9Db25maWcsXG4gICAgb3B0aW9ucz86IHsgcHJvdGVjdFR1dG9yaWFsPzogYm9vbGVhbjsgaXNUaXRsZURlbW8/OiBib29sZWFuIH1cbiAgKTogU2ltdWxhdGlvblRlbGVtZXRyeSB7XG4gICAgY29uc3Qgc2FmZUR0ID0gTWF0aC5taW4oTWF0aC5tYXgoZHQsIDApLCAwLjEpO1xuICAgIGNvbnN0IHN1YlN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNhZmVEdCAvICgxIC8gMTIwKSkpO1xuICAgIGNvbnN0IGggPSBzYWZlRHQgLyBzdWJTdGVwcztcblxuICAgIGNvbnN0IG5hdHVyYWxGcmVxSHogPSBCcmlkZ2VQaHlzaWNzLnN0aWZmbmVzc1RvSHooY29udHJvbHMuc3RpZmZuZXNzKTtcbiAgICBjb25zdCB3aW5kTXBoID0gc2NlbmFyaW8ud2luZFByb2ZpbGUodGhpcy5lbGFwc2VkLCBjb250cm9scy5zYW5kYm94V2luZE1waCk7XG4gICAgY29uc3Qgdm9ydGV4RnJlcUh6ID0gQnJpZGdlUGh5c2ljcy53aW5kVG9Wb3J0ZXhIeih3aW5kTXBoKTtcbiAgICBjb25zdCBmcmVxU2VwYXJhdGlvbkh6ID0gTWF0aC5hYnMobmF0dXJhbEZyZXFIeiAtIHZvcnRleEZyZXFIeik7XG5cbiAgICAvLyBSZXNvbmFuY2UgcHJveGltaXR5OiAxLjAgYXQgZXhhY3QgbWF0Y2gsIGZhbGxzIG9mZiBjbGVhbmx5IHBhc3QgMC4yOCBIelxuICAgIGNvbnN0IHJlc29uYW5jZVByb3hpbWl0eSA9IE1hdGguZXhwKC1NYXRoLnBvdyhmcmVxU2VwYXJhdGlvbkh6IC8gMC4xNywgMikpO1xuXG4gICAgLy8gQWVyb2R5bmFtaWMgd2luZC12ZW50cyByZWR1Y2Ugdm9ydGV4IGV4Y2l0YXRpb24gZm9yY2UgKHVwIHRvIDU4JSByZWR1Y3Rpb24pXG4gICAgY29uc3QgdmVudEZhY3RvciA9IDEgLSAoY29udHJvbHMudmVudHMgLyAxMDApICogMC41ODtcblxuICAgIC8vIEh5ZHJhdWxpYyBkYW1wZXJzIGluY3JlYXNlIHN0cnVjdHVyYWwgZGFtcGluZyByYXRpbyB6ZXRhICgwLjAyOCAuLiAwLjMwKVxuICAgIGNvbnN0IGRhbXBpbmdSYXRpbyA9IDAuMDI4ICsgKGNvbnRyb2xzLmRhbXBlcnMgLyAxMDApICogMC4yNzI7XG5cbiAgICAvLyBXaW5kIGVuZXJneSBzY2FsZXMgZ2VudGx5IHdpdGggd2luZCBzcGVlZFxuICAgIGNvbnN0IHdpbmRTY2FsZSA9IE1hdGgucG93KHdpbmRNcGggLyA0MiwgMS4zNSk7XG5cbiAgICBjb25zdCBvbWVnYU4gPSAyICogTWF0aC5QSSAqIG5hdHVyYWxGcmVxSHo7XG4gICAgY29uc3Qgb21lZ2FWID0gMiAqIE1hdGguUEkgKiB2b3J0ZXhGcmVxSHo7XG5cbiAgICBpZiAoIXRoaXMuZmFpbGVkKSB7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN1YlN0ZXBzOyBpKyspIHtcbiAgICAgICAgdGhpcy5lbGFwc2VkICs9IGg7XG4gICAgICAgIHRoaXMucGhhc2VWb3J0ZXggKz0gb21lZ2FWICogaDtcbiAgICAgICAgdGhpcy5waGFzZU5hdHVyYWwgKz0gb21lZ2FOICogaDtcblxuICAgICAgICAvLyBBZXJvZWxhc3RpYyBmbHV0dGVyIHJlZHVjZXMgZWZmZWN0aXZlIGRhbXBpbmcgd2hlbiBuZWFyIHJlc29uYW5jZSB3aXRoIGNsb3NlZCB2ZW50c1xuICAgICAgICBjb25zdCBmbHV0dGVyTmVnYXRpdmVEYW1waW5nID1cbiAgICAgICAgICByZXNvbmFuY2VQcm94aW1pdHkgKiB2ZW50RmFjdG9yICogMC4wNzUgKiBNYXRoLm1pbih3aW5kU2NhbGUsIDEuOCk7XG4gICAgICAgIGNvbnN0IGVmZmVjdGl2ZVpldGEgPSBNYXRoLm1heCgwLjAxMiwgZGFtcGluZ1JhdGlvIC0gZmx1dHRlck5lZ2F0aXZlRGFtcGluZyk7XG5cbiAgICAgICAgLy8gRHJpdmVuIGhhcm1vbmljIGZvcmNlIGZyb20gdm9ydGV4IHNoZWRkaW5nXG4gICAgICAgIGNvbnN0IGRyaXZlRm9yY2UgPVxuICAgICAgICAgIDAuMzggKiB3aW5kU2NhbGUgKiB2ZW50RmFjdG9yICogKDAuNDUgKyAxLjU1ICogcmVzb25hbmNlUHJveGltaXR5KSAqIE1hdGguc2luKHRoaXMucGhhc2VWb3J0ZXgpO1xuXG4gICAgICAgIC8vIFNlY29uZC1vcmRlciBPREU6IHgnJyArIDIqemV0YSp3bip4JyArIHduXjIqeCA9IHduXjIgKiBkcml2ZUZvcmNlXG4gICAgICAgIGNvbnN0IGFjYyA9XG4gICAgICAgICAgb21lZ2FOICogb21lZ2FOICogKGRyaXZlRm9yY2UgLSB0aGlzLngpIC0gMiAqIGVmZmVjdGl2ZVpldGEgKiBvbWVnYU4gKiB0aGlzLnY7XG5cbiAgICAgICAgdGhpcy52ICs9IGFjYyAqIGg7XG4gICAgICAgIHRoaXMueCArPSB0aGlzLnYgKiBoO1xuXG4gICAgICAgIC8vIFNvZnQgbm9ubGluZWFyIGNhYmxlIHRlbnNpb24gY2xhbXAgc28gbW90aW9uIHN0YXlzIHBoeXNpY2FsXG4gICAgICAgIGlmIChNYXRoLmFicyh0aGlzLngpID4gMS40NSkge1xuICAgICAgICAgIHRoaXMueCA9IE1hdGguc2lnbih0aGlzLngpICogMS40NTtcbiAgICAgICAgICB0aGlzLnYgKj0gMC44NTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBDb21wdXRlIGVudmVsb3BlIGFtcGxpdHVkZSBmcm9tIGVuZXJneSBFID0geF4yICsgKHYvd24pXjJcbiAgICAgIGNvbnN0IGluc3RhbnRBbXAgPSBNYXRoLnNxcnQodGhpcy54ICogdGhpcy54ICsgTWF0aC5wb3codGhpcy52IC8gb21lZ2FOLCAyKSk7XG4gICAgICB0aGlzLnNtb290aGVkQW1wICs9IChpbnN0YW50QW1wIC0gdGhpcy5zbW9vdGhlZEFtcCkgKiBNYXRoLm1pbigxLCBzYWZlRHQgKiA1LjUpO1xuXG4gICAgICBjb25zdCBpc0RhbmdlciA9IHRoaXMuc21vb3RoZWRBbXAgPiAwLjQ0IHx8IChyZXNvbmFuY2VQcm94aW1pdHkgPiAwLjYyICYmIHRoaXMuc21vb3RoZWRBbXAgPiAwLjMpO1xuICAgICAgY29uc3QgaXNTdGFibGUgPSB0aGlzLnNtb290aGVkQW1wIDwgMC4zNiAmJiByZXNvbmFuY2VQcm94aW1pdHkgPCAwLjU1O1xuXG4gICAgICBpZiAoIW9wdGlvbnM/LmlzVGl0bGVEZW1vKSB7XG4gICAgICAgIGlmICh0aGlzLnNtb290aGVkQW1wID4gMC40Mikge1xuICAgICAgICAgIGNvbnN0IGV4Y2VzcyA9IHRoaXMuc21vb3RoZWRBbXAgLSAwLjQyO1xuICAgICAgICAgIGNvbnN0IHN0cmVzc1JhdGUgPSAoMTQgKyBleGNlc3MgKiA0NikgKiAoMC42NSArIDAuMzUgKiB3aW5kU2NhbGUpO1xuICAgICAgICAgIHRoaXMuc3RyZXNzID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0cmVzcyArIHN0cmVzc1JhdGUgKiBzYWZlRHQpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc21vb3RoZWRBbXAgPCAwLjM0KSB7XG4gICAgICAgICAgdGhpcy5zdHJlc3MgPSBNYXRoLm1heCgwLCB0aGlzLnN0cmVzcyAtIDExICogc2FmZUR0KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnN0cmVzcyA9IE1hdGgubWF4KDAsIHRoaXMuc3RyZXNzIC0gMyAqIHNhZmVEdCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBEdXJpbmcgaW50ZXJhY3RpdmUgdHV0b3JpYWwgc3RlcHMsIGNhcCBzdHJlc3MgYXQgNzIlIHNvIHRoZSBzdHVkZW50IGNhbiBsZWFybiBzYWZlbHlcbiAgICAgICAgaWYgKG9wdGlvbnM/LnByb3RlY3RUdXRvcmlhbCkge1xuICAgICAgICAgIHRoaXMuc3RyZXNzID0gTWF0aC5taW4oNzIsIHRoaXMuc3RyZXNzKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh0aGlzLnN0cmVzcyA+PSAxMDAgJiYgIXNjZW5hcmlvLmlzU2FuZGJveCkge1xuICAgICAgICAgIHRoaXMuZmFpbGVkID0gdHJ1ZTtcbiAgICAgICAgfSBlbHNlIGlmIChzY2VuYXJpby50YXJnZXRTZWNvbmRzID4gMCAmJiAhb3B0aW9ucz8ucHJvdGVjdFR1dG9yaWFsKSB7XG4gICAgICAgICAgaWYgKGlzU3RhYmxlKSB7XG4gICAgICAgICAgICB0aGlzLnN0YWJsZVNlY29uZHMgPSBNYXRoLm1pbihcbiAgICAgICAgICAgICAgc2NlbmFyaW8udGFyZ2V0U2Vjb25kcyxcbiAgICAgICAgICAgICAgdGhpcy5zdGFibGVTZWNvbmRzICsgc2FmZUR0XG4gICAgICAgICAgICApO1xuICAgICAgICAgIH0gZWxzZSBpZiAoaXNEYW5nZXIpIHtcbiAgICAgICAgICAgIHRoaXMuc3RhYmxlU2Vjb25kcyA9IE1hdGgubWF4KDAsIHRoaXMuc3RhYmxlU2Vjb25kcyAtIHNhZmVEdCAqIDAuNDUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGlzRGFuZ2VyID0gdGhpcy5zbW9vdGhlZEFtcCA+IDAuNDQgfHwgKHJlc29uYW5jZVByb3hpbWl0eSA+IDAuNjIgJiYgdGhpcy5zbW9vdGhlZEFtcCA+IDAuMyk7XG4gICAgY29uc3QgaXNTdGFibGUgPSAhdGhpcy5mYWlsZWQgJiYgdGhpcy5zbW9vdGhlZEFtcCA8IDAuMzYgJiYgcmVzb25hbmNlUHJveGltaXR5IDwgMC41NTtcblxuICAgIHJldHVybiB7XG4gICAgICB3aW5kTXBoLFxuICAgICAgdm9ydGV4RnJlcUh6LFxuICAgICAgbmF0dXJhbEZyZXFIeixcbiAgICAgIGZyZXFTZXBhcmF0aW9uSHosXG4gICAgICByZXNvbmFuY2VQcm94aW1pdHksXG4gICAgICBkaXNwbGFjZW1lbnQ6IHRoaXMueCxcbiAgICAgIGFtcGxpdHVkZTogdGhpcy5zbW9vdGhlZEFtcCxcbiAgICAgIHR3aXN0UmFkOiB0aGlzLnggKiAwLjI0ICogKDAuNiArIDAuNiAqIHJlc29uYW5jZVByb3hpbWl0eSksXG4gICAgICBzdHJlc3M6IHRoaXMuc3RyZXNzLFxuICAgICAgc3RhYmxlU2Vjb25kczogdGhpcy5zdGFibGVTZWNvbmRzLFxuICAgICAgdGFyZ2V0U2Vjb25kczogc2NlbmFyaW8udGFyZ2V0U2Vjb25kcyxcbiAgICAgIGlzU3RhYmxlLFxuICAgICAgaXNEYW5nZXIsXG4gICAgICBmYWlsZWQ6IHRoaXMuZmFpbGVkLFxuICAgICAgZWxhcHNlZDogdGhpcy5lbGFwc2VkLFxuICAgICAgZGFtcGluZ1JhdGlvLFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDb25jZXB0RW50cnksIENvbmNlcHRJZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8Q29uY2VwdElkLCBDb25jZXB0RW50cnk+ID0ge1xuICAnbmF0dXJhbC1mcmVxdWVuY3knOiB7XG4gICAgaWQ6ICduYXR1cmFsLWZyZXF1ZW5jeScsXG4gICAga2lja2VyOiAnQ09OQ0VQVCAxIFx1MjAyMiBTVFJVQ1RVUkFMIFZJQlJBVElPTicsXG4gICAgdGl0bGU6ICdOYXR1cmFsIEZyZXF1ZW5jeSAoZlx1MjA5OSknLFxuICAgIGV4cGxhbmF0aW9uOlxuICAgICAgJ0V2ZXJ5IGJyaWRnZSBoYXMgYSBidWlsdC1pbiBib3VuY2Ugcmh5dGhtIGNhbGxlZCBpdHMgTmF0dXJhbCBGcmVxdWVuY3kgXHUyMDE0IGp1c3QgbGlrZSBhIHBsYXlncm91bmQgc3dpbmcgaGFzIG9uZSBzdGVhZHkgcGFjZSBpdCBsaWtlcyB0byBzd2luZyBhdC4gQWRqdXN0aW5nIERlY2sgU3RpZmZuZXNzIGNoYW5nZXMgaG93IHJpZ2lkIHRoZSBzdGVlbCBnaXJkZXIgaXMsIHdoaWNoIHNoaWZ0cyB0aGUgYnJpZGdlXHUyMDE5cyBuYXR1cmFsIGZyZXF1ZW5jeSBoaWdoZXIgKHN0aWZmZXIpIG9yIGxvd2VyIChtb3JlIGZsZXhpYmxlKS4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdSZWFsLVdvcmxkIENvbm5lY3Rpb246IEVuZ2luZWVycyB0dW5lIGJyaWRnZSB0cnVzcyBkZXB0aCBhbmQgY2FibGUgdGVuc2lvbiBkdXJpbmcgZGVzaWduIHNvIGV2ZXJ5ZGF5IHdpbmRzIG5ldmVyIHB1c2ggdGhlIGRlY2sgYXQgaXRzIG5hdHVyYWwgYm91bmNlIHJoeXRobS4nLFxuICB9LFxuICAndm9ydGV4LXNoZWRkaW5nJzoge1xuICAgIGlkOiAndm9ydGV4LXNoZWRkaW5nJyxcbiAgICBraWNrZXI6ICdDT05DRVBUIDIgXHUyMDIyIEFFUk9EWU5BTUlDUycsXG4gICAgdGl0bGU6ICdWb3J0ZXggU2hlZGRpbmcgKGZcdTFENjUpJyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdXaGVuIHN0ZWFkeSB3aW5kIGhpdHMgYSBzb2xpZCBmbGF0IGJyaWRnZSBkZWNrLCBpdCBwZWVscyBvZmYgdGhlIHRvcCBhbmQgYm90dG9tIGVkZ2VzIGluIGFsdGVybmF0aW5nIHN3aXJscyBjYWxsZWQgdm9ydGljZXMgXHUyMDE0IGxpa2UgYSBmbGFnIGZsYXBwaW5nIGluIGEgYnJlZXplLiBUaG9zZSBzd2lybHMgcHVzaCB0aGUgZGVjayB1cCBhbmQgZG93biBpbiBhIHJlcGVhdGluZyByaHl0aG0uIE9wZW5pbmcgVHJ1c3MgV2luZC1WZW50cyBsZXRzIGFpciBwYXNzIGNsZWFubHkgdGhyb3VnaCBzbG90cyBpbiB0aGUgZGVjaywgYnJlYWtpbmcgdXAgdGhvc2Ugc3dpcmxpbmcgcHVzaGVzIScsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1JlYWwtV29ybGQgQ29ubmVjdGlvbjogTW9kZXJuIGxvbmctc3BhbiBicmlkZ2VzIChsaWtlIHRoZSByZWJ1aWx0IFRhY29tYSBOYXJyb3dzIGFuZCBBa2FzaGkgS2Fpa3lcdTAxNEQgQnJpZGdlKSB1c2Ugb3BlbiBzdGVlbCB0cnVzc2VzIGFuZCBzbG90dGVkIGRlY2tzIHNvIHN0b3JtIHdpbmQgZmxvd3Mgc3RyYWlnaHQgdGhyb3VnaCBpbnN0ZWFkIG9mIHNwaW5uaW5nIGludG8gZGFuZ2Vyb3VzIGVkZGllcy4nLFxuICB9LFxuICAnYWVyb2VsYXN0aWMtZmx1dHRlcic6IHtcbiAgICBpZDogJ2Flcm9lbGFzdGljLWZsdXR0ZXInLFxuICAgIGtpY2tlcjogJ0NPTkNFUFQgMyBcdTIwMjIgUkVTT05BTkNFIERBTkdFUicsXG4gICAgdGl0bGU6ICdBZXJvZWxhc3RpYyBGbHV0dGVyICYgUmVzb25hbmNlJyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdXaGVuIHRoZSBzdG9ybVx1MjAxOXMgVm9ydGV4IEZyZXF1ZW5jeSAoYW1iZXIgd2F2ZSkgbGluZXMgdXAgd2l0aCB0aGUgYnJpZGdlXHUyMDE5cyBOYXR1cmFsIEZyZXF1ZW5jeSAoY3lhbiB3YXZlKSwgZXZlcnkgc3dpcmwgcHVzaGVzIHRoZSBicmlkZ2UgYXQgdGhlIGV4YWN0IHJpZ2h0IG1vbWVudC4gVGhlIHdhdmVzIGFtcGxpZnkgZWFjaCBvdGhlciBpbnRvIEFlcm9lbGFzdGljIEZsdXR0ZXIgXHUyMDE0IHZpb2xlbnQgdHdpc3Rpbmcgb3NjaWxsYXRpb25zIHRoYXQgY2FuIHNuYXAgc3RlZWwgY2FibGVzIGV2ZW4gaW4gYSBzdGVhZHkgNDAgbXBoIHdpbmQhJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbC1Xb3JsZCBDb25uZWN0aW9uOiBPbiBOb3ZlbWJlciA3LCAxOTQwLCB0aGUgb3JpZ2luYWwgVGFjb21hIE5hcnJvd3MgQnJpZGdlIGNvbGxhcHNlZCB1bmRlciBhIHN0ZWFkeSA0MiBtcGggd2luZCBiZWNhdXNlIGl0cyBzb2xpZCBwbGF0ZSBnaXJkZXIgdHJhcHBlZCB2b3J0aWNlcyBhdCBpdHMgZXhhY3QgcmVzb25hbnQgZmx1dHRlciBmcmVxdWVuY3kuJyxcbiAgfSxcbiAgJ3N0cnVjdHVyYWwtZGFtcGluZyc6IHtcbiAgICBpZDogJ3N0cnVjdHVyYWwtZGFtcGluZycsXG4gICAga2lja2VyOiAnQ09OQ0VQVCA0IFx1MjAyMiBFTkVSR1kgQUJTT1JQVElPTicsXG4gICAgdGl0bGU6ICdIeWRyYXVsaWMgU3RydWN0dXJhbCBEYW1waW5nJyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdFdmVuIHdoZW4gZnJlcXVlbmNpZXMgYXJlIHNlcGFyYXRlZCwgc3Ryb25nIHdpbmQgZ3VzdHMgc3RpbGwgc2hha2UgYSBicmlkZ2UuIEh5ZHJhdWxpYyBEYW1wZXJzIGFjdCBsaWtlIGdpYW50IGJpY3ljbGUgb3IgY2FyIHNob2NrIGFic29yYmVycyBtb3VudGVkIGJldHdlZW4gdGhlIHRvd2VycyBhbmQgZGVjazogdGhleSByZXNpc3Qgc3VkZGVuIG1vdGlvbiBhbmQgc2FmZWx5IGNvbnZlcnQgc2hha2luZyBlbmVyZ3kgaW50byBoYXJtbGVzcyB3YXJtdGguJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbC1Xb3JsZCBDb25uZWN0aW9uOiBJY29uaWMgYnJpZGdlcyBsaWtlIExvbmRvblx1MjAxOXMgTWlsbGVubml1bSBCcmlkZ2UgYW5kIHRoZSBHb2xkZW4gR2F0ZSBCcmlkZ2UgdXNlIGh5ZHJhdWxpYyB2aXNjb3VzIGRhbXBlcnMgYW5kIHR1bmVkIG1hc3MgZGFtcGVycyB0byBrZWVwIGRlY2tzIHJvY2stc3RlYWR5IGluIGNyb3dkcyBhbmQgZ2FsZXMuJyxcbiAgfSxcbiAgJ2FjdGl2ZS10dW5pbmcnOiB7XG4gICAgaWQ6ICdhY3RpdmUtdHVuaW5nJyxcbiAgICBraWNrZXI6ICdDT05DRVBUIDUgXHUyMDIyIFJFQUwtVElNRSBTVE9STSBSRVNQT05TRScsXG4gICAgdGl0bGU6ICdEeW5hbWljIFN0b3JtIFRyYWNraW5nJyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdSZWFsIHN0b3JtcyBkb25cdTIwMTl0IGJsb3cgYXQgb25lIGNvbnN0YW50IHNwZWVkISBBcyBndXN0cyBzdXJnZSBhbmQgZmFkZSwgdGhlIHN0b3JtXHUyMDE5cyB2b3J0ZXggc2hlZGRpbmcgZnJlcXVlbmN5IHNsaWRlcyB1cCBhbmQgZG93biBvbiB0aGUgb3NjaWxsb3Njb3BlLiBTdHJ1Y3R1cmFsIGVuZ2luZWVycyBtb25pdG9yIGxpdmUgdmlicmF0aW9uIHNlbnNvcnMgc28gdGhlIGJyaWRnZVx1MjAxOXMgZnJlcXVlbmN5IHN0YXlzIHNhZmVseSBzZXBhcmF0ZWQgYWNyb3NzIHRoZSBlbnRpcmUgc3Rvcm0uJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbC1Xb3JsZCBDb25uZWN0aW9uOiBNb2Rlcm4gc21hcnQgYnJpZGdlcyBjYXJyeSBmaWJlci1vcHRpYyBzdHJhaW4gZ2F1Z2VzIGFuZCBhY2NlbGVyb21ldGVycyB0aGF0IHN0cmVhbSBsaXZlIGZyZXF1ZW5jeSB3YXZlZm9ybXMgdG8gY29udHJvbCByb29tcyAyNC83LicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVF9PUkRFUjogQ29uY2VwdElkW10gPSBbXG4gICdhZXJvZWxhc3RpYy1mbHV0dGVyJyxcbiAgJ25hdHVyYWwtZnJlcXVlbmN5JyxcbiAgJ3ZvcnRleC1zaGVkZGluZycsXG4gICdzdHJ1Y3R1cmFsLWRhbXBpbmcnLFxuICAnYWN0aXZlLXR1bmluZycsXG5dO1xuIiwgImltcG9ydCB7IENPTkNFUFRTLCBDT05DRVBUX09SREVSIH0gZnJvbSAnLi4vZGF0YS9jb25jZXB0cyc7XG5pbXBvcnQgeyBTQ0VOQVJJT1MgfSBmcm9tICcuLi9kYXRhL3NjZW5hcmlvcyc7XG5pbXBvcnQgeyBCcmlkZ2VQaHlzaWNzIH0gZnJvbSAnLi4vc2ltL0JyaWRnZVBoeXNpY3MnO1xuaW1wb3J0IHtcbiAgQnJpZGdlQ29udHJvbFN0YXRlLFxuICBDb25jZXB0SWQsXG4gIFNjZW5hcmlvQ29uZmlnLFxuICBTaW11bGF0aW9uVGVsZW1ldHJ5LFxuICBUdXRvcmlhbFN0ZXAsXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRDYWxsYmFja3Mge1xuICBvblN0YXJ0R2FtZTogKCkgPT4gdm9pZDtcbiAgb25Db250cm9sQ2hhbmdlOiAoa2V5OiBrZXlvZiBCcmlkZ2VDb250cm9sU3RhdGUsIHZhbHVlOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uQ29uY2VwdERpc21pc3M6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0U2NlbmFyaW86IChpbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICBvblJldHJ5U2NlbmFyaW86ICgpID0+IHZvaWQ7XG4gIG9uTmV4dFNjZW5hcmlvOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG4gIG9uTW9kYWxQYXVzZUNoYW5nZTogKHBhdXNlZDogYm9vbGVhbikgPT4gdm9pZDtcbiAgb25VaUNsaWNrOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgdWlMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1sYXllcicpITtcbiAgcHJpdmF0ZSB0b3BIdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9wLWh1ZCcpITtcbiAgcHJpdmF0ZSBtZW50b3JTdHJpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZW50b3Itc3RyaXAnKSE7XG4gIHByaXZhdGUgbWVudG9yVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWVudG9yLXN0cmlwLXRpdGxlJykhO1xuICBwcml2YXRlIG1lbnRvclRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWVudG9yLXN0cmlwLXRleHQnKSE7XG4gIHByaXZhdGUgY29udHJvbERlY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbC1kZWNrJykhO1xuXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzY2VuYXJpb0tpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NlbmFyaW8ta2lja2VyJykhO1xuICBwcml2YXRlIHNjZW5hcmlvTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NlbmFyaW8tbmFtZScpITtcbiAgcHJpdmF0ZSBzdHJlc3NWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cmVzcy12YWwnKSE7XG4gIHByaXZhdGUgc3RyZXNzRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdHJlc3MtZmlsbCcpITtcbiAgcHJpdmF0ZSBzdGFiaWxpdHlMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RhYmlsaXR5LWxhYmVsJykhO1xuICBwcml2YXRlIHN0YWJpbGl0eVZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RhYmlsaXR5LXZhbCcpITtcbiAgcHJpdmF0ZSBzdGFiaWxpdHlGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWJpbGl0eS1maWxsJykhO1xuXG4gIHByaXZhdGUgYnRuU2NlbmFyaW9zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zY2VuYXJpb3MnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5HbG9zc2FyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjYXJkU3RpZmZuZXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtc3RpZmZuZXNzJykhO1xuICBwcml2YXRlIGNhcmRWZW50cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLXZlbnRzJykhO1xuICBwcml2YXRlIGNhcmREYW1wZXJzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtZGFtcGVycycpITtcbiAgcHJpdmF0ZSBjYXJkV2luZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLXdpbmQnKSE7XG5cbiAgcHJpdmF0ZSBzbGlkZXJTdGlmZm5lc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLXN0aWZmbmVzcycpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xpZGVyVmVudHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLXZlbnRzJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZXJEYW1wZXJzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1kYW1wZXJzJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZXJXaW5kID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci13aW5kJykgYXMgSFRNTElucHV0RWxlbWVudDtcblxuICBwcml2YXRlIHZhbFN0aWZmbmVzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtc3RpZmZuZXNzJykhO1xuICBwcml2YXRlIHZhbFZlbnRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC12ZW50cycpITtcbiAgcHJpdmF0ZSB2YWxEYW1wZXJzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1kYW1wZXJzJykhO1xuICBwcml2YXRlIHZhbFdpbmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXdpbmQnKSE7XG5cbiAgcHJpdmF0ZSBjb25jZXB0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBjb25jZXB0S2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQta2lja2VyJykhO1xuICBwcml2YXRlIGNvbmNlcHRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRpdGxlJykhO1xuICBwcml2YXRlIGNvbmNlcHRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYm9keScpITtcbiAgcHJpdmF0ZSBjb25jZXB0UmVhbHdvcmxkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtcmVhbHdvcmxkJykhO1xuICBwcml2YXRlIGJ0bkNvbmNlcHRPayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29uY2VwdC1vaycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVzdWx0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LW1vZGFsJykhO1xuICBwcml2YXRlIHJlc3VsdEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQta2lja2VyJykhO1xuICBwcml2YXRlIHJlc3VsdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC10aXRsZScpITtcbiAgcHJpdmF0ZSByZXN1bHRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1ib2R5JykhO1xuICBwcml2YXRlIHJlc3VsdFN1bW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXN1bW1hcnknKSE7XG4gIHByaXZhdGUgYnRuUmVzdWx0UmV0cnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3VsdC1yZXRyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc3VsdE5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3VsdC1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBnbG9zc2FyeU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LW1vZGFsJykhO1xuICBwcml2YXRlIGdsb3NzYXJ5TGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1saXN0JykhO1xuICBwcml2YXRlIGJ0bkdsb3NzYXJ5Q2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5LWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzY2VuYXJpb01vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjZW5hcmlvLW1vZGFsJykhO1xuICBwcml2YXRlIHNjZW5hcmlvR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY2VuYXJpby1ncmlkJykhO1xuICBwcml2YXRlIGJ0blNjZW5hcmlvQ2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNjZW5hcmlvLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjYWxsYmFja3M6IEh1ZENhbGxiYWNrcztcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IEh1ZENhbGxiYWNrcykge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zbGlkZXJTdGlmZm5lc3MuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbnRyb2xDaGFuZ2UoJ3N0aWZmbmVzcycsIE51bWJlcih0aGlzLnNsaWRlclN0aWZmbmVzcy52YWx1ZSkpO1xuICAgIH0pO1xuICAgIHRoaXMuc2xpZGVyVmVudHMuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbnRyb2xDaGFuZ2UoJ3ZlbnRzJywgTnVtYmVyKHRoaXMuc2xpZGVyVmVudHMudmFsdWUpKTtcbiAgICB9KTtcbiAgICB0aGlzLnNsaWRlckRhbXBlcnMuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbnRyb2xDaGFuZ2UoJ2RhbXBlcnMnLCBOdW1iZXIodGhpcy5zbGlkZXJEYW1wZXJzLnZhbHVlKSk7XG4gICAgfSk7XG4gICAgdGhpcy5zbGlkZXJXaW5kLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25Db250cm9sQ2hhbmdlKCdzYW5kYm94V2luZE1waCcsIE51bWJlcih0aGlzLnNsaWRlcldpbmQudmFsdWUpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29uY2VwdE9rLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmhpZGVDb25jZXB0TW9kYWwoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29uY2VwdERpc21pc3MoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdWx0UmV0cnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuaGlkZVJlc3VsdE1vZGFsKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblJldHJ5U2NlbmFyaW8oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdWx0TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5oaWRlUmVzdWx0TW9kYWwoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTmV4dFNjZW5hcmlvKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkdsb3NzYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnN5bmNNb2RhbExheWVyKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbk1vZGFsUGF1c2VDaGFuZ2UodHJ1ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkdsb3NzYXJ5Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3luY01vZGFsTGF5ZXIoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTW9kYWxQYXVzZUNoYW5nZSh0aGlzLmhhc0FueU1vZGFsT3BlbigpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU2NlbmFyaW9zLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLnNjZW5hcmlvTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnN5bmNNb2RhbExheWVyKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbk1vZGFsUGF1c2VDaGFuZ2UodHJ1ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blNjZW5hcmlvQ2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc2NlbmFyaW9Nb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3luY01vZGFsTGF5ZXIoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTW9kYWxQYXVzZUNoYW5nZSh0aGlzLmhhc0FueU1vZGFsT3BlbigpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5jYWxsYmFja3Mub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnNldE11dGVMYWJlbChtdXRlZCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZUxhYmVsKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ1NGWCBPbic7XG4gIH1cblxuICBwdWJsaWMgaGFzQW55TW9kYWxPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAoXG4gICAgICAhdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgIXRoaXMucmVzdWx0TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgIXRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpIHx8XG4gICAgICAhdGhpcy5zY2VuYXJpb01vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJylcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jTW9kYWxMYXllcigpOiB2b2lkIHtcbiAgICB0aGlzLnVpTGF5ZXIuY2xhc3NMaXN0LnRvZ2dsZSgnbW9kYWwtb3BlbicsIHRoaXMuaGFzQW55TW9kYWxPcGVuKCkpO1xuICB9XG5cbiAgcHVibGljIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnRvcEh1ZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1lbnRvclN0cmlwLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY29udHJvbERlY2suY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5oaWRlQWxsTW9kYWxzKCk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0dhbWVwbGF5KCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudG9wSHVkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMubWVudG9yU3RyaXAuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5jb250cm9sRGVjay5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN5bmNNb2RhbExheWVyKCk7XG4gIH1cblxuICBwdWJsaWMgaGlkZUFsbE1vZGFscygpOiB2b2lkIHtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlc3VsdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNjZW5hcmlvTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zeW5jTW9kYWxMYXllcigpO1xuICB9XG5cbiAgcHVibGljIHN5bmNTY2VuYXJpbyhcbiAgICBzY2VuYXJpbzogU2NlbmFyaW9Db25maWcsXG4gICAgY29udHJvbHM6IEJyaWRnZUNvbnRyb2xTdGF0ZSxcbiAgICBjb21wbGV0ZWRJZHM6IFNldDxzdHJpbmc+XG4gICk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmFyaW9LaWNrZXIudGV4dENvbnRlbnQgPSBzY2VuYXJpby5raWNrZXI7XG4gICAgdGhpcy5zY2VuYXJpb05hbWUudGV4dENvbnRlbnQgPSBzY2VuYXJpby5uYW1lO1xuXG4gICAgaWYgKHNjZW5hcmlvLmlzU2FuZGJveCkge1xuICAgICAgdGhpcy5jYXJkV2luZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY29udHJvbERlY2suY2xhc3NMaXN0LmFkZCgnaGFzLXdpbmQtY29udHJvbCcpO1xuICAgICAgdGhpcy5zdGFiaWxpdHlMYWJlbC50ZXh0Q29udGVudCA9ICdMYWIgTW9kZSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2FyZFdpbmQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNvbnRyb2xEZWNrLmNsYXNzTGlzdC5yZW1vdmUoJ2hhcy13aW5kLWNvbnRyb2wnKTtcbiAgICAgIHRoaXMuc3RhYmlsaXR5TGFiZWwudGV4dENvbnRlbnQgPSAnU3RhYmlsaXR5IFRlc3QnO1xuICAgIH1cblxuICAgIHRoaXMuc3luY0NvbnRyb2xzKGNvbnRyb2xzKTtcbiAgICB0aGlzLnJlbmRlclNjZW5hcmlvUGlja2VyKHNjZW5hcmlvLmluZGV4LCBjb21wbGV0ZWRJZHMpO1xuICB9XG5cbiAgcHVibGljIHN5bmNDb250cm9scyhjb250cm9sczogQnJpZGdlQ29udHJvbFN0YXRlKTogdm9pZCB7XG4gICAgdGhpcy5zbGlkZXJTdGlmZm5lc3MudmFsdWUgPSBTdHJpbmcoTWF0aC5yb3VuZChjb250cm9scy5zdGlmZm5lc3MpKTtcbiAgICB0aGlzLnNsaWRlclZlbnRzLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoY29udHJvbHMudmVudHMpKTtcbiAgICB0aGlzLnNsaWRlckRhbXBlcnMudmFsdWUgPSBTdHJpbmcoTWF0aC5yb3VuZChjb250cm9scy5kYW1wZXJzKSk7XG4gICAgdGhpcy5zbGlkZXJXaW5kLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoY29udHJvbHMuc2FuZGJveFdpbmRNcGgpKTtcblxuICAgIGNvbnN0IGh6ID0gQnJpZGdlUGh5c2ljcy5zdGlmZm5lc3NUb0h6KGNvbnRyb2xzLnN0aWZmbmVzcyk7XG4gICAgdGhpcy52YWxTdGlmZm5lc3MudGV4dENvbnRlbnQgPSBgJHtoei50b0ZpeGVkKDIpfSBIemA7XG4gICAgdGhpcy52YWxWZW50cy50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoY29udHJvbHMudmVudHMpfSUgT3BlbmA7XG4gICAgdGhpcy52YWxEYW1wZXJzLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChjb250cm9scy5kYW1wZXJzKX0lYDtcbiAgICB0aGlzLnZhbFdpbmQudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKGNvbnRyb2xzLnNhbmRib3hXaW5kTXBoKX0gbXBoYDtcbiAgfVxuXG4gIHB1YmxpYyBzeW5jVGVsZW1ldHJ5KHRlbGVtZXRyeTogU2ltdWxhdGlvblRlbGVtZXRyeSwgc2NlbmFyaW86IFNjZW5hcmlvQ29uZmlnKTogdm9pZCB7XG4gICAgY29uc3Qgc3RyZXNzUGN0ID0gTWF0aC5yb3VuZCh0ZWxlbWV0cnkuc3RyZXNzKTtcbiAgICB0aGlzLnN0cmVzc1ZhbC50ZXh0Q29udGVudCA9IGAke3N0cmVzc1BjdH0lYDtcbiAgICB0aGlzLnN0cmVzc0ZpbGwuc3R5bGUud2lkdGggPSBgJHtzdHJlc3NQY3R9JWA7XG5cbiAgICBpZiAoc2NlbmFyaW8uaXNTYW5kYm94KSB7XG4gICAgICB0aGlzLnN0YWJpbGl0eVZhbC50ZXh0Q29udGVudCA9IHRlbGVtZXRyeS5pc0RhbmdlciA/ICdSRVNPTkFOQ0UhJyA6ICdGUkVFIExBQic7XG4gICAgICB0aGlzLnN0YWJpbGl0eUZpbGwuc3R5bGUud2lkdGggPSB0ZWxlbWV0cnkuaXNEYW5nZXIgPyAnMTAwJScgOiAnMTAwJSc7XG4gICAgICB0aGlzLnN0YWJpbGl0eUZpbGwuc3R5bGUuYmFja2dyb3VuZCA9IHRlbGVtZXRyeS5pc0RhbmdlclxuICAgICAgICA/ICd2YXIoLS1kYW5nZXIpJ1xuICAgICAgICA6ICdsaW5lYXItZ3JhZGllbnQoOTBkZWcsICMxYmI4ZmYsIHZhcigtLXNhZmUpKSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHBjdCA9IE1hdGgubWluKDEwMCwgKHRlbGVtZXRyeS5zdGFibGVTZWNvbmRzIC8gTWF0aC5tYXgoMSwgdGVsZW1ldHJ5LnRhcmdldFNlY29uZHMpKSAqIDEwMCk7XG4gICAgICB0aGlzLnN0YWJpbGl0eVZhbC50ZXh0Q29udGVudCA9IGAke3RlbGVtZXRyeS5zdGFibGVTZWNvbmRzLnRvRml4ZWQoMSl9IC8gJHt0ZWxlbWV0cnkudGFyZ2V0U2Vjb25kc31zYDtcbiAgICAgIHRoaXMuc3RhYmlsaXR5RmlsbC5zdHlsZS53aWR0aCA9IGAke3BjdC50b0ZpeGVkKDEpfSVgO1xuICAgICAgdGhpcy5zdGFiaWxpdHlGaWxsLnN0eWxlLmJhY2tncm91bmQgPSAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjMWJiOGZmLCB2YXIoLS1zYWZlKSknO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRNZW50b3JHdWlkYW5jZShcbiAgICB0aXRsZTogc3RyaW5nLFxuICAgIHRleHQ6IHN0cmluZyxcbiAgICBoaWdobGlnaHRDb250cm9sOiBUdXRvcmlhbFN0ZXBbJ2hpZ2hsaWdodENvbnRyb2wnXVxuICApOiB2b2lkIHtcbiAgICB0aGlzLm1lbnRvclRpdGxlLnRleHRDb250ZW50ID0gdGl0bGU7XG4gICAgdGhpcy5tZW50b3JUZXh0LnRleHRDb250ZW50ID0gdGV4dDtcblxuICAgIHRoaXMuY2FyZFN0aWZmbmVzcy5jbGFzc0xpc3QudG9nZ2xlKCdoaWdobGlnaHQnLCBoaWdobGlnaHRDb250cm9sID09PSAnc3RpZmZuZXNzJyk7XG4gICAgdGhpcy5jYXJkVmVudHMuY2xhc3NMaXN0LnRvZ2dsZSgnaGlnaGxpZ2h0JywgaGlnaGxpZ2h0Q29udHJvbCA9PT0gJ3ZlbnRzJyk7XG4gICAgdGhpcy5jYXJkRGFtcGVycy5jbGFzc0xpc3QudG9nZ2xlKCdoaWdobGlnaHQnLCBoaWdobGlnaHRDb250cm9sID09PSAnZGFtcGVycycpO1xuICB9XG5cbiAgcHVibGljIHNob3dDb25jZXB0TW9kYWwoY29uY2VwdElkOiBDb25jZXB0SWQpOiB2b2lkIHtcbiAgICBjb25zdCBlbnRyeSA9IENPTkNFUFRTW2NvbmNlcHRJZF07XG4gICAgaWYgKCFlbnRyeSkgcmV0dXJuO1xuICAgIHRoaXMuY29uY2VwdEtpY2tlci50ZXh0Q29udGVudCA9IGVudHJ5LmtpY2tlcjtcbiAgICB0aGlzLmNvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IGVudHJ5LnRpdGxlO1xuICAgIHRoaXMuY29uY2VwdEJvZHkudGV4dENvbnRlbnQgPSBlbnRyeS5leHBsYW5hdGlvbjtcbiAgICB0aGlzLmNvbmNlcHRSZWFsd29ybGQuaW5uZXJIVE1MID0gYDxzdHJvbmc+UmVhbC1Xb3JsZCBFbmdpbmVlcmluZzo8L3N0cm9uZz4gJHtlbnRyeS5yZWFsV29ybGQucmVwbGFjZSgvXlJlYWwtV29ybGQgQ29ubmVjdGlvbjpcXHMqL2ksICcnKX1gO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3luY01vZGFsTGF5ZXIoKTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vbk1vZGFsUGF1c2VDaGFuZ2UodHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgaGlkZUNvbmNlcHRNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN5bmNNb2RhbExheWVyKCk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25Nb2RhbFBhdXNlQ2hhbmdlKHRoaXMuaGFzQW55TW9kYWxPcGVuKCkpO1xuICB9XG5cbiAgcHVibGljIHNob3dSZXN1bHRNb2RhbChvcHRzOiB7XG4gICAgcGFzc2VkOiBib29sZWFuO1xuICAgIHNjZW5hcmlvOiBTY2VuYXJpb0NvbmZpZztcbiAgICBoYXNOZXh0OiBib29sZWFuO1xuICAgIHNjb3JlOiBudW1iZXI7XG4gIH0pOiB2b2lkIHtcbiAgICBpZiAob3B0cy5wYXNzZWQpIHtcbiAgICAgIHRoaXMucmVzdWx0S2lja2VyLnRleHRDb250ZW50ID0gYCR7b3B0cy5zY2VuYXJpby5raWNrZXJ9IFx1MjAyMiBQQVNTRURgO1xuICAgICAgdGhpcy5yZXN1bHRUaXRsZS50ZXh0Q29udGVudCA9ICdCcmlkZ2UgU3RhYmlsaXplZCEnO1xuICAgICAgdGhpcy5yZXN1bHRCb2R5LnRleHRDb250ZW50ID0gb3B0cy5zY2VuYXJpby5zdWNjZXNzU3VtbWFyeTtcbiAgICAgIHRoaXMucmVzdWx0U3VtbWFyeS5pbm5lckhUTUwgPSBgPHN0cm9uZz5MYWIgU2NvcmU6PC9zdHJvbmc+ICR7b3B0cy5zY29yZX0gcHRzIFx1MjAxNCBTdHJ1Y3R1cmFsIGludGVncml0eSBwcmVzZXJ2ZWQgd2l0aCB6ZXJvIGFlcm9lbGFzdGljIGZhaWx1cmUuYDtcbiAgICAgIHRoaXMuYnRuUmVzdWx0TmV4dC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhb3B0cy5oYXNOZXh0KTtcbiAgICAgIHRoaXMuYnRuUmVzdWx0TmV4dC50ZXh0Q29udGVudCA9XG4gICAgICAgIG9wdHMuc2NlbmFyaW8uaW5kZXggPT09IDMgPyAnRW50ZXIgRnJlZSBTYW5kYm94JyA6ICdOZXh0IFN0b3JtIFRlc3QnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJlc3VsdEtpY2tlci50ZXh0Q29udGVudCA9IGAke29wdHMuc2NlbmFyaW8ua2lja2VyfSBcdTIwMjIgU1RSVUNUVVJBTCBGQUlMVVJFYDtcbiAgICAgIHRoaXMucmVzdWx0VGl0bGUudGV4dENvbnRlbnQgPSAnQWVyb2VsYXN0aWMgRmx1dHRlciBDb2xsYXBzZSEnO1xuICAgICAgdGhpcy5yZXN1bHRCb2R5LnRleHRDb250ZW50ID1cbiAgICAgICAgJ1RoZSBzdG9ybVx1MjAxOXMgdm9ydGV4IHNoZWRkaW5nIGxvY2tlZCBvbnRvIHRoZSBicmlkZ2VcdTIwMTlzIG5hdHVyYWwgZnJlcXVlbmN5LCBidWlsZGluZyBkZXN0cnVjdGl2ZSB0d2lzdGluZyB3YXZlcyB1bnRpbCB0aGUgZGVjayBnaXJkZXJzIHNuYXBwZWQuJztcbiAgICAgIHRoaXMucmVzdWx0U3VtbWFyeS5pbm5lckhUTUwgPVxuICAgICAgICAnPHN0cm9uZz5Eci4gVmFuY2VcdTIwMTlzIFRpcDo8L3N0cm9uZz4gSW1tZWRpYXRlbHkgc2VwYXJhdGUgdGhlIGN5YW4gQnJpZGdlIHdhdmUgZnJvbSB0aGUgYW1iZXIgVm9ydGV4IHdhdmUgdXNpbmcgRGVjayBTdGlmZm5lc3MsIHRoZW4gb3BlbiBUcnVzcyBXaW5kLVZlbnRzIGFuZCByYWlzZSBIeWRyYXVsaWMgRGFtcGVycyEnO1xuICAgICAgdGhpcy5idG5SZXN1bHROZXh0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIHRoaXMucmVzdWx0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zeW5jTW9kYWxMYXllcigpO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uTW9kYWxQYXVzZUNoYW5nZSh0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBoaWRlUmVzdWx0TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5yZXN1bHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN5bmNNb2RhbExheWVyKCk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25Nb2RhbFBhdXNlQ2hhbmdlKHRoaXMuaGFzQW55TW9kYWxPcGVuKCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaWQgb2YgQ09OQ0VQVF9PUkRFUikge1xuICAgICAgY29uc3QgYyA9IENPTkNFUFRTW2lkXTtcbiAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGl0ZW0uY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWl0ZW0nO1xuICAgICAgaXRlbS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxoND4ke2MudGl0bGV9PC9oND5cbiAgICAgICAgPHA+JHtjLmV4cGxhbmF0aW9ufTwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJ3LXRhZ1wiPiR7Yy5yZWFsV29ybGR9PC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5nbG9zc2FyeUxpc3QuYXBwZW5kQ2hpbGQoaXRlbSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTY2VuYXJpb1BpY2tlcihhY3RpdmVJbmRleDogbnVtYmVyLCBjb21wbGV0ZWRJZHM6IFNldDxzdHJpbmc+KTogdm9pZCB7XG4gICAgdGhpcy5zY2VuYXJpb0dyaWQuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBzYyBvZiBTQ0VOQVJJT1MpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBzY2VuYXJpby1vcHRpb24ke3NjLmluZGV4ID09PSBhY3RpdmVJbmRleCA/ICcgYWN0aXZlJyA6ICcnfWA7XG4gICAgICBjb25zdCBiYWRnZSA9IGNvbXBsZXRlZElkcy5oYXMoc2MuaWQpID8gJyBcdTI3MTMnIDogJyc7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwic2MtdGl0bGVcIj4ke3NjLmluZGV4ICsgMX0uICR7c2MubmFtZX0ke2JhZGdlfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic2MtZGVzY1wiPiR7c2Muc2hvcnREZXNjfTwvZGl2PlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25VaUNsaWNrKCk7XG4gICAgICAgIHRoaXMuc2NlbmFyaW9Nb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Nb2RhbFBhdXNlQ2hhbmdlKGZhbHNlKTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25TZWxlY3RTY2VuYXJpbyhzYy5pbmRleCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuc2NlbmFyaW9HcmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFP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O0FBQUEsWUFDcEIsb0JBQW9CLEtBQUssYUFBYTtBQUFBLFlBQ3RDLFFBQVEsS0FBSztBQUFBLFlBQ2IsVUFBVSxFQUFFLEdBQUcsS0FBSyxTQUFTO0FBQUEsWUFDN0IsV0FBVyxFQUFFLEdBQUcsS0FBSyxVQUFVO0FBQUEsWUFDL0IsUUFBUSxFQUFFLEdBQUcsR0FBRyxHQUFHLEtBQUssTUFBTSxLQUFLLFVBQVUsZUFBZSxHQUFHLEVBQUU7QUFBQSxVQUNuRTtBQUFBLFFBQ0Y7QUFBQSxRQUNBLElBQUksU0FBaUI7QUFDbkIsZ0JBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssV0FBVyxJQUFJLEdBQUcsQ0FBQztBQUN2RCxnQkFBTSxLQUFLLFVBQVU7QUFDckIsbUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGlCQUFLLGVBQWUsRUFBRTtBQUFBLFVBQ3hCO0FBQUEsUUFDRjtBQUFBLFFBQ0EsUUFBUTtBQUNOLGVBQUssU0FBUztBQUFBLFFBQ2hCO0FBQUEsUUFDQSxTQUFTO0FBQ1AsZUFBSyxTQUFTO0FBQUEsUUFDaEI7QUFBQSxRQUNBLFlBQVk7QUFDVixlQUFLLFVBQVU7QUFBQSxRQUNqQjtBQUFBLFFBQ0EsYUFBYSxPQUFlO0FBQzFCLGVBQUssYUFBYSxPQUFPLEtBQUs7QUFBQSxRQUNoQztBQUFBLFFBQ0EsWUFBWSxTQUFzQztBQUNoRCxpQkFBTyxPQUFPLEtBQUssVUFBVSxPQUFPO0FBQ3BDLGVBQUssSUFBSSxhQUFhLEtBQUssUUFBUTtBQUFBLFFBQ3JDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsTUFBTSxNQUFNLElBQUksb0JBQW9CO0FBQ3BDLE9BQUssSUFBSSxLQUFLOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJpc0RhbmdlciIsICJpc1N0YWJsZSIsICJQaGFzZXIiXQp9Cg==
