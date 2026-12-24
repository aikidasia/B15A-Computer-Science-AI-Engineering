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

  // ../tmp/pf-build-phaser-shim-WGNSlz/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-WGNSlz/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // ../home/sandbox/node_modules/eventemitter3/index.js
  var require_eventemitter3 = __commonJS({
    "../home/sandbox/node_modules/eventemitter3/index.js"(exports, module) {
      "use strict";
      var has = Object.prototype.hasOwnProperty;
      var prefix = "~";
      function Events() {
      }
      if (Object.create) {
        Events.prototype = /* @__PURE__ */ Object.create(null);
        if (!new Events().__proto__) prefix = false;
      }
      function EE(fn, context, once) {
        this.fn = fn;
        this.context = context;
        this.once = once || false;
      }
      function addListener(emitter, event, fn, context, once) {
        if (typeof fn !== "function") {
          throw new TypeError("The listener must be a function");
        }
        var listener = new EE(fn, context || emitter, once), evt = prefix ? prefix + event : event;
        if (!emitter._events[evt]) emitter._events[evt] = listener, emitter._eventsCount++;
        else if (!emitter._events[evt].fn) emitter._events[evt].push(listener);
        else emitter._events[evt] = [emitter._events[evt], listener];
        return emitter;
      }
      function clearEvent(emitter, evt) {
        if (--emitter._eventsCount === 0) emitter._events = new Events();
        else delete emitter._events[evt];
      }
      function EventEmitter2() {
        this._events = new Events();
        this._eventsCount = 0;
      }
      EventEmitter2.prototype.eventNames = function eventNames() {
        var names = [], events, name;
        if (this._eventsCount === 0) return names;
        for (name in events = this._events) {
          if (has.call(events, name)) names.push(prefix ? name.slice(1) : name);
        }
        if (Object.getOwnPropertySymbols) {
          return names.concat(Object.getOwnPropertySymbols(events));
        }
        return names;
      };
      EventEmitter2.prototype.listeners = function listeners(event) {
        var evt = prefix ? prefix + event : event, handlers = this._events[evt];
        if (!handlers) return [];
        if (handlers.fn) return [handlers.fn];
        for (var i = 0, l = handlers.length, ee = new Array(l); i < l; i++) {
          ee[i] = handlers[i].fn;
        }
        return ee;
      };
      EventEmitter2.prototype.listenerCount = function listenerCount(event) {
        var evt = prefix ? prefix + event : event, listeners = this._events[evt];
        if (!listeners) return 0;
        if (listeners.fn) return 1;
        return listeners.length;
      };
      EventEmitter2.prototype.emit = function emit(event, a1, a2, a3, a4, a5) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return false;
        var listeners = this._events[evt], len = arguments.length, args, i;
        if (listeners.fn) {
          if (listeners.once) this.removeListener(event, listeners.fn, void 0, true);
          switch (len) {
            case 1:
              return listeners.fn.call(listeners.context), true;
            case 2:
              return listeners.fn.call(listeners.context, a1), true;
            case 3:
              return listeners.fn.call(listeners.context, a1, a2), true;
            case 4:
              return listeners.fn.call(listeners.context, a1, a2, a3), true;
            case 5:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4), true;
            case 6:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4, a5), true;
          }
          for (i = 1, args = new Array(len - 1); i < len; i++) {
            args[i - 1] = arguments[i];
          }
          listeners.fn.apply(listeners.context, args);
        } else {
          var length = listeners.length, j;
          for (i = 0; i < length; i++) {
            if (listeners[i].once) this.removeListener(event, listeners[i].fn, void 0, true);
            switch (len) {
              case 1:
                listeners[i].fn.call(listeners[i].context);
                break;
              case 2:
                listeners[i].fn.call(listeners[i].context, a1);
                break;
              case 3:
                listeners[i].fn.call(listeners[i].context, a1, a2);
                break;
              case 4:
                listeners[i].fn.call(listeners[i].context, a1, a2, a3);
                break;
              default:
                if (!args) for (j = 1, args = new Array(len - 1); j < len; j++) {
                  args[j - 1] = arguments[j];
                }
                listeners[i].fn.apply(listeners[i].context, args);
            }
          }
        }
        return true;
      };
      EventEmitter2.prototype.on = function on(event, fn, context) {
        return addListener(this, event, fn, context, false);
      };
      EventEmitter2.prototype.once = function once(event, fn, context) {
        return addListener(this, event, fn, context, true);
      };
      EventEmitter2.prototype.removeListener = function removeListener(event, fn, context, once) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return this;
        if (!fn) {
          clearEvent(this, evt);
          return this;
        }
        var listeners = this._events[evt];
        if (listeners.fn) {
          if (listeners.fn === fn && (!once || listeners.once) && (!context || listeners.context === context)) {
            clearEvent(this, evt);
          }
        } else {
          for (var i = 0, events = [], length = listeners.length; i < length; i++) {
            if (listeners[i].fn !== fn || once && !listeners[i].once || context && listeners[i].context !== context) {
              events.push(listeners[i]);
            }
          }
          if (events.length) this._events[evt] = events.length === 1 ? events[0] : events;
          else clearEvent(this, evt);
        }
        return this;
      };
      EventEmitter2.prototype.removeAllListeners = function removeAllListeners(event) {
        var evt;
        if (event) {
          evt = prefix ? prefix + event : event;
          if (this._events[evt]) clearEvent(this, evt);
        } else {
          this._events = new Events();
          this._eventsCount = 0;
        }
        return this;
      };
      EventEmitter2.prototype.off = EventEmitter2.prototype.removeListener;
      EventEmitter2.prototype.addListener = EventEmitter2.prototype.on;
      EventEmitter2.prefixed = prefix;
      EventEmitter2.EventEmitter = EventEmitter2;
      if ("undefined" !== typeof module) {
        module.exports = EventEmitter2;
      }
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

  // src/audio.ts
  var CockpitAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.65,
        muteStorageKey: "sensor_fusion_cockpit_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/bgm_cockpit.mp3",
        tick: "assets/audio/sfx_slider_tick.wav",
        click: "assets/audio/sfx_ui_click.wav",
        lock: "assets/audio/sfx_lock_on.wav",
        phantom: "assets/audio/sfx_phantom_brake.wav",
        nearmiss: "assets/audio/sfx_near_miss.wav",
        step: "assets/audio/sfx_step_complete.wav",
        complete: "assets/audio/sfx_level_complete.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      }
    }
    playTick() {
      this.mgr.playSfx("tick", { volume: 0.35, jitter: 0.08, minGapMs: 55 });
    }
    playClick() {
      this.mgr.playSfx("click", { volume: 0.55, jitter: 0.04, minGapMs: 50 });
    }
    playLockOn() {
      this.mgr.playSfx("lock", { volume: 0.48, jitter: 0.03, minGapMs: 400 });
    }
    playPhantomBrake() {
      this.mgr.playSfx("phantom", { volume: 0.65, minGapMs: 900 });
    }
    playNearMiss() {
      this.mgr.playSfx("nearmiss", { volume: 0.72, minGapMs: 900 });
    }
    playStepComplete() {
      this.mgr.playSfx("step", { volume: 0.65, minGapMs: 250 });
    }
    playLevelComplete() {
      this.mgr.playSfx("complete", { volume: 0.72, minGapMs: 500 });
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/scenes/CockpitScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data.ts
  var SCENARIOS = [
    {
      id: "sunny",
      index: 0,
      title: "1. Sunny Intersection",
      shortTitle: "Sunny (Tutorial)",
      weatherLabel: "CLEAR SUN",
      durationSec: 42,
      isTutorial: true,
      briefingHeadline: "Welcome to the Sensor Fusion Cockpit!",
      briefingBody: "Self-driving cars combine three different sensors\u2014Camera, Radar, and LiDAR\u2014using a smart math helper called a Kalman Filter. In clear sunshine, all three sensors work great! Follow the 4 quick steps to learn what each sensor sees.",
      realWorldNote: "Real autonomous test vehicles blend dozens of sensor readings every second so no single glitch can fool the car.",
      recommendedHint: "Follow the tutorial steps, then balance all three sensors (~65\u201385%) with steady Kalman smoothing (~55%).",
      initialWeights: { camera: 15, radar: 10, lidar: 10, kalman: 25 },
      sensors: {
        camera: { clarity: 0.98, ghostNoise: 0.02, statusLabel: "CRISP RGB", health: "good" },
        radar: { clarity: 0.9, ghostNoise: 0.05, statusLabel: "CLEAR DOPPLER", health: "good" },
        lidar: { clarity: 0.98, ghostNoise: 0.02, statusLabel: "HIGH-RES 3D", health: "good" }
      },
      idealKalman: 55,
      spawnIntervalSec: 3.8,
      maxActors: 4,
      takeaway: "You fused Camera color boxes, Radar speed arrows, and LiDAR point clouds into one steady Kalman track!"
    },
    {
      id: "rain",
      index: 1,
      title: "2. Rainy Rush Hour",
      shortTitle: "Rainy Rush",
      weatherLabel: "HEAVY RAIN",
      durationSec: 40,
      isTutorial: false,
      briefingHeadline: "Wet Asphalt Glare & Raindrops!",
      briefingBody: "Heavy rain creates shiny reflections on the road and droplets on the camera lens. If you trust the Camera too much right now, shiny puddles can trick the car into Phantom Braking! Turn Camera down and lean on Radar + LiDAR.",
      realWorldNote: "Automotive millimeter-wave Radar passes straight through raindrops and detects moving cyclists and cars reliably.",
      recommendedHint: "Lower Camera (~20\u201335%), boost Radar (~85\u201395%) and LiDAR (~70\u201385%), Kalman ~60%.",
      initialWeights: { camera: 85, radar: 40, lidar: 55, kalman: 45 },
      sensors: {
        camera: { clarity: 0.45, ghostNoise: 0.68, statusLabel: "GLARE / STREAKS", health: "warn" },
        radar: { clarity: 0.96, ghostNoise: 0.04, statusLabel: "RAIN-PIERCING", health: "good" },
        lidar: { clarity: 0.8, ghostNoise: 0.14, statusLabel: "MINOR SPRAY", health: "good" }
      },
      idealKalman: 60,
      spawnIntervalSec: 3.1,
      maxActors: 5,
      takeaway: "Turning down the glare-prone Camera and trusting Radar kept the car cruising smoothly without phantom stops."
    },
    {
      id: "fog",
      index: 2,
      title: "3. Dense Fog Crossing",
      shortTitle: "Dense Fog",
      weatherLabel: "DENSE FOG",
      durationSec: 42,
      isTutorial: false,
      briefingHeadline: "Zero Visibility for Cameras!",
      briefingBody: "Thick fog blinds regular optical cameras\u2014just like when you try to look through a steamy bathroom mirror. Trusting a blinded Camera causes ghost detections and missed pedestrians! Rely on Radar and LiDAR instead.",
      realWorldNote: "Because fog scatters visible light much more than long-wavelength radio waves, Radar remains the backbone of foggy highway driving.",
      recommendedHint: "Drop Camera low (~0\u201315%), maximize Radar (~90%) & LiDAR (~80%), Kalman ~62%.",
      initialWeights: { camera: 80, radar: 35, lidar: 40, kalman: 40 },
      sensors: {
        camera: { clarity: 0.14, ghostNoise: 0.86, statusLabel: "BLINDED BY FOG", health: "bad" },
        radar: { clarity: 0.95, ghostNoise: 0.05, statusLabel: "FOG-PIERCING", health: "good" },
        lidar: { clarity: 0.76, ghostNoise: 0.15, statusLabel: "MID-RANGE OK", health: "good" }
      },
      idealKalman: 62,
      spawnIntervalSec: 3,
      maxActors: 5,
      takeaway: "Even in thick fog where cameras fail, fusing Radar velocity with LiDAR geometry tracked every pedestrian safely."
    },
    {
      id: "blizzard",
      index: 3,
      title: "4. Blizzard / Heavy Snow",
      shortTitle: "Blizzard",
      weatherLabel: "BLIZZARD",
      durationSec: 45,
      isTutorial: false,
      briefingHeadline: "LiDAR Point-Cloud Scatter!",
      briefingBody: "Heavy falling snowflakes bounce LiDAR laser pulses right back to the roof dome, filling the screen with false snow-cloud echoes! If LiDAR stays high, the car will slam the brakes for snowflakes. Dial LiDAR way down and fuse Radar + Camera!",
      realWorldNote: "Engineers use weather-adaptive sensor fusion and Kalman filtering to ignore snowflake reflections while keeping fast cyclists tracked.",
      recommendedHint: "Drop LiDAR low (~5\u201320%), boost Radar (~95%) + moderate Camera (~55\u201370%), Kalman ~68%.",
      initialWeights: { camera: 40, radar: 45, lidar: 92, kalman: 35 },
      sensors: {
        camera: { clarity: 0.68, ghostNoise: 0.22, statusLabel: "CLOSE RANGE OK", health: "warn" },
        radar: { clarity: 0.95, ghostNoise: 0.06, statusLabel: "SNOW-PIERCING", health: "good" },
        lidar: { clarity: 0.22, ghostNoise: 0.92, statusLabel: "SNOW SCATTER!", health: "bad" }
      },
      idealKalman: 68,
      spawnIntervalSec: 2.8,
      maxActors: 6,
      takeaway: "Master engineer! You cut noisy LiDAR snow-scatter and balanced Radar, Camera, and Kalman smoothing through a blizzard."
    }
  ];
  var SCENARIO_BY_ID = {
    sunny: SCENARIOS[0],
    rain: SCENARIOS[1],
    fog: SCENARIOS[2],
    blizzard: SCENARIOS[3]
  };
  var TUTORIAL_STEPS = [
    {
      id: "camera",
      stepNumber: 1,
      title: "Step 1 of 4: Camera Bounding Boxes",
      instruction: "Drag the CAMERA slider above 65% to lock color bounding boxes onto pedestrians, cyclists, and traffic lights.",
      conceptTermId: "bounding_box",
      highlightSlider: "camera",
      checkComplete: (w) => w.camera >= 65,
      successText: "Nice! Cyan bounding boxes now classify every walker, cyclist, and signal."
    },
    {
      id: "radar",
      stepNumber: 2,
      title: "Step 2 of 4: Radar Velocity Vectors",
      instruction: "Now raise the RADAR slider above 65% to measure exact speed and direction arrows\u2014even through bad weather.",
      conceptTermId: "doppler_radar",
      highlightSlider: "radar",
      checkComplete: (w) => w.radar >= 65,
      successText: "Locked in! Glowing amber velocity arrows show where each target is heading."
    },
    {
      id: "lidar",
      stepNumber: 3,
      title: "Step 3 of 4: LiDAR 3D Point Clouds",
      instruction: "Slide LIDAR above 65% to paint exact emerald laser point-clouds around every object and curb.",
      conceptTermId: "point_cloud",
      highlightSlider: "lidar",
      checkComplete: (w) => w.lidar >= 65,
      successText: "Awesome! Crisp laser dots map exact distances to the centimeter."
    },
    {
      id: "kalman",
      stepNumber: 4,
      title: "Step 4 of 4: Kalman Filter Fusion",
      instruction: "Set KALMAN SMOOTHING between 45% and 75% to merge all three sensors into one tight, steady predicted track!",
      conceptTermId: "kalman_filter",
      highlightSlider: "kalman",
      checkComplete: (w) => w.kalman >= 45 && w.kalman <= 75,
      successText: "Calibration complete! Watch the violet uncertainty ellipse shrink as sensors agree."
    }
  ];
  var GLOSSARY_TERMS = [
    {
      id: "sensor_fusion",
      term: "Sensor Fusion",
      badgeColor: "#c084fc",
      plainDefinition: "Combining information from multiple sensors (like Camera, Radar, and LiDAR) to create one picture that is smarter and safer than any single sensor alone.",
      analogy: "Like crossing a street using both your eyes (to see cars) and your ears (to hear an engine around a corner).",
      inGameTip: "Give higher weight to sensors that are clear in the current weather, and turn down noisy sensors."
    },
    {
      id: "kalman_filter",
      term: "Kalman Filter",
      badgeColor: "#a855f7",
      plainDefinition: "A clever math recipe that predicts where a moving object will be next, then gently corrects that guess using new noisy sensor readings.",
      analogy: "Like catching a frisbee in the wind\u2014your brain predicts its path instead of jerking your hand at every tiny wobble.",
      inGameTip: "Keep Kalman Smoothing around 50\u201370%: too low gets jumpy (phantom brakes); too high lags behind fast cyclists!"
    },
    {
      id: "phantom_braking",
      term: "Phantom Braking",
      badgeColor: "#f87171",
      plainDefinition: 'When a self-driving car slams on the brakes for a "ghost" obstacle that is not actually there\u2014usually caused by glare, fog, or snowflake sensor noise.',
      analogy: "Like flinching at a shadow on a wall thinking it was a bug.",
      inGameTip: "Lower any sensor showing a yellow/red noise warning so false ghost echoes do not trigger emergency stops."
    },
    {
      id: "bounding_box",
      term: "Bounding Box (Camera)",
      badgeColor: "#38bdf8",
      plainDefinition: 'A colored rectangle an AI camera draws around objects it recognizes, along with a label like "Pedestrian" or "Traffic Light: Green".',
      analogy: "Like drawing a highlighter frame around every person in a class photo so you can count them.",
      inGameTip: "Cameras read colors and shapes best in sunny weather, but struggle with rain glare and dense fog."
    },
    {
      id: "doppler_radar",
      term: "Doppler Radar",
      badgeColor: "#fbbf24",
      plainDefinition: "A radio-wave sensor that bounces invisible pulses off objects to measure their exact speed and direction, even through rain, fog, and snow.",
      analogy: "Like hearing an ambulance siren change pitch as it zooms past\u2014radar uses that same Doppler shift with radio waves.",
      inGameTip: "Radar is your most reliable all-weather partner, though its shape outline is fuzzier than LiDAR."
    },
    {
      id: "point_cloud",
      term: "Point Cloud (LiDAR)",
      badgeColor: "#34d399",
      plainDefinition: "Thousands of tiny laser-measured 3D dots that trace the exact shape and distance of cars, cyclists, and curbs.",
      analogy: "Like tracing an invisible statue by tapping it with thousands of glowing pins to reveal its exact shape.",
      inGameTip: "LiDAR is razor-sharp in sun and fog, but heavy snowflakes reflect the laser beams and create scatter noise."
    },
    {
      id: "uncertainty_ellipse",
      term: "Uncertainty Ellipse",
      badgeColor: "#e879f9",
      plainDefinition: "The glowing oval around a tracked target showing how sure the computer is about its exact position. Small oval = high confidence; big oval = noisy guess.",
      analogy: "Like a weather forecast cone\u2014when data is clear, the cone is narrow; when noisy, it spreads wide.",
      inGameTip: "Watch the violet oval around pedestrians: tune your sliders until it shrinks tightly around them!"
    }
  ];

  // src/kalman.ts
  var KalmanTrack2D = class {
    x;
    y;
    vx;
    vy;
    /** Position uncertainty radius in world pixels */
    uncertaintyPx;
    /** Velocity uncertainty */
    velUncertainty;
    constructor(x, y, vx, vy) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.uncertaintyPx = 38;
      this.velUncertainty = 40;
    }
    /**
     * Predict next state forward by dt seconds.
     * smoothing01: 0 (low smoothing / high process noise) .. 1 (high smoothing / sluggish trust in model)
     */
    predict(dt, smoothing01) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      const processQ = (1.15 - smoothing01 * 0.92) * 32;
      this.uncertaintyPx = Math.min(95, Math.sqrt(this.uncertaintyPx * this.uncertaintyPx + processQ * dt * 28));
      this.velUncertainty = Math.min(120, this.velUncertainty + processQ * dt * 0.8);
    }
    /**
     * Fuse a weighted noisy measurement (measX, measY, measVx, measVy) with measurement noise R.
     * smoothing01 controls the Kalman Gain balance between trusting the prediction vs. new measurements.
     */
    update(measX, measY, measVx, measVy, measNoisePx, hasVelocityMeasurement, smoothing01) {
      const rPos = Math.max(4, measNoisePx * (0.45 + smoothing01 * 1.45));
      const pPos = this.uncertaintyPx;
      const rawK = pPos / (pPos + rPos);
      const kPos = Math.max(0.05, Math.min(0.92, rawK * (1.28 - smoothing01 * 0.92)));
      const innovX = measX - this.x;
      const innovY = measY - this.y;
      this.x += kPos * innovX;
      this.y += kPos * innovY;
      const kVel = hasVelocityMeasurement ? Math.max(0.08, Math.min(0.85, (1.1 - smoothing01 * 0.78) * 0.65)) : Math.max(0.03, Math.min(0.45, (1 - smoothing01 * 0.72) * 0.28));
      this.vx += kVel * (measVx - this.vx);
      this.vy += kVel * (measVy - this.vy);
      const updatedP = (1 - kPos * 0.75) * pPos + measNoisePx * 0.14;
      this.uncertaintyPx = Math.max(10, Math.min(92, updatedP));
      this.velUncertainty = Math.max(6, (1 - kVel * 0.65) * this.velUncertainty);
    }
    /**
     * Predict future positions along the estimated velocity vector for trajectory visualization.
     */
    getPredictedPath(steps = 5, stepSec = 0.35) {
      const pts = [];
      for (let i = 1; i <= steps; i++) {
        const t = i * stepSec;
        pts.push({
          x: this.x + this.vx * t,
          y: this.y + this.vy * t
        });
      }
      return pts;
    }
  };

  // src/scenes/CockpitScene.ts
  var CockpitScene = class extends import_phaser.default.Scene {
    eventsBus = new eventemitter3_default();
    // Game state
    screen = "title";
    scenario = SCENARIOS[0];
    weights = { ...SCENARIOS[0].initialWeights };
    elapsedSec = 0;
    safetyScore = 100;
    efficiencyScore = 100;
    phantomBrakes = 0;
    nearMisses = 0;
    cleanTracks = 0;
    tutorialStepIndex = 0;
    tutorialComplete = false;
    simPaused = false;
    // Ego vehicle state
    egoX = 48;
    egoY = 230;
    egoSpeed = 92;
    // px/s (~34 km/h)
    egoTargetSpeed = 92;
    egoStatus = "CRUISING";
    brakeFlashTimer = 0;
    nearMissFlashTimer = 0;
    phantomHoldTimer = 0;
    alertCooldown = 0;
    // Traffic light state
    lightTimer = 0;
    trafficLight = "GREEN";
    // Sweep & animation timers
    radarAngle = 0;
    lidarPulse = 0;
    spawnTimer = 0;
    ghostTimer = 0;
    telemetryTimer = 0;
    nextActorId = 1;
    nextGhostId = 1;
    // Entities
    actors = [];
    ghosts = [];
    weatherParticles = [];
    // Display objects
    asphaltTile;
    roadGfx;
    sensorUnderGfx;
    sensorOverGfx;
    weatherGfx;
    egoSprite;
    signalTag;
    // Bound resize handler for clean teardown
    boundOnResize;
    // World constants
    WORLD_HALF = 440;
    ROAD_HALF = 112;
    CROSSWALK_DIST = 134;
    constructor() {
      super({ key: "CockpitScene" });
    }
    preload() {
      this.load.image("asphalt", "assets/backgrounds/asphalt_tile.png");
      this.load.image("ego_car", "assets/sprites/ego_car.png");
      this.load.image("traffic_car", "assets/sprites/traffic_car.png");
      this.load.image("cyclist", "assets/sprites/cyclist.png");
      this.load.image("pedestrian", "assets/sprites/pedestrian.png");
    }
    create() {
      this.actors = [];
      this.ghosts = [];
      this.weatherParticles = [];
      this.nextActorId = 1;
      this.nextGhostId = 1;
      this.asphaltTile = this.add.tileSprite(0, 0, 1400, 1400, "asphalt").setOrigin(0.5, 0.5).setTint(4674921).setDepth(0);
      this.roadGfx = this.add.graphics().setDepth(2);
      this.sensorUnderGfx = this.add.graphics().setDepth(4);
      this.egoSprite = this.add.image(this.egoX, this.egoY, "ego_car").setOrigin(0.5, 0.5).setScale(0.38).setDepth(10);
      this.sensorOverGfx = this.add.graphics().setDepth(16);
      this.signalTag = this.add.text(122, -138, "SIG: GREEN", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "12px",
        color: "#38bdf8",
        backgroundColor: "rgba(15, 23, 42, 0.85)",
        padding: { x: 5, y: 2 }
      }).setOrigin(0, 0.5).setDepth(20);
      this.weatherGfx = this.add.graphics().setDepth(25);
      this.initWeatherParticles();
      this.spawnInitialActors();
      this.cameras.main.setBackgroundColor("#090f1c");
      this.updateCameraLayout(this.scale.width, this.scale.height);
      this.boundOnResize = (gameSize) => {
        this.updateCameraLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.boundOnResize);
      this.events.once("shutdown", () => {
        if (this.boundOnResize) {
          this.scale.off("resize", this.boundOnResize);
        }
      });
      this.drawIntersection();
      this.emitTelemetry();
    }
    updateCameraLayout(w, h) {
      const cam = this.cameras.main;
      if (!cam) return;
      cam.setViewport(0, 0, w, h);
      const isPortrait = h > w;
      const topReserve = isPortrait ? 92 : 66;
      const bottomReserve = isPortrait ? 248 : 158;
      const availH = Math.max(220, h - topReserve - bottomReserve);
      const availW = Math.max(240, w - 24);
      const zoom = Math.min(availW / 680, availH / 650, 1.38);
      cam.setZoom(Math.max(0.42, zoom));
      const verticalOffsetScreen = (bottomReserve - topReserve) * 0.5;
      const worldOffsetY = verticalOffsetScreen / Math.max(0.42, zoom);
      cam.centerOn(0, worldOffsetY);
    }
    setScreen(screen) {
      this.screen = screen;
      this.emitTelemetry();
    }
    getScreen() {
      return this.screen;
    }
    getScenario() {
      return this.scenario;
    }
    getWeights() {
      return { ...this.weights };
    }
    setWeights(partial) {
      this.weights = {
        camera: import_phaser.default.Math.Clamp(partial.camera ?? this.weights.camera, 0, 100),
        radar: import_phaser.default.Math.Clamp(partial.radar ?? this.weights.radar, 0, 100),
        lidar: import_phaser.default.Math.Clamp(partial.lidar ?? this.weights.lidar, 0, 100),
        kalman: import_phaser.default.Math.Clamp(partial.kalman ?? this.weights.kalman, 0, 100)
      };
      this.checkTutorialProgress();
      this.emitTelemetry();
    }
    setPaused(paused) {
      this.simPaused = paused;
    }
    loadScenario(id, goStraightToPlaying = false) {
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
      this.egoStatus = "CRUISING";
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
      this.screen = goStraightToPlaying ? "playing" : "briefing";
      this.emitTelemetry();
    }
    beginActiveScenario() {
      this.screen = "playing";
      this.simPaused = false;
      this.emitTelemetry();
    }
    skipTutorial() {
      if (!this.tutorialComplete) {
        this.tutorialComplete = true;
        this.tutorialStepIndex = TUTORIAL_STEPS.length;
        this.weights = { camera: 80, radar: 80, lidar: 80, kalman: 58 };
        this.emitTelemetry();
      }
    }
    getTelemetrySnapshot() {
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
        activeGhosts: this.ghosts.length
      };
    }
    emitTelemetry() {
      this.eventsBus.emit("telemetry", this.getTelemetrySnapshot());
    }
    emitAlert(alert) {
      this.eventsBus.emit("alert", alert);
    }
    clearActors() {
      for (const a of this.actors) {
        a.sprite.destroy();
        a.label.destroy();
      }
      this.actors = [];
    }
    spawnInitialActors() {
      this.spawnActor("pedestrian", -140, -134, 46, 0);
      this.spawnActor("cyclist", 175, -42, -96, 0);
      this.spawnActor("pedestrian", 138, 134, -42, 0);
    }
    spawnActor(kind, customX, customY, customVx, customVy) {
      if (this.actors.length >= this.scenario.maxActors) return;
      const chosenKind = kind ?? (Math.random() < 0.45 ? "pedestrian" : Math.random() < 0.78 ? "cyclist" : "car");
      let x = customX ?? 0;
      let y = customY ?? 0;
      let vx = customVx ?? 0;
      let vy = customVy ?? 0;
      if (customX === void 0) {
        if (chosenKind === "pedestrian") {
          const dir = Math.random() < 0.5 ? 1 : -1;
          const northCrosswalk = Math.random() < 0.65;
          y = northCrosswalk ? -this.CROSSWALK_DIST + (Math.random() * 14 - 7) : this.CROSSWALK_DIST + (Math.random() * 14 - 7);
          x = dir > 0 ? -240 : 240;
          vx = dir * (40 + Math.random() * 16);
          vy = 0;
        } else if (chosenKind === "cyclist") {
          const dir = Math.random() < 0.5 ? 1 : -1;
          y = dir > 0 ? 52 : -52;
          x = dir > 0 ? -310 : 310;
          vx = dir * (88 + Math.random() * 26);
          vy = 0;
        } else {
          const dir = Math.random() < 0.5 ? 1 : -1;
          y = dir > 0 ? 44 : -44;
          x = dir > 0 ? -360 : 360;
          vx = dir * (115 + Math.random() * 25);
          vy = 0;
        }
      }
      const key = chosenKind === "car" ? "traffic_car" : chosenKind;
      const scale = chosenKind === "car" ? 0.34 : chosenKind === "cyclist" ? 0.25 : 0.17;
      const radius = chosenKind === "car" ? 28 : chosenKind === "cyclist" ? 18 : 15;
      const sprite = this.add.image(x, y, key).setOrigin(0.5, 0.5).setScale(scale).setDepth(9);
      const angle = Math.atan2(vy, vx) + Math.PI / 2;
      sprite.setRotation(angle);
      const label = this.add.text(x, y - 26, "", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "10px",
        color: "#38bdf8",
        backgroundColor: "rgba(9, 15, 28, 0.82)",
        padding: { x: 3, y: 1 }
      }).setOrigin(0.5, 1).setDepth(19);
      const lidarPoints = [];
      const ptCount = chosenKind === "car" ? 18 : 12;
      for (let i = 0; i < ptCount; i++) {
        const a = i / ptCount * Math.PI * 2;
        const rx = chosenKind === "car" ? 26 : radius;
        const ry = chosenKind === "car" ? 14 : radius * 0.78;
        lidarPoints.push({
          dx: Math.cos(a) * rx + (Math.random() - 0.5) * 3,
          dy: Math.sin(a) * ry + (Math.random() - 0.5) * 3
        });
      }
      const actor = {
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
        wobblePhase: Math.random() * Math.PI * 2
      };
      this.actors.push(actor);
    }
    initWeatherParticles() {
      this.weatherParticles = [];
      const count = this.scenario.id === "sunny" ? 0 : this.scenario.id === "rain" ? 120 : this.scenario.id === "fog" ? 24 : 150;
      for (let i = 0; i < count; i++) {
        this.weatherParticles.push(this.makeWeatherParticle(true));
      }
    }
    makeWeatherParticle(randomY) {
      const span = 460;
      const x = (Math.random() * 2 - 1) * span;
      const y = randomY ? (Math.random() * 2 - 1) * span : -span;
      if (this.scenario.id === "rain") {
        return { x, y, vx: -85, vy: 340 + Math.random() * 110, size: 12 + Math.random() * 8, alpha: 0.35 + Math.random() * 0.25 };
      }
      if (this.scenario.id === "fog") {
        return {
          x,
          y: (Math.random() * 2 - 1) * span,
          vx: 14 + Math.random() * 16,
          vy: 4 - Math.random() * 8,
          size: 110 + Math.random() * 95,
          alpha: 0.14 + Math.random() * 0.11
        };
      }
      return {
        x,
        y,
        vx: -115 - Math.random() * 75,
        vy: 150 + Math.random() * 95,
        size: 2.2 + Math.random() * 3.2,
        alpha: 0.55 + Math.random() * 0.4
      };
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      if (!this.simPaused) {
        this.stepSimulation(dt);
      }
    }
    /**
     * Deterministic simulation step (also callable via window.game.sim(seconds)).
     */
    stepSimulation(dt) {
      const isPlaying = this.screen === "playing";
      const isDemo = this.screen === "title" || this.screen === "briefing";
      this.radarAngle = (this.radarAngle + dt * 2.5) % (Math.PI * 2);
      this.lidarPulse = (this.lidarPulse + dt * 0.65) % 1;
      this.alertCooldown = Math.max(0, this.alertCooldown - dt);
      this.brakeFlashTimer = Math.max(0, this.brakeFlashTimer - dt);
      this.nearMissFlashTimer = Math.max(0, this.nearMissFlashTimer - dt);
      this.phantomHoldTimer = Math.max(0, this.phantomHoldTimer - dt);
      this.lightTimer += dt;
      const cycle = this.lightTimer % 16;
      this.trafficLight = cycle < 10 ? "GREEN" : cycle < 12.5 ? "YELLOW" : "RED";
      this.updateWeatherParticles(dt);
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnActor();
        this.spawnTimer = this.scenario.spawnIntervalSec * (0.8 + Math.random() * 0.4);
      }
      const wCam = this.weights.camera / 100;
      const wRad = this.weights.radar / 100;
      const wLid = this.weights.lidar / 100;
      const smoothing = this.weights.kalman / 100;
      const totalW = wCam + wRad + wLid;
      const prof = this.scenario.sensors;
      const rawClarity = totalW > 0.05 ? (wCam * prof.camera.clarity + wRad * prof.radar.clarity + wLid * prof.lidar.clarity) / totalW : 0;
      const weightCoverage = Math.min(1, totalW / 1.1);
      const effectiveClarity = rawClarity * weightCoverage;
      const camNoiseLoad = wCam * prof.camera.ghostNoise;
      const radNoiseLoad = wRad * prof.radar.ghostNoise;
      const lidNoiseLoad = wLid * prof.lidar.ghostNoise;
      const kalmanJitterLoad = smoothing < 0.28 ? (0.28 - smoothing) * 1.15 : 0;
      const totalNoiseLoad = camNoiseLoad + radNoiseLoad + lidNoiseLoad + kalmanJitterLoad;
      if (isPlaying && (!this.scenario.isTutorial || this.tutorialComplete)) {
        this.ghostTimer -= dt;
        if (this.ghostTimer <= 0) {
          if (totalNoiseLoad > 0.36 && Math.random() < Math.min(0.88, totalNoiseLoad * 0.95)) {
            this.spawnGhostObstacle(camNoiseLoad, lidNoiseLoad);
          }
          this.ghostTimer = Math.max(1.3, 3.2 - totalNoiseLoad * 1.6);
        }
      }
      for (let i = this.ghosts.length - 1; i >= 0; i--) {
        const g = this.ghosts[i];
        g.ttl -= dt;
        if (g.ttl <= 0) {
          this.ghosts.splice(i, 1);
        }
      }
      const measurementNoisePx = Math.max(6, (1 - effectiveClarity) * 58 + totalNoiseLoad * 44);
      const hasRadarVel = wRad > 0.25 && prof.radar.clarity > 0.5;
      let yieldNeeded = false;
      let nearMissNow = false;
      for (let i = this.actors.length - 1; i >= 0; i--) {
        const a = this.actors[i];
        a.wobblePhase += dt * 4.5;
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        if (Math.abs(a.x) > 410 || Math.abs(a.y) > 410) {
          a.sprite.destroy();
          a.label.destroy();
          this.actors.splice(i, 1);
          continue;
        }
        a.sprite.setPosition(a.x, a.y);
        if (a.kind === "pedestrian") {
          const baseAngle = Math.atan2(a.vy, a.vx) + Math.PI / 2;
          a.sprite.setRotation(baseAngle + Math.sin(a.wobblePhase) * 0.08);
        }
        const camJitter = (1 - prof.camera.clarity) * 34;
        a.camBoxX = a.x + Math.sin(a.wobblePhase * 1.9) * camJitter;
        a.camBoxY = a.y + Math.cos(a.wobblePhase * 2.3) * camJitter;
        a.camConf = Math.max(0.18, Math.min(0.99, prof.camera.clarity * (0.92 + Math.sin(a.wobblePhase) * 0.06)));
        const radJitter = 10 + (1 - prof.radar.clarity) * 16;
        a.radarX = a.x + Math.cos(a.wobblePhase * 1.5) * radJitter;
        a.radarY = a.y + Math.sin(a.wobblePhase * 1.3) * radJitter;
        const noiseAngle = a.wobblePhase * 2.7 + a.id;
        const jitterMag = measurementNoisePx * 0.35;
        const measX = a.x + Math.cos(noiseAngle) * jitterMag;
        const measY = a.y + Math.sin(noiseAngle * 1.1) * jitterMag;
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
            effectiveSmoothing
          );
        }
        const trackError = Math.hypot(a.kalman.x - a.x, a.kalman.y - a.y);
        const isTracked = totalW > 0.25 && effectiveClarity > 0.45 && a.kalman.uncertaintyPx < 48 && trackError < 42;
        a.trackedCleanly = isTracked;
        const dxAhead = Math.abs(a.x - this.egoX);
        const dyAhead = this.egoY - a.y;
        if (dyAhead > 28 && dyAhead < 175 && dxAhead < 85) {
          if (isTracked) {
            yieldNeeded = true;
            if (!a.cleanRewarded && isPlaying) {
              a.cleanRewarded = true;
              this.cleanTracks += 1;
              this.safetyScore = Math.min(100, this.safetyScore + 1.5);
              this.eventsBus.emit("lock");
            }
          } else if (dyAhead < 92 && dxAhead < 54 && isPlaying && (!this.scenario.isTutorial || this.tutorialComplete)) {
            nearMissNow = true;
            if (!a.nearMissTriggered) {
              a.nearMissTriggered = true;
              this.triggerNearMiss(a);
            }
          }
        }
      }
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
      if (nearMissNow) {
        this.egoStatus = "NEAR MISS";
        this.egoTargetSpeed = 0;
      } else if (phantomBrakeNow) {
        this.egoStatus = "PHANTOM BRAKE";
        this.egoTargetSpeed = 0;
      } else if (yieldNeeded) {
        this.egoStatus = "YIELDING";
        this.egoTargetSpeed = 14;
      } else {
        this.egoStatus = "CRUISING";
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
      if (isPlaying) {
        if (!this.scenario.isTutorial || this.tutorialComplete) {
          this.elapsedSec += dt;
          if (effectiveClarity < 0.38) {
            this.safetyScore = Math.max(0, this.safetyScore - dt * 2.2);
          } else if (effectiveClarity > 0.72 && totalNoiseLoad < 0.25) {
            this.safetyScore = Math.min(100, this.safetyScore + dt * 0.45);
            this.efficiencyScore = Math.min(100, this.efficiencyScore + dt * 0.45);
          }
          if (this.elapsedSec >= this.scenario.durationSec) {
            this.elapsedSec = this.scenario.durationSec;
            this.screen = "debrief";
            this.eventsBus.emit("scenario_complete", this.getTelemetrySnapshot());
            this.emitTelemetry();
          }
        } else {
          this.checkTutorialProgress();
        }
      } else if (isDemo) {
        this.weights = { camera: 78, radar: 82, lidar: 80, kalman: 58 };
      }
      this.drawSensorOverlays();
      this.drawWeather();
      this.telemetryTimer += dt;
      if (this.telemetryTimer >= 0.085) {
        this.telemetryTimer = 0;
        this.emitTelemetry();
      }
    }
    checkTutorialProgress() {
      if (!this.scenario.isTutorial || this.tutorialComplete || this.screen !== "playing") return;
      const step = TUTORIAL_STEPS[this.tutorialStepIndex];
      if (!step) {
        this.tutorialComplete = true;
        return;
      }
      if (step.checkComplete(this.weights)) {
        this.tutorialStepIndex += 1;
        this.eventsBus.emit("tutorial_step", step);
        if (this.tutorialStepIndex >= TUTORIAL_STEPS.length) {
          this.tutorialComplete = true;
        }
        this.emitTelemetry();
      }
    }
    spawnGhostObstacle(camNoise, lidNoise) {
      const source = lidNoise > camNoise && lidNoise > 0.25 ? "lidar" : camNoise > 0.22 ? "camera" : "kalman";
      const gx = this.egoX + (Math.random() * 44 - 22);
      const gy = this.egoY - (70 + Math.random() * 75);
      this.ghosts.push({
        id: this.nextGhostId++,
        source,
        x: gx,
        y: gy,
        ttl: 2,
        maxTtl: 2,
        radius: 20 + Math.random() * 10,
        triggeredBrake: false
      });
    }
    triggerPhantomBrake(ghost) {
      this.phantomBrakes += 1;
      this.efficiencyScore = Math.max(0, this.efficiencyScore - 11);
      this.brakeFlashTimer = 1.1;
      this.phantomHoldTimer = 1.15;
      const causeText = ghost.source === "lidar" ? "LiDAR snow-scatter looked like a wall! Lower LiDAR weight." : ghost.source === "camera" ? "Camera glare/fog created a ghost obstacle! Lower Camera weight." : "Low Kalman smoothing made sensor jitter trigger a stop!";
      this.eventsBus.emit("phantom_brake");
      if (this.alertCooldown <= 0) {
        this.alertCooldown = 2;
        this.emitAlert({
          kind: "phantom",
          title: "PHANTOM BRAKE!",
          detail: causeText
        });
      }
    }
    triggerNearMiss(actor) {
      this.nearMisses += 1;
      this.safetyScore = Math.max(0, this.safetyScore - 14);
      this.nearMissFlashTimer = 1.2;
      const kindName = actor.kind === "pedestrian" ? "pedestrian" : actor.kind === "cyclist" ? "cyclist" : "vehicle";
      this.eventsBus.emit("near_miss");
      if (this.alertCooldown <= 0) {
        this.alertCooldown = 2;
        this.emitAlert({
          kind: "nearmiss",
          title: "NEAR MISS! MISSED DETECTION",
          detail: `Untracked ${kindName} in crosswalk! Boost clear sensors (Radar/LiDAR) and check Kalman lag.`
        });
      }
    }
    updateWeatherParticles(dt) {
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
    drawIntersection() {
      const g = this.roadGfx;
      g.clear();
      const R = this.ROAD_HALF;
      const W = this.WORLD_HALF;
      const corners = [
        { x: -W, y: -W, w: W - R, h: W - R },
        { x: R, y: -W, w: W - R, h: W - R },
        { x: -W, y: R, w: W - R, h: W - R },
        { x: R, y: R, w: W - R, h: W - R }
      ];
      for (const c of corners) {
        g.fillStyle(1450035, 0.96);
        g.fillRect(c.x, c.y, c.w, c.h);
        g.lineStyle(3, 3359061, 1);
        g.strokeRect(c.x, c.y, c.w, c.h);
        const inset = 38;
        g.fillStyle(988970, 0.95);
        g.fillRoundedRect(c.x + inset, c.y + inset, c.w - inset * 2, c.h - inset * 2, 14);
        g.lineStyle(1.5, 1976635, 1);
        g.strokeRoundedRect(c.x + inset, c.y + inset, c.w - inset * 2, c.h - inset * 2, 14);
      }
      g.lineStyle(2, 16096779, 0.55);
      for (const dx of [-3, 3]) {
        g.lineBetween(dx, -W, dx, -this.CROSSWALK_DIST - 20);
        g.lineBetween(dx, this.CROSSWALK_DIST + 20, dx, W);
      }
      for (const dy of [-3, 3]) {
        g.lineBetween(-W, dy, -this.CROSSWALK_DIST - 20, dy);
        g.lineBetween(this.CROSSWALK_DIST + 20, dy, W, dy);
      }
      g.lineStyle(1.5, 3718648, 0.35);
      for (let pos = -W + 16; pos < W; pos += 28) {
        if (Math.abs(pos) > R + 18) {
          g.lineBetween(pos, -88, pos + 14, -88);
          g.lineBetween(pos, 88, pos + 14, 88);
          g.lineBetween(-88, pos, -88, pos + 14);
          g.lineBetween(88, pos, 88, pos + 14);
        }
      }
      g.fillStyle(14870768, 0.72);
      const stripeCount = 8;
      const stripeGap = R * 1.82 / stripeCount;
      for (let i = 0; i < stripeCount; i++) {
        const offset = -R * 0.91 + i * stripeGap + 5;
        g.fillRect(offset, -this.CROSSWALK_DIST - 12, stripeGap * 0.52, 24);
        g.fillRect(offset, this.CROSSWALK_DIST - 12, stripeGap * 0.52, 24);
        g.fillRect(-this.CROSSWALK_DIST - 12, offset, 24, stripeGap * 0.52);
        g.fillRect(this.CROSSWALK_DIST - 12, offset, 24, stripeGap * 0.52);
      }
      g.fillStyle(16317180, 0.65);
      g.fillRect(6, this.CROSSWALK_DIST + 18, R - 14, 4);
      g.fillRect(-R + 8, -this.CROSSWALK_DIST - 22, R - 14, 4);
      g.fillRect(-this.CROSSWALK_DIST - 22, 6, 4, R - 14);
      g.fillRect(this.CROSSWALK_DIST + 18, -R + 8, 4, R - 14);
    }
    drawSensorOverlays() {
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
      under.lineStyle(1, 3718648, 0.14);
      for (const r of [90, 175, 260]) {
        under.strokeCircle(ex, ey, r);
      }
      under.lineStyle(1, 3718648, 0.08);
      under.lineBetween(ex - 260, ey, ex + 260, ey);
      under.lineBetween(ex, ey - 260, ex, ey + 260);
      if (wCam > 0.05) {
        const camRange = 110 + prof.camera.clarity * 195;
        const spread = 0.52;
        const camAlpha = Math.min(0.24, wCam * (0.08 + prof.camera.clarity * 0.16));
        under.fillStyle(3718648, camAlpha);
        under.beginPath();
        under.moveTo(ex, ey - 18);
        under.lineTo(ex - Math.sin(spread) * camRange, ey - 18 - Math.cos(spread) * camRange);
        under.lineTo(ex + Math.sin(spread) * camRange, ey - 18 - Math.cos(spread) * camRange);
        under.closePath();
        under.fillPath();
        under.lineStyle(1.5, 3718648, Math.min(0.65, wCam * 0.55));
        under.lineBetween(ex, ey - 18, ex - Math.sin(spread) * camRange, ey - 18 - Math.cos(spread) * camRange);
        under.lineBetween(ex, ey - 18, ex + Math.sin(spread) * camRange, ey - 18 - Math.cos(spread) * camRange);
      }
      if (wRad > 0.05) {
        const radRange = 250;
        const sweepAlpha = Math.min(0.22, wRad * 0.2);
        under.fillStyle(16498468, sweepAlpha);
        under.slice(ex, ey, radRange, this.radarAngle - 0.32, this.radarAngle, false);
        under.fillPath();
        under.lineStyle(1.5, 16498468, Math.min(0.75, wRad * 0.65));
        under.lineBetween(
          ex,
          ey,
          ex + Math.cos(this.radarAngle) * radRange,
          ey + Math.sin(this.radarAngle) * radRange
        );
      }
      if (wLid > 0.05) {
        const ringR = 24 + this.lidarPulse * 245;
        const ringAlpha = (1 - this.lidarPulse) * wLid * 0.65;
        under.lineStyle(2, 3462041, ringAlpha);
        under.strokeCircle(ex, ey, ringR);
        const curbAlpha = wLid * Math.max(0.2, prof.lidar.clarity) * 0.72;
        over.fillStyle(3462041, curbAlpha);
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
        if (prof.lidar.ghostNoise > 0.4 && wLid > 0.2) {
          const scatterCount = Math.floor(wLid * prof.lidar.ghostNoise * 75);
          over.fillStyle(3462041, 0.75);
          for (let i = 0; i < scatterCount; i++) {
            const ang = (i * 2.39996 + this.radarAngle * 3.1) % (Math.PI * 2);
            const dist = 28 + (i * 37 + Math.floor(this.lidarPulse * 140)) % 175;
            over.fillCircle(ex + Math.cos(ang) * dist, ey + Math.sin(ang) * dist, 2.2);
          }
        }
      }
      const lightColor = this.trafficLight === "GREEN" ? 2278750 : this.trafficLight === "YELLOW" ? 16436245 : 15680580;
      over.fillStyle(988970, 0.95);
      over.fillRoundedRect(108, -148, 12, 26, 3);
      over.fillStyle(lightColor, 1);
      over.fillCircle(114, -135, 4.5);
      const canReadSignal = wCam > 0.25 && prof.camera.clarity > 0.35;
      this.signalTag.setVisible(canReadSignal);
      if (canReadSignal) {
        const conf = Math.round(prof.camera.clarity * 98);
        this.signalTag.setText(`CAM SIG: ${this.trafficLight} ${conf}%`);
        this.signalTag.setColor(
          this.trafficLight === "GREEN" ? "#4ade80" : this.trafficLight === "YELLOW" ? "#facc15" : "#f87171"
        );
      }
      for (const a of this.actors) {
        const distToEgo = Math.hypot(a.x - ex, a.y - ey);
        const inSensorRange = distToEgo < 320;
        if (wCam > 0.15 && inSensorRange && distToEgo < 110 + prof.camera.clarity * 230) {
          const boxHalf = a.radius + 7;
          const alpha = Math.min(0.95, wCam * (0.25 + prof.camera.clarity * 0.8));
          over.lineStyle(2, 3718648, alpha);
          over.strokeRect(a.camBoxX - boxHalf, a.camBoxY - boxHalf, boxHalf * 2, boxHalf * 2);
          const shortName = a.kind === "pedestrian" ? "PED" : a.kind === "cyclist" ? "CYC" : "CAR";
          a.label.setVisible(true);
          a.label.setPosition(a.camBoxX, a.camBoxY - boxHalf - 3);
          a.label.setText(`${shortName} ${Math.round(a.camConf * 100)}%`);
          a.label.setAlpha(alpha);
        } else {
          a.label.setVisible(false);
        }
        if (wRad > 0.15 && inSensorRange) {
          const alpha = Math.min(0.92, wRad * prof.radar.clarity);
          over.fillStyle(16498468, alpha * 0.22);
          over.fillCircle(a.radarX, a.radarY, a.radius + 10);
          over.lineStyle(1.5, 16498468, alpha * 0.7);
          over.strokeCircle(a.radarX, a.radarY, a.radius + 5);
          const vxDraw = a.vx * 0.55;
          const vyDraw = a.vy * 0.55;
          const tipX = a.radarX + vxDraw;
          const tipY = a.radarY + vyDraw;
          over.lineStyle(2.5, 16498468, alpha);
          over.lineBetween(a.radarX, a.radarY, tipX, tipY);
          const ang = Math.atan2(vyDraw, vxDraw);
          over.lineBetween(tipX, tipY, tipX - Math.cos(ang - 0.5) * 8, tipY - Math.sin(ang - 0.5) * 8);
          over.lineBetween(tipX, tipY, tipX - Math.cos(ang + 0.5) * 8, tipY - Math.sin(ang + 0.5) * 8);
        }
        if (wLid > 0.15 && inSensorRange) {
          const alpha = Math.min(0.95, wLid * (0.2 + prof.lidar.clarity * 0.8));
          over.fillStyle(3462041, alpha);
          const scatter = prof.lidar.ghostNoise * 16;
          for (const pt of a.lidarPoints) {
            const sx = a.x + pt.dx + (Math.random() - 0.5) * scatter;
            const sy = a.y + pt.dy + (Math.random() - 0.5) * scatter;
            over.fillCircle(sx, sy, 2.2);
          }
        }
        if (inSensorRange && wCam + wRad + wLid > 0.15) {
          const unc = a.kalman.uncertaintyPx;
          const trackColor = unc < 26 ? 12616956 : unc < 44 ? 16498468 : 16281969;
          over.lineStyle(2, trackColor, 0.85);
          over.strokeEllipse(a.kalman.x, a.kalman.y, unc * 2, unc * 1.55);
          over.fillStyle(trackColor, 0.12);
          over.fillEllipse(a.kalman.x, a.kalman.y, unc * 2, unc * 1.55);
          over.fillStyle(16777215, 0.95);
          over.fillCircle(a.kalman.x, a.kalman.y, 3.5);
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
      for (const g of this.ghosts) {
        const pulse = 0.55 + 0.45 * Math.sin(g.ttl * 14);
        const col = g.source === "lidar" ? 3462041 : g.source === "camera" ? 3718648 : 16281969;
        over.lineStyle(2.5, 16281969, pulse);
        over.strokeCircle(g.x, g.y, g.radius);
        over.fillStyle(col, 0.25 * pulse);
        over.fillCircle(g.x, g.y, g.radius * 0.8);
        over.lineBetween(g.x - 8, g.y - 8, g.x + 8, g.y + 8);
        over.lineBetween(g.x + 8, g.y - 8, g.x - 8, g.y + 8);
      }
      if (this.brakeFlashTimer > 0 || this.egoStatus === "PHANTOM BRAKE") {
        over.fillStyle(15680580, 0.32);
        over.fillCircle(ex, ey, 46);
        over.lineStyle(3, 15680580, 0.9);
        over.strokeCircle(ex, ey, 46);
      } else if (this.nearMissFlashTimer > 0) {
        over.fillStyle(16347926, 0.32);
        over.fillCircle(ex, ey, 54);
        over.lineStyle(3, 16347926, 0.95);
        over.strokeCircle(ex, ey, 54);
      } else if (this.egoStatus === "YIELDING") {
        over.lineStyle(2, 3718648, 0.75);
        over.strokeCircle(ex, ey, 38);
      }
    }
    drawWeather() {
      const wg = this.weatherGfx;
      wg.clear();
      if (this.scenario.id === "sunny") return;
      if (this.scenario.id === "rain") {
        wg.lineStyle(1.4, 9684477, 0.45);
        for (const p of this.weatherParticles) {
          wg.lineBetween(p.x, p.y, p.x - 4, p.y + p.size);
        }
      } else if (this.scenario.id === "fog") {
        for (const p of this.weatherParticles) {
          wg.fillStyle(13358561, p.alpha);
          wg.fillCircle(p.x, p.y, p.size);
        }
      } else if (this.scenario.id === "blizzard") {
        for (const p of this.weatherParticles) {
          wg.fillStyle(14870768, p.alpha);
          wg.fillCircle(p.x, p.y, p.size);
        }
      }
    }
  };

  // src/ui.ts
  var CockpitUI = class {
    scene;
    audio;
    // Root overlays
    titleOverlay;
    hudRoot;
    briefingModal;
    glossaryModal;
    debriefModal;
    tutorialBanner;
    alertToast;
    // HUD readouts
    weatherBadge;
    safetyVal;
    safetyFill;
    effVal;
    effFill;
    progressVal;
    egoStatusBadge;
    muteBtn;
    scenarioTabs;
    // Sliders & labels
    slCamera;
    slRadar;
    slLidar;
    slKalman;
    valCamera;
    valRadar;
    valLidar;
    valKalman;
    healthCamera;
    healthRadar;
    healthLidar;
    healthKalman;
    cardCamera;
    cardRadar;
    cardLidar;
    cardKalman;
    alertHideTimeout = null;
    wasPausedBeforeGlossary = false;
    lastScreen = "title";
    constructor(scene, audio) {
      this.scene = scene;
      this.audio = audio;
      this.titleOverlay = this.el("title-overlay");
      this.hudRoot = this.el("hud-root");
      this.briefingModal = this.el("briefing-modal");
      this.glossaryModal = this.el("glossary-modal");
      this.debriefModal = this.el("debrief-modal");
      this.tutorialBanner = this.el("tutorial-banner");
      this.alertToast = this.el("alert-toast");
      this.weatherBadge = this.el("hud-weather");
      this.safetyVal = this.el("hud-safety-val");
      this.safetyFill = this.el("hud-safety-fill");
      this.effVal = this.el("hud-eff-val");
      this.effFill = this.el("hud-eff-fill");
      this.progressVal = this.el("hud-progress-val");
      this.egoStatusBadge = this.el("hud-ego-status");
      this.muteBtn = this.el("btn-mute");
      this.scenarioTabs = this.el("scenario-tabs");
      this.slCamera = this.el("sl-camera");
      this.slRadar = this.el("sl-radar");
      this.slLidar = this.el("sl-lidar");
      this.slKalman = this.el("sl-kalman");
      this.valCamera = this.el("val-camera");
      this.valRadar = this.el("val-radar");
      this.valLidar = this.el("val-lidar");
      this.valKalman = this.el("val-kalman");
      this.healthCamera = this.el("health-camera");
      this.healthRadar = this.el("health-radar");
      this.healthLidar = this.el("health-lidar");
      this.healthKalman = this.el("health-kalman");
      this.cardCamera = this.el("card-camera");
      this.cardRadar = this.el("card-radar");
      this.cardLidar = this.el("card-lidar");
      this.cardKalman = this.el("card-kalman");
      this.buildScenarioTabs();
      this.buildGlossaryCards();
      this.bindControls();
      this.bindSceneEvents();
    }
    el(id) {
      const node = document.getElementById(id);
      if (!node) throw new Error(`Missing HUD element #${id}`);
      return node;
    }
    buildScenarioTabs() {
      this.scenarioTabs.innerHTML = "";
      for (const sc of SCENARIOS) {
        const btn = document.createElement("button");
        btn.className = "scenario-tab";
        btn.dataset.scenario = sc.id;
        btn.textContent = sc.shortTitle;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
          this.scene.loadScenario(sc.id, false);
          this.populateBriefing(sc.id);
        });
        this.scenarioTabs.appendChild(btn);
      }
    }
    buildGlossaryCards() {
      const grid = this.el("glossary-grid");
      grid.innerHTML = "";
      for (const item of GLOSSARY_TERMS) {
        const card = document.createElement("div");
        card.className = "glossary-card";
        card.dataset.termId = item.id;
        card.innerHTML = `
        <div class="glossary-head">
          <span class="glossary-dot" style="background:${item.badgeColor}"></span>
          <h3>${item.term}</h3>
        </div>
        <p class="glossary-def">${item.plainDefinition}</p>
        <p class="glossary-analogy"><strong>Real-World Analogy:</strong> ${item.analogy}</p>
        <p class="glossary-tip"><strong>Cockpit Tip:</strong> ${item.inGameTip}</p>
      `;
        grid.appendChild(card);
      }
    }
    bindControls() {
      const startBtn = this.el("btn-launch");
      const launchGame = () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.scene.loadScenario("sunny", true);
      };
      startBtn.addEventListener("click", launchGame);
      this.el("btn-briefing-start").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.scene.beginActiveScenario();
      });
      this.el("btn-skip-tutorial").addEventListener("click", () => {
        this.audio.playClick();
        this.scene.skipTutorial();
      });
      this.el("btn-tutorial-term").addEventListener("click", () => {
        this.audio.playClick();
        const snap = this.scene.getTelemetrySnapshot();
        const step = TUTORIAL_STEPS[snap.tutorialStepIndex];
        this.openGlossary(step?.conceptTermId ?? "sensor_fusion");
      });
      this.el("btn-glossary").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.openGlossary();
      });
      this.el("btn-glossary-close").addEventListener("click", () => {
        this.audio.playClick();
        this.closeGlossary();
      });
      document.querySelectorAll("[data-open-term]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
          const termId = btn.dataset.openTerm;
          this.openGlossary(termId);
        });
      });
      this.muteBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        const muted = this.audio.toggleMute();
        this.muteBtn.textContent = muted ? "AUDIO: OFF" : "AUDIO: ON";
        this.muteBtn.classList.toggle("is-muted", muted);
      });
      this.weatherBadge.style.cursor = "pointer";
      this.weatherBadge.title = "Click to switch weather scenario";
      this.weatherBadge.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        const cur = this.scene.getScenario();
        const next = SCENARIOS[(cur.index + 1) % SCENARIOS.length];
        this.scene.loadScenario(next.id, false);
        this.populateBriefing(next.id);
      });
      this.el("btn-debrief-replay").addEventListener("click", () => {
        this.audio.playClick();
        const sc = this.scene.getScenario();
        this.scene.loadScenario(sc.id, true);
      });
      this.el("btn-debrief-next").addEventListener("click", () => {
        this.audio.playClick();
        const cur = this.scene.getScenario();
        const next = SCENARIOS[(cur.index + 1) % SCENARIOS.length];
        this.scene.loadScenario(next.id, false);
        this.populateBriefing(next.id);
      });
      const bindSlider = (input, key) => {
        input.addEventListener("input", () => {
          this.audio.unlockAndStartBgm();
          this.audio.playTick();
          this.scene.setWeights({ [key]: Number(input.value) });
        });
      };
      bindSlider(this.slCamera, "camera");
      bindSlider(this.slRadar, "radar");
      bindSlider(this.slLidar, "lidar");
      bindSlider(this.slKalman, "kalman");
      window.addEventListener("keydown", (e) => {
        if (e.code === "Escape" && !this.glossaryModal.classList.contains("hidden")) {
          this.closeGlossary();
          return;
        }
        if (e.code === "KeyG" && this.scene.getScreen() === "playing") {
          if (this.glossaryModal.classList.contains("hidden")) {
            this.openGlossary();
          } else {
            this.closeGlossary();
          }
        }
        if (e.code === "KeyM") {
          this.muteBtn.click();
        }
        if ((e.code === "Space" || e.code === "Enter") && this.scene.getScreen() === "title") {
          e.preventDefault();
          launchGame();
        }
      });
    }
    bindSceneEvents() {
      this.scene.eventsBus.on("telemetry", (snap) => {
        this.renderTelemetry(snap);
      });
      this.scene.eventsBus.on("alert", (alert) => {
        this.showAlert(alert);
      });
      this.scene.eventsBus.on("phantom_brake", () => {
        this.audio.playPhantomBrake();
      });
      this.scene.eventsBus.on("near_miss", () => {
        this.audio.playNearMiss();
      });
      this.scene.eventsBus.on("lock", () => {
        this.audio.playLockOn();
      });
      this.scene.eventsBus.on("tutorial_step", (step) => {
        this.audio.playStepComplete();
        this.showAlert({
          kind: "lock",
          title: "CALIBRATION STEP COMPLETE",
          detail: step.successText
        });
      });
      this.scene.eventsBus.on("scenario_complete", (snap) => {
        this.audio.playLevelComplete();
        this.populateDebrief(snap);
      });
    }
    openGlossary(focusTermId) {
      this.wasPausedBeforeGlossary = this.scene.getScreen() === "playing";
      if (this.wasPausedBeforeGlossary) {
        this.scene.setPaused(true);
      }
      this.glossaryModal.classList.remove("hidden");
      document.querySelectorAll(".glossary-card").forEach((card) => {
        const match = focusTermId && card.dataset.termId === focusTermId;
        card.classList.toggle("is-highlighted", Boolean(match));
        if (match) {
          card.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    }
    closeGlossary() {
      this.glossaryModal.classList.add("hidden");
      if (this.wasPausedBeforeGlossary) {
        this.scene.setPaused(false);
      }
    }
    populateBriefing(id) {
      const sc = SCENARIO_BY_ID[id];
      this.el("briefing-tag").textContent = `SCENARIO ${sc.index + 1} OF ${SCENARIOS.length} \u2022 ${sc.weatherLabel}`;
      this.el("briefing-title").textContent = sc.briefingHeadline;
      this.el("briefing-body").textContent = sc.briefingBody;
      this.el("briefing-realworld").textContent = sc.realWorldNote;
      this.el("briefing-hint").textContent = sc.recommendedHint;
    }
    populateDebrief(snap) {
      const sc = SCENARIO_BY_ID[snap.scenarioId];
      const combined = Math.round((snap.safetyScore + snap.efficiencyScore) * 0.5);
      const stars = combined >= 88 ? "\u2605\u2605\u2605" : combined >= 72 ? "\u2605\u2605\u2606" : "\u2605\u2606\u2606";
      this.el("debrief-title").textContent = `${sc.title} Complete!`;
      this.el("debrief-stars").textContent = stars;
      this.el("debrief-safety").textContent = `${snap.safetyScore}%`;
      this.el("debrief-efficiency").textContent = `${snap.efficiencyScore}%`;
      this.el("debrief-phantom").textContent = `${snap.phantomBrakes}`;
      this.el("debrief-nearmiss").textContent = `${snap.nearMisses}`;
      this.el("debrief-takeaway").textContent = sc.takeaway;
      const nextBtn = this.el("btn-debrief-next");
      const isLast = sc.index === SCENARIOS.length - 1;
      nextBtn.textContent = isLast ? "PLAY AGAIN (SUNNY)" : `NEXT: ${SCENARIOS[sc.index + 1].shortTitle.toUpperCase()}`;
    }
    showAlert(alert) {
      this.alertToast.className = `alert-toast alert-${alert.kind}`;
      this.el("alert-title").textContent = alert.title;
      this.el("alert-detail").textContent = alert.detail;
      this.alertToast.classList.remove("hidden");
      if (this.alertHideTimeout !== null) {
        window.clearTimeout(this.alertHideTimeout);
      }
      this.alertHideTimeout = window.setTimeout(() => {
        this.alertToast.classList.add("hidden");
      }, 3200);
    }
    renderTelemetry(snap) {
      const isTitle = snap.screen === "title";
      const isBriefing = snap.screen === "briefing";
      const isDebrief = snap.screen === "debrief";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.hudRoot.classList.toggle("hidden", isTitle);
      this.briefingModal.classList.toggle("hidden", !isBriefing);
      this.debriefModal.classList.toggle("hidden", !isDebrief);
      if (isBriefing && this.lastScreen !== "briefing") {
        this.populateBriefing(snap.scenarioId);
      }
      this.lastScreen = snap.screen;
      const sc = SCENARIO_BY_ID[snap.scenarioId];
      this.scenarioTabs.querySelectorAll(".scenario-tab").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.scenario === snap.scenarioId);
      });
      this.weatherBadge.textContent = sc.weatherLabel;
      this.weatherBadge.dataset.weather = snap.scenarioId;
      this.safetyVal.textContent = `${snap.safetyScore}%`;
      this.safetyFill.style.width = `${snap.safetyScore}%`;
      this.safetyFill.style.background = snap.safetyScore >= 75 ? "#34d399" : snap.safetyScore >= 50 ? "#fbbf24" : "#f87171";
      this.effVal.textContent = `${snap.efficiencyScore}%`;
      this.effFill.style.width = `${snap.efficiencyScore}%`;
      this.effFill.style.background = snap.efficiencyScore >= 75 ? "#38bdf8" : snap.efficiencyScore >= 50 ? "#fbbf24" : "#f87171";
      const rem = Math.max(0, Math.ceil(snap.durationSec - snap.elapsedSec));
      this.progressVal.textContent = sc.isTutorial && !snap.tutorialComplete ? "TUTORIAL" : `${rem}s LEFT`;
      this.egoStatusBadge.textContent = `${snap.egoStatus} \u2022 ${snap.egoSpeedKmh} km/h`;
      this.egoStatusBadge.dataset.status = snap.egoStatus.toLowerCase().replace(/\s+/g, "-");
      if (Number(this.slCamera.value) !== Math.round(snap.weights.camera)) {
        this.slCamera.value = String(Math.round(snap.weights.camera));
      }
      if (Number(this.slRadar.value) !== Math.round(snap.weights.radar)) {
        this.slRadar.value = String(Math.round(snap.weights.radar));
      }
      if (Number(this.slLidar.value) !== Math.round(snap.weights.lidar)) {
        this.slLidar.value = String(Math.round(snap.weights.lidar));
      }
      if (Number(this.slKalman.value) !== Math.round(snap.weights.kalman)) {
        this.slKalman.value = String(Math.round(snap.weights.kalman));
      }
      this.valCamera.textContent = `${Math.round(snap.weights.camera)}%`;
      this.valRadar.textContent = `${Math.round(snap.weights.radar)}%`;
      this.valLidar.textContent = `${Math.round(snap.weights.lidar)}%`;
      this.valKalman.textContent = `${Math.round(snap.weights.kalman)}%`;
      this.setHealthBadge(this.healthCamera, sc.sensors.camera.statusLabel, sc.sensors.camera.health);
      this.setHealthBadge(this.healthRadar, sc.sensors.radar.statusLabel, sc.sensors.radar.health);
      this.setHealthBadge(this.healthLidar, sc.sensors.lidar.statusLabel, sc.sensors.lidar.health);
      const uncHealth = snap.avgUncertaintyPx <= 26 ? "good" : snap.avgUncertaintyPx <= 44 ? "warn" : "bad";
      const uncLabel = snap.avgUncertaintyPx <= 26 ? `TIGHT \xB1${snap.avgUncertaintyPx}px` : snap.avgUncertaintyPx <= 44 ? `DRIFT \xB1${snap.avgUncertaintyPx}px` : `NOISY \xB1${snap.avgUncertaintyPx}px`;
      this.setHealthBadge(this.healthKalman, uncLabel, uncHealth);
      const showTutorial = snap.screen === "playing" && sc.isTutorial && !snap.tutorialComplete;
      this.tutorialBanner.classList.toggle("hidden", !showTutorial);
      this.cardCamera.classList.remove("is-tutorial-focus");
      this.cardRadar.classList.remove("is-tutorial-focus");
      this.cardLidar.classList.remove("is-tutorial-focus");
      this.cardKalman.classList.remove("is-tutorial-focus");
      if (showTutorial) {
        const step = TUTORIAL_STEPS[snap.tutorialStepIndex];
        if (step) {
          this.el("tutorial-step-title").textContent = step.title;
          this.el("tutorial-step-body").textContent = step.instruction;
          const focusCard = step.highlightSlider === "camera" ? this.cardCamera : step.highlightSlider === "radar" ? this.cardRadar : step.highlightSlider === "lidar" ? this.cardLidar : this.cardKalman;
          focusCard.classList.add("is-tutorial-focus");
        }
      }
    }
    setHealthBadge(el, text, health) {
      el.textContent = text;
      el.dataset.health = health;
    }
  };

  // src/main.ts
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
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
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const audio = new CockpitAudio();
    void audio.preload();
    const scene = new CockpitScene();
    const ui = new CockpitUI(scene, audio);
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#090f1c",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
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
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    window.game = {
      get state() {
        const snap = scene.getTelemetrySnapshot();
        const normalizedScreen = snap.screen === "title" ? "title" : snap.screen === "debrief" ? "gameover" : "playing";
        return {
          screen: normalizedScreen,
          rawScreen: snap.screen,
          score: Math.round((snap.safetyScore + snap.efficiencyScore) * 0.5),
          safetyScore: snap.safetyScore,
          efficiencyScore: snap.efficiencyScore,
          scenario: snap.scenarioId,
          tutorialStep: snap.tutorialStepIndex,
          phantomBrakes: snap.phantomBrakes,
          nearMisses: snap.nearMisses,
          lives: Math.max(0, 3 - snap.nearMisses),
          player: {
            x: 48,
            y: 0,
            speedKmh: snap.egoSpeedKmh,
            status: snap.egoStatus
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
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      startScenario(id = "sunny") {
        scene.loadScenario(id, true);
      },
      setWeights(partial) {
        scene.setWeights(partial);
      }
    };
    void ui;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVdHTlNsei9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvQ29ja3BpdFNjZW5lLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2RhdGEudHMiLCAiLi4vc3JjL2thbG1hbi50cyIsICIuLi9zcmMvdWkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IENvY2twaXRBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ29ja3BpdFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQ29ja3BpdFNjZW5lJztcbmltcG9ydCB7IENvY2twaXRVSSB9IGZyb20gJy4vdWknO1xuaW1wb3J0IHsgU2Vuc29yV2VpZ2h0cywgV2VhdGhlclR5cGUgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgYW55KT8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKTtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKTtcbiAgaWYgKCFzdWJtaXR0ZXIgfHwgIXRleHR1cmVyIHx8IHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQpIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uICh0aGlzOiBhbnksIGN0eDogYW55LCBnbzogYW55LCBlbDogYW55KSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmLnUwID09PSAwICYmXG4gICAgICBmLnYwID09PSAxICYmXG4gICAgICBmLnUxID09PSAxICYmXG4gICAgICBmLnYxID09PSAwO1xuICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgaWYgKGh3UmVwZWF0KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gRW5zdXJlIG9mZmxpbmUgQGZvbnQtZmFjZSBmb250cyBhcmUgcmVhZHkgYmVmb3JlIFBoYXNlciByZW5kZXJzIHRleHRcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBDb2NrcGl0QXVkaW8oKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3Qgc2NlbmUgPSBuZXcgQ29ja3BpdFNjZW5lKCk7XG4gIGNvbnN0IHVpID0gbmV3IENvY2twaXRVSShzY2VuZSwgYXVkaW8pO1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA5MGYxYycsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0LFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH07XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmV2ZW50cy5vbmNlKCdyZWFkeScsICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBhdXRvbWF0ZWQgcGxheXRlc3RzICYgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICBjb25zdCBzbmFwID0gc2NlbmUuZ2V0VGVsZW1ldHJ5U25hcHNob3QoKTtcbiAgICAgIGNvbnN0IG5vcm1hbGl6ZWRTY3JlZW4gPVxuICAgICAgICBzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJyA/ICd0aXRsZScgOiBzbmFwLnNjcmVlbiA9PT0gJ2RlYnJpZWYnID8gJ2dhbWVvdmVyJyA6ICdwbGF5aW5nJztcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNjcmVlbjogbm9ybWFsaXplZFNjcmVlbixcbiAgICAgICAgcmF3U2NyZWVuOiBzbmFwLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IE1hdGgucm91bmQoKHNuYXAuc2FmZXR5U2NvcmUgKyBzbmFwLmVmZmljaWVuY3lTY29yZSkgKiAwLjUpLFxuICAgICAgICBzYWZldHlTY29yZTogc25hcC5zYWZldHlTY29yZSxcbiAgICAgICAgZWZmaWNpZW5jeVNjb3JlOiBzbmFwLmVmZmljaWVuY3lTY29yZSxcbiAgICAgICAgc2NlbmFyaW86IHNuYXAuc2NlbmFyaW9JZCxcbiAgICAgICAgdHV0b3JpYWxTdGVwOiBzbmFwLnR1dG9yaWFsU3RlcEluZGV4LFxuICAgICAgICBwaGFudG9tQnJha2VzOiBzbmFwLnBoYW50b21CcmFrZXMsXG4gICAgICAgIG5lYXJNaXNzZXM6IHNuYXAubmVhck1pc3NlcyxcbiAgICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIDMgLSBzbmFwLm5lYXJNaXNzZXMpLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICB4OiA0OCxcbiAgICAgICAgICB5OiAwLFxuICAgICAgICAgIHNwZWVkS21oOiBzbmFwLmVnb1NwZWVkS21oLFxuICAgICAgICAgIHN0YXR1czogc25hcC5lZ29TdGF0dXMsXG4gICAgICAgIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBzdGFydFNjZW5hcmlvKGlkOiBXZWF0aGVyVHlwZSA9ICdzdW5ueScpIHtcbiAgICAgIHNjZW5lLmxvYWRTY2VuYXJpbyhpZCwgdHJ1ZSk7XG4gICAgfSxcbiAgICBzZXRXZWlnaHRzKHBhcnRpYWw6IFBhcnRpYWw8U2Vuc29yV2VpZ2h0cz4pIHtcbiAgICAgIHNjZW5lLnNldFdlaWdodHMocGFydGlhbCk7XG4gICAgfSxcbiAgfTtcblxuICAvLyBQcmV2ZW50IHVudXNlZCB3YXJuaW5nIG9uIHVpIHJlZmVyZW5jZVxuICB2b2lkIHVpO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBDb2NrcGl0QXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zMixcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnc2Vuc29yX2Z1c2lvbl9jb2NrcGl0X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2NvY2twaXQubXAzJyxcbiAgICAgIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3NsaWRlcl90aWNrLndhdicsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfdWlfY2xpY2sud2F2JyxcbiAgICAgIGxvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2xvY2tfb24ud2F2JyxcbiAgICAgIHBoYW50b206ICdhc3NldHMvYXVkaW8vc2Z4X3BoYW50b21fYnJha2Uud2F2JyxcbiAgICAgIG5lYXJtaXNzOiAnYXNzZXRzL2F1ZGlvL3NmeF9uZWFyX21pc3Mud2F2JyxcbiAgICAgIHN0ZXA6ICdhc3NldHMvYXVkaW8vc2Z4X3N0ZXBfY29tcGxldGUud2F2JyxcbiAgICAgIGNvbXBsZXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9sZXZlbF9jb21wbGV0ZS53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5VGljaygpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCd0aWNrJywgeyB2b2x1bWU6IDAuMzUsIGppdHRlcjogMC4wOCwgbWluR2FwTXM6IDU1IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMDQsIG1pbkdhcE1zOiA1MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5TG9ja09uKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2xvY2snLCB7IHZvbHVtZTogMC40OCwgaml0dGVyOiAwLjAzLCBtaW5HYXBNczogNDAwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlQaGFudG9tQnJha2UoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgncGhhbnRvbScsIHsgdm9sdW1lOiAwLjY1LCBtaW5HYXBNczogOTAwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlOZWFyTWlzcygpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCduZWFybWlzcycsIHsgdm9sdW1lOiAwLjcyLCBtaW5HYXBNczogOTAwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlTdGVwQ29tcGxldGUoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnc3RlcCcsIHsgdm9sdW1lOiAwLjY1LCBtaW5HYXBNczogMjUwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlMZXZlbENvbXBsZXRlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2NvbXBsZXRlJywgeyB2b2x1bWU6IDAuNzIsIG1pbkdhcE1zOiA1MDAgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IFNDRU5BUklPX0JZX0lELCBTQ0VOQVJJT1MsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi4vZGF0YSc7XG5pbXBvcnQgeyBLYWxtYW5UcmFjazJEIH0gZnJvbSAnLi4va2FsbWFuJztcbmltcG9ydCB7XG4gIEFjdG9yS2luZCxcbiAgQWxlcnRFdmVudCxcbiAgR2FtZVNjcmVlbixcbiAgU2NlbmFyaW9Db25maWcsXG4gIFNlbnNvcldlaWdodHMsXG4gIFRlbGVtZXRyeVNuYXBzaG90LFxuICBXZWF0aGVyVHlwZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU2ltQWN0b3Ige1xuICBpZDogbnVtYmVyO1xuICBraW5kOiBBY3RvcktpbmQ7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAga2FsbWFuOiBLYWxtYW5UcmFjazJEO1xuICAvKiogTGF0ZXN0IG5vaXN5IHNlbnNvciBtZWFzdXJlbWVudHMgZm9yIHZpc3VhbGl6YXRpb24gKi9cbiAgY2FtQm94WDogbnVtYmVyO1xuICBjYW1Cb3hZOiBudW1iZXI7XG4gIGNhbUNvbmY6IG51bWJlcjtcbiAgcmFkYXJYOiBudW1iZXI7XG4gIHJhZGFyWTogbnVtYmVyO1xuICBsaWRhclBvaW50czogQXJyYXk8eyBkeDogbnVtYmVyOyBkeTogbnVtYmVyIH0+O1xuICB0cmFja2VkQ2xlYW5seTogYm9vbGVhbjtcbiAgbmVhck1pc3NUcmlnZ2VyZWQ6IGJvb2xlYW47XG4gIGNsZWFuUmV3YXJkZWQ6IGJvb2xlYW47XG4gIHdvYmJsZVBoYXNlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBHaG9zdE9ic3RhY2xlIHtcbiAgaWQ6IG51bWJlcjtcbiAgc291cmNlOiAnY2FtZXJhJyB8ICdsaWRhcicgfCAna2FsbWFuJztcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHR0bDogbnVtYmVyO1xuICBtYXhUdGw6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIHRyaWdnZXJlZEJyYWtlOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgV2VhdGhlclBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIENvY2twaXRTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHB1YmxpYyBldmVudHNCdXMgPSBuZXcgRXZlbnRFbWl0dGVyKCk7XG5cbiAgLy8gR2FtZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2NlbmFyaW86IFNjZW5hcmlvQ29uZmlnID0gU0NFTkFSSU9TWzBdO1xuICBwcml2YXRlIHdlaWdodHM6IFNlbnNvcldlaWdodHMgPSB7IC4uLlNDRU5BUklPU1swXS5pbml0aWFsV2VpZ2h0cyB9O1xuICBwcml2YXRlIGVsYXBzZWRTZWMgPSAwO1xuICBwcml2YXRlIHNhZmV0eVNjb3JlID0gMTAwO1xuICBwcml2YXRlIGVmZmljaWVuY3lTY29yZSA9IDEwMDtcbiAgcHJpdmF0ZSBwaGFudG9tQnJha2VzID0gMDtcbiAgcHJpdmF0ZSBuZWFyTWlzc2VzID0gMDtcbiAgcHJpdmF0ZSBjbGVhblRyYWNrcyA9IDA7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwSW5kZXggPSAwO1xuICBwcml2YXRlIHR1dG9yaWFsQ29tcGxldGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaW1QYXVzZWQgPSBmYWxzZTtcblxuICAvLyBFZ28gdmVoaWNsZSBzdGF0ZVxuICBwcml2YXRlIGVnb1ggPSA0ODtcbiAgcHJpdmF0ZSBlZ29ZID0gMjMwO1xuICBwcml2YXRlIGVnb1NwZWVkID0gOTI7IC8vIHB4L3MgKH4zNCBrbS9oKVxuICBwcml2YXRlIGVnb1RhcmdldFNwZWVkID0gOTI7XG4gIHByaXZhdGUgZWdvU3RhdHVzOiBUZWxlbWV0cnlTbmFwc2hvdFsnZWdvU3RhdHVzJ10gPSAnQ1JVSVNJTkcnO1xuICBwcml2YXRlIGJyYWtlRmxhc2hUaW1lciA9IDA7XG4gIHByaXZhdGUgbmVhck1pc3NGbGFzaFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBwaGFudG9tSG9sZFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBhbGVydENvb2xkb3duID0gMDtcblxuICAvLyBUcmFmZmljIGxpZ2h0IHN0YXRlXG4gIHByaXZhdGUgbGlnaHRUaW1lciA9IDA7XG4gIHByaXZhdGUgdHJhZmZpY0xpZ2h0OiAnR1JFRU4nIHwgJ1lFTExPVycgfCAnUkVEJyA9ICdHUkVFTic7XG5cbiAgLy8gU3dlZXAgJiBhbmltYXRpb24gdGltZXJzXG4gIHByaXZhdGUgcmFkYXJBbmdsZSA9IDA7XG4gIHByaXZhdGUgbGlkYXJQdWxzZSA9IDA7XG4gIHByaXZhdGUgc3Bhd25UaW1lciA9IDA7XG4gIHByaXZhdGUgZ2hvc3RUaW1lciA9IDA7XG4gIHByaXZhdGUgdGVsZW1ldHJ5VGltZXIgPSAwO1xuICBwcml2YXRlIG5leHRBY3RvcklkID0gMTtcbiAgcHJpdmF0ZSBuZXh0R2hvc3RJZCA9IDE7XG5cbiAgLy8gRW50aXRpZXNcbiAgcHJpdmF0ZSBhY3RvcnM6IFNpbUFjdG9yW10gPSBbXTtcbiAgcHJpdmF0ZSBnaG9zdHM6IEdob3N0T2JzdGFjbGVbXSA9IFtdO1xuICBwcml2YXRlIHdlYXRoZXJQYXJ0aWNsZXM6IFdlYXRoZXJQYXJ0aWNsZVtdID0gW107XG5cbiAgLy8gRGlzcGxheSBvYmplY3RzXG4gIHByaXZhdGUgYXNwaGFsdFRpbGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSByb2FkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHNlbnNvclVuZGVyR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHNlbnNvck92ZXJHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgd2VhdGhlckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBlZ29TcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc2lnbmFsVGFnITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gQm91bmQgcmVzaXplIGhhbmRsZXIgZm9yIGNsZWFuIHRlYXJkb3duXG4gIHByaXZhdGUgYm91bmRPblJlc2l6ZT86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICAvLyBXb3JsZCBjb25zdGFudHNcbiAgcHJpdmF0ZSByZWFkb25seSBXT1JMRF9IQUxGID0gNDQwO1xuICBwcml2YXRlIHJlYWRvbmx5IFJPQURfSEFMRiA9IDExMjtcbiAgcHJpdmF0ZSByZWFkb25seSBDUk9TU1dBTEtfRElTVCA9IDEzNDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0NvY2twaXRTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2FzcGhhbHQnLCAnYXNzZXRzL2JhY2tncm91bmRzL2FzcGhhbHRfdGlsZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Vnb19jYXInLCAnYXNzZXRzL3Nwcml0ZXMvZWdvX2Nhci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3RyYWZmaWNfY2FyJywgJ2Fzc2V0cy9zcHJpdGVzL3RyYWZmaWNfY2FyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY3ljbGlzdCcsICdhc3NldHMvc3ByaXRlcy9jeWNsaXN0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncGVkZXN0cmlhbicsICdhc3NldHMvc3ByaXRlcy9wZWRlc3RyaWFuLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItcnVuIGNvbGxlY3Rpb25zIHNhZmVseSBvbiByZXN0YXJ0XG4gICAgdGhpcy5hY3RvcnMgPSBbXTtcbiAgICB0aGlzLmdob3N0cyA9IFtdO1xuICAgIHRoaXMud2VhdGhlclBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMubmV4dEFjdG9ySWQgPSAxO1xuICAgIHRoaXMubmV4dEdob3N0SWQgPSAxO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBzZWFtbGVzcyBhc3BoYWx0IHRpbGVcbiAgICB0aGlzLmFzcGhhbHRUaWxlID0gdGhpcy5hZGRcbiAgICAgIC50aWxlU3ByaXRlKDAsIDAsIDE0MDAsIDE0MDAsICdhc3BoYWx0JylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0VGludCgweDQ3NTU2OSlcbiAgICAgIC5zZXREZXB0aCgwKTtcblxuICAgIC8vIDIuIFN0YXRpYyArIGR5bmFtaWMgcm9hZCBtYXJraW5ncyBsYXllclxuICAgIHRoaXMucm9hZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyAzLiBTZW5zb3IgdW5kZXItbGF5ZXIgKGNvbmVzLCByYWRhciBzd2VlcCwgTGlEQVIgcmluZ3MpXG4gICAgdGhpcy5zZW5zb3JVbmRlckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG5cbiAgICAvLyA0LiBFZ28gYXV0b25vbW91cyB2ZWhpY2xlIHNwcml0ZVxuICAgIHRoaXMuZWdvU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSh0aGlzLmVnb1gsIHRoaXMuZWdvWSwgJ2Vnb19jYXInKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXRTY2FsZSgwLjM4KVxuICAgICAgLnNldERlcHRoKDEwKTtcblxuICAgIC8vIDUuIFNlbnNvciBvdmVyLWxheWVyIChib3VuZGluZyBib3hlcywgTGlEQVIgcG9pbnQgY2xvdWRzLCBSYWRhciB2ZWN0b3JzLCBLYWxtYW4gZWxsaXBzZXMpXG4gICAgdGhpcy5zZW5zb3JPdmVyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNik7XG5cbiAgICAvLyA2LiBDYW1lcmEtcmVjb2duaXplZCB0cmFmZmljIHNpZ25hbCB0YWdcbiAgICB0aGlzLnNpZ25hbFRhZyA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgxMjIsIC0xMzgsICdTSUc6IEdSRUVOJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMTUsIDIzLCA0MiwgMC44NSknLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDUsIHk6IDIgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMCk7XG5cbiAgICAvLyA3LiBXZWF0aGVyIHBhcnRpY2xlcyBsYXllclxuICAgIHRoaXMud2VhdGhlckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjUpO1xuXG4gICAgLy8gSW5pdGlhbGl6ZSBhbWJpZW50IGRlbW8gYWN0b3JzIGZvciBsaXZlIHRpdGxlIGJhY2tkcm9wXG4gICAgdGhpcy5pbml0V2VhdGhlclBhcnRpY2xlcygpO1xuICAgIHRoaXMuc3Bhd25Jbml0aWFsQWN0b3JzKCk7XG5cbiAgICAvLyBDYW1lcmEgc2V0dXAgJiByZXNwb25zaXZlIHJlc2l6ZVxuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNldEJhY2tncm91bmRDb2xvcignIzA5MGYxYycpO1xuICAgIHRoaXMudXBkYXRlQ2FtZXJhTGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIHRoaXMuYm91bmRPblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy51cGRhdGVDYW1lcmFMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmJvdW5kT25SZXNpemUpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYm91bmRPblJlc2l6ZSkge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5ib3VuZE9uUmVzaXplKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuZHJhd0ludGVyc2VjdGlvbigpO1xuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDYW1lcmFMYXlvdXQodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjYW0gPSB0aGlzLmNhbWVyYXMubWFpbjtcbiAgICBpZiAoIWNhbSkgcmV0dXJuO1xuICAgIGNhbS5zZXRWaWV3cG9ydCgwLCAwLCB3LCBoKTtcblxuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoID4gdztcbiAgICAvLyBSZXNlcnZlIHNwYWNlIGZvciB0b3AgSFVEIGJhciBhbmQgYm90dG9tIGNvY2twaXQgY29udHJvbCBkZWNrXG4gICAgY29uc3QgdG9wUmVzZXJ2ZSA9IGlzUG9ydHJhaXQgPyA5MiA6IDY2O1xuICAgIGNvbnN0IGJvdHRvbVJlc2VydmUgPSBpc1BvcnRyYWl0ID8gMjQ4IDogMTU4O1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDIyMCwgaCAtIHRvcFJlc2VydmUgLSBib3R0b21SZXNlcnZlKTtcbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgyNDAsIHcgLSAyNCk7XG5cbiAgICAvLyBXb3JsZCBpbnRlcnNlY3Rpb24gc3BhbnMgfjY2MHg2NjAgY29tZm9ydGFibHlcbiAgICBjb25zdCB6b29tID0gTWF0aC5taW4oYXZhaWxXIC8gNjgwLCBhdmFpbEggLyA2NTAsIDEuMzgpO1xuICAgIGNhbS5zZXRab29tKE1hdGgubWF4KDAuNDIsIHpvb20pKTtcblxuICAgIC8vIFNoaWZ0IGNhbWVyYSBjZW50ZXIgc2xpZ2h0bHkgZG93biBpbiB3b3JsZCBZIHNvIGludGVyc2VjdGlvbiBzaXRzIGNlbnRlcmVkIGJldHdlZW4gdG9wICYgYm90dG9tIEhVRFxuICAgIGNvbnN0IHZlcnRpY2FsT2Zmc2V0U2NyZWVuID0gKGJvdHRvbVJlc2VydmUgLSB0b3BSZXNlcnZlKSAqIDAuNTtcbiAgICBjb25zdCB3b3JsZE9mZnNldFkgPSB2ZXJ0aWNhbE9mZnNldFNjcmVlbiAvIE1hdGgubWF4KDAuNDIsIHpvb20pO1xuICAgIGNhbS5jZW50ZXJPbigwLCB3b3JsZE9mZnNldFkpO1xuICB9XG5cbiAgcHVibGljIHNldFNjcmVlbihzY3JlZW46IEdhbWVTY3JlZW4pOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9IHNjcmVlbjtcbiAgICB0aGlzLmVtaXRUZWxlbWV0cnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTY3JlZW4oKTogR2FtZVNjcmVlbiB7XG4gICAgcmV0dXJuIHRoaXMuc2NyZWVuO1xuICB9XG5cbiAgcHVibGljIGdldFNjZW5hcmlvKCk6IFNjZW5hcmlvQ29uZmlnIHtcbiAgICByZXR1cm4gdGhpcy5zY2VuYXJpbztcbiAgfVxuXG4gIHB1YmxpYyBnZXRXZWlnaHRzKCk6IFNlbnNvcldlaWdodHMge1xuICAgIHJldHVybiB7IC4uLnRoaXMud2VpZ2h0cyB9O1xuICB9XG5cbiAgcHVibGljIHNldFdlaWdodHMocGFydGlhbDogUGFydGlhbDxTZW5zb3JXZWlnaHRzPik6IHZvaWQge1xuICAgIHRoaXMud2VpZ2h0cyA9IHtcbiAgICAgIGNhbWVyYTogUGhhc2VyLk1hdGguQ2xhbXAocGFydGlhbC5jYW1lcmEgPz8gdGhpcy53ZWlnaHRzLmNhbWVyYSwgMCwgMTAwKSxcbiAgICAgIHJhZGFyOiBQaGFzZXIuTWF0aC5DbGFtcChwYXJ0aWFsLnJhZGFyID8/IHRoaXMud2VpZ2h0cy5yYWRhciwgMCwgMTAwKSxcbiAgICAgIGxpZGFyOiBQaGFzZXIuTWF0aC5DbGFtcChwYXJ0aWFsLmxpZGFyID8/IHRoaXMud2VpZ2h0cy5saWRhciwgMCwgMTAwKSxcbiAgICAgIGthbG1hbjogUGhhc2VyLk1hdGguQ2xhbXAocGFydGlhbC5rYWxtYW4gPz8gdGhpcy53ZWlnaHRzLmthbG1hbiwgMCwgMTAwKSxcbiAgICB9O1xuICAgIHRoaXMuY2hlY2tUdXRvcmlhbFByb2dyZXNzKCk7XG4gICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHBhdXNlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2ltUGF1c2VkID0gcGF1c2VkO1xuICB9XG5cbiAgcHVibGljIGxvYWRTY2VuYXJpbyhpZDogV2VhdGhlclR5cGUsIGdvU3RyYWlnaHRUb1BsYXlpbmcgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmFyaW8gPSBTQ0VOQVJJT19CWV9JRFtpZF0gPz8gU0NFTkFSSU9TWzBdO1xuICAgIHRoaXMud2VpZ2h0cyA9IHsgLi4udGhpcy5zY2VuYXJpby5pbml0aWFsV2VpZ2h0cyB9O1xuICAgIHRoaXMuZWxhcHNlZFNlYyA9IDA7XG4gICAgdGhpcy5zYWZldHlTY29yZSA9IDEwMDtcbiAgICB0aGlzLmVmZmljaWVuY3lTY29yZSA9IDEwMDtcbiAgICB0aGlzLnBoYW50b21CcmFrZXMgPSAwO1xuICAgIHRoaXMubmVhck1pc3NlcyA9IDA7XG4gICAgdGhpcy5jbGVhblRyYWNrcyA9IDA7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDA7XG4gICAgdGhpcy50dXRvcmlhbENvbXBsZXRlID0gIXRoaXMuc2NlbmFyaW8uaXNUdXRvcmlhbDtcbiAgICB0aGlzLmVnb1ggPSA0ODtcbiAgICB0aGlzLmVnb1kgPSAyNDA7XG4gICAgdGhpcy5lZ29TcGVlZCA9IDkyO1xuICAgIHRoaXMuZWdvU3RhdHVzID0gJ0NSVUlTSU5HJztcbiAgICB0aGlzLmJyYWtlRmxhc2hUaW1lciA9IDA7XG4gICAgdGhpcy5uZWFyTWlzc0ZsYXNoVGltZXIgPSAwO1xuICAgIHRoaXMucGhhbnRvbUhvbGRUaW1lciA9IDA7XG4gICAgdGhpcy5hbGVydENvb2xkb3duID0gMDtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAwLjg7XG4gICAgdGhpcy5naG9zdFRpbWVyID0gMS44O1xuXG4gICAgdGhpcy5jbGVhckFjdG9ycygpO1xuICAgIHRoaXMuZ2hvc3RzID0gW107XG4gICAgdGhpcy5pbml0V2VhdGhlclBhcnRpY2xlcygpO1xuICAgIHRoaXMuc3Bhd25Jbml0aWFsQWN0b3JzKCk7XG5cbiAgICB0aGlzLnNjcmVlbiA9IGdvU3RyYWlnaHRUb1BsYXlpbmcgPyAncGxheWluZycgOiAnYnJpZWZpbmcnO1xuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHVibGljIGJlZ2luQWN0aXZlU2NlbmFyaW8oKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zaW1QYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmVtaXRUZWxlbWV0cnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBza2lwVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnR1dG9yaWFsQ29tcGxldGUpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxDb21wbGV0ZSA9IHRydWU7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoO1xuICAgICAgdGhpcy53ZWlnaHRzID0geyBjYW1lcmE6IDgwLCByYWRhcjogODAsIGxpZGFyOiA4MCwga2FsbWFuOiA1OCB9O1xuICAgICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldFRlbGVtZXRyeVNuYXBzaG90KCk6IFRlbGVtZXRyeVNuYXBzaG90IHtcbiAgICBsZXQgYXZnVW5jID0gMTg7XG4gICAgaWYgKHRoaXMuYWN0b3JzLmxlbmd0aCA+IDApIHtcbiAgICAgIGxldCBzdW0gPSAwO1xuICAgICAgZm9yIChjb25zdCBhIG9mIHRoaXMuYWN0b3JzKSBzdW0gKz0gYS5rYWxtYW4udW5jZXJ0YWludHlQeDtcbiAgICAgIGF2Z1VuYyA9IHN1bSAvIHRoaXMuYWN0b3JzLmxlbmd0aDtcbiAgICB9XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjZW5hcmlvSWQ6IHRoaXMuc2NlbmFyaW8uaWQsXG4gICAgICBzY2VuYXJpb0luZGV4OiB0aGlzLnNjZW5hcmlvLmluZGV4LFxuICAgICAgZWxhcHNlZFNlYzogdGhpcy5lbGFwc2VkU2VjLFxuICAgICAgZHVyYXRpb25TZWM6IHRoaXMuc2NlbmFyaW8uZHVyYXRpb25TZWMsXG4gICAgICBzYWZldHlTY29yZTogTWF0aC5yb3VuZCh0aGlzLnNhZmV0eVNjb3JlKSxcbiAgICAgIGVmZmljaWVuY3lTY29yZTogTWF0aC5yb3VuZCh0aGlzLmVmZmljaWVuY3lTY29yZSksXG4gICAgICBhdmdVbmNlcnRhaW50eVB4OiBNYXRoLnJvdW5kKGF2Z1VuYyksXG4gICAgICBwaGFudG9tQnJha2VzOiB0aGlzLnBoYW50b21CcmFrZXMsXG4gICAgICBuZWFyTWlzc2VzOiB0aGlzLm5lYXJNaXNzZXMsXG4gICAgICBjbGVhblRyYWNrczogdGhpcy5jbGVhblRyYWNrcyxcbiAgICAgIGVnb1NwZWVkS21oOiBNYXRoLnJvdW5kKHRoaXMuZWdvU3BlZWQgKiAwLjM2KSxcbiAgICAgIGVnb1N0YXR1czogdGhpcy5lZ29TdGF0dXMsXG4gICAgICB0cmFmZmljTGlnaHQ6IHRoaXMudHJhZmZpY0xpZ2h0LFxuICAgICAgdHV0b3JpYWxTdGVwSW5kZXg6IHRoaXMudHV0b3JpYWxTdGVwSW5kZXgsXG4gICAgICB0dXRvcmlhbENvbXBsZXRlOiB0aGlzLnR1dG9yaWFsQ29tcGxldGUsXG4gICAgICB3ZWlnaHRzOiB7IC4uLnRoaXMud2VpZ2h0cyB9LFxuICAgICAgYWN0aXZlQWN0b3JzOiB0aGlzLmFjdG9ycy5sZW5ndGgsXG4gICAgICBhY3RpdmVHaG9zdHM6IHRoaXMuZ2hvc3RzLmxlbmd0aCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0VGVsZW1ldHJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZXZlbnRzQnVzLmVtaXQoJ3RlbGVtZXRyeScsIHRoaXMuZ2V0VGVsZW1ldHJ5U25hcHNob3QoKSk7XG4gIH1cblxuICBwcml2YXRlIGVtaXRBbGVydChhbGVydDogQWxlcnRFdmVudCk6IHZvaWQge1xuICAgIHRoaXMuZXZlbnRzQnVzLmVtaXQoJ2FsZXJ0JywgYWxlcnQpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckFjdG9ycygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGEgb2YgdGhpcy5hY3RvcnMpIHtcbiAgICAgIGEuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgIGEubGFiZWwuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmFjdG9ycyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkluaXRpYWxBY3RvcnMoKTogdm9pZCB7XG4gICAgdGhpcy5zcGF3bkFjdG9yKCdwZWRlc3RyaWFuJywgLTE0MCwgLTEzNCwgNDYsIDApO1xuICAgIHRoaXMuc3Bhd25BY3RvcignY3ljbGlzdCcsIDE3NSwgLTQyLCAtOTYsIDApO1xuICAgIHRoaXMuc3Bhd25BY3RvcigncGVkZXN0cmlhbicsIDEzOCwgMTM0LCAtNDIsIDApO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkFjdG9yKFxuICAgIGtpbmQ/OiBBY3RvcktpbmQsXG4gICAgY3VzdG9tWD86IG51bWJlcixcbiAgICBjdXN0b21ZPzogbnVtYmVyLFxuICAgIGN1c3RvbVZ4PzogbnVtYmVyLFxuICAgIGN1c3RvbVZ5PzogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RvcnMubGVuZ3RoID49IHRoaXMuc2NlbmFyaW8ubWF4QWN0b3JzKSByZXR1cm47XG5cbiAgICBjb25zdCBjaG9zZW5LaW5kOiBBY3RvcktpbmQgPVxuICAgICAga2luZCA/PyAoTWF0aC5yYW5kb20oKSA8IDAuNDUgPyAncGVkZXN0cmlhbicgOiBNYXRoLnJhbmRvbSgpIDwgMC43OCA/ICdjeWNsaXN0JyA6ICdjYXInKTtcblxuICAgIGxldCB4ID0gY3VzdG9tWCA/PyAwO1xuICAgIGxldCB5ID0gY3VzdG9tWSA/PyAwO1xuICAgIGxldCB2eCA9IGN1c3RvbVZ4ID8/IDA7XG4gICAgbGV0IHZ5ID0gY3VzdG9tVnkgPz8gMDtcblxuICAgIGlmIChjdXN0b21YID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGlmIChjaG9zZW5LaW5kID09PSAncGVkZXN0cmlhbicpIHtcbiAgICAgICAgY29uc3QgZGlyID0gTWF0aC5yYW5kb20oKSA8IDAuNSA/IDEgOiAtMTtcbiAgICAgICAgY29uc3Qgbm9ydGhDcm9zc3dhbGsgPSBNYXRoLnJhbmRvbSgpIDwgMC42NTtcbiAgICAgICAgeSA9IG5vcnRoQ3Jvc3N3YWxrID8gLXRoaXMuQ1JPU1NXQUxLX0RJU1QgKyAoTWF0aC5yYW5kb20oKSAqIDE0IC0gNykgOiB0aGlzLkNST1NTV0FMS19ESVNUICsgKE1hdGgucmFuZG9tKCkgKiAxNCAtIDcpO1xuICAgICAgICB4ID0gZGlyID4gMCA/IC0yNDAgOiAyNDA7XG4gICAgICAgIHZ4ID0gZGlyICogKDQwICsgTWF0aC5yYW5kb20oKSAqIDE2KTtcbiAgICAgICAgdnkgPSAwO1xuICAgICAgfSBlbHNlIGlmIChjaG9zZW5LaW5kID09PSAnY3ljbGlzdCcpIHtcbiAgICAgICAgY29uc3QgZGlyID0gTWF0aC5yYW5kb20oKSA8IDAuNSA/IDEgOiAtMTtcbiAgICAgICAgeSA9IGRpciA+IDAgPyA1MiA6IC01MjtcbiAgICAgICAgeCA9IGRpciA+IDAgPyAtMzEwIDogMzEwO1xuICAgICAgICB2eCA9IGRpciAqICg4OCArIE1hdGgucmFuZG9tKCkgKiAyNik7XG4gICAgICAgIHZ5ID0gMDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIENyb3NzIHRyYWZmaWMgc2VkYW5cbiAgICAgICAgY29uc3QgZGlyID0gTWF0aC5yYW5kb20oKSA8IDAuNSA/IDEgOiAtMTtcbiAgICAgICAgeSA9IGRpciA+IDAgPyA0NCA6IC00NDtcbiAgICAgICAgeCA9IGRpciA+IDAgPyAtMzYwIDogMzYwO1xuICAgICAgICB2eCA9IGRpciAqICgxMTUgKyBNYXRoLnJhbmRvbSgpICogMjUpO1xuICAgICAgICB2eSA9IDA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3Qga2V5ID0gY2hvc2VuS2luZCA9PT0gJ2NhcicgPyAndHJhZmZpY19jYXInIDogY2hvc2VuS2luZDtcbiAgICBjb25zdCBzY2FsZSA9IGNob3NlbktpbmQgPT09ICdjYXInID8gMC4zNCA6IGNob3NlbktpbmQgPT09ICdjeWNsaXN0JyA/IDAuMjUgOiAwLjE3O1xuICAgIGNvbnN0IHJhZGl1cyA9IGNob3NlbktpbmQgPT09ICdjYXInID8gMjggOiBjaG9zZW5LaW5kID09PSAnY3ljbGlzdCcgPyAxOCA6IDE1O1xuXG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoeCwgeSwga2V5KS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldFNjYWxlKHNjYWxlKS5zZXREZXB0aCg5KTtcbiAgICBjb25zdCBhbmdsZSA9IE1hdGguYXRhbjIodnksIHZ4KSArIE1hdGguUEkgLyAyO1xuICAgIHNwcml0ZS5zZXRSb3RhdGlvbihhbmdsZSk7XG5cbiAgICBjb25zdCBsYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5IC0gMjYsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMHB4JyxcbiAgICAgICAgY29sb3I6ICcjMzhiZGY4JyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSg5LCAxNSwgMjgsIDAuODIpJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiAzLCB5OiAxIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAuc2V0RGVwdGgoMTkpO1xuXG4gICAgLy8gUHJlLWdlbmVyYXRlIHNpbGhvdWV0dGUgcG9pbnQgY2xvdWQgb2Zmc2V0cyBmb3IgTGlEQVJcbiAgICBjb25zdCBsaWRhclBvaW50czogQXJyYXk8eyBkeDogbnVtYmVyOyBkeTogbnVtYmVyIH0+ID0gW107XG4gICAgY29uc3QgcHRDb3VudCA9IGNob3NlbktpbmQgPT09ICdjYXInID8gMTggOiAxMjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHB0Q291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYSA9IChpIC8gcHRDb3VudCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHJ4ID0gY2hvc2VuS2luZCA9PT0gJ2NhcicgPyAyNiA6IHJhZGl1cztcbiAgICAgIGNvbnN0IHJ5ID0gY2hvc2VuS2luZCA9PT0gJ2NhcicgPyAxNCA6IHJhZGl1cyAqIDAuNzg7XG4gICAgICBsaWRhclBvaW50cy5wdXNoKHtcbiAgICAgICAgZHg6IE1hdGguY29zKGEpICogcnggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAzLFxuICAgICAgICBkeTogTWF0aC5zaW4oYSkgKiByeSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDMsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBhY3RvcjogU2ltQWN0b3IgPSB7XG4gICAgICBpZDogdGhpcy5uZXh0QWN0b3JJZCsrLFxuICAgICAga2luZDogY2hvc2VuS2luZCxcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgdngsXG4gICAgICB2eSxcbiAgICAgIHNwZWVkOiBNYXRoLmh5cG90KHZ4LCB2eSksXG4gICAgICByYWRpdXMsXG4gICAgICBzcHJpdGUsXG4gICAgICBsYWJlbCxcbiAgICAgIGthbG1hbjogbmV3IEthbG1hblRyYWNrMkQoeCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE0LCB5ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQsIHZ4LCB2eSksXG4gICAgICBjYW1Cb3hYOiB4LFxuICAgICAgY2FtQm94WTogeSxcbiAgICAgIGNhbUNvbmY6IDAuOSxcbiAgICAgIHJhZGFyWDogeCxcbiAgICAgIHJhZGFyWTogeSxcbiAgICAgIGxpZGFyUG9pbnRzLFxuICAgICAgdHJhY2tlZENsZWFubHk6IGZhbHNlLFxuICAgICAgbmVhck1pc3NUcmlnZ2VyZWQ6IGZhbHNlLFxuICAgICAgY2xlYW5SZXdhcmRlZDogZmFsc2UsXG4gICAgICB3b2JibGVQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgIH07XG5cbiAgICB0aGlzLmFjdG9ycy5wdXNoKGFjdG9yKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdFdlYXRoZXJQYXJ0aWNsZXMoKTogdm9pZCB7XG4gICAgdGhpcy53ZWF0aGVyUGFydGljbGVzID0gW107XG4gICAgY29uc3QgY291bnQgPVxuICAgICAgdGhpcy5zY2VuYXJpby5pZCA9PT0gJ3N1bm55J1xuICAgICAgICA/IDBcbiAgICAgICAgOiB0aGlzLnNjZW5hcmlvLmlkID09PSAncmFpbidcbiAgICAgICAgICA/IDEyMFxuICAgICAgICAgIDogdGhpcy5zY2VuYXJpby5pZCA9PT0gJ2ZvZydcbiAgICAgICAgICAgID8gMjRcbiAgICAgICAgICAgIDogMTUwO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICB0aGlzLndlYXRoZXJQYXJ0aWNsZXMucHVzaCh0aGlzLm1ha2VXZWF0aGVyUGFydGljbGUodHJ1ZSkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbWFrZVdlYXRoZXJQYXJ0aWNsZShyYW5kb21ZOiBib29sZWFuKTogV2VhdGhlclBhcnRpY2xlIHtcbiAgICBjb25zdCBzcGFuID0gNDYwO1xuICAgIGNvbnN0IHggPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIHNwYW47XG4gICAgY29uc3QgeSA9IHJhbmRvbVkgPyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIHNwYW4gOiAtc3BhbjtcblxuICAgIGlmICh0aGlzLnNjZW5hcmlvLmlkID09PSAncmFpbicpIHtcbiAgICAgIHJldHVybiB7IHgsIHksIHZ4OiAtODUsIHZ5OiAzNDAgKyBNYXRoLnJhbmRvbSgpICogMTEwLCBzaXplOiAxMiArIE1hdGgucmFuZG9tKCkgKiA4LCBhbHBoYTogMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjI1IH07XG4gICAgfVxuICAgIGlmICh0aGlzLnNjZW5hcmlvLmlkID09PSAnZm9nJykge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgeCxcbiAgICAgICAgeTogKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBzcGFuLFxuICAgICAgICB2eDogMTQgKyBNYXRoLnJhbmRvbSgpICogMTYsXG4gICAgICAgIHZ5OiA0IC0gTWF0aC5yYW5kb20oKSAqIDgsXG4gICAgICAgIHNpemU6IDExMCArIE1hdGgucmFuZG9tKCkgKiA5NSxcbiAgICAgICAgYWxwaGE6IDAuMTQgKyBNYXRoLnJhbmRvbSgpICogMC4xMSxcbiAgICAgIH07XG4gICAgfVxuICAgIC8vIEJsaXp6YXJkXG4gICAgcmV0dXJuIHtcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgdng6IC0xMTUgLSBNYXRoLnJhbmRvbSgpICogNzUsXG4gICAgICB2eTogMTUwICsgTWF0aC5yYW5kb20oKSAqIDk1LFxuICAgICAgc2l6ZTogMi4yICsgTWF0aC5yYW5kb20oKSAqIDMuMixcbiAgICAgIGFscGhhOiAwLjU1ICsgTWF0aC5yYW5kb20oKSAqIDAuNCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YSAvIDEwMDApO1xuICAgIGlmICghdGhpcy5zaW1QYXVzZWQpIHtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiBEZXRlcm1pbmlzdGljIHNpbXVsYXRpb24gc3RlcCAoYWxzbyBjYWxsYWJsZSB2aWEgd2luZG93LmdhbWUuc2ltKHNlY29uZHMpKS5cbiAgICovXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaXNQbGF5aW5nID0gdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICBjb25zdCBpc0RlbW8gPSB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyB8fCB0aGlzLnNjcmVlbiA9PT0gJ2JyaWVmaW5nJztcblxuICAgIC8vIFVwZGF0ZSBzd2VlcCB2aXN1YWxzIGNvbnRpbnVvdXNseVxuICAgIHRoaXMucmFkYXJBbmdsZSA9ICh0aGlzLnJhZGFyQW5nbGUgKyBkdCAqIDIuNSkgJSAoTWF0aC5QSSAqIDIpO1xuICAgIHRoaXMubGlkYXJQdWxzZSA9ICh0aGlzLmxpZGFyUHVsc2UgKyBkdCAqIDAuNjUpICUgMTtcbiAgICB0aGlzLmFsZXJ0Q29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLmFsZXJ0Q29vbGRvd24gLSBkdCk7XG4gICAgdGhpcy5icmFrZUZsYXNoVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmJyYWtlRmxhc2hUaW1lciAtIGR0KTtcbiAgICB0aGlzLm5lYXJNaXNzRmxhc2hUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMubmVhck1pc3NGbGFzaFRpbWVyIC0gZHQpO1xuICAgIHRoaXMucGhhbnRvbUhvbGRUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMucGhhbnRvbUhvbGRUaW1lciAtIGR0KTtcblxuICAgIC8vIEN5Y2xlIHRyYWZmaWMgbGlnaHRzIHNtb290aGx5XG4gICAgdGhpcy5saWdodFRpbWVyICs9IGR0O1xuICAgIGNvbnN0IGN5Y2xlID0gdGhpcy5saWdodFRpbWVyICUgMTY7XG4gICAgdGhpcy50cmFmZmljTGlnaHQgPSBjeWNsZSA8IDEwID8gJ0dSRUVOJyA6IGN5Y2xlIDwgMTIuNSA/ICdZRUxMT1cnIDogJ1JFRCc7XG5cbiAgICAvLyBBZHZhbmNlIHdlYXRoZXIgcGFydGljbGVzXG4gICAgdGhpcy51cGRhdGVXZWF0aGVyUGFydGljbGVzKGR0KTtcblxuICAgIC8vIFNwYXduIGFjdG9yc1xuICAgIHRoaXMuc3Bhd25UaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5zcGF3blRpbWVyIDw9IDApIHtcbiAgICAgIHRoaXMuc3Bhd25BY3RvcigpO1xuICAgICAgdGhpcy5zcGF3blRpbWVyID0gdGhpcy5zY2VuYXJpby5zcGF3bkludGVydmFsU2VjICogKDAuOCArIE1hdGgucmFuZG9tKCkgKiAwLjQpO1xuICAgIH1cblxuICAgIC8vIENvbXB1dGUgc2Vuc29yIGZ1c2lvbiBxdWFsaXR5IG1ldHJpY3NcbiAgICBjb25zdCB3Q2FtID0gdGhpcy53ZWlnaHRzLmNhbWVyYSAvIDEwMDtcbiAgICBjb25zdCB3UmFkID0gdGhpcy53ZWlnaHRzLnJhZGFyIC8gMTAwO1xuICAgIGNvbnN0IHdMaWQgPSB0aGlzLndlaWdodHMubGlkYXIgLyAxMDA7XG4gICAgY29uc3Qgc21vb3RoaW5nID0gdGhpcy53ZWlnaHRzLmthbG1hbiAvIDEwMDtcbiAgICBjb25zdCB0b3RhbFcgPSB3Q2FtICsgd1JhZCArIHdMaWQ7XG5cbiAgICBjb25zdCBwcm9mID0gdGhpcy5zY2VuYXJpby5zZW5zb3JzO1xuXG4gICAgLy8gRWZmZWN0aXZlIGNsYXJpdHkgKDAuLjEpOiB3ZWlnaHRlZCBjbGFyaXR5LCBwZW5hbGl6ZWQgaWYgdG90YWwgc2Vuc29yIHdlaWdodCBpcyB0b28gbG93XG4gICAgY29uc3QgcmF3Q2xhcml0eSA9XG4gICAgICB0b3RhbFcgPiAwLjA1XG4gICAgICAgID8gKHdDYW0gKiBwcm9mLmNhbWVyYS5jbGFyaXR5ICsgd1JhZCAqIHByb2YucmFkYXIuY2xhcml0eSArIHdMaWQgKiBwcm9mLmxpZGFyLmNsYXJpdHkpIC8gdG90YWxXXG4gICAgICAgIDogMDtcbiAgICBjb25zdCB3ZWlnaHRDb3ZlcmFnZSA9IE1hdGgubWluKDEsIHRvdGFsVyAvIDEuMSk7XG4gICAgY29uc3QgZWZmZWN0aXZlQ2xhcml0eSA9IHJhd0NsYXJpdHkgKiB3ZWlnaHRDb3ZlcmFnZTtcblxuICAgIC8vIE5vaXNlIGluamVjdGlvbiBmcm9tIG1pc3dlaWdodGVkIGRlZ3JhZGVkIHNlbnNvcnNcbiAgICBjb25zdCBjYW1Ob2lzZUxvYWQgPSB3Q2FtICogcHJvZi5jYW1lcmEuZ2hvc3ROb2lzZTtcbiAgICBjb25zdCByYWROb2lzZUxvYWQgPSB3UmFkICogcHJvZi5yYWRhci5naG9zdE5vaXNlO1xuICAgIGNvbnN0IGxpZE5vaXNlTG9hZCA9IHdMaWQgKiBwcm9mLmxpZGFyLmdob3N0Tm9pc2U7XG4gICAgY29uc3Qga2FsbWFuSml0dGVyTG9hZCA9IHNtb290aGluZyA8IDAuMjggPyAoMC4yOCAtIHNtb290aGluZykgKiAxLjE1IDogMDtcbiAgICBjb25zdCB0b3RhbE5vaXNlTG9hZCA9IGNhbU5vaXNlTG9hZCArIHJhZE5vaXNlTG9hZCArIGxpZE5vaXNlTG9hZCArIGthbG1hbkppdHRlckxvYWQ7XG5cbiAgICAvLyBTcGF3biBwaGFudG9tIGdob3N0IG9ic3RhY2xlcyBpZiBub2lzeSBzZW5zb3IgaXMgdHJ1c3RlZCB0b28gaGVhdmlseSBkdXJpbmcgYWN0aXZlIGdhbWVwbGF5XG4gICAgaWYgKGlzUGxheWluZyAmJiAoIXRoaXMuc2NlbmFyaW8uaXNUdXRvcmlhbCB8fCB0aGlzLnR1dG9yaWFsQ29tcGxldGUpKSB7XG4gICAgICB0aGlzLmdob3N0VGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5naG9zdFRpbWVyIDw9IDApIHtcbiAgICAgICAgaWYgKHRvdGFsTm9pc2VMb2FkID4gMC4zNiAmJiBNYXRoLnJhbmRvbSgpIDwgTWF0aC5taW4oMC44OCwgdG90YWxOb2lzZUxvYWQgKiAwLjk1KSkge1xuICAgICAgICAgIHRoaXMuc3Bhd25HaG9zdE9ic3RhY2xlKGNhbU5vaXNlTG9hZCwgbGlkTm9pc2VMb2FkKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmdob3N0VGltZXIgPSBNYXRoLm1heCgxLjMsIDMuMiAtIHRvdGFsTm9pc2VMb2FkICogMS42KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZ2hvc3Qgb2JzdGFjbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZ2hvc3RzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBnID0gdGhpcy5naG9zdHNbaV07XG4gICAgICBnLnR0bCAtPSBkdDtcbiAgICAgIGlmIChnLnR0bCA8PSAwKSB7XG4gICAgICAgIHRoaXMuZ2hvc3RzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgYWN0b3JzICYgcnVuIDJEIEthbG1hbiBGaWx0ZXIgZm9yIGVhY2hcbiAgICBjb25zdCBtZWFzdXJlbWVudE5vaXNlUHggPSBNYXRoLm1heCg2LCAoMSAtIGVmZmVjdGl2ZUNsYXJpdHkpICogNTggKyB0b3RhbE5vaXNlTG9hZCAqIDQ0KTtcbiAgICBjb25zdCBoYXNSYWRhclZlbCA9IHdSYWQgPiAwLjI1ICYmIHByb2YucmFkYXIuY2xhcml0eSA+IDAuNTtcblxuICAgIGxldCB5aWVsZE5lZWRlZCA9IGZhbHNlO1xuICAgIGxldCBuZWFyTWlzc05vdyA9IGZhbHNlO1xuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYWN0b3JzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBhID0gdGhpcy5hY3RvcnNbaV07XG4gICAgICBhLndvYmJsZVBoYXNlICs9IGR0ICogNC41O1xuXG4gICAgICAvLyBNb3ZlIGFjdG9yXG4gICAgICBhLnggKz0gYS52eCAqIGR0O1xuICAgICAgYS55ICs9IGEudnkgKiBkdDtcblxuICAgICAgLy8gUmVtb3ZlIHdoZW4gd2VsbCBvdXRzaWRlIHdvcmxkIGJvdW5kc1xuICAgICAgaWYgKE1hdGguYWJzKGEueCkgPiA0MTAgfHwgTWF0aC5hYnMoYS55KSA+IDQxMCkge1xuICAgICAgICBhLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIGEubGFiZWwuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmFjdG9ycy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBhLnNwcml0ZS5zZXRQb3NpdGlvbihhLngsIGEueSk7XG4gICAgICAvLyBTbGlnaHQgd2Fsa2luZyBib2IgZm9yIHBlZGVzdHJpYW5zXG4gICAgICBpZiAoYS5raW5kID09PSAncGVkZXN0cmlhbicpIHtcbiAgICAgICAgY29uc3QgYmFzZUFuZ2xlID0gTWF0aC5hdGFuMihhLnZ5LCBhLnZ4KSArIE1hdGguUEkgLyAyO1xuICAgICAgICBhLnNwcml0ZS5zZXRSb3RhdGlvbihiYXNlQW5nbGUgKyBNYXRoLnNpbihhLndvYmJsZVBoYXNlKSAqIDAuMDgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDb21wdXRlIHNlbnNvci1zcGVjaWZpYyBub2lzeSByZWFkaW5nc1xuICAgICAgY29uc3QgY2FtSml0dGVyID0gKDEgLSBwcm9mLmNhbWVyYS5jbGFyaXR5KSAqIDM0O1xuICAgICAgYS5jYW1Cb3hYID0gYS54ICsgTWF0aC5zaW4oYS53b2JibGVQaGFzZSAqIDEuOSkgKiBjYW1KaXR0ZXI7XG4gICAgICBhLmNhbUJveFkgPSBhLnkgKyBNYXRoLmNvcyhhLndvYmJsZVBoYXNlICogMi4zKSAqIGNhbUppdHRlcjtcbiAgICAgIGEuY2FtQ29uZiA9IE1hdGgubWF4KDAuMTgsIE1hdGgubWluKDAuOTksIHByb2YuY2FtZXJhLmNsYXJpdHkgKiAoMC45MiArIE1hdGguc2luKGEud29iYmxlUGhhc2UpICogMC4wNikpKTtcblxuICAgICAgY29uc3QgcmFkSml0dGVyID0gMTAgKyAoMSAtIHByb2YucmFkYXIuY2xhcml0eSkgKiAxNjtcbiAgICAgIGEucmFkYXJYID0gYS54ICsgTWF0aC5jb3MoYS53b2JibGVQaGFzZSAqIDEuNSkgKiByYWRKaXR0ZXI7XG4gICAgICBhLnJhZGFyWSA9IGEueSArIE1hdGguc2luKGEud29iYmxlUGhhc2UgKiAxLjMpICogcmFkSml0dGVyO1xuXG4gICAgICAvLyBGdXNlZCBub2lzeSBtZWFzdXJlbWVudCBmZWQgaW50byBLYWxtYW4gRmlsdGVyXG4gICAgICBjb25zdCBub2lzZUFuZ2xlID0gYS53b2JibGVQaGFzZSAqIDIuNyArIGEuaWQ7XG4gICAgICBjb25zdCBqaXR0ZXJNYWcgPSBtZWFzdXJlbWVudE5vaXNlUHggKiAwLjM1O1xuICAgICAgY29uc3QgbWVhc1ggPSBhLnggKyBNYXRoLmNvcyhub2lzZUFuZ2xlKSAqIGppdHRlck1hZztcbiAgICAgIGNvbnN0IG1lYXNZID0gYS55ICsgTWF0aC5zaW4obm9pc2VBbmdsZSAqIDEuMSkgKiBqaXR0ZXJNYWc7XG5cbiAgICAgIC8vIElmIEthbG1hbiBzbW9vdGhpbmcgaXMgd2F5IHRvbyBoaWdoICg+IDAuODYpLCBzaW11bGF0ZSBzbHVnZ2lzaCBsYWcgb24gZmFzdCBtb3ZlcnNcbiAgICAgIGNvbnN0IGVmZmVjdGl2ZVNtb290aGluZyA9IHNtb290aGluZztcbiAgICAgIGEua2FsbWFuLnByZWRpY3QoZHQsIGVmZmVjdGl2ZVNtb290aGluZyk7XG4gICAgICBpZiAodG90YWxXID4gMC4wOCkge1xuICAgICAgICBhLmthbG1hbi51cGRhdGUoXG4gICAgICAgICAgbWVhc1gsXG4gICAgICAgICAgbWVhc1ksXG4gICAgICAgICAgYS52eCArIE1hdGguc2luKG5vaXNlQW5nbGUpICogKGhhc1JhZGFyVmVsID8gNiA6IDI2KSxcbiAgICAgICAgICBhLnZ5ICsgTWF0aC5jb3Mobm9pc2VBbmdsZSkgKiAoaGFzUmFkYXJWZWwgPyA2IDogMjYpLFxuICAgICAgICAgIG1lYXN1cmVtZW50Tm9pc2VQeCxcbiAgICAgICAgICBoYXNSYWRhclZlbCxcbiAgICAgICAgICBlZmZlY3RpdmVTbW9vdGhpbmcsXG4gICAgICAgICk7XG4gICAgICB9XG5cbiAgICAgIC8vIEV2YWx1YXRlIHRyYWNraW5nIHF1YWxpdHkgYWdhaW5zdCBlZ28gdmVoaWNsZSdzIGZvcndhcmQgY29ycmlkb3JcbiAgICAgIGNvbnN0IHRyYWNrRXJyb3IgPSBNYXRoLmh5cG90KGEua2FsbWFuLnggLSBhLngsIGEua2FsbWFuLnkgLSBhLnkpO1xuICAgICAgY29uc3QgaXNUcmFja2VkID0gdG90YWxXID4gMC4yNSAmJiBlZmZlY3RpdmVDbGFyaXR5ID4gMC40NSAmJiBhLmthbG1hbi51bmNlcnRhaW50eVB4IDwgNDggJiYgdHJhY2tFcnJvciA8IDQyO1xuICAgICAgYS50cmFja2VkQ2xlYW5seSA9IGlzVHJhY2tlZDtcblxuICAgICAgLy8gQ2hlY2sgaWYgYWN0b3IgaXMgYWhlYWQgb2YgZWdvIGNhciBpbiB0aGUgbm9ydGhib3VuZCBsYW5lIGNvcnJpZG9yXG4gICAgICBjb25zdCBkeEFoZWFkID0gTWF0aC5hYnMoYS54IC0gdGhpcy5lZ29YKTtcbiAgICAgIGNvbnN0IGR5QWhlYWQgPSB0aGlzLmVnb1kgLSBhLnk7IC8vIHBvc2l0aXZlID0gYWhlYWQgb2YgZWdvIGNhciAoc2luY2UgZWdvIGRyaXZlcyBub3J0aCAvIC1ZKVxuXG4gICAgICBpZiAoZHlBaGVhZCA+IDI4ICYmIGR5QWhlYWQgPCAxNzUgJiYgZHhBaGVhZCA8IDg1KSB7XG4gICAgICAgIGlmIChpc1RyYWNrZWQpIHtcbiAgICAgICAgICB5aWVsZE5lZWRlZCA9IHRydWU7XG4gICAgICAgICAgaWYgKCFhLmNsZWFuUmV3YXJkZWQgJiYgaXNQbGF5aW5nKSB7XG4gICAgICAgICAgICBhLmNsZWFuUmV3YXJkZWQgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5jbGVhblRyYWNrcyArPSAxO1xuICAgICAgICAgICAgdGhpcy5zYWZldHlTY29yZSA9IE1hdGgubWluKDEwMCwgdGhpcy5zYWZldHlTY29yZSArIDEuNSk7XG4gICAgICAgICAgICB0aGlzLmV2ZW50c0J1cy5lbWl0KCdsb2NrJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2UgaWYgKGR5QWhlYWQgPCA5MiAmJiBkeEFoZWFkIDwgNTQgJiYgaXNQbGF5aW5nICYmICghdGhpcy5zY2VuYXJpby5pc1R1dG9yaWFsIHx8IHRoaXMudHV0b3JpYWxDb21wbGV0ZSkpIHtcbiAgICAgICAgICAvLyBNaXNzZWQgZGV0ZWN0aW9uIC8gbmVhciBtaXNzIVxuICAgICAgICAgIG5lYXJNaXNzTm93ID0gdHJ1ZTtcbiAgICAgICAgICBpZiAoIWEubmVhck1pc3NUcmlnZ2VyZWQpIHtcbiAgICAgICAgICAgIGEubmVhck1pc3NUcmlnZ2VyZWQgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy50cmlnZ2VyTmVhck1pc3MoYSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgaWYgYW55IGFjdGl2ZSBnaG9zdCBvYnN0YWNsZSBzaXRzIGluIGVnbyBjYXIncyBicmFraW5nIGNvcnJpZG9yXG4gICAgbGV0IHBoYW50b21CcmFrZU5vdyA9IHRoaXMucGhhbnRvbUhvbGRUaW1lciA+IDA7XG4gICAgZm9yIChjb25zdCBnIG9mIHRoaXMuZ2hvc3RzKSB7XG4gICAgICBjb25zdCBkeCA9IE1hdGguYWJzKGcueCAtIHRoaXMuZWdvWCk7XG4gICAgICBjb25zdCBkeSA9IHRoaXMuZWdvWSAtIGcueTtcbiAgICAgIGlmIChkeSA+IDIwICYmIGR5IDwgMTY1ICYmIGR4IDwgNjIgJiYgIWcudHJpZ2dlcmVkQnJha2UgJiYgaXNQbGF5aW5nKSB7XG4gICAgICAgIGcudHJpZ2dlcmVkQnJha2UgPSB0cnVlO1xuICAgICAgICBwaGFudG9tQnJha2VOb3cgPSB0cnVlO1xuICAgICAgICB0aGlzLnRyaWdnZXJQaGFudG9tQnJha2UoZyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIEVnbyBWZWhpY2xlIGtpbmVtYXRpY3NcbiAgICBpZiAobmVhck1pc3NOb3cpIHtcbiAgICAgIHRoaXMuZWdvU3RhdHVzID0gJ05FQVIgTUlTUyc7XG4gICAgICB0aGlzLmVnb1RhcmdldFNwZWVkID0gMDtcbiAgICB9IGVsc2UgaWYgKHBoYW50b21CcmFrZU5vdykge1xuICAgICAgdGhpcy5lZ29TdGF0dXMgPSAnUEhBTlRPTSBCUkFLRSc7XG4gICAgICB0aGlzLmVnb1RhcmdldFNwZWVkID0gMDtcbiAgICB9IGVsc2UgaWYgKHlpZWxkTmVlZGVkKSB7XG4gICAgICB0aGlzLmVnb1N0YXR1cyA9ICdZSUVMRElORyc7XG4gICAgICB0aGlzLmVnb1RhcmdldFNwZWVkID0gMTQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWdvU3RhdHVzID0gJ0NSVUlTSU5HJztcbiAgICAgIHRoaXMuZWdvVGFyZ2V0U3BlZWQgPSA5NDtcbiAgICB9XG5cbiAgICBjb25zdCBhY2NlbCA9IHRoaXMuZWdvVGFyZ2V0U3BlZWQgPCB0aGlzLmVnb1NwZWVkID8gMjYwIDogOTU7XG4gICAgaWYgKHRoaXMuZWdvU3BlZWQgPCB0aGlzLmVnb1RhcmdldFNwZWVkKSB7XG4gICAgICB0aGlzLmVnb1NwZWVkID0gTWF0aC5taW4odGhpcy5lZ29UYXJnZXRTcGVlZCwgdGhpcy5lZ29TcGVlZCArIGFjY2VsICogZHQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVnb1NwZWVkID0gTWF0aC5tYXgodGhpcy5lZ29UYXJnZXRTcGVlZCwgdGhpcy5lZ29TcGVlZCAtIGFjY2VsICogZHQpO1xuICAgIH1cblxuICAgIHRoaXMuZWdvWSAtPSB0aGlzLmVnb1NwZWVkICogZHQ7XG4gICAgaWYgKHRoaXMuZWdvWSA8IC0zMzApIHtcbiAgICAgIHRoaXMuZWdvWSA9IDMzMDtcbiAgICB9XG4gICAgdGhpcy5lZ29TcHJpdGUuc2V0UG9zaXRpb24odGhpcy5lZ29YLCB0aGlzLmVnb1kpO1xuXG4gICAgLy8gU2NlbmFyaW8gdGltZXIgJiBjb250aW51b3VzIHNjb3JlIGZlZWRiYWNrIGR1cmluZyBhY3RpdmUgcGxheVxuICAgIGlmIChpc1BsYXlpbmcpIHtcbiAgICAgIGlmICghdGhpcy5zY2VuYXJpby5pc1R1dG9yaWFsIHx8IHRoaXMudHV0b3JpYWxDb21wbGV0ZSkge1xuICAgICAgICB0aGlzLmVsYXBzZWRTZWMgKz0gZHQ7XG5cbiAgICAgICAgLy8gR2VudGxlIGNvbnRpbnVvdXMgZmVlZGJhY2sgZm9yIHNldmVyZSBtaXNjb25maWd1cmF0aW9uXG4gICAgICAgIGlmIChlZmZlY3RpdmVDbGFyaXR5IDwgMC4zOCkge1xuICAgICAgICAgIHRoaXMuc2FmZXR5U2NvcmUgPSBNYXRoLm1heCgwLCB0aGlzLnNhZmV0eVNjb3JlIC0gZHQgKiAyLjIpO1xuICAgICAgICB9IGVsc2UgaWYgKGVmZmVjdGl2ZUNsYXJpdHkgPiAwLjcyICYmIHRvdGFsTm9pc2VMb2FkIDwgMC4yNSkge1xuICAgICAgICAgIHRoaXMuc2FmZXR5U2NvcmUgPSBNYXRoLm1pbigxMDAsIHRoaXMuc2FmZXR5U2NvcmUgKyBkdCAqIDAuNDUpO1xuICAgICAgICAgIHRoaXMuZWZmaWNpZW5jeVNjb3JlID0gTWF0aC5taW4oMTAwLCB0aGlzLmVmZmljaWVuY3lTY29yZSArIGR0ICogMC40NSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDb21wbGV0ZSBzY2VuYXJpbyB3aGVuIHRpbWVyIGZpbmlzaGVzXG4gICAgICAgIGlmICh0aGlzLmVsYXBzZWRTZWMgPj0gdGhpcy5zY2VuYXJpby5kdXJhdGlvblNlYykge1xuICAgICAgICAgIHRoaXMuZWxhcHNlZFNlYyA9IHRoaXMuc2NlbmFyaW8uZHVyYXRpb25TZWM7XG4gICAgICAgICAgdGhpcy5zY3JlZW4gPSAnZGVicmllZic7XG4gICAgICAgICAgdGhpcy5ldmVudHNCdXMuZW1pdCgnc2NlbmFyaW9fY29tcGxldGUnLCB0aGlzLmdldFRlbGVtZXRyeVNuYXBzaG90KCkpO1xuICAgICAgICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmNoZWNrVHV0b3JpYWxQcm9ncmVzcygpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoaXNEZW1vKSB7XG4gICAgICAvLyBHZW50bGUgc2hvd2Nhc2Ugc2Vuc29yIHdlaWdodHMgb24gdGl0bGUgc2NyZWVuXG4gICAgICB0aGlzLndlaWdodHMgPSB7IGNhbWVyYTogNzgsIHJhZGFyOiA4MiwgbGlkYXI6IDgwLCBrYWxtYW46IDU4IH07XG4gICAgfVxuXG4gICAgLy8gUmVuZGVyIGR5bmFtaWMgc2Vuc29yIG92ZXJsYXlzICYgd2VhdGhlclxuICAgIHRoaXMuZHJhd1NlbnNvck92ZXJsYXlzKCk7XG4gICAgdGhpcy5kcmF3V2VhdGhlcigpO1xuXG4gICAgLy8gVGhyb3R0bGVkIHRlbGVtZXRyeSBwdXNoICh+MTIgSHopXG4gICAgdGhpcy50ZWxlbWV0cnlUaW1lciArPSBkdDtcbiAgICBpZiAodGhpcy50ZWxlbWV0cnlUaW1lciA+PSAwLjA4NSkge1xuICAgICAgdGhpcy50ZWxlbWV0cnlUaW1lciA9IDA7XG4gICAgICB0aGlzLmVtaXRUZWxlbWV0cnkoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNoZWNrVHV0b3JpYWxQcm9ncmVzcygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2NlbmFyaW8uaXNUdXRvcmlhbCB8fCB0aGlzLnR1dG9yaWFsQ29tcGxldGUgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1t0aGlzLnR1dG9yaWFsU3RlcEluZGV4XTtcbiAgICBpZiAoIXN0ZXApIHtcbiAgICAgIHRoaXMudHV0b3JpYWxDb21wbGV0ZSA9IHRydWU7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChzdGVwLmNoZWNrQ29tcGxldGUodGhpcy53ZWlnaHRzKSkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCArPSAxO1xuICAgICAgdGhpcy5ldmVudHNCdXMuZW1pdCgndHV0b3JpYWxfc3RlcCcsIHN0ZXApO1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPj0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxDb21wbGV0ZSA9IHRydWU7XG4gICAgICB9XG4gICAgICB0aGlzLmVtaXRUZWxlbWV0cnkoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduR2hvc3RPYnN0YWNsZShjYW1Ob2lzZTogbnVtYmVyLCBsaWROb2lzZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc291cmNlOiBHaG9zdE9ic3RhY2xlWydzb3VyY2UnXSA9XG4gICAgICBsaWROb2lzZSA+IGNhbU5vaXNlICYmIGxpZE5vaXNlID4gMC4yNVxuICAgICAgICA/ICdsaWRhcidcbiAgICAgICAgOiBjYW1Ob2lzZSA+IDAuMjJcbiAgICAgICAgICA/ICdjYW1lcmEnXG4gICAgICAgICAgOiAna2FsbWFuJztcblxuICAgIC8vIFBsYWNlIGdob3N0IHJpZ2h0IGluIHRoZSBlZ28gdmVoaWNsZSdzIGZvcndhcmQgZGV0ZWN0aW9uIHpvbmVcbiAgICBjb25zdCBneCA9IHRoaXMuZWdvWCArIChNYXRoLnJhbmRvbSgpICogNDQgLSAyMik7XG4gICAgY29uc3QgZ3kgPSB0aGlzLmVnb1kgLSAoNzAgKyBNYXRoLnJhbmRvbSgpICogNzUpO1xuXG4gICAgdGhpcy5naG9zdHMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0R2hvc3RJZCsrLFxuICAgICAgc291cmNlLFxuICAgICAgeDogZ3gsXG4gICAgICB5OiBneSxcbiAgICAgIHR0bDogMi4wLFxuICAgICAgbWF4VHRsOiAyLjAsXG4gICAgICByYWRpdXM6IDIwICsgTWF0aC5yYW5kb20oKSAqIDEwLFxuICAgICAgdHJpZ2dlcmVkQnJha2U6IGZhbHNlLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyUGhhbnRvbUJyYWtlKGdob3N0OiBHaG9zdE9ic3RhY2xlKTogdm9pZCB7XG4gICAgdGhpcy5waGFudG9tQnJha2VzICs9IDE7XG4gICAgdGhpcy5lZmZpY2llbmN5U2NvcmUgPSBNYXRoLm1heCgwLCB0aGlzLmVmZmljaWVuY3lTY29yZSAtIDExKTtcbiAgICB0aGlzLmJyYWtlRmxhc2hUaW1lciA9IDEuMTtcbiAgICB0aGlzLnBoYW50b21Ib2xkVGltZXIgPSAxLjE1O1xuXG4gICAgY29uc3QgY2F1c2VUZXh0ID1cbiAgICAgIGdob3N0LnNvdXJjZSA9PT0gJ2xpZGFyJ1xuICAgICAgICA/ICdMaURBUiBzbm93LXNjYXR0ZXIgbG9va2VkIGxpa2UgYSB3YWxsISBMb3dlciBMaURBUiB3ZWlnaHQuJ1xuICAgICAgICA6IGdob3N0LnNvdXJjZSA9PT0gJ2NhbWVyYSdcbiAgICAgICAgICA/ICdDYW1lcmEgZ2xhcmUvZm9nIGNyZWF0ZWQgYSBnaG9zdCBvYnN0YWNsZSEgTG93ZXIgQ2FtZXJhIHdlaWdodC4nXG4gICAgICAgICAgOiAnTG93IEthbG1hbiBzbW9vdGhpbmcgbWFkZSBzZW5zb3Igaml0dGVyIHRyaWdnZXIgYSBzdG9wISc7XG5cbiAgICB0aGlzLmV2ZW50c0J1cy5lbWl0KCdwaGFudG9tX2JyYWtlJyk7XG4gICAgaWYgKHRoaXMuYWxlcnRDb29sZG93biA8PSAwKSB7XG4gICAgICB0aGlzLmFsZXJ0Q29vbGRvd24gPSAyLjA7XG4gICAgICB0aGlzLmVtaXRBbGVydCh7XG4gICAgICAgIGtpbmQ6ICdwaGFudG9tJyxcbiAgICAgICAgdGl0bGU6ICdQSEFOVE9NIEJSQUtFIScsXG4gICAgICAgIGRldGFpbDogY2F1c2VUZXh0LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyTmVhck1pc3MoYWN0b3I6IFNpbUFjdG9yKTogdm9pZCB7XG4gICAgdGhpcy5uZWFyTWlzc2VzICs9IDE7XG4gICAgdGhpcy5zYWZldHlTY29yZSA9IE1hdGgubWF4KDAsIHRoaXMuc2FmZXR5U2NvcmUgLSAxNCk7XG4gICAgdGhpcy5uZWFyTWlzc0ZsYXNoVGltZXIgPSAxLjI7XG5cbiAgICBjb25zdCBraW5kTmFtZSA9IGFjdG9yLmtpbmQgPT09ICdwZWRlc3RyaWFuJyA/ICdwZWRlc3RyaWFuJyA6IGFjdG9yLmtpbmQgPT09ICdjeWNsaXN0JyA/ICdjeWNsaXN0JyA6ICd2ZWhpY2xlJztcbiAgICB0aGlzLmV2ZW50c0J1cy5lbWl0KCduZWFyX21pc3MnKTtcbiAgICBpZiAodGhpcy5hbGVydENvb2xkb3duIDw9IDApIHtcbiAgICAgIHRoaXMuYWxlcnRDb29sZG93biA9IDIuMDtcbiAgICAgIHRoaXMuZW1pdEFsZXJ0KHtcbiAgICAgICAga2luZDogJ25lYXJtaXNzJyxcbiAgICAgICAgdGl0bGU6ICdORUFSIE1JU1MhIE1JU1NFRCBERVRFQ1RJT04nLFxuICAgICAgICBkZXRhaWw6IGBVbnRyYWNrZWQgJHtraW5kTmFtZX0gaW4gY3Jvc3N3YWxrISBCb29zdCBjbGVhciBzZW5zb3JzIChSYWRhci9MaURBUikgYW5kIGNoZWNrIEthbG1hbiBsYWcuYCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlV2VhdGhlclBhcnRpY2xlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3BhbiA9IDQ2MDtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy53ZWF0aGVyUGFydGljbGVzKSB7XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIGlmIChwLnkgPiBzcGFuKSBwLnkgPSAtc3BhbjtcbiAgICAgIGlmIChwLnkgPCAtc3BhbikgcC55ID0gc3BhbjtcbiAgICAgIGlmIChwLnggPiBzcGFuKSBwLnggPSAtc3BhbjtcbiAgICAgIGlmIChwLnggPCAtc3BhbikgcC54ID0gc3BhbjtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdJbnRlcnNlY3Rpb24oKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMucm9hZEdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCBSID0gdGhpcy5ST0FEX0hBTEY7XG4gICAgY29uc3QgVyA9IHRoaXMuV09STERfSEFMRjtcblxuICAgIC8vIDQgdXJiYW4gY29ybmVyIHNpZGV3YWxrcyAvIHBsYXphc1xuICAgIGNvbnN0IGNvcm5lcnMgPSBbXG4gICAgICB7IHg6IC1XLCB5OiAtVywgdzogVyAtIFIsIGg6IFcgLSBSIH0sXG4gICAgICB7IHg6IFIsIHk6IC1XLCB3OiBXIC0gUiwgaDogVyAtIFIgfSxcbiAgICAgIHsgeDogLVcsIHk6IFIsIHc6IFcgLSBSLCBoOiBXIC0gUiB9LFxuICAgICAgeyB4OiBSLCB5OiBSLCB3OiBXIC0gUiwgaDogVyAtIFIgfSxcbiAgICBdO1xuXG4gICAgZm9yIChjb25zdCBjIG9mIGNvcm5lcnMpIHtcbiAgICAgIC8vIFNpZGV3YWxrIGNvbmNyZXRlIHNsYWJcbiAgICAgIGcuZmlsbFN0eWxlKDB4MTYyMDMzLCAwLjk2KTtcbiAgICAgIGcuZmlsbFJlY3QoYy54LCBjLnksIGMudywgYy5oKTtcblxuICAgICAgLy8gQ3VyYiBlZGdlIGdsb3dcbiAgICAgIGcubGluZVN0eWxlKDMsIDB4MzM0MTU1LCAxKTtcbiAgICAgIGcuc3Ryb2tlUmVjdChjLngsIGMueSwgYy53LCBjLmgpO1xuXG4gICAgICAvLyBTdWJ0bGUgYXJjaGl0ZWN0dXJhbCBidWlsZGluZyByb29mIGJsb2NrIGluc2V0XG4gICAgICBjb25zdCBpbnNldCA9IDM4O1xuICAgICAgZy5maWxsU3R5bGUoMHgwZjE3MmEsIDAuOTUpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QoYy54ICsgaW5zZXQsIGMueSArIGluc2V0LCBjLncgLSBpbnNldCAqIDIsIGMuaCAtIGluc2V0ICogMiwgMTQpO1xuICAgICAgZy5saW5lU3R5bGUoMS41LCAweDFlMjkzYiwgMSk7XG4gICAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGMueCArIGluc2V0LCBjLnkgKyBpbnNldCwgYy53IC0gaW5zZXQgKiAyLCBjLmggLSBpbnNldCAqIDIsIDE0KTtcbiAgICB9XG5cbiAgICAvLyBDZW50ZXIgZG91YmxlLXllbGxvdyBsYW5lIGRpdmlkZXJzXG4gICAgZy5saW5lU3R5bGUoMiwgMHhmNTllMGIsIDAuNTUpO1xuICAgIC8vIE5vcnRoICYgU291dGhcbiAgICBmb3IgKGNvbnN0IGR4IG9mIFstMywgM10pIHtcbiAgICAgIGcubGluZUJldHdlZW4oZHgsIC1XLCBkeCwgLXRoaXMuQ1JPU1NXQUxLX0RJU1QgLSAyMCk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKGR4LCB0aGlzLkNST1NTV0FMS19ESVNUICsgMjAsIGR4LCBXKTtcbiAgICB9XG4gICAgLy8gV2VzdCAmIEVhc3RcbiAgICBmb3IgKGNvbnN0IGR5IG9mIFstMywgM10pIHtcbiAgICAgIGcubGluZUJldHdlZW4oLVcsIGR5LCAtdGhpcy5DUk9TU1dBTEtfRElTVCAtIDIwLCBkeSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHRoaXMuQ1JPU1NXQUxLX0RJU1QgKyAyMCwgZHksIFcsIGR5KTtcbiAgICB9XG5cbiAgICAvLyBEYXNoZWQgYmlrZSBsYW5lIG1hcmtlcnMgKHN1YnRsZSBjeWFuLXRlYWwpXG4gICAgZy5saW5lU3R5bGUoMS41LCAweDM4YmRmOCwgMC4zNSk7XG4gICAgZm9yIChsZXQgcG9zID0gLVcgKyAxNjsgcG9zIDwgVzsgcG9zICs9IDI4KSB7XG4gICAgICBpZiAoTWF0aC5hYnMocG9zKSA+IFIgKyAxOCkge1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHBvcywgLTg4LCBwb3MgKyAxNCwgLTg4KTtcbiAgICAgICAgZy5saW5lQmV0d2Vlbihwb3MsIDg4LCBwb3MgKyAxNCwgODgpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKC04OCwgcG9zLCAtODgsIHBvcyArIDE0KTtcbiAgICAgICAgZy5saW5lQmV0d2Vlbig4OCwgcG9zLCA4OCwgcG9zICsgMTQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENyaXNwIFplYnJhIENyb3Nzd2Fsa3MgKDQgc2lkZXMpXG4gICAgZy5maWxsU3R5bGUoMHhlMmU4ZjAsIDAuNzIpO1xuICAgIGNvbnN0IHN0cmlwZUNvdW50ID0gODtcbiAgICBjb25zdCBzdHJpcGVHYXAgPSAoUiAqIDEuODIpIC8gc3RyaXBlQ291bnQ7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdHJpcGVDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBvZmZzZXQgPSAtUiAqIDAuOTEgKyBpICogc3RyaXBlR2FwICsgNTtcbiAgICAgIC8vIE5vcnRoICYgU291dGggY3Jvc3N3YWxrc1xuICAgICAgZy5maWxsUmVjdChvZmZzZXQsIC10aGlzLkNST1NTV0FMS19ESVNUIC0gMTIsIHN0cmlwZUdhcCAqIDAuNTIsIDI0KTtcbiAgICAgIGcuZmlsbFJlY3Qob2Zmc2V0LCB0aGlzLkNST1NTV0FMS19ESVNUIC0gMTIsIHN0cmlwZUdhcCAqIDAuNTIsIDI0KTtcbiAgICAgIC8vIFdlc3QgJiBFYXN0IGNyb3Nzd2Fsa3NcbiAgICAgIGcuZmlsbFJlY3QoLXRoaXMuQ1JPU1NXQUxLX0RJU1QgLSAxMiwgb2Zmc2V0LCAyNCwgc3RyaXBlR2FwICogMC41Mik7XG4gICAgICBnLmZpbGxSZWN0KHRoaXMuQ1JPU1NXQUxLX0RJU1QgLSAxMiwgb2Zmc2V0LCAyNCwgc3RyaXBlR2FwICogMC41Mik7XG4gICAgfVxuXG4gICAgLy8gU3RvcCBsaW5lc1xuICAgIGcuZmlsbFN0eWxlKDB4ZjhmYWZjLCAwLjY1KTtcbiAgICBnLmZpbGxSZWN0KDYsIHRoaXMuQ1JPU1NXQUxLX0RJU1QgKyAxOCwgUiAtIDE0LCA0KTtcbiAgICBnLmZpbGxSZWN0KC1SICsgOCwgLXRoaXMuQ1JPU1NXQUxLX0RJU1QgLSAyMiwgUiAtIDE0LCA0KTtcbiAgICBnLmZpbGxSZWN0KC10aGlzLkNST1NTV0FMS19ESVNUIC0gMjIsIDYsIDQsIFIgLSAxNCk7XG4gICAgZy5maWxsUmVjdCh0aGlzLkNST1NTV0FMS19ESVNUICsgMTgsIC1SICsgOCwgNCwgUiAtIDE0KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NlbnNvck92ZXJsYXlzKCk6IHZvaWQge1xuICAgIGNvbnN0IHVuZGVyID0gdGhpcy5zZW5zb3JVbmRlckdmeDtcbiAgICBjb25zdCBvdmVyID0gdGhpcy5zZW5zb3JPdmVyR2Z4O1xuICAgIHVuZGVyLmNsZWFyKCk7XG4gICAgb3Zlci5jbGVhcigpO1xuXG4gICAgY29uc3Qgd0NhbSA9IHRoaXMud2VpZ2h0cy5jYW1lcmEgLyAxMDA7XG4gICAgY29uc3Qgd1JhZCA9IHRoaXMud2VpZ2h0cy5yYWRhciAvIDEwMDtcbiAgICBjb25zdCB3TGlkID0gdGhpcy53ZWlnaHRzLmxpZGFyIC8gMTAwO1xuICAgIGNvbnN0IHByb2YgPSB0aGlzLnNjZW5hcmlvLnNlbnNvcnM7XG5cbiAgICBjb25zdCBleCA9IHRoaXMuZWdvWDtcbiAgICBjb25zdCBleSA9IHRoaXMuZWdvWTtcblxuICAgIC8vIDEuIENvb3JkaW5hdGUgUmFkYXIgUGxvdHRlciBHcmlkIFJpbmdzIGNlbnRlcmVkIG9uIEVnbyBDYXJcbiAgICB1bmRlci5saW5lU3R5bGUoMSwgMHgzOGJkZjgsIDAuMTQpO1xuICAgIGZvciAoY29uc3QgciBvZiBbOTAsIDE3NSwgMjYwXSkge1xuICAgICAgdW5kZXIuc3Ryb2tlQ2lyY2xlKGV4LCBleSwgcik7XG4gICAgfVxuICAgIC8vIFN1YnRsZSBjcm9zc2hhaXJzXG4gICAgdW5kZXIubGluZVN0eWxlKDEsIDB4MzhiZGY4LCAwLjA4KTtcbiAgICB1bmRlci5saW5lQmV0d2VlbihleCAtIDI2MCwgZXksIGV4ICsgMjYwLCBleSk7XG4gICAgdW5kZXIubGluZUJldHdlZW4oZXgsIGV5IC0gMjYwLCBleCwgZXkgKyAyNjApO1xuXG4gICAgLy8gMi4gQ0FNRVJBIEZPUldBUkQgRlJVU1RVTSBDT05FIChDeWFuICMzOGJkZjgpXG4gICAgaWYgKHdDYW0gPiAwLjA1KSB7XG4gICAgICBjb25zdCBjYW1SYW5nZSA9IDExMCArIHByb2YuY2FtZXJhLmNsYXJpdHkgKiAxOTU7XG4gICAgICBjb25zdCBzcHJlYWQgPSAwLjUyOyAvLyByYWRpYW5zIGhhbGYtYW5nbGVcbiAgICAgIGNvbnN0IGNhbUFscGhhID0gTWF0aC5taW4oMC4yNCwgd0NhbSAqICgwLjA4ICsgcHJvZi5jYW1lcmEuY2xhcml0eSAqIDAuMTYpKTtcbiAgICAgIHVuZGVyLmZpbGxTdHlsZSgweDM4YmRmOCwgY2FtQWxwaGEpO1xuICAgICAgdW5kZXIuYmVnaW5QYXRoKCk7XG4gICAgICB1bmRlci5tb3ZlVG8oZXgsIGV5IC0gMTgpO1xuICAgICAgdW5kZXIubGluZVRvKGV4IC0gTWF0aC5zaW4oc3ByZWFkKSAqIGNhbVJhbmdlLCBleSAtIDE4IC0gTWF0aC5jb3Moc3ByZWFkKSAqIGNhbVJhbmdlKTtcbiAgICAgIHVuZGVyLmxpbmVUbyhleCArIE1hdGguc2luKHNwcmVhZCkgKiBjYW1SYW5nZSwgZXkgLSAxOCAtIE1hdGguY29zKHNwcmVhZCkgKiBjYW1SYW5nZSk7XG4gICAgICB1bmRlci5jbG9zZVBhdGgoKTtcbiAgICAgIHVuZGVyLmZpbGxQYXRoKCk7XG5cbiAgICAgIHVuZGVyLmxpbmVTdHlsZSgxLjUsIDB4MzhiZGY4LCBNYXRoLm1pbigwLjY1LCB3Q2FtICogMC41NSkpO1xuICAgICAgdW5kZXIubGluZUJldHdlZW4oZXgsIGV5IC0gMTgsIGV4IC0gTWF0aC5zaW4oc3ByZWFkKSAqIGNhbVJhbmdlLCBleSAtIDE4IC0gTWF0aC5jb3Moc3ByZWFkKSAqIGNhbVJhbmdlKTtcbiAgICAgIHVuZGVyLmxpbmVCZXR3ZWVuKGV4LCBleSAtIDE4LCBleCArIE1hdGguc2luKHNwcmVhZCkgKiBjYW1SYW5nZSwgZXkgLSAxOCAtIE1hdGguY29zKHNwcmVhZCkgKiBjYW1SYW5nZSk7XG4gICAgfVxuXG4gICAgLy8gMy4gUkFEQVIgUk9UQVRJTkcgU1dFRVAgQVJDIChBbWJlciAjZmJiZjI0KVxuICAgIGlmICh3UmFkID4gMC4wNSkge1xuICAgICAgY29uc3QgcmFkUmFuZ2UgPSAyNTA7XG4gICAgICBjb25zdCBzd2VlcEFscGhhID0gTWF0aC5taW4oMC4yMiwgd1JhZCAqIDAuMik7XG4gICAgICB1bmRlci5maWxsU3R5bGUoMHhmYmJmMjQsIHN3ZWVwQWxwaGEpO1xuICAgICAgdW5kZXIuc2xpY2UoZXgsIGV5LCByYWRSYW5nZSwgdGhpcy5yYWRhckFuZ2xlIC0gMC4zMiwgdGhpcy5yYWRhckFuZ2xlLCBmYWxzZSk7XG4gICAgICB1bmRlci5maWxsUGF0aCgpO1xuXG4gICAgICB1bmRlci5saW5lU3R5bGUoMS41LCAweGZiYmYyNCwgTWF0aC5taW4oMC43NSwgd1JhZCAqIDAuNjUpKTtcbiAgICAgIHVuZGVyLmxpbmVCZXR3ZWVuKFxuICAgICAgICBleCxcbiAgICAgICAgZXksXG4gICAgICAgIGV4ICsgTWF0aC5jb3ModGhpcy5yYWRhckFuZ2xlKSAqIHJhZFJhbmdlLFxuICAgICAgICBleSArIE1hdGguc2luKHRoaXMucmFkYXJBbmdsZSkgKiByYWRSYW5nZSxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gNC4gTElEQVIgMzYwXHUwMEIwIExBU0VSIFNDQU4gUklORyAoRW1lcmFsZCAjMzRkMzk5KVxuICAgIGlmICh3TGlkID4gMC4wNSkge1xuICAgICAgY29uc3QgcmluZ1IgPSAyNCArIHRoaXMubGlkYXJQdWxzZSAqIDI0NTtcbiAgICAgIGNvbnN0IHJpbmdBbHBoYSA9ICgxIC0gdGhpcy5saWRhclB1bHNlKSAqIHdMaWQgKiAwLjY1O1xuICAgICAgdW5kZXIubGluZVN0eWxlKDIsIDB4MzRkMzk5LCByaW5nQWxwaGEpO1xuICAgICAgdW5kZXIuc3Ryb2tlQ2lyY2xlKGV4LCBleSwgcmluZ1IpO1xuXG4gICAgICAvLyBDdXJiIHBvaW50LWNsb3VkIGRvdHMgYWxvbmcgaW50ZXJzZWN0aW9uIGNvcm5lcnNcbiAgICAgIGNvbnN0IGN1cmJBbHBoYSA9IHdMaWQgKiBNYXRoLm1heCgwLjIsIHByb2YubGlkYXIuY2xhcml0eSkgKiAwLjcyO1xuICAgICAgb3Zlci5maWxsU3R5bGUoMHgzNGQzOTksIGN1cmJBbHBoYSk7XG4gICAgICBjb25zdCBSID0gdGhpcy5ST0FEX0hBTEY7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEwOyBpKyspIHtcbiAgICAgICAgY29uc3QgZCA9IFIgKyAxMiArIGkgKiAxODtcbiAgICAgICAgb3Zlci5maWxsQ2lyY2xlKC1SLCAtZCwgMS44KTtcbiAgICAgICAgb3Zlci5maWxsQ2lyY2xlKFIsIC1kLCAxLjgpO1xuICAgICAgICBvdmVyLmZpbGxDaXJjbGUoLVIsIGQsIDEuOCk7XG4gICAgICAgIG92ZXIuZmlsbENpcmNsZShSLCBkLCAxLjgpO1xuICAgICAgICBvdmVyLmZpbGxDaXJjbGUoLWQsIC1SLCAxLjgpO1xuICAgICAgICBvdmVyLmZpbGxDaXJjbGUoZCwgLVIsIDEuOCk7XG4gICAgICAgIG92ZXIuZmlsbENpcmNsZSgtZCwgUiwgMS44KTtcbiAgICAgICAgb3Zlci5maWxsQ2lyY2xlKGQsIFIsIDEuOCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEJsaXp6YXJkIExpREFSIHNub3ctc2NhdHRlciBwb2ludCBub2lzZSFcbiAgICAgIGlmIChwcm9mLmxpZGFyLmdob3N0Tm9pc2UgPiAwLjQgJiYgd0xpZCA+IDAuMikge1xuICAgICAgICBjb25zdCBzY2F0dGVyQ291bnQgPSBNYXRoLmZsb29yKHdMaWQgKiBwcm9mLmxpZGFyLmdob3N0Tm9pc2UgKiA3NSk7XG4gICAgICAgIG92ZXIuZmlsbFN0eWxlKDB4MzRkMzk5LCAwLjc1KTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzY2F0dGVyQ291bnQ7IGkrKykge1xuICAgICAgICAgIGNvbnN0IGFuZyA9IChpICogMi4zOTk5NiArIHRoaXMucmFkYXJBbmdsZSAqIDMuMSkgJSAoTWF0aC5QSSAqIDIpO1xuICAgICAgICAgIGNvbnN0IGRpc3QgPSAyOCArICgoaSAqIDM3ICsgTWF0aC5mbG9vcih0aGlzLmxpZGFyUHVsc2UgKiAxNDApKSAlIDE3NSk7XG4gICAgICAgICAgb3Zlci5maWxsQ2lyY2xlKGV4ICsgTWF0aC5jb3MoYW5nKSAqIGRpc3QsIGV5ICsgTWF0aC5zaW4oYW5nKSAqIGRpc3QsIDIuMik7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA1LiBUcmFmZmljIExpZ2h0IEdhbnRyeSAmIENhbWVyYSBTaWduYWwgUmVjb2duaXRpb25cbiAgICBjb25zdCBsaWdodENvbG9yID1cbiAgICAgIHRoaXMudHJhZmZpY0xpZ2h0ID09PSAnR1JFRU4nID8gMHgyMmM1NWUgOiB0aGlzLnRyYWZmaWNMaWdodCA9PT0gJ1lFTExPVycgPyAweGZhY2MxNSA6IDB4ZWY0NDQ0O1xuICAgIG92ZXIuZmlsbFN0eWxlKDB4MGYxNzJhLCAwLjk1KTtcbiAgICBvdmVyLmZpbGxSb3VuZGVkUmVjdCgxMDgsIC0xNDgsIDEyLCAyNiwgMyk7XG4gICAgb3Zlci5maWxsU3R5bGUobGlnaHRDb2xvciwgMSk7XG4gICAgb3Zlci5maWxsQ2lyY2xlKDExNCwgLTEzNSwgNC41KTtcblxuICAgIGNvbnN0IGNhblJlYWRTaWduYWwgPSB3Q2FtID4gMC4yNSAmJiBwcm9mLmNhbWVyYS5jbGFyaXR5ID4gMC4zNTtcbiAgICB0aGlzLnNpZ25hbFRhZy5zZXRWaXNpYmxlKGNhblJlYWRTaWduYWwpO1xuICAgIGlmIChjYW5SZWFkU2lnbmFsKSB7XG4gICAgICBjb25zdCBjb25mID0gTWF0aC5yb3VuZChwcm9mLmNhbWVyYS5jbGFyaXR5ICogOTgpO1xuICAgICAgdGhpcy5zaWduYWxUYWcuc2V0VGV4dChgQ0FNIFNJRzogJHt0aGlzLnRyYWZmaWNMaWdodH0gJHtjb25mfSVgKTtcbiAgICAgIHRoaXMuc2lnbmFsVGFnLnNldENvbG9yKFxuICAgICAgICB0aGlzLnRyYWZmaWNMaWdodCA9PT0gJ0dSRUVOJyA/ICcjNGFkZTgwJyA6IHRoaXMudHJhZmZpY0xpZ2h0ID09PSAnWUVMTE9XJyA/ICcjZmFjYzE1JyA6ICcjZjg3MTcxJyxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gNi4gUGVyLUFjdG9yIFNlbnNvciBPdmVybGF5cyAmIEZ1c2VkIEthbG1hbiBGaWx0ZXIgVHJhY2tcbiAgICBmb3IgKGNvbnN0IGEgb2YgdGhpcy5hY3RvcnMpIHtcbiAgICAgIGNvbnN0IGRpc3RUb0VnbyA9IE1hdGguaHlwb3QoYS54IC0gZXgsIGEueSAtIGV5KTtcbiAgICAgIGNvbnN0IGluU2Vuc29yUmFuZ2UgPSBkaXN0VG9FZ28gPCAzMjA7XG5cbiAgICAgIC8vIDZhLiBDQU1FUkE6IENyaXNwIEN5YW4gQm91bmRpbmcgQm94XG4gICAgICBpZiAod0NhbSA+IDAuMTUgJiYgaW5TZW5zb3JSYW5nZSAmJiBkaXN0VG9FZ28gPCAxMTAgKyBwcm9mLmNhbWVyYS5jbGFyaXR5ICogMjMwKSB7XG4gICAgICAgIGNvbnN0IGJveEhhbGYgPSBhLnJhZGl1cyArIDc7XG4gICAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5taW4oMC45NSwgd0NhbSAqICgwLjI1ICsgcHJvZi5jYW1lcmEuY2xhcml0eSAqIDAuOCkpO1xuICAgICAgICBvdmVyLmxpbmVTdHlsZSgyLCAweDM4YmRmOCwgYWxwaGEpO1xuICAgICAgICBvdmVyLnN0cm9rZVJlY3QoYS5jYW1Cb3hYIC0gYm94SGFsZiwgYS5jYW1Cb3hZIC0gYm94SGFsZiwgYm94SGFsZiAqIDIsIGJveEhhbGYgKiAyKTtcblxuICAgICAgICBjb25zdCBzaG9ydE5hbWUgPSBhLmtpbmQgPT09ICdwZWRlc3RyaWFuJyA/ICdQRUQnIDogYS5raW5kID09PSAnY3ljbGlzdCcgPyAnQ1lDJyA6ICdDQVInO1xuICAgICAgICBhLmxhYmVsLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICAgIGEubGFiZWwuc2V0UG9zaXRpb24oYS5jYW1Cb3hYLCBhLmNhbUJveFkgLSBib3hIYWxmIC0gMyk7XG4gICAgICAgIGEubGFiZWwuc2V0VGV4dChgJHtzaG9ydE5hbWV9ICR7TWF0aC5yb3VuZChhLmNhbUNvbmYgKiAxMDApfSVgKTtcbiAgICAgICAgYS5sYWJlbC5zZXRBbHBoYShhbHBoYSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhLmxhYmVsLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfVxuXG4gICAgICAvLyA2Yi4gUkFEQVI6IEZ1enp5IEFtYmVyIEJsb2IgKyBHbG93aW5nIERvcHBsZXIgVmVsb2NpdHkgVmVjdG9yXG4gICAgICBpZiAod1JhZCA+IDAuMTUgJiYgaW5TZW5zb3JSYW5nZSkge1xuICAgICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWluKDAuOTIsIHdSYWQgKiBwcm9mLnJhZGFyLmNsYXJpdHkpO1xuICAgICAgICAvLyBDb2Fyc2UgcmFkYXIgYmxvYlxuICAgICAgICBvdmVyLmZpbGxTdHlsZSgweGZiYmYyNCwgYWxwaGEgKiAwLjIyKTtcbiAgICAgICAgb3Zlci5maWxsQ2lyY2xlKGEucmFkYXJYLCBhLnJhZGFyWSwgYS5yYWRpdXMgKyAxMCk7XG4gICAgICAgIG92ZXIubGluZVN0eWxlKDEuNSwgMHhmYmJmMjQsIGFscGhhICogMC43KTtcbiAgICAgICAgb3Zlci5zdHJva2VDaXJjbGUoYS5yYWRhclgsIGEucmFkYXJZLCBhLnJhZGl1cyArIDUpO1xuXG4gICAgICAgIC8vIERvcHBsZXIgVmVsb2NpdHkgVmVjdG9yIEFycm93XG4gICAgICAgIGNvbnN0IHZ4RHJhdyA9IGEudnggKiAwLjU1O1xuICAgICAgICBjb25zdCB2eURyYXcgPSBhLnZ5ICogMC41NTtcbiAgICAgICAgY29uc3QgdGlwWCA9IGEucmFkYXJYICsgdnhEcmF3O1xuICAgICAgICBjb25zdCB0aXBZID0gYS5yYWRhclkgKyB2eURyYXc7XG4gICAgICAgIG92ZXIubGluZVN0eWxlKDIuNSwgMHhmYmJmMjQsIGFscGhhKTtcbiAgICAgICAgb3Zlci5saW5lQmV0d2VlbihhLnJhZGFyWCwgYS5yYWRhclksIHRpcFgsIHRpcFkpO1xuXG4gICAgICAgIGNvbnN0IGFuZyA9IE1hdGguYXRhbjIodnlEcmF3LCB2eERyYXcpO1xuICAgICAgICBvdmVyLmxpbmVCZXR3ZWVuKHRpcFgsIHRpcFksIHRpcFggLSBNYXRoLmNvcyhhbmcgLSAwLjUpICogOCwgdGlwWSAtIE1hdGguc2luKGFuZyAtIDAuNSkgKiA4KTtcbiAgICAgICAgb3Zlci5saW5lQmV0d2Vlbih0aXBYLCB0aXBZLCB0aXBYIC0gTWF0aC5jb3MoYW5nICsgMC41KSAqIDgsIHRpcFkgLSBNYXRoLnNpbihhbmcgKyAwLjUpICogOCk7XG4gICAgICB9XG5cbiAgICAgIC8vIDZjLiBMSURBUjogRW1lcmFsZCAzRC1zdHlsZSBTaWxob3VldHRlIFBvaW50IENsb3VkXG4gICAgICBpZiAod0xpZCA+IDAuMTUgJiYgaW5TZW5zb3JSYW5nZSkge1xuICAgICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWluKDAuOTUsIHdMaWQgKiAoMC4yICsgcHJvZi5saWRhci5jbGFyaXR5ICogMC44KSk7XG4gICAgICAgIG92ZXIuZmlsbFN0eWxlKDB4MzRkMzk5LCBhbHBoYSk7XG4gICAgICAgIGNvbnN0IHNjYXR0ZXIgPSBwcm9mLmxpZGFyLmdob3N0Tm9pc2UgKiAxNjtcbiAgICAgICAgZm9yIChjb25zdCBwdCBvZiBhLmxpZGFyUG9pbnRzKSB7XG4gICAgICAgICAgY29uc3Qgc3ggPSBhLnggKyBwdC5keCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIHNjYXR0ZXI7XG4gICAgICAgICAgY29uc3Qgc3kgPSBhLnkgKyBwdC5keSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIHNjYXR0ZXI7XG4gICAgICAgICAgb3Zlci5maWxsQ2lyY2xlKHN4LCBzeSwgMi4yKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyA2ZC4gRlVTRUQgS0FMTUFOIFRSQUNLOiBVbmNlcnRhaW50eSBFbGxpcHNlICsgUHJlZGljdGVkIFRyYWplY3RvcnlcbiAgICAgIGlmIChpblNlbnNvclJhbmdlICYmIHdDYW0gKyB3UmFkICsgd0xpZCA+IDAuMTUpIHtcbiAgICAgICAgY29uc3QgdW5jID0gYS5rYWxtYW4udW5jZXJ0YWludHlQeDtcbiAgICAgICAgY29uc3QgdHJhY2tDb2xvciA9IHVuYyA8IDI2ID8gMHhjMDg0ZmMgOiB1bmMgPCA0NCA/IDB4ZmJiZjI0IDogMHhmODcxNzE7XG5cbiAgICAgICAgLy8gVW5jZXJ0YWludHkgRWxsaXBzZVxuICAgICAgICBvdmVyLmxpbmVTdHlsZSgyLCB0cmFja0NvbG9yLCAwLjg1KTtcbiAgICAgICAgb3Zlci5zdHJva2VFbGxpcHNlKGEua2FsbWFuLngsIGEua2FsbWFuLnksIHVuYyAqIDIsIHVuYyAqIDEuNTUpO1xuICAgICAgICBvdmVyLmZpbGxTdHlsZSh0cmFja0NvbG9yLCAwLjEyKTtcbiAgICAgICAgb3Zlci5maWxsRWxsaXBzZShhLmthbG1hbi54LCBhLmthbG1hbi55LCB1bmMgKiAyLCB1bmMgKiAxLjU1KTtcblxuICAgICAgICAvLyBDZW50cmFsIGZ1c2VkIGxvY2sgZGlhbW9uZFxuICAgICAgICBvdmVyLmZpbGxTdHlsZSgweGZmZmZmZiwgMC45NSk7XG4gICAgICAgIG92ZXIuZmlsbENpcmNsZShhLmthbG1hbi54LCBhLmthbG1hbi55LCAzLjUpO1xuXG4gICAgICAgIC8vIFByZWRpY3RlZCBUcmFqZWN0b3J5IFBhdGhcbiAgICAgICAgY29uc3QgZnV0dXJlUHRzID0gYS5rYWxtYW4uZ2V0UHJlZGljdGVkUGF0aCg1LCAwLjMyKTtcbiAgICAgICAgbGV0IHByZXZYID0gYS5rYWxtYW4ueDtcbiAgICAgICAgbGV0IHByZXZZID0gYS5rYWxtYW4ueTtcbiAgICAgICAgb3Zlci5saW5lU3R5bGUoMS42LCB0cmFja0NvbG9yLCAwLjcyKTtcbiAgICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCBmdXR1cmVQdHMubGVuZ3RoOyBrKyspIHtcbiAgICAgICAgICBjb25zdCBmcCA9IGZ1dHVyZVB0c1trXTtcbiAgICAgICAgICBvdmVyLmxpbmVCZXR3ZWVuKHByZXZYLCBwcmV2WSwgZnAueCwgZnAueSk7XG4gICAgICAgICAgb3Zlci5maWxsU3R5bGUodHJhY2tDb2xvciwgMC44NSAtIGsgKiAwLjE0KTtcbiAgICAgICAgICBvdmVyLmZpbGxDaXJjbGUoZnAueCwgZnAueSwgMi44IC0gayAqIDAuMyk7XG4gICAgICAgICAgcHJldlggPSBmcC54O1xuICAgICAgICAgIHByZXZZID0gZnAueTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDcuIEdob3N0IE9ic3RhY2xlcyAoRmFsc2UgUG9zaXRpdmVzIGNhdXNpbmcgUGhhbnRvbSBCcmFraW5nKVxuICAgIGZvciAoY29uc3QgZyBvZiB0aGlzLmdob3N0cykge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKGcudHRsICogMTQpO1xuICAgICAgY29uc3QgY29sID0gZy5zb3VyY2UgPT09ICdsaWRhcicgPyAweDM0ZDM5OSA6IGcuc291cmNlID09PSAnY2FtZXJhJyA/IDB4MzhiZGY4IDogMHhmODcxNzE7XG4gICAgICBvdmVyLmxpbmVTdHlsZSgyLjUsIDB4Zjg3MTcxLCBwdWxzZSk7XG4gICAgICBvdmVyLnN0cm9rZUNpcmNsZShnLngsIGcueSwgZy5yYWRpdXMpO1xuICAgICAgb3Zlci5maWxsU3R5bGUoY29sLCAwLjI1ICogcHVsc2UpO1xuICAgICAgb3Zlci5maWxsQ2lyY2xlKGcueCwgZy55LCBnLnJhZGl1cyAqIDAuOCk7XG4gICAgICAvLyBYIG1hcmsgaW5zaWRlIGdob3N0XG4gICAgICBvdmVyLmxpbmVCZXR3ZWVuKGcueCAtIDgsIGcueSAtIDgsIGcueCArIDgsIGcueSArIDgpO1xuICAgICAgb3Zlci5saW5lQmV0d2VlbihnLnggKyA4LCBnLnkgLSA4LCBnLnggLSA4LCBnLnkgKyA4KTtcbiAgICB9XG5cbiAgICAvLyA4LiBFZ28gVmVoaWNsZSBTdGF0dXMgR2xvdyAoQnJha2UgLyBZaWVsZCAvIE5lYXIgTWlzcylcbiAgICBpZiAodGhpcy5icmFrZUZsYXNoVGltZXIgPiAwIHx8IHRoaXMuZWdvU3RhdHVzID09PSAnUEhBTlRPTSBCUkFLRScpIHtcbiAgICAgIG92ZXIuZmlsbFN0eWxlKDB4ZWY0NDQ0LCAwLjMyKTtcbiAgICAgIG92ZXIuZmlsbENpcmNsZShleCwgZXksIDQ2KTtcbiAgICAgIG92ZXIubGluZVN0eWxlKDMsIDB4ZWY0NDQ0LCAwLjkpO1xuICAgICAgb3Zlci5zdHJva2VDaXJjbGUoZXgsIGV5LCA0Nik7XG4gICAgfSBlbHNlIGlmICh0aGlzLm5lYXJNaXNzRmxhc2hUaW1lciA+IDApIHtcbiAgICAgIG92ZXIuZmlsbFN0eWxlKDB4Zjk3MzE2LCAwLjMyKTtcbiAgICAgIG92ZXIuZmlsbENpcmNsZShleCwgZXksIDU0KTtcbiAgICAgIG92ZXIubGluZVN0eWxlKDMsIDB4Zjk3MzE2LCAwLjk1KTtcbiAgICAgIG92ZXIuc3Ryb2tlQ2lyY2xlKGV4LCBleSwgNTQpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5lZ29TdGF0dXMgPT09ICdZSUVMRElORycpIHtcbiAgICAgIG92ZXIubGluZVN0eWxlKDIsIDB4MzhiZGY4LCAwLjc1KTtcbiAgICAgIG92ZXIuc3Ryb2tlQ2lyY2xlKGV4LCBleSwgMzgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1dlYXRoZXIoKTogdm9pZCB7XG4gICAgY29uc3Qgd2cgPSB0aGlzLndlYXRoZXJHZng7XG4gICAgd2cuY2xlYXIoKTtcblxuICAgIGlmICh0aGlzLnNjZW5hcmlvLmlkID09PSAnc3VubnknKSByZXR1cm47XG5cbiAgICBpZiAodGhpcy5zY2VuYXJpby5pZCA9PT0gJ3JhaW4nKSB7XG4gICAgICB3Zy5saW5lU3R5bGUoMS40LCAweDkzYzVmZCwgMC40NSk7XG4gICAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy53ZWF0aGVyUGFydGljbGVzKSB7XG4gICAgICAgIHdnLmxpbmVCZXR3ZWVuKHAueCwgcC55LCBwLnggLSA0LCBwLnkgKyBwLnNpemUpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zY2VuYXJpby5pZCA9PT0gJ2ZvZycpIHtcbiAgICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLndlYXRoZXJQYXJ0aWNsZXMpIHtcbiAgICAgICAgd2cuZmlsbFN0eWxlKDB4Y2JkNWUxLCBwLmFscGhhKTtcbiAgICAgICAgd2cuZmlsbENpcmNsZShwLngsIHAueSwgcC5zaXplKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NlbmFyaW8uaWQgPT09ICdibGl6emFyZCcpIHtcbiAgICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLndlYXRoZXJQYXJ0aWNsZXMpIHtcbiAgICAgICAgd2cuZmlsbFN0eWxlKDB4ZTJlOGYwLCBwLmFscGhhKTtcbiAgICAgICAgd2cuZmlsbENpcmNsZShwLngsIHAueSwgcC5zaXplKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgeyBHbG9zc2FyeVRlcm0sIFNjZW5hcmlvQ29uZmlnLCBUdXRvcmlhbFN0ZXAsIFdlYXRoZXJUeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBTQ0VOQVJJT1M6IFNjZW5hcmlvQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ3N1bm55JyxcbiAgICBpbmRleDogMCxcbiAgICB0aXRsZTogJzEuIFN1bm55IEludGVyc2VjdGlvbicsXG4gICAgc2hvcnRUaXRsZTogJ1N1bm55IChUdXRvcmlhbCknLFxuICAgIHdlYXRoZXJMYWJlbDogJ0NMRUFSIFNVTicsXG4gICAgZHVyYXRpb25TZWM6IDQyLFxuICAgIGlzVHV0b3JpYWw6IHRydWUsXG4gICAgYnJpZWZpbmdIZWFkbGluZTogJ1dlbGNvbWUgdG8gdGhlIFNlbnNvciBGdXNpb24gQ29ja3BpdCEnLFxuICAgIGJyaWVmaW5nQm9keTpcbiAgICAgICdTZWxmLWRyaXZpbmcgY2FycyBjb21iaW5lIHRocmVlIGRpZmZlcmVudCBzZW5zb3JzXHUyMDE0Q2FtZXJhLCBSYWRhciwgYW5kIExpREFSXHUyMDE0dXNpbmcgYSBzbWFydCBtYXRoIGhlbHBlciBjYWxsZWQgYSBLYWxtYW4gRmlsdGVyLiBJbiBjbGVhciBzdW5zaGluZSwgYWxsIHRocmVlIHNlbnNvcnMgd29yayBncmVhdCEgRm9sbG93IHRoZSA0IHF1aWNrIHN0ZXBzIHRvIGxlYXJuIHdoYXQgZWFjaCBzZW5zb3Igc2Vlcy4nLFxuICAgIHJlYWxXb3JsZE5vdGU6XG4gICAgICAnUmVhbCBhdXRvbm9tb3VzIHRlc3QgdmVoaWNsZXMgYmxlbmQgZG96ZW5zIG9mIHNlbnNvciByZWFkaW5ncyBldmVyeSBzZWNvbmQgc28gbm8gc2luZ2xlIGdsaXRjaCBjYW4gZm9vbCB0aGUgY2FyLicsXG4gICAgcmVjb21tZW5kZWRIaW50OiAnRm9sbG93IHRoZSB0dXRvcmlhbCBzdGVwcywgdGhlbiBiYWxhbmNlIGFsbCB0aHJlZSBzZW5zb3JzICh+NjVcdTIwMTM4NSUpIHdpdGggc3RlYWR5IEthbG1hbiBzbW9vdGhpbmcgKH41NSUpLicsXG4gICAgaW5pdGlhbFdlaWdodHM6IHsgY2FtZXJhOiAxNSwgcmFkYXI6IDEwLCBsaWRhcjogMTAsIGthbG1hbjogMjUgfSxcbiAgICBzZW5zb3JzOiB7XG4gICAgICBjYW1lcmE6IHsgY2xhcml0eTogMC45OCwgZ2hvc3ROb2lzZTogMC4wMiwgc3RhdHVzTGFiZWw6ICdDUklTUCBSR0InLCBoZWFsdGg6ICdnb29kJyB9LFxuICAgICAgcmFkYXI6IHsgY2xhcml0eTogMC45MCwgZ2hvc3ROb2lzZTogMC4wNSwgc3RhdHVzTGFiZWw6ICdDTEVBUiBET1BQTEVSJywgaGVhbHRoOiAnZ29vZCcgfSxcbiAgICAgIGxpZGFyOiB7IGNsYXJpdHk6IDAuOTgsIGdob3N0Tm9pc2U6IDAuMDIsIHN0YXR1c0xhYmVsOiAnSElHSC1SRVMgM0QnLCBoZWFsdGg6ICdnb29kJyB9LFxuICAgIH0sXG4gICAgaWRlYWxLYWxtYW46IDU1LFxuICAgIHNwYXduSW50ZXJ2YWxTZWM6IDMuOCxcbiAgICBtYXhBY3RvcnM6IDQsXG4gICAgdGFrZWF3YXk6XG4gICAgICAnWW91IGZ1c2VkIENhbWVyYSBjb2xvciBib3hlcywgUmFkYXIgc3BlZWQgYXJyb3dzLCBhbmQgTGlEQVIgcG9pbnQgY2xvdWRzIGludG8gb25lIHN0ZWFkeSBLYWxtYW4gdHJhY2shJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncmFpbicsXG4gICAgaW5kZXg6IDEsXG4gICAgdGl0bGU6ICcyLiBSYWlueSBSdXNoIEhvdXInLFxuICAgIHNob3J0VGl0bGU6ICdSYWlueSBSdXNoJyxcbiAgICB3ZWF0aGVyTGFiZWw6ICdIRUFWWSBSQUlOJyxcbiAgICBkdXJhdGlvblNlYzogNDAsXG4gICAgaXNUdXRvcmlhbDogZmFsc2UsXG4gICAgYnJpZWZpbmdIZWFkbGluZTogJ1dldCBBc3BoYWx0IEdsYXJlICYgUmFpbmRyb3BzIScsXG4gICAgYnJpZWZpbmdCb2R5OlxuICAgICAgJ0hlYXZ5IHJhaW4gY3JlYXRlcyBzaGlueSByZWZsZWN0aW9ucyBvbiB0aGUgcm9hZCBhbmQgZHJvcGxldHMgb24gdGhlIGNhbWVyYSBsZW5zLiBJZiB5b3UgdHJ1c3QgdGhlIENhbWVyYSB0b28gbXVjaCByaWdodCBub3csIHNoaW55IHB1ZGRsZXMgY2FuIHRyaWNrIHRoZSBjYXIgaW50byBQaGFudG9tIEJyYWtpbmchIFR1cm4gQ2FtZXJhIGRvd24gYW5kIGxlYW4gb24gUmFkYXIgKyBMaURBUi4nLFxuICAgIHJlYWxXb3JsZE5vdGU6XG4gICAgICAnQXV0b21vdGl2ZSBtaWxsaW1ldGVyLXdhdmUgUmFkYXIgcGFzc2VzIHN0cmFpZ2h0IHRocm91Z2ggcmFpbmRyb3BzIGFuZCBkZXRlY3RzIG1vdmluZyBjeWNsaXN0cyBhbmQgY2FycyByZWxpYWJseS4nLFxuICAgIHJlY29tbWVuZGVkSGludDogJ0xvd2VyIENhbWVyYSAofjIwXHUyMDEzMzUlKSwgYm9vc3QgUmFkYXIgKH44NVx1MjAxMzk1JSkgYW5kIExpREFSICh+NzBcdTIwMTM4NSUpLCBLYWxtYW4gfjYwJS4nLFxuICAgIGluaXRpYWxXZWlnaHRzOiB7IGNhbWVyYTogODUsIHJhZGFyOiA0MCwgbGlkYXI6IDU1LCBrYWxtYW46IDQ1IH0sXG4gICAgc2Vuc29yczoge1xuICAgICAgY2FtZXJhOiB7IGNsYXJpdHk6IDAuNDUsIGdob3N0Tm9pc2U6IDAuNjgsIHN0YXR1c0xhYmVsOiAnR0xBUkUgLyBTVFJFQUtTJywgaGVhbHRoOiAnd2FybicgfSxcbiAgICAgIHJhZGFyOiB7IGNsYXJpdHk6IDAuOTYsIGdob3N0Tm9pc2U6IDAuMDQsIHN0YXR1c0xhYmVsOiAnUkFJTi1QSUVSQ0lORycsIGhlYWx0aDogJ2dvb2QnIH0sXG4gICAgICBsaWRhcjogeyBjbGFyaXR5OiAwLjgwLCBnaG9zdE5vaXNlOiAwLjE0LCBzdGF0dXNMYWJlbDogJ01JTk9SIFNQUkFZJywgaGVhbHRoOiAnZ29vZCcgfSxcbiAgICB9LFxuICAgIGlkZWFsS2FsbWFuOiA2MCxcbiAgICBzcGF3bkludGVydmFsU2VjOiAzLjEsXG4gICAgbWF4QWN0b3JzOiA1LFxuICAgIHRha2Vhd2F5OlxuICAgICAgJ1R1cm5pbmcgZG93biB0aGUgZ2xhcmUtcHJvbmUgQ2FtZXJhIGFuZCB0cnVzdGluZyBSYWRhciBrZXB0IHRoZSBjYXIgY3J1aXNpbmcgc21vb3RobHkgd2l0aG91dCBwaGFudG9tIHN0b3BzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZvZycsXG4gICAgaW5kZXg6IDIsXG4gICAgdGl0bGU6ICczLiBEZW5zZSBGb2cgQ3Jvc3NpbmcnLFxuICAgIHNob3J0VGl0bGU6ICdEZW5zZSBGb2cnLFxuICAgIHdlYXRoZXJMYWJlbDogJ0RFTlNFIEZPRycsXG4gICAgZHVyYXRpb25TZWM6IDQyLFxuICAgIGlzVHV0b3JpYWw6IGZhbHNlLFxuICAgIGJyaWVmaW5nSGVhZGxpbmU6ICdaZXJvIFZpc2liaWxpdHkgZm9yIENhbWVyYXMhJyxcbiAgICBicmllZmluZ0JvZHk6XG4gICAgICAnVGhpY2sgZm9nIGJsaW5kcyByZWd1bGFyIG9wdGljYWwgY2FtZXJhc1x1MjAxNGp1c3QgbGlrZSB3aGVuIHlvdSB0cnkgdG8gbG9vayB0aHJvdWdoIGEgc3RlYW15IGJhdGhyb29tIG1pcnJvci4gVHJ1c3RpbmcgYSBibGluZGVkIENhbWVyYSBjYXVzZXMgZ2hvc3QgZGV0ZWN0aW9ucyBhbmQgbWlzc2VkIHBlZGVzdHJpYW5zISBSZWx5IG9uIFJhZGFyIGFuZCBMaURBUiBpbnN0ZWFkLicsXG4gICAgcmVhbFdvcmxkTm90ZTpcbiAgICAgICdCZWNhdXNlIGZvZyBzY2F0dGVycyB2aXNpYmxlIGxpZ2h0IG11Y2ggbW9yZSB0aGFuIGxvbmctd2F2ZWxlbmd0aCByYWRpbyB3YXZlcywgUmFkYXIgcmVtYWlucyB0aGUgYmFja2JvbmUgb2YgZm9nZ3kgaGlnaHdheSBkcml2aW5nLicsXG4gICAgcmVjb21tZW5kZWRIaW50OiAnRHJvcCBDYW1lcmEgbG93ICh+MFx1MjAxMzE1JSksIG1heGltaXplIFJhZGFyICh+OTAlKSAmIExpREFSICh+ODAlKSwgS2FsbWFuIH42MiUuJyxcbiAgICBpbml0aWFsV2VpZ2h0czogeyBjYW1lcmE6IDgwLCByYWRhcjogMzUsIGxpZGFyOiA0MCwga2FsbWFuOiA0MCB9LFxuICAgIHNlbnNvcnM6IHtcbiAgICAgIGNhbWVyYTogeyBjbGFyaXR5OiAwLjE0LCBnaG9zdE5vaXNlOiAwLjg2LCBzdGF0dXNMYWJlbDogJ0JMSU5ERUQgQlkgRk9HJywgaGVhbHRoOiAnYmFkJyB9LFxuICAgICAgcmFkYXI6IHsgY2xhcml0eTogMC45NSwgZ2hvc3ROb2lzZTogMC4wNSwgc3RhdHVzTGFiZWw6ICdGT0ctUElFUkNJTkcnLCBoZWFsdGg6ICdnb29kJyB9LFxuICAgICAgbGlkYXI6IHsgY2xhcml0eTogMC43NiwgZ2hvc3ROb2lzZTogMC4xNSwgc3RhdHVzTGFiZWw6ICdNSUQtUkFOR0UgT0snLCBoZWFsdGg6ICdnb29kJyB9LFxuICAgIH0sXG4gICAgaWRlYWxLYWxtYW46IDYyLFxuICAgIHNwYXduSW50ZXJ2YWxTZWM6IDMuMCxcbiAgICBtYXhBY3RvcnM6IDUsXG4gICAgdGFrZWF3YXk6XG4gICAgICAnRXZlbiBpbiB0aGljayBmb2cgd2hlcmUgY2FtZXJhcyBmYWlsLCBmdXNpbmcgUmFkYXIgdmVsb2NpdHkgd2l0aCBMaURBUiBnZW9tZXRyeSB0cmFja2VkIGV2ZXJ5IHBlZGVzdHJpYW4gc2FmZWx5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2JsaXp6YXJkJyxcbiAgICBpbmRleDogMyxcbiAgICB0aXRsZTogJzQuIEJsaXp6YXJkIC8gSGVhdnkgU25vdycsXG4gICAgc2hvcnRUaXRsZTogJ0JsaXp6YXJkJyxcbiAgICB3ZWF0aGVyTGFiZWw6ICdCTElaWkFSRCcsXG4gICAgZHVyYXRpb25TZWM6IDQ1LFxuICAgIGlzVHV0b3JpYWw6IGZhbHNlLFxuICAgIGJyaWVmaW5nSGVhZGxpbmU6ICdMaURBUiBQb2ludC1DbG91ZCBTY2F0dGVyIScsXG4gICAgYnJpZWZpbmdCb2R5OlxuICAgICAgJ0hlYXZ5IGZhbGxpbmcgc25vd2ZsYWtlcyBib3VuY2UgTGlEQVIgbGFzZXIgcHVsc2VzIHJpZ2h0IGJhY2sgdG8gdGhlIHJvb2YgZG9tZSwgZmlsbGluZyB0aGUgc2NyZWVuIHdpdGggZmFsc2Ugc25vdy1jbG91ZCBlY2hvZXMhIElmIExpREFSIHN0YXlzIGhpZ2gsIHRoZSBjYXIgd2lsbCBzbGFtIHRoZSBicmFrZXMgZm9yIHNub3dmbGFrZXMuIERpYWwgTGlEQVIgd2F5IGRvd24gYW5kIGZ1c2UgUmFkYXIgKyBDYW1lcmEhJyxcbiAgICByZWFsV29ybGROb3RlOlxuICAgICAgJ0VuZ2luZWVycyB1c2Ugd2VhdGhlci1hZGFwdGl2ZSBzZW5zb3IgZnVzaW9uIGFuZCBLYWxtYW4gZmlsdGVyaW5nIHRvIGlnbm9yZSBzbm93Zmxha2UgcmVmbGVjdGlvbnMgd2hpbGUga2VlcGluZyBmYXN0IGN5Y2xpc3RzIHRyYWNrZWQuJyxcbiAgICByZWNvbW1lbmRlZEhpbnQ6ICdEcm9wIExpREFSIGxvdyAofjVcdTIwMTMyMCUpLCBib29zdCBSYWRhciAofjk1JSkgKyBtb2RlcmF0ZSBDYW1lcmEgKH41NVx1MjAxMzcwJSksIEthbG1hbiB+NjglLicsXG4gICAgaW5pdGlhbFdlaWdodHM6IHsgY2FtZXJhOiA0MCwgcmFkYXI6IDQ1LCBsaWRhcjogOTIsIGthbG1hbjogMzUgfSxcbiAgICBzZW5zb3JzOiB7XG4gICAgICBjYW1lcmE6IHsgY2xhcml0eTogMC42OCwgZ2hvc3ROb2lzZTogMC4yMiwgc3RhdHVzTGFiZWw6ICdDTE9TRSBSQU5HRSBPSycsIGhlYWx0aDogJ3dhcm4nIH0sXG4gICAgICByYWRhcjogeyBjbGFyaXR5OiAwLjk1LCBnaG9zdE5vaXNlOiAwLjA2LCBzdGF0dXNMYWJlbDogJ1NOT1ctUElFUkNJTkcnLCBoZWFsdGg6ICdnb29kJyB9LFxuICAgICAgbGlkYXI6IHsgY2xhcml0eTogMC4yMiwgZ2hvc3ROb2lzZTogMC45Miwgc3RhdHVzTGFiZWw6ICdTTk9XIFNDQVRURVIhJywgaGVhbHRoOiAnYmFkJyB9LFxuICAgIH0sXG4gICAgaWRlYWxLYWxtYW46IDY4LFxuICAgIHNwYXduSW50ZXJ2YWxTZWM6IDIuOCxcbiAgICBtYXhBY3RvcnM6IDYsXG4gICAgdGFrZWF3YXk6XG4gICAgICAnTWFzdGVyIGVuZ2luZWVyISBZb3UgY3V0IG5vaXN5IExpREFSIHNub3ctc2NhdHRlciBhbmQgYmFsYW5jZWQgUmFkYXIsIENhbWVyYSwgYW5kIEthbG1hbiBzbW9vdGhpbmcgdGhyb3VnaCBhIGJsaXp6YXJkLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgU0NFTkFSSU9fQllfSUQ6IFJlY29yZDxXZWF0aGVyVHlwZSwgU2NlbmFyaW9Db25maWc+ID0ge1xuICBzdW5ueTogU0NFTkFSSU9TWzBdLFxuICByYWluOiBTQ0VOQVJJT1NbMV0sXG4gIGZvZzogU0NFTkFSSU9TWzJdLFxuICBibGl6emFyZDogU0NFTkFSSU9TWzNdLFxufTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIGlkOiAnY2FtZXJhJyxcbiAgICBzdGVwTnVtYmVyOiAxLFxuICAgIHRpdGxlOiAnU3RlcCAxIG9mIDQ6IENhbWVyYSBCb3VuZGluZyBCb3hlcycsXG4gICAgaW5zdHJ1Y3Rpb246XG4gICAgICAnRHJhZyB0aGUgQ0FNRVJBIHNsaWRlciBhYm92ZSA2NSUgdG8gbG9jayBjb2xvciBib3VuZGluZyBib3hlcyBvbnRvIHBlZGVzdHJpYW5zLCBjeWNsaXN0cywgYW5kIHRyYWZmaWMgbGlnaHRzLicsXG4gICAgY29uY2VwdFRlcm1JZDogJ2JvdW5kaW5nX2JveCcsXG4gICAgaGlnaGxpZ2h0U2xpZGVyOiAnY2FtZXJhJyxcbiAgICBjaGVja0NvbXBsZXRlOiAodykgPT4gdy5jYW1lcmEgPj0gNjUsXG4gICAgc3VjY2Vzc1RleHQ6ICdOaWNlISBDeWFuIGJvdW5kaW5nIGJveGVzIG5vdyBjbGFzc2lmeSBldmVyeSB3YWxrZXIsIGN5Y2xpc3QsIGFuZCBzaWduYWwuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncmFkYXInLFxuICAgIHN0ZXBOdW1iZXI6IDIsXG4gICAgdGl0bGU6ICdTdGVwIDIgb2YgNDogUmFkYXIgVmVsb2NpdHkgVmVjdG9ycycsXG4gICAgaW5zdHJ1Y3Rpb246XG4gICAgICAnTm93IHJhaXNlIHRoZSBSQURBUiBzbGlkZXIgYWJvdmUgNjUlIHRvIG1lYXN1cmUgZXhhY3Qgc3BlZWQgYW5kIGRpcmVjdGlvbiBhcnJvd3NcdTIwMTRldmVuIHRocm91Z2ggYmFkIHdlYXRoZXIuJyxcbiAgICBjb25jZXB0VGVybUlkOiAnZG9wcGxlcl9yYWRhcicsXG4gICAgaGlnaGxpZ2h0U2xpZGVyOiAncmFkYXInLFxuICAgIGNoZWNrQ29tcGxldGU6ICh3KSA9PiB3LnJhZGFyID49IDY1LFxuICAgIHN1Y2Nlc3NUZXh0OiAnTG9ja2VkIGluISBHbG93aW5nIGFtYmVyIHZlbG9jaXR5IGFycm93cyBzaG93IHdoZXJlIGVhY2ggdGFyZ2V0IGlzIGhlYWRpbmcuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGlkYXInLFxuICAgIHN0ZXBOdW1iZXI6IDMsXG4gICAgdGl0bGU6ICdTdGVwIDMgb2YgNDogTGlEQVIgM0QgUG9pbnQgQ2xvdWRzJyxcbiAgICBpbnN0cnVjdGlvbjpcbiAgICAgICdTbGlkZSBMSURBUiBhYm92ZSA2NSUgdG8gcGFpbnQgZXhhY3QgZW1lcmFsZCBsYXNlciBwb2ludC1jbG91ZHMgYXJvdW5kIGV2ZXJ5IG9iamVjdCBhbmQgY3VyYi4nLFxuICAgIGNvbmNlcHRUZXJtSWQ6ICdwb2ludF9jbG91ZCcsXG4gICAgaGlnaGxpZ2h0U2xpZGVyOiAnbGlkYXInLFxuICAgIGNoZWNrQ29tcGxldGU6ICh3KSA9PiB3LmxpZGFyID49IDY1LFxuICAgIHN1Y2Nlc3NUZXh0OiAnQXdlc29tZSEgQ3Jpc3AgbGFzZXIgZG90cyBtYXAgZXhhY3QgZGlzdGFuY2VzIHRvIHRoZSBjZW50aW1ldGVyLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2thbG1hbicsXG4gICAgc3RlcE51bWJlcjogNCxcbiAgICB0aXRsZTogJ1N0ZXAgNCBvZiA0OiBLYWxtYW4gRmlsdGVyIEZ1c2lvbicsXG4gICAgaW5zdHJ1Y3Rpb246XG4gICAgICAnU2V0IEtBTE1BTiBTTU9PVEhJTkcgYmV0d2VlbiA0NSUgYW5kIDc1JSB0byBtZXJnZSBhbGwgdGhyZWUgc2Vuc29ycyBpbnRvIG9uZSB0aWdodCwgc3RlYWR5IHByZWRpY3RlZCB0cmFjayEnLFxuICAgIGNvbmNlcHRUZXJtSWQ6ICdrYWxtYW5fZmlsdGVyJyxcbiAgICBoaWdobGlnaHRTbGlkZXI6ICdrYWxtYW4nLFxuICAgIGNoZWNrQ29tcGxldGU6ICh3KSA9PiB3LmthbG1hbiA+PSA0NSAmJiB3LmthbG1hbiA8PSA3NSxcbiAgICBzdWNjZXNzVGV4dDogJ0NhbGlicmF0aW9uIGNvbXBsZXRlISBXYXRjaCB0aGUgdmlvbGV0IHVuY2VydGFpbnR5IGVsbGlwc2Ugc2hyaW5rIGFzIHNlbnNvcnMgYWdyZWUuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9URVJNUzogR2xvc3NhcnlUZXJtW10gPSBbXG4gIHtcbiAgICBpZDogJ3NlbnNvcl9mdXNpb24nLFxuICAgIHRlcm06ICdTZW5zb3IgRnVzaW9uJyxcbiAgICBiYWRnZUNvbG9yOiAnI2MwODRmYycsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0NvbWJpbmluZyBpbmZvcm1hdGlvbiBmcm9tIG11bHRpcGxlIHNlbnNvcnMgKGxpa2UgQ2FtZXJhLCBSYWRhciwgYW5kIExpREFSKSB0byBjcmVhdGUgb25lIHBpY3R1cmUgdGhhdCBpcyBzbWFydGVyIGFuZCBzYWZlciB0aGFuIGFueSBzaW5nbGUgc2Vuc29yIGFsb25lLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdMaWtlIGNyb3NzaW5nIGEgc3RyZWV0IHVzaW5nIGJvdGggeW91ciBleWVzICh0byBzZWUgY2FycykgYW5kIHlvdXIgZWFycyAodG8gaGVhciBhbiBlbmdpbmUgYXJvdW5kIGEgY29ybmVyKS4nLFxuICAgIGluR2FtZVRpcDpcbiAgICAgICdHaXZlIGhpZ2hlciB3ZWlnaHQgdG8gc2Vuc29ycyB0aGF0IGFyZSBjbGVhciBpbiB0aGUgY3VycmVudCB3ZWF0aGVyLCBhbmQgdHVybiBkb3duIG5vaXN5IHNlbnNvcnMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAna2FsbWFuX2ZpbHRlcicsXG4gICAgdGVybTogJ0thbG1hbiBGaWx0ZXInLFxuICAgIGJhZGdlQ29sb3I6ICcjYTg1NWY3JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBjbGV2ZXIgbWF0aCByZWNpcGUgdGhhdCBwcmVkaWN0cyB3aGVyZSBhIG1vdmluZyBvYmplY3Qgd2lsbCBiZSBuZXh0LCB0aGVuIGdlbnRseSBjb3JyZWN0cyB0aGF0IGd1ZXNzIHVzaW5nIG5ldyBub2lzeSBzZW5zb3IgcmVhZGluZ3MuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0xpa2UgY2F0Y2hpbmcgYSBmcmlzYmVlIGluIHRoZSB3aW5kXHUyMDE0eW91ciBicmFpbiBwcmVkaWN0cyBpdHMgcGF0aCBpbnN0ZWFkIG9mIGplcmtpbmcgeW91ciBoYW5kIGF0IGV2ZXJ5IHRpbnkgd29iYmxlLicsXG4gICAgaW5HYW1lVGlwOlxuICAgICAgJ0tlZXAgS2FsbWFuIFNtb290aGluZyBhcm91bmQgNTBcdTIwMTM3MCU6IHRvbyBsb3cgZ2V0cyBqdW1weSAocGhhbnRvbSBicmFrZXMpOyB0b28gaGlnaCBsYWdzIGJlaGluZCBmYXN0IGN5Y2xpc3RzIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BoYW50b21fYnJha2luZycsXG4gICAgdGVybTogJ1BoYW50b20gQnJha2luZycsXG4gICAgYmFkZ2VDb2xvcjogJyNmODcxNzEnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdXaGVuIGEgc2VsZi1kcml2aW5nIGNhciBzbGFtcyBvbiB0aGUgYnJha2VzIGZvciBhIFwiZ2hvc3RcIiBvYnN0YWNsZSB0aGF0IGlzIG5vdCBhY3R1YWxseSB0aGVyZVx1MjAxNHVzdWFsbHkgY2F1c2VkIGJ5IGdsYXJlLCBmb2csIG9yIHNub3dmbGFrZSBzZW5zb3Igbm9pc2UuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0xpa2UgZmxpbmNoaW5nIGF0IGEgc2hhZG93IG9uIGEgd2FsbCB0aGlua2luZyBpdCB3YXMgYSBidWcuJyxcbiAgICBpbkdhbWVUaXA6XG4gICAgICAnTG93ZXIgYW55IHNlbnNvciBzaG93aW5nIGEgeWVsbG93L3JlZCBub2lzZSB3YXJuaW5nIHNvIGZhbHNlIGdob3N0IGVjaG9lcyBkbyBub3QgdHJpZ2dlciBlbWVyZ2VuY3kgc3RvcHMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYm91bmRpbmdfYm94JyxcbiAgICB0ZXJtOiAnQm91bmRpbmcgQm94IChDYW1lcmEpJyxcbiAgICBiYWRnZUNvbG9yOiAnIzM4YmRmOCcsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgY29sb3JlZCByZWN0YW5nbGUgYW4gQUkgY2FtZXJhIGRyYXdzIGFyb3VuZCBvYmplY3RzIGl0IHJlY29nbml6ZXMsIGFsb25nIHdpdGggYSBsYWJlbCBsaWtlIFwiUGVkZXN0cmlhblwiIG9yIFwiVHJhZmZpYyBMaWdodDogR3JlZW5cIi4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnTGlrZSBkcmF3aW5nIGEgaGlnaGxpZ2h0ZXIgZnJhbWUgYXJvdW5kIGV2ZXJ5IHBlcnNvbiBpbiBhIGNsYXNzIHBob3RvIHNvIHlvdSBjYW4gY291bnQgdGhlbS4nLFxuICAgIGluR2FtZVRpcDpcbiAgICAgICdDYW1lcmFzIHJlYWQgY29sb3JzIGFuZCBzaGFwZXMgYmVzdCBpbiBzdW5ueSB3ZWF0aGVyLCBidXQgc3RydWdnbGUgd2l0aCByYWluIGdsYXJlIGFuZCBkZW5zZSBmb2cuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZG9wcGxlcl9yYWRhcicsXG4gICAgdGVybTogJ0RvcHBsZXIgUmFkYXInLFxuICAgIGJhZGdlQ29sb3I6ICcjZmJiZjI0JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSByYWRpby13YXZlIHNlbnNvciB0aGF0IGJvdW5jZXMgaW52aXNpYmxlIHB1bHNlcyBvZmYgb2JqZWN0cyB0byBtZWFzdXJlIHRoZWlyIGV4YWN0IHNwZWVkIGFuZCBkaXJlY3Rpb24sIGV2ZW4gdGhyb3VnaCByYWluLCBmb2csIGFuZCBzbm93LicsXG4gICAgYW5hbG9neTpcbiAgICAgICdMaWtlIGhlYXJpbmcgYW4gYW1idWxhbmNlIHNpcmVuIGNoYW5nZSBwaXRjaCBhcyBpdCB6b29tcyBwYXN0XHUyMDE0cmFkYXIgdXNlcyB0aGF0IHNhbWUgRG9wcGxlciBzaGlmdCB3aXRoIHJhZGlvIHdhdmVzLicsXG4gICAgaW5HYW1lVGlwOlxuICAgICAgJ1JhZGFyIGlzIHlvdXIgbW9zdCByZWxpYWJsZSBhbGwtd2VhdGhlciBwYXJ0bmVyLCB0aG91Z2ggaXRzIHNoYXBlIG91dGxpbmUgaXMgZnV6emllciB0aGFuIExpREFSLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BvaW50X2Nsb3VkJyxcbiAgICB0ZXJtOiAnUG9pbnQgQ2xvdWQgKExpREFSKScsXG4gICAgYmFkZ2VDb2xvcjogJyMzNGQzOTknLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdUaG91c2FuZHMgb2YgdGlueSBsYXNlci1tZWFzdXJlZCAzRCBkb3RzIHRoYXQgdHJhY2UgdGhlIGV4YWN0IHNoYXBlIGFuZCBkaXN0YW5jZSBvZiBjYXJzLCBjeWNsaXN0cywgYW5kIGN1cmJzLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdMaWtlIHRyYWNpbmcgYW4gaW52aXNpYmxlIHN0YXR1ZSBieSB0YXBwaW5nIGl0IHdpdGggdGhvdXNhbmRzIG9mIGdsb3dpbmcgcGlucyB0byByZXZlYWwgaXRzIGV4YWN0IHNoYXBlLicsXG4gICAgaW5HYW1lVGlwOlxuICAgICAgJ0xpREFSIGlzIHJhem9yLXNoYXJwIGluIHN1biBhbmQgZm9nLCBidXQgaGVhdnkgc25vd2ZsYWtlcyByZWZsZWN0IHRoZSBsYXNlciBiZWFtcyBhbmQgY3JlYXRlIHNjYXR0ZXIgbm9pc2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndW5jZXJ0YWludHlfZWxsaXBzZScsXG4gICAgdGVybTogJ1VuY2VydGFpbnR5IEVsbGlwc2UnLFxuICAgIGJhZGdlQ29sb3I6ICcjZTg3OWY5JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnVGhlIGdsb3dpbmcgb3ZhbCBhcm91bmQgYSB0cmFja2VkIHRhcmdldCBzaG93aW5nIGhvdyBzdXJlIHRoZSBjb21wdXRlciBpcyBhYm91dCBpdHMgZXhhY3QgcG9zaXRpb24uIFNtYWxsIG92YWwgPSBoaWdoIGNvbmZpZGVuY2U7IGJpZyBvdmFsID0gbm9pc3kgZ3Vlc3MuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0xpa2UgYSB3ZWF0aGVyIGZvcmVjYXN0IGNvbmVcdTIwMTR3aGVuIGRhdGEgaXMgY2xlYXIsIHRoZSBjb25lIGlzIG5hcnJvdzsgd2hlbiBub2lzeSwgaXQgc3ByZWFkcyB3aWRlLicsXG4gICAgaW5HYW1lVGlwOlxuICAgICAgJ1dhdGNoIHRoZSB2aW9sZXQgb3ZhbCBhcm91bmQgcGVkZXN0cmlhbnM6IHR1bmUgeW91ciBzbGlkZXJzIHVudGlsIGl0IHNocmlua3MgdGlnaHRseSBhcm91bmQgdGhlbSEnLFxuICB9LFxuXTtcbiIsICIvKipcbiAqIExpZ2h0d2VpZ2h0IDJEIENvbnN0YW50LVZlbG9jaXR5IEthbG1hbiBGaWx0ZXIgZm9yIGVkdWNhdGlvbmFsIHNlbnNvciBmdXNpb24uXG4gKiBUcmFja3MgW3gsIHksIHZ4LCB2eV0gYW5kIHNjYWxhciBwb3NpdGlvbi92ZWxvY2l0eSB1bmNlcnRhaW50eSB2YXJpYW5jZS5cbiAqL1xuZXhwb3J0IGNsYXNzIEthbG1hblRyYWNrMkQge1xuICBwdWJsaWMgeDogbnVtYmVyO1xuICBwdWJsaWMgeTogbnVtYmVyO1xuICBwdWJsaWMgdng6IG51bWJlcjtcbiAgcHVibGljIHZ5OiBudW1iZXI7XG4gIC8qKiBQb3NpdGlvbiB1bmNlcnRhaW50eSByYWRpdXMgaW4gd29ybGQgcGl4ZWxzICovXG4gIHB1YmxpYyB1bmNlcnRhaW50eVB4OiBudW1iZXI7XG4gIC8qKiBWZWxvY2l0eSB1bmNlcnRhaW50eSAqL1xuICBwdWJsaWMgdmVsVW5jZXJ0YWludHk6IG51bWJlcjtcblxuICBjb25zdHJ1Y3Rvcih4OiBudW1iZXIsIHk6IG51bWJlciwgdng6IG51bWJlciwgdnk6IG51bWJlcikge1xuICAgIHRoaXMueCA9IHg7XG4gICAgdGhpcy55ID0geTtcbiAgICB0aGlzLnZ4ID0gdng7XG4gICAgdGhpcy52eSA9IHZ5O1xuICAgIHRoaXMudW5jZXJ0YWludHlQeCA9IDM4O1xuICAgIHRoaXMudmVsVW5jZXJ0YWludHkgPSA0MDtcbiAgfVxuXG4gIC8qKlxuICAgKiBQcmVkaWN0IG5leHQgc3RhdGUgZm9yd2FyZCBieSBkdCBzZWNvbmRzLlxuICAgKiBzbW9vdGhpbmcwMTogMCAobG93IHNtb290aGluZyAvIGhpZ2ggcHJvY2VzcyBub2lzZSkgLi4gMSAoaGlnaCBzbW9vdGhpbmcgLyBzbHVnZ2lzaCB0cnVzdCBpbiBtb2RlbClcbiAgICovXG4gIHB1YmxpYyBwcmVkaWN0KGR0OiBudW1iZXIsIHNtb290aGluZzAxOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnggKz0gdGhpcy52eCAqIGR0O1xuICAgIHRoaXMueSArPSB0aGlzLnZ5ICogZHQ7XG5cbiAgICAvLyBQcm9jZXNzIG5vaXNlIGdyb3dzIGZhc3RlciB3aGVuIHNtb290aGluZyBpcyBsb3c7IHN0YXlzIHNtYWxsIHdoZW4gc21vb3RoaW5nIGlzIGhpZ2hcbiAgICBjb25zdCBwcm9jZXNzUSA9ICgxLjE1IC0gc21vb3RoaW5nMDEgKiAwLjkyKSAqIDMyO1xuICAgIHRoaXMudW5jZXJ0YWludHlQeCA9IE1hdGgubWluKDk1LCBNYXRoLnNxcnQodGhpcy51bmNlcnRhaW50eVB4ICogdGhpcy51bmNlcnRhaW50eVB4ICsgcHJvY2Vzc1EgKiBkdCAqIDI4KSk7XG4gICAgdGhpcy52ZWxVbmNlcnRhaW50eSA9IE1hdGgubWluKDEyMCwgdGhpcy52ZWxVbmNlcnRhaW50eSArIHByb2Nlc3NRICogZHQgKiAwLjgpO1xuICB9XG5cbiAgLyoqXG4gICAqIEZ1c2UgYSB3ZWlnaHRlZCBub2lzeSBtZWFzdXJlbWVudCAobWVhc1gsIG1lYXNZLCBtZWFzVngsIG1lYXNWeSkgd2l0aCBtZWFzdXJlbWVudCBub2lzZSBSLlxuICAgKiBzbW9vdGhpbmcwMSBjb250cm9scyB0aGUgS2FsbWFuIEdhaW4gYmFsYW5jZSBiZXR3ZWVuIHRydXN0aW5nIHRoZSBwcmVkaWN0aW9uIHZzLiBuZXcgbWVhc3VyZW1lbnRzLlxuICAgKi9cbiAgcHVibGljIHVwZGF0ZShcbiAgICBtZWFzWDogbnVtYmVyLFxuICAgIG1lYXNZOiBudW1iZXIsXG4gICAgbWVhc1Z4OiBudW1iZXIsXG4gICAgbWVhc1Z5OiBudW1iZXIsXG4gICAgbWVhc05vaXNlUHg6IG51bWJlcixcbiAgICBoYXNWZWxvY2l0eU1lYXN1cmVtZW50OiBib29sZWFuLFxuICAgIHNtb290aGluZzAxOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIC8vIEVmZmVjdGl2ZSBtZWFzdXJlbWVudCB2YXJpYW5jZSBzY2FsZXMgd2l0aCBub2lzZSBhbmQgcGxheWVyIHNtb290aGluZyBzbGlkZXJcbiAgICBjb25zdCByUG9zID0gTWF0aC5tYXgoNCwgbWVhc05vaXNlUHggKiAoMC40NSArIHNtb290aGluZzAxICogMS40NSkpO1xuICAgIGNvbnN0IHBQb3MgPSB0aGlzLnVuY2VydGFpbnR5UHg7XG5cbiAgICAvLyBTY2FsYXIgS2FsbWFuIGdhaW4gSyBpbiBbMC4wNiwgMC45Ml1cbiAgICBjb25zdCByYXdLID0gcFBvcyAvIChwUG9zICsgclBvcyk7XG4gICAgY29uc3Qga1BvcyA9IE1hdGgubWF4KDAuMDUsIE1hdGgubWluKDAuOTIsIHJhd0sgKiAoMS4yOCAtIHNtb290aGluZzAxICogMC45MikpKTtcblxuICAgIGNvbnN0IGlubm92WCA9IG1lYXNYIC0gdGhpcy54O1xuICAgIGNvbnN0IGlubm92WSA9IG1lYXNZIC0gdGhpcy55O1xuXG4gICAgdGhpcy54ICs9IGtQb3MgKiBpbm5vdlg7XG4gICAgdGhpcy55ICs9IGtQb3MgKiBpbm5vdlk7XG5cbiAgICAvLyBWZWxvY2l0eSBmdXNpb246IHN0cm9uZ2VyIHdoZW4gUmFkYXIgY29udHJpYnV0ZXMgdmVsb2NpdHkgZGlyZWN0bHlcbiAgICBjb25zdCBrVmVsID0gaGFzVmVsb2NpdHlNZWFzdXJlbWVudFxuICAgICAgPyBNYXRoLm1heCgwLjA4LCBNYXRoLm1pbigwLjg1LCAoMS4xIC0gc21vb3RoaW5nMDEgKiAwLjc4KSAqIDAuNjUpKVxuICAgICAgOiBNYXRoLm1heCgwLjAzLCBNYXRoLm1pbigwLjQ1LCAoMS4wIC0gc21vb3RoaW5nMDEgKiAwLjcyKSAqIDAuMjgpKTtcblxuICAgIHRoaXMudnggKz0ga1ZlbCAqIChtZWFzVnggLSB0aGlzLnZ4KTtcbiAgICB0aGlzLnZ5ICs9IGtWZWwgKiAobWVhc1Z5IC0gdGhpcy52eSk7XG5cbiAgICAvLyBQb3N0ZXJpb3IgdW5jZXJ0YWludHkgc2hyaW5rcyB3aGVuIG1lYXN1cmVtZW50IG5vaXNlIGlzIGxvdyBhbmQgS2FsbWFuIGdhaW4gaXMgYmFsYW5jZWRcbiAgICBjb25zdCB1cGRhdGVkUCA9ICgxIC0ga1BvcyAqIDAuNzUpICogcFBvcyArIG1lYXNOb2lzZVB4ICogMC4xNDtcbiAgICB0aGlzLnVuY2VydGFpbnR5UHggPSBNYXRoLm1heCgxMCwgTWF0aC5taW4oOTIsIHVwZGF0ZWRQKSk7XG4gICAgdGhpcy52ZWxVbmNlcnRhaW50eSA9IE1hdGgubWF4KDYsICgxIC0ga1ZlbCAqIDAuNjUpICogdGhpcy52ZWxVbmNlcnRhaW50eSk7XG4gIH1cblxuICAvKipcbiAgICogUHJlZGljdCBmdXR1cmUgcG9zaXRpb25zIGFsb25nIHRoZSBlc3RpbWF0ZWQgdmVsb2NpdHkgdmVjdG9yIGZvciB0cmFqZWN0b3J5IHZpc3VhbGl6YXRpb24uXG4gICAqL1xuICBwdWJsaWMgZ2V0UHJlZGljdGVkUGF0aChzdGVwcyA9IDUsIHN0ZXBTZWMgPSAwLjM1KTogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlciB9PiB7XG4gICAgY29uc3QgcHRzOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+ID0gW107XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgdCA9IGkgKiBzdGVwU2VjO1xuICAgICAgcHRzLnB1c2goe1xuICAgICAgICB4OiB0aGlzLnggKyB0aGlzLnZ4ICogdCxcbiAgICAgICAgeTogdGhpcy55ICsgdGhpcy52eSAqIHQsXG4gICAgICB9KTtcbiAgICB9XG4gICAgcmV0dXJuIHB0cztcbiAgfVxufVxuIiwgImltcG9ydCB7IEdMT1NTQVJZX1RFUk1TLCBTQ0VOQVJJT1MsIFNDRU5BUklPX0JZX0lELCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgeyBDb2NrcGl0QXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IENvY2twaXRTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0NvY2twaXRTY2VuZSc7XG5pbXBvcnQgeyBBbGVydEV2ZW50LCBUZWxlbWV0cnlTbmFwc2hvdCwgV2VhdGhlclR5cGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIENvY2twaXRVSSB7XG4gIHByaXZhdGUgc2NlbmU6IENvY2twaXRTY2VuZTtcbiAgcHJpdmF0ZSBhdWRpbzogQ29ja3BpdEF1ZGlvO1xuXG4gIC8vIFJvb3Qgb3ZlcmxheXNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJyaWVmaW5nTW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdsb3NzYXJ5TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRlYnJpZWZNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxCYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFsZXJ0VG9hc3Q6IEhUTUxFbGVtZW50O1xuXG4gIC8vIEhVRCByZWFkb3V0c1xuICBwcml2YXRlIHdlYXRoZXJCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2FmZXR5VmFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzYWZldHlGaWxsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlZmZWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVmZkZpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHByb2dyZXNzVmFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlZ29TdGF0dXNCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc2NlbmFyaW9UYWJzOiBIVE1MRWxlbWVudDtcblxuICAvLyBTbGlkZXJzICYgbGFiZWxzXG4gIHByaXZhdGUgc2xDYW1lcmE6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xSYWRhcjogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBzbExpZGFyOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHNsS2FsbWFuOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHZhbENhbWVyYTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsUmFkYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbExpZGFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxLYWxtYW46IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGhlYWx0aENhbWVyYTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaGVhbHRoUmFkYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGhlYWx0aExpZGFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBoZWFsdGhLYWxtYW46IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNhcmRDYW1lcmE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNhcmRSYWRhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2FyZExpZGFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjYXJkS2FsbWFuOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGFsZXJ0SGlkZVRpbWVvdXQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHdhc1BhdXNlZEJlZm9yZUdsb3NzYXJ5ID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFNjcmVlbiA9ICd0aXRsZSc7XG5cbiAgY29uc3RydWN0b3Ioc2NlbmU6IENvY2twaXRTY2VuZSwgYXVkaW86IENvY2twaXRBdWRpbykge1xuICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IHRoaXMuZWwoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLmh1ZFJvb3QgPSB0aGlzLmVsKCdodWQtcm9vdCcpO1xuICAgIHRoaXMuYnJpZWZpbmdNb2RhbCA9IHRoaXMuZWwoJ2JyaWVmaW5nLW1vZGFsJyk7XG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsID0gdGhpcy5lbCgnZ2xvc3NhcnktbW9kYWwnKTtcbiAgICB0aGlzLmRlYnJpZWZNb2RhbCA9IHRoaXMuZWwoJ2RlYnJpZWYtbW9kYWwnKTtcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyID0gdGhpcy5lbCgndHV0b3JpYWwtYmFubmVyJyk7XG4gICAgdGhpcy5hbGVydFRvYXN0ID0gdGhpcy5lbCgnYWxlcnQtdG9hc3QnKTtcblxuICAgIHRoaXMud2VhdGhlckJhZGdlID0gdGhpcy5lbCgnaHVkLXdlYXRoZXInKTtcbiAgICB0aGlzLnNhZmV0eVZhbCA9IHRoaXMuZWwoJ2h1ZC1zYWZldHktdmFsJyk7XG4gICAgdGhpcy5zYWZldHlGaWxsID0gdGhpcy5lbCgnaHVkLXNhZmV0eS1maWxsJyk7XG4gICAgdGhpcy5lZmZWYWwgPSB0aGlzLmVsKCdodWQtZWZmLXZhbCcpO1xuICAgIHRoaXMuZWZmRmlsbCA9IHRoaXMuZWwoJ2h1ZC1lZmYtZmlsbCcpO1xuICAgIHRoaXMucHJvZ3Jlc3NWYWwgPSB0aGlzLmVsKCdodWQtcHJvZ3Jlc3MtdmFsJyk7XG4gICAgdGhpcy5lZ29TdGF0dXNCYWRnZSA9IHRoaXMuZWwoJ2h1ZC1lZ28tc3RhdHVzJyk7XG4gICAgdGhpcy5tdXRlQnRuID0gdGhpcy5lbCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnNjZW5hcmlvVGFicyA9IHRoaXMuZWwoJ3NjZW5hcmlvLXRhYnMnKTtcblxuICAgIHRoaXMuc2xDYW1lcmEgPSB0aGlzLmVsKCdzbC1jYW1lcmEnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuc2xSYWRhciA9IHRoaXMuZWwoJ3NsLXJhZGFyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnNsTGlkYXIgPSB0aGlzLmVsKCdzbC1saWRhcicpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgdGhpcy5zbEthbG1hbiA9IHRoaXMuZWwoJ3NsLWthbG1hbicpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG5cbiAgICB0aGlzLnZhbENhbWVyYSA9IHRoaXMuZWwoJ3ZhbC1jYW1lcmEnKTtcbiAgICB0aGlzLnZhbFJhZGFyID0gdGhpcy5lbCgndmFsLXJhZGFyJyk7XG4gICAgdGhpcy52YWxMaWRhciA9IHRoaXMuZWwoJ3ZhbC1saWRhcicpO1xuICAgIHRoaXMudmFsS2FsbWFuID0gdGhpcy5lbCgndmFsLWthbG1hbicpO1xuXG4gICAgdGhpcy5oZWFsdGhDYW1lcmEgPSB0aGlzLmVsKCdoZWFsdGgtY2FtZXJhJyk7XG4gICAgdGhpcy5oZWFsdGhSYWRhciA9IHRoaXMuZWwoJ2hlYWx0aC1yYWRhcicpO1xuICAgIHRoaXMuaGVhbHRoTGlkYXIgPSB0aGlzLmVsKCdoZWFsdGgtbGlkYXInKTtcbiAgICB0aGlzLmhlYWx0aEthbG1hbiA9IHRoaXMuZWwoJ2hlYWx0aC1rYWxtYW4nKTtcblxuICAgIHRoaXMuY2FyZENhbWVyYSA9IHRoaXMuZWwoJ2NhcmQtY2FtZXJhJyk7XG4gICAgdGhpcy5jYXJkUmFkYXIgPSB0aGlzLmVsKCdjYXJkLXJhZGFyJyk7XG4gICAgdGhpcy5jYXJkTGlkYXIgPSB0aGlzLmVsKCdjYXJkLWxpZGFyJyk7XG4gICAgdGhpcy5jYXJkS2FsbWFuID0gdGhpcy5lbCgnY2FyZC1rYWxtYW4nKTtcblxuICAgIHRoaXMuYnVpbGRTY2VuYXJpb1RhYnMoKTtcbiAgICB0aGlzLmJ1aWxkR2xvc3NhcnlDYXJkcygpO1xuICAgIHRoaXMuYmluZENvbnRyb2xzKCk7XG4gICAgdGhpcy5iaW5kU2NlbmVFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgZWwoaWQ6IHN0cmluZyk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBub2RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICAgIGlmICghbm9kZSkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIEhVRCBlbGVtZW50ICMke2lkfWApO1xuICAgIHJldHVybiBub2RlO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNjZW5hcmlvVGFicygpOiB2b2lkIHtcbiAgICB0aGlzLnNjZW5hcmlvVGFicy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHNjIG9mIFNDRU5BUklPUykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ3NjZW5hcmlvLXRhYic7XG4gICAgICBidG4uZGF0YXNldC5zY2VuYXJpbyA9IHNjLmlkO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gc2Muc2hvcnRUaXRsZTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLnNjZW5lLmxvYWRTY2VuYXJpbyhzYy5pZCwgZmFsc2UpO1xuICAgICAgICB0aGlzLnBvcHVsYXRlQnJpZWZpbmcoc2MuaWQpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnNjZW5hcmlvVGFicy5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRHbG9zc2FyeUNhcmRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGdyaWQgPSB0aGlzLmVsKCdnbG9zc2FyeS1ncmlkJyk7XG4gICAgZ3JpZC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgR0xPU1NBUllfVEVSTVMpIHtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWNhcmQnO1xuICAgICAgY2FyZC5kYXRhc2V0LnRlcm1JZCA9IGl0ZW0uaWQ7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWhlYWRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImdsb3NzYXJ5LWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke2l0ZW0uYmFkZ2VDb2xvcn1cIj48L3NwYW4+XG4gICAgICAgICAgPGgzPiR7aXRlbS50ZXJtfTwvaDM+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cImdsb3NzYXJ5LWRlZlwiPiR7aXRlbS5wbGFpbkRlZmluaXRpb259PC9wPlxuICAgICAgICA8cCBjbGFzcz1cImdsb3NzYXJ5LWFuYWxvZ3lcIj48c3Ryb25nPlJlYWwtV29ybGQgQW5hbG9neTo8L3N0cm9uZz4gJHtpdGVtLmFuYWxvZ3l9PC9wPlxuICAgICAgICA8cCBjbGFzcz1cImdsb3NzYXJ5LXRpcFwiPjxzdHJvbmc+Q29ja3BpdCBUaXA6PC9zdHJvbmc+ICR7aXRlbS5pbkdhbWVUaXB9PC9wPlxuICAgICAgYDtcbiAgICAgIGdyaWQuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQ29udHJvbHMoKTogdm9pZCB7XG4gICAgLy8gTGF1bmNoIGZyb20gdGl0bGUgc2NyZWVuXG4gICAgY29uc3Qgc3RhcnRCdG4gPSB0aGlzLmVsKCdidG4tbGF1bmNoJyk7XG4gICAgY29uc3QgbGF1bmNoR2FtZSA9ICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNjZW5lLmxvYWRTY2VuYXJpbygnc3VubnknLCB0cnVlKTtcbiAgICB9O1xuICAgIHN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgbGF1bmNoR2FtZSk7XG5cbiAgICAvLyBTdGFydCBmcm9tIHNjZW5hcmlvIGJyaWVmaW5nXG4gICAgdGhpcy5lbCgnYnRuLWJyaWVmaW5nLXN0YXJ0JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zY2VuZS5iZWdpbkFjdGl2ZVNjZW5hcmlvKCk7XG4gICAgfSk7XG5cbiAgICAvLyBTa2lwIHR1dG9yaWFsXG4gICAgdGhpcy5lbCgnYnRuLXNraXAtdHV0b3JpYWwnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNjZW5lLnNraXBUdXRvcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgLy8gVHV0b3JpYWwgdGVybSBjaGlwXG4gICAgdGhpcy5lbCgnYnRuLXR1dG9yaWFsLXRlcm0nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICBjb25zdCBzbmFwID0gdGhpcy5zY2VuZS5nZXRUZWxlbWV0cnlTbmFwc2hvdCgpO1xuICAgICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3NuYXAudHV0b3JpYWxTdGVwSW5kZXhdO1xuICAgICAgdGhpcy5vcGVuR2xvc3Nhcnkoc3RlcD8uY29uY2VwdFRlcm1JZCA/PyAnc2Vuc29yX2Z1c2lvbicpO1xuICAgIH0pO1xuXG4gICAgLy8gR2xvc3Nhcnkgb3Blbi9jbG9zZVxuICAgIHRoaXMuZWwoJ2J0bi1nbG9zc2FyeScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgfSk7XG4gICAgdGhpcy5lbCgnYnRuLWdsb3NzYXJ5LWNsb3NlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZUdsb3NzYXJ5KCk7XG4gICAgfSk7XG5cbiAgICAvLyBTZW5zb3IgY2FyZCB0ZXJtIGJ1dHRvbnNcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignW2RhdGEtb3Blbi10ZXJtXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIGNvbnN0IHRlcm1JZCA9IGJ0bi5kYXRhc2V0Lm9wZW5UZXJtO1xuICAgICAgICB0aGlzLm9wZW5HbG9zc2FyeSh0ZXJtSWQpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBNdXRlIGJ1dHRvblxuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdBVURJTzogT0ZGJyA6ICdBVURJTzogT04nO1xuICAgICAgdGhpcy5tdXRlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2lzLW11dGVkJywgbXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgLy8gV2VhdGhlciBiYWRnZSBjeWNsZXMgc2NlbmFyaW9zIGNsZWFubHkgb24gbW9iaWxlL25hcnJvdyB2aWV3cG9ydHNcbiAgICB0aGlzLndlYXRoZXJCYWRnZS5zdHlsZS5jdXJzb3IgPSAncG9pbnRlcic7XG4gICAgdGhpcy53ZWF0aGVyQmFkZ2UudGl0bGUgPSAnQ2xpY2sgdG8gc3dpdGNoIHdlYXRoZXIgc2NlbmFyaW8nO1xuICAgIHRoaXMud2VhdGhlckJhZGdlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIGNvbnN0IGN1ciA9IHRoaXMuc2NlbmUuZ2V0U2NlbmFyaW8oKTtcbiAgICAgIGNvbnN0IG5leHQgPSBTQ0VOQVJJT1NbKGN1ci5pbmRleCArIDEpICUgU0NFTkFSSU9TLmxlbmd0aF07XG4gICAgICB0aGlzLnNjZW5lLmxvYWRTY2VuYXJpbyhuZXh0LmlkLCBmYWxzZSk7XG4gICAgICB0aGlzLnBvcHVsYXRlQnJpZWZpbmcobmV4dC5pZCk7XG4gICAgfSk7XG5cbiAgICAvLyBEZWJyaWVmIGJ1dHRvbnNcbiAgICB0aGlzLmVsKCdidG4tZGVicmllZi1yZXBsYXknKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICBjb25zdCBzYyA9IHRoaXMuc2NlbmUuZ2V0U2NlbmFyaW8oKTtcbiAgICAgIHRoaXMuc2NlbmUubG9hZFNjZW5hcmlvKHNjLmlkLCB0cnVlKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsKCdidG4tZGVicmllZi1uZXh0JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgY29uc3QgY3VyID0gdGhpcy5zY2VuZS5nZXRTY2VuYXJpbygpO1xuICAgICAgY29uc3QgbmV4dCA9IFNDRU5BUklPU1soY3VyLmluZGV4ICsgMSkgJSBTQ0VOQVJJT1MubGVuZ3RoXTtcbiAgICAgIHRoaXMuc2NlbmUubG9hZFNjZW5hcmlvKG5leHQuaWQsIGZhbHNlKTtcbiAgICAgIHRoaXMucG9wdWxhdGVCcmllZmluZyhuZXh0LmlkKTtcbiAgICB9KTtcblxuICAgIC8vIFNlbnNvciB3ZWlnaHQgc2xpZGVyc1xuICAgIGNvbnN0IGJpbmRTbGlkZXIgPSAoaW5wdXQ6IEhUTUxJbnB1dEVsZW1lbnQsIGtleTogJ2NhbWVyYScgfCAncmFkYXInIHwgJ2xpZGFyJyB8ICdrYWxtYW4nKSA9PiB7XG4gICAgICBpbnB1dC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKCk7XG4gICAgICAgIHRoaXMuc2NlbmUuc2V0V2VpZ2h0cyh7IFtrZXldOiBOdW1iZXIoaW5wdXQudmFsdWUpIH0pO1xuICAgICAgfSk7XG4gICAgfTtcbiAgICBiaW5kU2xpZGVyKHRoaXMuc2xDYW1lcmEsICdjYW1lcmEnKTtcbiAgICBiaW5kU2xpZGVyKHRoaXMuc2xSYWRhciwgJ3JhZGFyJyk7XG4gICAgYmluZFNsaWRlcih0aGlzLnNsTGlkYXIsICdsaWRhcicpO1xuICAgIGJpbmRTbGlkZXIodGhpcy5zbEthbG1hbiwgJ2thbG1hbicpO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIChTcGFjZS9FbnRlciB0byBzdGFydCwgRyBmb3IgZ2xvc3NhcnksIE0gZm9yIG11dGUsIEVzY2FwZSB0byBjbG9zZSBtb2RhbClcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5jb2RlID09PSAnRXNjYXBlJyAmJiAhdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgdGhpcy5jbG9zZUdsb3NzYXJ5KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChlLmNvZGUgPT09ICdLZXlHJyAmJiB0aGlzLnNjZW5lLmdldFNjcmVlbigpID09PSAncGxheWluZycpIHtcbiAgICAgICAgaWYgKHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgICAgdGhpcy5vcGVuR2xvc3NhcnkoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmNsb3NlR2xvc3NhcnkoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKGUuY29kZSA9PT0gJ0tleU0nKSB7XG4gICAgICAgIHRoaXMubXV0ZUJ0bi5jbGljaygpO1xuICAgICAgfVxuICAgICAgaWYgKChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSAmJiB0aGlzLnNjZW5lLmdldFNjcmVlbigpID09PSAndGl0bGUnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgbGF1bmNoR2FtZSgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kU2NlbmVFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zY2VuZS5ldmVudHNCdXMub24oJ3RlbGVtZXRyeScsIChzbmFwOiBUZWxlbWV0cnlTbmFwc2hvdCkgPT4ge1xuICAgICAgdGhpcy5yZW5kZXJUZWxlbWV0cnkoc25hcCk7XG4gICAgfSk7XG4gICAgdGhpcy5zY2VuZS5ldmVudHNCdXMub24oJ2FsZXJ0JywgKGFsZXJ0OiBBbGVydEV2ZW50KSA9PiB7XG4gICAgICB0aGlzLnNob3dBbGVydChhbGVydCk7XG4gICAgfSk7XG4gICAgdGhpcy5zY2VuZS5ldmVudHNCdXMub24oJ3BoYW50b21fYnJha2UnLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlQaGFudG9tQnJha2UoKTtcbiAgICB9KTtcbiAgICB0aGlzLnNjZW5lLmV2ZW50c0J1cy5vbignbmVhcl9taXNzJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5TmVhck1pc3MoKTtcbiAgICB9KTtcbiAgICB0aGlzLnNjZW5lLmV2ZW50c0J1cy5vbignbG9jaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUxvY2tPbigpO1xuICAgIH0pO1xuICAgIHRoaXMuc2NlbmUuZXZlbnRzQnVzLm9uKCd0dXRvcmlhbF9zdGVwJywgKHN0ZXA6IHsgc3VjY2Vzc1RleHQ6IHN0cmluZyB9KSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTdGVwQ29tcGxldGUoKTtcbiAgICAgIHRoaXMuc2hvd0FsZXJ0KHtcbiAgICAgICAga2luZDogJ2xvY2snLFxuICAgICAgICB0aXRsZTogJ0NBTElCUkFUSU9OIFNURVAgQ09NUExFVEUnLFxuICAgICAgICBkZXRhaWw6IHN0ZXAuc3VjY2Vzc1RleHQsXG4gICAgICB9KTtcbiAgICB9KTtcbiAgICB0aGlzLnNjZW5lLmV2ZW50c0J1cy5vbignc2NlbmFyaW9fY29tcGxldGUnLCAoc25hcDogVGVsZW1ldHJ5U25hcHNob3QpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUxldmVsQ29tcGxldGUoKTtcbiAgICAgIHRoaXMucG9wdWxhdGVEZWJyaWVmKHNuYXApO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIG9wZW5HbG9zc2FyeShmb2N1c1Rlcm1JZD86IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMud2FzUGF1c2VkQmVmb3JlR2xvc3NhcnkgPSB0aGlzLnNjZW5lLmdldFNjcmVlbigpID09PSAncGxheWluZyc7XG4gICAgaWYgKHRoaXMud2FzUGF1c2VkQmVmb3JlR2xvc3NhcnkpIHtcbiAgICAgIHRoaXMuc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH1cbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLmdsb3NzYXJ5LWNhcmQnKS5mb3JFYWNoKChjYXJkKSA9PiB7XG4gICAgICBjb25zdCBtYXRjaCA9IGZvY3VzVGVybUlkICYmIGNhcmQuZGF0YXNldC50ZXJtSWQgPT09IGZvY3VzVGVybUlkO1xuICAgICAgY2FyZC5jbGFzc0xpc3QudG9nZ2xlKCdpcy1oaWdobGlnaHRlZCcsIEJvb2xlYW4obWF0Y2gpKTtcbiAgICAgIGlmIChtYXRjaCkge1xuICAgICAgICBjYXJkLnNjcm9sbEludG9WaWV3KHsgYmVoYXZpb3I6ICdzbW9vdGgnLCBibG9jazogJ2NlbnRlcicgfSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgY2xvc2VHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMud2FzUGF1c2VkQmVmb3JlR2xvc3NhcnkpIHtcbiAgICAgIHRoaXMuc2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlQnJpZWZpbmcoaWQ6IFdlYXRoZXJUeXBlKTogdm9pZCB7XG4gICAgY29uc3Qgc2MgPSBTQ0VOQVJJT19CWV9JRFtpZF07XG4gICAgdGhpcy5lbCgnYnJpZWZpbmctdGFnJykudGV4dENvbnRlbnQgPSBgU0NFTkFSSU8gJHtzYy5pbmRleCArIDF9IE9GICR7U0NFTkFSSU9TLmxlbmd0aH0gXHUyMDIyICR7c2Mud2VhdGhlckxhYmVsfWA7XG4gICAgdGhpcy5lbCgnYnJpZWZpbmctdGl0bGUnKS50ZXh0Q29udGVudCA9IHNjLmJyaWVmaW5nSGVhZGxpbmU7XG4gICAgdGhpcy5lbCgnYnJpZWZpbmctYm9keScpLnRleHRDb250ZW50ID0gc2MuYnJpZWZpbmdCb2R5O1xuICAgIHRoaXMuZWwoJ2JyaWVmaW5nLXJlYWx3b3JsZCcpLnRleHRDb250ZW50ID0gc2MucmVhbFdvcmxkTm90ZTtcbiAgICB0aGlzLmVsKCdicmllZmluZy1oaW50JykudGV4dENvbnRlbnQgPSBzYy5yZWNvbW1lbmRlZEhpbnQ7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlRGVicmllZihzbmFwOiBUZWxlbWV0cnlTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IHNjID0gU0NFTkFSSU9fQllfSURbc25hcC5zY2VuYXJpb0lkXTtcbiAgICBjb25zdCBjb21iaW5lZCA9IE1hdGgucm91bmQoKHNuYXAuc2FmZXR5U2NvcmUgKyBzbmFwLmVmZmljaWVuY3lTY29yZSkgKiAwLjUpO1xuICAgIGNvbnN0IHN0YXJzID0gY29tYmluZWQgPj0gODggPyAnXHUyNjA1XHUyNjA1XHUyNjA1JyA6IGNvbWJpbmVkID49IDcyID8gJ1x1MjYwNVx1MjYwNVx1MjYwNicgOiAnXHUyNjA1XHUyNjA2XHUyNjA2JztcblxuICAgIHRoaXMuZWwoJ2RlYnJpZWYtdGl0bGUnKS50ZXh0Q29udGVudCA9IGAke3NjLnRpdGxlfSBDb21wbGV0ZSFgO1xuICAgIHRoaXMuZWwoJ2RlYnJpZWYtc3RhcnMnKS50ZXh0Q29udGVudCA9IHN0YXJzO1xuICAgIHRoaXMuZWwoJ2RlYnJpZWYtc2FmZXR5JykudGV4dENvbnRlbnQgPSBgJHtzbmFwLnNhZmV0eVNjb3JlfSVgO1xuICAgIHRoaXMuZWwoJ2RlYnJpZWYtZWZmaWNpZW5jeScpLnRleHRDb250ZW50ID0gYCR7c25hcC5lZmZpY2llbmN5U2NvcmV9JWA7XG4gICAgdGhpcy5lbCgnZGVicmllZi1waGFudG9tJykudGV4dENvbnRlbnQgPSBgJHtzbmFwLnBoYW50b21CcmFrZXN9YDtcbiAgICB0aGlzLmVsKCdkZWJyaWVmLW5lYXJtaXNzJykudGV4dENvbnRlbnQgPSBgJHtzbmFwLm5lYXJNaXNzZXN9YDtcbiAgICB0aGlzLmVsKCdkZWJyaWVmLXRha2Vhd2F5JykudGV4dENvbnRlbnQgPSBzYy50YWtlYXdheTtcblxuICAgIGNvbnN0IG5leHRCdG4gPSB0aGlzLmVsKCdidG4tZGVicmllZi1uZXh0Jyk7XG4gICAgY29uc3QgaXNMYXN0ID0gc2MuaW5kZXggPT09IFNDRU5BUklPUy5sZW5ndGggLSAxO1xuICAgIG5leHRCdG4udGV4dENvbnRlbnQgPSBpc0xhc3QgPyAnUExBWSBBR0FJTiAoU1VOTlkpJyA6IGBORVhUOiAke1NDRU5BUklPU1tzYy5pbmRleCArIDFdLnNob3J0VGl0bGUudG9VcHBlckNhc2UoKX1gO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93QWxlcnQoYWxlcnQ6IEFsZXJ0RXZlbnQpOiB2b2lkIHtcbiAgICB0aGlzLmFsZXJ0VG9hc3QuY2xhc3NOYW1lID0gYGFsZXJ0LXRvYXN0IGFsZXJ0LSR7YWxlcnQua2luZH1gO1xuICAgIHRoaXMuZWwoJ2FsZXJ0LXRpdGxlJykudGV4dENvbnRlbnQgPSBhbGVydC50aXRsZTtcbiAgICB0aGlzLmVsKCdhbGVydC1kZXRhaWwnKS50ZXh0Q29udGVudCA9IGFsZXJ0LmRldGFpbDtcbiAgICB0aGlzLmFsZXJ0VG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBpZiAodGhpcy5hbGVydEhpZGVUaW1lb3V0ICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuYWxlcnRIaWRlVGltZW91dCk7XG4gICAgfVxuICAgIHRoaXMuYWxlcnRIaWRlVGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuYWxlcnRUb2FzdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9LCAzMjAwKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGVsZW1ldHJ5KHNuYXA6IFRlbGVtZXRyeVNuYXBzaG90KTogdm9pZCB7XG4gICAgLy8gU2NyZWVuIHZpc2liaWxpdHkgdHJhbnNpdGlvbnNcbiAgICBjb25zdCBpc1RpdGxlID0gc25hcC5zY3JlZW4gPT09ICd0aXRsZSc7XG4gICAgY29uc3QgaXNCcmllZmluZyA9IHNuYXAuc2NyZWVuID09PSAnYnJpZWZpbmcnO1xuICAgIGNvbnN0IGlzRGVicmllZiA9IHNuYXAuc2NyZWVuID09PSAnZGVicmllZic7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzVGl0bGUpO1xuICAgIHRoaXMuYnJpZWZpbmdNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNCcmllZmluZyk7XG4gICAgdGhpcy5kZWJyaWVmTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzRGVicmllZik7XG5cbiAgICBpZiAoaXNCcmllZmluZyAmJiB0aGlzLmxhc3RTY3JlZW4gIT09ICdicmllZmluZycpIHtcbiAgICAgIHRoaXMucG9wdWxhdGVCcmllZmluZyhzbmFwLnNjZW5hcmlvSWQpO1xuICAgIH1cbiAgICB0aGlzLmxhc3RTY3JlZW4gPSBzbmFwLnNjcmVlbjtcblxuICAgIGNvbnN0IHNjID0gU0NFTkFSSU9fQllfSURbc25hcC5zY2VuYXJpb0lkXTtcblxuICAgIC8vIEFjdGl2ZSBzY2VuYXJpbyB0YWIgaGlnaGxpZ2h0XG4gICAgdGhpcy5zY2VuYXJpb1RhYnMucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJy5zY2VuYXJpby10YWInKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdpcy1hY3RpdmUnLCBidG4uZGF0YXNldC5zY2VuYXJpbyA9PT0gc25hcC5zY2VuYXJpb0lkKTtcbiAgICB9KTtcblxuICAgIC8vIFRvcCBiYXIgdGVsZW1ldHJ5XG4gICAgdGhpcy53ZWF0aGVyQmFkZ2UudGV4dENvbnRlbnQgPSBzYy53ZWF0aGVyTGFiZWw7XG4gICAgdGhpcy53ZWF0aGVyQmFkZ2UuZGF0YXNldC53ZWF0aGVyID0gc25hcC5zY2VuYXJpb0lkO1xuXG4gICAgdGhpcy5zYWZldHlWYWwudGV4dENvbnRlbnQgPSBgJHtzbmFwLnNhZmV0eVNjb3JlfSVgO1xuICAgIHRoaXMuc2FmZXR5RmlsbC5zdHlsZS53aWR0aCA9IGAke3NuYXAuc2FmZXR5U2NvcmV9JWA7XG4gICAgdGhpcy5zYWZldHlGaWxsLnN0eWxlLmJhY2tncm91bmQgPVxuICAgICAgc25hcC5zYWZldHlTY29yZSA+PSA3NSA/ICcjMzRkMzk5JyA6IHNuYXAuc2FmZXR5U2NvcmUgPj0gNTAgPyAnI2ZiYmYyNCcgOiAnI2Y4NzE3MSc7XG5cbiAgICB0aGlzLmVmZlZhbC50ZXh0Q29udGVudCA9IGAke3NuYXAuZWZmaWNpZW5jeVNjb3JlfSVgO1xuICAgIHRoaXMuZWZmRmlsbC5zdHlsZS53aWR0aCA9IGAke3NuYXAuZWZmaWNpZW5jeVNjb3JlfSVgO1xuICAgIHRoaXMuZWZmRmlsbC5zdHlsZS5iYWNrZ3JvdW5kID1cbiAgICAgIHNuYXAuZWZmaWNpZW5jeVNjb3JlID49IDc1ID8gJyMzOGJkZjgnIDogc25hcC5lZmZpY2llbmN5U2NvcmUgPj0gNTAgPyAnI2ZiYmYyNCcgOiAnI2Y4NzE3MSc7XG5cbiAgICBjb25zdCByZW0gPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwoc25hcC5kdXJhdGlvblNlYyAtIHNuYXAuZWxhcHNlZFNlYykpO1xuICAgIHRoaXMucHJvZ3Jlc3NWYWwudGV4dENvbnRlbnQgPVxuICAgICAgc2MuaXNUdXRvcmlhbCAmJiAhc25hcC50dXRvcmlhbENvbXBsZXRlID8gJ1RVVE9SSUFMJyA6IGAke3JlbX1zIExFRlRgO1xuXG4gICAgdGhpcy5lZ29TdGF0dXNCYWRnZS50ZXh0Q29udGVudCA9IGAke3NuYXAuZWdvU3RhdHVzfSBcdTIwMjIgJHtzbmFwLmVnb1NwZWVkS21ofSBrbS9oYDtcbiAgICB0aGlzLmVnb1N0YXR1c0JhZGdlLmRhdGFzZXQuc3RhdHVzID0gc25hcC5lZ29TdGF0dXMudG9Mb3dlckNhc2UoKS5yZXBsYWNlKC9cXHMrL2csICctJyk7XG5cbiAgICAvLyBTeW5jIHNsaWRlcnMgKGF2b2lkIGZpZ2h0aW5nIHVzZXIgaWYgc2FtZSB2YWx1ZSlcbiAgICBpZiAoTnVtYmVyKHRoaXMuc2xDYW1lcmEudmFsdWUpICE9PSBNYXRoLnJvdW5kKHNuYXAud2VpZ2h0cy5jYW1lcmEpKSB7XG4gICAgICB0aGlzLnNsQ2FtZXJhLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoc25hcC53ZWlnaHRzLmNhbWVyYSkpO1xuICAgIH1cbiAgICBpZiAoTnVtYmVyKHRoaXMuc2xSYWRhci52YWx1ZSkgIT09IE1hdGgucm91bmQoc25hcC53ZWlnaHRzLnJhZGFyKSkge1xuICAgICAgdGhpcy5zbFJhZGFyLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoc25hcC53ZWlnaHRzLnJhZGFyKSk7XG4gICAgfVxuICAgIGlmIChOdW1iZXIodGhpcy5zbExpZGFyLnZhbHVlKSAhPT0gTWF0aC5yb3VuZChzbmFwLndlaWdodHMubGlkYXIpKSB7XG4gICAgICB0aGlzLnNsTGlkYXIudmFsdWUgPSBTdHJpbmcoTWF0aC5yb3VuZChzbmFwLndlaWdodHMubGlkYXIpKTtcbiAgICB9XG4gICAgaWYgKE51bWJlcih0aGlzLnNsS2FsbWFuLnZhbHVlKSAhPT0gTWF0aC5yb3VuZChzbmFwLndlaWdodHMua2FsbWFuKSkge1xuICAgICAgdGhpcy5zbEthbG1hbi52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKHNuYXAud2VpZ2h0cy5rYWxtYW4pKTtcbiAgICB9XG5cbiAgICB0aGlzLnZhbENhbWVyYS50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc25hcC53ZWlnaHRzLmNhbWVyYSl9JWA7XG4gICAgdGhpcy52YWxSYWRhci50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc25hcC53ZWlnaHRzLnJhZGFyKX0lYDtcbiAgICB0aGlzLnZhbExpZGFyLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzbmFwLndlaWdodHMubGlkYXIpfSVgO1xuICAgIHRoaXMudmFsS2FsbWFuLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzbmFwLndlaWdodHMua2FsbWFuKX0lYDtcblxuICAgIC8vIEhlYWx0aCBiYWRnZXNcbiAgICB0aGlzLnNldEhlYWx0aEJhZGdlKHRoaXMuaGVhbHRoQ2FtZXJhLCBzYy5zZW5zb3JzLmNhbWVyYS5zdGF0dXNMYWJlbCwgc2Muc2Vuc29ycy5jYW1lcmEuaGVhbHRoKTtcbiAgICB0aGlzLnNldEhlYWx0aEJhZGdlKHRoaXMuaGVhbHRoUmFkYXIsIHNjLnNlbnNvcnMucmFkYXIuc3RhdHVzTGFiZWwsIHNjLnNlbnNvcnMucmFkYXIuaGVhbHRoKTtcbiAgICB0aGlzLnNldEhlYWx0aEJhZGdlKHRoaXMuaGVhbHRoTGlkYXIsIHNjLnNlbnNvcnMubGlkYXIuc3RhdHVzTGFiZWwsIHNjLnNlbnNvcnMubGlkYXIuaGVhbHRoKTtcblxuICAgIGNvbnN0IHVuY0hlYWx0aCA9IHNuYXAuYXZnVW5jZXJ0YWludHlQeCA8PSAyNiA/ICdnb29kJyA6IHNuYXAuYXZnVW5jZXJ0YWludHlQeCA8PSA0NCA/ICd3YXJuJyA6ICdiYWQnO1xuICAgIGNvbnN0IHVuY0xhYmVsID1cbiAgICAgIHNuYXAuYXZnVW5jZXJ0YWludHlQeCA8PSAyNlxuICAgICAgICA/IGBUSUdIVCBcdTAwQjEke3NuYXAuYXZnVW5jZXJ0YWludHlQeH1weGBcbiAgICAgICAgOiBzbmFwLmF2Z1VuY2VydGFpbnR5UHggPD0gNDRcbiAgICAgICAgICA/IGBEUklGVCBcdTAwQjEke3NuYXAuYXZnVW5jZXJ0YWludHlQeH1weGBcbiAgICAgICAgICA6IGBOT0lTWSBcdTAwQjEke3NuYXAuYXZnVW5jZXJ0YWludHlQeH1weGA7XG4gICAgdGhpcy5zZXRIZWFsdGhCYWRnZSh0aGlzLmhlYWx0aEthbG1hbiwgdW5jTGFiZWwsIHVuY0hlYWx0aCk7XG5cbiAgICAvLyBUdXRvcmlhbCB3aXphcmQgYmFubmVyICYgcHVsc2luZyBzbGlkZXIgaGlnaGxpZ2h0XG4gICAgY29uc3Qgc2hvd1R1dG9yaWFsID0gc25hcC5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzYy5pc1R1dG9yaWFsICYmICFzbmFwLnR1dG9yaWFsQ29tcGxldGU7XG4gICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2hvd1R1dG9yaWFsKTtcblxuICAgIHRoaXMuY2FyZENhbWVyYS5jbGFzc0xpc3QucmVtb3ZlKCdpcy10dXRvcmlhbC1mb2N1cycpO1xuICAgIHRoaXMuY2FyZFJhZGFyLmNsYXNzTGlzdC5yZW1vdmUoJ2lzLXR1dG9yaWFsLWZvY3VzJyk7XG4gICAgdGhpcy5jYXJkTGlkYXIuY2xhc3NMaXN0LnJlbW92ZSgnaXMtdHV0b3JpYWwtZm9jdXMnKTtcbiAgICB0aGlzLmNhcmRLYWxtYW4uY2xhc3NMaXN0LnJlbW92ZSgnaXMtdHV0b3JpYWwtZm9jdXMnKTtcblxuICAgIGlmIChzaG93VHV0b3JpYWwpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1tzbmFwLnR1dG9yaWFsU3RlcEluZGV4XTtcbiAgICAgIGlmIChzdGVwKSB7XG4gICAgICAgIHRoaXMuZWwoJ3R1dG9yaWFsLXN0ZXAtdGl0bGUnKS50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgICAgIHRoaXMuZWwoJ3R1dG9yaWFsLXN0ZXAtYm9keScpLnRleHRDb250ZW50ID0gc3RlcC5pbnN0cnVjdGlvbjtcbiAgICAgICAgY29uc3QgZm9jdXNDYXJkID1cbiAgICAgICAgICBzdGVwLmhpZ2hsaWdodFNsaWRlciA9PT0gJ2NhbWVyYSdcbiAgICAgICAgICAgID8gdGhpcy5jYXJkQ2FtZXJhXG4gICAgICAgICAgICA6IHN0ZXAuaGlnaGxpZ2h0U2xpZGVyID09PSAncmFkYXInXG4gICAgICAgICAgICAgID8gdGhpcy5jYXJkUmFkYXJcbiAgICAgICAgICAgICAgOiBzdGVwLmhpZ2hsaWdodFNsaWRlciA9PT0gJ2xpZGFyJ1xuICAgICAgICAgICAgICAgID8gdGhpcy5jYXJkTGlkYXJcbiAgICAgICAgICAgICAgICA6IHRoaXMuY2FyZEthbG1hbjtcbiAgICAgICAgZm9jdXNDYXJkLmNsYXNzTGlzdC5hZGQoJ2lzLXR1dG9yaWFsLWZvY3VzJyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzZXRIZWFsdGhCYWRnZShlbDogSFRNTEVsZW1lbnQsIHRleHQ6IHN0cmluZywgaGVhbHRoOiAnZ29vZCcgfCAnd2FybicgfCAnYmFkJyk6IHZvaWQge1xuICAgIGVsLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICBlbC5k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SCxVQUFVLEtBQUs7QUFBQSxZQUNmLFFBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLFVBQVUsRUFBRSxDQUFDO0FBQ2pELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixnQkFBTSxlQUFlLEVBQUU7QUFBQSxRQUN6QjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixjQUFNLFVBQVUsSUFBSTtBQUFBLE1BQ3RCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsY0FBTSxVQUFVLEtBQUs7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsY0FBYyxLQUFrQixTQUFTO0FBQ3ZDLGNBQU0sYUFBYSxJQUFJLElBQUk7QUFBQSxNQUM3QjtBQUFBLE1BQ0EsV0FBVyxTQUFpQztBQUMxQyxjQUFNLFdBQVcsT0FBTztBQUFBLE1BQzFCO0FBQUEsSUFDRjtBQUdBLFNBQUs7QUFBQSxFQUNQO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
