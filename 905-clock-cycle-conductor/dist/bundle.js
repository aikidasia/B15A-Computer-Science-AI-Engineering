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

  // ../tmp/pf-build-phaser-shim-wbrqS7/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-wbrqS7/phaser-global-shim.cjs"(exports, module) {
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
  var SoundController = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "ccc_audio_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/bgm_clockwork.mp3",
        tick: "assets/audio/sfx_tick.wav",
        route: "assets/audio/sfx_route.wav",
        complete: "assets/audio/sfx_complete.wav",
        stall: "assets/audio/sfx_stall_glitch.wav",
        overclock: "assets/audio/sfx_overclock.wav",
        branch: "assets/audio/sfx_branch_hit.wav",
        click: "assets/audio/sfx_ui_click.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.3, fadeMs: 600 });
      }
    }
    play(name, rate = 1) {
      this.manager.unlock();
      this.manager.playSfx(name, { rate, jitter: name === "tick" ? 0.02 : 0.04 });
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };
  var sound = new SoundController();

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/curriculum.ts
  var CONCEPTS = {
    intro_fetch: {
      id: "intro_fetch",
      tag: "STEP 1 \u2022 FETCH",
      title: "Program Counter (PC) & RAM",
      body: "Think of the Program Counter (PC) like a bookmark in a recipe book\u2014it holds the exact address of the next instruction. To FETCH an instruction, route the address packet from PC to RAM (memory) along the glowing Address Bus!",
      realWorld: 'Real-World Link: Every time you score a point in a video game, the CPU starts by fetching the "add score" instruction from RAM.'
    },
    intro_decode: {
      id: "intro_decode",
      tag: "STEP 2 \u2022 DECODE",
      title: "Control Unit (CU) & Opcode",
      body: "RAM hands back a coded instruction (an Opcode like ADD or LOAD). Route it to the Control Unit (CU)\u2014the brainy traffic director of the CPU that decodes what the instruction means and signals which parts to activate.",
      realWorld: "Real-World Link: Decoding an opcode takes less than a billionth of a second on a modern phone or laptop processor."
    },
    intro_execute: {
      id: "intro_execute",
      tag: "STEP 3 \u2022 EXECUTE",
      title: "Registers & The ALU",
      body: "Registers (R0, R1, R2) are ultra-fast mini-lockers right inside the CPU. The ALU (Arithmetic Logic Unit) is the lightning-fast calculator. Route data from Registers to the ALU to compute the answer, then write the result back!",
      realWorld: "Real-World Link: Adding coins, calculating physics jumps, and blending pixel colors all happen inside the ALU."
    },
    intro_clock: {
      id: "intro_clock",
      tag: "LIVE CLOCK TICK!",
      title: "Clock Rhythm, Stalls & Overclock",
      body: "Great job completing your first full Fetch \u2192 Decode \u2192 Execute cycle! Now the live Clock Metronome starts ticking. Route each packet before the ring closes: wrong routes or missed ticks cause an amber Clock Stall, while 4 clean ticks in a row trigger OVERCLOCK BOOST!",
      realWorld: "Real-World Link: A 3.0 GHz CPU ticks 3 billion times every second to keep every component moving in sync."
    },
    intro_pipelining: {
      id: "intro_pipelining",
      tag: "STAGE 2 \u2022 PIPELINING",
      title: "Assembly-Line Pipelining",
      body: "Why wait for one instruction to finish before starting the next? Pipelining runs Fetch, Decode, and Execute at the same time\u2014like a car wash where one car is rinsed while the next is soaped! Watch the pipeline tracker at the bottom.",
      realWorld: "Real-World Link: Rendering a smooth 60 FPS game frame requires pipelining millions of pixel calculations in parallel."
    },
    intro_hazard: {
      id: "intro_hazard",
      tag: "WARNING \u2022 DATA HAZARD",
      title: "Data Hazard & Forwarding Bypass",
      body: "Watch out! The next instruction needs R0, but the previous instruction JUST finished computing R0 in the ALU and hasn't saved it to Registers yet! Tap the golden FORWARDING BYPASS (FWD) to send the ALU answer straight back into the ALU without stalling!",
      realWorld: 'Real-World Link: Real CPUs use "operand forwarding" wires to prevent slowdowns during back-to-back math steps.'
    },
    intro_branch: {
      id: "intro_branch",
      tag: "STAGE 3 \u2022 BRANCH PREDICTION",
      title: "Branch Predictor (3\xD7 Throughput!)",
      body: `Conditional jumps (like "if loop isn't done, jump back") can freeze a pipeline while waiting to see which way to go. The Branch Predictor guesses TAKEN or NOT TAKEN using recent history so the CPU keeps flying at 3\xD7 speed!`,
      realWorld: "Real-World Link: Modern CPUs predict branches with over 95% accuracy while tracking player input, AI paths, and loops."
    }
  };
  var GLOSSARY = [
    {
      term: "CPU (Central Processing Unit)",
      definition: "The main processor chip inside a computer, phone, or console that runs programs by repeating Fetch, Decode, and Execute millions or billions of times per second."
    },
    {
      term: "Clock Cycle & Hertz (GHz)",
      definition: "A steady electronic heartbeat that keeps all parts of the CPU in step. 1 GHz means 1 billion clock ticks every single second!"
    },
    {
      term: "Bus",
      definition: "A highway of microscopic copper/silicon wires that carries electrical data packets (0s and 1s) between CPU components."
    },
    {
      term: "Program Counter (PC)",
      definition: "A special counter that holds the memory address of the next instruction to fetch from RAM\u2014like a bookmark in a recipe."
    },
    {
      term: "RAM (Random Access Memory)",
      definition: "The computer's fast workspace memory where running programs and instructions wait to be fetched by the CPU."
    },
    {
      term: "Control Unit (CU) & Opcode",
      definition: "The Control Unit reads an instruction's Opcode (operation code like ADD, LOAD, or BNE) and sends control signals to tell the CPU what to do."
    },
    {
      term: "Registers (R0, R1, R2)",
      definition: "Tiny, super-fast storage slots built directly inside the CPU to hold numbers currently being worked on."
    },
    {
      term: "ALU (Arithmetic Logic Unit)",
      definition: "The CPU's calculator! It performs math (ADD, SUB, MUL) and logic comparisons (greater than, equal to)."
    },
    {
      term: "Clock Stall",
      definition: "A wasted clock tick where the CPU has to pause because data wasn't ready or took the wrong route, lowering throughput."
    },
    {
      term: "Pipelining",
      definition: "Running multiple instructions at once in an assembly line\u2014fetching one, decoding another, and executing a third simultaneously."
    },
    {
      term: "Data Hazard & Forwarding",
      definition: "A Data Hazard happens when an instruction needs a result that hasn't been saved to Registers yet. Forwarding sends the result directly from the ALU output back to the ALU input!"
    },
    {
      term: "Branch Prediction",
      definition: "Guessing whether an IF/LOOP branch will jump (TAKEN) or continue straight (NOT TAKEN) so the pipeline stays full at triple speed."
    }
  ];
  var STAGES = [
    // =========================================================================
    // STAGE 1: SINGLE-CYCLE BASICS (Includes Interactive Tutorial)
    // =========================================================================
    {
      stageNumber: 1,
      name: "Single-Cycle Basics",
      shortName: "Single-Cycle",
      realWorldContext: "Calculating a Game Score",
      realWorldSummary: "You just ran a complete score-calculation program! Every coin pickup or high-score update in a real game uses this exact Fetch \u2192 Decode \u2192 Execute loop.",
      baseTickSeconds: 4,
      baseGhz: 1,
      introConceptId: "intro_fetch",
      initialRegisters: { R0: 10, R1: 5, R2: 2 },
      initialPc: "0x00",
      steps: [
        // --- Tutorial Instruction 1: ADD R0, R1 (10 + 5 = 15) ---
        {
          id: "s1_t1",
          phase: "FETCH",
          instructionLabel: "ADD R0, R1",
          source: "PC",
          target: "RAM",
          busId: "PC_RAM",
          packetLabel: "ADDR 0x00",
          prompt: "TUTORIAL 1/4: Tap RAM (or the amber bus switch) to send address 0x00 from PC \u2192 RAM!",
          isTutorialStep: true,
          pipeline: { ifSlot: "FETCH 0x00", idSlot: "\u2014", exSlot: "\u2014" }
        },
        {
          id: "s1_t2",
          phase: "DECODE",
          instructionLabel: "ADD R0, R1",
          source: "RAM",
          target: "CU",
          busId: "RAM_CU",
          packetLabel: "OP: ADD",
          prompt: "TUTORIAL 2/4: Tap Control Unit (CU) to decode the ADD instruction from RAM!",
          conceptId: "intro_decode",
          isTutorialStep: true,
          pipeline: { ifSlot: "\u2014", idSlot: "ADD R0,R1", exSlot: "\u2014" }
        },
        {
          id: "s1_t3",
          phase: "EXECUTE",
          instructionLabel: "ADD R0, R1",
          source: "REG",
          target: "ALU",
          busId: "REG_ALU",
          packetLabel: "10 + 5",
          prompt: "TUTORIAL 3/4: Tap ALU to send operands (R0=10, R1=5) from Registers to the ALU!",
          conceptId: "intro_execute",
          isTutorialStep: true,
          pipeline: { ifSlot: "\u2014", idSlot: "\u2014", exSlot: "10 + 5" }
        },
        {
          id: "s1_t4",
          phase: "WRITEBACK",
          instructionLabel: "ADD R0, R1",
          source: "ALU",
          target: "REG",
          busId: "ALU_REG",
          packetLabel: "R0 = 15",
          prompt: "TUTORIAL 4/4: Tap Registers (REG) to write the answer (15) back into R0!",
          isTutorialStep: true,
          registerEffect: { R0: 15 },
          pcAfter: "0x01",
          pipeline: { ifSlot: "\u2014", idSlot: "\u2014", exSlot: "WRITE R0=15" }
        },
        // --- Live Clock Instruction 2: MUL R0, R2 (15 * 2 = 30) ---
        {
          id: "s1_2a",
          phase: "FETCH",
          instructionLabel: "MUL R0, R2",
          source: "PC",
          target: "RAM",
          busId: "PC_RAM",
          packetLabel: "ADDR 0x01",
          prompt: "FETCH: Route address 0x01 from PC \u2192 RAM before the clock tick closes!",
          conceptId: "intro_clock",
          pipeline: { ifSlot: "FETCH 0x01", idSlot: "\u2014", exSlot: "\u2014" }
        },
        {
          id: "s1_2b",
          phase: "DECODE",
          instructionLabel: "MUL R0, R2",
          source: "RAM",
          target: "CU",
          busId: "RAM_CU",
          packetLabel: "OP: MUL",
          prompt: "DECODE: Route opcode MUL from RAM \u2192 CU!",
          pipeline: { ifSlot: "\u2014", idSlot: "MUL R0,R2", exSlot: "\u2014" }
        },
        {
          id: "s1_2c",
          phase: "EXECUTE",
          instructionLabel: "MUL R0, R2",
          source: "REG",
          target: "ALU",
          busId: "REG_ALU",
          packetLabel: "15 \xD7 2",
          prompt: "EXECUTE: Route R0 (15) & R2 (2) from REG \u2192 ALU!",
          pipeline: { ifSlot: "\u2014", idSlot: "\u2014", exSlot: "15 \xD7 2" }
        },
        {
          id: "s1_2d",
          phase: "WRITEBACK",
          instructionLabel: "MUL R0, R2",
          source: "ALU",
          target: "REG",
          busId: "ALU_REG",
          packetLabel: "R0 = 30",
          prompt: "WRITE-BACK: Route combo score (30) from ALU \u2192 REG!",
          registerEffect: { R0: 30 },
          pcAfter: "0x02",
          pipeline: { ifSlot: "\u2014", idSlot: "\u2014", exSlot: "WRITE R0=30" }
        },
        // --- Live Clock Instruction 3: ADD R1, R0 (5 + 30 = 35) ---
        {
          id: "s1_3a",
          phase: "FETCH",
          instructionLabel: "ADD R1, R0",
          source: "PC",
          target: "RAM",
          busId: "PC_RAM",
          packetLabel: "ADDR 0x02",
          prompt: "FETCH: Route address 0x02 from PC \u2192 RAM!",
          pipeline: { ifSlot: "FETCH 0x02", idSlot: "\u2014", exSlot: "\u2014" }
        },
        {
          id: "s1_3b",
          phase: "DECODE",
          instructionLabel: "ADD R1, R0",
          source: "RAM",
          target: "CU",
          busId: "RAM_CU",
          packetLabel: "OP: ADD",
          prompt: "DECODE: Route opcode ADD from RAM \u2192 CU!",
          pipeline: { ifSlot: "\u2014", idSlot: "ADD R1,R0", exSlot: "\u2014" }
        },
        {
          id: "s1_3c",
          phase: "EXECUTE",
          instructionLabel: "ADD R1, R0",
          source: "REG",
          target: "ALU",
          busId: "REG_ALU",
          packetLabel: "5 + 30",
          prompt: "EXECUTE: Route R1 (5) & R0 (30) from REG \u2192 ALU!",
          pipeline: { ifSlot: "\u2014", idSlot: "\u2014", exSlot: "5 + 30" }
        },
        {
          id: "s1_3d",
          phase: "WRITEBACK",
          instructionLabel: "ADD R1, R0",
          source: "ALU",
          target: "REG",
          busId: "ALU_REG",
          packetLabel: "R1 = 35",
          prompt: "WRITE-BACK: Route final high score (35) from ALU \u2192 REG!",
          registerEffect: { R1: 35 },
          pcAfter: "0x03",
          pipeline: { ifSlot: "\u2014", idSlot: "\u2014", exSlot: "WRITE R1=35" }
        }
      ]
    },
    // =========================================================================
    // STAGE 2: PIPELINING & DATA HAZARDS
    // =========================================================================
    {
      stageNumber: 2,
      name: "Pipelining & Hazards",
      shortName: "Pipelining",
      realWorldContext: "Rendering a 60 FPS Frame",
      realWorldSummary: "Awesome pipelining! By overlapping Fetch, Decode, and Execute\u2014and using ALU Forwarding to dodge Data Hazards\u2014you doubled CPU throughput just like a real graphics pipeline.",
      baseTickSeconds: 3.4,
      baseGhz: 2,
      introConceptId: "intro_pipelining",
      initialRegisters: { R0: 8, R1: 4, R2: 3 },
      initialPc: "0x10",
      steps: [
        {
          id: "s2_1",
          phase: "FETCH",
          instructionLabel: "ADD R0, 4",
          source: "PC",
          target: "RAM",
          busId: "PC_RAM",
          packetLabel: "PX 0x10",
          prompt: "PIPELINE FILL: Route PC \u2192 RAM to fetch pixel shader #1 (ADD R0, 4)!",
          pipeline: { ifSlot: "ADD R0,4", idSlot: "\u2014", exSlot: "\u2014" }
        },
        {
          id: "s2_2",
          phase: "DECODE",
          instructionLabel: "ADD R0, 4 | SUB R1, R0",
          source: "RAM",
          target: "CU",
          busId: "RAM_CU",
          packetLabel: "OP: ADD",
          prompt: "PIPELINE ACTIVE: Decode ADD R0,4 (RAM \u2192 CU) while next instruction queues!",
          pcAfter: "0x11",
          pipeline: { ifSlot: "SUB R1,R0", idSlot: "ADD R0,4", exSlot: "\u2014" }
        },
        {
          id: "s2_3",
          phase: "EXECUTE",
          instructionLabel: "ADD R0, 4",
          source: "REG",
          target: "ALU",
          busId: "REG_ALU",
          packetLabel: "8 + 4",
          prompt: "EXECUTE: Send R0 (8) + 4 from REG \u2192 ALU while SUB R1,R0 decodes!",
          registerEffect: { R0: 12 },
          pcAfter: "0x12",
          pipeline: { ifSlot: "MUL R2,2", idSlot: "SUB R1,R0", exSlot: "ADD R0=12" }
        },
        {
          id: "s2_4",
          phase: "HAZARD",
          instructionLabel: "SUB R1, R0 (Needs R0!)",
          source: "ALU",
          target: "ALU",
          busId: "ALU_FWD",
          packetLabel: "FWD R0=12",
          prompt: "DATA HAZARD! SUB R1,R0 needs R0=12 right now \u2014 tap FORWARDING BYPASS (FWD)!",
          conceptId: "intro_hazard",
          isHazard: true,
          hazardDetail: "SUB R1,R0 needs R0=12 before Write-Back finishes!",
          registerEffect: { R1: 8 },
          pipeline: { ifSlot: "MUL R2,2", idSlot: "STORE PX", exSlot: "FWD 12-4=8" }
        },
        {
          id: "s2_5",
          phase: "WRITEBACK",
          instructionLabel: "SUB R1, R0",
          source: "ALU",
          target: "REG",
          busId: "ALU_REG",
          packetLabel: "R1 = 8",
          prompt: "WRITE-BACK: Route forwarded result (R1=8) from ALU \u2192 REG!",
          pcAfter: "0x13",
          pipeline: { ifSlot: "ADD R2,R1", idSlot: "MUL R2,2", exSlot: "WRITE R1=8" }
        },
        {
          id: "s2_6",
          phase: "DECODE",
          instructionLabel: "MUL R2, 2",
          source: "RAM",
          target: "CU",
          busId: "RAM_CU",
          packetLabel: "OP: MUL",
          prompt: "DECODE: Route next frame instruction (MUL R2, 2) from RAM \u2192 CU!",
          pipeline: { ifSlot: "ADD R2,R1", idSlot: "MUL R2,2", exSlot: "\u2014" }
        },
        {
          id: "s2_7",
          phase: "EXECUTE",
          instructionLabel: "MUL R2, 2",
          source: "REG",
          target: "ALU",
          busId: "REG_ALU",
          packetLabel: "3 \xD7 2",
          prompt: "EXECUTE: Route R2 (3) \xD7 2 from REG \u2192 ALU!",
          registerEffect: { R2: 6 },
          pcAfter: "0x14",
          pipeline: { ifSlot: "RENDER", idSlot: "ADD R2,R1", exSlot: "MUL R2=6" }
        },
        {
          id: "s2_8",
          phase: "HAZARD",
          instructionLabel: "ADD R2, R1 (Needs R2!)",
          source: "ALU",
          target: "ALU",
          busId: "ALU_FWD",
          packetLabel: "FWD R2=6",
          prompt: "DATA HAZARD! ADD R2,R1 needs R2=6 right now \u2014 tap FORWARDING BYPASS (FWD)!",
          isHazard: true,
          hazardDetail: "ADD R2,R1 needs R2=6 straight from ALU output!",
          registerEffect: { R2: 14 },
          pipeline: { ifSlot: "FRAME OK", idSlot: "RENDER", exSlot: "FWD 6+8=14" }
        },
        {
          id: "s2_9",
          phase: "WRITEBACK",
          instructionLabel: "ADD R2, R1",
          source: "ALU",
          target: "REG",
          busId: "ALU_REG",
          packetLabel: "R2 = 14",
          prompt: "WRITE-BACK: Route final pixel brightness (R2=14) from ALU \u2192 REG!",
          pcAfter: "0x15",
          pipeline: { ifSlot: "DONE", idSlot: "DONE", exSlot: "WRITE R2=14" }
        }
      ]
    },
    // =========================================================================
    // STAGE 3: BRANCH PREDICTION (3x Throughput!)
    // =========================================================================
    {
      stageNumber: 3,
      name: "Branch Prediction",
      shortName: "Branching",
      realWorldContext: "Predicting Player Movement",
      realWorldSummary: "Master Conductor! You combined Fetch-Decode-Execute, Pipelining, Forwarding, and Branch Prediction to triple CPU throughput\u2014just like real modern processors!",
      baseTickSeconds: 3.3,
      baseGhz: 3,
      introConceptId: "intro_branch",
      initialRegisters: { R0: 3, R1: 1, R2: 10 },
      initialPc: "0x20",
      steps: [
        {
          id: "s3_1",
          phase: "FETCH",
          instructionLabel: "SUB R0, 1",
          source: "PC",
          target: "RAM",
          busId: "PC_RAM",
          packetLabel: "LOOP 0x20",
          prompt: "FETCH: Route PC \u2192 RAM to load the movement loop instruction!",
          pipeline: { ifSlot: "SUB R0,1", idSlot: "\u2014", exSlot: "\u2014" }
        },
        {
          id: "s3_2",
          phase: "EXECUTE",
          instructionLabel: "SUB R0, 1",
          source: "REG",
          target: "ALU",
          busId: "REG_ALU",
          packetLabel: "R0: 3 \u2192 2",
          prompt: "EXECUTE: Route R0 (3) - 1 from REG \u2192 ALU while BNE LOOP enters Decode!",
          registerEffect: { R0: 2 },
          pcAfter: "0x21",
          pipeline: { ifSlot: "ADD R2,5", idSlot: "BNE LOOP", exSlot: "R0 = 2" }
        },
        {
          id: "s3_3",
          phase: "BRANCH",
          instructionLabel: "BNE LOOP (R0 \u2260 0?)",
          source: "BP",
          target: "PC",
          busId: "BP_PC",
          packetLabel: "PRED: TAKEN",
          prompt: "BRANCH PREDICTOR: Loop counter R0 = 2 (not zero) & history is T, T, T. Predict!",
          isBranch: true,
          branchHint: "History: TAKEN \xD73 \u2022 Counter R0 = 2 (\u2260 0)",
          correctBranch: "TAKEN",
          pcAfter: "0x20",
          pipeline: { ifSlot: "SPEC 0x20", idSlot: "BNE LOOP", exSlot: "3\xD7 SPEED" }
        },
        {
          id: "s3_4",
          phase: "DECODE",
          instructionLabel: "ADD R2, 5",
          source: "RAM",
          target: "CU",
          busId: "RAM_CU",
          packetLabel: "OP: ADD",
          prompt: "SPECULATIVE HIT! Route RAM \u2192 CU to decode the predicted loop body!",
          pipeline: { ifSlot: "SUB R0,1", idSlot: "ADD R2,5", exSlot: "JUMP OK" }
        },
        {
          id: "s3_5",
          phase: "EXECUTE",
          instructionLabel: "ADD R2, 5",
          source: "REG",
          target: "ALU",
          busId: "REG_ALU",
          packetLabel: "10 + 5",
          prompt: "EXECUTE: Route R2 (10) + 5 from REG \u2192 ALU!",
          registerEffect: { R2: 15, R0: 1 },
          pcAfter: "0x21",
          pipeline: { ifSlot: "BNE LOOP", idSlot: "SUB R0,1", exSlot: "R2 = 15" }
        },
        {
          id: "s3_6",
          phase: "HAZARD",
          instructionLabel: "ADD R2, R1 (Needs R2!)",
          source: "ALU",
          target: "ALU",
          busId: "ALU_FWD",
          packetLabel: "FWD R2=15",
          prompt: "DATA HAZARD in the loop! Tap FORWARDING BYPASS (FWD) to reuse R2=15!",
          isHazard: true,
          hazardDetail: "Next movement step needs R2=15 right away!",
          registerEffect: { R2: 16, R0: 0 },
          pipeline: { ifSlot: "BNE LOOP", idSlot: "WRITE R2", exSlot: "FWD 15+1=16" }
        },
        {
          id: "s3_7",
          phase: "BRANCH",
          instructionLabel: "BNE LOOP (R0 \u2260 0?)",
          source: "BP",
          target: "PC",
          busId: "BP_PC",
          packetLabel: "PRED: EXIT",
          prompt: "BRANCH PREDICTOR: Counter R0 just hit 0! Should the loop jump or exit?",
          isBranch: true,
          branchHint: "Counter R0 = 0! Condition (R0 \u2260 0) is FALSE",
          correctBranch: "NOT_TAKEN",
          pcAfter: "0x22",
          pipeline: { ifSlot: "EXIT 0x22", idSlot: "BNE LOOP", exSlot: "R0 == 0" }
        },
        {
          id: "s3_8",
          phase: "WRITEBACK",
          instructionLabel: "STORE POS R2",
          source: "ALU",
          target: "REG",
          busId: "ALU_REG",
          packetLabel: "POS = 16",
          prompt: "FINAL WRITE-BACK: Route final player position (16) from ALU \u2192 REG!",
          pcAfter: "0x23",
          pipeline: { ifSlot: "DONE", idSlot: "DONE", exSlot: "STORE 16" }
        }
      ]
    }
  ];

  // src/engine/simulation.ts
  var CpuSimulation = class extends eventemitter3_default {
    screen = "title";
    stageIndex = 0;
    // 0, 1, 2
    stepIndex = 0;
    score = 0;
    stageScore = 0;
    lives = 3;
    clockTimer = 0;
    clockTicks = 0;
    lastQuarterTick = -1;
    stalls = 0;
    streak = 0;
    overclockActive = false;
    overclockStepsLeft = 0;
    overclockCount = 0;
    peakGhz = 1;
    paused = false;
    activeConceptId = null;
    stallFreezeRemaining = 0;
    seenConcepts = /* @__PURE__ */ new Set();
    registers = { R0: 10, R1: 5, R2: 2 };
    pcValue = "0x00";
    getCurrentStage() {
      return STAGES[this.stageIndex] ?? STAGES[0];
    }
    getActiveStep() {
      if (this.screen !== "playing") return null;
      const stage = this.getCurrentStage();
      return stage.steps[this.stepIndex] ?? null;
    }
    getThroughputGhz() {
      const stage = this.getCurrentStage();
      if (this.stallFreezeRemaining > 0) {
        return Math.max(0.4, Number((stage.baseGhz * 0.45).toFixed(1)));
      }
      const ocBonus = this.overclockActive ? 1.2 : 0;
      const streakBonus = Math.min(0.6, this.streak * 0.12);
      return Number((stage.baseGhz + ocBonus + streakBonus).toFixed(1));
    }
    getTickDuration() {
      const stage = this.getCurrentStage();
      return this.overclockActive ? stage.baseTickSeconds * 0.85 : stage.baseTickSeconds;
    }
    getSnapshot() {
      const stage = this.getCurrentStage();
      const step = this.getActiveStep();
      const ghz = this.getThroughputGhz();
      if (ghz > this.peakGhz) this.peakGhz = ghz;
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        stage: stage.stageNumber,
        stageName: stage.name,
        stepIndex: this.stepIndex,
        totalSteps: stage.steps.length,
        throughputGhz: ghz,
        peakGhz: this.peakGhz,
        clockProgress: step && !step.isTutorialStep ? Math.min(1, this.clockTimer / this.getTickDuration()) : 0,
        clockTicks: this.clockTicks,
        stalls: this.stalls,
        streak: this.streak,
        overclockActive: this.overclockActive,
        overclockCount: this.overclockCount,
        paused: this.paused,
        tutorialMode: Boolean(step?.isTutorialStep),
        activeConceptId: this.activeConceptId,
        activeStep: step,
        registers: { ...this.registers },
        pcValue: this.pcValue,
        player: { x: 0.5, y: 0.5 }
      };
    }
    emitState() {
      this.emit("state", this.getSnapshot());
    }
    returnToTitle() {
      this.screen = "title";
      this.paused = false;
      this.activeConceptId = null;
      this.overclockActive = false;
      this.emit("concept", null);
      this.emitState();
    }
    startStage(stageNumber, resetTotalScore = false) {
      this.stageIndex = Math.max(0, Math.min(STAGES.length - 1, stageNumber - 1));
      const stage = this.getCurrentStage();
      this.screen = "playing";
      this.stepIndex = 0;
      if (resetTotalScore) {
        this.score = 0;
      }
      this.stageScore = 0;
      this.lives = 3;
      this.clockTimer = 0;
      this.lastQuarterTick = -1;
      this.stalls = 0;
      this.streak = 0;
      this.overclockActive = false;
      this.overclockStepsLeft = 0;
      this.overclockCount = 0;
      this.peakGhz = stage.baseGhz;
      this.paused = false;
      this.stallFreezeRemaining = 0;
      this.registers = { ...stage.initialRegisters };
      this.pcValue = stage.initialPc;
      this.emit("overclock", { active: false });
      const introId = stage.introConceptId;
      if (introId && (stageNumber === 1 || !this.seenConcepts.has(introId))) {
        this.triggerConcept(introId);
      } else {
        this.activeConceptId = null;
        this.emit("concept", null);
      }
      this.emitState();
    }
    dismissConcept() {
      if (!this.activeConceptId) return;
      this.seenConcepts.add(this.activeConceptId);
      this.activeConceptId = null;
      this.clockTimer = 0;
      this.lastQuarterTick = -1;
      this.emit("concept", null);
      this.emitState();
    }
    setPaused(paused) {
      this.paused = paused;
      this.emitState();
    }
    triggerConcept(conceptId) {
      const card = CONCEPTS[conceptId];
      if (!card) return;
      this.activeConceptId = conceptId;
      this.emit("concept", card);
    }
    update(dtSeconds) {
      if (dtSeconds <= 0) return;
      if (this.screen !== "playing") return;
      if (this.paused || this.activeConceptId) return;
      if (this.stallFreezeRemaining > 0) {
        this.stallFreezeRemaining = Math.max(0, this.stallFreezeRemaining - dtSeconds);
        if (this.stallFreezeRemaining === 0) {
          this.emitState();
        }
        return;
      }
      const step = this.getActiveStep();
      if (!step) return;
      if (step.isTutorialStep) {
        return;
      }
      this.clockTimer += dtSeconds;
      const duration = this.getTickDuration();
      const quarter = Math.floor(this.clockTimer / duration * 4);
      if (quarter > this.lastQuarterTick && quarter < 4) {
        this.lastQuarterTick = quarter;
        this.clockTicks += 1;
        this.emit("tick_pulse", { clockTicks: this.clockTicks });
      }
      if (this.clockTimer >= duration) {
        this.triggerStall("CLOCK STALL! Missed the clock tick \u2014 route before the ring closes!");
        this.clockTimer = 0;
        this.lastQuarterTick = -1;
      }
      this.emitState();
    }
    /** Called when the player taps a CPU node directly; maps to the logical bus from the active source */
    routeToNode(nodeId) {
      const step = this.getActiveStep();
      if (!step || this.screen !== "playing" || this.paused || this.activeConceptId) {
        return false;
      }
      if (this.stallFreezeRemaining > 0) return false;
      if (step.isBranch) {
        this.emit("toast", {
          text: "Choose PREDICT TAKEN or NOT TAKEN below to steer the Branch Predictor!",
          tone: "info"
        });
        return false;
      }
      if (step.isHazard && nodeId === "ALU") {
        return this.routeBus("ALU_FWD");
      }
      const pairMap = {
        PC_RAM: "PC_RAM",
        RAM_CU: "RAM_CU",
        CU_REG: "CU_REG",
        REG_ALU: "REG_ALU",
        ALU_REG: "ALU_REG",
        ALU_ALU: "ALU_FWD",
        BP_PC: "BP_PC"
      };
      const key = `${step.source}_${nodeId}`;
      const mappedBus = pairMap[key];
      if (mappedBus) {
        return this.routeBus(mappedBus);
      }
      if (step.isTutorialStep) {
        this.emit("toast", {
          text: `Tutorial Hint: Tap the glowing ${step.target} chip to continue!`,
          tone: "info"
        });
        return false;
      }
      this.triggerStall(
        `CLOCK STALL! Wrong route (${step.source} \u2192 ${nodeId}). ${step.phase} needs ${step.source} \u2192 ${step.target}!`
      );
      return false;
    }
    routeBus(busId) {
      const step = this.getActiveStep();
      if (!step || this.screen !== "playing" || this.paused || this.activeConceptId) {
        return false;
      }
      if (this.stallFreezeRemaining > 0) return false;
      if (step.isBranch) {
        this.emit("toast", {
          text: "Use the Branch Predictor buttons (TAKEN / NOT TAKEN) to predict this jump!",
          tone: "info"
        });
        return false;
      }
      if (busId === step.busId) {
        this.completeStep(step, true);
        return true;
      }
      if (step.isTutorialStep) {
        this.emit("toast", {
          text: `Tutorial Hint: Follow the glowing bus from ${step.source} \u2192 ${step.target}!`,
          tone: "info"
        });
        return false;
      }
      if (step.isHazard && busId === "REG_ALU") {
        this.triggerStall(
          "DATA HAZARD STALL! Register value is stale \u2014 tap FORWARDING BYPASS (FWD)!"
        );
        return false;
      }
      this.triggerStall(
        `CLOCK STALL! Wrong bus! ${step.phase} requires routing ${step.source} \u2192 ${step.target}.`,
        busId
      );
      return false;
    }
    /** Safe 1-tick NOP wait option during Data Hazards (avoids glitch stall, resets streak) */
    resolveHazardWithWait() {
      const step = this.getActiveStep();
      if (!step || !step.isHazard || this.screen !== "playing" || this.paused || this.activeConceptId) {
        return false;
      }
      if (this.stallFreezeRemaining > 0) return false;
      this.streak = 0;
      if (this.overclockActive) {
        this.overclockActive = false;
        this.emit("overclock", { active: false });
      }
      this.emit("toast", {
        text: "NOP Bubble inserted (+1 tick safe wait). Tip: Forwarding Bypass keeps Overclock!",
        tone: "info"
      });
      this.completeStep(step, false);
      return true;
    }
    chooseBranch(choice) {
      const step = this.getActiveStep();
      if (!step || !step.isBranch || this.screen !== "playing" || this.paused || this.activeConceptId) {
        return false;
      }
      if (this.stallFreezeRemaining > 0) return false;
      if (choice === step.correctBranch) {
        this.emit("toast", {
          text: `BRANCH PREDICTED (${choice.replace("_", " ")})! Pipeline stays at 3\xD7 speed!`,
          tone: "overclock"
        });
        this.completeStep(step, true);
        return true;
      }
      this.triggerStall(
        `BRANCH MISPREDICTION! Pipeline flushed \u2014 check the counter hint (${step.branchHint ?? ""}).`,
        "BP_PC"
      );
      return false;
    }
    completeStep(step, countForStreak) {
      this.clockTicks += 1;
      this.clockTimer = 0;
      this.lastQuarterTick = -1;
      if (step.registerEffect) {
        this.registers = { ...this.registers, ...step.registerEffect };
      }
      if (step.pcAfter) {
        this.pcValue = step.pcAfter;
      }
      const mult = this.overclockActive ? 2 : 1;
      const basePoints = step.isBranch ? 250 : step.isHazard ? 200 : 100;
      const gained = basePoints * mult;
      this.score += gained;
      this.stageScore += gained;
      if (countForStreak && !step.isTutorialStep) {
        this.streak += 1;
        if (this.overclockActive) {
          this.overclockStepsLeft -= 1;
          if (this.overclockStepsLeft <= 0) {
            this.overclockActive = false;
            this.streak = 0;
            this.emit("overclock", { active: false });
          }
        } else if (this.streak >= 4) {
          this.overclockActive = true;
          this.overclockStepsLeft = 4;
          this.overclockCount += 1;
          this.emit("overclock", { active: true });
          this.emit("toast", {
            text: "\u26A1 OVERCLOCK BOOST ACTIVE! 2\xD7 Score & High-Speed Bus Streaks!",
            tone: "overclock"
          });
        }
      }
      this.emit("packet", {
        busId: step.busId,
        label: step.packetLabel,
        overclock: this.overclockActive,
        phase: step.phase
      });
      this.stepIndex += 1;
      const stage = this.getCurrentStage();
      if (this.stepIndex >= stage.steps.length) {
        const isFinalVictory = this.stageIndex >= STAGES.length - 1;
        this.screen = isFinalVictory ? "victory" : "stage_clear";
        this.overclockActive = false;
        this.emit("overclock", { active: false });
        this.emit("stage_clear", {
          stage,
          isFinalVictory,
          score: this.stageScore,
          peakGhz: this.peakGhz,
          stalls: this.stalls,
          overclockCount: this.overclockCount
        });
        this.emitState();
        return;
      }
      const nextStep = stage.steps[this.stepIndex];
      if (nextStep?.conceptId && !this.seenConcepts.has(nextStep.conceptId)) {
        this.triggerConcept(nextStep.conceptId);
      }
      this.emitState();
    }
    triggerStall(reason, busId) {
      this.stalls += 1;
      this.streak = 0;
      this.stallFreezeRemaining = 0.65;
      if (this.overclockActive) {
        this.overclockActive = false;
        this.overclockStepsLeft = 0;
        this.emit("overclock", { active: false });
      }
      this.emit("stall", { reason, busId });
      this.emit("toast", { text: reason, tone: "stall" });
      this.emitState();
    }
  };

  // src/scenes/CpuScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var BUS_DEFS = [
    { id: "PC_RAM", from: "PC", to: "RAM", label: "ADDR BUS", color: 16498468 },
    { id: "RAM_CU", from: "RAM", to: "CU", label: "INST BUS", color: 12616956 },
    { id: "CU_REG", from: "CU", to: "REG", label: "CTRL BUS", color: 3718648 },
    { id: "REG_ALU", from: "REG", to: "ALU", label: "DATA BUS", color: 2282478 },
    { id: "ALU_REG", from: "ALU", to: "REG", label: "WRITE BUS", color: 3462041 },
    { id: "ALU_FWD", from: "ALU", to: "ALU", label: "FWD BYPASS", color: 16096779 },
    { id: "BP_PC", from: "BP", to: "PC", label: "PRED BUS", color: 16478597 }
  ];
  var CpuScene = class extends import_phaser.default.Scene {
    sim;
    bgTile;
    busGfx;
    pulseGfx;
    streakGfx;
    clockGfx;
    glitchGfx;
    nodes = /* @__PURE__ */ new Map();
    busPaths = /* @__PURE__ */ new Map();
    busSwitches = /* @__PURE__ */ new Map();
    clockCenter = new import_phaser.default.Math.Vector2(640, 360);
    clockRadius = 38;
    clockLabelText;
    clockGhzText;
    activePackets = [];
    overclockStreaks = [];
    animTime = 0;
    glitchFlashAlpha = 0;
    overclockTimer = 0;
    lastSnapshot = null;
    constructor(sim) {
      super({ key: "CpuScene" });
      if (sim) {
        this.sim = sim;
      }
    }
    init(data) {
      if (data?.sim) {
        this.sim = data.sim;
      }
      this.activePackets = [];
      this.overclockStreaks = [];
      this.animTime = 0;
      this.glitchFlashAlpha = 0;
      this.overclockTimer = 0;
    }
    preload() {
      this.load.image("motherboard_bg", "assets/backgrounds/motherboard_bg.png");
      this.load.image("chip_pc", "assets/sprites/chip_pc.png");
      this.load.image("chip_ram", "assets/sprites/chip_ram.png");
      this.load.image("chip_cu", "assets/sprites/chip_cu.png");
      this.load.image("chip_reg", "assets/sprites/chip_reg.png");
      this.load.image("chip_alu", "assets/sprites/chip_alu.png");
      this.load.image("chip_bp", "assets/sprites/chip_bp.png");
    }
    create() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.bgTile = this.add.tileSprite(0, 0, w, h, "motherboard_bg").setOrigin(0, 0);
      this.bgTile.setAlpha(0.72);
      this.bgTile.setDepth(0);
      this.busGfx = this.add.graphics().setDepth(2);
      this.pulseGfx = this.add.graphics().setDepth(3);
      this.streakGfx = this.add.graphics().setDepth(4);
      this.clockGfx = this.add.graphics().setDepth(6);
      this.glitchGfx = this.add.graphics().setDepth(50);
      this.nodes.clear();
      this.createNode("PC", "PROGRAM COUNTER", "ADDR", 16498468, "#fbbf24", "chip_pc");
      this.createNode("RAM", "RAM MEMORY", "PROGRAM", 3462041, "#34d399", "chip_ram");
      this.createNode("CU", "CONTROL UNIT", "DECODE", 12616956, "#c084fc", "chip_cu");
      this.createNode("REG", "REGISTERS", "R0 R1 R2", 3718648, "#38bdf8", "chip_reg");
      this.createNode("ALU", "ALU CORE", "MATH/LOGIC", 2282478, "#22d3ee", "chip_alu");
      this.createNode("BP", "BRANCH PRED", "STAGE 3", 16478597, "#fb7185", "chip_bp");
      this.busSwitches.clear();
      for (const def of BUS_DEFS) {
        const container = this.add.container(0, 0).setDepth(8);
        const bg = this.add.graphics();
        const label = this.add.text(0, 0, def.label, {
          fontFamily: '"Space Mono", monospace',
          fontSize: "11px",
          fontStyle: "bold",
          color: "#f8fafc"
        }).setOrigin(0.5);
        const zone = this.add.zone(0, 0, 88, 44).setInteractive({ useHandCursor: true });
        zone.on("pointerdown", () => {
          sound.unlockAndStartBgm();
          this.sim?.routeBus(def.id);
        });
        container.add([bg, label, zone]);
        this.busSwitches.set(def.id, { container, bg, label, zone });
      }
      this.clockLabelText = this.add.text(0, 0, "CLK", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "12px",
        fontStyle: "bold",
        color: "#94a3b8"
      }).setOrigin(0.5).setDepth(7);
      this.clockGhzText = this.add.text(0, 0, "1.0 GHz", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#22d3ee"
      }).setOrigin(0.5).setDepth(7);
      const onState = (snap) => {
        this.lastSnapshot = snap;
        this.refreshNodeReadouts(snap);
      };
      const onPacket = (p) => {
        sound.play(p.busId === "BP_PC" ? "branch" : "route", p.overclock ? 1.18 : 1);
        this.spawnPacket(p.busId, p.label, p.overclock);
      };
      const onStall = () => {
        sound.play("stall");
        this.glitchFlashAlpha = 1;
        this.cameras.main.shake(220, 75e-4);
        if (navigator.vibrate) {
          try {
            navigator.vibrate([25, 30, 25]);
          } catch {
          }
        }
      };
      const onOverclock = (payload) => {
        if (payload.active) {
          sound.play("overclock");
          for (let i = 0; i < 6; i++) {
            this.spawnOverclockStreak();
          }
        }
      };
      const onTickPulse = () => {
        sound.play("tick");
      };
      const onStageClear = () => {
        sound.play("complete");
      };
      if (this.sim) {
        this.sim.on("state", onState);
        this.sim.on("packet", onPacket);
        this.sim.on("stall", onStall);
        this.sim.on("overclock", onOverclock);
        this.sim.on("tick_pulse", onTickPulse);
        this.sim.on("stage_clear", onStageClear);
        this.lastSnapshot = this.sim.getSnapshot();
      }
      this.layoutBoard(w, h);
      if (this.lastSnapshot) {
        this.refreshNodeReadouts(this.lastSnapshot);
      }
      const onResize = (gameSize) => {
        this.layoutBoard(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
        if (this.sim) {
          this.sim.off("state", onState);
          this.sim.off("packet", onPacket);
          this.sim.off("stall", onStall);
          this.sim.off("overclock", onOverclock);
          this.sim.off("tick_pulse", onTickPulse);
          this.sim.off("stage_clear", onStageClear);
        }
      });
    }
    createNode(id, title, subtitle, color, hex, spriteKey) {
      const container = this.add.container(0, 0).setDepth(5);
      const glowRing = this.add.graphics();
      const frameGfx = this.add.graphics();
      const icon = this.add.image(0, -8, spriteKey).setOrigin(0.5);
      const titleText = this.add.text(0, -48, title, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "13px",
        fontStyle: "bold",
        color: hex,
        stroke: "#040814",
        strokeThickness: 3
      }).setOrigin(0.5);
      const valueText = this.add.text(0, 44, subtitle, {
        fontFamily: '"Space Mono", monospace',
        fontSize: "12px",
        fontStyle: "bold",
        color: "#f8fafc",
        backgroundColor: "#091326",
        padding: { x: 6, y: 2 }
      }).setOrigin(0.5);
      const hitZone = this.add.zone(0, 0, 140, 118).setInteractive({ useHandCursor: true });
      hitZone.on("pointerdown", () => {
        sound.unlockAndStartBgm();
        this.sim?.routeToNode(id);
      });
      container.add([glowRing, frameGfx, icon, titleText, valueText, hitZone]);
      this.nodes.set(id, {
        id,
        title,
        subtitle,
        color,
        hex,
        spriteKey,
        container,
        frameGfx,
        glowRing,
        icon,
        titleText,
        valueText,
        hitZone,
        x: 0,
        y: 0,
        w: 140,
        h: 118
      });
    }
    layoutBoard(width, height) {
      if (!this.bgTile) return;
      this.bgTile.setSize(width, height);
      const isPortrait = height > width * 1.05;
      const compact = width < 700 || height < 460;
      const topSafe = isPortrait ? 124 : compact ? 64 : 78;
      const bottomSafe = isPortrait ? 168 : compact ? 114 : 114;
      const sideSafe = compact ? 14 : 36;
      const boardW = Math.max(260, width - sideSafe * 2);
      const boardH = Math.max(220, height - topSafe - bottomSafe);
      const left = sideSafe;
      const top = topSafe;
      const cardW = isPortrait ? import_phaser.default.Math.Clamp(boardW * 0.37, 112, 160) : import_phaser.default.Math.Clamp(boardW * 0.21, 126, 188);
      const cardH = isPortrait ? import_phaser.default.Math.Clamp(boardH * 0.22, 92, 126) : import_phaser.default.Math.Clamp(boardH * 0.31, 92, 138);
      const iconTarget = Math.min(cardW * 0.48, cardH * 0.56);
      const coords = isPortrait ? {
        PC: [0.24, 0.15],
        RAM: [0.76, 0.15],
        BP: [0.24, 0.49],
        CU: [0.76, 0.49],
        REG: [0.24, 0.84],
        ALU: [0.76, 0.84]
      } : {
        PC: [0.16, 0.21],
        RAM: [0.5, 0.21],
        CU: [0.84, 0.21],
        BP: [0.16, 0.79],
        REG: [0.5, 0.79],
        ALU: [0.84, 0.79]
      };
      this.nodes.forEach((node, id) => {
        const [nx, ny] = coords[id];
        node.x = left + boardW * nx;
        node.y = top + boardH * ny;
        node.w = cardW;
        node.h = cardH;
        node.container.setPosition(node.x, node.y);
        const texW = node.icon.width || 256;
        const texH = node.icon.height || 256;
        const scale = iconTarget / Math.max(texW, texH);
        node.icon.setScale(scale);
        node.icon.setPosition(0, -2);
        const titleSize = compact ? 11 : 13;
        const valSize = compact ? 10 : 12;
        node.titleText.setFontSize(titleSize);
        node.titleText.setPosition(0, -cardH * 0.42);
        node.valueText.setFontSize(valSize);
        node.valueText.setPosition(0, cardH * 0.41);
        node.hitZone.setSize(Math.max(cardW, 64), Math.max(cardH, 64));
        node.frameGfx.clear();
        node.frameGfx.fillStyle(726312, 0.9);
        node.frameGfx.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 12);
        node.frameGfx.lineStyle(2, node.color, 0.72);
        node.frameGfx.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 12);
      });
      this.clockCenter.set(left + boardW * 0.5, top + boardH * 0.5);
      this.clockRadius = import_phaser.default.Math.Clamp(Math.min(boardW, boardH) * 0.085, 26, 42);
      this.clockLabelText.setPosition(this.clockCenter.x, this.clockCenter.y - 9);
      this.clockGhzText.setPosition(this.clockCenter.x, this.clockCenter.y + 8);
      this.clockLabelText.setFontSize(compact ? 10 : 12);
      this.clockGhzText.setFontSize(compact ? 11 : 13);
      this.computeBusPaths(isPortrait);
    }
    computeBusPaths(isPortrait) {
      this.busPaths.clear();
      const get = (id) => this.nodes.get(id);
      const pc = get("PC");
      const ram = get("RAM");
      const cu = get("CU");
      const reg = get("REG");
      const alu = get("ALU");
      const bp = get("BP");
      this.busPaths.set("PC_RAM", [
        new import_phaser.default.Math.Vector2(pc.x + pc.w * 0.5, pc.y),
        new import_phaser.default.Math.Vector2(ram.x - ram.w * 0.5, ram.y)
      ]);
      if (isPortrait) {
        this.busPaths.set("RAM_CU", [
          new import_phaser.default.Math.Vector2(ram.x, ram.y + ram.h * 0.5),
          new import_phaser.default.Math.Vector2(cu.x, cu.y - cu.h * 0.5)
        ]);
      } else {
        this.busPaths.set("RAM_CU", [
          new import_phaser.default.Math.Vector2(ram.x + ram.w * 0.5, ram.y),
          new import_phaser.default.Math.Vector2(cu.x - cu.w * 0.5, cu.y)
        ]);
      }
      this.busPaths.set("CU_REG", [
        new import_phaser.default.Math.Vector2(cu.x, cu.y + cu.h * 0.5),
        new import_phaser.default.Math.Vector2(reg.x, reg.y - reg.h * 0.5)
      ]);
      const trackOffset = Math.min(24, reg.h * 0.24);
      this.busPaths.set("REG_ALU", [
        new import_phaser.default.Math.Vector2(reg.x + reg.w * 0.5, reg.y - trackOffset),
        new import_phaser.default.Math.Vector2(alu.x - alu.w * 0.5, alu.y - trackOffset)
      ]);
      this.busPaths.set("ALU_REG", [
        new import_phaser.default.Math.Vector2(alu.x - alu.w * 0.5, alu.y + trackOffset),
        new import_phaser.default.Math.Vector2(reg.x + reg.w * 0.5, reg.y + trackOffset)
      ]);
      const fwdGap = Math.max(22, Math.min(40, (alu.y - alu.h * 0.5 - (cu.y + cu.h * 0.5)) * 0.45));
      this.busPaths.set("ALU_FWD", [
        new import_phaser.default.Math.Vector2(alu.x + alu.w * 0.22, alu.y - alu.h * 0.5),
        new import_phaser.default.Math.Vector2(alu.x + alu.w * 0.22, alu.y - alu.h * 0.5 - fwdGap),
        new import_phaser.default.Math.Vector2(alu.x - alu.w * 0.22, alu.y - alu.h * 0.5 - fwdGap),
        new import_phaser.default.Math.Vector2(alu.x - alu.w * 0.22, alu.y - alu.h * 0.5)
      ]);
      this.busPaths.set("BP_PC", [
        new import_phaser.default.Math.Vector2(bp.x, bp.y - bp.h * 0.5),
        new import_phaser.default.Math.Vector2(pc.x, pc.y + pc.h * 0.5)
      ]);
      this.busSwitches.forEach((sw, busId) => {
        const pts = this.busPaths.get(busId);
        if (!pts || pts.length < 2) return;
        const mid = this.samplePolyline(pts, 0.5);
        sw.container.setPosition(mid.x, mid.y);
      });
    }
    refreshNodeReadouts(snap) {
      const pc = this.nodes.get("PC");
      const ram = this.nodes.get("RAM");
      const cu = this.nodes.get("CU");
      const reg = this.nodes.get("REG");
      const alu = this.nodes.get("ALU");
      const bp = this.nodes.get("BP");
      if (pc) pc.valueText.setText(`ADDR ${snap.pcValue}`);
      if (ram) {
        ram.valueText.setText(snap.activeStep ? snap.activeStep.instructionLabel.slice(0, 14) : "IDLE");
      }
      if (cu) {
        cu.valueText.setText(snap.activeStep ? `PHASE: ${snap.activeStep.phase}` : "READY");
      }
      if (reg) {
        reg.valueText.setText(`R0:${snap.registers.R0} R1:${snap.registers.R1} R2:${snap.registers.R2}`);
      }
      if (alu) {
        alu.valueText.setText(
          snap.activeStep?.phase === "EXECUTE" || snap.activeStep?.phase === "HAZARD" ? snap.activeStep.packetLabel : "MATH READY"
        );
      }
      if (bp) {
        const unlocked = snap.stage >= 3;
        bp.container.setAlpha(unlocked ? 1 : 0.42);
        bp.valueText.setText(
          !unlocked ? "STAGE 3" : snap.activeStep?.isBranch ? "PREDICT NOW!" : "3\xD7 PREDICTOR"
        );
      }
    }
    spawnPacket(busId, label, overclock) {
      const pts = this.busPaths.get(busId);
      if (!pts || pts.length < 2) return;
      const busDef = BUS_DEFS.find((b) => b.id === busId);
      const color = overclock ? 16707722 : busDef?.color ?? 2282478;
      const container = this.add.container(pts[0].x, pts[0].y).setDepth(12);
      const pillGfx = this.add.graphics();
      const txt = this.add.text(0, 0, label, {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        fontStyle: "bold",
        color: "#040814"
      }).setOrigin(0.5);
      const pw = Math.max(66, txt.width + 16);
      const ph = 24;
      pillGfx.fillStyle(color, 1);
      pillGfx.fillRoundedRect(-pw / 2, -ph / 2, pw, ph, 10);
      pillGfx.lineStyle(2, 16777215, 0.9);
      pillGfx.strokeRoundedRect(-pw / 2, -ph / 2, pw, ph, 10);
      container.add([pillGfx, txt]);
      const trailGfx = this.add.graphics().setDepth(11);
      this.activePackets.push({
        points: pts,
        progress: 0,
        speed: overclock ? 2.8 : 2.1,
        color,
        container,
        trailGfx
      });
    }
    spawnOverclockStreak() {
      const keys = ["PC_RAM", "RAM_CU", "REG_ALU", "ALU_REG", "BP_PC"];
      const pick = keys[Math.floor(Math.random() * keys.length)];
      const pts = this.busPaths.get(pick);
      if (!pts || pts.length < 2) return;
      this.overclockStreaks.push({
        points: pts,
        progress: 0,
        speed: 2.2 + Math.random() * 1.4,
        color: Math.random() > 0.5 ? 2282478 : 16498468
      });
    }
    samplePolyline(pts, t) {
      if (pts.length === 1) return pts[0].clone();
      const clamped = import_phaser.default.Math.Clamp(t, 0, 1);
      let total = 0;
      const lens = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const d = import_phaser.default.Math.Distance.Between(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
        lens.push(d);
        total += d;
      }
      if (total <= 1e-3) return pts[0].clone();
      let targetDist = clamped * total;
      for (let i = 0; i < lens.length; i++) {
        if (targetDist <= lens[i] || i === lens.length - 1) {
          const localT = lens[i] > 0 ? targetDist / lens[i] : 0;
          return new import_phaser.default.Math.Vector2(
            import_phaser.default.Math.Linear(pts[i].x, pts[i + 1].x, localT),
            import_phaser.default.Math.Linear(pts[i].y, pts[i + 1].y, localT)
          );
        }
        targetDist -= lens[i];
      }
      return pts[pts.length - 1].clone();
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.animTime += dt;
      if (this.sim) {
        this.sim.update(dt);
      }
      const snap = this.lastSnapshot;
      const activeBus = snap?.screen === "playing" ? snap.activeStep?.busId ?? null : null;
      const activeTarget = snap?.screen === "playing" ? snap.activeStep?.target ?? null : null;
      const overclock = Boolean(snap?.overclockActive);
      this.drawBuses(activeBus, overclock, snap?.stage ?? 1);
      this.drawNodeHighlights(activeTarget, overclock);
      this.drawClockMetronome(snap);
      this.updatePackets(dt);
      this.updateOverclockStreaks(dt, overclock);
      this.drawGlitchFlash(dt);
    }
    drawBuses(activeBus, overclock, stage) {
      this.busGfx.clear();
      this.pulseGfx.clear();
      const pulseWave = 0.55 + 0.45 * Math.sin(this.animTime * 6);
      for (const def of BUS_DEFS) {
        const pts = this.busPaths.get(def.id);
        if (!pts || pts.length < 2) continue;
        const hidden = def.id === "ALU_FWD" && stage < 2 || def.id === "BP_PC" && stage < 3 || def.id === "CU_REG";
        const sw = this.busSwitches.get(def.id);
        if (sw) {
          sw.container.setVisible(!hidden);
        }
        if (hidden) continue;
        const isActive = activeBus === def.id;
        const lineColor = overclock && isActive ? 16707722 : def.color;
        this.busGfx.lineStyle(isActive ? 10 : 6, 594726, 0.95);
        this.strokePath(this.busGfx, pts);
        this.busGfx.lineStyle(isActive ? 4.5 : 2.5, lineColor, isActive ? 0.95 : 0.38);
        this.strokePath(this.busGfx, pts);
        const beadCount = isActive ? 3 : 1;
        const speed = isActive ? overclock ? 1.45 : 0.95 : 0.35;
        for (let i = 0; i < beadCount; i++) {
          const t = (this.animTime * speed + i / beadCount) % 1;
          const pos = this.samplePolyline(pts, t);
          this.pulseGfx.fillStyle(lineColor, isActive ? 0.95 : 0.35);
          this.pulseGfx.fillCircle(pos.x, pos.y, isActive ? 5 : 2.8);
        }
        if (sw) {
          sw.bg.clear();
          const bw = isActive ? 92 : 76;
          const bh = isActive ? 28 : 22;
          sw.bg.fillStyle(isActive ? 992580 : 660262, isActive ? 0.96 : 0.82);
          sw.bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
          sw.bg.lineStyle(isActive ? 2.5 : 1.2, lineColor, isActive ? 0.75 + 0.25 * pulseWave : 0.4);
          sw.bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
          sw.label.setColor(isActive ? "#ffffff" : "#94a3b8");
          sw.label.setFontSize(isActive ? 11 : 10);
        }
      }
    }
    strokePath(gfx, pts) {
      gfx.beginPath();
      gfx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        gfx.lineTo(pts[i].x, pts[i].y);
      }
      gfx.strokePath();
    }
    drawNodeHighlights(activeTarget, overclock) {
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 7);
      this.nodes.forEach((node) => {
        node.glowRing.clear();
        if (node.id === activeTarget) {
          const pad = 6 + pulse * 5;
          node.glowRing.lineStyle(3.5, overclock ? 16498468 : node.color, 0.5 + 0.45 * pulse);
          node.glowRing.strokeRoundedRect(
            -node.w / 2 - pad,
            -node.h / 2 - pad,
            node.w + pad * 2,
            node.h + pad * 2,
            16
          );
        }
      });
    }
    drawClockMetronome(snap) {
      this.clockGfx.clear();
      const cx = this.clockCenter.x;
      const cy = this.clockCenter.y;
      const r = this.clockRadius;
      this.clockGfx.fillStyle(594726, 0.94);
      this.clockGfx.fillCircle(cx, cy, r);
      const progress = snap?.clockProgress ?? 0;
      const isUrgent = progress > 0.72;
      const isOverclock = Boolean(snap?.overclockActive);
      const ringColor = isOverclock ? 16498468 : isUrgent ? 16478597 : 2282478;
      this.clockGfx.lineStyle(4, 1976635, 0.9);
      this.clockGfx.strokeCircle(cx, cy, r - 3);
      if (snap?.screen === "playing" && !snap.tutorialMode) {
        const remaining = Math.max(0.01, 1 - progress);
        this.clockGfx.lineStyle(5, ringColor, 1);
        this.clockGfx.beginPath();
        this.clockGfx.arc(
          cx,
          cy,
          r - 3,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * remaining,
          false
        );
        this.clockGfx.strokePath();
      } else {
        const idleAlpha = 0.5 + 0.4 * Math.sin(this.animTime * 4);
        this.clockGfx.lineStyle(4, 3462041, idleAlpha);
        this.clockGfx.strokeCircle(cx, cy, r - 3);
      }
      this.clockLabelText.setText(
        snap?.tutorialMode ? "GUIDE" : isOverclock ? "BOOST!" : "CLOCK"
      );
      this.clockLabelText.setColor(isOverclock ? "#fbbf24" : "#94a3b8");
      this.clockGhzText.setText(`${(snap?.throughputGhz ?? 1).toFixed(1)}GHz`);
      this.clockGhzText.setColor(isOverclock ? "#fef08a" : isUrgent ? "#fb7185" : "#22d3ee");
    }
    updatePackets(dt) {
      for (let i = this.activePackets.length - 1; i >= 0; i--) {
        const p = this.activePackets[i];
        p.progress += dt * p.speed;
        if (p.progress >= 1) {
          p.container.destroy();
          p.trailGfx.destroy();
          this.activePackets.splice(i, 1);
          continue;
        }
        const pos = this.samplePolyline(p.points, p.progress);
        p.container.setPosition(pos.x, pos.y);
        p.trailGfx.clear();
        const tailStart = Math.max(0, p.progress - 0.22);
        const steps = 6;
        for (let s = 0; s < steps; s++) {
          const tt = import_phaser.default.Math.Linear(tailStart, p.progress, s / steps);
          const tp = this.samplePolyline(p.points, tt);
          p.trailGfx.fillStyle(p.color, s / steps * 0.55);
          p.trailGfx.fillCircle(tp.x, tp.y, 3 + s / steps * 4);
        }
      }
    }
    updateOverclockStreaks(dt, overclock) {
      this.streakGfx.clear();
      if (overclock) {
        this.overclockTimer += dt;
        if (this.overclockTimer > 0.14) {
          this.overclockTimer = 0;
          this.spawnOverclockStreak();
        }
      }
      for (let i = this.overclockStreaks.length - 1; i >= 0; i--) {
        const st = this.overclockStreaks[i];
        st.progress += dt * st.speed;
        if (st.progress >= 1.15) {
          this.overclockStreaks.splice(i, 1);
          continue;
        }
        const head = Math.min(1, st.progress);
        const tail = Math.max(0, st.progress - 0.24);
        const p1 = this.samplePolyline(st.points, tail);
        const p2 = this.samplePolyline(st.points, head);
        this.streakGfx.lineStyle(4, st.color, 0.85);
        this.streakGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
        this.streakGfx.fillStyle(16777215, 0.95);
        this.streakGfx.fillCircle(p2.x, p2.y, 4);
      }
    }
    drawGlitchFlash(dt) {
      this.glitchGfx.clear();
      if (this.glitchFlashAlpha <= 0) return;
      const w = this.scale.width;
      const h = this.scale.height;
      this.glitchGfx.fillStyle(16096779, this.glitchFlashAlpha * 0.34);
      this.glitchGfx.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        const bandY = (i * 137 + Math.floor(this.animTime * 900)) % Math.max(1, h);
        const bandH = 6 + i % 3 * 8;
        this.glitchGfx.fillStyle(16498468, this.glitchFlashAlpha * 0.55);
        this.glitchGfx.fillRect(0, bandY, w, bandH);
      }
      this.glitchFlashAlpha = Math.max(0, this.glitchFlashAlpha - dt * 2.4);
    }
  };

  // src/ui/overlay.ts
  var OverlayController = class {
    constructor(sim, onProgressSave) {
      this.sim = sim;
      this.onProgressSave = onProgressSave;
      this.populateGlossary();
      this.bindDomEvents();
      this.bindSimEvents();
      this.updateMuteLabel();
    }
    sim;
    onProgressSave;
    selectedStage = 1;
    toastTimeout = null;
    glossaryWasPaused = false;
    // DOM references
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    hudStageLabel = document.getElementById("hud-stage-label");
    hudStageName = document.getElementById("hud-stage-name");
    hudScore = document.getElementById("hud-score");
    hudGhz = document.getElementById("hud-ghz");
    hudStreak = document.getElementById("hud-streak");
    hudStreakPill = document.getElementById("hud-streak-pill");
    hudClockPill = document.getElementById("hud-clock-pill");
    hudProgress = document.getElementById("hud-progress");
    directivePhase = document.getElementById("directive-phase");
    directiveText = document.getElementById("directive-text");
    pipelineSlots = document.getElementById("pipeline-slots");
    specialActions = document.getElementById("special-actions");
    toastBanner = document.getElementById("toast-banner");
    titleOverlay = document.getElementById("title-overlay");
    titleHighscore = document.getElementById("title-highscore");
    titleStageSelect = document.getElementById("title-stage-select");
    conceptModal = document.getElementById("concept-modal");
    conceptTag = document.getElementById("concept-tag");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptRealworld = document.getElementById("concept-realworld");
    summaryModal = document.getElementById("summary-modal");
    summaryTag = document.getElementById("summary-tag");
    summaryTitle = document.getElementById("summary-title");
    summaryBody = document.getElementById("summary-body");
    summaryScore = document.getElementById("summary-score");
    summaryGhz = document.getElementById("summary-ghz");
    summaryStalls = document.getElementById("summary-stalls");
    summaryOverclocks = document.getElementById("summary-overclocks");
    summaryRealworld = document.getElementById("summary-realworld");
    btnSummaryNext = document.getElementById("btn-summary-next");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    btnMute = document.getElementById("btn-mute");
    setHighScoreDisplay(highScore, bestGhz) {
      this.titleHighscore.textContent = `Best Score: ${highScore} \u2022 Peak Speed: ${bestGhz.toFixed(1)} GHz`;
    }
    populateGlossary() {
      this.glossaryList.innerHTML = GLOSSARY.map(
        (entry) => `
      <div class="glossary-item">
        <div class="glossary-term">${entry.term}</div>
        <div class="glossary-def">${entry.definition}</div>
      </div>`
      ).join("");
    }
    bindDomEvents() {
      this.titleStageSelect.querySelectorAll(".stage-pill-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          sound.play("click");
          const num = Number(btn.dataset.stage || "1");
          this.selectedStage = num;
          this.titleStageSelect.querySelectorAll(".stage-pill-btn").forEach((b) => b.classList.remove("selected"));
          btn.classList.add("selected");
        });
      });
      document.getElementById("btn-start")?.addEventListener("click", () => {
        sound.unlockAndStartBgm();
        sound.play("click");
        this.titleOverlay.classList.add("hidden");
        this.sim.startStage(this.selectedStage, this.selectedStage === 1);
      });
      document.getElementById("btn-concept-ok")?.addEventListener("click", () => {
        sound.unlockAndStartBgm();
        sound.play("click");
        this.sim.dismissConcept();
      });
      this.btnSummaryNext.addEventListener("click", () => {
        sound.play("click");
        this.summaryModal.classList.add("hidden");
        const snap = this.sim.getSnapshot();
        if (snap.stage < 3) {
          this.sim.startStage(snap.stage + 1, false);
        } else {
          this.sim.startStage(1, true);
        }
      });
      document.getElementById("btn-summary-replay")?.addEventListener("click", () => {
        sound.play("click");
        this.summaryModal.classList.add("hidden");
        const snap = this.sim.getSnapshot();
        this.sim.startStage(snap.stage, false);
      });
      const openGlossary = () => {
        sound.play("click");
        this.glossaryWasPaused = this.sim.getSnapshot().paused;
        this.sim.setPaused(true);
        this.glossaryModal.classList.remove("hidden");
      };
      const closeGlossary = () => {
        sound.play("click");
        this.glossaryModal.classList.add("hidden");
        if (!this.glossaryWasPaused) {
          this.sim.setPaused(false);
        }
      };
      document.getElementById("btn-glossary")?.addEventListener("click", openGlossary);
      document.getElementById("btn-title-glossary")?.addEventListener("click", openGlossary);
      document.getElementById("btn-glossary-close")?.addEventListener("click", closeGlossary);
      this.btnMute.addEventListener("click", () => {
        sound.unlockAndStartBgm();
        sound.toggleMute();
        this.updateMuteLabel();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          sound.toggleMute();
          this.updateMuteLabel();
          return;
        }
        if (e.key === "Escape" && !this.glossaryModal.classList.contains("hidden")) {
          closeGlossary();
          return;
        }
        if (e.key === "Enter" || e.key === " ") {
          if (!this.conceptModal.classList.contains("hidden")) {
            e.preventDefault();
            sound.play("click");
            this.sim.dismissConcept();
            return;
          }
          if (!this.titleOverlay.classList.contains("hidden")) {
            e.preventDefault();
            sound.unlockAndStartBgm();
            sound.play("click");
            this.titleOverlay.classList.add("hidden");
            this.sim.startStage(this.selectedStage, this.selectedStage === 1);
            return;
          }
        }
      });
    }
    bindSimEvents() {
      this.sim.on("state", (snap) => this.renderState(snap));
      this.sim.on("concept", (card) => this.renderConcept(card));
      this.sim.on("toast", (t) => this.showToast(t.text, t.tone));
      this.sim.on("stage_clear", (payload) => {
        this.renderSummary(payload);
        this.onProgressSave();
      });
    }
    updateMuteLabel() {
      const muted = sound.isMuted();
      this.btnMute.textContent = muted ? "Muted" : "SFX On";
    }
    renderState(snap) {
      const isPlaying = snap.screen === "playing";
      this.titleOverlay.classList.toggle("hidden", snap.screen !== "title");
      this.hudTop.classList.toggle("hidden", !isPlaying);
      this.hudBottom.classList.toggle("hidden", !isPlaying);
      if (!isPlaying) return;
      const stageCfg = STAGES[snap.stage - 1] ?? STAGES[0];
      this.hudStageLabel.textContent = `STAGE ${snap.stage}`;
      this.hudStageName.textContent = stageCfg.shortName;
      this.hudScore.textContent = String(snap.score);
      this.hudGhz.textContent = `${snap.throughputGhz.toFixed(1)} GHz`;
      this.hudStreak.textContent = snap.overclockActive ? "OVERCLOCK!" : `${snap.streak} / 4`;
      this.hudProgress.textContent = `${snap.stepIndex} / ${snap.totalSteps}`;
      this.hudStreakPill.classList.toggle("overclock-pill", snap.overclockActive);
      this.hudClockPill.classList.toggle("overclock-pill", snap.overclockActive);
      const step = snap.activeStep;
      if (step) {
        this.directivePhase.textContent = `${step.phase} PHASE \u2022 REAL WORLD: ${stageCfg.realWorldContext.toUpperCase()}`;
        this.directiveText.textContent = step.prompt;
        if (step.pipeline) {
          this.pipelineSlots.innerHTML = `
          <span class="pipe-chip ${step.pipeline.ifSlot !== "\u2014" ? "active-fetch" : ""}">IF: ${step.pipeline.ifSlot}</span>
          <span class="pipe-chip ${step.pipeline.idSlot !== "\u2014" ? "active-decode" : ""}">ID: ${step.pipeline.idSlot}</span>
          <span class="pipe-chip ${step.pipeline.exSlot !== "\u2014" ? "active-execute" : ""}">EX: ${step.pipeline.exSlot}</span>
        `;
        }
        this.renderSpecialActions(step);
      }
    }
    renderSpecialActions(step) {
      if (step.isHazard) {
        this.specialActions.classList.remove("hidden");
        this.specialActions.innerHTML = `
        <button class="action-chip-btn hazard-fwd" id="btn-fwd-bypass" type="button">\u26A1 Forwarding Bypass (FWD)</button>
        <button class="action-chip-btn" id="btn-hazard-nop" type="button">\u23F8 Wait 1 Tick (NOP)</button>
      `;
        document.getElementById("btn-fwd-bypass")?.addEventListener("click", () => {
          sound.unlockAndStartBgm();
          this.sim.routeBus("ALU_FWD");
        });
        document.getElementById("btn-hazard-nop")?.addEventListener("click", () => {
          sound.unlockAndStartBgm();
          this.sim.resolveHazardWithWait();
        });
        return;
      }
      if (step.isBranch) {
        this.specialActions.classList.remove("hidden");
        this.specialActions.innerHTML = `
        <button class="action-chip-btn branch-taken" id="btn-branch-taken" type="button">\u21AA Predict TAKEN (Jump)</button>
        <button class="action-chip-btn branch-not" id="btn-branch-not" type="button">\u27A1 Predict NOT TAKEN (Exit)</button>
      `;
        document.getElementById("btn-branch-taken")?.addEventListener("click", () => {
          sound.unlockAndStartBgm();
          this.sim.chooseBranch("TAKEN");
        });
        document.getElementById("btn-branch-not")?.addEventListener("click", () => {
          sound.unlockAndStartBgm();
          this.sim.chooseBranch("NOT_TAKEN");
        });
        return;
      }
      this.specialActions.classList.add("hidden");
      this.specialActions.innerHTML = "";
    }
    renderConcept(card) {
      if (!card) {
        this.conceptModal.classList.add("hidden");
        return;
      }
      this.conceptTag.textContent = card.tag;
      this.conceptTitle.textContent = card.title;
      this.conceptBody.textContent = card.body;
      this.conceptRealworld.innerHTML = `<strong>Real-World Context:</strong> ${card.realWorld.replace(/^Real-World Link:\s*/i, "")}`;
      this.conceptModal.classList.remove("hidden");
    }
    renderSummary(payload) {
      this.summaryTag.textContent = payload.isFinalVictory ? "ALL 3 STAGES MASTERED!" : `STAGE ${payload.stage.stageNumber} COMPLETE`;
      this.summaryTitle.textContent = payload.isFinalVictory ? "Master CPU Conductor!" : `${payload.stage.name} Cleared!`;
      this.summaryBody.textContent = payload.isFinalVictory ? "You orchestrated Fetch-Decode-Execute, Pipelining, Data Hazard Forwarding, and Branch Prediction to triple CPU throughput!" : `Ready to upgrade the processor? Next up: ${STAGES[payload.stage.stageNumber]?.name ?? "Next Stage"}!`;
      this.summaryScore.textContent = String(payload.score);
      this.summaryGhz.textContent = `${payload.peakGhz.toFixed(1)} GHz`;
      this.summaryStalls.textContent = String(payload.stalls);
      this.summaryOverclocks.textContent = String(payload.overclockCount);
      this.summaryRealworld.innerHTML = `<strong>Real-World Impact (${payload.stage.realWorldContext}):</strong> ${payload.stage.realWorldSummary}`;
      this.btnSummaryNext.textContent = payload.isFinalVictory ? "Play Again from Stage 1" : `Unlock Stage ${payload.stage.stageNumber + 1}`;
      this.summaryModal.classList.remove("hidden");
    }
    showToast(text, tone) {
      this.toastBanner.textContent = text;
      this.toastBanner.className = tone === "info" ? "" : tone;
      this.toastBanner.classList.remove("hidden");
      if (this.toastTimeout !== null) {
        window.clearTimeout(this.toastTimeout);
      }
      this.toastTimeout = window.setTimeout(() => {
        this.toastBanner.classList.add("hidden");
      }, 2600);
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestGhz: 1,
    unlockedStage: 1
  };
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
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    void sound.preload();
    const rawSave = await loadState("ccc_save_v1", DEFAULT_SAVE);
    const saveData = {
      schemaVersion: 1,
      highScore: Number.isFinite(rawSave?.highScore) ? Number(rawSave.highScore) : 0,
      bestGhz: Number.isFinite(rawSave?.bestGhz) ? Number(rawSave.bestGhz) : 1,
      unlockedStage: Number.isFinite(rawSave?.unlockedStage) ? Number(rawSave.unlockedStage) : 1
    };
    const sim = new CpuSimulation();
    const persistProgress = () => {
      const snap = sim.getSnapshot();
      saveData.highScore = Math.max(saveData.highScore, snap.score);
      saveData.bestGhz = Math.max(saveData.bestGhz, snap.peakGhz);
      saveData.unlockedStage = Math.max(saveData.unlockedStage, Math.min(3, snap.stage + 1));
      overlay.setHighScoreDisplay(saveData.highScore, saveData.bestGhz);
      void saveState("ccc_save_v1", saveData);
    };
    const overlay = new OverlayController(sim, persistProgress);
    overlay.setHighScoreDisplay(saveData.highScore, saveData.bestGhz);
    registerAutoSave(
      () => {
        const snap = sim.getSnapshot();
        saveData.highScore = Math.max(saveData.highScore, snap.score);
        saveData.bestGhz = Math.max(saveData.bestGhz, snap.peakGhz);
        return { ccc_save_v1: saveData };
      },
      { intervalMs: 12e3 }
    );
    const cpuScene = new CpuScene(sim);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#070d1a",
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
        postBoot: (g) => {
          enableTileSpriteHardwareRepeat(g);
        }
      },
      scene: [cpuScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      sim.setPaused(true);
    });
    game.canvas?.addEventListener("webglcontextrestored", () => {
      sim.setPaused(false);
    });
    window.game = {
      get state() {
        return sim.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.update(dt);
        }
      },
      pause() {
        sim.setPaused(true);
      },
      resume() {
        sim.setPaused(false);
      },
      startStage(stageNum) {
        sim.startStage(stageNum, stageNum === 1);
      },
      routeBus(busId) {
        return sim.routeBus(busId);
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXdicnFTNy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2RhdGEvY3VycmljdWx1bS50cyIsICIuLi9zcmMvZW5naW5lL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3NjZW5lcy9DcHVTY2VuZS50cyIsICIuLi9zcmMvdWkvb3ZlcmxheS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IHNvdW5kIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBDcHVTaW11bGF0aW9uIH0gZnJvbSAnLi9lbmdpbmUvc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBDcHVTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0NwdVNjZW5lJztcbmltcG9ydCB7IFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBPdmVybGF5Q29udHJvbGxlciB9IGZyb20gJy4vdWkvb3ZlcmxheSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdEdoejogMS4wLFxuICB1bmxvY2tlZFN0YWdlOiAxLFxufTtcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgdW5rbm93biBhcyB7IHJlbmRlck5vZGVzPzogeyBnZXROb2RlPzogKGs6IHN0cmluZykgPT4gYW55IH0gfSlcbiAgICA/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJyk7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJyk7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAodGhpczogYW55LCBjdHg6IGFueSwgZ286IGFueSwgZWw6IGFueSkge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJlxuICAgICAgZi52MCA9PT0gMSAmJlxuICAgICAgZi51MSA9PT0gMSAmJlxuICAgICAgZi52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgbG9jYWwgT0ZMIGZvbnRzIHNvIENhbnZhcy9QaGFzZXIgdHlwb2dyYXBoeSByZW5kZXJzIGNyaXNwbHlcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIHByb2NlZWQgd2l0aCBmYWxsYmFjayBpZiBmb250cyBBUEkgZmFpbHNcbiAgICB9XG4gIH1cblxuICAvLyBTdGFydCBwcmVsb2FkaW5nIGF1ZGlvIGluIGJhY2tncm91bmRcbiAgdm9pZCBzb3VuZC5wcmVsb2FkKCk7XG5cbiAgLy8gSHlkcmF0ZSBwZXJzaXN0ZW50IHNhdmUgZGF0YSBzYWZlbHlcbiAgY29uc3QgcmF3U2F2ZSA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oJ2NjY19zYXZlX3YxJywgREVGQVVMVF9TQVZFKTtcbiAgY29uc3Qgc2F2ZURhdGE6IFNhdmVEYXRhID0ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3U2F2ZT8uaGlnaFNjb3JlKSA/IE51bWJlcihyYXdTYXZlLmhpZ2hTY29yZSkgOiAwLFxuICAgIGJlc3RHaHo6IE51bWJlci5pc0Zpbml0ZShyYXdTYXZlPy5iZXN0R2h6KSA/IE51bWJlcihyYXdTYXZlLmJlc3RHaHopIDogMS4wLFxuICAgIHVubG9ja2VkU3RhZ2U6IE51bWJlci5pc0Zpbml0ZShyYXdTYXZlPy51bmxvY2tlZFN0YWdlKSA/IE51bWJlcihyYXdTYXZlLnVubG9ja2VkU3RhZ2UpIDogMSxcbiAgfTtcblxuICBjb25zdCBzaW0gPSBuZXcgQ3B1U2ltdWxhdGlvbigpO1xuXG4gIGNvbnN0IHBlcnNpc3RQcm9ncmVzcyA9ICgpID0+IHtcbiAgICBjb25zdCBzbmFwID0gc2ltLmdldFNuYXBzaG90KCk7XG4gICAgc2F2ZURhdGEuaGlnaFNjb3JlID0gTWF0aC5tYXgoc2F2ZURhdGEuaGlnaFNjb3JlLCBzbmFwLnNjb3JlKTtcbiAgICBzYXZlRGF0YS5iZXN0R2h6ID0gTWF0aC5tYXgoc2F2ZURhdGEuYmVzdEdoeiwgc25hcC5wZWFrR2h6KTtcbiAgICBzYXZlRGF0YS51bmxvY2tlZFN0YWdlID0gTWF0aC5tYXgoc2F2ZURhdGEudW5sb2NrZWRTdGFnZSwgTWF0aC5taW4oMywgc25hcC5zdGFnZSArIDEpKTtcbiAgICBvdmVybGF5LnNldEhpZ2hTY29yZURpc3BsYXkoc2F2ZURhdGEuaGlnaFNjb3JlLCBzYXZlRGF0YS5iZXN0R2h6KTtcbiAgICB2b2lkIHNhdmVTdGF0ZSgnY2NjX3NhdmVfdjEnLCBzYXZlRGF0YSk7XG4gIH07XG5cbiAgY29uc3Qgb3ZlcmxheSA9IG5ldyBPdmVybGF5Q29udHJvbGxlcihzaW0sIHBlcnNpc3RQcm9ncmVzcyk7XG4gIG92ZXJsYXkuc2V0SGlnaFNjb3JlRGlzcGxheShzYXZlRGF0YS5oaWdoU2NvcmUsIHNhdmVEYXRhLmJlc3RHaHopO1xuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgKCkgPT4ge1xuICAgICAgY29uc3Qgc25hcCA9IHNpbS5nZXRTbmFwc2hvdCgpO1xuICAgICAgc2F2ZURhdGEuaGlnaFNjb3JlID0gTWF0aC5tYXgoc2F2ZURhdGEuaGlnaFNjb3JlLCBzbmFwLnNjb3JlKTtcbiAgICAgIHNhdmVEYXRhLmJlc3RHaHogPSBNYXRoLm1heChzYXZlRGF0YS5iZXN0R2h6LCBzbmFwLnBlYWtHaHopO1xuICAgICAgcmV0dXJuIHsgY2NjX3NhdmVfdjE6IHNhdmVEYXRhIH07XG4gICAgfSxcbiAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgKTtcblxuICAvLyBCb290IFBoYXNlciA0IHdpdGggcmVzcG9uc2l2ZSBTY2FsZS5SRVNJWkUgYW5kIG1pcG1hcCBmaWx0ZXJpbmdcbiAgY29uc3QgY3B1U2NlbmUgPSBuZXcgQ3B1U2NlbmUoc2ltKTtcbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzBkMWEnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IChnKSA9PiB7XG4gICAgICAgIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnKTtcbiAgICAgIH0sXG4gICAgfSxcbiAgICBzY2VuZTogW2NwdVNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gV2ViR0wgY29udGV4dCBsb3NzIHJlc2lsaWVuY2VcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICBzaW0uc2V0UGF1c2VkKHRydWUpO1xuICB9KTtcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgIHNpbS5zZXRQYXVzZWQoZmFsc2UpO1xuICB9KTtcblxuICAvLyBFeHBvc2UgdHlwZWQgd2luZG93LmdhbWUgaGFuZGxlIGZvciBkZXRlcm1pbmlzdGljIHRlc3RpbmcgJiBkZWJ1Z2dpbmdcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNpbS5nZXRTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS51cGRhdGUoZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzaW0uc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2ltLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBzdGFydFN0YWdlKHN0YWdlTnVtOiAxIHwgMiB8IDMpIHtcbiAgICAgIHNpbS5zdGFydFN0YWdlKHN0YWdlTnVtLCBzdGFnZU51bSA9PT0gMSk7XG4gICAgfSxcbiAgICByb3V0ZUJ1cyhidXNJZCkge1xuICAgICAgcmV0dXJuIHNpbS5yb3V0ZUJ1cyhidXNJZCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeE5hbWUgPVxuICB8ICd0aWNrJ1xuICB8ICdyb3V0ZSdcbiAgfCAnY29tcGxldGUnXG4gIHwgJ3N0YWxsJ1xuICB8ICdvdmVyY2xvY2snXG4gIHwgJ2JyYW5jaCdcbiAgfCAnY2xpY2snO1xuXG5jbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjMyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjY2NfYXVkaW9fbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fY2xvY2t3b3JrLm1wMycsXG4gICAgICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF90aWNrLndhdicsXG4gICAgICByb3V0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfcm91dGUud2F2JyxcbiAgICAgIGNvbXBsZXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9jb21wbGV0ZS53YXYnLFxuICAgICAgc3RhbGw6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YWxsX2dsaXRjaC53YXYnLFxuICAgICAgb3ZlcmNsb2NrOiAnYXNzZXRzL2F1ZGlvL3NmeF9vdmVyY2xvY2sud2F2JyxcbiAgICAgIGJyYW5jaDogJ2Fzc2V0cy9hdWRpby9zZnhfYnJhbmNoX2hpdC53YXYnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VpX2NsaWNrLndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMywgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShuYW1lOiBTZnhOYW1lLCByYXRlID0gMSk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChuYW1lLCB7IHJhdGUsIGppdHRlcjogbmFtZSA9PT0gJ3RpY2snID8gMC4wMiA6IDAuMDQgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3Qgc291bmQgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IHsgQ29uY2VwdENhcmQsIEdsb3NzYXJ5RW50cnksIFN0YWdlQ29uZmlnIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRDYXJkPiA9IHtcbiAgaW50cm9fZmV0Y2g6IHtcbiAgICBpZDogJ2ludHJvX2ZldGNoJyxcbiAgICB0YWc6ICdTVEVQIDEgXHUyMDIyIEZFVENIJyxcbiAgICB0aXRsZTogJ1Byb2dyYW0gQ291bnRlciAoUEMpICYgUkFNJyxcbiAgICBib2R5OlxuICAgICAgJ1RoaW5rIG9mIHRoZSBQcm9ncmFtIENvdW50ZXIgKFBDKSBsaWtlIGEgYm9va21hcmsgaW4gYSByZWNpcGUgYm9va1x1MjAxNGl0IGhvbGRzIHRoZSBleGFjdCBhZGRyZXNzIG9mIHRoZSBuZXh0IGluc3RydWN0aW9uLiBUbyBGRVRDSCBhbiBpbnN0cnVjdGlvbiwgcm91dGUgdGhlIGFkZHJlc3MgcGFja2V0IGZyb20gUEMgdG8gUkFNIChtZW1vcnkpIGFsb25nIHRoZSBnbG93aW5nIEFkZHJlc3MgQnVzIScsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1JlYWwtV29ybGQgTGluazogRXZlcnkgdGltZSB5b3Ugc2NvcmUgYSBwb2ludCBpbiBhIHZpZGVvIGdhbWUsIHRoZSBDUFUgc3RhcnRzIGJ5IGZldGNoaW5nIHRoZSBcImFkZCBzY29yZVwiIGluc3RydWN0aW9uIGZyb20gUkFNLicsXG4gIH0sXG4gIGludHJvX2RlY29kZToge1xuICAgIGlkOiAnaW50cm9fZGVjb2RlJyxcbiAgICB0YWc6ICdTVEVQIDIgXHUyMDIyIERFQ09ERScsXG4gICAgdGl0bGU6ICdDb250cm9sIFVuaXQgKENVKSAmIE9wY29kZScsXG4gICAgYm9keTpcbiAgICAgICdSQU0gaGFuZHMgYmFjayBhIGNvZGVkIGluc3RydWN0aW9uIChhbiBPcGNvZGUgbGlrZSBBREQgb3IgTE9BRCkuIFJvdXRlIGl0IHRvIHRoZSBDb250cm9sIFVuaXQgKENVKVx1MjAxNHRoZSBicmFpbnkgdHJhZmZpYyBkaXJlY3RvciBvZiB0aGUgQ1BVIHRoYXQgZGVjb2RlcyB3aGF0IHRoZSBpbnN0cnVjdGlvbiBtZWFucyBhbmQgc2lnbmFscyB3aGljaCBwYXJ0cyB0byBhY3RpdmF0ZS4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdSZWFsLVdvcmxkIExpbms6IERlY29kaW5nIGFuIG9wY29kZSB0YWtlcyBsZXNzIHRoYW4gYSBiaWxsaW9udGggb2YgYSBzZWNvbmQgb24gYSBtb2Rlcm4gcGhvbmUgb3IgbGFwdG9wIHByb2Nlc3Nvci4nLFxuICB9LFxuICBpbnRyb19leGVjdXRlOiB7XG4gICAgaWQ6ICdpbnRyb19leGVjdXRlJyxcbiAgICB0YWc6ICdTVEVQIDMgXHUyMDIyIEVYRUNVVEUnLFxuICAgIHRpdGxlOiAnUmVnaXN0ZXJzICYgVGhlIEFMVScsXG4gICAgYm9keTpcbiAgICAgICdSZWdpc3RlcnMgKFIwLCBSMSwgUjIpIGFyZSB1bHRyYS1mYXN0IG1pbmktbG9ja2VycyByaWdodCBpbnNpZGUgdGhlIENQVS4gVGhlIEFMVSAoQXJpdGhtZXRpYyBMb2dpYyBVbml0KSBpcyB0aGUgbGlnaHRuaW5nLWZhc3QgY2FsY3VsYXRvci4gUm91dGUgZGF0YSBmcm9tIFJlZ2lzdGVycyB0byB0aGUgQUxVIHRvIGNvbXB1dGUgdGhlIGFuc3dlciwgdGhlbiB3cml0ZSB0aGUgcmVzdWx0IGJhY2shJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbC1Xb3JsZCBMaW5rOiBBZGRpbmcgY29pbnMsIGNhbGN1bGF0aW5nIHBoeXNpY3MganVtcHMsIGFuZCBibGVuZGluZyBwaXhlbCBjb2xvcnMgYWxsIGhhcHBlbiBpbnNpZGUgdGhlIEFMVS4nLFxuICB9LFxuICBpbnRyb19jbG9jazoge1xuICAgIGlkOiAnaW50cm9fY2xvY2snLFxuICAgIHRhZzogJ0xJVkUgQ0xPQ0sgVElDSyEnLFxuICAgIHRpdGxlOiAnQ2xvY2sgUmh5dGhtLCBTdGFsbHMgJiBPdmVyY2xvY2snLFxuICAgIGJvZHk6XG4gICAgICAnR3JlYXQgam9iIGNvbXBsZXRpbmcgeW91ciBmaXJzdCBmdWxsIEZldGNoIFx1MjE5MiBEZWNvZGUgXHUyMTkyIEV4ZWN1dGUgY3ljbGUhIE5vdyB0aGUgbGl2ZSBDbG9jayBNZXRyb25vbWUgc3RhcnRzIHRpY2tpbmcuIFJvdXRlIGVhY2ggcGFja2V0IGJlZm9yZSB0aGUgcmluZyBjbG9zZXM6IHdyb25nIHJvdXRlcyBvciBtaXNzZWQgdGlja3MgY2F1c2UgYW4gYW1iZXIgQ2xvY2sgU3RhbGwsIHdoaWxlIDQgY2xlYW4gdGlja3MgaW4gYSByb3cgdHJpZ2dlciBPVkVSQ0xPQ0sgQk9PU1QhJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbC1Xb3JsZCBMaW5rOiBBIDMuMCBHSHogQ1BVIHRpY2tzIDMgYmlsbGlvbiB0aW1lcyBldmVyeSBzZWNvbmQgdG8ga2VlcCBldmVyeSBjb21wb25lbnQgbW92aW5nIGluIHN5bmMuJyxcbiAgfSxcbiAgaW50cm9fcGlwZWxpbmluZzoge1xuICAgIGlkOiAnaW50cm9fcGlwZWxpbmluZycsXG4gICAgdGFnOiAnU1RBR0UgMiBcdTIwMjIgUElQRUxJTklORycsXG4gICAgdGl0bGU6ICdBc3NlbWJseS1MaW5lIFBpcGVsaW5pbmcnLFxuICAgIGJvZHk6XG4gICAgICAnV2h5IHdhaXQgZm9yIG9uZSBpbnN0cnVjdGlvbiB0byBmaW5pc2ggYmVmb3JlIHN0YXJ0aW5nIHRoZSBuZXh0PyBQaXBlbGluaW5nIHJ1bnMgRmV0Y2gsIERlY29kZSwgYW5kIEV4ZWN1dGUgYXQgdGhlIHNhbWUgdGltZVx1MjAxNGxpa2UgYSBjYXIgd2FzaCB3aGVyZSBvbmUgY2FyIGlzIHJpbnNlZCB3aGlsZSB0aGUgbmV4dCBpcyBzb2FwZWQhIFdhdGNoIHRoZSBwaXBlbGluZSB0cmFja2VyIGF0IHRoZSBib3R0b20uJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbC1Xb3JsZCBMaW5rOiBSZW5kZXJpbmcgYSBzbW9vdGggNjAgRlBTIGdhbWUgZnJhbWUgcmVxdWlyZXMgcGlwZWxpbmluZyBtaWxsaW9ucyBvZiBwaXhlbCBjYWxjdWxhdGlvbnMgaW4gcGFyYWxsZWwuJyxcbiAgfSxcbiAgaW50cm9faGF6YXJkOiB7XG4gICAgaWQ6ICdpbnRyb19oYXphcmQnLFxuICAgIHRhZzogJ1dBUk5JTkcgXHUyMDIyIERBVEEgSEFaQVJEJyxcbiAgICB0aXRsZTogJ0RhdGEgSGF6YXJkICYgRm9yd2FyZGluZyBCeXBhc3MnLFxuICAgIGJvZHk6XG4gICAgICAnV2F0Y2ggb3V0ISBUaGUgbmV4dCBpbnN0cnVjdGlvbiBuZWVkcyBSMCwgYnV0IHRoZSBwcmV2aW91cyBpbnN0cnVjdGlvbiBKVVNUIGZpbmlzaGVkIGNvbXB1dGluZyBSMCBpbiB0aGUgQUxVIGFuZCBoYXNuXFwndCBzYXZlZCBpdCB0byBSZWdpc3RlcnMgeWV0ISBUYXAgdGhlIGdvbGRlbiBGT1JXQVJESU5HIEJZUEFTUyAoRldEKSB0byBzZW5kIHRoZSBBTFUgYW5zd2VyIHN0cmFpZ2h0IGJhY2sgaW50byB0aGUgQUxVIHdpdGhvdXQgc3RhbGxpbmchJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbC1Xb3JsZCBMaW5rOiBSZWFsIENQVXMgdXNlIFwib3BlcmFuZCBmb3J3YXJkaW5nXCIgd2lyZXMgdG8gcHJldmVudCBzbG93ZG93bnMgZHVyaW5nIGJhY2stdG8tYmFjayBtYXRoIHN0ZXBzLicsXG4gIH0sXG4gIGludHJvX2JyYW5jaDoge1xuICAgIGlkOiAnaW50cm9fYnJhbmNoJyxcbiAgICB0YWc6ICdTVEFHRSAzIFx1MjAyMiBCUkFOQ0ggUFJFRElDVElPTicsXG4gICAgdGl0bGU6ICdCcmFuY2ggUHJlZGljdG9yICgzXHUwMEQ3IFRocm91Z2hwdXQhKScsXG4gICAgYm9keTpcbiAgICAgICdDb25kaXRpb25hbCBqdW1wcyAobGlrZSBcImlmIGxvb3AgaXNuXFwndCBkb25lLCBqdW1wIGJhY2tcIikgY2FuIGZyZWV6ZSBhIHBpcGVsaW5lIHdoaWxlIHdhaXRpbmcgdG8gc2VlIHdoaWNoIHdheSB0byBnby4gVGhlIEJyYW5jaCBQcmVkaWN0b3IgZ3Vlc3NlcyBUQUtFTiBvciBOT1QgVEFLRU4gdXNpbmcgcmVjZW50IGhpc3Rvcnkgc28gdGhlIENQVSBrZWVwcyBmbHlpbmcgYXQgM1x1MDBENyBzcGVlZCEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdSZWFsLVdvcmxkIExpbms6IE1vZGVybiBDUFVzIHByZWRpY3QgYnJhbmNoZXMgd2l0aCBvdmVyIDk1JSBhY2N1cmFjeSB3aGlsZSB0cmFja2luZyBwbGF5ZXIgaW5wdXQsIEFJIHBhdGhzLCBhbmQgbG9vcHMuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWTogR2xvc3NhcnlFbnRyeVtdID0gW1xuICB7XG4gICAgdGVybTogJ0NQVSAoQ2VudHJhbCBQcm9jZXNzaW5nIFVuaXQpJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1RoZSBtYWluIHByb2Nlc3NvciBjaGlwIGluc2lkZSBhIGNvbXB1dGVyLCBwaG9uZSwgb3IgY29uc29sZSB0aGF0IHJ1bnMgcHJvZ3JhbXMgYnkgcmVwZWF0aW5nIEZldGNoLCBEZWNvZGUsIGFuZCBFeGVjdXRlIG1pbGxpb25zIG9yIGJpbGxpb25zIG9mIHRpbWVzIHBlciBzZWNvbmQuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdDbG9jayBDeWNsZSAmIEhlcnR6IChHSHopJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0Egc3RlYWR5IGVsZWN0cm9uaWMgaGVhcnRiZWF0IHRoYXQga2VlcHMgYWxsIHBhcnRzIG9mIHRoZSBDUFUgaW4gc3RlcC4gMSBHSHogbWVhbnMgMSBiaWxsaW9uIGNsb2NrIHRpY2tzIGV2ZXJ5IHNpbmdsZSBzZWNvbmQhJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdCdXMnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSBoaWdod2F5IG9mIG1pY3Jvc2NvcGljIGNvcHBlci9zaWxpY29uIHdpcmVzIHRoYXQgY2FycmllcyBlbGVjdHJpY2FsIGRhdGEgcGFja2V0cyAoMHMgYW5kIDFzKSBiZXR3ZWVuIENQVSBjb21wb25lbnRzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnUHJvZ3JhbSBDb3VudGVyIChQQyknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSBzcGVjaWFsIGNvdW50ZXIgdGhhdCBob2xkcyB0aGUgbWVtb3J5IGFkZHJlc3Mgb2YgdGhlIG5leHQgaW5zdHJ1Y3Rpb24gdG8gZmV0Y2ggZnJvbSBSQU1cdTIwMTRsaWtlIGEgYm9va21hcmsgaW4gYSByZWNpcGUuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdSQU0gKFJhbmRvbSBBY2Nlc3MgTWVtb3J5KScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUaGUgY29tcHV0ZXJcXCdzIGZhc3Qgd29ya3NwYWNlIG1lbW9yeSB3aGVyZSBydW5uaW5nIHByb2dyYW1zIGFuZCBpbnN0cnVjdGlvbnMgd2FpdCB0byBiZSBmZXRjaGVkIGJ5IHRoZSBDUFUuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdDb250cm9sIFVuaXQgKENVKSAmIE9wY29kZScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUaGUgQ29udHJvbCBVbml0IHJlYWRzIGFuIGluc3RydWN0aW9uXFwncyBPcGNvZGUgKG9wZXJhdGlvbiBjb2RlIGxpa2UgQURELCBMT0FELCBvciBCTkUpIGFuZCBzZW5kcyBjb250cm9sIHNpZ25hbHMgdG8gdGVsbCB0aGUgQ1BVIHdoYXQgdG8gZG8uJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdSZWdpc3RlcnMgKFIwLCBSMSwgUjIpJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1RpbnksIHN1cGVyLWZhc3Qgc3RvcmFnZSBzbG90cyBidWlsdCBkaXJlY3RseSBpbnNpZGUgdGhlIENQVSB0byBob2xkIG51bWJlcnMgY3VycmVudGx5IGJlaW5nIHdvcmtlZCBvbi4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0FMVSAoQXJpdGhtZXRpYyBMb2dpYyBVbml0KScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUaGUgQ1BVXFwncyBjYWxjdWxhdG9yISBJdCBwZXJmb3JtcyBtYXRoIChBREQsIFNVQiwgTVVMKSBhbmQgbG9naWMgY29tcGFyaXNvbnMgKGdyZWF0ZXIgdGhhbiwgZXF1YWwgdG8pLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQ2xvY2sgU3RhbGwnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSB3YXN0ZWQgY2xvY2sgdGljayB3aGVyZSB0aGUgQ1BVIGhhcyB0byBwYXVzZSBiZWNhdXNlIGRhdGEgd2FzblxcJ3QgcmVhZHkgb3IgdG9vayB0aGUgd3Jvbmcgcm91dGUsIGxvd2VyaW5nIHRocm91Z2hwdXQuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdQaXBlbGluaW5nJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1J1bm5pbmcgbXVsdGlwbGUgaW5zdHJ1Y3Rpb25zIGF0IG9uY2UgaW4gYW4gYXNzZW1ibHkgbGluZVx1MjAxNGZldGNoaW5nIG9uZSwgZGVjb2RpbmcgYW5vdGhlciwgYW5kIGV4ZWN1dGluZyBhIHRoaXJkIHNpbXVsdGFuZW91c2x5LicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRGF0YSBIYXphcmQgJiBGb3J3YXJkaW5nJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgRGF0YSBIYXphcmQgaGFwcGVucyB3aGVuIGFuIGluc3RydWN0aW9uIG5lZWRzIGEgcmVzdWx0IHRoYXQgaGFzblxcJ3QgYmVlbiBzYXZlZCB0byBSZWdpc3RlcnMgeWV0LiBGb3J3YXJkaW5nIHNlbmRzIHRoZSByZXN1bHQgZGlyZWN0bHkgZnJvbSB0aGUgQUxVIG91dHB1dCBiYWNrIHRvIHRoZSBBTFUgaW5wdXQhJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdCcmFuY2ggUHJlZGljdGlvbicsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdHdWVzc2luZyB3aGV0aGVyIGFuIElGL0xPT1AgYnJhbmNoIHdpbGwganVtcCAoVEFLRU4pIG9yIGNvbnRpbnVlIHN0cmFpZ2h0IChOT1QgVEFLRU4pIHNvIHRoZSBwaXBlbGluZSBzdGF5cyBmdWxsIGF0IHRyaXBsZSBzcGVlZC4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFNUQUdFUzogU3RhZ2VDb25maWdbXSA9IFtcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBTVEFHRSAxOiBTSU5HTEUtQ1lDTEUgQkFTSUNTIChJbmNsdWRlcyBJbnRlcmFjdGl2ZSBUdXRvcmlhbClcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgc3RhZ2VOdW1iZXI6IDEsXG4gICAgbmFtZTogJ1NpbmdsZS1DeWNsZSBCYXNpY3MnLFxuICAgIHNob3J0TmFtZTogJ1NpbmdsZS1DeWNsZScsXG4gICAgcmVhbFdvcmxkQ29udGV4dDogJ0NhbGN1bGF0aW5nIGEgR2FtZSBTY29yZScsXG4gICAgcmVhbFdvcmxkU3VtbWFyeTpcbiAgICAgICdZb3UganVzdCByYW4gYSBjb21wbGV0ZSBzY29yZS1jYWxjdWxhdGlvbiBwcm9ncmFtISBFdmVyeSBjb2luIHBpY2t1cCBvciBoaWdoLXNjb3JlIHVwZGF0ZSBpbiBhIHJlYWwgZ2FtZSB1c2VzIHRoaXMgZXhhY3QgRmV0Y2ggXHUyMTkyIERlY29kZSBcdTIxOTIgRXhlY3V0ZSBsb29wLicsXG4gICAgYmFzZVRpY2tTZWNvbmRzOiA0LjAsXG4gICAgYmFzZUdoejogMS4wLFxuICAgIGludHJvQ29uY2VwdElkOiAnaW50cm9fZmV0Y2gnLFxuICAgIGluaXRpYWxSZWdpc3RlcnM6IHsgUjA6IDEwLCBSMTogNSwgUjI6IDIgfSxcbiAgICBpbml0aWFsUGM6ICcweDAwJyxcbiAgICBzdGVwczogW1xuICAgICAgLy8gLS0tIFR1dG9yaWFsIEluc3RydWN0aW9uIDE6IEFERCBSMCwgUjEgKDEwICsgNSA9IDE1KSAtLS1cbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMV90MScsXG4gICAgICAgIHBoYXNlOiAnRkVUQ0gnLFxuICAgICAgICBpbnN0cnVjdGlvbkxhYmVsOiAnQUREIFIwLCBSMScsXG4gICAgICAgIHNvdXJjZTogJ1BDJyxcbiAgICAgICAgdGFyZ2V0OiAnUkFNJyxcbiAgICAgICAgYnVzSWQ6ICdQQ19SQU0nLFxuICAgICAgICBwYWNrZXRMYWJlbDogJ0FERFIgMHgwMCcsXG4gICAgICAgIHByb21wdDogJ1RVVE9SSUFMIDEvNDogVGFwIFJBTSAob3IgdGhlIGFtYmVyIGJ1cyBzd2l0Y2gpIHRvIHNlbmQgYWRkcmVzcyAweDAwIGZyb20gUEMgXHUyMTkyIFJBTSEnLFxuICAgICAgICBpc1R1dG9yaWFsU3RlcDogdHJ1ZSxcbiAgICAgICAgcGlwZWxpbmU6IHsgaWZTbG90OiAnRkVUQ0ggMHgwMCcsIGlkU2xvdDogJ1x1MjAxNCcsIGV4U2xvdDogJ1x1MjAxNCcgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczFfdDInLFxuICAgICAgICBwaGFzZTogJ0RFQ09ERScsXG4gICAgICAgIGluc3RydWN0aW9uTGFiZWw6ICdBREQgUjAsIFIxJyxcbiAgICAgICAgc291cmNlOiAnUkFNJyxcbiAgICAgICAgdGFyZ2V0OiAnQ1UnLFxuICAgICAgICBidXNJZDogJ1JBTV9DVScsXG4gICAgICAgIHBhY2tldExhYmVsOiAnT1A6IEFERCcsXG4gICAgICAgIHByb21wdDogJ1RVVE9SSUFMIDIvNDogVGFwIENvbnRyb2wgVW5pdCAoQ1UpIHRvIGRlY29kZSB0aGUgQUREIGluc3RydWN0aW9uIGZyb20gUkFNIScsXG4gICAgICAgIGNvbmNlcHRJZDogJ2ludHJvX2RlY29kZScsXG4gICAgICAgIGlzVHV0b3JpYWxTdGVwOiB0cnVlLFxuICAgICAgICBwaXBlbGluZTogeyBpZlNsb3Q6ICdcdTIwMTQnLCBpZFNsb3Q6ICdBREQgUjAsUjEnLCBleFNsb3Q6ICdcdTIwMTQnIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MxX3QzJyxcbiAgICAgICAgcGhhc2U6ICdFWEVDVVRFJyxcbiAgICAgICAgaW5zdHJ1Y3Rpb25MYWJlbDogJ0FERCBSMCwgUjEnLFxuICAgICAgICBzb3VyY2U6ICdSRUcnLFxuICAgICAgICB0YXJnZXQ6ICdBTFUnLFxuICAgICAgICBidXNJZDogJ1JFR19BTFUnLFxuICAgICAgICBwYWNrZXRMYWJlbDogJzEwICsgNScsXG4gICAgICAgIHByb21wdDogJ1RVVE9SSUFMIDMvNDogVGFwIEFMVSB0byBzZW5kIG9wZXJhbmRzIChSMD0xMCwgUjE9NSkgZnJvbSBSZWdpc3RlcnMgdG8gdGhlIEFMVSEnLFxuICAgICAgICBjb25jZXB0SWQ6ICdpbnRyb19leGVjdXRlJyxcbiAgICAgICAgaXNUdXRvcmlhbFN0ZXA6IHRydWUsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ1x1MjAxNCcsIGlkU2xvdDogJ1x1MjAxNCcsIGV4U2xvdDogJzEwICsgNScgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczFfdDQnLFxuICAgICAgICBwaGFzZTogJ1dSSVRFQkFDSycsXG4gICAgICAgIGluc3RydWN0aW9uTGFiZWw6ICdBREQgUjAsIFIxJyxcbiAgICAgICAgc291cmNlOiAnQUxVJyxcbiAgICAgICAgdGFyZ2V0OiAnUkVHJyxcbiAgICAgICAgYnVzSWQ6ICdBTFVfUkVHJyxcbiAgICAgICAgcGFja2V0TGFiZWw6ICdSMCA9IDE1JyxcbiAgICAgICAgcHJvbXB0OiAnVFVUT1JJQUwgNC80OiBUYXAgUmVnaXN0ZXJzIChSRUcpIHRvIHdyaXRlIHRoZSBhbnN3ZXIgKDE1KSBiYWNrIGludG8gUjAhJyxcbiAgICAgICAgaXNUdXRvcmlhbFN0ZXA6IHRydWUsXG4gICAgICAgIHJlZ2lzdGVyRWZmZWN0OiB7IFIwOiAxNSB9LFxuICAgICAgICBwY0FmdGVyOiAnMHgwMScsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ1x1MjAxNCcsIGlkU2xvdDogJ1x1MjAxNCcsIGV4U2xvdDogJ1dSSVRFIFIwPTE1JyB9LFxuICAgICAgfSxcblxuICAgICAgLy8gLS0tIExpdmUgQ2xvY2sgSW5zdHJ1Y3Rpb24gMjogTVVMIFIwLCBSMiAoMTUgKiAyID0gMzApIC0tLVxuICAgICAge1xuICAgICAgICBpZDogJ3MxXzJhJyxcbiAgICAgICAgcGhhc2U6ICdGRVRDSCcsXG4gICAgICAgIGluc3RydWN0aW9uTGFiZWw6ICdNVUwgUjAsIFIyJyxcbiAgICAgICAgc291cmNlOiAnUEMnLFxuICAgICAgICB0YXJnZXQ6ICdSQU0nLFxuICAgICAgICBidXNJZDogJ1BDX1JBTScsXG4gICAgICAgIHBhY2tldExhYmVsOiAnQUREUiAweDAxJyxcbiAgICAgICAgcHJvbXB0OiAnRkVUQ0g6IFJvdXRlIGFkZHJlc3MgMHgwMSBmcm9tIFBDIFx1MjE5MiBSQU0gYmVmb3JlIHRoZSBjbG9jayB0aWNrIGNsb3NlcyEnLFxuICAgICAgICBjb25jZXB0SWQ6ICdpbnRyb19jbG9jaycsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ0ZFVENIIDB4MDEnLCBpZFNsb3Q6ICdcdTIwMTQnLCBleFNsb3Q6ICdcdTIwMTQnIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MxXzJiJyxcbiAgICAgICAgcGhhc2U6ICdERUNPREUnLFxuICAgICAgICBpbnN0cnVjdGlvbkxhYmVsOiAnTVVMIFIwLCBSMicsXG4gICAgICAgIHNvdXJjZTogJ1JBTScsXG4gICAgICAgIHRhcmdldDogJ0NVJyxcbiAgICAgICAgYnVzSWQ6ICdSQU1fQ1UnLFxuICAgICAgICBwYWNrZXRMYWJlbDogJ09QOiBNVUwnLFxuICAgICAgICBwcm9tcHQ6ICdERUNPREU6IFJvdXRlIG9wY29kZSBNVUwgZnJvbSBSQU0gXHUyMTkyIENVIScsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ1x1MjAxNCcsIGlkU2xvdDogJ01VTCBSMCxSMicsIGV4U2xvdDogJ1x1MjAxNCcgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczFfMmMnLFxuICAgICAgICBwaGFzZTogJ0VYRUNVVEUnLFxuICAgICAgICBpbnN0cnVjdGlvbkxhYmVsOiAnTVVMIFIwLCBSMicsXG4gICAgICAgIHNvdXJjZTogJ1JFRycsXG4gICAgICAgIHRhcmdldDogJ0FMVScsXG4gICAgICAgIGJ1c0lkOiAnUkVHX0FMVScsXG4gICAgICAgIHBhY2tldExhYmVsOiAnMTUgXHUwMEQ3IDInLFxuICAgICAgICBwcm9tcHQ6ICdFWEVDVVRFOiBSb3V0ZSBSMCAoMTUpICYgUjIgKDIpIGZyb20gUkVHIFx1MjE5MiBBTFUhJyxcbiAgICAgICAgcGlwZWxpbmU6IHsgaWZTbG90OiAnXHUyMDE0JywgaWRTbG90OiAnXHUyMDE0JywgZXhTbG90OiAnMTUgXHUwMEQ3IDInIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MxXzJkJyxcbiAgICAgICAgcGhhc2U6ICdXUklURUJBQ0snLFxuICAgICAgICBpbnN0cnVjdGlvbkxhYmVsOiAnTVVMIFIwLCBSMicsXG4gICAgICAgIHNvdXJjZTogJ0FMVScsXG4gICAgICAgIHRhcmdldDogJ1JFRycsXG4gICAgICAgIGJ1c0lkOiAnQUxVX1JFRycsXG4gICAgICAgIHBhY2tldExhYmVsOiAnUjAgPSAzMCcsXG4gICAgICAgIHByb21wdDogJ1dSSVRFLUJBQ0s6IFJvdXRlIGNvbWJvIHNjb3JlICgzMCkgZnJvbSBBTFUgXHUyMTkyIFJFRyEnLFxuICAgICAgICByZWdpc3RlckVmZmVjdDogeyBSMDogMzAgfSxcbiAgICAgICAgcGNBZnRlcjogJzB4MDInLFxuICAgICAgICBwaXBlbGluZTogeyBpZlNsb3Q6ICdcdTIwMTQnLCBpZFNsb3Q6ICdcdTIwMTQnLCBleFNsb3Q6ICdXUklURSBSMD0zMCcgfSxcbiAgICAgIH0sXG5cbiAgICAgIC8vIC0tLSBMaXZlIENsb2NrIEluc3RydWN0aW9uIDM6IEFERCBSMSwgUjAgKDUgKyAzMCA9IDM1KSAtLS1cbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMV8zYScsXG4gICAgICAgIHBoYXNlOiAnRkVUQ0gnLFxuICAgICAgICBpbnN0cnVjdGlvbkxhYmVsOiAnQUREIFIxLCBSMCcsXG4gICAgICAgIHNvdXJjZTogJ1BDJyxcbiAgICAgICAgdGFyZ2V0OiAnUkFNJyxcbiAgICAgICAgYnVzSWQ6ICdQQ19SQU0nLFxuICAgICAgICBwYWNrZXRMYWJlbDogJ0FERFIgMHgwMicsXG4gICAgICAgIHByb21wdDogJ0ZFVENIOiBSb3V0ZSBhZGRyZXNzIDB4MDIgZnJvbSBQQyBcdTIxOTIgUkFNIScsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ0ZFVENIIDB4MDInLCBpZFNsb3Q6ICdcdTIwMTQnLCBleFNsb3Q6ICdcdTIwMTQnIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MxXzNiJyxcbiAgICAgICAgcGhhc2U6ICdERUNPREUnLFxuICAgICAgICBpbnN0cnVjdGlvbkxhYmVsOiAnQUREIFIxLCBSMCcsXG4gICAgICAgIHNvdXJjZTogJ1JBTScsXG4gICAgICAgIHRhcmdldDogJ0NVJyxcbiAgICAgICAgYnVzSWQ6ICdSQU1fQ1UnLFxuICAgICAgICBwYWNrZXRMYWJlbDogJ09QOiBBREQnLFxuICAgICAgICBwcm9tcHQ6ICdERUNPREU6IFJvdXRlIG9wY29kZSBBREQgZnJvbSBSQU0gXHUyMTkyIENVIScsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ1x1MjAxNCcsIGlkU2xvdDogJ0FERCBSMSxSMCcsIGV4U2xvdDogJ1x1MjAxNCcgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczFfM2MnLFxuICAgICAgICBwaGFzZTogJ0VYRUNVVEUnLFxuICAgICAgICBpbnN0cnVjdGlvbkxhYmVsOiAnQUREIFIxLCBSMCcsXG4gICAgICAgIHNvdXJjZTogJ1JFRycsXG4gICAgICAgIHRhcmdldDogJ0FMVScsXG4gICAgICAgIGJ1c0lkOiAnUkVHX0FMVScsXG4gICAgICAgIHBhY2tldExhYmVsOiAnNSArIDMwJyxcbiAgICAgICAgcHJvbXB0OiAnRVhFQ1VURTogUm91dGUgUjEgKDUpICYgUjAgKDMwKSBmcm9tIFJFRyBcdTIxOTIgQUxVIScsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ1x1MjAxNCcsIGlkU2xvdDogJ1x1MjAxNCcsIGV4U2xvdDogJzUgKyAzMCcgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczFfM2QnLFxuICAgICAgICBwaGFzZTogJ1dSSVRFQkFDSycsXG4gICAgICAgIGluc3RydWN0aW9uTGFiZWw6ICdBREQgUjEsIFIwJyxcbiAgICAgICAgc291cmNlOiAnQUxVJyxcbiAgICAgICAgdGFyZ2V0OiAnUkVHJyxcbiAgICAgICAgYnVzSWQ6ICdBTFVfUkVHJyxcbiAgICAgICAgcGFja2V0TGFiZWw6ICdSMSA9IDM1JyxcbiAgICAgICAgcHJvbXB0OiAnV1JJVEUtQkFDSzogUm91dGUgZmluYWwgaGlnaCBzY29yZSAoMzUpIGZyb20gQUxVIFx1MjE5MiBSRUchJyxcbiAgICAgICAgcmVnaXN0ZXJFZmZlY3Q6IHsgUjE6IDM1IH0sXG4gICAgICAgIHBjQWZ0ZXI6ICcweDAzJyxcbiAgICAgICAgcGlwZWxpbmU6IHsgaWZTbG90OiAnXHUyMDE0JywgaWRTbG90OiAnXHUyMDE0JywgZXhTbG90OiAnV1JJVEUgUjE9MzUnIH0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBTVEFHRSAyOiBQSVBFTElOSU5HICYgREFUQSBIQVpBUkRTXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIHN0YWdlTnVtYmVyOiAyLFxuICAgIG5hbWU6ICdQaXBlbGluaW5nICYgSGF6YXJkcycsXG4gICAgc2hvcnROYW1lOiAnUGlwZWxpbmluZycsXG4gICAgcmVhbFdvcmxkQ29udGV4dDogJ1JlbmRlcmluZyBhIDYwIEZQUyBGcmFtZScsXG4gICAgcmVhbFdvcmxkU3VtbWFyeTpcbiAgICAgICdBd2Vzb21lIHBpcGVsaW5pbmchIEJ5IG92ZXJsYXBwaW5nIEZldGNoLCBEZWNvZGUsIGFuZCBFeGVjdXRlXHUyMDE0YW5kIHVzaW5nIEFMVSBGb3J3YXJkaW5nIHRvIGRvZGdlIERhdGEgSGF6YXJkc1x1MjAxNHlvdSBkb3VibGVkIENQVSB0aHJvdWdocHV0IGp1c3QgbGlrZSBhIHJlYWwgZ3JhcGhpY3MgcGlwZWxpbmUuJyxcbiAgICBiYXNlVGlja1NlY29uZHM6IDMuNCxcbiAgICBiYXNlR2h6OiAyLjAsXG4gICAgaW50cm9Db25jZXB0SWQ6ICdpbnRyb19waXBlbGluaW5nJyxcbiAgICBpbml0aWFsUmVnaXN0ZXJzOiB7IFIwOiA4LCBSMTogNCwgUjI6IDMgfSxcbiAgICBpbml0aWFsUGM6ICcweDEwJyxcbiAgICBzdGVwczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3MyXzEnLFxuICAgICAgICBwaGFzZTogJ0ZFVENIJyxcbiAgICAgICAgaW5zdHJ1Y3Rpb25MYWJlbDogJ0FERCBSMCwgNCcsXG4gICAgICAgIHNvdXJjZTogJ1BDJyxcbiAgICAgICAgdGFyZ2V0OiAnUkFNJyxcbiAgICAgICAgYnVzSWQ6ICdQQ19SQU0nLFxuICAgICAgICBwYWNrZXRMYWJlbDogJ1BYIDB4MTAnLFxuICAgICAgICBwcm9tcHQ6ICdQSVBFTElORSBGSUxMOiBSb3V0ZSBQQyBcdTIxOTIgUkFNIHRvIGZldGNoIHBpeGVsIHNoYWRlciAjMSAoQUREIFIwLCA0KSEnLFxuICAgICAgICBwaXBlbGluZTogeyBpZlNsb3Q6ICdBREQgUjAsNCcsIGlkU2xvdDogJ1x1MjAxNCcsIGV4U2xvdDogJ1x1MjAxNCcgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczJfMicsXG4gICAgICAgIHBoYXNlOiAnREVDT0RFJyxcbiAgICAgICAgaW5zdHJ1Y3Rpb25MYWJlbDogJ0FERCBSMCwgNCB8IFNVQiBSMSwgUjAnLFxuICAgICAgICBzb3VyY2U6ICdSQU0nLFxuICAgICAgICB0YXJnZXQ6ICdDVScsXG4gICAgICAgIGJ1c0lkOiAnUkFNX0NVJyxcbiAgICAgICAgcGFja2V0TGFiZWw6ICdPUDogQUREJyxcbiAgICAgICAgcHJvbXB0OiAnUElQRUxJTkUgQUNUSVZFOiBEZWNvZGUgQUREIFIwLDQgKFJBTSBcdTIxOTIgQ1UpIHdoaWxlIG5leHQgaW5zdHJ1Y3Rpb24gcXVldWVzIScsXG4gICAgICAgIHBjQWZ0ZXI6ICcweDExJyxcbiAgICAgICAgcGlwZWxpbmU6IHsgaWZTbG90OiAnU1VCIFIxLFIwJywgaWRTbG90OiAnQUREIFIwLDQnLCBleFNsb3Q6ICdcdTIwMTQnIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MyXzMnLFxuICAgICAgICBwaGFzZTogJ0VYRUNVVEUnLFxuICAgICAgICBpbnN0cnVjdGlvbkxhYmVsOiAnQUREIFIwLCA0JyxcbiAgICAgICAgc291cmNlOiAnUkVHJyxcbiAgICAgICAgdGFyZ2V0OiAnQUxVJyxcbiAgICAgICAgYnVzSWQ6ICdSRUdfQUxVJyxcbiAgICAgICAgcGFja2V0TGFiZWw6ICc4ICsgNCcsXG4gICAgICAgIHByb21wdDogJ0VYRUNVVEU6IFNlbmQgUjAgKDgpICsgNCBmcm9tIFJFRyBcdTIxOTIgQUxVIHdoaWxlIFNVQiBSMSxSMCBkZWNvZGVzIScsXG4gICAgICAgIHJlZ2lzdGVyRWZmZWN0OiB7IFIwOiAxMiB9LFxuICAgICAgICBwY0FmdGVyOiAnMHgxMicsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ01VTCBSMiwyJywgaWRTbG90OiAnU1VCIFIxLFIwJywgZXhTbG90OiAnQUREIFIwPTEyJyB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMl80JyxcbiAgICAgICAgcGhhc2U6ICdIQVpBUkQnLFxuICAgICAgICBpbnN0cnVjdGlvbkxhYmVsOiAnU1VCIFIxLCBSMCAoTmVlZHMgUjAhKScsXG4gICAgICAgIHNvdXJjZTogJ0FMVScsXG4gICAgICAgIHRhcmdldDogJ0FMVScsXG4gICAgICAgIGJ1c0lkOiAnQUxVX0ZXRCcsXG4gICAgICAgIHBhY2tldExhYmVsOiAnRldEIFIwPTEyJyxcbiAgICAgICAgcHJvbXB0OiAnREFUQSBIQVpBUkQhIFNVQiBSMSxSMCBuZWVkcyBSMD0xMiByaWdodCBub3cgXHUyMDE0IHRhcCBGT1JXQVJESU5HIEJZUEFTUyAoRldEKSEnLFxuICAgICAgICBjb25jZXB0SWQ6ICdpbnRyb19oYXphcmQnLFxuICAgICAgICBpc0hhemFyZDogdHJ1ZSxcbiAgICAgICAgaGF6YXJkRGV0YWlsOiAnU1VCIFIxLFIwIG5lZWRzIFIwPTEyIGJlZm9yZSBXcml0ZS1CYWNrIGZpbmlzaGVzIScsXG4gICAgICAgIHJlZ2lzdGVyRWZmZWN0OiB7IFIxOiA4IH0sXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ01VTCBSMiwyJywgaWRTbG90OiAnU1RPUkUgUFgnLCBleFNsb3Q6ICdGV0QgMTItND04JyB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMl81JyxcbiAgICAgICAgcGhhc2U6ICdXUklURUJBQ0snLFxuICAgICAgICBpbnN0cnVjdGlvbkxhYmVsOiAnU1VCIFIxLCBSMCcsXG4gICAgICAgIHNvdXJjZTogJ0FMVScsXG4gICAgICAgIHRhcmdldDogJ1JFRycsXG4gICAgICAgIGJ1c0lkOiAnQUxVX1JFRycsXG4gICAgICAgIHBhY2tldExhYmVsOiAnUjEgPSA4JyxcbiAgICAgICAgcHJvbXB0OiAnV1JJVEUtQkFDSzogUm91dGUgZm9yd2FyZGVkIHJlc3VsdCAoUjE9OCkgZnJvbSBBTFUgXHUyMTkyIFJFRyEnLFxuICAgICAgICBwY0FmdGVyOiAnMHgxMycsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ0FERCBSMixSMScsIGlkU2xvdDogJ01VTCBSMiwyJywgZXhTbG90OiAnV1JJVEUgUjE9OCcgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczJfNicsXG4gICAgICAgIHBoYXNlOiAnREVDT0RFJyxcbiAgICAgICAgaW5zdHJ1Y3Rpb25MYWJlbDogJ01VTCBSMiwgMicsXG4gICAgICAgIHNvdXJjZTogJ1JBTScsXG4gICAgICAgIHRhcmdldDogJ0NVJyxcbiAgICAgICAgYnVzSWQ6ICdSQU1fQ1UnLFxuICAgICAgICBwYWNrZXRMYWJlbDogJ09QOiBNVUwnLFxuICAgICAgICBwcm9tcHQ6ICdERUNPREU6IFJvdXRlIG5leHQgZnJhbWUgaW5zdHJ1Y3Rpb24gKE1VTCBSMiwgMikgZnJvbSBSQU0gXHUyMTkyIENVIScsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ0FERCBSMixSMScsIGlkU2xvdDogJ01VTCBSMiwyJywgZXhTbG90OiAnXHUyMDE0JyB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMl83JyxcbiAgICAgICAgcGhhc2U6ICdFWEVDVVRFJyxcbiAgICAgICAgaW5zdHJ1Y3Rpb25MYWJlbDogJ01VTCBSMiwgMicsXG4gICAgICAgIHNvdXJjZTogJ1JFRycsXG4gICAgICAgIHRhcmdldDogJ0FMVScsXG4gICAgICAgIGJ1c0lkOiAnUkVHX0FMVScsXG4gICAgICAgIHBhY2tldExhYmVsOiAnMyBcdTAwRDcgMicsXG4gICAgICAgIHByb21wdDogJ0VYRUNVVEU6IFJvdXRlIFIyICgzKSBcdTAwRDcgMiBmcm9tIFJFRyBcdTIxOTIgQUxVIScsXG4gICAgICAgIHJlZ2lzdGVyRWZmZWN0OiB7IFIyOiA2IH0sXG4gICAgICAgIHBjQWZ0ZXI6ICcweDE0JyxcbiAgICAgICAgcGlwZWxpbmU6IHsgaWZTbG90OiAnUkVOREVSJywgaWRTbG90OiAnQUREIFIyLFIxJywgZXhTbG90OiAnTVVMIFIyPTYnIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MyXzgnLFxuICAgICAgICBwaGFzZTogJ0hBWkFSRCcsXG4gICAgICAgIGluc3RydWN0aW9uTGFiZWw6ICdBREQgUjIsIFIxIChOZWVkcyBSMiEpJyxcbiAgICAgICAgc291cmNlOiAnQUxVJyxcbiAgICAgICAgdGFyZ2V0OiAnQUxVJyxcbiAgICAgICAgYnVzSWQ6ICdBTFVfRldEJyxcbiAgICAgICAgcGFja2V0TGFiZWw6ICdGV0QgUjI9NicsXG4gICAgICAgIHByb21wdDogJ0RBVEEgSEFaQVJEISBBREQgUjIsUjEgbmVlZHMgUjI9NiByaWdodCBub3cgXHUyMDE0IHRhcCBGT1JXQVJESU5HIEJZUEFTUyAoRldEKSEnLFxuICAgICAgICBpc0hhemFyZDogdHJ1ZSxcbiAgICAgICAgaGF6YXJkRGV0YWlsOiAnQUREIFIyLFIxIG5lZWRzIFIyPTYgc3RyYWlnaHQgZnJvbSBBTFUgb3V0cHV0IScsXG4gICAgICAgIHJlZ2lzdGVyRWZmZWN0OiB7IFIyOiAxNCB9LFxuICAgICAgICBwaXBlbGluZTogeyBpZlNsb3Q6ICdGUkFNRSBPSycsIGlkU2xvdDogJ1JFTkRFUicsIGV4U2xvdDogJ0ZXRCA2Kzg9MTQnIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MyXzknLFxuICAgICAgICBwaGFzZTogJ1dSSVRFQkFDSycsXG4gICAgICAgIGluc3RydWN0aW9uTGFiZWw6ICdBREQgUjIsIFIxJyxcbiAgICAgICAgc291cmNlOiAnQUxVJyxcbiAgICAgICAgdGFyZ2V0OiAnUkVHJyxcbiAgICAgICAgYnVzSWQ6ICdBTFVfUkVHJyxcbiAgICAgICAgcGFja2V0TGFiZWw6ICdSMiA9IDE0JyxcbiAgICAgICAgcHJvbXB0OiAnV1JJVEUtQkFDSzogUm91dGUgZmluYWwgcGl4ZWwgYnJpZ2h0bmVzcyAoUjI9MTQpIGZyb20gQUxVIFx1MjE5MiBSRUchJyxcbiAgICAgICAgcGNBZnRlcjogJzB4MTUnLFxuICAgICAgICBwaXBlbGluZTogeyBpZlNsb3Q6ICdET05FJywgaWRTbG90OiAnRE9ORScsIGV4U2xvdDogJ1dSSVRFIFIyPTE0JyB9LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gU1RBR0UgMzogQlJBTkNIIFBSRURJQ1RJT04gKDN4IFRocm91Z2hwdXQhKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBzdGFnZU51bWJlcjogMyxcbiAgICBuYW1lOiAnQnJhbmNoIFByZWRpY3Rpb24nLFxuICAgIHNob3J0TmFtZTogJ0JyYW5jaGluZycsXG4gICAgcmVhbFdvcmxkQ29udGV4dDogJ1ByZWRpY3RpbmcgUGxheWVyIE1vdmVtZW50JyxcbiAgICByZWFsV29ybGRTdW1tYXJ5OlxuICAgICAgJ01hc3RlciBDb25kdWN0b3IhIFlvdSBjb21iaW5lZCBGZXRjaC1EZWNvZGUtRXhlY3V0ZSwgUGlwZWxpbmluZywgRm9yd2FyZGluZywgYW5kIEJyYW5jaCBQcmVkaWN0aW9uIHRvIHRyaXBsZSBDUFUgdGhyb3VnaHB1dFx1MjAxNGp1c3QgbGlrZSByZWFsIG1vZGVybiBwcm9jZXNzb3JzIScsXG4gICAgYmFzZVRpY2tTZWNvbmRzOiAzLjMsXG4gICAgYmFzZUdoejogMy4wLFxuICAgIGludHJvQ29uY2VwdElkOiAnaW50cm9fYnJhbmNoJyxcbiAgICBpbml0aWFsUmVnaXN0ZXJzOiB7IFIwOiAzLCBSMTogMSwgUjI6IDEwIH0sXG4gICAgaW5pdGlhbFBjOiAnMHgyMCcsXG4gICAgc3RlcHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzM18xJyxcbiAgICAgICAgcGhhc2U6ICdGRVRDSCcsXG4gICAgICAgIGluc3RydWN0aW9uTGFiZWw6ICdTVUIgUjAsIDEnLFxuICAgICAgICBzb3VyY2U6ICdQQycsXG4gICAgICAgIHRhcmdldDogJ1JBTScsXG4gICAgICAgIGJ1c0lkOiAnUENfUkFNJyxcbiAgICAgICAgcGFja2V0TGFiZWw6ICdMT09QIDB4MjAnLFxuICAgICAgICBwcm9tcHQ6ICdGRVRDSDogUm91dGUgUEMgXHUyMTkyIFJBTSB0byBsb2FkIHRoZSBtb3ZlbWVudCBsb29wIGluc3RydWN0aW9uIScsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ1NVQiBSMCwxJywgaWRTbG90OiAnXHUyMDE0JywgZXhTbG90OiAnXHUyMDE0JyB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzM18yJyxcbiAgICAgICAgcGhhc2U6ICdFWEVDVVRFJyxcbiAgICAgICAgaW5zdHJ1Y3Rpb25MYWJlbDogJ1NVQiBSMCwgMScsXG4gICAgICAgIHNvdXJjZTogJ1JFRycsXG4gICAgICAgIHRhcmdldDogJ0FMVScsXG4gICAgICAgIGJ1c0lkOiAnUkVHX0FMVScsXG4gICAgICAgIHBhY2tldExhYmVsOiAnUjA6IDMgXHUyMTkyIDInLFxuICAgICAgICBwcm9tcHQ6ICdFWEVDVVRFOiBSb3V0ZSBSMCAoMykgLSAxIGZyb20gUkVHIFx1MjE5MiBBTFUgd2hpbGUgQk5FIExPT1AgZW50ZXJzIERlY29kZSEnLFxuICAgICAgICByZWdpc3RlckVmZmVjdDogeyBSMDogMiB9LFxuICAgICAgICBwY0FmdGVyOiAnMHgyMScsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ0FERCBSMiw1JywgaWRTbG90OiAnQk5FIExPT1AnLCBleFNsb3Q6ICdSMCA9IDInIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MzXzMnLFxuICAgICAgICBwaGFzZTogJ0JSQU5DSCcsXG4gICAgICAgIGluc3RydWN0aW9uTGFiZWw6ICdCTkUgTE9PUCAoUjAgXHUyMjYwIDA/KScsXG4gICAgICAgIHNvdXJjZTogJ0JQJyxcbiAgICAgICAgdGFyZ2V0OiAnUEMnLFxuICAgICAgICBidXNJZDogJ0JQX1BDJyxcbiAgICAgICAgcGFja2V0TGFiZWw6ICdQUkVEOiBUQUtFTicsXG4gICAgICAgIHByb21wdDogJ0JSQU5DSCBQUkVESUNUT1I6IExvb3AgY291bnRlciBSMCA9IDIgKG5vdCB6ZXJvKSAmIGhpc3RvcnkgaXMgVCwgVCwgVC4gUHJlZGljdCEnLFxuICAgICAgICBpc0JyYW5jaDogdHJ1ZSxcbiAgICAgICAgYnJhbmNoSGludDogJ0hpc3Rvcnk6IFRBS0VOIFx1MDBENzMgXHUyMDIyIENvdW50ZXIgUjAgPSAyIChcdTIyNjAgMCknLFxuICAgICAgICBjb3JyZWN0QnJhbmNoOiAnVEFLRU4nLFxuICAgICAgICBwY0FmdGVyOiAnMHgyMCcsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ1NQRUMgMHgyMCcsIGlkU2xvdDogJ0JORSBMT09QJywgZXhTbG90OiAnM1x1MDBENyBTUEVFRCcgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczNfNCcsXG4gICAgICAgIHBoYXNlOiAnREVDT0RFJyxcbiAgICAgICAgaW5zdHJ1Y3Rpb25MYWJlbDogJ0FERCBSMiwgNScsXG4gICAgICAgIHNvdXJjZTogJ1JBTScsXG4gICAgICAgIHRhcmdldDogJ0NVJyxcbiAgICAgICAgYnVzSWQ6ICdSQU1fQ1UnLFxuICAgICAgICBwYWNrZXRMYWJlbDogJ09QOiBBREQnLFxuICAgICAgICBwcm9tcHQ6ICdTUEVDVUxBVElWRSBISVQhIFJvdXRlIFJBTSBcdTIxOTIgQ1UgdG8gZGVjb2RlIHRoZSBwcmVkaWN0ZWQgbG9vcCBib2R5IScsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ1NVQiBSMCwxJywgaWRTbG90OiAnQUREIFIyLDUnLCBleFNsb3Q6ICdKVU1QIE9LJyB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzM181JyxcbiAgICAgICAgcGhhc2U6ICdFWEVDVVRFJyxcbiAgICAgICAgaW5zdHJ1Y3Rpb25MYWJlbDogJ0FERCBSMiwgNScsXG4gICAgICAgIHNvdXJjZTogJ1JFRycsXG4gICAgICAgIHRhcmdldDogJ0FMVScsXG4gICAgICAgIGJ1c0lkOiAnUkVHX0FMVScsXG4gICAgICAgIHBhY2tldExhYmVsOiAnMTAgKyA1JyxcbiAgICAgICAgcHJvbXB0OiAnRVhFQ1VURTogUm91dGUgUjIgKDEwKSArIDUgZnJvbSBSRUcgXHUyMTkyIEFMVSEnLFxuICAgICAgICByZWdpc3RlckVmZmVjdDogeyBSMjogMTUsIFIwOiAxIH0sXG4gICAgICAgIHBjQWZ0ZXI6ICcweDIxJyxcbiAgICAgICAgcGlwZWxpbmU6IHsgaWZTbG90OiAnQk5FIExPT1AnLCBpZFNsb3Q6ICdTVUIgUjAsMScsIGV4U2xvdDogJ1IyID0gMTUnIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MzXzYnLFxuICAgICAgICBwaGFzZTogJ0hBWkFSRCcsXG4gICAgICAgIGluc3RydWN0aW9uTGFiZWw6ICdBREQgUjIsIFIxIChOZWVkcyBSMiEpJyxcbiAgICAgICAgc291cmNlOiAnQUxVJyxcbiAgICAgICAgdGFyZ2V0OiAnQUxVJyxcbiAgICAgICAgYnVzSWQ6ICdBTFVfRldEJyxcbiAgICAgICAgcGFja2V0TGFiZWw6ICdGV0QgUjI9MTUnLFxuICAgICAgICBwcm9tcHQ6ICdEQVRBIEhBWkFSRCBpbiB0aGUgbG9vcCEgVGFwIEZPUldBUkRJTkcgQllQQVNTIChGV0QpIHRvIHJldXNlIFIyPTE1IScsXG4gICAgICAgIGlzSGF6YXJkOiB0cnVlLFxuICAgICAgICBoYXphcmREZXRhaWw6ICdOZXh0IG1vdmVtZW50IHN0ZXAgbmVlZHMgUjI9MTUgcmlnaHQgYXdheSEnLFxuICAgICAgICByZWdpc3RlckVmZmVjdDogeyBSMjogMTYsIFIwOiAwIH0sXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ0JORSBMT09QJywgaWRTbG90OiAnV1JJVEUgUjInLCBleFNsb3Q6ICdGV0QgMTUrMT0xNicgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczNfNycsXG4gICAgICAgIHBoYXNlOiAnQlJBTkNIJyxcbiAgICAgICAgaW5zdHJ1Y3Rpb25MYWJlbDogJ0JORSBMT09QIChSMCBcdTIyNjAgMD8pJyxcbiAgICAgICAgc291cmNlOiAnQlAnLFxuICAgICAgICB0YXJnZXQ6ICdQQycsXG4gICAgICAgIGJ1c0lkOiAnQlBfUEMnLFxuICAgICAgICBwYWNrZXRMYWJlbDogJ1BSRUQ6IEVYSVQnLFxuICAgICAgICBwcm9tcHQ6ICdCUkFOQ0ggUFJFRElDVE9SOiBDb3VudGVyIFIwIGp1c3QgaGl0IDAhIFNob3VsZCB0aGUgbG9vcCBqdW1wIG9yIGV4aXQ/JyxcbiAgICAgICAgaXNCcmFuY2g6IHRydWUsXG4gICAgICAgIGJyYW5jaEhpbnQ6ICdDb3VudGVyIFIwID0gMCEgQ29uZGl0aW9uIChSMCBcdTIyNjAgMCkgaXMgRkFMU0UnLFxuICAgICAgICBjb3JyZWN0QnJhbmNoOiAnTk9UX1RBS0VOJyxcbiAgICAgICAgcGNBZnRlcjogJzB4MjInLFxuICAgICAgICBwaXBlbGluZTogeyBpZlNsb3Q6ICdFWElUIDB4MjInLCBpZFNsb3Q6ICdCTkUgTE9PUCcsIGV4U2xvdDogJ1IwID09IDAnIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MzXzgnLFxuICAgICAgICBwaGFzZTogJ1dSSVRFQkFDSycsXG4gICAgICAgIGluc3RydWN0aW9uTGFiZWw6ICdTVE9SRSBQT1MgUjInLFxuICAgICAgICBzb3VyY2U6ICdBTFUnLFxuICAgICAgICB0YXJnZXQ6ICdSRUcnLFxuICAgICAgICBidXNJZDogJ0FMVV9SRUcnLFxuICAgICAgICBwYWNrZXRMYWJlbDogJ1BPUyA9IDE2JyxcbiAgICAgICAgcHJvbXB0OiAnRklOQUwgV1JJVEUtQkFDSzogUm91dGUgZmluYWwgcGxheWVyIHBvc2l0aW9uICgxNikgZnJvbSBBTFUgXHUyMTkyIFJFRyEnLFxuICAgICAgICBwY0FmdGVyOiAnMHgyMycsXG4gICAgICAgIHBpcGVsaW5lOiB7IGlmU2xvdDogJ0RPTkUnLCBpZFNsb3Q6ICdET05FJywgZXhTbG90OiAnU1RPUkUgMTYnIH0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBDT05DRVBUUywgU1RBR0VTIH0gZnJvbSAnLi4vZGF0YS9jdXJyaWN1bHVtJztcbmltcG9ydCB7XG4gIEJ1c0lkLFxuICBDb25jZXB0Q2FyZCxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIE5vZGVJZCxcbiAgUm91dGVTdGVwLFxuICBTY3JlZW5TdGF0ZSxcbiAgU3RhZ2VDb25maWcsXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTaW1FdmVudHMge1xuICBzdGF0ZTogKHNuYXBzaG90OiBHYW1lU3RhdGVTbmFwc2hvdCkgPT4gdm9pZDtcbiAgY29uY2VwdDogKGNhcmQ6IENvbmNlcHRDYXJkIHwgbnVsbCkgPT4gdm9pZDtcbiAgcGFja2V0OiAocGF5bG9hZDoge1xuICAgIGJ1c0lkOiBCdXNJZDtcbiAgICBsYWJlbDogc3RyaW5nO1xuICAgIG92ZXJjbG9jazogYm9vbGVhbjtcbiAgICBwaGFzZTogUm91dGVTdGVwWydwaGFzZSddO1xuICB9KSA9PiB2b2lkO1xuICBzdGFsbDogKHBheWxvYWQ6IHsgcmVhc29uOiBzdHJpbmc7IGJ1c0lkPzogQnVzSWQgfSkgPT4gdm9pZDtcbiAgb3ZlcmNsb2NrOiAocGF5bG9hZDogeyBhY3RpdmU6IGJvb2xlYW4gfSkgPT4gdm9pZDtcbiAgdGlja19wdWxzZTogKHBheWxvYWQ6IHsgY2xvY2tUaWNrczogbnVtYmVyIH0pID0+IHZvaWQ7XG4gIHRvYXN0OiAocGF5bG9hZDogeyB0ZXh0OiBzdHJpbmc7IHRvbmU6ICdpbmZvJyB8ICdzdGFsbCcgfCAnb3ZlcmNsb2NrJyB9KSA9PiB2b2lkO1xuICBzdGFnZV9jbGVhcjogKHBheWxvYWQ6IHtcbiAgICBzdGFnZTogU3RhZ2VDb25maWc7XG4gICAgaXNGaW5hbFZpY3Rvcnk6IGJvb2xlYW47XG4gICAgc2NvcmU6IG51bWJlcjtcbiAgICBwZWFrR2h6OiBudW1iZXI7XG4gICAgc3RhbGxzOiBudW1iZXI7XG4gICAgb3ZlcmNsb2NrQ291bnQ6IG51bWJlcjtcbiAgfSkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIENwdVNpbXVsYXRpb24gZXh0ZW5kcyBFdmVudEVtaXR0ZXI8U2ltRXZlbnRzPiB7XG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc3RhZ2VJbmRleCA9IDA7IC8vIDAsIDEsIDJcbiAgcHJpdmF0ZSBzdGVwSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzdGFnZVNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7XG4gIHByaXZhdGUgY2xvY2tUaW1lciA9IDA7XG4gIHByaXZhdGUgY2xvY2tUaWNrcyA9IDA7XG4gIHByaXZhdGUgbGFzdFF1YXJ0ZXJUaWNrID0gLTE7XG4gIHByaXZhdGUgc3RhbGxzID0gMDtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIG92ZXJjbG9ja0FjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIG92ZXJjbG9ja1N0ZXBzTGVmdCA9IDA7XG4gIHByaXZhdGUgb3ZlcmNsb2NrQ291bnQgPSAwO1xuICBwcml2YXRlIHBlYWtHaHogPSAxLjA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgYWN0aXZlQ29uY2VwdElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzdGFsbEZyZWV6ZVJlbWFpbmluZyA9IDA7XG4gIHByaXZhdGUgc2VlbkNvbmNlcHRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG5cbiAgcHJpdmF0ZSByZWdpc3RlcnM6IHsgUjA6IG51bWJlcjsgUjE6IG51bWJlcjsgUjI6IG51bWJlciB9ID0geyBSMDogMTAsIFIxOiA1LCBSMjogMiB9O1xuICBwcml2YXRlIHBjVmFsdWUgPSAnMHgwMCc7XG5cbiAgZ2V0Q3VycmVudFN0YWdlKCk6IFN0YWdlQ29uZmlnIHtcbiAgICByZXR1cm4gU1RBR0VTW3RoaXMuc3RhZ2VJbmRleF0gPz8gU1RBR0VTWzBdO1xuICB9XG5cbiAgZ2V0QWN0aXZlU3RlcCgpOiBSb3V0ZVN0ZXAgfCBudWxsIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIG51bGw7XG4gICAgY29uc3Qgc3RhZ2UgPSB0aGlzLmdldEN1cnJlbnRTdGFnZSgpO1xuICAgIHJldHVybiBzdGFnZS5zdGVwc1t0aGlzLnN0ZXBJbmRleF0gPz8gbnVsbDtcbiAgfVxuXG4gIGdldFRocm91Z2hwdXRHaHooKTogbnVtYmVyIHtcbiAgICBjb25zdCBzdGFnZSA9IHRoaXMuZ2V0Q3VycmVudFN0YWdlKCk7XG4gICAgaWYgKHRoaXMuc3RhbGxGcmVlemVSZW1haW5pbmcgPiAwKSB7XG4gICAgICByZXR1cm4gTWF0aC5tYXgoMC40LCBOdW1iZXIoKHN0YWdlLmJhc2VHaHogKiAwLjQ1KS50b0ZpeGVkKDEpKSk7XG4gICAgfVxuICAgIGNvbnN0IG9jQm9udXMgPSB0aGlzLm92ZXJjbG9ja0FjdGl2ZSA/IDEuMiA6IDA7XG4gICAgY29uc3Qgc3RyZWFrQm9udXMgPSBNYXRoLm1pbigwLjYsIHRoaXMuc3RyZWFrICogMC4xMik7XG4gICAgcmV0dXJuIE51bWJlcigoc3RhZ2UuYmFzZUdoeiArIG9jQm9udXMgKyBzdHJlYWtCb251cykudG9GaXhlZCgxKSk7XG4gIH1cblxuICBnZXRUaWNrRHVyYXRpb24oKTogbnVtYmVyIHtcbiAgICBjb25zdCBzdGFnZSA9IHRoaXMuZ2V0Q3VycmVudFN0YWdlKCk7XG4gICAgcmV0dXJuIHRoaXMub3ZlcmNsb2NrQWN0aXZlID8gc3RhZ2UuYmFzZVRpY2tTZWNvbmRzICogMC44NSA6IHN0YWdlLmJhc2VUaWNrU2Vjb25kcztcbiAgfVxuXG4gIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBzdGFnZSA9IHRoaXMuZ2V0Q3VycmVudFN0YWdlKCk7XG4gICAgY29uc3Qgc3RlcCA9IHRoaXMuZ2V0QWN0aXZlU3RlcCgpO1xuICAgIGNvbnN0IGdoeiA9IHRoaXMuZ2V0VGhyb3VnaHB1dEdoeigpO1xuICAgIGlmIChnaHogPiB0aGlzLnBlYWtHaHopIHRoaXMucGVha0doeiA9IGdoejtcblxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIHN0YWdlOiBzdGFnZS5zdGFnZU51bWJlcixcbiAgICAgIHN0YWdlTmFtZTogc3RhZ2UubmFtZSxcbiAgICAgIHN0ZXBJbmRleDogdGhpcy5zdGVwSW5kZXgsXG4gICAgICB0b3RhbFN0ZXBzOiBzdGFnZS5zdGVwcy5sZW5ndGgsXG4gICAgICB0aHJvdWdocHV0R2h6OiBnaHosXG4gICAgICBwZWFrR2h6OiB0aGlzLnBlYWtHaHosXG4gICAgICBjbG9ja1Byb2dyZXNzOlxuICAgICAgICBzdGVwICYmICFzdGVwLmlzVHV0b3JpYWxTdGVwID8gTWF0aC5taW4oMSwgdGhpcy5jbG9ja1RpbWVyIC8gdGhpcy5nZXRUaWNrRHVyYXRpb24oKSkgOiAwLFxuICAgICAgY2xvY2tUaWNrczogdGhpcy5jbG9ja1RpY2tzLFxuICAgICAgc3RhbGxzOiB0aGlzLnN0YWxscyxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBvdmVyY2xvY2tBY3RpdmU6IHRoaXMub3ZlcmNsb2NrQWN0aXZlLFxuICAgICAgb3ZlcmNsb2NrQ291bnQ6IHRoaXMub3ZlcmNsb2NrQ291bnQsXG4gICAgICBwYXVzZWQ6IHRoaXMucGF1c2VkLFxuICAgICAgdHV0b3JpYWxNb2RlOiBCb29sZWFuKHN0ZXA/LmlzVHV0b3JpYWxTdGVwKSxcbiAgICAgIGFjdGl2ZUNvbmNlcHRJZDogdGhpcy5hY3RpdmVDb25jZXB0SWQsXG4gICAgICBhY3RpdmVTdGVwOiBzdGVwLFxuICAgICAgcmVnaXN0ZXJzOiB7IC4uLnRoaXMucmVnaXN0ZXJzIH0sXG4gICAgICBwY1ZhbHVlOiB0aGlzLnBjVmFsdWUsXG4gICAgICBwbGF5ZXI6IHsgeDogMC41LCB5OiAwLjUgfSxcbiAgICB9O1xuICB9XG5cbiAgZW1pdFN0YXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZW1pdCgnc3RhdGUnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcmV0dXJuVG9UaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmFjdGl2ZUNvbmNlcHRJZCA9IG51bGw7XG4gICAgdGhpcy5vdmVyY2xvY2tBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmVtaXQoJ2NvbmNlcHQnLCBudWxsKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgc3RhcnRTdGFnZShzdGFnZU51bWJlcjogMSB8IDIgfCAzLCByZXNldFRvdGFsU2NvcmUgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhZ2VJbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKFNUQUdFUy5sZW5ndGggLSAxLCBzdGFnZU51bWJlciAtIDEpKTtcbiAgICBjb25zdCBzdGFnZSA9IHRoaXMuZ2V0Q3VycmVudFN0YWdlKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zdGVwSW5kZXggPSAwO1xuICAgIGlmIChyZXNldFRvdGFsU2NvcmUpIHtcbiAgICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIH1cbiAgICB0aGlzLnN0YWdlU2NvcmUgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSAzO1xuICAgIHRoaXMuY2xvY2tUaW1lciA9IDA7XG4gICAgdGhpcy5sYXN0UXVhcnRlclRpY2sgPSAtMTtcbiAgICB0aGlzLnN0YWxscyA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMub3ZlcmNsb2NrQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5vdmVyY2xvY2tTdGVwc0xlZnQgPSAwO1xuICAgIHRoaXMub3ZlcmNsb2NrQ291bnQgPSAwO1xuICAgIHRoaXMucGVha0doeiA9IHN0YWdlLmJhc2VHaHo7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnN0YWxsRnJlZXplUmVtYWluaW5nID0gMDtcbiAgICB0aGlzLnJlZ2lzdGVycyA9IHsgLi4uc3RhZ2UuaW5pdGlhbFJlZ2lzdGVycyB9O1xuICAgIHRoaXMucGNWYWx1ZSA9IHN0YWdlLmluaXRpYWxQYztcblxuICAgIHRoaXMuZW1pdCgnb3ZlcmNsb2NrJywgeyBhY3RpdmU6IGZhbHNlIH0pO1xuXG4gICAgLy8gU2hvdyBpbnRybyBjb25jZXB0IGNhcmQgZm9yIHRoaXMgc3RhZ2UgaWYgbm90IHNlZW4geWV0IChhbHdheXMgc2hvdyBTdGFnZSAxIHR1dG9yaWFsIGludHJvIG9uIFN0YWdlIDEgc3RhcnQpXG4gICAgY29uc3QgaW50cm9JZCA9IHN0YWdlLmludHJvQ29uY2VwdElkO1xuICAgIGlmIChpbnRyb0lkICYmIChzdGFnZU51bWJlciA9PT0gMSB8fCAhdGhpcy5zZWVuQ29uY2VwdHMuaGFzKGludHJvSWQpKSkge1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdChpbnRyb0lkKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hY3RpdmVDb25jZXB0SWQgPSBudWxsO1xuICAgICAgdGhpcy5lbWl0KCdjb25jZXB0JywgbnVsbCk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIGRpc21pc3NDb25jZXB0KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hY3RpdmVDb25jZXB0SWQpIHJldHVybjtcbiAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQodGhpcy5hY3RpdmVDb25jZXB0SWQpO1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdElkID0gbnVsbDtcbiAgICB0aGlzLmNsb2NrVGltZXIgPSAwO1xuICAgIHRoaXMubGFzdFF1YXJ0ZXJUaWNrID0gLTE7XG4gICAgdGhpcy5lbWl0KCdjb25jZXB0JywgbnVsbCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHNldFBhdXNlZChwYXVzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHBhdXNlZDtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyQ29uY2VwdChjb25jZXB0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGNhcmQgPSBDT05DRVBUU1tjb25jZXB0SWRdO1xuICAgIGlmICghY2FyZCkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdElkID0gY29uY2VwdElkO1xuICAgIHRoaXMuZW1pdCgnY29uY2VwdCcsIGNhcmQpO1xuICB9XG5cbiAgdXBkYXRlKGR0U2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKGR0U2Vjb25kcyA8PSAwKSByZXR1cm47XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnBhdXNlZCB8fCB0aGlzLmFjdGl2ZUNvbmNlcHRJZCkgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMuc3RhbGxGcmVlemVSZW1haW5pbmcgPiAwKSB7XG4gICAgICB0aGlzLnN0YWxsRnJlZXplUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy5zdGFsbEZyZWV6ZVJlbWFpbmluZyAtIGR0U2Vjb25kcyk7XG4gICAgICBpZiAodGhpcy5zdGFsbEZyZWV6ZVJlbWFpbmluZyA9PT0gMCkge1xuICAgICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHN0ZXAgPSB0aGlzLmdldEFjdGl2ZVN0ZXAoKTtcbiAgICBpZiAoIXN0ZXApIHJldHVybjtcblxuICAgIC8vIEludGVyYWN0aXZlIHR1dG9yaWFsIHN0ZXBzIHdhaXQgcGF0aWVudGx5IGZvciB0aGUgcGxheWVyXG4gICAgaWYgKHN0ZXAuaXNUdXRvcmlhbFN0ZXApIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmNsb2NrVGltZXIgKz0gZHRTZWNvbmRzO1xuICAgIGNvbnN0IGR1cmF0aW9uID0gdGhpcy5nZXRUaWNrRHVyYXRpb24oKTtcbiAgICBjb25zdCBxdWFydGVyID0gTWF0aC5mbG9vcigodGhpcy5jbG9ja1RpbWVyIC8gZHVyYXRpb24pICogNCk7XG4gICAgaWYgKHF1YXJ0ZXIgPiB0aGlzLmxhc3RRdWFydGVyVGljayAmJiBxdWFydGVyIDwgNCkge1xuICAgICAgdGhpcy5sYXN0UXVhcnRlclRpY2sgPSBxdWFydGVyO1xuICAgICAgdGhpcy5jbG9ja1RpY2tzICs9IDE7XG4gICAgICB0aGlzLmVtaXQoJ3RpY2tfcHVsc2UnLCB7IGNsb2NrVGlja3M6IHRoaXMuY2xvY2tUaWNrcyB9KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5jbG9ja1RpbWVyID49IGR1cmF0aW9uKSB7XG4gICAgICB0aGlzLnRyaWdnZXJTdGFsbCgnQ0xPQ0sgU1RBTEwhIE1pc3NlZCB0aGUgY2xvY2sgdGljayBcdTIwMTQgcm91dGUgYmVmb3JlIHRoZSByaW5nIGNsb3NlcyEnKTtcbiAgICAgIHRoaXMuY2xvY2tUaW1lciA9IDA7XG4gICAgICB0aGlzLmxhc3RRdWFydGVyVGljayA9IC0xO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICAvKiogQ2FsbGVkIHdoZW4gdGhlIHBsYXllciB0YXBzIGEgQ1BVIG5vZGUgZGlyZWN0bHk7IG1hcHMgdG8gdGhlIGxvZ2ljYWwgYnVzIGZyb20gdGhlIGFjdGl2ZSBzb3VyY2UgKi9cbiAgcm91dGVUb05vZGUobm9kZUlkOiBOb2RlSWQpOiBib29sZWFuIHtcbiAgICBjb25zdCBzdGVwID0gdGhpcy5nZXRBY3RpdmVTdGVwKCk7XG4gICAgaWYgKCFzdGVwIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQgfHwgdGhpcy5hY3RpdmVDb25jZXB0SWQpIHtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3RhbGxGcmVlemVSZW1haW5pbmcgPiAwKSByZXR1cm4gZmFsc2U7XG5cbiAgICAvLyBJZiB0aGlzIGlzIGEgYnJhbmNoIHN0ZXAgYW5kIHRoZXkgdGFwcGVkIFBDIG9yIEJQLCBsZXQgdGhlbSB1c2UgdGhlIGJyYW5jaCBidXR0b25zIChvciByZW1pbmQgdGhlbSlcbiAgICBpZiAoc3RlcC5pc0JyYW5jaCkge1xuICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsIHtcbiAgICAgICAgdGV4dDogJ0Nob29zZSBQUkVESUNUIFRBS0VOIG9yIE5PVCBUQUtFTiBiZWxvdyB0byBzdGVlciB0aGUgQnJhbmNoIFByZWRpY3RvciEnLFxuICAgICAgICB0b25lOiAnaW5mbycsXG4gICAgICB9KTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGlzIGlzIGEgaGF6YXJkIHN0ZXAgYW5kIHRoZXkgdGFwcGVkIEFMVSwgdHJlYXQgYXMgRm9yd2FyZGluZyBCeXBhc3MhXG4gICAgaWYgKHN0ZXAuaXNIYXphcmQgJiYgbm9kZUlkID09PSAnQUxVJykge1xuICAgICAgcmV0dXJuIHRoaXMucm91dGVCdXMoJ0FMVV9GV0QnKTtcbiAgICB9XG5cbiAgICAvLyBNYXAgdGFyZ2V0IG5vZGUgdG8gZXhwZWN0ZWQgYnVzIGZyb20gY3VycmVudCBzb3VyY2VcbiAgICBjb25zdCBwYWlyTWFwOiBQYXJ0aWFsPFJlY29yZDxgJHtOb2RlSWR9XyR7Tm9kZUlkfWAsIEJ1c0lkPj4gPSB7XG4gICAgICBQQ19SQU06ICdQQ19SQU0nLFxuICAgICAgUkFNX0NVOiAnUkFNX0NVJyxcbiAgICAgIENVX1JFRzogJ0NVX1JFRycsXG4gICAgICBSRUdfQUxVOiAnUkVHX0FMVScsXG4gICAgICBBTFVfUkVHOiAnQUxVX1JFRycsXG4gICAgICBBTFVfQUxVOiAnQUxVX0ZXRCcsXG4gICAgICBCUF9QQzogJ0JQX1BDJyxcbiAgICB9O1xuXG4gICAgY29uc3Qga2V5ID0gYCR7c3RlcC5zb3VyY2V9XyR7bm9kZUlkfWAgYXMgYCR7Tm9kZUlkfV8ke05vZGVJZH1gO1xuICAgIGNvbnN0IG1hcHBlZEJ1cyA9IHBhaXJNYXBba2V5XTtcbiAgICBpZiAobWFwcGVkQnVzKSB7XG4gICAgICByZXR1cm4gdGhpcy5yb3V0ZUJ1cyhtYXBwZWRCdXMpO1xuICAgIH1cblxuICAgIC8vIFdyb25nIGRlc3RpbmF0aW9uIG5vZGUgLT4gdHJpZ2dlciBzdGFsbCAob3IgZ2VudGxlIGhpbnQgZHVyaW5nIHR1dG9yaWFsKVxuICAgIGlmIChzdGVwLmlzVHV0b3JpYWxTdGVwKSB7XG4gICAgICB0aGlzLmVtaXQoJ3RvYXN0Jywge1xuICAgICAgICB0ZXh0OiBgVHV0b3JpYWwgSGludDogVGFwIHRoZSBnbG93aW5nICR7c3RlcC50YXJnZXR9IGNoaXAgdG8gY29udGludWUhYCxcbiAgICAgICAgdG9uZTogJ2luZm8nLFxuICAgICAgfSk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgdGhpcy50cmlnZ2VyU3RhbGwoXG4gICAgICBgQ0xPQ0sgU1RBTEwhIFdyb25nIHJvdXRlICgke3N0ZXAuc291cmNlfSBcdTIxOTIgJHtub2RlSWR9KS4gJHtzdGVwLnBoYXNlfSBuZWVkcyAke3N0ZXAuc291cmNlfSBcdTIxOTIgJHtzdGVwLnRhcmdldH0hYFxuICAgICk7XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcm91dGVCdXMoYnVzSWQ6IEJ1c0lkKTogYm9vbGVhbiB7XG4gICAgY29uc3Qgc3RlcCA9IHRoaXMuZ2V0QWN0aXZlU3RlcCgpO1xuICAgIGlmICghc3RlcCB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkIHx8IHRoaXMuYWN0aXZlQ29uY2VwdElkKSB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIGlmICh0aGlzLnN0YWxsRnJlZXplUmVtYWluaW5nID4gMCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgaWYgKHN0ZXAuaXNCcmFuY2gpIHtcbiAgICAgIHRoaXMuZW1pdCgndG9hc3QnLCB7XG4gICAgICAgIHRleHQ6ICdVc2UgdGhlIEJyYW5jaCBQcmVkaWN0b3IgYnV0dG9ucyAoVEFLRU4gLyBOT1QgVEFLRU4pIHRvIHByZWRpY3QgdGhpcyBqdW1wIScsXG4gICAgICAgIHRvbmU6ICdpbmZvJyxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGlmIChidXNJZCA9PT0gc3RlcC5idXNJZCkge1xuICAgICAgdGhpcy5jb21wbGV0ZVN0ZXAoc3RlcCwgdHJ1ZSk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAoc3RlcC5pc1R1dG9yaWFsU3RlcCkge1xuICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsIHtcbiAgICAgICAgdGV4dDogYFR1dG9yaWFsIEhpbnQ6IEZvbGxvdyB0aGUgZ2xvd2luZyBidXMgZnJvbSAke3N0ZXAuc291cmNlfSBcdTIxOTIgJHtzdGVwLnRhcmdldH0hYCxcbiAgICAgICAgdG9uZTogJ2luZm8nLFxuICAgICAgfSk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgaWYgKHN0ZXAuaXNIYXphcmQgJiYgYnVzSWQgPT09ICdSRUdfQUxVJykge1xuICAgICAgdGhpcy50cmlnZ2VyU3RhbGwoXG4gICAgICAgICdEQVRBIEhBWkFSRCBTVEFMTCEgUmVnaXN0ZXIgdmFsdWUgaXMgc3RhbGUgXHUyMDE0IHRhcCBGT1JXQVJESU5HIEJZUEFTUyAoRldEKSEnXG4gICAgICApO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIHRoaXMudHJpZ2dlclN0YWxsKFxuICAgICAgYENMT0NLIFNUQUxMISBXcm9uZyBidXMhICR7c3RlcC5waGFzZX0gcmVxdWlyZXMgcm91dGluZyAke3N0ZXAuc291cmNlfSBcdTIxOTIgJHtzdGVwLnRhcmdldH0uYCxcbiAgICAgIGJ1c0lkXG4gICAgKTtcbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICAvKiogU2FmZSAxLXRpY2sgTk9QIHdhaXQgb3B0aW9uIGR1cmluZyBEYXRhIEhhemFyZHMgKGF2b2lkcyBnbGl0Y2ggc3RhbGwsIHJlc2V0cyBzdHJlYWspICovXG4gIHJlc29sdmVIYXphcmRXaXRoV2FpdCgpOiBib29sZWFuIHtcbiAgICBjb25zdCBzdGVwID0gdGhpcy5nZXRBY3RpdmVTdGVwKCk7XG4gICAgaWYgKCFzdGVwIHx8ICFzdGVwLmlzSGF6YXJkIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQgfHwgdGhpcy5hY3RpdmVDb25jZXB0SWQpIHtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3RhbGxGcmVlemVSZW1haW5pbmcgPiAwKSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgaWYgKHRoaXMub3ZlcmNsb2NrQWN0aXZlKSB7XG4gICAgICB0aGlzLm92ZXJjbG9ja0FjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5lbWl0KCdvdmVyY2xvY2snLCB7IGFjdGl2ZTogZmFsc2UgfSk7XG4gICAgfVxuICAgIHRoaXMuZW1pdCgndG9hc3QnLCB7XG4gICAgICB0ZXh0OiAnTk9QIEJ1YmJsZSBpbnNlcnRlZCAoKzEgdGljayBzYWZlIHdhaXQpLiBUaXA6IEZvcndhcmRpbmcgQnlwYXNzIGtlZXBzIE92ZXJjbG9jayEnLFxuICAgICAgdG9uZTogJ2luZm8nLFxuICAgIH0pO1xuICAgIHRoaXMuY29tcGxldGVTdGVwKHN0ZXAsIGZhbHNlKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIGNob29zZUJyYW5jaChjaG9pY2U6ICdUQUtFTicgfCAnTk9UX1RBS0VOJyk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHN0ZXAgPSB0aGlzLmdldEFjdGl2ZVN0ZXAoKTtcbiAgICBpZiAoIXN0ZXAgfHwgIXN0ZXAuaXNCcmFuY2ggfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCB8fCB0aGlzLmFjdGl2ZUNvbmNlcHRJZCkge1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdGFsbEZyZWV6ZVJlbWFpbmluZyA+IDApIHJldHVybiBmYWxzZTtcblxuICAgIGlmIChjaG9pY2UgPT09IHN0ZXAuY29ycmVjdEJyYW5jaCkge1xuICAgICAgdGhpcy5lbWl0KCd0b2FzdCcsIHtcbiAgICAgICAgdGV4dDogYEJSQU5DSCBQUkVESUNURUQgKCR7Y2hvaWNlLnJlcGxhY2UoJ18nLCAnICcpfSkhIFBpcGVsaW5lIHN0YXlzIGF0IDNcdTAwRDcgc3BlZWQhYCxcbiAgICAgICAgdG9uZTogJ292ZXJjbG9jaycsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuY29tcGxldGVTdGVwKHN0ZXAsIHRydWUpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgdGhpcy50cmlnZ2VyU3RhbGwoXG4gICAgICBgQlJBTkNIIE1JU1BSRURJQ1RJT04hIFBpcGVsaW5lIGZsdXNoZWQgXHUyMDE0IGNoZWNrIHRoZSBjb3VudGVyIGhpbnQgKCR7c3RlcC5icmFuY2hIaW50ID8/ICcnfSkuYCxcbiAgICAgICdCUF9QQydcbiAgICApO1xuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVTdGVwKHN0ZXA6IFJvdXRlU3RlcCwgY291bnRGb3JTdHJlYWs6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmNsb2NrVGlja3MgKz0gMTtcbiAgICB0aGlzLmNsb2NrVGltZXIgPSAwO1xuICAgIHRoaXMubGFzdFF1YXJ0ZXJUaWNrID0gLTE7XG5cbiAgICAvLyBBcHBseSByZWdpc3RlciAmIFBDIHN0YXRlIHVwZGF0ZXNcbiAgICBpZiAoc3RlcC5yZWdpc3RlckVmZmVjdCkge1xuICAgICAgdGhpcy5yZWdpc3RlcnMgPSB7IC4uLnRoaXMucmVnaXN0ZXJzLCAuLi5zdGVwLnJlZ2lzdGVyRWZmZWN0IH07XG4gICAgfVxuICAgIGlmIChzdGVwLnBjQWZ0ZXIpIHtcbiAgICAgIHRoaXMucGNWYWx1ZSA9IHN0ZXAucGNBZnRlcjtcbiAgICB9XG5cbiAgICAvLyBTY29yaW5nICYgT3ZlcmNsb2NrIHN0cmVha1xuICAgIGNvbnN0IG11bHQgPSB0aGlzLm92ZXJjbG9ja0FjdGl2ZSA/IDIgOiAxO1xuICAgIGNvbnN0IGJhc2VQb2ludHMgPSBzdGVwLmlzQnJhbmNoID8gMjUwIDogc3RlcC5pc0hhemFyZCA/IDIwMCA6IDEwMDtcbiAgICBjb25zdCBnYWluZWQgPSBiYXNlUG9pbnRzICogbXVsdDtcbiAgICB0aGlzLnNjb3JlICs9IGdhaW5lZDtcbiAgICB0aGlzLnN0YWdlU2NvcmUgKz0gZ2FpbmVkO1xuXG4gICAgaWYgKGNvdW50Rm9yU3RyZWFrICYmICFzdGVwLmlzVHV0b3JpYWxTdGVwKSB7XG4gICAgICB0aGlzLnN0cmVhayArPSAxO1xuICAgICAgaWYgKHRoaXMub3ZlcmNsb2NrQWN0aXZlKSB7XG4gICAgICAgIHRoaXMub3ZlcmNsb2NrU3RlcHNMZWZ0IC09IDE7XG4gICAgICAgIGlmICh0aGlzLm92ZXJjbG9ja1N0ZXBzTGVmdCA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5vdmVyY2xvY2tBY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICAgICAgdGhpcy5lbWl0KCdvdmVyY2xvY2snLCB7IGFjdGl2ZTogZmFsc2UgfSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zdHJlYWsgPj0gNCkge1xuICAgICAgICB0aGlzLm92ZXJjbG9ja0FjdGl2ZSA9IHRydWU7XG4gICAgICAgIHRoaXMub3ZlcmNsb2NrU3RlcHNMZWZ0ID0gNDtcbiAgICAgICAgdGhpcy5vdmVyY2xvY2tDb3VudCArPSAxO1xuICAgICAgICB0aGlzLmVtaXQoJ292ZXJjbG9jaycsIHsgYWN0aXZlOiB0cnVlIH0pO1xuICAgICAgICB0aGlzLmVtaXQoJ3RvYXN0Jywge1xuICAgICAgICAgIHRleHQ6ICdcdTI2QTEgT1ZFUkNMT0NLIEJPT1NUIEFDVElWRSEgMlx1MDBENyBTY29yZSAmIEhpZ2gtU3BlZWQgQnVzIFN0cmVha3MhJyxcbiAgICAgICAgICB0b25lOiAnb3ZlcmNsb2NrJyxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRW1pdCBwYWNrZXQgYW5pbWF0aW9uIGV2ZW50XG4gICAgdGhpcy5lbWl0KCdwYWNrZXQnLCB7XG4gICAgICBidXNJZDogc3RlcC5idXNJZCxcbiAgICAgIGxhYmVsOiBzdGVwLnBhY2tldExhYmVsLFxuICAgICAgb3ZlcmNsb2NrOiB0aGlzLm92ZXJjbG9ja0FjdGl2ZSxcbiAgICAgIHBoYXNlOiBzdGVwLnBoYXNlLFxuICAgIH0pO1xuXG4gICAgLy8gQWR2YW5jZSB0byBuZXh0IHN0ZXBcbiAgICB0aGlzLnN0ZXBJbmRleCArPSAxO1xuICAgIGNvbnN0IHN0YWdlID0gdGhpcy5nZXRDdXJyZW50U3RhZ2UoKTtcbiAgICBpZiAodGhpcy5zdGVwSW5kZXggPj0gc3RhZ2Uuc3RlcHMubGVuZ3RoKSB7XG4gICAgICBjb25zdCBpc0ZpbmFsVmljdG9yeSA9IHRoaXMuc3RhZ2VJbmRleCA+PSBTVEFHRVMubGVuZ3RoIC0gMTtcbiAgICAgIHRoaXMuc2NyZWVuID0gaXNGaW5hbFZpY3RvcnkgPyAndmljdG9yeScgOiAnc3RhZ2VfY2xlYXInO1xuICAgICAgdGhpcy5vdmVyY2xvY2tBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuZW1pdCgnb3ZlcmNsb2NrJywgeyBhY3RpdmU6IGZhbHNlIH0pO1xuICAgICAgdGhpcy5lbWl0KCdzdGFnZV9jbGVhcicsIHtcbiAgICAgICAgc3RhZ2UsXG4gICAgICAgIGlzRmluYWxWaWN0b3J5LFxuICAgICAgICBzY29yZTogdGhpcy5zdGFnZVNjb3JlLFxuICAgICAgICBwZWFrR2h6OiB0aGlzLnBlYWtHaHosXG4gICAgICAgIHN0YWxsczogdGhpcy5zdGFsbHMsXG4gICAgICAgIG92ZXJjbG9ja0NvdW50OiB0aGlzLm92ZXJjbG9ja0NvdW50LFxuICAgICAgfSk7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIHRoZSBuZXcgc3RlcCBpbnRyb2R1Y2VzIGEgbmV3IGNvbmNlcHRcbiAgICBjb25zdCBuZXh0U3RlcCA9IHN0YWdlLnN0ZXBzW3RoaXMuc3RlcEluZGV4XTtcbiAgICBpZiAobmV4dFN0ZXA/LmNvbmNlcHRJZCAmJiAhdGhpcy5zZWVuQ29uY2VwdHMuaGFzKG5leHRTdGVwLmNvbmNlcHRJZCkpIHtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHQobmV4dFN0ZXAuY29uY2VwdElkKTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyU3RhbGwocmVhc29uOiBzdHJpbmcsIGJ1c0lkPzogQnVzSWQpOiB2b2lkIHtcbiAgICB0aGlzLnN0YWxscyArPSAxO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLnN0YWxsRnJlZXplUmVtYWluaW5nID0gMC42NTtcbiAgICBpZiAodGhpcy5vdmVyY2xvY2tBY3RpdmUpIHtcbiAgICAgIHRoaXMub3ZlcmNsb2NrQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLm92ZXJjbG9ja1N0ZXBzTGVmdCA9IDA7XG4gICAgICB0aGlzLmVtaXQoJ292ZXJjbG9jaycsIHsgYWN0aXZlOiBmYWxzZSB9KTtcbiAgICB9XG4gICAgdGhpcy5lbWl0KCdzdGFsbCcsIHsgcmVhc29uLCBidXNJZCB9KTtcbiAgICB0aGlzLmVtaXQoJ3RvYXN0JywgeyB0ZXh0OiByZWFzb24sIHRvbmU6ICdzdGFsbCcgfSk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IHNvdW5kIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgQ3B1U2ltdWxhdGlvbiB9IGZyb20gJy4uL2VuZ2luZS9zaW11bGF0aW9uJztcbmltcG9ydCB7IEJ1c0lkLCBHYW1lU3RhdGVTbmFwc2hvdCwgTm9kZUlkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgTm9kZVZpc3VhbCB7XG4gIGlkOiBOb2RlSWQ7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIHN1YnRpdGxlOiBzdHJpbmc7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGhleDogc3RyaW5nO1xuICBzcHJpdGVLZXk6IHN0cmluZztcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBmcmFtZUdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBnbG93UmluZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBpY29uOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHRpdGxlVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHZhbHVlVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGhpdFpvbmU6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBCdXNEZWYge1xuICBpZDogQnVzSWQ7XG4gIGZyb206IE5vZGVJZDtcbiAgdG86IE5vZGVJZDtcbiAgbGFiZWw6IHN0cmluZztcbiAgY29sb3I6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEFjdGl2ZVBhY2tldCB7XG4gIHBvaW50czogUGhhc2VyLk1hdGguVmVjdG9yMltdO1xuICBwcm9ncmVzczogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHRyYWlsR2Z4OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG59XG5cbmludGVyZmFjZSBPdmVyY2xvY2tTdHJlYWsge1xuICBwb2ludHM6IFBoYXNlci5NYXRoLlZlY3RvcjJbXTtcbiAgcHJvZ3Jlc3M6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbn1cblxuY29uc3QgQlVTX0RFRlM6IEJ1c0RlZltdID0gW1xuICB7IGlkOiAnUENfUkFNJywgZnJvbTogJ1BDJywgdG86ICdSQU0nLCBsYWJlbDogJ0FERFIgQlVTJywgY29sb3I6IDB4ZmJiZjI0IH0sXG4gIHsgaWQ6ICdSQU1fQ1UnLCBmcm9tOiAnUkFNJywgdG86ICdDVScsIGxhYmVsOiAnSU5TVCBCVVMnLCBjb2xvcjogMHhjMDg0ZmMgfSxcbiAgeyBpZDogJ0NVX1JFRycsIGZyb206ICdDVScsIHRvOiAnUkVHJywgbGFiZWw6ICdDVFJMIEJVUycsIGNvbG9yOiAweDM4YmRmOCB9LFxuICB7IGlkOiAnUkVHX0FMVScsIGZyb206ICdSRUcnLCB0bzogJ0FMVScsIGxhYmVsOiAnREFUQSBCVVMnLCBjb2xvcjogMHgyMmQzZWUgfSxcbiAgeyBpZDogJ0FMVV9SRUcnLCBmcm9tOiAnQUxVJywgdG86ICdSRUcnLCBsYWJlbDogJ1dSSVRFIEJVUycsIGNvbG9yOiAweDM0ZDM5OSB9LFxuICB7IGlkOiAnQUxVX0ZXRCcsIGZyb206ICdBTFUnLCB0bzogJ0FMVScsIGxhYmVsOiAnRldEIEJZUEFTUycsIGNvbG9yOiAweGY1OWUwYiB9LFxuICB7IGlkOiAnQlBfUEMnLCBmcm9tOiAnQlAnLCB0bzogJ1BDJywgbGFiZWw6ICdQUkVEIEJVUycsIGNvbG9yOiAweGZiNzE4NSB9LFxuXTtcblxuZXhwb3J0IGNsYXNzIENwdVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBDcHVTaW11bGF0aW9uO1xuICBwcml2YXRlIGJnVGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIGJ1c0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBwdWxzZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzdHJlYWtHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY2xvY2tHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZ2xpdGNoR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgbm9kZXMgPSBuZXcgTWFwPE5vZGVJZCwgTm9kZVZpc3VhbD4oKTtcbiAgcHJpdmF0ZSBidXNQYXRocyA9IG5ldyBNYXA8QnVzSWQsIFBoYXNlci5NYXRoLlZlY3RvcjJbXT4oKTtcbiAgcHJpdmF0ZSBidXNTd2l0Y2hlcyA9IG5ldyBNYXA8XG4gICAgQnVzSWQsXG4gICAgeyBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7IGJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7IGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDsgem9uZTogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmUgfVxuICA+KCk7XG5cbiAgcHJpdmF0ZSBjbG9ja0NlbnRlciA9IG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKDY0MCwgMzYwKTtcbiAgcHJpdmF0ZSBjbG9ja1JhZGl1cyA9IDM4O1xuICBwcml2YXRlIGNsb2NrTGFiZWxUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgY2xvY2tHaHpUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSBhY3RpdmVQYWNrZXRzOiBBY3RpdmVQYWNrZXRbXSA9IFtdO1xuICBwcml2YXRlIG92ZXJjbG9ja1N0cmVha3M6IE92ZXJjbG9ja1N0cmVha1tdID0gW107XG4gIHByaXZhdGUgYW5pbVRpbWUgPSAwO1xuICBwcml2YXRlIGdsaXRjaEZsYXNoQWxwaGEgPSAwO1xuICBwcml2YXRlIG92ZXJjbG9ja1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBsYXN0U25hcHNob3Q6IEdhbWVTdGF0ZVNuYXBzaG90IHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3Ioc2ltPzogQ3B1U2ltdWxhdGlvbikge1xuICAgIHN1cGVyKHsga2V5OiAnQ3B1U2NlbmUnIH0pO1xuICAgIGlmIChzaW0pIHtcbiAgICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIH1cbiAgfVxuXG4gIGluaXQoZGF0YT86IHsgc2ltPzogQ3B1U2ltdWxhdGlvbiB9KTogdm9pZCB7XG4gICAgaWYgKGRhdGE/LnNpbSkge1xuICAgICAgdGhpcy5zaW0gPSBkYXRhLnNpbTtcbiAgICB9XG4gICAgdGhpcy5hY3RpdmVQYWNrZXRzID0gW107XG4gICAgdGhpcy5vdmVyY2xvY2tTdHJlYWtzID0gW107XG4gICAgdGhpcy5hbmltVGltZSA9IDA7XG4gICAgdGhpcy5nbGl0Y2hGbGFzaEFscGhhID0gMDtcbiAgICB0aGlzLm92ZXJjbG9ja1RpbWVyID0gMDtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtb3RoZXJib2FyZF9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvbW90aGVyYm9hcmRfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjaGlwX3BjJywgJ2Fzc2V0cy9zcHJpdGVzL2NoaXBfcGMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjaGlwX3JhbScsICdhc3NldHMvc3ByaXRlcy9jaGlwX3JhbS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NoaXBfY3UnLCAnYXNzZXRzL3Nwcml0ZXMvY2hpcF9jdS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NoaXBfcmVnJywgJ2Fzc2V0cy9zcHJpdGVzL2NoaXBfcmVnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2hpcF9hbHUnLCAnYXNzZXRzL3Nwcml0ZXMvY2hpcF9hbHUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjaGlwX2JwJywgJ2Fzc2V0cy9zcHJpdGVzL2NoaXBfYnAucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gMS4gU2VhbWxlc3MgZGFyayBtb3RoZXJib2FyZCBiYWNrZ3JvdW5kXG4gICAgdGhpcy5iZ1RpbGUgPSB0aGlzLmFkZC50aWxlU3ByaXRlKDAsIDAsIHcsIGgsICdtb3RoZXJib2FyZF9iZycpLnNldE9yaWdpbigwLCAwKTtcbiAgICB0aGlzLmJnVGlsZS5zZXRBbHBoYSgwLjcyKTtcbiAgICB0aGlzLmJnVGlsZS5zZXREZXB0aCgwKTtcblxuICAgIC8vIDIuIEdyYXBoaWNzIGxheWVyc1xuICAgIHRoaXMuYnVzR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLnB1bHNlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzKTtcbiAgICB0aGlzLnN0cmVha0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy5jbG9ja0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG4gICAgdGhpcy5nbGl0Y2hHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUwKTtcblxuICAgIC8vIDMuIENyZWF0ZSB0aGUgNiBDUFUgbm9kZXNcbiAgICB0aGlzLm5vZGVzLmNsZWFyKCk7XG4gICAgdGhpcy5jcmVhdGVOb2RlKCdQQycsICdQUk9HUkFNIENPVU5URVInLCAnQUREUicsIDB4ZmJiZjI0LCAnI2ZiYmYyNCcsICdjaGlwX3BjJyk7XG4gICAgdGhpcy5jcmVhdGVOb2RlKCdSQU0nLCAnUkFNIE1FTU9SWScsICdQUk9HUkFNJywgMHgzNGQzOTksICcjMzRkMzk5JywgJ2NoaXBfcmFtJyk7XG4gICAgdGhpcy5jcmVhdGVOb2RlKCdDVScsICdDT05UUk9MIFVOSVQnLCAnREVDT0RFJywgMHhjMDg0ZmMsICcjYzA4NGZjJywgJ2NoaXBfY3UnKTtcbiAgICB0aGlzLmNyZWF0ZU5vZGUoJ1JFRycsICdSRUdJU1RFUlMnLCAnUjAgUjEgUjInLCAweDM4YmRmOCwgJyMzOGJkZjgnLCAnY2hpcF9yZWcnKTtcbiAgICB0aGlzLmNyZWF0ZU5vZGUoJ0FMVScsICdBTFUgQ09SRScsICdNQVRIL0xPR0lDJywgMHgyMmQzZWUsICcjMjJkM2VlJywgJ2NoaXBfYWx1Jyk7XG4gICAgdGhpcy5jcmVhdGVOb2RlKCdCUCcsICdCUkFOQ0ggUFJFRCcsICdTVEFHRSAzJywgMHhmYjcxODUsICcjZmI3MTg1JywgJ2NoaXBfYnAnKTtcblxuICAgIC8vIDQuIENyZWF0ZSBpbnRlcmFjdGl2ZSBidXMgc3dpdGNoZXNcbiAgICB0aGlzLmJ1c1N3aXRjaGVzLmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBkZWYgb2YgQlVTX0RFRlMpIHtcbiAgICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCg4KTtcbiAgICAgIGNvbnN0IGJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgZGVmLmxhYmVsLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZjhmYWZjJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgICAgY29uc3Qgem9uZSA9IHRoaXMuYWRkLnpvbmUoMCwgMCwgODgsIDQ0KS5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgICB6b25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zaW0/LnJvdXRlQnVzKGRlZi5pZCk7XG4gICAgICB9KTtcbiAgICAgIGNvbnRhaW5lci5hZGQoW2JnLCBsYWJlbCwgem9uZV0pO1xuICAgICAgdGhpcy5idXNTd2l0Y2hlcy5zZXQoZGVmLmlkLCB7IGNvbnRhaW5lciwgYmcsIGxhYmVsLCB6b25lIH0pO1xuICAgIH1cblxuICAgIC8vIDUuIENlbnRyYWwgQ2xvY2sgTWV0cm9ub21lIExhYmVsc1xuICAgIHRoaXMuY2xvY2tMYWJlbFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0NMSycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjOTRhM2I4JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCg3KTtcblxuICAgIHRoaXMuY2xvY2tHaHpUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcxLjAgR0h6Jywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMyMmQzZWUnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDcpO1xuXG4gICAgLy8gNi4gQmluZCBzaW11bGF0aW9uIGV2ZW50c1xuICAgIGNvbnN0IG9uU3RhdGUgPSAoc25hcDogR2FtZVN0YXRlU25hcHNob3QpID0+IHtcbiAgICAgIHRoaXMubGFzdFNuYXBzaG90ID0gc25hcDtcbiAgICAgIHRoaXMucmVmcmVzaE5vZGVSZWFkb3V0cyhzbmFwKTtcbiAgICB9O1xuICAgIGNvbnN0IG9uUGFja2V0ID0gKHA6IHsgYnVzSWQ6IEJ1c0lkOyBsYWJlbDogc3RyaW5nOyBvdmVyY2xvY2s6IGJvb2xlYW4gfSkgPT4ge1xuICAgICAgc291bmQucGxheShwLmJ1c0lkID09PSAnQlBfUEMnID8gJ2JyYW5jaCcgOiAncm91dGUnLCBwLm92ZXJjbG9jayA/IDEuMTggOiAxLjApO1xuICAgICAgdGhpcy5zcGF3blBhY2tldChwLmJ1c0lkLCBwLmxhYmVsLCBwLm92ZXJjbG9jayk7XG4gICAgfTtcbiAgICBjb25zdCBvblN0YWxsID0gKCkgPT4ge1xuICAgICAgc291bmQucGxheSgnc3RhbGwnKTtcbiAgICAgIHRoaXMuZ2xpdGNoRmxhc2hBbHBoYSA9IDEuMDtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDIyMCwgMC4wMDc1KTtcbiAgICAgIGlmIChuYXZpZ2F0b3IudmlicmF0ZSkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgIG5hdmlnYXRvci52aWJyYXRlKFsyNSwgMzAsIDI1XSk7XG4gICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgIC8vIGlnbm9yZVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfTtcbiAgICBjb25zdCBvbk92ZXJjbG9jayA9IChwYXlsb2FkOiB7IGFjdGl2ZTogYm9vbGVhbiB9KSA9PiB7XG4gICAgICBpZiAocGF5bG9hZC5hY3RpdmUpIHtcbiAgICAgICAgc291bmQucGxheSgnb3ZlcmNsb2NrJyk7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zcGF3bk92ZXJjbG9ja1N0cmVhaygpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfTtcbiAgICBjb25zdCBvblRpY2tQdWxzZSA9ICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXkoJ3RpY2snKTtcbiAgICB9O1xuICAgIGNvbnN0IG9uU3RhZ2VDbGVhciA9ICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXkoJ2NvbXBsZXRlJyk7XG4gICAgfTtcblxuICAgIGlmICh0aGlzLnNpbSkge1xuICAgICAgdGhpcy5zaW0ub24oJ3N0YXRlJywgb25TdGF0ZSk7XG4gICAgICB0aGlzLnNpbS5vbigncGFja2V0Jywgb25QYWNrZXQpO1xuICAgICAgdGhpcy5zaW0ub24oJ3N0YWxsJywgb25TdGFsbCk7XG4gICAgICB0aGlzLnNpbS5vbignb3ZlcmNsb2NrJywgb25PdmVyY2xvY2spO1xuICAgICAgdGhpcy5zaW0ub24oJ3RpY2tfcHVsc2UnLCBvblRpY2tQdWxzZSk7XG4gICAgICB0aGlzLnNpbS5vbignc3RhZ2VfY2xlYXInLCBvblN0YWdlQ2xlYXIpO1xuICAgICAgdGhpcy5sYXN0U25hcHNob3QgPSB0aGlzLnNpbS5nZXRTbmFwc2hvdCgpO1xuICAgIH1cblxuICAgIC8vIDcuIEluaXRpYWwgcmVzcG9uc2l2ZSBsYXlvdXQgKyByZXNpemUgaGFuZGxlclxuICAgIHRoaXMubGF5b3V0Qm9hcmQodywgaCk7XG4gICAgaWYgKHRoaXMubGFzdFNuYXBzaG90KSB7XG4gICAgICB0aGlzLnJlZnJlc2hOb2RlUmVhZG91dHModGhpcy5sYXN0U25hcHNob3QpO1xuICAgIH1cblxuICAgIGNvbnN0IG9uUmVzaXplID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dEJvYXJkKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgb25SZXNpemUpO1xuXG4gICAgLy8gQ2xlYW51cCBvbiBzY2VuZSBzaHV0ZG93blxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICAgIGlmICh0aGlzLnNpbSkge1xuICAgICAgICB0aGlzLnNpbS5vZmYoJ3N0YXRlJywgb25TdGF0ZSk7XG4gICAgICAgIHRoaXMuc2ltLm9mZigncGFja2V0Jywgb25QYWNrZXQpO1xuICAgICAgICB0aGlzLnNpbS5vZmYoJ3N0YWxsJywgb25TdGFsbCk7XG4gICAgICAgIHRoaXMuc2ltLm9mZignb3ZlcmNsb2NrJywgb25PdmVyY2xvY2spO1xuICAgICAgICB0aGlzLnNpbS5vZmYoJ3RpY2tfcHVsc2UnLCBvblRpY2tQdWxzZSk7XG4gICAgICAgIHRoaXMuc2ltLm9mZignc3RhZ2VfY2xlYXInLCBvblN0YWdlQ2xlYXIpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVOb2RlKFxuICAgIGlkOiBOb2RlSWQsXG4gICAgdGl0bGU6IHN0cmluZyxcbiAgICBzdWJ0aXRsZTogc3RyaW5nLFxuICAgIGNvbG9yOiBudW1iZXIsXG4gICAgaGV4OiBzdHJpbmcsXG4gICAgc3ByaXRlS2V5OiBzdHJpbmdcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDUpO1xuICAgIGNvbnN0IGdsb3dSaW5nID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBjb25zdCBmcmFtZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgY29uc3QgaWNvbiA9IHRoaXMuYWRkLmltYWdlKDAsIC04LCBzcHJpdGVLZXkpLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29uc3QgdGl0bGVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIC00OCwgdGl0bGUsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6IGhleCxcbiAgICAgICAgc3Ryb2tlOiAnIzA0MDgxNCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb25zdCB2YWx1ZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgNDQsIHN1YnRpdGxlLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2Y4ZmFmYycsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwOTEzMjYnLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDIgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb25zdCBoaXRab25lID0gdGhpcy5hZGQuem9uZSgwLCAwLCAxNDAsIDExOCkuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIGhpdFpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2ltPy5yb3V0ZVRvTm9kZShpZCk7XG4gICAgfSk7XG5cbiAgICBjb250YWluZXIuYWRkKFtnbG93UmluZywgZnJhbWVHZngsIGljb24sIHRpdGxlVGV4dCwgdmFsdWVUZXh0LCBoaXRab25lXSk7XG5cbiAgICB0aGlzLm5vZGVzLnNldChpZCwge1xuICAgICAgaWQsXG4gICAgICB0aXRsZSxcbiAgICAgIHN1YnRpdGxlLFxuICAgICAgY29sb3IsXG4gICAgICBoZXgsXG4gICAgICBzcHJpdGVLZXksXG4gICAgICBjb250YWluZXIsXG4gICAgICBmcmFtZUdmeCxcbiAgICAgIGdsb3dSaW5nLFxuICAgICAgaWNvbixcbiAgICAgIHRpdGxlVGV4dCxcbiAgICAgIHZhbHVlVGV4dCxcbiAgICAgIGhpdFpvbmUsXG4gICAgICB4OiAwLFxuICAgICAgeTogMCxcbiAgICAgIHc6IDE0MCxcbiAgICAgIGg6IDExOCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0Qm9hcmQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdUaWxlKSByZXR1cm47XG4gICAgdGhpcy5iZ1RpbGUuc2V0U2l6ZSh3aWR0aCwgaGVpZ2h0KTtcblxuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoZWlnaHQgPiB3aWR0aCAqIDEuMDU7XG4gICAgY29uc3QgY29tcGFjdCA9IHdpZHRoIDwgNzAwIHx8IGhlaWdodCA8IDQ2MDtcblxuICAgIC8vIFJlc2VydmUgc2FmZSB0b3AgJiBib3R0b20gbWFyZ2lucyBmb3IgSFVEIGJhcnMgKGV4dHJhIHJvb20gZm9yIHdyYXBwZWQgcG9ydHJhaXQgSFVEKVxuICAgIGNvbnN0IHRvcFNhZmUgPSBpc1BvcnRyYWl0ID8gMTI0IDogY29tcGFjdCA/IDY0IDogNzg7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IGlzUG9ydHJhaXQgPyAxNjggOiBjb21wYWN0ID8gMTE0IDogMTE0O1xuICAgIGNvbnN0IHNpZGVTYWZlID0gY29tcGFjdCA/IDE0IDogMzY7XG5cbiAgICBjb25zdCBib2FyZFcgPSBNYXRoLm1heCgyNjAsIHdpZHRoIC0gc2lkZVNhZmUgKiAyKTtcbiAgICBjb25zdCBib2FyZEggPSBNYXRoLm1heCgyMjAsIGhlaWdodCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcbiAgICBjb25zdCBsZWZ0ID0gc2lkZVNhZmU7XG4gICAgY29uc3QgdG9wID0gdG9wU2FmZTtcblxuICAgIC8vIE5vZGUgY2FyZCBkaW1lbnNpb25zIHNjYWxlZCBjbGVhbmx5IHRvIGJvYXJkXG4gICAgY29uc3QgY2FyZFcgPSBpc1BvcnRyYWl0XG4gICAgICA/IFBoYXNlci5NYXRoLkNsYW1wKGJvYXJkVyAqIDAuMzcsIDExMiwgMTYwKVxuICAgICAgOiBQaGFzZXIuTWF0aC5DbGFtcChib2FyZFcgKiAwLjIxLCAxMjYsIDE4OCk7XG4gICAgY29uc3QgY2FyZEggPSBpc1BvcnRyYWl0XG4gICAgICA/IFBoYXNlci5NYXRoLkNsYW1wKGJvYXJkSCAqIDAuMjIsIDkyLCAxMjYpXG4gICAgICA6IFBoYXNlci5NYXRoLkNsYW1wKGJvYXJkSCAqIDAuMzEsIDkyLCAxMzgpO1xuXG4gICAgY29uc3QgaWNvblRhcmdldCA9IE1hdGgubWluKGNhcmRXICogMC40OCwgY2FyZEggKiAwLjU2KTtcblxuICAgIGNvbnN0IGNvb3JkczogUmVjb3JkPE5vZGVJZCwgW251bWJlciwgbnVtYmVyXT4gPSBpc1BvcnRyYWl0XG4gICAgICA/IHtcbiAgICAgICAgICBQQzogWzAuMjQsIDAuMTVdLFxuICAgICAgICAgIFJBTTogWzAuNzYsIDAuMTVdLFxuICAgICAgICAgIEJQOiBbMC4yNCwgMC40OV0sXG4gICAgICAgICAgQ1U6IFswLjc2LCAwLjQ5XSxcbiAgICAgICAgICBSRUc6IFswLjI0LCAwLjg0XSxcbiAgICAgICAgICBBTFU6IFswLjc2LCAwLjg0XSxcbiAgICAgICAgfVxuICAgICAgOiB7XG4gICAgICAgICAgUEM6IFswLjE2LCAwLjIxXSxcbiAgICAgICAgICBSQU06IFswLjUsIDAuMjFdLFxuICAgICAgICAgIENVOiBbMC44NCwgMC4yMV0sXG4gICAgICAgICAgQlA6IFswLjE2LCAwLjc5XSxcbiAgICAgICAgICBSRUc6IFswLjUsIDAuNzldLFxuICAgICAgICAgIEFMVTogWzAuODQsIDAuNzldLFxuICAgICAgICB9O1xuXG4gICAgdGhpcy5ub2Rlcy5mb3JFYWNoKChub2RlLCBpZCkgPT4ge1xuICAgICAgY29uc3QgW254LCBueV0gPSBjb29yZHNbaWRdO1xuICAgICAgbm9kZS54ID0gbGVmdCArIGJvYXJkVyAqIG54O1xuICAgICAgbm9kZS55ID0gdG9wICsgYm9hcmRIICogbnk7XG4gICAgICBub2RlLncgPSBjYXJkVztcbiAgICAgIG5vZGUuaCA9IGNhcmRIO1xuICAgICAgbm9kZS5jb250YWluZXIuc2V0UG9zaXRpb24obm9kZS54LCBub2RlLnkpO1xuXG4gICAgICAvLyBVbmlmb3JtIGFzcGVjdC1wcmVzZXJ2aW5nIHNjYWxlIGZvciByYXN0ZXIgY2hpcCBzcHJpdGVcbiAgICAgIGNvbnN0IHRleFcgPSBub2RlLmljb24ud2lkdGggfHwgMjU2O1xuICAgICAgY29uc3QgdGV4SCA9IG5vZGUuaWNvbi5oZWlnaHQgfHwgMjU2O1xuICAgICAgY29uc3Qgc2NhbGUgPSBpY29uVGFyZ2V0IC8gTWF0aC5tYXgodGV4VywgdGV4SCk7XG4gICAgICBub2RlLmljb24uc2V0U2NhbGUoc2NhbGUpO1xuICAgICAgbm9kZS5pY29uLnNldFBvc2l0aW9uKDAsIC0yKTtcblxuICAgICAgY29uc3QgdGl0bGVTaXplID0gY29tcGFjdCA/IDExIDogMTM7XG4gICAgICBjb25zdCB2YWxTaXplID0gY29tcGFjdCA/IDEwIDogMTI7XG4gICAgICBub2RlLnRpdGxlVGV4dC5zZXRGb250U2l6ZSh0aXRsZVNpemUpO1xuICAgICAgbm9kZS50aXRsZVRleHQuc2V0UG9zaXRpb24oMCwgLWNhcmRIICogMC40Mik7XG4gICAgICBub2RlLnZhbHVlVGV4dC5zZXRGb250U2l6ZSh2YWxTaXplKTtcbiAgICAgIG5vZGUudmFsdWVUZXh0LnNldFBvc2l0aW9uKDAsIGNhcmRIICogMC40MSk7XG5cbiAgICAgIG5vZGUuaGl0Wm9uZS5zZXRTaXplKE1hdGgubWF4KGNhcmRXLCA2NCksIE1hdGgubWF4KGNhcmRILCA2NCkpO1xuXG4gICAgICAvLyBEcmF3IGNyaXNwIGFyY2hpdGVjdHVyYWwgY2FyZCBiYWNraW5nXG4gICAgICBub2RlLmZyYW1lR2Z4LmNsZWFyKCk7XG4gICAgICBub2RlLmZyYW1lR2Z4LmZpbGxTdHlsZSgweDBiMTUyOCwgMC45KTtcbiAgICAgIG5vZGUuZnJhbWVHZnguZmlsbFJvdW5kZWRSZWN0KC1jYXJkVyAvIDIsIC1jYXJkSCAvIDIsIGNhcmRXLCBjYXJkSCwgMTIpO1xuICAgICAgbm9kZS5mcmFtZUdmeC5saW5lU3R5bGUoMiwgbm9kZS5jb2xvciwgMC43Mik7XG4gICAgICBub2RlLmZyYW1lR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KC1jYXJkVyAvIDIsIC1jYXJkSCAvIDIsIGNhcmRXLCBjYXJkSCwgMTIpO1xuICAgIH0pO1xuXG4gICAgLy8gQ2VudHJhbCBjbG9jayBtZXRyb25vbWUgcmluZ1xuICAgIHRoaXMuY2xvY2tDZW50ZXIuc2V0KGxlZnQgKyBib2FyZFcgKiAwLjUsIHRvcCArIGJvYXJkSCAqIDAuNSk7XG4gICAgdGhpcy5jbG9ja1JhZGl1cyA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgubWluKGJvYXJkVywgYm9hcmRIKSAqIDAuMDg1LCAyNiwgNDIpO1xuICAgIHRoaXMuY2xvY2tMYWJlbFRleHQuc2V0UG9zaXRpb24odGhpcy5jbG9ja0NlbnRlci54LCB0aGlzLmNsb2NrQ2VudGVyLnkgLSA5KTtcbiAgICB0aGlzLmNsb2NrR2h6VGV4dC5zZXRQb3NpdGlvbih0aGlzLmNsb2NrQ2VudGVyLngsIHRoaXMuY2xvY2tDZW50ZXIueSArIDgpO1xuICAgIHRoaXMuY2xvY2tMYWJlbFRleHQuc2V0Rm9udFNpemUoY29tcGFjdCA/IDEwIDogMTIpO1xuICAgIHRoaXMuY2xvY2tHaHpUZXh0LnNldEZvbnRTaXplKGNvbXBhY3QgPyAxMSA6IDEzKTtcblxuICAgIC8vIEJ1aWxkIG9ydGhvZ29uYWwgUENCIGJ1cyBwYXRocyBiZXR3ZWVuIG5vZGVzXG4gICAgdGhpcy5jb21wdXRlQnVzUGF0aHMoaXNQb3J0cmFpdCk7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVCdXNQYXRocyhpc1BvcnRyYWl0OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idXNQYXRocy5jbGVhcigpO1xuICAgIGNvbnN0IGdldCA9IChpZDogTm9kZUlkKSA9PiB0aGlzLm5vZGVzLmdldChpZCkhO1xuXG4gICAgY29uc3QgcGMgPSBnZXQoJ1BDJyk7XG4gICAgY29uc3QgcmFtID0gZ2V0KCdSQU0nKTtcbiAgICBjb25zdCBjdSA9IGdldCgnQ1UnKTtcbiAgICBjb25zdCByZWcgPSBnZXQoJ1JFRycpO1xuICAgIGNvbnN0IGFsdSA9IGdldCgnQUxVJyk7XG4gICAgY29uc3QgYnAgPSBnZXQoJ0JQJyk7XG5cbiAgICAvLyBQQyAtPiBSQU0gKGhvcml6b250YWwgdG9wLWxlZnQgdG8gdG9wLWNlbnRlci9yaWdodClcbiAgICB0aGlzLmJ1c1BhdGhzLnNldCgnUENfUkFNJywgW1xuICAgICAgbmV3IFBoYXNlci5NYXRoLlZlY3RvcjIocGMueCArIHBjLncgKiAwLjUsIHBjLnkpLFxuICAgICAgbmV3IFBoYXNlci5NYXRoLlZlY3RvcjIocmFtLnggLSByYW0udyAqIDAuNSwgcmFtLnkpLFxuICAgIF0pO1xuXG4gICAgLy8gUkFNIC0+IENVIChob3Jpem9udGFsIGluIGxhbmRzY2FwZSwgdmVydGljYWwgb24gcmlnaHQgaW4gcG9ydHJhaXQpXG4gICAgaWYgKGlzUG9ydHJhaXQpIHtcbiAgICAgIHRoaXMuYnVzUGF0aHMuc2V0KCdSQU1fQ1UnLCBbXG4gICAgICAgIG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKHJhbS54LCByYW0ueSArIHJhbS5oICogMC41KSxcbiAgICAgICAgbmV3IFBoYXNlci5NYXRoLlZlY3RvcjIoY3UueCwgY3UueSAtIGN1LmggKiAwLjUpLFxuICAgICAgXSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnVzUGF0aHMuc2V0KCdSQU1fQ1UnLCBbXG4gICAgICAgIG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKHJhbS54ICsgcmFtLncgKiAwLjUsIHJhbS55KSxcbiAgICAgICAgbmV3IFBoYXNlci5NYXRoLlZlY3RvcjIoY3UueCAtIGN1LncgKiAwLjUsIGN1LnkpLFxuICAgICAgXSk7XG4gICAgfVxuXG4gICAgLy8gQ1UgLT4gUkVHIChiYWNrZ3JvdW5kIGRlY29yYXRpdmUgdHJhY2UsIGhpZGRlbiBkdXJpbmcgYWN0aXZlIHBsYXkpXG4gICAgdGhpcy5idXNQYXRocy5zZXQoJ0NVX1JFRycsIFtcbiAgICAgIG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKGN1LngsIGN1LnkgKyBjdS5oICogMC41KSxcbiAgICAgIG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKHJlZy54LCByZWcueSAtIHJlZy5oICogMC41KSxcbiAgICBdKTtcblxuICAgIC8vIFJFRyA8LT4gQUxVIChjbGVhbiBkdWFsIGhvcml6b250YWwgdHJhY2tzIGluIGJvdGggbGFuZHNjYXBlICYgcG9ydHJhaXQhKVxuICAgIGNvbnN0IHRyYWNrT2Zmc2V0ID0gTWF0aC5taW4oMjQsIHJlZy5oICogMC4yNCk7XG4gICAgdGhpcy5idXNQYXRocy5zZXQoJ1JFR19BTFUnLCBbXG4gICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihyZWcueCArIHJlZy53ICogMC41LCByZWcueSAtIHRyYWNrT2Zmc2V0KSxcbiAgICAgIG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKGFsdS54IC0gYWx1LncgKiAwLjUsIGFsdS55IC0gdHJhY2tPZmZzZXQpLFxuICAgIF0pO1xuICAgIHRoaXMuYnVzUGF0aHMuc2V0KCdBTFVfUkVHJywgW1xuICAgICAgbmV3IFBoYXNlci5NYXRoLlZlY3RvcjIoYWx1LnggLSBhbHUudyAqIDAuNSwgYWx1LnkgKyB0cmFja09mZnNldCksXG4gICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihyZWcueCArIHJlZy53ICogMC41LCByZWcueSArIHRyYWNrT2Zmc2V0KSxcbiAgICBdKTtcblxuICAgIC8vIEFMVV9GV0QgKEZvcndhcmRpbmcgQnlwYXNzIGxvb3AgZGlyZWN0bHkgYWJvdmUgQUxVLCBjbGVhciBvZiBDVSlcbiAgICBjb25zdCBmd2RHYXAgPSBNYXRoLm1heCgyMiwgTWF0aC5taW4oNDAsIChhbHUueSAtIGFsdS5oICogMC41IC0gKGN1LnkgKyBjdS5oICogMC41KSkgKiAwLjQ1KSk7XG4gICAgdGhpcy5idXNQYXRocy5zZXQoJ0FMVV9GV0QnLCBbXG4gICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihhbHUueCArIGFsdS53ICogMC4yMiwgYWx1LnkgLSBhbHUuaCAqIDAuNSksXG4gICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihhbHUueCArIGFsdS53ICogMC4yMiwgYWx1LnkgLSBhbHUuaCAqIDAuNSAtIGZ3ZEdhcCksXG4gICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihhbHUueCAtIGFsdS53ICogMC4yMiwgYWx1LnkgLSBhbHUuaCAqIDAuNSAtIGZ3ZEdhcCksXG4gICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihhbHUueCAtIGFsdS53ICogMC4yMiwgYWx1LnkgLSBhbHUuaCAqIDAuNSksXG4gICAgXSk7XG5cbiAgICAvLyBCUCAtPiBQQyAoY2xlYW4gdmVydGljYWwgU3BlY3VsYXRpb24gQnVzIHN0cmFpZ2h0IHVwIG9uIHRoZSBsZWZ0ISlcbiAgICB0aGlzLmJ1c1BhdGhzLnNldCgnQlBfUEMnLCBbXG4gICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihicC54LCBicC55IC0gYnAuaCAqIDAuNSksXG4gICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihwYy54LCBwYy55ICsgcGMuaCAqIDAuNSksXG4gICAgXSk7XG5cbiAgICAvLyBQb3NpdGlvbiBidXMgc3dpdGNoZXMgYXQgbWlkcG9pbnQgb2YgZWFjaCBwYXRoXG4gICAgdGhpcy5idXNTd2l0Y2hlcy5mb3JFYWNoKChzdywgYnVzSWQpID0+IHtcbiAgICAgIGNvbnN0IHB0cyA9IHRoaXMuYnVzUGF0aHMuZ2V0KGJ1c0lkKTtcbiAgICAgIGlmICghcHRzIHx8IHB0cy5sZW5ndGggPCAyKSByZXR1cm47XG4gICAgICBjb25zdCBtaWQgPSB0aGlzLnNhbXBsZVBvbHlsaW5lKHB0cywgMC41KTtcbiAgICAgIHN3LmNvbnRhaW5lci5zZXRQb3NpdGlvbihtaWQueCwgbWlkLnkpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoTm9kZVJlYWRvdXRzKHNuYXA6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgcGMgPSB0aGlzLm5vZGVzLmdldCgnUEMnKTtcbiAgICBjb25zdCByYW0gPSB0aGlzLm5vZGVzLmdldCgnUkFNJyk7XG4gICAgY29uc3QgY3UgPSB0aGlzLm5vZGVzLmdldCgnQ1UnKTtcbiAgICBjb25zdCByZWcgPSB0aGlzLm5vZGVzLmdldCgnUkVHJyk7XG4gICAgY29uc3QgYWx1ID0gdGhpcy5ub2Rlcy5nZXQoJ0FMVScpO1xuICAgIGNvbnN0IGJwID0gdGhpcy5ub2Rlcy5nZXQoJ0JQJyk7XG5cbiAgICBpZiAocGMpIHBjLnZhbHVlVGV4dC5zZXRUZXh0KGBBRERSICR7c25hcC5wY1ZhbHVlfWApO1xuICAgIGlmIChyYW0pIHtcbiAgICAgIHJhbS52YWx1ZVRleHQuc2V0VGV4dChzbmFwLmFjdGl2ZVN0ZXAgPyBzbmFwLmFjdGl2ZVN0ZXAuaW5zdHJ1Y3Rpb25MYWJlbC5zbGljZSgwLCAxNCkgOiAnSURMRScpO1xuICAgIH1cbiAgICBpZiAoY3UpIHtcbiAgICAgIGN1LnZhbHVlVGV4dC5zZXRUZXh0KHNuYXAuYWN0aXZlU3RlcCA/IGBQSEFTRTogJHtzbmFwLmFjdGl2ZVN0ZXAucGhhc2V9YCA6ICdSRUFEWScpO1xuICAgIH1cbiAgICBpZiAocmVnKSB7XG4gICAgICByZWcudmFsdWVUZXh0LnNldFRleHQoYFIwOiR7c25hcC5yZWdpc3RlcnMuUjB9IFIxOiR7c25hcC5yZWdpc3RlcnMuUjF9IFIyOiR7c25hcC5yZWdpc3RlcnMuUjJ9YCk7XG4gICAgfVxuICAgIGlmIChhbHUpIHtcbiAgICAgIGFsdS52YWx1ZVRleHQuc2V0VGV4dChcbiAgICAgICAgc25hcC5hY3RpdmVTdGVwPy5waGFzZSA9PT0gJ0VYRUNVVEUnIHx8IHNuYXAuYWN0aXZlU3RlcD8ucGhhc2UgPT09ICdIQVpBUkQnXG4gICAgICAgICAgPyBzbmFwLmFjdGl2ZVN0ZXAucGFja2V0TGFiZWxcbiAgICAgICAgICA6ICdNQVRIIFJFQURZJ1xuICAgICAgKTtcbiAgICB9XG4gICAgaWYgKGJwKSB7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IHNuYXAuc3RhZ2UgPj0gMztcbiAgICAgIGJwLmNvbnRhaW5lci5zZXRBbHBoYSh1bmxvY2tlZCA/IDEgOiAwLjQyKTtcbiAgICAgIGJwLnZhbHVlVGV4dC5zZXRUZXh0KFxuICAgICAgICAhdW5sb2NrZWRcbiAgICAgICAgICA/ICdTVEFHRSAzJ1xuICAgICAgICAgIDogc25hcC5hY3RpdmVTdGVwPy5pc0JyYW5jaFxuICAgICAgICAgID8gJ1BSRURJQ1QgTk9XISdcbiAgICAgICAgICA6ICczXHUwMEQ3IFBSRURJQ1RPUidcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBhY2tldChidXNJZDogQnVzSWQsIGxhYmVsOiBzdHJpbmcsIG92ZXJjbG9jazogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHB0cyA9IHRoaXMuYnVzUGF0aHMuZ2V0KGJ1c0lkKTtcbiAgICBpZiAoIXB0cyB8fCBwdHMubGVuZ3RoIDwgMikgcmV0dXJuO1xuXG4gICAgY29uc3QgYnVzRGVmID0gQlVTX0RFRlMuZmluZCgoYikgPT4gYi5pZCA9PT0gYnVzSWQpO1xuICAgIGNvbnN0IGNvbG9yID0gb3ZlcmNsb2NrID8gMHhmZWYwOGEgOiBidXNEZWY/LmNvbG9yID8/IDB4MjJkM2VlO1xuXG4gICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKHB0c1swXS54LCBwdHNbMF0ueSkuc2V0RGVwdGgoMTIpO1xuICAgIGNvbnN0IHBpbGxHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCBsYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMwNDA4MTQnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnN0IHB3ID0gTWF0aC5tYXgoNjYsIHR4dC53aWR0aCArIDE2KTtcbiAgICBjb25zdCBwaCA9IDI0O1xuICAgIHBpbGxHZnguZmlsbFN0eWxlKGNvbG9yLCAxKTtcbiAgICBwaWxsR2Z4LmZpbGxSb3VuZGVkUmVjdCgtcHcgLyAyLCAtcGggLyAyLCBwdywgcGgsIDEwKTtcbiAgICBwaWxsR2Z4LmxpbmVTdHlsZSgyLCAweGZmZmZmZiwgMC45KTtcbiAgICBwaWxsR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KC1wdyAvIDIsIC1waCAvIDIsIHB3LCBwaCwgMTApO1xuXG4gICAgY29udGFpbmVyLmFkZChbcGlsbEdmeCwgdHh0XSk7XG4gICAgY29uc3QgdHJhaWxHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDExKTtcblxuICAgIHRoaXMuYWN0aXZlUGFja2V0cy5wdXNoKHtcbiAgICAgIHBvaW50czogcHRzLFxuICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICBzcGVlZDogb3ZlcmNsb2NrID8gMi44IDogMi4xLFxuICAgICAgY29sb3IsXG4gICAgICBjb250YWluZXIsXG4gICAgICB0cmFpbEdmeCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25PdmVyY2xvY2tTdHJlYWsoKTogdm9pZCB7XG4gICAgY29uc3Qga2V5czogQnVzSWRbXSA9IFsnUENfUkFNJywgJ1JBTV9DVScsICdSRUdfQUxVJywgJ0FMVV9SRUcnLCAnQlBfUEMnXTtcbiAgICBjb25zdCBwaWNrID0ga2V5c1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBrZXlzLmxlbmd0aCldO1xuICAgIGNvbnN0IHB0cyA9IHRoaXMuYnVzUGF0aHMuZ2V0KHBpY2spO1xuICAgIGlmICghcHRzIHx8IHB0cy5sZW5ndGggPCAyKSByZXR1cm47XG4gICAgdGhpcy5vdmVyY2xvY2tTdHJlYWtzLnB1c2goe1xuICAgICAgcG9pbnRzOiBwdHMsXG4gICAgICBwcm9ncmVzczogMCxcbiAgICAgIHNwZWVkOiAyLjIgKyBNYXRoLnJhbmRvbSgpICogMS40LFxuICAgICAgY29sb3I6IE1hdGgucmFuZG9tKCkgPiAwLjUgPyAweDIyZDNlZSA6IDB4ZmJiZjI0LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzYW1wbGVQb2x5bGluZShwdHM6IFBoYXNlci5NYXRoLlZlY3RvcjJbXSwgdDogbnVtYmVyKTogUGhhc2VyLk1hdGguVmVjdG9yMiB7XG4gICAgaWYgKHB0cy5sZW5ndGggPT09IDEpIHJldHVybiBwdHNbMF0uY2xvbmUoKTtcbiAgICBjb25zdCBjbGFtcGVkID0gUGhhc2VyLk1hdGguQ2xhbXAodCwgMCwgMSk7XG4gICAgbGV0IHRvdGFsID0gMDtcbiAgICBjb25zdCBsZW5zOiBudW1iZXJbXSA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHRzLmxlbmd0aCAtIDE7IGkrKykge1xuICAgICAgY29uc3QgZCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4ocHRzW2ldLngsIHB0c1tpXS55LCBwdHNbaSArIDFdLngsIHB0c1tpICsgMV0ueSk7XG4gICAgICBsZW5zLnB1c2goZCk7XG4gICAgICB0b3RhbCArPSBkO1xuICAgIH1cbiAgICBpZiAodG90YWwgPD0gMC4wMDEpIHJldHVybiBwdHNbMF0uY2xvbmUoKTtcbiAgICBsZXQgdGFyZ2V0RGlzdCA9IGNsYW1wZWQgKiB0b3RhbDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGxlbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmICh0YXJnZXREaXN0IDw9IGxlbnNbaV0gfHwgaSA9PT0gbGVucy5sZW5ndGggLSAxKSB7XG4gICAgICAgIGNvbnN0IGxvY2FsVCA9IGxlbnNbaV0gPiAwID8gdGFyZ2V0RGlzdCAvIGxlbnNbaV0gOiAwO1xuICAgICAgICByZXR1cm4gbmV3IFBoYXNlci5NYXRoLlZlY3RvcjIoXG4gICAgICAgICAgUGhhc2VyLk1hdGguTGluZWFyKHB0c1tpXS54LCBwdHNbaSArIDFdLngsIGxvY2FsVCksXG4gICAgICAgICAgUGhhc2VyLk1hdGguTGluZWFyKHB0c1tpXS55LCBwdHNbaSArIDFdLnksIGxvY2FsVClcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIHRhcmdldERpc3QgLT0gbGVuc1tpXTtcbiAgICB9XG4gICAgcmV0dXJuIHB0c1twdHMubGVuZ3RoIC0gMV0uY2xvbmUoKTtcbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YSAvIDEwMDApO1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5zaW0pIHtcbiAgICAgIHRoaXMuc2ltLnVwZGF0ZShkdCk7XG4gICAgfVxuXG4gICAgY29uc3Qgc25hcCA9IHRoaXMubGFzdFNuYXBzaG90O1xuICAgIGNvbnN0IGFjdGl2ZUJ1cyA9IHNuYXA/LnNjcmVlbiA9PT0gJ3BsYXlpbmcnID8gc25hcC5hY3RpdmVTdGVwPy5idXNJZCA/PyBudWxsIDogbnVsbDtcbiAgICBjb25zdCBhY3RpdmVUYXJnZXQgPSBzbmFwPy5zY3JlZW4gPT09ICdwbGF5aW5nJyA/IHNuYXAuYWN0aXZlU3RlcD8udGFyZ2V0ID8/IG51bGwgOiBudWxsO1xuICAgIGNvbnN0IG92ZXJjbG9jayA9IEJvb2xlYW4oc25hcD8ub3ZlcmNsb2NrQWN0aXZlKTtcblxuICAgIC8vIDEuIERyYXcgYnVzZXMgJiBhbmltYXRlZCBmbG93IHB1bHNlc1xuICAgIHRoaXMuZHJhd0J1c2VzKGFjdGl2ZUJ1cywgb3ZlcmNsb2NrLCBzbmFwPy5zdGFnZSA/PyAxKTtcblxuICAgIC8vIDIuIEhpZ2hsaWdodCBhY3RpdmUgdGFyZ2V0IGNoaXAgd2l0aCBicmVhdGhpbmcgZ2xvdyByaW5nXG4gICAgdGhpcy5kcmF3Tm9kZUhpZ2hsaWdodHMoYWN0aXZlVGFyZ2V0LCBvdmVyY2xvY2spO1xuXG4gICAgLy8gMy4gRHJhdyBjZW50cmFsIENsb2NrIE1ldHJvbm9tZSBSaW5nXG4gICAgdGhpcy5kcmF3Q2xvY2tNZXRyb25vbWUoc25hcCk7XG5cbiAgICAvLyA0LiBVcGRhdGUgZmx5aW5nIGRhdGEgcGFja2V0c1xuICAgIHRoaXMudXBkYXRlUGFja2V0cyhkdCk7XG5cbiAgICAvLyA1LiBVcGRhdGUgT3ZlcmNsb2NrIEJvb3N0IHN0cmVha3NcbiAgICB0aGlzLnVwZGF0ZU92ZXJjbG9ja1N0cmVha3MoZHQsIG92ZXJjbG9jayk7XG5cbiAgICAvLyA2LiBVcGRhdGUgQW1iZXIgR2xpdGNoIEZsYXNoIG92ZXJsYXlcbiAgICB0aGlzLmRyYXdHbGl0Y2hGbGFzaChkdCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCdXNlcyhhY3RpdmVCdXM6IEJ1c0lkIHwgbnVsbCwgb3ZlcmNsb2NrOiBib29sZWFuLCBzdGFnZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5idXNHZnguY2xlYXIoKTtcbiAgICB0aGlzLnB1bHNlR2Z4LmNsZWFyKCk7XG5cbiAgICBjb25zdCBwdWxzZVdhdmUgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA2KTtcblxuICAgIGZvciAoY29uc3QgZGVmIG9mIEJVU19ERUZTKSB7XG4gICAgICBjb25zdCBwdHMgPSB0aGlzLmJ1c1BhdGhzLmdldChkZWYuaWQpO1xuICAgICAgaWYgKCFwdHMgfHwgcHRzLmxlbmd0aCA8IDIpIGNvbnRpbnVlO1xuXG4gICAgICAvLyBIaWRlIHN0YWdlLWxvY2tlZCBzcGVjaWFsdHkgYnVzZXMgdW50aWwgcmVsZXZhbnRcbiAgICAgIGNvbnN0IGhpZGRlbiA9XG4gICAgICAgIChkZWYuaWQgPT09ICdBTFVfRldEJyAmJiBzdGFnZSA8IDIpIHx8XG4gICAgICAgIChkZWYuaWQgPT09ICdCUF9QQycgJiYgc3RhZ2UgPCAzKSB8fFxuICAgICAgICBkZWYuaWQgPT09ICdDVV9SRUcnO1xuXG4gICAgICBjb25zdCBzdyA9IHRoaXMuYnVzU3dpdGNoZXMuZ2V0KGRlZi5pZCk7XG4gICAgICBpZiAoc3cpIHtcbiAgICAgICAgc3cuY29udGFpbmVyLnNldFZpc2libGUoIWhpZGRlbik7XG4gICAgICB9XG4gICAgICBpZiAoaGlkZGVuKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgaXNBY3RpdmUgPSBhY3RpdmVCdXMgPT09IGRlZi5pZDtcbiAgICAgIGNvbnN0IGxpbmVDb2xvciA9IG92ZXJjbG9jayAmJiBpc0FjdGl2ZSA/IDB4ZmVmMDhhIDogZGVmLmNvbG9yO1xuXG4gICAgICAvLyBPdXRlciBQQ0IgdHJhY2UgY2FzaW5nXG4gICAgICB0aGlzLmJ1c0dmeC5saW5lU3R5bGUoaXNBY3RpdmUgPyAxMCA6IDYsIDB4MDkxMzI2LCAwLjk1KTtcbiAgICAgIHRoaXMuc3Ryb2tlUGF0aCh0aGlzLmJ1c0dmeCwgcHRzKTtcblxuICAgICAgLy8gSW5uZXIgZ2xvd2luZyB0cmFjZVxuICAgICAgdGhpcy5idXNHZngubGluZVN0eWxlKGlzQWN0aXZlID8gNC41IDogMi41LCBsaW5lQ29sb3IsIGlzQWN0aXZlID8gMC45NSA6IDAuMzgpO1xuICAgICAgdGhpcy5zdHJva2VQYXRoKHRoaXMuYnVzR2Z4LCBwdHMpO1xuXG4gICAgICAvLyBBbWJpZW50IC8gYWN0aXZlIG1vdmluZyBzaWduYWwgYmVhZHMgYWxvbmcgdGhlIGJ1c1xuICAgICAgY29uc3QgYmVhZENvdW50ID0gaXNBY3RpdmUgPyAzIDogMTtcbiAgICAgIGNvbnN0IHNwZWVkID0gaXNBY3RpdmUgPyAob3ZlcmNsb2NrID8gMS40NSA6IDAuOTUpIDogMC4zNTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYmVhZENvdW50OyBpKyspIHtcbiAgICAgICAgY29uc3QgdCA9ICh0aGlzLmFuaW1UaW1lICogc3BlZWQgKyBpIC8gYmVhZENvdW50KSAlIDE7XG4gICAgICAgIGNvbnN0IHBvcyA9IHRoaXMuc2FtcGxlUG9seWxpbmUocHRzLCB0KTtcbiAgICAgICAgdGhpcy5wdWxzZUdmeC5maWxsU3R5bGUobGluZUNvbG9yLCBpc0FjdGl2ZSA/IDAuOTUgOiAwLjM1KTtcbiAgICAgICAgdGhpcy5wdWxzZUdmeC5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgaXNBY3RpdmUgPyA1IDogMi44KTtcbiAgICAgIH1cblxuICAgICAgLy8gRHJhdyBzd2l0Y2ggYmFkZ2VcbiAgICAgIGlmIChzdykge1xuICAgICAgICBzdy5iZy5jbGVhcigpO1xuICAgICAgICBjb25zdCBidyA9IGlzQWN0aXZlID8gOTIgOiA3NjtcbiAgICAgICAgY29uc3QgYmggPSBpc0FjdGl2ZSA/IDI4IDogMjI7XG4gICAgICAgIHN3LmJnLmZpbGxTdHlsZShpc0FjdGl2ZSA/IDB4MGYyNTQ0IDogMHgwYTEzMjYsIGlzQWN0aXZlID8gMC45NiA6IDAuODIpO1xuICAgICAgICBzdy5iZy5maWxsUm91bmRlZFJlY3QoLWJ3IC8gMiwgLWJoIC8gMiwgYncsIGJoLCA4KTtcbiAgICAgICAgc3cuYmcubGluZVN0eWxlKGlzQWN0aXZlID8gMi41IDogMS4yLCBsaW5lQ29sb3IsIGlzQWN0aXZlID8gMC43NSArIDAuMjUgKiBwdWxzZVdhdmUgOiAwLjQpO1xuICAgICAgICBzdy5iZy5zdHJva2VSb3VuZGVkUmVjdCgtYncgLyAyLCAtYmggLyAyLCBidywgYmgsIDgpO1xuICAgICAgICBzdy5sYWJlbC5zZXRDb2xvcihpc0FjdGl2ZSA/ICcjZmZmZmZmJyA6ICcjOTRhM2I4Jyk7XG4gICAgICAgIHN3LmxhYmVsLnNldEZvbnRTaXplKGlzQWN0aXZlID8gMTEgOiAxMCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdHJva2VQYXRoKGdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLCBwdHM6IFBoYXNlci5NYXRoLlZlY3RvcjJbXSk6IHZvaWQge1xuICAgIGdmeC5iZWdpblBhdGgoKTtcbiAgICBnZngubW92ZVRvKHB0c1swXS54LCBwdHNbMF0ueSk7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGdmeC5saW5lVG8ocHRzW2ldLngsIHB0c1tpXS55KTtcbiAgICB9XG4gICAgZ2Z4LnN0cm9rZVBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd05vZGVIaWdobGlnaHRzKGFjdGl2ZVRhcmdldDogTm9kZUlkIHwgbnVsbCwgb3ZlcmNsb2NrOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogNyk7XG4gICAgdGhpcy5ub2Rlcy5mb3JFYWNoKChub2RlKSA9PiB7XG4gICAgICBub2RlLmdsb3dSaW5nLmNsZWFyKCk7XG4gICAgICBpZiAobm9kZS5pZCA9PT0gYWN0aXZlVGFyZ2V0KSB7XG4gICAgICAgIGNvbnN0IHBhZCA9IDYgKyBwdWxzZSAqIDU7XG4gICAgICAgIG5vZGUuZ2xvd1JpbmcubGluZVN0eWxlKDMuNSwgb3ZlcmNsb2NrID8gMHhmYmJmMjQgOiBub2RlLmNvbG9yLCAwLjUgKyAwLjQ1ICogcHVsc2UpO1xuICAgICAgICBub2RlLmdsb3dSaW5nLnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgICAgIC1ub2RlLncgLyAyIC0gcGFkLFxuICAgICAgICAgIC1ub2RlLmggLyAyIC0gcGFkLFxuICAgICAgICAgIG5vZGUudyArIHBhZCAqIDIsXG4gICAgICAgICAgbm9kZS5oICsgcGFkICogMixcbiAgICAgICAgICAxNlxuICAgICAgICApO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2xvY2tNZXRyb25vbWUoc25hcDogR2FtZVN0YXRlU25hcHNob3QgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5jbG9ja0dmeC5jbGVhcigpO1xuICAgIGNvbnN0IGN4ID0gdGhpcy5jbG9ja0NlbnRlci54O1xuICAgIGNvbnN0IGN5ID0gdGhpcy5jbG9ja0NlbnRlci55O1xuICAgIGNvbnN0IHIgPSB0aGlzLmNsb2NrUmFkaXVzO1xuXG4gICAgLy8gQmFja2luZyBkaXNjXG4gICAgdGhpcy5jbG9ja0dmeC5maWxsU3R5bGUoMHgwOTEzMjYsIDAuOTQpO1xuICAgIHRoaXMuY2xvY2tHZnguZmlsbENpcmNsZShjeCwgY3ksIHIpO1xuXG4gICAgY29uc3QgcHJvZ3Jlc3MgPSBzbmFwPy5jbG9ja1Byb2dyZXNzID8/IDA7XG4gICAgY29uc3QgaXNVcmdlbnQgPSBwcm9ncmVzcyA+IDAuNzI7XG4gICAgY29uc3QgaXNPdmVyY2xvY2sgPSBCb29sZWFuKHNuYXA/Lm92ZXJjbG9ja0FjdGl2ZSk7XG4gICAgY29uc3QgcmluZ0NvbG9yID0gaXNPdmVyY2xvY2sgPyAweGZiYmYyNCA6IGlzVXJnZW50ID8gMHhmYjcxODUgOiAweDIyZDNlZTtcblxuICAgIC8vIFRyYWNrIHJpbmdcbiAgICB0aGlzLmNsb2NrR2Z4LmxpbmVTdHlsZSg0LCAweDFlMjkzYiwgMC45KTtcbiAgICB0aGlzLmNsb2NrR2Z4LnN0cm9rZUNpcmNsZShjeCwgY3ksIHIgLSAzKTtcblxuICAgIC8vIFN3ZWVwaW5nIGFyYyBzaG93aW5nIHJlbWFpbmluZyBjbG9jayB0aWNrIHdpbmRvd1xuICAgIGlmIChzbmFwPy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhc25hcC50dXRvcmlhbE1vZGUpIHtcbiAgICAgIGNvbnN0IHJlbWFpbmluZyA9IE1hdGgubWF4KDAuMDEsIDEgLSBwcm9ncmVzcyk7XG4gICAgICB0aGlzLmNsb2NrR2Z4LmxpbmVTdHlsZSg1LCByaW5nQ29sb3IsIDEpO1xuICAgICAgdGhpcy5jbG9ja0dmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMuY2xvY2tHZnguYXJjKFxuICAgICAgICBjeCxcbiAgICAgICAgY3ksXG4gICAgICAgIHIgLSAzLFxuICAgICAgICAtTWF0aC5QSSAvIDIsXG4gICAgICAgIC1NYXRoLlBJIC8gMiArIE1hdGguUEkgKiAyICogcmVtYWluaW5nLFxuICAgICAgICBmYWxzZVxuICAgICAgKTtcbiAgICAgIHRoaXMuY2xvY2tHZnguc3Ryb2tlUGF0aCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBHZW50bGUgaWRsZS90dXRvcmlhbCBwdWxzZVxuICAgICAgY29uc3QgaWRsZUFscGhhID0gMC41ICsgMC40ICogTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDQpO1xuICAgICAgdGhpcy5jbG9ja0dmeC5saW5lU3R5bGUoNCwgMHgzNGQzOTksIGlkbGVBbHBoYSk7XG4gICAgICB0aGlzLmNsb2NrR2Z4LnN0cm9rZUNpcmNsZShjeCwgY3ksIHIgLSAzKTtcbiAgICB9XG5cbiAgICB0aGlzLmNsb2NrTGFiZWxUZXh0LnNldFRleHQoXG4gICAgICBzbmFwPy50dXRvcmlhbE1vZGUgPyAnR1VJREUnIDogaXNPdmVyY2xvY2sgPyAnQk9PU1QhJyA6ICdDTE9DSydcbiAgICApO1xuICAgIHRoaXMuY2xvY2tMYWJlbFRleHQuc2V0Q29sb3IoaXNPdmVyY2xvY2sgPyAnI2ZiYmYyNCcgOiAnIzk0YTNiOCcpO1xuICAgIHRoaXMuY2xvY2tHaHpUZXh0LnNldFRleHQoYCR7KHNuYXA/LnRocm91Z2hwdXRHaHogPz8gMS4wKS50b0ZpeGVkKDEpfUdIemApO1xuICAgIHRoaXMuY2xvY2tHaHpUZXh0LnNldENvbG9yKGlzT3ZlcmNsb2NrID8gJyNmZWYwOGEnIDogaXNVcmdlbnQgPyAnI2ZiNzE4NScgOiAnIzIyZDNlZScpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQYWNrZXRzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5hY3RpdmVQYWNrZXRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5hY3RpdmVQYWNrZXRzW2ldO1xuICAgICAgcC5wcm9ncmVzcyArPSBkdCAqIHAuc3BlZWQ7XG4gICAgICBpZiAocC5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHAuY29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICAgICAgcC50cmFpbEdmeC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuYWN0aXZlUGFja2V0cy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBwb3MgPSB0aGlzLnNhbXBsZVBvbHlsaW5lKHAucG9pbnRzLCBwLnByb2dyZXNzKTtcbiAgICAgIHAuY29udGFpbmVyLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSk7XG5cbiAgICAgIHAudHJhaWxHZnguY2xlYXIoKTtcbiAgICAgIGNvbnN0IHRhaWxTdGFydCA9IE1hdGgubWF4KDAsIHAucHJvZ3Jlc3MgLSAwLjIyKTtcbiAgICAgIGNvbnN0IHN0ZXBzID0gNjtcbiAgICAgIGZvciAobGV0IHMgPSAwOyBzIDwgc3RlcHM7IHMrKykge1xuICAgICAgICBjb25zdCB0dCA9IFBoYXNlci5NYXRoLkxpbmVhcih0YWlsU3RhcnQsIHAucHJvZ3Jlc3MsIHMgLyBzdGVwcyk7XG4gICAgICAgIGNvbnN0IHRwID0gdGhpcy5zYW1wbGVQb2x5bGluZShwLnBvaW50cywgdHQpO1xuICAgICAgICBwLnRyYWlsR2Z4LmZpbGxTdHlsZShwLmNvbG9yLCAocyAvIHN0ZXBzKSAqIDAuNTUpO1xuICAgICAgICBwLnRyYWlsR2Z4LmZpbGxDaXJjbGUodHAueCwgdHAueSwgMyArIChzIC8gc3RlcHMpICogNCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVPdmVyY2xvY2tTdHJlYWtzKGR0OiBudW1iZXIsIG92ZXJjbG9jazogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RyZWFrR2Z4LmNsZWFyKCk7XG4gICAgaWYgKG92ZXJjbG9jaykge1xuICAgICAgdGhpcy5vdmVyY2xvY2tUaW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLm92ZXJjbG9ja1RpbWVyID4gMC4xNCkge1xuICAgICAgICB0aGlzLm92ZXJjbG9ja1RpbWVyID0gMDtcbiAgICAgICAgdGhpcy5zcGF3bk92ZXJjbG9ja1N0cmVhaygpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLm92ZXJjbG9ja1N0cmVha3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHN0ID0gdGhpcy5vdmVyY2xvY2tTdHJlYWtzW2ldO1xuICAgICAgc3QucHJvZ3Jlc3MgKz0gZHQgKiBzdC5zcGVlZDtcbiAgICAgIGlmIChzdC5wcm9ncmVzcyA+PSAxLjE1KSB7XG4gICAgICAgIHRoaXMub3ZlcmNsb2NrU3RyZWFrcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgY29uc3QgaGVhZCA9IE1hdGgubWluKDEsIHN0LnByb2dyZXNzKTtcbiAgICAgIGNvbnN0IHRhaWwgPSBNYXRoLm1heCgwLCBzdC5wcm9ncmVzcyAtIDAuMjQpO1xuICAgICAgY29uc3QgcDEgPSB0aGlzLnNhbXBsZVBvbHlsaW5lKHN0LnBvaW50cywgdGFpbCk7XG4gICAgICBjb25zdCBwMiA9IHRoaXMuc2FtcGxlUG9seWxpbmUoc3QucG9pbnRzLCBoZWFkKTtcbiAgICAgIHRoaXMuc3RyZWFrR2Z4LmxpbmVTdHlsZSg0LCBzdC5jb2xvciwgMC44NSk7XG4gICAgICB0aGlzLnN0cmVha0dmeC5saW5lQmV0d2VlbihwMS54LCBwMS55LCBwMi54LCBwMi55KTtcbiAgICAgIHRoaXMuc3RyZWFrR2Z4LmZpbGxTdHlsZSgweGZmZmZmZiwgMC45NSk7XG4gICAgICB0aGlzLnN0cmVha0dmeC5maWxsQ2lyY2xlKHAyLngsIHAyLnksIDQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0dsaXRjaEZsYXNoKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmdsaXRjaEdmeC5jbGVhcigpO1xuICAgIGlmICh0aGlzLmdsaXRjaEZsYXNoQWxwaGEgPD0gMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gQW1iZXIgc2NyZWVuIGJsaW5rXG4gICAgdGhpcy5nbGl0Y2hHZnguZmlsbFN0eWxlKDB4ZjU5ZTBiLCB0aGlzLmdsaXRjaEZsYXNoQWxwaGEgKiAwLjM0KTtcbiAgICB0aGlzLmdsaXRjaEdmeC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIEhvcml6b250YWwgZ2xpdGNoIHNjYW5saW5lIGJhbmRzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIGNvbnN0IGJhbmRZID0gKChpICogMTM3ICsgTWF0aC5mbG9vcih0aGlzLmFuaW1UaW1lICogOTAwKSkgJSBNYXRoLm1heCgxLCBoKSk7XG4gICAgICBjb25zdCBiYW5kSCA9IDYgKyAoaSAlIDMpICogODtcbiAgICAgIHRoaXMuZ2xpdGNoR2Z4LmZpbGxTdHlsZSgweGZiYmYyNCwgdGhpcy5nbGl0Y2hGbGFzaEFscGhhICogMC41NSk7XG4gICAgICB0aGlzLmdsaXRjaEdmeC5maWxsUmVjdCgwLCBiYW5kWSwgdywgYmFuZEgpO1xuICAgIH1cblxuICAgIHRoaXMuZ2xpdGNoRmxhc2hBbHBoYSA9IE1hdGgubWF4KDAsIHRoaXMuZ2xpdGNoRmxhc2hBbHBoYSAtIGR0ICogMi40KTtcbiAgfVxufVxuIiwgImltcG9ydCB7IHNvdW5kIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgR0xPU1NBUlksIFNUQUdFUyB9IGZyb20gJy4uL2RhdGEvY3VycmljdWx1bSc7XG5pbXBvcnQgeyBDcHVTaW11bGF0aW9uIH0gZnJvbSAnLi4vZW5naW5lL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgQ29uY2VwdENhcmQsIEdhbWVTdGF0ZVNuYXBzaG90LCBTdGFnZUNvbmZpZyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIE92ZXJsYXlDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBzZWxlY3RlZFN0YWdlOiAxIHwgMiB8IDMgPSAxO1xuICBwcml2YXRlIHRvYXN0VGltZW91dDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZ2xvc3NhcnlXYXNQYXVzZWQgPSBmYWxzZTtcblxuICAvLyBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIGh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICBwcml2YXRlIGh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykhO1xuICBwcml2YXRlIGh1ZFN0YWdlTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0YWdlLWxhYmVsJykhO1xuICBwcml2YXRlIGh1ZFN0YWdlTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RhZ2UtbmFtZScpITtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgaHVkR2h6ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1naHonKSE7XG4gIHByaXZhdGUgaHVkU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWsnKSE7XG4gIHByaXZhdGUgaHVkU3RyZWFrUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrLXBpbGwnKSE7XG4gIHByaXZhdGUgaHVkQ2xvY2tQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jbG9jay1waWxsJykhO1xuICBwcml2YXRlIGh1ZFByb2dyZXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1wcm9ncmVzcycpITtcblxuICBwcml2YXRlIGRpcmVjdGl2ZVBoYXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RpcmVjdGl2ZS1waGFzZScpITtcbiAgcHJpdmF0ZSBkaXJlY3RpdmVUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RpcmVjdGl2ZS10ZXh0JykhO1xuICBwcml2YXRlIHBpcGVsaW5lU2xvdHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGlwZWxpbmUtc2xvdHMnKSE7XG4gIHByaXZhdGUgc3BlY2lhbEFjdGlvbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3BlY2lhbC1hY3Rpb25zJykhO1xuICBwcml2YXRlIHRvYXN0QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0LWJhbm5lcicpITtcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIHRpdGxlSGlnaHNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWhpZ2hzY29yZScpITtcbiAgcHJpdmF0ZSB0aXRsZVN0YWdlU2VsZWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLXN0YWdlLXNlbGVjdCcpITtcblxuICBwcml2YXRlIGNvbmNlcHRNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LW1vZGFsJykhO1xuICBwcml2YXRlIGNvbmNlcHRUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10YWcnKSE7XG4gIHByaXZhdGUgY29uY2VwdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGl0bGUnKSE7XG4gIHByaXZhdGUgY29uY2VwdEJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1ib2R5JykhO1xuICBwcml2YXRlIGNvbmNlcHRSZWFsd29ybGQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1yZWFsd29ybGQnKSE7XG5cbiAgcHJpdmF0ZSBzdW1tYXJ5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1tb2RhbCcpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5VGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktdGFnJykhO1xuICBwcml2YXRlIHN1bW1hcnlUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXRpdGxlJykhO1xuICBwcml2YXRlIHN1bW1hcnlCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktYm9keScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5U2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1zY29yZScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5R2h6ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktZ2h6JykhO1xuICBwcml2YXRlIHN1bW1hcnlTdGFsbHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1zdGFsbHMnKSE7XG4gIHByaXZhdGUgc3VtbWFyeU92ZXJjbG9ja3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1vdmVyY2xvY2tzJykhO1xuICBwcml2YXRlIHN1bW1hcnlSZWFsd29ybGQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1yZWFsd29ybGQnKSE7XG4gIHByaXZhdGUgYnRuU3VtbWFyeU5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN1bW1hcnktbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZ2xvc3NhcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1tb2RhbCcpITtcbiAgcHJpdmF0ZSBnbG9zc2FyeUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbGlzdCcpITtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IocHJpdmF0ZSBzaW06IENwdVNpbXVsYXRpb24sIHByaXZhdGUgb25Qcm9ncmVzc1NhdmU6ICgpID0+IHZvaWQpIHtcbiAgICB0aGlzLnBvcHVsYXRlR2xvc3NhcnkoKTtcbiAgICB0aGlzLmJpbmREb21FdmVudHMoKTtcbiAgICB0aGlzLmJpbmRTaW1FdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICB9XG5cbiAgc2V0SGlnaFNjb3JlRGlzcGxheShoaWdoU2NvcmU6IG51bWJlciwgYmVzdEdoejogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZUhpZ2hzY29yZS50ZXh0Q29udGVudCA9IGBCZXN0IFNjb3JlOiAke2hpZ2hTY29yZX0gXHUyMDIyIFBlYWsgU3BlZWQ6ICR7YmVzdEdoei50b0ZpeGVkKDEpfSBHSHpgO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmlubmVySFRNTCA9IEdMT1NTQVJZLm1hcChcbiAgICAgIChlbnRyeSkgPT4gYFxuICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW1cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke2VudHJ5LnRlcm19PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1kZWZcIj4ke2VudHJ5LmRlZmluaXRpb259PC9kaXY+XG4gICAgICA8L2Rpdj5gXG4gICAgKS5qb2luKCcnKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZERvbUV2ZW50cygpOiB2b2lkIHtcbiAgICAvLyBTdGFnZSBzZWxlY3QgcGlsbHMgb24gdGl0bGUgc2NyZWVuXG4gICAgdGhpcy50aXRsZVN0YWdlU2VsZWN0LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuc3RhZ2UtcGlsbC1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgICAgY29uc3QgbnVtID0gTnVtYmVyKGJ0bi5kYXRhc2V0LnN0YWdlIHx8ICcxJykgYXMgMSB8IDIgfCAzO1xuICAgICAgICB0aGlzLnNlbGVjdGVkU3RhZ2UgPSBudW07XG4gICAgICAgIHRoaXMudGl0bGVTdGFnZVNlbGVjdFxuICAgICAgICAgIC5xdWVyeVNlbGVjdG9yQWxsKCcuc3RhZ2UtcGlsbC1idG4nKVxuICAgICAgICAgIC5mb3JFYWNoKChiKSA9PiBiLmNsYXNzTGlzdC5yZW1vdmUoJ3NlbGVjdGVkJykpO1xuICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnc2VsZWN0ZWQnKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gUHJpbWFyeSBTdGFydCBidXR0b25cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0U3RhZ2UodGhpcy5zZWxlY3RlZFN0YWdlLCB0aGlzLnNlbGVjdGVkU3RhZ2UgPT09IDEpO1xuICAgIH0pO1xuXG4gICAgLy8gQ29uY2VwdCBPSyBidXR0b25cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtb2snKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuc2ltLmRpc21pc3NDb25jZXB0KCk7XG4gICAgfSk7XG5cbiAgICAvLyBTdW1tYXJ5IE5leHQgLyBQbGF5IEFnYWluXG4gICAgdGhpcy5idG5TdW1tYXJ5TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIGNvbnN0IHNuYXAgPSB0aGlzLnNpbS5nZXRTbmFwc2hvdCgpO1xuICAgICAgaWYgKHNuYXAuc3RhZ2UgPCAzKSB7XG4gICAgICAgIHRoaXMuc2ltLnN0YXJ0U3RhZ2UoKHNuYXAuc3RhZ2UgKyAxKSBhcyAxIHwgMiB8IDMsIGZhbHNlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2ltLnN0YXJ0U3RhZ2UoMSwgdHJ1ZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN1bW1hcnktcmVwbGF5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgY29uc3Qgc25hcCA9IHRoaXMuc2ltLmdldFNuYXBzaG90KCk7XG4gICAgICB0aGlzLnNpbS5zdGFydFN0YWdlKHNuYXAuc3RhZ2UgYXMgMSB8IDIgfCAzLCBmYWxzZSk7XG4gICAgfSk7XG5cbiAgICAvLyBHbG9zc2FyeSBvcGVuL2Nsb3NlXG4gICAgY29uc3Qgb3Blbkdsb3NzYXJ5ID0gKCkgPT4ge1xuICAgICAgc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlXYXNQYXVzZWQgPSB0aGlzLnNpbS5nZXRTbmFwc2hvdCgpLnBhdXNlZDtcbiAgICAgIHRoaXMuc2ltLnNldFBhdXNlZCh0cnVlKTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9O1xuICAgIGNvbnN0IGNsb3NlR2xvc3NhcnkgPSAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgaWYgKCF0aGlzLmdsb3NzYXJ5V2FzUGF1c2VkKSB7XG4gICAgICAgIHRoaXMuc2ltLnNldFBhdXNlZChmYWxzZSk7XG4gICAgICB9XG4gICAgfTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgb3Blbkdsb3NzYXJ5KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRpdGxlLWdsb3NzYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgb3Blbkdsb3NzYXJ5KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5LWNsb3NlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgY2xvc2VHbG9zc2FyeSk7XG5cbiAgICAvLyBNdXRlIHRvZ2dsZVxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciBkZXNrdG9wIGFjY2Vzc2liaWxpdHlcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIHNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJyAmJiAhdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgY2xvc2VHbG9zc2FyeSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBpZiAoIXRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgICAgICB0aGlzLnNpbS5kaXNtaXNzQ29uY2VwdCgpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBpZiAoIXRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICBzb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICAgIHRoaXMuc2ltLnN0YXJ0U3RhZ2UodGhpcy5zZWxlY3RlZFN0YWdlLCB0aGlzLnNlbGVjdGVkU3RhZ2UgPT09IDEpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kU2ltRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc2ltLm9uKCdzdGF0ZScsIChzbmFwKSA9PiB0aGlzLnJlbmRlclN0YXRlKHNuYXApKTtcbiAgICB0aGlzLnNpbS5vbignY29uY2VwdCcsIChjYXJkKSA9PiB0aGlzLnJlbmRlckNvbmNlcHQoY2FyZCkpO1xuICAgIHRoaXMuc2ltLm9uKCd0b2FzdCcsICh0KSA9PiB0aGlzLnNob3dUb2FzdCh0LnRleHQsIHQudG9uZSkpO1xuICAgIHRoaXMuc2ltLm9uKCdzdGFnZV9jbGVhcicsIChwYXlsb2FkKSA9PiB7XG4gICAgICB0aGlzLnJlbmRlclN1bW1hcnkocGF5bG9hZCk7XG4gICAgICB0aGlzLm9uUHJvZ3Jlc3NTYXZlKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVMYWJlbCgpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHNvdW5kLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNdXRlZCcgOiAnU0ZYIE9uJztcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU3RhdGUoc25hcDogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBpc1BsYXlpbmcgPSBzbmFwLnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nKTtcbiAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nKTtcblxuICAgIGlmICghaXNQbGF5aW5nKSByZXR1cm47XG5cbiAgICBjb25zdCBzdGFnZUNmZyA9IFNUQUdFU1tzbmFwLnN0YWdlIC0gMV0gPz8gU1RBR0VTWzBdO1xuICAgIHRoaXMuaHVkU3RhZ2VMYWJlbC50ZXh0Q29udGVudCA9IGBTVEFHRSAke3NuYXAuc3RhZ2V9YDtcbiAgICB0aGlzLmh1ZFN0YWdlTmFtZS50ZXh0Q29udGVudCA9IHN0YWdlQ2ZnLnNob3J0TmFtZTtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuc2NvcmUpO1xuICAgIHRoaXMuaHVkR2h6LnRleHRDb250ZW50ID0gYCR7c25hcC50aHJvdWdocHV0R2h6LnRvRml4ZWQoMSl9IEdIemA7XG4gICAgdGhpcy5odWRTdHJlYWsudGV4dENvbnRlbnQgPSBzbmFwLm92ZXJjbG9ja0FjdGl2ZSA/ICdPVkVSQ0xPQ0shJyA6IGAke3NuYXAuc3RyZWFrfSAvIDRgO1xuICAgIHRoaXMuaHVkUHJvZ3Jlc3MudGV4dENvbnRlbnQgPSBgJHtzbmFwLnN0ZXBJbmRleH0gLyAke3NuYXAudG90YWxTdGVwc31gO1xuXG4gICAgdGhpcy5odWRTdHJlYWtQaWxsLmNsYXNzTGlzdC50b2dnbGUoJ292ZXJjbG9jay1waWxsJywgc25hcC5vdmVyY2xvY2tBY3RpdmUpO1xuICAgIHRoaXMuaHVkQ2xvY2tQaWxsLmNsYXNzTGlzdC50b2dnbGUoJ292ZXJjbG9jay1waWxsJywgc25hcC5vdmVyY2xvY2tBY3RpdmUpO1xuXG4gICAgY29uc3Qgc3RlcCA9IHNuYXAuYWN0aXZlU3RlcDtcbiAgICBpZiAoc3RlcCkge1xuICAgICAgdGhpcy5kaXJlY3RpdmVQaGFzZS50ZXh0Q29udGVudCA9IGAke3N0ZXAucGhhc2V9IFBIQVNFIFx1MjAyMiBSRUFMIFdPUkxEOiAke3N0YWdlQ2ZnLnJlYWxXb3JsZENvbnRleHQudG9VcHBlckNhc2UoKX1gO1xuICAgICAgdGhpcy5kaXJlY3RpdmVUZXh0LnRleHRDb250ZW50ID0gc3RlcC5wcm9tcHQ7XG5cbiAgICAgIGlmIChzdGVwLnBpcGVsaW5lKSB7XG4gICAgICAgIHRoaXMucGlwZWxpbmVTbG90cy5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwaXBlLWNoaXAgJHtzdGVwLnBpcGVsaW5lLmlmU2xvdCAhPT0gJ1x1MjAxNCcgPyAnYWN0aXZlLWZldGNoJyA6ICcnfVwiPklGOiAke3N0ZXAucGlwZWxpbmUuaWZTbG90fTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInBpcGUtY2hpcCAke3N0ZXAucGlwZWxpbmUuaWRTbG90ICE9PSAnXHUyMDE0JyA/ICdhY3RpdmUtZGVjb2RlJyA6ICcnfVwiPklEOiAke3N0ZXAucGlwZWxpbmUuaWRTbG90fTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInBpcGUtY2hpcCAke3N0ZXAucGlwZWxpbmUuZXhTbG90ICE9PSAnXHUyMDE0JyA/ICdhY3RpdmUtZXhlY3V0ZScgOiAnJ31cIj5FWDogJHtzdGVwLnBpcGVsaW5lLmV4U2xvdH08L3NwYW4+XG4gICAgICAgIGA7XG4gICAgICB9XG5cbiAgICAgIHRoaXMucmVuZGVyU3BlY2lhbEFjdGlvbnMoc3RlcCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTcGVjaWFsQWN0aW9ucyhzdGVwOiBOb25OdWxsYWJsZTxHYW1lU3RhdGVTbmFwc2hvdFsnYWN0aXZlU3RlcCddPik6IHZvaWQge1xuICAgIGlmIChzdGVwLmlzSGF6YXJkKSB7XG4gICAgICB0aGlzLnNwZWNpYWxBY3Rpb25zLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zcGVjaWFsQWN0aW9ucy5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJhY3Rpb24tY2hpcC1idG4gaGF6YXJkLWZ3ZFwiIGlkPVwiYnRuLWZ3ZC1ieXBhc3NcIiB0eXBlPVwiYnV0dG9uXCI+XHUyNkExIEZvcndhcmRpbmcgQnlwYXNzIChGV0QpPC9idXR0b24+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJhY3Rpb24tY2hpcC1idG5cIiBpZD1cImJ0bi1oYXphcmQtbm9wXCIgdHlwZT1cImJ1dHRvblwiPlx1MjNGOCBXYWl0IDEgVGljayAoTk9QKTwvYnV0dG9uPlxuICAgICAgYDtcbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZndkLWJ5cGFzcycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zaW0ucm91dGVCdXMoJ0FMVV9GV0QnKTtcbiAgICAgIH0pO1xuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oYXphcmQtbm9wJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnNpbS5yZXNvbHZlSGF6YXJkV2l0aFdhaXQoKTtcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzdGVwLmlzQnJhbmNoKSB7XG4gICAgICB0aGlzLnNwZWNpYWxBY3Rpb25zLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zcGVjaWFsQWN0aW9ucy5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJhY3Rpb24tY2hpcC1idG4gYnJhbmNoLXRha2VuXCIgaWQ9XCJidG4tYnJhbmNoLXRha2VuXCIgdHlwZT1cImJ1dHRvblwiPlx1MjFBQSBQcmVkaWN0IFRBS0VOIChKdW1wKTwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYWN0aW9uLWNoaXAtYnRuIGJyYW5jaC1ub3RcIiBpZD1cImJ0bi1icmFuY2gtbm90XCIgdHlwZT1cImJ1dHRvblwiPlx1MjdBMSBQcmVkaWN0IE5PVCBUQUtFTiAoRXhpdCk8L2J1dHRvbj5cbiAgICAgIGA7XG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJyYW5jaC10YWtlbicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zaW0uY2hvb3NlQnJhbmNoKCdUQUtFTicpO1xuICAgICAgfSk7XG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJyYW5jaC1ub3QnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc2ltLmNob29zZUJyYW5jaCgnTk9UX1RBS0VOJyk7XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnNwZWNpYWxBY3Rpb25zLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3BlY2lhbEFjdGlvbnMuaW5uZXJIVE1MID0gJyc7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNvbmNlcHQoY2FyZDogQ29uY2VwdENhcmQgfCBudWxsKTogdm9pZCB7XG4gICAgaWYgKCFjYXJkKSB7XG4gICAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5jb25jZXB0VGFnLnRleHRDb250ZW50ID0gY2FyZC50YWc7XG4gICAgdGhpcy5jb25jZXB0VGl0bGUudGV4dENvbnRlbnQgPSBjYXJkLnRpdGxlO1xuICAgIHRoaXMuY29uY2VwdEJvZHkudGV4dENvbnRlbnQgPSBjYXJkLmJvZHk7XG4gICAgdGhpcy5jb25jZXB0UmVhbHdvcmxkLmlubmVySFRNTCA9IGA8c3Ryb25nPlJlYWwtV29ybGQgQ29udGV4dDo8L3N0cm9uZz4gJHtjYXJkLnJlYWxXb3JsZC5yZXBsYWNlKC9eUmVhbC1Xb3JsZCBMaW5rOlxccyovaSwgJycpfWA7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclN1bW1hcnkocGF5bG9hZDoge1xuICAgIHN0YWdlOiBTdGFnZUNvbmZpZztcbiAgICBpc0ZpbmFsVmljdG9yeTogYm9vbGVhbjtcbiAgICBzY29yZTogbnVtYmVyO1xuICAgIHBlYWtHaHo6IG51bWJlcjtcbiAgICBzdGFsbHM6IG51bWJlcjtcbiAgICBvdmVyY2xvY2tDb3VudDogbnVtYmVyO1xuICB9KTogdm9pZCB7XG4gICAgdGhpcy5zdW1tYXJ5VGFnLnRleHRDb250ZW50ID0gcGF5bG9hZC5pc0ZpbmFsVmljdG9yeVxuICAgICAgPyAnQUxMIDMgU1RBR0VTIE1BU1RFUkVEISdcbiAgICAgIDogYFNUQUdFICR7cGF5bG9hZC5zdGFnZS5zdGFnZU51bWJlcn0gQ09NUExFVEVgO1xuICAgIHRoaXMuc3VtbWFyeVRpdGxlLnRleHRDb250ZW50ID0gcGF5bG9hZC5pc0ZpbmFsVmljdG9yeVxuICAgICAgPyAnTWFzdGVyIENQVSBDb25kdWN0b3IhJ1xuICAgICAgOiBgJHtwYXlsb2FkLnN0YWdlLm5hbWV9IENsZWFyZWQhYDtcbiAgICB0aGlzLnN1bW1hcnlCb2R5LnRleHRDb250ZW50ID0gcGF5bG9hZC5pc0ZpbmFsVmljdG9yeVxuICAgICAgPyAnWW91IG9yY2hlc3RyYXRlZCBGZXRjaC1EZWNvZGUtRXhlY3V0ZSwgUGlwZWxpbmluZywgRGF0YSBIYXphcmQgRm9yd2FyZGluZywgYW5kIEJyYW5jaCBQcmVkaWN0aW9uIHRvIHRyaXBsZSBDUFUgdGhyb3VnaHB1dCEnXG4gICAgICA6IGBSZWFkeSB0byB1cGdyYWRlIHRoZSBwcm9jZXNzb3I/IE5leHQgdXA6ICR7U1RBR0VTW3BheWxvYWQuc3RhZ2Uuc3RhZ2VOdW1iZXJdPy5uYW1lID8/ICdOZXh0IFN0YWdlJ30hYDtcblxuICAgIHRoaXMuc3VtbWFyeVNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHBheWxvYWQuc2NvcmUpO1xuICAgIHRoaXMuc3VtbWFyeUdoei50ZXh0Q29udGVudCA9IGAke3BheWxvYWQucGVha0doei50b0ZpeGVkKDEpfSBHSHpgO1xuICAgIHRoaXMuc3VtbWFyeVN0YWxscy50ZXh0Q29udGVudCA9IFN0cmluZyhwYXlsb2FkLnN0YWxscyk7XG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmNsb2Nrcy50ZXh0Q29udGVudCA9IFN0cmluZyhwYXlsb2FkLm92ZXJjbG9ja0NvdW50KTtcbiAgICB0aGlzLnN1bW1hcnlSZWFsd29ybGQuaW5uZXJIVE1MID0gYDxzdHJvbmc+UmVhbC1Xb3JsZCBJbXBhY3QgKCR7cGF5bG9hZC5zdGFnZS5yZWFsV29ybGRDb250ZXh0fSk6PC9zdHJvbmc+ICR7cGF5bG9hZC5zdGFnZS5yZWFsV29ybGRTdW1tYXJ5fWA7XG5cbiAgICB0aGlzLmJ0blN1bW1hcnlOZXh0LnRleHRDb250ZW50ID0gcGF5bG9hZC5pc0ZpbmFsVmljdG9yeVxuICAgICAgPyAnUGxheSBBZ2FpbiBmcm9tIFN0YWdlIDEnXG4gICAgICA6IGBVbmxvY2sgU3RhZ2UgJHtwYXlsb2FkLnN0YWdlLnN0YWdlTnVtYmVyICsgMX1gO1xuICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QodGV4dDogc3RyaW5nLCB0b25lOiAnaW5mbycgfCAnc3RhbGwnIHwgJ292ZXJjbG9jaycpOiB2b2lkIHtcbiAgICB0aGlzLnRvYXN0QmFubmVyLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTmFtZSA9IHRvbmUgPT09ICdpbmZvJyA/ICcnIDogdG9uZTtcbiAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZW91dCk7XG4gICAgfVxuICAgIHRoaXMudG9hc3RUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy50b2FzdEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9LCAyNjAwKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdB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
