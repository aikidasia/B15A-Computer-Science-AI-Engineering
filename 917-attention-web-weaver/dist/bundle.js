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

  // ../tmp/pf-build-phaser-shim-7BrWDx/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-7BrWDx/phaser-global-shim.cjs"(exports, module) {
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
  var TRACKS = {
    bgm: "assets/audio/bgm_constellation.mp3",
    chime: "assets/audio/sfx_chime.wav",
    chord: "assets/audio/sfx_chime_chord.wav",
    drag: "assets/audio/sfx_drag_start.wav",
    whoosh: "assets/audio/sfx_link_whoosh.wav",
    alert: "assets/audio/sfx_alert_red.wav",
    click: "assets/audio/sfx_click.wav",
    complete: "assets/audio/sfx_level_complete.wav"
  };
  var AudioController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "aww_muted",
        defaultSfxMinGapMs: 70
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.loaded) {
        void this.preload().then(() => {
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
          }
        });
        return;
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      }
    }
    toggleMute() {
      this.audio.unlock();
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    playChime(pitchRate = 1) {
      this.audio.playSfx("chime", { volume: 0.72, rate: pitchRate, jitter: 0.04, minGapMs: 80 });
    }
    playChord() {
      this.audio.playSfx("chord", { volume: 0.78, minGapMs: 180 });
    }
    playDragStart() {
      this.audio.playSfx("drag", { volume: 0.52, jitter: 0.06, minGapMs: 90 });
    }
    playLinkWhoosh() {
      this.audio.playSfx("whoosh", { volume: 0.6, jitter: 0.05, minGapMs: 100 });
    }
    playAlertRed() {
      this.audio.playSfx("alert", { volume: 0.65, minGapMs: 750 });
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.48, jitter: 0.04, minGapMs: 60 });
    }
    playLevelComplete() {
      this.audio.playSfx("complete", { volume: 0.8, minGapMs: 400 });
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/data/levels.ts
  var TUTORIAL_STEPS = [
    {
      kicker: "Step 1 of 3 \u2022 Welcome, Linguist-Engineer!",
      title: "How Do AI Models Understand Words?",
      body: "Computers cannot read words the way people do. First, an AI splits sentences into Tokens and places every word onto a glowing star map called a Vector Embedding\u2014where words with similar meanings live close together.",
      tip: "Your mission: illuminate semantic maps and weave glowing Self-Attention webs so the AI understands every word accurately!",
      vocabIds: ["token", "vector_embedding"]
    },
    {
      kicker: "Step 2 of 3 \u2022 Reading the Distance Meter",
      title: "Drag Synonyms Close, Avoid Opposites!",
      body: "In Level 1, drag each glowing word node next to its closest meaning partner. Watch the live Distance Meter: it shines green when you are on target, and turns RED with an alert if you drift near a semantic opposite!",
      tip: "Stay sharp\u2014the coordinate grid gently drifts over time, just like real AI models continuously nudging word positions during training.",
      vocabIds: ["semantic_distance", "vector_math"]
    },
    {
      kicker: "Step 3 of 3 \u2022 Weaving Self-Attention",
      title: "Connect Context Clues in Levels 2 & 3",
      body: 'Later, you will tackle tricky words with double meanings (Polysemy) and pronouns like "it". Drag glowing Attention Arcs between words to boost their Attention Weight and illuminate the true meaning!',
      tip: 'Tap any cyan Vocabulary Chip or the "Vocab" button anytime for plain-English definitions.',
      vocabIds: ["self_attention", "polysemy"]
    }
  ];
  var STAGES = [
    // =========================================================================
    // LEVEL 1A — Semantic Vector Map: Synonyms & Antonyms + Shifting Grid
    // =========================================================================
    {
      id: "lvl1_synonyms",
      levelNumber: 1,
      badge: "LVL 1A",
      title: "Synonyms & Antonyms Map",
      mode: "vector",
      objectiveDesktop: "Click & drag each word node near its closest synonym anchor. Watch the Distance Meter\u2014avoid semantic opposites!",
      objectiveTouch: "Drag each word node near its closest synonym anchor. Watch the Distance Meter\u2014avoid semantic opposites!",
      vocabIds: ["vector_embedding", "semantic_distance"],
      xAxisNegative: "COLD",
      xAxisPositive: "HOT",
      yAxisNegative: "CALM",
      yAxisPositive: "INTENSE",
      driftAmplitude: 0.055,
      driftSpeed: 0.55,
      anchors: [
        { id: "anc_ice", word: "ICE", nx: -0.68, ny: -0.45, orbTint: "gold", tag: "Cold \u2022 Calm" },
        { id: "anc_sun", word: "SUN", nx: 0.68, ny: 0.45, orbTint: "gold", tag: "Hot \u2022 Bright" },
        { id: "anc_whisper", word: "WHISPER", nx: -0.58, ny: 0.52, orbTint: "gold", tag: "Gentle \u2022 Quiet" },
        { id: "anc_storm", word: "STORM", nx: 0.62, ny: -0.5, orbTint: "gold", tag: "Fierce \u2022 Loud" }
      ],
      draggables: [
        {
          id: "drag_frost",
          word: "FROST",
          startNx: 0.08,
          startNy: 0.25,
          targetNx: -0.5,
          targetNy: -0.26,
          targetRadius: 0.34,
          partnerId: "anc_ice",
          partnerWord: "ICE",
          oppositeId: "anc_sun",
          oppositeWord: "SUN",
          oppositeReason: "FROST and SUN are semantic opposites (Cold vs. Hot)!",
          successNote: "FROST clusters near ICE \u2014 short semantic distance!"
        },
        {
          id: "drag_blaze",
          word: "BLAZE",
          startNx: -0.14,
          startNy: -0.28,
          targetNx: 0.5,
          targetNy: 0.26,
          targetRadius: 0.34,
          partnerId: "anc_sun",
          partnerWord: "SUN",
          oppositeId: "anc_ice",
          oppositeWord: "ICE",
          oppositeReason: "BLAZE and ICE are semantic opposites (Hot vs. Cold)!",
          successNote: "BLAZE aligns right beside SUN!"
        },
        {
          id: "drag_breeze",
          word: "BREEZE",
          startNx: 0.16,
          startNy: -0.22,
          targetNx: -0.42,
          targetNy: 0.34,
          targetRadius: 0.34,
          partnerId: "anc_whisper",
          partnerWord: "WHISPER",
          oppositeId: "anc_storm",
          oppositeWord: "STORM",
          oppositeReason: "BREEZE and STORM are semantic opposites (Calm vs. Fierce)!",
          successNote: "BREEZE pairs softly with WHISPER!"
        },
        {
          id: "drag_thunder",
          word: "THUNDER",
          startNx: -0.16,
          startNy: 0.22,
          targetNx: 0.44,
          targetNy: -0.32,
          targetRadius: 0.34,
          partnerId: "anc_storm",
          partnerWord: "STORM",
          oppositeId: "anc_whisper",
          oppositeWord: "WHISPER",
          oppositeReason: "THUNDER and WHISPER are semantic opposites (Loud vs. Quiet)!",
          successNote: "THUNDER locks right next to STORM!"
        }
      ],
      completionSummary: "You mapped every synonym cluster and steered clear of semantic opposites even as the coordinate grid drifted!",
      realWorldConnection: 'Search engines and voice assistants use Word Embeddings like this to know that searching for "frost" should also find articles about "ice".'
    },
    // =========================================================================
    // LEVEL 1B — Semantic Vector Map: Vector Math (King - Man + Woman = Queen)
    // =========================================================================
    {
      id: "lvl1_vector_math",
      levelNumber: 1,
      badge: "LVL 1B",
      title: "Vector Math: King \u2212 Man + Woman",
      mode: "vector",
      objectiveDesktop: "Follow the glowing Vector Math arrows! Drag QUEEN and AUNT to complete the meaning equations.",
      objectiveTouch: "Follow the glowing Vector Math arrows! Drag QUEEN and AUNT to complete the meaning equations.",
      vocabIds: ["vector_math", "vector_embedding"],
      conceptPopup: {
        id: "concept_vector_math",
        kicker: "New Concept Unlocked \u2022 Level 1B",
        title: "Doing Math with Word Meanings!",
        paragraphs: [
          'Because AI stores words as coordinates, directions on the map carry real meaning\u2014like moving UP for "Royalty" or RIGHT for "Feminine".',
          "That means AI can solve analogies with geometry: start at KING, subtract MAN, add WOMAN, and you land directly on QUEEN!"
        ],
        realWorldNote: "Real-World AI: Language models use vector geometry to translate languages and answer analogy questions automatically.",
        vocabIds: ["vector_math", "vector_embedding"]
      },
      xAxisNegative: "MASCULINE",
      xAxisPositive: "FEMININE",
      yAxisNegative: "EVERYDAY",
      yAxisPositive: "ROYAL",
      driftAmplitude: 0.04,
      driftSpeed: 0.48,
      equationBanner: "KING  \u2212  MAN  +  WOMAN  =  ?",
      anchors: [
        { id: "anc_man", word: "MAN", nx: -0.58, ny: -0.1, orbTint: "gold", tag: "Everyday" },
        { id: "anc_woman", word: "WOMAN", nx: 0.52, ny: -0.1, orbTint: "gold", tag: "Everyday" },
        { id: "anc_king", word: "KING", nx: -0.58, ny: 0.56, orbTint: "gold", tag: "Royal" },
        { id: "anc_uncle", word: "UNCLE", nx: -0.58, ny: -0.62, orbTint: "gold", tag: "Family" }
      ],
      vectorArrows: [
        { fromAnchorId: "anc_man", toAnchorId: "anc_king", label: "+ ROYALTY", color: 6220543 },
        { fromAnchorId: "anc_man", toAnchorId: "anc_woman", label: "\u2212 MAN + WOMAN", color: 16765801 },
        { fromAnchorId: "anc_woman", toTargetNodeId: "drag_queen", label: "+ ROYALTY", color: 6220543 },
        { fromAnchorId: "anc_uncle", toTargetNodeId: "drag_aunt", label: "\u2212 MAN + WOMAN", color: 16020223 }
      ],
      draggables: [
        {
          id: "drag_queen",
          word: "QUEEN",
          startNx: 0,
          startNy: 0.18,
          targetNx: 0.52,
          targetNy: 0.56,
          targetRadius: 0.34,
          partnerId: "anc_woman",
          partnerWord: "WOMAN + ROYALTY",
          oppositeId: "anc_man",
          oppositeWord: "MAN",
          oppositeReason: "QUEEN belongs at the top-right: Feminine + Royal!",
          successNote: "KING \u2212 MAN + WOMAN = QUEEN! Vector parallelogram complete!"
        },
        {
          id: "drag_aunt",
          word: "AUNT",
          startNx: 0.02,
          startNy: -0.36,
          targetNx: 0.52,
          targetNy: -0.62,
          targetRadius: 0.34,
          partnerId: "anc_uncle",
          partnerWord: "UNCLE \u2192 AUNT",
          oppositeId: "anc_king",
          oppositeWord: "KING",
          oppositeReason: "AUNT belongs on the Family row across from UNCLE!",
          successNote: "UNCLE \u2212 MAN + WOMAN = AUNT! Parallel meaning shift solved!"
        }
      ],
      completionSummary: "Brilliant! You proved how adding and subtracting word vectors navigates straight to KING \u2212 MAN + WOMAN = QUEEN.",
      realWorldConnection: "Modern AI embeddings have hundreds of axes (not just 2!), letting them map topics, tone, grammar, and facts simultaneously."
    },
    // =========================================================================
    // LEVEL 2A — Self-Attention Web: Polysemy ("Bank" = River Edge)
    // =========================================================================
    {
      id: "lvl2_bank_river",
      levelNumber: 2,
      badge: "LVL 2A",
      title: 'Self-Attention: River "Bank"',
      mode: "attention",
      objectiveDesktop: "Click & drag glowing attention arcs from BANK to its strongest context clues (RIVER, BOAT, MUDDY). Drag again to boost weight!",
      objectiveTouch: "Drag glowing attention arcs from BANK to its strongest context clues (RIVER, BOAT, MUDDY). Tap or drag again to boost!",
      vocabIds: ["self_attention", "polysemy", "attention_weight"],
      conceptPopup: {
        id: "concept_polysemy",
        kicker: "New Concept Unlocked \u2022 Level 2",
        title: "Self-Attention Solves Double Meanings!",
        paragraphs: [
          'Some words have more than one meaning\u2014linguists call this Polysemy. For example, "bank" can mean a river shoreline OR a money vault!',
          'Transformer AI models use Self-Attention arcs to connect "bank" to nearby clue words. Strong Attention Weights light up the exact meaning that fits the sentence.'
        ],
        realWorldNote: "Real-World AI: Every time you ask a chatbot a question, Self-Attention links every word in your prompt to its context partners in milliseconds.",
        vocabIds: ["self_attention", "polysemy", "attention_weight"]
      },
      sentenceDisplay: '"The rower steered the boat toward the muddy [BANK] of the river."',
      targetWordId: "tok_bank",
      unresolvedLabel: "BANK (?)",
      resolvedLabel: "BANK = RIVER EDGE",
      requiredClueIds: ["tok_river", "tok_muddy", "tok_boat"],
      minRequiredLinks: 2,
      tokens: [
        {
          id: "tok_bank",
          word: "BANK",
          role: "target",
          nx: 0,
          ny: 0.02,
          linkFeedback: "Target ambiguous word: connect context clues to BANK!"
        },
        {
          id: "tok_river",
          word: "RIVER",
          role: "clue",
          nx: 0.62,
          ny: -0.34,
          initialWeight: 0.88,
          linkFeedback: 'Strong clue! "RIVER" points directly to a shoreline bank.'
        },
        {
          id: "tok_muddy",
          word: "MUDDY",
          role: "clue",
          nx: -0.58,
          ny: -0.34,
          initialWeight: 0.82,
          linkFeedback: 'Great context! "MUDDY" describes earth along water.'
        },
        {
          id: "tok_boat",
          word: "BOAT",
          role: "clue",
          nx: -0.6,
          ny: 0.42,
          initialWeight: 0.78,
          linkFeedback: 'Helpful clue! A "BOAT" travels toward a river bank.'
        },
        {
          id: "tok_vault_distractor",
          word: "STEERED",
          role: "neutral",
          nx: 0,
          ny: -0.58,
          initialWeight: 0.28,
          linkFeedback: '"STEERED" is an action verb\u2014helpful, but look for stronger nature clues!'
        },
        {
          id: "tok_tired",
          word: "TIRED",
          role: "trap",
          nx: 0.6,
          ny: 0.42,
          initialWeight: 0.12,
          linkFeedback: '"TIRED" describes the rower, not the bank! Look for water or land clues.'
        }
      ],
      completionSummary: 'Self-Attention illuminated BANK as "RIVER EDGE" by routing high attention weights from RIVER, MUDDY, and BOAT!',
      realWorldConnection: 'Without Self-Attention, older AI models gave "bank" one blended average meaning\u2014causing funny translation mistakes!'
    },
    // =========================================================================
    // LEVEL 2B — Self-Attention Web: Polysemy ("Bank" = Money Vault)
    // =========================================================================
    {
      id: "lvl2_bank_vault",
      levelNumber: 2,
      badge: "LVL 2B",
      title: 'Self-Attention: Vault "Bank"',
      mode: "attention",
      objectiveDesktop: "Same word, brand-new context! Drag attention arcs between BANK and the finance clues (VAULT, SAVINGS, DEPOSITED).",
      objectiveTouch: "Same word, new context! Drag attention arcs between BANK and the finance clues (VAULT, SAVINGS, DEPOSITED).",
      vocabIds: ["polysemy", "self_attention", "attention_weight"],
      sentenceDisplay: '"Maya deposited her birthday savings inside the locked [BANK] vault."',
      targetWordId: "tok_bank2",
      unresolvedLabel: "BANK (?)",
      resolvedLabel: "BANK = MONEY VAULT",
      requiredClueIds: ["tok_vault", "tok_savings", "tok_deposited"],
      minRequiredLinks: 2,
      tokens: [
        {
          id: "tok_bank2",
          word: "BANK",
          role: "target",
          nx: 0,
          ny: 0.02,
          linkFeedback: "Connect finance clues to illuminate this meaning of BANK!"
        },
        {
          id: "tok_vault",
          word: "VAULT",
          role: "clue",
          nx: 0.62,
          ny: -0.32,
          initialWeight: 0.91,
          linkFeedback: 'Direct hit! "VAULT" strongly signals a financial bank.'
        },
        {
          id: "tok_savings",
          word: "SAVINGS",
          role: "clue",
          nx: -0.6,
          ny: -0.32,
          initialWeight: 0.85,
          linkFeedback: 'Strong match! People store "SAVINGS" in a money bank.'
        },
        {
          id: "tok_deposited",
          word: "DEPOSITED",
          role: "clue",
          nx: -0.58,
          ny: 0.44,
          initialWeight: 0.8,
          linkFeedback: 'Spot on! "DEPOSITED" is a classic banking action.'
        },
        {
          id: "tok_birthday",
          word: "BIRTHDAY",
          role: "trap",
          nx: 0.6,
          ny: 0.44,
          initialWeight: 0.14,
          linkFeedback: '"BIRTHDAY" tells us why Maya got money, not what "bank" means!'
        },
        {
          id: "tok_maya",
          word: "MAYA",
          role: "neutral",
          nx: 0,
          ny: -0.58,
          initialWeight: 0.22,
          linkFeedback: '"MAYA" is the person\u2014link words directly related to money and vaults!'
        }
      ],
      completionSummary: 'Same 4 letters\u2014totally different meaning! Self-Attention shifted BANK into "MONEY VAULT" using VAULT, SAVINGS, and DEPOSITED.',
      realWorldConnection: "Transformers dynamically shift a word's vector depending on its attention links, giving every word a fresh contextual meaning in every sentence."
    },
    // =========================================================================
    // LEVEL 3A — Self-Attention Web: Pronoun Resolution ("Too Big")
    // =========================================================================
    {
      id: "lvl3_pronoun_big",
      levelNumber: 3,
      badge: "LVL 3A",
      title: 'Pronoun Resolution: "Too Big"',
      mode: "attention",
      objectiveDesktop: "What does IT refer to? Drag attention arcs from IT to the clue (TOO BIG) and the matching object!",
      objectiveTouch: "What does IT refer to? Drag attention arcs from IT to the clue (TOO BIG) and the matching object!",
      vocabIds: ["pronoun_resolution", "self_attention", "attention_weight"],
      conceptPopup: {
        id: "concept_pronoun",
        kicker: "New Concept Unlocked \u2022 Level 3",
        title: "Solving Pronoun Mysteries!",
        paragraphs: [
          'Short words like "it", "he", or "they" are called pronouns. They have no meaning by themselves\u2014they borrow meaning from an earlier noun.',
          `Read carefully: "The trophy didn't fit in the suitcase because IT was too big." Use Self-Attention to connect IT to both the reason clue and the exact object!`
        ],
        realWorldNote: "Real-World AI: This famous test is called a Winograd Schema\u2014a classic benchmark showing how AI uses Self-Attention for common-sense reasoning.",
        vocabIds: ["pronoun_resolution", "self_attention"]
      },
      sentenceDisplay: `"The trophy didn't fit in the suitcase because [IT] was too big."`,
      targetWordId: "tok_it_big",
      unresolvedLabel: "IT (?)",
      resolvedLabel: "IT = THE TROPHY",
      requiredClueIds: ["tok_trophy", "tok_too_big"],
      minRequiredLinks: 2,
      tokens: [
        {
          id: "tok_it_big",
          word: "IT",
          role: "target",
          nx: 0,
          ny: 0.04,
          linkFeedback: "Link IT to the reason clue and the matching noun!"
        },
        {
          id: "tok_trophy",
          word: "TROPHY",
          role: "clue",
          nx: -0.6,
          ny: -0.34,
          initialWeight: 0.92,
          linkFeedback: "Yes! The TROPHY is the object that was too big to fit inside!"
        },
        {
          id: "tok_too_big",
          word: "TOO BIG",
          role: "clue",
          nx: 0.6,
          ny: -0.34,
          initialWeight: 0.89,
          linkFeedback: `Key reason clue! Being "TOO BIG" explains why the trophy couldn't fit.`
        },
        {
          id: "tok_suitcase_trap",
          word: "SUITCASE",
          role: "trap",
          nx: -0.58,
          ny: 0.44,
          initialWeight: 0.15,
          linkFeedback: "Wait! If the SUITCASE were too big, the trophy WOULD fit easily! Try the other noun."
        },
        {
          id: "tok_fit",
          word: "DIDN'T FIT",
          role: "neutral",
          nx: 0.58,
          ny: 0.44,
          initialWeight: 0.42,
          linkFeedback: `"DIDN'T FIT" sets up the puzzle\u2014now link TOO BIG and the object that couldn't fit!`
        }
      ],
      completionSummary: "Awesome reasoning! By attending to TOO BIG and TROPHY, the Transformer resolved IT = THE TROPHY!",
      realWorldConnection: 'AI translators rely on Pronoun Resolution so languages with gendered pronouns translate "it" accurately.'
    },
    // =========================================================================
    // LEVEL 3B — Self-Attention Web: Pronoun Resolution ("Too Small")
    // =========================================================================
    {
      id: "lvl3_pronoun_small",
      levelNumber: 3,
      badge: "LVL 3B",
      title: 'Pronoun Resolution: "Too Small"',
      mode: "attention",
      objectiveDesktop: 'Notice ONE word changed: "too small"! Drag attention arcs from IT to the new clue and matching object.',
      objectiveTouch: 'Notice ONE word changed: "too small"! Drag attention arcs from IT to the new clue and matching object.',
      vocabIds: ["pronoun_resolution", "attention_weight", "self_attention"],
      sentenceDisplay: `"The trophy didn't fit in the suitcase because [IT] was too small."`,
      targetWordId: "tok_it_small",
      unresolvedLabel: "IT (?)",
      resolvedLabel: "IT = THE SUITCASE",
      requiredClueIds: ["tok_suitcase_good", "tok_too_small"],
      minRequiredLinks: 2,
      tokens: [
        {
          id: "tok_it_small",
          word: "IT",
          role: "target",
          nx: 0,
          ny: 0.04,
          linkFeedback: "One word changed! Link IT to its new contextual partners."
        },
        {
          id: "tok_suitcase_good",
          word: "SUITCASE",
          role: "clue",
          nx: -0.6,
          ny: 0.42,
          initialWeight: 0.93,
          linkFeedback: "Spot on! The SUITCASE is the container that was too small!"
        },
        {
          id: "tok_too_small",
          word: "TOO SMALL",
          role: "clue",
          nx: 0.6,
          ny: -0.34,
          initialWeight: 0.9,
          linkFeedback: 'Key clue! Changing "big" to "TOO SMALL" flips the attention arc!'
        },
        {
          id: "tok_trophy_trap",
          word: "TROPHY",
          role: "trap",
          nx: -0.6,
          ny: -0.34,
          initialWeight: 0.14,
          linkFeedback: "Hold on! If the TROPHY were too small, it would fit with lots of room to spare!"
        },
        {
          id: "tok_fit2",
          word: "DIDN'T FIT",
          role: "neutral",
          nx: 0.58,
          ny: 0.42,
          initialWeight: 0.4,
          linkFeedback: "Good context\u2014now connect TOO SMALL and the container that ran out of room!"
        }
      ],
      completionSummary: "Masterpiece! Changing just one word flipped the entire Self-Attention web from TROPHY to SUITCASE!",
      realWorldConnection: "You just practiced the exact core ideas\u2014Word Embeddings and Transformer Self-Attention\u2014that power modern AI assistants!"
    }
  ];

  // src/scenes/ConstellationScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var ConstellationScene = class extends import_phaser.default.Scene {
    audio;
    callbacks;
    bgImage;
    gridGfx;
    arcGfx;
    fxGfx;
    bounds = { cx: 640, cy: 360, halfW: 400, halfH: 200, scale: 1, isCompact: false };
    screen = "title";
    stageIndex = 0;
    stage = STAGES[0];
    score = 0;
    elapsed = 0;
    paused = false;
    modalBlockingInput = false;
    stageSolved = false;
    alertActive = false;
    keysDown = /* @__PURE__ */ new Set();
    keyboardSelectedIdx = 0;
    // Title ambient nodes
    ambientWords = [];
    // Vector Map state
    vectorAnchors = [];
    vectorDraggables = [];
    axisTexts = [];
    stageBannerText;
    driftX = 0;
    driftY = 0;
    activeDragNode = null;
    lastAlertOppositeId = null;
    // Attention Web state
    attentionTokens = [];
    attentionLinks = [];
    linkDragSource = null;
    selectedTokenForTap = null;
    pointerWorld = { x: 0, y: 0 };
    // Floating particles / celebration rings
    rings = [];
    stars = [];
    resizeHandler;
    constructor() {
      super({ key: "ConstellationScene" });
    }
    configure(audio, callbacks) {
      this.audio = audio;
      this.callbacks = callbacks;
    }
    preload() {
      this.load.image("bg_constellation", "assets/backgrounds/constellation_bg.png");
      this.load.image("orb_cyan", "assets/sprites/node_orb_cyan.png");
      this.load.image("orb_gold", "assets/sprites/node_orb_gold.png");
      this.load.image("orb_magenta", "assets/sprites/node_orb_magenta.png");
    }
    create() {
      this.ambientWords = [];
      this.vectorAnchors = [];
      this.vectorDraggables = [];
      this.axisTexts = [];
      this.attentionTokens = [];
      this.attentionLinks = [];
      this.rings = [];
      this.stars = [];
      this.activeDragNode = null;
      this.linkDragSource = null;
      this.selectedTokenForTap = null;
      this.stageSolved = false;
      this.alertActive = false;
      this.bgImage = this.add.image(0, 0, "bg_constellation").setOrigin(0.5).setDepth(0);
      this.gridGfx = this.add.graphics().setDepth(2);
      this.arcGfx = this.add.graphics().setDepth(5);
      this.fxGfx = this.add.graphics().setDepth(25);
      this.computeBounds(this.scale.width, this.scale.height);
      this.fitBackground();
      this.buildTitleAmbient();
      this.setupPointerListeners();
      this.resizeHandler = (gameSize) => {
        this.computeBounds(gameSize.width, gameSize.height);
        this.fitBackground();
        this.repositionActiveStage();
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
    }
    computeBounds(w, h) {
      const isPortrait = h > w && w < 600;
      const isCompact = w < 700 || h < 480;
      const topSafe = isPortrait ? 168 : isCompact ? 62 : 76;
      const bottomSafe = isPortrait ? 250 : isCompact ? 112 : 126;
      const sideSafe = isPortrait ? 26 : isCompact ? 42 : 74;
      const availW = Math.max(220, w - sideSafe * 2);
      const availH = Math.max(160, h - topSafe - bottomSafe);
      this.bounds = {
        cx: w * 0.5,
        cy: topSafe + availH * 0.5,
        halfW: availW * 0.48,
        halfH: availH * 0.44,
        scale: isPortrait ? Math.max(0.56, Math.min(0.78, w / 520)) : Math.max(0.62, Math.min(1.08, Math.min(w / 1180, h / 680))),
        isCompact
      };
    }
    fitBackground() {
      if (!this.bgImage) return;
      const w = this.scale.width;
      const h = this.scale.height;
      this.bgImage.setPosition(w * 0.5, h * 0.5);
      const scaleX = w / this.bgImage.width;
      const scaleY = h / this.bgImage.height;
      this.bgImage.setScale(Math.max(scaleX, scaleY));
    }
    normToWorld(nx, ny, applyDrift = false) {
      const dx = applyDrift ? this.driftX : 0;
      const dy = applyDrift ? this.driftY : 0;
      return {
        x: this.bounds.cx + (nx + dx) * this.bounds.halfW,
        y: this.bounds.cy - (ny + dy) * this.bounds.halfH
      };
    }
    worldToNorm(x, y, subtractDrift = false) {
      const dx = subtractDrift ? this.driftX : 0;
      const dy = subtractDrift ? this.driftY : 0;
      return {
        nx: (x - this.bounds.cx) / this.bounds.halfW - dx,
        ny: -(y - this.bounds.cy) / this.bounds.halfH - dy
      };
    }
    // =========================================================================
    // PUBLIC API (called by main.ts / UI / window.game)
    // =========================================================================
    showTitleScreen() {
      this.screen = "title";
      this.clearStageObjects();
      this.setAmbientVisible(true);
    }
    startStage(index, resetScore = false) {
      this.stageIndex = Math.max(0, Math.min(STAGES.length - 1, index));
      this.stage = STAGES[this.stageIndex];
      if (resetScore) {
        this.score = 0;
      }
      this.screen = "playing";
      this.stageSolved = false;
      this.alertActive = false;
      this.lastAlertOppositeId = null;
      this.driftX = 0;
      this.driftY = 0;
      this.setAmbientVisible(false);
      this.clearStageObjects();
      if (this.stage.mode === "vector") {
        this.buildVectorStage(this.stage);
        this.callbacks?.onMeterUpdate({
          label: "DISTANCE METER",
          valueText: "READY",
          percent: 0,
          statusText: "Drag a glowing word node near its semantic partner.",
          state: "neutral"
        });
      } else {
        this.buildAttentionStage(this.stage);
        this.callbacks?.onMeterUpdate({
          label: "ATTENTION WEIGHT",
          valueText: "0.00",
          percent: 0,
          statusText: "Drag an arc from the purple target word to its context clues.",
          state: "neutral"
        });
      }
      this.callbacks?.onHudUpdate(this.score, 0, this.getTotalTargets());
    }
    setPaused(p) {
      this.paused = p;
    }
    setModalOpen(open) {
      this.modalBlockingInput = open;
      if (open) {
        this.activeDragNode = null;
        this.linkDragSource = null;
        this.keysDown.clear();
      }
    }
    stepDeterministic(seconds) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps * 1e3;
      for (let i = 0; i < steps; i++) {
        this.update(this.time.now + i * dt, dt);
      }
    }
    solveCurrentStage() {
      if (this.screen !== "playing" || this.stageSolved) return;
      if (this.stage.mode === "vector") {
        for (const d of this.vectorDraggables) {
          if (!d.locked) {
            d.nx = d.def.targetNx;
            d.ny = d.def.targetNy;
            d.locked = true;
            d.orb.setTexture("orb_gold");
            this.score += 150;
            const pos = this.normToWorld(d.nx, d.ny, true);
            this.spawnBurst(pos.x, pos.y, 16765801);
          }
        }
        this.checkVectorCompletion();
      } else {
        const targetId = this.stage.targetWordId;
        for (const clueId of this.stage.requiredClueIds ?? []) {
          this.createOrBoostAttentionLink(targetId, clueId, true);
        }
      }
    }
    getGameStateSnapshot() {
      const completedCount = this.stage.mode === "vector" ? this.vectorDraggables.filter((d) => d.locked).length : this.attentionLinks.filter((l) => l.kind === "clue").length;
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        stageIndex: this.stageIndex,
        stageId: this.stage.id,
        mode: this.stage.mode,
        completedCount,
        totalTargets: this.getTotalTargets(),
        alertActive: this.alertActive,
        player: { x: Math.round(this.pointerWorld.x), y: Math.round(this.pointerWorld.y) }
      };
    }
    getCurrentStageIndex() {
      return this.stageIndex;
    }
    getScore() {
      return this.score;
    }
    getTotalTargets() {
      if (this.stage.mode === "vector") {
        return this.stage.draggables?.length ?? 0;
      }
      return this.stage.minRequiredLinks ?? 2;
    }
    // =========================================================================
    // TITLE SCREEN AMBIENT CONSTELLATION
    // =========================================================================
    buildTitleAmbient() {
      const words = ["TOKEN", "VECTOR", "QUEEN", "BANK", "RIVER", "VAULT", "CONTEXT", "ATTEND"];
      const tints = ["orb_cyan", "orb_gold", "orb_magenta"];
      const w = this.scale.width;
      const h = this.scale.height;
      words.forEach((word, i) => {
        const angle = i / words.length * Math.PI * 2;
        const rx = w * 0.36;
        const ry = h * 0.34;
        const x = w * 0.5 + Math.cos(angle) * rx;
        const y = h * 0.5 + Math.sin(angle) * ry;
        const orb = this.add.image(x, y, tints[i % tints.length]).setScale(0.24).setAlpha(0.75).setDepth(6);
        const label = this.add.text(x, y + 36, word, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: "13px",
          fontStyle: "bold",
          color: "#d9d4ff",
          backgroundColor: "rgba(18,10,44,0.68)",
          padding: { x: 7, y: 3 }
        }).setOrigin(0.5).setAlpha(0.82).setDepth(7);
        this.ambientWords.push({
          x,
          y,
          vx: Math.cos(angle + 1.3) * 14,
          vy: Math.sin(angle + 1.3) * 10,
          orb,
          label,
          phase: i * 0.9
        });
      });
    }
    setAmbientVisible(visible) {
      for (const aw of this.ambientWords) {
        aw.orb.setVisible(visible);
        aw.label.setVisible(visible);
      }
    }
    // =========================================================================
    // VECTOR MAP STAGE BUILDER
    // =========================================================================
    clearStageObjects() {
      this.gridGfx.clear();
      this.arcGfx.clear();
      this.fxGfx.clear();
      for (const a of this.vectorAnchors) a.container.destroy();
      for (const d of this.vectorDraggables) d.container.destroy();
      for (const t of this.axisTexts) t.destroy();
      for (const tok of this.attentionTokens) tok.container.destroy();
      for (const link of this.attentionLinks) link.weightBadge.destroy();
      if (this.stageBannerText) {
        this.stageBannerText.destroy();
        this.stageBannerText = void 0;
      }
      this.vectorAnchors = [];
      this.vectorDraggables = [];
      this.axisTexts = [];
      this.attentionTokens = [];
      this.attentionLinks = [];
      this.activeDragNode = null;
      this.linkDragSource = null;
      this.selectedTokenForTap = null;
    }
    buildVectorStage(stage) {
      const orbScale = 0.25 * this.bounds.scale;
      const fontSize = `${Math.max(12, Math.round(14 * this.bounds.scale))}px`;
      const axisStyle = {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: `${Math.max(11, Math.round(13 * this.bounds.scale))}px`,
        fontStyle: "bold",
        color: "#9eefff",
        backgroundColor: "rgba(16, 9, 42, 0.80)",
        padding: { x: 8, y: 3 }
      };
      const labels = [
        { text: `\u25C4 ${stage.xAxisNegative ?? "LOW"}`, key: "xNeg" },
        { text: `${stage.xAxisPositive ?? "HIGH"} \u25BA`, key: "xPos" },
        { text: `\u25B2 ${stage.yAxisPositive ?? "HIGH"}`, key: "yPos" },
        { text: `\u25BC ${stage.yAxisNegative ?? "LOW"}`, key: "yNeg" }
      ];
      for (const item of labels) {
        const txt = this.add.text(0, 0, item.text, axisStyle).setOrigin(0.5).setDepth(8);
        txt.setData("axisKey", item.key);
        this.axisTexts.push(txt);
      }
      if (stage.equationBanner) {
        this.stageBannerText = this.add.text(this.bounds.cx, this.bounds.cy - this.bounds.halfH - 18, stage.equationBanner, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: `${Math.max(14, Math.round(17 * this.bounds.scale))}px`,
          fontStyle: "bold",
          color: "#ffd369",
          backgroundColor: "rgba(20, 11, 52, 0.90)",
          padding: { x: 14, y: 5 }
        }).setOrigin(0.5).setDepth(16);
      }
      for (const anc of stage.anchors ?? []) {
        const pos = this.normToWorld(anc.nx, anc.ny, false);
        const container = this.add.container(pos.x, pos.y).setDepth(10);
        const orbKey = anc.orbTint === "gold" ? "orb_gold" : anc.orbTint === "magenta" ? "orb_magenta" : "orb_cyan";
        const orb = this.add.image(0, 0, orbKey).setScale(orbScale);
        const label = this.add.text(0, 34 * this.bounds.scale, anc.word, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize,
          fontStyle: "bold",
          color: "#ffe69a",
          backgroundColor: "rgba(18, 10, 44, 0.88)",
          padding: { x: 8, y: 3 }
        }).setOrigin(0.5);
        container.add([orb, label]);
        let tagText;
        if (anc.tag && !this.bounds.isCompact) {
          tagText = this.add.text(0, 54 * this.bounds.scale, anc.tag, {
            fontFamily: '"Varela Round", sans-serif',
            fontSize: "11px",
            color: "#b8aee0"
          }).setOrigin(0.5);
          container.add(tagText);
        }
        this.vectorAnchors.push({
          def: anc,
          container,
          orb,
          label,
          tagText,
          worldX: pos.x,
          worldY: pos.y
        });
      }
      for (const d of stage.draggables ?? []) {
        const pos = this.normToWorld(d.startNx, d.startNy, false);
        const container = this.add.container(pos.x, pos.y).setDepth(14);
        const orb = this.add.image(0, 0, "orb_cyan").setScale(orbScale * 1.06);
        const label = this.add.text(0, 35 * this.bounds.scale, d.word, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize,
          fontStyle: "bold",
          color: "#ffffff",
          backgroundColor: "rgba(22, 40, 74, 0.92)",
          padding: { x: 9, y: 3 }
        }).setOrigin(0.5);
        container.add([orb, label]);
        const hitRadius = Math.max(40, 46 * this.bounds.scale);
        container.setInteractive(
          new import_phaser.default.Geom.Circle(0, 0, hitRadius),
          import_phaser.default.Geom.Circle.Contains
        );
        if (container.input) {
          container.input.cursor = "grab";
        }
        const visual = {
          def: d,
          container,
          orb,
          label,
          nx: d.startNx,
          ny: d.startNy,
          locked: false,
          dragging: false
        };
        container.on("pointerdown", () => {
          if (this.paused || this.stageSolved || visual.locked) return;
          this.audio?.unlockAndStartBgm();
          this.audio?.playDragStart();
          this.activeDragNode = visual;
          visual.dragging = true;
          this.lastAlertOppositeId = null;
          container.setDepth(20);
          this.tweens.add({
            targets: orb,
            scale: orbScale * 1.2,
            duration: 110,
            ease: "Back.easeOut"
          });
        });
        this.vectorDraggables.push(visual);
      }
      this.positionAxisLabels();
    }
    positionAxisLabels() {
      for (const txt of this.axisTexts) {
        const key = txt.getData("axisKey");
        if (key === "xNeg") txt.setPosition(this.bounds.cx - this.bounds.halfW + 12, this.bounds.cy);
        else if (key === "xPos") txt.setPosition(this.bounds.cx + this.bounds.halfW - 12, this.bounds.cy);
        else if (key === "yPos") txt.setPosition(this.bounds.cx, this.bounds.cy - this.bounds.halfH + 10);
        else if (key === "yNeg") txt.setPosition(this.bounds.cx, this.bounds.cy + this.bounds.halfH - 10);
      }
      if (this.stageBannerText) {
        this.stageBannerText.setPosition(this.bounds.cx, this.bounds.cy - this.bounds.halfH - 24);
      }
    }
    // =========================================================================
    // ATTENTION WEB STAGE BUILDER
    // =========================================================================
    buildAttentionStage(stage) {
      const orbScale = 0.26 * this.bounds.scale;
      const fontSize = `${Math.max(12, Math.round(14 * this.bounds.scale))}px`;
      if (stage.sentenceDisplay) {
        this.stageBannerText = this.add.text(this.bounds.cx, this.bounds.cy - this.bounds.halfH - 10, stage.sentenceDisplay, {
          fontFamily: '"Varela Round", sans-serif',
          fontSize: `${Math.max(13, Math.round(16 * this.bounds.scale))}px`,
          color: "#f4f1ff",
          backgroundColor: "rgba(24, 14, 58, 0.92)",
          padding: { x: 14, y: 7 },
          align: "center",
          wordWrap: { width: Math.min(760, this.scale.width - 36) }
        }).setOrigin(0.5).setDepth(16);
      }
      for (const tok of stage.tokens ?? []) {
        const pos = this.normToWorld(tok.nx, tok.ny, false);
        const container = this.add.container(pos.x, pos.y).setDepth(tok.role === "target" ? 15 : 12);
        const isTarget = tok.role === "target";
        const orbKey = isTarget ? "orb_magenta" : "orb_cyan";
        const orb = this.add.image(0, 0, orbKey).setScale(isTarget ? orbScale * 1.24 : orbScale);
        const label = this.add.text(0, (isTarget ? 44 : 36) * this.bounds.scale, tok.word, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: isTarget ? `${Math.max(14, Math.round(16 * this.bounds.scale))}px` : fontSize,
          fontStyle: "bold",
          color: isTarget ? "#ffbffc" : "#e6f9ff",
          backgroundColor: isTarget ? "rgba(62, 16, 78, 0.94)" : "rgba(18, 12, 48, 0.90)",
          padding: { x: 10, y: 4 }
        }).setOrigin(0.5);
        container.add([orb, label]);
        let meaningBadge;
        if (isTarget) {
          meaningBadge = this.add.text(0, -48 * this.bounds.scale, stage.unresolvedLabel ?? `${tok.word} (?)`, {
            fontFamily: '"Chakra Petch", sans-serif',
            fontSize: `${Math.max(12, Math.round(14 * this.bounds.scale))}px`,
            fontStyle: "bold",
            color: "#f472ff",
            backgroundColor: "rgba(20, 8, 44, 0.94)",
            padding: { x: 10, y: 4 }
          }).setOrigin(0.5);
          container.add(meaningBadge);
        }
        const hitRadius = Math.max(42, 48 * this.bounds.scale);
        container.setInteractive(
          new import_phaser.default.Geom.Circle(0, 0, hitRadius),
          import_phaser.default.Geom.Circle.Contains
        );
        if (container.input) {
          container.input.cursor = "pointer";
        }
        const visual = {
          def: tok,
          container,
          orb,
          label,
          meaningBadge,
          worldX: pos.x,
          worldY: pos.y
        };
        container.on("pointerdown", (pointer) => {
          if (this.paused || this.modalBlockingInput || this.stageSolved) return;
          this.audio?.unlockAndStartBgm();
          this.pointerWorld.x = pointer.x;
          this.pointerWorld.y = pointer.y;
          if (this.selectedTokenForTap && this.selectedTokenForTap !== visual) {
            this.tryConnectAttentionTokens(this.selectedTokenForTap, visual);
            this.selectedTokenForTap = null;
            this.linkDragSource = null;
            return;
          }
          this.audio?.playDragStart();
          this.linkDragSource = visual;
          this.selectedTokenForTap = visual;
        });
        this.attentionTokens.push(visual);
      }
    }
    // =========================================================================
    // POINTER INPUT HANDLING (DRAG & DROP + ATTENTION ARC WEAVING)
    // =========================================================================
    setupPointerListeners() {
      const onKeyDown = (e) => {
        if (this.paused || this.modalBlockingInput || this.screen !== "playing") return;
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "w", "a", "s", "d", "W", "A", "S", "D"].includes(e.key)) {
          this.keysDown.add(e.key.toLowerCase());
        } else if (e.key === "Tab" && this.stage.mode === "vector") {
          e.preventDefault();
          const unlocked = this.vectorDraggables.filter((d) => !d.locked);
          if (unlocked.length > 0) {
            this.keyboardSelectedIdx = (this.keyboardSelectedIdx + 1) % unlocked.length;
          }
        }
      };
      const onKeyUp = (e) => {
        this.keysDown.delete(e.key.toLowerCase());
      };
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
      this.events.once("shutdown", () => {
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
      });
      this.input.on("pointermove", (pointer) => {
        this.pointerWorld.x = pointer.x;
        this.pointerWorld.y = pointer.y;
        if (this.modalBlockingInput) return;
        if (this.activeDragNode && this.stage.mode === "vector") {
          const clampedX = import_phaser.default.Math.Clamp(pointer.x, this.bounds.cx - this.bounds.halfW, this.bounds.cx + this.bounds.halfW);
          const clampedY = import_phaser.default.Math.Clamp(pointer.y, this.bounds.cy - this.bounds.halfH, this.bounds.cy + this.bounds.halfH);
          const norm = this.worldToNorm(clampedX, clampedY, true);
          this.activeDragNode.nx = import_phaser.default.Math.Clamp(norm.nx, -0.94, 0.94);
          this.activeDragNode.ny = import_phaser.default.Math.Clamp(norm.ny, -0.92, 0.92);
          this.evaluateDraggedVectorNode(this.activeDragNode);
        }
      });
      this.input.on("pointerup", (pointer) => {
        this.pointerWorld.x = pointer.x;
        this.pointerWorld.y = pointer.y;
        if (this.activeDragNode && this.stage.mode === "vector") {
          const node = this.activeDragNode;
          node.dragging = false;
          this.activeDragNode = null;
          node.container.setDepth(14);
          this.tweens.add({
            targets: node.orb,
            scale: 0.25 * this.bounds.scale * 1.06,
            duration: 120
          });
          const dist = import_phaser.default.Math.Distance.Between(node.nx, node.ny, node.def.targetNx, node.def.targetNy);
          if (dist <= node.def.targetRadius) {
            node.nx = node.def.targetNx;
            node.ny = node.def.targetNy;
            node.locked = true;
            node.orb.setTexture("orb_gold");
            node.label.setColor("#ffe69a");
            this.score += 150;
            this.alertActive = false;
            this.audio?.playChime(1 + this.vectorDraggables.filter((d) => d.locked).length * 0.08);
            const pos = this.normToWorld(node.nx, node.ny, true);
            this.spawnBurst(pos.x, pos.y, 6220543);
            this.callbacks?.onToast(`\u2726 ${node.def.successNote}`);
            this.callbacks?.onMeterUpdate({
              label: "DISTANCE METER",
              valueText: "LOCKED \u2713",
              percent: 100,
              statusText: node.def.successNote,
              state: "aligned"
            });
            this.checkVectorCompletion();
          } else {
            this.evaluateDraggedVectorNode(node);
          }
          return;
        }
        if (this.linkDragSource && this.stage.mode === "attention") {
          const src = this.linkDragSource;
          const dropTarget = this.findAttentionTokenAt(pointer.x, pointer.y, src);
          if (dropTarget) {
            this.tryConnectAttentionTokens(src, dropTarget);
            this.selectedTokenForTap = null;
          }
          this.linkDragSource = null;
        }
      });
    }
    evaluateDraggedVectorNode(node) {
      const distTarget = import_phaser.default.Math.Distance.Between(node.nx, node.ny, node.def.targetNx, node.def.targetNy);
      const oppAnchor = this.vectorAnchors.find((a) => a.def.id === node.def.oppositeId);
      const distOpposite = oppAnchor ? import_phaser.default.Math.Distance.Between(node.nx, node.ny, oppAnchor.def.nx, oppAnchor.def.ny) : 99;
      if (distOpposite < 0.48 && distOpposite < distTarget) {
        this.alertActive = true;
        if (this.lastAlertOppositeId !== node.def.oppositeId) {
          this.lastAlertOppositeId = node.def.oppositeId;
          this.audio?.playAlertRed();
        }
        this.callbacks?.onMeterUpdate({
          label: "DISTANCE METER",
          valueText: "OPPOSITE!",
          percent: 95,
          statusText: node.def.oppositeReason,
          state: "alert"
        });
      } else if (distTarget <= node.def.targetRadius) {
        this.alertActive = false;
        this.lastAlertOppositeId = null;
        const pct = Math.round(import_phaser.default.Math.Clamp((1 - distTarget / 1.4) * 100, 75, 99));
        this.callbacks?.onMeterUpdate({
          label: "DISTANCE METER",
          valueText: `${pct}% MATCH`,
          percent: pct,
          statusText: `Release to lock ${node.def.word} near ${node.def.partnerWord}!`,
          state: "aligned"
        });
      } else {
        this.alertActive = false;
        this.lastAlertOppositeId = null;
        const pct = Math.round(import_phaser.default.Math.Clamp((1 - distTarget / 1.65) * 100, 10, 74));
        this.callbacks?.onMeterUpdate({
          label: "DISTANCE METER",
          valueText: `${pct}% CLOSE`,
          percent: pct,
          statusText: `Move ${node.def.word} closer to its synonym partner.`,
          state: "neutral"
        });
      }
    }
    checkVectorCompletion() {
      const completed = this.vectorDraggables.filter((d) => d.locked).length;
      const total = this.vectorDraggables.length;
      this.callbacks?.onHudUpdate(this.score, completed, total);
      if (completed >= total && !this.stageSolved) {
        this.stageSolved = true;
        if (this.stageBannerText && this.stage.id === "lvl1_vector_math") {
          this.stageBannerText.setText("KING  \u2212  MAN  +  WOMAN  =  QUEEN \u2726");
        }
        this.audio?.playChord();
        this.time.delayedCall(950, () => {
          if (this.screen === "playing") {
            this.audio?.playLevelComplete();
            this.callbacks?.onStageComplete(this.stage, this.score);
          }
        });
      }
    }
    findAttentionTokenAt(x, y, exclude) {
      const snapRadius = Math.max(54, 60 * this.bounds.scale);
      let best = null;
      let bestDist = snapRadius;
      for (const tok of this.attentionTokens) {
        if (tok === exclude) continue;
        const d = import_phaser.default.Math.Distance.Between(x, y, tok.worldX, tok.worldY);
        if (d < bestDist) {
          bestDist = d;
          best = tok;
        }
      }
      return best;
    }
    tryConnectAttentionTokens(a, b) {
      const targetId = this.stage.targetWordId;
      if (!targetId) return;
      if (a.def.id !== targetId && b.def.id !== targetId) {
        this.audio?.playLinkWhoosh();
        this.callbacks?.onToast(`Connect arcs to the purple target word (${this.stage.tokens?.find((t) => t.id === targetId)?.word})!`);
        return;
      }
      const other = a.def.id === targetId ? b : a;
      this.createOrBoostAttentionLink(targetId, other.def.id, false);
    }
    createOrBoostAttentionLink(targetId, otherId, silentBoost) {
      const otherTok = this.attentionTokens.find((t) => t.def.id === otherId);
      const targetTok = this.attentionTokens.find((t) => t.def.id === targetId);
      if (!otherTok || !targetTok) return;
      const existing = this.attentionLinks.find(
        (l) => l.fromId === targetId && l.toId === otherId || l.fromId === otherId && l.toId === targetId
      );
      if (otherTok.def.role === "trap") {
        this.alertActive = true;
        this.audio?.playAlertRed();
        if (!existing) {
          const badge = this.add.text(0, 0, "0.12", {
            fontFamily: '"Chakra Petch", sans-serif',
            fontSize: "12px",
            fontStyle: "bold",
            color: "#ffb4c5",
            backgroundColor: "rgba(84, 14, 38, 0.92)",
            padding: { x: 6, y: 2 }
          }).setOrigin(0.5).setDepth(18);
          this.attentionLinks.push({
            fromId: targetId,
            toId: otherId,
            weight: otherTok.def.initialWeight ?? 0.14,
            kind: "trap",
            pulsePhase: 0,
            weightBadge: badge,
            expiresAt: this.elapsed + 1.8
          });
        } else {
          existing.expiresAt = this.elapsed + 1.8;
        }
        this.callbacks?.onMeterUpdate({
          label: "ATTENTION WEIGHT",
          valueText: "LOW (0.14)",
          percent: 16,
          statusText: otherTok.def.linkFeedback,
          state: "alert"
        });
        this.callbacks?.onToast(otherTok.def.linkFeedback);
        return;
      }
      if (otherTok.def.role === "neutral") {
        this.alertActive = false;
        this.audio?.playLinkWhoosh();
        if (!existing) {
          const badge = this.add.text(0, 0, (otherTok.def.initialWeight ?? 0.3).toFixed(2), {
            fontFamily: '"Chakra Petch", sans-serif',
            fontSize: "12px",
            fontStyle: "bold",
            color: "#c9c0e8",
            backgroundColor: "rgba(30, 20, 68, 0.90)",
            padding: { x: 6, y: 2 }
          }).setOrigin(0.5).setDepth(18);
          this.attentionLinks.push({
            fromId: targetId,
            toId: otherId,
            weight: otherTok.def.initialWeight ?? 0.3,
            kind: "neutral",
            pulsePhase: 0,
            weightBadge: badge
          });
        }
        this.callbacks?.onMeterUpdate({
          label: "ATTENTION WEIGHT",
          valueText: `${(otherTok.def.initialWeight ?? 0.3).toFixed(2)} WEAK`,
          percent: 32,
          statusText: otherTok.def.linkFeedback,
          state: "neutral"
        });
        return;
      }
      this.alertActive = false;
      if (existing) {
        existing.weight = Math.min(0.99, Number((existing.weight + 0.06).toFixed(2)));
        existing.weightBadge.setText(existing.weight.toFixed(2));
        if (!silentBoost) {
          this.audio?.playChime(1.18);
          this.spawnBurst(otherTok.worldX, otherTok.worldY, 16765801);
          this.callbacks?.onToast(`Boosted Attention Weight on ${otherTok.def.word} \u2192 ${existing.weight.toFixed(2)}!`);
        }
      } else {
        const w = otherTok.def.initialWeight ?? 0.86;
        const badge = this.add.text(0, 0, w.toFixed(2), {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: "13px",
          fontStyle: "bold",
          color: "#160c2e",
          backgroundColor: "#ffd369",
          padding: { x: 7, y: 2 }
        }).setOrigin(0.5).setDepth(18);
        this.attentionLinks.push({
          fromId: targetId,
          toId: otherId,
          weight: w,
          kind: "clue",
          pulsePhase: 0,
          weightBadge: badge
        });
        otherTok.orb.setTexture("orb_gold");
        otherTok.label.setColor("#ffe69a");
        this.score += 175;
        if (!silentBoost) {
          this.audio?.playChime(1 + this.attentionLinks.filter((l) => l.kind === "clue").length * 0.1);
        }
        this.spawnBurst(otherTok.worldX, otherTok.worldY, 6220543);
        this.spawnBurst(targetTok.worldX, targetTok.worldY, 16765801);
      }
      const clueLinks = this.attentionLinks.filter((l) => l.kind === "clue");
      const avgWeight = clueLinks.reduce((acc, l) => acc + l.weight, 0) / Math.max(1, clueLinks.length);
      const required = this.stage.minRequiredLinks ?? 2;
      this.callbacks?.onHudUpdate(this.score, Math.min(clueLinks.length, required), required);
      this.callbacks?.onMeterUpdate({
        label: "ATTENTION WEIGHT",
        valueText: `${avgWeight.toFixed(2)} HIGH`,
        percent: Math.round(avgWeight * 100),
        statusText: otherTok.def.linkFeedback,
        state: "aligned"
      });
      if (clueLinks.length >= required && !this.stageSolved) {
        this.stageSolved = true;
        targetTok.orb.setTexture("orb_gold");
        targetTok.label.setColor("#ffe69a");
        if (targetTok.meaningBadge) {
          targetTok.meaningBadge.setText(`\u2726 ${this.stage.resolvedLabel ?? "RESOLVED"}`);
          targetTok.meaningBadge.setColor("#160c2e");
          targetTok.meaningBadge.setBackgroundColor("#ffd369");
        }
        this.spawnBurst(targetTok.worldX, targetTok.worldY, 16765801);
        this.audio?.playChord();
        this.callbacks?.onToast(`\u2726 Context Decoded: ${this.stage.resolvedLabel}`);
        this.time.delayedCall(1100, () => {
          if (this.screen === "playing") {
            this.audio?.playLevelComplete();
            this.callbacks?.onStageComplete(this.stage, this.score);
          }
        });
      }
    }
    spawnBurst(x, y, color) {
      this.rings.push({ x, y, r: 14, maxR: 86 * this.bounds.scale, color, alpha: 0.95 });
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * Math.PI * 2 + Math.random() * 0.25;
        const speed = 55 + Math.random() * 95;
        this.stars.push({
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.3,
          color: i % 2 === 0 ? color : 16777215,
          size: 2.5 + Math.random() * 2.5
        });
      }
    }
    repositionActiveStage() {
      if (this.screen !== "playing") return;
      if (this.stage.mode === "vector") {
        this.positionAxisLabels();
      } else if (this.stageBannerText) {
        this.stageBannerText.setPosition(this.bounds.cx, this.bounds.cy - this.bounds.halfH - 10);
        this.stageBannerText.setWordWrapWidth(Math.min(760, this.scale.width - 36));
      }
    }
    // =========================================================================
    // MAIN 60 FPS UPDATE LOOP
    // =========================================================================
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      if (!this.paused) {
        this.elapsed += dt;
      }
      this.gridGfx.clear();
      this.arcGfx.clear();
      this.fxGfx.clear();
      if (this.screen === "title") {
        this.updateTitleAmbient(dt);
      } else if (this.screen === "playing") {
        if (this.stage.mode === "vector") {
          this.applyKeyboardVectorMove(dt);
          this.updateVectorMap();
        } else {
          this.updateAttentionWeb(dt);
        }
      }
      this.updateParticles(dt);
    }
    updateTitleAmbient(dt) {
      const w = this.scale.width;
      const h = this.scale.height;
      for (const aw of this.ambientWords) {
        aw.x += aw.vx * dt;
        aw.y += aw.vy * dt;
        if (aw.x < 60 || aw.x > w - 60) aw.vx *= -1;
        if (aw.y < 60 || aw.y > h - 60) aw.vy *= -1;
        const bob = Math.sin(this.elapsed * 1.4 + aw.phase) * 4;
        aw.orb.setPosition(aw.x, aw.y + bob);
        aw.label.setPosition(aw.x, aw.y + bob + 36);
      }
      for (let i = 0; i < this.ambientWords.length; i++) {
        for (let j = i + 1; j < this.ambientWords.length; j++) {
          const a = this.ambientWords[i];
          const b = this.ambientWords[j];
          const d = import_phaser.default.Math.Distance.Between(a.x, a.y, b.x, b.y);
          if (d < Math.min(w, h) * 0.45) {
            const alpha = (1 - d / (Math.min(w, h) * 0.45)) * 0.35;
            const color = (i + j) % 3 === 0 ? 6220543 : (i + j) % 3 === 1 ? 16765801 : 16020223;
            this.arcGfx.lineStyle(2, color, alpha);
            this.arcGfx.lineBetween(a.orb.x, a.orb.y, b.orb.x, b.orb.y);
          }
        }
      }
    }
    applyKeyboardVectorMove(dt) {
      if (this.modalBlockingInput || this.stageSolved || this.keysDown.size === 0) return;
      const unlocked = this.vectorDraggables.filter((d) => !d.locked);
      if (unlocked.length === 0) return;
      const node = unlocked[this.keyboardSelectedIdx % unlocked.length];
      let dx = 0;
      let dy = 0;
      if (this.keysDown.has("arrowleft") || this.keysDown.has("a")) dx -= 1;
      if (this.keysDown.has("arrowright") || this.keysDown.has("d")) dx += 1;
      if (this.keysDown.has("arrowup") || this.keysDown.has("w")) dy += 1;
      if (this.keysDown.has("arrowdown") || this.keysDown.has("s")) dy -= 1;
      if (dx === 0 && dy === 0) return;
      const speed = 0.72;
      node.nx = import_phaser.default.Math.Clamp(node.nx + dx * speed * dt, -0.92, 0.92);
      node.ny = import_phaser.default.Math.Clamp(node.ny + dy * speed * dt, -0.9, 0.9);
      const pos = this.normToWorld(node.nx, node.ny, true);
      this.pointerWorld.x = pos.x;
      this.pointerWorld.y = pos.y;
      this.evaluateDraggedVectorNode(node);
      const dist = import_phaser.default.Math.Distance.Between(node.nx, node.ny, node.def.targetNx, node.def.targetNy);
      if (dist <= node.def.targetRadius * 0.8) {
        node.nx = node.def.targetNx;
        node.ny = node.def.targetNy;
        node.locked = true;
        node.orb.setTexture("orb_gold");
        node.label.setColor("#ffe69a");
        this.score += 150;
        this.audio?.playChime(1.05);
        this.spawnBurst(pos.x, pos.y, 6220543);
        this.callbacks?.onToast(`\u2726 ${node.def.successNote}`);
        this.checkVectorCompletion();
      }
    }
    updateVectorMap() {
      const amp = this.stage.driftAmplitude ?? 0.05;
      const spd = this.stage.driftSpeed ?? 0.5;
      this.driftX = Math.sin(this.elapsed * spd) * amp;
      this.driftY = Math.cos(this.elapsed * spd * 0.78) * amp * 0.85;
      const { cx, cy, halfW, halfH } = this.bounds;
      const left = cx - halfW;
      const right = cx + halfW;
      const top = cy - halfH;
      const bottom = cy + halfH;
      this.gridGfx.fillStyle(1248046, 0.45);
      this.gridGfx.fillRoundedRect(left, top, halfW * 2, halfH * 2, 18);
      this.gridGfx.lineStyle(1.5, 6220543, 0.28);
      this.gridGfx.strokeRoundedRect(left, top, halfW * 2, halfH * 2, 18);
      const steps = 6;
      for (let i = -steps; i <= steps; i++) {
        const nx = i / steps + this.driftX;
        if (nx > -0.98 && nx < 0.98) {
          const gx = cx + nx * halfW;
          const isMain = i === 0;
          this.gridGfx.lineStyle(isMain ? 2 : 1, isMain ? 6220543 : 8808703, isMain ? 0.42 : 0.16);
          this.gridGfx.lineBetween(gx, top + 6, gx, bottom - 6);
        }
        const ny = i / steps + this.driftY;
        if (ny > -0.98 && ny < 0.98) {
          const gy = cy - ny * halfH;
          const isMain = i === 0;
          this.gridGfx.lineStyle(isMain ? 2 : 1, isMain ? 6220543 : 8808703, isMain ? 0.42 : 0.16);
          this.gridGfx.lineBetween(left + 6, gy, right - 6, gy);
        }
      }
      for (const a of this.vectorAnchors) {
        const p = this.normToWorld(a.def.nx, a.def.ny, true);
        a.worldX = p.x;
        a.worldY = p.y;
        a.container.setPosition(p.x, p.y);
      }
      for (const arrow of this.stage.vectorArrows ?? []) {
        const fromAnc = this.vectorAnchors.find((a) => a.def.id === arrow.fromAnchorId);
        if (!fromAnc) continue;
        let toPos = null;
        if (arrow.toAnchorId) {
          const toAnc = this.vectorAnchors.find((a) => a.def.id === arrow.toAnchorId);
          if (toAnc) toPos = { x: toAnc.worldX, y: toAnc.worldY };
        } else if (arrow.toTargetNodeId) {
          const drag = this.vectorDraggables.find((d) => d.def.id === arrow.toTargetNodeId);
          if (drag) toPos = this.normToWorld(drag.def.targetNx, drag.def.targetNy, true);
        }
        if (!toPos) continue;
        this.drawGlowArrow(fromAnc.worldX, fromAnc.worldY, toPos.x, toPos.y, arrow.color, 0.55);
      }
      for (const d of this.vectorDraggables) {
        const targetPos = this.normToWorld(d.def.targetNx, d.def.targetNy, true);
        const pos = this.normToWorld(d.nx, d.ny, true);
        d.container.setPosition(pos.x, pos.y);
        if (!d.locked) {
          const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.2);
          const haloRadius = (d.dragging ? 34 : 26) * this.bounds.scale;
          this.arcGfx.lineStyle(2, d.dragging ? 6091432 : 16765801, d.dragging ? 0.65 : 0.25 + pulse * 0.15);
          this.arcGfx.strokeCircle(targetPos.x, targetPos.y, haloRadius);
          if (d.dragging) {
            const opp = this.vectorAnchors.find((a) => a.def.id === d.def.oppositeId);
            const distTarget = import_phaser.default.Math.Distance.Between(d.nx, d.ny, d.def.targetNx, d.def.targetNy);
            const distOpp = opp ? import_phaser.default.Math.Distance.Between(d.nx, d.ny, opp.def.nx, opp.def.ny) : 99;
            if (opp && distOpp < 0.48 && distOpp < distTarget) {
              const redPulse = 0.6 + 0.4 * Math.sin(this.elapsed * 10);
              this.arcGfx.lineStyle(4, 16729967, redPulse);
              this.arcGfx.strokeCircle(opp.worldX, opp.worldY, 44 * this.bounds.scale);
              this.arcGfx.lineStyle(3, 16729967, 0.85);
              this.arcGfx.lineBetween(pos.x, pos.y, opp.worldX, opp.worldY);
            } else {
              const partner = this.vectorAnchors.find((a) => a.def.id === d.def.partnerId);
              if (partner) {
                const color = distTarget <= d.def.targetRadius ? 6091432 : 6220543;
                this.arcGfx.lineStyle(2.5, color, 0.55);
                this.arcGfx.lineBetween(pos.x, pos.y, partner.worldX, partner.worldY);
              }
            }
          }
        } else {
          const partner = this.vectorAnchors.find((a) => a.def.id === d.def.partnerId);
          if (partner) {
            this.drawPulsingCurve(pos.x, pos.y, partner.worldX, partner.worldY, 16765801, 0.9, 1);
          }
        }
      }
    }
    updateAttentionWeb(dt) {
      const { cx, cy, halfW, halfH } = this.bounds;
      this.gridGfx.lineStyle(1.5, 8808703, 0.22);
      this.gridGfx.strokeEllipse(cx, cy, halfW * 1.78, halfH * 1.65);
      this.gridGfx.lineStyle(1, 6220543, 0.14);
      this.gridGfx.strokeEllipse(cx, cy, halfW * 1.15, halfH * 1.05);
      for (let i = 0; i < this.attentionTokens.length; i++) {
        const tok = this.attentionTokens[i];
        const base = this.normToWorld(tok.def.nx, tok.def.ny, false);
        const bob = Math.sin(this.elapsed * 1.9 + i * 1.1) * 3.5;
        tok.worldX = base.x;
        tok.worldY = base.y + bob;
        tok.container.setPosition(tok.worldX, tok.worldY);
        if (this.selectedTokenForTap === tok || this.linkDragSource === tok) {
          this.arcGfx.lineStyle(3, 6220543, 0.85);
          this.arcGfx.strokeCircle(tok.worldX, tok.worldY, 42 * this.bounds.scale);
        }
      }
      if (this.linkDragSource) {
        this.drawPulsingCurve(
          this.linkDragSource.worldX,
          this.linkDragSource.worldY,
          this.pointerWorld.x,
          this.pointerWorld.y,
          6220543,
          0.85,
          0.75
        );
      }
      for (let i = this.attentionLinks.length - 1; i >= 0; i--) {
        const link = this.attentionLinks[i];
        if (link.expiresAt !== void 0 && this.elapsed >= link.expiresAt) {
          link.weightBadge.destroy();
          this.attentionLinks.splice(i, 1);
          continue;
        }
        const fromTok = this.attentionTokens.find((t) => t.def.id === link.fromId);
        const toTok = this.attentionTokens.find((t) => t.def.id === link.toId);
        if (!fromTok || !toTok) continue;
        link.pulsePhase += dt * (1.2 + link.weight * 1.4);
        const color = link.kind === "trap" ? 16729967 : link.kind === "neutral" ? 10193888 : this.stageSolved ? 16765801 : 6220543;
        const mid = this.drawPulsingCurve(
          fromTok.worldX,
          fromTok.worldY,
          toTok.worldX,
          toTok.worldY,
          color,
          link.kind === "trap" ? 0.85 : 0.45 + link.weight * 0.55,
          link.weight
        );
        link.weightBadge.setPosition(mid.x, mid.y);
      }
    }
    drawGlowArrow(x1, y1, x2, y2, color, alpha) {
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const pad = 34 * this.bounds.scale;
      const sx = x1 + Math.cos(angle) * pad;
      const sy = y1 + Math.sin(angle) * pad;
      const ex = x2 - Math.cos(angle) * pad;
      const ey = y2 - Math.sin(angle) * pad;
      this.arcGfx.lineStyle(5, color, alpha * 0.25);
      this.arcGfx.lineBetween(sx, sy, ex, ey);
      this.arcGfx.lineStyle(2.2, color, alpha);
      this.arcGfx.lineBetween(sx, sy, ex, ey);
      const headLen = 11 * this.bounds.scale;
      this.arcGfx.fillStyle(color, alpha);
      this.arcGfx.fillTriangle(
        ex,
        ey,
        ex - headLen * Math.cos(angle - 0.45),
        ey - headLen * Math.sin(angle - 0.45),
        ex - headLen * Math.cos(angle + 0.45),
        ey - headLen * Math.sin(angle + 0.45)
      );
    }
    drawPulsingCurve(x1, y1, x2, y2, color, alpha, weight) {
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.max(1, Math.hypot(dx, dy));
      const curveOffset = Math.min(48, len * 0.18);
      const cpx = mx - dy / len * curveOffset;
      const cpy = my + dx / len * curveOffset;
      const curve = new import_phaser.default.Curves.QuadraticBezier(
        new import_phaser.default.Math.Vector2(x1, y1),
        new import_phaser.default.Math.Vector2(cpx, cpy),
        new import_phaser.default.Math.Vector2(x2, y2)
      );
      const thickness = 2 + weight * 3.5;
      this.arcGfx.lineStyle(thickness + 5, color, alpha * 0.22);
      curve.draw(this.arcGfx, 24);
      this.arcGfx.lineStyle(thickness, color, alpha);
      curve.draw(this.arcGfx, 24);
      const t = this.elapsed * (0.45 + weight * 0.5) % 1;
      const pt = curve.getPoint(t);
      this.arcGfx.fillStyle(16777215, 0.92);
      this.arcGfx.fillCircle(pt.x, pt.y, 3 + weight * 2.5);
      const midPt = curve.getPoint(0.5);
      return { x: midPt.x, y: midPt.y };
    }
    updateParticles(dt) {
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const ring = this.rings[i];
        ring.r += (ring.maxR - ring.r) * Math.min(1, dt * 6.5) + dt * 32;
        ring.alpha -= dt * 1.45;
        if (ring.alpha <= 0) {
          this.rings.splice(i, 1);
          continue;
        }
        this.fxGfx.lineStyle(3, ring.color, ring.alpha);
        this.fxGfx.strokeCircle(ring.x, ring.y, ring.r);
      }
      for (let i = this.stars.length - 1; i >= 0; i--) {
        const s = this.stars[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          this.stars.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.95;
        s.vy *= 0.95;
        const alpha = 1 - s.life / s.maxLife;
        this.fxGfx.fillStyle(s.color, alpha);
        this.fxGfx.fillCircle(s.x, s.y, s.size * alpha);
      }
    }
  };

  // src/storage.ts
  var SAVE_KEY = "aww_progress_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    tutorialSeen: false,
    unlockedStageIndex: 0,
    completedStages: [],
    bestScore: 0,
    seenConcepts: []
  };
  async function hydrateSave() {
    const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_SAVE, completedStages: [], seenConcepts: [] };
    }
    return {
      schemaVersion: 1,
      tutorialSeen: Boolean(raw.tutorialSeen),
      unlockedStageIndex: Number.isFinite(raw.unlockedStageIndex) ? Math.max(0, Math.min(5, Math.floor(raw.unlockedStageIndex))) : 0,
      completedStages: Array.isArray(raw.completedStages) ? raw.completedStages.filter((x) => typeof x === "string") : [],
      bestScore: Number.isFinite(raw.bestScore) ? Math.max(0, raw.bestScore) : 0,
      seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts.filter((x) => typeof x === "string") : []
    };
  }
  async function persistSave(data) {
    try {
      await saveState(SAVE_KEY, data);
    } catch {
    }
  }
  function attachAutoSave(getSnapshot) {
    return registerAutoSave(() => getSnapshot(), {
      intervalMs: 12e3,
      key: SAVE_KEY
    });
  }

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/glossary.ts
  var GLOSSARY = {
    token: {
      id: "token",
      term: "Token",
      plainDefinition: "A single piece of text\u2014usually a word or part of a word\u2014that an AI breaks a sentence into before reading it.",
      example: 'Example: "muddy bank" splits into the tokens ["muddy", "bank"].'
    },
    vector_embedding: {
      id: "vector_embedding",
      term: "Vector Embedding",
      plainDefinition: "A set of coordinates (like a map address) that represents a word's meaning. Words with similar meanings live close together!",
      example: 'Example: "frost" and "ice" sit right next to each other on the map.'
    },
    semantic_distance: {
      id: "semantic_distance",
      term: "Semantic Distance",
      plainDefinition: "How far apart two words are on a meaning map. Short distance = synonyms; far apart = opposites or unrelated ideas.",
      example: 'Example: "blaze" is close to "sun" and far from "ice".'
    },
    vector_math: {
      id: "vector_math",
      term: "Vector Math",
      plainDefinition: "Adding or subtracting word coordinates to find analogies\u2014like stepping from one word to another along a shared direction.",
      example: "Classic AI formula: King \u2212 Man + Woman = Queen!"
    },
    self_attention: {
      id: "self_attention",
      term: "Self-Attention",
      plainDefinition: "A spotlight system inside modern AI that lets every word look at the other words in a sentence to gather context clues.",
      example: 'Example: "bank" pays attention to "river" and "boat" to know it means a shoreline.'
    },
    attention_weight: {
      id: "attention_weight",
      term: "Attention Weight",
      plainDefinition: "A score from 0.0 to 1.0 showing how strongly one word focuses on another clue word when figuring out meaning.",
      example: 'Example: A 0.90 link from "it" to "trophy" means the AI is 90% focused on "trophy".'
    },
    polysemy: {
      id: "polysemy",
      term: "Polysemy",
      plainDefinition: "When one spelled word has two or more different meanings depending on the sentence around it.",
      example: 'Example: "bank" (river edge vs. money vault) or "bat" (animal vs. baseball bat).'
    },
    pronoun_resolution: {
      id: "pronoun_resolution",
      term: "Pronoun Resolution",
      plainDefinition: 'Figuring out which earlier person or thing a shortcut word like "it", "she", or "they" is pointing back to.',
      example: 'Example: Changing "too big" to "too small" flips what "it" refers to!'
    }
  };
  var GLOSSARY_LIST = Object.values(GLOSSARY);

  // src/ui/UIManager.ts
  var UIManager = class extends eventemitter3_default {
    titleScreen = document.getElementById("title-screen");
    titleLevelPills = document.getElementById("title-level-pills");
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    hudLevelTag = document.getElementById("hud-level-tag");
    hudStageName = document.getElementById("hud-stage-name");
    hudScore = document.getElementById("hud-score");
    hudProgress = document.getElementById("hud-progress");
    hudObjectiveText = document.getElementById("hud-objective-text");
    hudVocabRow = document.getElementById("hud-vocab-row");
    meterCard = document.getElementById("meter-card");
    meterLabel = document.getElementById("meter-label");
    meterValue = document.getElementById("meter-value");
    meterFill = document.getElementById("meter-fill");
    meterStatus = document.getElementById("meter-status");
    modalBackdrop = document.getElementById("modal-backdrop");
    modalCard = document.getElementById("modal-card");
    vocabPopover = document.getElementById("vocab-popover");
    vocabPopTerm = document.getElementById("vocab-pop-term");
    vocabPopDef = document.getElementById("vocab-pop-def");
    vocabPopEx = document.getElementById("vocab-pop-ex");
    toastBanner = document.getElementById("toast-banner");
    btnMute = document.getElementById("btn-mute");
    toastTimer = null;
    tutorialStepIndex = 0;
    isTouch = false;
    hudActive = false;
    constructor() {
      super();
      this.isTouch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.bindStaticButtons();
    }
    bindStaticButtons() {
      document.getElementById("btn-start")?.addEventListener("click", () => {
        this.emit("uiClick");
        this.emit("startMission");
      });
      document.getElementById("btn-title-glossary")?.addEventListener("click", () => {
        this.emit("uiClick");
        this.showGlossaryModal();
      });
      document.getElementById("btn-home")?.addEventListener("click", () => {
        this.emit("uiClick");
        this.hideVocabPopover();
        this.closeModal();
        this.emit("goHome");
      });
      document.getElementById("btn-glossary")?.addEventListener("click", () => {
        this.emit("uiClick");
        this.showGlossaryModal();
      });
      document.getElementById("btn-help")?.addEventListener("click", () => {
        this.emit("uiClick");
        this.showTutorial(0);
      });
      this.btnMute?.addEventListener("click", () => {
        this.emit("toggleMute");
      });
      document.getElementById("btn-close-vocab-pop")?.addEventListener("click", () => {
        this.emit("uiClick");
        this.hideVocabPopover();
      });
      this.modalBackdrop?.addEventListener("click", (e) => {
        if (e.target === this.modalBackdrop) {
          if (this.modalCard.dataset.kind === "glossary") {
            this.closeModal();
          }
        }
      });
      window.addEventListener("keydown", (e) => {
        if (!this.isModalOpen()) return;
        if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
          const kind = this.modalCard.dataset.kind;
          if (kind === "tutorial") {
            e.preventDefault();
            this.closeModal();
            this.emit("tutorialClosed");
          } else if (kind === "concept") {
            e.preventDefault();
            this.closeModal();
            this.emit("conceptClosed");
          } else if (kind === "glossary") {
            e.preventDefault();
            this.closeModal();
          }
        }
      });
    }
    setMutedIcon(muted) {
      if (this.btnMute) {
        this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      }
    }
    showTitle(save) {
      this.hudActive = false;
      this.titleScreen.classList.remove("hidden");
      this.hudTop.classList.add("hidden");
      this.hudBottom.classList.add("hidden");
      this.hideVocabPopover();
      this.closeModal();
      this.renderLevelPills(save);
    }
    renderLevelPills(save) {
      this.titleLevelPills.innerHTML = "";
      const groups = [
        { label: "1. Vector Map", stageIndex: 0 },
        { label: "2. Vector Math", stageIndex: 1 },
        { label: '3. Polysemy ("Bank")', stageIndex: 2 },
        { label: '4. Pronouns ("It")', stageIndex: 4 }
      ];
      for (const g of groups) {
        const btn = document.createElement("button");
        btn.className = "level-pill";
        const done = save.completedStages.includes(STAGES[g.stageIndex].id);
        btn.textContent = `${done ? "\u2605 " : ""}${g.label}`;
        btn.addEventListener("click", () => {
          this.emit("uiClick");
          this.emit("selectStage", g.stageIndex);
        });
        this.titleLevelPills.appendChild(btn);
      }
    }
    showGameplayHud(stage, score, completed, total) {
      this.hudActive = true;
      this.titleScreen.classList.add("hidden");
      this.hudTop.classList.remove("hidden");
      this.hudBottom.classList.remove("hidden");
      this.hudLevelTag.textContent = stage.badge;
      this.hudStageName.textContent = stage.title;
      this.hudScore.textContent = String(score);
      this.hudProgress.textContent = `${completed} / ${total}`;
      this.hudObjectiveText.textContent = this.isTouch ? stage.objectiveTouch : stage.objectiveDesktop;
      this.hudVocabRow.innerHTML = "";
      for (const vid of stage.vocabIds) {
        const entry = GLOSSARY[vid];
        if (!entry) continue;
        const chip = document.createElement("button");
        chip.className = "vocab-chip";
        chip.textContent = `\u2726 ${entry.term}`;
        chip.title = `Learn what "${entry.term}" means`;
        chip.addEventListener("click", () => {
          this.emit("uiClick");
          this.showVocabPopover(vid);
        });
        this.hudVocabRow.appendChild(chip);
      }
    }
    updateScoreAndProgress(score, completed, total) {
      this.hudScore.textContent = String(score);
      this.hudProgress.textContent = `${completed} / ${total}`;
    }
    updateMeter(payload) {
      this.meterLabel.textContent = payload.label;
      this.meterValue.textContent = payload.valueText;
      this.meterFill.style.width = `${Math.max(0, Math.min(100, payload.percent))}%`;
      this.meterStatus.textContent = payload.statusText;
      this.meterCard.classList.remove("alert-red", "aligned-green");
      if (payload.state === "alert") {
        this.meterCard.classList.add("alert-red");
        this.meterValue.style.color = "#ff7b96";
      } else if (payload.state === "aligned") {
        this.meterCard.classList.add("aligned-green");
        this.meterValue.style.color = "#5cf2a8";
      } else {
        this.meterValue.style.color = "#5eeaff";
      }
    }
    showToast(message, durationMs = 2600) {
      this.toastBanner.textContent = message;
      this.toastBanner.classList.remove("hidden");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastBanner.classList.add("hidden");
        this.toastTimer = null;
      }, durationMs);
    }
    showVocabPopover(vocabId) {
      const entry = GLOSSARY[vocabId];
      if (!entry) return;
      this.vocabPopTerm.textContent = `\u2726 ${entry.term}`;
      this.vocabPopDef.textContent = entry.plainDefinition;
      this.vocabPopEx.textContent = entry.example;
      this.vocabPopover.classList.remove("hidden");
    }
    hideVocabPopover() {
      this.vocabPopover.classList.add("hidden");
    }
    showTutorial(stepIndex = 0) {
      this.tutorialStepIndex = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, stepIndex));
      const step = TUTORIAL_STEPS[this.tutorialStepIndex];
      const isLast = this.tutorialStepIndex === TUTORIAL_STEPS.length - 1;
      this.modalCard.dataset.kind = "tutorial";
      this.modalCard.innerHTML = `
      <div class="modal-header-row">
        <img class="guide-avatar" src="assets/sprites/linguist_guide.png" alt="NLP Linguist Guide" />
        <div>
          <div class="modal-kicker">${step.kicker}</div>
          <h2 class="modal-title">${step.title}</h2>
        </div>
      </div>
      <div class="modal-body">
        <p>${step.body}</p>
        <div class="real-world-box">\u{1F4A1} ${step.tip}</div>
        <div class="vocab-row" id="modal-vocab-row"></div>
      </div>
      <div class="modal-footer">
        <button id="tut-skip" class="btn btn-ghost">Skip Tutorial</button>
        <div class="step-dots">
          ${TUTORIAL_STEPS.map(
        (_, idx) => `<span class="step-dot ${idx === this.tutorialStepIndex ? "active" : ""}"></span>`
      ).join("")}
        </div>
        <div style="display:flex;gap:8px;">
          ${this.tutorialStepIndex > 0 ? '<button id="tut-prev" class="btn btn-ghost">Back</button>' : ""}
          <button id="tut-next" class="btn btn-primary">${isLast ? "Start Playing \u2726" : "Next \u2192"}</button>
        </div>
      </div>
    `;
      this.mountModalVocabChips(step.vocabIds);
      this.openModalBackdrop();
      document.getElementById("tut-skip")?.addEventListener("click", () => {
        this.emit("uiClick");
        this.closeModal();
        this.emit("tutorialClosed");
      });
      document.getElementById("tut-prev")?.addEventListener("click", () => {
        this.emit("uiClick");
        this.showTutorial(this.tutorialStepIndex - 1);
      });
      document.getElementById("tut-next")?.addEventListener("click", () => {
        this.emit("uiClick");
        if (isLast) {
          this.closeModal();
          this.emit("tutorialClosed");
        } else {
          this.showTutorial(this.tutorialStepIndex + 1);
        }
      });
    }
    showConceptPopup(concept) {
      this.modalCard.dataset.kind = "concept";
      this.modalCard.innerHTML = `
      <div class="modal-header-row">
        <img class="guide-avatar" src="assets/sprites/linguist_guide.png" alt="NLP Linguist Guide" />
        <div>
          <div class="modal-kicker">${concept.kicker}</div>
          <h2 class="modal-title">${concept.title}</h2>
        </div>
      </div>
      <div class="modal-body">
        ${concept.paragraphs.map((p) => `<p>${p}</p>`).join("")}
        <div class="real-world-box">\u{1F310} ${concept.realWorldNote}</div>
        <div class="vocab-row" id="modal-vocab-row"></div>
      </div>
      <div class="modal-footer" style="justify-content:flex-end;">
        <button id="concept-continue" class="btn btn-primary">Got It! Let's Weave \u2726</button>
      </div>
    `;
      this.mountModalVocabChips(concept.vocabIds);
      this.openModalBackdrop();
      document.getElementById("concept-continue")?.addEventListener("click", () => {
        this.emit("uiClick");
        this.closeModal();
        this.emit("conceptClosed");
      });
    }
    showStageComplete(stage, score, isFinalStage) {
      this.modalCard.dataset.kind = "complete";
      this.modalCard.innerHTML = `
      <div class="modal-header-row">
        <img class="guide-avatar" src="assets/sprites/linguist_guide.png" alt="NLP Linguist Guide" />
        <div>
          <div class="modal-kicker">${isFinalStage ? "\u2726 NLP LINGUIST-ENGINEER GRADUATION" : `${stage.badge} COMPLETE`}</div>
          <h2 class="modal-title">${isFinalStage ? "All Attention Webs Illuminated!" : `${stage.title} Solved!`}</h2>
        </div>
      </div>
      <div class="modal-body">
        <p>${stage.completionSummary}</p>
        <div class="real-world-box">\u{1F30D} <strong>Real-World AI Connection:</strong> ${stage.realWorldConnection}</div>
        <p style="margin-top:12px;font-family:var(--font-display);font-size:17px;color:var(--gold);">
          Total Score: <strong>${score}</strong> \u2605\u2605\u2605
        </p>
      </div>
      <div class="modal-footer" style="justify-content:flex-end;">
        ${isFinalStage ? '<button id="btn-play-again" class="btn btn-gold">Play Again \u2726</button><button id="btn-finish-home" class="btn">Main Menu</button>' : '<button id="btn-next-stage" class="btn btn-primary">Next Challenge \u2192</button>'}
      </div>
    `;
      this.openModalBackdrop();
      document.getElementById("btn-next-stage")?.addEventListener("click", () => {
        this.emit("uiClick");
        this.closeModal();
        this.emit("nextStage");
      });
      document.getElementById("btn-play-again")?.addEventListener("click", () => {
        this.emit("uiClick");
        this.closeModal();
        this.emit("replayAll");
      });
      document.getElementById("btn-finish-home")?.addEventListener("click", () => {
        this.emit("uiClick");
        this.closeModal();
        this.emit("goHome");
      });
    }
    showGlossaryModal() {
      this.modalCard.dataset.kind = "glossary";
      this.modalCard.innerHTML = `
      <div class="modal-header-row" style="justify-content:space-between;">
        <div>
          <div class="modal-kicker">K-12 &amp; Parent Reference</div>
          <h2 class="modal-title">\u{1F4D6} AI &amp; NLP Vocabulary</h2>
        </div>
        <button id="glossary-close" class="btn btn-ghost">\u2715 Close</button>
      </div>
      <div class="glossary-list">
        ${GLOSSARY_LIST.map(
        (item) => `
          <div class="glossary-item">
            <div class="glossary-item-title">\u2726 ${item.term}</div>
            <div class="glossary-item-def">${item.plainDefinition}</div>
            <div class="glossary-item-ex">${item.example}</div>
          </div>
        `
      ).join("")}
      </div>
    `;
      this.openModalBackdrop();
      document.getElementById("glossary-close")?.addEventListener("click", () => {
        this.emit("uiClick");
        this.closeModal();
      });
    }
    mountModalVocabChips(vocabIds) {
      const row = document.getElementById("modal-vocab-row");
      if (!row) return;
      row.innerHTML = "";
      for (const vid of vocabIds) {
        const entry = GLOSSARY[vid];
        if (!entry) continue;
        const chip = document.createElement("button");
        chip.className = "vocab-chip";
        chip.textContent = `\u2726 ${entry.term}`;
        chip.addEventListener("click", () => {
          this.emit("uiClick");
          this.showVocabPopover(vid);
        });
        row.appendChild(chip);
      }
    }
    openModalBackdrop() {
      this.hudTop.classList.add("hidden");
      this.hudBottom.classList.add("hidden");
      this.modalBackdrop.classList.remove("hidden");
    }
    closeModal() {
      this.modalBackdrop.classList.add("hidden");
      this.modalCard.dataset.kind = "";
      if (this.hudActive) {
        this.hudTop.classList.remove("hidden");
        this.hudBottom.classList.remove("hidden");
      }
    }
    isModalOpen() {
      return !this.modalBackdrop.classList.contains("hidden");
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new AudioController();
    void audio.preload();
    const ui = new UIManager();
    ui.setMutedIcon(audio.isMuted());
    let save = { ...DEFAULT_SAVE, completedStages: [], seenConcepts: [] };
    hydrateSave().then((loaded) => {
      save = loaded;
      if (scene && scene.getGameStateSnapshot().screen === "title") {
        ui.showTitle(save);
      }
    });
    const scene = new ConstellationScene();
    const beginStage = (stageIndex, resetScore = false) => {
      audio.unlockAndStartBgm();
      const clamped = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
      const stage = STAGES[clamped];
      scene.startStage(clamped, resetScore);
      const total = stage.mode === "vector" ? stage.draggables?.length ?? 0 : stage.minRequiredLinks ?? 2;
      ui.showGameplayHud(stage, scene.getScore(), 0, total);
      if (clamped === 0 && !save.tutorialSeen) {
        save.tutorialSeen = true;
        void persistSave(save);
        scene.setModalOpen(true);
        ui.showTutorial(0);
        return;
      }
      if (stage.conceptPopup && !save.seenConcepts.includes(stage.conceptPopup.id)) {
        save.seenConcepts.push(stage.conceptPopup.id);
        void persistSave(save);
        scene.setModalOpen(true);
        ui.showConceptPopup(stage.conceptPopup);
      }
    };
    scene.configure(audio, {
      onHudUpdate: (score, completed, total) => {
        ui.updateScoreAndProgress(score, completed, total);
        if (score > save.bestScore) {
          save.bestScore = score;
        }
      },
      onMeterUpdate: (payload) => {
        ui.updateMeter(payload);
      },
      onToast: (message) => {
        ui.showToast(message);
      },
      onStageComplete: (stage, score) => {
        if (!save.completedStages.includes(stage.id)) {
          save.completedStages.push(stage.id);
        }
        const nextIdx = Math.min(STAGES.length - 1, scene.getCurrentStageIndex() + 1);
        save.unlockedStageIndex = Math.max(save.unlockedStageIndex, nextIdx);
        save.bestScore = Math.max(save.bestScore, score);
        void persistSave(save);
        const isFinal = scene.getCurrentStageIndex() >= STAGES.length - 1;
        scene.setModalOpen(true);
        ui.showStageComplete(stage, score, isFinal);
      }
    });
    ui.on("uiClick", () => {
      audio.unlockAndStartBgm();
      audio.playClick();
    });
    ui.on("toggleMute", () => {
      const muted = audio.toggleMute();
      ui.setMutedIcon(muted);
    });
    ui.on("startMission", () => {
      beginStage(0, true);
    });
    ui.on("selectStage", (idx) => {
      beginStage(idx, idx === 0);
    });
    ui.on("goHome", () => {
      scene.setPaused(false);
      scene.setModalOpen(false);
      scene.showTitleScreen();
      ui.showTitle(save);
    });
    ui.on("tutorialClosed", () => {
      scene.setModalOpen(false);
    });
    ui.on("conceptClosed", () => {
      scene.setModalOpen(false);
    });
    ui.on("nextStage", () => {
      const nextIdx = scene.getCurrentStageIndex() + 1;
      if (nextIdx < STAGES.length) {
        beginStage(nextIdx, false);
      } else {
        scene.showTitleScreen();
        ui.showTitle(save);
      }
    });
    ui.on("replayAll", () => {
      beginStage(0, true);
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0d0821",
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
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
      ui.showTitle(save);
    });
    attachAutoSave(() => save);
    window.game = {
      get state() {
        return scene.getGameStateSnapshot();
      },
      sim(seconds) {
        scene.stepDeterministic(seconds);
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      startStage(index) {
        ui.closeModal();
        beginStage(index, index === 0);
      },
      solveCurrentStage() {
        scene.solveCurrentStage();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTdCcldEeC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9kYXRhL2xldmVscy50cyIsICIuLi9zcmMvc2NlbmVzL0NvbnN0ZWxsYXRpb25TY2VuZS50cyIsICIuLi9zcmMvc3RvcmFnZS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9kYXRhL2dsb3NzYXJ5LnRzIiwgIi4uL3NyYy91aS9VSU1hbmFnZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEF1ZGlvQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgU1RBR0VTIH0gZnJvbSAnLi9kYXRhL2xldmVscyc7XG5pbXBvcnQgeyBDb25zdGVsbGF0aW9uU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9Db25zdGVsbGF0aW9uU2NlbmUnO1xuaW1wb3J0IHsgYXR0YWNoQXV0b1NhdmUsIERFRkFVTFRfU0FWRSwgaHlkcmF0ZVNhdmUsIHBlcnNpc3RTYXZlIH0gZnJvbSAnLi9zdG9yYWdlJztcbmltcG9ydCB7IFNhdmVEYXRhLCBTdGFnZUNvbmZpZyB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgVUlNYW5hZ2VyIH0gZnJvbSAnLi91aS9VSU1hbmFnZXInO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIEVuc3VyZSBvZmZsaW5lIE9GTCBmb250cyBhcmUgcmVhZHkgYmVmb3JlIFBoYXNlciByZW5kZXJzIHRleHRcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgaWYgZm9udHMgQVBJIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBBdWRpb0NvbnRyb2xsZXIoKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3QgdWkgPSBuZXcgVUlNYW5hZ2VyKCk7XG4gIHVpLnNldE11dGVkSWNvbihhdWRpby5pc011dGVkKCkpO1xuXG4gIGxldCBzYXZlOiBTYXZlRGF0YSA9IHsgLi4uREVGQVVMVF9TQVZFLCBjb21wbGV0ZWRTdGFnZXM6IFtdLCBzZWVuQ29uY2VwdHM6IFtdIH07XG4gIGh5ZHJhdGVTYXZlKCkudGhlbigobG9hZGVkKSA9PiB7XG4gICAgc2F2ZSA9IGxvYWRlZDtcbiAgICBpZiAoc2NlbmUgJiYgc2NlbmUuZ2V0R2FtZVN0YXRlU25hcHNob3QoKS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHVpLnNob3dUaXRsZShzYXZlKTtcbiAgICB9XG4gIH0pO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IENvbnN0ZWxsYXRpb25TY2VuZSgpO1xuXG4gIGNvbnN0IGJlZ2luU3RhZ2UgPSAoc3RhZ2VJbmRleDogbnVtYmVyLCByZXNldFNjb3JlID0gZmFsc2UpOiB2b2lkID0+IHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihTVEFHRVMubGVuZ3RoIC0gMSwgc3RhZ2VJbmRleCkpO1xuICAgIGNvbnN0IHN0YWdlID0gU1RBR0VTW2NsYW1wZWRdO1xuICAgIHNjZW5lLnN0YXJ0U3RhZ2UoY2xhbXBlZCwgcmVzZXRTY29yZSk7XG4gICAgY29uc3QgdG90YWwgPSBzdGFnZS5tb2RlID09PSAndmVjdG9yJyA/IChzdGFnZS5kcmFnZ2FibGVzPy5sZW5ndGggPz8gMCkgOiAoc3RhZ2UubWluUmVxdWlyZWRMaW5rcyA/PyAyKTtcbiAgICB1aS5zaG93R2FtZXBsYXlIdWQoc3RhZ2UsIHNjZW5lLmdldFNjb3JlKCksIDAsIHRvdGFsKTtcblxuICAgIC8vIEludGVyYWN0aXZlIEludHJvZHVjdG9yeSBUdXRvcmlhbCBvbiBmaXJzdCBwbGF5IG9mIFN0YWdlIDBcbiAgICBpZiAoY2xhbXBlZCA9PT0gMCAmJiAhc2F2ZS50dXRvcmlhbFNlZW4pIHtcbiAgICAgIHNhdmUudHV0b3JpYWxTZWVuID0gdHJ1ZTtcbiAgICAgIHZvaWQgcGVyc2lzdFNhdmUoc2F2ZSk7XG4gICAgICBzY2VuZS5zZXRNb2RhbE9wZW4odHJ1ZSk7XG4gICAgICB1aS5zaG93VHV0b3JpYWwoMCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQXV0b21hdGljIE5ldy1Db25jZXB0IEV4cGxhbmF0aW9uIFBvcC11cCB3aGVuIGEgbmV3IG1lY2hhbmljIGFwcGVhcnNcbiAgICBpZiAoc3RhZ2UuY29uY2VwdFBvcHVwICYmICFzYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhzdGFnZS5jb25jZXB0UG9wdXAuaWQpKSB7XG4gICAgICBzYXZlLnNlZW5Db25jZXB0cy5wdXNoKHN0YWdlLmNvbmNlcHRQb3B1cC5pZCk7XG4gICAgICB2b2lkIHBlcnNpc3RTYXZlKHNhdmUpO1xuICAgICAgc2NlbmUuc2V0TW9kYWxPcGVuKHRydWUpO1xuICAgICAgdWkuc2hvd0NvbmNlcHRQb3B1cChzdGFnZS5jb25jZXB0UG9wdXApO1xuICAgIH1cbiAgfTtcblxuICBzY2VuZS5jb25maWd1cmUoYXVkaW8sIHtcbiAgICBvbkh1ZFVwZGF0ZTogKHNjb3JlLCBjb21wbGV0ZWQsIHRvdGFsKSA9PiB7XG4gICAgICB1aS51cGRhdGVTY29yZUFuZFByb2dyZXNzKHNjb3JlLCBjb21wbGV0ZWQsIHRvdGFsKTtcbiAgICAgIGlmIChzY29yZSA+IHNhdmUuYmVzdFNjb3JlKSB7XG4gICAgICAgIHNhdmUuYmVzdFNjb3JlID0gc2NvcmU7XG4gICAgICB9XG4gICAgfSxcbiAgICBvbk1ldGVyVXBkYXRlOiAocGF5bG9hZCkgPT4ge1xuICAgICAgdWkudXBkYXRlTWV0ZXIocGF5bG9hZCk7XG4gICAgfSxcbiAgICBvblRvYXN0OiAobWVzc2FnZSkgPT4ge1xuICAgICAgdWkuc2hvd1RvYXN0KG1lc3NhZ2UpO1xuICAgIH0sXG4gICAgb25TdGFnZUNvbXBsZXRlOiAoc3RhZ2U6IFN0YWdlQ29uZmlnLCBzY29yZTogbnVtYmVyKSA9PiB7XG4gICAgICBpZiAoIXNhdmUuY29tcGxldGVkU3RhZ2VzLmluY2x1ZGVzKHN0YWdlLmlkKSkge1xuICAgICAgICBzYXZlLmNvbXBsZXRlZFN0YWdlcy5wdXNoKHN0YWdlLmlkKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IG5leHRJZHggPSBNYXRoLm1pbihTVEFHRVMubGVuZ3RoIC0gMSwgc2NlbmUuZ2V0Q3VycmVudFN0YWdlSW5kZXgoKSArIDEpO1xuICAgICAgc2F2ZS51bmxvY2tlZFN0YWdlSW5kZXggPSBNYXRoLm1heChzYXZlLnVubG9ja2VkU3RhZ2VJbmRleCwgbmV4dElkeCk7XG4gICAgICBzYXZlLmJlc3RTY29yZSA9IE1hdGgubWF4KHNhdmUuYmVzdFNjb3JlLCBzY29yZSk7XG4gICAgICB2b2lkIHBlcnNpc3RTYXZlKHNhdmUpO1xuXG4gICAgICBjb25zdCBpc0ZpbmFsID0gc2NlbmUuZ2V0Q3VycmVudFN0YWdlSW5kZXgoKSA+PSBTVEFHRVMubGVuZ3RoIC0gMTtcbiAgICAgIHNjZW5lLnNldE1vZGFsT3Blbih0cnVlKTtcbiAgICAgIHVpLnNob3dTdGFnZUNvbXBsZXRlKHN0YWdlLCBzY29yZSwgaXNGaW5hbCk7XG4gICAgfSxcbiAgfSk7XG5cbiAgdWkub24oJ3VpQ2xpY2snLCAoKSA9PiB7XG4gICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBhdWRpby5wbGF5Q2xpY2soKTtcbiAgfSk7XG5cbiAgdWkub24oJ3RvZ2dsZU11dGUnLCAoKSA9PiB7XG4gICAgY29uc3QgbXV0ZWQgPSBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdWkuc2V0TXV0ZWRJY29uKG11dGVkKTtcbiAgfSk7XG5cbiAgdWkub24oJ3N0YXJ0TWlzc2lvbicsICgpID0+IHtcbiAgICBiZWdpblN0YWdlKDAsIHRydWUpO1xuICB9KTtcblxuICB1aS5vbignc2VsZWN0U3RhZ2UnLCAoaWR4KSA9PiB7XG4gICAgYmVnaW5TdGFnZShpZHgsIGlkeCA9PT0gMCk7XG4gIH0pO1xuXG4gIHVpLm9uKCdnb0hvbWUnLCAoKSA9PiB7XG4gICAgc2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICBzY2VuZS5zZXRNb2RhbE9wZW4oZmFsc2UpO1xuICAgIHNjZW5lLnNob3dUaXRsZVNjcmVlbigpO1xuICAgIHVpLnNob3dUaXRsZShzYXZlKTtcbiAgfSk7XG5cbiAgdWkub24oJ3R1dG9yaWFsQ2xvc2VkJywgKCkgPT4ge1xuICAgIHNjZW5lLnNldE1vZGFsT3BlbihmYWxzZSk7XG4gIH0pO1xuXG4gIHVpLm9uKCdjb25jZXB0Q2xvc2VkJywgKCkgPT4ge1xuICAgIHNjZW5lLnNldE1vZGFsT3BlbihmYWxzZSk7XG4gIH0pO1xuXG4gIHVpLm9uKCduZXh0U3RhZ2UnLCAoKSA9PiB7XG4gICAgY29uc3QgbmV4dElkeCA9IHNjZW5lLmdldEN1cnJlbnRTdGFnZUluZGV4KCkgKyAxO1xuICAgIGlmIChuZXh0SWR4IDwgU1RBR0VTLmxlbmd0aCkge1xuICAgICAgYmVnaW5TdGFnZShuZXh0SWR4LCBmYWxzZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHNjZW5lLnNob3dUaXRsZVNjcmVlbigpO1xuICAgICAgdWkuc2hvd1RpdGxlKHNhdmUpO1xuICAgIH1cbiAgfSk7XG5cbiAgdWkub24oJ3JlcGxheUFsbCcsICgpID0+IHtcbiAgICBiZWdpblN0YWdlKDAsIHRydWUpO1xuICB9KTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwZDA4MjEnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH0pO1xuXG4gIC8vIFdlYkdMIGNvbnRleHQgbG9zcyByZXNpbGllbmNlXG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfSk7XG4gICAgfVxuICAgIHVpLnNob3dUaXRsZShzYXZlKTtcbiAgfSk7XG5cbiAgYXR0YWNoQXV0b1NhdmUoKCkgPT4gc2F2ZSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNjZW5lLmdldEdhbWVTdGF0ZVNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBzY2VuZS5zdGVwRGV0ZXJtaW5pc3RpYyhzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0U3RhZ2UoaW5kZXg6IG51bWJlcikge1xuICAgICAgdWkuY2xvc2VNb2RhbCgpO1xuICAgICAgYmVnaW5TdGFnZShpbmRleCwgaW5kZXggPT09IDApO1xuICAgIH0sXG4gICAgc29sdmVDdXJyZW50U3RhZ2UoKSB7XG4gICAgICBzY2VuZS5zb2x2ZUN1cnJlbnRTdGFnZSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fY29uc3RlbGxhdGlvbi5tcDMnLFxuICBjaGltZTogJ2Fzc2V0cy9hdWRpby9zZnhfY2hpbWUud2F2JyxcbiAgY2hvcmQ6ICdhc3NldHMvYXVkaW8vc2Z4X2NoaW1lX2Nob3JkLndhdicsXG4gIGRyYWc6ICdhc3NldHMvYXVkaW8vc2Z4X2RyYWdfc3RhcnQud2F2JyxcbiAgd2hvb3NoOiAnYXNzZXRzL2F1ZGlvL3NmeF9saW5rX3dob29zaC53YXYnLFxuICBhbGVydDogJ2Fzc2V0cy9hdWRpby9zZnhfYWxlcnRfcmVkLndhdicsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICBjb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfbGV2ZWxfY29tcGxldGUud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBBdWRpb0NvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzIsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2F3d19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDcwLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZChUUkFDS1MpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIHByZWxvYWQgZXJyb3JzIGluIHJlc3RyaWN0ZWQgaGVhZGxlc3MgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB2b2lkIHRoaXMucHJlbG9hZCgpLnRoZW4oKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zMiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHBsYXlDaGltZShwaXRjaFJhdGUgPSAxLjApOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NoaW1lJywgeyB2b2x1bWU6IDAuNzIsIHJhdGU6IHBpdGNoUmF0ZSwgaml0dGVyOiAwLjA0LCBtaW5HYXBNczogODAgfSk7XG4gIH1cblxuICBwbGF5Q2hvcmQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjaG9yZCcsIHsgdm9sdW1lOiAwLjc4LCBtaW5HYXBNczogMTgwIH0pO1xuICB9XG5cbiAgcGxheURyYWdTdGFydCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2RyYWcnLCB7IHZvbHVtZTogMC41Miwgaml0dGVyOiAwLjA2LCBtaW5HYXBNczogOTAgfSk7XG4gIH1cblxuICBwbGF5TGlua1dob29zaCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3dob29zaCcsIHsgdm9sdW1lOiAwLjYwLCBqaXR0ZXI6IDAuMDUsIG1pbkdhcE1zOiAxMDAgfSk7XG4gIH1cblxuICBwbGF5QWxlcnRSZWQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdhbGVydCcsIHsgdm9sdW1lOiAwLjY1LCBtaW5HYXBNczogNzUwIH0pO1xuICB9XG5cbiAgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC40OCwgaml0dGVyOiAwLjA0LCBtaW5HYXBNczogNjAgfSk7XG4gIH1cblxuICBwbGF5TGV2ZWxDb21wbGV0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NvbXBsZXRlJywgeyB2b2x1bWU6IDAuODAsIG1pbkdhcE1zOiA0MDAgfSk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgU3RhZ2VDb25maWcgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVHV0b3JpYWxTdGVwIHtcbiAga2lja2VyOiBzdHJpbmc7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIGJvZHk6IHN0cmluZztcbiAgdGlwOiBzdHJpbmc7XG4gIHZvY2FiSWRzOiBzdHJpbmdbXTtcbn1cblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIGtpY2tlcjogJ1N0ZXAgMSBvZiAzIFx1MjAyMiBXZWxjb21lLCBMaW5ndWlzdC1FbmdpbmVlciEnLFxuICAgIHRpdGxlOiAnSG93IERvIEFJIE1vZGVscyBVbmRlcnN0YW5kIFdvcmRzPycsXG4gICAgYm9keTogJ0NvbXB1dGVycyBjYW5ub3QgcmVhZCB3b3JkcyB0aGUgd2F5IHBlb3BsZSBkby4gRmlyc3QsIGFuIEFJIHNwbGl0cyBzZW50ZW5jZXMgaW50byBUb2tlbnMgYW5kIHBsYWNlcyBldmVyeSB3b3JkIG9udG8gYSBnbG93aW5nIHN0YXIgbWFwIGNhbGxlZCBhIFZlY3RvciBFbWJlZGRpbmdcdTIwMTR3aGVyZSB3b3JkcyB3aXRoIHNpbWlsYXIgbWVhbmluZ3MgbGl2ZSBjbG9zZSB0b2dldGhlci4nLFxuICAgIHRpcDogJ1lvdXIgbWlzc2lvbjogaWxsdW1pbmF0ZSBzZW1hbnRpYyBtYXBzIGFuZCB3ZWF2ZSBnbG93aW5nIFNlbGYtQXR0ZW50aW9uIHdlYnMgc28gdGhlIEFJIHVuZGVyc3RhbmRzIGV2ZXJ5IHdvcmQgYWNjdXJhdGVseSEnLFxuICAgIHZvY2FiSWRzOiBbJ3Rva2VuJywgJ3ZlY3Rvcl9lbWJlZGRpbmcnXSxcbiAgfSxcbiAge1xuICAgIGtpY2tlcjogJ1N0ZXAgMiBvZiAzIFx1MjAyMiBSZWFkaW5nIHRoZSBEaXN0YW5jZSBNZXRlcicsXG4gICAgdGl0bGU6ICdEcmFnIFN5bm9ueW1zIENsb3NlLCBBdm9pZCBPcHBvc2l0ZXMhJyxcbiAgICBib2R5OiAnSW4gTGV2ZWwgMSwgZHJhZyBlYWNoIGdsb3dpbmcgd29yZCBub2RlIG5leHQgdG8gaXRzIGNsb3Nlc3QgbWVhbmluZyBwYXJ0bmVyLiBXYXRjaCB0aGUgbGl2ZSBEaXN0YW5jZSBNZXRlcjogaXQgc2hpbmVzIGdyZWVuIHdoZW4geW91IGFyZSBvbiB0YXJnZXQsIGFuZCB0dXJucyBSRUQgd2l0aCBhbiBhbGVydCBpZiB5b3UgZHJpZnQgbmVhciBhIHNlbWFudGljIG9wcG9zaXRlIScsXG4gICAgdGlwOiAnU3RheSBzaGFycFx1MjAxNHRoZSBjb29yZGluYXRlIGdyaWQgZ2VudGx5IGRyaWZ0cyBvdmVyIHRpbWUsIGp1c3QgbGlrZSByZWFsIEFJIG1vZGVscyBjb250aW51b3VzbHkgbnVkZ2luZyB3b3JkIHBvc2l0aW9ucyBkdXJpbmcgdHJhaW5pbmcuJyxcbiAgICB2b2NhYklkczogWydzZW1hbnRpY19kaXN0YW5jZScsICd2ZWN0b3JfbWF0aCddLFxuICB9LFxuICB7XG4gICAga2lja2VyOiAnU3RlcCAzIG9mIDMgXHUyMDIyIFdlYXZpbmcgU2VsZi1BdHRlbnRpb24nLFxuICAgIHRpdGxlOiAnQ29ubmVjdCBDb250ZXh0IENsdWVzIGluIExldmVscyAyICYgMycsXG4gICAgYm9keTogJ0xhdGVyLCB5b3Ugd2lsbCB0YWNrbGUgdHJpY2t5IHdvcmRzIHdpdGggZG91YmxlIG1lYW5pbmdzIChQb2x5c2VteSkgYW5kIHByb25vdW5zIGxpa2UgXCJpdFwiLiBEcmFnIGdsb3dpbmcgQXR0ZW50aW9uIEFyY3MgYmV0d2VlbiB3b3JkcyB0byBib29zdCB0aGVpciBBdHRlbnRpb24gV2VpZ2h0IGFuZCBpbGx1bWluYXRlIHRoZSB0cnVlIG1lYW5pbmchJyxcbiAgICB0aXA6ICdUYXAgYW55IGN5YW4gVm9jYWJ1bGFyeSBDaGlwIG9yIHRoZSBcIlZvY2FiXCIgYnV0dG9uIGFueXRpbWUgZm9yIHBsYWluLUVuZ2xpc2ggZGVmaW5pdGlvbnMuJyxcbiAgICB2b2NhYklkczogWydzZWxmX2F0dGVudGlvbicsICdwb2x5c2VteSddLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFNUQUdFUzogU3RhZ2VDb25maWdbXSA9IFtcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBMRVZFTCAxQSBcdTIwMTQgU2VtYW50aWMgVmVjdG9yIE1hcDogU3lub255bXMgJiBBbnRvbnltcyArIFNoaWZ0aW5nIEdyaWRcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdsdmwxX3N5bm9ueW1zJyxcbiAgICBsZXZlbE51bWJlcjogMSxcbiAgICBiYWRnZTogJ0xWTCAxQScsXG4gICAgdGl0bGU6ICdTeW5vbnltcyAmIEFudG9ueW1zIE1hcCcsXG4gICAgbW9kZTogJ3ZlY3RvcicsXG4gICAgb2JqZWN0aXZlRGVza3RvcDpcbiAgICAgICdDbGljayAmIGRyYWcgZWFjaCB3b3JkIG5vZGUgbmVhciBpdHMgY2xvc2VzdCBzeW5vbnltIGFuY2hvci4gV2F0Y2ggdGhlIERpc3RhbmNlIE1ldGVyXHUyMDE0YXZvaWQgc2VtYW50aWMgb3Bwb3NpdGVzIScsXG4gICAgb2JqZWN0aXZlVG91Y2g6XG4gICAgICAnRHJhZyBlYWNoIHdvcmQgbm9kZSBuZWFyIGl0cyBjbG9zZXN0IHN5bm9ueW0gYW5jaG9yLiBXYXRjaCB0aGUgRGlzdGFuY2UgTWV0ZXJcdTIwMTRhdm9pZCBzZW1hbnRpYyBvcHBvc2l0ZXMhJyxcbiAgICB2b2NhYklkczogWyd2ZWN0b3JfZW1iZWRkaW5nJywgJ3NlbWFudGljX2Rpc3RhbmNlJ10sXG4gICAgeEF4aXNOZWdhdGl2ZTogJ0NPTEQnLFxuICAgIHhBeGlzUG9zaXRpdmU6ICdIT1QnLFxuICAgIHlBeGlzTmVnYXRpdmU6ICdDQUxNJyxcbiAgICB5QXhpc1Bvc2l0aXZlOiAnSU5URU5TRScsXG4gICAgZHJpZnRBbXBsaXR1ZGU6IDAuMDU1LFxuICAgIGRyaWZ0U3BlZWQ6IDAuNTUsXG4gICAgYW5jaG9yczogW1xuICAgICAgeyBpZDogJ2FuY19pY2UnLCB3b3JkOiAnSUNFJywgbng6IC0wLjY4LCBueTogLTAuNDUsIG9yYlRpbnQ6ICdnb2xkJywgdGFnOiAnQ29sZCBcdTIwMjIgQ2FsbScgfSxcbiAgICAgIHsgaWQ6ICdhbmNfc3VuJywgd29yZDogJ1NVTicsIG54OiAwLjY4LCBueTogMC40NSwgb3JiVGludDogJ2dvbGQnLCB0YWc6ICdIb3QgXHUyMDIyIEJyaWdodCcgfSxcbiAgICAgIHsgaWQ6ICdhbmNfd2hpc3BlcicsIHdvcmQ6ICdXSElTUEVSJywgbng6IC0wLjU4LCBueTogMC41Miwgb3JiVGludDogJ2dvbGQnLCB0YWc6ICdHZW50bGUgXHUyMDIyIFF1aWV0JyB9LFxuICAgICAgeyBpZDogJ2FuY19zdG9ybScsIHdvcmQ6ICdTVE9STScsIG54OiAwLjYyLCBueTogLTAuNTAsIG9yYlRpbnQ6ICdnb2xkJywgdGFnOiAnRmllcmNlIFx1MjAyMiBMb3VkJyB9LFxuICAgIF0sXG4gICAgZHJhZ2dhYmxlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2RyYWdfZnJvc3QnLFxuICAgICAgICB3b3JkOiAnRlJPU1QnLFxuICAgICAgICBzdGFydE54OiAwLjA4LFxuICAgICAgICBzdGFydE55OiAwLjI1LFxuICAgICAgICB0YXJnZXROeDogLTAuNTAsXG4gICAgICAgIHRhcmdldE55OiAtMC4yNixcbiAgICAgICAgdGFyZ2V0UmFkaXVzOiAwLjM0LFxuICAgICAgICBwYXJ0bmVySWQ6ICdhbmNfaWNlJyxcbiAgICAgICAgcGFydG5lcldvcmQ6ICdJQ0UnLFxuICAgICAgICBvcHBvc2l0ZUlkOiAnYW5jX3N1bicsXG4gICAgICAgIG9wcG9zaXRlV29yZDogJ1NVTicsXG4gICAgICAgIG9wcG9zaXRlUmVhc29uOiAnRlJPU1QgYW5kIFNVTiBhcmUgc2VtYW50aWMgb3Bwb3NpdGVzIChDb2xkIHZzLiBIb3QpIScsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnRlJPU1QgY2x1c3RlcnMgbmVhciBJQ0UgXHUyMDE0IHNob3J0IHNlbWFudGljIGRpc3RhbmNlIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2RyYWdfYmxhemUnLFxuICAgICAgICB3b3JkOiAnQkxBWkUnLFxuICAgICAgICBzdGFydE54OiAtMC4xNCxcbiAgICAgICAgc3RhcnROeTogLTAuMjgsXG4gICAgICAgIHRhcmdldE54OiAwLjUwLFxuICAgICAgICB0YXJnZXROeTogMC4yNixcbiAgICAgICAgdGFyZ2V0UmFkaXVzOiAwLjM0LFxuICAgICAgICBwYXJ0bmVySWQ6ICdhbmNfc3VuJyxcbiAgICAgICAgcGFydG5lcldvcmQ6ICdTVU4nLFxuICAgICAgICBvcHBvc2l0ZUlkOiAnYW5jX2ljZScsXG4gICAgICAgIG9wcG9zaXRlV29yZDogJ0lDRScsXG4gICAgICAgIG9wcG9zaXRlUmVhc29uOiAnQkxBWkUgYW5kIElDRSBhcmUgc2VtYW50aWMgb3Bwb3NpdGVzIChIb3QgdnMuIENvbGQpIScsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnQkxBWkUgYWxpZ25zIHJpZ2h0IGJlc2lkZSBTVU4hJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZHJhZ19icmVlemUnLFxuICAgICAgICB3b3JkOiAnQlJFRVpFJyxcbiAgICAgICAgc3RhcnROeDogMC4xNixcbiAgICAgICAgc3RhcnROeTogLTAuMjIsXG4gICAgICAgIHRhcmdldE54OiAtMC40MixcbiAgICAgICAgdGFyZ2V0Tnk6IDAuMzQsXG4gICAgICAgIHRhcmdldFJhZGl1czogMC4zNCxcbiAgICAgICAgcGFydG5lcklkOiAnYW5jX3doaXNwZXInLFxuICAgICAgICBwYXJ0bmVyV29yZDogJ1dISVNQRVInLFxuICAgICAgICBvcHBvc2l0ZUlkOiAnYW5jX3N0b3JtJyxcbiAgICAgICAgb3Bwb3NpdGVXb3JkOiAnU1RPUk0nLFxuICAgICAgICBvcHBvc2l0ZVJlYXNvbjogJ0JSRUVaRSBhbmQgU1RPUk0gYXJlIHNlbWFudGljIG9wcG9zaXRlcyAoQ2FsbSB2cy4gRmllcmNlKSEnLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ0JSRUVaRSBwYWlycyBzb2Z0bHkgd2l0aCBXSElTUEVSIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2RyYWdfdGh1bmRlcicsXG4gICAgICAgIHdvcmQ6ICdUSFVOREVSJyxcbiAgICAgICAgc3RhcnROeDogLTAuMTYsXG4gICAgICAgIHN0YXJ0Tnk6IDAuMjIsXG4gICAgICAgIHRhcmdldE54OiAwLjQ0LFxuICAgICAgICB0YXJnZXROeTogLTAuMzIsXG4gICAgICAgIHRhcmdldFJhZGl1czogMC4zNCxcbiAgICAgICAgcGFydG5lcklkOiAnYW5jX3N0b3JtJyxcbiAgICAgICAgcGFydG5lcldvcmQ6ICdTVE9STScsXG4gICAgICAgIG9wcG9zaXRlSWQ6ICdhbmNfd2hpc3BlcicsXG4gICAgICAgIG9wcG9zaXRlV29yZDogJ1dISVNQRVInLFxuICAgICAgICBvcHBvc2l0ZVJlYXNvbjogJ1RIVU5ERVIgYW5kIFdISVNQRVIgYXJlIHNlbWFudGljIG9wcG9zaXRlcyAoTG91ZCB2cy4gUXVpZXQpIScsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnVEhVTkRFUiBsb2NrcyByaWdodCBuZXh0IHRvIFNUT1JNIScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29tcGxldGlvblN1bW1hcnk6XG4gICAgICAnWW91IG1hcHBlZCBldmVyeSBzeW5vbnltIGNsdXN0ZXIgYW5kIHN0ZWVyZWQgY2xlYXIgb2Ygc2VtYW50aWMgb3Bwb3NpdGVzIGV2ZW4gYXMgdGhlIGNvb3JkaW5hdGUgZ3JpZCBkcmlmdGVkIScsXG4gICAgcmVhbFdvcmxkQ29ubmVjdGlvbjpcbiAgICAgICdTZWFyY2ggZW5naW5lcyBhbmQgdm9pY2UgYXNzaXN0YW50cyB1c2UgV29yZCBFbWJlZGRpbmdzIGxpa2UgdGhpcyB0byBrbm93IHRoYXQgc2VhcmNoaW5nIGZvciBcImZyb3N0XCIgc2hvdWxkIGFsc28gZmluZCBhcnRpY2xlcyBhYm91dCBcImljZVwiLicsXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBMRVZFTCAxQiBcdTIwMTQgU2VtYW50aWMgVmVjdG9yIE1hcDogVmVjdG9yIE1hdGggKEtpbmcgLSBNYW4gKyBXb21hbiA9IFF1ZWVuKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2x2bDFfdmVjdG9yX21hdGgnLFxuICAgIGxldmVsTnVtYmVyOiAxLFxuICAgIGJhZGdlOiAnTFZMIDFCJyxcbiAgICB0aXRsZTogJ1ZlY3RvciBNYXRoOiBLaW5nIFx1MjIxMiBNYW4gKyBXb21hbicsXG4gICAgbW9kZTogJ3ZlY3RvcicsXG4gICAgb2JqZWN0aXZlRGVza3RvcDpcbiAgICAgICdGb2xsb3cgdGhlIGdsb3dpbmcgVmVjdG9yIE1hdGggYXJyb3dzISBEcmFnIFFVRUVOIGFuZCBBVU5UIHRvIGNvbXBsZXRlIHRoZSBtZWFuaW5nIGVxdWF0aW9ucy4nLFxuICAgIG9iamVjdGl2ZVRvdWNoOlxuICAgICAgJ0ZvbGxvdyB0aGUgZ2xvd2luZyBWZWN0b3IgTWF0aCBhcnJvd3MhIERyYWcgUVVFRU4gYW5kIEFVTlQgdG8gY29tcGxldGUgdGhlIG1lYW5pbmcgZXF1YXRpb25zLicsXG4gICAgdm9jYWJJZHM6IFsndmVjdG9yX21hdGgnLCAndmVjdG9yX2VtYmVkZGluZyddLFxuICAgIGNvbmNlcHRQb3B1cDoge1xuICAgICAgaWQ6ICdjb25jZXB0X3ZlY3Rvcl9tYXRoJyxcbiAgICAgIGtpY2tlcjogJ05ldyBDb25jZXB0IFVubG9ja2VkIFx1MjAyMiBMZXZlbCAxQicsXG4gICAgICB0aXRsZTogJ0RvaW5nIE1hdGggd2l0aCBXb3JkIE1lYW5pbmdzIScsXG4gICAgICBwYXJhZ3JhcGhzOiBbXG4gICAgICAgICdCZWNhdXNlIEFJIHN0b3JlcyB3b3JkcyBhcyBjb29yZGluYXRlcywgZGlyZWN0aW9ucyBvbiB0aGUgbWFwIGNhcnJ5IHJlYWwgbWVhbmluZ1x1MjAxNGxpa2UgbW92aW5nIFVQIGZvciBcIlJveWFsdHlcIiBvciBSSUdIVCBmb3IgXCJGZW1pbmluZVwiLicsXG4gICAgICAgICdUaGF0IG1lYW5zIEFJIGNhbiBzb2x2ZSBhbmFsb2dpZXMgd2l0aCBnZW9tZXRyeTogc3RhcnQgYXQgS0lORywgc3VidHJhY3QgTUFOLCBhZGQgV09NQU4sIGFuZCB5b3UgbGFuZCBkaXJlY3RseSBvbiBRVUVFTiEnLFxuICAgICAgXSxcbiAgICAgIHJlYWxXb3JsZE5vdGU6XG4gICAgICAgICdSZWFsLVdvcmxkIEFJOiBMYW5ndWFnZSBtb2RlbHMgdXNlIHZlY3RvciBnZW9tZXRyeSB0byB0cmFuc2xhdGUgbGFuZ3VhZ2VzIGFuZCBhbnN3ZXIgYW5hbG9neSBxdWVzdGlvbnMgYXV0b21hdGljYWxseS4nLFxuICAgICAgdm9jYWJJZHM6IFsndmVjdG9yX21hdGgnLCAndmVjdG9yX2VtYmVkZGluZyddLFxuICAgIH0sXG4gICAgeEF4aXNOZWdhdGl2ZTogJ01BU0NVTElORScsXG4gICAgeEF4aXNQb3NpdGl2ZTogJ0ZFTUlOSU5FJyxcbiAgICB5QXhpc05lZ2F0aXZlOiAnRVZFUllEQVknLFxuICAgIHlBeGlzUG9zaXRpdmU6ICdST1lBTCcsXG4gICAgZHJpZnRBbXBsaXR1ZGU6IDAuMDQsXG4gICAgZHJpZnRTcGVlZDogMC40OCxcbiAgICBlcXVhdGlvbkJhbm5lcjogJ0tJTkcgIFx1MjIxMiAgTUFOICArICBXT01BTiAgPSAgPycsXG4gICAgYW5jaG9yczogW1xuICAgICAgeyBpZDogJ2FuY19tYW4nLCB3b3JkOiAnTUFOJywgbng6IC0wLjU4LCBueTogLTAuMTAsIG9yYlRpbnQ6ICdnb2xkJywgdGFnOiAnRXZlcnlkYXknIH0sXG4gICAgICB7IGlkOiAnYW5jX3dvbWFuJywgd29yZDogJ1dPTUFOJywgbng6IDAuNTIsIG55OiAtMC4xMCwgb3JiVGludDogJ2dvbGQnLCB0YWc6ICdFdmVyeWRheScgfSxcbiAgICAgIHsgaWQ6ICdhbmNfa2luZycsIHdvcmQ6ICdLSU5HJywgbng6IC0wLjU4LCBueTogMC41Niwgb3JiVGludDogJ2dvbGQnLCB0YWc6ICdSb3lhbCcgfSxcbiAgICAgIHsgaWQ6ICdhbmNfdW5jbGUnLCB3b3JkOiAnVU5DTEUnLCBueDogLTAuNTgsIG55OiAtMC42Miwgb3JiVGludDogJ2dvbGQnLCB0YWc6ICdGYW1pbHknIH0sXG4gICAgXSxcbiAgICB2ZWN0b3JBcnJvd3M6IFtcbiAgICAgIHsgZnJvbUFuY2hvcklkOiAnYW5jX21hbicsIHRvQW5jaG9ySWQ6ICdhbmNfa2luZycsIGxhYmVsOiAnKyBST1lBTFRZJywgY29sb3I6IDB4NWVlYWZmIH0sXG4gICAgICB7IGZyb21BbmNob3JJZDogJ2FuY19tYW4nLCB0b0FuY2hvcklkOiAnYW5jX3dvbWFuJywgbGFiZWw6ICdcdTIyMTIgTUFOICsgV09NQU4nLCBjb2xvcjogMHhmZmQzNjkgfSxcbiAgICAgIHsgZnJvbUFuY2hvcklkOiAnYW5jX3dvbWFuJywgdG9UYXJnZXROb2RlSWQ6ICdkcmFnX3F1ZWVuJywgbGFiZWw6ICcrIFJPWUFMVFknLCBjb2xvcjogMHg1ZWVhZmYgfSxcbiAgICAgIHsgZnJvbUFuY2hvcklkOiAnYW5jX3VuY2xlJywgdG9UYXJnZXROb2RlSWQ6ICdkcmFnX2F1bnQnLCBsYWJlbDogJ1x1MjIxMiBNQU4gKyBXT01BTicsIGNvbG9yOiAweGY0NzJmZiB9LFxuICAgIF0sXG4gICAgZHJhZ2dhYmxlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2RyYWdfcXVlZW4nLFxuICAgICAgICB3b3JkOiAnUVVFRU4nLFxuICAgICAgICBzdGFydE54OiAwLjAsXG4gICAgICAgIHN0YXJ0Tnk6IDAuMTgsXG4gICAgICAgIHRhcmdldE54OiAwLjUyLFxuICAgICAgICB0YXJnZXROeTogMC41NixcbiAgICAgICAgdGFyZ2V0UmFkaXVzOiAwLjM0LFxuICAgICAgICBwYXJ0bmVySWQ6ICdhbmNfd29tYW4nLFxuICAgICAgICBwYXJ0bmVyV29yZDogJ1dPTUFOICsgUk9ZQUxUWScsXG4gICAgICAgIG9wcG9zaXRlSWQ6ICdhbmNfbWFuJyxcbiAgICAgICAgb3Bwb3NpdGVXb3JkOiAnTUFOJyxcbiAgICAgICAgb3Bwb3NpdGVSZWFzb246ICdRVUVFTiBiZWxvbmdzIGF0IHRoZSB0b3AtcmlnaHQ6IEZlbWluaW5lICsgUm95YWwhJyxcbiAgICAgICAgc3VjY2Vzc05vdGU6ICdLSU5HIFx1MjIxMiBNQU4gKyBXT01BTiA9IFFVRUVOISBWZWN0b3IgcGFyYWxsZWxvZ3JhbSBjb21wbGV0ZSEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkcmFnX2F1bnQnLFxuICAgICAgICB3b3JkOiAnQVVOVCcsXG4gICAgICAgIHN0YXJ0Tng6IDAuMDIsXG4gICAgICAgIHN0YXJ0Tnk6IC0wLjM2LFxuICAgICAgICB0YXJnZXROeDogMC41MixcbiAgICAgICAgdGFyZ2V0Tnk6IC0wLjYyLFxuICAgICAgICB0YXJnZXRSYWRpdXM6IDAuMzQsXG4gICAgICAgIHBhcnRuZXJJZDogJ2FuY191bmNsZScsXG4gICAgICAgIHBhcnRuZXJXb3JkOiAnVU5DTEUgXHUyMTkyIEFVTlQnLFxuICAgICAgICBvcHBvc2l0ZUlkOiAnYW5jX2tpbmcnLFxuICAgICAgICBvcHBvc2l0ZVdvcmQ6ICdLSU5HJyxcbiAgICAgICAgb3Bwb3NpdGVSZWFzb246ICdBVU5UIGJlbG9uZ3Mgb24gdGhlIEZhbWlseSByb3cgYWNyb3NzIGZyb20gVU5DTEUhJyxcbiAgICAgICAgc3VjY2Vzc05vdGU6ICdVTkNMRSBcdTIyMTIgTUFOICsgV09NQU4gPSBBVU5UISBQYXJhbGxlbCBtZWFuaW5nIHNoaWZ0IHNvbHZlZCEnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvbXBsZXRpb25TdW1tYXJ5OlxuICAgICAgJ0JyaWxsaWFudCEgWW91IHByb3ZlZCBob3cgYWRkaW5nIGFuZCBzdWJ0cmFjdGluZyB3b3JkIHZlY3RvcnMgbmF2aWdhdGVzIHN0cmFpZ2h0IHRvIEtJTkcgXHUyMjEyIE1BTiArIFdPTUFOID0gUVVFRU4uJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ01vZGVybiBBSSBlbWJlZGRpbmdzIGhhdmUgaHVuZHJlZHMgb2YgYXhlcyAobm90IGp1c3QgMiEpLCBsZXR0aW5nIHRoZW0gbWFwIHRvcGljcywgdG9uZSwgZ3JhbW1hciwgYW5kIGZhY3RzIHNpbXVsdGFuZW91c2x5LicsXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBMRVZFTCAyQSBcdTIwMTQgU2VsZi1BdHRlbnRpb24gV2ViOiBQb2x5c2VteSAoXCJCYW5rXCIgPSBSaXZlciBFZGdlKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2x2bDJfYmFua19yaXZlcicsXG4gICAgbGV2ZWxOdW1iZXI6IDIsXG4gICAgYmFkZ2U6ICdMVkwgMkEnLFxuICAgIHRpdGxlOiAnU2VsZi1BdHRlbnRpb246IFJpdmVyIFwiQmFua1wiJyxcbiAgICBtb2RlOiAnYXR0ZW50aW9uJyxcbiAgICBvYmplY3RpdmVEZXNrdG9wOlxuICAgICAgJ0NsaWNrICYgZHJhZyBnbG93aW5nIGF0dGVudGlvbiBhcmNzIGZyb20gQkFOSyB0byBpdHMgc3Ryb25nZXN0IGNvbnRleHQgY2x1ZXMgKFJJVkVSLCBCT0FULCBNVUREWSkuIERyYWcgYWdhaW4gdG8gYm9vc3Qgd2VpZ2h0IScsXG4gICAgb2JqZWN0aXZlVG91Y2g6XG4gICAgICAnRHJhZyBnbG93aW5nIGF0dGVudGlvbiBhcmNzIGZyb20gQkFOSyB0byBpdHMgc3Ryb25nZXN0IGNvbnRleHQgY2x1ZXMgKFJJVkVSLCBCT0FULCBNVUREWSkuIFRhcCBvciBkcmFnIGFnYWluIHRvIGJvb3N0IScsXG4gICAgdm9jYWJJZHM6IFsnc2VsZl9hdHRlbnRpb24nLCAncG9seXNlbXknLCAnYXR0ZW50aW9uX3dlaWdodCddLFxuICAgIGNvbmNlcHRQb3B1cDoge1xuICAgICAgaWQ6ICdjb25jZXB0X3BvbHlzZW15JyxcbiAgICAgIGtpY2tlcjogJ05ldyBDb25jZXB0IFVubG9ja2VkIFx1MjAyMiBMZXZlbCAyJyxcbiAgICAgIHRpdGxlOiAnU2VsZi1BdHRlbnRpb24gU29sdmVzIERvdWJsZSBNZWFuaW5ncyEnLFxuICAgICAgcGFyYWdyYXBoczogW1xuICAgICAgICAnU29tZSB3b3JkcyBoYXZlIG1vcmUgdGhhbiBvbmUgbWVhbmluZ1x1MjAxNGxpbmd1aXN0cyBjYWxsIHRoaXMgUG9seXNlbXkuIEZvciBleGFtcGxlLCBcImJhbmtcIiBjYW4gbWVhbiBhIHJpdmVyIHNob3JlbGluZSBPUiBhIG1vbmV5IHZhdWx0IScsXG4gICAgICAgICdUcmFuc2Zvcm1lciBBSSBtb2RlbHMgdXNlIFNlbGYtQXR0ZW50aW9uIGFyY3MgdG8gY29ubmVjdCBcImJhbmtcIiB0byBuZWFyYnkgY2x1ZSB3b3Jkcy4gU3Ryb25nIEF0dGVudGlvbiBXZWlnaHRzIGxpZ2h0IHVwIHRoZSBleGFjdCBtZWFuaW5nIHRoYXQgZml0cyB0aGUgc2VudGVuY2UuJyxcbiAgICAgIF0sXG4gICAgICByZWFsV29ybGROb3RlOlxuICAgICAgICAnUmVhbC1Xb3JsZCBBSTogRXZlcnkgdGltZSB5b3UgYXNrIGEgY2hhdGJvdCBhIHF1ZXN0aW9uLCBTZWxmLUF0dGVudGlvbiBsaW5rcyBldmVyeSB3b3JkIGluIHlvdXIgcHJvbXB0IHRvIGl0cyBjb250ZXh0IHBhcnRuZXJzIGluIG1pbGxpc2Vjb25kcy4nLFxuICAgICAgdm9jYWJJZHM6IFsnc2VsZl9hdHRlbnRpb24nLCAncG9seXNlbXknLCAnYXR0ZW50aW9uX3dlaWdodCddLFxuICAgIH0sXG4gICAgc2VudGVuY2VEaXNwbGF5OiAnXCJUaGUgcm93ZXIgc3RlZXJlZCB0aGUgYm9hdCB0b3dhcmQgdGhlIG11ZGR5IFtCQU5LXSBvZiB0aGUgcml2ZXIuXCInLFxuICAgIHRhcmdldFdvcmRJZDogJ3Rva19iYW5rJyxcbiAgICB1bnJlc29sdmVkTGFiZWw6ICdCQU5LICg/KScsXG4gICAgcmVzb2x2ZWRMYWJlbDogJ0JBTksgPSBSSVZFUiBFREdFJyxcbiAgICByZXF1aXJlZENsdWVJZHM6IFsndG9rX3JpdmVyJywgJ3Rva19tdWRkeScsICd0b2tfYm9hdCddLFxuICAgIG1pblJlcXVpcmVkTGlua3M6IDIsXG4gICAgdG9rZW5zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAndG9rX2JhbmsnLFxuICAgICAgICB3b3JkOiAnQkFOSycsXG4gICAgICAgIHJvbGU6ICd0YXJnZXQnLFxuICAgICAgICBueDogMC4wLFxuICAgICAgICBueTogMC4wMixcbiAgICAgICAgbGlua0ZlZWRiYWNrOiAnVGFyZ2V0IGFtYmlndW91cyB3b3JkOiBjb25uZWN0IGNvbnRleHQgY2x1ZXMgdG8gQkFOSyEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0b2tfcml2ZXInLFxuICAgICAgICB3b3JkOiAnUklWRVInLFxuICAgICAgICByb2xlOiAnY2x1ZScsXG4gICAgICAgIG54OiAwLjYyLFxuICAgICAgICBueTogLTAuMzQsXG4gICAgICAgIGluaXRpYWxXZWlnaHQ6IDAuODgsXG4gICAgICAgIGxpbmtGZWVkYmFjazogJ1N0cm9uZyBjbHVlISBcIlJJVkVSXCIgcG9pbnRzIGRpcmVjdGx5IHRvIGEgc2hvcmVsaW5lIGJhbmsuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndG9rX211ZGR5JyxcbiAgICAgICAgd29yZDogJ01VRERZJyxcbiAgICAgICAgcm9sZTogJ2NsdWUnLFxuICAgICAgICBueDogLTAuNTgsXG4gICAgICAgIG55OiAtMC4zNCxcbiAgICAgICAgaW5pdGlhbFdlaWdodDogMC44MixcbiAgICAgICAgbGlua0ZlZWRiYWNrOiAnR3JlYXQgY29udGV4dCEgXCJNVUREWVwiIGRlc2NyaWJlcyBlYXJ0aCBhbG9uZyB3YXRlci4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0b2tfYm9hdCcsXG4gICAgICAgIHdvcmQ6ICdCT0FUJyxcbiAgICAgICAgcm9sZTogJ2NsdWUnLFxuICAgICAgICBueDogLTAuNjAsXG4gICAgICAgIG55OiAwLjQyLFxuICAgICAgICBpbml0aWFsV2VpZ2h0OiAwLjc4LFxuICAgICAgICBsaW5rRmVlZGJhY2s6ICdIZWxwZnVsIGNsdWUhIEEgXCJCT0FUXCIgdHJhdmVscyB0b3dhcmQgYSByaXZlciBiYW5rLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Rva192YXVsdF9kaXN0cmFjdG9yJyxcbiAgICAgICAgd29yZDogJ1NURUVSRUQnLFxuICAgICAgICByb2xlOiAnbmV1dHJhbCcsXG4gICAgICAgIG54OiAwLjAsXG4gICAgICAgIG55OiAtMC41OCxcbiAgICAgICAgaW5pdGlhbFdlaWdodDogMC4yOCxcbiAgICAgICAgbGlua0ZlZWRiYWNrOiAnXCJTVEVFUkVEXCIgaXMgYW4gYWN0aW9uIHZlcmJcdTIwMTRoZWxwZnVsLCBidXQgbG9vayBmb3Igc3Ryb25nZXIgbmF0dXJlIGNsdWVzIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Rva190aXJlZCcsXG4gICAgICAgIHdvcmQ6ICdUSVJFRCcsXG4gICAgICAgIHJvbGU6ICd0cmFwJyxcbiAgICAgICAgbng6IDAuNjAsXG4gICAgICAgIG55OiAwLjQyLFxuICAgICAgICBpbml0aWFsV2VpZ2h0OiAwLjEyLFxuICAgICAgICBsaW5rRmVlZGJhY2s6ICdcIlRJUkVEXCIgZGVzY3JpYmVzIHRoZSByb3dlciwgbm90IHRoZSBiYW5rISBMb29rIGZvciB3YXRlciBvciBsYW5kIGNsdWVzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29tcGxldGlvblN1bW1hcnk6XG4gICAgICAnU2VsZi1BdHRlbnRpb24gaWxsdW1pbmF0ZWQgQkFOSyBhcyBcIlJJVkVSIEVER0VcIiBieSByb3V0aW5nIGhpZ2ggYXR0ZW50aW9uIHdlaWdodHMgZnJvbSBSSVZFUiwgTVVERFksIGFuZCBCT0FUIScsXG4gICAgcmVhbFdvcmxkQ29ubmVjdGlvbjpcbiAgICAgICdXaXRob3V0IFNlbGYtQXR0ZW50aW9uLCBvbGRlciBBSSBtb2RlbHMgZ2F2ZSBcImJhbmtcIiBvbmUgYmxlbmRlZCBhdmVyYWdlIG1lYW5pbmdcdTIwMTRjYXVzaW5nIGZ1bm55IHRyYW5zbGF0aW9uIG1pc3Rha2VzIScsXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBMRVZFTCAyQiBcdTIwMTQgU2VsZi1BdHRlbnRpb24gV2ViOiBQb2x5c2VteSAoXCJCYW5rXCIgPSBNb25leSBWYXVsdClcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdsdmwyX2JhbmtfdmF1bHQnLFxuICAgIGxldmVsTnVtYmVyOiAyLFxuICAgIGJhZGdlOiAnTFZMIDJCJyxcbiAgICB0aXRsZTogJ1NlbGYtQXR0ZW50aW9uOiBWYXVsdCBcIkJhbmtcIicsXG4gICAgbW9kZTogJ2F0dGVudGlvbicsXG4gICAgb2JqZWN0aXZlRGVza3RvcDpcbiAgICAgICdTYW1lIHdvcmQsIGJyYW5kLW5ldyBjb250ZXh0ISBEcmFnIGF0dGVudGlvbiBhcmNzIGJldHdlZW4gQkFOSyBhbmQgdGhlIGZpbmFuY2UgY2x1ZXMgKFZBVUxULCBTQVZJTkdTLCBERVBPU0lURUQpLicsXG4gICAgb2JqZWN0aXZlVG91Y2g6XG4gICAgICAnU2FtZSB3b3JkLCBuZXcgY29udGV4dCEgRHJhZyBhdHRlbnRpb24gYXJjcyBiZXR3ZWVuIEJBTksgYW5kIHRoZSBmaW5hbmNlIGNsdWVzIChWQVVMVCwgU0FWSU5HUywgREVQT1NJVEVEKS4nLFxuICAgIHZvY2FiSWRzOiBbJ3BvbHlzZW15JywgJ3NlbGZfYXR0ZW50aW9uJywgJ2F0dGVudGlvbl93ZWlnaHQnXSxcbiAgICBzZW50ZW5jZURpc3BsYXk6ICdcIk1heWEgZGVwb3NpdGVkIGhlciBiaXJ0aGRheSBzYXZpbmdzIGluc2lkZSB0aGUgbG9ja2VkIFtCQU5LXSB2YXVsdC5cIicsXG4gICAgdGFyZ2V0V29yZElkOiAndG9rX2JhbmsyJyxcbiAgICB1bnJlc29sdmVkTGFiZWw6ICdCQU5LICg/KScsXG4gICAgcmVzb2x2ZWRMYWJlbDogJ0JBTksgPSBNT05FWSBWQVVMVCcsXG4gICAgcmVxdWlyZWRDbHVlSWRzOiBbJ3Rva192YXVsdCcsICd0b2tfc2F2aW5ncycsICd0b2tfZGVwb3NpdGVkJ10sXG4gICAgbWluUmVxdWlyZWRMaW5rczogMixcbiAgICB0b2tlbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0b2tfYmFuazInLFxuICAgICAgICB3b3JkOiAnQkFOSycsXG4gICAgICAgIHJvbGU6ICd0YXJnZXQnLFxuICAgICAgICBueDogMC4wLFxuICAgICAgICBueTogMC4wMixcbiAgICAgICAgbGlua0ZlZWRiYWNrOiAnQ29ubmVjdCBmaW5hbmNlIGNsdWVzIHRvIGlsbHVtaW5hdGUgdGhpcyBtZWFuaW5nIG9mIEJBTkshJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndG9rX3ZhdWx0JyxcbiAgICAgICAgd29yZDogJ1ZBVUxUJyxcbiAgICAgICAgcm9sZTogJ2NsdWUnLFxuICAgICAgICBueDogMC42MixcbiAgICAgICAgbnk6IC0wLjMyLFxuICAgICAgICBpbml0aWFsV2VpZ2h0OiAwLjkxLFxuICAgICAgICBsaW5rRmVlZGJhY2s6ICdEaXJlY3QgaGl0ISBcIlZBVUxUXCIgc3Ryb25nbHkgc2lnbmFscyBhIGZpbmFuY2lhbCBiYW5rLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Rva19zYXZpbmdzJyxcbiAgICAgICAgd29yZDogJ1NBVklOR1MnLFxuICAgICAgICByb2xlOiAnY2x1ZScsXG4gICAgICAgIG54OiAtMC42MCxcbiAgICAgICAgbnk6IC0wLjMyLFxuICAgICAgICBpbml0aWFsV2VpZ2h0OiAwLjg1LFxuICAgICAgICBsaW5rRmVlZGJhY2s6ICdTdHJvbmcgbWF0Y2ghIFBlb3BsZSBzdG9yZSBcIlNBVklOR1NcIiBpbiBhIG1vbmV5IGJhbmsuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndG9rX2RlcG9zaXRlZCcsXG4gICAgICAgIHdvcmQ6ICdERVBPU0lURUQnLFxuICAgICAgICByb2xlOiAnY2x1ZScsXG4gICAgICAgIG54OiAtMC41OCxcbiAgICAgICAgbnk6IDAuNDQsXG4gICAgICAgIGluaXRpYWxXZWlnaHQ6IDAuODAsXG4gICAgICAgIGxpbmtGZWVkYmFjazogJ1Nwb3Qgb24hIFwiREVQT1NJVEVEXCIgaXMgYSBjbGFzc2ljIGJhbmtpbmcgYWN0aW9uLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Rva19iaXJ0aGRheScsXG4gICAgICAgIHdvcmQ6ICdCSVJUSERBWScsXG4gICAgICAgIHJvbGU6ICd0cmFwJyxcbiAgICAgICAgbng6IDAuNjAsXG4gICAgICAgIG55OiAwLjQ0LFxuICAgICAgICBpbml0aWFsV2VpZ2h0OiAwLjE0LFxuICAgICAgICBsaW5rRmVlZGJhY2s6ICdcIkJJUlRIREFZXCIgdGVsbHMgdXMgd2h5IE1heWEgZ290IG1vbmV5LCBub3Qgd2hhdCBcImJhbmtcIiBtZWFucyEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0b2tfbWF5YScsXG4gICAgICAgIHdvcmQ6ICdNQVlBJyxcbiAgICAgICAgcm9sZTogJ25ldXRyYWwnLFxuICAgICAgICBueDogMC4wLFxuICAgICAgICBueTogLTAuNTgsXG4gICAgICAgIGluaXRpYWxXZWlnaHQ6IDAuMjIsXG4gICAgICAgIGxpbmtGZWVkYmFjazogJ1wiTUFZQVwiIGlzIHRoZSBwZXJzb25cdTIwMTRsaW5rIHdvcmRzIGRpcmVjdGx5IHJlbGF0ZWQgdG8gbW9uZXkgYW5kIHZhdWx0cyEnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvbXBsZXRpb25TdW1tYXJ5OlxuICAgICAgJ1NhbWUgNCBsZXR0ZXJzXHUyMDE0dG90YWxseSBkaWZmZXJlbnQgbWVhbmluZyEgU2VsZi1BdHRlbnRpb24gc2hpZnRlZCBCQU5LIGludG8gXCJNT05FWSBWQVVMVFwiIHVzaW5nIFZBVUxULCBTQVZJTkdTLCBhbmQgREVQT1NJVEVELicsXG4gICAgcmVhbFdvcmxkQ29ubmVjdGlvbjpcbiAgICAgICdUcmFuc2Zvcm1lcnMgZHluYW1pY2FsbHkgc2hpZnQgYSB3b3JkXFwncyB2ZWN0b3IgZGVwZW5kaW5nIG9uIGl0cyBhdHRlbnRpb24gbGlua3MsIGdpdmluZyBldmVyeSB3b3JkIGEgZnJlc2ggY29udGV4dHVhbCBtZWFuaW5nIGluIGV2ZXJ5IHNlbnRlbmNlLicsXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBMRVZFTCAzQSBcdTIwMTQgU2VsZi1BdHRlbnRpb24gV2ViOiBQcm9ub3VuIFJlc29sdXRpb24gKFwiVG9vIEJpZ1wiKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2x2bDNfcHJvbm91bl9iaWcnLFxuICAgIGxldmVsTnVtYmVyOiAzLFxuICAgIGJhZGdlOiAnTFZMIDNBJyxcbiAgICB0aXRsZTogJ1Byb25vdW4gUmVzb2x1dGlvbjogXCJUb28gQmlnXCInLFxuICAgIG1vZGU6ICdhdHRlbnRpb24nLFxuICAgIG9iamVjdGl2ZURlc2t0b3A6XG4gICAgICAnV2hhdCBkb2VzIElUIHJlZmVyIHRvPyBEcmFnIGF0dGVudGlvbiBhcmNzIGZyb20gSVQgdG8gdGhlIGNsdWUgKFRPTyBCSUcpIGFuZCB0aGUgbWF0Y2hpbmcgb2JqZWN0IScsXG4gICAgb2JqZWN0aXZlVG91Y2g6XG4gICAgICAnV2hhdCBkb2VzIElUIHJlZmVyIHRvPyBEcmFnIGF0dGVudGlvbiBhcmNzIGZyb20gSVQgdG8gdGhlIGNsdWUgKFRPTyBCSUcpIGFuZCB0aGUgbWF0Y2hpbmcgb2JqZWN0IScsXG4gICAgdm9jYWJJZHM6IFsncHJvbm91bl9yZXNvbHV0aW9uJywgJ3NlbGZfYXR0ZW50aW9uJywgJ2F0dGVudGlvbl93ZWlnaHQnXSxcbiAgICBjb25jZXB0UG9wdXA6IHtcbiAgICAgIGlkOiAnY29uY2VwdF9wcm9ub3VuJyxcbiAgICAgIGtpY2tlcjogJ05ldyBDb25jZXB0IFVubG9ja2VkIFx1MjAyMiBMZXZlbCAzJyxcbiAgICAgIHRpdGxlOiAnU29sdmluZyBQcm9ub3VuIE15c3RlcmllcyEnLFxuICAgICAgcGFyYWdyYXBoczogW1xuICAgICAgICAnU2hvcnQgd29yZHMgbGlrZSBcIml0XCIsIFwiaGVcIiwgb3IgXCJ0aGV5XCIgYXJlIGNhbGxlZCBwcm9ub3Vucy4gVGhleSBoYXZlIG5vIG1lYW5pbmcgYnkgdGhlbXNlbHZlc1x1MjAxNHRoZXkgYm9ycm93IG1lYW5pbmcgZnJvbSBhbiBlYXJsaWVyIG5vdW4uJyxcbiAgICAgICAgJ1JlYWQgY2FyZWZ1bGx5OiBcIlRoZSB0cm9waHkgZGlkblxcJ3QgZml0IGluIHRoZSBzdWl0Y2FzZSBiZWNhdXNlIElUIHdhcyB0b28gYmlnLlwiIFVzZSBTZWxmLUF0dGVudGlvbiB0byBjb25uZWN0IElUIHRvIGJvdGggdGhlIHJlYXNvbiBjbHVlIGFuZCB0aGUgZXhhY3Qgb2JqZWN0IScsXG4gICAgICBdLFxuICAgICAgcmVhbFdvcmxkTm90ZTpcbiAgICAgICAgJ1JlYWwtV29ybGQgQUk6IFRoaXMgZmFtb3VzIHRlc3QgaXMgY2FsbGVkIGEgV2lub2dyYWQgU2NoZW1hXHUyMDE0YSBjbGFzc2ljIGJlbmNobWFyayBzaG93aW5nIGhvdyBBSSB1c2VzIFNlbGYtQXR0ZW50aW9uIGZvciBjb21tb24tc2Vuc2UgcmVhc29uaW5nLicsXG4gICAgICB2b2NhYklkczogWydwcm9ub3VuX3Jlc29sdXRpb24nLCAnc2VsZl9hdHRlbnRpb24nXSxcbiAgICB9LFxuICAgIHNlbnRlbmNlRGlzcGxheTogJ1wiVGhlIHRyb3BoeSBkaWRuXFwndCBmaXQgaW4gdGhlIHN1aXRjYXNlIGJlY2F1c2UgW0lUXSB3YXMgdG9vIGJpZy5cIicsXG4gICAgdGFyZ2V0V29yZElkOiAndG9rX2l0X2JpZycsXG4gICAgdW5yZXNvbHZlZExhYmVsOiAnSVQgKD8pJyxcbiAgICByZXNvbHZlZExhYmVsOiAnSVQgPSBUSEUgVFJPUEhZJyxcbiAgICByZXF1aXJlZENsdWVJZHM6IFsndG9rX3Ryb3BoeScsICd0b2tfdG9vX2JpZyddLFxuICAgIG1pblJlcXVpcmVkTGlua3M6IDIsXG4gICAgdG9rZW5zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAndG9rX2l0X2JpZycsXG4gICAgICAgIHdvcmQ6ICdJVCcsXG4gICAgICAgIHJvbGU6ICd0YXJnZXQnLFxuICAgICAgICBueDogMC4wLFxuICAgICAgICBueTogMC4wNCxcbiAgICAgICAgbGlua0ZlZWRiYWNrOiAnTGluayBJVCB0byB0aGUgcmVhc29uIGNsdWUgYW5kIHRoZSBtYXRjaGluZyBub3VuIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Rva190cm9waHknLFxuICAgICAgICB3b3JkOiAnVFJPUEhZJyxcbiAgICAgICAgcm9sZTogJ2NsdWUnLFxuICAgICAgICBueDogLTAuNjAsXG4gICAgICAgIG55OiAtMC4zNCxcbiAgICAgICAgaW5pdGlhbFdlaWdodDogMC45MixcbiAgICAgICAgbGlua0ZlZWRiYWNrOiAnWWVzISBUaGUgVFJPUEhZIGlzIHRoZSBvYmplY3QgdGhhdCB3YXMgdG9vIGJpZyB0byBmaXQgaW5zaWRlIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Rva190b29fYmlnJyxcbiAgICAgICAgd29yZDogJ1RPTyBCSUcnLFxuICAgICAgICByb2xlOiAnY2x1ZScsXG4gICAgICAgIG54OiAwLjYwLFxuICAgICAgICBueTogLTAuMzQsXG4gICAgICAgIGluaXRpYWxXZWlnaHQ6IDAuODksXG4gICAgICAgIGxpbmtGZWVkYmFjazogJ0tleSByZWFzb24gY2x1ZSEgQmVpbmcgXCJUT08gQklHXCIgZXhwbGFpbnMgd2h5IHRoZSB0cm9waHkgY291bGRuXFwndCBmaXQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndG9rX3N1aXRjYXNlX3RyYXAnLFxuICAgICAgICB3b3JkOiAnU1VJVENBU0UnLFxuICAgICAgICByb2xlOiAndHJhcCcsXG4gICAgICAgIG54OiAtMC41OCxcbiAgICAgICAgbnk6IDAuNDQsXG4gICAgICAgIGluaXRpYWxXZWlnaHQ6IDAuMTUsXG4gICAgICAgIGxpbmtGZWVkYmFjazogJ1dhaXQhIElmIHRoZSBTVUlUQ0FTRSB3ZXJlIHRvbyBiaWcsIHRoZSB0cm9waHkgV09VTEQgZml0IGVhc2lseSEgVHJ5IHRoZSBvdGhlciBub3VuLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Rva19maXQnLFxuICAgICAgICB3b3JkOiBcIkRJRE4nVCBGSVRcIixcbiAgICAgICAgcm9sZTogJ25ldXRyYWwnLFxuICAgICAgICBueDogMC41OCxcbiAgICAgICAgbnk6IDAuNDQsXG4gICAgICAgIGluaXRpYWxXZWlnaHQ6IDAuNDIsXG4gICAgICAgIGxpbmtGZWVkYmFjazogJ1wiRElETlxcJ1QgRklUXCIgc2V0cyB1cCB0aGUgcHV6emxlXHUyMDE0bm93IGxpbmsgVE9PIEJJRyBhbmQgdGhlIG9iamVjdCB0aGF0IGNvdWxkblxcJ3QgZml0IScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29tcGxldGlvblN1bW1hcnk6XG4gICAgICAnQXdlc29tZSByZWFzb25pbmchIEJ5IGF0dGVuZGluZyB0byBUT08gQklHIGFuZCBUUk9QSFksIHRoZSBUcmFuc2Zvcm1lciByZXNvbHZlZCBJVCA9IFRIRSBUUk9QSFkhJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ0FJIHRyYW5zbGF0b3JzIHJlbHkgb24gUHJvbm91biBSZXNvbHV0aW9uIHNvIGxhbmd1YWdlcyB3aXRoIGdlbmRlcmVkIHByb25vdW5zIHRyYW5zbGF0ZSBcIml0XCIgYWNjdXJhdGVseS4nLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gTEVWRUwgM0IgXHUyMDE0IFNlbGYtQXR0ZW50aW9uIFdlYjogUHJvbm91biBSZXNvbHV0aW9uIChcIlRvbyBTbWFsbFwiKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2x2bDNfcHJvbm91bl9zbWFsbCcsXG4gICAgbGV2ZWxOdW1iZXI6IDMsXG4gICAgYmFkZ2U6ICdMVkwgM0InLFxuICAgIHRpdGxlOiAnUHJvbm91biBSZXNvbHV0aW9uOiBcIlRvbyBTbWFsbFwiJyxcbiAgICBtb2RlOiAnYXR0ZW50aW9uJyxcbiAgICBvYmplY3RpdmVEZXNrdG9wOlxuICAgICAgJ05vdGljZSBPTkUgd29yZCBjaGFuZ2VkOiBcInRvbyBzbWFsbFwiISBEcmFnIGF0dGVudGlvbiBhcmNzIGZyb20gSVQgdG8gdGhlIG5ldyBjbHVlIGFuZCBtYXRjaGluZyBvYmplY3QuJyxcbiAgICBvYmplY3RpdmVUb3VjaDpcbiAgICAgICdOb3RpY2UgT05FIHdvcmQgY2hhbmdlZDogXCJ0b28gc21hbGxcIiEgRHJhZyBhdHRlbnRpb24gYXJjcyBmcm9tIElUIHRvIHRoZSBuZXcgY2x1ZSBhbmQgbWF0Y2hpbmcgb2JqZWN0LicsXG4gICAgdm9jYWJJZHM6IFsncHJvbm91bl9yZXNvbHV0aW9uJywgJ2F0dGVudGlvbl93ZWlnaHQnLCAnc2VsZl9hdHRlbnRpb24nXSxcbiAgICBzZW50ZW5jZURpc3BsYXk6ICdcIlRoZSB0cm9waHkgZGlkblxcJ3QgZml0IGluIHRoZSBzdWl0Y2FzZSBiZWNhdXNlIFtJVF0gd2FzIHRvbyBzbWFsbC5cIicsXG4gICAgdGFyZ2V0V29yZElkOiAndG9rX2l0X3NtYWxsJyxcbiAgICB1bnJlc29sdmVkTGFiZWw6ICdJVCAoPyknLFxuICAgIHJlc29sdmVkTGFiZWw6ICdJVCA9IFRIRSBTVUlUQ0FTRScsXG4gICAgcmVxdWlyZWRDbHVlSWRzOiBbJ3Rva19zdWl0Y2FzZV9nb29kJywgJ3Rva190b29fc21hbGwnXSxcbiAgICBtaW5SZXF1aXJlZExpbmtzOiAyLFxuICAgIHRva2VuczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3Rva19pdF9zbWFsbCcsXG4gICAgICAgIHdvcmQ6ICdJVCcsXG4gICAgICAgIHJvbGU6ICd0YXJnZXQnLFxuICAgICAgICBueDogMC4wLFxuICAgICAgICBueTogMC4wNCxcbiAgICAgICAgbGlua0ZlZWRiYWNrOiAnT25lIHdvcmQgY2hhbmdlZCEgTGluayBJVCB0byBpdHMgbmV3IGNvbnRleHR1YWwgcGFydG5lcnMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndG9rX3N1aXRjYXNlX2dvb2QnLFxuICAgICAgICB3b3JkOiAnU1VJVENBU0UnLFxuICAgICAgICByb2xlOiAnY2x1ZScsXG4gICAgICAgIG54OiAtMC42MCxcbiAgICAgICAgbnk6IDAuNDIsXG4gICAgICAgIGluaXRpYWxXZWlnaHQ6IDAuOTMsXG4gICAgICAgIGxpbmtGZWVkYmFjazogJ1Nwb3Qgb24hIFRoZSBTVUlUQ0FTRSBpcyB0aGUgY29udGFpbmVyIHRoYXQgd2FzIHRvbyBzbWFsbCEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0b2tfdG9vX3NtYWxsJyxcbiAgICAgICAgd29yZDogJ1RPTyBTTUFMTCcsXG4gICAgICAgIHJvbGU6ICdjbHVlJyxcbiAgICAgICAgbng6IDAuNjAsXG4gICAgICAgIG55OiAtMC4zNCxcbiAgICAgICAgaW5pdGlhbFdlaWdodDogMC45MCxcbiAgICAgICAgbGlua0ZlZWRiYWNrOiAnS2V5IGNsdWUhIENoYW5naW5nIFwiYmlnXCIgdG8gXCJUT08gU01BTExcIiBmbGlwcyB0aGUgYXR0ZW50aW9uIGFyYyEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0b2tfdHJvcGh5X3RyYXAnLFxuICAgICAgICB3b3JkOiAnVFJPUEhZJyxcbiAgICAgICAgcm9sZTogJ3RyYXAnLFxuICAgICAgICBueDogLTAuNjAsXG4gICAgICAgIG55OiAtMC4zNCxcbiAgICAgICAgaW5pdGlhbFdlaWdodDogMC4xNCxcbiAgICAgICAgbGlua0ZlZWRiYWNrOiAnSG9sZCBvbiEgSWYgdGhlIFRST1BIWSB3ZXJlIHRvbyBzbWFsbCwgaXQgd291bGQgZml0IHdpdGggbG90cyBvZiByb29tIHRvIHNwYXJlIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3Rva19maXQyJyxcbiAgICAgICAgd29yZDogXCJESUROJ1QgRklUXCIsXG4gICAgICAgIHJvbGU6ICduZXV0cmFsJyxcbiAgICAgICAgbng6IDAuNTgsXG4gICAgICAgIG55OiAwLjQyLFxuICAgICAgICBpbml0aWFsV2VpZ2h0OiAwLjQwLFxuICAgICAgICBsaW5rRmVlZGJhY2s6ICdHb29kIGNvbnRleHRcdTIwMTRub3cgY29ubmVjdCBUT08gU01BTEwgYW5kIHRoZSBjb250YWluZXIgdGhhdCByYW4gb3V0IG9mIHJvb20hJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb21wbGV0aW9uU3VtbWFyeTpcbiAgICAgICdNYXN0ZXJwaWVjZSEgQ2hhbmdpbmcganVzdCBvbmUgd29yZCBmbGlwcGVkIHRoZSBlbnRpcmUgU2VsZi1BdHRlbnRpb24gd2ViIGZyb20gVFJPUEhZIHRvIFNVSVRDQVNFIScsXG4gICAgcmVhbFdvcmxkQ29ubmVjdGlvbjpcbiAgICAgICdZb3UganVzdCBwcmFjdGljZWQgdGhlIGV4YWN0IGNvcmUgaWRlYXNcdTIwMTRXb3JkIEVtYmVkZGluZ3MgYW5kIFRyYW5zZm9ybWVyIFNlbGYtQXR0ZW50aW9uXHUyMDE0dGhhdCBwb3dlciBtb2Rlcm4gQUkgYXNzaXN0YW50cyEnLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBBdWRpb0NvbnRyb2xsZXIgfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBTVEFHRVMgfSBmcm9tICcuLi9kYXRhL2xldmVscyc7XG5pbXBvcnQge1xuICBBdHRlbnRpb25Ub2tlbkRlZixcbiAgR2FtZVNjcmVlbixcbiAgTWV0ZXJVcGRhdGVQYXlsb2FkLFxuICBTdGFnZUNvbmZpZyxcbiAgVmVjdG9yQW5jaG9yTm9kZSxcbiAgVmVjdG9yRHJhZ2dhYmxlTm9kZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgUGxheUJvdW5kcyB7XG4gIGN4OiBudW1iZXI7XG4gIGN5OiBudW1iZXI7XG4gIGhhbGZXOiBudW1iZXI7XG4gIGhhbGZIOiBudW1iZXI7XG4gIHNjYWxlOiBudW1iZXI7XG4gIGlzQ29tcGFjdDogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIEFtYmllbnRXb3JkIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIG9yYjogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBsYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHBoYXNlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBWZWN0b3JBbmNob3JWaXN1YWwge1xuICBkZWY6IFZlY3RvckFuY2hvck5vZGU7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgb3JiOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgdGFnVGV4dD86IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB3b3JsZFg6IG51bWJlcjtcbiAgd29ybGRZOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBWZWN0b3JEcmFnZ2FibGVWaXN1YWwge1xuICBkZWY6IFZlY3RvckRyYWdnYWJsZU5vZGU7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgb3JiOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgbng6IG51bWJlcjtcbiAgbnk6IG51bWJlcjtcbiAgbG9ja2VkOiBib29sZWFuO1xuICBkcmFnZ2luZzogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIEF0dGVudGlvblRva2VuVmlzdWFsIHtcbiAgZGVmOiBBdHRlbnRpb25Ub2tlbkRlZjtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBvcmI6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgbGFiZWw6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBtZWFuaW5nQmFkZ2U/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgd29ybGRYOiBudW1iZXI7XG4gIHdvcmxkWTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQXR0ZW50aW9uQXJjTGluayB7XG4gIGZyb21JZDogc3RyaW5nO1xuICB0b0lkOiBzdHJpbmc7XG4gIHdlaWdodDogbnVtYmVyO1xuICBraW5kOiAnY2x1ZScgfCAnbmV1dHJhbCcgfCAndHJhcCc7XG4gIHB1bHNlUGhhc2U6IG51bWJlcjtcbiAgd2VpZ2h0QmFkZ2U6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBleHBpcmVzQXQ/OiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVDYWxsYmFja3Mge1xuICBvbkh1ZFVwZGF0ZTogKHNjb3JlOiBudW1iZXIsIGNvbXBsZXRlZDogbnVtYmVyLCB0b3RhbDogbnVtYmVyKSA9PiB2b2lkO1xuICBvbk1ldGVyVXBkYXRlOiAocGF5bG9hZDogTWV0ZXJVcGRhdGVQYXlsb2FkKSA9PiB2b2lkO1xuICBvblRvYXN0OiAobWVzc2FnZTogc3RyaW5nKSA9PiB2b2lkO1xuICBvblN0YWdlQ29tcGxldGU6IChzdGFnZTogU3RhZ2VDb25maWcsIHNjb3JlOiBudW1iZXIpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBDb25zdGVsbGF0aW9uU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGF1ZGlvITogQXVkaW9Db250cm9sbGVyO1xuICBwcml2YXRlIGNhbGxiYWNrcyE6IFNjZW5lQ2FsbGJhY2tzO1xuXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBncmlkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGFyY0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIGJvdW5kczogUGxheUJvdW5kcyA9IHsgY3g6IDY0MCwgY3k6IDM2MCwgaGFsZlc6IDQwMCwgaGFsZkg6IDIwMCwgc2NhbGU6IDEsIGlzQ29tcGFjdDogZmFsc2UgfTtcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHN0YWdlSW5kZXggPSAwO1xuICBwcml2YXRlIHN0YWdlOiBTdGFnZUNvbmZpZyA9IFNUQUdFU1swXTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgbW9kYWxCbG9ja2luZ0lucHV0ID0gZmFsc2U7XG4gIHByaXZhdGUgc3RhZ2VTb2x2ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhbGVydEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGtleXNEb3duID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUga2V5Ym9hcmRTZWxlY3RlZElkeCA9IDA7XG5cbiAgLy8gVGl0bGUgYW1iaWVudCBub2Rlc1xuICBwcml2YXRlIGFtYmllbnRXb3JkczogQW1iaWVudFdvcmRbXSA9IFtdO1xuXG4gIC8vIFZlY3RvciBNYXAgc3RhdGVcbiAgcHJpdmF0ZSB2ZWN0b3JBbmNob3JzOiBWZWN0b3JBbmNob3JWaXN1YWxbXSA9IFtdO1xuICBwcml2YXRlIHZlY3RvckRyYWdnYWJsZXM6IFZlY3RvckRyYWdnYWJsZVZpc3VhbFtdID0gW107XG4gIHByaXZhdGUgYXhpc1RleHRzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgc3RhZ2VCYW5uZXJUZXh0PzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZHJpZnRYID0gMDtcbiAgcHJpdmF0ZSBkcmlmdFkgPSAwO1xuICBwcml2YXRlIGFjdGl2ZURyYWdOb2RlOiBWZWN0b3JEcmFnZ2FibGVWaXN1YWwgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0QWxlcnRPcHBvc2l0ZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcblxuICAvLyBBdHRlbnRpb24gV2ViIHN0YXRlXG4gIHByaXZhdGUgYXR0ZW50aW9uVG9rZW5zOiBBdHRlbnRpb25Ub2tlblZpc3VhbFtdID0gW107XG4gIHByaXZhdGUgYXR0ZW50aW9uTGlua3M6IEF0dGVudGlvbkFyY0xpbmtbXSA9IFtdO1xuICBwcml2YXRlIGxpbmtEcmFnU291cmNlOiBBdHRlbnRpb25Ub2tlblZpc3VhbCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNlbGVjdGVkVG9rZW5Gb3JUYXA6IEF0dGVudGlvblRva2VuVmlzdWFsIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcG9pbnRlcldvcmxkID0geyB4OiAwLCB5OiAwIH07XG5cbiAgLy8gRmxvYXRpbmcgcGFydGljbGVzIC8gY2VsZWJyYXRpb24gcmluZ3NcbiAgcHJpdmF0ZSByaW5nczogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlcjsgcjogbnVtYmVyOyBtYXhSOiBudW1iZXI7IGNvbG9yOiBudW1iZXI7IGFscGhhOiBudW1iZXIgfT4gPSBbXTtcbiAgcHJpdmF0ZSBzdGFyczogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlcjsgdng6IG51bWJlcjsgdnk6IG51bWJlcjsgbGlmZTogbnVtYmVyOyBtYXhMaWZlOiBudW1iZXI7IGNvbG9yOiBudW1iZXI7IHNpemU6IG51bWJlciB9PiA9IFtdO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0NvbnN0ZWxsYXRpb25TY2VuZScgfSk7XG4gIH1cblxuICBjb25maWd1cmUoYXVkaW86IEF1ZGlvQ29udHJvbGxlciwgY2FsbGJhY2tzOiBTY2VuZUNhbGxiYWNrcyk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZ19jb25zdGVsbGF0aW9uJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jb25zdGVsbGF0aW9uX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnb3JiX2N5YW4nLCAnYXNzZXRzL3Nwcml0ZXMvbm9kZV9vcmJfY3lhbi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ29yYl9nb2xkJywgJ2Fzc2V0cy9zcHJpdGVzL25vZGVfb3JiX2dvbGQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdvcmJfbWFnZW50YScsICdhc3NldHMvc3ByaXRlcy9ub2RlX29yYl9tYWdlbnRhLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFNpbmdsZXRvbiBzY2VuZSByZXNldHNcbiAgICB0aGlzLmFtYmllbnRXb3JkcyA9IFtdO1xuICAgIHRoaXMudmVjdG9yQW5jaG9ycyA9IFtdO1xuICAgIHRoaXMudmVjdG9yRHJhZ2dhYmxlcyA9IFtdO1xuICAgIHRoaXMuYXhpc1RleHRzID0gW107XG4gICAgdGhpcy5hdHRlbnRpb25Ub2tlbnMgPSBbXTtcbiAgICB0aGlzLmF0dGVudGlvbkxpbmtzID0gW107XG4gICAgdGhpcy5yaW5ncyA9IFtdO1xuICAgIHRoaXMuc3RhcnMgPSBbXTtcbiAgICB0aGlzLmFjdGl2ZURyYWdOb2RlID0gbnVsbDtcbiAgICB0aGlzLmxpbmtEcmFnU291cmNlID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkVG9rZW5Gb3JUYXAgPSBudWxsO1xuICAgIHRoaXMuc3RhZ2VTb2x2ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmFsZXJ0QWN0aXZlID0gZmFsc2U7XG5cbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYmdfY29uc3RlbGxhdGlvbicpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuZ3JpZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5hcmNHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDI1KTtcblxuICAgIHRoaXMuY29tcHV0ZUJvdW5kcyh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5maXRCYWNrZ3JvdW5kKCk7XG4gICAgdGhpcy5idWlsZFRpdGxlQW1iaWVudCgpO1xuICAgIHRoaXMuc2V0dXBQb2ludGVyTGlzdGVuZXJzKCk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMuY29tcHV0ZUJvdW5kcyhnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICAgIHRoaXMuZml0QmFja2dyb3VuZCgpO1xuICAgICAgdGhpcy5yZXBvc2l0aW9uQWN0aXZlU3RhZ2UoKTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlQm91bmRzKHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IGggPiB3ICYmIHcgPCA2MDA7XG4gICAgY29uc3QgaXNDb21wYWN0ID0gdyA8IDcwMCB8fCBoIDwgNDgwO1xuICAgIGNvbnN0IHRvcFNhZmUgPSBpc1BvcnRyYWl0ID8gMTY4IDogaXNDb21wYWN0ID8gNjIgOiA3NjtcbiAgICBjb25zdCBib3R0b21TYWZlID0gaXNQb3J0cmFpdCA/IDI1MCA6IGlzQ29tcGFjdCA/IDExMiA6IDEyNjtcbiAgICBjb25zdCBzaWRlU2FmZSA9IGlzUG9ydHJhaXQgPyAyNiA6IGlzQ29tcGFjdCA/IDQyIDogNzQ7XG5cbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgyMjAsIHcgLSBzaWRlU2FmZSAqIDIpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE2MCwgaCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcblxuICAgIHRoaXMuYm91bmRzID0ge1xuICAgICAgY3g6IHcgKiAwLjUsXG4gICAgICBjeTogdG9wU2FmZSArIGF2YWlsSCAqIDAuNSxcbiAgICAgIGhhbGZXOiBhdmFpbFcgKiAwLjQ4LFxuICAgICAgaGFsZkg6IGF2YWlsSCAqIDAuNDQsXG4gICAgICBzY2FsZTogaXNQb3J0cmFpdFxuICAgICAgICA/IE1hdGgubWF4KDAuNTYsIE1hdGgubWluKDAuNzgsIHcgLyA1MjApKVxuICAgICAgICA6IE1hdGgubWF4KDAuNjIsIE1hdGgubWluKDEuMDgsIE1hdGgubWluKHcgLyAxMTgwLCBoIC8gNjgwKSkpLFxuICAgICAgaXNDb21wYWN0LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGZpdEJhY2tncm91bmQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJnSW1hZ2UpIHJldHVybjtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpO1xuICAgIGNvbnN0IHNjYWxlWCA9IHcgLyB0aGlzLmJnSW1hZ2Uud2lkdGg7XG4gICAgY29uc3Qgc2NhbGVZID0gaCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQ7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFNjYWxlKE1hdGgubWF4KHNjYWxlWCwgc2NhbGVZKSk7XG4gIH1cblxuICBwcml2YXRlIG5vcm1Ub1dvcmxkKG54OiBudW1iZXIsIG55OiBudW1iZXIsIGFwcGx5RHJpZnQgPSBmYWxzZSk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgZHggPSBhcHBseURyaWZ0ID8gdGhpcy5kcmlmdFggOiAwO1xuICAgIGNvbnN0IGR5ID0gYXBwbHlEcmlmdCA/IHRoaXMuZHJpZnRZIDogMDtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5ib3VuZHMuY3ggKyAobnggKyBkeCkgKiB0aGlzLmJvdW5kcy5oYWxmVyxcbiAgICAgIHk6IHRoaXMuYm91bmRzLmN5IC0gKG55ICsgZHkpICogdGhpcy5ib3VuZHMuaGFsZkgsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgd29ybGRUb05vcm0oeDogbnVtYmVyLCB5OiBudW1iZXIsIHN1YnRyYWN0RHJpZnQgPSBmYWxzZSk6IHsgbng6IG51bWJlcjsgbnk6IG51bWJlciB9IHtcbiAgICBjb25zdCBkeCA9IHN1YnRyYWN0RHJpZnQgPyB0aGlzLmRyaWZ0WCA6IDA7XG4gICAgY29uc3QgZHkgPSBzdWJ0cmFjdERyaWZ0ID8gdGhpcy5kcmlmdFkgOiAwO1xuICAgIHJldHVybiB7XG4gICAgICBueDogKHggLSB0aGlzLmJvdW5kcy5jeCkgLyB0aGlzLmJvdW5kcy5oYWxmVyAtIGR4LFxuICAgICAgbnk6IC0oeSAtIHRoaXMuYm91bmRzLmN5KSAvIHRoaXMuYm91bmRzLmhhbGZIIC0gZHksXG4gICAgfTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gUFVCTElDIEFQSSAoY2FsbGVkIGJ5IG1haW4udHMgLyBVSSAvIHdpbmRvdy5nYW1lKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG5cbiAgc2hvd1RpdGxlU2NyZWVuKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLmNsZWFyU3RhZ2VPYmplY3RzKCk7XG4gICAgdGhpcy5zZXRBbWJpZW50VmlzaWJsZSh0cnVlKTtcbiAgfVxuXG4gIHN0YXJ0U3RhZ2UoaW5kZXg6IG51bWJlciwgcmVzZXRTY29yZSA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5zdGFnZUluZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oU1RBR0VTLmxlbmd0aCAtIDEsIGluZGV4KSk7XG4gICAgdGhpcy5zdGFnZSA9IFNUQUdFU1t0aGlzLnN0YWdlSW5kZXhdO1xuICAgIGlmIChyZXNldFNjb3JlKSB7XG4gICAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB9XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zdGFnZVNvbHZlZCA9IGZhbHNlO1xuICAgIHRoaXMuYWxlcnRBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmxhc3RBbGVydE9wcG9zaXRlSWQgPSBudWxsO1xuICAgIHRoaXMuZHJpZnRYID0gMDtcbiAgICB0aGlzLmRyaWZ0WSA9IDA7XG5cbiAgICB0aGlzLnNldEFtYmllbnRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmNsZWFyU3RhZ2VPYmplY3RzKCk7XG5cbiAgICBpZiAodGhpcy5zdGFnZS5tb2RlID09PSAndmVjdG9yJykge1xuICAgICAgdGhpcy5idWlsZFZlY3RvclN0YWdlKHRoaXMuc3RhZ2UpO1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uTWV0ZXJVcGRhdGUoe1xuICAgICAgICBsYWJlbDogJ0RJU1RBTkNFIE1FVEVSJyxcbiAgICAgICAgdmFsdWVUZXh0OiAnUkVBRFknLFxuICAgICAgICBwZXJjZW50OiAwLFxuICAgICAgICBzdGF0dXNUZXh0OiAnRHJhZyBhIGdsb3dpbmcgd29yZCBub2RlIG5lYXIgaXRzIHNlbWFudGljIHBhcnRuZXIuJyxcbiAgICAgICAgc3RhdGU6ICduZXV0cmFsJyxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJ1aWxkQXR0ZW50aW9uU3RhZ2UodGhpcy5zdGFnZSk7XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25NZXRlclVwZGF0ZSh7XG4gICAgICAgIGxhYmVsOiAnQVRURU5USU9OIFdFSUdIVCcsXG4gICAgICAgIHZhbHVlVGV4dDogJzAuMDAnLFxuICAgICAgICBwZXJjZW50OiAwLFxuICAgICAgICBzdGF0dXNUZXh0OiAnRHJhZyBhbiBhcmMgZnJvbSB0aGUgcHVycGxlIHRhcmdldCB3b3JkIHRvIGl0cyBjb250ZXh0IGNsdWVzLicsXG4gICAgICAgIHN0YXRlOiAnbmV1dHJhbCcsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmNhbGxiYWNrcz8ub25IdWRVcGRhdGUodGhpcy5zY29yZSwgMCwgdGhpcy5nZXRUb3RhbFRhcmdldHMoKSk7XG4gIH1cblxuICBzZXRQYXVzZWQocDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gcDtcbiAgfVxuXG4gIHNldE1vZGFsT3BlbihvcGVuOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbEJsb2NraW5nSW5wdXQgPSBvcGVuO1xuICAgIGlmIChvcGVuKSB7XG4gICAgICB0aGlzLmFjdGl2ZURyYWdOb2RlID0gbnVsbDtcbiAgICAgIHRoaXMubGlua0RyYWdTb3VyY2UgPSBudWxsO1xuICAgICAgdGhpcy5rZXlzRG93bi5jbGVhcigpO1xuICAgIH1cbiAgfVxuXG4gIHN0ZXBEZXRlcm1pbmlzdGljKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICBjb25zdCBkdCA9IChzZWNvbmRzIC8gc3RlcHMpICogMTAwMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIHRoaXMudXBkYXRlKHRoaXMudGltZS5ub3cgKyBpICogZHQsIGR0KTtcbiAgICB9XG4gIH1cblxuICBzb2x2ZUN1cnJlbnRTdGFnZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YWdlU29sdmVkKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc3RhZ2UubW9kZSA9PT0gJ3ZlY3RvcicpIHtcbiAgICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLnZlY3RvckRyYWdnYWJsZXMpIHtcbiAgICAgICAgaWYgKCFkLmxvY2tlZCkge1xuICAgICAgICAgIGQubnggPSBkLmRlZi50YXJnZXROeDtcbiAgICAgICAgICBkLm55ID0gZC5kZWYudGFyZ2V0Tnk7XG4gICAgICAgICAgZC5sb2NrZWQgPSB0cnVlO1xuICAgICAgICAgIGQub3JiLnNldFRleHR1cmUoJ29yYl9nb2xkJyk7XG4gICAgICAgICAgdGhpcy5zY29yZSArPSAxNTA7XG4gICAgICAgICAgY29uc3QgcG9zID0gdGhpcy5ub3JtVG9Xb3JsZChkLm54LCBkLm55LCB0cnVlKTtcbiAgICAgICAgICB0aGlzLnNwYXduQnVyc3QocG9zLngsIHBvcy55LCAweGZmZDM2OSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMuY2hlY2tWZWN0b3JDb21wbGV0aW9uKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHRhcmdldElkID0gdGhpcy5zdGFnZS50YXJnZXRXb3JkSWQhO1xuICAgICAgZm9yIChjb25zdCBjbHVlSWQgb2YgdGhpcy5zdGFnZS5yZXF1aXJlZENsdWVJZHMgPz8gW10pIHtcbiAgICAgICAgdGhpcy5jcmVhdGVPckJvb3N0QXR0ZW50aW9uTGluayh0YXJnZXRJZCwgY2x1ZUlkLCB0cnVlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBnZXRHYW1lU3RhdGVTbmFwc2hvdCgpIHtcbiAgICBjb25zdCBjb21wbGV0ZWRDb3VudCA9XG4gICAgICB0aGlzLnN0YWdlLm1vZGUgPT09ICd2ZWN0b3InXG4gICAgICAgID8gdGhpcy52ZWN0b3JEcmFnZ2FibGVzLmZpbHRlcigoZCkgPT4gZC5sb2NrZWQpLmxlbmd0aFxuICAgICAgICA6IHRoaXMuYXR0ZW50aW9uTGlua3MuZmlsdGVyKChsKSA9PiBsLmtpbmQgPT09ICdjbHVlJykubGVuZ3RoO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgc3RhZ2VJbmRleDogdGhpcy5zdGFnZUluZGV4LFxuICAgICAgc3RhZ2VJZDogdGhpcy5zdGFnZS5pZCxcbiAgICAgIG1vZGU6IHRoaXMuc3RhZ2UubW9kZSxcbiAgICAgIGNvbXBsZXRlZENvdW50LFxuICAgICAgdG90YWxUYXJnZXRzOiB0aGlzLmdldFRvdGFsVGFyZ2V0cygpLFxuICAgICAgYWxlcnRBY3RpdmU6IHRoaXMuYWxlcnRBY3RpdmUsXG4gICAgICBwbGF5ZXI6IHsgeDogTWF0aC5yb3VuZCh0aGlzLnBvaW50ZXJXb3JsZC54KSwgeTogTWF0aC5yb3VuZCh0aGlzLnBvaW50ZXJXb3JsZC55KSB9LFxuICAgIH07XG4gIH1cblxuICBnZXRDdXJyZW50U3RhZ2VJbmRleCgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnN0YWdlSW5kZXg7XG4gIH1cblxuICBnZXRTY29yZSgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnNjb3JlO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRUb3RhbFRhcmdldHMoKTogbnVtYmVyIHtcbiAgICBpZiAodGhpcy5zdGFnZS5tb2RlID09PSAndmVjdG9yJykge1xuICAgICAgcmV0dXJuIHRoaXMuc3RhZ2UuZHJhZ2dhYmxlcz8ubGVuZ3RoID8/IDA7XG4gICAgfVxuICAgIHJldHVybiB0aGlzLnN0YWdlLm1pblJlcXVpcmVkTGlua3MgPz8gMjtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gVElUTEUgU0NSRUVOIEFNQklFTlQgQ09OU1RFTExBVElPTlxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG5cbiAgcHJpdmF0ZSBidWlsZFRpdGxlQW1iaWVudCgpOiB2b2lkIHtcbiAgICBjb25zdCB3b3JkcyA9IFsnVE9LRU4nLCAnVkVDVE9SJywgJ1FVRUVOJywgJ0JBTksnLCAnUklWRVInLCAnVkFVTFQnLCAnQ09OVEVYVCcsICdBVFRFTkQnXTtcbiAgICBjb25zdCB0aW50cyA9IFsnb3JiX2N5YW4nLCAnb3JiX2dvbGQnLCAnb3JiX21hZ2VudGEnXTtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICB3b3Jkcy5mb3JFYWNoKCh3b3JkLCBpKSA9PiB7XG4gICAgICBjb25zdCBhbmdsZSA9IChpIC8gd29yZHMubGVuZ3RoKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3QgcnggPSB3ICogMC4zNjtcbiAgICAgIGNvbnN0IHJ5ID0gaCAqIDAuMzQ7XG4gICAgICBjb25zdCB4ID0gdyAqIDAuNSArIE1hdGguY29zKGFuZ2xlKSAqIHJ4O1xuICAgICAgY29uc3QgeSA9IGggKiAwLjUgKyBNYXRoLnNpbihhbmdsZSkgKiByeTtcbiAgICAgIGNvbnN0IG9yYiA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZSh4LCB5LCB0aW50c1tpICUgdGludHMubGVuZ3RoXSlcbiAgICAgICAgLnNldFNjYWxlKDAuMjQpXG4gICAgICAgIC5zZXRBbHBoYSgwLjc1KVxuICAgICAgICAuc2V0RGVwdGgoNik7XG4gICAgICBjb25zdCBsYWJlbCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KHgsIHkgKyAzNiwgd29yZCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2Q5ZDRmZicsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSgxOCwxMCw0NCwwLjY4KScsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA3LCB5OiAzIH0sXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0QWxwaGEoMC44MilcbiAgICAgICAgLnNldERlcHRoKDcpO1xuXG4gICAgICB0aGlzLmFtYmllbnRXb3Jkcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlICsgMS4zKSAqIDE0LFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUgKyAxLjMpICogMTAsXG4gICAgICAgIG9yYixcbiAgICAgICAgbGFiZWwsXG4gICAgICAgIHBoYXNlOiBpICogMC45LFxuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNldEFtYmllbnRWaXNpYmxlKHZpc2libGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGF3IG9mIHRoaXMuYW1iaWVudFdvcmRzKSB7XG4gICAgICBhdy5vcmIuc2V0VmlzaWJsZSh2aXNpYmxlKTtcbiAgICAgIGF3LmxhYmVsLnNldFZpc2libGUodmlzaWJsZSk7XG4gICAgfVxuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBWRUNUT1IgTUFQIFNUQUdFIEJVSUxERVJcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuXG4gIHByaXZhdGUgY2xlYXJTdGFnZU9iamVjdHMoKTogdm9pZCB7XG4gICAgdGhpcy5ncmlkR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5hcmNHZnguY2xlYXIoKTtcbiAgICB0aGlzLmZ4R2Z4LmNsZWFyKCk7XG5cbiAgICBmb3IgKGNvbnN0IGEgb2YgdGhpcy52ZWN0b3JBbmNob3JzKSBhLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgZm9yIChjb25zdCBkIG9mIHRoaXMudmVjdG9yRHJhZ2dhYmxlcykgZC5jb250YWluZXIuZGVzdHJveSgpO1xuICAgIGZvciAoY29uc3QgdCBvZiB0aGlzLmF4aXNUZXh0cykgdC5kZXN0cm95KCk7XG4gICAgZm9yIChjb25zdCB0b2sgb2YgdGhpcy5hdHRlbnRpb25Ub2tlbnMpIHRvay5jb250YWluZXIuZGVzdHJveSgpO1xuICAgIGZvciAoY29uc3QgbGluayBvZiB0aGlzLmF0dGVudGlvbkxpbmtzKSBsaW5rLndlaWdodEJhZGdlLmRlc3Ryb3koKTtcbiAgICBpZiAodGhpcy5zdGFnZUJhbm5lclRleHQpIHtcbiAgICAgIHRoaXMuc3RhZ2VCYW5uZXJUZXh0LmRlc3Ryb3koKTtcbiAgICAgIHRoaXMuc3RhZ2VCYW5uZXJUZXh0ID0gdW5kZWZpbmVkO1xuICAgIH1cblxuICAgIHRoaXMudmVjdG9yQW5jaG9ycyA9IFtdO1xuICAgIHRoaXMudmVjdG9yRHJhZ2dhYmxlcyA9IFtdO1xuICAgIHRoaXMuYXhpc1RleHRzID0gW107XG4gICAgdGhpcy5hdHRlbnRpb25Ub2tlbnMgPSBbXTtcbiAgICB0aGlzLmF0dGVudGlvbkxpbmtzID0gW107XG4gICAgdGhpcy5hY3RpdmVEcmFnTm9kZSA9IG51bGw7XG4gICAgdGhpcy5saW5rRHJhZ1NvdXJjZSA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZFRva2VuRm9yVGFwID0gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRWZWN0b3JTdGFnZShzdGFnZTogU3RhZ2VDb25maWcpOiB2b2lkIHtcbiAgICBjb25zdCBvcmJTY2FsZSA9IDAuMjUgKiB0aGlzLmJvdW5kcy5zY2FsZTtcbiAgICBjb25zdCBmb250U2l6ZSA9IGAke01hdGgubWF4KDEyLCBNYXRoLnJvdW5kKDE0ICogdGhpcy5ib3VuZHMuc2NhbGUpKX1weGA7XG5cbiAgICAvLyBBeGlzIGxhYmVsc1xuICAgIGNvbnN0IGF4aXNTdHlsZTogUGhhc2VyLlR5cGVzLkdhbWVPYmplY3RzLlRleHQuVGV4dFN0eWxlID0ge1xuICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgZm9udFNpemU6IGAke01hdGgubWF4KDExLCBNYXRoLnJvdW5kKDEzICogdGhpcy5ib3VuZHMuc2NhbGUpKX1weGAsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnIzllZWZmZicsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDE2LCA5LCA0MiwgMC44MCknLFxuICAgICAgcGFkZGluZzogeyB4OiA4LCB5OiAzIH0sXG4gICAgfTtcblxuICAgIGNvbnN0IGxhYmVscyA9IFtcbiAgICAgIHsgdGV4dDogYFx1MjVDNCAke3N0YWdlLnhBeGlzTmVnYXRpdmUgPz8gJ0xPVyd9YCwga2V5OiAneE5lZycgfSxcbiAgICAgIHsgdGV4dDogYCR7c3RhZ2UueEF4aXNQb3NpdGl2ZSA/PyAnSElHSCd9IFx1MjVCQWAsIGtleTogJ3hQb3MnIH0sXG4gICAgICB7IHRleHQ6IGBcdTI1QjIgJHtzdGFnZS55QXhpc1Bvc2l0aXZlID8/ICdISUdIJ31gLCBrZXk6ICd5UG9zJyB9LFxuICAgICAgeyB0ZXh0OiBgXHUyNUJDICR7c3RhZ2UueUF4aXNOZWdhdGl2ZSA/PyAnTE9XJ31gLCBrZXk6ICd5TmVnJyB9LFxuICAgIF07XG4gICAgZm9yIChjb25zdCBpdGVtIG9mIGxhYmVscykge1xuICAgICAgY29uc3QgdHh0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCBpdGVtLnRleHQsIGF4aXNTdHlsZSkuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoOCk7XG4gICAgICB0eHQuc2V0RGF0YSgnYXhpc0tleScsIGl0ZW0ua2V5KTtcbiAgICAgIHRoaXMuYXhpc1RleHRzLnB1c2godHh0KTtcbiAgICB9XG5cbiAgICAvLyBPcHRpb25hbCBlcXVhdGlvbiBiYW5uZXIgKExldmVsIDFCOiBLSU5HIC0gTUFOICsgV09NQU4gPSA/KVxuICAgIGlmIChzdGFnZS5lcXVhdGlvbkJhbm5lcikge1xuICAgICAgdGhpcy5zdGFnZUJhbm5lclRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCh0aGlzLmJvdW5kcy5jeCwgdGhpcy5ib3VuZHMuY3kgLSB0aGlzLmJvdW5kcy5oYWxmSCAtIDE4LCBzdGFnZS5lcXVhdGlvbkJhbm5lciwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogYCR7TWF0aC5tYXgoMTQsIE1hdGgucm91bmQoMTcgKiB0aGlzLmJvdW5kcy5zY2FsZSkpfXB4YCxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmZmQzNjknLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMjAsIDExLCA1MiwgMC45MCknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogMTQsIHk6IDUgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgIC5zZXREZXB0aCgxNik7XG4gICAgfVxuXG4gICAgLy8gQW5jaG9yIG5vZGVzXG4gICAgZm9yIChjb25zdCBhbmMgb2Ygc3RhZ2UuYW5jaG9ycyA/PyBbXSkge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ub3JtVG9Xb3JsZChhbmMubngsIGFuYy5ueSwgZmFsc2UpO1xuICAgICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKHBvcy54LCBwb3MueSkuc2V0RGVwdGgoMTApO1xuICAgICAgY29uc3Qgb3JiS2V5ID0gYW5jLm9yYlRpbnQgPT09ICdnb2xkJyA/ICdvcmJfZ29sZCcgOiBhbmMub3JiVGludCA9PT0gJ21hZ2VudGEnID8gJ29yYl9tYWdlbnRhJyA6ICdvcmJfY3lhbic7XG4gICAgICBjb25zdCBvcmIgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCBvcmJLZXkpLnNldFNjYWxlKG9yYlNjYWxlKTtcbiAgICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMzQgKiB0aGlzLmJvdW5kcy5zY2FsZSwgYW5jLndvcmQsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemUsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZlNjlhJyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDE4LCAxMCwgNDQsIDAuODgpJyxcbiAgICAgICAgICBwYWRkaW5nOiB7IHg6IDgsIHk6IDMgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgICAgY29udGFpbmVyLmFkZChbb3JiLCBsYWJlbF0pO1xuXG4gICAgICBsZXQgdGFnVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQgfCB1bmRlZmluZWQ7XG4gICAgICBpZiAoYW5jLnRhZyAmJiAhdGhpcy5ib3VuZHMuaXNDb21wYWN0KSB7XG4gICAgICAgIHRhZ1RleHQgPSB0aGlzLmFkZFxuICAgICAgICAgIC50ZXh0KDAsIDU0ICogdGhpcy5ib3VuZHMuc2NhbGUsIGFuYy50YWcsIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIlZhcmVsYSBSb3VuZFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgICBjb2xvcjogJyNiOGFlZTAnLFxuICAgICAgICAgIH0pXG4gICAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgICAgICBjb250YWluZXIuYWRkKHRhZ1RleHQpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnZlY3RvckFuY2hvcnMucHVzaCh7XG4gICAgICAgIGRlZjogYW5jLFxuICAgICAgICBjb250YWluZXIsXG4gICAgICAgIG9yYixcbiAgICAgICAgbGFiZWwsXG4gICAgICAgIHRhZ1RleHQsXG4gICAgICAgIHdvcmxkWDogcG9zLngsXG4gICAgICAgIHdvcmxkWTogcG9zLnksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBEcmFnZ2FibGUgbm9kZXNcbiAgICBmb3IgKGNvbnN0IGQgb2Ygc3RhZ2UuZHJhZ2dhYmxlcyA/PyBbXSkge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ub3JtVG9Xb3JsZChkLnN0YXJ0TngsIGQuc3RhcnROeSwgZmFsc2UpO1xuICAgICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKHBvcy54LCBwb3MueSkuc2V0RGVwdGgoMTQpO1xuICAgICAgY29uc3Qgb3JiID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ29yYl9jeWFuJykuc2V0U2NhbGUob3JiU2NhbGUgKiAxLjA2KTtcbiAgICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMzUgKiB0aGlzLmJvdW5kcy5zY2FsZSwgZC53b3JkLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSgyMiwgNDAsIDc0LCAwLjkyKScsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA5LCB5OiAzIH0sXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICAgIGNvbnRhaW5lci5hZGQoW29yYiwgbGFiZWxdKTtcblxuICAgICAgY29uc3QgaGl0UmFkaXVzID0gTWF0aC5tYXgoNDAsIDQ2ICogdGhpcy5ib3VuZHMuc2NhbGUpO1xuICAgICAgY29udGFpbmVyLnNldEludGVyYWN0aXZlKFxuICAgICAgICBuZXcgUGhhc2VyLkdlb20uQ2lyY2xlKDAsIDAsIGhpdFJhZGl1cyksXG4gICAgICAgIFBoYXNlci5HZW9tLkNpcmNsZS5Db250YWluc1xuICAgICAgKTtcbiAgICAgIGlmIChjb250YWluZXIuaW5wdXQpIHtcbiAgICAgICAgY29udGFpbmVyLmlucHV0LmN1cnNvciA9ICdncmFiJztcbiAgICAgIH1cblxuICAgICAgY29uc3QgdmlzdWFsOiBWZWN0b3JEcmFnZ2FibGVWaXN1YWwgPSB7XG4gICAgICAgIGRlZjogZCxcbiAgICAgICAgY29udGFpbmVyLFxuICAgICAgICBvcmIsXG4gICAgICAgIGxhYmVsLFxuICAgICAgICBueDogZC5zdGFydE54LFxuICAgICAgICBueTogZC5zdGFydE55LFxuICAgICAgICBsb2NrZWQ6IGZhbHNlLFxuICAgICAgICBkcmFnZ2luZzogZmFsc2UsXG4gICAgICB9O1xuXG4gICAgICBjb250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5wYXVzZWQgfHwgdGhpcy5zdGFnZVNvbHZlZCB8fCB2aXN1YWwubG9ja2VkKSByZXR1cm47XG4gICAgICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8/LnBsYXlEcmFnU3RhcnQoKTtcbiAgICAgICAgdGhpcy5hY3RpdmVEcmFnTm9kZSA9IHZpc3VhbDtcbiAgICAgICAgdmlzdWFsLmRyYWdnaW5nID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5sYXN0QWxlcnRPcHBvc2l0ZUlkID0gbnVsbDtcbiAgICAgICAgY29udGFpbmVyLnNldERlcHRoKDIwKTtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiBvcmIsXG4gICAgICAgICAgc2NhbGU6IG9yYlNjYWxlICogMS4yLFxuICAgICAgICAgIGR1cmF0aW9uOiAxMTAsXG4gICAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICAgIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMudmVjdG9yRHJhZ2dhYmxlcy5wdXNoKHZpc3VhbCk7XG4gICAgfVxuXG4gICAgdGhpcy5wb3NpdGlvbkF4aXNMYWJlbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9zaXRpb25BeGlzTGFiZWxzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgdHh0IG9mIHRoaXMuYXhpc1RleHRzKSB7XG4gICAgICBjb25zdCBrZXkgPSB0eHQuZ2V0RGF0YSgnYXhpc0tleScpIGFzIHN0cmluZztcbiAgICAgIGlmIChrZXkgPT09ICd4TmVnJykgdHh0LnNldFBvc2l0aW9uKHRoaXMuYm91bmRzLmN4IC0gdGhpcy5ib3VuZHMuaGFsZlcgKyAxMiwgdGhpcy5ib3VuZHMuY3kpO1xuICAgICAgZWxzZSBpZiAoa2V5ID09PSAneFBvcycpIHR4dC5zZXRQb3NpdGlvbih0aGlzLmJvdW5kcy5jeCArIHRoaXMuYm91bmRzLmhhbGZXIC0gMTIsIHRoaXMuYm91bmRzLmN5KTtcbiAgICAgIGVsc2UgaWYgKGtleSA9PT0gJ3lQb3MnKSB0eHQuc2V0UG9zaXRpb24odGhpcy5ib3VuZHMuY3gsIHRoaXMuYm91bmRzLmN5IC0gdGhpcy5ib3VuZHMuaGFsZkggKyAxMCk7XG4gICAgICBlbHNlIGlmIChrZXkgPT09ICd5TmVnJykgdHh0LnNldFBvc2l0aW9uKHRoaXMuYm91bmRzLmN4LCB0aGlzLmJvdW5kcy5jeSArIHRoaXMuYm91bmRzLmhhbGZIIC0gMTApO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdGFnZUJhbm5lclRleHQpIHtcbiAgICAgIHRoaXMuc3RhZ2VCYW5uZXJUZXh0LnNldFBvc2l0aW9uKHRoaXMuYm91bmRzLmN4LCB0aGlzLmJvdW5kcy5jeSAtIHRoaXMuYm91bmRzLmhhbGZIIC0gMjQpO1xuICAgIH1cbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gQVRURU5USU9OIFdFQiBTVEFHRSBCVUlMREVSXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cblxuICBwcml2YXRlIGJ1aWxkQXR0ZW50aW9uU3RhZ2Uoc3RhZ2U6IFN0YWdlQ29uZmlnKTogdm9pZCB7XG4gICAgY29uc3Qgb3JiU2NhbGUgPSAwLjI2ICogdGhpcy5ib3VuZHMuc2NhbGU7XG4gICAgY29uc3QgZm9udFNpemUgPSBgJHtNYXRoLm1heCgxMiwgTWF0aC5yb3VuZCgxNCAqIHRoaXMuYm91bmRzLnNjYWxlKSl9cHhgO1xuXG4gICAgLy8gU2VudGVuY2UgYmFubmVyIGF0IHRvcCBvZiBwbGF5ZmllbGRcbiAgICBpZiAoc3RhZ2Uuc2VudGVuY2VEaXNwbGF5KSB7XG4gICAgICB0aGlzLnN0YWdlQmFubmVyVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KHRoaXMuYm91bmRzLmN4LCB0aGlzLmJvdW5kcy5jeSAtIHRoaXMuYm91bmRzLmhhbGZIIC0gMTAsIHN0YWdlLnNlbnRlbmNlRGlzcGxheSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIlZhcmVsYSBSb3VuZFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogYCR7TWF0aC5tYXgoMTMsIE1hdGgucm91bmQoMTYgKiB0aGlzLmJvdW5kcy5zY2FsZSkpfXB4YCxcbiAgICAgICAgICBjb2xvcjogJyNmNGYxZmYnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMjQsIDE0LCA1OCwgMC45MiknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogMTQsIHk6IDcgfSxcbiAgICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IE1hdGgubWluKDc2MCwgdGhpcy5zY2FsZS53aWR0aCAtIDM2KSB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDE2KTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHRvayBvZiBzdGFnZS50b2tlbnMgPz8gW10pIHtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMubm9ybVRvV29ybGQodG9rLm54LCB0b2subnksIGZhbHNlKTtcbiAgICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcihwb3MueCwgcG9zLnkpLnNldERlcHRoKHRvay5yb2xlID09PSAndGFyZ2V0JyA/IDE1IDogMTIpO1xuICAgICAgY29uc3QgaXNUYXJnZXQgPSB0b2sucm9sZSA9PT0gJ3RhcmdldCc7XG4gICAgICBjb25zdCBvcmJLZXkgPSBpc1RhcmdldCA/ICdvcmJfbWFnZW50YScgOiAnb3JiX2N5YW4nO1xuICAgICAgY29uc3Qgb3JiID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgb3JiS2V5KS5zZXRTY2FsZShpc1RhcmdldCA/IG9yYlNjYWxlICogMS4yNCA6IG9yYlNjYWxlKTtcblxuICAgICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAoaXNUYXJnZXQgPyA0NCA6IDM2KSAqIHRoaXMuYm91bmRzLnNjYWxlLCB0b2sud29yZCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogaXNUYXJnZXQgPyBgJHtNYXRoLm1heCgxNCwgTWF0aC5yb3VuZCgxNiAqIHRoaXMuYm91bmRzLnNjYWxlKSl9cHhgIDogZm9udFNpemUsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6IGlzVGFyZ2V0ID8gJyNmZmJmZmMnIDogJyNlNmY5ZmYnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogaXNUYXJnZXQgPyAncmdiYSg2MiwgMTYsIDc4LCAwLjk0KScgOiAncmdiYSgxOCwgMTIsIDQ4LCAwLjkwKScsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiAxMCwgeTogNCB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW29yYiwgbGFiZWxdKTtcblxuICAgICAgbGV0IG1lYW5pbmdCYWRnZTogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQgfCB1bmRlZmluZWQ7XG4gICAgICBpZiAoaXNUYXJnZXQpIHtcbiAgICAgICAgbWVhbmluZ0JhZGdlID0gdGhpcy5hZGRcbiAgICAgICAgICAudGV4dCgwLCAtNDggKiB0aGlzLmJvdW5kcy5zY2FsZSwgc3RhZ2UudW5yZXNvbHZlZExhYmVsID8/IGAke3Rvay53b3JkfSAoPylgLCB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgICBmb250U2l6ZTogYCR7TWF0aC5tYXgoMTIsIE1hdGgucm91bmQoMTQgKiB0aGlzLmJvdW5kcy5zY2FsZSkpfXB4YCxcbiAgICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgICAgY29sb3I6ICcjZjQ3MmZmJyxcbiAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMjAsIDgsIDQ0LCAwLjk0KScsXG4gICAgICAgICAgICBwYWRkaW5nOiB7IHg6IDEwLCB5OiA0IH0sXG4gICAgICAgICAgfSlcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgICAgIGNvbnRhaW5lci5hZGQobWVhbmluZ0JhZGdlKTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgaGl0UmFkaXVzID0gTWF0aC5tYXgoNDIsIDQ4ICogdGhpcy5ib3VuZHMuc2NhbGUpO1xuICAgICAgY29udGFpbmVyLnNldEludGVyYWN0aXZlKFxuICAgICAgICBuZXcgUGhhc2VyLkdlb20uQ2lyY2xlKDAsIDAsIGhpdFJhZGl1cyksXG4gICAgICAgIFBoYXNlci5HZW9tLkNpcmNsZS5Db250YWluc1xuICAgICAgKTtcbiAgICAgIGlmIChjb250YWluZXIuaW5wdXQpIHtcbiAgICAgICAgY29udGFpbmVyLmlucHV0LmN1cnNvciA9ICdwb2ludGVyJztcbiAgICAgIH1cblxuICAgICAgY29uc3QgdmlzdWFsOiBBdHRlbnRpb25Ub2tlblZpc3VhbCA9IHtcbiAgICAgICAgZGVmOiB0b2ssXG4gICAgICAgIGNvbnRhaW5lcixcbiAgICAgICAgb3JiLFxuICAgICAgICBsYWJlbCxcbiAgICAgICAgbWVhbmluZ0JhZGdlLFxuICAgICAgICB3b3JsZFg6IHBvcy54LFxuICAgICAgICB3b3JsZFk6IHBvcy55LFxuICAgICAgfTtcblxuICAgICAgY29udGFpbmVyLm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgICBpZiAodGhpcy5wYXVzZWQgfHwgdGhpcy5tb2RhbEJsb2NraW5nSW5wdXQgfHwgdGhpcy5zdGFnZVNvbHZlZCkgcmV0dXJuO1xuICAgICAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnBvaW50ZXJXb3JsZC54ID0gcG9pbnRlci54O1xuICAgICAgICB0aGlzLnBvaW50ZXJXb3JsZC55ID0gcG9pbnRlci55O1xuXG4gICAgICAgIC8vIFRhcC10by1saW5rIGZhbGxiYWNrIGlmIHVzZXIgYWxyZWFkeSBzZWxlY3RlZCBhbm90aGVyIHRva2VuXG4gICAgICAgIGlmICh0aGlzLnNlbGVjdGVkVG9rZW5Gb3JUYXAgJiYgdGhpcy5zZWxlY3RlZFRva2VuRm9yVGFwICE9PSB2aXN1YWwpIHtcbiAgICAgICAgICB0aGlzLnRyeUNvbm5lY3RBdHRlbnRpb25Ub2tlbnModGhpcy5zZWxlY3RlZFRva2VuRm9yVGFwLCB2aXN1YWwpO1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRUb2tlbkZvclRhcCA9IG51bGw7XG4gICAgICAgICAgdGhpcy5saW5rRHJhZ1NvdXJjZSA9IG51bGw7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheURyYWdTdGFydCgpO1xuICAgICAgICB0aGlzLmxpbmtEcmFnU291cmNlID0gdmlzdWFsO1xuICAgICAgICB0aGlzLnNlbGVjdGVkVG9rZW5Gb3JUYXAgPSB2aXN1YWw7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5hdHRlbnRpb25Ub2tlbnMucHVzaCh2aXN1YWwpO1xuICAgIH1cbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gUE9JTlRFUiBJTlBVVCBIQU5ETElORyAoRFJBRyAmIERST1AgKyBBVFRFTlRJT04gQVJDIFdFQVZJTkcpXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cblxuICBwcml2YXRlIHNldHVwUG9pbnRlckxpc3RlbmVycygpOiB2b2lkIHtcbiAgICBjb25zdCBvbktleURvd24gPSAoZTogS2V5Ym9hcmRFdmVudCk6IHZvaWQgPT4ge1xuICAgICAgaWYgKHRoaXMucGF1c2VkIHx8IHRoaXMubW9kYWxCbG9ja2luZ0lucHV0IHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmIChbJ0Fycm93TGVmdCcsICdBcnJvd1JpZ2h0JywgJ0Fycm93VXAnLCAnQXJyb3dEb3duJywgJ3cnLCAnYScsICdzJywgJ2QnLCAnVycsICdBJywgJ1MnLCAnRCddLmluY2x1ZGVzKGUua2V5KSkge1xuICAgICAgICB0aGlzLmtleXNEb3duLmFkZChlLmtleS50b0xvd2VyQ2FzZSgpKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdUYWInICYmIHRoaXMuc3RhZ2UubW9kZSA9PT0gJ3ZlY3RvcicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBjb25zdCB1bmxvY2tlZCA9IHRoaXMudmVjdG9yRHJhZ2dhYmxlcy5maWx0ZXIoKGQpID0+ICFkLmxvY2tlZCk7XG4gICAgICAgIGlmICh1bmxvY2tlZC5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgdGhpcy5rZXlib2FyZFNlbGVjdGVkSWR4ID0gKHRoaXMua2V5Ym9hcmRTZWxlY3RlZElkeCArIDEpICUgdW5sb2NrZWQubGVuZ3RoO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfTtcbiAgICBjb25zdCBvbktleVVwID0gKGU6IEtleWJvYXJkRXZlbnQpOiB2b2lkID0+IHtcbiAgICAgIHRoaXMua2V5c0Rvd24uZGVsZXRlKGUua2V5LnRvTG93ZXJDYXNlKCkpO1xuICAgIH07XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbktleURvd24pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIG9uS2V5VXApO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbktleURvd24pO1xuICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleXVwJywgb25LZXlVcCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgdGhpcy5wb2ludGVyV29ybGQueCA9IHBvaW50ZXIueDtcbiAgICAgIHRoaXMucG9pbnRlcldvcmxkLnkgPSBwb2ludGVyLnk7XG5cbiAgICAgIGlmICh0aGlzLm1vZGFsQmxvY2tpbmdJbnB1dCkgcmV0dXJuO1xuXG4gICAgICBpZiAodGhpcy5hY3RpdmVEcmFnTm9kZSAmJiB0aGlzLnN0YWdlLm1vZGUgPT09ICd2ZWN0b3InKSB7XG4gICAgICAgIGNvbnN0IGNsYW1wZWRYID0gUGhhc2VyLk1hdGguQ2xhbXAocG9pbnRlci54LCB0aGlzLmJvdW5kcy5jeCAtIHRoaXMuYm91bmRzLmhhbGZXLCB0aGlzLmJvdW5kcy5jeCArIHRoaXMuYm91bmRzLmhhbGZXKTtcbiAgICAgICAgY29uc3QgY2xhbXBlZFkgPSBQaGFzZXIuTWF0aC5DbGFtcChwb2ludGVyLnksIHRoaXMuYm91bmRzLmN5IC0gdGhpcy5ib3VuZHMuaGFsZkgsIHRoaXMuYm91bmRzLmN5ICsgdGhpcy5ib3VuZHMuaGFsZkgpO1xuICAgICAgICBjb25zdCBub3JtID0gdGhpcy53b3JsZFRvTm9ybShjbGFtcGVkWCwgY2xhbXBlZFksIHRydWUpO1xuICAgICAgICB0aGlzLmFjdGl2ZURyYWdOb2RlLm54ID0gUGhhc2VyLk1hdGguQ2xhbXAobm9ybS5ueCwgLTAuOTQsIDAuOTQpO1xuICAgICAgICB0aGlzLmFjdGl2ZURyYWdOb2RlLm55ID0gUGhhc2VyLk1hdGguQ2xhbXAobm9ybS5ueSwgLTAuOTIsIDAuOTIpO1xuICAgICAgICB0aGlzLmV2YWx1YXRlRHJhZ2dlZFZlY3Rvck5vZGUodGhpcy5hY3RpdmVEcmFnTm9kZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXAnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIHRoaXMucG9pbnRlcldvcmxkLnggPSBwb2ludGVyLng7XG4gICAgICB0aGlzLnBvaW50ZXJXb3JsZC55ID0gcG9pbnRlci55O1xuXG4gICAgICAvLyBWZWN0b3IgTWFwIGRyb3BcbiAgICAgIGlmICh0aGlzLmFjdGl2ZURyYWdOb2RlICYmIHRoaXMuc3RhZ2UubW9kZSA9PT0gJ3ZlY3RvcicpIHtcbiAgICAgICAgY29uc3Qgbm9kZSA9IHRoaXMuYWN0aXZlRHJhZ05vZGU7XG4gICAgICAgIG5vZGUuZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5hY3RpdmVEcmFnTm9kZSA9IG51bGw7XG4gICAgICAgIG5vZGUuY29udGFpbmVyLnNldERlcHRoKDE0KTtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiBub2RlLm9yYixcbiAgICAgICAgICBzY2FsZTogMC4yNSAqIHRoaXMuYm91bmRzLnNjYWxlICogMS4wNixcbiAgICAgICAgICBkdXJhdGlvbjogMTIwLFxuICAgICAgICB9KTtcblxuICAgICAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbihub2RlLm54LCBub2RlLm55LCBub2RlLmRlZi50YXJnZXROeCwgbm9kZS5kZWYudGFyZ2V0TnkpO1xuICAgICAgICBpZiAoZGlzdCA8PSBub2RlLmRlZi50YXJnZXRSYWRpdXMpIHtcbiAgICAgICAgICBub2RlLm54ID0gbm9kZS5kZWYudGFyZ2V0Tng7XG4gICAgICAgICAgbm9kZS5ueSA9IG5vZGUuZGVmLnRhcmdldE55O1xuICAgICAgICAgIG5vZGUubG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgICBub2RlLm9yYi5zZXRUZXh0dXJlKCdvcmJfZ29sZCcpO1xuICAgICAgICAgIG5vZGUubGFiZWwuc2V0Q29sb3IoJyNmZmU2OWEnKTtcbiAgICAgICAgICB0aGlzLnNjb3JlICs9IDE1MDtcbiAgICAgICAgICB0aGlzLmFsZXJ0QWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5hdWRpbz8ucGxheUNoaW1lKDEuMCArIHRoaXMudmVjdG9yRHJhZ2dhYmxlcy5maWx0ZXIoKGQpID0+IGQubG9ja2VkKS5sZW5ndGggKiAwLjA4KTtcbiAgICAgICAgICBjb25zdCBwb3MgPSB0aGlzLm5vcm1Ub1dvcmxkKG5vZGUubngsIG5vZGUubnksIHRydWUpO1xuICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdChwb3MueCwgcG9zLnksIDB4NWVlYWZmKTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25Ub2FzdChgXHUyNzI2ICR7bm9kZS5kZWYuc3VjY2Vzc05vdGV9YCk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uTWV0ZXJVcGRhdGUoe1xuICAgICAgICAgICAgbGFiZWw6ICdESVNUQU5DRSBNRVRFUicsXG4gICAgICAgICAgICB2YWx1ZVRleHQ6ICdMT0NLRUQgXHUyNzEzJyxcbiAgICAgICAgICAgIHBlcmNlbnQ6IDEwMCxcbiAgICAgICAgICAgIHN0YXR1c1RleHQ6IG5vZGUuZGVmLnN1Y2Nlc3NOb3RlLFxuICAgICAgICAgICAgc3RhdGU6ICdhbGlnbmVkJyxcbiAgICAgICAgICB9KTtcbiAgICAgICAgICB0aGlzLmNoZWNrVmVjdG9yQ29tcGxldGlvbigpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuZXZhbHVhdGVEcmFnZ2VkVmVjdG9yTm9kZShub2RlKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIEF0dGVudGlvbiBXZWIgYXJjIHJlbGVhc2VcbiAgICAgIGlmICh0aGlzLmxpbmtEcmFnU291cmNlICYmIHRoaXMuc3RhZ2UubW9kZSA9PT0gJ2F0dGVudGlvbicpIHtcbiAgICAgICAgY29uc3Qgc3JjID0gdGhpcy5saW5rRHJhZ1NvdXJjZTtcbiAgICAgICAgY29uc3QgZHJvcFRhcmdldCA9IHRoaXMuZmluZEF0dGVudGlvblRva2VuQXQocG9pbnRlci54LCBwb2ludGVyLnksIHNyYyk7XG4gICAgICAgIGlmIChkcm9wVGFyZ2V0KSB7XG4gICAgICAgICAgdGhpcy50cnlDb25uZWN0QXR0ZW50aW9uVG9rZW5zKHNyYywgZHJvcFRhcmdldCk7XG4gICAgICAgICAgdGhpcy5zZWxlY3RlZFRva2VuRm9yVGFwID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmxpbmtEcmFnU291cmNlID0gbnVsbDtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZXZhbHVhdGVEcmFnZ2VkVmVjdG9yTm9kZShub2RlOiBWZWN0b3JEcmFnZ2FibGVWaXN1YWwpOiB2b2lkIHtcbiAgICBjb25zdCBkaXN0VGFyZ2V0ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbihub2RlLm54LCBub2RlLm55LCBub2RlLmRlZi50YXJnZXROeCwgbm9kZS5kZWYudGFyZ2V0TnkpO1xuICAgIGNvbnN0IG9wcEFuY2hvciA9IHRoaXMudmVjdG9yQW5jaG9ycy5maW5kKChhKSA9PiBhLmRlZi5pZCA9PT0gbm9kZS5kZWYub3Bwb3NpdGVJZCk7XG4gICAgY29uc3QgZGlzdE9wcG9zaXRlID0gb3BwQW5jaG9yXG4gICAgICA/IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4obm9kZS5ueCwgbm9kZS5ueSwgb3BwQW5jaG9yLmRlZi5ueCwgb3BwQW5jaG9yLmRlZi5ueSlcbiAgICAgIDogOTk7XG5cbiAgICBpZiAoZGlzdE9wcG9zaXRlIDwgMC40OCAmJiBkaXN0T3Bwb3NpdGUgPCBkaXN0VGFyZ2V0KSB7XG4gICAgICB0aGlzLmFsZXJ0QWN0aXZlID0gdHJ1ZTtcbiAgICAgIGlmICh0aGlzLmxhc3RBbGVydE9wcG9zaXRlSWQgIT09IG5vZGUuZGVmLm9wcG9zaXRlSWQpIHtcbiAgICAgICAgdGhpcy5sYXN0QWxlcnRPcHBvc2l0ZUlkID0gbm9kZS5kZWYub3Bwb3NpdGVJZDtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheUFsZXJ0UmVkKCk7XG4gICAgICB9XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25NZXRlclVwZGF0ZSh7XG4gICAgICAgIGxhYmVsOiAnRElTVEFOQ0UgTUVURVInLFxuICAgICAgICB2YWx1ZVRleHQ6ICdPUFBPU0lURSEnLFxuICAgICAgICBwZXJjZW50OiA5NSxcbiAgICAgICAgc3RhdHVzVGV4dDogbm9kZS5kZWYub3Bwb3NpdGVSZWFzb24sXG4gICAgICAgIHN0YXRlOiAnYWxlcnQnLFxuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmIChkaXN0VGFyZ2V0IDw9IG5vZGUuZGVmLnRhcmdldFJhZGl1cykge1xuICAgICAgdGhpcy5hbGVydEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5sYXN0QWxlcnRPcHBvc2l0ZUlkID0gbnVsbDtcbiAgICAgIGNvbnN0IHBjdCA9IE1hdGgucm91bmQoUGhhc2VyLk1hdGguQ2xhbXAoKDEgLSBkaXN0VGFyZ2V0IC8gMS40KSAqIDEwMCwgNzUsIDk5KSk7XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25NZXRlclVwZGF0ZSh7XG4gICAgICAgIGxhYmVsOiAnRElTVEFOQ0UgTUVURVInLFxuICAgICAgICB2YWx1ZVRleHQ6IGAke3BjdH0lIE1BVENIYCxcbiAgICAgICAgcGVyY2VudDogcGN0LFxuICAgICAgICBzdGF0dXNUZXh0OiBgUmVsZWFzZSB0byBsb2NrICR7bm9kZS5kZWYud29yZH0gbmVhciAke25vZGUuZGVmLnBhcnRuZXJXb3JkfSFgLFxuICAgICAgICBzdGF0ZTogJ2FsaWduZWQnLFxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYWxlcnRBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMubGFzdEFsZXJ0T3Bwb3NpdGVJZCA9IG51bGw7XG4gICAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKFBoYXNlci5NYXRoLkNsYW1wKCgxIC0gZGlzdFRhcmdldCAvIDEuNjUpICogMTAwLCAxMCwgNzQpKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vbk1ldGVyVXBkYXRlKHtcbiAgICAgICAgbGFiZWw6ICdESVNUQU5DRSBNRVRFUicsXG4gICAgICAgIHZhbHVlVGV4dDogYCR7cGN0fSUgQ0xPU0VgLFxuICAgICAgICBwZXJjZW50OiBwY3QsXG4gICAgICAgIHN0YXR1c1RleHQ6IGBNb3ZlICR7bm9kZS5kZWYud29yZH0gY2xvc2VyIHRvIGl0cyBzeW5vbnltIHBhcnRuZXIuYCxcbiAgICAgICAgc3RhdGU6ICduZXV0cmFsJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tWZWN0b3JDb21wbGV0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbXBsZXRlZCA9IHRoaXMudmVjdG9yRHJhZ2dhYmxlcy5maWx0ZXIoKGQpID0+IGQubG9ja2VkKS5sZW5ndGg7XG4gICAgY29uc3QgdG90YWwgPSB0aGlzLnZlY3RvckRyYWdnYWJsZXMubGVuZ3RoO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkh1ZFVwZGF0ZSh0aGlzLnNjb3JlLCBjb21wbGV0ZWQsIHRvdGFsKTtcblxuICAgIGlmIChjb21wbGV0ZWQgPj0gdG90YWwgJiYgIXRoaXMuc3RhZ2VTb2x2ZWQpIHtcbiAgICAgIHRoaXMuc3RhZ2VTb2x2ZWQgPSB0cnVlO1xuICAgICAgaWYgKHRoaXMuc3RhZ2VCYW5uZXJUZXh0ICYmIHRoaXMuc3RhZ2UuaWQgPT09ICdsdmwxX3ZlY3Rvcl9tYXRoJykge1xuICAgICAgICB0aGlzLnN0YWdlQmFubmVyVGV4dC5zZXRUZXh0KCdLSU5HICBcdTIyMTIgIE1BTiAgKyAgV09NQU4gID0gIFFVRUVOIFx1MjcyNicpO1xuICAgICAgfVxuICAgICAgdGhpcy5hdWRpbz8ucGxheUNob3JkKCk7XG4gICAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoOTUwLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgdGhpcy5hdWRpbz8ucGxheUxldmVsQ29tcGxldGUoKTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25TdGFnZUNvbXBsZXRlKHRoaXMuc3RhZ2UsIHRoaXMuc2NvcmUpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmRBdHRlbnRpb25Ub2tlbkF0KHg6IG51bWJlciwgeTogbnVtYmVyLCBleGNsdWRlOiBBdHRlbnRpb25Ub2tlblZpc3VhbCk6IEF0dGVudGlvblRva2VuVmlzdWFsIHwgbnVsbCB7XG4gICAgY29uc3Qgc25hcFJhZGl1cyA9IE1hdGgubWF4KDU0LCA2MCAqIHRoaXMuYm91bmRzLnNjYWxlKTtcbiAgICBsZXQgYmVzdDogQXR0ZW50aW9uVG9rZW5WaXN1YWwgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdERpc3QgPSBzbmFwUmFkaXVzO1xuICAgIGZvciAoY29uc3QgdG9rIG9mIHRoaXMuYXR0ZW50aW9uVG9rZW5zKSB7XG4gICAgICBpZiAodG9rID09PSBleGNsdWRlKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGQgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHgsIHksIHRvay53b3JsZFgsIHRvay53b3JsZFkpO1xuICAgICAgaWYgKGQgPCBiZXN0RGlzdCkge1xuICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgIGJlc3QgPSB0b2s7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0O1xuICB9XG5cbiAgcHJpdmF0ZSB0cnlDb25uZWN0QXR0ZW50aW9uVG9rZW5zKGE6IEF0dGVudGlvblRva2VuVmlzdWFsLCBiOiBBdHRlbnRpb25Ub2tlblZpc3VhbCk6IHZvaWQge1xuICAgIGNvbnN0IHRhcmdldElkID0gdGhpcy5zdGFnZS50YXJnZXRXb3JkSWQ7XG4gICAgaWYgKCF0YXJnZXRJZCkgcmV0dXJuO1xuXG4gICAgaWYgKGEuZGVmLmlkICE9PSB0YXJnZXRJZCAmJiBiLmRlZi5pZCAhPT0gdGFyZ2V0SWQpIHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlMaW5rV2hvb3NoKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25Ub2FzdChgQ29ubmVjdCBhcmNzIHRvIHRoZSBwdXJwbGUgdGFyZ2V0IHdvcmQgKCR7dGhpcy5zdGFnZS50b2tlbnM/LmZpbmQoKHQpID0+IHQuaWQgPT09IHRhcmdldElkKT8ud29yZH0pIWApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG90aGVyID0gYS5kZWYuaWQgPT09IHRhcmdldElkID8gYiA6IGE7XG4gICAgdGhpcy5jcmVhdGVPckJvb3N0QXR0ZW50aW9uTGluayh0YXJnZXRJZCwgb3RoZXIuZGVmLmlkLCBmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZU9yQm9vc3RBdHRlbnRpb25MaW5rKHRhcmdldElkOiBzdHJpbmcsIG90aGVySWQ6IHN0cmluZywgc2lsZW50Qm9vc3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBvdGhlclRvayA9IHRoaXMuYXR0ZW50aW9uVG9rZW5zLmZpbmQoKHQpID0+IHQuZGVmLmlkID09PSBvdGhlcklkKTtcbiAgICBjb25zdCB0YXJnZXRUb2sgPSB0aGlzLmF0dGVudGlvblRva2Vucy5maW5kKCh0KSA9PiB0LmRlZi5pZCA9PT0gdGFyZ2V0SWQpO1xuICAgIGlmICghb3RoZXJUb2sgfHwgIXRhcmdldFRvaykgcmV0dXJuO1xuXG4gICAgY29uc3QgZXhpc3RpbmcgPSB0aGlzLmF0dGVudGlvbkxpbmtzLmZpbmQoXG4gICAgICAobCkgPT4gKGwuZnJvbUlkID09PSB0YXJnZXRJZCAmJiBsLnRvSWQgPT09IG90aGVySWQpIHx8IChsLmZyb21JZCA9PT0gb3RoZXJJZCAmJiBsLnRvSWQgPT09IHRhcmdldElkKVxuICAgICk7XG5cbiAgICBpZiAob3RoZXJUb2suZGVmLnJvbGUgPT09ICd0cmFwJykge1xuICAgICAgdGhpcy5hbGVydEFjdGl2ZSA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5QWxlcnRSZWQoKTtcbiAgICAgIGlmICghZXhpc3RpbmcpIHtcbiAgICAgICAgY29uc3QgYmFkZ2UgPSB0aGlzLmFkZFxuICAgICAgICAgIC50ZXh0KDAsIDAsICcwLjEyJywge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgICAgY29sb3I6ICcjZmZiNGM1JyxcbiAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoODQsIDE0LCAzOCwgMC45MiknLFxuICAgICAgICAgICAgcGFkZGluZzogeyB4OiA2LCB5OiAyIH0sXG4gICAgICAgICAgfSlcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgICAuc2V0RGVwdGgoMTgpO1xuICAgICAgICB0aGlzLmF0dGVudGlvbkxpbmtzLnB1c2goe1xuICAgICAgICAgIGZyb21JZDogdGFyZ2V0SWQsXG4gICAgICAgICAgdG9JZDogb3RoZXJJZCxcbiAgICAgICAgICB3ZWlnaHQ6IG90aGVyVG9rLmRlZi5pbml0aWFsV2VpZ2h0ID8/IDAuMTQsXG4gICAgICAgICAga2luZDogJ3RyYXAnLFxuICAgICAgICAgIHB1bHNlUGhhc2U6IDAsXG4gICAgICAgICAgd2VpZ2h0QmFkZ2U6IGJhZGdlLFxuICAgICAgICAgIGV4cGlyZXNBdDogdGhpcy5lbGFwc2VkICsgMS44LFxuICAgICAgICB9KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGV4aXN0aW5nLmV4cGlyZXNBdCA9IHRoaXMuZWxhcHNlZCArIDEuODtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vbk1ldGVyVXBkYXRlKHtcbiAgICAgICAgbGFiZWw6ICdBVFRFTlRJT04gV0VJR0hUJyxcbiAgICAgICAgdmFsdWVUZXh0OiAnTE9XICgwLjE0KScsXG4gICAgICAgIHBlcmNlbnQ6IDE2LFxuICAgICAgICBzdGF0dXNUZXh0OiBvdGhlclRvay5kZWYubGlua0ZlZWRiYWNrLFxuICAgICAgICBzdGF0ZTogJ2FsZXJ0JyxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3Qob3RoZXJUb2suZGVmLmxpbmtGZWVkYmFjayk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKG90aGVyVG9rLmRlZi5yb2xlID09PSAnbmV1dHJhbCcpIHtcbiAgICAgIHRoaXMuYWxlcnRBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlMaW5rV2hvb3NoKCk7XG4gICAgICBpZiAoIWV4aXN0aW5nKSB7XG4gICAgICAgIGNvbnN0IGJhZGdlID0gdGhpcy5hZGRcbiAgICAgICAgICAudGV4dCgwLCAwLCAob3RoZXJUb2suZGVmLmluaXRpYWxXZWlnaHQgPz8gMC4zMCkudG9GaXhlZCgyKSwge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgICAgY29sb3I6ICcjYzljMGU4JyxcbiAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMzAsIDIwLCA2OCwgMC45MCknLFxuICAgICAgICAgICAgcGFkZGluZzogeyB4OiA2LCB5OiAyIH0sXG4gICAgICAgICAgfSlcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgICAuc2V0RGVwdGgoMTgpO1xuICAgICAgICB0aGlzLmF0dGVudGlvbkxpbmtzLnB1c2goe1xuICAgICAgICAgIGZyb21JZDogdGFyZ2V0SWQsXG4gICAgICAgICAgdG9JZDogb3RoZXJJZCxcbiAgICAgICAgICB3ZWlnaHQ6IG90aGVyVG9rLmRlZi5pbml0aWFsV2VpZ2h0ID8/IDAuMzAsXG4gICAgICAgICAga2luZDogJ25ldXRyYWwnLFxuICAgICAgICAgIHB1bHNlUGhhc2U6IDAsXG4gICAgICAgICAgd2VpZ2h0QmFkZ2U6IGJhZGdlLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vbk1ldGVyVXBkYXRlKHtcbiAgICAgICAgbGFiZWw6ICdBVFRFTlRJT04gV0VJR0hUJyxcbiAgICAgICAgdmFsdWVUZXh0OiBgJHsob3RoZXJUb2suZGVmLmluaXRpYWxXZWlnaHQgPz8gMC4zMCkudG9GaXhlZCgyKX0gV0VBS2AsXG4gICAgICAgIHBlcmNlbnQ6IDMyLFxuICAgICAgICBzdGF0dXNUZXh0OiBvdGhlclRvay5kZWYubGlua0ZlZWRiYWNrLFxuICAgICAgICBzdGF0ZTogJ25ldXRyYWwnLFxuICAgICAgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gVmFsaWQgc3Ryb25nIGNsdWUhXG4gICAgdGhpcy5hbGVydEFjdGl2ZSA9IGZhbHNlO1xuICAgIGlmIChleGlzdGluZykge1xuICAgICAgZXhpc3Rpbmcud2VpZ2h0ID0gTWF0aC5taW4oMC45OSwgTnVtYmVyKChleGlzdGluZy53ZWlnaHQgKyAwLjA2KS50b0ZpeGVkKDIpKSk7XG4gICAgICBleGlzdGluZy53ZWlnaHRCYWRnZS5zZXRUZXh0KGV4aXN0aW5nLndlaWdodC50b0ZpeGVkKDIpKTtcbiAgICAgIGlmICghc2lsZW50Qm9vc3QpIHtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheUNoaW1lKDEuMTgpO1xuICAgICAgICB0aGlzLnNwYXduQnVyc3Qob3RoZXJUb2sud29ybGRYLCBvdGhlclRvay53b3JsZFksIDB4ZmZkMzY5KTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoYEJvb3N0ZWQgQXR0ZW50aW9uIFdlaWdodCBvbiAke290aGVyVG9rLmRlZi53b3JkfSBcdTIxOTIgJHtleGlzdGluZy53ZWlnaHQudG9GaXhlZCgyKX0hYCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHcgPSBvdGhlclRvay5kZWYuaW5pdGlhbFdlaWdodCA/PyAwLjg2O1xuICAgICAgY29uc3QgYmFkZ2UgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCB3LnRvRml4ZWQoMiksIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyMxNjBjMmUnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNmZmQzNjknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNywgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDE4KTtcblxuICAgICAgdGhpcy5hdHRlbnRpb25MaW5rcy5wdXNoKHtcbiAgICAgICAgZnJvbUlkOiB0YXJnZXRJZCxcbiAgICAgICAgdG9JZDogb3RoZXJJZCxcbiAgICAgICAgd2VpZ2h0OiB3LFxuICAgICAgICBraW5kOiAnY2x1ZScsXG4gICAgICAgIHB1bHNlUGhhc2U6IDAsXG4gICAgICAgIHdlaWdodEJhZGdlOiBiYWRnZSxcbiAgICAgIH0pO1xuXG4gICAgICBvdGhlclRvay5vcmIuc2V0VGV4dHVyZSgnb3JiX2dvbGQnKTtcbiAgICAgIG90aGVyVG9rLmxhYmVsLnNldENvbG9yKCcjZmZlNjlhJyk7XG4gICAgICB0aGlzLnNjb3JlICs9IDE3NTtcbiAgICAgIGlmICghc2lsZW50Qm9vc3QpIHtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheUNoaW1lKDEuMCArIHRoaXMuYXR0ZW50aW9uTGlua3MuZmlsdGVyKChsKSA9PiBsLmtpbmQgPT09ICdjbHVlJykubGVuZ3RoICogMC4xKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3Bhd25CdXJzdChvdGhlclRvay53b3JsZFgsIG90aGVyVG9rLndvcmxkWSwgMHg1ZWVhZmYpO1xuICAgICAgdGhpcy5zcGF3bkJ1cnN0KHRhcmdldFRvay53b3JsZFgsIHRhcmdldFRvay53b3JsZFksIDB4ZmZkMzY5KTtcbiAgICB9XG5cbiAgICBjb25zdCBjbHVlTGlua3MgPSB0aGlzLmF0dGVudGlvbkxpbmtzLmZpbHRlcigobCkgPT4gbC5raW5kID09PSAnY2x1ZScpO1xuICAgIGNvbnN0IGF2Z1dlaWdodCA9XG4gICAgICBjbHVlTGlua3MucmVkdWNlKChhY2MsIGwpID0+IGFjYyArIGwud2VpZ2h0LCAwKSAvIE1hdGgubWF4KDEsIGNsdWVMaW5rcy5sZW5ndGgpO1xuICAgIGNvbnN0IHJlcXVpcmVkID0gdGhpcy5zdGFnZS5taW5SZXF1aXJlZExpbmtzID8/IDI7XG5cbiAgICB0aGlzLmNhbGxiYWNrcz8ub25IdWRVcGRhdGUodGhpcy5zY29yZSwgTWF0aC5taW4oY2x1ZUxpbmtzLmxlbmd0aCwgcmVxdWlyZWQpLCByZXF1aXJlZCk7XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uTWV0ZXJVcGRhdGUoe1xuICAgICAgbGFiZWw6ICdBVFRFTlRJT04gV0VJR0hUJyxcbiAgICAgIHZhbHVlVGV4dDogYCR7YXZnV2VpZ2h0LnRvRml4ZWQoMil9IEhJR0hgLFxuICAgICAgcGVyY2VudDogTWF0aC5yb3VuZChhdmdXZWlnaHQgKiAxMDApLFxuICAgICAgc3RhdHVzVGV4dDogb3RoZXJUb2suZGVmLmxpbmtGZWVkYmFjayxcbiAgICAgIHN0YXRlOiAnYWxpZ25lZCcsXG4gICAgfSk7XG5cbiAgICBpZiAoY2x1ZUxpbmtzLmxlbmd0aCA+PSByZXF1aXJlZCAmJiAhdGhpcy5zdGFnZVNvbHZlZCkge1xuICAgICAgdGhpcy5zdGFnZVNvbHZlZCA9IHRydWU7XG4gICAgICB0YXJnZXRUb2sub3JiLnNldFRleHR1cmUoJ29yYl9nb2xkJyk7XG4gICAgICB0YXJnZXRUb2subGFiZWwuc2V0Q29sb3IoJyNmZmU2OWEnKTtcbiAgICAgIGlmICh0YXJnZXRUb2subWVhbmluZ0JhZGdlKSB7XG4gICAgICAgIHRhcmdldFRvay5tZWFuaW5nQmFkZ2Uuc2V0VGV4dChgXHUyNzI2ICR7dGhpcy5zdGFnZS5yZXNvbHZlZExhYmVsID8/ICdSRVNPTFZFRCd9YCk7XG4gICAgICAgIHRhcmdldFRvay5tZWFuaW5nQmFkZ2Uuc2V0Q29sb3IoJyMxNjBjMmUnKTtcbiAgICAgICAgdGFyZ2V0VG9rLm1lYW5pbmdCYWRnZS5zZXRCYWNrZ3JvdW5kQ29sb3IoJyNmZmQzNjknKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3Bhd25CdXJzdCh0YXJnZXRUb2sud29ybGRYLCB0YXJnZXRUb2sud29ybGRZLCAweGZmZDM2OSk7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5Q2hvcmQoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblRvYXN0KGBcdTI3MjYgQ29udGV4dCBEZWNvZGVkOiAke3RoaXMuc3RhZ2UucmVzb2x2ZWRMYWJlbH1gKTtcblxuICAgICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDExMDAsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5TGV2ZWxDb21wbGV0ZSgpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblN0YWdlQ29tcGxldGUodGhpcy5zdGFnZSwgdGhpcy5zY29yZSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CdXJzdCh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucmluZ3MucHVzaCh7IHgsIHksIHI6IDE0LCBtYXhSOiA4NiAqIHRoaXMuYm91bmRzLnNjYWxlLCBjb2xvciwgYWxwaGE6IDAuOTUgfSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKGkgLyAxNCkgKiBNYXRoLlBJICogMiArIE1hdGgucmFuZG9tKCkgKiAwLjI1O1xuICAgICAgY29uc3Qgc3BlZWQgPSA1NSArIE1hdGgucmFuZG9tKCkgKiA5NTtcbiAgICAgIHRoaXMuc3RhcnMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYSkgKiBzcGVlZCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC41NSArIE1hdGgucmFuZG9tKCkgKiAwLjMsXG4gICAgICAgIGNvbG9yOiBpICUgMiA9PT0gMCA/IGNvbG9yIDogMHhmZmZmZmYsXG4gICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAyLjUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlcG9zaXRpb25BY3RpdmVTdGFnZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnN0YWdlLm1vZGUgPT09ICd2ZWN0b3InKSB7XG4gICAgICB0aGlzLnBvc2l0aW9uQXhpc0xhYmVscygpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGFnZUJhbm5lclRleHQpIHtcbiAgICAgIHRoaXMuc3RhZ2VCYW5uZXJUZXh0LnNldFBvc2l0aW9uKHRoaXMuYm91bmRzLmN4LCB0aGlzLmJvdW5kcy5jeSAtIHRoaXMuYm91bmRzLmhhbGZIIC0gMTApO1xuICAgICAgdGhpcy5zdGFnZUJhbm5lclRleHQuc2V0V29yZFdyYXBXaWR0aChNYXRoLm1pbig3NjAsIHRoaXMuc2NhbGUud2lkdGggLSAzNikpO1xuICAgIH1cbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gTUFJTiA2MCBGUFMgVVBEQVRFIExPT1BcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcbiAgICB9XG5cbiAgICB0aGlzLmdyaWRHZnguY2xlYXIoKTtcbiAgICB0aGlzLmFyY0dmeC5jbGVhcigpO1xuICAgIHRoaXMuZnhHZnguY2xlYXIoKTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy51cGRhdGVUaXRsZUFtYmllbnQoZHQpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKHRoaXMuc3RhZ2UubW9kZSA9PT0gJ3ZlY3RvcicpIHtcbiAgICAgICAgdGhpcy5hcHBseUtleWJvYXJkVmVjdG9yTW92ZShkdCk7XG4gICAgICAgIHRoaXMudXBkYXRlVmVjdG9yTWFwKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnVwZGF0ZUF0dGVudGlvbldlYihkdCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVQYXJ0aWNsZXMoZHQpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUaXRsZUFtYmllbnQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcblxuICAgIGZvciAoY29uc3QgYXcgb2YgdGhpcy5hbWJpZW50V29yZHMpIHtcbiAgICAgIGF3LnggKz0gYXcudnggKiBkdDtcbiAgICAgIGF3LnkgKz0gYXcudnkgKiBkdDtcbiAgICAgIGlmIChhdy54IDwgNjAgfHwgYXcueCA+IHcgLSA2MCkgYXcudnggKj0gLTE7XG4gICAgICBpZiAoYXcueSA8IDYwIHx8IGF3LnkgPiBoIC0gNjApIGF3LnZ5ICo9IC0xO1xuICAgICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMS40ICsgYXcucGhhc2UpICogNDtcbiAgICAgIGF3Lm9yYi5zZXRQb3NpdGlvbihhdy54LCBhdy55ICsgYm9iKTtcbiAgICAgIGF3LmxhYmVsLnNldFBvc2l0aW9uKGF3LngsIGF3LnkgKyBib2IgKyAzNik7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBzb2Z0IGdsb3dpbmcgY29uc3RlbGxhdGlvbiBhcmNzIGJldHdlZW4gbmVhcmJ5IGFtYmllbnQgd29yZHNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuYW1iaWVudFdvcmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBmb3IgKGxldCBqID0gaSArIDE7IGogPCB0aGlzLmFtYmllbnRXb3Jkcy5sZW5ndGg7IGorKykge1xuICAgICAgICBjb25zdCBhID0gdGhpcy5hbWJpZW50V29yZHNbaV07XG4gICAgICAgIGNvbnN0IGIgPSB0aGlzLmFtYmllbnRXb3Jkc1tqXTtcbiAgICAgICAgY29uc3QgZCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4oYS54LCBhLnksIGIueCwgYi55KTtcbiAgICAgICAgaWYgKGQgPCBNYXRoLm1pbih3LCBoKSAqIDAuNDUpIHtcbiAgICAgICAgICBjb25zdCBhbHBoYSA9ICgxIC0gZCAvIChNYXRoLm1pbih3LCBoKSAqIDAuNDUpKSAqIDAuMzU7XG4gICAgICAgICAgY29uc3QgY29sb3IgPSAoaSArIGopICUgMyA9PT0gMCA/IDB4NWVlYWZmIDogKGkgKyBqKSAlIDMgPT09IDEgPyAweGZmZDM2OSA6IDB4ZjQ3MmZmO1xuICAgICAgICAgIHRoaXMuYXJjR2Z4LmxpbmVTdHlsZSgyLCBjb2xvciwgYWxwaGEpO1xuICAgICAgICAgIHRoaXMuYXJjR2Z4LmxpbmVCZXR3ZWVuKGEub3JiLngsIGEub3JiLnksIGIub3JiLngsIGIub3JiLnkpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUtleWJvYXJkVmVjdG9yTW92ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubW9kYWxCbG9ja2luZ0lucHV0IHx8IHRoaXMuc3RhZ2VTb2x2ZWQgfHwgdGhpcy5rZXlzRG93bi5zaXplID09PSAwKSByZXR1cm47XG4gICAgY29uc3QgdW5sb2NrZWQgPSB0aGlzLnZlY3RvckRyYWdnYWJsZXMuZmlsdGVyKChkKSA9PiAhZC5sb2NrZWQpO1xuICAgIGlmICh1bmxvY2tlZC5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBjb25zdCBub2RlID0gdW5sb2NrZWRbdGhpcy5rZXlib2FyZFNlbGVjdGVkSWR4ICUgdW5sb2NrZWQubGVuZ3RoXTtcbiAgICBsZXQgZHggPSAwO1xuICAgIGxldCBkeSA9IDA7XG4gICAgaWYgKHRoaXMua2V5c0Rvd24uaGFzKCdhcnJvd2xlZnQnKSB8fCB0aGlzLmtleXNEb3duLmhhcygnYScpKSBkeCAtPSAxO1xuICAgIGlmICh0aGlzLmtleXNEb3duLmhhcygnYXJyb3dyaWdodCcpIHx8IHRoaXMua2V5c0Rvd24uaGFzKCdkJykpIGR4ICs9IDE7XG4gICAgaWYgKHRoaXMua2V5c0Rvd24uaGFzKCdhcnJvd3VwJykgfHwgdGhpcy5rZXlzRG93bi5oYXMoJ3cnKSkgZHkgKz0gMTtcbiAgICBpZiAodGhpcy5rZXlzRG93bi5oYXMoJ2Fycm93ZG93bicpIHx8IHRoaXMua2V5c0Rvd24uaGFzKCdzJykpIGR5IC09IDE7XG4gICAgaWYgKGR4ID09PSAwICYmIGR5ID09PSAwKSByZXR1cm47XG5cbiAgICBjb25zdCBzcGVlZCA9IDAuNzI7XG4gICAgbm9kZS5ueCA9IFBoYXNlci5NYXRoLkNsYW1wKG5vZGUubnggKyBkeCAqIHNwZWVkICogZHQsIC0wLjkyLCAwLjkyKTtcbiAgICBub2RlLm55ID0gUGhhc2VyLk1hdGguQ2xhbXAobm9kZS5ueSArIGR5ICogc3BlZWQgKiBkdCwgLTAuOTAsIDAuOTApO1xuICAgIGNvbnN0IHBvcyA9IHRoaXMubm9ybVRvV29ybGQobm9kZS5ueCwgbm9kZS5ueSwgdHJ1ZSk7XG4gICAgdGhpcy5wb2ludGVyV29ybGQueCA9IHBvcy54O1xuICAgIHRoaXMucG9pbnRlcldvcmxkLnkgPSBwb3MueTtcbiAgICB0aGlzLmV2YWx1YXRlRHJhZ2dlZFZlY3Rvck5vZGUobm9kZSk7XG5cbiAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbihub2RlLm54LCBub2RlLm55LCBub2RlLmRlZi50YXJnZXROeCwgbm9kZS5kZWYudGFyZ2V0TnkpO1xuICAgIGlmIChkaXN0IDw9IG5vZGUuZGVmLnRhcmdldFJhZGl1cyAqIDAuOCkge1xuICAgICAgbm9kZS5ueCA9IG5vZGUuZGVmLnRhcmdldE54O1xuICAgICAgbm9kZS5ueSA9IG5vZGUuZGVmLnRhcmdldE55O1xuICAgICAgbm9kZS5sb2NrZWQgPSB0cnVlO1xuICAgICAgbm9kZS5vcmIuc2V0VGV4dHVyZSgnb3JiX2dvbGQnKTtcbiAgICAgIG5vZGUubGFiZWwuc2V0Q29sb3IoJyNmZmU2OWEnKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTUwO1xuICAgICAgdGhpcy5hdWRpbz8ucGxheUNoaW1lKDEuMDUpO1xuICAgICAgdGhpcy5zcGF3bkJ1cnN0KHBvcy54LCBwb3MueSwgMHg1ZWVhZmYpO1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoYFx1MjcyNiAke25vZGUuZGVmLnN1Y2Nlc3NOb3RlfWApO1xuICAgICAgdGhpcy5jaGVja1ZlY3RvckNvbXBsZXRpb24oKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVZlY3Rvck1hcCgpOiB2b2lkIHtcbiAgICAvLyBHZW50bGUgc2hpZnRpbmcgY29vcmRpbmF0ZSBncmlkXG4gICAgY29uc3QgYW1wID0gdGhpcy5zdGFnZS5kcmlmdEFtcGxpdHVkZSA/PyAwLjA1O1xuICAgIGNvbnN0IHNwZCA9IHRoaXMuc3RhZ2UuZHJpZnRTcGVlZCA/PyAwLjU7XG4gICAgdGhpcy5kcmlmdFggPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiBzcGQpICogYW1wO1xuICAgIHRoaXMuZHJpZnRZID0gTWF0aC5jb3ModGhpcy5lbGFwc2VkICogc3BkICogMC43OCkgKiBhbXAgKiAwLjg1O1xuXG4gICAgY29uc3QgeyBjeCwgY3ksIGhhbGZXLCBoYWxmSCB9ID0gdGhpcy5ib3VuZHM7XG4gICAgY29uc3QgbGVmdCA9IGN4IC0gaGFsZlc7XG4gICAgY29uc3QgcmlnaHQgPSBjeCArIGhhbGZXO1xuICAgIGNvbnN0IHRvcCA9IGN5IC0gaGFsZkg7XG4gICAgY29uc3QgYm90dG9tID0gY3kgKyBoYWxmSDtcblxuICAgIC8vIFN1YnRsZSBnbG93aW5nIGJhY2tkcm9wIGZyYW1lXG4gICAgdGhpcy5ncmlkR2Z4LmZpbGxTdHlsZSgweDEzMGIyZSwgMC40NSk7XG4gICAgdGhpcy5ncmlkR2Z4LmZpbGxSb3VuZGVkUmVjdChsZWZ0LCB0b3AsIGhhbGZXICogMiwgaGFsZkggKiAyLCAxOCk7XG4gICAgdGhpcy5ncmlkR2Z4LmxpbmVTdHlsZSgxLjUsIDB4NWVlYWZmLCAwLjI4KTtcbiAgICB0aGlzLmdyaWRHZnguc3Ryb2tlUm91bmRlZFJlY3QobGVmdCwgdG9wLCBoYWxmVyAqIDIsIGhhbGZIICogMiwgMTgpO1xuXG4gICAgLy8gU2hpZnRpbmcgZ3JpZCBsaW5lc1xuICAgIGNvbnN0IHN0ZXBzID0gNjtcbiAgICBmb3IgKGxldCBpID0gLXN0ZXBzOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IG54ID0gaSAvIHN0ZXBzICsgdGhpcy5kcmlmdFg7XG4gICAgICBpZiAobnggPiAtMC45OCAmJiBueCA8IDAuOTgpIHtcbiAgICAgICAgY29uc3QgZ3ggPSBjeCArIG54ICogaGFsZlc7XG4gICAgICAgIGNvbnN0IGlzTWFpbiA9IGkgPT09IDA7XG4gICAgICAgIHRoaXMuZ3JpZEdmeC5saW5lU3R5bGUoaXNNYWluID8gMiA6IDEsIGlzTWFpbiA/IDB4NWVlYWZmIDogMHg4NjY4ZmYsIGlzTWFpbiA/IDAuNDIgOiAwLjE2KTtcbiAgICAgICAgdGhpcy5ncmlkR2Z4LmxpbmVCZXR3ZWVuKGd4LCB0b3AgKyA2LCBneCwgYm90dG9tIC0gNik7XG4gICAgICB9XG4gICAgICBjb25zdCBueSA9IGkgLyBzdGVwcyArIHRoaXMuZHJpZnRZO1xuICAgICAgaWYgKG55ID4gLTAuOTggJiYgbnkgPCAwLjk4KSB7XG4gICAgICAgIGNvbnN0IGd5ID0gY3kgLSBueSAqIGhhbGZIO1xuICAgICAgICBjb25zdCBpc01haW4gPSBpID09PSAwO1xuICAgICAgICB0aGlzLmdyaWRHZngubGluZVN0eWxlKGlzTWFpbiA/IDIgOiAxLCBpc01haW4gPyAweDVlZWFmZiA6IDB4ODY2OGZmLCBpc01haW4gPyAwLjQyIDogMC4xNik7XG4gICAgICAgIHRoaXMuZ3JpZEdmeC5saW5lQmV0d2VlbihsZWZ0ICsgNiwgZ3ksIHJpZ2h0IC0gNiwgZ3kpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBhbmNob3Igd29ybGQgcG9zaXRpb25zIHdpdGggZ3JpZCBkcmlmdFxuICAgIGZvciAoY29uc3QgYSBvZiB0aGlzLnZlY3RvckFuY2hvcnMpIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLm5vcm1Ub1dvcmxkKGEuZGVmLm54LCBhLmRlZi5ueSwgdHJ1ZSk7XG4gICAgICBhLndvcmxkWCA9IHAueDtcbiAgICAgIGEud29ybGRZID0gcC55O1xuICAgICAgYS5jb250YWluZXIuc2V0UG9zaXRpb24ocC54LCBwLnkpO1xuICAgIH1cblxuICAgIC8vIERyYXcgVmVjdG9yIE1hdGggYXJyb3dzIGlmIHByZXNlbnQgKFN0YWdlIDFCKVxuICAgIGZvciAoY29uc3QgYXJyb3cgb2YgdGhpcy5zdGFnZS52ZWN0b3JBcnJvd3MgPz8gW10pIHtcbiAgICAgIGNvbnN0IGZyb21BbmMgPSB0aGlzLnZlY3RvckFuY2hvcnMuZmluZCgoYSkgPT4gYS5kZWYuaWQgPT09IGFycm93LmZyb21BbmNob3JJZCk7XG4gICAgICBpZiAoIWZyb21BbmMpIGNvbnRpbnVlO1xuICAgICAgbGV0IHRvUG9zOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcbiAgICAgIGlmIChhcnJvdy50b0FuY2hvcklkKSB7XG4gICAgICAgIGNvbnN0IHRvQW5jID0gdGhpcy52ZWN0b3JBbmNob3JzLmZpbmQoKGEpID0+IGEuZGVmLmlkID09PSBhcnJvdy50b0FuY2hvcklkKTtcbiAgICAgICAgaWYgKHRvQW5jKSB0b1BvcyA9IHsgeDogdG9BbmMud29ybGRYLCB5OiB0b0FuYy53b3JsZFkgfTtcbiAgICAgIH0gZWxzZSBpZiAoYXJyb3cudG9UYXJnZXROb2RlSWQpIHtcbiAgICAgICAgY29uc3QgZHJhZyA9IHRoaXMudmVjdG9yRHJhZ2dhYmxlcy5maW5kKChkKSA9PiBkLmRlZi5pZCA9PT0gYXJyb3cudG9UYXJnZXROb2RlSWQpO1xuICAgICAgICBpZiAoZHJhZykgdG9Qb3MgPSB0aGlzLm5vcm1Ub1dvcmxkKGRyYWcuZGVmLnRhcmdldE54LCBkcmFnLmRlZi50YXJnZXROeSwgdHJ1ZSk7XG4gICAgICB9XG4gICAgICBpZiAoIXRvUG9zKSBjb250aW51ZTtcbiAgICAgIHRoaXMuZHJhd0dsb3dBcnJvdyhmcm9tQW5jLndvcmxkWCwgZnJvbUFuYy53b3JsZFksIHRvUG9zLngsIHRvUG9zLnksIGFycm93LmNvbG9yLCAwLjU1KTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IHRhcmdldCBoYWxvIHpvbmVzICYgZHJhZ2dhYmxlIG5vZGVzXG4gICAgZm9yIChjb25zdCBkIG9mIHRoaXMudmVjdG9yRHJhZ2dhYmxlcykge1xuICAgICAgY29uc3QgdGFyZ2V0UG9zID0gdGhpcy5ub3JtVG9Xb3JsZChkLmRlZi50YXJnZXROeCwgZC5kZWYudGFyZ2V0TnksIHRydWUpO1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ub3JtVG9Xb3JsZChkLm54LCBkLm55LCB0cnVlKTtcbiAgICAgIGQuY29udGFpbmVyLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSk7XG5cbiAgICAgIGlmICghZC5sb2NrZWQpIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjIpO1xuICAgICAgICBjb25zdCBoYWxvUmFkaXVzID0gKGQuZHJhZ2dpbmcgPyAzNCA6IDI2KSAqIHRoaXMuYm91bmRzLnNjYWxlO1xuICAgICAgICB0aGlzLmFyY0dmeC5saW5lU3R5bGUoMiwgZC5kcmFnZ2luZyA/IDB4NWNmMmE4IDogMHhmZmQzNjksIGQuZHJhZ2dpbmcgPyAwLjY1IDogMC4yNSArIHB1bHNlICogMC4xNSk7XG4gICAgICAgIHRoaXMuYXJjR2Z4LnN0cm9rZUNpcmNsZSh0YXJnZXRQb3MueCwgdGFyZ2V0UG9zLnksIGhhbG9SYWRpdXMpO1xuXG4gICAgICAgIC8vIElmIGFjdGl2ZWx5IGRyYWdnaW5nLCBjaGVjayBkaXN0YW5jZSB0byBwYXJ0bmVyICYgb3Bwb3NpdGUgZm9yIGxpdmUgdmlzdWFsIGJlYW0hXG4gICAgICAgIGlmIChkLmRyYWdnaW5nKSB7XG4gICAgICAgICAgY29uc3Qgb3BwID0gdGhpcy52ZWN0b3JBbmNob3JzLmZpbmQoKGEpID0+IGEuZGVmLmlkID09PSBkLmRlZi5vcHBvc2l0ZUlkKTtcbiAgICAgICAgICBjb25zdCBkaXN0VGFyZ2V0ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihkLm54LCBkLm55LCBkLmRlZi50YXJnZXROeCwgZC5kZWYudGFyZ2V0TnkpO1xuICAgICAgICAgIGNvbnN0IGRpc3RPcHAgPSBvcHAgPyBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKGQubngsIGQubnksIG9wcC5kZWYubngsIG9wcC5kZWYubnkpIDogOTk7XG5cbiAgICAgICAgICBpZiAob3BwICYmIGRpc3RPcHAgPCAwLjQ4ICYmIGRpc3RPcHAgPCBkaXN0VGFyZ2V0KSB7XG4gICAgICAgICAgICAvLyBSZWQgc2VtYW50aWMgb3Bwb3NpdGUgd2FybmluZyByaW5nICsgcmVwdWxzaW9uIGxpbmUhXG4gICAgICAgICAgICBjb25zdCByZWRQdWxzZSA9IDAuNiArIDAuNCAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEwKTtcbiAgICAgICAgICAgIHRoaXMuYXJjR2Z4LmxpbmVTdHlsZSg0LCAweGZmNDc2ZiwgcmVkUHVsc2UpO1xuICAgICAgICAgICAgdGhpcy5hcmNHZnguc3Ryb2tlQ2lyY2xlKG9wcC53b3JsZFgsIG9wcC53b3JsZFksIDQ0ICogdGhpcy5ib3VuZHMuc2NhbGUpO1xuICAgICAgICAgICAgdGhpcy5hcmNHZngubGluZVN0eWxlKDMsIDB4ZmY0NzZmLCAwLjg1KTtcbiAgICAgICAgICAgIHRoaXMuYXJjR2Z4LmxpbmVCZXR3ZWVuKHBvcy54LCBwb3MueSwgb3BwLndvcmxkWCwgb3BwLndvcmxkWSk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGNvbnN0IHBhcnRuZXIgPSB0aGlzLnZlY3RvckFuY2hvcnMuZmluZCgoYSkgPT4gYS5kZWYuaWQgPT09IGQuZGVmLnBhcnRuZXJJZCk7XG4gICAgICAgICAgICBpZiAocGFydG5lcikge1xuICAgICAgICAgICAgICBjb25zdCBjb2xvciA9IGRpc3RUYXJnZXQgPD0gZC5kZWYudGFyZ2V0UmFkaXVzID8gMHg1Y2YyYTggOiAweDVlZWFmZjtcbiAgICAgICAgICAgICAgdGhpcy5hcmNHZngubGluZVN0eWxlKDIuNSwgY29sb3IsIDAuNTUpO1xuICAgICAgICAgICAgICB0aGlzLmFyY0dmeC5saW5lQmV0d2Vlbihwb3MueCwgcG9zLnksIHBhcnRuZXIud29ybGRYLCBwYXJ0bmVyLndvcmxkWSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBMb2NrZWQgbm9kZTogZHJhdyBnbG93aW5nIHB1bHNpbmcgbGluayB0byBwYXJ0bmVyXG4gICAgICAgIGNvbnN0IHBhcnRuZXIgPSB0aGlzLnZlY3RvckFuY2hvcnMuZmluZCgoYSkgPT4gYS5kZWYuaWQgPT09IGQuZGVmLnBhcnRuZXJJZCk7XG4gICAgICAgIGlmIChwYXJ0bmVyKSB7XG4gICAgICAgICAgdGhpcy5kcmF3UHVsc2luZ0N1cnZlKHBvcy54LCBwb3MueSwgcGFydG5lci53b3JsZFgsIHBhcnRuZXIud29ybGRZLCAweGZmZDM2OSwgMC45LCAxKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQXR0ZW50aW9uV2ViKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB7IGN4LCBjeSwgaGFsZlcsIGhhbGZIIH0gPSB0aGlzLmJvdW5kcztcbiAgICAvLyBTdWJ0bGUgbHVtaW5vdXMgYXJlbmEgcmluZ1xuICAgIHRoaXMuZ3JpZEdmeC5saW5lU3R5bGUoMS41LCAweDg2NjhmZiwgMC4yMik7XG4gICAgdGhpcy5ncmlkR2Z4LnN0cm9rZUVsbGlwc2UoY3gsIGN5LCBoYWxmVyAqIDEuNzgsIGhhbGZIICogMS42NSk7XG4gICAgdGhpcy5ncmlkR2Z4LmxpbmVTdHlsZSgxLCAweDVlZWFmZiwgMC4xNCk7XG4gICAgdGhpcy5ncmlkR2Z4LnN0cm9rZUVsbGlwc2UoY3gsIGN5LCBoYWxmVyAqIDEuMTUsIGhhbGZIICogMS4wNSk7XG5cbiAgICAvLyBQb3NpdGlvbiB0b2tlbnMgd2l0aCBzdWJ0bGUgb3JnYW5pYyBmbG9hdFxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5hdHRlbnRpb25Ub2tlbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHRvayA9IHRoaXMuYXR0ZW50aW9uVG9rZW5zW2ldO1xuICAgICAgY29uc3QgYmFzZSA9IHRoaXMubm9ybVRvV29ybGQodG9rLmRlZi5ueCwgdG9rLmRlZi5ueSwgZmFsc2UpO1xuICAgICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMS45ICsgaSAqIDEuMSkgKiAzLjU7XG4gICAgICB0b2sud29ybGRYID0gYmFzZS54O1xuICAgICAgdG9rLndvcmxkWSA9IGJhc2UueSArIGJvYjtcbiAgICAgIHRvay5jb250YWluZXIuc2V0UG9zaXRpb24odG9rLndvcmxkWCwgdG9rLndvcmxkWSk7XG5cbiAgICAgIGlmICh0aGlzLnNlbGVjdGVkVG9rZW5Gb3JUYXAgPT09IHRvayB8fCB0aGlzLmxpbmtEcmFnU291cmNlID09PSB0b2spIHtcbiAgICAgICAgdGhpcy5hcmNHZngubGluZVN0eWxlKDMsIDB4NWVlYWZmLCAwLjg1KTtcbiAgICAgICAgdGhpcy5hcmNHZnguc3Ryb2tlQ2lyY2xlKHRvay53b3JsZFgsIHRvay53b3JsZFksIDQyICogdGhpcy5ib3VuZHMuc2NhbGUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIExpdmUgZHJhZyBhcmMgZm9sbG93aW5nIHBvaW50ZXJcbiAgICBpZiAodGhpcy5saW5rRHJhZ1NvdXJjZSkge1xuICAgICAgdGhpcy5kcmF3UHVsc2luZ0N1cnZlKFxuICAgICAgICB0aGlzLmxpbmtEcmFnU291cmNlLndvcmxkWCxcbiAgICAgICAgdGhpcy5saW5rRHJhZ1NvdXJjZS53b3JsZFksXG4gICAgICAgIHRoaXMucG9pbnRlcldvcmxkLngsXG4gICAgICAgIHRoaXMucG9pbnRlcldvcmxkLnksXG4gICAgICAgIDB4NWVlYWZmLFxuICAgICAgICAwLjg1LFxuICAgICAgICAwLjc1XG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIEV4aXN0aW5nIGF0dGVudGlvbiBhcmNzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYXR0ZW50aW9uTGlua3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGxpbmsgPSB0aGlzLmF0dGVudGlvbkxpbmtzW2ldO1xuICAgICAgaWYgKGxpbmsuZXhwaXJlc0F0ICE9PSB1bmRlZmluZWQgJiYgdGhpcy5lbGFwc2VkID49IGxpbmsuZXhwaXJlc0F0KSB7XG4gICAgICAgIGxpbmsud2VpZ2h0QmFkZ2UuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmF0dGVudGlvbkxpbmtzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGZyb21Ub2sgPSB0aGlzLmF0dGVudGlvblRva2Vucy5maW5kKCh0KSA9PiB0LmRlZi5pZCA9PT0gbGluay5mcm9tSWQpO1xuICAgICAgY29uc3QgdG9Ub2sgPSB0aGlzLmF0dGVudGlvblRva2Vucy5maW5kKCh0KSA9PiB0LmRlZi5pZCA9PT0gbGluay50b0lkKTtcbiAgICAgIGlmICghZnJvbVRvayB8fCAhdG9Ub2spIGNvbnRpbnVlO1xuXG4gICAgICBsaW5rLnB1bHNlUGhhc2UgKz0gZHQgKiAoMS4yICsgbGluay53ZWlnaHQgKiAxLjQpO1xuICAgICAgY29uc3QgY29sb3IgPVxuICAgICAgICBsaW5rLmtpbmQgPT09ICd0cmFwJyA/IDB4ZmY0NzZmIDogbGluay5raW5kID09PSAnbmV1dHJhbCcgPyAweDliOGJlMCA6IHRoaXMuc3RhZ2VTb2x2ZWQgPyAweGZmZDM2OSA6IDB4NWVlYWZmO1xuICAgICAgY29uc3QgbWlkID0gdGhpcy5kcmF3UHVsc2luZ0N1cnZlKFxuICAgICAgICBmcm9tVG9rLndvcmxkWCxcbiAgICAgICAgZnJvbVRvay53b3JsZFksXG4gICAgICAgIHRvVG9rLndvcmxkWCxcbiAgICAgICAgdG9Ub2sud29ybGRZLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgbGluay5raW5kID09PSAndHJhcCcgPyAwLjg1IDogMC40NSArIGxpbmsud2VpZ2h0ICogMC41NSxcbiAgICAgICAgbGluay53ZWlnaHRcbiAgICAgICk7XG4gICAgICBsaW5rLndlaWdodEJhZGdlLnNldFBvc2l0aW9uKG1pZC54LCBtaWQueSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3R2xvd0Fycm93KHgxOiBudW1iZXIsIHkxOiBudW1iZXIsIHgyOiBudW1iZXIsIHkyOiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGFscGhhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBhbmdsZSA9IE1hdGguYXRhbjIoeTIgLSB5MSwgeDIgLSB4MSk7XG4gICAgY29uc3QgcGFkID0gMzQgKiB0aGlzLmJvdW5kcy5zY2FsZTtcbiAgICBjb25zdCBzeCA9IHgxICsgTWF0aC5jb3MoYW5nbGUpICogcGFkO1xuICAgIGNvbnN0IHN5ID0geTEgKyBNYXRoLnNpbihhbmdsZSkgKiBwYWQ7XG4gICAgY29uc3QgZXggPSB4MiAtIE1hdGguY29zKGFuZ2xlKSAqIHBhZDtcbiAgICBjb25zdCBleSA9IHkyIC0gTWF0aC5zaW4oYW5nbGUpICogcGFkO1xuXG4gICAgdGhpcy5hcmNHZngubGluZVN0eWxlKDUsIGNvbG9yLCBhbHBoYSAqIDAuMjUpO1xuICAgIHRoaXMuYXJjR2Z4LmxpbmVCZXR3ZWVuKHN4LCBzeSwgZXgsIGV5KTtcbiAgICB0aGlzLmFyY0dmeC5saW5lU3R5bGUoMi4yLCBjb2xvciwgYWxwaGEpO1xuICAgIHRoaXMuYXJjR2Z4LmxpbmVCZXR3ZWVuKHN4LCBzeSwgZXgsIGV5KTtcblxuICAgIC8vIEFycm93aGVhZFxuICAgIGNvbnN0IGhlYWRMZW4gPSAxMSAqIHRoaXMuYm91bmRzLnNjYWxlO1xuICAgIHRoaXMuYXJjR2Z4LmZpbGxTdHlsZShjb2xvciwgYWxwaGEpO1xuICAgIHRoaXMuYXJjR2Z4LmZpbGxUcmlhbmdsZShcbiAgICAgIGV4LFxuICAgICAgZXksXG4gICAgICBleCAtIGhlYWRMZW4gKiBNYXRoLmNvcyhhbmdsZSAtIDAuNDUpLFxuICAgICAgZXkgLSBoZWFkTGVuICogTWF0aC5zaW4oYW5nbGUgLSAwLjQ1KSxcbiAgICAgIGV4IC0gaGVhZExlbiAqIE1hdGguY29zKGFuZ2xlICsgMC40NSksXG4gICAgICBleSAtIGhlYWRMZW4gKiBNYXRoLnNpbihhbmdsZSArIDAuNDUpXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1B1bHNpbmdDdXJ2ZShcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgeDI6IG51bWJlcixcbiAgICB5MjogbnVtYmVyLFxuICAgIGNvbG9yOiBudW1iZXIsXG4gICAgYWxwaGE6IG51bWJlcixcbiAgICB3ZWlnaHQ6IG51bWJlclxuICApOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IG14ID0gKHgxICsgeDIpICogMC41O1xuICAgIGNvbnN0IG15ID0gKHkxICsgeTIpICogMC41O1xuICAgIGNvbnN0IGR4ID0geDIgLSB4MTtcbiAgICBjb25zdCBkeSA9IHkyIC0geTE7XG4gICAgY29uc3QgbGVuID0gTWF0aC5tYXgoMSwgTWF0aC5oeXBvdChkeCwgZHkpKTtcbiAgICBjb25zdCBjdXJ2ZU9mZnNldCA9IE1hdGgubWluKDQ4LCBsZW4gKiAwLjE4KTtcbiAgICBjb25zdCBjcHggPSBteCAtIChkeSAvIGxlbikgKiBjdXJ2ZU9mZnNldDtcbiAgICBjb25zdCBjcHkgPSBteSArIChkeCAvIGxlbikgKiBjdXJ2ZU9mZnNldDtcblxuICAgIGNvbnN0IGN1cnZlID0gbmV3IFBoYXNlci5DdXJ2ZXMuUXVhZHJhdGljQmV6aWVyKFxuICAgICAgbmV3IFBoYXNlci5NYXRoLlZlY3RvcjIoeDEsIHkxKSxcbiAgICAgIG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKGNweCwgY3B5KSxcbiAgICAgIG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKHgyLCB5MilcbiAgICApO1xuXG4gICAgY29uc3QgdGhpY2tuZXNzID0gMiArIHdlaWdodCAqIDMuNTtcbiAgICB0aGlzLmFyY0dmeC5saW5lU3R5bGUodGhpY2tuZXNzICsgNSwgY29sb3IsIGFscGhhICogMC4yMik7XG4gICAgY3VydmUuZHJhdyh0aGlzLmFyY0dmeCwgMjQpO1xuICAgIHRoaXMuYXJjR2Z4LmxpbmVTdHlsZSh0aGlja25lc3MsIGNvbG9yLCBhbHBoYSk7XG4gICAgY3VydmUuZHJhdyh0aGlzLmFyY0dmeCwgMjQpO1xuXG4gICAgLy8gQW5pbWF0ZWQgc3RhcmxpZ2h0IGVuZXJneSBwdWxzZSB0cmF2ZWxpbmcgYWxvbmcgYXJjXG4gICAgY29uc3QgdCA9ICh0aGlzLmVsYXBzZWQgKiAoMC40NSArIHdlaWdodCAqIDAuNSkpICUgMTtcbiAgICBjb25zdCBwdCA9IGN1cnZlLmdldFBvaW50KHQpO1xuICAgIHRoaXMuYXJjR2Z4LmZpbGxTdHlsZSgweGZmZmZmZiwgMC45Mik7XG4gICAgdGhpcy5hcmNHZnguZmlsbENpcmNsZShwdC54LCBwdC55LCAzICsgd2VpZ2h0ICogMi41KTtcblxuICAgIGNvbnN0IG1pZFB0ID0gY3VydmUuZ2V0UG9pbnQoMC41KTtcbiAgICByZXR1cm4geyB4OiBtaWRQdC54LCB5OiBtaWRQdC55IH07XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBhcnRpY2xlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHJpbmcgPSB0aGlzLnJpbmdzW2ldO1xuICAgICAgcmluZy5yICs9IChyaW5nLm1heFIgLSByaW5nLnIpICogTWF0aC5taW4oMSwgZHQgKiA2LjUpICsgZHQgKiAzMjtcbiAgICAgIHJpbmcuYWxwaGEgLT0gZHQgKiAxLjQ1O1xuICAgICAgaWYgKHJpbmcuYWxwaGEgPD0gMCkge1xuICAgICAgICB0aGlzLnJpbmdzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgzLCByaW5nLmNvbG9yLCByaW5nLmFscGhhKTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKHJpbmcueCwgcmluZy55LCByaW5nLnIpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnN0YXJzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zdGFyc1tpXTtcbiAgICAgIHMubGlmZSArPSBkdDtcbiAgICAgIGlmIChzLmxpZmUgPj0gcy5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3RhcnMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHMueCArPSBzLnZ4ICogZHQ7XG4gICAgICBzLnkgKz0gcy52eSAqIGR0O1xuICAgICAgcy52eCAqPSAwLjk1O1xuICAgICAgcy52eSAqPSAwLjk1O1xuICAgICAgY29uc3QgYWxwaGEgPSAxIC0gcy5saWZlIC8gcy5tYXhMaWZlO1xuICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUocy5jb2xvciwgYWxwaGEpO1xuICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKHMueCwgcy55LCBzLnNpemUgKiBhbHBoYSk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2F3d19wcm9ncmVzc192MSc7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICB0dXRvcmlhbFNlZW46IGZhbHNlLFxuICB1bmxvY2tlZFN0YWdlSW5kZXg6IDAsXG4gIGNvbXBsZXRlZFN0YWdlczogW10sXG4gIGJlc3RTY29yZTogMCxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbn07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgcmV0dXJuIHsgLi4uREVGQVVMVF9TQVZFLCBjb21wbGV0ZWRTdGFnZXM6IFtdLCBzZWVuQ29uY2VwdHM6IFtdIH07XG4gIH1cbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIHR1dG9yaWFsU2VlbjogQm9vbGVhbihyYXcudHV0b3JpYWxTZWVuKSxcbiAgICB1bmxvY2tlZFN0YWdlSW5kZXg6IE51bWJlci5pc0Zpbml0ZShyYXcudW5sb2NrZWRTdGFnZUluZGV4KVxuICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbig1LCBNYXRoLmZsb29yKHJhdy51bmxvY2tlZFN0YWdlSW5kZXggYXMgbnVtYmVyKSkpXG4gICAgICA6IDAsXG4gICAgY29tcGxldGVkU3RhZ2VzOiBBcnJheS5pc0FycmF5KHJhdy5jb21wbGV0ZWRTdGFnZXMpXG4gICAgICA/IHJhdy5jb21wbGV0ZWRTdGFnZXMuZmlsdGVyKCh4KTogeCBpcyBzdHJpbmcgPT4gdHlwZW9mIHggPT09ICdzdHJpbmcnKVxuICAgICAgOiBbXSxcbiAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFNjb3JlKSA/IE1hdGgubWF4KDAsIHJhdy5iZXN0U2NvcmUgYXMgbnVtYmVyKSA6IDAsXG4gICAgc2VlbkNvbmNlcHRzOiBBcnJheS5pc0FycmF5KHJhdy5zZWVuQ29uY2VwdHMpXG4gICAgICA/IHJhdy5zZWVuQ29uY2VwdHMuZmlsdGVyKCh4KTogeCBpcyBzdHJpbmcgPT4gdHlwZW9mIHggPT09ICdzdHJpbmcnKVxuICAgICAgOiBbXSxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RTYXZlKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIHRyeSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBkYXRhKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gTm9uLWZhdGFsIGluIHNhbmRib3hlZCBjb250ZXh0c1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhdHRhY2hBdXRvU2F2ZShnZXRTbmFwc2hvdDogKCkgPT4gU2F2ZURhdGEpOiAoKSA9PiB2b2lkIHtcbiAgcmV0dXJuIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gZ2V0U25hcHNob3QoKSwge1xuICAgIGludGVydmFsTXM6IDEyMDAwLFxuICAgIGtleTogU0FWRV9LRVksXG4gIH0pO1xufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCB7IEdsb3NzYXJ5RW50cnkgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWTogUmVjb3JkPHN0cmluZywgR2xvc3NhcnlFbnRyeT4gPSB7XG4gIHRva2VuOiB7XG4gICAgaWQ6ICd0b2tlbicsXG4gICAgdGVybTogJ1Rva2VuJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBzaW5nbGUgcGllY2Ugb2YgdGV4dFx1MjAxNHVzdWFsbHkgYSB3b3JkIG9yIHBhcnQgb2YgYSB3b3JkXHUyMDE0dGhhdCBhbiBBSSBicmVha3MgYSBzZW50ZW5jZSBpbnRvIGJlZm9yZSByZWFkaW5nIGl0LicsXG4gICAgZXhhbXBsZTogJ0V4YW1wbGU6IFwibXVkZHkgYmFua1wiIHNwbGl0cyBpbnRvIHRoZSB0b2tlbnMgW1wibXVkZHlcIiwgXCJiYW5rXCJdLicsXG4gIH0sXG4gIHZlY3Rvcl9lbWJlZGRpbmc6IHtcbiAgICBpZDogJ3ZlY3Rvcl9lbWJlZGRpbmcnLFxuICAgIHRlcm06ICdWZWN0b3IgRW1iZWRkaW5nJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBzZXQgb2YgY29vcmRpbmF0ZXMgKGxpa2UgYSBtYXAgYWRkcmVzcykgdGhhdCByZXByZXNlbnRzIGEgd29yZFxcJ3MgbWVhbmluZy4gV29yZHMgd2l0aCBzaW1pbGFyIG1lYW5pbmdzIGxpdmUgY2xvc2UgdG9nZXRoZXIhJyxcbiAgICBleGFtcGxlOiAnRXhhbXBsZTogXCJmcm9zdFwiIGFuZCBcImljZVwiIHNpdCByaWdodCBuZXh0IHRvIGVhY2ggb3RoZXIgb24gdGhlIG1hcC4nLFxuICB9LFxuICBzZW1hbnRpY19kaXN0YW5jZToge1xuICAgIGlkOiAnc2VtYW50aWNfZGlzdGFuY2UnLFxuICAgIHRlcm06ICdTZW1hbnRpYyBEaXN0YW5jZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0hvdyBmYXIgYXBhcnQgdHdvIHdvcmRzIGFyZSBvbiBhIG1lYW5pbmcgbWFwLiBTaG9ydCBkaXN0YW5jZSA9IHN5bm9ueW1zOyBmYXIgYXBhcnQgPSBvcHBvc2l0ZXMgb3IgdW5yZWxhdGVkIGlkZWFzLicsXG4gICAgZXhhbXBsZTogJ0V4YW1wbGU6IFwiYmxhemVcIiBpcyBjbG9zZSB0byBcInN1blwiIGFuZCBmYXIgZnJvbSBcImljZVwiLicsXG4gIH0sXG4gIHZlY3Rvcl9tYXRoOiB7XG4gICAgaWQ6ICd2ZWN0b3JfbWF0aCcsXG4gICAgdGVybTogJ1ZlY3RvciBNYXRoJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQWRkaW5nIG9yIHN1YnRyYWN0aW5nIHdvcmQgY29vcmRpbmF0ZXMgdG8gZmluZCBhbmFsb2dpZXNcdTIwMTRsaWtlIHN0ZXBwaW5nIGZyb20gb25lIHdvcmQgdG8gYW5vdGhlciBhbG9uZyBhIHNoYXJlZCBkaXJlY3Rpb24uJyxcbiAgICBleGFtcGxlOiAnQ2xhc3NpYyBBSSBmb3JtdWxhOiBLaW5nIFx1MjIxMiBNYW4gKyBXb21hbiA9IFF1ZWVuIScsXG4gIH0sXG4gIHNlbGZfYXR0ZW50aW9uOiB7XG4gICAgaWQ6ICdzZWxmX2F0dGVudGlvbicsXG4gICAgdGVybTogJ1NlbGYtQXR0ZW50aW9uJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBzcG90bGlnaHQgc3lzdGVtIGluc2lkZSBtb2Rlcm4gQUkgdGhhdCBsZXRzIGV2ZXJ5IHdvcmQgbG9vayBhdCB0aGUgb3RoZXIgd29yZHMgaW4gYSBzZW50ZW5jZSB0byBnYXRoZXIgY29udGV4dCBjbHVlcy4nLFxuICAgIGV4YW1wbGU6ICdFeGFtcGxlOiBcImJhbmtcIiBwYXlzIGF0dGVudGlvbiB0byBcInJpdmVyXCIgYW5kIFwiYm9hdFwiIHRvIGtub3cgaXQgbWVhbnMgYSBzaG9yZWxpbmUuJyxcbiAgfSxcbiAgYXR0ZW50aW9uX3dlaWdodDoge1xuICAgIGlkOiAnYXR0ZW50aW9uX3dlaWdodCcsXG4gICAgdGVybTogJ0F0dGVudGlvbiBXZWlnaHQnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIHNjb3JlIGZyb20gMC4wIHRvIDEuMCBzaG93aW5nIGhvdyBzdHJvbmdseSBvbmUgd29yZCBmb2N1c2VzIG9uIGFub3RoZXIgY2x1ZSB3b3JkIHdoZW4gZmlndXJpbmcgb3V0IG1lYW5pbmcuJyxcbiAgICBleGFtcGxlOiAnRXhhbXBsZTogQSAwLjkwIGxpbmsgZnJvbSBcIml0XCIgdG8gXCJ0cm9waHlcIiBtZWFucyB0aGUgQUkgaXMgOTAlIGZvY3VzZWQgb24gXCJ0cm9waHlcIi4nLFxuICB9LFxuICBwb2x5c2VteToge1xuICAgIGlkOiAncG9seXNlbXknLFxuICAgIHRlcm06ICdQb2x5c2VteScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1doZW4gb25lIHNwZWxsZWQgd29yZCBoYXMgdHdvIG9yIG1vcmUgZGlmZmVyZW50IG1lYW5pbmdzIGRlcGVuZGluZyBvbiB0aGUgc2VudGVuY2UgYXJvdW5kIGl0LicsXG4gICAgZXhhbXBsZTogJ0V4YW1wbGU6IFwiYmFua1wiIChyaXZlciBlZGdlIHZzLiBtb25leSB2YXVsdCkgb3IgXCJiYXRcIiAoYW5pbWFsIHZzLiBiYXNlYmFsbCBiYXQpLicsXG4gIH0sXG4gIHByb25vdW5fcmVzb2x1dGlvbjoge1xuICAgIGlkOiAncHJvbm91bl9yZXNvbHV0aW9uJyxcbiAgICB0ZXJtOiAnUHJvbm91biBSZXNvbHV0aW9uJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnRmlndXJpbmcgb3V0IHdoaWNoIGVhcmxpZXIgcGVyc29uIG9yIHRoaW5nIGEgc2hvcnRjdXQgd29yZCBsaWtlIFwiaXRcIiwgXCJzaGVcIiwgb3IgXCJ0aGV5XCIgaXMgcG9pbnRpbmcgYmFjayB0by4nLFxuICAgIGV4YW1wbGU6ICdFeGFtcGxlOiBDaGFuZ2luZyBcInRvbyBiaWdcIiB0byBcInRvbyBzbWFsbFwiIGZsaXBzIHdoYXQgXCJpdFwiIHJlZmVycyB0byEnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX0xJU1Q6IEdsb3NzYXJ5RW50cnlbXSA9IE9iamVjdC52YWx1ZXMoR0xPU1NBUlkpO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBHTE9TU0FSWSwgR0xPU1NBUllfTElTVCB9IGZyb20gJy4uL2RhdGEvZ2xvc3NhcnknO1xuaW1wb3J0IHsgU1RBR0VTLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4uL2RhdGEvbGV2ZWxzJztcbmltcG9ydCB7IENvbmNlcHRQb3B1cERhdGEsIE1ldGVyVXBkYXRlUGF5bG9hZCwgU2F2ZURhdGEsIFN0YWdlQ29uZmlnIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJRXZlbnRzIHtcbiAgc3RhcnRNaXNzaW9uOiAoKSA9PiB2b2lkO1xuICBzZWxlY3RTdGFnZTogKHN0YWdlSW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgZ29Ib21lOiAoKSA9PiB2b2lkO1xuICB0b2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICB0dXRvcmlhbENsb3NlZDogKCkgPT4gdm9pZDtcbiAgY29uY2VwdENsb3NlZDogKCkgPT4gdm9pZDtcbiAgbmV4dFN0YWdlOiAoKSA9PiB2b2lkO1xuICByZXBsYXlBbGw6ICgpID0+IHZvaWQ7XG4gIHVpQ2xpY2s6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBVSU1hbmFnZXIgZXh0ZW5kcyBFdmVudEVtaXR0ZXI8VUlFdmVudHM+IHtcbiAgcHJpdmF0ZSB0aXRsZVNjcmVlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1zY3JlZW4nKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUxldmVsUGlsbHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtbGV2ZWwtcGlsbHMnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkTGV2ZWxUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxldmVsLXRhZycpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTdGFnZU5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0YWdlLW5hbWUnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIGh1ZFByb2dyZXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1wcm9ncmVzcycpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRPYmplY3RpdmVUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1vYmplY3RpdmUtdGV4dCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGh1ZFZvY2FiUm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC12b2NhYi1yb3cnKSBhcyBIVE1MRGl2RWxlbWVudDtcblxuICBwcml2YXRlIG1ldGVyQ2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRlci1jYXJkJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0ZXJMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRlci1sYWJlbCcpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSBtZXRlclZhbHVlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldGVyLXZhbHVlJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIG1ldGVyRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRlci1maWxsJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0ZXJTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0ZXItc3RhdHVzJykgYXMgSFRNTERpdkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBtb2RhbEJhY2tkcm9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJhY2tkcm9wJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxDYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWNhcmQnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSB2b2NhYlBvcG92ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndm9jYWItcG9wb3ZlcicpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHZvY2FiUG9wVGVybSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2b2NhYi1wb3AtdGVybScpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSB2b2NhYlBvcERlZiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2b2NhYi1wb3AtZGVmJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgdm9jYWJQb3BFeCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2b2NhYi1wb3AtZXgnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSB0b2FzdEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b2FzdC1iYW5uZXInKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0b2FzdFRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXBJbmRleCA9IDA7XG4gIHByaXZhdGUgaXNUb3VjaCA9IGZhbHNlO1xuICBwcml2YXRlIGh1ZEFjdGl2ZSA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5pc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuICAgIHRoaXMuYmluZFN0YXRpY0J1dHRvbnMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFN0YXRpY0J1dHRvbnMoKTogdm9pZCB7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndWlDbGljaycpO1xuICAgICAgdGhpcy5lbWl0KCdzdGFydE1pc3Npb24nKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdGl0bGUtZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVtaXQoJ3VpQ2xpY2snKTtcbiAgICAgIHRoaXMuc2hvd0dsb3NzYXJ5TW9kYWwoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taG9tZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndWlDbGljaycpO1xuICAgICAgdGhpcy5oaWRlVm9jYWJQb3BvdmVyKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuZW1pdCgnZ29Ib21lJyk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbWl0KCd1aUNsaWNrJyk7XG4gICAgICB0aGlzLnNob3dHbG9zc2FyeU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhlbHAnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVtaXQoJ3VpQ2xpY2snKTtcbiAgICAgIHRoaXMuc2hvd1R1dG9yaWFsKDApO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndG9nZ2xlTXV0ZScpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS12b2NhYi1wb3AnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVtaXQoJ3VpQ2xpY2snKTtcbiAgICAgIHRoaXMuaGlkZVZvY2FiUG9wb3ZlcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMubW9kYWxCYWNrZHJvcCkge1xuICAgICAgICBpZiAodGhpcy5tb2RhbENhcmQuZGF0YXNldC5raW5kID09PSAnZ2xvc3NhcnknKSB7XG4gICAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc01vZGFsT3BlbigpKSByZXR1cm47XG4gICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnIHx8IGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgY29uc3Qga2luZCA9IHRoaXMubW9kYWxDYXJkLmRhdGFzZXQua2luZDtcbiAgICAgICAgaWYgKGtpbmQgPT09ICd0dXRvcmlhbCcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgICAgdGhpcy5lbWl0KCd0dXRvcmlhbENsb3NlZCcpO1xuICAgICAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdjb25jZXB0Jykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgICAgICB0aGlzLmVtaXQoJ2NvbmNlcHRDbG9zZWQnKTtcbiAgICAgICAgfSBlbHNlIGlmIChraW5kID09PSAnZ2xvc3NhcnknKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBzZXRNdXRlZEljb24obXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5idG5NdXRlKSB7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gICAgfVxuICB9XG5cbiAgc2hvd1RpdGxlKHNhdmU6IFNhdmVEYXRhKTogdm9pZCB7XG4gICAgdGhpcy5odWRBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnRpdGxlU2NyZWVuLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQm90dG9tLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaGlkZVZvY2FiUG9wb3ZlcigpO1xuICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgIHRoaXMucmVuZGVyTGV2ZWxQaWxscyhzYXZlKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTGV2ZWxQaWxscyhzYXZlOiBTYXZlRGF0YSk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVMZXZlbFBpbGxzLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IGdyb3VwcyA9IFtcbiAgICAgIHsgbGFiZWw6ICcxLiBWZWN0b3IgTWFwJywgc3RhZ2VJbmRleDogMCB9LFxuICAgICAgeyBsYWJlbDogJzIuIFZlY3RvciBNYXRoJywgc3RhZ2VJbmRleDogMSB9LFxuICAgICAgeyBsYWJlbDogJzMuIFBvbHlzZW15IChcIkJhbmtcIiknLCBzdGFnZUluZGV4OiAyIH0sXG4gICAgICB7IGxhYmVsOiAnNC4gUHJvbm91bnMgKFwiSXRcIiknLCBzdGFnZUluZGV4OiA0IH0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IGcgb2YgZ3JvdXBzKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnbGV2ZWwtcGlsbCc7XG4gICAgICBjb25zdCBkb25lID0gc2F2ZS5jb21wbGV0ZWRTdGFnZXMuaW5jbHVkZXMoU1RBR0VTW2cuc3RhZ2VJbmRleF0uaWQpO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gYCR7ZG9uZSA/ICdcdTI2MDUgJyA6ICcnfSR7Zy5sYWJlbH1gO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmVtaXQoJ3VpQ2xpY2snKTtcbiAgICAgICAgdGhpcy5lbWl0KCdzZWxlY3RTdGFnZScsIGcuc3RhZ2VJbmRleCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMudGl0bGVMZXZlbFBpbGxzLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG5cbiAgc2hvd0dhbWVwbGF5SHVkKHN0YWdlOiBTdGFnZUNvbmZpZywgc2NvcmU6IG51bWJlciwgY29tcGxldGVkOiBudW1iZXIsIHRvdGFsOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZEFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy50aXRsZVNjcmVlbi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMuaHVkTGV2ZWxUYWcudGV4dENvbnRlbnQgPSBzdGFnZS5iYWRnZTtcbiAgICB0aGlzLmh1ZFN0YWdlTmFtZS50ZXh0Q29udGVudCA9IHN0YWdlLnRpdGxlO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc2NvcmUpO1xuICAgIHRoaXMuaHVkUHJvZ3Jlc3MudGV4dENvbnRlbnQgPSBgJHtjb21wbGV0ZWR9IC8gJHt0b3RhbH1gO1xuICAgIHRoaXMuaHVkT2JqZWN0aXZlVGV4dC50ZXh0Q29udGVudCA9IHRoaXMuaXNUb3VjaFxuICAgICAgPyBzdGFnZS5vYmplY3RpdmVUb3VjaFxuICAgICAgOiBzdGFnZS5vYmplY3RpdmVEZXNrdG9wO1xuXG4gICAgdGhpcy5odWRWb2NhYlJvdy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHZpZCBvZiBzdGFnZS52b2NhYklkcykge1xuICAgICAgY29uc3QgZW50cnkgPSBHTE9TU0FSWVt2aWRdO1xuICAgICAgaWYgKCFlbnRyeSkgY29udGludWU7XG4gICAgICBjb25zdCBjaGlwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBjaGlwLmNsYXNzTmFtZSA9ICd2b2NhYi1jaGlwJztcbiAgICAgIGNoaXAudGV4dENvbnRlbnQgPSBgXHUyNzI2ICR7ZW50cnkudGVybX1gO1xuICAgICAgY2hpcC50aXRsZSA9IGBMZWFybiB3aGF0IFwiJHtlbnRyeS50ZXJtfVwiIG1lYW5zYDtcbiAgICAgIGNoaXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuZW1pdCgndWlDbGljaycpO1xuICAgICAgICB0aGlzLnNob3dWb2NhYlBvcG92ZXIodmlkKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5odWRWb2NhYlJvdy5hcHBlbmRDaGlsZChjaGlwKTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGVTY29yZUFuZFByb2dyZXNzKHNjb3JlOiBudW1iZXIsIGNvbXBsZXRlZDogbnVtYmVyLCB0b3RhbDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzY29yZSk7XG4gICAgdGhpcy5odWRQcm9ncmVzcy50ZXh0Q29udGVudCA9IGAke2NvbXBsZXRlZH0gLyAke3RvdGFsfWA7XG4gIH1cblxuICB1cGRhdGVNZXRlcihwYXlsb2FkOiBNZXRlclVwZGF0ZVBheWxvYWQpOiB2b2lkIHtcbiAgICB0aGlzLm1ldGVyTGFiZWwudGV4dENvbnRlbnQgPSBwYXlsb2FkLmxhYmVsO1xuICAgIHRoaXMubWV0ZXJWYWx1ZS50ZXh0Q29udGVudCA9IHBheWxvYWQudmFsdWVUZXh0O1xuICAgIHRoaXMubWV0ZXJGaWxsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBwYXlsb2FkLnBlcmNlbnQpKX0lYDtcbiAgICB0aGlzLm1ldGVyU3RhdHVzLnRleHRDb250ZW50ID0gcGF5bG9hZC5zdGF0dXNUZXh0O1xuXG4gICAgdGhpcy5tZXRlckNhcmQuY2xhc3NMaXN0LnJlbW92ZSgnYWxlcnQtcmVkJywgJ2FsaWduZWQtZ3JlZW4nKTtcbiAgICBpZiAocGF5bG9hZC5zdGF0ZSA9PT0gJ2FsZXJ0Jykge1xuICAgICAgdGhpcy5tZXRlckNhcmQuY2xhc3NMaXN0LmFkZCgnYWxlcnQtcmVkJyk7XG4gICAgICB0aGlzLm1ldGVyVmFsdWUuc3R5bGUuY29sb3IgPSAnI2ZmN2I5Nic7XG4gICAgfSBlbHNlIGlmIChwYXlsb2FkLnN0YXRlID09PSAnYWxpZ25lZCcpIHtcbiAgICAgIHRoaXMubWV0ZXJDYXJkLmNsYXNzTGlzdC5hZGQoJ2FsaWduZWQtZ3JlZW4nKTtcbiAgICAgIHRoaXMubWV0ZXJWYWx1ZS5zdHlsZS5jb2xvciA9ICcjNWNmMmE4JztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5tZXRlclZhbHVlLnN0eWxlLmNvbG9yID0gJyM1ZWVhZmYnO1xuICAgIH1cbiAgfVxuXG4gIHNob3dUb2FzdChtZXNzYWdlOiBzdHJpbmcsIGR1cmF0aW9uTXMgPSAyNjAwKTogdm9pZCB7XG4gICAgdGhpcy50b2FzdEJhbm5lci50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy50b2FzdEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgfVxuICAgIHRoaXMudG9hc3RUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnRvYXN0VGltZXIgPSBudWxsO1xuICAgIH0sIGR1cmF0aW9uTXMpO1xuICB9XG5cbiAgc2hvd1ZvY2FiUG9wb3Zlcih2b2NhYklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBlbnRyeSA9IEdMT1NTQVJZW3ZvY2FiSWRdO1xuICAgIGlmICghZW50cnkpIHJldHVybjtcbiAgICB0aGlzLnZvY2FiUG9wVGVybS50ZXh0Q29udGVudCA9IGBcdTI3MjYgJHtlbnRyeS50ZXJtfWA7XG4gICAgdGhpcy52b2NhYlBvcERlZi50ZXh0Q29udGVudCA9IGVudHJ5LnBsYWluRGVmaW5pdGlvbjtcbiAgICB0aGlzLnZvY2FiUG9wRXgudGV4dENvbnRlbnQgPSBlbnRyeS5leGFtcGxlO1xuICAgIHRoaXMudm9jYWJQb3BvdmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgaGlkZVZvY2FiUG9wb3ZlcigpOiB2b2lkIHtcbiAgICB0aGlzLnZvY2FiUG9wb3Zlci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dUdXRvcmlhbChzdGVwSW5kZXggPSAwKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEsIHN0ZXBJbmRleCkpO1xuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1t0aGlzLnR1dG9yaWFsU3RlcEluZGV4XTtcbiAgICBjb25zdCBpc0xhc3QgPSB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID09PSBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxO1xuXG4gICAgdGhpcy5tb2RhbENhcmQuZGF0YXNldC5raW5kID0gJ3R1dG9yaWFsJztcbiAgICB0aGlzLm1vZGFsQ2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyLXJvd1wiPlxuICAgICAgICA8aW1nIGNsYXNzPVwiZ3VpZGUtYXZhdGFyXCIgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvbGluZ3Vpc3RfZ3VpZGUucG5nXCIgYWx0PVwiTkxQIExpbmd1aXN0IEd1aWRlXCIgLz5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+JHtzdGVwLmtpY2tlcn08L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7c3RlcC50aXRsZX08L2gyPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgPHA+JHtzdGVwLmJvZHl9PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicmVhbC13b3JsZC1ib3hcIj5cdUQ4M0RcdURDQTEgJHtzdGVwLnRpcH08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInZvY2FiLXJvd1wiIGlkPVwibW9kYWwtdm9jYWItcm93XCI+PC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cInR1dC1za2lwXCIgY2xhc3M9XCJidG4gYnRuLWdob3N0XCI+U2tpcCBUdXRvcmlhbDwvYnV0dG9uPlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3RlcC1kb3RzXCI+XG4gICAgICAgICAgJHtUVVRPUklBTF9TVEVQUy5tYXAoXG4gICAgICAgICAgICAoXywgaWR4KSA9PiBgPHNwYW4gY2xhc3M9XCJzdGVwLWRvdCAke2lkeCA9PT0gdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA/ICdhY3RpdmUnIDogJyd9XCI+PC9zcGFuPmBcbiAgICAgICAgICApLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtnYXA6OHB4O1wiPlxuICAgICAgICAgICR7dGhpcy50dXRvcmlhbFN0ZXBJbmRleCA+IDAgPyAnPGJ1dHRvbiBpZD1cInR1dC1wcmV2XCIgY2xhc3M9XCJidG4gYnRuLWdob3N0XCI+QmFjazwvYnV0dG9uPicgOiAnJ31cbiAgICAgICAgICA8YnV0dG9uIGlkPVwidHV0LW5leHRcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiPiR7aXNMYXN0ID8gJ1N0YXJ0IFBsYXlpbmcgXHUyNzI2JyA6ICdOZXh0IFx1MjE5Mid9PC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMubW91bnRNb2RhbFZvY2FiQ2hpcHMoc3RlcC52b2NhYklkcyk7XG4gICAgdGhpcy5vcGVuTW9kYWxCYWNrZHJvcCgpO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1za2lwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbWl0KCd1aUNsaWNrJyk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuZW1pdCgndHV0b3JpYWxDbG9zZWQnKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXByZXYnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVtaXQoJ3VpQ2xpY2snKTtcbiAgICAgIHRoaXMuc2hvd1R1dG9yaWFsKHRoaXMudHV0b3JpYWxTdGVwSW5kZXggLSAxKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LW5leHQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVtaXQoJ3VpQ2xpY2snKTtcbiAgICAgIGlmIChpc0xhc3QpIHtcbiAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgIHRoaXMuZW1pdCgndHV0b3JpYWxDbG9zZWQnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2hvd1R1dG9yaWFsKHRoaXMudHV0b3JpYWxTdGVwSW5kZXggKyAxKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHNob3dDb25jZXB0UG9wdXAoY29uY2VwdDogQ29uY2VwdFBvcHVwRGF0YSk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxDYXJkLmRhdGFzZXQua2luZCA9ICdjb25jZXB0JztcbiAgICB0aGlzLm1vZGFsQ2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyLXJvd1wiPlxuICAgICAgICA8aW1nIGNsYXNzPVwiZ3VpZGUtYXZhdGFyXCIgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvbGluZ3Vpc3RfZ3VpZGUucG5nXCIgYWx0PVwiTkxQIExpbmd1aXN0IEd1aWRlXCIgLz5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+JHtjb25jZXB0LmtpY2tlcn08L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7Y29uY2VwdC50aXRsZX08L2gyPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgJHtjb25jZXB0LnBhcmFncmFwaHMubWFwKChwKSA9PiBgPHA+JHtwfTwvcD5gKS5qb2luKCcnKX1cbiAgICAgICAgPGRpdiBjbGFzcz1cInJlYWwtd29ybGQtYm94XCI+XHVEODNDXHVERjEwICR7Y29uY2VwdC5yZWFsV29ybGROb3RlfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidm9jYWItcm93XCIgaWQ9XCJtb2RhbC12b2NhYi1yb3dcIj48L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiIHN0eWxlPVwianVzdGlmeS1jb250ZW50OmZsZXgtZW5kO1wiPlxuICAgICAgICA8YnV0dG9uIGlkPVwiY29uY2VwdC1jb250aW51ZVwiIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCI+R290IEl0ISBMZXQncyBXZWF2ZSBcdTI3MjY8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLm1vdW50TW9kYWxWb2NhYkNoaXBzKGNvbmNlcHQudm9jYWJJZHMpO1xuICAgIHRoaXMub3Blbk1vZGFsQmFja2Ryb3AoKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWNvbnRpbnVlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbWl0KCd1aUNsaWNrJyk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuZW1pdCgnY29uY2VwdENsb3NlZCcpO1xuICAgIH0pO1xuICB9XG5cbiAgc2hvd1N0YWdlQ29tcGxldGUoc3RhZ2U6IFN0YWdlQ29uZmlnLCBzY29yZTogbnVtYmVyLCBpc0ZpbmFsU3RhZ2U6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsQ2FyZC5kYXRhc2V0LmtpbmQgPSAnY29tcGxldGUnO1xuICAgIHRoaXMubW9kYWxDYXJkLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXItcm93XCI+XG4gICAgICAgIDxpbWcgY2xhc3M9XCJndWlkZS1hdmF0YXJcIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9saW5ndWlzdF9ndWlkZS5wbmdcIiBhbHQ9XCJOTFAgTGluZ3Vpc3QgR3VpZGVcIiAvPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj4ke2lzRmluYWxTdGFnZSA/ICdcdTI3MjYgTkxQIExJTkdVSVNULUVOR0lORUVSIEdSQURVQVRJT04nIDogYCR7c3RhZ2UuYmFkZ2V9IENPTVBMRVRFYH08L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7aXNGaW5hbFN0YWdlID8gJ0FsbCBBdHRlbnRpb24gV2VicyBJbGx1bWluYXRlZCEnIDogYCR7c3RhZ2UudGl0bGV9IFNvbHZlZCFgfTwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICA8cD4ke3N0YWdlLmNvbXBsZXRpb25TdW1tYXJ5fTwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJlYWwtd29ybGQtYm94XCI+XHVEODNDXHVERjBEIDxzdHJvbmc+UmVhbC1Xb3JsZCBBSSBDb25uZWN0aW9uOjwvc3Ryb25nPiAke3N0YWdlLnJlYWxXb3JsZENvbm5lY3Rpb259PC9kaXY+XG4gICAgICAgIDxwIHN0eWxlPVwibWFyZ2luLXRvcDoxMnB4O2ZvbnQtZmFtaWx5OnZhcigtLWZvbnQtZGlzcGxheSk7Zm9udC1zaXplOjE3cHg7Y29sb3I6dmFyKC0tZ29sZCk7XCI+XG4gICAgICAgICAgVG90YWwgU2NvcmU6IDxzdHJvbmc+JHtzY29yZX08L3N0cm9uZz4gXHUyNjA1XHUyNjA1XHUyNjA1XG4gICAgICAgIDwvcD5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiIHN0eWxlPVwianVzdGlmeS1jb250ZW50OmZsZXgtZW5kO1wiPlxuICAgICAgICAke1xuICAgICAgICAgIGlzRmluYWxTdGFnZVxuICAgICAgICAgICAgPyAnPGJ1dHRvbiBpZD1cImJ0bi1wbGF5LWFnYWluXCIgY2xhc3M9XCJidG4gYnRuLWdvbGRcIj5QbGF5IEFnYWluIFx1MjcyNjwvYnV0dG9uPjxidXR0b24gaWQ9XCJidG4tZmluaXNoLWhvbWVcIiBjbGFzcz1cImJ0blwiPk1haW4gTWVudTwvYnV0dG9uPidcbiAgICAgICAgICAgIDogJzxidXR0b24gaWQ9XCJidG4tbmV4dC1zdGFnZVwiIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCI+TmV4dCBDaGFsbGVuZ2UgXHUyMTkyPC9idXR0b24+J1xuICAgICAgICB9XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5vcGVuTW9kYWxCYWNrZHJvcCgpO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LXN0YWdlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbWl0KCd1aUNsaWNrJyk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuZW1pdCgnbmV4dFN0YWdlJyk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wbGF5LWFnYWluJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbWl0KCd1aUNsaWNrJyk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuZW1pdCgncmVwbGF5QWxsJyk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1maW5pc2gtaG9tZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndWlDbGljaycpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB0aGlzLmVtaXQoJ2dvSG9tZScpO1xuICAgIH0pO1xuICB9XG5cbiAgc2hvd0dsb3NzYXJ5TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbENhcmQuZGF0YXNldC5raW5kID0gJ2dsb3NzYXJ5JztcbiAgICB0aGlzLm1vZGFsQ2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyLXJvd1wiIHN0eWxlPVwianVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47XCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPkstMTIgJmFtcDsgUGFyZW50IFJlZmVyZW5jZTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+XHVEODNEXHVEQ0Q2IEFJICZhbXA7IE5MUCBWb2NhYnVsYXJ5PC9oMj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gaWQ9XCJnbG9zc2FyeS1jbG9zZVwiIGNsYXNzPVwiYnRuIGJ0bi1naG9zdFwiPlx1MjcxNSBDbG9zZTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktbGlzdFwiPlxuICAgICAgICAke0dMT1NTQVJZX0xJU1QubWFwKFxuICAgICAgICAgIChpdGVtKSA9PiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW1cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtLXRpdGxlXCI+XHUyNzI2ICR7aXRlbS50ZXJtfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW0tZGVmXCI+JHtpdGVtLnBsYWluRGVmaW5pdGlvbn08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtLWV4XCI+JHtpdGVtLmV4YW1wbGV9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGBcbiAgICAgICAgKS5qb2luKCcnKX1cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLm9wZW5Nb2RhbEJhY2tkcm9wKCk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LWNsb3NlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbWl0KCd1aUNsaWNrJyk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbW91bnRNb2RhbFZvY2FiQ2hpcHModm9jYWJJZHM6IHN0cmluZ1tdKTogdm9pZCB7XG4gICAgY29uc3Qgcm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXZvY2FiLXJvdycpO1xuICAgIGlmICghcm93KSByZXR1cm47XG4gICAgcm93LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgdmlkIG9mIHZvY2FiSWRzKSB7XG4gICAgICBjb25zdCBlbnRyeSA9IEdMT1NTQVJZW3ZpZF07XG4gICAgICBpZiAoIWVudHJ5KSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGNoaXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGNoaXAuY2xhc3NOYW1lID0gJ3ZvY2FiLWNoaXAnO1xuICAgICAgY2hpcC50ZXh0Q29udGVudCA9IGBcdTI3MjYgJHtlbnRyeS50ZXJtfWA7XG4gICAgICBjaGlwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmVtaXQoJ3VpQ2xpY2snKTtcbiAgICAgICAgdGhpcy5zaG93Vm9jYWJQb3BvdmVyKHZpZCk7XG4gICAgICB9KTtcbiAgICAgIHJvdy5hcHBlbmRDaGlsZChjaGlwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9wZW5Nb2RhbEJhY2tkcm9wKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQm90dG9tLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGNsb3NlTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxDYXJkLmRhdGFzZXQua2luZCA9ICcnO1xuICAgIGlmICh0aGlzLmh1ZEFjdGl2ZSkge1xuICAgICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBpc01vZGFsT3BlbigpOiBib29sZWFuIHtcbiAgICByZXR1cm4gIXRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMsWUFBWSxTQUFTLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDdEQsWUFBSSxPQUFPLE9BQU8sWUFBWTtBQUM1QixnQkFBTSxJQUFJLFVBQVUsaUNBQWlDO0FBQUEsUUFDdkQ7QUFFQSxZQUFJLFdBQVcsSUFBSSxHQUFHLElBQUksV0FBVyxTQUFTLElBQUksR0FDOUMsTUFBTSxTQUFTLFNBQVMsUUFBUTtBQUVwQyxZQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRyxTQUFRLFFBQVEsR0FBRyxJQUFJLFVBQVUsUUFBUTtBQUFBLGlCQUMzRCxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUUsR0FBSSxTQUFRLFFBQVEsR0FBRyxFQUFFLEtBQUssUUFBUTtBQUFBLFlBQ2hFLFNBQVEsUUFBUSxHQUFHLElBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxHQUFHLFFBQVE7QUFFM0Qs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a0I7QUFBQSxNQUM3RDtBQUFBLE1BQ0EsaUJBQWlCO0FBQUEsTUFDakIsY0FBYztBQUFBLE1BQ2QsaUJBQWlCO0FBQUEsTUFDakIsZUFBZTtBQUFBLE1BQ2YsaUJBQWlCLENBQUMsYUFBYSxhQUFhLFVBQVU7QUFBQSxNQUN0RCxrQkFBa0I7QUFBQSxNQUNsQixRQUFRO0FBQUEsUUFDTjtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFVBQ0osY0FBYztBQUFBLFFBQ2hCO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFVBQ0osZUFBZTtBQUFBLFVBQ2YsY0FBYztBQUFBLFFBQ2hCO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFVBQ0osZUFBZTtBQUFBLFVBQ2YsY0FBYztBQUFBLFFBQ2hCO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFVBQ0osZUFBZTtBQUFBLFVBQ2YsY0FBYztBQUFBLFFBQ2hCO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFVBQ0osZUFBZTtBQUFBLFVBQ2YsY0FBYztBQUFBLFFBQ2hCO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFVBQ04sSUFBSTtBQUFBLFVBQ0osSUFBSTtBQUFBLFVBQ0osZUFBZTtBQUFBLFVBQ2YsY0FBYztBQUFBLFFBQ2hCO0FBQUEsTUFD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QUVELG1CQUFlLE1BQU0sSUFBSTtBQUd6QixXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sTUFBTSxxQkFBcUI7QUFBQSxNQUNwQztBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLGtCQUFrQixPQUFPO0FBQUEsTUFDakM7QUFBQSxNQUNBLFFBQVE7QUFDTixjQUFNLFVBQVUsSUFBSTtBQUFBLE1BQ3RCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsY0FBTSxVQUFVLEtBQUs7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsV0FBVyxPQUFlO0FBQ3hCLFdBQUcsV0FBVztBQUNkLG1CQUFXLE9BQU8sVUFBVSxDQUFDO0FBQUEsTUFDL0I7QUFBQSxNQUNBLG9CQUFvQjtBQUNsQixjQUFNLGtCQUFrQjtBQUFBLE1BQzFCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIl0KfQo=
