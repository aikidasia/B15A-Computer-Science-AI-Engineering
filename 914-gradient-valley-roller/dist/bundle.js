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

  // ../tmp/pf-build-phaser-shim-Fou5zO/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Fou5zO/phaser-global-shim.cjs"(exports, module) {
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
  var GameAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.68,
        muteStorageKey: "gvr_muted",
        defaultSfxMinGapMs: 70
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/bgm_ambient.mp3",
        bounce: "assets/audio/sfx_bounce.wav",
        roll: "assets/audio/sfx_roll.wav",
        alert: "assets/audio/sfx_alert.wav",
        complete: "assets/audio/sfx_complete.wav",
        click: "assets/audio/sfx_click.wav",
        halt: "assets/audio/sfx_halt.wav",
        fog: "assets/audio/sfx_fog.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
      }
    }
    playBounce(intensity = 1) {
      const rate = 0.88 + Math.min(0.35, intensity * 0.25);
      this.mgr.playSfx("bounce", { volume: Math.min(0.85, 0.45 + intensity * 0.35), rate, jitter: 0.05, minGapMs: 110 });
    }
    playRoll(speed = 0.5) {
      const rate = 0.8 + Math.min(0.6, speed * 0.5);
      this.mgr.playSfx("roll", { volume: 0.22, rate, jitter: 0.04, minGapMs: 180 });
    }
    playAlert() {
      this.mgr.playSfx("alert", { volume: 0.58, minGapMs: 900 });
    }
    playFog() {
      this.mgr.playSfx("fog", { volume: 0.52, minGapMs: 2e3 });
    }
    playHalt() {
      this.mgr.playSfx("halt", { volume: 0.72, minGapMs: 100 });
    }
    playComplete() {
      this.mgr.playSfx("complete", { volume: 0.75, minGapMs: 250 });
    }
    playClick() {
      this.mgr.playSfx("click", { volume: 0.42, jitter: 0.03, minGapMs: 45 });
    }
    toggleMute() {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/concepts.ts
  var CONCEPTS = {
    gradient_descent: {
      key: "gradient_descent",
      title: "Gradient Descent",
      tag: "CORE CONCEPT",
      body: "Training an AI is like rolling a glowing ball downhill on a foggy mountain map. High areas mean big mistakes (high Loss), while deep valleys mean accurate predictions (low Loss).",
      tip: "Follow the cyan arrow\u2014it points in the steepest downhill direction!"
    },
    learning_rate: {
      key: "learning_rate",
      title: "Learning Rate (Step Size)",
      tag: "HYPERPARAMETER",
      body: "Learning Rate controls how big each downhill step is. Too high? Your optimizer bounces wildly across the valley walls! Too low? It creeps along and gets stuck in tiny dips.",
      tip: "Lower Learning Rate into the middle range (0.15\u20130.35) to stop wild bouncing and roll smoothly."
    },
    momentum: {
      key: "momentum",
      title: "Momentum (Roll Carry)",
      tag: "HYPERPARAMETER",
      body: "Momentum acts like a heavy bowling ball: it remembers past speed so you can coast through flat spots and hop out of shallow dips. Too much momentum slides you right past the valley up the opposite slope!",
      tip: "Use medium Momentum (0.40\u20130.65) to glide past small bumps without overshooting."
    },
    regularization: {
      key: "regularization",
      title: "Regularization (Smoothness)",
      tag: "ANTI-OVERFITTING",
      body: "Regularization rewards simpler AI rules by smoothing out jagged, noisy bumps on the loss map. It keeps your AI focused on the big pattern instead of memorizing random noise.",
      tip: "Raise Regularization on rugged maps to flatten noisy ridges and delay the overfitting fog!"
    },
    local_minimum: {
      key: "local_minimum",
      title: "Local Minimum (Decoy Dip)",
      tag: "LANDSCAPE TRAP",
      body: "A Local Minimum is a shallow bowl that feels like the bottom nearby, even though a much deeper Global Minimum lies over the next ridge.",
      tip: "Boost Learning Rate or Momentum slightly to roll out of a shallow dip and reach the emerald Global Minimum!"
    },
    global_minimum: {
      key: "global_minimum",
      title: "Global Minimum (Deepest Valley)",
      tag: "GOAL TARGET",
      body: "The Global Minimum is the lowest point on the entire landscape\u2014marked by the glowing emerald beacon. Reaching it gives your AI the best possible accuracy.",
      tip: "Aim your optimizer into the emerald rings, then watch the Validation Loss curve closely."
    },
    overfitting: {
      key: "overfitting",
      title: "Overfitting & Early Stopping",
      tag: "CHECKPOINT ALERT",
      body: "Overfitting happens when an AI memorizes its practice quiz instead of learning real patterns. Training Loss keeps dropping, but Validation Loss (new test data) starts rising and fog rolls in!",
      tip: "The moment the Validation curve turns upward and the Checkpoint Alert blinks, hit HALT TRAINING to save your best model!"
    }
  };
  var CONCEPT_ORDER = [
    "gradient_descent",
    "learning_rate",
    "momentum",
    "regularization",
    "local_minimum",
    "global_minimum",
    "overfitting"
  ];

  // src/levels.ts
  var LEVELS = [
    {
      id: 0,
      name: "Guided Lab: First Descent",
      shortName: "0. Tutorial",
      scenario: "Interactive AI Training Walkthrough",
      isTutorial: true,
      startPos: { x: -0.68, y: -0.45 },
      defaultParams: {
        learningRate: 0.88,
        momentum: 0.25,
        regularization: 0.15
      },
      valleys: [
        { x: 0.22, y: 0.18, depth: 0.82, sigma: 0.44, isGlobal: true, label: "Global Min" }
      ],
      ridgeAmp: 0,
      ridgeFreq: 3,
      bowlCurvature: 0.52,
      overfitRate: 0.22,
      targetLoss: 0.24,
      starThresholds: [0.24, 0.17, 0.12],
      successMessage: "Tutorial complete! You mastered step size, momentum carry, and halting before overfitting."
    },
    {
      id: 1,
      name: "Simple Bowl",
      shortName: "1. Simple Bowl",
      scenario: "Wildlife Camera: Fox vs. Squirrel Classifier",
      startPos: { x: -0.72, y: -0.52 },
      defaultParams: {
        learningRate: 0.24,
        momentum: 0.35,
        regularization: 0.2
      },
      valleys: [
        { x: 0.26, y: 0.22, depth: 0.86, sigma: 0.48, isGlobal: true, label: "Global Min" }
      ],
      ridgeAmp: 0.02,
      ridgeFreq: 4,
      bowlCurvature: 0.48,
      overfitRate: 0.24,
      targetLoss: 0.2,
      starThresholds: [0.2, 0.14, 0.1],
      introConcept: "global_minimum",
      successMessage: "Your wildlife camera accurately identifies forest animals on brand-new trail photos!"
    },
    {
      id: 2,
      name: "Twin Valleys",
      shortName: "2. Twin Valleys",
      scenario: "Weather Forecaster: Escaping a Local Pattern",
      startPos: { x: -0.74, y: -0.15 },
      defaultParams: {
        learningRate: 0.1,
        momentum: 0.2,
        regularization: 0.2
      },
      valleys: [
        { x: -0.32, y: -0.05, depth: 0.48, sigma: 0.26, isGlobal: false, label: "Local Min" },
        { x: 0.42, y: 0.2, depth: 0.9, sigma: 0.36, isGlobal: true, label: "Global Min" }
      ],
      ridgeAmp: 0.04,
      ridgeFreq: 4.5,
      bowlCurvature: 0.42,
      overfitRate: 0.25,
      targetLoss: 0.19,
      starThresholds: [0.19, 0.13, 0.09],
      introConcept: "local_minimum",
      successMessage: "You escaped the shallow decoy dip! Your weather model predicts storms reliably."
    },
    {
      id: 3,
      name: "Rugged Ridge",
      shortName: "3. Rugged Ridge",
      scenario: "Farm Drone: Filtering Noisy Leaf Scans",
      startPos: { x: -0.72, y: 0.56 },
      defaultParams: {
        learningRate: 0.26,
        momentum: 0.45,
        regularization: 0.05
      },
      valleys: [
        { x: -0.22, y: 0.18, depth: 0.42, sigma: 0.22, isGlobal: false, label: "Local Min" },
        { x: 0.38, y: -0.26, depth: 0.92, sigma: 0.34, isGlobal: true, label: "Global Min" }
      ],
      ridgeAmp: 0.15,
      ridgeFreq: 7.2,
      bowlCurvature: 0.4,
      overfitRate: 0.34,
      targetLoss: 0.2,
      starThresholds: [0.2, 0.14, 0.1],
      introConcept: "regularization",
      successMessage: "Regularization smoothed out the sensor noise so the farm drone spots crop stress cleanly!"
    },
    {
      id: 4,
      name: "Crater Labyrinth",
      shortName: "4. Crater Lab",
      scenario: "Mars Rover: Real-Time Terrain Vision",
      startPos: { x: -0.75, y: -0.62 },
      defaultParams: {
        learningRate: 0.22,
        momentum: 0.4,
        regularization: 0.15
      },
      valleys: [
        { x: -0.35, y: -0.25, depth: 0.46, sigma: 0.22, isGlobal: false, label: "Local Min A" },
        { x: 0.2, y: -0.38, depth: 0.5, sigma: 0.23, isGlobal: false, label: "Local Min B" },
        { x: -0.18, y: 0.4, depth: 0.44, sigma: 0.22, isGlobal: false, label: "Local Min C" },
        { x: 0.46, y: 0.34, depth: 0.94, sigma: 0.32, isGlobal: true, label: "Global Min" }
      ],
      ridgeAmp: 0.12,
      ridgeFreq: 6.5,
      bowlCurvature: 0.38,
      overfitRate: 0.38,
      targetLoss: 0.19,
      starThresholds: [0.19, 0.13, 0.09],
      successMessage: "Master Optimizer! Your Mars rover vision net navigates unseen craters with pinpoint precision."
    }
  ];

  // src/hud.ts
  var HudController = class {
    sim;
    cb;
    saveData;
    titleOverlay;
    titleLevels;
    uiRoot;
    hudLevelName;
    hudScenario;
    hudTarget;
    hudEpoch;
    checkpointBanner;
    tutorialPill;
    tutorialStepBadge;
    tutorialPillText;
    chartCanvas;
    chartCtx;
    valTrainLoss;
    valValLoss;
    readoutValWrap;
    sliderLr;
    sliderMom;
    sliderReg;
    readoutLr;
    readoutMom;
    readoutReg;
    groupLr;
    groupMom;
    groupReg;
    btnHalt;
    btnReset;
    btnMute;
    modalBackdrop;
    modalCard;
    constructor(sim, saveData, cb) {
      this.sim = sim;
      this.saveData = saveData;
      this.cb = cb;
      this.titleOverlay = this.el("title-overlay");
      this.titleLevels = this.el("title-levels");
      this.uiRoot = this.el("ui-root");
      this.hudLevelName = this.el("hud-level-name");
      this.hudScenario = this.el("hud-scenario");
      this.hudTarget = this.el("hud-target");
      this.hudEpoch = this.el("hud-epoch");
      this.checkpointBanner = this.el("checkpoint-banner");
      this.tutorialPill = this.el("tutorial-pill");
      this.tutorialStepBadge = this.el("tutorial-step-badge");
      this.tutorialPillText = this.el("tutorial-pill-text");
      this.chartCanvas = this.el("loss-chart-canvas");
      this.chartCtx = this.chartCanvas.getContext("2d");
      this.valTrainLoss = this.el("val-train-loss");
      this.valValLoss = this.el("val-val-loss");
      this.readoutValWrap = this.el("readout-val-wrap");
      this.sliderLr = this.el("slider-lr");
      this.sliderMom = this.el("slider-mom");
      this.sliderReg = this.el("slider-reg");
      this.readoutLr = this.el("readout-lr");
      this.readoutMom = this.el("readout-mom");
      this.readoutReg = this.el("readout-reg");
      this.groupLr = this.el("group-lr");
      this.groupMom = this.el("group-mom");
      this.groupReg = this.el("group-reg");
      this.btnHalt = this.el("btn-halt");
      this.btnReset = this.el("btn-reset");
      this.btnMute = this.el("btn-mute");
      this.modalBackdrop = this.el("modal-backdrop");
      this.modalCard = this.el("modal-card");
      this.bindEvents();
      this.renderTitleLevels();
    }
    el(id) {
      const node = document.getElementById(id);
      if (!node) throw new Error(`Missing HUD element #${id}`);
      return node;
    }
    bindEvents() {
      const startBtn = this.el("btn-start");
      startBtn.addEventListener("click", () => {
        this.cb.onClickSound();
        const firstLevel = this.saveData.tutorialCompleted ? 1 : 0;
        this.cb.onStartGame(firstLevel);
      });
      this.sliderLr.addEventListener("input", () => {
        const val = parseFloat(this.sliderLr.value);
        this.readoutLr.textContent = val.toFixed(2);
        this.cb.onParamChange("learningRate", val);
      });
      this.sliderMom.addEventListener("input", () => {
        const val = parseFloat(this.sliderMom.value);
        this.readoutMom.textContent = val.toFixed(2);
        this.cb.onParamChange("momentum", val);
      });
      this.sliderReg.addEventListener("input", () => {
        const val = parseFloat(this.sliderReg.value);
        this.readoutReg.textContent = val.toFixed(2);
        this.cb.onParamChange("regularization", val);
      });
      this.btnHalt.addEventListener("click", () => {
        this.cb.onHaltTraining();
      });
      this.btnReset.addEventListener("click", () => {
        this.cb.onClickSound();
        this.cb.onResetRun();
      });
      this.el("btn-glossary").addEventListener("click", () => {
        this.cb.onClickSound();
        this.openGlossaryModal();
      });
      this.el("btn-levels").addEventListener("click", () => {
        this.cb.onClickSound();
        this.openLevelSelectModal();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.btnMute.textContent = muted ? "MUTE" : "SFX";
      });
    }
    updateSaveData(saveData) {
      this.saveData = saveData;
      this.renderTitleLevels();
    }
    setMutedLabel(muted) {
      this.btnMute.textContent = muted ? "MUTE" : "SFX";
    }
    renderTitleLevels() {
      this.titleLevels.innerHTML = "";
      for (const lvl of LEVELS) {
        const rec = this.saveData.records[lvl.id];
        const starsStr = rec ? "\u2605".repeat(rec.stars) + "\u2606".repeat(3 - rec.stars) : "";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "level-pill";
        btn.innerHTML = `<span>${lvl.shortName}</span>${starsStr ? `<span class="stars">${starsStr}</span>` : ""}`;
        btn.addEventListener("click", () => {
          this.cb.onClickSound();
          this.cb.onStartGame(lvl.id);
        });
        this.titleLevels.appendChild(btn);
      }
    }
    showTitle() {
      this.closeModal();
      this.titleOverlay.classList.remove("hidden");
      this.uiRoot.classList.add("hidden");
      this.renderTitleLevels();
    }
    showGameplay() {
      this.titleOverlay.classList.add("hidden");
      this.uiRoot.classList.remove("hidden");
      this.syncLevelHeader();
      this.syncSlidersFromSim();
      this.updateLiveHud();
    }
    syncLevelHeader() {
      const lvl = this.sim.level;
      this.hudLevelName.textContent = lvl.name;
      this.hudScenario.textContent = lvl.scenario;
      this.hudTarget.textContent = `<= ${lvl.targetLoss.toFixed(2)}`;
    }
    syncSlidersFromSim() {
      const p = this.sim.params;
      this.sliderLr.value = p.learningRate.toFixed(2);
      this.sliderMom.value = p.momentum.toFixed(2);
      this.sliderReg.value = p.regularization.toFixed(2);
      this.readoutLr.textContent = p.learningRate.toFixed(2);
      this.readoutMom.textContent = p.momentum.toFixed(2);
      this.readoutReg.textContent = p.regularization.toFixed(2);
    }
    updateTutorialBanner(stage) {
      this.groupLr.classList.remove("highlight");
      this.groupMom.classList.remove("highlight");
      this.groupReg.classList.remove("highlight");
      if (stage === "none" || stage === "done") {
        this.tutorialPill.classList.add("hidden");
        return;
      }
      this.tutorialPill.classList.remove("hidden");
      if (stage === "bounce_watch") {
        this.tutorialStepBadge.textContent = "STEP 1/3";
        this.tutorialPillText.textContent = "Watch how a huge Learning Rate (0.88) bounces wildly off the walls!";
      } else if (stage === "bounce_fix") {
        this.tutorialStepBadge.textContent = "STEP 1/3";
        this.tutorialPillText.textContent = "Slide Learning Rate down below 0.40 to stop the wild bouncing.";
        this.groupLr.classList.add("highlight");
      } else if (stage === "momentum_watch") {
        this.tutorialStepBadge.textContent = "STEP 2/3";
        this.tutorialPillText.textContent = "Watch high Momentum (0.92) carry the orb past the valley up the far slope!";
      } else if (stage === "momentum_fix") {
        this.tutorialStepBadge.textContent = "STEP 2/3";
        this.tutorialPillText.textContent = "Lower Momentum below 0.65 so the orb settles into the emerald valley.";
        this.groupMom.classList.add("highlight");
      } else if (stage === "overfit_watch") {
        this.tutorialStepBadge.textContent = "STEP 3/3";
        this.tutorialPillText.textContent = "Watch the Loss Chart! When Validation Loss rises & fog rolls in, hit HALT TRAINING!";
      }
    }
    updateLiveHud() {
      this.hudEpoch.textContent = String(this.sim.epoch);
      this.valTrainLoss.textContent = this.sim.trainLoss.toFixed(2);
      this.valValLoss.textContent = this.sim.valLoss.toFixed(2);
      if (this.sim.checkpointAlert) {
        this.checkpointBanner.classList.remove("hidden");
        this.btnHalt.classList.add("urgent");
        this.btnHalt.textContent = "HALT NOW!";
        this.readoutValWrap.classList.add("danger");
      } else {
        this.checkpointBanner.classList.add("hidden");
        this.btnHalt.classList.remove("urgent");
        this.btnHalt.textContent = "Halt Training";
        this.readoutValWrap.classList.remove("danger");
      }
      this.drawLossChart();
    }
    drawLossChart() {
      const ctx = this.chartCtx;
      if (!ctx) return;
      const w = this.chartCanvas.width;
      const h = this.chartCanvas.height;
      ctx.clearRect(0, 0, w, h);
      const padL = 26;
      const padR = 8;
      const padT = 10;
      const padB = 14;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1;
      for (const yFrac of [0.25, 0.5, 0.75]) {
        const y = padT + plotH * yFrac;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
      }
      const targetY = padT + plotH * (1 - Math.min(1, this.sim.level.targetLoss));
      ctx.strokeStyle = "rgba(52, 211, 153, 0.5)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, targetY);
      ctx.lineTo(w - padR, targetY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(148, 163, 184, 0.75)";
      ctx.font = 'bold 9px "Space Mono", monospace';
      ctx.fillText("1.0", 2, padT + 6);
      ctx.fillText("0.0", 2, padT + plotH + 3);
      const hist = this.sim.history;
      if (hist.length < 2) return;
      const toX = (i) => padL + i / Math.max(1, hist.length - 1) * plotW;
      const toY = (val) => padT + plotH * (1 - Math.max(0, Math.min(1, val)));
      ctx.fillStyle = "rgba(244, 63, 94, 0.16)";
      ctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const x = toX(i);
        const y = toY(hist[i].val);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = hist.length - 1; i >= 0; i--) {
        ctx.lineTo(toX(i), toY(hist[i].train));
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const x = toX(i);
        const y = toY(hist[i].train);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = this.sim.checkpointAlert ? "#fb7185" : "#fbbf24";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const x = toX(i);
        const y = toY(hist[i].val);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      let bestIdx = 0;
      for (let i = 1; i < hist.length; i++) {
        if (hist[i].val < hist[bestIdx].val) bestIdx = i;
      }
      const bx = toX(bestIdx);
      const by = toY(hist[bestIdx].val);
      ctx.fillStyle = "#34d399";
      ctx.beginPath();
      ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    openConceptModal(key, onClose) {
      const c = CONCEPTS[key];
      if (!c) return;
      this.modalCard.innerHTML = `
      <div class="modal-tag">${c.tag}</div>
      <h2 class="modal-title">${c.title}</h2>
      <p class="modal-body">${c.body}</p>
      <div class="modal-tip"><strong>Lab Tip:</strong> ${c.tip}</div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="btn-primary" type="button">GOT IT</button>
      </div>
    `;
      this.openModal();
      this.el("modal-ok-btn").addEventListener("click", () => {
        this.cb.onClickSound();
        this.closeModal();
        onClose?.();
      });
    }
    openRunSummaryModal(summary) {
      const lvl = LEVELS.find((l) => l.id === summary.levelId) ?? LEVELS[0];
      const nextLvl = LEVELS.find((l) => l.id === summary.levelId + 1);
      const starsText = "\u2605".repeat(summary.stars) + "\u2606".repeat(3 - summary.stars);
      const tagText = summary.passed ? "MODEL SAVED" : "TRY AGAIN";
      const heading = summary.passed ? `${lvl.name} Complete!` : "Training Needs Tuning";
      this.modalCard.innerHTML = `
      <div class="modal-tag">${tagText}</div>
      <h2 class="modal-title">${heading}</h2>
      <div class="modal-stars">${starsText}</div>
      <div class="summary-stats">
        <div class="summary-box">
          <div class="k">Validation Loss</div>
          <div class="v">${summary.finalValLoss.toFixed(2)}</div>
        </div>
        <div class="summary-box">
          <div class="k">Real-World Accuracy</div>
          <div class="v">${summary.accuracyPct}%</div>
        </div>
      </div>
      <p class="modal-body">${summary.feedback}</p>
      <div class="modal-actions">
        <button id="summary-retry" class="btn-secondary" type="button">Retry Level</button>
        ${nextLvl && summary.passed ? `<button id="summary-next" class="btn-primary" type="button">Next: ${nextLvl.shortName}</button>` : ""}
        ${!nextLvl && summary.passed ? `<button id="summary-home" class="btn-primary" type="button">All Levels</button>` : ""}
      </div>
    `;
      this.openModal();
      this.el("summary-retry").addEventListener("click", () => {
        this.cb.onClickSound();
        this.closeModal();
        this.cb.onResetRun();
      });
      const nextBtn = document.getElementById("summary-next");
      if (nextBtn && nextLvl) {
        nextBtn.addEventListener("click", () => {
          this.cb.onClickSound();
          this.closeModal();
          this.cb.onStartGame(nextLvl.id);
        });
      }
      const homeBtn = document.getElementById("summary-home");
      if (homeBtn) {
        homeBtn.addEventListener("click", () => {
          this.cb.onClickSound();
          this.closeModal();
          this.openLevelSelectModal();
        });
      }
    }
    openGlossaryModal() {
      const itemsHtml = CONCEPT_ORDER.map((key) => {
        const c = CONCEPTS[key];
        return `
        <div class="glossary-item">
          <div class="glossary-term">${c.title}</div>
          <div class="glossary-def">${c.body}</div>
        </div>
      `;
      }).join("");
      this.modalCard.innerHTML = `
      <div class="modal-tag">K-12 AI VOCABULARY</div>
      <h2 class="modal-title">Optimizer Field Guide</h2>
      <div>${itemsHtml}</div>
      <div class="modal-actions" style="margin-top: 14px;">
        <button id="modal-close-glossary" class="btn-primary" type="button">RESUME</button>
      </div>
    `;
      this.openModal();
      this.el("modal-close-glossary").addEventListener("click", () => {
        this.cb.onClickSound();
        this.closeModal();
      });
    }
    openLevelSelectModal() {
      const listHtml = LEVELS.map((lvl) => {
        const rec = this.saveData.records[lvl.id];
        const stars = rec ? "\u2605".repeat(rec.stars) + "\u2606".repeat(3 - rec.stars) : "\u2606\u2606\u2606";
        return `
        <button type="button" class="btn-secondary" data-lvl-id="${lvl.id}" style="width:100%; justify-content:space-between; margin-bottom:8px;">
          <span>${lvl.shortName} \u2014 ${lvl.name}</span>
          <span style="color:#fbbf24;">${stars}</span>
        </button>
      `;
      }).join("");
      this.modalCard.innerHTML = `
      <div class="modal-tag">LOSS LANDSCAPES</div>
      <h2 class="modal-title">Select Training Map</h2>
      <div>${listHtml}</div>
      <div class="modal-actions" style="margin-top: 10px;">
        <button id="modal-close-levels" class="btn-secondary" type="button">Close</button>
      </div>
    `;
      this.openModal();
      this.modalCard.querySelectorAll("[data-lvl-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.cb.onClickSound();
          const id = Number(btn.dataset.lvlId);
          this.closeModal();
          this.cb.onStartGame(id);
        });
      });
      this.el("modal-close-levels").addEventListener("click", () => {
        this.cb.onClickSound();
        this.closeModal();
      });
    }
    openModal() {
      this.modalBackdrop.classList.remove("hidden");
      this.uiRoot.classList.add("hidden");
      this.cb.onModalToggle(true);
    }
    closeModal() {
      if (!this.modalBackdrop.classList.contains("hidden")) {
        this.modalBackdrop.classList.add("hidden");
        if (this.sim.screen !== "title") {
          this.uiRoot.classList.remove("hidden");
        }
        this.cb.onModalToggle(false);
      }
    }
  };

  // src/scenes/LandscapeScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/landscape.ts
  function evaluateRawLoss(level, x, y, regularization) {
    const reg = Math.max(0, Math.min(1, regularization));
    let h = 0.72 + level.bowlCurvature * (x * x + y * y) * 0.55;
    h += reg * 0.14 * (x * x + y * y);
    for (const v of level.valleys) {
      const dx = x - v.x;
      const dy = y - v.y;
      const r2 = dx * dx + dy * dy;
      const depthScale = v.isGlobal ? 1 - reg * 0.08 : 1 - reg * 0.36;
      const sigma = v.sigma * (1 + reg * 0.1);
      h -= v.depth * depthScale * Math.exp(-r2 / (2 * sigma * sigma));
    }
    if (level.ridgeAmp > 0) {
      const damp = 1 - reg * 0.85;
      const f = level.ridgeFreq;
      const wave = Math.sin(x * f + 0.6) * Math.cos(y * f - 0.4) * 0.65 + Math.sin((x + y) * f * 0.7) * 0.35;
      h += level.ridgeAmp * damp * wave;
    }
    return h;
  }
  function evaluateLoss(level, x, y, regularization) {
    const raw = evaluateRawLoss(level, x, y, regularization);
    const norm = (raw + 0.18) / 1.35;
    return Math.max(0.04, Math.min(1, norm));
  }
  function evaluateGradient(level, x, y, regularization) {
    const eps = 4e-3;
    const gx = (evaluateLoss(level, x + eps, y, regularization) - evaluateLoss(level, x - eps, y, regularization)) / (2 * eps);
    const gy = (evaluateLoss(level, x, y + eps, regularization) - evaluateLoss(level, x, y - eps, regularization)) / (2 * eps);
    return { gx, gy };
  }
  function getGlobalValley(level) {
    return level.valleys.find((v) => v.isGlobal) ?? level.valleys[0];
  }
  var BAND_COLORS = [
    [6, 36, 46],
    // 0: deepest valley (deep teal-slate)
    [9, 28, 52],
    // 1: low valley
    [12, 24, 54],
    // 2: lower slope
    [17, 29, 64],
    // 3: mid-low slope
    [23, 35, 76],
    // 4: mid slope
    [30, 42, 89],
    // 5: mid-high slope
    [38, 49, 102],
    // 6: upper slope
    [48, 56, 114],
    // 7: ridge
    [60, 64, 126]
    // 8: high peak
  ];
  function renderTopographicCanvas(canvas, level, regularization) {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(w, h);
    const data = img.data;
    const field = new Float32Array(w * h);
    const numLevels = 14;
    for (let py = 0; py < h; py++) {
      const ny = py / (h - 1) * 2 - 1;
      const rowOff = py * w;
      for (let px = 0; px < w; px++) {
        const nx = px / (w - 1) * 2 - 1;
        field[rowOff + px] = evaluateLoss(level, nx, ny, regularization);
      }
    }
    for (let py = 0; py < h; py++) {
      const rowOff = py * w;
      for (let px = 0; px < w; px++) {
        const val = field[rowOff + px];
        const scaled = Math.max(0, Math.min(0.9999, val)) * numLevels;
        const bandIdx = Math.floor(scaled);
        const palPos = bandIdx / numLevels * (BAND_COLORS.length - 1);
        const p0 = Math.floor(palPos);
        const p1 = Math.min(BAND_COLORS.length - 1, p0 + 1);
        const t = palPos - p0;
        let r = BAND_COLORS[p0][0] + (BAND_COLORS[p1][0] - BAND_COLORS[p0][0]) * t;
        let g = BAND_COLORS[p0][1] + (BAND_COLORS[p1][1] - BAND_COLORS[p0][1]) * t;
        let b = BAND_COLORS[p0][2] + (BAND_COLORS[p1][2] - BAND_COLORS[p0][2]) * t;
        const rightBand = px < w - 1 ? Math.floor(Math.min(0.9999, field[rowOff + px + 1]) * numLevels) : bandIdx;
        const downBand = py < h - 1 ? Math.floor(Math.min(0.9999, field[rowOff + w + px]) * numLevels) : bandIdx;
        const isContour = rightBand !== bandIdx || downBand !== bandIdx;
        if (px > 0 && py > 0) {
          const dx = val - field[rowOff + px - 1];
          const dy = val - field[rowOff - w + px];
          const shade = (dx + dy) * 320;
          r = Math.max(0, Math.min(255, r + shade));
          g = Math.max(0, Math.min(255, g + shade * 1.1));
          b = Math.max(0, Math.min(255, b + shade * 1.25));
        }
        if (isContour) {
          const isMajor = bandIdx % 2 === 0;
          const isDeep = val < 0.28;
          if (isDeep) {
            r = isMajor ? 52 : 28;
            g = isMajor ? 225 : 155;
            b = isMajor ? 185 : 145;
          } else {
            r = isMajor ? 58 : 38;
            g = isMajor ? 182 : 122;
            b = isMajor ? 245 : 196;
          }
        }
        const idx = (rowOff + px) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    ctx.save();
    ctx.strokeStyle = "rgba(103, 232, 249, 0.10)";
    ctx.lineWidth = 1;
    const step = w / 8;
    for (let i = 1; i < 8; i++) {
      const pos = Math.round(i * step) + 0.5;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(w, pos);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(103, 232, 249, 0.22)";
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(103, 232, 249, 0.12)";
    for (const frac of [0.22, 0.42, 0.65, 0.88]) {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w / 2 * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(148, 163, 184, 0.68)";
    ctx.font = 'bold 11px "Space Mono", monospace';
    ctx.fillText("WEIGHT W1 \u2192", w - 92, h / 2 - 6);
    ctx.fillText("\u2191 WEIGHT W2", w / 2 + 6, 16);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
    ctx.restore();
  }

  // src/scenes/LandscapeScene.ts
  var LandscapeScene = class extends import_phaser.default.Scene {
    sim;
    topoCanvasTex;
    topoImage;
    beaconSprite;
    orbSprite;
    trailGfx;
    overlayGfx;
    localLabels = [];
    fogSprites = [];
    sparks = [];
    mapCenterX = 640;
    mapCenterY = 360;
    mapSize = 520;
    landscapeDirty = true;
    regRedrawTimer = 0;
    pulseTime = 0;
    orbBounceScale = 0;
    boundResize;
    constructor() {
      super({ key: "LandscapeScene" });
    }
    setSimulation(sim) {
      this.sim = sim;
    }
    preload() {
      this.load.image("optimizer_orb", "assets/sprites/optimizer_orb.png");
      this.load.image("global_beacon", "assets/sprites/global_beacon.png");
      this.load.image("fog_wisp", "assets/sprites/fog_wisp.png");
    }
    create() {
      this.cameras.main.setBackgroundColor("#070c18");
      const texKey = "topo_map";
      if (this.textures.exists(texKey)) {
        this.topoCanvasTex = this.textures.get(texKey);
      } else {
        this.topoCanvasTex = this.textures.createCanvas(texKey, 512, 512) ?? void 0;
      }
      this.topoImage = this.add.image(this.mapCenterX, this.mapCenterY, texKey).setDepth(1);
      this.trailGfx = this.add.graphics().setDepth(4);
      this.overlayGfx = this.add.graphics().setDepth(5);
      this.beaconSprite = this.add.image(this.mapCenterX, this.mapCenterY, "global_beacon").setDepth(3).setOrigin(0.5);
      this.orbSprite = this.add.image(this.mapCenterX, this.mapCenterY, "optimizer_orb").setDepth(6).setOrigin(0.5);
      this.fogSprites = [];
      const fogCount = 8;
      for (let i = 0; i < fogCount; i++) {
        const sp = this.add.image(this.mapCenterX, this.mapCenterY, "fog_wisp").setDepth(8).setAlpha(0).setBlendMode(import_phaser.default.BlendModes.SCREEN);
        this.fogSprites.push(sp);
      }
      if (this.sim) {
        this.sim.on("landscapeDirty", this.onLandscapeDirty, this);
        this.sim.on("bounce", this.onBounce, this);
      }
      this.boundResize = () => this.layoutScene();
      this.scale.on("resize", this.boundResize);
      this.events.once("shutdown", () => {
        if (this.boundResize) {
          this.scale.off("resize", this.boundResize);
        }
        if (this.sim) {
          this.sim.off("landscapeDirty", this.onLandscapeDirty, this);
          this.sim.off("bounce", this.onBounce, this);
        }
        this.clearLocalLabels();
      });
      this.layoutScene();
      this.rebuildTopographicTexture();
    }
    onLandscapeDirty() {
      this.landscapeDirty = true;
      this.regRedrawTimer = 0;
    }
    onBounce(nx, ny, intensity) {
      const pt = this.normToScreen(nx, ny);
      const count = Math.min(18, 8 + Math.floor(intensity * 6));
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 180 * Math.min(1.5, intensity);
        this.sparks.push({
          x: pt.x,
          y: pt.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.55,
          color: i % 2 === 0 ? 16007006 : 6809849
        });
      }
      this.orbBounceScale = Math.min(0.45, 0.2 + intensity * 0.15);
      this.cameras.main.shake(110, Math.min(8e-3, 2e-3 + intensity * 3e-3));
    }
    layoutScene() {
      const w = this.scale.width;
      const h = this.scale.height;
      const isPortrait = h > w && w <= 560;
      const isShortLandscape = h <= 460;
      if (isPortrait) {
        const topPad = 76;
        const bottomPad = 325;
        const availH = Math.max(210, h - topPad - bottomPad);
        const availW = w - 24;
        this.mapSize = Math.min(availW, availH);
        this.mapCenterX = w / 2;
        this.mapCenterY = topPad + availH / 2;
      } else if (isShortLandscape) {
        const availH = Math.max(200, h - 66);
        const availW = Math.max(220, w - 450);
        this.mapSize = Math.min(availH, Math.max(availW, h * 0.72));
        this.mapCenterX = w / 2;
        this.mapCenterY = h / 2 + 12;
      } else {
        const topPad = 78;
        const bottomPad = 24;
        const sidePad = w >= 1120 ? 310 : w >= 900 ? 255 : 210;
        const availH = Math.max(280, h - topPad - bottomPad);
        const availW = Math.max(280, w - sidePad * 1.45);
        this.mapSize = Math.min(availH, availW, 640);
        this.mapCenterX = w / 2;
        this.mapCenterY = topPad + (h - topPad - bottomPad) / 2;
      }
      if (this.topoImage) {
        this.topoImage.setPosition(this.mapCenterX, this.mapCenterY);
        this.topoImage.setDisplaySize(this.mapSize, this.mapSize);
      }
      this.rebuildLocalLabels();
    }
    clearLocalLabels() {
      for (const lbl of this.localLabels) {
        lbl.destroy();
      }
      this.localLabels = [];
    }
    rebuildLocalLabels() {
      this.clearLocalLabels();
      if (!this.sim) return;
      for (const v of this.sim.level.valleys) {
        const pt = this.normToScreen(v.x, v.y);
        const text = v.isGlobal ? "GLOBAL MIN" : v.label?.toUpperCase() ?? "LOCAL MIN";
        const color = v.isGlobal ? "#34d399" : "#fbbf24";
        const lbl = this.add.text(pt.x, pt.y + (v.isGlobal ? 28 : 22), text, {
          fontFamily: '"Space Mono", monospace',
          fontSize: this.mapSize < 340 ? "10px" : "11px",
          fontStyle: "bold",
          color,
          backgroundColor: "rgba(7, 12, 24, 0.76)",
          padding: { x: 5, y: 2 }
        }).setOrigin(0.5).setDepth(5);
        this.localLabels.push(lbl);
      }
    }
    rebuildTopographicTexture() {
      if (!this.topoCanvasTex || !this.sim) return;
      const canvas = this.topoCanvasTex.getCanvas();
      renderTopographicCanvas(canvas, this.sim.level, this.sim.params.regularization);
      this.topoCanvasTex.refresh();
      this.rebuildLocalLabels();
      this.landscapeDirty = false;
    }
    normToScreen(nx, ny) {
      const half = this.mapSize / 2;
      return {
        x: this.mapCenterX + nx * half,
        y: this.mapCenterY + ny * half
      };
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.pulseTime += dt;
      if (!this.sim) return;
      this.sim.step(dt);
      if (this.landscapeDirty) {
        this.regRedrawTimer -= dt;
        if (this.regRedrawTimer <= 0) {
          this.rebuildTopographicTexture();
          this.regRedrawTimer = 0.06;
        }
      }
      this.renderPlayfield(dt);
    }
    renderPlayfield(dt) {
      const trailGfx = this.trailGfx;
      const overlayGfx = this.overlayGfx;
      if (!trailGfx || !overlayGfx) return;
      trailGfx.clear();
      overlayGfx.clear();
      const scaleFactor = this.mapSize / 520;
      const globalV = getGlobalValley(this.sim.level);
      const gPt = this.normToScreen(globalV.x, globalV.y);
      if (this.beaconSprite) {
        const pulse = 1 + Math.sin(this.pulseTime * 3.5) * 0.08;
        this.beaconSprite.setPosition(gPt.x, gPt.y);
        this.beaconSprite.setDisplaySize(44 * scaleFactor * pulse, 44 * scaleFactor * pulse);
        this.beaconSprite.setRotation(this.pulseTime * 0.55);
      }
      for (const v of this.sim.level.valleys) {
        const pt = this.normToScreen(v.x, v.y);
        if (v.isGlobal) {
          const ringR = (24 + this.pulseTime * 22 % 28) * scaleFactor;
          const alpha = Math.max(0, 0.55 - this.pulseTime * 22 % 28 / 50);
          overlayGfx.lineStyle(2, 3462041, alpha);
          overlayGfx.strokeCircle(pt.x, pt.y, ringR);
        } else {
          const pulse = 0.55 + 0.35 * Math.sin(this.pulseTime * 3);
          overlayGfx.lineStyle(2, 16498468, pulse);
          overlayGfx.strokeCircle(pt.x, pt.y, 16 * scaleFactor);
          overlayGfx.lineStyle(1, 16498468, pulse * 0.5);
          overlayGfx.strokeCircle(pt.x, pt.y, 24 * scaleFactor);
        }
      }
      const trail = this.sim.trail;
      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
          const p0 = this.normToScreen(trail[i - 1].x, trail[i - 1].y);
          const p1 = this.normToScreen(trail[i].x, trail[i].y);
          const frac = i / trail.length;
          const isHot = trail[i].speed > 1.15 || trail[i].bounced;
          const color = isHot ? 16478597 : 3718648;
          trailGfx.lineStyle((5.5 * frac + 1.5) * scaleFactor, color, frac * 0.25);
          trailGfx.lineBetween(p0.x, p0.y, p1.x, p1.y);
          trailGfx.lineStyle((2.4 * frac + 0.8) * scaleFactor, isHot ? 16622767 : 6809849, frac * 0.92);
          trailGfx.lineBetween(p0.x, p0.y, p1.x, p1.y);
        }
      }
      const orbPt = this.normToScreen(this.sim.x, this.sim.y);
      if (this.sim.screen === "playing") {
        const gMag = Math.hypot(this.sim.gx, this.sim.gy);
        if (gMag > 0.03) {
          const dirX = -this.sim.gx / gMag;
          const dirY = -this.sim.gy / gMag;
          const arrowLen = Math.min(42, 16 + gMag * 28) * scaleFactor;
          const startX = orbPt.x + dirX * 18 * scaleFactor;
          const startY = orbPt.y + dirY * 18 * scaleFactor;
          const endX = orbPt.x + dirX * (18 * scaleFactor + arrowLen);
          const endY = orbPt.y + dirY * (18 * scaleFactor + arrowLen);
          overlayGfx.lineStyle(2.5, 3462041, 0.85);
          overlayGfx.lineBetween(startX, startY, endX, endY);
          const headLen = 7 * scaleFactor;
          const ang = Math.atan2(dirY, dirX);
          overlayGfx.fillStyle(3462041, 0.9);
          overlayGfx.fillTriangle(
            endX,
            endY,
            endX - Math.cos(ang - 0.5) * headLen,
            endY - Math.sin(ang - 0.5) * headLen,
            endX - Math.cos(ang + 0.5) * headLen,
            endY - Math.sin(ang + 0.5) * headLen
          );
        }
      }
      if (this.orbSprite) {
        this.orbBounceScale = Math.max(0, this.orbBounceScale - dt * 2.2);
        const baseOrb = 34 * scaleFactor * (1 + this.orbBounceScale);
        this.orbSprite.setPosition(orbPt.x, orbPt.y);
        this.orbSprite.setDisplaySize(baseOrb, baseOrb);
        const speed = Math.hypot(this.sim.vx, this.sim.vy);
        this.orbSprite.rotation += dt * (1.2 + speed * 4.5);
        const orbGlowColor = this.sim.checkpointAlert ? 16007006 : 3718648;
        overlayGfx.lineStyle(2, orbGlowColor, 0.6);
        overlayGfx.strokeCircle(orbPt.x, orbPt.y, (19 + Math.sin(this.pulseTime * 6) * 2) * scaleFactor);
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy *= 0.94;
        const alpha = Math.max(0, s.life / s.maxLife);
        overlayGfx.fillStyle(s.color, alpha);
        overlayGfx.fillCircle(s.x, s.y, 3.2 * alpha * scaleFactor);
      }
      const fogAmt = this.sim.overfitLevel;
      const half = this.mapSize / 2;
      for (let i = 0; i < this.fogSprites.length; i++) {
        const sp = this.fogSprites[i];
        if (fogAmt <= 0.02) {
          sp.setAlpha(0);
          continue;
        }
        const angle = i / this.fogSprites.length * Math.PI * 2 + this.pulseTime * (i % 2 === 0 ? 0.14 : -0.11);
        const dist = half * (1.18 - fogAmt * 0.72);
        sp.setPosition(this.mapCenterX + Math.cos(angle) * dist, this.mapCenterY + Math.sin(angle) * dist);
        const size = this.mapSize * (0.62 + fogAmt * 0.38);
        sp.setDisplaySize(size, size);
        sp.setRotation(angle * 0.4);
        sp.setAlpha(Math.min(0.78, fogAmt * 0.82));
      }
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/simulation.ts
  var OptimizerSimulation = class extends eventemitter3_default {
    screen = "title";
    level = LEVELS[0];
    params = { ...LEVELS[0].defaultParams };
    // Normalized coordinates [-1, 1]
    x = 0;
    y = 0;
    vx = 0;
    vy = 0;
    gx = 0;
    gy = 0;
    epoch = 0;
    elapsed = 0;
    trainLoss = 0.85;
    valLoss = 0.88;
    bestValLoss = 0.88;
    bestValEpoch = 0;
    /** 0 = clear, 0.25+ = fog rolling in + alert, 1.0 = severe overfit */
    overfitLevel = 0;
    overfitExposure = 0;
    checkpointAlert = false;
    paused = false;
    modalOpen = false;
    score = 0;
    trail = [];
    history = [];
    tutorialStage = "none";
    tutorialTimer = 0;
    bounceCount = 0;
    localTrapTimer = 0;
    localTrapNotified = false;
    sampleAccum = 0;
    alertCooldown = 0;
    rollSoundAccum = 0;
    // Title background auto-orbit timer
    titleAngle = 0;
    constructor() {
      super();
      this.setupTitleDemo();
    }
    setupTitleDemo() {
      this.screen = "title";
      this.level = LEVELS[1];
      this.params = { learningRate: 0.28, momentum: 0.55, regularization: 0.2 };
      this.x = -0.62;
      this.y = -0.45;
      this.vx = 0.35;
      this.vy = -0.15;
      this.overfitLevel = 0;
      this.checkpointAlert = false;
      this.trail = [{ x: this.x, y: this.y, speed: 0.3, bounced: false }];
      this.history = [];
      this.tutorialStage = "none";
      this.emit("landscapeDirty");
    }
    startLevel(levelId) {
      const found = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
      this.level = found;
      this.screen = "playing";
      this.params = { ...found.defaultParams };
      this.x = found.startPos.x;
      this.y = found.startPos.y;
      this.vx = 0;
      this.vy = 0;
      this.epoch = 0;
      this.elapsed = 0;
      this.overfitLevel = 0;
      this.overfitExposure = 0;
      this.checkpointAlert = false;
      this.bounceCount = 0;
      this.localTrapTimer = 0;
      this.localTrapNotified = false;
      this.sampleAccum = 0;
      this.alertCooldown = 0;
      this.rollSoundAccum = 0;
      this.paused = false;
      const initialLoss = evaluateLoss(this.level, this.x, this.y, this.params.regularization);
      this.trainLoss = initialLoss;
      this.valLoss = Math.min(1, initialLoss + 0.03);
      this.bestValLoss = this.valLoss;
      this.bestValEpoch = 0;
      this.trail = [{ x: this.x, y: this.y, speed: 0, bounced: false }];
      this.history = [{ epoch: 0, train: this.trainLoss, val: this.valLoss }];
      if (found.isTutorial) {
        this.tutorialStage = "bounce_watch";
        this.tutorialTimer = 0;
        this.emit("tutorialStageChange", this.tutorialStage);
      } else {
        this.tutorialStage = "none";
        this.emit("tutorialStageChange", "none");
      }
      this.emit("landscapeDirty");
      this.emit("checkpointAlert", false);
      this.emit("stateUpdate");
    }
    setParams(partial) {
      let regChanged = false;
      if (partial.learningRate !== void 0) {
        this.params.learningRate = Math.max(0.02, Math.min(1, partial.learningRate));
      }
      if (partial.momentum !== void 0) {
        this.params.momentum = Math.max(0, Math.min(0.95, partial.momentum));
      }
      if (partial.regularization !== void 0) {
        const nextReg = Math.max(0, Math.min(1, partial.regularization));
        if (Math.abs(nextReg - this.params.regularization) > 5e-3) {
          this.params.regularization = nextReg;
          regChanged = true;
        }
      }
      if (regChanged) {
        this.emit("landscapeDirty");
      }
      if (this.screen === "playing" && this.level.isTutorial) {
        if (this.tutorialStage === "bounce_fix" && this.params.learningRate <= 0.4) {
          this.tutorialStage = "momentum_watch";
          this.tutorialTimer = 0;
          this.params.momentum = 0.92;
          this.params.learningRate = 0.3;
          this.x = -0.58;
          this.y = -0.36;
          this.vx = 0.55;
          this.vy = 0.42;
          this.trail = [{ x: this.x, y: this.y, speed: 0.65, bounced: false }];
          this.emit("tutorialStageChange", this.tutorialStage);
        } else if (this.tutorialStage === "momentum_fix" && this.params.momentum <= 0.65) {
          this.tutorialStage = "overfit_watch";
          this.tutorialTimer = 0;
          this.emit("tutorialStageChange", this.tutorialStage);
        }
      }
      this.emit("stateUpdate");
    }
    step(dt) {
      const clampedDt = Math.min(0.05, Math.max(0, dt));
      if (clampedDt <= 0) return;
      if (this.screen === "title") {
        this.stepTitleDemo(clampedDt);
        return;
      }
      if (this.screen !== "playing" || this.paused || this.modalOpen) return;
      this.elapsed += clampedDt;
      const subSteps = 3;
      const subDt = clampedDt / subSteps;
      let bouncedThisFrame = false;
      let maxBounceIntensity = 0;
      for (let i = 0; i < subSteps; i++) {
        const { gx, gy } = evaluateGradient(this.level, this.x, this.y, this.params.regularization);
        this.gx = gx;
        this.gy = gy;
        const lr = this.params.learningRate;
        const mom = this.params.momentum;
        const isWildLr = lr > 0.55;
        const unstableBoost = isWildLr ? 1 + (lr - 0.55) * 6.5 : 1;
        const accelX = -gx * lr * 3.6 * unstableBoost;
        const accelY = -gy * lr * 3.6 * unstableBoost;
        const effectiveCarry = isWildLr ? Math.max(0.84, 0.18 + mom * 0.8) : 0.18 + mom * 0.8;
        const damping = Math.pow(effectiveCarry, subDt * 3);
        this.vx = this.vx * damping + accelX * subDt * 3.2;
        this.vy = this.vy * damping + accelY * subDt * 3.2;
        if (lr > 0.6) {
          const gMag = Math.hypot(gx, gy);
          if (gMag > 0.04) {
            const kick = (lr - 0.6) * 5.2 * subDt;
            this.vx -= gx * kick * 3.4;
            this.vy -= gy * kick * 3.4;
          }
        }
        const maxSpeed = lr > 0.6 ? 2.85 : 1.65;
        const speed = Math.hypot(this.vx, this.vy);
        if (speed > maxSpeed) {
          this.vx = this.vx / speed * maxSpeed;
          this.vy = this.vy / speed * maxSpeed;
        }
        this.x += this.vx * subDt;
        this.y += this.vy * subDt;
        const bound = 0.94;
        const restitution = lr > 0.58 ? 0.96 : 0.72;
        if (this.x < -bound) {
          this.x = -bound;
          this.vx = Math.abs(this.vx) * restitution;
          bouncedThisFrame = true;
          maxBounceIntensity = Math.max(maxBounceIntensity, Math.abs(this.vx));
        } else if (this.x > bound) {
          this.x = bound;
          this.vx = -Math.abs(this.vx) * restitution;
          bouncedThisFrame = true;
          maxBounceIntensity = Math.max(maxBounceIntensity, Math.abs(this.vx));
        }
        if (this.y < -bound) {
          this.y = -bound;
          this.vy = Math.abs(this.vy) * restitution;
          bouncedThisFrame = true;
          maxBounceIntensity = Math.max(maxBounceIntensity, Math.abs(this.vy));
        } else if (this.y > bound) {
          this.y = bound;
          this.vy = -Math.abs(this.vy) * restitution;
          bouncedThisFrame = true;
          maxBounceIntensity = Math.max(maxBounceIntensity, Math.abs(this.vy));
        }
      }
      const curSpeed = Math.hypot(this.vx, this.vy);
      if (bouncedThisFrame) {
        this.bounceCount++;
        this.emit("bounce", this.x, this.y, maxBounceIntensity);
      }
      this.rollSoundAccum += clampedDt * curSpeed;
      if (this.rollSoundAccum > 0.42 && curSpeed > 0.14) {
        this.rollSoundAccum = 0;
        this.emit("roll", curSpeed);
      }
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(this.x - last.x, this.y - last.y) > 0.014 || bouncedThisFrame) {
        this.trail.push({ x: this.x, y: this.y, speed: curSpeed, bounced: bouncedThisFrame });
        if (this.trail.length > 160) {
          this.trail.shift();
        }
      }
      const epochRate = 8;
      this.epoch = Math.floor(this.elapsed * epochRate);
      const landscapeLoss = evaluateLoss(this.level, this.x, this.y, this.params.regularization);
      const allowOverfit = !this.level.isTutorial || this.tutorialStage === "overfit_watch";
      const regProtection = 1 - this.params.regularization * 0.72;
      if (allowOverfit) {
        const inDeepZone = landscapeLoss < 0.24 || this.level.isTutorial && this.tutorialStage === "overfit_watch" && landscapeLoss < 0.34;
        if (inDeepZone) {
          const rateBoost = this.level.isTutorial ? 1.55 : 1;
          this.overfitExposure += clampedDt * this.level.overfitRate * regProtection * rateBoost;
        } else if (this.overfitExposure > 0) {
          this.overfitExposure = Math.max(0, this.overfitExposure - clampedDt * 0.05);
        }
      }
      const memorizationDrop = Math.min(0.05, this.overfitExposure * 0.045);
      this.trainLoss = Math.max(0.02, landscapeLoss - memorizationDrop);
      const grace = 0.28 + this.params.regularization * 0.25;
      const rawExcess = Math.max(0, this.overfitExposure - grace);
      const overfitPenalty = rawExcess * rawExcess * 0.55 + rawExcess * 0.22;
      const underfitBias = this.params.regularization > 0.78 ? (this.params.regularization - 0.78) * 0.28 : 0;
      this.valLoss = Math.min(1, landscapeLoss + 0.02 + overfitPenalty + underfitBias);
      if (this.valLoss < this.bestValLoss) {
        this.bestValLoss = this.valLoss;
        this.bestValEpoch = this.epoch;
      }
      const prevOverfit = this.overfitLevel;
      this.overfitLevel = allowOverfit ? Math.max(0, Math.min(1, overfitPenalty * 4.2)) : 0;
      const shouldAlert = this.overfitLevel >= 0.24;
      if (shouldAlert && !this.checkpointAlert) {
        this.checkpointAlert = true;
        this.emit("overfitStart");
        this.emit("checkpointAlert", true);
        if (this.level.isTutorial && this.tutorialStage === "overfit_watch") {
          this.emit("conceptTrigger", "overfitting");
        }
      } else if (!shouldAlert && this.checkpointAlert && prevOverfit > 0.24) {
        this.checkpointAlert = false;
        this.emit("checkpointAlert", false);
      }
      if (this.checkpointAlert) {
        this.alertCooldown -= clampedDt;
        if (this.alertCooldown <= 0) {
          this.alertCooldown = 1.6;
          this.emit("checkpointAlert", true);
        }
      }
      if (!this.level.isTutorial && !this.localTrapNotified) {
        const localTrap = this.findNearbyLocalMinimum();
        if (localTrap && curSpeed < 0.09) {
          this.localTrapTimer += clampedDt;
          if (this.localTrapTimer > 2.4) {
            this.localTrapNotified = true;
            this.emit("conceptTrigger", "local_minimum");
          }
        } else {
          this.localTrapTimer = Math.max(0, this.localTrapTimer - clampedDt);
        }
      }
      this.sampleAccum += clampedDt;
      if (this.sampleAccum >= 0.12) {
        this.sampleAccum = 0;
        this.history.push({ epoch: this.epoch, train: this.trainLoss, val: this.valLoss });
        if (this.history.length > 140) {
          this.history.shift();
        }
      }
      if (this.level.isTutorial) {
        this.updateTutorial(clampedDt);
      }
      if (this.overfitLevel >= 1 && (!this.level.isTutorial || this.tutorialStage === "overfit_watch")) {
        this.finishRun("overfit_max");
        return;
      }
      this.emit("stateUpdate");
    }
    updateTutorial(dt) {
      this.tutorialTimer += dt;
      if (this.tutorialStage === "bounce_watch") {
        if (this.bounceCount >= 2 || this.tutorialTimer >= 3.5) {
          this.tutorialStage = "bounce_fix";
          this.tutorialTimer = 0;
          this.emit("tutorialStageChange", this.tutorialStage);
          this.emit("conceptTrigger", "learning_rate");
        }
      } else if (this.tutorialStage === "momentum_watch") {
        const globalV = getGlobalValley(this.level);
        const passedValley = this.x > globalV.x + 0.14 || this.tutorialTimer >= 2.8;
        if (passedValley) {
          this.tutorialStage = "momentum_fix";
          this.tutorialTimer = 0;
          this.emit("tutorialStageChange", this.tutorialStage);
          this.emit("conceptTrigger", "momentum");
        }
      }
    }
    stepTitleDemo(dt) {
      this.titleAngle += dt * 0.65;
      const globalV = getGlobalValley(this.level);
      const radius = 0.25 + 0.32 * Math.sin(this.titleAngle * 0.45) ** 2;
      const targetX = globalV.x + Math.cos(this.titleAngle) * radius;
      const targetY = globalV.y + Math.sin(this.titleAngle * 1.15) * radius;
      this.vx = (targetX - this.x) * 4;
      this.vy = (targetY - this.y) * 4;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(this.x - last.x, this.y - last.y) > 0.018) {
        this.trail.push({ x: this.x, y: this.y, speed: Math.hypot(this.vx, this.vy), bounced: false });
        if (this.trail.length > 90) this.trail.shift();
      }
    }
    findNearbyLocalMinimum() {
      for (const v of this.level.valleys) {
        if (v.isGlobal) continue;
        if (Math.hypot(this.x - v.x, this.y - v.y) < v.sigma * 0.85) {
          return true;
        }
      }
      return false;
    }
    haltTraining() {
      if (this.screen !== "playing") return;
      this.finishRun(this.level.isTutorial ? "tutorial_complete" : "halted");
    }
    finishRun(reason) {
      this.screen = "gameover";
      this.checkpointAlert = false;
      this.emit("checkpointAlert", false);
      const finalVal = this.valLoss;
      const [t1, t2, t3] = this.level.starThresholds;
      const stuckInLocal = this.findNearbyLocalMinimum();
      const overfitDetected = this.overfitLevel >= 0.35 || reason === "overfit_max";
      let stars = 0;
      if (reason === "tutorial_complete") {
        stars = finalVal <= t3 ? 3 : finalVal <= t2 ? 2 : 1;
      } else if (reason !== "overfit_max") {
        if (finalVal <= t3) stars = 3;
        else if (finalVal <= t2) stars = 2;
        else if (finalVal <= t1) stars = 1;
      } else if (finalVal <= t1) {
        stars = 1;
      }
      const passed = stars >= 1;
      const accuracyPct = Math.round(Math.max(40, Math.min(99, (1 - finalVal) * 104)));
      this.score = Math.round(accuracyPct * 10 + stars * 250);
      let feedback = this.level.successMessage;
      if (reason === "overfit_max") {
        feedback = "Overfitting fog took over! Your AI memorized noise instead of patterns. Try raising Regularization or hitting Halt Training as soon as Validation Loss rises.";
      } else if (!passed && stuckInLocal) {
        feedback = "Trapped in a shallow Local Minimum! Try increasing Learning Rate or Momentum to roll over the ridge into the emerald Global Minimum.";
      } else if (!passed) {
        feedback = `Validation Loss (${finalVal.toFixed(2)}) is still above the target (<= ${t1.toFixed(2)}). Roll closer to the glowing emerald Global Minimum before halting!`;
      } else if (overfitDetected && stars < 3) {
        feedback = `Model saved! You waited slightly into the overfitting fog\u2014halt right when Validation Loss bottoms out for 3 stars.`;
      }
      const summary = {
        levelId: this.level.id,
        passed,
        stars,
        finalTrainLoss: this.trainLoss,
        finalValLoss: finalVal,
        bestValLoss: this.bestValLoss,
        accuracyPct,
        epoch: this.epoch,
        reason,
        feedback,
        overfitDetected,
        stuckInLocal
      };
      this.emit("runComplete", summary);
      this.emit("stateUpdate");
    }
  };

  // src/storage.ts
  var SAVE_KEY = "gvr_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    tutorialCompleted: false,
    unlockedLevel: 1,
    records: {},
    seenConcepts: ["gradient_descent"]
  };
  async function loadGameSave() {
    const raw = await loadState(SAVE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_SAVE);
    }
    const unlocked = Number.isFinite(raw.unlockedLevel) ? Math.max(1, Math.min(4, Number(raw.unlockedLevel))) : DEFAULT_SAVE.unlockedLevel;
    return {
      schemaVersion: 1,
      tutorialCompleted: Boolean(raw.tutorialCompleted),
      unlockedLevel: unlocked,
      records: raw.records && typeof raw.records === "object" ? { ...raw.records } : {},
      seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [...DEFAULT_SAVE.seenConcepts]
    };
  }
  async function persistGameSave(data) {
    await saveState(SAVE_KEY, data);
  }
  function bindAutoSave(getData) {
    return registerAutoSave(() => ({ [SAVE_KEY]: getData() }), { intervalMs: 12e3 });
  }

  // src/main.ts
  async function bootstrap() {
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]);
    }
    const sim = new OptimizerSimulation();
    const audio = new GameAudio();
    void audio.preload();
    let saveData = structuredClone(DEFAULT_SAVE);
    try {
      saveData = await loadGameSave();
    } catch {
      saveData = structuredClone(DEFAULT_SAVE);
    }
    const markConceptSeen = (key) => {
      if (!saveData.seenConcepts.includes(key)) {
        saveData.seenConcepts.push(key);
        void persistGameSave(saveData);
      }
    };
    let hud;
    const startLevel = (levelId) => {
      audio.unlockAndStartBgm();
      sim.startLevel(levelId);
      hud.showGameplay();
      const lvl = LEVELS.find((l) => l.id === levelId);
      if (lvl?.introConcept && !saveData.seenConcepts.includes(lvl.introConcept)) {
        markConceptSeen(lvl.introConcept);
        hud.openConceptModal(lvl.introConcept);
      }
    };
    hud = new HudController(sim, saveData, {
      onStartGame: (levelId) => startLevel(levelId),
      onResetRun: () => {
        audio.unlockAndStartBgm();
        sim.startLevel(sim.level.id);
        hud.showGameplay();
      },
      onHaltTraining: () => {
        audio.unlockAndStartBgm();
        audio.playHalt();
        sim.haltTraining();
      },
      onToggleMute: () => {
        audio.unlockAndStartBgm();
        return audio.toggleMute();
      },
      onParamChange: (key, value) => {
        audio.unlockAndStartBgm();
        sim.setParams({ [key]: value });
      },
      onClickSound: () => {
        audio.unlockAndStartBgm();
        audio.playClick();
      },
      onModalToggle: (open) => {
        sim.modalOpen = open;
      }
    });
    hud.setMutedLabel(audio.isMuted());
    sim.on("bounce", (_x, _y, intensity) => audio.playBounce(intensity));
    sim.on("roll", (speed) => audio.playRoll(speed));
    sim.on("overfitStart", () => {
      audio.playFog();
      audio.playAlert();
    });
    sim.on("checkpointAlert", (active) => {
      if (active) audio.playAlert();
    });
    sim.on("tutorialStageChange", (stage) => {
      hud.syncSlidersFromSim();
      hud.updateTutorialBanner(stage);
    });
    sim.on("conceptTrigger", (key) => {
      markConceptSeen(key);
      hud.openConceptModal(key);
    });
    sim.on("stateUpdate", () => {
      hud.updateLiveHud();
    });
    sim.on("runComplete", (summary) => {
      if (summary.passed) {
        audio.playComplete();
        if (summary.levelId === 0) {
          saveData.tutorialCompleted = true;
        }
        const prev = saveData.records[summary.levelId];
        if (!prev || summary.stars > prev.stars || summary.finalValLoss < prev.bestValLoss) {
          saveData.records[summary.levelId] = {
            stars: Math.max(prev?.stars ?? 0, summary.stars),
            bestValLoss: Math.min(prev?.bestValLoss ?? 1, summary.finalValLoss)
          };
        }
        saveData.unlockedLevel = Math.max(saveData.unlockedLevel, Math.min(LEVELS.length - 1, summary.levelId + 1));
        hud.updateSaveData(saveData);
        void persistGameSave(saveData);
      }
      hud.openRunSummaryModal(summary);
    });
    bindAutoSave(() => saveData);
    window.addEventListener("keydown", (e) => {
      if (sim.screen === "title" && (e.code === "Space" || e.code === "Enter")) {
        e.preventDefault();
        startLevel(saveData.tutorialCompleted ? 1 : 0);
        return;
      }
      if (sim.screen === "playing" && !sim.modalOpen) {
        if (e.code === "ArrowRight" || e.code === "KeyD") {
          e.preventDefault();
          sim.setParams({ learningRate: sim.params.learningRate + 0.05 });
          hud.syncSlidersFromSim();
        } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
          e.preventDefault();
          sim.setParams({ learningRate: sim.params.learningRate - 0.05 });
          hud.syncSlidersFromSim();
        } else if (e.code === "ArrowUp" || e.code === "KeyW") {
          e.preventDefault();
          sim.setParams({ momentum: sim.params.momentum + 0.05 });
          hud.syncSlidersFromSim();
        } else if (e.code === "ArrowDown" || e.code === "KeyS") {
          e.preventDefault();
          sim.setParams({ momentum: sim.params.momentum - 0.05 });
          hud.syncSlidersFromSim();
        } else if ((e.code === "Space" || e.code === "Enter") && sim.epoch >= 8) {
          e.preventDefault();
          audio.playHalt();
          sim.haltTraining();
        } else if (e.code === "KeyR") {
          e.preventDefault();
          sim.startLevel(sim.level.id);
          hud.showGameplay();
        } else if (e.code === "KeyM") {
          const muted = audio.toggleMute();
          hud.setMutedLabel(muted);
        }
      } else if (sim.modalOpen && (e.code === "Escape" || e.code === "Enter")) {
        e.preventDefault();
        hud.closeModal();
      }
    });
    const scene = new LandscapeScene();
    scene.setSimulation(sim);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#070c18",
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
    game.canvas?.addEventListener("webglcontextlost", (ev) => {
      ev.preventDefault();
      sim.paused = true;
    });
    game.canvas?.addEventListener("webglcontextrestored", () => {
      sim.paused = false;
    });
    window.game = {
      get state() {
        return {
          screen: sim.screen,
          score: sim.score,
          lives: 1,
          levelId: sim.level.id,
          epoch: sim.epoch,
          trainLoss: Number(sim.trainLoss.toFixed(4)),
          valLoss: Number(sim.valLoss.toFixed(4)),
          bestValLoss: Number(sim.bestValLoss.toFixed(4)),
          overfitLevel: Number(sim.overfitLevel.toFixed(3)),
          checkpointAlert: sim.checkpointAlert,
          tutorialStage: sim.tutorialStage,
          modalOpen: sim.modalOpen,
          paused: sim.paused,
          params: { ...sim.params },
          player: {
            x: Number(sim.x.toFixed(4)),
            y: Number(sim.y.toFixed(4)),
            vx: Number(sim.vx.toFixed(4)),
            vy: Number(sim.vy.toFixed(4))
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.016));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        hud.updateLiveHud();
      },
      pause() {
        sim.paused = true;
      },
      resume() {
        sim.paused = false;
      },
      startLevel(levelId) {
        startLevel(levelId);
      },
      setParams(partial) {
        sim.setParams(partial);
        hud.syncSlidersFromSim();
      },
      haltTraining() {
        sim.haltTraining();
      },
      dismissModal() {
        hud.closeModal();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUZvdTV6Ty9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9jb25jZXB0cy50cyIsICIuLi9zcmMvbGV2ZWxzLnRzIiwgIi4uL3NyYy9odWQudHMiLCAiLi4vc3JjL3NjZW5lcy9MYW5kc2NhcGVTY2VuZS50cyIsICIuLi9zcmMvbGFuZHNjYXBlLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3N0b3JhZ2UudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEdhbWVBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vaHVkJztcbmltcG9ydCB7IExFVkVMUyB9IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB7IExhbmRzY2FwZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvTGFuZHNjYXBlU2NlbmUnO1xuaW1wb3J0IHsgT3B0aW1pemVyU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBiaW5kQXV0b1NhdmUsIERFRkFVTFRfU0FWRSwgbG9hZEdhbWVTYXZlLCBwZXJzaXN0R2FtZVNhdmUgfSBmcm9tICcuL3N0b3JhZ2UnO1xuaW1wb3J0IHsgQ29uY2VwdEtleSwgT3B0aW1pemVyUGFyYW1zLCBSdW5TdW1tYXJ5LCBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgYnJpZWZseSBmb3Igb2ZmbGluZSBmb250cyBzbyBDYW52YXMgJiBQaGFzZXIgdGV4dCByZW5kZXIgd2l0aCBDaGFrcmEgUGV0Y2ggLyBTcGFjZSBNb25vXG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBQcm9taXNlLnJhY2UoW2RvY3VtZW50LmZvbnRzLnJlYWR5LCBuZXcgUHJvbWlzZSgocikgPT4gc2V0VGltZW91dChyLCA4MDApKV0pO1xuICB9XG5cbiAgY29uc3Qgc2ltID0gbmV3IE9wdGltaXplclNpbXVsYXRpb24oKTtcbiAgY29uc3QgYXVkaW8gPSBuZXcgR2FtZUF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGxldCBzYXZlRGF0YTogU2F2ZURhdGEgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgdHJ5IHtcbiAgICBzYXZlRGF0YSA9IGF3YWl0IGxvYWRHYW1lU2F2ZSgpO1xuICB9IGNhdGNoIHtcbiAgICBzYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICB9XG5cbiAgY29uc3QgbWFya0NvbmNlcHRTZWVuID0gKGtleTogQ29uY2VwdEtleSkgPT4ge1xuICAgIGlmICghc2F2ZURhdGEuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGtleSkpIHtcbiAgICAgIHNhdmVEYXRhLnNlZW5Db25jZXB0cy5wdXNoKGtleSk7XG4gICAgICB2b2lkIHBlcnNpc3RHYW1lU2F2ZShzYXZlRGF0YSk7XG4gICAgfVxuICB9O1xuXG4gIGxldCBodWQ6IEh1ZENvbnRyb2xsZXI7XG5cbiAgY29uc3Qgc3RhcnRMZXZlbCA9IChsZXZlbElkOiBudW1iZXIpID0+IHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHNpbS5zdGFydExldmVsKGxldmVsSWQpO1xuICAgIGh1ZC5zaG93R2FtZXBsYXkoKTtcblxuICAgIGNvbnN0IGx2bCA9IExFVkVMUy5maW5kKChsKSA9PiBsLmlkID09PSBsZXZlbElkKTtcbiAgICBpZiAobHZsPy5pbnRyb0NvbmNlcHQgJiYgIXNhdmVEYXRhLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhsdmwuaW50cm9Db25jZXB0KSkge1xuICAgICAgbWFya0NvbmNlcHRTZWVuKGx2bC5pbnRyb0NvbmNlcHQpO1xuICAgICAgaHVkLm9wZW5Db25jZXB0TW9kYWwobHZsLmludHJvQ29uY2VwdCk7XG4gICAgfVxuICB9O1xuXG4gIGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHNpbSwgc2F2ZURhdGEsIHtcbiAgICBvblN0YXJ0R2FtZTogKGxldmVsSWQpID0+IHN0YXJ0TGV2ZWwobGV2ZWxJZCksXG4gICAgb25SZXNldFJ1bjogKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNpbS5zdGFydExldmVsKHNpbS5sZXZlbC5pZCk7XG4gICAgICBodWQuc2hvd0dhbWVwbGF5KCk7XG4gICAgfSxcbiAgICBvbkhhbHRUcmFpbmluZzogKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGF1ZGlvLnBsYXlIYWx0KCk7XG4gICAgICBzaW0uaGFsdFRyYWluaW5nKCk7XG4gICAgfSxcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICByZXR1cm4gYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIH0sXG4gICAgb25QYXJhbUNoYW5nZTogKGtleSwgdmFsdWUpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0uc2V0UGFyYW1zKHsgW2tleV06IHZhbHVlIH0pO1xuICAgIH0sXG4gICAgb25DbGlja1NvdW5kOiAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgfSxcbiAgICBvbk1vZGFsVG9nZ2xlOiAob3BlbikgPT4ge1xuICAgICAgc2ltLm1vZGFsT3BlbiA9IG9wZW47XG4gICAgfSxcbiAgfSk7XG5cbiAgaHVkLnNldE11dGVkTGFiZWwoYXVkaW8uaXNNdXRlZCgpKTtcblxuICAvLyBXaXJlIHNpbXVsYXRpb24gZXZlbnRzIHRvIGF1ZGlvICYgSFVEXG4gIHNpbS5vbignYm91bmNlJywgKF94LCBfeSwgaW50ZW5zaXR5KSA9PiBhdWRpby5wbGF5Qm91bmNlKGludGVuc2l0eSkpO1xuICBzaW0ub24oJ3JvbGwnLCAoc3BlZWQpID0+IGF1ZGlvLnBsYXlSb2xsKHNwZWVkKSk7XG4gIHNpbS5vbignb3ZlcmZpdFN0YXJ0JywgKCkgPT4ge1xuICAgIGF1ZGlvLnBsYXlGb2coKTtcbiAgICBhdWRpby5wbGF5QWxlcnQoKTtcbiAgfSk7XG4gIHNpbS5vbignY2hlY2twb2ludEFsZXJ0JywgKGFjdGl2ZSkgPT4ge1xuICAgIGlmIChhY3RpdmUpIGF1ZGlvLnBsYXlBbGVydCgpO1xuICB9KTtcbiAgc2ltLm9uKCd0dXRvcmlhbFN0YWdlQ2hhbmdlJywgKHN0YWdlKSA9PiB7XG4gICAgaHVkLnN5bmNTbGlkZXJzRnJvbVNpbSgpO1xuICAgIGh1ZC51cGRhdGVUdXRvcmlhbEJhbm5lcihzdGFnZSk7XG4gIH0pO1xuICBzaW0ub24oJ2NvbmNlcHRUcmlnZ2VyJywgKGtleSkgPT4ge1xuICAgIG1hcmtDb25jZXB0U2VlbihrZXkpO1xuICAgIGh1ZC5vcGVuQ29uY2VwdE1vZGFsKGtleSk7XG4gIH0pO1xuICBzaW0ub24oJ3N0YXRlVXBkYXRlJywgKCkgPT4ge1xuICAgIGh1ZC51cGRhdGVMaXZlSHVkKCk7XG4gIH0pO1xuICBzaW0ub24oJ3J1bkNvbXBsZXRlJywgKHN1bW1hcnk6IFJ1blN1bW1hcnkpID0+IHtcbiAgICBpZiAoc3VtbWFyeS5wYXNzZWQpIHtcbiAgICAgIGF1ZGlvLnBsYXlDb21wbGV0ZSgpO1xuICAgICAgaWYgKHN1bW1hcnkubGV2ZWxJZCA9PT0gMCkge1xuICAgICAgICBzYXZlRGF0YS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICB9XG4gICAgICBjb25zdCBwcmV2ID0gc2F2ZURhdGEucmVjb3Jkc1tzdW1tYXJ5LmxldmVsSWRdO1xuICAgICAgaWYgKCFwcmV2IHx8IHN1bW1hcnkuc3RhcnMgPiBwcmV2LnN0YXJzIHx8IHN1bW1hcnkuZmluYWxWYWxMb3NzIDwgcHJldi5iZXN0VmFsTG9zcykge1xuICAgICAgICBzYXZlRGF0YS5yZWNvcmRzW3N1bW1hcnkubGV2ZWxJZF0gPSB7XG4gICAgICAgICAgc3RhcnM6IE1hdGgubWF4KHByZXY/LnN0YXJzID8/IDAsIHN1bW1hcnkuc3RhcnMpLFxuICAgICAgICAgIGJlc3RWYWxMb3NzOiBNYXRoLm1pbihwcmV2Py5iZXN0VmFsTG9zcyA/PyAxLjAsIHN1bW1hcnkuZmluYWxWYWxMb3NzKSxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIHNhdmVEYXRhLnVubG9ja2VkTGV2ZWwgPSBNYXRoLm1heChzYXZlRGF0YS51bmxvY2tlZExldmVsLCBNYXRoLm1pbihMRVZFTFMubGVuZ3RoIC0gMSwgc3VtbWFyeS5sZXZlbElkICsgMSkpO1xuICAgICAgaHVkLnVwZGF0ZVNhdmVEYXRhKHNhdmVEYXRhKTtcbiAgICAgIHZvaWQgcGVyc2lzdEdhbWVTYXZlKHNhdmVEYXRhKTtcbiAgICB9XG4gICAgaHVkLm9wZW5SdW5TdW1tYXJ5TW9kYWwoc3VtbWFyeSk7XG4gIH0pO1xuXG4gIGJpbmRBdXRvU2F2ZSgoKSA9PiBzYXZlRGF0YSk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciBkZXNrdG9wIHBsYXllcnMgKFdBU0QvQXJyb3dzIHR1bmUgc2xpZGVycywgU3BhY2UgaGFsdHMgYWZ0ZXIgZXBvY2ggOClcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChzaW0uc2NyZWVuID09PSAndGl0bGUnICYmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgc3RhcnRMZXZlbChzYXZlRGF0YS50dXRvcmlhbENvbXBsZXRlZCA/IDEgOiAwKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhc2ltLm1vZGFsT3Blbikge1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUuY29kZSA9PT0gJ0tleUQnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc2ltLnNldFBhcmFtcyh7IGxlYXJuaW5nUmF0ZTogc2ltLnBhcmFtcy5sZWFybmluZ1JhdGUgKyAwLjA1IH0pO1xuICAgICAgICBodWQuc3luY1NsaWRlcnNGcm9tU2ltKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5jb2RlID09PSAnS2V5QScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzaW0uc2V0UGFyYW1zKHsgbGVhcm5pbmdSYXRlOiBzaW0ucGFyYW1zLmxlYXJuaW5nUmF0ZSAtIDAuMDUgfSk7XG4gICAgICAgIGh1ZC5zeW5jU2xpZGVyc0Zyb21TaW0oKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnQXJyb3dVcCcgfHwgZS5jb2RlID09PSAnS2V5VycpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzaW0uc2V0UGFyYW1zKHsgbW9tZW50dW06IHNpbS5wYXJhbXMubW9tZW50dW0gKyAwLjA1IH0pO1xuICAgICAgICBodWQuc3luY1NsaWRlcnNGcm9tU2ltKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93RG93bicgfHwgZS5jb2RlID09PSAnS2V5UycpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzaW0uc2V0UGFyYW1zKHsgbW9tZW50dW06IHNpbS5wYXJhbXMubW9tZW50dW0gLSAwLjA1IH0pO1xuICAgICAgICBodWQuc3luY1NsaWRlcnNGcm9tU2ltKCk7XG4gICAgICB9IGVsc2UgaWYgKChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSAmJiBzaW0uZXBvY2ggPj0gOCkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGF1ZGlvLnBsYXlIYWx0KCk7XG4gICAgICAgIHNpbS5oYWx0VHJhaW5pbmcoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5UicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzaW0uc3RhcnRMZXZlbChzaW0ubGV2ZWwuaWQpO1xuICAgICAgICBodWQuc2hvd0dhbWVwbGF5KCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleU0nKSB7XG4gICAgICAgIGNvbnN0IG11dGVkID0gYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICBodWQuc2V0TXV0ZWRMYWJlbChtdXRlZCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChzaW0ubW9kYWxPcGVuICYmIChlLmNvZGUgPT09ICdFc2NhcGUnIHx8IGUuY29kZSA9PT0gJ0VudGVyJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGh1ZC5jbG9zZU1vZGFsKCk7XG4gICAgfVxuICB9KTtcblxuICAvLyBCb290IFBoYXNlciA0IHdpdGggcmVzcG9uc2l2ZSBSRVNJWkUgbW9kZVxuICBjb25zdCBzY2VuZSA9IG5ldyBMYW5kc2NhcGVTY2VuZSgpO1xuICBzY2VuZS5zZXRTaW11bGF0aW9uKHNpbSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDcwYzE4JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIHNpbS5wYXVzZWQgPSB0cnVlO1xuICB9KTtcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgIHNpbS5wYXVzZWQgPSBmYWxzZTtcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciB0ZXN0aW5nICYgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IHNpbS5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiBzaW0uc2NvcmUsXG4gICAgICAgIGxpdmVzOiAxLFxuICAgICAgICBsZXZlbElkOiBzaW0ubGV2ZWwuaWQsXG4gICAgICAgIGVwb2NoOiBzaW0uZXBvY2gsXG4gICAgICAgIHRyYWluTG9zczogTnVtYmVyKHNpbS50cmFpbkxvc3MudG9GaXhlZCg0KSksXG4gICAgICAgIHZhbExvc3M6IE51bWJlcihzaW0udmFsTG9zcy50b0ZpeGVkKDQpKSxcbiAgICAgICAgYmVzdFZhbExvc3M6IE51bWJlcihzaW0uYmVzdFZhbExvc3MudG9GaXhlZCg0KSksXG4gICAgICAgIG92ZXJmaXRMZXZlbDogTnVtYmVyKHNpbS5vdmVyZml0TGV2ZWwudG9GaXhlZCgzKSksXG4gICAgICAgIGNoZWNrcG9pbnRBbGVydDogc2ltLmNoZWNrcG9pbnRBbGVydCxcbiAgICAgICAgdHV0b3JpYWxTdGFnZTogc2ltLnR1dG9yaWFsU3RhZ2UsXG4gICAgICAgIG1vZGFsT3Blbjogc2ltLm1vZGFsT3BlbixcbiAgICAgICAgcGF1c2VkOiBzaW0ucGF1c2VkLFxuICAgICAgICBwYXJhbXM6IHsgLi4uc2ltLnBhcmFtcyB9LFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICB4OiBOdW1iZXIoc2ltLngudG9GaXhlZCg0KSksXG4gICAgICAgICAgeTogTnVtYmVyKHNpbS55LnRvRml4ZWQoNCkpLFxuICAgICAgICAgIHZ4OiBOdW1iZXIoc2ltLnZ4LnRvRml4ZWQoNCkpLFxuICAgICAgICAgIHZ5OiBOdW1iZXIoc2ltLnZ5LnRvRml4ZWQoNCkpLFxuICAgICAgICB9LFxuICAgICAgfTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjAxNikpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2ltLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgICAgaHVkLnVwZGF0ZUxpdmVIdWQoKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2ltLnBhdXNlZCA9IHRydWU7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0ucGF1c2VkID0gZmFsc2U7XG4gICAgfSxcbiAgICBzdGFydExldmVsKGxldmVsSWQ6IG51bWJlcikge1xuICAgICAgc3RhcnRMZXZlbChsZXZlbElkKTtcbiAgICB9LFxuICAgIHNldFBhcmFtcyhwYXJ0aWFsOiBQYXJ0aWFsPE9wdGltaXplclBhcmFtcz4pIHtcbiAgICAgIHNpbS5zZXRQYXJhbXMocGFydGlhbCk7XG4gICAgICBodWQuc3luY1NsaWRlcnNGcm9tU2ltKCk7XG4gICAgfSxcbiAgICBoYWx0VHJhaW5pbmcoKSB7XG4gICAgICBzaW0uaGFsdFRyYWluaW5nKCk7XG4gICAgfSxcbiAgICBkaXNtaXNzTW9kYWwoKSB7XG4gICAgICBodWQuY2xvc2VNb2RhbCgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgICBzZnhWb2x1bWU6IDAuNjgsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2d2cl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDcwLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2FtYmllbnQubXAzJyxcbiAgICAgIGJvdW5jZTogJ2Fzc2V0cy9hdWRpby9zZnhfYm91bmNlLndhdicsXG4gICAgICByb2xsOiAnYXNzZXRzL2F1ZGlvL3NmeF9yb2xsLndhdicsXG4gICAgICBhbGVydDogJ2Fzc2V0cy9hdWRpby9zZnhfYWxlcnQud2F2JyxcbiAgICAgIGNvbXBsZXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9jb21wbGV0ZS53YXYnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICBoYWx0OiAnYXNzZXRzL2F1ZGlvL3NmeF9oYWx0LndhdicsXG4gICAgICBmb2c6ICdhc3NldHMvYXVkaW8vc2Z4X2ZvZy53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheUJvdW5jZShpbnRlbnNpdHkgPSAxKTogdm9pZCB7XG4gICAgY29uc3QgcmF0ZSA9IDAuODggKyBNYXRoLm1pbigwLjM1LCBpbnRlbnNpdHkgKiAwLjI1KTtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdib3VuY2UnLCB7IHZvbHVtZTogTWF0aC5taW4oMC44NSwgMC40NSArIGludGVuc2l0eSAqIDAuMzUpLCByYXRlLCBqaXR0ZXI6IDAuMDUsIG1pbkdhcE1zOiAxMTAgfSk7XG4gIH1cblxuICBwbGF5Um9sbChzcGVlZCA9IDAuNSk6IHZvaWQge1xuICAgIGNvbnN0IHJhdGUgPSAwLjggKyBNYXRoLm1pbigwLjYsIHNwZWVkICogMC41KTtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdyb2xsJywgeyB2b2x1bWU6IDAuMjIsIHJhdGUsIGppdHRlcjogMC4wNCwgbWluR2FwTXM6IDE4MCB9KTtcbiAgfVxuXG4gIHBsYXlBbGVydCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdhbGVydCcsIHsgdm9sdW1lOiAwLjU4LCBtaW5HYXBNczogOTAwIH0pO1xuICB9XG5cbiAgcGxheUZvZygpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdmb2cnLCB7IHZvbHVtZTogMC41MiwgbWluR2FwTXM6IDIwMDAgfSk7XG4gIH1cblxuICBwbGF5SGFsdCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdoYWx0JywgeyB2b2x1bWU6IDAuNzIsIG1pbkdhcE1zOiAxMDAgfSk7XG4gIH1cblxuICBwbGF5Q29tcGxldGUoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnY29tcGxldGUnLCB7IHZvbHVtZTogMC43NSwgbWluR2FwTXM6IDI1MCB9KTtcbiAgfVxuXG4gIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjQyLCBqaXR0ZXI6IDAuMDMsIG1pbkdhcE1zOiA0NSB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDb25jZXB0Q2FyZCwgQ29uY2VwdEtleSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxDb25jZXB0S2V5LCBDb25jZXB0Q2FyZD4gPSB7XG4gIGdyYWRpZW50X2Rlc2NlbnQ6IHtcbiAgICBrZXk6ICdncmFkaWVudF9kZXNjZW50JyxcbiAgICB0aXRsZTogJ0dyYWRpZW50IERlc2NlbnQnLFxuICAgIHRhZzogJ0NPUkUgQ09OQ0VQVCcsXG4gICAgYm9keTogJ1RyYWluaW5nIGFuIEFJIGlzIGxpa2Ugcm9sbGluZyBhIGdsb3dpbmcgYmFsbCBkb3duaGlsbCBvbiBhIGZvZ2d5IG1vdW50YWluIG1hcC4gSGlnaCBhcmVhcyBtZWFuIGJpZyBtaXN0YWtlcyAoaGlnaCBMb3NzKSwgd2hpbGUgZGVlcCB2YWxsZXlzIG1lYW4gYWNjdXJhdGUgcHJlZGljdGlvbnMgKGxvdyBMb3NzKS4nLFxuICAgIHRpcDogJ0ZvbGxvdyB0aGUgY3lhbiBhcnJvd1x1MjAxNGl0IHBvaW50cyBpbiB0aGUgc3RlZXBlc3QgZG93bmhpbGwgZGlyZWN0aW9uIScsXG4gIH0sXG4gIGxlYXJuaW5nX3JhdGU6IHtcbiAgICBrZXk6ICdsZWFybmluZ19yYXRlJyxcbiAgICB0aXRsZTogJ0xlYXJuaW5nIFJhdGUgKFN0ZXAgU2l6ZSknLFxuICAgIHRhZzogJ0hZUEVSUEFSQU1FVEVSJyxcbiAgICBib2R5OiAnTGVhcm5pbmcgUmF0ZSBjb250cm9scyBob3cgYmlnIGVhY2ggZG93bmhpbGwgc3RlcCBpcy4gVG9vIGhpZ2g/IFlvdXIgb3B0aW1pemVyIGJvdW5jZXMgd2lsZGx5IGFjcm9zcyB0aGUgdmFsbGV5IHdhbGxzISBUb28gbG93PyBJdCBjcmVlcHMgYWxvbmcgYW5kIGdldHMgc3R1Y2sgaW4gdGlueSBkaXBzLicsXG4gICAgdGlwOiAnTG93ZXIgTGVhcm5pbmcgUmF0ZSBpbnRvIHRoZSBtaWRkbGUgcmFuZ2UgKDAuMTVcdTIwMTMwLjM1KSB0byBzdG9wIHdpbGQgYm91bmNpbmcgYW5kIHJvbGwgc21vb3RobHkuJyxcbiAgfSxcbiAgbW9tZW50dW06IHtcbiAgICBrZXk6ICdtb21lbnR1bScsXG4gICAgdGl0bGU6ICdNb21lbnR1bSAoUm9sbCBDYXJyeSknLFxuICAgIHRhZzogJ0hZUEVSUEFSQU1FVEVSJyxcbiAgICBib2R5OiAnTW9tZW50dW0gYWN0cyBsaWtlIGEgaGVhdnkgYm93bGluZyBiYWxsOiBpdCByZW1lbWJlcnMgcGFzdCBzcGVlZCBzbyB5b3UgY2FuIGNvYXN0IHRocm91Z2ggZmxhdCBzcG90cyBhbmQgaG9wIG91dCBvZiBzaGFsbG93IGRpcHMuIFRvbyBtdWNoIG1vbWVudHVtIHNsaWRlcyB5b3UgcmlnaHQgcGFzdCB0aGUgdmFsbGV5IHVwIHRoZSBvcHBvc2l0ZSBzbG9wZSEnLFxuICAgIHRpcDogJ1VzZSBtZWRpdW0gTW9tZW50dW0gKDAuNDBcdTIwMTMwLjY1KSB0byBnbGlkZSBwYXN0IHNtYWxsIGJ1bXBzIHdpdGhvdXQgb3ZlcnNob290aW5nLicsXG4gIH0sXG4gIHJlZ3VsYXJpemF0aW9uOiB7XG4gICAga2V5OiAncmVndWxhcml6YXRpb24nLFxuICAgIHRpdGxlOiAnUmVndWxhcml6YXRpb24gKFNtb290aG5lc3MpJyxcbiAgICB0YWc6ICdBTlRJLU9WRVJGSVRUSU5HJyxcbiAgICBib2R5OiAnUmVndWxhcml6YXRpb24gcmV3YXJkcyBzaW1wbGVyIEFJIHJ1bGVzIGJ5IHNtb290aGluZyBvdXQgamFnZ2VkLCBub2lzeSBidW1wcyBvbiB0aGUgbG9zcyBtYXAuIEl0IGtlZXBzIHlvdXIgQUkgZm9jdXNlZCBvbiB0aGUgYmlnIHBhdHRlcm4gaW5zdGVhZCBvZiBtZW1vcml6aW5nIHJhbmRvbSBub2lzZS4nLFxuICAgIHRpcDogJ1JhaXNlIFJlZ3VsYXJpemF0aW9uIG9uIHJ1Z2dlZCBtYXBzIHRvIGZsYXR0ZW4gbm9pc3kgcmlkZ2VzIGFuZCBkZWxheSB0aGUgb3ZlcmZpdHRpbmcgZm9nIScsXG4gIH0sXG4gIGxvY2FsX21pbmltdW06IHtcbiAgICBrZXk6ICdsb2NhbF9taW5pbXVtJyxcbiAgICB0aXRsZTogJ0xvY2FsIE1pbmltdW0gKERlY295IERpcCknLFxuICAgIHRhZzogJ0xBTkRTQ0FQRSBUUkFQJyxcbiAgICBib2R5OiAnQSBMb2NhbCBNaW5pbXVtIGlzIGEgc2hhbGxvdyBib3dsIHRoYXQgZmVlbHMgbGlrZSB0aGUgYm90dG9tIG5lYXJieSwgZXZlbiB0aG91Z2ggYSBtdWNoIGRlZXBlciBHbG9iYWwgTWluaW11bSBsaWVzIG92ZXIgdGhlIG5leHQgcmlkZ2UuJyxcbiAgICB0aXA6ICdCb29zdCBMZWFybmluZyBSYXRlIG9yIE1vbWVudHVtIHNsaWdodGx5IHRvIHJvbGwgb3V0IG9mIGEgc2hhbGxvdyBkaXAgYW5kIHJlYWNoIHRoZSBlbWVyYWxkIEdsb2JhbCBNaW5pbXVtIScsXG4gIH0sXG4gIGdsb2JhbF9taW5pbXVtOiB7XG4gICAga2V5OiAnZ2xvYmFsX21pbmltdW0nLFxuICAgIHRpdGxlOiAnR2xvYmFsIE1pbmltdW0gKERlZXBlc3QgVmFsbGV5KScsXG4gICAgdGFnOiAnR09BTCBUQVJHRVQnLFxuICAgIGJvZHk6ICdUaGUgR2xvYmFsIE1pbmltdW0gaXMgdGhlIGxvd2VzdCBwb2ludCBvbiB0aGUgZW50aXJlIGxhbmRzY2FwZVx1MjAxNG1hcmtlZCBieSB0aGUgZ2xvd2luZyBlbWVyYWxkIGJlYWNvbi4gUmVhY2hpbmcgaXQgZ2l2ZXMgeW91ciBBSSB0aGUgYmVzdCBwb3NzaWJsZSBhY2N1cmFjeS4nLFxuICAgIHRpcDogJ0FpbSB5b3VyIG9wdGltaXplciBpbnRvIHRoZSBlbWVyYWxkIHJpbmdzLCB0aGVuIHdhdGNoIHRoZSBWYWxpZGF0aW9uIExvc3MgY3VydmUgY2xvc2VseS4nLFxuICB9LFxuICBvdmVyZml0dGluZzoge1xuICAgIGtleTogJ292ZXJmaXR0aW5nJyxcbiAgICB0aXRsZTogJ092ZXJmaXR0aW5nICYgRWFybHkgU3RvcHBpbmcnLFxuICAgIHRhZzogJ0NIRUNLUE9JTlQgQUxFUlQnLFxuICAgIGJvZHk6ICdPdmVyZml0dGluZyBoYXBwZW5zIHdoZW4gYW4gQUkgbWVtb3JpemVzIGl0cyBwcmFjdGljZSBxdWl6IGluc3RlYWQgb2YgbGVhcm5pbmcgcmVhbCBwYXR0ZXJucy4gVHJhaW5pbmcgTG9zcyBrZWVwcyBkcm9wcGluZywgYnV0IFZhbGlkYXRpb24gTG9zcyAobmV3IHRlc3QgZGF0YSkgc3RhcnRzIHJpc2luZyBhbmQgZm9nIHJvbGxzIGluIScsXG4gICAgdGlwOiAnVGhlIG1vbWVudCB0aGUgVmFsaWRhdGlvbiBjdXJ2ZSB0dXJucyB1cHdhcmQgYW5kIHRoZSBDaGVja3BvaW50IEFsZXJ0IGJsaW5rcywgaGl0IEhBTFQgVFJBSU5JTkcgdG8gc2F2ZSB5b3VyIGJlc3QgbW9kZWwhJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX09SREVSOiBDb25jZXB0S2V5W10gPSBbXG4gICdncmFkaWVudF9kZXNjZW50JyxcbiAgJ2xlYXJuaW5nX3JhdGUnLFxuICAnbW9tZW50dW0nLFxuICAncmVndWxhcml6YXRpb24nLFxuICAnbG9jYWxfbWluaW11bScsXG4gICdnbG9iYWxfbWluaW11bScsXG4gICdvdmVyZml0dGluZycsXG5dO1xuIiwgImltcG9ydCB7IExldmVsQ29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBMRVZFTFM6IExldmVsQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogMCxcbiAgICBuYW1lOiAnR3VpZGVkIExhYjogRmlyc3QgRGVzY2VudCcsXG4gICAgc2hvcnROYW1lOiAnMC4gVHV0b3JpYWwnLFxuICAgIHNjZW5hcmlvOiAnSW50ZXJhY3RpdmUgQUkgVHJhaW5pbmcgV2Fsa3Rocm91Z2gnLFxuICAgIGlzVHV0b3JpYWw6IHRydWUsXG4gICAgc3RhcnRQb3M6IHsgeDogLTAuNjgsIHk6IC0wLjQ1IH0sXG4gICAgZGVmYXVsdFBhcmFtczoge1xuICAgICAgbGVhcm5pbmdSYXRlOiAwLjg4LFxuICAgICAgbW9tZW50dW06IDAuMjUsXG4gICAgICByZWd1bGFyaXphdGlvbjogMC4xNSxcbiAgICB9LFxuICAgIHZhbGxleXM6IFtcbiAgICAgIHsgeDogMC4yMiwgeTogMC4xOCwgZGVwdGg6IDAuODIsIHNpZ21hOiAwLjQ0LCBpc0dsb2JhbDogdHJ1ZSwgbGFiZWw6ICdHbG9iYWwgTWluJyB9LFxuICAgIF0sXG4gICAgcmlkZ2VBbXA6IDAuMCxcbiAgICByaWRnZUZyZXE6IDMuMCxcbiAgICBib3dsQ3VydmF0dXJlOiAwLjUyLFxuICAgIG92ZXJmaXRSYXRlOiAwLjIyLFxuICAgIHRhcmdldExvc3M6IDAuMjQsXG4gICAgc3RhclRocmVzaG9sZHM6IFswLjI0LCAwLjE3LCAwLjEyXSxcbiAgICBzdWNjZXNzTWVzc2FnZTogJ1R1dG9yaWFsIGNvbXBsZXRlISBZb3UgbWFzdGVyZWQgc3RlcCBzaXplLCBtb21lbnR1bSBjYXJyeSwgYW5kIGhhbHRpbmcgYmVmb3JlIG92ZXJmaXR0aW5nLicsXG4gIH0sXG4gIHtcbiAgICBpZDogMSxcbiAgICBuYW1lOiAnU2ltcGxlIEJvd2wnLFxuICAgIHNob3J0TmFtZTogJzEuIFNpbXBsZSBCb3dsJyxcbiAgICBzY2VuYXJpbzogJ1dpbGRsaWZlIENhbWVyYTogRm94IHZzLiBTcXVpcnJlbCBDbGFzc2lmaWVyJyxcbiAgICBzdGFydFBvczogeyB4OiAtMC43MiwgeTogLTAuNTIgfSxcbiAgICBkZWZhdWx0UGFyYW1zOiB7XG4gICAgICBsZWFybmluZ1JhdGU6IDAuMjQsXG4gICAgICBtb21lbnR1bTogMC4zNSxcbiAgICAgIHJlZ3VsYXJpemF0aW9uOiAwLjIwLFxuICAgIH0sXG4gICAgdmFsbGV5czogW1xuICAgICAgeyB4OiAwLjI2LCB5OiAwLjIyLCBkZXB0aDogMC44Niwgc2lnbWE6IDAuNDgsIGlzR2xvYmFsOiB0cnVlLCBsYWJlbDogJ0dsb2JhbCBNaW4nIH0sXG4gICAgXSxcbiAgICByaWRnZUFtcDogMC4wMixcbiAgICByaWRnZUZyZXE6IDQuMCxcbiAgICBib3dsQ3VydmF0dXJlOiAwLjQ4LFxuICAgIG92ZXJmaXRSYXRlOiAwLjI0LFxuICAgIHRhcmdldExvc3M6IDAuMjAsXG4gICAgc3RhclRocmVzaG9sZHM6IFswLjIwLCAwLjE0LCAwLjEwXSxcbiAgICBpbnRyb0NvbmNlcHQ6ICdnbG9iYWxfbWluaW11bScsXG4gICAgc3VjY2Vzc01lc3NhZ2U6ICdZb3VyIHdpbGRsaWZlIGNhbWVyYSBhY2N1cmF0ZWx5IGlkZW50aWZpZXMgZm9yZXN0IGFuaW1hbHMgb24gYnJhbmQtbmV3IHRyYWlsIHBob3RvcyEnLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgbmFtZTogJ1R3aW4gVmFsbGV5cycsXG4gICAgc2hvcnROYW1lOiAnMi4gVHdpbiBWYWxsZXlzJyxcbiAgICBzY2VuYXJpbzogJ1dlYXRoZXIgRm9yZWNhc3RlcjogRXNjYXBpbmcgYSBMb2NhbCBQYXR0ZXJuJyxcbiAgICBzdGFydFBvczogeyB4OiAtMC43NCwgeTogLTAuMTUgfSxcbiAgICBkZWZhdWx0UGFyYW1zOiB7XG4gICAgICBsZWFybmluZ1JhdGU6IDAuMTAsXG4gICAgICBtb21lbnR1bTogMC4yMCxcbiAgICAgIHJlZ3VsYXJpemF0aW9uOiAwLjIwLFxuICAgIH0sXG4gICAgdmFsbGV5czogW1xuICAgICAgeyB4OiAtMC4zMiwgeTogLTAuMDUsIGRlcHRoOiAwLjQ4LCBzaWdtYTogMC4yNiwgaXNHbG9iYWw6IGZhbHNlLCBsYWJlbDogJ0xvY2FsIE1pbicgfSxcbiAgICAgIHsgeDogMC40MiwgeTogMC4yMCwgZGVwdGg6IDAuOTAsIHNpZ21hOiAwLjM2LCBpc0dsb2JhbDogdHJ1ZSwgbGFiZWw6ICdHbG9iYWwgTWluJyB9LFxuICAgIF0sXG4gICAgcmlkZ2VBbXA6IDAuMDQsXG4gICAgcmlkZ2VGcmVxOiA0LjUsXG4gICAgYm93bEN1cnZhdHVyZTogMC40MixcbiAgICBvdmVyZml0UmF0ZTogMC4yNSxcbiAgICB0YXJnZXRMb3NzOiAwLjE5LFxuICAgIHN0YXJUaHJlc2hvbGRzOiBbMC4xOSwgMC4xMywgMC4wOV0sXG4gICAgaW50cm9Db25jZXB0OiAnbG9jYWxfbWluaW11bScsXG4gICAgc3VjY2Vzc01lc3NhZ2U6ICdZb3UgZXNjYXBlZCB0aGUgc2hhbGxvdyBkZWNveSBkaXAhIFlvdXIgd2VhdGhlciBtb2RlbCBwcmVkaWN0cyBzdG9ybXMgcmVsaWFibHkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIG5hbWU6ICdSdWdnZWQgUmlkZ2UnLFxuICAgIHNob3J0TmFtZTogJzMuIFJ1Z2dlZCBSaWRnZScsXG4gICAgc2NlbmFyaW86ICdGYXJtIERyb25lOiBGaWx0ZXJpbmcgTm9pc3kgTGVhZiBTY2FucycsXG4gICAgc3RhcnRQb3M6IHsgeDogLTAuNzIsIHk6IDAuNTYgfSxcbiAgICBkZWZhdWx0UGFyYW1zOiB7XG4gICAgICBsZWFybmluZ1JhdGU6IDAuMjYsXG4gICAgICBtb21lbnR1bTogMC40NSxcbiAgICAgIHJlZ3VsYXJpemF0aW9uOiAwLjA1LFxuICAgIH0sXG4gICAgdmFsbGV5czogW1xuICAgICAgeyB4OiAtMC4yMiwgeTogMC4xOCwgZGVwdGg6IDAuNDIsIHNpZ21hOiAwLjIyLCBpc0dsb2JhbDogZmFsc2UsIGxhYmVsOiAnTG9jYWwgTWluJyB9LFxuICAgICAgeyB4OiAwLjM4LCB5OiAtMC4yNiwgZGVwdGg6IDAuOTIsIHNpZ21hOiAwLjM0LCBpc0dsb2JhbDogdHJ1ZSwgbGFiZWw6ICdHbG9iYWwgTWluJyB9LFxuICAgIF0sXG4gICAgcmlkZ2VBbXA6IDAuMTUsXG4gICAgcmlkZ2VGcmVxOiA3LjIsXG4gICAgYm93bEN1cnZhdHVyZTogMC40MCxcbiAgICBvdmVyZml0UmF0ZTogMC4zNCxcbiAgICB0YXJnZXRMb3NzOiAwLjIwLFxuICAgIHN0YXJUaHJlc2hvbGRzOiBbMC4yMCwgMC4xNCwgMC4xMF0sXG4gICAgaW50cm9Db25jZXB0OiAncmVndWxhcml6YXRpb24nLFxuICAgIHN1Y2Nlc3NNZXNzYWdlOiAnUmVndWxhcml6YXRpb24gc21vb3RoZWQgb3V0IHRoZSBzZW5zb3Igbm9pc2Ugc28gdGhlIGZhcm0gZHJvbmUgc3BvdHMgY3JvcCBzdHJlc3MgY2xlYW5seSEnLFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgbmFtZTogJ0NyYXRlciBMYWJ5cmludGgnLFxuICAgIHNob3J0TmFtZTogJzQuIENyYXRlciBMYWInLFxuICAgIHNjZW5hcmlvOiAnTWFycyBSb3ZlcjogUmVhbC1UaW1lIFRlcnJhaW4gVmlzaW9uJyxcbiAgICBzdGFydFBvczogeyB4OiAtMC43NSwgeTogLTAuNjIgfSxcbiAgICBkZWZhdWx0UGFyYW1zOiB7XG4gICAgICBsZWFybmluZ1JhdGU6IDAuMjIsXG4gICAgICBtb21lbnR1bTogMC40MCxcbiAgICAgIHJlZ3VsYXJpemF0aW9uOiAwLjE1LFxuICAgIH0sXG4gICAgdmFsbGV5czogW1xuICAgICAgeyB4OiAtMC4zNSwgeTogLTAuMjUsIGRlcHRoOiAwLjQ2LCBzaWdtYTogMC4yMiwgaXNHbG9iYWw6IGZhbHNlLCBsYWJlbDogJ0xvY2FsIE1pbiBBJyB9LFxuICAgICAgeyB4OiAwLjIwLCB5OiAtMC4zOCwgZGVwdGg6IDAuNTAsIHNpZ21hOiAwLjIzLCBpc0dsb2JhbDogZmFsc2UsIGxhYmVsOiAnTG9jYWwgTWluIEInIH0sXG4gICAgICB7IHg6IC0wLjE4LCB5OiAwLjQwLCBkZXB0aDogMC40NCwgc2lnbWE6IDAuMjIsIGlzR2xvYmFsOiBmYWxzZSwgbGFiZWw6ICdMb2NhbCBNaW4gQycgfSxcbiAgICAgIHsgeDogMC40NiwgeTogMC4zNCwgZGVwdGg6IDAuOTQsIHNpZ21hOiAwLjMyLCBpc0dsb2JhbDogdHJ1ZSwgbGFiZWw6ICdHbG9iYWwgTWluJyB9LFxuICAgIF0sXG4gICAgcmlkZ2VBbXA6IDAuMTIsXG4gICAgcmlkZ2VGcmVxOiA2LjUsXG4gICAgYm93bEN1cnZhdHVyZTogMC4zOCxcbiAgICBvdmVyZml0UmF0ZTogMC4zOCxcbiAgICB0YXJnZXRMb3NzOiAwLjE5LFxuICAgIHN0YXJUaHJlc2hvbGRzOiBbMC4xOSwgMC4xMywgMC4wOV0sXG4gICAgc3VjY2Vzc01lc3NhZ2U6ICdNYXN0ZXIgT3B0aW1pemVyISBZb3VyIE1hcnMgcm92ZXIgdmlzaW9uIG5ldCBuYXZpZ2F0ZXMgdW5zZWVuIGNyYXRlcnMgd2l0aCBwaW5wb2ludCBwcmVjaXNpb24uJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgQ09OQ0VQVF9PUkRFUiwgQ09OQ0VQVFMgfSBmcm9tICcuL2NvbmNlcHRzJztcbmltcG9ydCB7IExFVkVMUyB9IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB7IE9wdGltaXplclNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgQ29uY2VwdEtleSwgUnVuU3VtbWFyeSwgU2F2ZURhdGEsIFR1dG9yaWFsU3RhZ2UgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRDYWxsYmFja3Mge1xuICBvblN0YXJ0R2FtZTogKGxldmVsSWQ6IG51bWJlcikgPT4gdm9pZDtcbiAgb25SZXNldFJ1bjogKCkgPT4gdm9pZDtcbiAgb25IYWx0VHJhaW5pbmc6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYm9vbGVhbjtcbiAgb25QYXJhbUNoYW5nZTogKGtleTogJ2xlYXJuaW5nUmF0ZScgfCAnbW9tZW50dW0nIHwgJ3JlZ3VsYXJpemF0aW9uJywgdmFsdWU6IG51bWJlcikgPT4gdm9pZDtcbiAgb25DbGlja1NvdW5kOiAoKSA9PiB2b2lkO1xuICBvbk1vZGFsVG9nZ2xlOiAob3BlbjogYm9vbGVhbikgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHNpbTogT3B0aW1pemVyU2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSBjYjogSHVkQ2FsbGJhY2tzO1xuICBwcml2YXRlIHNhdmVEYXRhOiBTYXZlRGF0YTtcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVMZXZlbHM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHVpUm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkTGV2ZWxOYW1lOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY2VuYXJpbzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkVGFyZ2V0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRFcG9jaDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2hlY2twb2ludEJhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxQaWxsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXBCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxQaWxsVGV4dDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjaGFydENhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY2hhcnRDdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCB8IG51bGw7XG4gIHByaXZhdGUgdmFsVHJhaW5Mb3NzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxWYWxMb3NzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb3V0VmFsV3JhcDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzbGlkZXJMcjogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZXJNb206IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xpZGVyUmVnOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvdXRMcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG91dE1vbTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG91dFJlZzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ3JvdXBMcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ3JvdXBNb206IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdyb3VwUmVnOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGJ0bkhhbHQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc2V0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEJhY2tkcm9wOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbENhcmQ6IEhUTUxFbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKHNpbTogT3B0aW1pemVyU2ltdWxhdGlvbiwgc2F2ZURhdGE6IFNhdmVEYXRhLCBjYjogSHVkQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5zYXZlRGF0YSA9IHNhdmVEYXRhO1xuICAgIHRoaXMuY2IgPSBjYjtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gdGhpcy5lbCgndGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMudGl0bGVMZXZlbHMgPSB0aGlzLmVsKCd0aXRsZS1sZXZlbHMnKTtcbiAgICB0aGlzLnVpUm9vdCA9IHRoaXMuZWwoJ3VpLXJvb3QnKTtcbiAgICB0aGlzLmh1ZExldmVsTmFtZSA9IHRoaXMuZWwoJ2h1ZC1sZXZlbC1uYW1lJyk7XG4gICAgdGhpcy5odWRTY2VuYXJpbyA9IHRoaXMuZWwoJ2h1ZC1zY2VuYXJpbycpO1xuICAgIHRoaXMuaHVkVGFyZ2V0ID0gdGhpcy5lbCgnaHVkLXRhcmdldCcpO1xuICAgIHRoaXMuaHVkRXBvY2ggPSB0aGlzLmVsKCdodWQtZXBvY2gnKTtcbiAgICB0aGlzLmNoZWNrcG9pbnRCYW5uZXIgPSB0aGlzLmVsKCdjaGVja3BvaW50LWJhbm5lcicpO1xuICAgIHRoaXMudHV0b3JpYWxQaWxsID0gdGhpcy5lbCgndHV0b3JpYWwtcGlsbCcpO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwQmFkZ2UgPSB0aGlzLmVsKCd0dXRvcmlhbC1zdGVwLWJhZGdlJyk7XG4gICAgdGhpcy50dXRvcmlhbFBpbGxUZXh0ID0gdGhpcy5lbCgndHV0b3JpYWwtcGlsbC10ZXh0Jyk7XG5cbiAgICB0aGlzLmNoYXJ0Q2FudmFzID0gdGhpcy5lbCgnbG9zcy1jaGFydC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLmNoYXJ0Q3R4ID0gdGhpcy5jaGFydENhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIHRoaXMudmFsVHJhaW5Mb3NzID0gdGhpcy5lbCgndmFsLXRyYWluLWxvc3MnKTtcbiAgICB0aGlzLnZhbFZhbExvc3MgPSB0aGlzLmVsKCd2YWwtdmFsLWxvc3MnKTtcbiAgICB0aGlzLnJlYWRvdXRWYWxXcmFwID0gdGhpcy5lbCgncmVhZG91dC12YWwtd3JhcCcpO1xuXG4gICAgdGhpcy5zbGlkZXJMciA9IHRoaXMuZWwoJ3NsaWRlci1scicpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgdGhpcy5zbGlkZXJNb20gPSB0aGlzLmVsKCdzbGlkZXItbW9tJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnNsaWRlclJlZyA9IHRoaXMuZWwoJ3NsaWRlci1yZWcnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMucmVhZG91dExyID0gdGhpcy5lbCgncmVhZG91dC1scicpO1xuICAgIHRoaXMucmVhZG91dE1vbSA9IHRoaXMuZWwoJ3JlYWRvdXQtbW9tJyk7XG4gICAgdGhpcy5yZWFkb3V0UmVnID0gdGhpcy5lbCgncmVhZG91dC1yZWcnKTtcbiAgICB0aGlzLmdyb3VwTHIgPSB0aGlzLmVsKCdncm91cC1scicpO1xuICAgIHRoaXMuZ3JvdXBNb20gPSB0aGlzLmVsKCdncm91cC1tb20nKTtcbiAgICB0aGlzLmdyb3VwUmVnID0gdGhpcy5lbCgnZ3JvdXAtcmVnJyk7XG5cbiAgICB0aGlzLmJ0bkhhbHQgPSB0aGlzLmVsKCdidG4taGFsdCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuUmVzZXQgPSB0aGlzLmVsKCdidG4tcmVzZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bk11dGUgPSB0aGlzLmVsKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcCA9IHRoaXMuZWwoJ21vZGFsLWJhY2tkcm9wJyk7XG4gICAgdGhpcy5tb2RhbENhcmQgPSB0aGlzLmVsKCdtb2RhbC1jYXJkJyk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlbmRlclRpdGxlTGV2ZWxzKCk7XG4gIH1cblxuICBwcml2YXRlIGVsKGlkOiBzdHJpbmcpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3Qgbm9kZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICBpZiAoIW5vZGUpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBIVUQgZWxlbWVudCAjJHtpZH1gKTtcbiAgICByZXR1cm4gbm9kZTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydEJ0biA9IHRoaXMuZWwoJ2J0bi1zdGFydCcpO1xuICAgIHN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vbkNsaWNrU291bmQoKTtcbiAgICAgIGNvbnN0IGZpcnN0TGV2ZWwgPSB0aGlzLnNhdmVEYXRhLnR1dG9yaWFsQ29tcGxldGVkID8gMSA6IDA7XG4gICAgICB0aGlzLmNiLm9uU3RhcnRHYW1lKGZpcnN0TGV2ZWwpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zbGlkZXJMci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHZhbCA9IHBhcnNlRmxvYXQodGhpcy5zbGlkZXJMci52YWx1ZSk7XG4gICAgICB0aGlzLnJlYWRvdXRMci50ZXh0Q29udGVudCA9IHZhbC50b0ZpeGVkKDIpO1xuICAgICAgdGhpcy5jYi5vblBhcmFtQ2hhbmdlKCdsZWFybmluZ1JhdGUnLCB2YWwpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zbGlkZXJNb20uYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBjb25zdCB2YWwgPSBwYXJzZUZsb2F0KHRoaXMuc2xpZGVyTW9tLnZhbHVlKTtcbiAgICAgIHRoaXMucmVhZG91dE1vbS50ZXh0Q29udGVudCA9IHZhbC50b0ZpeGVkKDIpO1xuICAgICAgdGhpcy5jYi5vblBhcmFtQ2hhbmdlKCdtb21lbnR1bScsIHZhbCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNsaWRlclJlZy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHZhbCA9IHBhcnNlRmxvYXQodGhpcy5zbGlkZXJSZWcudmFsdWUpO1xuICAgICAgdGhpcy5yZWFkb3V0UmVnLnRleHRDb250ZW50ID0gdmFsLnRvRml4ZWQoMik7XG4gICAgICB0aGlzLmNiLm9uUGFyYW1DaGFuZ2UoJ3JlZ3VsYXJpemF0aW9uJywgdmFsKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuSGFsdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25IYWx0VHJhaW5pbmcoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzZXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uQ2xpY2tTb3VuZCgpO1xuICAgICAgdGhpcy5jYi5vblJlc2V0UnVuKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsKCdidG4tZ2xvc3NhcnknKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25DbGlja1NvdW5kKCk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsKCdidG4tbGV2ZWxzJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uQ2xpY2tTb3VuZCgpO1xuICAgICAgdGhpcy5vcGVuTGV2ZWxTZWxlY3RNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNiLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURScgOiAnU0ZYJztcbiAgICB9KTtcbiAgfVxuXG4gIHVwZGF0ZVNhdmVEYXRhKHNhdmVEYXRhOiBTYXZlRGF0YSk6IHZvaWQge1xuICAgIHRoaXMuc2F2ZURhdGEgPSBzYXZlRGF0YTtcbiAgICB0aGlzLnJlbmRlclRpdGxlTGV2ZWxzKCk7XG4gIH1cblxuICBzZXRNdXRlZExhYmVsKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURScgOiAnU0ZYJztcbiAgfVxuXG4gIHJlbmRlclRpdGxlTGV2ZWxzKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVMZXZlbHMuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBsdmwgb2YgTEVWRUxTKSB7XG4gICAgICBjb25zdCByZWMgPSB0aGlzLnNhdmVEYXRhLnJlY29yZHNbbHZsLmlkXTtcbiAgICAgIGNvbnN0IHN0YXJzU3RyID0gcmVjID8gJ1x1MjYwNScucmVwZWF0KHJlYy5zdGFycykgKyAnXHUyNjA2Jy5yZXBlYXQoMyAtIHJlYy5zdGFycykgOiAnJztcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnbGV2ZWwtcGlsbCc7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuPiR7bHZsLnNob3J0TmFtZX08L3NwYW4+JHtzdGFyc1N0ciA/IGA8c3BhbiBjbGFzcz1cInN0YXJzXCI+JHtzdGFyc1N0cn08L3NwYW4+YCA6ICcnfWA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2Iub25DbGlja1NvdW5kKCk7XG4gICAgICAgIHRoaXMuY2Iub25TdGFydEdhbWUobHZsLmlkKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy50aXRsZUxldmVscy5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnVpUm9vdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlbmRlclRpdGxlTGV2ZWxzKCk7XG4gIH1cblxuICBzaG93R2FtZXBsYXkoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zeW5jTGV2ZWxIZWFkZXIoKTtcbiAgICB0aGlzLnN5bmNTbGlkZXJzRnJvbVNpbSgpO1xuICAgIHRoaXMudXBkYXRlTGl2ZUh1ZCgpO1xuICB9XG5cbiAgc3luY0xldmVsSGVhZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuc2ltLmxldmVsO1xuICAgIHRoaXMuaHVkTGV2ZWxOYW1lLnRleHRDb250ZW50ID0gbHZsLm5hbWU7XG4gICAgdGhpcy5odWRTY2VuYXJpby50ZXh0Q29udGVudCA9IGx2bC5zY2VuYXJpbztcbiAgICB0aGlzLmh1ZFRhcmdldC50ZXh0Q29udGVudCA9IGA8PSAke2x2bC50YXJnZXRMb3NzLnRvRml4ZWQoMil9YDtcbiAgfVxuXG4gIHN5bmNTbGlkZXJzRnJvbVNpbSgpOiB2b2lkIHtcbiAgICBjb25zdCBwID0gdGhpcy5zaW0ucGFyYW1zO1xuICAgIHRoaXMuc2xpZGVyTHIudmFsdWUgPSBwLmxlYXJuaW5nUmF0ZS50b0ZpeGVkKDIpO1xuICAgIHRoaXMuc2xpZGVyTW9tLnZhbHVlID0gcC5tb21lbnR1bS50b0ZpeGVkKDIpO1xuICAgIHRoaXMuc2xpZGVyUmVnLnZhbHVlID0gcC5yZWd1bGFyaXphdGlvbi50b0ZpeGVkKDIpO1xuICAgIHRoaXMucmVhZG91dExyLnRleHRDb250ZW50ID0gcC5sZWFybmluZ1JhdGUudG9GaXhlZCgyKTtcbiAgICB0aGlzLnJlYWRvdXRNb20udGV4dENvbnRlbnQgPSBwLm1vbWVudHVtLnRvRml4ZWQoMik7XG4gICAgdGhpcy5yZWFkb3V0UmVnLnRleHRDb250ZW50ID0gcC5yZWd1bGFyaXphdGlvbi50b0ZpeGVkKDIpO1xuICB9XG5cbiAgdXBkYXRlVHV0b3JpYWxCYW5uZXIoc3RhZ2U6IFR1dG9yaWFsU3RhZ2UpOiB2b2lkIHtcbiAgICB0aGlzLmdyb3VwTHIuY2xhc3NMaXN0LnJlbW92ZSgnaGlnaGxpZ2h0Jyk7XG4gICAgdGhpcy5ncm91cE1vbS5jbGFzc0xpc3QucmVtb3ZlKCdoaWdobGlnaHQnKTtcbiAgICB0aGlzLmdyb3VwUmVnLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZ2hsaWdodCcpO1xuXG4gICAgaWYgKHN0YWdlID09PSAnbm9uZScgfHwgc3RhZ2UgPT09ICdkb25lJykge1xuICAgICAgdGhpcy50dXRvcmlhbFBpbGwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy50dXRvcmlhbFBpbGwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgaWYgKHN0YWdlID09PSAnYm91bmNlX3dhdGNoJykge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBCYWRnZS50ZXh0Q29udGVudCA9ICdTVEVQIDEvMyc7XG4gICAgICB0aGlzLnR1dG9yaWFsUGlsbFRleHQudGV4dENvbnRlbnQgPSAnV2F0Y2ggaG93IGEgaHVnZSBMZWFybmluZyBSYXRlICgwLjg4KSBib3VuY2VzIHdpbGRseSBvZmYgdGhlIHdhbGxzISc7XG4gICAgfSBlbHNlIGlmIChzdGFnZSA9PT0gJ2JvdW5jZV9maXgnKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcEJhZGdlLnRleHRDb250ZW50ID0gJ1NURVAgMS8zJztcbiAgICAgIHRoaXMudHV0b3JpYWxQaWxsVGV4dC50ZXh0Q29udGVudCA9ICdTbGlkZSBMZWFybmluZyBSYXRlIGRvd24gYmVsb3cgMC40MCB0byBzdG9wIHRoZSB3aWxkIGJvdW5jaW5nLic7XG4gICAgICB0aGlzLmdyb3VwTHIuY2xhc3NMaXN0LmFkZCgnaGlnaGxpZ2h0Jyk7XG4gICAgfSBlbHNlIGlmIChzdGFnZSA9PT0gJ21vbWVudHVtX3dhdGNoJykge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBCYWRnZS50ZXh0Q29udGVudCA9ICdTVEVQIDIvMyc7XG4gICAgICB0aGlzLnR1dG9yaWFsUGlsbFRleHQudGV4dENvbnRlbnQgPSAnV2F0Y2ggaGlnaCBNb21lbnR1bSAoMC45MikgY2FycnkgdGhlIG9yYiBwYXN0IHRoZSB2YWxsZXkgdXAgdGhlIGZhciBzbG9wZSEnO1xuICAgIH0gZWxzZSBpZiAoc3RhZ2UgPT09ICdtb21lbnR1bV9maXgnKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcEJhZGdlLnRleHRDb250ZW50ID0gJ1NURVAgMi8zJztcbiAgICAgIHRoaXMudHV0b3JpYWxQaWxsVGV4dC50ZXh0Q29udGVudCA9ICdMb3dlciBNb21lbnR1bSBiZWxvdyAwLjY1IHNvIHRoZSBvcmIgc2V0dGxlcyBpbnRvIHRoZSBlbWVyYWxkIHZhbGxleS4nO1xuICAgICAgdGhpcy5ncm91cE1vbS5jbGFzc0xpc3QuYWRkKCdoaWdobGlnaHQnKTtcbiAgICB9IGVsc2UgaWYgKHN0YWdlID09PSAnb3ZlcmZpdF93YXRjaCcpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwQmFkZ2UudGV4dENvbnRlbnQgPSAnU1RFUCAzLzMnO1xuICAgICAgdGhpcy50dXRvcmlhbFBpbGxUZXh0LnRleHRDb250ZW50ID0gJ1dhdGNoIHRoZSBMb3NzIENoYXJ0ISBXaGVuIFZhbGlkYXRpb24gTG9zcyByaXNlcyAmIGZvZyByb2xscyBpbiwgaGl0IEhBTFQgVFJBSU5JTkchJztcbiAgICB9XG4gIH1cblxuICB1cGRhdGVMaXZlSHVkKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkRXBvY2gudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zaW0uZXBvY2gpO1xuICAgIHRoaXMudmFsVHJhaW5Mb3NzLnRleHRDb250ZW50ID0gdGhpcy5zaW0udHJhaW5Mb3NzLnRvRml4ZWQoMik7XG4gICAgdGhpcy52YWxWYWxMb3NzLnRleHRDb250ZW50ID0gdGhpcy5zaW0udmFsTG9zcy50b0ZpeGVkKDIpO1xuXG4gICAgaWYgKHRoaXMuc2ltLmNoZWNrcG9pbnRBbGVydCkge1xuICAgICAgdGhpcy5jaGVja3BvaW50QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5idG5IYWx0LmNsYXNzTGlzdC5hZGQoJ3VyZ2VudCcpO1xuICAgICAgdGhpcy5idG5IYWx0LnRleHRDb250ZW50ID0gJ0hBTFQgTk9XISc7XG4gICAgICB0aGlzLnJlYWRvdXRWYWxXcmFwLmNsYXNzTGlzdC5hZGQoJ2RhbmdlcicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNoZWNrcG9pbnRCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmJ0bkhhbHQuY2xhc3NMaXN0LnJlbW92ZSgndXJnZW50Jyk7XG4gICAgICB0aGlzLmJ0bkhhbHQudGV4dENvbnRlbnQgPSAnSGFsdCBUcmFpbmluZyc7XG4gICAgICB0aGlzLnJlYWRvdXRWYWxXcmFwLmNsYXNzTGlzdC5yZW1vdmUoJ2RhbmdlcicpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0xvc3NDaGFydCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TG9zc0NoYXJ0KCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY2hhcnRDdHg7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcbiAgICBjb25zdCB3ID0gdGhpcy5jaGFydENhbnZhcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5jaGFydENhbnZhcy5oZWlnaHQ7XG5cbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgY29uc3QgcGFkTCA9IDI2O1xuICAgIGNvbnN0IHBhZFIgPSA4O1xuICAgIGNvbnN0IHBhZFQgPSAxMDtcbiAgICBjb25zdCBwYWRCID0gMTQ7XG4gICAgY29uc3QgcGxvdFcgPSB3IC0gcGFkTCAtIHBhZFI7XG4gICAgY29uc3QgcGxvdEggPSBoIC0gcGFkVCAtIHBhZEI7XG5cbiAgICAvLyBTdWJ0bGUgaG9yaXpvbnRhbCBncmlkIGxpbmVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4xNCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGZvciAoY29uc3QgeUZyYWMgb2YgWzAuMjUsIDAuNSwgMC43NV0pIHtcbiAgICAgIGNvbnN0IHkgPSBwYWRUICsgcGxvdEggKiB5RnJhYztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocGFkTCwgeSk7XG4gICAgICBjdHgubGluZVRvKHcgLSBwYWRSLCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBUYXJnZXQgbG9zcyBsaW5lIChlbWVyYWxkIGRhc2hlZClcbiAgICBjb25zdCB0YXJnZXRZID0gcGFkVCArIHBsb3RIICogKDEgLSBNYXRoLm1pbigxLCB0aGlzLnNpbS5sZXZlbC50YXJnZXRMb3NzKSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjUpJztcbiAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwYWRMLCB0YXJnZXRZKTtcbiAgICBjdHgubGluZVRvKHcgLSBwYWRSLCB0YXJnZXRZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIFktYXhpcyBtaW5pIGxhYmVsc1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjc1KSc7XG4gICAgY3R4LmZvbnQgPSAnYm9sZCA5cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxUZXh0KCcxLjAnLCAyLCBwYWRUICsgNik7XG4gICAgY3R4LmZpbGxUZXh0KCcwLjAnLCAyLCBwYWRUICsgcGxvdEggKyAzKTtcblxuICAgIGNvbnN0IGhpc3QgPSB0aGlzLnNpbS5oaXN0b3J5O1xuICAgIGlmIChoaXN0Lmxlbmd0aCA8IDIpIHJldHVybjtcblxuICAgIGNvbnN0IHRvWCA9IChpOiBudW1iZXIpID0+IHBhZEwgKyAoaSAvIE1hdGgubWF4KDEsIGhpc3QubGVuZ3RoIC0gMSkpICogcGxvdFc7XG4gICAgY29uc3QgdG9ZID0gKHZhbDogbnVtYmVyKSA9PiBwYWRUICsgcGxvdEggKiAoMSAtIE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHZhbCkpKTtcblxuICAgIC8vIFNoYWRlIG92ZXJmaXR0aW5nIGdhcCBpZiB2YWwgPiB0cmFpbiArIDAuMDZcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjQ0LCA2MywgOTQsIDAuMTYpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBoaXN0Lmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gdG9YKGkpO1xuICAgICAgY29uc3QgeSA9IHRvWShoaXN0W2ldLnZhbCk7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IGhpc3QubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGN0eC5saW5lVG8odG9YKGkpLCB0b1koaGlzdFtpXS50cmFpbikpO1xuICAgIH1cbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFRyYWluaW5nIGxvc3MgY3VydmUgKGN5YW4gc29saWQpXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyM2N2U4ZjknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGhpc3QubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHggPSB0b1goaSk7XG4gICAgICBjb25zdCB5ID0gdG9ZKGhpc3RbaV0udHJhaW4pO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFZhbGlkYXRpb24gbG9zcyBjdXJ2ZSAoYW1iZXIsIHR1cm5pbmcgY29yYWwgd2hlbiBvdmVyZml0dGluZylcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aGlzLnNpbS5jaGVja3BvaW50QWxlcnQgPyAnI2ZiNzE4NScgOiAnI2ZiYmYyNCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBoaXN0Lmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gdG9YKGkpO1xuICAgICAgY29uc3QgeSA9IHRvWShoaXN0W2ldLnZhbCk7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTWFyayBTd2VldCBTcG90IChtaW5pbXVtIHZhbGlkYXRpb24gbG9zcyBwb2ludClcbiAgICBsZXQgYmVzdElkeCA9IDA7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBoaXN0Lmxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoaGlzdFtpXS52YWwgPCBoaXN0W2Jlc3RJZHhdLnZhbCkgYmVzdElkeCA9IGk7XG4gICAgfVxuICAgIGNvbnN0IGJ4ID0gdG9YKGJlc3RJZHgpO1xuICAgIGNvbnN0IGJ5ID0gdG9ZKGhpc3RbYmVzdElkeF0udmFsKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzNGQzOTknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGJ4LCBieSwgMy41LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgfVxuXG4gIG9wZW5Db25jZXB0TW9kYWwoa2V5OiBDb25jZXB0S2V5LCBvbkNsb3NlPzogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSBDT05DRVBUU1trZXldO1xuICAgIGlmICghYykgcmV0dXJuO1xuXG4gICAgdGhpcy5tb2RhbENhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRhZ1wiPiR7Yy50YWd9PC9kaXY+XG4gICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7Yy50aXRsZX08L2gyPlxuICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtjLmJvZHl9PC9wPlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRpcFwiPjxzdHJvbmc+TGFiIFRpcDo8L3N0cm9uZz4gJHtjLnRpcH08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJtb2RhbC1vay1idG5cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgdHlwZT1cImJ1dHRvblwiPkdPVCBJVDwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLm9wZW5Nb2RhbCgpO1xuICAgIHRoaXMuZWwoJ21vZGFsLW9rLWJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vbkNsaWNrU291bmQoKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgb25DbG9zZT8uKCk7XG4gICAgfSk7XG4gIH1cblxuICBvcGVuUnVuU3VtbWFyeU1vZGFsKHN1bW1hcnk6IFJ1blN1bW1hcnkpOiB2b2lkIHtcbiAgICBjb25zdCBsdmwgPSBMRVZFTFMuZmluZCgobCkgPT4gbC5pZCA9PT0gc3VtbWFyeS5sZXZlbElkKSA/PyBMRVZFTFNbMF07XG4gICAgY29uc3QgbmV4dEx2bCA9IExFVkVMUy5maW5kKChsKSA9PiBsLmlkID09PSBzdW1tYXJ5LmxldmVsSWQgKyAxKTtcbiAgICBjb25zdCBzdGFyc1RleHQgPSAnXHUyNjA1Jy5yZXBlYXQoc3VtbWFyeS5zdGFycykgKyAnXHUyNjA2Jy5yZXBlYXQoMyAtIHN1bW1hcnkuc3RhcnMpO1xuICAgIGNvbnN0IHRhZ1RleHQgPSBzdW1tYXJ5LnBhc3NlZCA/ICdNT0RFTCBTQVZFRCcgOiAnVFJZIEFHQUlOJztcbiAgICBjb25zdCBoZWFkaW5nID0gc3VtbWFyeS5wYXNzZWQgPyBgJHtsdmwubmFtZX0gQ29tcGxldGUhYCA6ICdUcmFpbmluZyBOZWVkcyBUdW5pbmcnO1xuXG4gICAgdGhpcy5tb2RhbENhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRhZ1wiPiR7dGFnVGV4dH08L2Rpdj5cbiAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtoZWFkaW5nfTwvaDI+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtc3RhcnNcIj4ke3N0YXJzVGV4dH08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXRzXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LWJveFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJrXCI+VmFsaWRhdGlvbiBMb3NzPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInZcIj4ke3N1bW1hcnkuZmluYWxWYWxMb3NzLnRvRml4ZWQoMil9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1ib3hcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwia1wiPlJlYWwtV29ybGQgQWNjdXJhY3k8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidlwiPiR7c3VtbWFyeS5hY2N1cmFjeVBjdH0lPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke3N1bW1hcnkuZmVlZGJhY2t9PC9wPlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cInN1bW1hcnktcmV0cnlcIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiB0eXBlPVwiYnV0dG9uXCI+UmV0cnkgTGV2ZWw8L2J1dHRvbj5cbiAgICAgICAgJHtuZXh0THZsICYmIHN1bW1hcnkucGFzc2VkID8gYDxidXR0b24gaWQ9XCJzdW1tYXJ5LW5leHRcIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgdHlwZT1cImJ1dHRvblwiPk5leHQ6ICR7bmV4dEx2bC5zaG9ydE5hbWV9PC9idXR0b24+YCA6ICcnfVxuICAgICAgICAkeyFuZXh0THZsICYmIHN1bW1hcnkucGFzc2VkID8gYDxidXR0b24gaWQ9XCJzdW1tYXJ5LWhvbWVcIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgdHlwZT1cImJ1dHRvblwiPkFsbCBMZXZlbHM8L2J1dHRvbj5gIDogJyd9XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMub3Blbk1vZGFsKCk7XG5cbiAgICB0aGlzLmVsKCdzdW1tYXJ5LXJldHJ5JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uQ2xpY2tTb3VuZCgpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB0aGlzLmNiLm9uUmVzZXRSdW4oKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IG5leHRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1uZXh0Jyk7XG4gICAgaWYgKG5leHRCdG4gJiYgbmV4dEx2bCkge1xuICAgICAgbmV4dEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jYi5vbkNsaWNrU291bmQoKTtcbiAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgIHRoaXMuY2Iub25TdGFydEdhbWUobmV4dEx2bC5pZCk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBob21lQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktaG9tZScpO1xuICAgIGlmIChob21lQnRuKSB7XG4gICAgICBob21lQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNiLm9uQ2xpY2tTb3VuZCgpO1xuICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgICAgdGhpcy5vcGVuTGV2ZWxTZWxlY3RNb2RhbCgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgb3Blbkdsb3NzYXJ5TW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3QgaXRlbXNIdG1sID0gQ09OQ0VQVF9PUkRFUi5tYXAoKGtleSkgPT4ge1xuICAgICAgY29uc3QgYyA9IENPTkNFUFRTW2tleV07XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS10ZXJtXCI+JHtjLnRpdGxlfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1kZWZcIj4ke2MuYm9keX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgdGhpcy5tb2RhbENhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRhZ1wiPkstMTIgQUkgVk9DQUJVTEFSWTwvZGl2PlxuICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5PcHRpbWl6ZXIgRmllbGQgR3VpZGU8L2gyPlxuICAgICAgPGRpdj4ke2l0ZW1zSHRtbH08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCIgc3R5bGU9XCJtYXJnaW4tdG9wOiAxNHB4O1wiPlxuICAgICAgICA8YnV0dG9uIGlkPVwibW9kYWwtY2xvc2UtZ2xvc3NhcnlcIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgdHlwZT1cImJ1dHRvblwiPlJFU1VNRTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLm9wZW5Nb2RhbCgpO1xuICAgIHRoaXMuZWwoJ21vZGFsLWNsb3NlLWdsb3NzYXJ5JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uQ2xpY2tTb3VuZCgpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBvcGVuTGV2ZWxTZWxlY3RNb2RhbCgpOiB2b2lkIHtcbiAgICBjb25zdCBsaXN0SHRtbCA9IExFVkVMUy5tYXAoKGx2bCkgPT4ge1xuICAgICAgY29uc3QgcmVjID0gdGhpcy5zYXZlRGF0YS5yZWNvcmRzW2x2bC5pZF07XG4gICAgICBjb25zdCBzdGFycyA9IHJlYyA/ICdcdTI2MDUnLnJlcGVhdChyZWMuc3RhcnMpICsgJ1x1MjYwNicucmVwZWF0KDMgLSByZWMuc3RhcnMpIDogJ1x1MjYwNlx1MjYwNlx1MjYwNic7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiBkYXRhLWx2bC1pZD1cIiR7bHZsLmlkfVwiIHN0eWxlPVwid2lkdGg6MTAwJTsganVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47IG1hcmdpbi1ib3R0b206OHB4O1wiPlxuICAgICAgICAgIDxzcGFuPiR7bHZsLnNob3J0TmFtZX0gXHUyMDE0ICR7bHZsLm5hbWV9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIHN0eWxlPVwiY29sb3I6I2ZiYmYyNDtcIj4ke3N0YXJzfTwvc3Bhbj5cbiAgICAgICAgPC9idXR0b24+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgdGhpcy5tb2RhbENhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRhZ1wiPkxPU1MgTEFORFNDQVBFUzwvZGl2PlxuICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5TZWxlY3QgVHJhaW5pbmcgTWFwPC9oMj5cbiAgICAgIDxkaXY+JHtsaXN0SHRtbH08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCIgc3R5bGU9XCJtYXJnaW4tdG9wOiAxMHB4O1wiPlxuICAgICAgICA8YnV0dG9uIGlkPVwibW9kYWwtY2xvc2UtbGV2ZWxzXCIgY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgdHlwZT1cImJ1dHRvblwiPkNsb3NlPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMub3Blbk1vZGFsKCk7XG5cbiAgICB0aGlzLm1vZGFsQ2FyZC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtbHZsLWlkXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNiLm9uQ2xpY2tTb3VuZCgpO1xuICAgICAgICBjb25zdCBpZCA9IE51bWJlcihidG4uZGF0YXNldC5sdmxJZCk7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICB0aGlzLmNiLm9uU3RhcnRHYW1lKGlkKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbCgnbW9kYWwtY2xvc2UtbGV2ZWxzJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uQ2xpY2tTb3VuZCgpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Nb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jYi5vbk1vZGFsVG9nZ2xlKHRydWUpO1xuICB9XG5cbiAgY2xvc2VNb2RhbCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBpZiAodGhpcy5zaW0uc2NyZWVuICE9PSAndGl0bGUnKSB7XG4gICAgICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgICAgdGhpcy5jYi5vbk1vZGFsVG9nZ2xlKGZhbHNlKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBnZXRHbG9iYWxWYWxsZXksIHJlbmRlclRvcG9ncmFwaGljQ2FudmFzIH0gZnJvbSAnLi4vbGFuZHNjYXBlJztcbmltcG9ydCB7IE9wdGltaXplclNpbXVsYXRpb24gfSBmcm9tICcuLi9zaW11bGF0aW9uJztcblxuaW50ZXJmYWNlIFNwYXJrIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgTGFuZHNjYXBlU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHNpbSE6IE9wdGltaXplclNpbXVsYXRpb247XG4gIHByaXZhdGUgdG9wb0NhbnZhc1RleD86IFBoYXNlci5UZXh0dXJlcy5DYW52YXNUZXh0dXJlO1xuICBwcml2YXRlIHRvcG9JbWFnZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBiZWFjb25TcHJpdGU/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgb3JiU3ByaXRlPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHRyYWlsR2Z4PzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG92ZXJsYXlHZng/OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbG9jYWxMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSBmb2dTcHJpdGVzOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VbXSA9IFtdO1xuICBwcml2YXRlIHNwYXJrczogU3BhcmtbXSA9IFtdO1xuXG4gIHByaXZhdGUgbWFwQ2VudGVyWCA9IDY0MDtcbiAgcHJpdmF0ZSBtYXBDZW50ZXJZID0gMzYwO1xuICBwcml2YXRlIG1hcFNpemUgPSA1MjA7XG4gIHByaXZhdGUgbGFuZHNjYXBlRGlydHkgPSB0cnVlO1xuICBwcml2YXRlIHJlZ1JlZHJhd1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBwdWxzZVRpbWUgPSAwO1xuICBwcml2YXRlIG9yYkJvdW5jZVNjYWxlID0gMDtcblxuICBwcml2YXRlIGJvdW5kUmVzaXplPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnTGFuZHNjYXBlU2NlbmUnIH0pO1xuICB9XG5cbiAgc2V0U2ltdWxhdGlvbihzaW06IE9wdGltaXplclNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdvcHRpbWl6ZXJfb3JiJywgJ2Fzc2V0cy9zcHJpdGVzL29wdGltaXplcl9vcmIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnbG9iYWxfYmVhY29uJywgJ2Fzc2V0cy9zcHJpdGVzL2dsb2JhbF9iZWFjb24ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdmb2dfd2lzcCcsICdhc3NldHMvc3ByaXRlcy9mb2dfd2lzcC5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRCYWNrZ3JvdW5kQ29sb3IoJyMwNzBjMTgnKTtcblxuICAgIC8vIENyZWF0ZSBvciByZXVzZSA1MTJ4NTEyIHRvcG9ncmFwaGljIENhbnZhc1RleHR1cmVcbiAgICBjb25zdCB0ZXhLZXkgPSAndG9wb19tYXAnO1xuICAgIGlmICh0aGlzLnRleHR1cmVzLmV4aXN0cyh0ZXhLZXkpKSB7XG4gICAgICB0aGlzLnRvcG9DYW52YXNUZXggPSB0aGlzLnRleHR1cmVzLmdldCh0ZXhLZXkpIGFzIFBoYXNlci5UZXh0dXJlcy5DYW52YXNUZXh0dXJlO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRvcG9DYW52YXNUZXggPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcyh0ZXhLZXksIDUxMiwgNTEyKSA/PyB1bmRlZmluZWQ7XG4gICAgfVxuXG4gICAgdGhpcy50b3BvSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLm1hcENlbnRlclgsIHRoaXMubWFwQ2VudGVyWSwgdGV4S2V5KS5zZXREZXB0aCgxKTtcblxuICAgIC8vIFRyYWlsICYgdmVjdG9yIG92ZXJsYXkgZ3JhcGhpY3NcbiAgICB0aGlzLnRyYWlsR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLm92ZXJsYXlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuXG4gICAgLy8gR2xvYmFsIE1pbmltdW0gQmVhY29uIHNwcml0ZVxuICAgIHRoaXMuYmVhY29uU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSh0aGlzLm1hcENlbnRlclgsIHRoaXMubWFwQ2VudGVyWSwgJ2dsb2JhbF9iZWFjb24nKVxuICAgICAgLnNldERlcHRoKDMpXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAvLyBPcHRpbWl6ZXIgT3JiIHNwcml0ZVxuICAgIHRoaXMub3JiU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSh0aGlzLm1hcENlbnRlclgsIHRoaXMubWFwQ2VudGVyWSwgJ29wdGltaXplcl9vcmInKVxuICAgICAgLnNldERlcHRoKDYpXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAvLyBPdmVyZml0dGluZyBmb2cgY2xvdWQgc3ByaXRlcyBwb3NpdGlvbmVkIGFyb3VuZCB0aGUgcGxheWZpZWxkIHBlcmltZXRlclxuICAgIHRoaXMuZm9nU3ByaXRlcyA9IFtdO1xuICAgIGNvbnN0IGZvZ0NvdW50ID0gODtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGZvZ0NvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKHRoaXMubWFwQ2VudGVyWCwgdGhpcy5tYXBDZW50ZXJZLCAnZm9nX3dpc3AnKVxuICAgICAgICAuc2V0RGVwdGgoOClcbiAgICAgICAgLnNldEFscGhhKDApXG4gICAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuU0NSRUVOKTtcbiAgICAgIHRoaXMuZm9nU3ByaXRlcy5wdXNoKHNwKTtcbiAgICB9XG5cbiAgICAvLyBMaXN0ZW4gdG8gc2ltdWxhdGlvbiBldmVudHNcbiAgICBpZiAodGhpcy5zaW0pIHtcbiAgICAgIHRoaXMuc2ltLm9uKCdsYW5kc2NhcGVEaXJ0eScsIHRoaXMub25MYW5kc2NhcGVEaXJ0eSwgdGhpcyk7XG4gICAgICB0aGlzLnNpbS5vbignYm91bmNlJywgdGhpcy5vbkJvdW5jZSwgdGhpcyk7XG4gICAgfVxuXG4gICAgdGhpcy5ib3VuZFJlc2l6ZSA9ICgpID0+IHRoaXMubGF5b3V0U2NlbmUoKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmJvdW5kUmVzaXplKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYm91bmRSZXNpemUpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemUpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2ltKSB7XG4gICAgICAgIHRoaXMuc2ltLm9mZignbGFuZHNjYXBlRGlydHknLCB0aGlzLm9uTGFuZHNjYXBlRGlydHksIHRoaXMpO1xuICAgICAgICB0aGlzLnNpbS5vZmYoJ2JvdW5jZScsIHRoaXMub25Cb3VuY2UsIHRoaXMpO1xuICAgICAgfVxuICAgICAgdGhpcy5jbGVhckxvY2FsTGFiZWxzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmxheW91dFNjZW5lKCk7XG4gICAgdGhpcy5yZWJ1aWxkVG9wb2dyYXBoaWNUZXh0dXJlKCk7XG4gIH1cblxuICBwcml2YXRlIG9uTGFuZHNjYXBlRGlydHkoKTogdm9pZCB7XG4gICAgdGhpcy5sYW5kc2NhcGVEaXJ0eSA9IHRydWU7XG4gICAgdGhpcy5yZWdSZWRyYXdUaW1lciA9IDA7XG4gIH1cblxuICBwcml2YXRlIG9uQm91bmNlKG54OiBudW1iZXIsIG55OiBudW1iZXIsIGludGVuc2l0eTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcHQgPSB0aGlzLm5vcm1Ub1NjcmVlbihueCwgbnkpO1xuICAgIGNvbnN0IGNvdW50ID0gTWF0aC5taW4oMTgsIDggKyBNYXRoLmZsb29yKGludGVuc2l0eSAqIDYpKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDYwICsgTWF0aC5yYW5kb20oKSAqIDE4MCAqIE1hdGgubWluKDEuNSwgaW50ZW5zaXR5KTtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4OiBwdC54LFxuICAgICAgICB5OiBwdC55LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgIGxpZmU6IDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMC4yNSxcbiAgICAgICAgbWF4TGlmZTogMC41NSxcbiAgICAgICAgY29sb3I6IGkgJSAyID09PSAwID8gMHhmNDNmNWUgOiAweDY3ZThmOSxcbiAgICAgIH0pO1xuICAgIH1cbiAgICB0aGlzLm9yYkJvdW5jZVNjYWxlID0gTWF0aC5taW4oMC40NSwgMC4yICsgaW50ZW5zaXR5ICogMC4xNSk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTEwLCBNYXRoLm1pbigwLjAwOCwgMC4wMDIgKyBpbnRlbnNpdHkgKiAwLjAwMykpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gaCA+IHcgJiYgdyA8PSA1NjA7XG4gICAgY29uc3QgaXNTaG9ydExhbmRzY2FwZSA9IGggPD0gNDYwO1xuXG4gICAgaWYgKGlzUG9ydHJhaXQpIHtcbiAgICAgIC8vIFJlc2VydmUgYm90dG9tIHNwYWNlIGZvciBjaGFydCArIHNsaWRlcnMsIHRvcCBzcGFjZSBmb3IgSFVEIGJhclxuICAgICAgY29uc3QgdG9wUGFkID0gNzY7XG4gICAgICBjb25zdCBib3R0b21QYWQgPSAzMjU7XG4gICAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgyMTAsIGggLSB0b3BQYWQgLSBib3R0b21QYWQpO1xuICAgICAgY29uc3QgYXZhaWxXID0gdyAtIDI0O1xuICAgICAgdGhpcy5tYXBTaXplID0gTWF0aC5taW4oYXZhaWxXLCBhdmFpbEgpO1xuICAgICAgdGhpcy5tYXBDZW50ZXJYID0gdyAvIDI7XG4gICAgICB0aGlzLm1hcENlbnRlclkgPSB0b3BQYWQgKyBhdmFpbEggLyAyO1xuICAgIH0gZWxzZSBpZiAoaXNTaG9ydExhbmRzY2FwZSkge1xuICAgICAgLy8gTW9iaWxlIGxhbmRzY2FwZTogSFVEIHBhbmVscyBvbiBsZWZ0L3JpZ2h0IGJvdHRvbSBjb3JuZXJzLCBrZWVwIG1hcCBjZW50ZXJlZCBuaWNlbHlcbiAgICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDIwMCwgaCAtIDY2KTtcbiAgICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDIyMCwgdyAtIDQ1MCk7XG4gICAgICB0aGlzLm1hcFNpemUgPSBNYXRoLm1pbihhdmFpbEgsIE1hdGgubWF4KGF2YWlsVywgaCAqIDAuNzIpKTtcbiAgICAgIHRoaXMubWFwQ2VudGVyWCA9IHcgLyAyO1xuICAgICAgdGhpcy5tYXBDZW50ZXJZID0gaCAvIDIgKyAxMjtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRGVza3RvcCAvIEVkaXRvciBwYW5lOiBnZW5lcm91cyBjZW50ZXJlZCByYWRhciBtYXBcbiAgICAgIGNvbnN0IHRvcFBhZCA9IDc4O1xuICAgICAgY29uc3QgYm90dG9tUGFkID0gMjQ7XG4gICAgICBjb25zdCBzaWRlUGFkID0gdyA+PSAxMTIwID8gMzEwIDogdyA+PSA5MDAgPyAyNTUgOiAyMTA7XG4gICAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgyODAsIGggLSB0b3BQYWQgLSBib3R0b21QYWQpO1xuICAgICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjgwLCB3IC0gc2lkZVBhZCAqIDEuNDUpO1xuICAgICAgdGhpcy5tYXBTaXplID0gTWF0aC5taW4oYXZhaWxILCBhdmFpbFcsIDY0MCk7XG4gICAgICB0aGlzLm1hcENlbnRlclggPSB3IC8gMjtcbiAgICAgIHRoaXMubWFwQ2VudGVyWSA9IHRvcFBhZCArIChoIC0gdG9wUGFkIC0gYm90dG9tUGFkKSAvIDI7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudG9wb0ltYWdlKSB7XG4gICAgICB0aGlzLnRvcG9JbWFnZS5zZXRQb3NpdGlvbih0aGlzLm1hcENlbnRlclgsIHRoaXMubWFwQ2VudGVyWSk7XG4gICAgICB0aGlzLnRvcG9JbWFnZS5zZXREaXNwbGF5U2l6ZSh0aGlzLm1hcFNpemUsIHRoaXMubWFwU2l6ZSk7XG4gICAgfVxuXG4gICAgdGhpcy5yZWJ1aWxkTG9jYWxMYWJlbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJMb2NhbExhYmVscygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGxibCBvZiB0aGlzLmxvY2FsTGFiZWxzKSB7XG4gICAgICBsYmwuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmxvY2FsTGFiZWxzID0gW107XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRMb2NhbExhYmVscygpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyTG9jYWxMYWJlbHMoKTtcbiAgICBpZiAoIXRoaXMuc2ltKSByZXR1cm47XG5cbiAgICBmb3IgKGNvbnN0IHYgb2YgdGhpcy5zaW0ubGV2ZWwudmFsbGV5cykge1xuICAgICAgY29uc3QgcHQgPSB0aGlzLm5vcm1Ub1NjcmVlbih2LngsIHYueSk7XG4gICAgICBjb25zdCB0ZXh0ID0gdi5pc0dsb2JhbCA/ICdHTE9CQUwgTUlOJyA6ICh2LmxhYmVsPy50b1VwcGVyQ2FzZSgpID8/ICdMT0NBTCBNSU4nKTtcbiAgICAgIGNvbnN0IGNvbG9yID0gdi5pc0dsb2JhbCA/ICcjMzRkMzk5JyA6ICcjZmJiZjI0JztcbiAgICAgIGNvbnN0IGxibCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KHB0LngsIHB0LnkgKyAodi5pc0dsb2JhbCA/IDI4IDogMjIpLCB0ZXh0LCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiB0aGlzLm1hcFNpemUgPCAzNDAgPyAnMTBweCcgOiAnMTFweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3IsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSg3LCAxMiwgMjQsIDAuNzYpJyxcbiAgICAgICAgICBwYWRkaW5nOiB7IHg6IDUsIHk6IDIgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgIC5zZXREZXB0aCg1KTtcbiAgICAgIHRoaXMubG9jYWxMYWJlbHMucHVzaChsYmwpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVidWlsZFRvcG9ncmFwaGljVGV4dHVyZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudG9wb0NhbnZhc1RleCB8fCAhdGhpcy5zaW0pIHJldHVybjtcbiAgICBjb25zdCBjYW52YXMgPSB0aGlzLnRvcG9DYW52YXNUZXguZ2V0Q2FudmFzKCk7XG4gICAgcmVuZGVyVG9wb2dyYXBoaWNDYW52YXMoY2FudmFzLCB0aGlzLnNpbS5sZXZlbCwgdGhpcy5zaW0ucGFyYW1zLnJlZ3VsYXJpemF0aW9uKTtcbiAgICB0aGlzLnRvcG9DYW52YXNUZXgucmVmcmVzaCgpO1xuICAgIHRoaXMucmVidWlsZExvY2FsTGFiZWxzKCk7XG4gICAgdGhpcy5sYW5kc2NhcGVEaXJ0eSA9IGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSBub3JtVG9TY3JlZW4obng6IG51bWJlciwgbnk6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgaGFsZiA9IHRoaXMubWFwU2l6ZSAvIDI7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMubWFwQ2VudGVyWCArIG54ICogaGFsZixcbiAgICAgIHk6IHRoaXMubWFwQ2VudGVyWSArIG55ICogaGFsZixcbiAgICB9O1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5wdWxzZVRpbWUgKz0gZHQ7XG5cbiAgICBpZiAoIXRoaXMuc2ltKSByZXR1cm47XG4gICAgdGhpcy5zaW0uc3RlcChkdCk7XG5cbiAgICAvLyBEZWJvdW5jZWQgdGVycmFpbiByZS1iYWtlIHdoZW4gUmVndWxhcml6YXRpb24gc2xpZGVyIGRyYWdzXG4gICAgaWYgKHRoaXMubGFuZHNjYXBlRGlydHkpIHtcbiAgICAgIHRoaXMucmVnUmVkcmF3VGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5yZWdSZWRyYXdUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMucmVidWlsZFRvcG9ncmFwaGljVGV4dHVyZSgpO1xuICAgICAgICB0aGlzLnJlZ1JlZHJhd1RpbWVyID0gMC4wNjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlclBsYXlmaWVsZChkdCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBsYXlmaWVsZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdHJhaWxHZnggPSB0aGlzLnRyYWlsR2Z4O1xuICAgIGNvbnN0IG92ZXJsYXlHZnggPSB0aGlzLm92ZXJsYXlHZng7XG4gICAgaWYgKCF0cmFpbEdmeCB8fCAhb3ZlcmxheUdmeCkgcmV0dXJuO1xuXG4gICAgdHJhaWxHZnguY2xlYXIoKTtcbiAgICBvdmVybGF5R2Z4LmNsZWFyKCk7XG5cbiAgICBjb25zdCBzY2FsZUZhY3RvciA9IHRoaXMubWFwU2l6ZSAvIDUyMDtcblxuICAgIC8vIDEuIEdsb2JhbCBtaW5pbXVtIGJlYWNvbiAmIGxvY2FsIG1pbmltdW0gdHJhcCByaW5nc1xuICAgIGNvbnN0IGdsb2JhbFYgPSBnZXRHbG9iYWxWYWxsZXkodGhpcy5zaW0ubGV2ZWwpO1xuICAgIGNvbnN0IGdQdCA9IHRoaXMubm9ybVRvU2NyZWVuKGdsb2JhbFYueCwgZ2xvYmFsVi55KTtcbiAgICBpZiAodGhpcy5iZWFjb25TcHJpdGUpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIE1hdGguc2luKHRoaXMucHVsc2VUaW1lICogMy41KSAqIDAuMDg7XG4gICAgICB0aGlzLmJlYWNvblNwcml0ZS5zZXRQb3NpdGlvbihnUHQueCwgZ1B0LnkpO1xuICAgICAgdGhpcy5iZWFjb25TcHJpdGUuc2V0RGlzcGxheVNpemUoNDQgKiBzY2FsZUZhY3RvciAqIHB1bHNlLCA0NCAqIHNjYWxlRmFjdG9yICogcHVsc2UpO1xuICAgICAgdGhpcy5iZWFjb25TcHJpdGUuc2V0Um90YXRpb24odGhpcy5wdWxzZVRpbWUgKiAwLjU1KTtcbiAgICB9XG5cbiAgICAvLyBQdWxzaW5nIHRhcmdldCByaW5ncyBmb3IgZ2xvYmFsICYgbG9jYWwgbWluaW1hXG4gICAgZm9yIChjb25zdCB2IG9mIHRoaXMuc2ltLmxldmVsLnZhbGxleXMpIHtcbiAgICAgIGNvbnN0IHB0ID0gdGhpcy5ub3JtVG9TY3JlZW4odi54LCB2LnkpO1xuICAgICAgaWYgKHYuaXNHbG9iYWwpIHtcbiAgICAgICAgY29uc3QgcmluZ1IgPSAoMjQgKyAoKHRoaXMucHVsc2VUaW1lICogMjIpICUgMjgpKSAqIHNjYWxlRmFjdG9yO1xuICAgICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDAuNTUgLSAoKHRoaXMucHVsc2VUaW1lICogMjIpICUgMjgpIC8gNTApO1xuICAgICAgICBvdmVybGF5R2Z4LmxpbmVTdHlsZSgyLCAweDM0ZDM5OSwgYWxwaGEpO1xuICAgICAgICBvdmVybGF5R2Z4LnN0cm9rZUNpcmNsZShwdC54LCBwdC55LCByaW5nUik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBwdWxzZSA9IDAuNTUgKyAwLjM1ICogTWF0aC5zaW4odGhpcy5wdWxzZVRpbWUgKiAzLjApO1xuICAgICAgICBvdmVybGF5R2Z4LmxpbmVTdHlsZSgyLCAweGZiYmYyNCwgcHVsc2UpO1xuICAgICAgICBvdmVybGF5R2Z4LnN0cm9rZUNpcmNsZShwdC54LCBwdC55LCAxNiAqIHNjYWxlRmFjdG9yKTtcbiAgICAgICAgb3ZlcmxheUdmeC5saW5lU3R5bGUoMSwgMHhmYmJmMjQsIHB1bHNlICogMC41KTtcbiAgICAgICAgb3ZlcmxheUdmeC5zdHJva2VDaXJjbGUocHQueCwgcHQueSwgMjQgKiBzY2FsZUZhY3Rvcik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gUm9sbGluZyBuZW9uIG9wdGltaXphdGlvbiB0cmFpbFxuICAgIGNvbnN0IHRyYWlsID0gdGhpcy5zaW0udHJhaWw7XG4gICAgaWYgKHRyYWlsLmxlbmd0aCA+IDEpIHtcbiAgICAgIGZvciAobGV0IGkgPSAxOyBpIDwgdHJhaWwubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgcDAgPSB0aGlzLm5vcm1Ub1NjcmVlbih0cmFpbFtpIC0gMV0ueCwgdHJhaWxbaSAtIDFdLnkpO1xuICAgICAgICBjb25zdCBwMSA9IHRoaXMubm9ybVRvU2NyZWVuKHRyYWlsW2ldLngsIHRyYWlsW2ldLnkpO1xuICAgICAgICBjb25zdCBmcmFjID0gaSAvIHRyYWlsLmxlbmd0aDtcbiAgICAgICAgY29uc3QgaXNIb3QgPSB0cmFpbFtpXS5zcGVlZCA+IDEuMTUgfHwgdHJhaWxbaV0uYm91bmNlZDtcbiAgICAgICAgY29uc3QgY29sb3IgPSBpc0hvdCA/IDB4ZmI3MTg1IDogMHgzOGJkZjg7XG4gICAgICAgIC8vIE91dGVyIGdsb3dcbiAgICAgICAgdHJhaWxHZngubGluZVN0eWxlKCg1LjUgKiBmcmFjICsgMS41KSAqIHNjYWxlRmFjdG9yLCBjb2xvciwgZnJhYyAqIDAuMjUpO1xuICAgICAgICB0cmFpbEdmeC5saW5lQmV0d2VlbihwMC54LCBwMC55LCBwMS54LCBwMS55KTtcbiAgICAgICAgLy8gQ29yZSBuZW9uIHJpYmJvblxuICAgICAgICB0cmFpbEdmeC5saW5lU3R5bGUoKDIuNCAqIGZyYWMgKyAwLjgpICogc2NhbGVGYWN0b3IsIGlzSG90ID8gMHhmZGE0YWYgOiAweDY3ZThmOSwgZnJhYyAqIDAuOTIpO1xuICAgICAgICB0cmFpbEdmeC5saW5lQmV0d2VlbihwMC54LCBwMC55LCBwMS54LCBwMS55KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBEb3duaGlsbCBncmFkaWVudCBkaXJlY3Rpb24gYXJyb3cgYXJvdW5kIHRoZSBvcmJcbiAgICBjb25zdCBvcmJQdCA9IHRoaXMubm9ybVRvU2NyZWVuKHRoaXMuc2ltLngsIHRoaXMuc2ltLnkpO1xuICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3QgZ01hZyA9IE1hdGguaHlwb3QodGhpcy5zaW0uZ3gsIHRoaXMuc2ltLmd5KTtcbiAgICAgIGlmIChnTWFnID4gMC4wMykge1xuICAgICAgICBjb25zdCBkaXJYID0gLXRoaXMuc2ltLmd4IC8gZ01hZztcbiAgICAgICAgY29uc3QgZGlyWSA9IC10aGlzLnNpbS5neSAvIGdNYWc7XG4gICAgICAgIGNvbnN0IGFycm93TGVuID0gTWF0aC5taW4oNDIsIDE2ICsgZ01hZyAqIDI4KSAqIHNjYWxlRmFjdG9yO1xuICAgICAgICBjb25zdCBzdGFydFggPSBvcmJQdC54ICsgZGlyWCAqIDE4ICogc2NhbGVGYWN0b3I7XG4gICAgICAgIGNvbnN0IHN0YXJ0WSA9IG9yYlB0LnkgKyBkaXJZICogMTggKiBzY2FsZUZhY3RvcjtcbiAgICAgICAgY29uc3QgZW5kWCA9IG9yYlB0LnggKyBkaXJYICogKDE4ICogc2NhbGVGYWN0b3IgKyBhcnJvd0xlbik7XG4gICAgICAgIGNvbnN0IGVuZFkgPSBvcmJQdC55ICsgZGlyWSAqICgxOCAqIHNjYWxlRmFjdG9yICsgYXJyb3dMZW4pO1xuXG4gICAgICAgIG92ZXJsYXlHZngubGluZVN0eWxlKDIuNSwgMHgzNGQzOTksIDAuODUpO1xuICAgICAgICBvdmVybGF5R2Z4LmxpbmVCZXR3ZWVuKHN0YXJ0WCwgc3RhcnRZLCBlbmRYLCBlbmRZKTtcblxuICAgICAgICAvLyBBcnJvd2hlYWRcbiAgICAgICAgY29uc3QgaGVhZExlbiA9IDcgKiBzY2FsZUZhY3RvcjtcbiAgICAgICAgY29uc3QgYW5nID0gTWF0aC5hdGFuMihkaXJZLCBkaXJYKTtcbiAgICAgICAgb3ZlcmxheUdmeC5maWxsU3R5bGUoMHgzNGQzOTksIDAuOSk7XG4gICAgICAgIG92ZXJsYXlHZnguZmlsbFRyaWFuZ2xlKFxuICAgICAgICAgIGVuZFgsXG4gICAgICAgICAgZW5kWSxcbiAgICAgICAgICBlbmRYIC0gTWF0aC5jb3MoYW5nIC0gMC41KSAqIGhlYWRMZW4sXG4gICAgICAgICAgZW5kWSAtIE1hdGguc2luKGFuZyAtIDAuNSkgKiBoZWFkTGVuLFxuICAgICAgICAgIGVuZFggLSBNYXRoLmNvcyhhbmcgKyAwLjUpICogaGVhZExlbixcbiAgICAgICAgICBlbmRZIC0gTWF0aC5zaW4oYW5nICsgMC41KSAqIGhlYWRMZW5cbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA0LiBPcHRpbWl6ZXIgT3JiIHNwcml0ZVxuICAgIGlmICh0aGlzLm9yYlNwcml0ZSkge1xuICAgICAgdGhpcy5vcmJCb3VuY2VTY2FsZSA9IE1hdGgubWF4KDAsIHRoaXMub3JiQm91bmNlU2NhbGUgLSBkdCAqIDIuMik7XG4gICAgICBjb25zdCBiYXNlT3JiID0gMzQgKiBzY2FsZUZhY3RvciAqICgxICsgdGhpcy5vcmJCb3VuY2VTY2FsZSk7XG4gICAgICB0aGlzLm9yYlNwcml0ZS5zZXRQb3NpdGlvbihvcmJQdC54LCBvcmJQdC55KTtcbiAgICAgIHRoaXMub3JiU3ByaXRlLnNldERpc3BsYXlTaXplKGJhc2VPcmIsIGJhc2VPcmIpO1xuICAgICAgY29uc3Qgc3BlZWQgPSBNYXRoLmh5cG90KHRoaXMuc2ltLnZ4LCB0aGlzLnNpbS52eSk7XG4gICAgICB0aGlzLm9yYlNwcml0ZS5yb3RhdGlvbiArPSBkdCAqICgxLjIgKyBzcGVlZCAqIDQuNSk7XG5cbiAgICAgIC8vIFN1YnRsZSBnbG93IHJpbmcgdW5kZXIgb3JiXG4gICAgICBjb25zdCBvcmJHbG93Q29sb3IgPSB0aGlzLnNpbS5jaGVja3BvaW50QWxlcnQgPyAweGY0M2Y1ZSA6IDB4MzhiZGY4O1xuICAgICAgb3ZlcmxheUdmeC5saW5lU3R5bGUoMiwgb3JiR2xvd0NvbG9yLCAwLjYpO1xuICAgICAgb3ZlcmxheUdmeC5zdHJva2VDaXJjbGUob3JiUHQueCwgb3JiUHQueSwgKDE5ICsgTWF0aC5zaW4odGhpcy5wdWxzZVRpbWUgKiA2KSAqIDIpICogc2NhbGVGYWN0b3IpO1xuICAgIH1cblxuICAgIC8vIDUuIEJvdW5jZSBzcGFya3NcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNwYXJrc1tpXTtcbiAgICAgIHMubGlmZSAtPSBkdDtcbiAgICAgIGlmIChzLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcy54ICs9IHMudnggKiBkdDtcbiAgICAgIHMueSArPSBzLnZ5ICogZHQ7XG4gICAgICBzLnZ4ICo9IDAuOTQ7XG4gICAgICBzLnZ5ICo9IDAuOTQ7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIHMubGlmZSAvIHMubWF4TGlmZSk7XG4gICAgICBvdmVybGF5R2Z4LmZpbGxTdHlsZShzLmNvbG9yLCBhbHBoYSk7XG4gICAgICBvdmVybGF5R2Z4LmZpbGxDaXJjbGUocy54LCBzLnksIDMuMiAqIGFscGhhICogc2NhbGVGYWN0b3IpO1xuICAgIH1cblxuICAgIC8vIDYuIE92ZXJmaXR0aW5nIEZvZyB3aXNwcyByb2xsaW5nIGluIGFjcm9zcyB0aGUgbWFwIVxuICAgIGNvbnN0IGZvZ0FtdCA9IHRoaXMuc2ltLm92ZXJmaXRMZXZlbDtcbiAgICBjb25zdCBoYWxmID0gdGhpcy5tYXBTaXplIC8gMjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZm9nU3ByaXRlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLmZvZ1Nwcml0ZXNbaV07XG4gICAgICBpZiAoZm9nQW10IDw9IDAuMDIpIHtcbiAgICAgICAgc3Auc2V0QWxwaGEoMCk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgY29uc3QgYW5nbGUgPSAoaSAvIHRoaXMuZm9nU3ByaXRlcy5sZW5ndGgpICogTWF0aC5QSSAqIDIgKyB0aGlzLnB1bHNlVGltZSAqIChpICUgMiA9PT0gMCA/IDAuMTQgOiAtMC4xMSk7XG4gICAgICAvLyBGb2cgcm9sbHMgaW53YXJkIGZyb20gb3V0ZXIgcmltIHRvd2FyZCBjZW50ZXIgYXMgZm9nQW10IGluY3JlYXNlc1xuICAgICAgY29uc3QgZGlzdCA9IGhhbGYgKiAoMS4xOCAtIGZvZ0FtdCAqIDAuNzIpO1xuICAgICAgc3Auc2V0UG9zaXRpb24odGhpcy5tYXBDZW50ZXJYICsgTWF0aC5jb3MoYW5nbGUpICogZGlzdCwgdGhpcy5tYXBDZW50ZXJZICsgTWF0aC5zaW4oYW5nbGUpICogZGlzdCk7XG4gICAgICBjb25zdCBzaXplID0gdGhpcy5tYXBTaXplICogKDAuNjIgKyBmb2dBbXQgKiAwLjM4KTtcbiAgICAgIHNwLnNldERpc3BsYXlTaXplKHNpemUsIHNpemUpO1xuICAgICAgc3Auc2V0Um90YXRpb24oYW5nbGUgKiAwLjQpO1xuICAgICAgc3Auc2V0QWxwaGEoTWF0aC5taW4oMC43OCwgZm9nQW10ICogMC44MikpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IExldmVsQ29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5cbi8qKlxuICogRXZhbHVhdGVzIHJhdyBtYXRoZW1hdGljYWwgbG9zcyBMKHgsIHk7IHJlZykgZm9yIHgsIHkgaW4gWy0xLCAxXS5cbiAqIEhpZ2hlciByZWd1bGFyaXphdGlvbiBzbW9vdGhzIG91dCBub2lzeSByaWRnZXMgYW5kIGFkZHMgZ2VudGxlIEwyIGJvd2wgcHVsbC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlUmF3TG9zcyhcbiAgbGV2ZWw6IExldmVsQ29uZmlnLFxuICB4OiBudW1iZXIsXG4gIHk6IG51bWJlcixcbiAgcmVndWxhcml6YXRpb246IG51bWJlclxuKTogbnVtYmVyIHtcbiAgY29uc3QgcmVnID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgcmVndWxhcml6YXRpb24pKTtcbiAgLy8gQmFzZSBxdWFkcmF0aWMgYm93bFxuICBsZXQgaCA9IDAuNzIgKyBsZXZlbC5ib3dsQ3VydmF0dXJlICogKHggKiB4ICsgeSAqIHkpICogMC41NTtcblxuICAvLyBSZWd1bGFyaXphdGlvbiBhZGRzIGEgZ2VudGxlIEwyIHdlaWdodC1kZWNheSBib3dsIHB1bGwgY2VudGVyZWQgbmVhciB0aGUgZ2xvYmFsIHZhbGxleVxuICBoICs9IHJlZyAqIDAuMTQgKiAoeCAqIHggKyB5ICogeSk7XG5cbiAgLy8gU3VidHJhY3QgR2F1c3NpYW4gdmFsbGV5cyAoZ2xvYmFsICYgbG9jYWwgbWluaW1hKVxuICBmb3IgKGNvbnN0IHYgb2YgbGV2ZWwudmFsbGV5cykge1xuICAgIGNvbnN0IGR4ID0geCAtIHYueDtcbiAgICBjb25zdCBkeSA9IHkgLSB2Lnk7XG4gICAgY29uc3QgcjIgPSBkeCAqIGR4ICsgZHkgKiBkeTtcbiAgICAvLyBSZWd1bGFyaXphdGlvbiBzbGlnaHRseSBmbGF0dGVucyBzaGFsbG93IGxvY2FsIHRyYXBzIHdoaWxlIHByZXNlcnZpbmcgZ2xvYmFsIHZhbGxleVxuICAgIGNvbnN0IGRlcHRoU2NhbGUgPSB2LmlzR2xvYmFsID8gMS4wIC0gcmVnICogMC4wOCA6IDEuMCAtIHJlZyAqIDAuMzY7XG4gICAgY29uc3Qgc2lnbWEgPSB2LnNpZ21hICogKDEgKyByZWcgKiAwLjEwKTtcbiAgICBoIC09IHYuZGVwdGggKiBkZXB0aFNjYWxlICogTWF0aC5leHAoLXIyIC8gKDIgKiBzaWdtYSAqIHNpZ21hKSk7XG4gIH1cblxuICAvLyBSdWdnZWQgc2ludXNvaWRhbCByaWRnZXMgKGRhbXBlZCBzdHJvbmdseSBieSByZWd1bGFyaXphdGlvbilcbiAgaWYgKGxldmVsLnJpZGdlQW1wID4gMCkge1xuICAgIGNvbnN0IGRhbXAgPSAxLjAgLSByZWcgKiAwLjg1O1xuICAgIGNvbnN0IGYgPSBsZXZlbC5yaWRnZUZyZXE7XG4gICAgY29uc3Qgd2F2ZSA9XG4gICAgICBNYXRoLnNpbih4ICogZiArIDAuNikgKiBNYXRoLmNvcyh5ICogZiAtIDAuNCkgKiAwLjY1ICtcbiAgICAgIE1hdGguc2luKCh4ICsgeSkgKiBmICogMC43KSAqIDAuMzU7XG4gICAgaCArPSBsZXZlbC5yaWRnZUFtcCAqIGRhbXAgKiB3YXZlO1xuICB9XG5cbiAgcmV0dXJuIGg7XG59XG5cbi8qKlxuICogUmV0dXJucyBub3JtYWxpemVkIGxvc3MgaW4gWzAuMDQsIDEuMDBdIGZvciBjb25zaXN0ZW50IEhVRCAmIGNvbnRvdXIgc2NhbGluZy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlTG9zcyhcbiAgbGV2ZWw6IExldmVsQ29uZmlnLFxuICB4OiBudW1iZXIsXG4gIHk6IG51bWJlcixcbiAgcmVndWxhcml6YXRpb246IG51bWJlclxuKTogbnVtYmVyIHtcbiAgY29uc3QgcmF3ID0gZXZhbHVhdGVSYXdMb3NzKGxldmVsLCB4LCB5LCByZWd1bGFyaXphdGlvbik7XG4gIC8vIFNoaWZ0IGFuZCBjbGFtcCBjbGVhbmx5IHNvIHRoZSBkZWVwZXN0IGdsb2JhbCBtaW5pbXVtIHNpdHMgYXJvdW5kIDAuMDYuLjAuMDlcbiAgY29uc3Qgbm9ybSA9IChyYXcgKyAwLjE4KSAvIDEuMzU7XG4gIHJldHVybiBNYXRoLm1heCgwLjA0LCBNYXRoLm1pbigxLjAsIG5vcm0pKTtcbn1cblxuLyoqXG4gKiBDb21wdXRlcyBjZW50cmFsLWRpZmZlcmVuY2UgZ3JhZGllbnQgKGRML2R4LCBkTC9keSkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZUdyYWRpZW50KFxuICBsZXZlbDogTGV2ZWxDb25maWcsXG4gIHg6IG51bWJlcixcbiAgeTogbnVtYmVyLFxuICByZWd1bGFyaXphdGlvbjogbnVtYmVyXG4pOiB7IGd4OiBudW1iZXI7IGd5OiBudW1iZXIgfSB7XG4gIGNvbnN0IGVwcyA9IDAuMDA0O1xuICBjb25zdCBneCA9XG4gICAgKGV2YWx1YXRlTG9zcyhsZXZlbCwgeCArIGVwcywgeSwgcmVndWxhcml6YXRpb24pIC1cbiAgICAgIGV2YWx1YXRlTG9zcyhsZXZlbCwgeCAtIGVwcywgeSwgcmVndWxhcml6YXRpb24pKSAvXG4gICAgKDIgKiBlcHMpO1xuICBjb25zdCBneSA9XG4gICAgKGV2YWx1YXRlTG9zcyhsZXZlbCwgeCwgeSArIGVwcywgcmVndWxhcml6YXRpb24pIC1cbiAgICAgIGV2YWx1YXRlTG9zcyhsZXZlbCwgeCwgeSAtIGVwcywgcmVndWxhcml6YXRpb24pKSAvXG4gICAgKDIgKiBlcHMpO1xuICByZXR1cm4geyBneCwgZ3kgfTtcbn1cblxuLyoqXG4gKiBGaW5kcyB0aGUgZ2xvYmFsIG1pbmltdW0gdmFsbGV5IGRlZmluaXRpb24gZm9yIGEgbGV2ZWwuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBnZXRHbG9iYWxWYWxsZXkobGV2ZWw6IExldmVsQ29uZmlnKSB7XG4gIHJldHVybiBsZXZlbC52YWxsZXlzLmZpbmQoKHYpID0+IHYuaXNHbG9iYWwpID8/IGxldmVsLnZhbGxleXNbMF07XG59XG5cbi8vIEVsZXZhdGlvbiBiYW5kIHBhbGV0dGU6IGRlZXAgaW5kaWdvLWVtZXJhbGQgdmFsbGV5IC0+IGRhcmsgc2xhdGUgLT4gbWlkbmlnaHQgYmx1ZSAtPiBoaWdoIHJpZGdlIHZpb2xldC1zbGF0ZVxuY29uc3QgQkFORF9DT0xPUlM6IFtudW1iZXIsIG51bWJlciwgbnVtYmVyXVtdID0gW1xuICBbNiwgMzYsIDQ2XSwgICAvLyAwOiBkZWVwZXN0IHZhbGxleSAoZGVlcCB0ZWFsLXNsYXRlKVxuICBbOSwgMjgsIDUyXSwgICAvLyAxOiBsb3cgdmFsbGV5XG4gIFsxMiwgMjQsIDU0XSwgIC8vIDI6IGxvd2VyIHNsb3BlXG4gIFsxNywgMjksIDY0XSwgIC8vIDM6IG1pZC1sb3cgc2xvcGVcbiAgWzIzLCAzNSwgNzZdLCAgLy8gNDogbWlkIHNsb3BlXG4gIFszMCwgNDIsIDg5XSwgIC8vIDU6IG1pZC1oaWdoIHNsb3BlXG4gIFszOCwgNDksIDEwMl0sIC8vIDY6IHVwcGVyIHNsb3BlXG4gIFs0OCwgNTYsIDExNF0sIC8vIDc6IHJpZGdlXG4gIFs2MCwgNjQsIDEyNl0sIC8vIDg6IGhpZ2ggcGVha1xuXTtcblxuLyoqXG4gKiBCYWtlcyBhIHNsZWVrIDUxMng1MTIgdG9wb2dyYXBoaWMgY29udG91ciBtYXAgd2l0aCBkYXJrIHNsYXRlL2luZGlnbyBlbGV2YXRpb24gYmFuZHMsXG4gKiBnbG93aW5nIGN5YW4vZW1lcmFsZCBjb250b3VyIGlzb2xpbmVzLCBhbmQgY29vcmRpbmF0ZSByYWRhciBncmlkIG92ZXJsYXkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZW5kZXJUb3BvZ3JhcGhpY0NhbnZhcyhcbiAgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCxcbiAgbGV2ZWw6IExldmVsQ29uZmlnLFxuICByZWd1bGFyaXphdGlvbjogbnVtYmVyXG4pOiB2b2lkIHtcbiAgY29uc3QgdyA9IGNhbnZhcy53aWR0aDtcbiAgY29uc3QgaCA9IGNhbnZhcy5oZWlnaHQ7XG4gIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICBpZiAoIWN0eCkgcmV0dXJuO1xuXG4gIGNvbnN0IGltZyA9IGN0eC5jcmVhdGVJbWFnZURhdGEodywgaCk7XG4gIGNvbnN0IGRhdGEgPSBpbWcuZGF0YTtcblxuICAvLyBTYW1wbGUgZ3JpZCBhdCBmdWxsIHJlc29sdXRpb24gKDUxMng1MTIgPSAyNjJrIHB4LCB+OG1zIGluIEpTKVxuICBjb25zdCBmaWVsZCA9IG5ldyBGbG9hdDMyQXJyYXkodyAqIGgpO1xuICBjb25zdCBudW1MZXZlbHMgPSAxNDtcblxuICBmb3IgKGxldCBweSA9IDA7IHB5IDwgaDsgcHkrKykge1xuICAgIGNvbnN0IG55ID0gKHB5IC8gKGggLSAxKSkgKiAyIC0gMTtcbiAgICBjb25zdCByb3dPZmYgPSBweSAqIHc7XG4gICAgZm9yIChsZXQgcHggPSAwOyBweCA8IHc7IHB4KyspIHtcbiAgICAgIGNvbnN0IG54ID0gKHB4IC8gKHcgLSAxKSkgKiAyIC0gMTtcbiAgICAgIGZpZWxkW3Jvd09mZiArIHB4XSA9IGV2YWx1YXRlTG9zcyhsZXZlbCwgbngsIG55LCByZWd1bGFyaXphdGlvbik7XG4gICAgfVxuICB9XG5cbiAgZm9yIChsZXQgcHkgPSAwOyBweSA8IGg7IHB5KyspIHtcbiAgICBjb25zdCByb3dPZmYgPSBweSAqIHc7XG4gICAgZm9yIChsZXQgcHggPSAwOyBweCA8IHc7IHB4KyspIHtcbiAgICAgIGNvbnN0IHZhbCA9IGZpZWxkW3Jvd09mZiArIHB4XTtcbiAgICAgIGNvbnN0IHNjYWxlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDAuOTk5OSwgdmFsKSkgKiBudW1MZXZlbHM7XG4gICAgICBjb25zdCBiYW5kSWR4ID0gTWF0aC5mbG9vcihzY2FsZWQpO1xuXG4gICAgICAvLyBNYXAgYmFuZCB0byBwYWxldHRlIHNtb290aGx5XG4gICAgICBjb25zdCBwYWxQb3MgPSAoYmFuZElkeCAvIG51bUxldmVscykgKiAoQkFORF9DT0xPUlMubGVuZ3RoIC0gMSk7XG4gICAgICBjb25zdCBwMCA9IE1hdGguZmxvb3IocGFsUG9zKTtcbiAgICAgIGNvbnN0IHAxID0gTWF0aC5taW4oQkFORF9DT0xPUlMubGVuZ3RoIC0gMSwgcDAgKyAxKTtcbiAgICAgIGNvbnN0IHQgPSBwYWxQb3MgLSBwMDtcbiAgICAgIGxldCByID0gQkFORF9DT0xPUlNbcDBdWzBdICsgKEJBTkRfQ09MT1JTW3AxXVswXSAtIEJBTkRfQ09MT1JTW3AwXVswXSkgKiB0O1xuICAgICAgbGV0IGcgPSBCQU5EX0NPTE9SU1twMF1bMV0gKyAoQkFORF9DT0xPUlNbcDFdWzFdIC0gQkFORF9DT0xPUlNbcDBdWzFdKSAqIHQ7XG4gICAgICBsZXQgYiA9IEJBTkRfQ09MT1JTW3AwXVsyXSArIChCQU5EX0NPTE9SU1twMV1bMl0gLSBCQU5EX0NPTE9SU1twMF1bMl0pICogdDtcblxuICAgICAgLy8gQ2hlY2sgY29udG91ciBib3VuZGFyeSBhZ2FpbnN0IHJpZ2h0L2JvdHRvbSBuZWlnaGJvciBmb3IgY3Jpc3AgMXB4IGdsb3dpbmcgaXNvbGluZXNcbiAgICAgIGNvbnN0IHJpZ2h0QmFuZCA9IHB4IDwgdyAtIDEgPyBNYXRoLmZsb29yKE1hdGgubWluKDAuOTk5OSwgZmllbGRbcm93T2ZmICsgcHggKyAxXSkgKiBudW1MZXZlbHMpIDogYmFuZElkeDtcbiAgICAgIGNvbnN0IGRvd25CYW5kID0gcHkgPCBoIC0gMSA/IE1hdGguZmxvb3IoTWF0aC5taW4oMC45OTk5LCBmaWVsZFtyb3dPZmYgKyB3ICsgcHhdKSAqIG51bUxldmVscykgOiBiYW5kSWR4O1xuICAgICAgY29uc3QgaXNDb250b3VyID0gcmlnaHRCYW5kICE9PSBiYW5kSWR4IHx8IGRvd25CYW5kICE9PSBiYW5kSWR4O1xuXG4gICAgICAvLyBTdWJ0bGUgZGlyZWN0aW9uYWwgaGlsbHNoYWRlIGZyb20gbmVpZ2hib3JzXG4gICAgICBpZiAocHggPiAwICYmIHB5ID4gMCkge1xuICAgICAgICBjb25zdCBkeCA9IHZhbCAtIGZpZWxkW3Jvd09mZiArIHB4IC0gMV07XG4gICAgICAgIGNvbnN0IGR5ID0gdmFsIC0gZmllbGRbcm93T2ZmIC0gdyArIHB4XTtcbiAgICAgICAgY29uc3Qgc2hhZGUgPSAoZHggKyBkeSkgKiAzMjA7XG4gICAgICAgIHIgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigyNTUsIHIgKyBzaGFkZSkpO1xuICAgICAgICBnID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMjU1LCBnICsgc2hhZGUgKiAxLjEpKTtcbiAgICAgICAgYiA9IE1hdGgubWF4KDAsIE1hdGgubWluKDI1NSwgYiArIHNoYWRlICogMS4yNSkpO1xuICAgICAgfVxuXG4gICAgICBpZiAoaXNDb250b3VyKSB7XG4gICAgICAgIC8vIE1ham9yIGNvbnRvdXIgbGluZXMgZXZlcnkgMiBiYW5kcyBnbG93IGJyaWdodGVyOyBkZWVwIHZhbGxleSBjb250b3VycyB0aW50IGVtZXJhbGQtY3lhblxuICAgICAgICBjb25zdCBpc01ham9yID0gYmFuZElkeCAlIDIgPT09IDA7XG4gICAgICAgIGNvbnN0IGlzRGVlcCA9IHZhbCA8IDAuMjg7XG4gICAgICAgIGlmIChpc0RlZXApIHtcbiAgICAgICAgICByID0gaXNNYWpvciA/IDUyIDogMjg7XG4gICAgICAgICAgZyA9IGlzTWFqb3IgPyAyMjUgOiAxNTU7XG4gICAgICAgICAgYiA9IGlzTWFqb3IgPyAxODUgOiAxNDU7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgciA9IGlzTWFqb3IgPyA1OCA6IDM4O1xuICAgICAgICAgIGcgPSBpc01ham9yID8gMTgyIDogMTIyO1xuICAgICAgICAgIGIgPSBpc01ham9yID8gMjQ1IDogMTk2O1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGlkeCA9IChyb3dPZmYgKyBweCkgKiA0O1xuICAgICAgZGF0YVtpZHhdID0gcjtcbiAgICAgIGRhdGFbaWR4ICsgMV0gPSBnO1xuICAgICAgZGF0YVtpZHggKyAyXSA9IGI7XG4gICAgICBkYXRhW2lkeCArIDNdID0gMjU1O1xuICAgIH1cbiAgfVxuXG4gIGN0eC5wdXRJbWFnZURhdGEoaW1nLCAwLCAwKTtcblxuICAvLyBPdmVybGF5IHN1YnRsZSBDb29yZGluYXRlIFJhZGFyIFBsb3R0ZXIgZ3JpZCAmIHJhbmdlIHJpbmdzXG4gIGN0eC5zYXZlKCk7XG4gIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEwMywgMjMyLCAyNDksIDAuMTApJztcbiAgY3R4LmxpbmVXaWR0aCA9IDE7XG5cbiAgLy8gR3JpZCBsaW5lcyAoOHg4KVxuICBjb25zdCBzdGVwID0gdyAvIDg7XG4gIGZvciAobGV0IGkgPSAxOyBpIDwgODsgaSsrKSB7XG4gICAgY29uc3QgcG9zID0gTWF0aC5yb3VuZChpICogc3RlcCkgKyAwLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocG9zLCAwKTtcbiAgICBjdHgubGluZVRvKHBvcywgaCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgcG9zKTtcbiAgICBjdHgubGluZVRvKHcsIHBvcyk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgLy8gQ2VudGVyIGNyb3NzaGFpclxuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxMDMsIDIzMiwgMjQ5LCAwLjIyKSc7XG4gIGN0eC5zZXRMaW5lRGFzaChbNSwgNV0pO1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5tb3ZlVG8odyAvIDIsIDApO1xuICBjdHgubGluZVRvKHcgLyAyLCBoKTtcbiAgY3R4Lm1vdmVUbygwLCBoIC8gMik7XG4gIGN0eC5saW5lVG8odywgaCAvIDIpO1xuICBjdHguc3Ryb2tlKCk7XG4gIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgLy8gQ29uY2VudHJpYyByYWRhciByaW5nc1xuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxMDMsIDIzMiwgMjQ5LCAwLjEyKSc7XG4gIGZvciAoY29uc3QgZnJhYyBvZiBbMC4yMiwgMC40MiwgMC42NSwgMC44OF0pIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh3IC8gMiwgaCAvIDIsICh3IC8gMikgKiBmcmFjLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgLy8gQXhpcyBsYWJlbHMgKFdlaWdodCB3MSwgV2VpZ2h0IHcyKVxuICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC42OCknO1xuICBjdHguZm9udCA9ICdib2xkIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gIGN0eC5maWxsVGV4dCgnV0VJR0hUIFcxIFx1MjE5MicsIHcgLSA5MiwgaCAvIDIgLSA2KTtcbiAgY3R4LmZpbGxUZXh0KCdcdTIxOTEgV0VJR0hUIFcyJywgdyAvIDIgKyA2LCAxNik7XG5cbiAgLy8gT3V0ZXIgc2xlZWsgYm9yZGVyIGZyYW1lXG4gIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC40NSknO1xuICBjdHgubGluZVdpZHRoID0gMztcbiAgY3R4LnN0cm9rZVJlY3QoMS41LCAxLjUsIHcgLSAzLCBoIC0gMyk7XG4gIGN0eC5yZXN0b3JlKCk7XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IGV2YWx1YXRlR3JhZGllbnQsIGV2YWx1YXRlTG9zcywgZ2V0R2xvYmFsVmFsbGV5IH0gZnJvbSAnLi9sYW5kc2NhcGUnO1xuaW1wb3J0IHsgTEVWRUxTIH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHtcbiAgQ29uY2VwdEtleSxcbiAgR2FtZVNjcmVlbixcbiAgTGV2ZWxDb25maWcsXG4gIExvc3NTYW1wbGUsXG4gIE9wdGltaXplclBhcmFtcyxcbiAgUnVuU3VtbWFyeSxcbiAgVHV0b3JpYWxTdGFnZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVHJhaWxQb2ludCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBib3VuY2VkOiBib29sZWFuO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNpbUV2ZW50cyB7XG4gIGJvdW5jZTogKHg6IG51bWJlciwgeTogbnVtYmVyLCBpbnRlbnNpdHk6IG51bWJlcikgPT4gdm9pZDtcbiAgcm9sbDogKHNwZWVkOiBudW1iZXIpID0+IHZvaWQ7XG4gIG92ZXJmaXRTdGFydDogKCkgPT4gdm9pZDtcbiAgY2hlY2twb2ludEFsZXJ0OiAoYWN0aXZlOiBib29sZWFuKSA9PiB2b2lkO1xuICBjb25jZXB0VHJpZ2dlcjogKGtleTogQ29uY2VwdEtleSwgZGV0YWlsPzogc3RyaW5nKSA9PiB2b2lkO1xuICB0dXRvcmlhbFN0YWdlQ2hhbmdlOiAoc3RhZ2U6IFR1dG9yaWFsU3RhZ2UpID0+IHZvaWQ7XG4gIHJ1bkNvbXBsZXRlOiAoc3VtbWFyeTogUnVuU3VtbWFyeSkgPT4gdm9pZDtcbiAgbGFuZHNjYXBlRGlydHk6ICgpID0+IHZvaWQ7XG4gIHN0YXRlVXBkYXRlOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgT3B0aW1pemVyU2ltdWxhdGlvbiBleHRlbmRzIEV2ZW50RW1pdHRlcjxTaW1FdmVudHM+IHtcbiAgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgbGV2ZWw6IExldmVsQ29uZmlnID0gTEVWRUxTWzBdO1xuICBwYXJhbXM6IE9wdGltaXplclBhcmFtcyA9IHsgLi4uTEVWRUxTWzBdLmRlZmF1bHRQYXJhbXMgfTtcblxuICAvLyBOb3JtYWxpemVkIGNvb3JkaW5hdGVzIFstMSwgMV1cbiAgeCA9IDA7XG4gIHkgPSAwO1xuICB2eCA9IDA7XG4gIHZ5ID0gMDtcbiAgZ3ggPSAwO1xuICBneSA9IDA7XG5cbiAgZXBvY2ggPSAwO1xuICBlbGFwc2VkID0gMDtcbiAgdHJhaW5Mb3NzID0gMC44NTtcbiAgdmFsTG9zcyA9IDAuODg7XG4gIGJlc3RWYWxMb3NzID0gMC44ODtcbiAgYmVzdFZhbEVwb2NoID0gMDtcblxuICAvKiogMCA9IGNsZWFyLCAwLjI1KyA9IGZvZyByb2xsaW5nIGluICsgYWxlcnQsIDEuMCA9IHNldmVyZSBvdmVyZml0ICovXG4gIG92ZXJmaXRMZXZlbCA9IDA7XG4gIG92ZXJmaXRFeHBvc3VyZSA9IDA7XG4gIGNoZWNrcG9pbnRBbGVydCA9IGZhbHNlO1xuICBwYXVzZWQgPSBmYWxzZTtcbiAgbW9kYWxPcGVuID0gZmFsc2U7XG4gIHNjb3JlID0gMDtcblxuICB0cmFpbDogVHJhaWxQb2ludFtdID0gW107XG4gIGhpc3Rvcnk6IExvc3NTYW1wbGVbXSA9IFtdO1xuXG4gIHR1dG9yaWFsU3RhZ2U6IFR1dG9yaWFsU3RhZ2UgPSAnbm9uZSc7XG4gIHByaXZhdGUgdHV0b3JpYWxUaW1lciA9IDA7XG4gIHByaXZhdGUgYm91bmNlQ291bnQgPSAwO1xuICBwcml2YXRlIGxvY2FsVHJhcFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBsb2NhbFRyYXBOb3RpZmllZCA9IGZhbHNlO1xuICBwcml2YXRlIHNhbXBsZUFjY3VtID0gMDtcbiAgcHJpdmF0ZSBhbGVydENvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSByb2xsU291bmRBY2N1bSA9IDA7XG5cbiAgLy8gVGl0bGUgYmFja2dyb3VuZCBhdXRvLW9yYml0IHRpbWVyXG4gIHByaXZhdGUgdGl0bGVBbmdsZSA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLnNldHVwVGl0bGVEZW1vKCk7XG4gIH1cblxuICBzZXR1cFRpdGxlRGVtbygpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5sZXZlbCA9IExFVkVMU1sxXTtcbiAgICB0aGlzLnBhcmFtcyA9IHsgbGVhcm5pbmdSYXRlOiAwLjI4LCBtb21lbnR1bTogMC41NSwgcmVndWxhcml6YXRpb246IDAuMjAgfTtcbiAgICB0aGlzLnggPSAtMC42MjtcbiAgICB0aGlzLnkgPSAtMC40NTtcbiAgICB0aGlzLnZ4ID0gMC4zNTtcbiAgICB0aGlzLnZ5ID0gLTAuMTU7XG4gICAgdGhpcy5vdmVyZml0TGV2ZWwgPSAwO1xuICAgIHRoaXMuY2hlY2twb2ludEFsZXJ0ID0gZmFsc2U7XG4gICAgdGhpcy50cmFpbCA9IFt7IHg6IHRoaXMueCwgeTogdGhpcy55LCBzcGVlZDogMC4zLCBib3VuY2VkOiBmYWxzZSB9XTtcbiAgICB0aGlzLmhpc3RvcnkgPSBbXTtcbiAgICB0aGlzLnR1dG9yaWFsU3RhZ2UgPSAnbm9uZSc7XG4gICAgdGhpcy5lbWl0KCdsYW5kc2NhcGVEaXJ0eScpO1xuICB9XG5cbiAgc3RhcnRMZXZlbChsZXZlbElkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBmb3VuZCA9IExFVkVMUy5maW5kKChsKSA9PiBsLmlkID09PSBsZXZlbElkKSA/PyBMRVZFTFNbMF07XG4gICAgdGhpcy5sZXZlbCA9IGZvdW5kO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucGFyYW1zID0geyAuLi5mb3VuZC5kZWZhdWx0UGFyYW1zIH07XG4gICAgdGhpcy54ID0gZm91bmQuc3RhcnRQb3MueDtcbiAgICB0aGlzLnkgPSBmb3VuZC5zdGFydFBvcy55O1xuICAgIHRoaXMudnggPSAwO1xuICAgIHRoaXMudnkgPSAwO1xuICAgIHRoaXMuZXBvY2ggPSAwO1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy5vdmVyZml0TGV2ZWwgPSAwO1xuICAgIHRoaXMub3ZlcmZpdEV4cG9zdXJlID0gMDtcbiAgICB0aGlzLmNoZWNrcG9pbnRBbGVydCA9IGZhbHNlO1xuICAgIHRoaXMuYm91bmNlQ291bnQgPSAwO1xuICAgIHRoaXMubG9jYWxUcmFwVGltZXIgPSAwO1xuICAgIHRoaXMubG9jYWxUcmFwTm90aWZpZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNhbXBsZUFjY3VtID0gMDtcbiAgICB0aGlzLmFsZXJ0Q29vbGRvd24gPSAwO1xuICAgIHRoaXMucm9sbFNvdW5kQWNjdW0gPSAwO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG5cbiAgICBjb25zdCBpbml0aWFsTG9zcyA9IGV2YWx1YXRlTG9zcyh0aGlzLmxldmVsLCB0aGlzLngsIHRoaXMueSwgdGhpcy5wYXJhbXMucmVndWxhcml6YXRpb24pO1xuICAgIHRoaXMudHJhaW5Mb3NzID0gaW5pdGlhbExvc3M7XG4gICAgdGhpcy52YWxMb3NzID0gTWF0aC5taW4oMS4wLCBpbml0aWFsTG9zcyArIDAuMDMpO1xuICAgIHRoaXMuYmVzdFZhbExvc3MgPSB0aGlzLnZhbExvc3M7XG4gICAgdGhpcy5iZXN0VmFsRXBvY2ggPSAwO1xuXG4gICAgdGhpcy50cmFpbCA9IFt7IHg6IHRoaXMueCwgeTogdGhpcy55LCBzcGVlZDogMCwgYm91bmNlZDogZmFsc2UgfV07XG4gICAgdGhpcy5oaXN0b3J5ID0gW3sgZXBvY2g6IDAsIHRyYWluOiB0aGlzLnRyYWluTG9zcywgdmFsOiB0aGlzLnZhbExvc3MgfV07XG5cbiAgICBpZiAoZm91bmQuaXNUdXRvcmlhbCkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0YWdlID0gJ2JvdW5jZV93YXRjaCc7XG4gICAgICB0aGlzLnR1dG9yaWFsVGltZXIgPSAwO1xuICAgICAgdGhpcy5lbWl0KCd0dXRvcmlhbFN0YWdlQ2hhbmdlJywgdGhpcy50dXRvcmlhbFN0YWdlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbFN0YWdlID0gJ25vbmUnO1xuICAgICAgdGhpcy5lbWl0KCd0dXRvcmlhbFN0YWdlQ2hhbmdlJywgJ25vbmUnKTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ2xhbmRzY2FwZURpcnR5Jyk7XG4gICAgdGhpcy5lbWl0KCdjaGVja3BvaW50QWxlcnQnLCBmYWxzZSk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZVVwZGF0ZScpO1xuICB9XG5cbiAgc2V0UGFyYW1zKHBhcnRpYWw6IFBhcnRpYWw8T3B0aW1pemVyUGFyYW1zPik6IHZvaWQge1xuICAgIGxldCByZWdDaGFuZ2VkID0gZmFsc2U7XG4gICAgaWYgKHBhcnRpYWwubGVhcm5pbmdSYXRlICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIHRoaXMucGFyYW1zLmxlYXJuaW5nUmF0ZSA9IE1hdGgubWF4KDAuMDIsIE1hdGgubWluKDEuMCwgcGFydGlhbC5sZWFybmluZ1JhdGUpKTtcbiAgICB9XG4gICAgaWYgKHBhcnRpYWwubW9tZW50dW0gIT09IHVuZGVmaW5lZCkge1xuICAgICAgdGhpcy5wYXJhbXMubW9tZW50dW0gPSBNYXRoLm1heCgwLjAsIE1hdGgubWluKDAuOTUsIHBhcnRpYWwubW9tZW50dW0pKTtcbiAgICB9XG4gICAgaWYgKHBhcnRpYWwucmVndWxhcml6YXRpb24gIT09IHVuZGVmaW5lZCkge1xuICAgICAgY29uc3QgbmV4dFJlZyA9IE1hdGgubWF4KDAuMCwgTWF0aC5taW4oMS4wLCBwYXJ0aWFsLnJlZ3VsYXJpemF0aW9uKSk7XG4gICAgICBpZiAoTWF0aC5hYnMobmV4dFJlZyAtIHRoaXMucGFyYW1zLnJlZ3VsYXJpemF0aW9uKSA+IDAuMDA1KSB7XG4gICAgICAgIHRoaXMucGFyYW1zLnJlZ3VsYXJpemF0aW9uID0gbmV4dFJlZztcbiAgICAgICAgcmVnQ2hhbmdlZCA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHJlZ0NoYW5nZWQpIHtcbiAgICAgIHRoaXMuZW1pdCgnbGFuZHNjYXBlRGlydHknKTtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpbnRlcmFjdGl2ZSB0dXRvcmlhbCB0cmFuc2l0aW9ucyB3aGVuIHBsYXllciBhZGp1c3RzIHNsaWRlcnNcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLmxldmVsLmlzVHV0b3JpYWwpIHtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RhZ2UgPT09ICdib3VuY2VfZml4JyAmJiB0aGlzLnBhcmFtcy5sZWFybmluZ1JhdGUgPD0gMC40MCkge1xuICAgICAgICAvLyBQbGF5ZXIgdGFtZWQgbGVhcm5pbmcgcmF0ZSEgQWR2YW5jZSB0byBNb21lbnR1bSBvdmVyc2hvb3QgZGVtb25zdHJhdGlvblxuICAgICAgICB0aGlzLnR1dG9yaWFsU3RhZ2UgPSAnbW9tZW50dW1fd2F0Y2gnO1xuICAgICAgICB0aGlzLnR1dG9yaWFsVGltZXIgPSAwO1xuICAgICAgICB0aGlzLnBhcmFtcy5tb21lbnR1bSA9IDAuOTI7XG4gICAgICAgIHRoaXMucGFyYW1zLmxlYXJuaW5nUmF0ZSA9IDAuMzA7XG4gICAgICAgIC8vIFBsYWNlIG9yYiBvbiBzbG9wZSB3aXRoIHNwZWVkIHNvIHBsYXllciBjbGVhcmx5IHNlZXMgbW9tZW50dW0gb3ZlcnNob290IHBhc3QgdGhlIHZhbGxleVxuICAgICAgICB0aGlzLnggPSAtMC41ODtcbiAgICAgICAgdGhpcy55ID0gLTAuMzY7XG4gICAgICAgIHRoaXMudnggPSAwLjU1O1xuICAgICAgICB0aGlzLnZ5ID0gMC40MjtcbiAgICAgICAgdGhpcy50cmFpbCA9IFt7IHg6IHRoaXMueCwgeTogdGhpcy55LCBzcGVlZDogMC42NSwgYm91bmNlZDogZmFsc2UgfV07XG4gICAgICAgIHRoaXMuZW1pdCgndHV0b3JpYWxTdGFnZUNoYW5nZScsIHRoaXMudHV0b3JpYWxTdGFnZSk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGFnZSA9PT0gJ21vbWVudHVtX2ZpeCcgJiYgdGhpcy5wYXJhbXMubW9tZW50dW0gPD0gMC42NSkge1xuICAgICAgICAvLyBQbGF5ZXIgdGFtZWQgbW9tZW50dW0hIEFkdmFuY2UgdG8gT3ZlcmZpdHRpbmcgRm9nICsgQ2hlY2twb2ludCBBbGVydCBkZW1vbnN0cmF0aW9uXG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGFnZSA9ICdvdmVyZml0X3dhdGNoJztcbiAgICAgICAgdGhpcy50dXRvcmlhbFRpbWVyID0gMDtcbiAgICAgICAgdGhpcy5lbWl0KCd0dXRvcmlhbFN0YWdlQ2hhbmdlJywgdGhpcy50dXRvcmlhbFN0YWdlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmVtaXQoJ3N0YXRlVXBkYXRlJyk7XG4gIH1cblxuICBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCBkdCkpO1xuICAgIGlmIChjbGFtcGVkRHQgPD0gMCkgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnN0ZXBUaXRsZURlbW8oY2xhbXBlZER0KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCB8fCB0aGlzLm1vZGFsT3BlbikgcmV0dXJuO1xuXG4gICAgdGhpcy5lbGFwc2VkICs9IGNsYW1wZWREdDtcbiAgICBjb25zdCBzdWJTdGVwcyA9IDM7XG4gICAgY29uc3Qgc3ViRHQgPSBjbGFtcGVkRHQgLyBzdWJTdGVwcztcblxuICAgIGxldCBib3VuY2VkVGhpc0ZyYW1lID0gZmFsc2U7XG4gICAgbGV0IG1heEJvdW5jZUludGVuc2l0eSA9IDA7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN1YlN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHsgZ3gsIGd5IH0gPSBldmFsdWF0ZUdyYWRpZW50KHRoaXMubGV2ZWwsIHRoaXMueCwgdGhpcy55LCB0aGlzLnBhcmFtcy5yZWd1bGFyaXphdGlvbik7XG4gICAgICB0aGlzLmd4ID0gZ3g7XG4gICAgICB0aGlzLmd5ID0gZ3k7XG5cbiAgICAgIGNvbnN0IGxyID0gdGhpcy5wYXJhbXMubGVhcm5pbmdSYXRlO1xuICAgICAgY29uc3QgbW9tID0gdGhpcy5wYXJhbXMubW9tZW50dW07XG5cbiAgICAgIC8vIEhpZ2ggbGVhcm5pbmcgcmF0ZSBjcmVhdGVzIHVuc3RhYmxlIG92ZXJzaG9vdC9ib3VuY2UgbGVhcHMgYWNyb3NzIHZhbGxleXMgYW5kIHdhbGxzXG4gICAgICBjb25zdCBpc1dpbGRMciA9IGxyID4gMC41NTtcbiAgICAgIGNvbnN0IHVuc3RhYmxlQm9vc3QgPSBpc1dpbGRMciA/IDEuMCArIChsciAtIDAuNTUpICogNi41IDogMS4wO1xuICAgICAgY29uc3QgYWNjZWxYID0gLWd4ICogbHIgKiAzLjYgKiB1bnN0YWJsZUJvb3N0O1xuICAgICAgY29uc3QgYWNjZWxZID0gLWd5ICogbHIgKiAzLjYgKiB1bnN0YWJsZUJvb3N0O1xuXG4gICAgICAvLyBWZWxvY2l0eSBkZWNheSBnb3Zlcm5lZCBieSBtb21lbnR1bTsgd2lsZCBMUiBwcmVzZXJ2ZXMgaGlnaCBraW5ldGljIGVuZXJneSBzbyBpdCBib3VuY2VzIHdpbGRseSBvZmYgd2FsbHNcbiAgICAgIGNvbnN0IGVmZmVjdGl2ZUNhcnJ5ID0gaXNXaWxkTHIgPyBNYXRoLm1heCgwLjg0LCAwLjE4ICsgbW9tICogMC44MCkgOiAwLjE4ICsgbW9tICogMC44MDtcbiAgICAgIGNvbnN0IGRhbXBpbmcgPSBNYXRoLnBvdyhlZmZlY3RpdmVDYXJyeSwgc3ViRHQgKiAzLjApO1xuICAgICAgdGhpcy52eCA9IHRoaXMudnggKiBkYW1waW5nICsgYWNjZWxYICogc3ViRHQgKiAzLjI7XG4gICAgICB0aGlzLnZ5ID0gdGhpcy52eSAqIGRhbXBpbmcgKyBhY2NlbFkgKiBzdWJEdCAqIDMuMjtcblxuICAgICAgLy8gRGlzY3JldGUtc3RlcCBvdmVyc2hvb3Qga2ljayB3aGVuIGxlYXJuaW5nIHJhdGUgaXMgdG9vIGhpZ2hcbiAgICAgIGlmIChsciA+IDAuNjApIHtcbiAgICAgICAgY29uc3QgZ01hZyA9IE1hdGguaHlwb3QoZ3gsIGd5KTtcbiAgICAgICAgaWYgKGdNYWcgPiAwLjA0KSB7XG4gICAgICAgICAgY29uc3Qga2ljayA9IChsciAtIDAuNjApICogNS4yICogc3ViRHQ7XG4gICAgICAgICAgdGhpcy52eCAtPSBneCAqIGtpY2sgKiAzLjQ7XG4gICAgICAgICAgdGhpcy52eSAtPSBneSAqIGtpY2sgKiAzLjQ7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gQ2xhbXAgbWF4IHZlbG9jaXR5IHNvIG9yYiBzdGF5cyByZWFkYWJsZVxuICAgICAgY29uc3QgbWF4U3BlZWQgPSBsciA+IDAuNjAgPyAyLjg1IDogMS42NTtcbiAgICAgIGNvbnN0IHNwZWVkID0gTWF0aC5oeXBvdCh0aGlzLnZ4LCB0aGlzLnZ5KTtcbiAgICAgIGlmIChzcGVlZCA+IG1heFNwZWVkKSB7XG4gICAgICAgIHRoaXMudnggPSAodGhpcy52eCAvIHNwZWVkKSAqIG1heFNwZWVkO1xuICAgICAgICB0aGlzLnZ5ID0gKHRoaXMudnkgLyBzcGVlZCkgKiBtYXhTcGVlZDtcbiAgICAgIH1cblxuICAgICAgdGhpcy54ICs9IHRoaXMudnggKiBzdWJEdDtcbiAgICAgIHRoaXMueSArPSB0aGlzLnZ5ICogc3ViRHQ7XG5cbiAgICAgIC8vIFdhbGwgYm91bmNlIGF0IFstMC45NCwgMC45NF1cbiAgICAgIGNvbnN0IGJvdW5kID0gMC45NDtcbiAgICAgIGNvbnN0IHJlc3RpdHV0aW9uID0gbHIgPiAwLjU4ID8gMC45NiA6IDAuNzI7XG4gICAgICBpZiAodGhpcy54IDwgLWJvdW5kKSB7XG4gICAgICAgIHRoaXMueCA9IC1ib3VuZDtcbiAgICAgICAgdGhpcy52eCA9IE1hdGguYWJzKHRoaXMudngpICogcmVzdGl0dXRpb247XG4gICAgICAgIGJvdW5jZWRUaGlzRnJhbWUgPSB0cnVlO1xuICAgICAgICBtYXhCb3VuY2VJbnRlbnNpdHkgPSBNYXRoLm1heChtYXhCb3VuY2VJbnRlbnNpdHksIE1hdGguYWJzKHRoaXMudngpKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy54ID4gYm91bmQpIHtcbiAgICAgICAgdGhpcy54ID0gYm91bmQ7XG4gICAgICAgIHRoaXMudnggPSAtTWF0aC5hYnModGhpcy52eCkgKiByZXN0aXR1dGlvbjtcbiAgICAgICAgYm91bmNlZFRoaXNGcmFtZSA9IHRydWU7XG4gICAgICAgIG1heEJvdW5jZUludGVuc2l0eSA9IE1hdGgubWF4KG1heEJvdW5jZUludGVuc2l0eSwgTWF0aC5hYnModGhpcy52eCkpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMueSA8IC1ib3VuZCkge1xuICAgICAgICB0aGlzLnkgPSAtYm91bmQ7XG4gICAgICAgIHRoaXMudnkgPSBNYXRoLmFicyh0aGlzLnZ5KSAqIHJlc3RpdHV0aW9uO1xuICAgICAgICBib3VuY2VkVGhpc0ZyYW1lID0gdHJ1ZTtcbiAgICAgICAgbWF4Qm91bmNlSW50ZW5zaXR5ID0gTWF0aC5tYXgobWF4Qm91bmNlSW50ZW5zaXR5LCBNYXRoLmFicyh0aGlzLnZ5KSk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMueSA+IGJvdW5kKSB7XG4gICAgICAgIHRoaXMueSA9IGJvdW5kO1xuICAgICAgICB0aGlzLnZ5ID0gLU1hdGguYWJzKHRoaXMudnkpICogcmVzdGl0dXRpb247XG4gICAgICAgIGJvdW5jZWRUaGlzRnJhbWUgPSB0cnVlO1xuICAgICAgICBtYXhCb3VuY2VJbnRlbnNpdHkgPSBNYXRoLm1heChtYXhCb3VuY2VJbnRlbnNpdHksIE1hdGguYWJzKHRoaXMudnkpKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBjdXJTcGVlZCA9IE1hdGguaHlwb3QodGhpcy52eCwgdGhpcy52eSk7XG5cbiAgICBpZiAoYm91bmNlZFRoaXNGcmFtZSkge1xuICAgICAgdGhpcy5ib3VuY2VDb3VudCsrO1xuICAgICAgdGhpcy5lbWl0KCdib3VuY2UnLCB0aGlzLngsIHRoaXMueSwgbWF4Qm91bmNlSW50ZW5zaXR5KTtcbiAgICB9XG5cbiAgICB0aGlzLnJvbGxTb3VuZEFjY3VtICs9IGNsYW1wZWREdCAqIGN1clNwZWVkO1xuICAgIGlmICh0aGlzLnJvbGxTb3VuZEFjY3VtID4gMC40MiAmJiBjdXJTcGVlZCA+IDAuMTQpIHtcbiAgICAgIHRoaXMucm9sbFNvdW5kQWNjdW0gPSAwO1xuICAgICAgdGhpcy5lbWl0KCdyb2xsJywgY3VyU3BlZWQpO1xuICAgIH1cblxuICAgIC8vIFJlY29yZCBuZW9uIHRyYWlsIHBvaW50XG4gICAgY29uc3QgbGFzdCA9IHRoaXMudHJhaWxbdGhpcy50cmFpbC5sZW5ndGggLSAxXTtcbiAgICBpZiAoIWxhc3QgfHwgTWF0aC5oeXBvdCh0aGlzLnggLSBsYXN0LngsIHRoaXMueSAtIGxhc3QueSkgPiAwLjAxNCB8fCBib3VuY2VkVGhpc0ZyYW1lKSB7XG4gICAgICB0aGlzLnRyYWlsLnB1c2goeyB4OiB0aGlzLngsIHk6IHRoaXMueSwgc3BlZWQ6IGN1clNwZWVkLCBib3VuY2VkOiBib3VuY2VkVGhpc0ZyYW1lIH0pO1xuICAgICAgaWYgKHRoaXMudHJhaWwubGVuZ3RoID4gMTYwKSB7XG4gICAgICAgIHRoaXMudHJhaWwuc2hpZnQoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBFcG9jaCAmIExvc3MgY3VydmUgdXBkYXRlXG4gICAgY29uc3QgZXBvY2hSYXRlID0gOC4wOyAvLyA4IGVwb2NocyBwZXIgc2Vjb25kXG4gICAgdGhpcy5lcG9jaCA9IE1hdGguZmxvb3IodGhpcy5lbGFwc2VkICogZXBvY2hSYXRlKTtcblxuICAgIGNvbnN0IGxhbmRzY2FwZUxvc3MgPSBldmFsdWF0ZUxvc3ModGhpcy5sZXZlbCwgdGhpcy54LCB0aGlzLnksIHRoaXMucGFyYW1zLnJlZ3VsYXJpemF0aW9uKTtcblxuICAgIC8vIE92ZXJmaXR0aW5nIG1lY2hhbmljczpcbiAgICAvLyBCZWdpbnMgd2hlbiB0aGUgbW9kZWwgZ2V0cyBkZWVwIGludG8gYSB2YWxsZXkgKG9yIGR1cmluZyB0dXRvcmlhbCBzdGFnZSAzKVxuICAgIGNvbnN0IGFsbG93T3ZlcmZpdCA9ICF0aGlzLmxldmVsLmlzVHV0b3JpYWwgfHwgdGhpcy50dXRvcmlhbFN0YWdlID09PSAnb3ZlcmZpdF93YXRjaCc7XG4gICAgY29uc3QgcmVnUHJvdGVjdGlvbiA9IDEuMCAtIHRoaXMucGFyYW1zLnJlZ3VsYXJpemF0aW9uICogMC43MjsgLy8gaGlnaCByZWcgc3Ryb25nbHkgc2xvd3Mgb3ZlcmZpdFxuXG4gICAgaWYgKGFsbG93T3ZlcmZpdCkge1xuICAgICAgY29uc3QgaW5EZWVwWm9uZSA9IGxhbmRzY2FwZUxvc3MgPCAwLjI0IHx8ICh0aGlzLmxldmVsLmlzVHV0b3JpYWwgJiYgdGhpcy50dXRvcmlhbFN0YWdlID09PSAnb3ZlcmZpdF93YXRjaCcgJiYgbGFuZHNjYXBlTG9zcyA8IDAuMzQpO1xuICAgICAgaWYgKGluRGVlcFpvbmUpIHtcbiAgICAgICAgY29uc3QgcmF0ZUJvb3N0ID0gdGhpcy5sZXZlbC5pc1R1dG9yaWFsID8gMS41NSA6IDEuMDtcbiAgICAgICAgdGhpcy5vdmVyZml0RXhwb3N1cmUgKz0gY2xhbXBlZER0ICogdGhpcy5sZXZlbC5vdmVyZml0UmF0ZSAqIHJlZ1Byb3RlY3Rpb24gKiByYXRlQm9vc3Q7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMub3ZlcmZpdEV4cG9zdXJlID4gMCkge1xuICAgICAgICAvLyBTbG93bHkgcmVjb3ZlciBpZiBtb3Zpbmcgb3V0IG9mIG1lbW9yaXplZCBzcG90XG4gICAgICAgIHRoaXMub3ZlcmZpdEV4cG9zdXJlID0gTWF0aC5tYXgoMCwgdGhpcy5vdmVyZml0RXhwb3N1cmUgLSBjbGFtcGVkRHQgKiAwLjA1KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTbGlnaHQgbWVtb3JpemF0aW9uIGRyb3AgaW4gdHJhaW5Mb3NzIHdoaWxlIHZhbExvc3MgZGl2ZXJnZXMgdXB3YXJkIVxuICAgIGNvbnN0IG1lbW9yaXphdGlvbkRyb3AgPSBNYXRoLm1pbigwLjA1LCB0aGlzLm92ZXJmaXRFeHBvc3VyZSAqIDAuMDQ1KTtcbiAgICB0aGlzLnRyYWluTG9zcyA9IE1hdGgubWF4KDAuMDIsIGxhbmRzY2FwZUxvc3MgLSBtZW1vcml6YXRpb25Ecm9wKTtcblxuICAgIC8vIE92ZXJmaXR0aW5nIHBlbmFsdHkgb24gdmFsaWRhdGlvbiBsb3NzIHN0YXJ0cyBhZnRlciBhIGJyaWVmIHN3ZWV0LXNwb3QgZ3JhY2UgcGVyaW9kXG4gICAgY29uc3QgZ3JhY2UgPSAwLjI4ICsgdGhpcy5wYXJhbXMucmVndWxhcml6YXRpb24gKiAwLjI1O1xuICAgIGNvbnN0IHJhd0V4Y2VzcyA9IE1hdGgubWF4KDAsIHRoaXMub3ZlcmZpdEV4cG9zdXJlIC0gZ3JhY2UpO1xuICAgIGNvbnN0IG92ZXJmaXRQZW5hbHR5ID0gcmF3RXhjZXNzICogcmF3RXhjZXNzICogMC41NSArIHJhd0V4Y2VzcyAqIDAuMjI7XG5cbiAgICAvLyBFeGNlc3NpdmUgcmVndWxhcml6YXRpb24gKD4gMC44MCkgc2xpZ2h0bHkgdW5kZXJmaXRzIChhZGRzIHNtYWxsIGJpYXMgZmxvb3IpXG4gICAgY29uc3QgdW5kZXJmaXRCaWFzID0gdGhpcy5wYXJhbXMucmVndWxhcml6YXRpb24gPiAwLjc4ID8gKHRoaXMucGFyYW1zLnJlZ3VsYXJpemF0aW9uIC0gMC43OCkgKiAwLjI4IDogMDtcblxuICAgIHRoaXMudmFsTG9zcyA9IE1hdGgubWluKDEuMCwgbGFuZHNjYXBlTG9zcyArIDAuMDIgKyBvdmVyZml0UGVuYWx0eSArIHVuZGVyZml0Qmlhcyk7XG5cbiAgICBpZiAodGhpcy52YWxMb3NzIDwgdGhpcy5iZXN0VmFsTG9zcykge1xuICAgICAgdGhpcy5iZXN0VmFsTG9zcyA9IHRoaXMudmFsTG9zcztcbiAgICAgIHRoaXMuYmVzdFZhbEVwb2NoID0gdGhpcy5lcG9jaDtcbiAgICB9XG5cbiAgICAvLyBPdmVyZml0IGZvZyBsZXZlbCBbMC4uMV0gZHJpdmVuIHN0cmljdGx5IGJ5IGdlbnVpbmUgb3ZlcmZpdHRpbmcgZGl2ZXJnZW5jZSAobm90IHVwaGlsbCBib3VuY2VzKVxuICAgIGNvbnN0IHByZXZPdmVyZml0ID0gdGhpcy5vdmVyZml0TGV2ZWw7XG4gICAgdGhpcy5vdmVyZml0TGV2ZWwgPSBhbGxvd092ZXJmaXQgPyBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBvdmVyZml0UGVuYWx0eSAqIDQuMikpIDogMDtcblxuICAgIGNvbnN0IHNob3VsZEFsZXJ0ID0gdGhpcy5vdmVyZml0TGV2ZWwgPj0gMC4yNDtcbiAgICBpZiAoc2hvdWxkQWxlcnQgJiYgIXRoaXMuY2hlY2twb2ludEFsZXJ0KSB7XG4gICAgICB0aGlzLmNoZWNrcG9pbnRBbGVydCA9IHRydWU7XG4gICAgICB0aGlzLmVtaXQoJ292ZXJmaXRTdGFydCcpO1xuICAgICAgdGhpcy5lbWl0KCdjaGVja3BvaW50QWxlcnQnLCB0cnVlKTtcbiAgICAgIGlmICh0aGlzLmxldmVsLmlzVHV0b3JpYWwgJiYgdGhpcy50dXRvcmlhbFN0YWdlID09PSAnb3ZlcmZpdF93YXRjaCcpIHtcbiAgICAgICAgdGhpcy5lbWl0KCdjb25jZXB0VHJpZ2dlcicsICdvdmVyZml0dGluZycpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoIXNob3VsZEFsZXJ0ICYmIHRoaXMuY2hlY2twb2ludEFsZXJ0ICYmIHByZXZPdmVyZml0ID4gMC4yNCkge1xuICAgICAgdGhpcy5jaGVja3BvaW50QWxlcnQgPSBmYWxzZTtcbiAgICAgIHRoaXMuZW1pdCgnY2hlY2twb2ludEFsZXJ0JywgZmFsc2UpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmNoZWNrcG9pbnRBbGVydCkge1xuICAgICAgdGhpcy5hbGVydENvb2xkb3duIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLmFsZXJ0Q29vbGRvd24gPD0gMCkge1xuICAgICAgICB0aGlzLmFsZXJ0Q29vbGRvd24gPSAxLjY7XG4gICAgICAgIHRoaXMuZW1pdCgnY2hlY2twb2ludEFsZXJ0JywgdHJ1ZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRGV0ZWN0IGlmIHN0dWNrIGluIGEgTG9jYWwgTWluaW11bSAobm9uLXR1dG9yaWFsIGxldmVscylcbiAgICBpZiAoIXRoaXMubGV2ZWwuaXNUdXRvcmlhbCAmJiAhdGhpcy5sb2NhbFRyYXBOb3RpZmllZCkge1xuICAgICAgY29uc3QgbG9jYWxUcmFwID0gdGhpcy5maW5kTmVhcmJ5TG9jYWxNaW5pbXVtKCk7XG4gICAgICBpZiAobG9jYWxUcmFwICYmIGN1clNwZWVkIDwgMC4wOSkge1xuICAgICAgICB0aGlzLmxvY2FsVHJhcFRpbWVyICs9IGNsYW1wZWREdDtcbiAgICAgICAgaWYgKHRoaXMubG9jYWxUcmFwVGltZXIgPiAyLjQpIHtcbiAgICAgICAgICB0aGlzLmxvY2FsVHJhcE5vdGlmaWVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmVtaXQoJ2NvbmNlcHRUcmlnZ2VyJywgJ2xvY2FsX21pbmltdW0nKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5sb2NhbFRyYXBUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMubG9jYWxUcmFwVGltZXIgLSBjbGFtcGVkRHQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNhbXBsZSBsb3NzIGhpc3RvcnkgZm9yIHRoZSBsaXZlIGNoYXJ0XG4gICAgdGhpcy5zYW1wbGVBY2N1bSArPSBjbGFtcGVkRHQ7XG4gICAgaWYgKHRoaXMuc2FtcGxlQWNjdW0gPj0gMC4xMikge1xuICAgICAgdGhpcy5zYW1wbGVBY2N1bSA9IDA7XG4gICAgICB0aGlzLmhpc3RvcnkucHVzaCh7IGVwb2NoOiB0aGlzLmVwb2NoLCB0cmFpbjogdGhpcy50cmFpbkxvc3MsIHZhbDogdGhpcy52YWxMb3NzIH0pO1xuICAgICAgaWYgKHRoaXMuaGlzdG9yeS5sZW5ndGggPiAxNDApIHtcbiAgICAgICAgdGhpcy5oaXN0b3J5LnNoaWZ0KCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGludGVyYWN0aXZlIHR1dG9yaWFsIHN0YWdlc1xuICAgIGlmICh0aGlzLmxldmVsLmlzVHV0b3JpYWwpIHtcbiAgICAgIHRoaXMudXBkYXRlVHV0b3JpYWwoY2xhbXBlZER0KTtcbiAgICB9XG5cbiAgICAvLyBBdXRvLWhhbHQgaWYgc2V2ZXJlIG92ZXJmaXR0aW5nIGhpdHMgMS4wIChleGNlcHQgZHVyaW5nIGVhcmx5IHR1dG9yaWFsIHN0YWdlcylcbiAgICBpZiAodGhpcy5vdmVyZml0TGV2ZWwgPj0gMS4wICYmICghdGhpcy5sZXZlbC5pc1R1dG9yaWFsIHx8IHRoaXMudHV0b3JpYWxTdGFnZSA9PT0gJ292ZXJmaXRfd2F0Y2gnKSkge1xuICAgICAgdGhpcy5maW5pc2hSdW4oJ292ZXJmaXRfbWF4Jyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCdzdGF0ZVVwZGF0ZScpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUdXRvcmlhbChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbFRpbWVyICs9IGR0O1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RhZ2UgPT09ICdib3VuY2Vfd2F0Y2gnKSB7XG4gICAgICAvLyBXYWl0IGZvciBhdCBsZWFzdCAyIHdhbGwgYm91bmNlcyBvciAzLjUgc2Vjb25kcyBvZiB3aWxkIGJvdW5jaW5nXG4gICAgICBpZiAodGhpcy5ib3VuY2VDb3VudCA+PSAyIHx8IHRoaXMudHV0b3JpYWxUaW1lciA+PSAzLjUpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0YWdlID0gJ2JvdW5jZV9maXgnO1xuICAgICAgICB0aGlzLnR1dG9yaWFsVGltZXIgPSAwO1xuICAgICAgICB0aGlzLmVtaXQoJ3R1dG9yaWFsU3RhZ2VDaGFuZ2UnLCB0aGlzLnR1dG9yaWFsU3RhZ2UpO1xuICAgICAgICB0aGlzLmVtaXQoJ2NvbmNlcHRUcmlnZ2VyJywgJ2xlYXJuaW5nX3JhdGUnKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGFnZSA9PT0gJ21vbWVudHVtX3dhdGNoJykge1xuICAgICAgLy8gTGV0IHBsYXllciB3YXRjaCB0aGUgb3JiIHNob290IHBhc3QgdGhlIGdsb2JhbCB2YWxsZXkgdXAgdGhlIG9wcG9zaXRlIHNsb3BlIVxuICAgICAgY29uc3QgZ2xvYmFsViA9IGdldEdsb2JhbFZhbGxleSh0aGlzLmxldmVsKTtcbiAgICAgIGNvbnN0IHBhc3NlZFZhbGxleSA9IHRoaXMueCA+IGdsb2JhbFYueCArIDAuMTQgfHwgdGhpcy50dXRvcmlhbFRpbWVyID49IDIuODtcbiAgICAgIGlmIChwYXNzZWRWYWxsZXkpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0YWdlID0gJ21vbWVudHVtX2ZpeCc7XG4gICAgICAgIHRoaXMudHV0b3JpYWxUaW1lciA9IDA7XG4gICAgICAgIHRoaXMuZW1pdCgndHV0b3JpYWxTdGFnZUNoYW5nZScsIHRoaXMudHV0b3JpYWxTdGFnZSk7XG4gICAgICAgIHRoaXMuZW1pdCgnY29uY2VwdFRyaWdnZXInLCAnbW9tZW50dW0nKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0ZXBUaXRsZURlbW8oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGl0bGVBbmdsZSArPSBkdCAqIDAuNjU7XG4gICAgY29uc3QgZ2xvYmFsViA9IGdldEdsb2JhbFZhbGxleSh0aGlzLmxldmVsKTtcbiAgICBjb25zdCByYWRpdXMgPSAwLjI1ICsgMC4zMiAqIE1hdGguc2luKHRoaXMudGl0bGVBbmdsZSAqIDAuNDUpICoqIDI7XG4gICAgY29uc3QgdGFyZ2V0WCA9IGdsb2JhbFYueCArIE1hdGguY29zKHRoaXMudGl0bGVBbmdsZSkgKiByYWRpdXM7XG4gICAgY29uc3QgdGFyZ2V0WSA9IGdsb2JhbFYueSArIE1hdGguc2luKHRoaXMudGl0bGVBbmdsZSAqIDEuMTUpICogcmFkaXVzO1xuICAgIHRoaXMudnggPSAodGFyZ2V0WCAtIHRoaXMueCkgKiA0O1xuICAgIHRoaXMudnkgPSAodGFyZ2V0WSAtIHRoaXMueSkgKiA0O1xuICAgIHRoaXMueCArPSB0aGlzLnZ4ICogZHQ7XG4gICAgdGhpcy55ICs9IHRoaXMudnkgKiBkdDtcblxuICAgIGNvbnN0IGxhc3QgPSB0aGlzLnRyYWlsW3RoaXMudHJhaWwubGVuZ3RoIC0gMV07XG4gICAgaWYgKCFsYXN0IHx8IE1hdGguaHlwb3QodGhpcy54IC0gbGFzdC54LCB0aGlzLnkgLSBsYXN0LnkpID4gMC4wMTgpIHtcbiAgICAgIHRoaXMudHJhaWwucHVzaCh7IHg6IHRoaXMueCwgeTogdGhpcy55LCBzcGVlZDogTWF0aC5oeXBvdCh0aGlzLnZ4LCB0aGlzLnZ5KSwgYm91bmNlZDogZmFsc2UgfSk7XG4gICAgICBpZiAodGhpcy50cmFpbC5sZW5ndGggPiA5MCkgdGhpcy50cmFpbC5zaGlmdCgpO1xuICAgIH1cbiAgfVxuXG4gIGZpbmROZWFyYnlMb2NhbE1pbmltdW0oKTogYm9vbGVhbiB7XG4gICAgZm9yIChjb25zdCB2IG9mIHRoaXMubGV2ZWwudmFsbGV5cykge1xuICAgICAgaWYgKHYuaXNHbG9iYWwpIGNvbnRpbnVlO1xuICAgICAgaWYgKE1hdGguaHlwb3QodGhpcy54IC0gdi54LCB0aGlzLnkgLSB2LnkpIDwgdi5zaWdtYSAqIDAuODUpIHtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIGhhbHRUcmFpbmluZygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuZmluaXNoUnVuKHRoaXMubGV2ZWwuaXNUdXRvcmlhbCA/ICd0dXRvcmlhbF9jb21wbGV0ZScgOiAnaGFsdGVkJyk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFJ1bihyZWFzb246ICdoYWx0ZWQnIHwgJ292ZXJmaXRfbWF4JyB8ICd0dXRvcmlhbF9jb21wbGV0ZScpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5jaGVja3BvaW50QWxlcnQgPSBmYWxzZTtcbiAgICB0aGlzLmVtaXQoJ2NoZWNrcG9pbnRBbGVydCcsIGZhbHNlKTtcblxuICAgIGNvbnN0IGZpbmFsVmFsID0gdGhpcy52YWxMb3NzO1xuICAgIGNvbnN0IFt0MSwgdDIsIHQzXSA9IHRoaXMubGV2ZWwuc3RhclRocmVzaG9sZHM7XG4gICAgY29uc3Qgc3R1Y2tJbkxvY2FsID0gdGhpcy5maW5kTmVhcmJ5TG9jYWxNaW5pbXVtKCk7XG4gICAgY29uc3Qgb3ZlcmZpdERldGVjdGVkID0gdGhpcy5vdmVyZml0TGV2ZWwgPj0gMC4zNSB8fCByZWFzb24gPT09ICdvdmVyZml0X21heCc7XG5cbiAgICBsZXQgc3RhcnMgPSAwO1xuICAgIGlmIChyZWFzb24gPT09ICd0dXRvcmlhbF9jb21wbGV0ZScpIHtcbiAgICAgIHN0YXJzID0gZmluYWxWYWwgPD0gdDMgPyAzIDogZmluYWxWYWwgPD0gdDIgPyAyIDogMTtcbiAgICB9IGVsc2UgaWYgKHJlYXNvbiAhPT0gJ292ZXJmaXRfbWF4Jykge1xuICAgICAgaWYgKGZpbmFsVmFsIDw9IHQzKSBzdGFycyA9IDM7XG4gICAgICBlbHNlIGlmIChmaW5hbFZhbCA8PSB0Mikgc3RhcnMgPSAyO1xuICAgICAgZWxzZSBpZiAoZmluYWxWYWwgPD0gdDEpIHN0YXJzID0gMTtcbiAgICB9IGVsc2UgaWYgKGZpbmFsVmFsIDw9IHQxKSB7XG4gICAgICBzdGFycyA9IDE7XG4gICAgfVxuXG4gICAgY29uc3QgcGFzc2VkID0gc3RhcnMgPj0gMTtcbiAgICBjb25zdCBhY2N1cmFjeVBjdCA9IE1hdGgucm91bmQoTWF0aC5tYXgoNDAsIE1hdGgubWluKDk5LCAoMSAtIGZpbmFsVmFsKSAqIDEwNCkpKTtcbiAgICB0aGlzLnNjb3JlID0gTWF0aC5yb3VuZChhY2N1cmFjeVBjdCAqIDEwICsgc3RhcnMgKiAyNTApO1xuXG4gICAgbGV0IGZlZWRiYWNrID0gdGhpcy5sZXZlbC5zdWNjZXNzTWVzc2FnZTtcbiAgICBpZiAocmVhc29uID09PSAnb3ZlcmZpdF9tYXgnKSB7XG4gICAgICBmZWVkYmFjayA9ICdPdmVyZml0dGluZyBmb2cgdG9vayBvdmVyISBZb3VyIEFJIG1lbW9yaXplZCBub2lzZSBpbnN0ZWFkIG9mIHBhdHRlcm5zLiBUcnkgcmFpc2luZyBSZWd1bGFyaXphdGlvbiBvciBoaXR0aW5nIEhhbHQgVHJhaW5pbmcgYXMgc29vbiBhcyBWYWxpZGF0aW9uIExvc3MgcmlzZXMuJztcbiAgICB9IGVsc2UgaWYgKCFwYXNzZWQgJiYgc3R1Y2tJbkxvY2FsKSB7XG4gICAgICBmZWVkYmFjayA9ICdUcmFwcGVkIGluIGEgc2hhbGxvdyBMb2NhbCBNaW5pbXVtISBUcnkgaW5jcmVhc2luZyBMZWFybmluZyBSYXRlIG9yIE1vbWVudHVtIHRvIHJvbGwgb3ZlciB0aGUgcmlkZ2UgaW50byB0aGUgZW1lcmFsZCBHbG9iYWwgTWluaW11bS4nO1xuICAgIH0gZWxzZSBpZiAoIXBhc3NlZCkge1xuICAgICAgZmVlZGJhY2sgPSBgVmFsaWRhdGlvbiBMb3NzICgke2ZpbmFsVmFsLnRvRml4ZWQoMil9KSBpcyBzdGlsbCBhYm92ZSB0aGUgdGFyZ2V0ICg8PSAke3QxLnRvRml4ZWQoMil9KS4gUm9sbCBjbG9zZXIgdG8gdGhlIGdsb3dpbmcgZW1lcmFsZCBHbG9iYWwgTWluaW11bSBiZWZvcmUgaGFsdGluZyFgO1xuICAgIH0gZWxzZSBpZiAob3ZlcmZpdERldGVjdGVkICYmIHN0YXJzIDwgMykge1xuICAgICAgZmVlZGJhY2sgPSBgTW9kZWwgc2F2ZWQhIFlvdSB3YWl0ZWQgc2xpZ2h0bHkgaW50byB0aGUgb3ZlcmZpdHRpbmcgZm9nXHUyMDE0aGFsdCByaWdodCB3aGVuIFZhbGlkYXRpb24gTG9zcyBib3R0b21zIG91dCBmb3IgMyBzdGFycy5gO1xuICAgIH1cblxuICAgIGNvbnN0IHN1bW1hcnk6IFJ1blN1bW1hcnkgPSB7XG4gICAgICBsZXZlbElkOiB0aGlzLmxldmVsLmlkLFxuICAgICAgcGFzc2VkLFxuICAgICAgc3RhcnMsXG4gICAgICBmaW5hbFRyYWluTG9zczogdGhpcy50cmFpbkxvc3MsXG4gICAgICBmaW5hbFZhbExvc3M6IGZpbmFsVmFsLFxuICAgICAgYmVzdFZhbExvc3M6IHRoaXMuYmVzdFZhbExvc3MsXG4gICAgICBhY2N1cmFjeVBjdCxcbiAgICAgIGVwb2NoOiB0aGlzLmVwb2NoLFxuICAgICAgcmVhc29uLFxuICAgICAgZmVlZGJhY2ssXG4gICAgICBvdmVyZml0RGV0ZWN0ZWQsXG4gICAgICBzdHVja0luTG9jYWwsXG4gICAgfTtcblxuICAgIHRoaXMuZW1pdCgncnVuQ29tcGxldGUnLCBzdW1tYXJ5KTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlVXBkYXRlJyk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQ29uY2VwdEtleSwgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnZ3ZyX3NhdmVfdjEnO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxuICB1bmxvY2tlZExldmVsOiAxLFxuICByZWNvcmRzOiB7fSxcbiAgc2VlbkNvbmNlcHRzOiBbJ2dyYWRpZW50X2Rlc2NlbnQnXSxcbn07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkR2FtZVNhdmUoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4gfCBudWxsPihTQVZFX0tFWSwgbnVsbCk7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICB9XG4gIGNvbnN0IHVubG9ja2VkID0gTnVtYmVyLmlzRmluaXRlKHJhdy51bmxvY2tlZExldmVsKVxuICAgID8gTWF0aC5tYXgoMSwgTWF0aC5taW4oNCwgTnVtYmVyKHJhdy51bmxvY2tlZExldmVsKSkpXG4gICAgOiBERUZBVUxUX1NBVkUudW5sb2NrZWRMZXZlbDtcblxuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgdHV0b3JpYWxDb21wbGV0ZWQ6IEJvb2xlYW4ocmF3LnR1dG9yaWFsQ29tcGxldGVkKSxcbiAgICB1bmxvY2tlZExldmVsOiB1bmxvY2tlZCxcbiAgICByZWNvcmRzOiByYXcucmVjb3JkcyAmJiB0eXBlb2YgcmF3LnJlY29yZHMgPT09ICdvYmplY3QnID8geyAuLi5yYXcucmVjb3JkcyB9IDoge30sXG4gICAgc2VlbkNvbmNlcHRzOiBBcnJheS5pc0FycmF5KHJhdy5zZWVuQ29uY2VwdHMpXG4gICAgICA/IChyYXcuc2VlbkNvbmNlcHRzIGFzIENvbmNlcHRLZXlbXSlcbiAgICAgIDogWy4uLkRFRkFVTFRfU0FWRS5zZWVuQ29uY2VwdHNdLFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEdhbWVTYXZlKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgZGF0YSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBiaW5kQXV0b1NhdmUoZ2V0RGF0YTogKCkgPT4gU2F2ZURhdGEpOiAoKSA9PiB2b2lkIHtcbiAgcmV0dXJuIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogZ2V0RGF0YSgpIH0pLCB7IGludGVydmFsTXM6IDEyMDAwIH0pO1xufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFBRSxLQUFLLFFBQVE7QUFBQSxZQUNoRSxTQUFRLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsR0FBRyxRQUFRO0FBRTNELGVBQU87QUFBQSxNQUNUO0FBU0EsZUFBUyxXQUFXLFNBQVMsS0FBSztBQUNoQyxZQUFJLEVBQUUsUUFBUSxpQkFBaUIsRUFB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QSxVQUNuQixPQUFPLElBQUk7QUFBQSxVQUNYLFdBQVcsT0FBTyxJQUFJLFVBQVUsUUFBUSxDQUFDLENBQUM7QUFBQSxVQUMxQyxTQUFTLE9BQU8sSUFBSSxRQUFRLFFBQVEsQ0FBQyxDQUFDO0FBQUEsVUFDdEMsYUFBYSxPQUFPLElBQUksWUFBWSxRQUFRLENBQUMsQ0FBQztBQUFBLFVBQzlDLGNBQWMsT0FBTyxJQUFJLGFBQWEsUUFBUSxDQUFDLENBQUM7QUFBQSxVQUNoRCxpQkFBaUIsSUFBSTtBQUFBLFVBQ3JCLGVBQWUsSUFBSTtBQUFBLFVBQ25CLFdBQVcsSUFBSTtBQUFBLFVBQ2YsUUFBUSxJQUFJO0FBQUEsVUFDWixRQUFRLEVBQUUsR0FBRyxJQUFJLE9BQU87QUFBQSxVQUN4QixRQUFRO0FBQUEsWUFDTixHQUFHLE9BQU8sSUFBSSxFQUFFLFFBQVEsQ0FBQyxDQUFDO0FBQUEsWUFDMUIsR0FBRyxPQUFPLElBQUksRUFBRSxRQUFRLENBQUMsQ0FBQztBQUFBLFlBQzFCLElBQUksT0FBTyxJQUFJLEdBQUcsUUFBUSxDQUFDLENBQUM7QUFBQSxZQUM1QixJQUFJLE9BQU8sSUFBSSxHQUFHLFFBQVEsQ0FBQyxDQUFDO0FBQUEsVUFDOUI7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLFVBQVUsS0FBSyxDQUFDO0FBQ3BELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixjQUFJLEtBQUssRUFBRTtBQUFBLFFBQ2I7QUFDQSxZQUFJLGNBQWM7QUFBQSxNQUNwQjtBQUFBLE1BQ0EsUUFBUTtBQUNOLFlBQUksU0FBUztBQUFBLE1BQ2Y7QUFBQSxNQUNBLFNBQVM7QUFDUCxZQUFJLFNBQVM7QUFBQSxNQUNmO0FBQUEsTUFDQSxXQUFXLFNBQWlCO0FBQzFCLG1CQUFXLE9BQU87QUFBQSxNQUNwQjtBQUFBLE1BQ0EsVUFBVSxTQUFtQztBQUMzQyxZQUFJLFVBQVUsT0FBTztBQUNyQixZQUFJLG1CQUFtQjtBQUFBLE1BQ3pCO0FBQUEsTUFDQSxlQUFlO0FBQ2IsWUFBSSxhQUFhO0FBQUEsTUFDbkI7QUFBQSxNQUNBLGVBQWU7QUFDYixZQUFJLFdBQVc7QUFBQSxNQUNqQjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciJdCn0K
