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

  // ../tmp/pf-build-phaser-shim-Agp38T/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Agp38T/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio/labAudio.ts
  var LabAudio = class {
    audio;
    loaded = false;
    humOsc = null;
    humGain = null;
    fanNode = null;
    fanFilter = null;
    fanGain = null;
    humStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        defaultSfxMinGapMs: 70
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_lab.mp3",
        click: "assets/audio/sfx_click.wav",
        chime: "assets/audio/sfx_chime.wav",
        sizzle: "assets/audio/sfx_sizzle.wav",
        valve: "assets/audio/sfx_valve_hiss.wav",
        alert: "assets/audio/sfx_alert.wav",
        pop: "assets/audio/sfx_spirit_pop.wav",
        wave: "assets/audio/sfx_wave.wav",
        upgrade: "assets/audio/sfx_upgrade.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      this.startAmbientLoop();
    }
    startAmbientLoop() {
      if (this.humStarted) return;
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain) return;
      this.humStarted = true;
      try {
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.value = 68;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 180;
        const gain = ctx.createGain();
        gain.gain.value = 0.02;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(sfxGain);
        osc.start();
        this.humOsc = osc;
        this.humGain = gain;
        const bufSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.4;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 420;
        bp.Q.value = 0.9;
        const fGain = ctx.createGain();
        fGain.gain.value = 0.015;
        noise.connect(bp);
        bp.connect(fGain);
        fGain.connect(sfxGain);
        noise.start();
        this.fanNode = noise;
        this.fanFilter = bp;
        this.fanGain = fGain;
      } catch {
      }
    }
    updateMachineAmbience(compPct, avgFanPct, active) {
      const ctx = this.audio.context;
      if (!ctx || !this.humOsc || !this.humGain || !this.fanGain || !this.fanFilter) return;
      const now = ctx.currentTime;
      const targetHumFreq = 52 + compPct / 100 * 62;
      const targetHumVol = active ? 0.014 + compPct / 100 * 0.028 : 4e-3;
      const targetFanVol = active ? 8e-3 + avgFanPct / 100 * 0.028 : 2e-3;
      const targetFanFreq = 280 + avgFanPct / 100 * 520;
      this.humOsc.frequency.setTargetAtTime(targetHumFreq, now, 0.12);
      this.humGain.gain.setTargetAtTime(targetHumVol, now, 0.12);
      this.fanGain.gain.setTargetAtTime(targetFanVol, now, 0.12);
      this.fanFilter.frequency.setTargetAtTime(targetFanFreq, now, 0.12);
    }
    playSfx(key, opts) {
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      try {
        this.humOsc?.stop();
        this.fanNode?.stop();
      } catch {
      }
      this.audio.dispose();
    }
  };

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var LabScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    isPlaying = false;
    isPaused = false;
    bgImage;
    zoneGfx;
    pipeGfx;
    fxGfx;
    highlightGfx;
    evapSprite;
    compSprite;
    condSprite;
    valveSprite;
    torchSprite;
    labelIndoorZone;
    labelOutdoorZone;
    labelEvap;
    labelComp;
    labelCond;
    labelValve;
    labelDock;
    frostSpirit;
    steamSpirit;
    bubbles = [];
    steamPuffs = [];
    weatherDrops = [];
    layout = {
      w: 1280,
      h: 720,
      cx: 640,
      cy: 360,
      left: 300,
      right: 980,
      top: 180,
      bottom: 520,
      pipeW: 22,
      compScale: 0.45,
      dockX: 160,
      dockY: 510
    };
    evapFanAngle = 0;
    condFanAngle = 0;
    timeAcc = 0;
    highlightTarget = null;
    draggingTorch = false;
    defrostToggleArmed = false;
    pointerX = 0;
    pointerY = 0;
    spiritCooldown = 2;
    onResizeBound;
    constructor() {
      super({ key: "LabScene" });
    }
    bindSystems(sim, audio) {
      this.sim = sim;
      this.audio = audio;
    }
    setPlaying(playing) {
      this.isPlaying = playing;
      if (!playing) {
        this.draggingTorch = false;
        this.defrostToggleArmed = false;
      }
    }
    setPaused(paused) {
      this.isPaused = paused;
    }
    setHighlight(target) {
      this.highlightTarget = target;
    }
    setDefrostArmed(armed) {
      this.defrostToggleArmed = armed;
      if (!armed) {
        this.draggingTorch = false;
      }
    }
    preload() {
      this.load.image("bg_blueprint", "assets/backgrounds/lab_blueprint.png");
      this.load.image("evaporator", "assets/sprites/evaporator.png");
      this.load.image("compressor", "assets/sprites/compressor.png");
      this.load.image("condenser", "assets/sprites/condenser.png");
      this.load.image("expansion_valve", "assets/sprites/expansion_valve.png");
      this.load.image("blowtorch", "assets/sprites/blowtorch.png");
      this.load.spritesheet("frost_spirit", "assets/sprites/frost_spirit_4x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
      this.load.spritesheet("steam_spirit", "assets/sprites/steam_spirit_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
    }
    create() {
      this.draggingTorch = false;
      this.defrostToggleArmed = false;
      this.steamPuffs = [];
      this.bgImage = this.add.image(0, 0, "bg_blueprint").setOrigin(0.5, 0.5).setDepth(0);
      this.zoneGfx = this.add.graphics().setDepth(1);
      this.pipeGfx = this.add.graphics().setDepth(2);
      this.highlightGfx = this.add.graphics().setDepth(3);
      this.evapSprite = this.add.image(0, 0, "evaporator").setDepth(4);
      this.compSprite = this.add.image(0, 0, "compressor").setDepth(4);
      this.condSprite = this.add.image(0, 0, "condenser").setDepth(4);
      this.valveSprite = this.add.image(0, 0, "expansion_valve").setDepth(4);
      this.fxGfx = this.add.graphics().setDepth(5);
      this.torchSprite = this.add.image(0, 0, "blowtorch").setDepth(8).setInteractive({ useHandCursor: true });
      const labelStyle = {
        fontFamily: "ChakraPetch, system-ui, sans-serif",
        fontSize: "14px",
        color: "#edf6ff",
        backgroundColor: "rgba(9, 20, 36, 0.82)",
        padding: { x: 8, y: 4 },
        align: "center"
      };
      const zoneStyle = {
        fontFamily: "ChakraPetch, system-ui, sans-serif",
        fontSize: "13px",
        color: "#8ad8ff",
        align: "center"
      };
      this.labelIndoorZone = this.add.text(0, 0, "INDOOR ROOM (COLD SIDE)", zoneStyle).setOrigin(0.5).setDepth(6);
      this.labelOutdoorZone = this.add.text(0, 0, "OUTDOOR AIR (HOT SIDE)", { ...zoneStyle, color: "#ffab8f" }).setOrigin(0.5).setDepth(6);
      this.labelEvap = this.add.text(0, 0, "EVAPORATOR", labelStyle).setOrigin(0.5).setDepth(6);
      this.labelComp = this.add.text(0, 0, "COMPRESSOR", labelStyle).setOrigin(0.5).setDepth(6);
      this.labelCond = this.add.text(0, 0, "CONDENSER", labelStyle).setOrigin(0.5).setDepth(6);
      this.labelValve = this.add.text(0, 0, "EXPANSION VALVE", labelStyle).setOrigin(0.5).setDepth(6);
      this.labelDock = this.add.text(0, 0, "DEFROST HEATER\n(Drag onto Ice)", {
        fontFamily: "ChakraPetch, system-ui, sans-serif",
        fontSize: "12px",
        color: "#ffd089",
        align: "center"
      }).setOrigin(0.5).setDepth(6);
      this.frostSpirit = this.createSpirit("frost_spirit", 0.3);
      this.steamSpirit = this.createSpirit("steam_spirit", 0.16);
      this.bubbles = [];
      for (let i = 0; i < 64; i++) {
        this.bubbles.push({
          u: i / 64,
          offset: (Math.random() - 0.5) * 0.52,
          size: 3 + Math.random() * 3.5,
          wobblePhase: Math.random() * Math.PI * 2
        });
      }
      this.weatherDrops = [];
      for (let i = 0; i < 28; i++) {
        this.weatherDrops.push({
          x: Math.random(),
          y: Math.random(),
          vx: -15 - Math.random() * 25,
          vy: 30 + Math.random() * 60,
          size: 2 + Math.random() * 3,
          alpha: 0.25 + Math.random() * 0.45
        });
      }
      this.input.on("pointerdown", (pointer) => {
        if (!this.isPlaying || this.isPaused) return;
        this.pointerX = pointer.x;
        this.pointerY = pointer.y;
        const distDock = import_phaser.default.Math.Distance.Between(pointer.x, pointer.y, this.torchSprite.x, this.torchSprite.y);
        if (distDock < 68 || this.defrostToggleArmed) {
          this.draggingTorch = true;
          this.audio?.playSfx("click", { volume: 0.4 });
        }
      });
      this.input.on("pointermove", (pointer) => {
        this.pointerX = pointer.x;
        this.pointerY = pointer.y;
        if (this.defrostToggleArmed && pointer.isDown) {
          this.draggingTorch = true;
        }
      });
      this.input.on("pointerup", () => {
        this.draggingTorch = false;
      });
      if (this.sim) {
        this.sim.on("frostWarning", () => {
          this.popSpirit(this.frostSpirit, 1, "Brrr! Too cold!\nDrag the heater!", 4.5);
          this.audio?.playSfx("pop");
        });
        this.sim.on("overheatWarning", () => {
          this.popSpirit(this.steamSpirit, 2, "Whoa, too hot!\nBoost Outdoor Fan!", 4.5);
          this.audio?.playSfx("pop");
        });
        this.sim.on("defrostComplete", () => {
          this.popSpirit(this.frostSpirit, 3, "Ahh! Much better!\nCoils are clear!", 3.6);
          this.audio?.playSfx("chime", { volume: 0.5 });
        });
        this.sim.on("waveChanged", (_wave, num) => {
          this.audio?.playSfx("wave");
          this.popSpirit(this.steamSpirit, 0, `Wave ${num} started!
Check outdoor temp!`, 4);
        });
      }
      this.applyLayout(this.scale.width, this.scale.height);
      this.onResizeBound = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
        }
      });
    }
    createSpirit(key, baseScale) {
      const sprite = this.add.sprite(0, 0, key, 0).setDepth(9).setScale(baseScale).setVisible(false);
      const bubbleBg = this.add.graphics().setDepth(9).setVisible(false);
      const bubbleText = this.add.text(0, 0, "", {
        fontFamily: "VarelaRound, system-ui, sans-serif",
        fontSize: "12px",
        color: "#0b1627",
        align: "center"
      }).setOrigin(0.5).setDepth(10).setVisible(false);
      return {
        sprite,
        bubbleBg,
        bubbleText,
        visible: false,
        timer: 0,
        bobPhase: Math.random() * Math.PI * 2,
        baseX: 0,
        baseY: 0,
        message: ""
      };
    }
    popSpirit(spirit, frame, message, duration = 4) {
      spirit.sprite.setFrame(frame);
      spirit.sprite.setVisible(true);
      spirit.bubbleBg.setVisible(true);
      spirit.bubbleText.setVisible(true).setText(message);
      spirit.visible = true;
      spirit.timer = duration;
      spirit.message = message;
      const targetScale = spirit === this.frostSpirit ? this.layout.compScale * 0.65 : this.layout.compScale * 0.34;
      spirit.sprite.setScale(targetScale * 0.3);
      this.tweens.add({
        targets: spirit.sprite,
        scaleX: targetScale,
        scaleY: targetScale,
        duration: 280,
        ease: "Back.easeOut"
      });
    }
    applyLayout(w, h) {
      const isPortrait = h > w * 1.05;
      const isShort = h < 460;
      const topPad = isPortrait ? 136 : isShort ? 56 : 86;
      const botPad = isPortrait ? 186 : isShort ? 72 : 106;
      const sidePad = Math.max(24, w * 0.06);
      const safeW = Math.max(220, w - sidePad * 2);
      const safeH = Math.max(160, h - topPad - botPad);
      const loopW = Math.min(safeW * (isPortrait ? 0.78 : 0.68), safeH * 1.75);
      const loopH = Math.min(safeH * (isPortrait ? 0.64 : 0.68), loopW * 0.72);
      const cx = w * 0.5;
      const cy = topPad + safeH * 0.5;
      const left = cx - loopW * 0.5;
      const right = cx + loopW * 0.5;
      const top = cy - loopH * 0.5;
      const bottom = cy + loopH * 0.5;
      const minDim = Math.min(loopW, loopH);
      const compScale = import_phaser.default.Math.Clamp(minDim / 520, 0.24, 0.54);
      const pipeW = import_phaser.default.Math.Clamp(minDim * 0.072, 13, 26);
      const dockX = isPortrait ? left + 22 : Math.max(66, left - Math.min(110, safeW * 0.14));
      const dockY = isPortrait ? bottom + Math.min(88, safeH * 0.21) : bottom - 12;
      this.layout = { w, h, cx, cy, left, right, top, bottom, pipeW, compScale, dockX, dockY };
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      this.evapSprite.setPosition(left, cy).setScale(compScale);
      this.compSprite.setPosition(cx, top).setScale(compScale * 0.96);
      this.condSprite.setPosition(right, cy).setScale(compScale);
      this.valveSprite.setPosition(cx, bottom).setScale(compScale * 0.92);
      if (!this.draggingTorch) {
        this.torchSprite.setPosition(dockX, dockY);
      }
      this.torchSprite.setScale(compScale * 0.72);
      this.labelDock.setPosition(dockX, dockY + 86 * compScale + 18);
      this.labelDock.setVisible(!isShort);
      const fontSize = isShort || isPortrait ? "11px" : "13px";
      this.labelEvap.setFontSize(fontSize);
      this.labelComp.setFontSize(fontSize);
      this.labelCond.setFontSize(fontSize);
      this.labelValve.setFontSize(fontSize);
      const isNarrow = w < 520;
      this.labelIndoorZone.setText(isNarrow ? "INDOOR (COLD)" : "INDOOR ROOM (COLD SIDE)");
      this.labelOutdoorZone.setText(isNarrow ? "OUTDOOR (HOT)" : "OUTDOOR AIR (HOT SIDE)");
      const zoneY = top - Math.max(isNarrow ? 90 : 28, compScale * 88);
      this.labelIndoorZone.setPosition(isNarrow ? left + 36 : cx - loopW * 0.36, zoneY);
      this.labelOutdoorZone.setPosition(isNarrow ? right - 36 : cx + loopW * 0.36, zoneY);
      this.labelIndoorZone.setVisible(!isShort);
      this.labelOutdoorZone.setVisible(!isShort);
      const spriteHalf = 128 * compScale;
      this.labelEvap.setPosition(left, cy + spriteHalf + 18);
      this.labelComp.setPosition(cx, top - spriteHalf * 0.85 - 16);
      this.labelCond.setPosition(right, cy + spriteHalf + 18);
      this.labelValve.setPosition(cx, bottom + spriteHalf * 0.58 + 18);
      this.frostSpirit.baseX = left + spriteHalf * 0.95;
      this.frostSpirit.baseY = cy - spriteHalf * 0.65;
      this.steamSpirit.baseX = right - spriteHalf * 0.95;
      this.steamSpirit.baseY = top + spriteHalf * 0.55;
    }
    /**
     * Sample a point (x, y) and tangent angle along the clockwise closed-loop pipe rectangle.
     * u = 0.00 -> bottom-left corner going UP through Evaporator (u=0.125) to top-left (u=0.25)
     * u = 0.25 -> top-left going RIGHT through Compressor (u=0.375) to top-right (u=0.50)
     * u = 0.50 -> top-right going DOWN through Condenser (u=0.625) to bottom-right (u=0.75)
     * u = 0.75 -> bottom-right going LEFT through Expansion Valve (u=0.875) to bottom-left (u=1.00)
     */
    sampleLoop(uRaw) {
      const u = (uRaw % 1 + 1) % 1;
      const { left, right, top, bottom } = this.layout;
      if (u < 0.25) {
        const t = u / 0.25;
        return { x: left, y: import_phaser.default.Math.Linear(bottom, top, t), nx: 1, ny: 0 };
      } else if (u < 0.5) {
        const t = (u - 0.25) / 0.25;
        return { x: import_phaser.default.Math.Linear(left, right, t), y: top, nx: 0, ny: 1 };
      } else if (u < 0.75) {
        const t = (u - 0.5) / 0.25;
        return { x: right, y: import_phaser.default.Math.Linear(top, bottom, t), nx: -1, ny: 0 };
      } else {
        const t = (u - 0.75) / 0.25;
        return { x: import_phaser.default.Math.Linear(right, left, t), y: bottom, nx: 0, ny: -1 };
      }
    }
    getSegmentColor(u, s) {
      const coldDeep = import_phaser.default.Display.Color.ValueToColor(1801215);
      const coldCyan = import_phaser.default.Display.Color.ValueToColor(3991039);
      const hotRed = import_phaser.default.Display.Color.ValueToColor(s.overheatLevel > 40 ? 16723e3 : 16732731);
      const warmAmber = import_phaser.default.Display.Color.ValueToColor(16752184);
      if (u < 0.25) {
        const c = import_phaser.default.Display.Color.Interpolate.ColorWithColor(coldDeep, coldCyan, 100, u / 0.25 * 100);
        return import_phaser.default.Display.Color.GetColor(c.r, c.g, c.b);
      } else if (u < 0.375) {
        return 3991039;
      } else if (u < 0.625) {
        const t = (u - 0.375) / 0.25;
        const c = import_phaser.default.Display.Color.Interpolate.ColorWithColor(hotRed, warmAmber, 100, t * 40);
        return import_phaser.default.Display.Color.GetColor(c.r, c.g, c.b);
      } else if (u < 0.875) {
        const t = (u - 0.625) / 0.25;
        const c = import_phaser.default.Display.Color.Interpolate.ColorWithColor(warmAmber, coldCyan, 100, t * 18);
        return import_phaser.default.Display.Color.GetColor(c.r, c.g, c.b);
      } else {
        return 1801215;
      }
    }
    update(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1e3, 0.05);
      this.timeAcc += dt;
      if (!this.sim) return;
      const s = this.sim.state;
      this.evapFanAngle += dt * (2.5 + s.controls.evapFan / 100 * 14);
      this.condFanAngle += dt * (2.5 + s.controls.condFan / 100 * 14);
      const bubbleSpeed = 0.08 + s.flowRate * 0.14;
      for (const b of this.bubbles) {
        b.u = (b.u + bubbleSpeed * dt) % 1;
      }
      const vibAmp = s.overheatLevel > 25 ? 1.5 + s.overheatLevel / 100 * 3 : s.controls.compressorPressure > 80 ? 0.8 : 0;
      this.compSprite.setPosition(
        this.layout.cx + (Math.random() - 0.5) * vibAmp,
        this.layout.top + (Math.random() - 0.5) * vibAmp
      );
      this.updateDefrostHeater(dt, s);
      this.updateSpirit(this.frostSpirit, dt);
      this.updateSpirit(this.steamSpirit, dt);
      if (this.isPlaying && !this.isPaused) {
        this.spiritCooldown -= dt;
        if (this.spiritCooldown <= 0 && s.cop >= 3.5 && s.frostLevel < 15 && s.overheatLevel < 20) {
          this.spiritCooldown = 14;
          if (Math.random() < 0.5) {
            this.popSpirit(this.frostSpirit, 0, `COP ${s.cop.toFixed(1)}!
Super chill!`, 3.2);
          } else {
            this.popSpirit(this.steamSpirit, 0, `${Math.round(s.cop * 100)}% efficiency!
Awesome tuning!`, 3.2);
          }
          this.audio?.playSfx("pop", { volume: 0.45 });
        }
      }
      this.updateParticles(dt, s);
      this.labelEvap.setText(`EVAPORATOR \u2022 ${s.evapTempC.toFixed(1)}\xB0C`);
      this.labelComp.setText(`COMPRESSOR \u2022 ${s.highPressureBar.toFixed(1)} bar`);
      this.labelCond.setText(`CONDENSER \u2022 ${s.condTempC.toFixed(1)}\xB0C`);
      this.labelValve.setText(`EXPANSION VALVE \u2022 ${Math.round(s.controls.valveOpening)}%`);
      this.drawZonesAndWeather(s);
      this.drawPipesAndBubbles(s);
      this.drawHighlightRing();
      this.drawFx(s);
    }
    updateDefrostHeater(dt, s) {
      const { left, top, bottom, dockX, dockY, compScale } = this.layout;
      if (this.draggingTorch && this.isPlaying && !this.isPaused) {
        this.torchSprite.setPosition(
          import_phaser.default.Math.Linear(this.torchSprite.x, this.pointerX, 0.35),
          import_phaser.default.Math.Linear(this.torchSprite.y, this.pointerY, 0.35)
        );
        const nozzleX = this.torchSprite.x + 76 * compScale;
        const nozzleY = this.torchSprite.y - 10 * compScale;
        const sweepRadius = this.sim.hasUpgrade("turbo_defrost") ? 76 : 54;
        let meltedAny = false;
        for (let i = 0; i < 4; i++) {
          const segY = import_phaser.default.Math.Linear(top + 28, bottom - 28, (i + 0.5) / 4);
          const dist = import_phaser.default.Math.Distance.Between(nozzleX, nozzleY, left, segY);
          if (dist < sweepRadius) {
            const melted = this.sim.applyDefrost(i, dt);
            if (melted > 0) {
              meltedAny = true;
              if (Math.random() < 0.55) {
                this.steamPuffs.push({
                  x: left + (Math.random() - 0.5) * 26,
                  y: segY + (Math.random() - 0.5) * 24,
                  vx: (Math.random() - 0.5) * 35,
                  vy: -35 - Math.random() * 45,
                  life: 0,
                  maxLife: 0.65 + Math.random() * 0.35,
                  radius: 6 + Math.random() * 8,
                  color: 15268095
                });
              }
            }
          }
        }
        if (meltedAny) {
          this.audio?.playSfx("sizzle", { volume: 0.45, minGapMs: 190 });
        }
      } else {
        this.torchSprite.setPosition(
          import_phaser.default.Math.Linear(this.torchSprite.x, dockX, 0.16),
          import_phaser.default.Math.Linear(this.torchSprite.y, dockY, 0.16)
        );
      }
    }
    updateSpirit(sp, dt) {
      if (!sp.visible) return;
      sp.timer -= dt;
      sp.bobPhase += dt * 4.5;
      if (sp.timer <= 0) {
        sp.visible = false;
        sp.sprite.setVisible(false);
        sp.bubbleBg.setVisible(false);
        sp.bubbleText.setVisible(false);
        return;
      }
      const bobY = Math.sin(sp.bobPhase) * 5;
      const x = sp.baseX;
      const y = sp.baseY + bobY;
      sp.sprite.setPosition(x, y);
      const bw = Math.max(108, sp.bubbleText.width + 18);
      const bh = sp.bubbleText.height + 12;
      const bx = x;
      const by = y - 54 * this.layout.compScale - bh * 0.5 - 10;
      sp.bubbleText.setPosition(bx, by);
      sp.bubbleBg.clear();
      sp.bubbleBg.fillStyle(16777215, 0.95);
      sp.bubbleBg.lineStyle(2, 1058114, 1);
      sp.bubbleBg.fillRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 10);
      sp.bubbleBg.strokeRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 10);
    }
    updateParticles(dt, s) {
      for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
        const p = this.steamPuffs[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life >= p.maxLife) {
          this.steamPuffs.splice(i, 1);
        }
      }
      const { w, h } = this.layout;
      for (const d of this.weatherDrops) {
        const speedMult = s.weatherKind === "storm" ? 2.4 : s.weatherKind === "frost" ? 0.65 : 1;
        d.x += d.vx * speedMult * dt / Math.max(300, w);
        d.y += d.vy * speedMult * dt / Math.max(300, h);
        if (d.y > 1) {
          d.y = 0;
          d.x = Math.random();
        }
        if (d.x < 0) d.x += 1;
        if (d.x > 1) d.x -= 1;
      }
    }
    drawZonesAndWeather(s) {
      const g = this.zoneGfx;
      g.clear();
      const { w, h, cx } = this.layout;
      g.fillStyle(1795785, 0.08);
      g.fillRect(0, 0, cx, h);
      const outTint = s.weatherKind === "heatwave" ? 16734774 : s.weatherKind === "sunny" ? 16752184 : s.weatherKind === "frost" || s.weatherKind === "chilly" ? 4966655 : 6063544;
      g.fillStyle(outTint, 0.08);
      g.fillRect(cx, 0, w - cx, h);
      g.lineStyle(2, 8173800, 0.22);
      for (let y = 20; y < h - 20; y += 16) {
        g.beginPath();
        g.moveTo(cx, y);
        g.lineTo(cx, y + 8);
        g.strokePath();
      }
      for (const d of this.weatherDrops) {
        const px = cx + 16 + d.x * (w - cx - 24);
        const py = d.y * h;
        if (s.weatherKind === "frost" || s.weatherKind === "chilly") {
          g.fillStyle(13628671, d.alpha);
          g.fillCircle(px, py, d.size * 0.9);
        } else if (s.weatherKind === "storm") {
          g.lineStyle(1.5, 9099519, d.alpha);
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px - 6, py + 14);
          g.strokePath();
        } else if (s.weatherKind === "heatwave" || s.weatherKind === "sunny") {
          g.fillStyle(16760405, d.alpha * 0.6);
          g.fillCircle(px, py, d.size * 1.1);
        }
      }
    }
    drawPipesAndBubbles(s) {
      const g = this.pipeGfx;
      g.clear();
      const { left, right, top, bottom, pipeW } = this.layout;
      const cornerR = 18;
      g.lineStyle(pipeW + 8, 594722, 0.95);
      g.strokeRoundedRect(left, top, right - left, bottom - top, cornerR);
      g.lineStyle(pipeW + 4, 3889272, 0.85);
      g.strokeRoundedRect(left, top, right - left, bottom - top, cornerR);
      const segs = 36;
      for (let i = 0; i < segs; i++) {
        const u0 = i / segs;
        const u1 = (i + 1) / segs;
        const p0 = this.sampleLoop(u0);
        const p1 = this.sampleLoop(u1);
        const col = this.getSegmentColor((u0 + u1) * 0.5, s);
        g.lineStyle(pipeW - 3, col, 0.92);
        g.beginPath();
        g.moveTo(p0.x, p0.y);
        g.lineTo(p1.x, p1.y);
        g.strokePath();
      }
      g.lineStyle(2.5, 16777215, 0.22);
      g.strokeRoundedRect(left, top, right - left, bottom - top, cornerR);
      for (const b of this.bubbles) {
        const p = this.sampleLoop(b.u);
        const lat = b.offset * (pipeW * 0.55) + Math.sin(this.timeAcc * 4 + b.wobblePhase) * 1.5;
        const bx = p.x + p.nx * lat;
        const by = p.y + p.ny * lat;
        if (b.u < 0.25) {
          const boilRatio = b.u / 0.25;
          if (boilRatio < 0.4) {
            g.fillStyle(12514047, 0.9);
            g.fillCircle(bx, by, b.size * 0.72);
          } else {
            g.lineStyle(1.6, 15268863, 0.95);
            g.strokeCircle(bx, by, b.size * (0.85 + boilRatio * 0.45));
          }
        } else if (b.u < 0.625) {
          g.lineStyle(1.6, 16773332, 0.85);
          g.strokeCircle(bx, by, b.size * 1.05);
        } else if (b.u < 0.875) {
          g.fillStyle(16769446, 0.92);
          g.fillCircle(bx, by, b.size * 0.75);
        } else {
          g.fillStyle(10217983, 0.95);
          g.fillCircle(bx, by, b.size * 0.55);
        }
      }
    }
    drawHighlightRing() {
      const g = this.highlightGfx;
      g.clear();
      if (!this.highlightTarget) return;
      const pulse = 0.55 + 0.45 * Math.sin(this.timeAcc * 5.5);
      const { left, right, top, bottom, cx, cy, dockX, dockY, compScale } = this.layout;
      g.lineStyle(4, 3725823, 0.45 + pulse * 0.5);
      const r = 74 * compScale + pulse * 8;
      if (this.highlightTarget === "evaporator" || this.highlightTarget === "all") {
        g.strokeCircle(left, cy, r);
      }
      if (this.highlightTarget === "compressor" || this.highlightTarget === "all") {
        g.strokeCircle(cx, top, r);
      }
      if (this.highlightTarget === "condenser" || this.highlightTarget === "all") {
        g.strokeCircle(right, cy, r);
      }
      if (this.highlightTarget === "valve" || this.highlightTarget === "all") {
        g.strokeCircle(cx, bottom, r * 0.85);
      }
      if (this.highlightTarget === "defrost") {
        g.lineStyle(4, 16760381, 0.55 + pulse * 0.45);
        g.strokeCircle(dockX, dockY, 54 * compScale + pulse * 6);
      }
    }
    drawFx(s) {
      const g = this.fxGfx;
      g.clear();
      const { left, right, top, bottom, cy, compScale, dockX, dockY } = this.layout;
      this.drawFanBlades(g, left, cy, 42 * compScale, this.evapFanAngle, 8186111);
      this.drawFanBlades(g, right, cy, 56 * compScale, this.condFanAngle, 16757642);
      for (let i = 0; i < 4; i++) {
        const f = s.frostSegments[i];
        if (f <= 0.04) continue;
        const segY = import_phaser.default.Math.Linear(top + 28, bottom - 28, (i + 0.5) / 4);
        const r = 10 + f * 24;
        g.fillStyle(13170431, 0.4 + f * 0.5);
        g.lineStyle(2, 16777215, 0.85);
        g.beginPath();
        g.moveTo(left, segY - r);
        g.lineTo(left + r * 0.85, segY);
        g.lineTo(left, segY + r);
        g.lineTo(left - r * 0.85, segY);
        g.closePath();
        g.fillPath();
        g.strokePath();
        g.fillStyle(8054015, 0.55 * f);
        g.fillCircle(left + r * 0.4, segY - r * 0.35, r * 0.32);
      }
      if (s.frostLevel >= 18 && !this.draggingTorch) {
        const p = 0.5 + 0.5 * Math.sin(this.timeAcc * 7);
        g.lineStyle(3, 16760381, 0.45 + p * 0.55);
        g.strokeCircle(dockX, dockY, 44 * compScale + p * 8);
      }
      if (this.draggingTorch) {
        const nozzleX = this.torchSprite.x + 68 * compScale;
        const nozzleY = this.torchSprite.y - 10 * compScale;
        const flicker = 0.85 + Math.random() * 0.35;
        const flameLen = (this.sim.hasUpgrade("turbo_defrost") ? 68 : 48) * flicker;
        g.fillStyle(16739115, 0.72);
        g.fillTriangle(nozzleX, nozzleY - 8, nozzleX, nozzleY + 8, nozzleX + flameLen, nozzleY);
        g.fillStyle(16769385, 0.9);
        g.fillTriangle(nozzleX, nozzleY - 4, nozzleX, nozzleY + 4, nozzleX + flameLen * 0.62, nozzleY);
      }
      for (const p of this.steamPuffs) {
        const t = p.life / p.maxLife;
        g.fillStyle(p.color, (1 - t) * 0.75);
        g.fillCircle(p.x, p.y, p.radius * (0.7 + t * 0.9));
      }
    }
    drawFanBlades(g, x, y, radius, angle, color) {
      g.lineStyle(3.5, color, 0.55);
      for (let i = 0; i < 4; i++) {
        const a = angle + i * Math.PI / 2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
        g.strokePath();
      }
      g.fillStyle(color, 0.7);
      g.fillCircle(x, y, 4);
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/content.ts
  var WEATHER_WAVES = [
    {
      id: 1,
      name: "Mild Morning",
      kind: "mild",
      outdoorTempC: 26,
      outdoorSwingC: 1,
      targetIndoorC: 21,
      durationSec: 45,
      hint: "Gentle outdoor warmth. Keep Compressor & Valve balanced for 3.5+ COP!"
    },
    {
      id: 2,
      name: "Sunny Afternoon",
      kind: "sunny",
      outdoorTempC: 33,
      outdoorSwingC: 2,
      targetIndoorC: 21,
      durationSec: 50,
      hint: "Outdoor heat is rising! Boost Outdoor Condenser Fan to dump heat outside."
    },
    {
      id: 3,
      name: "Heat Wave Peak",
      kind: "heatwave",
      outdoorTempC: 40,
      outdoorSwingC: 2.5,
      targetIndoorC: 22,
      durationSec: 55,
      hint: "Scorching outside! Watch Compressor overheat\u2014high outdoor airflow is vital."
    },
    {
      id: 4,
      name: "Chilly Evening",
      kind: "chilly",
      outdoorTempC: 12,
      outdoorSwingC: 2,
      targetIndoorC: 21,
      durationSec: 50,
      hint: "Cool evening air! Ease off Compressor Pressure so the blue coil does not freeze."
    },
    {
      id: 5,
      name: "Frost Snap",
      kind: "frost",
      outdoorTempC: 4,
      outdoorSwingC: 2,
      targetIndoorC: 21,
      durationSec: 55,
      hint: "Freezing weather! Keep Indoor Fan up and sweep the Defrost Heater over any ice."
    },
    {
      id: 6,
      name: "Storm Front",
      kind: "storm",
      outdoorTempC: 28,
      outdoorSwingC: 11,
      targetIndoorC: 21,
      durationSec: 60,
      hint: "Wild temperature swings! Rebalance pressure, valve, and fans as the front passes."
    }
  ];
  var TUTORIAL_STEPS = [
    {
      id: 0,
      title: "Step 1 of 5 \u2022 Meet the Closed Loop",
      text: "Refrigerant flows in a circle: Cold Evaporator (left) soaks up room heat, Compressor (top) squeezes it hot, Condenser (right) dumps heat outside, and Expansion Valve (bottom) drops the pressure back to icy mist!",
      highlight: "all"
    },
    {
      id: 1,
      title: "Step 2 of 5 \u2022 Compressor & Condenser",
      text: "Try nudging Compressor Pressure (bottom-left slider). Higher pressure pushes hot red vapor to the Condenser. Keep Outdoor Cond Fan spinning so it releases heat without overheating!",
      highlight: "compressor"
    },
    {
      id: 2,
      title: "Step 3 of 5 \u2022 Expansion Valve Throttling",
      text: "The brass Expansion Valve squeezes liquid into low-pressure mist so it boils cold in the Evaporator. Too closed (<35%) freezes the coil; too open (>80%) loses cooling power!",
      highlight: "valve"
    },
    {
      id: 3,
      title: "Step 4 of 5 \u2022 Aim for 300\u2013400% Efficiency (COP 3.0+)",
      text: "Watch the top-left COP readout! Because boiling refrigerant moves heat instead of making it, a balanced loop hits COP 3.0 to 4.0+ (300\u2013400% efficiency) and earns Green Energy Points (GP)!",
      highlight: "evaporator"
    },
    {
      id: 4,
      title: "Step 5 of 5 \u2022 Defrost Heater & Upgrades",
      text: "If frost builds on the blue Evaporator pipes, grab the yellow Defrost Heater (or tap the orange Defrost button) and sweep it across the ice! Spend GP in Upgrades to improve your lab.",
      highlight: "defrost"
    }
  ];
  var CONCEPTS = {
    latent_heat: {
      id: "latent_heat",
      title: "Latent Heat & Phase Change",
      body: 'When cold liquid refrigerant boils into gas inside the Evaporator, it absorbs a HUGE amount of hidden "latent" heat from indoor air\u2014just like sweat evaporating cools your skin! Then in the Condenser, turning gas back into liquid releases all that heat outdoors.',
      realWorld: "Real-World HVAC: Every refrigerator, home air conditioner, and heat pump uses this exact phase-change trick to pump heat uphill from cool rooms to hot outdoors."
    },
    cop: {
      id: "cop",
      title: "Coefficient of Performance (COP)",
      body: "COP compares how much heat you move to how much electricity you spend. A COP of 3.5 means 350% efficiency: for every 1 unit of electricity powering the compressor and fans, your loop moves 3.5 units of heat!",
      realWorld: "Real-World HVAC: Modern heat pumps achieve COP 3.0\u20134.5, making them 3 to 4 times more efficient than electric space heaters (which max out at COP 1.0)."
    },
    coil_frost: {
      id: "coil_frost",
      title: "Why Evaporator Coils Freeze",
      body: "If the Expansion Valve is pinched too tight or Indoor Fan airflow is too low, the Evaporator drops below 0\xB0C (32\xB0F). Moisture from the air freezes right onto the copper pipes! Ice acts like a blanket, blocking heat transfer.",
      realWorld: "Real-World HVAC: Dirty air filters or low airflow cause home AC coils to ice over. Drag the Portable Defrost Heater across the frozen blue pipe sections to melt the ice!"
    },
    overheat: {
      id: "overheat",
      title: "Compressor & Condenser Overheat",
      body: "Squeezing vapor to very high pressure creates intense heat. If the Outdoor Condenser Fan is too slow\u2014especially during a Heat Wave\u2014heat gets trapped in the red pipes and stresses the Compressor motor!",
      realWorld: "Real-World HVAC: Outdoor AC units need clear airflow and clean fins so the condenser fan can reject heat safely on 100\xB0F summer days."
    },
    weather_wave: {
      id: "weather_wave",
      title: "Adapting to Shifting Weather",
      body: "Outdoor temperature directly affects how hard your heat pump must work. Hotter outside air means the Condenser needs more airflow and pressure; chilly weather means lower pressure and careful frost prevention.",
      realWorld: "Real-World HVAC: Smart thermostats and variable-speed heat pumps continuously adjust compressor speed and valve opening as outdoor weather changes."
    },
    upgrades: {
      id: "upgrades",
      title: "Green Energy HVAC Upgrades",
      body: "Running at high COP (3.0+) earns Green Energy Points (GP). Spend GP in the Upgrades menu to install real engineering hardware like Inverter Compressors, Finned Copper Coils, and Smart Expansion Valves!",
      realWorld: "Real-World HVAC: Upgrading older single-speed HVAC units to inverter-driven coils cuts building energy use by 30\u201350%."
    }
  };
  var UPGRADES = [
    {
      id: "var_fans",
      name: "Variable-Speed EC Fans",
      cost: 25,
      shortEffect: "+25% coil airflow effectiveness & lower fan power draw.",
      realWorldNote: "Electronically commutated (EC) motors adjust fan RPM smoothly to save watts."
    },
    {
      id: "turbo_defrost",
      name: "Ceramic Turbo Defroster",
      cost: 30,
      shortEffect: "Portable Defrost Heater melts coil ice 2x faster with a wider sweep.",
      realWorldNote: "Quick defrost cycles restore heat-exchanger airflow with minimal downtime."
    },
    {
      id: "finned_coils",
      name: "Micro-Finned Copper Coils",
      cost: 35,
      shortEffect: "+22% heat transfer on both coils for higher COP.",
      realWorldNote: "Extra surface area lets refrigerant boil and condense at gentler temperatures."
    },
    {
      id: "smart_eev",
      name: "Smart Expansion Valve (EEV)",
      cost: 45,
      shortEffect: "Wider sweet spot for throttling & +20% frost safety margin.",
      realWorldNote: "Electronic Expansion Valves use sensors to meter exact superheat automatically."
    },
    {
      id: "anti_frost",
      name: "Hydrophilic Coil Coating",
      cost: 50,
      shortEffect: "Slows ice buildup by 40% during cold weather waves.",
      realWorldNote: "Special coatings shed water droplets before they can freeze into thick frost."
    },
    {
      id: "inverter_comp",
      name: "Inverter Scroll Compressor",
      cost: 55,
      shortEffect: "-22% compressor electricity & +25% overheat protection.",
      realWorldNote: "Variable-frequency scroll compressors run smoothly at peak efficiency."
    }
  ];

  // src/sim/thermoSim.ts
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  var ThermoSim = class extends eventemitter3_default {
    state;
    waveElapsed = 0;
    gpAccum = 0;
    scoreAccum = 0;
    seenConcepts = /* @__PURE__ */ new Set();
    copHighTimer = 0;
    frostAlertCooldown = 0;
    overheatAlertCooldown = 0;
    constructor(highScore = 0) {
      super();
      this.state = this.createInitialState(highScore);
    }
    createInitialState(highScore) {
      const firstWave = WEATHER_WAVES[0];
      return {
        controls: {
          compressorPressure: 55,
          valveOpening: 58,
          evapFan: 62,
          condFan: 62
        },
        outdoorTempC: firstWave.outdoorTempC,
        indoorTempC: 22,
        targetIndoorC: firstWave.targetIndoorC,
        evapTempC: 5.5,
        condTempC: 41,
        highPressureBar: 16.5,
        lowPressureBar: 4.8,
        flowRate: 1,
        coolingPowerKw: 4.2,
        electricalPowerKw: 1.15,
        cop: 3.65,
        frostSegments: [0, 0, 0, 0],
        frostLevel: 0,
        overheatLevel: 0,
        systemStress: 0,
        waveIndex: 0,
        waveNumber: 1,
        waveTimeLeft: firstWave.durationSec,
        waveName: firstWave.name,
        weatherKind: firstWave.kind,
        greenPoints: 0,
        score: 0,
        highScore,
        ownedUpgrades: [],
        isDefrosting: false,
        failureReason: ""
      };
    }
    reset(preserveHighScore = true) {
      const hs = preserveHighScore ? Math.max(this.state.highScore, Math.floor(this.state.score)) : 0;
      this.state = this.createInitialState(hs);
      this.waveElapsed = 0;
      this.gpAccum = 0;
      this.scoreAccum = 0;
      this.copHighTimer = 0;
      this.frostAlertCooldown = 0;
      this.overheatAlertCooldown = 0;
      this.emit("stateUpdated", this.state);
    }
    hasUpgrade(id) {
      return this.state.ownedUpgrades.includes(id);
    }
    setControls(partial) {
      const c = this.state.controls;
      if (typeof partial.compressorPressure === "number") {
        c.compressorPressure = clamp(partial.compressorPressure, 15, 100);
      }
      if (typeof partial.valveOpening === "number") {
        c.valveOpening = clamp(partial.valveOpening, 15, 100);
      }
      if (typeof partial.evapFan === "number") {
        c.evapFan = clamp(partial.evapFan, 15, 100);
      }
      if (typeof partial.condFan === "number") {
        c.condFan = clamp(partial.condFan, 15, 100);
      }
    }
    buyUpgrade(id) {
      const def = UPGRADES.find((u) => u.id === id);
      if (!def) return false;
      if (this.hasUpgrade(id)) return false;
      if (this.state.greenPoints < def.cost) return false;
      this.state.greenPoints -= def.cost;
      this.state.ownedUpgrades.push(id);
      this.emit("upgradeBought", def);
      return true;
    }
    applyDefrost(segmentIndex, dt) {
      if (segmentIndex < 0 || segmentIndex > 3) return 0;
      const before = this.state.frostSegments[segmentIndex];
      if (before <= 1e-3) return 0;
      const rate = this.hasUpgrade("turbo_defrost") ? 0.95 : 0.52;
      const melted = Math.min(before, rate * dt);
      this.state.frostSegments[segmentIndex] = Math.max(0, before - melted);
      this.state.isDefrosting = true;
      const avgAfter = (this.state.frostSegments[0] + this.state.frostSegments[1] + this.state.frostSegments[2] + this.state.frostSegments[3]) / 4;
      if (before > 0.25 && avgAfter < 0.08) {
        this.emit("defrostComplete");
      }
      return melted;
    }
    triggerFrostForDemo() {
      this.state.frostSegments = [0.65, 0.72, 0.58, 0.62];
      this.state.frostLevel = 64;
    }
    markConceptSeen(id) {
      this.seenConcepts.add(id);
    }
    maybeTriggerConcept(id) {
      if (!this.seenConcepts.has(id)) {
        this.seenConcepts.add(id);
        this.emit("conceptTrigger", id);
      }
    }
    step(dt, isTutorialActive = false) {
      const s = this.state;
      const clampedDt = clamp(dt, 0, 0.1);
      if (clampedDt <= 0) return;
      const waveDef = WEATHER_WAVES[s.waveIndex % WEATHER_WAVES.length];
      const cycleNum = Math.floor(s.waveIndex / WEATHER_WAVES.length);
      if (!isTutorialActive) {
        this.waveElapsed += clampedDt;
        s.waveTimeLeft = Math.max(0, waveDef.durationSec - this.waveElapsed);
        if (s.waveTimeLeft <= 0) {
          s.waveIndex += 1;
          s.waveNumber = s.waveIndex + 1;
          this.waveElapsed = 0;
          const nextWave = WEATHER_WAVES[s.waveIndex % WEATHER_WAVES.length];
          s.waveName = nextWave.name;
          s.weatherKind = nextWave.kind;
          s.targetIndoorC = nextWave.targetIndoorC;
          s.waveTimeLeft = nextWave.durationSec;
          s.greenPoints += 15;
          s.score += 250;
          s.highScore = Math.max(s.highScore, Math.floor(s.score));
          this.emit("waveChanged", nextWave, s.waveNumber);
          if (s.waveNumber === 2) {
            this.maybeTriggerConcept("weather_wave");
          }
        }
      }
      const currentWave = WEATHER_WAVES[s.waveIndex % WEATHER_WAVES.length];
      const swing = Math.sin(this.waveElapsed / Math.max(10, currentWave.durationSec) * Math.PI * 2) * currentWave.outdoorSwingC;
      const targetOut = currentWave.outdoorTempC + swing + cycleNum * 1.5;
      s.outdoorTempC += (targetOut - s.outdoorTempC) * clamp(clampedDt * 1.5, 0, 1);
      const fanBonus = this.hasUpgrade("var_fans") ? 1.25 : 1;
      const fanPowerMult = this.hasUpgrade("var_fans") ? 0.78 : 1;
      const coilBonus = this.hasUpgrade("finned_coils") ? 1.22 : 1;
      const eevBonus = this.hasUpgrade("smart_eev") ? 1 : 0;
      const frostSlow = this.hasUpgrade("anti_frost") ? 0.6 : 1;
      const invPowerMult = this.hasUpgrade("inverter_comp") ? 0.78 : 1;
      const invOverheatBonus = this.hasUpgrade("inverter_comp") ? 7 : 0;
      const comp = s.controls.compressorPressure / 100;
      const valve = s.controls.valveOpening / 100;
      const evapF = s.controls.evapFan / 100 * fanBonus;
      const condF = s.controls.condFan / 100 * fanBonus;
      const targetHighBar = 9 + comp * 19.5 - (valve - 0.5) * 3;
      const targetLowBar = 1.6 + valve * 6.2 - comp * 1.6 + eevBonus * 0.45;
      s.highPressureBar += (clamp(targetHighBar, 7, 30) - s.highPressureBar) * clamp(clampedDt * 3, 0, 1);
      s.lowPressureBar += (clamp(targetLowBar, 1, 9.5) - s.lowPressureBar) * clamp(clampedDt * 3, 0, 1);
      const pressureDiff = Math.max(1.5, s.highPressureBar - s.lowPressureBar);
      const targetFlow = clamp(0.25 + (comp * 0.85 + valve * 0.7) * Math.sqrt(pressureDiff / 12), 0.2, 2.2);
      s.flowRate += (targetFlow - s.flowRate) * clamp(clampedDt * 3.5, 0, 1);
      const avgFrost = (s.frostSegments[0] + s.frostSegments[1] + s.frostSegments[2] + s.frostSegments[3]) / 4;
      s.frostLevel = clamp(avgFrost * 100, 0, 100);
      const outdoorColdFactor = clamp((20 - s.outdoorTempC) * 0.22, -2.5, 6.5);
      const targetEvapTemp = -10.5 + valve * 19 - comp * 9 + evapF * 9.5 + (s.indoorTempC - 21) * 0.45 - outdoorColdFactor + eevBonus * 2.4;
      s.evapTempC += (clamp(targetEvapTemp, -18, 22) - s.evapTempC) * clamp(clampedDt * 2.2, 0, 1);
      const targetCondTemp = s.outdoorTempC + 10 + comp * 31 - condF * 19.5 - (coilBonus - 1) * 14;
      s.condTempC += (clamp(targetCondTemp, s.outdoorTempC + 2, 82) - s.condTempC) * clamp(clampedDt * 2.2, 0, 1);
      if (s.evapTempC < 0) {
        const freezeRate = clamp(-s.evapTempC * 0.015 * frostSlow, 5e-3, 0.14);
        for (let i = 0; i < 4; i++) {
          const segFactor = 0.85 + i % 2 * 0.3;
          s.frostSegments[i] = clamp(s.frostSegments[i] + freezeRate * segFactor * clampedDt, 0, 1);
        }
      } else if (s.evapTempC > 1.5) {
        const thawRate = clamp((s.evapTempC - 1.5) * 0.018 * evapF, 0.01, 0.16);
        for (let i = 0; i < 4; i++) {
          s.frostSegments[i] = clamp(s.frostSegments[i] - thawRate * clampedDt, 0, 1);
        }
      }
      const updatedFrost = (s.frostSegments[0] + s.frostSegments[1] + s.frostSegments[2] + s.frostSegments[3]) / 4;
      s.frostLevel = clamp(updatedFrost * 100, 0, 100);
      const valveCenter = 0.56;
      const valveSpread = eevBonus > 0 ? 0.36 : 0.27;
      const valveQuality = Math.exp(-Math.pow((valve - valveCenter) / valveSpread, 2));
      const frostPenalty = 1 - updatedFrost * 0.72;
      const heatRejectEff = clamp(1 - Math.max(0, s.condTempC - 50) * 0.022, 0.35, 1.05);
      const rawCoolingKw = (1.8 + s.flowRate * 2.4 * (0.45 + 0.65 * valveQuality)) * (0.6 + 0.45 * clamp(evapF, 0.2, 1.3)) * coilBonus * frostPenalty * heatRejectEff;
      s.coolingPowerKw = clamp(rawCoolingKw, 0.3, 9.5);
      const compPower = (0.35 + Math.pow(comp, 1.45) * 1.18 + Math.max(0, s.condTempC - 48) * 0.018) * invPowerMult;
      const fanPower = (0.08 + s.controls.evapFan / 100 * 0.14 + s.controls.condFan / 100 * 0.14) * fanPowerMult;
      s.electricalPowerKw = clamp(compPower + fanPower, 0.35, 3.2);
      const targetCop = clamp(s.coolingPowerKw / s.electricalPowerKw, 0.5, 5.2);
      s.cop += (targetCop - s.cop) * clamp(clampedDt * 4, 0, 1);
      const buildingHeatLeak = (s.outdoorTempC - s.indoorTempC) * 0.045;
      const desiredDelta = s.targetIndoorC - s.indoorTempC;
      const thermalControl = s.outdoorTempC >= s.targetIndoorC ? -(s.coolingPowerKw - 2.6) * 0.12 : Math.sign(desiredDelta) * Math.min(Math.abs(desiredDelta) * 0.25, s.coolingPowerKw * 0.08);
      s.indoorTempC = clamp(s.indoorTempC + (buildingHeatLeak + thermalControl) * clampedDt, 12, 34);
      const overheatThresh = 54 + invOverheatBonus;
      const targetOverheat = clamp((s.condTempC - overheatThresh) / 18 * 100, 0, 100);
      s.overheatLevel += (targetOverheat - s.overheatLevel) * clamp(clampedDt * 2.5, 0, 1);
      let stressDelta = -3.8;
      if (s.overheatLevel > 35) {
        stressDelta = (s.overheatLevel - 30) * 0.16;
      }
      if (s.frostLevel > 55) {
        stressDelta = Math.max(stressDelta, (s.frostLevel - 50) * 0.14);
      }
      if (isTutorialActive) {
        stressDelta = Math.min(stressDelta, 0);
      }
      s.systemStress = clamp(s.systemStress + stressDelta * clampedDt, 0, 100);
      this.frostAlertCooldown = Math.max(0, this.frostAlertCooldown - clampedDt);
      this.overheatAlertCooldown = Math.max(0, this.overheatAlertCooldown - clampedDt);
      if (s.frostLevel >= 22 && this.frostAlertCooldown <= 0) {
        this.frostAlertCooldown = 6;
        this.emit("frostWarning", s.frostLevel);
        if (!isTutorialActive) {
          this.maybeTriggerConcept("coil_frost");
        }
      }
      if (s.overheatLevel >= 35 && this.overheatAlertCooldown <= 0) {
        this.overheatAlertCooldown = 6;
        this.emit("overheatWarning", s.overheatLevel);
        if (!isTutorialActive) {
          this.maybeTriggerConcept("overheat");
        }
      }
      if (!isTutorialActive) {
        if (s.cop >= 2.9 && s.frostLevel < 35 && s.overheatLevel < 35) {
          this.copHighTimer += clampedDt;
          const rate = s.cop >= 3.6 ? 2.4 : 1.4;
          this.gpAccum += rate * clampedDt;
          this.scoreAccum += s.cop * 16 * clampedDt;
          if (this.gpAccum >= 1) {
            const gained = Math.floor(this.gpAccum);
            this.gpAccum -= gained;
            s.greenPoints += gained;
            if (s.greenPoints >= 25) {
              this.maybeTriggerConcept("upgrades");
            }
          }
          if (this.scoreAccum >= 1) {
            const pts = Math.floor(this.scoreAccum);
            this.scoreAccum -= pts;
            s.score += pts;
            if (s.score > s.highScore) {
              s.highScore = Math.floor(s.score);
            }
          }
          if (this.copHighTimer > 6) {
            this.maybeTriggerConcept("cop");
          }
        } else {
          this.scoreAccum += Math.max(0, s.cop * 3 * clampedDt);
          if (this.scoreAccum >= 1) {
            const pts = Math.floor(this.scoreAccum);
            this.scoreAccum -= pts;
            s.score += pts;
          }
        }
      }
      if (s.systemStress >= 100 && !isTutorialActive) {
        s.failureReason = s.overheatLevel >= s.frostLevel ? "High-pressure overheat tripped the compressor safety switch! Next time, boost the Outdoor Condenser Fan or ease Compressor Pressure." : "Severe evaporator coil freezing blocked refrigerant flow! Next time, sweep the Defrost Heater over the ice and raise the Expansion Valve or Indoor Fan.";
        this.emit("gameOver", s.failureReason);
      }
      s.isDefrosting = false;
    }
  };

  // src/ui/HudController.ts
  var HudController = class extends eventemitter3_default {
    sim;
    audio;
    // Cached DOM nodes
    topHud = document.getElementById("top-hud");
    controlDeck = document.getElementById("control-deck");
    titleOverlay = document.getElementById("title-overlay");
    titleHighScore = document.getElementById("title-highscore");
    btnStart = document.getElementById("btn-start");
    hudCop = document.getElementById("hud-cop");
    hudIndoor = document.getElementById("hud-indoor");
    hudWaveName = document.getElementById("hud-wave-name");
    hudOutdoor = document.getElementById("hud-outdoor");
    hudStressBar = document.getElementById("hud-stress-bar");
    hudGp = document.getElementById("hud-gp");
    btnUpgrades = document.getElementById("btn-upgrades");
    btnGlossary = document.getElementById("btn-glossary");
    btnMute = document.getElementById("btn-mute");
    sliderComp = document.getElementById("slider-comp");
    sliderValve = document.getElementById("slider-valve");
    sliderEvapFan = document.getElementById("slider-evap-fan");
    sliderCondFan = document.getElementById("slider-cond-fan");
    valComp = document.getElementById("val-comp");
    valValve = document.getElementById("val-valve");
    valEvapFan = document.getElementById("val-evap-fan");
    valCondFan = document.getElementById("val-cond-fan");
    btnDefrost = document.getElementById("btn-defrost");
    defrostStatus = document.getElementById("defrost-status");
    tutBanner = document.getElementById("tutorial-banner");
    tutStepTag = document.getElementById("tut-step-tag");
    tutText = document.getElementById("tut-text");
    btnTutSkip = document.getElementById("btn-tut-skip");
    btnTutNext = document.getElementById("btn-tut-next");
    alertStrip = document.getElementById("alert-strip");
    conceptModal = document.getElementById("concept-modal");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptRealWorld = document.getElementById("concept-realworld");
    btnConceptClose = document.getElementById("btn-concept-close");
    upgradesModal = document.getElementById("upgrades-modal");
    modalGpCount = document.getElementById("modal-gp-count");
    upgradeGrid = document.getElementById("upgrade-grid");
    btnUpgradesClose = document.getElementById("btn-upgrades-close");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    btnGlossaryClose = document.getElementById("btn-glossary-close");
    gameoverModal = document.getElementById("gameover-modal");
    gameoverReason = document.getElementById("gameover-reason");
    goScore = document.getElementById("go-score");
    goWave = document.getElementById("go-wave");
    btnRestart = document.getElementById("btn-restart");
    tutorialStepIndex = -1;
    modalOpen = false;
    defrostModeActive = false;
    constructor(sim, audio) {
      super();
      this.sim = sim;
      this.audio = audio;
      this.bindEvents();
      this.populateGlossary();
      this.syncSlidersFromSim();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("chime");
        this.emit("startGame");
      });
      this.btnRestart.addEventListener("click", () => {
        this.audio.playSfx("chime");
        this.gameoverModal.classList.add("hidden");
        this.modalOpen = false;
        this.emit("restartGame");
      });
      const onSlider = (input, labelEl, key, sfx) => {
        input.addEventListener("input", () => {
          const val = Number(input.value);
          labelEl.textContent = `${val}%`;
          this.sim.setControls({ [key]: val });
          this.audio.playSfx(sfx, { volume: 0.35, minGapMs: 120 });
        });
      };
      onSlider(this.sliderComp, this.valComp, "compressorPressure", "click");
      onSlider(this.sliderValve, this.valValve, "valveOpening", "valve");
      onSlider(this.sliderEvapFan, this.valEvapFan, "evapFan", "click");
      onSlider(this.sliderCondFan, this.valCondFan, "condFan", "click");
      this.btnDefrost.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.setDefrostMode(!this.defrostModeActive);
        this.emit("defrostToggle", this.defrostModeActive);
      });
      this.btnTutNext.addEventListener("click", () => {
        this.audio.playSfx("chime", { volume: 0.5 });
        if (this.tutorialStepIndex < TUTORIAL_STEPS.length - 1) {
          this.setTutorialStep(this.tutorialStepIndex + 1);
        } else {
          this.finishTutorial();
        }
      });
      this.btnTutSkip.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.finishTutorial();
      });
      this.btnConceptClose.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.conceptModal.classList.add("hidden");
        this.modalOpen = false;
        this.emit("modalChanged", false);
      });
      this.btnUpgrades.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.openUpgrades();
      });
      this.btnUpgradesClose.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.upgradesModal.classList.add("hidden");
        this.modalOpen = false;
        this.emit("modalChanged", false);
      });
      this.btnGlossary.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.glossaryModal.classList.remove("hidden");
        this.modalOpen = true;
        this.emit("modalChanged", true);
      });
      this.btnGlossaryClose.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.glossaryModal.classList.add("hidden");
        this.modalOpen = false;
        this.emit("modalChanged", false);
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "Muted" : "SFX On";
      });
      document.getElementById("pill-cop")?.addEventListener("click", () => {
        this.showConcept("cop");
      });
    }
    setHighScoreDisplay(hs) {
      this.titleHighScore.textContent = `Best Efficiency Score: ${Math.floor(hs)}`;
    }
    showTitle() {
      this.titleOverlay.classList.remove("hidden");
      this.topHud.classList.add("hidden");
      this.controlDeck.classList.add("hidden");
      this.tutBanner.classList.add("hidden");
      this.alertStrip.classList.add("hidden");
      this.gameoverModal.classList.add("hidden");
    }
    showPlaying(runTutorial) {
      this.titleOverlay.classList.add("hidden");
      this.gameoverModal.classList.add("hidden");
      this.topHud.classList.remove("hidden");
      this.controlDeck.classList.remove("hidden");
      this.syncSlidersFromSim();
      if (runTutorial) {
        this.setTutorialStep(0);
      } else {
        this.finishTutorial();
      }
    }
    showGameOver(reason, score, wavesCleared) {
      this.gameoverReason.textContent = reason;
      this.goScore.textContent = `Score: ${Math.floor(score)}`;
      this.goWave.textContent = `Waves Cleared: ${Math.max(0, wavesCleared)}`;
      this.gameoverModal.classList.remove("hidden");
      this.modalOpen = true;
    }
    setTutorialStep(idx) {
      this.tutorialStepIndex = idx;
      const step = TUTORIAL_STEPS[idx];
      if (!step) {
        this.finishTutorial();
        return;
      }
      this.tutStepTag.textContent = step.title;
      this.tutText.textContent = step.text;
      this.btnTutNext.textContent = idx === TUTORIAL_STEPS.length - 1 ? "Start Shift!" : "Next";
      this.tutBanner.classList.remove("hidden");
      this.emit("tutorialHighlight", step.highlight ?? null);
    }
    finishTutorial() {
      this.tutorialStepIndex = -1;
      this.tutBanner.classList.add("hidden");
      this.emit("tutorialHighlight", null);
      this.emit("tutorialDone");
    }
    isTutorialActive() {
      return this.tutorialStepIndex >= 0;
    }
    showConcept(conceptId) {
      const def = CONCEPTS[conceptId];
      if (!def) return;
      if (this.modalOpen) return;
      this.conceptTitle.textContent = def.title;
      this.conceptBody.textContent = def.body;
      this.conceptRealWorld.innerHTML = `<strong>Real-World Connection</strong>${def.realWorld.replace(/^Real-World HVAC:\s*/, "")}`;
      this.conceptModal.classList.remove("hidden");
      this.modalOpen = true;
      this.audio.playSfx("chime", { volume: 0.45 });
      this.emit("modalChanged", true);
    }
    setDefrostMode(active) {
      this.defrostModeActive = active;
      this.btnDefrost.classList.toggle("active", active);
      this.defrostStatus.textContent = active ? "Sweep Ice Now!" : "Drag on Ice";
    }
    syncSlidersFromSim() {
      const c = this.sim.state.controls;
      this.sliderComp.value = String(Math.round(c.compressorPressure));
      this.valComp.textContent = `${Math.round(c.compressorPressure)}%`;
      this.sliderValve.value = String(Math.round(c.valveOpening));
      this.valValve.textContent = `${Math.round(c.valveOpening)}%`;
      this.sliderEvapFan.value = String(Math.round(c.evapFan));
      this.valEvapFan.textContent = `${Math.round(c.evapFan)}%`;
      this.sliderCondFan.value = String(Math.round(c.condFan));
      this.valCondFan.textContent = `${Math.round(c.condFan)}%`;
    }
    openUpgrades() {
      this.renderUpgrades();
      this.upgradesModal.classList.remove("hidden");
      this.modalOpen = true;
      this.emit("modalChanged", true);
    }
    renderUpgrades() {
      const s = this.sim.state;
      this.modalGpCount.textContent = `${s.greenPoints} GP`;
      this.upgradeGrid.innerHTML = "";
      for (const upg of UPGRADES) {
        const owned = this.sim.hasUpgrade(upg.id);
        const canAfford = s.greenPoints >= upg.cost;
        const card = document.createElement("div");
        card.className = `upgrade-item${owned ? " owned" : ""}`;
        card.innerHTML = `
        <div>
          <div class="upg-title">${upg.name}</div>
          <div class="upg-desc" style="margin-top:4px;">${upg.shortEffect}</div>
          <div class="upg-desc" style="margin-top:4px; color:#86e5b8; font-size:12px;">${upg.realWorldNote}</div>
        </div>
      `;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "upg-buy-btn";
        if (owned) {
          btn.textContent = "Installed";
          btn.disabled = true;
        } else {
          btn.textContent = `Install (${upg.cost} GP)`;
          btn.disabled = !canAfford;
          btn.addEventListener("click", () => {
            if (this.sim.buyUpgrade(upg.id)) {
              this.audio.playSfx("upgrade");
              this.renderUpgrades();
            }
          });
        }
        card.appendChild(btn);
        this.upgradeGrid.appendChild(card);
      }
    }
    populateGlossary() {
      this.glossaryList.innerHTML = "";
      for (const def of Object.values(CONCEPTS)) {
        const item = document.createElement("div");
        item.className = "glossary-item";
        item.innerHTML = `<h4>${def.title}</h4><p>${def.body}</p>`;
        this.glossaryList.appendChild(item);
      }
    }
    update(s) {
      const effPct = Math.round(s.cop * 100);
      this.hudCop.textContent = `${s.cop.toFixed(1)} (${effPct}%)`;
      this.hudCop.classList.remove("cop-good", "cop-ok", "cop-bad");
      if (s.cop >= 3) {
        this.hudCop.classList.add("cop-good");
      } else if (s.cop >= 2.1) {
        this.hudCop.classList.add("cop-ok");
      } else {
        this.hudCop.classList.add("cop-bad");
      }
      this.hudIndoor.textContent = `${s.indoorTempC.toFixed(1)}\xB0C / ${s.targetIndoorC}\xB0C`;
      this.hudWaveName.textContent = `Wave ${s.waveNumber}: ${s.waveName}`;
      this.hudOutdoor.textContent = `Out: ${Math.round(s.outdoorTempC)}\xB0C \u2022 ${Math.ceil(s.waveTimeLeft)}s`;
      this.hudGp.textContent = `${s.greenPoints} GP`;
      this.hudStressBar.style.width = `${Math.round(s.systemStress)}%`;
      if (s.systemStress > 70) {
        this.hudStressBar.style.backgroundColor = "#ff4f64";
      } else if (s.systemStress > 35) {
        this.hudStressBar.style.backgroundColor = "#ffbe3d";
      } else {
        this.hudStressBar.style.backgroundColor = "#3be895";
      }
      const isFreezing = s.frostLevel >= 18;
      const isOverheating = s.overheatLevel >= 35;
      this.btnDefrost.classList.toggle("urgent", isFreezing);
      if (!this.isTutorialActive()) {
        if (isFreezing) {
          this.alertStrip.textContent = `Evaporator Freezing (${Math.round(s.frostLevel)}%)! Sweep the Defrost Heater over the blue coil!`;
          this.alertStrip.classList.remove("hidden");
        } else if (isOverheating) {
          this.alertStrip.textContent = `Compressor Overheating (${Math.round(s.condTempC)}\xB0C)! Boost Outdoor Fan or lower Pressure!`;
          this.alertStrip.classList.remove("hidden");
        } else {
          this.alertStrip.classList.add("hidden");
        }
      } else {
        this.alertStrip.classList.add("hidden");
      }
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const savedHigh = await loadState("high_score", 0);
    const highScore = Number.isFinite(savedHigh) ? savedHigh : 0;
    const sim = new ThermoSim(highScore);
    const audio = new LabAudio();
    void audio.preload();
    const hud = new HudController(sim, audio);
    hud.setHighScoreDisplay(highScore);
    const labScene = new LabScene();
    labScene.bindSystems(sim, audio);
    let screen = "title";
    let paused = false;
    let hasCompletedTutorialOnce = false;
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0b1627",
      render: {
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        antialias: true
      },
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      scene: [labScene]
    });
    game.events.once(import_phaser2.default.Core.Events.READY, () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          paused = true;
        });
        canvas.addEventListener("webglcontextrestored", () => {
          paused = false;
        });
      }
    });
    const startSession = (runTutorial) => {
      screen = "playing";
      paused = false;
      sim.reset(true);
      labScene.setPlaying(true);
      labScene.setPaused(false);
      hud.showPlaying(runTutorial);
      syncWindowGame();
    };
    hud.on("startGame", () => {
      startSession(!hasCompletedTutorialOnce);
    });
    hud.on("restartGame", () => {
      startSession(false);
    });
    hud.on("tutorialHighlight", (target) => {
      labScene.setHighlight(target);
    });
    hud.on("tutorialDone", () => {
      hasCompletedTutorialOnce = true;
      labScene.setHighlight(null);
      sim.markConceptSeen("latent_heat");
    });
    hud.on("modalChanged", (isOpen) => {
      paused = isOpen;
      labScene.setPaused(isOpen);
    });
    hud.on("defrostToggle", (active) => {
      labScene.setDefrostArmed(active);
    });
    sim.on("conceptTrigger", (conceptId) => {
      if (screen === "playing" && !hud.isTutorialActive()) {
        hud.showConcept(conceptId);
      }
    });
    sim.on("gameOver", (reason) => {
      if (screen !== "playing") return;
      screen = "gameover";
      paused = true;
      labScene.setPlaying(false);
      labScene.setPaused(true);
      audio.playSfx("alert");
      void saveState("high_score", Math.floor(sim.state.highScore));
      hud.setHighScoreDisplay(sim.state.highScore);
      hud.showGameOver(reason, sim.state.score, sim.state.waveNumber - 1);
      syncWindowGame();
    });
    sim.on("waveChanged", () => {
      void saveState("high_score", Math.floor(sim.state.highScore));
    });
    registerAutoSave(
      () => ({
        high_score: Math.floor(sim.state.highScore)
      }),
      { intervalMs: 12e3 }
    );
    const stepSimulation = (dtSec) => {
      if (screen === "playing" && !paused) {
        sim.step(dtSec, hud.isTutorialActive());
        hud.update(sim.state);
      }
      const avgFan = (sim.state.controls.evapFan + sim.state.controls.condFan) * 0.5;
      audio.updateMachineAmbience(
        sim.state.controls.compressorPressure,
        avgFan,
        screen === "playing" && !paused
      );
      syncWindowGame();
    };
    game.events.on(import_phaser2.default.Core.Events.STEP, (_time, deltaMs) => {
      stepSimulation(Math.min(deltaMs / 1e3, 0.05));
    });
    const pollGamepad = () => {
      if (screen === "playing" && !paused && navigator.getGamepads) {
        const pads = navigator.getGamepads();
        const pad = pads?.[0];
        if (pad) {
          const lx = Math.abs(pad.axes[0] ?? 0) > 0.2 ? pad.axes[0] : 0;
          const ly = Math.abs(pad.axes[1] ?? 0) > 0.2 ? pad.axes[1] : 0;
          const rx = Math.abs(pad.axes[2] ?? 0) > 0.2 ? pad.axes[2] : 0;
          const ry = Math.abs(pad.axes[3] ?? 0) > 0.2 ? pad.axes[3] : 0;
          if (lx || ly || rx || ry) {
            const c = sim.state.controls;
            sim.setControls({
              compressorPressure: c.compressorPressure - ly * 0.8,
              valveOpening: c.valveOpening + lx * 0.8,
              evapFan: c.evapFan - ry * 0.8,
              condFan: c.condFan + rx * 0.8
            });
            hud.syncSlidersFromSim();
          }
        }
      }
      requestAnimationFrame(pollGamepad);
    };
    requestAnimationFrame(pollGamepad);
    const syncWindowGame = () => {
      if (!window.game) return;
      window.game.state.screen = screen;
      window.game.state.score = Math.floor(sim.state.score);
      window.game.state.lives = Math.max(0, Math.round(100 - sim.state.systemStress));
      window.game.state.player = {
        cop: Number(sim.state.cop.toFixed(2)),
        greenPoints: sim.state.greenPoints,
        frostLevel: Math.round(sim.state.frostLevel),
        systemStress: Math.round(sim.state.systemStress),
        waveNumber: sim.state.waveNumber
      };
      window.game.state.thermo = sim.state;
    };
    window.game = {
      state: {
        screen: "title",
        score: 0,
        lives: 100,
        player: {
          cop: sim.state.cop,
          greenPoints: 0,
          frostLevel: 0,
          systemStress: 0,
          waveNumber: 1
        },
        thermo: sim.state
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          stepSimulation(stepDt);
        }
      },
      pause() {
        paused = true;
        labScene.setPaused(true);
      },
      resume() {
        paused = false;
        labScene.setPaused(false);
      },
      start() {
        startSession(false);
      },
      setControls(partial) {
        sim.setControls(partial);
        hud.syncSlidersFromSim();
      },
      triggerFrostTest() {
        sim.triggerFrostForDemo();
        hud.update(sim.state);
      }
    };
    hud.showTitle();
    syncWindowGame();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUFncDM4VC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvL2xhYkF1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvTGFiU2NlbmUudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvZGF0YS9jb250ZW50LnRzIiwgIi4uL3NyYy9zaW0vdGhlcm1vU2ltLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuL2F1ZGlvL2xhYkF1ZGlvJztcbmltcG9ydCB7IExhYlNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvTGFiU2NlbmUnO1xuaW1wb3J0IHsgVGhlcm1vU2ltIH0gZnJvbSAnLi9zaW0vdGhlcm1vU2ltJztcbmltcG9ydCB7IENvbnRyb2xJbnB1dHMsIFNjcmVlblN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgYnVuZGxlZCBPRkwgZm9udHMgYmVmb3JlIHJlbmRlcmluZyBjYW52YXMgbGFiZWxzXG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIG5vbi1mYXRhbFxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHNhdmVkSGlnaCA9IGF3YWl0IGxvYWRTdGF0ZTxudW1iZXI+KCdoaWdoX3Njb3JlJywgMCk7XG4gIGNvbnN0IGhpZ2hTY29yZSA9IE51bWJlci5pc0Zpbml0ZShzYXZlZEhpZ2gpID8gc2F2ZWRIaWdoIDogMDtcblxuICBjb25zdCBzaW0gPSBuZXcgVGhlcm1vU2ltKGhpZ2hTY29yZSk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHNpbSwgYXVkaW8pO1xuICBodWQuc2V0SGlnaFNjb3JlRGlzcGxheShoaWdoU2NvcmUpO1xuXG4gIGNvbnN0IGxhYlNjZW5lID0gbmV3IExhYlNjZW5lKCk7XG4gIGxhYlNjZW5lLmJpbmRTeXN0ZW1zKHNpbSwgYXVkaW8pO1xuXG4gIGxldCBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgbGV0IHBhdXNlZCA9IGZhbHNlO1xuICBsZXQgaGFzQ29tcGxldGVkVHV0b3JpYWxPbmNlID0gZmFsc2U7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGIxNjI3JyxcbiAgICByZW5kZXI6IHtcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICB9LFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHNjZW5lOiBbbGFiU2NlbmVdLFxuICB9KTtcblxuICAvLyBXaXJlIFdlYkdMIGNvbnRleHQgbG9zcyBzYWZlbHlcbiAgZ2FtZS5ldmVudHMub25jZShQaGFzZXIuQ29yZS5FdmVudHMuUkVBRFksICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgcGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0pO1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgICAgICBwYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgY29uc3Qgc3RhcnRTZXNzaW9uID0gKHJ1blR1dG9yaWFsOiBib29sZWFuKSA9PiB7XG4gICAgc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHBhdXNlZCA9IGZhbHNlO1xuICAgIHNpbS5yZXNldCh0cnVlKTtcbiAgICBsYWJTY2VuZS5zZXRQbGF5aW5nKHRydWUpO1xuICAgIGxhYlNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgaHVkLnNob3dQbGF5aW5nKHJ1blR1dG9yaWFsKTtcbiAgICBzeW5jV2luZG93R2FtZSgpO1xuICB9O1xuXG4gIGh1ZC5vbignc3RhcnRHYW1lJywgKCkgPT4ge1xuICAgIHN0YXJ0U2Vzc2lvbighaGFzQ29tcGxldGVkVHV0b3JpYWxPbmNlKTtcbiAgfSk7XG5cbiAgaHVkLm9uKCdyZXN0YXJ0R2FtZScsICgpID0+IHtcbiAgICBzdGFydFNlc3Npb24oZmFsc2UpO1xuICB9KTtcblxuICBodWQub24oJ3R1dG9yaWFsSGlnaGxpZ2h0JywgKHRhcmdldDogc3RyaW5nIHwgbnVsbCkgPT4ge1xuICAgIGxhYlNjZW5lLnNldEhpZ2hsaWdodCh0YXJnZXQpO1xuICB9KTtcblxuICBodWQub24oJ3R1dG9yaWFsRG9uZScsICgpID0+IHtcbiAgICBoYXNDb21wbGV0ZWRUdXRvcmlhbE9uY2UgPSB0cnVlO1xuICAgIGxhYlNjZW5lLnNldEhpZ2hsaWdodChudWxsKTtcbiAgICAvLyBTaG93IGZpcnN0IGNvcmUgY29uY2VwdCBwb3AtdXAgZ2VudGx5IGFmdGVyIGZpbmlzaGluZyB0dXRvcmlhbFxuICAgIHNpbS5tYXJrQ29uY2VwdFNlZW4oJ2xhdGVudF9oZWF0Jyk7XG4gIH0pO1xuXG4gIGh1ZC5vbignbW9kYWxDaGFuZ2VkJywgKGlzT3BlbjogYm9vbGVhbikgPT4ge1xuICAgIHBhdXNlZCA9IGlzT3BlbjtcbiAgICBsYWJTY2VuZS5zZXRQYXVzZWQoaXNPcGVuKTtcbiAgfSk7XG5cbiAgaHVkLm9uKCdkZWZyb3N0VG9nZ2xlJywgKGFjdGl2ZTogYm9vbGVhbikgPT4ge1xuICAgIGxhYlNjZW5lLnNldERlZnJvc3RBcm1lZChhY3RpdmUpO1xuICB9KTtcblxuICBzaW0ub24oJ2NvbmNlcHRUcmlnZ2VyJywgKGNvbmNlcHRJZDogc3RyaW5nKSA9PiB7XG4gICAgaWYgKHNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFodWQuaXNUdXRvcmlhbEFjdGl2ZSgpKSB7XG4gICAgICBodWQuc2hvd0NvbmNlcHQoY29uY2VwdElkKTtcbiAgICB9XG4gIH0pO1xuXG4gIHNpbS5vbignZ2FtZU92ZXInLCAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBzY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHBhdXNlZCA9IHRydWU7XG4gICAgbGFiU2NlbmUuc2V0UGxheWluZyhmYWxzZSk7XG4gICAgbGFiU2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIGF1ZGlvLnBsYXlTZngoJ2FsZXJ0Jyk7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ2hpZ2hfc2NvcmUnLCBNYXRoLmZsb29yKHNpbS5zdGF0ZS5oaWdoU2NvcmUpKTtcbiAgICBodWQuc2V0SGlnaFNjb3JlRGlzcGxheShzaW0uc3RhdGUuaGlnaFNjb3JlKTtcbiAgICBodWQuc2hvd0dhbWVPdmVyKHJlYXNvbiwgc2ltLnN0YXRlLnNjb3JlLCBzaW0uc3RhdGUud2F2ZU51bWJlciAtIDEpO1xuICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gIH0pO1xuXG4gIHNpbS5vbignd2F2ZUNoYW5nZWQnLCAoKSA9PiB7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ2hpZ2hfc2NvcmUnLCBNYXRoLmZsb29yKHNpbS5zdGF0ZS5oaWdoU2NvcmUpKTtcbiAgfSk7XG5cbiAgLy8gUGVyaW9kaWMgJiB0YWItY2xvc2UgYXV0b3NhdmUgb2YgbGlmZXRpbWUgaGlnaCBzY29yZVxuICByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+ICh7XG4gICAgICBoaWdoX3Njb3JlOiBNYXRoLmZsb29yKHNpbS5zdGF0ZS5oaWdoU2NvcmUpLFxuICAgIH0pLFxuICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfVxuICApO1xuXG4gIC8vIE1haW4gc2ltdWxhdGlvbiB0aWNrIGRyaXZlbiBieSBQaGFzZXIgc3RlcCBzbyBwYXVzZWQgY2xvY2sgJiB3aW5kb3cuZ2FtZS5zaW0gd29yayBjbGVhbmx5XG4gIGNvbnN0IHN0ZXBTaW11bGF0aW9uID0gKGR0U2VjOiBudW1iZXIpID0+IHtcbiAgICBpZiAoc2NyZWVuID09PSAncGxheWluZycgJiYgIXBhdXNlZCkge1xuICAgICAgc2ltLnN0ZXAoZHRTZWMsIGh1ZC5pc1R1dG9yaWFsQWN0aXZlKCkpO1xuICAgICAgaHVkLnVwZGF0ZShzaW0uc3RhdGUpO1xuICAgIH1cbiAgICBjb25zdCBhdmdGYW4gPSAoc2ltLnN0YXRlLmNvbnRyb2xzLmV2YXBGYW4gKyBzaW0uc3RhdGUuY29udHJvbHMuY29uZEZhbikgKiAwLjU7XG4gICAgYXVkaW8udXBkYXRlTWFjaGluZUFtYmllbmNlKFxuICAgICAgc2ltLnN0YXRlLmNvbnRyb2xzLmNvbXByZXNzb3JQcmVzc3VyZSxcbiAgICAgIGF2Z0ZhbixcbiAgICAgIHNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFwYXVzZWRcbiAgICApO1xuICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gIH07XG5cbiAgZ2FtZS5ldmVudHMub24oUGhhc2VyLkNvcmUuRXZlbnRzLlNURVAsIChfdGltZTogbnVtYmVyLCBkZWx0YU1zOiBudW1iZXIpID0+IHtcbiAgICBzdGVwU2ltdWxhdGlvbihNYXRoLm1pbihkZWx0YU1zIC8gMTAwMCwgMC4wNSkpO1xuICB9KTtcblxuICAvLyBIYXJkd2FyZSBHYW1lcGFkIHN1cHBvcnQgKGFkanVzdCBDb21wcmVzc29yIC8gVmFsdmUgd2l0aCBzdGlja3MsIHRyaWdnZXJzIGZvciBmYW5zKVxuICBjb25zdCBwb2xsR2FtZXBhZCA9ICgpID0+IHtcbiAgICBpZiAoc2NyZWVuID09PSAncGxheWluZycgJiYgIXBhdXNlZCAmJiBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMpIHtcbiAgICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICAgIGNvbnN0IHBhZCA9IHBhZHM/LlswXTtcbiAgICAgIGlmIChwYWQpIHtcbiAgICAgICAgY29uc3QgbHggPSBNYXRoLmFicyhwYWQuYXhlc1swXSA/PyAwKSA+IDAuMiA/IHBhZC5heGVzWzBdIDogMDtcbiAgICAgICAgY29uc3QgbHkgPSBNYXRoLmFicyhwYWQuYXhlc1sxXSA/PyAwKSA+IDAuMiA/IHBhZC5heGVzWzFdIDogMDtcbiAgICAgICAgY29uc3QgcnggPSBNYXRoLmFicyhwYWQuYXhlc1syXSA/PyAwKSA+IDAuMiA/IHBhZC5heGVzWzJdIDogMDtcbiAgICAgICAgY29uc3QgcnkgPSBNYXRoLmFicyhwYWQuYXhlc1szXSA/PyAwKSA+IDAuMiA/IHBhZC5heGVzWzNdIDogMDtcbiAgICAgICAgaWYgKGx4IHx8IGx5IHx8IHJ4IHx8IHJ5KSB7XG4gICAgICAgICAgY29uc3QgYyA9IHNpbS5zdGF0ZS5jb250cm9scztcbiAgICAgICAgICBzaW0uc2V0Q29udHJvbHMoe1xuICAgICAgICAgICAgY29tcHJlc3NvclByZXNzdXJlOiBjLmNvbXByZXNzb3JQcmVzc3VyZSAtIGx5ICogMC44LFxuICAgICAgICAgICAgdmFsdmVPcGVuaW5nOiBjLnZhbHZlT3BlbmluZyArIGx4ICogMC44LFxuICAgICAgICAgICAgZXZhcEZhbjogYy5ldmFwRmFuIC0gcnkgKiAwLjgsXG4gICAgICAgICAgICBjb25kRmFuOiBjLmNvbmRGYW4gKyByeCAqIDAuOCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBodWQuc3luY1NsaWRlcnNGcm9tU2ltKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxHYW1lcGFkKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxHYW1lcGFkKTtcblxuICBjb25zdCBzeW5jV2luZG93R2FtZSA9ICgpID0+IHtcbiAgICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gICAgd2luZG93LmdhbWUuc3RhdGUuc2NyZWVuID0gc2NyZWVuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNjb3JlID0gTWF0aC5mbG9vcihzaW0uc3RhdGUuc2NvcmUpO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmxpdmVzID0gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZCgxMDAgLSBzaW0uc3RhdGUuc3lzdGVtU3RyZXNzKSk7XG4gICAgd2luZG93LmdhbWUuc3RhdGUucGxheWVyID0ge1xuICAgICAgY29wOiBOdW1iZXIoc2ltLnN0YXRlLmNvcC50b0ZpeGVkKDIpKSxcbiAgICAgIGdyZWVuUG9pbnRzOiBzaW0uc3RhdGUuZ3JlZW5Qb2ludHMsXG4gICAgICBmcm9zdExldmVsOiBNYXRoLnJvdW5kKHNpbS5zdGF0ZS5mcm9zdExldmVsKSxcbiAgICAgIHN5c3RlbVN0cmVzczogTWF0aC5yb3VuZChzaW0uc3RhdGUuc3lzdGVtU3RyZXNzKSxcbiAgICAgIHdhdmVOdW1iZXI6IHNpbS5zdGF0ZS53YXZlTnVtYmVyLFxuICAgIH07XG4gICAgd2luZG93LmdhbWUuc3RhdGUudGhlcm1vID0gc2ltLnN0YXRlO1xuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIHN0YXRlOiB7XG4gICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICBzY29yZTogMCxcbiAgICAgIGxpdmVzOiAxMDAsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgY29wOiBzaW0uc3RhdGUuY29wLFxuICAgICAgICBncmVlblBvaW50czogMCxcbiAgICAgICAgZnJvc3RMZXZlbDogMCxcbiAgICAgICAgc3lzdGVtU3RyZXNzOiAwLFxuICAgICAgICB3YXZlTnVtYmVyOiAxLFxuICAgICAgfSxcbiAgICAgIHRoZXJtbzogc2ltLnN0YXRlLFxuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgIGNvbnN0IHN0ZXBEdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzdGVwU2ltdWxhdGlvbihzdGVwRHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBwYXVzZWQgPSB0cnVlO1xuICAgICAgbGFiU2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgcGF1c2VkID0gZmFsc2U7XG4gICAgICBsYWJTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgc3RhcnQoKSB7XG4gICAgICBzdGFydFNlc3Npb24oZmFsc2UpO1xuICAgIH0sXG4gICAgc2V0Q29udHJvbHMocGFydGlhbDogUGFydGlhbDxDb250cm9sSW5wdXRzPikge1xuICAgICAgc2ltLnNldENvbnRyb2xzKHBhcnRpYWwpO1xuICAgICAgaHVkLnN5bmNTbGlkZXJzRnJvbVNpbSgpO1xuICAgIH0sXG4gICAgdHJpZ2dlckZyb3N0VGVzdCgpIHtcbiAgICAgIHNpbS50cmlnZ2VyRnJvc3RGb3JEZW1vKCk7XG4gICAgICBodWQudXBkYXRlKHNpbS5zdGF0ZSk7XG4gICAgfSxcbiAgfTtcblxuICBodWQuc2hvd1RpdGxlKCk7XG4gIHN5bmNXaW5kb3dHYW1lKCk7XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGh1bU9zYzogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBodW1HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGZhbk5vZGU6IEF1ZGlvQnVmZmVyU291cmNlTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGZhbkZpbHRlcjogQmlxdWFkRmlsdGVyTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGZhbkdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaHVtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzIsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDcwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2xhYi5tcDMnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICBjaGltZTogJ2Fzc2V0cy9hdWRpby9zZnhfY2hpbWUud2F2JyxcbiAgICAgIHNpenpsZTogJ2Fzc2V0cy9hdWRpby9zZnhfc2l6emxlLndhdicsXG4gICAgICB2YWx2ZTogJ2Fzc2V0cy9hdWRpby9zZnhfdmFsdmVfaGlzcy53YXYnLFxuICAgICAgYWxlcnQ6ICdhc3NldHMvYXVkaW8vc2Z4X2FsZXJ0LndhdicsXG4gICAgICBwb3A6ICdhc3NldHMvYXVkaW8vc2Z4X3NwaXJpdF9wb3Aud2F2JyxcbiAgICAgIHdhdmU6ICdhc3NldHMvYXVkaW8vc2Z4X3dhdmUud2F2JyxcbiAgICAgIHVwZ3JhZGU6ICdhc3NldHMvYXVkaW8vc2Z4X3VwZ3JhZGUud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogNjAwIH0pO1xuICAgIHRoaXMuc3RhcnRBbWJpZW50TG9vcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydEFtYmllbnRMb29wKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmh1bVN0YXJ0ZWQpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4R2FpbiA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgIHRoaXMuaHVtU3RhcnRlZCA9IHRydWU7XG5cbiAgICB0cnkge1xuICAgICAgLy8gU29mdCBjb21wcmVzc29yIGxvdyBodW1cbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnZhbHVlID0gNjg7XG4gICAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSAxODA7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IDAuMDI7XG4gICAgICBvc2MuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICBvc2Muc3RhcnQoKTtcbiAgICAgIHRoaXMuaHVtT3NjID0gb3NjO1xuICAgICAgdGhpcy5odW1HYWluID0gZ2FpbjtcblxuICAgICAgLy8gU29mdCBmYW4gYWlyIHdob29zaCAobG9vcGluZyBmaWx0ZXJlZCB3aGl0ZSBub2lzZSlcbiAgICAgIGNvbnN0IGJ1ZlNpemUgPSBjdHguc2FtcGxlUmF0ZSAqIDI7XG4gICAgICBjb25zdCBidWZmZXIgPSBjdHguY3JlYXRlQnVmZmVyKDEsIGJ1ZlNpemUsIGN0eC5zYW1wbGVSYXRlKTtcbiAgICAgIGNvbnN0IGRhdGEgPSBidWZmZXIuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJ1ZlNpemU7IGkrKykge1xuICAgICAgICBkYXRhW2ldID0gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiAwLjQ7XG4gICAgICB9XG4gICAgICBjb25zdCBub2lzZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIG5vaXNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIG5vaXNlLmxvb3AgPSB0cnVlO1xuICAgICAgY29uc3QgYnAgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBicC50eXBlID0gJ2JhbmRwYXNzJztcbiAgICAgIGJwLmZyZXF1ZW5jeS52YWx1ZSA9IDQyMDtcbiAgICAgIGJwLlEudmFsdWUgPSAwLjk7XG4gICAgICBjb25zdCBmR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBmR2Fpbi5nYWluLnZhbHVlID0gMC4wMTU7XG4gICAgICBub2lzZS5jb25uZWN0KGJwKTtcbiAgICAgIGJwLmNvbm5lY3QoZkdhaW4pO1xuICAgICAgZkdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgIG5vaXNlLnN0YXJ0KCk7XG4gICAgICB0aGlzLmZhbk5vZGUgPSBub2lzZTtcbiAgICAgIHRoaXMuZmFuRmlsdGVyID0gYnA7XG4gICAgICB0aGlzLmZhbkdhaW4gPSBmR2FpbjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpZiBBdWRpb0NvbnRleHQgdW5hdmFpbGFibGVcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlTWFjaGluZUFtYmllbmNlKGNvbXBQY3Q6IG51bWJlciwgYXZnRmFuUGN0OiBudW1iZXIsIGFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBpZiAoIWN0eCB8fCAhdGhpcy5odW1Pc2MgfHwgIXRoaXMuaHVtR2FpbiB8fCAhdGhpcy5mYW5HYWluIHx8ICF0aGlzLmZhbkZpbHRlcikgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCB0YXJnZXRIdW1GcmVxID0gNTIgKyAoY29tcFBjdCAvIDEwMCkgKiA2MjtcbiAgICBjb25zdCB0YXJnZXRIdW1Wb2wgPSBhY3RpdmUgPyAwLjAxNCArIChjb21wUGN0IC8gMTAwKSAqIDAuMDI4IDogMC4wMDQ7XG4gICAgY29uc3QgdGFyZ2V0RmFuVm9sID0gYWN0aXZlID8gMC4wMDggKyAoYXZnRmFuUGN0IC8gMTAwKSAqIDAuMDI4IDogMC4wMDI7XG4gICAgY29uc3QgdGFyZ2V0RmFuRnJlcSA9IDI4MCArIChhdmdGYW5QY3QgLyAxMDApICogNTIwO1xuXG4gICAgdGhpcy5odW1Pc2MuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZSh0YXJnZXRIdW1GcmVxLCBub3csIDAuMTIpO1xuICAgIHRoaXMuaHVtR2Fpbi5nYWluLnNldFRhcmdldEF0VGltZSh0YXJnZXRIdW1Wb2wsIG5vdywgMC4xMik7XG4gICAgdGhpcy5mYW5HYWluLmdhaW4uc2V0VGFyZ2V0QXRUaW1lKHRhcmdldEZhblZvbCwgbm93LCAwLjEyKTtcbiAgICB0aGlzLmZhbkZpbHRlci5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKHRhcmdldEZhbkZyZXEsIG5vdywgMC4xMik7XG4gIH1cblxuICBwdWJsaWMgcGxheVNmeChcbiAgICBrZXk6ICdjbGljaycgfCAnY2hpbWUnIHwgJ3NpenpsZScgfCAndmFsdmUnIHwgJ2FsZXJ0JyB8ICdwb3AnIHwgJ3dhdmUnIHwgJ3VwZ3JhZGUnLFxuICAgIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgbWluR2FwTXM/OiBudW1iZXIgfVxuICApOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRyeSB7XG4gICAgICB0aGlzLmh1bU9zYz8uc3RvcCgpO1xuICAgICAgdGhpcy5mYW5Ob2RlPy5zdG9wKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmVcbiAgICB9XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4uL2F1ZGlvL2xhYkF1ZGlvJztcbmltcG9ydCB7IFRoZXJtb1NpbSB9IGZyb20gJy4uL3NpbS90aGVybW9TaW0nO1xuaW1wb3J0IHsgVGhlcm1vU3RhdGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBCdWJibGVQYXJ0aWNsZSB7XG4gIHU6IG51bWJlcjsgICAgICAgLy8gMC4uMSBwb3NpdGlvbiBhbG9uZyBsb29wXG4gIG9mZnNldDogbnVtYmVyOyAgLy8gbGF0ZXJhbCBvZmZzZXQgaW4gcGlwZVxuICBzaXplOiBudW1iZXI7XG4gIHdvYmJsZVBoYXNlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTdGVhbVB1ZmYge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgV2VhdGhlckRyb3Age1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgTGF5b3V0UmVjdCB7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xuICBjeDogbnVtYmVyO1xuICBjeTogbnVtYmVyO1xuICBsZWZ0OiBudW1iZXI7XG4gIHJpZ2h0OiBudW1iZXI7XG4gIHRvcDogbnVtYmVyO1xuICBib3R0b206IG51bWJlcjtcbiAgcGlwZVc6IG51bWJlcjtcbiAgY29tcFNjYWxlOiBudW1iZXI7XG4gIGRvY2tYOiBudW1iZXI7XG4gIGRvY2tZOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTcGlyaXRTdGF0ZSB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgYnViYmxlQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgYnViYmxlVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHZpc2libGU6IGJvb2xlYW47XG4gIHRpbWVyOiBudW1iZXI7XG4gIGJvYlBoYXNlOiBudW1iZXI7XG4gIGJhc2VYOiBudW1iZXI7XG4gIGJhc2VZOiBudW1iZXI7XG4gIG1lc3NhZ2U6IHN0cmluZztcbn1cblxuZXhwb3J0IGNsYXNzIExhYlNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzaW0hOiBUaGVybW9TaW07XG4gIHByaXZhdGUgYXVkaW8hOiBMYWJBdWRpbztcbiAgcHJpdmF0ZSBpc1BsYXlpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc1BhdXNlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB6b25lR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHBpcGVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgaGlnaGxpZ2h0R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgZXZhcFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb21wU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNvbmRTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdmFsdmVTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdG9yY2hTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG5cbiAgcHJpdmF0ZSBsYWJlbEluZG9vclpvbmUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBsYWJlbE91dGRvb3Jab25lITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGFiZWxFdmFwITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGFiZWxDb21wITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGFiZWxDb25kITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGFiZWxWYWx2ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxhYmVsRG9jayE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgZnJvc3RTcGlyaXQhOiBTcGlyaXRTdGF0ZTtcbiAgcHJpdmF0ZSBzdGVhbVNwaXJpdCE6IFNwaXJpdFN0YXRlO1xuXG4gIHByaXZhdGUgYnViYmxlczogQnViYmxlUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHN0ZWFtUHVmZnM6IFN0ZWFtUHVmZltdID0gW107XG4gIHByaXZhdGUgd2VhdGhlckRyb3BzOiBXZWF0aGVyRHJvcFtdID0gW107XG5cbiAgcHJpdmF0ZSBsYXlvdXQ6IExheW91dFJlY3QgPSB7XG4gICAgdzogMTI4MCxcbiAgICBoOiA3MjAsXG4gICAgY3g6IDY0MCxcbiAgICBjeTogMzYwLFxuICAgIGxlZnQ6IDMwMCxcbiAgICByaWdodDogOTgwLFxuICAgIHRvcDogMTgwLFxuICAgIGJvdHRvbTogNTIwLFxuICAgIHBpcGVXOiAyMixcbiAgICBjb21wU2NhbGU6IDAuNDUsXG4gICAgZG9ja1g6IDE2MCxcbiAgICBkb2NrWTogNTEwLFxuICB9O1xuXG4gIHByaXZhdGUgZXZhcEZhbkFuZ2xlID0gMDtcbiAgcHJpdmF0ZSBjb25kRmFuQW5nbGUgPSAwO1xuICBwcml2YXRlIHRpbWVBY2MgPSAwO1xuICBwcml2YXRlIGhpZ2hsaWdodFRhcmdldDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBkcmFnZ2luZ1RvcmNoID0gZmFsc2U7XG4gIHByaXZhdGUgZGVmcm9zdFRvZ2dsZUFybWVkID0gZmFsc2U7XG4gIHByaXZhdGUgcG9pbnRlclggPSAwO1xuICBwcml2YXRlIHBvaW50ZXJZID0gMDtcbiAgcHJpdmF0ZSBzcGlyaXRDb29sZG93biA9IDIuMDtcblxuICBwcml2YXRlIG9uUmVzaXplQm91bmQ/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdMYWJTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgYmluZFN5c3RlbXMoc2ltOiBUaGVybW9TaW0sIGF1ZGlvOiBMYWJBdWRpbyk6IHZvaWQge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgfVxuXG4gIHB1YmxpYyBzZXRQbGF5aW5nKHBsYXlpbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzUGxheWluZyA9IHBsYXlpbmc7XG4gICAgaWYgKCFwbGF5aW5nKSB7XG4gICAgICB0aGlzLmRyYWdnaW5nVG9yY2ggPSBmYWxzZTtcbiAgICAgIHRoaXMuZGVmcm9zdFRvZ2dsZUFybWVkID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwYXVzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzUGF1c2VkID0gcGF1c2VkO1xuICB9XG5cbiAgcHVibGljIHNldEhpZ2hsaWdodCh0YXJnZXQ6IHN0cmluZyB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLmhpZ2hsaWdodFRhcmdldCA9IHRhcmdldDtcbiAgfVxuXG4gIHB1YmxpYyBzZXREZWZyb3N0QXJtZWQoYXJtZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmRlZnJvc3RUb2dnbGVBcm1lZCA9IGFybWVkO1xuICAgIGlmICghYXJtZWQpIHtcbiAgICAgIHRoaXMuZHJhZ2dpbmdUb3JjaCA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmdfYmx1ZXByaW50JywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9sYWJfYmx1ZXByaW50LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZXZhcG9yYXRvcicsICdhc3NldHMvc3ByaXRlcy9ldmFwb3JhdG9yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29tcHJlc3NvcicsICdhc3NldHMvc3ByaXRlcy9jb21wcmVzc29yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29uZGVuc2VyJywgJ2Fzc2V0cy9zcHJpdGVzL2NvbmRlbnNlci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2V4cGFuc2lvbl92YWx2ZScsICdhc3NldHMvc3ByaXRlcy9leHBhbnNpb25fdmFsdmUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdibG93dG9yY2gnLCAnYXNzZXRzL3Nwcml0ZXMvYmxvd3RvcmNoLnBuZycpO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnZnJvc3Rfc3Bpcml0JywgJ2Fzc2V0cy9zcHJpdGVzL2Zyb3N0X3NwaXJpdF80eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogMjU2LFxuICAgICAgZnJhbWVIZWlnaHQ6IDI1NixcbiAgICB9KTtcbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ3N0ZWFtX3NwaXJpdCcsICdhc3NldHMvc3ByaXRlcy9zdGVhbV9zcGlyaXRfNHgxLnBuZycsIHtcbiAgICAgIGZyYW1lV2lkdGg6IDUxMixcbiAgICAgIGZyYW1lSGVpZ2h0OiA1MTIsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1zY2VuZSBydW4gZmxhZ3Mgc2FmZWx5XG4gICAgdGhpcy5kcmFnZ2luZ1RvcmNoID0gZmFsc2U7XG4gICAgdGhpcy5kZWZyb3N0VG9nZ2xlQXJtZWQgPSBmYWxzZTtcbiAgICB0aGlzLnN0ZWFtUHVmZnMgPSBbXTtcblxuICAgIC8vIEJhY2tncm91bmRcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYmdfYmx1ZXByaW50Jykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIEdyYXBoaWNzIGxheWVyc1xuICAgIHRoaXMuem9uZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMSk7XG4gICAgdGhpcy5waXBlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLmhpZ2hsaWdodEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMyk7XG5cbiAgICAvLyA0IENvcmUgSFZBQyBFcXVpcG1lbnQgU3ByaXRlc1xuICAgIHRoaXMuZXZhcFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdldmFwb3JhdG9yJykuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy5jb21wU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2NvbXByZXNzb3InKS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLmNvbmRTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY29uZGVuc2VyJykuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy52YWx2ZVNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdleHBhbnNpb25fdmFsdmUnKS5zZXREZXB0aCg0KTtcblxuICAgIC8vIEZYIGxheWVyIGFib3ZlIGVxdWlwbWVudCAoZmFuIGJsYWRlcywgaWNlIGNyeXN0YWxzLCBibG93dG9yY2ggZmxhbWUsIHN0ZWFtIHB1ZmZzKVxuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuXG4gICAgLy8gRHJhZ2dhYmxlIFBvcnRhYmxlIERlZnJvc3QgSGVhdGVyXG4gICAgdGhpcy50b3JjaFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdibG93dG9yY2gnKS5zZXREZXB0aCg4KS5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICAvLyBEaWVnZXRpYyBTY2hlbWF0aWMgTGFiZWxzXG4gICAgY29uc3QgbGFiZWxTdHlsZTogUGhhc2VyLlR5cGVzLkdhbWVPYmplY3RzLlRleHQuVGV4dFN0eWxlID0ge1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzeXN0ZW0tdWksIHNhbnMtc2VyaWYnLFxuICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgIGNvbG9yOiAnI2VkZjZmZicsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDksIDIwLCAzNiwgMC44MiknLFxuICAgICAgcGFkZGluZzogeyB4OiA4LCB5OiA0IH0sXG4gICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgfTtcbiAgICBjb25zdCB6b25lU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc3lzdGVtLXVpLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICBjb2xvcjogJyM4YWQ4ZmYnLFxuICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgIH07XG5cbiAgICB0aGlzLmxhYmVsSW5kb29yWm9uZSA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ0lORE9PUiBST09NIChDT0xEIFNJREUpJywgem9uZVN0eWxlKS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLmxhYmVsT3V0ZG9vclpvbmUgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ09VVERPT1IgQUlSIChIT1QgU0lERSknLCB7IC4uLnpvbmVTdHlsZSwgY29sb3I6ICcjZmZhYjhmJyB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoNik7XG5cbiAgICB0aGlzLmxhYmVsRXZhcCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ0VWQVBPUkFUT1InLCBsYWJlbFN0eWxlKS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLmxhYmVsQ29tcCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ0NPTVBSRVNTT1InLCBsYWJlbFN0eWxlKS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLmxhYmVsQ29uZCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ0NPTkRFTlNFUicsIGxhYmVsU3R5bGUpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDYpO1xuICAgIHRoaXMubGFiZWxWYWx2ZSA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ0VYUEFOU0lPTiBWQUxWRScsIGxhYmVsU3R5bGUpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDYpO1xuICAgIHRoaXMubGFiZWxEb2NrID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdERUZST1NUIEhFQVRFUlxcbihEcmFnIG9udG8gSWNlKScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzeXN0ZW0tdWksIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBjb2xvcjogJyNmZmQwODknLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoNik7XG5cbiAgICAvLyBDdXRlIEZyb3N0ICYgU3RlYW0gU3ByaXRlIFNwaXJpdHNcbiAgICB0aGlzLmZyb3N0U3Bpcml0ID0gdGhpcy5jcmVhdGVTcGlyaXQoJ2Zyb3N0X3NwaXJpdCcsIDAuMyk7XG4gICAgdGhpcy5zdGVhbVNwaXJpdCA9IHRoaXMuY3JlYXRlU3Bpcml0KCdzdGVhbV9zcGlyaXQnLCAwLjE2KTtcblxuICAgIC8vIEluaXRpYWxpemUgcGhhc2UtY2hhbmdlIGJ1YmJsZXMgYWxvbmcgdGhlIGxvb3BcbiAgICB0aGlzLmJ1YmJsZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY0OyBpKyspIHtcbiAgICAgIHRoaXMuYnViYmxlcy5wdXNoKHtcbiAgICAgICAgdTogaSAvIDY0LFxuICAgICAgICBvZmZzZXQ6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNTIsXG4gICAgICAgIHNpemU6IDMgKyBNYXRoLnJhbmRvbSgpICogMy41LFxuICAgICAgICB3b2JibGVQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gSW5pdGlhbGl6ZSB3ZWF0aGVyIHBhcnRpY2xlc1xuICAgIHRoaXMud2VhdGhlckRyb3BzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyODsgaSsrKSB7XG4gICAgICB0aGlzLndlYXRoZXJEcm9wcy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgdng6IC0xNSAtIE1hdGgucmFuZG9tKCkgKiAyNSxcbiAgICAgICAgdnk6IDMwICsgTWF0aC5yYW5kb20oKSAqIDYwLFxuICAgICAgICBzaXplOiAyICsgTWF0aC5yYW5kb20oKSAqIDMsXG4gICAgICAgIGFscGhhOiAwLjI1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBJbnB1dCBoYW5kbGluZyBmb3IgcG9ydGFibGUgZGVmcm9zdCBoZWF0ZXIgZHJhZyAmIHN3ZWVwXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc1BsYXlpbmcgfHwgdGhpcy5pc1BhdXNlZCkgcmV0dXJuO1xuICAgICAgdGhpcy5wb2ludGVyWCA9IHBvaW50ZXIueDtcbiAgICAgIHRoaXMucG9pbnRlclkgPSBwb2ludGVyLnk7XG4gICAgICBjb25zdCBkaXN0RG9jayA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4ocG9pbnRlci54LCBwb2ludGVyLnksIHRoaXMudG9yY2hTcHJpdGUueCwgdGhpcy50b3JjaFNwcml0ZS55KTtcbiAgICAgIGlmIChkaXN0RG9jayA8IDY4IHx8IHRoaXMuZGVmcm9zdFRvZ2dsZUFybWVkKSB7XG4gICAgICAgIHRoaXMuZHJhZ2dpbmdUb3JjaCA9IHRydWU7XG4gICAgICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNCB9KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJYID0gcG9pbnRlci54O1xuICAgICAgdGhpcy5wb2ludGVyWSA9IHBvaW50ZXIueTtcbiAgICAgIGlmICh0aGlzLmRlZnJvc3RUb2dnbGVBcm1lZCAmJiBwb2ludGVyLmlzRG93bikge1xuICAgICAgICB0aGlzLmRyYWdnaW5nVG9yY2ggPSB0cnVlO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5kcmFnZ2luZ1RvcmNoID0gZmFsc2U7XG4gICAgfSk7XG5cbiAgICAvLyBMaXN0ZW4gZm9yIHNpbSBldmVudHMgdG8gdHJpZ2dlciBjdXRlIHNwaXJpdHNcbiAgICBpZiAodGhpcy5zaW0pIHtcbiAgICAgIHRoaXMuc2ltLm9uKCdmcm9zdFdhcm5pbmcnLCAoKSA9PiB7XG4gICAgICAgIHRoaXMucG9wU3Bpcml0KHRoaXMuZnJvc3RTcGlyaXQsIDEsICdCcnJyISBUb28gY29sZCFcXG5EcmFnIHRoZSBoZWF0ZXIhJywgNC41KTtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgncG9wJyk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuc2ltLm9uKCdvdmVyaGVhdFdhcm5pbmcnLCAoKSA9PiB7XG4gICAgICAgIHRoaXMucG9wU3Bpcml0KHRoaXMuc3RlYW1TcGlyaXQsIDIsICdXaG9hLCB0b28gaG90IVxcbkJvb3N0IE91dGRvb3IgRmFuIScsIDQuNSk7XG4gICAgICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ3BvcCcpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnNpbS5vbignZGVmcm9zdENvbXBsZXRlJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnBvcFNwaXJpdCh0aGlzLmZyb3N0U3Bpcml0LCAzLCAnQWhoISBNdWNoIGJldHRlciFcXG5Db2lscyBhcmUgY2xlYXIhJywgMy42KTtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheVNmeCgnY2hpbWUnLCB7IHZvbHVtZTogMC41IH0pO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnNpbS5vbignd2F2ZUNoYW5nZWQnLCAoX3dhdmU6IHVua25vd24sIG51bTogbnVtYmVyKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ3dhdmUnKTtcbiAgICAgICAgdGhpcy5wb3BTcGlyaXQodGhpcy5zdGVhbVNwaXJpdCwgMCwgYFdhdmUgJHtudW19IHN0YXJ0ZWQhXFxuQ2hlY2sgb3V0ZG9vciB0ZW1wIWAsIDQuMCk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBSZXNwb25zaXZlIGxheW91dFxuICAgIHRoaXMuYXBwbHlMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMub25SZXNpemVCb3VuZCA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5hcHBseUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLm9uUmVzaXplQm91bmQpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVNwaXJpdChrZXk6IHN0cmluZywgYmFzZVNjYWxlOiBudW1iZXIpOiBTcGlyaXRTdGF0ZSB7XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuc3ByaXRlKDAsIDAsIGtleSwgMCkuc2V0RGVwdGgoOSkuc2V0U2NhbGUoYmFzZVNjYWxlKS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICBjb25zdCBidWJibGVCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOSkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgY29uc3QgYnViYmxlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHN5c3RlbS11aSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnIzBiMTYyNycsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMClcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIHJldHVybiB7XG4gICAgICBzcHJpdGUsXG4gICAgICBidWJibGVCZyxcbiAgICAgIGJ1YmJsZVRleHQsXG4gICAgICB2aXNpYmxlOiBmYWxzZSxcbiAgICAgIHRpbWVyOiAwLFxuICAgICAgYm9iUGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgIGJhc2VYOiAwLFxuICAgICAgYmFzZVk6IDAsXG4gICAgICBtZXNzYWdlOiAnJyxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHBvcFNwaXJpdChzcGlyaXQ6IFNwaXJpdFN0YXRlLCBmcmFtZTogbnVtYmVyLCBtZXNzYWdlOiBzdHJpbmcsIGR1cmF0aW9uID0gNC4wKTogdm9pZCB7XG4gICAgc3Bpcml0LnNwcml0ZS5zZXRGcmFtZShmcmFtZSk7XG4gICAgc3Bpcml0LnNwcml0ZS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIHNwaXJpdC5idWJibGVCZy5zZXRWaXNpYmxlKHRydWUpO1xuICAgIHNwaXJpdC5idWJibGVUZXh0LnNldFZpc2libGUodHJ1ZSkuc2V0VGV4dChtZXNzYWdlKTtcbiAgICBzcGlyaXQudmlzaWJsZSA9IHRydWU7XG4gICAgc3Bpcml0LnRpbWVyID0gZHVyYXRpb247XG4gICAgc3Bpcml0Lm1lc3NhZ2UgPSBtZXNzYWdlO1xuXG4gICAgY29uc3QgdGFyZ2V0U2NhbGUgPSBzcGlyaXQgPT09IHRoaXMuZnJvc3RTcGlyaXQgPyB0aGlzLmxheW91dC5jb21wU2NhbGUgKiAwLjY1IDogdGhpcy5sYXlvdXQuY29tcFNjYWxlICogMC4zNDtcbiAgICBzcGlyaXQuc3ByaXRlLnNldFNjYWxlKHRhcmdldFNjYWxlICogMC4zKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogc3Bpcml0LnNwcml0ZSxcbiAgICAgIHNjYWxlWDogdGFyZ2V0U2NhbGUsXG4gICAgICBzY2FsZVk6IHRhcmdldFNjYWxlLFxuICAgICAgZHVyYXRpb246IDI4MCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoID4gdyAqIDEuMDU7XG4gICAgY29uc3QgaXNTaG9ydCA9IGggPCA0NjA7XG5cbiAgICBjb25zdCB0b3BQYWQgPSBpc1BvcnRyYWl0ID8gMTM2IDogaXNTaG9ydCA/IDU2IDogODY7XG4gICAgY29uc3QgYm90UGFkID0gaXNQb3J0cmFpdCA/IDE4NiA6IGlzU2hvcnQgPyA3MiA6IDEwNjtcbiAgICBjb25zdCBzaWRlUGFkID0gTWF0aC5tYXgoMjQsIHcgKiAwLjA2KTtcblxuICAgIGNvbnN0IHNhZmVXID0gTWF0aC5tYXgoMjIwLCB3IC0gc2lkZVBhZCAqIDIpO1xuICAgIGNvbnN0IHNhZmVIID0gTWF0aC5tYXgoMTYwLCBoIC0gdG9wUGFkIC0gYm90UGFkKTtcblxuICAgIGNvbnN0IGxvb3BXID0gTWF0aC5taW4oc2FmZVcgKiAoaXNQb3J0cmFpdCA/IDAuNzggOiAwLjY4KSwgc2FmZUggKiAxLjc1KTtcbiAgICBjb25zdCBsb29wSCA9IE1hdGgubWluKHNhZmVIICogKGlzUG9ydHJhaXQgPyAwLjY0IDogMC42OCksIGxvb3BXICogMC43Mik7XG5cbiAgICBjb25zdCBjeCA9IHcgKiAwLjU7XG4gICAgY29uc3QgY3kgPSB0b3BQYWQgKyBzYWZlSCAqIDAuNTtcblxuICAgIGNvbnN0IGxlZnQgPSBjeCAtIGxvb3BXICogMC41O1xuICAgIGNvbnN0IHJpZ2h0ID0gY3ggKyBsb29wVyAqIDAuNTtcbiAgICBjb25zdCB0b3AgPSBjeSAtIGxvb3BIICogMC41O1xuICAgIGNvbnN0IGJvdHRvbSA9IGN5ICsgbG9vcEggKiAwLjU7XG5cbiAgICBjb25zdCBtaW5EaW0gPSBNYXRoLm1pbihsb29wVywgbG9vcEgpO1xuICAgIGNvbnN0IGNvbXBTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKG1pbkRpbSAvIDUyMCwgMC4yNCwgMC41NCk7XG4gICAgY29uc3QgcGlwZVcgPSBQaGFzZXIuTWF0aC5DbGFtcChtaW5EaW0gKiAwLjA3MiwgMTMsIDI2KTtcblxuICAgIGNvbnN0IGRvY2tYID0gaXNQb3J0cmFpdCA/IGxlZnQgKyAyMiA6IE1hdGgubWF4KDY2LCBsZWZ0IC0gTWF0aC5taW4oMTEwLCBzYWZlVyAqIDAuMTQpKTtcbiAgICBjb25zdCBkb2NrWSA9IGlzUG9ydHJhaXQgPyBib3R0b20gKyBNYXRoLm1pbig4OCwgc2FmZUggKiAwLjIxKSA6IGJvdHRvbSAtIDEyO1xuXG4gICAgdGhpcy5sYXlvdXQgPSB7IHcsIGgsIGN4LCBjeSwgbGVmdCwgcmlnaHQsIHRvcCwgYm90dG9tLCBwaXBlVywgY29tcFNjYWxlLCBkb2NrWCwgZG9ja1kgfTtcblxuICAgIC8vIENvdmVyIGJhY2tncm91bmRcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgodyAvIDIwNDgsIGggLyAxMDI0KTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0U2NhbGUoYmdTY2FsZSk7XG5cbiAgICAvLyBQb3NpdGlvbiA0IGNvbXBvbmVudHNcbiAgICB0aGlzLmV2YXBTcHJpdGUuc2V0UG9zaXRpb24obGVmdCwgY3kpLnNldFNjYWxlKGNvbXBTY2FsZSk7XG4gICAgdGhpcy5jb21wU3ByaXRlLnNldFBvc2l0aW9uKGN4LCB0b3ApLnNldFNjYWxlKGNvbXBTY2FsZSAqIDAuOTYpO1xuICAgIHRoaXMuY29uZFNwcml0ZS5zZXRQb3NpdGlvbihyaWdodCwgY3kpLnNldFNjYWxlKGNvbXBTY2FsZSk7XG4gICAgdGhpcy52YWx2ZVNwcml0ZS5zZXRQb3NpdGlvbihjeCwgYm90dG9tKS5zZXRTY2FsZShjb21wU2NhbGUgKiAwLjkyKTtcblxuICAgIC8vIFRvcmNoIGRvY2tcbiAgICBpZiAoIXRoaXMuZHJhZ2dpbmdUb3JjaCkge1xuICAgICAgdGhpcy50b3JjaFNwcml0ZS5zZXRQb3NpdGlvbihkb2NrWCwgZG9ja1kpO1xuICAgIH1cbiAgICB0aGlzLnRvcmNoU3ByaXRlLnNldFNjYWxlKGNvbXBTY2FsZSAqIDAuNzIpO1xuICAgIHRoaXMubGFiZWxEb2NrLnNldFBvc2l0aW9uKGRvY2tYLCBkb2NrWSArIDg2ICogY29tcFNjYWxlICsgMTgpO1xuICAgIHRoaXMubGFiZWxEb2NrLnNldFZpc2libGUoIWlzU2hvcnQpO1xuXG4gICAgLy8gTGFiZWxzXG4gICAgY29uc3QgZm9udFNpemUgPSBpc1Nob3J0IHx8IGlzUG9ydHJhaXQgPyAnMTFweCcgOiAnMTNweCc7XG4gICAgdGhpcy5sYWJlbEV2YXAuc2V0Rm9udFNpemUoZm9udFNpemUpO1xuICAgIHRoaXMubGFiZWxDb21wLnNldEZvbnRTaXplKGZvbnRTaXplKTtcbiAgICB0aGlzLmxhYmVsQ29uZC5zZXRGb250U2l6ZShmb250U2l6ZSk7XG4gICAgdGhpcy5sYWJlbFZhbHZlLnNldEZvbnRTaXplKGZvbnRTaXplKTtcblxuICAgIGNvbnN0IGlzTmFycm93ID0gdyA8IDUyMDtcbiAgICB0aGlzLmxhYmVsSW5kb29yWm9uZS5zZXRUZXh0KGlzTmFycm93ID8gJ0lORE9PUiAoQ09MRCknIDogJ0lORE9PUiBST09NIChDT0xEIFNJREUpJyk7XG4gICAgdGhpcy5sYWJlbE91dGRvb3Jab25lLnNldFRleHQoaXNOYXJyb3cgPyAnT1VURE9PUiAoSE9UKScgOiAnT1VURE9PUiBBSVIgKEhPVCBTSURFKScpO1xuICAgIGNvbnN0IHpvbmVZID0gdG9wIC0gTWF0aC5tYXgoaXNOYXJyb3cgPyA5MCA6IDI4LCBjb21wU2NhbGUgKiA4OCk7XG4gICAgdGhpcy5sYWJlbEluZG9vclpvbmUuc2V0UG9zaXRpb24oaXNOYXJyb3cgPyBsZWZ0ICsgMzYgOiBjeCAtIGxvb3BXICogMC4zNiwgem9uZVkpO1xuICAgIHRoaXMubGFiZWxPdXRkb29yWm9uZS5zZXRQb3NpdGlvbihpc05hcnJvdyA/IHJpZ2h0IC0gMzYgOiBjeCArIGxvb3BXICogMC4zNiwgem9uZVkpO1xuICAgIHRoaXMubGFiZWxJbmRvb3Jab25lLnNldFZpc2libGUoIWlzU2hvcnQpO1xuICAgIHRoaXMubGFiZWxPdXRkb29yWm9uZS5zZXRWaXNpYmxlKCFpc1Nob3J0KTtcblxuICAgIGNvbnN0IHNwcml0ZUhhbGYgPSAxMjggKiBjb21wU2NhbGU7XG4gICAgdGhpcy5sYWJlbEV2YXAuc2V0UG9zaXRpb24obGVmdCwgY3kgKyBzcHJpdGVIYWxmICsgMTgpO1xuICAgIHRoaXMubGFiZWxDb21wLnNldFBvc2l0aW9uKGN4LCB0b3AgLSBzcHJpdGVIYWxmICogMC44NSAtIDE2KTtcbiAgICB0aGlzLmxhYmVsQ29uZC5zZXRQb3NpdGlvbihyaWdodCwgY3kgKyBzcHJpdGVIYWxmICsgMTgpO1xuICAgIHRoaXMubGFiZWxWYWx2ZS5zZXRQb3NpdGlvbihjeCwgYm90dG9tICsgc3ByaXRlSGFsZiAqIDAuNTggKyAxOCk7XG5cbiAgICAvLyBTcGlyaXQgYW5jaG9yIHBvc2l0aW9uc1xuICAgIHRoaXMuZnJvc3RTcGlyaXQuYmFzZVggPSBsZWZ0ICsgc3ByaXRlSGFsZiAqIDAuOTU7XG4gICAgdGhpcy5mcm9zdFNwaXJpdC5iYXNlWSA9IGN5IC0gc3ByaXRlSGFsZiAqIDAuNjU7XG4gICAgdGhpcy5zdGVhbVNwaXJpdC5iYXNlWCA9IHJpZ2h0IC0gc3ByaXRlSGFsZiAqIDAuOTU7XG4gICAgdGhpcy5zdGVhbVNwaXJpdC5iYXNlWSA9IHRvcCArIHNwcml0ZUhhbGYgKiAwLjU1O1xuICB9XG5cbiAgLyoqXG4gICAqIFNhbXBsZSBhIHBvaW50ICh4LCB5KSBhbmQgdGFuZ2VudCBhbmdsZSBhbG9uZyB0aGUgY2xvY2t3aXNlIGNsb3NlZC1sb29wIHBpcGUgcmVjdGFuZ2xlLlxuICAgKiB1ID0gMC4wMCAtPiBib3R0b20tbGVmdCBjb3JuZXIgZ29pbmcgVVAgdGhyb3VnaCBFdmFwb3JhdG9yICh1PTAuMTI1KSB0byB0b3AtbGVmdCAodT0wLjI1KVxuICAgKiB1ID0gMC4yNSAtPiB0b3AtbGVmdCBnb2luZyBSSUdIVCB0aHJvdWdoIENvbXByZXNzb3IgKHU9MC4zNzUpIHRvIHRvcC1yaWdodCAodT0wLjUwKVxuICAgKiB1ID0gMC41MCAtPiB0b3AtcmlnaHQgZ29pbmcgRE9XTiB0aHJvdWdoIENvbmRlbnNlciAodT0wLjYyNSkgdG8gYm90dG9tLXJpZ2h0ICh1PTAuNzUpXG4gICAqIHUgPSAwLjc1IC0+IGJvdHRvbS1yaWdodCBnb2luZyBMRUZUIHRocm91Z2ggRXhwYW5zaW9uIFZhbHZlICh1PTAuODc1KSB0byBib3R0b20tbGVmdCAodT0xLjAwKVxuICAgKi9cbiAgcHJpdmF0ZSBzYW1wbGVMb29wKHVSYXc6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IG54OiBudW1iZXI7IG55OiBudW1iZXIgfSB7XG4gICAgY29uc3QgdSA9ICgodVJhdyAlIDEpICsgMSkgJSAxO1xuICAgIGNvbnN0IHsgbGVmdCwgcmlnaHQsIHRvcCwgYm90dG9tIH0gPSB0aGlzLmxheW91dDtcbiAgICBpZiAodSA8IDAuMjUpIHtcbiAgICAgIGNvbnN0IHQgPSB1IC8gMC4yNTtcbiAgICAgIHJldHVybiB7IHg6IGxlZnQsIHk6IFBoYXNlci5NYXRoLkxpbmVhcihib3R0b20sIHRvcCwgdCksIG54OiAxLCBueTogMCB9O1xuICAgIH0gZWxzZSBpZiAodSA8IDAuNSkge1xuICAgICAgY29uc3QgdCA9ICh1IC0gMC4yNSkgLyAwLjI1O1xuICAgICAgcmV0dXJuIHsgeDogUGhhc2VyLk1hdGguTGluZWFyKGxlZnQsIHJpZ2h0LCB0KSwgeTogdG9wLCBueDogMCwgbnk6IDEgfTtcbiAgICB9IGVsc2UgaWYgKHUgPCAwLjc1KSB7XG4gICAgICBjb25zdCB0ID0gKHUgLSAwLjUpIC8gMC4yNTtcbiAgICAgIHJldHVybiB7IHg6IHJpZ2h0LCB5OiBQaGFzZXIuTWF0aC5MaW5lYXIodG9wLCBib3R0b20sIHQpLCBueDogLTEsIG55OiAwIH07XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHQgPSAodSAtIDAuNzUpIC8gMC4yNTtcbiAgICAgIHJldHVybiB7IHg6IFBoYXNlci5NYXRoLkxpbmVhcihyaWdodCwgbGVmdCwgdCksIHk6IGJvdHRvbSwgbng6IDAsIG55OiAtMSB9O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0U2VnbWVudENvbG9yKHU6IG51bWJlciwgczogVGhlcm1vU3RhdGUpOiBudW1iZXIge1xuICAgIC8vIFNtb290aCB0aGVybWFsIGNvbG9yIGFyb3VuZCB0aGUgbG9vcCBiYXNlZCBvbiBwaGFzZSAmIHRlbXBlcmF0dXJlXG4gICAgY29uc3QgY29sZERlZXAgPSBQaGFzZXIuRGlzcGxheS5Db2xvci5WYWx1ZVRvQ29sb3IoMHgxYjdiZmYpO1xuICAgIGNvbnN0IGNvbGRDeWFuID0gUGhhc2VyLkRpc3BsYXkuQ29sb3IuVmFsdWVUb0NvbG9yKDB4M2NlNWZmKTtcbiAgICBjb25zdCBob3RSZWQgPSBQaGFzZXIuRGlzcGxheS5Db2xvci5WYWx1ZVRvQ29sb3Iocy5vdmVyaGVhdExldmVsID4gNDAgPyAweGZmMmMzOCA6IDB4ZmY1MjNiKTtcbiAgICBjb25zdCB3YXJtQW1iZXIgPSBQaGFzZXIuRGlzcGxheS5Db2xvci5WYWx1ZVRvQ29sb3IoMHhmZjllMzgpO1xuXG4gICAgaWYgKHUgPCAwLjI1KSB7XG4gICAgICAvLyBFdmFwb3JhdG9yOiBkZWVwIGNvbGQgYmx1ZSAtPiBsaWdodGVyIGN5YW4gdmFwb3JcbiAgICAgIGNvbnN0IGMgPSBQaGFzZXIuRGlzcGxheS5Db2xvci5JbnRlcnBvbGF0ZS5Db2xvcldpdGhDb2xvcihjb2xkRGVlcCwgY29sZEN5YW4sIDEwMCwgKHUgLyAwLjI1KSAqIDEwMCk7XG4gICAgICByZXR1cm4gUGhhc2VyLkRpc3BsYXkuQ29sb3IuR2V0Q29sb3IoYy5yLCBjLmcsIGMuYik7XG4gICAgfSBlbHNlIGlmICh1IDwgMC4zNzUpIHtcbiAgICAgIC8vIFN1Y3Rpb24gaW50byBjb21wcmVzc29yXG4gICAgICByZXR1cm4gMHgzY2U1ZmY7XG4gICAgfSBlbHNlIGlmICh1IDwgMC42MjUpIHtcbiAgICAgIC8vIENvbXByZXNzb3IgZGlzY2hhcmdlIGludG8gQ29uZGVuc2VyOiBob3QgaGlnaC1wcmVzc3VyZSBnYXNcbiAgICAgIGNvbnN0IHQgPSAodSAtIDAuMzc1KSAvIDAuMjU7XG4gICAgICBjb25zdCBjID0gUGhhc2VyLkRpc3BsYXkuQ29sb3IuSW50ZXJwb2xhdGUuQ29sb3JXaXRoQ29sb3IoaG90UmVkLCB3YXJtQW1iZXIsIDEwMCwgdCAqIDQwKTtcbiAgICAgIHJldHVybiBQaGFzZXIuRGlzcGxheS5Db2xvci5HZXRDb2xvcihjLnIsIGMuZywgYy5iKTtcbiAgICB9IGVsc2UgaWYgKHUgPCAwLjg3NSkge1xuICAgICAgLy8gQ29uZGVuc2VyIG91dGxldCB0byBFeHBhbnNpb24gVmFsdmU6IHdhcm0gbGlxdWlkXG4gICAgICBjb25zdCB0ID0gKHUgLSAwLjYyNSkgLyAwLjI1O1xuICAgICAgY29uc3QgYyA9IFBoYXNlci5EaXNwbGF5LkNvbG9yLkludGVycG9sYXRlLkNvbG9yV2l0aENvbG9yKHdhcm1BbWJlciwgY29sZEN5YW4sIDEwMCwgdCAqIDE4KTtcbiAgICAgIHJldHVybiBQaGFzZXIuRGlzcGxheS5Db2xvci5HZXRDb2xvcihjLnIsIGMuZywgYy5iKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRXhwYW5zaW9uIHZhbHZlIG91dGxldDogZmxhc2hpbmcgaWN5IGNvbGQgbWlzdCFcbiAgICAgIHJldHVybiAweDFiN2JmZjtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhTXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGFNcyAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMudGltZUFjYyArPSBkdDtcblxuICAgIGlmICghdGhpcy5zaW0pIHJldHVybjtcbiAgICBjb25zdCBzID0gdGhpcy5zaW0uc3RhdGU7XG5cbiAgICAvLyBTcGluIGZhbiBhbmdsZXMgcHJvcG9ydGlvbmFsIHRvIGZhbiBzbGlkZXJzXG4gICAgdGhpcy5ldmFwRmFuQW5nbGUgKz0gZHQgKiAoMi41ICsgKHMuY29udHJvbHMuZXZhcEZhbiAvIDEwMCkgKiAxNCk7XG4gICAgdGhpcy5jb25kRmFuQW5nbGUgKz0gZHQgKiAoMi41ICsgKHMuY29udHJvbHMuY29uZEZhbiAvIDEwMCkgKiAxNCk7XG5cbiAgICAvLyBNb3ZlIHBoYXNlLWNoYW5nZSBidWJibGVzIGFyb3VuZCB0aGUgbG9vcFxuICAgIGNvbnN0IGJ1YmJsZVNwZWVkID0gMC4wOCArIHMuZmxvd1JhdGUgKiAwLjE0O1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJ1YmJsZXMpIHtcbiAgICAgIGIudSA9IChiLnUgKyBidWJibGVTcGVlZCAqIGR0KSAlIDE7XG4gICAgfVxuXG4gICAgLy8gQ29tcHJlc3NvciB2aWJyYXRpb24gd2hlbiB1bmRlciBoaWdoIHByZXNzdXJlIC8gb3ZlcmhlYXRcbiAgICBjb25zdCB2aWJBbXAgPSBzLm92ZXJoZWF0TGV2ZWwgPiAyNSA/IDEuNSArIChzLm92ZXJoZWF0TGV2ZWwgLyAxMDApICogMy4wIDogcy5jb250cm9scy5jb21wcmVzc29yUHJlc3N1cmUgPiA4MCA/IDAuOCA6IDA7XG4gICAgdGhpcy5jb21wU3ByaXRlLnNldFBvc2l0aW9uKFxuICAgICAgdGhpcy5sYXlvdXQuY3ggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiB2aWJBbXAsXG4gICAgICB0aGlzLmxheW91dC50b3AgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiB2aWJBbXBcbiAgICApO1xuXG4gICAgLy8gSGFuZGxlIERlZnJvc3QgSGVhdGVyIGRyYWdnaW5nICYgbWVsdGluZ1xuICAgIHRoaXMudXBkYXRlRGVmcm9zdEhlYXRlcihkdCwgcyk7XG5cbiAgICAvLyBVcGRhdGUgc3Bpcml0c1xuICAgIHRoaXMudXBkYXRlU3Bpcml0KHRoaXMuZnJvc3RTcGlyaXQsIGR0KTtcbiAgICB0aGlzLnVwZGF0ZVNwaXJpdCh0aGlzLnN0ZWFtU3Bpcml0LCBkdCk7XG5cbiAgICAvLyBPY2Nhc2lvbmFsIGNoZWVyZnVsIHNwaXJpdCBjYW1lbyB3aGVuIENPUCA+PSAzLjUhXG4gICAgaWYgKHRoaXMuaXNQbGF5aW5nICYmICF0aGlzLmlzUGF1c2VkKSB7XG4gICAgICB0aGlzLnNwaXJpdENvb2xkb3duIC09IGR0O1xuICAgICAgaWYgKHRoaXMuc3Bpcml0Q29vbGRvd24gPD0gMCAmJiBzLmNvcCA+PSAzLjUgJiYgcy5mcm9zdExldmVsIDwgMTUgJiYgcy5vdmVyaGVhdExldmVsIDwgMjApIHtcbiAgICAgICAgdGhpcy5zcGlyaXRDb29sZG93biA9IDE0O1xuICAgICAgICBpZiAoTWF0aC5yYW5kb20oKSA8IDAuNSkge1xuICAgICAgICAgIHRoaXMucG9wU3Bpcml0KHRoaXMuZnJvc3RTcGlyaXQsIDAsIGBDT1AgJHtzLmNvcC50b0ZpeGVkKDEpfSFcXG5TdXBlciBjaGlsbCFgLCAzLjIpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMucG9wU3Bpcml0KHRoaXMuc3RlYW1TcGlyaXQsIDAsIGAke01hdGgucm91bmQocy5jb3AgKiAxMDApfSUgZWZmaWNpZW5jeSFcXG5Bd2Vzb21lIHR1bmluZyFgLCAzLjIpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ3BvcCcsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBzdGVhbSBwdWZmcyAmIHdlYXRoZXIgZHJvcHNcbiAgICB0aGlzLnVwZGF0ZVBhcnRpY2xlcyhkdCwgcyk7XG5cbiAgICAvLyBVcGRhdGUgbGl2ZSBjb21wb25lbnQgdGVsZW1ldHJ5IGxhYmVsc1xuICAgIHRoaXMubGFiZWxFdmFwLnNldFRleHQoYEVWQVBPUkFUT1IgXHUyMDIyICR7cy5ldmFwVGVtcEMudG9GaXhlZCgxKX1cdTAwQjBDYCk7XG4gICAgdGhpcy5sYWJlbENvbXAuc2V0VGV4dChgQ09NUFJFU1NPUiBcdTIwMjIgJHtzLmhpZ2hQcmVzc3VyZUJhci50b0ZpeGVkKDEpfSBiYXJgKTtcbiAgICB0aGlzLmxhYmVsQ29uZC5zZXRUZXh0KGBDT05ERU5TRVIgXHUyMDIyICR7cy5jb25kVGVtcEMudG9GaXhlZCgxKX1cdTAwQjBDYCk7XG4gICAgdGhpcy5sYWJlbFZhbHZlLnNldFRleHQoYEVYUEFOU0lPTiBWQUxWRSBcdTIwMjIgJHtNYXRoLnJvdW5kKHMuY29udHJvbHMudmFsdmVPcGVuaW5nKX0lYCk7XG5cbiAgICAvLyBSZWRyYXcgZHluYW1pYyBncmFwaGljc1xuICAgIHRoaXMuZHJhd1pvbmVzQW5kV2VhdGhlcihzKTtcbiAgICB0aGlzLmRyYXdQaXBlc0FuZEJ1YmJsZXMocyk7XG4gICAgdGhpcy5kcmF3SGlnaGxpZ2h0UmluZygpO1xuICAgIHRoaXMuZHJhd0Z4KHMpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEZWZyb3N0SGVhdGVyKGR0OiBudW1iZXIsIHM6IFRoZXJtb1N0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyBsZWZ0LCB0b3AsIGJvdHRvbSwgZG9ja1gsIGRvY2tZLCBjb21wU2NhbGUgfSA9IHRoaXMubGF5b3V0O1xuICAgIGlmICh0aGlzLmRyYWdnaW5nVG9yY2ggJiYgdGhpcy5pc1BsYXlpbmcgJiYgIXRoaXMuaXNQYXVzZWQpIHtcbiAgICAgIHRoaXMudG9yY2hTcHJpdGUuc2V0UG9zaXRpb24oXG4gICAgICAgIFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLnRvcmNoU3ByaXRlLngsIHRoaXMucG9pbnRlclgsIDAuMzUpLFxuICAgICAgICBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy50b3JjaFNwcml0ZS55LCB0aGlzLnBvaW50ZXJZLCAwLjM1KVxuICAgICAgKTtcbiAgICAgIC8vIE5venpsZSB0aXAgaXMgc2xpZ2h0bHkgdG8gdGhlIHJpZ2h0IG9mIHRvcmNoIGNlbnRlclxuICAgICAgY29uc3Qgbm96emxlWCA9IHRoaXMudG9yY2hTcHJpdGUueCArIDc2ICogY29tcFNjYWxlO1xuICAgICAgY29uc3Qgbm96emxlWSA9IHRoaXMudG9yY2hTcHJpdGUueSAtIDEwICogY29tcFNjYWxlO1xuXG4gICAgICBjb25zdCBzd2VlcFJhZGl1cyA9IHRoaXMuc2ltLmhhc1VwZ3JhZGUoJ3R1cmJvX2RlZnJvc3QnKSA/IDc2IDogNTQ7XG4gICAgICBsZXQgbWVsdGVkQW55ID0gZmFsc2U7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgICBjb25zdCBzZWdZID0gUGhhc2VyLk1hdGguTGluZWFyKHRvcCArIDI4LCBib3R0b20gLSAyOCwgKGkgKyAwLjUpIC8gNCk7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKG5venpsZVgsIG5venpsZVksIGxlZnQsIHNlZ1kpO1xuICAgICAgICBpZiAoZGlzdCA8IHN3ZWVwUmFkaXVzKSB7XG4gICAgICAgICAgY29uc3QgbWVsdGVkID0gdGhpcy5zaW0uYXBwbHlEZWZyb3N0KGksIGR0KTtcbiAgICAgICAgICBpZiAobWVsdGVkID4gMCkge1xuICAgICAgICAgICAgbWVsdGVkQW55ID0gdHJ1ZTtcbiAgICAgICAgICAgIC8vIFNwYXduIHNpenpsaW5nIHN0ZWFtIHB1ZmZzIVxuICAgICAgICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCAwLjU1KSB7XG4gICAgICAgICAgICAgIHRoaXMuc3RlYW1QdWZmcy5wdXNoKHtcbiAgICAgICAgICAgICAgICB4OiBsZWZ0ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjYsXG4gICAgICAgICAgICAgICAgeTogc2VnWSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDI0LFxuICAgICAgICAgICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAzNSxcbiAgICAgICAgICAgICAgICB2eTogLTM1IC0gTWF0aC5yYW5kb20oKSAqIDQ1LFxuICAgICAgICAgICAgICAgIGxpZmU6IDAsXG4gICAgICAgICAgICAgICAgbWF4TGlmZTogMC42NSArIE1hdGgucmFuZG9tKCkgKiAwLjM1LFxuICAgICAgICAgICAgICAgIHJhZGl1czogNiArIE1hdGgucmFuZG9tKCkgKiA4LFxuICAgICAgICAgICAgICAgIGNvbG9yOiAweGU4ZjhmZixcbiAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAobWVsdGVkQW55KSB7XG4gICAgICAgIHRoaXMuYXVkaW8/LnBsYXlTZngoJ3NpenpsZScsIHsgdm9sdW1lOiAwLjQ1LCBtaW5HYXBNczogMTkwIH0pO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRvcmNoU3ByaXRlLnNldFBvc2l0aW9uKFxuICAgICAgICBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy50b3JjaFNwcml0ZS54LCBkb2NrWCwgMC4xNiksXG4gICAgICAgIFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLnRvcmNoU3ByaXRlLnksIGRvY2tZLCAwLjE2KVxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNwaXJpdChzcDogU3Bpcml0U3RhdGUsIGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXNwLnZpc2libGUpIHJldHVybjtcbiAgICBzcC50aW1lciAtPSBkdDtcbiAgICBzcC5ib2JQaGFzZSArPSBkdCAqIDQuNTtcbiAgICBpZiAoc3AudGltZXIgPD0gMCkge1xuICAgICAgc3AudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgc3Auc3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgc3AuYnViYmxlQmcuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICBzcC5idWJibGVUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGJvYlkgPSBNYXRoLnNpbihzcC5ib2JQaGFzZSkgKiA1O1xuICAgIGNvbnN0IHggPSBzcC5iYXNlWDtcbiAgICBjb25zdCB5ID0gc3AuYmFzZVkgKyBib2JZO1xuICAgIHNwLnNwcml0ZS5zZXRQb3NpdGlvbih4LCB5KTtcblxuICAgIGNvbnN0IGJ3ID0gTWF0aC5tYXgoMTA4LCBzcC5idWJibGVUZXh0LndpZHRoICsgMTgpO1xuICAgIGNvbnN0IGJoID0gc3AuYnViYmxlVGV4dC5oZWlnaHQgKyAxMjtcbiAgICBjb25zdCBieCA9IHg7XG4gICAgY29uc3QgYnkgPSB5IC0gNTQgKiB0aGlzLmxheW91dC5jb21wU2NhbGUgLSBiaCAqIDAuNSAtIDEwO1xuXG4gICAgc3AuYnViYmxlVGV4dC5zZXRQb3NpdGlvbihieCwgYnkpO1xuICAgIHNwLmJ1YmJsZUJnLmNsZWFyKCk7XG4gICAgc3AuYnViYmxlQmcuZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjk1KTtcbiAgICBzcC5idWJibGVCZy5saW5lU3R5bGUoMiwgMHgxMDI1NDIsIDEpO1xuICAgIHNwLmJ1YmJsZUJnLmZpbGxSb3VuZGVkUmVjdChieCAtIGJ3IC8gMiwgYnkgLSBiaCAvIDIsIGJ3LCBiaCwgMTApO1xuICAgIHNwLmJ1YmJsZUJnLnN0cm9rZVJvdW5kZWRSZWN0KGJ4IC0gYncgLyAyLCBieSAtIGJoIC8gMiwgYncsIGJoLCAxMCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBhcnRpY2xlcyhkdDogbnVtYmVyLCBzOiBUaGVybW9TdGF0ZSk6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnN0ZWFtUHVmZnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnN0ZWFtUHVmZnNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3RlYW1QdWZmcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgeyB3LCBoIH0gPSB0aGlzLmxheW91dDtcbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy53ZWF0aGVyRHJvcHMpIHtcbiAgICAgIGNvbnN0IHNwZWVkTXVsdCA9IHMud2VhdGhlcktpbmQgPT09ICdzdG9ybScgPyAyLjQgOiBzLndlYXRoZXJLaW5kID09PSAnZnJvc3QnID8gMC42NSA6IDEuMDtcbiAgICAgIGQueCArPSAoZC52eCAqIHNwZWVkTXVsdCAqIGR0KSAvIE1hdGgubWF4KDMwMCwgdyk7XG4gICAgICBkLnkgKz0gKGQudnkgKiBzcGVlZE11bHQgKiBkdCkgLyBNYXRoLm1heCgzMDAsIGgpO1xuICAgICAgaWYgKGQueSA+IDEpIHtcbiAgICAgICAgZC55ID0gMDtcbiAgICAgICAgZC54ID0gTWF0aC5yYW5kb20oKTtcbiAgICAgIH1cbiAgICAgIGlmIChkLnggPCAwKSBkLnggKz0gMTtcbiAgICAgIGlmIChkLnggPiAxKSBkLnggLT0gMTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdab25lc0FuZFdlYXRoZXIoczogVGhlcm1vU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy56b25lR2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBjb25zdCB7IHcsIGgsIGN4IH0gPSB0aGlzLmxheW91dDtcblxuICAgIC8vIFN1YnRsZSBJbmRvb3IgKGxlZnQpIGNvb2wgdGludCAmIE91dGRvb3IgKHJpZ2h0KSB3ZWF0aGVyIHRpbnRcbiAgICBnLmZpbGxTdHlsZSgweDFiNjZjOSwgMC4wOCk7XG4gICAgZy5maWxsUmVjdCgwLCAwLCBjeCwgaCk7XG5cbiAgICBjb25zdCBvdXRUaW50ID1cbiAgICAgIHMud2VhdGhlcktpbmQgPT09ICdoZWF0d2F2ZSdcbiAgICAgICAgPyAweGZmNWEzNlxuICAgICAgICA6IHMud2VhdGhlcktpbmQgPT09ICdzdW5ueSdcbiAgICAgICAgPyAweGZmOWUzOFxuICAgICAgICA6IHMud2VhdGhlcktpbmQgPT09ICdmcm9zdCcgfHwgcy53ZWF0aGVyS2luZCA9PT0gJ2NoaWxseSdcbiAgICAgICAgPyAweDRiYzhmZlxuICAgICAgICA6IDB4NWM4NWI4O1xuICAgIGcuZmlsbFN0eWxlKG91dFRpbnQsIDAuMDgpO1xuICAgIGcuZmlsbFJlY3QoY3gsIDAsIHcgLSBjeCwgaCk7XG5cbiAgICAvLyBTdWJ0bGUgYXJjaGl0ZWN0dXJhbCB0aGVybWFsIHdhbGwgZGl2aWRlciBkb3duIHRoZSBjZW50ZXJcbiAgICBnLmxpbmVTdHlsZSgyLCAweDdjYjhlOCwgMC4yMik7XG4gICAgZm9yIChsZXQgeSA9IDIwOyB5IDwgaCAtIDIwOyB5ICs9IDE2KSB7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oY3gsIHkpO1xuICAgICAgZy5saW5lVG8oY3gsIHkgKyA4KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIE91dGRvb3Igd2VhdGhlciBwYXJ0aWNsZXMgb24gcmlnaHQgaGFsZlxuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLndlYXRoZXJEcm9wcykge1xuICAgICAgY29uc3QgcHggPSBjeCArIDE2ICsgZC54ICogKHcgLSBjeCAtIDI0KTtcbiAgICAgIGNvbnN0IHB5ID0gZC55ICogaDtcbiAgICAgIGlmIChzLndlYXRoZXJLaW5kID09PSAnZnJvc3QnIHx8IHMud2VhdGhlcktpbmQgPT09ICdjaGlsbHknKSB7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4Y2ZmNGZmLCBkLmFscGhhKTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHB4LCBweSwgZC5zaXplICogMC45KTtcbiAgICAgIH0gZWxzZSBpZiAocy53ZWF0aGVyS2luZCA9PT0gJ3N0b3JtJykge1xuICAgICAgICBnLmxpbmVTdHlsZSgxLjUsIDB4OGFkOGZmLCBkLmFscGhhKTtcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgZy5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZy5saW5lVG8ocHggLSA2LCBweSArIDE0KTtcbiAgICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgICB9IGVsc2UgaWYgKHMud2VhdGhlcktpbmQgPT09ICdoZWF0d2F2ZScgfHwgcy53ZWF0aGVyS2luZCA9PT0gJ3N1bm55Jykge1xuICAgICAgICBnLmZpbGxTdHlsZSgweGZmYmU1NSwgZC5hbHBoYSAqIDAuNik7XG4gICAgICAgIGcuZmlsbENpcmNsZShweCwgcHksIGQuc2l6ZSAqIDEuMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGlwZXNBbmRCdWJibGVzKHM6IFRoZXJtb1N0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMucGlwZUdmeDtcbiAgICBnLmNsZWFyKCk7XG4gICAgY29uc3QgeyBsZWZ0LCByaWdodCwgdG9wLCBib3R0b20sIHBpcGVXIH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBjb3JuZXJSID0gMTg7XG5cbiAgICAvLyAxLiBPdXRlciBkYXJrIG1ldGFsbGljIHBpcGUgc2hlbGxcbiAgICBnLmxpbmVTdHlsZShwaXBlVyArIDgsIDB4MDkxMzIyLCAwLjk1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGxlZnQsIHRvcCwgcmlnaHQgLSBsZWZ0LCBib3R0b20gLSB0b3AsIGNvcm5lclIpO1xuXG4gICAgZy5saW5lU3R5bGUocGlwZVcgKyA0LCAweDNiNTg3OCwgMC44NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChsZWZ0LCB0b3AsIHJpZ2h0IC0gbGVmdCwgYm90dG9tIC0gdG9wLCBjb3JuZXJSKTtcblxuICAgIC8vIDIuIFNlZ21lbnRlZCBpbm5lciB0aGVybWFsIGZsdWlkIGNvbG9yXG4gICAgY29uc3Qgc2VncyA9IDM2O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2VnczsgaSsrKSB7XG4gICAgICBjb25zdCB1MCA9IGkgLyBzZWdzO1xuICAgICAgY29uc3QgdTEgPSAoaSArIDEpIC8gc2VncztcbiAgICAgIGNvbnN0IHAwID0gdGhpcy5zYW1wbGVMb29wKHUwKTtcbiAgICAgIGNvbnN0IHAxID0gdGhpcy5zYW1wbGVMb29wKHUxKTtcbiAgICAgIGNvbnN0IGNvbCA9IHRoaXMuZ2V0U2VnbWVudENvbG9yKCh1MCArIHUxKSAqIDAuNSwgcyk7XG4gICAgICBnLmxpbmVTdHlsZShwaXBlVyAtIDMsIGNvbCwgMC45Mik7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8ocDAueCwgcDAueSk7XG4gICAgICBnLmxpbmVUbyhwMS54LCBwMS55KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIDMuIFN1YnRsZSBzcGVjdWxhciBoaWdobGlnaHRcbiAgICBnLmxpbmVTdHlsZSgyLjUsIDB4ZmZmZmZmLCAwLjIyKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGxlZnQsIHRvcCwgcmlnaHQgLSBsZWZ0LCBib3R0b20gLSB0b3AsIGNvcm5lclIpO1xuXG4gICAgLy8gNC4gUGhhc2UtY2hhbmdlIGJ1YmJsZXMgJiBsaXF1aWQgZHJvcGxldHMhXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYnViYmxlcykge1xuICAgICAgY29uc3QgcCA9IHRoaXMuc2FtcGxlTG9vcChiLnUpO1xuICAgICAgY29uc3QgbGF0ID0gYi5vZmZzZXQgKiAocGlwZVcgKiAwLjU1KSArIE1hdGguc2luKHRoaXMudGltZUFjYyAqIDQgKyBiLndvYmJsZVBoYXNlKSAqIDEuNTtcbiAgICAgIGNvbnN0IGJ4ID0gcC54ICsgcC5ueCAqIGxhdDtcbiAgICAgIGNvbnN0IGJ5ID0gcC55ICsgcC5ueSAqIGxhdDtcblxuICAgICAgaWYgKGIudSA8IDAuMjUpIHtcbiAgICAgICAgLy8gRXZhcG9yYXRvcjogbGlxdWlkIGRyb3BsZXRzIGJvaWxpbmcgaW50byBob2xsb3cgdmFwb3IgYnViYmxlcyFcbiAgICAgICAgY29uc3QgYm9pbFJhdGlvID0gYi51IC8gMC4yNTtcbiAgICAgICAgaWYgKGJvaWxSYXRpbyA8IDAuNCkge1xuICAgICAgICAgIGcuZmlsbFN0eWxlKDB4YmVmMmZmLCAwLjkpO1xuICAgICAgICAgIGcuZmlsbENpcmNsZShieCwgYnksIGIuc2l6ZSAqIDAuNzIpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGcubGluZVN0eWxlKDEuNiwgMHhlOGZiZmYsIDAuOTUpO1xuICAgICAgICAgIGcuc3Ryb2tlQ2lyY2xlKGJ4LCBieSwgYi5zaXplICogKDAuODUgKyBib2lsUmF0aW8gKiAwLjQ1KSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYi51IDwgMC42MjUpIHtcbiAgICAgICAgLy8gSG90IGhpZ2gtcHJlc3N1cmUgdmFwb3IgcmluZ3NcbiAgICAgICAgZy5saW5lU3R5bGUoMS42LCAweGZmZjBkNCwgMC44NSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKGJ4LCBieSwgYi5zaXplICogMS4wNSk7XG4gICAgICB9IGVsc2UgaWYgKGIudSA8IDAuODc1KSB7XG4gICAgICAgIC8vIENvbmRlbnNlciAtPiBWYWx2ZTogY29uZGVuc2luZyBpbnRvIGRlbnNlIHdhcm0gbGlxdWlkIGRyb3BsZXRzXG4gICAgICAgIGcuZmlsbFN0eWxlKDB4ZmZlMWE2LCAwLjkyKTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKGJ4LCBieSwgYi5zaXplICogMC43NSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBFeHBhbnNpb24gVmFsdmUgb3V0bGV0OiBmbGFzaGluZyBjb2xkIG1pc3Qgc3ByYXkhXG4gICAgICAgIGcuZmlsbFN0eWxlKDB4OWJlOWZmLCAwLjk1KTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKGJ4LCBieSwgYi5zaXplICogMC41NSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SGlnaGxpZ2h0UmluZygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5oaWdobGlnaHRHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGlmICghdGhpcy5oaWdobGlnaHRUYXJnZXQpIHJldHVybjtcblxuICAgIGNvbnN0IHB1bHNlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLnRpbWVBY2MgKiA1LjUpO1xuICAgIGNvbnN0IHsgbGVmdCwgcmlnaHQsIHRvcCwgYm90dG9tLCBjeCwgY3ksIGRvY2tYLCBkb2NrWSwgY29tcFNjYWxlIH0gPSB0aGlzLmxheW91dDtcbiAgICBnLmxpbmVTdHlsZSg0LCAweDM4ZDlmZiwgMC40NSArIHB1bHNlICogMC41KTtcblxuICAgIGNvbnN0IHIgPSA3NCAqIGNvbXBTY2FsZSArIHB1bHNlICogODtcbiAgICBpZiAodGhpcy5oaWdobGlnaHRUYXJnZXQgPT09ICdldmFwb3JhdG9yJyB8fCB0aGlzLmhpZ2hsaWdodFRhcmdldCA9PT0gJ2FsbCcpIHtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKGxlZnQsIGN5LCByKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuaGlnaGxpZ2h0VGFyZ2V0ID09PSAnY29tcHJlc3NvcicgfHwgdGhpcy5oaWdobGlnaHRUYXJnZXQgPT09ICdhbGwnKSB7XG4gICAgICBnLnN0cm9rZUNpcmNsZShjeCwgdG9wLCByKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuaGlnaGxpZ2h0VGFyZ2V0ID09PSAnY29uZGVuc2VyJyB8fCB0aGlzLmhpZ2hsaWdodFRhcmdldCA9PT0gJ2FsbCcpIHtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHJpZ2h0LCBjeSwgcik7XG4gICAgfVxuICAgIGlmICh0aGlzLmhpZ2hsaWdodFRhcmdldCA9PT0gJ3ZhbHZlJyB8fCB0aGlzLmhpZ2hsaWdodFRhcmdldCA9PT0gJ2FsbCcpIHtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKGN4LCBib3R0b20sIHIgKiAwLjg1KTtcbiAgICB9XG4gICAgaWYgKHRoaXMuaGlnaGxpZ2h0VGFyZ2V0ID09PSAnZGVmcm9zdCcpIHtcbiAgICAgIGcubGluZVN0eWxlKDQsIDB4ZmZiZTNkLCAwLjU1ICsgcHVsc2UgKiAwLjQ1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKGRvY2tYLCBkb2NrWSwgNTQgKiBjb21wU2NhbGUgKyBwdWxzZSAqIDYpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Z4KHM6IFRoZXJtb1N0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZnhHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGNvbnN0IHsgbGVmdCwgcmlnaHQsIHRvcCwgYm90dG9tLCBjeSwgY29tcFNjYWxlLCBkb2NrWCwgZG9ja1kgfSA9IHRoaXMubGF5b3V0O1xuXG4gICAgLy8gMS4gUm90YXRpbmcgdHJhbnNsdWNlbnQgZmFuIGJsYWRlIG92ZXJsYXlzIG9uIEV2YXBvcmF0b3IgJiBDb25kZW5zZXJcbiAgICB0aGlzLmRyYXdGYW5CbGFkZXMoZywgbGVmdCwgY3ksIDQyICogY29tcFNjYWxlLCB0aGlzLmV2YXBGYW5BbmdsZSwgMHg3Y2U4ZmYpO1xuICAgIHRoaXMuZHJhd0ZhbkJsYWRlcyhnLCByaWdodCwgY3ksIDU2ICogY29tcFNjYWxlLCB0aGlzLmNvbmRGYW5BbmdsZSwgMHhmZmIzOGEpO1xuXG4gICAgLy8gMi4gSWNlIGNyeXN0YWxzIG9uIHRoZSA0IEV2YXBvcmF0b3IgcGlwZSBzZWdtZW50c1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBjb25zdCBmID0gcy5mcm9zdFNlZ21lbnRzW2ldO1xuICAgICAgaWYgKGYgPD0gMC4wNCkgY29udGludWU7XG4gICAgICBjb25zdCBzZWdZID0gUGhhc2VyLk1hdGguTGluZWFyKHRvcCArIDI4LCBib3R0b20gLSAyOCwgKGkgKyAwLjUpIC8gNCk7XG4gICAgICBjb25zdCByID0gMTAgKyBmICogMjQ7XG4gICAgICBnLmZpbGxTdHlsZSgweGM4ZjZmZiwgMC40ICsgZiAqIDAuNSk7XG4gICAgICBnLmxpbmVTdHlsZSgyLCAweGZmZmZmZiwgMC44NSk7XG5cbiAgICAgIC8vIERyYXcgY3Jpc3AgZGlhbW9uZC9jcnlzdGFsIGNsdXN0ZXJcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhsZWZ0LCBzZWdZIC0gcik7XG4gICAgICBnLmxpbmVUbyhsZWZ0ICsgciAqIDAuODUsIHNlZ1kpO1xuICAgICAgZy5saW5lVG8obGVmdCwgc2VnWSArIHIpO1xuICAgICAgZy5saW5lVG8obGVmdCAtIHIgKiAwLjg1LCBzZWdZKTtcbiAgICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgICBnLmZpbGxQYXRoKCk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gU2Vjb25kYXJ5IHNpZGUgc2hhcmRcbiAgICAgIGcuZmlsbFN0eWxlKDB4N2FlNGZmLCAwLjU1ICogZik7XG4gICAgICBnLmZpbGxDaXJjbGUobGVmdCArIHIgKiAwLjQsIHNlZ1kgLSByICogMC4zNSwgciAqIDAuMzIpO1xuICAgIH1cblxuICAgIC8vIDMuIFB1bHNpbmcgZG9jayByaW5nIGlmIGZyb3N0IGlzIHByZXNlbnQgYW5kIHRvcmNoIGlzIGlkbGVcbiAgICBpZiAocy5mcm9zdExldmVsID49IDE4ICYmICF0aGlzLmRyYWdnaW5nVG9yY2gpIHtcbiAgICAgIGNvbnN0IHAgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLnRpbWVBY2MgKiA3KTtcbiAgICAgIGcubGluZVN0eWxlKDMsIDB4ZmZiZTNkLCAwLjQ1ICsgcCAqIDAuNTUpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoZG9ja1gsIGRvY2tZLCA0NCAqIGNvbXBTY2FsZSArIHAgKiA4KTtcbiAgICB9XG5cbiAgICAvLyA0LiBCbG93dG9yY2ggZmxhbWUgY29uZSB3aGVuIGFjdGl2ZWx5IGRyYWdnaW5nXG4gICAgaWYgKHRoaXMuZHJhZ2dpbmdUb3JjaCkge1xuICAgICAgY29uc3Qgbm96emxlWCA9IHRoaXMudG9yY2hTcHJpdGUueCArIDY4ICogY29tcFNjYWxlO1xuICAgICAgY29uc3Qgbm96emxlWSA9IHRoaXMudG9yY2hTcHJpdGUueSAtIDEwICogY29tcFNjYWxlO1xuICAgICAgY29uc3QgZmxpY2tlciA9IDAuODUgKyBNYXRoLnJhbmRvbSgpICogMC4zNTtcbiAgICAgIGNvbnN0IGZsYW1lTGVuID0gKHRoaXMuc2ltLmhhc1VwZ3JhZGUoJ3R1cmJvX2RlZnJvc3QnKSA/IDY4IDogNDgpICogZmxpY2tlcjtcblxuICAgICAgZy5maWxsU3R5bGUoMHhmZjZiMmIsIDAuNzIpO1xuICAgICAgZy5maWxsVHJpYW5nbGUobm96emxlWCwgbm96emxlWSAtIDgsIG5venpsZVgsIG5venpsZVkgKyA4LCBub3p6bGVYICsgZmxhbWVMZW4sIG5venpsZVkpO1xuICAgICAgZy5maWxsU3R5bGUoMHhmZmUxNjksIDAuOSk7XG4gICAgICBnLmZpbGxUcmlhbmdsZShub3p6bGVYLCBub3p6bGVZIC0gNCwgbm96emxlWCwgbm96emxlWSArIDQsIG5venpsZVggKyBmbGFtZUxlbiAqIDAuNjIsIG5venpsZVkpO1xuICAgIH1cblxuICAgIC8vIDUuIFN0ZWFtIHB1ZmZzIGZyb20gZGVmcm9zdGluZ1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnN0ZWFtUHVmZnMpIHtcbiAgICAgIGNvbnN0IHQgPSBwLmxpZmUgLyBwLm1heExpZmU7XG4gICAgICBnLmZpbGxTdHlsZShwLmNvbG9yLCAoMSAtIHQpICogMC43NSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksIHAucmFkaXVzICogKDAuNyArIHQgKiAwLjkpKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdGYW5CbGFkZXMoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgcmFkaXVzOiBudW1iZXIsXG4gICAgYW5nbGU6IG51bWJlcixcbiAgICBjb2xvcjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGcubGluZVN0eWxlKDMuNSwgY29sb3IsIDAuNTUpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gYW5nbGUgKyAoaSAqIE1hdGguUEkpIC8gMjtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyh4LCB5KTtcbiAgICAgIGcubGluZVRvKHggKyBNYXRoLmNvcyhhKSAqIHJhZGl1cywgeSArIE1hdGguc2luKGEpICogcmFkaXVzKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cbiAgICBnLmZpbGxTdHlsZShjb2xvciwgMC43KTtcbiAgICBnLmZpbGxDaXJjbGUoeCwgeSwgNCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgeyBDb25jZXB0RGVmLCBUdXRvcmlhbFN0ZXBEZWYsIFVwZ3JhZGVEZWYsIFdlYXRoZXJXYXZlRGVmIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgV0VBVEhFUl9XQVZFUzogV2VhdGhlcldhdmVEZWZbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIG5hbWU6ICdNaWxkIE1vcm5pbmcnLFxuICAgIGtpbmQ6ICdtaWxkJyxcbiAgICBvdXRkb29yVGVtcEM6IDI2LFxuICAgIG91dGRvb3JTd2luZ0M6IDEsXG4gICAgdGFyZ2V0SW5kb29yQzogMjEsXG4gICAgZHVyYXRpb25TZWM6IDQ1LFxuICAgIGhpbnQ6ICdHZW50bGUgb3V0ZG9vciB3YXJtdGguIEtlZXAgQ29tcHJlc3NvciAmIFZhbHZlIGJhbGFuY2VkIGZvciAzLjUrIENPUCEnLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgbmFtZTogJ1N1bm55IEFmdGVybm9vbicsXG4gICAga2luZDogJ3N1bm55JyxcbiAgICBvdXRkb29yVGVtcEM6IDMzLFxuICAgIG91dGRvb3JTd2luZ0M6IDIsXG4gICAgdGFyZ2V0SW5kb29yQzogMjEsXG4gICAgZHVyYXRpb25TZWM6IDUwLFxuICAgIGhpbnQ6ICdPdXRkb29yIGhlYXQgaXMgcmlzaW5nISBCb29zdCBPdXRkb29yIENvbmRlbnNlciBGYW4gdG8gZHVtcCBoZWF0IG91dHNpZGUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIG5hbWU6ICdIZWF0IFdhdmUgUGVhaycsXG4gICAga2luZDogJ2hlYXR3YXZlJyxcbiAgICBvdXRkb29yVGVtcEM6IDQwLFxuICAgIG91dGRvb3JTd2luZ0M6IDIuNSxcbiAgICB0YXJnZXRJbmRvb3JDOiAyMixcbiAgICBkdXJhdGlvblNlYzogNTUsXG4gICAgaGludDogJ1Njb3JjaGluZyBvdXRzaWRlISBXYXRjaCBDb21wcmVzc29yIG92ZXJoZWF0XHUyMDE0aGlnaCBvdXRkb29yIGFpcmZsb3cgaXMgdml0YWwuJyxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIG5hbWU6ICdDaGlsbHkgRXZlbmluZycsXG4gICAga2luZDogJ2NoaWxseScsXG4gICAgb3V0ZG9vclRlbXBDOiAxMixcbiAgICBvdXRkb29yU3dpbmdDOiAyLFxuICAgIHRhcmdldEluZG9vckM6IDIxLFxuICAgIGR1cmF0aW9uU2VjOiA1MCxcbiAgICBoaW50OiAnQ29vbCBldmVuaW5nIGFpciEgRWFzZSBvZmYgQ29tcHJlc3NvciBQcmVzc3VyZSBzbyB0aGUgYmx1ZSBjb2lsIGRvZXMgbm90IGZyZWV6ZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDUsXG4gICAgbmFtZTogJ0Zyb3N0IFNuYXAnLFxuICAgIGtpbmQ6ICdmcm9zdCcsXG4gICAgb3V0ZG9vclRlbXBDOiA0LFxuICAgIG91dGRvb3JTd2luZ0M6IDIsXG4gICAgdGFyZ2V0SW5kb29yQzogMjEsXG4gICAgZHVyYXRpb25TZWM6IDU1LFxuICAgIGhpbnQ6ICdGcmVlemluZyB3ZWF0aGVyISBLZWVwIEluZG9vciBGYW4gdXAgYW5kIHN3ZWVwIHRoZSBEZWZyb3N0IEhlYXRlciBvdmVyIGFueSBpY2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIG5hbWU6ICdTdG9ybSBGcm9udCcsXG4gICAga2luZDogJ3N0b3JtJyxcbiAgICBvdXRkb29yVGVtcEM6IDI4LFxuICAgIG91dGRvb3JTd2luZ0M6IDExLFxuICAgIHRhcmdldEluZG9vckM6IDIxLFxuICAgIGR1cmF0aW9uU2VjOiA2MCxcbiAgICBoaW50OiAnV2lsZCB0ZW1wZXJhdHVyZSBzd2luZ3MhIFJlYmFsYW5jZSBwcmVzc3VyZSwgdmFsdmUsIGFuZCBmYW5zIGFzIHRoZSBmcm9udCBwYXNzZXMuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwRGVmW10gPSBbXG4gIHtcbiAgICBpZDogMCxcbiAgICB0aXRsZTogJ1N0ZXAgMSBvZiA1IFx1MjAyMiBNZWV0IHRoZSBDbG9zZWQgTG9vcCcsXG4gICAgdGV4dDogJ1JlZnJpZ2VyYW50IGZsb3dzIGluIGEgY2lyY2xlOiBDb2xkIEV2YXBvcmF0b3IgKGxlZnQpIHNvYWtzIHVwIHJvb20gaGVhdCwgQ29tcHJlc3NvciAodG9wKSBzcXVlZXplcyBpdCBob3QsIENvbmRlbnNlciAocmlnaHQpIGR1bXBzIGhlYXQgb3V0c2lkZSwgYW5kIEV4cGFuc2lvbiBWYWx2ZSAoYm90dG9tKSBkcm9wcyB0aGUgcHJlc3N1cmUgYmFjayB0byBpY3kgbWlzdCEnLFxuICAgIGhpZ2hsaWdodDogJ2FsbCcsXG4gIH0sXG4gIHtcbiAgICBpZDogMSxcbiAgICB0aXRsZTogJ1N0ZXAgMiBvZiA1IFx1MjAyMiBDb21wcmVzc29yICYgQ29uZGVuc2VyJyxcbiAgICB0ZXh0OiAnVHJ5IG51ZGdpbmcgQ29tcHJlc3NvciBQcmVzc3VyZSAoYm90dG9tLWxlZnQgc2xpZGVyKS4gSGlnaGVyIHByZXNzdXJlIHB1c2hlcyBob3QgcmVkIHZhcG9yIHRvIHRoZSBDb25kZW5zZXIuIEtlZXAgT3V0ZG9vciBDb25kIEZhbiBzcGlubmluZyBzbyBpdCByZWxlYXNlcyBoZWF0IHdpdGhvdXQgb3ZlcmhlYXRpbmchJyxcbiAgICBoaWdobGlnaHQ6ICdjb21wcmVzc29yJyxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIHRpdGxlOiAnU3RlcCAzIG9mIDUgXHUyMDIyIEV4cGFuc2lvbiBWYWx2ZSBUaHJvdHRsaW5nJyxcbiAgICB0ZXh0OiAnVGhlIGJyYXNzIEV4cGFuc2lvbiBWYWx2ZSBzcXVlZXplcyBsaXF1aWQgaW50byBsb3ctcHJlc3N1cmUgbWlzdCBzbyBpdCBib2lscyBjb2xkIGluIHRoZSBFdmFwb3JhdG9yLiBUb28gY2xvc2VkICg8MzUlKSBmcmVlemVzIHRoZSBjb2lsOyB0b28gb3BlbiAoPjgwJSkgbG9zZXMgY29vbGluZyBwb3dlciEnLFxuICAgIGhpZ2hsaWdodDogJ3ZhbHZlJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIHRpdGxlOiAnU3RlcCA0IG9mIDUgXHUyMDIyIEFpbSBmb3IgMzAwXHUyMDEzNDAwJSBFZmZpY2llbmN5IChDT1AgMy4wKyknLFxuICAgIHRleHQ6ICdXYXRjaCB0aGUgdG9wLWxlZnQgQ09QIHJlYWRvdXQhIEJlY2F1c2UgYm9pbGluZyByZWZyaWdlcmFudCBtb3ZlcyBoZWF0IGluc3RlYWQgb2YgbWFraW5nIGl0LCBhIGJhbGFuY2VkIGxvb3AgaGl0cyBDT1AgMy4wIHRvIDQuMCsgKDMwMFx1MjAxMzQwMCUgZWZmaWNpZW5jeSkgYW5kIGVhcm5zIEdyZWVuIEVuZXJneSBQb2ludHMgKEdQKSEnLFxuICAgIGhpZ2hsaWdodDogJ2V2YXBvcmF0b3InLFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgdGl0bGU6ICdTdGVwIDUgb2YgNSBcdTIwMjIgRGVmcm9zdCBIZWF0ZXIgJiBVcGdyYWRlcycsXG4gICAgdGV4dDogJ0lmIGZyb3N0IGJ1aWxkcyBvbiB0aGUgYmx1ZSBFdmFwb3JhdG9yIHBpcGVzLCBncmFiIHRoZSB5ZWxsb3cgRGVmcm9zdCBIZWF0ZXIgKG9yIHRhcCB0aGUgb3JhbmdlIERlZnJvc3QgYnV0dG9uKSBhbmQgc3dlZXAgaXQgYWNyb3NzIHRoZSBpY2UhIFNwZW5kIEdQIGluIFVwZ3JhZGVzIHRvIGltcHJvdmUgeW91ciBsYWIuJyxcbiAgICBoaWdobGlnaHQ6ICdkZWZyb3N0JyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdERlZj4gPSB7XG4gIGxhdGVudF9oZWF0OiB7XG4gICAgaWQ6ICdsYXRlbnRfaGVhdCcsXG4gICAgdGl0bGU6ICdMYXRlbnQgSGVhdCAmIFBoYXNlIENoYW5nZScsXG4gICAgYm9keTogJ1doZW4gY29sZCBsaXF1aWQgcmVmcmlnZXJhbnQgYm9pbHMgaW50byBnYXMgaW5zaWRlIHRoZSBFdmFwb3JhdG9yLCBpdCBhYnNvcmJzIGEgSFVHRSBhbW91bnQgb2YgaGlkZGVuIFwibGF0ZW50XCIgaGVhdCBmcm9tIGluZG9vciBhaXJcdTIwMTRqdXN0IGxpa2Ugc3dlYXQgZXZhcG9yYXRpbmcgY29vbHMgeW91ciBza2luISBUaGVuIGluIHRoZSBDb25kZW5zZXIsIHR1cm5pbmcgZ2FzIGJhY2sgaW50byBsaXF1aWQgcmVsZWFzZXMgYWxsIHRoYXQgaGVhdCBvdXRkb29ycy4nLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgSFZBQzogRXZlcnkgcmVmcmlnZXJhdG9yLCBob21lIGFpciBjb25kaXRpb25lciwgYW5kIGhlYXQgcHVtcCB1c2VzIHRoaXMgZXhhY3QgcGhhc2UtY2hhbmdlIHRyaWNrIHRvIHB1bXAgaGVhdCB1cGhpbGwgZnJvbSBjb29sIHJvb21zIHRvIGhvdCBvdXRkb29ycy4nLFxuICB9LFxuICBjb3A6IHtcbiAgICBpZDogJ2NvcCcsXG4gICAgdGl0bGU6ICdDb2VmZmljaWVudCBvZiBQZXJmb3JtYW5jZSAoQ09QKScsXG4gICAgYm9keTogJ0NPUCBjb21wYXJlcyBob3cgbXVjaCBoZWF0IHlvdSBtb3ZlIHRvIGhvdyBtdWNoIGVsZWN0cmljaXR5IHlvdSBzcGVuZC4gQSBDT1Agb2YgMy41IG1lYW5zIDM1MCUgZWZmaWNpZW5jeTogZm9yIGV2ZXJ5IDEgdW5pdCBvZiBlbGVjdHJpY2l0eSBwb3dlcmluZyB0aGUgY29tcHJlc3NvciBhbmQgZmFucywgeW91ciBsb29wIG1vdmVzIDMuNSB1bml0cyBvZiBoZWF0IScsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBIVkFDOiBNb2Rlcm4gaGVhdCBwdW1wcyBhY2hpZXZlIENPUCAzLjBcdTIwMTM0LjUsIG1ha2luZyB0aGVtIDMgdG8gNCB0aW1lcyBtb3JlIGVmZmljaWVudCB0aGFuIGVsZWN0cmljIHNwYWNlIGhlYXRlcnMgKHdoaWNoIG1heCBvdXQgYXQgQ09QIDEuMCkuJyxcbiAgfSxcbiAgY29pbF9mcm9zdDoge1xuICAgIGlkOiAnY29pbF9mcm9zdCcsXG4gICAgdGl0bGU6ICdXaHkgRXZhcG9yYXRvciBDb2lscyBGcmVlemUnLFxuICAgIGJvZHk6ICdJZiB0aGUgRXhwYW5zaW9uIFZhbHZlIGlzIHBpbmNoZWQgdG9vIHRpZ2h0IG9yIEluZG9vciBGYW4gYWlyZmxvdyBpcyB0b28gbG93LCB0aGUgRXZhcG9yYXRvciBkcm9wcyBiZWxvdyAwXHUwMEIwQyAoMzJcdTAwQjBGKS4gTW9pc3R1cmUgZnJvbSB0aGUgYWlyIGZyZWV6ZXMgcmlnaHQgb250byB0aGUgY29wcGVyIHBpcGVzISBJY2UgYWN0cyBsaWtlIGEgYmxhbmtldCwgYmxvY2tpbmcgaGVhdCB0cmFuc2Zlci4nLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgSFZBQzogRGlydHkgYWlyIGZpbHRlcnMgb3IgbG93IGFpcmZsb3cgY2F1c2UgaG9tZSBBQyBjb2lscyB0byBpY2Ugb3Zlci4gRHJhZyB0aGUgUG9ydGFibGUgRGVmcm9zdCBIZWF0ZXIgYWNyb3NzIHRoZSBmcm96ZW4gYmx1ZSBwaXBlIHNlY3Rpb25zIHRvIG1lbHQgdGhlIGljZSEnLFxuICB9LFxuICBvdmVyaGVhdDoge1xuICAgIGlkOiAnb3ZlcmhlYXQnLFxuICAgIHRpdGxlOiAnQ29tcHJlc3NvciAmIENvbmRlbnNlciBPdmVyaGVhdCcsXG4gICAgYm9keTogJ1NxdWVlemluZyB2YXBvciB0byB2ZXJ5IGhpZ2ggcHJlc3N1cmUgY3JlYXRlcyBpbnRlbnNlIGhlYXQuIElmIHRoZSBPdXRkb29yIENvbmRlbnNlciBGYW4gaXMgdG9vIHNsb3dcdTIwMTRlc3BlY2lhbGx5IGR1cmluZyBhIEhlYXQgV2F2ZVx1MjAxNGhlYXQgZ2V0cyB0cmFwcGVkIGluIHRoZSByZWQgcGlwZXMgYW5kIHN0cmVzc2VzIHRoZSBDb21wcmVzc29yIG1vdG9yIScsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBIVkFDOiBPdXRkb29yIEFDIHVuaXRzIG5lZWQgY2xlYXIgYWlyZmxvdyBhbmQgY2xlYW4gZmlucyBzbyB0aGUgY29uZGVuc2VyIGZhbiBjYW4gcmVqZWN0IGhlYXQgc2FmZWx5IG9uIDEwMFx1MDBCMEYgc3VtbWVyIGRheXMuJyxcbiAgfSxcbiAgd2VhdGhlcl93YXZlOiB7XG4gICAgaWQ6ICd3ZWF0aGVyX3dhdmUnLFxuICAgIHRpdGxlOiAnQWRhcHRpbmcgdG8gU2hpZnRpbmcgV2VhdGhlcicsXG4gICAgYm9keTogJ091dGRvb3IgdGVtcGVyYXR1cmUgZGlyZWN0bHkgYWZmZWN0cyBob3cgaGFyZCB5b3VyIGhlYXQgcHVtcCBtdXN0IHdvcmsuIEhvdHRlciBvdXRzaWRlIGFpciBtZWFucyB0aGUgQ29uZGVuc2VyIG5lZWRzIG1vcmUgYWlyZmxvdyBhbmQgcHJlc3N1cmU7IGNoaWxseSB3ZWF0aGVyIG1lYW5zIGxvd2VyIHByZXNzdXJlIGFuZCBjYXJlZnVsIGZyb3N0IHByZXZlbnRpb24uJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLVdvcmxkIEhWQUM6IFNtYXJ0IHRoZXJtb3N0YXRzIGFuZCB2YXJpYWJsZS1zcGVlZCBoZWF0IHB1bXBzIGNvbnRpbnVvdXNseSBhZGp1c3QgY29tcHJlc3NvciBzcGVlZCBhbmQgdmFsdmUgb3BlbmluZyBhcyBvdXRkb29yIHdlYXRoZXIgY2hhbmdlcy4nLFxuICB9LFxuICB1cGdyYWRlczoge1xuICAgIGlkOiAndXBncmFkZXMnLFxuICAgIHRpdGxlOiAnR3JlZW4gRW5lcmd5IEhWQUMgVXBncmFkZXMnLFxuICAgIGJvZHk6ICdSdW5uaW5nIGF0IGhpZ2ggQ09QICgzLjArKSBlYXJucyBHcmVlbiBFbmVyZ3kgUG9pbnRzIChHUCkuIFNwZW5kIEdQIGluIHRoZSBVcGdyYWRlcyBtZW51IHRvIGluc3RhbGwgcmVhbCBlbmdpbmVlcmluZyBoYXJkd2FyZSBsaWtlIEludmVydGVyIENvbXByZXNzb3JzLCBGaW5uZWQgQ29wcGVyIENvaWxzLCBhbmQgU21hcnQgRXhwYW5zaW9uIFZhbHZlcyEnLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgSFZBQzogVXBncmFkaW5nIG9sZGVyIHNpbmdsZS1zcGVlZCBIVkFDIHVuaXRzIHRvIGludmVydGVyLWRyaXZlbiBjb2lscyBjdXRzIGJ1aWxkaW5nIGVuZXJneSB1c2UgYnkgMzBcdTIwMTM1MCUuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBVUEdSQURFUzogVXBncmFkZURlZltdID0gW1xuICB7XG4gICAgaWQ6ICd2YXJfZmFucycsXG4gICAgbmFtZTogJ1ZhcmlhYmxlLVNwZWVkIEVDIEZhbnMnLFxuICAgIGNvc3Q6IDI1LFxuICAgIHNob3J0RWZmZWN0OiAnKzI1JSBjb2lsIGFpcmZsb3cgZWZmZWN0aXZlbmVzcyAmIGxvd2VyIGZhbiBwb3dlciBkcmF3LicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ0VsZWN0cm9uaWNhbGx5IGNvbW11dGF0ZWQgKEVDKSBtb3RvcnMgYWRqdXN0IGZhbiBSUE0gc21vb3RobHkgdG8gc2F2ZSB3YXR0cy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0dXJib19kZWZyb3N0JyxcbiAgICBuYW1lOiAnQ2VyYW1pYyBUdXJibyBEZWZyb3N0ZXInLFxuICAgIGNvc3Q6IDMwLFxuICAgIHNob3J0RWZmZWN0OiAnUG9ydGFibGUgRGVmcm9zdCBIZWF0ZXIgbWVsdHMgY29pbCBpY2UgMnggZmFzdGVyIHdpdGggYSB3aWRlciBzd2VlcC4nLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdRdWljayBkZWZyb3N0IGN5Y2xlcyByZXN0b3JlIGhlYXQtZXhjaGFuZ2VyIGFpcmZsb3cgd2l0aCBtaW5pbWFsIGRvd250aW1lLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Zpbm5lZF9jb2lscycsXG4gICAgbmFtZTogJ01pY3JvLUZpbm5lZCBDb3BwZXIgQ29pbHMnLFxuICAgIGNvc3Q6IDM1LFxuICAgIHNob3J0RWZmZWN0OiAnKzIyJSBoZWF0IHRyYW5zZmVyIG9uIGJvdGggY29pbHMgZm9yIGhpZ2hlciBDT1AuJyxcbiAgICByZWFsV29ybGROb3RlOiAnRXh0cmEgc3VyZmFjZSBhcmVhIGxldHMgcmVmcmlnZXJhbnQgYm9pbCBhbmQgY29uZGVuc2UgYXQgZ2VudGxlciB0ZW1wZXJhdHVyZXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc21hcnRfZWV2JyxcbiAgICBuYW1lOiAnU21hcnQgRXhwYW5zaW9uIFZhbHZlIChFRVYpJyxcbiAgICBjb3N0OiA0NSxcbiAgICBzaG9ydEVmZmVjdDogJ1dpZGVyIHN3ZWV0IHNwb3QgZm9yIHRocm90dGxpbmcgJiArMjAlIGZyb3N0IHNhZmV0eSBtYXJnaW4uJyxcbiAgICByZWFsV29ybGROb3RlOiAnRWxlY3Ryb25pYyBFeHBhbnNpb24gVmFsdmVzIHVzZSBzZW5zb3JzIHRvIG1ldGVyIGV4YWN0IHN1cGVyaGVhdCBhdXRvbWF0aWNhbGx5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FudGlfZnJvc3QnLFxuICAgIG5hbWU6ICdIeWRyb3BoaWxpYyBDb2lsIENvYXRpbmcnLFxuICAgIGNvc3Q6IDUwLFxuICAgIHNob3J0RWZmZWN0OiAnU2xvd3MgaWNlIGJ1aWxkdXAgYnkgNDAlIGR1cmluZyBjb2xkIHdlYXRoZXIgd2F2ZXMuJyxcbiAgICByZWFsV29ybGROb3RlOiAnU3BlY2lhbCBjb2F0aW5ncyBzaGVkIHdhdGVyIGRyb3BsZXRzIGJlZm9yZSB0aGV5IGNhbiBmcmVlemUgaW50byB0aGljayBmcm9zdC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpbnZlcnRlcl9jb21wJyxcbiAgICBuYW1lOiAnSW52ZXJ0ZXIgU2Nyb2xsIENvbXByZXNzb3InLFxuICAgIGNvc3Q6IDU1LFxuICAgIHNob3J0RWZmZWN0OiAnLTIyJSBjb21wcmVzc29yIGVsZWN0cmljaXR5ICYgKzI1JSBvdmVyaGVhdCBwcm90ZWN0aW9uLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1ZhcmlhYmxlLWZyZXF1ZW5jeSBzY3JvbGwgY29tcHJlc3NvcnMgcnVuIHNtb290aGx5IGF0IHBlYWsgZWZmaWNpZW5jeS4nLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgVVBHUkFERVMsIFdFQVRIRVJfV0FWRVMgfSBmcm9tICcuLi9kYXRhL2NvbnRlbnQnO1xuaW1wb3J0IHsgQ29udHJvbElucHV0cywgVGhlcm1vU3RhdGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGNsYW1wKHY6IG51bWJlciwgbWluOiBudW1iZXIsIG1heDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgubWF4KG1pbiwgTWF0aC5taW4obWF4LCB2KSk7XG59XG5cbmV4cG9ydCBjbGFzcyBUaGVybW9TaW0gZXh0ZW5kcyBFdmVudEVtaXR0ZXIge1xuICBwdWJsaWMgc3RhdGU6IFRoZXJtb1N0YXRlO1xuICBwcml2YXRlIHdhdmVFbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBncEFjY3VtID0gMDtcbiAgcHJpdmF0ZSBzY29yZUFjY3VtID0gMDtcbiAgcHJpdmF0ZSBzZWVuQ29uY2VwdHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBjb3BIaWdoVGltZXIgPSAwO1xuICBwcml2YXRlIGZyb3N0QWxlcnRDb29sZG93biA9IDA7XG4gIHByaXZhdGUgb3ZlcmhlYXRBbGVydENvb2xkb3duID0gMDtcblxuICBjb25zdHJ1Y3RvcihoaWdoU2NvcmUgPSAwKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLnN0YXRlID0gdGhpcy5jcmVhdGVJbml0aWFsU3RhdGUoaGlnaFNjb3JlKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlSW5pdGlhbFN0YXRlKGhpZ2hTY29yZTogbnVtYmVyKTogVGhlcm1vU3RhdGUge1xuICAgIGNvbnN0IGZpcnN0V2F2ZSA9IFdFQVRIRVJfV0FWRVNbMF07XG4gICAgcmV0dXJuIHtcbiAgICAgIGNvbnRyb2xzOiB7XG4gICAgICAgIGNvbXByZXNzb3JQcmVzc3VyZTogNTUsXG4gICAgICAgIHZhbHZlT3BlbmluZzogNTgsXG4gICAgICAgIGV2YXBGYW46IDYyLFxuICAgICAgICBjb25kRmFuOiA2MixcbiAgICAgIH0sXG4gICAgICBvdXRkb29yVGVtcEM6IGZpcnN0V2F2ZS5vdXRkb29yVGVtcEMsXG4gICAgICBpbmRvb3JUZW1wQzogMjIuMCxcbiAgICAgIHRhcmdldEluZG9vckM6IGZpcnN0V2F2ZS50YXJnZXRJbmRvb3JDLFxuICAgICAgZXZhcFRlbXBDOiA1LjUsXG4gICAgICBjb25kVGVtcEM6IDQxLjAsXG4gICAgICBoaWdoUHJlc3N1cmVCYXI6IDE2LjUsXG4gICAgICBsb3dQcmVzc3VyZUJhcjogNC44LFxuICAgICAgZmxvd1JhdGU6IDEuMCxcbiAgICAgIGNvb2xpbmdQb3dlckt3OiA0LjIsXG4gICAgICBlbGVjdHJpY2FsUG93ZXJLdzogMS4xNSxcbiAgICAgIGNvcDogMy42NSxcbiAgICAgIGZyb3N0U2VnbWVudHM6IFswLCAwLCAwLCAwXSxcbiAgICAgIGZyb3N0TGV2ZWw6IDAsXG4gICAgICBvdmVyaGVhdExldmVsOiAwLFxuICAgICAgc3lzdGVtU3RyZXNzOiAwLFxuICAgICAgd2F2ZUluZGV4OiAwLFxuICAgICAgd2F2ZU51bWJlcjogMSxcbiAgICAgIHdhdmVUaW1lTGVmdDogZmlyc3RXYXZlLmR1cmF0aW9uU2VjLFxuICAgICAgd2F2ZU5hbWU6IGZpcnN0V2F2ZS5uYW1lLFxuICAgICAgd2VhdGhlcktpbmQ6IGZpcnN0V2F2ZS5raW5kLFxuICAgICAgZ3JlZW5Qb2ludHM6IDAsXG4gICAgICBzY29yZTogMCxcbiAgICAgIGhpZ2hTY29yZSxcbiAgICAgIG93bmVkVXBncmFkZXM6IFtdLFxuICAgICAgaXNEZWZyb3N0aW5nOiBmYWxzZSxcbiAgICAgIGZhaWx1cmVSZWFzb246ICcnLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgcmVzZXQocHJlc2VydmVIaWdoU2NvcmUgPSB0cnVlKTogdm9pZCB7XG4gICAgY29uc3QgaHMgPSBwcmVzZXJ2ZUhpZ2hTY29yZSA/IE1hdGgubWF4KHRoaXMuc3RhdGUuaGlnaFNjb3JlLCBNYXRoLmZsb29yKHRoaXMuc3RhdGUuc2NvcmUpKSA6IDA7XG4gICAgdGhpcy5zdGF0ZSA9IHRoaXMuY3JlYXRlSW5pdGlhbFN0YXRlKGhzKTtcbiAgICB0aGlzLndhdmVFbGFwc2VkID0gMDtcbiAgICB0aGlzLmdwQWNjdW0gPSAwO1xuICAgIHRoaXMuc2NvcmVBY2N1bSA9IDA7XG4gICAgdGhpcy5jb3BIaWdoVGltZXIgPSAwO1xuICAgIHRoaXMuZnJvc3RBbGVydENvb2xkb3duID0gMDtcbiAgICB0aGlzLm92ZXJoZWF0QWxlcnRDb29sZG93biA9IDA7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZVVwZGF0ZWQnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBoYXNVcGdyYWRlKGlkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5zdGF0ZS5vd25lZFVwZ3JhZGVzLmluY2x1ZGVzKGlkKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRDb250cm9scyhwYXJ0aWFsOiBQYXJ0aWFsPENvbnRyb2xJbnB1dHM+KTogdm9pZCB7XG4gICAgY29uc3QgYyA9IHRoaXMuc3RhdGUuY29udHJvbHM7XG4gICAgaWYgKHR5cGVvZiBwYXJ0aWFsLmNvbXByZXNzb3JQcmVzc3VyZSA9PT0gJ251bWJlcicpIHtcbiAgICAgIGMuY29tcHJlc3NvclByZXNzdXJlID0gY2xhbXAocGFydGlhbC5jb21wcmVzc29yUHJlc3N1cmUsIDE1LCAxMDApO1xuICAgIH1cbiAgICBpZiAodHlwZW9mIHBhcnRpYWwudmFsdmVPcGVuaW5nID09PSAnbnVtYmVyJykge1xuICAgICAgYy52YWx2ZU9wZW5pbmcgPSBjbGFtcChwYXJ0aWFsLnZhbHZlT3BlbmluZywgMTUsIDEwMCk7XG4gICAgfVxuICAgIGlmICh0eXBlb2YgcGFydGlhbC5ldmFwRmFuID09PSAnbnVtYmVyJykge1xuICAgICAgYy5ldmFwRmFuID0gY2xhbXAocGFydGlhbC5ldmFwRmFuLCAxNSwgMTAwKTtcbiAgICB9XG4gICAgaWYgKHR5cGVvZiBwYXJ0aWFsLmNvbmRGYW4gPT09ICdudW1iZXInKSB7XG4gICAgICBjLmNvbmRGYW4gPSBjbGFtcChwYXJ0aWFsLmNvbmRGYW4sIDE1LCAxMDApO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBidXlVcGdyYWRlKGlkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBjb25zdCBkZWYgPSBVUEdSQURFUy5maW5kKCh1KSA9PiB1LmlkID09PSBpZCk7XG4gICAgaWYgKCFkZWYpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5oYXNVcGdyYWRlKGlkKSkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLnN0YXRlLmdyZWVuUG9pbnRzIDwgZGVmLmNvc3QpIHJldHVybiBmYWxzZTtcblxuICAgIHRoaXMuc3RhdGUuZ3JlZW5Qb2ludHMgLT0gZGVmLmNvc3Q7XG4gICAgdGhpcy5zdGF0ZS5vd25lZFVwZ3JhZGVzLnB1c2goaWQpO1xuICAgIHRoaXMuZW1pdCgndXBncmFkZUJvdWdodCcsIGRlZik7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgYXBwbHlEZWZyb3N0KHNlZ21lbnRJbmRleDogbnVtYmVyLCBkdDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBpZiAoc2VnbWVudEluZGV4IDwgMCB8fCBzZWdtZW50SW5kZXggPiAzKSByZXR1cm4gMDtcbiAgICBjb25zdCBiZWZvcmUgPSB0aGlzLnN0YXRlLmZyb3N0U2VnbWVudHNbc2VnbWVudEluZGV4XTtcbiAgICBpZiAoYmVmb3JlIDw9IDAuMDAxKSByZXR1cm4gMDtcbiAgICBjb25zdCByYXRlID0gdGhpcy5oYXNVcGdyYWRlKCd0dXJib19kZWZyb3N0JykgPyAwLjk1IDogMC41MjtcbiAgICBjb25zdCBtZWx0ZWQgPSBNYXRoLm1pbihiZWZvcmUsIHJhdGUgKiBkdCk7XG4gICAgdGhpcy5zdGF0ZS5mcm9zdFNlZ21lbnRzW3NlZ21lbnRJbmRleF0gPSBNYXRoLm1heCgwLCBiZWZvcmUgLSBtZWx0ZWQpO1xuICAgIHRoaXMuc3RhdGUuaXNEZWZyb3N0aW5nID0gdHJ1ZTtcblxuICAgIGNvbnN0IGF2Z0FmdGVyID1cbiAgICAgICh0aGlzLnN0YXRlLmZyb3N0U2VnbWVudHNbMF0gK1xuICAgICAgICB0aGlzLnN0YXRlLmZyb3N0U2VnbWVudHNbMV0gK1xuICAgICAgICB0aGlzLnN0YXRlLmZyb3N0U2VnbWVudHNbMl0gK1xuICAgICAgICB0aGlzLnN0YXRlLmZyb3N0U2VnbWVudHNbM10pIC9cbiAgICAgIDQ7XG4gICAgaWYgKGJlZm9yZSA+IDAuMjUgJiYgYXZnQWZ0ZXIgPCAwLjA4KSB7XG4gICAgICB0aGlzLmVtaXQoJ2RlZnJvc3RDb21wbGV0ZScpO1xuICAgIH1cbiAgICByZXR1cm4gbWVsdGVkO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJGcm9zdEZvckRlbW8oKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5mcm9zdFNlZ21lbnRzID0gWzAuNjUsIDAuNzIsIDAuNTgsIDAuNjJdO1xuICAgIHRoaXMuc3RhdGUuZnJvc3RMZXZlbCA9IDY0O1xuICB9XG5cbiAgcHVibGljIG1hcmtDb25jZXB0U2VlbihpZDogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKGlkKTtcbiAgfVxuXG4gIHByaXZhdGUgbWF5YmVUcmlnZ2VyQ29uY2VwdChpZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNlZW5Db25jZXB0cy5oYXMoaWQpKSB7XG4gICAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQoaWQpO1xuICAgICAgdGhpcy5lbWl0KCdjb25jZXB0VHJpZ2dlcicsIGlkKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyLCBpc1R1dG9yaWFsQWN0aXZlID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBjbGFtcChkdCwgMCwgMC4xKTtcbiAgICBpZiAoY2xhbXBlZER0IDw9IDApIHJldHVybjtcblxuICAgIGNvbnN0IHdhdmVEZWYgPSBXRUFUSEVSX1dBVkVTW3Mud2F2ZUluZGV4ICUgV0VBVEhFUl9XQVZFUy5sZW5ndGhdO1xuICAgIGNvbnN0IGN5Y2xlTnVtID0gTWF0aC5mbG9vcihzLndhdmVJbmRleCAvIFdFQVRIRVJfV0FWRVMubGVuZ3RoKTtcblxuICAgIC8vIEFkdmFuY2Ugd2F2ZSB0aW1lciAocGF1c2VkIGR1cmluZyB0dXRvcmlhbCBzbyBzdHVkZW50IGlzbid0IHJ1c2hlZClcbiAgICBpZiAoIWlzVHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgIHRoaXMud2F2ZUVsYXBzZWQgKz0gY2xhbXBlZER0O1xuICAgICAgcy53YXZlVGltZUxlZnQgPSBNYXRoLm1heCgwLCB3YXZlRGVmLmR1cmF0aW9uU2VjIC0gdGhpcy53YXZlRWxhcHNlZCk7XG4gICAgICBpZiAocy53YXZlVGltZUxlZnQgPD0gMCkge1xuICAgICAgICBzLndhdmVJbmRleCArPSAxO1xuICAgICAgICBzLndhdmVOdW1iZXIgPSBzLndhdmVJbmRleCArIDE7XG4gICAgICAgIHRoaXMud2F2ZUVsYXBzZWQgPSAwO1xuICAgICAgICBjb25zdCBuZXh0V2F2ZSA9IFdFQVRIRVJfV0FWRVNbcy53YXZlSW5kZXggJSBXRUFUSEVSX1dBVkVTLmxlbmd0aF07XG4gICAgICAgIHMud2F2ZU5hbWUgPSBuZXh0V2F2ZS5uYW1lO1xuICAgICAgICBzLndlYXRoZXJLaW5kID0gbmV4dFdhdmUua2luZDtcbiAgICAgICAgcy50YXJnZXRJbmRvb3JDID0gbmV4dFdhdmUudGFyZ2V0SW5kb29yQztcbiAgICAgICAgcy53YXZlVGltZUxlZnQgPSBuZXh0V2F2ZS5kdXJhdGlvblNlYztcblxuICAgICAgICAvLyBXYXZlIGNvbXBsZXRpb24gcmV3YXJkc1xuICAgICAgICBzLmdyZWVuUG9pbnRzICs9IDE1O1xuICAgICAgICBzLnNjb3JlICs9IDI1MDtcbiAgICAgICAgcy5oaWdoU2NvcmUgPSBNYXRoLm1heChzLmhpZ2hTY29yZSwgTWF0aC5mbG9vcihzLnNjb3JlKSk7XG4gICAgICAgIHRoaXMuZW1pdCgnd2F2ZUNoYW5nZWQnLCBuZXh0V2F2ZSwgcy53YXZlTnVtYmVyKTtcbiAgICAgICAgaWYgKHMud2F2ZU51bWJlciA9PT0gMikge1xuICAgICAgICAgIHRoaXMubWF5YmVUcmlnZ2VyQ29uY2VwdCgnd2VhdGhlcl93YXZlJyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEeW5hbWljIG91dGRvb3IgdGVtcGVyYXR1cmUgd2l0aCBnZW50bGUgd2F2ZSBzd2luZ1xuICAgIGNvbnN0IGN1cnJlbnRXYXZlID0gV0VBVEhFUl9XQVZFU1tzLndhdmVJbmRleCAlIFdFQVRIRVJfV0FWRVMubGVuZ3RoXTtcbiAgICBjb25zdCBzd2luZyA9XG4gICAgICBNYXRoLnNpbigodGhpcy53YXZlRWxhcHNlZCAvIE1hdGgubWF4KDEwLCBjdXJyZW50V2F2ZS5kdXJhdGlvblNlYykpICogTWF0aC5QSSAqIDIpICpcbiAgICAgIGN1cnJlbnRXYXZlLm91dGRvb3JTd2luZ0M7XG4gICAgY29uc3QgdGFyZ2V0T3V0ID0gY3VycmVudFdhdmUub3V0ZG9vclRlbXBDICsgc3dpbmcgKyBjeWNsZU51bSAqIDEuNTtcbiAgICBzLm91dGRvb3JUZW1wQyArPSAodGFyZ2V0T3V0IC0gcy5vdXRkb29yVGVtcEMpICogY2xhbXAoY2xhbXBlZER0ICogMS41LCAwLCAxKTtcblxuICAgIC8vIFVwZ3JhZGUgbW9kaWZpZXJzXG4gICAgY29uc3QgZmFuQm9udXMgPSB0aGlzLmhhc1VwZ3JhZGUoJ3Zhcl9mYW5zJykgPyAxLjI1IDogMS4wO1xuICAgIGNvbnN0IGZhblBvd2VyTXVsdCA9IHRoaXMuaGFzVXBncmFkZSgndmFyX2ZhbnMnKSA/IDAuNzggOiAxLjA7XG4gICAgY29uc3QgY29pbEJvbnVzID0gdGhpcy5oYXNVcGdyYWRlKCdmaW5uZWRfY29pbHMnKSA/IDEuMjIgOiAxLjA7XG4gICAgY29uc3QgZWV2Qm9udXMgPSB0aGlzLmhhc1VwZ3JhZGUoJ3NtYXJ0X2VldicpID8gMS4wIDogMC4wO1xuICAgIGNvbnN0IGZyb3N0U2xvdyA9IHRoaXMuaGFzVXBncmFkZSgnYW50aV9mcm9zdCcpID8gMC42IDogMS4wO1xuICAgIGNvbnN0IGludlBvd2VyTXVsdCA9IHRoaXMuaGFzVXBncmFkZSgnaW52ZXJ0ZXJfY29tcCcpID8gMC43OCA6IDEuMDtcbiAgICBjb25zdCBpbnZPdmVyaGVhdEJvbnVzID0gdGhpcy5oYXNVcGdyYWRlKCdpbnZlcnRlcl9jb21wJykgPyA3LjAgOiAwLjA7XG5cbiAgICAvLyBOb3JtYWxpemVkIGNvbnRyb2xzIDAuMTUgLi4gMS4wXG4gICAgY29uc3QgY29tcCA9IHMuY29udHJvbHMuY29tcHJlc3NvclByZXNzdXJlIC8gMTAwO1xuICAgIGNvbnN0IHZhbHZlID0gcy5jb250cm9scy52YWx2ZU9wZW5pbmcgLyAxMDA7XG4gICAgY29uc3QgZXZhcEYgPSAocy5jb250cm9scy5ldmFwRmFuIC8gMTAwKSAqIGZhbkJvbnVzO1xuICAgIGNvbnN0IGNvbmRGID0gKHMuY29udHJvbHMuY29uZEZhbiAvIDEwMCkgKiBmYW5Cb251cztcblxuICAgIC8vIFByZXNzdXJlcyAoYmFyKVxuICAgIGNvbnN0IHRhcmdldEhpZ2hCYXIgPSA5LjAgKyBjb21wICogMTkuNSAtICh2YWx2ZSAtIDAuNSkgKiAzLjA7XG4gICAgY29uc3QgdGFyZ2V0TG93QmFyID0gMS42ICsgdmFsdmUgKiA2LjIgLSBjb21wICogMS42ICsgZWV2Qm9udXMgKiAwLjQ1O1xuICAgIHMuaGlnaFByZXNzdXJlQmFyICs9IChjbGFtcCh0YXJnZXRIaWdoQmFyLCA3LCAzMCkgLSBzLmhpZ2hQcmVzc3VyZUJhcikgKiBjbGFtcChjbGFtcGVkRHQgKiAzLCAwLCAxKTtcbiAgICBzLmxvd1ByZXNzdXJlQmFyICs9IChjbGFtcCh0YXJnZXRMb3dCYXIsIDEuMCwgOS41KSAtIHMubG93UHJlc3N1cmVCYXIpICogY2xhbXAoY2xhbXBlZER0ICogMywgMCwgMSk7XG5cbiAgICAvLyBSZWZyaWdlcmFudCBtYXNzIGZsb3cgcmF0ZVxuICAgIGNvbnN0IHByZXNzdXJlRGlmZiA9IE1hdGgubWF4KDEuNSwgcy5oaWdoUHJlc3N1cmVCYXIgLSBzLmxvd1ByZXNzdXJlQmFyKTtcbiAgICBjb25zdCB0YXJnZXRGbG93ID0gY2xhbXAoMC4yNSArIChjb21wICogMC44NSArIHZhbHZlICogMC43KSAqIE1hdGguc3FydChwcmVzc3VyZURpZmYgLyAxMiksIDAuMiwgMi4yKTtcbiAgICBzLmZsb3dSYXRlICs9ICh0YXJnZXRGbG93IC0gcy5mbG93UmF0ZSkgKiBjbGFtcChjbGFtcGVkRHQgKiAzLjUsIDAsIDEpO1xuXG4gICAgLy8gQXZlcmFnZSBmcm9zdFxuICAgIGNvbnN0IGF2Z0Zyb3N0ID1cbiAgICAgIChzLmZyb3N0U2VnbWVudHNbMF0gKyBzLmZyb3N0U2VnbWVudHNbMV0gKyBzLmZyb3N0U2VnbWVudHNbMl0gKyBzLmZyb3N0U2VnbWVudHNbM10pIC8gNDtcbiAgICBzLmZyb3N0TGV2ZWwgPSBjbGFtcChhdmdGcm9zdCAqIDEwMCwgMCwgMTAwKTtcblxuICAgIC8vIEV2YXBvcmF0b3IgQ29pbCBUZW1wZXJhdHVyZSAoXHUwMEIwQylcbiAgICAvLyBMb3dlciB2YWx2ZSBvcGVuaW5nIG9yIGhpZ2hlciBjb21wcmVzc29yIHN1Y3Rpb24gZHJvcHMgZXZhcCB0ZW1wOyBoaWdoZXIgaW5kb29yIGZhbiAmIHdhcm1lciByb29tIHJhaXNlIGl0XG4gICAgY29uc3Qgb3V0ZG9vckNvbGRGYWN0b3IgPSBjbGFtcCgoMjAgLSBzLm91dGRvb3JUZW1wQykgKiAwLjIyLCAtMi41LCA2LjUpO1xuICAgIGNvbnN0IHRhcmdldEV2YXBUZW1wID1cbiAgICAgIC0xMC41ICtcbiAgICAgIHZhbHZlICogMTkuMCAtXG4gICAgICBjb21wICogOS4wICtcbiAgICAgIGV2YXBGICogOS41ICtcbiAgICAgIChzLmluZG9vclRlbXBDIC0gMjEpICogMC40NSAtXG4gICAgICBvdXRkb29yQ29sZEZhY3RvciArXG4gICAgICBlZXZCb251cyAqIDIuNDtcbiAgICBzLmV2YXBUZW1wQyArPSAoY2xhbXAodGFyZ2V0RXZhcFRlbXAsIC0xOCwgMjIpIC0gcy5ldmFwVGVtcEMpICogY2xhbXAoY2xhbXBlZER0ICogMi4yLCAwLCAxKTtcblxuICAgIC8vIENvbmRlbnNlciBDb2lsIFRlbXBlcmF0dXJlIChcdTAwQjBDKVxuICAgIC8vIE91dGRvb3IgdGVtcCArIGNvbXByZXNzb3IgaGVhdCBtaW51cyBjb25kZW5zZXIgZmFuIHJlamVjdGlvblxuICAgIGNvbnN0IHRhcmdldENvbmRUZW1wID1cbiAgICAgIHMub3V0ZG9vclRlbXBDICsgMTAuMCArIGNvbXAgKiAzMS4wIC0gY29uZEYgKiAxOS41IC0gKGNvaWxCb251cyAtIDEpICogMTQuMDtcbiAgICBzLmNvbmRUZW1wQyArPSAoY2xhbXAodGFyZ2V0Q29uZFRlbXAsIHMub3V0ZG9vclRlbXBDICsgMiwgODIpIC0gcy5jb25kVGVtcEMpICogY2xhbXAoY2xhbXBlZER0ICogMi4yLCAwLCAxKTtcblxuICAgIC8vIEZyb3N0IGFjY3VtdWxhdGlvbiAvIG5hdHVyYWwgdGhhdyBvbiB0aGUgNCBldmFwb3JhdG9yIHNlZ21lbnRzXG4gICAgaWYgKHMuZXZhcFRlbXBDIDwgMC4wKSB7XG4gICAgICBjb25zdCBmcmVlemVSYXRlID0gY2xhbXAoKC1zLmV2YXBUZW1wQykgKiAwLjAxNSAqIGZyb3N0U2xvdywgMC4wMDUsIDAuMTQpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgICAgLy8gU2xpZ2h0bHkgdW5ldmVuIGZyb3N0IGFjcm9zcyBjb2lsIGJlbmRzIGZvciByZWFsaXNtXG4gICAgICAgIGNvbnN0IHNlZ0ZhY3RvciA9IDAuODUgKyAoaSAlIDIpICogMC4zO1xuICAgICAgICBzLmZyb3N0U2VnbWVudHNbaV0gPSBjbGFtcChzLmZyb3N0U2VnbWVudHNbaV0gKyBmcmVlemVSYXRlICogc2VnRmFjdG9yICogY2xhbXBlZER0LCAwLCAxKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHMuZXZhcFRlbXBDID4gMS41KSB7XG4gICAgICBjb25zdCB0aGF3UmF0ZSA9IGNsYW1wKChzLmV2YXBUZW1wQyAtIDEuNSkgKiAwLjAxOCAqIGV2YXBGLCAwLjAxLCAwLjE2KTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICAgIHMuZnJvc3RTZWdtZW50c1tpXSA9IGNsYW1wKHMuZnJvc3RTZWdtZW50c1tpXSAtIHRoYXdSYXRlICogY2xhbXBlZER0LCAwLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBSZWNvbXB1dGUgZnJvc3QgbGV2ZWwgYWZ0ZXIgdXBkYXRlXG4gICAgY29uc3QgdXBkYXRlZEZyb3N0ID1cbiAgICAgIChzLmZyb3N0U2VnbWVudHNbMF0gKyBzLmZyb3N0U2VnbWVudHNbMV0gKyBzLmZyb3N0U2VnbWVudHNbMl0gKyBzLmZyb3N0U2VnbWVudHNbM10pIC8gNDtcbiAgICBzLmZyb3N0TGV2ZWwgPSBjbGFtcCh1cGRhdGVkRnJvc3QgKiAxMDAsIDAsIDEwMCk7XG5cbiAgICAvLyBQaGFzZS1jaGFuZ2UgbGF0ZW50IGhlYXQgdHJhbnNmZXIgZWZmZWN0aXZlbmVzc1xuICAgIC8vIFN3ZWV0IHNwb3Q6IHZhbHZlIGFyb3VuZCAwLjQyLi4wLjc0ICh3aWRlciB3aXRoIFNtYXJ0IEVFVikgYW5kIHByZXNzdXJlRGlmZiBhcm91bmQgOS4uMTkgYmFyXG4gICAgY29uc3QgdmFsdmVDZW50ZXIgPSAwLjU2O1xuICAgIGNvbnN0IHZhbHZlU3ByZWFkID0gZWV2Qm9udXMgPiAwID8gMC4zNiA6IDAuMjc7XG4gICAgY29uc3QgdmFsdmVRdWFsaXR5ID0gTWF0aC5leHAoLU1hdGgucG93KCh2YWx2ZSAtIHZhbHZlQ2VudGVyKSAvIHZhbHZlU3ByZWFkLCAyKSk7XG5cbiAgICBjb25zdCBmcm9zdFBlbmFsdHkgPSAxLjAgLSB1cGRhdGVkRnJvc3QgKiAwLjcyO1xuICAgIGNvbnN0IGhlYXRSZWplY3RFZmYgPSBjbGFtcCgxLjAgLSBNYXRoLm1heCgwLCBzLmNvbmRUZW1wQyAtIDUwKSAqIDAuMDIyLCAwLjM1LCAxLjA1KTtcblxuICAgIGNvbnN0IHJhd0Nvb2xpbmdLdyA9XG4gICAgICAoMS44ICsgcy5mbG93UmF0ZSAqIDIuNCAqICgwLjQ1ICsgMC42NSAqIHZhbHZlUXVhbGl0eSkpICpcbiAgICAgICgwLjYgKyAwLjQ1ICogY2xhbXAoZXZhcEYsIDAuMiwgMS4zKSkgKlxuICAgICAgY29pbEJvbnVzICpcbiAgICAgIGZyb3N0UGVuYWx0eSAqXG4gICAgICBoZWF0UmVqZWN0RWZmO1xuICAgIHMuY29vbGluZ1Bvd2VyS3cgPSBjbGFtcChyYXdDb29saW5nS3csIDAuMywgOS41KTtcblxuICAgIC8vIEVsZWN0cmljYWwgUG93ZXIgKGtXKVxuICAgIGNvbnN0IGNvbXBQb3dlciA9ICgwLjM1ICsgTWF0aC5wb3coY29tcCwgMS40NSkgKiAxLjE4ICsgTWF0aC5tYXgoMCwgcy5jb25kVGVtcEMgLSA0OCkgKiAwLjAxOCkgKiBpbnZQb3dlck11bHQ7XG4gICAgY29uc3QgZmFuUG93ZXIgPSAoMC4wOCArIChzLmNvbnRyb2xzLmV2YXBGYW4gLyAxMDApICogMC4xNCArIChzLmNvbnRyb2xzLmNvbmRGYW4gLyAxMDApICogMC4xNCkgKiBmYW5Qb3dlck11bHQ7XG4gICAgcy5lbGVjdHJpY2FsUG93ZXJLdyA9IGNsYW1wKGNvbXBQb3dlciArIGZhblBvd2VyLCAwLjM1LCAzLjIpO1xuXG4gICAgLy8gUmVhbC10aW1lIENPUCAoQ29lZmZpY2llbnQgb2YgUGVyZm9ybWFuY2UpXG4gICAgY29uc3QgdGFyZ2V0Q29wID0gY2xhbXAocy5jb29saW5nUG93ZXJLdyAvIHMuZWxlY3RyaWNhbFBvd2VyS3csIDAuNSwgNS4yKTtcbiAgICBzLmNvcCArPSAodGFyZ2V0Q29wIC0gcy5jb3ApICogY2xhbXAoY2xhbXBlZER0ICogNCwgMCwgMSk7XG5cbiAgICAvLyBJbmRvb3IgdGVtcGVyYXR1cmUgZHluYW1pY3NcbiAgICBjb25zdCBidWlsZGluZ0hlYXRMZWFrID0gKHMub3V0ZG9vclRlbXBDIC0gcy5pbmRvb3JUZW1wQykgKiAwLjA0NTtcbiAgICAvLyBJbiB3YXJtIHdlYXRoZXIsIGNvb2xpbmcgcmVtb3ZlcyBoZWF0OyBpbiBjb2xkIHdlYXRoZXIgKGhlYXQtcHVtcCBtb2RlKSwgYmFsYW5jZWQgbG9vcCBzdGFiaWxpemVzIG5lYXIgdGFyZ2V0XG4gICAgY29uc3QgZGVzaXJlZERlbHRhID0gcy50YXJnZXRJbmRvb3JDIC0gcy5pbmRvb3JUZW1wQztcbiAgICBjb25zdCB0aGVybWFsQ29udHJvbCA9XG4gICAgICBzLm91dGRvb3JUZW1wQyA+PSBzLnRhcmdldEluZG9vckNcbiAgICAgICAgPyAtKHMuY29vbGluZ1Bvd2VyS3cgLSAyLjYpICogMC4xMlxuICAgICAgICA6IE1hdGguc2lnbihkZXNpcmVkRGVsdGEpICogTWF0aC5taW4oTWF0aC5hYnMoZGVzaXJlZERlbHRhKSAqIDAuMjUsIHMuY29vbGluZ1Bvd2VyS3cgKiAwLjA4KTtcbiAgICBzLmluZG9vclRlbXBDID0gY2xhbXAocy5pbmRvb3JUZW1wQyArIChidWlsZGluZ0hlYXRMZWFrICsgdGhlcm1hbENvbnRyb2wpICogY2xhbXBlZER0LCAxMiwgMzQpO1xuXG4gICAgLy8gT3ZlcmhlYXQgbGV2ZWwgKDAuLjEwMClcbiAgICBjb25zdCBvdmVyaGVhdFRocmVzaCA9IDU0ICsgaW52T3ZlcmhlYXRCb251cztcbiAgICBjb25zdCB0YXJnZXRPdmVyaGVhdCA9IGNsYW1wKCgocy5jb25kVGVtcEMgLSBvdmVyaGVhdFRocmVzaCkgLyAxOCkgKiAxMDAsIDAsIDEwMCk7XG4gICAgcy5vdmVyaGVhdExldmVsICs9ICh0YXJnZXRPdmVyaGVhdCAtIHMub3ZlcmhlYXRMZXZlbCkgKiBjbGFtcChjbGFtcGVkRHQgKiAyLjUsIDAsIDEpO1xuXG4gICAgLy8gU3lzdGVtIFN0cmVzcyAoMC4uMTAwKVxuICAgIGxldCBzdHJlc3NEZWx0YSA9IC0zLjg7IC8vIHJlY292ZXJzIHNtb290aGx5IHdoZW4gaGVhbHRoeVxuICAgIGlmIChzLm92ZXJoZWF0TGV2ZWwgPiAzNSkge1xuICAgICAgc3RyZXNzRGVsdGEgPSAocy5vdmVyaGVhdExldmVsIC0gMzApICogMC4xNjtcbiAgICB9XG4gICAgaWYgKHMuZnJvc3RMZXZlbCA+IDU1KSB7XG4gICAgICBzdHJlc3NEZWx0YSA9IE1hdGgubWF4KHN0cmVzc0RlbHRhLCAocy5mcm9zdExldmVsIC0gNTApICogMC4xNCk7XG4gICAgfVxuICAgIGlmIChpc1R1dG9yaWFsQWN0aXZlKSB7XG4gICAgICBzdHJlc3NEZWx0YSA9IE1hdGgubWluKHN0cmVzc0RlbHRhLCAwKTsgLy8gbmV2ZXIgZmFpbCBkdXJpbmcgdHV0b3JpYWxcbiAgICB9XG4gICAgcy5zeXN0ZW1TdHJlc3MgPSBjbGFtcChzLnN5c3RlbVN0cmVzcyArIHN0cmVzc0RlbHRhICogY2xhbXBlZER0LCAwLCAxMDApO1xuXG4gICAgLy8gQWxlcnQgJiBlZHVjYXRpb25hbCBjb25jZXB0IHRyaWdnZXJzXG4gICAgdGhpcy5mcm9zdEFsZXJ0Q29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLmZyb3N0QWxlcnRDb29sZG93biAtIGNsYW1wZWREdCk7XG4gICAgdGhpcy5vdmVyaGVhdEFsZXJ0Q29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLm92ZXJoZWF0QWxlcnRDb29sZG93biAtIGNsYW1wZWREdCk7XG5cbiAgICBpZiAocy5mcm9zdExldmVsID49IDIyICYmIHRoaXMuZnJvc3RBbGVydENvb2xkb3duIDw9IDApIHtcbiAgICAgIHRoaXMuZnJvc3RBbGVydENvb2xkb3duID0gNjtcbiAgICAgIHRoaXMuZW1pdCgnZnJvc3RXYXJuaW5nJywgcy5mcm9zdExldmVsKTtcbiAgICAgIGlmICghaXNUdXRvcmlhbEFjdGl2ZSkge1xuICAgICAgICB0aGlzLm1heWJlVHJpZ2dlckNvbmNlcHQoJ2NvaWxfZnJvc3QnKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAocy5vdmVyaGVhdExldmVsID49IDM1ICYmIHRoaXMub3ZlcmhlYXRBbGVydENvb2xkb3duIDw9IDApIHtcbiAgICAgIHRoaXMub3ZlcmhlYXRBbGVydENvb2xkb3duID0gNjtcbiAgICAgIHRoaXMuZW1pdCgnb3ZlcmhlYXRXYXJuaW5nJywgcy5vdmVyaGVhdExldmVsKTtcbiAgICAgIGlmICghaXNUdXRvcmlhbEFjdGl2ZSkge1xuICAgICAgICB0aGlzLm1heWJlVHJpZ2dlckNvbmNlcHQoJ292ZXJoZWF0Jyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gR3JlZW4gRW5lcmd5IFBvaW50cyAmIFNjb3JlIHJld2FyZHNcbiAgICBpZiAoIWlzVHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgIGlmIChzLmNvcCA+PSAyLjkgJiYgcy5mcm9zdExldmVsIDwgMzUgJiYgcy5vdmVyaGVhdExldmVsIDwgMzUpIHtcbiAgICAgICAgdGhpcy5jb3BIaWdoVGltZXIgKz0gY2xhbXBlZER0O1xuICAgICAgICBjb25zdCByYXRlID0gcy5jb3AgPj0gMy42ID8gMi40IDogMS40O1xuICAgICAgICB0aGlzLmdwQWNjdW0gKz0gcmF0ZSAqIGNsYW1wZWREdDtcbiAgICAgICAgdGhpcy5zY29yZUFjY3VtICs9IHMuY29wICogMTYgKiBjbGFtcGVkRHQ7XG5cbiAgICAgICAgaWYgKHRoaXMuZ3BBY2N1bSA+PSAxKSB7XG4gICAgICAgICAgY29uc3QgZ2FpbmVkID0gTWF0aC5mbG9vcih0aGlzLmdwQWNjdW0pO1xuICAgICAgICAgIHRoaXMuZ3BBY2N1bSAtPSBnYWluZWQ7XG4gICAgICAgICAgcy5ncmVlblBvaW50cyArPSBnYWluZWQ7XG4gICAgICAgICAgaWYgKHMuZ3JlZW5Qb2ludHMgPj0gMjUpIHtcbiAgICAgICAgICAgIHRoaXMubWF5YmVUcmlnZ2VyQ29uY2VwdCgndXBncmFkZXMnKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuc2NvcmVBY2N1bSA+PSAxKSB7XG4gICAgICAgICAgY29uc3QgcHRzID0gTWF0aC5mbG9vcih0aGlzLnNjb3JlQWNjdW0pO1xuICAgICAgICAgIHRoaXMuc2NvcmVBY2N1bSAtPSBwdHM7XG4gICAgICAgICAgcy5zY29yZSArPSBwdHM7XG4gICAgICAgICAgaWYgKHMuc2NvcmUgPiBzLmhpZ2hTY29yZSkge1xuICAgICAgICAgICAgcy5oaWdoU2NvcmUgPSBNYXRoLmZsb29yKHMuc2NvcmUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5jb3BIaWdoVGltZXIgPiA2KSB7XG4gICAgICAgICAgdGhpcy5tYXliZVRyaWdnZXJDb25jZXB0KCdjb3AnKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zY29yZUFjY3VtICs9IE1hdGgubWF4KDAsIHMuY29wICogMyAqIGNsYW1wZWREdCk7XG4gICAgICAgIGlmICh0aGlzLnNjb3JlQWNjdW0gPj0gMSkge1xuICAgICAgICAgIGNvbnN0IHB0cyA9IE1hdGguZmxvb3IodGhpcy5zY29yZUFjY3VtKTtcbiAgICAgICAgICB0aGlzLnNjb3JlQWNjdW0gLT0gcHRzO1xuICAgICAgICAgIHMuc2NvcmUgKz0gcHRzO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRmFpbHVyZSBjaGVja1xuICAgIGlmIChzLnN5c3RlbVN0cmVzcyA+PSAxMDAgJiYgIWlzVHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgIHMuZmFpbHVyZVJlYXNvbiA9XG4gICAgICAgIHMub3ZlcmhlYXRMZXZlbCA+PSBzLmZyb3N0TGV2ZWxcbiAgICAgICAgICA/ICdIaWdoLXByZXNzdXJlIG92ZXJoZWF0IHRyaXBwZWQgdGhlIGNvbXByZXNzb3Igc2FmZXR5IHN3aXRjaCEgTmV4dCB0aW1lLCBib29zdCB0aGUgT3V0ZG9vciBDb25kZW5zZXIgRmFuIG9yIGVhc2UgQ29tcHJlc3NvciBQcmVzc3VyZS4nXG4gICAgICAgICAgOiAnU2V2ZXJlIGV2YXBvcmF0b3IgY29pbCBmcmVlemluZyBibG9ja2VkIHJlZnJpZ2VyYW50IGZsb3chIE5leHQgdGltZSwgc3dlZXAgdGhlIERlZnJvc3QgSGVhdGVyIG92ZXIgdGhlIGljZSBhbmQgcmFpc2UgdGhlIEV4cGFuc2lvbiBWYWx2ZSBvciBJbmRvb3IgRmFuLic7XG4gICAgICB0aGlzLmVtaXQoJ2dhbWVPdmVyJywgcy5mYWlsdXJlUmVhc29uKTtcbiAgICB9XG5cbiAgICBzLmlzRGVmcm9zdGluZyA9IGZhbHNlO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IENPTkNFUFRTLCBUVVRPUklBTF9TVEVQUywgVVBHUkFERVMgfSBmcm9tICcuLi9kYXRhL2NvbnRlbnQnO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuLi9hdWRpby9sYWJBdWRpbyc7XG5pbXBvcnQgeyBUaGVybW9TaW0gfSBmcm9tICcuLi9zaW0vdGhlcm1vU2ltJztcbmltcG9ydCB7IFRoZXJtb1N0YXRlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciBleHRlbmRzIEV2ZW50RW1pdHRlciB7XG4gIHByaXZhdGUgc2ltOiBUaGVybW9TaW07XG4gIHByaXZhdGUgYXVkaW86IExhYkF1ZGlvO1xuXG4gIC8vIENhY2hlZCBET00gbm9kZXNcbiAgcHJpdmF0ZSB0b3BIdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9wLWh1ZCcpITtcbiAgcHJpdmF0ZSBjb250cm9sRGVjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9sLWRlY2snKSE7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgdGl0bGVIaWdoU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtaGlnaHNjb3JlJykhO1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgaHVkQ29wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jb3AnKSE7XG4gIHByaXZhdGUgaHVkSW5kb29yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1pbmRvb3InKSE7XG4gIHByaXZhdGUgaHVkV2F2ZU5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXdhdmUtbmFtZScpITtcbiAgcHJpdmF0ZSBodWRPdXRkb29yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1vdXRkb29yJykhO1xuICBwcml2YXRlIGh1ZFN0cmVzc0JhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZXNzLWJhcicpITtcbiAgcHJpdmF0ZSBodWRHcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZ3AnKSE7XG5cbiAgcHJpdmF0ZSBidG5VcGdyYWRlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdXBncmFkZXMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5HbG9zc2FyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzbGlkZXJDb21wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1jb21wJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZXJWYWx2ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItdmFsdmUnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHNsaWRlckV2YXBGYW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLWV2YXAtZmFuJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZXJDb25kRmFuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1jb25kLWZhbicpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsQ29tcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtY29tcCcpITtcbiAgcHJpdmF0ZSB2YWxWYWx2ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtdmFsdmUnKSE7XG4gIHByaXZhdGUgdmFsRXZhcEZhbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtZXZhcC1mYW4nKSE7XG4gIHByaXZhdGUgdmFsQ29uZEZhbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtY29uZC1mYW4nKSE7XG4gIHByaXZhdGUgYnRuRGVmcm9zdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZGVmcm9zdCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGRlZnJvc3RTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVmcm9zdC1zdGF0dXMnKSE7XG5cbiAgcHJpdmF0ZSB0dXRCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFubmVyJykhO1xuICBwcml2YXRlIHR1dFN0ZXBUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXN0ZXAtdGFnJykhO1xuICBwcml2YXRlIHR1dFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LXRleHQnKSE7XG4gIHByaXZhdGUgYnRuVHV0U2tpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LXNraXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5UdXROZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGFsZXJ0U3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWxlcnQtc3RyaXAnKSE7XG5cbiAgcHJpdmF0ZSBjb25jZXB0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBjb25jZXB0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpITtcbiAgcHJpdmF0ZSBjb25jZXB0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJvZHknKSE7XG4gIHByaXZhdGUgY29uY2VwdFJlYWxXb3JsZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXJlYWx3b3JsZCcpITtcbiAgcHJpdmF0ZSBidG5Db25jZXB0Q2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHVwZ3JhZGVzTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndXBncmFkZXMtbW9kYWwnKSE7XG4gIHByaXZhdGUgbW9kYWxHcENvdW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWdwLWNvdW50JykhO1xuICBwcml2YXRlIHVwZ3JhZGVHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VwZ3JhZGUtZ3JpZCcpITtcbiAgcHJpdmF0ZSBidG5VcGdyYWRlc0Nsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi11cGdyYWRlcy1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZ2xvc3NhcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1tb2RhbCcpITtcbiAgcHJpdmF0ZSBnbG9zc2FyeUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbGlzdCcpITtcbiAgcHJpdmF0ZSBidG5HbG9zc2FyeUNsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeS1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZ2FtZW92ZXJNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1tb2RhbCcpITtcbiAgcHJpdmF0ZSBnYW1lb3ZlclJlYXNvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1yZWFzb24nKSE7XG4gIHByaXZhdGUgZ29TY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1zY29yZScpITtcbiAgcHJpdmF0ZSBnb1dhdmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28td2F2ZScpITtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHVibGljIHR1dG9yaWFsU3RlcEluZGV4ID0gLTE7XG4gIHB1YmxpYyBtb2RhbE9wZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSBkZWZyb3N0TW9kZUFjdGl2ZSA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKHNpbTogVGhlcm1vU2ltLCBhdWRpbzogTGFiQXVkaW8pIHtcbiAgICBzdXBlcigpO1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnBvcHVsYXRlR2xvc3NhcnkoKTtcbiAgICB0aGlzLnN5bmNTbGlkZXJzRnJvbVNpbSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NoaW1lJyk7XG4gICAgICB0aGlzLmVtaXQoJ3N0YXJ0R2FtZScpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjaGltZScpO1xuICAgICAgdGhpcy5nYW1lb3Zlck1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5tb2RhbE9wZW4gPSBmYWxzZTtcbiAgICAgIHRoaXMuZW1pdCgncmVzdGFydEdhbWUnKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IG9uU2xpZGVyID0gKFxuICAgICAgaW5wdXQ6IEhUTUxJbnB1dEVsZW1lbnQsXG4gICAgICBsYWJlbEVsOiBIVE1MRWxlbWVudCxcbiAgICAgIGtleTogJ2NvbXByZXNzb3JQcmVzc3VyZScgfCAndmFsdmVPcGVuaW5nJyB8ICdldmFwRmFuJyB8ICdjb25kRmFuJyxcbiAgICAgIHNmeDogJ2NsaWNrJyB8ICd2YWx2ZSdcbiAgICApID0+IHtcbiAgICAgIGlucHV0LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgICBjb25zdCB2YWwgPSBOdW1iZXIoaW5wdXQudmFsdWUpO1xuICAgICAgICBsYWJlbEVsLnRleHRDb250ZW50ID0gYCR7dmFsfSVgO1xuICAgICAgICB0aGlzLnNpbS5zZXRDb250cm9scyh7IFtrZXldOiB2YWwgfSk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeChzZngsIHsgdm9sdW1lOiAwLjM1LCBtaW5HYXBNczogMTIwIH0pO1xuICAgICAgfSk7XG4gICAgfTtcblxuICAgIG9uU2xpZGVyKHRoaXMuc2xpZGVyQ29tcCwgdGhpcy52YWxDb21wLCAnY29tcHJlc3NvclByZXNzdXJlJywgJ2NsaWNrJyk7XG4gICAgb25TbGlkZXIodGhpcy5zbGlkZXJWYWx2ZSwgdGhpcy52YWxWYWx2ZSwgJ3ZhbHZlT3BlbmluZycsICd2YWx2ZScpO1xuICAgIG9uU2xpZGVyKHRoaXMuc2xpZGVyRXZhcEZhbiwgdGhpcy52YWxFdmFwRmFuLCAnZXZhcEZhbicsICdjbGljaycpO1xuICAgIG9uU2xpZGVyKHRoaXMuc2xpZGVyQ29uZEZhbiwgdGhpcy52YWxDb25kRmFuLCAnY29uZEZhbicsICdjbGljaycpO1xuXG4gICAgdGhpcy5idG5EZWZyb3N0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5zZXREZWZyb3N0TW9kZSghdGhpcy5kZWZyb3N0TW9kZUFjdGl2ZSk7XG4gICAgICB0aGlzLmVtaXQoJ2RlZnJvc3RUb2dnbGUnLCB0aGlzLmRlZnJvc3RNb2RlQWN0aXZlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVHV0TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2hpbWUnLCB7IHZvbHVtZTogMC41IH0pO1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPCBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxKSB7XG4gICAgICAgIHRoaXMuc2V0VHV0b3JpYWxTdGVwKHRoaXMudHV0b3JpYWxTdGVwSW5kZXggKyAxKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZmluaXNoVHV0b3JpYWwoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVHV0U2tpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuZmluaXNoVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29uY2VwdENsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLm1vZGFsT3BlbiA9IGZhbHNlO1xuICAgICAgdGhpcy5lbWl0KCdtb2RhbENoYW5nZWQnLCBmYWxzZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blVwZ3JhZGVzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5vcGVuVXBncmFkZXMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVXBncmFkZXNDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMudXBncmFkZXNNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgICB0aGlzLmVtaXQoJ21vZGFsQ2hhbmdlZCcsIGZhbHNlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLm1vZGFsT3BlbiA9IHRydWU7XG4gICAgICB0aGlzLmVtaXQoJ21vZGFsQ2hhbmdlZCcsIHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5HbG9zc2FyeUNsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5tb2RhbE9wZW4gPSBmYWxzZTtcbiAgICAgIHRoaXMuZW1pdCgnbW9kYWxDaGFuZ2VkJywgZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTRlggT24nO1xuICAgIH0pO1xuXG4gICAgLy8gQ2xpY2sgdG9wIENPUCBwaWxsIHRvIHJldmlldyBDT1AgY29uY2VwdFxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaWxsLWNvcCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2hvd0NvbmNlcHQoJ2NvcCcpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNldEhpZ2hTY29yZURpc3BsYXkoaHM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGl0bGVIaWdoU2NvcmUudGV4dENvbnRlbnQgPSBgQmVzdCBFZmZpY2llbmN5IFNjb3JlOiAke01hdGguZmxvb3IoaHMpfWA7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMudG9wSHVkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY29udHJvbERlY2suY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy50dXRCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5hbGVydFN0cmlwLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZ2FtZW92ZXJNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93UGxheWluZyhydW5UdXRvcmlhbDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZ2FtZW92ZXJNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnRvcEh1ZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbnRyb2xEZWNrLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3luY1NsaWRlcnNGcm9tU2ltKCk7XG4gICAgaWYgKHJ1blR1dG9yaWFsKSB7XG4gICAgICB0aGlzLnNldFR1dG9yaWFsU3RlcCgwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5maW5pc2hUdXRvcmlhbCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93R2FtZU92ZXIocmVhc29uOiBzdHJpbmcsIHNjb3JlOiBudW1iZXIsIHdhdmVzQ2xlYXJlZDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5nYW1lb3ZlclJlYXNvbi50ZXh0Q29udGVudCA9IHJlYXNvbjtcbiAgICB0aGlzLmdvU2NvcmUudGV4dENvbnRlbnQgPSBgU2NvcmU6ICR7TWF0aC5mbG9vcihzY29yZSl9YDtcbiAgICB0aGlzLmdvV2F2ZS50ZXh0Q29udGVudCA9IGBXYXZlcyBDbGVhcmVkOiAke01hdGgubWF4KDAsIHdhdmVzQ2xlYXJlZCl9YDtcbiAgICB0aGlzLmdhbWVvdmVyTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbE9wZW4gPSB0cnVlO1xuICB9XG5cbiAgcHVibGljIHNldFR1dG9yaWFsU3RlcChpZHg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPSBpZHg7XG4gICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW2lkeF07XG4gICAgaWYgKCFzdGVwKSB7XG4gICAgICB0aGlzLmZpbmlzaFR1dG9yaWFsKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMudHV0U3RlcFRhZy50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgdGhpcy50dXRUZXh0LnRleHRDb250ZW50ID0gc3RlcC50ZXh0O1xuICAgIHRoaXMuYnRuVHV0TmV4dC50ZXh0Q29udGVudCA9IGlkeCA9PT0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSA/ICdTdGFydCBTaGlmdCEnIDogJ05leHQnO1xuICAgIHRoaXMudHV0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZW1pdCgndHV0b3JpYWxIaWdobGlnaHQnLCBzdGVwLmhpZ2hsaWdodCA/PyBudWxsKTtcbiAgfVxuXG4gIHB1YmxpYyBmaW5pc2hUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID0gLTE7XG4gICAgdGhpcy50dXRCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbWl0KCd0dXRvcmlhbEhpZ2hsaWdodCcsIG51bGwpO1xuICAgIHRoaXMuZW1pdCgndHV0b3JpYWxEb25lJyk7XG4gIH1cblxuICBwdWJsaWMgaXNUdXRvcmlhbEFjdGl2ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA+PSAwO1xuICB9XG5cbiAgcHVibGljIHNob3dDb25jZXB0KGNvbmNlcHRJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgZGVmID0gQ09OQ0VQVFNbY29uY2VwdElkXTtcbiAgICBpZiAoIWRlZikgcmV0dXJuO1xuICAgIGlmICh0aGlzLm1vZGFsT3BlbikgcmV0dXJuO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gZGVmLnRpdGxlO1xuICAgIHRoaXMuY29uY2VwdEJvZHkudGV4dENvbnRlbnQgPSBkZWYuYm9keTtcbiAgICB0aGlzLmNvbmNlcHRSZWFsV29ybGQuaW5uZXJIVE1MID0gYDxzdHJvbmc+UmVhbC1Xb3JsZCBDb25uZWN0aW9uPC9zdHJvbmc+JHtkZWYucmVhbFdvcmxkLnJlcGxhY2UoL15SZWFsLVdvcmxkIEhWQUM6XFxzKi8sICcnKX1gO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NoaW1lJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgdGhpcy5lbWl0KCdtb2RhbENoYW5nZWQnLCB0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXREZWZyb3N0TW9kZShhY3RpdmU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmRlZnJvc3RNb2RlQWN0aXZlID0gYWN0aXZlO1xuICAgIHRoaXMuYnRuRGVmcm9zdC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBhY3RpdmUpO1xuICAgIHRoaXMuZGVmcm9zdFN0YXR1cy50ZXh0Q29udGVudCA9IGFjdGl2ZSA/ICdTd2VlcCBJY2UgTm93IScgOiAnRHJhZyBvbiBJY2UnO1xuICB9XG5cbiAgcHVibGljIHN5bmNTbGlkZXJzRnJvbVNpbSgpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5zaW0uc3RhdGUuY29udHJvbHM7XG4gICAgdGhpcy5zbGlkZXJDb21wLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoYy5jb21wcmVzc29yUHJlc3N1cmUpKTtcbiAgICB0aGlzLnZhbENvbXAudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKGMuY29tcHJlc3NvclByZXNzdXJlKX0lYDtcbiAgICB0aGlzLnNsaWRlclZhbHZlLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoYy52YWx2ZU9wZW5pbmcpKTtcbiAgICB0aGlzLnZhbFZhbHZlLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChjLnZhbHZlT3BlbmluZyl9JWA7XG4gICAgdGhpcy5zbGlkZXJFdmFwRmFuLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoYy5ldmFwRmFuKSk7XG4gICAgdGhpcy52YWxFdmFwRmFuLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChjLmV2YXBGYW4pfSVgO1xuICAgIHRoaXMuc2xpZGVyQ29uZEZhbi52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKGMuY29uZEZhbikpO1xuICAgIHRoaXMudmFsQ29uZEZhbi50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoYy5jb25kRmFuKX0lYDtcbiAgfVxuXG4gIHByaXZhdGUgb3BlblVwZ3JhZGVzKCk6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyVXBncmFkZXMoKTtcbiAgICB0aGlzLnVwZ3JhZGVzTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbE9wZW4gPSB0cnVlO1xuICAgIHRoaXMuZW1pdCgnbW9kYWxDaGFuZ2VkJywgdHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclVwZ3JhZGVzKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnNpbS5zdGF0ZTtcbiAgICB0aGlzLm1vZGFsR3BDb3VudC50ZXh0Q29udGVudCA9IGAke3MuZ3JlZW5Qb2ludHN9IEdQYDtcbiAgICB0aGlzLnVwZ3JhZGVHcmlkLmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCB1cGcgb2YgVVBHUkFERVMpIHtcbiAgICAgIGNvbnN0IG93bmVkID0gdGhpcy5zaW0uaGFzVXBncmFkZSh1cGcuaWQpO1xuICAgICAgY29uc3QgY2FuQWZmb3JkID0gcy5ncmVlblBvaW50cyA+PSB1cGcuY29zdDtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gYHVwZ3JhZGUtaXRlbSR7b3duZWQgPyAnIG93bmVkJyA6ICcnfWA7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidXBnLXRpdGxlXCI+JHt1cGcubmFtZX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidXBnLWRlc2NcIiBzdHlsZT1cIm1hcmdpbi10b3A6NHB4O1wiPiR7dXBnLnNob3J0RWZmZWN0fTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGctZGVzY1wiIHN0eWxlPVwibWFyZ2luLXRvcDo0cHg7IGNvbG9yOiM4NmU1Yjg7IGZvbnQtc2l6ZToxMnB4O1wiPiR7dXBnLnJlYWxXb3JsZE5vdGV9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAndXBnLWJ1eS1idG4nO1xuICAgICAgaWYgKG93bmVkKSB7XG4gICAgICAgIGJ0bi50ZXh0Q29udGVudCA9ICdJbnN0YWxsZWQnO1xuICAgICAgICBidG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYnRuLnRleHRDb250ZW50ID0gYEluc3RhbGwgKCR7dXBnLmNvc3R9IEdQKWA7XG4gICAgICAgIGJ0bi5kaXNhYmxlZCA9ICFjYW5BZmZvcmQ7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBpZiAodGhpcy5zaW0uYnV5VXBncmFkZSh1cGcuaWQpKSB7XG4gICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VwZ3JhZGUnKTtcbiAgICAgICAgICAgIHRoaXMucmVuZGVyVXBncmFkZXMoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgY2FyZC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgdGhpcy51cGdyYWRlR3JpZC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBkZWYgb2YgT2JqZWN0LnZhbHVlcyhDT05DRVBUUykpIHtcbiAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGl0ZW0uY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWl0ZW0nO1xuICAgICAgaXRlbS5pbm5lckhUTUwgPSBgPGg0PiR7ZGVmLnRpdGxlfTwvaDQ+PHA+JHtkZWYuYm9keX08L3A+YDtcbiAgICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmFwcGVuZENoaWxkKGl0ZW0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoczogVGhlcm1vU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBlZmZQY3QgPSBNYXRoLnJvdW5kKHMuY29wICogMTAwKTtcbiAgICB0aGlzLmh1ZENvcC50ZXh0Q29udGVudCA9IGAke3MuY29wLnRvRml4ZWQoMSl9ICgke2VmZlBjdH0lKWA7XG4gICAgdGhpcy5odWRDb3AuY2xhc3NMaXN0LnJlbW92ZSgnY29wLWdvb2QnLCAnY29wLW9rJywgJ2NvcC1iYWQnKTtcbiAgICBpZiAocy5jb3AgPj0gMy4wKSB7XG4gICAgICB0aGlzLmh1ZENvcC5jbGFzc0xpc3QuYWRkKCdjb3AtZ29vZCcpO1xuICAgIH0gZWxzZSBpZiAocy5jb3AgPj0gMi4xKSB7XG4gICAgICB0aGlzLmh1ZENvcC5jbGFzc0xpc3QuYWRkKCdjb3Atb2snKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5odWRDb3AuY2xhc3NMaXN0LmFkZCgnY29wLWJhZCcpO1xuICAgIH1cblxuICAgIHRoaXMuaHVkSW5kb29yLnRleHRDb250ZW50ID0gYCR7cy5pbmRvb3JUZW1wQy50b0ZpeGVkKDEpfVx1MDBCMEMgLyAke3MudGFyZ2V0SW5kb29yQ31cdTAwQjBDYDtcbiAgICB0aGlzLmh1ZFdhdmVOYW1lLnRleHRDb250ZW50ID0gYFdhdmUgJHtzLndhdmVOdW1iZXJ9OiAke3Mud2F2ZU5hbWV9YDtcbiAgICB0aGlzLmh1ZE91dGRvb3IudGV4dENvbnRlbnQgPSBgT3V0OiAke01hdGgucm91bmQocy5vdXRkb29yVGVtcEMpfVx1MDBCMEMgXHUyMDIyICR7TWF0aC5jZWlsKHMud2F2ZVRpbWVMZWZ0KX1zYDtcbiAgICB0aGlzLmh1ZEdwLnRleHRDb250ZW50ID0gYCR7cy5ncmVlblBvaW50c30gR1BgO1xuXG4gICAgdGhpcy5odWRTdHJlc3NCYXIuc3R5bGUud2lkdGggPSBgJHtNYXRoLnJvdW5kKHMuc3lzdGVtU3RyZXNzKX0lYDtcbiAgICBpZiAocy5zeXN0ZW1TdHJlc3MgPiA3MCkge1xuICAgICAgdGhpcy5odWRTdHJlc3NCYXIuc3R5bGUuYmFja2dyb3VuZENvbG9yID0gJyNmZjRmNjQnO1xuICAgIH0gZWxzZSBpZiAocy5zeXN0ZW1TdHJlc3MgPiAzNSkge1xuICAgICAgdGhpcy5odWRTdHJlc3NCYXIuc3R5bGUuYmFja2dyb3VuZENvbG9yID0gJyNmZmJlM2QnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmh1ZFN0cmVzc0Jhci5zdHlsZS5iYWNrZ3JvdW5kQ29sb3IgPSAnIzNiZTg5NSc7XG4gICAgfVxuXG4gICAgLy8gSGlnaGxpZ2h0IERlZnJvc3QgYnV0dG9uICYgYWxlcnQgc3RyaXAgd2hlbiBjb2lsIGlzIGZyZWV6aW5nIG9yIG92ZXJoZWF0aW5nXG4gICAgY29uc3QgaXNGcmVlemluZyA9IHMuZnJvc3RMZXZlbCA+PSAxODtcbiAgICBjb25zdCBpc092ZXJoZWF0aW5nID0gcy5vdmVyaGVhdExldmVsID49IDM1O1xuICAgIHRoaXMuYnRuRGVmcm9zdC5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCBpc0ZyZWV6aW5nKTtcblxuICAgIGlmICghdGhpcy5pc1R1dG9yaWFsQWN0aXZlKCkpIHtcbiAgICAgIGlmIChpc0ZyZWV6aW5nKSB7XG4gICAgICAgIHRoaXMuYWxlcnRTdHJpcC50ZXh0Q29udGVudCA9IGBFdmFwb3JhdG9yIEZyZWV6aW5nICgke01hdGgucm91bmQocy5mcm9zdExldmVsKX0lKSEgU3dlZXAgdGhlIERlZnJvc3QgSGVhdGVyIG92ZXIgdGhlIGJsdWUgY29pbCFgO1xuICAgICAgICB0aGlzLmFsZXJ0U3RyaXAuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB9IGVsc2UgaWYgKGlzT3ZlcmhlYXRpbmcpIHtcbiAgICAgICAgdGhpcy5hbGVydFN0cmlwLnRleHRDb250ZW50ID0gYENvbXByZXNzb3IgT3ZlcmhlYXRpbmcgKCR7TWF0aC5yb3VuZChzLmNvbmRUZW1wQyl9XHUwMEIwQykhIEJvb3N0IE91dGRvb3IgRmFuIG9yIGxvd2VyIFByZXNzdXJlIWA7XG4gICAgICAgIHRoaXMuYWxlcnRTdHJpcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYWxlcnRTdHJpcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hbGVydFN0cmlwLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFBRSxLQUFLLFFBQVE7QUFBQSxZQUNoRSxTQUFRLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsR0FBRyxRQUFRO0FBRTNELGVBQU87QUFBQSxNQUNUO0FBU0EsZUFBUyxXQUFXLFNBQVMsS0FBSztBQUNoQyxZQUFJLEVBQUUsUUFBUSxpQkFBaUIsRUFBRyxTQUFRLFVBQVUsSUFBSSxPQUFPO0FBQUEsWUFDMUQsUUFBTyxRQUFRLFFBQVEsR0FBRztBQUFBLE1BQ2pDO0FBU0EsZUFBU0EsZ0JBQWU7QUFDdEIsYUFBSyxVQUFVLElBQUksT0FBTztBQUMxQixhQUFLLGVBQWU7QUFBQSxNQUN0QjtBQVNBLE1BQUFBLGNBQWEsVUFBVSxhQUFhLFNBQVMsYUFBYTtBQUN4RCxZQUFJLFFBQVEsQ0FBQyxHQUNULFFBQ0E7QUFFSixZQUFJLEtBQUssaUJBQWlCLEVBQUcsUUFBTztBQUVwQyxhQUFLLFFBQVMsU0FBUyxLQUFLLFNBQVU7QUFDcEMsY0FBSSxJQUFJLEtBQUssUUFBUSxJQUFJLEVBQUcsT0FBTSxLQUFLLFNBQVMsS0FBSyxNQUFNLENBQUMsSUFBSSxJQUFJO0FBQUEsUUFDdEU7QUFFQSxZQUFJLE9BQU8sdUJBQXVCO0FBQ2hDLGlCQUFPLE1BQU0sT0FBTyxPQUFPLHNCQUFzQixNQUFNLENBQUM7QUFBQSxRQUMxRDtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLFlBQVksU0FBUyxVQUFVLE9BQU87QUFDM0QsWUFBSSxNQUFNLFNBQVMsU0FBUyxRQUFRLE9BQ2hDLFdBQVcsS0FBSyxRQUFRLEdBQUc7QUFFL0IsWUFBSSxDQUFDLFNBQVUsUUFBTyxDQUFDO0FBQ3ZCLFlBQUksU0FBUyxHQUFJLFFBQU8sQ0FBQyxTQUFTLEVBQUU7QUFFcEMsaUJBQVMsSUFBSSxHQUFHLElBQUksU0FBUyxRQUFRLEtBQUssSUFBSSxNQUFNLENBQUMsR0FBRyxJQUFJLEdBQUcsS0FBSztBQUNsRSxhQUFHLENBQUMsSUFBSSxTQUFTLENBQUMsRUFBRTtBQUFBLFFBQ3RCO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFTQSxNQUFBQSxjQUFhLFVBQVUsZ0JBQWdCLFNBQVMsY0FBYyxPQUFPO0FBQ25FLFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUSxPQUNoQyxZQUFZLEtBQUssUUFBUSxHQUFHO0FBRWhDLFlBQUksQ0FBQyxVQUFXLFFBQU87QUFDdkIsWUFBSSxVQUFVLEdBQUksUUFBTztBQUN6QixlQUFPLFVBQVU7QUFBQSxNQUNuQjtBQVNBLE1BQUFBLGNBQWEsVUFBVSxPQUFPLFNBQVMsS0FBSyxPQUFPLElBQUksSUFBSSxJQUFJLElBQUksSUFBSTtBQUNyRSxZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLEtBQUssUUFBUSxHQUFHLEVBQUcsUUFBTztBQUUvQixZQUFJLFlBQVksS0FBSyxRQUFRLEdBQUcsR0FDNUIsTUFBTSxVQUFVLFFBQ2hCLE1BQ0E7QUFFSixZQUFJLFVBQVUsSUFBSTtBQUNoQixjQUFJLFVBQVUsS0FBTSxNQUFLLGVBQWUsT0FBTyxVQUFVLElBQUksUUFBVyxJQUFJO0FBRTVFLGtCQUFRLEtBQUs7QUFBQSxZQUNYLEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLE9BQU8sR0FBRztBQUFBLFlBQ3JELEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsRUFBRSxHQUFHO0FBQUEsWUFDekQsS0FBSztBQUFHLHFCQUFPLFVBQVUsR0FBRyxLQUFLLFVBQVUsU0FBUyxJQUFJLEVBQUUsR0FBRztBQUFBLFlBQzdELEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxJQUFJLEVBQUUsR0FBRztBQUFBLFlBQ2pFLEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxJQUFJLElBQUksRUFBRSxHQUFHO0FBQUEsWUFDckUsS0FBSztBQUFHLHFCQUFPLFVBQVUsR0FBRyxLQUFLLFVBQVUsU0FBUyxJQUFJLElBQUksSUFBSSxJQUFJLEVBQUUsR0FBRztBQUFBLFVBQzNFO0FBRUEsZUFBSyxJQUFJLEdBQUcsT0FBTyxJQUFJLE1BQU0sTUFBSyxDQUFDLEdBQUcsSUFBSSxLQUFLLEtBQUs7QUFDbEQsaUJBQUssSUFBSSxDQUFDLElBQUksVUFBVSxDQUFDO0FBQUEsVUFDM0I7QUFFQSxvQkFBVSxHQUFHLE1BQU0sVUFBVSxTQUFTLElBQUk7QUFBQSxRQUM1QyxPQUFPO0FBQ0wsY0FBSSxTQUFTLFVBQVUsUUFDbkI7QUFFSixlQUFLLElBQUksR0FBRyxJQUFJLFFBQVEsS0FBSztBQUMzQixnQkFBSSxVQUFVLENBQUMsRUFBRSxLQUFNLE1BQUssZUFBZSxPQUFPLFVBQVUsQ0FBQyxFQUFFLElBQUksUUFBVyxJQUFJO0FBRWxGLG9CQUFRLEtBQUs7QUFBQSxjQUNYLEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLE9BQU87QUFBRztBQUFBLGNBQ3BELEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLFNBQVMsRUFBRTtBQUFHO0FBQUEsY0FDeEQsS0FBSztBQUFHLDBCQUFVLENBQUMsRUFBRSxHQUFHLEtBQUssVUFBVSxDQUFDLEVBQUUsU0FBUyxJQUFJLEVBQUU7QUFBRztBQUFBLGNBQzVELEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSSxJQUFJLEVBQUU7QUFBRztBQUFBLGNBQ2hFO0FBQ0Usb0JBQUksQ0FBQyxLQUFNLE1BQUssSUFBSSxHQUFHLE9BQU8sSUFBSSxNQUFNLE1BQUssQ0FBQyxHQUFHLElBQUksS0FBSyxLQUFLO0FBQzdELHVCQUFLLElBQUksQ0FBQyxJQUFJLFVBQVUsQ0FBQztBQUFBLGdCQUMzQjtBQUVBLDBCQUFVLENBQUMsRUFBRSxHQUFHLE1BQU0sVUFBVSxDQUFDLEVBQUUsU0FBUyxJQUFJO0FBQUEsWUFDcEQ7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBV0EsTUFBQUEsY0FBYSxVQUFVLEtBQUssU0FBUyxHQUFHLE9BQU8sSUFBSSxTQUFTO0FBQzFELGVBQU8sWUFBWSxNQUFNLE9BQU8sSUFBSSxTQUFTLEtBQUs7QUFBQSxNQUNwRDtBQVdBLE1BQUFBLGNBQWEsVUFBVSxPQUFPLFNBQVMsS0FBSyxPQUFPLElBQUksU0FBUztBQUM5RCxlQUFPLFlBQVksTUFBTSxPQUFPLElBQUksU0FBUyxJQUFJO0FBQUEsTUFDbkQ7QUFZQSxNQUFBQSxjQUFhLFVBQVUsaUJBQWlCLFNBQVMsZUFBZSxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3hGLFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUTtBQUVwQyxZQUFJLENBQUMsS0FBSyxRQUFRLEdBQUcsRUFBRyxRQUFPO0FBQy9CLFlBQUksQ0FBQyxJQUFJO0FBQ1AscUJBQVcsTUFBTSxHQUFHO0FBQ3BCLGlCQUFPO0FBQUEsUUFDVDtBQUVBLFlBQUksWUFBWSxLQUFLLFFBQVEsR0FBRztBQUVoQyxZQUFJLFVBQVUsSUFBSTtBQUNoQixjQUNFLFVBQVUsT0FBTyxPQUNoQixDQUFDLFFBQVEsVUFBVSxVQUNuQixDQUFDLFdBQVcsVUFBVSxZQUFZLFVBQ25DO0FBQ0EsdUJBQVcsTUFBTSxHQUFHO0FBQUEsVUFDdEI7QUFBQSxRQUNGLE9BQU87QUFDTCxtQkFBUyxJQUFJLEdBQUcsU0FBUyxDQUFDLEdBQUcsU0FBUyxVQUFVLFFBQVEsSUFBSSxRQUFRLEtBQUs7QUFDdkUsZ0JBQ0UsVUFBVSxDQUFDLEVBQUUsT0FBTyxNQUNuQixRQUFRLENBQUMsVUFBVSxDQUFDLEVBQUUsUUFDdEIsV0FBVyxVQUFVLENBQUMsRUFBRSxZQUFZLFNBQ3JDO0FBQ0EscUJBQU8sS0FBSyxVQUFVLENBQUMsQ0FBQztBQUFBLFlBQzFCO0FBQUEsVUFDRjtBQUtBLGNBQUksT0FBTyxPQUFRLE1BQUssUUFBUSxHQUFHLElBQUksT0FBTyxXQUFXLElBQUksT0FBTyxDQUFDLElBQUk7QUFBQSxjQUNwRSxZQUFXLE1BQU0sR0FBRztBQUFBLFFBQzNCO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFTQSxNQUFBQSxjQUFhLFVBQVUscUJBQXFCLFNBQVMsbUJBQW1CLE9BQU87QUFDN0UsWUFBSTtBQUVKLFlBQUksT0FBTztBQUNULGdCQUFNLFNBQVMsU0FBUyxRQUFRO0FBQ2hDLGNBQUksS0FBSyxRQUFRLEdBQUcsRUFBRyxZQUFXLE1BQU0sR0FBRztBQUFBLFFBQzdDLE9BQU87QUFDTCxlQUFLLFVBQVUsSUFBSSxPQUFPO0FBQzFCLGVBQUssZUFBZTtBQUFBLFFBQ3RCO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFLQSxNQUFBQSxjQUFhLFVBQVUsTUFBTUEsY0FBYSxVQUFVO0FBQ3BELE1BQUFBLGNBQWEsVUFBVSxjQUFjQSxjQUFhLFVBQVU7QUFLNUQsTUFBQUEsY0FBYSxXQUFXO0FBS3hCLE1BQUFBLGNBQWEsZUFBZUE7QUFLNUIsVUFBSSxnQkFBZ0IsT0FBTyxRQUFRO0FBQ2pDLGVBQU8sVUFBVUE7QUFBQSxNQUNuQjtBQUFBO0FBQUE7OztBQy9VQSxNQUFBQyxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxpQkFBb0IsS0FBYSxjQUFvQjtBQUM1RCxRQUFJO0FBQ0YsWUFBTSxNQUFNLFdBQVcsY0FBYyxRQUFRLEdBQUc7QUFDaEQsVUFBSSxRQUFRLFFBQVEsUUFBUSxPQUFXLFFBQU87QUFDOUMsYUFBTyxLQUFLLE1BQU0sR0FBRztBQUFBLElBQ3ZCLFFBQVE7QUFDTixhQUFPO0FBQUEsSUFDVDtBQUFBLEVBQ0Y7QUFFQSxXQUFTLGtCQUFrQixLQUFhLE9BQXNCO0FBQzVELFFBQUk7QUFDRixVQUFJLFVBQVUsUUFBVztBQUN2QixtQkFBVyxjQUFjLFdBQVcsR0FBRztBQUN2QztBQUFBLE1BQ0Y7QUFDQSxZQUFNLGFBQWEsS0FBSyxVQUFVLEtBQUs7QUFDdkMsVUFBSSxlQUFlLFFBQVc7QUFDNUIsbUJBQVcsY0FBYyxRQUFRLEtBQUssVUFBVTtBQUFBLE1BQ2xEO0FBQUEsSUFDRixRQUFRO0FBQUEsSUFFUjtBQUFBLEVBQ0Y7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLGNBQTZCO0FBQzNFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGNBQU0sUUFBUSxNQUFNO0FBQUEsVUFBZ0I7QUFBQSxVQUFTLE1BQzNDLFFBQVEsSUFBTyxLQUFLLFlBQVk7QUFBQSxRQUNsQztBQUNBLGVBQU8sVUFBVSxRQUFRLFVBQVUsU0FBWSxlQUFlO0FBQUEsTUFDaEUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0EsV0FBTyxpQkFBaUIsS0FBSyxZQUFZO0FBQUEsRUFDM0M7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLE9BQXNCO0FBQ3BFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGVBQU8sTUFBTSxnQkFBZ0IsU0FBUyxNQUFNLFFBQVEsSUFBSSxLQUFLLEtBQUssQ0FBQztBQUFBLE1BQ3JFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLHNCQUFrQixLQUFLLEtBQUs7QUFDNUIsV0FBTztBQUFBLEVBQ1Q7QUFvQkEsV0FBUyw2QkFDUCxNQUNBLFNBQ007QUFDTixRQUFJLFNBQVMsVUFBYSxTQUFTLEtBQU07QUFDekMsUUFBSSxRQUFRLEtBQUs7QUFDZix3QkFBa0IsUUFBUSxLQUFLLElBQUk7QUFBQSxJQUNyQyxXQUFXLE9BQU8sU0FBUyxZQUFZLENBQUMsTUFBTSxRQUFRLElBQUksR0FBRztBQUMzRCxpQkFBVyxDQUFDLEdBQUcsQ0FBQyxLQUFLLE9BQU8sUUFBUSxJQUErQixHQUFHO0FBQ3BFLFlBQUksTUFBTSxPQUFXLG1CQUFrQixHQUFHLENBQUM7QUFBQSxNQUM3QztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsaUJBQWUsc0JBQ2IsTUFDQSxTQUNlO0FBQ2YsUUFBSSxTQUFTLFVBQWEsU0FBUyxLQUFNO0FBQ3pDLFFBQUksUUFBUSxLQUFLO0FBQ2YsWUFBTSxVQUFVLFFBQVEsS0FBSyxJQUFJO0FBQUEsSUFDbkMsV0FBVyxPQUFPLFNBQVMsWUFBWSxDQUFDLE1BQU0sUUFBUSxJQUFJLEdBQUc7QUFDM0QsWUFBTSxRQUFRO0FBQUEsUUFDWixPQUFPLFFBQVEsSUFBK0IsRUFDM0MsT0FBTyxDQUFDLENBQUMsRUFBRSxDQUFDLE1BQU0sTUFBTSxNQUFTLEVBQ2pDLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxNQUFNLFVBQVUsR0FBRyxDQUFDLENBQUM7QUFBQSxNQUNwQztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBT08sV0FBUyxpQkFDZCxVQUNBLFVBQTJCLENBQUMsR0FDaEI7QUFDWixVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxjQUFjLENBQUMsaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ3pELGFBQU8sUUFBUSxXQUFXLE9BQU8sV0FBVztBQUMxQyxjQUFNLE9BQU8sTUFBTSxTQUFTLE1BQU07QUFDbEMsWUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsZ0JBQU0sc0JBQXNCLE1BQU0sT0FBTztBQUN6QyxpQkFBTztBQUFBLFFBQ1Q7QUFJQSxxQ0FBNkIsTUFBTSxPQUFPO0FBQzFDLGVBQU87QUFBQSxNQUNULEdBQUcsT0FBTztBQUFBLElBQ1o7QUFFQSxRQUFJLFdBQVc7QUFDZixVQUFNLE1BQU0sT0FBTyxXQUFtQjtBQUNwQyxVQUFJLFNBQVU7QUFDZCxVQUFJO0FBQ0YsY0FBTSxPQUFPLE1BQU0sU0FBUyxNQUFNO0FBQ2xDLGNBQU0sc0JBQXNCLE1BQU0sT0FBTztBQUFBLE1BQzNDLFNBQVMsT0FBTztBQUNkLGdCQUFRLE1BQU0sd0JBQXdCLEtBQUs7QUFBQSxNQUM3QztBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsVUFBTSxlQUFlLEVBQUMsUUFBUSxNQUFNLE9BQU07QUFDMUMsVUFBTSxNQUFPLFdBQXFDO0FBQ2xELFVBQU0sTUFBTyxXQUFpQztBQUM5QyxTQUFLO0FBQUEsTUFDSDtBQUFBLE1BQ0EsTUFBTTtBQUNKLFlBQUksS0FBSyxvQkFBb0IsU0FBVSxNQUFLLElBQUksa0JBQWtCO0FBQUEsTUFDcEU7QUFBQSxNQUNBO0FBQUEsSUFDRjtBQUNBLFNBQUssaUJBQWlCLFlBQVksTUFBTSxLQUFLLElBQUksVUFBVSxHQUFHLFlBQVk7QUFFMUUsVUFBTSxjQUFjLFFBQVEsY0FBYztBQUMxQyxRQUFJLFFBQStDO0FBQ25ELFFBQUksT0FBTyxTQUFTLFdBQVcsS0FBSyxjQUFjLEdBQUc7QUFDbkQsWUFBTSxZQUFZLEtBQUssSUFBSSxLQUFNLFdBQVc7QUFDNUMsY0FBUSxZQUFZLE1BQU0sS0FBSyxJQUFJLFVBQVUsR0FBRyxTQUFTO0FBQUEsSUFDM0Q7QUFFQSxXQUFPLE1BQU07QUFDWCxpQkFBVztBQUNYLFlBQU0sTUFBTTtBQUNaLFVBQUksVUFBVSxLQUFNLGVBQWMsS0FBSztBQUFBLElBQ3pDO0FBQUEsRUFDRjs7O0FDdk1BLFdBQVMsUUFBUSxHQUFtQjtBQUNsQyxXQUFPLE9BQU8sU0FBUyxDQUFDLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsQ0FBQyxDQUFDLElBQUk7QUFBQSxFQUM1RDtBQUVBLGlCQUFlLGNBQWMsS0FBc0M7QUFDakUsVUFBTSxNQUFNLE1BQU0sVUFBMEIsS0FBSyxJQUFJO0FBQ3JELFdBQU8sT0FBTyxRQUFRLFlBQVksTUFBTTtBQUFBLEVBQzFDO0FBRUEsV0FBUyxlQUFlLEtBQWEsT0FBc0I7QUFDekQsU0FBSyxVQUFVLEtBQUssS0FBSztBQUFBLEVBQzNCO0FBR08sV0FBUyxZQUFZLFVBQXdCLENBQUMsR0FBaUI7QUFDcEUsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxRQUFRLFFBQVEsUUFBUSxTQUFTLEtBQUs7QUFDMUMsVUFBTSxpQkFBaUIsUUFBUTtBQUMvQixVQUFNLHFCQUFxQixLQUFLLElBQUksR0FBRyxRQUFRLHNCQUFzQixFQUFFO0FBQ3ZFLFVBQU0sTUFBTSxRQUFRLFFBQVEsTUFBTSxZQUFZLElBQUk7QUFFbEQsUUFBSSxNQUEyQjtBQUMvQixRQUFJLGFBQThCO0FBQ2xDLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFdBQVc7QUFDZixRQUFJLG9CQUFvQjtBQUV4QixVQUFNLFdBQVcsb0JBQUksSUFBeUI7QUFDOUMsVUFBTSxVQUFVLG9CQUFJLElBQXlCO0FBQzdDLFVBQU0sZUFBZSxvQkFBSSxJQUEyQjtBQUNwRCxVQUFNLGlCQUFpQixvQkFBSSxJQUFZO0FBQ3ZDLFVBQU0saUJBQWlCLG9CQUFJLElBQXlDO0FBQ3BFLFVBQU0sWUFBWSxvQkFBSSxJQUFvQjtBQUUxQyxRQUFJLGFBSU87QUFDWCxRQUFJLGFBQXlEO0FBQzdELFFBQUksZ0JBQStCO0FBQ25DLFFBQUksZ0JBQWdCO0FBRXBCLFFBQUksZ0JBQWdCO0FBQ2xCLFdBQUssY0FBYyxjQUFjLEVBQUUsS0FBSyxDQUFDLFVBQVU7QUFDakQsWUFBSSxDQUFDLFlBQVksQ0FBQyxxQkFBcUIsVUFBVSxNQUFNO0FBQ3JELGtCQUFRO0FBQ1Isb0JBQVU7QUFBQSxRQUNaO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsWUFBa0I7QUFDekIsVUFBSSxXQUFZLFlBQVcsS0FBSyxRQUFRLFFBQVEsSUFBSTtBQUNwRCxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFDbEMsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQUEsSUFDcEM7QUFFQSxhQUFTLGdCQUFxQztBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUNyQixVQUFJLElBQUssUUFBTztBQUNoQixZQUFNLE9BQ0osUUFBUSxrQkFDUCxNQUFNO0FBQ0wsY0FBTSxXQUNKLFdBQVcsZ0JBQ1YsV0FDRTtBQUNMLFlBQUksQ0FBQyxTQUFVLE9BQU0sSUFBSSxNQUFNLDBCQUEwQjtBQUN6RCxlQUFPLElBQUksU0FBUztBQUFBLE1BQ3RCO0FBQ0YsVUFBSTtBQUNGLGNBQU0sS0FBSztBQUNYLHFCQUFhLElBQUksV0FBVztBQUM1QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsbUJBQVcsUUFBUSxJQUFJLFdBQVc7QUFDbEMsa0JBQVU7QUFDVixlQUFPO0FBQUEsTUFDVCxRQUFRO0FBQ04sY0FBTTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLFdBQVcsS0FBZ0Q7QUFDeEUsVUFBSTtBQUVGLGNBQU0sTUFBTSxNQUFNLE1BQU0sT0FBTyxHQUFHLENBQUM7QUFDbkMsWUFBSSxDQUFDLElBQUksR0FBSSxRQUFPO0FBQ3BCLGVBQU8sTUFBTSxJQUFJLFlBQVk7QUFBQSxNQUMvQixRQUFRO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsY0FBYyxVQUErQztBQUMxRSxVQUFJLFNBQVUsUUFBTztBQUNyQixZQUFNLFNBQVMsUUFBUSxJQUFJLFFBQVE7QUFDbkMsVUFBSSxPQUFRLFFBQU87QUFDbkIsWUFBTSxXQUFXLGVBQWUsSUFBSSxRQUFRO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBRXJCLFlBQU0sUUFBUSxZQUFZO0FBQ3hCLFlBQUk7QUFDRixnQkFBTSxjQUFjLGFBQWEsSUFBSSxRQUFRO0FBQzdDLGNBQUksYUFBYTtBQUNmLGtCQUFNO0FBQ04sZ0JBQUksU0FBVSxRQUFPO0FBQ3JCLGtCQUFNLFlBQVksUUFBUSxJQUFJLFFBQVE7QUFDdEMsZ0JBQUksVUFBVyxRQUFPO0FBQUEsVUFDeEI7QUFDQSxnQkFBTSxXQUFXLGNBQWM7QUFDL0IsY0FBSSxDQUFDLFNBQVUsUUFBTztBQUN0QixjQUFJLFFBQVEsU0FBUyxJQUFJLFFBQVE7QUFDakMsY0FBSSxDQUFDLE9BQU87QUFDVixnQkFBSSxlQUFlLElBQUksUUFBUSxFQUFHLFFBQU87QUFDekMsa0JBQU0sVUFBVSxNQUFNLFdBQVcsUUFBUTtBQUN6QyxnQkFBSSxDQUFDLFdBQVcsU0FBVSxRQUFPO0FBQ2pDLG9CQUFRO0FBQUEsVUFDVjtBQUVBLGdCQUFNLE1BQU0sTUFBTSxTQUFTLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3pELGNBQUksU0FBVSxRQUFPO0FBQ3JCLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixrQkFBUSxJQUFJLFVBQVUsR0FBRztBQUN6QixpQkFBTztBQUFBLFFBQ1QsUUFBUTtBQUNOLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixpQkFBTztBQUFBLFFBQ1QsVUFBRTtBQUNBLHlCQUFlLE9BQU8sUUFBUTtBQUFBLFFBQ2hDO0FBQUEsTUFDRixHQUFHO0FBQ0gscUJBQWUsSUFBSSxVQUFVLElBQUk7QUFDakMsYUFBTztBQUFBLElBQ1Q7QUFFQSxhQUFTLFFBQVEsU0FBUyxHQUFTO0FBQ2pDO0FBQ0EsbUJBQWE7QUFDYixzQkFBZ0I7QUFDaEIsVUFBSSxDQUFDLFdBQVk7QUFDakIsWUFBTSxTQUFTO0FBQ2YsbUJBQWE7QUFDYixVQUFJO0FBQ0YsWUFBSSxTQUFTLEtBQUssT0FBTyxPQUFPLEtBQUssS0FBSyx5QkFBeUI7QUFDakUsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixDQUFDO0FBQzFDLGlCQUFPLEtBQUssS0FBSyxpQkFBaUIsT0FBTyxLQUFLLEtBQUssT0FBTyxDQUFDO0FBQzNELGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsR0FBRyxJQUFJLFNBQVMsR0FBSTtBQUM3RCxpQkFBTyxPQUFPLEtBQUssSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUN0QyxPQUFPO0FBQ0wsaUJBQU8sT0FBTyxLQUFLO0FBQUEsUUFDckI7QUFBQSxNQUNGLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUVBLGFBQVMsWUFBWSxLQUFhLE1BQXNCLEtBQW1CO0FBQ3pFLHNCQUFnQjtBQUNoQixXQUFLLGNBQWMsR0FBRyxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQ3ZDLFlBQUksUUFBUSxpQkFBaUIsa0JBQWtCLEtBQUs7QUFDbEQsMEJBQWdCO0FBQUEsUUFDbEI7QUFDQSxZQUFJLFlBQVksUUFBUSxpQkFBaUIsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFNBQVM7QUFDcEU7QUFBQSxRQUNGO0FBQ0EsWUFBSSxJQUFJLFVBQVUsYUFBYTtBQUM3Qix1QkFBYSxFQUFDLEtBQUssS0FBSTtBQUN2QjtBQUFBLFFBQ0Y7QUFDQSxjQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixjQUFNLFlBQVksUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxlQUFPLFNBQVM7QUFDaEIsZUFBTyxPQUFPLEtBQUssUUFBUTtBQUMzQixlQUFPLFFBQVEsSUFBSTtBQUNuQixhQUFLLFFBQVEsT0FBTztBQUNwQixjQUFNLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxVQUFVLENBQUM7QUFDM0MsWUFBSSxTQUFTLEtBQUssS0FBSyxLQUFLLHlCQUF5QjtBQUNuRCxnQkFBTSxJQUFJLElBQUk7QUFDZCxlQUFLLEtBQUssaUJBQWlCLEdBQUcsQ0FBQztBQUMvQixlQUFLLEtBQUssd0JBQXdCLFdBQVcsSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUNoRSxPQUFPO0FBQ0wsZUFBSyxLQUFLLFFBQVE7QUFBQSxRQUNwQjtBQUNBLGVBQU8sVUFBVSxNQUFNO0FBQ3JCLGNBQUksWUFBWSxXQUFXLFFBQVE7QUFDakMseUJBQWE7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUNBLGVBQU8sTUFBTTtBQUNiLHFCQUFhLEVBQUMsS0FBSyxRQUFRLEtBQUk7QUFBQSxNQUNqQyxDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsUUFBUSxVQUFrQixPQUF1QixDQUFDLEdBQVM7QUFDbEUsVUFBSSxTQUFVO0FBQ2QsVUFBSSxZQUFZLFFBQVEsWUFBWSxrQkFBa0IsU0FBVTtBQUNoRSxjQUFRLEtBQUssVUFBVSxDQUFDO0FBQ3hCLFlBQU0sTUFBTSxFQUFFO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGFBQWE7QUFDL0MscUJBQWEsRUFBQyxLQUFLLFVBQVUsS0FBSTtBQUNqQztBQUFBLE1BQ0Y7QUFDQSxrQkFBWSxVQUFVLE1BQU0sR0FBRztBQUFBLElBQ2pDO0FBRUEsbUJBQWUsU0FBd0I7QUFDckMsVUFBSSxTQUFVO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFNBQVU7QUFDZixVQUFJLFNBQVMsVUFBVSxhQUFhO0FBQ2xDLFlBQUk7QUFDRixnQkFBTSxTQUFTLE9BQU87QUFBQSxRQUN4QixRQUFRO0FBQ047QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUNBLFVBQUksU0FBUyxVQUFVLFdBQVc7QUFDaEMsY0FBTSxNQUFNO0FBQ1osWUFBSSxjQUFjLENBQUMsVUFBVTtBQUMzQixnQkFBTSxFQUFDLEtBQUssS0FBSSxJQUFJO0FBQ3BCLHVCQUFhO0FBQ2Isc0JBQVksS0FBSyxNQUFNLGFBQWE7QUFBQSxRQUN0QztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sTUFBTyxXQUFpQztBQUM5QyxRQUFJLEtBQUssa0JBQWtCO0FBQ3pCLFlBQU0sWUFBWSxNQUFNO0FBQ3RCLGFBQUssT0FBTztBQUFBLE1BQ2Q7QUFDQSxVQUFJLGlCQUFpQixlQUFlLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQ3JFLFVBQUksaUJBQWlCLFdBQVcsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFBQSxJQUNuRTtBQUVBLFdBQU87QUFBQSxNQUNMLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBO0FBQUEsTUFDQSxNQUFNLEtBQUssUUFBUTtBQUNqQixZQUFJLFNBQVUsUUFBTyxFQUFDLFFBQVEsQ0FBQyxHQUFHLFFBQVEsT0FBTyxLQUFLLE1BQU0sRUFBQztBQUM3RCxjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sUUFBUTtBQUFBLFVBQ1osT0FBTyxRQUFRLE1BQU0sRUFBRSxJQUFJLENBQUMsQ0FBQyxLQUFLLEdBQUcsTUFBTTtBQUN6QywyQkFBZSxJQUFJLEdBQUc7QUFDdEIsa0JBQU0sUUFBUSxZQUFZO0FBQ3hCLG9CQUFNLFFBQVEsTUFBTSxXQUFXLEdBQUc7QUFDbEMsa0JBQUksQ0FBQyxTQUFTLFVBQVU7QUFDdEIsdUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxjQUNGO0FBQ0Esa0JBQUksS0FBSztBQUNQLG9CQUFJO0FBQ0Ysd0JBQU0sTUFBTSxNQUFNLElBQUksZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDcEQsc0JBQUksVUFBVTtBQUNaLDJCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsa0JBQ0Y7QUFDQSwwQkFBUSxJQUFJLEtBQUssR0FBRztBQUNwQix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGLFFBQVE7QUFDTix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGO0FBQUEsY0FDRjtBQUNBLHVCQUFTLElBQUksS0FBSyxLQUFLO0FBQ3ZCLHFCQUFPLEtBQUssR0FBRztBQUFBLFlBQ2pCLEdBQUc7QUFDSCxrQkFBTSxVQUFVLEtBQUssUUFBUSxNQUFNO0FBQ2pDLGtCQUFJLGFBQWEsSUFBSSxHQUFHLE1BQU0sU0FBUztBQUNyQyw2QkFBYSxPQUFPLEdBQUc7QUFBQSxjQUN6QjtBQUFBLFlBQ0YsQ0FBQztBQUNELHlCQUFhLElBQUksS0FBSyxPQUFPO0FBQzdCLG1CQUFPO0FBQUEsVUFDVCxDQUFDO0FBQUEsUUFDSDtBQUNBLGVBQU8sRUFBQyxRQUFRLE9BQU07QUFBQSxNQUN4QjtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQSxRQUFRLFVBQVUsT0FBTyxDQUFDLEdBQUc7QUFDM0IsWUFBSSxZQUFZLE1BQU87QUFDdkIsY0FBTSxXQUFXLGNBQWM7QUFDL0IsWUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGVBQWUsQ0FBQyxRQUFTO0FBQzdELGNBQU0sU0FBUyxLQUFLLFlBQVk7QUFDaEMsY0FBTSxJQUFJLElBQUk7QUFDZCxjQUFNLE9BQU8sVUFBVSxJQUFJLFFBQVE7QUFDbkMsWUFBSSxTQUFTLEtBQUssU0FBUyxVQUFhLElBQUksT0FBTyxPQUFRO0FBQzNELGtCQUFVLElBQUksVUFBVSxDQUFDO0FBRXpCLGFBQUssY0FBYyxRQUFRLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDNUMsY0FBSSxZQUFZLFNBQVMsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFFBQVM7QUFDdEQsZ0JBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxnQkFBTSxPQUFPLElBQUksV0FBVztBQUM1QixpQkFBTyxTQUFTO0FBQ2hCLGdCQUFNLFdBQVcsS0FBSyxRQUFRO0FBQzlCLGdCQUFNLFNBQVMsS0FBSyxVQUFVO0FBQzlCLGNBQUksT0FBTyxjQUFjO0FBQ3ZCLG1CQUFPLGFBQWEsUUFDbEIsU0FBUyxJQUNMLEtBQUssSUFBSSxNQUFNLFlBQVksS0FBSyxPQUFPLElBQUksSUFBSSxLQUFLLE1BQU0sSUFDMUQ7QUFBQSxVQUNSO0FBQ0EsZUFBSyxLQUFLLFFBQVEsUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxpQkFBTyxRQUFRLElBQUk7QUFDbkIsZUFBSyxRQUFRLE9BQU87QUFDcEIsaUJBQU8sTUFBTTtBQUFBLFFBQ2YsQ0FBQztBQUFBLE1BQ0g7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUNiLDRCQUFvQjtBQUNwQixnQkFBUSxRQUFRLElBQUk7QUFDcEIsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQUEsTUFDMUQ7QUFBQSxNQUNBLGFBQWE7QUFDWCw0QkFBb0I7QUFDcEIsZ0JBQVEsQ0FBQztBQUNULGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUN4RCxlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQUEsTUFDZixhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLFVBQVU7QUFDUixtQkFBVztBQUNYLGdCQUFRO0FBQ1IsY0FBTSxNQUFNO0FBQ1osY0FBTSxVQUFVO0FBQ2hCLGNBQU07QUFDTixxQkFBYTtBQUNiLGtCQUFVO0FBQ1Ysa0JBQVU7QUFDVixhQUFLLFNBQVMsUUFBUSxFQUFFLE1BQU0sTUFBTTtBQUFBLFFBQUMsQ0FBQztBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQzFiTyxNQUFNLFdBQU4sTUFBZTtBQUFBLElBQ1o7QUFBQSxJQUNBLFNBQVM7QUFBQSxJQUNULFNBQWdDO0FBQUEsSUFDaEMsVUFBMkI7QUFBQSxJQUMzQixVQUF3QztBQUFBLElBQ3hDLFlBQXFDO0FBQUEsSUFDckMsVUFBMkI7QUFBQSxJQUMzQixhQUFhO0FBQUEsSUFFckIsY0FBYztBQUNaLFdBQUssUUFBUSxZQUFZO0FBQUEsUUFDdkIsV0FBVztBQUFBLFFBQ1gsV0FBVztBQUFBLFFBQ1gsb0JBQW9CO0FBQUEsTUFDdEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVBLE1BQWEsVUFBeUI7QUFDcEMsVUFBSSxLQUFLLE9BQVE7QUFDakIsV0FBSyxTQUFTO0FBQ2QsWUFBTSxLQUFLLE1BQU0sS0FBSztBQUFBLFFBQ3BCLEtBQUs7QUFBQSxRQUNMLE9BQU87QUFBQSxRQUNQLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxRQUNSLE9BQU87QUFBQSxRQUNQLE9BQU87QUFBQSxRQUNQLEtBQUs7QUFBQSxRQUNMLE1BQU07QUFBQSxRQUNOLFNBQVM7QUFBQSxNQUNYLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxvQkFBMEI7QUFDL0IsV0FBSyxNQUFNLE9BQU87QUFDbEIsV0FBSyxNQUFNLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFDbkUsV0FBSyxpQkFBaUI7QUFBQSxJQUN4QjtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFVBQUksS0FBSyxXQUFZO0FBQ3JCLFlBQU0sTUFBTSxLQUFLLE1BQU07QUFDdkIsWUFBTSxVQUFVLEtBQUssTUFBTTtBQUMzQixVQUFJLENBQUMsT0FBTyxDQUFDLFFBQVM7QUFDdEIsV0FBSyxhQUFhO0FBRWxCLFVBQUk7QUFFRixjQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsWUFBSSxPQUFPO0FBQ1gsWUFBSSxVQUFVLFFBQVE7QUFDdEIsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGVBQU8sT0FBTztBQUNkLGVBQU8sVUFBVSxRQUFRO0FBQ3pCLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsYUFBSyxLQUFLLFFBQVE7QUFDbEIsWUFBSSxRQUFRLE1BQU07QUFDbEIsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsWUFBSSxNQUFNO0FBQ1YsYUFBSyxTQUFTO0FBQ2QsYUFBSyxVQUFVO0FBR2YsY0FBTSxVQUFVLElBQUksYUFBYTtBQUNqQyxjQUFNLFNBQVMsSUFBSSxhQUFhLEdBQUcsU0FBUyxJQUFJLFVBQVU7QUFDMUQsY0FBTSxPQUFPLE9BQU8sZUFBZSxDQUFDO0FBQ3BDLGlCQUFTLElBQUksR0FBRyxJQUFJLFNBQVMsS0FBSztBQUNoQyxlQUFLLENBQUMsS0FBSyxLQUFLLE9BQU8sSUFBSSxJQUFJLEtBQUs7QUFBQSxRQUN0QztBQUNBLGNBQU0sUUFBUSxJQUFJLG1CQUFtQjtBQUNyQyxjQUFNLFNBQVM7QUFDZixjQUFNLE9BQU87QUFDYixjQUFNLEtBQUssSUFBSSxtQkFBbUI7QUFDbEMsV0FBRyxPQUFPO0FBQ1YsV0FBRyxVQUFVLFFBQVE7QUFDckIsV0FBRyxFQUFFLFFBQVE7QUFDYixjQUFNLFFBQVEsSUFBSSxXQUFXO0FBQzdCLGNBQU0sS0FBSyxRQUFRO0FBQ25CLGNBQU0sUUFBUSxFQUFFO0FBQ2hCLFdBQUcsUUFBUSxLQUFLO0FBQ2hCLGNBQU0sUUFBUSxPQUFPO0FBQ3JCLGNBQU0sTUFBTTtBQUNaLGFBQUssVUFBVTtBQUNmLGFBQUssWUFBWTtBQUNqQixhQUFLLFVBQVU7QUFBQSxNQUNqQixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFBQSxJQUVPLHNCQUFzQixTQUFpQixXQUFtQixRQUF1QjtBQUN0RixZQUFNLE1BQU0sS0FBSyxNQUFNO0FBQ3ZCLFVBQUksQ0FBQyxPQUFPLENBQUMsS0FBSyxVQUFVLENBQUMsS0FBSyxXQUFXLENBQUMsS0FBSyxXQUFXLENBQUMsS0FBSyxVQUFXO0FBQy9FLFlBQU0sTUFBTSxJQUFJO0FBQ2hCLFlBQU0sZ0JBQWdCLEtBQU0sVUFBVSxNQUFPO0FBQzdDLFlBQU0sZUFBZSxTQUFTLFFBQVMsVUFBVSxNQUFPLFFBQVE7QUFDaEUsWUFBTSxlQUFlLFNBQVMsT0FBUyxZQUFZLE1BQU8sUUFBUTtBQUNsRSxZQUFNLGdCQUFnQixNQUFPLFlBQVksTUFBTztBQUVoRCxXQUFLLE9BQU8sVUFBVSxnQkFBZ0IsZUFBZSxLQUFLLElBQUk7QUFDOUQsV0FBSyxRQUFRLEtBQUssZ0JBQWdCLGNBQWMsS0FBSyxJQUFJO0FBQ3pELFdBQUssUUFBUSxLQUFLLGdCQUFnQixjQUFjLEtBQUssSUFBSTtBQUN6RCxXQUFLLFVBQVUsVUFBVSxnQkFBZ0IsZUFBZSxLQUFLLElBQUk7QUFBQSxJQUNuRTtBQUFBLElBRU8sUUFDTCxLQUNBLE1BQ007QUFDTixXQUFLLE1BQU0sUUFBUSxLQUFLLElBQUk7QUFBQSxJQUM5QjtBQUFBLElBRU8sYUFBc0I7QUFDM0IsV0FBSyxNQUFNLFdBQVc7QUFDdEIsYUFBTyxLQUFLLE1BQU0sUUFBUTtBQUFBLElBQzVCO0FBQUEsSUFFTyxVQUFtQjtBQUN4QixhQUFPLEtBQUssTUFBTSxRQUFRO0FBQUEsSUFDNUI7QUFBQSxJQUVPLFVBQWdCO0FBQ3JCLFVBQUk7QUFDRixhQUFLLFFBQVEsS0FBSztBQUNsQixhQUFLLFNBQVMsS0FBSztBQUFBLE1BQ3JCLFFBQVE7QUFBQSxNQUVSO0FBQ0EsV0FBSyxNQUFNLFFBQVE7QUFBQSxJQUNyQjtBQUFBLEVBQ0Y7OztBQ3RJQSxzQkFBbUI7QUEyRFosTUFBTSxXQUFOLGNBQXVCLGNBQUFDLFFBQU8sTUFBTTtBQUFBLElBQ2pDO0FBQUEsSUFDQTtBQUFBLElBQ0EsWUFBWTtBQUFBLElBQ1osV0FBVztBQUFBLElBRVg7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUVBLFVBQTRCLENBQUM7QUFBQSxJQUM3QixhQUEwQixDQUFDO0FBQUEsSUFDM0IsZUFBOEIsQ0FBQztBQUFBLElBRS9CLFNBQXFCO0FBQUEsTUFDM0IsR0FBRztBQUFBLE1BQ0gsR0FBRztBQUFBLE1BQ0gsSUFBSTtBQUFBLE1BQ0osSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsS0FBSztBQUFBLE1BQ0wsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsV0FBVztBQUFBLE1BQ1gsT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLElBQ1Q7QUFBQSxJQUVRLGVBQWU7QUFBQSxJQUNmLGVBQWU7QUFBQSxJQUNmLFVBQVU7QUFBQSxJQUNWLGtCQUFpQztBQUFBLElBRWpDLGdCQUFnQjtBQUFBLElBQ2hCLHFCQUFxQjtBQUFBLElBQ3JCLFdBQVc7QUFBQSxJQUNYLFdBQVc7QUFBQSxJQUNYLGlCQUFpQjtBQUFBLElBRWpCO0FBQUEsSUFFUixjQUFjO0FBQ1osWUFBTSxFQUFFLEtBQUssV0FBVyxDQUFDO0FBQUEsSUFDM0I7QUFBQSxJQUVPLFlBQVksS0FBZ0IsT0FBdUI7QUFDeEQsV0FBSyxNQUFNO0FBQ1gsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRU8sV0FBVyxTQUF3QjtBQUN4QyxXQUFLLFlBQVk7QUFDakIsVUFBSSxDQUFDLFNBQVM7QUFDWixhQUFLLGdCQUFnQjtBQUNyQixhQUFLLHFCQUFxQjtBQUFBLE1BQzVCO0FBQUEsSUFDRjtBQUFBLElBRU8sVUFBVSxRQUF1QjtBQUN0QyxXQUFLLFdBQVc7QUFBQSxJQUNsQjtBQUFBLElBRU8sYUFBYSxRQUE2QjtBQUMvQyxXQUFLLGtCQUFrQjtBQUFBLElBQ3pCO0FBQUEsSUFFTyxnQkFBZ0IsT0FBc0I7QUFDM0MsV0FBSyxxQkFBcUI7QUFDMUIsVUFBSSxDQUFDLE9BQU87QUFDVixhQUFLLGdCQUFnQjtBQUFBLE1BQ3ZCO0FBQUEsSUFDRjtBQUFBLElBRU8sVUFBZ0I7QUFDckIsV0FBSyxLQUFLLE1BQU0sZ0JBQWdCLHNDQUFzQztBQUN0RSxXQUFLLEtBQUssTUFBTSxjQUFjLCtCQUErQjtBQUM3RCxXQUFLLEtBQUssTUFBTSxjQUFjLCtCQUErQjtBQUM3RCxXQUFLLEtBQUssTUFBTSxhQUFhLDhCQUE4QjtBQUMzRCxXQUFLLEtBQUssTUFBTSxtQkFBbUIsb0NBQW9DO0FBQ3ZFLFdBQUssS0FBSyxNQUFNLGFBQWEsOEJBQThCO0FBQzNELFdBQUssS0FBSyxZQUFZLGdCQUFnQix1Q0FBdUM7QUFBQSxRQUMzRSxZQUFZO0FBQUEsUUFDWixhQUFhO0FBQUEsTUFDZixDQUFDO0FBQ0QsV0FBSyxLQUFLLFlBQVksZ0JBQWdCLHVDQUF1QztBQUFBLFFBQzNFLFlBQVk7QUFBQSxRQUNaLGFBQWE7QUFBQSxNQUNmLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxTQUFlO0FBRXBCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUsscUJBQXFCO0FBQzFCLFdBQUssYUFBYSxDQUFDO0FBR25CLFdBQUssVUFBVSxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsY0FBYyxFQUFFLFVBQVUsS0FBSyxHQUFHLEVBQUUsU0FBUyxDQUFDO0FBR2xGLFdBQUssVUFBVSxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUM3QyxXQUFLLFVBQVUsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLENBQUM7QUFDN0MsV0FBSyxlQUFlLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxDQUFDO0FBR2xELFdBQUssYUFBYSxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsWUFBWSxFQUFFLFNBQVMsQ0FBQztBQUMvRCxXQUFLLGFBQWEsS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLFlBQVksRUFBRSxTQUFTLENBQUM7QUFDL0QsV0FBSyxhQUFhLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxXQUFXLEVBQUUsU0FBUyxDQUFDO0FBQzlELFdBQUssY0FBYyxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsaUJBQWlCLEVBQUUsU0FBUyxDQUFDO0FBR3JFLFdBQUssUUFBUSxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUczQyxXQUFLLGNBQWMsS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLFdBQVcsRUFBRSxTQUFTLENBQUMsRUFBRSxlQUFlLEVBQUUsZUFBZSxLQUFLLENBQUM7QUFHdkcsWUFBTSxhQUFzRDtBQUFBLFFBQzFELFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLE9BQU87QUFBQSxRQUNQLGlCQUFpQjtBQUFBLFFBQ2pCLFNBQVMsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsUUFDdEIsT0FBTztBQUFBLE1BQ1Q7QUFDQSxZQUFNLFlBQXFEO0FBQUEsUUFDekQsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsT0FBTztBQUFBLFFBQ1AsT0FBTztBQUFBLE1BQ1Q7QUFFQSxXQUFLLGtCQUFrQixLQUFLLElBQUksS0FBSyxHQUFHLEdBQUcsMkJBQTJCLFNBQVMsRUFBRSxVQUFVLEdBQUcsRUFBRSxTQUFTLENBQUM7QUFDMUcsV0FBSyxtQkFBbUIsS0FBSyxJQUMxQixLQUFLLEdBQUcsR0FBRywwQkFBMEIsRUFBRSxHQUFHLFdBQVcsT0FBTyxVQUFVLENBQUMsRUFDdkUsVUFBVSxHQUFHLEVBQ2IsU0FBUyxDQUFDO0FBRWIsV0FBSyxZQUFZLEtBQUssSUFBSSxLQUFLLEdBQUcsR0FBRyxjQUFjLFVBQVUsRUFBRSxVQUFVLEdBQUcsRUFBRSxTQUFTLENBQUM7QUFDeEYsV0FBSyxZQUFZLEtBQUssSUFBSSxLQUFLLEdBQUcsR0FBRyxjQUFjLFVBQVUsRUFBRSxVQUFVLEdBQUcsRUFBRSxTQUFTLENBQUM7QUFDeEYsV0FBSyxZQUFZLEtBQUssSUFBSSxLQUFLLEdBQUcsR0FBRyxhQUFhLFVBQVUsRUFBRSxVQUFVLEdBQUcsRUFBRSxTQUFTLENBQUM7QUFDdkYsV0FBSyxhQUFhLEtBQUssSUFBSSxLQUFLLEdBQUcsR0FBRyxtQkFBbUIsVUFBVSxFQUFFLFVBQVUsR0FBRyxFQUFFLFNBQVMsQ0FBQztBQUM5RixXQUFLLFlBQVksS0FBSyxJQUNuQixLQUFLLEdBQUcsR0FBRyxtQ0FBbUM7QUFBQSxRQUM3QyxZQUFZO0FBQUEsUUFDWixVQUFVO0FBQUEsUUFDVixPQUFPO0FBQUEsUUFDUCxPQUFPO0FBQUEsTUFDVCxDQUFDLEVBQ0EsVUFBVSxHQUFHLEVBQ2IsU0FBUyxDQUFDO0FBR2IsV0FBSyxjQUFjLEtBQUssYUFBYSxnQkFBZ0IsR0FBRztBQUN4RCxXQUFLLGNBQWMsS0FBSyxhQUFhLGdCQUFnQixJQUFJO0FBR3pELFdBQUssVUFBVSxDQUFDO0FBQ2hCLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGFBQUssUUFBUSxLQUFLO0FBQUEsVUFDaEIsR0FBRyxJQUFJO0FBQUEsVUFDUCxTQUFTLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxVQUNoQyxNQUFNLElBQUksS0FBSyxPQUFPLElBQUk7QUFBQSxVQUMxQixhQUFhLEtBQUssT0FBTyxJQUFJLEtBQUssS0FBSztBQUFBLFFBQ3pDLENBQUM7QUFBQSxNQUNIO0FBR0EsV0FBSyxlQUFlLENBQUM7QUFDckIsZUFBUyxJQUFJLEdBQUcsSUFBSSxJQUFJLEtBQUs7QUFDM0IsYUFBSyxhQUFhLEtBQUs7QUFBQSxVQUNyQixHQUFHLEtBQUssT0FBTztBQUFBLFVBQ2YsR0FBRyxLQUFLLE9BQU87QUFBQSxVQUNmLElBQUksTUFBTSxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQzFCLElBQUksS0FBSyxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQ3pCLE1BQU0sSUFBSSxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQzFCLE9BQU8sT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUFBLFFBQ2hDLENBQUM7QUFBQSxNQUNIO0FBR0EsV0FBSyxNQUFNLEdBQUcsZUFBZSxDQUFDLFlBQWtDO0FBQzlELFlBQUksQ0FBQyxLQUFLLGFBQWEsS0FBSyxTQUFVO0FBQ3RDLGFBQUssV0FBVyxRQUFRO0FBQ3hCLGFBQUssV0FBVyxRQUFRO0FBQ3hCLGNBQU0sV0FBVyxjQUFBQSxRQUFPLEtBQUssU0FBUyxRQUFRLFFBQVEsR0FBRyxRQUFRLEdBQUcsS0FBSyxZQUFZLEdBQUcsS0FBSyxZQUFZLENBQUM7QUFDMUcsWUFBSSxXQUFXLE1BQU0sS0FBSyxvQkFBb0I7QUFDNUMsZUFBSyxnQkFBZ0I7QUFDckIsZUFBSyxPQUFPLFFBQVEsU0FBUyxFQUFFLFFBQVEsSUFBSSxDQUFDO0FBQUEsUUFDOUM7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLE1BQU0sR0FBRyxlQUFlLENBQUMsWUFBa0M7QUFDOUQsYUFBSyxXQUFXLFFBQVE7QUFDeEIsYUFBSyxXQUFXLFFBQVE7QUFDeEIsWUFBSSxLQUFLLHNCQUFzQixRQUFRLFFBQVE7QUFDN0MsZUFBSyxnQkFBZ0I7QUFBQSxRQUN2QjtBQUFBLE1BQ0YsQ0FBQztBQUVELFdBQUssTUFBTSxHQUFHLGFBQWEsTUFBTTtBQUMvQixhQUFLLGdCQUFnQjtBQUFBLE1BQ3ZCLENBQUM7QUFHRCxVQUFJLEtBQUssS0FBSztBQUNaLGFBQUssSUFBSSxHQUFHLGdCQUFnQixNQUFNO0FBQ2hDLGVBQUssVUFBVSxLQUFLLGFBQWEsR0FBRyxxQ0FBcUMsR0FBRztBQUM1RSxlQUFLLE9BQU8sUUFBUSxLQUFLO0FBQUEsUUFDM0IsQ0FBQztBQUNELGFBQUssSUFBSSxHQUFHLG1CQUFtQixNQUFNO0FBQ25DLGVBQUssVUFBVSxLQUFLLGFBQWEsR0FBRyxzQ0FBc0MsR0FBRztBQUM3RSxlQUFLLE9BQU8sUUFBUSxLQUFLO0FBQUEsUUFDM0IsQ0FBQztBQUNELGFBQUssSUFBSSxHQUFHLG1CQUFtQixNQUFNO0FBQ25DLGVBQUssVUFBVSxLQUFLLGFBQWEsR0FBRyx1Q0FBdUMsR0FBRztBQUM5RSxlQUFLLE9BQU8sUUFBUSxTQUFTLEVBQUUsUUFBUSxJQUFJLENBQUM7QUFBQSxRQUM5QyxDQUFDO0FBQ0QsYUFBSyxJQUFJLEdBQUcsZUFBZSxDQUFDLE9BQWdCLFFBQWdCO0FBQzFELGVBQUssT0FBTyxRQUFRLE1BQU07QUFDMUIsZUFBSyxVQUFVLEtBQUssYUFBYSxHQUFHLFFBQVEsR0FBRztBQUFBLHNCQUFrQyxDQUFHO0FBQUEsUUFDdEYsQ0FBQztBQUFBLE1BQ0g7QUFHQSxXQUFLLFlBQVksS0FBSyxNQUFNLE9BQU8sS0FBSyxNQUFNLE1BQU07QUFDcEQsV0FBSyxnQkFBZ0IsQ0FBQyxhQUFrQztBQUN0RCxhQUFLLFlBQVksU0FBUyxPQUFPLFNBQVMsTUFBTTtBQUFBLE1BQ2xEO0FBQ0EsV0FBSyxNQUFNLEdBQUcsVUFBVSxLQUFLLGFBQWE7QUFFMUMsV0FBSyxPQUFPLEtBQUssWUFBWSxNQUFNO0FBQ2pDLFlBQUksS0FBSyxlQUFlO0FBQ3RCLGVBQUssTUFBTSxJQUFJLFVBQVUsS0FBSyxhQUFhO0FBQUEsUUFDN0M7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSxhQUFhLEtBQWEsV0FBZ0M7QUFDaEUsWUFBTSxTQUFTLEtBQUssSUFBSSxPQUFPLEdBQUcsR0FBRyxLQUFLLENBQUMsRUFBRSxTQUFTLENBQUMsRUFBRSxTQUFTLFNBQVMsRUFBRSxXQUFXLEtBQUs7QUFDN0YsWUFBTSxXQUFXLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxDQUFDLEVBQUUsV0FBVyxLQUFLO0FBQ2pFLFlBQU0sYUFBYSxLQUFLLElBQ3JCLEtBQUssR0FBRyxHQUFHLElBQUk7QUFBQSxRQUNkLFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLE9BQU87QUFBQSxRQUNQLE9BQU87QUFBQSxNQUNULENBQUMsRUFDQSxVQUFVLEdBQUcsRUFDYixTQUFTLEVBQUUsRUFDWCxXQUFXLEtBQUs7QUFFbkIsYUFBTztBQUFBLFFBQ0w7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0EsU0FBUztBQUFBLFFBQ1QsT0FBTztBQUFBLFFBQ1AsVUFBVSxLQUFLLE9BQU8sSUFBSSxLQUFLLEtBQUs7QUFBQSxRQUNwQyxPQUFPO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxTQUFTO0FBQUEsTUFDWDtBQUFBLElBQ0Y7QUFBQSxJQUVPLFVBQVUsUUFBcUIsT0FBZSxTQUFpQixXQUFXLEdBQVc7QUFDMUYsYUFBTyxPQUFPLFNBQVMsS0FBSztBQUM1QixhQUFPLE9BQU8sV0FBVyxJQUFJO0FBQzdCLGFBQU8sU0FBUyxXQUFXLElBQUk7QUFDL0IsYUFBTyxXQUFXLFdBQVcsSUFBSSxFQUFFLFFBQVEsT0FBTztBQUNsRCxhQUFPLFVBQVU7QUFDakIsYUFBTyxRQUFRO0FBQ2YsYUFBTyxVQUFVO0FBRWpCLFlBQU0sY0FBYyxXQUFXLEtBQUssY0FBYyxLQUFLLE9BQU8sWUFBWSxPQUFPLEtBQUssT0FBTyxZQUFZO0FBQ3pHLGFBQU8sT0FBTyxTQUFTLGNBQWMsR0FBRztBQUN4QyxXQUFLLE9BQU8sSUFBSTtBQUFBLFFBQ2QsU0FBUyxPQUFPO0FBQUEsUUFDaEIsUUFBUTtBQUFBLFFBQ1IsUUFBUTtBQUFBLFFBQ1IsVUFBVTtBQUFBLFFBQ1YsTUFBTTtBQUFBLE1BQ1IsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLFlBQVksR0FBVyxHQUFpQjtBQUM5QyxZQUFNLGFBQWEsSUFBSSxJQUFJO0FBQzNCLFlBQU0sVUFBVSxJQUFJO0FBRXBCLFlBQU0sU0FBUyxhQUFhLE1BQU0sVUFBVSxLQUFLO0FBQ2pELFlBQU0sU0FBUyxhQUFhLE1BQU0sVUFBVSxLQUFLO0FBQ2pELFlBQU0sVUFBVSxLQUFLLElBQUksSUFBSSxJQUFJLElBQUk7QUFFckMsWUFBTSxRQUFRLEtBQUssSUFBSSxLQUFLLElBQUksVUFBVSxDQUFDO0FBQzNDLFlBQU0sUUFBUSxLQUFLLElBQUksS0FBSyxJQUFJLFNBQVMsTUFBTTtBQUUvQyxZQUFNLFFBQVEsS0FBSyxJQUFJLFNBQVMsYUFBYSxPQUFPLE9BQU8sUUFBUSxJQUFJO0FBQ3ZFLFlBQU0sUUFBUSxLQUFLLElBQUksU0FBUyxhQUFhLE9BQU8sT0FBTyxRQUFRLElBQUk7QUFFdkUsWUFBTSxLQUFLLElBQUk7QUFDZixZQUFNLEtBQUssU0FBUyxRQUFRO0FBRTVCLFlBQU0sT0FBTyxLQUFLLFFBQVE7QUFDMUIsWUFBTSxRQUFRLEtBQUssUUFBUTtBQUMzQixZQUFNLE1BQU0sS0FBSyxRQUFRO0FBQ3pCLFlBQU0sU0FBUyxLQUFLLFFBQVE7QUFFNUIsWUFBTSxTQUFTLEtBQUssSUFBSSxPQUFPLEtBQUs7QUFDcEMsWUFBTSxZQUFZLGNBQUFBLFFBQU8sS0FBSyxNQUFNLFNBQVMsS0FBSyxNQUFNLElBQUk7QUFDNUQsWUFBTSxRQUFRLGNBQUFBLFFBQU8sS0FBSyxNQUFNLFNBQVMsT0FBTyxJQUFJLEVBQUU7QUFFdEQsWUFBTSxRQUFRLGFBQWEsT0FBTyxLQUFLLEtBQUssSUFBSSxJQUFJLE9BQU8sS0FBSyxJQUFJLEtBQUssUUFBUSxJQUFJLENBQUM7QUFDdEYsWUFBTSxRQUFRLGFBQWEsU0FBUyxLQUFLLElBQUksSUFBSSxRQUFRLElBQUksSUFBSSxTQUFTO0FBRTFFLFdBQUssU0FBUyxFQUFFLEdBQUcsR0FBRyxJQUFJLElBQUksTUFBTSxPQUFPLEtBQUssUUFBUSxPQUFPLFdBQVcsT0FBTyxNQUFNO0FBR3ZGLFlBQU0sVUFBVSxLQUFLLElBQUksSUFBSSxNQUFNLElBQUksSUFBSTtBQUMzQyxXQUFLLFFBQVEsWUFBWSxJQUFJLEtBQUssSUFBSSxHQUFHLEVBQUUsU0FBUyxPQUFPO0FBRzNELFdBQUssV0FBVyxZQUFZLE1BQU0sRUFBRSxFQUFFLFNBQVMsU0FBUztBQUN4RCxXQUFLLFdBQVcsWUFBWSxJQUFJLEdBQUcsRUFBRSxTQUFTLFlBQVksSUFBSTtBQUM5RCxXQUFLLFdBQVcsWUFBWSxPQUFPLEVBQUUsRUFBRSxTQUFTLFNBQVM7QUFDekQsV0FBSyxZQUFZLFlBQVksSUFBSSxNQUFNLEVBQUUsU0FBUyxZQUFZLElBQUk7QUFHbEUsVUFBSSxDQUFDLEtBQUssZUFBZTtBQUN2QixhQUFLLFlBQVksWUFBWSxPQUFPLEtBQUs7QUFBQSxNQUMzQztBQUNBLFdBQUssWUFBWSxTQUFTLFlBQVksSUFBSTtBQUMxQyxXQUFLLFVBQVUsWUFBWSxPQUFPLFFBQVEsS0FBSyxZQUFZLEVBQUU7QUFDN0QsV0FBSyxVQUFVLFdBQVcsQ0FBQyxPQUFPO0FBR2xDLFlBQU0sV0FBVyxXQUFXLGFBQWEsU0FBUztBQUNsRCxXQUFLLFVBQVUsWUFBWSxRQUFRO0FBQ25DLFdBQUssVUFBVSxZQUFZLFFBQVE7QUFDbkMsV0FBSyxVQUFVLFlBQVksUUFBUTtBQUNuQyxXQUFLLFdBQVcsWUFBWSxRQUFRO0FBRXBDLFlBQU0sV0FBVyxJQUFJO0FBQ3JCLFdBQUssZ0JBQWdCLFFBQVEsV0FBVyxrQkFBa0IseUJBQXlCO0FBQ25GLFdBQUssaUJBQWlCLFFBQVEsV0FBVyxrQkFBa0Isd0JBQXdCO0FBQ25GLFlBQU0sUUFBUSxNQUFNLEtBQUssSUFBSSxXQUFXLEtBQUssSUFBSSxZQUFZLEVBQUU7QUFDL0QsV0FBSyxnQkFBZ0IsWUFBWSxXQUFXLE9BQU8sS0FBSyxLQUFLLFFBQVEsTUFBTSxLQUFLO0FBQ2hGLFdBQUssaUJBQWlCLFlBQVksV0FBVyxRQUFRLEtBQUssS0FBSyxRQUFRLE1BQU0sS0FBSztBQUNsRixXQUFLLGdCQUFnQixXQUFXLENBQUMsT0FBTztBQUN4QyxXQUFLLGlCQUFpQixXQUFXLENBQUMsT0FBTztBQUV6QyxZQUFNLGFBQWEsTUFBTTtBQUN6QixXQUFLLFVBQVUsWUFBWSxNQUFNLEtBQUssYUFBYSxFQUFFO0FBQ3JELFdBQUssVUFBVSxZQUFZLElBQUksTUFBTSxhQUFhLE9BQU8sRUFBRTtBQUMzRCxXQUFLLFVBQVUsWUFBWSxPQUFPLEtBQUssYUFBYSxFQUFFO0FBQ3RELFdBQUssV0FBVyxZQUFZLElBQUksU0FBUyxhQUFhLE9BQU8sRUFBRTtBQUcvRCxXQUFLLFlBQVksUUFBUSxPQUFPLGFBQWE7QUFDN0MsV0FBSyxZQUFZLFFBQVEsS0FBSyxhQUFhO0FBQzNDLFdBQUssWUFBWSxRQUFRLFFBQVEsYUFBYTtBQUM5QyxXQUFLLFlBQVksUUFBUSxNQUFNLGFBQWE7QUFBQSxJQUM5QztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFTUSxXQUFXLE1BQWdFO0FBQ2pGLFlBQU0sS0FBTSxPQUFPLElBQUssS0FBSztBQUM3QixZQUFNLEVBQUUsTUFBTSxPQUFPLEtBQUssT0FBTyxJQUFJLEtBQUs7QUFDMUMsVUFBSSxJQUFJLE1BQU07QUFDWixjQUFNLElBQUksSUFBSTtBQUNkLGVBQU8sRUFBRSxHQUFHLE1BQU0sR0FBRyxjQUFBQSxRQUFPLEtBQUssT0FBTyxRQUFRLEtBQUssQ0FBQyxHQUFHLElBQUksR0FBRyxJQUFJLEVBQUU7QUFBQSxNQUN4RSxXQUFXLElBQUksS0FBSztBQUNsQixjQUFNLEtBQUssSUFBSSxRQUFRO0FBQ3ZCLGVBQU8sRUFBRSxHQUFHLGNBQUFBLFFBQU8sS0FBSyxPQUFPLE1BQU0sT0FBTyxDQUFDLEdBQUcsR0FBRyxLQUFLLElBQUksR0FBRyxJQUFJLEVBQUU7QUFBQSxNQUN2RSxXQUFXLElBQUksTUFBTTtBQUNuQixjQUFNLEtBQUssSUFBSSxPQUFPO0FBQ3RCLGVBQU8sRUFBRSxHQUFHLE9BQU8sR0FBRyxjQUFBQSxRQUFPLEtBQUssT0FBTyxLQUFLLFFBQVEsQ0FBQyxHQUFHLElBQUksSUFBSSxJQUFJLEVBQUU7QUFBQSxNQUMxRSxPQUFPO0FBQ0wsY0FBTSxLQUFLLElBQUksUUFBUTtBQUN2QixlQUFPLEVBQUUsR0FBRyxjQUFBQSxRQUFPLEtBQUssT0FBTyxPQUFPLE1BQU0sQ0FBQyxHQUFHLEdBQUcsUUFBUSxJQUFJLEdBQUcsSUFBSSxHQUFHO0FBQUEsTUFDM0U7QUFBQSxJQUNGO0FBQUEsSUFFUSxnQkFBZ0IsR0FBVyxHQUF3QjtBQUV6RCxZQUFNLFdBQVcsY0FBQUEsUUFBTyxRQUFRLE1BQU0sYUFBYSxPQUFRO0FBQzNELFlBQU0sV0FBVyxjQUFBQSxRQUFPLFFBQVEsTUFBTSxhQUFhLE9BQVE7QUFDM0QsWUFBTSxTQUFTLGNBQUFBLFFBQU8sUUFBUSxNQUFNLGFBQWEsRUFBRSxnQkFBZ0IsS0FBSyxVQUFXLFFBQVE7QUFDM0YsWUFBTSxZQUFZLGNBQUFBLFFBQU8sUUFBUSxNQUFNLGFBQWEsUUFBUTtBQUU1RCxVQUFJLElBQUksTUFBTTtBQUVaLGNBQU0sSUFBSSxjQUFBQSxRQUFPLFFBQVEsTUFBTSxZQUFZLGVBQWUsVUFBVSxVQUFVLEtBQU0sSUFBSSxPQUFRLEdBQUc7QUFDbkcsZUFBTyxjQUFBQSxRQUFPLFFBQVEsTUFBTSxTQUFTLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQUEsTUFDcEQsV0FBVyxJQUFJLE9BQU87QUFFcEIsZUFBTztBQUFBLE1BQ1QsV0FBVyxJQUFJLE9BQU87QUFFcEIsY0FBTSxLQUFLLElBQUksU0FBUztBQUN4QixjQUFNLElBQUksY0FBQUEsUUFBTyxRQUFRLE1BQU0sWUFBWSxlQUFlLFFBQVEsV0FBVyxLQUFLLElBQUksRUFBRTtBQUN4RixlQUFPLGNBQUFBLFFBQU8sUUFBUSxNQUFNLFNBQVMsRUFBRSxHQUFHLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFBQSxNQUNwRCxXQUFXLElBQUksT0FBTztBQUVwQixjQUFNLEtBQUssSUFBSSxTQUFTO0FBQ3hCLGNBQU0sSUFBSSxjQUFBQSxRQUFPLFFBQVEsTUFBTSxZQUFZLGVBQWUsV0FBVyxVQUFVLEtBQUssSUFBSSxFQUFFO0FBQzFGLGVBQU8sY0FBQUEsUUFBTyxRQUFRLE1BQU0sU0FBUyxFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUFBLE1BQ3BELE9BQU87QUFFTCxlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFBQSxJQUVPLE9BQU8sT0FBZSxTQUF1QjtBQUNsRCxZQUFNLEtBQUssS0FBSyxJQUFJLFVBQVUsS0FBTSxJQUFJO0FBQ3hDLFdBQUssV0FBVztBQUVoQixVQUFJLENBQUMsS0FBSyxJQUFLO0FBQ2YsWUFBTSxJQUFJLEtBQUssSUFBSTtBQUduQixXQUFLLGdCQUFnQixNQUFNLE1BQU8sRUFBRSxTQUFTLFVBQVUsTUFBTztBQUM5RCxXQUFLLGdCQUFnQixNQUFNLE1BQU8sRUFBRSxTQUFTLFVBQVUsTUFBTztBQUc5RCxZQUFNLGNBQWMsT0FBTyxFQUFFLFdBQVc7QUFDeEMsaUJBQVcsS0FBSyxLQUFLLFNBQVM7QUFDNUIsVUFBRSxLQUFLLEVBQUUsSUFBSSxjQUFjLE1BQU07QUFBQSxNQUNuQztBQUdBLFlBQU0sU0FBUyxFQUFFLGdCQUFnQixLQUFLLE1BQU8sRUFBRSxnQkFBZ0IsTUFBTyxJQUFNLEVBQUUsU0FBUyxxQkFBcUIsS0FBSyxNQUFNO0FBQ3ZILFdBQUssV0FBVztBQUFBLFFBQ2QsS0FBSyxPQUFPLE1BQU0sS0FBSyxPQUFPLElBQUksT0FBTztBQUFBLFFBQ3pDLEtBQUssT0FBTyxPQUFPLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxNQUM1QztBQUdBLFdBQUssb0JBQW9CLElBQUksQ0FBQztBQUc5QixXQUFLLGFBQWEsS0FBSyxhQUFhLEVBQUU7QUFDdEMsV0FBSyxhQUFhLEtBQUssYUFBYSxFQUFFO0FBR3RDLFVBQUksS0FBSyxhQUFhLENBQUMsS0FBSyxVQUFVO0FBQ3BDLGFBQUssa0JBQWtCO0FBQ3ZCLFlBQUksS0FBSyxrQkFBa0IsS0FBSyxFQUFFLE9BQU8sT0FBTyxFQUFFLGFBQWEsTUFBTSxFQUFFLGdCQUFnQixJQUFJO0FBQ3pGLGVBQUssaUJBQWlCO0FBQ3RCLGNBQUksS0FBSyxPQUFPLElBQUksS0FBSztBQUN2QixpQkFBSyxVQUFVLEtBQUssYUFBYSxHQUFHLE9BQU8sRUFBRSxJQUFJLFFBQVEsQ0FBQyxDQUFDO0FBQUEsZUFBbUIsR0FBRztBQUFBLFVBQ25GLE9BQU87QUFDTCxpQkFBSyxVQUFVLEtBQUssYUFBYSxHQUFHLEdBQUcsS0FBSyxNQUFNLEVBQUUsTUFBTSxHQUFHLENBQUM7QUFBQSxrQkFBa0MsR0FBRztBQUFBLFVBQ3JHO0FBQ0EsZUFBSyxPQUFPLFFBQVEsT0FBTyxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQUEsUUFDN0M7QUFBQSxNQUNGO0FBR0EsV0FBSyxnQkFBZ0IsSUFBSSxDQUFDO0FBRzFCLFdBQUssVUFBVSxRQUFRLHFCQUFnQixFQUFFLFVBQVUsUUFBUSxDQUFDLENBQUMsT0FBSTtBQUNqRSxXQUFLLFVBQVUsUUFBUSxxQkFBZ0IsRUFBRSxnQkFBZ0IsUUFBUSxDQUFDLENBQUMsTUFBTTtBQUN6RSxXQUFLLFVBQVUsUUFBUSxvQkFBZSxFQUFFLFVBQVUsUUFBUSxDQUFDLENBQUMsT0FBSTtBQUNoRSxXQUFLLFdBQVcsUUFBUSwwQkFBcUIsS0FBSyxNQUFNLEVBQUUsU0FBUyxZQUFZLENBQUMsR0FBRztBQUduRixXQUFLLG9CQUFvQixDQUFDO0FBQzFCLFdBQUssb0JBQW9CLENBQUM7QUFDMUIsV0FBSyxrQkFBa0I7QUFDdkIsV0FBSyxPQUFPLENBQUM7QUFBQSxJQUNmO0FBQUEsSUFFUSxvQkFBb0IsSUFBWSxHQUFzQjtBQUM1RCxZQUFNLEVBQUUsTUFBTSxLQUFLLFFBQVEsT0FBTyxPQUFPLFVBQVUsSUFBSSxLQUFLO0FBQzVELFVBQUksS0FBSyxpQkFBaUIsS0FBSyxhQUFhLENBQUMsS0FBSyxVQUFVO0FBQzFELGFBQUssWUFBWTtBQUFBLFVBQ2YsY0FBQUEsUUFBTyxLQUFLLE9BQU8sS0FBSyxZQUFZLEdBQUcsS0FBSyxVQUFVLElBQUk7QUFBQSxVQUMxRCxjQUFBQSxRQUFPLEtBQUssT0FBTyxLQUFLLFlBQVksR0FBRyxLQUFLLFVBQVUsSUFBSTtBQUFBLFFBQzVEO0FBRUEsY0FBTSxVQUFVLEtBQUssWUFBWSxJQUFJLEtBQUs7QUFDMUMsY0FBTSxVQUFVLEtBQUssWUFBWSxJQUFJLEtBQUs7QUFFMUMsY0FBTSxjQUFjLEtBQUssSUFBSSxXQUFXLGVBQWUsSUFBSSxLQUFLO0FBQ2hFLFlBQUksWUFBWTtBQUNoQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDMUIsZ0JBQU0sT0FBTyxjQUFBQSxRQUFPLEtBQUssT0FBTyxNQUFNLElBQUksU0FBUyxLQUFLLElBQUksT0FBTyxDQUFDO0FBQ3BFLGdCQUFNLE9BQU8sY0FBQUEsUUFBTyxLQUFLLFNBQVMsUUFBUSxTQUFTLFNBQVMsTUFBTSxJQUFJO0FBQ3RFLGNBQUksT0FBTyxhQUFhO0FBQ3RCLGtCQUFNLFNBQVMsS0FBSyxJQUFJLGFBQWEsR0FBRyxFQUFFO0FBQzFDLGdCQUFJLFNBQVMsR0FBRztBQUNkLDBCQUFZO0FBRVosa0JBQUksS0FBSyxPQUFPLElBQUksTUFBTTtBQUN4QixxQkFBSyxXQUFXLEtBQUs7QUFBQSxrQkFDbkIsR0FBRyxRQUFRLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxrQkFDbEMsR0FBRyxRQUFRLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxrQkFDbEMsS0FBSyxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQUEsa0JBQzVCLElBQUksTUFBTSxLQUFLLE9BQU8sSUFBSTtBQUFBLGtCQUMxQixNQUFNO0FBQUEsa0JBQ04sU0FBUyxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsa0JBQ2hDLFFBQVEsSUFBSSxLQUFLLE9BQU8sSUFBSTtBQUFBLGtCQUM1QixPQUFPO0FBQUEsZ0JBQ1QsQ0FBQztBQUFBLGNBQ0g7QUFBQSxZQUNGO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFDQSxZQUFJLFdBQVc7QUFDYixlQUFLLE9BQU8sUUFBUSxVQUFVLEVBQUUsUUFBUSxNQUFNLFVBQVUsSUFBSSxDQUFDO0FBQUEsUUFDL0Q7QUFBQSxNQUNGLE9BQU87QUFDTCxhQUFLLFlBQVk7QUFBQSxVQUNmLGNBQUFBLFFBQU8sS0FBSyxPQUFPLEtBQUssWUFBWSxHQUFHLE9BQU8sSUFBSTtBQUFBLFVBQ2xELGNBQUFBLFFBQU8sS0FBSyxPQUFPLEtBQUssWUFBWSxHQUFHLE9BQU8sSUFBSTtBQUFBLFFBQ3BEO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGFBQWEsSUFBaUIsSUFBa0I7QUFDdEQsVUFBSSxDQUFDLEdBQUcsUUFBUztBQUNqQixTQUFHLFNBQVM7QUFDWixTQUFHLFlBQVksS0FBSztBQUNwQixVQUFJLEdBQUcsU0FBUyxHQUFHO0FBQ2pCLFdBQUcsVUFBVTtBQUNiLFdBQUcsT0FBTyxXQUFXLEtBQUs7QUFDMUIsV0FBRyxTQUFTLFdBQVcsS0FBSztBQUM1QixXQUFHLFdBQVcsV0FBVyxLQUFLO0FBQzlCO0FBQUEsTUFDRjtBQUVBLFlBQU0sT0FBTyxLQUFLLElBQUksR0FBRyxRQUFRLElBQUk7QUFDckMsWUFBTSxJQUFJLEdBQUc7QUFDYixZQUFNLElBQUksR0FBRyxRQUFRO0FBQ3JCLFNBQUcsT0FBTyxZQUFZLEdBQUcsQ0FBQztBQUUxQixZQUFNLEtBQUssS0FBSyxJQUFJLEtBQUssR0FBRyxXQUFXLFFBQVEsRUFBRTtBQUNqRCxZQUFNLEtBQUssR0FBRyxXQUFXLFNBQVM7QUFDbEMsWUFBTSxLQUFLO0FBQ1gsWUFBTSxLQUFLLElBQUksS0FBSyxLQUFLLE9BQU8sWUFBWSxLQUFLLE1BQU07QUFFdkQsU0FBRyxXQUFXLFlBQVksSUFBSSxFQUFFO0FBQ2hDLFNBQUcsU0FBUyxNQUFNO0FBQ2xCLFNBQUcsU0FBUyxVQUFVLFVBQVUsSUFBSTtBQUNwQyxTQUFHLFNBQVMsVUFBVSxHQUFHLFNBQVUsQ0FBQztBQUNwQyxTQUFHLFNBQVMsZ0JBQWdCLEtBQUssS0FBSyxHQUFHLEtBQUssS0FBSyxHQUFHLElBQUksSUFBSSxFQUFFO0FBQ2hFLFNBQUcsU0FBUyxrQkFBa0IsS0FBSyxLQUFLLEdBQUcsS0FBSyxLQUFLLEdBQUcsSUFBSSxJQUFJLEVBQUU7QUFBQSxJQUNwRTtBQUFBLElBRVEsZ0JBQWdCLElBQVksR0FBc0I7QUFDeEQsZUFBUyxJQUFJLEtBQUssV0FBVyxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDcEQsY0FBTSxJQUFJLEtBQUssV0FBVyxDQUFDO0FBQzNCLFVBQUUsUUFBUTtBQUNWLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFDZCxVQUFFLEtBQUssRUFBRSxLQUFLO0FBQ2QsWUFBSSxFQUFFLFFBQVEsRUFBRSxTQUFTO0FBQ3ZCLGVBQUssV0FBVyxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQzdCO0FBQUEsTUFDRjtBQUVBLFlBQU0sRUFBRSxHQUFHLEVBQUUsSUFBSSxLQUFLO0FBQ3RCLGlCQUFXLEtBQUssS0FBSyxjQUFjO0FBQ2pDLGNBQU0sWUFBWSxFQUFFLGdCQUFnQixVQUFVLE1BQU0sRUFBRSxnQkFBZ0IsVUFBVSxPQUFPO0FBQ3ZGLFVBQUUsS0FBTSxFQUFFLEtBQUssWUFBWSxLQUFNLEtBQUssSUFBSSxLQUFLLENBQUM7QUFDaEQsVUFBRSxLQUFNLEVBQUUsS0FBSyxZQUFZLEtBQU0sS0FBSyxJQUFJLEtBQUssQ0FBQztBQUNoRCxZQUFJLEVBQUUsSUFBSSxHQUFHO0FBQ1gsWUFBRSxJQUFJO0FBQ04sWUFBRSxJQUFJLEtBQUssT0FBTztBQUFBLFFBQ3BCO0FBQ0EsWUFBSSxFQUFFLElBQUksRUFBRyxHQUFFLEtBQUs7QUFDcEIsWUFBSSxFQUFFLElBQUksRUFBRyxHQUFFLEtBQUs7QUFBQSxNQUN0QjtBQUFBLElBQ0Y7QUFBQSxJQUVRLG9CQUFvQixHQUFzQjtBQUNoRCxZQUFNLElBQUksS0FBSztBQUNmLFFBQUUsTUFBTTtBQUNSLFlBQU0sRUFBRSxHQUFHLEdBQUcsR0FBRyxJQUFJLEtBQUs7QUFHMUIsUUFBRSxVQUFVLFNBQVUsSUFBSTtBQUMxQixRQUFFLFNBQVMsR0FBRyxHQUFHLElBQUksQ0FBQztBQUV0QixZQUFNLFVBQ0osRUFBRSxnQkFBZ0IsYUFDZCxXQUNBLEVBQUUsZ0JBQWdCLFVBQ2xCLFdBQ0EsRUFBRSxnQkFBZ0IsV0FBVyxFQUFFLGdCQUFnQixXQUMvQyxVQUNBO0FBQ04sUUFBRSxVQUFVLFNBQVMsSUFBSTtBQUN6QixRQUFFLFNBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxDQUFDO0FBRzNCLFFBQUUsVUFBVSxHQUFHLFNBQVUsSUFBSTtBQUM3QixlQUFTLElBQUksSUFBSSxJQUFJLElBQUksSUFBSSxLQUFLLElBQUk7QUFDcEMsVUFBRSxVQUFVO0FBQ1osVUFBRSxPQUFPLElBQUksQ0FBQztBQUNkLFVBQUUsT0FBTyxJQUFJLElBQUksQ0FBQztBQUNsQixVQUFFLFdBQVc7QUFBQSxNQUNmO0FBR0EsaUJBQVcsS0FBSyxLQUFLLGNBQWM7QUFDakMsY0FBTSxLQUFLLEtBQUssS0FBSyxFQUFFLEtBQUssSUFBSSxLQUFLO0FBQ3JDLGNBQU0sS0FBSyxFQUFFLElBQUk7QUFDakIsWUFBSSxFQUFFLGdCQUFnQixXQUFXLEVBQUUsZ0JBQWdCLFVBQVU7QUFDM0QsWUFBRSxVQUFVLFVBQVUsRUFBRSxLQUFLO0FBQzdCLFlBQUUsV0FBVyxJQUFJLElBQUksRUFBRSxPQUFPLEdBQUc7QUFBQSxRQUNuQyxXQUFXLEVBQUUsZ0JBQWdCLFNBQVM7QUFDcEMsWUFBRSxVQUFVLEtBQUssU0FBVSxFQUFFLEtBQUs7QUFDbEMsWUFBRSxVQUFVO0FBQ1osWUFBRSxPQUFPLElBQUksRUFBRTtBQUNmLFlBQUUsT0FBTyxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQ3hCLFlBQUUsV0FBVztBQUFBLFFBQ2YsV0FBVyxFQUFFLGdCQUFnQixjQUFjLEVBQUUsZ0JBQWdCLFNBQVM7QUFDcEUsWUFBRSxVQUFVLFVBQVUsRUFBRSxRQUFRLEdBQUc7QUFDbkMsWUFBRSxXQUFXLElBQUksSUFBSSxFQUFFLE9BQU8sR0FBRztBQUFBLFFBQ25DO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLG9CQUFvQixHQUFzQjtBQUNoRCxZQUFNLElBQUksS0FBSztBQUNmLFFBQUUsTUFBTTtBQUNSLFlBQU0sRUFBRSxNQUFNLE9BQU8sS0FBSyxRQUFRLE1BQU0sSUFBSSxLQUFLO0FBQ2pELFlBQU0sVUFBVTtBQUdoQixRQUFFLFVBQVUsUUFBUSxHQUFHLFFBQVUsSUFBSTtBQUNyQyxRQUFFLGtCQUFrQixNQUFNLEtBQUssUUFBUSxNQUFNLFNBQVMsS0FBSyxPQUFPO0FBRWxFLFFBQUUsVUFBVSxRQUFRLEdBQUcsU0FBVSxJQUFJO0FBQ3JDLFFBQUUsa0JBQWtCLE1BQU0sS0FBSyxRQUFRLE1BQU0sU0FBUyxLQUFLLE9BQU87QUFHbEUsWUFBTSxPQUFPO0FBQ2IsZUFBUyxJQUFJLEdBQUcsSUFBSSxNQUFNLEtBQUs7QUFDN0IsY0FBTSxLQUFLLElBQUk7QUFDZixjQUFNLE1BQU0sSUFBSSxLQUFLO0FBQ3JCLGNBQU0sS0FBSyxLQUFLLFdBQVcsRUFBRTtBQUM3QixjQUFNLEtBQUssS0FBSyxXQUFXLEVBQUU7QUFDN0IsY0FBTSxNQUFNLEtBQUssaUJBQWlCLEtBQUssTUFBTSxLQUFLLENBQUM7QUFDbkQsVUFBRSxVQUFVLFFBQVEsR0FBRyxLQUFLLElBQUk7QUFDaEMsVUFBRSxVQUFVO0FBQ1osVUFBRSxPQUFPLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFDbkIsVUFBRSxPQUFPLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFDbkIsVUFBRSxXQUFXO0FBQUEsTUFDZjtBQUdBLFFBQUUsVUFBVSxLQUFLLFVBQVUsSUFBSTtBQUMvQixRQUFFLGtCQUFrQixNQUFNLEtBQUssUUFBUSxNQUFNLFNBQVMsS0FBSyxPQUFPO0FBR2xFLGlCQUFXLEtBQUssS0FBSyxTQUFTO0FBQzVCLGNBQU0sSUFBSSxLQUFLLFdBQVcsRUFBRSxDQUFDO0FBQzdCLGNBQU0sTUFBTSxFQUFFLFVBQVUsUUFBUSxRQUFRLEtBQUssSUFBSSxLQUFLLFVBQVUsSUFBSSxFQUFFLFdBQVcsSUFBSTtBQUNyRixjQUFNLEtBQUssRUFBRSxJQUFJLEVBQUUsS0FBSztBQUN4QixjQUFNLEtBQUssRUFBRSxJQUFJLEVBQUUsS0FBSztBQUV4QixZQUFJLEVBQUUsSUFBSSxNQUFNO0FBRWQsZ0JBQU0sWUFBWSxFQUFFLElBQUk7QUFDeEIsY0FBSSxZQUFZLEtBQUs7QUFDbkIsY0FBRSxVQUFVLFVBQVUsR0FBRztBQUN6QixjQUFFLFdBQVcsSUFBSSxJQUFJLEVBQUUsT0FBTyxJQUFJO0FBQUEsVUFDcEMsT0FBTztBQUNMLGNBQUUsVUFBVSxLQUFLLFVBQVUsSUFBSTtBQUMvQixjQUFFLGFBQWEsSUFBSSxJQUFJLEVBQUUsUUFBUSxPQUFPLFlBQVksS0FBSztBQUFBLFVBQzNEO0FBQUEsUUFDRixXQUFXLEVBQUUsSUFBSSxPQUFPO0FBRXRCLFlBQUUsVUFBVSxLQUFLLFVBQVUsSUFBSTtBQUMvQixZQUFFLGFBQWEsSUFBSSxJQUFJLEVBQUUsT0FBTyxJQUFJO0FBQUEsUUFDdEMsV0FBVyxFQUFFLElBQUksT0FBTztBQUV0QixZQUFFLFVBQVUsVUFBVSxJQUFJO0FBQzFCLFlBQUUsV0FBVyxJQUFJLElBQUksRUFBRSxPQUFPLElBQUk7QUFBQSxRQUNwQyxPQUFPO0FBRUwsWUFBRSxVQUFVLFVBQVUsSUFBSTtBQUMxQixZQUFFLFdBQVcsSUFBSSxJQUFJLEVBQUUsT0FBTyxJQUFJO0FBQUEsUUFDcEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsb0JBQTBCO0FBQ2hDLFlBQU0sSUFBSSxLQUFLO0FBQ2YsUUFBRSxNQUFNO0FBQ1IsVUFBSSxDQUFDLEtBQUssZ0JBQWlCO0FBRTNCLFlBQU0sUUFBUSxPQUFPLE9BQU8sS0FBSyxJQUFJLEtBQUssVUFBVSxHQUFHO0FBQ3ZELFlBQU0sRUFBRSxNQUFNLE9BQU8sS0FBSyxRQUFRLElBQUksSUFBSSxPQUFPLE9BQU8sVUFBVSxJQUFJLEtBQUs7QUFDM0UsUUFBRSxVQUFVLEdBQUcsU0FBVSxPQUFPLFFBQVEsR0FBRztBQUUzQyxZQUFNLElBQUksS0FBSyxZQUFZLFFBQVE7QUFDbkMsVUFBSSxLQUFLLG9CQUFvQixnQkFBZ0IsS0FBSyxvQkFBb0IsT0FBTztBQUMzRSxVQUFFLGFBQWEsTUFBTSxJQUFJLENBQUM7QUFBQSxNQUM1QjtBQUNBLFVBQUksS0FBSyxvQkFBb0IsZ0JBQWdCLEtBQUssb0JBQW9CLE9BQU87QUFDM0UsVUFBRSxhQUFhLElBQUksS0FBSyxDQUFDO0FBQUEsTUFDM0I7QUFDQSxVQUFJLEtBQUssb0JBQW9CLGVBQWUsS0FBSyxvQkFBb0IsT0FBTztBQUMxRSxVQUFFLGFBQWEsT0FBTyxJQUFJLENBQUM7QUFBQSxNQUM3QjtBQUNBLFVBQUksS0FBSyxvQkFBb0IsV0FBVyxLQUFLLG9CQUFvQixPQUFPO0FBQ3RFLFVBQUUsYUFBYSxJQUFJLFFBQVEsSUFBSSxJQUFJO0FBQUEsTUFDckM7QUFDQSxVQUFJLEtBQUssb0JBQW9CLFdBQVc7QUFDdEMsVUFBRSxVQUFVLEdBQUcsVUFBVSxPQUFPLFFBQVEsSUFBSTtBQUM1QyxVQUFFLGFBQWEsT0FBTyxPQUFPLEtBQUssWUFBWSxRQUFRLENBQUM7QUFBQSxNQUN6RDtBQUFBLElBQ0Y7QUFBQSxJQUVRLE9BQU8sR0FBc0I7QUFDbkMsWUFBTSxJQUFJLEtBQUs7QUFDZixRQUFFLE1BQU07QUFDUixZQUFNLEVBQUUsTUFBTSxPQUFPLEtBQUssUUFBUSxJQUFJLFdBQVcsT0FBTyxNQUFNLElBQUksS0FBSztBQUd2RSxXQUFLLGNBQWMsR0FBRyxNQUFNLElBQUksS0FBSyxXQUFXLEtBQUssY0FBYyxPQUFRO0FBQzNFLFdBQUssY0FBYyxHQUFHLE9BQU8sSUFBSSxLQUFLLFdBQVcsS0FBSyxjQUFjLFFBQVE7QUFHNUUsZUFBUyxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDMUIsY0FBTSxJQUFJLEVBQUUsY0FBYyxDQUFDO0FBQzNCLFlBQUksS0FBSyxLQUFNO0FBQ2YsY0FBTSxPQUFPLGNBQUFBLFFBQU8sS0FBSyxPQUFPLE1BQU0sSUFBSSxTQUFTLEtBQUssSUFBSSxPQUFPLENBQUM7QUFDcEUsY0FBTSxJQUFJLEtBQUssSUFBSTtBQUNuQixVQUFFLFVBQVUsVUFBVSxNQUFNLElBQUksR0FBRztBQUNuQyxVQUFFLFVBQVUsR0FBRyxVQUFVLElBQUk7QUFHN0IsVUFBRSxVQUFVO0FBQ1osVUFBRSxPQUFPLE1BQU0sT0FBTyxDQUFDO0FBQ3ZCLFVBQUUsT0FBTyxPQUFPLElBQUksTUFBTSxJQUFJO0FBQzlCLFVBQUUsT0FBTyxNQUFNLE9BQU8sQ0FBQztBQUN2QixVQUFFLE9BQU8sT0FBTyxJQUFJLE1BQU0sSUFBSTtBQUM5QixVQUFFLFVBQVU7QUFDWixVQUFFLFNBQVM7QUFDWCxVQUFFLFdBQVc7QUFHYixVQUFFLFVBQVUsU0FBVSxPQUFPLENBQUM7QUFDOUIsVUFBRSxXQUFXLE9BQU8sSUFBSSxLQUFLLE9BQU8sSUFBSSxNQUFNLElBQUksSUFBSTtBQUFBLE1BQ3hEO0FBR0EsVUFBSSxFQUFFLGNBQWMsTUFBTSxDQUFDLEtBQUssZUFBZTtBQUM3QyxjQUFNLElBQUksTUFBTSxNQUFNLEtBQUssSUFBSSxLQUFLLFVBQVUsQ0FBQztBQUMvQyxVQUFFLFVBQVUsR0FBRyxVQUFVLE9BQU8sSUFBSSxJQUFJO0FBQ3hDLFVBQUUsYUFBYSxPQUFPLE9BQU8sS0FBSyxZQUFZLElBQUksQ0FBQztBQUFBLE1BQ3JEO0FBR0EsVUFBSSxLQUFLLGVBQWU7QUFDdEIsY0FBTSxVQUFVLEtBQUssWUFBWSxJQUFJLEtBQUs7QUFDMUMsY0FBTSxVQUFVLEtBQUssWUFBWSxJQUFJLEtBQUs7QUFDMUMsY0FBTSxVQUFVLE9BQU8sS0FBSyxPQUFPLElBQUk7QUFDdkMsY0FBTSxZQUFZLEtBQUssSUFBSSxXQUFXLGVBQWUsSUFBSSxLQUFLLE1BQU07QUFFcEUsVUFBRSxVQUFVLFVBQVUsSUFBSTtBQUMxQixVQUFFLGFBQWEsU0FBUyxVQUFVLEdBQUcsU0FBUyxVQUFVLEdBQUcsVUFBVSxVQUFVLE9BQU87QUFDdEYsVUFBRSxVQUFVLFVBQVUsR0FBRztBQUN6QixVQUFFLGFBQWEsU0FBUyxVQUFVLEdBQUcsU0FBUyxVQUFVLEdBQUcsVUFBVSxXQUFXLE1BQU0sT0FBTztBQUFBLE1BQy9GO0FBR0EsaUJBQVcsS0FBSyxLQUFLLFlBQVk7QUFDL0IsY0FBTSxJQUFJLEVBQUUsT0FBTyxFQUFFO0FBQ3JCLFVBQUUsVUFBVSxFQUFFLFFBQVEsSUFBSSxLQUFLLElBQUk7QUFDbkMsVUFBRSxXQUFXLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxVQUFVLE1BQU0sSUFBSSxJQUFJO0FBQUEsTUFDbkQ7QUFBQSxJQUNGO0FBQUEsSUFFUSxjQUNOLEdBQ0EsR0FDQSxHQUNBLFFBQ0EsT0FDQSxPQUNNO0FBQ04sUUFBRSxVQUFVLEtBQUssT0FBTyxJQUFJO0FBQzVCLGVBQVMsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQzFCLGNBQU0sSUFBSSxRQUFTLElBQUksS0FBSyxLQUFNO0FBQ2xDLFVBQUUsVUFBVTtBQUNaLFVBQUUsT0FBTyxHQUFHLENBQUM7QUFDYixVQUFFLE9BQU8sSUFBSSxLQUFLLElBQUksQ0FBQyxJQUFJLFFBQVEsSUFBSSxLQUFLLElBQUksQ0FBQyxJQUFJLE1BQU07QUFDM0QsVUFBRSxXQUFXO0FBQUEsTUFDZjtBQUNBLFFBQUUsVUFBVSxPQUFPLEdBQUc7QUFDdEIsUUFBRSxXQUFXLEdBQUcsR0FBRyxDQUFDO0FBQUEsSUFDdEI7QUFBQSxFQUNGOzs7QUNsM0JBLHFCQUF5QjtBQUd6QixNQUFPLHdCQUFRLGFBQUFDOzs7QUNEUixNQUFNLGdCQUFrQztBQUFBLElBQzdDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixjQUFjO0FBQUEsTUFDZCxlQUFlO0FBQUEsTUFDZixlQUFlO0FBQUEsTUFDZixhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLGNBQWM7QUFBQSxNQUNkLGVBQWU7QUFBQSxNQUNmLGVBQWU7QUFBQSxNQUNmLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sY0FBYztBQUFBLE1BQ2QsZUFBZTtBQUFBLE1BQ2YsZUFBZTtBQUFBLE1BQ2YsYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixjQUFjO0FBQUEsTUFDZCxlQUFlO0FBQUEsTUFDZixlQUFlO0FBQUEsTUFDZixhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLGNBQWM7QUFBQSxNQUNkLGVBQWU7QUFBQSxNQUNmLGVBQWU7QUFBQSxNQUNmLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sY0FBYztBQUFBLE1BQ2QsZUFBZTtBQUFBLE1BQ2YsZUFBZTtBQUFBLE1BQ2YsYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQSxFQUNGO0FBRU8sTUFBTSxpQkFBb0M7QUFBQSxJQUMvQztBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLElBQ2I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsSUFDYjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLElBQ2I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsSUFDYjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLFdBQXVDO0FBQUEsSUFDbEQsYUFBYTtBQUFBLE1BQ1gsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLElBQ2I7QUFBQSxJQUNBLEtBQUs7QUFBQSxNQUNILElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQSxZQUFZO0FBQUEsTUFDVixJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsSUFDYjtBQUFBLElBQ0EsVUFBVTtBQUFBLE1BQ1IsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLElBQ2I7QUFBQSxJQUNBLGNBQWM7QUFBQSxNQUNaLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQSxVQUFVO0FBQUEsTUFDUixJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsSUFDYjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLFdBQXlCO0FBQUEsSUFDcEM7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLGVBQWU7QUFBQSxJQUNqQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLGVBQWU7QUFBQSxJQUNqQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLGVBQWU7QUFBQSxJQUNqQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLGVBQWU7QUFBQSxJQUNqQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLGVBQWU7QUFBQSxJQUNqQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLGVBQWU7QUFBQSxJQUNqQjtBQUFBLEVBQ0Y7OztBQ2hMQSxXQUFTLE1BQU0sR0FBVyxLQUFhLEtBQXFCO0FBQzFELFdBQU8sS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLEtBQUssQ0FBQyxDQUFDO0FBQUEsRUFDdkM7QUFFTyxNQUFNLFlBQU4sY0FBd0Isc0JBQWE7QUFBQSxJQUNuQztBQUFBLElBQ0MsY0FBYztBQUFBLElBQ2QsVUFBVTtBQUFBLElBQ1YsYUFBYTtBQUFBLElBQ2IsZUFBZSxvQkFBSSxJQUFZO0FBQUEsSUFDL0IsZUFBZTtBQUFBLElBQ2YscUJBQXFCO0FBQUEsSUFDckIsd0JBQXdCO0FBQUEsSUFFaEMsWUFBWSxZQUFZLEdBQUc7QUFDekIsWUFBTTtBQUNOLFdBQUssUUFBUSxLQUFLLG1CQUFtQixTQUFTO0FBQUEsSUFDaEQ7QUFBQSxJQUVRLG1CQUFtQixXQUFnQztBQUN6RCxZQUFNLFlBQVksY0FBYyxDQUFDO0FBQ2pDLGFBQU87QUFBQSxRQUNMLFVBQVU7QUFBQSxVQUNSLG9CQUFvQjtBQUFBLFVBQ3BCLGNBQWM7QUFBQSxVQUNkLFNBQVM7QUFBQSxVQUNULFNBQVM7QUFBQSxRQUNYO0FBQUEsUUFDQSxjQUFjLFVBQVU7QUFBQSxRQUN4QixhQUFhO0FBQUEsUUFDYixlQUFlLFVBQVU7QUFBQSxRQUN6QixXQUFXO0FBQUEsUUFDWCxXQUFXO0FBQUEsUUFDWCxpQkFBaUI7QUFBQSxRQUNqQixnQkFBZ0I7QUFBQSxRQUNoQixVQUFVO0FBQUEsUUFDVixnQkFBZ0I7QUFBQSxRQUNoQixtQkFBbUI7QUFBQSxRQUNuQixLQUFLO0FBQUEsUUFDTCxlQUFlLENBQUMsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUFBLFFBQzFCLFlBQVk7QUFBQSxRQUNaLGVBQWU7QUFBQSxRQUNmLGNBQWM7QUFBQSxRQUNkLFdBQVc7QUFBQSxRQUNYLFlBQVk7QUFBQSxRQUNaLGNBQWMsVUFBVTtBQUFBLFFBQ3hCLFVBQVUsVUFBVTtBQUFBLFFBQ3BCLGFBQWEsVUFBVTtBQUFBLFFBQ3ZCLGFBQWE7QUFBQSxRQUNiLE9BQU87QUFBQSxRQUNQO0FBQUEsUUFDQSxlQUFlLENBQUM7QUFBQSxRQUNoQixjQUFjO0FBQUEsUUFDZCxlQUFlO0FBQUEsTUFDakI7QUFBQSxJQUNGO0FBQUEsSUFFTyxNQUFNLG9CQUFvQixNQUFZO0FBQzNDLFlBQU0sS0FBSyxvQkFBb0IsS0FBSyxJQUFJLEtBQUssTUFBTSxXQUFXLEtBQUssTUFBTSxLQUFLLE1BQU0sS0FBSyxDQUFDLElBQUk7QUFDOUYsV0FBSyxRQUFRLEtBQUssbUJBQW1CLEVBQUU7QUFDdkMsV0FBSyxjQUFjO0FBQ25CLFdBQUssVUFBVTtBQUNmLFdBQUssYUFBYTtBQUNsQixXQUFLLGVBQWU7QUFDcEIsV0FBSyxxQkFBcUI7QUFDMUIsV0FBSyx3QkFBd0I7QUFDN0IsV0FBSyxLQUFLLGdCQUFnQixLQUFLLEtBQUs7QUFBQSxJQUN0QztBQUFBLElBRU8sV0FBVyxJQUFxQjtBQUNyQyxhQUFPLEtBQUssTUFBTSxjQUFjLFNBQVMsRUFBRTtBQUFBLElBQzdDO0FBQUEsSUFFTyxZQUFZLFNBQXVDO0FBQ3hELFlBQU0sSUFBSSxLQUFLLE1BQU07QUFDckIsVUFBSSxPQUFPLFFBQVEsdUJBQXVCLFVBQVU7QUFDbEQsVUFBRSxxQkFBcUIsTUFBTSxRQUFRLG9CQUFvQixJQUFJLEdBQUc7QUFBQSxNQUNsRTtBQUNBLFVBQUksT0FBTyxRQUFRLGlCQUFpQixVQUFVO0FBQzVDLFVBQUUsZUFBZSxNQUFNLFFBQVEsY0FBYyxJQUFJLEdBQUc7QUFBQSxNQUN0RDtBQUNBLFVBQUksT0FBTyxRQUFRLFlBQVksVUFBVTtBQUN2QyxVQUFFLFVBQVUsTUFBTSxRQUFRLFNBQVMsSUFBSSxHQUFHO0FBQUEsTUFDNUM7QUFDQSxVQUFJLE9BQU8sUUFBUSxZQUFZLFVBQVU7QUFDdkMsVUFBRSxVQUFVLE1BQU0sUUFBUSxTQUFTLElBQUksR0FBRztBQUFBLE1BQzVDO0FBQUEsSUFDRjtBQUFBLElBRU8sV0FBVyxJQUFxQjtBQUNyQyxZQUFNLE1BQU0sU0FBUyxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sRUFBRTtBQUM1QyxVQUFJLENBQUMsSUFBSyxRQUFPO0FBQ2pCLFVBQUksS0FBSyxXQUFXLEVBQUUsRUFBRyxRQUFPO0FBQ2hDLFVBQUksS0FBSyxNQUFNLGNBQWMsSUFBSSxLQUFNLFFBQU87QUFFOUMsV0FBSyxNQUFNLGVBQWUsSUFBSTtBQUM5QixXQUFLLE1BQU0sY0FBYyxLQUFLLEVBQUU7QUFDaEMsV0FBSyxLQUFLLGlCQUFpQixHQUFHO0FBQzlCLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFTyxhQUFhLGNBQXNCLElBQW9CO0FBQzVELFVBQUksZUFBZSxLQUFLLGVBQWUsRUFBRyxRQUFPO0FBQ2pELFlBQU0sU0FBUyxLQUFLLE1BQU0sY0FBYyxZQUFZO0FBQ3BELFVBQUksVUFBVSxLQUFPLFFBQU87QUFDNUIsWUFBTSxPQUFPLEtBQUssV0FBVyxlQUFlLElBQUksT0FBTztBQUN2RCxZQUFNLFNBQVMsS0FBSyxJQUFJLFFBQVEsT0FBTyxFQUFFO0FBQ3pDLFdBQUssTUFBTSxjQUFjLFlBQVksSUFBSSxLQUFLLElBQUksR0FBRyxTQUFTLE1BQU07QUFDcEUsV0FBSyxNQUFNLGVBQWU7QUFFMUIsWUFBTSxZQUNILEtBQUssTUFBTSxjQUFjLENBQUMsSUFDekIsS0FBSyxNQUFNLGNBQWMsQ0FBQyxJQUMxQixLQUFLLE1BQU0sY0FBYyxDQUFDLElBQzFCLEtBQUssTUFBTSxjQUFjLENBQUMsS0FDNUI7QUFDRixVQUFJLFNBQVMsUUFBUSxXQUFXLE1BQU07QUFDcEMsYUFBSyxLQUFLLGlCQUFpQjtBQUFBLE1BQzdCO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLHNCQUE0QjtBQUNqQyxXQUFLLE1BQU0sZ0JBQWdCLENBQUMsTUFBTSxNQUFNLE1BQU0sSUFBSTtBQUNsRCxXQUFLLE1BQU0sYUFBYTtBQUFBLElBQzFCO0FBQUEsSUFFTyxnQkFBZ0IsSUFBa0I7QUFDdkMsV0FBSyxhQUFhLElBQUksRUFBRTtBQUFBLElBQzFCO0FBQUEsSUFFUSxvQkFBb0IsSUFBa0I7QUFDNUMsVUFBSSxDQUFDLEtBQUssYUFBYSxJQUFJLEVBQUUsR0FBRztBQUM5QixhQUFLLGFBQWEsSUFBSSxFQUFFO0FBQ3hCLGFBQUssS0FBSyxrQkFBa0IsRUFBRTtBQUFBLE1BQ2hDO0FBQUEsSUFDRjtBQUFBLElBRU8sS0FBSyxJQUFZLG1CQUFtQixPQUFhO0FBQ3RELFlBQU0sSUFBSSxLQUFLO0FBQ2YsWUFBTSxZQUFZLE1BQU0sSUFBSSxHQUFHLEdBQUc7QUFDbEMsVUFBSSxhQUFhLEVBQUc7QUFFcEIsWUFBTSxVQUFVLGNBQWMsRUFBRSxZQUFZLGNBQWMsTUFBTTtBQUNoRSxZQUFNLFdBQVcsS0FBSyxNQUFNLEVBQUUsWUFBWSxjQUFjLE1BQU07QUFHOUQsVUFBSSxDQUFDLGtCQUFrQjtBQUNyQixhQUFLLGVBQWU7QUFDcEIsVUFBRSxlQUFlLEtBQUssSUFBSSxHQUFHLFFBQVEsY0FBYyxLQUFLLFdBQVc7QUFDbkUsWUFBSSxFQUFFLGdCQUFnQixHQUFHO0FBQ3ZCLFlBQUUsYUFBYTtBQUNmLFlBQUUsYUFBYSxFQUFFLFlBQVk7QUFDN0IsZUFBSyxjQUFjO0FBQ25CLGdCQUFNLFdBQVcsY0FBYyxFQUFFLFlBQVksY0FBYyxNQUFNO0FBQ2pFLFlBQUUsV0FBVyxTQUFTO0FBQ3RCLFlBQUUsY0FBYyxTQUFTO0FBQ3pCLFlBQUUsZ0JBQWdCLFNBQVM7QUFDM0IsWUFBRSxlQUFlLFNBQVM7QUFHMUIsWUFBRSxlQUFlO0FBQ2pCLFlBQUUsU0FBUztBQUNYLFlBQUUsWUFBWSxLQUFLLElBQUksRUFBRSxXQUFXLEtBQUssTUFBTSxFQUFFLEtBQUssQ0FBQztBQUN2RCxlQUFLLEtBQUssZUFBZSxVQUFVLEVBQUUsVUFBVTtBQUMvQyxjQUFJLEVBQUUsZUFBZSxHQUFHO0FBQ3RCLGlCQUFLLG9CQUFvQixjQUFjO0FBQUEsVUFDekM7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUdBLFlBQU0sY0FBYyxjQUFjLEVBQUUsWUFBWSxjQUFjLE1BQU07QUFDcEUsWUFBTSxRQUNKLEtBQUssSUFBSyxLQUFLLGNBQWMsS0FBSyxJQUFJLElBQUksWUFBWSxXQUFXLElBQUssS0FBSyxLQUFLLENBQUMsSUFDakYsWUFBWTtBQUNkLFlBQU0sWUFBWSxZQUFZLGVBQWUsUUFBUSxXQUFXO0FBQ2hFLFFBQUUsaUJBQWlCLFlBQVksRUFBRSxnQkFBZ0IsTUFBTSxZQUFZLEtBQUssR0FBRyxDQUFDO0FBRzVFLFlBQU0sV0FBVyxLQUFLLFdBQVcsVUFBVSxJQUFJLE9BQU87QUFDdEQsWUFBTSxlQUFlLEtBQUssV0FBVyxVQUFVLElBQUksT0FBTztBQUMxRCxZQUFNLFlBQVksS0FBSyxXQUFXLGNBQWMsSUFBSSxPQUFPO0FBQzNELFlBQU0sV0FBVyxLQUFLLFdBQVcsV0FBVyxJQUFJLElBQU07QUFDdEQsWUFBTSxZQUFZLEtBQUssV0FBVyxZQUFZLElBQUksTUFBTTtBQUN4RCxZQUFNLGVBQWUsS0FBSyxXQUFXLGVBQWUsSUFBSSxPQUFPO0FBQy9ELFlBQU0sbUJBQW1CLEtBQUssV0FBVyxlQUFlLElBQUksSUFBTTtBQUdsRSxZQUFNLE9BQU8sRUFBRSxTQUFTLHFCQUFxQjtBQUM3QyxZQUFNLFFBQVEsRUFBRSxTQUFTLGVBQWU7QUFDeEMsWUFBTSxRQUFTLEVBQUUsU0FBUyxVQUFVLE1BQU87QUFDM0MsWUFBTSxRQUFTLEVBQUUsU0FBUyxVQUFVLE1BQU87QUFHM0MsWUFBTSxnQkFBZ0IsSUFBTSxPQUFPLFFBQVEsUUFBUSxPQUFPO0FBQzFELFlBQU0sZUFBZSxNQUFNLFFBQVEsTUFBTSxPQUFPLE1BQU0sV0FBVztBQUNqRSxRQUFFLG9CQUFvQixNQUFNLGVBQWUsR0FBRyxFQUFFLElBQUksRUFBRSxtQkFBbUIsTUFBTSxZQUFZLEdBQUcsR0FBRyxDQUFDO0FBQ2xHLFFBQUUsbUJBQW1CLE1BQU0sY0FBYyxHQUFLLEdBQUcsSUFBSSxFQUFFLGtCQUFrQixNQUFNLFlBQVksR0FBRyxHQUFHLENBQUM7QUFHbEcsWUFBTSxlQUFlLEtBQUssSUFBSSxLQUFLLEVBQUUsa0JBQWtCLEVBQUUsY0FBYztBQUN2RSxZQUFNLGFBQWEsTUFBTSxRQUFRLE9BQU8sT0FBTyxRQUFRLE9BQU8sS0FBSyxLQUFLLGVBQWUsRUFBRSxHQUFHLEtBQUssR0FBRztBQUNwRyxRQUFFLGFBQWEsYUFBYSxFQUFFLFlBQVksTUFBTSxZQUFZLEtBQUssR0FBRyxDQUFDO0FBR3JFLFlBQU0sWUFDSCxFQUFFLGNBQWMsQ0FBQyxJQUFJLEVBQUUsY0FBYyxDQUFDLElBQUksRUFBRSxjQUFjLENBQUMsSUFBSSxFQUFFLGNBQWMsQ0FBQyxLQUFLO0FBQ3hGLFFBQUUsYUFBYSxNQUFNLFdBQVcsS0FBSyxHQUFHLEdBQUc7QUFJM0MsWUFBTSxvQkFBb0IsT0FBTyxLQUFLLEVBQUUsZ0JBQWdCLE1BQU0sTUFBTSxHQUFHO0FBQ3ZFLFlBQU0saUJBQ0osUUFDQSxRQUFRLEtBQ1IsT0FBTyxJQUNQLFFBQVEsT0FDUCxFQUFFLGNBQWMsTUFBTSxPQUN2QixvQkFDQSxXQUFXO0FBQ2IsUUFBRSxjQUFjLE1BQU0sZ0JBQWdCLEtBQUssRUFBRSxJQUFJLEVBQUUsYUFBYSxNQUFNLFlBQVksS0FBSyxHQUFHLENBQUM7QUFJM0YsWUFBTSxpQkFDSixFQUFFLGVBQWUsS0FBTyxPQUFPLEtBQU8sUUFBUSxRQUFRLFlBQVksS0FBSztBQUN6RSxRQUFFLGNBQWMsTUFBTSxnQkFBZ0IsRUFBRSxlQUFlLEdBQUcsRUFBRSxJQUFJLEVBQUUsYUFBYSxNQUFNLFlBQVksS0FBSyxHQUFHLENBQUM7QUFHMUcsVUFBSSxFQUFFLFlBQVksR0FBSztBQUNyQixjQUFNLGFBQWEsTUFBTyxDQUFDLEVBQUUsWUFBYSxRQUFRLFdBQVcsTUFBTyxJQUFJO0FBQ3hFLGlCQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUUxQixnQkFBTSxZQUFZLE9BQVEsSUFBSSxJQUFLO0FBQ25DLFlBQUUsY0FBYyxDQUFDLElBQUksTUFBTSxFQUFFLGNBQWMsQ0FBQyxJQUFJLGFBQWEsWUFBWSxXQUFXLEdBQUcsQ0FBQztBQUFBLFFBQzFGO0FBQUEsTUFDRixXQUFXLEVBQUUsWUFBWSxLQUFLO0FBQzVCLGNBQU0sV0FBVyxPQUFPLEVBQUUsWUFBWSxPQUFPLFFBQVEsT0FBTyxNQUFNLElBQUk7QUFDdEUsaUJBQVMsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQzFCLFlBQUUsY0FBYyxDQUFDLElBQUksTUFBTSxFQUFFLGNBQWMsQ0FBQyxJQUFJLFdBQVcsV0FBVyxHQUFHLENBQUM7QUFBQSxRQUM1RTtBQUFBLE1BQ0Y7QUFHQSxZQUFNLGdCQUNILEVBQUUsY0FBYyxDQUFDLElBQUksRUFBRSxjQUFjLENBQUMsSUFBSSxFQUFFLGNBQWMsQ0FBQyxJQUFJLEVBQUUsY0FBYyxDQUFDLEtBQUs7QUFDeEYsUUFBRSxhQUFhLE1BQU0sZUFBZSxLQUFLLEdBQUcsR0FBRztBQUkvQyxZQUFNLGNBQWM7QUFDcEIsWUFBTSxjQUFjLFdBQVcsSUFBSSxPQUFPO0FBQzFDLFlBQU0sZUFBZSxLQUFLLElBQUksQ0FBQyxLQUFLLEtBQUssUUFBUSxlQUFlLGFBQWEsQ0FBQyxDQUFDO0FBRS9FLFlBQU0sZUFBZSxJQUFNLGVBQWU7QUFDMUMsWUFBTSxnQkFBZ0IsTUFBTSxJQUFNLEtBQUssSUFBSSxHQUFHLEVBQUUsWUFBWSxFQUFFLElBQUksT0FBTyxNQUFNLElBQUk7QUFFbkYsWUFBTSxnQkFDSCxNQUFNLEVBQUUsV0FBVyxPQUFPLE9BQU8sT0FBTyxrQkFDeEMsTUFBTSxPQUFPLE1BQU0sT0FBTyxLQUFLLEdBQUcsS0FDbkMsWUFDQSxlQUNBO0FBQ0YsUUFBRSxpQkFBaUIsTUFBTSxjQUFjLEtBQUssR0FBRztBQUcvQyxZQUFNLGFBQWEsT0FBTyxLQUFLLElBQUksTUFBTSxJQUFJLElBQUksT0FBTyxLQUFLLElBQUksR0FBRyxFQUFFLFlBQVksRUFBRSxJQUFJLFNBQVM7QUFDakcsWUFBTSxZQUFZLE9BQVEsRUFBRSxTQUFTLFVBQVUsTUFBTyxPQUFRLEVBQUUsU0FBUyxVQUFVLE1BQU8sUUFBUTtBQUNsRyxRQUFFLG9CQUFvQixNQUFNLFlBQVksVUFBVSxNQUFNLEdBQUc7QUFHM0QsWUFBTSxZQUFZLE1BQU0sRUFBRSxpQkFBaUIsRUFBRSxtQkFBbUIsS0FBSyxHQUFHO0FBQ3hFLFFBQUUsUUFBUSxZQUFZLEVBQUUsT0FBTyxNQUFNLFlBQVksR0FBRyxHQUFHLENBQUM7QUFHeEQsWUFBTSxvQkFBb0IsRUFBRSxlQUFlLEVBQUUsZUFBZTtBQUU1RCxZQUFNLGVBQWUsRUFBRSxnQkFBZ0IsRUFBRTtBQUN6QyxZQUFNLGlCQUNKLEVBQUUsZ0JBQWdCLEVBQUUsZ0JBQ2hCLEVBQUUsRUFBRSxpQkFBaUIsT0FBTyxPQUM1QixLQUFLLEtBQUssWUFBWSxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksWUFBWSxJQUFJLE1BQU0sRUFBRSxpQkFBaUIsSUFBSTtBQUMvRixRQUFFLGNBQWMsTUFBTSxFQUFFLGVBQWUsbUJBQW1CLGtCQUFrQixXQUFXLElBQUksRUFBRTtBQUc3RixZQUFNLGlCQUFpQixLQUFLO0FBQzVCLFlBQU0saUJBQWlCLE9BQVEsRUFBRSxZQUFZLGtCQUFrQixLQUFNLEtBQUssR0FBRyxHQUFHO0FBQ2hGLFFBQUUsa0JBQWtCLGlCQUFpQixFQUFFLGlCQUFpQixNQUFNLFlBQVksS0FBSyxHQUFHLENBQUM7QUFHbkYsVUFBSSxjQUFjO0FBQ2xCLFVBQUksRUFBRSxnQkFBZ0IsSUFBSTtBQUN4Qix1QkFBZSxFQUFFLGdCQUFnQixNQUFNO0FBQUEsTUFDekM7QUFDQSxVQUFJLEVBQUUsYUFBYSxJQUFJO0FBQ3JCLHNCQUFjLEtBQUssSUFBSSxjQUFjLEVBQUUsYUFBYSxNQUFNLElBQUk7QUFBQSxNQUNoRTtBQUNBLFVBQUksa0JBQWtCO0FBQ3BCLHNCQUFjLEtBQUssSUFBSSxhQUFhLENBQUM7QUFBQSxNQUN2QztBQUNBLFFBQUUsZUFBZSxNQUFNLEVBQUUsZUFBZSxjQUFjLFdBQVcsR0FBRyxHQUFHO0FBR3ZFLFdBQUsscUJBQXFCLEtBQUssSUFBSSxHQUFHLEtBQUsscUJBQXFCLFNBQVM7QUFDekUsV0FBSyx3QkFBd0IsS0FBSyxJQUFJLEdBQUcsS0FBSyx3QkFBd0IsU0FBUztBQUUvRSxVQUFJLEVBQUUsY0FBYyxNQUFNLEtBQUssc0JBQXNCLEdBQUc7QUFDdEQsYUFBSyxxQkFBcUI7QUFDMUIsYUFBSyxLQUFLLGdCQUFnQixFQUFFLFVBQVU7QUFDdEMsWUFBSSxDQUFDLGtCQUFrQjtBQUNyQixlQUFLLG9CQUFvQixZQUFZO0FBQUEsUUFDdkM7QUFBQSxNQUNGO0FBRUEsVUFBSSxFQUFFLGlCQUFpQixNQUFNLEtBQUsseUJBQXlCLEdBQUc7QUFDNUQsYUFBSyx3QkFBd0I7QUFDN0IsYUFBSyxLQUFLLG1CQUFtQixFQUFFLGFBQWE7QUFDNUMsWUFBSSxDQUFDLGtCQUFrQjtBQUNyQixlQUFLLG9CQUFvQixVQUFVO0FBQUEsUUFDckM7QUFBQSxNQUNGO0FBR0EsVUFBSSxDQUFDLGtCQUFrQjtBQUNyQixZQUFJLEVBQUUsT0FBTyxPQUFPLEVBQUUsYUFBYSxNQUFNLEVBQUUsZ0JBQWdCLElBQUk7QUFDN0QsZUFBSyxnQkFBZ0I7QUFDckIsZ0JBQU0sT0FBTyxFQUFFLE9BQU8sTUFBTSxNQUFNO0FBQ2xDLGVBQUssV0FBVyxPQUFPO0FBQ3ZCLGVBQUssY0FBYyxFQUFFLE1BQU0sS0FBSztBQUVoQyxjQUFJLEtBQUssV0FBVyxHQUFHO0FBQ3JCLGtCQUFNLFNBQVMsS0FBSyxNQUFNLEtBQUssT0FBTztBQUN0QyxpQkFBSyxXQUFXO0FBQ2hCLGNBQUUsZUFBZTtBQUNqQixnQkFBSSxFQUFFLGVBQWUsSUFBSTtBQUN2QixtQkFBSyxvQkFBb0IsVUFBVTtBQUFBLFlBQ3JDO0FBQUEsVUFDRjtBQUNBLGNBQUksS0FBSyxjQUFjLEdBQUc7QUFDeEIsa0JBQU0sTUFBTSxLQUFLLE1BQU0sS0FBSyxVQUFVO0FBQ3RDLGlCQUFLLGNBQWM7QUFDbkIsY0FBRSxTQUFTO0FBQ1gsZ0JBQUksRUFBRSxRQUFRLEVBQUUsV0FBVztBQUN6QixnQkFBRSxZQUFZLEtBQUssTUFBTSxFQUFFLEtBQUs7QUFBQSxZQUNsQztBQUFBLFVBQ0Y7QUFDQSxjQUFJLEtBQUssZUFBZSxHQUFHO0FBQ3pCLGlCQUFLLG9CQUFvQixLQUFLO0FBQUEsVUFDaEM7QUFBQSxRQUNGLE9BQU87QUFDTCxlQUFLLGNBQWMsS0FBSyxJQUFJLEdBQUcsRUFBRSxNQUFNLElBQUksU0FBUztBQUNwRCxjQUFJLEtBQUssY0FBYyxHQUFHO0FBQ3hCLGtCQUFNLE1BQU0sS0FBSyxNQUFNLEtBQUssVUFBVTtBQUN0QyxpQkFBSyxjQUFjO0FBQ25CLGNBQUUsU0FBUztBQUFBLFVBQ2I7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUdBLFVBQUksRUFBRSxnQkFBZ0IsT0FBTyxDQUFDLGtCQUFrQjtBQUM5QyxVQUFFLGdCQUNBLEVBQUUsaUJBQWlCLEVBQUUsYUFDakIseUlBQ0E7QUFDTixhQUFLLEtBQUssWUFBWSxFQUFFLGFBQWE7QUFBQSxNQUN2QztBQUVBLFFBQUUsZUFBZTtBQUFBLElBQ25CO0FBQUEsRUFDRjs7O0FDalhPLE1BQU0sZ0JBQU4sY0FBNEIsc0JBQWE7QUFBQSxJQUN0QztBQUFBLElBQ0E7QUFBQTtBQUFBLElBR0EsU0FBUyxTQUFTLGVBQWUsU0FBUztBQUFBLElBQzFDLGNBQWMsU0FBUyxlQUFlLGNBQWM7QUFBQSxJQUNwRCxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDdEQsaUJBQWlCLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxJQUMxRCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFFOUMsU0FBUyxTQUFTLGVBQWUsU0FBUztBQUFBLElBQzFDLFlBQVksU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUNoRCxjQUFjLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDckQsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2xELGVBQWUsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBQ3ZELFFBQVEsU0FBUyxlQUFlLFFBQVE7QUFBQSxJQUV4QyxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDcEQsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFBQSxJQUU1QyxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQUEsSUFDbEQsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELGdCQUFnQixTQUFTLGVBQWUsaUJBQWlCO0FBQUEsSUFDekQsZ0JBQWdCLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxJQUN6RCxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBQUEsSUFDNUMsV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLElBQzlDLGFBQWEsU0FBUyxlQUFlLGNBQWM7QUFBQSxJQUNuRCxhQUFhLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDbkQsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2xELGdCQUFnQixTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsSUFFeEQsWUFBWSxTQUFTLGVBQWUsaUJBQWlCO0FBQUEsSUFDckQsYUFBYSxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ25ELFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFBQSxJQUM1QyxhQUFhLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDbkQsYUFBYSxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ25ELGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUVsRCxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDdEQsZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ3RELGNBQWMsU0FBUyxlQUFlLGNBQWM7QUFBQSxJQUNwRCxtQkFBbUIsU0FBUyxlQUFlLG1CQUFtQjtBQUFBLElBQzlELGtCQUFrQixTQUFTLGVBQWUsbUJBQW1CO0FBQUEsSUFFN0QsZ0JBQWdCLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUN4RCxlQUFlLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUN2RCxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDcEQsbUJBQW1CLFNBQVMsZUFBZSxvQkFBb0I7QUFBQSxJQUUvRCxnQkFBZ0IsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBQ3hELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxtQkFBbUIsU0FBUyxlQUFlLG9CQUFvQjtBQUFBLElBRS9ELGdCQUFnQixTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsSUFDeEQsaUJBQWlCLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxJQUMxRCxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBQUEsSUFDNUMsU0FBUyxTQUFTLGVBQWUsU0FBUztBQUFBLElBQzFDLGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUVuRCxvQkFBb0I7QUFBQSxJQUNwQixZQUFZO0FBQUEsSUFDWCxvQkFBb0I7QUFBQSxJQUU1QixZQUFZLEtBQWdCLE9BQWlCO0FBQzNDLFlBQU07QUFDTixXQUFLLE1BQU07QUFDWCxXQUFLLFFBQVE7QUFDYixXQUFLLFdBQVc7QUFDaEIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxtQkFBbUI7QUFBQSxJQUMxQjtBQUFBLElBRVEsYUFBbUI7QUFDekIsV0FBSyxTQUFTLGlCQUFpQixTQUFTLE1BQU07QUFDNUMsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixhQUFLLE1BQU0sUUFBUSxPQUFPO0FBQzFCLGFBQUssS0FBSyxXQUFXO0FBQUEsTUFDdkIsQ0FBQztBQUVELFdBQUssV0FBVyxpQkFBaUIsU0FBUyxNQUFNO0FBQzlDLGFBQUssTUFBTSxRQUFRLE9BQU87QUFDMUIsYUFBSyxjQUFjLFVBQVUsSUFBSSxRQUFRO0FBQ3pDLGFBQUssWUFBWTtBQUNqQixhQUFLLEtBQUssYUFBYTtBQUFBLE1BQ3pCLENBQUM7QUFFRCxZQUFNLFdBQVcsQ0FDZixPQUNBLFNBQ0EsS0FDQSxRQUNHO0FBQ0gsY0FBTSxpQkFBaUIsU0FBUyxNQUFNO0FBQ3BDLGdCQUFNLE1BQU0sT0FBTyxNQUFNLEtBQUs7QUFDOUIsa0JBQVEsY0FBYyxHQUFHLEdBQUc7QUFDNUIsZUFBSyxJQUFJLFlBQVksRUFBRSxDQUFDLEdBQUcsR0FBRyxJQUFJLENBQUM7QUFDbkMsZUFBSyxNQUFNLFFBQVEsS0FBSyxFQUFFLFFBQVEsTUFBTSxVQUFVLElBQUksQ0FBQztBQUFBLFFBQ3pELENBQUM7QUFBQSxNQUNIO0FBRUEsZUFBUyxLQUFLLFlBQVksS0FBSyxTQUFTLHNCQUFzQixPQUFPO0FBQ3JFLGVBQVMsS0FBSyxhQUFhLEtBQUssVUFBVSxnQkFBZ0IsT0FBTztBQUNqRSxlQUFTLEtBQUssZUFBZSxLQUFLLFlBQVksV0FBVyxPQUFPO0FBQ2hFLGVBQVMsS0FBSyxlQUFlLEtBQUssWUFBWSxXQUFXLE9BQU87QUFFaEUsV0FBSyxXQUFXLGlCQUFpQixTQUFTLE1BQU07QUFDOUMsYUFBSyxNQUFNLFFBQVEsT0FBTztBQUMxQixhQUFLLGVBQWUsQ0FBQyxLQUFLLGlCQUFpQjtBQUMzQyxhQUFLLEtBQUssaUJBQWlCLEtBQUssaUJBQWlCO0FBQUEsTUFDbkQsQ0FBQztBQUVELFdBQUssV0FBVyxpQkFBaUIsU0FBUyxNQUFNO0FBQzlDLGFBQUssTUFBTSxRQUFRLFNBQVMsRUFBRSxRQUFRLElBQUksQ0FBQztBQUMzQyxZQUFJLEtBQUssb0JBQW9CLGVBQWUsU0FBUyxHQUFHO0FBQ3RELGVBQUssZ0JBQWdCLEtBQUssb0JBQW9CLENBQUM7QUFBQSxRQUNqRCxPQUFPO0FBQ0wsZUFBSyxlQUFlO0FBQUEsUUFDdEI7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLFdBQVcsaUJBQWlCLFNBQVMsTUFBTTtBQUM5QyxhQUFLLE1BQU0sUUFBUSxPQUFPO0FBQzFCLGFBQUssZUFBZTtBQUFBLE1BQ3RCLENBQUM7QUFFRCxXQUFLLGdCQUFnQixpQkFBaUIsU0FBUyxNQUFNO0FBQ25ELGFBQUssTUFBTSxRQUFRLE9BQU87QUFDMUIsYUFBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQ3hDLGFBQUssWUFBWTtBQUNqQixhQUFLLEtBQUssZ0JBQWdCLEtBQUs7QUFBQSxNQUNqQyxDQUFDO0FBRUQsV0FBSyxZQUFZLGlCQUFpQixTQUFTLE1BQU07QUFDL0MsYUFBSyxNQUFNLFFBQVEsT0FBTztBQUMxQixhQUFLLGFBQWE7QUFBQSxNQUNwQixDQUFDO0FBRUQsV0FBSyxpQkFBaUIsaUJBQWlCLFNBQVMsTUFBTTtBQUNwRCxhQUFLLE1BQU0sUUFBUSxPQUFPO0FBQzFCLGFBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUN6QyxhQUFLLFlBQVk7QUFDakIsYUFBSyxLQUFLLGdCQUFnQixLQUFLO0FBQUEsTUFDakMsQ0FBQztBQUVELFdBQUssWUFBWSxpQkFBaUIsU0FBUyxNQUFNO0FBQy9DLGFBQUssTUFBTSxRQUFRLE9BQU87QUFDMUIsYUFBSyxjQUFjLFVBQVUsT0FBTyxRQUFRO0FBQzVDLGFBQUssWUFBWTtBQUNqQixhQUFLLEtBQUssZ0JBQWdCLElBQUk7QUFBQSxNQUNoQyxDQUFDO0FBRUQsV0FBSyxpQkFBaUIsaUJBQWlCLFNBQVMsTUFBTTtBQUNwRCxhQUFLLE1BQU0sUUFBUSxPQUFPO0FBQzFCLGFBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUN6QyxhQUFLLFlBQVk7QUFDakIsYUFBSyxLQUFLLGdCQUFnQixLQUFLO0FBQUEsTUFDakMsQ0FBQztBQUVELFdBQUssUUFBUSxpQkFBaUIsU0FBUyxNQUFNO0FBQzNDLGNBQU0sUUFBUSxLQUFLLE1BQU0sV0FBVztBQUNwQyxhQUFLLFFBQVEsY0FBYyxRQUFRLFVBQVU7QUFBQSxNQUMvQyxDQUFDO0FBR0QsZUFBUyxlQUFlLFVBQVUsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ25FLGFBQUssWUFBWSxLQUFLO0FBQUEsTUFDeEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLG9CQUFvQixJQUFrQjtBQUMzQyxXQUFLLGVBQWUsY0FBYywwQkFBMEIsS0FBSyxNQUFNLEVBQUUsQ0FBQztBQUFBLElBQzVFO0FBQUEsSUFFTyxZQUFrQjtBQUN2QixXQUFLLGFBQWEsVUFBVSxPQUFPLFFBQVE7QUFDM0MsV0FBSyxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ2xDLFdBQUssWUFBWSxVQUFVLElBQUksUUFBUTtBQUN2QyxXQUFLLFVBQVUsVUFBVSxJQUFJLFFBQVE7QUFDckMsV0FBSyxXQUFXLFVBQVUsSUFBSSxRQUFRO0FBQ3RDLFdBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUFBLElBQzNDO0FBQUEsSUFFTyxZQUFZLGFBQTRCO0FBQzdDLFdBQUssYUFBYSxVQUFVLElBQUksUUFBUTtBQUN4QyxXQUFLLGNBQWMsVUFBVSxJQUFJLFFBQVE7QUFDekMsV0FBSyxPQUFPLFVBQVUsT0FBTyxRQUFRO0FBQ3JDLFdBQUssWUFBWSxVQUFVLE9BQU8sUUFBUTtBQUMxQyxXQUFLLG1CQUFtQjtBQUN4QixVQUFJLGFBQWE7QUFDZixhQUFLLGdCQUFnQixDQUFDO0FBQUEsTUFDeEIsT0FBTztBQUNMLGFBQUssZUFBZTtBQUFBLE1BQ3RCO0FBQUEsSUFDRjtBQUFBLElBRU8sYUFBYSxRQUFnQixPQUFlLGNBQTRCO0FBQzdFLFdBQUssZUFBZSxjQUFjO0FBQ2xDLFdBQUssUUFBUSxjQUFjLFVBQVUsS0FBSyxNQUFNLEtBQUssQ0FBQztBQUN0RCxXQUFLLE9BQU8sY0FBYyxrQkFBa0IsS0FBSyxJQUFJLEdBQUcsWUFBWSxDQUFDO0FBQ3JFLFdBQUssY0FBYyxVQUFVLE9BQU8sUUFBUTtBQUM1QyxXQUFLLFlBQVk7QUFBQSxJQUNuQjtBQUFBLElBRU8sZ0JBQWdCLEtBQW1CO0FBQ3hDLFdBQUssb0JBQW9CO0FBQ3pCLFlBQU0sT0FBTyxlQUFlLEdBQUc7QUFDL0IsVUFBSSxDQUFDLE1BQU07QUFDVCxhQUFLLGVBQWU7QUFDcEI7QUFBQSxNQUNGO0FBQ0EsV0FBSyxXQUFXLGNBQWMsS0FBSztBQUNuQyxXQUFLLFFBQVEsY0FBYyxLQUFLO0FBQ2hDLFdBQUssV0FBVyxjQUFjLFFBQVEsZUFBZSxTQUFTLElBQUksaUJBQWlCO0FBQ25GLFdBQUssVUFBVSxVQUFVLE9BQU8sUUFBUTtBQUN4QyxXQUFLLEtBQUsscUJBQXFCLEtBQUssYUFBYSxJQUFJO0FBQUEsSUFDdkQ7QUFBQSxJQUVPLGlCQUF1QjtBQUM1QixXQUFLLG9CQUFvQjtBQUN6QixXQUFLLFVBQVUsVUFBVSxJQUFJLFFBQVE7QUFDckMsV0FBSyxLQUFLLHFCQUFxQixJQUFJO0FBQ25DLFdBQUssS0FBSyxjQUFjO0FBQUEsSUFDMUI7QUFBQSxJQUVPLG1CQUE0QjtBQUNqQyxhQUFPLEtBQUsscUJBQXFCO0FBQUEsSUFDbkM7QUFBQSxJQUVPLFlBQVksV0FBeUI7QUFDMUMsWUFBTSxNQUFNLFNBQVMsU0FBUztBQUM5QixVQUFJLENBQUMsSUFBSztBQUNWLFVBQUksS0FBSyxVQUFXO0FBQ3BCLFdBQUssYUFBYSxjQUFjLElBQUk7QUFDcEMsV0FBSyxZQUFZLGNBQWMsSUFBSTtBQUNuQyxXQUFLLGlCQUFpQixZQUFZLHlDQUF5QyxJQUFJLFVBQVUsUUFBUSx3QkFBd0IsRUFBRSxDQUFDO0FBQzVILFdBQUssYUFBYSxVQUFVLE9BQU8sUUFBUTtBQUMzQyxXQUFLLFlBQVk7QUFDakIsV0FBSyxNQUFNLFFBQVEsU0FBUyxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQzVDLFdBQUssS0FBSyxnQkFBZ0IsSUFBSTtBQUFBLElBQ2hDO0FBQUEsSUFFTyxlQUFlLFFBQXVCO0FBQzNDLFdBQUssb0JBQW9CO0FBQ3pCLFdBQUssV0FBVyxVQUFVLE9BQU8sVUFBVSxNQUFNO0FBQ2pELFdBQUssY0FBYyxjQUFjLFNBQVMsbUJBQW1CO0FBQUEsSUFDL0Q7QUFBQSxJQUVPLHFCQUEyQjtBQUNoQyxZQUFNLElBQUksS0FBSyxJQUFJLE1BQU07QUFDekIsV0FBSyxXQUFXLFFBQVEsT0FBTyxLQUFLLE1BQU0sRUFBRSxrQkFBa0IsQ0FBQztBQUMvRCxXQUFLLFFBQVEsY0FBYyxHQUFHLEtBQUssTUFBTSxFQUFFLGtCQUFrQixDQUFDO0FBQzlELFdBQUssWUFBWSxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUUsWUFBWSxDQUFDO0FBQzFELFdBQUssU0FBUyxjQUFjLEdBQUcsS0FBSyxNQUFNLEVBQUUsWUFBWSxDQUFDO0FBQ3pELFdBQUssY0FBYyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUUsT0FBTyxDQUFDO0FBQ3ZELFdBQUssV0FBVyxjQUFjLEdBQUcsS0FBSyxNQUFNLEVBQUUsT0FBTyxDQUFDO0FBQ3RELFdBQUssY0FBYyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUUsT0FBTyxDQUFDO0FBQ3ZELFdBQUssV0FBVyxjQUFjLEdBQUcsS0FBSyxNQUFNLEVBQUUsT0FBTyxDQUFDO0FBQUEsSUFDeEQ7QUFBQSxJQUVRLGVBQXFCO0FBQzNCLFdBQUssZUFBZTtBQUNwQixXQUFLLGNBQWMsVUFBVSxPQUFPLFFBQVE7QUFDNUMsV0FBSyxZQUFZO0FBQ2pCLFdBQUssS0FBSyxnQkFBZ0IsSUFBSTtBQUFBLElBQ2hDO0FBQUEsSUFFUSxpQkFBdUI7QUFDN0IsWUFBTSxJQUFJLEtBQUssSUFBSTtBQUNuQixXQUFLLGFBQWEsY0FBYyxHQUFHLEVBQUUsV0FBVztBQUNoRCxXQUFLLFlBQVksWUFBWTtBQUU3QixpQkFBVyxPQUFPLFVBQVU7QUFDMUIsY0FBTSxRQUFRLEtBQUssSUFBSSxXQUFXLElBQUksRUFBRTtBQUN4QyxjQUFNLFlBQVksRUFBRSxlQUFlLElBQUk7QUFDdkMsY0FBTSxPQUFPLFNBQVMsY0FBYyxLQUFLO0FBQ3pDLGFBQUssWUFBWSxlQUFlLFFBQVEsV0FBVyxFQUFFO0FBQ3JELGFBQUssWUFBWTtBQUFBO0FBQUEsbUNBRVksSUFBSSxJQUFJO0FBQUEsMERBQ2UsSUFBSSxXQUFXO0FBQUEseUZBQ2dCLElBQUksYUFBYTtBQUFBO0FBQUE7QUFHcEcsY0FBTSxNQUFNLFNBQVMsY0FBYyxRQUFRO0FBQzNDLFlBQUksT0FBTztBQUNYLFlBQUksWUFBWTtBQUNoQixZQUFJLE9BQU87QUFDVCxjQUFJLGNBQWM7QUFDbEIsY0FBSSxXQUFXO0FBQUEsUUFDakIsT0FBTztBQUNMLGNBQUksY0FBYyxZQUFZLElBQUksSUFBSTtBQUN0QyxjQUFJLFdBQVcsQ0FBQztBQUNoQixjQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsZ0JBQUksS0FBSyxJQUFJLFdBQVcsSUFBSSxFQUFFLEdBQUc7QUFDL0IsbUJBQUssTUFBTSxRQUFRLFNBQVM7QUFDNUIsbUJBQUssZUFBZTtBQUFBLFlBQ3RCO0FBQUEsVUFDRixDQUFDO0FBQUEsUUFDSDtBQUNBLGFBQUssWUFBWSxHQUFHO0FBQ3BCLGFBQUssWUFBWSxZQUFZLElBQUk7QUFBQSxNQUNuQztBQUFBLElBQ0Y7QUFBQSxJQUVRLG1CQUF5QjtBQUMvQixXQUFLLGFBQWEsWUFBWTtBQUM5QixpQkFBVyxPQUFPLE9BQU8sT0FBTyxRQUFRLEdBQUc7QUFDekMsY0FBTSxPQUFPLFNBQVMsY0FBYyxLQUFLO0FBQ3pDLGFBQUssWUFBWTtBQUNqQixhQUFLLFlBQVksT0FBTyxJQUFJLEtBQUssV0FBVyxJQUFJLElBQUk7QUFDcEQsYUFBSyxhQUFhLFlBQVksSUFBSTtBQUFBLE1BQ3BDO0FBQUEsSUFDRjtBQUFBLElBRU8sT0FBTyxHQUFzQjtBQUNsQyxZQUFNLFNBQVMsS0FBSyxNQUFNLEVBQUUsTUFBTSxHQUFHO0FBQ3JDLFdBQUssT0FBTyxjQUFjLEdBQUcsRUFBRSxJQUFJLFFBQVEsQ0FBQyxDQUFDLEtBQUssTUFBTTtBQUN4RCxXQUFLLE9BQU8sVUFBVSxPQUFPLFlBQVksVUFBVSxTQUFTO0FBQzVELFVBQUksRUFBRSxPQUFPLEdBQUs7QUFDaEIsYUFBSyxPQUFPLFVBQVUsSUFBSSxVQUFVO0FBQUEsTUFDdEMsV0FBVyxFQUFFLE9BQU8sS0FBSztBQUN2QixhQUFLLE9BQU8sVUFBVSxJQUFJLFFBQVE7QUFBQSxNQUNwQyxPQUFPO0FBQ0wsYUFBSyxPQUFPLFVBQVUsSUFBSSxTQUFTO0FBQUEsTUFDckM7QUFFQSxXQUFLLFVBQVUsY0FBYyxHQUFHLEVBQUUsWUFBWSxRQUFRLENBQUMsQ0FBQyxXQUFRLEVBQUUsYUFBYTtBQUMvRSxXQUFLLFlBQVksY0FBYyxRQUFRLEVBQUUsVUFBVSxLQUFLLEVBQUUsUUFBUTtBQUNsRSxXQUFLLFdBQVcsY0FBYyxRQUFRLEtBQUssTUFBTSxFQUFFLFlBQVksQ0FBQyxnQkFBUSxLQUFLLEtBQUssRUFBRSxZQUFZLENBQUM7QUFDakcsV0FBSyxNQUFNLGNBQWMsR0FBRyxFQUFFLFdBQVc7QUFFekMsV0FBSyxhQUFhLE1BQU0sUUFBUSxHQUFHLEtBQUssTUFBTSxFQUFFLFlBQVksQ0FBQztBQUM3RCxVQUFJLEVBQUUsZUFBZSxJQUFJO0FBQ3ZCLGFBQUssYUFBYSxNQUFNLGtCQUFrQjtBQUFBLE1BQzVDLFdBQVcsRUFBRSxlQUFlLElBQUk7QUFDOUIsYUFBSyxhQUFhLE1BQU0sa0JBQWtCO0FBQUEsTUFDNUMsT0FBTztBQUNMLGFBQUssYUFBYSxNQUFNLGtCQUFrQjtBQUFBLE1BQzVDO0FBR0EsWUFBTSxhQUFhLEVBQUUsY0FBYztBQUNuQyxZQUFNLGdCQUFnQixFQUFFLGlCQUFpQjtBQUN6QyxXQUFLLFdBQVcsVUFBVSxPQUFPLFVBQVUsVUFBVTtBQUVyRCxVQUFJLENBQUMsS0FBSyxpQkFBaUIsR0FBRztBQUM1QixZQUFJLFlBQVk7QUFDZCxlQUFLLFdBQVcsY0FBYyx3QkFBd0IsS0FBSyxNQUFNLEVBQUUsVUFBVSxDQUFDO0FBQzlFLGVBQUssV0FBVyxVQUFVLE9BQU8sUUFBUTtBQUFBLFFBQzNDLFdBQVcsZUFBZTtBQUN4QixlQUFLLFdBQVcsY0FBYywyQkFBMkIsS0FBSyxNQUFNLEVBQUUsU0FBUyxDQUFDO0FBQ2hGLGVBQUssV0FBVyxVQUFVLE9BQU8sUUFBUTtBQUFBLFFBQzNDLE9BQU87QUFDTCxlQUFLLFdBQVcsVUFBVSxJQUFJLFFBQVE7QUFBQSxRQUN4QztBQUFBLE1BQ0YsT0FBTztBQUNMLGFBQUssV0FBVyxVQUFVLElBQUksUUFBUTtBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBUnZXQSxpQkFBZSxPQUFzQjtBQUVuQyxRQUFJLFNBQVMsU0FBUyxTQUFTLE1BQU0sT0FBTztBQUMxQyxVQUFJO0FBQ0YsY0FBTSxTQUFTLE1BQU07QUFBQSxNQUN2QixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFlBQVksTUFBTSxVQUFrQixjQUFjLENBQUM7QUFDekQsVUFBTSxZQUFZLE9BQU8sU0FBUyxTQUFTLElBQUksWUFBWTtBQUUzRCxVQUFNLE1BQU0sSUFBSSxVQUFVLFNBQVM7QUFDbkMsVUFBTSxRQUFRLElBQUksU0FBUztBQUMzQixTQUFLLE1BQU0sUUFBUTtBQUVuQixVQUFNLE1BQU0sSUFBSSxjQUFjLEtBQUssS0FBSztBQUN4QyxRQUFJLG9CQUFvQixTQUFTO0FBRWpDLFVBQU0sV0FBVyxJQUFJLFNBQVM7QUFDOUIsYUFBUyxZQUFZLEtBQUssS0FBSztBQUUvQixRQUFJLFNBQXNCO0FBQzFCLFFBQUksU0FBUztBQUNiLFFBQUksMkJBQTJCO0FBRS9CLFVBQU0sT0FBTyxJQUFJLGVBQUFDLFFBQU8sS0FBSztBQUFBLE1BQzNCLE1BQU0sZUFBQUEsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsT0FBTyxPQUFPO0FBQUEsTUFDZCxRQUFRLE9BQU87QUFBQSxNQUNmLGlCQUFpQjtBQUFBLE1BQ2pCLFFBQVE7QUFBQSxRQUNOLGNBQWM7QUFBQSxRQUNkLFdBQVc7QUFBQSxNQUNiO0FBQUEsTUFDQSxPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLFlBQVksZUFBQUEsUUFBTyxNQUFNO0FBQUEsTUFDM0I7QUFBQSxNQUNBLE9BQU8sQ0FBQyxRQUFRO0FBQUEsSUFDbEIsQ0FBQztBQUdELFNBQUssT0FBTyxLQUFLLGVBQUFBLFFBQU8sS0FBSyxPQUFPLE9BQU8sTUFBTTtBQUMvQyxZQUFNLFNBQVMsS0FBSztBQUNwQixVQUFJLFFBQVE7QUFDVixlQUFPLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ2pELFlBQUUsZUFBZTtBQUNqQixtQkFBUztBQUFBLFFBQ1gsQ0FBQztBQUNELGVBQU8saUJBQWlCLHdCQUF3QixNQUFNO0FBQ3BELG1CQUFTO0FBQUEsUUFDWCxDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0YsQ0FBQztBQUVELFVBQU0sZUFBZSxDQUFDLGdCQUF5QjtBQUM3QyxlQUFTO0FBQ1QsZUFBUztBQUNULFVBQUksTUFBTSxJQUFJO0FBQ2QsZUFBUyxXQUFXLElBQUk7QUFDeEIsZUFBUyxVQUFVLEtBQUs7QUFDeEIsVUFBSSxZQUFZLFdBQVc7QUFDM0IscUJBQWU7QUFBQSxJQUNqQjtBQUVBLFFBQUksR0FBRyxhQUFhLE1BQU07QUFDeEIsbUJBQWEsQ0FBQyx3QkFBd0I7QUFBQSxJQUN4QyxDQUFDO0FBRUQsUUFBSSxHQUFHLGVBQWUsTUFBTTtBQUMxQixtQkFBYSxLQUFLO0FBQUEsSUFDcEIsQ0FBQztBQUVELFFBQUksR0FBRyxxQkFBcUIsQ0FBQyxXQUEwQjtBQUNyRCxlQUFTLGFBQWEsTUFBTTtBQUFBLElBQzlCLENBQUM7QUFFRCxRQUFJLEdBQUcsZ0JBQWdCLE1BQU07QUFDM0IsaUNBQTJCO0FBQzNCLGVBQVMsYUFBYSxJQUFJO0FBRTFCLFVBQUksZ0JBQWdCLGFBQWE7QUFBQSxJQUNuQyxDQUFDO0FBRUQsUUFBSSxHQUFHLGdCQUFnQixDQUFDLFdBQW9CO0FBQzFDLGVBQVM7QUFDVCxlQUFTLFVBQVUsTUFBTTtBQUFBLElBQzNCLENBQUM7QUFFRCxRQUFJLEdBQUcsaUJBQWlCLENBQUMsV0FBb0I7QUFDM0MsZUFBUyxnQkFBZ0IsTUFBTTtBQUFBLElBQ2pDLENBQUM7QUFFRCxRQUFJLEdBQUcsa0JBQWtCLENBQUMsY0FBc0I7QUFDOUMsVUFBSSxXQUFXLGFBQWEsQ0FBQyxJQUFJLGlCQUFpQixHQUFHO0FBQ25ELFlBQUksWUFBWSxTQUFTO0FBQUEsTUFDM0I7QUFBQSxJQUNGLENBQUM7QUFFRCxRQUFJLEdBQUcsWUFBWSxDQUFDLFdBQW1CO0FBQ3JDLFVBQUksV0FBVyxVQUFXO0FBQzFCLGVBQVM7QUFDVCxlQUFTO0FBQ1QsZUFBUyxXQUFXLEtBQUs7QUFDekIsZUFBUyxVQUFVLElBQUk7QUFDdkIsWUFBTSxRQUFRLE9BQU87QUFDckIsV0FBSyxVQUFVLGNBQWMsS0FBSyxNQUFNLElBQUksTUFBTSxTQUFTLENBQUM7QUFDNUQsVUFBSSxvQkFBb0IsSUFBSSxNQUFNLFNBQVM7QUFDM0MsVUFBSSxhQUFhLFFBQVEsSUFBSSxNQUFNLE9BQU8sSUFBSSxNQUFNLGFBQWEsQ0FBQztBQUNsRSxxQkFBZTtBQUFBLElBQ2pCLENBQUM7QUFFRCxRQUFJLEdBQUcsZUFBZSxNQUFNO0FBQzFCLFdBQUssVUFBVSxjQUFjLEtBQUssTUFBTSxJQUFJLE1BQU0sU0FBUyxDQUFDO0FBQUEsSUFDOUQsQ0FBQztBQUdEO0FBQUEsTUFDRSxPQUFPO0FBQUEsUUFDTCxZQUFZLEtBQUssTUFBTSxJQUFJLE1BQU0sU0FBUztBQUFBLE1BQzVDO0FBQUEsTUFDQSxFQUFFLFlBQVksS0FBTTtBQUFBLElBQ3RCO0FBR0EsVUFBTSxpQkFBaUIsQ0FBQyxVQUFrQjtBQUN4QyxVQUFJLFdBQVcsYUFBYSxDQUFDLFFBQVE7QUFDbkMsWUFBSSxLQUFLLE9BQU8sSUFBSSxpQkFBaUIsQ0FBQztBQUN0QyxZQUFJLE9BQU8sSUFBSSxLQUFLO0FBQUEsTUFDdEI7QUFDQSxZQUFNLFVBQVUsSUFBSSxNQUFNLFNBQVMsVUFBVSxJQUFJLE1BQU0sU0FBUyxXQUFXO0FBQzNFLFlBQU07QUFBQSxRQUNKLElBQUksTUFBTSxTQUFTO0FBQUEsUUFDbkI7QUFBQSxRQUNBLFdBQVcsYUFBYSxDQUFDO0FBQUEsTUFDM0I7QUFDQSxxQkFBZTtBQUFBLElBQ2pCO0FBRUEsU0FBSyxPQUFPLEdBQUcsZUFBQUEsUUFBTyxLQUFLLE9BQU8sTUFBTSxDQUFDLE9BQWUsWUFBb0I7QUFDMUUscUJBQWUsS0FBSyxJQUFJLFVBQVUsS0FBTSxJQUFJLENBQUM7QUFBQSxJQUMvQyxDQUFDO0FBR0QsVUFBTSxjQUFjLE1BQU07QUFDeEIsVUFBSSxXQUFXLGFBQWEsQ0FBQyxVQUFVLFVBQVUsYUFBYTtBQUM1RCxjQUFNLE9BQU8sVUFBVSxZQUFZO0FBQ25DLGNBQU0sTUFBTSxPQUFPLENBQUM7QUFDcEIsWUFBSSxLQUFLO0FBQ1AsZ0JBQU0sS0FBSyxLQUFLLElBQUksSUFBSSxLQUFLLENBQUMsS0FBSyxDQUFDLElBQUksTUFBTSxJQUFJLEtBQUssQ0FBQyxJQUFJO0FBQzVELGdCQUFNLEtBQUssS0FBSyxJQUFJLElBQUksS0FBSyxDQUFDLEtBQUssQ0FBQyxJQUFJLE1BQU0sSUFBSSxLQUFLLENBQUMsSUFBSTtBQUM1RCxnQkFBTSxLQUFLLEtBQUssSUFBSSxJQUFJLEtBQUssQ0FBQyxLQUFLLENBQUMsSUFBSSxNQUFNLElBQUksS0FBSyxDQUFDLElBQUk7QUFDNUQsZ0JBQU0sS0FBSyxLQUFLLElBQUksSUFBSSxLQUFLLENBQUMsS0FBSyxDQUFDLElBQUksTUFBTSxJQUFJLEtBQUssQ0FBQyxJQUFJO0FBQzVELGNBQUksTUFBTSxNQUFNLE1BQU0sSUFBSTtBQUN4QixrQkFBTSxJQUFJLElBQUksTUFBTTtBQUNwQixnQkFBSSxZQUFZO0FBQUEsY0FDZCxvQkFBb0IsRUFBRSxxQkFBcUIsS0FBSztBQUFBLGNBQ2hELGNBQWMsRUFBRSxlQUFlLEtBQUs7QUFBQSxjQUNwQyxTQUFTLEVBQUUsVUFBVSxLQUFLO0FBQUEsY0FDMUIsU0FBUyxFQUFFLFVBQVUsS0FBSztBQUFBLFlBQzVCLENBQUM7QUFDRCxnQkFBSSxtQkFBbUI7QUFBQSxVQUN6QjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQ0EsNEJBQXNCLFdBQVc7QUFBQSxJQUNuQztBQUNBLDBCQUFzQixXQUFXO0FBRWpDLFVBQU0saUJBQWlCLE1BQU07QUFDM0IsVUFBSSxDQUFDLE9BQU8sS0FBTTtBQUNsQixhQUFPLEtBQUssTUFBTSxTQUFTO0FBQzNCLGFBQU8sS0FBSyxNQUFNLFFBQVEsS0FBSyxNQUFNLElBQUksTUFBTSxLQUFLO0FBQ3BELGFBQU8sS0FBSyxNQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLE1BQU0sSUFBSSxNQUFNLFlBQVksQ0FBQztBQUM5RSxhQUFPLEtBQUssTUFBTSxTQUFTO0FBQUEsUUFDekIsS0FBSyxPQUFPLElBQUksTUFBTSxJQUFJLFFBQVEsQ0FBQyxDQUFDO0FBQUEsUUFDcEMsYUFBYSxJQUFJLE1BQU07QUFBQSxRQUN2QixZQUFZLEtBQUssTUFBTSxJQUFJLE1BQU0sVUFBVTtBQUFBLFFBQzNDLGNBQWMsS0FBSyxNQUFNLElBQUksTUFBTSxZQUFZO0FBQUEsUUFDL0MsWUFBWSxJQUFJLE1BQU07QUFBQSxNQUN4QjtBQUNBLGFBQU8sS0FBSyxNQUFNLFNBQVMsSUFBSTtBQUFBLElBQ2pDO0FBRUEsV0FBTyxPQUFPO0FBQUEsTUFDWixPQUFPO0FBQUEsUUFDTCxRQUFRO0FBQUEsUUFDUixPQUFPO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxRQUFRO0FBQUEsVUFDTixLQUFLLElBQUksTUFBTTtBQUFBLFVBQ2YsYUFBYTtBQUFBLFVBQ2IsWUFBWTtBQUFBLFVBQ1osY0FBYztBQUFBLFVBQ2QsWUFBWTtBQUFBLFFBQ2Q7QUFBQSxRQUNBLFFBQVEsSUFBSTtBQUFBLE1BQ2Q7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLElBQUksQ0FBQztBQUNuRCxjQUFNLFNBQVMsVUFBVTtBQUN6QixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIseUJBQWUsTUFBTTtBQUFBLFFBQ3ZCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGlCQUFTO0FBQ1QsaUJBQVMsVUFBVSxJQUFJO0FBQUEsTUFDekI7QUFBQSxNQUNBLFNBQVM7QUFDUCxpQkFBUztBQUNULGlCQUFTLFVBQVUsS0FBSztBQUFBLE1BQzFCO0FBQUEsTUFDQSxRQUFRO0FBQ04scUJBQWEsS0FBSztBQUFBLE1BQ3BCO0FBQUEsTUFDQSxZQUFZLFNBQWlDO0FBQzNDLFlBQUksWUFBWSxPQUFPO0FBQ3ZCLFlBQUksbUJBQW1CO0FBQUEsTUFDekI7QUFBQSxNQUNBLG1CQUFtQjtBQUNqQixZQUFJLG9CQUFvQjtBQUN4QixZQUFJLE9BQU8sSUFBSSxLQUFLO0FBQUEsTUFDdEI7QUFBQSxJQUNGO0FBRUEsUUFBSSxVQUFVO0FBQ2QsbUJBQWU7QUFBQSxFQUNqQjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiXQp9Cg==
