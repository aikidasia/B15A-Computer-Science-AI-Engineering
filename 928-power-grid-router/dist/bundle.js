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

  // ../tmp/pf-build-phaser-shim-nhhQsX/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-nhhQsX/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio/GridAudio.ts
  var GridAudio = class {
    manager;
    humOsc1 = null;
    humOsc2 = null;
    humFilter = null;
    humGain = null;
    bgmStarted = false;
    loaded = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "pgr_muted_v1",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load({
          bgm: "assets/audio/bgm_grid.mp3",
          connect: "assets/audio/sfx_connect.wav",
          disconnect: "assets/audio/sfx_disconnect.wav",
          coil: "assets/audio/sfx_coil_tick.wav",
          phase: "assets/audio/sfx_phase_click.wav",
          surge: "assets/audio/sfx_surge_alarm.wav",
          win: "assets/audio/sfx_contract_win.wav",
          upgrade: "assets/audio/sfx_upgrade.wav",
          overload: "assets/audio/sfx_overload.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
        this.ensureTransformerHum();
      }
    }
    ensureTransformerHum() {
      if (this.humOsc1 || !this.manager.context || !this.manager.sfxGain) return;
      try {
        const ctx = this.manager.context;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc1.type = "sawtooth";
        osc1.frequency.value = 60;
        osc2.type = "triangle";
        osc2.frequency.value = 120;
        filter.type = "lowpass";
        filter.frequency.value = 220;
        filter.Q.value = 2.4;
        gain.gain.value = 1e-4;
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.manager.sfxGain);
        osc1.start();
        osc2.start();
        this.humOsc1 = osc1;
        this.humOsc2 = osc2;
        this.humFilter = filter;
        this.humGain = gain;
      } catch {
      }
    }
    /** Modulate dynamic transformer hum based on peak temperature (0..100) and grid load */
    updateTransformerHum(maxTemp, energized) {
      if (!this.humGain || !this.humOsc1 || !this.humOsc2 || !this.humFilter || !this.manager.context) {
        return;
      }
      const now = this.manager.context.currentTime;
      const t = Math.max(0, Math.min(1, maxTemp / 100));
      const targetGain = energized ? 0.018 + t * t * 0.16 : 1e-4;
      const baseFreq = 60 + t * 48;
      this.humGain.gain.setTargetAtTime(targetGain, now, 0.12);
      this.humOsc1.frequency.setTargetAtTime(baseFreq, now, 0.12);
      this.humOsc2.frequency.setTargetAtTime(baseFreq * 2, now, 0.12);
      this.humFilter.frequency.setTargetAtTime(200 + t * 900, now, 0.12);
    }
    play(key) {
      this.manager.unlock();
      this.manager.playSfx(key, { jitter: 0.04 });
    }
    toggleMute() {
      this.manager.toggleMute();
      return this.manager.isMuted();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/data/levels.ts
  var LEVELS = [
    {
      id: 1,
      code: "CONTRACT 01",
      name: "War of the Currents",
      subtitle: "200 km Wire \u2014 Discover why High-Voltage AC beats Low-Voltage DC",
      rewardFunding: 350,
      boardSpanKm: 280,
      targetEfficiency: 85,
      targetPhaseBalance: 0,
      holdSeconds: 4,
      threePhaseEnabled: false,
      surgesEnabled: false,
      isTutorial: true,
      introConceptIds: [],
      nodes: [
        {
          id: "dc1",
          kind: "plant_dc",
          label: "DC Dynamo (120V)",
          nx: 0.14,
          ny: 0.28,
          sourceVoltage: 120
        },
        {
          id: "ac1",
          kind: "plant_ac",
          label: "AC Turbine (120V)",
          nx: 0.14,
          ny: 0.72,
          sourceVoltage: 120
        },
        {
          id: "tx_up",
          kind: "transformer",
          label: "Step-Up Sub",
          nx: 0.34,
          ny: 0.72,
          primaryTurns: 1,
          secondaryTurns: 1,
          ratedKw: 40
        },
        {
          id: "tx_dn",
          kind: "transformer",
          label: "Step-Down Sub",
          nx: 0.7,
          ny: 0.52,
          primaryTurns: 1,
          secondaryTurns: 1,
          ratedKw: 40
        },
        {
          id: "home1",
          kind: "home",
          label: "Oakridge Homes",
          nx: 0.87,
          ny: 0.52,
          demandKw: 12,
          safeMinV: 100,
          safeMaxV: 145,
          phase: "A"
        }
      ]
    },
    {
      id: 2,
      code: "CONTRACT 02",
      name: "Valley Substation",
      subtitle: "400 km Corridor \u2014 Boost AC 50\xD7\u2013100\xD7 for Homes (120V) & Plaza (240V)",
      rewardFunding: 500,
      boardSpanKm: 480,
      targetEfficiency: 90,
      targetPhaseBalance: 0,
      holdSeconds: 6,
      threePhaseEnabled: false,
      surgesEnabled: false,
      introConceptIds: ["upgrades_materials"],
      nodes: [
        {
          id: "ac1",
          kind: "plant_ac",
          label: "River AC Plant (120V)",
          nx: 0.12,
          ny: 0.5,
          sourceVoltage: 120
        },
        {
          id: "tx_up",
          kind: "transformer",
          label: "Valley Step-Up",
          nx: 0.28,
          ny: 0.5,
          primaryTurns: 1,
          secondaryTurns: 10,
          ratedKw: 65
        },
        {
          id: "pylon1",
          kind: "pylon",
          label: "Ridge Pylon",
          nx: 0.52,
          ny: 0.5
        },
        {
          id: "tx_home",
          kind: "transformer",
          label: "North Step-Down",
          nx: 0.72,
          ny: 0.28,
          primaryTurns: 10,
          secondaryTurns: 1,
          ratedKw: 45
        },
        {
          id: "tx_biz",
          kind: "transformer",
          label: "Plaza Step-Down",
          nx: 0.72,
          ny: 0.72,
          primaryTurns: 10,
          secondaryTurns: 1,
          ratedKw: 55
        },
        {
          id: "home1",
          kind: "home",
          label: "Maple Homes (120V)",
          nx: 0.88,
          ny: 0.28,
          demandKw: 18,
          safeMinV: 100,
          safeMaxV: 145,
          phase: "A"
        },
        {
          id: "biz1",
          kind: "business",
          label: "Downtown Plaza (240V)",
          nx: 0.88,
          ny: 0.72,
          demandKw: 26,
          safeMinV: 200,
          safeMaxV: 270,
          phase: "B"
        }
      ]
    },
    {
      id: 3,
      code: "CONTRACT 03",
      name: "Tri-Phase Harbor",
      subtitle: "Balance Phases A, B, and C to cancel Neutral return current",
      rewardFunding: 650,
      boardSpanKm: 420,
      targetEfficiency: 88,
      targetPhaseBalance: 85,
      holdSeconds: 7,
      threePhaseEnabled: true,
      surgesEnabled: false,
      introConceptIds: ["three_phase"],
      nodes: [
        {
          id: "ac1",
          kind: "plant_ac",
          label: "Harbor 3-Phase (120V)",
          nx: 0.12,
          ny: 0.5,
          sourceVoltage: 120
        },
        {
          id: "tx_up",
          kind: "transformer",
          label: "Main Step-Up",
          nx: 0.29,
          ny: 0.5,
          primaryTurns: 1,
          secondaryTurns: 50,
          ratedKw: 90
        },
        {
          id: "pylon1",
          kind: "pylon",
          label: "Harbor Split Pylon",
          nx: 0.51,
          ny: 0.5
        },
        {
          id: "tx_n",
          kind: "transformer",
          label: "North Sub",
          nx: 0.71,
          ny: 0.22,
          primaryTurns: 50,
          secondaryTurns: 1,
          ratedKw: 45
        },
        {
          id: "tx_m",
          kind: "transformer",
          label: "Central Sub",
          nx: 0.71,
          ny: 0.5,
          primaryTurns: 25,
          secondaryTurns: 1,
          ratedKw: 45
        },
        {
          id: "tx_s",
          kind: "transformer",
          label: "South Sub",
          nx: 0.71,
          ny: 0.78,
          primaryTurns: 50,
          secondaryTurns: 1,
          ratedKw: 45
        },
        {
          id: "home1",
          kind: "home",
          label: "Bayview Homes",
          nx: 0.88,
          ny: 0.22,
          demandKw: 20,
          safeMinV: 100,
          safeMaxV: 145,
          phase: "A"
        },
        {
          id: "biz1",
          kind: "business",
          label: "Harbor Offices",
          nx: 0.88,
          ny: 0.5,
          demandKw: 20,
          safeMinV: 200,
          safeMaxV: 270,
          phase: "A"
        },
        {
          id: "home2",
          kind: "home",
          label: "South Docks Homes",
          nx: 0.88,
          ny: 0.78,
          demandKw: 20,
          safeMinV: 100,
          safeMaxV: 145,
          phase: "A"
        }
      ],
      initialCables: [
        ["ac1", "tx_up"],
        ["tx_up", "pylon1"],
        ["pylon1", "tx_n"],
        ["pylon1", "tx_m"],
        ["pylon1", "tx_s"],
        ["tx_n", "home1"],
        ["tx_m", "biz1"],
        ["tx_s", "home2"]
      ]
    },
    {
      id: 4,
      code: "CONTRACT 04",
      name: "Foundry Ridge",
      subtitle: "Survive Industrial Surge Spikes without overheating transformers",
      rewardFunding: 850,
      boardSpanKm: 520,
      targetEfficiency: 88,
      targetPhaseBalance: 80,
      holdSeconds: 12,
      threePhaseEnabled: true,
      surgesEnabled: true,
      introConceptIds: ["industrial_surge"],
      nodes: [
        {
          id: "ac1",
          kind: "plant_ac",
          label: "Hydro 3-Phase (240V)",
          nx: 0.11,
          ny: 0.5,
          sourceVoltage: 240
        },
        {
          id: "tx_up",
          kind: "transformer",
          label: "Primary Step-Up",
          nx: 0.28,
          ny: 0.5,
          primaryTurns: 1,
          secondaryTurns: 50,
          ratedKw: 95
        },
        {
          id: "pylon1",
          kind: "pylon",
          label: "Summit Tower",
          nx: 0.5,
          ny: 0.5
        },
        {
          id: "tx_top",
          kind: "transformer",
          label: "Town Sub",
          nx: 0.7,
          ny: 0.24,
          primaryTurns: 100,
          secondaryTurns: 1,
          ratedKw: 50
        },
        {
          id: "tx_mid",
          kind: "transformer",
          label: "Commerce Sub",
          nx: 0.7,
          ny: 0.5,
          primaryTurns: 50,
          secondaryTurns: 1,
          ratedKw: 55
        },
        {
          id: "tx_ind",
          kind: "transformer",
          label: "Foundry Sub",
          nx: 0.7,
          ny: 0.78,
          primaryTurns: 25,
          secondaryTurns: 1,
          ratedKw: 65
        },
        {
          id: "home1",
          kind: "home",
          label: "Hillside Homes",
          nx: 0.88,
          ny: 0.24,
          demandKw: 22,
          safeMinV: 100,
          safeMaxV: 145,
          phase: "A"
        },
        {
          id: "biz1",
          kind: "business",
          label: "Tech Park",
          nx: 0.88,
          ny: 0.5,
          demandKw: 24,
          safeMinV: 200,
          safeMaxV: 270,
          phase: "B"
        },
        {
          id: "ind1",
          kind: "industrial",
          label: "Steel Foundry",
          nx: 0.88,
          ny: 0.78,
          demandKw: 26,
          safeMinV: 420,
          safeMaxV: 540,
          phase: "B",
          canSurge: true,
          surgeMultiplier: 1.75,
          surgeIntervalSec: 11,
          surgeDurationSec: 5
        }
      ],
      initialCables: [
        ["ac1", "tx_up"],
        ["tx_up", "pylon1"]
      ]
    },
    {
      id: 5,
      code: "CONTRACT 05",
      name: "Metro Grid Master",
      subtitle: "Full regional 3-phase grid with staggered industrial surges",
      rewardFunding: 1200,
      boardSpanKm: 600,
      targetEfficiency: 90,
      targetPhaseBalance: 85,
      holdSeconds: 15,
      threePhaseEnabled: true,
      surgesEnabled: true,
      introConceptIds: [],
      nodes: [
        {
          id: "ac1",
          kind: "plant_ac",
          label: "Metro Turbine (240V)",
          nx: 0.1,
          ny: 0.5,
          sourceVoltage: 240
        },
        {
          id: "tx_up",
          kind: "transformer",
          label: "HV Trunk Step-Up",
          nx: 0.26,
          ny: 0.5,
          primaryTurns: 1,
          secondaryTurns: 100,
          ratedKw: 135
        },
        {
          id: "pylon_n",
          kind: "pylon",
          label: "North Corridor",
          nx: 0.47,
          ny: 0.3
        },
        {
          id: "pylon_s",
          kind: "pylon",
          label: "South Corridor",
          nx: 0.47,
          ny: 0.7
        },
        {
          id: "tx_1",
          kind: "transformer",
          label: "Suburbs Sub",
          nx: 0.69,
          ny: 0.18,
          primaryTurns: 100,
          secondaryTurns: 1,
          ratedKw: 55
        },
        {
          id: "tx_2",
          kind: "transformer",
          label: "Midtown Sub",
          nx: 0.69,
          ny: 0.4,
          primaryTurns: 100,
          secondaryTurns: 1,
          ratedKw: 65
        },
        {
          id: "tx_3",
          kind: "transformer",
          label: "Robotics Sub",
          nx: 0.69,
          ny: 0.62,
          primaryTurns: 50,
          secondaryTurns: 1,
          ratedKw: 75
        },
        {
          id: "tx_4",
          kind: "transformer",
          label: "Smelter Sub",
          nx: 0.69,
          ny: 0.84,
          primaryTurns: 50,
          secondaryTurns: 1,
          ratedKw: 75
        },
        {
          id: "home1",
          kind: "home",
          label: "Westview Homes",
          nx: 0.88,
          ny: 0.18,
          demandKw: 24,
          safeMinV: 100,
          safeMaxV: 145,
          phase: "A"
        },
        {
          id: "biz1",
          kind: "business",
          label: "Metro Center",
          nx: 0.88,
          ny: 0.4,
          demandKw: 28,
          safeMinV: 200,
          safeMaxV: 270,
          phase: "A"
        },
        {
          id: "ind1",
          kind: "industrial",
          label: "Robotics Plant",
          nx: 0.88,
          ny: 0.62,
          demandKw: 28,
          safeMinV: 420,
          safeMaxV: 540,
          phase: "B",
          canSurge: true,
          surgeMultiplier: 1.65,
          surgeIntervalSec: 12,
          surgeDurationSec: 4.5
        },
        {
          id: "ind2",
          kind: "industrial",
          label: "Arc Smelter",
          nx: 0.88,
          ny: 0.84,
          demandKw: 30,
          safeMinV: 420,
          safeMaxV: 540,
          phase: "B",
          canSurge: true,
          surgeMultiplier: 1.75,
          surgeIntervalSec: 16,
          surgeDurationSec: 4.5
        }
      ],
      initialCables: [
        ["ac1", "tx_up"],
        ["tx_up", "pylon_n"],
        ["tx_up", "pylon_s"]
      ]
    }
  ];
  var CABLE_TIERS = [
    { tier: 0, name: "Standard Copper Wire", ohmPerKm: 5e-3, cost: 0, desc: "Baseline transmission wire (0.005 \u03A9/km)." },
    { tier: 1, name: "ACSR Aluminum-Steel Core", ohmPerKm: 25e-4, cost: 300, desc: "Real high-voltage grid standard \u2014 cuts wire resistance by 50%!" },
    { tier: 2, name: "Super-Alloy Conductor", ohmPerKm: 1e-3, cost: 650, desc: "Ultra-low resistance lines \u2014 slashes I\xB2R heat loss by 80%!" }
  ];
  var TRANSFORMER_TIERS = [
    { tier: 0, name: "Air-Cooled Iron Core", mult: 1, cost: 0, desc: "Standard substation thermal rating (1.0\xD7 capacity)." },
    { tier: 1, name: "Oil-Cooled Substation", mult: 1.6, cost: 350, desc: "Circulating mineral oil boosts surge capacity by +60% and cools faster." },
    { tier: 2, name: "Cryo-Stabilized Core", mult: 2.3, cost: 750, desc: "Industrial-grade cooling (+130% capacity) built for Metro surges." }
  ];
  var RATIO_PRESETS = [
    { label: "1 : 1", n1: 1, n2: 1 },
    { label: "1 : 10 \u2191", n1: 1, n2: 10 },
    { label: "1 : 50 \u2191", n1: 1, n2: 50 },
    { label: "1 : 100 \u2191", n1: 1, n2: 100 },
    { label: "10 : 1 \u2193", n1: 10, n2: 1 },
    { label: "25 : 1 \u2193", n1: 25, n2: 1 },
    { label: "50 : 1 \u2193", n1: 50, n2: 1 },
    { label: "100 : 1 \u2193", n1: 100, n2: 1 },
    { label: "200 : 1 \u2193", n1: 200, n2: 1 }
  ];

  // src/scenes/GridScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var PHASE_COLORS = {
    A: 16498468,
    // Amber
    B: 2282478,
    // Cyan
    C: 15235577
    // Magenta
  };
  var GridScene = class extends import_phaser.default.Scene {
    sim;
    callbacks;
    bgTile;
    cableGfx;
    pulseGfx;
    waveGfx;
    dragGfx;
    nodeVisuals = /* @__PURE__ */ new Map();
    cableLabels = [];
    selectedNodeId = null;
    dragFromNodeId = null;
    dragPointerX = 0;
    dragPointerY = 0;
    animTime = 0;
    isPaused = false;
    resizeHandler;
    constructor() {
      super({ key: "GridScene" });
    }
    bindContext(sim, callbacks) {
      this.sim = sim;
      this.callbacks = callbacks;
    }
    setPaused(paused) {
      this.isPaused = paused;
    }
    preload() {
      this.load.image("bg_grid", "assets/backgrounds/grid_blueprint.png");
      this.load.image("plant_dc", "assets/sprites/plant_dc.png");
      this.load.image("plant_ac", "assets/sprites/plant_ac.png");
      this.load.image("transformer", "assets/sprites/transformer.png");
      this.load.image("home", "assets/sprites/home_zone.png");
      this.load.image("business", "assets/sprites/business_zone.png");
      this.load.image("industrial", "assets/sprites/industrial_zone.png");
      this.load.image("pylon", "assets/sprites/pylon.png");
    }
    create() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.bgTile = this.add.tileSprite(0, 0, w, h, "bg_grid").setOrigin(0, 0).setDepth(0);
      this.waveGfx = this.add.graphics().setDepth(2);
      this.cableGfx = this.add.graphics().setDepth(5);
      this.pulseGfx = this.add.graphics().setDepth(6);
      this.dragGfx = this.add.graphics().setDepth(25);
      this.rebuildBoardNodes();
      this.input.on("pointermove", (p) => {
        if (this.dragFromNodeId) {
          this.dragPointerX = p.x;
          this.dragPointerY = p.y;
        }
      });
      this.input.on("pointerup", (p) => {
        if (this.dragFromNodeId) {
          const targetId = this.findNodeAt(p.x, p.y);
          if (targetId && targetId !== this.dragFromNodeId) {
            const res = this.sim.toggleCable(this.dragFromNodeId, targetId);
            this.callbacks.onCableToggled(res);
            this.selectedNodeId = null;
            this.callbacks.onSelectNode(null);
          }
          this.dragFromNodeId = null;
          this.dragGfx.clear();
        }
      });
      this.input.on("pointerdown", (p) => {
        this.callbacks.onFirstGesture();
        const hitNode = this.findNodeAt(p.x, p.y);
        if (hitNode) return;
        const hitCable = this.findCableAt(p.x, p.y);
        if (hitCable) {
          this.sim.removeCableById(hitCable);
          this.callbacks.onCableToggled("removed");
          return;
        }
        if (this.selectedNodeId) {
          this.selectedNodeId = null;
          this.callbacks.onSelectNode(null);
        }
      });
      this.resizeHandler = () => this.layoutBoard();
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.layoutBoard();
    }
    rebuildBoardNodes() {
      for (const v of this.nodeVisuals.values()) {
        v.container.destroy(true);
      }
      this.nodeVisuals.clear();
      this.selectedNodeId = null;
      this.dragFromNodeId = null;
      if (!this.sim || !this.add) return;
      for (const node of this.sim.nodes.values()) {
        const container = this.add.container(0, 0).setDepth(12);
        const ring = this.add.graphics();
        const sprite = this.add.image(0, 0, node.kind).setOrigin(0.5, 0.5);
        const titleText = this.add.text(0, 44, node.label, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: "13px",
          fontStyle: "bold",
          color: "#eef4ff",
          backgroundColor: "rgba(7, 13, 32, 0.82)",
          padding: { x: 6, y: 2 },
          align: "center"
        }).setOrigin(0.5, 0);
        const badgeText = this.add.text(0, -44, "", {
          fontFamily: '"Space Mono", monospace',
          fontSize: "11px",
          fontStyle: "bold",
          color: "#fbbf24",
          backgroundColor: "rgba(7, 13, 32, 0.88)",
          padding: { x: 5, y: 2 },
          align: "center"
        }).setOrigin(0.5, 1);
        const statusText = this.add.text(0, 62, "", {
          fontFamily: '"Space Mono", monospace',
          fontSize: "11px",
          color: "#34d399",
          backgroundColor: "rgba(7, 13, 32, 0.82)",
          padding: { x: 4, y: 1 },
          align: "center"
        }).setOrigin(0.5, 0);
        container.add([ring, sprite, titleText, badgeText, statusText]);
        sprite.setInteractive({ useHandCursor: true });
        sprite.on("pointerdown", (p) => {
          this.callbacks.onFirstGesture();
          this.handleNodePointerDown(node.id, p);
        });
        this.nodeVisuals.set(node.id, {
          id: node.id,
          container,
          sprite,
          ring,
          titleText,
          badgeText,
          statusText,
          worldX: 0,
          worldY: 0
        });
      }
      this.layoutBoard();
    }
    handleNodePointerDown(nodeId, p) {
      const node = this.sim.nodes.get(nodeId);
      if (!node) return;
      this.dragFromNodeId = nodeId;
      this.dragPointerX = p.x;
      this.dragPointerY = p.y;
      if (this.selectedNodeId && this.selectedNodeId !== nodeId) {
        const res = this.sim.toggleCable(this.selectedNodeId, nodeId);
        this.callbacks.onCableToggled(res);
        this.selectedNodeId = null;
        this.callbacks.onSelectNode(null);
        return;
      }
      if (this.selectedNodeId === nodeId && this.sim.level.threePhaseEnabled && this.sim.isLoad(node.kind)) {
        this.sim.cycleLoadPhase(nodeId);
      }
      this.selectedNodeId = nodeId;
      this.callbacks.onSelectNode(node);
    }
    findNodeAt(x, y) {
      const hitRadius = this.getNodeScale() * 145;
      for (const v of this.nodeVisuals.values()) {
        if (Math.hypot(x - v.worldX, y - v.worldY) <= hitRadius) {
          return v.id;
        }
      }
      return null;
    }
    findCableAt(x, y) {
      const threshold = 16;
      for (const c of this.sim.cables) {
        const a = this.nodeVisuals.get(c.from);
        const b = this.nodeVisuals.get(c.to);
        if (!a || !b) continue;
        const dist = this.pointToSegmentDist(x, y, a.worldX, a.worldY, b.worldX, b.worldY);
        if (dist <= threshold) {
          return c.id;
        }
      }
      return null;
    }
    pointToSegmentDist(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1) return Math.hypot(px - x1, py - y1);
      let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
      t = Math.max(0.12, Math.min(0.88, t));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }
    getNodeScale() {
      const minDim = Math.min(this.scale.width, this.scale.height);
      if (minDim < 440) return 0.22;
      if (minDim < 620) return 0.27;
      return 0.31;
    }
    layoutBoard() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (this.bgTile) {
        this.bgTile.setSize(w, h);
      }
      const isPortrait = h > w * 1.05;
      const isShortLandscape = !isPortrait && h <= 460;
      const topStackEl = document.getElementById("top-stack");
      const measuredTop = topStackEl ? Math.ceil(topStackEl.getBoundingClientRect().bottom) : 0;
      const isTut = Boolean(this.sim?.level?.isTutorial);
      const fallbackTop = isPortrait ? isTut ? 285 : 210 : isTut ? 162 : 112;
      const topPad = Math.max(fallbackTop, measuredTop + 34);
      const bottomPad = isShortLandscape ? 46 : isPortrait ? 105 : 74;
      const sidePad = isPortrait ? Math.max(48, w * 0.12) : Math.max(42, w * 0.06);
      const playW = Math.max(160, w - sidePad * 2);
      const playH = Math.max(120, h - topPad - bottomPad);
      const scale = isShortLandscape ? 0.19 : this.getNodeScale();
      const labelOffset = Math.round(scale * 135);
      for (const v of this.nodeVisuals.values()) {
        const node = this.sim.nodes.get(v.id);
        if (!node) continue;
        if (isPortrait) {
          v.worldX = sidePad + node.ny * playW;
          v.worldY = topPad + node.nx * playH;
        } else {
          v.worldX = sidePad + node.nx * playW;
          v.worldY = topPad + node.ny * playH;
        }
        v.container.setPosition(v.worldX, v.worldY);
        v.sprite.setScale(scale);
        v.titleText.setPosition(0, labelOffset);
        v.statusText.setPosition(0, labelOffset + 18);
        v.badgeText.setPosition(0, -labelOffset);
        v.titleText.setFontSize(w < 680 ? "11px" : "13px");
        v.badgeText.setFontSize(w < 680 ? "10px" : "11px");
        v.statusText.setFontSize(w < 680 ? "10px" : "11px");
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.animTime += dt;
      if (!this.isPaused && this.sim) {
        this.sim.step(dt);
      }
      this.drawAmbientSineWaves();
      this.drawCablesAndPulses();
      this.drawNodeVisuals();
      this.drawDragPreview();
    }
    drawAmbientSineWaves() {
      this.waveGfx.clear();
      const w = this.scale.width;
      const h = this.scale.height;
      const cy = h * 0.52;
      const amp = Math.min(36, h * 0.06);
      const phases = [
        { offset: 0, color: 16498468 },
        { offset: 2 * Math.PI / 3, color: 2282478 },
        { offset: 4 * Math.PI / 3, color: 15235577 }
      ];
      for (const p of phases) {
        this.waveGfx.lineStyle(1.5, p.color, 0.12);
        this.waveGfx.beginPath();
        for (let x = 0; x <= w; x += 18) {
          const y = cy + Math.sin(x * 0.012 - this.animTime * 2.4 + p.offset) * amp;
          if (x === 0) this.waveGfx.moveTo(x, y);
          else this.waveGfx.lineTo(x, y);
        }
        this.waveGfx.strokePath();
      }
    }
    drawCablesAndPulses() {
      this.cableGfx.clear();
      this.pulseGfx.clear();
      while (this.cableLabels.length < this.sim.cables.length) {
        const txt = this.add.text(0, 0, "", {
          fontFamily: '"Space Mono", monospace',
          fontSize: "10px",
          color: "#e2e8f0",
          backgroundColor: "rgba(7, 13, 32, 0.86)",
          padding: { x: 4, y: 1 },
          align: "center"
        }).setOrigin(0.5, 0.5).setDepth(16);
        this.cableLabels.push(txt);
      }
      for (let i = this.sim.cables.length; i < this.cableLabels.length; i++) {
        this.cableLabels[i].setVisible(false);
      }
      for (let i = 0; i < this.sim.cables.length; i++) {
        const c = this.sim.cables[i];
        const a = this.nodeVisuals.get(c.from);
        const b = this.nodeVisuals.get(c.to);
        if (!a || !b) continue;
        const isHot = c.heatRatio > 0.35;
        const isOverload = c.heatRatio > 0.72;
        let lineColor = 4674921;
        if (c.powerType !== "NONE") {
          if (isOverload) {
            lineColor = 15680580;
          } else if (isHot) {
            lineColor = 16347926;
          } else if (c.phase !== "ALL") {
            lineColor = PHASE_COLORS[c.phase];
          } else if (c.powerType === "AC") {
            lineColor = c.voltageV >= 1e3 ? 2282478 : 3718648;
          } else {
            lineColor = 16498468;
          }
        }
        const glowAlpha = isOverload ? 0.38 + Math.sin(this.animTime * 10) * 0.2 : c.powerType !== "NONE" ? 0.25 : 0.08;
        this.cableGfx.lineStyle(isOverload ? 12 : 9, lineColor, glowAlpha);
        this.cableGfx.lineBetween(a.worldX, a.worldY, b.worldX, b.worldY);
        this.cableGfx.lineStyle(3.5, lineColor, c.powerType !== "NONE" ? 0.95 : 0.45);
        this.cableGfx.lineBetween(a.worldX, a.worldY, b.worldX, b.worldY);
        if (c.powerType !== "NONE" && c.powerThroughKw > 0.1) {
          const distPx = Math.hypot(b.worldX - a.worldX, b.worldY - a.worldY);
          const pulseCount = Math.max(2, Math.floor(distPx / 48));
          const speed = 0.45 + Math.min(1.8, c.currentA / 40);
          for (let p = 0; p < pulseCount; p++) {
            const t = (p / pulseCount + this.animTime * speed) % 1;
            const px = a.worldX + (b.worldX - a.worldX) * t;
            const py = a.worldY + (b.worldY - a.worldY) * t;
            this.pulseGfx.fillStyle(isOverload ? 16708338 : 16777215, 0.92);
            this.pulseGfx.fillCircle(px, py, isOverload ? 4.2 : 3.2);
          }
        }
        const mx = (a.worldX + b.worldX) * 0.5;
        const my = (a.worldY + b.worldY) * 0.5;
        const lbl = this.cableLabels[i];
        lbl.setVisible(true);
        lbl.setPosition(mx, my);
        if (c.powerType !== "NONE") {
          const vStr = c.voltageV >= 1e3 ? `${(c.voltageV / 1e3).toFixed(1)}kV` : `${Math.round(c.voltageV)}V`;
          const lossStr = c.heatLossKw >= 0.5 ? ` -${c.heatLossKw.toFixed(1)}kW` : "";
          lbl.setText(`${c.distanceKm}km \xB7 ${vStr} \xB7 ${Math.round(c.currentA)}A${lossStr}`);
          lbl.setColor(isOverload ? "#fca5a5" : isHot ? "#fdba74" : "#e0f2fe");
        } else {
          lbl.setText(`${c.distanceKm} km`);
          lbl.setColor("#94a3b8");
        }
      }
    }
    drawNodeVisuals() {
      const scale = this.getNodeScale();
      const ringR = scale * 145;
      for (const v of this.nodeVisuals.values()) {
        const node = this.sim.nodes.get(v.id);
        if (!node) continue;
        v.ring.clear();
        const isSelected = this.selectedNodeId === node.id;
        let tutHighlight = false;
        if (this.sim.level.isTutorial) {
          const step = this.sim.metrics.tutorialStep;
          if (step === 0 && (node.id === "dc1" || node.id === "home1")) tutHighlight = true;
          if (step === 1 && (node.id === "ac1" || node.id === "tx_up")) tutHighlight = true;
          if (step === 2 && (node.id === "tx_dn" || node.id === "home1")) tutHighlight = true;
        }
        const isDanger = node.status === "overheat" || node.status === "overvolt" || node.status === "dc_blocked" || node.temperature >= 65;
        if (isDanger) {
          const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 9);
          v.ring.lineStyle(4, 15680580, 0.55 + pulse * 0.45);
          v.ring.strokeCircle(0, 0, ringR + 4 + pulse * 5);
          v.sprite.setTint(16739179);
        } else if (node.surgeActive || node.surgeWarning) {
          const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 11);
          v.ring.lineStyle(4, 16347926, 0.55 + pulse * 0.45);
          v.ring.strokeCircle(0, 0, ringR + 5 + pulse * 5);
          v.sprite.clearTint();
        } else if (isSelected) {
          v.ring.lineStyle(3.5, 2282478, 0.95);
          v.ring.strokeCircle(0, 0, ringR + 4);
          v.sprite.clearTint();
        } else if (tutHighlight) {
          const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 5);
          v.ring.lineStyle(3, 16498468, 0.45 + pulse * 0.5);
          v.ring.strokeCircle(0, 0, ringR + 3 + pulse * 6);
          v.sprite.clearTint();
        } else {
          v.sprite.clearTint();
        }
        if (this.sim.level.threePhaseEnabled && this.sim.isLoad(node.kind) && node.phase) {
          v.ring.lineStyle(2.5, PHASE_COLORS[node.phase], 0.85);
          v.ring.strokeCircle(0, 0, ringR - 2);
        }
        if (node.kind === "transformer") {
          const n1 = node.primaryTurns ?? 1;
          const n2 = node.secondaryTurns ?? 1;
          const tempStr = node.temperature > 5 ? ` \xB7 ${Math.round(node.temperature)}%\u{1F525}` : "";
          v.badgeText.setText(`${n1}:${n2}${tempStr}`);
          v.badgeText.setColor(node.temperature >= 65 ? "#f87171" : "#fbbf24");
        } else if (this.sim.isLoad(node.kind)) {
          const phTag = this.sim.level.threePhaseEnabled ? `[${node.phase ?? "A"}] ` : "";
          const surgeTag = node.surgeActive ? " SURGE!" : "";
          v.badgeText.setText(`${phTag}${Math.round(node.demandNowKw)}kW${surgeTag}`);
          v.badgeText.setColor(node.surgeActive ? "#fb923c" : "#22d3ee");
        } else if (this.sim.isPlant(node.kind)) {
          v.badgeText.setText(`${node.powerType} ${node.sourceVoltage}V`);
          v.badgeText.setColor(node.kind === "plant_ac" ? "#22d3ee" : "#fbbf24");
        } else {
          v.badgeText.setText(node.voltageOut > 0 ? `${Math.round(node.voltageOut)}V` : "PYLON");
          v.badgeText.setColor("#94a3b8");
        }
        if (node.status === "ok" && this.sim.isLoad(node.kind)) {
          v.statusText.setText(node.statusMsg);
          v.statusText.setColor("#34d399");
        } else if (node.status === "overvolt" || node.status === "dc_blocked" || node.status === "overheat") {
          v.statusText.setText(node.statusMsg);
          v.statusText.setColor("#f87171");
        } else if (node.status === "undervolt") {
          v.statusText.setText(node.statusMsg);
          v.statusText.setColor("#fbbf24");
        } else if (node.kind === "transformer" && node.voltageOut > 0) {
          const vStr = node.voltageOut >= 1e3 ? `${(node.voltageOut / 1e3).toFixed(1)}kV Out` : `${Math.round(node.voltageOut)}V Out`;
          v.statusText.setText(vStr);
          v.statusText.setColor("#38bdf8");
        } else {
          v.statusText.setText("");
        }
      }
    }
    drawDragPreview() {
      this.dragGfx.clear();
      if (!this.dragFromNodeId) return;
      const from = this.nodeVisuals.get(this.dragFromNodeId);
      if (!from) return;
      this.dragGfx.lineStyle(3, 16498468, 0.85);
      this.dragGfx.lineBetween(from.worldX, from.worldY, this.dragPointerX, this.dragPointerY);
      this.dragGfx.fillStyle(2282478, 0.9);
      this.dragGfx.fillCircle(this.dragPointerX, this.dragPointerY, 5);
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/sim/GridSim.ts
  var GridSim = class extends eventemitter3_default {
    level;
    nodes = /* @__PURE__ */ new Map();
    cables = [];
    upgrades = { cableTier: 0, transformerTier: 0 };
    metrics;
    /** Tracks whether player has witnessed DC heat loss in Tutorial Step 1 */
    tutorialSawDcHeat = false;
    tutorialSawStepUp = false;
    elapsedSec = 0;
    constructor(level, upgrades) {
      super();
      this.level = level;
      this.upgrades = { ...upgrades };
      this.metrics = this.createEmptyMetrics();
      this.loadLevel(level, upgrades);
    }
    createEmptyMetrics() {
      return {
        totalGeneratedKw: 0,
        totalDeliveredKw: 0,
        totalDemandKw: 0,
        totalHeatLossKw: 0,
        efficiencyPct: 0,
        phaseKw: { A: 0, B: 0, C: 0 },
        phaseCurrentA: { A: 0, B: 0, C: 0 },
        neutralCurrentA: 0,
        phaseBalancePct: 100,
        maxTransformerTemp: 0,
        allLoadsSafe: false,
        anySurgeWarning: false,
        anySurgeActive: false,
        surgeCountdownSec: 0,
        thermalTripped: false,
        trippedNodeName: "",
        holdProgressSec: 0,
        contractComplete: false,
        tutorialStep: 0
      };
    }
    loadLevel(level, upgrades) {
      this.level = level;
      this.upgrades = { ...upgrades };
      this.nodes.clear();
      this.cables = [];
      this.elapsedSec = 0;
      this.tutorialSawDcHeat = false;
      this.tutorialSawStepUp = false;
      this.metrics = this.createEmptyMetrics();
      this.metrics.tutorialStep = level.isTutorial ? 0 : 3;
      for (const cfg of level.nodes) {
        this.nodes.set(cfg.id, {
          ...cfg,
          powerType: "NONE",
          voltageIn: 0,
          voltageOut: cfg.sourceVoltage ?? 0,
          currentA: 0,
          deliveredKw: 0,
          demandNowKw: cfg.demandKw ?? 0,
          status: "idle",
          statusMsg: "",
          temperature: 0,
          surgeTimer: cfg.surgeIntervalSec ? cfg.surgeIntervalSec * 0.65 : 0,
          surgeWarning: false,
          surgeActive: false
        });
      }
      if (level.initialCables) {
        for (const [a, b] of level.initialCables) {
          this.addCableInternal(a, b);
        }
      }
      this.recomputeElectricalFlow(0);
      this.emit("cableChanged");
      this.emit("updated");
    }
    setUpgrades(upgrades) {
      this.upgrades = { ...upgrades };
      this.recomputeElectricalFlow(0);
      this.emit("updated");
    }
    toggleCable(fromId, toId) {
      if (fromId === toId) return "invalid";
      if (!this.nodes.has(fromId) || !this.nodes.has(toId)) return "invalid";
      const existingIdx = this.cables.findIndex(
        (c) => c.from === fromId && c.to === toId || c.from === toId && c.to === fromId
      );
      if (existingIdx >= 0) {
        this.cables.splice(existingIdx, 1);
        this.recomputeElectricalFlow(0);
        this.emit("cableChanged");
        this.emit("updated");
        return "removed";
      }
      this.addCableInternal(fromId, toId);
      this.recomputeElectricalFlow(0);
      this.emit("cableChanged");
      this.emit("updated");
      return "added";
    }
    removeCableById(cableId) {
      const idx = this.cables.findIndex((c) => c.id === cableId);
      if (idx < 0) return false;
      this.cables.splice(idx, 1);
      this.recomputeElectricalFlow(0);
      this.emit("cableChanged");
      this.emit("updated");
      return true;
    }
    clearAllCables() {
      this.cables = [];
      this.metrics.holdProgressSec = 0;
      this.metrics.thermalTripped = false;
      for (const node of this.nodes.values()) {
        node.temperature = 0;
      }
      this.recomputeElectricalFlow(0);
      this.emit("cableChanged");
      this.emit("updated");
    }
    addCableInternal(fromId, toId) {
      const a = this.nodes.get(fromId);
      const b = this.nodes.get(toId);
      if (!a || !b) return;
      const dx = a.nx - b.nx;
      const dy = (a.ny - b.ny) * 0.62;
      const normDist = Math.hypot(dx, dy);
      const distanceKm = Math.max(15, Math.round(normDist * this.level.boardSpanKm));
      this.cables.push({
        id: `${fromId}__${toId}`,
        from: fromId,
        to: toId,
        distanceKm,
        powerType: "NONE",
        voltageV: 0,
        currentA: 0,
        resistanceOhm: 0,
        powerThroughKw: 0,
        heatLossKw: 0,
        heatRatio: 0,
        phase: "ALL"
      });
    }
    setTransformerRatio(nodeId, primaryTurns, secondaryTurns) {
      const node = this.nodes.get(nodeId);
      if (!node || node.kind !== "transformer") return;
      node.primaryTurns = Math.max(1, primaryTurns);
      node.secondaryTurns = Math.max(1, secondaryTurns);
      this.recomputeElectricalFlow(0);
      this.emit("updated");
    }
    setLoadPhase(nodeId, phase) {
      const node = this.nodes.get(nodeId);
      if (!node || !this.isLoad(node.kind)) return;
      node.phase = phase;
      this.recomputeElectricalFlow(0);
      this.emit("updated");
    }
    cycleLoadPhase(nodeId) {
      const node = this.nodes.get(nodeId);
      if (!node || !this.isLoad(node.kind)) return null;
      const order = ["A", "B", "C"];
      const cur = node.phase ?? "A";
      const next = order[(order.indexOf(cur) + 1) % order.length];
      this.setLoadPhase(nodeId, next);
      return next;
    }
    isLoad(kind) {
      return kind === "home" || kind === "business" || kind === "industrial";
    }
    isPlant(kind) {
      return kind === "plant_dc" || kind === "plant_ac";
    }
    step(dt) {
      if (this.metrics.contractComplete || this.metrics.thermalTripped) return;
      const clampedDt = Math.min(dt, 0.25);
      this.elapsedSec += clampedDt;
      if (this.level.surgesEnabled) {
        let anyWarn = false;
        let anyAct = false;
        let minCountdown = 999;
        for (const node of this.nodes.values()) {
          if (!node.canSurge || !node.surgeIntervalSec || !node.surgeDurationSec) continue;
          const prevWarn = node.surgeWarning;
          const prevAct = node.surgeActive;
          node.surgeTimer -= clampedDt;
          if (node.surgeActive) {
            if (node.surgeTimer <= 0) {
              node.surgeActive = false;
              node.surgeWarning = false;
              node.surgeTimer = node.surgeIntervalSec;
            }
          } else {
            if (node.surgeTimer <= 0) {
              node.surgeActive = true;
              node.surgeWarning = false;
              node.surgeTimer = node.surgeDurationSec;
              if (!prevAct) {
                this.emit("surgeStarted", node.label);
              }
            } else if (node.surgeTimer <= 3.5) {
              node.surgeWarning = true;
              minCountdown = Math.min(minCountdown, node.surgeTimer);
              if (!prevWarn) {
                this.emit("surgeWarning", node.label);
              }
            } else {
              node.surgeWarning = false;
            }
          }
          if (node.surgeWarning) anyWarn = true;
          if (node.surgeActive) anyAct = true;
        }
        this.metrics.anySurgeWarning = anyWarn;
        this.metrics.anySurgeActive = anyAct;
        this.metrics.surgeCountdownSec = anyWarn ? Math.max(0, minCountdown) : 0;
      }
      this.recomputeElectricalFlow(clampedDt);
      if (this.level.isTutorial && this.metrics.tutorialStep < 3) {
        this.checkTutorialProgress();
      }
      const meetsEff = this.metrics.efficiencyPct >= this.level.targetEfficiency;
      const meetsPhase = !this.level.threePhaseEnabled || this.metrics.phaseBalancePct >= this.level.targetPhaseBalance;
      const meetsAll = this.metrics.allLoadsSafe && this.metrics.totalDeliveredKw > 0 && meetsEff && meetsPhase && !this.metrics.thermalTripped;
      if (meetsAll) {
        this.metrics.holdProgressSec = Math.min(
          this.level.holdSeconds,
          this.metrics.holdProgressSec + clampedDt
        );
        if (this.metrics.holdProgressSec >= this.level.holdSeconds) {
          this.metrics.contractComplete = true;
          this.emit("contractComplete");
        }
      } else {
        this.metrics.holdProgressSec = Math.max(0, this.metrics.holdProgressSec - clampedDt * 1.5);
      }
      this.emit("updated");
    }
    checkTutorialProgress() {
      const dcNode = this.nodes.get("dc1");
      const acNode = this.nodes.get("ac1");
      const txUp = this.nodes.get("tx_up");
      const home = this.nodes.get("home1");
      if (this.metrics.tutorialStep === 0 && dcNode && home) {
        const dcConnected = home.powerType === "DC" && this.metrics.totalHeatLossKw >= 4;
        if (dcConnected && !this.tutorialSawDcHeat) {
          this.tutorialSawDcHeat = true;
          this.metrics.tutorialStep = 1;
          this.emit("tutorialAdvance", 1);
          this.emit("conceptTrigger", "dc_heat_loss");
        }
      }
      if (this.metrics.tutorialStep === 1 && acNode && txUp) {
        const ratio = (txUp.secondaryTurns ?? 1) / (txUp.primaryTurns ?? 1);
        if (txUp.powerType === "AC" && ratio >= 10 && !this.tutorialSawStepUp) {
          this.tutorialSawStepUp = true;
          this.metrics.tutorialStep = 2;
          this.emit("tutorialAdvance", 2);
          this.emit("conceptTrigger", "step_down_safety");
        }
      }
      if (this.metrics.tutorialStep === 2 && home) {
        if (home.powerType === "AC" && home.status === "ok" && this.metrics.efficiencyPct >= this.level.targetEfficiency) {
          this.metrics.tutorialStep = 3;
          this.emit("tutorialAdvance", 3);
        }
      }
    }
    recomputeElectricalFlow(dt) {
      let totalDemand = 0;
      for (const node of this.nodes.values()) {
        node.powerType = "NONE";
        node.voltageIn = 0;
        node.voltageOut = this.isPlant(node.kind) ? node.sourceVoltage ?? 120 : 0;
        node.currentA = 0;
        node.deliveredKw = 0;
        node.status = "idle";
        node.statusMsg = "";
        if (this.isLoad(node.kind)) {
          const mult = node.surgeActive ? node.surgeMultiplier ?? 1.7 : 1;
          node.demandNowKw = (node.demandKw ?? 10) * mult;
          totalDemand += node.demandNowKw;
        } else {
          node.demandNowKw = 0;
        }
      }
      for (const c of this.cables) {
        c.powerType = "NONE";
        c.voltageV = 0;
        c.currentA = 0;
        c.resistanceOhm = 0;
        c.powerThroughKw = 0;
        c.heatLossKw = 0;
        c.heatRatio = 0;
        c.phase = "ALL";
      }
      const adj = /* @__PURE__ */ new Map();
      for (const id of this.nodes.keys()) adj.set(id, []);
      for (const c of this.cables) {
        adj.get(c.from)?.push({ neighbor: c.to, cable: c });
        adj.get(c.to)?.push({ neighbor: c.from, cable: c });
      }
      const parentEdge = /* @__PURE__ */ new Map();
      const visited = /* @__PURE__ */ new Set();
      const queue = [];
      const plants = Array.from(this.nodes.values()).sort(
        (a, b) => a.kind === "plant_ac" ? -1 : b.kind === "plant_ac" ? 1 : 0
      );
      for (const p of plants) {
        if (!this.isPlant(p.kind)) continue;
        p.powerType = p.kind === "plant_ac" ? "AC" : "DC";
        p.voltageIn = p.sourceVoltage ?? 120;
        p.voltageOut = p.sourceVoltage ?? 120;
        p.status = "ok";
        visited.add(p.id);
        queue.push(p.id);
      }
      const bfsOrder = [];
      while (queue.length > 0) {
        const curId = queue.shift();
        bfsOrder.push(curId);
        const cur = this.nodes.get(curId);
        if (cur.status === "dc_blocked" || cur.voltageOut <= 0) continue;
        const edges = adj.get(curId) ?? [];
        for (const { neighbor, cable } of edges) {
          if (visited.has(neighbor)) continue;
          const next = this.nodes.get(neighbor);
          if (this.isPlant(next.kind)) continue;
          visited.add(neighbor);
          parentEdge.set(neighbor, { parentId: curId, cable });
          next.powerType = cur.powerType;
          next.voltageIn = cur.voltageOut;
          if (next.kind === "transformer") {
            if (cur.powerType === "DC") {
              next.voltageOut = 0;
              next.status = "dc_blocked";
              next.statusMsg = "DC cannot be transformed!";
            } else {
              const n1 = next.primaryTurns ?? 1;
              const n2 = next.secondaryTurns ?? 1;
              next.voltageOut = cur.voltageOut * (n2 / n1);
              next.status = "ok";
            }
          } else {
            next.voltageOut = cur.voltageOut;
            next.status = "ok";
          }
          if (cable.from !== curId) {
            cable.from = curId;
            cable.to = neighbor;
          }
          cable.powerType = cur.powerType;
          cable.voltageV = cur.voltageOut;
          queue.push(neighbor);
        }
      }
      const cableTierInfo = CABLE_TIERS[this.upgrades.cableTier] ?? CABLE_TIERS[0];
      const txTierInfo = TRANSFORMER_TIERS[this.upgrades.transformerTier] ?? TRANSFORMER_TIERS[0];
      const phaseKw = { A: 0, B: 0, C: 0 };
      let totalDelivered = 0;
      let allLoadsSafe = true;
      let loadCount = 0;
      const nodePowerKw = /* @__PURE__ */ new Map();
      for (const node of this.nodes.values()) {
        if (!this.isLoad(node.kind)) continue;
        loadCount++;
        if (node.powerType === "NONE" || node.voltageIn <= 0) {
          node.status = "idle";
          node.statusMsg = "No Power";
          allLoadsSafe = false;
          continue;
        }
        const minV = node.safeMinV ?? 100;
        const maxV = node.safeMaxV ?? 145;
        if (node.voltageIn < minV) {
          node.status = "undervolt";
          node.statusMsg = `Low V (${Math.round(node.voltageIn)}V < ${minV}V)`;
          allLoadsSafe = false;
        } else if (node.voltageIn > maxV) {
          node.status = "overvolt";
          node.statusMsg = `Danger! ${Math.round(node.voltageIn)}V (Need ${minV}-${maxV}V)`;
          allLoadsSafe = false;
        } else {
          node.status = "ok";
          node.statusMsg = `${Math.round(node.voltageIn)}V Safe`;
        }
        node.deliveredKw = node.demandNowKw;
        node.currentA = node.demandNowKw * 1e3 / Math.max(1, node.voltageIn);
        nodePowerKw.set(node.id, node.demandNowKw);
        totalDelivered += node.deliveredKw;
        const ph = node.phase ?? "A";
        phaseKw[ph] += node.deliveredKw;
      }
      if (loadCount === 0) allLoadsSafe = false;
      let phaseBalancePct = 100;
      let neutralCurrentA = 0;
      const phaseCurrentA = { A: 0, B: 0, C: 0 };
      if (this.level.threePhaseEnabled && totalDelivered > 0) {
        const refV = 240;
        phaseCurrentA.A = phaseKw.A * 1e3 / refV;
        phaseCurrentA.B = phaseKw.B * 1e3 / refV;
        phaseCurrentA.C = phaseKw.C * 1e3 / refV;
        const iA = phaseCurrentA.A;
        const iB = phaseCurrentA.B;
        const iC = phaseCurrentA.C;
        const underRoot = Math.max(0, iA * iA + iB * iB + iC * iC - iA * iB - iB * iC - iC * iA);
        neutralCurrentA = Math.sqrt(underRoot);
        const maxPh = Math.max(phaseKw.A, phaseKw.B, phaseKw.C, 1e-3);
        const minPh = Math.min(phaseKw.A, phaseKw.B, phaseKw.C);
        const avgPh = (phaseKw.A + phaseKw.B + phaseKw.C) / 3;
        const spread = (maxPh - minPh) / Math.max(1, avgPh);
        phaseBalancePct = Math.round(Math.max(0, Math.min(100, (1 - spread * 0.65) * 100)));
      }
      const imbalancePenalty = this.level.threePhaseEnabled ? 1 + (100 - phaseBalancePct) / 100 * 0.65 : 1;
      let totalHeatLossKw = 0;
      for (let i = bfsOrder.length - 1; i >= 0; i--) {
        const nodeId = bfsOrder[i];
        const node = this.nodes.get(nodeId);
        const pEdge = parentEdge.get(nodeId);
        const downstreamKw = nodePowerKw.get(nodeId) ?? 0;
        if (node.kind === "transformer") {
          node.deliveredKw = downstreamKw;
          node.currentA = downstreamKw * 1e3 / Math.max(1, node.voltageIn);
        }
        if (!pEdge) continue;
        const { parentId, cable } = pEdge;
        const parentNode = this.nodes.get(parentId);
        const isLocalBusbar = this.isPlant(parentNode.kind) && node.kind === "transformer" || parentNode.kind === "transformer" && this.isLoad(node.kind);
        const baseOhmPerKm = cableTierInfo.ohmPerKm * (isLocalBusbar ? 0.04 : 1.6);
        cable.resistanceOhm = cable.distanceKm * baseOhmPerKm;
        cable.powerThroughKw = downstreamKw;
        if (this.level.threePhaseEnabled && this.isLoad(node.kind)) {
          cable.phase = node.phase ?? "A";
        } else {
          cable.phase = "ALL";
        }
        const lineV = Math.max(1, cable.voltageV);
        const currentA = downstreamKw * 1e3 / lineV;
        cable.currentA = currentA;
        const lossW = currentA * currentA * cable.resistanceOhm * (isLocalBusbar ? 1 : imbalancePenalty);
        const lossKw = lossW / 1e3;
        cable.heatLossKw = lossKw;
        cable.heatRatio = Math.min(1.5, lossKw / Math.max(3.5, downstreamKw * 0.35));
        totalHeatLossKw += lossKw;
        const prevParentKw = nodePowerKw.get(parentId) ?? 0;
        nodePowerKw.set(parentId, prevParentKw + downstreamKw + lossKw);
      }
      let maxTemp = 0;
      for (const node of this.nodes.values()) {
        if (node.kind !== "transformer") continue;
        const effectiveCap = (node.ratedKw ?? 50) * txTierInfo.mult;
        const effectiveLoad = node.deliveredKw * imbalancePenalty;
        const loadRatio = effectiveLoad / Math.max(1, effectiveCap);
        if (dt > 0) {
          if (loadRatio > 0.92 && node.status !== "dc_blocked") {
            const heatRate = (loadRatio - 0.85) * 32;
            node.temperature = Math.min(100, node.temperature + heatRate * dt);
          } else {
            const coolRate = 14 * txTierInfo.mult;
            node.temperature = Math.max(0, node.temperature - coolRate * dt);
          }
        }
        if (node.temperature >= 65 && node.status === "ok") {
          node.status = "overheat";
          node.statusMsg = `Overheating ${Math.round(node.temperature)}%`;
        }
        if (node.temperature >= 100 && !this.metrics.thermalTripped) {
          this.metrics.thermalTripped = true;
          this.metrics.trippedNodeName = node.label;
          this.emit("thermalTrip", node.label);
        }
        if (node.temperature > maxTemp) {
          maxTemp = node.temperature;
        }
      }
      const totalGenerated = totalDelivered + totalHeatLossKw;
      const efficiencyPct = totalGenerated > 0.01 ? Math.round(totalDelivered / totalGenerated * 100) : 0;
      this.metrics.totalGeneratedKw = totalGenerated;
      this.metrics.totalDeliveredKw = totalDelivered;
      this.metrics.totalDemandKw = totalDemand;
      this.metrics.totalHeatLossKw = totalHeatLossKw;
      this.metrics.efficiencyPct = efficiencyPct;
      this.metrics.phaseKw = phaseKw;
      this.metrics.phaseCurrentA = phaseCurrentA;
      this.metrics.neutralCurrentA = neutralCurrentA;
      this.metrics.phaseBalancePct = phaseBalancePct;
      this.metrics.maxTransformerTemp = maxTemp;
      this.metrics.allLoadsSafe = allLoadsSafe;
    }
  };

  // src/data/concepts.ts
  var CONCEPTS = {
    dc_heat_loss: {
      id: "dc_heat_loss",
      tag: "WAR OF THE CURRENTS",
      title: "Why Low-Voltage DC Heats Up Long Wires",
      body: "Every wire has electrical resistance (R) that turns moving electricity into wasted heat. When you push power at low voltage (120 V), the wire has to carry huge current (Amps)\u2014and heat loss grows with the SQUARE of current!",
      analogy: "Think of water in a narrow garden hose: pushing lots of gallons at low pressure creates massive friction. Doubling the current quadruples the wasted heat!",
      formula: "Current: I = P / V   |   Heat Loss: P_loss = I\xB2 \xD7 R"
    },
    ac_step_up: {
      id: "ac_step_up",
      tag: "TRANSFORMER MAGIC",
      title: "Step-Up Transformers Slash Current & Heat",
      body: "Alternating Current (AC) flips direction 60 times a second, creating a changing magnetic field. That lets a Step-Up Transformer boost voltage 10\xD7 to 100\xD7 using more wire coils on its output side!",
      analogy: "Boosting voltage 10\xD7 cuts current by 10\xD7, which slashes wasted I\xB2R heat by 100\xD7! (10\xB2 = 100). DC is steady, so standard transformers cannot step it up.",
      formula: "V_out = V_in \xD7 (N2 / N1)   |   10\xD7 Voltage \u2192 1/100\xD7 Heat Loss!"
    },
    step_down_safety: {
      id: "step_down_safety",
      tag: "SAFE DELIVERY",
      title: "Step Voltage Safely Back Down for Homes",
      body: "High voltage (1,200 V \u2013 12,000 V) is awesome for long-distance towers, but way too dangerous for household outlets! Place a Step-Down Transformer near neighborhoods to bring voltage back down to 120 V (or 240 V for offices).",
      analogy: "Just like highways let cars travel fast between cities, neighborhood streets slow traffic down safely before you pull into your driveway.",
      formula: "Step-Down 10:1 \u2192 1,200 V becomes safe 120 V for Homes"
    },
    three_phase: {
      id: "three_phase",
      tag: "THREE-PHASE POWER",
      title: "Balancing Three-Phase Sine Waves",
      body: "Real power grids send three AC waves spaced 120\xB0 apart (Phase A, B, and C). When districts are spread evenly across all three phases, the waves perfectly cancel out on the return Neutral wire!",
      analogy: "Imagine three friends pedaling a tandem bike evenly spaced around the circle\u2014the ride stays smooth and steady instead of jerking back and forth.",
      formula: "Balanced A = B = C \u2192 Neutral Current = 0 A (Zero Extra Loss!)"
    },
    industrial_surge: {
      id: "industrial_surge",
      tag: "GRID STABILITY",
      title: "Surviving Industrial Surge Spikes",
      body: "Factories with heavy arc furnaces and motors suddenly draw huge bursts of power. If a transformer carries too much load or imbalanced phases during a surge, it overheats, hums louder, glows red, and can trip offline!",
      analogy: "Like turning on a microwave, hair dryer, and vacuum on one circuit breaker\u2014upgrade capacity, boost transmission voltage, and balance phases to stay cool.",
      formula: "Stay Cool: High Line Voltage + Balanced Phases + Upgraded Substations"
    },
    upgrades_materials: {
      id: "upgrades_materials",
      tag: "GRID ENGINEERING",
      title: "Upgrading Cables & Substation Cooling",
      body: "Use contract funding to replace basic copper wires with low-resistance Aluminum-Steel Core (ACSR) or Super-Alloy lines, and upgrade transformers with oil or cryo cooling so they handle heavy surges effortlessly.",
      analogy: "Wider, smoother pipes carry more power with less friction\u2014and bigger radiators keep engines cool under heavy hills.",
      formula: "Lower R (\u03A9/km) = Less Heat Loss   |   Higher kW Rating = Faster Cooling"
    }
  };
  var CONCEPT_ORDER = [
    "dc_heat_loss",
    "ac_step_up",
    "step_down_safety",
    "three_phase",
    "industrial_surge",
    "upgrades_materials"
  ];

  // src/ui/HudController.ts
  var TUTORIAL_STEPS = [
    {
      tag: "TUTORIAL 1 / 3 \u2014 THE 200 KM DC PROBLEM",
      text: "Tap DC Dynamo (120V) then tap Oakridge Homes (or drag between them) to route a 200 km wire. Watch the current & red I\xB2R heat loss!"
    },
    {
      tag: "TUTORIAL 2 / 3 \u2014 BOOST AC WITH A TRANSFORMER",
      text: "Tap the red DC wire to remove it! Now connect AC Turbine \u2192 Step-Up Sub, tap Step-Up Sub, and wind coils to 1:10 (1,200V) to slash heat loss 100\xD7!"
    },
    {
      tag: "TUTORIAL 3 / 3 \u2014 STEP DOWN SAFELY FOR HOMES",
      text: "Route Step-Up Sub \u2192 Step-Down Sub \u2192 Oakridge Homes, then tap Step-Down Sub and wind it to 10:1 (120V) so Oakridge Homes get safe power!"
    }
  ];
  var HudController = class {
    sim;
    audio;
    save;
    actions;
    selectedTxId = null;
    activeConceptId = null;
    conceptQueue = [];
    scopeTime = 0;
    scopeRafId = 0;
    tutorialSkipped = false;
    // Cached DOM refs
    elTopHud = document.getElementById("top-hud");
    elBottomHud = document.getElementById("bottom-hud");
    elTitleScreen = document.getElementById("title-screen");
    elSurgeBanner = document.getElementById("surge-banner");
    elTutBar = document.getElementById("tutorial-bar");
    elTutTag = document.getElementById("tut-step-tag");
    elTutText = document.getElementById("tut-text");
    elContractNum = document.getElementById("hud-contract-num");
    elContractName = document.getElementById("hud-contract-name");
    elEfficiency = document.getElementById("hud-efficiency");
    elLoss = document.getElementById("hud-loss");
    elFunding = document.getElementById("hud-funding");
    elGoalLabel = document.getElementById("hud-goal-label");
    elStabilityFill = document.getElementById("hud-stability-fill");
    elStatusHint = document.getElementById("status-hint");
    btnStart = document.getElementById("btn-start");
    btnContinue = document.getElementById("btn-continue");
    btnPhase = document.getElementById("btn-phase");
    btnUpgrades = document.getElementById("btn-upgrades");
    btnGuide = document.getElementById("btn-guide");
    btnLevels = document.getElementById("btn-levels");
    btnRestart = document.getElementById("btn-restart");
    btnMute = document.getElementById("btn-mute");
    btnClearCables = document.getElementById("btn-clear-cables");
    btnTutSkip = document.getElementById("btn-tut-skip");
    elTxDrawer = document.getElementById("transformer-drawer");
    elTxName = document.getElementById("tx-name");
    elTxVin = document.getElementById("tx-vin");
    elTxVout = document.getElementById("tx-vout");
    elTxN1 = document.getElementById("tx-n1");
    elTxN2 = document.getElementById("tx-n2");
    elTxRatioBadge = document.getElementById("tx-ratio-badge");
    elTxRatioButtons = document.getElementById("tx-ratio-buttons");
    elTxCurrent = document.getElementById("tx-current");
    elTxLoad = document.getElementById("tx-load");
    elTxTemp = document.getElementById("tx-temp");
    elTxFormula = document.getElementById("tx-formula");
    elPhaseDrawer = document.getElementById("phase-drawer");
    elScopeCanvas = document.getElementById("scope-canvas");
    elPhaseBal = document.getElementById("phase-balance-val");
    elPhaseNeutral = document.getElementById("phase-neutral-val");
    elPhaseLoadsList = document.getElementById("phase-loads-list");
    elUpgradesDrawer = document.getElementById("upgrades-drawer");
    elUpgradesList = document.getElementById("upgrades-list");
    elConceptModal = document.getElementById("concept-modal");
    elConceptTag = document.getElementById("concept-tag");
    elConceptTitle = document.getElementById("concept-title");
    elConceptBody = document.getElementById("concept-body");
    elConceptAnalogy = document.getElementById("concept-analogy");
    elConceptFormula = document.getElementById("concept-formula");
    elResultModal = document.getElementById("result-modal");
    elResultTag = document.getElementById("result-tag");
    elResultTitle = document.getElementById("result-title");
    elResultBody = document.getElementById("result-body");
    elResultStats = document.getElementById("result-stats");
    btnResultReplay = document.getElementById("btn-result-replay");
    btnResultNext = document.getElementById("btn-result-next");
    elLevelsModal = document.getElementById("levels-modal");
    elLevelsTitle = document.getElementById("levels-modal-title");
    elLevelsList = document.getElementById("levels-list");
    constructor(sim, audio, save, actions) {
      this.sim = sim;
      this.audio = audio;
      this.save = save;
      this.actions = actions;
      this.bindEvents();
      this.buildRatioButtons();
      this.updateDeviceTip();
      this.refreshMuteLabel();
      this.updateTitleButtons();
      this.startScopeLoop();
    }
    syncSave(save) {
      this.save = save;
      this.updateTitleButtons();
      this.refreshUpgradesDrawer();
      this.updateHud();
    }
    updateTitleButtons() {
      if (this.save.unlockedLevel > 1) {
        this.btnContinue.classList.remove("hidden");
        this.btnContinue.textContent = `CONTINUE (CONTRACT ${this.save.unlockedLevel})`;
      } else {
        this.btnContinue.classList.add("hidden");
      }
    }
    updateDeviceTip() {
      const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
      this.elStatusHint.innerHTML = isTouch ? "<strong>Controls:</strong> Tap two nodes (or drag) to route a cable. Tap a cable to remove it. Tap a Transformer to wind coils." : "<strong>Controls:</strong> Click two nodes (or drag) to route a cable. Click a cable to remove it. Click a Transformer to wind coils.";
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("connect");
        this.hideTitle();
        this.actions.onStartGame(1);
      });
      this.btnContinue.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("connect");
        this.hideTitle();
        this.actions.onStartGame(this.save.unlockedLevel);
      });
      this.btnPhase.addEventListener("click", () => {
        this.audio.play("phase");
        const willOpen = this.elPhaseDrawer.classList.contains("hidden");
        this.closeAllDrawers();
        if (willOpen) {
          this.elPhaseDrawer.classList.remove("hidden");
          this.btnPhase.classList.add("btn-active");
          this.refreshPhaseDrawer();
        }
      });
      this.btnUpgrades.addEventListener("click", () => {
        this.audio.play("coil");
        const willOpen = this.elUpgradesDrawer.classList.contains("hidden");
        this.closeAllDrawers();
        if (willOpen) {
          this.elUpgradesDrawer.classList.remove("hidden");
          this.btnUpgrades.classList.add("btn-active");
          this.refreshUpgradesDrawer();
        }
      });
      this.btnGuide.addEventListener("click", () => {
        this.audio.play("coil");
        this.openFieldGuideModal();
      });
      this.btnLevels.addEventListener("click", () => {
        this.audio.play("coil");
        this.openLevelsModal();
      });
      this.btnRestart.addEventListener("click", () => {
        this.audio.play("disconnect");
        this.closeAllDrawers();
        this.elResultModal.classList.add("hidden");
        this.actions.onRestartLevel();
      });
      this.btnClearCables.addEventListener("click", () => {
        this.audio.play("disconnect");
        this.actions.onClearCables();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.refreshMuteLabel();
      });
      this.btnTutSkip.addEventListener("click", () => {
        this.tutorialSkipped = true;
        this.elTutBar.classList.add("hidden");
      });
      document.getElementById("btn-tx-close").addEventListener("click", () => {
        this.selectedTxId = null;
        this.elTxDrawer.classList.add("hidden");
      });
      document.getElementById("btn-phase-close").addEventListener("click", () => {
        this.elPhaseDrawer.classList.add("hidden");
        this.btnPhase.classList.remove("btn-active");
      });
      document.getElementById("btn-upgrades-close").addEventListener("click", () => {
        this.elUpgradesDrawer.classList.add("hidden");
        this.btnUpgrades.classList.remove("btn-active");
      });
      document.getElementById("btn-levels-close").addEventListener("click", () => {
        this.elLevelsModal.classList.add("hidden");
        this.actions.onModalStateChanged(false);
      });
      document.getElementById("btn-concept-ok").addEventListener("click", () => {
        this.audio.play("coil");
        const dismissed = this.activeConceptId;
        this.activeConceptId = null;
        this.elConceptModal.classList.add("hidden");
        if (dismissed) {
          this.actions.onConceptDismissed(dismissed);
        }
        if (this.conceptQueue.length > 0) {
          const nextId = this.conceptQueue.shift();
          this.showConceptNow(nextId);
        } else {
          this.actions.onModalStateChanged(false);
        }
      });
      this.btnResultReplay.addEventListener("click", () => {
        this.audio.play("connect");
        this.elResultModal.classList.add("hidden");
        this.actions.onModalStateChanged(false);
        this.actions.onRestartLevel();
      });
      this.btnResultNext.addEventListener("click", () => {
        this.audio.play("connect");
        this.elResultModal.classList.add("hidden");
        this.actions.onModalStateChanged(false);
        const nextId = Math.min(LEVELS.length, this.sim.level.id + 1);
        this.actions.onSelectLevel(nextId);
      });
    }
    buildRatioButtons() {
      this.elTxRatioButtons.innerHTML = "";
      for (const preset of RATIO_PRESETS) {
        const btn = document.createElement("button");
        btn.className = "btn btn-sm";
        btn.textContent = preset.label;
        btn.dataset.n1 = String(preset.n1);
        btn.dataset.n2 = String(preset.n2);
        btn.addEventListener("click", () => {
          if (!this.selectedTxId) return;
          this.audio.play("coil");
          this.sim.setTransformerRatio(this.selectedTxId, preset.n1, preset.n2);
          this.refreshTransformerDrawer();
        });
        this.elTxRatioButtons.appendChild(btn);
      }
    }
    hideTitle() {
      this.elTitleScreen.classList.add("hidden");
      this.elTopHud.classList.remove("hidden");
      this.elBottomHud.classList.remove("hidden");
    }
    showTitle() {
      this.elTitleScreen.classList.remove("hidden");
      this.elTopHud.classList.add("hidden");
      this.elBottomHud.classList.add("hidden");
      this.closeAllDrawers();
    }
    closeAllDrawers() {
      this.selectedTxId = null;
      this.elTxDrawer.classList.add("hidden");
      this.elPhaseDrawer.classList.add("hidden");
      this.elUpgradesDrawer.classList.add("hidden");
      this.btnPhase.classList.remove("btn-active");
      this.btnUpgrades.classList.remove("btn-active");
    }
    onLevelLoaded() {
      this.tutorialSkipped = false;
      this.closeAllDrawers();
      this.elResultModal.classList.add("hidden");
      this.elContractNum.textContent = this.sim.level.code;
      this.elContractName.textContent = this.sim.level.name;
      if (this.sim.level.threePhaseEnabled) {
        this.btnPhase.classList.remove("hidden");
      } else {
        this.btnPhase.classList.add("hidden");
      }
      this.updateHud();
    }
    onNodeSelected(node) {
      if (node && node.kind === "transformer") {
        this.closeAllDrawers();
        this.selectedTxId = node.id;
        this.elTxDrawer.classList.remove("hidden");
        this.refreshTransformerDrawer();
      } else if (!node) {
        this.selectedTxId = null;
        this.elTxDrawer.classList.add("hidden");
      }
    }
    queueConcept(conceptId, force = false) {
      if (!CONCEPTS[conceptId]) return;
      if (!force && this.save.seenConcepts.includes(conceptId)) return;
      if (this.activeConceptId === conceptId || this.conceptQueue.includes(conceptId)) return;
      if (this.activeConceptId) {
        this.conceptQueue.push(conceptId);
      } else {
        this.showConceptNow(conceptId);
      }
    }
    showConceptNow(conceptId) {
      const c = CONCEPTS[conceptId];
      if (!c) return;
      this.activeConceptId = conceptId;
      this.elConceptTag.textContent = c.tag;
      this.elConceptTitle.textContent = c.title;
      this.elConceptBody.textContent = c.body;
      this.elConceptAnalogy.textContent = c.analogy;
      this.elConceptFormula.textContent = c.formula;
      this.elConceptModal.classList.remove("hidden");
      this.actions.onModalStateChanged(true);
    }
    showContractComplete(rewardEarned) {
      this.closeAllDrawers();
      const isFinal = this.sim.level.id >= LEVELS.length;
      this.elResultTag.textContent = isFinal ? "MASTER ENGINEER CERTIFIED" : "CONTRACT COMPLETE";
      this.elResultTitle.textContent = isFinal ? "Regional Grid Mastered!" : `${this.sim.level.name} Powered!`;
      this.elResultBody.textContent = isFinal ? "You optimized high-voltage AC transmission, balanced three-phase sine waves, and defended the Metro Grid against industrial surges!" : `Clean, safe power delivered with minimal I\xB2R heat loss. You earned $${rewardEarned} in regional funding for grid upgrades!`;
      this.elResultStats.innerHTML = `
      <div class="metric"><span class="metric-label">Efficiency</span><span class="metric-value good">${this.sim.metrics.efficiencyPct}%</span></div>
      <div class="metric"><span class="metric-label">Heat Loss</span><span class="metric-value">${this.sim.metrics.totalHeatLossKw.toFixed(1)} kW</span></div>
      <div class="metric"><span class="metric-label">Reward</span><span class="metric-value warn">+$${rewardEarned}</span></div>
    `;
      this.btnResultNext.classList.toggle("hidden", isFinal);
      this.elResultModal.classList.remove("hidden");
      this.actions.onModalStateChanged(true);
    }
    showThermalTrip(nodeName) {
      this.closeAllDrawers();
      this.elResultTag.textContent = "THERMAL BREAKER TRIPPED";
      this.elResultTitle.textContent = `${nodeName} Overheated!`;
      this.elResultBody.textContent = "An industrial surge or unbalanced phase load pushed the transformer past 100% heat. Try balancing Phases A/B/C, raising line voltage, or purchasing Oil/Cryo Substation upgrades!";
      this.elResultStats.innerHTML = `
      <div class="metric"><span class="metric-label">Peak Heat</span><span class="metric-value bad">100%</span></div>
      <div class="metric"><span class="metric-label">Phase Balance</span><span class="metric-value">${this.sim.metrics.phaseBalancePct}%</span></div>
    `;
      this.btnResultNext.classList.add("hidden");
      this.elResultModal.classList.remove("hidden");
      this.actions.onModalStateChanged(true);
    }
    openLevelsModal() {
      this.closeAllDrawers();
      this.elLevelsTitle.textContent = "Regional Power Contracts";
      this.elLevelsList.innerHTML = "";
      for (const lvl of LEVELS) {
        const unlocked = lvl.id <= this.save.unlockedLevel;
        const done = this.save.completedLevels.includes(lvl.id);
        const best = this.save.bestEfficiency[lvl.id];
        const item = document.createElement("button");
        item.className = `level-item${unlocked ? "" : " locked"}`;
        item.innerHTML = `
        <div>
          <div style="font-size:11px; color:var(--amber); font-weight:700;">${lvl.code}${done ? " \xB7 COMPLETED" : ""}</div>
          <div style="font-size:15px; font-weight:700;">${lvl.name}</div>
          <div style="font-size:12px; color:var(--text-muted);">${lvl.subtitle}</div>
        </div>
        <div style="text-align:right; font-family:var(--font-mono); font-size:12px; color:${done ? "var(--success)" : "var(--cyan)"};">
          ${unlocked ? best ? `Best ${best}%` : "PLAY" : "LOCKED"}
        </div>
      `;
        if (unlocked) {
          item.addEventListener("click", () => {
            this.audio.play("connect");
            this.elLevelsModal.classList.add("hidden");
            this.actions.onModalStateChanged(false);
            this.actions.onSelectLevel(lvl.id);
          });
        }
        this.elLevelsList.appendChild(item);
      }
      this.elLevelsModal.classList.remove("hidden");
      this.actions.onModalStateChanged(true);
    }
    openFieldGuideModal() {
      this.closeAllDrawers();
      this.elLevelsTitle.textContent = "Electrical Engineering Field Guide";
      this.elLevelsList.innerHTML = "";
      for (const id of CONCEPT_ORDER) {
        const c = CONCEPTS[id];
        const item = document.createElement("button");
        item.className = "level-item";
        item.innerHTML = `
        <div>
          <div style="font-size:11px; color:var(--amber); font-weight:700;">${c.tag}</div>
          <div style="font-size:14px; font-weight:700;">${c.title}</div>
          <div style="font-size:12px; color:var(--cyan); font-family:var(--font-mono);">${c.formula}</div>
        </div>
        <div style="font-size:12px; color:var(--text-muted);">READ</div>
      `;
        item.addEventListener("click", () => {
          this.audio.play("coil");
          this.elLevelsModal.classList.add("hidden");
          this.showConceptNow(id);
        });
        this.elLevelsList.appendChild(item);
      }
      this.elLevelsModal.classList.remove("hidden");
      this.actions.onModalStateChanged(true);
    }
    updateHud() {
      const m = this.sim.metrics;
      const lvl = this.sim.level;
      this.elEfficiency.textContent = `${m.efficiencyPct}%`;
      this.elEfficiency.className = `metric-value ${m.efficiencyPct >= lvl.targetEfficiency ? "good" : m.efficiencyPct >= 65 ? "warn" : m.totalDeliveredKw > 0 ? "bad" : ""}`;
      this.elLoss.textContent = `${m.totalHeatLossKw.toFixed(1)} kW`;
      this.elLoss.className = `metric-value ${m.totalHeatLossKw > 6 ? "bad" : m.totalHeatLossKw > 2 ? "warn" : "good"}`;
      this.elFunding.textContent = `$${this.save.funding}`;
      const pctHold = Math.min(100, Math.round(m.holdProgressSec / Math.max(1, lvl.holdSeconds) * 100));
      this.elStabilityFill.style.width = `${pctHold}%`;
      const goalParts = [`Eff \u2265${lvl.targetEfficiency}%`];
      if (lvl.threePhaseEnabled) {
        goalParts.push(`3\u03A6 ${m.phaseBalancePct}/${lvl.targetPhaseBalance}%`);
      }
      this.elGoalLabel.textContent = pctHold > 0 ? `Locking Grid... ${pctHold}%` : goalParts.join(" \xB7 ");
      if (m.anySurgeActive) {
        this.elSurgeBanner.textContent = "INDUSTRIAL SURGE ACTIVE \u2014 WATCH TRANSFORMER HEAT!";
        this.elSurgeBanner.classList.remove("hidden");
      } else if (m.anySurgeWarning) {
        this.elSurgeBanner.textContent = `SURGE SPIKE INCOMING IN ${m.surgeCountdownSec.toFixed(1)}s`;
        this.elSurgeBanner.classList.remove("hidden");
      } else {
        this.elSurgeBanner.classList.add("hidden");
      }
      if (lvl.isTutorial && !this.tutorialSkipped && m.tutorialStep < TUTORIAL_STEPS.length) {
        const t = TUTORIAL_STEPS[m.tutorialStep];
        this.elTutTag.textContent = t.tag;
        this.elTutText.textContent = t.text;
        this.elTutBar.classList.remove("hidden");
      } else {
        this.elTutBar.classList.add("hidden");
      }
      if (this.selectedTxId && !this.elTxDrawer.classList.contains("hidden")) {
        this.refreshTransformerDrawer();
      }
      if (!this.elPhaseDrawer.classList.contains("hidden")) {
        this.elPhaseBal.textContent = `${m.phaseBalancePct}%`;
        this.elPhaseBal.className = `metric-value ${m.phaseBalancePct >= lvl.targetPhaseBalance ? "good" : "warn"}`;
        this.elPhaseNeutral.textContent = `${m.neutralCurrentA.toFixed(1)} A`;
        this.elPhaseNeutral.className = `metric-value ${m.neutralCurrentA < 25 ? "good" : "bad"}`;
        this.elPhaseLoadsList.querySelectorAll(".phase-row").forEach((row) => {
          const nid = row.dataset.nodeId;
          const node = nid ? this.sim.nodes.get(nid) : void 0;
          if (!node) return;
          const curPh = node.phase ?? "A";
          row.querySelectorAll("button").forEach((btn) => {
            const ph = btn.dataset.ph;
            btn.className = `phase-pill ${curPh === ph ? `active-${ph}` : ""}`;
          });
        });
      }
    }
    refreshTransformerDrawer() {
      if (!this.selectedTxId) return;
      const node = this.sim.nodes.get(this.selectedTxId);
      if (!node) return;
      const n1 = node.primaryTurns ?? 1;
      const n2 = node.secondaryTurns ?? 1;
      const txTier = TRANSFORMER_TIERS[this.save.upgrades.transformerTier] ?? TRANSFORMER_TIERS[0];
      const cap = Math.round((node.ratedKw ?? 50) * txTier.mult);
      this.elTxName.textContent = node.label;
      this.elTxVin.textContent = `${Math.round(node.voltageIn)} V`;
      this.elTxVout.textContent = `${Math.round(node.voltageOut)} V`;
      this.elTxN1.textContent = `${n1 * 10} coils`;
      this.elTxN2.textContent = `${n2 * 10} coils`;
      this.elTxRatioBadge.textContent = `${n1} : ${n2}`;
      this.elTxCurrent.textContent = `${node.currentA.toFixed(1)} A`;
      this.elTxLoad.textContent = `${Math.round(node.deliveredKw)} / ${cap} kW`;
      this.elTxTemp.textContent = `${Math.round(node.temperature)}%`;
      this.elTxTemp.className = `metric-value ${node.temperature >= 65 ? "bad" : node.temperature >= 35 ? "warn" : "good"}`;
      if (node.status === "dc_blocked") {
        this.elTxFormula.innerHTML = '<strong style="color:#f87171;">DC Blocked!</strong> Transformers need Alternating Current (AC) to create a changing magnetic field. Connect an AC Plant instead!';
      } else {
        this.elTxFormula.innerHTML = `V_out = ${Math.round(node.voltageIn)}V \xD7 (${n2}/${n1}) = <strong>${Math.round(node.voltageOut)}V</strong><br>Higher line voltage cuts current (I = P/V) and slashes I\xB2R heat!`;
      }
      const btns = this.elTxRatioButtons.querySelectorAll("button");
      btns.forEach((b) => {
        const active = Number(b.dataset.n1) === n1 && Number(b.dataset.n2) === n2;
        b.classList.toggle("btn-active", active);
      });
    }
    refreshPhaseDrawer() {
      this.elPhaseLoadsList.innerHTML = "";
      for (const node of this.sim.nodes.values()) {
        if (!this.sim.isLoad(node.kind)) continue;
        const row = document.createElement("div");
        row.className = "phase-row";
        row.dataset.nodeId = node.id;
        const curPh = node.phase ?? "A";
        row.innerHTML = `
        <div>
          <div class="phase-row-name">${node.label}</div>
          <div class="phase-row-kw">${Math.round(node.demandNowKw)} kW</div>
        </div>
        <div class="phase-pills">
          <button class="phase-pill ${curPh === "A" ? "active-A" : ""}" data-ph="A">A</button>
          <button class="phase-pill ${curPh === "B" ? "active-B" : ""}" data-ph="B">B</button>
          <button class="phase-pill ${curPh === "C" ? "active-C" : ""}" data-ph="C">C</button>
        </div>
      `;
        row.querySelectorAll("button").forEach((btn) => {
          btn.addEventListener("click", () => {
            const ph = btn.dataset.ph;
            this.audio.play("phase");
            this.sim.setLoadPhase(node.id, ph);
            this.refreshPhaseDrawer();
          });
        });
        this.elPhaseLoadsList.appendChild(row);
      }
    }
    refreshUpgradesDrawer() {
      this.elUpgradesList.innerHTML = "";
      for (const tier of CABLE_TIERS.slice(1)) {
        const owned = this.save.upgrades.cableTier >= tier.tier;
        const canBuy = !owned && this.save.upgrades.cableTier === tier.tier - 1 && this.save.funding >= tier.cost;
        const card = document.createElement("div");
        card.className = "upgrade-card";
        card.innerHTML = `
        <div class="upgrade-top">
          <span class="upgrade-name">${tier.name}</span>
          <button class="btn btn-sm ${owned ? "btn-active" : canBuy ? "btn-primary" : ""}" ${owned || !canBuy ? "disabled" : ""}>
            ${owned ? "INSTALLED" : `$${tier.cost}`}
          </button>
        </div>
        <div class="upgrade-desc">${tier.desc}</div>
      `;
        if (canBuy) {
          card.querySelector("button").addEventListener("click", () => {
            this.audio.play("upgrade");
            this.actions.onBuyCableUpgrade(tier.tier);
          });
        }
        this.elUpgradesList.appendChild(card);
      }
      for (const tier of TRANSFORMER_TIERS.slice(1)) {
        const owned = this.save.upgrades.transformerTier >= tier.tier;
        const canBuy = !owned && this.save.upgrades.transformerTier === tier.tier - 1 && this.save.funding >= tier.cost;
        const card = document.createElement("div");
        card.className = "upgrade-card";
        card.innerHTML = `
        <div class="upgrade-top">
          <span class="upgrade-name">${tier.name}</span>
          <button class="btn btn-sm ${owned ? "btn-active" : canBuy ? "btn-primary" : ""}" ${owned || !canBuy ? "disabled" : ""}>
            ${owned ? "INSTALLED" : `$${tier.cost}`}
          </button>
        </div>
        <div class="upgrade-desc">${tier.desc}</div>
      `;
        if (canBuy) {
          card.querySelector("button").addEventListener("click", () => {
            this.audio.play("upgrade");
            this.actions.onBuyTransformerUpgrade(tier.tier);
          });
        }
        this.elUpgradesList.appendChild(card);
      }
    }
    refreshMuteLabel() {
      this.btnMute.textContent = this.audio.isMuted() ? "Sound: OFF" : "Sound: ON";
    }
    startScopeLoop() {
      const draw = () => {
        this.scopeRafId = requestAnimationFrame(draw);
        if (this.elPhaseDrawer.classList.contains("hidden")) return;
        this.scopeTime += 0.055;
        this.renderThreePhaseScope();
      };
      this.scopeRafId = requestAnimationFrame(draw);
    }
    renderThreePhaseScope() {
      const ctx = this.elScopeCanvas.getContext("2d");
      if (!ctx) return;
      const w = this.elScopeCanvas.width;
      const h = this.elScopeCanvas.height;
      const cy = h * 0.5;
      ctx.fillStyle = "#060b1c";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.stroke();
      const pKw = this.sim.metrics.phaseKw;
      const maxKw = Math.max(30, pKw.A, pKw.B, pKw.C);
      const ampScale = h * 0.36 / maxKw;
      const waves = [
        { kw: pKw.A, offset: 0, color: "#fbbf24" },
        { kw: pKw.B, offset: 2 * Math.PI / 3, color: "#22d3ee" },
        { kw: pKw.C, offset: 4 * Math.PI / 3, color: "#e879f9" }
      ];
      for (const wv of waves) {
        ctx.strokeStyle = wv.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const theta = x / w * Math.PI * 4 - this.scopeTime + wv.offset;
          const y = cy - Math.sin(theta) * (wv.kw * ampScale);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.save();
      ctx.strokeStyle = this.sim.metrics.neutralCurrentA < 25 ? "#94a3b8" : "#ef4444";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const t = x / w * Math.PI * 4 - this.scopeTime;
        const sum = Math.sin(t) * pKw.A + Math.sin(t + 2 * Math.PI / 3) * pKw.B + Math.sin(t + 4 * Math.PI / 3) * pKw.C;
        const y = cy - sum * ampScale * 0.7;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
    dispose() {
      cancelAnimationFrame(this.scopeRafId);
    }
  };

  // src/main.ts
  var SAVE_KEY = "power_grid_router_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedLevel: 1,
    completedLevels: [],
    funding: 0,
    upgrades: { cableTier: 0, transformerTier: 0 },
    seenConcepts: [],
    bestEfficiency: {}
  };
  function hydrateSave(raw) {
    if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_SAVE);
    const r = raw;
    return {
      schemaVersion: 1,
      unlockedLevel: Number.isFinite(r.unlockedLevel) && r.unlockedLevel >= 1 ? Math.min(LEVELS.length, Math.floor(r.unlockedLevel)) : 1,
      completedLevels: Array.isArray(r.completedLevels) ? r.completedLevels : [],
      funding: Number.isFinite(r.funding) && r.funding >= 0 ? Math.floor(r.funding) : 0,
      upgrades: {
        cableTier: Number.isFinite(r.upgrades?.cableTier) ? Math.max(0, Math.min(CABLE_TIERS.length - 1, r.upgrades.cableTier)) : 0,
        transformerTier: Number.isFinite(r.upgrades?.transformerTier) ? Math.max(0, Math.min(TRANSFORMER_TIERS.length - 1, r.upgrades.transformerTier)) : 0
      },
      seenConcepts: Array.isArray(r.seenConcepts) ? r.seenConcepts : [],
      bestEfficiency: r.bestEfficiency && typeof r.bestEfficiency === "object" ? { ...r.bestEfficiency } : {}
    };
  }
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
    try {
      await document.fonts.ready;
    } catch {
    }
    const loaded = await loadState(SAVE_KEY, DEFAULT_SAVE);
    const save = hydrateSave(loaded);
    const audio = new GridAudio();
    void audio.preload();
    const sim = new GridSim(LEVELS[0], save.upgrades);
    const gridScene = new GridScene();
    let screenState = "title";
    let modalOpen = false;
    let hud;
    const persistSave = () => {
      void saveState(SAVE_KEY, save);
    };
    registerAutoSave(() => ({ [SAVE_KEY]: save }), { intervalMs: 12e3 });
    const startLevel = (levelId) => {
      const lvl = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
      sim.loadLevel(lvl, save.upgrades);
      gridScene.rebuildBoardNodes();
      screenState = "playing";
      modalOpen = false;
      gridScene.setPaused(false);
      hud.hideTitle();
      hud.onLevelLoaded();
      gridScene.layoutBoard();
      for (const cid of lvl.introConceptIds) {
        hud.queueConcept(cid);
      }
      syncWindowGame();
    };
    hud = new HudController(sim, audio, save, {
      onStartGame: (levelId) => startLevel(levelId),
      onSelectLevel: (levelId) => startLevel(levelId),
      onRestartLevel: () => startLevel(sim.level.id),
      onClearCables: () => {
        sim.clearAllCables();
        hud.updateHud();
      },
      onBuyCableUpgrade: (tier) => {
        const info = CABLE_TIERS[tier];
        if (!info || save.funding < info.cost || save.upgrades.cableTier >= tier) return;
        save.funding -= info.cost;
        save.upgrades.cableTier = tier;
        sim.setUpgrades(save.upgrades);
        hud.syncSave(save);
        persistSave();
      },
      onBuyTransformerUpgrade: (tier) => {
        const info = TRANSFORMER_TIERS[tier];
        if (!info || save.funding < info.cost || save.upgrades.transformerTier >= tier) return;
        save.funding -= info.cost;
        save.upgrades.transformerTier = tier;
        sim.setUpgrades(save.upgrades);
        hud.syncSave(save);
        persistSave();
      },
      onConceptDismissed: (conceptId) => {
        if (!save.seenConcepts.includes(conceptId)) {
          save.seenConcepts.push(conceptId);
          persistSave();
        }
      },
      onModalStateChanged: (open) => {
        modalOpen = open;
        gridScene.setPaused(open || screenState !== "playing");
      }
    });
    gridScene.bindContext(sim, {
      onSelectNode: (node) => hud.onNodeSelected(node),
      onCableToggled: (result) => {
        if (result === "added") audio.play("connect");
        else if (result === "removed") audio.play("disconnect");
        hud.updateHud();
      },
      onFirstGesture: () => audio.unlockAndStartBgm()
    });
    sim.on("updated", () => {
      hud.updateHud();
      audio.updateTransformerHum(
        sim.metrics.maxTransformerTemp,
        screenState === "playing" && !modalOpen && sim.metrics.totalDeliveredKw > 0
      );
      syncWindowGame();
    });
    sim.on("conceptTrigger", (cid) => {
      hud.queueConcept(cid);
    });
    sim.on("surgeWarning", () => {
      audio.play("surge");
    });
    sim.on("surgeStarted", () => {
      audio.play("surge");
    });
    sim.on("thermalTrip", (nodeName) => {
      audio.play("overload");
      screenState = "gameover";
      gridScene.setPaused(true);
      hud.showThermalTrip(nodeName);
      syncWindowGame();
    });
    sim.on("contractComplete", () => {
      audio.play("win");
      screenState = "victory";
      gridScene.setPaused(true);
      const lvlId = sim.level.id;
      const firstClear = !save.completedLevels.includes(lvlId);
      const reward = firstClear ? sim.level.rewardFunding : Math.round(sim.level.rewardFunding * 0.35);
      save.funding += reward;
      if (firstClear) {
        save.completedLevels.push(lvlId);
      }
      if (lvlId >= save.unlockedLevel && lvlId < LEVELS.length) {
        save.unlockedLevel = lvlId + 1;
      }
      save.bestEfficiency[lvlId] = Math.max(save.bestEfficiency[lvlId] ?? 0, sim.metrics.efficiencyPct);
      hud.syncSave(save);
      persistSave();
      hud.showContractComplete(reward);
      syncWindowGame();
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#070d20",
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
      scene: [gridScene]
    });
    game.events.once(import_phaser2.default.Core.Events.READY, () => {
      gridScene.setPaused(true);
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          gridScene.setPaused(true);
        });
        canvas.addEventListener("webglcontextrestored", () => {
          if (screenState === "playing" && !modalOpen) {
            gridScene.setPaused(false);
          }
        });
      }
    });
    const syncWindowGame = () => {
      if (!window.game) return;
      window.game.state.screen = screenState;
      window.game.state.score = save.funding + sim.metrics.efficiencyPct * 10;
      window.game.state.lives = sim.metrics.thermalTripped ? 0 : 1;
      window.game.state.levelId = sim.level.id;
      window.game.state.efficiencyPct = sim.metrics.efficiencyPct;
      window.game.state.heatLossKw = Math.round(sim.metrics.totalHeatLossKw * 10) / 10;
      window.game.state.funding = save.funding;
      window.game.state.cableCount = sim.cables.length;
      window.game.state.tutorialStep = sim.metrics.tutorialStep;
    };
    window.game = {
      state: {
        screen: screenState,
        score: 0,
        lives: 1,
        levelId: 1,
        efficiencyPct: 0,
        heatLossKw: 0,
        funding: save.funding,
        cableCount: 0,
        tutorialStep: 0,
        player: { x: 0, y: 0 }
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        syncWindowGame();
      },
      pause() {
        gridScene.setPaused(true);
      },
      resume() {
        if (screenState === "playing" && !modalOpen) {
          gridScene.setPaused(false);
        }
      },
      startLevel(levelId) {
        startLevel(levelId);
      },
      connectNodes(fromId, toId) {
        const res = sim.toggleCable(fromId, toId);
        hud.updateHud();
        syncWindowGame();
        return res === "added";
      },
      setTransformerRatio(nodeId, primaryTurns, secondaryTurns) {
        sim.setTransformerRatio(nodeId, primaryTurns, secondaryTurns);
        hud.updateHud();
        syncWindowGame();
      },
      setLoadPhase(nodeId, phase) {
        sim.setLoadPhase(nodeId, phase);
        hud.updateHud();
        syncWindowGame();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLW5oaFFzWC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvL0dyaWRBdWRpby50cyIsICIuLi9zcmMvZGF0YS9sZXZlbHMudHMiLCAiLi4vc3JjL3NjZW5lcy9HcmlkU2NlbmUudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvc2ltL0dyaWRTaW0udHMiLCAiLi4vc3JjL2RhdGEvY29uY2VwdHMudHMiLCAiLi4vc3JjL3VpL0h1ZENvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBHcmlkQXVkaW8gfSBmcm9tICcuL2F1ZGlvL0dyaWRBdWRpbyc7XG5pbXBvcnQgeyBDQUJMRV9USUVSUywgTEVWRUxTLCBUUkFOU0ZPUk1FUl9USUVSUyB9IGZyb20gJy4vZGF0YS9sZXZlbHMnO1xuaW1wb3J0IHsgR3JpZFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvR3JpZFNjZW5lJztcbmltcG9ydCB7IEdyaWRTaW0gfSBmcm9tICcuL3NpbS9HcmlkU2ltJztcbmltcG9ydCB0eXBlIHsgUGhhc2VJZCwgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL0h1ZENvbnRyb2xsZXInO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdwb3dlcl9ncmlkX3JvdXRlcl9zYXZlX3YxJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgdW5sb2NrZWRMZXZlbDogMSxcbiAgY29tcGxldGVkTGV2ZWxzOiBbXSxcbiAgZnVuZGluZzogMCxcbiAgdXBncmFkZXM6IHsgY2FibGVUaWVyOiAwLCB0cmFuc2Zvcm1lclRpZXI6IDAgfSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgYmVzdEVmZmljaWVuY3k6IHt9LFxufTtcblxuZnVuY3Rpb24gaHlkcmF0ZVNhdmUocmF3OiB1bmtub3duKTogU2F2ZURhdGEge1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0JykgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBjb25zdCByID0gcmF3IGFzIFBhcnRpYWw8U2F2ZURhdGE+O1xuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgdW5sb2NrZWRMZXZlbDpcbiAgICAgIE51bWJlci5pc0Zpbml0ZShyLnVubG9ja2VkTGV2ZWwpICYmIChyLnVubG9ja2VkTGV2ZWwgYXMgbnVtYmVyKSA+PSAxXG4gICAgICAgID8gTWF0aC5taW4oTEVWRUxTLmxlbmd0aCwgTWF0aC5mbG9vcihyLnVubG9ja2VkTGV2ZWwgYXMgbnVtYmVyKSlcbiAgICAgICAgOiAxLFxuICAgIGNvbXBsZXRlZExldmVsczogQXJyYXkuaXNBcnJheShyLmNvbXBsZXRlZExldmVscykgPyByLmNvbXBsZXRlZExldmVscyA6IFtdLFxuICAgIGZ1bmRpbmc6IE51bWJlci5pc0Zpbml0ZShyLmZ1bmRpbmcpICYmIChyLmZ1bmRpbmcgYXMgbnVtYmVyKSA+PSAwID8gTWF0aC5mbG9vcihyLmZ1bmRpbmcgYXMgbnVtYmVyKSA6IDAsXG4gICAgdXBncmFkZXM6IHtcbiAgICAgIGNhYmxlVGllcjpcbiAgICAgICAgTnVtYmVyLmlzRmluaXRlKHIudXBncmFkZXM/LmNhYmxlVGllcilcbiAgICAgICAgICA/IE1hdGgubWF4KDAsIE1hdGgubWluKENBQkxFX1RJRVJTLmxlbmd0aCAtIDEsIHIudXBncmFkZXMhLmNhYmxlVGllcikpXG4gICAgICAgICAgOiAwLFxuICAgICAgdHJhbnNmb3JtZXJUaWVyOlxuICAgICAgICBOdW1iZXIuaXNGaW5pdGUoci51cGdyYWRlcz8udHJhbnNmb3JtZXJUaWVyKVxuICAgICAgICAgID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oVFJBTlNGT1JNRVJfVElFUlMubGVuZ3RoIC0gMSwgci51cGdyYWRlcyEudHJhbnNmb3JtZXJUaWVyKSlcbiAgICAgICAgICA6IDAsXG4gICAgfSxcbiAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkoci5zZWVuQ29uY2VwdHMpID8gci5zZWVuQ29uY2VwdHMgOiBbXSxcbiAgICBiZXN0RWZmaWNpZW5jeTogci5iZXN0RWZmaWNpZW5jeSAmJiB0eXBlb2Ygci5iZXN0RWZmaWNpZW5jeSA9PT0gJ29iamVjdCcgPyB7IC4uLnIuYmVzdEVmZmljaWVuY3kgfSA6IHt9LFxuICB9O1xufVxuXG4vKiogUGhhc2VyIDQgVGlsZVNwcml0ZSBoYXJkd2FyZS1yZXBlYXQgVVYgcGF0Y2ggZm9yIGNsZWFuIHRyaWxpbmVhciBtaXBtYXBwaW5nICovXG5mdW5jdGlvbiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQoZ2FtZTogUGhhc2VyLkdhbWUpOiB2b2lkIHtcbiAgY29uc3Qgbm9kZXMgPSAoZ2FtZS5yZW5kZXJlciBhcyB1bmtub3duIGFzIHsgcmVuZGVyTm9kZXM/OiB7IGdldE5vZGU/OiAobjogc3RyaW5nKSA9PiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB9IH0pXG4gICAgPy5yZW5kZXJOb2RlcztcbiAgY29uc3Qgc3VibWl0dGVyID0gbm9kZXM/LmdldE5vZGU/LignU3VibWl0dGVyVGlsZVNwcml0ZScpIGFzIHsgX3JlbmRlck9wdGlvbnM/OiB7IHdyYXBGcmFtZTogYm9vbGVhbiB9IH0gfCB1bmRlZmluZWQ7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJykgYXNcbiAgICB8IHtcbiAgICAgICAgX2h3UmVwZWF0UGF0Y2hlZD86IGJvb2xlYW47XG4gICAgICAgIHJ1bj86IChjdHg6IHVua25vd24sIGdvOiB7IGlzQ3JvcHBlZD86IGJvb2xlYW4gfSwgZWw6IHVua25vd24pID0+IHZvaWQ7XG4gICAgICAgIGZyYW1lPzoge1xuICAgICAgICAgIHNvdXJjZT86IHsgZ2xUZXh0dXJlPzogeyB3cmFwUz86IG51bWJlcjsgd3JhcFQ/OiBudW1iZXIgfSB9O1xuICAgICAgICAgIHUwOiBudW1iZXI7XG4gICAgICAgICAgdjA6IG51bWJlcjtcbiAgICAgICAgICB1MTogbnVtYmVyO1xuICAgICAgICAgIHYxOiBudW1iZXI7XG4gICAgICAgIH07XG4gICAgICAgIHV2TWF0cml4PzogeyBxdWFkOiBudW1iZXJbXSB9O1xuICAgICAgfVxuICAgIHwgdW5kZWZpbmVkO1xuICBpZiAoIXN1Ym1pdHRlciB8fCAhdGV4dHVyZXIgfHwgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCB8fCAhdGV4dHVyZXIucnVuKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAoY3R4LCBnbywgZWwpIHtcbiAgICBvcmlnUnVuLmNhbGwodGhpcywgY3R4LCBnbywgZWwpO1xuICAgIGNvbnN0IGYgPSB0aGlzLmZyYW1lO1xuICAgIGNvbnN0IGdsVGV4ID0gZj8uc291cmNlPy5nbFRleHR1cmU7XG4gICAgY29uc3QgaHdSZXBlYXQgPVxuICAgICAgIWdvLmlzQ3JvcHBlZCAmJlxuICAgICAgZ2xUZXg/LndyYXBTID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBnbFRleD8ud3JhcFQgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGYudTAgPT09IDAgJiZcbiAgICAgIGYudjAgPT09IDEgJiZcbiAgICAgIGYudTEgPT09IDEgJiZcbiAgICAgIGYudjEgPT09IDA7XG4gICAgaWYgKHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucykge1xuICAgICAgc3VibWl0dGVyLl9yZW5kZXJPcHRpb25zLndyYXBGcmFtZSA9ICFod1JlcGVhdDtcbiAgICB9XG4gICAgaWYgKGh3UmVwZWF0ICYmIHRoaXMudXZNYXRyaXgpIHtcbiAgICAgIGNvbnN0IHEgPSB0aGlzLnV2TWF0cml4LnF1YWQ7XG4gICAgICBxWzFdID0gMSAtIHFbMV07XG4gICAgICBxWzNdID0gMSAtIHFbM107XG4gICAgICBxWzVdID0gMSAtIHFbNV07XG4gICAgICBxWzddID0gMSAtIHFbN107XG4gICAgfVxuICB9O1xufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9IGNhdGNoIHtcbiAgICAvLyBQcm9jZWVkIGlmIGZvbnRzIEFQSSB1bmF2YWlsYWJsZVxuICB9XG5cbiAgY29uc3QgbG9hZGVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVEYXRhPihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgY29uc3Qgc2F2ZTogU2F2ZURhdGEgPSBoeWRyYXRlU2F2ZShsb2FkZWQpO1xuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IEdyaWRBdWRpbygpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBjb25zdCBzaW0gPSBuZXcgR3JpZFNpbShMRVZFTFNbMF0sIHNhdmUudXBncmFkZXMpO1xuICBjb25zdCBncmlkU2NlbmUgPSBuZXcgR3JpZFNjZW5lKCk7XG5cbiAgbGV0IHNjcmVlblN0YXRlOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyB8ICd2aWN0b3J5JyA9ICd0aXRsZSc7XG4gIGxldCBtb2RhbE9wZW4gPSBmYWxzZTtcbiAgbGV0IGh1ZCE6IEh1ZENvbnRyb2xsZXI7XG5cbiAgY29uc3QgcGVyc2lzdFNhdmUgPSAoKTogdm9pZCA9PiB7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHNhdmUpO1xuICB9O1xuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogc2F2ZSB9KSwgeyBpbnRlcnZhbE1zOiAxMjAwMCB9KTtcblxuICBjb25zdCBzdGFydExldmVsID0gKGxldmVsSWQ6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGx2bCA9IExFVkVMUy5maW5kKChsKSA9PiBsLmlkID09PSBsZXZlbElkKSA/PyBMRVZFTFNbMF07XG4gICAgc2ltLmxvYWRMZXZlbChsdmwsIHNhdmUudXBncmFkZXMpO1xuICAgIGdyaWRTY2VuZS5yZWJ1aWxkQm9hcmROb2RlcygpO1xuICAgIHNjcmVlblN0YXRlID0gJ3BsYXlpbmcnO1xuICAgIG1vZGFsT3BlbiA9IGZhbHNlO1xuICAgIGdyaWRTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIGh1ZC5oaWRlVGl0bGUoKTtcbiAgICBodWQub25MZXZlbExvYWRlZCgpO1xuICAgIGdyaWRTY2VuZS5sYXlvdXRCb2FyZCgpO1xuXG4gICAgZm9yIChjb25zdCBjaWQgb2YgbHZsLmludHJvQ29uY2VwdElkcykge1xuICAgICAgaHVkLnF1ZXVlQ29uY2VwdChjaWQpO1xuICAgIH1cbiAgICBzeW5jV2luZG93R2FtZSgpO1xuICB9O1xuXG4gIGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHNpbSwgYXVkaW8sIHNhdmUsIHtcbiAgICBvblN0YXJ0R2FtZTogKGxldmVsSWQpID0+IHN0YXJ0TGV2ZWwobGV2ZWxJZCksXG4gICAgb25TZWxlY3RMZXZlbDogKGxldmVsSWQpID0+IHN0YXJ0TGV2ZWwobGV2ZWxJZCksXG4gICAgb25SZXN0YXJ0TGV2ZWw6ICgpID0+IHN0YXJ0TGV2ZWwoc2ltLmxldmVsLmlkKSxcbiAgICBvbkNsZWFyQ2FibGVzOiAoKSA9PiB7XG4gICAgICBzaW0uY2xlYXJBbGxDYWJsZXMoKTtcbiAgICAgIGh1ZC51cGRhdGVIdWQoKTtcbiAgICB9LFxuICAgIG9uQnV5Q2FibGVVcGdyYWRlOiAodGllcikgPT4ge1xuICAgICAgY29uc3QgaW5mbyA9IENBQkxFX1RJRVJTW3RpZXJdO1xuICAgICAgaWYgKCFpbmZvIHx8IHNhdmUuZnVuZGluZyA8IGluZm8uY29zdCB8fCBzYXZlLnVwZ3JhZGVzLmNhYmxlVGllciA+PSB0aWVyKSByZXR1cm47XG4gICAgICBzYXZlLmZ1bmRpbmcgLT0gaW5mby5jb3N0O1xuICAgICAgc2F2ZS51cGdyYWRlcy5jYWJsZVRpZXIgPSB0aWVyO1xuICAgICAgc2ltLnNldFVwZ3JhZGVzKHNhdmUudXBncmFkZXMpO1xuICAgICAgaHVkLnN5bmNTYXZlKHNhdmUpO1xuICAgICAgcGVyc2lzdFNhdmUoKTtcbiAgICB9LFxuICAgIG9uQnV5VHJhbnNmb3JtZXJVcGdyYWRlOiAodGllcikgPT4ge1xuICAgICAgY29uc3QgaW5mbyA9IFRSQU5TRk9STUVSX1RJRVJTW3RpZXJdO1xuICAgICAgaWYgKCFpbmZvIHx8IHNhdmUuZnVuZGluZyA8IGluZm8uY29zdCB8fCBzYXZlLnVwZ3JhZGVzLnRyYW5zZm9ybWVyVGllciA+PSB0aWVyKSByZXR1cm47XG4gICAgICBzYXZlLmZ1bmRpbmcgLT0gaW5mby5jb3N0O1xuICAgICAgc2F2ZS51cGdyYWRlcy50cmFuc2Zvcm1lclRpZXIgPSB0aWVyO1xuICAgICAgc2ltLnNldFVwZ3JhZGVzKHNhdmUudXBncmFkZXMpO1xuICAgICAgaHVkLnN5bmNTYXZlKHNhdmUpO1xuICAgICAgcGVyc2lzdFNhdmUoKTtcbiAgICB9LFxuICAgIG9uQ29uY2VwdERpc21pc3NlZDogKGNvbmNlcHRJZCkgPT4ge1xuICAgICAgaWYgKCFzYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhjb25jZXB0SWQpKSB7XG4gICAgICAgIHNhdmUuc2VlbkNvbmNlcHRzLnB1c2goY29uY2VwdElkKTtcbiAgICAgICAgcGVyc2lzdFNhdmUoKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIG9uTW9kYWxTdGF0ZUNoYW5nZWQ6IChvcGVuKSA9PiB7XG4gICAgICBtb2RhbE9wZW4gPSBvcGVuO1xuICAgICAgZ3JpZFNjZW5lLnNldFBhdXNlZChvcGVuIHx8IHNjcmVlblN0YXRlICE9PSAncGxheWluZycpO1xuICAgIH0sXG4gIH0pO1xuXG4gIGdyaWRTY2VuZS5iaW5kQ29udGV4dChzaW0sIHtcbiAgICBvblNlbGVjdE5vZGU6IChub2RlKSA9PiBodWQub25Ob2RlU2VsZWN0ZWQobm9kZSksXG4gICAgb25DYWJsZVRvZ2dsZWQ6IChyZXN1bHQpID0+IHtcbiAgICAgIGlmIChyZXN1bHQgPT09ICdhZGRlZCcpIGF1ZGlvLnBsYXkoJ2Nvbm5lY3QnKTtcbiAgICAgIGVsc2UgaWYgKHJlc3VsdCA9PT0gJ3JlbW92ZWQnKSBhdWRpby5wbGF5KCdkaXNjb25uZWN0Jyk7XG4gICAgICBodWQudXBkYXRlSHVkKCk7XG4gICAgfSxcbiAgICBvbkZpcnN0R2VzdHVyZTogKCkgPT4gYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKSxcbiAgfSk7XG5cbiAgc2ltLm9uKCd1cGRhdGVkJywgKCkgPT4ge1xuICAgIGh1ZC51cGRhdGVIdWQoKTtcbiAgICBhdWRpby51cGRhdGVUcmFuc2Zvcm1lckh1bShcbiAgICAgIHNpbS5tZXRyaWNzLm1heFRyYW5zZm9ybWVyVGVtcCxcbiAgICAgIHNjcmVlblN0YXRlID09PSAncGxheWluZycgJiYgIW1vZGFsT3BlbiAmJiBzaW0ubWV0cmljcy50b3RhbERlbGl2ZXJlZEt3ID4gMCxcbiAgICApO1xuICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gIH0pO1xuXG4gIHNpbS5vbignY29uY2VwdFRyaWdnZXInLCAoY2lkKSA9PiB7XG4gICAgaHVkLnF1ZXVlQ29uY2VwdChjaWQpO1xuICB9KTtcblxuICBzaW0ub24oJ3N1cmdlV2FybmluZycsICgpID0+IHtcbiAgICBhdWRpby5wbGF5KCdzdXJnZScpO1xuICB9KTtcblxuICBzaW0ub24oJ3N1cmdlU3RhcnRlZCcsICgpID0+IHtcbiAgICBhdWRpby5wbGF5KCdzdXJnZScpO1xuICB9KTtcblxuICBzaW0ub24oJ3RoZXJtYWxUcmlwJywgKG5vZGVOYW1lKSA9PiB7XG4gICAgYXVkaW8ucGxheSgnb3ZlcmxvYWQnKTtcbiAgICBzY3JlZW5TdGF0ZSA9ICdnYW1lb3Zlcic7XG4gICAgZ3JpZFNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICBodWQuc2hvd1RoZXJtYWxUcmlwKG5vZGVOYW1lKTtcbiAgICBzeW5jV2luZG93R2FtZSgpO1xuICB9KTtcblxuICBzaW0ub24oJ2NvbnRyYWN0Q29tcGxldGUnLCAoKSA9PiB7XG4gICAgYXVkaW8ucGxheSgnd2luJyk7XG4gICAgc2NyZWVuU3RhdGUgPSAndmljdG9yeSc7XG4gICAgZ3JpZFNjZW5lLnNldFBhdXNlZCh0cnVlKTtcblxuICAgIGNvbnN0IGx2bElkID0gc2ltLmxldmVsLmlkO1xuICAgIGNvbnN0IGZpcnN0Q2xlYXIgPSAhc2F2ZS5jb21wbGV0ZWRMZXZlbHMuaW5jbHVkZXMobHZsSWQpO1xuICAgIGNvbnN0IHJld2FyZCA9IGZpcnN0Q2xlYXIgPyBzaW0ubGV2ZWwucmV3YXJkRnVuZGluZyA6IE1hdGgucm91bmQoc2ltLmxldmVsLnJld2FyZEZ1bmRpbmcgKiAwLjM1KTtcbiAgICBzYXZlLmZ1bmRpbmcgKz0gcmV3YXJkO1xuICAgIGlmIChmaXJzdENsZWFyKSB7XG4gICAgICBzYXZlLmNvbXBsZXRlZExldmVscy5wdXNoKGx2bElkKTtcbiAgICB9XG4gICAgaWYgKGx2bElkID49IHNhdmUudW5sb2NrZWRMZXZlbCAmJiBsdmxJZCA8IExFVkVMUy5sZW5ndGgpIHtcbiAgICAgIHNhdmUudW5sb2NrZWRMZXZlbCA9IGx2bElkICsgMTtcbiAgICB9XG4gICAgc2F2ZS5iZXN0RWZmaWNpZW5jeVtsdmxJZF0gPSBNYXRoLm1heChzYXZlLmJlc3RFZmZpY2llbmN5W2x2bElkXSA/PyAwLCBzaW0ubWV0cmljcy5lZmZpY2llbmN5UGN0KTtcbiAgICBodWQuc3luY1NhdmUoc2F2ZSk7XG4gICAgcGVyc2lzdFNhdmUoKTtcbiAgICBodWQuc2hvd0NvbnRyYWN0Q29tcGxldGUocmV3YXJkKTtcbiAgICBzeW5jV2luZG93R2FtZSgpO1xuICB9KTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA3MGQyMCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0LFxuICAgIH0sXG4gICAgc2NlbmU6IFtncmlkU2NlbmVdLFxuICB9KTtcblxuICAvLyBLZWVwIGNhbnZhcyByZXNpbGllbnQgYWdhaW5zdCBXZWJHTCBjb250ZXh0IGxvc3NcbiAgZ2FtZS5ldmVudHMub25jZShQaGFzZXIuQ29yZS5FdmVudHMuUkVBRFksICgpID0+IHtcbiAgICBncmlkU2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBncmlkU2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgICAgfSk7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgICAgIGlmIChzY3JlZW5TdGF0ZSA9PT0gJ3BsYXlpbmcnICYmICFtb2RhbE9wZW4pIHtcbiAgICAgICAgICBncmlkU2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICBjb25zdCBzeW5jV2luZG93R2FtZSA9ICgpOiB2b2lkID0+IHtcbiAgICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gICAgd2luZG93LmdhbWUuc3RhdGUuc2NyZWVuID0gc2NyZWVuU3RhdGU7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuc2NvcmUgPSBzYXZlLmZ1bmRpbmcgKyBzaW0ubWV0cmljcy5lZmZpY2llbmN5UGN0ICogMTA7XG4gICAgd2luZG93LmdhbWUuc3RhdGUubGl2ZXMgPSBzaW0ubWV0cmljcy50aGVybWFsVHJpcHBlZCA/IDAgOiAxO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmxldmVsSWQgPSBzaW0ubGV2ZWwuaWQ7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuZWZmaWNpZW5jeVBjdCA9IHNpbS5tZXRyaWNzLmVmZmljaWVuY3lQY3Q7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuaGVhdExvc3NLdyA9IE1hdGgucm91bmQoc2ltLm1ldHJpY3MudG90YWxIZWF0TG9zc0t3ICogMTApIC8gMTA7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuZnVuZGluZyA9IHNhdmUuZnVuZGluZztcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5jYWJsZUNvdW50ID0gc2ltLmNhYmxlcy5sZW5ndGg7XG4gICAgd2luZG93LmdhbWUuc3RhdGUudHV0b3JpYWxTdGVwID0gc2ltLm1ldHJpY3MudHV0b3JpYWxTdGVwO1xuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIHN0YXRlOiB7XG4gICAgICBzY3JlZW46IHNjcmVlblN0YXRlLFxuICAgICAgc2NvcmU6IDAsXG4gICAgICBsaXZlczogMSxcbiAgICAgIGxldmVsSWQ6IDEsXG4gICAgICBlZmZpY2llbmN5UGN0OiAwLFxuICAgICAgaGVhdExvc3NLdzogMCxcbiAgICAgIGZ1bmRpbmc6IHNhdmUuZnVuZGluZyxcbiAgICAgIGNhYmxlQ291bnQ6IDAsXG4gICAgICB0dXRvcmlhbFN0ZXA6IDAsXG4gICAgICBwbGF5ZXI6IHsgeDogMCwgeTogMCB9LFxuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGdyaWRTY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBpZiAoc2NyZWVuU3RhdGUgPT09ICdwbGF5aW5nJyAmJiAhbW9kYWxPcGVuKSB7XG4gICAgICAgIGdyaWRTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgfVxuICAgIH0sXG4gICAgc3RhcnRMZXZlbChsZXZlbElkOiBudW1iZXIpIHtcbiAgICAgIHN0YXJ0TGV2ZWwobGV2ZWxJZCk7XG4gICAgfSxcbiAgICBjb25uZWN0Tm9kZXMoZnJvbUlkOiBzdHJpbmcsIHRvSWQ6IHN0cmluZykge1xuICAgICAgY29uc3QgcmVzID0gc2ltLnRvZ2dsZUNhYmxlKGZyb21JZCwgdG9JZCk7XG4gICAgICBodWQudXBkYXRlSHVkKCk7XG4gICAgICBzeW5jV2luZG93R2FtZSgpO1xuICAgICAgcmV0dXJuIHJlcyA9PT0gJ2FkZGVkJztcbiAgICB9LFxuICAgIHNldFRyYW5zZm9ybWVyUmF0aW8obm9kZUlkOiBzdHJpbmcsIHByaW1hcnlUdXJuczogbnVtYmVyLCBzZWNvbmRhcnlUdXJuczogbnVtYmVyKSB7XG4gICAgICBzaW0uc2V0VHJhbnNmb3JtZXJSYXRpbyhub2RlSWQsIHByaW1hcnlUdXJucywgc2Vjb25kYXJ5VHVybnMpO1xuICAgICAgaHVkLnVwZGF0ZUh1ZCgpO1xuICAgICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgICB9LFxuICAgIHNldExvYWRQaGFzZShub2RlSWQ6IHN0cmluZywgcGhhc2U6IFBoYXNlSWQpIHtcbiAgICAgIHNpbS5zZXRMb2FkUGhhc2Uobm9kZUlkLCBwaGFzZSk7XG4gICAgICBodWQudXBkYXRlSHVkKCk7XG4gICAgICBzeW5jV2luZG93R2FtZSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIEdyaWRBdWRpbyB7XG4gIHB1YmxpYyByZWFkb25seSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgaHVtT3NjMTogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBodW1Pc2MyOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGh1bUZpbHRlcjogQmlxdWFkRmlsdGVyTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGh1bUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAncGdyX211dGVkX3YxJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9ncmlkLm1wMycsXG4gICAgICAgIGNvbm5lY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2Nvbm5lY3Qud2F2JyxcbiAgICAgICAgZGlzY29ubmVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfZGlzY29ubmVjdC53YXYnLFxuICAgICAgICBjb2lsOiAnYXNzZXRzL2F1ZGlvL3NmeF9jb2lsX3RpY2sud2F2JyxcbiAgICAgICAgcGhhc2U6ICdhc3NldHMvYXVkaW8vc2Z4X3BoYXNlX2NsaWNrLndhdicsXG4gICAgICAgIHN1cmdlOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdXJnZV9hbGFybS53YXYnLFxuICAgICAgICB3aW46ICdhc3NldHMvYXVkaW8vc2Z4X2NvbnRyYWN0X3dpbi53YXYnLFxuICAgICAgICB1cGdyYWRlOiAnYXNzZXRzL2F1ZGlvL3NmeF91cGdyYWRlLndhdicsXG4gICAgICAgIG92ZXJsb2FkOiAnYXNzZXRzL2F1ZGlvL3NmeF9vdmVybG9hZC53YXYnLFxuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB0aGlzLmVuc3VyZVRyYW5zZm9ybWVySHVtKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBlbnN1cmVUcmFuc2Zvcm1lckh1bSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5odW1Pc2MxIHx8ICF0aGlzLm1hbmFnZXIuY29udGV4dCB8fCAhdGhpcy5tYW5hZ2VyLnNmeEdhaW4pIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgICBjb25zdCBvc2MxID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IG9zYzIgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG5cbiAgICAgIG9zYzEudHlwZSA9ICdzYXd0b290aCc7XG4gICAgICBvc2MxLmZyZXF1ZW5jeS52YWx1ZSA9IDYwO1xuICAgICAgb3NjMi50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYzIuZnJlcXVlbmN5LnZhbHVlID0gMTIwO1xuXG4gICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSAyMjA7XG4gICAgICBmaWx0ZXIuUS52YWx1ZSA9IDIuNDtcblxuICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gMC4wMDAxO1xuXG4gICAgICBvc2MxLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIG9zYzIuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QodGhpcy5tYW5hZ2VyLnNmeEdhaW4pO1xuXG4gICAgICBvc2MxLnN0YXJ0KCk7XG4gICAgICBvc2MyLnN0YXJ0KCk7XG5cbiAgICAgIHRoaXMuaHVtT3NjMSA9IG9zYzE7XG4gICAgICB0aGlzLmh1bU9zYzIgPSBvc2MyO1xuICAgICAgdGhpcy5odW1GaWx0ZXIgPSBmaWx0ZXI7XG4gICAgICB0aGlzLmh1bUdhaW4gPSBnYWluO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGlmIEF1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZVxuICAgIH1cbiAgfVxuXG4gIC8qKiBNb2R1bGF0ZSBkeW5hbWljIHRyYW5zZm9ybWVyIGh1bSBiYXNlZCBvbiBwZWFrIHRlbXBlcmF0dXJlICgwLi4xMDApIGFuZCBncmlkIGxvYWQgKi9cbiAgcHVibGljIHVwZGF0ZVRyYW5zZm9ybWVySHVtKG1heFRlbXA6IG51bWJlciwgZW5lcmdpemVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmh1bUdhaW4gfHwgIXRoaXMuaHVtT3NjMSB8fCAhdGhpcy5odW1Pc2MyIHx8ICF0aGlzLmh1bUZpbHRlciB8fCAhdGhpcy5tYW5hZ2VyLmNvbnRleHQpIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgbm93ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQuY3VycmVudFRpbWU7XG4gICAgY29uc3QgdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIG1heFRlbXAgLyAxMDApKTtcbiAgICBjb25zdCB0YXJnZXRHYWluID0gZW5lcmdpemVkID8gMC4wMTggKyB0ICogdCAqIDAuMTYgOiAwLjAwMDE7XG4gICAgY29uc3QgYmFzZUZyZXEgPSA2MCArIHQgKiA0ODsgLy8gNjAgSHogbm9ybWFsIC0+IHVwIHRvIDEwOCBIeiBzdHJhaW5lZCBodW1cbiAgICB0aGlzLmh1bUdhaW4uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUodGFyZ2V0R2Fpbiwgbm93LCAwLjEyKTtcbiAgICB0aGlzLmh1bU9zYzEuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZShiYXNlRnJlcSwgbm93LCAwLjEyKTtcbiAgICB0aGlzLmh1bU9zYzIuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZShiYXNlRnJlcSAqIDIsIG5vdywgMC4xMik7XG4gICAgdGhpcy5odW1GaWx0ZXIuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZSgyMDAgKyB0ICogOTAwLCBub3csIDAuMTIpO1xuICB9XG5cbiAgcHVibGljIHBsYXkoa2V5OiAnY29ubmVjdCcgfCAnZGlzY29ubmVjdCcgfCAnY29pbCcgfCAncGhhc2UnIHwgJ3N1cmdlJyB8ICd3aW4nIHwgJ3VwZ3JhZGUnIHwgJ292ZXJsb2FkJyk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIHsgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBMZXZlbENvbmZpZyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IExFVkVMUzogTGV2ZWxDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIGNvZGU6ICdDT05UUkFDVCAwMScsXG4gICAgbmFtZTogJ1dhciBvZiB0aGUgQ3VycmVudHMnLFxuICAgIHN1YnRpdGxlOiAnMjAwIGttIFdpcmUgXHUyMDE0IERpc2NvdmVyIHdoeSBIaWdoLVZvbHRhZ2UgQUMgYmVhdHMgTG93LVZvbHRhZ2UgREMnLFxuICAgIHJld2FyZEZ1bmRpbmc6IDM1MCxcbiAgICBib2FyZFNwYW5LbTogMjgwLFxuICAgIHRhcmdldEVmZmljaWVuY3k6IDg1LFxuICAgIHRhcmdldFBoYXNlQmFsYW5jZTogMCxcbiAgICBob2xkU2Vjb25kczogNCxcbiAgICB0aHJlZVBoYXNlRW5hYmxlZDogZmFsc2UsXG4gICAgc3VyZ2VzRW5hYmxlZDogZmFsc2UsXG4gICAgaXNUdXRvcmlhbDogdHJ1ZSxcbiAgICBpbnRyb0NvbmNlcHRJZHM6IFtdLFxuICAgIG5vZGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZGMxJyxcbiAgICAgICAga2luZDogJ3BsYW50X2RjJyxcbiAgICAgICAgbGFiZWw6ICdEQyBEeW5hbW8gKDEyMFYpJyxcbiAgICAgICAgbng6IDAuMTQsXG4gICAgICAgIG55OiAwLjI4LFxuICAgICAgICBzb3VyY2VWb2x0YWdlOiAxMjAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2FjMScsXG4gICAgICAgIGtpbmQ6ICdwbGFudF9hYycsXG4gICAgICAgIGxhYmVsOiAnQUMgVHVyYmluZSAoMTIwViknLFxuICAgICAgICBueDogMC4xNCxcbiAgICAgICAgbnk6IDAuNzIsXG4gICAgICAgIHNvdXJjZVZvbHRhZ2U6IDEyMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndHhfdXAnLFxuICAgICAgICBraW5kOiAndHJhbnNmb3JtZXInLFxuICAgICAgICBsYWJlbDogJ1N0ZXAtVXAgU3ViJyxcbiAgICAgICAgbng6IDAuMzQsXG4gICAgICAgIG55OiAwLjcyLFxuICAgICAgICBwcmltYXJ5VHVybnM6IDEsXG4gICAgICAgIHNlY29uZGFyeVR1cm5zOiAxLFxuICAgICAgICByYXRlZEt3OiA0MCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndHhfZG4nLFxuICAgICAgICBraW5kOiAndHJhbnNmb3JtZXInLFxuICAgICAgICBsYWJlbDogJ1N0ZXAtRG93biBTdWInLFxuICAgICAgICBueDogMC43MCxcbiAgICAgICAgbnk6IDAuNTIsXG4gICAgICAgIHByaW1hcnlUdXJuczogMSxcbiAgICAgICAgc2Vjb25kYXJ5VHVybnM6IDEsXG4gICAgICAgIHJhdGVkS3c6IDQwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdob21lMScsXG4gICAgICAgIGtpbmQ6ICdob21lJyxcbiAgICAgICAgbGFiZWw6ICdPYWtyaWRnZSBIb21lcycsXG4gICAgICAgIG54OiAwLjg3LFxuICAgICAgICBueTogMC41MixcbiAgICAgICAgZGVtYW5kS3c6IDEyLFxuICAgICAgICBzYWZlTWluVjogMTAwLFxuICAgICAgICBzYWZlTWF4VjogMTQ1LFxuICAgICAgICBwaGFzZTogJ0EnLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgY29kZTogJ0NPTlRSQUNUIDAyJyxcbiAgICBuYW1lOiAnVmFsbGV5IFN1YnN0YXRpb24nLFxuICAgIHN1YnRpdGxlOiAnNDAwIGttIENvcnJpZG9yIFx1MjAxNCBCb29zdCBBQyA1MFx1MDBEN1x1MjAxMzEwMFx1MDBENyBmb3IgSG9tZXMgKDEyMFYpICYgUGxhemEgKDI0MFYpJyxcbiAgICByZXdhcmRGdW5kaW5nOiA1MDAsXG4gICAgYm9hcmRTcGFuS206IDQ4MCxcbiAgICB0YXJnZXRFZmZpY2llbmN5OiA5MCxcbiAgICB0YXJnZXRQaGFzZUJhbGFuY2U6IDAsXG4gICAgaG9sZFNlY29uZHM6IDYsXG4gICAgdGhyZWVQaGFzZUVuYWJsZWQ6IGZhbHNlLFxuICAgIHN1cmdlc0VuYWJsZWQ6IGZhbHNlLFxuICAgIGludHJvQ29uY2VwdElkczogWyd1cGdyYWRlc19tYXRlcmlhbHMnXSxcbiAgICBub2RlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2FjMScsXG4gICAgICAgIGtpbmQ6ICdwbGFudF9hYycsXG4gICAgICAgIGxhYmVsOiAnUml2ZXIgQUMgUGxhbnQgKDEyMFYpJyxcbiAgICAgICAgbng6IDAuMTIsXG4gICAgICAgIG55OiAwLjUwLFxuICAgICAgICBzb3VyY2VWb2x0YWdlOiAxMjAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3R4X3VwJyxcbiAgICAgICAga2luZDogJ3RyYW5zZm9ybWVyJyxcbiAgICAgICAgbGFiZWw6ICdWYWxsZXkgU3RlcC1VcCcsXG4gICAgICAgIG54OiAwLjI4LFxuICAgICAgICBueTogMC41MCxcbiAgICAgICAgcHJpbWFyeVR1cm5zOiAxLFxuICAgICAgICBzZWNvbmRhcnlUdXJuczogMTAsXG4gICAgICAgIHJhdGVkS3c6IDY1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdweWxvbjEnLFxuICAgICAgICBraW5kOiAncHlsb24nLFxuICAgICAgICBsYWJlbDogJ1JpZGdlIFB5bG9uJyxcbiAgICAgICAgbng6IDAuNTIsXG4gICAgICAgIG55OiAwLjUwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0eF9ob21lJyxcbiAgICAgICAga2luZDogJ3RyYW5zZm9ybWVyJyxcbiAgICAgICAgbGFiZWw6ICdOb3J0aCBTdGVwLURvd24nLFxuICAgICAgICBueDogMC43MixcbiAgICAgICAgbnk6IDAuMjgsXG4gICAgICAgIHByaW1hcnlUdXJuczogMTAsXG4gICAgICAgIHNlY29uZGFyeVR1cm5zOiAxLFxuICAgICAgICByYXRlZEt3OiA0NSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndHhfYml6JyxcbiAgICAgICAga2luZDogJ3RyYW5zZm9ybWVyJyxcbiAgICAgICAgbGFiZWw6ICdQbGF6YSBTdGVwLURvd24nLFxuICAgICAgICBueDogMC43MixcbiAgICAgICAgbnk6IDAuNzIsXG4gICAgICAgIHByaW1hcnlUdXJuczogMTAsXG4gICAgICAgIHNlY29uZGFyeVR1cm5zOiAxLFxuICAgICAgICByYXRlZEt3OiA1NSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaG9tZTEnLFxuICAgICAgICBraW5kOiAnaG9tZScsXG4gICAgICAgIGxhYmVsOiAnTWFwbGUgSG9tZXMgKDEyMFYpJyxcbiAgICAgICAgbng6IDAuODgsXG4gICAgICAgIG55OiAwLjI4LFxuICAgICAgICBkZW1hbmRLdzogMTgsXG4gICAgICAgIHNhZmVNaW5WOiAxMDAsXG4gICAgICAgIHNhZmVNYXhWOiAxNDUsXG4gICAgICAgIHBoYXNlOiAnQScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2JpejEnLFxuICAgICAgICBraW5kOiAnYnVzaW5lc3MnLFxuICAgICAgICBsYWJlbDogJ0Rvd250b3duIFBsYXphICgyNDBWKScsXG4gICAgICAgIG54OiAwLjg4LFxuICAgICAgICBueTogMC43MixcbiAgICAgICAgZGVtYW5kS3c6IDI2LFxuICAgICAgICBzYWZlTWluVjogMjAwLFxuICAgICAgICBzYWZlTWF4VjogMjcwLFxuICAgICAgICBwaGFzZTogJ0InLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgY29kZTogJ0NPTlRSQUNUIDAzJyxcbiAgICBuYW1lOiAnVHJpLVBoYXNlIEhhcmJvcicsXG4gICAgc3VidGl0bGU6ICdCYWxhbmNlIFBoYXNlcyBBLCBCLCBhbmQgQyB0byBjYW5jZWwgTmV1dHJhbCByZXR1cm4gY3VycmVudCcsXG4gICAgcmV3YXJkRnVuZGluZzogNjUwLFxuICAgIGJvYXJkU3BhbkttOiA0MjAsXG4gICAgdGFyZ2V0RWZmaWNpZW5jeTogODgsXG4gICAgdGFyZ2V0UGhhc2VCYWxhbmNlOiA4NSxcbiAgICBob2xkU2Vjb25kczogNyxcbiAgICB0aHJlZVBoYXNlRW5hYmxlZDogdHJ1ZSxcbiAgICBzdXJnZXNFbmFibGVkOiBmYWxzZSxcbiAgICBpbnRyb0NvbmNlcHRJZHM6IFsndGhyZWVfcGhhc2UnXSxcbiAgICBub2RlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2FjMScsXG4gICAgICAgIGtpbmQ6ICdwbGFudF9hYycsXG4gICAgICAgIGxhYmVsOiAnSGFyYm9yIDMtUGhhc2UgKDEyMFYpJyxcbiAgICAgICAgbng6IDAuMTIsXG4gICAgICAgIG55OiAwLjUwLFxuICAgICAgICBzb3VyY2VWb2x0YWdlOiAxMjAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3R4X3VwJyxcbiAgICAgICAga2luZDogJ3RyYW5zZm9ybWVyJyxcbiAgICAgICAgbGFiZWw6ICdNYWluIFN0ZXAtVXAnLFxuICAgICAgICBueDogMC4yOSxcbiAgICAgICAgbnk6IDAuNTAsXG4gICAgICAgIHByaW1hcnlUdXJuczogMSxcbiAgICAgICAgc2Vjb25kYXJ5VHVybnM6IDUwLFxuICAgICAgICByYXRlZEt3OiA5MCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncHlsb24xJyxcbiAgICAgICAga2luZDogJ3B5bG9uJyxcbiAgICAgICAgbGFiZWw6ICdIYXJib3IgU3BsaXQgUHlsb24nLFxuICAgICAgICBueDogMC41MSxcbiAgICAgICAgbnk6IDAuNTAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3R4X24nLFxuICAgICAgICBraW5kOiAndHJhbnNmb3JtZXInLFxuICAgICAgICBsYWJlbDogJ05vcnRoIFN1YicsXG4gICAgICAgIG54OiAwLjcxLFxuICAgICAgICBueTogMC4yMixcbiAgICAgICAgcHJpbWFyeVR1cm5zOiA1MCxcbiAgICAgICAgc2Vjb25kYXJ5VHVybnM6IDEsXG4gICAgICAgIHJhdGVkS3c6IDQ1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0eF9tJyxcbiAgICAgICAga2luZDogJ3RyYW5zZm9ybWVyJyxcbiAgICAgICAgbGFiZWw6ICdDZW50cmFsIFN1YicsXG4gICAgICAgIG54OiAwLjcxLFxuICAgICAgICBueTogMC41MCxcbiAgICAgICAgcHJpbWFyeVR1cm5zOiAyNSxcbiAgICAgICAgc2Vjb25kYXJ5VHVybnM6IDEsXG4gICAgICAgIHJhdGVkS3c6IDQ1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0eF9zJyxcbiAgICAgICAga2luZDogJ3RyYW5zZm9ybWVyJyxcbiAgICAgICAgbGFiZWw6ICdTb3V0aCBTdWInLFxuICAgICAgICBueDogMC43MSxcbiAgICAgICAgbnk6IDAuNzgsXG4gICAgICAgIHByaW1hcnlUdXJuczogNTAsXG4gICAgICAgIHNlY29uZGFyeVR1cm5zOiAxLFxuICAgICAgICByYXRlZEt3OiA0NSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaG9tZTEnLFxuICAgICAgICBraW5kOiAnaG9tZScsXG4gICAgICAgIGxhYmVsOiAnQmF5dmlldyBIb21lcycsXG4gICAgICAgIG54OiAwLjg4LFxuICAgICAgICBueTogMC4yMixcbiAgICAgICAgZGVtYW5kS3c6IDIwLFxuICAgICAgICBzYWZlTWluVjogMTAwLFxuICAgICAgICBzYWZlTWF4VjogMTQ1LFxuICAgICAgICBwaGFzZTogJ0EnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiaXoxJyxcbiAgICAgICAga2luZDogJ2J1c2luZXNzJyxcbiAgICAgICAgbGFiZWw6ICdIYXJib3IgT2ZmaWNlcycsXG4gICAgICAgIG54OiAwLjg4LFxuICAgICAgICBueTogMC41MCxcbiAgICAgICAgZGVtYW5kS3c6IDIwLFxuICAgICAgICBzYWZlTWluVjogMjAwLFxuICAgICAgICBzYWZlTWF4VjogMjcwLFxuICAgICAgICBwaGFzZTogJ0EnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdob21lMicsXG4gICAgICAgIGtpbmQ6ICdob21lJyxcbiAgICAgICAgbGFiZWw6ICdTb3V0aCBEb2NrcyBIb21lcycsXG4gICAgICAgIG54OiAwLjg4LFxuICAgICAgICBueTogMC43OCxcbiAgICAgICAgZGVtYW5kS3c6IDIwLFxuICAgICAgICBzYWZlTWluVjogMTAwLFxuICAgICAgICBzYWZlTWF4VjogMTQ1LFxuICAgICAgICBwaGFzZTogJ0EnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGluaXRpYWxDYWJsZXM6IFtcbiAgICAgIFsnYWMxJywgJ3R4X3VwJ10sXG4gICAgICBbJ3R4X3VwJywgJ3B5bG9uMSddLFxuICAgICAgWydweWxvbjEnLCAndHhfbiddLFxuICAgICAgWydweWxvbjEnLCAndHhfbSddLFxuICAgICAgWydweWxvbjEnLCAndHhfcyddLFxuICAgICAgWyd0eF9uJywgJ2hvbWUxJ10sXG4gICAgICBbJ3R4X20nLCAnYml6MSddLFxuICAgICAgWyd0eF9zJywgJ2hvbWUyJ10sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIGNvZGU6ICdDT05UUkFDVCAwNCcsXG4gICAgbmFtZTogJ0ZvdW5kcnkgUmlkZ2UnLFxuICAgIHN1YnRpdGxlOiAnU3Vydml2ZSBJbmR1c3RyaWFsIFN1cmdlIFNwaWtlcyB3aXRob3V0IG92ZXJoZWF0aW5nIHRyYW5zZm9ybWVycycsXG4gICAgcmV3YXJkRnVuZGluZzogODUwLFxuICAgIGJvYXJkU3BhbkttOiA1MjAsXG4gICAgdGFyZ2V0RWZmaWNpZW5jeTogODgsXG4gICAgdGFyZ2V0UGhhc2VCYWxhbmNlOiA4MCxcbiAgICBob2xkU2Vjb25kczogMTIsXG4gICAgdGhyZWVQaGFzZUVuYWJsZWQ6IHRydWUsXG4gICAgc3VyZ2VzRW5hYmxlZDogdHJ1ZSxcbiAgICBpbnRyb0NvbmNlcHRJZHM6IFsnaW5kdXN0cmlhbF9zdXJnZSddLFxuICAgIG5vZGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYWMxJyxcbiAgICAgICAga2luZDogJ3BsYW50X2FjJyxcbiAgICAgICAgbGFiZWw6ICdIeWRybyAzLVBoYXNlICgyNDBWKScsXG4gICAgICAgIG54OiAwLjExLFxuICAgICAgICBueTogMC41MCxcbiAgICAgICAgc291cmNlVm9sdGFnZTogMjQwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0eF91cCcsXG4gICAgICAgIGtpbmQ6ICd0cmFuc2Zvcm1lcicsXG4gICAgICAgIGxhYmVsOiAnUHJpbWFyeSBTdGVwLVVwJyxcbiAgICAgICAgbng6IDAuMjgsXG4gICAgICAgIG55OiAwLjUwLFxuICAgICAgICBwcmltYXJ5VHVybnM6IDEsXG4gICAgICAgIHNlY29uZGFyeVR1cm5zOiA1MCxcbiAgICAgICAgcmF0ZWRLdzogOTUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3B5bG9uMScsXG4gICAgICAgIGtpbmQ6ICdweWxvbicsXG4gICAgICAgIGxhYmVsOiAnU3VtbWl0IFRvd2VyJyxcbiAgICAgICAgbng6IDAuNTAsXG4gICAgICAgIG55OiAwLjUwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0eF90b3AnLFxuICAgICAgICBraW5kOiAndHJhbnNmb3JtZXInLFxuICAgICAgICBsYWJlbDogJ1Rvd24gU3ViJyxcbiAgICAgICAgbng6IDAuNzAsXG4gICAgICAgIG55OiAwLjI0LFxuICAgICAgICBwcmltYXJ5VHVybnM6IDEwMCxcbiAgICAgICAgc2Vjb25kYXJ5VHVybnM6IDEsXG4gICAgICAgIHJhdGVkS3c6IDUwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0eF9taWQnLFxuICAgICAgICBraW5kOiAndHJhbnNmb3JtZXInLFxuICAgICAgICBsYWJlbDogJ0NvbW1lcmNlIFN1YicsXG4gICAgICAgIG54OiAwLjcwLFxuICAgICAgICBueTogMC41MCxcbiAgICAgICAgcHJpbWFyeVR1cm5zOiA1MCxcbiAgICAgICAgc2Vjb25kYXJ5VHVybnM6IDEsXG4gICAgICAgIHJhdGVkS3c6IDU1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0eF9pbmQnLFxuICAgICAgICBraW5kOiAndHJhbnNmb3JtZXInLFxuICAgICAgICBsYWJlbDogJ0ZvdW5kcnkgU3ViJyxcbiAgICAgICAgbng6IDAuNzAsXG4gICAgICAgIG55OiAwLjc4LFxuICAgICAgICBwcmltYXJ5VHVybnM6IDI1LFxuICAgICAgICBzZWNvbmRhcnlUdXJuczogMSxcbiAgICAgICAgcmF0ZWRLdzogNjUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2hvbWUxJyxcbiAgICAgICAga2luZDogJ2hvbWUnLFxuICAgICAgICBsYWJlbDogJ0hpbGxzaWRlIEhvbWVzJyxcbiAgICAgICAgbng6IDAuODgsXG4gICAgICAgIG55OiAwLjI0LFxuICAgICAgICBkZW1hbmRLdzogMjIsXG4gICAgICAgIHNhZmVNaW5WOiAxMDAsXG4gICAgICAgIHNhZmVNYXhWOiAxNDUsXG4gICAgICAgIHBoYXNlOiAnQScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2JpejEnLFxuICAgICAgICBraW5kOiAnYnVzaW5lc3MnLFxuICAgICAgICBsYWJlbDogJ1RlY2ggUGFyaycsXG4gICAgICAgIG54OiAwLjg4LFxuICAgICAgICBueTogMC41MCxcbiAgICAgICAgZGVtYW5kS3c6IDI0LFxuICAgICAgICBzYWZlTWluVjogMjAwLFxuICAgICAgICBzYWZlTWF4VjogMjcwLFxuICAgICAgICBwaGFzZTogJ0InLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdpbmQxJyxcbiAgICAgICAga2luZDogJ2luZHVzdHJpYWwnLFxuICAgICAgICBsYWJlbDogJ1N0ZWVsIEZvdW5kcnknLFxuICAgICAgICBueDogMC44OCxcbiAgICAgICAgbnk6IDAuNzgsXG4gICAgICAgIGRlbWFuZEt3OiAyNixcbiAgICAgICAgc2FmZU1pblY6IDQyMCxcbiAgICAgICAgc2FmZU1heFY6IDU0MCxcbiAgICAgICAgcGhhc2U6ICdCJyxcbiAgICAgICAgY2FuU3VyZ2U6IHRydWUsXG4gICAgICAgIHN1cmdlTXVsdGlwbGllcjogMS43NSxcbiAgICAgICAgc3VyZ2VJbnRlcnZhbFNlYzogMTEsXG4gICAgICAgIHN1cmdlRHVyYXRpb25TZWM6IDUsXG4gICAgICB9LFxuICAgIF0sXG4gICAgaW5pdGlhbENhYmxlczogW1xuICAgICAgWydhYzEnLCAndHhfdXAnXSxcbiAgICAgIFsndHhfdXAnLCAncHlsb24xJ10sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiA1LFxuICAgIGNvZGU6ICdDT05UUkFDVCAwNScsXG4gICAgbmFtZTogJ01ldHJvIEdyaWQgTWFzdGVyJyxcbiAgICBzdWJ0aXRsZTogJ0Z1bGwgcmVnaW9uYWwgMy1waGFzZSBncmlkIHdpdGggc3RhZ2dlcmVkIGluZHVzdHJpYWwgc3VyZ2VzJyxcbiAgICByZXdhcmRGdW5kaW5nOiAxMjAwLFxuICAgIGJvYXJkU3BhbkttOiA2MDAsXG4gICAgdGFyZ2V0RWZmaWNpZW5jeTogOTAsXG4gICAgdGFyZ2V0UGhhc2VCYWxhbmNlOiA4NSxcbiAgICBob2xkU2Vjb25kczogMTUsXG4gICAgdGhyZWVQaGFzZUVuYWJsZWQ6IHRydWUsXG4gICAgc3VyZ2VzRW5hYmxlZDogdHJ1ZSxcbiAgICBpbnRyb0NvbmNlcHRJZHM6IFtdLFxuICAgIG5vZGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYWMxJyxcbiAgICAgICAga2luZDogJ3BsYW50X2FjJyxcbiAgICAgICAgbGFiZWw6ICdNZXRybyBUdXJiaW5lICgyNDBWKScsXG4gICAgICAgIG54OiAwLjEwLFxuICAgICAgICBueTogMC41MCxcbiAgICAgICAgc291cmNlVm9sdGFnZTogMjQwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0eF91cCcsXG4gICAgICAgIGtpbmQ6ICd0cmFuc2Zvcm1lcicsXG4gICAgICAgIGxhYmVsOiAnSFYgVHJ1bmsgU3RlcC1VcCcsXG4gICAgICAgIG54OiAwLjI2LFxuICAgICAgICBueTogMC41MCxcbiAgICAgICAgcHJpbWFyeVR1cm5zOiAxLFxuICAgICAgICBzZWNvbmRhcnlUdXJuczogMTAwLFxuICAgICAgICByYXRlZEt3OiAxMzUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3B5bG9uX24nLFxuICAgICAgICBraW5kOiAncHlsb24nLFxuICAgICAgICBsYWJlbDogJ05vcnRoIENvcnJpZG9yJyxcbiAgICAgICAgbng6IDAuNDcsXG4gICAgICAgIG55OiAwLjMwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdweWxvbl9zJyxcbiAgICAgICAga2luZDogJ3B5bG9uJyxcbiAgICAgICAgbGFiZWw6ICdTb3V0aCBDb3JyaWRvcicsXG4gICAgICAgIG54OiAwLjQ3LFxuICAgICAgICBueTogMC43MCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndHhfMScsXG4gICAgICAgIGtpbmQ6ICd0cmFuc2Zvcm1lcicsXG4gICAgICAgIGxhYmVsOiAnU3VidXJicyBTdWInLFxuICAgICAgICBueDogMC42OSxcbiAgICAgICAgbnk6IDAuMTgsXG4gICAgICAgIHByaW1hcnlUdXJuczogMTAwLFxuICAgICAgICBzZWNvbmRhcnlUdXJuczogMSxcbiAgICAgICAgcmF0ZWRLdzogNTUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3R4XzInLFxuICAgICAgICBraW5kOiAndHJhbnNmb3JtZXInLFxuICAgICAgICBsYWJlbDogJ01pZHRvd24gU3ViJyxcbiAgICAgICAgbng6IDAuNjksXG4gICAgICAgIG55OiAwLjQwLFxuICAgICAgICBwcmltYXJ5VHVybnM6IDEwMCxcbiAgICAgICAgc2Vjb25kYXJ5VHVybnM6IDEsXG4gICAgICAgIHJhdGVkS3c6IDY1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0eF8zJyxcbiAgICAgICAga2luZDogJ3RyYW5zZm9ybWVyJyxcbiAgICAgICAgbGFiZWw6ICdSb2JvdGljcyBTdWInLFxuICAgICAgICBueDogMC42OSxcbiAgICAgICAgbnk6IDAuNjIsXG4gICAgICAgIHByaW1hcnlUdXJuczogNTAsXG4gICAgICAgIHNlY29uZGFyeVR1cm5zOiAxLFxuICAgICAgICByYXRlZEt3OiA3NSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndHhfNCcsXG4gICAgICAgIGtpbmQ6ICd0cmFuc2Zvcm1lcicsXG4gICAgICAgIGxhYmVsOiAnU21lbHRlciBTdWInLFxuICAgICAgICBueDogMC42OSxcbiAgICAgICAgbnk6IDAuODQsXG4gICAgICAgIHByaW1hcnlUdXJuczogNTAsXG4gICAgICAgIHNlY29uZGFyeVR1cm5zOiAxLFxuICAgICAgICByYXRlZEt3OiA3NSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaG9tZTEnLFxuICAgICAgICBraW5kOiAnaG9tZScsXG4gICAgICAgIGxhYmVsOiAnV2VzdHZpZXcgSG9tZXMnLFxuICAgICAgICBueDogMC44OCxcbiAgICAgICAgbnk6IDAuMTgsXG4gICAgICAgIGRlbWFuZEt3OiAyNCxcbiAgICAgICAgc2FmZU1pblY6IDEwMCxcbiAgICAgICAgc2FmZU1heFY6IDE0NSxcbiAgICAgICAgcGhhc2U6ICdBJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYml6MScsXG4gICAgICAgIGtpbmQ6ICdidXNpbmVzcycsXG4gICAgICAgIGxhYmVsOiAnTWV0cm8gQ2VudGVyJyxcbiAgICAgICAgbng6IDAuODgsXG4gICAgICAgIG55OiAwLjQwLFxuICAgICAgICBkZW1hbmRLdzogMjgsXG4gICAgICAgIHNhZmVNaW5WOiAyMDAsXG4gICAgICAgIHNhZmVNYXhWOiAyNzAsXG4gICAgICAgIHBoYXNlOiAnQScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2luZDEnLFxuICAgICAgICBraW5kOiAnaW5kdXN0cmlhbCcsXG4gICAgICAgIGxhYmVsOiAnUm9ib3RpY3MgUGxhbnQnLFxuICAgICAgICBueDogMC44OCxcbiAgICAgICAgbnk6IDAuNjIsXG4gICAgICAgIGRlbWFuZEt3OiAyOCxcbiAgICAgICAgc2FmZU1pblY6IDQyMCxcbiAgICAgICAgc2FmZU1heFY6IDU0MCxcbiAgICAgICAgcGhhc2U6ICdCJyxcbiAgICAgICAgY2FuU3VyZ2U6IHRydWUsXG4gICAgICAgIHN1cmdlTXVsdGlwbGllcjogMS42NSxcbiAgICAgICAgc3VyZ2VJbnRlcnZhbFNlYzogMTIsXG4gICAgICAgIHN1cmdlRHVyYXRpb25TZWM6IDQuNSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaW5kMicsXG4gICAgICAgIGtpbmQ6ICdpbmR1c3RyaWFsJyxcbiAgICAgICAgbGFiZWw6ICdBcmMgU21lbHRlcicsXG4gICAgICAgIG54OiAwLjg4LFxuICAgICAgICBueTogMC44NCxcbiAgICAgICAgZGVtYW5kS3c6IDMwLFxuICAgICAgICBzYWZlTWluVjogNDIwLFxuICAgICAgICBzYWZlTWF4VjogNTQwLFxuICAgICAgICBwaGFzZTogJ0InLFxuICAgICAgICBjYW5TdXJnZTogdHJ1ZSxcbiAgICAgICAgc3VyZ2VNdWx0aXBsaWVyOiAxLjc1LFxuICAgICAgICBzdXJnZUludGVydmFsU2VjOiAxNixcbiAgICAgICAgc3VyZ2VEdXJhdGlvblNlYzogNC41LFxuICAgICAgfSxcbiAgICBdLFxuICAgIGluaXRpYWxDYWJsZXM6IFtcbiAgICAgIFsnYWMxJywgJ3R4X3VwJ10sXG4gICAgICBbJ3R4X3VwJywgJ3B5bG9uX24nXSxcbiAgICAgIFsndHhfdXAnLCAncHlsb25fcyddLFxuICAgIF0sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ0FCTEVfVElFUlMgPSBbXG4gIHsgdGllcjogMCwgbmFtZTogJ1N0YW5kYXJkIENvcHBlciBXaXJlJywgb2htUGVyS206IDAuMDA1LCBjb3N0OiAwLCBkZXNjOiAnQmFzZWxpbmUgdHJhbnNtaXNzaW9uIHdpcmUgKDAuMDA1IFx1MDNBOS9rbSkuJyB9LFxuICB7IHRpZXI6IDEsIG5hbWU6ICdBQ1NSIEFsdW1pbnVtLVN0ZWVsIENvcmUnLCBvaG1QZXJLbTogMC4wMDI1LCBjb3N0OiAzMDAsIGRlc2M6ICdSZWFsIGhpZ2gtdm9sdGFnZSBncmlkIHN0YW5kYXJkIFx1MjAxNCBjdXRzIHdpcmUgcmVzaXN0YW5jZSBieSA1MCUhJyB9LFxuICB7IHRpZXI6IDIsIG5hbWU6ICdTdXBlci1BbGxveSBDb25kdWN0b3InLCBvaG1QZXJLbTogMC4wMDEsIGNvc3Q6IDY1MCwgZGVzYzogJ1VsdHJhLWxvdyByZXNpc3RhbmNlIGxpbmVzIFx1MjAxNCBzbGFzaGVzIElcdTAwQjJSIGhlYXQgbG9zcyBieSA4MCUhJyB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRSQU5TRk9STUVSX1RJRVJTID0gW1xuICB7IHRpZXI6IDAsIG5hbWU6ICdBaXItQ29vbGVkIElyb24gQ29yZScsIG11bHQ6IDEuMCwgY29zdDogMCwgZGVzYzogJ1N0YW5kYXJkIHN1YnN0YXRpb24gdGhlcm1hbCByYXRpbmcgKDEuMFx1MDBENyBjYXBhY2l0eSkuJyB9LFxuICB7IHRpZXI6IDEsIG5hbWU6ICdPaWwtQ29vbGVkIFN1YnN0YXRpb24nLCBtdWx0OiAxLjYsIGNvc3Q6IDM1MCwgZGVzYzogJ0NpcmN1bGF0aW5nIG1pbmVyYWwgb2lsIGJvb3N0cyBzdXJnZSBjYXBhY2l0eSBieSArNjAlIGFuZCBjb29scyBmYXN0ZXIuJyB9LFxuICB7IHRpZXI6IDIsIG5hbWU6ICdDcnlvLVN0YWJpbGl6ZWQgQ29yZScsIG11bHQ6IDIuMywgY29zdDogNzUwLCBkZXNjOiAnSW5kdXN0cmlhbC1ncmFkZSBjb29saW5nICgrMTMwJSBjYXBhY2l0eSkgYnVpbHQgZm9yIE1ldHJvIHN1cmdlcy4nIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgUkFUSU9fUFJFU0VUUzogQXJyYXk8eyBsYWJlbDogc3RyaW5nOyBuMTogbnVtYmVyOyBuMjogbnVtYmVyIH0+ID0gW1xuICB7IGxhYmVsOiAnMSA6IDEnLCBuMTogMSwgbjI6IDEgfSxcbiAgeyBsYWJlbDogJzEgOiAxMCBcdTIxOTEnLCBuMTogMSwgbjI6IDEwIH0sXG4gIHsgbGFiZWw6ICcxIDogNTAgXHUyMTkxJywgbjE6IDEsIG4yOiA1MCB9LFxuICB7IGxhYmVsOiAnMSA6IDEwMCBcdTIxOTEnLCBuMTogMSwgbjI6IDEwMCB9LFxuICB7IGxhYmVsOiAnMTAgOiAxIFx1MjE5MycsIG4xOiAxMCwgbjI6IDEgfSxcbiAgeyBsYWJlbDogJzI1IDogMSBcdTIxOTMnLCBuMTogMjUsIG4yOiAxIH0sXG4gIHsgbGFiZWw6ICc1MCA6IDEgXHUyMTkzJywgbjE6IDUwLCBuMjogMSB9LFxuICB7IGxhYmVsOiAnMTAwIDogMSBcdTIxOTMnLCBuMTogMTAwLCBuMjogMSB9LFxuICB7IGxhYmVsOiAnMjAwIDogMSBcdTIxOTMnLCBuMTogMjAwLCBuMjogMSB9LFxuXTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgdHlwZSB7IEdyaWRTaW0gfSBmcm9tICcuLi9zaW0vR3JpZFNpbSc7XG5pbXBvcnQgdHlwZSB7IEdyaWROb2RlU3RhdGUsIFBoYXNlSWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVDYWxsYmFja3Mge1xuICBvblNlbGVjdE5vZGU6IChub2RlOiBHcmlkTm9kZVN0YXRlIHwgbnVsbCkgPT4gdm9pZDtcbiAgb25DYWJsZVRvZ2dsZWQ6IChyZXN1bHQ6ICdhZGRlZCcgfCAncmVtb3ZlZCcgfCAnaW52YWxpZCcpID0+IHZvaWQ7XG4gIG9uRmlyc3RHZXN0dXJlOiAoKSA9PiB2b2lkO1xufVxuXG5jb25zdCBQSEFTRV9DT0xPUlM6IFJlY29yZDxQaGFzZUlkLCBudW1iZXI+ID0ge1xuICBBOiAweGZiYmYyNCwgLy8gQW1iZXJcbiAgQjogMHgyMmQzZWUsIC8vIEN5YW5cbiAgQzogMHhlODc5ZjksIC8vIE1hZ2VudGFcbn07XG5cbmludGVyZmFjZSBOb2RlVmlzdWFsIHtcbiAgaWQ6IHN0cmluZztcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcmluZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICB0aXRsZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBiYWRnZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBzdGF0dXNUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgd29ybGRYOiBudW1iZXI7XG4gIHdvcmxkWTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgR3JpZFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBHcmlkU2ltO1xuICBwcml2YXRlIGNhbGxiYWNrcyE6IFNjZW5lQ2FsbGJhY2tzO1xuICBwcml2YXRlIGJnVGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIGNhYmxlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHB1bHNlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHdhdmVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZHJhZ0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBub2RlVmlzdWFsczogTWFwPHN0cmluZywgTm9kZVZpc3VhbD4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgY2FibGVMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcblxuICBwcml2YXRlIHNlbGVjdGVkTm9kZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnRnJvbU5vZGVJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ1BvaW50ZXJYID0gMDtcbiAgcHJpdmF0ZSBkcmFnUG9pbnRlclkgPSAwO1xuICBwcml2YXRlIGFuaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBpc1BhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnR3JpZFNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBiaW5kQ29udGV4dChzaW06IEdyaWRTaW0sIGNhbGxiYWNrczogU2NlbmVDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQocGF1c2VkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5pc1BhdXNlZCA9IHBhdXNlZDtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmdfZ3JpZCcsICdhc3NldHMvYmFja2dyb3VuZHMvZ3JpZF9ibHVlcHJpbnQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwbGFudF9kYycsICdhc3NldHMvc3ByaXRlcy9wbGFudF9kYy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BsYW50X2FjJywgJ2Fzc2V0cy9zcHJpdGVzL3BsYW50X2FjLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndHJhbnNmb3JtZXInLCAnYXNzZXRzL3Nwcml0ZXMvdHJhbnNmb3JtZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdob21lJywgJ2Fzc2V0cy9zcHJpdGVzL2hvbWVfem9uZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2J1c2luZXNzJywgJ2Fzc2V0cy9zcHJpdGVzL2J1c2luZXNzX3pvbmUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdpbmR1c3RyaWFsJywgJ2Fzc2V0cy9zcHJpdGVzL2luZHVzdHJpYWxfem9uZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3B5bG9uJywgJ2Fzc2V0cy9zcHJpdGVzL3B5bG9uLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICB0aGlzLmJnVGlsZSA9IHRoaXMuYWRkLnRpbGVTcHJpdGUoMCwgMCwgdywgaCwgJ2JnX2dyaWQnKS5zZXRPcmlnaW4oMCwgMCkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy53YXZlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLmNhYmxlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLnB1bHNlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLmRyYWdHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDI1KTtcblxuICAgIHRoaXMucmVidWlsZEJvYXJkTm9kZXMoKTtcblxuICAgIC8vIFBvaW50ZXIgaW5wdXQgZm9yIGNhYmxlIGRyYWdnaW5nICYgY2FibGUgcmVtb3ZhbFxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHA6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5kcmFnRnJvbU5vZGVJZCkge1xuICAgICAgICB0aGlzLmRyYWdQb2ludGVyWCA9IHAueDtcbiAgICAgICAgdGhpcy5kcmFnUG9pbnRlclkgPSBwLnk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXAnLCAocDogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLmRyYWdGcm9tTm9kZUlkKSB7XG4gICAgICAgIGNvbnN0IHRhcmdldElkID0gdGhpcy5maW5kTm9kZUF0KHAueCwgcC55KTtcbiAgICAgICAgaWYgKHRhcmdldElkICYmIHRhcmdldElkICE9PSB0aGlzLmRyYWdGcm9tTm9kZUlkKSB7XG4gICAgICAgICAgY29uc3QgcmVzID0gdGhpcy5zaW0udG9nZ2xlQ2FibGUodGhpcy5kcmFnRnJvbU5vZGVJZCwgdGFyZ2V0SWQpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2FibGVUb2dnbGVkKHJlcyk7XG4gICAgICAgICAgdGhpcy5zZWxlY3RlZE5vZGVJZCA9IG51bGw7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25TZWxlY3ROb2RlKG51bGwpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuZHJhZ0Zyb21Ob2RlSWQgPSBudWxsO1xuICAgICAgICB0aGlzLmRyYWdHZnguY2xlYXIoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHA6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkZpcnN0R2VzdHVyZSgpO1xuICAgICAgY29uc3QgaGl0Tm9kZSA9IHRoaXMuZmluZE5vZGVBdChwLngsIHAueSk7XG4gICAgICBpZiAoaGl0Tm9kZSkgcmV0dXJuOyAvLyBIYW5kbGVkIGJ5IG5vZGUgY2xpY2tcblxuICAgICAgLy8gQ2hlY2sgaWYgY2xpY2tpbmcgbmVhciBhIGNhYmxlIG1pZHBvaW50IHRvIHJlbW92ZSBpdFxuICAgICAgY29uc3QgaGl0Q2FibGUgPSB0aGlzLmZpbmRDYWJsZUF0KHAueCwgcC55KTtcbiAgICAgIGlmIChoaXRDYWJsZSkge1xuICAgICAgICB0aGlzLnNpbS5yZW1vdmVDYWJsZUJ5SWQoaGl0Q2FibGUpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkNhYmxlVG9nZ2xlZCgncmVtb3ZlZCcpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIENsaWNraW5nIGVtcHR5IHNwYWNlIGNsZWFycyBzZWxlY3Rpb25cbiAgICAgIGlmICh0aGlzLnNlbGVjdGVkTm9kZUlkKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWROb2RlSWQgPSBudWxsO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblNlbGVjdE5vZGUobnVsbCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoKSA9PiB0aGlzLmxheW91dEJvYXJkKCk7XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmxheW91dEJvYXJkKCk7XG4gIH1cblxuICBwdWJsaWMgcmVidWlsZEJvYXJkTm9kZXMoKTogdm9pZCB7XG4gICAgLy8gRGVzdHJveSBvbGQgdmlzdWFscyBjbGVhbmx5XG4gICAgZm9yIChjb25zdCB2IG9mIHRoaXMubm9kZVZpc3VhbHMudmFsdWVzKCkpIHtcbiAgICAgIHYuY29udGFpbmVyLmRlc3Ryb3kodHJ1ZSk7XG4gICAgfVxuICAgIHRoaXMubm9kZVZpc3VhbHMuY2xlYXIoKTtcbiAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gbnVsbDtcbiAgICB0aGlzLmRyYWdGcm9tTm9kZUlkID0gbnVsbDtcblxuICAgIGlmICghdGhpcy5zaW0gfHwgIXRoaXMuYWRkKSByZXR1cm47XG5cbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5zaW0ubm9kZXMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxMik7XG4gICAgICBjb25zdCByaW5nID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIG5vZGUua2luZCkuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgICAgY29uc3QgdGl0bGVUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgNDQsIG5vZGUubGFiZWwsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNlZWY0ZmYnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoNywgMTMsIDMyLCAwLjgyKScsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA2LCB5OiAyIH0sXG4gICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMCk7XG5cbiAgICAgIGNvbnN0IGJhZGdlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIC00NCwgJycsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmYmJmMjQnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoNywgMTMsIDMyLCAwLjg4KScsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA1LCB5OiAyIH0sXG4gICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMSk7XG5cbiAgICAgIGNvbnN0IHN0YXR1c1RleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCA2MiwgJycsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBjb2xvcjogJyMzNGQzOTknLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoNywgMTMsIDMyLCAwLjgyKScsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA0LCB5OiAxIH0sXG4gICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMCk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW3JpbmcsIHNwcml0ZSwgdGl0bGVUZXh0LCBiYWRnZVRleHQsIHN0YXR1c1RleHRdKTtcblxuICAgICAgc3ByaXRlLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICAgIHNwcml0ZS5vbigncG9pbnRlcmRvd24nLCAocDogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25GaXJzdEdlc3R1cmUoKTtcbiAgICAgICAgdGhpcy5oYW5kbGVOb2RlUG9pbnRlckRvd24obm9kZS5pZCwgcCk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5ub2RlVmlzdWFscy5zZXQobm9kZS5pZCwge1xuICAgICAgICBpZDogbm9kZS5pZCxcbiAgICAgICAgY29udGFpbmVyLFxuICAgICAgICBzcHJpdGUsXG4gICAgICAgIHJpbmcsXG4gICAgICAgIHRpdGxlVGV4dCxcbiAgICAgICAgYmFkZ2VUZXh0LFxuICAgICAgICBzdGF0dXNUZXh0LFxuICAgICAgICB3b3JsZFg6IDAsXG4gICAgICAgIHdvcmxkWTogMCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMubGF5b3V0Qm9hcmQoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlTm9kZVBvaW50ZXJEb3duKG5vZGVJZDogc3RyaW5nLCBwOiBQaGFzZXIuSW5wdXQuUG9pbnRlcik6IHZvaWQge1xuICAgIGNvbnN0IG5vZGUgPSB0aGlzLnNpbS5ub2Rlcy5nZXQobm9kZUlkKTtcbiAgICBpZiAoIW5vZGUpIHJldHVybjtcblxuICAgIC8vIEJlZ2luIHBvdGVudGlhbCBkcmFnLXdpcmUgZ2VzdHVyZVxuICAgIHRoaXMuZHJhZ0Zyb21Ob2RlSWQgPSBub2RlSWQ7XG4gICAgdGhpcy5kcmFnUG9pbnRlclggPSBwLng7XG4gICAgdGhpcy5kcmFnUG9pbnRlclkgPSBwLnk7XG5cbiAgICAvLyBUYXAtdG8tY29ubmVjdCBpZiBhbm90aGVyIG5vZGUgd2FzIGFscmVhZHkgc2VsZWN0ZWRcbiAgICBpZiAodGhpcy5zZWxlY3RlZE5vZGVJZCAmJiB0aGlzLnNlbGVjdGVkTm9kZUlkICE9PSBub2RlSWQpIHtcbiAgICAgIGNvbnN0IHJlcyA9IHRoaXMuc2ltLnRvZ2dsZUNhYmxlKHRoaXMuc2VsZWN0ZWROb2RlSWQsIG5vZGVJZCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNhYmxlVG9nZ2xlZChyZXMpO1xuICAgICAgdGhpcy5zZWxlY3RlZE5vZGVJZCA9IG51bGw7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNlbGVjdE5vZGUobnVsbCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gU2VsZWN0IG5vZGUgKG9wZW5zIFRyYW5zZm9ybWVyIEluc3BlY3RvciBpZiB0cmFuc2Zvcm1lciwgb3IgY3ljbGVzIHBoYXNlIGlmIGNsaWNraW5nIHNlbGVjdGVkIGxvYWQpXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWROb2RlSWQgPT09IG5vZGVJZCAmJiB0aGlzLnNpbS5sZXZlbC50aHJlZVBoYXNlRW5hYmxlZCAmJiB0aGlzLnNpbS5pc0xvYWQobm9kZS5raW5kKSkge1xuICAgICAgdGhpcy5zaW0uY3ljbGVMb2FkUGhhc2Uobm9kZUlkKTtcbiAgICB9XG4gICAgdGhpcy5zZWxlY3RlZE5vZGVJZCA9IG5vZGVJZDtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblNlbGVjdE5vZGUobm9kZSk7XG4gIH1cblxuICBwcml2YXRlIGZpbmROb2RlQXQoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBzdHJpbmcgfCBudWxsIHtcbiAgICBjb25zdCBoaXRSYWRpdXMgPSB0aGlzLmdldE5vZGVTY2FsZSgpICogMTQ1O1xuICAgIGZvciAoY29uc3QgdiBvZiB0aGlzLm5vZGVWaXN1YWxzLnZhbHVlcygpKSB7XG4gICAgICBpZiAoTWF0aC5oeXBvdCh4IC0gdi53b3JsZFgsIHkgLSB2LndvcmxkWSkgPD0gaGl0UmFkaXVzKSB7XG4gICAgICAgIHJldHVybiB2LmlkO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgZmluZENhYmxlQXQoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBzdHJpbmcgfCBudWxsIHtcbiAgICBjb25zdCB0aHJlc2hvbGQgPSAxNjtcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5zaW0uY2FibGVzKSB7XG4gICAgICBjb25zdCBhID0gdGhpcy5ub2RlVmlzdWFscy5nZXQoYy5mcm9tKTtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLm5vZGVWaXN1YWxzLmdldChjLnRvKTtcbiAgICAgIGlmICghYSB8fCAhYikgY29udGludWU7XG4gICAgICBjb25zdCBkaXN0ID0gdGhpcy5wb2ludFRvU2VnbWVudERpc3QoeCwgeSwgYS53b3JsZFgsIGEud29ybGRZLCBiLndvcmxkWCwgYi53b3JsZFkpO1xuICAgICAgaWYgKGRpc3QgPD0gdGhyZXNob2xkKSB7XG4gICAgICAgIHJldHVybiBjLmlkO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgcG9pbnRUb1NlZ21lbnREaXN0KFxuICAgIHB4OiBudW1iZXIsXG4gICAgcHk6IG51bWJlcixcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgeDI6IG51bWJlcixcbiAgICB5MjogbnVtYmVyLFxuICApOiBudW1iZXIge1xuICAgIGNvbnN0IGR4ID0geDIgLSB4MTtcbiAgICBjb25zdCBkeSA9IHkyIC0geTE7XG4gICAgY29uc3QgbGVuU3EgPSBkeCAqIGR4ICsgZHkgKiBkeTtcbiAgICBpZiAobGVuU3EgPCAxKSByZXR1cm4gTWF0aC5oeXBvdChweCAtIHgxLCBweSAtIHkxKTtcbiAgICBsZXQgdCA9ICgocHggLSB4MSkgKiBkeCArIChweSAtIHkxKSAqIGR5KSAvIGxlblNxO1xuICAgIHQgPSBNYXRoLm1heCgwLjEyLCBNYXRoLm1pbigwLjg4LCB0KSk7XG4gICAgcmV0dXJuIE1hdGguaHlwb3QocHggLSAoeDEgKyB0ICogZHgpLCBweSAtICh5MSArIHQgKiBkeSkpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXROb2RlU2NhbGUoKTogbnVtYmVyIHtcbiAgICBjb25zdCBtaW5EaW0gPSBNYXRoLm1pbih0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgaWYgKG1pbkRpbSA8IDQ0MCkgcmV0dXJuIDAuMjI7XG4gICAgaWYgKG1pbkRpbSA8IDYyMCkgcmV0dXJuIDAuMjc7XG4gICAgcmV0dXJuIDAuMzE7XG4gIH1cblxuICBwdWJsaWMgbGF5b3V0Qm9hcmQoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGlmICh0aGlzLmJnVGlsZSkge1xuICAgICAgdGhpcy5iZ1RpbGUuc2V0U2l6ZSh3LCBoKTtcbiAgICB9XG5cbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gaCA+IHcgKiAxLjA1O1xuICAgIGNvbnN0IGlzU2hvcnRMYW5kc2NhcGUgPSAhaXNQb3J0cmFpdCAmJiBoIDw9IDQ2MDtcbiAgICBjb25zdCB0b3BTdGFja0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcC1zdGFjaycpO1xuICAgIGNvbnN0IG1lYXN1cmVkVG9wID0gdG9wU3RhY2tFbCA/IE1hdGguY2VpbCh0b3BTdGFja0VsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpLmJvdHRvbSkgOiAwO1xuICAgIGNvbnN0IGlzVHV0ID0gQm9vbGVhbih0aGlzLnNpbT8ubGV2ZWw/LmlzVHV0b3JpYWwpO1xuICAgIGNvbnN0IGZhbGxiYWNrVG9wID0gaXNQb3J0cmFpdCA/IChpc1R1dCA/IDI4NSA6IDIxMCkgOiBpc1R1dCA/IDE2MiA6IDExMjtcbiAgICBjb25zdCB0b3BQYWQgPSBNYXRoLm1heChmYWxsYmFja1RvcCwgbWVhc3VyZWRUb3AgKyAzNCk7XG4gICAgY29uc3QgYm90dG9tUGFkID0gaXNTaG9ydExhbmRzY2FwZSA/IDQ2IDogaXNQb3J0cmFpdCA/IDEwNSA6IDc0O1xuICAgIGNvbnN0IHNpZGVQYWQgPSBpc1BvcnRyYWl0ID8gTWF0aC5tYXgoNDgsIHcgKiAwLjEyKSA6IE1hdGgubWF4KDQyLCB3ICogMC4wNik7XG4gICAgY29uc3QgcGxheVcgPSBNYXRoLm1heCgxNjAsIHcgLSBzaWRlUGFkICogMik7XG4gICAgY29uc3QgcGxheUggPSBNYXRoLm1heCgxMjAsIGggLSB0b3BQYWQgLSBib3R0b21QYWQpO1xuICAgIGNvbnN0IHNjYWxlID0gaXNTaG9ydExhbmRzY2FwZSA/IDAuMTkgOiB0aGlzLmdldE5vZGVTY2FsZSgpO1xuICAgIGNvbnN0IGxhYmVsT2Zmc2V0ID0gTWF0aC5yb3VuZChzY2FsZSAqIDEzNSk7XG5cbiAgICBmb3IgKGNvbnN0IHYgb2YgdGhpcy5ub2RlVmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgY29uc3Qgbm9kZSA9IHRoaXMuc2ltLm5vZGVzLmdldCh2LmlkKTtcbiAgICAgIGlmICghbm9kZSkgY29udGludWU7XG4gICAgICBpZiAoaXNQb3J0cmFpdCkge1xuICAgICAgICAvLyBUcmFuc3Bvc2UgdG8gdmVydGljYWwgdG9wLXRvLWJvdHRvbSBncmlkIGZsb3cgb24gcG9ydHJhaXQgcGhvbmVzXG4gICAgICAgIHYud29ybGRYID0gc2lkZVBhZCArIG5vZGUubnkgKiBwbGF5VztcbiAgICAgICAgdi53b3JsZFkgPSB0b3BQYWQgKyBub2RlLm54ICogcGxheUg7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB2LndvcmxkWCA9IHNpZGVQYWQgKyBub2RlLm54ICogcGxheVc7XG4gICAgICAgIHYud29ybGRZID0gdG9wUGFkICsgbm9kZS5ueSAqIHBsYXlIO1xuICAgICAgfVxuICAgICAgdi5jb250YWluZXIuc2V0UG9zaXRpb24odi53b3JsZFgsIHYud29ybGRZKTtcbiAgICAgIHYuc3ByaXRlLnNldFNjYWxlKHNjYWxlKTtcbiAgICAgIHYudGl0bGVUZXh0LnNldFBvc2l0aW9uKDAsIGxhYmVsT2Zmc2V0KTtcbiAgICAgIHYuc3RhdHVzVGV4dC5zZXRQb3NpdGlvbigwLCBsYWJlbE9mZnNldCArIDE4KTtcbiAgICAgIHYuYmFkZ2VUZXh0LnNldFBvc2l0aW9uKDAsIC1sYWJlbE9mZnNldCk7XG4gICAgICB2LnRpdGxlVGV4dC5zZXRGb250U2l6ZSh3IDwgNjgwID8gJzExcHgnIDogJzEzcHgnKTtcbiAgICAgIHYuYmFkZ2VUZXh0LnNldEZvbnRTaXplKHcgPCA2ODAgPyAnMTBweCcgOiAnMTFweCcpO1xuICAgICAgdi5zdGF0dXNUZXh0LnNldEZvbnRTaXplKHcgPCA2ODAgPyAnMTBweCcgOiAnMTFweCcpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjEpO1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gZHQ7XG5cbiAgICBpZiAoIXRoaXMuaXNQYXVzZWQgJiYgdGhpcy5zaW0pIHtcbiAgICAgIHRoaXMuc2ltLnN0ZXAoZHQpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0FtYmllbnRTaW5lV2F2ZXMoKTtcbiAgICB0aGlzLmRyYXdDYWJsZXNBbmRQdWxzZXMoKTtcbiAgICB0aGlzLmRyYXdOb2RlVmlzdWFscygpO1xuICAgIHRoaXMuZHJhd0RyYWdQcmV2aWV3KCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdBbWJpZW50U2luZVdhdmVzKCk6IHZvaWQge1xuICAgIHRoaXMud2F2ZUdmeC5jbGVhcigpO1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBjeSA9IGggKiAwLjUyO1xuICAgIGNvbnN0IGFtcCA9IE1hdGgubWluKDM2LCBoICogMC4wNik7XG4gICAgY29uc3QgcGhhc2VzOiBBcnJheTx7IG9mZnNldDogbnVtYmVyOyBjb2xvcjogbnVtYmVyIH0+ID0gW1xuICAgICAgeyBvZmZzZXQ6IDAsIGNvbG9yOiAweGZiYmYyNCB9LFxuICAgICAgeyBvZmZzZXQ6ICgyICogTWF0aC5QSSkgLyAzLCBjb2xvcjogMHgyMmQzZWUgfSxcbiAgICAgIHsgb2Zmc2V0OiAoNCAqIE1hdGguUEkpIC8gMywgY29sb3I6IDB4ZTg3OWY5IH0sXG4gICAgXTtcblxuICAgIGZvciAoY29uc3QgcCBvZiBwaGFzZXMpIHtcbiAgICAgIHRoaXMud2F2ZUdmeC5saW5lU3R5bGUoMS41LCBwLmNvbG9yLCAwLjEyKTtcbiAgICAgIHRoaXMud2F2ZUdmeC5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDw9IHc7IHggKz0gMTgpIHtcbiAgICAgICAgY29uc3QgeSA9IGN5ICsgTWF0aC5zaW4oeCAqIDAuMDEyIC0gdGhpcy5hbmltVGltZSAqIDIuNCArIHAub2Zmc2V0KSAqIGFtcDtcbiAgICAgICAgaWYgKHggPT09IDApIHRoaXMud2F2ZUdmeC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgdGhpcy53YXZlR2Z4LmxpbmVUbyh4LCB5KTtcbiAgICAgIH1cbiAgICAgIHRoaXMud2F2ZUdmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2FibGVzQW5kUHVsc2VzKCk6IHZvaWQge1xuICAgIHRoaXMuY2FibGVHZnguY2xlYXIoKTtcbiAgICB0aGlzLnB1bHNlR2Z4LmNsZWFyKCk7XG5cbiAgICAvLyBFbnN1cmUgZW5vdWdoIGNhYmxlIG1pZHBvaW50IGxhYmVsc1xuICAgIHdoaWxlICh0aGlzLmNhYmxlTGFiZWxzLmxlbmd0aCA8IHRoaXMuc2ltLmNhYmxlcy5sZW5ndGgpIHtcbiAgICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTBweCcsXG4gICAgICAgICAgY29sb3I6ICcjZTJlOGYwJyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDcsIDEzLCAzMiwgMC44NiknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNCwgeTogMSB9LFxuICAgICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDE2KTtcbiAgICAgIHRoaXMuY2FibGVMYWJlbHMucHVzaCh0eHQpO1xuICAgIH1cbiAgICBmb3IgKGxldCBpID0gdGhpcy5zaW0uY2FibGVzLmxlbmd0aDsgaSA8IHRoaXMuY2FibGVMYWJlbHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHRoaXMuY2FibGVMYWJlbHNbaV0uc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNpbS5jYWJsZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLnNpbS5jYWJsZXNbaV07XG4gICAgICBjb25zdCBhID0gdGhpcy5ub2RlVmlzdWFscy5nZXQoYy5mcm9tKTtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLm5vZGVWaXN1YWxzLmdldChjLnRvKTtcbiAgICAgIGlmICghYSB8fCAhYikgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGlzSG90ID0gYy5oZWF0UmF0aW8gPiAwLjM1O1xuICAgICAgY29uc3QgaXNPdmVybG9hZCA9IGMuaGVhdFJhdGlvID4gMC43MjtcbiAgICAgIGxldCBsaW5lQ29sb3IgPSAweDQ3NTU2OTtcbiAgICAgIGlmIChjLnBvd2VyVHlwZSAhPT0gJ05PTkUnKSB7XG4gICAgICAgIGlmIChpc092ZXJsb2FkKSB7XG4gICAgICAgICAgbGluZUNvbG9yID0gMHhlZjQ0NDQ7XG4gICAgICAgIH0gZWxzZSBpZiAoaXNIb3QpIHtcbiAgICAgICAgICBsaW5lQ29sb3IgPSAweGY5NzMxNjtcbiAgICAgICAgfSBlbHNlIGlmIChjLnBoYXNlICE9PSAnQUxMJykge1xuICAgICAgICAgIGxpbmVDb2xvciA9IFBIQVNFX0NPTE9SU1tjLnBoYXNlXTtcbiAgICAgICAgfSBlbHNlIGlmIChjLnBvd2VyVHlwZSA9PT0gJ0FDJykge1xuICAgICAgICAgIGxpbmVDb2xvciA9IGMudm9sdGFnZVYgPj0gMTAwMCA/IDB4MjJkM2VlIDogMHgzOGJkZjg7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgbGluZUNvbG9yID0gMHhmYmJmMjQ7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gT3V0ZXIgZ2xvd1xuICAgICAgY29uc3QgZ2xvd0FscGhhID0gaXNPdmVybG9hZFxuICAgICAgICA/IDAuMzggKyBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogMTApICogMC4yXG4gICAgICAgIDogYy5wb3dlclR5cGUgIT09ICdOT05FJ1xuICAgICAgICAgID8gMC4yNVxuICAgICAgICAgIDogMC4wODtcbiAgICAgIHRoaXMuY2FibGVHZngubGluZVN0eWxlKGlzT3ZlcmxvYWQgPyAxMiA6IDksIGxpbmVDb2xvciwgZ2xvd0FscGhhKTtcbiAgICAgIHRoaXMuY2FibGVHZngubGluZUJldHdlZW4oYS53b3JsZFgsIGEud29ybGRZLCBiLndvcmxkWCwgYi53b3JsZFkpO1xuXG4gICAgICAvLyBDb3JlIGNvbmR1Y3RvclxuICAgICAgdGhpcy5jYWJsZUdmeC5saW5lU3R5bGUoMy41LCBsaW5lQ29sb3IsIGMucG93ZXJUeXBlICE9PSAnTk9ORScgPyAwLjk1IDogMC40NSk7XG4gICAgICB0aGlzLmNhYmxlR2Z4LmxpbmVCZXR3ZWVuKGEud29ybGRYLCBhLndvcmxkWSwgYi53b3JsZFgsIGIud29ybGRZKTtcblxuICAgICAgLy8gQW5pbWF0ZWQgY3VycmVudCBwdWxzZXMgbW92aW5nIGZyb20gc291cmNlIC0+IGxvYWRcbiAgICAgIGlmIChjLnBvd2VyVHlwZSAhPT0gJ05PTkUnICYmIGMucG93ZXJUaHJvdWdoS3cgPiAwLjEpIHtcbiAgICAgICAgY29uc3QgZGlzdFB4ID0gTWF0aC5oeXBvdChiLndvcmxkWCAtIGEud29ybGRYLCBiLndvcmxkWSAtIGEud29ybGRZKTtcbiAgICAgICAgY29uc3QgcHVsc2VDb3VudCA9IE1hdGgubWF4KDIsIE1hdGguZmxvb3IoZGlzdFB4IC8gNDgpKTtcbiAgICAgICAgY29uc3Qgc3BlZWQgPSAwLjQ1ICsgTWF0aC5taW4oMS44LCBjLmN1cnJlbnRBIC8gNDApO1xuICAgICAgICBmb3IgKGxldCBwID0gMDsgcCA8IHB1bHNlQ291bnQ7IHArKykge1xuICAgICAgICAgIGNvbnN0IHQgPSAocCAvIHB1bHNlQ291bnQgKyB0aGlzLmFuaW1UaW1lICogc3BlZWQpICUgMTtcbiAgICAgICAgICBjb25zdCBweCA9IGEud29ybGRYICsgKGIud29ybGRYIC0gYS53b3JsZFgpICogdDtcbiAgICAgICAgICBjb25zdCBweSA9IGEud29ybGRZICsgKGIud29ybGRZIC0gYS53b3JsZFkpICogdDtcbiAgICAgICAgICB0aGlzLnB1bHNlR2Z4LmZpbGxTdHlsZShpc092ZXJsb2FkID8gMHhmZWYyZjIgOiAweGZmZmZmZiwgMC45Mik7XG4gICAgICAgICAgdGhpcy5wdWxzZUdmeC5maWxsQ2lyY2xlKHB4LCBweSwgaXNPdmVybG9hZCA/IDQuMiA6IDMuMik7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gTWlkcG9pbnQgdGVsZW1ldHJ5IGxhYmVsXG4gICAgICBjb25zdCBteCA9IChhLndvcmxkWCArIGIud29ybGRYKSAqIDAuNTtcbiAgICAgIGNvbnN0IG15ID0gKGEud29ybGRZICsgYi53b3JsZFkpICogMC41O1xuICAgICAgY29uc3QgbGJsID0gdGhpcy5jYWJsZUxhYmVsc1tpXTtcbiAgICAgIGxibC5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgbGJsLnNldFBvc2l0aW9uKG14LCBteSk7XG4gICAgICBpZiAoYy5wb3dlclR5cGUgIT09ICdOT05FJykge1xuICAgICAgICBjb25zdCB2U3RyID0gYy52b2x0YWdlViA+PSAxMDAwID8gYCR7KGMudm9sdGFnZVYgLyAxMDAwKS50b0ZpeGVkKDEpfWtWYCA6IGAke01hdGgucm91bmQoYy52b2x0YWdlVil9VmA7XG4gICAgICAgIGNvbnN0IGxvc3NTdHIgPSBjLmhlYXRMb3NzS3cgPj0gMC41ID8gYCAtJHtjLmhlYXRMb3NzS3cudG9GaXhlZCgxKX1rV2AgOiAnJztcbiAgICAgICAgbGJsLnNldFRleHQoYCR7Yy5kaXN0YW5jZUttfWttIFx1MDBCNyAke3ZTdHJ9IFx1MDBCNyAke01hdGgucm91bmQoYy5jdXJyZW50QSl9QSR7bG9zc1N0cn1gKTtcbiAgICAgICAgbGJsLnNldENvbG9yKGlzT3ZlcmxvYWQgPyAnI2ZjYTVhNScgOiBpc0hvdCA/ICcjZmRiYTc0JyA6ICcjZTBmMmZlJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBsYmwuc2V0VGV4dChgJHtjLmRpc3RhbmNlS219IGttYCk7XG4gICAgICAgIGxibC5zZXRDb2xvcignIzk0YTNiOCcpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd05vZGVWaXN1YWxzKCk6IHZvaWQge1xuICAgIGNvbnN0IHNjYWxlID0gdGhpcy5nZXROb2RlU2NhbGUoKTtcbiAgICBjb25zdCByaW5nUiA9IHNjYWxlICogMTQ1O1xuXG4gICAgZm9yIChjb25zdCB2IG9mIHRoaXMubm9kZVZpc3VhbHMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IG5vZGUgPSB0aGlzLnNpbS5ub2Rlcy5nZXQodi5pZCk7XG4gICAgICBpZiAoIW5vZGUpIGNvbnRpbnVlO1xuXG4gICAgICB2LnJpbmcuY2xlYXIoKTtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSB0aGlzLnNlbGVjdGVkTm9kZUlkID09PSBub2RlLmlkO1xuXG4gICAgICAvLyBUdXRvcmlhbCBoaWdobGlnaHQgcmluZyBvbiBDb250cmFjdCAxXG4gICAgICBsZXQgdHV0SGlnaGxpZ2h0ID0gZmFsc2U7XG4gICAgICBpZiAodGhpcy5zaW0ubGV2ZWwuaXNUdXRvcmlhbCkge1xuICAgICAgICBjb25zdCBzdGVwID0gdGhpcy5zaW0ubWV0cmljcy50dXRvcmlhbFN0ZXA7XG4gICAgICAgIGlmIChzdGVwID09PSAwICYmIChub2RlLmlkID09PSAnZGMxJyB8fCBub2RlLmlkID09PSAnaG9tZTEnKSkgdHV0SGlnaGxpZ2h0ID0gdHJ1ZTtcbiAgICAgICAgaWYgKHN0ZXAgPT09IDEgJiYgKG5vZGUuaWQgPT09ICdhYzEnIHx8IG5vZGUuaWQgPT09ICd0eF91cCcpKSB0dXRIaWdobGlnaHQgPSB0cnVlO1xuICAgICAgICBpZiAoc3RlcCA9PT0gMiAmJiAobm9kZS5pZCA9PT0gJ3R4X2RuJyB8fCBub2RlLmlkID09PSAnaG9tZTEnKSkgdHV0SGlnaGxpZ2h0ID0gdHJ1ZTtcbiAgICAgIH1cblxuICAgICAgLy8gT3ZlcmhlYXQgb3Igb3ZlcnZvbHQgcHVsc2luZyByZWQgd2FybmluZ1xuICAgICAgY29uc3QgaXNEYW5nZXIgPVxuICAgICAgICBub2RlLnN0YXR1cyA9PT0gJ292ZXJoZWF0JyB8fFxuICAgICAgICBub2RlLnN0YXR1cyA9PT0gJ292ZXJ2b2x0JyB8fFxuICAgICAgICBub2RlLnN0YXR1cyA9PT0gJ2RjX2Jsb2NrZWQnIHx8XG4gICAgICAgIG5vZGUudGVtcGVyYXR1cmUgPj0gNjU7XG5cbiAgICAgIGlmIChpc0Rhbmdlcikge1xuICAgICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA5KTtcbiAgICAgICAgdi5yaW5nLmxpbmVTdHlsZSg0LCAweGVmNDQ0NCwgMC41NSArIHB1bHNlICogMC40NSk7XG4gICAgICAgIHYucmluZy5zdHJva2VDaXJjbGUoMCwgMCwgcmluZ1IgKyA0ICsgcHVsc2UgKiA1KTtcbiAgICAgICAgdi5zcHJpdGUuc2V0VGludCgweGZmNmI2Yik7XG4gICAgICB9IGVsc2UgaWYgKG5vZGUuc3VyZ2VBY3RpdmUgfHwgbm9kZS5zdXJnZVdhcm5pbmcpIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogMTEpO1xuICAgICAgICB2LnJpbmcubGluZVN0eWxlKDQsIDB4Zjk3MzE2LCAwLjU1ICsgcHVsc2UgKiAwLjQ1KTtcbiAgICAgICAgdi5yaW5nLnN0cm9rZUNpcmNsZSgwLCAwLCByaW5nUiArIDUgKyBwdWxzZSAqIDUpO1xuICAgICAgICB2LnNwcml0ZS5jbGVhclRpbnQoKTtcbiAgICAgIH0gZWxzZSBpZiAoaXNTZWxlY3RlZCkge1xuICAgICAgICB2LnJpbmcubGluZVN0eWxlKDMuNSwgMHgyMmQzZWUsIDAuOTUpO1xuICAgICAgICB2LnJpbmcuc3Ryb2tlQ2lyY2xlKDAsIDAsIHJpbmdSICsgNCk7XG4gICAgICAgIHYuc3ByaXRlLmNsZWFyVGludCgpO1xuICAgICAgfSBlbHNlIGlmICh0dXRIaWdobGlnaHQpIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogNSk7XG4gICAgICAgIHYucmluZy5saW5lU3R5bGUoMywgMHhmYmJmMjQsIDAuNDUgKyBwdWxzZSAqIDAuNSk7XG4gICAgICAgIHYucmluZy5zdHJva2VDaXJjbGUoMCwgMCwgcmluZ1IgKyAzICsgcHVsc2UgKiA2KTtcbiAgICAgICAgdi5zcHJpdGUuY2xlYXJUaW50KCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB2LnNwcml0ZS5jbGVhclRpbnQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gUGhhc2UgY29sb3IgaGFsbyBvbiBsb2FkcyBpbiAzLXBoYXNlIGxldmVsc1xuICAgICAgaWYgKHRoaXMuc2ltLmxldmVsLnRocmVlUGhhc2VFbmFibGVkICYmIHRoaXMuc2ltLmlzTG9hZChub2RlLmtpbmQpICYmIG5vZGUucGhhc2UpIHtcbiAgICAgICAgdi5yaW5nLmxpbmVTdHlsZSgyLjUsIFBIQVNFX0NPTE9SU1tub2RlLnBoYXNlXSwgMC44NSk7XG4gICAgICAgIHYucmluZy5zdHJva2VDaXJjbGUoMCwgMCwgcmluZ1IgLSAyKTtcbiAgICAgIH1cblxuICAgICAgLy8gVG9wIGJhZGdlIHRleHRcbiAgICAgIGlmIChub2RlLmtpbmQgPT09ICd0cmFuc2Zvcm1lcicpIHtcbiAgICAgICAgY29uc3QgbjEgPSBub2RlLnByaW1hcnlUdXJucyA/PyAxO1xuICAgICAgICBjb25zdCBuMiA9IG5vZGUuc2Vjb25kYXJ5VHVybnMgPz8gMTtcbiAgICAgICAgY29uc3QgdGVtcFN0ciA9IG5vZGUudGVtcGVyYXR1cmUgPiA1ID8gYCBcdTAwQjcgJHtNYXRoLnJvdW5kKG5vZGUudGVtcGVyYXR1cmUpfSVcdUQ4M0RcdUREMjVgIDogJyc7XG4gICAgICAgIHYuYmFkZ2VUZXh0LnNldFRleHQoYCR7bjF9OiR7bjJ9JHt0ZW1wU3RyfWApO1xuICAgICAgICB2LmJhZGdlVGV4dC5zZXRDb2xvcihub2RlLnRlbXBlcmF0dXJlID49IDY1ID8gJyNmODcxNzEnIDogJyNmYmJmMjQnKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zaW0uaXNMb2FkKG5vZGUua2luZCkpIHtcbiAgICAgICAgY29uc3QgcGhUYWcgPSB0aGlzLnNpbS5sZXZlbC50aHJlZVBoYXNlRW5hYmxlZCA/IGBbJHtub2RlLnBoYXNlID8/ICdBJ31dIGAgOiAnJztcbiAgICAgICAgY29uc3Qgc3VyZ2VUYWcgPSBub2RlLnN1cmdlQWN0aXZlID8gJyBTVVJHRSEnIDogJyc7XG4gICAgICAgIHYuYmFkZ2VUZXh0LnNldFRleHQoYCR7cGhUYWd9JHtNYXRoLnJvdW5kKG5vZGUuZGVtYW5kTm93S3cpfWtXJHtzdXJnZVRhZ31gKTtcbiAgICAgICAgdi5iYWRnZVRleHQuc2V0Q29sb3Iobm9kZS5zdXJnZUFjdGl2ZSA/ICcjZmI5MjNjJyA6ICcjMjJkM2VlJyk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2ltLmlzUGxhbnQobm9kZS5raW5kKSkge1xuICAgICAgICB2LmJhZGdlVGV4dC5zZXRUZXh0KGAke25vZGUucG93ZXJUeXBlfSAke25vZGUuc291cmNlVm9sdGFnZX1WYCk7XG4gICAgICAgIHYuYmFkZ2VUZXh0LnNldENvbG9yKG5vZGUua2luZCA9PT0gJ3BsYW50X2FjJyA/ICcjMjJkM2VlJyA6ICcjZmJiZjI0Jyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB2LmJhZGdlVGV4dC5zZXRUZXh0KG5vZGUudm9sdGFnZU91dCA+IDAgPyBgJHtNYXRoLnJvdW5kKG5vZGUudm9sdGFnZU91dCl9VmAgOiAnUFlMT04nKTtcbiAgICAgICAgdi5iYWRnZVRleHQuc2V0Q29sb3IoJyM5NGEzYjgnKTtcbiAgICAgIH1cblxuICAgICAgLy8gQm90dG9tIHN0YXR1cyB0ZXh0XG4gICAgICBpZiAobm9kZS5zdGF0dXMgPT09ICdvaycgJiYgdGhpcy5zaW0uaXNMb2FkKG5vZGUua2luZCkpIHtcbiAgICAgICAgdi5zdGF0dXNUZXh0LnNldFRleHQobm9kZS5zdGF0dXNNc2cpO1xuICAgICAgICB2LnN0YXR1c1RleHQuc2V0Q29sb3IoJyMzNGQzOTknKTtcbiAgICAgIH0gZWxzZSBpZiAobm9kZS5zdGF0dXMgPT09ICdvdmVydm9sdCcgfHwgbm9kZS5zdGF0dXMgPT09ICdkY19ibG9ja2VkJyB8fCBub2RlLnN0YXR1cyA9PT0gJ292ZXJoZWF0Jykge1xuICAgICAgICB2LnN0YXR1c1RleHQuc2V0VGV4dChub2RlLnN0YXR1c01zZyk7XG4gICAgICAgIHYuc3RhdHVzVGV4dC5zZXRDb2xvcignI2Y4NzE3MScpO1xuICAgICAgfSBlbHNlIGlmIChub2RlLnN0YXR1cyA9PT0gJ3VuZGVydm9sdCcpIHtcbiAgICAgICAgdi5zdGF0dXNUZXh0LnNldFRleHQobm9kZS5zdGF0dXNNc2cpO1xuICAgICAgICB2LnN0YXR1c1RleHQuc2V0Q29sb3IoJyNmYmJmMjQnKTtcbiAgICAgIH0gZWxzZSBpZiAobm9kZS5raW5kID09PSAndHJhbnNmb3JtZXInICYmIG5vZGUudm9sdGFnZU91dCA+IDApIHtcbiAgICAgICAgY29uc3QgdlN0ciA9XG4gICAgICAgICAgbm9kZS52b2x0YWdlT3V0ID49IDEwMDBcbiAgICAgICAgICAgID8gYCR7KG5vZGUudm9sdGFnZU91dCAvIDEwMDApLnRvRml4ZWQoMSl9a1YgT3V0YFxuICAgICAgICAgICAgOiBgJHtNYXRoLnJvdW5kKG5vZGUudm9sdGFnZU91dCl9ViBPdXRgO1xuICAgICAgICB2LnN0YXR1c1RleHQuc2V0VGV4dCh2U3RyKTtcbiAgICAgICAgdi5zdGF0dXNUZXh0LnNldENvbG9yKCcjMzhiZGY4Jyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB2LnN0YXR1c1RleHQuc2V0VGV4dCgnJyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RHJhZ1ByZXZpZXcoKTogdm9pZCB7XG4gICAgdGhpcy5kcmFnR2Z4LmNsZWFyKCk7XG4gICAgaWYgKCF0aGlzLmRyYWdGcm9tTm9kZUlkKSByZXR1cm47XG4gICAgY29uc3QgZnJvbSA9IHRoaXMubm9kZVZpc3VhbHMuZ2V0KHRoaXMuZHJhZ0Zyb21Ob2RlSWQpO1xuICAgIGlmICghZnJvbSkgcmV0dXJuO1xuICAgIHRoaXMuZHJhZ0dmeC5saW5lU3R5bGUoMywgMHhmYmJmMjQsIDAuODUpO1xuICAgIHRoaXMuZHJhZ0dmeC5saW5lQmV0d2Vlbihmcm9tLndvcmxkWCwgZnJvbS53b3JsZFksIHRoaXMuZHJhZ1BvaW50ZXJYLCB0aGlzLmRyYWdQb2ludGVyWSk7XG4gICAgdGhpcy5kcmFnR2Z4LmZpbGxTdHlsZSgweDIyZDNlZSwgMC45KTtcbiAgICB0aGlzLmRyYWdHZnguZmlsbENpcmNsZSh0aGlzLmRyYWdQb2ludGVyWCwgdGhpcy5kcmFnUG9pbnRlclksIDUpO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IENBQkxFX1RJRVJTLCBUUkFOU0ZPUk1FUl9USUVSUyB9IGZyb20gJy4uL2RhdGEvbGV2ZWxzJztcbmltcG9ydCB0eXBlIHtcbiAgQ2FibGVFZGdlLFxuICBHcmlkTm9kZVN0YXRlLFxuICBMZXZlbENvbmZpZyxcbiAgUGhhc2VJZCxcbiAgUG93ZXJUeXBlLFxuICBTaW11bGF0aW9uTWV0cmljcyxcbiAgVXBncmFkZVN0YXRlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltRXZlbnRzIHtcbiAgdXBkYXRlZDogKCkgPT4gdm9pZDtcbiAgY2FibGVDaGFuZ2VkOiAoKSA9PiB2b2lkO1xuICBjb25jZXB0VHJpZ2dlcjogKGNvbmNlcHRJZDogc3RyaW5nKSA9PiB2b2lkO1xuICBzdXJnZVdhcm5pbmc6IChub2RlTmFtZTogc3RyaW5nKSA9PiB2b2lkO1xuICBzdXJnZVN0YXJ0ZWQ6IChub2RlTmFtZTogc3RyaW5nKSA9PiB2b2lkO1xuICB0aGVybWFsVHJpcDogKG5vZGVOYW1lOiBzdHJpbmcpID0+IHZvaWQ7XG4gIGNvbnRyYWN0Q29tcGxldGU6ICgpID0+IHZvaWQ7XG4gIHR1dG9yaWFsQWR2YW5jZTogKHN0ZXA6IG51bWJlcikgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEdyaWRTaW0gZXh0ZW5kcyBFdmVudEVtaXR0ZXI8U2ltRXZlbnRzPiB7XG4gIHB1YmxpYyBsZXZlbDogTGV2ZWxDb25maWc7XG4gIHB1YmxpYyBub2RlczogTWFwPHN0cmluZywgR3JpZE5vZGVTdGF0ZT4gPSBuZXcgTWFwKCk7XG4gIHB1YmxpYyBjYWJsZXM6IENhYmxlRWRnZVtdID0gW107XG4gIHB1YmxpYyB1cGdyYWRlczogVXBncmFkZVN0YXRlID0geyBjYWJsZVRpZXI6IDAsIHRyYW5zZm9ybWVyVGllcjogMCB9O1xuICBwdWJsaWMgbWV0cmljczogU2ltdWxhdGlvbk1ldHJpY3M7XG5cbiAgLyoqIFRyYWNrcyB3aGV0aGVyIHBsYXllciBoYXMgd2l0bmVzc2VkIERDIGhlYXQgbG9zcyBpbiBUdXRvcmlhbCBTdGVwIDEgKi9cbiAgcHJpdmF0ZSB0dXRvcmlhbFNhd0RjSGVhdCA9IGZhbHNlO1xuICBwcml2YXRlIHR1dG9yaWFsU2F3U3RlcFVwID0gZmFsc2U7XG4gIHByaXZhdGUgZWxhcHNlZFNlYyA9IDA7XG5cbiAgY29uc3RydWN0b3IobGV2ZWw6IExldmVsQ29uZmlnLCB1cGdyYWRlczogVXBncmFkZVN0YXRlKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLmxldmVsID0gbGV2ZWw7XG4gICAgdGhpcy51cGdyYWRlcyA9IHsgLi4udXBncmFkZXMgfTtcbiAgICB0aGlzLm1ldHJpY3MgPSB0aGlzLmNyZWF0ZUVtcHR5TWV0cmljcygpO1xuICAgIHRoaXMubG9hZExldmVsKGxldmVsLCB1cGdyYWRlcyk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUVtcHR5TWV0cmljcygpOiBTaW11bGF0aW9uTWV0cmljcyB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHRvdGFsR2VuZXJhdGVkS3c6IDAsXG4gICAgICB0b3RhbERlbGl2ZXJlZEt3OiAwLFxuICAgICAgdG90YWxEZW1hbmRLdzogMCxcbiAgICAgIHRvdGFsSGVhdExvc3NLdzogMCxcbiAgICAgIGVmZmljaWVuY3lQY3Q6IDAsXG4gICAgICBwaGFzZUt3OiB7IEE6IDAsIEI6IDAsIEM6IDAgfSxcbiAgICAgIHBoYXNlQ3VycmVudEE6IHsgQTogMCwgQjogMCwgQzogMCB9LFxuICAgICAgbmV1dHJhbEN1cnJlbnRBOiAwLFxuICAgICAgcGhhc2VCYWxhbmNlUGN0OiAxMDAsXG4gICAgICBtYXhUcmFuc2Zvcm1lclRlbXA6IDAsXG4gICAgICBhbGxMb2Fkc1NhZmU6IGZhbHNlLFxuICAgICAgYW55U3VyZ2VXYXJuaW5nOiBmYWxzZSxcbiAgICAgIGFueVN1cmdlQWN0aXZlOiBmYWxzZSxcbiAgICAgIHN1cmdlQ291bnRkb3duU2VjOiAwLFxuICAgICAgdGhlcm1hbFRyaXBwZWQ6IGZhbHNlLFxuICAgICAgdHJpcHBlZE5vZGVOYW1lOiAnJyxcbiAgICAgIGhvbGRQcm9ncmVzc1NlYzogMCxcbiAgICAgIGNvbnRyYWN0Q29tcGxldGU6IGZhbHNlLFxuICAgICAgdHV0b3JpYWxTdGVwOiAwLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgbG9hZExldmVsKGxldmVsOiBMZXZlbENvbmZpZywgdXBncmFkZXM6IFVwZ3JhZGVTdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMubGV2ZWwgPSBsZXZlbDtcbiAgICB0aGlzLnVwZ3JhZGVzID0geyAuLi51cGdyYWRlcyB9O1xuICAgIHRoaXMubm9kZXMuY2xlYXIoKTtcbiAgICB0aGlzLmNhYmxlcyA9IFtdO1xuICAgIHRoaXMuZWxhcHNlZFNlYyA9IDA7XG4gICAgdGhpcy50dXRvcmlhbFNhd0RjSGVhdCA9IGZhbHNlO1xuICAgIHRoaXMudHV0b3JpYWxTYXdTdGVwVXAgPSBmYWxzZTtcbiAgICB0aGlzLm1ldHJpY3MgPSB0aGlzLmNyZWF0ZUVtcHR5TWV0cmljcygpO1xuICAgIHRoaXMubWV0cmljcy50dXRvcmlhbFN0ZXAgPSBsZXZlbC5pc1R1dG9yaWFsID8gMCA6IDM7XG5cbiAgICBmb3IgKGNvbnN0IGNmZyBvZiBsZXZlbC5ub2Rlcykge1xuICAgICAgdGhpcy5ub2Rlcy5zZXQoY2ZnLmlkLCB7XG4gICAgICAgIC4uLmNmZyxcbiAgICAgICAgcG93ZXJUeXBlOiAnTk9ORScsXG4gICAgICAgIHZvbHRhZ2VJbjogMCxcbiAgICAgICAgdm9sdGFnZU91dDogY2ZnLnNvdXJjZVZvbHRhZ2UgPz8gMCxcbiAgICAgICAgY3VycmVudEE6IDAsXG4gICAgICAgIGRlbGl2ZXJlZEt3OiAwLFxuICAgICAgICBkZW1hbmROb3dLdzogY2ZnLmRlbWFuZEt3ID8/IDAsXG4gICAgICAgIHN0YXR1czogJ2lkbGUnLFxuICAgICAgICBzdGF0dXNNc2c6ICcnLFxuICAgICAgICB0ZW1wZXJhdHVyZTogMCxcbiAgICAgICAgc3VyZ2VUaW1lcjogY2ZnLnN1cmdlSW50ZXJ2YWxTZWMgPyBjZmcuc3VyZ2VJbnRlcnZhbFNlYyAqIDAuNjUgOiAwLFxuICAgICAgICBzdXJnZVdhcm5pbmc6IGZhbHNlLFxuICAgICAgICBzdXJnZUFjdGl2ZTogZmFsc2UsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBpZiAobGV2ZWwuaW5pdGlhbENhYmxlcykge1xuICAgICAgZm9yIChjb25zdCBbYSwgYl0gb2YgbGV2ZWwuaW5pdGlhbENhYmxlcykge1xuICAgICAgICB0aGlzLmFkZENhYmxlSW50ZXJuYWwoYSwgYik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5yZWNvbXB1dGVFbGVjdHJpY2FsRmxvdygwKTtcbiAgICB0aGlzLmVtaXQoJ2NhYmxlQ2hhbmdlZCcpO1xuICAgIHRoaXMuZW1pdCgndXBkYXRlZCcpO1xuICB9XG5cbiAgcHVibGljIHNldFVwZ3JhZGVzKHVwZ3JhZGVzOiBVcGdyYWRlU3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLnVwZ3JhZGVzID0geyAuLi51cGdyYWRlcyB9O1xuICAgIHRoaXMucmVjb21wdXRlRWxlY3RyaWNhbEZsb3coMCk7XG4gICAgdGhpcy5lbWl0KCd1cGRhdGVkJyk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlQ2FibGUoZnJvbUlkOiBzdHJpbmcsIHRvSWQ6IHN0cmluZyk6ICdhZGRlZCcgfCAncmVtb3ZlZCcgfCAnaW52YWxpZCcge1xuICAgIGlmIChmcm9tSWQgPT09IHRvSWQpIHJldHVybiAnaW52YWxpZCc7XG4gICAgaWYgKCF0aGlzLm5vZGVzLmhhcyhmcm9tSWQpIHx8ICF0aGlzLm5vZGVzLmhhcyh0b0lkKSkgcmV0dXJuICdpbnZhbGlkJztcblxuICAgIGNvbnN0IGV4aXN0aW5nSWR4ID0gdGhpcy5jYWJsZXMuZmluZEluZGV4KFxuICAgICAgKGMpID0+IChjLmZyb20gPT09IGZyb21JZCAmJiBjLnRvID09PSB0b0lkKSB8fCAoYy5mcm9tID09PSB0b0lkICYmIGMudG8gPT09IGZyb21JZCksXG4gICAgKTtcbiAgICBpZiAoZXhpc3RpbmdJZHggPj0gMCkge1xuICAgICAgdGhpcy5jYWJsZXMuc3BsaWNlKGV4aXN0aW5nSWR4LCAxKTtcbiAgICAgIHRoaXMucmVjb21wdXRlRWxlY3RyaWNhbEZsb3coMCk7XG4gICAgICB0aGlzLmVtaXQoJ2NhYmxlQ2hhbmdlZCcpO1xuICAgICAgdGhpcy5lbWl0KCd1cGRhdGVkJyk7XG4gICAgICByZXR1cm4gJ3JlbW92ZWQnO1xuICAgIH1cblxuICAgIHRoaXMuYWRkQ2FibGVJbnRlcm5hbChmcm9tSWQsIHRvSWQpO1xuICAgIHRoaXMucmVjb21wdXRlRWxlY3RyaWNhbEZsb3coMCk7XG4gICAgdGhpcy5lbWl0KCdjYWJsZUNoYW5nZWQnKTtcbiAgICB0aGlzLmVtaXQoJ3VwZGF0ZWQnKTtcbiAgICByZXR1cm4gJ2FkZGVkJztcbiAgfVxuXG4gIHB1YmxpYyByZW1vdmVDYWJsZUJ5SWQoY2FibGVJZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgY29uc3QgaWR4ID0gdGhpcy5jYWJsZXMuZmluZEluZGV4KChjKSA9PiBjLmlkID09PSBjYWJsZUlkKTtcbiAgICBpZiAoaWR4IDwgMCkgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMuY2FibGVzLnNwbGljZShpZHgsIDEpO1xuICAgIHRoaXMucmVjb21wdXRlRWxlY3RyaWNhbEZsb3coMCk7XG4gICAgdGhpcy5lbWl0KCdjYWJsZUNoYW5nZWQnKTtcbiAgICB0aGlzLmVtaXQoJ3VwZGF0ZWQnKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBjbGVhckFsbENhYmxlcygpOiB2b2lkIHtcbiAgICB0aGlzLmNhYmxlcyA9IFtdO1xuICAgIHRoaXMubWV0cmljcy5ob2xkUHJvZ3Jlc3NTZWMgPSAwO1xuICAgIHRoaXMubWV0cmljcy50aGVybWFsVHJpcHBlZCA9IGZhbHNlO1xuICAgIGZvciAoY29uc3Qgbm9kZSBvZiB0aGlzLm5vZGVzLnZhbHVlcygpKSB7XG4gICAgICBub2RlLnRlbXBlcmF0dXJlID0gMDtcbiAgICB9XG4gICAgdGhpcy5yZWNvbXB1dGVFbGVjdHJpY2FsRmxvdygwKTtcbiAgICB0aGlzLmVtaXQoJ2NhYmxlQ2hhbmdlZCcpO1xuICAgIHRoaXMuZW1pdCgndXBkYXRlZCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGRDYWJsZUludGVybmFsKGZyb21JZDogc3RyaW5nLCB0b0lkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBhID0gdGhpcy5ub2Rlcy5nZXQoZnJvbUlkKTtcbiAgICBjb25zdCBiID0gdGhpcy5ub2Rlcy5nZXQodG9JZCk7XG4gICAgaWYgKCFhIHx8ICFiKSByZXR1cm47XG4gICAgY29uc3QgZHggPSBhLm54IC0gYi5ueDtcbiAgICBjb25zdCBkeSA9IChhLm55IC0gYi5ueSkgKiAwLjYyO1xuICAgIGNvbnN0IG5vcm1EaXN0ID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuICAgIGNvbnN0IGRpc3RhbmNlS20gPSBNYXRoLm1heCgxNSwgTWF0aC5yb3VuZChub3JtRGlzdCAqIHRoaXMubGV2ZWwuYm9hcmRTcGFuS20pKTtcblxuICAgIHRoaXMuY2FibGVzLnB1c2goe1xuICAgICAgaWQ6IGAke2Zyb21JZH1fXyR7dG9JZH1gLFxuICAgICAgZnJvbTogZnJvbUlkLFxuICAgICAgdG86IHRvSWQsXG4gICAgICBkaXN0YW5jZUttLFxuICAgICAgcG93ZXJUeXBlOiAnTk9ORScsXG4gICAgICB2b2x0YWdlVjogMCxcbiAgICAgIGN1cnJlbnRBOiAwLFxuICAgICAgcmVzaXN0YW5jZU9obTogMCxcbiAgICAgIHBvd2VyVGhyb3VnaEt3OiAwLFxuICAgICAgaGVhdExvc3NLdzogMCxcbiAgICAgIGhlYXRSYXRpbzogMCxcbiAgICAgIHBoYXNlOiAnQUxMJyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRUcmFuc2Zvcm1lclJhdGlvKG5vZGVJZDogc3RyaW5nLCBwcmltYXJ5VHVybnM6IG51bWJlciwgc2Vjb25kYXJ5VHVybnM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG5vZGUgPSB0aGlzLm5vZGVzLmdldChub2RlSWQpO1xuICAgIGlmICghbm9kZSB8fCBub2RlLmtpbmQgIT09ICd0cmFuc2Zvcm1lcicpIHJldHVybjtcbiAgICBub2RlLnByaW1hcnlUdXJucyA9IE1hdGgubWF4KDEsIHByaW1hcnlUdXJucyk7XG4gICAgbm9kZS5zZWNvbmRhcnlUdXJucyA9IE1hdGgubWF4KDEsIHNlY29uZGFyeVR1cm5zKTtcbiAgICB0aGlzLnJlY29tcHV0ZUVsZWN0cmljYWxGbG93KDApO1xuICAgIHRoaXMuZW1pdCgndXBkYXRlZCcpO1xuICB9XG5cbiAgcHVibGljIHNldExvYWRQaGFzZShub2RlSWQ6IHN0cmluZywgcGhhc2U6IFBoYXNlSWQpOiB2b2lkIHtcbiAgICBjb25zdCBub2RlID0gdGhpcy5ub2Rlcy5nZXQobm9kZUlkKTtcbiAgICBpZiAoIW5vZGUgfHwgIXRoaXMuaXNMb2FkKG5vZGUua2luZCkpIHJldHVybjtcbiAgICBub2RlLnBoYXNlID0gcGhhc2U7XG4gICAgdGhpcy5yZWNvbXB1dGVFbGVjdHJpY2FsRmxvdygwKTtcbiAgICB0aGlzLmVtaXQoJ3VwZGF0ZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBjeWNsZUxvYWRQaGFzZShub2RlSWQ6IHN0cmluZyk6IFBoYXNlSWQgfCBudWxsIHtcbiAgICBjb25zdCBub2RlID0gdGhpcy5ub2Rlcy5nZXQobm9kZUlkKTtcbiAgICBpZiAoIW5vZGUgfHwgIXRoaXMuaXNMb2FkKG5vZGUua2luZCkpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IG9yZGVyOiBQaGFzZUlkW10gPSBbJ0EnLCAnQicsICdDJ107XG4gICAgY29uc3QgY3VyID0gbm9kZS5waGFzZSA/PyAnQSc7XG4gICAgY29uc3QgbmV4dCA9IG9yZGVyWyhvcmRlci5pbmRleE9mKGN1cikgKyAxKSAlIG9yZGVyLmxlbmd0aF07XG4gICAgdGhpcy5zZXRMb2FkUGhhc2Uobm9kZUlkLCBuZXh0KTtcbiAgICByZXR1cm4gbmV4dDtcbiAgfVxuXG4gIHB1YmxpYyBpc0xvYWQoa2luZDogR3JpZE5vZGVTdGF0ZVsna2luZCddKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIGtpbmQgPT09ICdob21lJyB8fCBraW5kID09PSAnYnVzaW5lc3MnIHx8IGtpbmQgPT09ICdpbmR1c3RyaWFsJztcbiAgfVxuXG4gIHB1YmxpYyBpc1BsYW50KGtpbmQ6IEdyaWROb2RlU3RhdGVbJ2tpbmQnXSk6IGJvb2xlYW4ge1xuICAgIHJldHVybiBraW5kID09PSAncGxhbnRfZGMnIHx8IGtpbmQgPT09ICdwbGFudF9hYyc7XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubWV0cmljcy5jb250cmFjdENvbXBsZXRlIHx8IHRoaXMubWV0cmljcy50aGVybWFsVHJpcHBlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKGR0LCAwLjI1KTtcbiAgICB0aGlzLmVsYXBzZWRTZWMgKz0gY2xhbXBlZER0O1xuXG4gICAgLy8gVXBkYXRlIGluZHVzdHJpYWwgc3VyZ2VzXG4gICAgaWYgKHRoaXMubGV2ZWwuc3VyZ2VzRW5hYmxlZCkge1xuICAgICAgbGV0IGFueVdhcm4gPSBmYWxzZTtcbiAgICAgIGxldCBhbnlBY3QgPSBmYWxzZTtcbiAgICAgIGxldCBtaW5Db3VudGRvd24gPSA5OTk7XG5cbiAgICAgIGZvciAoY29uc3Qgbm9kZSBvZiB0aGlzLm5vZGVzLnZhbHVlcygpKSB7XG4gICAgICAgIGlmICghbm9kZS5jYW5TdXJnZSB8fCAhbm9kZS5zdXJnZUludGVydmFsU2VjIHx8ICFub2RlLnN1cmdlRHVyYXRpb25TZWMpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBwcmV2V2FybiA9IG5vZGUuc3VyZ2VXYXJuaW5nO1xuICAgICAgICBjb25zdCBwcmV2QWN0ID0gbm9kZS5zdXJnZUFjdGl2ZTtcbiAgICAgICAgbm9kZS5zdXJnZVRpbWVyIC09IGNsYW1wZWREdDtcblxuICAgICAgICBpZiAobm9kZS5zdXJnZUFjdGl2ZSkge1xuICAgICAgICAgIGlmIChub2RlLnN1cmdlVGltZXIgPD0gMCkge1xuICAgICAgICAgICAgbm9kZS5zdXJnZUFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICAgICAgbm9kZS5zdXJnZVdhcm5pbmcgPSBmYWxzZTtcbiAgICAgICAgICAgIG5vZGUuc3VyZ2VUaW1lciA9IG5vZGUuc3VyZ2VJbnRlcnZhbFNlYztcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgaWYgKG5vZGUuc3VyZ2VUaW1lciA8PSAwKSB7XG4gICAgICAgICAgICBub2RlLnN1cmdlQWN0aXZlID0gdHJ1ZTtcbiAgICAgICAgICAgIG5vZGUuc3VyZ2VXYXJuaW5nID0gZmFsc2U7XG4gICAgICAgICAgICBub2RlLnN1cmdlVGltZXIgPSBub2RlLnN1cmdlRHVyYXRpb25TZWM7XG4gICAgICAgICAgICBpZiAoIXByZXZBY3QpIHtcbiAgICAgICAgICAgICAgdGhpcy5lbWl0KCdzdXJnZVN0YXJ0ZWQnLCBub2RlLmxhYmVsKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGVsc2UgaWYgKG5vZGUuc3VyZ2VUaW1lciA8PSAzLjUpIHtcbiAgICAgICAgICAgIG5vZGUuc3VyZ2VXYXJuaW5nID0gdHJ1ZTtcbiAgICAgICAgICAgIG1pbkNvdW50ZG93biA9IE1hdGgubWluKG1pbkNvdW50ZG93biwgbm9kZS5zdXJnZVRpbWVyKTtcbiAgICAgICAgICAgIGlmICghcHJldldhcm4pIHtcbiAgICAgICAgICAgICAgdGhpcy5lbWl0KCdzdXJnZVdhcm5pbmcnLCBub2RlLmxhYmVsKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgbm9kZS5zdXJnZVdhcm5pbmcgPSBmYWxzZTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBpZiAobm9kZS5zdXJnZVdhcm5pbmcpIGFueVdhcm4gPSB0cnVlO1xuICAgICAgICBpZiAobm9kZS5zdXJnZUFjdGl2ZSkgYW55QWN0ID0gdHJ1ZTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5tZXRyaWNzLmFueVN1cmdlV2FybmluZyA9IGFueVdhcm47XG4gICAgICB0aGlzLm1ldHJpY3MuYW55U3VyZ2VBY3RpdmUgPSBhbnlBY3Q7XG4gICAgICB0aGlzLm1ldHJpY3Muc3VyZ2VDb3VudGRvd25TZWMgPSBhbnlXYXJuID8gTWF0aC5tYXgoMCwgbWluQ291bnRkb3duKSA6IDA7XG4gICAgfVxuXG4gICAgdGhpcy5yZWNvbXB1dGVFbGVjdHJpY2FsRmxvdyhjbGFtcGVkRHQpO1xuXG4gICAgLy8gQ2hlY2sgdHV0b3JpYWwgcHJvZ3Jlc3Npb24gKENvbnRyYWN0IDEpXG4gICAgaWYgKHRoaXMubGV2ZWwuaXNUdXRvcmlhbCAmJiB0aGlzLm1ldHJpY3MudHV0b3JpYWxTdGVwIDwgMykge1xuICAgICAgdGhpcy5jaGVja1R1dG9yaWFsUHJvZ3Jlc3MoKTtcbiAgICB9XG5cbiAgICAvLyBDaGVjayB3aW4gc3RhYmlsaXR5IHRpbWVyXG4gICAgY29uc3QgbWVldHNFZmYgPSB0aGlzLm1ldHJpY3MuZWZmaWNpZW5jeVBjdCA+PSB0aGlzLmxldmVsLnRhcmdldEVmZmljaWVuY3k7XG4gICAgY29uc3QgbWVldHNQaGFzZSA9XG4gICAgICAhdGhpcy5sZXZlbC50aHJlZVBoYXNlRW5hYmxlZCB8fFxuICAgICAgdGhpcy5tZXRyaWNzLnBoYXNlQmFsYW5jZVBjdCA+PSB0aGlzLmxldmVsLnRhcmdldFBoYXNlQmFsYW5jZTtcbiAgICBjb25zdCBtZWV0c0FsbCA9XG4gICAgICB0aGlzLm1ldHJpY3MuYWxsTG9hZHNTYWZlICYmXG4gICAgICB0aGlzLm1ldHJpY3MudG90YWxEZWxpdmVyZWRLdyA+IDAgJiZcbiAgICAgIG1lZXRzRWZmICYmXG4gICAgICBtZWV0c1BoYXNlICYmXG4gICAgICAhdGhpcy5tZXRyaWNzLnRoZXJtYWxUcmlwcGVkO1xuXG4gICAgaWYgKG1lZXRzQWxsKSB7XG4gICAgICB0aGlzLm1ldHJpY3MuaG9sZFByb2dyZXNzU2VjID0gTWF0aC5taW4oXG4gICAgICAgIHRoaXMubGV2ZWwuaG9sZFNlY29uZHMsXG4gICAgICAgIHRoaXMubWV0cmljcy5ob2xkUHJvZ3Jlc3NTZWMgKyBjbGFtcGVkRHQsXG4gICAgICApO1xuICAgICAgaWYgKHRoaXMubWV0cmljcy5ob2xkUHJvZ3Jlc3NTZWMgPj0gdGhpcy5sZXZlbC5ob2xkU2Vjb25kcykge1xuICAgICAgICB0aGlzLm1ldHJpY3MuY29udHJhY3RDb21wbGV0ZSA9IHRydWU7XG4gICAgICAgIHRoaXMuZW1pdCgnY29udHJhY3RDb21wbGV0ZScpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1ldHJpY3MuaG9sZFByb2dyZXNzU2VjID0gTWF0aC5tYXgoMCwgdGhpcy5tZXRyaWNzLmhvbGRQcm9ncmVzc1NlYyAtIGNsYW1wZWREdCAqIDEuNSk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCd1cGRhdGVkJyk7XG4gIH1cblxuICBwcml2YXRlIGNoZWNrVHV0b3JpYWxQcm9ncmVzcygpOiB2b2lkIHtcbiAgICBjb25zdCBkY05vZGUgPSB0aGlzLm5vZGVzLmdldCgnZGMxJyk7XG4gICAgY29uc3QgYWNOb2RlID0gdGhpcy5ub2Rlcy5nZXQoJ2FjMScpO1xuICAgIGNvbnN0IHR4VXAgPSB0aGlzLm5vZGVzLmdldCgndHhfdXAnKTtcbiAgICBjb25zdCBob21lID0gdGhpcy5ub2Rlcy5nZXQoJ2hvbWUxJyk7XG5cbiAgICAvLyBTdGVwIDAgLT4gMTogUGxheWVyIGNvbm5lY3RzIERDIFBsYW50IHRvIE9ha3JpZGdlIEhvbWVzIGFuZCB3aXRuZXNzZXMgaGlnaCBJXjJSIGhlYXQgbG9zc1xuICAgIGlmICh0aGlzLm1ldHJpY3MudHV0b3JpYWxTdGVwID09PSAwICYmIGRjTm9kZSAmJiBob21lKSB7XG4gICAgICBjb25zdCBkY0Nvbm5lY3RlZCA9IGhvbWUucG93ZXJUeXBlID09PSAnREMnICYmIHRoaXMubWV0cmljcy50b3RhbEhlYXRMb3NzS3cgPj0gNDtcbiAgICAgIGlmIChkY0Nvbm5lY3RlZCAmJiAhdGhpcy50dXRvcmlhbFNhd0RjSGVhdCkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU2F3RGNIZWF0ID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5tZXRyaWNzLnR1dG9yaWFsU3RlcCA9IDE7XG4gICAgICAgIHRoaXMuZW1pdCgndHV0b3JpYWxBZHZhbmNlJywgMSk7XG4gICAgICAgIHRoaXMuZW1pdCgnY29uY2VwdFRyaWdnZXInLCAnZGNfaGVhdF9sb3NzJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3RlcCAxIC0+IDI6IFBsYXllciBjb25uZWN0cyBBQyBQbGFudCB0aHJvdWdoIFN0ZXAtVXAgVHJhbnNmb3JtZXIgYW5kIHdpbmRzIGl0IHRvID49IDE6MTBcbiAgICBpZiAodGhpcy5tZXRyaWNzLnR1dG9yaWFsU3RlcCA9PT0gMSAmJiBhY05vZGUgJiYgdHhVcCkge1xuICAgICAgY29uc3QgcmF0aW8gPSAodHhVcC5zZWNvbmRhcnlUdXJucyA/PyAxKSAvICh0eFVwLnByaW1hcnlUdXJucyA/PyAxKTtcbiAgICAgIGlmICh0eFVwLnBvd2VyVHlwZSA9PT0gJ0FDJyAmJiByYXRpbyA+PSAxMCAmJiAhdGhpcy50dXRvcmlhbFNhd1N0ZXBVcCkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU2F3U3RlcFVwID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5tZXRyaWNzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICAgIHRoaXMuZW1pdCgndHV0b3JpYWxBZHZhbmNlJywgMik7XG4gICAgICAgIHRoaXMuZW1pdCgnY29uY2VwdFRyaWdnZXInLCAnc3RlcF9kb3duX3NhZmV0eScpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN0ZXAgMiAtPiAzOiBQbGF5ZXIgZGVsaXZlcnMgc2FmZSBBQyBwb3dlciB0aHJvdWdoIFN0ZXAtRG93biB0byBPYWtyaWRnZSBIb21lc1xuICAgIGlmICh0aGlzLm1ldHJpY3MudHV0b3JpYWxTdGVwID09PSAyICYmIGhvbWUpIHtcbiAgICAgIGlmIChob21lLnBvd2VyVHlwZSA9PT0gJ0FDJyAmJiBob21lLnN0YXR1cyA9PT0gJ29rJyAmJiB0aGlzLm1ldHJpY3MuZWZmaWNpZW5jeVBjdCA+PSB0aGlzLmxldmVsLnRhcmdldEVmZmljaWVuY3kpIHtcbiAgICAgICAgdGhpcy5tZXRyaWNzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICAgIHRoaXMuZW1pdCgndHV0b3JpYWxBZHZhbmNlJywgMyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWNvbXB1dGVFbGVjdHJpY2FsRmxvdyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gMS4gUmVzZXQgcnVudGltZSBub2RlL2VkZ2UgZWxlY3RyaWNhbCBmaWVsZHNcbiAgICBsZXQgdG90YWxEZW1hbmQgPSAwO1xuICAgIGZvciAoY29uc3Qgbm9kZSBvZiB0aGlzLm5vZGVzLnZhbHVlcygpKSB7XG4gICAgICBub2RlLnBvd2VyVHlwZSA9ICdOT05FJztcbiAgICAgIG5vZGUudm9sdGFnZUluID0gMDtcbiAgICAgIG5vZGUudm9sdGFnZU91dCA9IHRoaXMuaXNQbGFudChub2RlLmtpbmQpID8gKG5vZGUuc291cmNlVm9sdGFnZSA/PyAxMjApIDogMDtcbiAgICAgIG5vZGUuY3VycmVudEEgPSAwO1xuICAgICAgbm9kZS5kZWxpdmVyZWRLdyA9IDA7XG4gICAgICBub2RlLnN0YXR1cyA9ICdpZGxlJztcbiAgICAgIG5vZGUuc3RhdHVzTXNnID0gJyc7XG4gICAgICBpZiAodGhpcy5pc0xvYWQobm9kZS5raW5kKSkge1xuICAgICAgICBjb25zdCBtdWx0ID0gbm9kZS5zdXJnZUFjdGl2ZSA/IChub2RlLnN1cmdlTXVsdGlwbGllciA/PyAxLjcpIDogMS4wO1xuICAgICAgICBub2RlLmRlbWFuZE5vd0t3ID0gKG5vZGUuZGVtYW5kS3cgPz8gMTApICogbXVsdDtcbiAgICAgICAgdG90YWxEZW1hbmQgKz0gbm9kZS5kZW1hbmROb3dLdztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG5vZGUuZGVtYW5kTm93S3cgPSAwO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNhYmxlcykge1xuICAgICAgYy5wb3dlclR5cGUgPSAnTk9ORSc7XG4gICAgICBjLnZvbHRhZ2VWID0gMDtcbiAgICAgIGMuY3VycmVudEEgPSAwO1xuICAgICAgYy5yZXNpc3RhbmNlT2htID0gMDtcbiAgICAgIGMucG93ZXJUaHJvdWdoS3cgPSAwO1xuICAgICAgYy5oZWF0TG9zc0t3ID0gMDtcbiAgICAgIGMuaGVhdFJhdGlvID0gMDtcbiAgICAgIGMucGhhc2UgPSAnQUxMJztcbiAgICB9XG5cbiAgICAvLyBCdWlsZCBhZGphY2VuY3kgbGlzdFxuICAgIGNvbnN0IGFkaiA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheTx7IG5laWdoYm9yOiBzdHJpbmc7IGNhYmxlOiBDYWJsZUVkZ2UgfT4+KCk7XG4gICAgZm9yIChjb25zdCBpZCBvZiB0aGlzLm5vZGVzLmtleXMoKSkgYWRqLnNldChpZCwgW10pO1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNhYmxlcykge1xuICAgICAgYWRqLmdldChjLmZyb20pPy5wdXNoKHsgbmVpZ2hib3I6IGMudG8sIGNhYmxlOiBjIH0pO1xuICAgICAgYWRqLmdldChjLnRvKT8ucHVzaCh7IG5laWdoYm9yOiBjLmZyb20sIGNhYmxlOiBjIH0pO1xuICAgIH1cblxuICAgIC8vIDIuIEZvcndhcmQgQkZTIGZyb20gcGxhbnRzIHRvIHByb3BhZ2F0ZSB2b2x0YWdlICYgYnVpbGQgc3Bhbm5pbmcgdHJlZSAocGFyZW50IGVkZ2UgcGVyIG5vZGUpXG4gICAgY29uc3QgcGFyZW50RWRnZSA9IG5ldyBNYXA8c3RyaW5nLCB7IHBhcmVudElkOiBzdHJpbmc7IGNhYmxlOiBDYWJsZUVkZ2UgfT4oKTtcbiAgICBjb25zdCB2aXNpdGVkID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gICAgY29uc3QgcXVldWU6IHN0cmluZ1tdID0gW107XG5cbiAgICAvLyBQcmVmZXIgQUMgcGxhbnRzIGZpcnN0IHdoZW4gYm90aCBleGlzdCBzbyBBQyBncmlkIGRvbWluYXRlcyBpZiBib3RoIGNvbm5lY3RlZFxuICAgIGNvbnN0IHBsYW50cyA9IEFycmF5LmZyb20odGhpcy5ub2Rlcy52YWx1ZXMoKSkuc29ydCgoYSwgYikgPT5cbiAgICAgIGEua2luZCA9PT0gJ3BsYW50X2FjJyA/IC0xIDogYi5raW5kID09PSAncGxhbnRfYWMnID8gMSA6IDAsXG4gICAgKTtcblxuICAgIGZvciAoY29uc3QgcCBvZiBwbGFudHMpIHtcbiAgICAgIGlmICghdGhpcy5pc1BsYW50KHAua2luZCkpIGNvbnRpbnVlO1xuICAgICAgcC5wb3dlclR5cGUgPSBwLmtpbmQgPT09ICdwbGFudF9hYycgPyAnQUMnIDogJ0RDJztcbiAgICAgIHAudm9sdGFnZUluID0gcC5zb3VyY2VWb2x0YWdlID8/IDEyMDtcbiAgICAgIHAudm9sdGFnZU91dCA9IHAuc291cmNlVm9sdGFnZSA/PyAxMjA7XG4gICAgICBwLnN0YXR1cyA9ICdvayc7XG4gICAgICB2aXNpdGVkLmFkZChwLmlkKTtcbiAgICAgIHF1ZXVlLnB1c2gocC5pZCk7XG4gICAgfVxuXG4gICAgY29uc3QgYmZzT3JkZXI6IHN0cmluZ1tdID0gW107XG4gICAgd2hpbGUgKHF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGN1cklkID0gcXVldWUuc2hpZnQoKSE7XG4gICAgICBiZnNPcmRlci5wdXNoKGN1cklkKTtcbiAgICAgIGNvbnN0IGN1ciA9IHRoaXMubm9kZXMuZ2V0KGN1cklkKSE7XG4gICAgICBpZiAoY3VyLnN0YXR1cyA9PT0gJ2RjX2Jsb2NrZWQnIHx8IGN1ci52b2x0YWdlT3V0IDw9IDApIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBlZGdlcyA9IGFkai5nZXQoY3VySWQpID8/IFtdO1xuICAgICAgZm9yIChjb25zdCB7IG5laWdoYm9yLCBjYWJsZSB9IG9mIGVkZ2VzKSB7XG4gICAgICAgIGlmICh2aXNpdGVkLmhhcyhuZWlnaGJvcikpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBuZXh0ID0gdGhpcy5ub2Rlcy5nZXQobmVpZ2hib3IpITtcbiAgICAgICAgaWYgKHRoaXMuaXNQbGFudChuZXh0LmtpbmQpKSBjb250aW51ZTtcblxuICAgICAgICB2aXNpdGVkLmFkZChuZWlnaGJvcik7XG4gICAgICAgIHBhcmVudEVkZ2Uuc2V0KG5laWdoYm9yLCB7IHBhcmVudElkOiBjdXJJZCwgY2FibGUgfSk7XG4gICAgICAgIG5leHQucG93ZXJUeXBlID0gY3VyLnBvd2VyVHlwZTtcbiAgICAgICAgbmV4dC52b2x0YWdlSW4gPSBjdXIudm9sdGFnZU91dDtcblxuICAgICAgICBpZiAobmV4dC5raW5kID09PSAndHJhbnNmb3JtZXInKSB7XG4gICAgICAgICAgaWYgKGN1ci5wb3dlclR5cGUgPT09ICdEQycpIHtcbiAgICAgICAgICAgIG5leHQudm9sdGFnZU91dCA9IDA7XG4gICAgICAgICAgICBuZXh0LnN0YXR1cyA9ICdkY19ibG9ja2VkJztcbiAgICAgICAgICAgIG5leHQuc3RhdHVzTXNnID0gJ0RDIGNhbm5vdCBiZSB0cmFuc2Zvcm1lZCEnO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBjb25zdCBuMSA9IG5leHQucHJpbWFyeVR1cm5zID8/IDE7XG4gICAgICAgICAgICBjb25zdCBuMiA9IG5leHQuc2Vjb25kYXJ5VHVybnMgPz8gMTtcbiAgICAgICAgICAgIG5leHQudm9sdGFnZU91dCA9IGN1ci52b2x0YWdlT3V0ICogKG4yIC8gbjEpO1xuICAgICAgICAgICAgbmV4dC5zdGF0dXMgPSAnb2snO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBuZXh0LnZvbHRhZ2VPdXQgPSBjdXIudm9sdGFnZU91dDtcbiAgICAgICAgICBuZXh0LnN0YXR1cyA9ICdvayc7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBPcmllbnQgY2FibGUgdmlzdWFsbHkgZnJvbSBzb3VyY2UgLT4gZG93bnN0cmVhbVxuICAgICAgICBpZiAoY2FibGUuZnJvbSAhPT0gY3VySWQpIHtcbiAgICAgICAgICBjYWJsZS5mcm9tID0gY3VySWQ7XG4gICAgICAgICAgY2FibGUudG8gPSBuZWlnaGJvcjtcbiAgICAgICAgfVxuICAgICAgICBjYWJsZS5wb3dlclR5cGUgPSBjdXIucG93ZXJUeXBlO1xuICAgICAgICBjYWJsZS52b2x0YWdlViA9IGN1ci52b2x0YWdlT3V0O1xuXG4gICAgICAgIHF1ZXVlLnB1c2gobmVpZ2hib3IpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIEV2YWx1YXRlIGxvYWRzICYgYmFjay1wcm9wYWdhdGUgcG93ZXIgZGVtYW5kIHVwIHRoZSBzcGFubmluZyB0cmVlXG4gICAgY29uc3QgY2FibGVUaWVySW5mbyA9IENBQkxFX1RJRVJTW3RoaXMudXBncmFkZXMuY2FibGVUaWVyXSA/PyBDQUJMRV9USUVSU1swXTtcbiAgICBjb25zdCB0eFRpZXJJbmZvID0gVFJBTlNGT1JNRVJfVElFUlNbdGhpcy51cGdyYWRlcy50cmFuc2Zvcm1lclRpZXJdID8/IFRSQU5TRk9STUVSX1RJRVJTWzBdO1xuXG4gICAgY29uc3QgcGhhc2VLdzogUmVjb3JkPFBoYXNlSWQsIG51bWJlcj4gPSB7IEE6IDAsIEI6IDAsIEM6IDAgfTtcbiAgICBsZXQgdG90YWxEZWxpdmVyZWQgPSAwO1xuICAgIGxldCBhbGxMb2Fkc1NhZmUgPSB0cnVlO1xuICAgIGxldCBsb2FkQ291bnQgPSAwO1xuXG4gICAgLy8gTm9kZSBkb3duc3RyZWFtIHBvd2VyIGFjY3VtdWxhdG9yIChrVylcbiAgICBjb25zdCBub2RlUG93ZXJLdyA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5ub2Rlcy52YWx1ZXMoKSkge1xuICAgICAgaWYgKCF0aGlzLmlzTG9hZChub2RlLmtpbmQpKSBjb250aW51ZTtcbiAgICAgIGxvYWRDb3VudCsrO1xuICAgICAgaWYgKG5vZGUucG93ZXJUeXBlID09PSAnTk9ORScgfHwgbm9kZS52b2x0YWdlSW4gPD0gMCkge1xuICAgICAgICBub2RlLnN0YXR1cyA9ICdpZGxlJztcbiAgICAgICAgbm9kZS5zdGF0dXNNc2cgPSAnTm8gUG93ZXInO1xuICAgICAgICBhbGxMb2Fkc1NhZmUgPSBmYWxzZTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IG1pblYgPSBub2RlLnNhZmVNaW5WID8/IDEwMDtcbiAgICAgIGNvbnN0IG1heFYgPSBub2RlLnNhZmVNYXhWID8/IDE0NTtcbiAgICAgIGlmIChub2RlLnZvbHRhZ2VJbiA8IG1pblYpIHtcbiAgICAgICAgbm9kZS5zdGF0dXMgPSAndW5kZXJ2b2x0JztcbiAgICAgICAgbm9kZS5zdGF0dXNNc2cgPSBgTG93IFYgKCR7TWF0aC5yb3VuZChub2RlLnZvbHRhZ2VJbil9ViA8ICR7bWluVn1WKWA7XG4gICAgICAgIGFsbExvYWRzU2FmZSA9IGZhbHNlO1xuICAgICAgfSBlbHNlIGlmIChub2RlLnZvbHRhZ2VJbiA+IG1heFYpIHtcbiAgICAgICAgbm9kZS5zdGF0dXMgPSAnb3ZlcnZvbHQnO1xuICAgICAgICBub2RlLnN0YXR1c01zZyA9IGBEYW5nZXIhICR7TWF0aC5yb3VuZChub2RlLnZvbHRhZ2VJbil9ViAoTmVlZCAke21pblZ9LSR7bWF4Vn1WKWA7XG4gICAgICAgIGFsbExvYWRzU2FmZSA9IGZhbHNlO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgbm9kZS5zdGF0dXMgPSAnb2snO1xuICAgICAgICBub2RlLnN0YXR1c01zZyA9IGAke01hdGgucm91bmQobm9kZS52b2x0YWdlSW4pfVYgU2FmZWA7XG4gICAgICB9XG5cbiAgICAgIC8vIEV2ZW4gaWYgb3ZlcnZvbHQvdW5kZXJ2b2x0LCBwb3dlciBmbG93cyBzbyBwbGF5ZXIgY2FuIHNlZSBoZWF0IGxvc3MgJiB2b2x0YWdlIGlzc3VlXG4gICAgICBub2RlLmRlbGl2ZXJlZEt3ID0gbm9kZS5kZW1hbmROb3dLdztcbiAgICAgIG5vZGUuY3VycmVudEEgPSAobm9kZS5kZW1hbmROb3dLdyAqIDEwMDApIC8gTWF0aC5tYXgoMSwgbm9kZS52b2x0YWdlSW4pO1xuICAgICAgbm9kZVBvd2VyS3cuc2V0KG5vZGUuaWQsIG5vZGUuZGVtYW5kTm93S3cpO1xuICAgICAgdG90YWxEZWxpdmVyZWQgKz0gbm9kZS5kZWxpdmVyZWRLdztcblxuICAgICAgY29uc3QgcGggPSBub2RlLnBoYXNlID8/ICdBJztcbiAgICAgIHBoYXNlS3dbcGhdICs9IG5vZGUuZGVsaXZlcmVkS3c7XG4gICAgfVxuXG4gICAgaWYgKGxvYWRDb3VudCA9PT0gMCkgYWxsTG9hZHNTYWZlID0gZmFsc2U7XG5cbiAgICAvLyA0LiBUaHJlZS1waGFzZSBuZXV0cmFsIGltYmFsYW5jZSBjYWxjdWxhdGlvblxuICAgIGxldCBwaGFzZUJhbGFuY2VQY3QgPSAxMDA7XG4gICAgbGV0IG5ldXRyYWxDdXJyZW50QSA9IDA7XG4gICAgY29uc3QgcGhhc2VDdXJyZW50QTogUmVjb3JkPFBoYXNlSWQsIG51bWJlcj4gPSB7IEE6IDAsIEI6IDAsIEM6IDAgfTtcblxuICAgIGlmICh0aGlzLmxldmVsLnRocmVlUGhhc2VFbmFibGVkICYmIHRvdGFsRGVsaXZlcmVkID4gMCkge1xuICAgICAgY29uc3QgcmVmViA9IDI0MDtcbiAgICAgIHBoYXNlQ3VycmVudEEuQSA9IChwaGFzZUt3LkEgKiAxMDAwKSAvIHJlZlY7XG4gICAgICBwaGFzZUN1cnJlbnRBLkIgPSAocGhhc2VLdy5CICogMTAwMCkgLyByZWZWO1xuICAgICAgcGhhc2VDdXJyZW50QS5DID0gKHBoYXNlS3cuQyAqIDEwMDApIC8gcmVmVjtcblxuICAgICAgY29uc3QgaUEgPSBwaGFzZUN1cnJlbnRBLkE7XG4gICAgICBjb25zdCBpQiA9IHBoYXNlQ3VycmVudEEuQjtcbiAgICAgIGNvbnN0IGlDID0gcGhhc2VDdXJyZW50QS5DO1xuICAgICAgY29uc3QgdW5kZXJSb290ID0gTWF0aC5tYXgoMCwgaUEgKiBpQSArIGlCICogaUIgKyBpQyAqIGlDIC0gaUEgKiBpQiAtIGlCICogaUMgLSBpQyAqIGlBKTtcbiAgICAgIG5ldXRyYWxDdXJyZW50QSA9IE1hdGguc3FydCh1bmRlclJvb3QpO1xuXG4gICAgICBjb25zdCBtYXhQaCA9IE1hdGgubWF4KHBoYXNlS3cuQSwgcGhhc2VLdy5CLCBwaGFzZUt3LkMsIDAuMDAxKTtcbiAgICAgIGNvbnN0IG1pblBoID0gTWF0aC5taW4ocGhhc2VLdy5BLCBwaGFzZUt3LkIsIHBoYXNlS3cuQyk7XG4gICAgICBjb25zdCBhdmdQaCA9IChwaGFzZUt3LkEgKyBwaGFzZUt3LkIgKyBwaGFzZUt3LkMpIC8gMztcbiAgICAgIGNvbnN0IHNwcmVhZCA9IChtYXhQaCAtIG1pblBoKSAvIE1hdGgubWF4KDEsIGF2Z1BoKTtcbiAgICAgIHBoYXNlQmFsYW5jZVBjdCA9IE1hdGgucm91bmQoTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCAoMSAtIHNwcmVhZCAqIDAuNjUpICogMTAwKSkpO1xuICAgIH1cblxuICAgIC8vIEltYmFsYW5jZSBwZW5hbHR5IG11bHRpcGxpZXIgZm9yIHJlc2lzdGl2ZSBsb3NzICYgdHJhbnNmb3JtZXIgaGVhdFxuICAgIGNvbnN0IGltYmFsYW5jZVBlbmFsdHkgPSB0aGlzLmxldmVsLnRocmVlUGhhc2VFbmFibGVkXG4gICAgICA/IDEgKyAoKDEwMCAtIHBoYXNlQmFsYW5jZVBjdCkgLyAxMDApICogMC42NVxuICAgICAgOiAxO1xuXG4gICAgLy8gNS4gV2FsayByZXZlcnNlIEJGUyB0byBzdW0gcG93ZXIgJiBJXjJSIGhlYXQgbG9zcyBhbG9uZyBldmVyeSBlbmVyZ2l6ZWQgY2FibGVcbiAgICBsZXQgdG90YWxIZWF0TG9zc0t3ID0gMDtcbiAgICBmb3IgKGxldCBpID0gYmZzT3JkZXIubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IG5vZGVJZCA9IGJmc09yZGVyW2ldO1xuICAgICAgY29uc3Qgbm9kZSA9IHRoaXMubm9kZXMuZ2V0KG5vZGVJZCkhO1xuICAgICAgY29uc3QgcEVkZ2UgPSBwYXJlbnRFZGdlLmdldChub2RlSWQpO1xuICAgICAgY29uc3QgZG93bnN0cmVhbUt3ID0gbm9kZVBvd2VyS3cuZ2V0KG5vZGVJZCkgPz8gMDtcblxuICAgICAgaWYgKG5vZGUua2luZCA9PT0gJ3RyYW5zZm9ybWVyJykge1xuICAgICAgICBub2RlLmRlbGl2ZXJlZEt3ID0gZG93bnN0cmVhbUt3O1xuICAgICAgICBub2RlLmN1cnJlbnRBID0gKGRvd25zdHJlYW1LdyAqIDEwMDApIC8gTWF0aC5tYXgoMSwgbm9kZS52b2x0YWdlSW4pO1xuICAgICAgfVxuXG4gICAgICBpZiAoIXBFZGdlKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHsgcGFyZW50SWQsIGNhYmxlIH0gPSBwRWRnZTtcbiAgICAgIGNvbnN0IHBhcmVudE5vZGUgPSB0aGlzLm5vZGVzLmdldChwYXJlbnRJZCkhO1xuXG4gICAgICAvLyBEaXJlY3QgUGxhbnQgPC0+IFRyYW5zZm9ybWVyIG9yIFRyYW5zZm9ybWVyIDwtPiBMb2FkIGNvbm5lY3Rpb25zIGFyZSB0aGljayBsb2NhbCBzdWJzdGF0aW9uIGJ1c2JhcnM7XG4gICAgICAvLyBQbGFudCA8LT4gTG9hZCAobGlrZSAyMDAga20gREMpIGFuZCBUcmFuc2Zvcm1lci9QeWxvbiBzcGFucyBhcmUgbG9uZyBvdmVyaGVhZCB0cmFuc21pc3Npb24gbGluZXMuXG4gICAgICBjb25zdCBpc0xvY2FsQnVzYmFyID1cbiAgICAgICAgKHRoaXMuaXNQbGFudChwYXJlbnROb2RlLmtpbmQpICYmIG5vZGUua2luZCA9PT0gJ3RyYW5zZm9ybWVyJykgfHxcbiAgICAgICAgKHBhcmVudE5vZGUua2luZCA9PT0gJ3RyYW5zZm9ybWVyJyAmJiB0aGlzLmlzTG9hZChub2RlLmtpbmQpKTtcbiAgICAgIGNvbnN0IGJhc2VPaG1QZXJLbSA9IGNhYmxlVGllckluZm8ub2htUGVyS20gKiAoaXNMb2NhbEJ1c2JhciA/IDAuMDQgOiAxLjYpO1xuICAgICAgY2FibGUucmVzaXN0YW5jZU9obSA9IGNhYmxlLmRpc3RhbmNlS20gKiBiYXNlT2htUGVyS207XG4gICAgICBjYWJsZS5wb3dlclRocm91Z2hLdyA9IGRvd25zdHJlYW1LdztcblxuICAgICAgLy8gVGFnIHBoYXNlIGlmIGRpcmVjdGx5IGZlZWRpbmcgYSBsb2FkXG4gICAgICBpZiAodGhpcy5sZXZlbC50aHJlZVBoYXNlRW5hYmxlZCAmJiB0aGlzLmlzTG9hZChub2RlLmtpbmQpKSB7XG4gICAgICAgIGNhYmxlLnBoYXNlID0gbm9kZS5waGFzZSA/PyAnQSc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjYWJsZS5waGFzZSA9ICdBTEwnO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBsaW5lViA9IE1hdGgubWF4KDEsIGNhYmxlLnZvbHRhZ2VWKTtcbiAgICAgIGNvbnN0IGN1cnJlbnRBID0gKGRvd25zdHJlYW1LdyAqIDEwMDApIC8gbGluZVY7XG4gICAgICBjYWJsZS5jdXJyZW50QSA9IGN1cnJlbnRBO1xuXG4gICAgICAvLyBQX2xvc3MgKFcpID0gSV4yICogUiAqIGltYmFsYW5jZVBlbmFsdHkgLT4gY29udmVydCB0byBrV1xuICAgICAgY29uc3QgbG9zc1cgPSBjdXJyZW50QSAqIGN1cnJlbnRBICogY2FibGUucmVzaXN0YW5jZU9obSAqIChpc0xvY2FsQnVzYmFyID8gMSA6IGltYmFsYW5jZVBlbmFsdHkpO1xuICAgICAgY29uc3QgbG9zc0t3ID0gbG9zc1cgLyAxMDAwO1xuICAgICAgY2FibGUuaGVhdExvc3NLdyA9IGxvc3NLdztcbiAgICAgIC8vIE5vcm1hbGl6ZSB2aXN1YWwgaGVhdCBnbG93ICgxLjAgPSBzZXZlcmUgZ2xvd2luZyByZWQgd2lyZSlcbiAgICAgIGNhYmxlLmhlYXRSYXRpbyA9IE1hdGgubWluKDEuNSwgbG9zc0t3IC8gTWF0aC5tYXgoMy41LCBkb3duc3RyZWFtS3cgKiAwLjM1KSk7XG5cbiAgICAgIHRvdGFsSGVhdExvc3NLdyArPSBsb3NzS3c7XG5cbiAgICAgIGNvbnN0IHByZXZQYXJlbnRLdyA9IG5vZGVQb3dlckt3LmdldChwYXJlbnRJZCkgPz8gMDtcbiAgICAgIG5vZGVQb3dlckt3LnNldChwYXJlbnRJZCwgcHJldlBhcmVudEt3ICsgZG93bnN0cmVhbUt3ICsgbG9zc0t3KTtcbiAgICB9XG5cbiAgICAvLyA2LiBUcmFuc2Zvcm1lciB0aGVybWFsIHNpbXVsYXRpb24gKGhlYXRpbmcgb24gb3ZlcmxvYWQgLyBzdXJnZSAvIGltYmFsYW5jZSlcbiAgICBsZXQgbWF4VGVtcCA9IDA7XG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMubm9kZXMudmFsdWVzKCkpIHtcbiAgICAgIGlmIChub2RlLmtpbmQgIT09ICd0cmFuc2Zvcm1lcicpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgZWZmZWN0aXZlQ2FwID0gKG5vZGUucmF0ZWRLdyA/PyA1MCkgKiB0eFRpZXJJbmZvLm11bHQ7XG4gICAgICBjb25zdCBlZmZlY3RpdmVMb2FkID0gbm9kZS5kZWxpdmVyZWRLdyAqIGltYmFsYW5jZVBlbmFsdHk7XG4gICAgICBjb25zdCBsb2FkUmF0aW8gPSBlZmZlY3RpdmVMb2FkIC8gTWF0aC5tYXgoMSwgZWZmZWN0aXZlQ2FwKTtcblxuICAgICAgaWYgKGR0ID4gMCkge1xuICAgICAgICBpZiAobG9hZFJhdGlvID4gMC45MiAmJiBub2RlLnN0YXR1cyAhPT0gJ2RjX2Jsb2NrZWQnKSB7XG4gICAgICAgICAgY29uc3QgaGVhdFJhdGUgPSAobG9hZFJhdGlvIC0gMC44NSkgKiAzMjtcbiAgICAgICAgICBub2RlLnRlbXBlcmF0dXJlID0gTWF0aC5taW4oMTAwLCBub2RlLnRlbXBlcmF0dXJlICsgaGVhdFJhdGUgKiBkdCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3QgY29vbFJhdGUgPSAxNCAqIHR4VGllckluZm8ubXVsdDtcbiAgICAgICAgICBub2RlLnRlbXBlcmF0dXJlID0gTWF0aC5tYXgoMCwgbm9kZS50ZW1wZXJhdHVyZSAtIGNvb2xSYXRlICogZHQpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChub2RlLnRlbXBlcmF0dXJlID49IDY1ICYmIG5vZGUuc3RhdHVzID09PSAnb2snKSB7XG4gICAgICAgIG5vZGUuc3RhdHVzID0gJ292ZXJoZWF0JztcbiAgICAgICAgbm9kZS5zdGF0dXNNc2cgPSBgT3ZlcmhlYXRpbmcgJHtNYXRoLnJvdW5kKG5vZGUudGVtcGVyYXR1cmUpfSVgO1xuICAgICAgfVxuXG4gICAgICBpZiAobm9kZS50ZW1wZXJhdHVyZSA+PSAxMDAgJiYgIXRoaXMubWV0cmljcy50aGVybWFsVHJpcHBlZCkge1xuICAgICAgICB0aGlzLm1ldHJpY3MudGhlcm1hbFRyaXBwZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLm1ldHJpY3MudHJpcHBlZE5vZGVOYW1lID0gbm9kZS5sYWJlbDtcbiAgICAgICAgdGhpcy5lbWl0KCd0aGVybWFsVHJpcCcsIG5vZGUubGFiZWwpO1xuICAgICAgfVxuXG4gICAgICBpZiAobm9kZS50ZW1wZXJhdHVyZSA+IG1heFRlbXApIHtcbiAgICAgICAgbWF4VGVtcCA9IG5vZGUudGVtcGVyYXR1cmU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgdG90YWxHZW5lcmF0ZWQgPSB0b3RhbERlbGl2ZXJlZCArIHRvdGFsSGVhdExvc3NLdztcbiAgICBjb25zdCBlZmZpY2llbmN5UGN0ID1cbiAgICAgIHRvdGFsR2VuZXJhdGVkID4gMC4wMSA/IE1hdGgucm91bmQoKHRvdGFsRGVsaXZlcmVkIC8gdG90YWxHZW5lcmF0ZWQpICogMTAwKSA6IDA7XG5cbiAgICB0aGlzLm1ldHJpY3MudG90YWxHZW5lcmF0ZWRLdyA9IHRvdGFsR2VuZXJhdGVkO1xuICAgIHRoaXMubWV0cmljcy50b3RhbERlbGl2ZXJlZEt3ID0gdG90YWxEZWxpdmVyZWQ7XG4gICAgdGhpcy5tZXRyaWNzLnRvdGFsRGVtYW5kS3cgPSB0b3RhbERlbWFuZDtcbiAgICB0aGlzLm1ldHJpY3MudG90YWxIZWF0TG9zc0t3ID0gdG90YWxIZWF0TG9zc0t3O1xuICAgIHRoaXMubWV0cmljcy5lZmZpY2llbmN5UGN0ID0gZWZmaWNpZW5jeVBjdDtcbiAgICB0aGlzLm1ldHJpY3MucGhhc2VLdyA9IHBoYXNlS3c7XG4gICAgdGhpcy5tZXRyaWNzLnBoYXNlQ3VycmVudEEgPSBwaGFzZUN1cnJlbnRBO1xuICAgIHRoaXMubWV0cmljcy5uZXV0cmFsQ3VycmVudEEgPSBuZXV0cmFsQ3VycmVudEE7XG4gICAgdGhpcy5tZXRyaWNzLnBoYXNlQmFsYW5jZVBjdCA9IHBoYXNlQmFsYW5jZVBjdDtcbiAgICB0aGlzLm1ldHJpY3MubWF4VHJhbnNmb3JtZXJUZW1wID0gbWF4VGVtcDtcbiAgICB0aGlzLm1ldHJpY3MuYWxsTG9hZHNTYWZlID0gYWxsTG9hZHNTYWZlO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0Q2FyZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8c3RyaW5nLCBDb25jZXB0Q2FyZD4gPSB7XG4gIGRjX2hlYXRfbG9zczoge1xuICAgIGlkOiAnZGNfaGVhdF9sb3NzJyxcbiAgICB0YWc6ICdXQVIgT0YgVEhFIENVUlJFTlRTJyxcbiAgICB0aXRsZTogJ1doeSBMb3ctVm9sdGFnZSBEQyBIZWF0cyBVcCBMb25nIFdpcmVzJyxcbiAgICBib2R5OiAnRXZlcnkgd2lyZSBoYXMgZWxlY3RyaWNhbCByZXNpc3RhbmNlIChSKSB0aGF0IHR1cm5zIG1vdmluZyBlbGVjdHJpY2l0eSBpbnRvIHdhc3RlZCBoZWF0LiBXaGVuIHlvdSBwdXNoIHBvd2VyIGF0IGxvdyB2b2x0YWdlICgxMjAgViksIHRoZSB3aXJlIGhhcyB0byBjYXJyeSBodWdlIGN1cnJlbnQgKEFtcHMpXHUyMDE0YW5kIGhlYXQgbG9zcyBncm93cyB3aXRoIHRoZSBTUVVBUkUgb2YgY3VycmVudCEnLFxuICAgIGFuYWxvZ3k6ICdUaGluayBvZiB3YXRlciBpbiBhIG5hcnJvdyBnYXJkZW4gaG9zZTogcHVzaGluZyBsb3RzIG9mIGdhbGxvbnMgYXQgbG93IHByZXNzdXJlIGNyZWF0ZXMgbWFzc2l2ZSBmcmljdGlvbi4gRG91YmxpbmcgdGhlIGN1cnJlbnQgcXVhZHJ1cGxlcyB0aGUgd2FzdGVkIGhlYXQhJyxcbiAgICBmb3JtdWxhOiAnQ3VycmVudDogSSA9IFAgLyBWICAgfCAgIEhlYXQgTG9zczogUF9sb3NzID0gSVx1MDBCMiBcdTAwRDcgUicsXG4gIH0sXG4gIGFjX3N0ZXBfdXA6IHtcbiAgICBpZDogJ2FjX3N0ZXBfdXAnLFxuICAgIHRhZzogJ1RSQU5TRk9STUVSIE1BR0lDJyxcbiAgICB0aXRsZTogJ1N0ZXAtVXAgVHJhbnNmb3JtZXJzIFNsYXNoIEN1cnJlbnQgJiBIZWF0JyxcbiAgICBib2R5OiAnQWx0ZXJuYXRpbmcgQ3VycmVudCAoQUMpIGZsaXBzIGRpcmVjdGlvbiA2MCB0aW1lcyBhIHNlY29uZCwgY3JlYXRpbmcgYSBjaGFuZ2luZyBtYWduZXRpYyBmaWVsZC4gVGhhdCBsZXRzIGEgU3RlcC1VcCBUcmFuc2Zvcm1lciBib29zdCB2b2x0YWdlIDEwXHUwMEQ3IHRvIDEwMFx1MDBENyB1c2luZyBtb3JlIHdpcmUgY29pbHMgb24gaXRzIG91dHB1dCBzaWRlIScsXG4gICAgYW5hbG9neTogJ0Jvb3N0aW5nIHZvbHRhZ2UgMTBcdTAwRDcgY3V0cyBjdXJyZW50IGJ5IDEwXHUwMEQ3LCB3aGljaCBzbGFzaGVzIHdhc3RlZCBJXHUwMEIyUiBoZWF0IGJ5IDEwMFx1MDBENyEgKDEwXHUwMEIyID0gMTAwKS4gREMgaXMgc3RlYWR5LCBzbyBzdGFuZGFyZCB0cmFuc2Zvcm1lcnMgY2Fubm90IHN0ZXAgaXQgdXAuJyxcbiAgICBmb3JtdWxhOiAnVl9vdXQgPSBWX2luIFx1MDBENyAoTjIgLyBOMSkgICB8ICAgMTBcdTAwRDcgVm9sdGFnZSBcdTIxOTIgMS8xMDBcdTAwRDcgSGVhdCBMb3NzIScsXG4gIH0sXG4gIHN0ZXBfZG93bl9zYWZldHk6IHtcbiAgICBpZDogJ3N0ZXBfZG93bl9zYWZldHknLFxuICAgIHRhZzogJ1NBRkUgREVMSVZFUlknLFxuICAgIHRpdGxlOiAnU3RlcCBWb2x0YWdlIFNhZmVseSBCYWNrIERvd24gZm9yIEhvbWVzJyxcbiAgICBib2R5OiAnSGlnaCB2b2x0YWdlICgxLDIwMCBWIFx1MjAxMyAxMiwwMDAgVikgaXMgYXdlc29tZSBmb3IgbG9uZy1kaXN0YW5jZSB0b3dlcnMsIGJ1dCB3YXkgdG9vIGRhbmdlcm91cyBmb3IgaG91c2Vob2xkIG91dGxldHMhIFBsYWNlIGEgU3RlcC1Eb3duIFRyYW5zZm9ybWVyIG5lYXIgbmVpZ2hib3Job29kcyB0byBicmluZyB2b2x0YWdlIGJhY2sgZG93biB0byAxMjAgViAob3IgMjQwIFYgZm9yIG9mZmljZXMpLicsXG4gICAgYW5hbG9neTogJ0p1c3QgbGlrZSBoaWdod2F5cyBsZXQgY2FycyB0cmF2ZWwgZmFzdCBiZXR3ZWVuIGNpdGllcywgbmVpZ2hib3Job29kIHN0cmVldHMgc2xvdyB0cmFmZmljIGRvd24gc2FmZWx5IGJlZm9yZSB5b3UgcHVsbCBpbnRvIHlvdXIgZHJpdmV3YXkuJyxcbiAgICBmb3JtdWxhOiAnU3RlcC1Eb3duIDEwOjEgXHUyMTkyIDEsMjAwIFYgYmVjb21lcyBzYWZlIDEyMCBWIGZvciBIb21lcycsXG4gIH0sXG4gIHRocmVlX3BoYXNlOiB7XG4gICAgaWQ6ICd0aHJlZV9waGFzZScsXG4gICAgdGFnOiAnVEhSRUUtUEhBU0UgUE9XRVInLFxuICAgIHRpdGxlOiAnQmFsYW5jaW5nIFRocmVlLVBoYXNlIFNpbmUgV2F2ZXMnLFxuICAgIGJvZHk6ICdSZWFsIHBvd2VyIGdyaWRzIHNlbmQgdGhyZWUgQUMgd2F2ZXMgc3BhY2VkIDEyMFx1MDBCMCBhcGFydCAoUGhhc2UgQSwgQiwgYW5kIEMpLiBXaGVuIGRpc3RyaWN0cyBhcmUgc3ByZWFkIGV2ZW5seSBhY3Jvc3MgYWxsIHRocmVlIHBoYXNlcywgdGhlIHdhdmVzIHBlcmZlY3RseSBjYW5jZWwgb3V0IG9uIHRoZSByZXR1cm4gTmV1dHJhbCB3aXJlIScsXG4gICAgYW5hbG9neTogJ0ltYWdpbmUgdGhyZWUgZnJpZW5kcyBwZWRhbGluZyBhIHRhbmRlbSBiaWtlIGV2ZW5seSBzcGFjZWQgYXJvdW5kIHRoZSBjaXJjbGVcdTIwMTR0aGUgcmlkZSBzdGF5cyBzbW9vdGggYW5kIHN0ZWFkeSBpbnN0ZWFkIG9mIGplcmtpbmcgYmFjayBhbmQgZm9ydGguJyxcbiAgICBmb3JtdWxhOiAnQmFsYW5jZWQgQSA9IEIgPSBDIFx1MjE5MiBOZXV0cmFsIEN1cnJlbnQgPSAwIEEgKFplcm8gRXh0cmEgTG9zcyEpJyxcbiAgfSxcbiAgaW5kdXN0cmlhbF9zdXJnZToge1xuICAgIGlkOiAnaW5kdXN0cmlhbF9zdXJnZScsXG4gICAgdGFnOiAnR1JJRCBTVEFCSUxJVFknLFxuICAgIHRpdGxlOiAnU3Vydml2aW5nIEluZHVzdHJpYWwgU3VyZ2UgU3Bpa2VzJyxcbiAgICBib2R5OiAnRmFjdG9yaWVzIHdpdGggaGVhdnkgYXJjIGZ1cm5hY2VzIGFuZCBtb3RvcnMgc3VkZGVubHkgZHJhdyBodWdlIGJ1cnN0cyBvZiBwb3dlci4gSWYgYSB0cmFuc2Zvcm1lciBjYXJyaWVzIHRvbyBtdWNoIGxvYWQgb3IgaW1iYWxhbmNlZCBwaGFzZXMgZHVyaW5nIGEgc3VyZ2UsIGl0IG92ZXJoZWF0cywgaHVtcyBsb3VkZXIsIGdsb3dzIHJlZCwgYW5kIGNhbiB0cmlwIG9mZmxpbmUhJyxcbiAgICBhbmFsb2d5OiAnTGlrZSB0dXJuaW5nIG9uIGEgbWljcm93YXZlLCBoYWlyIGRyeWVyLCBhbmQgdmFjdXVtIG9uIG9uZSBjaXJjdWl0IGJyZWFrZXJcdTIwMTR1cGdyYWRlIGNhcGFjaXR5LCBib29zdCB0cmFuc21pc3Npb24gdm9sdGFnZSwgYW5kIGJhbGFuY2UgcGhhc2VzIHRvIHN0YXkgY29vbC4nLFxuICAgIGZvcm11bGE6ICdTdGF5IENvb2w6IEhpZ2ggTGluZSBWb2x0YWdlICsgQmFsYW5jZWQgUGhhc2VzICsgVXBncmFkZWQgU3Vic3RhdGlvbnMnLFxuICB9LFxuICB1cGdyYWRlc19tYXRlcmlhbHM6IHtcbiAgICBpZDogJ3VwZ3JhZGVzX21hdGVyaWFscycsXG4gICAgdGFnOiAnR1JJRCBFTkdJTkVFUklORycsXG4gICAgdGl0bGU6ICdVcGdyYWRpbmcgQ2FibGVzICYgU3Vic3RhdGlvbiBDb29saW5nJyxcbiAgICBib2R5OiAnVXNlIGNvbnRyYWN0IGZ1bmRpbmcgdG8gcmVwbGFjZSBiYXNpYyBjb3BwZXIgd2lyZXMgd2l0aCBsb3ctcmVzaXN0YW5jZSBBbHVtaW51bS1TdGVlbCBDb3JlIChBQ1NSKSBvciBTdXBlci1BbGxveSBsaW5lcywgYW5kIHVwZ3JhZGUgdHJhbnNmb3JtZXJzIHdpdGggb2lsIG9yIGNyeW8gY29vbGluZyBzbyB0aGV5IGhhbmRsZSBoZWF2eSBzdXJnZXMgZWZmb3J0bGVzc2x5LicsXG4gICAgYW5hbG9neTogJ1dpZGVyLCBzbW9vdGhlciBwaXBlcyBjYXJyeSBtb3JlIHBvd2VyIHdpdGggbGVzcyBmcmljdGlvblx1MjAxNGFuZCBiaWdnZXIgcmFkaWF0b3JzIGtlZXAgZW5naW5lcyBjb29sIHVuZGVyIGhlYXZ5IGhpbGxzLicsXG4gICAgZm9ybXVsYTogJ0xvd2VyIFIgKFx1MDNBOS9rbSkgPSBMZXNzIEhlYXQgTG9zcyAgIHwgICBIaWdoZXIga1cgUmF0aW5nID0gRmFzdGVyIENvb2xpbmcnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfT1JERVIgPSBbXG4gICdkY19oZWF0X2xvc3MnLFxuICAnYWNfc3RlcF91cCcsXG4gICdzdGVwX2Rvd25fc2FmZXR5JyxcbiAgJ3RocmVlX3BoYXNlJyxcbiAgJ2luZHVzdHJpYWxfc3VyZ2UnLFxuICAndXBncmFkZXNfbWF0ZXJpYWxzJyxcbl07XG4iLCAiaW1wb3J0IHsgQ09OQ0VQVF9PUkRFUiwgQ09OQ0VQVFMgfSBmcm9tICcuLi9kYXRhL2NvbmNlcHRzJztcbmltcG9ydCB7IENBQkxFX1RJRVJTLCBMRVZFTFMsIFJBVElPX1BSRVNFVFMsIFRSQU5TRk9STUVSX1RJRVJTIH0gZnJvbSAnLi4vZGF0YS9sZXZlbHMnO1xuaW1wb3J0IHR5cGUgeyBHcmlkQXVkaW8gfSBmcm9tICcuLi9hdWRpby9HcmlkQXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBHcmlkU2ltIH0gZnJvbSAnLi4vc2ltL0dyaWRTaW0nO1xuaW1wb3J0IHR5cGUgeyBHcmlkTm9kZVN0YXRlLCBQaGFzZUlkLCBTYXZlRGF0YSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRBY3Rpb25zIHtcbiAgb25TdGFydEdhbWU6IChsZXZlbElkOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uU2VsZWN0TGV2ZWw6IChsZXZlbElkOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uUmVzdGFydExldmVsOiAoKSA9PiB2b2lkO1xuICBvbkNsZWFyQ2FibGVzOiAoKSA9PiB2b2lkO1xuICBvbkJ1eUNhYmxlVXBncmFkZTogKHRpZXI6IG51bWJlcikgPT4gdm9pZDtcbiAgb25CdXlUcmFuc2Zvcm1lclVwZ3JhZGU6ICh0aWVyOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uQ29uY2VwdERpc21pc3NlZDogKGNvbmNlcHRJZDogc3RyaW5nKSA9PiB2b2lkO1xuICBvbk1vZGFsU3RhdGVDaGFuZ2VkOiAob3BlbjogYm9vbGVhbikgPT4gdm9pZDtcbn1cblxuY29uc3QgVFVUT1JJQUxfU1RFUFM6IEFycmF5PHsgdGFnOiBzdHJpbmc7IHRleHQ6IHN0cmluZyB9PiA9IFtcbiAge1xuICAgIHRhZzogJ1RVVE9SSUFMIDEgLyAzIFx1MjAxNCBUSEUgMjAwIEtNIERDIFBST0JMRU0nLFxuICAgIHRleHQ6ICdUYXAgREMgRHluYW1vICgxMjBWKSB0aGVuIHRhcCBPYWtyaWRnZSBIb21lcyAob3IgZHJhZyBiZXR3ZWVuIHRoZW0pIHRvIHJvdXRlIGEgMjAwIGttIHdpcmUuIFdhdGNoIHRoZSBjdXJyZW50ICYgcmVkIElcdTAwQjJSIGhlYXQgbG9zcyEnLFxuICB9LFxuICB7XG4gICAgdGFnOiAnVFVUT1JJQUwgMiAvIDMgXHUyMDE0IEJPT1NUIEFDIFdJVEggQSBUUkFOU0ZPUk1FUicsXG4gICAgdGV4dDogJ1RhcCB0aGUgcmVkIERDIHdpcmUgdG8gcmVtb3ZlIGl0ISBOb3cgY29ubmVjdCBBQyBUdXJiaW5lIFx1MjE5MiBTdGVwLVVwIFN1YiwgdGFwIFN0ZXAtVXAgU3ViLCBhbmQgd2luZCBjb2lscyB0byAxOjEwICgxLDIwMFYpIHRvIHNsYXNoIGhlYXQgbG9zcyAxMDBcdTAwRDchJyxcbiAgfSxcbiAge1xuICAgIHRhZzogJ1RVVE9SSUFMIDMgLyAzIFx1MjAxNCBTVEVQIERPV04gU0FGRUxZIEZPUiBIT01FUycsXG4gICAgdGV4dDogJ1JvdXRlIFN0ZXAtVXAgU3ViIFx1MjE5MiBTdGVwLURvd24gU3ViIFx1MjE5MiBPYWtyaWRnZSBIb21lcywgdGhlbiB0YXAgU3RlcC1Eb3duIFN1YiBhbmQgd2luZCBpdCB0byAxMDoxICgxMjBWKSBzbyBPYWtyaWRnZSBIb21lcyBnZXQgc2FmZSBwb3dlciEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHNpbTogR3JpZFNpbTtcbiAgcHJpdmF0ZSBhdWRpbzogR3JpZEF1ZGlvO1xuICBwcml2YXRlIHNhdmU6IFNhdmVEYXRhO1xuICBwcml2YXRlIGFjdGlvbnM6IEh1ZEFjdGlvbnM7XG5cbiAgcHJpdmF0ZSBzZWxlY3RlZFR4SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGFjdGl2ZUNvbmNlcHRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY29uY2VwdFF1ZXVlOiBzdHJpbmdbXSA9IFtdO1xuICBwcml2YXRlIHNjb3BlVGltZSA9IDA7XG4gIHByaXZhdGUgc2NvcGVSYWZJZCA9IDA7XG4gIHByaXZhdGUgdHV0b3JpYWxTa2lwcGVkID0gZmFsc2U7XG5cbiAgLy8gQ2FjaGVkIERPTSByZWZzXG4gIHByaXZhdGUgZWxUb3BIdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9wLWh1ZCcpITtcbiAgcHJpdmF0ZSBlbEJvdHRvbUh1ZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib3R0b20taHVkJykhO1xuICBwcml2YXRlIGVsVGl0bGVTY3JlZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtc2NyZWVuJykhO1xuICBwcml2YXRlIGVsU3VyZ2VCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VyZ2UtYmFubmVyJykhO1xuICBwcml2YXRlIGVsVHV0QmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWJhcicpITtcbiAgcHJpdmF0ZSBlbFR1dFRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtc3RlcC10YWcnKSE7XG4gIHByaXZhdGUgZWxUdXRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC10ZXh0JykhO1xuXG4gIHByaXZhdGUgZWxDb250cmFjdE51bSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY29udHJhY3QtbnVtJykhO1xuICBwcml2YXRlIGVsQ29udHJhY3ROYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jb250cmFjdC1uYW1lJykhO1xuICBwcml2YXRlIGVsRWZmaWNpZW5jeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZWZmaWNpZW5jeScpITtcbiAgcHJpdmF0ZSBlbExvc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxvc3MnKSE7XG4gIHByaXZhdGUgZWxGdW5kaW5nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1mdW5kaW5nJykhO1xuICBwcml2YXRlIGVsR29hbExhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1nb2FsLWxhYmVsJykhO1xuICBwcml2YXRlIGVsU3RhYmlsaXR5RmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RhYmlsaXR5LWZpbGwnKSE7XG4gIHByaXZhdGUgZWxTdGF0dXNIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXR1cy1oaW50JykhO1xuXG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ29udGludWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbnRpbnVlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUGhhc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBoYXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVXBncmFkZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXVwZ3JhZGVzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR3VpZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTGV2ZWxzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sZXZlbHMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkNsZWFyQ2FibGVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbGVhci1jYWJsZXMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5UdXRTa2lwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtc2tpcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZWxUeERyYXdlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0cmFuc2Zvcm1lci1kcmF3ZXInKSE7XG4gIHByaXZhdGUgZWxUeE5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHgtbmFtZScpITtcbiAgcHJpdmF0ZSBlbFR4VmluID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R4LXZpbicpITtcbiAgcHJpdmF0ZSBlbFR4Vm91dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0eC12b3V0JykhO1xuICBwcml2YXRlIGVsVHhOMSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0eC1uMScpITtcbiAgcHJpdmF0ZSBlbFR4TjIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHgtbjInKSE7XG4gIHByaXZhdGUgZWxUeFJhdGlvQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHgtcmF0aW8tYmFkZ2UnKSE7XG4gIHByaXZhdGUgZWxUeFJhdGlvQnV0dG9ucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0eC1yYXRpby1idXR0b25zJykhO1xuICBwcml2YXRlIGVsVHhDdXJyZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R4LWN1cnJlbnQnKSE7XG4gIHByaXZhdGUgZWxUeExvYWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHgtbG9hZCcpITtcbiAgcHJpdmF0ZSBlbFR4VGVtcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0eC10ZW1wJykhO1xuICBwcml2YXRlIGVsVHhGb3JtdWxhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R4LWZvcm11bGEnKSE7XG5cbiAgcHJpdmF0ZSBlbFBoYXNlRHJhd2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BoYXNlLWRyYXdlcicpITtcbiAgcHJpdmF0ZSBlbFNjb3BlQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Njb3BlLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGVsUGhhc2VCYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGhhc2UtYmFsYW5jZS12YWwnKSE7XG4gIHByaXZhdGUgZWxQaGFzZU5ldXRyYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGhhc2UtbmV1dHJhbC12YWwnKSE7XG4gIHByaXZhdGUgZWxQaGFzZUxvYWRzTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaGFzZS1sb2Fkcy1saXN0JykhO1xuXG4gIHByaXZhdGUgZWxVcGdyYWRlc0RyYXdlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1cGdyYWRlcy1kcmF3ZXInKSE7XG4gIHByaXZhdGUgZWxVcGdyYWRlc0xpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndXBncmFkZXMtbGlzdCcpITtcblxuICBwcml2YXRlIGVsQ29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSE7XG4gIHByaXZhdGUgZWxDb25jZXB0VGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGFnJykhO1xuICBwcml2YXRlIGVsQ29uY2VwdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGl0bGUnKSE7XG4gIHByaXZhdGUgZWxDb25jZXB0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJvZHknKSE7XG4gIHByaXZhdGUgZWxDb25jZXB0QW5hbG9neSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWFuYWxvZ3knKSE7XG4gIHByaXZhdGUgZWxDb25jZXB0Rm9ybXVsYSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWZvcm11bGEnKSE7XG5cbiAgcHJpdmF0ZSBlbFJlc3VsdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBlbFJlc3VsdFRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtdGFnJykhO1xuICBwcml2YXRlIGVsUmVzdWx0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXRpdGxlJykhO1xuICBwcml2YXRlIGVsUmVzdWx0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtYm9keScpITtcbiAgcHJpdmF0ZSBlbFJlc3VsdFN0YXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1zdGF0cycpITtcbiAgcHJpdmF0ZSBidG5SZXN1bHRSZXBsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3VsdC1yZXBsYXknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN1bHROZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN1bHQtbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZWxMZXZlbHNNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZXZlbHMtbW9kYWwnKSE7XG4gIHByaXZhdGUgZWxMZXZlbHNUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZXZlbHMtbW9kYWwtdGl0bGUnKSE7XG4gIHByaXZhdGUgZWxMZXZlbHNMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xldmVscy1saXN0JykhO1xuXG4gIGNvbnN0cnVjdG9yKHNpbTogR3JpZFNpbSwgYXVkaW86IEdyaWRBdWRpbywgc2F2ZTogU2F2ZURhdGEsIGFjdGlvbnM6IEh1ZEFjdGlvbnMpIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5zYXZlID0gc2F2ZTtcbiAgICB0aGlzLmFjdGlvbnMgPSBhY3Rpb25zO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5idWlsZFJhdGlvQnV0dG9ucygpO1xuICAgIHRoaXMudXBkYXRlRGV2aWNlVGlwKCk7XG4gICAgdGhpcy5yZWZyZXNoTXV0ZUxhYmVsKCk7XG4gICAgdGhpcy51cGRhdGVUaXRsZUJ1dHRvbnMoKTtcbiAgICB0aGlzLnN0YXJ0U2NvcGVMb29wKCk7XG4gIH1cblxuICBwdWJsaWMgc3luY1NhdmUoc2F2ZTogU2F2ZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLnNhdmUgPSBzYXZlO1xuICAgIHRoaXMudXBkYXRlVGl0bGVCdXR0b25zKCk7XG4gICAgdGhpcy5yZWZyZXNoVXBncmFkZXNEcmF3ZXIoKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUaXRsZUJ1dHRvbnMoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2F2ZS51bmxvY2tlZExldmVsID4gMSkge1xuICAgICAgdGhpcy5idG5Db250aW51ZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYnRuQ29udGludWUudGV4dENvbnRlbnQgPSBgQ09OVElOVUUgKENPTlRSQUNUICR7dGhpcy5zYXZlLnVubG9ja2VkTGV2ZWx9KWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnRuQ29udGludWUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEZXZpY2VUaXAoKTogdm9pZCB7XG4gICAgY29uc3QgaXNUb3VjaCA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICB0aGlzLmVsU3RhdHVzSGludC5pbm5lckhUTUwgPSBpc1RvdWNoXG4gICAgICA/ICc8c3Ryb25nPkNvbnRyb2xzOjwvc3Ryb25nPiBUYXAgdHdvIG5vZGVzIChvciBkcmFnKSB0byByb3V0ZSBhIGNhYmxlLiBUYXAgYSBjYWJsZSB0byByZW1vdmUgaXQuIFRhcCBhIFRyYW5zZm9ybWVyIHRvIHdpbmQgY29pbHMuJ1xuICAgICAgOiAnPHN0cm9uZz5Db250cm9sczo8L3N0cm9uZz4gQ2xpY2sgdHdvIG5vZGVzIChvciBkcmFnKSB0byByb3V0ZSBhIGNhYmxlLiBDbGljayBhIGNhYmxlIHRvIHJlbW92ZSBpdC4gQ2xpY2sgYSBUcmFuc2Zvcm1lciB0byB3aW5kIGNvaWxzLic7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY29ubmVjdCcpO1xuICAgICAgdGhpcy5oaWRlVGl0bGUoKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblN0YXJ0R2FtZSgxKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29udGludWUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Nvbm5lY3QnKTtcbiAgICAgIHRoaXMuaGlkZVRpdGxlKCk7XG4gICAgICB0aGlzLmFjdGlvbnMub25TdGFydEdhbWUodGhpcy5zYXZlLnVubG9ja2VkTGV2ZWwpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5QaGFzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgncGhhc2UnKTtcbiAgICAgIGNvbnN0IHdpbGxPcGVuID0gdGhpcy5lbFBoYXNlRHJhd2VyLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNsb3NlQWxsRHJhd2VycygpO1xuICAgICAgaWYgKHdpbGxPcGVuKSB7XG4gICAgICAgIHRoaXMuZWxQaGFzZURyYXdlci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5idG5QaGFzZS5jbGFzc0xpc3QuYWRkKCdidG4tYWN0aXZlJyk7XG4gICAgICAgIHRoaXMucmVmcmVzaFBoYXNlRHJhd2VyKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blVwZ3JhZGVzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjb2lsJyk7XG4gICAgICBjb25zdCB3aWxsT3BlbiA9IHRoaXMuZWxVcGdyYWRlc0RyYXdlci5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jbG9zZUFsbERyYXdlcnMoKTtcbiAgICAgIGlmICh3aWxsT3Blbikge1xuICAgICAgICB0aGlzLmVsVXBncmFkZXNEcmF3ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuYnRuVXBncmFkZXMuY2xhc3NMaXN0LmFkZCgnYnRuLWFjdGl2ZScpO1xuICAgICAgICB0aGlzLnJlZnJlc2hVcGdyYWRlc0RyYXdlcigpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5HdWlkZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY29pbCcpO1xuICAgICAgdGhpcy5vcGVuRmllbGRHdWlkZU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkxldmVscy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY29pbCcpO1xuICAgICAgdGhpcy5vcGVuTGV2ZWxzTW9kYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnZGlzY29ubmVjdCcpO1xuICAgICAgdGhpcy5jbG9zZUFsbERyYXdlcnMoKTtcbiAgICAgIHRoaXMuZWxSZXN1bHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblJlc3RhcnRMZXZlbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DbGVhckNhYmxlcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnZGlzY29ubmVjdCcpO1xuICAgICAgdGhpcy5hY3Rpb25zLm9uQ2xlYXJDYWJsZXMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5yZWZyZXNoTXV0ZUxhYmVsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blR1dFNraXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnR1dG9yaWFsU2tpcHBlZCA9IHRydWU7XG4gICAgICB0aGlzLmVsVHV0QmFyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10eC1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRUeElkID0gbnVsbDtcbiAgICAgIHRoaXMuZWxUeERyYXdlci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBoYXNlLWNsb3NlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbFBoYXNlRHJhd2VyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5idG5QaGFzZS5jbGFzc0xpc3QucmVtb3ZlKCdidG4tYWN0aXZlJyk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi11cGdyYWRlcy1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZWxVcGdyYWRlc0RyYXdlci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYnRuVXBncmFkZXMuY2xhc3NMaXN0LnJlbW92ZSgnYnRuLWFjdGl2ZScpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbGV2ZWxzLWNsb3NlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbExldmVsc01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5hY3Rpb25zLm9uTW9kYWxTdGF0ZUNoYW5nZWQoZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0LW9rJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjb2lsJyk7XG4gICAgICBjb25zdCBkaXNtaXNzZWQgPSB0aGlzLmFjdGl2ZUNvbmNlcHRJZDtcbiAgICAgIHRoaXMuYWN0aXZlQ29uY2VwdElkID0gbnVsbDtcbiAgICAgIHRoaXMuZWxDb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBpZiAoZGlzbWlzc2VkKSB7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vbkNvbmNlcHREaXNtaXNzZWQoZGlzbWlzc2VkKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmNvbmNlcHRRdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IG5leHRJZCA9IHRoaXMuY29uY2VwdFF1ZXVlLnNoaWZ0KCkhO1xuICAgICAgICB0aGlzLnNob3dDb25jZXB0Tm93KG5leHRJZCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmFjdGlvbnMub25Nb2RhbFN0YXRlQ2hhbmdlZChmYWxzZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc3VsdFJlcGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY29ubmVjdCcpO1xuICAgICAgdGhpcy5lbFJlc3VsdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5hY3Rpb25zLm9uTW9kYWxTdGF0ZUNoYW5nZWQoZmFsc2UpO1xuICAgICAgdGhpcy5hY3Rpb25zLm9uUmVzdGFydExldmVsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc3VsdE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Nvbm5lY3QnKTtcbiAgICAgIHRoaXMuZWxSZXN1bHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbk1vZGFsU3RhdGVDaGFuZ2VkKGZhbHNlKTtcbiAgICAgIGNvbnN0IG5leHRJZCA9IE1hdGgubWluKExFVkVMUy5sZW5ndGgsIHRoaXMuc2ltLmxldmVsLmlkICsgMSk7XG4gICAgICB0aGlzLmFjdGlvbnMub25TZWxlY3RMZXZlbChuZXh0SWQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFJhdGlvQnV0dG9ucygpOiB2b2lkIHtcbiAgICB0aGlzLmVsVHhSYXRpb0J1dHRvbnMuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBwcmVzZXQgb2YgUkFUSU9fUFJFU0VUUykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2J0biBidG4tc20nO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gcHJlc2V0LmxhYmVsO1xuICAgICAgYnRuLmRhdGFzZXQubjEgPSBTdHJpbmcocHJlc2V0Lm4xKTtcbiAgICAgIGJ0bi5kYXRhc2V0Lm4yID0gU3RyaW5nKHByZXNldC5uMik7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmICghdGhpcy5zZWxlY3RlZFR4SWQpIHJldHVybjtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjb2lsJyk7XG4gICAgICAgIHRoaXMuc2ltLnNldFRyYW5zZm9ybWVyUmF0aW8odGhpcy5zZWxlY3RlZFR4SWQsIHByZXNldC5uMSwgcHJlc2V0Lm4yKTtcbiAgICAgICAgdGhpcy5yZWZyZXNoVHJhbnNmb3JtZXJEcmF3ZXIoKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5lbFR4UmF0aW9CdXR0b25zLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGhpZGVUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsVGl0bGVTY3JlZW4uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbFRvcEh1ZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsQm90dG9tSHVkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsVGl0bGVTY3JlZW4uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbFRvcEh1ZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsQm90dG9tSHVkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY2xvc2VBbGxEcmF3ZXJzKCk7XG4gIH1cblxuICBwdWJsaWMgY2xvc2VBbGxEcmF3ZXJzKCk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRUeElkID0gbnVsbDtcbiAgICB0aGlzLmVsVHhEcmF3ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbFBoYXNlRHJhd2VyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxVcGdyYWRlc0RyYXdlci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJ0blBoYXNlLmNsYXNzTGlzdC5yZW1vdmUoJ2J0bi1hY3RpdmUnKTtcbiAgICB0aGlzLmJ0blVwZ3JhZGVzLmNsYXNzTGlzdC5yZW1vdmUoJ2J0bi1hY3RpdmUnKTtcbiAgfVxuXG4gIHB1YmxpYyBvbkxldmVsTG9hZGVkKCk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxTa2lwcGVkID0gZmFsc2U7XG4gICAgdGhpcy5jbG9zZUFsbERyYXdlcnMoKTtcbiAgICB0aGlzLmVsUmVzdWx0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbENvbnRyYWN0TnVtLnRleHRDb250ZW50ID0gdGhpcy5zaW0ubGV2ZWwuY29kZTtcbiAgICB0aGlzLmVsQ29udHJhY3ROYW1lLnRleHRDb250ZW50ID0gdGhpcy5zaW0ubGV2ZWwubmFtZTtcbiAgICBpZiAodGhpcy5zaW0ubGV2ZWwudGhyZWVQaGFzZUVuYWJsZWQpIHtcbiAgICAgIHRoaXMuYnRuUGhhc2UuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnRuUGhhc2UuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gIH1cblxuICBwdWJsaWMgb25Ob2RlU2VsZWN0ZWQobm9kZTogR3JpZE5vZGVTdGF0ZSB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAobm9kZSAmJiBub2RlLmtpbmQgPT09ICd0cmFuc2Zvcm1lcicpIHtcbiAgICAgIHRoaXMuY2xvc2VBbGxEcmF3ZXJzKCk7XG4gICAgICB0aGlzLnNlbGVjdGVkVHhJZCA9IG5vZGUuaWQ7XG4gICAgICB0aGlzLmVsVHhEcmF3ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnJlZnJlc2hUcmFuc2Zvcm1lckRyYXdlcigpO1xuICAgIH0gZWxzZSBpZiAoIW5vZGUpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRUeElkID0gbnVsbDtcbiAgICAgIHRoaXMuZWxUeERyYXdlci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcXVldWVDb25jZXB0KGNvbmNlcHRJZDogc3RyaW5nLCBmb3JjZSA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKCFDT05DRVBUU1tjb25jZXB0SWRdKSByZXR1cm47XG4gICAgaWYgKCFmb3JjZSAmJiB0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGNvbmNlcHRJZCkpIHJldHVybjtcbiAgICBpZiAodGhpcy5hY3RpdmVDb25jZXB0SWQgPT09IGNvbmNlcHRJZCB8fCB0aGlzLmNvbmNlcHRRdWV1ZS5pbmNsdWRlcyhjb25jZXB0SWQpKSByZXR1cm47XG4gICAgaWYgKHRoaXMuYWN0aXZlQ29uY2VwdElkKSB7XG4gICAgICB0aGlzLmNvbmNlcHRRdWV1ZS5wdXNoKGNvbmNlcHRJZCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2hvd0NvbmNlcHROb3coY29uY2VwdElkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dDb25jZXB0Tm93KGNvbmNlcHRJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IENPTkNFUFRTW2NvbmNlcHRJZF07XG4gICAgaWYgKCFjKSByZXR1cm47XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0SWQgPSBjb25jZXB0SWQ7XG4gICAgdGhpcy5lbENvbmNlcHRUYWcudGV4dENvbnRlbnQgPSBjLnRhZztcbiAgICB0aGlzLmVsQ29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gYy50aXRsZTtcbiAgICB0aGlzLmVsQ29uY2VwdEJvZHkudGV4dENvbnRlbnQgPSBjLmJvZHk7XG4gICAgdGhpcy5lbENvbmNlcHRBbmFsb2d5LnRleHRDb250ZW50ID0gYy5hbmFsb2d5O1xuICAgIHRoaXMuZWxDb25jZXB0Rm9ybXVsYS50ZXh0Q29udGVudCA9IGMuZm9ybXVsYTtcbiAgICB0aGlzLmVsQ29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuYWN0aW9ucy5vbk1vZGFsU3RhdGVDaGFuZ2VkKHRydWUpO1xuICB9XG5cbiAgcHVibGljIHNob3dDb250cmFjdENvbXBsZXRlKHJld2FyZEVhcm5lZDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jbG9zZUFsbERyYXdlcnMoKTtcbiAgICBjb25zdCBpc0ZpbmFsID0gdGhpcy5zaW0ubGV2ZWwuaWQgPj0gTEVWRUxTLmxlbmd0aDtcbiAgICB0aGlzLmVsUmVzdWx0VGFnLnRleHRDb250ZW50ID0gaXNGaW5hbCA/ICdNQVNURVIgRU5HSU5FRVIgQ0VSVElGSUVEJyA6ICdDT05UUkFDVCBDT01QTEVURSc7XG4gICAgdGhpcy5lbFJlc3VsdFRpdGxlLnRleHRDb250ZW50ID0gaXNGaW5hbFxuICAgICAgPyAnUmVnaW9uYWwgR3JpZCBNYXN0ZXJlZCEnXG4gICAgICA6IGAke3RoaXMuc2ltLmxldmVsLm5hbWV9IFBvd2VyZWQhYDtcbiAgICB0aGlzLmVsUmVzdWx0Qm9keS50ZXh0Q29udGVudCA9IGlzRmluYWxcbiAgICAgID8gJ1lvdSBvcHRpbWl6ZWQgaGlnaC12b2x0YWdlIEFDIHRyYW5zbWlzc2lvbiwgYmFsYW5jZWQgdGhyZWUtcGhhc2Ugc2luZSB3YXZlcywgYW5kIGRlZmVuZGVkIHRoZSBNZXRybyBHcmlkIGFnYWluc3QgaW5kdXN0cmlhbCBzdXJnZXMhJ1xuICAgICAgOiBgQ2xlYW4sIHNhZmUgcG93ZXIgZGVsaXZlcmVkIHdpdGggbWluaW1hbCBJXHUwMEIyUiBoZWF0IGxvc3MuIFlvdSBlYXJuZWQgJCR7cmV3YXJkRWFybmVkfSBpbiByZWdpb25hbCBmdW5kaW5nIGZvciBncmlkIHVwZ3JhZGVzIWA7XG5cbiAgICB0aGlzLmVsUmVzdWx0U3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpY1wiPjxzcGFuIGNsYXNzPVwibWV0cmljLWxhYmVsXCI+RWZmaWNpZW5jeTwvc3Bhbj48c3BhbiBjbGFzcz1cIm1ldHJpYy12YWx1ZSBnb29kXCI+JHt0aGlzLnNpbS5tZXRyaWNzLmVmZmljaWVuY3lQY3R9JTwvc3Bhbj48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWNcIj48c3BhbiBjbGFzcz1cIm1ldHJpYy1sYWJlbFwiPkhlYXQgTG9zczwvc3Bhbj48c3BhbiBjbGFzcz1cIm1ldHJpYy12YWx1ZVwiPiR7dGhpcy5zaW0ubWV0cmljcy50b3RhbEhlYXRMb3NzS3cudG9GaXhlZCgxKX0ga1c8L3NwYW4+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibWV0cmljXCI+PHNwYW4gY2xhc3M9XCJtZXRyaWMtbGFiZWxcIj5SZXdhcmQ8L3NwYW4+PHNwYW4gY2xhc3M9XCJtZXRyaWMtdmFsdWUgd2FyblwiPiskJHtyZXdhcmRFYXJuZWR9PC9zcGFuPjwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5idG5SZXN1bHROZXh0LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzRmluYWwpO1xuICAgIHRoaXMuZWxSZXN1bHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmFjdGlvbnMub25Nb2RhbFN0YXRlQ2hhbmdlZCh0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93VGhlcm1hbFRyaXAobm9kZU5hbWU6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuY2xvc2VBbGxEcmF3ZXJzKCk7XG4gICAgdGhpcy5lbFJlc3VsdFRhZy50ZXh0Q29udGVudCA9ICdUSEVSTUFMIEJSRUFLRVIgVFJJUFBFRCc7XG4gICAgdGhpcy5lbFJlc3VsdFRpdGxlLnRleHRDb250ZW50ID0gYCR7bm9kZU5hbWV9IE92ZXJoZWF0ZWQhYDtcbiAgICB0aGlzLmVsUmVzdWx0Qm9keS50ZXh0Q29udGVudCA9XG4gICAgICAnQW4gaW5kdXN0cmlhbCBzdXJnZSBvciB1bmJhbGFuY2VkIHBoYXNlIGxvYWQgcHVzaGVkIHRoZSB0cmFuc2Zvcm1lciBwYXN0IDEwMCUgaGVhdC4gVHJ5IGJhbGFuY2luZyBQaGFzZXMgQS9CL0MsIHJhaXNpbmcgbGluZSB2b2x0YWdlLCBvciBwdXJjaGFzaW5nIE9pbC9DcnlvIFN1YnN0YXRpb24gdXBncmFkZXMhJztcbiAgICB0aGlzLmVsUmVzdWx0U3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpY1wiPjxzcGFuIGNsYXNzPVwibWV0cmljLWxhYmVsXCI+UGVhayBIZWF0PC9zcGFuPjxzcGFuIGNsYXNzPVwibWV0cmljLXZhbHVlIGJhZFwiPjEwMCU8L3NwYW4+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibWV0cmljXCI+PHNwYW4gY2xhc3M9XCJtZXRyaWMtbGFiZWxcIj5QaGFzZSBCYWxhbmNlPC9zcGFuPjxzcGFuIGNsYXNzPVwibWV0cmljLXZhbHVlXCI+JHt0aGlzLnNpbS5tZXRyaWNzLnBoYXNlQmFsYW5jZVBjdH0lPC9zcGFuPjwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5idG5SZXN1bHROZXh0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxSZXN1bHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmFjdGlvbnMub25Nb2RhbFN0YXRlQ2hhbmdlZCh0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkxldmVsc01vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuY2xvc2VBbGxEcmF3ZXJzKCk7XG4gICAgdGhpcy5lbExldmVsc1RpdGxlLnRleHRDb250ZW50ID0gJ1JlZ2lvbmFsIFBvd2VyIENvbnRyYWN0cyc7XG4gICAgdGhpcy5lbExldmVsc0xpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBsdmwgb2YgTEVWRUxTKSB7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IGx2bC5pZCA8PSB0aGlzLnNhdmUudW5sb2NrZWRMZXZlbDtcbiAgICAgIGNvbnN0IGRvbmUgPSB0aGlzLnNhdmUuY29tcGxldGVkTGV2ZWxzLmluY2x1ZGVzKGx2bC5pZCk7XG4gICAgICBjb25zdCBiZXN0ID0gdGhpcy5zYXZlLmJlc3RFZmZpY2llbmN5W2x2bC5pZF07XG5cbiAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGl0ZW0uY2xhc3NOYW1lID0gYGxldmVsLWl0ZW0ke3VubG9ja2VkID8gJycgOiAnIGxvY2tlZCd9YDtcbiAgICAgIGl0ZW0uaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTFweDsgY29sb3I6dmFyKC0tYW1iZXIpOyBmb250LXdlaWdodDo3MDA7XCI+JHtsdmwuY29kZX0ke2RvbmUgPyAnIFx1MDBCNyBDT01QTEVURUQnIDogJyd9PC9kaXY+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxNXB4OyBmb250LXdlaWdodDo3MDA7XCI+JHtsdmwubmFtZX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEycHg7IGNvbG9yOnZhcigtLXRleHQtbXV0ZWQpO1wiPiR7bHZsLnN1YnRpdGxlfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBzdHlsZT1cInRleHQtYWxpZ246cmlnaHQ7IGZvbnQtZmFtaWx5OnZhcigtLWZvbnQtbW9ubyk7IGZvbnQtc2l6ZToxMnB4OyBjb2xvcjoke2RvbmUgPyAndmFyKC0tc3VjY2VzcyknIDogJ3ZhcigtLWN5YW4pJ307XCI+XG4gICAgICAgICAgJHt1bmxvY2tlZCA/IChiZXN0ID8gYEJlc3QgJHtiZXN0fSVgIDogJ1BMQVknKSA6ICdMT0NLRUQnfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICBpZiAodW5sb2NrZWQpIHtcbiAgICAgICAgaXRlbS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Nvbm5lY3QnKTtcbiAgICAgICAgICB0aGlzLmVsTGV2ZWxzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uTW9kYWxTdGF0ZUNoYW5nZWQoZmFsc2UpO1xuICAgICAgICAgIHRoaXMuYWN0aW9ucy5vblNlbGVjdExldmVsKGx2bC5pZCk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgdGhpcy5lbExldmVsc0xpc3QuYXBwZW5kQ2hpbGQoaXRlbSk7XG4gICAgfVxuICAgIHRoaXMuZWxMZXZlbHNNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmFjdGlvbnMub25Nb2RhbFN0YXRlQ2hhbmdlZCh0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkZpZWxkR3VpZGVNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmNsb3NlQWxsRHJhd2VycygpO1xuICAgIHRoaXMuZWxMZXZlbHNUaXRsZS50ZXh0Q29udGVudCA9ICdFbGVjdHJpY2FsIEVuZ2luZWVyaW5nIEZpZWxkIEd1aWRlJztcbiAgICB0aGlzLmVsTGV2ZWxzTGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGlkIG9mIENPTkNFUFRfT1JERVIpIHtcbiAgICAgIGNvbnN0IGMgPSBDT05DRVBUU1tpZF07XG4gICAgICBjb25zdCBpdGVtID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBpdGVtLmNsYXNzTmFtZSA9ICdsZXZlbC1pdGVtJztcbiAgICAgIGl0ZW0uaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTFweDsgY29sb3I6dmFyKC0tYW1iZXIpOyBmb250LXdlaWdodDo3MDA7XCI+JHtjLnRhZ308L2Rpdj5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjE0cHg7IGZvbnQtd2VpZ2h0OjcwMDtcIj4ke2MudGl0bGV9PC9kaXY+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4OyBjb2xvcjp2YXIoLS1jeWFuKTsgZm9udC1mYW1pbHk6dmFyKC0tZm9udC1tb25vKTtcIj4ke2MuZm9ybXVsYX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTJweDsgY29sb3I6dmFyKC0tdGV4dC1tdXRlZCk7XCI+UkVBRDwvZGl2PlxuICAgICAgYDtcbiAgICAgIGl0ZW0uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY29pbCcpO1xuICAgICAgICB0aGlzLmVsTGV2ZWxzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuc2hvd0NvbmNlcHROb3coaWQpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmVsTGV2ZWxzTGlzdC5hcHBlbmRDaGlsZChpdGVtKTtcbiAgICB9XG4gICAgdGhpcy5lbExldmVsc01vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuYWN0aW9ucy5vbk1vZGFsU3RhdGVDaGFuZ2VkKHRydWUpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBtID0gdGhpcy5zaW0ubWV0cmljcztcbiAgICBjb25zdCBsdmwgPSB0aGlzLnNpbS5sZXZlbDtcblxuICAgIHRoaXMuZWxFZmZpY2llbmN5LnRleHRDb250ZW50ID0gYCR7bS5lZmZpY2llbmN5UGN0fSVgO1xuICAgIHRoaXMuZWxFZmZpY2llbmN5LmNsYXNzTmFtZSA9IGBtZXRyaWMtdmFsdWUgJHtcbiAgICAgIG0uZWZmaWNpZW5jeVBjdCA+PSBsdmwudGFyZ2V0RWZmaWNpZW5jeVxuICAgICAgICA/ICdnb29kJ1xuICAgICAgICA6IG0uZWZmaWNpZW5jeVBjdCA+PSA2NVxuICAgICAgICAgID8gJ3dhcm4nXG4gICAgICAgICAgOiBtLnRvdGFsRGVsaXZlcmVkS3cgPiAwXG4gICAgICAgICAgICA/ICdiYWQnXG4gICAgICAgICAgICA6ICcnXG4gICAgfWA7XG5cbiAgICB0aGlzLmVsTG9zcy50ZXh0Q29udGVudCA9IGAke20udG90YWxIZWF0TG9zc0t3LnRvRml4ZWQoMSl9IGtXYDtcbiAgICB0aGlzLmVsTG9zcy5jbGFzc05hbWUgPSBgbWV0cmljLXZhbHVlICR7bS50b3RhbEhlYXRMb3NzS3cgPiA2ID8gJ2JhZCcgOiBtLnRvdGFsSGVhdExvc3NLdyA+IDIgPyAnd2FybicgOiAnZ29vZCd9YDtcbiAgICB0aGlzLmVsRnVuZGluZy50ZXh0Q29udGVudCA9IGAkJHt0aGlzLnNhdmUuZnVuZGluZ31gO1xuXG4gICAgY29uc3QgcGN0SG9sZCA9IE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgobS5ob2xkUHJvZ3Jlc3NTZWMgLyBNYXRoLm1heCgxLCBsdmwuaG9sZFNlY29uZHMpKSAqIDEwMCkpO1xuICAgIHRoaXMuZWxTdGFiaWxpdHlGaWxsLnN0eWxlLndpZHRoID0gYCR7cGN0SG9sZH0lYDtcblxuICAgIGNvbnN0IGdvYWxQYXJ0cyA9IFtgRWZmIFx1MjI2NSR7bHZsLnRhcmdldEVmZmljaWVuY3l9JWBdO1xuICAgIGlmIChsdmwudGhyZWVQaGFzZUVuYWJsZWQpIHtcbiAgICAgIGdvYWxQYXJ0cy5wdXNoKGAzXHUwM0E2ICR7bS5waGFzZUJhbGFuY2VQY3R9LyR7bHZsLnRhcmdldFBoYXNlQmFsYW5jZX0lYCk7XG4gICAgfVxuICAgIHRoaXMuZWxHb2FsTGFiZWwudGV4dENvbnRlbnQgPSBwY3RIb2xkID4gMCA/IGBMb2NraW5nIEdyaWQuLi4gJHtwY3RIb2xkfSVgIDogZ29hbFBhcnRzLmpvaW4oJyBcdTAwQjcgJyk7XG5cbiAgICAvLyBTdXJnZSBhbGVydCBiYW5uZXJcbiAgICBpZiAobS5hbnlTdXJnZUFjdGl2ZSkge1xuICAgICAgdGhpcy5lbFN1cmdlQmFubmVyLnRleHRDb250ZW50ID0gJ0lORFVTVFJJQUwgU1VSR0UgQUNUSVZFIFx1MjAxNCBXQVRDSCBUUkFOU0ZPUk1FUiBIRUFUISc7XG4gICAgICB0aGlzLmVsU3VyZ2VCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIGlmIChtLmFueVN1cmdlV2FybmluZykge1xuICAgICAgdGhpcy5lbFN1cmdlQmFubmVyLnRleHRDb250ZW50ID0gYFNVUkdFIFNQSUtFIElOQ09NSU5HIElOICR7bS5zdXJnZUNvdW50ZG93blNlYy50b0ZpeGVkKDEpfXNgO1xuICAgICAgdGhpcy5lbFN1cmdlQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsU3VyZ2VCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gVHV0b3JpYWwgYmFyXG4gICAgaWYgKGx2bC5pc1R1dG9yaWFsICYmICF0aGlzLnR1dG9yaWFsU2tpcHBlZCAmJiBtLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgY29uc3QgdCA9IFRVVE9SSUFMX1NURVBTW20udHV0b3JpYWxTdGVwXTtcbiAgICAgIHRoaXMuZWxUdXRUYWcudGV4dENvbnRlbnQgPSB0LnRhZztcbiAgICAgIHRoaXMuZWxUdXRUZXh0LnRleHRDb250ZW50ID0gdC50ZXh0O1xuICAgICAgdGhpcy5lbFR1dEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbFR1dEJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBLZWVwIG9wZW4gZHJhd2VycyBzeW5jZWQgbGl2ZVxuICAgIGlmICh0aGlzLnNlbGVjdGVkVHhJZCAmJiAhdGhpcy5lbFR4RHJhd2VyLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgIHRoaXMucmVmcmVzaFRyYW5zZm9ybWVyRHJhd2VyKCk7XG4gICAgfVxuICAgIGlmICghdGhpcy5lbFBoYXNlRHJhd2VyLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgIHRoaXMuZWxQaGFzZUJhbC50ZXh0Q29udGVudCA9IGAke20ucGhhc2VCYWxhbmNlUGN0fSVgO1xuICAgICAgdGhpcy5lbFBoYXNlQmFsLmNsYXNzTmFtZSA9IGBtZXRyaWMtdmFsdWUgJHttLnBoYXNlQmFsYW5jZVBjdCA+PSBsdmwudGFyZ2V0UGhhc2VCYWxhbmNlID8gJ2dvb2QnIDogJ3dhcm4nfWA7XG4gICAgICB0aGlzLmVsUGhhc2VOZXV0cmFsLnRleHRDb250ZW50ID0gYCR7bS5uZXV0cmFsQ3VycmVudEEudG9GaXhlZCgxKX0gQWA7XG4gICAgICB0aGlzLmVsUGhhc2VOZXV0cmFsLmNsYXNzTmFtZSA9IGBtZXRyaWMtdmFsdWUgJHttLm5ldXRyYWxDdXJyZW50QSA8IDI1ID8gJ2dvb2QnIDogJ2JhZCd9YDtcbiAgICAgIHRoaXMuZWxQaGFzZUxvYWRzTGlzdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxEaXZFbGVtZW50PignLnBoYXNlLXJvdycpLmZvckVhY2goKHJvdykgPT4ge1xuICAgICAgICBjb25zdCBuaWQgPSByb3cuZGF0YXNldC5ub2RlSWQ7XG4gICAgICAgIGNvbnN0IG5vZGUgPSBuaWQgPyB0aGlzLnNpbS5ub2Rlcy5nZXQobmlkKSA6IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKCFub2RlKSByZXR1cm47XG4gICAgICAgIGNvbnN0IGN1clBoID0gbm9kZS5waGFzZSA/PyAnQSc7XG4gICAgICAgIHJvdy5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignYnV0dG9uJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgICAgY29uc3QgcGggPSBidG4uZGF0YXNldC5waCBhcyBQaGFzZUlkO1xuICAgICAgICAgIGJ0bi5jbGFzc05hbWUgPSBgcGhhc2UtcGlsbCAke2N1clBoID09PSBwaCA/IGBhY3RpdmUtJHtwaH1gIDogJyd9YDtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hUcmFuc2Zvcm1lckRyYXdlcigpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2VsZWN0ZWRUeElkKSByZXR1cm47XG4gICAgY29uc3Qgbm9kZSA9IHRoaXMuc2ltLm5vZGVzLmdldCh0aGlzLnNlbGVjdGVkVHhJZCk7XG4gICAgaWYgKCFub2RlKSByZXR1cm47XG5cbiAgICBjb25zdCBuMSA9IG5vZGUucHJpbWFyeVR1cm5zID8/IDE7XG4gICAgY29uc3QgbjIgPSBub2RlLnNlY29uZGFyeVR1cm5zID8/IDE7XG4gICAgY29uc3QgdHhUaWVyID0gVFJBTlNGT1JNRVJfVElFUlNbdGhpcy5zYXZlLnVwZ3JhZGVzLnRyYW5zZm9ybWVyVGllcl0gPz8gVFJBTlNGT1JNRVJfVElFUlNbMF07XG4gICAgY29uc3QgY2FwID0gTWF0aC5yb3VuZCgobm9kZS5yYXRlZEt3ID8/IDUwKSAqIHR4VGllci5tdWx0KTtcblxuICAgIHRoaXMuZWxUeE5hbWUudGV4dENvbnRlbnQgPSBub2RlLmxhYmVsO1xuICAgIHRoaXMuZWxUeFZpbi50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQobm9kZS52b2x0YWdlSW4pfSBWYDtcbiAgICB0aGlzLmVsVHhWb3V0LnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChub2RlLnZvbHRhZ2VPdXQpfSBWYDtcbiAgICB0aGlzLmVsVHhOMS50ZXh0Q29udGVudCA9IGAke24xICogMTB9IGNvaWxzYDtcbiAgICB0aGlzLmVsVHhOMi50ZXh0Q29udGVudCA9IGAke24yICogMTB9IGNvaWxzYDtcbiAgICB0aGlzLmVsVHhSYXRpb0JhZGdlLnRleHRDb250ZW50ID0gYCR7bjF9IDogJHtuMn1gO1xuICAgIHRoaXMuZWxUeEN1cnJlbnQudGV4dENvbnRlbnQgPSBgJHtub2RlLmN1cnJlbnRBLnRvRml4ZWQoMSl9IEFgO1xuICAgIHRoaXMuZWxUeExvYWQudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKG5vZGUuZGVsaXZlcmVkS3cpfSAvICR7Y2FwfSBrV2A7XG4gICAgdGhpcy5lbFR4VGVtcC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQobm9kZS50ZW1wZXJhdHVyZSl9JWA7XG4gICAgdGhpcy5lbFR4VGVtcC5jbGFzc05hbWUgPSBgbWV0cmljLXZhbHVlICR7bm9kZS50ZW1wZXJhdHVyZSA+PSA2NSA/ICdiYWQnIDogbm9kZS50ZW1wZXJhdHVyZSA+PSAzNSA/ICd3YXJuJyA6ICdnb29kJ31gO1xuXG4gICAgaWYgKG5vZGUuc3RhdHVzID09PSAnZGNfYmxvY2tlZCcpIHtcbiAgICAgIHRoaXMuZWxUeEZvcm11bGEuaW5uZXJIVE1MID1cbiAgICAgICAgJzxzdHJvbmcgc3R5bGU9XCJjb2xvcjojZjg3MTcxO1wiPkRDIEJsb2NrZWQhPC9zdHJvbmc+IFRyYW5zZm9ybWVycyBuZWVkIEFsdGVybmF0aW5nIEN1cnJlbnQgKEFDKSB0byBjcmVhdGUgYSBjaGFuZ2luZyBtYWduZXRpYyBmaWVsZC4gQ29ubmVjdCBhbiBBQyBQbGFudCBpbnN0ZWFkISc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxUeEZvcm11bGEuaW5uZXJIVE1MID0gYFZfb3V0ID0gJHtNYXRoLnJvdW5kKG5vZGUudm9sdGFnZUluKX1WIFx1MDBENyAoJHtuMn0vJHtuMX0pID0gPHN0cm9uZz4ke01hdGgucm91bmQobm9kZS52b2x0YWdlT3V0KX1WPC9zdHJvbmc+PGJyPkhpZ2hlciBsaW5lIHZvbHRhZ2UgY3V0cyBjdXJyZW50IChJID0gUC9WKSBhbmQgc2xhc2hlcyBJXHUwMEIyUiBoZWF0IWA7XG4gICAgfVxuXG4gICAgY29uc3QgYnRucyA9IHRoaXMuZWxUeFJhdGlvQnV0dG9ucy5xdWVyeVNlbGVjdG9yQWxsKCdidXR0b24nKTtcbiAgICBidG5zLmZvckVhY2goKGIpID0+IHtcbiAgICAgIGNvbnN0IGFjdGl2ZSA9IE51bWJlcihiLmRhdGFzZXQubjEpID09PSBuMSAmJiBOdW1iZXIoYi5kYXRhc2V0Lm4yKSA9PT0gbjI7XG4gICAgICBiLmNsYXNzTGlzdC50b2dnbGUoJ2J0bi1hY3RpdmUnLCBhY3RpdmUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoUGhhc2VEcmF3ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5lbFBoYXNlTG9hZHNMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3Qgbm9kZSBvZiB0aGlzLnNpbS5ub2Rlcy52YWx1ZXMoKSkge1xuICAgICAgaWYgKCF0aGlzLnNpbS5pc0xvYWQobm9kZS5raW5kKSkgY29udGludWU7XG4gICAgICBjb25zdCByb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHJvdy5jbGFzc05hbWUgPSAncGhhc2Utcm93JztcbiAgICAgIHJvdy5kYXRhc2V0Lm5vZGVJZCA9IG5vZGUuaWQ7XG4gICAgICBjb25zdCBjdXJQaCA9IG5vZGUucGhhc2UgPz8gJ0EnO1xuICAgICAgcm93LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGhhc2Utcm93LW5hbWVcIj4ke25vZGUubGFiZWx9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBoYXNlLXJvdy1rd1wiPiR7TWF0aC5yb3VuZChub2RlLmRlbWFuZE5vd0t3KX0ga1c8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwaGFzZS1waWxsc1wiPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwaGFzZS1waWxsICR7Y3VyUGggPT09ICdBJyA/ICdhY3RpdmUtQScgOiAnJ31cIiBkYXRhLXBoPVwiQVwiPkE8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicGhhc2UtcGlsbCAke2N1clBoID09PSAnQicgPyAnYWN0aXZlLUInIDogJyd9XCIgZGF0YS1waD1cIkJcIj5CPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBoYXNlLXBpbGwgJHtjdXJQaCA9PT0gJ0MnID8gJ2FjdGl2ZS1DJyA6ICcnfVwiIGRhdGEtcGg9XCJDXCI+QzwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICByb3cucXVlcnlTZWxlY3RvckFsbCgnYnV0dG9uJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBjb25zdCBwaCA9IGJ0bi5kYXRhc2V0LnBoIGFzIFBoYXNlSWQ7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdwaGFzZScpO1xuICAgICAgICAgIHRoaXMuc2ltLnNldExvYWRQaGFzZShub2RlLmlkLCBwaCk7XG4gICAgICAgICAgdGhpcy5yZWZyZXNoUGhhc2VEcmF3ZXIoKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZWxQaGFzZUxvYWRzTGlzdC5hcHBlbmRDaGlsZChyb3cpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaFVwZ3JhZGVzRHJhd2VyKCk6IHZvaWQge1xuICAgIHRoaXMuZWxVcGdyYWRlc0xpc3QuaW5uZXJIVE1MID0gJyc7XG5cbiAgICAvLyBDYWJsZSB1cGdyYWRlc1xuICAgIGZvciAoY29uc3QgdGllciBvZiBDQUJMRV9USUVSUy5zbGljZSgxKSkge1xuICAgICAgY29uc3Qgb3duZWQgPSB0aGlzLnNhdmUudXBncmFkZXMuY2FibGVUaWVyID49IHRpZXIudGllcjtcbiAgICAgIGNvbnN0IGNhbkJ1eSA9ICFvd25lZCAmJiB0aGlzLnNhdmUudXBncmFkZXMuY2FibGVUaWVyID09PSB0aWVyLnRpZXIgLSAxICYmIHRoaXMuc2F2ZS5mdW5kaW5nID49IHRpZXIuY29zdDtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ3VwZ3JhZGUtY2FyZCc7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtdG9wXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJ1cGdyYWRlLW5hbWVcIj4ke3RpZXIubmFtZX08L3NwYW4+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc20gJHtvd25lZCA/ICdidG4tYWN0aXZlJyA6IGNhbkJ1eSA/ICdidG4tcHJpbWFyeScgOiAnJ31cIiAke293bmVkIHx8ICFjYW5CdXkgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgJHtvd25lZCA/ICdJTlNUQUxMRUQnIDogYCQke3RpZXIuY29zdH1gfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtZGVzY1wiPiR7dGllci5kZXNjfTwvZGl2PlxuICAgICAgYDtcbiAgICAgIGlmIChjYW5CdXkpIHtcbiAgICAgICAgY2FyZC5xdWVyeVNlbGVjdG9yKCdidXR0b24nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd1cGdyYWRlJyk7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uQnV5Q2FibGVVcGdyYWRlKHRpZXIudGllcik7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgdGhpcy5lbFVwZ3JhZGVzTGlzdC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG5cbiAgICAvLyBUcmFuc2Zvcm1lciB1cGdyYWRlc1xuICAgIGZvciAoY29uc3QgdGllciBvZiBUUkFOU0ZPUk1FUl9USUVSUy5zbGljZSgxKSkge1xuICAgICAgY29uc3Qgb3duZWQgPSB0aGlzLnNhdmUudXBncmFkZXMudHJhbnNmb3JtZXJUaWVyID49IHRpZXIudGllcjtcbiAgICAgIGNvbnN0IGNhbkJ1eSA9ICFvd25lZCAmJiB0aGlzLnNhdmUudXBncmFkZXMudHJhbnNmb3JtZXJUaWVyID09PSB0aWVyLnRpZXIgLSAxICYmIHRoaXMuc2F2ZS5mdW5kaW5nID49IHRpZXIuY29zdDtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ3VwZ3JhZGUtY2FyZCc7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtdG9wXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJ1cGdyYWRlLW5hbWVcIj4ke3RpZXIubmFtZX08L3NwYW4+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc20gJHtvd25lZCA/ICdidG4tYWN0aXZlJyA6IGNhbkJ1eSA/ICdidG4tcHJpbWFyeScgOiAnJ31cIiAke293bmVkIHx8ICFjYW5CdXkgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgJHtvd25lZCA/ICdJTlNUQUxMRUQnIDogYCQke3RpZXIuY29zdH1gfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtZGVzY1wiPiR7dGllci5kZXNjfTwvZGl2PlxuICAgICAgYDtcbiAgICAgIGlmIChjYW5CdXkpIHtcbiAgICAgICAgY2FyZC5xdWVyeVNlbGVjdG9yKCdidXR0b24nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd1cGdyYWRlJyk7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uQnV5VHJhbnNmb3JtZXJVcGdyYWRlKHRpZXIudGllcik7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgdGhpcy5lbFVwZ3JhZGVzTGlzdC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hNdXRlTGFiZWwoKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gdGhpcy5hdWRpby5pc011dGVkKCkgPyAnU291bmQ6IE9GRicgOiAnU291bmQ6IE9OJztcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRTY29wZUxvb3AoKTogdm9pZCB7XG4gICAgY29uc3QgZHJhdyA9ICgpID0+IHtcbiAgICAgIHRoaXMuc2NvcGVSYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZShkcmF3KTtcbiAgICAgIGlmICh0aGlzLmVsUGhhc2VEcmF3ZXIuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkgcmV0dXJuO1xuICAgICAgdGhpcy5zY29wZVRpbWUgKz0gMC4wNTU7XG4gICAgICB0aGlzLnJlbmRlclRocmVlUGhhc2VTY29wZSgpO1xuICAgIH07XG4gICAgdGhpcy5zY29wZVJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGRyYXcpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaHJlZVBoYXNlU2NvcGUoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5lbFNjb3BlQ2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcbiAgICBjb25zdCB3ID0gdGhpcy5lbFNjb3BlQ2FudmFzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmVsU2NvcGVDYW52YXMuaGVpZ2h0O1xuICAgIGNvbnN0IGN5ID0gaCAqIDAuNTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA2MGIxYyc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gR3JpZCBsaW5lc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4xNiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIGN5KTtcbiAgICBjdHgubGluZVRvKHcsIGN5KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjb25zdCBwS3cgPSB0aGlzLnNpbS5tZXRyaWNzLnBoYXNlS3c7XG4gICAgY29uc3QgbWF4S3cgPSBNYXRoLm1heCgzMCwgcEt3LkEsIHBLdy5CLCBwS3cuQyk7XG4gICAgY29uc3QgYW1wU2NhbGUgPSAoaCAqIDAuMzYpIC8gbWF4S3c7XG5cbiAgICBjb25zdCB3YXZlczogQXJyYXk8eyBrdzogbnVtYmVyOyBvZmZzZXQ6IG51bWJlcjsgY29sb3I6IHN0cmluZyB9PiA9IFtcbiAgICAgIHsga3c6IHBLdy5BLCBvZmZzZXQ6IDAsIGNvbG9yOiAnI2ZiYmYyNCcgfSxcbiAgICAgIHsga3c6IHBLdy5CLCBvZmZzZXQ6ICgyICogTWF0aC5QSSkgLyAzLCBjb2xvcjogJyMyMmQzZWUnIH0sXG4gICAgICB7IGt3OiBwS3cuQywgb2Zmc2V0OiAoNCAqIE1hdGguUEkpIC8gMywgY29sb3I6ICcjZTg3OWY5JyB9LFxuICAgIF07XG5cbiAgICBmb3IgKGNvbnN0IHd2IG9mIHdhdmVzKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSB3di5jb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgeCA9IDA7IHggPD0gdzsgeCArPSA0KSB7XG4gICAgICAgIGNvbnN0IHRoZXRhID0gKHggLyB3KSAqIE1hdGguUEkgKiA0IC0gdGhpcy5zY29wZVRpbWUgKyB3di5vZmZzZXQ7XG4gICAgICAgIGNvbnN0IHkgPSBjeSAtIE1hdGguc2luKHRoZXRhKSAqICh3di5rdyAqIGFtcFNjYWxlKTtcbiAgICAgICAgaWYgKHggPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBOZXV0cmFsIHJldHVybiBjdXJyZW50IHdhdmUgKHZlY3RvciBzdW0gb2YgQSArIEIgKyBDKVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gdGhpcy5zaW0ubWV0cmljcy5uZXV0cmFsQ3VycmVudEEgPCAyNSA/ICcjOTRhM2I4JyA6ICcjZWY0NDQ0JztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguc2V0TGluZURhc2goWzUsIDRdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPD0gdzsgeCArPSA0KSB7XG4gICAgICBjb25zdCB0ID0gKHggLyB3KSAqIE1hdGguUEkgKiA0IC0gdGhpcy5zY29wZVRpbWU7XG4gICAgICBjb25zdCBzdW0gPVxuICAgICAgICBNYXRoLnNpbih0KSAqIHBLdy5BICtcbiAgICAgICAgTWF0aC5zaW4odCArICgyICogTWF0aC5QSSkgLyAzKSAqIHBLdy5CICtcbiAgICAgICAgTWF0aC5zaW4odCArICg0ICogTWF0aC5QSSkgLyAzKSAqIHBLdy5DO1xuICAgICAgY29uc3QgeSA9IGN5IC0gc3VtICogYW1wU2NhbGUgKiAwLjc7XG4gICAgICBpZiAoeCA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLnNjb3BlUmFmSWQpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMsWUFBWSxTQUFTLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDdEQsWUFBSSxPQUFPLE9BQU8sWUFBWTtBQUM1QixnQkFBTSxJQUFJLFVBQVUsaUNBQWlDO0FBQUEsUUFDdkQ7QUFFQSxZQUFJLFdBQVcsSUFBSSxHQUFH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QyxXQUFXO0FBQzNDLG9CQUFVLFVBQVUsS0FBSztBQUFBLFFBQzNCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsV0FBVyxTQUFpQjtBQUMxQixtQkFBVyxPQUFPO0FBQUEsTUFDcEI7QUFBQSxNQUNBLGFBQWEsUUFBZ0IsTUFBYztBQUN6QyxjQUFNLE1BQU0sSUFBSSxZQUFZLFFBQVEsSUFBSTtBQUN4QyxZQUFJLFVBQVU7QUFDZCx1QkFBZTtBQUNmLGVBQU8sUUFBUTtBQUFBLE1BQ2pCO0FBQUEsTUFDQSxvQkFBb0IsUUFBZ0IsY0FBc0IsZ0JBQXdCO0FBQ2hGLFlBQUksb0JBQW9CLFFBQVEsY0FBYyxjQUFjO0FBQzVELFlBQUksVUFBVTtBQUNkLHVCQUFlO0FBQUEsTUFDakI7QUFBQSxNQUNBLGFBQWEsUUFBZ0IsT0FBZ0I7QUFDM0MsWUFBSSxhQUFhLFFBQVEsS0FBSztBQUM5QixZQUFJLFVBQVU7QUFDZCx1QkFBZTtBQUFBLE1BQ2pCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIl0KfQo=
