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

  // ../tmp/pf-build-phaser-shim-cDiNQb/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-cDiNQb/phaser-global-shim.cjs"(exports, module) {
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
  var SFX_TRACKS = {
    bgm: "assets/audio/bgm_factory.mp3",
    click: "assets/audio/sfx_click.wav",
    shift: "assets/audio/sfx_shift_task.wav",
    kanban: "assets/audio/sfx_kanban_snap.wav",
    warn: "assets/audio/sfx_bottleneck_warn.wav",
    ripple: "assets/audio/sfx_flow_ripple.wav",
    part: "assets/audio/sfx_part_done.wav",
    jam: "assets/audio/sfx_jam.wav",
    clear: "assets/audio/sfx_level_clear.wav"
  };
  var GameAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor(initialMuted = false) {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muted: initialMuted,
        muteStorageKey: "flow_state_factory_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async unlockAndStart() {
      await this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.manager.load(SFX_TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      }
    }
    play(key, opts) {
      if (!this.loaded) return;
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      this.manager.toggleMute();
      return this.manager.isMuted();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    setMuted(muted) {
      this.manager.setMuted(muted);
    }
  };

  // src/scenes/FactoryScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var FactoryScene = class extends import_phaser.default.Scene {
    sim;
    onStationTapped;
    floorTile;
    conveyorGfx;
    flowWaveGfx;
    wipStackGfx;
    stationVisuals = [];
    partSprites = /* @__PURE__ */ new Map();
    conveyorScroll = 0;
    pulseTime = 0;
    flowRippleT = -1;
    // 0..1 wave sweeping down the line
    layoutStationsCount = 0;
    intakePos = { x: 0, y: 0 };
    shipPos = { x: 0, y: 0 };
    isPortrait = false;
    resizeHandler;
    constructor() {
      super("FactoryScene");
    }
    bindSimulation(sim, onStationTapped) {
      this.sim = sim;
      this.onStationTapped = onStationTapped;
    }
    triggerFlowRipple() {
      this.flowRippleT = 0;
    }
    preload() {
      this.load.image("factory_floor", "assets/backgrounds/factory_floor.png");
      this.load.image("station_cutting", "assets/sprites/station_cutting.png");
      this.load.image("station_drilling", "assets/sprites/station_drilling.png");
      this.load.image("station_assembly", "assets/sprites/station_assembly.png");
      this.load.image("station_qc", "assets/sprites/station_qc.png");
      this.load.image("station_packaging", "assets/sprites/station_packaging.png");
      this.load.spritesheet("parts_sheet", "assets/sprites/parts_sheet_4x1.png", {
        frameWidth: 512,
        frameHeight: 512,
        endFrame: 2
      });
    }
    create() {
      const { width, height } = this.scale;
      this.floorTile = this.add.tileSprite(0, 0, width, height, "factory_floor").setOrigin(0, 0).setTileScale(0.35, 0.35).setTint(14410990);
      this.conveyorGfx = this.add.graphics().setDepth(5);
      this.flowWaveGfx = this.add.graphics().setDepth(6);
      this.wipStackGfx = this.add.graphics().setDepth(15);
      this.rebuildStations();
      this.resizeHandler = () => {
        if (!this.sys || !this.sys.isActive()) return;
        this.layoutAll();
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        this.clearParts();
      });
    }
    clearParts() {
      this.partSprites.forEach((img) => img.destroy());
      this.partSprites.clear();
    }
    rebuildStations() {
      this.stationVisuals.forEach((v) => v.container.destroy(true));
      this.stationVisuals = [];
      this.clearParts();
      if (!this.sim) return;
      this.layoutStationsCount = this.sim.stations.length;
      for (let i = 0; i < this.sim.stations.length; i++) {
        const st = this.sim.stations[i];
        const container = this.add.container(0, 0).setDepth(20);
        const shadow = this.add.rectangle(4, 6, 120, 120, 988970, 0.25).setOrigin(0.5);
        const warningRing = this.add.circle(0, 0, 74, 15680580, 0.14).setStrokeStyle(5, 15680580, 0.95).setVisible(false);
        const selectRing = this.add.rectangle(0, 0, 126, 126, 3718648, 0.08).setStrokeStyle(3.5, 3718648, 1).setVisible(false);
        const basePlate = this.add.rectangle(0, 0, 114, 114, 1976635, 0.92).setStrokeStyle(2.5, st.accentColor, 0.9);
        const sprite = this.add.image(0, 0, st.spriteKey).setOrigin(0.5);
        if (st.id === "qc") {
          sprite.setAngle(90);
        }
        const progressArc = this.add.graphics();
        const nameText = this.add.text(0, -72, st.name.toUpperCase(), {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: "13px",
          fontStyle: "bold",
          color: "#f8fafc",
          backgroundColor: "#0f172a",
          padding: { x: 6, y: 2 }
        }).setOrigin(0.5);
        const cycleBarBg = this.add.rectangle(0, 68, 108, 14, 988970, 0.95).setStrokeStyle(1.5, 4674921, 1);
        const cycleBarFill = this.add.rectangle(-52, 68, 60, 10, 1096065, 1).setOrigin(0, 0.5);
        const cycleText = this.add.text(0, 84, "2.0s", {
          fontFamily: '"Space Mono", monospace',
          fontSize: "12px",
          fontStyle: "bold",
          color: "#f8fafc",
          backgroundColor: "#0f172a",
          padding: { x: 5, y: 1 }
        }).setOrigin(0.5);
        const wipBadgeBg = this.add.rectangle(-56, -46, 46, 22, 988970, 0.95).setStrokeStyle(1.5, 16096779, 1);
        const wipBadgeText = this.add.text(-56, -46, "WIP 0", {
          fontFamily: '"Space Mono", monospace',
          fontSize: "10px",
          fontStyle: "bold",
          color: "#fbbf24"
        }).setOrigin(0.5);
        const kanbanTagBg = this.add.rectangle(46, -46, 46, 20, 947344, 0.95).setStrokeStyle(1.5, 2282478, 1);
        const kanbanTagText = this.add.text(46, -46, "PUSH", {
          fontFamily: '"Space Mono", monospace',
          fontSize: "10px",
          fontStyle: "bold",
          color: "#ffffff"
        }).setOrigin(0.5);
        const statusTag = this.add.text(0, -94, "BOTTLENECK", {
          fontFamily: '"Space Mono", monospace',
          fontSize: "11px",
          fontStyle: "bold",
          color: "#ffffff",
          backgroundColor: "#dc2626",
          padding: { x: 6, y: 2 }
        }).setOrigin(0.5).setVisible(false);
        container.add([
          shadow,
          warningRing,
          selectRing,
          basePlate,
          sprite,
          progressArc,
          nameText,
          cycleBarBg,
          cycleBarFill,
          cycleText,
          wipBadgeBg,
          wipBadgeText,
          kanbanTagBg,
          kanbanTagText,
          statusTag
        ]);
        const hitZone = this.add.zone(0, 0, 134, 150).setInteractive({ useHandCursor: true });
        hitZone.on("pointerdown", () => {
          this.onStationTapped(i);
        });
        container.add(hitZone);
        this.stationVisuals.push({
          container,
          shadow,
          basePlate,
          warningRing,
          selectRing,
          sprite,
          nameText,
          cycleBarBg,
          cycleBarFill,
          cycleText,
          wipBadgeBg,
          wipBadgeText,
          kanbanTagBg,
          kanbanTagText,
          progressArc,
          statusTag,
          x: 0,
          y: 0,
          size: 110
        });
      }
      this.layoutAll();
    }
    layoutAll() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (this.floorTile) {
        this.floorTile.setSize(w, h);
      }
      const n = this.stationVisuals.length;
      if (n === 0) return;
      this.isPortrait = h > w * 1.05;
      const topSafe = this.isPortrait ? Math.max(250, h * 0.32) : Math.min(165, h * 0.25);
      const botSafe = this.isPortrait ? Math.max(195, h * 0.24) : Math.min(125, h * 0.2);
      const usableH = Math.max(180, h - topSafe - botSafe);
      const centerY = topSafe + usableH * 0.5;
      if (!this.isPortrait) {
        const marginX = Math.max(66, w * 0.08);
        const spanW = Math.max(240, w - marginX * 2);
        const stepX = n > 1 ? spanW / (n - 1) : 0;
        const stationSize = import_phaser.default.Math.Clamp(
          Math.min(stepX * 0.56, usableH * 0.54),
          68,
          120
        );
        const scaleFactor = stationSize / 114;
        for (let i = 0; i < n; i++) {
          const v = this.stationVisuals[i];
          v.x = marginX + i * stepX;
          v.y = centerY;
          v.size = stationSize;
          v.container.setPosition(v.x, v.y).setScale(scaleFactor);
          v.sprite.setDisplaySize(102, 102);
          if (this.sim.stations[i]?.id === "qc") {
            v.sprite.setAngle(90);
          }
        }
        this.intakePos = { x: Math.max(12, this.stationVisuals[0].x - stepX * 0.45), y: centerY };
        this.shipPos = {
          x: Math.min(w - 12, this.stationVisuals[n - 1].x + stepX * 0.45),
          y: centerY
        };
      } else {
        const row1Count = Math.ceil(n / 2);
        const row2Count = n - row1Count;
        const row1Y = topSafe + usableH * 0.28;
        const row2Y = topSafe + usableH * 0.74;
        const marginX = Math.max(60, w * 0.16);
        const spanW = Math.max(160, w - marginX * 2);
        const stationSize = import_phaser.default.Math.Clamp(Math.min(w * 0.24, usableH * 0.27), 66, 98);
        const scaleFactor = stationSize / 114;
        for (let i = 0; i < n; i++) {
          const v = this.stationVisuals[i];
          if (i < row1Count) {
            const t = row1Count > 1 ? i / (row1Count - 1) : 0.5;
            v.x = marginX + t * spanW;
            v.y = row1Y;
          } else {
            const j = i - row1Count;
            const t = row2Count > 1 ? 1 - j / (row2Count - 1) : 0.5;
            v.x = marginX + t * spanW;
            v.y = row2Y;
          }
          v.size = stationSize;
          v.container.setPosition(v.x, v.y).setScale(scaleFactor);
          v.sprite.setDisplaySize(102, 102);
          if (this.sim.stations[i]?.id === "qc") {
            v.sprite.setAngle(90);
          }
        }
        this.intakePos = { x: Math.max(8, this.stationVisuals[0].x - 56), y: row1Y };
        this.shipPos = {
          x: Math.max(8, this.stationVisuals[n - 1].x - 56),
          y: row2Y
        };
      }
    }
    update(_time, delta) {
      if (!this.sim) return;
      if (this.sim.stations.length !== this.layoutStationsCount) {
        this.rebuildStations();
      }
      const dt = Math.min(delta / 1e3, 0.05);
      this.pulseTime += dt;
      const beltSpeed = this.sim.metrics.inFlowState ? 54 : 32;
      if (!this.sim.paused) {
        this.conveyorScroll = (this.conveyorScroll + dt * beltSpeed) % 24;
      }
      if (this.flowRippleT >= 0) {
        this.flowRippleT += dt * 0.85;
        if (this.flowRippleT > 1.3) this.flowRippleT = -1;
      }
      this.drawConveyors();
      this.updateStationVisuals();
      this.updateTransitParts();
      this.drawWipStacks();
    }
    getSegmentEndpoints(fromIndex, toIndex) {
      const n = this.stationVisuals.length;
      const p1 = fromIndex < 0 ? this.intakePos : this.stationVisuals[Math.min(n - 1, fromIndex)];
      const p2 = toIndex >= n ? this.shipPos : this.stationVisuals[Math.max(0, toIndex)];
      return { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y };
    }
    drawConveyors() {
      const g = this.conveyorGfx;
      const wg = this.flowWaveGfx;
      g.clear();
      wg.clear();
      const n = this.stationVisuals.length;
      if (n === 0) return;
      const inFlow = this.sim.metrics.inFlowState;
      const railColor = inFlow ? 1096065 : 3359061;
      const beltColor = inFlow ? 413243 : 1976635;
      const chevronColor = inFlow ? 3462041 : 6583435;
      const segments = [];
      segments.push({ ...this.getSegmentEndpoints(-1, 0), idx: 0 });
      for (let i = 0; i < n - 1; i++) {
        segments.push({ ...this.getSegmentEndpoints(i, i + 1), idx: i + 1 });
      }
      segments.push({ ...this.getSegmentEndpoints(n - 1, n), idx: n });
      const beltWidth = this.isPortrait ? 24 : 30;
      for (const seg of segments) {
        const dx = seg.x2 - seg.x1;
        const dy = seg.y2 - seg.y1;
        const len = Math.hypot(dx, dy);
        if (len < 1) continue;
        const ux = dx / len;
        const uy = dy / len;
        const nx = -uy;
        const ny = ux;
        g.lineStyle(beltWidth + 8, railColor, 1);
        g.beginPath();
        g.moveTo(seg.x1, seg.y1);
        g.lineTo(seg.x2, seg.y2);
        g.strokePath();
        g.lineStyle(beltWidth, beltColor, 1);
        g.beginPath();
        g.moveTo(seg.x1, seg.y1);
        g.lineTo(seg.x2, seg.y2);
        g.strokePath();
        g.lineStyle(2.5, chevronColor, inFlow ? 0.9 : 0.65);
        for (let d = this.conveyorScroll; d < len - 6; d += 24) {
          const cx = seg.x1 + ux * d;
          const cy = seg.y1 + uy * d;
          const tipX = cx + ux * 5;
          const tipY = cy + uy * 5;
          const wing = beltWidth * 0.28;
          g.beginPath();
          g.moveTo(cx - ux * 4 + nx * wing, cy - uy * 4 + ny * wing);
          g.lineTo(tipX, tipY);
          g.lineTo(cx - ux * 4 - nx * wing, cy - uy * 4 - ny * wing);
          g.strokePath();
        }
      }
      if (this.flowRippleT >= 0) {
        const totalSegs = segments.length;
        const wavePos = this.flowRippleT * totalSegs;
        for (let s = 0; s < totalSegs; s++) {
          const localT = wavePos - s;
          if (localT >= -0.35 && localT <= 1.2) {
            const seg = segments[s];
            const clamped = import_phaser.default.Math.Clamp(localT, 0, 1);
            const wx = import_phaser.default.Math.Linear(seg.x1, seg.x2, clamped);
            const wy = import_phaser.default.Math.Linear(seg.y1, seg.y2, clamped);
            wg.fillStyle(3462041, 0.32);
            wg.fillCircle(wx, wy, 48);
            wg.fillStyle(7268279, 0.65);
            wg.fillCircle(wx, wy, 22);
          }
        }
      }
    }
    updateStationVisuals() {
      const { stations, metrics, selectedStationIndex, shift } = this.sim;
      const pulse = 0.5 + 0.5 * Math.sin(this.pulseTime * 6.5);
      for (let i = 0; i < stations.length; i++) {
        const st = stations[i];
        const v = this.stationVisuals[i];
        if (!v) continue;
        const isBn = i === metrics.bottleneckIndex;
        const isSelected = i === selectedStationIndex;
        const isFlow = metrics.inFlowState;
        if (isBn) {
          v.warningRing.setVisible(true);
          v.warningRing.setScale(1 + pulse * 0.14);
          v.warningRing.setFillStyle(15680580, 0.12 + pulse * 0.14);
          v.warningRing.setStrokeStyle(5, 16281969, 0.75 + pulse * 0.25);
          v.statusTag.setVisible(true);
          v.statusTag.setText(st.jammed ? "JAMMED!" : "BOTTLENECK");
          v.statusTag.setBackgroundColor("#dc2626");
        } else if (st.jammed) {
          v.warningRing.setVisible(true);
          v.warningRing.setScale(1 + pulse * 0.1);
          v.warningRing.setStrokeStyle(4, 16096779, 0.9);
          v.statusTag.setVisible(true);
          v.statusTag.setText("JAMMED!");
          v.statusTag.setBackgroundColor("#d97706");
        } else if (isFlow) {
          v.warningRing.setVisible(true);
          v.warningRing.setScale(1.03);
          v.warningRing.setFillStyle(1096065, 0.12);
          v.warningRing.setStrokeStyle(3.5, 3462041, 0.85);
          v.statusTag.setVisible(true);
          v.statusTag.setText("FLOW \u2713");
          v.statusTag.setBackgroundColor("#059669");
        } else if (st.blockedByKanban) {
          v.warningRing.setVisible(false);
          v.statusTag.setVisible(true);
          v.statusTag.setText("KANBAN WAIT");
          v.statusTag.setBackgroundColor("#0e7490");
        } else {
          v.warningRing.setVisible(false);
          v.statusTag.setVisible(false);
        }
        v.selectRing.setVisible(isSelected);
        const norm = import_phaser.default.Math.Clamp(st.cycleTime / 7, 0.12, 1);
        v.cycleBarFill.width = 104 * norm;
        const barColor = st.cycleTime > shift.taktTimeTarget ? 15680580 : isFlow ? 1096065 : 3718648;
        v.cycleBarFill.setFillStyle(barColor, 1);
        v.cycleText.setText(`${st.cycleTime.toFixed(1)}s (${st.tasks}t)`);
        v.wipBadgeText.setText(`WIP ${st.buffer}`);
        const wipHot = st.buffer >= 5;
        v.wipBadgeBg.setStrokeStyle(1.5, wipHot ? 15680580 : st.buffer >= 3 ? 16096779 : 6583435, 1);
        v.wipBadgeText.setColor(wipHot ? "#f87171" : st.buffer >= 3 ? "#fbbf24" : "#e2e8f0");
        if (st.mode === "pull") {
          v.kanbanTagBg.setFillStyle(947344, 0.95);
          v.kanbanTagBg.setStrokeStyle(1.5, 2282478, 1);
          v.kanbanTagText.setText("PULL");
        } else {
          v.kanbanTagBg.setFillStyle(7877903, 0.92);
          v.kanbanTagBg.setStrokeStyle(1.5, 16096779, 1);
          v.kanbanTagText.setText("PUSH");
        }
        v.progressArc.clear();
        if (st.processing) {
          const arcColor = st.blockedByKanban ? 2282478 : isFlow ? 3462041 : 16498468;
          v.progressArc.lineStyle(4, arcColor, 0.95);
          v.progressArc.beginPath();
          v.progressArc.arc(
            0,
            0,
            48,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * import_phaser.default.Math.Clamp(st.progress, 0, 1),
            false
          );
          v.progressArc.strokePath();
        }
      }
    }
    updateTransitParts() {
      const activeIds = /* @__PURE__ */ new Set();
      for (const part of this.sim.transitParts) {
        activeIds.add(part.id);
        let sprite = this.partSprites.get(part.id);
        if (!sprite) {
          sprite = this.add.image(0, 0, "parts_sheet", part.stage).setDepth(16).setOrigin(0.5);
          this.partSprites.set(part.id, sprite);
        } else {
          sprite.setFrame(part.stage);
        }
        const seg = this.getSegmentEndpoints(part.fromIndex, part.toIndex);
        const x = import_phaser.default.Math.Linear(seg.x1, seg.x2, part.t);
        const y = import_phaser.default.Math.Linear(seg.y1, seg.y2, part.t);
        const partSize = this.isPortrait ? 24 : 30;
        sprite.setPosition(x, y).setDisplaySize(partSize, partSize);
        if (part.defective) {
          sprite.setTint(16281969);
        } else if (this.sim.metrics.inFlowState) {
          sprite.setTint(13761253);
        } else {
          sprite.clearTint();
        }
      }
      for (const [id, sprite] of this.partSprites.entries()) {
        if (!activeIds.has(id)) {
          sprite.destroy();
          this.partSprites.delete(id);
        }
      }
    }
    drawWipStacks() {
      const g = this.wipStackGfx;
      g.clear();
      for (let i = 1; i < this.sim.stations.length; i++) {
        const st = this.sim.stations[i];
        if (st.buffer <= 0) continue;
        const seg = this.getSegmentEndpoints(i - 1, i);
        const dx = seg.x2 - seg.x1;
        const dy = seg.y2 - seg.y1;
        const len = Math.hypot(dx, dy);
        if (len < 1) continue;
        const ux = dx / len;
        const uy = dy / len;
        const nx = -uy;
        const ny = ux;
        const anchorDist = Math.max(24, len - this.stationVisuals[i].size * 0.62);
        const baseX = seg.x1 + ux * anchorDist;
        const baseY = seg.y1 + uy * anchorDist;
        const count = Math.min(10, st.buffer);
        for (let k = 0; k < count; k++) {
          const col = k % 2;
          const row = Math.floor(k / 2);
          const offsetAlong = -row * 10;
          const offsetSide = (col === 0 ? -1 : 1) * 9;
          const px = baseX + ux * offsetAlong + nx * offsetSide;
          const py = baseY + uy * offsetAlong + ny * offsetSide;
          const isOverflow = k >= 4;
          g.fillStyle(isOverflow ? 15680580 : 16096779, 0.95);
          g.fillRoundedRect(px - 6, py - 6, 12, 12, 3);
          g.lineStyle(1.5, 988970, 1);
          g.strokeRoundedRect(px - 6, py - 6, 12, 12, 3);
        }
      }
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/shifts.ts
  var SHIFTS = [
    {
      index: 0,
      code: "SHIFT 1",
      name: "Bottleneck Basics",
      subtitle: "Spot the slowest station, redistribute tasks, and activate Kanban Pull.",
      taktTimeTarget: 3.6,
      maxWipTarget: 6,
      maxDefectPctTarget: 15,
      flowHoldSeconds: 10,
      kanbanUnlocked: true,
      qualityTuneUnlocked: false,
      guidedTutorial: true,
      introConcept: "bottleneck",
      stations: [
        {
          id: "cutting",
          name: "Cutting",
          spriteKey: "station_cutting",
          accentColor: 16096779,
          initialTasks: 2,
          baseTaskTime: 1,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.01
        },
        {
          id: "drilling",
          name: "Drilling",
          spriteKey: "station_drilling",
          accentColor: 3900150,
          initialTasks: 2,
          baseTaskTime: 1,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.01
        },
        {
          id: "assembly",
          name: "Assembly",
          spriteKey: "station_assembly",
          accentColor: 15381256,
          initialTasks: 6,
          baseTaskTime: 1,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.02
        },
        {
          id: "packaging",
          name: "Packaging",
          spriteKey: "station_packaging",
          accentColor: 1096065,
          initialTasks: 2,
          baseTaskTime: 1,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.01
        }
      ]
    },
    {
      index: 1,
      code: "SHIFT 2",
      name: "Kanban Pull System",
      subtitle: "Fast upstream machines are flooding WIP! Cap buffers with Kanban cards and balance all 5 stations.",
      taktTimeTarget: 3.2,
      maxWipTarget: 5,
      maxDefectPctTarget: 10,
      flowHoldSeconds: 12,
      kanbanUnlocked: true,
      qualityTuneUnlocked: false,
      guidedTutorial: false,
      introConcept: "kanban_pull",
      stations: [
        {
          id: "cutting",
          name: "Cutting",
          spriteKey: "station_cutting",
          accentColor: 16096779,
          initialTasks: 2,
          baseTaskTime: 0.9,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 1,
          baseDefectRate: 0.01
        },
        {
          id: "drilling",
          name: "Drilling",
          spriteKey: "station_drilling",
          accentColor: 3900150,
          initialTasks: 5,
          baseTaskTime: 0.95,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.02
        },
        {
          id: "assembly",
          name: "Assembly",
          spriteKey: "station_assembly",
          accentColor: 15381256,
          initialTasks: 2,
          baseTaskTime: 0.95,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.02
        },
        {
          id: "qc",
          name: "Quality Check",
          spriteKey: "station_qc",
          accentColor: 440020,
          initialTasks: 5,
          baseTaskTime: 0.95,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.01
        },
        {
          id: "packaging",
          name: "Packaging",
          spriteKey: "station_packaging",
          accentColor: 1096065,
          initialTasks: 2,
          baseTaskTime: 0.9,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.01
        }
      ]
    },
    {
      index: 2,
      code: "SHIFT 3",
      name: "Takt Time & Six Sigma",
      subtitle: "High customer demand! Hit 2.8s Takt Time, activate Pull, and tune station quality to slash defects.",
      taktTimeTarget: 2.8,
      maxWipTarget: 5,
      maxDefectPctTarget: 4,
      flowHoldSeconds: 14,
      kanbanUnlocked: true,
      qualityTuneUnlocked: true,
      guidedTutorial: false,
      introConcept: "takt_time",
      stations: [
        {
          id: "cutting",
          name: "Cutting",
          spriteKey: "station_cutting",
          accentColor: 16096779,
          initialTasks: 2,
          baseTaskTime: 0.85,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 1,
          baseDefectRate: 0.05
        },
        {
          id: "drilling",
          name: "Drilling",
          spriteKey: "station_drilling",
          accentColor: 3900150,
          initialTasks: 6,
          baseTaskTime: 0.85,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.08
        },
        {
          id: "assembly",
          name: "Assembly",
          spriteKey: "station_assembly",
          accentColor: 15381256,
          initialTasks: 4,
          baseTaskTime: 0.85,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.09
        },
        {
          id: "qc",
          name: "Quality Check",
          spriteKey: "station_qc",
          accentColor: 440020,
          initialTasks: 2,
          baseTaskTime: 0.85,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.04
        },
        {
          id: "packaging",
          name: "Packaging",
          spriteKey: "station_packaging",
          accentColor: 1096065,
          initialTasks: 2,
          baseTaskTime: 0.85,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.05
        }
      ]
    },
    {
      index: 3,
      code: "FREE PLAY",
      name: "Master Engineer Floor",
      subtitle: "Experiment freely with Push vs. Pull, task balancing, speed boosts, and Six Sigma tuning.",
      taktTimeTarget: 2.6,
      maxWipTarget: 5,
      maxDefectPctTarget: 3,
      flowHoldSeconds: 999999,
      kanbanUnlocked: true,
      qualityTuneUnlocked: true,
      guidedTutorial: false,
      stations: [
        {
          id: "cutting",
          name: "Cutting",
          spriteKey: "station_cutting",
          accentColor: 16096779,
          initialTasks: 3,
          baseTaskTime: 0.8,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.04
        },
        {
          id: "drilling",
          name: "Drilling",
          spriteKey: "station_drilling",
          accentColor: 3900150,
          initialTasks: 5,
          baseTaskTime: 0.85,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.06
        },
        {
          id: "assembly",
          name: "Assembly",
          spriteKey: "station_assembly",
          accentColor: 15381256,
          initialTasks: 5,
          baseTaskTime: 0.85,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.07
        },
        {
          id: "qc",
          name: "Quality Check",
          spriteKey: "station_qc",
          accentColor: 440020,
          initialTasks: 2,
          baseTaskTime: 0.8,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.03
        },
        {
          id: "packaging",
          name: "Packaging",
          spriteKey: "station_packaging",
          accentColor: 1096065,
          initialTasks: 2,
          baseTaskTime: 0.8,
          initialMode: "push",
          kanbanLimit: 2,
          initialSpeedBoost: 0,
          baseDefectRate: 0.04
        }
      ]
    }
  ];

  // src/simulation.ts
  var FactorySimulation = class extends eventemitter3_default {
    shift = SHIFTS[0];
    stations = [];
    transitParts = [];
    metrics;
    selectedStationIndex = 0;
    tutorialStep = 0;
    paused = false;
    elapsedSec = 0;
    flowHoldTimer = 0;
    shiftCompleted = false;
    nextPartId = 1;
    recentShipTimestamps = [];
    recentDefectFlags = [];
    wasInFlowState = false;
    lastWarnTime = -10;
    wipConceptTriggered = false;
    defectConceptTriggered = false;
    kanbanUsedCount = 0;
    taskShiftedCount = 0;
    constructor(shiftIndex = 0) {
      super();
      this.metrics = this.createEmptyMetrics();
      this.loadShift(shiftIndex);
    }
    createEmptyMetrics() {
      return {
        throughputPerMin: 10,
        totalWip: 0,
        leadTimeSec: 12,
        defectRatePct: 0,
        dailyProfit: 1200,
        bottleneckIndex: -1,
        maxCycleTime: 6,
        minCycleTime: 2,
        inFlowState: false,
        flowProgress: 0,
        partsShipped: 0,
        defectsTotal: 0
      };
    }
    loadShift(shiftIndex) {
      const idx = Math.max(0, Math.min(SHIFTS.length - 1, shiftIndex));
      this.shift = SHIFTS[idx];
      this.stations = this.shift.stations.map((cfg) => {
        const st = {
          id: cfg.id,
          name: cfg.name,
          spriteKey: cfg.spriteKey,
          accentColor: cfg.accentColor,
          tasks: cfg.initialTasks,
          baseTaskTime: cfg.baseTaskTime,
          speedBoost: cfg.initialSpeedBoost,
          qualityTuned: false,
          mode: cfg.initialMode,
          kanbanLimit: cfg.kanbanLimit,
          buffer: 0,
          processing: false,
          progress: 0,
          blockedByKanban: false,
          jammed: false,
          jamTimer: 0,
          baseDefectRate: cfg.baseDefectRate,
          defectsProduced: 0,
          partsCompleted: 0,
          cycleTime: 1
        };
        st.cycleTime = this.computeCycleTime(st, false);
        return st;
      });
      if (this.stations.length >= 3) {
        this.stations[1].buffer = 1;
        const bnIdx = this.findSlowestIndex();
        if (bnIdx > 0) {
          this.stations[bnIdx].buffer = 3;
        }
      }
      this.transitParts = [];
      this.elapsedSec = 0;
      this.flowHoldTimer = 0;
      this.shiftCompleted = false;
      this.wasInFlowState = false;
      this.recentShipTimestamps = [];
      this.recentDefectFlags = [];
      this.wipConceptTriggered = false;
      this.defectConceptTriggered = false;
      this.kanbanUsedCount = 0;
      this.taskShiftedCount = 0;
      this.tutorialStep = this.shift.guidedTutorial ? 0 : 99;
      this.selectedStationIndex = 0;
      this.recomputeMetrics();
      this.emit("stateChanged");
    }
    computeCycleTime(st, inFlow) {
      const speedMult = 1 + st.speedBoost * 0.28;
      const flowBonus = inFlow ? 1.18 : 1;
      return Math.max(0.7, st.tasks * st.baseTaskTime / (speedMult * flowBonus));
    }
    findSlowestIndex() {
      let maxIdx = 0;
      let maxCt = -1;
      for (let i = 0; i < this.stations.length; i++) {
        if (this.stations[i].cycleTime > maxCt) {
          maxCt = this.stations[i].cycleTime;
          maxIdx = i;
        }
      }
      return maxIdx;
    }
    countTransitTo(targetIndex) {
      let count = 0;
      for (const p of this.transitParts) {
        if (p.toIndex === targetIndex) count++;
      }
      return count;
    }
    selectStation(index) {
      if (index < 0 || index >= this.stations.length) return;
      this.selectedStationIndex = index;
      if (this.shift.guidedTutorial && this.tutorialStep === 0 && index === this.metrics.bottleneckIndex) {
        this.tutorialStep = 1;
        this.emit("conceptTrigger", "wip");
      }
      this.emit("stateChanged");
    }
    shiftTask(fromIndex, direction) {
      const toIndex = fromIndex + direction;
      if (fromIndex < 0 || fromIndex >= this.stations.length) return false;
      if (toIndex < 0 || toIndex >= this.stations.length) return false;
      const src = this.stations[fromIndex];
      const dst = this.stations[toIndex];
      if (src.tasks <= 1 || dst.tasks >= 9) return false;
      src.tasks -= 1;
      dst.tasks += 1;
      this.taskShiftedCount++;
      src.cycleTime = this.computeCycleTime(src, this.metrics.inFlowState);
      dst.cycleTime = this.computeCycleTime(dst, this.metrics.inFlowState);
      this.recomputeMetrics();
      if (this.shift.guidedTutorial && this.tutorialStep === 1 && this.metrics.maxCycleTime <= this.shift.taktTimeTarget) {
        this.tutorialStep = 2;
        this.emit("conceptTrigger", "kanban_pull");
      }
      this.emit("stateChanged");
      return true;
    }
    toggleKanban(stationIndex) {
      if (!this.shift.kanbanUnlocked) return false;
      const st = this.stations[stationIndex];
      if (!st) return false;
      st.mode = st.mode === "push" ? "pull" : "push";
      if (st.mode === "pull") {
        this.kanbanUsedCount++;
        if (this.shift.guidedTutorial && this.tutorialStep === 2) {
          this.tutorialStep = 3;
        }
      }
      this.recomputeMetrics();
      this.emit("stateChanged");
      return true;
    }
    setAllKanban(mode) {
      if (!this.shift.kanbanUnlocked) return false;
      for (const st of this.stations) {
        st.mode = mode;
      }
      if (mode === "pull") {
        this.kanbanUsedCount += this.stations.length;
        if (this.shift.guidedTutorial && this.tutorialStep === 2) {
          this.tutorialStep = 3;
        }
      }
      this.recomputeMetrics();
      this.emit("stateChanged");
      return true;
    }
    boostStationSpeed(stationIndex) {
      const st = this.stations[stationIndex];
      if (!st) return false;
      const prevBottleneck = this.metrics.bottleneckIndex;
      st.speedBoost = (st.speedBoost + 1) % 3;
      st.cycleTime = this.computeCycleTime(st, this.metrics.inFlowState);
      if (st.speedBoost > 0 && prevBottleneck !== -1 && stationIndex !== prevBottleneck && stationIndex < prevBottleneck) {
        this.emit("conceptTrigger", "non_bottleneck_trap");
        this.emit(
          "coachHint",
          `Speeding up ${st.name} (not the bottleneck) pushes extra WIP into ${this.stations[prevBottleneck].name}!`,
          "warning"
        );
      }
      this.recomputeMetrics();
      this.emit("stateChanged");
      return true;
    }
    tuneQuality(stationIndex) {
      const st = this.stations[stationIndex];
      if (!st) return false;
      st.jammed = false;
      st.jamTimer = 0;
      if (this.shift.qualityTuneUnlocked && !st.qualityTuned) {
        st.qualityTuned = true;
        this.emit(
          "coachHint",
          `${st.name} Six Sigma sensors tuned\u2014defect rate slashed!`,
          "success"
        );
      }
      this.recomputeMetrics();
      this.emit("stateChanged");
      return true;
    }
    step(dt) {
      if (this.paused || dt <= 0) return;
      const clampedDt = Math.min(dt, 0.1);
      this.elapsedSec += clampedDt;
      const inFlow = this.metrics.inFlowState;
      const conveyorSpeed = inFlow ? 1.55 : 1.05;
      for (let i = this.transitParts.length - 1; i >= 0; i--) {
        const part = this.transitParts[i];
        part.t += clampedDt * conveyorSpeed;
        if (part.t >= 1) {
          this.transitParts.splice(i, 1);
          if (part.toIndex >= this.stations.length) {
            this.metrics.partsShipped++;
            if (part.defective) this.metrics.defectsTotal++;
            this.recentShipTimestamps.push(this.elapsedSec);
            this.recentDefectFlags.push(part.defective);
            if (this.recentDefectFlags.length > 24) {
              this.recentDefectFlags.shift();
            }
            this.emit("partShipped", part.defective);
          } else {
            const dest = this.stations[part.toIndex];
            dest.buffer = Math.min(12, dest.buffer + 1);
          }
        }
      }
      while (this.recentShipTimestamps.length > 0 && this.elapsedSec - this.recentShipTimestamps[0] > 30) {
        this.recentShipTimestamps.shift();
      }
      for (let i = 0; i < this.stations.length; i++) {
        const st = this.stations[i];
        st.cycleTime = this.computeCycleTime(st, inFlow);
        if (st.jammed) {
          st.jamTimer -= clampedDt;
          if (st.jamTimer <= 0) {
            st.jammed = false;
            st.jamTimer = 0;
          }
          continue;
        }
        const next = i + 1 < this.stations.length ? this.stations[i + 1] : null;
        const downstreamPullBlocked = next !== null && next.mode === "pull" && next.buffer + this.countTransitTo(i + 1) >= next.kanbanLimit;
        const intakePullBlocked = i === 0 && st.mode === "pull" && next !== null && next.buffer + this.countTransitTo(1) >= st.kanbanLimit;
        st.blockedByKanban = downstreamPullBlocked || intakePullBlocked;
        if (!st.processing) {
          const hasInput = i === 0 ? true : st.buffer > 0;
          if (hasInput && !st.blockedByKanban) {
            if (i > 0) st.buffer -= 1;
            st.processing = true;
            st.progress = 0;
          }
        } else {
          st.progress += clampedDt / st.cycleTime;
          if (st.progress >= 1) {
            if (st.blockedByKanban) {
              st.progress = 1;
            } else {
              st.processing = false;
              st.progress = 0;
              st.partsCompleted++;
              const overload = Math.max(0, st.buffer - 4);
              const tunedFactor = st.qualityTuned ? 0.15 : 1;
              const defectChance = Math.min(
                0.45,
                st.baseDefectRate * tunedFactor + overload * 0.045
              );
              const isDefective = Math.random() < defectChance;
              if (isDefective) {
                st.defectsProduced++;
              }
              if (overload >= 2 && Math.random() < 0.08 * overload) {
                st.jammed = true;
                st.jamTimer = 2.4;
                this.emit("stationJam", i);
                if (!this.defectConceptTriggered && this.shift.index >= 1) {
                  this.defectConceptTriggered = true;
                  this.emit("conceptTrigger", "lead_time_defects");
                }
              }
              const stage = i >= this.stations.length - 1 ? 2 : i >= 1 ? 1 : 0;
              this.transitParts.push({
                id: this.nextPartId++,
                fromIndex: i,
                toIndex: i + 1,
                t: 0,
                stage,
                defective: isDefective
              });
            }
          }
        }
      }
      this.recomputeMetrics();
      if (!this.wipConceptTriggered && this.metrics.totalWip >= 7 && !this.shift.guidedTutorial) {
        this.wipConceptTriggered = true;
        this.emit("conceptTrigger", "wip");
      }
      if (this.metrics.bottleneckIndex !== -1 && this.stations[this.metrics.bottleneckIndex].buffer >= 6 && this.elapsedSec - this.lastWarnTime > 12) {
        this.lastWarnTime = this.elapsedSec;
        this.emit("bottleneckWarn", this.metrics.bottleneckIndex);
      }
      if (this.metrics.inFlowState) {
        if (!this.wasInFlowState) {
          this.wasInFlowState = true;
          this.emit("flowRipple");
        }
        if (!this.shiftCompleted && this.shift.flowHoldSeconds < 9999) {
          this.flowHoldTimer += clampedDt;
          this.metrics.flowProgress = Math.min(
            1,
            this.flowHoldTimer / this.shift.flowHoldSeconds
          );
          if (this.flowHoldTimer >= this.shift.flowHoldSeconds) {
            this.shiftCompleted = true;
            this.emit("shiftComplete", this.shift.index, { ...this.metrics });
          }
        }
      } else {
        this.wasInFlowState = false;
        this.flowHoldTimer = Math.max(0, this.flowHoldTimer - clampedDt * 0.35);
        this.metrics.flowProgress = this.shift.flowHoldSeconds < 9999 ? Math.min(1, this.flowHoldTimer / this.shift.flowHoldSeconds) : 0;
      }
    }
    recomputeMetrics() {
      let maxCt = 0;
      let minCt = Infinity;
      let slowestIdx = 0;
      let sumBuffers = 0;
      let sumCycle = 0;
      let pullStations = 0;
      let effectiveBaseDefectSum = 0;
      for (let i = 0; i < this.stations.length; i++) {
        const st = this.stations[i];
        if (st.cycleTime > maxCt) {
          maxCt = st.cycleTime;
          slowestIdx = i;
        }
        if (st.cycleTime < minCt) {
          minCt = st.cycleTime;
        }
        sumBuffers += st.buffer;
        sumCycle += st.cycleTime;
        if (st.mode === "pull") pullStations++;
        const overload = Math.max(0, st.buffer - 4);
        const tunedFactor = st.qualityTuned ? 0.15 : 1;
        effectiveBaseDefectSum += st.baseDefectRate * tunedFactor + overload * 0.03;
      }
      const totalWip = sumBuffers + this.transitParts.length;
      const isImbalanced = maxCt > this.shift.taktTimeTarget || maxCt > minCt * 1.25;
      const bottleneckIndex = isImbalanced ? slowestIdx : -1;
      const jammedCount = this.stations.filter((s) => s.jammed).length;
      const theoreticalTpm = 60 / Math.max(0.7, maxCt) * (1 - jammedCount * 0.22);
      const windowSec = Math.min(30, Math.max(6, this.elapsedSec));
      const observedTpm = this.recentShipTimestamps.length >= 3 ? this.recentShipTimestamps.length / windowSec * 60 : theoreticalTpm;
      const throughputPerMin = Math.round((theoreticalTpm * 0.7 + observedTpm * 0.3) * 10) / 10;
      const liveRiskPct = Math.min(40, effectiveBaseDefectSum / this.stations.length * 100 * 1.6);
      const observedDefPct = this.recentDefectFlags.length >= 4 ? this.recentDefectFlags.filter(Boolean).length / this.recentDefectFlags.length * 100 : liveRiskPct;
      const defectRatePct = Math.round((liveRiskPct * 0.65 + observedDefPct * 0.35) * 10) / 10;
      const partsPerSec = Math.max(0.08, throughputPerMin / 60);
      const leadTimeSec = Math.round((sumCycle + totalWip / partsPerSec) * 10) / 10;
      const meetsTakt = maxCt <= this.shift.taktTimeTarget + 0.05;
      const meetsWip = totalWip <= this.shift.maxWipTarget;
      const meetsDefects = defectRatePct <= this.shift.maxDefectPctTarget;
      const meetsPull = !this.shift.guidedTutorial || pullStations >= 1;
      const inFlowState = meetsTakt && meetsWip && meetsDefects && meetsPull;
      const goodUnitsPerDay = throughputPerMin * 60 * 8 * (1 - defectRatePct / 100);
      const defectUnitsPerDay = throughputPerMin * 60 * 8 * (defectRatePct / 100);
      const revenue = goodUnitsPerDay * 1.4;
      const scrapCost = defectUnitsPerDay * 4.5;
      const wipHoldingCost = Math.max(0, totalWip - 3) * 180;
      const flowBonus = inFlowState ? 1400 : 0;
      const dailyProfit = Math.max(
        0,
        Math.round(revenue - scrapCost - wipHoldingCost + flowBonus)
      );
      this.metrics = {
        ...this.metrics,
        throughputPerMin,
        totalWip,
        leadTimeSec,
        defectRatePct,
        dailyProfit,
        bottleneckIndex,
        maxCycleTime: Math.round(maxCt * 10) / 10,
        minCycleTime: Math.round(minCt * 10) / 10,
        inFlowState,
        flowProgress: this.metrics.flowProgress
      };
    }
  };

  // src/concepts.ts
  var CONCEPTS = {
    bottleneck: {
      id: "bottleneck",
      eyebrow: "Theory of Constraints",
      term: "What is a Bottleneck?",
      plainDefinition: "A bottleneck is the single slowest station on your factory floor. Just like the narrow neck of a bottle limits how fast water pours out, the slowest machine sets the top speed of the entire factory.",
      realWorldExample: "Real-World Link: In a school cafeteria line, if the cashier takes 30 seconds per student while food servers take 5 seconds, making the food servers faster will not speed up lunch\u2014only helping the cashier does!"
    },
    wip: {
      id: "wip",
      eyebrow: "Lean Manufacturing",
      term: "Work-in-Process (WIP) Inventory",
      plainDefinition: "WIP is all the half-built parts sitting in piles between machines. High WIP clogs the floor, hides quality defects, and makes every customer order wait much longer to finish.",
      realWorldExample: "Real-World Link: Think of half-finished homework assignments stacked on a desk. Finishing one assignment cleanly beats having 12 half-done pages piling up!"
    },
    non_bottleneck_trap: {
      id: "non_bottleneck_trap",
      eyebrow: "Theory of Constraints Alert",
      term: "Why Speeding Up Fast Machines Backfires",
      plainDefinition: "Speeding up a station that is NOT the bottleneck cannot increase total factory output. Instead, it pushes extra half-built parts into the bottleneck, creating huge WIP pileups, jams, and wasted money!",
      realWorldExample: "Real-World Link: Always focus improvements on the pulsing red Bottleneck first\u2014shift tasks away from it to faster neighbors instead of rushing non-bottlenecks."
    },
    kanban_pull: {
      id: "kanban_pull",
      eyebrow: "Lean Pull Systems",
      term: "Push vs. Pull (Kanban Cards)",
      plainDefinition: "In a PUSH system, machines keep making parts nonstop even when the next station is jammed. In a PULL system, a Kanban signal card tells the upstream machine to pause until the next station has space.",
      realWorldExample: "Real-World Link: Grocery stores use Kanban! Staff only restock a shelf when customers pull items off it and leave an empty spot\u2014keeping stock fresh and uncluttered."
    },
    takt_time: {
      id: "takt_time",
      eyebrow: "Production Pacing",
      term: "Takt Time (The Factory Heartbeat)",
      plainDefinition: "Takt Time is the target pace needed to meet customer orders on time. If every station runs at or faster than the Takt Time, parts glide smoothly without piling up or falling behind.",
      realWorldExample: "Real-World Link: Like a metronome in a school band\u2014every musician plays to the same steady beat so the whole song stays in sync."
    },
    lead_time_defects: {
      id: "lead_time_defects",
      eyebrow: "Six Sigma & Quality",
      term: "Lead Time & Defect Prevention",
      plainDefinition: "Lead Time is how long one part takes from start to finish. When buffers overflow, parts get bumped and jammed, causing defects. Tuning station quality and capping WIP slashes both Lead Time and defects!",
      realWorldExample: "Real-World Link: Quality engineers use Six Sigma checks right at the source so flawed parts are prevented early instead of scrapped at the end."
    }
  };
  var CONCEPT_ORDER = [
    "bottleneck",
    "wip",
    "non_bottleneck_trap",
    "kanban_pull",
    "takt_time",
    "lead_time_defects"
  ];
  var TUTORIAL_STEPS = [
    {
      step: 0,
      badge: "STEP 1 / 4",
      text: "Spot the Bottleneck! Tap the pulsing red ASSEMBLY station\u2014it is the slowest machine on the floor.",
      tone: "warning",
      highlightAction: "none"
    },
    {
      step: 1,
      badge: "STEP 2 / 4",
      text: 'Notice how parts pile up before Assembly! Use "Shift Task \u2190" or "Shift Task \u2192" to share its workload with faster neighbors.',
      tone: "info",
      highlightAction: "shift"
    },
    {
      step: 2,
      badge: "STEP 3 / 4",
      text: "Great balance! Now switch stations from PUSH to PULL (Kanban) so upstream machines wait when buffers fill up.",
      tone: "info",
      highlightAction: "kanban"
    },
    {
      step: 3,
      badge: "STEP 4 / 4",
      text: "Awesome! Hold the green FLOW STATE until the shift progress bar fills to 100%!",
      tone: "success",
      highlightAction: "none"
    }
  ];

  // src/ui.ts
  var FactoryUI = class {
    root;
    actions;
    screen = "title";
    activeConcept = null;
    glossaryOpen = false;
    muted = false;
    highestShiftUnlocked = 0;
    tempCoachHint = null;
    lastCompleteMetrics = null;
    // Persistent HUD DOM elements
    hudTopEl;
    midBannersEl;
    hudBottomEl;
    modalLayerEl;
    // Dynamic text refs for fast 10Hz updates without recreating DOM buttons
    shiftTagEl;
    shiftNameEl;
    kpiThroughputEl;
    kpiWipEl;
    kpiLeadTimeEl;
    kpiDefectsEl;
    kpiProfitEl;
    muteBtnEl;
    flowGoalBarEl;
    flowGoalLabelEl;
    flowGoalFillEl;
    coachBannerEl;
    coachBadgeEl;
    coachTextEl;
    dockEl;
    dockTitleEl;
    dockBadgesEl;
    dockStatsEl;
    btnShiftLeft;
    btnShiftRight;
    btnKanban;
    btnPullAll;
    btnSpeed;
    btnQuality;
    lastSim = null;
    constructor(root, actions) {
      this.root = root;
      this.actions = actions;
      this.buildShell();
    }
    buildShell() {
      this.root.innerHTML = "";
      this.hudTopEl = document.createElement("div");
      this.hudTopEl.className = "hud-top";
      this.hudTopEl.innerHTML = `
      <div class="hud-left-group pointer-auto">
        <div class="shift-pill">
          <span class="shift-tag" data-ref="shiftTag">SHIFT 1</span>
          <span class="shift-name" data-ref="shiftName">Bottleneck Basics</span>
        </div>
        <div class="kpi-strip">
          <div class="kpi-item">
            <span class="kpi-label">Throughput</span>
            <span class="kpi-val" data-ref="kpiThroughput">10/m</span>
          </div>
          <div class="kpi-item">
            <span class="kpi-label">WIP</span>
            <span class="kpi-val" data-ref="kpiWip">0</span>
          </div>
          <div class="kpi-item">
            <span class="kpi-label">Lead Time</span>
            <span class="kpi-val" data-ref="kpiLead">12s</span>
          </div>
          <div class="kpi-item">
            <span class="kpi-label">Defects</span>
            <span class="kpi-val" data-ref="kpiDefects">0%</span>
          </div>
          <div class="kpi-item">
            <span class="kpi-label">Daily Profit</span>
            <span class="kpi-val good" data-ref="kpiProfit">$1,200</span>
          </div>
        </div>
      </div>
      <div class="hud-actions pointer-auto">
        <button class="icon-btn" type="button" data-ref="glossaryBtn" title="Lean Glossary">? Terms</button>
        <button class="icon-btn" type="button" data-ref="muteBtn" title="Toggle Sound">SFX ON</button>
      </div>
    `;
      this.midBannersEl = document.createElement("div");
      this.midBannersEl.className = "mid-banners";
      this.midBannersEl.innerHTML = `
      <div class="flow-goal-bar" data-ref="flowGoalBar">
        <span data-ref="flowGoalLabel">Takt Goal: \u22643.6s | WIP \u22646</span>
        <div class="goal-track"><div class="goal-fill" data-ref="flowGoalFill"></div></div>
      </div>
      <div class="coach-banner" data-ref="coachBanner">
        <span class="coach-badge" data-ref="coachBadge">STEP 1 / 4</span>
        <span data-ref="coachText">Tap the pulsing red bottleneck station to inspect it.</span>
      </div>
    `;
      const topWrapper = document.createElement("div");
      topWrapper.style.width = "100%";
      topWrapper.appendChild(this.hudTopEl);
      topWrapper.appendChild(this.midBannersEl);
      this.hudBottomEl = document.createElement("div");
      this.hudBottomEl.className = "hud-bottom";
      this.hudBottomEl.innerHTML = `
      <div class="station-dock pointer-auto" data-ref="dock">
        <div class="station-info">
          <div class="station-title-row">
            <span class="station-title" data-ref="dockTitle">Cutting</span>
            <span data-ref="dockBadges"></span>
          </div>
          <div class="station-stats" data-ref="dockStats">Cycle: 2.0s | Tasks: 2 | WIP: 0</div>
        </div>
        <div class="dock-controls">
          <button class="ctrl-btn primary" type="button" data-ref="btnShiftLeft">\u2190 Shift Task</button>
          <button class="ctrl-btn primary" type="button" data-ref="btnShiftRight">Shift Task \u2192</button>
          <button class="ctrl-btn" type="button" data-ref="btnKanban">Kanban: PUSH</button>
          <button class="ctrl-btn" type="button" data-ref="btnPullAll">Pull All</button>
          <button class="ctrl-btn amber" type="button" data-ref="btnSpeed">Speed +</button>
          <button class="ctrl-btn" type="button" data-ref="btnQuality">Tune Quality</button>
        </div>
      </div>
    `;
      this.modalLayerEl = document.createElement("div");
      this.modalLayerEl.className = "hidden";
      this.root.appendChild(topWrapper);
      this.root.appendChild(this.hudBottomEl);
      this.root.appendChild(this.modalLayerEl);
      const q = (ref) => this.root.querySelector(`[data-ref="${ref}"]`);
      this.shiftTagEl = q("shiftTag");
      this.shiftNameEl = q("shiftName");
      this.kpiThroughputEl = q("kpiThroughput");
      this.kpiWipEl = q("kpiWip");
      this.kpiLeadTimeEl = q("kpiLead");
      this.kpiDefectsEl = q("kpiDefects");
      this.kpiProfitEl = q("kpiProfit");
      this.muteBtnEl = q("muteBtn");
      this.flowGoalBarEl = q("flowGoalBar");
      this.flowGoalLabelEl = q("flowGoalLabel");
      this.flowGoalFillEl = q("flowGoalFill");
      this.coachBannerEl = q("coachBanner");
      this.coachBadgeEl = q("coachBadge");
      this.coachTextEl = q("coachText");
      this.dockEl = q("dock");
      this.dockTitleEl = q("dockTitle");
      this.dockBadgesEl = q("dockBadges");
      this.dockStatsEl = q("dockStats");
      this.btnShiftLeft = q("btnShiftLeft");
      this.btnShiftRight = q("btnShiftRight");
      this.btnKanban = q("btnKanban");
      this.btnPullAll = q("btnPullAll");
      this.btnSpeed = q("btnSpeed");
      this.btnQuality = q("btnQuality");
      q("glossaryBtn").addEventListener("click", () => {
        this.actions.onOpenGlossary();
      });
      this.muteBtnEl.addEventListener("click", () => {
        this.actions.onToggleMute();
      });
      this.btnShiftLeft.addEventListener("click", () => {
        if (this.lastSim) this.actions.onShiftTask(this.lastSim.selectedStationIndex, -1);
      });
      this.btnShiftRight.addEventListener("click", () => {
        if (this.lastSim) this.actions.onShiftTask(this.lastSim.selectedStationIndex, 1);
      });
      this.btnKanban.addEventListener("click", () => {
        if (this.lastSim) this.actions.onToggleKanban(this.lastSim.selectedStationIndex);
      });
      this.btnPullAll.addEventListener("click", () => {
        if (!this.lastSim) return;
        const allPull = this.lastSim.stations.every((s) => s.mode === "pull");
        this.actions.onSetAllKanban(allPull ? "push" : "pull");
      });
      this.btnSpeed.addEventListener("click", () => {
        if (this.lastSim) this.actions.onBoostSpeed(this.lastSim.selectedStationIndex);
      });
      this.btnQuality.addEventListener("click", () => {
        if (this.lastSim) this.actions.onTuneQuality(this.lastSim.selectedStationIndex);
      });
    }
    setMuted(muted) {
      this.muted = muted;
      this.muteBtnEl.textContent = muted ? "SFX OFF" : "SFX ON";
    }
    setHighestShiftUnlocked(idx) {
      this.highestShiftUnlocked = idx;
    }
    showCoachHint(text, tone, durationMs = 5500) {
      this.tempCoachHint = { text, tone, until: performance.now() + durationMs };
    }
    setScreen(screen, completeMetrics) {
      this.screen = screen;
      if (completeMetrics) this.lastCompleteMetrics = completeMetrics;
      this.renderOverlay();
    }
    showConcept(conceptId) {
      this.activeConcept = conceptId;
      this.updateHudVisibility();
      this.renderOverlay();
    }
    setGlossaryOpen(open) {
      this.glossaryOpen = open;
      this.updateHudVisibility();
      this.renderOverlay();
    }
    updateHudVisibility() {
      const showHud = this.screen === "playing" && !this.activeConcept && !this.glossaryOpen;
      this.hudTopEl.classList.toggle("hidden", !showHud);
      this.midBannersEl.classList.toggle("hidden", !showHud);
      this.hudBottomEl.classList.toggle("hidden", !showHud);
    }
    sync(sim) {
      this.lastSim = sim;
      this.updateHudVisibility();
      const showHud = this.screen === "playing" && !this.activeConcept && !this.glossaryOpen;
      if (!showHud) return;
      const { metrics, shift } = sim;
      this.shiftTagEl.textContent = shift.code;
      this.shiftNameEl.textContent = shift.name;
      this.kpiThroughputEl.textContent = `${metrics.throughputPerMin.toFixed(1)}/m`;
      this.kpiThroughputEl.className = `kpi-val ${metrics.inFlowState ? "good" : ""}`;
      this.kpiWipEl.textContent = `${metrics.totalWip}`;
      this.kpiWipEl.className = `kpi-val ${metrics.totalWip <= shift.maxWipTarget ? "good" : metrics.totalWip >= shift.maxWipTarget + 4 ? "bad" : "warn"}`;
      this.kpiLeadTimeEl.textContent = `${metrics.leadTimeSec.toFixed(1)}s`;
      this.kpiLeadTimeEl.className = `kpi-val ${metrics.leadTimeSec <= shift.taktTimeTarget * sim.stations.length * 1.4 ? "good" : "warn"}`;
      this.kpiDefectsEl.textContent = `${metrics.defectRatePct.toFixed(1)}%`;
      this.kpiDefectsEl.className = `kpi-val ${metrics.defectRatePct <= shift.maxDefectPctTarget ? "good" : "bad"}`;
      this.kpiProfitEl.textContent = `$${metrics.dailyProfit.toLocaleString()}`;
      this.kpiProfitEl.className = `kpi-val ${metrics.inFlowState ? "good" : ""}`;
      this.flowGoalBarEl.classList.toggle("active-flow", metrics.inFlowState);
      if (shift.flowHoldSeconds >= 9999) {
        this.flowGoalLabelEl.textContent = metrics.inFlowState ? "FLOW STATE ACTIVE \u2014 Peak Factory Efficiency!" : `Goal: Cycle \u2264${shift.taktTimeTarget}s \xB7 WIP \u2264${shift.maxWipTarget} \xB7 Defects \u2264${shift.maxDefectPctTarget}%`;
        this.flowGoalFillEl.style.width = metrics.inFlowState ? "100%" : "20%";
      } else {
        const pct = Math.round(metrics.flowProgress * 100);
        this.flowGoalLabelEl.textContent = metrics.inFlowState ? `FLOW STATE! Holding ${pct}%` : `Target: Cycle \u2264${shift.taktTimeTarget}s \xB7 WIP \u2264${shift.maxWipTarget} \xB7 Defects \u2264${shift.maxDefectPctTarget}%`;
        this.flowGoalFillEl.style.width = `${pct}%`;
      }
      const now = performance.now();
      if (this.tempCoachHint && now < this.tempCoachHint.until) {
        this.coachBannerEl.classList.remove("hidden");
        this.coachBannerEl.className = `coach-banner ${this.tempCoachHint.tone}`;
        this.coachBadgeEl.textContent = this.tempCoachHint.tone === "warning" ? "ALERT" : "TIP";
        this.coachTextEl.textContent = this.tempCoachHint.text;
      } else if (shift.guidedTutorial && sim.tutorialStep < TUTORIAL_STEPS.length) {
        const stepInfo = TUTORIAL_STEPS[sim.tutorialStep];
        this.coachBannerEl.classList.remove("hidden");
        this.coachBannerEl.className = `coach-banner ${stepInfo.tone}`;
        this.coachBadgeEl.textContent = stepInfo.badge;
        this.coachTextEl.textContent = stepInfo.text;
      } else if (metrics.inFlowState) {
        this.coachBannerEl.classList.remove("hidden");
        this.coachBannerEl.className = "coach-banner success";
        this.coachBadgeEl.textContent = "FLOW STATE";
        this.coachTextEl.textContent = "Smooth emerald flow achieved! Every station is paced to Takt Time with low WIP.";
      } else if (metrics.bottleneckIndex !== -1) {
        const bn = sim.stations[metrics.bottleneckIndex];
        this.coachBannerEl.classList.remove("hidden");
        this.coachBannerEl.className = "coach-banner warning";
        this.coachBadgeEl.textContent = "BOTTLENECK";
        this.coachTextEl.textContent = `${bn.name} (${bn.cycleTime.toFixed(1)}s) is slowing the line. Tap it to shift tasks to faster neighbors!`;
      } else {
        this.coachBannerEl.classList.remove("hidden");
        this.coachBannerEl.className = "coach-banner";
        this.coachBadgeEl.textContent = "ENGINEER";
        this.coachTextEl.textContent = metrics.totalWip > shift.maxWipTarget ? "Cycle times are balanced! Switch stations to Kanban PULL to drain excess WIP." : shift.qualityTuneUnlocked && metrics.defectRatePct > shift.maxDefectPctTarget ? 'Use "Tune Quality" on high-defect stations to hit Six Sigma quality targets!' : shift.subtitle;
      }
      const idx = sim.selectedStationIndex;
      const st = sim.stations[idx];
      if (!st) return;
      const isBn = idx === metrics.bottleneckIndex;
      this.dockEl.classList.toggle("is-bottleneck", isBn);
      this.dockTitleEl.textContent = `${idx + 1}. ${st.name}`;
      const modeBadge = st.mode === "pull" ? '<span class="tag-pill tag-pull">KANBAN PULL</span>' : '<span class="tag-pill tag-push">PUSH</span>';
      const statusBadge = isBn ? '<span class="tag-pill tag-bottleneck">BOTTLENECK</span>' : st.cycleTime <= shift.taktTimeTarget ? '<span class="tag-pill tag-balanced">ON TAKT</span>' : "";
      this.dockBadgesEl.innerHTML = `${statusBadge} ${modeBadge}`;
      this.dockStatsEl.textContent = `Cycle: ${st.cycleTime.toFixed(1)}s | Tasks: ${st.tasks} | Buffer WIP: ${st.buffer}${st.mode === "pull" ? `/${st.kanbanLimit}` : ""}${st.qualityTuned ? " | Six Sigma \u2713" : ""}`;
      this.btnShiftLeft.disabled = idx === 0 || st.tasks <= 1 || sim.stations[idx - 1].tasks >= 9;
      this.btnShiftRight.disabled = idx === sim.stations.length - 1 || st.tasks <= 1 || sim.stations[idx + 1].tasks >= 9;
      const hlShift = shift.guidedTutorial && sim.tutorialStep === 1 && isBn;
      this.btnShiftLeft.classList.toggle("highlight-pulse", hlShift && !this.btnShiftLeft.disabled);
      this.btnShiftRight.classList.toggle("highlight-pulse", hlShift && !this.btnShiftRight.disabled);
      this.btnKanban.classList.toggle("hidden", !shift.kanbanUnlocked);
      this.btnKanban.textContent = st.mode === "pull" ? "Kanban: PULL \u2713" : "Switch to PULL";
      this.btnKanban.classList.toggle("kanban-on", st.mode === "pull");
      const hlKanban = shift.guidedTutorial && sim.tutorialStep === 2 && st.mode === "push";
      this.btnKanban.classList.toggle("highlight-pulse", hlKanban);
      this.btnPullAll.classList.toggle("hidden", !shift.kanbanUnlocked);
      const allPull = sim.stations.every((s) => s.mode === "pull");
      this.btnPullAll.textContent = allPull ? "All: PULL \u2713" : "Pull All";
      this.btnPullAll.classList.toggle("kanban-on", allPull);
      this.btnSpeed.textContent = st.speedBoost === 0 ? "Speed +1" : st.speedBoost === 1 ? "Speed +2" : "Reset Speed";
      this.btnQuality.classList.toggle("hidden", !shift.qualityTuneUnlocked && !st.jammed);
      this.btnQuality.textContent = st.jammed ? "Clear Jam!" : st.qualityTuned ? "Quality Tuned \u2713" : "Tune Quality";
      this.btnQuality.disabled = !st.jammed && st.qualityTuned;
      this.btnQuality.classList.toggle("kanban-on", st.qualityTuned && !st.jammed);
    }
    renderOverlay() {
      if (this.glossaryOpen) {
        this.modalLayerEl.className = "overlay-backdrop";
        this.modalLayerEl.innerHTML = `
        <div class="modal-card concept-card">
          <div class="modal-eyebrow">Industrial Engineering Field Guide</div>
          <h2 class="modal-title">Lean & Flow Glossary</h2>
          <div class="glossary-list">
            ${CONCEPT_ORDER.map((id) => {
          const c = CONCEPTS[id];
          return `
                <div class="glossary-entry">
                  <h4>${c.term}</h4>
                  <p>${c.plainDefinition}</p>
                </div>
              `;
        }).join("")}
          </div>
          <div class="modal-actions">
            <button class="cta-btn" type="button" data-action="closeGlossary">Back to Factory</button>
          </div>
        </div>
      `;
        this.modalLayerEl.querySelector('[data-action="closeGlossary"]')?.addEventListener("click", () => this.actions.onCloseGlossary());
        return;
      }
      if (this.activeConcept && this.screen === "playing") {
        const c = CONCEPTS[this.activeConcept];
        this.modalLayerEl.className = "overlay-backdrop";
        this.modalLayerEl.innerHTML = `
        <div class="modal-card concept-card">
          <div class="modal-eyebrow">${c.eyebrow}</div>
          <h2 class="modal-title">${c.term}</h2>
          <p class="modal-body">${c.plainDefinition}</p>
          <div class="concept-realworld">${c.realWorldExample}</div>
          <div class="modal-actions">
            <button class="cta-btn" type="button" data-action="dismissConcept">Got It!</button>
          </div>
        </div>
      `;
        this.modalLayerEl.querySelector('[data-action="dismissConcept"]')?.addEventListener("click", () => this.actions.onDismissConcept());
        return;
      }
      if (this.screen === "title") {
        this.modalLayerEl.className = "overlay-backdrop title-mode";
        const shiftButtons = SHIFTS.map(
          (s) => `
          <button class="shift-chip ${s.index === 0 ? "active" : ""}" type="button" data-shift="${s.index}">
            ${s.code}: ${s.name}
          </button>
        `
        ).join("");
        this.modalLayerEl.innerHTML = `
        <div class="modal-card">
          <div class="modal-eyebrow">Lean Manufacturing & Systems Engineering</div>
          <h1 class="title-logo">FLOW STATE FACTORY</h1>
          <p class="modal-body">
            Step onto the live factory floor! Spot the slowest bottleneck machine, balance tasks across stations, and switch from Push to Kanban Pull to slash Lead Time and unlock emerald Flow State.
          </p>
          <div class="shift-select-row">
            ${shiftButtons}
          </div>
          <div class="modal-actions">
            <button class="cta-btn" type="button" data-action="startGame">START SHIFT</button>
          </div>
        </div>
      `;
        let chosenShift = 0;
        const chips = Array.from(this.modalLayerEl.querySelectorAll("[data-shift]"));
        chips.forEach((chip) => {
          chip.addEventListener("click", () => {
            chosenShift = Number(chip.dataset.shift || 0);
            chips.forEach((c) => c.classList.toggle("active", c === chip));
            this.actions.onSelectShift(chosenShift);
          });
        });
        this.modalLayerEl.querySelector('[data-action="startGame"]')?.addEventListener("click", () => this.actions.onStartGame());
        return;
      }
      if (this.screen === "shift_complete" && this.lastCompleteMetrics && this.lastSim) {
        const m = this.lastCompleteMetrics;
        const shift = this.lastSim.shift;
        const hasNext = shift.index + 1 < SHIFTS.length;
        const nextShift = hasNext ? SHIFTS[shift.index + 1] : null;
        this.modalLayerEl.className = "overlay-backdrop";
        this.modalLayerEl.innerHTML = `
        <div class="modal-card victory-card">
          <div class="modal-eyebrow">${shift.code} COMPLETE \u2014 FLOW STATE MASTERED</div>
          <h2 class="modal-title">${shift.name} Cleared!</h2>
          <p class="modal-body">
            Your line hit steady Takt Time with clean WIP buffers and smooth green flow. Great industrial engineering!
          </p>
          <div class="summary-grid">
            <div class="summary-cell">
              <div class="s-lbl">Throughput</div>
              <div class="s-val">${m.throughputPerMin.toFixed(1)} parts/min</div>
            </div>
            <div class="summary-cell">
              <div class="s-lbl">Lead Time</div>
              <div class="s-val">${m.leadTimeSec.toFixed(1)} sec</div>
            </div>
            <div class="summary-cell">
              <div class="s-lbl">WIP Inventory</div>
              <div class="s-val">${m.totalWip} parts</div>
            </div>
            <div class="summary-cell">
              <div class="s-lbl">Daily Profit</div>
              <div class="s-val">$${m.dailyProfit.toLocaleString()}</div>
            </div>
          </div>
          <div class="modal-actions">
            ${hasNext && nextShift ? `<button class="cta-btn" type="button" data-action="nextShift">Next: ${nextShift.code}</button>` : ""}
            <button class="cta-btn secondary" type="button" data-action="replayShift">Replay Shift</button>
          </div>
        </div>
      `;
        this.modalLayerEl.querySelector('[data-action="nextShift"]')?.addEventListener("click", () => this.actions.onNextShift());
        this.modalLayerEl.querySelector('[data-action="replayShift"]')?.addEventListener("click", () => this.actions.onReplayShift());
        return;
      }
      this.modalLayerEl.className = "hidden";
      this.modalLayerEl.innerHTML = "";
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highestShiftUnlocked: 0,
    bestProfitByShift: {},
    seenConcepts: [],
    muted: false
  };
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched || !texturer.run) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
      if (submitter._renderOptions) {
        submitter._renderOptions.wrapFrame = !hwRepeat;
      }
      if (hwRepeat && this.uvMatrix) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  async function boot() {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const rawSave = await loadState("flow_state_factory_v1", DEFAULT_SAVE);
    const saveData = {
      ...DEFAULT_SAVE,
      ...rawSave,
      seenConcepts: Array.isArray(rawSave?.seenConcepts) ? [...rawSave.seenConcepts] : [],
      bestProfitByShift: rawSave?.bestProfitByShift && typeof rawSave.bestProfitByShift === "object" ? { ...rawSave.bestProfitByShift } : {}
    };
    const sim = new FactorySimulation(0);
    const audio = new GameAudio(saveData.muted);
    const scene = new FactoryScene();
    let screen = "title";
    let chosenShiftOnTitle = 0;
    let activeConcept = null;
    let glossaryOpen = false;
    const seenSet = new Set(saveData.seenConcepts);
    const uiRoot = document.getElementById("ui-root");
    const syncWindowHandle = () => {
      const bnIdx = sim.metrics.bottleneckIndex;
      window.game = {
        state: {
          screen: screen === "shift_complete" ? "gameover" : screen,
          score: sim.metrics.dailyProfit,
          lives: Math.max(0, 3 - Math.floor(sim.metrics.defectRatePct / 12)),
          player: { selectedStation: sim.selectedStationIndex },
          shiftIndex: sim.shift.index,
          throughput: sim.metrics.throughputPerMin,
          wip: sim.metrics.totalWip,
          leadTime: sim.metrics.leadTimeSec,
          defectRate: sim.metrics.defectRatePct,
          dailyProfit: sim.metrics.dailyProfit,
          flowState: sim.metrics.inFlowState,
          bottleneckId: bnIdx >= 0 ? sim.stations[bnIdx]?.id ?? null : null,
          tutorialStep: sim.tutorialStep
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const dt = seconds / steps;
          const prevPaused = sim.paused;
          sim.paused = false;
          for (let i = 0; i < steps; i++) {
            sim.step(dt);
          }
          sim.paused = prevPaused;
          ui.sync(sim);
          syncWindowHandle();
        },
        pause() {
          sim.paused = true;
        },
        resume() {
          sim.paused = false;
        }
      };
    };
    const triggerConceptIfNew = (conceptId) => {
      if (screen !== "playing" || seenSet.has(conceptId) || activeConcept !== null) return;
      seenSet.add(conceptId);
      saveData.seenConcepts = Array.from(seenSet);
      activeConcept = conceptId;
      sim.paused = true;
      ui.showConcept(conceptId);
      void saveState("flow_state_factory_v1", saveData);
    };
    const startShift = (shiftIndex) => {
      sim.loadShift(shiftIndex);
      screen = "playing";
      activeConcept = null;
      glossaryOpen = false;
      sim.paused = false;
      scene.rebuildStations();
      ui.setScreen("playing");
      ui.showConcept(null);
      ui.sync(sim);
      if (sim.shift.introConcept && !seenSet.has(sim.shift.introConcept)) {
        triggerConceptIfNew(sim.shift.introConcept);
      }
      syncWindowHandle();
    };
    const ui = new FactoryUI(uiRoot, {
      onStartGame: () => {
        void audio.unlockAndStart();
        audio.play("click");
        startShift(chosenShiftOnTitle);
      },
      onSelectShift: (shiftIndex) => {
        void audio.unlockAndStart();
        audio.play("click");
        chosenShiftOnTitle = shiftIndex;
        sim.loadShift(shiftIndex);
        scene.rebuildStations();
        syncWindowHandle();
      },
      onShiftTask: (stationIndex, dir) => {
        void audio.unlockAndStart();
        if (sim.shiftTask(stationIndex, dir)) {
          audio.play("shift");
          navigator.vibrate?.(12);
        }
        ui.sync(sim);
        syncWindowHandle();
      },
      onToggleKanban: (stationIndex) => {
        void audio.unlockAndStart();
        if (sim.toggleKanban(stationIndex)) {
          audio.play("kanban");
          navigator.vibrate?.(15);
        }
        ui.sync(sim);
        syncWindowHandle();
      },
      onSetAllKanban: (mode) => {
        void audio.unlockAndStart();
        if (sim.setAllKanban(mode)) {
          audio.play("kanban");
          navigator.vibrate?.(15);
        }
        ui.sync(sim);
        syncWindowHandle();
      },
      onBoostSpeed: (stationIndex) => {
        void audio.unlockAndStart();
        if (sim.boostStationSpeed(stationIndex)) {
          audio.play("click");
        }
        ui.sync(sim);
        syncWindowHandle();
      },
      onTuneQuality: (stationIndex) => {
        void audio.unlockAndStart();
        if (sim.tuneQuality(stationIndex)) {
          audio.play("kanban");
        }
        ui.sync(sim);
        syncWindowHandle();
      },
      onToggleMute: () => {
        void audio.unlockAndStart();
        const muted = audio.toggleMute();
        saveData.muted = muted;
        ui.setMuted(muted);
        void saveState("flow_state_factory_v1", saveData);
      },
      onDismissConcept: () => {
        audio.play("click");
        activeConcept = null;
        sim.paused = false;
        ui.showConcept(null);
        ui.sync(sim);
      },
      onNextShift: () => {
        audio.play("click");
        startShift(sim.shift.index + 1);
      },
      onReplayShift: () => {
        audio.play("click");
        startShift(sim.shift.index);
      },
      onOpenGlossary: () => {
        void audio.unlockAndStart();
        audio.play("click");
        glossaryOpen = true;
        sim.paused = true;
        ui.setGlossaryOpen(true);
      },
      onCloseGlossary: () => {
        audio.play("click");
        glossaryOpen = false;
        sim.paused = activeConcept !== null;
        ui.setGlossaryOpen(false);
      }
    });
    ui.setMuted(saveData.muted);
    ui.setHighestShiftUnlocked(saveData.highestShiftUnlocked);
    sim.on("flowRipple", () => {
      scene.triggerFlowRipple();
      audio.play("ripple");
      navigator.vibrate?.([15, 30, 20]);
    });
    sim.on("bottleneckWarn", () => {
      if (screen === "playing") audio.play("warn");
    });
    sim.on("partShipped", (defective) => {
      if (screen === "playing" && !defective) {
        audio.play("part", { volume: 0.28, jitter: 0.08 });
      }
    });
    sim.on("stationJam", () => {
      if (screen === "playing") audio.play("jam");
    });
    sim.on("conceptTrigger", (conceptId) => {
      triggerConceptIfNew(conceptId);
    });
    sim.on("coachHint", (message, tone) => {
      ui.showCoachHint(message, tone);
    });
    sim.on("shiftComplete", (shiftIndex, metrics) => {
      screen = "shift_complete";
      sim.paused = true;
      audio.play("clear");
      saveData.highestShiftUnlocked = Math.max(saveData.highestShiftUnlocked, shiftIndex + 1);
      saveData.bestProfitByShift[shiftIndex] = Math.max(
        saveData.bestProfitByShift[shiftIndex] || 0,
        metrics.dailyProfit
      );
      ui.setHighestShiftUnlocked(saveData.highestShiftUnlocked);
      ui.setScreen("shift_complete", metrics);
      void saveState("flow_state_factory_v1", saveData);
      syncWindowHandle();
    });
    scene.bindSimulation(sim, (stationIndex) => {
      if (screen !== "playing") return;
      void audio.unlockAndStart();
      audio.play("click");
      sim.selectStation(stationIndex);
      ui.sync(sim);
      syncWindowHandle();
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#cbd5e1",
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
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      sim.paused = true;
    });
    game.canvas?.addEventListener("webglcontextrestored", () => {
      if (screen === "playing" && !activeConcept && !glossaryOpen) {
        sim.paused = false;
      }
    });
    let uiAccum = 0;
    game.events.on(import_phaser2.default.Core.Events.STEP, (_time, delta) => {
      const dt = Math.min(delta / 1e3, 0.05);
      if (screen === "title") {
        sim.paused = false;
        sim.step(dt);
      } else if (screen === "playing" && !sim.paused) {
        sim.step(dt);
      }
      uiAccum += dt;
      if (uiAccum >= 0.1) {
        uiAccum = 0;
        ui.sync(sim);
        syncWindowHandle();
      }
    });
    window.addEventListener("keydown", (e) => {
      if (screen !== "playing" || activeConcept || glossaryOpen) return;
      if (e.key >= "1" && e.key <= "5") {
        const idx = Number(e.key) - 1;
        if (idx < sim.stations.length) {
          sim.selectStation(idx);
          audio.play("click");
          ui.sync(sim);
        }
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        if (sim.shiftTask(sim.selectedStationIndex, -1)) {
          audio.play("shift");
          ui.sync(sim);
        }
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        if (sim.shiftTask(sim.selectedStationIndex, 1)) {
          audio.play("shift");
          ui.sync(sim);
        }
      } else if (e.key === "k" || e.key === "K" || e.key === " ") {
        if (sim.toggleKanban(sim.selectedStationIndex)) {
          audio.play("kanban");
          ui.sync(sim);
        }
      } else if (e.key === "m" || e.key === "M") {
        const muted = audio.toggleMute();
        saveData.muted = muted;
        ui.setMuted(muted);
      }
    });
    registerAutoSave(() => ({ flow_state_factory_v1: saveData }), { intervalMs: 15e3 });
    ui.setScreen("title");
    ui.sync(sim);
    syncWindowHandle();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWNEaU5RYi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvRmFjdG9yeVNjZW5lLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL3NoaWZ0cy50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvY29uY2VwdHMudHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBGYWN0b3J5U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9GYWN0b3J5U2NlbmUnO1xuaW1wb3J0IHsgRmFjdG9yeVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgRmFjdG9yeVVJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgdHlwZSB7IENvbmNlcHRJZCwgU2F2ZURhdGEsIFNjcmVlbk1vZGUgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaGVzdFNoaWZ0VW5sb2NrZWQ6IDAsXG4gIGJlc3RQcm9maXRCeVNoaWZ0OiB7fSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgbXV0ZWQ6IGZhbHNlLFxufTtcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgdW5rbm93biBhcyB7IHJlbmRlck5vZGVzPzogeyBnZXROb2RlPzogKGs6IHN0cmluZykgPT4gdW5rbm93biB9IH0pPy5yZW5kZXJOb2RlcztcbiAgY29uc3Qgc3VibWl0dGVyID0gbm9kZXM/LmdldE5vZGU/LignU3VibWl0dGVyVGlsZVNwcml0ZScpIGFzIHsgX3JlbmRlck9wdGlvbnM/OiB7IHdyYXBGcmFtZTogYm9vbGVhbiB9IH0gfCB1bmRlZmluZWQ7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJykgYXMge1xuICAgIF9od1JlcGVhdFBhdGNoZWQ/OiBib29sZWFuO1xuICAgIHJ1bj86IChjdHg6IHVua25vd24sIGdvOiB7IGlzQ3JvcHBlZD86IGJvb2xlYW4gfSwgZWw6IHVua25vd24pID0+IHZvaWQ7XG4gICAgZnJhbWU/OiB7IHNvdXJjZT86IHsgZ2xUZXh0dXJlPzogeyB3cmFwUzogbnVtYmVyOyB3cmFwVDogbnVtYmVyIH0gfTsgdTA6IG51bWJlcjsgdjA6IG51bWJlcjsgdTE6IG51bWJlcjsgdjE6IG51bWJlciB9O1xuICAgIHV2TWF0cml4PzogeyBxdWFkOiBudW1iZXJbXSB9O1xuICB9IHwgdW5kZWZpbmVkO1xuICBpZiAoIXN1Ym1pdHRlciB8fCAhdGV4dHVyZXIgfHwgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCB8fCAhdGV4dHVyZXIucnVuKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAoY3R4OiB1bmtub3duLCBnbzogeyBpc0Nyb3BwZWQ/OiBib29sZWFuIH0sIGVsOiB1bmtub3duKSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmLnUwID09PSAwICYmXG4gICAgICBmLnYwID09PSAxICYmXG4gICAgICBmLnUxID09PSAxICYmXG4gICAgICBmLnYxID09PSAwO1xuICAgIGlmIChzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMpIHtcbiAgICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgfVxuICAgIGlmIChod1JlcGVhdCAmJiB0aGlzLnV2TWF0cml4KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgbG9jYWwgb2ZmbGluZSBmb250cyBiZWZvcmUgaW5pdGlhbGl6aW5nIGNhbnZhcyB0ZXh0XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfVxuXG4gIGNvbnN0IHJhd1NhdmUgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KCdmbG93X3N0YXRlX2ZhY3RvcnlfdjEnLCBERUZBVUxUX1NBVkUpO1xuICBjb25zdCBzYXZlRGF0YTogU2F2ZURhdGEgPSB7XG4gICAgLi4uREVGQVVMVF9TQVZFLFxuICAgIC4uLnJhd1NhdmUsXG4gICAgc2VlbkNvbmNlcHRzOiBBcnJheS5pc0FycmF5KHJhd1NhdmU/LnNlZW5Db25jZXB0cykgPyBbLi4ucmF3U2F2ZS5zZWVuQ29uY2VwdHNdIDogW10sXG4gICAgYmVzdFByb2ZpdEJ5U2hpZnQ6XG4gICAgICByYXdTYXZlPy5iZXN0UHJvZml0QnlTaGlmdCAmJiB0eXBlb2YgcmF3U2F2ZS5iZXN0UHJvZml0QnlTaGlmdCA9PT0gJ29iamVjdCdcbiAgICAgICAgPyB7IC4uLnJhd1NhdmUuYmVzdFByb2ZpdEJ5U2hpZnQgfVxuICAgICAgICA6IHt9LFxuICB9O1xuXG4gIGNvbnN0IHNpbSA9IG5ldyBGYWN0b3J5U2ltdWxhdGlvbigwKTtcbiAgY29uc3QgYXVkaW8gPSBuZXcgR2FtZUF1ZGlvKHNhdmVEYXRhLm11dGVkKTtcbiAgY29uc3Qgc2NlbmUgPSBuZXcgRmFjdG9yeVNjZW5lKCk7XG5cbiAgbGV0IHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIGxldCBjaG9zZW5TaGlmdE9uVGl0bGUgPSAwO1xuICBsZXQgYWN0aXZlQ29uY2VwdDogQ29uY2VwdElkIHwgbnVsbCA9IG51bGw7XG4gIGxldCBnbG9zc2FyeU9wZW4gPSBmYWxzZTtcbiAgY29uc3Qgc2VlblNldCA9IG5ldyBTZXQ8Q29uY2VwdElkPihzYXZlRGF0YS5zZWVuQ29uY2VwdHMpO1xuXG4gIGNvbnN0IHVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1yb290JykhO1xuXG4gIGNvbnN0IHN5bmNXaW5kb3dIYW5kbGUgPSAoKTogdm9pZCA9PiB7XG4gICAgY29uc3QgYm5JZHggPSBzaW0ubWV0cmljcy5ib3R0bGVuZWNrSW5kZXg7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZToge1xuICAgICAgICBzY3JlZW46IHNjcmVlbiA9PT0gJ3NoaWZ0X2NvbXBsZXRlJyA/ICdnYW1lb3ZlcicgOiBzY3JlZW4sXG4gICAgICAgIHNjb3JlOiBzaW0ubWV0cmljcy5kYWlseVByb2ZpdCxcbiAgICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIDMgLSBNYXRoLmZsb29yKHNpbS5tZXRyaWNzLmRlZmVjdFJhdGVQY3QgLyAxMikpLFxuICAgICAgICBwbGF5ZXI6IHsgc2VsZWN0ZWRTdGF0aW9uOiBzaW0uc2VsZWN0ZWRTdGF0aW9uSW5kZXggfSxcbiAgICAgICAgc2hpZnRJbmRleDogc2ltLnNoaWZ0LmluZGV4LFxuICAgICAgICB0aHJvdWdocHV0OiBzaW0ubWV0cmljcy50aHJvdWdocHV0UGVyTWluLFxuICAgICAgICB3aXA6IHNpbS5tZXRyaWNzLnRvdGFsV2lwLFxuICAgICAgICBsZWFkVGltZTogc2ltLm1ldHJpY3MubGVhZFRpbWVTZWMsXG4gICAgICAgIGRlZmVjdFJhdGU6IHNpbS5tZXRyaWNzLmRlZmVjdFJhdGVQY3QsXG4gICAgICAgIGRhaWx5UHJvZml0OiBzaW0ubWV0cmljcy5kYWlseVByb2ZpdCxcbiAgICAgICAgZmxvd1N0YXRlOiBzaW0ubWV0cmljcy5pbkZsb3dTdGF0ZSxcbiAgICAgICAgYm90dGxlbmVja0lkOiBibklkeCA+PSAwID8gc2ltLnN0YXRpb25zW2JuSWR4XT8uaWQgPz8gbnVsbCA6IG51bGwsXG4gICAgICAgIHR1dG9yaWFsU3RlcDogc2ltLnR1dG9yaWFsU3RlcCxcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjA1KSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBjb25zdCBwcmV2UGF1c2VkID0gc2ltLnBhdXNlZDtcbiAgICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzaW0uc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgICAgc2ltLnBhdXNlZCA9IHByZXZQYXVzZWQ7XG4gICAgICAgIHVpLnN5bmMoc2ltKTtcbiAgICAgICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBzaW0ucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIHNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfTtcblxuICBjb25zdCB0cmlnZ2VyQ29uY2VwdElmTmV3ID0gKGNvbmNlcHRJZDogQ29uY2VwdElkKTogdm9pZCA9PiB7XG4gICAgaWYgKHNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHNlZW5TZXQuaGFzKGNvbmNlcHRJZCkgfHwgYWN0aXZlQ29uY2VwdCAhPT0gbnVsbCkgcmV0dXJuO1xuICAgIHNlZW5TZXQuYWRkKGNvbmNlcHRJZCk7XG4gICAgc2F2ZURhdGEuc2VlbkNvbmNlcHRzID0gQXJyYXkuZnJvbShzZWVuU2V0KTtcbiAgICBhY3RpdmVDb25jZXB0ID0gY29uY2VwdElkO1xuICAgIHNpbS5wYXVzZWQgPSB0cnVlO1xuICAgIHVpLnNob3dDb25jZXB0KGNvbmNlcHRJZCk7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ2Zsb3dfc3RhdGVfZmFjdG9yeV92MScsIHNhdmVEYXRhKTtcbiAgfTtcblxuICBjb25zdCBzdGFydFNoaWZ0ID0gKHNoaWZ0SW5kZXg6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIHNpbS5sb2FkU2hpZnQoc2hpZnRJbmRleCk7XG4gICAgc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIGFjdGl2ZUNvbmNlcHQgPSBudWxsO1xuICAgIGdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICAgIHNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICBzY2VuZS5yZWJ1aWxkU3RhdGlvbnMoKTtcbiAgICB1aS5zZXRTY3JlZW4oJ3BsYXlpbmcnKTtcbiAgICB1aS5zaG93Q29uY2VwdChudWxsKTtcbiAgICB1aS5zeW5jKHNpbSk7XG4gICAgaWYgKHNpbS5zaGlmdC5pbnRyb0NvbmNlcHQgJiYgIXNlZW5TZXQuaGFzKHNpbS5zaGlmdC5pbnRyb0NvbmNlcHQpKSB7XG4gICAgICB0cmlnZ2VyQ29uY2VwdElmTmV3KHNpbS5zaGlmdC5pbnRyb0NvbmNlcHQpO1xuICAgIH1cbiAgICBzeW5jV2luZG93SGFuZGxlKCk7XG4gIH07XG5cbiAgY29uc3QgdWkgPSBuZXcgRmFjdG9yeVVJKHVpUm9vdCwge1xuICAgIG9uU3RhcnRHYW1lOiAoKSA9PiB7XG4gICAgICB2b2lkIGF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgc3RhcnRTaGlmdChjaG9zZW5TaGlmdE9uVGl0bGUpO1xuICAgIH0sXG4gICAgb25TZWxlY3RTaGlmdDogKHNoaWZ0SW5kZXgpID0+IHtcbiAgICAgIHZvaWQgYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICBjaG9zZW5TaGlmdE9uVGl0bGUgPSBzaGlmdEluZGV4O1xuICAgICAgc2ltLmxvYWRTaGlmdChzaGlmdEluZGV4KTtcbiAgICAgIHNjZW5lLnJlYnVpbGRTdGF0aW9ucygpO1xuICAgICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgIH0sXG4gICAgb25TaGlmdFRhc2s6IChzdGF0aW9uSW5kZXgsIGRpcikgPT4ge1xuICAgICAgdm9pZCBhdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgaWYgKHNpbS5zaGlmdFRhc2soc3RhdGlvbkluZGV4LCBkaXIpKSB7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ3NoaWZ0Jyk7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTIpO1xuICAgICAgfVxuICAgICAgdWkuc3luYyhzaW0pO1xuICAgICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgIH0sXG4gICAgb25Ub2dnbGVLYW5iYW46IChzdGF0aW9uSW5kZXgpID0+IHtcbiAgICAgIHZvaWQgYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIGlmIChzaW0udG9nZ2xlS2FuYmFuKHN0YXRpb25JbmRleCkpIHtcbiAgICAgICAgYXVkaW8ucGxheSgna2FuYmFuJyk7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTUpO1xuICAgICAgfVxuICAgICAgdWkuc3luYyhzaW0pO1xuICAgICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgIH0sXG4gICAgb25TZXRBbGxLYW5iYW46IChtb2RlKSA9PiB7XG4gICAgICB2b2lkIGF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICBpZiAoc2ltLnNldEFsbEthbmJhbihtb2RlKSkge1xuICAgICAgICBhdWRpby5wbGF5KCdrYW5iYW4nKTtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxNSk7XG4gICAgICB9XG4gICAgICB1aS5zeW5jKHNpbSk7XG4gICAgICBzeW5jV2luZG93SGFuZGxlKCk7XG4gICAgfSxcbiAgICBvbkJvb3N0U3BlZWQ6IChzdGF0aW9uSW5kZXgpID0+IHtcbiAgICAgIHZvaWQgYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIGlmIChzaW0uYm9vc3RTdGF0aW9uU3BlZWQoc3RhdGlvbkluZGV4KSkge1xuICAgICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgfVxuICAgICAgdWkuc3luYyhzaW0pO1xuICAgICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgIH0sXG4gICAgb25UdW5lUXVhbGl0eTogKHN0YXRpb25JbmRleCkgPT4ge1xuICAgICAgdm9pZCBhdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgaWYgKHNpbS50dW5lUXVhbGl0eShzdGF0aW9uSW5kZXgpKSB7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ2thbmJhbicpO1xuICAgICAgfVxuICAgICAgdWkuc3luYyhzaW0pO1xuICAgICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgIH0sXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICB2b2lkIGF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICBjb25zdCBtdXRlZCA9IGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHNhdmVEYXRhLm11dGVkID0gbXV0ZWQ7XG4gICAgICB1aS5zZXRNdXRlZChtdXRlZCk7XG4gICAgICB2b2lkIHNhdmVTdGF0ZSgnZmxvd19zdGF0ZV9mYWN0b3J5X3YxJywgc2F2ZURhdGEpO1xuICAgIH0sXG4gICAgb25EaXNtaXNzQ29uY2VwdDogKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIGFjdGl2ZUNvbmNlcHQgPSBudWxsO1xuICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgdWkuc2hvd0NvbmNlcHQobnVsbCk7XG4gICAgICB1aS5zeW5jKHNpbSk7XG4gICAgfSxcbiAgICBvbk5leHRTaGlmdDogKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHN0YXJ0U2hpZnQoc2ltLnNoaWZ0LmluZGV4ICsgMSk7XG4gICAgfSxcbiAgICBvblJlcGxheVNoaWZ0OiAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgc3RhcnRTaGlmdChzaW0uc2hpZnQuaW5kZXgpO1xuICAgIH0sXG4gICAgb25PcGVuR2xvc3Nhcnk6ICgpID0+IHtcbiAgICAgIHZvaWQgYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICBnbG9zc2FyeU9wZW4gPSB0cnVlO1xuICAgICAgc2ltLnBhdXNlZCA9IHRydWU7XG4gICAgICB1aS5zZXRHbG9zc2FyeU9wZW4odHJ1ZSk7XG4gICAgfSxcbiAgICBvbkNsb3NlR2xvc3Nhcnk6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICBnbG9zc2FyeU9wZW4gPSBmYWxzZTtcbiAgICAgIHNpbS5wYXVzZWQgPSBhY3RpdmVDb25jZXB0ICE9PSBudWxsO1xuICAgICAgdWkuc2V0R2xvc3NhcnlPcGVuKGZhbHNlKTtcbiAgICB9LFxuICB9KTtcblxuICB1aS5zZXRNdXRlZChzYXZlRGF0YS5tdXRlZCk7XG4gIHVpLnNldEhpZ2hlc3RTaGlmdFVubG9ja2VkKHNhdmVEYXRhLmhpZ2hlc3RTaGlmdFVubG9ja2VkKTtcblxuICAvLyBXaXJlIHNpbXVsYXRpb24gZXZlbnRzIHRvIHNjZW5lLCBhdWRpbywgYW5kIGVkdWNhdGlvbmFsIHBvcC11cHNcbiAgc2ltLm9uKCdmbG93UmlwcGxlJywgKCkgPT4ge1xuICAgIHNjZW5lLnRyaWdnZXJGbG93UmlwcGxlKCk7XG4gICAgYXVkaW8ucGxheSgncmlwcGxlJyk7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LihbMTUsIDMwLCAyMF0pO1xuICB9KTtcblxuICBzaW0ub24oJ2JvdHRsZW5lY2tXYXJuJywgKCkgPT4ge1xuICAgIGlmIChzY3JlZW4gPT09ICdwbGF5aW5nJykgYXVkaW8ucGxheSgnd2FybicpO1xuICB9KTtcblxuICBzaW0ub24oJ3BhcnRTaGlwcGVkJywgKGRlZmVjdGl2ZSkgPT4ge1xuICAgIGlmIChzY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhZGVmZWN0aXZlKSB7XG4gICAgICBhdWRpby5wbGF5KCdwYXJ0JywgeyB2b2x1bWU6IDAuMjgsIGppdHRlcjogMC4wOCB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIHNpbS5vbignc3RhdGlvbkphbScsICgpID0+IHtcbiAgICBpZiAoc2NyZWVuID09PSAncGxheWluZycpIGF1ZGlvLnBsYXkoJ2phbScpO1xuICB9KTtcblxuICBzaW0ub24oJ2NvbmNlcHRUcmlnZ2VyJywgKGNvbmNlcHRJZCkgPT4ge1xuICAgIHRyaWdnZXJDb25jZXB0SWZOZXcoY29uY2VwdElkKTtcbiAgfSk7XG5cbiAgc2ltLm9uKCdjb2FjaEhpbnQnLCAobWVzc2FnZSwgdG9uZSkgPT4ge1xuICAgIHVpLnNob3dDb2FjaEhpbnQobWVzc2FnZSwgdG9uZSk7XG4gIH0pO1xuXG4gIHNpbS5vbignc2hpZnRDb21wbGV0ZScsIChzaGlmdEluZGV4LCBtZXRyaWNzKSA9PiB7XG4gICAgc2NyZWVuID0gJ3NoaWZ0X2NvbXBsZXRlJztcbiAgICBzaW0ucGF1c2VkID0gdHJ1ZTtcbiAgICBhdWRpby5wbGF5KCdjbGVhcicpO1xuICAgIHNhdmVEYXRhLmhpZ2hlc3RTaGlmdFVubG9ja2VkID0gTWF0aC5tYXgoc2F2ZURhdGEuaGlnaGVzdFNoaWZ0VW5sb2NrZWQsIHNoaWZ0SW5kZXggKyAxKTtcbiAgICBzYXZlRGF0YS5iZXN0UHJvZml0QnlTaGlmdFtzaGlmdEluZGV4XSA9IE1hdGgubWF4KFxuICAgICAgc2F2ZURhdGEuYmVzdFByb2ZpdEJ5U2hpZnRbc2hpZnRJbmRleF0gfHwgMCxcbiAgICAgIG1ldHJpY3MuZGFpbHlQcm9maXRcbiAgICApO1xuICAgIHVpLnNldEhpZ2hlc3RTaGlmdFVubG9ja2VkKHNhdmVEYXRhLmhpZ2hlc3RTaGlmdFVubG9ja2VkKTtcbiAgICB1aS5zZXRTY3JlZW4oJ3NoaWZ0X2NvbXBsZXRlJywgbWV0cmljcyk7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ2Zsb3dfc3RhdGVfZmFjdG9yeV92MScsIHNhdmVEYXRhKTtcbiAgICBzeW5jV2luZG93SGFuZGxlKCk7XG4gIH0pO1xuXG4gIHNjZW5lLmJpbmRTaW11bGF0aW9uKHNpbSwgKHN0YXRpb25JbmRleCkgPT4ge1xuICAgIGlmIChzY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHZvaWQgYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgIHNpbS5zZWxlY3RTdGF0aW9uKHN0YXRpb25JbmRleCk7XG4gICAgdWkuc3luYyhzaW0pO1xuICAgIHN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgfSk7XG5cbiAgLy8gQm9vdCBQaGFzZXIgNCB3aXRoIHJlc3BvbnNpdmUgUkVTSVpFIHNjYWxlIGFuZCB0cmlsaW5lYXIgbWlwbWFwc1xuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyNjYmQ1ZTEnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0LFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIHNpbS5wYXVzZWQgPSB0cnVlO1xuICB9KTtcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgIGlmIChzY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhYWN0aXZlQ29uY2VwdCAmJiAhZ2xvc3NhcnlPcGVuKSB7XG4gICAgICBzaW0ucGF1c2VkID0gZmFsc2U7XG4gICAgfVxuICB9KTtcblxuICAvLyBGaXhlZC10aW1lc3RlcCBzaW11bGF0aW9uIGxvb3AgaG9va2VkIGludG8gUGhhc2VyJ3Mgc3RlcFxuICBsZXQgdWlBY2N1bSA9IDA7XG4gIGdhbWUuZXZlbnRzLm9uKFBoYXNlci5Db3JlLkV2ZW50cy5TVEVQLCAoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICAvLyBLZWVwIHRoZSBsaXZlIGZhY3RvcnkgYW5pbWF0aW5nIGJlaGluZCB0aGUgdGl0bGUgc2NyZWVuIVxuICAgIGlmIChzY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICB9IGVsc2UgaWYgKHNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFzaW0ucGF1c2VkKSB7XG4gICAgICBzaW0uc3RlcChkdCk7XG4gICAgfVxuXG4gICAgdWlBY2N1bSArPSBkdDtcbiAgICBpZiAodWlBY2N1bSA+PSAwLjEpIHtcbiAgICAgIHVpQWNjdW0gPSAwO1xuICAgICAgdWkuc3luYyhzaW0pO1xuICAgICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciBkZXNrdG9wIGNvbnZlbmllbmNlICgxLTUgc2VsZWN0IHN0YXRpb24sIEFycm93TGVmdC9SaWdodCBzaGlmdCB0YXNrLCBLIHRvZ2dsZSBLYW5iYW4sIE0gbXV0ZSlcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChzY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBhY3RpdmVDb25jZXB0IHx8IGdsb3NzYXJ5T3BlbikgcmV0dXJuO1xuICAgIGlmIChlLmtleSA+PSAnMScgJiYgZS5rZXkgPD0gJzUnKSB7XG4gICAgICBjb25zdCBpZHggPSBOdW1iZXIoZS5rZXkpIC0gMTtcbiAgICAgIGlmIChpZHggPCBzaW0uc3RhdGlvbnMubGVuZ3RoKSB7XG4gICAgICAgIHNpbS5zZWxlY3RTdGF0aW9uKGlkeCk7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHVpLnN5bmMoc2ltKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgIGlmIChzaW0uc2hpZnRUYXNrKHNpbS5zZWxlY3RlZFN0YXRpb25JbmRleCwgLTEpKSB7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ3NoaWZ0Jyk7XG4gICAgICAgIHVpLnN5bmMoc2ltKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZS5rZXkgPT09ICdkJyB8fCBlLmtleSA9PT0gJ0QnKSB7XG4gICAgICBpZiAoc2ltLnNoaWZ0VGFzayhzaW0uc2VsZWN0ZWRTdGF0aW9uSW5kZXgsIDEpKSB7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ3NoaWZ0Jyk7XG4gICAgICAgIHVpLnN5bmMoc2ltKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnaycgfHwgZS5rZXkgPT09ICdLJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICBpZiAoc2ltLnRvZ2dsZUthbmJhbihzaW0uc2VsZWN0ZWRTdGF0aW9uSW5kZXgpKSB7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ2thbmJhbicpO1xuICAgICAgICB1aS5zeW5jKHNpbSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgIGNvbnN0IG11dGVkID0gYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgc2F2ZURhdGEubXV0ZWQgPSBtdXRlZDtcbiAgICAgIHVpLnNldE11dGVkKG11dGVkKTtcbiAgICB9XG4gIH0pO1xuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgZmxvd19zdGF0ZV9mYWN0b3J5X3YxOiBzYXZlRGF0YSB9KSwgeyBpbnRlcnZhbE1zOiAxNTAwMCB9KTtcblxuICAvLyBJbml0aWFsIFVJICYgd2luZG93LmdhbWUgc3luY1xuICB1aS5zZXRTY3JlZW4oJ3RpdGxlJyk7XG4gIHVpLnN5bmMoc2ltKTtcbiAgc3luY1dpbmRvd0hhbmRsZSgpO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFNGWF9UUkFDS1MgPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fZmFjdG9yeS5tcDMnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgc2hpZnQ6ICdhc3NldHMvYXVkaW8vc2Z4X3NoaWZ0X3Rhc2sud2F2JyxcbiAga2FuYmFuOiAnYXNzZXRzL2F1ZGlvL3NmeF9rYW5iYW5fc25hcC53YXYnLFxuICB3YXJuOiAnYXNzZXRzL2F1ZGlvL3NmeF9ib3R0bGVuZWNrX3dhcm4ud2F2JyxcbiAgcmlwcGxlOiAnYXNzZXRzL2F1ZGlvL3NmeF9mbG93X3JpcHBsZS53YXYnLFxuICBwYXJ0OiAnYXNzZXRzL2F1ZGlvL3NmeF9wYXJ0X2RvbmUud2F2JyxcbiAgamFtOiAnYXNzZXRzL2F1ZGlvL3NmeF9qYW0ud2F2JyxcbiAgY2xlYXI6ICdhc3NldHMvYXVkaW8vc2Z4X2xldmVsX2NsZWFyLndhdicsXG59IGFzIGNvbnN0O1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPSBFeGNsdWRlPGtleW9mIHR5cGVvZiBTRlhfVFJBQ0tTLCAnYmdtJz47XG5cbmV4cG9ydCBjbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoaW5pdGlhbE11dGVkID0gZmFsc2UpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzIsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlZDogaW5pdGlhbE11dGVkLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdmbG93X3N0YXRlX2ZhY3RvcnlfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyB1bmxvY2tBbmRTdGFydCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoU0ZYX1RSQUNLUyk7XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjMyLCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheShrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnNldE11dGVkKG11dGVkKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB0eXBlIHsgRmFjdG9yeVNpbXVsYXRpb24gfSBmcm9tICcuLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgU3RhdGlvblN0YXRlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU3RhdGlvblZpc3VhbCB7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgc2hhZG93OiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBiYXNlUGxhdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHdhcm5pbmdSaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBzZWxlY3RSaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgbmFtZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBjeWNsZUJhckJnOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBjeWNsZUJhckZpbGw6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIGN5Y2xlVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHdpcEJhZGdlQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHdpcEJhZGdlVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGthbmJhblRhZ0JnOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBrYW5iYW5UYWdUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJvZ3Jlc3NBcmM6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgc3RhdHVzVGFnOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEZhY3RvcnlTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgc2ltITogRmFjdG9yeVNpbXVsYXRpb247XG4gIHByaXZhdGUgb25TdGF0aW9uVGFwcGVkITogKGluZGV4OiBudW1iZXIpID0+IHZvaWQ7XG5cbiAgcHJpdmF0ZSBmbG9vclRpbGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSBjb252ZXlvckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmbG93V2F2ZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB3aXBTdGFja0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzdGF0aW9uVmlzdWFsczogU3RhdGlvblZpc3VhbFtdID0gW107XG4gIHByaXZhdGUgcGFydFNwcml0ZXMgPSBuZXcgTWFwPG51bWJlciwgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPigpO1xuXG4gIHByaXZhdGUgY29udmV5b3JTY3JvbGwgPSAwO1xuICBwcml2YXRlIHB1bHNlVGltZSA9IDA7XG4gIHByaXZhdGUgZmxvd1JpcHBsZVQgPSAtMTsgLy8gMC4uMSB3YXZlIHN3ZWVwaW5nIGRvd24gdGhlIGxpbmVcbiAgcHJpdmF0ZSBsYXlvdXRTdGF0aW9uc0NvdW50ID0gMDtcbiAgcHJpdmF0ZSBpbnRha2VQb3MgPSB7IHg6IDAsIHk6IDAgfTtcbiAgcHJpdmF0ZSBzaGlwUG9zID0geyB4OiAwLCB5OiAwIH07XG4gIHByaXZhdGUgaXNQb3J0cmFpdCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ0ZhY3RvcnlTY2VuZScpO1xuICB9XG5cbiAgcHVibGljIGJpbmRTaW11bGF0aW9uKFxuICAgIHNpbTogRmFjdG9yeVNpbXVsYXRpb24sXG4gICAgb25TdGF0aW9uVGFwcGVkOiAoaW5kZXg6IG51bWJlcikgPT4gdm9pZFxuICApOiB2b2lkIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLm9uU3RhdGlvblRhcHBlZCA9IG9uU3RhdGlvblRhcHBlZDtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyRmxvd1JpcHBsZSgpOiB2b2lkIHtcbiAgICB0aGlzLmZsb3dSaXBwbGVUID0gMDtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZmFjdG9yeV9mbG9vcicsICdhc3NldHMvYmFja2dyb3VuZHMvZmFjdG9yeV9mbG9vci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0YXRpb25fY3V0dGluZycsICdhc3NldHMvc3ByaXRlcy9zdGF0aW9uX2N1dHRpbmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdGF0aW9uX2RyaWxsaW5nJywgJ2Fzc2V0cy9zcHJpdGVzL3N0YXRpb25fZHJpbGxpbmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdGF0aW9uX2Fzc2VtYmx5JywgJ2Fzc2V0cy9zcHJpdGVzL3N0YXRpb25fYXNzZW1ibHkucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdGF0aW9uX3FjJywgJ2Fzc2V0cy9zcHJpdGVzL3N0YXRpb25fcWMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdGF0aW9uX3BhY2thZ2luZycsICdhc3NldHMvc3ByaXRlcy9zdGF0aW9uX3BhY2thZ2luZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ3BhcnRzX3NoZWV0JywgJ2Fzc2V0cy9zcHJpdGVzL3BhcnRzX3NoZWV0XzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyLFxuICAgICAgZW5kRnJhbWU6IDIsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IHsgd2lkdGgsIGhlaWdodCB9ID0gdGhpcy5zY2FsZTtcblxuICAgIC8vIFNlYW1sZXNzIGluZHVzdHJpYWwgY29uY3JldGUgZmxvb3JcbiAgICB0aGlzLmZsb29yVGlsZSA9IHRoaXMuYWRkXG4gICAgICAudGlsZVNwcml0ZSgwLCAwLCB3aWR0aCwgaGVpZ2h0LCAnZmFjdG9yeV9mbG9vcicpXG4gICAgICAuc2V0T3JpZ2luKDAsIDApXG4gICAgICAuc2V0VGlsZVNjYWxlKDAuMzUsIDAuMzUpXG4gICAgICAuc2V0VGludCgweGRiZTRlZSk7XG5cbiAgICB0aGlzLmNvbnZleW9yR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLmZsb3dXYXZlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLndpcFN0YWNrR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNSk7XG5cbiAgICB0aGlzLnJlYnVpbGRTdGF0aW9ucygpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnN5cyB8fCAhdGhpcy5zeXMuaXNBY3RpdmUoKSkgcmV0dXJuO1xuICAgICAgdGhpcy5sYXlvdXRBbGwoKTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgICAgdGhpcy5jbGVhclBhcnRzKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyUGFydHMoKTogdm9pZCB7XG4gICAgdGhpcy5wYXJ0U3ByaXRlcy5mb3JFYWNoKChpbWcpID0+IGltZy5kZXN0cm95KCkpO1xuICAgIHRoaXMucGFydFNwcml0ZXMuY2xlYXIoKTtcbiAgfVxuXG4gIHB1YmxpYyByZWJ1aWxkU3RhdGlvbnMoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0aW9uVmlzdWFscy5mb3JFYWNoKCh2KSA9PiB2LmNvbnRhaW5lci5kZXN0cm95KHRydWUpKTtcbiAgICB0aGlzLnN0YXRpb25WaXN1YWxzID0gW107XG4gICAgdGhpcy5jbGVhclBhcnRzKCk7XG5cbiAgICBpZiAoIXRoaXMuc2ltKSByZXR1cm47XG4gICAgdGhpcy5sYXlvdXRTdGF0aW9uc0NvdW50ID0gdGhpcy5zaW0uc3RhdGlvbnMubGVuZ3RoO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNpbS5zdGF0aW9ucy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgc3QgPSB0aGlzLnNpbS5zdGF0aW9uc1tpXTtcbiAgICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgyMCk7XG5cbiAgICAgIGNvbnN0IHNoYWRvdyA9IHRoaXMuYWRkXG4gICAgICAgIC5yZWN0YW5nbGUoNCwgNiwgMTIwLCAxMjAsIDB4MGYxNzJhLCAwLjI1KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAgIGNvbnN0IHdhcm5pbmdSaW5nID0gdGhpcy5hZGRcbiAgICAgICAgLmNpcmNsZSgwLCAwLCA3NCwgMHhlZjQ0NDQsIDAuMTQpXG4gICAgICAgIC5zZXRTdHJva2VTdHlsZSg1LCAweGVmNDQ0NCwgMC45NSlcbiAgICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgICBjb25zdCBzZWxlY3RSaW5nID0gdGhpcy5hZGRcbiAgICAgICAgLnJlY3RhbmdsZSgwLCAwLCAxMjYsIDEyNiwgMHgzOGJkZjgsIDAuMDgpXG4gICAgICAgIC5zZXRTdHJva2VTdHlsZSgzLjUsIDB4MzhiZGY4LCAxKVxuICAgICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAgIGNvbnN0IGJhc2VQbGF0ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5yZWN0YW5nbGUoMCwgMCwgMTE0LCAxMTQsIDB4MWUyOTNiLCAwLjkyKVxuICAgICAgICAuc2V0U3Ryb2tlU3R5bGUoMi41LCBzdC5hY2NlbnRDb2xvciwgMC45KTtcblxuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgc3Quc3ByaXRlS2V5KS5zZXRPcmlnaW4oMC41KTtcbiAgICAgIC8vIFFDIHNjYW5uZXIgYmVsdCBydW5zIHZlcnRpY2FsbHkgaW4gc291cmNlIHRleHR1cmU7IHJvdGF0ZSA5MCBkZWcgb24gaG9yaXpvbnRhbCBjb252ZXlvclxuICAgICAgaWYgKHN0LmlkID09PSAncWMnKSB7XG4gICAgICAgIHNwcml0ZS5zZXRBbmdsZSg5MCk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHByb2dyZXNzQXJjID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgICAgY29uc3QgbmFtZVRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAtNzIsIHN0Lm5hbWUudG9VcHBlckNhc2UoKSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2Y4ZmFmYycsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzBmMTcyYScsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA2LCB5OiAyIH0sXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgY29uc3QgY3ljbGVCYXJCZyA9IHRoaXMuYWRkXG4gICAgICAgIC5yZWN0YW5nbGUoMCwgNjgsIDEwOCwgMTQsIDB4MGYxNzJhLCAwLjk1KVxuICAgICAgICAuc2V0U3Ryb2tlU3R5bGUoMS41LCAweDQ3NTU2OSwgMSk7XG5cbiAgICAgIGNvbnN0IGN5Y2xlQmFyRmlsbCA9IHRoaXMuYWRkXG4gICAgICAgIC5yZWN0YW5nbGUoLTUyLCA2OCwgNjAsIDEwLCAweDEwYjk4MSwgMSlcbiAgICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuXG4gICAgICBjb25zdCBjeWNsZVRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCA4NCwgJzIuMHMnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZjhmYWZjJyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGYxNzJhJyxcbiAgICAgICAgICBwYWRkaW5nOiB7IHg6IDUsIHk6IDEgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgICBjb25zdCB3aXBCYWRnZUJnID0gdGhpcy5hZGRcbiAgICAgICAgLnJlY3RhbmdsZSgtNTYsIC00NiwgNDYsIDIyLCAweDBmMTcyYSwgMC45NSlcbiAgICAgICAgLnNldFN0cm9rZVN0eWxlKDEuNSwgMHhmNTllMGIsIDEpO1xuICAgICAgY29uc3Qgd2lwQmFkZ2VUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoLTU2LCAtNDYsICdXSVAgMCcsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMHB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmYmJmMjQnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAgIGNvbnN0IGthbmJhblRhZ0JnID0gdGhpcy5hZGRcbiAgICAgICAgLnJlY3RhbmdsZSg0NiwgLTQ2LCA0NiwgMjAsIDB4MGU3NDkwLCAwLjk1KVxuICAgICAgICAuc2V0U3Ryb2tlU3R5bGUoMS41LCAweDIyZDNlZSwgMSk7XG4gICAgICBjb25zdCBrYW5iYW5UYWdUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoNDYsIC00NiwgJ1BVU0gnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTBweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgICBjb25zdCBzdGF0dXNUYWcgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAtOTQsICdCT1RUTEVORUNLJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnI2RjMjYyNicsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA2LCB5OiAyIH0sXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW1xuICAgICAgICBzaGFkb3csXG4gICAgICAgIHdhcm5pbmdSaW5nLFxuICAgICAgICBzZWxlY3RSaW5nLFxuICAgICAgICBiYXNlUGxhdGUsXG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgcHJvZ3Jlc3NBcmMsXG4gICAgICAgIG5hbWVUZXh0LFxuICAgICAgICBjeWNsZUJhckJnLFxuICAgICAgICBjeWNsZUJhckZpbGwsXG4gICAgICAgIGN5Y2xlVGV4dCxcbiAgICAgICAgd2lwQmFkZ2VCZyxcbiAgICAgICAgd2lwQmFkZ2VUZXh0LFxuICAgICAgICBrYW5iYW5UYWdCZyxcbiAgICAgICAga2FuYmFuVGFnVGV4dCxcbiAgICAgICAgc3RhdHVzVGFnLFxuICAgICAgXSk7XG5cbiAgICAgIC8vIEdlbmVyb3VzIGludGVyYWN0aXZlIHRhcCB6b25lXG4gICAgICBjb25zdCBoaXRab25lID0gdGhpcy5hZGRcbiAgICAgICAgLnpvbmUoMCwgMCwgMTM0LCAxNTApXG4gICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgICBoaXRab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgdGhpcy5vblN0YXRpb25UYXBwZWQoaSk7XG4gICAgICB9KTtcbiAgICAgIGNvbnRhaW5lci5hZGQoaGl0Wm9uZSk7XG5cbiAgICAgIHRoaXMuc3RhdGlvblZpc3VhbHMucHVzaCh7XG4gICAgICAgIGNvbnRhaW5lcixcbiAgICAgICAgc2hhZG93LFxuICAgICAgICBiYXNlUGxhdGUsXG4gICAgICAgIHdhcm5pbmdSaW5nLFxuICAgICAgICBzZWxlY3RSaW5nLFxuICAgICAgICBzcHJpdGUsXG4gICAgICAgIG5hbWVUZXh0LFxuICAgICAgICBjeWNsZUJhckJnLFxuICAgICAgICBjeWNsZUJhckZpbGwsXG4gICAgICAgIGN5Y2xlVGV4dCxcbiAgICAgICAgd2lwQmFkZ2VCZyxcbiAgICAgICAgd2lwQmFkZ2VUZXh0LFxuICAgICAgICBrYW5iYW5UYWdCZyxcbiAgICAgICAga2FuYmFuVGFnVGV4dCxcbiAgICAgICAgcHJvZ3Jlc3NBcmMsXG4gICAgICAgIHN0YXR1c1RhZyxcbiAgICAgICAgeDogMCxcbiAgICAgICAgeTogMCxcbiAgICAgICAgc2l6ZTogMTEwLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5sYXlvdXRBbGwoKTtcbiAgfVxuXG4gIHB1YmxpYyBsYXlvdXRBbGwoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGlmICh0aGlzLmZsb29yVGlsZSkge1xuICAgICAgdGhpcy5mbG9vclRpbGUuc2V0U2l6ZSh3LCBoKTtcbiAgICB9XG5cbiAgICBjb25zdCBuID0gdGhpcy5zdGF0aW9uVmlzdWFscy5sZW5ndGg7XG4gICAgaWYgKG4gPT09IDApIHJldHVybjtcblxuICAgIHRoaXMuaXNQb3J0cmFpdCA9IGggPiB3ICogMS4wNTtcblxuICAgIC8vIFJlc2VydmUgc2FmZSB0b3Agc3BhY2UgZm9yIEtQSSArIGNvYWNoIGJhbm5lciBhbmQgYm90dG9tIHNwYWNlIGZvciBzdGF0aW9uIGRvY2tcbiAgICBjb25zdCB0b3BTYWZlID0gdGhpcy5pc1BvcnRyYWl0ID8gTWF0aC5tYXgoMjUwLCBoICogMC4zMikgOiBNYXRoLm1pbigxNjUsIGggKiAwLjI1KTtcbiAgICBjb25zdCBib3RTYWZlID0gdGhpcy5pc1BvcnRyYWl0ID8gTWF0aC5tYXgoMTk1LCBoICogMC4yNCkgOiBNYXRoLm1pbigxMjUsIGggKiAwLjIpO1xuICAgIGNvbnN0IHVzYWJsZUggPSBNYXRoLm1heCgxODAsIGggLSB0b3BTYWZlIC0gYm90U2FmZSk7XG4gICAgY29uc3QgY2VudGVyWSA9IHRvcFNhZmUgKyB1c2FibGVIICogMC41O1xuXG4gICAgaWYgKCF0aGlzLmlzUG9ydHJhaXQpIHtcbiAgICAgIC8vIEhvcml6b250YWwgY2xlYW4gbGluZSBhY3Jvc3MgdGhlIGZhY3RvcnkgZmxvb3JcbiAgICAgIGNvbnN0IG1hcmdpblggPSBNYXRoLm1heCg2NiwgdyAqIDAuMDgpO1xuICAgICAgY29uc3Qgc3BhblcgPSBNYXRoLm1heCgyNDAsIHcgLSBtYXJnaW5YICogMik7XG4gICAgICBjb25zdCBzdGVwWCA9IG4gPiAxID8gc3BhblcgLyAobiAtIDEpIDogMDtcbiAgICAgIGNvbnN0IHN0YXRpb25TaXplID0gUGhhc2VyLk1hdGguQ2xhbXAoXG4gICAgICAgIE1hdGgubWluKHN0ZXBYICogMC41NiwgdXNhYmxlSCAqIDAuNTQpLFxuICAgICAgICA2OCxcbiAgICAgICAgMTIwXG4gICAgICApO1xuICAgICAgY29uc3Qgc2NhbGVGYWN0b3IgPSBzdGF0aW9uU2l6ZSAvIDExNDtcblxuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBuOyBpKyspIHtcbiAgICAgICAgY29uc3QgdiA9IHRoaXMuc3RhdGlvblZpc3VhbHNbaV07XG4gICAgICAgIHYueCA9IG1hcmdpblggKyBpICogc3RlcFg7XG4gICAgICAgIHYueSA9IGNlbnRlclk7XG4gICAgICAgIHYuc2l6ZSA9IHN0YXRpb25TaXplO1xuICAgICAgICB2LmNvbnRhaW5lci5zZXRQb3NpdGlvbih2LngsIHYueSkuc2V0U2NhbGUoc2NhbGVGYWN0b3IpO1xuICAgICAgICB2LnNwcml0ZS5zZXREaXNwbGF5U2l6ZSgxMDIsIDEwMik7XG4gICAgICAgIGlmICh0aGlzLnNpbS5zdGF0aW9uc1tpXT8uaWQgPT09ICdxYycpIHtcbiAgICAgICAgICB2LnNwcml0ZS5zZXRBbmdsZSg5MCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy5pbnRha2VQb3MgPSB7IHg6IE1hdGgubWF4KDEyLCB0aGlzLnN0YXRpb25WaXN1YWxzWzBdLnggLSBzdGVwWCAqIDAuNDUpLCB5OiBjZW50ZXJZIH07XG4gICAgICB0aGlzLnNoaXBQb3MgPSB7XG4gICAgICAgIHg6IE1hdGgubWluKHcgLSAxMiwgdGhpcy5zdGF0aW9uVmlzdWFsc1tuIC0gMV0ueCArIHN0ZXBYICogMC40NSksXG4gICAgICAgIHk6IGNlbnRlclksXG4gICAgICB9O1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBQb3J0cmFpdCAyLXJvdyBzZXJwZW50aW5lIGxheW91dCBzbyBzdGF0aW9ucyBzdGF5IGxhcmdlIGFuZCB0aHVtYi10YXBwYWJsZVxuICAgICAgY29uc3Qgcm93MUNvdW50ID0gTWF0aC5jZWlsKG4gLyAyKTtcbiAgICAgIGNvbnN0IHJvdzJDb3VudCA9IG4gLSByb3cxQ291bnQ7XG4gICAgICBjb25zdCByb3cxWSA9IHRvcFNhZmUgKyB1c2FibGVIICogMC4yODtcbiAgICAgIGNvbnN0IHJvdzJZID0gdG9wU2FmZSArIHVzYWJsZUggKiAwLjc0O1xuICAgICAgY29uc3QgbWFyZ2luWCA9IE1hdGgubWF4KDYwLCB3ICogMC4xNik7XG4gICAgICBjb25zdCBzcGFuVyA9IE1hdGgubWF4KDE2MCwgdyAtIG1hcmdpblggKiAyKTtcbiAgICAgIGNvbnN0IHN0YXRpb25TaXplID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4odyAqIDAuMjQsIHVzYWJsZUggKiAwLjI3KSwgNjYsIDk4KTtcbiAgICAgIGNvbnN0IHNjYWxlRmFjdG9yID0gc3RhdGlvblNpemUgLyAxMTQ7XG5cbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbjsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHYgPSB0aGlzLnN0YXRpb25WaXN1YWxzW2ldO1xuICAgICAgICBpZiAoaSA8IHJvdzFDb3VudCkge1xuICAgICAgICAgIGNvbnN0IHQgPSByb3cxQ291bnQgPiAxID8gaSAvIChyb3cxQ291bnQgLSAxKSA6IDAuNTtcbiAgICAgICAgICB2LnggPSBtYXJnaW5YICsgdCAqIHNwYW5XO1xuICAgICAgICAgIHYueSA9IHJvdzFZO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnN0IGogPSBpIC0gcm93MUNvdW50O1xuICAgICAgICAgIC8vIFNlcnBlbnRpbmUgcmlnaHQtdG8tbGVmdCBvbiBib3R0b20gcm93IGZvciBjb250aW51b3VzIGZsb3dcbiAgICAgICAgICBjb25zdCB0ID0gcm93MkNvdW50ID4gMSA/IDEgLSBqIC8gKHJvdzJDb3VudCAtIDEpIDogMC41O1xuICAgICAgICAgIHYueCA9IG1hcmdpblggKyB0ICogc3Bhblc7XG4gICAgICAgICAgdi55ID0gcm93Mlk7XG4gICAgICAgIH1cbiAgICAgICAgdi5zaXplID0gc3RhdGlvblNpemU7XG4gICAgICAgIHYuY29udGFpbmVyLnNldFBvc2l0aW9uKHYueCwgdi55KS5zZXRTY2FsZShzY2FsZUZhY3Rvcik7XG4gICAgICAgIHYuc3ByaXRlLnNldERpc3BsYXlTaXplKDEwMiwgMTAyKTtcbiAgICAgICAgaWYgKHRoaXMuc2ltLnN0YXRpb25zW2ldPy5pZCA9PT0gJ3FjJykge1xuICAgICAgICAgIHYuc3ByaXRlLnNldEFuZ2xlKDkwKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICB0aGlzLmludGFrZVBvcyA9IHsgeDogTWF0aC5tYXgoOCwgdGhpcy5zdGF0aW9uVmlzdWFsc1swXS54IC0gNTYpLCB5OiByb3cxWSB9O1xuICAgICAgdGhpcy5zaGlwUG9zID0ge1xuICAgICAgICB4OiBNYXRoLm1heCg4LCB0aGlzLnN0YXRpb25WaXN1YWxzW24gLSAxXS54IC0gNTYpLFxuICAgICAgICB5OiByb3cyWSxcbiAgICAgIH07XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNpbSkgcmV0dXJuO1xuXG4gICAgLy8gUmVidWlsZCBpZiBzaGlmdCBjaGFuZ2VkIHN0YXRpb24gY291bnRcbiAgICBpZiAodGhpcy5zaW0uc3RhdGlvbnMubGVuZ3RoICE9PSB0aGlzLmxheW91dFN0YXRpb25zQ291bnQpIHtcbiAgICAgIHRoaXMucmVidWlsZFN0YXRpb25zKCk7XG4gICAgfVxuXG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMucHVsc2VUaW1lICs9IGR0O1xuICAgIGNvbnN0IGJlbHRTcGVlZCA9IHRoaXMuc2ltLm1ldHJpY3MuaW5GbG93U3RhdGUgPyA1NCA6IDMyO1xuICAgIGlmICghdGhpcy5zaW0ucGF1c2VkKSB7XG4gICAgICB0aGlzLmNvbnZleW9yU2Nyb2xsID0gKHRoaXMuY29udmV5b3JTY3JvbGwgKyBkdCAqIGJlbHRTcGVlZCkgJSAyNDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5mbG93UmlwcGxlVCA+PSAwKSB7XG4gICAgICB0aGlzLmZsb3dSaXBwbGVUICs9IGR0ICogMC44NTtcbiAgICAgIGlmICh0aGlzLmZsb3dSaXBwbGVUID4gMS4zKSB0aGlzLmZsb3dSaXBwbGVUID0gLTE7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3Q29udmV5b3JzKCk7XG4gICAgdGhpcy51cGRhdGVTdGF0aW9uVmlzdWFscygpO1xuICAgIHRoaXMudXBkYXRlVHJhbnNpdFBhcnRzKCk7XG4gICAgdGhpcy5kcmF3V2lwU3RhY2tzKCk7XG4gIH1cblxuICBwcml2YXRlIGdldFNlZ21lbnRFbmRwb2ludHMoZnJvbUluZGV4OiBudW1iZXIsIHRvSW5kZXg6IG51bWJlcik6IHsgeDE6IG51bWJlcjsgeTE6IG51bWJlcjsgeDI6IG51bWJlcjsgeTI6IG51bWJlciB9IHtcbiAgICBjb25zdCBuID0gdGhpcy5zdGF0aW9uVmlzdWFscy5sZW5ndGg7XG4gICAgY29uc3QgcDEgPVxuICAgICAgZnJvbUluZGV4IDwgMFxuICAgICAgICA/IHRoaXMuaW50YWtlUG9zXG4gICAgICAgIDogdGhpcy5zdGF0aW9uVmlzdWFsc1tNYXRoLm1pbihuIC0gMSwgZnJvbUluZGV4KV07XG4gICAgY29uc3QgcDIgPVxuICAgICAgdG9JbmRleCA+PSBuXG4gICAgICAgID8gdGhpcy5zaGlwUG9zXG4gICAgICAgIDogdGhpcy5zdGF0aW9uVmlzdWFsc1tNYXRoLm1heCgwLCB0b0luZGV4KV07XG4gICAgcmV0dXJuIHsgeDE6IHAxLngsIHkxOiBwMS55LCB4MjogcDIueCwgeTI6IHAyLnkgfTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NvbnZleW9ycygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5jb252ZXlvckdmeDtcbiAgICBjb25zdCB3ZyA9IHRoaXMuZmxvd1dhdmVHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIHdnLmNsZWFyKCk7XG5cbiAgICBjb25zdCBuID0gdGhpcy5zdGF0aW9uVmlzdWFscy5sZW5ndGg7XG4gICAgaWYgKG4gPT09IDApIHJldHVybjtcblxuICAgIGNvbnN0IGluRmxvdyA9IHRoaXMuc2ltLm1ldHJpY3MuaW5GbG93U3RhdGU7XG4gICAgY29uc3QgcmFpbENvbG9yID0gaW5GbG93ID8gMHgxMGI5ODEgOiAweDMzNDE1NTtcbiAgICBjb25zdCBiZWx0Q29sb3IgPSBpbkZsb3cgPyAweDA2NGUzYiA6IDB4MWUyOTNiO1xuICAgIGNvbnN0IGNoZXZyb25Db2xvciA9IGluRmxvdyA/IDB4MzRkMzk5IDogMHg2NDc0OGI7XG5cbiAgICBjb25zdCBzZWdtZW50czogQXJyYXk8eyB4MTogbnVtYmVyOyB5MTogbnVtYmVyOyB4MjogbnVtYmVyOyB5MjogbnVtYmVyOyBpZHg6IG51bWJlciB9PiA9IFtdO1xuICAgIHNlZ21lbnRzLnB1c2goeyAuLi50aGlzLmdldFNlZ21lbnRFbmRwb2ludHMoLTEsIDApLCBpZHg6IDAgfSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBuIC0gMTsgaSsrKSB7XG4gICAgICBzZWdtZW50cy5wdXNoKHsgLi4udGhpcy5nZXRTZWdtZW50RW5kcG9pbnRzKGksIGkgKyAxKSwgaWR4OiBpICsgMSB9KTtcbiAgICB9XG4gICAgc2VnbWVudHMucHVzaCh7IC4uLnRoaXMuZ2V0U2VnbWVudEVuZHBvaW50cyhuIC0gMSwgbiksIGlkeDogbiB9KTtcblxuICAgIGNvbnN0IGJlbHRXaWR0aCA9IHRoaXMuaXNQb3J0cmFpdCA/IDI0IDogMzA7XG5cbiAgICBmb3IgKGNvbnN0IHNlZyBvZiBzZWdtZW50cykge1xuICAgICAgY29uc3QgZHggPSBzZWcueDIgLSBzZWcueDE7XG4gICAgICBjb25zdCBkeSA9IHNlZy55MiAtIHNlZy55MTtcbiAgICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICAgIGlmIChsZW4gPCAxKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHV4ID0gZHggLyBsZW47XG4gICAgICBjb25zdCB1eSA9IGR5IC8gbGVuO1xuICAgICAgY29uc3QgbnggPSAtdXk7XG4gICAgICBjb25zdCBueSA9IHV4O1xuXG4gICAgICAvLyBPdXRlciBpbmR1c3RyaWFsIHJhaWxcbiAgICAgIGcubGluZVN0eWxlKGJlbHRXaWR0aCArIDgsIHJhaWxDb2xvciwgMSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oc2VnLngxLCBzZWcueTEpO1xuICAgICAgZy5saW5lVG8oc2VnLngyLCBzZWcueTIpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIElubmVyIGRhcmsgYmVsdFxuICAgICAgZy5saW5lU3R5bGUoYmVsdFdpZHRoLCBiZWx0Q29sb3IsIDEpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHNlZy54MSwgc2VnLnkxKTtcbiAgICAgIGcubGluZVRvKHNlZy54Miwgc2VnLnkyKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBBbmltYXRlZCBkaXJlY3Rpb25hbCBjaGV2cm9uIHRpY2tzXG4gICAgICBnLmxpbmVTdHlsZSgyLjUsIGNoZXZyb25Db2xvciwgaW5GbG93ID8gMC45IDogMC42NSk7XG4gICAgICBmb3IgKGxldCBkID0gdGhpcy5jb252ZXlvclNjcm9sbDsgZCA8IGxlbiAtIDY7IGQgKz0gMjQpIHtcbiAgICAgICAgY29uc3QgY3ggPSBzZWcueDEgKyB1eCAqIGQ7XG4gICAgICAgIGNvbnN0IGN5ID0gc2VnLnkxICsgdXkgKiBkO1xuICAgICAgICBjb25zdCB0aXBYID0gY3ggKyB1eCAqIDU7XG4gICAgICAgIGNvbnN0IHRpcFkgPSBjeSArIHV5ICogNTtcbiAgICAgICAgY29uc3Qgd2luZyA9IGJlbHRXaWR0aCAqIDAuMjg7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcubW92ZVRvKGN4IC0gdXggKiA0ICsgbnggKiB3aW5nLCBjeSAtIHV5ICogNCArIG55ICogd2luZyk7XG4gICAgICAgIGcubGluZVRvKHRpcFgsIHRpcFkpO1xuICAgICAgICBnLmxpbmVUbyhjeCAtIHV4ICogNCAtIG54ICogd2luZywgY3kgLSB1eSAqIDQgLSBueSAqIHdpbmcpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBHcmVlbiBGbG93IFN0YXRlIHN1Y2Nlc3MgcmlwcGxlIHN3ZWVwaW5nIGRvd24gdGhlIGNvbnZleW9yIVxuICAgIGlmICh0aGlzLmZsb3dSaXBwbGVUID49IDApIHtcbiAgICAgIGNvbnN0IHRvdGFsU2VncyA9IHNlZ21lbnRzLmxlbmd0aDtcbiAgICAgIGNvbnN0IHdhdmVQb3MgPSB0aGlzLmZsb3dSaXBwbGVUICogdG90YWxTZWdzO1xuICAgICAgZm9yIChsZXQgcyA9IDA7IHMgPCB0b3RhbFNlZ3M7IHMrKykge1xuICAgICAgICBjb25zdCBsb2NhbFQgPSB3YXZlUG9zIC0gcztcbiAgICAgICAgaWYgKGxvY2FsVCA+PSAtMC4zNSAmJiBsb2NhbFQgPD0gMS4yKSB7XG4gICAgICAgICAgY29uc3Qgc2VnID0gc2VnbWVudHNbc107XG4gICAgICAgICAgY29uc3QgY2xhbXBlZCA9IFBoYXNlci5NYXRoLkNsYW1wKGxvY2FsVCwgMCwgMSk7XG4gICAgICAgICAgY29uc3Qgd3ggPSBQaGFzZXIuTWF0aC5MaW5lYXIoc2VnLngxLCBzZWcueDIsIGNsYW1wZWQpO1xuICAgICAgICAgIGNvbnN0IHd5ID0gUGhhc2VyLk1hdGguTGluZWFyKHNlZy55MSwgc2VnLnkyLCBjbGFtcGVkKTtcbiAgICAgICAgICB3Zy5maWxsU3R5bGUoMHgzNGQzOTksIDAuMzIpO1xuICAgICAgICAgIHdnLmZpbGxDaXJjbGUod3gsIHd5LCA0OCk7XG4gICAgICAgICAgd2cuZmlsbFN0eWxlKDB4NmVlN2I3LCAwLjY1KTtcbiAgICAgICAgICB3Zy5maWxsQ2lyY2xlKHd4LCB3eSwgMjIpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTdGF0aW9uVmlzdWFscygpOiB2b2lkIHtcbiAgICBjb25zdCB7IHN0YXRpb25zLCBtZXRyaWNzLCBzZWxlY3RlZFN0YXRpb25JbmRleCwgc2hpZnQgfSA9IHRoaXMuc2ltO1xuICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5wdWxzZVRpbWUgKiA2LjUpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGF0aW9ucy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgc3Q6IFN0YXRpb25TdGF0ZSA9IHN0YXRpb25zW2ldO1xuICAgICAgY29uc3QgdiA9IHRoaXMuc3RhdGlvblZpc3VhbHNbaV07XG4gICAgICBpZiAoIXYpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBpc0JuID0gaSA9PT0gbWV0cmljcy5ib3R0bGVuZWNrSW5kZXg7XG4gICAgICBjb25zdCBpc1NlbGVjdGVkID0gaSA9PT0gc2VsZWN0ZWRTdGF0aW9uSW5kZXg7XG4gICAgICBjb25zdCBpc0Zsb3cgPSBtZXRyaWNzLmluRmxvd1N0YXRlO1xuXG4gICAgICAvLyBQdWxzaW5nLCBnbG93aW5nIHdhcm5pbmcgcmluZyBhcm91bmQgdGhlIHNpbmdsZSBzbG93ZXN0IHN0YXRpb25cbiAgICAgIGlmIChpc0JuKSB7XG4gICAgICAgIHYud2FybmluZ1Jpbmcuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgdi53YXJuaW5nUmluZy5zZXRTY2FsZSgxLjAgKyBwdWxzZSAqIDAuMTQpO1xuICAgICAgICB2Lndhcm5pbmdSaW5nLnNldEZpbGxTdHlsZSgweGVmNDQ0NCwgMC4xMiArIHB1bHNlICogMC4xNCk7XG4gICAgICAgIHYud2FybmluZ1Jpbmcuc2V0U3Ryb2tlU3R5bGUoNSwgMHhmODcxNzEsIDAuNzUgKyBwdWxzZSAqIDAuMjUpO1xuICAgICAgICB2LnN0YXR1c1RhZy5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgICB2LnN0YXR1c1RhZy5zZXRUZXh0KHN0LmphbW1lZCA/ICdKQU1NRUQhJyA6ICdCT1RUTEVORUNLJyk7XG4gICAgICAgIHYuc3RhdHVzVGFnLnNldEJhY2tncm91bmRDb2xvcignI2RjMjYyNicpO1xuICAgICAgfSBlbHNlIGlmIChzdC5qYW1tZWQpIHtcbiAgICAgICAgdi53YXJuaW5nUmluZy5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgICB2Lndhcm5pbmdSaW5nLnNldFNjYWxlKDEuMCArIHB1bHNlICogMC4xKTtcbiAgICAgICAgdi53YXJuaW5nUmluZy5zZXRTdHJva2VTdHlsZSg0LCAweGY1OWUwYiwgMC45KTtcbiAgICAgICAgdi5zdGF0dXNUYWcuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgdi5zdGF0dXNUYWcuc2V0VGV4dCgnSkFNTUVEIScpO1xuICAgICAgICB2LnN0YXR1c1RhZy5zZXRCYWNrZ3JvdW5kQ29sb3IoJyNkOTc3MDYnKTtcbiAgICAgIH0gZWxzZSBpZiAoaXNGbG93KSB7XG4gICAgICAgIHYud2FybmluZ1Jpbmcuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgdi53YXJuaW5nUmluZy5zZXRTY2FsZSgxLjAzKTtcbiAgICAgICAgdi53YXJuaW5nUmluZy5zZXRGaWxsU3R5bGUoMHgxMGI5ODEsIDAuMTIpO1xuICAgICAgICB2Lndhcm5pbmdSaW5nLnNldFN0cm9rZVN0eWxlKDMuNSwgMHgzNGQzOTksIDAuODUpO1xuICAgICAgICB2LnN0YXR1c1RhZy5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgICB2LnN0YXR1c1RhZy5zZXRUZXh0KCdGTE9XIFx1MjcxMycpO1xuICAgICAgICB2LnN0YXR1c1RhZy5zZXRCYWNrZ3JvdW5kQ29sb3IoJyMwNTk2NjknKTtcbiAgICAgIH0gZWxzZSBpZiAoc3QuYmxvY2tlZEJ5S2FuYmFuKSB7XG4gICAgICAgIHYud2FybmluZ1Jpbmcuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgIHYuc3RhdHVzVGFnLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICAgIHYuc3RhdHVzVGFnLnNldFRleHQoJ0tBTkJBTiBXQUlUJyk7XG4gICAgICAgIHYuc3RhdHVzVGFnLnNldEJhY2tncm91bmRDb2xvcignIzBlNzQ5MCcpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdi53YXJuaW5nUmluZy5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgICAgdi5zdGF0dXNUYWcuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9XG5cbiAgICAgIHYuc2VsZWN0UmluZy5zZXRWaXNpYmxlKGlzU2VsZWN0ZWQpO1xuXG4gICAgICAvLyBDcmlzcCBjeWNsZS10aW1lIGJhciAocHJvcG9ydGlvbmFsIHRvIDcuMHMgbWF4IGRpc3BsYXkgc2NhbGUpXG4gICAgICBjb25zdCBub3JtID0gUGhhc2VyLk1hdGguQ2xhbXAoc3QuY3ljbGVUaW1lIC8gNy4wLCAwLjEyLCAxLjApO1xuICAgICAgdi5jeWNsZUJhckZpbGwud2lkdGggPSAxMDQgKiBub3JtO1xuICAgICAgY29uc3QgYmFyQ29sb3IgPVxuICAgICAgICBzdC5jeWNsZVRpbWUgPiBzaGlmdC50YWt0VGltZVRhcmdldFxuICAgICAgICAgID8gMHhlZjQ0NDRcbiAgICAgICAgICA6IGlzRmxvd1xuICAgICAgICAgID8gMHgxMGI5ODFcbiAgICAgICAgICA6IDB4MzhiZGY4O1xuICAgICAgdi5jeWNsZUJhckZpbGwuc2V0RmlsbFN0eWxlKGJhckNvbG9yLCAxKTtcbiAgICAgIHYuY3ljbGVUZXh0LnNldFRleHQoYCR7c3QuY3ljbGVUaW1lLnRvRml4ZWQoMSl9cyAoJHtzdC50YXNrc310KWApO1xuXG4gICAgICAvLyBXSVAgQnVmZmVyIGNvdW50IGJhZGdlXG4gICAgICB2LndpcEJhZGdlVGV4dC5zZXRUZXh0KGBXSVAgJHtzdC5idWZmZXJ9YCk7XG4gICAgICBjb25zdCB3aXBIb3QgPSBzdC5idWZmZXIgPj0gNTtcbiAgICAgIHYud2lwQmFkZ2VCZy5zZXRTdHJva2VTdHlsZSgxLjUsIHdpcEhvdCA/IDB4ZWY0NDQ0IDogc3QuYnVmZmVyID49IDMgPyAweGY1OWUwYiA6IDB4NjQ3NDhiLCAxKTtcbiAgICAgIHYud2lwQmFkZ2VUZXh0LnNldENvbG9yKHdpcEhvdCA/ICcjZjg3MTcxJyA6IHN0LmJ1ZmZlciA+PSAzID8gJyNmYmJmMjQnIDogJyNlMmU4ZjAnKTtcblxuICAgICAgLy8gS2FuYmFuIG1vZGUgdGFnXG4gICAgICBpZiAoc3QubW9kZSA9PT0gJ3B1bGwnKSB7XG4gICAgICAgIHYua2FuYmFuVGFnQmcuc2V0RmlsbFN0eWxlKDB4MGU3NDkwLCAwLjk1KTtcbiAgICAgICAgdi5rYW5iYW5UYWdCZy5zZXRTdHJva2VTdHlsZSgxLjUsIDB4MjJkM2VlLCAxKTtcbiAgICAgICAgdi5rYW5iYW5UYWdUZXh0LnNldFRleHQoJ1BVTEwnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHYua2FuYmFuVGFnQmcuc2V0RmlsbFN0eWxlKDB4NzgzNTBmLCAwLjkyKTtcbiAgICAgICAgdi5rYW5iYW5UYWdCZy5zZXRTdHJva2VTdHlsZSgxLjUsIDB4ZjU5ZTBiLCAxKTtcbiAgICAgICAgdi5rYW5iYW5UYWdUZXh0LnNldFRleHQoJ1BVU0gnKTtcbiAgICAgIH1cblxuICAgICAgLy8gTGl2ZSBjaXJjdWxhciBwcm9jZXNzaW5nIHJpbmcgb24gdGhlIG1hY2hpbmVcbiAgICAgIHYucHJvZ3Jlc3NBcmMuY2xlYXIoKTtcbiAgICAgIGlmIChzdC5wcm9jZXNzaW5nKSB7XG4gICAgICAgIGNvbnN0IGFyY0NvbG9yID0gc3QuYmxvY2tlZEJ5S2FuYmFuID8gMHgyMmQzZWUgOiBpc0Zsb3cgPyAweDM0ZDM5OSA6IDB4ZmJiZjI0O1xuICAgICAgICB2LnByb2dyZXNzQXJjLmxpbmVTdHlsZSg0LCBhcmNDb2xvciwgMC45NSk7XG4gICAgICAgIHYucHJvZ3Jlc3NBcmMuYmVnaW5QYXRoKCk7XG4gICAgICAgIHYucHJvZ3Jlc3NBcmMuYXJjKFxuICAgICAgICAgIDAsXG4gICAgICAgICAgMCxcbiAgICAgICAgICA0OCxcbiAgICAgICAgICAtTWF0aC5QSSAvIDIsXG4gICAgICAgICAgLU1hdGguUEkgLyAyICsgTWF0aC5QSSAqIDIgKiBQaGFzZXIuTWF0aC5DbGFtcChzdC5wcm9ncmVzcywgMCwgMSksXG4gICAgICAgICAgZmFsc2VcbiAgICAgICAgKTtcbiAgICAgICAgdi5wcm9ncmVzc0FyYy5zdHJva2VQYXRoKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUcmFuc2l0UGFydHMoKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlSWRzID0gbmV3IFNldDxudW1iZXI+KCk7XG5cbiAgICBmb3IgKGNvbnN0IHBhcnQgb2YgdGhpcy5zaW0udHJhbnNpdFBhcnRzKSB7XG4gICAgICBhY3RpdmVJZHMuYWRkKHBhcnQuaWQpO1xuICAgICAgbGV0IHNwcml0ZSA9IHRoaXMucGFydFNwcml0ZXMuZ2V0KHBhcnQuaWQpO1xuICAgICAgaWYgKCFzcHJpdGUpIHtcbiAgICAgICAgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgICAuaW1hZ2UoMCwgMCwgJ3BhcnRzX3NoZWV0JywgcGFydC5zdGFnZSlcbiAgICAgICAgICAuc2V0RGVwdGgoMTYpXG4gICAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgICAgICB0aGlzLnBhcnRTcHJpdGVzLnNldChwYXJ0LmlkLCBzcHJpdGUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc3ByaXRlLnNldEZyYW1lKHBhcnQuc3RhZ2UpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBzZWcgPSB0aGlzLmdldFNlZ21lbnRFbmRwb2ludHMocGFydC5mcm9tSW5kZXgsIHBhcnQudG9JbmRleCk7XG4gICAgICBjb25zdCB4ID0gUGhhc2VyLk1hdGguTGluZWFyKHNlZy54MSwgc2VnLngyLCBwYXJ0LnQpO1xuICAgICAgY29uc3QgeSA9IFBoYXNlci5NYXRoLkxpbmVhcihzZWcueTEsIHNlZy55MiwgcGFydC50KTtcbiAgICAgIGNvbnN0IHBhcnRTaXplID0gdGhpcy5pc1BvcnRyYWl0ID8gMjQgOiAzMDtcbiAgICAgIHNwcml0ZS5zZXRQb3NpdGlvbih4LCB5KS5zZXREaXNwbGF5U2l6ZShwYXJ0U2l6ZSwgcGFydFNpemUpO1xuXG4gICAgICBpZiAocGFydC5kZWZlY3RpdmUpIHtcbiAgICAgICAgc3ByaXRlLnNldFRpbnQoMHhmODcxNzEpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNpbS5tZXRyaWNzLmluRmxvd1N0YXRlKSB7XG4gICAgICAgIHNwcml0ZS5zZXRUaW50KDB4ZDFmYWU1KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNwcml0ZS5jbGVhclRpbnQoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDbGVhbiB1cCBjb21wbGV0ZWQgdHJhbnNpdCBwYXJ0c1xuICAgIGZvciAoY29uc3QgW2lkLCBzcHJpdGVdIG9mIHRoaXMucGFydFNwcml0ZXMuZW50cmllcygpKSB7XG4gICAgICBpZiAoIWFjdGl2ZUlkcy5oYXMoaWQpKSB7XG4gICAgICAgIHNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMucGFydFNwcml0ZXMuZGVsZXRlKGlkKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdXaXBTdGFja3MoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMud2lwU3RhY2tHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gVmlzaWJseSBzdGFjayBxdWV1ZWQgaGFsZi1idWlsdCBXSVAgcGFydHMgcmlnaHQgaW4gZnJvbnQgb2YgZWFjaCBzdGF0aW9uIVxuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgdGhpcy5zaW0uc3RhdGlvbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHN0ID0gdGhpcy5zaW0uc3RhdGlvbnNbaV07XG4gICAgICBpZiAoc3QuYnVmZmVyIDw9IDApIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBzZWcgPSB0aGlzLmdldFNlZ21lbnRFbmRwb2ludHMoaSAtIDEsIGkpO1xuICAgICAgY29uc3QgZHggPSBzZWcueDIgLSBzZWcueDE7XG4gICAgICBjb25zdCBkeSA9IHNlZy55MiAtIHNlZy55MTtcbiAgICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICAgIGlmIChsZW4gPCAxKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHV4ID0gZHggLyBsZW47XG4gICAgICBjb25zdCB1eSA9IGR5IC8gbGVuO1xuICAgICAgY29uc3QgbnggPSAtdXk7XG4gICAgICBjb25zdCBueSA9IHV4O1xuXG4gICAgICAvLyBBbmNob3IganVzdCB1cHN0cmVhbSBvZiBzdGF0aW9uIGlcbiAgICAgIGNvbnN0IGFuY2hvckRpc3QgPSBNYXRoLm1heCgyNCwgbGVuIC0gdGhpcy5zdGF0aW9uVmlzdWFsc1tpXS5zaXplICogMC42Mik7XG4gICAgICBjb25zdCBiYXNlWCA9IHNlZy54MSArIHV4ICogYW5jaG9yRGlzdDtcbiAgICAgIGNvbnN0IGJhc2VZID0gc2VnLnkxICsgdXkgKiBhbmNob3JEaXN0O1xuXG4gICAgICBjb25zdCBjb3VudCA9IE1hdGgubWluKDEwLCBzdC5idWZmZXIpO1xuICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCBjb3VudDsgaysrKSB7XG4gICAgICAgIGNvbnN0IGNvbCA9IGsgJSAyO1xuICAgICAgICBjb25zdCByb3cgPSBNYXRoLmZsb29yKGsgLyAyKTtcbiAgICAgICAgY29uc3Qgb2Zmc2V0QWxvbmcgPSAtcm93ICogMTA7XG4gICAgICAgIGNvbnN0IG9mZnNldFNpZGUgPSAoY29sID09PSAwID8gLTEgOiAxKSAqIDk7XG4gICAgICAgIGNvbnN0IHB4ID0gYmFzZVggKyB1eCAqIG9mZnNldEFsb25nICsgbnggKiBvZmZzZXRTaWRlO1xuICAgICAgICBjb25zdCBweSA9IGJhc2VZICsgdXkgKiBvZmZzZXRBbG9uZyArIG55ICogb2Zmc2V0U2lkZTtcblxuICAgICAgICBjb25zdCBpc092ZXJmbG93ID0gayA+PSA0O1xuICAgICAgICBnLmZpbGxTdHlsZShpc092ZXJmbG93ID8gMHhlZjQ0NDQgOiAweGY1OWUwYiwgMC45NSk7XG4gICAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KHB4IC0gNiwgcHkgLSA2LCAxMiwgMTIsIDMpO1xuICAgICAgICBnLmxpbmVTdHlsZSgxLjUsIDB4MGYxNzJhLCAxKTtcbiAgICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChweCAtIDYsIHB5IC0gNiwgMTIsIDEyLCAzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgdHlwZSB7IFNoaWZ0Q29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBTSElGVFM6IFNoaWZ0Q29uZmlnW10gPSBbXG4gIHtcbiAgICBpbmRleDogMCxcbiAgICBjb2RlOiAnU0hJRlQgMScsXG4gICAgbmFtZTogJ0JvdHRsZW5lY2sgQmFzaWNzJyxcbiAgICBzdWJ0aXRsZTogJ1Nwb3QgdGhlIHNsb3dlc3Qgc3RhdGlvbiwgcmVkaXN0cmlidXRlIHRhc2tzLCBhbmQgYWN0aXZhdGUgS2FuYmFuIFB1bGwuJyxcbiAgICB0YWt0VGltZVRhcmdldDogMy42LFxuICAgIG1heFdpcFRhcmdldDogNixcbiAgICBtYXhEZWZlY3RQY3RUYXJnZXQ6IDE1LFxuICAgIGZsb3dIb2xkU2Vjb25kczogMTAsXG4gICAga2FuYmFuVW5sb2NrZWQ6IHRydWUsXG4gICAgcXVhbGl0eVR1bmVVbmxvY2tlZDogZmFsc2UsXG4gICAgZ3VpZGVkVHV0b3JpYWw6IHRydWUsXG4gICAgaW50cm9Db25jZXB0OiAnYm90dGxlbmVjaycsXG4gICAgc3RhdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjdXR0aW5nJyxcbiAgICAgICAgbmFtZTogJ0N1dHRpbmcnLFxuICAgICAgICBzcHJpdGVLZXk6ICdzdGF0aW9uX2N1dHRpbmcnLFxuICAgICAgICBhY2NlbnRDb2xvcjogMHhmNTllMGIsXG4gICAgICAgIGluaXRpYWxUYXNrczogMixcbiAgICAgICAgYmFzZVRhc2tUaW1lOiAxLjAsXG4gICAgICAgIGluaXRpYWxNb2RlOiAncHVzaCcsXG4gICAgICAgIGthbmJhbkxpbWl0OiAyLFxuICAgICAgICBpbml0aWFsU3BlZWRCb29zdDogMCxcbiAgICAgICAgYmFzZURlZmVjdFJhdGU6IDAuMDEsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2RyaWxsaW5nJyxcbiAgICAgICAgbmFtZTogJ0RyaWxsaW5nJyxcbiAgICAgICAgc3ByaXRlS2V5OiAnc3RhdGlvbl9kcmlsbGluZycsXG4gICAgICAgIGFjY2VudENvbG9yOiAweDNiODJmNixcbiAgICAgICAgaW5pdGlhbFRhc2tzOiAyLFxuICAgICAgICBiYXNlVGFza1RpbWU6IDEuMCxcbiAgICAgICAgaW5pdGlhbE1vZGU6ICdwdXNoJyxcbiAgICAgICAga2FuYmFuTGltaXQ6IDIsXG4gICAgICAgIGluaXRpYWxTcGVlZEJvb3N0OiAwLFxuICAgICAgICBiYXNlRGVmZWN0UmF0ZTogMC4wMSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYXNzZW1ibHknLFxuICAgICAgICBuYW1lOiAnQXNzZW1ibHknLFxuICAgICAgICBzcHJpdGVLZXk6ICdzdGF0aW9uX2Fzc2VtYmx5JyxcbiAgICAgICAgYWNjZW50Q29sb3I6IDB4ZWFiMzA4LFxuICAgICAgICBpbml0aWFsVGFza3M6IDYsXG4gICAgICAgIGJhc2VUYXNrVGltZTogMS4wLFxuICAgICAgICBpbml0aWFsTW9kZTogJ3B1c2gnLFxuICAgICAgICBrYW5iYW5MaW1pdDogMixcbiAgICAgICAgaW5pdGlhbFNwZWVkQm9vc3Q6IDAsXG4gICAgICAgIGJhc2VEZWZlY3RSYXRlOiAwLjAyLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwYWNrYWdpbmcnLFxuICAgICAgICBuYW1lOiAnUGFja2FnaW5nJyxcbiAgICAgICAgc3ByaXRlS2V5OiAnc3RhdGlvbl9wYWNrYWdpbmcnLFxuICAgICAgICBhY2NlbnRDb2xvcjogMHgxMGI5ODEsXG4gICAgICAgIGluaXRpYWxUYXNrczogMixcbiAgICAgICAgYmFzZVRhc2tUaW1lOiAxLjAsXG4gICAgICAgIGluaXRpYWxNb2RlOiAncHVzaCcsXG4gICAgICAgIGthbmJhbkxpbWl0OiAyLFxuICAgICAgICBpbml0aWFsU3BlZWRCb29zdDogMCxcbiAgICAgICAgYmFzZURlZmVjdFJhdGU6IDAuMDEsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpbmRleDogMSxcbiAgICBjb2RlOiAnU0hJRlQgMicsXG4gICAgbmFtZTogJ0thbmJhbiBQdWxsIFN5c3RlbScsXG4gICAgc3VidGl0bGU6ICdGYXN0IHVwc3RyZWFtIG1hY2hpbmVzIGFyZSBmbG9vZGluZyBXSVAhIENhcCBidWZmZXJzIHdpdGggS2FuYmFuIGNhcmRzIGFuZCBiYWxhbmNlIGFsbCA1IHN0YXRpb25zLicsXG4gICAgdGFrdFRpbWVUYXJnZXQ6IDMuMixcbiAgICBtYXhXaXBUYXJnZXQ6IDUsXG4gICAgbWF4RGVmZWN0UGN0VGFyZ2V0OiAxMCxcbiAgICBmbG93SG9sZFNlY29uZHM6IDEyLFxuICAgIGthbmJhblVubG9ja2VkOiB0cnVlLFxuICAgIHF1YWxpdHlUdW5lVW5sb2NrZWQ6IGZhbHNlLFxuICAgIGd1aWRlZFR1dG9yaWFsOiBmYWxzZSxcbiAgICBpbnRyb0NvbmNlcHQ6ICdrYW5iYW5fcHVsbCcsXG4gICAgc3RhdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjdXR0aW5nJyxcbiAgICAgICAgbmFtZTogJ0N1dHRpbmcnLFxuICAgICAgICBzcHJpdGVLZXk6ICdzdGF0aW9uX2N1dHRpbmcnLFxuICAgICAgICBhY2NlbnRDb2xvcjogMHhmNTllMGIsXG4gICAgICAgIGluaXRpYWxUYXNrczogMixcbiAgICAgICAgYmFzZVRhc2tUaW1lOiAwLjksXG4gICAgICAgIGluaXRpYWxNb2RlOiAncHVzaCcsXG4gICAgICAgIGthbmJhbkxpbWl0OiAyLFxuICAgICAgICBpbml0aWFsU3BlZWRCb29zdDogMSxcbiAgICAgICAgYmFzZURlZmVjdFJhdGU6IDAuMDEsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2RyaWxsaW5nJyxcbiAgICAgICAgbmFtZTogJ0RyaWxsaW5nJyxcbiAgICAgICAgc3ByaXRlS2V5OiAnc3RhdGlvbl9kcmlsbGluZycsXG4gICAgICAgIGFjY2VudENvbG9yOiAweDNiODJmNixcbiAgICAgICAgaW5pdGlhbFRhc2tzOiA1LFxuICAgICAgICBiYXNlVGFza1RpbWU6IDAuOTUsXG4gICAgICAgIGluaXRpYWxNb2RlOiAncHVzaCcsXG4gICAgICAgIGthbmJhbkxpbWl0OiAyLFxuICAgICAgICBpbml0aWFsU3BlZWRCb29zdDogMCxcbiAgICAgICAgYmFzZURlZmVjdFJhdGU6IDAuMDIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Fzc2VtYmx5JyxcbiAgICAgICAgbmFtZTogJ0Fzc2VtYmx5JyxcbiAgICAgICAgc3ByaXRlS2V5OiAnc3RhdGlvbl9hc3NlbWJseScsXG4gICAgICAgIGFjY2VudENvbG9yOiAweGVhYjMwOCxcbiAgICAgICAgaW5pdGlhbFRhc2tzOiAyLFxuICAgICAgICBiYXNlVGFza1RpbWU6IDAuOTUsXG4gICAgICAgIGluaXRpYWxNb2RlOiAncHVzaCcsXG4gICAgICAgIGthbmJhbkxpbWl0OiAyLFxuICAgICAgICBpbml0aWFsU3BlZWRCb29zdDogMCxcbiAgICAgICAgYmFzZURlZmVjdFJhdGU6IDAuMDIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3FjJyxcbiAgICAgICAgbmFtZTogJ1F1YWxpdHkgQ2hlY2snLFxuICAgICAgICBzcHJpdGVLZXk6ICdzdGF0aW9uX3FjJyxcbiAgICAgICAgYWNjZW50Q29sb3I6IDB4MDZiNmQ0LFxuICAgICAgICBpbml0aWFsVGFza3M6IDUsXG4gICAgICAgIGJhc2VUYXNrVGltZTogMC45NSxcbiAgICAgICAgaW5pdGlhbE1vZGU6ICdwdXNoJyxcbiAgICAgICAga2FuYmFuTGltaXQ6IDIsXG4gICAgICAgIGluaXRpYWxTcGVlZEJvb3N0OiAwLFxuICAgICAgICBiYXNlRGVmZWN0UmF0ZTogMC4wMSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncGFja2FnaW5nJyxcbiAgICAgICAgbmFtZTogJ1BhY2thZ2luZycsXG4gICAgICAgIHNwcml0ZUtleTogJ3N0YXRpb25fcGFja2FnaW5nJyxcbiAgICAgICAgYWNjZW50Q29sb3I6IDB4MTBiOTgxLFxuICAgICAgICBpbml0aWFsVGFza3M6IDIsXG4gICAgICAgIGJhc2VUYXNrVGltZTogMC45LFxuICAgICAgICBpbml0aWFsTW9kZTogJ3B1c2gnLFxuICAgICAgICBrYW5iYW5MaW1pdDogMixcbiAgICAgICAgaW5pdGlhbFNwZWVkQm9vc3Q6IDAsXG4gICAgICAgIGJhc2VEZWZlY3RSYXRlOiAwLjAxLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaW5kZXg6IDIsXG4gICAgY29kZTogJ1NISUZUIDMnLFxuICAgIG5hbWU6ICdUYWt0IFRpbWUgJiBTaXggU2lnbWEnLFxuICAgIHN1YnRpdGxlOiAnSGlnaCBjdXN0b21lciBkZW1hbmQhIEhpdCAyLjhzIFRha3QgVGltZSwgYWN0aXZhdGUgUHVsbCwgYW5kIHR1bmUgc3RhdGlvbiBxdWFsaXR5IHRvIHNsYXNoIGRlZmVjdHMuJyxcbiAgICB0YWt0VGltZVRhcmdldDogMi44LFxuICAgIG1heFdpcFRhcmdldDogNSxcbiAgICBtYXhEZWZlY3RQY3RUYXJnZXQ6IDQsXG4gICAgZmxvd0hvbGRTZWNvbmRzOiAxNCxcbiAgICBrYW5iYW5VbmxvY2tlZDogdHJ1ZSxcbiAgICBxdWFsaXR5VHVuZVVubG9ja2VkOiB0cnVlLFxuICAgIGd1aWRlZFR1dG9yaWFsOiBmYWxzZSxcbiAgICBpbnRyb0NvbmNlcHQ6ICd0YWt0X3RpbWUnLFxuICAgIHN0YXRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY3V0dGluZycsXG4gICAgICAgIG5hbWU6ICdDdXR0aW5nJyxcbiAgICAgICAgc3ByaXRlS2V5OiAnc3RhdGlvbl9jdXR0aW5nJyxcbiAgICAgICAgYWNjZW50Q29sb3I6IDB4ZjU5ZTBiLFxuICAgICAgICBpbml0aWFsVGFza3M6IDIsXG4gICAgICAgIGJhc2VUYXNrVGltZTogMC44NSxcbiAgICAgICAgaW5pdGlhbE1vZGU6ICdwdXNoJyxcbiAgICAgICAga2FuYmFuTGltaXQ6IDIsXG4gICAgICAgIGluaXRpYWxTcGVlZEJvb3N0OiAxLFxuICAgICAgICBiYXNlRGVmZWN0UmF0ZTogMC4wNSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZHJpbGxpbmcnLFxuICAgICAgICBuYW1lOiAnRHJpbGxpbmcnLFxuICAgICAgICBzcHJpdGVLZXk6ICdzdGF0aW9uX2RyaWxsaW5nJyxcbiAgICAgICAgYWNjZW50Q29sb3I6IDB4M2I4MmY2LFxuICAgICAgICBpbml0aWFsVGFza3M6IDYsXG4gICAgICAgIGJhc2VUYXNrVGltZTogMC44NSxcbiAgICAgICAgaW5pdGlhbE1vZGU6ICdwdXNoJyxcbiAgICAgICAga2FuYmFuTGltaXQ6IDIsXG4gICAgICAgIGluaXRpYWxTcGVlZEJvb3N0OiAwLFxuICAgICAgICBiYXNlRGVmZWN0UmF0ZTogMC4wOCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYXNzZW1ibHknLFxuICAgICAgICBuYW1lOiAnQXNzZW1ibHknLFxuICAgICAgICBzcHJpdGVLZXk6ICdzdGF0aW9uX2Fzc2VtYmx5JyxcbiAgICAgICAgYWNjZW50Q29sb3I6IDB4ZWFiMzA4LFxuICAgICAgICBpbml0aWFsVGFza3M6IDQsXG4gICAgICAgIGJhc2VUYXNrVGltZTogMC44NSxcbiAgICAgICAgaW5pdGlhbE1vZGU6ICdwdXNoJyxcbiAgICAgICAga2FuYmFuTGltaXQ6IDIsXG4gICAgICAgIGluaXRpYWxTcGVlZEJvb3N0OiAwLFxuICAgICAgICBiYXNlRGVmZWN0UmF0ZTogMC4wOSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncWMnLFxuICAgICAgICBuYW1lOiAnUXVhbGl0eSBDaGVjaycsXG4gICAgICAgIHNwcml0ZUtleTogJ3N0YXRpb25fcWMnLFxuICAgICAgICBhY2NlbnRDb2xvcjogMHgwNmI2ZDQsXG4gICAgICAgIGluaXRpYWxUYXNrczogMixcbiAgICAgICAgYmFzZVRhc2tUaW1lOiAwLjg1LFxuICAgICAgICBpbml0aWFsTW9kZTogJ3B1c2gnLFxuICAgICAgICBrYW5iYW5MaW1pdDogMixcbiAgICAgICAgaW5pdGlhbFNwZWVkQm9vc3Q6IDAsXG4gICAgICAgIGJhc2VEZWZlY3RSYXRlOiAwLjA0LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwYWNrYWdpbmcnLFxuICAgICAgICBuYW1lOiAnUGFja2FnaW5nJyxcbiAgICAgICAgc3ByaXRlS2V5OiAnc3RhdGlvbl9wYWNrYWdpbmcnLFxuICAgICAgICBhY2NlbnRDb2xvcjogMHgxMGI5ODEsXG4gICAgICAgIGluaXRpYWxUYXNrczogMixcbiAgICAgICAgYmFzZVRhc2tUaW1lOiAwLjg1LFxuICAgICAgICBpbml0aWFsTW9kZTogJ3B1c2gnLFxuICAgICAgICBrYW5iYW5MaW1pdDogMixcbiAgICAgICAgaW5pdGlhbFNwZWVkQm9vc3Q6IDAsXG4gICAgICAgIGJhc2VEZWZlY3RSYXRlOiAwLjA1LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaW5kZXg6IDMsXG4gICAgY29kZTogJ0ZSRUUgUExBWScsXG4gICAgbmFtZTogJ01hc3RlciBFbmdpbmVlciBGbG9vcicsXG4gICAgc3VidGl0bGU6ICdFeHBlcmltZW50IGZyZWVseSB3aXRoIFB1c2ggdnMuIFB1bGwsIHRhc2sgYmFsYW5jaW5nLCBzcGVlZCBib29zdHMsIGFuZCBTaXggU2lnbWEgdHVuaW5nLicsXG4gICAgdGFrdFRpbWVUYXJnZXQ6IDIuNixcbiAgICBtYXhXaXBUYXJnZXQ6IDUsXG4gICAgbWF4RGVmZWN0UGN0VGFyZ2V0OiAzLFxuICAgIGZsb3dIb2xkU2Vjb25kczogOTk5OTk5LFxuICAgIGthbmJhblVubG9ja2VkOiB0cnVlLFxuICAgIHF1YWxpdHlUdW5lVW5sb2NrZWQ6IHRydWUsXG4gICAgZ3VpZGVkVHV0b3JpYWw6IGZhbHNlLFxuICAgIHN0YXRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY3V0dGluZycsXG4gICAgICAgIG5hbWU6ICdDdXR0aW5nJyxcbiAgICAgICAgc3ByaXRlS2V5OiAnc3RhdGlvbl9jdXR0aW5nJyxcbiAgICAgICAgYWNjZW50Q29sb3I6IDB4ZjU5ZTBiLFxuICAgICAgICBpbml0aWFsVGFza3M6IDMsXG4gICAgICAgIGJhc2VUYXNrVGltZTogMC44LFxuICAgICAgICBpbml0aWFsTW9kZTogJ3B1c2gnLFxuICAgICAgICBrYW5iYW5MaW1pdDogMixcbiAgICAgICAgaW5pdGlhbFNwZWVkQm9vc3Q6IDAsXG4gICAgICAgIGJhc2VEZWZlY3RSYXRlOiAwLjA0LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkcmlsbGluZycsXG4gICAgICAgIG5hbWU6ICdEcmlsbGluZycsXG4gICAgICAgIHNwcml0ZUtleTogJ3N0YXRpb25fZHJpbGxpbmcnLFxuICAgICAgICBhY2NlbnRDb2xvcjogMHgzYjgyZjYsXG4gICAgICAgIGluaXRpYWxUYXNrczogNSxcbiAgICAgICAgYmFzZVRhc2tUaW1lOiAwLjg1LFxuICAgICAgICBpbml0aWFsTW9kZTogJ3B1c2gnLFxuICAgICAgICBrYW5iYW5MaW1pdDogMixcbiAgICAgICAgaW5pdGlhbFNwZWVkQm9vc3Q6IDAsXG4gICAgICAgIGJhc2VEZWZlY3RSYXRlOiAwLjA2LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhc3NlbWJseScsXG4gICAgICAgIG5hbWU6ICdBc3NlbWJseScsXG4gICAgICAgIHNwcml0ZUtleTogJ3N0YXRpb25fYXNzZW1ibHknLFxuICAgICAgICBhY2NlbnRDb2xvcjogMHhlYWIzMDgsXG4gICAgICAgIGluaXRpYWxUYXNrczogNSxcbiAgICAgICAgYmFzZVRhc2tUaW1lOiAwLjg1LFxuICAgICAgICBpbml0aWFsTW9kZTogJ3B1c2gnLFxuICAgICAgICBrYW5iYW5MaW1pdDogMixcbiAgICAgICAgaW5pdGlhbFNwZWVkQm9vc3Q6IDAsXG4gICAgICAgIGJhc2VEZWZlY3RSYXRlOiAwLjA3LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdxYycsXG4gICAgICAgIG5hbWU6ICdRdWFsaXR5IENoZWNrJyxcbiAgICAgICAgc3ByaXRlS2V5OiAnc3RhdGlvbl9xYycsXG4gICAgICAgIGFjY2VudENvbG9yOiAweDA2YjZkNCxcbiAgICAgICAgaW5pdGlhbFRhc2tzOiAyLFxuICAgICAgICBiYXNlVGFza1RpbWU6IDAuOCxcbiAgICAgICAgaW5pdGlhbE1vZGU6ICdwdXNoJyxcbiAgICAgICAga2FuYmFuTGltaXQ6IDIsXG4gICAgICAgIGluaXRpYWxTcGVlZEJvb3N0OiAwLFxuICAgICAgICBiYXNlRGVmZWN0UmF0ZTogMC4wMyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncGFja2FnaW5nJyxcbiAgICAgICAgbmFtZTogJ1BhY2thZ2luZycsXG4gICAgICAgIHNwcml0ZUtleTogJ3N0YXRpb25fcGFja2FnaW5nJyxcbiAgICAgICAgYWNjZW50Q29sb3I6IDB4MTBiOTgxLFxuICAgICAgICBpbml0aWFsVGFza3M6IDIsXG4gICAgICAgIGJhc2VUYXNrVGltZTogMC44LFxuICAgICAgICBpbml0aWFsTW9kZTogJ3B1c2gnLFxuICAgICAgICBrYW5iYW5MaW1pdDogMixcbiAgICAgICAgaW5pdGlhbFNwZWVkQm9vc3Q6IDAsXG4gICAgICAgIGJhc2VEZWZlY3RSYXRlOiAwLjA0LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgU0hJRlRTIH0gZnJvbSAnLi9zaGlmdHMnO1xuaW1wb3J0IHR5cGUge1xuICBDb25jZXB0SWQsXG4gIFNoaWZ0Q29uZmlnLFxuICBTaW1NZXRyaWNzLFxuICBTdGF0aW9uU3RhdGUsXG4gIFRyYW5zaXRQYXJ0LFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTaW1FdmVudHMge1xuICBmbG93UmlwcGxlOiAoKSA9PiB2b2lkO1xuICBib3R0bGVuZWNrV2FybjogKHN0YXRpb25JbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICBwYXJ0U2hpcHBlZDogKGRlZmVjdGl2ZTogYm9vbGVhbikgPT4gdm9pZDtcbiAgc3RhdGlvbkphbTogKHN0YXRpb25JbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICBjb25jZXB0VHJpZ2dlcjogKGNvbmNlcHRJZDogQ29uY2VwdElkKSA9PiB2b2lkO1xuICBjb2FjaEhpbnQ6IChtZXNzYWdlOiBzdHJpbmcsIHRvbmU6ICdpbmZvJyB8ICd3YXJuaW5nJyB8ICdzdWNjZXNzJykgPT4gdm9pZDtcbiAgc2hpZnRDb21wbGV0ZTogKHNoaWZ0SW5kZXg6IG51bWJlciwgbWV0cmljczogU2ltTWV0cmljcykgPT4gdm9pZDtcbiAgc3RhdGVDaGFuZ2VkOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgRmFjdG9yeVNpbXVsYXRpb24gZXh0ZW5kcyBFdmVudEVtaXR0ZXI8U2ltRXZlbnRzPiB7XG4gIHB1YmxpYyBzaGlmdDogU2hpZnRDb25maWcgPSBTSElGVFNbMF07XG4gIHB1YmxpYyBzdGF0aW9uczogU3RhdGlvblN0YXRlW10gPSBbXTtcbiAgcHVibGljIHRyYW5zaXRQYXJ0czogVHJhbnNpdFBhcnRbXSA9IFtdO1xuICBwdWJsaWMgbWV0cmljczogU2ltTWV0cmljcztcblxuICBwdWJsaWMgc2VsZWN0ZWRTdGF0aW9uSW5kZXggPSAwO1xuICBwdWJsaWMgdHV0b3JpYWxTdGVwID0gMDtcbiAgcHVibGljIHBhdXNlZCA9IGZhbHNlO1xuICBwdWJsaWMgZWxhcHNlZFNlYyA9IDA7XG4gIHB1YmxpYyBmbG93SG9sZFRpbWVyID0gMDtcbiAgcHVibGljIHNoaWZ0Q29tcGxldGVkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBuZXh0UGFydElkID0gMTtcbiAgcHJpdmF0ZSByZWNlbnRTaGlwVGltZXN0YW1wczogbnVtYmVyW10gPSBbXTtcbiAgcHJpdmF0ZSByZWNlbnREZWZlY3RGbGFnczogYm9vbGVhbltdID0gW107XG4gIHByaXZhdGUgd2FzSW5GbG93U3RhdGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0V2FyblRpbWUgPSAtMTA7XG4gIHByaXZhdGUgd2lwQ29uY2VwdFRyaWdnZXJlZCA9IGZhbHNlO1xuICBwcml2YXRlIGRlZmVjdENvbmNlcHRUcmlnZ2VyZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBrYW5iYW5Vc2VkQ291bnQgPSAwO1xuICBwcml2YXRlIHRhc2tTaGlmdGVkQ291bnQgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKHNoaWZ0SW5kZXggPSAwKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLm1ldHJpY3MgPSB0aGlzLmNyZWF0ZUVtcHR5TWV0cmljcygpO1xuICAgIHRoaXMubG9hZFNoaWZ0KHNoaWZ0SW5kZXgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVFbXB0eU1ldHJpY3MoKTogU2ltTWV0cmljcyB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHRocm91Z2hwdXRQZXJNaW46IDEwLFxuICAgICAgdG90YWxXaXA6IDAsXG4gICAgICBsZWFkVGltZVNlYzogMTIsXG4gICAgICBkZWZlY3RSYXRlUGN0OiAwLFxuICAgICAgZGFpbHlQcm9maXQ6IDEyMDAsXG4gICAgICBib3R0bGVuZWNrSW5kZXg6IC0xLFxuICAgICAgbWF4Q3ljbGVUaW1lOiA2LFxuICAgICAgbWluQ3ljbGVUaW1lOiAyLFxuICAgICAgaW5GbG93U3RhdGU6IGZhbHNlLFxuICAgICAgZmxvd1Byb2dyZXNzOiAwLFxuICAgICAgcGFydHNTaGlwcGVkOiAwLFxuICAgICAgZGVmZWN0c1RvdGFsOiAwLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgbG9hZFNoaWZ0KHNoaWZ0SW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKFNISUZUUy5sZW5ndGggLSAxLCBzaGlmdEluZGV4KSk7XG4gICAgdGhpcy5zaGlmdCA9IFNISUZUU1tpZHhdO1xuICAgIHRoaXMuc3RhdGlvbnMgPSB0aGlzLnNoaWZ0LnN0YXRpb25zLm1hcCgoY2ZnKSA9PiB7XG4gICAgICBjb25zdCBzdDogU3RhdGlvblN0YXRlID0ge1xuICAgICAgICBpZDogY2ZnLmlkLFxuICAgICAgICBuYW1lOiBjZmcubmFtZSxcbiAgICAgICAgc3ByaXRlS2V5OiBjZmcuc3ByaXRlS2V5LFxuICAgICAgICBhY2NlbnRDb2xvcjogY2ZnLmFjY2VudENvbG9yLFxuICAgICAgICB0YXNrczogY2ZnLmluaXRpYWxUYXNrcyxcbiAgICAgICAgYmFzZVRhc2tUaW1lOiBjZmcuYmFzZVRhc2tUaW1lLFxuICAgICAgICBzcGVlZEJvb3N0OiBjZmcuaW5pdGlhbFNwZWVkQm9vc3QsXG4gICAgICAgIHF1YWxpdHlUdW5lZDogZmFsc2UsXG4gICAgICAgIG1vZGU6IGNmZy5pbml0aWFsTW9kZSxcbiAgICAgICAga2FuYmFuTGltaXQ6IGNmZy5rYW5iYW5MaW1pdCxcbiAgICAgICAgYnVmZmVyOiAwLFxuICAgICAgICBwcm9jZXNzaW5nOiBmYWxzZSxcbiAgICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICAgIGJsb2NrZWRCeUthbmJhbjogZmFsc2UsXG4gICAgICAgIGphbW1lZDogZmFsc2UsXG4gICAgICAgIGphbVRpbWVyOiAwLFxuICAgICAgICBiYXNlRGVmZWN0UmF0ZTogY2ZnLmJhc2VEZWZlY3RSYXRlLFxuICAgICAgICBkZWZlY3RzUHJvZHVjZWQ6IDAsXG4gICAgICAgIHBhcnRzQ29tcGxldGVkOiAwLFxuICAgICAgICBjeWNsZVRpbWU6IDEsXG4gICAgICB9O1xuICAgICAgc3QuY3ljbGVUaW1lID0gdGhpcy5jb21wdXRlQ3ljbGVUaW1lKHN0LCBmYWxzZSk7XG4gICAgICByZXR1cm4gc3Q7XG4gICAgfSk7XG5cbiAgICAvLyBTZWVkIGEgbGl0dGxlIGluaXRpYWwgV0lQIHNvIHRoZSBmYWN0b3J5IGZsb29yIGlzIHZpc2libHkgYWxpdmUgb24gZnJhbWUgMVxuICAgIGlmICh0aGlzLnN0YXRpb25zLmxlbmd0aCA+PSAzKSB7XG4gICAgICB0aGlzLnN0YXRpb25zWzFdLmJ1ZmZlciA9IDE7XG4gICAgICBjb25zdCBibklkeCA9IHRoaXMuZmluZFNsb3dlc3RJbmRleCgpO1xuICAgICAgaWYgKGJuSWR4ID4gMCkge1xuICAgICAgICB0aGlzLnN0YXRpb25zW2JuSWR4XS5idWZmZXIgPSAzO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMudHJhbnNpdFBhcnRzID0gW107XG4gICAgdGhpcy5lbGFwc2VkU2VjID0gMDtcbiAgICB0aGlzLmZsb3dIb2xkVGltZXIgPSAwO1xuICAgIHRoaXMuc2hpZnRDb21wbGV0ZWQgPSBmYWxzZTtcbiAgICB0aGlzLndhc0luRmxvd1N0YXRlID0gZmFsc2U7XG4gICAgdGhpcy5yZWNlbnRTaGlwVGltZXN0YW1wcyA9IFtdO1xuICAgIHRoaXMucmVjZW50RGVmZWN0RmxhZ3MgPSBbXTtcbiAgICB0aGlzLndpcENvbmNlcHRUcmlnZ2VyZWQgPSBmYWxzZTtcbiAgICB0aGlzLmRlZmVjdENvbmNlcHRUcmlnZ2VyZWQgPSBmYWxzZTtcbiAgICB0aGlzLmthbmJhblVzZWRDb3VudCA9IDA7XG4gICAgdGhpcy50YXNrU2hpZnRlZENvdW50ID0gMDtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IHRoaXMuc2hpZnQuZ3VpZGVkVHV0b3JpYWwgPyAwIDogOTk7XG4gICAgdGhpcy5zZWxlY3RlZFN0YXRpb25JbmRleCA9IDA7XG5cbiAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlQ3ljbGVUaW1lKHN0OiBTdGF0aW9uU3RhdGUsIGluRmxvdzogYm9vbGVhbik6IG51bWJlciB7XG4gICAgY29uc3Qgc3BlZWRNdWx0ID0gMSArIHN0LnNwZWVkQm9vc3QgKiAwLjI4O1xuICAgIGNvbnN0IGZsb3dCb251cyA9IGluRmxvdyA/IDEuMTggOiAxLjA7XG4gICAgcmV0dXJuIE1hdGgubWF4KDAuNywgKHN0LnRhc2tzICogc3QuYmFzZVRhc2tUaW1lKSAvIChzcGVlZE11bHQgKiBmbG93Qm9udXMpKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluZFNsb3dlc3RJbmRleCgpOiBudW1iZXIge1xuICAgIGxldCBtYXhJZHggPSAwO1xuICAgIGxldCBtYXhDdCA9IC0xO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5zdGF0aW9ucy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKHRoaXMuc3RhdGlvbnNbaV0uY3ljbGVUaW1lID4gbWF4Q3QpIHtcbiAgICAgICAgbWF4Q3QgPSB0aGlzLnN0YXRpb25zW2ldLmN5Y2xlVGltZTtcbiAgICAgICAgbWF4SWR4ID0gaTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG1heElkeDtcbiAgfVxuXG4gIHByaXZhdGUgY291bnRUcmFuc2l0VG8odGFyZ2V0SW5kZXg6IG51bWJlcik6IG51bWJlciB7XG4gICAgbGV0IGNvdW50ID0gMDtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy50cmFuc2l0UGFydHMpIHtcbiAgICAgIGlmIChwLnRvSW5kZXggPT09IHRhcmdldEluZGV4KSBjb3VudCsrO1xuICAgIH1cbiAgICByZXR1cm4gY291bnQ7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0U3RhdGlvbihpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKGluZGV4IDwgMCB8fCBpbmRleCA+PSB0aGlzLnN0YXRpb25zLmxlbmd0aCkgcmV0dXJuO1xuICAgIHRoaXMuc2VsZWN0ZWRTdGF0aW9uSW5kZXggPSBpbmRleDtcblxuICAgIC8vIFR1dG9yaWFsIFN0ZXAgMCAtPiAxOiBwbGF5ZXIgdGFwcGVkIHRoZSBwdWxzaW5nIGJvdHRsZW5lY2sgc3RhdGlvbiFcbiAgICBpZiAoXG4gICAgICB0aGlzLnNoaWZ0Lmd1aWRlZFR1dG9yaWFsICYmXG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCAmJlxuICAgICAgaW5kZXggPT09IHRoaXMubWV0cmljcy5ib3R0bGVuZWNrSW5kZXhcbiAgICApIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMTtcbiAgICAgIHRoaXMuZW1pdCgnY29uY2VwdFRyaWdnZXInLCAnd2lwJyk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBzaGlmdFRhc2soZnJvbUluZGV4OiBudW1iZXIsIGRpcmVjdGlvbjogLTEgfCAxKTogYm9vbGVhbiB7XG4gICAgY29uc3QgdG9JbmRleCA9IGZyb21JbmRleCArIGRpcmVjdGlvbjtcbiAgICBpZiAoZnJvbUluZGV4IDwgMCB8fCBmcm9tSW5kZXggPj0gdGhpcy5zdGF0aW9ucy5sZW5ndGgpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodG9JbmRleCA8IDAgfHwgdG9JbmRleCA+PSB0aGlzLnN0YXRpb25zLmxlbmd0aCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3Qgc3JjID0gdGhpcy5zdGF0aW9uc1tmcm9tSW5kZXhdO1xuICAgIGNvbnN0IGRzdCA9IHRoaXMuc3RhdGlvbnNbdG9JbmRleF07XG4gICAgaWYgKHNyYy50YXNrcyA8PSAxIHx8IGRzdC50YXNrcyA+PSA5KSByZXR1cm4gZmFsc2U7XG5cbiAgICBzcmMudGFza3MgLT0gMTtcbiAgICBkc3QudGFza3MgKz0gMTtcbiAgICB0aGlzLnRhc2tTaGlmdGVkQ291bnQrKztcbiAgICBzcmMuY3ljbGVUaW1lID0gdGhpcy5jb21wdXRlQ3ljbGVUaW1lKHNyYywgdGhpcy5tZXRyaWNzLmluRmxvd1N0YXRlKTtcbiAgICBkc3QuY3ljbGVUaW1lID0gdGhpcy5jb21wdXRlQ3ljbGVUaW1lKGRzdCwgdGhpcy5tZXRyaWNzLmluRmxvd1N0YXRlKTtcblxuICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuXG4gICAgLy8gQWR2YW5jZSB0dXRvcmlhbCBzdGVwIDEgLT4gMiBvbmNlIGxpbmUgaXMgcmVhc29uYWJseSBiYWxhbmNlZFxuICAgIGlmIChcbiAgICAgIHRoaXMuc2hpZnQuZ3VpZGVkVHV0b3JpYWwgJiZcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID09PSAxICYmXG4gICAgICB0aGlzLm1ldHJpY3MubWF4Q3ljbGVUaW1lIDw9IHRoaXMuc2hpZnQudGFrdFRpbWVUYXJnZXRcbiAgICApIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMjtcbiAgICAgIHRoaXMuZW1pdCgnY29uY2VwdFRyaWdnZXInLCAna2FuYmFuX3B1bGwnKTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZUthbmJhbihzdGF0aW9uSW5kZXg6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICghdGhpcy5zaGlmdC5rYW5iYW5VbmxvY2tlZCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHN0ID0gdGhpcy5zdGF0aW9uc1tzdGF0aW9uSW5kZXhdO1xuICAgIGlmICghc3QpIHJldHVybiBmYWxzZTtcblxuICAgIHN0Lm1vZGUgPSBzdC5tb2RlID09PSAncHVzaCcgPyAncHVsbCcgOiAncHVzaCc7XG4gICAgaWYgKHN0Lm1vZGUgPT09ICdwdWxsJykge1xuICAgICAgdGhpcy5rYW5iYW5Vc2VkQ291bnQrKztcbiAgICAgIC8vIENhcCBleGlzdGluZyBleGNlc3MgYnVmZmVyIGdlbnRseSBieSByZWxlYXNpbmcgcHJlc3N1cmU/IE5vLCBsZXQgZG93bnN0cmVhbSBkcmFpbiBuYXR1cmFsbHkhXG4gICAgICAvLyBJZiB0dXRvcmlhbCBpcyBhdCBzdGVwIDIsIGFkdmFuY2UgdG8gc3RlcCAzIG9uY2UgcGxheWVyIGVuYWJsZXMgUHVsbFxuICAgICAgaWYgKHRoaXMuc2hpZnQuZ3VpZGVkVHV0b3JpYWwgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDIpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAzO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgc2V0QWxsS2FuYmFuKG1vZGU6ICdwdXNoJyB8ICdwdWxsJyk6IGJvb2xlYW4ge1xuICAgIGlmICghdGhpcy5zaGlmdC5rYW5iYW5VbmxvY2tlZCkgcmV0dXJuIGZhbHNlO1xuICAgIGZvciAoY29uc3Qgc3Qgb2YgdGhpcy5zdGF0aW9ucykge1xuICAgICAgc3QubW9kZSA9IG1vZGU7XG4gICAgfVxuICAgIGlmIChtb2RlID09PSAncHVsbCcpIHtcbiAgICAgIHRoaXMua2FuYmFuVXNlZENvdW50ICs9IHRoaXMuc3RhdGlvbnMubGVuZ3RoO1xuICAgICAgaWYgKHRoaXMuc2hpZnQuZ3VpZGVkVHV0b3JpYWwgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDIpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAzO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGJvb3N0U3RhdGlvblNwZWVkKHN0YXRpb25JbmRleDogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgY29uc3Qgc3QgPSB0aGlzLnN0YXRpb25zW3N0YXRpb25JbmRleF07XG4gICAgaWYgKCFzdCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHByZXZCb3R0bGVuZWNrID0gdGhpcy5tZXRyaWNzLmJvdHRsZW5lY2tJbmRleDtcbiAgICBzdC5zcGVlZEJvb3N0ID0gKHN0LnNwZWVkQm9vc3QgKyAxKSAlIDM7IC8vIGN5Y2xlcyAwIC0+IDEgLT4gMiAtPiAwXG4gICAgc3QuY3ljbGVUaW1lID0gdGhpcy5jb21wdXRlQ3ljbGVUaW1lKHN0LCB0aGlzLm1ldHJpY3MuaW5GbG93U3RhdGUpO1xuXG4gICAgLy8gRWR1Y2F0aW9uYWwgdHJhcCBjaGVjazogc3BlZWRpbmcgdXAgYSBub24tYm90dGxlbmVjayBzdGF0aW9uIVxuICAgIGlmIChcbiAgICAgIHN0LnNwZWVkQm9vc3QgPiAwICYmXG4gICAgICBwcmV2Qm90dGxlbmVjayAhPT0gLTEgJiZcbiAgICAgIHN0YXRpb25JbmRleCAhPT0gcHJldkJvdHRsZW5lY2sgJiZcbiAgICAgIHN0YXRpb25JbmRleCA8IHByZXZCb3R0bGVuZWNrXG4gICAgKSB7XG4gICAgICB0aGlzLmVtaXQoJ2NvbmNlcHRUcmlnZ2VyJywgJ25vbl9ib3R0bGVuZWNrX3RyYXAnKTtcbiAgICAgIHRoaXMuZW1pdChcbiAgICAgICAgJ2NvYWNoSGludCcsXG4gICAgICAgIGBTcGVlZGluZyB1cCAke3N0Lm5hbWV9IChub3QgdGhlIGJvdHRsZW5lY2spIHB1c2hlcyBleHRyYSBXSVAgaW50byAke3RoaXMuc3RhdGlvbnNbcHJldkJvdHRsZW5lY2tdLm5hbWV9IWAsXG4gICAgICAgICd3YXJuaW5nJ1xuICAgICAgKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHR1bmVRdWFsaXR5KHN0YXRpb25JbmRleDogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgY29uc3Qgc3QgPSB0aGlzLnN0YXRpb25zW3N0YXRpb25JbmRleF07XG4gICAgaWYgKCFzdCkgcmV0dXJuIGZhbHNlO1xuICAgIHN0LmphbW1lZCA9IGZhbHNlO1xuICAgIHN0LmphbVRpbWVyID0gMDtcbiAgICBpZiAodGhpcy5zaGlmdC5xdWFsaXR5VHVuZVVubG9ja2VkICYmICFzdC5xdWFsaXR5VHVuZWQpIHtcbiAgICAgIHN0LnF1YWxpdHlUdW5lZCA9IHRydWU7XG4gICAgICB0aGlzLmVtaXQoXG4gICAgICAgICdjb2FjaEhpbnQnLFxuICAgICAgICBgJHtzdC5uYW1lfSBTaXggU2lnbWEgc2Vuc29ycyB0dW5lZFx1MjAxNGRlZmVjdCByYXRlIHNsYXNoZWQhYCxcbiAgICAgICAgJ3N1Y2Nlc3MnXG4gICAgICApO1xuICAgIH1cbiAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCB8fCBkdCA8PSAwKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMSk7XG4gICAgdGhpcy5lbGFwc2VkU2VjICs9IGNsYW1wZWREdDtcblxuICAgIGNvbnN0IGluRmxvdyA9IHRoaXMubWV0cmljcy5pbkZsb3dTdGF0ZTtcbiAgICBjb25zdCBjb252ZXlvclNwZWVkID0gaW5GbG93ID8gMS41NSA6IDEuMDU7XG5cbiAgICAvLyAxLiBBZHZhbmNlIHBhcnRzIG1vdmluZyBhbG9uZyBjb252ZXlvcnNcbiAgICBmb3IgKGxldCBpID0gdGhpcy50cmFuc2l0UGFydHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHBhcnQgPSB0aGlzLnRyYW5zaXRQYXJ0c1tpXTtcbiAgICAgIHBhcnQudCArPSBjbGFtcGVkRHQgKiBjb252ZXlvclNwZWVkO1xuICAgICAgaWYgKHBhcnQudCA+PSAxKSB7XG4gICAgICAgIHRoaXMudHJhbnNpdFBhcnRzLnNwbGljZShpLCAxKTtcbiAgICAgICAgaWYgKHBhcnQudG9JbmRleCA+PSB0aGlzLnN0YXRpb25zLmxlbmd0aCkge1xuICAgICAgICAgIC8vIFNoaXBwZWQgdG8gZmluaXNoZWQgZ29vZHMgZG9jayFcbiAgICAgICAgICB0aGlzLm1ldHJpY3MucGFydHNTaGlwcGVkKys7XG4gICAgICAgICAgaWYgKHBhcnQuZGVmZWN0aXZlKSB0aGlzLm1ldHJpY3MuZGVmZWN0c1RvdGFsKys7XG4gICAgICAgICAgdGhpcy5yZWNlbnRTaGlwVGltZXN0YW1wcy5wdXNoKHRoaXMuZWxhcHNlZFNlYyk7XG4gICAgICAgICAgdGhpcy5yZWNlbnREZWZlY3RGbGFncy5wdXNoKHBhcnQuZGVmZWN0aXZlKTtcbiAgICAgICAgICBpZiAodGhpcy5yZWNlbnREZWZlY3RGbGFncy5sZW5ndGggPiAyNCkge1xuICAgICAgICAgICAgdGhpcy5yZWNlbnREZWZlY3RGbGFncy5zaGlmdCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLmVtaXQoJ3BhcnRTaGlwcGVkJywgcGFydC5kZWZlY3RpdmUpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnN0IGRlc3QgPSB0aGlzLnN0YXRpb25zW3BhcnQudG9JbmRleF07XG4gICAgICAgICAgZGVzdC5idWZmZXIgPSBNYXRoLm1pbigxMiwgZGVzdC5idWZmZXIgKyAxKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFBydW5lIG9sZCB0aW1lc3RhbXBzICg+IDMwcyB3aW5kb3cpXG4gICAgd2hpbGUgKFxuICAgICAgdGhpcy5yZWNlbnRTaGlwVGltZXN0YW1wcy5sZW5ndGggPiAwICYmXG4gICAgICB0aGlzLmVsYXBzZWRTZWMgLSB0aGlzLnJlY2VudFNoaXBUaW1lc3RhbXBzWzBdID4gMzBcbiAgICApIHtcbiAgICAgIHRoaXMucmVjZW50U2hpcFRpbWVzdGFtcHMuc2hpZnQoKTtcbiAgICB9XG5cbiAgICAvLyAyLiBVcGRhdGUgZWFjaCBzdGF0aW9uXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnN0YXRpb25zLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBzdCA9IHRoaXMuc3RhdGlvbnNbaV07XG4gICAgICBzdC5jeWNsZVRpbWUgPSB0aGlzLmNvbXB1dGVDeWNsZVRpbWUoc3QsIGluRmxvdyk7XG5cbiAgICAgIGlmIChzdC5qYW1tZWQpIHtcbiAgICAgICAgc3QuamFtVGltZXIgLT0gY2xhbXBlZER0O1xuICAgICAgICBpZiAoc3QuamFtVGltZXIgPD0gMCkge1xuICAgICAgICAgIHN0LmphbW1lZCA9IGZhbHNlO1xuICAgICAgICAgIHN0LmphbVRpbWVyID0gMDtcbiAgICAgICAgfVxuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2hlY2sgZG93bnN0cmVhbSBLYW5iYW4gcHVsbCBzaWduYWxcbiAgICAgIGNvbnN0IG5leHQgPSBpICsgMSA8IHRoaXMuc3RhdGlvbnMubGVuZ3RoID8gdGhpcy5zdGF0aW9uc1tpICsgMV0gOiBudWxsO1xuICAgICAgY29uc3QgZG93bnN0cmVhbVB1bGxCbG9ja2VkID1cbiAgICAgICAgbmV4dCAhPT0gbnVsbCAmJlxuICAgICAgICBuZXh0Lm1vZGUgPT09ICdwdWxsJyAmJlxuICAgICAgICBuZXh0LmJ1ZmZlciArIHRoaXMuY291bnRUcmFuc2l0VG8oaSArIDEpID49IG5leHQua2FuYmFuTGltaXQ7XG5cbiAgICAgIC8vIEFsc28gaWYgc3RhdGlvbiAwIGlzIHNldCB0byBwdWxsIGFuZCBpdHMgb3duIG5leHQgc3RhdGlvbiBpcyBmdWxsLCBwYXVzZSBpbnRha2VcbiAgICAgIGNvbnN0IGludGFrZVB1bGxCbG9ja2VkID1cbiAgICAgICAgaSA9PT0gMCAmJlxuICAgICAgICBzdC5tb2RlID09PSAncHVsbCcgJiZcbiAgICAgICAgbmV4dCAhPT0gbnVsbCAmJlxuICAgICAgICBuZXh0LmJ1ZmZlciArIHRoaXMuY291bnRUcmFuc2l0VG8oMSkgPj0gc3Qua2FuYmFuTGltaXQ7XG5cbiAgICAgIHN0LmJsb2NrZWRCeUthbmJhbiA9IGRvd25zdHJlYW1QdWxsQmxvY2tlZCB8fCBpbnRha2VQdWxsQmxvY2tlZDtcblxuICAgICAgaWYgKCFzdC5wcm9jZXNzaW5nKSB7XG4gICAgICAgIGNvbnN0IGhhc0lucHV0ID0gaSA9PT0gMCA/IHRydWUgOiBzdC5idWZmZXIgPiAwO1xuICAgICAgICBpZiAoaGFzSW5wdXQgJiYgIXN0LmJsb2NrZWRCeUthbmJhbikge1xuICAgICAgICAgIGlmIChpID4gMCkgc3QuYnVmZmVyIC09IDE7XG4gICAgICAgICAgc3QucHJvY2Vzc2luZyA9IHRydWU7XG4gICAgICAgICAgc3QucHJvZ3Jlc3MgPSAwO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzdC5wcm9ncmVzcyArPSBjbGFtcGVkRHQgLyBzdC5jeWNsZVRpbWU7XG4gICAgICAgIGlmIChzdC5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgICAgLy8gSWYgZG93bnN0cmVhbSBpcyBwdWxsLWJsb2NrZWQgcmlnaHQgd2hlbiBmaW5pc2hpbmcsIHdhaXQgYXQgMTAwJSB1bnRpbCBzcGFjZSBvcGVuc1xuICAgICAgICAgIGlmIChzdC5ibG9ja2VkQnlLYW5iYW4pIHtcbiAgICAgICAgICAgIHN0LnByb2dyZXNzID0gMTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgc3QucHJvY2Vzc2luZyA9IGZhbHNlO1xuICAgICAgICAgICAgc3QucHJvZ3Jlc3MgPSAwO1xuICAgICAgICAgICAgc3QucGFydHNDb21wbGV0ZWQrKztcblxuICAgICAgICAgICAgLy8gRGVmZWN0ICYgamFtIHJpc2sgaW5jcmVhc2VzIHdoZW4gaW5wdXQgYnVmZmVyIG92ZXJmbG93cyAoPj0gNSlcbiAgICAgICAgICAgIGNvbnN0IG92ZXJsb2FkID0gTWF0aC5tYXgoMCwgc3QuYnVmZmVyIC0gNCk7XG4gICAgICAgICAgICBjb25zdCB0dW5lZEZhY3RvciA9IHN0LnF1YWxpdHlUdW5lZCA/IDAuMTUgOiAxLjA7XG4gICAgICAgICAgICBjb25zdCBkZWZlY3RDaGFuY2UgPSBNYXRoLm1pbihcbiAgICAgICAgICAgICAgMC40NSxcbiAgICAgICAgICAgICAgc3QuYmFzZURlZmVjdFJhdGUgKiB0dW5lZEZhY3RvciArIG92ZXJsb2FkICogMC4wNDVcbiAgICAgICAgICAgICk7XG4gICAgICAgICAgICBjb25zdCBpc0RlZmVjdGl2ZSA9IE1hdGgucmFuZG9tKCkgPCBkZWZlY3RDaGFuY2U7XG4gICAgICAgICAgICBpZiAoaXNEZWZlY3RpdmUpIHtcbiAgICAgICAgICAgICAgc3QuZGVmZWN0c1Byb2R1Y2VkKys7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIE92ZXJsb2FkIGphbSByaXNrXG4gICAgICAgICAgICBpZiAob3ZlcmxvYWQgPj0gMiAmJiBNYXRoLnJhbmRvbSgpIDwgMC4wOCAqIG92ZXJsb2FkKSB7XG4gICAgICAgICAgICAgIHN0LmphbW1lZCA9IHRydWU7XG4gICAgICAgICAgICAgIHN0LmphbVRpbWVyID0gMi40O1xuICAgICAgICAgICAgICB0aGlzLmVtaXQoJ3N0YXRpb25KYW0nLCBpKTtcbiAgICAgICAgICAgICAgaWYgKCF0aGlzLmRlZmVjdENvbmNlcHRUcmlnZ2VyZWQgJiYgdGhpcy5zaGlmdC5pbmRleCA+PSAxKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5kZWZlY3RDb25jZXB0VHJpZ2dlcmVkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICB0aGlzLmVtaXQoJ2NvbmNlcHRUcmlnZ2VyJywgJ2xlYWRfdGltZV9kZWZlY3RzJyk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gRGV0ZXJtaW5lIHZpc3VhbCBzdGFnZSBvZiBwYXJ0XG4gICAgICAgICAgICBjb25zdCBzdGFnZTogMCB8IDEgfCAyID1cbiAgICAgICAgICAgICAgaSA+PSB0aGlzLnN0YXRpb25zLmxlbmd0aCAtIDEgPyAyIDogaSA+PSAxID8gMSA6IDA7XG5cbiAgICAgICAgICAgIHRoaXMudHJhbnNpdFBhcnRzLnB1c2goe1xuICAgICAgICAgICAgICBpZDogdGhpcy5uZXh0UGFydElkKyssXG4gICAgICAgICAgICAgIGZyb21JbmRleDogaSxcbiAgICAgICAgICAgICAgdG9JbmRleDogaSArIDEsXG4gICAgICAgICAgICAgIHQ6IDAsXG4gICAgICAgICAgICAgIHN0YWdlLFxuICAgICAgICAgICAgICBkZWZlY3RpdmU6IGlzRGVmZWN0aXZlLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gUmVjb21wdXRlIEtQSXMgJiBGbG93IFN0YXRlXG4gICAgdGhpcy5yZWNvbXB1dGVNZXRyaWNzKCk7XG5cbiAgICAvLyBUcmlnZ2VyIFdJUCBjb25jZXB0IGlmIFdJUCBnZXRzIGhpZ2ggYW5kIHBsYXllciBoYXNuJ3Qgc2VlbiBpdFxuICAgIGlmIChcbiAgICAgICF0aGlzLndpcENvbmNlcHRUcmlnZ2VyZWQgJiZcbiAgICAgIHRoaXMubWV0cmljcy50b3RhbFdpcCA+PSA3ICYmXG4gICAgICAhdGhpcy5zaGlmdC5ndWlkZWRUdXRvcmlhbFxuICAgICkge1xuICAgICAgdGhpcy53aXBDb25jZXB0VHJpZ2dlcmVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuZW1pdCgnY29uY2VwdFRyaWdnZXInLCAnd2lwJyk7XG4gICAgfVxuXG4gICAgLy8gVHJpZ2dlciBwZXJpb2RpYyBzb2Z0IGJvdHRsZW5lY2sgd2FybmluZyBjaGltZSBpZiBzZXZlcmUgb3ZlcmxvYWRcbiAgICBpZiAoXG4gICAgICB0aGlzLm1ldHJpY3MuYm90dGxlbmVja0luZGV4ICE9PSAtMSAmJlxuICAgICAgdGhpcy5zdGF0aW9uc1t0aGlzLm1ldHJpY3MuYm90dGxlbmVja0luZGV4XS5idWZmZXIgPj0gNiAmJlxuICAgICAgdGhpcy5lbGFwc2VkU2VjIC0gdGhpcy5sYXN0V2FyblRpbWUgPiAxMlxuICAgICkge1xuICAgICAgdGhpcy5sYXN0V2FyblRpbWUgPSB0aGlzLmVsYXBzZWRTZWM7XG4gICAgICB0aGlzLmVtaXQoJ2JvdHRsZW5lY2tXYXJuJywgdGhpcy5tZXRyaWNzLmJvdHRsZW5lY2tJbmRleCk7XG4gICAgfVxuXG4gICAgLy8gRmxvdyBTdGF0ZSBlbnRyeSByaXBwbGUgJiBzaGlmdCBwcm9ncmVzc1xuICAgIGlmICh0aGlzLm1ldHJpY3MuaW5GbG93U3RhdGUpIHtcbiAgICAgIGlmICghdGhpcy53YXNJbkZsb3dTdGF0ZSkge1xuICAgICAgICB0aGlzLndhc0luRmxvd1N0YXRlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5lbWl0KCdmbG93UmlwcGxlJyk7XG4gICAgICB9XG4gICAgICBpZiAoIXRoaXMuc2hpZnRDb21wbGV0ZWQgJiYgdGhpcy5zaGlmdC5mbG93SG9sZFNlY29uZHMgPCA5OTk5KSB7XG4gICAgICAgIHRoaXMuZmxvd0hvbGRUaW1lciArPSBjbGFtcGVkRHQ7XG4gICAgICAgIHRoaXMubWV0cmljcy5mbG93UHJvZ3Jlc3MgPSBNYXRoLm1pbihcbiAgICAgICAgICAxLFxuICAgICAgICAgIHRoaXMuZmxvd0hvbGRUaW1lciAvIHRoaXMuc2hpZnQuZmxvd0hvbGRTZWNvbmRzXG4gICAgICAgICk7XG4gICAgICAgIGlmICh0aGlzLmZsb3dIb2xkVGltZXIgPj0gdGhpcy5zaGlmdC5mbG93SG9sZFNlY29uZHMpIHtcbiAgICAgICAgICB0aGlzLnNoaWZ0Q29tcGxldGVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmVtaXQoJ3NoaWZ0Q29tcGxldGUnLCB0aGlzLnNoaWZ0LmluZGV4LCB7IC4uLnRoaXMubWV0cmljcyB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLndhc0luRmxvd1N0YXRlID0gZmFsc2U7XG4gICAgICB0aGlzLmZsb3dIb2xkVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmZsb3dIb2xkVGltZXIgLSBjbGFtcGVkRHQgKiAwLjM1KTtcbiAgICAgIHRoaXMubWV0cmljcy5mbG93UHJvZ3Jlc3MgPVxuICAgICAgICB0aGlzLnNoaWZ0LmZsb3dIb2xkU2Vjb25kcyA8IDk5OTlcbiAgICAgICAgICA/IE1hdGgubWluKDEsIHRoaXMuZmxvd0hvbGRUaW1lciAvIHRoaXMuc2hpZnQuZmxvd0hvbGRTZWNvbmRzKVxuICAgICAgICAgIDogMDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVjb21wdXRlTWV0cmljcygpOiB2b2lkIHtcbiAgICBsZXQgbWF4Q3QgPSAwO1xuICAgIGxldCBtaW5DdCA9IEluZmluaXR5O1xuICAgIGxldCBzbG93ZXN0SWR4ID0gMDtcbiAgICBsZXQgc3VtQnVmZmVycyA9IDA7XG4gICAgbGV0IHN1bUN5Y2xlID0gMDtcbiAgICBsZXQgcHVsbFN0YXRpb25zID0gMDtcbiAgICBsZXQgZWZmZWN0aXZlQmFzZURlZmVjdFN1bSA9IDA7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc3RhdGlvbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHN0ID0gdGhpcy5zdGF0aW9uc1tpXTtcbiAgICAgIGlmIChzdC5jeWNsZVRpbWUgPiBtYXhDdCkge1xuICAgICAgICBtYXhDdCA9IHN0LmN5Y2xlVGltZTtcbiAgICAgICAgc2xvd2VzdElkeCA9IGk7XG4gICAgICB9XG4gICAgICBpZiAoc3QuY3ljbGVUaW1lIDwgbWluQ3QpIHtcbiAgICAgICAgbWluQ3QgPSBzdC5jeWNsZVRpbWU7XG4gICAgICB9XG4gICAgICBzdW1CdWZmZXJzICs9IHN0LmJ1ZmZlcjtcbiAgICAgIHN1bUN5Y2xlICs9IHN0LmN5Y2xlVGltZTtcbiAgICAgIGlmIChzdC5tb2RlID09PSAncHVsbCcpIHB1bGxTdGF0aW9ucysrO1xuICAgICAgY29uc3Qgb3ZlcmxvYWQgPSBNYXRoLm1heCgwLCBzdC5idWZmZXIgLSA0KTtcbiAgICAgIGNvbnN0IHR1bmVkRmFjdG9yID0gc3QucXVhbGl0eVR1bmVkID8gMC4xNSA6IDEuMDtcbiAgICAgIGVmZmVjdGl2ZUJhc2VEZWZlY3RTdW0gKz0gc3QuYmFzZURlZmVjdFJhdGUgKiB0dW5lZEZhY3RvciArIG92ZXJsb2FkICogMC4wMztcbiAgICB9XG5cbiAgICBjb25zdCB0b3RhbFdpcCA9IHN1bUJ1ZmZlcnMgKyB0aGlzLnRyYW5zaXRQYXJ0cy5sZW5ndGg7XG4gICAgY29uc3QgaXNJbWJhbGFuY2VkID1cbiAgICAgIG1heEN0ID4gdGhpcy5zaGlmdC50YWt0VGltZVRhcmdldCB8fCBtYXhDdCA+IG1pbkN0ICogMS4yNTtcbiAgICBjb25zdCBib3R0bGVuZWNrSW5kZXggPSBpc0ltYmFsYW5jZWQgPyBzbG93ZXN0SWR4IDogLTE7XG5cbiAgICAvLyBFZmZlY3RpdmUgdGhyb3VnaHB1dCAocGFydHMvbWluKSBnb3Zlcm5lZCBieSBib3R0bGVuZWNrIChUaGVvcnkgb2YgQ29uc3RyYWludHMhKVxuICAgIGNvbnN0IGphbW1lZENvdW50ID0gdGhpcy5zdGF0aW9ucy5maWx0ZXIoKHMpID0+IHMuamFtbWVkKS5sZW5ndGg7XG4gICAgY29uc3QgdGhlb3JldGljYWxUcG0gPSAoNjAgLyBNYXRoLm1heCgwLjcsIG1heEN0KSkgKiAoMSAtIGphbW1lZENvdW50ICogMC4yMik7XG4gICAgY29uc3Qgd2luZG93U2VjID0gTWF0aC5taW4oMzAsIE1hdGgubWF4KDYsIHRoaXMuZWxhcHNlZFNlYykpO1xuICAgIGNvbnN0IG9ic2VydmVkVHBtID1cbiAgICAgIHRoaXMucmVjZW50U2hpcFRpbWVzdGFtcHMubGVuZ3RoID49IDNcbiAgICAgICAgPyAodGhpcy5yZWNlbnRTaGlwVGltZXN0YW1wcy5sZW5ndGggLyB3aW5kb3dTZWMpICogNjBcbiAgICAgICAgOiB0aGVvcmV0aWNhbFRwbTtcbiAgICBjb25zdCB0aHJvdWdocHV0UGVyTWluID0gTWF0aC5yb3VuZCgodGhlb3JldGljYWxUcG0gKiAwLjcgKyBvYnNlcnZlZFRwbSAqIDAuMykgKiAxMCkgLyAxMDtcblxuICAgIC8vIERlZmVjdCByYXRlICUgKGJsZW5kcyBjdXJyZW50IGZsb29yIHJpc2sgd2l0aCBvYnNlcnZlZCByZWNlbnQgZGVmZWN0cylcbiAgICBjb25zdCBsaXZlUmlza1BjdCA9IE1hdGgubWluKDQwLCAoZWZmZWN0aXZlQmFzZURlZmVjdFN1bSAvIHRoaXMuc3RhdGlvbnMubGVuZ3RoKSAqIDEwMCAqIDEuNik7XG4gICAgY29uc3Qgb2JzZXJ2ZWREZWZQY3QgPVxuICAgICAgdGhpcy5yZWNlbnREZWZlY3RGbGFncy5sZW5ndGggPj0gNFxuICAgICAgICA/ICh0aGlzLnJlY2VudERlZmVjdEZsYWdzLmZpbHRlcihCb29sZWFuKS5sZW5ndGggLyB0aGlzLnJlY2VudERlZmVjdEZsYWdzLmxlbmd0aCkgKiAxMDBcbiAgICAgICAgOiBsaXZlUmlza1BjdDtcbiAgICBjb25zdCBkZWZlY3RSYXRlUGN0ID0gTWF0aC5yb3VuZCgobGl2ZVJpc2tQY3QgKiAwLjY1ICsgb2JzZXJ2ZWREZWZQY3QgKiAwLjM1KSAqIDEwKSAvIDEwO1xuXG4gICAgLy8gTGl0dGxlJ3MgTGF3OiBMZWFkIFRpbWUgPSBQcm9jZXNzIFRpbWUgKyBXYWl0IFRpbWUgKFdJUCAvIFRocm91Z2hwdXQpXG4gICAgY29uc3QgcGFydHNQZXJTZWMgPSBNYXRoLm1heCgwLjA4LCB0aHJvdWdocHV0UGVyTWluIC8gNjApO1xuICAgIGNvbnN0IGxlYWRUaW1lU2VjID0gTWF0aC5yb3VuZCgoc3VtQ3ljbGUgKyB0b3RhbFdpcCAvIHBhcnRzUGVyU2VjKSAqIDEwKSAvIDEwO1xuXG4gICAgLy8gRmxvdyBTdGF0ZSBjb25kaXRpb25cbiAgICBjb25zdCBtZWV0c1Rha3QgPSBtYXhDdCA8PSB0aGlzLnNoaWZ0LnRha3RUaW1lVGFyZ2V0ICsgMC4wNTtcbiAgICBjb25zdCBtZWV0c1dpcCA9IHRvdGFsV2lwIDw9IHRoaXMuc2hpZnQubWF4V2lwVGFyZ2V0O1xuICAgIGNvbnN0IG1lZXRzRGVmZWN0cyA9IGRlZmVjdFJhdGVQY3QgPD0gdGhpcy5zaGlmdC5tYXhEZWZlY3RQY3RUYXJnZXQ7XG4gICAgY29uc3QgbWVldHNQdWxsID0gIXRoaXMuc2hpZnQuZ3VpZGVkVHV0b3JpYWwgfHwgcHVsbFN0YXRpb25zID49IDE7XG4gICAgY29uc3QgaW5GbG93U3RhdGUgPSBtZWV0c1Rha3QgJiYgbWVldHNXaXAgJiYgbWVldHNEZWZlY3RzICYmIG1lZXRzUHVsbDtcblxuICAgIC8vIERhaWx5IFByb2ZpdCAoJC9kYXkgb3ZlciA4aCBzaGlmdClcbiAgICBjb25zdCBnb29kVW5pdHNQZXJEYXkgPSB0aHJvdWdocHV0UGVyTWluICogNjAgKiA4ICogKDEgLSBkZWZlY3RSYXRlUGN0IC8gMTAwKTtcbiAgICBjb25zdCBkZWZlY3RVbml0c1BlckRheSA9IHRocm91Z2hwdXRQZXJNaW4gKiA2MCAqIDggKiAoZGVmZWN0UmF0ZVBjdCAvIDEwMCk7XG4gICAgY29uc3QgcmV2ZW51ZSA9IGdvb2RVbml0c1BlckRheSAqIDEuNDtcbiAgICBjb25zdCBzY3JhcENvc3QgPSBkZWZlY3RVbml0c1BlckRheSAqIDQuNTtcbiAgICBjb25zdCB3aXBIb2xkaW5nQ29zdCA9IE1hdGgubWF4KDAsIHRvdGFsV2lwIC0gMykgKiAxODA7XG4gICAgY29uc3QgZmxvd0JvbnVzID0gaW5GbG93U3RhdGUgPyAxNDAwIDogMDtcbiAgICBjb25zdCBkYWlseVByb2ZpdCA9IE1hdGgubWF4KFxuICAgICAgMCxcbiAgICAgIE1hdGgucm91bmQocmV2ZW51ZSAtIHNjcmFwQ29zdCAtIHdpcEhvbGRpbmdDb3N0ICsgZmxvd0JvbnVzKVxuICAgICk7XG5cbiAgICB0aGlzLm1ldHJpY3MgPSB7XG4gICAgICAuLi50aGlzLm1ldHJpY3MsXG4gICAgICB0aHJvdWdocHV0UGVyTWluLFxuICAgICAgdG90YWxXaXAsXG4gICAgICBsZWFkVGltZVNlYyxcbiAgICAgIGRlZmVjdFJhdGVQY3QsXG4gICAgICBkYWlseVByb2ZpdCxcbiAgICAgIGJvdHRsZW5lY2tJbmRleCxcbiAgICAgIG1heEN5Y2xlVGltZTogTWF0aC5yb3VuZChtYXhDdCAqIDEwKSAvIDEwLFxuICAgICAgbWluQ3ljbGVUaW1lOiBNYXRoLnJvdW5kKG1pbkN0ICogMTApIC8gMTAsXG4gICAgICBpbkZsb3dTdGF0ZSxcbiAgICAgIGZsb3dQcm9ncmVzczogdGhpcy5tZXRyaWNzLmZsb3dQcm9ncmVzcyxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0RGVmaW5pdGlvbiwgQ29uY2VwdElkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPENvbmNlcHRJZCwgQ29uY2VwdERlZmluaXRpb24+ID0ge1xuICBib3R0bGVuZWNrOiB7XG4gICAgaWQ6ICdib3R0bGVuZWNrJyxcbiAgICBleWVicm93OiAnVGhlb3J5IG9mIENvbnN0cmFpbnRzJyxcbiAgICB0ZXJtOiAnV2hhdCBpcyBhIEJvdHRsZW5lY2s/JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBib3R0bGVuZWNrIGlzIHRoZSBzaW5nbGUgc2xvd2VzdCBzdGF0aW9uIG9uIHlvdXIgZmFjdG9yeSBmbG9vci4gSnVzdCBsaWtlIHRoZSBuYXJyb3cgbmVjayBvZiBhIGJvdHRsZSBsaW1pdHMgaG93IGZhc3Qgd2F0ZXIgcG91cnMgb3V0LCB0aGUgc2xvd2VzdCBtYWNoaW5lIHNldHMgdGhlIHRvcCBzcGVlZCBvZiB0aGUgZW50aXJlIGZhY3RvcnkuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ1JlYWwtV29ybGQgTGluazogSW4gYSBzY2hvb2wgY2FmZXRlcmlhIGxpbmUsIGlmIHRoZSBjYXNoaWVyIHRha2VzIDMwIHNlY29uZHMgcGVyIHN0dWRlbnQgd2hpbGUgZm9vZCBzZXJ2ZXJzIHRha2UgNSBzZWNvbmRzLCBtYWtpbmcgdGhlIGZvb2Qgc2VydmVycyBmYXN0ZXIgd2lsbCBub3Qgc3BlZWQgdXAgbHVuY2hcdTIwMTRvbmx5IGhlbHBpbmcgdGhlIGNhc2hpZXIgZG9lcyEnLFxuICB9LFxuICB3aXA6IHtcbiAgICBpZDogJ3dpcCcsXG4gICAgZXllYnJvdzogJ0xlYW4gTWFudWZhY3R1cmluZycsXG4gICAgdGVybTogJ1dvcmstaW4tUHJvY2VzcyAoV0lQKSBJbnZlbnRvcnknLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdXSVAgaXMgYWxsIHRoZSBoYWxmLWJ1aWx0IHBhcnRzIHNpdHRpbmcgaW4gcGlsZXMgYmV0d2VlbiBtYWNoaW5lcy4gSGlnaCBXSVAgY2xvZ3MgdGhlIGZsb29yLCBoaWRlcyBxdWFsaXR5IGRlZmVjdHMsIGFuZCBtYWtlcyBldmVyeSBjdXN0b21lciBvcmRlciB3YWl0IG11Y2ggbG9uZ2VyIHRvIGZpbmlzaC4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnUmVhbC1Xb3JsZCBMaW5rOiBUaGluayBvZiBoYWxmLWZpbmlzaGVkIGhvbWV3b3JrIGFzc2lnbm1lbnRzIHN0YWNrZWQgb24gYSBkZXNrLiBGaW5pc2hpbmcgb25lIGFzc2lnbm1lbnQgY2xlYW5seSBiZWF0cyBoYXZpbmcgMTIgaGFsZi1kb25lIHBhZ2VzIHBpbGluZyB1cCEnLFxuICB9LFxuICBub25fYm90dGxlbmVja190cmFwOiB7XG4gICAgaWQ6ICdub25fYm90dGxlbmVja190cmFwJyxcbiAgICBleWVicm93OiAnVGhlb3J5IG9mIENvbnN0cmFpbnRzIEFsZXJ0JyxcbiAgICB0ZXJtOiAnV2h5IFNwZWVkaW5nIFVwIEZhc3QgTWFjaGluZXMgQmFja2ZpcmVzJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnU3BlZWRpbmcgdXAgYSBzdGF0aW9uIHRoYXQgaXMgTk9UIHRoZSBib3R0bGVuZWNrIGNhbm5vdCBpbmNyZWFzZSB0b3RhbCBmYWN0b3J5IG91dHB1dC4gSW5zdGVhZCwgaXQgcHVzaGVzIGV4dHJhIGhhbGYtYnVpbHQgcGFydHMgaW50byB0aGUgYm90dGxlbmVjaywgY3JlYXRpbmcgaHVnZSBXSVAgcGlsZXVwcywgamFtcywgYW5kIHdhc3RlZCBtb25leSEnLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnUmVhbC1Xb3JsZCBMaW5rOiBBbHdheXMgZm9jdXMgaW1wcm92ZW1lbnRzIG9uIHRoZSBwdWxzaW5nIHJlZCBCb3R0bGVuZWNrIGZpcnN0XHUyMDE0c2hpZnQgdGFza3MgYXdheSBmcm9tIGl0IHRvIGZhc3RlciBuZWlnaGJvcnMgaW5zdGVhZCBvZiBydXNoaW5nIG5vbi1ib3R0bGVuZWNrcy4nLFxuICB9LFxuICBrYW5iYW5fcHVsbDoge1xuICAgIGlkOiAna2FuYmFuX3B1bGwnLFxuICAgIGV5ZWJyb3c6ICdMZWFuIFB1bGwgU3lzdGVtcycsXG4gICAgdGVybTogJ1B1c2ggdnMuIFB1bGwgKEthbmJhbiBDYXJkcyknLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdJbiBhIFBVU0ggc3lzdGVtLCBtYWNoaW5lcyBrZWVwIG1ha2luZyBwYXJ0cyBub25zdG9wIGV2ZW4gd2hlbiB0aGUgbmV4dCBzdGF0aW9uIGlzIGphbW1lZC4gSW4gYSBQVUxMIHN5c3RlbSwgYSBLYW5iYW4gc2lnbmFsIGNhcmQgdGVsbHMgdGhlIHVwc3RyZWFtIG1hY2hpbmUgdG8gcGF1c2UgdW50aWwgdGhlIG5leHQgc3RhdGlvbiBoYXMgc3BhY2UuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ1JlYWwtV29ybGQgTGluazogR3JvY2VyeSBzdG9yZXMgdXNlIEthbmJhbiEgU3RhZmYgb25seSByZXN0b2NrIGEgc2hlbGYgd2hlbiBjdXN0b21lcnMgcHVsbCBpdGVtcyBvZmYgaXQgYW5kIGxlYXZlIGFuIGVtcHR5IHNwb3RcdTIwMTRrZWVwaW5nIHN0b2NrIGZyZXNoIGFuZCB1bmNsdXR0ZXJlZC4nLFxuICB9LFxuICB0YWt0X3RpbWU6IHtcbiAgICBpZDogJ3Rha3RfdGltZScsXG4gICAgZXllYnJvdzogJ1Byb2R1Y3Rpb24gUGFjaW5nJyxcbiAgICB0ZXJtOiAnVGFrdCBUaW1lIChUaGUgRmFjdG9yeSBIZWFydGJlYXQpJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnVGFrdCBUaW1lIGlzIHRoZSB0YXJnZXQgcGFjZSBuZWVkZWQgdG8gbWVldCBjdXN0b21lciBvcmRlcnMgb24gdGltZS4gSWYgZXZlcnkgc3RhdGlvbiBydW5zIGF0IG9yIGZhc3RlciB0aGFuIHRoZSBUYWt0IFRpbWUsIHBhcnRzIGdsaWRlIHNtb290aGx5IHdpdGhvdXQgcGlsaW5nIHVwIG9yIGZhbGxpbmcgYmVoaW5kLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdSZWFsLVdvcmxkIExpbms6IExpa2UgYSBtZXRyb25vbWUgaW4gYSBzY2hvb2wgYmFuZFx1MjAxNGV2ZXJ5IG11c2ljaWFuIHBsYXlzIHRvIHRoZSBzYW1lIHN0ZWFkeSBiZWF0IHNvIHRoZSB3aG9sZSBzb25nIHN0YXlzIGluIHN5bmMuJyxcbiAgfSxcbiAgbGVhZF90aW1lX2RlZmVjdHM6IHtcbiAgICBpZDogJ2xlYWRfdGltZV9kZWZlY3RzJyxcbiAgICBleWVicm93OiAnU2l4IFNpZ21hICYgUXVhbGl0eScsXG4gICAgdGVybTogJ0xlYWQgVGltZSAmIERlZmVjdCBQcmV2ZW50aW9uJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnTGVhZCBUaW1lIGlzIGhvdyBsb25nIG9uZSBwYXJ0IHRha2VzIGZyb20gc3RhcnQgdG8gZmluaXNoLiBXaGVuIGJ1ZmZlcnMgb3ZlcmZsb3csIHBhcnRzIGdldCBidW1wZWQgYW5kIGphbW1lZCwgY2F1c2luZyBkZWZlY3RzLiBUdW5pbmcgc3RhdGlvbiBxdWFsaXR5IGFuZCBjYXBwaW5nIFdJUCBzbGFzaGVzIGJvdGggTGVhZCBUaW1lIGFuZCBkZWZlY3RzIScsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdSZWFsLVdvcmxkIExpbms6IFF1YWxpdHkgZW5naW5lZXJzIHVzZSBTaXggU2lnbWEgY2hlY2tzIHJpZ2h0IGF0IHRoZSBzb3VyY2Ugc28gZmxhd2VkIHBhcnRzIGFyZSBwcmV2ZW50ZWQgZWFybHkgaW5zdGVhZCBvZiBzY3JhcHBlZCBhdCB0aGUgZW5kLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVF9PUkRFUjogQ29uY2VwdElkW10gPSBbXG4gICdib3R0bGVuZWNrJyxcbiAgJ3dpcCcsXG4gICdub25fYm90dGxlbmVja190cmFwJyxcbiAgJ2thbmJhbl9wdWxsJyxcbiAgJ3Rha3RfdGltZScsXG4gICdsZWFkX3RpbWVfZGVmZWN0cycsXG5dO1xuXG5leHBvcnQgaW50ZXJmYWNlIFR1dG9yaWFsU3RlcEluZm8ge1xuICBzdGVwOiBudW1iZXI7XG4gIGJhZGdlOiBzdHJpbmc7XG4gIHRleHQ6IHN0cmluZztcbiAgdG9uZTogJ2luZm8nIHwgJ3dhcm5pbmcnIHwgJ3N1Y2Nlc3MnO1xuICBoaWdobGlnaHRBY3Rpb24/OiAnc2hpZnQnIHwgJ2thbmJhbicgfCAnbm9uZSc7XG59XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwSW5mb1tdID0gW1xuICB7XG4gICAgc3RlcDogMCxcbiAgICBiYWRnZTogJ1NURVAgMSAvIDQnLFxuICAgIHRleHQ6ICdTcG90IHRoZSBCb3R0bGVuZWNrISBUYXAgdGhlIHB1bHNpbmcgcmVkIEFTU0VNQkxZIHN0YXRpb25cdTIwMTRpdCBpcyB0aGUgc2xvd2VzdCBtYWNoaW5lIG9uIHRoZSBmbG9vci4nLFxuICAgIHRvbmU6ICd3YXJuaW5nJyxcbiAgICBoaWdobGlnaHRBY3Rpb246ICdub25lJyxcbiAgfSxcbiAge1xuICAgIHN0ZXA6IDEsXG4gICAgYmFkZ2U6ICdTVEVQIDIgLyA0JyxcbiAgICB0ZXh0OiAnTm90aWNlIGhvdyBwYXJ0cyBwaWxlIHVwIGJlZm9yZSBBc3NlbWJseSEgVXNlIFwiU2hpZnQgVGFzayBcdTIxOTBcIiBvciBcIlNoaWZ0IFRhc2sgXHUyMTkyXCIgdG8gc2hhcmUgaXRzIHdvcmtsb2FkIHdpdGggZmFzdGVyIG5laWdoYm9ycy4nLFxuICAgIHRvbmU6ICdpbmZvJyxcbiAgICBoaWdobGlnaHRBY3Rpb246ICdzaGlmdCcsXG4gIH0sXG4gIHtcbiAgICBzdGVwOiAyLFxuICAgIGJhZGdlOiAnU1RFUCAzIC8gNCcsXG4gICAgdGV4dDogJ0dyZWF0IGJhbGFuY2UhIE5vdyBzd2l0Y2ggc3RhdGlvbnMgZnJvbSBQVVNIIHRvIFBVTEwgKEthbmJhbikgc28gdXBzdHJlYW0gbWFjaGluZXMgd2FpdCB3aGVuIGJ1ZmZlcnMgZmlsbCB1cC4nLFxuICAgIHRvbmU6ICdpbmZvJyxcbiAgICBoaWdobGlnaHRBY3Rpb246ICdrYW5iYW4nLFxuICB9LFxuICB7XG4gICAgc3RlcDogMyxcbiAgICBiYWRnZTogJ1NURVAgNCAvIDQnLFxuICAgIHRleHQ6ICdBd2Vzb21lISBIb2xkIHRoZSBncmVlbiBGTE9XIFNUQVRFIHVudGlsIHRoZSBzaGlmdCBwcm9ncmVzcyBiYXIgZmlsbHMgdG8gMTAwJSEnLFxuICAgIHRvbmU6ICdzdWNjZXNzJyxcbiAgICBoaWdobGlnaHRBY3Rpb246ICdub25lJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgQ09OQ0VQVFMsIENPTkNFUFRfT1JERVIsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi9jb25jZXB0cyc7XG5pbXBvcnQgeyBTSElGVFMgfSBmcm9tICcuL3NoaWZ0cyc7XG5pbXBvcnQgdHlwZSB7IEZhY3RvcnlTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgQ29uY2VwdElkLCBTY3JlZW5Nb2RlLCBTaW1NZXRyaWNzIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlBY3Rpb25zIHtcbiAgb25TdGFydEdhbWU6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0U2hpZnQ6IChzaGlmdEluZGV4OiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uU2hpZnRUYXNrOiAoc3RhdGlvbkluZGV4OiBudW1iZXIsIGRpcjogLTEgfCAxKSA9PiB2b2lkO1xuICBvblRvZ2dsZUthbmJhbjogKHN0YXRpb25JbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICBvblNldEFsbEthbmJhbjogKG1vZGU6ICdwdXNoJyB8ICdwdWxsJykgPT4gdm9pZDtcbiAgb25Cb29zdFNwZWVkOiAoc3RhdGlvbkluZGV4OiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uVHVuZVF1YWxpdHk6IChzdGF0aW9uSW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvbkRpc21pc3NDb25jZXB0OiAoKSA9PiB2b2lkO1xuICBvbk5leHRTaGlmdDogKCkgPT4gdm9pZDtcbiAgb25SZXBsYXlTaGlmdDogKCkgPT4gdm9pZDtcbiAgb25PcGVuR2xvc3Nhcnk6ICgpID0+IHZvaWQ7XG4gIG9uQ2xvc2VHbG9zc2FyeTogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEZhY3RvcnlVSSB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYWN0aW9uczogVUlBY3Rpb25zO1xuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgYWN0aXZlQ29uY2VwdDogQ29uY2VwdElkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgbXV0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBoaWdoZXN0U2hpZnRVbmxvY2tlZCA9IDA7XG4gIHByaXZhdGUgdGVtcENvYWNoSGludDogeyB0ZXh0OiBzdHJpbmc7IHRvbmU6ICdpbmZvJyB8ICd3YXJuaW5nJyB8ICdzdWNjZXNzJzsgdW50aWw6IG51bWJlciB9IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdENvbXBsZXRlTWV0cmljczogU2ltTWV0cmljcyB8IG51bGwgPSBudWxsO1xuXG4gIC8vIFBlcnNpc3RlbnQgSFVEIERPTSBlbGVtZW50c1xuICBwcml2YXRlIGh1ZFRvcEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWlkQmFubmVyc0VsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQm90dG9tRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbExheWVyRWwhOiBIVE1MRWxlbWVudDtcblxuICAvLyBEeW5hbWljIHRleHQgcmVmcyBmb3IgZmFzdCAxMEh6IHVwZGF0ZXMgd2l0aG91dCByZWNyZWF0aW5nIERPTSBidXR0b25zXG4gIHByaXZhdGUgc2hpZnRUYWdFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNoaWZ0TmFtZUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUga3BpVGhyb3VnaHB1dEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUga3BpV2lwRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBrcGlMZWFkVGltZUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUga3BpRGVmZWN0c0VsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUga3BpUHJvZml0RWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuRWwhOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGZsb3dHb2FsQmFyRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmbG93R29hbExhYmVsRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmbG93R29hbEZpbGxFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvYWNoQmFubmVyRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb2FjaEJhZGdlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb2FjaFRleHRFbCE6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZG9ja0VsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZG9ja1RpdGxlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkb2NrQmFkZ2VzRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkb2NrU3RhdHNFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blNoaWZ0TGVmdCE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blNoaWZ0UmlnaHQhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5LYW5iYW4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QdWxsQWxsITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3BlZWQhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5RdWFsaXR5ITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBsYXN0U2ltOiBGYWN0b3J5U2ltdWxhdGlvbiB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKHJvb3Q6IEhUTUxFbGVtZW50LCBhY3Rpb25zOiBVSUFjdGlvbnMpIHtcbiAgICB0aGlzLnJvb3QgPSByb290O1xuICAgIHRoaXMuYWN0aW9ucyA9IGFjdGlvbnM7XG4gICAgdGhpcy5idWlsZFNoZWxsKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2hlbGwoKTogdm9pZCB7XG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9ICcnO1xuXG4gICAgLy8gMS4gVE9QIEhVRCBCQVJcbiAgICB0aGlzLmh1ZFRvcEVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgdGhpcy5odWRUb3BFbC5jbGFzc05hbWUgPSAnaHVkLXRvcCc7XG4gICAgdGhpcy5odWRUb3BFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLWxlZnQtZ3JvdXAgcG9pbnRlci1hdXRvXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzaGlmdC1waWxsXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJzaGlmdC10YWdcIiBkYXRhLXJlZj1cInNoaWZ0VGFnXCI+U0hJRlQgMTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInNoaWZ0LW5hbWVcIiBkYXRhLXJlZj1cInNoaWZ0TmFtZVwiPkJvdHRsZW5lY2sgQmFzaWNzPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImtwaS1zdHJpcFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJrcGktaXRlbVwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJrcGktbGFiZWxcIj5UaHJvdWdocHV0PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJrcGktdmFsXCIgZGF0YS1yZWY9XCJrcGlUaHJvdWdocHV0XCI+MTAvbTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwia3BpLWl0ZW1cIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwia3BpLWxhYmVsXCI+V0lQPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJrcGktdmFsXCIgZGF0YS1yZWY9XCJrcGlXaXBcIj4wPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJrcGktaXRlbVwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJrcGktbGFiZWxcIj5MZWFkIFRpbWU8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImtwaS12YWxcIiBkYXRhLXJlZj1cImtwaUxlYWRcIj4xMnM8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImtwaS1pdGVtXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImtwaS1sYWJlbFwiPkRlZmVjdHM8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImtwaS12YWxcIiBkYXRhLXJlZj1cImtwaURlZmVjdHNcIj4wJTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwia3BpLWl0ZW1cIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwia3BpLWxhYmVsXCI+RGFpbHkgUHJvZml0PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJrcGktdmFsIGdvb2RcIiBkYXRhLXJlZj1cImtwaVByb2ZpdFwiPiQxLDIwMDwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJodWQtYWN0aW9ucyBwb2ludGVyLWF1dG9cIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImljb24tYnRuXCIgdHlwZT1cImJ1dHRvblwiIGRhdGEtcmVmPVwiZ2xvc3NhcnlCdG5cIiB0aXRsZT1cIkxlYW4gR2xvc3NhcnlcIj4/IFRlcm1zPC9idXR0b24+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJpY29uLWJ0blwiIHR5cGU9XCJidXR0b25cIiBkYXRhLXJlZj1cIm11dGVCdG5cIiB0aXRsZT1cIlRvZ2dsZSBTb3VuZFwiPlNGWCBPTjwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIC8vIDIuIE1JRCBCQU5ORVJTIChGbG93IEdvYWwgKyBDb2FjaCBXYWxrdGhyb3VnaClcbiAgICB0aGlzLm1pZEJhbm5lcnNFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMubWlkQmFubmVyc0VsLmNsYXNzTmFtZSA9ICdtaWQtYmFubmVycyc7XG4gICAgdGhpcy5taWRCYW5uZXJzRWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImZsb3ctZ29hbC1iYXJcIiBkYXRhLXJlZj1cImZsb3dHb2FsQmFyXCI+XG4gICAgICAgIDxzcGFuIGRhdGEtcmVmPVwiZmxvd0dvYWxMYWJlbFwiPlRha3QgR29hbDogXHUyMjY0My42cyB8IFdJUCBcdTIyNjQ2PC9zcGFuPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ29hbC10cmFja1wiPjxkaXYgY2xhc3M9XCJnb2FsLWZpbGxcIiBkYXRhLXJlZj1cImZsb3dHb2FsRmlsbFwiPjwvZGl2PjwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY29hY2gtYmFubmVyXCIgZGF0YS1yZWY9XCJjb2FjaEJhbm5lclwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImNvYWNoLWJhZGdlXCIgZGF0YS1yZWY9XCJjb2FjaEJhZGdlXCI+U1RFUCAxIC8gNDwvc3Bhbj5cbiAgICAgICAgPHNwYW4gZGF0YS1yZWY9XCJjb2FjaFRleHRcIj5UYXAgdGhlIHB1bHNpbmcgcmVkIGJvdHRsZW5lY2sgc3RhdGlvbiB0byBpbnNwZWN0IGl0Ljwvc3Bhbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBjb25zdCB0b3BXcmFwcGVyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgdG9wV3JhcHBlci5zdHlsZS53aWR0aCA9ICcxMDAlJztcbiAgICB0b3BXcmFwcGVyLmFwcGVuZENoaWxkKHRoaXMuaHVkVG9wRWwpO1xuICAgIHRvcFdyYXBwZXIuYXBwZW5kQ2hpbGQodGhpcy5taWRCYW5uZXJzRWwpO1xuXG4gICAgLy8gMy4gQk9UVE9NIFNUQVRJT04gQ09OVFJPTCBET0NLXG4gICAgdGhpcy5odWRCb3R0b21FbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMuaHVkQm90dG9tRWwuY2xhc3NOYW1lID0gJ2h1ZC1ib3R0b20nO1xuICAgIHRoaXMuaHVkQm90dG9tRWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInN0YXRpb24tZG9jayBwb2ludGVyLWF1dG9cIiBkYXRhLXJlZj1cImRvY2tcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXRpb24taW5mb1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0aW9uLXRpdGxlLXJvd1wiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0aW9uLXRpdGxlXCIgZGF0YS1yZWY9XCJkb2NrVGl0bGVcIj5DdXR0aW5nPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gZGF0YS1yZWY9XCJkb2NrQmFkZ2VzXCI+PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0aW9uLXN0YXRzXCIgZGF0YS1yZWY9XCJkb2NrU3RhdHNcIj5DeWNsZTogMi4wcyB8IFRhc2tzOiAyIHwgV0lQOiAwPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZG9jay1jb250cm9sc1wiPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjdHJsLWJ0biBwcmltYXJ5XCIgdHlwZT1cImJ1dHRvblwiIGRhdGEtcmVmPVwiYnRuU2hpZnRMZWZ0XCI+XHUyMTkwIFNoaWZ0IFRhc2s8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY3RybC1idG4gcHJpbWFyeVwiIHR5cGU9XCJidXR0b25cIiBkYXRhLXJlZj1cImJ0blNoaWZ0UmlnaHRcIj5TaGlmdCBUYXNrIFx1MjE5MjwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjdHJsLWJ0blwiIHR5cGU9XCJidXR0b25cIiBkYXRhLXJlZj1cImJ0bkthbmJhblwiPkthbmJhbjogUFVTSDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjdHJsLWJ0blwiIHR5cGU9XCJidXR0b25cIiBkYXRhLXJlZj1cImJ0blB1bGxBbGxcIj5QdWxsIEFsbDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjdHJsLWJ0biBhbWJlclwiIHR5cGU9XCJidXR0b25cIiBkYXRhLXJlZj1cImJ0blNwZWVkXCI+U3BlZWQgKzwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjdHJsLWJ0blwiIHR5cGU9XCJidXR0b25cIiBkYXRhLXJlZj1cImJ0blF1YWxpdHlcIj5UdW5lIFF1YWxpdHk8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgLy8gNC4gTU9EQUwgLyBUSVRMRSBPVkVSTEFZIExBWUVSXG4gICAgdGhpcy5tb2RhbExheWVyRWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB0aGlzLm1vZGFsTGF5ZXJFbC5jbGFzc05hbWUgPSAnaGlkZGVuJztcblxuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZCh0b3BXcmFwcGVyKTtcbiAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQodGhpcy5odWRCb3R0b21FbCk7XG4gICAgdGhpcy5yb290LmFwcGVuZENoaWxkKHRoaXMubW9kYWxMYXllckVsKTtcblxuICAgIC8vIENhY2hlIHJlZnNcbiAgICBjb25zdCBxID0gPFQgZXh0ZW5kcyBIVE1MRWxlbWVudD4ocmVmOiBzdHJpbmcpID0+XG4gICAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcihgW2RhdGEtcmVmPVwiJHtyZWZ9XCJdYCkgYXMgVDtcblxuICAgIHRoaXMuc2hpZnRUYWdFbCA9IHEoJ3NoaWZ0VGFnJyk7XG4gICAgdGhpcy5zaGlmdE5hbWVFbCA9IHEoJ3NoaWZ0TmFtZScpO1xuICAgIHRoaXMua3BpVGhyb3VnaHB1dEVsID0gcSgna3BpVGhyb3VnaHB1dCcpO1xuICAgIHRoaXMua3BpV2lwRWwgPSBxKCdrcGlXaXAnKTtcbiAgICB0aGlzLmtwaUxlYWRUaW1lRWwgPSBxKCdrcGlMZWFkJyk7XG4gICAgdGhpcy5rcGlEZWZlY3RzRWwgPSBxKCdrcGlEZWZlY3RzJyk7XG4gICAgdGhpcy5rcGlQcm9maXRFbCA9IHEoJ2twaVByb2ZpdCcpO1xuICAgIHRoaXMubXV0ZUJ0bkVsID0gcTxIVE1MQnV0dG9uRWxlbWVudD4oJ211dGVCdG4nKTtcblxuICAgIHRoaXMuZmxvd0dvYWxCYXJFbCA9IHEoJ2Zsb3dHb2FsQmFyJyk7XG4gICAgdGhpcy5mbG93R29hbExhYmVsRWwgPSBxKCdmbG93R29hbExhYmVsJyk7XG4gICAgdGhpcy5mbG93R29hbEZpbGxFbCA9IHEoJ2Zsb3dHb2FsRmlsbCcpO1xuICAgIHRoaXMuY29hY2hCYW5uZXJFbCA9IHEoJ2NvYWNoQmFubmVyJyk7XG4gICAgdGhpcy5jb2FjaEJhZGdlRWwgPSBxKCdjb2FjaEJhZGdlJyk7XG4gICAgdGhpcy5jb2FjaFRleHRFbCA9IHEoJ2NvYWNoVGV4dCcpO1xuXG4gICAgdGhpcy5kb2NrRWwgPSBxKCdkb2NrJyk7XG4gICAgdGhpcy5kb2NrVGl0bGVFbCA9IHEoJ2RvY2tUaXRsZScpO1xuICAgIHRoaXMuZG9ja0JhZGdlc0VsID0gcSgnZG9ja0JhZGdlcycpO1xuICAgIHRoaXMuZG9ja1N0YXRzRWwgPSBxKCdkb2NrU3RhdHMnKTtcbiAgICB0aGlzLmJ0blNoaWZ0TGVmdCA9IHE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG5TaGlmdExlZnQnKTtcbiAgICB0aGlzLmJ0blNoaWZ0UmlnaHQgPSBxPEhUTUxCdXR0b25FbGVtZW50PignYnRuU2hpZnRSaWdodCcpO1xuICAgIHRoaXMuYnRuS2FuYmFuID0gcTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bkthbmJhbicpO1xuICAgIHRoaXMuYnRuUHVsbEFsbCA9IHE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG5QdWxsQWxsJyk7XG4gICAgdGhpcy5idG5TcGVlZCA9IHE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG5TcGVlZCcpO1xuICAgIHRoaXMuYnRuUXVhbGl0eSA9IHE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG5RdWFsaXR5Jyk7XG5cbiAgICAvLyBCaW5kIGJ1dHRvbiBldmVudHNcbiAgICBxPEhUTUxCdXR0b25FbGVtZW50PignZ2xvc3NhcnlCdG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbk9wZW5HbG9zc2FyeSgpO1xuICAgIH0pO1xuICAgIHRoaXMubXV0ZUJ0bkVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uVG9nZ2xlTXV0ZSgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuU2hpZnRMZWZ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMubGFzdFNpbSkgdGhpcy5hY3Rpb25zLm9uU2hpZnRUYXNrKHRoaXMubGFzdFNpbS5zZWxlY3RlZFN0YXRpb25JbmRleCwgLTEpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuU2hpZnRSaWdodC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmxhc3RTaW0pIHRoaXMuYWN0aW9ucy5vblNoaWZ0VGFzayh0aGlzLmxhc3RTaW0uc2VsZWN0ZWRTdGF0aW9uSW5kZXgsIDEpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuS2FuYmFuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMubGFzdFNpbSkgdGhpcy5hY3Rpb25zLm9uVG9nZ2xlS2FuYmFuKHRoaXMubGFzdFNpbS5zZWxlY3RlZFN0YXRpb25JbmRleCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5QdWxsQWxsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmxhc3RTaW0pIHJldHVybjtcbiAgICAgIGNvbnN0IGFsbFB1bGwgPSB0aGlzLmxhc3RTaW0uc3RhdGlvbnMuZXZlcnkoKHMpID0+IHMubW9kZSA9PT0gJ3B1bGwnKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblNldEFsbEthbmJhbihhbGxQdWxsID8gJ3B1c2gnIDogJ3B1bGwnKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0blNwZWVkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMubGFzdFNpbSkgdGhpcy5hY3Rpb25zLm9uQm9vc3RTcGVlZCh0aGlzLmxhc3RTaW0uc2VsZWN0ZWRTdGF0aW9uSW5kZXgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuUXVhbGl0eS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmxhc3RTaW0pIHRoaXMuYWN0aW9ucy5vblR1bmVRdWFsaXR5KHRoaXMubGFzdFNpbS5zZWxlY3RlZFN0YXRpb25JbmRleCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm11dGVkID0gbXV0ZWQ7XG4gICAgdGhpcy5tdXRlQnRuRWwudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTRlggT0ZGJyA6ICdTRlggT04nO1xuICB9XG5cbiAgcHVibGljIHNldEhpZ2hlc3RTaGlmdFVubG9ja2VkKGlkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5oaWdoZXN0U2hpZnRVbmxvY2tlZCA9IGlkeDtcbiAgfVxuXG4gIHB1YmxpYyBzaG93Q29hY2hIaW50KHRleHQ6IHN0cmluZywgdG9uZTogJ2luZm8nIHwgJ3dhcm5pbmcnIHwgJ3N1Y2Nlc3MnLCBkdXJhdGlvbk1zID0gNTUwMCk6IHZvaWQge1xuICAgIHRoaXMudGVtcENvYWNoSGludCA9IHsgdGV4dCwgdG9uZSwgdW50aWw6IHBlcmZvcm1hbmNlLm5vdygpICsgZHVyYXRpb25NcyB9O1xuICB9XG5cbiAgcHVibGljIHNldFNjcmVlbihzY3JlZW46IFNjcmVlbk1vZGUsIGNvbXBsZXRlTWV0cmljcz86IFNpbU1ldHJpY3MpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9IHNjcmVlbjtcbiAgICBpZiAoY29tcGxldGVNZXRyaWNzKSB0aGlzLmxhc3RDb21wbGV0ZU1ldHJpY3MgPSBjb21wbGV0ZU1ldHJpY3M7XG4gICAgdGhpcy5yZW5kZXJPdmVybGF5KCk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0NvbmNlcHQoY29uY2VwdElkOiBDb25jZXB0SWQgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0ID0gY29uY2VwdElkO1xuICAgIHRoaXMudXBkYXRlSHVkVmlzaWJpbGl0eSgpO1xuICAgIHRoaXMucmVuZGVyT3ZlcmxheSgpO1xuICB9XG5cbiAgcHVibGljIHNldEdsb3NzYXJ5T3BlbihvcGVuOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeU9wZW4gPSBvcGVuO1xuICAgIHRoaXMudXBkYXRlSHVkVmlzaWJpbGl0eSgpO1xuICAgIHRoaXMucmVuZGVyT3ZlcmxheSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIdWRWaXNpYmlsaXR5KCk6IHZvaWQge1xuICAgIGNvbnN0IHNob3dIdWQgPVxuICAgICAgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5hY3RpdmVDb25jZXB0ICYmICF0aGlzLmdsb3NzYXJ5T3BlbjtcbiAgICB0aGlzLmh1ZFRvcEVsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaG93SHVkKTtcbiAgICB0aGlzLm1pZEJhbm5lcnNFbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2hvd0h1ZCk7XG4gICAgdGhpcy5odWRCb3R0b21FbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2hvd0h1ZCk7XG4gIH1cblxuICBwdWJsaWMgc3luYyhzaW06IEZhY3RvcnlTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0U2ltID0gc2ltO1xuXG4gICAgdGhpcy51cGRhdGVIdWRWaXNpYmlsaXR5KCk7XG4gICAgY29uc3Qgc2hvd0h1ZCA9XG4gICAgICB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLmFjdGl2ZUNvbmNlcHQgJiYgIXRoaXMuZ2xvc3NhcnlPcGVuO1xuXG4gICAgaWYgKCFzaG93SHVkKSByZXR1cm47XG5cbiAgICBjb25zdCB7IG1ldHJpY3MsIHNoaWZ0IH0gPSBzaW07XG4gICAgdGhpcy5zaGlmdFRhZ0VsLnRleHRDb250ZW50ID0gc2hpZnQuY29kZTtcbiAgICB0aGlzLnNoaWZ0TmFtZUVsLnRleHRDb250ZW50ID0gc2hpZnQubmFtZTtcblxuICAgIHRoaXMua3BpVGhyb3VnaHB1dEVsLnRleHRDb250ZW50ID0gYCR7bWV0cmljcy50aHJvdWdocHV0UGVyTWluLnRvRml4ZWQoMSl9L21gO1xuICAgIHRoaXMua3BpVGhyb3VnaHB1dEVsLmNsYXNzTmFtZSA9IGBrcGktdmFsICR7bWV0cmljcy5pbkZsb3dTdGF0ZSA/ICdnb29kJyA6ICcnfWA7XG5cbiAgICB0aGlzLmtwaVdpcEVsLnRleHRDb250ZW50ID0gYCR7bWV0cmljcy50b3RhbFdpcH1gO1xuICAgIHRoaXMua3BpV2lwRWwuY2xhc3NOYW1lID0gYGtwaS12YWwgJHtcbiAgICAgIG1ldHJpY3MudG90YWxXaXAgPD0gc2hpZnQubWF4V2lwVGFyZ2V0XG4gICAgICAgID8gJ2dvb2QnXG4gICAgICAgIDogbWV0cmljcy50b3RhbFdpcCA+PSBzaGlmdC5tYXhXaXBUYXJnZXQgKyA0XG4gICAgICAgID8gJ2JhZCdcbiAgICAgICAgOiAnd2FybidcbiAgICB9YDtcblxuICAgIHRoaXMua3BpTGVhZFRpbWVFbC50ZXh0Q29udGVudCA9IGAke21ldHJpY3MubGVhZFRpbWVTZWMudG9GaXhlZCgxKX1zYDtcbiAgICB0aGlzLmtwaUxlYWRUaW1lRWwuY2xhc3NOYW1lID0gYGtwaS12YWwgJHtcbiAgICAgIG1ldHJpY3MubGVhZFRpbWVTZWMgPD0gc2hpZnQudGFrdFRpbWVUYXJnZXQgKiBzaW0uc3RhdGlvbnMubGVuZ3RoICogMS40XG4gICAgICAgID8gJ2dvb2QnXG4gICAgICAgIDogJ3dhcm4nXG4gICAgfWA7XG5cbiAgICB0aGlzLmtwaURlZmVjdHNFbC50ZXh0Q29udGVudCA9IGAke21ldHJpY3MuZGVmZWN0UmF0ZVBjdC50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMua3BpRGVmZWN0c0VsLmNsYXNzTmFtZSA9IGBrcGktdmFsICR7XG4gICAgICBtZXRyaWNzLmRlZmVjdFJhdGVQY3QgPD0gc2hpZnQubWF4RGVmZWN0UGN0VGFyZ2V0ID8gJ2dvb2QnIDogJ2JhZCdcbiAgICB9YDtcblxuICAgIHRoaXMua3BpUHJvZml0RWwudGV4dENvbnRlbnQgPSBgJCR7bWV0cmljcy5kYWlseVByb2ZpdC50b0xvY2FsZVN0cmluZygpfWA7XG4gICAgdGhpcy5rcGlQcm9maXRFbC5jbGFzc05hbWUgPSBga3BpLXZhbCAke21ldHJpY3MuaW5GbG93U3RhdGUgPyAnZ29vZCcgOiAnJ31gO1xuXG4gICAgLy8gRmxvdyBnb2FsIGJhclxuICAgIHRoaXMuZmxvd0dvYWxCYXJFbC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUtZmxvdycsIG1ldHJpY3MuaW5GbG93U3RhdGUpO1xuICAgIGlmIChzaGlmdC5mbG93SG9sZFNlY29uZHMgPj0gOTk5OSkge1xuICAgICAgdGhpcy5mbG93R29hbExhYmVsRWwudGV4dENvbnRlbnQgPSBtZXRyaWNzLmluRmxvd1N0YXRlXG4gICAgICAgID8gJ0ZMT1cgU1RBVEUgQUNUSVZFIFx1MjAxNCBQZWFrIEZhY3RvcnkgRWZmaWNpZW5jeSEnXG4gICAgICAgIDogYEdvYWw6IEN5Y2xlIFx1MjI2NCR7c2hpZnQudGFrdFRpbWVUYXJnZXR9cyBcdTAwQjcgV0lQIFx1MjI2NCR7c2hpZnQubWF4V2lwVGFyZ2V0fSBcdTAwQjcgRGVmZWN0cyBcdTIyNjQke3NoaWZ0Lm1heERlZmVjdFBjdFRhcmdldH0lYDtcbiAgICAgIHRoaXMuZmxvd0dvYWxGaWxsRWwuc3R5bGUud2lkdGggPSBtZXRyaWNzLmluRmxvd1N0YXRlID8gJzEwMCUnIDogJzIwJSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHBjdCA9IE1hdGgucm91bmQobWV0cmljcy5mbG93UHJvZ3Jlc3MgKiAxMDApO1xuICAgICAgdGhpcy5mbG93R29hbExhYmVsRWwudGV4dENvbnRlbnQgPSBtZXRyaWNzLmluRmxvd1N0YXRlXG4gICAgICAgID8gYEZMT1cgU1RBVEUhIEhvbGRpbmcgJHtwY3R9JWBcbiAgICAgICAgOiBgVGFyZ2V0OiBDeWNsZSBcdTIyNjQke3NoaWZ0LnRha3RUaW1lVGFyZ2V0fXMgXHUwMEI3IFdJUCBcdTIyNjQke3NoaWZ0Lm1heFdpcFRhcmdldH0gXHUwMEI3IERlZmVjdHMgXHUyMjY0JHtzaGlmdC5tYXhEZWZlY3RQY3RUYXJnZXR9JWA7XG4gICAgICB0aGlzLmZsb3dHb2FsRmlsbEVsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuICAgIH1cblxuICAgIC8vIENvYWNoIGJhbm5lclxuICAgIGNvbnN0IG5vdyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGlmICh0aGlzLnRlbXBDb2FjaEhpbnQgJiYgbm93IDwgdGhpcy50ZW1wQ29hY2hIaW50LnVudGlsKSB7XG4gICAgICB0aGlzLmNvYWNoQmFubmVyRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNvYWNoQmFubmVyRWwuY2xhc3NOYW1lID0gYGNvYWNoLWJhbm5lciAke3RoaXMudGVtcENvYWNoSGludC50b25lfWA7XG4gICAgICB0aGlzLmNvYWNoQmFkZ2VFbC50ZXh0Q29udGVudCA9IHRoaXMudGVtcENvYWNoSGludC50b25lID09PSAnd2FybmluZycgPyAnQUxFUlQnIDogJ1RJUCc7XG4gICAgICB0aGlzLmNvYWNoVGV4dEVsLnRleHRDb250ZW50ID0gdGhpcy50ZW1wQ29hY2hIaW50LnRleHQ7XG4gICAgfSBlbHNlIGlmIChzaGlmdC5ndWlkZWRUdXRvcmlhbCAmJiBzaW0udHV0b3JpYWxTdGVwIDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSB7XG4gICAgICBjb25zdCBzdGVwSW5mbyA9IFRVVE9SSUFMX1NURVBTW3NpbS50dXRvcmlhbFN0ZXBdO1xuICAgICAgdGhpcy5jb2FjaEJhbm5lckVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jb2FjaEJhbm5lckVsLmNsYXNzTmFtZSA9IGBjb2FjaC1iYW5uZXIgJHtzdGVwSW5mby50b25lfWA7XG4gICAgICB0aGlzLmNvYWNoQmFkZ2VFbC50ZXh0Q29udGVudCA9IHN0ZXBJbmZvLmJhZGdlO1xuICAgICAgdGhpcy5jb2FjaFRleHRFbC50ZXh0Q29udGVudCA9IHN0ZXBJbmZvLnRleHQ7XG4gICAgfSBlbHNlIGlmIChtZXRyaWNzLmluRmxvd1N0YXRlKSB7XG4gICAgICB0aGlzLmNvYWNoQmFubmVyRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNvYWNoQmFubmVyRWwuY2xhc3NOYW1lID0gJ2NvYWNoLWJhbm5lciBzdWNjZXNzJztcbiAgICAgIHRoaXMuY29hY2hCYWRnZUVsLnRleHRDb250ZW50ID0gJ0ZMT1cgU1RBVEUnO1xuICAgICAgdGhpcy5jb2FjaFRleHRFbC50ZXh0Q29udGVudCA9XG4gICAgICAgICdTbW9vdGggZW1lcmFsZCBmbG93IGFjaGlldmVkISBFdmVyeSBzdGF0aW9uIGlzIHBhY2VkIHRvIFRha3QgVGltZSB3aXRoIGxvdyBXSVAuJztcbiAgICB9IGVsc2UgaWYgKG1ldHJpY3MuYm90dGxlbmVja0luZGV4ICE9PSAtMSkge1xuICAgICAgY29uc3QgYm4gPSBzaW0uc3RhdGlvbnNbbWV0cmljcy5ib3R0bGVuZWNrSW5kZXhdO1xuICAgICAgdGhpcy5jb2FjaEJhbm5lckVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jb2FjaEJhbm5lckVsLmNsYXNzTmFtZSA9ICdjb2FjaC1iYW5uZXIgd2FybmluZyc7XG4gICAgICB0aGlzLmNvYWNoQmFkZ2VFbC50ZXh0Q29udGVudCA9ICdCT1RUTEVORUNLJztcbiAgICAgIHRoaXMuY29hY2hUZXh0RWwudGV4dENvbnRlbnQgPSBgJHtibi5uYW1lfSAoJHtibi5jeWNsZVRpbWUudG9GaXhlZCgxKX1zKSBpcyBzbG93aW5nIHRoZSBsaW5lLiBUYXAgaXQgdG8gc2hpZnQgdGFza3MgdG8gZmFzdGVyIG5laWdoYm9ycyFgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNvYWNoQmFubmVyRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNvYWNoQmFubmVyRWwuY2xhc3NOYW1lID0gJ2NvYWNoLWJhbm5lcic7XG4gICAgICB0aGlzLmNvYWNoQmFkZ2VFbC50ZXh0Q29udGVudCA9ICdFTkdJTkVFUic7XG4gICAgICB0aGlzLmNvYWNoVGV4dEVsLnRleHRDb250ZW50ID1cbiAgICAgICAgbWV0cmljcy50b3RhbFdpcCA+IHNoaWZ0Lm1heFdpcFRhcmdldFxuICAgICAgICAgID8gJ0N5Y2xlIHRpbWVzIGFyZSBiYWxhbmNlZCEgU3dpdGNoIHN0YXRpb25zIHRvIEthbmJhbiBQVUxMIHRvIGRyYWluIGV4Y2VzcyBXSVAuJ1xuICAgICAgICAgIDogc2hpZnQucXVhbGl0eVR1bmVVbmxvY2tlZCAmJiBtZXRyaWNzLmRlZmVjdFJhdGVQY3QgPiBzaGlmdC5tYXhEZWZlY3RQY3RUYXJnZXRcbiAgICAgICAgICA/ICdVc2UgXCJUdW5lIFF1YWxpdHlcIiBvbiBoaWdoLWRlZmVjdCBzdGF0aW9ucyB0byBoaXQgU2l4IFNpZ21hIHF1YWxpdHkgdGFyZ2V0cyEnXG4gICAgICAgICAgOiBzaGlmdC5zdWJ0aXRsZTtcbiAgICB9XG5cbiAgICAvLyBCb3R0b20gU3RhdGlvbiBEb2NrXG4gICAgY29uc3QgaWR4ID0gc2ltLnNlbGVjdGVkU3RhdGlvbkluZGV4O1xuICAgIGNvbnN0IHN0ID0gc2ltLnN0YXRpb25zW2lkeF07XG4gICAgaWYgKCFzdCkgcmV0dXJuO1xuXG4gICAgY29uc3QgaXNCbiA9IGlkeCA9PT0gbWV0cmljcy5ib3R0bGVuZWNrSW5kZXg7XG4gICAgdGhpcy5kb2NrRWwuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtYm90dGxlbmVjaycsIGlzQm4pO1xuICAgIHRoaXMuZG9ja1RpdGxlRWwudGV4dENvbnRlbnQgPSBgJHtpZHggKyAxfS4gJHtzdC5uYW1lfWA7XG5cbiAgICBjb25zdCBtb2RlQmFkZ2UgPVxuICAgICAgc3QubW9kZSA9PT0gJ3B1bGwnXG4gICAgICAgID8gJzxzcGFuIGNsYXNzPVwidGFnLXBpbGwgdGFnLXB1bGxcIj5LQU5CQU4gUFVMTDwvc3Bhbj4nXG4gICAgICAgIDogJzxzcGFuIGNsYXNzPVwidGFnLXBpbGwgdGFnLXB1c2hcIj5QVVNIPC9zcGFuPic7XG4gICAgY29uc3Qgc3RhdHVzQmFkZ2UgPSBpc0JuXG4gICAgICA/ICc8c3BhbiBjbGFzcz1cInRhZy1waWxsIHRhZy1ib3R0bGVuZWNrXCI+Qk9UVExFTkVDSzwvc3Bhbj4nXG4gICAgICA6IHN0LmN5Y2xlVGltZSA8PSBzaGlmdC50YWt0VGltZVRhcmdldFxuICAgICAgPyAnPHNwYW4gY2xhc3M9XCJ0YWctcGlsbCB0YWctYmFsYW5jZWRcIj5PTiBUQUtUPC9zcGFuPidcbiAgICAgIDogJyc7XG4gICAgdGhpcy5kb2NrQmFkZ2VzRWwuaW5uZXJIVE1MID0gYCR7c3RhdHVzQmFkZ2V9ICR7bW9kZUJhZGdlfWA7XG5cbiAgICB0aGlzLmRvY2tTdGF0c0VsLnRleHRDb250ZW50ID0gYEN5Y2xlOiAke3N0LmN5Y2xlVGltZS50b0ZpeGVkKDEpfXMgfCBUYXNrczogJHtzdC50YXNrc30gfCBCdWZmZXIgV0lQOiAke3N0LmJ1ZmZlcn0ke1xuICAgICAgc3QubW9kZSA9PT0gJ3B1bGwnID8gYC8ke3N0LmthbmJhbkxpbWl0fWAgOiAnJ1xuICAgIH0ke3N0LnF1YWxpdHlUdW5lZCA/ICcgfCBTaXggU2lnbWEgXHUyNzEzJyA6ICcnfWA7XG5cbiAgICB0aGlzLmJ0blNoaWZ0TGVmdC5kaXNhYmxlZCA9IGlkeCA9PT0gMCB8fCBzdC50YXNrcyA8PSAxIHx8IHNpbS5zdGF0aW9uc1tpZHggLSAxXS50YXNrcyA+PSA5O1xuICAgIHRoaXMuYnRuU2hpZnRSaWdodC5kaXNhYmxlZCA9XG4gICAgICBpZHggPT09IHNpbS5zdGF0aW9ucy5sZW5ndGggLSAxIHx8IHN0LnRhc2tzIDw9IDEgfHwgc2ltLnN0YXRpb25zW2lkeCArIDFdLnRhc2tzID49IDk7XG5cbiAgICBjb25zdCBobFNoaWZ0ID0gc2hpZnQuZ3VpZGVkVHV0b3JpYWwgJiYgc2ltLnR1dG9yaWFsU3RlcCA9PT0gMSAmJiBpc0JuO1xuICAgIHRoaXMuYnRuU2hpZnRMZWZ0LmNsYXNzTGlzdC50b2dnbGUoJ2hpZ2hsaWdodC1wdWxzZScsIGhsU2hpZnQgJiYgIXRoaXMuYnRuU2hpZnRMZWZ0LmRpc2FibGVkKTtcbiAgICB0aGlzLmJ0blNoaWZ0UmlnaHQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlnaGxpZ2h0LXB1bHNlJywgaGxTaGlmdCAmJiAhdGhpcy5idG5TaGlmdFJpZ2h0LmRpc2FibGVkKTtcblxuICAgIHRoaXMuYnRuS2FuYmFuLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaGlmdC5rYW5iYW5VbmxvY2tlZCk7XG4gICAgdGhpcy5idG5LYW5iYW4udGV4dENvbnRlbnQgPSBzdC5tb2RlID09PSAncHVsbCcgPyAnS2FuYmFuOiBQVUxMIFx1MjcxMycgOiAnU3dpdGNoIHRvIFBVTEwnO1xuICAgIHRoaXMuYnRuS2FuYmFuLmNsYXNzTGlzdC50b2dnbGUoJ2thbmJhbi1vbicsIHN0Lm1vZGUgPT09ICdwdWxsJyk7XG4gICAgY29uc3QgaGxLYW5iYW4gPSBzaGlmdC5ndWlkZWRUdXRvcmlhbCAmJiBzaW0udHV0b3JpYWxTdGVwID09PSAyICYmIHN0Lm1vZGUgPT09ICdwdXNoJztcbiAgICB0aGlzLmJ0bkthbmJhbi5jbGFzc0xpc3QudG9nZ2xlKCdoaWdobGlnaHQtcHVsc2UnLCBobEthbmJhbik7XG5cbiAgICB0aGlzLmJ0blB1bGxBbGwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXNoaWZ0LmthbmJhblVubG9ja2VkKTtcbiAgICBjb25zdCBhbGxQdWxsID0gc2ltLnN0YXRpb25zLmV2ZXJ5KChzKSA9PiBzLm1vZGUgPT09ICdwdWxsJyk7XG4gICAgdGhpcy5idG5QdWxsQWxsLnRleHRDb250ZW50ID0gYWxsUHVsbCA/ICdBbGw6IFBVTEwgXHUyNzEzJyA6ICdQdWxsIEFsbCc7XG4gICAgdGhpcy5idG5QdWxsQWxsLmNsYXNzTGlzdC50b2dnbGUoJ2thbmJhbi1vbicsIGFsbFB1bGwpO1xuXG4gICAgdGhpcy5idG5TcGVlZC50ZXh0Q29udGVudCA9XG4gICAgICBzdC5zcGVlZEJvb3N0ID09PSAwID8gJ1NwZWVkICsxJyA6IHN0LnNwZWVkQm9vc3QgPT09IDEgPyAnU3BlZWQgKzInIDogJ1Jlc2V0IFNwZWVkJztcblxuICAgIHRoaXMuYnRuUXVhbGl0eS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2hpZnQucXVhbGl0eVR1bmVVbmxvY2tlZCAmJiAhc3QuamFtbWVkKTtcbiAgICB0aGlzLmJ0blF1YWxpdHkudGV4dENvbnRlbnQgPSBzdC5qYW1tZWRcbiAgICAgID8gJ0NsZWFyIEphbSEnXG4gICAgICA6IHN0LnF1YWxpdHlUdW5lZFxuICAgICAgPyAnUXVhbGl0eSBUdW5lZCBcdTI3MTMnXG4gICAgICA6ICdUdW5lIFF1YWxpdHknO1xuICAgIHRoaXMuYnRuUXVhbGl0eS5kaXNhYmxlZCA9ICFzdC5qYW1tZWQgJiYgc3QucXVhbGl0eVR1bmVkO1xuICAgIHRoaXMuYnRuUXVhbGl0eS5jbGFzc0xpc3QudG9nZ2xlKCdrYW5iYW4tb24nLCBzdC5xdWFsaXR5VHVuZWQgJiYgIXN0LmphbW1lZCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck92ZXJsYXkoKTogdm9pZCB7XG4gICAgLy8gUHJpb3JpdHk6IEdsb3NzYXJ5ID4gQ29uY2VwdCBQb3AtdXAgPiBUaXRsZSA+IFNoaWZ0IENvbXBsZXRlXG4gICAgaWYgKHRoaXMuZ2xvc3NhcnlPcGVuKSB7XG4gICAgICB0aGlzLm1vZGFsTGF5ZXJFbC5jbGFzc05hbWUgPSAnb3ZlcmxheS1iYWNrZHJvcCc7XG4gICAgICB0aGlzLm1vZGFsTGF5ZXJFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIGNvbmNlcHQtY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1leWVicm93XCI+SW5kdXN0cmlhbCBFbmdpbmVlcmluZyBGaWVsZCBHdWlkZTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+TGVhbiAmIEZsb3cgR2xvc3Nhcnk8L2gyPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1saXN0XCI+XG4gICAgICAgICAgICAke0NPTkNFUFRfT1JERVIubWFwKChpZCkgPT4ge1xuICAgICAgICAgICAgICBjb25zdCBjID0gQ09OQ0VQVFNbaWRdO1xuICAgICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1lbnRyeVwiPlxuICAgICAgICAgICAgICAgICAgPGg0PiR7Yy50ZXJtfTwvaDQ+XG4gICAgICAgICAgICAgICAgICA8cD4ke2MucGxhaW5EZWZpbml0aW9ufTwvcD5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgYDtcbiAgICAgICAgICAgIH0pLmpvaW4oJycpfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY3RhLWJ0blwiIHR5cGU9XCJidXR0b25cIiBkYXRhLWFjdGlvbj1cImNsb3NlR2xvc3NhcnlcIj5CYWNrIHRvIEZhY3Rvcnk8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5tb2RhbExheWVyRWxcbiAgICAgICAgLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWFjdGlvbj1cImNsb3NlR2xvc3NhcnlcIl0nKVxuICAgICAgICA/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uQ2xvc2VHbG9zc2FyeSgpKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5hY3RpdmVDb25jZXB0ICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IGMgPSBDT05DRVBUU1t0aGlzLmFjdGl2ZUNvbmNlcHRdO1xuICAgICAgdGhpcy5tb2RhbExheWVyRWwuY2xhc3NOYW1lID0gJ292ZXJsYXktYmFja2Ryb3AnO1xuICAgICAgdGhpcy5tb2RhbExheWVyRWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBjb25jZXB0LWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXllYnJvd1wiPiR7Yy5leWVicm93fTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtjLnRlcm19PC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke2MucGxhaW5EZWZpbml0aW9ufTwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1yZWFsd29ybGRcIj4ke2MucmVhbFdvcmxkRXhhbXBsZX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImN0YS1idG5cIiB0eXBlPVwiYnV0dG9uXCIgZGF0YS1hY3Rpb249XCJkaXNtaXNzQ29uY2VwdFwiPkdvdCBJdCE8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5tb2RhbExheWVyRWxcbiAgICAgICAgLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWFjdGlvbj1cImRpc21pc3NDb25jZXB0XCJdJylcbiAgICAgICAgPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vbkRpc21pc3NDb25jZXB0KCkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5tb2RhbExheWVyRWwuY2xhc3NOYW1lID0gJ292ZXJsYXktYmFja2Ryb3AgdGl0bGUtbW9kZSc7XG4gICAgICBjb25zdCBzaGlmdEJ1dHRvbnMgPSBTSElGVFMubWFwKFxuICAgICAgICAocykgPT4gYFxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJzaGlmdC1jaGlwICR7cy5pbmRleCA9PT0gMCA/ICdhY3RpdmUnIDogJyd9XCIgdHlwZT1cImJ1dHRvblwiIGRhdGEtc2hpZnQ9XCIke3MuaW5kZXh9XCI+XG4gICAgICAgICAgICAke3MuY29kZX06ICR7cy5uYW1lfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICBgXG4gICAgICApLmpvaW4oJycpO1xuXG4gICAgICB0aGlzLm1vZGFsTGF5ZXJFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5MZWFuIE1hbnVmYWN0dXJpbmcgJiBTeXN0ZW1zIEVuZ2luZWVyaW5nPC9kaXY+XG4gICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtbG9nb1wiPkZMT1cgU1RBVEUgRkFDVE9SWTwvaDE+XG4gICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+XG4gICAgICAgICAgICBTdGVwIG9udG8gdGhlIGxpdmUgZmFjdG9yeSBmbG9vciEgU3BvdCB0aGUgc2xvd2VzdCBib3R0bGVuZWNrIG1hY2hpbmUsIGJhbGFuY2UgdGFza3MgYWNyb3NzIHN0YXRpb25zLCBhbmQgc3dpdGNoIGZyb20gUHVzaCB0byBLYW5iYW4gUHVsbCB0byBzbGFzaCBMZWFkIFRpbWUgYW5kIHVubG9jayBlbWVyYWxkIEZsb3cgU3RhdGUuXG4gICAgICAgICAgPC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzaGlmdC1zZWxlY3Qtcm93XCI+XG4gICAgICAgICAgICAke3NoaWZ0QnV0dG9uc31cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImN0YS1idG5cIiB0eXBlPVwiYnV0dG9uXCIgZGF0YS1hY3Rpb249XCJzdGFydEdhbWVcIj5TVEFSVCBTSElGVDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGxldCBjaG9zZW5TaGlmdCA9IDA7XG4gICAgICBjb25zdCBjaGlwcyA9IEFycmF5LmZyb20odGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXNoaWZ0XScpKTtcbiAgICAgIGNoaXBzLmZvckVhY2goKGNoaXApID0+IHtcbiAgICAgICAgY2hpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBjaG9zZW5TaGlmdCA9IE51bWJlcihjaGlwLmRhdGFzZXQuc2hpZnQgfHwgMCk7XG4gICAgICAgICAgY2hpcHMuZm9yRWFjaCgoYykgPT4gYy5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBjID09PSBjaGlwKSk7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uU2VsZWN0U2hpZnQoY2hvc2VuU2hpZnQpO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLm1vZGFsTGF5ZXJFbFxuICAgICAgICAucXVlcnlTZWxlY3RvcignW2RhdGEtYWN0aW9uPVwic3RhcnRHYW1lXCJdJylcbiAgICAgICAgPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblN0YXJ0R2FtZSgpKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdzaGlmdF9jb21wbGV0ZScgJiYgdGhpcy5sYXN0Q29tcGxldGVNZXRyaWNzICYmIHRoaXMubGFzdFNpbSkge1xuICAgICAgY29uc3QgbSA9IHRoaXMubGFzdENvbXBsZXRlTWV0cmljcztcbiAgICAgIGNvbnN0IHNoaWZ0ID0gdGhpcy5sYXN0U2ltLnNoaWZ0O1xuICAgICAgY29uc3QgaGFzTmV4dCA9IHNoaWZ0LmluZGV4ICsgMSA8IFNISUZUUy5sZW5ndGg7XG4gICAgICBjb25zdCBuZXh0U2hpZnQgPSBoYXNOZXh0ID8gU0hJRlRTW3NoaWZ0LmluZGV4ICsgMV0gOiBudWxsO1xuXG4gICAgICB0aGlzLm1vZGFsTGF5ZXJFbC5jbGFzc05hbWUgPSAnb3ZlcmxheS1iYWNrZHJvcCc7XG4gICAgICB0aGlzLm1vZGFsTGF5ZXJFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIHZpY3RvcnktY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1leWVicm93XCI+JHtzaGlmdC5jb2RlfSBDT01QTEVURSBcdTIwMTQgRkxPVyBTVEFURSBNQVNURVJFRDwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtzaGlmdC5uYW1lfSBDbGVhcmVkITwvaDI+XG4gICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+XG4gICAgICAgICAgICBZb3VyIGxpbmUgaGl0IHN0ZWFkeSBUYWt0IFRpbWUgd2l0aCBjbGVhbiBXSVAgYnVmZmVycyBhbmQgc21vb3RoIGdyZWVuIGZsb3cuIEdyZWF0IGluZHVzdHJpYWwgZW5naW5lZXJpbmchXG4gICAgICAgICAgPC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LWdyaWRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LWNlbGxcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInMtbGJsXCI+VGhyb3VnaHB1dDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicy12YWxcIj4ke20udGhyb3VnaHB1dFBlck1pbi50b0ZpeGVkKDEpfSBwYXJ0cy9taW48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktY2VsbFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicy1sYmxcIj5MZWFkIFRpbWU8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInMtdmFsXCI+JHttLmxlYWRUaW1lU2VjLnRvRml4ZWQoMSl9IHNlYzwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1jZWxsXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzLWxibFwiPldJUCBJbnZlbnRvcnk8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInMtdmFsXCI+JHttLnRvdGFsV2lwfSBwYXJ0czwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1jZWxsXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzLWxibFwiPkRhaWx5IFByb2ZpdDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicy12YWxcIj4kJHttLmRhaWx5UHJvZml0LnRvTG9jYWxlU3RyaW5nKCl9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgaGFzTmV4dCAmJiBuZXh0U2hpZnRcbiAgICAgICAgICAgICAgICA/IGA8YnV0dG9uIGNsYXNzPVwiY3RhLWJ0blwiIHR5cGU9XCJidXR0b25cIiBkYXRhLWFjdGlvbj1cIm5leHRTaGlmdFwiPk5leHQ6ICR7bmV4dFNoaWZ0LmNvZGV9PC9idXR0b24+YFxuICAgICAgICAgICAgICAgIDogJydcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjdGEtYnRuIHNlY29uZGFyeVwiIHR5cGU9XCJidXR0b25cIiBkYXRhLWFjdGlvbj1cInJlcGxheVNoaWZ0XCI+UmVwbGF5IFNoaWZ0PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgdGhpcy5tb2RhbExheWVyRWxcbiAgICAgICAgLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWFjdGlvbj1cIm5leHRTaGlmdFwiXScpXG4gICAgICAgID8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25OZXh0U2hpZnQoKSk7XG4gICAgICB0aGlzLm1vZGFsTGF5ZXJFbFxuICAgICAgICAucXVlcnlTZWxlY3RvcignW2RhdGEtYWN0aW9uPVwicmVwbGF5U2hpZnRcIl0nKVxuICAgICAgICA/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uUmVwbGF5U2hpZnQoKSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5tb2RhbExheWVyRWwuY2xhc3NOYW1lID0gJ2hpZGRlbic7XG4gICAgdGhpcy5tb2RhbExheWVyRWwuaW5uZXJIVE1MID0gJyc7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFDaEUsU0FBUSxRQUFRLEdBQUcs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QUFPLEVBQUUsUUFBUSxLQUFLO0FBQ2xFLFlBQUksSUFBSSxVQUFVLElBQUksc0JBQXNCLEVBQUUsR0FBRztBQUMvQyxnQkFBTSxLQUFLLE9BQU87QUFDbEIsYUFBRyxLQUFLLEdBQUc7QUFBQSxRQUNiO0FBQUEsTUFDRixXQUFXLEVBQUUsUUFBUSxnQkFBZ0IsRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLEtBQUs7QUFDbkUsWUFBSSxJQUFJLFVBQVUsSUFBSSxzQkFBc0IsQ0FBQyxHQUFHO0FBQzlDLGdCQUFNLEtBQUssT0FBTztBQUNsQixhQUFHLEtBQUssR0FBRztBQUFBLFFBQ2I7QUFBQSxNQUNGLFdBQVcsRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLEtBQUs7QUFDMUQsWUFBSSxJQUFJLGFBQWEsSUFBSSxvQkFBb0IsR0FBRztBQUM5QyxnQkFBTSxLQUFLLFFBQVE7QUFDbkIsYUFBRyxLQUFLLEdBQUc7QUFBQSxRQUNiO0FBQUEsTUFDRixXQUFXLEVBQUUsUUFBUSxPQUFPLEVBQUUsUUFBUSxLQUFLO0FBQ3pDLGNBQU0sUUFBUSxNQUFNLFdBQVc7QUFDL0IsaUJBQVMsUUFBUTtBQUNqQixXQUFHLFNBQVMsS0FBSztBQUFBLE1BQ25CO0FBQUEsSUFDRixDQUFDO0FBRUQscUJBQWlCLE9BQU8sRUFBRSx1QkFBdUIsU0FBUyxJQUFJLEVBQUUsWUFBWSxLQUFNLENBQUM7QUFHbkYsT0FBRyxVQUFVLE9BQU87QUFDcEIsT0FBRyxLQUFLLEdBQUc7QUFDWCxxQkFBaUI7QUFBQSxFQUNuQjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiXQp9Cg==
